/**
 * Wayang Bayangan: tokoh wayang kulit berukir (menghadap samping, bersendi, bertongkat)
 * yang memerankan naskah memakai mesin adegan yang sama dengan Kartun Flat / Paper Cut.
 * Panggung: kelir (layar kain) bercahaya blencong, latar adegan jadi bayangan samar,
 * tokoh & benda = kulit berwarna tembus cahaya + bayangan jatuh di kain, gedebog di bawah,
 * gunungan untuk pembuka, pergantian adegan, dan penutup.
 * Koordinat tokoh sama dengan tokoh flat: (0,0) = pinggul, telapak kaki di y≈262, menghadap +x.
 */
import { Ctx, ell, withT } from './core';
import { Look, CharState, armsOf, PRESETS } from './character';
import type { Frame } from './backgrounds';
import { carried } from './puppet';

export const INK = '#1A0F08';
export const GOLD = '#D9A13B', GOLD2 = '#F4D27A', RED = '#A82E25', DEEP = '#6E1A14';
const FACE: Record<string, string> = { light: '#D9A13B', tan: '#C27E36', dark: '#2A1D16', pale: '#EDE6D8' };

const pcache = new Map<string, Path2D>();
const P = (d: string) => { let p = pcache.get(d); if (!p) { p = new Path2D(d); pcache.set(d, p); } return p; };
/** isi + garis tepi tinta */
export function fp(ctx: Ctx, d: string, fill: string, lw = 4) {
  const p = P(d); ctx.fillStyle = fill; ctx.fill(p);
  if (lw > 0) { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(p); }
}
/** lubang tatahan (ukiran titik) di dalam bentuk */
export function holes(ctx: Ctx, d: string, x0: number, y0: number, x1: number, y1: number, step = 15, r = 2.6, col = 'rgba(255,236,190,.75)') {
  ctx.save(); ctx.clip(P(d)); ctx.fillStyle = col; ctx.beginPath();
  let row = 0;
  for (let y = y0; y <= y1; y += step * .8, row++) for (let x = x0 + (row % 2 ? step / 2 : 0); x <= x1; x += step) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); }
  ctx.fill(); ctx.restore();
}
/** garis-garis parang (motif batik miring) */
export function parang(ctx: Ctx, d: string, x0: number, y0: number, x1: number, y1: number, col: string) {
  ctx.save(); ctx.clip(P(d)); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath();
  for (let k = x0 - (y1 - y0); k < x1; k += 26) { ctx.moveTo(k, y1); ctx.lineTo(k + (y1 - y0), y0); }
  ctx.stroke(); ctx.restore();
}
/** pita (lengan/kaki) meruncing dari (x1,y1) ke (x2,y2) */
export function limb(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, w1: number, w2: number, col: string) {
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a);
  const d = `M${x1 + nx * w1},${y1 + ny * w1} L${x2 + nx * w2},${y2 + ny * w2} Q${x2 + Math.cos(a) * w2 * 1.4},${y2 + Math.sin(a) * w2 * 1.4} ${x2 - nx * w2},${y2 - ny * w2} L${x1 - nx * w1},${y1 - ny * w1} Q${x1 - Math.cos(a) * w1 * 1.3},${y1 - Math.sin(a) * w1 * 1.3} ${x1 + nx * w1},${y1 + ny * w1}Z`;
  ctx.fillStyle = col; const p = new Path2D(d); ctx.fill(p); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke(p);
}
export function pin(ctx: Ctx, x: number, y: number, r = 6) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = GOLD2; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); }
export function rod(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, w: number) {
  ctx.save(); ctx.strokeStyle = '#2E1B0E'; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = 'rgba(214,160,90,.35)'; ctx.lineWidth = w * .3; ctx.beginPath(); ctx.moveTo(x1 - w * .15, y1); ctx.lineTo(x2 - w * .15, y2); ctx.stroke(); ctx.restore();
}

/** tangan wayang: jari panjang lentik searah lengan bawah */
function hand(ctx: Ctx, x: number, y: number, ang: number, col: string, kind: string) {
  withT(ctx, x, y, ang, 1, () => {
    if (kind === 'fist' || kind === 'hold') fp(ctx, 'M-6,-13 Q16,-17 24,-4 Q26,10 12,14 Q-4,16 -8,8Z', col, 3);
    else if (kind === 'point') fp(ctx, 'M-6,-12 Q14,-14 22,-8 L62,-6 Q68,-2 62,2 L24,4 Q20,14 6,14 Q-6,14 -8,6Z', col, 3);
    else fp(ctx, 'M-6,-12 Q20,-16 30,-10 L58,-12 Q64,-8 58,-4 L34,-2 L56,4 Q61,9 55,11 L30,8 Q22,16 6,14 Q-6,14 -8,6Z', col, 3);
  });
}

/** satu lengan dari bahu (sx,sy) lewat siku ke tangan; tongkat tuding dari tangan ke bawah */
function arm(ctx: Ctx, sx: number, sy: number, e: [number, number], h: [number, number], type: string, skin: string, sleeve: string | null, rods: boolean) {
  const [ex, ey] = e, [hx, hy] = h;
  limb(ctx, sx, sy, ex, ey, 15, 11, sleeve ?? skin);
  if (!sleeve) { const k = .3, bx = sx + (ex - sx) * k, by = sy + (ey - sy) * k; ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(ey - sy, ex - sx)); fp(ctx, 'M-8,-17 L8,-17 L10,17 L-10,17Z', GOLD, 2.5); ctx.restore(); } // kelat bahu
  limb(ctx, ex, ey, hx, hy, 11, 8, skin);
  hand(ctx, hx, hy, Math.atan2(hy - ey, hx - ex) * 180 / Math.PI, skin, type);
  pin(ctx, sx, sy, 6); pin(ctx, ex, ey, 5);
  if (rods) rod(ctx, hx, hy, hx * .45 + 30, 262 + 560, 5);
}

