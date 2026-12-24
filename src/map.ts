/**
 * Peta Sejarah: data negara (Natural Earth 110m via world-atlas, domain publik),
 * proyeksi ekuirektangular, gaya perkamen kuno, dan alat gambar peta.
 */
import { feature, merge } from 'topojson-client';
/** data dasar peta (negara 110m, provinsi, indeks kab/kota) dimuat malas lewat `loadMapBase` (gaya Peta saja) */
export let world: any = { type: 'Topology', objects: { countries: { type: 'GeometryCollection', geometries: [] } }, arcs: [] };
let provData: any = { type: 'Topology', objects: { p: { type: 'GeometryCollection', geometries: [] } }, arcs: [] };
let mapBaseP: Promise<void> | null = null; let mapBaseOk = false;
export const mapBaseReady = () => mapBaseOk;
export function loadMapBase(): Promise<void> {
  return mapBaseP ??= Promise.all([import('world-atlas/countries-110m.json'), import('./map-prov.json'), import('./kab-index.json')]).then(([w, p, k]) => {
    world = (w as any).default ?? w; provData = (p as any).default ?? p; setKab(((k as any).default ?? k) as any);
    countries = null; provs = null; det = null; pathCache.clear(); mapBaseOk = true;
  }, e => { mapBaseP = null; throw e; });
}
import { assetUrl } from './assets';
import { Ctx } from './core';

export const U = 20; // satuan dunia per derajat
export const proj = (lon: number, lat: number): [number, number] => [(lon + 180) * U, (90 - lat) * U];

export interface MapSpec {
  /** titik tengah pandangan [bujur, lintang] (kosong = ikut pandangan sebelumnya / diisi otomatis dari "focus") */ center?: [number, number];
  /** nama tempat yang disebut di adegan ini; koordinat dicari otomatis */ focus?: string[];
  /** kamera berpindah lagi di tengah adegan (diisi otomatis saat tempat berikutnya disebut) */ keys?: { t: number; center: [number, number]; span: number }[];
  /** waktu kamera mulai terbang ke "center" (default awal adegan) */ flyAt?: number;
  /** lebar pandangan dalam derajat bujur (kecil = dekat). Default 40 */ span?: number;
  /** teks tahun di pita atas, mis. "1293" */ year?: string;
  /** tahun akhir: angka tahun berputar dari year ke yearTo selama adegan */ yearTo?: string;
  highlights?: { country?: string; /** provinsi / pulau Indonesia, mis. "Jawa Tengah", "Sumatera" */ prov?: string; region?: [number, number][]; color?: string; at?: number; /** wilayah meluas dari titik benih */ grow?: boolean; seed?: [number, number]; /** dicaplok/dikuasai: warna penguasa menjalar dari arah `from` mulai waktu `takeAt` */ by?: string; from?: [number, number]; takeAt?: number }[];
  /** pandangan tenang: lebar, tanpa zoom per nama, kamera mundur pelan (kalimat tanya / penutup) */ calm?: boolean;
  /** garis depan perang yang bergerak dari "from" ke "to" */ front?: { from: [number, number][]; to: [number, number][]; at?: number; dur?: number; color?: string };
  /** arus perpindahan: titik-titik mengalir dari satu tempat ke banyak tujuan */ flows?: { from: [number, number]; to: [number, number][]; kind?: 'people' | 'trade' | 'spread'; color?: string; at?: number }[];
  /** peta warna data: negara/provinsi diwarnai menurut angka */ choro?: { items: { name: string; value: number; text?: string }[]; unit?: string; title?: string; at?: number; bars?: boolean };
  /** sorot fokus: wilayah lain digelapkan (default otomatis) */ spot?: boolean;
  /** cuaca di atas peta */ weather?: 'rain' | 'snow' | 'drought' | 'haze';
  /** malam: bayangan malam bergerak + lampu kota */ night?: boolean;
  routes?: { path: [number, number][]; color?: string; icon?: string; at?: number; dur?: number;
    /** rombongan kecil berjajar di sepanjang rute (pesawat: satu ikon) */ convoy?: 'soldier' | 'ship' | 'tank' | 'horse' | 'plane';
    /** gaya garis; 'attack' = panah serangan tebal */ style?: 'dash' | 'solid' | 'dots' | 'double' | 'attack';
    /** hitungan perjalanan di ujung rute, mis. 40 + "Hari" → "Hari ke-1 … 40" */ days?: number; dayUnit?: string; /** false = tanpa tag jarak */ km?: boolean }[];
  markers?: { at: [number, number]; icon: string; label?: string; t?: number; size?: number }[];
  labels?: { at: [number, number]; text: string; t?: number; big?: boolean }[];
  /** kejadian di peta: perang, ledakan, tsunami, gempa, badai, kebakaran, radar, gunung meletus */
  events?: { kind: 'battle' | 'explosion' | 'tsunami' | 'quake' | 'storm' | 'fire' | 'radar' | 'volcano' | 'siege'; at: [number, number]; t?: number }[];
  /** peta sebelum-sesudah: batas tahun a bergeser (garis menyapu kiri→kanan) menjadi batas tahun b */ swipe?: { a: number; b: number; at?: number; dur?: number; era?: string };
  /** keterangan warna pihak (adegan perang), mis. [{text:"Jerman",color:"red"}] */ legend?: { text: string; color: string }[];
  /** kartu angka (maks. 2), mis. {"value":"150.000","label":"Pasukan"} */ info?: { value: string; label: string }[];
  /** layar dibagi dua: bandingkan dua negara (+ angka masing-masing) */ compare?: { a: string; b: string; stats?: (string | undefined)[] };
}

