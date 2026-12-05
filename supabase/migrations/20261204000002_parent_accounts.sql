-- Akun orang tua: login memakai username (dipetakan ke email internal), diatur admin.
alter table public.parents add column if not exists username text unique
  check (username is null or username ~ '^[a-z0-9._-]{4,30}$');

-- Alasan revisi hanya untuk tutor & admin: dikosongkan saat penilaian disetujui (riwayatnya tetap ada di assessment_approvals),
-- supaya tidak terbaca orang tua lewat API.
create or replace function private.clear_revision_on_approve() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'approved' and old.status <> 'approved' then new.revision_reason := null; end if;
  return new;
end $$;
drop trigger if exists clear_revision_on_approve on public.assessments;
create trigger clear_revision_on_approve before update on public.assessments
  for each row execute function private.clear_revision_on_approve();
