/**
 * Pekerjaan rumah: tokoh benar-benar memakai barang rumah (Kartun Flat & Whiteboard).
 * Dipanggil dari drawPerson (motionlib) di koordinat tokoh: (0,0) = pinggul, lantai y = 262
 * (saat duduk di sofa: lantai y = 142). Tokoh menghadap ke kanan (+x); cermin diurus pemanggil.
 *  - sweep   menyapu (sapu ijuk + debu)        - mop     mengepel (alat pel + ember + lantai basah)
 *  - iron    menyetrika (meja setrika + uap)   - cook    memasak (kompor + wajan + api + asap)
 *  - tv      menonton TV di sofa (remote)      - sleep   tidur di kasur (selimut bernapas)
 *  - hang    menjemur pakaian (tali jemuran)   - washer  memasukkan baju ke mesin cuci
 *  - dishes  mencuci piring (bak cuci + busa)
 */
import { Ctx, C, SW, sh, line, circ, ell, rect, withT, clamp } from './core';
import { CharState, armsOf } from './character';
import { pen, shape, acc, accI, blank } from './wbart';

export const CHORES = ['sweep', 'mop', 'iron', 'cook', 'tv', 'sleep', 'hang', 'washer', 'dishes', 'eat', 'brush', 'shower', 'study', 'pray', 'ride', 'checkout', 'call'] as const;
export type ChoreName = typeof CHORES[number];
/** pose tangan untuk tiap pekerjaan */
export const CHORE_POSE: Record<ChoreName, string> = { sweep: 'sweep', mop: 'sweep', iron: 'iron', cook: 'cook', tv: 'remote', sleep: 'sleep', hang: 'hang', washer: 'present', dishes: 'scrub',
  eat: 'eat', brush: 'brushteeth', shower: 'shampoo', study: 'write', pray: 'raisehands', ride: 'ride', checkout: 'present', call: 'phone' };
/** benda rumah yang sudah digambar oleh pekerjaan ini (tidak perlu benda terpisah) */
export const CHORE_PROPS: Record<ChoreName, string[]> = {
  sweep: ['broom'], mop: ['mop', 'bucket'], iron: ['iron'], cook: ['stove', 'pan', 'cooking-pot', 'gas-tank'], tv: ['tv', 'sofa', 'remote'],
  sleep: ['bed', 'pillow'], hang: ['hanger', 'laundry-basket'], washer: ['washing-machine', 'laundry-basket'], dishes: ['sink', 'plate', 'glass'],
  eat: ['plate', 'cutlery', 'table', 'rice', 'food', 'bowl', 'glass'], brush: ['toothbrush'], shower: ['shower', 'soap', 'towel', 'bucket'], study: ['book', 'books', 'pencil', 'desk', 'table', 'notebook'],
  pray: ['prayer-mat'], ride: ['motor', 'helmet', 'motorbike'], checkout: ['cash-register', 'money', 'cart', 'basket', 'receipt'], call: ['phone', 'smartphone'],
};
/** pekerjaan yang dilakukan sambil duduk (kursi/sofa/jok motor) */
export const CHORE_SEATED = new Set<ChoreName>(['tv', 'eat', 'study', 'ride']);
/** pekerjaan dengan perabot di depan tokoh (tokoh sebaiknya di kiri, menghadap kanan) */
export const CHORE_WIDE = new Set<ChoreName>(['iron', 'cook', 'tv', 'washer', 'dishes', 'checkout']);

export interface ChoreEnv { wb: boolean; t: number; floor: number; prop: (name: string, x: number, floorY: number, k: number) => void; /** stickman: tangan lebih dekat ke badan */ stick?: boolean; }

