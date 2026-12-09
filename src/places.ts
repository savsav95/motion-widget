/**
 * Kamus tempat untuk gaya Peta: nama (bahasa Indonesia & Inggris) → [bujur, lintang, lebar pandangan (derajat)].
 * Dipakai agar kamera peta otomatis terbang & zoom ke lokasi yang disebut di naskah, tanpa bergantung pada koordinat dari AI.
 * Nama bertanda '!' tidak dicari otomatis di naskah karena juga kata umum (mis. "malang", "medan", "padang", "lima"),
 * tetapi tetap bisa dipakai lewat "focus".
 */
import { COUNTRY_ALIAS, getCountries, findCountry, U, PROV_NAMES, PROV_NOSCAN, provincePath, ERA_NAMES, kabKey, kabInfo, KAB_SCAN, findEra } from './map';
type P = [number, number, number];
const RAW: Record<string, P> = {
  // ---------- Indonesia: kota ----------
  // ---------- tempat penting di dalam kota (zoom sangat dekat → denah kota) ----------
  'hotel yamato': [112.739, -7.2608, .3], 'hotel oranje': [112.739, -7.2608, .3], 'hotel majapahit': [112.739, -7.2608, .3], 'jembatan merah': [112.7376, -7.2365, .3], 'tugu pahlawan': [112.7378, -7.2459, .3], 'tanjung perak': [112.7299, -7.2005, .35],
  'monas': [106.8272, -6.1754, .3], 'monumen nasional': [106.8272, -6.1754, .3], 'kota tua': [106.8133, -6.1352, .3], 'tanjung priok': [106.8805, -6.104, .35], 'istana merdeka': [106.8243, -6.1701, .3], 'pegangsaan timur': [106.8445, -6.2032, .3], 'tugu proklamasi': [106.8445, -6.2032, .3], 'lapangan ikada': [106.8272, -6.1754, .3], 'senayan': [106.8022, -6.2186, .3],
  'gedung sate': [107.6186, -6.9025, .3], 'gedung merdeka': [107.61, -6.921, .3], 'alun-alun bandung': [107.6073, -6.9218, .3],
  'keraton yogyakarta': [110.3644, -7.8053, .25], 'kraton yogyakarta': [110.3644, -7.8053, .25], 'malioboro': [110.3654, -7.7926, .25], 'tugu jogja': [110.3671, -7.7829, .25], 'benteng vredeburg': [110.3663, -7.8003, .25],
  'lawang sewu': [110.4106, -6.9839, .3], 'tugu muda': [110.4093, -6.9842, .3], 'fort rotterdam': [119.4054, -5.134, .3], 'benteng rotterdam': [119.4054, -5.134, .3], 'pantai losari': [119.4078, -5.1435, .3],
  'masjid raya baiturrahman': [95.3176, 5.5536, .3], 'masjid baiturrahman': [95.3176, 5.5536, .3], 'istana maimun': [98.6837, 3.5752, .3], 'keraton surakarta': [110.8277, -7.5778, .25], 'rengasdengklok': [107.2967, -6.1594, .4],
  'reichstag': [13.3761, 52.5186, .3], 'gerbang brandenburg': [13.3777, 52.5163, .3], 'brandenburg gate': [13.3777, 52.5163, .3], 'tembok berlin': [13.39, 52.51, .4], 'hagia sophia': [28.98, 41.0086, .3], 'kubah genbaku': [132.4536, 34.3955, .3],
  'jakarta': [106.85, -6.2, 8], 'batavia': [106.81, -6.13, 8], 'sunda kelapa': [106.81, -6.12, 6], 'jayakarta': [106.81, -6.13, 8],
  'bandung': [107.61, -6.91, 8], 'bogor': [106.8, -6.6, 8], 'pakuan': [106.8, -6.6, 8], 'banten': [106.15, -6.03, 8], 'cirebon': [108.55, -6.71, 8],
  'semarang': [110.42, -6.97, 8], 'yogyakarta': [110.37, -7.8, 8], 'jogja': [110.37, -7.8, 8], 'surakarta': [110.82, -7.57, 8], '!solo': [110.82, -7.57, 8],
  'magelang': [110.22, -7.48, 8], 'borobudur': [110.2, -7.61, 6], 'prambanan': [110.49, -7.75, 6], 'demak': [110.64, -6.89, 8], '!kudus': [110.84, -6.8, 8], 'jepara': [110.67, -6.59, 8],
  'surabaya': [112.75, -7.25, 8], '!malang': [112.63, -7.98, 8], 'trowulan': [112.38, -7.56, 7], 'mojokerto': [112.43, -7.47, 8], 'kediri': [112.01, -7.82, 8],
  'singhasari': [112.66, -7.89, 7], 'singosari': [112.66, -7.89, 7], 'blitar': [112.17, -8.1, 8], 'tuban': [112.05, -6.9, 8], 'gresik': [112.65, -7.16, 8], 'madura': [113.4, -7.05, 10],
  'majapahit': [112.38, -7.56, 9], 'mataram kuno': [110.4, -7.7, 9], 'sriwijaya': [104.75, -2.98, 14], 'kutai': [116.85, -0.4, 10], 'tarumanegara': [107.0, -6.25, 9], 'pajajaran': [106.8, -6.6, 9],
  'medan': [98.67, 3.6, 8], '!medan kota': [98.67, 3.6, 8], 'banda aceh': [95.32, 5.55, 8], 'aceh': [96.0, 4.4, 10], '!padang': [100.35, -0.95, 8], 'pekanbaru': [101.45, 0.51, 8],
  'jambi': [103.6, -1.6, 8], 'palembang': [104.75, -2.98, 8], 'bengkulu': [102.26, -3.8, 8], 'lampung': [105.26, -5.43, 9], 'bangka': [106.1, -2.1, 9], 'belitung': [107.9, -2.85, 8], 'siak': [102.05, 0.8, 8],
  'pontianak': [109.33, -0.03, 8], 'banjarmasin': [114.59, -3.32, 8], 'balikpapan': [116.83, -1.24, 8], 'samarinda': [117.15, -0.5, 8], 'ikn': [116.7, -0.97, 8], 'ibu kota nusantara': [116.7, -0.97, 8],
  'makassar': [119.42, -5.14, 8], 'gowa': [119.45, -5.2, 8], '!bone': [120.33, -4.54, 8], 'manado': [124.84, 1.47, 8], 'palu': [119.87, -0.9, 8], 'kendari': [122.51, -3.97, 8], 'buton': [122.6, -5.3, 8],
  'ambon': [128.18, -3.7, 8], 'ternate': [127.38, 0.79, 7], 'tidore': [127.4, 0.68, 7], 'banda neira': [129.9, -4.52, 6], 'kepulauan banda': [129.9, -4.52, 7],
  'jayapura': [140.72, -2.53, 8], 'sorong': [131.25, -0.88, 8], 'merauke': [140.4, -8.5, 8], 'raja ampat': [130.5, -0.5, 8],
  'denpasar': [115.22, -8.65, 7], 'kupang': [123.6, -10.17, 8], '!mataram': [116.12, -8.58, 7], 'labuan bajo': [119.89, -8.49, 7], 'pulau komodo': [119.49, -8.55, 7],
  // ---------- Indonesia: pulau & wilayah ----------
  'jawa': [110.0, -7.3, 18], 'pulau jawa': [110.0, -7.3, 18], 'sumatra': [101.5, -0.5, 26], 'sumatera': [101.5, -0.5, 26], 'kalimantan': [114.5, 0.5, 22], 'borneo': [114.5, 0.5, 22],
  'sulawesi': [121.0, -2.0, 18], 'papua': [138.0, -4.5, 22], 'irian': [138.0, -4.5, 22], 'maluku': [128.5, -3.0, 16], 'bali': [115.1, -8.4, 7], 'lombok': [116.3, -8.6, 7],
  'nusa tenggara': [120.0, -8.8, 18], 'flores': [121.0, -8.6, 10], 'sumba': [119.9, -9.7, 8], 'timor': [125.0, -9.4, 10], 'nusantara': [118.0, -2.5, 50], 'kepulauan riau': [104.5, 1.0, 10],
  'selat malaka': [100.5, 3.0, 16], 'selat sunda': [105.8, -6.0, 8], 'laut jawa': [111.0, -5.0, 18], 'krakatau': [105.42, -6.1, 6], 'gunung krakatau': [105.42, -6.1, 6], 'tambora': [118.0, -8.25, 7],
  'danau toba': [98.85, 2.6, 7], 'toba': [98.85, 2.6, 7], 'bromo': [112.95, -7.94, 6], 'merapi': [110.44, -7.54, 6], 'rinjani': [116.46, -8.41, 6],
  // ---------- Asia ----------
  'malaka': [102.25, 2.2, 8], 'melaka': [102.25, 2.2, 8], 'kuala lumpur': [101.69, 3.14, 8], 'johor': [103.76, 1.49, 8], 'singapura': [103.82, 1.35, 7], 'singapore': [103.82, 1.35, 7],
  'brunei': [114.9, 4.9, 8], 'manila': [120.98, 14.6, 10], 'bangkok': [100.5, 13.75, 10], 'ayutthaya': [100.57, 14.35, 9], 'angkor': [103.87, 13.41, 9], 'angkor wat': [103.87, 13.41, 8],
  'hanoi': [105.85, 21.03, 10], 'saigon': [106.7, 10.78, 10], 'ho chi minh': [106.7, 10.78, 10], 'yangon': [96.16, 16.84, 10], 'asia tenggara': [112.0, 5.0, 50],
  'beijing': [116.4, 39.9, 12], 'peking': [116.4, 39.9, 12], 'shanghai': [121.47, 31.23, 12], 'nanjing': [118.8, 32.06, 12], 'guangzhou': [113.26, 23.13, 12], 'kanton': [113.26, 23.13, 12],
  'hong kong': [114.17, 22.32, 10], 'tembok besar china': [116.57, 40.43, 14], 'tembok china': [116.57, 40.43, 14], 'xian': [108.94, 34.34, 12], 'taipei': [121.56, 25.03, 10],
  'tokyo': [139.69, 35.69, 12], 'kyoto': [135.77, 35.01, 10], 'hiroshima': [132.46, 34.39, 10], 'nagasaki': [129.87, 32.75, 10], 'seoul': [126.98, 37.57, 10], 'pyongyang': [125.75, 39.03, 10],
  'delhi': [77.21, 28.61, 14], 'new delhi': [77.21, 28.61, 14], 'mumbai': [72.88, 19.08, 14], 'kolkata': [88.36, 22.57, 14], 'agra': [78.01, 27.18, 12], 'taj mahal': [78.04, 27.17, 10],
  'calicut': [75.78, 11.25, 12], 'kalikut': [75.78, 11.25, 12], '!goa': [73.9, 15.4, 12], 'kolombo': [79.86, 6.93, 12], 'colombo': [79.86, 6.93, 12], 'dhaka': [90.41, 23.81, 12],
  'karachi': [67.0, 24.86, 14], 'kabul': [69.17, 34.53, 14], 'teheran': [51.39, 35.69, 14], 'tehran': [51.39, 35.69, 14], 'baghdad': [44.37, 33.31, 14], 'babilonia': [44.42, 32.54, 12], 'babylon': [44.42, 32.54, 12],
  'damaskus': [36.29, 33.51, 12], 'yerusalem': [35.21, 31.77, 10], 'jerusalem': [35.21, 31.77, 10], 'mekkah': [39.83, 21.42, 12], 'makkah': [39.83, 21.42, 12], 'madinah': [39.61, 24.47, 12],
  'riyadh': [46.68, 24.71, 14], 'dubai': [55.27, 25.2, 12], 'istanbul': [28.98, 41.01, 12], 'konstantinopel': [28.98, 41.01, 12], 'ankara': [32.86, 39.93, 12], 'timur tengah': [45.0, 28.0, 40],
  'himalaya': [84.0, 28.5, 30], 'everest': [86.92, 27.99, 10], 'gunung everest': [86.92, 27.99, 10], 'siberia': [100.0, 62.0, 70], 'jalur sutra': [75.0, 38.0, 80],
  // ---------- Afrika ----------
  'kairo': [31.24, 30.04, 12], 'cairo': [31.24, 30.04, 12], 'giza': [31.13, 29.98, 10], 'piramida giza': [31.13, 29.98, 9], 'aleksandria': [29.92, 31.2, 12], 'alexandria': [29.92, 31.2, 12],
  'luxor': [32.64, 25.69, 12], 'sungai nil': [31.5, 22.0, 40], 'nil': [31.5, 22.0, 40], 'tunis': [10.18, 36.81, 12], 'kartago': [10.32, 36.85, 12], 'casablanca': [-7.59, 33.57, 14],
  'sahara': [12.0, 23.0, 55], 'gurun sahara': [12.0, 23.0, 55], 'lagos': [3.38, 6.52, 14], 'nairobi': [36.82, -1.29, 14], 'zanzibar': [39.2, -6.17, 12], 'mogadishu': [45.32, 2.05, 14],
  'tanjung harapan': [18.47, -34.36, 14], 'cape town': [18.42, -33.92, 14], 'madagaskar': [46.9, -19.0, 22],
  // ---------- Eropa ----------
  'athena': [23.73, 37.98, 10], 'sparta': [22.43, 37.07, 10], 'roma': [12.5, 41.9, 10], 'rome': [12.5, 41.9, 10], 'venesia': [12.33, 45.44, 10], 'venice': [12.33, 45.44, 10], 'milan': [9.19, 45.46, 10],
  'paris': [2.35, 48.86, 10], 'london': [-0.13, 51.51, 10], 'lisbon': [-9.14, 38.72, 10], 'lisabon': [-9.14, 38.72, 10], 'madrid': [-3.7, 40.42, 10], 'sevilla': [-5.98, 37.39, 10],
  'amsterdam': [4.9, 52.37, 10], 'berlin': [13.4, 52.52, 10], 'wina': [16.37, 48.21, 10], 'vienna': [16.37, 48.21, 10], 'praha': [14.42, 50.08, 10], 'warsawa': [21.01, 52.23, 10],
  'moskow': [37.62, 55.76, 12], 'moscow': [37.62, 55.76, 12], 'st petersburg': [30.32, 59.93, 12], 'kyiv': [30.52, 50.45, 12], 'kiev': [30.52, 50.45, 12], 'stockholm': [18.07, 59.33, 12],
  'oslo': [10.75, 59.91, 12], 'kopenhagen': [12.57, 55.68, 10], 'brussel': [4.35, 50.85, 10], 'waterloo': [4.4, 50.68, 8], 'normandia': [-0.5, 49.3, 10], 'stalingrad': [44.5, 48.7, 12],
  'laut tengah': [18.0, 36.0, 40], 'mediterania': [18.0, 36.0, 40], 'selat gibraltar': [-5.6, 35.95, 10], 'islandia': [-18.5, 64.9, 16],
  // ---------- Amerika & Oseania ----------
  'new york': [-74.0, 40.71, 12], 'washington': [-77.04, 38.91, 12], 'los angeles': [-118.24, 34.05, 12], 'san francisco': [-122.42, 37.77, 12], 'chicago': [-87.63, 41.88, 12],
  'hawaii': [-157.5, 20.8, 14], 'honolulu': [-157.86, 21.31, 12], 'pearl harbor': [-157.95, 21.36, 10], 'alaska': [-152.0, 64.0, 40], 'segitiga bermuda': [-70.0, 26.0, 20], 'bermuda': [-64.75, 32.3, 14],
  'mexico city': [-99.13, 19.43, 14], 'havana': [-82.37, 23.11, 12], 'terusan panama': [-79.68, 9.08, 10], 'panama': [-79.68, 9.08, 12], '!lima': [-77.04, -12.05, 14], 'cusco': [-71.97, -13.53, 12],
  'machu picchu': [-72.55, -13.16, 10], 'rio de janeiro': [-43.17, -22.91, 14], 'buenos aires': [-58.38, -34.6, 14], 'santiago': [-70.67, -33.45, 14], 'amazon': [-62.0, -4.0, 35], 'sungai amazon': [-62.0, -4.0, 35],
  'sydney': [151.21, -33.87, 14], 'canberra': [149.13, -35.28, 14], 'melbourne': [144.96, -37.81, 14], 'perth': [115.86, -31.95, 14], 'darwin': [130.84, -12.46, 14], 'auckland': [174.76, -36.85, 14],
  'pulau paskah': [-109.35, -27.12, 10], 'greenland': [-42.0, 72.0, 45],
  // ---------- samudra, laut, benua ----------
  'samudra hindia': [80.0, -20.0, 70], 'samudera hindia': [80.0, -20.0, 70], 'samudra pasifik': [-160.0, 5.0, 110], 'samudera pasifik': [-160.0, 5.0, 110],
  'samudra atlantik': [-35.0, 20.0, 80], 'samudera atlantik': [-35.0, 20.0, 80], 'laut china selatan': [114.0, 12.0, 26], 'laut cina selatan': [114.0, 12.0, 26], 'laut merah': [38.5, 20.0, 22],
  'terusan suez': [32.35, 30.6, 10], 'kutub utara': [0.0, 82.0, 80],
  'asia': [95.0, 35.0, 110], 'eropa': [15.0, 52.0, 55], 'afrika': [20.0, 2.0, 80], 'amerika utara': [-100.0, 45.0, 90], 'amerika selatan': [-60.0, -18.0, 70], 'benua australia': [134.0, -25.0, 50],
};

