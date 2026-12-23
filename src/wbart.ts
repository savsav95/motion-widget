/**
 * Aset KHUSUS gaya Whiteboard (bukan aset kartun flat yang disketsa):
 *  - tokoh "sketchnote": kepala telur menghadap 3/4 (hidung & telinga), badan karung berarsir warna,
 *    lengan/kaki bergaris ganda, tangan sarung, rambut coretan; muda/balita/bayi/gendong
 *  - efek ekspresi kapur (asap, air mata, bom, urat marah, keringat, hati, lampu, ?, !, Zzz, mendung, pusing, kilau)
 *  - latar sketsa sederhana per tempat (rumah, kamar, dapur, kantor, sekolah, RS, taman, jalan, desa)
 *  - benda ikon sketchnote (koin, uang, celengan, lampu ide, jam, HP, grafik, dll.)
 * Semua digambar dengan goresan spidol/kapur sendiri (dua lintasan bergetar) + arsiran warna.
 */
import { Ctx, WBP, withT, clamp, lerp, easeIO, easeOut, easeBack, seg } from './core';
import { Look, CharState, armsOf, PRESETS, drawHat } from './character';

export const WBT = { t: 0 };
const pc = new Map<string, Path2D>();
function P(d: string) { let p = pc.get(d); if (!p) { p = new Path2D(d); if (pc.size > 4000) pc.clear(); pc.set(d, p); } return p; }
function boil(): [number, number] { const f = Math.floor(WBT.t * 8); return [Math.sin(f * 12.9898) * 1.8, Math.cos(f * 78.233) * 1.8]; }

