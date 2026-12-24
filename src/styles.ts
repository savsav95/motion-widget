/**
 * Daftar gaya visual + subtitle.
 * Setiap gaya: nama, deskripsi, status siap/belum, contoh adegan (untuk gambar kartu di menu),
 * aturan tambahan untuk prompt Gemini, dan tampilan subtitle.
 */
import { syncCues } from './wordsync';
import type { Ctx } from './core';

export const STYLE_IDS = ['flat', 'whiteboard', 'stickman', 'caveman', 'papercut', 'map', 'kinetic', 'editorial', 'dataviz', 'shadow-puppet', 'scifi-toon', 'horror', 'health', 'cine3d', 'planet'] as const;
export type StyleId = typeof STYLE_IDS[number];

export interface SubtitleLook { font: string; size: number; color: string; stroke: string; strokeW: number; box?: string; boxRadius?: number; y: number; /** posisi untuk video mendatar (bila beda) */ yH?: number; upper?: boolean; /** 'wayang' = pelat kulit berukir (ujung lancip, tepi emas, lubang tatah) */ plate?: 'wayang'; }
export interface StyleDef {
  id: StyleId; name: string; tagline: string; desc: string; ready: boolean;
  /** subtitle tersedia di gaya ini? (kinetic typography: tidak, karena isinya sudah teks) */
  subtitles: boolean;
  subtitle: SubtitleLook;
  /** aturan khusus gaya untuk prompt Gemini */
  promptRules: string;
  /** contoh rencana 1 adegan untuk gambar kartu menu (waktu dalam detik) */
  sample: any; sampleT: number;
}

const SANS = '800 {s}px "Poppins", "Nunito", "Segoe UI", system-ui, sans-serif';

