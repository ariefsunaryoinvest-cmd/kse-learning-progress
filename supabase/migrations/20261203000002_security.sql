-- =====================================================================
-- KSE LEARNING PROGRESS — Keamanan: fungsi bantu, trigger penjaga, RLS
-- STATUS: ditulis, BELUM diuji pada PostgreSQL sungguhan.
-- Konvensi: auth.uid() IS NULL = konteks server tepercaya (service role,
-- hanya dari server Next.js; kuncinya tidak boleh ke frontend).
-- =====================================================================

-- ---------- Fungsi bantu (SECURITY DEFINER agar tidak rekursif dengan RLS) ----------
create function private.app_role() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;
create function private.is_manager() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.app_role() = 'manager', false)
$$;
create function private.my_tutor_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select t.id from public.tutors t
  join public.profiles p on p.id = t.profile_id
  where t.profile_id = auth.uid() and t.is_active and p.is_active
$$;
create function private.my_parent_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select pa.id from public.parents pa
  join public.profiles p on p.id = pa.profile_id
  where pa.profile_id = auth.uid() and p.is_active
$$;
create function private.tutor_has_student(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tutor_students ts
                 join public.students s on s.id = ts.student_id and s.is_active
                 where ts.student_id = sid and ts.ended_at is null
                   and ts.tutor_id = private.my_tutor_id())
$$;
create function private.parent_has_student(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.student_parents sp
                 where sp.student_id = sid and sp.parent_id = private.my_parent_id())
$$;

revoke all on schema private from public;
revoke execute on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.app_role(), private.is_manager(), private.my_tutor_id(),
  private.my_parent_id(), private.tutor_has_student(uuid), private.parent_has_student(uuid)
  to authenticated;