/** goresan tangan: satu garis tegas + lintasan tipis bergeser (kesan spidol/kapur) */
export function pen(ctx: Ctx, d: string, w = 7, col?: string) {
  const p = P(d); ctx.save(); ctx.strokeStyle = col ?? WBP.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.stroke(p);
  const [bx, by] = boil(); ctx.globalAlpha *= WBP.white ? .4 : .5; ctx.lineWidth = Math.max(1.5, w * .42); ctx.translate(bx, by); ctx.stroke(p); ctx.restore();
}
/** isi bidang dengan warna papan (menutup garis di belakangnya) */
export function blank(ctx: Ctx, d: string) { ctx.save(); ctx.fillStyle = WBP.board; ctx.fill(P(d)); ctx.restore(); }
/** arsiran miring di dalam bidang */
export function hatch(ctx: Ctx, d: string, col: string | null, gap = 15, ang = -40, w = 4, box = 560) {
  if (!col) return; ctx.save(); ctx.clip(P(d)); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.globalAlpha *= WBP.white ? .85 : .7;
  const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); ctx.beginPath();
  for (let o = -box; o <= box; o += gap) { const j = Math.sin(o * 7.1) * 2; ctx.moveTo(-box * c - (o + j) * s, -box * s + (o + j) * c); ctx.lineTo(box * c - o * s, box * s + o * c); }
  ctx.stroke(); ctx.restore();
}
/** bidang lengkap: tutup papan → arsir → garis tepi */
export function shape(ctx: Ctx, d: string, col: string | null, w = 7, gap = 15, ang = -40) { blank(ctx, d); hatch(ctx, d, col, gap, ang); pen(ctx, d, w); }
/** tabung bergaris ganda (lengan/kaki/celana) */
function tubeL(ctx: Ctx, d: string, wd: number, col: string | null) {
  const p = P(d); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = WBP.ink; ctx.lineWidth = wd + 12; ctx.stroke(p); ctx.strokeStyle = WBP.board; ctx.lineWidth = wd; ctx.stroke(p);
  if (col) { ctx.globalAlpha *= WBP.white ? .75 : .6; ctx.strokeStyle = col; ctx.setLineDash([5, 11]); ctx.lineWidth = wd * .72; ctx.stroke(p); }
  ctx.restore();
}
export function hand(ctx: Ctx, s: string, size: number, x: number, y: number, col?: string, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `400 ${size}px "Patrick Hand", "Permanent Marker", "Comic Sans MS", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col ?? WBP.ink; ctx.fillText(s, 0, 0); ctx.restore();
}

// ---------- warna arsiran: warna tokoh → kapur pastel (papan gelap) / spidol (papan putih) ----------
const ACC_W = ['#E8473F', '#2F7BE0', '#1FA35B', '#F08C1A', '#8E4FD6', '#E0559A', '#8A6A4A'];
const ACC_D = ['#FFB4A8', '#9FD0FF', '#B8F2A0', '#FFD27A', '#D3B6FF', '#FFB3D9', '#D9BFA0'];
function hsl(h: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(h); if (!m) return null; const n = parseInt(m[1], 16); const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(v => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let hh = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; }
  return [hh, s, l];
}
export function acc(col?: string, fallback = 1): string | null {
  const pal = WBP.white ? ACC_W : ACC_D; if (!col) return pal[fallback];
  const c = hsl(col); if (!c) return pal[fallback]; const [h, s, l] = c;
  if (l > .9) return null; if (s < .14) return l < .4 ? WBP.ink : null;
  const i = h < 18 || h >= 335 ? 0 : h < 42 ? (l < .45 ? 6 : 3) : h < 68 ? 3 : h < 170 ? 2 : h < 250 ? 1 : h < 300 ? 4 : 5; return pal[i];
}
export const accI = (i: number) => (WBP.white ? ACC_W : ACC_D)[((i % 6) + 6) % 6];
function hairCol(c?: string): string | null { if (!c) return WBP.ink; const h = hsl(c); if (!h) return WBP.ink; if (h[2] < .36) return WBP.ink; if (h[2] > .8) return null; return acc(c); }

// =========================================================================================
// TOKOH
// =========================================================================================
const HEAD = 'M2,-76 C46,-76 72,-40 70,6 C68,50 40,76 4,76 C-40,76 -68,48 -68,0 C-68,-46 -40,-76 2,-76Z';
const EYES: [number, number][] = [[8, -6], [42, -6]];

function face(ctx: Ctx, st: CharState, L: Look) {
  const [lx, ly] = st.look; const ex = lx * 5, ey = ly * 4; const e = st.expr; const big = L.young ? 1.3 : 1;
  const shut = st.blink && e !== 'shock' && e !== 'scared';
  // telinga (sisi belakang) & hidung (sisi depan) — tokoh menghadap 3/4
  if (L.hair !== 'hijab') pen(ctx, 'M-64,-8 Q-88,-14 -84,12 Q-80,30 -62,24 M-74,0 Q-78,8 -71,14', 6);
  pen(ctx, 'M48,2 Q66,18 46,24', 6);
  for (const [x, y] of EYES) {
    const X = x + ex, Y = y + ey;
    if (shut || e === 'sleepy') pen(ctx, `M${X - 10},${Y + 2} Q${X},${Y + (e === 'sleepy' ? 4 : 8)} ${X + 10},${Y + 2}`, 5);
    else if (e === 'happy' || (e === 'wink' && x > 20)) pen(ctx, `M${X - 11},${Y + 4} Q${X},${Y - 12} ${X + 11},${Y + 4}`, 5);
    else if (e === 'shock' || e === 'scared') { ctx.save(); ctx.beginPath(); ctx.ellipse(X, Y, 12, 14, 0, 0, 7); ctx.fillStyle = WBP.board; ctx.fill(); ctx.restore(); pen(ctx, `M${X + 12},${Y} A12,14 0 1,1 ${X + 12},${Y - .1}`, 4); dot(ctx, X + ex * .6, Y + 1, 4.5); }
    else { ctx.save(); ctx.fillStyle = WBP.ink; ctx.beginPath(); ctx.ellipse(X, Y, 5.5 * big, 8.5 * big, 0, 0, 7); ctx.fill(); if (L.young) { ctx.fillStyle = WBP.board; ctx.beginPath(); ctx.arc(X + 2, Y - 3.5, 2.6, 0, 7); ctx.fill(); } ctx.restore(); }
    if (L.lashes && !shut) pen(ctx, `M${X + 6},${Y - 9 * big} L${X + 12},${Y - 15 * big}`, 3.5);
  }
  // alis
  const br = e === 'angry' ? ['M-4,-30 L18,-20', 'M32,-20 L54,-30'] : e === 'sad' || e === 'worry' || e === 'scared' ? ['M-4,-22 L18,-32', 'M32,-32 L54,-22'] : e === 'shock' ? ['M-4,-36 Q8,-44 20,-36', 'M30,-36 Q42,-44 54,-36'] : e === 'think' || e === 'smirk' ? ['M-4,-26 L18,-28', 'M32,-36 Q42,-40 54,-32'] : ['M-2,-28 Q8,-33 18,-28', 'M32,-28 Q42,-33 52,-28'];
  if (L.hair !== 'ghost') pen(ctx, br[0] + ' ' + br[1], 5);
  // mulut
  const m = st.mouth;
  switch (e) {
    case 'happy': case 'wink': shape(ctx, 'M8,30 Q28,62 50,28 Q30,36 8,30Z', null, 5); break;
    case 'talk': { const h = 4 + 14 * m; shape(ctx, `M14,${38 - h * .3} Q28,${38 - h * .5} 42,${38 - h * .3} Q44,${38 + h} 28,${38 + h} Q12,${38 + h} 14,${38 - h * .3}Z`, null, 5); break; }
    case 'shock': shape(ctx, 'M28,30 Q42,30 42,44 Q42,58 28,58 Q16,58 16,44 Q16,30 28,30Z', null, 5); break;
    case 'scared': pen(ctx, 'M12,44 L19,36 L26,44 L33,36 L40,44', 5); break;
    case 'sad': pen(ctx, 'M14,48 Q28,34 42,46', 5); break;
    case 'angry': shape(ctx, 'M12,38 L44,36 L42,48 L14,48Z', null, 5); pen(ctx, 'M20,38 L20,48 M28,37 L28,48 M36,37 L36,48', 3); break;
    case 'worry': pen(ctx, 'M12,42 Q20,36 28,42 Q36,48 44,40', 5); break;
    case 'smirk': pen(ctx, 'M14,42 Q32,46 46,32', 5); break;
    case 'think': pen(ctx, 'M18,42 L38,38', 5); break;
    case 'sleepy': pen(ctx, 'M26,40 Q34,40 34,46 Q34,52 26,52 Q20,52 20,46 Q20,40 26,40Z', 4); break;
    default: pen(ctx, 'M14,38 Q28,48 44,34', 5);
  }
  // pipi berarsir
  if (e === 'happy' || L.young) { ctx.save(); ctx.globalAlpha *= .8; pen(ctx, 'M52,14 L58,6 M58,18 L64,10 M64,22 L68,15', 3, accI(5)); ctx.restore(); }
  if (L.glasses) pen(ctx, 'M23,-6 A15,15 0 1,1 23,-5.9 M55,-6 A13,13 0 1,1 55,-5.9 M23,-8 L29,-8 M-7,-10 L-60,-14', 4.5);
  if (L.beard) { const d = 'M-60,22 Q-44,92 16,92 Q62,86 70,26 Q44,50 14,48 Q-28,50 -60,22Z'; blank(ctx, d); hatch(ctx, d, hairCol(L.hairColor) ?? WBP.ink, 8, 70, 3); pen(ctx, d, 5); }
}
export function dot(ctx: Ctx, x: number, y: number, r: number, col?: string) { ctx.save(); ctx.fillStyle = col ?? WBP.ink; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); }
export function spiral(x: number, y: number, r: number, turns = 2.2) { let d = `M${x},${y}`; const n = Math.round(turns * 16); for (let i = 1; i <= n; i++) { const a = i / 16 * Math.PI * 2, rr = r * i / n; d += ` L${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`; } return d; }

/** rambut di belakang kepala (panjang, bergelombang, kuncir, hantu) */
function hairBack(ctx: Ctx, L: Look) {
  const h = L.hair ?? 'tousled', c = hairCol(L.hairColor);
  if (h === 'long') shape(ctx, 'M-70,-24 Q-104,70 -84,150 Q-30,170 24,150 Q4,110 14,64 Q60,60 70,6 Q78,-74 0,-84 Q-60,-82 -70,-24Z', c, 6, 9, 75);
  if (h === 'wavy') { const d = 'M-70,-24 Q-98,24 -80,66 Q-102,108 -78,150 Q-36,168 4,150 Q-16,118 0,90 Q-18,60 14,50 Q66,50 70,4 Q78,-74 0,-84 Q-62,-82 -70,-24Z'; shape(ctx, d, c, 6, 9, 75); pen(ctx, 'M-60,20 Q-76,60 -58,96 Q-74,124 -56,148 M-36,40 Q-50,80 -30,110 Q-44,130 -28,150', 3.5); }
  if (h === 'ponytail') { shape(ctx, 'M-56,-56 Q-136,-40 -126,56 Q-118,104 -92,118 Q-104,50 -62,-6Z', c, 6, 9, 75); pen(ctx, 'M-62,-46 L-72,-30', 9); }
  if (h === 'ghost') shape(ctx, 'M-72,-24 Q-100,90 -80,200 Q-20,214 40,200 Q20,120 30,60 Q74,40 72,-10 Q74,-82 0,-86 Q-64,-82 -72,-24Z', WBP.ink, 6, 6, 80);
  if (h === 'hijab') { const d = 'M-92,178 Q-112,-58 -62,-92 Q2,-122 62,-94 Q108,-60 96,40 Q86,120 104,178 Q0,196 -92,178Z'; shape(ctx, d, acc(L.hairColor, 2), 6, 16, -35); pen(ctx, 'M-66,50 Q-46,100 -58,170 M80,70 Q68,120 82,176', 4); }
}
function hairFront(ctx: Ctx, L: Look) {
  const h = L.hair ?? 'tousled', c = hairCol(L.hairColor);
  switch (h) {
    case 'tousled': shape(ctx, 'M-70,-14 L-76,-46 L-54,-56 L-58,-84 L-28,-76 L-16,-102 L6,-82 L30,-100 L40,-74 L68,-72 L64,-38 Q44,-54 14,-50 L4,-62 L-10,-48 Q-40,-50 -58,-28Z', c, 6, 9, 70); break;
    case 'short': shape(ctx, 'M-70,-4 Q-78,-72 -18,-84 Q44,-92 72,-42 L66,-26 Q40,-52 0,-50 Q-40,-48 -56,-20 L-60,0Z', c, 6, 9, 70); pen(ctx, 'M-30,-74 Q-10,-62 10,-74 M20,-80 Q34,-66 50,-70', 3.5); break;
    case 'bun': shape(ctx, 'M-70,-4 Q-76,-72 -12,-82 Q48,-88 70,-36 Q46,-58 6,-56 Q-36,-54 -58,-22Z', c, 6, 9, 70); blank(ctx, 'M-34,-110 m-30,0 a30,30 0 1,0 60,0 a30,30 0 1,0 -60,0'); pen(ctx, spiral(-34, -110, 30), 5); break;
    case 'long': case 'wavy': shape(ctx, 'M-66,-18 Q-62,-78 10,-82 Q62,-78 72,-28 Q34,-58 -6,-42 Q-40,-30 -66,-18Z', c, 6, 9, 70); break;
    case 'ponytail': shape(ctx, 'M-68,-10 Q-70,-76 0,-84 Q60,-82 72,-30 Q36,-60 -6,-50 Q-44,-40 -68,-10Z', c, 6, 9, 70); break;
    case 'quiff': shape(ctx, 'M-68,-12 Q-76,-70 -30,-80 Q0,-120 48,-106 Q84,-92 70,-48 Q60,-66 30,-62 Q-10,-56 -40,-46 Q-56,-34 -62,-8Z', c, 6, 9, 70); pen(ctx, 'M-14,-86 Q18,-104 52,-96 M-30,-70 Q0,-84 30,-80', 3.5); break;
    case 'elder': pen(ctx, 'M-66,-6 Q-82,-26 -66,-46 Q-84,-30 -70,-56 M-60,-30 Q-74,-48 -58,-62', 5); pen(ctx, 'M4,-58 Q22,-62 38,-56 M8,-48 Q22,-52 36,-46', 3.5); break;
    case 'cap': shape(ctx, 'M-70,-14 Q-68,-92 4,-90 Q66,-86 72,-24Z', acc(L.hairColor ?? L.top, 0), 6, 13); shape(ctx, 'M40,-30 Q104,-38 126,-18 Q94,-6 40,-18Z', acc(L.hairColor ?? L.top, 0), 6, 10); dot(ctx, 4, -90, 7); break;
    case 'tuft': pen(ctx, 'M-2,-76 Q-14,-108 10,-112 Q30,-108 20,-92 Q10,-84 4,-94', 6); break;
    case 'ghost': shape(ctx, 'M-70,-20 Q-50,-92 10,-86 Q70,-78 72,0 L70,110 Q50,50 40,8 Q18,-34 -12,-40 Q-40,-14 -56,110 Z', WBP.ink, 6, 6, 80); break;
    case 'hijab': break;
    default: break;
  }
}
const TORSO = 'M-56,-206 Q-74,-120 -56,12 Q0,22 56,12 Q74,-120 56,-206 Q0,-222 -56,-206Z';
function torso(ctx: Ctx, L: Look) {
  const o = L.outfit ?? 'sweater', top = acc(L.top);
  if (o === 'dress' || o === 'robe' || o === 'traditional' && L.hair === 'hijab') { const d = o === 'robe' ? 'M-56,-206 Q-70,-80 -96,236 Q0,250 96,236 Q70,-80 56,-206 Q0,-222 -56,-206Z' : 'M-56,-206 Q-64,-90 -104,166 Q0,184 104,166 Q64,-90 56,-206 Q0,-222 -56,-206Z'; shape(ctx, d, o === 'traditional' ? acc(L.bottom, 6) : top, 7, 16); }
  if (o === 'ghost-dress') { shape(ctx, 'M-60,-206 Q-104,90 -112,236 Q-80,216 -56,240 Q-28,214 0,240 Q28,214 56,240 Q80,216 112,236 Q104,90 60,-206 Q0,-222 -60,-206Z', null, 6); return; }
  if (o === 'hoodie') pen(ctx, 'M-50,-210 Q-62,-252 0,-254 Q62,-252 50,-210', 7);
  shape(ctx, TORSO, o === 'labcoat' ? null : top, 7, o === 'onesie' ? 12 : 16);
  switch (o) {
    case 'sweater': pen(ctx, 'M-26,-214 Q0,-192 26,-214 M-54,-6 L54,-6 M-40,-6 L-40,10 M-20,-6 L-20,12 M0,-6 L0,14 M20,-6 L20,12 M40,-6 L40,10', 4); break;
    case 'shirt': shape(ctx, 'M-26,-214 L-6,-176 L0,-200 L6,-176 L26,-214 L0,-206Z', null, 4); for (let i = 0; i < 4; i++) dot(ctx, 2, -160 + i * 40, 5); break;
    case 'traditional': for (let i = 0; i < 6; i++) pen(ctx, spiral(-30 + (i % 2) * 60, -170 + Math.floor(i / 2) * 60, 12, 1.4), 3); shape(ctx, 'M-26,-214 L-6,-176 L0,-200 L6,-176 L26,-214 L0,-206Z', null, 4); break;
    case 'suit': pen(ctx, 'M-32,-212 L-4,-110 M32,-212 L4,-110', 5); shape(ctx, 'M-8,-196 L8,-196 L12,-110 L0,-92 L-12,-110Z', acc('#E8473F', 0), 4, 7); break;
    case 'tshirt': pen(ctx, 'M-24,-214 Q0,-188 24,-214', 5); pen(ctx, 'M-14,-130 L-4,-110 L18,-110 L0,-96 L8,-74 L-14,-88 L-34,-74 L-26,-96 L-44,-110 L-22,-110Z', 3.5); break;
    case 'hoodie': pen(ctx, 'M-14,-206 L-18,-140 M14,-206 L18,-140', 4); shape(ctx, 'M-40,-70 L40,-70 L48,-14 L-48,-14Z', null, 4); break;
    case 'labcoat': { const tp = acc(L.top, 2); const s = 'M-16,-210 L16,-210 L12,10 L-12,10Z'; shape(ctx, s, tp, 4, 10); for (const sx of [-1, 1]) shape(ctx, `M${sx * 58},-206 Q${sx * 80},-100 ${sx * 76},112 L${sx * 12},112 L${sx * 12},-150 L${sx * 30},-212Z`, null, 6); shape(ctx, 'M24,-110 L60,-110 L60,-70 L24,-70Z', null, 4); pen(ctx, 'M32,-110 L32,-128 M44,-110 L46,-132', 5); break; }
    case 'armor': pen(ctx, 'M-60,-150 Q0,-168 60,-150 M-62,-90 Q0,-108 62,-90 M-60,-30 Q0,-48 60,-30', 5); shape(ctx, 'M0,-134 L20,-120 L14,-96 L-14,-96 L-20,-120Z', accI(3), 4, 8); break;
    case 'robe': pen(ctx, 'M-54,-120 Q0,-96 54,-120', 9, accI(3)); for (let i = 0; i < 5; i++) pen(ctx, `M${-56 + i * 28},-208 q14,-16 28,0`, 5); break;
    case 'onesie': for (let i = 0; i < 4; i++) dot(ctx, 0, -180 + i * 50, 6, WBP.board), pen(ctx, `M6,${-180 + i * 50} A6,6 0 1,1 6,${-180.1 + i * 50}`, 3.5); break;
    case 'dress': pen(ctx, 'M-60,-40 Q0,-20 60,-40', 5); break;
  }
  if (L.stethoscope) { pen(ctx, 'M-30,-212 Q-52,-140 -14,-106 M30,-212 Q44,-150 -2,-112', 5); shape(ctx, 'M-8,-114 m-12,0 a12,12 0 1,0 24,0 a12,12 0 1,0 -24,0', null, 4); }
}
function mitt(ctx: Ctx, x: number, y: number, type: string, side: number) {
  const d = `M${x - 18},${y - 4} Q${x - 20},${y - 22} ${x},${y - 22} Q${x + 20},${y - 22} ${x + 19},${y} Q${x + 18},${y + 20} ${x},${y + 20} Q${x - 18},${y + 18} ${x - 18},${y - 4}Z`;
  blank(ctx, d); pen(ctx, d, 5); pen(ctx, `M${x - side * 14},${y - 6} Q${x - side * 28},${y - 18} ${x - side * 20},${y - 28}`, 4.5);
  if (type === 'point') pen(ctx, `M${x + 12},${y - 10} L${x + 46},${y - 26}`, 8);
}
/** gendongan: bedong bayi (di dada) */
function bundle(ctx: Ctx, L: Look, t: number) {
  const bob = Math.sin(t * 2) * 3;
  withT(ctx, 26, -140 + bob, -14, 1, () => {
    const d = 'M-96,0 Q-96,-52 -10,-56 Q80,-58 104,-6 Q104,50 0,54 Q-96,50 -96,0Z';
    shape(ctx, d, acc('#BFE3F5', 1), 6, 14, 30); pen(ctx, 'M-60,-40 Q-20,10 -40,50 M-10,-50 Q20,0 10,52', 4);
    const f = 'M60,-74 m-40,0 a40,38 0 1,0 80,0 a40,38 0 1,0 -80,0'; shape(ctx, f, null, 5);
    pen(ctx, 'M42,-74 Q50,-68 58,-74 M70,-74 Q78,-68 86,-74 M56,-54 Q64,-50 72,-54', 3.5); pen(ctx, 'M60,-112 Q52,-128 66,-130 Q78,-126 70,-116', 4);
  });
}

/** Tokoh sketsa whiteboard. (0,0) = pinggul; kaki di y≈236; kepala di y≈-330. */
export function drawSketchPerson(ctx: Ctx, L: Look, st: CharState) {
  if (L.baby) { sketchBaby(ctx, L, st); return; }
  const A = armsOf(st); const br = Math.sin(st.t * 2.4) * 2; const hs = L.head ?? 1; const o = L.outfit ?? 'sweater';
  const sw = st.walking || st.running ? Math.sin(st.walkPhase) * (st.running ? 30 : 18) : 0;
  const longwear = o === 'robe' || o === 'ghost-dress' || o === 'dress' || (o === 'traditional' && L.hair === 'hijab');
  if (o !== 'ghost-dress') for (const [x, s] of [[-24, sw], [24, -sw]] as const) {
    const kx = x + s * .6 + (x < 0 ? -1 : 1) * A.knee * .3, ky = 120 - A.knee; const fx = x + s * 1.2, fy = 226;
    const d = `M${x},0 Q${kx},${ky} ${fx},${fy}`;
    if (longwear) pen(ctx, d, 7); else tubeL(ctx, d, o === 'onesie' ? 30 : 26, acc(L.bottom, 1));
    const sd = `M${fx - 22},${fy + 14} Q${fx - 24},${fy - 8} ${fx - 4},${fy - 8} L${fx + 14},${fy - 4} Q${fx + 42},${fy} ${fx + 42},${fy + 14}Z`;
    shape(ctx, sd, o === 'onesie' ? null : acc(L.shoes ?? '#555555', 6), 5, 9, 60); pen(ctx, `M${fx - 22},${fy + 8} L${fx + 42},${fy + 8}`, 3);
  }
  withT(ctx, 0, A.knee * .6, A.lean, 1, () => {
    const headY = -330 - (hs - 1) * 92 + br * .4;
    withT(ctx, 0, headY, A.tilt, hs, () => hairBack(ctx, L));
    torso(ctx, L);
    if (L.carry === 'toddler') withT(ctx, 132, -128, -6, .52, () => drawSketchPerson(ctx, { ...PRESETS.toddler }, { ...st, pose: 'wave', prevPose: 'wave', poseK: 1, expr: 'happy', walking: false, running: false, t: st.t + 1.3 }));
    if (L.carry === 'baby') bundle(ctx, L, st.t);
    const sleeve = o === 'tshirt' ? .45 : o === 'onesie' || o === 'labcoat' ? 1 : 1;
    for (const [arm, sx, side] of [[A.l, -56, -1], [A.r, 56, 1]] as const) {
      const sy = -186 + br * .3; const d = `M${sx},${sy} Q${lerp(sx, arm.e[0], .5)},${lerp(sy, arm.e[1], .5)} ${arm.e[0]},${arm.e[1]} L${arm.h[0]},${arm.h[1]}`;
      tubeL(ctx, d, 22, o === 'labcoat' ? null : acc(L.top));
      if (sleeve < 1) { const cx = lerp(sx, arm.e[0], .8), cy = lerp(sy, arm.e[1], .8); pen(ctx, `M${cx - 14},${cy - 6} L${cx + 14},${cy + 6}`, 5); }
      mitt(ctx, arm.h[0], arm.h[1], arm.type, side);
    }
    pen(ctx, 'M-12,-222 L-12,-250 M12,-222 L12,-252', 6);
    withT(ctx, 0, headY, A.tilt, hs, () => {
      if (L.hair === 'hijab') { const fd = 'M16,-62 C54,-62 68,-30 66,8 C64,44 42,66 14,66 C-18,66 -38,40 -38,4 C-38,-34 -16,-62 16,-62Z'; shape(ctx, fd, null, 6); pen(ctx, 'M-40,-30 Q16,-80 70,-30', 4); }
      else shape(ctx, HEAD, null, 7);
      face(ctx, st, L);
      hairFront(ctx, L);
      if (L.crown) shape(ctx, 'M-44,-78 L-52,-132 L-24,-104 L0,-142 L24,-104 L52,-132 L44,-78 Q0,-88 -44,-78Z', accI(3), 6, 10);
      { let k = 0; drawHat(ctx, L, .78, (d, c) => c === 'line' ? undefined : shape(ctx, d, k++ === 0 ? accI(2) : null, 6 / .78, 10)); }
      if (L.headset) { pen(ctx, 'M-74,-6 Q-80,-102 0,-98 Q78,-94 76,-12', 6); shape(ctx, 'M-88,-22 L-64,-22 L-64,24 L-88,24Z', null, 5); pen(ctx, 'M-70,22 Q-30,64 18,54', 4); }
    });
  });
}
function sketchBaby(ctx: Ctx, L: Look, st: CharState) {
  const t = st.t; const wv = Math.sin(t * 5) * 14;
  for (const s of [-1, 1]) shape(ctx, `M${s * 30},236 Q${s * 30},200 ${s * 70},204 Q${s * 120},214 ${s * 118},248 Q${s * 110},270 ${s * 70},266 Q${s * 30},264 ${s * 30},236Z`, acc(L.top), 6, 12);
  const b = 'M-88,250 Q-104,150 -48,112 Q0,96 48,112 Q104,150 88,250 Q0,268 -88,250Z'; shape(ctx, b, acc(L.top), 6, 12);
  for (const s of [-1, 1]) { tubeL(ctx, `M${s * 64},140 Q${s * 110},${110 + s * wv * .3} ${s * 120},${70 + wv * s}`, 20, acc(L.top)); mitt(ctx, s * 122, 64 + wv * s, 'open', s); }
  withT(ctx, 0, 30, Math.sin(t * 1.6) * 4, 1.2, () => { shape(ctx, HEAD, null, 6); face(ctx, { ...st, look: [0, 0] }, { ...L, young: true }); pen(ctx, 'M-2,-76 Q-14,-108 10,-112 Q30,-108 20,-92 Q10,-84 4,-94', 6); });
}

// =========================================================================================
// EFEK EKSPRESI KAPUR — (0,0) = pinggul tokoh; top = atas kepala; headY = tengah kepala; dir = arah hadap
// =========================================================================================
export function drawChalkEmote(ctx: Ctx, name: string, t: number, u: number, top: number, headY: number, dir = 1) {
  const pop = easeBack(seg(u, 0, .35)); if (pop <= 0) return;
  ctx.save(); ctx.globalAlpha *= clamp(u / .15);
  const red = accI(0), blue = accI(1), yel = accI(3), pink = accI(5);
  const at = (x: number, y: number, s: number, fn: () => void, rot = 0) => withT(ctx, x, y, rot, s * pop, fn);
  switch (name) {
    case 'steam': for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const k = ((t * .9 + i / 3) % 1); ctx.save(); ctx.globalAlpha *= 1 - k; at(s * (78 + k * 40), headY - 70 - k * 170, .6 + k * .7, () => { pen(ctx, 'M-30,10 Q-44,-14 -20,-24 Q-14,-46 10,-40 Q34,-46 34,-20 Q50,0 26,12 Q0,22 -30,10Z', 5); pen(ctx, spiral(0, -10, 12, 1.2), 3); }); ctx.restore(); } break;
    case 'cry': for (const [ex] of EYES) { const x = ex * dir; pen(ctx, `M${x},${headY + 6} Q${x + dir * 6},${headY + 40} ${x - dir * 4},${headY + 74} Q${x + dir * 8},${headY + 110} ${x},${headY + 150}`, 6, blue); for (let i = 0; i < 2; i++) { const k = ((t * 1.3 + i * .5 + ex) % 1); ctx.save(); ctx.globalAlpha *= 1 - k; at(x + dir * 10, headY + 40 + k * 220, .9, () => shape(ctx, 'M0,-20 Q14,0 10,10 Q0,22 -10,10 Q-14,0 0,-20Z', blue, 4, 7)); ctx.restore(); } } break;
    case 'bomb': { const b = Math.sin(t * 6) * 6; at(0, top - 90 + b, 1, () => { shape(ctx, 'M0,-62 m-62,62 a62,62 0 1,0 124,0 a62,62 0 1,0 -124,0', WBP.ink, 6, 9, 50); shape(ctx, 'M24,-60 L44,-80 L60,-64 L40,-44Z', null, 5); pen(ctx, 'M52,-72 Q76,-110 60,-128', 5); const f = Math.sin(t * 22) > 0 ? 1 : .7; withT(ctx, 60, -132, t * 200, f, () => pen(ctx, 'M0,-26 L0,26 M-26,0 L26,0 M-18,-18 L18,18 M-18,18 L18,-18', 5, yel)); pen(ctx, 'M-30,-30 Q-40,-10 -36,10', 6, WBP.board); }); break; }
    case 'anger': { const s = 1 + .12 * Math.sin(t * 9); at(dir * 74, headY - 74, s, () => { for (const r of [0, 90, 180, 270]) withT(ctx, 0, 0, r, 1, () => pen(ctx, 'M10,-34 Q8,-10 34,-10', 8, red)); }); break; }
    case 'sweat': { const k = (t * .6) % 1; at(-dir * 76, headY - 40 + k * 60, 1.1, () => shape(ctx, 'M0,-34 Q24,0 18,14 Q0,34 -18,14 Q-24,0 0,-34Z', blue, 5, 8)); at(-dir * 104, headY - 70, .55, () => shape(ctx, 'M0,-34 Q24,0 18,14 Q0,34 -18,14 Q-24,0 0,-34Z', blue, 6, 8)); break; }
    case 'love': for (let i = 0; i < 3; i++) { const k = ((t * .45 + i / 3) % 1); ctx.save(); ctx.globalAlpha *= Math.min(1, (1 - k) * 2); at((i - 1) * 70 + Math.sin(k * 6 + i) * 20, top - 40 - k * 220, .9 + i * .15, () => shape(ctx, 'M0,26 Q-46,-4 -30,-28 Q-14,-44 0,-22 Q14,-44 30,-28 Q46,-4 0,26Z', pink, 5, 8)); ctx.restore(); } break;
    case 'idea': at(0, top - 110 + Math.sin(t * 3) * 6, 1, () => { const fl = .6 + .4 * Math.abs(Math.sin(t * 5)); ctx.save(); ctx.globalAlpha *= fl; for (let i = 0; i < 7; i++) withT(ctx, 0, -10, -90 + (i - 3) * 30, 1, () => pen(ctx, 'M96,0 L132,0', 6, yel)); ctx.restore(); shape(ctx, 'M-26,50 Q-70,10 -62,-36 Q-52,-84 0,-86 Q52,-84 62,-36 Q70,10 26,50Z', yel, 6, 12); pen(ctx, 'M-14,40 L-8,-10 Q0,-26 8,-10 L14,40', 4); shape(ctx, 'M-26,52 L26,52 L22,84 L-22,84Z', null, 5); pen(ctx, 'M-24,64 L24,64 M-22,74 L22,74', 3); }); break;
    case 'question': { const w = Math.sin(t * 3) * 8; ctx.save(); ctx.globalAlpha *= pop; hand(ctx, '?', 190, dir * 20, top - 80, WBP.ink, w * Math.PI / 180); hand(ctx, '?', 110, dir * 120, top - 30, accI(1), -w * Math.PI / 180); hand(ctx, '?', 90, -dir * 90, top - 20, accI(4), w * Math.PI / 240); ctx.restore(); break; }
    case 'shock': { ctx.save(); ctx.globalAlpha *= pop; hand(ctx, '!', 200, dir * 40, top - 80, red, .1); hand(ctx, '!', 140, dir * 110, top - 40, WBP.ink, .25); ctx.restore(); for (let i = 0; i < 9; i++) { const a = -Math.PI * (.08 + i * .105); const r1 = 120 + 10 * Math.sin(t * 12 + i), r2 = r1 + 50; pen(ctx, `M${Math.cos(a) * r1},${headY + Math.sin(a) * r1} L${Math.cos(a) * r2},${headY + Math.sin(a) * r2}`, 6); } break; }
    case 'zzz': for (let i = 0; i < 3; i++) { const k = ((t * .4 + i / 3) % 1); ctx.save(); ctx.globalAlpha *= Math.min(1, (1 - k) * 2.5) * pop; hand(ctx, i % 2 ? 'z' : 'Z', 70 + k * 80, dir * (60 + k * 120), top - 20 - k * 190, i === 1 ? accI(1) : WBP.ink, -.2); ctx.restore(); } break;
    case 'gloom': at(0, top - 90, 1.1, () => { shape(ctx, 'M-110,20 Q-130,-30 -80,-40 Q-70,-90 -10,-80 Q30,-110 70,-70 Q120,-74 116,-20 Q132,20 90,30 Z', WBP.white ? '#8C8A86' : '#9AA29C', 6, 10, 30); for (let i = 0; i < 6; i++) { const k = ((t * 1.6 + i / 6) % 1); pen(ctx, `M${-80 + i * 32},${40 + k * 90} L${-86 + i * 32},${64 + k * 90}`, 5, blue); } }); break;
    case 'dizzy': { withT(ctx, 0, top - 30, t * 200, 1, () => pen(ctx, spiral(0, 0, 70, 2.4), 6)); for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; at(Math.cos(a) * 130, top - 10 + Math.sin(a) * 34, .9, () => pen(ctx, 'M0,-24 L7,-7 L25,-7 L10,4 L16,22 L0,11 L-16,22 L-10,4 L-25,-7 L-7,-7Z', 5, yel)); } break; }
    case 'sparkle': for (let i = 0; i < 4; i++) { const k = Math.abs(Math.sin(t * 3 + i * 1.7)); const xy = [[-100, top + 20], [100, top - 30], [-40, top - 110], [140, headY + 60]][i]; at(xy[0], xy[1], .5 + k * .7, () => pen(ctx, 'M0,-40 Q4,-4 40,0 Q4,4 0,40 Q-4,4 -40,0 Q-4,-4 0,-40Z', 5, i % 2 ? yel : WBP.ink)); } break;
  }
  ctx.restore();
}

// =========================================================================================
// LATAR SKETSA PER TEMPAT
// =========================================================================================
export const WB_SETS = ['home', 'bedroom', 'kitchen', 'office', 'school', 'hospital', 'park', 'street', 'village', 'sky', 'night', 'sea', 'beach', 'space', 'airport', 'map'] as const;
export type WbSetName = typeof WB_SETS[number];
type Item = (ctx: Ctx, t: number) => void;
const IT: Record<string, Item> = {
  window: ctx => { shape(ctx, 'M-160,-140 L160,-140 L160,140 L-160,140Z', null, 6); pen(ctx, 'M0,-140 L0,140 M-160,0 L160,0', 5); pen(ctx, 'M-180,-160 Q-150,0 -200,160 M180,-160 Q150,0 200,160 M-200,-160 L200,-160', 5); pen(ctx, 'M-180,156 L180,156', 8); pen(ctx, 'M-120,-100 L-60,-40 M40,-110 L110,-40', 3); },
  moonwin: (ctx, t) => { IT.window(ctx, t); pen(ctx, 'M-70,-80 A40,40 0 1,0 -40,-20 A30,30 0 1,1 -70,-80Z', 4); for (const [x, y] of [[70, -90], [110, 60], [-100, 70]]) pen(ctx, `M${x},${y - 14} L${x},${y + 14} M${x - 14},${y} L${x + 14},${y}`, 3); },
  sofa: ctx => { shape(ctx, 'M-280,-150 Q-280,-230 -200,-230 L200,-230 Q280,-230 280,-150 L280,-60 L-280,-60Z', accI(1), 6, 22); shape(ctx, 'M-330,-120 Q-360,-120 -360,-80 L-360,-10 L360,-10 L360,-80 Q360,-120 330,-120 L300,-120 L300,-60 L-300,-60 L-300,-120Z', accI(1), 6, 22); pen(ctx, 'M0,-226 L0,-62 M-340,-10 L-330,0 M340,-10 L330,0', 5); },
  lamp: (ctx, t) => { pen(ctx, 'M0,0 L0,-620 M-60,0 L60,0', 7); shape(ctx, 'M-80,-620 L80,-620 L50,-740 L-50,-740Z', accI(3), 6, 14); ctx.save(); ctx.globalAlpha *= .4 + .2 * Math.sin(t * 3); pen(ctx, 'M-100,-580 L-140,-520 M0,-580 L0,-500 M100,-580 L140,-520', 4, accI(3)); ctx.restore(); },
  frame: ctx => { shape(ctx, 'M-110,-80 L110,-80 L110,80 L-110,80Z', null, 6); pen(ctx, 'M-80,50 L-30,-20 L10,30 L40,0 L80,50 M50,-40 A16,16 0 1,1 50,-39.9', 4); },
  plant: (ctx, t) => { shape(ctx, 'M-70,0 L70,0 L90,-130 L-90,-130Z', accI(6), 6, 13); const w = Math.sin(t * 1.5) * 4; for (const [a, l] of [[-40, 220], [-12, 280], [16, 250], [44, 200]]) withT(ctx, 0, -130, a + w, 1, () => shape(ctx, `M0,0 Q-40,${-l * .5} 0,${-l} Q40,${-l * .5} 0,0Z`, accI(2), 5, 12)); },
  bed: ctx => { shape(ctx, 'M-340,-300 L-280,-300 L-280,0 L-340,0Z', accI(6), 6, 12); shape(ctx, 'M-280,-150 L340,-150 L340,-40 L-280,-40Z', null, 6); shape(ctx, 'M-260,-210 Q-260,-250 -200,-246 L-100,-240 Q-70,-200 -100,-160 L-240,-160 Q-270,-170 -260,-210Z', null, 5); shape(ctx, 'M-110,-170 Q40,-230 340,-190 L340,-110 L-90,-110 Z', accI(1), 6, 16); pen(ctx, 'M-280,-40 L-280,0 M330,-40 L330,0', 6); },
  clock: (ctx, t) => { shape(ctx, 'M0,-90 A90,90 0 1,1 -.1,-90Z', null, 6); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; pen(ctx, `M${Math.sin(a) * 70},${-Math.cos(a) * 70} L${Math.sin(a) * 80},${-Math.cos(a) * 80}`, 3); } withT(ctx, 0, 0, t * 30, 1, () => pen(ctx, 'M0,0 L0,-64', 5)); withT(ctx, 0, 0, t * 3, 1, () => pen(ctx, 'M0,0 L0,-40', 7)); },
  counter: (ctx, t) => { shape(ctx, 'M-420,-300 L420,-300 L420,0 L-420,0Z', null, 6); pen(ctx, 'M-430,-300 L430,-300 M-420,-270 L420,-270', 6); for (let i = 0; i < 4; i++) { const x = -420 + i * 210; pen(ctx, `M${x + 20},-250 L${x + 190},-250 L${x + 190},-20 L${x + 20},-20Z`, 4); dot(ctx, x + 170, -140, 7); } shape(ctx, 'M-100,-380 L100,-380 L90,-300 L-90,-300Z', accI(0), 6, 12); pen(ctx, 'M-130,-370 L-100,-370 M100,-370 L130,-370', 6); for (let i = 0; i < 3; i++) { const k = (t * .7 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - k; pen(ctx, `M${-50 + i * 50},${-400 - k * 120} q-20,-30 0,-60 q20,-30 0,-60`, 4); ctx.restore(); } },
  shelf: ctx => { pen(ctx, 'M-260,0 L260,0 M-240,0 L-240,30 M240,0 L240,30', 6); shape(ctx, 'M-220,0 L-160,0 L-160,-120 L-220,-120Z', accI(2), 5, 12); shape(ctx, 'M-140,0 L-60,0 L-60,-90 L-140,-90Z', accI(0), 5, 12); shape(ctx, 'M20,0 L100,0 Q110,-60 60,-100 Q10,-60 20,0Z', accI(3), 5, 12); shape(ctx, 'M140,0 L230,0 L230,-140 L140,-140Z', accI(1), 5, 12); },
  desk: (ctx, t) => { pen(ctx, 'M-330,-300 L330,-300 M-300,-300 L-300,0 M300,-300 L300,0', 7); shape(ctx, 'M-150,-560 L150,-560 L150,-360 L-150,-360Z', null, 6); hatch(ctx, 'M-130,-540 L130,-540 L130,-380 L-130,-380Z', accI(1), 18); pen(ctx, 'M0,-360 L0,-310 M-60,-306 L60,-306', 6); shape(ctx, 'M190,-300 L250,-300 L246,-380 L194,-380Z', null, 5); pen(ctx, 'M250,-360 Q280,-350 250,-320', 4); ctx.save(); ctx.globalAlpha *= .6; pen(ctx, `M205,-400 q-10,-20 0,-40 q10,-20 0,-40`, 3); ctx.restore(); shape(ctx, 'M-230,-300 L-120,-300 L-126,-330 L-224,-330Z', null, 4); },
  binder: ctx => { pen(ctx, 'M-200,0 L200,0', 6); for (let i = 0; i < 5; i++) shape(ctx, `M${-190 + i * 76},0 L${-130 + i * 76},0 L${-130 + i * 76},${-150 - (i % 2) * 20} L${-190 + i * 76},${-150 - (i % 2) * 20}Z`, accI(i), 5, 12); },
  board: ctx => { shape(ctx, 'M-260,-150 L260,-150 L260,150 L-260,150Z', null, 7); hand(ctx, 'A + B = ?', 80, 0, -10, WBP.ink, -.04); pen(ctx, 'M-260,170 L260,170', 8); },
  sdesk: ctx => { pen(ctx, 'M-220,-260 L220,-260 M-200,-260 L-200,0 M200,-260 L200,0', 7); shape(ctx, 'M-140,-300 Q-70,-320 0,-296 Q70,-320 140,-300 L140,-262 L-140,-262Z', null, 5); pen(ctx, 'M0,-296 L0,-262', 4); shape(ctx, 'M150,-264 L230,-284 L236,-272 L156,-252Z', accI(3), 4, 8); },
  hbed: ctx => { shape(ctx, 'M-330,-200 L330,-200 L330,-120 L-330,-120Z', null, 6); pen(ctx, 'M-330,-120 L-330,0 M330,-120 L330,0 M-340,-360 L-340,0 M340,-280 L340,0 M-300,-260 L300,-260 M-300,-200 L-300,-260 M300,-200 L300,-260', 6); shape(ctx, 'M-320,-240 Q-320,-280 -260,-276 L-160,-270 Q-140,-230 -160,-200 L-300,-200Z', null, 5); shape(ctx, 'M-150,-210 Q60,-250 330,-220 L330,-160 L-150,-160Z', accI(1), 5, 15); for (const x of [-300, 300]) pen(ctx, `M${x},0 m-20,0 a20,20 0 1,0 40,0 a20,20 0 1,0 -40,0`, 4); },
  cross: ctx => { shape(ctx, 'M-40,-120 L40,-120 L40,-40 L120,-40 L120,40 L40,40 L40,120 L-40,120 L-40,40 L-120,40 L-120,-40 L-40,-40Z', accI(0), 6, 12); },
  iv: (ctx, t) => { pen(ctx, 'M0,0 L0,-640 M-70,0 L70,0 M-60,-640 L60,-640', 6); shape(ctx, 'M20,-630 L90,-630 L90,-500 Q55,-470 20,-500Z', accI(1), 5, 10); pen(ctx, 'M55,-480 Q60,-300 -40,-200', 4); const k = (t * 1.2) % 1; dot(ctx, 55, -480 + k * 40, 5, accI(1)); },
  tree: (ctx, t) => { const w = Math.sin(t * 1.3) * 2; shape(ctx, 'M-40,0 Q-30,-160 -26,-300 L26,-300 Q30,-160 40,0Z', accI(6), 6, 12, 80); withT(ctx, 0, -470, w, 1, () => shape(ctx, 'M-210,60 Q-280,-20 -200,-90 Q-210,-200 -90,-210 Q-30,-300 70,-240 Q190,-250 200,-130 Q290,-60 210,40 Q200,120 80,110 Q0,160 -80,110 Q-200,140 -210,60Z', accI(2), 6, 16)); pen(ctx, 'M-20,-300 L-80,-380 M20,-300 L70,-400', 5); },
  bench: ctx => { shape(ctx, 'M-220,-200 L220,-200 L220,-150 L-220,-150Z', accI(6), 5, 14); shape(ctx, 'M-240,-110 L240,-110 L240,-80 L-240,-80Z', accI(6), 5, 14); pen(ctx, 'M-200,-80 L-210,0 M200,-80 L210,0 M-190,-150 L-190,-110 M190,-150 L190,-110', 6); },
  bush: ctx => shape(ctx, 'M-130,0 Q-160,-60 -100,-80 Q-80,-140 -10,-120 Q50,-160 100,-100 Q160,-90 140,-30 Q150,0 130,0Z', accI(2), 6, 14),
  sun: (ctx, t) => { shape(ctx, 'M0,-70 A70,70 0 1,1 -.1,-70Z', accI(3), 6, 13); withT(ctx, 0, 0, t * 12, 1, () => { for (let i = 0; i < 10; i++) withT(ctx, 0, 0, i * 36, 1, () => pen(ctx, 'M0,-96 L0,-130', 5)); }); },
  birds: (ctx, t) => { for (let i = 0; i < 3; i++) { const f = Math.sin(t * 6 + i) * 8; pen(ctx, `M${i * 70 - 70},${i % 2 * 30} q20,${-14 - f} 34,0 q14,${-14 - f} 34,0`, 4); } },
  post: (ctx, t) => { pen(ctx, 'M0,0 L0,-700 Q0,-760 60,-760 L110,-760 M-50,0 L50,0', 7); shape(ctx, 'M80,-760 L140,-760 L130,-720 L90,-720Z', accI(3), 5, 9); ctx.save(); ctx.globalAlpha *= .35 + .15 * Math.sin(t * 4); pen(ctx, 'M90,-700 L60,-620 M110,-700 L110,-610 M130,-700 L160,-620', 4, accI(3)); ctx.restore(); },
  skyline: ctx => { const B: [number, number, number][] = [[-560, 180, 380], [-370, 150, 560], [-210, 200, 300], [-10, 160, 480], [160, 190, 340], [360, 170, 620]]; for (const [x, w, h] of B) { shape(ctx, `M${x},0 L${x + w},0 L${x + w},${-h} L${x},${-h}Z`, null, 5); for (let r = 1; r * 90 < h - 40; r++) for (let c = 0; c < 2; c++) pen(ctx, `M${x + 30 + c * (w / 2)},${-h + r * 90} l${w / 4},0 l0,40 l${-w / 4},0Z`, 3); } },
  hills: ctx => { shape(ctx, 'M-700,0 Q-460,-300 -180,-120 Q60,-320 360,-140 Q560,-260 720,-80 L720,0Z', accI(2), 5, 22); for (let i = 0; i < 6; i++) pen(ctx, `M${-640 + i * 220},-30 l40,-40 l40,40 M${-620 + i * 220},-30 l0,-30`, 3.5); },
  hut: ctx => { shape(ctx, 'M-150,0 L150,0 L150,-200 L-150,-200Z', null, 6); shape(ctx, 'M-200,-190 L0,-360 L200,-190Z', accI(6), 6, 10, 60); shape(ctx, 'M-40,0 L40,0 L40,-130 L-40,-130Z', null, 5); },
  cloud: (ctx, t) => withT(ctx, Math.sin(t * .4) * 30, 0, 0, 1, () => { shape(ctx, 'M-200,40 Q-250,40 -240,-10 Q-230,-60 -170,-50 Q-150,-120 -70,-110 Q-20,-170 60,-130 Q130,-150 150,-80 Q230,-90 230,-20 Q240,40 180,40Z', null, 6); pen(ctx, 'M-150,-10 Q-110,-40 -60,-20 M30,-60 Q70,-90 110,-60', 3.5); }),
  moon: (ctx, t) => { shape(ctx, 'M-20,-110 A110,110 0 1,0 90,60 A90,90 0 1,1 -20,-110Z', accI(3), 6, 12); for (let i = 0; i < 3; i++) dot(ctx, -40 + i * 26, -10 + (i % 2) * 40, 8 + i * 2, WBP.board); },
  stars: (ctx, t) => { const P = [[-480, -60], [-300, 80], [-120, -120], [60, 40], [240, -90], [420, 60], [-380, 220], [330, 230], [0, 200]]; P.forEach(([x, y], i) => { const k = .55 + .45 * Math.abs(Math.sin(t * 2 + i * 1.3)); withT(ctx, x, y, i * 17, k, () => pen(ctx, 'M0,-26 Q3,-3 26,0 Q3,3 0,26 Q-3,3 -26,0 Q-3,-3 0,-26Z', 4, i % 3 ? WBP.ink : accI(3))); }); },
  waves: (ctx, t) => { pen(ctx, 'M-720,-520 L720,-520', 6); for (let r = 0; r < 5; r++) { const y = -440 + r * 95, o = ((t * 40 + r * 60) % 160); let d = ''; for (let x = -760 + o - 160; x < 760; x += 160) d += `M${x},${y} q40,-${18 + r * 3} 80,0 q40,${18 + r * 3} 80,0 `; pen(ctx, d, 4 + r * .6, r === 2 ? accI(1) : WBP.ink); } },
  sail: (ctx, t) => withT(ctx, Math.sin(t * .5) * 40, Math.sin(t * 1.6) * 6, Math.sin(t * 1.6) * 3, 1, () => { shape(ctx, 'M-110,0 L110,0 L80,50 L-80,50Z', accI(6), 5, 10); pen(ctx, 'M0,0 L0,-200', 5); shape(ctx, 'M6,-190 L100,-20 L6,-20Z', null, 5); shape(ctx, 'M-6,-160 L-80,-20 L-6,-20Z', accI(0), 4, 9); }),
  palm: (ctx, t) => { const w = Math.sin(t * 1.4) * 4; pen(ctx, 'M0,0 Q20,-200 -10,-430', 22); pen(ctx, 'M0,0 Q20,-200 -10,-430', 12, WBP.board); for (let i = 0; i < 6; i++) pen(ctx, `M${-4 + i * 2},${-60 - i * 62} l18,-10`, 4); withT(ctx, -10, -430, w, 1, () => { for (const a of [-160, -120, -60, -20, 30, 80]) withT(ctx, 0, 0, a, 1, () => shape(ctx, 'M0,0 Q120,-70 260,0 Q120,-30 0,0Z', accI(2), 5, 10)); for (const x of [-20, 16]) shape(ctx, `M${x},10 m-18,0 a18,18 0 1,0 36,0 a18,18 0 1,0 -36,0`, accI(6), 4, 8); }); },
  planet: (ctx, t) => { shape(ctx, 'M0,-120 A120,120 0 1,1 -.1,-120Z', accI(4), 6, 14); withT(ctx, 0, 0, -18, 1, () => { pen(ctx, 'M-230,0 Q0,90 230,0', 6); pen(ctx, 'M-230,0 Q-180,-40 -110,-50 M230,0 Q180,-40 110,-50', 4); }); pen(ctx, 'M-60,-60 Q-20,-80 20,-70', 4); },
  tower: (ctx, t) => { pen(ctx, 'M-50,0 L-30,-520 M50,0 L30,-520 M-40,-200 L40,-200 M-36,-360 L36,-360', 7); shape(ctx, 'M-120,-520 L120,-520 L90,-640 L-90,-640Z', null, 6); hatch(ctx, 'M-100,-540 L100,-540 L80,-620 L-80,-620Z', accI(1), 16); shape(ctx, 'M-60,-640 L60,-640 L40,-680 L-40,-680Z', null, 5); pen(ctx, 'M0,-680 L0,-740', 5); const b = Math.sin(t * 5) > 0; if (b) dot(ctx, 0, -748, 12, accI(0)); },
  runway: (ctx, t) => { pen(ctx, 'M-720,-60 L720,-60 M-720,-160 L720,-160', 6); let d = ''; for (let x = -680; x < 700; x += 150) d += `M${x},-110 l80,0 `; pen(ctx, d, 8, accI(3)); },
  globe: (ctx, t) => { shape(ctx, 'M0,-220 A220,220 0 1,1 -.1,-220Z', accI(1), 6, 20, 30); pen(ctx, 'M-220,0 L220,0 M-190,-110 Q0,-90 190,-110 M-190,110 Q0,90 190,110', 3.5); withT(ctx, 0, 0, 0, 1, () => { const o = Math.sin(t * .6) * 60; pen(ctx, `M${o},-220 Q${o + 110},0 ${o},220 M${o - 90},-200 Q${o - 160},0 ${o - 90},200`, 3.5); }); shape(ctx, 'M-120,-80 Q-60,-150 10,-110 Q30,-50 -30,-20 Q-80,20 -120,-30Z', accI(2), 5, 10); shape(ctx, 'M40,30 Q110,0 140,60 Q120,130 60,120 Q20,80 40,30Z', accI(2), 5, 10); },
  compass: (ctx, t) => { shape(ctx, 'M0,-110 A110,110 0 1,1 -.1,-110Z', null, 6); withT(ctx, 0, 0, Math.sin(t * 1.2) * 8, 1, () => { shape(ctx, 'M0,-90 L22,0 L-22,0Z', accI(0), 4, 8); shape(ctx, 'M0,90 L22,0 L-22,0Z', null, 4); }); hand(ctx, 'U', 46, 0, -140, WBP.ink); },
  islands: (ctx, t) => { shape(ctx, 'M-560,-260 Q-470,-330 -360,-290 Q-300,-230 -380,-200 Q-480,-180 -560,-260Z', accI(2), 6, 14); shape(ctx, 'M-220,-120 Q-100,-200 40,-150 Q120,-90 20,-60 Q-120,-40 -220,-120Z', accI(2), 6, 14); shape(ctx, 'M220,-300 Q320,-380 470,-320 Q540,-250 420,-230 Q300,-220 220,-300Z', accI(2), 6, 14); shape(ctx, 'M260,-40 Q340,-90 420,-50 Q430,0 360,10 Q280,10 260,-40Z', accI(2), 6, 14); let d = ''; for (let x = -640; x < 660; x += 120) d += `M${x},${-470 + (x % 240 ? 10 : -10)} q30,-12 60,0 `; pen(ctx, d, 3.5, accI(1)); },
};
type Place = [string, 'floor' | 'wall' | 'sky', number, number];
/** perabot yang sudah ada di latar sketsa (nama benda props) */
export const WB_SET_HAS: Partial<Record<WbSetName, string[]>> = { home: ['sofa', 'window'], bedroom: ['bed', 'window', 'clock', 'alarm-clock'], kitchen: ['clock'], office: ['desk', 'clock'], school: ['blackboard'], hospital: ['hospital-bed'], park: ['tree', 'bench'] };
const SETS: Record<WbSetName, Place[]> = {
  home: [['window', 'wall', .5, 1], ['sofa', 'floor', .5, 1], ['lamp', 'floor', .07, .9], ['plant', 'floor', .93, 1]],
  bedroom: [['moonwin', 'wall', .5, 1], ['bed', 'floor', .5, 1], ['clock', 'wall', .1, .8]],
  kitchen: [['counter', 'floor', .5, 1], ['shelf', 'wall', .5, 1], ['clock', 'wall', .9, .8]],
  office: [['desk', 'floor', .5, 1], ['clock', 'wall', .5, .9], ['plant', 'floor', .93, 1], ['binder', 'wall', .08, .8]],
  school: [['board', 'wall', .5, 1], ['sdesk', 'floor', .5, 1], ['clock', 'wall', .92, .7]],
  hospital: [['hbed', 'floor', .5, 1], ['cross', 'wall', .5, .8], ['iv', 'floor', .92, 1]],
  park: [['tree', 'floor', .07, 1.1], ['tree', 'floor', .95, .85], ['bench', 'floor', .5, 1], ['sun', 'sky', .84, 1], ['birds', 'sky', .3, 1], ['bush', 'floor', .3, .8]],
  street: [['skyline', 'floor', .5, 1], ['post', 'floor', .06, 1], ['post', 'floor', .94, 1]],
  village: [['hills', 'floor', .5, 1], ['sun', 'sky', .2, .9], ['hut', 'floor', .86, 1], ['birds', 'sky', .6, 1]],
  sky: [['cloud', 'sky', .22, 1], ['cloud', 'wall', .8, .7], ['sun', 'sky', .86, .9], ['birds', 'sky', .52, 1], ['cloud', 'floor', .5, .8]],
  night: [['moon', 'sky', .8, 1], ['stars', 'sky', .5, 1], ['cloud', 'wall', .25, .7]],
  sea: [['waves', 'floor', .5, 1], ['sun', 'sky', .82, .9], ['birds', 'sky', .3, 1], ['sail', 'floor', .82, .6]],
  beach: [['waves', 'floor', .5, 1], ['palm', 'floor', .1, 1], ['sun', 'sky', .8, .9], ['birds', 'sky', .45, .9]],
  space: [['stars', 'sky', .5, 1.1], ['stars', 'wall', .5, 1], ['planet', 'sky', .84, .9], ['moon', 'wall', .12, .6]],
  airport: [['tower', 'floor', .14, 1], ['runway', 'floor', .5, 1], ['cloud', 'sky', .7, .8], ['birds', 'sky', .35, .8]],
  map: [['islands', 'floor', .5, 1], ['compass', 'sky', .86, .8]],
};
const NO_FLOOR = new Set<string>(['sky', 'night', 'space', 'map', 'sea', 'beach']);
/** latar sketsa (k 0→1 = tergambar dari kiri ke kanan). Kembalikan posisi ujung spidol. */
export function drawWbSet(ctx: Ctx, F: { W: number; H: number; u: number; v: boolean; floor: number }, set: WbSetName, k: number, t: number, omit?: string[]): [number, number] | null {
  const S = SETS[set]; if (!S || k <= 0) return null; const u = F.u * (F.v ? 1 : .78);
  const wallY = F.v ? F.floor - 900 * F.u : F.floor - 640 * F.u, skyY = F.v ? F.H * .3 : F.H * .3;
  ctx.save(); if (k < 1) { ctx.beginPath(); ctx.rect(-50, -F.H, (F.W + 100) * k, F.H * 3); ctx.clip(); }
  ctx.globalAlpha *= WBP.white ? .55 : .5;
  // garis lantai
  if (!NO_FLOOR.has(set)) pen(ctx, `M${F.W * .01},${F.floor + 6} Q${F.W * .3},${F.floor + 14} ${F.W * .5},${F.floor + 4} Q${F.W * .75},${F.floor - 6} ${F.W * .99},${F.floor + 8}`, 6);
  for (const [name, at, fx, sc] of S) { if (omit?.includes(name)) continue; const y = at === 'floor' ? F.floor : at === 'wall' ? wallY : skyY; withT(ctx, F.W * fx, y, 0, u * sc, () => IT[name](ctx, t)); }
  ctx.restore();
  return k < 1 ? [F.W * k, F.floor - (wallY < F.floor ? (F.floor - wallY) * (.3 + .6 * Math.abs(((k * 6) % 2) - 1)) : 0)] : null;
}

// =========================================================================================
// BENDA IKON SKETCHNOTE (menggantikan benda kartun di gaya whiteboard)
// =========================================================================================
type PropFn = (ctx: Ctx, t: number, a: { progress: number; color?: string }) => void;
const coinD = 'M0,-120 A120,120 0 1,1 -.1,-120Z';
export const WB_PROPS: Record<string, PropFn> = {
  coin: (ctx, t) => { const w = Math.max(.2, Math.abs(Math.cos(t * 2.5))); withT(ctx, 0, 0, 0, 1, () => { shape(ctx, coinD, accI(3), 7, 13); pen(ctx, 'M0,-90 A90,90 0 1,1 -.1,-90Z', 4); hand(ctx, '$', 140, 0, 4, WBP.ink); }, w, 1); },
  coins: (ctx, t) => { for (let i = 0; i < 5; i++) shape(ctx, `M-110,${80 - i * 36} Q-110,${50 - i * 36} 0,${50 - i * 36} Q110,${50 - i * 36} 110,${80 - i * 36} Q110,${110 - i * 36} 0,${110 - i * 36} Q-110,${110 - i * 36} -110,${80 - i * 36}Z`, accI(3), 6, 13); withT(ctx, 150, 60, 0, .6, () => WB_PROPS.coin(ctx, t, { progress: 1 })); },
  money: ctx => withT(ctx, 0, 0, -8, 1, () => { for (let i = 2; i >= 0; i--) withT(ctx, i * 18, -i * 18, 0, 1, () => { shape(ctx, 'M-210,-100 L210,-100 L210,100 L-210,100Z', accI(2), 6, 20); pen(ctx, 'M-180,-72 L180,-72 L180,72 L-180,72Z', 3.5); }); shape(ctx, 'M0,-56 A56,56 0 1,1 -.1,-56Z', null, 5); hand(ctx, '$', 90, 0, 4); }),
  piggy: (ctx, t) => { const c = accI(5); shape(ctx, 'M-210,20 Q-220,-140 -40,-160 Q170,-170 210,-20 Q230,130 40,150 Q-200,160 -210,20Z', c, 7, 16); shape(ctx, 'M-120,-150 L-96,-216 L-44,-160Z', c, 6, 10); for (const x of [-120, -40, 60, 140]) shape(ctx, `M${x - 22},130 L${x + 22},130 L${x + 22},190 L${x - 22},190Z`, c, 5, 10); shape(ctx, 'M190,-50 Q250,-50 250,0 Q250,40 196,40Z', null, 6); dot(ctx, 220, -14, 7); dot(ctx, 222, 16, 7); dot(ctx, 120, -70, 9); pen(ctx, 'M-40,-160 L40,-162', 10); pen(ctx, 'M-210,0 Q-260,-10 -250,-50 Q-240,-70 -226,-50', 5); const k = (t * .8) % 1; if (k < .6) withT(ctx, 0, -230 + k * 100, 0, .4, () => WB_PROPS.coin(ctx, t, { progress: 1 })); },
  bulb: (ctx, t) => { ctx.save(); ctx.globalAlpha *= .5 + .4 * Math.abs(Math.sin(t * 3)); for (let i = 0; i < 9; i++) withT(ctx, 0, -60, i * 40, 1, () => pen(ctx, 'M0,-190 L0,-240', 7, accI(3))); ctx.restore(); shape(ctx, 'M-60,60 Q-140,0 -124,-84 Q-100,-180 0,-184 Q100,-180 124,-84 Q140,0 60,60Z', accI(3), 7, 15); pen(ctx, 'M-30,50 L-18,-40 Q0,-70 18,-40 L30,50', 5); shape(ctx, 'M-62,62 L62,62 L54,140 L-54,140Z', null, 6); pen(ctx, 'M-60,90 L60,90 M-56,116 L56,116', 4); },
  clock: (ctx, t, a) => { shape(ctx, 'M0,-180 A180,180 0 1,1 -.1,-180Z', null, 7); pen(ctx, 'M0,-150 A150,150 0 1,1 -.1,-150Z', 3.5); for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6; hand(ctx, `${i || 12}`, 40, Math.sin(an) * 122, -Math.cos(an) * 122); } withT(ctx, 0, 0, 360 * a.progress * 3, 1, () => pen(ctx, 'M0,10 L0,-110', 7, accI(0))); withT(ctx, 0, 0, 30 * a.progress * 3 + 60, 1, () => pen(ctx, 'M0,0 L0,-70', 10)); dot(ctx, 0, 0, 10); pen(ctx, 'M-150,-170 L-120,-200 M150,-170 L120,-200', 8); },
  phone: (ctx, t) => { shape(ctx, 'M-110,-210 Q-110,-230 -90,-230 L90,-230 Q110,-230 110,-210 L110,210 Q110,230 90,230 L-90,230 Q-110,230 -110,210Z', null, 7); hatch(ctx, 'M-86,-180 L86,-180 L86,170 L-86,170Z', accI(1), 22); pen(ctx, 'M-86,-180 L86,-180 L86,170 L-86,170Z', 4); dot(ctx, 0, 200, 9); const k = Math.sin(t * 8) > .3 ? 1 : 0; if (k) pen(ctx, 'M140,-160 Q170,-130 140,-100 M170,-190 Q220,-130 170,-70', 6); shape(ctx, 'M-60,-140 L50,-140 Q60,-140 60,-120 L60,-80 Q60,-60 40,-60 L-20,-60 L-40,-40 L-40,-60 Q-60,-60 -60,-80Z', null, 4); },
  check: ctx => { shape(ctx, 'M0,-170 A170,170 0 1,1 -.1,-170Z', accI(2), 7, 18); pen(ctx, 'M-90,0 L-26,70 L100,-80', 26); },
  cross: ctx => { shape(ctx, 'M0,-170 A170,170 0 1,1 -.1,-170Z', accI(0), 7, 18); pen(ctx, 'M-70,-70 L70,70 M70,-70 L-70,70', 26); },
  heart: (ctx, t) => { const s = 1 + .06 * Math.sin(t * 6); withT(ctx, 0, 0, 0, s, () => { shape(ctx, 'M0,140 Q-200,10 -150,-100 Q-100,-180 0,-90 Q100,-180 150,-100 Q200,10 0,140Z', accI(0), 7, 14); pen(ctx, 'M-110,-90 Q-90,-120 -60,-116', 6, WBP.board); }); },
  'chart-up': (ctx, t, a) => { pen(ctx, 'M-200,190 L210,190 M-200,190 L-200,-200', 7); const hs = [.25, .4, .35, .65, .95]; hs.forEach((h, i) => { const k = easeOut(seg(a.progress * 2, i * .12, i * .12 + .4)); const hh = 300 * h * k; if (hh > 4) shape(ctx, `M${-170 + i * 74},186 L${-120 + i * 74},186 L${-120 + i * 74},${186 - hh} L${-170 + i * 74},${186 - hh}Z`, i === 4 ? accI(2) : accI(1), 5, 12); }); const k = easeOut(seg(a.progress * 2, .5, 1)); if (k > 0) { pen(ctx, `M-170,120 L${lerp(-170, 150, k)},${lerp(120, -200, k)}`, 8, accI(0)); if (k > .95) pen(ctx, 'M110,-190 L152,-202 L146,-160', 8, accI(0)); } },
  'chart-down': (ctx, t, a) => { pen(ctx, 'M-200,190 L210,190 M-200,190 L-200,-200', 7); const hs = [.95, .7, .6, .35, .15]; hs.forEach((h, i) => { const hh = 300 * h; shape(ctx, `M${-170 + i * 74},186 L${-120 + i * 74},186 L${-120 + i * 74},${186 - hh} L${-170 + i * 74},${186 - hh}Z`, i === 4 ? accI(0) : accI(1), 5, 12); }); const k = easeOut(seg(a.progress * 2, .3, 1)); if (k > 0) pen(ctx, `M-170,-180 L${lerp(-170, 160, k)},${lerp(-180, 120, k)}`, 8, accI(0)); },
  book: ctx => { shape(ctx, 'M0,-120 Q-110,-160 -220,-120 L-220,130 Q-110,96 0,130Z', null, 6); shape(ctx, 'M0,-120 Q110,-160 220,-120 L220,130 Q110,96 0,130Z', null, 6); for (let i = 0; i < 4; i++) pen(ctx, `M-180,${-70 + i * 45} Q-110,${-90 + i * 45} -40,${-74 + i * 45} M40,${-74 + i * 45} Q110,${-90 + i * 45} 180,${-70 + i * 45}`, 3.5); shape(ctx, 'M150,-140 L190,-140 L190,-40 L170,-60 L150,-40Z', accI(0), 4, 8); },
  laptop: ctx => { shape(ctx, 'M-200,-260 L200,-260 L200,0 L-200,0Z', null, 7); hatch(ctx, 'M-170,-230 L170,-230 L170,-30 L-170,-30Z', accI(1), 20); pen(ctx, 'M-120,-190 L60,-190 M-120,-150 L110,-150 M-120,-110 L20,-110', 6); shape(ctx, 'M-250,0 L250,0 L220,44 L-220,44Z', null, 6); },
  gift: (ctx, t) => { const c = accI(4); shape(ctx, 'M-170,-60 L170,-60 L170,170 L-170,170Z', c, 7, 18); shape(ctx, 'M-190,-130 L190,-130 L190,-60 L-190,-60Z', c, 7, 18); shape(ctx, 'M-26,-130 L26,-130 L26,170 L-26,170Z', null, 5); pen(ctx, 'M0,-130 Q-110,-260 -100,-150 Q-90,-120 0,-130 Q90,-120 100,-150 Q110,-260 0,-130', 7); },
  magnifier: (ctx, t) => withT(ctx, 0, 0, -20 + Math.sin(t * 2) * 6, 1, () => { pen(ctx, 'M80,80 L210,210', 30); pen(ctx, 'M80,80 L210,210', 18, WBP.board); shape(ctx, 'M-20,-130 A120,120 0 1,1 -20.1,-130Z', null, 8); hatch(ctx, 'M-20,-104 A94,94 0 1,1 -20.1,-104Z', accI(1), 26); pen(ctx, 'M-80,-60 Q-60,-96 -20,-100', 6); }),
  calendar: ctx => { shape(ctx, 'M-200,-160 L200,-160 L200,200 L-200,200Z', null, 7); shape(ctx, 'M-200,-160 L200,-160 L200,-80 L-200,-80Z', accI(0), 6, 14); pen(ctx, 'M-120,-200 L-120,-130 M120,-200 L120,-130', 10); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) pen(ctx, `M${-150 + c * 90},${-40 + r * 80} l40,0`, 5); pen(ctx, 'M60,40 l20,24 l44,-50', 8, accI(2)); },
  'arrow-up': (ctx, t) => withT(ctx, 0, Math.sin(t * 3) * 10, 0, 1, () => shape(ctx, 'M0,-200 L160,-20 L60,-20 L60,190 L-60,190 L-60,-20 L-160,-20Z', accI(2), 7, 16)),
  'arrow-down': (ctx, t) => withT(ctx, 0, -Math.sin(t * 3) * 10, 0, 1, () => shape(ctx, 'M0,200 L160,20 L60,20 L60,-190 L-60,-190 L-60,20 L-160,20Z', accI(0), 7, 16)),
  house: ctx => { shape(ctx, 'M-170,0 L170,0 L170,190 L-170,190Z', null, 7); shape(ctx, 'M-220,10 L0,-200 L220,10Z', accI(0), 7, 14); shape(ctx, 'M-40,190 L-40,70 L40,70 L40,190Z', accI(6), 5, 10); pen(ctx, 'M80,50 L140,50 L140,110 L80,110Z M110,50 L110,110 M80,80 L140,80', 4); pen(ctx, 'M110,-120 L110,-190 L150,-190 L150,-80', 6); },
  cup: (ctx, t) => { shape(ctx, 'M-120,-100 L120,-100 L100,140 L-100,140Z', accI(6), 7, 14); pen(ctx, 'M120,-60 Q200,-60 190,10 Q180,60 106,70', 8); for (let i = 0; i < 3; i++) { const k = (t * .6 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - k; pen(ctx, `M${-50 + i * 50},${-120 - k * 80} q-20,-30 0,-60 q20,-30 0,-60`, 5); ctx.restore(); } },
  pill: ctx => withT(ctx, 0, 0, -30, 1, () => { shape(ctx, 'M-180,0 Q-180,-70 -110,-70 L0,-70 L0,70 L-110,70 Q-180,70 -180,0Z', accI(0), 7, 14); shape(ctx, 'M0,-70 L110,-70 Q180,-70 180,0 Q180,70 110,70 L0,70Z', null, 7); }),
};