export interface Country { name: string; path: Path2D; bbox: [number, number, number, number]; /** kotak daratan utama (poligon terbesar) */ core?: [number, number, number, number]; }
function toCountries(fc: any): Country[] {
  const out: Country[] = [];
  for (const f of fc.features) {
    if (!f.geometry || f.properties.name === 'Antarctica') continue;
    const polys: number[][][][] = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const p = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; let best = -1; let core: [number, number, number, number] = [0, 0, 0, 0];
    for (const poly of polys) {
      const r0 = poly[0]; let a = 0, bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      r0.forEach(([lo, la], i) => { const [lo2, la2] = r0[(i + 1) % r0.length]; a += lo * la2 - lo2 * la; const [x, y] = proj(lo, la); bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); });
      if (Math.abs(a) > best && bx1 - bx0 < 180 * U) { best = Math.abs(a); core = [bx0, by0, bx1, by1]; }
    }
    for (const poly of polys) for (const ring of poly) {
      let prevLon = 1e9;
      ring.forEach(([lon, lat], i) => {
        const [x, y] = proj(lon, lat);
        if (i === 0 || Math.abs(lon - prevLon) > 180) p.moveTo(x, y); else p.lineTo(x, y);
        prevLon = lon; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      });
      p.closePath();
    }
    out.push({ name: f.properties.name, path: p, bbox: [x0, y0, x1, y1], core: best > 0 ? core : [x0, y0, x1, y1] });
  }
  return out;
}
let countries: Country[] | null = null;
export function getCountries(): Country[] {
  return countries ??= toCountries(feature(world as any, (world as any).objects.countries));
}
// ---------- data rinci untuk zoom dekat: negara 50m + provinsi Indonesia 10m ----------
let det: Country[] | null = null, provs: Country[] | null = null;
let w50: any = null, w50p: Promise<void> | null = null;
/** muat data negara 50m (sekali; gagal → tetap memakai 110m) */
export function loadMapDetail(): Promise<void> {
  return w50p ??= fetch(assetUrl('data/map-world50.json')).then(r => r.ok ? r.json() : null).then(j => { if (j?.objects?.c) { w50 = j; det = null; pathCache.clear(); } }).catch(() => { /* lewati */ });
}
/** negara rinci 50m; sebelum termuat = data 110m */
export function getDetail(): Country[] { if (!w50) { loadMapDetail(); return getCountries(); } return det ??= toCountries(feature(w50, w50.objects.c)); }
export function getProvinces(): Country[] { return provs ??= toCountries(feature(provData as any, (provData as any).objects.p)); }
// ---------- batas negara sesuai zaman: gabungan negara modern (topojson merge) ----------
export interface EraDef { key: string; name: string; members: string[]; from: number; to: number; /** negara modern yang "menjadi" negara ini pada zamannya (Rusia → Uni Soviet) */ core?: string[]; alias: string[]; /** dari negara bagian Jerman (data provinsi) */ de?: 'east' | 'west'; /** dari provinsi Indonesia */ pv?: string[]; }
const DDR_STATES = ['Berlin', 'Brandenburg', 'Mecklenburg-Vorpommern', 'Sachsen', 'Sachsen-Anhalt', 'Thüringen'];
export const ERAS: EraDef[] = [
  { key: 'ussr', name: 'Uni Soviet', from: 1922, to: 1991, core: ['Russia'], alias: ['uni soviet', 'soviet union', 'ussr', 'urss', 'soviet'], members: ['Russia', 'Ukraine', 'Belarus', 'Moldova', 'Lithuania', 'Latvia', 'Estonia', 'Georgia', 'Armenia', 'Azerbaijan', 'Kazakhstan', 'Uzbekistan', 'Turkmenistan', 'Kyrgyzstan', 'Tajikistan'] },
  { key: 'yugo', name: 'Yugoslavia', from: 1918, to: 1992, core: ['Serbia'], alias: ['yugoslavia', 'yugoslavia raya'], members: ['Slovenia', 'Croatia', 'Bosnia and Herz.', 'Serbia', 'Montenegro', 'Kosovo', 'Macedonia', 'North Macedonia'] },
  { key: 'cs', name: 'Cekoslowakia', from: 1918, to: 1992, core: ['Czechia', 'Slovakia'], alias: ['cekoslowakia', 'czechoslovakia', 'chekoslowakia'], members: ['Czechia', 'Slovakia'] },
  { key: 'ah', name: 'Austria-Hungaria', from: 1867, to: 1918, core: ['Austria', 'Hungary'], alias: ['austria-hungaria', 'austria hungaria', 'austria-hungary', 'austro-hungaria', 'kekaisaran austria-hungaria'], members: ['Austria', 'Hungary', 'Czechia', 'Slovakia', 'Slovenia', 'Croatia', 'Bosnia and Herz.'] },
  { key: 'ott', name: 'Kesultanan Utsmani', from: 1517, to: 1922, core: ['Turkey'], alias: ['kesultanan utsmani', 'turki utsmani', 'kekaisaran utsmani', 'kekaisaran ottoman', 'ottoman', 'utsmaniyah'], members: ['Turkey', 'Syria', 'Iraq', 'Lebanon', 'Israel', 'Palestine', 'Jordan'] },
  { key: 'bi', name: 'Hindia Britania', from: 1858, to: 1946, core: ['India', 'Pakistan', 'Bangladesh'], alias: ['hindia britania', 'british india', 'india britania', 'british raj'], members: ['India', 'Pakistan', 'Bangladesh'] },
  { key: 'pk', name: 'Pakistan', from: 1947, to: 1971, core: ['Pakistan', 'Bangladesh'], alias: [], members: ['Pakistan', 'Bangladesh'] },
  { key: 'sd', name: 'Sudan', from: 1956, to: 2011, core: ['S. Sudan'], alias: [], members: ['Sudan', 'S. Sudan'] },
  { key: 'et', name: 'Etiopia', from: 1952, to: 1992, core: ['Eritrea'], alias: [], members: ['Ethiopia', 'Eritrea'] },
  { key: 'kr', name: 'Korea', from: 0, to: 1945, core: ['North Korea', 'South Korea'], alias: ['korea bersatu', 'semenanjung korea'], members: ['North Korea', 'South Korea'] },
  { key: 'tt', name: 'Indonesia', from: 1976, to: 1999, core: ['Indonesia'], alias: [], members: ['Indonesia', 'Timor-Leste'] },
  { key: 'idng', name: 'Indonesia', from: 1949, to: 1962, core: ['Indonesia'], alias: [], members: [], pv: ['*', '-Papua', '-Papua Barat'] },
  { key: 'ng', name: 'Nugini Belanda', from: 1949, to: 1962, alias: ['nugini belanda', 'netherlands new guinea', 'papua belanda', 'dutch new guinea'], members: [], pv: ['Papua', 'Papua Barat'] },
  { key: 'ddr', name: 'Jerman Timur', from: 1949, to: 1990, alias: ['jerman timur', 'east germany', 'republik demokratik jerman', 'ddr', 'gdr'], members: [], de: 'east' },
  { key: 'brd', name: 'Jerman Barat', from: 1949, to: 1990, alias: ['jerman barat', 'west germany', 'republik federal jerman', 'brd', 'frg'], members: [], de: 'west' },
];
/** sebutan lama yang menunjuk satu negara modern (label tetap nama lama) */
const ERA_POINT: Record<string, string> = { 'pakistan timur': 'Bangladesh', 'pakistan barat': 'Pakistan', 'timor portugis': 'Timor-Leste', 'timor timur': 'Timor-Leste', 'rhodesia': 'Zimbabwe', 'zaire': 'Dem. Rep. Congo', 'dahomey': 'Benin', 'abyssinia': 'Ethiopia', 'abesinia': 'Ethiopia', 'ceylon': 'Sri Lanka', 'sailan': 'Sri Lanka', 'siam': 'Thailand', 'burma': 'Myanmar', 'persia': 'Iran', 'formosa': 'Taiwan', 'kampuchea': 'Cambodia', 'hindia belanda': 'Indonesia', 'malaya': 'Malaysia', 'tanganyika': 'Tanzania', 'gold coast': 'Ghana', 'pantai emas': 'Ghana' };
export const ERA_NAMES = [...ERAS.flatMap(e => e.alias), ...Object.keys(ERA_POINT)];
const eraCache = new Map<string, Country>();
function eraCountry(e: EraDef, detailed: boolean): Country | undefined {
  const hi = detailed && !!w50; const k = e.key + (hi ? ':d' : ''); if (eraCache.has(k)) return eraCache.get(k);
  let geo: any;
  if (e.pv) { const pd: any = provData; const all = e.pv[0] === '*'; geo = merge(pd, pd.objects.p.geometries.filter((g: any) => all ? !e.pv!.includes('-' + g.properties.name) : e.pv!.includes(g.properties.name))); }
  else if (e.de) { const pd: any = provData; const gs = pd.objects.g?.geometries ?? []; geo = merge(pd, gs.filter((g: any) => DDR_STATES.includes(g.properties.name) === (e.de === 'east'))); }
  else { const topo: any = hi ? w50 : world; const obj = hi ? topo.objects.c : topo.objects.countries; const gs = obj.geometries.filter((g: any) => e.members.includes(g.properties.name)); if (!gs.length) return; geo = merge(topo, gs); }
  const c = toCountries({ features: [{ type: 'Feature', properties: { name: '@' + e.key }, geometry: geo }] })[0]; if (c) eraCache.set(k, c); return c;
}
/** "@kunci" (hasil eraFor) atau sebutan zaman ("uni soviet") */
const eraByName = (n: string) => { n = n.toLowerCase().trim(); return n[0] === '@' ? ERAS.find(e => '@' + e.key === n) : ERAS.find(e => e.alias.includes(n)); };
/** negara zaman (gabungan) menurut nama, mis. "Uni Soviet", "Jerman Timur" */
export function findEra(name: string): EraDef | undefined { return eraByName(name); }
/** negara modern pada tahun tertentu → nama negara zamannya (Rusia 1960 → Uni Soviet) */
export function eraFor(country: string, year?: number): string | undefined {
  if (!year || !isFinite(year)) return; const e = ERAS.find(x => x.core?.includes(country) && year >= x.from && year <= x.to); return e ? '@' + e.key : undefined;
}
/** gabungan yang berlaku pada tahun itu (untuk batas di peta dasar) */
export function activeEras(year?: number): EraDef[] { return year && isFinite(year) ? ERAS.filter(e => year >= e.from && year <= e.to) : []; }
/** zoom dekat (lebar pandangan < DETAIL_SPAN derajat) memakai data rinci */
export const DETAIL_SPAN = 55;
const pathCache = new Map<string, Path2D>();
/** jalur negara; rinci = 50m (Indonesia = gabungan provinsi 10m) */
export function countryPath(name: string, detailed: boolean): Path2D | undefined {
  const er = eraByName(name); if (er) return eraCountry(er, detailed)?.path;
  if (!detailed) return getCountries().find(c => c.name === name)?.path;
  const k = 'd:' + name; if (pathCache.has(k)) return pathCache.get(k);
  let p: Path2D | undefined;
  if (name === 'Indonesia') { p = new Path2D(); for (const c of getProvinces()) p.addPath(c.path); }
  else p = getDetail().find(c => c.name === name)?.path ?? getCountries().find(c => c.name === name)?.path;
  if (p) pathCache.set(k, p); return p;
}
/** nama provinsi (Indonesia) & sebutan populer → nama Natural Earth; pulau besar = beberapa provinsi */
const PROV_GROUP: Record<string, string[]> = {
  'aceh': ['Aceh'], 'nanggroe aceh darussalam': ['Aceh'], 'sumatera utara': ['Sumatera Utara'], 'sumatra utara': ['Sumatera Utara'], 'sumut': ['Sumatera Utara'],
  'sumatera barat': ['Sumatera Barat'], 'sumatra barat': ['Sumatera Barat'], 'sumbar': ['Sumatera Barat'], 'riau': ['Riau'], 'kepulauan riau': ['Kepulauan Riau'], 'kepri': ['Kepulauan Riau'],
  'jambi': ['Jambi'], 'sumatera selatan': ['Sumatera Selatan'], 'sumatra selatan': ['Sumatera Selatan'], 'sumsel': ['Sumatera Selatan'], 'bengkulu': ['Bengkulu'], 'lampung': ['Lampung'],
  'bangka belitung': ['Bangka-Belitung'], 'kepulauan bangka belitung': ['Bangka-Belitung'], 'babel': ['Bangka-Belitung'],
  'banten': ['Banten'], 'dki jakarta': ['Jakarta Raya'], 'jakarta raya': ['Jakarta Raya'], 'jawa barat': ['Jawa Barat'], 'jabar': ['Jawa Barat'], 'jawa tengah': ['Jawa Tengah'], 'jateng': ['Jawa Tengah'],
  'di yogyakarta': ['Yogyakarta'], 'diy': ['Yogyakarta'], 'daerah istimewa yogyakarta': ['Yogyakarta'], 'jawa timur': ['Jawa Timur'], 'jatim': ['Jawa Timur'],
  'bali': ['Bali'], 'nusa tenggara barat': ['Nusa Tenggara Barat'], 'ntb': ['Nusa Tenggara Barat'], 'nusa tenggara timur': ['Nusa Tenggara Timur'], 'ntt': ['Nusa Tenggara Timur'],
  'kalimantan barat': ['Kalimantan Barat'], 'kalbar': ['Kalimantan Barat'], 'kalimantan tengah': ['Kalimantan Tengah'], 'kalteng': ['Kalimantan Tengah'], 'kalimantan selatan': ['Kalimantan Selatan'], 'kalsel': ['Kalimantan Selatan'],
  'kalimantan timur': ['Kalimantan Timur'], 'kaltim': ['Kalimantan Timur'], 'kalimantan utara': ['Kalimantan Timur'], 'kaltara': ['Kalimantan Timur'],
  'sulawesi utara': ['Sulawesi Utara'], 'sulut': ['Sulawesi Utara'], 'gorontalo': ['Gorontalo'], 'sulawesi tengah': ['Sulawesi Tengah'], 'sulteng': ['Sulawesi Tengah'], 'sulawesi barat': ['Sulawesi Barat'], 'sulbar': ['Sulawesi Barat'],
  'sulawesi selatan': ['Sulawesi Selatan'], 'sulsel': ['Sulawesi Selatan'], 'sulawesi tenggara': ['Sulawesi Tenggara'], 'sultra': ['Sulawesi Tenggara'],
  // nama bahasa Inggris (dari Gemini)
  'central java': ['Jawa Tengah'], 'west java': ['Jawa Barat'], 'east java': ['Jawa Timur'], 'special region of yogyakarta': ['Yogyakarta'], 'jakarta special capital region': ['Jakarta Raya'],
  'north sumatra': ['Sumatera Utara'], 'west sumatra': ['Sumatera Barat'], 'south sumatra': ['Sumatera Selatan'], 'riau islands': ['Kepulauan Riau'], 'bangka belitung islands': ['Bangka-Belitung'],
  'west nusa tenggara': ['Nusa Tenggara Barat'], 'east nusa tenggara': ['Nusa Tenggara Timur'], 'west kalimantan': ['Kalimantan Barat'], 'central kalimantan': ['Kalimantan Tengah'], 'south kalimantan': ['Kalimantan Selatan'], 'east kalimantan': ['Kalimantan Timur'], 'north kalimantan': ['Kalimantan Timur'],
  'north sulawesi': ['Sulawesi Utara'], 'central sulawesi': ['Sulawesi Tengah'], 'west sulawesi': ['Sulawesi Barat'], 'south sulawesi': ['Sulawesi Selatan'], 'southeast sulawesi': ['Sulawesi Tenggara'], 'north maluku': ['Maluku Utara'], 'west papua': ['Papua Barat'],
  'java': ['Banten', 'Jakarta Raya', 'Jawa Barat', 'Jawa Tengah', 'Yogyakarta', 'Jawa Timur'], 'celebes': ['Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara'], 'moluccas': ['Maluku', 'Maluku Utara'], 'borneo': ['Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur'],
  'maluku utara': ['Maluku Utara'], 'malut': ['Maluku Utara'], 'papua barat': ['Papua Barat'], 'papua barat daya': ['Papua Barat'], 'papua tengah': ['Papua'], 'papua pegunungan': ['Papua'], 'papua selatan': ['Papua'],
  // pulau / kepulauan besar (bagian Indonesia)
  'jawa': ['Banten', 'Jakarta Raya', 'Jawa Barat', 'Jawa Tengah', 'Yogyakarta', 'Jawa Timur'], 'pulau jawa': ['Banten', 'Jakarta Raya', 'Jawa Barat', 'Jawa Tengah', 'Yogyakarta', 'Jawa Timur'],
  'sumatera': ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Jambi', 'Sumatera Selatan', 'Bengkulu', 'Lampung'], 'sumatra': ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Jambi', 'Sumatera Selatan', 'Bengkulu', 'Lampung'],
  'kalimantan': ['Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur'], 'sulawesi': ['Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara'],
  'maluku': ['Maluku', 'Maluku Utara'], 'papua': ['Papua', 'Papua Barat'], 'irian': ['Papua', 'Papua Barat'], 'irian jaya': ['Papua', 'Papua Barat'], 'irian barat': ['Papua', 'Papua Barat'], 'nusa tenggara': ['Nusa Tenggara Barat', 'Nusa Tenggara Timur'],
};
export const PROV_NAMES = Object.keys(PROV_GROUP);
/** kunci kanonik kelompok provinsi (untuk membuang sebutan ganda: "Yogyakarta" = "DI Yogyakarta") */
export const provKey = (n: string) => (PROV_GROUP[n.toLowerCase()] ?? [n.toLowerCase()]).join('+');
const PROV_EN_LABEL: Record<string, string> = { java: 'Jawa', celebes: 'Sulawesi', moluccas: 'Maluku', borneo: 'Kalimantan' };
/** label Indonesia untuk nama provinsi berbahasa Inggris ("Central Java" → "Jawa Tengah") */
export function provLabel(n: string): string | undefined { n = n.toLowerCase(); if (PROV_EN_LABEL[n]) return PROV_EN_LABEL[n]; const g = PROV_GROUP[n]; return g && g.length === 1 && /^(central|west|east|north|south|southeast|special|jakarta special|riau islands|bangka)/.test(n) ? g[0] : undefined; }
/** nama yang tidak dicari otomatis di kalimat (rancu: "Perang Jawa di Yogyakarta"; nama Inggris) */
export const PROV_NOSCAN = new Set(['di yogyakarta', 'java', 'celebes', 'moluccas', 'borneo']);
/** nama provinsi/pulau → daftar provinsi */
export function findProvince(name?: string): Country[] | undefined {
  if (!name) return; const n = name.toLowerCase().replace(/^(provinsi|prov\.?)\s+/, '').trim(); const ps = getProvinces();
  const g = PROV_GROUP[n] ?? (ps.some(p => p.name.toLowerCase() === n) ? [ps.find(p => p.name.toLowerCase() === n)!.name] : undefined); if (!g) return;
  const out = g.map(x => ps.find(p => p.name === x)).filter(Boolean) as Country[]; return out.length ? out : undefined;
}
// ---------- kabupaten/kota (geoBoundaries IDN ADM2, CC BY 3.0 IGO; batas dimuat saat dibutuhkan) ----------
let KI: Record<string, [number, number, number]> = {};
/** ejaan tanpa spasi ("gunungkidul", "banyuasin") → kunci */
const KNS: Record<string, string> = {};
/** "Kabupaten Bantul" / "Kab. Bantul" / "Bantul" / "Kota Bandung" / "kab:bantul" → kunci indeks */
export function kabKey(n?: string): string | undefined {
  if (!n) return; n = n.toLowerCase().trim().replace(/^kab:/, '').replace(/\s+/g, ' '); if (KI[n]) return n; if (KNS[n]) return KNS[n];
  const m = /^(kabupaten|kab\.?)\s+(.+)$/.exec(n); if (m && (KI[m[2]] || KNS[m[2]])) return KI[m[2]] ? m[2] : KNS[m[2]];
  const k = /^kotamadya\s+(.+)$/.exec(n); if (k && KI['kota ' + k[1]]) return 'kota ' + k[1];
}
/** sebutan yang dicari di kalimat: "kabupaten x", "kota x" (nama polos tidak, agar tidak salah tangkap) */
export let KAB_SCAN: string[] = [];
function setKab(ki: Record<string, [number, number, number]>) {
  KI = ki; for (const k of Object.keys(KI)) if (k.includes(' ') && !k.startsWith('kota ')) KNS[k.replace(/ /g, '')] = k;
  KAB_SCAN = [...Object.keys(KI).map(k => k.startsWith('kota ') ? k : 'kabupaten ' + k), ...Object.keys(KNS).map(k => 'kabupaten ' + k)];
}
export const kabInfo = (k: string) => KI[k];
let kabTopo: any = null, kabP: Promise<void> | null = null, kabList: Country[] | null = null;
export function loadKab(): Promise<void> {
  return kabP ??= fetch(assetUrl('data/idn-kab.json')).then(r => r.ok ? r.json() : null).then(j => { if (j?.objects?.k) { kabTopo = j; kabList = null; for (const k of [...pathCache.keys()]) if (k.startsWith('p:kab:')) pathCache.delete(k); } }).catch(() => { /* lewati */ });
}
export const kabLoaded = () => !!kabTopo;
function getKabs(): Country[] { return kabList ??= kabTopo ? toCountries(feature(kabTopo, kabTopo.objects.k)).map(c => ({ ...c, name: c.name.toLowerCase() })) : []; }
/** satu jalur gabungan untuk kelompok provinsi */
export function provincePath(name: string): { path: Path2D; bbox: [number, number, number, number] } | undefined {
  const k = 'p:' + name.toLowerCase();
  if (k.startsWith('p:kab:')) { // kabupaten/kota: bentuk asli bila data sudah termuat, sementara elips
    const key = kabKey(name); if (!key) return; const [lo, la, sp] = KI[key]; const [cx, cy] = proj(lo, la); const r = sp * U / 2;
    const c = kabTopo ? getKabs().find(q => q.name === key) : undefined; if (!kabTopo) loadKab();
    let p = pathCache.get(k); if (!p) { if (c) { p = c.path; pathCache.set(k, p); } else { p = new Path2D(); p.ellipse(cx, cy, r * .8, r * .7, 0, 0, Math.PI * 2); } }
    return { path: p, bbox: c?.bbox ?? [cx - r, cy - r, cx + r, cy + r] };
  }
  const L = findProvince(name); if (!L) return;
  let p = pathCache.get(k); if (!p) { p = new Path2D(); for (const c of L) p.addPath(c.path); pathCache.set(k, p); }
  return { path: p, bbox: [Math.min(...L.map(c => c.bbox[0])), Math.min(...L.map(c => c.bbox[1])), Math.max(...L.map(c => c.bbox[2])), Math.max(...L.map(c => c.bbox[3]))] };
}
export const COUNTRY_NAMES = () => getCountries().map(c => c.name);