-- ---------- Audit: setiap perubahan tercatat ----------
create function private.log_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o jsonb; n jsonb;
begin
  if tg_op in ('UPDATE','DELETE') then o := to_jsonb(old); end if;
  if tg_op in ('INSERT','UPDATE') then n := to_jsonb(new); end if;
  if tg_op = 'UPDATE' and (o - 'updated_at') = (n - 'updated_at') then return null; end if;
  insert into public.activity_logs(actor_id, action, entity_table, entity_id, old_data, new_data)
  values (auth.uid(), tg_op, tg_table_name, nullif(coalesce(n, o) ->> 'id', '')::uuid, o, n);
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['profiles','students','parents','tutors','tutor_students','student_parents',
    'learning_sessions','assessments','assessment_details','progress_recommendations',
    'curriculum_sources','learning_materials','assessment_indicators','learning_objectives'] loop
    execute format('create trigger audit_log after insert or update or delete on public.%I
                    for each row execute function private.log_change()', t);
  end loop; end $$;

-- ---------- profiles: peran tidak boleh diubah sendiri ----------
create function private.guard_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not private.is_manager()
     and (new.role, new.is_active) is distinct from (old.role, old.is_active) then
    raise exception 'Hanya manager yang dapat mengubah peran atau status akun.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_profile before update on public.profiles
  for each row execute function private.guard_profile();

-- ---------- Kurikulum buatan tutor: wajib belum terverifikasi ----------
create function private.guard_curriculum_item() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not private.is_manager() then
    if tg_op = 'INSERT' then
      new.origin := 'lembaga';
      new.verification_status := 'belum_diverifikasi';
    elsif (new.origin, new.verification_status) is distinct from (old.origin, old.verification_status) then
      raise exception 'Hanya manager yang dapat memverifikasi data kurikulum.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['learning_objectives','learning_materials','assessment_indicators'] loop
    execute format('create trigger guard_curriculum before insert or update on public.%I
                    for each row execute function private.guard_curriculum_item()', t);
  end loop; end $$;

-- ---------- learning_sessions: bukti kerja tutor ----------
-- Tutor/tanggal tercatat server; tutor, siswa, dan waktu input tidak bisa diubah;
-- tanggal pertemuan tidak boleh di masa depan (zona waktu Jakarta).
create function private.guard_session() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.student_id, new.tutor_id, new.created_at)
     is distinct from (old.student_id, old.tutor_id, old.created_at) then
    raise exception 'Siswa, tutor, dan waktu input pertemuan tidak dapat diubah.' using errcode = '23514';
  end if;
  if auth.uid() is not null and not private.is_manager()
     and new.session_date > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Tanggal pertemuan tidak boleh di masa depan.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger guard_session before insert or update on public.learning_sessions
  for each row execute function private.guard_session();

-- ---------- assessments: INSERT harus draft ----------
create function private.guard_assessment_insert() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status <> 'draft' then
    raise exception 'Penilaian baru harus dibuat sebagai draft.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger guard_assessment_insert before insert on public.assessments
  for each row execute function private.guard_assessment_insert();

-- ---------- assessments: aturan status, kunci isi, anti persetujuan sendiri ----------
create function private.guard_assessment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  trusted boolean := (auth.uid() is null);
  mgr boolean := private.is_manager();
  tutor_profile uuid;
begin
  if (new.session_id, new.student_id, new.tutor_id, new.material_id)
     is distinct from (old.session_id, old.student_id, old.tutor_id, old.material_id) then
    raise exception 'Pertemuan, siswa, tutor, dan materi pada penilaian tidak dapat diubah.' using errcode = '23514';
  end if;

  -- kolom yang hanya boleh diubah manager / server
  if not mgr and not trusted and
     (new.system_recommendation, new.system_recommendation_reason, new.generated_description,
      new.final_recommendation, new.final_recommendation_reason, new.revision_reason,
      new.approved_by, new.approved_at)
     is distinct from
     (old.system_recommendation, old.system_recommendation_reason, old.generated_description,
      old.final_recommendation, old.final_recommendation_reason, old.revision_reason,
      old.approved_by, old.approved_at) then
    raise exception 'Kolom ini hanya dapat diubah oleh manager atau sistem.' using errcode = '42501';
  end if;

  -- isi penilaian terkunci saat menunggu persetujuan / sudah disetujui
  if old.status in ('pending','approved') and
     (new.mastered_notes, new.difficulties, new.followup_solution, new.tutor_notes,
      new.tutor_recommendation, new.tutor_recommendation_reason)
     is distinct from
     (old.mastered_notes, old.difficulties, old.followup_solution, old.tutor_notes,
      old.tutor_recommendation, old.tutor_recommendation_reason) then
    raise exception 'Isi penilaian terkunci. Kembalikan untuk revisi terlebih dahulu.' using errcode = '23514';
  end if;

  if new.status is distinct from old.status then
    if not ((old.status = 'draft'    and new.status = 'pending')
         or (old.status = 'revision' and new.status in ('draft','pending'))
         or (old.status = 'pending'  and new.status in ('approved','revision'))
         or (old.status = 'approved' and new.status = 'revision')) then
      raise exception 'Perubahan status % -> % tidak diizinkan.', old.status, new.status using errcode = '23514';
    end if;

    if new.status = 'pending' then
      if not exists (select 1 from public.assessment_details where assessment_id = new.id) then
        raise exception 'Beri skor minimal satu indikator sebelum mengirim.' using errcode = '23514';
      end if;
      if new.tutor_recommendation is not null and new.system_recommendation is not null
         and new.tutor_recommendation <> new.system_recommendation
         and length(trim(coalesce(new.tutor_recommendation_reason,''))) = 0 then
        raise exception 'Rekomendasi berbeda dari sistem wajib disertai alasan.' using errcode = '23514';
      end if;
      new.submitted_at := now();
    end if;

    if new.status in ('approved','revision') and old.status in ('pending','approved') then
      if not mgr and not trusted then
        raise exception 'Hanya manager yang dapat menyetujui atau mengembalikan penilaian.' using errcode = '42501';
      end if;
    end if;

    if new.status = 'approved' then
      select profile_id into tutor_profile from public.tutors where id = new.tutor_id;
      if uid is not null and uid = tutor_profile then
        raise exception 'Tutor tidak dapat menyetujui penilaiannya sendiri.' using errcode = '42501';
      end if;
      new.final_recommendation := coalesce(new.final_recommendation, new.tutor_recommendation, new.system_recommendation);
      if new.final_recommendation is null then
        raise exception 'Rekomendasi akhir wajib diisi sebelum persetujuan.' using errcode = '23514';
      end if;
      new.approved_by := uid;
      new.approved_at := now();
    end if;

    if new.status = 'revision' then
      if length(trim(coalesce(new.revision_reason,''))) = 0 then
        raise exception 'Alasan revisi wajib diisi.' using errcode = '23514';
      end if;
      new.approved_by := null;
      new.approved_at := null;
    end if;
  end if;
  return new;
end $$;
create trigger guard_assessment before update on public.assessments
  for each row execute function private.guard_assessment();

-- jejak persetujuan otomatis (tidak bisa dipalsukan lewat API)
create function private.log_assessment_transition() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status and new.status <> 'draft' then
    insert into public.assessment_approvals(assessment_id, action, actor_id, reason)
    values (new.id,
      (case new.status when 'pending' then 'submitted' when 'approved' then 'approved'
                       when 'revision' then 'revision_requested' end)::public.approval_action,
      auth.uid(),
      case when new.status = 'revision' then new.revision_reason end);
  end if;
  return null;
end $$;
create trigger log_assessment_transition after update on public.assessments
  for each row execute function private.log_assessment_transition();

-- ---------- assessment_details: terkunci kecuali draft/revision ----------
create function private.guard_detail() returns trigger
language plpgsql security definer set search_path = '' as $$
declare st public.assessment_status; aid uuid;
begin
  aid := case when tg_op = 'DELETE' then old.assessment_id else new.assessment_id end;
  select status into st from public.assessments where id = aid;
  if st is not null and st not in ('draft','revision') then
    raise exception 'Skor tidak dapat diubah saat penilaian berstatus %.', st using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.assessment_id <> old.assessment_id then
    raise exception 'Skor tidak dapat dipindahkan ke penilaian lain.' using errcode = '23514';
  end if;
  if tg_op <> 'DELETE' and not exists (
       select 1 from public.assessments a
       join public.assessment_indicators i on i.material_id = a.material_id
       where a.id = new.assessment_id and i.id = new.indicator_id) then
    raise exception 'Indikator tidak termasuk materi pada penilaian ini.' using errcode = '23514';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger guard_detail before insert or update or delete on public.assessment_details
  for each row execute function private.guard_detail();

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
do $$ declare t text; begin
  foreach t in array array['profiles','education_phases','subjects','students','parents','student_parents',
    'tutors','tutor_students','curriculum_sources','curriculum_elements','learning_outcomes',
    'learning_objectives','learning_materials','assessment_indicators','learning_sessions','assessments',
    'assessment_details','progress_recommendations','assessment_approvals','report_periods',
    'activity_logs','institution_settings','legacy_import_batches','legacy_records'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop; end $$;

-- GRANT eksplisit. Supabase sedang mengubah default-nya: tabel baru di schema public TIDAK lagi
-- otomatis terbuka ke Data API. Grant menentukan apakah role boleh menyentuh tabel; RLS menentukan baris.
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
-- tabel hanya-tambah: pengguna tidak boleh mengubah/menghapus (trigger SECURITY DEFINER yang menulis)
revoke insert, update, delete, truncate on public.assessment_approvals, public.activity_logs from authenticated;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or private.is_manager());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or private.is_manager())
  with check (id = auth.uid() or private.is_manager());