/** tutup kepala / rambut (profil, menghadap kanan); titik acuan = tengah kepala */
function headwear(ctx: Ctx, L: Look) {
  const hc = L.hairColor && !/^#(F|E|D|C9)/i.test(L.hairColor) ? L.hairColor : '#1C130E';
  const hair = L.hair ?? 'short';
  if (L.tokoh && tokohHead(ctx, L.tokoh)) return;
  if (L.putri && hair !== 'hijab') { // gelung keling + jamang emas + ronce bunga
    fp(ctx, 'M-30,-44 Q-70,-40 -84,-6 Q-96,30 -70,44 Q-44,50 -36,24 Q-50,10 -40,-12Z', '#1C130E', 3);
    ctx.beginPath(); ctx.arc(-74, 18, 26, 0, Math.PI * 2); ctx.fillStyle = '#1C130E'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-92 + i * 4, 40 + i * 14, 6, 0, Math.PI * 2); ctx.fillStyle = '#F4EAD2'; ctx.fill(); ctx.stroke(); }
    fp(ctx, 'M40,-34 Q30,-72 -8,-74 Q-52,-70 -54,-22 Q-40,-36 0,-42 Q24,-44 40,-34Z', '#1C130E', 3);
    fp(ctx, 'M-46,-40 Q-6,-62 38,-40 L36,-30 Q-4,-50 -44,-28Z', GOLD, 2.5); // jamang
    fp(ctx, 'M6,-58 L14,-80 L22,-58Z', GOLD, 2);
    return;
  }
  if (L.crown) { // makuta + garuda mungkur
    fp(ctx, 'M-46,-34 Q-80,-50 -96,-20 Q-104,10 -82,24 Q-92,-4 -70,-12 Q-58,-14 -46,-4Z', GOLD, 3);
    fp(ctx, 'M-44,-30 L40,-34 Q44,-60 30,-80 L18,-120 L6,-96 L-8,-132 L-20,-96 L-34,-116 L-40,-78 Q-52,-56 -44,-30Z', GOLD, 3.5);
    holes(ctx, 'M-44,-30 L40,-34 Q44,-60 30,-80 L18,-120 L6,-96 L-8,-132 L-20,-96 L-34,-116 L-40,-78 Q-52,-56 -44,-30Z', -50, -130, 45, -30, 13, 2.4);
    for (const [x, y] of [[-4, -52], [20, -50], [-26, -50]]) { ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fillStyle = RED; ctx.fill(); ctx.stroke(); }
    return;
  }
  if (hair === 'hijab') { fp(ctx, 'M42,-36 Q30,-74 -10,-76 Q-62,-72 -64,-16 Q-66,40 -54,90 L10,96 Q-10,60 -6,30 Q20,28 30,6 Q10,4 6,-10 Q30,-20 42,-36Z', hc, 3.5); holes(ctx, 'M42,-36 Q30,-74 -10,-76 Q-62,-72 -64,-16 Q-66,40 -54,90 L10,96 Q-10,60 -6,30Z', -66, -76, 44, 96, 18, 2.2, 'rgba(255,240,210,.45)'); return; }
  if (hair === 'bun') { fp(ctx, 'M40,-34 Q30,-70 -8,-72 Q-52,-68 -54,-20 Q-50,-2 -40,6 Q-30,-30 0,-38 Q24,-40 40,-34Z', hc, 3); ctx.beginPath(); ctx.arc(-58, -34, 24, 0, Math.PI * 2); ctx.fillStyle = hc; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); fp(ctx, 'M-60,-70 L-48,-58 L-70,-6 L-78,-14Z', GOLD, 2.5); return; }
  if (hair === 'long' || hair === 'wavy' || hair === 'ghost' || hair === 'ponytail') {
    const tip = hair === 'ghost' ? 230 : 140;
    fp(ctx, `M40,-34 Q30,-72 -8,-74 Q-56,-70 -58,-20 Q-66,${tip * .5} -80,${tip} Q-50,${tip * .7} -34,${tip * .8} Q-40,${tip * .4} -36,10 Q-30,-30 0,-38 Q24,-40 40,-34Z`, hc, 3); return;
  }
  if (hair === 'tuft') { fp(ctx, 'M30,-40 Q40,-74 14,-80 Q0,-62 10,-44Z', hc, 3); fp(ctx, 'M36,-30 Q26,-62 -6,-64 Q-44,-60 -48,-24 Q-30,-40 0,-44 Q22,-44 36,-30Z', hc, 3); return; }
  if (hair === 'quiff') { fp(ctx, 'M46,-30 Q60,-60 30,-76 Q0,-90 -30,-72 Q-56,-56 -50,-14 Q-38,-34 -10,-40 Q20,-42 46,-30Z', hc, 3); return; }
  if (hair === 'elder') { fp(ctx, 'M-30,-40 Q-58,-30 -58,4 Q-48,-6 -40,-2 Q-46,-20 -30,-28Z', '#EEE7DA', 3); return; }
  // blangkon (iket Jawa) + mondolan di belakang
  const bk = '#4A2C17';
  fp(ctx, 'M44,-30 Q40,-70 -4,-74 Q-50,-72 -56,-26 Q-56,-10 -48,0 Q-36,-20 -10,-30 Q16,-36 44,-30Z', bk, 3.5);
  parang(ctx, 'M44,-30 Q40,-70 -4,-74 Q-50,-72 -56,-26 Q-56,-10 -48,0 Q-36,-20 -10,-30 Q16,-36 44,-30Z', -60, -76, 46, 0, '#8A5A2E');
  ctx.beginPath(); ctx.arc(-58, -16, 17, 0, Math.PI * 2); ctx.fillStyle = bk; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  fp(ctx, 'M-64,0 L-84,26 L-70,28 L-56,8Z', bk, 2.5);
}

/** wajah profil + ekspresi; titik acuan = tengah kepala (0,0), muka menghadap +x */
function head(ctx: Ctx, L: Look, st: CharState, face: string) {
  const e = st.expr; const rough = e === 'angry';
  // rambut panjang/hijab di belakang kepala sudah termasuk headwear; kepala dulu
  const d = rough
    ? 'M-34,46 Q-56,20 -52,-14 Q-46,-56 0,-58 Q40,-56 46,-30 L58,-14 Q74,-8 70,6 L58,10 Q62,20 54,26 Q58,36 44,40 Q30,52 14,50 L12,62 L-20,62Z'
    : 'M-34,46 Q-56,20 -52,-14 Q-46,-56 0,-58 Q36,-56 44,-34 Q52,-24 56,-14 Q76,-2 80,8 Q66,8 58,8 Q60,16 56,20 Q60,28 52,32 Q42,44 18,46 L14,62 L-20,62Z';
  if (!L.putri && (L.hair === 'long' || L.hair === 'wavy' || L.hair === 'ghost' || L.hair === 'ponytail' || L.hair === 'hijab')) headwear(ctx, L);
  fp(ctx, d, face, 3.5);
  // mata
  const ey = -16, ex = 30; ctx.save(); ctx.fillStyle = face === FACE.dark ? '#F2E4C4' : INK; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  if (st.blink || e === 'sleepy') { ctx.beginPath(); ctx.moveTo(ex - 12, ey); ctx.lineTo(ex + 10, ey + 1); ctx.stroke(); }
  else if (e === 'happy' || e === 'wink') { ctx.beginPath(); ctx.moveTo(ex - 12, ey + 2); ctx.quadraticCurveTo(ex, ey - 8, ex + 10, ey + 2); ctx.stroke(); }
  else if (e === 'shock' || e === 'scared' || rough) { ctx.beginPath(); ctx.ellipse(ex, ey, 9, 8, 0, 0, Math.PI * 2); ctx.fillStyle = '#F7EBD0'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(ex + 2, ey, 4, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); }
  else if (L.tokoh === 'bima' || L.tokoh === 'gatotkaca') { ctx.beginPath(); ctx.ellipse(ex, ey, 11, 9, 0, 0, Math.PI * 2); ctx.fillStyle = '#F7EBD0'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(ex + 3, ey, 5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); } // mata thelengan
  else { ctx.beginPath(); ctx.moveTo(ex - 14, ey); ctx.quadraticCurveTo(ex, ey - 7, ex + 12, ey - 1); ctx.quadraticCurveTo(ex, ey + 5, ex - 14, ey); ctx.fill(); ctx.stroke(); }
  // alis
  ctx.beginPath();
  if (e === 'sad' || e === 'worry' || e === 'scared') { ctx.moveTo(ex - 14, ey - 18); ctx.quadraticCurveTo(ex, ey - 12, ex + 12, ey - 8); }
  else if (rough) { ctx.moveTo(ex - 14, ey - 20); ctx.lineTo(ex + 12, ey - 12); }
  else { ctx.moveTo(ex - 16, ey - 12); ctx.quadraticCurveTo(ex, ey - 22, ex + 16, ey - 14); }
  ctx.stroke();
  // mulut: bergerak ikut suara
  const m = e === 'talk' ? st.mouth : e === 'shock' ? .8 : 0;
  ctx.beginPath(); ctx.moveTo(44, 20); ctx.lineTo(58, 20 + m * 2); ctx.lineTo(44, 22 + m * 10); ctx.closePath(); ctx.fillStyle = '#5A120C'; ctx.fill();
  if (e === 'happy') { ctx.beginPath(); ctx.moveTo(40, 22); ctx.quadraticCurveTo(48, 28, 56, 20); ctx.stroke(); }
  if (e === 'sad') { ctx.beginPath(); ctx.moveTo(40, 28); ctx.quadraticCurveTo(48, 22, 56, 26); ctx.stroke(); }
  if (L.glasses) { ctx.beginPath(); ctx.arc(ex, ey, 13, 0, Math.PI * 2); ctx.moveTo(ex - 13, ey); ctx.lineTo(-10, ey - 4); ctx.stroke(); }
  if (L.beard || L.hair === 'elder') fp(ctx, 'M48,34 Q40,70 14,84 Q10,60 18,46 Q36,46 48,34Z', L.hair === 'elder' ? '#EEE7DA' : '#1C130E', 3);
  ctx.restore();
  // sumping (hiasan telinga)
  fp(ctx, 'M-14,-4 Q-34,-18 -40,6 Q-30,0 -26,14 Q-18,2 -14,-4Z', GOLD, 2.5);
  if (L.putri || !(L.hair === 'long' || L.hair === 'wavy' || L.hair === 'ghost' || L.hair === 'ponytail' || L.hair === 'hijab')) headwear(ctx, L);
}

