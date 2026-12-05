# Analisis "SI ULAT-JUNIOR 1.xlsx" (bahan Tahap 9 — Migrasi Excel)

Dibaca langsung dari file. Judul tiap sheet: **PROGRAM SI ULAT**. Baris 2 = header
(MATERI | KEMAMPUAN DASAR | ANALISIS KETERANGAN | SOLUSI TINDAK LANJUT | TUTOR).
Dimensi sheet tercatat sampai Z984/Z1013 tetapi hanya kolom A–E dan baris pendek yang berisi; sisanya kosong.
Tidak ada baris tersembunyi, komentar sel, atau warna isian.

## Jumlah baris materi (di luar baris judul mapel)

| Sheet | Baris | Pengelompokan mapel di Excel |
|---|---|---|
| ALEA | 30 | Matematika, IPAS, Bahasa Inggris |
| NADHIRA | 27 | Matematika, IPAS, Bahasa Inggris |
| RANIA | 25 | **Tidak ada baris mapel**; hampir semua "Calistung", ada baris English |
| SIENNA | 9 | Bahasa Inggris, Matematika, IPAS |
| NADILA | 5 | Bahasa Inggris, Matematika, IPAS |
| Irsyad | 4 | Bahasa Inggris, Matematika, IPAS |
| **Total** | **100** | |

## Temuan yang harus ditangani importer

**Tutor (kolom E)** — 100 sel, 18 variasi tulisan:
- Ms. DN 38; Ms. IR 26 (21 polos + 5 bertanda tanggal); "Done" 10; Ms. Ln 5 (Ms Ln / Ms. Ln / Ms.Ln);
  Ms. YN 4 (termasuk "mrs. yn"); Mr. YY 3; Ms. DW 3; Ms. SS 3; "UL" 3; Ms. Dc 2 ("ms. dc"); "ms enji" 1; **kosong 2** (RANIA baris 10 dan 20).
- "Done" kemungkinan penanda selesai, bukan nama tutor → jangan dibuat akun tutor; simpan teks asli di `tutor_raw`, beri flag.
- "UL" dan "ms enji" tidak bisa dipastikan siapa → minta manager memetakan.
- Aturan normalisasi yang diusulkan: trim, rapikan spasi, buang gelar (Ms/Mr/Mrs + titik), huruf besar, buang "(tanggal)" ke kolom tanggal.

**Tanggal** — hanya 5 baris yang memuat tanggal, tertanam di sel tutor, dan semuanya Ms. IR:
28/4/26 (ALEA 15, NADHIRA 15) dan 13/4/26 (ALEA 25, NADHIRA 23, RANIA 21). Hari 28 dan 13 tidak mungkin bulan,
jadi formatnya hari/bulan/tahun. Pemilik **sudah mengonfirmasi bahwa ini tanggal pertemuan**, jadi disimpan sebagai
`extracted_date` dengan `date_confirmed = true` (13 dan 28 April 2026). **95 baris lain tidak punya tanggal dan tidak akan diberi tanggal.**

**Duplikasi**
- Duplikat persis dalam satu sheet: NADHIRA baris 12 dan 13 → satu dibuang (aturan `unique (sheet_name, content_hash)`).
- Teks Kemampuan Dasar + Analisis identik **antar siswa** (7 kelompok), mis. "Penguatan: What time is it" pada
  NADHIRA 32 / SIENNA 5 / NADILA 5, dan "IPAS: Keanekaragaman Hayati" pada ALEA 21 dan NADHIRA 20 (termasuk tutor "UL").
  Ini bukan duplikat yang dibuang (siswanya berbeda), tetapi diberi flag "teks identik antar siswa" karena
  kemungkinan salin-tempel dan analisisnya belum tentu cocok untuk anak tersebut.
- RANIA baris 12: kolom Solusi sama persis dengan kolom Analisis (kemungkinan salah tempel).

**Kebersihan data**
- ALEA B11 hanya berisi spasi → perlakukan kosong.
- NADILA: ada "\n" di akhir sel (A10, B8) dan salah ketik "iswa" (C8). Typo lain: "dihaparkan", "Lnajut", "sehimgga", "quizz".
- Nama materi tidak seragam: "MTK (…)" / "Bangun datar" / "bangun datar"; "English: …" / "English : …"; "Calistung" / "CALISTUNG" / "calistung " → normalisasi huruf dan spasi hanya untuk pencocokan, teks asli tetap disimpan.
- Beberapa baris menggabungkan dua mapel ("Calistung, english", RANIA 26).

**Mapel**
- Baris judul mapel (hanya kolom A terisi) dipakai sebagai pengelompok. Untuk RANIA tidak ada, jadi mapel
  ditebak dari awalan materi ("English", "Calistung") dan **wajib dikonfirmasi manager** di layar pencocokan.
- **Calistung bukan mapel dalam daftar Anda dan bukan mapel CP.** Saya menyiapkannya sebagai mapel berstatus
  "lembaga". Perlu keputusan: tetap dipakai, atau dipetakan ke Bahasa Indonesia/Matematika Fase A?
- Isi sheet RANIA (membaca, menulis, berhitung dasar) menunjukkan jenjang awal. Skema kini menerima PAUD (kelas 0 + label kelompok), SD 1–6, SMP 7–9, SMA 10–12.

**Sifat data** — kolom "Kemampuan Dasar" adalah tujuan buatan tutor/lembaga, bukan CP resmi. Semua baris masuk sebagai
**DATA HISTORIS** (`legacy_records`), tanpa skor 1–5, dan tidak tampil di grafik maupun dashboard orang tua kecuali manager memutuskan lain.

## Keputusan yang saya butuhkan dari Anda
1. ~~Calistung~~ Sudah dijawab: mapel lembaga.
2. ~~Jenjang~~ Sudah dijawab: siswa mencakup PAUD sampai SMA. Kelas tiap siswa tetap perlu diisi (untuk 6 siswa Excel ini: kelas apa?).
3. Kode tutor seperti UL adalah kode resmi tutor. Masih belum jelas: "ms enji" dan arti "Done" di kolom tutor.
4. ~~Tanggal dalam kurung~~ Sudah dijawab: tanggal pertemuan.
5. Apakah orang tua boleh melihat data historis? (Saat ini: tidak, hanya manager.)
