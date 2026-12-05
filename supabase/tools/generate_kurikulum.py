#!/usr/bin/env python3
"""Membuat supabase/migrations/20261204000001_kurikulum_awal.sql.

PENTING: ini kurikulum AWAL BUATAN LEMBAGA (origin='lembaga', belum_diverifikasi), disusun dari pola topik
Kurikulum Merdeka yang umum dan dari materi pada Excel lama KSE. BUKAN salinan CP resmi Kemendikdasmen.
Penulisan indikator: awali "[P] " untuk kemampuan prasyarat; selain itu dianggap kemampuan inti.
"""
import os

D = {}  # (kode_mapel, kode_fase) -> [(nama materi, [indikator...])]
def add(subj, phase, name, inds): D.setdefault((subj, phase), []).append((name, inds))

# ===================== MATEMATIKA =====================
M = "MTK"
add(M,"A","Bilangan cacah sampai 100",["Membaca dan menulis bilangan sampai 100","Membandingkan dan mengurutkan bilangan sampai 100","Menyebutkan nilai tempat puluhan dan satuan"])
add(M,"A","Penjumlahan dan pengurangan sampai 100",["[P] Membaca dan menulis bilangan sampai 100","Menjumlahkan bilangan sampai 100","Mengurangkan bilangan sampai 100","Menyelesaikan soal cerita penjumlahan dan pengurangan"])
add(M,"A","Pengenalan perkalian dan pembagian",["[P] Menjumlahkan bilangan sampai 100","Memahami perkalian sebagai penjumlahan berulang","Memahami pembagian sebagai pembagian sama banyak"])
add(M,"A","Bangun datar dan bangun ruang sederhana",["Mengenal bangun datar (persegi, persegi panjang, segitiga, lingkaran)","Mengenal bangun ruang sederhana (kubus, balok, bola)","Mengelompokkan benda berdasarkan bentuknya"])
add(M,"A","Pengukuran tidak baku dan waktu",["Mengukur panjang dengan satuan tidak baku","Membandingkan panjang dan berat benda","Menyebutkan satuan waktu (hari, minggu, bulan)"])
add(M,"B","Bilangan sampai 10.000",["Membaca, menulis, dan membandingkan bilangan sampai 10.000","Menyebutkan nilai tempat (ribuan, ratusan, puluhan, satuan)","Membulatkan bilangan ke puluhan dan ratusan terdekat"])
add(M,"B","Penjumlahan dan pengurangan bilangan besar",["[P] Menyebutkan nilai tempat bilangan","Menjumlahkan bilangan sampai 10.000 dengan cara bersusun","Mengurangkan bilangan sampai 10.000 dengan cara bersusun","Menyelesaikan soal cerita penjumlahan dan pengurangan"])
add(M,"B","Perkalian dan pembagian",["[P] Memahami perkalian sebagai penjumlahan berulang","Menggunakan perkalian 1 sampai 10 dengan lancar","Mengalikan bilangan dua dan tiga angka dengan satu angka","Membagi bilangan dengan bilangan satu angka","Menyelesaikan soal cerita perkalian dan pembagian"])
add(M,"B","Pecahan sederhana",["Mengenal pecahan sebagai bagian dari keseluruhan","Membandingkan pecahan sederhana","Menjumlahkan dan mengurangkan pecahan berpenyebut sama"])
add(M,"B","Bangun datar: ciri, keliling, dan luas",["Mengidentifikasi ciri-ciri bangun datar (sisi, sudut, sisi sejajar)","Menghitung keliling persegi dan persegi panjang","Menghitung luas persegi dan persegi panjang"])
add(M,"B","Pengukuran panjang, berat, dan volume",["Mengukur dan mengonversi satuan panjang (km, m, cm, mm)","Mengukur dan mengonversi satuan berat (kg, g)","Mengenal satuan volume (liter dan mililiter)"])
add(M,"B","Waktu dan penyajian data",["Membaca jam dan menghitung durasi waktu","Membaca data dalam piktogram dan diagram batang","Menyajikan data sederhana dalam diagram"])
add(M,"B","Sudut dan ruas garis",["Mengenal ruas garis, garis sejajar, dan garis berpotongan","Mengenal sudut dan titik sudut","Membandingkan besar sudut"])
add(M,"C","Bilangan besar dan operasi hitung campuran",["Membaca dan menulis bilangan sampai jutaan","Menyelesaikan operasi hitung campuran","Menyelesaikan soal cerita operasi hitung"])
add(M,"C","Faktor, kelipatan, FPB, dan KPK",["Menentukan faktor dan kelipatan suatu bilangan","Menentukan FPB dan KPK dua bilangan","Menyelesaikan soal cerita FPB dan KPK"])
add(M,"C","Pecahan, desimal, dan persen",["[P] Mengenal pecahan sebagai bagian dari keseluruhan","Mengubah bentuk pecahan, desimal, dan persen","Menjumlahkan dan mengurangkan pecahan berpenyebut berbeda","Mengalikan dan membagi pecahan"])
add(M,"C","Bilangan bulat",["Mengenal bilangan bulat positif dan negatif","Menjumlahkan dan mengurangkan bilangan bulat","Menyelesaikan soal cerita bilangan bulat"])
add(M,"C","Perbandingan dan skala",["Memahami perbandingan dua besaran","Menyelesaikan soal perbandingan senilai","Menggunakan skala pada denah dan peta"])
add(M,"C","Luas bangun datar dan lingkaran",["Menghitung luas segitiga, jajargenjang, dan trapesium","Menghitung keliling dan luas lingkaran","Menyelesaikan soal luas bangun gabungan"])
add(M,"C","Bangun ruang: volume dan luas permukaan",["Mengidentifikasi unsur kubus dan balok","Menghitung volume kubus dan balok","Menghitung luas permukaan kubus dan balok"])
add(M,"C","Data: rata-rata, median, dan modus",["Menentukan rata-rata (mean), median, dan modus","Menyajikan data dalam tabel dan diagram","Membaca dan menafsirkan data"])
add(M,"D","Bilangan bulat dan pecahan",["Menyelesaikan operasi bilangan bulat","Menyelesaikan operasi bilangan pecahan dan desimal","Menyelesaikan soal cerita bilangan"])
add(M,"D","Perbandingan dan aritmetika sosial",["Menyelesaikan perbandingan senilai dan berbalik nilai","Menghitung untung, rugi, diskon, dan pajak","Menghitung bunga tunggal"])
add(M,"D","Bentuk aljabar",["Menyederhanakan bentuk aljabar","Mengoperasikan penjumlahan, pengurangan, dan perkalian aljabar","Memfaktorkan bentuk aljabar sederhana"])
add(M,"D","Persamaan dan pertidaksamaan linear satu variabel",["Menyelesaikan persamaan linear satu variabel","Menyelesaikan pertidaksamaan linear satu variabel","Menyelesaikan soal cerita persamaan linear"])
add(M,"D","Himpunan",["Menyatakan himpunan dengan berbagai cara","Menentukan irisan, gabungan, selisih, dan komplemen","Menyelesaikan soal cerita dengan diagram Venn"])
add(M,"D","Fungsi dan persamaan garis lurus",["Memahami relasi dan fungsi","Menentukan gradien garis lurus","Menentukan persamaan garis lurus"])
add(M,"D","Sistem persamaan linear dua variabel",["Menyelesaikan SPLDV dengan substitusi dan eliminasi","Menyelesaikan soal cerita SPLDV"])
add(M,"D","Teorema Pythagoras",["Menggunakan teorema Pythagoras untuk mencari sisi segitiga siku-siku","Menyelesaikan soal cerita Pythagoras","Mengenali tripel Pythagoras"])
add(M,"D","Bangun ruang",["Menghitung volume dan luas permukaan prisma dan limas","Menghitung volume dan luas permukaan tabung, kerucut, dan bola","Menyelesaikan soal cerita bangun ruang"])
add(M,"D","Lingkaran dan garis singgung",["Menghitung keliling dan luas lingkaran","Menghitung panjang busur dan luas juring","Memahami sudut pusat dan sudut keliling"])
add(M,"D","Kesebangunan, kekongruenan, dan transformasi",["Menentukan syarat kesebangunan dan kekongruenan","Menyelesaikan soal kesebangunan","Melakukan transformasi (translasi, refleksi, rotasi, dilatasi)"])
add(M,"D","Statistika dan peluang",["Menentukan mean, median, dan modus","Menyajikan dan menafsirkan data dalam diagram","Menghitung peluang suatu kejadian"])
add(M,"D","Bilangan berpangkat dan bentuk akar",["Menyelesaikan operasi bilangan berpangkat","Menyederhanakan bentuk akar","Menulis bilangan dalam notasi ilmiah"])
add(M,"D","Persamaan dan fungsi kuadrat",["Menyelesaikan persamaan kuadrat","Menggambar grafik fungsi kuadrat","Menyelesaikan soal cerita persamaan kuadrat"])
add(M,"E","Eksponen dan logaritma",["Menyelesaikan operasi eksponen","Menyelesaikan operasi dan persamaan logaritma","Menggunakan sifat-sifat logaritma"])
add(M,"E","Persamaan dan fungsi kuadrat",["Menyelesaikan persamaan kuadrat","Menentukan sifat dan grafik fungsi kuadrat","Menyelesaikan soal penerapan fungsi kuadrat"])
add(M,"E","Sistem persamaan dan pertidaksamaan",["Menyelesaikan sistem persamaan linear tiga variabel","Menyelesaikan pertidaksamaan linear dan kuadrat","Menyelesaikan soal cerita sistem persamaan"])
add(M,"E","Fungsi",["Menentukan domain dan range fungsi","Menentukan fungsi komposisi dan fungsi invers","Menggambar grafik fungsi"])
add(M,"E","Trigonometri",["Menggunakan perbandingan trigonometri pada segitiga siku-siku","Menentukan nilai trigonometri sudut istimewa","Menyelesaikan soal aturan sinus dan kosinus"])
add(M,"E","Vektor",["Menentukan dan mengoperasikan vektor","Menentukan panjang vektor dan perkalian skalar","Menyelesaikan soal penerapan vektor"])
add(M,"E","Statistika dan peluang",["Menyajikan dan menafsirkan data","Menentukan ukuran pemusatan dan penyebaran data","Menghitung peluang kejadian"])
add(M,"F","Barisan dan deret",["Menentukan suku dan jumlah deret aritmetika","Menentukan suku dan jumlah deret geometri","Menyelesaikan soal penerapan barisan dan deret"])
add(M,"F","Matriks",["Mengoperasikan matriks","Menentukan determinan dan invers matriks","Menyelesaikan sistem persamaan dengan matriks"])
add(M,"F","Trigonometri lanjut",["Menggunakan rumus jumlah dan selisih sudut","Menyelesaikan persamaan trigonometri","Menggambar grafik fungsi trigonometri"])
add(M,"F","Limit dan turunan",["Menentukan limit fungsi aljabar","Menentukan turunan fungsi aljabar","Menyelesaikan soal penerapan turunan"])
add(M,"F","Integral",["Menentukan integral tak tentu fungsi aljabar","Menghitung integral tentu","Menghitung luas daerah dengan integral"])
add(M,"F","Peluang dan statistika lanjut",["Menggunakan permutasi dan kombinasi","Menghitung peluang kejadian majemuk","Menafsirkan data kelompok dan sebaran data"])

