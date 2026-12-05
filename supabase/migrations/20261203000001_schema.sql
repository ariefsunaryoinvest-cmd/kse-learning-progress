-- =====================================================================
-- KSE LEARNING PROGRESS — Skema database (Tahap 2)
-- STATUS: ditulis, BELUM dijalankan pada PostgreSQL sungguhan
-- (sandbox pengembangan tidak memiliki Postgres). Jalankan lewat
-- Supabase CLI (`supabase db reset`) dan laporkan setiap error.
-- =====================================================================

create schema if not exists private;

-- ---------- ENUM ----------
create type public.user_role              as enum ('manager','tutor','parent');
create type public.education_level        as enum ('PAUD','SD','SMP','SMA');
create type public.assessment_status      as enum ('draft','pending','revision','approved');
create type public.recommendation_category as enum ('mengulang','penguatan','lanjut');
create type public.recommendation_source  as enum ('sistem','tutor','manager');
create type public.verification_status    as enum ('belum_diverifikasi','terverifikasi');
create type public.content_origin         as enum ('resmi_pemerintah','lembaga');
create type public.approval_action        as enum ('submitted','approved','revision_requested');
create type public.report_kind            as enum ('mingguan','bulanan');

create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- ---------- 1. profiles ----------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        public.user_role not null,
  full_name   text not null check (length(trim(full_name)) > 0),
  phone       text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- 8. education_phases ----------
create table public.education_phases (
  id     smallint generated always as identity primary key,
  code   text not null unique check (code in ('FONDASI','A','B','C','D','E','F')),
  level  public.education_level not null,
  grades smallint[] not null,
  label  text not null
);