/** kepala raksasa (buto): rambut gimbal, mata membelalak, hidung besar, taring */
function giantHead(ctx: Ctx, L: Look, st: CharState) {
  const mane = 'M10,-60 Q-30,-96 -70,-70 L-110,-84 L-92,-50 L-136,-40 L-100,-18 L-140,8 L-96,16 L-120,52 L-76,40 L-84,86 L-48,58 L-30,70 Q-50,10 -40,-30 Q-20,-56 10,-60Z';
  fp(ctx, mane, '#2A120A', 3.5); holes(ctx, mane, -140, -96, 10, 86, 16, 2.4, 'rgba(255,200,120,.45)');
  const d = 'M-34,50 Q-60,20 -54,-18 Q-46,-62 4,-62 Q44,-60 52,-30 Q66,-24 70,-10 Q92,-6 96,12 Q84,22 64,18 Q72,30 62,40 Q48,56 20,54 L16,66 L-22,66Z';
  fp(ctx, d, GIANT_FACE, 3.5); holes(ctx, d, -54, -62, 96, 66, 18, 2.2, 'rgba(255,214,160,.45)');
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3;
  // mata membelalak
  ctx.beginPath(); ctx.arc(30, -18, 15, 0, Math.PI * 2); ctx.fillStyle = '#F7EBD0'; ctx.fill(); ctx.stroke();
  const lk = st.expr === 'shock' || st.expr === 'scared' ? 0 : 4; ctx.beginPath(); ctx.arc(32 + lk, -18, 7, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.moveTo(8, -40); ctx.lineTo(50, -30); ctx.lineWidth = 7; ctx.stroke(); ctx.lineWidth = 3; // alis tebal
  // mulut lebar + taring
  const m = st.expr === 'talk' ? st.mouth : st.expr === 'angry' || st.expr === 'shock' ? .7 : .25;
  ctx.beginPath(); ctx.moveTo(30, 30); ctx.lineTo(70, 26 + m * 4); ctx.lineTo(34, 36 + m * 16); ctx.closePath(); ctx.fillStyle = '#4A0E08'; ctx.fill(); ctx.stroke();
  for (const [x, y, h] of [[44, 28, 14], [60, 27, 12]] as const) { ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fillStyle = '#F7EBD0'; ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(40, 34 + m * 12); ctx.lineTo(46, 20 + m * 10); ctx.lineTo(50, 34 + m * 12); ctx.closePath(); ctx.fillStyle = '#F7EBD0'; ctx.fill(); ctx.stroke();
  ctx.restore();
  // anting & mahkota kecil (bila raja raksasa)
  fp(ctx, 'M-14,-4 Q-34,-18 -40,6 Q-30,0 -26,14 Q-18,2 -14,-4Z', GOLD, 2.5);
  if (L.crown) headwear(ctx, L);
}

const SKIRT_LONG = new Set(['dress', 'robe', 'ghost-dress', 'traditional']);
const FEMALE_HAIR = new Set(['bun', 'hijab', 'wavy', 'long', 'ponytail']);

/** Tokoh wayang kulit. Pakai mesin pose/ekspresi yang sama dengan tokoh flat. */
export function drawWayang(ctx: Ctx, L: Look, st: CharState, rods = true) {
  // dalang menggerakkan wayang: melayang & terangguk saat berjalan, bergoyang pelan saat diam
  const bob = st.walking ? -Math.abs(Math.sin(st.walkPhase * .5)) * (st.running ? 22 : 14) : 0;
  const tilt = st.walking ? Math.sin(st.walkPhase * .5) * 2.5 + (st.running ? 6 : 2) : Math.sin(st.t * 1.1) * .8;
  const big = (L.giant ? 1.24 : 1) * (L.tokoh ? TK[L.tokoh].size : 1);
  ctx.save(); ctx.translate(0, 262 + bob); ctx.rotate(tilt * Math.PI / 180); ctx.scale(big, big); ctx.translate(0, -262);
  try { if (L.pk) punakawan(ctx, L, st, rods); else wayang0(ctx, L, st, rods); } finally { ctx.restore(); }
}
const GIANT_FACE = '#A8341F';

// ===================================================================== punakawan
/** kain poleng (kotak hitam-putih) */
function poleng(ctx: Ctx, d: string, x0: number, y0: number, x1: number, y1: number) {
  ctx.save(); ctx.clip(P(d)); ctx.fillStyle = '#EFE6D2'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.fillStyle = '#1C130E';
  for (let y = y0, r = 0; y < y1; y += 24, r++) for (let x = x0 + (r % 2) * 24; x < x1; x += 48) ctx.fillRect(x, y, 24, 24);
  ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke(P(d));
}
function mouthOf(st: CharState) { return st.expr === 'talk' ? st.mouth : st.expr === 'shock' ? .8 : st.expr === 'happy' ? .35 : .1; }
function pkEye(ctx: Ctx, x: number, y: number, r: number, st: CharState, kind: 'droop' | 'round' | 'squint' | 'almond') {
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3;
  if (st.blink) { ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); ctx.restore(); return; }
  if (kind === 'round') { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#F7EBD0'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(x + r * .3, y, r * .45, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); }
  else if (kind === 'squint') { ctx.beginPath(); ctx.arc(x, y, r * .8, 0, Math.PI * 2); ctx.fillStyle = '#F7EBD0'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(x - r * .4, y + r * .2, r * .35, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); }
  else if (kind === 'droop') { ctx.beginPath(); ctx.moveTo(x - r, y - 2); ctx.quadraticCurveTo(x, y + r * .8, x + r, y + 4); ctx.stroke(); fp(ctx, `M${x + r * .6},${y + 6} Q${x + r},${y + 16} ${x + r * .6},${y + 20} Q${x + r * .2},${y + 14} ${x + r * .6},${y + 6}Z`, '#BFD8E2', 1.5); } // mata sayu berair
  else { ctx.beginPath(); ctx.moveTo(x - r, y); ctx.quadraticCurveTo(x, y - r * .6, x + r, y); ctx.quadraticCurveTo(x, y + r * .4, x - r, y); ctx.fillStyle = INK; ctx.fill(); }
  ctx.restore();
}
/** Semar, Gareng, Petruk, Bagong: bentuk tubuh khas (pendek gemuk / jangkung / bulat). Lengan memakai pose biasa. */
function punakawan(ctx: Ctx, L: Look, st: CharState, rods: boolean) {
  const A = armsOf(st); const k = L.pk!; const sw = st.walking ? Math.sin(st.walkPhase) * 14 : 0; const br = Math.sin(st.t * 2.2) * 2; const m = mouthOf(st);
  const black = '#2A1D16', white = '#EFE6D2', gold = GOLD;
  // [bahu y, kepala y, tubuh, kulit, wajah]
  const cfg = { semar: { sy: -120, skin: black, face: white }, gareng: { sy: -150, skin: gold, face: gold }, petruk: { sy: -250, skin: white, face: white }, bagong: { sy: -130, skin: black, face: black } }[k];
  if (rods) rod(ctx, 8, cfg.sy - 240, 2, 262 + 600, 9);
  ctx.save(); ctx.globalAlpha *= .18; ell(ctx, 0, 262, 130, 14, INK, false); ctx.restore();
  const legLen = k === 'petruk' ? 1.9 : 1;
  for (const [sd, w] of [[-1, -sw], [1, sw]] as const) {
    const hy = k === 'petruk' ? -20 : 60, kx = sd * 22 + w * .5, ky = hy + (246 - hy) * .5, fx = sd * 36 + w;
    limb(ctx, sd * 10, hy, kx, ky, 16 * legLen ** .2, 12, cfg.skin); limb(ctx, kx, ky, fx, 246, 12, 10, cfg.skin); pin(ctx, kx, ky, 5);
    withT(ctx, fx, 246, 0, 1, () => fp(ctx, 'M-14,-8 Q-10,-14 6,-12 L46,2 Q52,10 40,12 L-12,12 Q-18,4 -14,-8Z', cfg.skin, 3));
  }
  const dy = cfg.sy + 190; // geser lengan dari bahu tokoh biasa
  withT(ctx, 0, dy, 0, 1, () => arm(ctx, -10, -190 + br, A.l.e, A.l.h, A.l.type, cfg.skin, null, rods));
  if (k === 'semar') {
    const body = 'M-40,-150 Q-118,-130 -126,-50 Q-134,30 -76,66 L70,66 Q132,40 120,-40 Q108,-120 50,-148 Q0,-166 -40,-150Z';
    fp(ctx, body, black, 3.5); holes(ctx, body, -130, -160, 130, 70, 20, 2.2, 'rgba(255,230,170,.35)');
    const kain = 'M-118,0 Q-130,50 -80,80 L76,80 Q126,52 116,0 Q0,24 -118,0Z'; poleng(ctx, kain, -140, -10, 140, 90);
    withT(ctx, 26, -186 + br * .4, A.tilt * .5, 1, () => {
      const hd = 'M-48,40 Q-70,0 -56,-36 Q-36,-64 6,-60 Q44,-56 54,-26 Q66,-14 62,0 Q74,10 64,20 Q60,38 40,44 Q10,60 -48,40Z';
      fp(ctx, hd, white, 3.5); holes(ctx, hd, -70, -64, 74, 60, 16, 2, 'rgba(200,170,120,.5)');
      fp(ctx, 'M-6,-58 Q-14,-96 18,-104 Q8,-84 22,-62Z', black, 3); // kuncung
      pkEye(ctx, 28, -16, 12, st, 'droop');
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(30, 22); ctx.quadraticCurveTo(48, 30 + m * 10, 60, 18); ctx.stroke(); if (m > .2) fp(ctx, `M34,24 Q48,${30 + m * 14} 58,20Z`, '#5A120C', 2); ctx.restore();
      ell(ctx, 50, 4, 12, 8, '#E2D4B6', true);
    });
  } else if (k === 'bagong') {
    const body = 'M-50,-140 Q-122,-110 -120,-30 Q-118,40 -70,64 L70,64 Q124,40 118,-40 Q110,-120 46,-142 Q0,-156 -50,-140Z';
    fp(ctx, body, black, 3.5); holes(ctx, body, -130, -150, 130, 70, 20, 2.2, 'rgba(255,230,170,.35)');
    poleng(ctx, 'M-114,-6 Q-120,46 -74,78 L72,78 Q122,46 114,-6 Q0,18 -114,-6Z', -130, -10, 130, 90);
    withT(ctx, 20, -196 + br * .4, A.tilt * .5, 1.1, () => {
      const hd = 'M-52,40 Q-74,0 -60,-40 Q-40,-70 6,-66 Q46,-60 56,-24 Q64,0 60,20 Q50,44 10,50 Q-20,54 -52,40Z';
      fp(ctx, hd, black, 3.5); holes(ctx, hd, -74, -70, 66, 56, 16, 2, 'rgba(255,230,170,.4)');
      pkEye(ctx, 26, -18, 15, st, 'round');
      fp(ctx, `M30,14 Q76,${8 - m * 4} 80,24 Q78,${40 + m * 18} 34,${38 + m * 10} Q24,26 30,14Z`, '#B8432E', 3); // bibir dower
      fp(ctx, 'M-4,-64 Q4,-84 20,-80 Q12,-70 14,-62Z', black, 2.5);
    });
  } else if (k === 'gareng') {
    const body = 'M-44,-160 Q-74,-110 -66,-30 Q-62,20 -52,50 L56,50 Q70,0 62,-70 Q56,-130 34,-162 Q0,-172 -44,-160Z';
    fp(ctx, body, gold, 3.5); holes(ctx, body, -80, -175, 80, 55, 18, 2.2, 'rgba(255,236,190,.55)');
    poleng(ctx, 'M-62,-10 Q-70,40 -50,90 L56,90 Q72,40 64,-10 Q0,8 -62,-10Z', -80, -20, 80, 100);
    fp(ctx, 'M-48,-40 Q0,-50 50,-40 L50,-26 Q0,-36 -48,-26Z', RED, 2.5);
    withT(ctx, 18, -222 + br * .4, A.tilt * .5, 1, () => {
      const hd = 'M-40,44 Q-58,10 -50,-26 Q-36,-56 2,-56 Q36,-52 44,-22 Q50,-6 46,8 Q40,34 14,44 Q-10,54 -40,44Z';
      fp(ctx, hd, gold, 3.5); holes(ctx, hd, -58, -58, 50, 54, 15, 2, 'rgba(255,236,190,.5)');
      ctx.beginPath(); ctx.arc(56, 6, 20, 0, Math.PI * 2); ctx.fillStyle = '#C9862E'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); // hidung bulat
      pkEye(ctx, 24, -18, 11, st, 'squint');
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(26, 30); ctx.quadraticCurveTo(38, 36 + m * 10, 46, 28); ctx.stroke(); ctx.restore();
      fp(ctx, 'M-44,-30 Q-40,-70 4,-72 Q40,-70 42,-36 Q0,-48 -44,-30Z', '#3A2414', 3); // kupluk
    });
  } else { // petruk: jangkung, leher panjang, hidung panjang
    const body = 'M-34,-260 Q-56,-180 -48,-60 Q-46,-30 -40,-10 L44,-10 Q52,-80 48,-170 Q44,-240 24,-262 Q0,-270 -34,-260Z';
    fp(ctx, body, white, 3.5); holes(ctx, body, -60, -275, 60, -5, 18, 2.2, 'rgba(160,120,70,.45)');
    poleng(ctx, 'M-48,-70 Q-56,-20 -44,40 L48,40 Q58,-20 50,-70 Q0,-56 -48,-70Z', -60, -80, 60, 50);
    fp(ctx, 'M-48,-86 Q0,-96 52,-86 L52,-70 Q0,-80 -48,-70Z', RED, 2.5);
    fp(ctx, 'M-8,-262 L-2,-330 L22,-330 L20,-262Z', white, 3); // leher panjang
    withT(ctx, 12, -360 + br * .4, A.tilt * .5, 1, () => {
      const hd = 'M-38,40 Q-56,8 -48,-26 Q-34,-54 2,-54 Q30,-50 40,-26 Q46,-16 48,-8 L126,-4 Q132,2 124,6 L48,12 Q46,30 24,40 Q-4,50 -38,40Z';
      fp(ctx, hd, white, 3.5); holes(ctx, hd, -56, -56, 130, 50, 15, 2, 'rgba(160,120,70,.45)');
      pkEye(ctx, 18, -20, 12, st, 'almond');
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(22, 24); ctx.quadraticCurveTo(36, 32 + m * 10, 44, 20); ctx.stroke(); ctx.restore();
      fp(ctx, 'M-30,-46 Q-24,-86 10,-90 Q0,-70 14,-52Z', '#1C130E', 3); // kuncung
    });
  }
  withT(ctx, 0, dy, 0, 1, () => arm(ctx, 12, -192 + br, A.r.e, A.r.h, A.r.type, cfg.skin, null, rods));
  if (L.carry) carried(ctx, L.carry, st);
}
function wayang0(ctx: Ctx, L: Look, st: CharState, rods: boolean) {
  const T = L.tokoh; const A = armsOf(st);
  const face = L.giant ? GIANT_FACE : T ? TK[T].body : FACE[L.skin ?? 'light'] ?? FACE.light; const faceH = T && !L.giant ? TK[T].face : face;
  const long = !T && (!!L.putri || SKIRT_LONG.has(L.outfit ?? '') || FEMALE_HAIR.has(L.hair ?? ''));
  const bare = !!T || L.crown || L.giant || L.putri || L.outfit === 'armor' || L.outfit === 'robe';
  const top = bare ? face : (L.outfit === 'labcoat' ? '#EFE6D2' : L.top ?? '#2D4F86');
  const kain = T ? TK[T].kain : L.bottom ?? DEEP;
  const sw = st.walking || st.running ? Math.sin(st.walkPhase) * (st.running ? 30 : 12) : 0;
  const breathe = Math.sin(st.t * 2.2) * 2; const lean = A.lean + (L.hair === 'elder' ? 8 : 0);
  // tongkat tengah (gapit) di belakang tokoh
  if (rods) rod(ctx, 8, -420, 2, 262 + 600, 9);
  // bayangan lantai tipis
  ctx.save(); ctx.globalAlpha *= .18; ell(ctx, 0, 262, 120, 14, INK, false); ctx.restore();
  if (T === 'hanoman') monkeyTail(ctx, st.t);
  // kaki (profil): belakang lalu depan
  const kneeDrop = A.knee * .6;
  const legs: [number, number][] = [[-1, -sw], [1, sw]];
  for (const [s, w] of legs) {
    const kx = s * 26 + w * .55, ky = 140 - Math.abs(w) * .15 + kneeDrop * .3, fx = s * 44 + w * 1.1, fy = 246;
    if (!long) { limb(ctx, s * 8, 20, kx, ky, 18, 13, face); limb(ctx, kx, ky, fx, fy, 13, 10, face); pin(ctx, kx, ky, 5); }
    withT(ctx, fx, fy, 0, 1, () => fp(ctx, 'M-14,-8 Q-10,-14 6,-12 L46,2 Q52,10 40,12 L-12,12 Q-18,4 -14,-8Z', face, 3));
  }
  withT(ctx, 0, kneeDrop * .5, lean, 1, () => {
    // lengan belakang
    arm(ctx, -10, -190 + breathe, A.l.e, A.l.h, A.l.type, face, bare ? null : top, rods);
    // kain / dodot
    const sk = long
      ? 'M-48,-40 Q0,-50 52,-40 Q60,80 70,240 Q20,252 -40,246 Q-58,100 -48,-40Z'
      : 'M-50,-40 Q0,-50 54,-40 Q64,40 74,120 Q30,136 -8,126 Q-40,134 -62,118 Q-56,40 -50,-40Z';
    if (T === 'bima' || T === 'hanoman') poleng(ctx, sk, -80, -60, 90, 260); else { fp(ctx, sk, kain, 3.5); parang(ctx, sk, -70, -50, 80, 250, 'rgba(255,214,140,.35)'); }
    holes(ctx, sk, -64, -44, 76, long ? 244 : 130, 22, 2.2, 'rgba(255,236,190,.5)');
    // uncal: juntaian kain depan
    fp(ctx, 'M30,-30 Q46,40 40,110 L56,186 Q40,196 28,184 L24,110 Q20,40 18,-28Z', RED, 3);
    holes(ctx, 'M30,-30 Q46,40 40,110 L56,186 Q40,196 28,184 L24,110 Q20,40 18,-28Z', 14, -30, 58, 190, 12, 2);
    // badan (profil, dada membusung ke depan)
    const body = 'M-48,-36 Q-58,-110 -50,-160 Q-44,-198 -20,-214 L-12,-230 L16,-232 Q20,-214 36,-204 Q60,-186 58,-140 Q56,-90 46,-60 Q50,-48 52,-36 Q0,-46 -48,-36Z';
    if (T === 'gatotkaca') gatotWings(ctx, st.t);
    fp(ctx, body, top, 3.5);
    if (T === 'gatotkaca') { const kt = 'M-46,-200 Q8,-214 50,-196 Q60,-150 54,-110 Q0,-96 -50,-110 Q-56,-160 -46,-200Z'; fp(ctx, kt, '#7A1E18', 3); holes(ctx, kt, -56, -214, 60, -96, 14, 2.4, 'rgba(255,214,140,.7)'); for (const [x, y] of [[-20, -170], [14, -150], [30, -185], [-28, -130]]) withT(ctx, x, y, 0, .12, () => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 40 : 100, a = i * Math.PI / 5; ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } ctx.closePath(); ctx.fillStyle = GOLD2; ctx.fill(); }); } // kotang antakusuma
    if (bare) { // kalung + sabuk emas
      fp(ctx, 'M-26,-214 Q8,-176 42,-196 Q46,-186 40,-180 Q8,-160 -30,-200Z', GOLD, 2.5);
      holes(ctx, body, -56, -226, 60, -50, 16, 2.4);
    } else {
      holes(ctx, body, -56, -226, 60, -50, 18, 2.4, 'rgba(255,236,190,.55)');
      fp(ctx, 'M-14,-228 L16,-230 L26,-206 L4,-196 L-8,-206Z', '#F2E4C4', 2.5); // kerah
    }
    if (L.putri) { const kb = 'M-50,-168 Q4,-182 56,-166 L54,-116 Q2,-128 -48,-114Z'; fp(ctx, kb, L.top && L.top !== '#2D4F86' ? L.top : RED, 3); parang(ctx, kb, -54, -184, 60, -112, 'rgba(255,214,140,.4)'); fp(ctx, 'M-50,-170 Q4,-184 56,-168 L56,-160 Q4,-176 -50,-162Z', GOLD, 2); } // kemben
    fp(ctx, 'M-50,-52 Q0,-62 52,-52 L52,-34 Q0,-44 -50,-34Z', GOLD, 3); // sabuk
    // kepala
    const nod = (st.expr === 'talk' ? Math.sin(st.t * 4.2) * 3 * Math.min(1, st.mouth * 2 + .3) : 0) + (L.putri ? 7 : 0); // putri: kepala luruh (menunduk)
    withT(ctx, 6, -286 + breathe * .4, A.tilt * .6 + nod, (L.head ?? 1) * 1, () => L.giant ? giantHead(ctx, L, st) : T === 'hanoman' ? monkeyHead(ctx, st) : head(ctx, L, st, faceH));
    // lengan depan
    arm(ctx, 12, -192 + breathe, A.r.e, A.r.h, A.r.type, face, bare ? null : top, rods);
    if (T === 'bima') { const [hx, hy] = A.r.h, [ex, ey] = A.r.e; const ang = Math.atan2(hy - ey, hx - ex); withT(ctx, hx, hy, ang * 180 / Math.PI, 1, () => fp(ctx, 'M10,-6 Q70,-30 96,10 Q70,-6 12,8Z', GOLD2, 3)); } // kuku Pancanaka
    if (L.carry) carried(ctx, L.carry, st);
  });
}
/** tokoh terkenal: warna wajah/tubuh/kain + ukuran */
const TK: Record<string, { face: string; body: string; kain: string; size: number }> = {
  arjuna: { face: '#2A1D16', body: GOLD, kain: '#2D3F6E', size: .96 }, kresna: { face: '#2A1D16', body: '#23304E', kain: '#6E1A14', size: 1.02 },
  bima: { face: '#2A1D16', body: '#2A1D16', kain: '#1C130E', size: 1.2 }, gatotkaca: { face: '#2A1D16', body: GOLD, kain: '#2D4F86', size: 1.08 },
  hanoman: { face: '#EFE6D2', body: '#EFE6D2', kain: '#1C130E', size: 1.04 }, rahwana: { face: GIANT_FACE, body: GIANT_FACE, kain: DEEP, size: 1.08 },
};
function gatotWings(ctx: Ctx, t: number) { // sayap di punggung (Gatotkaca terbang)
  const f = Math.sin(t * 4) * 8;
  for (const [x, a, c] of [[-30, -18, GOLD], [-40, -32, RED]] as const) withT(ctx, x, -190, a + f, 1, () => { const w = 'M0,0 Q-80,-90 -190,-120 L-170,-96 L-210,-82 L-176,-62 L-212,-42 L-166,-30 Q-90,-10 0,30Z'; fp(ctx, w, c, 3); holes(ctx, w, -212, -120, 0, 30, 15, 2.2, 'rgba(255,236,190,.6)'); });
}
function monkeyTail(ctx: Ctx, t: number) { const w = Math.sin(t * 2) * 14; ctx.save(); ctx.strokeStyle = INK; ctx.lineCap = 'round'; const d = new Path2D(`M-44,-20 Q-150,${-10 + w} -150,-130 Q-150,-230 -90,${-220 + w} Q-50,-210 -70,-180`); ctx.lineWidth = 26; ctx.stroke(d); ctx.strokeStyle = '#EFE6D2'; ctx.lineWidth = 18; ctx.stroke(d); ctx.restore(); }
/** kepala kera putih (Hanoman): moncong maju, mata bulat, taring kecil, gelung + jamang */
function monkeyHead(ctx: Ctx, st: CharState) {
  const m = st.expr === 'talk' ? st.mouth : st.expr === 'angry' || st.expr === 'shock' ? .7 : .2;
  const hd = 'M-40,46 Q-62,14 -54,-24 Q-40,-60 4,-60 Q40,-56 50,-30 Q60,-20 74,-12 Q92,-4 92,14 Q90,30 66,34 Q56,46 30,50 Q0,58 -40,46Z';
  fp(ctx, 'M-52,-30 Q-70,-70 -40,-78 Q-20,-96 10,-80 Q-20,-70 -30,-40Z', '#1C130E', 3); // gelung
  fp(ctx, hd, '#EFE6D2', 3.5); holes(ctx, hd, -62, -62, 94, 58, 15, 2, 'rgba(160,120,70,.45)');
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(30, -16, 12, 0, Math.PI * 2); ctx.fillStyle = '#F7EBD0'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(34, -16, 6, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.moveTo(52, 22); ctx.lineTo(90, 18 + m * 4); ctx.lineTo(56, 30 + m * 14); ctx.closePath(); ctx.fillStyle = '#5A120C'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(78, 19); ctx.lineTo(84, 19); ctx.lineTo(81, 30); ctx.closePath(); ctx.fillStyle = '#F7EBD0'; ctx.fill(); ctx.stroke(); ctx.restore();
  fp(ctx, 'M-46,-40 Q-4,-64 42,-40 L40,-30 Q-4,-52 -44,-28Z', GOLD, 2.5); fp(ctx, 'M-14,-4 Q-34,-18 -40,6 Q-30,0 -26,14 Q-18,2 -14,-4Z', GOLD, 2.5);
}
/** tutup kepala tokoh terkenal (dipanggil dari headwear) */
function tokohHead(ctx: Ctx, T: string) {
  if (T === 'kresna' || T === 'rahwana') return false; // memakai mahkota biasa
  if (T === 'bima') { // gelung minangkara: sanggul besar melengkung ke depan
    fp(ctx, 'M40,-34 Q30,-72 -8,-74 Q-52,-70 -54,-22 Q-40,-36 0,-42 Q24,-44 40,-34Z', '#1C130E', 3);
    fp(ctx, 'M-30,-66 Q-50,-130 0,-150 Q60,-160 70,-110 Q66,-80 40,-84 Q50,-110 20,-120 Q-10,-120 -6,-70Z', '#1C130E', 3);
    fp(ctx, 'M-34,-70 L30,-78 L32,-64 L-32,-56Z', GOLD, 2.5); holes(ctx, 'M-30,-66 Q-50,-130 0,-150 Q60,-160 70,-110 Q66,-80 40,-84 Q50,-110 20,-120 Q-10,-120 -6,-70Z', -50, -160, 70, -66, 14, 2.2, 'rgba(255,214,140,.5)');
    fp(ctx, 'M44,14 Q60,10 64,22 Q54,18 46,24Z', '#1C130E', 2); return true; // kumis
  }
  if (T === 'gatotkaca') { // gelung + garuda mungkur emas + kumis
    fp(ctx, 'M40,-34 Q30,-72 -8,-74 Q-52,-70 -54,-22 Q-40,-36 0,-42 Q24,-44 40,-34Z', '#1C130E', 3);
    fp(ctx, 'M-40,-60 Q-90,-80 -100,-40 Q-104,-10 -80,6 Q-86,-20 -66,-28 Q-50,-30 -40,-16Z', GOLD, 3);
    fp(ctx, 'M-26,-70 Q0,-120 30,-80 Q14,-96 0,-90 Q-10,-80 -26,-70Z', '#1C130E', 3); fp(ctx, 'M-44,-40 Q-4,-62 40,-40 L38,-30 Q-4,-50 -42,-28Z', GOLD, 2.5);
    fp(ctx, 'M44,14 Q62,8 66,22 Q56,16 46,24Z', '#1C130E', 2); return true;
  }
  if (T === 'arjuna') { // gelung keling kecil + jamang (halus, tanpa mahkota)
    fp(ctx, 'M40,-34 Q30,-72 -8,-74 Q-52,-70 -54,-22 Q-40,-36 0,-42 Q24,-44 40,-34Z', '#1C130E', 3);
    ctx.beginPath(); ctx.arc(-58, -30, 22, 0, Math.PI * 2); ctx.fillStyle = '#1C130E'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    fp(ctx, 'M-46,-40 Q-6,-62 38,-40 L36,-30 Q-4,-50 -44,-28Z', GOLD, 2.5); return true;
  }
  return false;
}

// ===================================================================== panggung
let screenPat: CanvasPattern | null = null;
function weave(ctx: Ctx): CanvasPattern | null {
  if (screenPat) return screenPat;
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(48, 48) : Object.assign(document.createElement('canvas'), { width: 48, height: 48 });
  const g = c.getContext('2d') as any; if (!g) return null;
  for (let i = 0; i < 48; i += 3) { g.fillStyle = `rgba(90,40,10,${.05 + (i * 7 % 5) * .012})`; g.fillRect(0, i, 48, 1); g.fillStyle = `rgba(90,40,10,${.04 + (i * 11 % 4) * .01})`; g.fillRect(i, 0, 1, 48); }
  screenPat = ctx.createPattern(c as any, 'repeat'); return screenPat;
}
const flick = (t: number) => .5 * Math.sin(t * 7.3) + .3 * Math.sin(t * 13.1 + 1) + .2 * Math.sin(t * 23.7 + 2);
/** kelir: kain bercahaya blencong */
export function wayangScreen(ctx: Ctx, F: Frame, t: number) {
  const { W, H } = F; const f = flick(t);
  const cx = W / 2 + f * 6 * F.u, cy = H * (F.v ? .34 : .3);
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * .78);
  g.addColorStop(0, '#FFF3D2'); g.addColorStop(.28, '#F9D58E'); g.addColorStop(.6, '#D98A3C'); g.addColorStop(.86, '#7A3612'); g.addColorStop(1, '#2A0F05');
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const p = weave(ctx); if (p) { ctx.fillStyle = p; ctx.fillRect(0, 0, W, H); }
  ctx.globalAlpha = .05 + .04 * f; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
}
/** gedebog (batang pisang) & bingkai atas kelir — digambar di atas tokoh */
export function wayangFront(ctx: Ctx, F: Frame, t: number) {
  const { W, H } = F, u = F.u, y = F.floor + 14 * u;
  ctx.save();
  const g = ctx.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#3B2312'); g.addColorStop(.08, '#22130A'); g.addColorStop(1, '#0E0704');
  ctx.fillStyle = g; ctx.fillRect(0, y, W, H - y);
  ctx.strokeStyle = 'rgba(160,110,60,.18)'; ctx.lineWidth = 2;
  for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(0, y + k * 9 * u); ctx.lineTo(W, y + k * 9 * u + Math.sin(k) * 3); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,210,140,.22)'; ctx.fillRect(0, y, W, 3 * u);
  // pelangitan (kain gelap di atas)
  const top = ctx.createLinearGradient(0, 0, 0, H * .05); top.addColorStop(0, 'rgba(20,8,3,.9)'); top.addColorStop(1, 'rgba(20,8,3,0)');
  ctx.fillStyle = top; ctx.fillRect(0, 0, W, H * .05);
  // vinyet
  const v = ctx.createRadialGradient(W / 2, H * .42, Math.min(W, H) * .35, W / 2, H * .42, Math.max(W, H) * .8);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(10,4,1,${.45 + .05 * flick(t)})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); ctx.restore();
}