// ---------- peta khayalan (untuk topik abstrak: motivasi, psikologi, tips) ----------
/** pulau khayalan: id, pusat [bujur, lintang], jari-jari (derajat) */
export const ISLANDS: { id: string; c: [number, number]; r: number }[] = [
  { id: 'A', c: [-30, 12], r: 13 }, { id: 'B', c: [2, 24], r: 9 }, { id: 'C', c: [28, 6], r: 14 },
  { id: 'D', c: [-6, -14], r: 10 }, { id: 'E', c: [24, -24], r: 8 }, { id: 'F', c: [-36, -22], r: 7 },
];
let islands: Country[] | null = null;
export function getIslands(): Country[] {
  if (islands) return islands;
  const make = (id: string, c: [number, number], r: number, seed: number): Country => {
    const p = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const N = 90;
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2;
      const k = 1 + .22 * Math.sin(a * 3 + seed) + .12 * Math.sin(a * 5 + seed * 2.3) + .06 * Math.sin(a * 11 + seed * 4.1) + .03 * Math.sin(a * 23 + seed);
      const [x, y] = proj(c[0] + Math.cos(a) * r * k * 1.15, c[1] + Math.sin(a) * r * k * .9);
      i ? p.lineTo(x, y) : p.moveTo(x, y); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    p.closePath(); return { name: id, path: p, bbox: [x0, y0, x1, y1] };
  };
  islands = ISLANDS.map((q, i) => make(q.id, q.c, q.r, i * 1.7 + .4));
  // pulau-pulau kecil hiasan
  [[-50, 30], [14, -4], [44, 22], [-18, 30], [8, -34], [-52, -6], [42, -12], [-20, -32]].forEach((c, i) => islands!.push(make('_' + i, c as [number, number], 1.6 + (i % 3), i * 2.9)));
  return islands;
}
/** hiasan daratan khayalan: gunung kecil & pohon (dalam koordinat dunia) */
export function drawIslandDecor(ctx: Ctx, z: number) {
  ctx.save(); ctx.strokeStyle = MAPC.ink2; ctx.lineWidth = 2.4 / z; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ISLANDS.forEach((q, i) => {
    for (let k = 0; k < 4; k++) {
      const a = i * 2.1 + k * 1.6, d = q.r * (.25 + (k % 2) * .3); const [x, y] = proj(q.c[0] + Math.cos(a) * d, q.c[1] + Math.sin(a) * d * .7); const s = q.r * U * .09;
      if (k % 2 === 0) { ctx.fillStyle = MAPC.land2; ctx.beginPath(); ctx.moveTo(x - s, y + s * .5); ctx.lineTo(x, y - s * .8); ctx.lineTo(x + s, y + s * .5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - s * .25, y - s * .4); ctx.lineTo(x, y - s * .8); ctx.lineTo(x + s * .2, y - s * .45); ctx.stroke(); }
      else { ctx.fillStyle = '#A9A366'; ctx.beginPath(); ctx.arc(x, y - s * .3, s * .38, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y + s * .08); ctx.lineTo(x, y + s * .5); ctx.stroke(); }
    }
  });
  // ombak kecil di laut
  ctx.strokeStyle = 'rgba(94,66,36,.35)'; ctx.lineWidth = 2 / z;
  [[-14, 4], [14, 18], [40, -6], [-24, -6], [10, -24], [-44, 4], [36, 30], [-8, 36]].forEach(([lo, la]) => { const [x, y] = proj(lo, la); const s = 26; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.quadraticCurveTo(x - s / 2, y - s / 2, x, y); ctx.quadraticCurveTo(x + s / 2, y - s / 2, x + s, y); ctx.stroke(); });
  ctx.restore();
}
export function findIsland(name?: string): Country | undefined {
  if (!name) return; const n = name.trim().toUpperCase().replace(/^PULAU\s+/, ''); return getIslands().find(c => c.name === n);
}