-- ---------- 7. subjects ----------
create table public.subjects (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,
  name       text not null unique,
  origin     public.content_origin not null default 'resmi_pemerintah',
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- 2. students ----------
create table public.students (
  id                uuid primary key default gen_random_uuid(),
  full_name         text not null check (length(trim(full_name)) > 0),
  nickname          text,
  class_label       text,                    -- label bebas, mis. 'TK B', 'Kelas 4A'
  education_level   public.education_level not null,
  grade             smallint not null,
  phase_id          smallint references public.education_phases(id),
  school_name       text,
  legacy_sheet_name text unique,             -- nama sheet Excel lama, untuk pencocokan migrasi
  is_active         boolean not null default true,
  archived_at       timestamptz,             -- 'hapus' siswa = arsip bila sudah punya riwayat
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint students_grade_matches_level check (
    (education_level = 'PAUD' and grade = 0) or      -- PAUD: kelas 0, label kelompok di class_label
    (education_level = 'SD'  and grade between 1 and 6) or
    (education_level = 'SMP' and grade between 7 and 9) or
    (education_level = 'SMA' and grade between 10 and 12))
);
create index students_level_idx on public.students(education_level, is_active);

create function private.students_set_phase() returns trigger
language plpgsql set search_path = '' as $$
begin
  select p.id into new.phase_id
  from public.education_phases p
  where p.level = new.education_level and new.grade = any (p.grades);
  return new;
end $$;
create trigger students_set_phase before insert or update of education_level, grade
  on public.students for each row execute function private.students_set_phase();

-- ---------- 3. parents ----------
create table public.parents (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------- 4. student_parents ----------
create table public.student_parents (
  student_id   uuid not null references public.students(id) on delete cascade,
  parent_id    uuid not null references public.parents(id)  on delete cascade,
  relationship text,
  created_at   timestamptz not null default now(),
  primary key (student_id, parent_id)
);
create index student_parents_parent_idx on public.student_parents(parent_id);

-- ---------- 5. tutors ----------
create table public.tutors (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null unique references public.profiles(id) on delete cascade,
  tutor_code   text not null unique          -- kode login & identitas tutor, mis. 'UL', 'IR', 'DN'
               check (tutor_code ~ '^[A-Z0-9]{2,10}$'),
  display_name text not null,
  is_active    boolean not null default true,
  archived_at  timestamptz,                  -- 'hapus' tutor = arsip; riwayat kerja tetap utuh
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- 6. tutor_students ----------
create table public.tutor_students (
  id          uuid primary key default gen_random_uuid(),
  tutor_id    uuid not null references public.tutors(id)   on delete cascade,
  student_id  uuid not null references public.students(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  ended_at    timestamptz,                   -- null = penugasan aktif
  unique (tutor_id, student_id)
);
create index tutor_students_student_idx on public.tutor_students(student_id);

-- ---------- 9. curriculum_sources ----------
create table public.curriculum_sources (
  id                  uuid primary key default gen_random_uuid(),
  title               text not null,
  doc_number          text,
  issuer              text,
  year                smallint,
  url                 text,
  level               public.education_level,
  phase_id            smallint references public.education_phases(id),
  origin              public.content_origin not null,
  verification_status public.verification_status not null default 'belum_diverifikasi',
  verified_by         uuid references public.profiles(id),
  verified_at         timestamptz,
  notes               text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint sources_verified_needs_actor check (
    verification_status <> 'terverifikasi' or (verified_by is not null and verified_at is not null))
);

-- ---------- 10. curriculum_elements ----------
create table public.curriculum_elements (
  id                  uuid primary key default gen_random_uuid(),
  subject_id          uuid not null references public.subjects(id),
  phase_id            smallint not null references public.education_phases(id),
  source_id           uuid references public.curriculum_sources(id),
  name                text not null,
  sort_order          int not null default 0,
  verification_status public.verification_status not null default 'belum_diverifikasi',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (subject_id, phase_id, name)
);

-- ---------- 11. learning_outcomes (Capaian Pembelajaran / CP) ----------
create table public.learning_outcomes (
  id                  uuid primary key default gen_random_uuid(),
  element_id          uuid not null references public.curriculum_elements(id) on delete cascade,
  source_id           uuid not null references public.curriculum_sources(id),
  description         text not null,
  verification_status public.verification_status not null default 'belum_diverifikasi',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ---------- 12. learning_objectives (Tujuan Pembelajaran) ----------
create table public.learning_objectives (
  id                  uuid primary key default gen_random_uuid(),
  outcome_id          uuid references public.learning_outcomes(id),
  subject_id          uuid not null references public.subjects(id),
  phase_id            smallint references public.education_phases(id),
  source_id           uuid references public.curriculum_sources(id),
  description         text not null,
  origin              public.content_origin not null default 'lembaga',
  verification_status public.verification_status not null default 'belum_diverifikasi',
  created_by          uuid default auth.uid() references public.profiles(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  -- tidak boleh mengaku resmi tanpa sumber dokumen
  constraint objectives_official_needs_source check (origin <> 'resmi_pemerintah' or source_id is not null)
);

-- ---------- 13. learning_materials ----------
create table public.learning_materials (
  id                  uuid primary key default gen_random_uuid(),
  objective_id        uuid references public.learning_objectives(id),
  subject_id          uuid not null references public.subjects(id),
  phase_id            smallint references public.education_phases(id),
  name                text not null check (length(trim(name)) > 0),
  origin              public.content_origin not null default 'lembaga',
  verification_status public.verification_status not null default 'belum_diverifikasi',
  created_by          uuid default auth.uid() references public.profiles(id),
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create unique index learning_materials_unique_name
  on public.learning_materials (subject_id, coalesce(phase_id, 0), lower(trim(name)));

-- ---------- 14. assessment_indicators ----------
create table public.assessment_indicators (
  id                  uuid primary key default gen_random_uuid(),
  material_id         uuid not null references public.learning_materials(id) on delete cascade,
  objective_id        uuid references public.learning_objectives(id),
  description         text not null,
  is_core             boolean not null default true,       -- kompetensi inti
  is_prerequisite     boolean not null default false,      -- kompetensi prasyarat
  sort_order          int not null default 0,
  origin              public.content_origin not null default 'lembaga',
  verification_status public.verification_status not null default 'belum_diverifikasi',
  created_by          uuid default auth.uid() references public.profiles(id),
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index assessment_indicators_material_idx on public.assessment_indicators(material_id);

-- ---------- 15. learning_sessions (data pertemuan) ----------
create table public.learning_sessions (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references public.students(id),
  tutor_id         uuid not null references public.tutors(id),
  session_date     date not null,
  duration_minutes smallint check (duration_minutes is null or duration_minutes between 1 and 480),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (id, student_id, tutor_id)
);
create index learning_sessions_student_date_idx on public.learning_sessions(student_id, session_date desc);
create index learning_sessions_tutor_idx on public.learning_sessions(tutor_id, session_date desc);

-- ---------- 16. assessments (satu record per materi per pertemuan; tidak pernah ditimpa) ----------
create table public.assessments (
  id                          uuid primary key default gen_random_uuid(),
  session_id                  uuid not null,
  student_id                  uuid not null,
  tutor_id                    uuid not null,
  material_id                 uuid not null references public.learning_materials(id),
  status                      public.assessment_status not null default 'draft',
  mastered_notes              text,   -- hal yang sudah dikuasai
  difficulties                text,   -- kesulitan yang ditemukan
  followup_solution           text,   -- solusi tindak lanjut
  tutor_notes                 text,   -- catatan perkembangan
  generated_description       text,   -- diisi server (deskripsi otomatis)
  tutor_recommendation        public.recommendation_category,
  tutor_recommendation_reason text,
  system_recommendation       public.recommendation_category,
  system_recommendation_reason text,
  final_recommendation        public.recommendation_category,
  final_recommendation_reason text,
  revision_reason             text,
  submitted_at                timestamptz,
  approved_at                 timestamptz,
  approved_by                 uuid references public.profiles(id),
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now(),
  foreign key (session_id, student_id, tutor_id)
    references public.learning_sessions (id, student_id, tutor_id),
  unique (session_id, material_id),
  constraint assessments_approved_complete check (
    status <> 'approved' or (approved_at is not null and final_recommendation is not null))
);
create index assessments_student_status_idx  on public.assessments(student_id, status);
create index assessments_material_student_idx on public.assessments(material_id, student_id, created_at);
create index assessments_tutor_status_idx     on public.assessments(tutor_id, status);
create index assessments_pending_idx          on public.assessments(status) where status = 'pending';

-- ---------- 17. assessment_details (skor 1–5 per indikator) ----------
create table public.assessment_details (
  id            uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  indicator_id  uuid not null references public.assessment_indicators(id),
  score         smallint not null check (score between 1 and 5),
  note          text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (assessment_id, indicator_id)
);
create index assessment_details_indicator_idx on public.assessment_details(indicator_id);

-- ---------- 18. progress_recommendations (riwayat rekomendasi) ----------
create table public.progress_recommendations (
  id            uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  source        public.recommendation_source not null,
  category      public.recommendation_category not null,
  reason        text not null check (length(trim(reason)) > 0),
  created_by    uuid default auth.uid() references public.profiles(id),
  created_at    timestamptz not null default now()
);
create index progress_recommendations_assessment_idx on public.progress_recommendations(assessment_id);

-- ---------- 19. assessment_approvals (jejak persetujuan/revisi; hanya-tambah) ----------
create table public.assessment_approvals (
  id            uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  action        public.approval_action not null,
  actor_id      uuid references public.profiles(id),
  reason        text,
  created_at    timestamptz not null default now(),
  constraint approvals_revision_needs_reason check (
    action <> 'revision_requested' or length(trim(coalesce(reason,''))) > 0)
);
create index assessment_approvals_assessment_idx on public.assessment_approvals(assessment_id, created_at);

-- ---------- 20. report_periods ----------
create table public.report_periods (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  kind       public.report_kind not null,
  start_date date not null,
  end_date   date not null,
  created_by uuid default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now(),
  check (end_date >= start_date),
  unique (kind, start_date, end_date)
);

-- ---------- 21. activity_logs ----------
create table public.activity_logs (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles(id) on delete set null,
  action       text not null,
  entity_table text not null,
  entity_id    uuid,
  old_data     jsonb,
  new_data     jsonb,
  created_at   timestamptz not null default now()
);
create index activity_logs_entity_idx on public.activity_logs(entity_table, entity_id, created_at desc);
create index activity_logs_actor_idx  on public.activity_logs(actor_id, created_at desc);

-- ---------- Tambahan: identitas lembaga ----------
create table public.institution_settings (
  id          boolean primary key default true check (id),   -- baris tunggal
  name        text not null default 'Bimbel KSE',
  full_name   text not null default 'Karunia Smart Education',
  app_name    text not null default 'KSE Learning Progress',
  tagline     text not null default 'Monitoring Progress, Growing Potential',
  address     text,
  phone       text,
  logo_path   text not null default '/assets/logo-kse.png',
  updated_at  timestamptz not null default now()
);

-- ---------- Tambahan: migrasi Excel (DATA HISTORIS, terpisah dari penilaian skala 1–5) ----------
create table public.legacy_import_batches (
  id          uuid primary key default gen_random_uuid(),
  filename    text not null,
  uploaded_by uuid default auth.uid() references public.profiles(id),
  row_count   int not null default 0,
  created_at  timestamptz not null default now()
);

create table public.legacy_records (
  id                   uuid primary key default gen_random_uuid(),
  batch_id             uuid not null references public.legacy_import_batches(id) on delete cascade,
  sheet_name           text not null,
  source_row           int  not null,
  student_id           uuid references public.students(id) on delete set null,
  subject_id           uuid references public.subjects(id) on delete set null,
  raw_subject          text,
  materi               text not null,
  kemampuan_dasar      text,
  analisis_keterangan  text,
  solusi_tindak_lanjut text,
  tutor_raw            text,                         -- teks asli kolom TUTOR, tidak diubah
  tutor_id             uuid references public.tutors(id) on delete set null,
  extracted_date       date,                         -- hanya bila tertulis di sel; TIDAK dikarang
  date_confirmed       boolean not null default false,
  review_flags         text[] not null default '{}',
  content_hash         text not null,
  is_historical        boolean not null default true check (is_historical),
  created_at           timestamptz not null default now(),
  unique (sheet_name, content_hash)                  -- cegah duplikasi per siswa
);
create index legacy_records_student_idx on public.legacy_records(student_id);

-- ---------- updated_at ----------
do $$ declare t text; begin
  foreach t in array array['profiles','students','tutors','curriculum_sources','curriculum_elements',
    'learning_outcomes','learning_objectives','learning_materials','assessment_indicators',
    'learning_sessions','assessments','assessment_details','institution_settings'] loop
    execute format('create trigger set_updated_at before update on public.%I
                    for each row execute function private.set_updated_at()', t);
  end loop; end $$;