export interface Place { name: string; center: [number, number]; span: number; }
const TABLE = new Map<string, Place>(); const SCAN: string[] = [];
for (const [k, v] of Object.entries(RAW)) { const noScan = k.startsWith('!'); const name = noScan ? k.slice(1) : k; TABLE.set(name, { name, center: [v[0], v[1]], span: v[2] }); if (!noScan) SCAN.push(name); }
SCAN.sort((a, b) => b.length - a.length);

const norm = (s: string) => [...s.toLowerCase().normalize('NFD')].filter(ch => { const c = ch.charCodeAt(0); return c < 0x300 || c > 0x36f; }).join('').replace(/[^a-z0-9]+/g, ' ').trim();
export function findPlace(name?: string): Place | undefined { if (!name) return; return TABLE.get(norm(name)); }

/** cari nama tempat di kalimat (beserta posisi relatif 0–1 di kalimat), urut kemunculan */
export function scanPlaces(text: string, extra: string[] = []): { name: string; pos: number }[] {
  const n = ' ' + norm(text) + ' '; const used: [number, number][] = []; const out: { name: string; pos: number }[] = [];
  for (const name of [...SCAN, ...extra].sort((a, b) => b.length - a.length)) {
    let i = n.indexOf(' ' + name + ' ');
    while (i >= 0) {
      const a = i + 1, b = a + name.length;
      if (!used.some(([x, y]) => a < y && b > x)) { used.push([a, b]); out.push({ name, pos: a / Math.max(1, n.length) }); }
      i = n.indexOf(' ' + name + ' ', i + 1);
    }
  }
  return out.sort((p, q) => p.pos - q.pos);
}