create policy profiles_manager_write on public.profiles for insert to authenticated
  with check (private.is_manager());
create policy profiles_manager_delete on public.profiles for delete to authenticated
  using (private.is_manager());

-- siswa
create policy students_select on public.students for select to authenticated
  using (private.is_manager() or private.tutor_has_student(id) or private.parent_has_student(id));
create policy students_manager_all on public.students for all to authenticated
  using (private.is_manager()) with check (private.is_manager());

-- orang tua & relasi
create policy parents_select on public.parents for select to authenticated
  using (private.is_manager() or profile_id = auth.uid());
create policy parents_manager_all on public.parents for all to authenticated
  using (private.is_manager()) with check (private.is_manager());
create policy student_parents_select on public.student_parents for select to authenticated
  using (private.is_manager() or parent_id = private.my_parent_id());
create policy student_parents_manager_all on public.student_parents for all to authenticated
  using (private.is_manager()) with check (private.is_manager());

-- tutor & penugasan
create policy tutors_select on public.tutors for select to authenticated
  using (private.is_manager() or profile_id = auth.uid()
         or exists (select 1 from public.assessments a where a.tutor_id = tutors.id)); -- orang tua: hanya tutor pada penilaian yang boleh dilihat
create policy tutors_manager_all on public.tutors for all to authenticated
  using (private.is_manager()) with check (private.is_manager());
