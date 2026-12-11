/**
 * Daftar gaya visual + subtitle.
 * Setiap gaya: nama, deskripsi, status siap/belum, contoh adegan (untuk gambar kartu di menu),
 * aturan tambahan untuk prompt Gemini, dan tampilan subtitle.
 */
import type { Ctx } from './core';

export const STYLE_IDS = ['flat', 'whiteboard', 'stickman', 'caveman', 'papercut', 'map', 'kinetic', 'editorial', 'pixel-rpg', 'watercolor', 'neon', 'blueprint', 'dataviz', 'silent-film', 'ukiyoe', 'shadow-puppet', 'stained-glass', 'risograph', 'ink-wash', 'woodcut', 'rubber-hose', 'crayon-book', 'papercut-red', 'art-deco', 'cel-anime-80s', 'urban-sketch', 'scifi-toon', 'impasto', 'silhouette-rhythm', 'gilded-illumination', 'one-line', 'spy-titles', 'pictogram-motion', 'silkscreen-poster', 'scratch-film', 'ascii-crt', 'stick-explainer', 'engraving'] as const;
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
- Benda utamakan grup purba: stone-axe, club, spear, bone, meat, mammoth, dino, cave-painting, stone-wheel, fern, ditambah fire, rock, tree, sun, moon.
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
  'pixel-rpg': {
    id: 'pixel-rpg', name: '16-bit Pixel RPG', tagline: 'Game RPG retro: dialog mengetik, pertarungan, menu save', ready: true, subtitles: false,
    desc: 'Seperti game RPG 16-bit: layar piksel 320×180, kotak dialog biru yang mengetik kalimat, potret tokoh, lorong kristal, gerbang raksasa, kenangan 4-warna & 8-bit, pertarungan, menu SAVE, LEVEL UP. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: SANS, size: 50, color: '#FFFFFF', stroke: '#000000', strokeW: 10, y: .86 },
    promptRules: `- Video ini bergaya GAME RPG PIKSEL 16-bit. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat naskah otomatis tampil di kotak dialog game.
- Tingkat atas JSON: "title" = judul game 2–4 kata (tampil sebelum suara, huruf besar), "outro" = 2–5 kata penutup (layar akhir "CONTINUE").
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "pixel":
  {"shot":"corridor|shrine|gate|village|campfire|battle|menu|levelup", "who":"arlo|wren|none", "expr":"neutral|wistful|smile|sad|determined",
   "palette":"full|faded|gb|nes", "msg":"teks pendek HURUF BESAR ≤22 huruf", "items":["≤4 pilihan pendek"], "level":angka, "transition":"mosaic|fade|swirl|flash|cut"}
- Arti shot: corridor = pahlawan berjalan di lorong kuno (awal perjalanan, mencari, proses); shrine = berdiri di depan kristal bercahaya (penemuan, momen penting, tujuan);
  gate = gerbang raksasa terbuka, kamera menengadah (tantangan besar, keputusan, babak baru); village = kenangan desa 4-warna hijau seperti Game Boy (masa lalu, masa kecil, asal-usul);
  campfire = api unggun malam 8-bit (istirahat, renungan, kebersamaan, nasihat); battle = pertarungan melawan bayangan, "msg" = nama serangan/masalah (mis. "INFLASI MENYERANG!") (konflik, masalah, rintangan);
  menu = jendela pilihan RPG, "msg" = judul menu, "items" = 2–4 pilihan/langkah dari kalimat (pilihan, daftar, langkah, tips); levelup = bar EXP penuh lalu "LEVEL UP!", "msg" = nama hal yang naik (mis. "TABUNGAN") (hasil, kemajuan, sukses).
- who: arlo = pemuda berpedang, wren = gadis penyihir; "none" = narator tanpa potret. expr sesuai perasaan kalimat.
- palette: faded = abu-biru sendu (masa kini yang hampa), full = warna penuh, gb = 4 warna hijau (kenangan lama), nes = 8-bit (kenangan). Biarkan kosong bila ragu.
- VARIASI: jangan pakai shot yang sama lebih dari 2 kali berturut-turut; masalah → battle, pilihan/langkah → menu, hasil → levelup, kenangan → village/campfire, awal → corridor, klimaks → gate/shrine.
- JANGAN mengarang angka/fakta yang tidak ada di naskah.`,
    sample: { orientation: 'horizontal', duration: 5, style: 'pixel-rpg', scenes: [{ start: 0, end: 5, text: 'Setiap petualangan dimulai dari satu langkah kecil.', bg: 'plain', actors: [], pixel: { shot: 'corridor', who: 'arlo', expr: 'determined' } }] } as any, sampleT: 3.4,
  },
  watercolor: {
    id: 'watercolor', name: 'Lukisan Cat Air', tagline: 'Lanskap kuas cat air yang mekar di kertas', ready: true, subtitles: true,
    desc: 'Lukisan cat air di kertas bertekstur: bukit berlapis, tumbuhan disapukan kuas, hewan, hujan, api & kabut. Kamera bergulir menyusuri lanskap dari gurun sampai hutan hujan. Judul serif miring & catatan tulisan tangan. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: 'italic 500 {s}px "Cormorant Garamond", Georgia, serif', size: 58, color: '#2b2520', stroke: '#f1e9da', strokeW: 12, y: .9 },
    promptRules: `- Video ini LUKISAN CAT AIR yang bergulir menyusuri satu lanskap (gurun → semak → hutan → hutan raksasa → hutan hujan). Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain").
- Tingkat atas JSON: "title" = judul puitis 2–5 kata (tampil sebelum suara), "outro" = 2–6 kata penutup yang tenang.
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "watercolor":
  {"shot":"reveal|desert|mulga|woodland|fire|regrow|tall|rainforest", "head":"judul bab 1–4 kata (opsional, ±1 dari 2 adegan)", "sub":"anak judul miring ≤6 kata (opsional)", "note":"catatan tulisan tangan 1–4 kata (opsional)"}
- Arti shot: reveal = lukisan mekar dari kertas kosong (pembuka); desert = gurun merah kering, kanguru melompat (kekurangan, awal yang berat, sederhana); mulga = semak, awan & hujan meresap ke akar (usaha kecil, menabung tenaga, bertahan);
  woodland = hutan kayu putih & koala (tumbuh, nyaman, stabil); fire = kebakaran semak (krisis, bencana, kehilangan); regrow = batang hangus bertunas lagi (bangkit, pulih, harapan);
  tall = pohon raksasa, kamera menengadah (pencapaian besar, ambisi, kekaguman); rainforest = hutan hujan lebat berlapis (kelimpahan, puncak, hasil akhir).
- Urutkan shot mengikuti alur cerita (umumnya dari kering ke hijau). Hindari shot sama dua kali berturut-turut. "reveal" hanya untuk adegan pertama.
- JANGAN mengarang angka/fakta yang tidak ada di naskah.`,
    sample: { orientation: 'horizontal', duration: 5, style: 'watercolor', scenes: [{ start: 0, end: 5, text: 'Di tanah yang paling kering pun, kehidupan menemukan jalan.', bg: 'plain', actors: [], watercolor: { shot: 'desert', head: 'Tanah Merah', sub: 'awal yang sederhana' } }] } as any, sampleT: 3,
  },
  neon: {
    id: 'neon', name: 'Neon Tubes', tagline: 'Papan neon tabung kaca di jalan malam basah', ready: true, subtitles: true,
    desc: 'Film neon malam: tabung kaca menyala berkedip, pantulan di jalan basah, hujan, kucing neon & ikan mas yang bergerak seperti papan reklame animasi. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '700 {s}px "Barlow Condensed", "Arial Narrow", sans-serif', size: 76, color: '#FFFFFF', stroke: '#0a0612', strokeW: 12, y: .88 },
    promptRules: `- Video ini FILM NEON MALAM: jalan basah penuh papan neon tabung kaca, tokohnya kucing neon & ikan mas neon. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain").
- Tingkat atas JSON: "title" = judul 1–3 kata (tampil sebagai tulisan neon sebelum suara), "outro" = 1–4 kata penutup.
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "neon": {"shot":"wake|sign|leap|karaoke|crack|dive|street|climb|close"}
- Arti shot: wake = mata kucing menyala, papan mulai menyala (pembuka, bangun, ide muncul); sign = papan ikan mas menyala (keinginan, target, godaan);
  leap = kucing melompat & hujan mulai (aksi, nekat, gerak cepat); karaoke = deretan papan menyala, kucing berlari (ramai, semangat, perjalanan);
  crack = mangkuk ikan retak & air surut (masalah, kehilangan, salah langkah); dive = kucing menyelam menangkap ikan (berani, menyelamatkan);
  street = jalan basah berkilau, berlari (perjuangan, terus melaju); climb = memanjat & ikan hidup lagi (bangkit, berhasil, harapan); close = papan padam, kucing tidur (penutup, tenang, selesai).
- Urutkan sesuai alur cerita; jangan pakai shot yang sama dua kali berturut-turut. Adegan terakhir sebaiknya close atau climb.`,
    sample: { orientation: 'horizontal', duration: 5, style: 'neon', scenes: [{ start: 0, end: 5, text: 'Kota tidak pernah benar-benar tidur.', bg: 'plain', actors: [], neon: { shot: 'karaoke' } }] } as any, sampleT: 3,
  },
  blueprint: {
    id: 'blueprint', name: 'Blueprint', tagline: 'Gambar teknik biru: rancangan digambar garis demi garis', ready: true, subtitles: false,
    desc: 'Lembar cetak biru: garis tinta putih digambar di kertas biru, mesin dirakit, gambar urai, roda gigi berputar, hujan membasahi gambar, stempel & tanda tangan. Kalimat tampil sebagai kotak NOTE tulisan tangan dan catatan di lembar. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '400 {s}px "Architects Daughter", cursive', size: 52, color: '#eaf1fa', stroke: '#122c5c', strokeW: 10, y: .88 },
    promptRules: `- Video ini GAMBAR TEKNIK CETAK BIRU (blueprint) satu lembar: mesin rancangan digambar garis demi garis. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di kotak NOTE.
- Tingkat atas JSON: "title" = nama rancangan 2–4 kata HURUF BESAR (ditulis besar di lembar), "outro" = kesimpulan 2–6 kata.
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "blueprint": {"shot":"draft|machine|explode|run|nocloud|catch|rain|stamp"}
- Arti shot: draft = kertas digelar & judul ditulis (pembuka, ide, rencana); machine = mesin digambar bagian demi bagian (merancang, membangun, langkah);
  explode = gambar urai, bagian terpisah lalu menyatu (rincian, komponen, cara kerja); run = roda gigi berputar (dijalankan, sistem bekerja);
  nocloud = menunggu & revisi (masalah, belum berhasil, perlu perbaikan); catch = awan tertangkap jaring (peluang, berhasil menangkap);
  rain = hujan membasahi gambar, bunga mekar (hasil, dampak, tumbuh); stamp = stempel & tanda tangan (disetujui, selesai, kesimpulan).
- Urutan alami: draft → machine → explode → run → (nocloud) → catch → rain → stamp. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 5, style: 'blueprint', title: 'RENCANA HEMAT', scenes: [{ start: 0, end: 5, text: 'Setiap rencana besar dimulai dari satu gambar sederhana.', bg: 'plain', actors: [], blueprint: { shot: 'machine' } }] } as any, sampleT: 4,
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
  'silent-film': {
    id: 'silent-film', name: 'Film Bisu 1920-an', tagline: 'Film hitam-putih tua: tirai bioskop, kartu judul, gerak patah-patah', ready: true, subtitles: false,
    desc: 'Film bisu bergaya 1920-an: gambar tinta hitam-putih/sepia berbutir, kedip & goresan film, gerak "diengkol tangan", tirai beludru yang terbuka, kartu judul art-deco berisi kalimat, iris bulat. Tokoh tukang roti, gadis kecil, polisi & pedagang di jalan dan pasar. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: 'italic 400 {s}px "Old Standard TT", Georgia, serif', size: 50, color: '#ece5d5', stroke: '#0e0d0b', strokeW: 10, y: .9 },
    promptRules: `- Video ini FILM BISU 1920-an (hitam-putih, komedi slapstick ala zaman dulu). Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain").
- Tingkat atas JSON: "title" = judul film 2–5 kata (tampil di kartu pembuka), "silentSub" = anak judul 3–7 kata (boleh kosong), "outro" = kalimat penutup 2–7 kata (di kartu "Tamat").
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "silent": {"shot":"bakery|chase|market|roll|sil|tender|iris","card":"none|narr|shout|tender","cardText":"..."}
- Arti shot: bakery = tukang roti bangga mengangkat roti lalu roti jatuh (awal, kebanggaan, kerja keras, kesalahan kecil); chase = berlari mengejar roti di jalan (mengejar, buru-buru, kehilangan);
  market = kekacauan di pasar, semangka menimpa polisi (kacau, sial, masalah membesar); roll = roti menggelinding lalu berhenti di kaki gadis (perlahan, takdir, pertemuan);
  sil = siluet hening (diam, momen penting, jeda); tender = berlutut & berbagi roti dengan gadis (kebaikan, berbagi, persahabatan, hikmah); iris = lingkaran menutup pada si gadis (penutup, akhir manis) — hanya untuk kalimat terakhir.
- "card" = kartu judul hitam yang tampil sebentar sebelum gambar, berisi "cardText" (kalimat pendek ≤ 10 kata, boleh sama dengan kalimatnya). narr = narasi; shout = seruan HURUF BESAR (kalimat seru/kaget); tender = lembut, berhias bunga. Pakai kartu di ±1 dari 3 adegan, sisanya "none".
- Urutan alami: bakery → chase → market → roll → (sil) → tender → iris. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'vertical', duration: 6, style: 'silent-film', title: 'Roti yang Kabur', scenes: [{ start: 0, end: 5, text: 'Roti kebanggaannya tiba-tiba menggelinding pergi.', bg: 'plain', actors: [], silent: { shot: 'bakery', card: 'none' } }] } as any, sampleT: 4.6,
  },
  ukiyoe: {
    id: 'ukiyoe', name: 'Ukiyo-e', tagline: 'Cetak kayu Jepang di gulungan: sawah, hujan, ombak besar, gunung', ready: true, subtitles: false,
    desc: 'Lukisan cetak kayu Jepang: blok warna dicetak satu per satu di kertas washi, pengembara bertopi caping melewati sawah pagi, jembatan berhujan, kedai teh, ombak raksasa yang pecah, dan gunung. Kalimat tampil di lembar judul bercap merah. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '500 {s}px "Shippori Mincho B1", serif', size: 46, color: '#2a2420', stroke: '#f3e7c6', strokeW: 10, y: .9 },
    promptRules: `- Video ini LUKISAN CETAK KAYU JEPANG (ukiyo-e) di satu gulungan panjang, mengikuti seorang pengembara. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di lembar judul.
- Tingkat atas JSON: "title" = judul 2–5 kata, "ukSub" = anak judul 3–6 kata (boleh kosong), "outro" = kesimpulan 2–7 kata.
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "ukiyoe": {"shot":"print|field|rain|tea|sea|wave|mountain|scroll"}
- Arti shot: print = blok warna dicetak satu per satu (awal, persiapan, membangun sesuatu); field = berjalan di pematang sawah pagi (memulai perjalanan, tenang, harapan);
  rain = menyeberang jembatan di bawah hujan (rintangan, perjuangan, kesedihan); tea = istirahat minum teh di kedai (jeda, merenung, istirahat);
  sea = pantai berangin, ombak mulai naik (firasat, ketegangan); wave = ombak raksasa pecah memenuhi layar (puncak masalah, krisis, kejutan besar);
  mountain = gunung dicetak, pengembara melepas topi menatap puncak (tujuan tercapai, takjub, berhasil); scroll = seluruh gulungan terlihat (rangkuman, kesimpulan).
- Urutan alami: field → rain → tea → sea → wave → mountain → scroll. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'ukiyoe', scenes: [{ start: 0, end: 6, text: 'Perjalanan panjang dimulai dari satu langkah kecil.', bg: 'plain', actors: [], ukiyoe: { shot: 'wave' } }] } as any, sampleT: 4.4,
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
  'stained-glass': {
    id: 'stained-glass', name: 'Kaca Patri', tagline: 'Jendela kaca warna katedral, disinari matahari dari subuh hingga malam', ready: true, subtitles: false,
    desc: 'Jendela kaca patri bergaya abad pertengahan: potongan kaca warna bergaris timah, sinar matahari bergerak dari subuh ke malam dan memantulkan kaca ke lantai, kisah ksatria & naga, kaca retak lalu disambung kembali. Kalimat tampil di pita perkamen. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '{s}px "IM Fell English", serif', size: 46, color: '#3a2412', stroke: '#efe0bd', strokeW: 10, y: .9 },
    promptRules: `- Video ini JENDELA KACA PATRI katedral yang bercerita tentang seorang ksatria dan seekor naga, disinari matahari yang bergerak dari subuh ke malam. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di pita perkamen.
- Tingkat atas JSON: "title" = judul 2–5 kata (dipahat di batu), "outro" = kesimpulan 2–6 kata (dipahat di akhir).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "glass": {"shot":"window|knight|journey|duel|blow|ember|mend|night"}
- Arti shot: window = cahaya subuh menyapu jendela (pembuka, suasana, sejarah); knight = ksatria mengangkat pedang (tekad, tugas, misi); journey = berjalan melewati bukit & sungai (perjalanan, proses, waktu berlalu);
  duel = pertarungan (konflik, persaingan, perdebatan); blow = pukulan pedang, kaca retak (kesalahan besar, kejutan, titik balik);
  ember = naga ternyata menjaga bara matahari (kebenaran terungkap, salah paham, sisi lain); mend = kaca retak disambung, ksatria berlutut (memperbaiki, berdamai, rendah hati);
  night = senja ke malam, satu kaca tetap bercahaya (penutup tenang, harapan kecil).
- Urutan alami: window → knight → journey → duel → blow → ember → mend → night. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'stained-glass', scenes: [{ start: 0, end: 6, text: 'Ksatria itu mengangkat pedangnya.', bg: 'plain', actors: [], glass: { shot: 'knight' } }] } as any, sampleT: 3,
  },
  'risograph': {
    id: 'risograph', name: 'Cetak Risograph', tagline: 'Cetakan tiga tinta biru, kuning & pink yang meleset, cerita pesepeda di kota', ready: true, subtitles: false,
    desc: 'Tampilan cetak risograph: tiga tinta (biru, kuning, pink neon) saling menimpa dengan registrasi meleset, titik raster dan butir tinta. Seorang pesepeda berkeliling kota; tiap tempat menambah satu warna tinta. Kalimat dicetak di blok kertas putih. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '500 {s}px Jost, sans-serif', size: 44, color: '#0078bf', stroke: '#ffffff', strokeW: 10, y: .9 },
    promptRules: `- Video ini CETAKAN RISOGRAPH tiga tinta (biru, kuning, pink) tentang seorang pesepeda berkeliling kota di pagi hari: kota mula-mula hanya biru, tiap tempat menambah warna. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis dicetak di blok kertas.
- Tingkat atas JSON: "title" = judul 2–4 kata (dicetak besar di langit), "outro" = kesimpulan 2–7 kata (dicetak di kartu penutup).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "riso": {"shot":"bell|street|bakery|park|pigeons|passenger|sun|stop|share|pull"}
- Arti shot: bell = bel sepeda berdering (panggilan, tanda mulai); street = bersepeda di kota yang masih biru & mengantuk (rutinitas, pagi, keadaan awal);
  bakery = toko roti buka, roti diserahkan sambil lewat, warna kuning datang (hal baik pertama, menerima sesuatu, usaha kecil);
  park = taman luas, tokoh kecil masuk (tempat baru, suasana lapang); pigeons = kawanan merpati terbang (kejutan, keramaian, kebebasan);
  passenger = merpati hinggap di keranjang (teman baru, ikut serta, hal tak terduga); sun = lingkaran pink menelan layar jadi matahari sungai (perubahan besar, puncak);
  stop = berhenti di tepi sungai, warna meleset lalu klik pas (jeda, merenung, sadar); share = berbagi roti dengan merpati (berbagi, kebersamaan, hasil);
  pull = kamera mundur, ternyata selembar kertas keluar dari mesin cetak (gambaran besar, ternyata, kesimpulan).
- Urutan alami: street → bakery → park → pigeons → passenger → sun → stop → share → pull. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'risograph', scenes: [{ start: 0, end: 6, text: 'Pagi itu ia bersepeda ke toko roti.', bg: 'plain', actors: [], riso: { shot: 'bakery' } }] } as any, sampleT: 3.5,
  },
  'ink-wash': {
    id: 'ink-wash', name: 'Lukisan Tinta', tagline: 'Lukisan tinta Tiongkok di kertas xuan, pendekar & sungai', ready: true, subtitles: false,
    desc: 'Lukisan tinta hitam ala Tiongkok di kertas xuan: tinta basah merembes, sapuan kuas kering, gulungan panjang yang digeser, pendekar melangkah di atas sungai, tebasan pedang dan cap merah. Kalimat ditulis sebagai prasasti di ruang kosong lukisan. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: 'italic 500 {s}px "Cormorant Garamond", serif', size: 50, color: '#151311', stroke: '#ece4d2', strokeW: 10, y: .9 },
    promptRules: `- Video ini LUKISAN TINTA Tiongkok (hitam di kertas xuan) tentang seorang pendekar dan sebuah sungai. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis ditulis sebagai prasasti di ruang kosong lukisan.
- Tingkat atas JSON: "title" = judul 2–5 kata (ditulis tegak di gulungan), "outro" = kata mutiara penutup 4–10 kata (ditulis tegak di akhir gulungan).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "ink": {"shot":"drop|scroll|ready|cross|rise|draw|cut|flow|bow"}
- Arti shot: drop = setetes tinta mekar di kertas kosong (awal, ide, keheningan); scroll = menyusuri gulungan: gunung, tebing, pendekar dilukis (pengenalan, lanskap, tokoh);
  ready = pendekar bersiap lalu melompat (keputusan, keberanian); cross = melangkah ringan di atas air (perjalanan, proses, keahlian);
  rise = sungai bangkit menghadang, langit gelap (masalah, ancaman, ujian); draw = hening, mencabut pedang (ketegangan, konfrontasi);
  cut = tebasan memotong air, cipratan tinta (aksi besar, puncak, usaha keras); flow = air menutup lagi dan terus mengalir (tak bisa dilawan, menerima, kenyataan);
  bow = pendekar membungkuk hormat pada sungai (rendah hati, pelajaran, hormat).
- Urutan alami: drop → scroll → ready → cross → rise → draw → cut → flow → bow. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'ink-wash', scenes: [{ start: 0, end: 6, text: 'Ia melangkah ringan di atas air.', bg: 'plain', actors: [], ink: { shot: 'cross' } }] } as any, sampleT: 3,
  },
  'woodcut': {
    id: 'woodcut', name: 'Cukil Kayu', tagline: 'Cetakan cukil kayu hitam-putih, diukir garis demi garis', ready: true, subtitles: false,
    desc: 'Cetakan cukil kayu hitam-putih: gambar muncul dari goresan pisau pada balok kayu, balok ditinta lalu dicetak, salju dari tusukan pisau, dan satu warna tembaga untuk hal terpenting. Kisah desa bersalju dan pengrajin lonceng. Kalimat dicetak di tepi bawah kertas. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '400 {s}px "IM Fell English", serif', size: 46, color: '#141210', stroke: '#efe8da', strokeW: 10, y: .93 },
    promptRules: `- Video ini CETAKAN CUKIL KAYU hitam-putih tentang sebuah desa bersalju dan seorang pengrajin lonceng (dengan seorang anak). Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis dicetak di tepi bawah kertas.
- Tingkat atas JSON: "title" = judul 2–5 kata (diukir di balok), "outro" = kesimpulan 3–8 kata (dicetak di kartu penutup).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "woodcut": {"shot":"carve|print|village|hands|gifts|furnace|fail|silence|sacrifice|pour|ring"}
- Arti shot: carve = pisau mengukir lembah & desa (awal, mencipta, kerja sabar); print = balok ditinta dan dicetak, gambar terungkap (hasil, terungkap);
  village = desa bersalju, menara tanpa lonceng (latar, masa sulit, ada yang kurang); hands = tangan pengrajin bekerja (kerja keras, keahlian);
  gifts = tiap rumah memberi logamnya (gotong royong, sumbangan, kebersamaan); furnace = tungku menyala, logam cair dituang (proses, usaha);
  fail = cetakan dipecah, lonceng retak (gagal, kecewa); silence = hening setelah gagal (sedih, merenung);
  sacrifice = anak menyerahkan kompas berharganya (pengorbanan, memberi yang paling berharga); pour = tuangan kedua, cahaya tembaga meluap (mencoba lagi, puncak, harapan);
  ring = lonceng berdentang, salju berhenti (berhasil, keajaiban, damai).
- Urutan alami: carve → village → hands → gifts → furnace → fail → silence → sacrifice → pour → ring. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'woodcut', scenes: [{ start: 0, end: 6, text: 'Desa itu tertutup salju.', bg: 'plain', actors: [], woodcut: { shot: 'village' } }] } as any, sampleT: 3,
  },
  'rubber-hose': {
    id: 'rubber-hose', name: 'Kartun 1930-an', tagline: 'Kartun hitam-putih zaman dulu, benda-benda hidup bertangan karet', ready: true, subtitles: false,
    desc: 'Kartun hitam-putih gaya 1930-an: cangkir kopi dan gula batu hidup bertangan karet, semua benda bergoyang mengikuti irama, bingkai film tua bergetar dengan goresan dan debu, kartu pembawa acara, dan iris penutup. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '{s}px "IM Fell English SC", serif', size: 44, color: '#F4F1EA', stroke: '#0c0b0a', strokeW: 10, y: .9 },
    promptRules: `- Video ini KARTUN HITAM-PUTIH 1930-an tentang secangkir kopi hidup yang mengejar gula batu di dapur (benda-benda dapur ikut hidup). Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di kartu pembawa acara.
- Gaya bahasa: seperti pembawa acara radio zaman dulu, ceria dan lucu.
- Tingkat atas JSON: "title" = judul 2–4 kata (kartu judul berkilau), "outro" = penutup lucu 3–8 kata (di bawah tulisan "Tamat").
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "rubber": {"shot":"wake|bitter|spot|chase|toaster|climb|sink|pat|leave|dance"}
- Arti shot: wake = weker berdering, bangun & menyeruput (pagi, rutinitas); bitter = close-up wajah kaget: pahit! (masalah, tidak suka);
  spot = melihat gula, saling tatap, lari (melihat peluang, mulai); chase = kejar-kejaran di meja (mengejar, sibuk, berlomba);
  toaster = pemanggang roti meloncat (rintangan lucu, kejutan); climb = memanjat tumpukan piring lalu meluncur jatuh (usaha, jatuh bangun);
  sink = pusaran wastafel, lengan karet memanjang menolong (bahaya, menolong, puncak); pat = diletakkan & ditepuk lalu berbalik (kebaikan, merelakan);
  leave = berjalan pergi, si gula ragu lalu melompat ikut (pilihan, membalas budi); dance = manis! seluruh dapur menari (bahagia, berhasil, pesta).
- Urutan alami: wake → bitter → spot → chase → toaster → climb → sink → pat → leave → dance. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'rubber-hose', scenes: [{ start: 0, end: 6, text: 'Dan mereka pun berlari!', bg: 'plain', actors: [], rubber: { shot: 'chase' } }] } as any, sampleT: 3,
  },
  'crayon-book': {
    id: 'crayon-book', name: 'Buku Krayon', tagline: 'Buku cerita anak bergambar krayon & cat air', ready: true, subtitles: false,
    desc: 'Buku cerita anak bergambar krayon: garis krayon bergetar, warna lilin menempel di serat kertas, cat air biru menyapu dan memunculkan bintang dari krayon putih, lalu kamera mundur ke buku di meja dan halaman dibalik. Kisah bulan yang tak bisa tidur. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '400 {s}px "Patrick Hand", sans-serif', size: 52, color: '#2d3263', stroke: '#f3ecdc', strokeW: 10, y: .9 },
    promptRules: `- Video ini BUKU CERITA ANAK bergambar krayon tentang bulan yang tak bisa tidur dan seorang anak yang menghiburnya. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis ditulis krayon di bawah gambar.
- Gaya bahasa: dongeng sebelum tidur, lembut dan sederhana.
- Tingkat atas JSON: "title" = judul 2–5 kata (ditulis krayon di halaman), "outro" = kalimat penutup 3–10 kata (tercetak di halaman buku).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "crayon": {"shot":"draw|awake|toss|sheep|girl|ladder|sing|stars|sleep"}
- Arti shot: draw = halaman kosong digambar (awal cerita, pada suatu malam); awake = bulan membuka mata, tak bisa tidur (masalah kecil, gelisah);
  toss = bulan berguling ke kiri-kanan (gelisah, bingung); sheep = menghitung domba melompat (mencoba, gagal lucu);
  girl = anak di jendela ikut terjaga lalu melambai (teman, ada yang peduli); ladder = tangga tergambar, anak memanjat ke atap (usaha, berani);
  sing = anak bernyanyi di atap (menghibur, kasih sayang); stars = cat air memunculkan ratusan bintang (keajaiban, terungkap, indah);
  sleep = bulan diselimuti, semua tertidur (tenang, damai, akhir bahagia).
- Urutan alami: draw → awake → toss → sheep → girl → ladder → sing → stars → sleep. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'crayon-book', scenes: [{ start: 0, end: 6, text: 'Bulan itu tak bisa tidur.', bg: 'plain', actors: [], crayon: { shot: 'awake' } }] } as any, sampleT: 3,
  },
  'papercut-red': {
    id: 'papercut-red', name: 'Guntingan Kertas Merah', tagline: 'Seni gunting kertas merah, jendela menyala', ready: true, subtitles: false,
    desc: 'Seni gunting kertas merah: tokoh, rumah dan makhluk dari kertas merah berukir di desa malam kertas nila, jendela kertas menyala dari belakang, bunga kertas dilipat-digunting-dibuka, gerak patah 12 fps. Kisah gadis kecil mengusir makhluk raksasa dengan kertas merah, cahaya dan bunyi. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '600 {s}px "Fraunces", serif', size: 48, color: '#fff1d6', stroke: '#7e1424', strokeW: 10, y: .9 },
    promptRules: `- Video ini SENI GUNTING KERTAS MERAH tentang gadis kecil di desa yang mengusir makhluk raksasa dengan kertas merah, cahaya dan bunyi. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di pita kertas merah.
- Gaya bahasa: legenda / dongeng rakyat, hangat dan sedikit menegangkan.
- Tingkat atas JSON: "title" = judul 1–4 kata (digunting dari kertas merah di kartu pembuka), "outro" = penutup 2–6 kata (tertulis di pita merah di atas jendela).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "paperRed": {"shot":"snip|village|rise|eye|decide|fold|cut|glow|flee|dawn|asleep"}
- Arti shot: snip = gunting memotong kertas merah dari dekat (mulai berkarya, persiapan); village = desa malam, kamera menyusur rumah sampai gadis di jendela (latar, pada suatu malam);
  rise = makhluk raksasa bangkit, lampu rumah padam (ancaman, bahaya, takut); eye = kamar gelap, mata gadis berkedip (cemas, berpikir);
  decide = gadis mengambil kertas merah, menyalakan lilin, membunyikan kerincingan (ide, keputusan); fold = kertas dilipat (proses, langkah demi langkah);
  cut = kertas digunting lalu dibuka jadi bunga besar (hasil karya, kejutan); glow = bunga ditempel di jendela, menyala, lampion berdatangan (harapan, terang, bersatu);
  flee = petasan dan kembang api, makhluk kabur (kemenangan, masalah teratasi, perayaan); dawn = fajar, desa siang cerah (awal baru, damai);
  asleep = gadis tertidur tenang (lega, akhir bahagia).
- Urutan alami: village → rise → eye → decide → fold → cut → glow → flee → dawn → asleep. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'papercut-red', scenes: [{ start: 0, end: 6, text: 'Makhluk itu turun dari gunung.', bg: 'plain', actors: [], paperRed: { shot: 'rise' } }] } as any, sampleT: 4,
  },
  'art-deco': {
    id: 'art-deco', name: 'Art Deco 1930-an', tagline: 'Garis emas, simetri & lampu bohlam', ready: true, subtitles: false,
    desc: 'Kemewahan 1930-an: garis emas di atas hitam pernis, simetri sumbu tengah, lengkung bertingkat dan sinar matahari, papan nama bohlam yang menyala huruf demi huruf, dansa kipas ala Busby Berkeley, tiap pergantian adegan lewat pintu yang terbelah. Kisah pengantar surat yang berlomba dengan tengah malam. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '600 {s}px "Josefin Sans", sans-serif', size: 44, color: '#f3e8cf', stroke: '#050403', strokeW: 10, y: .9 },
    promptRules: `- Video ini bergaya ART DECO 1930-AN tentang pemuda pengantar surat di hotel mewah yang berlomba dengan tengah malam. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di plakat emas.
- Gaya bahasa: penyiar radio tahun 1930-an, bersemangat, elegan, ada hitungan waktu.
- Tingkat atas JSON: "title" = judul 1–4 kata (di plakat emas pembuka), "outro" = penutup 2–8 kata (di kartu akhir emas).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "deco": {"shot":"street|envelope|lobby|face|stairs|kitchen|roof|catch|sign|ballroom|pull"}
- Arti shot: street = kamera turun dari puncak menara ke pemuda di jalan (tujuan besar, kota, ambisi); envelope = amplop bersegel (pesan penting, tugas, undangan);
  lobby = lobi megah, lift rusak (hambatan, rencana gagal); face = pemuda membetulkan topi (tekad, tidak menyerah);
  stairs = naik tangga puluhan lantai makin cepat (usaha keras, perjuangan); kitchen = dapur sibuk, nampan beterbangan (rintangan, kesibukan, lincah);
  roof = berlari di atap, jam menuju 12 (detik terakhir, berpacu dengan waktu); catch = surat jatuh lalu ditangkap (momen genting, terselamatkan);
  sign = papan nama menyala huruf demi huruf (berhasil bertahap, hitungan); ballroom = penari kipas serempak (perayaan, harmoni, kerja sama);
  pull = kamera mundur ke menara, kota & kembang api (gambaran besar, kemenangan).
- Urutan alami: street → envelope → lobby → face → stairs → kitchen → roof → catch → sign → ballroom → pull. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'art-deco', scenes: [{ start: 0, end: 6, text: 'Lampu kota mulai menyala.', bg: 'plain', actors: [], deco: { shot: 'sign' } }] } as any, sampleT: 4,
  },
  'cel-anime-80s': {
    id: 'cel-anime-80s', name: 'Anime 80-an', tagline: 'Animasi sel Jepang 80-an, neon & layar TV tabung', ready: true, subtitles: false,
    desc: 'Animasi sel Jepang 1980-an: garis tebal, bayangan dua nada, cahaya neon tembus, hujan kota malam, garis kecepatan, gambar diam dramatis, gerak 12 fps, lalu seluruh gambar lewat efek TV tabung (scanline, bloom). Kisah kurir motor yang berpacu dengan fajar. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '600 {s}px "Barlow Semi Condensed", sans-serif', size: 54, color: '#fff0a0', stroke: '#120a1e', strokeW: 9, y: .9 },
    promptRules: `- Video ini bergaya ANIME 80-AN tentang gadis kurir motor yang mengantar kaset penting menembus kota neon sebelum fajar. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil sebagai subtitle kuning ala kaset video.
- Gaya bahasa: film aksi anime, singkat, bersemangat, dramatis.
- Tingkat atas JSON: "title" = judul 1–3 kata (huruf krom besar di kartu pembuka), "outro" = penutup 2–8 kata (kartu akhir).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "cel": {"shot":"crane|tape|eyes|side|rear|bust|wheel|highway|bridge|throttle|charge|jump|land|dawnride|handoff|deck|liftoff|smile"}
- Arti shot: crane = kamera turun ke gadis di jalan hujan (latar kota malam, awal); tape = kaset di tangan (benda penting, misi); eyes = mata terbuka (tekad, fokus);
  side = melaju dengan motor tampak samping (perjalanan); rear = dari belakang menembus lorong neon (maju terus); bust = wajah disapu cahaya neon (serius, berpikir);
  wheel = roda menyibak genangan (kecepatan, detail); highway = jalan layang, roket di kejauhan (tujuan terlihat); bridge = jembatan angkat naik (hambatan, bahaya);
  throttle = gas diputar ke zona merah (nekat, berani); charge = melaju ke kamera, kilat putih (puncak, all-out); jump = melompati celah (momen heroik);
  land = mendarat, percikan api (berhasil melewati); dawnride = melaju di langit fajar (lega, harapan); handoff = kaset diserahkan (tugas selesai, kepercayaan);
  deck = tombol PLAY ditekan (dimulai, aktif); liftoff = roket lepas landas (impian terwujud, naik tinggi); smile = senyum di cahaya pagi (bahagia, akhir).
- Urutan alami: crane → tape → eyes → side → rear → bust → wheel → highway → bridge → throttle → charge → jump → land → dawnride → handoff → deck → liftoff → smile. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'cel-anime-80s', scenes: [{ start: 0, end: 6, text: 'Ia melaju menembus kota.', bg: 'plain', actors: [], cel: { shot: 'side' } }] } as any, sampleT: 3,
  },
  'urban-sketch': {
    id: 'urban-sketch', name: 'Sketsa Kota', tagline: 'Sketsa pena & cat air di buku gambar', ready: true, subtitles: false,
    desc: 'Sketsa pena dan cat air di buku gambar: garis tinta tergambar dulu, warna cat air menyebar perlahan, tokoh bergerak dengan garis bergetar, coretan angin, lalu kamera mundur ke halaman buku sketsa utuh. Kisah topi yang terbawa angin di taman kota. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '500 {s}px Caveat, cursive', size: 62, color: '#2b2b38', stroke: '#f6f1e6', strokeW: 10, y: .9 },
    promptRules: `- Video ini bergaya SKETSA KOTA (pena & cat air) tentang topi seorang wanita yang terbawa angin di taman kota dan pria yang mengejarnya. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis ditulis tangan di bawah gambar.
- Gaya bahasa: catatan harian / cerita kecil sehari-hari, hangat, ringan, sedikit lucu.
- Tingkat atas JSON: "title" = judul 2–5 kata (ditulis tangan seperti catatan di pojok sketsa), "outro" = penutup 2–8 kata (ditulis tangan besar di halaman).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "sketch": {"shot":"bench|park|gust|chase|lamp|trees|sky|fall|dive|wave|page"}
- Arti shot: bench = sepasang orang di bangku taman, tinta tergambar (awal, sore tenang); park = taman terlihat, warna menyebar (latar, hari biasa);
  gust = angin datang, topi terangkat (tiba-tiba, tak terduga); chase = pria mengejar topi, nyaris (berusaha, gagal pertama); lamp = melompat dekat tiang lampu (mencoba lagi);
  trees = topi menembus pepohonan (pantang menyerah, perjalanan); sky = kamera naik, seluruh kota (gambaran besar); fall = topi di puncak lalu jatuh (hening, menegangkan);
  dive = menyelam menangkap topi (puncak, berhasil); wave = bangkit mengangkat topi, wanita melambai (bahagia, lega); page = halaman buku sketsa utuh (akhir, kenangan).
- Urutan alami: bench → park → gust → chase → lamp → trees → sky → fall → dive → wave → page. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'urban-sketch', scenes: [{ start: 0, end: 6, text: 'Angin membawa topinya pergi.', bg: 'plain', actors: [], sketch: { shot: 'chase' } }] } as any, sampleT: 3,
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
  'impasto': {
    id: 'impasto', name: 'Lukisan Cat Tebal', tagline: 'Lukisan minyak pisau palet: dari kelabu jadi penuh warna', ready: true, subtitles: false,
    desc: 'Lukisan minyak impasto: goresan pisau palet yang tebal dan bertekstur, tersorot cahaya seperti kanvas asli. Alun-alun kelabu di bawah hujan, pemain cello yang diabaikan, lalu payung merah seorang gadis kecil menjadi warna pertama dan warna menular ke seluruh kota. Puitis dan menyentuh. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: 'italic 600 {s}px "Cormorant Garamond", serif', size: 52, color: '#f6ead0', stroke: '#16122a', strokeW: 9, y: .9 },
    promptRules: `- Video ini LUKISAN MINYAK CAT TEBAL (pisau palet) tentang alun-alun kelabu di bawah hujan: pemain cello yang diabaikan, gadis kecil membuka payung merah (warna pertama), lalu warna menular ke semua orang. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil sebagai teks miring di bawah.
- Gaya bahasa: puitis, lembut, menyentuh. Topik apa pun diceritakan sebagai perubahan dari sepi/kelabu menjadi hangat/berwarna karena satu tindakan kecil yang menular.
- Tingkat atas JSON: "title" = judul 1–5 kata (dilukis dengan pisau palet di langit kelabu), "outro" = penutup 2–8 kata (kartu akhir lukisan).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "impasto": {"shot":"cello|square|alone|giveup|splash|umbrella|lookup|street|dance|chord"}
- Arti shot: cello = busur menggesek cello dari dekat, satu pita nada kuning (awal, satu harapan kecil); square = alun-alun kelabu diguyur hujan, orang bergegas (latar, kota sibuk, kesepian);
  alone = pemain cello di bawah lengkung, orang lewat tanpa berhenti (diabaikan); giveup = ia berhenti dan menunduk (menyerah, sedih); splash = sepatu kecil mendarat di genangan, muncul gadis kecil (kedatangan, sesuatu berubah);
  umbrella = payung merah terbuka, warna pertama (satu tindakan kecil, harapan, kejutan); lookup = ia mengangkat wajah dan bermain lagi, warna mengalir (bangkit, semangat kembali);
  street = payung-payung berubah warna satu per satu (menular, orang lain ikut); dance = dilihat dari atas, payung berdansa membentuk mandala warna (kebersamaan, harmoni);
  chord = seluruh alun-alun penuh warna, hujan reda, matahari (kemenangan, akhir bahagia).
- Urutan alami: cello → square → alone → giveup → splash → umbrella → lookup → street → dance → chord. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'impasto', scenes: [{ start: 0, end: 6, text: 'Satu per satu, payung pun berwarna.', bg: 'plain', actors: [], impasto: { shot: 'street' } }] } as any, sampleT: 3,
  },
  'silhouette-rhythm': {
    id: 'silhouette-rhythm', name: 'Siluet Berirama', tagline: 'Siluet flamingo di depan matahari terbenam, bergerak seirama ketukan', ready: true, subtitles: false,
    desc: 'Siluet hitam pekat di depan matahari terbenam raksasa: langit emas, merah, magenta lalu ungu, pantulan dan riak di air dangkal. Kawanan flamingo bergerak serempak tiap ketukan, satu flamingo kecil selalu terlambat, tertinggal, jatuh, lalu menemukan iramanya sendiri. Grafis, ritmis dan mengharukan. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '700 {s}px "Barlow Condensed", sans-serif', size: 54, color: '#FFF3E4', stroke: '#090307', strokeW: 9, y: .9 },
    promptRules: `- Video ini SILUET BERIRAMA: siluet kawanan flamingo di depan matahari terbenam yang bergerak serempak tiap ketukan, dan satu flamingo kecil yang selalu terlambat, tertinggal, jatuh, lalu menemukan iramanya dan terbang bersama lagi. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di bawah.
- Gaya bahasa: singkat, berirama, menyentuh. Cocok untuk cerita tentang merasa berbeda, tertinggal, belajar dengan tempo sendiri, kerja tim, dan bangkit setelah gagal.
- Tingkat atas JSON: "title" = judul 1–4 kata (huruf tebal yang mendarat di air satu kata per ketukan), "outro" = penutup 2–7 kata (kartu akhir, mendarat kata demi kata).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "silhouette": {"shot":"beat|march|lineup|takeoff|leftbehind|fall|alone|ripple|path|count|run|freeze|climb|join"}
- Arti shot: beat = kepala-kepala flamingo mengangguk serempak, satu kepala kecil terlambat (berbeda sendiri, aturan kelompok); march = kawanan berbaris di air, si kecil kikuk lalu menabrak (tertinggal, berusaha menyesuaikan);
  lineup = kawanan berbaris rapi, si kecil masih menari sendiri (persiapan, belum sadar); takeoff = flamingo terbang satu per satu (yang lain berhasil, berangkat); leftbehind = si kecil menoleh, tak ada siapa pun (ditinggal, sendirian);
  fall = berlari tak seirama, tersandung, tercebur (gagal, jatuh); alone = sosok kecil di kilau air (sedih, sepi, merenung); ripple = riak lewat tepat di ketukan (menemukan petunjuk, sadar);
  path = barisan lingkaran riak menuju matahari menyala satu per satu (jalan terlihat, harapan); count = mengangguk empat kali tepat ketukan (bersiap, fokus); run = berlari menginjak tiap lingkaran (mencoba lagi, usaha);
  freeze = lepas landas membeku di depan matahari (puncak, momen besar); climb = naik melewati matahari (berhasil, bebas); join = terbang bersama kawanan dan seirama (bersatu, diterima, akhir bahagia).
- Urutan alami: beat → march → lineup → takeoff → leftbehind → fall → alone → ripple → path → count → run → freeze → climb → join. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'silhouette-rhythm', scenes: [{ start: 0, end: 6, text: 'Satu per satu mereka terbang.', bg: 'plain', actors: [], silhouette: { shot: 'takeoff' } }] } as any, sampleT: 3,
  },
  'gilded-illumination': {
    id: 'gilded-illumination', name: 'Iluminasi Emas', tagline: 'Lukisan naskah kuno berdaun emas yang memantulkan cahaya lampu', ready: true, subtitles: false,
    desc: 'Lukisan naskah kuno berdaun emas: lembaran emas dengan sambungan dan titik tekan, biru ultramarin, merah vermilion, garis tinta dan titik putih. Emas tidak bercahaya sendiri, hanya memantulkan cahaya. Kisah gadis yang membawa lampu terakhir ke puncak gunung untuk menyalakan kembali matahari. Seperti dongeng/fabel bergambar. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: 'italic {s}px "IM Fell English", serif', size: 50, color: '#4a2c16', stroke: '#efe4c8', strokeW: 10, y: .9 },
    promptRules: `- Video ini LUKISAN NASKAH KUNO BERDAUN EMAS: dunia lukisan di mana hanya emas yang berkilau, tetapi emas tak punya cahaya sendiri. Matahari padam, seorang gadis membawa lampu terakhir mendaki gunung; emas menyala di dekatnya; di puncak ia menyalakan kembali matahari dan cahaya mengalir ke seluruh lukisan. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di gulungan vellum.
- Gaya bahasa: fabel / perumpamaan, tenang dan bijak, ada pesan moral (memberi, berbagi, cahaya kecil yang berarti).
- Tingkat atas JSON: "title" = judul 1–4 kata (huruf emas di plakat akhir), "outro" = pesan penutup 3–10 kata (ditulis di bawah judul pada plakat).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "gilded": {"shot":"leaf|night|sunout|lamp|girl|walk|behind|summit|touch|burn|spread|whole"}
- Arti shot: leaf = dari dekat lembaran emas, kamera mundur ke dunia lukisan (pengantar); night = malam, bintang emas berkilau (latar, aturan dunia); sunout = kilau matahari hilang (krisis, padam, kehilangan);
  lamp = lampu kecil berapi merah dalam bingkai (harapan kecil, alat); girl = gadis mengangkat lampu lalu melangkah (tokoh, memutuskan); walk = emas menyala di dekat lampunya (perjalanan, dampak kebaikan);
  behind = emas tertidur lagi di belakangnya, jalan mendaki (terus berjalan, kesabaran); summit = puncak, matahari gelap besar (tujuan, tantangan); touch = lampu menyentuh matahari (momen penentu);
  burn = matahari menyala kembali (berhasil, terang); spread = cahaya mengalir turun, semua emas bersinar (dampak menyebar); whole = seluruh lukisan berbingkai (gambaran utuh, kesimpulan).
- Urutan alami: leaf → night → sunout → lamp → girl → walk → behind → summit → touch → burn → spread → whole. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'gilded-illumination', scenes: [{ start: 0, end: 6, text: 'Emas menyala di dekat lampunya.', bg: 'plain', actors: [], gilded: { shot: 'walk' } }] } as any, sampleT: 3,
  },
  'one-line': {
    id: 'one-line', name: 'Satu Garis', tagline: 'Seluruh cerita digambar satu garis tinta yang tak pernah terputus', ready: true, subtitles: false,
    desc: 'Satu garis tinta di kertas putih hangat yang tak pernah terangkat: kamera mengikuti ujung pena, gambar berubah menjadi gambar berikutnya (layang-layang jadi sepeda, senyum jadi rumah), garis berhenti saat duka, lalu kamera mundur dan semuanya ternyata satu wajah. Kisah satu kehidupan. Minimalis dan menyentuh. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '500 {s}px Caveat, cursive', size: 52, color: '#1d1a17', stroke: '#f4efe4', strokeW: 10, y: .9 },
    promptRules: `- Video ini SATU GARIS TINTA yang tak pernah terangkat di kertas putih: kisah satu kehidupan (lahir, masa kecil, belajar, cinta, rumah, kehilangan, bangkit, menua) yang di akhir ternyata membentuk wajah seorang kakek, lalu pena diwariskan ke anak kecil. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis ditulis tangan di bawah.
- Gaya bahasa: singkat, hangat, reflektif. Cocok untuk perjalanan hidup, sejarah sesuatu dari awal sampai sekarang, proses panjang, dan pesan untuk generasi berikutnya.
- Tingkat atas JSON: "title" = judul 2–6 kata (tulisan sambung di kertas kosong), "outro" = penutup 2–8 kata (ditulis tangan di sebelah gambar akhir).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "oneline": {"shot":"touch|kite|bike|love|house|stop|goes|old|reveal|handoff"}
- Arti shot: touch = pena menyentuh kertas, tangan kecil menggenggam (awal, lahir, memulai); kite = garis jadi layang-layang (masa kecil, mimpi); bike = garis jadi sepeda yang dilepas (belajar, mandiri);
  love = dua wajah bertemu dalam satu garis merah (cinta, kebersamaan); house = garis menggambar rumah (membangun hidup, keluarga); stop = garis berhenti, tinta merembes (kehilangan, duka, jeda);
  goes = garis berjalan lagi, menggambar anak (bangkit, melanjutkan); old = garis bergetar menuruni wajah (menua, waktu berlalu); reveal = kamera mundur, semuanya satu wajah (gambaran utuh, makna);
  handoff = pena berpindah ke tangan anak (mewariskan, giliranmu).
- Urutan alami: touch → kite → bike → love → house → stop → goes → old → reveal → handoff. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'one-line', scenes: [{ start: 0, end: 6, text: 'Lalu seseorang mengajarimu melepaskan.', bg: 'plain', actors: [], oneline: { shot: 'bike' } }] } as any, sampleT: 3,
  },
  'spy-titles': {
    id: 'spy-titles', name: 'Judul Film Mata-mata', tagline: 'Pembuka film mata-mata 60-an: siluet kertas, huruf jadi bangunan', ready: true, subtitles: false,
    desc: 'Gaya judul film mata-mata tahun 1960-an: tinta datar merah, mustard, hitam dan krem di atas kertas, tepi guntingan tangan, siluet agen dan kurir dalam profil, huruf kredit menjadi bangunan (pilar bandara, gerbong kereta), potongan diagonal, kejar-kejaran sampai ke atap di depan bulan. Seru dan bergaya. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '600 {s}px "League Spartan", sans-serif', size: 46, color: '#1b1714', stroke: '#efe4c9', strokeW: 10, y: .9 },
    promptRules: `- Video ini PEMBUKA FILM MATA-MATA 1960-AN dari guntingan kertas: seorang agen mengejar kurir yang mencuri sebuah kunci, melewati bandara, kereta, kasino, sampai atap di depan bulan. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di pita kertas.
- Gaya bahasa: singkat, tegang, misterius seperti narator film detektif. Topik apa pun dijadikan "misi": sesuatu yang berharga (ide, produk, rahasia, jawaban) dikejar sampai didapat.
- Tingkat atas JSON: "title" = judul 1–3 kata (huruf guntingan kertas di kredit pembuka & kartu akhir), "outro" = penutup 2–6 kata (kartu akhir, merah).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "spy": {"shot":"keyhole|credits|velvet|chase|airport|plane|train|casino|pupil|roof"}
- Arti shot: keyhole = lubang kunci merah terbelah (misteri, rahasia); credits = kisi diagonal, kata judul meluncur (pengumuman, babak baru); velvet = kunci dicuri dari beludru (pencurian, sesuatu berharga diambil);
  chase = agen mengerem, menoleh, lalu berlari (mengejar, mulai bergerak); airport = huruf raksasa jadi pilar, agen bersembunyi (mengintai, bersembunyi); plane = pesawat lepas landas (berangkat, jejak hilang);
  train = melompat antar gerbong kereta (aksi, rintangan); casino = roda rolet (taruhan, peluang, risiko); pupil = bola mata mengawasi (diawasi, waspada); roof = kejar-kejaran di atap depan bulan, kunci tertangkap (puncak, berhasil).
- Urutan alami: keyhole → credits → velvet → chase → airport → plane → train → casino → pupil → roof. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'spy-titles', scenes: [{ start: 0, end: 6, text: 'Pengejaran pun dimulai.', bg: 'plain', actors: [], spy: { shot: 'train' } }] } as any, sampleT: 3,
  },
  'pictogram-motion': {
    id: 'pictogram-motion', name: 'Piktogram Bergerak', tagline: 'Ikon rambu rata, pola grid lima warna, huruf tebal naik seirama ketukan', ready: true, subtitles: false,
    desc: 'Gaya piktogram ala rambu dan papan informasi: ikon rata tanpa garis tepi (payung, tetes hujan, matahari, bus, jejak kaki) di atas pola grid berwarna yang barisnya bergeser bergantian, huruf tebal yang muncul dari balik garis, transisi baris, kolom dan kotak yang membalik seirama ketukan. Bersih, cerdas dan modern. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '800 {s}px "Inter Tight", sans-serif', size: 44, color: '#fbf6ec', stroke: '#111521', strokeW: 8, y: .88 },
    promptRules: `- Video ini FILM PIKTOGRAM: cerita sebuah payung kuning yang tertinggal di bus, disimpan di tempat penitipan bersama 313 payung lain, lalu dibagikan gratis saat badai. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di pita warna.
- Gaya bahasa: lugas, singkat, hangat, seperti narasi iklan layanan publik. Topik apa pun dijadikan perumpamaan: hal kecil yang "tertinggal" atau terlupakan, dikumpulkan, lalu berguna bagi banyak orang saat dibutuhkan.
- Tingkat atas JSON: "title" = judul 1–3 kata (huruf tebal besar di kartu pembuka & penutup), "outro" = penutup 2–6 kata (di bawah judul di kartu akhir).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "pictogram": {"shot":"rain|bus|allday|clock|depot|lost|shelf|days|storm|split|shutter|bloom|route|morning"}
- Arti shot: rain = hujan turun, payung mengembang (awal, perlindungan); bus = bus datang, matahari muncul, payung tertinggal (lupa, perubahan); allday = bus melaju seharian, tulisan SEHARIAN (waktu berlalu);
  clock = kartu jam pagi/siang/sore (rutinitas, menunggu); depot = halte terakhir, matahari terbenam (akhir hari); lost = kartu BARANG TEMUAN (kehilangan, disimpan); shelf = rak 313 payung, angka naik (jumlah besar, angka);
  days = hari-hari cerah berlalu (menunggu lama); storm = petir, tulisan BADAI (krisis, masalah); split = orang basah menunggu vs payung kering di gudang (kontras, ketimpangan); shutter = pintu terbuka, papan AMBIL GRATIS (solusi, berbagi);
  bloom = ratusan payung mekar jadi pola (bersatu, gotong royong); route = payung mengalir ke setiap halte (menyebar, dampak luas); morning = pagi berikutnya, berjalan di bawah payung (harapan, keesokan).
- Urutan alami: rain → bus → allday → clock → depot → lost → shelf → days → storm → split → shutter → bloom → route → morning. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'pictogram-motion', scenes: [{ start: 0, end: 6, text: 'Semua payung dibagikan gratis.', bg: 'plain', actors: [], pictogram: { shot: 'bloom' } }] } as any, sampleT: 3,
  },
  'silkscreen-poster': {
    id: 'silkscreen-poster', name: 'Poster Sablon Perjalanan', tagline: 'Poster wisata cetak sablon: tinta datar, rakel, karcis jarak', ready: true, subtitles: false,
    desc: 'Gaya poster wisata cetak sablon: tiap kota adalah satu poster penuh dengan tinta datar yang dicetak satu lapis per tarikan rakel, lapisan sedikit meleset, kertas polos jadi bagian terang, dan karcis di kanan menghitung jarak dari rumah (Beijing, Istanbul, Paris, Buenos Aires, laut malam, lalu pulang). Hangat dan penuh perjalanan. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '600 {s}px Outfit, sans-serif', size: 44, color: '#F3EAD8', stroke: '#1B1F34', strokeW: 10, y: .9 },
    promptRules: `- Video ini POSTER SABLON PERJALANAN: seorang pengembara pergi sejauh mungkin dari rumah (Beijing → Istanbul → Paris → Buenos Aires), lalu sadar di dunia yang bulat setiap jalan membawa pulang. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di strip tinta.
- Gaya bahasa: tenang, reflektif, seperti catatan perjalanan. Topik apa pun dijadikan perjalanan: makin jauh melangkah (belajar, bekerja, mencoba), akhirnya kembali ke hal paling dasar dengan pemahaman baru.
- Tingkat atas JSON: "title" = judul 1–3 kata (dicetak besar di langit poster pembuka & di karcis penutup), "outro" = penutup 2–6 kata (di karcis penutup).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "silk": {"shot":"sun|build|home|istanbul|paris|boca|far|sea|dusk|snap|night"}
- Arti shot: sun = matahari merah dicetak di kertas kosong (awal, fajar); build = poster tercetak lapis demi lapis (membangun, tahap demi tahap); home = poster Beijing utuh, karcis 0 KM (titik nol, rumah);
  istanbul = Istanbul tercetak, 7.060 KM (berangkat, kota baru); paris = kamera naik menara Eiffel (ambisi, naik); boca = rumah warna-warni Buenos Aires (keragaman, sangat jauh);
  far = kamera masuk ke angka 19.270 KM, hening (titik terjauh, renungan); sea = laut malam, jarak pulang menghitung mundur (jalan pulang, perjalanan panjang); dusk = kuil saat senja (kembali, hampir sampai);
  snap = semua lapisan mengunci pas (utuh, tepat, akhirnya mengerti); night = dicetak ulang tinta malam, aula emas (akhir yang damai).
- Urutan alami: sun → build → home → istanbul → paris → boca → far → sea → dusk → snap → night. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'silkscreen-poster', scenes: [{ start: 0, end: 6, text: 'Paris, delapan ribu kilometer dari rumah.', bg: 'plain', actors: [], silk: { shot: 'paris' } }] } as any, sampleT: 3,
  },
  'scratch-film': {
    id: 'scratch-film', name: 'Film Goresan', tagline: 'Garis cahaya digores jarum di film hitam, bergetar hidup', ready: true, subtitles: false,
    desc: 'Gaya animasi goresan langsung di film: semua gambar digores jarum di emulsi hitam sehingga garisnya bercahaya krem, diwarnai pewarna transparan biru, merah dan kuning, arsiran menjadi cahaya, dan setiap gambar digores ulang 15 kali per detik sehingga garisnya bergetar hidup. Kisah ikan lentera kecil yang naik dari laut dalam. Puitis dan magis. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '600 {s}px Jost, sans-serif', size: 44, color: '#fff4dc', stroke: '#000000', strokeW: 8, y: .9 },
    promptRules: `- Video ini FILM GORESAN: seekor ikan lentera kecil naik dari laut dalam yang gelap ke permukaan pada malam hari, lolos dari pemangsa dengan menyalakan lampu perutnya, lalu ternyata ia satu dari jutaan cahaya di samudra. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil sebagai tulisan goresan.
- Gaya bahasa: puitis, pelan, penuh rasa kagum, seperti narasi dokumenter alam. Topik apa pun dijadikan perumpamaan: yang kecil berjuang naik dari gelap, menghadapi bahaya dengan kecerdikan, dan menjadi bagian dari sesuatu yang besar.
- Tingkat atas JSON: "title" = judul 1–3 kata (digores berarsir di pembuka & penutup), "outro" = penutup 2–6 kata (digores di kartu akhir).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "scratch": {"shot":"horizon|spark|climb|below|hunter|lights|bite|surface|school|dawn"}
- Arti shot: horizon = cakrawala digores, matahari tenggelam, kamera turun ke kedalaman (awal, masuk lebih dalam); spark = titik cahaya, ikan kecil digores muncul (lahir, ide muncul); climb = ikan berenang naik (berjuang, perjalanan);
  below = ikan siluet dilihat dari bawah (sendirian, rapuh); hunter = pemangsa merah bertaring membuka rahang (ancaman, bahaya); lights = lampu perut menyala satu per satu, ikan menghilang (strategi, solusi cerdik);
  bite = pemangsa menggigit kosong (lolos, selamat); surface = permukaan, bulan, ikan menyambar makanan (sampai, berhasil); school = kamera mundur, ribuan cahaya di samudra (gambaran besar, bersama); dawn = fajar, cahaya padam (siklus, akhir).
- Urutan alami: horizon → spark → climb → below → hunter → lights → bite → surface → school → dawn. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'scratch-film', scenes: [{ start: 0, end: 6, text: 'Ia menyalakan cahayanya satu per satu.', bg: 'plain', actors: [], scratch: { shot: 'lights' } }] } as any, sampleT: 3,
  },
  'ascii-crt': {
    id: 'ascii-crt', name: 'Terminal ASCII', tagline: 'Layar CRT amber: gambar dari huruf, kamera dari ukuran huruf', ready: true, subtitles: false,
    desc: 'Gaya terminal komputer lama di layar CRT amber: semua gambar tersusun dari huruf, ukuran huruf menjadi kamera, irama ketikan menjadi irama potongan, layar menyala dari satu titik dan padam kembali. Kisah mesin di Bulan yang 40 tahun mencatat TANPA SINYAL, lalu menjawab sebuah pesan dan huruf jawabannya berubah menjadi Bumi terbit. Teknologi, sunyi dan menyentuh. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '{s}px VT323, monospace', size: 52, color: '#ffb020', stroke: '#000000', strokeW: 6, y: .9 },
    promptRules: `- Video ini TERMINAL ASCII di layar CRT amber: sebuah mesin di Bulan 40 tahun mencatat "tanpa sinyal", lalu pesan dari Bumi masuk, kameranya tidak ada, maka ia menjawab dengan kata-kata, dan huruf jawabannya menjadi gambar Bumi terbit. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis diketik di panel LOG bawah.
- Gaya bahasa: singkat, datar tapi menyentuh, seperti catatan mesin atau log sistem. Topik apa pun dijadikan "pesan": menunggu lama, mencoba, gagal, lalu menjawab dengan cara sendiri dan terhubung kembali. Cocok untuk teknologi, data, komunikasi, kesetiaan.
- Tingkat atas JSON: "title" = judul 1–3 kata (diketik sebagai nama berkas di pembuka, mis. "PESAN TERAKHIR"), "outro" = penutup 2–6 kata (diketik di kartu akhir).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "ascii": {"shot":"boot|wait|noise|message|search|reply|fall|earth|fractal|smile"}
- Arti shot: boot = daftar cek sistem, jam berputar 40 tahun (sistem menyala, waktu lama berlalu); wait = kursor berkedip tanpa sinyal (menunggu, sunyi); noise = huruf acak membanjiri layar (gangguan, sinyal masuk);
  message = pesan masuk diketik manusia (pertanyaan, kontak); search = KAMERA TAK DITEMUKAN ×3 (gagal, kendala); reply = jawaban diketik besar (keputusan, tekad);
  fall = huruf berjatuhan menyusun gambar (transformasi, kata jadi nyata); earth = Bumi biru terbit (puncak, harapan); fractal = masuk ke satu huruf yang tersusun dari log bertahun-tahun (kesabaran, makna tersembunyi); smile = balasan :) dari Bumi (terhubung, dibalas).