# ===================== BAHASA INGGRIS =====================
E = "ING"
add(E,"A","Greetings and introducing myself",["Menyapa dan menjawab sapaan sederhana","Memperkenalkan diri (name, age)","Menyebutkan anggota keluarga"])
add(E,"A","Numbers, colors, and shapes",["Menyebutkan angka 1–20","Menyebutkan nama warna","Menyebutkan nama bentuk sederhana"])
add(E,"A","Things around me (classroom and animals)",["Menyebutkan nama benda di kelas","Menyebutkan nama hewan","Menyebutkan bagian tubuh"])
add(E,"B","Verb to be and subject pronouns",["Mengenal subject pronouns (I, you, he, she, it, we, they)","Menggunakan am, is, are dengan tepat","Membuat kalimat sederhana dengan to be"])
add(E,"B","Telling time (What time is it?)",["Memahami angka dalam bahasa Inggris","Membaca jam (o'clock, half past, quarter)","Menanyakan dan menjawab waktu"])
add(E,"B","Daily activities",["Menyebutkan kosakata kegiatan sehari-hari","Menyusun kalimat tentang kegiatan sehari-hari","Menggunakan kata keterangan waktu (in the morning, after school)"])
add(E,"B","Vocabulary: fruits, jobs, and school things",["Menyebutkan nama buah","Menyebutkan nama pekerjaan","Menyebutkan benda-benda di sekolah"])
add(E,"B","There is and there are",["Membedakan there is dan there are","Menyebutkan jumlah benda dengan there is/are","Membuat kalimat tentang benda di sekitar"])
add(E,"B","Like and likes (preferences)",["Memahami penggunaan like dan likes","Mengungkapkan hal yang disukai","Menanyakan hal yang disukai orang lain"])
add(E,"C","Simple present tense",["Menyusun kalimat simple present (positif)","Menyusun kalimat negatif dan pertanyaan","Menggunakan -s/-es pada subjek orang ketiga tunggal"])
add(E,"C","Present continuous (verb-ing)",["[P] Menggunakan am, is, are dengan tepat","Mengenal action words dan bentuk verb-ing","Menyusun kalimat present continuous"])
add(E,"C","Describing people, places, and things",["Menyebutkan kosakata adjective","Menyusun kalimat deskripsi sederhana","Menulis paragraf deskripsi pendek"])
add(E,"C","Prepositions and directions",["Menggunakan preposisi tempat (in, on, under, next to)","Menanyakan dan memberi arah sederhana","Membaca denah sederhana dalam bahasa Inggris"])
add(E,"C","Simple past tense",["Mengenal bentuk lampau (regular dan irregular)","Menyusun kalimat simple past","Menceritakan kegiatan kemarin"])
add(E,"D","Tenses: present, past, and future",["Menggunakan simple present dan present continuous","Menggunakan simple past dan past continuous","Menggunakan simple future (will, be going to)"])
add(E,"D","Descriptive and recount text",["Memahami struktur dan ciri descriptive text","Memahami struktur dan ciri recount text","Menulis teks descriptive atau recount pendek"])
add(E,"D","Narrative and procedure text",["Memahami struktur narrative text","Memahami struktur procedure text","Menjawab pertanyaan pemahaman bacaan"])
add(E,"D","Functional texts (announcement, invitation, notice)",["Memahami isi pengumuman dan undangan","Memahami pesan pada pemberitahuan dan iklan","Menulis teks fungsional pendek"])
add(E,"D","Modals, comparison, and conditional",["Menggunakan modals (can, must, should)","Menggunakan comparative dan superlative","Menggunakan conditional sentence tipe 1"])
add(E,"D","Passive voice and present perfect",["Menyusun kalimat pasif sederhana","Menggunakan present perfect","Mengubah kalimat aktif menjadi pasif"])
add(E,"E","Grammar review: tenses and modals",["Menggunakan berbagai tenses dengan tepat","Menggunakan modal verbs dengan tepat","Memperbaiki kesalahan tata bahasa pada kalimat"])
add(E,"E","Narrative, recount, and descriptive text",["Memahami struktur dan unsur kebahasaan narrative text","Memahami recount dan descriptive text","Menulis teks naratif atau deskriptif"])
add(E,"E","Procedure, report, and news item text",["Memahami struktur procedure dan report text","Memahami struktur dan isi news item","Menjawab soal pemahaman bacaan"])
add(E,"E","Conditional sentences and passive voice",["Menggunakan conditional sentence tipe 1, 2, dan 3","Menggunakan passive voice berbagai tenses","Mengubah kalimat aktif dan pasif"])
add(E,"F","Argumentative texts (exposition and discussion)",["Memahami struktur analytical dan hortatory exposition","Mengidentifikasi argumen dan pendapat penulis","Menulis teks argumentatif pendek"])
add(E,"F","Reported speech and relative clauses",["Mengubah kalimat langsung menjadi tidak langsung","Menggunakan relative clauses (who, which, that)","Menggabungkan kalimat dengan relative clause"])
add(E,"F","Reading and listening comprehension",["Menentukan ide pokok dan informasi rinci","Menyimpulkan makna tersirat","Memahami percakapan dan monolog berbahasa Inggris"])