// ---- kanvas bantu (lapisan latar & lapisan tokoh)
const offs: Record<string, any> = {};
function off(key: string, W: number, H: number): Ctx {
  let c = offs[key]; if (!c || c.width !== W || c.height !== H) offs[key] = c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; (g as any).filter = 'none'; g.clearRect(0, 0, W, H); return g;
}
const hasFilter = (ctx: Ctx) => typeof (ctx as any).filter === 'string';

/** sisi bayangan: kelir dilihat dari belakang — cahaya terang, wayang jadi bayangan hitam */
function silhouette(ctx: Ctx, F: Frame, t: number, bg: any, fg: any, k: number, fl: boolean) {
  const { W, H, u } = F;
  ctx.save(); ctx.globalAlpha = k * .55; ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(W / 2, H * .35, 0, W / 2, H * .35, Math.max(W, H) * .7); g.addColorStop(0, '#FFF6E0'); g.addColorStop(.7, '#E9B46A'); g.addColorStop(1, '#6A3012');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  for (const [src, col, a, bl] of [[bg, '#3A1E0C', .55, 3], [fg, '#0D0603', .97, 1.4]] as const) {
    ctx.save(); ctx.globalAlpha = k * a; ctx.drawImage(shrink('sil', src, W, H, .5, fl ? `blur(${bl * u * .5}px)` : '', col) as any, 0, 0, W, H); ctx.restore();
  }
  void t;
}
/** gambar satu adegan sebagai pertunjukan wayang. draw(o, 1) = latar saja, draw(o, 2) = tokoh & benda saja */
/** waktu gunungan: pergantian babak (latar berganti), pembuka, penutup */
export function wayangTimes(S: { start: number; end: number; bg: string; set?: unknown; transitionOut?: string; actors?: { pk?: string; kind: string }[]; duel?: unknown }[], duration: number) {
  // babak baru: latar berganti, masuk goro-goro (punakawan muncul), atau masuk perang
  const pk = (q: typeof S[number]) => !!q.actors?.some(a => a.pk);
  const starts = S.slice(1).filter((q, k) => (S[k].transitionOut ?? 'blur') !== 'cut' && (q.bg !== S[k].bg || !!q.set !== !!S[k].set || (pk(q) && !pk(S[k])) || (!!q.duel && !S[k].duel))).map(q => q.start);
  const first = S[0]?.start ?? 0, last = S[S.length - 1]?.end ?? duration;
  return { starts, open0: Math.max(.9, first), close0: Math.min(duration - .9, Math.max(last - .2, duration - 1.6)) };
}
/** saat gunungan berdiri sendiri di tengah (sebelum mulai / sesudah selesai) tokoh tidak tampil */
export function wayangAlone(t: number, firstStart: number, lastEnd: number, duration: number) {
  return t < Math.max(.9, firstStart) || t > Math.min(duration - .9, Math.max(lastEnd - .2, duration - 1.6)) + .7;
}
let dotPat: { key: number; p: CanvasPattern | null } = { key: 0, p: null };
/** ubah benda (gaya lain / perabot) jadi kulit tatah: warna kulit tembus cahaya + lubang tatahan */
/** salinan kecil (skala f) + filter: blur di resolusi rendah jauh lebih murah */
function shrink(key: string, src: any, W: number, H: number, f: number, filter: string, tint?: string) {
  const w = Math.max(1, Math.round(W * f)), h = Math.max(1, Math.round(H * f)); const a = off(key + 'a', w, h);
  a.drawImage(src, 0, 0, w, h); if (tint) { a.globalCompositeOperation = 'source-in'; a.fillStyle = tint; a.fillRect(0, 0, w, h); a.globalCompositeOperation = 'source-over'; }
  if (!filter || typeof (a as any).filter !== 'string') return a.canvas;
  const b = off(key + 'b', w, h); (b as any).filter = filter; b.drawImage(a.canvas as any, 0, 0); (b as any).filter = 'none'; return b.canvas;
}
/** gambar satu adegan sebagai pertunjukan wayang. draw(o, n): 1 = latar, 2 = tokoh, 3 = benda belakang, 4 = benda depan */
export function wayangScene(ctx: Ctx, F: Frame, t: number, draw: (o: Ctx, layer: 1 | 2 | 3 | 4 | 5) => void, figures = true, sil = 0) {
  const { W, H, u } = F; const fl = hasFilter(ctx);
  wayangScreen(ctx, F, t);
  // latar wayang (pohon, keraton, gunung berukir) → bayangan jauh di kain, sedikit kabur
  const b = off('bg', W, H); draw(b, 1);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .78;
  ctx.drawImage(shrink('bgs', b.canvas, W, H, .5, `blur(${.8 * u}px) saturate(.85)`) as any, 0, 0, W, H); ctx.restore();
  if (!F.v) simpingan(ctx, F, t);
  if (!figures) { wayangFront(ctx, F, t); return; }
  // benda belakang (diukir) → tokoh → benda depan (diukir)
  const o = off('fg', W, H);
  draw(o, 3); draw(o, 2); draw(o, 4); // benda (warna kulit dari wyShape) langsung di lapisan tokoh
  // bayangan jatuh di kain (dibuat di ¼ resolusi) + kulit berwarna tembus cahaya
  ctx.save(); ctx.globalAlpha = .55; ctx.drawImage(shrink('shd', o.canvas, W, H, .25, `blur(${2 * u}px)`, '#190800') as any, 12 * u, 14 * u, W, H); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(o.canvas as any, 0, 0); ctx.restore();
  ctx.save(); ctx.globalAlpha = .4; ctx.drawImage(o.canvas as any, 0, 0); ctx.restore();
  if (sil > 0) silhouette(ctx, F, t, b.canvas, o.canvas, sil, fl);
  draw(ctx, 5); // cahaya & efek: langsung, tidak diukir
  wayangFront(ctx, F, t);
}