// ---------- alat gambar ganda (flat ↔ sketsa) ----------
function S(E: ChoreEnv, ctx: Ctx, d: string, fill: string | null, w = SW) { if (E.wb) shape(ctx, d, fill ? acc(fill) : null, Math.max(4, w * .75)); else sh(ctx, d, fill, true, w); }
function L(E: ChoreEnv, ctx: Ctx, d: string, w = SW, col?: string) { if (E.wb) pen(ctx, d, Math.max(3, w * .7)); else line(ctx, d, w, col ?? C.O); }
function O(E: ChoreEnv, ctx: Ctx, x: number, y: number, r: number, fill: string | null) { if (E.wb) S(E, ctx, `M${x - r},${y} A${r},${r} 0 1,0 ${x + r},${y} A${r},${r} 0 1,0 ${x - r},${y}Z`, fill, 6); else circ(ctx, x, y, r, fill); }
/** kepulan (uap/debu/busa) yang naik & memudar */
function puffs(E: ChoreEnv, ctx: Ctx, x: number, y: number, n: number, rise: number, r: number, col: string, speed = .8) {
  for (let i = 0; i < n; i++) {
    const k = ((E.t * speed + i / n) % 1); ctx.save(); ctx.globalAlpha *= (1 - k) * .85;
    const px = x + Math.sin(i * 2.3 + E.t * 2) * 18 + (i - n / 2) * 14, py = y - k * rise, rr = r * (.6 + k * .8);
    if (E.wb) pen(ctx, `M${px - rr},${py} q${rr * .5},${-rr} ${rr},0 q${rr * .5},${-rr} ${rr},0`, 4); else circ(ctx, px, py, rr, col, false);
    ctx.restore();
  }
}
let STICK = false;
const hands = (st: CharState) => { const A = armsOf(st); const f = (p: [number, number]): [number, number] => STICK ? [p[0] * .76, p[1] + 8] : p; return { l: f(A.l.h), r: f(A.r.h) }; };

