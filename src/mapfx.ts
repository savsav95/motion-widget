/**
 * Efek tambahan gaya Peta: tema (kuno / taktis / modern), bola dunia pembuka, peta miring 3D,
 * panah serangan, wilayah meluas, efek kejadian (perang, ledakan, tsunami, gempa, badai, api, radar, gunung meletus),
 * hiasan alam (gunung, sungai, nama laut), kota bergambar, kartu info angka, dan layar perbandingan dua negara.
 */
import { feature } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import { Ctx } from './core';
import { MAPC, HL_COLORS, U, proj, smoothPath, findCountry, getCountries, getDetail, getProvinces } from './map';

// ===================================================================== tema
export type MapTheme = 'vintage' | 'tactical' | 'modern';
export const MAP_THEMES: MapTheme[] = ['vintage', 'tactical', 'modern'];
const BASE = { ...MAPC }; const BASE_HL = { ...HL_COLORS };
/** warna & huruf tema aktif (ruang layar & dunia) */
export const MT = { theme: 'vintage' as MapTheme, grid: 'rgba(94,66,36,.18)', coast: '#F2E6C8', font: '"Cinzel", Georgia, serif', text: '#5E4224', labelBg: 'rgba(242,230,200,.9)', river: 'rgba(80,110,140,.55)', mount: '#8A6A42' };
export function setMapTheme(th: MapTheme | undefined) {
  const k: MapTheme = th && MAP_THEMES.includes(th) ? th : 'vintage'; MT.theme = k;
  Object.assign(MAPC, BASE); Object.assign(HL_COLORS, BASE_HL);
  if (k === 'vintage') Object.assign(MT, { grid: 'rgba(94,66,36,.18)', coast: '#F2E6C8', font: '"Cinzel", Georgia, serif', text: '#5E4224', labelBg: 'rgba(242,230,200,.9)', river: 'rgba(80,110,140,.55)', mount: '#8A6A42' });
  if (k === 'tactical') {
    Object.assign(MAPC, { sea: '#08161F', sea2: '#0C2230', land: '#12313A', land2: '#1A4350', ink: '#9FF3D6', ink2: '#2E8C7C', halo: '#06121A' });
    Object.assign(HL_COLORS, { red: '#FF4B4B', blue: '#4DA6FF', green: '#3FE58A', gold: '#FFC23D', purple: '#B57BFF', orange: '#FF8C38', black: '#DDE7EA' });
    Object.assign(MT, { grid: 'rgba(110,240,200,.10)', coast: '#1E6A64', font: '"B612 Mono", "DM Mono", monospace', text: '#C8FFF0', labelBg: 'rgba(4,16,22,.85)', river: 'rgba(90,200,220,.45)', mount: '#3FA894' });
  }
  if (k === 'modern') {
    Object.assign(MAPC, { sea: '#A8D5EE', sea2: '#8CC4E6', land: '#E9E4D2', land2: '#D9D2B8', ink: '#1F2D3A', ink2: '#FFFFFF', halo: '#FFFFFF' });
    Object.assign(HL_COLORS, { red: '#E5484D', blue: '#2F6FEB', green: '#2FA463', gold: '#E9A524', purple: '#8E4EC6', orange: '#F07A1A', black: '#1F2D3A' });
    Object.assign(MT, { grid: 'rgba(255,255,255,.28)', coast: '#D7EEF9', font: '"Outfit", "Jost", sans-serif', text: '#1F2D3A', labelBg: 'rgba(255,255,255,.92)', river: 'rgba(60,140,210,.7)', mount: '#A89878' });
  }
  MAPC.grid = MT.grid; MAPC.coast = MT.coast; MAPC.font = MT.font;
}
/** tebak tema dari naskah: perang modern/berita → taktis, perjalanan/geografi masa kini → modern, sejarah → kuno */
export function guessMapTheme(text: string, years: number[]): MapTheme {
  const s = text.toLowerCase();
  if (/(rudal|drone|nuklir|nato|militer|tank|jet tempur|kapal induk|serangan udara|misil|intelijen|perang dingin|perang dunia ii|operasi militer|pasukan khusus|konflik|gencatan senjata)/.test(s) || years.some(y => y >= 1939)) {
    if (/(rudal|drone|nuklir|nato|militer|tank|jet|misil|serangan|perang|konflik|pasukan|tentara|invasi|operasi)/.test(s)) return 'tactical';
    return 'modern';
  }
  if (years.some(y => y >= 1990) || /(wisata|liburan|penerbangan|pesawat|maskapai|backpacker|traveling|ekonomi|ekspor|impor|penduduk|iklim|cuaca|banjir|gempa|tsunami|pariwisata)/.test(s)) return 'modern';
  return 'vintage';
}

