/**
 * Peta Sejarah: data negara (Natural Earth 110m via world-atlas, domain publik),
 * proyeksi ekuirektangular, gaya perkamen kuno, dan alat gambar peta.
 */
import { feature } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import detail from './map-detail.json';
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
  highlights?: { country?: string; /** provinsi / pulau Indonesia, mis. "Jawa Tengah", "Sumatera" */ prov?: string; region?: [number, number][]; color?: string; at?: number; /** wilayah meluas dari titik benih */ grow?: boolean; seed?: [number, number] }[];
  /** pandangan tenang: lebar, tanpa zoom per nama, kamera mundur pelan (kalimat tanya / penutup) */ calm?: boolean;
  /** garis depan perang yang bergerak dari "from" ke "to" */ front?: { from: [number, number][]; to: [number, number][]; at?: number; dur?: number; color?: string };
  /** arus perpindahan: titik-titik mengalir dari satu tempat ke banyak tujuan */ flows?: { from: [number, number]; to: [number, number][]; kind?: 'people' | 'trade' | 'spread'; color?: string; at?: number }[];
  /** peta warna data: negara/provinsi diwarnai menurut angka */ choro?: { items: { name: string; value: number; text?: string }[]; unit?: string; title?: string; at?: number };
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
export function getDetail(): Country[] { return det ??= toCountries(feature((detail as any).w, (detail as any).w.objects.c)); }
export function getProvinces(): Country[] { return provs ??= toCountries(feature((detail as any).p, (detail as any).p.objects.p)); }
/** zoom dekat (lebar pandangan < DETAIL_SPAN derajat) memakai data rinci */
export const DETAIL_SPAN = 55;
const pathCache = new Map<string, Path2D>();
/** jalur negara; rinci = 50m (Indonesia = gabungan provinsi 10m) */
export function countryPath(name: string, detailed: boolean): Path2D | undefined {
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
  'maluku utara': ['Maluku Utara'], 'malut': ['Maluku Utara'], 'papua barat': ['Papua Barat'], 'papua barat daya': ['Papua Barat'], 'papua tengah': ['Papua'], 'papua pegunungan': ['Papua'], 'papua selatan': ['Papua'],
  // pulau / kepulauan besar (bagian Indonesia)
  'jawa': ['Banten', 'Jakarta Raya', 'Jawa Barat', 'Jawa Tengah', 'Yogyakarta', 'Jawa Timur'], 'pulau jawa': ['Banten', 'Jakarta Raya', 'Jawa Barat', 'Jawa Tengah', 'Yogyakarta', 'Jawa Timur'],
  'sumatera': ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Jambi', 'Sumatera Selatan', 'Bengkulu', 'Lampung'], 'sumatra': ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Jambi', 'Sumatera Selatan', 'Bengkulu', 'Lampung'],
  'kalimantan': ['Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur'], 'sulawesi': ['Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara'],
  'maluku': ['Maluku', 'Maluku Utara'], 'papua': ['Papua', 'Papua Barat'], 'irian': ['Papua', 'Papua Barat'], 'irian jaya': ['Papua', 'Papua Barat'], 'irian barat': ['Papua', 'Papua Barat'], 'nusa tenggara': ['Nusa Tenggara Barat', 'Nusa Tenggara Timur'],
};
export const PROV_NAMES = Object.keys(PROV_GROUP);
/** nama provinsi/pulau → daftar provinsi */
export function findProvince(name?: string): Country[] | undefined {
  if (!name) return; const n = name.toLowerCase().replace(/^(provinsi|prov\.?)\s+/, '').trim(); const ps = getProvinces();
  const g = PROV_GROUP[n] ?? (ps.some(p => p.name.toLowerCase() === n) ? [ps.find(p => p.name.toLowerCase() === n)!.name] : undefined); if (!g) return;
  const out = g.map(x => ps.find(p => p.name === x)).filter(Boolean) as Country[]; return out.length ? out : undefined;
}
/** satu jalur gabungan untuk kelompok provinsi */
export function provincePath(name: string): { path: Path2D; bbox: [number, number, number, number] } | undefined {
  const k = 'p:' + name.toLowerCase(); const L = findProvince(name); if (!L) return;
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
  'rusia': 'russia', 'uni soviet': 'russia', 'italia': 'italy', 'yunani': 'greece', 'korea selatan': 'south korea', 'korea utara': 'north korea', 'korea': 'south korea',
  'kamboja': 'cambodia', 'irak': 'iraq', 'suriah': 'syria', 'palestina': 'palestine', 'yordania': 'jordan', 'afganistan': 'afghanistan', 'yaman': 'yemen',
  'meksiko': 'mexico', 'brasil': 'brazil', 'kanada': 'canada', 'ukraina': 'ukraine', 'polandia': 'poland', 'belgia': 'belgium', 'swiss': 'switzerland', 'swedia': 'sweden', 'norwegia': 'norway',
  'finlandia': 'finland', 'denmark': 'denmark', 'irlandia': 'ireland', 'selandia baru': 'new zealand', 'papua nugini': 'papua new guinea', 'timor leste': 'timor-leste', 'aljazair': 'algeria',
  'maroko': 'morocco', 'etiopia': 'ethiopia', 'afrika selatan': 'south africa', 'kongo': 'dem. rep. congo', 'kolombia': 'colombia', 'kuba': 'cuba', 'burma': 'myanmar', 'libanon': 'lebanon', 'lebanon': 'lebanon',
  'uni emirat arab': 'united arab emirates', 'persia': 'iran', 'hindia belanda': 'indonesia',
};
export function findCountry(name?: string, imaginary = false): Country | undefined {
  if (imaginary) return findIsland(name);
  if (!name) return; const n = name.toLowerCase().trim(); const all = getCountries();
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
export function drawBaseMap(ctx: Ctx, z: number, view: [number, number, number, number], imaginary = false) {
  const [vx0, vy0, vx1, vy1] = view;
  ctx.fillStyle = MAPC.sea; ctx.fillRect(vx0 - 10, vy0 - 10, vx1 - vx0 + 20, vy1 - vy0 + 20);
  // garis lintang-bujur
  ctx.strokeStyle = MAPC.grid; ctx.lineWidth = 1.4 / z; ctx.beginPath();
  for (let lon = -180; lon <= 180; lon += 10) { const x = (lon + 180) * U; if (x >= vx0 && x <= vx1) { ctx.moveTo(x, vy0); ctx.lineTo(x, vy1); } }
  for (let lat = -80; lat <= 80; lat += 10) { const y = (90 - lat) * U; if (y >= vy0 && y <= vy1) { ctx.moveTo(vx0, y); ctx.lineTo(vx1, y); } }
  ctx.stroke();
  const inV = (c: Country) => c.bbox[2] >= vx0 && c.bbox[0] <= vx1 && c.bbox[3] >= vy0 && c.bbox[1] <= vy1;
  const detailed = !imaginary && (vx1 - vx0) / U < DETAIL_SPAN;
  let vis = (imaginary ? getIslands() : detailed ? getDetail() : getCountries()).filter(inV);
  const pv = detailed ? getProvinces().filter(inV) : [];
  if (pv.length) vis = [...vis.filter(c => c.name !== 'Indonesia'), ...pv];
  ctx.lineJoin = 'round';
  ctx.strokeStyle = MAPC.coast; ctx.lineWidth = 16 / z; for (const c of vis) ctx.stroke(c.path); // garis pantai bercahaya
  ctx.strokeStyle = MAPC.sea2; ctx.lineWidth = 30 / z; ctx.globalAlpha *= .35; for (const c of vis) ctx.stroke(c.path); ctx.globalAlpha /= .35;
  ctx.fillStyle = MAPC.land; for (const c of vis) ctx.fill(c.path);
  ctx.strokeStyle = MAPC.ink2; ctx.lineWidth = 1.6 / z; for (const c of vis) if (!pv.includes(c)) ctx.stroke(c.path);
  if (pv.length) { // batas provinsi: garis tipis putus-putus, pantai tetap garis penuh
    ctx.save(); ctx.globalAlpha *= .55; ctx.lineWidth = 1.2 / z; ctx.setLineDash([7 / z, 5 / z]); for (const c of pv) ctx.stroke(c.path); ctx.restore();
  }
  if (imaginary) drawIslandDecor(ctx, z);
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