// ---------- sapu & alat pel ----------
function stick(E: ChoreEnv, ctx: Ctx, st: CharState, mop: boolean) {
  const { l, r } = hands(st); let dx = r[0] - l[0], dy = r[1] - l[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const top: [number, number] = [l[0] - dx * 70, l[1] - dy * 70]; const k = (E.floor - 30 - top[1]) / Math.max(.3, dy); const end: [number, number] = [top[0] + dx * k, E.floor - 30];
  if (E.wb) pen(ctx, `M${top[0]},${top[1]} L${end[0]},${end[1]}`, 9); else { line(ctx, `M${top[0]},${top[1]} L${end[0]},${end[1]}`, 22); line(ctx, `M${top[0]},${top[1]} L${end[0]},${end[1]}`, 12, mop ? '#7FA7E8' : '#D9A877'); }
  const [ex, ey] = end;
  if (mop) { // kepala pel: tali-tali kain
    S(E, ctx, `M${ex - 60},${ey - 6} L${ex + 60},${ey - 6} L${ex + 54},${ey + 10} L${ex - 54},${ey + 10}Z`, '#8C9BB0', 6);
    for (let i = 0; i < 9; i++) { const x = ex - 64 + i * 16, sw = Math.sin(E.t * 6 + i) * 8; L(E, ctx, `M${x},${ey + 8} Q${x + sw},${ey + 26} ${x + sw * 1.6 - 6},${E.floor - 2}`, 7, '#F3F0E6'); }
  } else { // sapu ijuk
    S(E, ctx, `M${ex - 18},${ey - 20} L${ex + 18},${ey - 20} L${ex + 22},${ey + 4} L${ex - 22},${ey + 4}Z`, '#C0392B', 6);
    S(E, ctx, `M${ex - 22},${ey + 2} L${ex + 22},${ey + 2} L${ex + 74},${E.floor} L${ex - 58},${E.floor}Z`, '#E8C27A', 6);
    for (let i = 0; i < 6; i++) L(E, ctx, `M${ex - 14 + i * 6},${ey + 8} L${ex - 50 + i * 24},${E.floor - 4}`, 3, '#B8913F');
  }
  return end;
}

// ---------- perabot ----------
function ironBoard(E: ChoreEnv, ctx: Ctx) {
  const y = -22;
  L(E, ctx, `M150,${y + 14} L330,${E.floor} M330,${y + 14} L150,${E.floor}`, 10, '#8C9BB0');
  S(E, ctx, `M70,${y} L400,${y} Q470,${y + 2} 470,${y + 14} Q470,${y + 26} 400,${y + 28} L70,${y + 28} Q60,${y + 14} 70,${y}Z`, '#7FA7E8', 6);
  // kemeja di atas meja setrika
  S(E, ctx, `M150,${y - 4} L190,${y - 22} L330,${y - 22} L370,${y - 4} Z`, '#FFFFFF', 5);
  if (!E.wb) line(ctx, `M260,${y - 22} L260,${y - 4}`, 3, '#C9D0E6');
}
function ironTool(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { r } = hands(st); const x = r[0] + 10, y = -48;
  S(E, ctx, `M${x - 70},${y + 22} L${x + 60},${y + 22} Q${x + 80},${y + 22} ${x + 72},${y} Q${x + 30},${y - 30} ${x - 50},${y - 30} Q${x - 74},${y - 30} ${x - 70},${y + 22}Z`, '#F7A65B', 6);
  S(E, ctx, `M${x - 40},${y - 30} Q${x - 40},${y - 66} ${x - 10},${y - 66} L${x + 20},${y - 66} Q${x + 34},${y - 66} ${x + 30},${y - 34}`, null, 7);
  puffs(E, ctx, x - 10, y - 40, 4, 140, 16, '#FFFFFF', .9);
}
function stove(E: ChoreEnv, ctx: Ctx) {
  const top = -14;
  S(E, ctx, `M140,${top} L500,${top} L500,${E.floor} L140,${E.floor}Z`, '#E9EDF2', 6);
  S(E, ctx, `M130,${top - 16} L510,${top - 16} L510,${top + 8} L130,${top + 8}Z`, '#5B6270', 5);
  for (const [x, y] of [[200, 70], [440, 70], [200, 150], [440, 150]]) O(E, ctx, x, y + top, 14, '#F7A65B');
  S(E, ctx, `M235,${top + 40} L405,${top + 40} L405,${top + 190} L235,${top + 190}Z`, '#C9D0E6', 5);
  // api
  for (let i = 0; i < 5; i++) { const x = 280 + i * 18, h = 26 + Math.sin(E.t * 14 + i * 2) * 10; S(E, ctx, `M${x - 10},${top - 16} Q${x - 4},${top - 16 - h} ${x},${top - 22 - h} Q${x + 6},${top - 16 - h * .6} ${x + 10},${top - 16}Z`, i % 2 ? '#F7A65B' : '#E8696B', 3); }
}
function wok(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { r } = hands(st); const lift = clamp((-72 - r[1]) / 26, 0, 1); const cx = 330, cy = -56 - lift * 18, tilt = -lift * 8;
  withT(ctx, cx, cy, tilt, 1, () => {
    L(E, ctx, `M-90,0 L${r[0] - cx},${r[1] - cy + 10}`, 12, '#3D424C');
    S(E, ctx, 'M-110,-6 Q-100,60 0,62 Q100,60 110,-6Z', '#5B6270', 6);
    // isi masakan meloncat
    for (let i = 0; i < 6; i++) { const ph = (E.t * 1.8 + i * .17) % 1, j = Math.sin(ph * Math.PI) * 70 * lift; O(E, ctx, -60 + i * 24, -8 - j, 11, ['#8FD3A8', '#F7A65B', '#E8696B', '#FFD97A'][i % 4]); }
  });
  puffs(E, ctx, cx, cy - 30, 5, 200, 22, '#FFFFFF', .7);
}
function clothesLine(E: ChoreEnv, ctx: Ctx) {
  const y = -400;
  for (const x of [-470, 470]) L(E, ctx, `M${x},${E.floor} L${x},${y - 30}`, 12, '#8C9BB0');
  L(E, ctx, `M-470,${y} Q0,${y + 26} 470,${y}`, 4);
  const items: [number, string, 'shirt' | 'pants' | 'towel'][] = [[-330, '#E8696B', 'shirt'], [-200, '#7FA7E8', 'pants'], [400, '#FFD97A', 'towel']];
  for (const [x, col, kind] of items) withT(ctx, x, y + 18 * (1 - (x / 470) ** 2), Math.sin(E.t * 2.2 + x) * 5, 1, () => {
    if (kind === 'shirt') S(E, ctx, 'M-60,0 L-20,0 Q0,12 20,0 L60,0 L80,40 L54,52 L48,36 L48,140 L-48,140 L-48,36 L-54,52 L-80,40Z', col, 5);
    else if (kind === 'pants') S(E, ctx, 'M-46,0 L46,0 L52,160 L14,160 L0,50 L-14,160 L-52,160Z', col, 5);
    else S(E, ctx, 'M-56,0 L56,0 L56,120 L-56,120Z', col, 5);
    L(E, ctx, 'M-30,-8 L-30,12 M30,-8 L30,12', 5);
  });
}
function hangShirt(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { r } = hands(st); const x = r[0], y = r[1] - 10;
  withT(ctx, x, y, Math.sin(E.t * 3) * 4, .9, () => S(E, ctx, 'M-60,0 L-20,0 Q0,12 20,0 L60,0 L80,40 L54,52 L48,36 L48,140 L-48,140 L-48,36 L-54,52 L-80,40Z', '#9FD8BA', 5));
}
function sinkCounter(E: ChoreEnv, ctx: Ctx) {
  const top = -10;
  S(E, ctx, `M130,${top} L520,${top} L520,${E.floor} L130,${E.floor}Z`, '#D9A877', 6);
  L(E, ctx, `M325,${top + 20} L325,${E.floor - 10}`, 4); O(E, ctx, 300, top + 120, 8, '#5B6270'); O(E, ctx, 350, top + 120, 8, '#5B6270');
  S(E, ctx, `M120,${top - 18} L530,${top - 18} L530,${top + 6} L120,${top + 6}Z`, '#E9EDF2', 5);
  // keran + air mengalir
  S(E, ctx, `M440,${top - 18} L440,${top - 150} Q440,${top - 180} 400,${top - 180} L360,${top - 180} L360,${top - 158} L400,${top - 158} Q418,${top - 158} 418,${top - 140} L418,${top - 18}Z`, '#C9D0E6', 5);
  ctx.save(); ctx.globalAlpha *= .75; const wob = Math.sin(E.t * 20) * 3; L(E, ctx, `M366,${top - 156} Q${364 + wob},${top - 90} 362,${top - 26}`, 10, '#9ECFEA'); ctx.restore();
}
function dishesFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { l, r } = hands(st);
  withT(ctx, (l[0] + r[0]) / 2 + 20, (l[1] + r[1]) / 2 - 6, -20, 1, () => { if (E.wb) S(E, ctx, 'M-56,0 A56,20 0 1,0 56,0 A56,20 0 1,0 -56,0Z', '#FFFFFF', 6); else ell(ctx, 0, 0, 56, 20, C.white); if (!E.wb) ell(ctx, 0, 0, 34, 11, '#E9EDF2', false); });
  withT(ctx, r[0], r[1] - 6, 0, 1, () => S(E, ctx, 'M-22,-14 L22,-14 L22,14 L-22,14Z', '#FFD97A', 5));
  // busa
  for (let i = 0; i < 7; i++) { const k = (E.t * .9 + i / 7) % 1; ctx.save(); ctx.globalAlpha *= 1 - k; O(E, ctx, 200 + Math.sin(i * 3) * 60, -60 - k * 110 - i * 4, 8 + i % 3 * 4, '#FFFFFF'); ctx.restore(); }
}
function washerClothes(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { r } = hands(st); const k = (E.t * .6) % 1; const x = r[0] + k * 140, y = r[1] - 10 + Math.sin(k * Math.PI) * -30;
  ctx.save(); ctx.globalAlpha *= k < .85 ? 1 : (1 - k) / .15;
  withT(ctx, x, y, k * 120, .55, () => S(E, ctx, 'M-60,0 L-20,0 Q0,12 20,0 L60,0 L80,40 L54,52 L48,36 L48,140 L-48,140 L-48,36 L-54,52 L-80,40Z', '#E57F72', 6));
  ctx.restore();
}
/** layar TV berkedip (ditimpa di atas gambar TV) */
function tvGlow(E: ChoreEnv, ctx: Ctx, x: number, y: number) {
  ctx.save(); ctx.globalAlpha *= .25 + .15 * Math.sin(E.t * 9) * Math.sin(E.t * 3.3);
  ctx.fillStyle = E.wb ? accI(1)! : '#BFE3F5'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 520, y - 160); ctx.lineTo(x - 520, y + 200); ctx.closePath(); ctx.fill(); ctx.restore();
}