# ===================== IPAS (SD) =====================
P = "IPAS"
add(P,"B","Keanekaragaman hayati",["Menyebutkan contoh keanekaragaman flora dan fauna","Menjelaskan manfaat keanekaragaman hayati","Menjelaskan cara menjaga kelestarian makhluk hidup"])
add(P,"B","Gaya",["Menjelaskan pengertian gaya","Menyebutkan macam-macam gaya (gravitasi, gesek, otot, magnet)","Menjelaskan pengaruh gaya pada benda"])
add(P,"B","Energi",["Menjelaskan pengertian energi","Menyebutkan macam-macam energi dan contohnya","Menyebutkan perubahan bentuk energi dalam kehidupan"])
add(P,"B","Sumber daya alam dan pelestariannya",["Menyebutkan macam-macam sumber daya alam","Membedakan sumber daya alam yang dapat dan tidak dapat diperbarui","Menjelaskan cara melestarikan sumber daya alam"])
add(P,"B","Bagian tubuh makhluk hidup dan siklus hidup",["Menyebutkan bagian tubuh tumbuhan dan hewan beserta fungsinya","Menjelaskan siklus hidup hewan","Menjelaskan siklus hidup tumbuhan"])
add(P,"B","Wujud zat dan perubahannya",["Membedakan wujud zat padat, cair, dan gas","Menjelaskan perubahan wujud benda","Memberi contoh perubahan wujud dalam kehidupan"])
add(P,"B","Kebutuhan manusia",["Membedakan kebutuhan dan keinginan","Menyebutkan kebutuhan primer, sekunder, dan tersier","Mengelompokkan contoh kebutuhan sehari-hari"])
add(P,"B","Kegiatan ekonomi: produksi, distribusi, konsumsi",["Menjelaskan konsep produksi, distribusi, dan konsumsi","Menyebutkan contoh kegiatan jual beli","Menjelaskan peran produsen dan konsumen"])
add(P,"B","Norma dan aturan",["Menjelaskan pengertian norma","Membedakan peraturan tertulis dan tidak tertulis","Menjelaskan sanksi jika melanggar aturan"])
add(P,"B","Peran dan interaksi sosial",["Menyebutkan peran dan tugas di rumah dan sekolah","Menjelaskan bentuk interaksi sosial di sekitar","Menjelaskan tanggung jawab di masyarakat"])
add(P,"B","Keragaman budaya Indonesia",["Menyebutkan keragaman suku, bahasa, dan budaya Indonesia","Menjelaskan sikap menghargai perbedaan","Menyebutkan contoh rumah adat, pakaian, dan tarian daerah"])
add(P,"B","Bunyi dan cahaya",["Menjelaskan sumber dan perambatan bunyi","Menjelaskan sifat-sifat cahaya","Memberi contoh pemanfaatan bunyi dan cahaya"])
add(P,"C","Sistem organ tubuh manusia",["Menyebutkan organ dan fungsi sistem pencernaan","Menyebutkan organ dan fungsi sistem pernapasan","Menyebutkan organ dan fungsi sistem peredaran darah"])
add(P,"C","Ekosistem dan rantai makanan",["Menjelaskan komponen ekosistem","Menyusun rantai dan jaring-jaring makanan","Menjelaskan peran produsen, konsumen, dan pengurai"])
add(P,"C","Listrik dan magnet",["Menjelaskan rangkaian listrik sederhana","Membedakan konduktor dan isolator","Menjelaskan sifat dan manfaat magnet"])
add(P,"C","Bumi dan tata surya",["Menjelaskan rotasi dan revolusi bumi","Menjelaskan terjadinya siang-malam dan musim","Menyebutkan anggota tata surya"])
add(P,"C","Perubahan lingkungan dan bencana alam",["Menyebutkan penyebab dan dampak bencana alam","Menjelaskan upaya mitigasi bencana","Menjelaskan cara menjaga lingkungan"])
add(P,"C","Kerajaan dan sejarah Indonesia",["Menyebutkan kerajaan-kerajaan di Indonesia","Menjelaskan peninggalan sejarah","Menjelaskan pengaruh sejarah pada kehidupan sekarang"])
add(P,"C","Kenampakan alam dan kegiatan ekonomi daerah",["Menyebutkan kenampakan alam Indonesia","Menjelaskan hubungan lingkungan dengan mata pencaharian","Menjelaskan potensi daerah"])

