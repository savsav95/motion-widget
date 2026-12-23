/** Panduan singkat per gaya untuk popup ⓘ di menu: cocok untuk apa, contoh judul, kurang cocok untuk apa, dan tips naskah. */
export interface StyleGuide { fit: string[]; topics: string[]; avoid: string; tips: string[] }

export const STYLE_GUIDE: Record<string, StyleGuide> = {
  flat: {
    fit: ['Kisah sehari-hari', 'Keuangan & tips hidup', 'Kesehatan', 'Parenting & keluarga', 'Cerita motivasi'],
    topics: ['Kenapa Gaji Selalu Habis di Tengah Bulan?', 'Kebiasaan Pagi yang Bikin Hidup Lebih Teratur', 'Kisah Ibu yang Berjuang Membesarkan 3 Anak', 'Bahaya Begadang untuk Tubuhmu', 'Cara Menabung untuk Anak Kos'],
    avoid: 'Data penuh angka, peta, atau kisah kuno/legenda.',
    tips: ['Tulis kegiatan yang jelas (menyapu, memasak, naik motor) agar tokoh memerankannya.', 'Sebut tempatnya (di dapur, di kamar, di kantor) agar latar tepat.', 'Angka (gaji naik 20%) tampil sebagai benda (grafik, koin), bukan tulisan.', 'Satu kalimat = satu adegan.'],
  },
  stickman: {
    fit: ['Psikologi & kebiasaan', 'Produktivitas', 'Fakta unik', 'Komedi ringan', 'Penjelasan konsep sederhana'],
    topics: ['Kenapa Kita Suka Menunda Pekerjaan?', '5 Tanda Kamu Terlalu Capek Bekerja', 'Efek Domino: Kebiasaan Kecil yang Mengubah Hidup', 'Apa yang Terjadi Jika Tidak Tidur 3 Hari?'],
    avoid: 'Topik yang butuh tampilan mewah atau suasana sejarah.',
    tips: ['Judul besar di layar cocok untuk poin-poin bernomor.'],
  },
  papercut: {
    fit: ['Dongeng & cerita anak', 'Kisah inspiratif', 'Cerita keluarga', 'Fabel'],
    topics: ['Si Kancil dan Buaya', 'Kisah Anak Penjual Koran yang Jadi Guru', 'Dongeng Sebelum Tidur: Bintang yang Hilang', 'Hari Pertama Masuk Sekolah'],
    avoid: 'Berita serius, data, atau topik teknis.',
    tips: ['Gerak stop-motion terasa hangat — cocok untuk narasi pelan dan lembut.'],
  },
  caveman: {
    fit: ['Sejarah manusia purba', 'Evolusi & asal-usul', 'Kehidupan zaman batu', 'Komedi "zaman dulu"'],
    topics: ['Bagaimana Manusia Purba Menemukan Api?', 'Kehidupan Manusia Gua 10.000 Tahun Lalu', 'Asal-usul Uang: Dari Barter ke Koin', 'Manusia Purba Pertama di Indonesia'],
    avoid: 'Kehidupan modern (kantor, HP, kendaraan).',
    tips: ['Sebut hewan purba, gua, batu, tombak agar aset khasnya muncul.'],
  },
  whiteboard: {
    fit: ['Edukasi & penjelasan', 'Bisnis & keuangan', 'Tips belajar', 'Materi sekolah', 'Langkah-langkah (tutorial)'],
    topics: ['Cara Kerja Bunga Bank Dijelaskan Sederhana', '3 Langkah Mulai Usaha dari Rumah', 'Kenapa Langit Berwarna Biru?', 'Rumus Mengatur Gaji 50/30/20'],
    avoid: 'Cerita penuh aksi atau suasana mistis.',
    tips: ['Sebut angka dan kata kunci yang jelas — akan ditulis besar di papan.'],
  },
  editorial: {
    fit: ['Berita & analisis', 'Bisnis & ekonomi', 'Teknologi', 'Opini & esai', 'Perbandingan'],
    topics: ['Kenapa Harga Beras Terus Naik?', 'Perang Dagang AS vs China dalam 60 Detik', 'AI Akan Menggantikan Pekerjaan Ini', 'Startup yang Bangkrut Meski Dapat Triliunan'],
    avoid: 'Dongeng anak dan cerita fiksi.',
    tips: ['Kalimat tegas dan padat. Angka dan kutipan tampil sebagai tipografi besar.'],
  },
  dataviz: {
    fit: ['Statistik & data', 'Ekonomi & keuangan pribadi', 'Perbandingan negara', 'Tren dari tahun ke tahun', 'Penjelasan sebab-akibat', 'Tips & daftar langkah'],
    topics: ['Penduduk Indonesia dari 1960 sampai Sekarang', 'Negara dengan Utang Terbesar di Dunia', 'Harga Emas 10 Tahun Terakhir', 'Berapa Persen Gaji Habis untuk Makan?', 'Kenapa Anak Muda Susah Beli Rumah?'],
    avoid: 'Cerita fiksi panjang dengan banyak tokoh dan dialog.',
    tips: ['Grafik HANYA memakai angka yang ada di naskah. Angka boleh ditulis dengan huruf ("tujuh puluh persen").', '"70 persen" → donat/kotak 10×10; "7 dari 10 orang" → deretan orang; "naik dari 300 juta menjadi 500 juta" → garis naik; "tiga kali lipat" → kotak membesar; 3+ angka → grafik batang/garis.', 'Kalimat tanpa angka tetap digambar: "karena/sehingga" → alur sebab→akibat, daftar dengan koma → daftar centang, "dibanding/sedangkan" atau "mitos… padahal…" → dua kolom, pertanyaan → tanda tanya besar, kalimat biasa → ikon sketsa/peta pikiran.', 'Sebut sumbernya ("Menurut BPS…") → label sumber muncul di bawah grafik.'],
  },
  map: {
    fit: ['Sejarah & perang', 'Geopolitik', 'Perjalanan & penjelajahan', 'Asal-usul suatu bangsa'],
    topics: ['Kenapa Rusia Menyerang Ukraina?', 'Jalur Rempah: Kenapa Eropa Datang ke Nusantara', 'Kejayaan Majapahit dari Peta', 'Hilangnya Pesawat MH370'],
    avoid: 'Kisah sehari-hari tanpa tempat yang jelas.',
    tips: ['Sebut nama negara/kota — kamera terbang dan zoom ke tempat itu otomatis.', 'Tulis "dari X ke Y", "menyerang", "tahun 1293", "perang/tsunami/gempa/meletus", atau angka (230.000 korban) — panah, angka tahun, efek kejadian, dan kartu angka muncul sendiri.', 'Pilih "Tampilan peta": kuno, taktis gelap, atau modern terang.', 'Provinsi Indonesia bisa disorot (Jawa Tengah, Aceh, Papua...). Kata "menjepit", "dikepung", "garis depan", "migrasi/jalur dagang/menyebar", "malam hari", "hujan/kemarau", atau ≥3 negara dengan angka memunculkan efek khusus.', 'Kabupaten/kota juga bisa disorot (Bantul, Kota Surabaya...). Negara lama (Uni Soviet, Yugoslavia, Hindia Belanda) digambar dengan batas zamannya.', 'Tulis "X mencaplok/menguasai Y" → wilayah Y berubah warna; "Uni Soviet bubar" atau "dulu ..., kini ..." → peta lama bergeser jadi peta baru.', 'Sebut tempat di dalam kota (Hotel Yamato, Monas, Gedung Sate) → kamera zoom dekat dengan denah kota.', 'Sebut ≥3 tahun berbeda → pita waktu muncul. Tokoh terkenal (Diponegoro, Napoleon, Soekarno) muncul sebagai kartu medali bernama.'],
  },
  kinetic: {
    fit: ['Kutipan & motivasi', 'Fakta cepat', 'Iklan & promo singkat', 'Daftar poin'],
    topics: ['5 Kalimat yang Mengubah Cara Berpikirmu', 'Fakta Unik yang Jarang Diketahui', 'Promo Toko: Diskon Akhir Tahun', 'Kata-Kata Bijak untuk Pagi Hari'],
    avoid: 'Cerita panjang dengan banyak tokoh.',
    tips: ['Kalimat pendek dan bertenaga paling bagus untuk teks bergerak.'],
  },
  planet: {
    fit: ['Fakta tata surya (Matahari, Bulan, planet-planet)', 'Astronomi populer & sains luar angkasa', 'Perbandingan ukuran & jarak benda langit', 'Bumi dilihat dari angkasa (siang, malam, fajar)', 'Kisah misi & stasiun luar angkasa', 'Renungan "betapa kecilnya kita"'],
    topics: ['Seberapa Kecil Bumi Kita?', 'Kenapa Saturnus Punya Cincin?', '5 Fakta Matahari yang Jarang Diketahui', 'Satu Hari di Venus Lebih Lama dari Setahunnya', 'Indonesia Dilihat dari Luar Angkasa', 'Jupiter, Raksasa Penjaga Tata Surya', 'Mars, Planet Merah yang Dulu Berair'],
    avoid: 'Cerita bertokoh sehari-hari, tips keuangan, kesehatan, horor — semuanya di luar angkasa.',
    tips: ['Sebut nama benda di tiap kalimat ("Saturnus…", "Dari Bulan, Bumi…") — kamera otomatis menuju benda itu.', 'Sebut wilayah ("Indonesia", "Afrika") supaya Bumi diputar ke wilayah itu.', 'Kata "malam", "terbit", "setitik debu", "stasiun luar angkasa" memunculkan adegan khusus.'],
  },
  cine3d: {
    fit: ['Kisah usaha kecil / UMKM (kedai kopi, warung, laundry, bengkel)', 'Keuangan pribadi lewat cerita tokoh', 'Kisah inspiratif & perjuangan', 'Kehidupan sehari-hari di rumah', 'Cerita kantor & karier', 'Cerita moral & keluarga'],
    topics: ['Kedai Kopi yang Hampir Tutup', 'Sari dan Gaji Pertamanya', 'Andi Naik Jabatan', 'Pelanggan Setia Warung Bu Ani', 'Malam Terakhir Sebelum Pindah Rumah'],
    avoid: 'Sejarah, peta, data/angka berat, horor, alam liar, luar angkasa — tempat yang belum ada di dunia 3D.',
    tips: ['Sebut tempat & kegiatan di tiap kalimat: "Raka keluar dari kedai dan berdiri di trotoar."', 'Beri nama tokoh; tokoh kedua yang disebut akan muncul dan diajak bicara.', 'Gunakan kata waktu (pagi, sore, malam, hujan) untuk mengubah cahaya.'],
  },
  health: {
    fit: ['Bahaya kebiasaan buruk (rokok, vape, gula, alkohol, begadang)', 'Cara kerja organ tubuh', 'Penyakit & pencegahannya (diabetes, hipertensi, stroke)', 'Manfaat olahraga, air putih, sayur & buah', 'Sistem imun, virus & vaksin', 'Tips hidup sehat & fakta medis', 'Kesehatan jiwa (cemas, stres, sulit tidur)', 'Kehamilan, gigi, mata, tulang', 'Periksa ke dokter: tensi, stetoskop, suntik, USG'],
    topics: ['Bahaya Rokok bagi Jantung', 'Apa yang Terjadi Jika Kamu Begadang Tiap Malam?', 'Minuman Manis dan Diabetes', 'Kenapa Harus Minum Air Putih?', 'Cara Sel Darah Putih Melawan Virus', 'Olahraga 30 Menit Sehari', 'Gorengan dan Pembuluh Darah', 'Bahaya Vape bagi Paru-paru', 'Saat Cemas Tak Kunjung Hilang', 'Kapan Harus ke Dokter?', 'Gizi Penting Saat Hamil'],
    avoid: 'Cerita fiksi panjang, sejarah, berita politik, atau topik yang tidak berhubungan dengan tubuh/kesehatan.',
    tips: ['Sebut nama tokoh ("Bu Ani…", "Nenek Ijah…", "Dinda…") — tokoh otomatis sesuai: ibu berhijab, nenek, anak perempuan. Naskah panjang boleh berisi beberapa tokoh.', 'Kalimat seperti "Dokter mengukur tensi Bu Ani", "Perawat menyuntik…", "Ibu memeluk Dinda…" menjadi adegan dua tokoh yang saling berinteraksi.', 'Ceritakan tokoh dengan kebiasaannya ("Andi merokok setiap hari.") lalu SEBUT ORGAN-nya ("Asapnya masuk ke paru-paru…") — tubuh tokoh langsung tembus pandang dan asap terlihat mengalir ke organ itu.', 'Pakai kata akibat: "bekerja keras", "rusak", "tersumbat", "meradang", "pulih", "lebih kuat" — organ berubah sesuai kata.', 'Sebut "sel darah putih", "plak", "virus", "kalsium" untuk menyelam ke dunia mikro.', 'Angka ("dua kali lipat", "70 persen"), daftar tips, dan "hindari… perbanyak…" otomatis jadi papan info.'],
  },
  horror: {
    fit: ['Tempat angker & urban legend', 'Kisah mistis Nusantara (kuntilanak, pocong, genderuwo, tuyul)', 'Kesaksian & kisah nyata seram', 'Sejarah kelam suatu tempat', 'Misteri orang hilang', 'Cerita rumah/sekolah/rumah sakit berhantu'],
    topics: ['Alas Roban: Jalur Paling Angker di Pantura', 'Misteri Rumah Kosong di Ujung Gang', 'Kisah Suster Ngesot di Rumah Sakit Tua', 'Pocong di Pohon Pisang Belakang Rumah', 'Penunggu Sumur Tua Desa Kami', 'Lawang Sewu dan Noni Belanda', 'Tumbal Jembatan Tua', 'Kuntilanak di Pohon Beringin'],
    avoid: 'Konten anak-anak, tips/data, berita resmi, atau topik ceria.',
    tips: ['Mulai dengan judul saja ("Alas Roban.") — tampil sebagai judul berdarah.', 'Tulis "Awal mulanya…", "Menurut warga…", "Hingga kini…" untuk memunculkan kartu bab seram.', 'Sebut tempat (hutan, makam, rumah sakit, sumur), sosok (pocong, kuntilanak, sosok hitam) dan suara (jeritan, ketukan, tawa) — semua otomatis tergambar dan berbunyi.', 'Pakai "tiba-tiba…" di puncak cerita untuk jump scare.'],
  },
  'shadow-puppet': {
    fit: ['Mahabharata & Ramayana', 'Legenda & cerita rakyat Nusantara', 'Fabel (kancil, buaya, gajah)', 'Sejarah kerajaan Jawa', 'Nasihat & filosofi Jawa (punakawan)', 'Kisah mistis Jawa', 'Satire sosial lewat punakawan'],
    topics: ['Gatotkaca: Otot Kawat Tulang Besi', 'Hanoman Membakar Alengka', 'Asal-usul Perang Baratayuda', 'Roro Jonggrang dan 1000 Candi', 'Kancil Menipu Buaya', 'Ken Arok dan Keris Mpu Gandring', 'Nasihat Semar untuk Anak Muda', 'Petruk Jadi Raja', 'Misteri Nyi Roro Kidul', 'Timun Mas Melawan Buto Ijo'],
    avoid: 'Topik teknis, data/angka, berita, teknologi, atau kehidupan kantor modern.',
    tips: ['Susun seperti lakon: istana → masalah → punakawan bercanda → perang → penutup. Gunungan muncul otomatis di tiap babak.', 'Sebut nama Arjuna, Bima, Gatotkaca, Hanoman, Rahwana, Kresna, Semar, Gareng, Petruk, Bagong — bentuk khasnya muncul.', 'Kata "bertarung", "terbang", "ajian", "mimpi/arwah", "badai/kebakaran/banjir" memicu gerak & efek khusus.'],
  },
};