export const STYLES: Record<StyleId, StyleDef> = {
  flat: {
    id: 'flat', name: 'Kartun Flat', tagline: 'Ilustrasi pastel bergaris tepi', ready: true, subtitles: true,
    desc: 'Tokoh kartun dan benda hidup memerankan isi naskah. Rapi, ramah, cocok untuk semua topik.',
    subtitle: { font: SANS, size: 54, color: '#FFFFFF', stroke: '#1E1B3A', strokeW: 0, box: 'rgba(30,27,58,.8)', boxRadius: 22, y: .885, yH: .935 },
    promptRules: `- Latar = tempat yang disebut/tersirat kalimat (dapur saat membuat kopi, kamar saat begadang). Cerita "kerja dari rumah" tetap di rumah (jangan bank/kantor tanpa alasan). Bila sudah di dalam rumah, JANGAN taruh benda "house".
- Tokoh memerankan kalimat: lelah/begadang = duduk mengantuk; pertanyaan = berpikir (bukan melambai); melambai hanya untuk sapaan.
- Benda harus berhubungan langsung dengan kalimat (jangan uang di dapur bila kalimat tidak membahas uang). TANPA tulisan di layar: angka ditunjukkan lewat benda (persen naik = chart-up, gaji/uang = money-stack/coins, tahun = calendar, jam = clock). Kosongkan "keyword".
- Cerita sedih/tragedi: ekspresi sad/worry, tanpa cheer/jump/heart/sparkle.
- Benda penting boleh muncul lagi di adegan berikutnya (slot sama) sebagai penyambung.`,
    sample: { orientation: 'vertical', duration: 4, scenes: [{ start: 0, end: 4, bg: 'livingroom', actors: [
      { kind: 'person', character: 'woman', slot: 'left', pose: 'phone', holds: 'phone', expr: 'happy' },
      { kind: 'prop', name: 'piggy', slot: 'ground-right', alive: true, size: .8 },
      { kind: 'prop', name: 'chart-up', slot: 'top-right', size: .7 }] }] }, sampleT: 1.6,
  },
  whiteboard: {
    id: 'whiteboard', name: 'Whiteboard Sketch', tagline: 'Papan kapur atau papan putih, digambar tangan', ready: true, subtitles: true,
    desc: 'Papan kapur atau papan putih (acak/pilih sendiri): gambar arsiran tangan, digambar satu per satu, kata kunci kapur warna, panah dan coretan hiasan. Cocok untuk edukasi, sejarah, kesehatan.',
    subtitle: { font: '700 {s}px "Patrick Hand", "Comic Sans MS", "Segoe Print", sans-serif', size: 66, color: '#F2F1EA', stroke: '#16211C', strokeW: 12, y: .9 },
    promptRules: `- Video ini SATU PAPAN TULIS PANJANG. Tiap adegan = satu area papan yang digambar tangan berspidol (±0.9 detik per gambar). Setelah selesai, kamera bergeser ke area berikutnya. Gambar lama tetap di papan.
- "bg" diabaikan (papan putih). Kamera diabaikan. Isi "bg": "plain".
- Maksimal 3 gambar per adegan (tokoh/benda). Biarkan urutan gambar otomatis (tanpa enterAt).
- Tokoh di slot "left"/"right"; benda di "mid-left", "mid-right", "mid", "center"; JANGAN pakai slot "top", "top-left", "top-right" (dipakai kata kunci).
- WAJIB: isi "keyword" pada minimal separuh adegan: 1–3 kata INTI dari kalimat itu, HURUF BESAR, boleh tanda seru/tanya (mis. "GAJI HABIS?!", "BOCOR", "TABUNG DULU"). Kata kunci ditulis tangan besar berwarna 3D.
- Isi "connect": true bila adegan ini lanjutan/akibat dari adegan sebelumnya (minimal 40% adegan), maka ditarik panah dari area sebelumnya.
- Pakai benda penjelas: arrow-up, arrow-down, check, cross, bulb, chart-up, chart-down, magnifier, clock, calendar.
- Shot "close" dan "medium" jangan dipakai.
- Tokoh whiteboard berdesain sketsa sendiri: pakai youngman/youngwoman untuk pasangan muda/parenting/mahasiswa, toddler/baby untuk anak kecil, "carry" untuk menggendong, dan "emote" (kapur) untuk emosi.
- Boleh isi "wbSet" (latar sketsa sederhana): home, bedroom, kitchen, office, school, hospital, park, street, village — sesuai tempat di kalimat. Kosongkan bila tidak jelas.
- Tokoh keluar/masuk rumah atau toko → "stage": {"kind":"house"|"store","mode":"exit"|"enter"} (rumah sketsa, pintu dibuka dulu).
- Kegiatan sehari-hari → "chore" pada tokoh (sweep, mop, iron, cook, tv, sleep, hang, washer, dishes, eat, brush, shower, study, pray, ride, checkout, call, jog, phone, laptop, drive, garden, washbike, cry, feed); kejadian fisik (suntik, iris, pukul, telan obat, gelas pecah, tuang, bakar, memberi) → "interact" (digambar sebagai sketsa kapur).`,
    sample: { orientation: 'vertical', duration: 6, style: 'whiteboard', scenes: [{ start: 0, end: 6, bg: 'plain', keyword: 'TABUNG DULU', actors: [
      { kind: 'person', character: 'woman', slot: 'right', pose: 'hold', holds: 'coin', expr: 'happy' },
      { kind: 'prop', name: 'piggy', slot: 'mid-left', size: .8 }] }] }, sampleT: 3.3,
  },
  stickman: {
    id: 'stickman', name: 'Stickman', tagline: 'Komik harian kepala putih, judul besar', ready: true, subtitles: true,
    desc: 'Tokoh lidi berkepala putih dengan ekspresi datar yang lucu, latar ilustrasi sehari-hari, dan judul besar di atas sebagai pemancing. Cocok untuk komedi, relatable, motivasi, keuangan.',
    subtitle: { font: '800 {s}px "Fredoka", "Poppins", system-ui, sans-serif', size: 56, color: '#FFFFFF', stroke: '#1F2A44', strokeW: 13, y: .86 },
    promptRules: `- Gaya komik harian Indonesia: tokoh lidi berkepala putih, ekspresi DATAR/lucu (neutral, sleepy, smirk, worry, angry) dengan sesekali reaksi kaget. Humor relatable.
- Tokoh: man (biasa), woman (sanggul), elder (kacamata), kid (topi), villager (peci), businessman (dasi), king (mahkota), warrior (helm), doctor, ghost.
- WAJIB isi "keyword" di SETIAP adegan sebagai JUDUL BESAR di atas layar: format "BARIS KECIL|BARIS BESAR" (mis. "KATANYA|UDAH OTW", "PAS GAJIAN|LANGSUNG HABIS"), atau satu baris saja. Maks. 3 kata per baris, bahasa santai.
- Latar tempat sehari-hari Indonesia yang sesuai: gang (teras rumah di gang), gang-night (malam), warung, pangkalan-ojek, kos (kamar kos), sawah, masjid, sekolah, juga livingroom, kitchen, office, market, city-night, park. Latar tampil lembut tanpa garis.
- Benda khas: motor, helm, gerobak, kipas, galon, mangkok, jemuran.
- Jangan pakai slot "top", "top-left", "top-right" (dipakai judul). Tokoh di "left"/"right"/"center".
- Ganti ekspresi di kata penekanan (1–2 events). Transisi "cut" untuk ketukan komedi, "blur" untuk ganti tempat.`,
    sample: { orientation: 'vertical', duration: 4, style: 'stickman', scenes: [{ start: 0, end: 4, bg: 'city-night', keyword: 'KATANYA|UDAH OTW', actors: [
      { kind: 'person', character: 'man', slot: 'left', pose: 'idle', expr: 'neutral', gaze: 'right' },
      { kind: 'person', character: 'villager', slot: 'right', pose: 'walk', expr: 'smirk' }] }] }, sampleT: 1.4,
  },
  caveman: {
    id: 'caveman', name: 'Stickman Manusia Purba', tagline: 'Zaman batu: gua, api, mamut', ready: true, subtitles: true,
    desc: 'Stickman berbaju kulit hewan dengan kapak batu, gua, api unggun, mamut. Lucu untuk sejarah, mitos, "zaman dulu vs sekarang".',
    subtitle: { font: SANS, size: 58, color: '#FFF1D6', stroke: '#3B2A1A', strokeW: 14, y: .84 },
    promptRules: `- SEMUA tokoh otomatis menjadi manusia purba (baju kulit hewan, rambut acak). Pilih character sesuai peran: man, woman, elder, kid.
- Latar utamakan: "cave", "prehistoric", "forest", "mountain", "volcano", "river", "beach", "plain". JANGAN latar modern (office, bank, city, hospital, livingroom).
- Benda utamakan grup purba: stone-axe, club, spear, bone, meat, mammoth, dino, cave-painting, stone-wheel, fern, campfire, deer, sabertooth, wolf, berry-bush, basket, leaf-hut, stone-tools, fur, ditambah fire, rock, tree, sun, moon.
- Kegiatan purba (isi "chore" pada tokoh bila kalimat menyebutnya): hunt (berburu dengan tombak), fish (menombak ikan di sungai), firemake (membuat api dengan menggosok kayu), roast (memanggang daging di api unggun), paint (melukis dinding gua), gather (memetik buah beri), knap (membuat alat dari batu), gnaw (makan daging), sleep (tidur di alas kulit binatang), cry. Ibu boleh "carry":"baby" (bayi dibedong kulit binatang). Efek "emote" boleh dipakai.
- Untuk konsep modern ("zaman dulu vs sekarang"), tampilkan benda modern (phone, laptop, money) sebagai benda ASING yang membuat tokoh purba bingung/kaget — itulah komedinya.
- Nuansa KOMEDI, ganti pose/ekspresi sering (2–3 events per adegan). Transisi "cut" dan "zoom-through".`,
    sample: { orientation: 'vertical', duration: 4, style: 'caveman', scenes: [{ start: 0, end: 4, bg: 'cave', actors: [
      { kind: 'person', character: 'man', slot: 'left', pose: 'shock', expr: 'shock', gaze: 'right' },
      { kind: 'prop', name: 'phone', slot: 'mid-right', size: .7, anim: 'float' },
      { kind: 'prop', name: 'fire', slot: 'ground-right', size: .6 }] }] }, sampleT: 1.6,
  },
  papercut: {
    id: 'papercut', name: 'Paper Cut', tagline: 'Kolase potongan kertas berlapis', ready: true, subtitles: true,
    desc: 'Semua tampak seperti potongan kertas karton berlapis dengan bayangan, tokoh boneka kertas berpaku keling, gerak stop-motion. Cocok untuk sejarah, mitos, dongeng, dokumenter.',
    subtitle: { font: SANS, size: 50, color: '#2B2238', stroke: '#FFF8EC', strokeW: 0, box: 'rgba(255,248,236,.94)', boxRadius: 6, y: .84 },
    promptRules: `- Nuansa buku cerita/dongeng kertas: semua tampak seperti potongan kertas berlapis, gerak stop-motion.
- Manfaatkan lapisan kedalaman: pakai "fg" (plant, leaves, clouds, grass, curtain) di banyak adegan agar terasa berlapis seperti diorama kertas.
- Kamera pelan: "dolly-in" sesekali untuk momen penting; selebihnya "static".
- Transisi "cover-cloud" (awan kertas) atau "blur"; hindari "cut" beruntun.
- Cocok untuk latar alam & sejarah (village, forest, palace, temple, sawah, mountain, river, desert). Benda besar & monumen tampil bagus sebagai potongan kertas.`,
    sample: { orientation: 'vertical', duration: 4, style: 'papercut', scenes: [{ start: 0, end: 4, bg: 'village', fg: 'leaves', actors: [
      { kind: 'person', character: 'king', slot: 'left', pose: 'present', expr: 'talk' },
      { kind: 'prop', name: 'scroll', slot: 'mid-right', size: .6 }] }] }, sampleT: 1.6,
  },
  map: {
    id: 'map', name: 'Peta Sejarah', tagline: 'Peta kuno, rute, wilayah meluas', ready: true, subtitles: true,
    desc: 'Kamera terbang di atas peta perkamen, wilayah menyala, rute kapal & pasukan, ikon di lokasi, pita tahun; tokoh hanya sesekali berupa kepala dalam medali. Cocok untuk sejarah & geografi.',
    subtitle: { font: '700 {s}px "Cinzel", Georgia, serif', size: 48, color: '#F6E7C6', stroke: '#3B2A1A', strokeW: 0, box: 'rgba(59,42,26,.82)', boxRadius: 8, y: .86 },
    promptRules: `- Video ini SATU PETA DUNIA (dibuka bola dunia berputar). Setiap adegan WAJIB punya objek "map" (bg diabaikan, isi "plain"). Kamera terbang otomatis dari pandangan adegan sebelumnya.
- KAMERA OTOMATIS & TENANG: nama kota/negara/provinsi/pulau/laut yang disebut dicari sendiri oleh sistem; kamera pindah paling banyak sekali per kalimat (tidak memaksa zoom ke setiap nama; tempat yang sudah terlihat tidak di-zoom lagi). Kalimat tanya/renungan/penutup memakai pandangan lebar yang mundur pelan ("calm":true). Tulis nama tempat itu di "focus" (urut sesuai naskah), mis. "focus":["Malaka","Portugal"]. Untuk tempat kuno/tidak umum, tetap isi "center".
- Format "map": {"focus":["Nama Tempat",...], "center":[bujur,lintang](boleh kosong bila focus diisi), "span":<lebar pandangan derajat: 8–15 kota/pulau, 20–50 negara/kawasan, 60–120 benua>, "year":"1293"(opsional),
  "highlights":[{"country":"Indonesia"(nama negara modern bahasa Inggris) ATAU "prov":"Jawa Tengah"(provinsi/pulau Indonesia: Aceh, Sumatera Utara, Jawa Barat, DKI Jakarta, Bali, Papua, ..., atau "Jawa"/"Sumatera"/"Kalimantan"/"Sulawesi"/"Maluku") ATAU "region":[[bujur,lintang],...≥4 titik batas wilayah kuno], "color":"red|blue|green|gold|purple|orange|black"}],
  "routes":[{"path":[[bujur,lintang],...≥2 titik, lewati laut untuk kapal], "icon":"sail-ship|ship|plane|car|flag|sword", "color":"...", "convoy":"soldier|ship|tank|horse (opsional)", "style":"dash|solid|dots|double"}],
  "markers":[{"at":[bujur,lintang], "icon":<nama benda: crown, sword, shield, castle, flag, candi-stupa, candi-prambanan, pyramid, great-wall, taj-mahal, colosseum, coins, gold, scroll, fire, sail-ship, ship, cannon>, "label":"Nama Tempat"}],
  "labels":[{"at":[bujur,lintang], "text":"Nama", "big":true}],
  "yearTo":"1389"(opsional: angka tahun berputar dari "year" ke "yearTo"),
  "events":[{"kind":"battle|siege|explosion|tsunami|quake|storm|fire|radar|volcano", "at":[bujur,lintang]}](opsional: perang/pertempuran, pengepungan kota, ledakan/bom, tsunami, gempa, badai, kebakaran, hilang dari radar, gunung meletus),
  "front":{"from":[[bujur,lintang],...3–5 titik garis depan awal],"to":[[...] garis depan akhir]}(opsional: garis depan perang yang maju/mundur),
  "flows":[{"from":[bujur,lintang],"to":[[bujur,lintang],...],"kind":"people|trade|spread"}](opsional: migrasi orang, jalur dagang, penyebaran wabah/agama — titik-titik mengalir),
  "choro":{"items":[{"name":"Japan","value":260,"text":"260%"},...≥3 negara/provinsi],"title":"Utang"}(opsional: peta warna data; angka HANYA dari naskah),
  "weather":"rain|snow|drought|haze"(opsional), "night":true(opsional: bayangan malam + lampu kota), "calm":true(opsional: pandangan tenang),
  "info":[{"value":"150.000","label":"Pasukan"}](opsional, maks. 2 angka penting DARI NASKAH),
  "compare":{"a":"Indonesia","b":"Malaysia","stats":["270 juta","33 juta"]}(opsional: layar dibagi dua untuk membandingkan dua negara)}
- SERANGAN/INVASI: route dengan "style":"attack" (panah tebal ala peta perang) + "convoy"; serangan menjepit = dua route attack dari dua sisi ke satu titik. Perjalanan lama: route "days":40,"dayUnit":"Hari" (hitungan hari di ujung rute; jarak km dihitung otomatis). Nama lama sesuai tahun (Batavia, Hindia Belanda, Konstantinopel, Siam, Uni Soviet) dipasang otomatis bila "year" diisi. Kerajaan kolonial (VOC, Inggris, Spanyol, Portugis, Prancis) & kerajaan Nusantara (Demak, Samudera Pasai, Aceh, Gowa, Ternate) dikenali otomatis. Perjalanan pesawat: "convoy":"plane" (kamera mengikuti pesawat). Kerajaan yang meluas: highlight "region" + "grow":true (wilayah menyebar perlahan).
- KABUPATEN/KOTA Indonesia bisa disorot: {"kab":"Bantul"} atau {"prov":"Kabupaten Bantul"} / {"prov":"Kota Surabaya"}. NEGARA LAMA sesuai zaman boleh ditulis langsung di "country": "Uni Soviet", "Yugoslavia", "Cekoslowakia", "Austria-Hongaria", "Kesultanan Utsmani", "Hindia Belanda", "Jerman Timur", "Jerman Barat", "Pakistan Timur", "Timor Timur" (batas lama digambar otomatis bila "year" cocok).
- PETA SEBELUM–SESUDAH (opsional): "swipe":{"a":1990,"b":1992} = garis menyapu dari batas tahun a ke batas tahun b (otomatis untuk kalimat "Uni Soviet bubar/pecah", "dulu Yugoslavia ..., kini ..."). Wilayah DICAPLOK/DIKUASAI/DIDUDUKI berubah warna menjalar dari arah penguasa secara otomatis — cukup tulis kalimatnya jelas ("Jerman mencaplok Austria", "Aceh dikuasai Belanda"). Peta warna data "choro" otomatis memakai tiang 3D (≤9 tempat; "bars":false mematikan).
- TEMPAT DI DALAM KOTA (Hotel Yamato, Jembatan Merah, Tugu Pahlawan, Monas, Kota Tua, Pegangsaan Timur, Gedung Sate, Malioboro, Lawang Sewu, Fort Rotterdam, Reichstag, Pearl Harbor ...) boleh ditulis di "focus": kamera zoom sangat dekat dan denah kota (jalan & sungai) muncul.
- WARNA PIHAK TETAP: satu negara/pihak memakai warna yang sama di semua adegan; adegan perang otomatis diberi legenda warna. Boleh isi "legend":[{"text":"Sekutu","color":"blue"},{"text":"Poros","color":"red"}] bila pihaknya bukan nama negara.
- Pita waktu di bawah (opsional, tingkat atas JSON) "mapTimeline": true/false (kosong = otomatis bila naskah menyebut ≥3 tahun berbeda). Tokoh sejarah terkenal (Diponegoro, Napoleon, Soekarno, Hitler, Gajah Mada, ...) yang disebut otomatis muncul sebagai medali bernama + tahun hidup — JANGAN menambah tokoh sendiri untuk mereka.
- Tampilan peta (opsional, tingkat atas JSON) "mapTheme": "vintage" (kertas kuno: sejarah sebelum 1900), "tactical" (layar taktis gelap: perang modern, militer, berita konflik), "modern" (peta terang: perjalanan, geografi, bencana, ekonomi masa kini).
- KOORDINAT HARUS AKURAT (bujur positif = timur, lintang negatif = selatan). Contoh: Jakarta [106.8,-6.2], Trowulan [112.4,-7.6], Palembang [104.8,-3], Malaka [102.2,2.2], Beijing [116.4,39.9], Mekkah [39.8,21.4], Lisbon [-9.1,38.7], Amsterdam [4.9,52.4].
- Utamakan BENDA di peta: tiap adegan 2–4 isi (highlight/route/marker/label). Isi muncul berurutan otomatis.
- TOKOH SANGAT SEDIKIT: maksimal 1 tokoh per adegan dan hanya di ±1/3 adegan; tokoh tampil sebagai KEPALA dalam medali (slot "bottom-left" atau "bottom-right"). Pilih character sesuai peran (king, warrior, villager, elder, businessman).
- Benda besar di layar (bukan di peta) boleh 1 per adegan di slot "bottom-left"/"bottom-right" (mis. hourglass, scroll, crown).
- PETA KHAYALAN: bila naskah BUKAN tentang tempat/sejarah/geografi nyata (mis. motivasi, psikologi, tips, kisah fiksi), isi "mapWorld":"imaginary" di tingkat atas JSON. Peta berisi 6 pulau khayalan tanpa nama asli:
  A [-30,12] (besar, barat), B [2,24] (utara), C [28,6] (besar, timur), D [-6,-14] (tengah selatan), E [24,-24] (tenggara), F [-36,-22] (kecil, barat daya). Laut di antaranya.
  Jadikan pulau sebagai METAFORA perjalanan: highlight {"country":"A"} = keadaan/zona (mis. "Zona Nyaman"), route antar pulau = proses berubah, marker = tujuan/rintangan, label = nama metafora (mis. "Pulau Ragu", "Puncak Percaya Diri"). JANGAN memakai nama kota/negara sungguhan. Kamera: center pada pulau, span 30–60; pembuka span 100 center [0,0].`,
    sample: { orientation: 'vertical', duration: 6, style: 'map', mapIntro: false, mapTimeline: false, scenes: [{ start: 0, end: 6, bg: 'plain', map: { center: [7, 47.5], span: 17, year: '1940',
      highlights: [{ country: 'Germany', color: 'red', at: 0 }, { country: 'France', color: 'blue', at: 0 }],
      routes: [{ path: [[11.5, 51.2], [6.5, 50.6], [2.35, 48.86]], color: 'red', style: 'attack', convoy: 'tank', at: .1, dur: 1.4 }],
      markers: [{ at: [2.35, 48.86], icon: 'city', label: 'Paris', t: .3 }], labels: [{ at: [10.5, 51], text: 'Jerman', big: true, t: 0 }] } }] }, sampleT: 1.9,
  },
  kinetic: {
    id: 'kinetic', name: 'Kinetic Typography', tagline: 'Kata-kata bergerak mengikuti suara', ready: true, subtitles: false,
    desc: 'Isi naskah tampil sebagai teks besar yang muncul kata demi kata sesuai suara; kata kunci beda font, warna, dan bergaris bawah. Cocok untuk kutipan, motivasi, fakta singkat.',
    subtitle: { font: SANS, size: 52, color: '#FFFFFF', stroke: '#000000', strokeW: 10, y: .8 },
    promptRules: `- Video ini TEKS BERGERAK: setiap kalimat tampil sebagai teks besar, muncul kata demi kata sesuai suara. Tidak ada tokoh/benda/latar (actors kosong, bg "plain").
- Buat 1 adegan per kalimat naskah (start/end sama dengan kalimatnya). Setiap adegan WAJIB punya objek "kinetic":
  {"emphasis":[1–2 kata TERPENTING persis seperti di kalimat], "anim":"pop|slide|type|stamp|wave", "transition":"zoom|slide|rotate|cut"}
- SATU TAMPILAN untuk seluruh video: isi "theme" ("dark|yellow|pink|blue|green|cream|red|purple") dan "font" ("bold|condensed|round|marker|script") HANYA di adegan pertama; adegan lain mengikuti. dark/bold = aman; condensed = berita/tegas; round = santai; marker/script = personal/puisi.
- Pilih emphasis = kata inti yang memberi emosi/makna (angka, kata sifat kuat, kata kunci). Angka di naskah ditulis dengan digit ("37 kali", "70%") agar dihitung naik di layar.
- Kata muncul saat diucapkan; kalimat panjang otomatis bergulir. "stamp" untuk kalimat tegas/mengejutkan, "type" untuk fakta, "wave" untuk santai, "pop"/"slide" umum.
- "cut" untuk ketukan cepat, "zoom" untuk penekanan, "rotate"/"slide" untuk variasi.
- "icons": 0–1 nama benda HANYA bila benda itu benar-benar disebut di kalimat (uang → ["coins"], jam/waktu → ["clock"], otak → ["brain"]). Kosongkan bila tidak ada; JANGAN ikon pengisi (hadiah, roket, hati) yang tidak disebut.`,
    sample: { orientation: 'vertical', duration: 5, style: 'kinetic', scenes: [{ start: 0, end: 5, text: 'Mulai sekarang, jangan menunda lagi!', bg: 'plain', actors: [], kinetic: { emphasis: ['jangan', 'menunda'], anim: 'pop', theme: 'yellow', icons: ['clock'] } }] }, sampleT: 4.2,
  },
  editorial: {
    id: 'editorial', name: 'Editorial Explainer', tagline: 'Motion graphic modern & premium', ready: true, subtitles: false,
    desc: 'Gaya majalah modern: tipografi hitam tebal, satu warna aksen, angka besar, ikon cut-out, transisi wipe/lingkaran/whip. Ada kartu judul & penutup. Cocok untuk penjelasan, fakta, bisnis, tips.',
    subtitle: { font: SANS, size: 50, color: '#121212', stroke: '#FFFFFF', strokeW: 10, y: .86 },
    promptRules: `- Video ini MOTION GRAPHIC EDITORIAL (gaya majalah modern, minimalis, premium). Tidak ada tokoh/latar kartun (actors kosong, bg "plain").
- Isi di tingkat atas JSON: "title" = judul pembuka 2–5 kata yang memancing (tampil sebelum suara mulai), "outro" = kalimat penutup 2–6 kata yang menancap (ringkasan/ajakan).
- Buat 1 adegan per kalimat naskah (start/end sama dengan kalimatnya). Setiap adegan WAJIB punya objek "editorial":
  {"layout":"headline|number|split|list|quote|compare|question|timeline|steps|cause|myth|beat|giant|stack", "head":"2–6 kata INTI yang diambil dari kalimat (ejaan persis, jangan paragraf)", "emph":"1 kata dari head yang disorot warna aksen",
   "sub":"teks pendukung pendek ≤10 kata (opsional)", "number":"angka besar dalam DIGIT, mis. 70%, 3x, Rp2 juta, 7 dari 10 (wajib untuk layout number; ubah angka yang diucapkan dengan kata menjadi digit)",
   "viz":"bar|donut|people|line|pair|times|rise (grafik angka)", "number2":"angka awal untuk viz pair", "of":"jumlah total untuk viz people", "trend":"up|down untuk viz line",
   "source":"sumber data HANYA bila disebut di naskah, mis. BPS 2024", "items":["butir pendek dari kalimat, lihat di bawah"],
   "icon":"nama ikon Phosphor dalam bahasa Inggris (mis. piggy-bank, house, car, money, users, heart, brain, lightbulb, hospital, graduation-cap) yang DISEBUT/tersirat di kalimat; kosongkan bila ragu", "accent":"yellow|orange|lime|cyan|pink", "bg":"white|gray|black|accent", "transition":"grow|wipe|circle|whip|scale|bars|cut"}
- Pilih layout sesuai isi:
  number = ada angka/persen/data, pilih viz: % → donut atau bar; "X dari Y orang" → people (number "7 dari 10", of 10); dari A menjadi B → pair (number2 = A, number = B); "3 kali lipat" → times; naik/turun tanpa persen → line + trend;
  question = kalimat tanya/pembuka penasaran; timeline = ≥2 tahun/tanggal, items 2–4 "TAHUN kejadian singkat"; steps = urutan langkah, items 2–3 langkah ≤4 kata;
  cause = sebab–akibat, items tepat 2 ["sebab","akibat"]; myth = mitos dibantah fakta, items tepat 2 ["mitos","fakta"];
  list = beberapa poin, items ≤3; compare = perbandingan/dulu vs sekarang, items tepat 2; quote = pesan kuat;
  beat = kalimat pendek tegas ≤6 kata (kata demi kata memenuhi layar, maks. 1 dari 3 adegan); giant = satu kata kunci raksasa (emph); stack = 3–6 kata ditumpuk besar-kecil; split = benda/konsep utama; selain itu headline.
- Butir & kata judul muncul saat diucapkan, jadi tulis butir dengan kata-kata yang ADA di kalimat. Tiap butir otomatis diberi ikon.
- VARIASI: jangan pakai layout yang sama dua kali berturut-turut (kecuali number dengan grafik berbeda); ganti bg sesekali (kebanyakan white/gray, sesekali black atau accent); "accent" SATU warna untuk seluruh video (isi di adegan pertama); "grow" = blok aksen melebar jadi latar adegan berikutnya (bagus untuk penekanan), variasikan transition.
- Hook di adegan pertama: question/number/headline dengan bg black atau accent. Adegan terakhir sebelum penutup: quote atau headline. Kartu penutup otomatis memberi ajakan "Simpan · Bagikan".
- JANGAN mengarang angka/fakta yang tidak ada di naskah.`,
    sample: { orientation: 'vertical', duration: 4, style: 'editorial', scenes: [{ start: 0, end: 4, text: '70 persen orang gagal menabung karena hal ini.', bg: 'plain', actors: [], editorial: { layout: 'number', number: '70%', head: 'gagal menabung', emph: 'gagal', sub: 'karena satu kebiasaan kecil', icon: 'piggy', accent: 'yellow', bg: 'white' } }] }, sampleT: 3.2,
  },
  dataviz: {
    id: 'dataviz', name: 'Data Storytelling', tagline: 'Grafik & diagram pensil di kertas krem, angka dari naskah', ready: true, subtitles: false,
    desc: 'Kertas krem bertitik, pensil merah–biru menggambar sendiri: garis, batang, donat persen, kotak 10×10, deretan orang, naik-turun, kali lipat, juga diagram tanpa angka (sebab→akibat, daftar centang, dua kolom, garis waktu, peta pikiran, ikon sketsa), dengan catatan tulisan tangan merah. Angka HANYA diambil dari naskah. Kalimat tampil sebagai keterangan gambar kata demi kata. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '400 {s}px Newsreader, Georgia, serif', size: 46, color: '#2B2723', stroke: '#F6F3EC', strokeW: 10, y: .9 },
    promptRules: `- Video ini CERITA DATA: tiap kalimat digambar pensil di kertas krem (grafik, ikon sketsa, diagram). Tidak memakai tokoh/latar kartun (actors kosong, bg "plain"). Kalimat otomatis tampil sebagai keterangan di bawah.
- Tingkat atas JSON: "title" = judul cerita 2–5 kata (huruf biasa), "dvSub" = anak judul 3–7 kata (boleh kosong), "outro" = kesimpulan 2–7 kata.
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "dataviz": {"chart":"...","values":[angka],"labels":["..."],"unit":"%|Rp|orang|porsi|°C|...","title":"judul gambar 2–5 kata, BUKAN salinan kalimat","note":"catatan tangan 2–5 kata","items":["butir 1","butir 2"],"source":"BPS","highlight":indeks}
- ANGKA WAJIB JUJUR: "values" hanya angka yang benar-benar disebut di naskah. DILARANG mengarang angka atau deret. Nilai besar ditulis penuh (300 juta → 300000000, unit "Rp" atau kosong).
- Chart dengan angka: number (1 angka), pie (1 persen, atau 2 persen berjumlah 100), waffle (1 persen, variasi pie), people ("7 dari 10 orang" → values [7,10], labels ["orang"]), slope (2 angka naik/turun dari A ke B; labels ["2019","2024"] atau ["dulu","sekarang"]), times (kali lipat, values [3]), compare (2 angka hal berbeda), line (3+ angka deret waktu, labels = tahun), bar / hbar (3+ kategori; hbar bila label berupa nama), stripes (deret panjang).
- Chart TANPA angka (values kosong) — pilih sesuai isi kalimat, jangan sama berturut-turut: flow (sebab→akibat, items [sebab, akibat] atau 3 tahap), list (daftar/langkah, items 2–4 butir pendek), versus (dua hal dibanding, items [A, B]; mitos–fakta: items ["MITOS: ...","FAKTA: ..."]), question (kalimat tanya), quote (kutipan/kalimat penutup), timeline (items "TAHUN kejadian", 2–4), cluster (peta pikiran, items = 3–5 kata kunci, kata pertama = pusat), icon (satu ikon sketsa besar; items [kata benda utama]), note (frasa tulisan tangan).
- "icon" (opsional) = nama ikon Phosphor bahasa Inggris (mis. "piggy-bank","house","bus","heart","baby","coffee"); kosongkan bila ragu, ikon dipilih otomatis dari kalimat.
- "source" = lembaga sumber data bila disebut naskah ("Menurut BPS" → "BPS"); jangan mengarang sumber.`,
    sample: { orientation: 'vertical', duration: 5, style: 'dataviz', scenes: [{ start: 0, end: 5, text: 'Tabungan naik dari 2 juta menjadi 9 juta dalam empat tahun.', bg: 'plain', actors: [], dataviz: { chart: 'line', values: [2, 4, 6, 9], labels: ['2021', '2022', '2023', '2024'], unit: 'juta', title: 'Tabungan per tahun', note: 'naik terus!', highlight: 3 } }] } as any, sampleT: 4.6,
  },
  'shadow-puppet': {
    id: 'shadow-puppet', name: 'Wayang Bayangan', tagline: 'Wayang kulit berukir di layar kain bercahaya blencong', ready: true, subtitles: true,
    desc: 'Pertunjukan wayang kulit: tokoh berukir menghadap samping dengan tongkat, kulit berwarna tembus cahaya di kelir yang disinari lampu minyak, gunungan sebagai pembuka dan pergantian babak. Tokohnya memerankan isi naskah (berjalan, bekerja, bersedih, bergembira). Cocok untuk dongeng, legenda, cerita rakyat, kisah moral, sejarah.',
    subtitle: { font: '600 {s}px "Cormorant Garamond", "Cinzel", serif', size: 60, color: '#F6E2B4', stroke: '#1E0E09', strokeW: 0, box: 'rgba(22,10,4,.78)', boxRadius: 6, y: .9, plate: 'wayang' },
    promptRules: `- Video ini PERTUNJUKAN WAYANG KULIT: tokoh, latar dan benda punya gambar wayang sendiri (kulit berukir, menghadap samping, bertongkat) di kelir bercahaya blencong. Tidak ada teks layar selain subtitle.
- Isi "title" (judul lakon, 2–6 kata) di tingkat atas JSON: tampil di pelat berukir saat gunungan pembuka.
- Tokoh: raja → king (bermahkota), ksatria/prajurit → warrior, rakyat → villager, orang tua/pendeta → elder, putri/ibu → woman, anak → kid. Raksasa/buto/siluman/monster → tokoh "warrior" dengan "giant": true (muka merah, taring, rambut gimbal, lebih besar).
- Susun seperti lakon wayang bila cocok: JEJER (pembuka di keraton: raja & ksatria berbincang) → perjalanan/masalah → GORO-GORO (punakawan bercanda/menasihati) → PERANG (perang tanding) → penutup bahagia. Gunungan otomatis melintas di tiap babak baru.
- Punakawan (cerita lucu/nasihat): tokoh diberi "pk": "semar"|"gareng"|"petruk"|"bagong". Putri/ratu/dewi → tokoh "woman" dengan "putri": true (gelung, jamang, kemben).
- Hewan pemeran (fabel: kancil, buaya, harimau, gajah, kura-kura, kuda, garuda, burung, ular) → tokoh "person" dengan "animal": "deer"|"crocodile"|"tiger"|"elephant"|"turtle"|"horse"|"garuda"|"bird"|"snake" (bisa berjalan "walk-in-left", menghadap, beremosi). Menunggang kuda/gajah → tokoh dengan "mount": "horse"|"elephant". Memanah → tokoh dengan "shoot": true (anak panah melesat ke tokoh lain).
- Gerak khas wayang (isi bila naskah menyebutnya): perang tanding → adegan diberi "duel": {"win": "left"|"right"} dengan tepat 2 tokoh saling berhadapan (yang kalah terlempar); terbang/melayang → tokoh "fly": true; ajian/kesaktian/mantra → tokoh "aji": true (sinar dari tangan). Tokoh bisa memegang "holds": "keris"|"spear"|"bow"|"mace"|"shield"|"scroll".
- Benda berukir khusus wayang: horse, elephant, deer, tiger, garuda, bird, fish, snake, crown, keris, sword, bow, arrow, spear, mace, shield, scroll, book, coin, money, gift, tumpeng, lamp, torch, umbrella (payung), gong, mask, skull, cart (pedati), ship, fire, water (kendi), sun, moon, heart. Benda lain otomatis diubah jadi kulit berukir.
- Tokoh terkenal (bila namanya disebut) → isi "tokoh": "arjuna"|"bima"|"gatotkaca"|"hanoman"|"rahwana"|"kresna" pada tokoh itu (bentuk khas: Bima besar hitam berkuku, Gatotkaca bersayap, Hanoman kera putih, Rahwana raksasa bermahkota, Kresna raja biru). Pakai "tokoh" yang sama di semua adegan tokoh itu.
- Tokoh yang sedang berbicara di kalimat → "speak": true (dalang menggerakkan tangannya; lawan bicara diam).
- Mimpi, kenangan, kematian, alam gaib → adegan diberi "shadow": true (wayang tampak sebagai bayangan hitam dari balik kelir).
- Bencana/alam besar → adegan diberi "kayon": "fire" (kebakaran, api, lahar) | "wind" (angin topan, badai) | "water" (banjir, ombak, laut bergelora): gunungan memerankan alam itu.
- Satu kalimat satu adegan; maksimal 2 tokoh + 1–2 benda per adegan agar siluet terbaca.
- Latar wayang: palace (keraton), temple (candi), village (desa), forest (alas), forest-night, mountain, volcano, river, ocean, sawah, battlefield, desert, sky-day, sky-night, livingroom (rumah), office, market, city-day, masjid, graveyard, cave. Ganti latar saat babak/tempat berganti (gunungan otomatis melintas saat latar berganti).
- Kamera pelan: "static" atau "dolly-in" untuk momen penting. Transisi "blur" (otomatis jadi pergantian ala dalang); "cut" bila adegan bersambung di tempat yang sama.`,
    sample: { orientation: 'vertical', duration: 4, style: 'shadow-puppet', scenes: [{ start: 0, end: 4, bg: 'forest', duel: { win: 'left' }, actors: [
      { kind: 'person', character: 'warrior', slot: 'left', pose: 'point', expr: 'angry', holds: 'keris' },
      { kind: 'person', character: 'warrior', slot: 'right', pose: 'point', expr: 'angry', flip: true, giant: true }] }] } as any, sampleT: 2.4,
  },
  'scifi-toon': {
    id: 'scifi-toon', name: 'Kartun Fiksi Ilmiah', tagline: 'Sitkom kartun: jenius, asisten & portal antardimensi', ready: true, subtitles: false,
    desc: 'Kartun sitkom fiksi ilmiah: garis tinta tebal yang bergetar, warna datar cerah, ilmuwan jenius bermuka datar dan asistennya yang gugup melompat lewat portal hijau ke dimensi-dimensi aneh demi secangkir kopi. Lucu dan absurd. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '800 {s}px "Baloo 2", sans-serif', size: 52, color: '#ffffff', stroke: '#1b1530', strokeW: 12, y: .9 },
    promptRules: `- Video ini KARTUN SITKOM FIKSI ILMIAH tentang ilmuwan jenius bermuka datar dan asistennya yang gugup, menjelajah dimensi-dimensi aneh lewat portal untuk tujuan sepele (mencari kopi). Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil sebagai subtitle.
- Gaya bahasa: lucu, absurd, kering; tujuan kecil dengan cara yang berlebihan. Topi apa pun bisa diubah jadi "misi": tiap dimensi = satu jawaban yang salah, yang terakhir benar tapi ada kejutan.
- Tingkat atas JSON: "title" = judul 1–3 kata (huruf besar kartun di kartu pembuka), "outro" = penutup 2–8 kata (kartu akhir).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "scifi": {"shot":"pot|two|plan|portal|jelly|nope|mug|scream|montage|normal|home|alive|decaf|toss"}
- Arti shot: pot = teko kopi meneteskan tetes terakhir (masalah kecil, habis); two = asisten gugup dan si jenius (situasi, cemas); plan = tatapan datar, remote diangkat (ide gila, rencana);
  portal = portal terbuka, melompat masuk (petualangan dimulai); jelly = dimensi serba jeli (dunia asing, mencoba); nope = kopi jeli, reaksi jijik (gagal, menolak);
  mug = cangkir meminum orang (makin aneh); scream = asisten menjerit (panik, ngeri); montage = dimensi berganti cepat (banyak pilihan, mencoba cepat);
  normal = kafe normal, dapat kopi (akhirnya, lega); home = pulang dan menyeruput (menikmati hasil); alive = kopinya punya wajah (kejutan, plot twist);
  decaf = ternyata tanpa kafein (kecewa, ternyata salah); toss = cangkir dilempar, siap berangkat lagi (tak menyerah, lucu).
- Urutan alami: pot → two → plan → portal → jelly → nope → mug → scream → montage → normal → home → alive → decaf → toss. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'scifi-toon', scenes: [{ start: 0, end: 6, text: 'Portal pun terbuka.', bg: 'plain', actors: [], scifi: { shot: 'portal' } }] } as any, sampleT: 3,
  },
  horror: {
    id: 'horror', name: 'Cerita Horor', tagline: 'Kisah seram: bayangan, hantu, kabut & teks berdarah', ready: true, subtitles: true,
    desc: 'Cerita horor sinematik tanpa kartun: tokoh berupa bayangan manusia, hantu Nusantara (kuntilanak, pocong, genderuwo, tuyul, dll.) yang bergerak, ratusan benda seram, latar berlapis, 6 tampilan (malam biru, senter, kamera malam, merah, film tua, kabut), kamera menyeramkan, judul & bab bertulisan seram, musik dan suara khusus.',
    subtitle: { font: '400 {s}px "IM Fell English", Georgia, serif', size: 56, color: '#EFE8DC', stroke: '#000000', strokeW: 9, y: .86, yH: .9 },
    promptRules: `- Video ini CERITA HOROR SINEMATIK (bukan kartun): tiap kalimat = satu adegan berisi objek "horror". actors kosong, bg "plain".
- Tingkat atas JSON: "title" = judul seram 1–4 kata (nama tempat/makhluk/kisah, mis. "ALAS ROBAN"), "hSub" = anak judul 2–5 kata (mis. "Jalur Paling Angker di Jawa"), "outro" = kalimat penutup 2–6 kata yang menghantui.
- Objek "horror" tiap adegan: {"look":"moon|torch|cctv|red|old|mist","set":"LATAR","cam":"KAMERA","cast":[{"who":"...","act":"...","x":0..1,"to":0..1,"z":0..1,"veh":"kendaraan yang dikendarai","path":"toward|away|along","emo":"fear|shock|scream|sad|calm|whisper|angry","speak":true,"say":"kutipan yang diucapkan"}],"props":[{"id":"...","x":0..1,"act":"...","path":"toward|away|along","rider":"man|woman|..."}],"fx":["..."],"chapter":"teks bab","chapterFx":"blood|burn|glitch|smoke|type","word":"1–2 kata penekanan","wordFx":"blood|burn|glitch","scare":detik,"trans":"black|flicker|glitch|flash|smoke|blood|cut"}
- EKSPRESI & DIALOG: isi "emo" tokoh manusia sesuai perasaannya di kalimat (takut=fear, kaget=shock, menjerit=scream, menangis=sad, berbisik=whisper, marah=angry, tenang=calm). Bila kalimat berisi ucapan dalam tanda kutip, tokoh yang mengucapkannya diberi "speak":true dan "say" = isi kutipan; lawan bicaranya ikut di cast (berdiri berhadapan). Bila hantu yang berbicara, "speak" dan "say" pada hantu itu. Kamera "talk" (dekat ke pembicara) untuk dialog, "face" (dorong ke wajah) untuk ekspresi kuat.
- look: moon = malam biru (default), torch = gelap total hanya sorot senter (masuk tempat gelap/menyusuri/mencari), cctv = rekaman kamera malam (kesaksian, rekaman, viral, terekam), red = merah darah (tumbal, pembunuhan, kematian, puncak teror), old = film tua sepia (sejarah, awal mula, zaman Belanda, tahun lampau), mist = kabut pekat (misteri, gaib, hilang). Variasikan, tapi kelompokkan sesuai bagian cerita.
- set: kuburan, makam-keramat, alas (hutan), jalan-hutan (jalan raya menembus hutan, mis. Alas Roban), jalan-desa, kampung, rumah-angker, sawah, sungai, pantai, rel, jembatan, kota-malam, sekolah, jalan-raya, jalan-kampung, jalan-tol, jalan-sawah, tikungan (tikungan tajam), gang (gang sempit), warung-remang, rs-angker (gedung rumah sakit angker dari luar), pom-bensin, terminal, stasiun, bandara, gedung-belanda, kamar, ruang-tamu, lorong, rumah-sakit, bangsal, dapur, kamar-mandi, kelas, gudang, gua, beringin, hitam.
- SUB NICHE: latar dipilih otomatis oleh mesin dari niche cerita (gunung, pantai, laut, bandara, kereta, hutan, desa, kota, rumah, rumah sakit, sekolah, makam, sungai, gedung tua), masing-masing berisi belasan latar khusus (mis. gunung: jalur pendakian, pos, basecamp, tempat camping, pasar gaib, puncak, kawah, sabana, telaga, tepi jurang, jalan berkelok lereng). Untuk cerita seperti itu, KOSONGKAN "set" agar mesin memilih latar yang selaras; jangan memakai latar kota/jalan raya untuk cerita gunung.
- cam: still, creep (maju pelan), pull (mundur), drift, handheld (goyang tangan), dutch (miring), crash (zoom kejut pada "scare"), whip, peek (mengintip dari balik pohon), pov (berjalan), vertigo, rise, tilt-down, orbit, shake, spin (kerasukan/pusing), track (ikut tokoh berjalan), low. Variasikan tiap adegan.
- cast.who manusia: man, woman, kid, girl, elder, granny, dukun, driver, guard, hijab. Makhluk: kuntilanak, pocong, genderuwo, tuyul, shadow (sosok hitam tinggi), banaspati (bola api), leak/kepala (kepala melayang), nenek, ghost-kid, noni (noni Belanda), suster (suster ngesot), sundel, hands (tangan dari tanah), eyes (mata dalam gelap), wewe, jenglot, babi-ngepet. Hewan: cat, dog, crow, crows, owl, bat, bats, snake, rat, spider, moth, frog.
- cast.act: stand, walk, run, chase, sit, cower, look (menoleh ke belakang), turn, torch (membawa senter), lantern, kneel, pray, fall, lie, point, peek, ride, scream, hide, dig, phone, float, fly, hop (pocong), crawl, laugh, rise, perch (di dahan), howl, approach (mendekat ke kamera), appear (muncul berkedip), vanish. Bergerak: isi "to" (posisi akhir). "at" = detik mulai (opsional).
- props.id (contoh): nisan, nisan-kayu, makam, cungkup, keranda, kafan, peti, kamboja, lilin, lilin-3, lentera, petromaks, obor, pelita, bohlam, lampu-jalan, neon, api-unggun, senter, kemenyan, dupa, sesajen, kembang, keris, boneka, boneka-santet, jailangkung, foto, cermin, cermin-retak, tengkorak, kitab, jimat, ayam-cemani, darah, bercak-darah, tetes-darah, jejak-darah, tulisan-darah (+"text"), pintu, jendela, gorden, kursi-goyang, lemari, ranjang, kelambu, lukisan, jam-dinding, jam-berdiri, kotak-musik, tv, radio, telepon, ayunan, piano, kursi-roda, ranjang-rs, infus, rantai, sumur, beringin, pohon-mati, pohon, bambu, pisang, ilalang, pagar-besi, jembatan, tiang-listrik, warung, gedung-rs, pom-bensin, halte, stasiun, menara, gedung-belanda, toko-tutup, palang-kereta, lampu-merah, reklame, pos-satpam, pos-ronda, kentongan, gubuk, rumah-panggung, rumah-tua, masjid, candi, gapura, papan-nama (+"text"), rambu, api, asap, daun-gugur, kunang, bulan.
- KENDARAAN (props.id atau cast.veh): motor, ojek, sepeda, becak, mobil, taksi, angkot, pickup, truk, bus, ambulans, delman, gerobak, kereta, pesawat. Kendaraan SELALU di latar berjalan (jalan-*, tikungan, gang, kota-malam, stasiun/rel untuk kereta, bandara untuk pesawat) dan bergerak MENGIKUTI JALAN: path "toward" = datang ke arah kamera (lampu depan menyorot), "away" = menjauh (lampu belakang), "along" = melintas dari samping (latar jalan-raya, jalan-kampung, warung-remang, rs-angker, pom-bensin, terminal, stasiun, bandara, gedung-belanda). act "drive" (melaju), "stop" (melambat lalu berhenti), "off" (diparkir, kosong). Tokoh yang naik/mengendarai: cast {"who":"man","veh":"motor"} (pengendara ikut tergambar di kendaraan); orang/hantu berjalan di jalan juga memakai path.
- props.act: open, close, slam (terbanting), creak (bergoyang terbuka sedikit), bang (jendela terbanting-banting), swing, shake, off, lit, flicker, appear (sosok muncul di jendela/cermin), turn (mata lukisan/boneka bergerak), ring, roll, spin, rise (sesuatu naik dari sumur), float (keris melayang), write (tulisan darah muncul), spread (darah meluas).
- fx: wind, rain, lightning, fog, leaves, flicker (lampu berkedip), heartbeat (detak jantung), static, dust, bats, crows, fireflies, blood-drip, whisper, cold.
- "chapter" = kartu bab seram di awal adegan saat naskah memasuki bagian baru (mis. "AWAL MULA", "SEJARAH", "KESAKSIAN", "MISTERI", "KEJADIAN", "HINGGA KINI"); maks. 1 tiap 4–6 adegan, hanya di kalimat yang benar-benar memulai bagian baru (narator otomatis berhenti sejenak selama kartu tampil). chapterFx "type" untuk sejarah/tahun, "smoke"/"burn" lainnya.
- "word" = kata paling seram di kalimat (mis. "TUMBAL", "ANGKER", "HILANG") muncul besar saat diucapkan; maks. 1 dari 3 adegan, bukan di adegan ber-chapter.
- Ini cerita pengantar tidur: suasana seram yang tenang, bukan kejutan keras. "scare" (detik) paling banyak di 1 momen puncak (kalimat "tiba-tiba", "muncul", "menjerit") dengan cam "crash"; hantu otomatis menerjang kamera.
- Hantu/tokoh yang disebut di kalimat WAJIB muncul dan bergerak sesuai kalimat (pocong melompat = hop, kuntilanak terbang = fly / tertawa = laugh, sopir menyetir = cast driver dengan veh truk/mobil). Benda yang disebut wajib ada.
- Jangan sadis berlebihan: tanpa luka terbuka/organ; teror lewat bayangan, suara, dan kemunculan.`,
    sample: { orientation: 'vertical', duration: 5, style: 'horror', title: '', scenes: [{ start: 0, end: 5, text: 'Dia berdiri di ujung makam.', bg: 'plain', actors: [], horror: { look: 'moon', set: 'kuburan', cam: 'creep', cast: [{ who: 'woman', act: 'look', x: .28, z: .05 }, { who: 'kuntilanak', act: 'float', x: .72, z: .45 }], props: [{ id: 'lilin-3', x: .5, z: .1 }], fx: ['wind', 'fog'] } }] }, sampleT: 2.6,
  },
  cine3d: {
    id: 'cine3d', name: '3D Sinematik', tagline: 'Tokoh 3D berjalan antar tempat, kamera bergerak', ready: true, subtitles: true,
    desc: 'Cerita bertokoh di dunia 3D yang bisa dijelajahi: ruko (kedai kopi, warung, laundry, apotek, toko HP, bengkel, minimarket, toko roti, pangkas rambut, fotokopi), rumah, rumah kampung, rumah desa, rumah mewah, kantor, pasar, mall, kos, bank, sekolah, rumah sakit, stasiun, bandara, pabrik, restoran, apartemen, warung kelontong, masjid, gereja, salon, kampus, hotel, kantor polisi; jalan kota, perumahan, jalan raya, gang kampung, desa & sawah, pantai, taman. Tokoh berjalan keluar-masuk pintu dalam satu tarikan, memegang benda (kopi, buku, koran, tas, payung, uang), kamera mengikuti, mengitari, over-the-shoulder saat dialog. Siang–senja–malam, hujan, lalu lintas, subtitle kata per kata.',
    subtitle: { font: '800 {s}px "Poppins", sans-serif', size: 52, color: '#FFFFFF', stroke: '#111111', strokeW: 9, y: .66, yH: .86 },
    promptRules: `- Video ini 3D SINEMATIK: tiap kalimat = satu adegan. actors kosong, bg "plain". Tokoh, tempat, kegiatan & kamera dibaca OTOMATIS dari kalimat; isi objek "cine" hanya bila perlu memastikan. Bila ragu, JANGAN isi "cine" (kalimat yang jelas lebih penting).
- Tulis kalimat yang jelas menyebut TEMPAT, KEGIATAN, NAMA tokoh (Raka, Dina, Pak Budi) dan waktu (pagi/sore/malam, hujan). Tokoh kedua disebut dengan nama/peran (ibu, bos, dokter, teller, guru, penjual).
- Tempat yang tersedia (gedung/ruangan): kedai-kopi/kedai, warung-makan/warung, laundry, apotek, toko-hp, bengkel, minimarket, toko-roti, pangkas, fotokopi, rumah/ruang-tamu|dapur|kamar|kamar-mandi, rumah-kampung, rumah-desa/rumah-panggung, rumah-mewah/ruang-tamu-mewah|dapur-mewah|kamar-utama|kolam, kantor/lobi|ruang-kerja|ruang-rapat|pantry|ruang-bos, pom-bensin, pasar/los-pasar|los-basah, mall/atrium|toko-baju|food-court, kos/lorong-kos|kamar-kos, bank/aula-bank|ruang-kredit, sekolah/kelas|ruang-guru|kantin, rs/lobi-rs|ruang-periksa|rawat-inap, stasiun/hall-stasiun|peron, bandara/terminal|ruang-tunggu, pabrik/produksi|gudang, restoran/ruang-makan|dapur-resto, apartemen/lobi-apartemen|unit|kamar-apartemen, kelontong/warung-kelontong, masjid/ruang-salat, gereja/ruang-ibadah, salon, kampus/ruang-kuliah|perpustakaan, hotel/lobi-hotel|kamar-hotel, kantor-polisi/spkt|ruang-penyidik, atau "jalan" (di luar).
- Objek "cine" per adegan (opsional): {"place":"<gedung>/<ruangan> atau jalan","act":"stand|sit|serve|cook|eat|lie|type|talk|wait|look|read|shop|wash|pray|fix","cam":"establish|follow|lead|side|orbit|push|pull|crane|slide|over|low|detail|reveal","mood":"happy|sad|worry|angry|shock|scared|think|neutral","with":"nama tokoh kedua","time":"pagi|siang|sore|senja|malam","hold":"kopi|teh-manis|gelas|buku|catatan|koran|tas|payung|uang|kantong-plastik|kardus","fx":"swim|swing|push|ride|drive|menu|call|phone|piano|pack"}. Pakai id persis seperti daftar; jangan menulis kata Inggris.
- Tingkat atas: "cine": {"street":"kota|perumahan|raya|kampung|desa|pantai|taman","hero":"nama tokoh utama"} bila jelas. Isi "title" (judul singkat ≤6 kata, tampil sebagai kartu pembuka) dan "outro" (kalimat penutup singkat ≤8 kata, kartu penutup). Tanpa teks layar & tanpa ikon.`,
    sample: { orientation: 'vertical', duration: 5, style: 'cine3d', title: '', scenes: [{ start: .3, end: 4.8, text: 'Setiap pagi Raka meracik kopi di kedainya.', bg: 'plain', actors: [] }] } as any, sampleT: 3,
  },
  planet: {
    id: 'planet', name: 'Planet & Antariksa', tagline: 'Tata surya 3D realistis, kamera melayang di angkasa', ready: true, subtitles: true,
    desc: 'Dokumenter luar angkasa 3D yang realistis: Bumi dari foto satelit (siang, malam berlampu kota, fajar di tepi Bumi), Bulan, Matahari bergolak, semua planet tata surya bertekstur asli, cincin Saturnus, stasiun luar angkasa. Kamera melayang, mengitari, mendekat dan menjauh mengikuti kalimat; nama benda tampil sebagai label dokumenter.',
    subtitle: { font: '800 {s}px "Outfit", "Poppins", sans-serif', size: 54, color: '#FFFFFF', stroke: '#04081a', strokeW: 8, y: .72, yH: .86 },
    promptRules: `- Video ini PLANET & ANTARIKSA 3D: tiap kalimat = satu adegan. actors kosong, bg "plain". Benda langit & kamera dibaca OTOMATIS dari kalimat; isi objek "planet" bila perlu memastikan.
- Objek "planet" per adegan: {"shot":"body|earth-night|earth-dawn|earth-far|earthrise|station|system|compare|earth-moon|moons|moonbody|blackhole|nebula|galaxy|asteroid|impact|comet|meteor|eclipse|aurora|supernova|exoplanet|launch|rocket|satellite|astronaut|surface|station-detail|alien","body":"earth|moon|sun|mercury|venus|mars|jupiter|saturn|uranus|neptune|pluto|ceres","cam":"hold|push|pull|orbit|rise|flyby|close|reveal|zoom-out|tilt","focus":"indonesia|asia|eropa|afrika|amerika|australia|…","cont":true bila kalimat melanjutkan benda & sudut yang sama}.
- shot: body = satu benda langit besar di layar; earth-night = Bumi malam dengan lampu kota; earth-dawn = Matahari terbit di tepi Bumi; earth-far = kamera menjauh sampai Bumi jadi titik kecil; earthrise = Bumi terbit dilihat dari permukaan Bulan; station = stasiun luar angkasa di atas Bumi. system = tata surya dari atas (Matahari + 8 planet berputar di orbitnya; isi "body" untuk menyorot satu planet); compare = perbandingan ukuran sesuai skala nyata ("bodies": ["earth","jupiter"] atau ditambah "sun"; semua planet = 8 nama); earth-moon = Bulan mengitari Bumi; moons = planet raksasa dengan bulan-bulannya ("body": jupiter/saturn/mars); moonbody = satu bulan dari dekat ("fx": io|europa|ganymede|callisto|titan|enceladus|phobos). blackhole = lubang hitam (cakram materi, cahaya melengkung); nebula = awan gas tempat bintang lahir; galaxy = galaksi spiral ("fx":"collision" = dua galaksi bertabrakan, mis. Bima Sakti & Andromeda); asteroid = batu angkasa + sabuk asteroid; impact = asteroid menuju & menghantam Bumi (dinosaurus); comet = komet berekor; meteor = hujan meteor/bintang jatuh di langit malam; eclipse = gerhana Matahari ("fx":"lunar" = gerhana Bulan memerah); aurora = aurora di kutub dari orbit; supernova = bintang meledak; exoplanet = planet asing ("fx": lava|ice|ocean|desert (dua matahari)|gas). launch = roket meluncur dari landasan (asap & api); rocket = roket melaju di angkasa di atas Bumi; satellite = satelit mengorbit Bumi; astronaut = astronot melayang di dekat stasiun ("fx": wave melambai | point menunjuk); surface = berdiri di permukaan Bulan (bendera Merah Putih, Bumi di langit; "fx": flag|walk|lander) atau Mars ("body":"mars"); station-detail = stasiun luar angkasa rinci + astronot; alien = sosok alien samar bermata menyala di planet berkabut (jangan tampil terang/jelas). Asteroid: fx approach (asteroid di depan Bumi), city (melayang di atas permukaan Bumi, kesan ukuran), binary (asteroid ganda/berbulan), field (Bumi dikelilingi batuan di orbitnya), belt (Jupiter + sabuk asteroid, batu terlempar menuju Bumi); impact + focus wilayah (indonesia, jawa, eropa…) = asteroid menghantam wilayah itu + gelombang kejut. Kalimat berurutan tentang asteroid WAJIB memakai fx berbeda.
- cam: push (mendekat), pull (menjauh), orbit (mengitari), rise (benda naik dari bawah), flyby (melintas), close (sangat dekat ke permukaan), reveal (dari dekat permukaan mundur memperlihatkan seluruh benda), zoom-out (menjauh jauh sekali), hold (diam melayang), tilt.
- Tulis kalimat yang jelas menyebut NAMA BENDA (Bumi, Bulan, Matahari, Saturnus…) dan wilayah Bumi bila perlu. Angka HANYA dari naskah.
- Tingkat atas: "title" = judul singkat ≤6 kata (kartu pembuka), "pSub" = anak judul kecil (mis. "TATA SURYA", "ASTRONOMI"), "outro" = kalimat penutup singkat ≤8 kata. Tanpa teks layar lain.`,
    sample: { orientation: 'vertical', duration: 5, style: 'planet', title: '', scenes: [{ start: .3, end: 4.8, text: 'Saturnus dikelilingi cincin es yang megah.', bg: 'plain', actors: [], planet: { shot: 'body', body: 'saturn', cam: 'orbit' } }] } as any, sampleT: 3,
  },
  health: {
    id: 'health', name: 'Cerita Kesehatan', tagline: 'Tubuh tembus pandang: lihat efeknya ke organ', ready: true, subtitles: true,
    desc: 'Edukasi kesehatan yang bercerita dalam satu bingkai: tokoh berkegiatan (merokok, minum manis, begadang, olahraga…), lalu saat organ disebut tubuhnya tembus pandang, zat mengalir ke organ, organ bekerja keras atau rusak, kamera mendekat — bahkan menyelam ke dunia mikro (sel darah, virus, plak). Naskah tentang satu organ (mis. jantung) diperankan langsung oleh organ lucu bertangan-kaki yang beraksi sesuai kalimat (memompa, batuk asap, tersumbat lemak, angkat beban, tidur, sembuh…). 200+ benda, 20 latar, papan angka/daftar/boleh-jangan, SFX & musik.',
    subtitle: { font: '800 {s}px "Baloo 2", "Poppins", sans-serif', size: 54, color: '#FFFFFF', stroke: '#1d2a3a', strokeW: 10, y: .86, yH: .9 },
    promptRules: `- Video ini CERITA KESEHATAN bergambar: tiap kalimat = satu adegan berisi objek "health". actors kosong, bg "plain". Cerita kalimat terjadi di SATU bingkai (jangan pecah jadi dua adegan).
- Tingkat atas JSON: "title" = judul 2–5 kata (mis. "BAHAYA ROKOK BAGI JANTUNG"), "hSub" = anak judul pendek, "outro" = ajakan penutup 2–6 kata.
- Objek "health": {"layout":"body|duo|organ|micro|info","set":"LATAR","cam":"push|pull|pan|rise|orbit|handheld|follow|still","cast":[{"who":"...","act":"...","hold":"..."}],"props":[{"id":"...","act":"cross|check|pop|fall|float|shake"}],"xray":{"organ":"...","state":"...","sub":"...","word":"kata organ di kalimat","dive":{"story":"..."}},"micro":{"story":"..."},"info":{...},"organ":{"id":"...","state":"...","act":"...","with":{"id":"organ kedua","rel":"pass|help|blame|chain|team|talk"}},"duo":{"a":"label sehat","b":"label sakit"},"fx":["..."],"word":"1–2 kata","trans":"cut|fade|wipe|iris|pulse|zoom|scan|dive"}
- body (paling sering): tokoh melakukan kebiasaan di kalimat. Bila kalimat menyebut ORGAN, isi "xray": tubuh tokoh otomatis tembus pandang TEPAT saat kata organ diucapkan, zat ("sub") mengalir dari mulut ke organ, organ berubah keadaan, kamera mendekat ke organ. Kalimat lanjutan tentang organ/akibat yang sama: tokoh, latar, xray sama (trans "cut" di adegan sebelumnya) supaya cerita bersambung.
- ORGAN BERAKSI: bila naskah membahas SATU organ (judul/sebagian besar kalimat menyebut jantung, paru-paru, ginjal…), pakai layout "organ" di hampir semua adegan bercerita: organ itu jadi tokoh lucu bertangan-kaki yang memerankan kalimat. organ.act: pump (memompa/berdetak), run (olahraga), lift (angkat beban = makin kuat), cough (terkena asap rokok), block (pembuluh tersumbat lemak), sugar (dihujani gula), pressure (tekanan darah naik), sleep, tired (begadang/lelah), drink (air putih), eat (sayur/buah), shield (imun), fight (melawan virus), stress, heal (sembuh), hurt (rusak/serangan), check (diperiksa dokter), happy, meditate, dizzy (alkohol), think (pertanyaan), refuse (menolak rokok/gula/garam), idle. props = benda di kalimat (benda jahat memantul/terserap, act "cross" untuk ditolak). DUA ORGAN BERINTERAKSI: bila kalimat menyebut dua organ yang saling berhubungan, isi organ.with {"id":organ kedua,"rel"}: pass = organ pertama mengirim zat ke organ kedua (jantung memompa darah ke otak, paru-paru memberi oksigen ke jantung), help = organ kedua menolong organ pertama (id = yang ditolong), blame = menyalahkan, chain = kerusakan menjalar (tekanan darah tinggi merusak ginjal), team = bekerja sama, talk = memberi sinyal/berkomunikasi (otak memberi sinyal ke jantung).
- who: man, woman, hijab, boy, girl, teen, elder, granny, doctor, doctor-w, nurse, fat, athlete, office, pregnant, worker, baby.
- act: stand, idle, talk, smoke, vape, eat, drink, cough, sneeze, yawn, phone, laptop, sit, walk, run, jump, lift, stretch, pain, stress, dizzy, cheer, wave, point, wash, brush, fever, tired, sleep, meditate, weigh, scratch, breathe, hold, faint, hot, cold, inject, pray, cry, thumbs, measure, pill, sad, insomnia (gelisah di kasur), listen, stagger (sempoyongan), clutch (memegang dada kesakitan), collapse (memegang dada lalu jatuh pingsan), senam, look (melihat jauh), nod.
- INTERAKSI dua tokoh (pelaku pertama, sasaran kedua; isi "target": 1 pada pelaku): stetho (dokter memeriksa dengan stetoskop, pasien sit), tensi (mengukur tekanan darah, pasien sit; "reading": "160/100" angka dari naskah), syringe (menyuntik lengan, pasien sit), give → receive (memberi obat/vitamin), usg (memeriksa kandungan, pasien pregnant idle), dentist → ahh (dokter gigi, pasien membuka mulut), comfort (memeluk/menenangkan, sasaran sad/cry), stretcher (pasien di tandu) + push (perawat mendorong), talk + listen (bercerita).
- "mind" (gambaran isi pikiran di atas kepala, untuk kesehatan jiwa): tangle (pikiran kusut/cemas), rain (awan hujan = sedih), lift (awan pergi, matahari = membaik), spiral (overthinking), weight (beban berat), talk (gelembung bicara bergantian), calm (tenang), idea (paham/solusi).
- Naskah berisi beberapa tokoh/bagian: tiap bagian memakai tokoh yang disebut di bagian itu (Budi = man, Bu Ani = hijab, Nenek Ijah = granny, Sari hamil = pregnant, anak perempuan = girl).
- organ: heart, lungs, brain, liver, kidney, stomach, intestine, pancreas, vessel, teeth, eye, bone, joint, skin, muscle, throat, uterus, thyroid, spine, blood.
- state: normal, strain (kerja keras), damage (rusak/luka), smoke (menghitam tar), inflame (radang), fat (berlemak), block (tersumbat), stone (batu), heal (pulih), strong (sehat/kuat), weak (lemah/keropos), shrink, sugar (gula darah), infect (infeksi).
- sub (zat yang mengalir): smoke, vapor, tar, sugar, fat, salt, alcohol, water, oxygen, nutrient, vitamin, medicine, virus, bacteria, caffeine, toxin, calcium, protein, fiber, insulin, microplastic.
- micro.story (dunia mikro; juga xray.dive untuk menyelam dari organ): flow, plaque, immune (sel darah putih mengejar virus), virus, medicine, sugar, oxygen, tar, cancer, heal, calcium, acid, goodbac, alcohol, fire (saraf menyala), dim (saraf meredup), vaccine, fatgrow, cavity, dehydrate.
- info.kind: number {"value","unit","title","icon"}, percent, compare {"a","b","va","vb","unit"}, check/steps {"title","items":[≤4]}, dodont {"items":[lakukan],"no":[hindari]}, timeline {"items":["20 menit: tekanan darah turun",…]}, tip {"items"}, question {"title"}. Angka HANYA dari naskah.
- set: studio, kamar, kamar-malam, ruang-tamu, dapur, ruang-makan, kantor, kelas, rs, lorong-rs, klinik, lab, apotek, gym, taman, lapangan, jalan (polusi), warung, kafe, kamar-mandi, sekolah, pasar.
- props.id (contoh): rokok, bungkus-rokok, asbak, vape, bir, kopi, soda, teh-manis, boba, donat, gorengan, burger, mie-instan, garam, gula, apel, pisang, brokoli, wortel, salad, ikan, telur, tempe, air-putih, botol-air, susu, pil, obat, suntik, vaksin, infus, termometer, stetoskop, tensimeter, glukometer, inhaler, masker, sabun, sikat-gigi, timbangan, jam-alarm, hp, laptop, kasur, dumbel, matras-yoga, sepatu-lari, matahari, nyamuk, debu, pabrik, knalpot. act "cross" = dicoret (hindari), "check" = dicentang (dianjurkan).
- fx: ecg, alarm, sparkle, germs, smog, glow, confetti, hearts, clock, warning, rain, sun. "word" = kata penekanan (mis. "BAHAYA!", "STOP!"), maks. 1 dari 3 adegan.
- Tidak sadis: luka organ digambar sederhana (bercak/retak), tanpa darah berlebihan.`,
    sample: { orientation: 'vertical', duration: 6, style: 'health', title: '', scenes: [{ start: 0, end: 6, text: 'Asap rokok membuat jantung bekerja keras.', bg: 'plain', actors: [], health: { layout: 'body', set: 'ruang-tamu', cast: [{ who: 'man', act: 'smoke' }], props: [{ id: 'bungkus-rokok' }], xray: { organ: 'heart', state: 'strain', sub: 'smoke', at: 1.2 } } }] } as any, sampleT: 3.6,
  },
};
// ---- aturan tambahan per gaya (fitur baru: kata penekanan, set interaktif, label, efek) ----
const EXTRA: Partial<Record<StyleId, string>> = {
  flat: `- KATA PENEKANAN: isi "keyword" (1–3 kata INTI, mis. "GAJI HABIS", "20 PERSEN", "HEMAT!") di ±separuh adegan; tampil besar berwarna mencolok di atas layar.
- Isi tiap adegan 2–3 benda yang BERHUBUNGAN dengan kalimat, muncul bergantian (enterAt berbeda), boleh dipegang tokoh ("holds"). Benda boleh keluar frame lewat "exit": shrink|slide-left|slide-right|fly-up|drop-down|spin-out.
- Toko/tempat bernama di kalimat (mis. Indomaret, apotek, bank): pakai "stage": {"kind":"store","text":"NAMA TOKO"}; rumah yang dimasuki tokoh: {"kind":"house","enterAt":<detik>}.\n- TOKOH PENDUKUNG: bila kalimat menyebut banyak orang (warga, pembeli, orang ramai, berbondong-bondong, antre, penonton) isi "crowd": {"mode":"walk"|"stand","n":3-6}. walk = orang-orang berjalan beriringan; stand = ramai berdiri di latar. Pindah dari toko A ke toko B: "stage2": {"kind":"store","text":"TOKO A","small":true,"side":"left"} + "stage": {"kind":"store","text":"TOKO B","small":true,"side":"right"} + "crowd": {"mode":"walk"} → orang keluar dari toko A berjalan masuk ke toko B.`,
  papercut: `- Isi tiap adegan 2–4 benda kertas yang BERHUBUNGAN dengan kalimat, muncul bergantian (enterAt berbeda) dan boleh keluar frame lewat "exit": shrink|slide-left|slide-right|fly-up|drop-down|spin-out.
- Tokoh banyak bergerak: isi "events" 2 kali per adegan (mis. walk, point, jump, dance, clap, sit, type, lookfar, think).
- Isi "keyword" (1–3 kata INTI) di ±1/3 adegan.\n- TOKOH PENDUKUNG: bila kalimat menyebut banyak orang/rombongan isi "crowd": {"mode":"walk"|"stand","n":3-6} (walk = berjalan beriringan, stand = ramai di latar).`,
  stickman: `- KATA PENEGAS: isi "keyword" (1–3 kata, mis. "JANGAN MENYERAH!", "KUNCINYA DISIPLIN") HANYA di kalimat penegas (seruan, nasihat tegas, kalimat inti/kesimpulan); kalimat biasa tanpa keyword.
- SET INTERAKTIF: bila kalimat menyebut toko/minimarket/tempat bernama (mis. Indomaret, Alfamart, apotek, bank, kafe) isi "stage": {"kind":"store","text":"INDOMARET"} (tulisan papan nama). Bila tokoh pulang/masuk rumah: {"kind":"house","enterAt":<detik tokoh masuk>}. Tokoh akan berjalan ke pintu, pintu terbuka, tokoh masuk.
- Tokoh banyak bergerak: pakai pose walk, sit, type (mengetik laptop), jump, dance, clap, knock, lookfar sesuai kalimat lewat "events".\n- TOKOH PENDUKUNG: bila kalimat menyebut banyak orang (warga, pembeli, orang ramai, berbondong-bondong, antre, penonton) isi "crowd": {"mode":"walk"|"stand","n":3-6}. walk = orang-orang berjalan beriringan; stand = ramai berdiri di latar. Pindah dari toko A ke toko B: "stage2": {"kind":"store","text":"TOKO A","small":true,"side":"left"} + "stage": {"kind":"store","text":"TOKO B","small":true,"side":"right"} + "crowd": {"mode":"walk"} → orang keluar dari toko A berjalan masuk ke toko B.`,
  caveman: `- SET INTERAKTIF: kapal/bahtera (mis. kisah Nabi Nuh) → "stage": {"kind":"ark","enterAt":<detik tokoh naik>}; gua → {"kind":"cave"}; gubuk/tempat tinggal → {"kind":"hut"}. Tokoh berjalan lalu naik/masuk ke dalamnya.
- Isi "keyword" sebagai judul besar ("BARIS KECIL|BARIS BESAR") di ±separuh adegan. Tokoh banyak bergerak lewat "events" (walk, jump, lookfar, point, scared, cheer).\n- TOKOH PENDUKUNG: bila kalimat menyebut banyak orang/rombongan isi "crowd": {"mode":"walk"|"stand","n":3-6} (walk = berjalan beriringan, stand = ramai di latar).`,
  whiteboard: `- Boleh isi "wbFx" di beberapa adegan (bukan semua, maks. 1 dari 3): "erase" = papan dihapus dulu sebelum adegan ini, "line" = goresan spidol menyapu layar saat pindah adegan.`,
  map: `- Benda layar & medali tokoh di slot "mid-left"/"mid-right" (JANGAN bottom, tertutup subtitle). Beri "label" = nama yang tertulis di bawahnya (mis. benda crown → "label":"MAJAPAHIT", tokoh raja → "label":"HAYAM WURUK").
- Isi "keyword" (1–3 kata penting, mis. "SUMPAH PALAPA") di ±separuh adegan; tampil sebagai papan nama di atas peta.\n- PERGERAKAN PASUKAN/ARMADA: bila pasukan/kapal/tentara bergerak dari satu wilayah ke wilayah lain (mis. "pasukan Rusia menyisir ke Kyiv"), tambahkan pada route: "convoy":"soldier"|"ship"|"tank"|"horse" (ikon kecil berbaris di sepanjang jalur) dan "style":"dash"|"solid"|"dots"|"double" (variasikan antar adegan). Titik awal di DALAM wilayah asal dekat perbatasan, titik akhir di kota tujuan. Bendera negara muncul otomatis; untuk Eropa pakai bendera Uni Eropa, jangan bendera negara lain.`,
  kinetic: `- Boleh "hatch": true di adegan pertama (bayangan arsiran di belakang kata penting) untuk seluruh video.`,
};
for (const [id, txt] of Object.entries(EXTRA)) STYLES[id as StyleId].promptRules += '\n' + txt;

export const STYLE_LIST: StyleDef[] = STYLE_IDS.map(id => STYLES[id]);
/** kelompok di menu pilih gaya (gaya yang belum masuk kelompok tampil di "Lainnya") */
export const STYLE_GROUPS: { name: string; ids: string[] }[] = [
  { name: 'Kartun & Cerita', ids: ['cine3d', 'flat', 'stickman', 'papercut', 'caveman', 'shadow-puppet'] },
  { name: 'Horor & Misteri', ids: ['horror'] },
  { name: 'Kesehatan', ids: ['health'] },
  { name: 'Luar Angkasa', ids: ['planet'] },
  { name: 'Edukasi, Data & Peta', ids: ['whiteboard', 'editorial', 'dataviz', 'map', 'kinetic'] },
];
/** gaya yang disembunyikan dari menu (gambarnya potongan film contoh, jarang cocok dengan naskah). Kodenya tetap ada; untuk memunculkan lagi: hapus dari sini, kembalikan ke STYLE_GROUPS, build dengan --define:__ALL_STYLES__=true */
export const HIDDEN_STYLES = new Set<string>(['scifi-toon']);
export const VISIBLE_STYLE_IDS = STYLE_IDS.filter(id => !HIDDEN_STYLES.has(id));
/** gaya yang sudah dirapikan & boleh dipakai; gaya lain di menu dikunci (ikon roda gigi "sedang diperbaiki") */
export const OPEN_STYLES = new Set<string>(['flat', 'whiteboard', 'stickman', 'caveman', 'papercut', 'map', 'shadow-puppet', 'kinetic', 'editorial', 'dataviz', 'horror', 'health', 'cine3d', 'planet']);
export const isLocked = (id: string) => !OPEN_STYLES.has(id);
export const OPEN_STYLE_IDS = VISIBLE_STYLE_IDS.filter(id => OPEN_STYLES.has(id));
export function groupedStyles(): { name: string; items: StyleDef[] }[] {
  const used = new Set(STYLE_GROUPS.flatMap(g => g.ids));
  const out = STYLE_GROUPS.map(g => ({ name: g.name, items: g.ids.filter(id => (STYLE_IDS as readonly string[]).includes(id)).map(id => STYLES[id as StyleId]) })).filter(g => g.items.length);
  const rest = STYLE_LIST.filter(d => !used.has(d.id) && !HIDDEN_STYLES.has(d.id)); if (rest.length) out.push({ name: 'Lainnya', items: rest });
  return out;
}

// =====================================================================
// Subtitle
// =====================================================================
export interface SubtitleCue { start: number; end: number; text: string; }

/** Pecah kalimat bertimestamp menjadi potongan subtitle pendek (maks ±32 huruf, 2 baris di layar). */
export function buildSubtitles(sentences: { text: string; start: number; end: number }[], maxChars = 32): SubtitleCue[] {
  const out: SubtitleCue[] = [];
  for (const s of sentences) {
    const words = s.text.split(/\s+/).filter(Boolean); const chunks: string[] = []; let cur = '';
    for (const w of words) { if ((cur + ' ' + w).trim().length > maxChars && cur) { chunks.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) chunks.push(cur);
    // gabungkan potongan terakhir yang terlalu pendek
    if (chunks.length > 1 && chunks[chunks.length - 1].length < 8) { const last = chunks.pop()!; chunks[chunks.length - 1] += ' ' + last; }
    const total = chunks.reduce((a, c) => a + c.length + 2, 0); let t = s.start; const span = Math.max(.4, s.end - s.start - .15);
    for (const c of chunks) { const d = span * (c.length + 2) / total; out.push({ start: +t.toFixed(2), end: +(t + d).toFixed(2), text: c }); t += d; }
  }
  return out;
}

function wrap(ctx: Ctx, text: string, maxW: number): string[] {
  const words = text.split(' '); const lines: string[] = []; let cur = '';
  for (const w of words) { const test = (cur + ' ' + w).trim(); if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
  if (cur) lines.push(cur); return lines;
}

/** pelat subtitle wayang: kulit cokelat tua berujung lancip, tepi emas ganda, deret lubang tatah, kuncup di kedua ujung */
function wayangPlate(ctx: Ctx, cx: number, cy: number, w: number, h: number, size: number) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, tip = h * .42;
  const shape = (d: number) => { ctx.beginPath(); ctx.moveTo(x0 - tip + d * 1.6, cy); ctx.lineTo(x0 + d, y0 + d); ctx.lineTo(x1 - d, y0 + d); ctx.lineTo(x1 + tip - d * 1.6, cy); ctx.lineTo(x1 - d, y1 - d); ctx.lineTo(x0 + d, y1 - d); ctx.closePath(); };
  ctx.save();
  ctx.shadowColor = 'rgba(15,5,0,.55)'; ctx.shadowBlur = size * .35; ctx.shadowOffsetY = size * .12;
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#4A2414'); g.addColorStop(.5, '#2C140A'); g.addColorStop(1, '#1A0B05');
  shape(0); ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#D9A440'; ctx.lineWidth = size * .07; ctx.lineJoin = 'miter'; ctx.stroke();
  shape(size * .2); ctx.strokeStyle = 'rgba(217,164,64,.65)'; ctx.lineWidth = size * .025; ctx.stroke();
  // deret lubang tatah di tepi atas & bawah
  ctx.fillStyle = 'rgba(255,214,140,.55)'; const step = size * .42, r = size * .045;
  for (let x = x0 + step; x < x1 - step * .5; x += step) for (const y of [y0 + size * .11, y1 - size * .11]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  // kuncup (ornamen) di kedua ujung
  for (const sd of [-1, 1]) {
    const ex = sd < 0 ? x0 - tip : x1 + tip; ctx.save(); ctx.translate(ex, cy); ctx.scale(sd, 1);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(size * .28, -size * .26, size * .5, 0); ctx.quadraticCurveTo(size * .28, size * .26, 0, 0); ctx.fillStyle = '#D9A440'; ctx.fill();
    ctx.beginPath(); ctx.arc(size * .27, 0, size * .06, 0, Math.PI * 2); ctx.fillStyle = '#6E1A14'; ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

/** Gambar subtitle aktif di waktu t. */
export function drawSubtitle(ctx: Ctx, cues: SubtitleCue[], t: number, W: number, H: number, look: SubtitleLook, scale = 1) {
  const cue = syncCues(cues).find(c => t >= c.start && t < c.end); if (!cue) return;
  const k = Math.min(1, (t - cue.start) / .12); // muncul cepat
  const size = look.size * scale; const text = look.upper ? cue.text.toUpperCase() : cue.text;
  ctx.save(); ctx.font = look.font.replace('{s}', String(Math.round(size))); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines = wrap(ctx, text, W * (look.plate ? .7 : .82)); const lh = size * 1.22; const cy = H * (W > H && look.yH ? look.yH : look.y) - (lines.length - 1) * lh / 2 + (1 - k) * 12 * scale;
  ctx.globalAlpha *= k;
  if (look.plate === 'wayang') {
    const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + size * 1.6, h = lines.length * lh + size * .7;
    wayangPlate(ctx, W / 2, cy + (lines.length - 1) * lh / 2, w, h, size);
  } else if (look.box) {
    const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + size * 1.1; const h = lines.length * lh + size * .55;
    ctx.fillStyle = look.box; const r = (look.boxRadius ?? 12) * scale; const x0 = W / 2 - w / 2, y0 = cy - lh / 2 - size * .28;
    ctx.beginPath(); (ctx as any).roundRect ? (ctx as any).roundRect(x0, y0, w, h, r) : ctx.rect(x0, y0, w, h); ctx.fill();
  }
  lines.forEach((l, i) => {
    const y = cy + i * lh;
    if (look.strokeW > 0) { ctx.lineJoin = 'round'; ctx.lineWidth = look.strokeW * scale; ctx.strokeStyle = look.stroke; ctx.strokeText(l, W / 2, y); }
    ctx.fillStyle = look.color; ctx.fillText(l, W / 2, y);
  });
  ctx.restore();
}

// =====================================================================
// Font (dimuat dari Google Fonts; bila gagal, pakai font cadangan sistem)
// =====================================================================
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Creepster&family=Nosifer&family=Butcherman&family=Eater&family=Metal+Mania&family=Special+Elite&family=Poppins:wght@700;800&family=Patrick+Hand&family=Permanent+Marker&family=Fredoka:wght@700&family=Cinzel:wght@600;700&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&family=Cormorant+SC:wght@500;600&family=Shrikhand&family=Limelight&family=Gaegu:wght@400;700&family=Fraunces:ital,wght@0,600;0,700;0,800;1,500&family=Poiret+One&family=Josefin+Sans:wght@400;600;700&family=Italiana&family=Kanit:ital,wght@1,600;1,800;1,900&family=Barlow+Semi+Condensed:wght@500;600;700&family=Dela+Gothic+One&family=Reenie+Beanie&family=Baloo+2:wght@700;800&family=Titan+One&family=Bungee&family=VT323&family=Uncial+Antiqua&family=Anton&family=Big+Shoulders+Display:wght@800;900&family=Outfit:wght@500;600;700&family=League+Gothic&family=League+Spartan:wght@400;600;700;800&family=Sacramento&family=Jost:wght@400;500;600;800&family=Bricolage+Grotesque:wght@600;800&family=Anton&family=Bebas+Neue&family=Pacifico&family=Archivo+Black&family=Inter+Tight:wght@600;800;900&family=DM+Mono:wght@500&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Ma+Shan+Zheng&family=Caveat:wght@500;600&family=IBM+Plex+Mono&family=Barlow+Condensed:wght@700&family=Architects+Daughter&family=B612:wght@400;700&family=B612+Mono&family=Allura&family=Newsreader:wght@400;500&family=Old+Standard+TT:ital,wght@0,400;0,700;1,400&family=Playfair+Display+SC:wght@700;900&family=Playfair+Display:ital,wght@0,400;1,700&family=Shippori+Mincho+B1:wght@500;700&family=Yuji+Syuku&family=Bodoni+Moda:ital,wght@0,400..900;1,400..900&family=Pinyon+Script&display=swap';
let fontPromise: Promise<void> | null = null;
export function ensureFonts(): Promise<void> {
  if (fontPromise) return fontPromise;
  fontPromise = (async () => {
    try {
      if (typeof document === 'undefined') return;
      if (!document.querySelector(`link[href="${FONT_CSS}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONT_CSS; document.head.appendChild(l); await new Promise(r => { l.onload = r; l.onerror = r; setTimeout(r, 4000); }); }
      await Promise.race([Promise.all(['40px Creepster', '40px Nosifer', '40px Butcherman', '40px Eater', '40px "Metal Mania"', '40px "Special Elite"', '800 40px Poppins', '40px "Patrick Hand"', '40px "Permanent Marker"', '700 40px Fredoka', '700 40px Cinzel', '40px "Uncial Antiqua"', '40px "IM Fell English"', 'italic 40px "IM Fell English"', '40px Anton', '600 40px "Bodoni Moda"', 'italic 400 40px "Bodoni Moda"', '40px "Pinyon Script"', '800 40px Jost', '900 40px "Big Shoulders Display"', '600 40px Outfit', '900 40px "Inter Tight"', '500 40px "DM Mono"', '40px "League Gothic"', '600 40px "League Spartan"', '400 40px "League Spartan"', '40px Sacramento', '40px "Bebas Neue"', '40px Pacifico', '40px "Archivo Black"', '800 40px "Inter Tight"', '600 40px "Inter Tight"', '400 40px Newsreader', '600 40px Cinzel', '40px "IM Fell English"', 'italic 40px "IM Fell English"', '40px "IM Fell English SC"', '600 40px "Cormorant SC"', '40px Shrikhand', '40px Limelight', '700 40px Gaegu', '400 40px "Patrick Hand"', '600 40px Fraunces', '800 40px Fraunces', '700 40px Fraunces', 'italic 500 40px Fraunces', '40px "Poiret One"', '600 40px "Josefin Sans"', '400 40px "Josefin Sans"', '700 40px "Josefin Sans"', '40px Italiana', 'italic 900 40px Kanit', 'italic 800 40px Kanit', 'italic 600 40px Kanit', '600 40px "Barlow Semi Condensed"', '700 40px "Barlow Semi Condensed"', '40px "Dela Gothic One"', '40px "Reenie Beanie"', '500 40px Caveat', '800 40px "Baloo 2"', '700 40px "Baloo 2"', '40px "Titan One"', '40px Bungee', '40px VT323', '40px Anton', '500 40px Jost', '600 40px Jost', '800 40px "Bricolage Grotesque"', '600 40px "Cormorant Garamond"', '700 40px "Cormorant Garamond"', '400 40px "Ma Shan Zheng"', '500 40px "Shippori Mincho B1"', '700 40px "Shippori Mincho B1"', '400 40px "Yuji Syuku"', '400 40px "Old Standard TT"', 'italic 400 40px "Old Standard TT"', '900 40px "Playfair Display SC"', '700 40px "Playfair Display SC"', '500 40px "Cormorant Garamond"', 'italic 500 40px "Cormorant Garamond"', '600 40px Caveat', '400 40px "IBM Plex Mono"', '700 40px "Barlow Condensed"', '40px "Architects Daughter"', '700 40px B612', '400 40px B612', '40px "B612 Mono"', '40px Allura'].map(f => (document as any).fonts.load(f))), new Promise(r => setTimeout(r, 4000))]);
    } catch { /* pakai font cadangan */ }
  })();
  return fontPromise;
}
