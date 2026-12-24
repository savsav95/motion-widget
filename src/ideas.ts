/**
 * Tombol "🎲 Hasilkan ide": ide konten acak yang COCOK dengan gaya terpilih dan BERBEDA antar pengguna & antar video.
 * Cara menjamin beda: (1) kombinasi acak (crypto) dari kantong besar per gaya — ceruk × pemantik konkret × sudut pandang × penonton
 * (puluhan ribu kombinasi), (2) riwayat perangkat (localStorage `mw-ideas-v1`) → ceruk/pemantik yang baru dipakai dihindari dan
 * judul lama dikirim ke Gemini sebagai "jangan mirip", (3) Gemini menulis 3 judul dari 3 kombinasi berbeda. Tanpa Gemini → judul dirakit dari templat.
 */
import type { StyleId } from './styles';

type GenFn = (a: { system: string; user: string; model: string }) => Promise<string>;
export type IdeaPick = { title: string; note?: string };

// ---------------------------------------------------------------- acak & riwayat
function rnd(): number { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; } catch { return Math.random(); } }
const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
const LS = 'mw-ideas-v1';
type Hist = { titles: string[]; used: string[] };
function hist(): Hist { try { const h = JSON.parse(localStorage.getItem(LS) || '{}'); return { titles: Array.isArray(h.titles) ? h.titles : [], used: Array.isArray(h.used) ? h.used : [] }; } catch { return { titles: [], used: [] }; } }
function saveHist(h: Hist) { try { localStorage.setItem(LS, JSON.stringify({ titles: h.titles.slice(-60), used: h.used.slice(-120) })); } catch { /* */ } }
/** pilih yang belum dipakai baru-baru ini (bila semua terpakai → acak biasa) */
function fresh<T extends string>(a: readonly T[], used: Set<string>, tag: string): T {
  const ok = a.filter(x => !used.has(tag + ':' + x)); return pick(ok.length ? ok : a);
}

// ---------------------------------------------------------------- kantong ide
/** pemantik konkret khas Indonesia — memaksa ide menyentuh hal spesifik (bukan topik umum yang itu-itu saja) */
const SPARKS = ['kopi sachet', 'angkot', 'warung kelontong', 'gorengan', 'paylater', 'arisan', 'kos-kosan', 'ojek online', 'pasar malam', 'mudik', 'THR', 'grup WhatsApp keluarga', 'token listrik', 'galon air', 'motor kredit', 'nasi padang', 'sinetron', 'tukang parkir', 'minimarket 24 jam', 'kantin sekolah', 'seragam sekolah', 'les privat', 'tetangga julid', 'kondangan', 'amplop nikahan', 'cicilan rumah', 'BPJS', 'antre di bank', 'struk belanja', 'diskon tanggal kembar', 'kurir paket', 'COD', 'live jualan', 'konten viral', 'HP retak', 'charger hilang', 'jam karet', 'macet pagi', 'banjir musiman', 'kemarau panjang', 'sawah warisan', 'kebun pisang', 'kambing kurban', 'takjil', 'sahur', 'ronda malam', 'kerja bakti', 'pos kamling', 'sumur tua', 'rumah nenek', 'radio jadul', 'TV tabung', 'kaset pita', 'surat cinta', 'wartel', 'warnet', 'game online', 'tugas kelompok', 'skripsi', 'wisuda', 'magang', 'lamaran kerja', 'wawancara kerja', 'resign', 'atasan galak', 'rapat dadakan', 'lembur', 'gaji UMR', 'uang receh', 'celengan ayam', 'emas perhiasan', 'tanah kavling', 'kontrakan', 'dapur umum', 'warteg', 'bakso keliling', 'es teh manis', 'mie instan', 'sambal', 'tempe', 'jamu gendong', 'pijat refleksi', 'obat warung', 'begadang nonton bola', 'sepak bola tarkam', 'bulu tangkis', 'layangan', 'kelereng', 'petak umpet', 'pramuka', 'upacara bendera', 'perpustakaan desa', 'puskesmas', 'bidan desa', 'dukun beranak', 'pernikahan dini', 'anak pertama', 'anak bungsu', 'mertua', 'ipar', 'pacar LDR', 'mantan', 'kencan pertama', 'patah hati', 'sahabat lama', 'reuni', 'kucing liar', 'burung peliharaan', 'ikan cupang', 'tanaman hias', 'sepeda tua', 'bengkel pinggir jalan', 'tambal ban', 'SPBU', 'tol baru', 'kereta commuter', 'bus malam', 'kapal feri', 'pelabuhan kecil', 'pulau terpencil', 'gunung api', 'pantai selatan', 'hutan bakau', 'pabrik tahu', 'pabrik garmen', 'tambang timah', 'kebun teh', 'kebun sawit', 'nelayan', 'petani cabai', 'pedagang sayur', 'penjahit', 'tukang cukur', 'satpam kompleks', 'guru honorer', 'perawat jaga malam', 'sopir truk', 'pilot', 'pemadam kebakaran', 'pengamen', 'badut jalanan', 'pemulung', 'penjual koran', 'kuli bangunan', 'konten kreator', 'gamer', 'pebisnis online', 'UMKM keripik', 'franchise minuman', 'kedai kopi kekinian', 'thrifting', 'skincare', 'gym', 'lari pagi', 'puasa', 'gula', 'garam', 'air putih', 'tidur siang', 'layar HP', 'notifikasi', 'algoritma', 'AI', 'hoaks', 'penipuan SMS', 'pinjol', 'judi online', 'kartu kredit', 'tabungan haji', 'zakat', 'sedekah subuh', 'masjid kampung', 'gereja tua', 'klenteng', 'pura', 'candi', 'keris', 'batik', 'wayang', 'gamelan', 'pantun', 'bahasa daerah', 'logat', 'nama unik', 'plat nomor', 'KTP', 'akta lahir', 'sertifikat tanah', 'sidang tilang', 'RT/RW', 'kelurahan', 'pemilu', 'demo mahasiswa', 'krisis 1998', 'kerusuhan', 'gempa', 'tsunami', 'gerhana', 'hujan meteor', 'listrik padam', 'sinyal hilang', 'jalan rusak', 'jembatan gantung', 'lift macet', 'apartemen', 'rumah susun', 'gang sempit', 'komplek elite', 'desa wisata', 'kampung nelayan', 'pasar terapung', 'bandara kecil', 'stasiun tua', 'terminal bus', 'rest area', 'hotel melati', 'rumah sakit tua', 'sekolah dasar', 'asrama', 'pesantren', 'barak tentara'];