/** gunungan (kayon): pohon hayat di dalam bentuk daun meruncing. (0,0) = dasar tengah, tinggi h */
export function drawGunungan(ctx: Ctx, x: number, y: number, h: number, rot: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot * Math.PI / 180); const s = h / 1000; ctx.scale(s, s);
  rod(ctx, 0, -200, 0, 900, 18);
  const out = 'M-300,0 L300,0 C440,-330 280,-760 0,-1000 C-280,-760 -440,-330 -300,0Z';
  ctx.save(); ctx.shadowColor = 'rgba(25,8,0,.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetX = 18; ctx.shadowOffsetY = 20; fp(ctx, out, RED, 0); ctx.restore();
  const g = ctx.createLinearGradient(0, -1000, 0, 0); g.addColorStop(0, '#C8452E'); g.addColorStop(.6, RED); g.addColorStop(1, DEEP);
  ctx.fillStyle = g; ctx.fill(P(out)); ctx.strokeStyle = GOLD; ctx.lineWidth = 26; ctx.stroke(P(out)); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(P(out));
  holes(ctx, out, -420, -1000, 420, 0, 34, 6, 'rgba(255,226,160,.55)');
  // pohon: batang + cabang melingkar
  ctx.save(); ctx.clip(P(out)); ctx.strokeStyle = GOLD; ctx.lineCap = 'round';
  ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(0, -230); ctx.bezierCurveTo(-20, -450, 20, -650, 0, -900); ctx.stroke();
  ctx.lineWidth = 14;
  for (let k = 0; k < 7; k++) {
    const yy = -330 - k * 85, sp = 210 - k * 22, sw = Math.sin(t * 1.3 + k) * 6;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, yy); ctx.bezierCurveTo(sd * sp * .5, yy - 60, sd * sp, yy - 10 + sw, sd * sp * .8, yy + 50); ctx.stroke(); ctx.beginPath(); ctx.arc(sd * sp * .8, yy + 50, 16, 0, Math.PI * 2); ctx.fillStyle = GOLD2; ctx.fill(); }
  }
  ctx.restore();
  // gapura di bawah
  fp(ctx, 'M-150,0 L-150,-170 L-120,-170 L-120,-220 L-60,-260 L0,-300 L60,-260 L120,-220 L120,-170 L150,-170 L150,0Z', GOLD, 6);
  fp(ctx, 'M-48,0 L-48,-120 Q0,-170 48,-120 L48,0Z', INK, 0);
  holes(ctx, 'M-150,0 L-150,-170 L-120,-170 L-120,-220 L-60,-260 L0,-300 L60,-260 L120,-220 L120,-170 L150,-170 L150,0Z', -150, -300, 150, 0, 26, 5, 'rgba(110,26,20,.7)');
  ctx.restore();
}

