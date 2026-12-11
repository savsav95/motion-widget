/**
 * Pustaka ikon Editorial: ±1.100 ikon dua warna Phosphor (MIT, data/LICENSE-phosphor.txt),
 * dimuat malas dari data/ed-icons.json (dibuat tools/edicons.js). Kamus Indonesia → ikon di bawah,
 * cadangan: tag bahasa Inggris dari Phosphor.
 */
import { assetUrl } from './assets';
import type { Ctx } from './core';

type Data = { icons: Record<string, [string, string]>; tags: Record<string, string> };
let DATA: Data | null = null; let loading: Promise<void> | null = null;
const P2D = new Map<string, [Path2D | null, Path2D]>();
export function loadEdIcons(): Promise<void> {
  if (DATA) return Promise.resolve();
  if (!loading) loading = fetch(assetUrl('data/ed-icons.json')).then(r => r.json()).then(d => { DATA = d; }).catch(() => { loading = null; });
  return loading ?? Promise.resolve();
}
export const edIconsReady = () => !!DATA;
export const hasEdIcon = (n?: string) => !!(n && DATA?.icons[n]);
export function edIconNames(): string[] { return DATA ? Object.keys(DATA.icons) : []; }

/** gambar ikon (kotak 256) di tengah (x,y) selebar size: latar transparan warna `back`, garis warna `front` */
export function drawEdIcon(ctx: Ctx, name: string, x: number, y: number, size: number, back: string, front: string, backAlpha = 1): boolean {
  const d = DATA?.icons[name]; if (!d || typeof Path2D === 'undefined') return false;
  let p = P2D.get(name); if (!p) { p = [d[0] ? new Path2D(d[0]) : null, new Path2D(d[1])]; P2D.set(name, p); }
  const s = size / 256; ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(s, s);
  if (p[0]) { ctx.globalAlpha *= backAlpha; ctx.fillStyle = back; ctx.fill(p[0]); ctx.globalAlpha /= backAlpha; }
  ctx.fillStyle = front; ctx.fill(p[1]); ctx.restore(); return true;
}