/** sudut pandang / cara masuk ke topik */
const ANGLES = ['sisi yang jarang orang tahu', 'kesalahan yang dianggap wajar', 'biaya tersembunyi', 'angka yang mengejutkan', 'dulu vs sekarang', 'apa jadinya jika semua orang melakukannya', 'kisah nyata orang biasa', 'dari sudut pandang bendanya', 'eksperimen 30 hari', 'mitos yang ternyata salah', 'rahasia di balik layar', 'urutan kejadian menit demi menit', 'pelajaran dari kegagalan', 'perbandingan dua orang', 'efek domino kecil ke besar', 'pertanyaan polos anak kecil', 'hal yang baru terasa setelah hilang', 'aturan tak tertulis', 'cara kerja yang tidak terlihat', 'satu keputusan yang mengubah segalanya', 'tanda-tanda yang sering diabaikan', 'kebiasaan orang sukses yang tak terduga', 'versi ekstremnya', 'alasan ilmiahnya'];
const AUD = ['mahasiswa', 'ibu rumah tangga', 'pekerja kantoran', 'driver ojol', 'pedagang kecil', 'pelajar SMA', 'perantau', 'freelancer', 'pasangan muda', 'orang tua baru', 'pensiunan', 'petani muda', 'anak kos', 'pemilik UMKM', 'karyawan pabrik', 'guru', 'gen Z', 'bapak-bapak kompleks'];