// ---------- kegiatan sehari-hari ----------
/** meja di depan tokoh duduk (lantai duduk y=142 → permukaan meja y≈30) */
function table(E: ChoreEnv, ctx: Ctx) {
  S(E, ctx, `M-330,30 L330,30 L330,70 L-330,70Z`, '#D9A877', 6);
  L(E, ctx, `M-290,70 L-290,${E.floor} M290,70 L290,${E.floor}`, 14);
}
function eatFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  table(E, ctx);
  // piring nasi + lauk, gelas
  if (E.wb) S(E, ctx, 'M-50,26 A110,22 0 1,0 170,26 A110,22 0 1,0 -50,26Z', '#FFFFFF', 6); else ell(ctx, 60, 26, 110, 22, C.white);
  S(E, ctx, 'M0,22 Q20,-30 60,-34 Q100,-30 118,22Z', '#FFFFFF', 5); O(E, ctx, 110, 8, 18, '#F7A65B'); O(E, ctx, 20, 10, 14, '#8FD3A8');
  S(E, ctx, 'M-240,30 L-232,-60 L-176,-60 L-168,30Z', '#9ECFEA', 5);
  puffs(E, ctx, 60, -40, 3, 120, 12, '#FFFFFF', .5);
  // sendok di tangan; ada nasi saat dekat mulut
  const { r } = hands(st); const up = clamp((10 - r[1]) / 240, 0, 1);
  withT(ctx, r[0], r[1] - 8, -40 - up * 30, 1, () => { L(E, ctx, 'M0,0 L-70,0', 8); S(E, ctx, 'M-70,-12 Q-104,-14 -104,0 Q-104,14 -70,12Z', '#C9D0E6', 4); if (up > .5) O(E, ctx, -88, -12, 8, '#FFFFFF'); });
}
function studyFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  table(E, ctx);
  // buku terbuka + lampu meja
  S(E, ctx, 'M-90,28 L0,20 L0,-6 L-86,2Z', '#FFFFFF', 5); S(E, ctx, 'M0,20 L120,28 L116,2 L0,-6Z', '#FFFFFF', 5);
  for (let i = 0; i < 3; i++) { L(E, ctx, `M-74,${8 + i * 6} L-16,${3 + i * 6}`, 3); L(E, ctx, `M16,${3 + i * 6} L${60 + ((E.t * 30) % 40) * (i === 2 ? 1 : 0) + (i < 2 ? 40 : 0)},${7 + i * 6}`, 3); }
  L(E, ctx, 'M-250,30 L-250,-120 L-180,-170', 8); S(E, ctx, 'M-200,-200 L-130,-150 L-170,-120 L-230,-170Z', '#FFD97A', 5);
  ctx.save(); ctx.globalAlpha *= .18; if (!E.wb) { ctx.fillStyle = '#FFE9A8'; ctx.beginPath(); ctx.moveTo(-160, -140); ctx.lineTo(-40, 28); ctx.lineTo(-300, 28); ctx.closePath(); ctx.fill(); } ctx.restore();
  const { r } = hands(st); withT(ctx, r[0], r[1] - 4, 30, 1, () => { L(E, ctx, 'M0,0 L-50,40', 9); S(E, ctx, 'M-50,40 L-60,52 L-46,46Z', '#F7A65B', 3); });
}
function brushFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { r } = hands(st);
  withT(ctx, r[0], r[1], 0, 1, () => { S(E, ctx, 'M10,-8 L-70,-8 L-70,8 L10,8Z', '#7FA7E8', 4); S(E, ctx, 'M-70,-16 L-96,-16 L-96,2 L-70,2Z', '#FFFFFF', 3); });
  for (let i = 0; i < 6; i++) { const k = (E.t * 1.1 + i / 6) % 1; ctx.save(); ctx.globalAlpha *= 1 - k; O(E, ctx, -10 + Math.sin(i * 2.1) * 40, -250 - k * 60 + i * 3, 7 + (i % 3) * 3, '#FFFFFF'); ctx.restore(); }
}
function showerBack(E: ChoreEnv, ctx: Ctx) {
  // dinding keramik + pipa shower
  ctx.save(); ctx.globalAlpha *= .35; for (let y = -760; y < E.floor; y += 90) L(E, ctx, `M-380,${y} L380,${y}`, 3, '#9ECFEA'); for (let x = -380; x <= 380; x += 95) L(E, ctx, `M${x},-760 L${x},${E.floor}`, 3, '#9ECFEA'); ctx.restore();
  L(E, ctx, 'M330,-100 L330,-700 Q330,-740 290,-740 L70,-740', 14);
  S(E, ctx, 'M20,-760 L120,-760 L140,-712 L0,-712Z', '#C9D0E6', 5);
}
function showerFront(E: ChoreEnv, ctx: Ctx) {
  ctx.save(); ctx.globalAlpha *= .55;
  for (let i = 0; i < 14; i++) { const x = 8 + i * 9 - 60 + (i % 2) * 4; const ph = (E.t * 2.4 + i * .37) % 1; const y0 = -700 + ph * 900; L(E, ctx, `M${x + (x - 70) * ph * 2.2},${y0} l${(x - 70) * .14},70`, 5, '#7FB8E8'); }
  ctx.restore();
  // busa sampo di kepala
  for (let i = 0; i < 8; i++) O(E, ctx, -90 + i * 26, -450 - Math.abs(Math.sin(i * 1.7)) * 30 + Math.sin(E.t * 4 + i) * 4, 20 + (i % 3) * 6, '#FFFFFF');
}
function prayMat(E: ChoreEnv, ctx: Ctx) {
  const y = E.floor; S(E, ctx, `M-230,${y - 22} L250,${y - 22} L290,${y + 22} L-270,${y + 22}Z`, '#4FA374', 5);
  S(E, ctx, `M-160,${y - 14} L180,${y - 14} L200,${y + 12} L-180,${y + 12}Z`, '#FFD97A', 3);
  L(E, ctx, `M10,${y - 12} Q10,${y - 2} 0,${y + 8} M-10,${y - 8} L30,${y - 8}`, 3);
  // cahaya lembut
  ctx.save(); ctx.globalAlpha *= .16 + .06 * Math.sin(E.t * 2); if (!E.wb) { ctx.fillStyle = '#FFF4C2'; ctx.beginPath(); ctx.arc(0, -330, 260, 0, 7); ctx.fill(); } ctx.restore();
}
function motorbike(E: ChoreEnv, ctx: Ctx) {
  const F = E.floor, wy = F - 62;
  // jalan bergerak & garis kecepatan
  for (let i = 0; i < 6; i++) { const x = 600 - ((E.t * 900 + i * 260) % 1560); L(E, ctx, `M${x},${F + 4} L${x + 110},${F + 4}`, 8, '#8C9BB0'); }
  ctx.save(); ctx.globalAlpha *= .5; for (let i = 0; i < 4; i++) { const x = -420 - ((E.t * 600 + i * 90) % 300); L(E, ctx, `M${x},${-120 + i * 70} L${x - 120},${-120 + i * 70}`, 5); } ctx.restore();
  L(E, ctx, `M-210,${wy - 10} L-350,${wy - 24}`, 14); puffs(E, ctx, -380, wy - 34, 4, 60, 18, '#D9DCEF', 1.4);
  for (const x of [-230, 265]) { O(E, ctx, x, wy, 62, '#3D424C'); O(E, ctx, x, wy, 28, '#C9D0E6'); withT(ctx, x, wy, E.t * 900, 1, () => L(E, ctx, 'M-24,0 L24,0 M0,-24 L0,24', 4)); }
  // bodi skuter matik: bodi belakang menutup kaki, dek kaki, tameng depan
  S(E, ctx, `M-330,${wy - 4} Q-340,-30 -230,-30 L60,-30 Q80,-28 80,0 L80,${F - 60} L-150,${F - 40} Q-200,${wy - 60} -270,${wy - 30}Z`, '#E8696B', 6);
  S(E, ctx, `M60,${F - 66} L190,${F - 66} L190,${F - 40} L60,${F - 40}Z`, '#5B6270', 5);
  S(E, ctx, `M160,${F - 50} Q190,-40 215,-130 L262,-124 Q300,-30 312,${wy - 40} Q300,${wy - 60} 265,${wy - 70} Q230,${wy - 50} 200,${F - 40}Z`, '#E8696B', 6);
  S(E, ctx, 'M-220,-34 Q-90,-64 50,-34 L50,-14 L-220,-14Z', '#3D424C', 5);
  L(E, ctx, 'M236,-126 L238,-92', 10); L(E, ctx, 'M195,-92 L270,-86', 12);
  S(E, ctx, 'M262,-112 Q296,-118 300,-92 Q298,-72 270,-76Z', '#FFD97A', 4);
}
function checkoutFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const top = -10;
  S(E, ctx, `M150,${top} L560,${top} L560,${E.floor} L150,${E.floor}Z`, '#7FA7E8', 6);
  S(E, ctx, `M140,${top - 16} L570,${top - 16} L570,${top + 8} L140,${top + 8}Z`, '#E9EDF2', 5);
  // mesin kasir + layar
  S(E, ctx, `M420,${top - 16} L540,${top - 16} L540,${top - 90} L420,${top - 90}Z`, '#5B6270', 5);
  S(E, ctx, `M440,${top - 100} L520,${top - 100} L530,${top - 170} L430,${top - 170}Z`, '#3D424C', 5);
  if (!E.wb) { ctx.save(); ctx.fillStyle = '#8FE3A8'; for (let i = 0; i < 3; i++) ctx.fillRect(448 + i * 22, top - 150, 14, 30 + ((Math.floor(E.t * 3) + i) % 3) * 6); ctx.restore(); }
  // barang belanja bergeser ke pemindai
  for (let i = 0; i < 3; i++) { const x = 180 + ((E.t * 60 + i * 80) % 220); S(E, ctx, `M${x},${top - 16} L${x + 50},${top - 16} L${x + 50},${top - 70} L${x},${top - 70}Z`, ['#F7A65B', '#8FD3A8', '#FFD97A'][i], 4); }
  const blink = (E.t * 1.5) % 1 < .15; if (blink) { ctx.save(); ctx.globalAlpha *= .8; L(E, ctx, `M400,${top - 20} L380,${top - 60}`, 6, '#E8696B'); ctx.restore(); }
  // uang di tangan
  const { r } = hands(st); withT(ctx, r[0], r[1] - 10, -12, 1, () => S(E, ctx, 'M-10,-24 L70,-24 L70,16 L-10,16Z', '#8FD3A8', 4));
}
function callFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { r } = hands(st); withT(ctx, r[0] - 6, r[1] - 18, 15, 1, () => S(E, ctx, 'M-18,-44 L18,-44 L18,44 L-18,44Z', '#3D424C', 4));
  ctx.save(); for (let i = 0; i < 3; i++) { const k = (E.t * 1.2 + i / 3) % 1; ctx.globalAlpha = (1 - k) * .9; L(E, ctx, `M${r[0] + 40 + k * 60},${r[1] - 70 - k * 30} q${18 + k * 20},${30 + k * 10} 0,${60 + k * 30}`, 5); } ctx.restore();
}