/** gunungan pembuka/peralihan/penutup. Mengembalikan true bila menutupi seluruh layar (tak perlu gambar adegan) */
export function wayangGunungan(ctx: Ctx, F: Frame, t: number, starts: number[], firstStart: number, lastEnd: number, duration: number) {
  const { W, H } = F; const base = F.floor + 40 * F.u, big = H * (F.v ? .7 : .9);
  const sway = Math.sin(t * 1.6) * 3;
  // pembuka: tegak di tengah lalu dikibaskan ke kiri
  const open0 = Math.max(.9, firstStart);
  if (t < open0 + .7) { const k = Math.max(0, (t - open0) / .7); const e = k * k * (3 - 2 * k); drawGunungan(ctx, W / 2 - e * W * .95, base, big * (1 + e * .1), sway - e * 25, t); return; }
  // penutup: masuk dari kanan, tegak di tengah
  const close0 = Math.min(duration - .9, Math.max(lastEnd - .2, duration - 1.6));
  if (t > close0) { const k = Math.min(1, (t - close0) / .7); const e = k * k * (3 - 2 * k); drawGunungan(ctx, W / 2 + (1 - e) * W * .95, base, big, sway + (1 - e) * 25, t); return; }
  // peralihan adegan: gunungan melintas kanan → kiri
  for (const b of starts) {
    const k = (t - (b - .42)) / .84; if (k < 0 || k > 1) continue;
    drawGunungan(ctx, W * (1.35 - 1.7 * k), base, big, -18 + 36 * k, t); return;
  }
}

