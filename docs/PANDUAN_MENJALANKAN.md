# Panduan pemasangan untuk pemula (Supabase + menjalankan aplikasi)

Kode ini belum pernah dijalankan. Nama menu Supabase bisa sedikit berubah dari yang tertulis di sini; yang penting adalah nama fiturnya.
Jika ada yang tidak cocok atau muncul error, salin teks error-nya apa adanya dan kirim ke saya.

## Gambaran besar
- **Supabase** = tempat database dan sistem login (di internet). Anda hanya perlu membuat proyek dan menempelkan SQL.
- **Aplikasi (folder ini)** = tampilan web. Dijalankan di komputer dulu untuk uji, lalu dipasang di **Vercel** supaya bisa dibuka dari mana saja.
- Dua "kunci" menghubungkan keduanya. Kunci **publishable** boleh terlihat di browser. Kunci **secret** setara kunci master: jangan dikirim ke siapa pun, jangan ditempel di chat, jangan masuk ke GitHub.

## A. Persiapan di komputer (sekali saja)
1. Pasang **Node.js versi LTS** dari nodejs.org (klik tombol LTS, ikuti installer). Cek di Terminal/Command Prompt: `node -v` harus menampilkan angka versi.
2. Pasang **Visual Studio Code** (opsional tapi memudahkan).
3. Ekstrak `kse-learning-progress.zip` ke satu folder, mis. `Documents/kse-learning-progress`.

## B. Membuat proyek Supabase
1. Buka **supabase.com** → Sign up (bisa pakai akun Google/GitHub).
2. Buat **Organization** bila diminta (nama bebas, mis. "KSE"), lalu **New project**.
3. Isi: **Name** `kse-learning-progress`; **Database password**: buat yang kuat dan **simpan di password manager/catatan aman** (tidak dipakai aplikasi sehari-hari, tetapi dibutuhkan jika suatu saat perlu akses langsung ke database); **Region**: pilih yang terdekat dengan Indonesia (Southeast Asia / Singapore).
4. Klik **Create new project**, tunggu beberapa menit sampai status siap.
5. Soal paket: paket gratis cocok untuk uji coba, tetapi proyek gratis bisa dijeda otomatis bila lama tidak dipakai dan umumnya tanpa backup harian. Untuk pemakaian nyata oleh bimbel (±60 siswa, data jadi bukti kerja tutor), pertimbangkan paket berbayar. Cek halaman harga Supabase untuk syarat terbaru.

## C. Menjalankan SQL (membuat tabel dan aturan keamanan)
1. Menu kiri → **SQL Editor** → **New query**.
2. Buka file `supabase/migrations/20261203000001_schema.sql` dengan VS Code/Notepad, **salin seluruh isinya**, tempel di editor, klik **Run**. Hasil yang benar: tulisan **Success** (tanpa merah).
3. Ulangi untuk `…000002_security.sql`, lalu `…000003_seed.sql`. **Urutan wajib 01 → 02 → 03.** Jalankan satu per satu.
4. Jika Supabase menampilkan peringatan (mis. query berisi operasi "destructive"), baca dulu; untuk file ini aman dilanjutkan.
5. Cek hasil: query baru, tempel, Run:
```sql
select (select count(*) from public.education_phases) as fase,
       (select count(*) from public.subjects) as mapel,
       (select count(*) from public.curriculum_sources) as sumber;
```
Hasil yang diharapkan: fase = 7, mapel = 8, sumber = 2. Menu **Table Editor** harus menampilkan tabel seperti `students`, `tutors`, `assessments`.
6. **Jika ada error merah:** jangan jalankan ulang file yang sama (akan muncul "already exists"). Karena proyek masih kosong, cara paling aman: kirim teks error ke saya, lalu hapus proyek (Project Settings → General → Delete project) dan buat proyek baru setelah file diperbaiki.

## D. Mematikan pendaftaran mandiri
Menu **Authentication** → **Sign In / Providers** (atau **Providers**) → bagian **User Signups** → matikan **Allow new users to sign up** → Save.
Tujuannya: hanya Admin yang bisa membuat akun; orang asing tidak bisa mendaftar sendiri.

## E. Akun Admin pertama
1. **Authentication** → **Users** → **Add user** → **Create new user**. Isi email dan password Anda, **centang Auto Confirm User**, Create.
2. Salin **User UID** (deretan huruf-angka panjang) dari daftar user.
3. **SQL Editor** → query baru, ganti teks `UUID-DISINI` dan nama, lalu Run:
```sql
insert into public.profiles (id, role, full_name)
values ('UUID-DISINI', 'manager', 'Nama Admin');
```
Tanpa langkah ini, login akan ditolak karena akun belum punya peran.