// ---------- negara: nama Indonesia/Inggris di naskah → sorot perbatasan + zoom ke daratan utamanya ----------
const NO_SCAN_COUNTRY = new Set(['chile', 'chad', 'georgia', 'jordan', 'niger', 'guinea', 'congo', 'turkey', 'oman', 'mali', 'togo', 'peru', 'cuba', 'kuba', 'swiss', 'korea', 'us', 'prc', 'uk']);
let countryScan: string[] | null = null;
function countryNames(): string[] {
  if (countryScan) return countryScan;
  const set = new Set<string>([...Object.keys(COUNTRY_ALIAS), ...ERA_NAMES]);
  for (const c of getCountries()) { const n = norm(c.name); if (n.length >= 4 && !/\./.test(c.name)) set.add(n); }
  return countryScan = [...set].filter(n => !NO_SCAN_COUNTRY.has(n) && !TABLE.has(n));
}

/** negara kepulauan / berwilayah terpisah: pandangan khusus */
const COUNTRY_VIEW: Record<string, P> = { 'Indonesia': [118, -2.5, 48], 'Malaysia': [109, 3.5, 22], 'Philippines': [122, 12, 20], 'Japan': [137, 37, 22], 'United States of America': [-98, 39, 60],
  'Russia': [95, 62, 120], 'New Zealand': [172, -41, 22], 'Papua New Guinea': [147, -6.5, 18], 'Chile': [-71, -35, 40], 'Norway': [14, 64, 30], 'Canada': [-96, 58, 70] };