/** nama negara bahasa Indonesia → nama Natural Earth */
export const COUNTRY_ALIAS: Record<string, string> = {
  'usa': 'united states of america', 'united states': 'united states of america', 'amerika serikat': 'united states of america', 'amerika': 'united states of america',
  'inggris': 'united kingdom', 'britania raya': 'united kingdom', 'uk': 'united kingdom', 'belanda': 'netherlands', 'jepang': 'japan', 'tiongkok': 'china', 'cina': 'china', 'mesir': 'egypt',
  'arab saudi': 'saudi arabia', 'perancis': 'france', 'prancis': 'france', 'jerman': 'germany', 'turki': 'turkey', 'portugis': 'portugal', 'spanyol': 'spain', 'filipina': 'philippines',
  'rusia': 'russia', 'italia': 'italy', 'yunani': 'greece', 'korea selatan': 'south korea', 'korea utara': 'north korea', 'korea': 'south korea',
  'kamboja': 'cambodia', 'irak': 'iraq', 'suriah': 'syria', 'palestina': 'palestine', 'yordania': 'jordan', 'afganistan': 'afghanistan', 'yaman': 'yemen',
  'meksiko': 'mexico', 'brasil': 'brazil', 'kanada': 'canada', 'ukraina': 'ukraine', 'polandia': 'poland', 'belgia': 'belgium', 'swiss': 'switzerland', 'swedia': 'sweden', 'norwegia': 'norway',
  'finlandia': 'finland', 'denmark': 'denmark', 'irlandia': 'ireland', 'selandia baru': 'new zealand', 'papua nugini': 'papua new guinea', 'timor leste': 'timor-leste', 'aljazair': 'algeria',
  'maroko': 'morocco', 'etiopia': 'ethiopia', 'afrika selatan': 'south africa', 'kongo': 'dem. rep. congo', 'kolombia': 'colombia', 'kuba': 'cuba', 'libanon': 'lebanon', 'lebanon': 'lebanon',
  'uni emirat arab': 'united arab emirates',
  'hongaria': 'hungary', 'hungaria': 'hungary', 'ceko': 'czechia', 'republik ceko': 'czechia', 'slowakia': 'slovakia', 'kroasia': 'croatia', 'bosnia': 'bosnia and herz.', 'bosnia herzegovina': 'bosnia and herz.', 'bosnia dan herzegovina': 'bosnia and herz.', 'makedonia': 'macedonia', 'makedonia utara': 'macedonia', 'belarusia': 'belarus', 'lituania': 'lithuania', 'latvia': 'latvia', 'estonia': 'estonia', 'rumania': 'romania', 'bulgaria': 'bulgaria', 'albania': 'albania', 'georgia': 'georgia', 'armenia': 'armenia', 'azerbaijan': 'azerbaijan', 'kazakhstan': 'kazakhstan', 'uzbekistan': 'uzbekistan', 'sudan selatan': 's. sudan', 'eritrea': 'eritrea', 'bangladesh': 'bangladesh',
  // sebutan Inggris/lama dari Gemini
  'holland': 'netherlands', 'the netherlands': 'netherlands', 'dutch east indies': 'indonesia', 'netherlands east indies': 'indonesia', 'east indies': 'indonesia', 'great britain': 'united kingdom', 'england': 'united kingdom', 'britain': 'united kingdom',
   'czech republic': 'czechia', 'ivory coast': "côte d'ivoire", 'america': 'united states of america', 'us': 'united states of america', 'prc': 'china', 'east timor': 'timor-leste',
};
const ID_SKIP = new Set(['usa', 'united states', 'uk', 'uni soviet', 'hindia belanda', 'persia', 'portugis', 'perancis', 'burma', 'korea', 'amerika', 'lebanon', 'cina', 'denmark', 'holland', 'the netherlands', 'dutch east indies', 'netherlands east indies', 'east indies', 'great britain', 'england', 'britain', 'soviet union', 'ussr', 'siam', 'ceylon', 'formosa', 'czech republic', 'ivory coast', 'zaire', 'america', 'us', 'prc', 'east timor']);
let idNames: Map<string, string> | null = null;
/** nama negara Natural Earth → nama bahasa Indonesia untuk label ("Netherlands" → "Belanda") */
export function idName(country: string): string | undefined {
  if (!idNames) { idNames = new Map(); for (const [k, v] of Object.entries(COUNTRY_ALIAS)) if (!ID_SKIP.has(k) && !idNames.has(v)) idNames.set(v, k.replace(/\b\w/g, c => c.toUpperCase())); idNames.set('portugal', 'Portugal'); }
  return idNames.get(country.toLowerCase());
}
export function findCountry(name?: string, imaginary = false): Country | undefined {
  if (imaginary) return findIsland(name);
  if (!name) return; const n = name.toLowerCase().trim(); const all = getCountries();
  const er = eraByName(n); if (er) return eraCountry(er, false);
  const pt = ERA_POINT[n]; if (pt) return all.find(c => c.name === pt);
  const alias = COUNTRY_ALIAS;
  const key = alias[n] ?? n;
  return all.find(c => c.name.toLowerCase() === key) ?? all.find(c => c.name.toLowerCase().includes(key));
}