# ===================== IPA (SMP) =====================
A = "IPA"
add(A,"D","Pengukuran dan besaran",["Membedakan besaran pokok dan turunan","Menggunakan alat ukur dan satuan dengan tepat","Mengonversi satuan"])
add(A,"D","Klasifikasi makhluk hidup",["Mengelompokkan makhluk hidup berdasarkan ciri","Menggunakan kunci determinasi sederhana","Menjelaskan tingkatan takson"])
add(A,"D","Zat dan perubahannya",["Menjelaskan partikel penyusun zat","Membedakan unsur, senyawa, dan campuran","Membedakan perubahan fisika dan kimia"])
add(A,"D","Suhu, kalor, dan pemuaian",["Menjelaskan konsep suhu dan alat ukurnya","Menghitung kalor pada perubahan suhu dan wujud","Menjelaskan pemuaian zat"])
add(A,"D","Gerak dan gaya",["Menjelaskan gerak lurus (kecepatan dan percepatan)","Menerapkan hukum Newton","Menyelesaikan soal sederhana gerak dan gaya"])
add(A,"D","Usaha, energi, dan pesawat sederhana",["Menghitung usaha dan energi","Menjelaskan perubahan bentuk energi","Menjelaskan jenis dan keuntungan pesawat sederhana"])
add(A,"D","Getaran, gelombang, dan bunyi",["Menjelaskan getaran, amplitudo, dan frekuensi","Membedakan gelombang transversal dan longitudinal","Menjelaskan sifat-sifat bunyi"])
add(A,"D","Cahaya dan alat optik",["Menjelaskan sifat-sifat cahaya","Menjelaskan pembentukan bayangan pada cermin dan lensa","Menjelaskan cara kerja alat optik"])
add(A,"D","Listrik dan kemagnetan",["Menjelaskan arus, tegangan, dan hambatan","Menganalisis rangkaian seri dan paralel","Menjelaskan sifat magnet dan elektromagnet"])
add(A,"D","Sistem organ manusia",["Menjelaskan sistem pencernaan dan pernapasan","Menjelaskan sistem peredaran darah dan ekskresi","Menjelaskan sistem gerak dan koordinasi"])
add(A,"D","Ekosistem dan lingkungan",["Menjelaskan komponen dan interaksi dalam ekosistem","Menjelaskan aliran energi dan daur materi","Menjelaskan dampak pencemaran dan pelestarian lingkungan"])
add(A,"D","Asam, basa, dan garam",["Membedakan sifat asam, basa, dan garam","Menggunakan indikator asam-basa","Menjelaskan manfaat dan bahaya dalam kehidupan"])
add(A,"D","Bumi dan tata surya",["Menjelaskan struktur bumi dan lempeng tektonik","Menjelaskan gerak bumi dan bulan","Menjelaskan sistem tata surya"])
add(A,"D","Pewarisan sifat dan bioteknologi",["Menjelaskan konsep gen dan pewarisan sifat","Menjelaskan hukum Mendel sederhana","Menjelaskan penerapan bioteknologi"])