export interface Resolved { name: string; center: [number, number]; span: number; country?: string; /** provinsi / pulau Indonesia (disorot bentuknya) */ prov?: string; area: boolean; }
/** nama → titik & lebar pandangan. aspect = lebar/tinggi layar */
export function resolvePlace(name: string, aspect: number): Resolved | undefined {
  // kabupaten/kota: disebut jelas ("Kabupaten Bantul", "Kota Bandung") atau nama yang bukan kota di kamus
  const kk = kabKey(name);
  if (kk && (/^(kabupaten|kab\.?|kota|kotamadya|kab:)\s?/i.test(name.trim()) || (!findPlace(name) && !PROV_NAMES.includes(norm(name))))) {
    const [lo, la, sp] = kabInfo(kk); return { name: norm(name), center: [lo, la], span: Math.min(14, Math.max(2.6, sp * 1.7 * Math.max(1, aspect < 1 ? 1 / aspect * .7 : 1))), prov: 'kab:' + kk, area: true };
  }
  const pr = PROV_NAMES.includes(norm(name)) ? provincePath(norm(name)) : undefined;
  if (pr) { const b = pr.bbox; const w = (b[2] - b[0]) / U, h = (b[3] - b[1]) / U; const pt = findPlace(name);
    return { name: norm(name), center: pt && pt.span >= 10 ? pt.center : [(b[0] + b[2]) / 2 / U - 180, 90 - (b[1] + b[3]) / 2 / U], span: Math.min(50, Math.max(4.5, Math.max(w, h * aspect) * 1.45)), prov: norm(name), area: true }; }
  const p = findPlace(name);
  if (p) return { name: p.name, center: p.center, span: p.span, area: p.span >= 25 };
  const n = norm(name); if (n.length < 3) return;
  const c = findCountry(COUNTRY_ALIAS[n] || ERA_NAMES.includes(n) ? n : name); if (!c) return;
  const er = c.name[0] === '@' ? findEra(c.name) : undefined;
  if (er && er.members.length) { // negara zaman: pandangan = gabungan pandangan negara anggotanya
    const vs = er.members.map(mb => resolvePlace(mb, aspect)).filter((v): v is Resolved => !!v); if (vs.length) {
      const x0 = Math.min(...vs.map(v => v.center[0] - v.span / 3)), x1 = Math.max(...vs.map(v => v.center[0] + v.span / 3)), y0 = Math.min(...vs.map(v => v.center[1] - v.span / 3 / aspect)), y1 = Math.max(...vs.map(v => v.center[1] + v.span / 3 / aspect));
      return { name: n, center: [(x0 + x1) / 2, (y0 + y1) / 2], span: Math.min(150, Math.max(8, Math.max(x1 - x0, (y1 - y0) * aspect) * 1.1)), country: c.name, area: true }; } }
  const ov = COUNTRY_VIEW[c.name]; if (ov) return { name: n, center: [ov[0], ov[1]], span: ov[2], country: c.name, area: true };
  const b = c.core ?? c.bbox; const w = (b[2] - b[0]) / U, h = (b[3] - b[1]) / U;
  return { name: n, center: [(b[0] + b[2]) / 2 / U - 180, 90 - (b[1] + b[3]) / 2 / U], span: Math.min(120, Math.max(6, Math.max(w, h * aspect) * 1.5)), country: c.name, area: true };
}
/** cari tempat & negara di kalimat */
export function scanAll(text: string) { try { return scanPlaces(text, [...countryNames(), ...PROV_NAMES.filter(n => !TABLE.has(n) && !PROV_NOSCAN.has(n)), ...KAB_SCAN]); } catch { return scanPlaces(text); } }

/** titik kota (untuk lampu kota di sisi malam) */
export function cityPoints(): [number, number][] { return [...TABLE.values()].filter(p => p.span <= 14).map(p => p.center); }