/** ceruk per gaya (topik yang memang cocok dengan mesinnya) */
const NICHE: Record<string, string[]> = {
  flat: ['keuangan pribadi', 'hubungan keluarga', 'dunia kerja', 'kebiasaan sehari-hari', 'parenting', 'kesehatan ringan', 'kisah perjuangan', 'belanja & gaya hidup', 'pendidikan', 'tetangga & lingkungan', 'teknologi sehari-hari', 'kuliner rumahan', 'pernikahan', 'karier pertama', 'usaha kecil', 'psikologi sederhana', 'kejahatan & penipuan', 'perjalanan mudik'],
  stickman: ['psikologi', 'produktivitas', 'fakta unik tubuh', 'kebiasaan buruk', 'komedi sehari-hari', 'konsep ekonomi sederhana', 'cara kerja otak', 'hubungan sosial', 'teori permainan', 'logika & bias', 'motivasi tanpa klise', 'eksperimen pikiran', 'sains dasar', 'filsafat sederhana'],
  papercut: ['dongeng nusantara', 'fabel hewan', 'kisah inspiratif anak', 'cerita sebelum tidur', 'legenda asal-usul tempat', 'kisah keluarga hangat', 'persahabatan', 'cerita moral', 'kisah guru desa', 'petualangan kecil'],
  caveman: ['penemuan zaman purba', 'asal-usul kebiasaan modern', 'evolusi manusia', 'kehidupan zaman batu', 'hewan purba', 'komedi purba vs modern', 'manusia purba Indonesia', 'awal mula benda sehari-hari'],
  'shadow-puppet': ['lakon Mahabharata', 'lakon Ramayana', 'kisah punakawan lucu', 'legenda Jawa', 'cerita kerajaan Nusantara', 'nasihat leluhur', 'perang tanding', 'kisah raksasa & ksatria', 'dongeng kancil versi wayang'],
  whiteboard: ['penjelasan konsep', 'tips belajar', 'keuangan dasar', 'cara kerja teknologi', 'sains sehari-hari', 'sejarah singkat', 'kesehatan', 'bisnis kecil', 'hukum sehari-hari', 'lingkungan'],
  editorial: ['fakta ekonomi', 'tren sosial', 'teknologi & AI', 'data kesehatan', 'pendidikan', 'gaya hidup urban', 'lingkungan & iklim', 'dunia kerja', 'media sosial', 'konsumsi & belanja'],
  dataviz: ['statistik keuangan rumah tangga', 'data pendidikan', 'data kesehatan', 'tren harga', 'kebiasaan digital', 'data kependudukan', 'data lingkungan', 'data transportasi', 'data pangan', 'data pekerjaan'],
  kinetic: ['motivasi tegas', 'kutipan pemikiran', 'disiplin', 'mindset uang', 'hubungan', 'pengingat diri', 'produktivitas', 'kegagalan', 'kebiasaan kecil', 'keberanian'],
  map: ['kerajaan Nusantara', 'jalur rempah', 'perang dunia', 'penjelajahan samudra', 'kolonialisme', 'migrasi manusia', 'wabah sejarah', 'perebutan wilayah', 'perdagangan kuno', 'kemerdekaan negara', 'bencana besar', 'jalur sutra', 'kota yang hilang', 'perbatasan aneh'],
  horror: ['gunung angker', 'pantai selatan', 'rumah tua warisan', 'rumah sakit lama', 'sekolah malam', 'jalan sepi tengah malam', 'kereta malam', 'desa terpencil', 'makam keramat', 'kos-kosan', 'hutan larangan', 'pabrik terbengkalai', 'kapal nelayan', 'bandara kecil', 'sungai keruh', 'pasar gaib'],
  health: ['jantung', 'paru-paru', 'ginjal', 'hati', 'otak', 'lambung', 'gula darah', 'tidur', 'kesehatan jiwa', 'imunitas', 'kulit', 'mata', 'gigi', 'kehamilan', 'tulang & sendi', 'pencernaan', 'hormon', 'olahraga'],
  cine3d: ['kisah pegawai kantoran', 'kisah pedagang pasar', 'kisah anak kos', 'perjalanan mudik', 'kisah di rumah sakit', 'kisah sekolah', 'kisah keluarga di rumah', 'kisah di bank', 'kisah kafe kecil', 'kisah desa', 'kisah pantai', 'kisah stasiun', 'kisah di mall', 'kisah restoran'],
  planet: ['planet tata surya', 'lubang hitam', 'galaksi', 'bulan-bulan planet', 'astronaut', 'misi luar angkasa', 'Matahari', 'asteroid & komet', 'planet asing (eksoplanet)', 'kehidupan di luar Bumi', 'ukuran alam semesta', 'Bumi dari luar angkasa', 'gerhana & langit malam'],
};
/** pemantik khusus gaya yang tidak cocok dengan SPARKS umum */
const SPARK_OF: Record<string, string[]> = {
  horror: ['pendaki yang tersesat', 'sopir truk malam', 'perawat jaga', 'penjaga sekolah', 'mahasiswa KKN', 'nelayan tua', 'penghuni kos baru', 'tukang ojek', 'satpam pabrik', 'pengantin baru', 'anak yang pulang kampung', 'penjaga makam', 'pemandu wisata', 'pemilik warung tengah malam', 'pilot pesawat kecil', 'masinis'],
  map: ['abad ke-7', 'abad ke-13', 'abad ke-15', 'tahun 1600-an', 'tahun 1800-an', 'Perang Dunia I', 'Perang Dunia II', 'tahun 1945', 'Perang Dingin', 'abad ke-21', 'zaman es', 'era Romawi', 'era Mongol', 'era VOC'],
  planet: ['jika manusia tinggal di sana', 'ukuran sebenarnya', 'suhu ekstrem', 'satu hari di sana', 'misi yang gagal', 'penemuan terbaru', 'jarak yang tak terbayangkan', 'cuaca paling aneh', 'apa jadinya jika Bumi', 'benda paling tua', 'suara di luar angkasa', 'astronot Indonesia'],
  health: SPARKS.filter(s => /(kopi|gorengan|mie|gula|garam|air putih|tidur|begadang|layar HP|puasa|sambal|jamu|gym|lari|obat|es teh|nasi|skincare|rokok)/.test(s)).concat(['rokok', 'vape', 'duduk seharian', 'stres kerja', 'makan larut malam', 'minuman energi']),
  'shadow-puppet': ['Arjuna', 'Bima', 'Gatotkaca', 'Hanoman', 'Semar', 'Petruk', 'Gareng', 'Bagong', 'Rahwana', 'Kresna', 'Srikandi', 'Kumbakarna', 'Anoman obong', 'Dewi Sinta'],
};
const STYLE_ANGLE: Record<string, string[]> = {
  horror: ['kejadian yang tak bisa dijelaskan', 'suara di tengah malam', 'larangan yang dilanggar', 'tamu yang tidak seharusnya ada', 'pesan dari orang yang sudah tiada', 'jalan pulang yang terus berulang', 'foto yang berubah', 'janji yang tidak ditepati'],
  map: ['bagaimana wilayahnya meluas', 'rute perjalanan', 'kenapa runtuh', 'perang yang mengubah peta', 'jalur dagang rahasia', 'perbatasan yang berubah', 'kota yang dulu paling penting'],
  'shadow-puppet': ['pertarungan', 'nasihat bijak', 'kisah lucu goro-goro', 'pengkhianatan', 'kesetiaan', 'kesombongan yang dihukum'],
  papercut: ['pesan moral', 'petualangan', 'persahabatan', 'kejujuran', 'keberanian kecil'],
};

