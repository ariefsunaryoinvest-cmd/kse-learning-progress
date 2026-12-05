# Input siswa: langsung di aplikasi atau impor CSV

Dua cara, dua-duanya hanya untuk Admin:
1. **Satu per satu** lewat formulir di halaman Siswa (tambah, ubah, arsipkan/hapus).
2. **Impor CSV**: unduh `template-siswa.csv` dari aplikasi, isi, lalu unggah. `contoh-siswa.csv` hanya untuk melihat cara pengisian; jangan diunggah.

## Kolom
| Kolom | Wajib | Isi |
|---|---|---|
| nama_lengkap | ya | Nama siswa |
| nama_panggilan | tidak | |
| jenjang | ya | `PAUD`, `SD`, `SMP`, atau `SMA` |
| kelas | ya | PAUD = `0`; SD 1–6; SMP 7–9; SMA 10–12 |
| label_kelas | tidak | Bebas, mis. `TK B`, `Kelas 4A` |
| sekolah | tidak | |
| kode_tutor | tidak | Kode tutor yang sudah ada (mis. `UL`); lebih dari satu dipisah `;` |
| nama_orang_tua, username_orang_tua, password_orang_tua | tidak | Akun login orang tua; password kosong = dibuat acak dan ditampilkan sekali setelah impor |

Akun orang tua tidak diimpor lewat CSV (butuh password dan penghubungan per anak); dibuat dan dihubungkan di halaman Orang Tua.

## Aturan impor
- Dibaca sebagai UTF-8, pemisah koma. Pratinjau ditampilkan dulu; tidak ada yang tersimpan sebelum Admin menekan "Simpan".
- Baris bermasalah ditandai dan dilewati, baris benar tetap bisa disimpan: jenjang tidak dikenal, kelas tidak cocok dengan jenjang, nama kosong, kode tutor tidak ditemukan.
- Peringatan duplikat bila nama + jenjang + kelas sama dengan siswa yang sudah ada; Admin memilih lewati atau tetap tambah (dua anak bisa saja bernama sama).
- Fase kurikulum diisi otomatis dari jenjang dan kelas.
