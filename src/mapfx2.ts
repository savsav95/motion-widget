/**
 * Efek gaya Peta tahap 3: nama lama sesuai tahun, garis depan bergerak, serangan menjepit, pengepungan,
 * peta warna data (choropleth) + keterangan, penggaris jarak & hitungan perjalanan, sorot fokus,
 * arus perpindahan (orang / dagang / penyebaran), siang–malam, dan cuaca.
 */
import { Ctx } from './core';
import { MAPC, U, proj, smoothPath, countryPath, provincePath, findCountry, DETAIL_SPAN } from './map';
import { MT } from './mapfx';
import { cityPoints } from './places';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
const easeIO = (k: number) => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
type LL = [number, number];

// ===================================================================== nama lama sesuai tahun
const ERA: Record<string, [number, number, string][]> = {
  'jakarta': [[1619, 1942, 'Batavia'], [1527, 1618, 'Jayakarta'], [0, 1526, 'Sunda Kelapa']], 'indonesia': [[1602, 1942, 'Hindia Belanda']],
  'istanbul': [[330, 1929, 'Konstantinopel']], 'turki': [[1299, 1922, 'Kesultanan Utsmani']], 'turkey': [[1299, 1922, 'Kesultanan Utsmani']],
  'thailand': [[0, 1938, 'Siam']], 'rusia': [[1922, 1991, 'Uni Soviet'], [1721, 1917, 'Kekaisaran Rusia']], 'russia': [[1922, 1991, 'Uni Soviet'], [1721, 1917, 'Kekaisaran Rusia']],
  'myanmar': [[0, 1988, 'Burma']], 'sri lanka': [[0, 1971, 'Ceylon']], 'iran': [[0, 1934, 'Persia']], 'malaysia': [[1826, 1962, 'Malaya']],
  'bangladesh': [[1947, 1970, 'Pakistan Timur']], 'ho chi minh': [[0, 1975, 'Saigon']], 'makassar': [[1971, 1999, 'Ujung Pandang']],
  'papua': [[1963, 1972, 'Irian Barat'], [1973, 2001, 'Irian Jaya']], 'kongo': [[1971, 1997, 'Zaire']], 'kamboja': [[1975, 1979, 'Kampuchea']],
  'taiwan': [[1544, 1945, 'Formosa']], 'zimbabwe': [[1923, 1979, 'Rhodesia']], 'tokyo': [[1457, 1867, 'Edo']], 'bogor': [[1746, 1945, 'Buitenzorg']],
  'jayapura': [[1910, 1962, 'Hollandia']], 'timor leste': [[1702, 1975, 'Timor Portugis']], 'timor-leste': [[1702, 1975, 'Timor Portugis']],
  'mumbai': [[0, 1995, 'Bombay']], 'chennai': [[0, 1996, 'Madras']], 'kolkata': [[0, 2000, 'Calcutta']], 'beijing': [[0, 1948, 'Peking']],
};
/** "Jakarta" pada 1800 → "Batavia|kini Jakarta" (baris kedua kecil). Tanpa tahun → apa adanya */
export function eraName(name: string, year?: number): string {
  if (!year || !isFinite(year)) return name; const L = ERA[name.toLowerCase().trim()]; if (!L) return name;
  const hit = L.find(([a, b]) => year >= a && year <= b); return hit ? hit[2] + '|kini ' + name : name;
}