// ---------- gaya perkamen ----------
export const MAPC = { sea: '#E8D7B0', sea2: '#DCC79A', land: '#D6BC88', land2: '#C9AC74', ink: '#5E4224', ink2: '#8A6A42', halo: '#F2E6C8', grid: 'rgba(94,66,36,.18)', coast: '#F2E6C8', font: '"Cinzel", Georgia, serif' };
export const HL_COLORS: Record<string, string> = { red: '#B5452F', blue: '#2F5E9C', green: '#4E7D3A', gold: '#C9922E', purple: '#6E4A8E', orange: '#D27A2C', black: '#3A2E26' };
export const hlColor = (c?: string) => (c && (HL_COLORS[c] ?? (/^#[0-9a-f]{6}$/i.test(c) ? c : undefined))) ?? HL_COLORS.red;

/** jalur halus melalui titik-titik (Catmull-Rom) → titik sampel */
export function smoothPath(pts: [number, number][], n = 80): [number, number][] {
  if (pts.length < 2) return pts;
  const P = [pts[0], ...pts, pts[pts.length - 1]]; const out: [number, number][] = [];
  const segs = pts.length - 1; const per = Math.max(4, Math.round(n / segs));
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < per; k++) {
    const t = k / per, t2 = t * t, t3 = t2 * t; const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    out.push([.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      .5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
  }
  out.push(pts[pts.length - 1]); return out;
}

/** gambar dasar peta (laut, graticule, daratan) dengan transformasi kamera yang sudah aktif */
type BaseC = { c: any; key: string; z: number; r: [number, number, number, number]; uses: number }; let baseC: BaseC | null = null; let baseAlt: BaseC | null = null; let baseSkip = 0;
/** peta dasar lewat cache gambar: digambar ulang hanya bila zoom berubah >10% atau pandangan keluar area cache (±100 → ±10 ms/bingkai) */
export function drawBaseMap(ctx: Ctx, z: number, view: [number, number, number, number], imaginary = false, year?: number) {
  const [vx0, vy0, vx1, vy1] = view; const w = vx1 - vx0, h = vy1 - vy0;
  const detailed = !imaginary && w / U < DETAIL_SPAN; const eras = imaginary ? [] : activeEras(year); const key = [MAPC.sea, MAPC.land, MAPC.ink2, imaginary, detailed, !!w50, w / U < 7 && !!kabTopo, eras.map(e => e.key)].join();
  const fits = (b: BaseC | null) => !!b && b.key === key && z / b.z > .9 && z / b.z < 1.1 && vx0 >= b.r[0] && vy0 >= b.r[1] && vx1 <= b.r[2] && vy1 <= b.r[3];
  if (!fits(baseC) && fits(baseAlt)) { const x = baseC; baseC = baseAlt; baseAlt = x; } // dua tahun bergantian (peta sebelum-sesudah)
  const ok = baseC && baseC.key === key && z / baseC.z > .9 && z / baseC.z < 1.1 && vx0 >= baseC.r[0] && vy0 >= baseC.r[1] && vx1 <= baseC.r[2] && vy1 <= baseC.r[3];
  if (!ok && baseSkip > 0) { baseSkip--; drawBaseMapRaw(ctx, z, view, imaginary, eras); return; } // kamera bergerak cepat: gambar langsung
  if (!ok) {
    if (baseC && baseC.uses < 3) { baseSkip = 6; baseC.uses = 99; drawBaseMapRaw(ctx, z, view, imaginary, eras); return; }
    const r: [number, number, number, number] = [vx0 - w * .14, vy0 - h * .14, vx1 + w * .14, vy1 + h * .14];
    const cw = Math.min(4800, Math.ceil((r[2] - r[0]) * z)), ch = Math.min(4800, Math.ceil((r[3] - r[1]) * z));
    const keep = baseC && baseC.key !== key && baseC.key.split(',').slice(0, 7).join() === key.split(',').slice(0, 7).join(); // beda tahun saja: simpan sebagai cadangan
    if (keep) { const x = baseAlt; baseAlt = baseC; baseC = x; }
    let c = baseC?.c; if (!c || c.width < cw || c.height < ch) c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cw, ch) : Object.assign(document.createElement('canvas'), { width: cw, height: ch });
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    const zz = Math.min(cw / (r[2] - r[0]), ch / (r[3] - r[1])); g.setTransform(zz, 0, 0, zz, -r[0] * zz, -r[1] * zz); drawBaseMapRaw(g, zz, r, imaginary, eras);
    baseC = { c, key, z: zz, r, uses: 0 };
  }
  const B = baseC!; B.uses++; const sw = (B.r[2] - B.r[0]) * B.z, sh = (B.r[3] - B.r[1]) * B.z;
  ctx.drawImage(B.c, 0, 0, sw, sh, B.r[0], B.r[1], B.r[2] - B.r[0], B.r[3] - B.r[1]);
}
function drawBaseMapRaw(ctx: Ctx, z: number, view: [number, number, number, number], imaginary = false, eras: EraDef[] = []) {
  const [vx0, vy0, vx1, vy1] = view;
  ctx.fillStyle = MAPC.sea; ctx.fillRect(vx0 - 10, vy0 - 10, vx1 - vx0 + 20, vy1 - vy0 + 20);
  // garis lintang-bujur
  ctx.strokeStyle = MAPC.grid; ctx.lineWidth = 1.4 / z; ctx.beginPath();
  for (let lon = -180; lon <= 180; lon += 10) { const x = (lon + 180) * U; if (x >= vx0 && x <= vx1) { ctx.moveTo(x, vy0); ctx.lineTo(x, vy1); } }
  for (let lat = -80; lat <= 80; lat += 10) { const y = (90 - lat) * U; if (y >= vy0 && y <= vy1) { ctx.moveTo(vx0, y); ctx.lineTo(vx1, y); } }
  ctx.stroke();
  const inV = (c: Country) => c.bbox[2] >= vx0 && c.bbox[0] <= vx1 && c.bbox[3] >= vy0 && c.bbox[1] <= vy1; const w0 = (vx1 - vx0) / U;
  const detailed = !imaginary && (vx1 - vx0) / U < DETAIL_SPAN;
  let vis = (imaginary ? getIslands() : detailed ? getDetail() : getCountries()).filter(inV);
  const pv = detailed ? getProvinces().filter(inV) : [];
  if (pv.length) vis = [...vis.filter(c => c.name !== 'Indonesia'), ...pv];
  ctx.lineJoin = 'round';
  ctx.strokeStyle = MAPC.coast; ctx.lineWidth = 16 / z; for (const c of vis) ctx.stroke(c.path); // garis pantai bercahaya
  ctx.strokeStyle = MAPC.sea2; ctx.lineWidth = 30 / z; ctx.globalAlpha *= .35; for (const c of vis) ctx.stroke(c.path); ctx.globalAlpha /= .35;
  ctx.fillStyle = MAPC.land; for (const c of vis) ctx.fill(c.path);
  if (!imaginary) drawRelief(ctx, z, view, vis);
  if (!imaginary && w0 < 1.6) drawCityPlan(ctx, z, view, vis);
  // batas negara; anggota gabungan zaman (Uni Soviet, Yugoslavia, ...) tanpa batas dalam
  const skip = new Set(eras.filter(e => !(e.key === 'tt' && pv.length)).flatMap(e => e.members)); const de = eras.some(e => e.de);
  if (de) skip.add('Germany');
  ctx.strokeStyle = MAPC.ink2; ctx.lineWidth = 1.6 / z; for (const c of vis) if (!pv.includes(c) && !skip.has(c.name)) ctx.stroke(c.path);
  for (const e of eras) { if (e.key === 'tt' && pv.length) continue; const ec = eraCountry(e, detailed); if (ec && ec.bbox[2] >= vx0 && ec.bbox[0] <= vx1 && ec.bbox[3] >= vy0 && ec.bbox[1] <= vy1) ctx.stroke(ec.path); }
  if (pv.length && w0 < 7) { // zoom sangat dekat: batas kabupaten/kota titik-titik halus
    if (!kabTopo) loadKab(); else { ctx.save(); ctx.globalAlpha *= .32; ctx.lineWidth = 1 / z; ctx.setLineDash([2.5 / z, 4 / z]); for (const c of getKabs()) if (inV(c)) ctx.stroke(c.path); ctx.restore(); }
  }
  if (pv.length) { // batas provinsi: garis tipis putus-putus, pantai tetap garis penuh
    ctx.save(); ctx.globalAlpha *= .55; ctx.lineWidth = 1.2 / z; ctx.setLineDash([7 / z, 5 / z]); for (const c of pv) ctx.stroke(c.path); ctx.restore();
  }
  if (imaginary) drawIslandDecor(ctx, z);
}

/** relief pegunungan: punggung bukit berbayang (cahaya dari barat laut), hanya di daratan */
const RELIEF: [number, [number, number][]][] = [
  [3.5, [[73, 35.5], [77, 33], [81, 30], [85, 28.2], [88, 27.8], [92, 28], [95.5, 29]]], [6, [[80, 34], [86, 33], [92, 33], [97, 32]]], [2.5, [[67, 35], [71, 36], [75, 36], [77.5, 35.2]]],
  [2, [[76, 37], [84, 36], [92, 36], [98, 35.5]]], [2.5, [[69, 41], [75, 41.5], [80, 42], [86, 43], [92, 43.5]]], [2, [[85, 50], [88, 49], [92, 48], [97, 46.5]]], [2, [[98, 30], [99.5, 26], [101, 24]]],
  [2.5, [[45, 36.5], [48, 34], [51, 31], [54, 29], [57, 27.5]]], [2, [[38, 44], [42, 43], [46, 42], [49, 41]]], [2, [[30, 37], [34, 37], [38, 38], [42, 38.5]]], [1.6, [[50, 36.3], [53, 36.5], [56, 37.3]]],
  [1.8, [[6, 44.2], [7, 45.8], [9, 46.4], [11, 46.8], [13.5, 47.2], [16, 47.5]]], [1, [[-1.5, 43], [0.5, 42.7], [2.5, 42.5]]], [1.5, [[18, 49.3], [21, 49.3], [24, 48], [25.5, 46.5], [24, 45.5], [22, 45]]],
  [1, [[8, 44.3], [11, 43.8], [13, 42.5], [15.5, 40.5], [16, 38.5]]], [1, [[19.5, 42.5], [21, 40.5], [22, 38.5]]],
  [2.5, [[6, 59], [8, 61.5], [12, 63.5], [15, 66.5], [18, 68.5], [21, 69.5]]], [1.5, [[59, 51], [59, 55], [59.5, 59], [60, 63], [62, 66], [65, 68]]],
  [2, [[-9, 30.5], [-6, 32], [-3, 33], [0, 34], [3, 35], [7, 35.8]]], [3.5, [[37, 8], [38, 10], [39, 12], [39.5, 14]]], [2, [[29.5, -1], [30, -4], [34, -8], [35, -11]]], [1.5, [[27, -31], [29, -29.5], [31, -27]]],
  [1.4, [[36, 28], [39, 23], [42, 18], [44, 14.5]]], [1.2, [[49, -14], [47.5, -19], [46.5, -23]]], [.9, [[73.5, 20], [74.5, 15], [76.5, 10]]], [1.3, [[94, 22], [94.5, 19], [97, 16]]],
  [4, [[-123, 55], [-118, 51], [-114, 47], [-111, 43], [-107, 39], [-106, 35], [-108, 32]]], [1.6, [[-121.5, 48], [-122, 44], [-120, 39], [-118.5, 36]]], [2.5, [[-106, 28], [-104, 24], [-101, 20], [-97, 17.5]]],
  [1.8, [[-85, 34], [-82, 36.5], [-79, 38.5], [-76, 40.8], [-73, 42.5], [-70, 45]]], [2, [[-140, 61], [-148, 62.5], [-152, 61]]],
  [3, [[-73, 11], [-74, 7], [-77, 2], [-78.5, -2], [-77, -8], [-74, -13], [-70, -17], [-68.5, -22], [-69, -27], [-70, -33], [-71, -38], [-72, -44], [-73, -50]]],
  [1.6, [[145, -15], [146, -20], [149, -25], [151, -30], [149, -35], [147, -37]]], [1, [[167, -46], [169.5, -44], [172, -42]]],
  [1.1, [[95.5, 5], [98, 2.5], [100.5, -0.5], [102, -3], [104, -5.2]]], [.6, [[106.5, -6.8], [108, -7.1], [110, -7.4], [112.5, -7.8], [114, -8]]], [1.8, [[134.5, -3.5], [137, -4], [140, -4.6], [143, -5.8], [146, -6.8]]],
  [1.4, [[110.5, 1], [113, 1.5], [115, 2.5], [116.5, 4.5]]], [.8, [[119.8, -3.5], [120.5, -2], [121.5, -1.2]]], [.8, [[121, 17.5], [121.3, 15]]], [1.2, [[131, 33], [135, 34.5], [138, 36], [140, 38.5], [140.5, 40.5]]],
];
function drawRelief(ctx: Ctx, z: number, view: [number, number, number, number], vis: Country[]) {
  const [vx0, vy0, vx1, vy1] = view; const lp = new Path2D(); for (const c of vis) lp.addPath(c.path);
  const dark = MAPC.sea === '#E8D7B0' ? 'rgba(70,42,16,' : MAPC.land.toLowerCase() < '#5' ? 'rgba(0,0,0,' : 'rgba(96,74,44,';
  const lite = MAPC.land.toLowerCase() < '#5' ? 'rgba(159,243,214,' : 'rgba(255,255,255,';
  ctx.save(); ctx.clip(lp); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [w, pts] of RELIEF) { const W = w * U; const P = smoothPath(pts.map(q => proj(q[0], q[1])), 30); if (!P.some(p => p[0] > vx0 - W && p[0] < vx1 + W && p[1] > vy0 - W && p[1] < vy1 + W)) continue;
    const line = (dx: number, dy: number) => { ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0] + dx, p[1] + dy) : ctx.moveTo(p[0] + dx, p[1] + dy)); ctx.stroke(); };
    for (const k of [1, .72, .48, .28]) { ctx.lineWidth = W * k; ctx.strokeStyle = dark + '.07)'; line(W * .16, W * .12); ctx.strokeStyle = lite + '.07)'; line(-W * .14, -W * .1); }
    ctx.lineWidth = Math.max(1.2 / z, W * .06); ctx.strokeStyle = dark + '.18)'; line(W * .03, W * .03); }
  ctx.restore();
}