create policy tutor_students_select on public.tutor_students for select to authenticated
  using (private.is_manager() or tutor_id = private.my_tutor_id());
create policy tutor_students_manager_all on public.tutor_students for all to authenticated
  using (private.is_manager()) with check (private.is_manager());

-- kurikulum: baca untuk semua yang login; tulis oleh manager
do $$ declare t text; begin
  foreach t in array array['education_phases','subjects','curriculum_sources','curriculum_elements','learning_outcomes'] loop
    execute format('create policy %I on public.%I for select to authenticated using (true)', t||'_select', t);
    execute format('create policy %I on public.%I for all to authenticated using (private.is_manager()) with check (private.is_manager())', t||'_manager_all', t);
  end loop;
  foreach t in array array['learning_objectives','learning_materials','assessment_indicators'] loop
    execute format('create policy %I on public.%I for select to authenticated using (true)', t||'_select', t);
    execute format('create policy %I on public.%I for all to authenticated using (private.is_manager()) with check (private.is_manager())', t||'_manager_all', t);
    -- tutor: boleh menambah/mengubah item buatannya sendiri selama belum diverifikasi (trigger memaksa status)
    execute format('create policy %I on public.%I for insert to authenticated
      with check (private.my_tutor_id() is not null and created_by = auth.uid())', t||'_tutor_insert', t);
    execute format('create policy %I on public.%I for update to authenticated
      using (private.my_tutor_id() is not null and created_by = auth.uid() and verification_status = ''belum_diverifikasi'')
      with check (created_by = auth.uid())', t||'_tutor_update', t);
  end loop;
end $$;

-- pertemuan
create policy sessions_select on public.learning_sessions for select to authenticated
  using (private.is_manager()
         or (tutor_id = private.my_tutor_id())
         or exists (select 1 from public.assessments a where a.session_id = learning_sessions.id)); -- ikut aturan RLS assessments
create policy sessions_tutor_insert on public.learning_sessions for insert to authenticated
  with check (tutor_id = private.my_tutor_id() and private.tutor_has_student(student_id));
create policy sessions_tutor_update on public.learning_sessions for update to authenticated
  using (tutor_id = private.my_tutor_id()
         and not exists (select 1 from public.assessments a
                         where a.session_id = learning_sessions.id and a.status in ('pending','approved')))
  with check (tutor_id = private.my_tutor_id() and private.tutor_has_student(student_id));
create policy sessions_tutor_delete on public.learning_sessions for delete to authenticated
  using (tutor_id = private.my_tutor_id()
         and not exists (select 1 from public.assessments a where a.session_id = learning_sessions.id));
create policy sessions_manager_all on public.learning_sessions for all to authenticated
  using (private.is_manager()) with check (private.is_manager());

-- penilaian
-- Orang tua: HANYA approved & anak sendiri. Tutor: miliknya (semua status) + approved milik tutor lain untuk siswa yang ditugaskan.
create policy assessments_select on public.assessments for select to authenticated
  using (private.is_manager()
         or tutor_id = private.my_tutor_id()
         or (status = 'approved' and (private.tutor_has_student(student_id) or private.parent_has_student(student_id))));
create policy assessments_tutor_insert on public.assessments for insert to authenticated
  with check (tutor_id = private.my_tutor_id() and private.tutor_has_student(student_id) and status = 'draft');
create policy assessments_tutor_update on public.assessments for update to authenticated
  using (tutor_id = private.my_tutor_id() and status in ('draft','revision'))
  with check (tutor_id = private.my_tutor_id() and status in ('draft','revision','pending'));
create policy assessments_tutor_delete on public.assessments for delete to authenticated
  using (tutor_id = private.my_tutor_id() and status = 'draft');
create policy assessments_manager_all on public.assessments for all to authenticated
  using (private.is_manager()) with check (private.is_manager());

-- detail skor (mewarisi visibilitas assessments lewat RLS-nya)
create policy details_select on public.assessment_details for select to authenticated
  using (exists (select 1 from public.assessments a where a.id = assessment_details.assessment_id));
create policy details_tutor_write on public.assessment_details for all to authenticated
  using (exists (select 1 from public.assessments a where a.id = assessment_details.assessment_id
                 and a.tutor_id = private.my_tutor_id() and a.status in ('draft','revision')))
  with check (exists (select 1 from public.assessments a where a.id = assessment_details.assessment_id
                 and a.tutor_id = private.my_tutor_id() and a.status in ('draft','revision')));
create policy details_manager_all on public.assessment_details for all to authenticated
  using (private.is_manager()) with check (private.is_manager());

-- rekomendasi & jejak persetujuan: tidak terlihat orang tua.
-- Rekomendasi 'sistem' ditulis server (service role); tutor hanya menulis sumber 'tutor'.
create policy recs_select on public.progress_recommendations for select to authenticated
  using (private.is_manager() or exists (select 1 from public.assessments a
         where a.id = progress_recommendations.assessment_id and a.tutor_id = private.my_tutor_id()));
create policy recs_tutor_insert on public.progress_recommendations for insert to authenticated
  with check (source = 'tutor' and exists (select 1 from public.assessments a
         where a.id = progress_recommendations.assessment_id and a.tutor_id = private.my_tutor_id()
           and a.status in ('draft','revision')));
create policy recs_manager_all on public.progress_recommendations for all to authenticated
  using (private.is_manager()) with check (private.is_manager());

create policy approvals_select on public.assessment_approvals for select to authenticated
  using (private.is_manager() or exists (select 1 from public.assessments a
         where a.id = assessment_approvals.assessment_id and a.tutor_id = private.my_tutor_id()));
-- tanpa policy INSERT/UPDATE/DELETE: hanya terisi oleh trigger (SECURITY DEFINER)

-- laporan, log, identitas, migrasi
create policy periods_select on public.report_periods for select to authenticated using (true);
create policy periods_manager_all on public.report_periods for all to authenticated
  using (private.is_manager()) with check (private.is_manager());
create policy logs_select on public.activity_logs for select to authenticated using (private.is_manager());
create policy institution_select on public.institution_settings for select to authenticated using (true);
create policy institution_manager_write on public.institution_settings for update to authenticated
  using (private.is_manager()) with check (private.is_manager());
create policy legacy_batches_manager on public.legacy_import_batches for all to authenticated
  using (private.is_manager()) with check (private.is_manager());
create policy legacy_records_manager on public.legacy_records for all to authenticated
  using (private.is_manager()) with check (private.is_manager());

-- ---------- View grafik: hanya penilaian approved; mengikuti RLS pemanggil ----------
create view public.v_assessment_scores with (security_invoker = true) as
select a.id as assessment_id, a.student_id, a.tutor_id, a.material_id, m.subject_id,
       s.session_date, a.final_recommendation, d.indicator_id, d.score
from public.assessments a
join public.learning_sessions s on s.id = a.session_id
join public.learning_materials m on m.id = a.material_id
join public.assessment_details d on d.assessment_id = a.id
where a.status = 'approved';
revoke all on public.v_assessment_scores from anon;
grant select on public.v_assessment_scores to authenticated, service_role;