// ===================================================================== simpingan & judul lakon
/** deretan wayang tertancap di gedebog kiri & kanan kelir (layar horizontal) */
const SIMP: [Look, number][] = [[{ ...PRESETS.warrior, giant: true }, 1.08], [{ ...PRESETS.king, giant: true }, 1], [{ ...PRESETS.warrior, giant: true, top: '#5A2A1A' }, .92], [{ ...PRESETS.king }, .82], [{ ...PRESETS.warrior }, .74]];
let simpC: { key: string; c: any } | null = null;
function simpingan(ctx: Ctx, F: Frame, t: number) {
  const key = F.W + 'x' + F.H;
  if (!simpC || simpC.key !== key) { // statis: digambar sekali lalu dipakai ulang
    const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(F.W, F.H) : Object.assign(document.createElement('canvas'), { width: F.W, height: F.H }); const g = c.getContext('2d') as Ctx;
    const st = (k: number): CharState => ({ pose: 'idle', prevPose: 'idle', poseK: 1, expr: 'neutral', look: [0, 0], blink: false, mouth: 0, walkPhase: 0, walking: false, running: false, t: 1.3 + k } as CharState);
    const y = F.floor + 30 * F.u;
    for (const sd of [-1, 1]) SIMP.forEach(([L, sc], k) => {
      const x = sd < 0 ? (40 + k * 62) * F.u : F.W - (40 + k * 62) * F.u; const s = .62 * sc * F.u;
      g.save(); g.translate(x, y - 262 * s); g.rotate(sd * (6 - k * 1.5) * Math.PI / 180); g.scale(-sd * s, s); drawWayang(g, L, st(k), true); g.restore();
    });
    if (hasFilter(g)) { const c2: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(F.W, F.H) : Object.assign(document.createElement('canvas'), { width: F.W, height: F.H }); const g2 = c2.getContext('2d'); g2.filter = `blur(${2 * F.u}px) brightness(.55) saturate(.5)`; g2.drawImage(c, 0, 0); simpC = { key, c: c2 }; }
    else simpC = { key, c };
  }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .5 + .03 * flick(t);
  ctx.drawImage(simpC.c, 0, 0); ctx.restore();
}
/** judul lakon di pembukaan: pelat berukir di bawah gunungan */
export function wayangTitle(ctx: Ctx, F: Frame, t: number, title: string | undefined, open0: number) {
  if (!title) return; const a = Math.min(1, t / .5) * (1 - Math.max(0, Math.min(1, (t - open0 + .1) / .45))); if (a <= 0) return;
  const { W, u } = F; const y = F.floor + (F.v ? 150 : 80) * u; const fs = (F.v ? 64 : 54) * u;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `700 ${fs}px "Cinzel", "Cormorant Garamond", serif`; let w = ctx.measureText(title.toUpperCase()).width; const sc = Math.min(1, (W * .86) / w); if (sc < 1) { ctx.font = `700 ${fs * sc}px "Cinzel", "Cormorant Garamond", serif`; w *= sc; }
  const pw = w + 120 * u, ph = fs * 1.9;
  ctx.fillStyle = 'rgba(30,12,4,.88)'; ctx.strokeStyle = GOLD; ctx.lineWidth = 3 * u; ctx.beginPath();
  ctx.moveTo(W / 2 - pw / 2, y); ctx.lineTo(W / 2 - pw / 2 + 30 * u, y - ph / 2); ctx.lineTo(W / 2 + pw / 2 - 30 * u, y - ph / 2); ctx.lineTo(W / 2 + pw / 2, y); ctx.lineTo(W / 2 + pw / 2 - 30 * u, y + ph / 2); ctx.lineTo(W / 2 - pw / 2 + 30 * u, y + ph / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.font = `500 ${fs * .36}px "Cormorant Garamond", serif`; ctx.fillStyle = 'rgba(246,226,180,.75)'; ctx.fillText('— L A K O N —', W / 2, y - ph * .3);
  ctx.font = `700 ${fs * Math.min(1, sc)}px "Cinzel", "Cormorant Garamond", serif`; ctx.fillStyle = GOLD2; ctx.fillText(title.toUpperCase(), W / 2, y + ph * .1);
  ctx.restore();
}