// ===================================================================== garis depan bergerak (ruang dunia)
export interface FrontSpec { from: LL[]; to: LL[]; at?: number; dur?: number; color?: string }
function resample(P: [number, number][], n: number): [number, number][] {
  const S = smoothPath(P, n * 3); const L: number[] = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const out: [number, number][] = []; let j = 0; for (let i = 0; i < n; i++) { const d = L[L.length - 1] * i / (n - 1); while (j < L.length - 2 && L[j + 1] < d) j++; const f = (d - L[j]) / Math.max(1e-6, L[j + 1] - L[j]); out.push([S[j][0] + (S[j + 1][0] - S[j][0]) * f, S[j][1] + (S[j + 1][1] - S[j][1]) * f]); }
  return out;
}
export function drawFront(ctx: Ctx, f: FrontSpec, k: number, col: string, z: number, t: number, appear: number) {
  if (appear <= 0) return; const N = 28;
  const A = resample(f.from.map(q => proj(q[0], q[1])), N), B = resample(f.to.map(q => proj(q[0], q[1])), N); const e = easeIO(k);
  const C = A.map((p, i) => { const w = Math.sin(i * 1.3 + t * 2) * 5 / z + Math.sin(i * .5 - t) * 4 / z; return [p[0] + (B[i][0] - p[0]) * e + w * .5, p[1] + (B[i][1] - p[1]) * e + w] as [number, number]; });
  ctx.save(); ctx.globalAlpha *= appear;
  // wilayah yang direbut (antara garis awal & garis sekarang)
  if (e > .01) { ctx.beginPath(); A.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); for (let i = N - 1; i >= 0; i--) ctx.lineTo(C[i][0], C[i][1]); ctx.closePath();
    ctx.globalAlpha *= .28; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha /= .28;
    ctx.save(); ctx.clip(); ctx.strokeStyle = col; ctx.globalAlpha *= .35; ctx.lineWidth = 3 / z; const bx = Math.min(...A.map(p => p[0]), ...C.map(p => p[0])), by = Math.min(...A.map(p => p[1]), ...C.map(p => p[1])), ex = Math.max(...A.map(p => p[0]), ...C.map(p => p[0])), ey = Math.max(...A.map(p => p[1]), ...C.map(p => p[1]));
      ctx.beginPath(); for (let x = bx - (ey - by); x < ex; x += 22 / z) { ctx.moveTo(x, ey); ctx.lineTo(x + (ey - by), by); } ctx.stroke(); ctx.restore(); }
  // arah maju (normal yang menghadap garis tujuan)
  const mid = Math.floor(N / 2); const dx = B[mid][0] - A[mid][0], dy = B[mid][1] - A[mid][1];
  ctx.strokeStyle = 'rgba(20,10,5,.3)'; ctx.lineWidth = 14 / z; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); C.forEach((p, i) => i ? ctx.lineTo(p[0] + 4 / z, p[1] + 6 / z) : ctx.moveTo(p[0] + 4 / z, p[1] + 6 / z)); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 10 / z; ctx.beginPath(); C.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  // gigi garis depan (segitiga menghadap arah maju)
  ctx.fillStyle = col; const step = 3;
  for (let i = 1; i < N - 1; i += step) { const p = C[i], q = C[i + 1]; let nx = -(q[1] - p[1]), ny = q[0] - p[0]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L; if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; }
    const s = 20 / z, tx = (q[0] - p[0]) / L, ty = (q[1] - p[1]) / L; ctx.beginPath(); ctx.moveTo(p[0] - tx * s * .6, p[1] - ty * s * .6); ctx.lineTo(p[0] + nx * s, p[1] + ny * s); ctx.lineTo(p[0] + tx * s * .6, p[1] + ty * s * .6); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
/** garis depan otomatis tegak lurus arah serangan a→b; mundur = bergerak balik */
export function frontFor(a: LL, b: LL, back: boolean): { from: LL[]; to: LL[] } {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; const nx = -dy / L, ny = dx / L; const half = L * .42;
  const line = (u: number): LL[] => [-1, -.5, 0, .5, 1].map((v, i) => [a[0] + dx * u + nx * half * v + (i % 2 ? 1 : -1) * L * .03, a[1] + dy * u + ny * half * v + Math.sin(i * 2.1) * L * .025] as LL);
  return back ? { from: line(.7), to: line(.35) } : { from: line(.3), to: line(.78) };
}

