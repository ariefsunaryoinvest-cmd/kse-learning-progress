-- Data awal. Tidak ada CP/materi resmi yang diisi di sini: isi kurikulum
-- hanya boleh masuk setelah dokumen resminya dibaca dan diverifikasi.
insert into public.education_phases(code, level, grades, label) values
  ('FONDASI','PAUD', array[0]::smallint[], 'Fase Fondasi (PAUD)'),
  ('A','SD',  array[1,2]::smallint[],   'Fase A (Kelas I–II)'),
  ('B','SD',  array[3,4]::smallint[],   'Fase B (Kelas III–IV)'),
  ('C','SD',  array[5,6]::smallint[],   'Fase C (Kelas V–VI)'),
  ('D','SMP', array[7,8,9]::smallint[], 'Fase D (Kelas VII–IX)'),
  ('E','SMA', array[10]::smallint[],    'Fase E (Kelas X)'),
  ('F','SMA', array[11,12]::smallint[], 'Fase F (Kelas XI–XII)');

insert into public.subjects(code, name, origin) values
  ('MTK',  'Matematika',     'resmi_pemerintah'),
  ('ING',  'Bahasa Inggris', 'resmi_pemerintah'),
  ('IPAS', 'IPAS',           'resmi_pemerintah'),  -- SD
  ('IPA',  'IPA',            'resmi_pemerintah'),  -- SMP (Fase D); perlu diverifikasi terhadap struktur kurikulum
  ('FIS',  'Fisika',         'resmi_pemerintah'),  -- SMA
  ('KIM',  'Kimia',          'resmi_pemerintah'),  -- SMA
  ('BIO',  'Biologi',        'resmi_pemerintah'),  -- SMA
  ('CALISTUNG', 'Calistung', 'lembaga');           -- ada di Excel lama (sheet RANIA); bukan mapel CP, putusan manager

-- Sumber kurikulum: metadata dikonfirmasi dari siaran pers resmi Kemendikdasmen,
-- tetapi teks CP dari PDF resmi belum dibaca → status tetap BELUM diverifikasi.
insert into public.curriculum_sources(title, doc_number, issuer, year, url, origin, notes) values
 ('Capaian Pembelajaran pada Pendidikan Anak Usia Dini, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah',
  '046/H/KR/2025', 'Badan Standar, Kurikulum, dan Asesmen Pendidikan (BSKAP)', 2025,
  'https://kurikulum.kemendikdasmen.go.id/panduan-mapel', 'resmi_pemerintah',
  'Nomor keputusan dikonfirmasi dari siaran pers Kemendikdasmen 23 Juni 2026. PDF resmi belum dibaca; verifikasi manual diperlukan.'),
 ('Perubahan atas Keputusan Kepala BSKAP Nomor 046/H/KR/2025 (hanya Agama dan Budi Pekerti)',
  '020 Tahun 2026', 'Badan Kebijakan Pendidikan Dasar dan Menengah (BKPDM)', 2026,
  'https://www.kemendikdasmen.go.id/siaran-pers/15636-capaian-pembelajaran-baru-telah-terbit-yang-berubah-hanya-mata-pelajaran-agama-dan-budi-pekerti',
  'resmi_pemerintah',
  'Menurut siaran pers 520/sipers/A6/VI/2026 (23 Juni 2026), perubahan terbatas pada Agama dan Budi Pekerti; CP mapel lain tetap mengacu 046/H/KR/2025.');

insert into public.institution_settings default values;