# ===================== FISIKA (SMA) =====================
F = "FIS"
add(F,"E","Besaran, satuan, dan pengukuran",["Menggunakan besaran dan satuan SI","Melakukan pengukuran dengan angka penting","Menjumlahkan dan menguraikan vektor"])
add(F,"E","Kinematika gerak lurus",["Menganalisis GLB dan GLBB","Menggunakan grafik gerak","Menyelesaikan soal gerak jatuh bebas"])
add(F,"E","Dinamika gerak (Hukum Newton)",["Menerapkan hukum Newton I, II, dan III","Menganalisis gaya gesek","Menyelesaikan soal dinamika pada bidang datar dan miring"])
add(F,"E","Usaha, energi, dan momentum",["Menghitung usaha dan energi","Menerapkan hukum kekekalan energi","Menerapkan impuls dan momentum"])
add(F,"E","Suhu, kalor, dan perpindahan kalor",["Menghitung kalor dan asas Black","Menjelaskan perpindahan kalor","Menjelaskan pemuaian"])
add(F,"E","Gelombang dan energi terbarukan",["Menjelaskan besaran gelombang","Menjelaskan fenomena gelombang","Menjelaskan sumber energi terbarukan"])
add(F,"F","Gerak parabola dan gerak melingkar",["Menganalisis gerak parabola","Menganalisis gerak melingkar beraturan","Menyelesaikan soal gaya sentripetal"])
add(F,"F","Fluida statis dan dinamis",["Menerapkan tekanan hidrostatis dan hukum Pascal","Menerapkan hukum Archimedes","Menerapkan asas Bernoulli"])
add(F,"F","Termodinamika",["Menjelaskan hukum termodinamika","Menganalisis proses gas ideal","Menghitung efisiensi mesin kalor"])
add(F,"F","Gelombang bunyi dan cahaya",["Menjelaskan intensitas dan taraf intensitas bunyi","Menjelaskan efek Doppler","Menjelaskan interferensi dan difraksi cahaya"])
add(F,"F","Listrik statis dan dinamis",["Menerapkan hukum Coulomb dan medan listrik","Menganalisis rangkaian arus searah","Menerapkan hukum Ohm dan Kirchhoff"])
add(F,"F","Medan magnet dan induksi elektromagnetik",["Menentukan medan magnet dan gaya Lorentz","Menerapkan induksi elektromagnetik","Menjelaskan transformator"])
add(F,"F","Fisika modern",["Menjelaskan teori atom","Menjelaskan efek fotolistrik","Menjelaskan relativitas dan radioaktivitas"])