// ===================================================================== peta warna data (choropleth)
export interface ChoroItem { name: string; value: number; text?: string }
export interface ChoroSpec { items: ChoroItem[]; unit?: string; title?: string; at?: number; /** tiang 3D (default ya, ≤9 tempat) */ bars?: boolean }
export function choroShape(name: string, detailed: boolean): { path: Path2D; bbox: [number, number, number, number] } | undefined {
  const pr = provincePath(name); if (pr) return pr;
  const c = findCountry(name); if (!c) return; const p = countryPath(c.name, detailed) ?? c.path; return { path: p, bbox: c.core ?? c.bbox };
}
const RAMP: Record<string, [string, string]> = { vintage: ['#EBD3A0', '#7A2416'], tactical: ['#1D4A52', '#FF4B4B'], modern: ['#FCE3C5', '#B3261E'] };
function mix(a: string, b: string, k: number) { const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
export function choroColor(v: number, lo: number, hi: number) { const r = RAMP[MT.theme] ?? RAMP.vintage; return mix(r[0], r[1], hi > lo ? clamp((v - lo) / (hi - lo), 0, 1) * .85 + .15 : 1); }
/** isi peta warna (ruang dunia), berurutan dari nilai terkecil */
export function drawChoro(ctx: Ctx, c: ChoroSpec, t: number, t0: number, z: number, detailed: boolean) {
  const vs = c.items.map(x => x.value); const lo = Math.min(...vs), hi = Math.max(...vs); const ord = [...c.items].sort((a, b) => a.value - b.value);
  ord.forEach((it, i) => { const k = seg(t, t0 + i * .28, t0 + i * .28 + .5); if (k <= 0) return; const sh = choroShape(it.name, detailed); if (!sh) return;
    ctx.save(); ctx.globalAlpha *= .92 * k; ctx.fillStyle = choroColor(it.value, lo, hi); ctx.fill(sh.path); ctx.globalAlpha = k; ctx.strokeStyle = MT.theme === 'tactical' ? '#E9FFF7' : MAPC.ink; ctx.lineWidth = 2.5 / z; ctx.stroke(sh.path); ctx.restore(); });
}
/** pusat bentuk (bujur, lintang) untuk label nilai */
export function choroCenter(name: string): LL | undefined { const sh = choroShape(name, false); if (!sh) return; const b = sh.bbox; return [(b[0] + b[2]) / 2 / U - 180, 90 - (b[1] + b[3]) / 2 / U]; }
/** keterangan warna (ruang layar) */
export function choroLegend(ctx: Ctx, c: ChoroSpec, W: number, H: number, u: number, vert: boolean, k: number) {
  if (k <= 0) return; const vs = c.items.map(x => x.value); const lo = Math.min(...vs), hi = Math.max(...vs);
  const w = (vert ? 520 : 460) * u, h = 120 * u, x = vert ? (W - w) / 2 : 50 * u, y = vert ? H * .66 : 50 * u;
  ctx.save(); ctx.globalAlpha *= k; const bg = MT.theme === 'tactical' ? 'rgba(4,16,22,.88)' : MT.theme === 'modern' ? 'rgba(255,255,255,.94)' : 'rgba(242,230,200,.94)';
  ctx.fillStyle = bg; ctx.beginPath(); (ctx as any).roundRect(x, y, w, h, 14 * u); ctx.fill(); ctx.strokeStyle = MT.theme === 'tactical' ? '#9FF3D6' : MAPC.ink; ctx.lineWidth = 2.5 * u; ctx.stroke();
  const gx = x + 24 * u, gw = w - 48 * u, gy = y + 58 * u; const g = ctx.createLinearGradient(gx, 0, gx + gw, 0); for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, choroColor(lo + (hi - lo) * i / 4, lo, hi));
  ctx.fillStyle = g; ctx.fillRect(gx, gy, gw * easeIO(k), 22 * u); ctx.strokeRect(gx, gy, gw, 22 * u);
  ctx.fillStyle = MT.theme === 'vintage' ? '#3B2A1A' : MT.text; ctx.font = `700 ${26 * u}px ${MT.font}`; ctx.textBaseline = 'alphabetic';
  const fmt = (v: number) => { const o = c.items.find(q => q.value === v); return o?.text ?? String(v); };
  ctx.textAlign = 'left'; ctx.fillText((c.title ?? c.unit ?? '').toUpperCase().slice(0, 30), gx, y + 40 * u);
  ctx.font = `600 ${24 * u}px ${MT.font}`; ctx.fillText(fmt(lo), gx, gy + 52 * u); ctx.textAlign = 'right'; ctx.fillText(fmt(hi), gx + gw, gy + 52 * u);
  ctx.restore();
}

// ===================================================================== keterangan pihak (adegan perang)
/** kotak keterangan "■ Jerman  ■ Polandia" — warna pihak sama sepanjang video */
export function sideLegend(ctx: Ctx, L: { text: string; color: string }[], W: number, H: number, u: number, vert: boolean, k: number, hl: (c?: string) => string) {
  if (k <= 0 || !L.length) return; ctx.save(); ctx.globalAlpha *= k;
  const fs = (vert ? 30 : 26) * u; ctx.font = `700 ${fs}px ${MT.font}`; const pad = 18 * u, sq = fs * .8, gap = 14 * u;
  const rows = L.map(l => ({ ...l, w: ctx.measureText(l.text.toUpperCase()).width }));
  const w = pad * 2 + sq + gap + Math.max(...rows.map(r => r.w)), rh = fs * 1.45, h = pad * 1.4 + rh * rows.length;
  const x = vert ? 48 * u : 50 * u, y = vert ? H * .1 : 110 * u; const dx = (1 - easeIO(k)) * -60 * u;
  ctx.translate(dx, 0);
  ctx.fillStyle = MT.theme === 'tactical' ? 'rgba(4,16,22,.88)' : MT.theme === 'modern' ? 'rgba(255,255,255,.94)' : 'rgba(242,230,200,.94)';
  ctx.beginPath(); (ctx as any).roundRect(x, y, w, h, 12 * u); ctx.fill(); ctx.strokeStyle = MT.theme === 'tactical' ? '#9FF3D6' : MAPC.ink; ctx.lineWidth = 2.5 * u; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  rows.forEach((r, i) => { const cy = y + pad * .7 + rh * (i + .5); ctx.fillStyle = hl(r.color); ctx.fillRect(x + pad, cy - sq / 2, sq, sq); ctx.strokeRect(x + pad, cy - sq / 2, sq, sq);
    ctx.fillStyle = MT.theme === 'vintage' ? '#3B2A1A' : MT.text; ctx.fillText(r.text.toUpperCase(), x + pad + sq + gap, cy + fs * .04); });
  ctx.restore();
}