/** denah kota (zoom sangat dekat): blok jalan bergaya, jalan utama, sungai; hanya di daratan */
const CITY_PLANS: { c: [number, number]; r: number; a: number; rivers?: [number, number][][]; coast?: number }[] = [
  { c: [106.83, -6.19], r: .16, a: 0, rivers: [[[106.84, -6.3], [106.86, -6.24], [106.845, -6.2], [106.83, -6.16], [106.81, -6.125]], [[106.79, -6.3], [106.78, -6.22], [106.79, -6.15], [106.8, -6.12]]] },
  { c: [112.74, -7.27], r: .12, a: .05, rivers: [[[112.7353, -7.32], [112.74, -7.28], [112.7378, -7.25], [112.737, -7.235], [112.732, -7.205]]] },
  { c: [107.61, -6.91], r: .09, a: -.08, rivers: [[[107.62, -6.83], [107.612, -6.88], [107.609, -6.92], [107.605, -6.95]]] },
  { c: [110.367, -7.795], r: .07, a: 0, rivers: [[[110.375, -7.73], [110.372, -7.78], [110.371, -7.81], [110.37, -7.84]], [[110.355, -7.73], [110.357, -7.79], [110.352, -7.84]]] },
  { c: [110.42, -6.99], r: .09, a: .12, rivers: [[[110.4, -7.05], [110.405, -7.0], [110.4, -6.96]]] }, { c: [119.42, -5.15], r: .08, a: -.1 },
  { c: [95.32, 5.55], r: .06, a: .2, rivers: [[[95.36, 5.48], [95.33, 5.53], [95.315, 5.56], [95.31, 5.58]]] }, { c: [98.68, 3.59], r: .09, a: .15, rivers: [[[98.68, 3.52], [98.684, 3.57], [98.69, 3.62], [98.7, 3.68]]] },
  { c: [110.825, -7.57], r: .06, a: 0, rivers: [[[110.86, -7.62], [110.855, -7.57], [110.86, -7.53]]] }, { c: [13.39, 52.515], r: .14, a: .3, rivers: [[[13.29, 52.53], [13.35, 52.52], [13.4, 52.515], [13.45, 52.5], [13.5, 52.48]]] },
  { c: [132.46, 34.39], r: .06, a: .1, rivers: [[[132.45, 34.45], [132.455, 34.4], [132.45, 34.36]], [[132.47, 34.45], [132.47, 34.4], [132.475, 34.35]]] }, { c: [28.97, 41.01], r: .08, a: .25 }, { c: [-157.95, 21.36], r: .05, a: .4 },
];
function drawCityPlan(ctx: Ctx, z: number, view: [number, number, number, number], vis: Country[]) {
  const [vx0, vy0, vx1, vy1] = view; const lp = new Path2D(); for (const c of vis) lp.addPath(c.path); const k = Math.min(1, (1.6 - (vx1 - vx0) / U) / .6);
  const road = MAPC.land.toLowerCase() < '#5' ? 'rgba(159,243,214,' : MAPC.sea === '#E8D7B0' ? 'rgba(94,66,36,' : 'rgba(255,255,255,';
  ctx.save(); ctx.clip(lp); ctx.lineCap = 'round';
  for (const P of CITY_PLANS) { const [cx, cy] = proj(P.c[0], P.c[1]); const R = P.r * U * 1.5; if (cx + R < vx0 || cx - R > vx1 || cy + R < vy0 || cy - R > vy1) continue;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(P.a);
    // blok jalan kecil (makin jarang ke pinggir)
    const st = .0065 * U; ctx.lineWidth = 1.2 / z; ctx.strokeStyle = road + (.28 * k) + ')'; ctx.beginPath();
    for (let x = -R; x <= R; x += st) { const j = Math.sin(x * 12.9898 / U * 100) * st * .2; const L = Math.sqrt(Math.max(0, R * R - x * x)) * (.75 + .25 * Math.sin(x * 7.1 / U * 100)); ctx.moveTo(x + j, -L); ctx.lineTo(x + j, L); }
    for (let y = -R; y <= R; y += st) { const j = Math.sin(y * 78.233 / U * 100) * st * .2; const L = Math.sqrt(Math.max(0, R * R - y * y)) * (.75 + .25 * Math.cos(y * 5.3 / U * 100)); ctx.moveTo(-L, y + j); ctx.lineTo(L, y + j); }
    ctx.stroke();
    // jalan utama: memancar + lingkar
    ctx.lineWidth = Math.max(3 / z, .0018 * U); ctx.strokeStyle = road + (.42 * k) + ')'; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + .35 * Math.sin(i * 2.3); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * R * 1.4, Math.sin(an) * R * 1.4); }
    ctx.stroke(); ctx.restore();
  }
  ctx.lineJoin = 'round'; ctx.strokeStyle = MAPC.sea; ctx.globalAlpha *= k;
  for (const P of CITY_PLANS) for (const rv of P.rivers ?? []) { const pts = smoothPath(rv.map(q => proj(q[0], q[1])), 40); if (!pts.some(p => p[0] > vx0 && p[0] < vx1 && p[1] > vy0 && p[1] < vy1)) continue;
    ctx.lineWidth = Math.max(5 / z, .0035 * U); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
  ctx.restore();
}