- Urutan alami: boot → wait → noise → message → search → reply → fall → earth → fractal → smile. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'ascii-crt', scenes: [{ start: 0, end: 6, text: 'Huruf-huruf itu berubah menjadi Bumi.', bg: 'plain', actors: [], ascii: { shot: 'earth' } }] } as any, sampleT: 3,
  },
  'stick-explainer': {
    id: 'stick-explainer', name: 'Penjelasan Orang Lidi', tagline: 'Tokoh lidi bergandengan: rantai, cincin, grafik, bola dunia', ready: true, subtitles: false,
    desc: 'Gaya penjelasan dengan tokoh lidi di kertas polos: satu ketebalan garis, satu warna aksen merah, gerak pegas yang lentur (ancang-ancang, ayunan susulan). Orang-orang muncul dan saling menggenggam tangan membentuk rantai, rantai membawa surat, lalu menjadi cincin yang makin besar, grafik batang dari orang, dan akhirnya mengelilingi bola dunia. Jernih dan cerdas. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '500 {s}px Jost, sans-serif', size: 44, color: '#24242C', stroke: '#F3F0EA', strokeW: 8, y: .9 },
    promptRules: `- Video ini PENJELASAN ORANG LIDI di kertas polos: tokoh lidi bergandengan tangan membentuk rantai antara "kamu" dan "orang asing", rantai membawa pesan (sebagian putus), lingkaran orang yang makin besar, tiga rantai seperti grafik batang, lalu rantai mengelilingi bola dunia. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil di kiri bawah.
- Gaya bahasa: jelas, ingin tahu, seperti video penjelasan sains populer. Topik apa pun dijelaskan lewat hubungan, jaringan, langkah demi langkah, dan pertumbuhan berlipat. Cocok untuk penjelasan konsep, sosial, ekonomi, edukasi.
- Tingkat atas JSON: "title" = judul berupa pertanyaan atau pernyataan pendek 2–6 kata (huruf besar di pembuka & di bola dunia penutup), "outro" = penutup 2–6 kata (di bawah judul penutup).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "stickx": {"shot":"hook|lift|chains|breaks|rings|grow|dive|bars|globe"}
- Arti shot: hook = kamu dan orang asing di dua ujung, orang muncul dan berpegangan (menghubungkan, langkah demi langkah); lift = aliran merah berjalan, semua angkat tangan (terhubung, berhasil); chains = empat rantai mengoper surat (banyak jalur, estafet);
  breaks = tiga rantai putus, satu sampai (gagal sebagian, sedikit yang berhasil); rings = cincin orang di sekeliling kamu (lingkaran pertemanan, jaringan); grow = cincin makin besar terus (pertumbuhan berlipat, skala besar);
  dive = menyelam ke kepala merah (fokus, masuk lebih dalam); bars = tiga rantai makin pendek seperti grafik (perbandingan, makin efisien); globe = rantai mengelilingi bola dunia (seluruh dunia, menyatu).
- Urutan alami: hook → lift → chains → breaks → rings → grow → dive → bars → globe. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'stick-explainer', scenes: [{ start: 0, end: 6, text: 'Setiap orang terhubung lewat tangan yang lain.', bg: 'plain', actors: [], stickx: { shot: 'hook' } }] } as any, sampleT: 3,
  },
  'engraving': {
    id: 'engraving', name: 'Ukiran Tembaga', tagline: 'Lempeng sejarah alam: pahat, arsir, lensa pembesar, cat air', ready: true, subtitles: false,
    desc: 'Cetakan ukiran tembaga ala buku sejarah alam abad ke-19: pahat menggores tembaga, kertas cetak ditarik, gambar terbangun dari garis tepi, arsir dan arsir silang. Lensa pembesar mengangkat detail ke sudut pelat dengan nama dan catatan tulisan tangan, lalu cat air dioles tangan. Tenang, ilmiah dan indah. Diadaptasi dari Lemo-Opuscar (MIT).',
    subtitle: { font: '400 {s}px "Pinyon Script", cursive', size: 52, color: '#2b1e14', stroke: '#f4eddb', strokeW: 10, y: .9 },
    promptRules: `- Video ini UKIRAN TEMBAGA: satu lempeng sejarah alam (lebah madu ATAU kerang) yang terukir sendiri: pahat di tembaga, kertas cetak ditarik, arsir bertumpuk, lensa pembesar untuk tiga detail, cat air, lalu pelat selesai. Tidak memakai tokoh/latar kartun biasa (actors kosong, bg "plain"). Kalimat otomatis tampil sebagai secarik catatan tulisan tangan.
- Gaya bahasa: tenang, kagum, seperti pemandu museum atau buku ensiklopedia. Cocok untuk alam, hewan, serangga, laut, sains, kerajinan tangan, ketelitian, proses, sejarah ilmu.
- Tingkat atas JSON: "title" = nama pelat 1–4 kata (terukir huruf besar di atas pelat), "outro" = penutup 2–7 kata (terukir di bawah pelat dan di kartu akhir).
- Buat 1 adegan per kalimat (start/end = kalimatnya). Tiap adegan WAJIB punya objek "engrave": {"shot":"burin|proof|plate|d1|d2|d3|whole|colour|final"}. Adegan PERTAMA juga memberi "subject": "bee" (lebah: tentang kerja keras, kerja sama, alam, serangga, madu) atau "scallop" (kerang: tentang laut, pertumbuhan lambat, waktu, ketahanan).
- Arti shot: burin = pahat menggores tembaga dari dekat (awal, ketelitian, kerja tangan); proof = kertas ditarik, gambar terbangun lapis demi lapis (terbentuk, tersusun); plate = pelat utuh, judul terukir (pengenalan);
  d1/d2/d3 = lensa pembesar menunjukkan detail ke-1/2/3 (lebah: mata majemuk, kait sayap, keranjang serbuk sari; kerang: engsel, garis tumbuh, rusuk) — untuk fakta, cara kerja, bagian penting; whole = kembali ke pelat utuh + gambar ukuran asli (sebenarnya kecil, gambaran utuh); colour = cat air dioles (hidup, indah); final = pelat selesai (kesimpulan).
- Urutan alami: burin → proof → plate → d1 → d2 → d3 → whole → colour → final. Jangan pakai shot yang sama dua kali berturut-turut.`,
    sample: { orientation: 'horizontal', duration: 6, style: 'engraving', scenes: [{ start: 0, end: 6, text: 'Setiap mata lebah tersusun dari ribuan lensa kecil.', bg: 'plain', actors: [], engrave: { shot: 'd1', subject: 'bee' } }] } as any, sampleT: 3,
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
  stickman: `- SET INTERAKTIF: bila kalimat menyebut toko/minimarket/tempat bernama (mis. Indomaret, Alfamart, apotek, bank, kafe) isi "stage": {"kind":"store","text":"INDOMARET"} (tulisan papan nama). Bila tokoh pulang/masuk rumah: {"kind":"house","enterAt":<detik tokoh masuk>}. Tokoh akan berjalan ke pintu, pintu terbuka, tokoh masuk.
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
  { name: 'Kartun & Cerita', ids: ['flat', 'stickman', 'papercut', 'caveman'] },
  { name: 'Edukasi, Data & Peta', ids: ['whiteboard', 'editorial', 'dataviz', 'map', 'kinetic'] },
  { name: 'Seni & Suasana', ids: ['shadow-puppet', 'watercolor', 'ink-wash', 'gilded-illumination'] },
  { name: 'Retro & Game', ids: ['silent-film', 'pixel-rpg', 'ascii-crt'] },
];
/** gaya yang disembunyikan dari menu (gambarnya potongan film contoh, jarang cocok dengan naskah). Kodenya tetap ada; untuk memunculkan lagi: hapus dari sini, kembalikan ke STYLE_GROUPS, build dengan --define:__ALL_STYLES__=true */
export const HIDDEN_STYLES = new Set<string>(['neon', 'blueprint', 'ukiyoe', 'stained-glass', 'risograph', 'woodcut', 'rubber-hose', 'crayon-book', 'papercut-red', 'art-deco', 'cel-anime-80s', 'urban-sketch', 'scifi-toon', 'impasto', 'silhouette-rhythm', 'one-line', 'spy-titles', 'pictogram-motion', 'silkscreen-poster', 'scratch-film', 'stick-explainer', 'engraving']);
export const VISIBLE_STYLE_IDS = STYLE_IDS.filter(id => !HIDDEN_STYLES.has(id));
/** gaya yang sudah dirapikan & boleh dipakai; gaya lain di menu dikunci (ikon roda gigi "sedang diperbaiki") */
export const OPEN_STYLES = new Set<string>(['flat', 'stickman', 'caveman', 'papercut', 'map', 'shadow-puppet', 'kinetic', 'editorial', 'dataviz']);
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
  const cue = cues.find(c => t >= c.start && t < c.end); if (!cue) return;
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
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Poppins:wght@700;800&family=Patrick+Hand&family=Permanent+Marker&family=Fredoka:wght@700&family=Cinzel:wght@600;700&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&family=Cormorant+SC:wght@500;600&family=Shrikhand&family=Limelight&family=Gaegu:wght@400;700&family=Fraunces:ital,wght@0,600;0,700;0,800;1,500&family=Poiret+One&family=Josefin+Sans:wght@400;600;700&family=Italiana&family=Kanit:ital,wght@1,600;1,800;1,900&family=Barlow+Semi+Condensed:wght@500;600;700&family=Dela+Gothic+One&family=Reenie+Beanie&family=Baloo+2:wght@700;800&family=Titan+One&family=Bungee&family=VT323&family=Uncial+Antiqua&family=Anton&family=Big+Shoulders+Display:wght@800;900&family=Outfit:wght@500;600;700&family=League+Gothic&family=League+Spartan:wght@400;600;700;800&family=Sacramento&family=Jost:wght@400;500;600;800&family=Bricolage+Grotesque:wght@600;800&family=Anton&family=Bebas+Neue&family=Pacifico&family=Archivo+Black&family=Inter+Tight:wght@600;800;900&family=DM+Mono:wght@500&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Ma+Shan+Zheng&family=Caveat:wght@500;600&family=IBM+Plex+Mono&family=Barlow+Condensed:wght@700&family=Architects+Daughter&family=B612:wght@400;700&family=B612+Mono&family=Allura&family=Newsreader:wght@400;500&family=Old+Standard+TT:ital,wght@0,400;0,700;1,400&family=Playfair+Display+SC:wght@700;900&family=Playfair+Display:ital,wght@0,400;1,700&family=Shippori+Mincho+B1:wght@500;700&family=Yuji+Syuku&family=Bodoni+Moda:ital,wght@0,400..900;1,400..900&family=Pinyon+Script&display=swap';
let fontPromise: Promise<void> | null = null;
export function ensureFonts(): Promise<void> {
  if (fontPromise) return fontPromise;
  fontPromise = (async () => {
    try {
      if (typeof document === 'undefined') return;
      if (!document.querySelector(`link[href="${FONT_CSS}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONT_CSS; document.head.appendChild(l); await new Promise(r => { l.onload = r; l.onerror = r; setTimeout(r, 4000); }); }
      await Promise.race([Promise.all(['800 40px Poppins', '40px "Patrick Hand"', '40px "Permanent Marker"', '700 40px Fredoka', '700 40px Cinzel', '40px "Uncial Antiqua"', '40px "IM Fell English"', 'italic 40px "IM Fell English"', '40px Anton', '600 40px "Bodoni Moda"', 'italic 400 40px "Bodoni Moda"', '40px "Pinyon Script"', '800 40px Jost', '900 40px "Big Shoulders Display"', '600 40px Outfit', '900 40px "Inter Tight"', '500 40px "DM Mono"', '40px "League Gothic"', '600 40px "League Spartan"', '400 40px "League Spartan"', '40px Sacramento', '40px "Bebas Neue"', '40px Pacifico', '40px "Archivo Black"', '800 40px "Inter Tight"', '600 40px "Inter Tight"', '400 40px Newsreader', '600 40px Cinzel', '40px "IM Fell English"', 'italic 40px "IM Fell English"', '40px "IM Fell English SC"', '600 40px "Cormorant SC"', '40px Shrikhand', '40px Limelight', '700 40px Gaegu', '400 40px "Patrick Hand"', '600 40px Fraunces', '800 40px Fraunces', '700 40px Fraunces', 'italic 500 40px Fraunces', '40px "Poiret One"', '600 40px "Josefin Sans"', '400 40px "Josefin Sans"', '700 40px "Josefin Sans"', '40px Italiana', 'italic 900 40px Kanit', 'italic 800 40px Kanit', 'italic 600 40px Kanit', '600 40px "Barlow Semi Condensed"', '700 40px "Barlow Semi Condensed"', '40px "Dela Gothic One"', '40px "Reenie Beanie"', '500 40px Caveat', '800 40px "Baloo 2"', '700 40px "Baloo 2"', '40px "Titan One"', '40px Bungee', '40px VT323', '40px Anton', '500 40px Jost', '600 40px Jost', '800 40px "Bricolage Grotesque"', '600 40px "Cormorant Garamond"', '700 40px "Cormorant Garamond"', '400 40px "Ma Shan Zheng"', '500 40px "Shippori Mincho B1"', '700 40px "Shippori Mincho B1"', '400 40px "Yuji Syuku"', '400 40px "Old Standard TT"', 'italic 400 40px "Old Standard TT"', '900 40px "Playfair Display SC"', '700 40px "Playfair Display SC"', '500 40px "Cormorant Garamond"', 'italic 500 40px "Cormorant Garamond"', '600 40px Caveat', '400 40px "IBM Plex Mono"', '700 40px "Barlow Condensed"', '40px "Architects Daughter"', '700 40px B612', '400 40px B612', '40px "B612 Mono"', '40px Allura'].map(f => (document as any).fonts.load(f))), new Promise(r => setTimeout(r, 4000))]);
    } catch { /* pakai font cadangan */ }
  })();
  return fontPromise;
}