# ===================== KIMIA (SMA) =====================
K = "KIM"
add(K,"E","Struktur atom dan tabel periodik",["Menjelaskan perkembangan model atom","Menentukan konfigurasi elektron","Menjelaskan sifat periodik unsur"])
add(K,"E","Ikatan kimia dan bentuk molekul",["Menjelaskan ikatan ion, kovalen, dan logam","Menentukan bentuk molekul","Menjelaskan gaya antarmolekul"])
add(K,"E","Hukum dasar kimia dan stoikiometri",["Menerapkan hukum-hukum dasar kimia","Menghitung mol dan massa molar","Menghitung pereaksi pembatas"])
add(K,"E","Larutan elektrolit dan nonelektrolit",["Membedakan larutan elektrolit dan nonelektrolit","Menjelaskan daya hantar listrik larutan","Menuliskan reaksi ionisasi"])
add(K,"E","Reaksi redoks",["Menentukan bilangan oksidasi","Menentukan oksidator dan reduktor","Menyetarakan reaksi redoks"])
add(K,"E","Hidrokarbon dan minyak bumi",["Menamai alkana, alkena, dan alkuna","Menjelaskan isomer","Menjelaskan fraksi minyak bumi dan dampaknya"])
add(K,"F","Termokimia",["Membedakan reaksi eksoterm dan endoterm","Menghitung perubahan entalpi","Menggunakan hukum Hess"])
add(K,"F","Laju reaksi",["Menjelaskan faktor yang memengaruhi laju reaksi","Menentukan orde dan persamaan laju","Menjelaskan teori tumbukan"])
add(K,"F","Kesetimbangan kimia",["Menjelaskan kesetimbangan dinamis","Menghitung tetapan kesetimbangan","Menerapkan asas Le Chatelier"])
add(K,"F","Asam, basa, dan penyangga",["Menghitung pH asam dan basa","Menjelaskan titrasi asam-basa","Menjelaskan larutan penyangga dan hidrolisis garam"])
add(K,"F","Kelarutan dan sifat koligatif",["Menghitung Ksp dan kelarutan","Menghitung sifat koligatif larutan","Menjelaskan penerapan sifat koligatif"])
add(K,"F","Elektrokimia",["Menjelaskan sel volta","Menjelaskan sel elektrolisis dan hukum Faraday","Menjelaskan korosi dan pencegahannya"])
add(K,"F","Kimia organik dan biomolekul",["Menjelaskan gugus fungsi senyawa organik","Menjelaskan benzena dan turunannya","Menjelaskan polimer dan biomolekul"])