// ---------- kamus: ikon → kata Indonesia (kata dasar & bentuk umum) ----------
const DICT = `
piggy-bank: tabungan menabung nabung celengan simpanan hemat
wallet: dompet keuangan pengeluaran
money: uang duit rupiah biaya ongkos harga dana tunai modal
money-wavy: gaji upah honor pendapatan penghasilan
coins: koin receh recehan untung keuntungan laba
coin: koin sen
hand-coins: bayar membayar pembayaran sedekah sumbangan donasi zakat infak
hand-deposit: setor setoran deposit
credit-card: kartu kredit cicilan debit paylater
bank: bank perbankan
vault: brankas aset kekayaan
receipt: struk tagihan nota kuitansi
invoice: faktur invoice
calculator: hitung menghitung kalkulator anggaran budget
chart-line-up: naik meningkat tumbuh pertumbuhan melonjak kenaikan inflasi
chart-line-down: turun menurun merosot anjlok penurunan resesi
chart-line: tren grafik
chart-bar: data statistik survei angka
chart-pie: porsi persentase bagian proporsi
chart-donut: persen
trend-up: profit
scales: hukum keadilan adil seimbang timbangan pengadilan
gavel: hakim vonis putusan sidang undang
seal-percent: diskon promo potongan
tag: harga label
shopping-cart: belanja berbelanja keranjang membeli beli pembeli
shopping-bag: tas belanja mall
storefront: toko warung usaha umkm bisnis jualan berjualan penjual dagang pedagang
cash-register: kasir
basket: pasar sembako
package: paket kiriman barang produk
truck: truk logistik distribusi angkut
house: rumah tempat tinggal hunian keluarga pulang
house-line: properti kpr perumahan
building-office: kantor perusahaan korporat
buildings: kota gedung perkotaan urban
building-apartment: apartemen
city: metropolitan ibukota jakarta
factory: pabrik industri produksi manufaktur
warehouse: gudang stok
hospital: rumah sakit klinik puskesmas
church: gereja
mosque: masjid musala ramadan ramadhan lebaran idul
synagogue: sinagoga
castle-turret: kerajaan istana keraton benteng
bridge: jembatan
student: siswa murid pelajar mahasiswa
graduation-cap: lulus wisuda sarjana kuliah universitas kampus pendidikan
chalkboard-teacher: guru dosen mengajar pengajar
chalkboard: kelas pelajaran
book-open: buku membaca baca bacaan literasi
books: perpustakaan pustaka ilmu pengetahuan
exam: ujian tes nilai
certificate: sertifikat ijazah penghargaan
pencil: menulis tulis catat mencatat catatan
note-pencil: rencana perencanaan daftar
notebook: jurnal agenda
newspaper: berita koran media pers
megaphone: pengumuman kampanye promosi iklan
microphone: suara podcast wawancara bicara berbicara pidato
broadcast: siaran
television: tv televisi tayangan
video-camera: video rekam merekam film
film-slate: sinema bioskop
camera: foto kamera memotret
image: gambar
music-notes: musik lagu bernyanyi nyanyi
headphones: mendengar dengar mendengarkan
game-controller: game gim main bermain
device-mobile: hp ponsel handphone smartphone gawai aplikasi
laptop: laptop komputer kerja bekerja
desktop: monitor pc
keyboard: mengetik ketik
wifi-high: internet wifi online daring jaringan
globe: dunia global internasional
globe-hemisphere-east: asia indonesia
cpu: chip teknologi prosesor
robot: robot ai otomatis otomatisasi mesin
head-circuit: kecerdasan buatan algoritma
database: data server
cloud: awan cloud
lock: aman keamanan kunci privasi rahasia
lock-open: terbuka membuka
key: kunci solusi akses
shield-check: perlindungan lindung melindungi asuransi proteksi
shield: aman pertahanan
password: sandi
fingerprint: identitas biometrik
detective: penipuan penipu scam hacker peretas
warning: bahaya waspada peringatan risiko hati-hati
siren: darurat
prohibit: larangan dilarang jangan stop
x-circle: salah gagal
check-circle: benar berhasil sukses selesai beres
seal-check: terbukti terverifikasi
question: tanya pertanyaan bingung kenapa mengapa
lightbulb: ide gagasan inspirasi kreatif solusi tips
brain: otak pikiran berpikir mental psikologi ingatan
heart: cinta sayang hati kasih suka menikah nikah pernikahan pengantin romantis
heart-break: patah putus sedih kecewa
heartbeat: jantung detak
first-aid-kit: obat-obatan p3k pertolongan
pill: obat pil tablet vitamin suplemen
syringe: suntik vaksin imunisasi injeksi
stethoscope: dokter periksa pemeriksaan kesehatan medis
thermometer: demam suhu panas
virus: virus penyakit infeksi pandemi covid wabah
bandaids: luka cedera
tooth: gigi
eye: mata melihat lihat penglihatan
ear: telinga
drop: air minum tetes hujan cairan
bed: tidur istirahat kasur insomnia begadang
barbell: olahraga gym fitness latihan otot
person-simple-run: lari jogging
bicycle: sepeda bersepeda
sneaker: sepatu langkah
fork-knife: makan makanan restoran kuliner
bowl-food: nasi mangkuk
bowl-steam: sup bakso soto mie
coffee: kopi minuman kafe ngopi
cooking-pot: masak memasak dapur resep
hamburger: burger junk cepat saji
pizza: pizza
bread: roti sarapan
egg: telur
carrot: sayur sayuran gizi
orange: buah jeruk
grains: padi beras gandum panen
cookie: kue camilan gula manis
ice-cream: es krim
cake: ulang tahun
cigarette: rokok merokok perokok
wine: alkohol
leaf: daun hijau organik
tree: pohon hutan
tree-palm: pantai tropis kelapa
plant: tanaman tumbuhan bibit menanam
flower: bunga
potted-plant: tanaman hias
mountains: gunung pegunungan alam
waves: laut ombak samudra pantai
island: pulau kepulauan
sun: matahari panas siang cerah terik
moon: bulan malam
cloud-rain: hujan musim
lightning: listrik petir energi daya
fire: api kebakaran terbakar
flame: panas membara semangat
snowflake: salju dingin es
wind: angin
tornado: badai topan
hurricane: siklon
thermometer-hot: pemanasan iklim gerah
recycle: daur ulang sampah lingkungan
trash: buang membuang limbah
solar-panel: surya terbarukan
plug: colokan listrik
battery-low: lelah capek lemah habis
battery-full: penuh energik
gas-pump: bensin bbm bahan bakar pertamax solar
car: mobil kendaraan menyetir
motorcycle: motor sepeda motor ojek
bus: bus angkot transportasi umum
train: kereta krl mrt lrt
airplane: pesawat penerbangan terbang bandara
airplane-takeoff: berangkat keberangkatan
boat: kapal perahu pelabuhan nelayan
anchor: jangkar
rocket: roket peluncuran meluncur startup
rocket-launch: luncur
map-trifold: peta wilayah
map-pin: lokasi tempat alamat daerah
compass: arah kompas petunjuk
signpost: pilihan persimpangan jalan
road-horizon: perjalanan masa depan
suitcase: liburan wisata traveling koper
tent: kemah camping
flag: negara bendera tujuan target
target: sasaran fokus tujuan
trophy: juara menang kemenangan prestasi
medal: medali
crown: raja ratu terbaik nomor satu
star: bintang terkenal favorit unggulan
sparkle: baru keren istimewa
diamond: berlian mewah premium
gift: hadiah kado bonus
confetti: rayakan perayaan pesta selamat
calendar: tanggal jadwal hari bulan tahun
calendar-dots: kalender
clock: jam waktu menit detik
hourglass: lama menunggu sabar proses
timer: cepat durasi tenggat deadline
alarm: bangun pagi alarm
user: orang seseorang individu pribadi
users: orang-orang masyarakat warga publik tim komunitas
users-three: kelompok grup
users-four: penduduk populasi rakyat
baby: bayi anak balita gendong menggendong timang menimang si kecil
person: manusia
gender-female: perempuan wanita ibu
gender-male: laki-laki pria ayah
handshake: kerja sama kesepakatan kemitraan mitra deal sepakat
hands-clapping: tepuk apresiasi
hand-heart: peduli kepedulian amal bantuan
hands-praying: doa berdoa ibadah salat sholat
chat-circle-dots: obrolan chat percakapan pesan
chats: diskusi komunikasi
envelope: surat email
phone: telepon menelepon
share-network: berbagi bagikan viral sosial
thumbs-up: setuju bagus like
thumbs-down: tidak setuju buruk
smiley: senang bahagia gembira senyum tersenyum tertawa
smiley-sad: sedih murung
smiley-angry: marah kesal
smiley-nervous: cemas gugup takut khawatir stres
smiley-meh: bosan
smiley-x-eyes: pusing
skull: mati kematian maut racun
ghost: hantu misteri horor seram
eye-closed: tersembunyi
binoculars: mencari cari pencarian
magnifying-glass: selidiki penelitian riset analisis telusuri
microscope: ilmuwan sains laboratorium sel
flask: kimia eksperimen percobaan
test-tube: uji sampel
dna: gen genetik keturunan
atom: fisika nuklir
planet: luar angkasa planet tata surya
graph: hubungan
puzzle-piece: teka-teki potongan
gear: sistem pengaturan mekanisme cara kerja
wrench: perbaiki memperbaiki servis
hammer: bangun membangun pembangunan konstruksi
toolbox: alat
hard-hat: pekerja buruh proyek
briefcase: pekerjaan karier profesional pegawai karyawan
identification-badge: kartu identitas ktp
office-chair: kantoran
crane-tower: infrastruktur
bulldozer: gusur penggusuran
tractor: petani pertanian sawah ladang
cow: sapi ternak peternakan susu
fish: ikan perikanan
dog: anjing hewan peliharaan
cat: kucing
bird: burung
horse: kuda
bug: serangga hama
butterfly: kupu-kupu
paw-print: binatang hewan satwa
police-car: polisi kepolisian
siren: razia
sword: perang pertempuran tempur senjata
shield-star: militer tentara pasukan
bomb: bom ledakan meledak
lock-key: penjara tahanan ditangkap korupsi
scroll: sejarah naskah kuno prasasti
crown-cross: kekaisaran
bank: lembaga
newspaper-clipping: artikel kliping
article: tulisan
quotes: kata kutipan
translate: bahasa terjemahan
paint-brush: seni lukis melukis desain
palette: warna kreatif
music-note: nada
guitar: gitar band
dress: baju pakaian fashion busana
t-shirt: kaos
handbag: tas wanita
eyeglasses: kacamata
watch: jam tangan
umbrella: payung
key-return: kembali
door-open: masuk keluar pintu
stairs: tangga tahapan
steps: langkah bertahap
path: jalur rute alur
infinity: selamanya terus-menerus tak terbatas
repeat: ulang berulang kebiasaan rutin rutinitas konsisten
arrows-clockwise: perubahan berubah siklus
lightning-a: otomatis
power: kekuatan kuasa
magnet: menarik daya tarik
percent: persen bunga riba
equals: sama setara
scales: perbandingan
thumbs-up: rekomendasi
`;
const MAP = new Map<string, string>();
for (const line of DICT.trim().split('\n')) { const i = line.indexOf(':'); if (i < 0) continue; const icon = line.slice(0, i).trim(); for (const w of line.slice(i + 1).trim().split(/\s+/)) if (w && !MAP.has(w)) MAP.set(w, icon); }
// frasa dua kata ("rumah sakit", "kartu kredit") lebih dulu
const PHRASES = [...MAP.keys()].filter(k => k.includes(' '));
const STOP = new Set(['yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'untuk', 'dengan', 'akan', 'juga', 'ada', 'tidak', 'bisa', 'kita', 'kamu', 'anda', 'saya', 'karena', 'jadi', 'atau', 'pada', 'dalam', 'lebih', 'sudah', 'masih', 'agar', 'kalau', 'jika', 'bahwa', 'adalah', 'saat', 'tapi', 'sangat', 'banyak', 'hanya', 'semua', 'mereka', 'kami', 'dia', 'lagi', 'pun', 'cara', 'hal', 'sering', 'selalu', 'satu', 'dua', 'tiga']);
const WEAK = new Set(['orang', 'manusia', 'seseorang', 'naik', 'turun', 'mati', 'habis', 'buang', 'bangun', 'main', 'lihat', 'baru', 'cepat', 'lama', 'ulang', 'tulis', 'baca', 'bayar', 'beli', 'masuk', 'keluar', 'terbuka', 'membuka', 'tidur', 'makan', 'minum', 'lari', 'kerja', 'bekerja', 'menang', 'kalah', 'bicara', 'dengar', 'cari', 'mencari', 'meningkat', 'menurun', 'tumbuh', 'kunci', 'aman', 'menarik', 'kembali', 'hati', 'arah', 'jalan', 'waktu', 'hari', 'bulan', 'tahun', 'jam', 'sama', 'kuat', 'lemah', 'penuh', 'hitung', 'simpan', 'pilihan', 'tujuan', 'target', 'data', 'angka', 'proses', 'sistem', 'cara']);
/** bentuk dasar kasar: buang -nya/-kan/-an/-lah dan awalan me-/ber-/di-/ter-/pe- */
function roots(w: string): string[] {
  const out = [w]; let b = w.replace(/(nya|lah|kah|pun)$/, ''); out.push(b);
  b = b.replace(/(kan|an|i)$/, ''); out.push(b);
  for (const p of ['meng', 'meny', 'mem', 'men', 'me', 'ber', 'be', 'di', 'ter', 'peng', 'pem', 'pen', 'pe', 'ke', 'se']) if (b.startsWith(p) && b.length - p.length >= 3) { const r = b.slice(p.length); out.push(r); if (p === 'meny' || p === 'peny') out.push('s' + r); if (p === 'mem' || p === 'pem') out.push('p' + r); if (p === 'men' || p === 'pen') out.push('t' + r); if (p === 'meng' || p === 'peng') out.push('k' + r); }
  return out;
}
/** cari ikon yang paling cocok untuk teks (kalimat atau butir); `avoid` = ikon yang sudah dipakai */
export function findEdIcon(text: string, avoid?: Set<string>): string | undefined {
  const low = ' ' + text.toLowerCase().replace(/[^a-z0-9\- ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  const ok = (n?: string) => !!n && (!DATA || !!DATA.icons[n]) && !avoid?.has(n);
  for (const p of PHRASES) if (low.includes(' ' + p + ' ') && ok(MAP.get(p))) return MAP.get(p);
  const words = low.trim().split(' ').filter(w => w.length > 2 && !STOP.has(w));
  // kata benda dulu; kata kerja/sifat umum (naik, mati, habis…) hanya bila tidak ada yang lain
  for (const pass of [0, 1]) {
    for (const w of words) { if (WEAK.has(w) !== !!pass) continue; const n = MAP.get(w); if (ok(n)) return n; }
    for (const w of words) for (const r of roots(w).slice(1)) { if (WEAK.has(r) !== !!pass) continue; const n = MAP.get(r); if (ok(n)) return n; }
  }
  if (DATA) for (const w of words) { if (w.length < 4) continue; // cadangan: nama/tag Inggris
    if (ok(w) && DATA.icons[w]) return w;
    for (const [n, tg] of Object.entries(DATA.tags)) if ((' ' + tg + ' ').includes(' ' + w + ' ') && ok(n)) return n; }
  return undefined;
}
