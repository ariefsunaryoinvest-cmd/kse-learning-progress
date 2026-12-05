# KSE Learning Progress
Bimbel KSE — Karunia Smart Education · "Monitoring Progress, Growing Potential"

## Status (3 Des 2026)
| Tahap | Status |
|---|---|
| 1 Riset kurikulum | Sebagian: nomor keputusan dikonfirmasi, teks CP belum diverifikasi → `docs/SUMBER_KURIKULUM.md` |
| 2 Arsitektur + database | **Ditulis, belum dijalankan** → `supabase/migrations/` |
| 3 Autentikasi & hak akses | **Ditulis, belum dijalankan**: login kode tutor/email, middleware, `requireRole` |
| 4 Dashboard Admin | Sebagian: dashboard angka, kelola siswa, kelola tutor (tambah/hapus/arsip/ganti password) |
| 5–8, 10 | Belum dimulai (form penilaian, persetujuan, orang tua, laporan PDF, uji keamanan) |
| 9 Migrasi Excel | Analisis selesai → `docs/ANALISIS_EXCEL.md`; importer belum dibuat |
| Impor siswa Excel/CSV + akun orang tua | Ditulis, belum dijalankan (`docs/IMPOR_SISWA_CSV.md` perlu disesuaikan kolomnya) |
| Dashboard orang tua | Dasar: daftar anak, grafik, riwayat deskripsi (belum PDF/laporan bulanan) |
| Kurikulum awal lembaga | 154 materi / 466 indikator, bukan CP resmi (`supabase/tools/generate_kurikulum.py`) |
| Design system KSE | Token warna/tipografi dan komponen dasar (`tailwind.config.ts`, `src/components/ui`) |
| Logo | Tersimpan tanpa perubahan di `public/assets/logo-kse.png` |

Cara menjalankan: `docs/PANDUAN_MENJALANKAN.md`.

Belum ada yang pernah dijalankan, belum ada yang online, dan belum ada pengujian. Sintaks TypeScript sudah diperiksa; `npm install`, build, dan tes belum.

## Isi migration
1. `…01_schema.sql` — 21 tabel yang diminta + `institution_settings`, `legacy_import_batches`, `legacy_records`.
2. `…02_security.sql` — fungsi peran, trigger penjaga, audit log, RLS.
3. `…03_seed.sql` — fase A–F, mapel, metadata sumber kurikulum, identitas lembaga. Tidak ada CP yang dikarang.

## Aturan yang ditegakkan di database (bukan hanya di UI)
- Setiap pertemuan × materi = satu baris `assessments` baru; riwayat tidak pernah ditimpa (`unique (session_id, material_id)`).
- Orang tua hanya melihat `approved` untuk anaknya; draft/pending/revision tidak terlihat. Rekomendasi internal dan jejak revisi tidak terlihat orang tua.
- Tutor hanya melihat siswa yang ditugaskan; tidak bisa menyetujui, dan akun tutor tidak bisa menjadi manager.
- Status hanya boleh berpindah lewat jalur yang sah; isi terkunci saat pending/approved; revisi wajib beralasan.
- Skor dibatasi 1–5 dan hanya bisa diubah saat draft/revisi; indikator harus milik materi yang dinilai.
- Semua perubahan nilai/status tercatat di `activity_logs`; jejak persetujuan terisi otomatis dan tidak bisa diubah lewat API.
- Data kurikulum buatan tutor otomatis `lembaga` + `belum_diverifikasi`; status resmi wajib punya sumber dokumen.

## Keputusan pemilik (3 Des 2026)
- Calistung = mapel lembaga. Siswa ±60. Tutor masuk dengan kode (UL, IR, …); Admin menambah/mengarsipkan tutor dan siswa serta mengatur password tiap tutor → `docs/AKUN_DAN_HAK_AKSES.md`.
- Tanggal pada penilaian = tanggal pertemuan, diinput langsung oleh tutor sebagai bukti kerja.

- Siswa mencakup **PAUD sampai SMA** (PAUD = kelas 0, Fase Fondasi). Input siswa langsung di aplikasi atau impor CSV → `docs/IMPOR_SISWA_CSV.md`, `public/templates/`.
- Tanggal dalam kurung pada Excel lama = tanggal pertemuan (5 baris, terkonfirmasi).

## Konvensi
`auth.uid() IS NULL` dianggap konteks server tepercaya (service role). Kunci service role hanya di server Next.js.
Matikan pendaftaran mandiri di Supabase Auth; akun dibuat oleh manager lewat server action.

## Keterbatasan yang diketahui
- Rekomendasi `sistem` dan `generated_description` hanya bisa ditulis server/manager (tutor diblokir trigger). Mesin aturannya (TypeScript) belum ditulis.
- Tutor melihat penilaian approved milik tutor lain untuk siswa yang ditugaskan (supaya bisa membandingkan perkembangan). Ubah `assessments_select` bila tidak diinginkan.
- Manager dapat menarik penilaian approved kembali ke revisi (tercatat); orang tua langsung tidak melihatnya.

## Langkah uji berikutnya
Jalankan migration di proyek Supabase kosong; buat 3 akun (manager/tutor/orang tua) dan uji dengan skenario di bagian O prompt
(termasuk: orang tua tidak bisa membaca draft, tutor tidak bisa menyetujui, update skor pada penilaian pending ditolak).