/** lapisan belakang (sebelum tubuh) */
export function choreBack(ctx: Ctx, ch: ChoreName, st: CharState, E: ChoreEnv) {
  STICK = !!E.stick;
  switch (ch) {
    case 'mop': { ctx.save(); ctx.globalAlpha *= .45; if (E.wb) pen(ctx, `M40,${E.floor - 4} Q220,${E.floor - 18} 380,${E.floor - 4}`, 4); else ell(ctx, 220, E.floor - 6, 220, 18, '#9ECFEA', false); ctx.restore(); E.prop('bucket', -280, E.floor, .5); break; }
    case 'iron': ironBoard(E, ctx); break;
    case 'tv': E.prop('tv', 600, E.floor, .8); tvGlow(E, ctx, 520, -40); break;
    case 'hang': clothesLine(E, ctx); E.prop('laundry-basket', -250, E.floor, .5); break;
    case 'washer': E.prop('washing-machine', 380, E.floor, .85); E.prop('laundry-basket', -260, E.floor, .45); break;
    case 'shower': showerBack(E, ctx); break;
    case 'pray': prayMat(E, ctx); break;
  }
}
/** lapisan depan (sesudah tubuh) */
export function choreFront(ctx: Ctx, ch: ChoreName, st: CharState, E: ChoreEnv) {
  STICK = !!E.stick;
  switch (ch) {
    case 'sweep': { const [x] = stick(E, ctx, st, false); puffs(E, ctx, x + 40, E.floor - 10, 5, 90, 14, '#E3D3B5', 1.3); break; }
    case 'mop': stick(E, ctx, st, true); break;
    case 'iron': ironTool(E, ctx, st); break;
    case 'cook': stove(E, ctx); wok(E, ctx, st); break;
    case 'tv': { const { r } = hands(st); withT(ctx, r[0] + 8, r[1] - 14, -30, 1, () => { S(E, ctx, 'M-14,-34 L14,-34 L14,34 L-14,34Z', '#3D424C', 5); O(E, ctx, 0, -18, 5, '#E8696B'); }); break; }
    case 'hang': hangShirt(E, ctx, st); break;
    case 'washer': washerClothes(E, ctx, st); break;
    case 'dishes': sinkCounter(E, ctx); dishesFront(E, ctx, st); break;
    case 'eat': eatFront(E, ctx, st); break;
    case 'study': studyFront(E, ctx, st); break;
    case 'brush': brushFront(E, ctx, st); break;
    case 'shower': showerFront(E, ctx); break;
    case 'ride': motorbike(E, ctx); break;
    case 'checkout': checkoutFront(E, ctx, st); break;
    case 'call': callFront(E, ctx, st); break;
  }
}