// ===================================================================== garis waktu (≥3 tahun berbeda)
/** pita garis waktu: titik tahun berjarak sama, yang sudah lewat terisi, titik bercahaya bergerak */
export function timelineBar(ctx: Ctx, years: number[], cur: number, W: number, H: number, u: number, vert: boolean, k: number, t: number) {
  if (k <= 0 || years.length < 3) return; const n = years.length;
  const w = vert ? W * .8 : W * .56, x0 = (W - w) / 2, y = vert ? H * .755 : H * .765; const step = w / (n - 1);
  // posisi titik: antara dua tahun bertetangga
  let pos = 0; if (cur <= years[0]) pos = 0; else if (cur >= years[n - 1]) pos = n - 1; else for (let i = 0; i < n - 1; i++) if (cur >= years[i] && cur <= years[i + 1]) { pos = i + (cur - years[i]) / Math.max(1, years[i + 1] - years[i]); break; }
  const ink = MT.theme === 'tactical' ? '#9FF3D6' : MT.theme === 'modern' ? '#E5484D' : '#7A4A22';
  const base = MT.theme === 'tactical' ? 'rgba(159,243,214,.3)' : MT.theme === 'modern' ? 'rgba(30,40,60,.28)' : 'rgba(94,66,36,.35)';
  const halo = MT.theme === 'tactical' ? 'rgba(4,16,22,.75)' : MT.theme === 'modern' ? 'rgba(255,255,255,.85)' : 'rgba(242,230,200,.85)';
  ctx.save(); ctx.globalAlpha *= k; ctx.lineCap = 'round';
  ctx.fillStyle = halo; ctx.beginPath(); (ctx as any).roundRect(x0 - 34 * u, y - 26 * u, w + 68 * u, 78 * u, 39 * u); ctx.fill();
  ctx.strokeStyle = base; ctx.lineWidth = 6 * u; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke();
  ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + step * pos * easeIO(Math.min(1, k * 1.2)), y); ctx.stroke();
  const fs = (n > 7 ? 19 : 23) * u; ctx.font = `700 ${fs}px ${MT.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  years.forEach((yr, i) => { const x = x0 + step * i, past = i <= pos + .01; ctx.fillStyle = past ? ink : halo; ctx.strokeStyle = past ? ink : base; ctx.lineWidth = 3.5 * u;
    ctx.beginPath(); ctx.arc(x, y, 9 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (n <= 9 || i === 0 || i === n - 1 || Math.abs(i - pos) < .6) { ctx.fillStyle = past ? (MT.theme === 'vintage' ? '#3B2A1A' : MT.text) : base; ctx.fillText(String(yr), x, y + 16 * u); } });
  const dx = x0 + step * pos, gl = .6 + .4 * Math.sin(t * 5);
  ctx.fillStyle = ink; ctx.globalAlpha *= .35 * gl; ctx.beginPath(); ctx.arc(dx, y, 24 * u, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= .35 * gl;
  ctx.beginPath(); ctx.arc(dx, y, 13 * u, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(dx, y, 5 * u, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ===================================================================== sorot fokus (ruang dunia)
/** gelapkan semua kecuali bentuk yang disorot */
export function spotlight(ctx: Ctx, paths: Path2D[], view: [number, number, number, number], k: number) {
  if (k <= 0 || !paths.length) return; const [x0, y0, x1, y1] = view; const p = new Path2D(); p.rect(x0 - 50, y0 - 50, x1 - x0 + 100, y1 - y0 + 100); for (const q of paths) p.addPath(q);
  ctx.save(); ctx.globalAlpha *= k * (MT.theme === 'tactical' ? .55 : MT.theme === 'modern' ? .38 : .42); ctx.fillStyle = MT.theme === 'tactical' ? '#000507' : MT.theme === 'modern' ? '#14223A' : '#3A2410'; ctx.fill(p, 'evenodd'); ctx.restore();
}

// ===================================================================== arus perpindahan (ruang dunia)
export type FlowKind = 'people' | 'trade' | 'spread';
export interface FlowSpec { from: LL; to: LL[]; kind?: FlowKind; color?: string; at?: number }
const flowCache = new Map<string, [number, number][]>();
function flowPath(a: LL, b: LL, i: number): [number, number][] {
  const key = a.join() + '>' + b.join() + i; const c = flowCache.get(key); if (c) return c;
  const dx = b[0] - a[0], dy = b[1] - a[1]; const bend = (i % 2 ? -1 : 1) * (.18 + (i % 3) * .05);
  const P = smoothPath([proj(a[0], a[1]), proj((a[0] + b[0]) / 2 - dy * bend, (a[1] + b[1]) / 2 + dx * bend), proj(b[0], b[1])], 90); flowCache.set(key, P); return P;
}
export function drawFlows(ctx: Ctx, f: FlowSpec, col: string, t: number, t0: number, z: number) {
  const age = t - t0; if (age <= 0) return; const kind = f.kind ?? 'people';
  ctx.save(); ctx.lineCap = 'round';
  f.to.forEach((d, i) => {
    const P = flowPath(f.from, d, i); const st = i * .18; const reveal = easeIO(seg(age, st, st + 1.1)); if (reveal <= 0) return;
    const n = Math.max(2, Math.round(P.length * reveal));
    ctx.globalAlpha = .35; ctx.strokeStyle = col; ctx.lineWidth = 4 / z; ctx.setLineDash([2 / z, 10 / z]); ctx.beginPath(); P.slice(0, n).forEach((p, j) => j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.setLineDash([]);
    const N = 11; for (let q = 0; q < N; q++) { const u = ((age - st) * .32 + q / N) % 1; if (u > reveal || u < 0) continue; const p = P[Math.min(P.length - 1, Math.round(u * (P.length - 1)))]; const a = Math.min(1, u * 6, (1 - u) * 6);
      ctx.globalAlpha = a; ctx.fillStyle = col; const r = (kind === 'trade' ? 9 : 7.5) / z;
      if (kind === 'trade') { ctx.fillRect(p[0] - r, p[1] - r * .75, r * 2, r * 1.5); ctx.strokeStyle = MAPC.ink; ctx.lineWidth = 1.8 / z; ctx.strokeRect(p[0] - r, p[1] - r * .75, r * 2, r * 1.5); }
      else { ctx.globalAlpha = a * .35; ctx.beginPath(); ctx.arc(p[0], p[1], r * 2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill(); } }
    // tiba di tujuan: riak (penyebaran) atau titik tujuan
    const arr = age - st - 1.1; if (arr > 0) { const [x, y] = P[P.length - 1];
      if (kind === 'spread') { for (let r = 0; r < 2; r++) { const ph = (arr * .6 + r / 2) % 1; ctx.globalAlpha = (1 - ph) * .7; ctx.strokeStyle = col; ctx.lineWidth = 4 / z; ctx.beginPath(); ctx.arc(x, y, (12 + ph * 70) / z, 0, Math.PI * 2); ctx.stroke(); }
        const g = ctx.createRadialGradient(x, y, 0, x, y, 60 / z); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = Math.min(.55, arr); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 60 / z, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.globalAlpha = Math.min(1, arr * 3); ctx.fillStyle = col; ctx.strokeStyle = MAPC.ink; ctx.lineWidth = 2.5 / z; ctx.beginPath(); ctx.arc(x, y, 11 / z, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
  });
  // sumber
  const [sx, sy] = proj(f.from[0], f.from[1]); const pu = .5 + .5 * Math.sin(t * 4); ctx.globalAlpha = .6 + .3 * pu; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, sy, (15 + pu * 4) / z, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = MAPC.ink; ctx.lineWidth = 3 / z; ctx.stroke();
  ctx.restore();
}
/** tujuan bawaan saat "menyebar ke seluruh dunia" */
export const WORLD_DEST: LL[] = [[10, 50], [-95, 40], [-55, -12], [20, 2], [135, -25], [78, 22], [105, 33], [45, 25]];

// ===================================================================== siang–malam (ruang dunia)
let lights: [number, number][] | null = null;
export function drawNight(ctx: Ctx, view: [number, number, number, number], z: number, sunLon: number, k: number) {
  if (k <= 0) return; const decl = 14 * Math.PI / 180; const [vx0, vy0, vx1, vy1] = view;
  const lon0 = Math.max(-180, vx0 / U - 180 - 5), lon1 = Math.min(180, vx1 / U - 180 + 5);
  const curve = (dLat: number) => { const p = new Path2D(); let first = true; for (let lo = lon0; lo <= lon1 + .01; lo += Math.max(.25, (lon1 - lon0) / 160)) { const h = (lo - sunLon) * Math.PI / 180; const la = Math.atan(-Math.cos(h) / Math.tan(decl)) * 180 / Math.PI + dLat; const [x, y] = proj(lo, la); first ? p.moveTo(x, y) : p.lineTo(x, y); first = false; }
    const [xe] = proj(lon1, 0), [xs] = proj(lon0, 0); p.lineTo(xe, Math.max(vy1, (90 + 85) * U)); p.lineTo(xs, Math.max(vy1, (90 + 85) * U)); p.closePath(); return p; };
  ctx.save(); const col = MT.theme === 'tactical' ? '0,4,10' : '6,12,40';
  for (const [d, a] of [[4, .07], [3, .07], [2, .08], [1, .08], [0, .1], [-1, .08], [-2, .07]] as const) { ctx.fillStyle = `rgba(${col},${a * k * (MT.theme === 'modern' ? 1.6 : 1.9)})`; ctx.fill(curve(d)); }
  // lampu kota di sisi malam
  lights ??= cityPoints(); ctx.fillStyle = '#FFD877';
  for (const [lo, la] of lights) { const [x, y] = proj(lo, la); if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue; const h = (lo - sunLon) * Math.PI / 180; const cz = Math.sin(la * Math.PI / 180) * Math.sin(decl) + Math.cos(la * Math.PI / 180) * Math.cos(decl) * Math.cos(h); if (cz > -.05) continue;
    const a = clamp(-cz * 6, 0, 1) * k; ctx.globalAlpha = a * .35; ctx.beginPath(); ctx.arc(x, y, 14 / z, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, 4.5 / z, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// ===================================================================== cuaca (ruang layar)
export type Weather = 'rain' | 'snow' | 'drought' | 'haze';
export const WEATHERS: Weather[] = ['rain', 'snow', 'drought', 'haze'];
export function drawWeather(ctx: Ctx, kind: Weather, W: number, H: number, u: number, t: number, k: number) {
  if (k <= 0) return; ctx.save(); ctx.globalAlpha = k;
  if (kind === 'rain') {
    ctx.fillStyle = 'rgba(20,30,45,.28)'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { const x = ((i * 331 + t * 30) % (W + 700)) - 350, y = H * (.08 + .1 * (i % 3)); const g = ctx.createRadialGradient(x, y, 0, x, y, 340 * u); g.addColorStop(0, 'rgba(70,80,95,.55)'); g.addColorStop(1, 'rgba(70,80,95,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 380 * u, 150 * u, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(200,220,240,.55)'; ctx.lineWidth = 2.5 * u; ctx.beginPath();
    for (let i = 0; i < 160; i++) { const x0 = (i * 97.3) % W, sp = 1500 + (i % 7) * 120; const y = ((i * 53.1 + t * sp) % (H + 120)) - 60; const x = x0 - (y / H) * 80 * u; ctx.moveTo(x, y); ctx.lineTo(x - 10 * u, y + 46 * u); } ctx.stroke();
    const fl = (t * 1.7) % 4.3; if (fl < .12) { ctx.fillStyle = `rgba(255,255,255,${.35 * (1 - fl / .12)})`; ctx.fillRect(0, 0, W, H); }
  } else if (kind === 'snow') {
    ctx.fillStyle = 'rgba(230,240,250,.18)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 140; i++) { const sp = 60 + (i % 5) * 25; const y = ((i * 71.7 + t * sp) % (H + 40)) - 20; const x = (i * 113.9 + Math.sin(t * .9 + i) * 30 * u) % W; const r = (2.5 + (i % 4)) * u; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'drought') {
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(255,190,110,.55)'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    const sx = W * .82, sy = H * .1; const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 420 * u); g.addColorStop(0, 'rgba(255,240,180,.85)'); g.addColorStop(.25, 'rgba(255,200,90,.4)'); g.addColorStop(1, 'rgba(255,160,60,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,230,190,.22)'; ctx.lineWidth = 3 * u; for (let i = 0; i < 9; i++) { const y = H * (.25 + i * .08); ctx.beginPath(); for (let x = 0; x <= W; x += 20 * u) { const yy = y + Math.sin(x * .012 / u + t * 3 + i) * 6 * u; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
  } else if (kind === 'haze') {
    for (let i = 0; i < 7; i++) { const x = ((i * 271 + t * 18) % (W + 800)) - 400, y = H * (.1 + .13 * i); const g = ctx.createRadialGradient(x, y, 0, x, y, 420 * u); g.addColorStop(0, 'rgba(150,140,125,.5)'); g.addColorStop(1, 'rgba(150,140,125,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 480 * u, 200 * u, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(140,125,105,.25)'; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
export const WEATHER_RULES: [RegExp, Weather][] = [[/(salju|bersalju|musim dingin|badai salju|membeku)/i, 'snow'], [/(hujan|monsun|musim hujan|banjir bandang|curah hujan)/i, 'rain'],
  [/(kemarau|kekeringan|gelombang panas|panas terik|paceklik|gagal panen)/i, 'drought'], [/(kabut asap|asap tebal|kabut|polusi udara)/i, 'haze']];

// ===================================================================== penggaris jarak & hitungan perjalanan
/** jarak lingkaran besar (km) */
export function kmBetween(a: LL, b: LL) { const r = Math.PI / 180; const d = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(d))); }
export function pathKm(P: LL[]) { const S = smoothPath(P, 60) as LL[]; let s = 0; for (let i = 1; i < S.length; i++) s += kmBetween(S[i - 1], S[i]); return s; }
const fmtNum = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
/** batang skala (ruang layar) */
export function scaleBar(ctx: Ctx, x: number, y: number, u: number, z: number, lat: number, k: number) {
  if (k <= 0) return; const kmPerPx = 111.32 * Math.cos(lat * Math.PI / 180) / (z * U); const want = 220 * u * kmPerPx; const e = Math.pow(10, Math.floor(Math.log10(want))); const nice = [1, 2, 5, 10].map(v => v * e).reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a); const L = nice / kmPerPx;
  ctx.save(); ctx.globalAlpha *= k; const ink = MT.theme === 'tactical' ? '#9FF3D6' : MT.theme === 'modern' ? '#1F2D3A' : MAPC.ink; const bg = MT.theme === 'tactical' ? '#06121A' : '#FFFFFF';
  ctx.fillStyle = ink; ctx.fillRect(x, y, L / 2, 10 * u); ctx.fillStyle = bg; ctx.fillRect(x + L / 2, y, L / 2, 10 * u); ctx.strokeStyle = ink; ctx.lineWidth = 2.5 * u; ctx.strokeRect(x, y, L, 10 * u);
  ctx.font = `700 ${24 * u}px ${MT.font}`; ctx.fillStyle = ink; ctx.textBaseline = 'bottom'; ctx.textAlign = 'left'; ctx.fillText('0', x - 6 * u, y - 4 * u); ctx.textAlign = 'right'; ctx.fillText(fmtNum(nice) + ' km', x + L + 10 * u, y - 4 * u);
  ctx.restore();
}
/** tag jarak / hari di ujung rute (ruang layar) */
export function routeTag(ctx: Ctx, X: number, Y: number, u: number, lines: string[], k: number, W: number) {
  if (k <= 0 || !lines.length) return; ctx.save(); ctx.globalAlpha *= k; ctx.font = `700 ${36 * u}px ${MT.font}`; const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 38 * u, h = lines.length * 44 * u + 16 * u;
  const x = clamp(X - w / 2, 20 * u, W - w - 20 * u), y = Y;
  ctx.fillStyle = MT.theme === 'tactical' ? 'rgba(4,16,22,.9)' : MT.theme === 'modern' ? 'rgba(31,45,58,.9)' : 'rgba(94,66,36,.92)'; ctx.beginPath(); (ctx as any).roundRect(x, y, w, h, 10 * u); ctx.fill();
  ctx.fillStyle = MT.theme === 'tactical' ? '#C8FFF0' : '#FFF6E2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y + 8 * u + 22 * u + i * 44 * u));
  ctx.restore();
}
export const fmtKm = (n: number) => '± ' + fmtNum(n >= 100 ? Math.round(n / 10) * 10 : n) + ' km';

// ===================================================================== pengepungan (ruang dunia + layar)
export function siegeGround(ctx: Ctx, x: number, y: number, z: number, age: number, k: number, col: string) {
  if (age < 0) return; const r = (230 - 70 * easeIO(seg(age, 0, 3))) / z; ctx.save(); ctx.globalAlpha *= k;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(180,40,20,.35)'); g.addColorStop(1, 'rgba(180,40,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 8 / z; ctx.setLineDash([24 / z, 14 / z]); ctx.lineDashOffset = -age * 40 / z; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}
/** tenda & prajurit melingkari kota (ruang layar); R = jari-jari layar */
export function siegeSprite(ctx: Ctx, X: number, Y: number, s: number, age: number, k: number, col: string, R: number) {
  if (age < 0 || k <= 0) return; ctx.save(); ctx.globalAlpha *= k; const O = MT.theme === 'tactical' ? '#06121A' : '#2E2015';
  const n = 9; const items: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .3; const ap = Math.min(1, Math.max(0, (age - i * .08) / .4)); if (ap <= 0) continue; items.push([X + Math.cos(a) * R, Y + Math.sin(a) * R * .62, ap]); }
  items.sort((p, q) => p[1] - q[1]);
  items.forEach(([x, y, ap], i) => { ctx.save(); ctx.translate(x, y); ctx.scale(s * ap, s * ap); ctx.lineJoin = 'round'; ctx.strokeStyle = O; ctx.lineWidth = 4;
    if (i % 3 === 1) { const sw = Math.sin(age * 8 + i) * 4; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-5 + sw, 12); ctx.moveTo(0, -10); ctx.lineTo(5 - sw, 12); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); (ctx as any).roundRect(-8, -32, 16, 24, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#F2D6B3'; ctx.beginPath(); ctx.arc(0, -40, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(9, -30); ctx.lineTo(16, -56); ctx.stroke(); }
    else { ctx.fillStyle = i % 2 ? '#E9DCC0' : '#D8C49C'; ctx.beginPath(); ctx.moveTo(-26, 8); ctx.lineTo(0, -30); ctx.lineTo(26, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = O; ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(0, -8); ctx.lineTo(6, 8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -46); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(16 + Math.sin(age * 6 + i) * 3, -41); ctx.lineTo(0, -36); ctx.closePath(); ctx.fill(); }
    ctx.restore(); });
  // asap dari kota yang dikepung
  for (let i = 0; i < 5; i++) { const ph = (age * .45 + i / 5) % 1; ctx.globalAlpha = (1 - ph) * .55 * k; ctx.fillStyle = 'rgba(80,70,60,.8)'; ctx.beginPath(); ctx.arc(X + Math.sin(i * 2.1 + age) * 14 * s, Y - 30 * s - ph * 150 * s, (16 + ph * 34) * s, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
export { DETAIL_SPAN };

/** garis sapu peta sebelum-sesudah: kiri = sesudah (tahun b), kanan = sebelum (tahun a) */
export function swipeBar(ctx: Ctx, x: number, W: number, H: number, u: number, vert: boolean, a: string, b: string, k: number) {
  if (k <= 0) return; const ink = MT.theme === 'tactical' ? '#9FF3D6' : MT.theme === 'modern' ? '#E5484D' : '#7A4A22';
  const halo = MT.theme === 'tactical' ? 'rgba(4,16,22,.82)' : MT.theme === 'modern' ? 'rgba(255,255,255,.9)' : 'rgba(242,230,200,.92)';
  ctx.save(); ctx.globalAlpha *= k;
  const g = ctx.createLinearGradient(x - 40 * u, 0, x + 40 * u, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, MT.theme === 'tactical' ? 'rgba(159,243,214,.35)' : 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 40 * u, 0, 80 * u, H);
  ctx.strokeStyle = ink; ctx.lineWidth = 5 * u; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  const y = vert ? H * .2 : H * .26; const fs = 34 * u; ctx.font = `700 ${fs}px ${MT.font}`; ctx.textBaseline = 'middle';
  const tag = (tx: string, right: boolean) => { const w = ctx.measureText(tx).width + 30 * u; const x0 = right ? x + 14 * u : x - 14 * u - w;
    ctx.fillStyle = halo; ctx.beginPath(); (ctx as any).roundRect(x0, y - fs * .8, w, fs * 1.6, 10 * u); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.5 * u; ctx.stroke();
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.fillText(tx, x0 + w / 2, y + 1 * u); };
  if (x > 160 * u) tag(b, false); if (x < W - 160 * u) tag(a, true);
  ctx.beginPath(); ctx.arc(x, y + fs * 1.6, 14 * u, 0, Math.PI * 2); ctx.fillStyle = ink; ctx.fill();
  ctx.fillStyle = halo; ctx.beginPath(); ctx.moveTo(x - 7 * u, y + fs * 1.6 - 6 * u); ctx.lineTo(x - 7 * u, y + fs * 1.6 + 6 * u); ctx.lineTo(x - 13 * u, y + fs * 1.6); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 7 * u, y + fs * 1.6 - 6 * u); ctx.lineTo(x + 7 * u, y + fs * 1.6 + 6 * u); ctx.lineTo(x + 13 * u, y + fs * 1.6); ctx.fill();
  ctx.restore();
}

/** tiang data 3D berdiri di atas peta (dari titik dasar x,y); tinggi h, warna col, angka di puncak */
export function dataBar(ctx: Ctx, x: number, y: number, h: number, w: number, col: string, text: string, u: number, k: number) {
  if (k <= 0 || h <= 0) return; const d = w * .45; // kedalaman sisi
  const shade = (c: string, f: number) => mix(c, f < 0 ? '#000000' : '#ffffff', Math.abs(f));
  ctx.save(); ctx.globalAlpha *= Math.min(1, k * 2); ctx.lineJoin = 'round';
  // bayangan di peta
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x + d * .6, y, w * .9, w * .32, 0, 0, Math.PI * 2); ctx.fill();
  const x0 = x - w / 2, top = y - h; const edge = MT.theme === 'tactical' ? 'rgba(159,243,214,.9)' : 'rgba(40,28,16,.55)';
  ctx.lineWidth = 1.6 * u; ctx.strokeStyle = edge;
  ctx.fillStyle = shade(col, -.28); ctx.beginPath(); ctx.moveTo(x0 + w, y); ctx.lineTo(x0 + w + d, y - d * .55); ctx.lineTo(x0 + w + d, top - d * .55); ctx.lineTo(x0 + w, top); ctx.closePath(); ctx.fill(); ctx.stroke();
  const gr = ctx.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, shade(col, .12)); gr.addColorStop(1, col); ctx.fillStyle = gr; ctx.fillRect(x0, top, w, h); ctx.strokeRect(x0, top, w, h);
  ctx.fillStyle = shade(col, .3); ctx.beginPath(); ctx.moveTo(x0, top); ctx.lineTo(x0 + d, top - d * .55); ctx.lineTo(x0 + w + d, top - d * .55); ctx.lineTo(x0 + w, top); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (text) { const fs = 26 * u; ctx.font = `700 ${fs}px ${MT.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; const tw = ctx.measureText(text).width + 16 * u;
    const ty = top - d * .55 - 8 * u; ctx.fillStyle = MT.theme === 'tactical' ? 'rgba(4,16,22,.85)' : 'rgba(255,255,255,.92)'; ctx.beginPath(); (ctx as any).roundRect(x + d / 2 - tw / 2, ty - fs * 1.15, tw, fs * 1.25, 6 * u); ctx.fill();
    ctx.fillStyle = MT.theme === 'tactical' ? '#9FF3D6' : '#1d1a16'; ctx.fillText(text, x + d / 2, ty); }
  ctx.restore();
}