// ===================================================================== peta miring (3D)
/** kekuatan kemiringan: kt = lebar baris paling atas (relatif), a = pemampatan baris atas */
export const TILT = { kt: .74, a: .3 };
const kAt = (s: number, f: number) => 1 - (1 - TILT.kt) * f * (1 - s);
const gOf = (s: number, f: number) => s + TILT.a * f * s * (1 - s);
/** lebar kanvas sumber yang dibutuhkan agar baris atas tetap terisi */
export const tiltSrcW = (W: number, f: number) => Math.ceil(W / kAt(0, f)) + 4;
/** gambar kanvas datar src (lebar Ws, offset kiri ox) ke layar sebagai bidang miring */
export function tiltWarp(ctx: Ctx, src: any, W: number, H: number, ox: number, f: number) {
  const N = 90;
  for (let i = 0; i < N; i++) {
    const s0 = i / N, s1 = (i + 1) / N; const y0 = s0 * H, y1 = s1 * H;
    const v0 = gOf(s0, f) * H, v1 = gOf(s1, f) * H; const k = kAt((s0 + s1) / 2, f);
    const sw = W / k; const sx = ox + W / 2 - sw / 2;
    ctx.drawImage(src, sx, v0, sw, Math.max(1, v1 - v0), 0, Math.floor(y0), W, Math.ceil(y1 - y0) + 1);
  }
  // kabut tipis di kejauhan (atas)
  const g = ctx.createLinearGradient(0, 0, 0, H * .32); const hz = MT.theme === 'tactical' ? '6,18,26' : MT.theme === 'modern' ? '235,245,252' : '232,215,176';
  g.addColorStop(0, `rgba(${hz},${.55 * f})`); g.addColorStop(1, `rgba(${hz},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * .32);
}
/** titik di kanvas datar (koordinat layar tanpa miring) → titik di layar miring + skala */
export function tiltFwd(x: number, y: number, W: number, H: number, f: number): [number, number, number] {
  if (f <= 0) return [x, y, 1];
  const a = TILT.a * f; const v = y / H; let s: number;
  if (a < 1e-4) s = v; else { const b = 1 + a, d = b * b - 4 * a * v; s = (b - Math.sqrt(Math.max(0, d))) / (2 * a); }
  const k = kAt(s, f); return [W / 2 + (x - W / 2) * k, s * H, k];
}

// ===================================================================== bola dunia pembuka
let rings: [number, number][][] | null = null;
function globeRings() {
  if (rings) return rings; rings = [];
  const fc: any = feature(world as any, (world as any).objects.countries);
  for (const f of fc.features) { if (!f.geometry) continue; const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; for (const p of polys) rings.push(p[0]); }
  return rings;
}
/** bola dunia ortografis berpusat [lon0, lat0], jari-jari R (layar) */
export function drawGlobe(ctx: Ctx, cx: number, cy: number, R: number, lon0: number, lat0: number, t: number) {
  const D = Math.PI / 180; const sl = Math.sin(lat0 * D), cl = Math.cos(lat0 * D);
  const P = (lon: number, lat: number): [number, number, boolean] => {
    const l = (lon - lon0) * D, p = lat * D; const cp = Math.cos(p);
    const x = cp * Math.sin(l), y = cl * Math.sin(p) - sl * cp * Math.cos(l), c = sl * Math.sin(p) + cl * cp * Math.cos(l);
    if (c >= 0) return [cx + R * x, cy - R * y, true]; const n = Math.hypot(x, y) || 1; return [cx + R * x / n, cy - R * y / n, false];
  };
  ctx.save();
  // cahaya atmosfer
  const gl = ctx.createRadialGradient(cx, cy, R * .95, cx, cy, R * 1.18); const atm = MT.theme === 'tactical' ? '63,229,170' : MT.theme === 'modern' ? '120,190,255' : '201,146,46';
  gl.addColorStop(0, `rgba(${atm},.45)`); gl.addColorStop(1, `rgba(${atm},0)`); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2); ctx.fill();
  const sg = ctx.createRadialGradient(cx - R * .35, cy - R * .35, R * .1, cx, cy, R); sg.addColorStop(0, MAPC.sea); sg.addColorStop(1, MAPC.sea2);
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  // garis lintang-bujur
  ctx.strokeStyle = MT.grid; ctx.lineWidth = Math.max(1, R / 300);
  for (let lo = -180; lo < 180; lo += 20) { ctx.beginPath(); let on = false; for (let la = -80; la <= 80; la += 5) { const [x, y, v] = P(lo, la); if (v) { on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } else on = false; } ctx.stroke(); }
  for (let la = -60; la <= 60; la += 20) { ctx.beginPath(); let on = false; for (let lo = -180; lo <= 180; lo += 5) { const [x, y, v] = P(lo, la); if (v) { on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } else on = false; } ctx.stroke(); }
  // daratan
  ctx.fillStyle = MAPC.land; ctx.strokeStyle = MAPC.ink2; ctx.lineWidth = Math.max(1, R / 380); ctx.lineJoin = 'round';
  const path = new Path2D();
  for (const r of globeRings()) { let any = false; for (const [lo, la] of r) { if (P(lo, la)[2]) { any = true; break; } } if (!any) continue;
    r.forEach(([lo, la], i) => { const [x, y] = P(lo, la); i ? path.lineTo(x, y) : path.moveTo(x, y); }); path.closePath(); }
  ctx.fill(path); ctx.stroke(path);
  // bayangan bola (sisi gelap)
  const sh = ctx.createRadialGradient(cx - R * .4, cy - R * .45, R * .2, cx, cy, R * 1.05); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.42)');
  ctx.fillStyle = sh; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.restore();
  ctx.strokeStyle = MAPC.ink; ctx.lineWidth = Math.max(2, R / 160); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  ctx.restore(); void t;
}
/** latar di belakang bola dunia */
export function globeBackdrop(ctx: Ctx, W: number, H: number, t: number) {
  if (MT.theme === 'vintage') { ctx.fillStyle = '#E3CFA2'; ctx.fillRect(0, 0, W, H); return; }
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, MT.theme === 'tactical' ? '#020A0F' : '#0B1A33'); g.addColorStop(1, MT.theme === 'tactical' ? '#061820' : '#16305A');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 140; i++) { const x = (Math.sin(i * 91.7) * .5 + .5) * W, y = (Math.sin(i * 37.3 + 2) * .5 + .5) * H; ctx.globalAlpha = .25 + .5 * (.5 + .5 * Math.sin(t * 2 + i)); ctx.fillRect(x, y, 2.2, 2.2); }
  ctx.globalAlpha = 1;
}

// ===================================================================== label & pin (ruang layar)
const easeIO = (k: number) => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
/** kotak label yang sudah digambar di bingkai ini (agar label tidak saling menimpa) */
let placed: [number, number, number, number][] = [];
export function resetLabels(keep: [number, number, number, number][] = []) { placed = keep.slice(); }
export function labelS(ctx: Ctx, text: string, X: number, Y: number, s: number, big: boolean, k: number, W: number) {
  if (k <= 0) return; const size = (big ? 62 : 42) * s; const [main, sub] = text.split('|'); const tx = main.toUpperCase();
  // cari tempat kosong: tetap, turun, naik, turun lagi
  { ctx.save(); ctx.font = `700 ${size}px ${MT.font}`; const w0 = Math.min(ctx.measureText(tx).width, W - 60) + size * .9; ctx.restore(); const h0 = size * 1.35 + (sub ? size * .7 : 0); const xc = Math.min(Math.max(X, w0 / 2 + 30), W - w0 / 2 - 30);
    const hit = (y: number) => placed.some(b => xc - w0 / 2 < b[2] && xc + w0 / 2 > b[0] && y - h0 / 2 < b[3] && y + h0 / 2 > b[1]);
    const dy = [0, size * 1.25, -size * 1.25, size * 2.5].find(d => !hit(Y + d)) ?? 0; Y += dy; placed.push([xc - w0 / 2, Y - h0 / 2, xc + w0 / 2, Y + h0 / 2]); }
  if (sub) { // baris kedua kecil, mis. "(kini Jakarta)"
    ctx.save(); ctx.globalAlpha *= Math.min(1, k) * .9; ctx.font = `italic 700 ${size * .62}px ${MT.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const sy = Y + size * .82;
    const w2 = ctx.measureText(sub).width; const X2 = Math.min(Math.max(X, w2 / 2 + 30), W - w2 / 2 - 30);
    ctx.lineJoin = 'round'; ctx.lineWidth = 7 * s; ctx.strokeStyle = MT.theme === 'vintage' ? MT.labelBg : 'rgba(0,0,0,.55)'; ctx.strokeText(sub, X2, sy); ctx.fillStyle = MT.theme === 'vintage' ? MAPC.ink : '#FFFFFF'; ctx.fillText(sub, X2, sy); ctx.restore();
  }
  ctx.save(); ctx.globalAlpha *= Math.min(1, k); ctx.font = `700 ${size}px ${MT.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let w = ctx.measureText(tx).width; const pad = 30; if (w > W - pad * 2) { const f = (W - pad * 2) / w; ctx.font = `700 ${size * f}px ${MT.font}`; w *= f; }
  X = Math.min(Math.max(X, w / 2 + pad), W - w / 2 - pad); const y = MT.theme === 'vintage' ? Y : Y + (1 - Math.min(1, k)) * 14 * s;
  if (MT.theme === 'vintage') { // tinta: nama tertulis dari kiri ke kanan
    if (k < 1) { ctx.globalAlpha /= Math.min(1, k); ctx.globalAlpha *= Math.min(1, k * 3); const wx = X - w / 2 - 12 * s; ctx.beginPath(); ctx.rect(wx, y - size, (w + 24 * s) * easeIO(k), size * 2); ctx.clip(); }
    ctx.lineJoin = 'round'; ctx.lineWidth = 10 * s; ctx.strokeStyle = MT.labelBg; ctx.strokeText(tx, X, y); ctx.fillStyle = MAPC.ink; ctx.fillText(tx, X, y); }
  else { const h = size * 1.35, bw = w + size * .9; ctx.fillStyle = MT.labelBg; ctx.beginPath(); (ctx as any).roundRect(X - bw / 2, y - h / 2, bw, h, MT.theme === 'tactical' ? 2 : h / 2); ctx.fill();
    if (MT.theme === 'tactical') { ctx.strokeStyle = MAPC.ink; ctx.lineWidth = 2 * s; ctx.stroke(); }
    ctx.fillStyle = MT.text; ctx.fillText(tx, X, y + size * .04); }
  ctx.restore();
}
/** penanda kota: titik berdenyut + ikon (kota/istana/pin) */
export function cityPin(ctx: Ctx, X: number, Y: number, s: number, kk: number, age: number, kind: 'city' | 'castle' | 'pin', col: string) {
  if (kk <= 0) return; ctx.save(); ctx.translate(X, Y); ctx.scale(s, s);
  for (let n = 0; n < 3; n++) { const ph = (age * .7 + n / 3) % 1; if (age < 0) continue; ctx.globalAlpha = (1 - ph) * .65 * Math.min(1, kk); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 14 + ph * 90, (14 + ph * 90) * .55, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.scale(kk, kk); const O = MT.theme === 'tactical' ? '#06121A' : '#2E2015';
  ctx.fillStyle = 'rgba(30,20,10,.28)'; ctx.beginPath(); ctx.ellipse(6, 4, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineJoin = 'round'; ctx.strokeStyle = O; ctx.lineWidth = 5;
  if (kind === 'castle') {
    ctx.fillStyle = MT.theme === 'tactical' ? '#2E8C7C' : '#C8A06A'; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-36, -46); for (let i = 0; i < 5; i++) { const x = -36 + i * 18; ctx.lineTo(x, -58); ctx.lineTo(x + 9, -58); ctx.lineTo(x + 9, -46); ctx.lineTo(x + 18, -46); } ctx.lineTo(36, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-12, -58); ctx.lineTo(-12, -92); ctx.lineTo(12, -92); ctx.lineTo(12, -58); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-16, -92); ctx.lineTo(0, -112); ctx.lineTo(16, -92); ctx.closePath(); ctx.fillStyle = O; ctx.fill();
    ctx.fillStyle = O; ctx.beginPath(); ctx.arc(0, -14, 10, Math.PI, 0); ctx.lineTo(10, 0); ctx.lineTo(-10, 0); ctx.fill();
  } else if (kind === 'city') {
    const B = [[-38, 30, 34], [-10, 22, 64], [14, 26, 46], [-24, 18, 50]] as const; const cs = MT.theme === 'tactical' ? ['#1E5F58', '#2E8C7C'] : MT.theme === 'modern' ? ['#9FB3C8', '#C9D6E3'] : ['#B8945E', '#D6BC88'];
    for (const [x, w, h] of B) { ctx.fillStyle = cs[(x & 1) ? 0 : 1]; ctx.beginPath(); ctx.rect(x, -h, w, h); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,235,170,.8)'; for (let yy = -h + 10; yy < -8; yy += 14) for (let xx = x + 6; xx < x + w - 6; xx += 10) ctx.fillRect(xx, yy, 4, 6); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    const b = 1 + .06 * Math.sin(age * 5); ctx.scale(b, b);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-14, -30, -34, -48, -34, -74); ctx.arc(0, -74, 34, Math.PI, 0); ctx.bezierCurveTo(34, -48, 14, -30, 0, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = MAPC.halo; ctx.beginPath(); ctx.arc(0, -74, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// ===================================================================== panah serangan (ruang dunia)
/** panah tebal melengkung yang tumbuh sepanjang jalur (pts = titik dunia), lebar w dunia */
export function attackArrow(ctx: Ctx, pts: [number, number][], kk: number, col: string, w: number, z: number) {
  const n = Math.max(3, Math.round(pts.length * kk)); const P = pts.slice(0, n); if (P.length < 3) return;
  const L: [number, number][] = [], R: [number, number][] = []; const head = w * 1.9, hl = w * 2.2;
  // potong ujung untuk kepala panah
  let acc = 0, cut = P.length - 1; for (let i = P.length - 1; i > 0; i--) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (acc >= hl) { cut = i; break; } }
  const body = P.slice(0, Math.max(2, cut + 1));
  body.forEach((p, i) => { const q = body[Math.min(body.length - 1, i + 1)], o = body[Math.max(0, i - 1)]; const a = Math.atan2(q[1] - o[1], q[0] - o[0]) + Math.PI / 2; const ww = w * (.45 + .55 * i / Math.max(1, body.length - 1)) / 2; L.push([p[0] + Math.cos(a) * ww, p[1] + Math.sin(a) * ww]); R.push([p[0] - Math.cos(a) * ww, p[1] - Math.sin(a) * ww]); });
  const tip = P[P.length - 1], b = body[body.length - 1]; const a = Math.atan2(tip[1] - b[1], tip[0] - b[0]) + Math.PI / 2;
  ctx.save(); ctx.beginPath(); L.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  ctx.lineTo(b[0] + Math.cos(a) * head / 2, b[1] + Math.sin(a) * head / 2); ctx.lineTo(tip[0], tip[1]); ctx.lineTo(b[0] - Math.cos(a) * head / 2, b[1] - Math.sin(a) * head / 2);
  for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath();
  ctx.fillStyle = 'rgba(20,10,5,.25)'; ctx.save(); ctx.translate(8 / z, 10 / z); ctx.fill(); ctx.restore();
  ctx.globalAlpha = .82; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = MT.theme === 'tactical' ? '#E9FFF7' : MAPC.ink; ctx.lineWidth = 4 / z; ctx.lineJoin = 'round'; ctx.stroke();
  // garis kilau di tengah
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = w * .12; ctx.lineCap = 'round'; ctx.beginPath(); body.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  ctx.restore();
}

// ===================================================================== wilayah kerajaan (perkiraan kasar, untuk animasi meluas)
export interface Empire { name: string; region?: [number, number][]; /** kerajaan kolonial: daftar negara jajahan (meluas satu per satu dari benih) */ countries?: string[]; seed?: [number, number] }
export const EMPIRES: Record<string, Empire> = {
  majapahit: { name: 'Majapahit', region: [[95, 5.5], [100, 6.5], [104, 2], [109, 2], [114, 7], [119, 6], [125, 2], [131, -1], [134, -4], [131, -8.5], [124, -10.5], [116, -9.2], [106, -7.6], [101, -4], [95, 2]] },
  sriwijaya: { name: 'Sriwijaya', region: [[95.5, 5.5], [99, 7.5], [101, 13], [104, 9], [104.5, 1.5], [107, -3], [107, -7], [104, -6], [101, -3.5], [97, 0.5]] },
  mongol: { name: 'Kekaisaran Mongol', region: [[28, 50], [40, 56], [60, 58], [90, 56], [110, 54], [130, 50], [130, 40], [122, 30], [118, 22], [105, 22], [95, 28], [80, 32], [68, 30], [58, 26], [48, 30], [40, 36], [36, 40], [30, 46]] },
  romawi: { name: 'Kekaisaran Romawi', region: [[-9, 43], [-5, 50], [0, 55], [2, 51], [7, 50], [15, 48], [22, 46], [30, 46], [40, 42], [44, 38], [40, 32], [35, 29], [32, 24], [25, 31], [15, 32], [10, 35], [0, 35], [-8, 34], [-10, 37]] },
  utsmani: { name: 'Kesultanan Utsmani', region: [[14, 45], [22, 48], [30, 47], [37, 45], [42, 42], [47, 38], [48, 30], [44, 23], [42, 14], [38, 18], [33, 28], [27, 31], [20, 31], [11, 32], [8, 36], [12, 38], [18, 40]] },
  mataram: { name: 'Mataram', region: [[106.5, -6], [109, -6.6], [112, -6.6], [114.5, -7.6], [114.4, -8.6], [111, -8.3], [108, -7.9], [106, -7.3]] },
  demak: { name: 'Kesultanan Demak', region: [[105.8, -5.8], [108.5, -6.2], [111, -6.3], [113.5, -6.8], [114.6, -7.8], [113, -8.3], [110.5, -8], [108, -7.5], [106, -6.8], [104.5, -5.5], [105, -4.5], [106.3, -2.5], [107, -3.2]] },
  pasai: { name: 'Samudera Pasai', region: [[96.3, 5.4], [97.6, 5.3], [98.4, 4.4], [97.8, 3.5], [96.8, 4.2], [95.8, 4.6]] },
  aceh: { name: 'Kesultanan Aceh', region: [[95, 5.8], [97.5, 5.3], [99.5, 3.8], [101.5, 2.2], [103.3, 1.4], [104, 2.4], [102.8, 4.5], [100.4, 6.5], [99.6, 4.6], [98.4, 3], [96.5, 3.4], [95, 4.8]] },
  gowa: { name: 'Kesultanan Gowa', region: [[118.8, -2.8], [120.5, -2.6], [121.6, -4], [123.5, -5.5], [123, -6.5], [120.6, -6.2], [119.3, -5.6], [118.6, -4.2]] },
  ternate: { name: 'Kesultanan Ternate', region: [[124.5, 1.8], [126.5, 2.4], [128.5, 2.2], [129, 0], [128.5, -2.5], [127, -3.8], [125, -2.5], [124, -1], [123.3, .5]] },
  voc: { name: 'VOC / Hindia Belanda', countries: ['Indonesia', 'Sri Lanka', 'South Africa', 'Malaysia'], seed: [5, 52.2] },
  inggris: { name: 'Kerajaan Britania Raya', countries: ['United Kingdom', 'Ireland', 'Canada', 'India', 'Pakistan', 'Bangladesh', 'Myanmar', 'Sri Lanka', 'Malaysia', 'Australia', 'New Zealand', 'South Africa', 'Egypt', 'Sudan', 'Kenya', 'Uganda', 'Tanzania', 'Nigeria', 'Ghana', 'Zimbabwe', 'Zambia', 'Iraq', 'Jordan', 'Israel'], seed: [-1, 52] },
  spanyol: { name: 'Kekaisaran Spanyol', countries: ['Spain', 'Mexico', 'Guatemala', 'Honduras', 'Nicaragua', 'Cuba', 'Venezuela', 'Colombia', 'Ecuador', 'Peru', 'Bolivia', 'Chile', 'Argentina', 'Paraguay', 'Uruguay', 'Philippines'], seed: [-3.7, 40.4] },
  portugis: { name: 'Kekaisaran Portugis', countries: ['Portugal', 'Brazil', 'Angola', 'Mozambique', 'Guinea-Bissau', 'Timor-Leste'], seed: [-9.1, 38.7] },
  prancis: { name: 'Kolonial Prancis', countries: ['France', 'Algeria', 'Morocco', 'Tunisia', 'Mauritania', 'Senegal', 'Mali', 'Niger', 'Chad', 'Guinea', "Côte d'Ivoire", 'Burkina Faso', 'Central African Rep.', 'Congo', 'Gabon', 'Cameroon', 'Madagascar', 'Vietnam', 'Laos', 'Cambodia'], seed: [2.35, 48.85] },
};
export const EMPIRE_RE = /\b(majapahit|sriwijaya|mongol|romawi|roma kuno|utsmani|ottoman|turki usmani|mataram|demak|samudera pasai|samudra pasai|kesultanan aceh|gowa|ternate|voc|hindia belanda|kolonial belanda|penjajahan belanda|penjajah belanda|britania raya|imperium britania|kekaisaran inggris|kolonial inggris|penjajahan inggris|jajahan inggris|kekaisaran spanyol|kolonial spanyol|penjajahan spanyol|jajahan spanyol|kekaisaran portugis|kolonial portugis|penjajahan portugis|jajahan portugis|kolonial prancis|penjajahan prancis|jajahan prancis)\b/i;
export function empireKey(text: string): string | undefined {
  const m = EMPIRE_RE.exec(text); if (!m) return; const s = m[1].toLowerCase();
  if (s === 'roma kuno') return 'romawi'; if (/ottoman|usmani/.test(s)) return 'utsmani'; if (/pasai/.test(s)) return 'pasai'; if (/aceh/.test(s)) return 'aceh';
  if (/voc|belanda/.test(s)) return 'voc'; if (/inggris|britania/.test(s)) return 'inggris'; if (/spanyol/.test(s)) return 'spanyol'; if (/portugis/.test(s)) return 'portugis'; if (/prancis/.test(s)) return 'prancis';
  return s;
}
let landPath: Path2D | null = null, landPathD: Path2D | null = null;
/** seluruh daratan (untuk memotong wilayah kerajaan agar hanya di darat) */
export function landClip(detailed = false): Path2D {
  if (detailed) { if (landPathD) return landPathD; const p = new Path2D(); for (const c of getDetail()) if (c.name !== 'Indonesia') p.addPath(c.path); for (const c of getProvinces()) p.addPath(c.path); return landPathD = p; }
  if (landPath) return landPath; const p = new Path2D(); for (const c of getCountries()) p.addPath(c.path); return landPath = p; }
/** lingkaran bergerigi yang membesar dari titik benih (ruang dunia) */
export function growPath(seed: [number, number], r: number, t: number): Path2D {
  const p = new Path2D(); const N = 48;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; const k = 1 + .13 * Math.sin(a * 5 + t * .6) + .07 * Math.sin(a * 11 + 2); const x = seed[0] + Math.cos(a) * r * k, y = seed[1] + Math.sin(a) * r * k; i ? p.lineTo(x, y) : p.moveTo(x, y); }
  p.closePath(); return p;
}

// ===================================================================== efek kejadian
export type MapEventKind = 'battle' | 'explosion' | 'tsunami' | 'quake' | 'storm' | 'fire' | 'radar' | 'volcano' | 'siege';
export const MAP_EVENTS: MapEventKind[] = ['battle', 'explosion', 'tsunami', 'quake', 'storm', 'fire', 'radar', 'volcano', 'siege'];
export const EVENT_RULES: [RegExp, MapEventKind][] = [
  [/(tsunami)/i, 'tsunami'], [/(gempa|lindu)/i, 'quake'], [/(meletus|letusan|erupsi|gunung berapi|lahar)/i, 'volcano'],
  [/(badai|topan|siklon|angin puting|hurikan|taifun)/i, 'storm'], [/(hilang dari radar|lenyap dari radar|sinyal hilang|kontak terputus|radar)/i, 'radar'],
  [/(\bbom\b|ledakan|meledak|nuklir|dibom|pengeboman|rudal|misil|serangan udara)/i, 'explosion'],
  [/(kebakaran|terbakar|membakar|dibakar|api melalap|hangus)/i, 'fire'],
  [/(mengepung|dikepung|pengepungan|terkepung)/i, 'siege'],
  [/(pertempuran|bertempur|perang|berperang|menggempur|bentrok|menyerang|menyerbu|pertarungan)/i, 'battle'],
];
/** bagian efek yang menempel di permukaan peta (ruang dunia; ikut miring) */
export function eventGround(ctx: Ctx, kind: MapEventKind, x: number, y: number, z: number, age: number, k: number) {
  if (age < 0) return; const S = 1 / z; ctx.save(); ctx.lineCap = 'round';
  const ring = (r: number, a: number, col: string, lw: number) => { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw * S; ctx.beginPath(); ctx.arc(x, y, r * S, 0, Math.PI * 2); ctx.stroke(); };
  if (kind === 'tsunami') for (let n = 0; n < 4; n++) { const ph = (age * .45 + n / 4) % 1; ring(40 + ph * 420, (1 - ph) * .8 * k, MT.theme === 'tactical' ? '#4DA6FF' : '#2F6FA8', 12 * (1 - ph) + 3); }
  if (kind === 'quake') for (let n = 0; n < 5; n++) { const ph = (age * .9 + n / 5) % 1; ctx.globalAlpha = (1 - ph) * .85 * k; ctx.strokeStyle = '#B5452F'; ctx.lineWidth = 6 * S; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; const r = (30 + ph * 300) * (1 + .06 * Math.sin(i * 7 + age * 30)) * S; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
  if (kind === 'radar') { const R = 260 * S; ctx.globalAlpha = .9 * k; const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(63,229,138,.25)'); g.addColorStop(1, 'rgba(63,229,138,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    for (const r of [.35, .7, 1]) ring(260 * r, .6 * k, '#3FE58A', 2.5); const a = age * 2.4; ctx.globalAlpha = .9 * k; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, a - .6, a); ctx.closePath(); const sw = ctx.createRadialGradient(x, y, 0, x, y, R); sw.addColorStop(0, 'rgba(63,229,138,.55)'); sw.addColorStop(1, 'rgba(63,229,138,.1)'); ctx.fillStyle = sw; ctx.fill();
    ctx.strokeStyle = '#3FE58A'; ctx.lineWidth = 4 * S; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); ctx.stroke(); }
  if (kind === 'fire' || kind === 'battle' || kind === 'explosion' || kind === 'volcano') { const r = (kind === 'battle' ? 160 : 120) * S * Math.min(1, age / .6); const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(40,20,10,${.45 * k})`); g.addColorStop(1, 'rgba(40,20,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * .8, 0, 0, Math.PI * 2); ctx.fill(); }
  if (kind === 'storm') { ctx.globalAlpha = .7 * k; ctx.strokeStyle = MT.theme === 'tactical' ? '#9FF3D6' : '#FFFFFF'; for (let arm = 0; arm < 4; arm++) { ctx.lineWidth = 14 * S; ctx.beginPath(); for (let i = 0; i <= 50; i++) { const u = i / 50; const a = arm * Math.PI / 2 - age * 2.2 + u * 4.2; const r = (20 + u * 240) * S; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); } }
  ctx.restore();
}
/** bagian efek yang berdiri (ruang layar): asap, api, kilatan, pedang bersilang */
export function eventSprite(ctx: Ctx, kind: MapEventKind, X: number, Y: number, s: number, age: number, k: number) {
  if (age < 0 || k <= 0) return; ctx.save(); ctx.translate(X, Y); ctx.scale(s, s); ctx.globalAlpha *= Math.min(1, k);
  const puff = (x: number, y: number, r: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  const smoke = (n: number, h: number, col: string) => { for (let i = 0; i < n; i++) { const ph = (age * .5 + i / n) % 1; ctx.globalAlpha = (1 - ph) * .7 * k; puff(Math.sin(i * 2.3 + age) * 26 * ph, -ph * h, 22 + ph * 46, col); } ctx.globalAlpha = k; };
  const flame = (sc: number) => { for (let i = 0; i < 3; i++) { const fl = Math.sin(age * 18 + i * 2) * 6; ctx.fillStyle = ['#C9361E', '#F08A24', '#FFD45A'][i]; const w = (34 - i * 9) * sc, h = (90 - i * 22) * sc + fl; ctx.beginPath(); ctx.moveTo(-w, 0); ctx.quadraticCurveTo(-w, -h * .5, 0, -h); ctx.quadraticCurveTo(w, -h * .5, w, 0); ctx.closePath(); ctx.fill(); } };
  if (kind === 'battle') {
    smoke(7, 170, MT.theme === 'tactical' ? 'rgba(160,180,180,.8)' : 'rgba(90,70,55,.8)');
    for (let i = 0; i < 3; i++) { const ph = (age * 1.7 + i * .37) % 1; if (ph < .25) { const a = 1 - ph / .25; ctx.globalAlpha = a * k; const fx = Math.sin(i * 5.1 + Math.floor(age * 1.7)) * 70, fy = -20 + Math.cos(i * 3.3) * 30; const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 60); g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(.4, 'rgba(255,150,40,.8)'); g.addColorStop(1, 'rgba(255,80,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, 60, 0, Math.PI * 2); ctx.fill(); } }
    ctx.globalAlpha = k; const bob = Math.sin(age * 9) * 4; ctx.translate(0, -60 + bob); ctx.strokeStyle = MT.theme === 'tactical' ? '#06121A' : '#2E2015'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const sd of [-1, 1]) { ctx.save(); ctx.rotate(sd * (.75 + .12 * Math.sin(age * 9))); ctx.fillStyle = '#D9DEE2'; ctx.beginPath(); ctx.moveTo(-6, 34); ctx.lineTo(-6, -50); ctx.lineTo(0, -64); ctx.lineTo(6, -50); ctx.lineTo(6, 34); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#C9922E'; ctx.fillRect(-20, 30, 40, 9); ctx.strokeRect(-20, 30, 40, 9); ctx.fillStyle = '#6B3E1E'; ctx.fillRect(-5, 39, 10, 22); ctx.strokeRect(-5, 39, 10, 22); ctx.restore(); }
  }
  if (kind === 'explosion') {
    const cyc = age % 2.2; const e = Math.min(1, cyc / .45);
    if (cyc < 1.2) { ctx.globalAlpha = (1 - Math.max(0, cyc - .5) / .7) * k; const r = 40 + e * 120; const g = ctx.createRadialGradient(0, -r * .5, 0, 0, -r * .5, r); g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(.35, 'rgba(255,170,50,.95)'); g.addColorStop(.7, 'rgba(210,60,20,.75)'); g.addColorStop(1, 'rgba(120,30,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -r * .5, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = k; ctx.strokeStyle = 'rgba(255,230,160,.9)'; ctx.lineWidth = 5; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const r0 = r * .6, r1 = r * (1 + .4 * e); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, -r * .5 + Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, -r * .5 + Math.sin(a) * r1); ctx.stroke(); } }
    smoke(6, 220, 'rgba(70,60,55,.75)');
  }
  if (kind === 'fire') { smoke(5, 200, 'rgba(60,50,45,.7)'); for (const [dx, sc] of [[-40, .7], [0, 1], [36, .8]] as const) { ctx.save(); ctx.translate(dx, 0); flame(sc); ctx.restore(); } }
  if (kind === 'volcano') {
    ctx.fillStyle = MT.theme === 'tactical' ? '#1A4350' : '#7A5A3A'; ctx.strokeStyle = '#2E2015'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(-24, -90); ctx.lineTo(24, -90); ctx.lineTo(90, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E2531E'; ctx.beginPath(); ctx.moveTo(-18, -90); ctx.quadraticCurveTo(-30, -50, -40, -20); ctx.lineTo(-30, -20); ctx.quadraticCurveTo(-10, -60, 0, -90); ctx.fill();
    ctx.save(); ctx.translate(0, -96); smoke(8, 260, 'rgba(80,70,65,.8)'); ctx.restore();
    for (let i = 0; i < 6; i++) { const ph = (age * .9 + i / 6) % 1; ctx.fillStyle = '#FF7A2A'; puff(Math.sin(i * 4.1) * 90 * ph, -96 - Math.sin(ph * Math.PI) * 160, 7, '#FF7A2A'); }
  }
  if (kind === 'storm') { ctx.globalAlpha = .9 * k; ctx.rotate(-age * 2.2); ctx.strokeStyle = MT.theme === 'tactical' ? '#9FF3D6' : '#5A6E80'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 1.6); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); }
  if (kind === 'radar') { const bl = .5 + .5 * Math.sin(age * 8); ctx.fillStyle = `rgba(255,80,60,${bl})`; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.font = `700 40px ${MT.font}`; ctx.textAlign = 'center'; ctx.fillStyle = `rgba(255,90,70,${bl})`; ctx.fillText('?', 0, -34); }
  if (kind === 'tsunami') { const h = 40 + 20 * Math.sin(age * 3); ctx.fillStyle = MT.theme === 'tactical' ? '#2E7FC8' : '#2F6FA8'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-80, 0); ctx.quadraticCurveTo(-40, -h * 1.4, 10, -h * 1.6); ctx.quadraticCurveTo(50, -h * 1.7, 60, -h); ctx.quadraticCurveTo(30, -h * 1.1, 28, -h * .7); ctx.quadraticCurveTo(60, -20, 80, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (kind === 'quake') { ctx.strokeStyle = '#2E2015'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-70, -10); ctx.lineTo(-30, 8); ctx.lineTo(-8, -14); ctx.lineTo(18, 10); ctx.lineTo(40, -8); ctx.lineTo(70, 6); ctx.stroke(); }
  ctx.restore();
}

// ===================================================================== hiasan alam (ruang dunia)
const MOUNTAINS: [number, number, number][] = [ // bujur, lintang, panjang deret
  [84, 29, 22], [9, 46.3, 8], [-70, -20, 26], [-110, 44, 22], [60, 58, 10], [44, 42.5, 8], [38, 9, 8], [-4, 31.5, 8], [100, 28, 10], [143, -6, 10], [101, 2, 4], [110, -7.4, 5], [37, -3, 3], [70, 36, 10]];
const RIVERS: [number, number][][] = [
  [[31, -2], [32.5, 4], [32.5, 9], [32.6, 15.6], [32, 20], [31, 26], [31.2, 30.1]], // Nil
  [[-73, -4.5], [-67, -3], [-60, -3.2], [-55, -2], [-50, -0.5]], // Amazon
  [[-95, 47], [-91, 43], [-90, 38], [-91, 33], [-90, 29.5]], // Mississippi
  [[91, 33], [99, 29], [104, 29], [111, 30.5], [117, 31], [121.5, 31.4]], // Yangtze
  [[79, 30], [81, 26], [85, 25.5], [88, 24.5], [90, 22.5]], // Gangga
  [[9, 48], [14, 48.2], [19, 47.5], [21, 44.8], [25, 43.7], [29.5, 45.2]], // Danube
  [[39, 37], [42, 35], [44, 33], [47, 30.5]], // Eufrat
  [[102, 22.5], [103, 18], [105.5, 15], [106, 11.5]], // Mekong
  [[114.5, 0.5], [112.5, -1], [111.5, -2.6], [110.5, -3]], // Kapuas (perkiraan)
];
const SEAS: [number, number, string][] = [[80, -18, 'Samudra Hindia'], [-150, 10, 'Samudra Pasifik'], [160, 20, 'Samudra Pasifik'], [-38, 28, 'Samudra Atlantik'], [-20, -20, 'Samudra Atlantik'],
  [18, 35, 'Laut Tengah'], [113, 12, 'Laut China Selatan'], [111, -5.2, 'Laut Jawa'], [38.5, 20, 'Laut Merah'], [35, 43.3, 'Laut Hitam'], [62, 15, 'Laut Arab'], [90, 14, 'Teluk Benggala'], [3, 56, 'Laut Utara'], [127, -6, 'Laut Banda'], [20, 72, 'Samudra Arktik']];
export function drawDecor(ctx: Ctx, z: number, view: [number, number, number, number]) {
  const [vx0, vy0, vx1, vy1] = view; const inV = (x: number, y: number, m: number) => x > vx0 - m && x < vx1 + m && y > vy0 - m && y < vy1 + m;
  const span = (vx1 - vx0) / U; ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // sungai
  ctx.strokeStyle = MT.river; ctx.lineWidth = Math.max(3 / z, 2.2 * U / 10);
  for (const r of RIVERS) { const P = smoothPath(r.map(q => proj(q[0], q[1])), 40); if (!P.some(p => inV(p[0], p[1], 0))) continue; ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
  // deret gunung (ukuran tetap di layar); pandangan sangat jauh: tanpa gunung agar tidak ramai
  const ms = 26 / z; ctx.strokeStyle = MT.mount; ctx.lineWidth = 2.6 / z;
  if (span < 110) for (const [lo, la, len] of MOUNTAINS) { const n = Math.max(2, Math.min(7, Math.round(len * z * U / 120))); for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - .5 : 0; const [x, y] = proj(lo + u * len * .8, la + Math.sin(i * 1.7) * len * .08); if (!inV(x, y, ms * 2)) continue; const h = ms * (1 + .35 * Math.sin(i * 2.9));
    ctx.fillStyle = MAPC.land2; ctx.beginPath(); ctx.moveTo(x - h, y + h * .4); ctx.lineTo(x, y - h); ctx.lineTo(x + h, y + h * .4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = MT.theme === 'tactical' ? '#9FF3D6' : '#FFFFFF'; ctx.globalAlpha = .75; ctx.beginPath(); ctx.moveTo(x - h * .3, y - h * .55); ctx.lineTo(x, y - h); ctx.lineTo(x + h * .3, y - h * .55); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; } }
  // nama laut (huruf miring)
  if (span > 14) { ctx.font = `italic 600 ${34 / z}px ${MT.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = MT.theme === 'tactical' ? 'rgba(159,243,214,.45)' : MT.theme === 'modern' ? 'rgba(30,80,120,.55)' : 'rgba(94,66,36,.5)';
    const sp = 6 / z; for (const [lo, la, nm] of SEAS) { const [x, y] = proj(lo, la); if (!inV(x, y, 0)) continue; if (span > 90 && !/^Samudra/.test(nm)) continue; const tx = nm.toUpperCase().split('').join(String.fromCharCode(8202)); ctx.fillText(tx, x, y); void sp; } }
  ctx.restore();
}

// ===================================================================== hamparan tema (ruang layar)
export function themeOverlay(ctx: Ctx, W: number, H: number, t: number, lon: number, lat: number, u: number) {
  ctx.save();
  if (MT.theme === 'tactical') {
    ctx.globalAlpha = .1; ctx.fillStyle = '#000'; for (let y = (t * 40) % 6; y < H; y += 6) ctx.fillRect(0, y, W, 2); ctx.globalAlpha = 1;
    const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,8,12,.75)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(159,243,214,.8)'; ctx.lineWidth = 4 * u; const m = 40 * u, L = 70 * u;
    for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x, y + sy * L); ctx.lineTo(x, y); ctx.lineTo(x + sx * L, y); ctx.stroke(); }
    ctx.font = `500 ${26 * u}px ${MT.font}`; ctx.fillStyle = 'rgba(159,243,214,.85)'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`LAT ${lat >= 0 ? 'N' : 'S'} ${Math.abs(lat).toFixed(2)}°  LON ${lon >= 0 ? 'E' : 'W'} ${Math.abs(lon).toFixed(2)}°`, m + 14 * u, m + 14 * u);
    const bl = Math.sin(t * 5) > 0; if (bl) { ctx.fillStyle = '#FF4B4B'; ctx.beginPath(); ctx.arc(W - m - 30 * u, m + 30 * u, 9 * u, 0, Math.PI * 2); ctx.fill(); }
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(159,243,214,.85)'; ctx.fillText('LIVE', W - m - 48 * u, m + 16 * u);
  } else if (MT.theme === 'modern') {
    ctx.globalAlpha = .55; for (let i = 0; i < 5; i++) { const x = ((i * 397 + t * 22) % (W + 600)) - 300, y = H * (.15 + .17 * i); const g = ctx.createRadialGradient(x, y, 0, x, y, 260 * u); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 300 * u, 140 * u, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1; const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .8); v.addColorStop(0, 'rgba(10,30,60,0)'); v.addColorStop(1, 'rgba(10,30,60,.28)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
/** kompas sesuai tema (ruang layar) */
export function themeCompass(ctx: Ctx, x: number, y: number, s: number, draw: (c: Ctx, x: number, y: number, s: number) => void) {
  if (MT.theme === 'vintage') return draw(ctx, x, y, s);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (MT.theme === 'tactical') { ctx.strokeStyle = 'rgba(159,243,214,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke(); for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, r0 = i % 9 ? 50 : 40; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * 58, Math.sin(a) * 58); ctx.stroke(); }
    ctx.fillStyle = '#9FF3D6'; ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(10, 6); ctx.lineTo(-10, 6); ctx.closePath(); ctx.fill(); ctx.font = `700 26px ${MT.font}`; ctx.textAlign = 'center'; ctx.fillText('N', 0, -74); }
  else { ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#E5484D'; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(12, 0); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#1F2D3A'; ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(12, 0); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill(); ctx.font = `700 22px ${MT.font}`; ctx.textAlign = 'center'; ctx.fillText('N', 0, -58); }
  ctx.restore();
}
/** pita/kotak tahun sesuai tema; angka tahun berputar naik dari a ke b */
export function themeYear(ctx: Ctx, text: string, x: number, y: number, s: number, k: number, ribbon: (c: Ctx, tx: string, x: number, y: number, s: number, k: number) => void) {
  if (MT.theme === 'vintage') return ribbon(ctx, text, x, y, s, k);
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(s * k, s * k); ctx.font = `700 72px ${MT.font}`; const w = ctx.measureText(text).width + 70;
  ctx.fillStyle = MT.theme === 'tactical' ? 'rgba(4,16,22,.88)' : 'rgba(255,255,255,.95)'; ctx.beginPath(); (ctx as any).roundRect(-w / 2, -50, w, 100, MT.theme === 'tactical' ? 4 : 50); ctx.fill();
  ctx.strokeStyle = MT.theme === 'tactical' ? '#9FF3D6' : '#E5484D'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = MT.theme === 'tactical' ? '#C8FFF0' : '#1F2D3A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 4); ctx.restore();
}
/** angka tahun saat berputar dari a ke b (k 0..1) */
export function yearAt(a: string, b: string | undefined, k: number) {
  if (!b) return a; const x = parseInt(a, 10), y = parseInt(b, 10); if (!isFinite(x) || !isFinite(y)) return k < .5 ? a : b;
  const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; return String(Math.round(x + (y - x) * e));
}

// ===================================================================== kartu info angka
export interface InfoItem { value: string; label: string }
/** pecah "150.000" → angka untuk dihitung naik; sisanya ditampilkan apa adanya */
function countUp(v: string, k: number) {
  const m = /^([^\d]*)([\d.,]+)(.*)$/.exec(v); if (!m) return v; const raw = m[2]; const dot = /\.\d{3}(\D|$)/.test(raw) || /^\d{1,3}(\.\d{3})+$/.test(raw);
  const num = parseFloat(dot ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(',', '.')); if (!isFinite(num)) return v;
  const dec = (!dot && raw.includes(',')) ? (raw.split(',')[1]?.length ?? 0) : (!dot && raw.includes('.')) ? (raw.split('.')[1]?.length ?? 0) : 0;
  const e = 1 - Math.pow(1 - Math.min(1, k), 3); const n = num * e;
  const s = dec ? n.toFixed(dec).replace('.', ',') : Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return m[1] + s + m[3];
}
export function infoCards(ctx: Ctx, W: number, H: number, u: number, vert: boolean, items: InfoItem[], t: number, t0: number, end: number) {
  if (!items.length) return; const out = Math.min(1, Math.max(0, (end - t) / .35));
  items.slice(0, 2).forEach((it, i) => {
    const a0 = t0 + i * .5; const k = Math.min(1, Math.max(0, (t - a0) / .45)) * out; if (k <= 0) return; const e = 1 - Math.pow(1 - k, 3);
    const w = (vert ? 460 : 420) * u, h = 172 * u; const x = vert ? (i ? W - 40 * u - w : 40 * u) : W - 60 * u - w, y = vert ? H * .2 : H * .26 + i * (h + 24 * u);
    ctx.save(); ctx.globalAlpha = e; ctx.translate((1 - e) * (i && vert ? 60 : -60) * u, 0);
    const bg = MT.theme === 'tactical' ? 'rgba(4,16,22,.9)' : MT.theme === 'modern' ? 'rgba(255,255,255,.96)' : 'rgba(242,230,200,.95)';
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); (ctx as any).roundRect(x + 8 * u, y + 10 * u, w, h, 18 * u); ctx.fill();
    ctx.fillStyle = bg; ctx.beginPath(); (ctx as any).roundRect(x, y, w, h, 18 * u); ctx.fill();
    ctx.strokeStyle = MT.theme === 'tactical' ? '#9FF3D6' : MT.theme === 'modern' ? '#E5484D' : '#8E3B2A'; ctx.lineWidth = 4 * u; ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle; ctx.fillRect(x, y + 18 * u, 10 * u, h - 36 * u);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = MT.theme === 'vintage' ? '#3B2A1A' : MT.text;
    let fs = 74 * u; ctx.font = `800 ${fs}px ${MT.font}`; const val = countUp(it.value, (t - a0) / 1.1); while (ctx.measureText(val).width > w - 60 * u && fs > 30) { fs -= 4; ctx.font = `800 ${fs}px ${MT.font}`; }
    ctx.fillText(val, x + 34 * u, y + 90 * u);
    ctx.font = `700 ${36 * u}px ${MT.font}`; ctx.globalAlpha = e * .85; let lb = it.label.toUpperCase(); while (ctx.measureText(lb).width > w - 60 * u && lb.length > 4) lb = lb.slice(0, -2) + '…'; ctx.fillText(lb, x + 34 * u, y + 140 * u);
    ctx.restore();
  });
}

// ===================================================================== perbandingan dua negara (layar dibagi dua)
export function comparePanel(ctx: Ctx, W: number, H: number, u: number, vert: boolean, A: string, B: string, stats: (string | undefined)[], cols: [string, string], t: number, t0: number, end: number,
  flag: (c: Ctx, name: string, t: number, h: number) => void, hasFlag: (n: string) => boolean) {
  const k = Math.min(1, Math.max(0, (t - t0) / .5)) * Math.min(1, Math.max(0, (end - t) / .35)); if (k <= 0) return; const e = 1 - Math.pow(1 - k, 3);
  ctx.save(); ctx.globalAlpha = e;
  const bg = MT.theme === 'tactical' ? '#061219' : MT.theme === 'modern' ? '#F4F7FA' : '#E9D9B4'; ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const panes = vert ? [[0, H * .1, W, H * .36], [0, H * .5, W, H * .36]] : [[W * .04, H * .12, W * .44, H * .68], [W * .52, H * .12, W * .44, H * .68]];
  [A, B].forEach((nm, i) => {
    const [px, py, pw, ph] = panes[i]; const c = findCountry(nm); const col = cols[i]; const slide = (1 - e) * (i ? 1 : -1) * 200 * u;
    ctx.save(); ctx.translate(slide, 0);
    if (c) { const b = c.bbox[2] - c.bbox[0] < 170 * U ? c.bbox : (c.core ?? c.bbox); const bw = b[2] - b[0], bh = b[3] - b[1]; const sc = Math.min(pw * (vert ? .5 : .7) / bw, ph * (vert ? .78 : .6) / bh); const cx = px + pw * (vert ? .3 : .5), cy = py + ph * (vert ? .5 : .4);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2);
      ctx.save(); ctx.beginPath(); ctx.rect(b[0] - bw * .1, b[1] - bh * .1, bw * 1.2, bh * 1.2); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.save(); ctx.translate(10 / sc, 12 / sc); ctx.fill(c.path); ctx.restore();
      ctx.fillStyle = col; ctx.fill(c.path); ctx.strokeStyle = MT.theme === 'tactical' ? '#E9FFF7' : MAPC.ink; ctx.lineWidth = 3 / sc; ctx.stroke(c.path); ctx.restore(); ctx.restore(); }
    const tx = vert ? px + pw * .76 : px + pw / 2, ty = vert ? py + ph * .34 : py + ph * .86;
    if (hasFlag(c?.name ?? nm)) { ctx.save(); ctx.translate(tx, ty + (vert ? -20 : -150) * u); flag(ctx, c?.name ?? nm, t, 130 * u); ctx.restore(); }
    ctx.textAlign = 'center'; ctx.fillStyle = MT.theme === 'vintage' ? '#3B2A1A' : MT.text; { let fs = (vert ? 56 : 54) * u; ctx.font = `800 ${fs}px ${MT.font}`; while (ctx.measureText(nm.toUpperCase()).width > (vert ? pw * .42 : pw * .9) && fs > 20) { fs -= 3; ctx.font = `800 ${fs}px ${MT.font}`; } ctx.fillText(nm.toUpperCase(), tx, ty + (vert ? 70 : 0) * u); }
    if (stats[i]) { ctx.font = `800 ${(vert ? 64 : 58) * u}px ${MT.font}`; ctx.fillStyle = col; ctx.fillText(countUp(stats[i]!, (t - t0 - .3) / 1.1), tx, ty + (vert ? 150 : 72) * u); }
    ctx.restore();
  });
  // lencana VS
  const vx = vert ? W / 2 : W / 2, vy = vert ? H * .48 : H * .46; const vs = (.6 + .4 * e) * u;
  ctx.save(); ctx.translate(vx, vy); ctx.scale(vs, vs); ctx.rotate(-.08); ctx.fillStyle = MT.theme === 'tactical' ? '#FF4B4B' : '#B5452F'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 8; ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.font = `900 64px ${MT.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VS', 0, 4); ctx.restore();
  ctx.restore();
}