// ---------------------------------------------------------------- rakit kombinasi
type Combo = { niche: string; spark: string; angle: string; aud: string };
function combos(style: string, n: number, used: Set<string>): Combo[] {
  const niches = NICHE[style] ?? NICHE.flat, sparks = SPARK_OF[style] ?? SPARKS, angles = STYLE_ANGLE[style] ?? ANGLES;
  const out: Combo[] = []; const taken = new Set<string>();
  for (let i = 0; i < n; i++) {
    let c: Combo; let k = 0;
    do { c = { niche: fresh(niches, used, 'n'), spark: fresh(sparks, used, 's'), angle: fresh(angles, used, 'a'), aud: pick(AUD) }; k++; } while ((taken.has(c.niche) || taken.has(c.spark)) && k < 20);
    taken.add(c.niche); taken.add(c.spark); out.push(c);
  }
  return out;
}
const STYLE_HINT: Record<string, string> = {
  flat: 'video kartun flat tentang kehidupan sehari-hari orang Indonesia (ada tokoh, tempat, kegiatan)',
  stickman: 'video stickman penjelasan/psikologi ringan dengan poin-poin tegas',
  papercut: 'dongeng/kisah hangat bergaya boneka kertas',
  caveman: 'kisah manusia purba / asal-usul sesuatu dari zaman batu',
  'shadow-puppet': 'lakon wayang kulit (tokoh pewayangan, kerajaan, punakawan)',
  whiteboard: 'video papan tulis penjelasan langkah demi langkah',
  editorial: 'video explainer editorial berisi fakta & angka',
  dataviz: 'cerita data dengan angka nyata yang bisa digambar jadi grafik',
  kinetic: 'video tipografi kata-kata kuat yang mudah dikutip',
  map: 'video peta sejarah (tempat, tahun, rute, wilayah meluas)',
  horror: 'cerita horor Indonesia pengantar tidur dengan tokoh, tempat, dan waktu jelas',
  health: 'video kesehatan yang memperlihatkan organ tubuh & kebiasaan',
  cine3d: 'kisah sinematik 3D tentang tokoh di tempat nyata (rumah, kantor, pasar, stasiun…)',
  planet: 'video luar angkasa 3D (planet, bintang, galaksi, misi antariksa)',
};