/** mawar kompas (ruang layar) */
export function compass(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= .85;
  ctx.strokeStyle = MAPC.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate(i * Math.PI / 4); const L = i % 2 ? 60 : 100; ctx.beginPath(); ctx.moveTo(0, -L); ctx.lineTo(10, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = MAPC.ink; ctx.fill(); ctx.beginPath(); ctx.moveTo(0, -L); ctx.lineTo(-10, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = MAPC.halo; ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.font = '700 30px "Cinzel", Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = MAPC.ink; ctx.fillText('N', 0, -122);
  ctx.restore();
}

/** tekstur kertas tua & tepi terbakar (ruang layar) */
let aged: any = null;
export function agedPaper(ctx: Ctx, W: number, H: number) {
  if (!aged) {
    const N = 400; const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(N, N) : Object.assign(document.createElement('canvas'), { width: N, height: N });
    const g = c.getContext('2d'); let seed = 3; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 4000; i++) { const v = 200 + r() * 55; g.fillStyle = `rgba(${v},${v - 15},${v - 40},${.3 + r() * .4})`; g.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(170,130,80,${.015 + r() * .02})`; g.beginPath(); g.arc(r() * N, r() * N, 20 + r() * 60, 0, Math.PI * 2); g.fill(); }
    aged = c;
  }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; const p = ctx.createPattern(aged, 'repeat'); if (p) { ctx.fillStyle = p; ctx.fillRect(0, 0, W, H); }
  ctx.globalCompositeOperation = 'source-over';
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .38, W / 2, H / 2, Math.max(W, H) * .72); v.addColorStop(0, 'rgba(90,55,20,0)'); v.addColorStop(.8, 'rgba(90,55,20,.32)'); v.addColorStop(1, 'rgba(60,35,10,.7)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); ctx.restore();
}

/** pita tahun (ruang layar) */
export function yearRibbon(ctx: Ctx, text: string, x: number, y: number, s: number, k: number) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * k, s * k);
  ctx.font = '700 84px "Cinzel", Georgia, serif'; const w = Math.max(220, ctx.measureText(text).width + 120);
  ctx.fillStyle = '#8E3B2A'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * (w / 2 - 20), -40); ctx.lineTo(sx * (w / 2 + 60), -40); ctx.lineTo(sx * (w / 2 + 30), 0); ctx.lineTo(sx * (w / 2 + 60), 40); ctx.lineTo(sx * (w / 2 - 20), 40); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#B5452F'; ctx.strokeStyle = MAPC.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.rect(-w / 2, -56, w, 112); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F6E7C6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 6);
  ctx.restore();
}

/** label nama tempat (ruang dunia, ukuran tetap di layar) */
export function mapLabel(ctx: Ctx, text: string, x: number, y: number, z: number, big: boolean, k: number) {
  if (k <= 0) return; const size = (big ? 64 : 44) / z;
  ctx.save(); ctx.globalAlpha *= k; ctx.font = `700 ${size}px ${MAPC.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // jaga label tetap di dalam layar (geser, atau kecilkan bila terlalu panjang)
  const T = ctx.getTransform(), CW = ctx.canvas.width, pad = 30; let w = ctx.measureText(text.toUpperCase()).width * T.a;
  if (w > CW - pad * 2) { const f = (CW - pad * 2) / w; ctx.font = `700 ${size * f}px ${MAPC.font}`; w *= f; }
  const sx = Math.min(Math.max(T.a * x + T.e, w / 2 + pad), CW - w / 2 - pad); x = (sx - T.e) / T.a;
  ctx.lineJoin = 'round'; ctx.lineWidth = 10 / z; ctx.strokeStyle = 'rgba(242,230,200,.9)'; ctx.strokeText(text.toUpperCase(), x, y);
  ctx.fillStyle = MAPC.ink; ctx.fillText(text.toUpperCase(), x, y); ctx.restore();
}

/** negara di titik [bujur, lintang] (nama Natural Earth) */
let hitCtx: any = null;
export function countryAt(lon: number, lat: number): string | undefined {
  if (!hitCtx) { const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(2, 2) : Object.assign(document.createElement('canvas'), { width: 2, height: 2 }); hitCtx = c.getContext('2d'); }
  const [x, y] = proj(lon, lat); for (const c of getCountries()) { const b = c.bbox; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; if (hitCtx.isPointInPath(c.path, x, y)) return c.name; }
}

/** titik [bujur, lintang] berada di negara itu? (termasuk negara zaman "@ussr": salah satu anggotanya) */
export function inCountry(name: string | undefined, lon: number, lat: number): boolean {
  if (!name) return false; const c = countryAt(lon, lat); if (!c) return false; if (c === name) return true;
  const e = name[0] === '@' ? ERAS.find(x => '@' + x.key === name) : undefined; if (!e) return false;
  return e.members.includes(c) || (!!e.de && c === 'Germany') || (!!e.core && e.core.includes(c));
}

/** ikon mini rombongan (prajurit, kapal, tank, kuda) — digambar ±60 px, menghadap kanan */
export function drawConvoyIcon(ctx: Ctx, kind: string, col: string, t: number, ph: number) {
  const O = '#2E2015'; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = O; ctx.lineWidth = 5;
  if (kind === 'plane') { // pesawat dilihat dari atas, menghadap kanan; bayangan di bawah
    ctx.save(); ctx.translate(10, 26); ctx.globalAlpha *= .25; ctx.fillStyle = '#000'; planeTop(ctx); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#F4F6F8'; planeTop(ctx); ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-44, -4); ctx.lineTo(-58, -22); ctx.lineTo(-50, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(-30, -3, 60, 6); return;
  }
  if (kind === 'ship') {
    const bob = Math.sin(t * 4 + ph) * 3; ctx.translate(0, bob);
    ctx.fillStyle = '#7A4E2A'; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.lineTo(24, 16); ctx.lineTo(-26, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.stroke();
    ctx.fillStyle = '#F4EBD6'; ctx.beginPath(); ctx.moveTo(4, -42); ctx.quadraticCurveTo(30, -24, 4, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(-16, -40); ctx.lineTo(0, -35); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-44, 20); ctx.quadraticCurveTo(-52, 14, -60, 20); ctx.stroke(); return;
  }
  if (kind === 'tank') {
    ctx.fillStyle = col; ctx.beginPath(); (ctx as any).roundRect(-34, -10, 68, 22, 10); ctx.fill(); ctx.stroke();
    ctx.beginPath(); (ctx as any).roundRect(-16, -26, 30, 18, 6); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(12, -18); ctx.lineTo(44, -22); ctx.stroke();
    ctx.fillStyle = O; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-24 + i * 16, 12, 5, 0, Math.PI * 2); ctx.fill(); } return;
  }
  if (kind === 'horse') {
    const g = Math.sin(t * 12 + ph) * 8; ctx.fillStyle = '#8A5A33';
    ctx.beginPath(); ctx.ellipse(0, -14, 26, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(20, -20); ctx.lineTo(34, -40); ctx.lineTo(40, -32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-16, -4); ctx.lineTo(-16 + g, 18); ctx.moveTo(16, -4); ctx.lineTo(16 - g, 18); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-2, -40, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-2, -32); ctx.lineTo(-2, -22); ctx.stroke(); return;
  }
  // prajurit berbaris
  const sw = Math.sin(t * 10 + ph) * 9;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(-7 + sw * .6, 16); ctx.moveTo(0, -14); ctx.lineTo(7 - sw * .6, 16); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); (ctx as any).roundRect(-10, -40, 20, 30, 6); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -36); ctx.lineTo(18, -60); ctx.stroke();
  ctx.fillStyle = '#F2D6B3'; ctx.beginPath(); ctx.arc(0, -50, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = shadeHex(col); ctx.beginPath(); ctx.arc(0, -53, 11, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
}
function planeTop(ctx: Ctx) { ctx.beginPath(); ctx.moveTo(58, 0); ctx.quadraticCurveTo(52, -8, 36, -8); ctx.lineTo(10, -8); ctx.lineTo(-14, -50); ctx.lineTo(-26, -50); ctx.lineTo(-10, -8); ctx.lineTo(-40, -8); ctx.lineTo(-52, -24); ctx.lineTo(-60, -24); ctx.lineTo(-54, 0); ctx.lineTo(-60, 24); ctx.lineTo(-52, 24); ctx.lineTo(-40, 8); ctx.lineTo(-10, 8); ctx.lineTo(-26, 50); ctx.lineTo(-14, 50); ctx.lineTo(10, 8); ctx.lineTo(36, 8); ctx.quadraticCurveTo(52, 8, 58, 0); ctx.closePath(); }
function shadeHex(c: string) { const n = parseInt(c.slice(1), 16); const f = (v: number) => Math.max(0, Math.round(v * .7)); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); }