## F. Mengambil kunci untuk aplikasi
1. Klik tombol **Connect** di bagian atas proyek, atau menu **Project Settings → API Keys**.
2. Salin: **Project URL** (`https://xxxx.supabase.co`) dan **Publishable key** (`sb_publishable_…`).
3. Di tab **Publishable and secret API keys**, bila belum ada kunci, klik **Create new API Keys**, lalu salin **Secret key** (`sb_secret_…`). Kunci lama (`anon`/`service_role`) sedang dihentikan Supabase; pakai yang baru.

## G. Menjalankan aplikasi di komputer
1. Buka Terminal/Command Prompt di folder proyek (VS Code: menu Terminal → New Terminal).
2. Buat file pengaturan: salin `.env.example` menjadi `.env.local` (Mac/Linux: `cp .env.example .env.local`; Windows: `copy .env.example .env.local`). Buka `.env.local`, ganti tiga nilai dengan URL, publishable key, dan secret key dari langkah F. Simpan.
3. Jalankan:
```bash
npm install
npm run typecheck
npm run dev
```
`npm install` butuh internet dan beberapa menit. Jika `typecheck` menampilkan error, salin dan kirim ke saya. Lalu buka **http://localhost:3000** di browser.

## H. Uji manual
1. Login dengan email Admin → masuk `/admin`.
2. Menu Siswa: tambah siswa PAUD (kelas 0), SD kelas 4, SMA kelas 11. Coba SD kelas 9: harus ditolak.
3. Menu Tutor: buat tutor kode `UL` + password. Buat kode `UL` lagi: harus ditolak.
4. Keluar, login dengan kode `UL` + password → halaman Tutor. Password salah → pesan error.
5. Admin → Ganti password `UL` → password lama tidak berlaku lagi.
6. Hapus tutor `UL` (belum punya pertemuan) → hilang permanen dan tidak bisa login.
7. Login sebagai tutor lalu buka `localhost:3000/admin` → diarahkan kembali ke halaman Tutor.

## I. Masalah yang sering muncul
| Gejala | Kemungkinan penyebab |
|---|---|
| "permission denied for table …" | File 02 belum dijalankan penuh (bagian GRANT) |
| Login Admin selalu gagal | Langkah E.3 belum dilakukan, atau email/password salah |
| Gagal membuat tutor | Secret key salah/kosong di `.env.local`; atau Supabase menolak email internal `kse-tutor.local` (kirim pesan error ke saya) |
| Perubahan `.env.local` tidak terbaca | Hentikan `npm run dev` (Ctrl+C), jalankan lagi |

## J. Memasang online (Vercel), setelah lokal berjalan
1. Unggah folder ke GitHub (repository **private**; `.env.local` tidak ikut karena sudah di `.gitignore`).
2. vercel.com → Add New Project → pilih repository tersebut.
3. Di **Environment Variables** isi tiga variabel yang sama seperti `.env.local` (secret key tanpa awalan `NEXT_PUBLIC_`). Deploy.
4. Buka alamat `*.vercel.app` (sudah HTTPS) dan ulangi uji manual H. Domain sendiri diatur di Settings → Domains.

## K. Pembaruan 4 Des 2026 (kurikulum awal, akun orang tua, impor Excel)
1. **Hentikan** aplikasi (Ctrl+C), lalu **timpa** folder `src`, `public`, dan file `package.json` dan `next.config.mjs` dari zip terbaru. Jangan sentuh `.env.local`.
2. Di Terminal: `npm install` (memasang pustaka Excel), lalu `npm run typecheck`, lalu `npm run dev`.
3. Di Supabase **SQL Editor**, jalankan **dua file baru**, masing-masing di *New query* yang kosong, berurutan:
   - `supabase/migrations/20261204000002_parent_accounts.sql` (kolom username orang tua)
   - `supabase/migrations/20261204000001_kurikulum_awal.sql` (154 materi dan 466 indikator awal; aman diulang)
4. Cek: `select count(*) from public.learning_materials;` → 154.

### Uji
- Admin → Siswa: unduh template Excel, isi 2–3 siswa dengan username orang tua, **Periksa berkas** lalu **Simpan**, unduh daftar akun.
- Keluar, login dengan username orang tua → melihat halaman anak. Penilaian baru muncul setelah disetujui admin.
- Tutor → Penilaian Baru: materi sudah tersedia sesuai fase siswa; cukup pilih skor 1–5 dan isi saran singkat.

### Uji di HP
Selama masih di komputer: HP dan komputer pada Wi-Fi yang sama, buka alamat `Network` yang tampil di Terminal (mis. `http://192.168.1.3:3000`) di Chrome (Android) dan Safari (iPhone). Uji penuh di HP baru bermakna setelah aplikasi dipasang online (HTTPS).