// ---------------------------------------------------------------- tanpa Gemini: rakit dari templat
const TPL: Record<string, ((c: Combo) => string)[]> = {
  horror: [c => `Malam Itu di ${cap(c.niche)}: ${cap(c.angle)}`, c => `Kisah ${cap(c.spark)} dan ${cap(c.angle)}`],
  map: [c => `${cap(c.niche)} ${c.spark}: ${cap(c.angle)}`],
  planet: [c => `${cap(c.niche)}: ${cap(c.spark)}`],
  health: [c => `Apa yang Terjadi pada ${cap(c.niche)} Saat Kamu Terlalu Sering ${cap(c.spark)}?`],
};
const GEN_TPL = [(c: Combo) => `${cap(c.spark)}: ${cap(c.angle)}`, (c: Combo) => `Kenapa ${cap(c.spark)} Penting untuk ${cap(c.aud)}?`, (c: Combo) => `${cap(c.niche)} — ${cap(c.angle)} Lewat ${cap(c.spark)}`];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- utama
export async function suggestIdeas(o: { style: StyleId; generate?: GenFn; apiKey?: string; model?: string; n?: number }): Promise<IdeaPick[]> {
  const n = o.n ?? 3; const h = hist(); const used = new Set(h.used);
  const cs = combos(o.style, n, used);
  let out: IdeaPick[] = [];
  if (o.generate || o.apiKey) {
    try {
      const system = `Kamu penulis ide konten video pendek Indonesia yang sangat kreatif dan tidak klise. Gaya video: ${STYLE_HINT[o.style] ?? STYLE_HINT.flat}.
Untuk SETIAP kombinasi yang diberikan, buat SATU ide video yang spesifik dan mengejutkan (bukan topik umum yang sering dibuat orang). Judul 5–12 kata, bahasa Indonesia sehari-hari, memancing rasa penasaran, tanpa tanda pagar dan emoji. Ide harus bisa digambarkan dengan gaya video di atas. Fakta harus benar; jangan mengarang angka.
Balas JSON saja: {"ideas":[{"title":"...","note":"1 kalimat isi singkat"}]}`;
      const user = `Kombinasi (satu ide per kombinasi, jangan dicampur):
${cs.map((c, i) => `${i + 1}. ceruk: ${c.niche}; pemantik: ${c.spark}; sudut pandang: ${c.angle}; untuk penonton: ${c.aud}`).join('\n')}
${h.titles.length ? `\nJANGAN mirip dengan judul yang pernah dibuat pengguna ini:\n${h.titles.slice(-25).map(t => '- ' + t).join('\n')}` : ''}
Kode unik permintaan: ${Math.floor(rnd() * 1e9).toString(36)}`;
      const raw = await callText(o, system, user);
      const j = JSON.parse((raw.match(/\{[\s\S]*\}/) ?? ['{}'])[0]);
      out = (Array.isArray(j.ideas) ? j.ideas : []).filter((x: any) => x && typeof x.title === 'string' && x.title.trim().length > 6)
        .map((x: any) => ({ title: x.title.trim().replace(/^["'#\d.\s]+|["']$/g, ''), note: typeof x.note === 'string' ? x.note.trim() : undefined }))
        .filter((x: IdeaPick) => !h.titles.some(t => t.toLowerCase() === x.title.toLowerCase())).slice(0, n);
    } catch { /* jatuh ke templat */ }
  }
  if (!out.length) out = cs.map(c => ({ title: pick(TPL[o.style] ?? GEN_TPL)(c) }));
  saveHist({ titles: [...h.titles, ...out.map(x => x.title)], used: [...h.used, ...cs.flatMap(c => ['n:' + c.niche, 's:' + c.spark, 'a:' + c.angle])] });
  return out;
}
async function callText(o: { generate?: GenFn; apiKey?: string; model?: string }, system: string, user: string): Promise<string> {
  const model = o.model ?? 'gemini-flash-latest';
  if (o.generate) return o.generate({ system, user, model });
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': o.apiKey ?? '' },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { temperature: 1.15, responseMimeType: 'application/json' } }),
  });
  if (!res.ok) throw new Error('Gemini ' + res.status);
  const j = await res.json(); return j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') ?? '';
}
