# Akun, login, dan pengelolaan oleh Admin

"Admin" di antarmuka = role `manager` di database.

## Login
- **Tutor:** kode tutor (mis. `UL`) + password. Supabase Auth butuh email, jadi aplikasi memetakan kode ke email internal
  tak terkirim (`ul@tutor.kse.internal`). Tutor tidak perlu punya email.
- **Admin dan orang tua:** email + password.
- Pendaftaran mandiri dimatikan. Semua akun dibuat Admin.

## Admin mengelola tutor (server action, service role di server saja)
| Aksi | Efek |
|---|---|
| Tambah tutor | Isi kode, nama, password awal → buat akun Auth + `profiles` + `tutors`. Kode harus unik, huruf besar/angka, 2–10 karakter. |
| Atur/reset password | Admin mengisi password baru per tutor. Password tidak pernah disimpan atau ditampilkan ulang; hanya dikirim ke Supabase Auth (di-hash di sana). |
| Hapus tutor | Jika belum punya pertemuan: dihapus permanen. Jika sudah punya: **diarsipkan** (`is_active=false`, login diblokir). Pertemuan lama tetap ada karena itu bukti kerjanya. |
| Tugaskan siswa | Atur siswa mana yang boleh diisi tiap tutor (`tutor_students`). |

## Admin mengelola siswa
- Tambah satu per satu, atau **impor daftar ±60 siswa dari Excel/CSV** (fitur akan dibuat).
- Hapus: permanen bila belum punya riwayat; bila sudah ada, diarsipkan. Database menolak penghapusan permanen siswa yang punya pertemuan
  (foreign key), jadi riwayat tidak bisa hilang tanpa sengaja.
- Hubungkan siswa ke akun orang tua.

## Pengisian = bukti kerja tutor
- Tutor memilih siswa → **tanggal pertemuan** → mapel, materi, skor. Satu pertemuan boleh berisi beberapa materi.
- Pencatatan ditegakkan database: tutor pencatat diambil dari akun yang login (tidak bisa memilih nama tutor lain), waktu input dicatat server
  dan tidak bisa diubah, tanggal pertemuan tidak boleh di masa depan, dan setiap perubahan masuk log aktivitas.
- Admin dapat melihat rekap per tutor (jumlah pertemuan, tanggal, siswa) dari data ini.

## Orang tua
Hanya melihat penilaian berstatus `approved` untuk anaknya sendiri. Draft, menunggu persetujuan, dan revisi tidak pernah terlihat.