/** tidur di kasur: kasur + tokoh berbaring (digambar lewat drawBody) + selimut bernapas. (0,0) = titik tengah kasur di lantai. */
export function drawSleep(ctx: Ctx, E: ChoreEnv, body: () => void) { // tubuh: pinggul di (40,-200)
  const F = 0; // lantai
  const top = -150, br = Math.sin(E.t * 1.6) * 5;
  // kepala ranjang & kaki ranjang
  S(E, ctx, `M-440,${F} L-440,${top - 210} Q-440,${top - 250} -400,${top - 250} L-370,${top - 250} Q-340,${top - 250} -340,${top - 210} L-340,${F}Z`, '#D9A877', 6);
  S(E, ctx, `M-400,${top + 40} L420,${top + 40} L420,${F - 30} L-400,${F - 30}Z`, '#D9A877', 6);
  L(E, ctx, `M-380,${F - 30} L-380,${F} M400,${F - 30} L400,${F}`, 12);
  // kasur
  S(E, ctx, `M-360,${top} L420,${top} Q440,${top} 440,${top + 20} L440,${top + 50} L-360,${top + 50}Z`, '#FFFFFF', 6);
  // bantal
  S(E, ctx, `M-350,${top - 70} Q-350,${top - 96} -300,${top - 96} L-170,${top - 96} Q-130,${top - 96} -130,${top - 60} Q-130,${top - 4} -170,${top - 4} L-300,${top - 4} Q-350,${top - 4} -350,${top - 40}Z`, '#FFFFFF', 6);
  body();
  // selimut (naik turun pelan)
  S(E, ctx, `M-150,${top - 150 + br} Q100,${top - 190 + br} 430,${top - 130 + br * .5} Q460,${top - 30} 440,${top + 56} L-170,${top + 56} Q-196,${top - 30} -150,${top - 120 + br}Z`, '#7FA7E8', 6);
  if (!E.wb) { ctx.save(); ctx.globalAlpha *= .6; line(ctx, `M-140,${top - 100 + br} Q100,${top - 130 + br} 420,${top - 90}`, 6, '#FFFFFF'); ctx.restore(); }
  else { pen(ctx, `M-140,${top - 70 + br} Q100,${top - 96 + br} 420,${top - 60}`, 4); }
}