# ===================== BIOLOGI (SMA) =====================
B = "BIO"
add(B,"E","Ruang lingkup biologi dan metode ilmiah",["Menjelaskan objek dan cabang biologi","Menjelaskan langkah metode ilmiah","Menggunakan mikroskop dan alat laboratorium"])
add(B,"E","Keanekaragaman hayati dan klasifikasi",["Menjelaskan tingkat keanekaragaman hayati","Mengklasifikasikan makhluk hidup","Menjelaskan upaya pelestarian"])
add(B,"E","Virus dan archaebacteria/eubacteria",["Menjelaskan struktur dan reproduksi virus","Menjelaskan ciri dan peran bakteri","Menjelaskan pencegahan penyakit akibat virus dan bakteri"])
add(B,"E","Ekosistem dan perubahan lingkungan",["Menjelaskan komponen dan interaksi ekosistem","Menjelaskan daur biogeokimia","Menjelaskan dampak perubahan lingkungan"])
add(B,"F","Sel dan jaringan",["Menjelaskan struktur dan fungsi organel sel","Menjelaskan transpor membran","Menjelaskan jenis jaringan hewan dan tumbuhan"])
add(B,"F","Sistem organ manusia",["Menjelaskan sistem pencernaan dan pernapasan","Menjelaskan sistem peredaran darah dan ekskresi","Menjelaskan sistem koordinasi, gerak, dan imun"])
add(B,"F","Metabolisme dan enzim",["Menjelaskan sifat dan cara kerja enzim","Menjelaskan fotosintesis","Menjelaskan respirasi seluler"])
add(B,"F","Pertumbuhan dan perkembangan",["Menjelaskan faktor pertumbuhan dan perkembangan","Menjelaskan hormon pada tumbuhan","Menjelaskan pembelahan sel (mitosis dan meiosis)"])
add(B,"F","Pewarisan sifat",["Menjelaskan struktur DNA dan sintesis protein","Menerapkan hukum Mendel","Menjelaskan mutasi dan kelainan genetik"])
add(B,"F","Evolusi dan bioteknologi",["Menjelaskan teori evolusi dan bukti evolusi","Menjelaskan prinsip bioteknologi","Menjelaskan penerapan dan dampak bioteknologi"])

# ===================== CALISTUNG (lembaga) =====================
C = "CALISTUNG"
for ph in ("FONDASI","A"):
    add(C,ph,"Membaca: huruf dan suku kata",["Mengenal huruf vokal dan konsonan","Membaca suku kata","Membaca kata sederhana"])
    add(C,ph,"Membaca kata dan kalimat sederhana",["[P] Membaca suku kata","Membaca kata dengan lancar","Membaca kalimat sederhana"])
    add(C,ph,"Menulis huruf, kata, dan kalimat",["Menulis huruf dengan rapi","Menulis kata sederhana","Menulis kalimat sederhana"])
    add(C,ph,"Berhitung: angka dan penjumlahan sederhana",["Mengenal dan menulis angka 1–20","Membilang dan mencocokkan jumlah benda","Menyelesaikan penjumlahan sederhana"])
    add(C,ph,"Berhitung: pengurangan sederhana",["[P] Mengenal dan menulis angka 1–20","Menyelesaikan pengurangan sederhana","Menyelesaikan soal cerita sederhana"])

def q(s): return s.replace("'", "''")
out = []
out.append("""-- =====================================================================
-- KURIKULUM AWAL KSE (dibuat otomatis oleh supabase/tools/generate_kurikulum.py)
-- BUKAN salinan CP resmi Kemendikdasmen. Semua baris: origin='lembaga', belum_diverifikasi.
-- Aman dijalankan ulang: materi yang sudah ada dilewati.
-- =====================================================================
create function private.seed_material(p_subject text, p_phase text, p_name text, p_indicators text[])
returns void language plpgsql set search_path = '' as $$
declare sid uuid; pid smallint; mid uuid; i int; ind text; pre boolean;
begin
  select id into sid from public.subjects where code = p_subject;
  select id into pid from public.education_phases where code = p_phase;
  if sid is null or pid is null then raise exception 'mapel/fase tidak ditemukan: % %', p_subject, p_phase; end if;
  select id into mid from public.learning_materials
   where subject_id = sid and coalesce(phase_id, 0) = pid and lower(trim(name)) = lower(trim(p_name));
  if mid is not null then return; end if;
  insert into public.learning_materials(subject_id, phase_id, name, origin, verification_status)
  values (sid, pid, p_name, 'lembaga', 'belum_diverifikasi') returning id into mid;
  for i in 1 .. array_length(p_indicators, 1) loop
    ind := p_indicators[i]; pre := ind like '[P] %';
    insert into public.assessment_indicators(material_id, description, is_core, is_prerequisite, sort_order, origin, verification_status)
    values (mid, case when pre then substr(ind, 5) else ind end, not pre, pre, i, 'lembaga', 'belum_diverifikasi');
  end loop;
end $$;
""")
n_m = n_i = 0
for (s, ph), mats in D.items():
    for name, inds in mats:
        arr = ", ".join("'" + q(x) + "'" for x in inds)
        out.append(f"select private.seed_material('{s}', '{ph}', '{q(name)}', array[{arr}]);")
        n_m += 1; n_i += len(inds)
out.append("\ndrop function private.seed_material(text, text, text, text[]);")
path = os.path.join(os.path.dirname(__file__), "..", "migrations", "20261204000001_kurikulum_awal.sql")
open(path, "w", encoding="utf-8").write("\n".join(out) + "\n")
print(f"{n_m} materi, {n_i} indikator -> {os.path.normpath(path)}")
from collections import Counter
c = Counter((s) for (s, _), mats in D.items() for _ in mats)
print(dict(c))
