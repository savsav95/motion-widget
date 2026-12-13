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

export const CHORES = ['sweep', 'mop', 'iron', 'cook', 'tv', 'sleep', 'hang', 'washer', 'dishes', 'eat', 'brush', 'shower', 'study', 'pray', 'ride', 'checkout', 'call', 'jog', 'phone', 'laptop', 'drive', 'garden', 'washbike', 'cry', 'feed', 'hunt', 'fish', 'firemake', 'roast', 'paint', 'gather', 'knap', 'gnaw'] as const;
export type ChoreName = typeof CHORES[number];
/** pose tangan untuk tiap pekerjaan */
export const CHORE_POSE: Record<ChoreName, string> = { sweep: 'sweep', mop: 'sweep', iron: 'iron', cook: 'cook', tv: 'remote', sleep: 'sleep', hang: 'hang', washer: 'present', dishes: 'scrub',
  eat: 'eat', brush: 'brushteeth', shower: 'shampoo', study: 'write', pray: 'raisehands', ride: 'ride', checkout: 'present', call: 'phone',
  jog: 'run', phone: 'scroll', laptop: 'type', drive: 'steer', garden: 'water', washbike: 'scrub', cry: 'sleep', feed: 'feed',
  hunt: 'spear', fish: 'sweep', firemake: 'scrub', roast: 'cook', paint: 'present', gather: 'hang', knap: 'scrub', gnaw: 'brushteeth' };
/** benda rumah yang sudah digambar oleh pekerjaan ini (tidak perlu benda terpisah) */
export const CHORE_PROPS: Record<ChoreName, string[]> = {
  sweep: ['broom'], mop: ['mop', 'bucket'], iron: ['iron'], cook: ['stove', 'pan', 'cooking-pot', 'gas-tank'], tv: ['tv', 'sofa', 'remote'],
  sleep: ['bed', 'pillow'], hang: ['hanger', 'laundry-basket'], washer: ['washing-machine', 'laundry-basket'], dishes: ['sink', 'plate', 'glass'],
  eat: ['plate', 'cutlery', 'table', 'rice', 'food', 'bowl', 'glass'], brush: ['toothbrush'], shower: ['shower', 'soap', 'towel', 'bucket'], study: ['book', 'books', 'pencil', 'desk', 'table', 'notebook'],
  pray: ['prayer-mat'], ride: ['motor', 'helmet', 'motorbike'], checkout: ['cash-register', 'money', 'cart', 'basket', 'receipt'], call: ['phone', 'smartphone'],
  jog: ['shoes', 'sneakers'], phone: ['phone', 'smartphone'], laptop: ['laptop', 'computer', 'desk', 'table'], drive: ['car', 'steering-wheel'], garden: ['plant', 'flower', 'watering-can', 'pot-plant', 'tree'],
  washbike: ['motor', 'motorbike', 'bucket', 'sponge'], cry: ['bed', 'pillow', 'tissue'], feed: ['bowl', 'spoon', 'baby-food', 'high-chair'],
  hunt: ['spear', 'deer', 'mammoth'], fish: ['spear', 'fish'], firemake: ['fire', 'campfire'], roast: ['campfire', 'fire', 'meat'], paint: ['cave-painting'], gather: ['berry-bush', 'basket', 'apple'], knap: ['stone-tools', 'stone-axe', 'rock'], gnaw: ['meat', 'bone'],
};
/** pekerjaan yang dilakukan sambil duduk (kursi/sofa/jok motor) */
export const CHORE_SEATED = new Set<ChoreName>(['tv', 'eat', 'study', 'ride', 'laptop', 'drive']);
/** pekerjaan dengan perabot di depan tokoh (tokoh sebaiknya di kiri, menghadap kanan) */
export const CHORE_WIDE = new Set<ChoreName>(['iron', 'cook', 'tv', 'washer', 'dishes', 'checkout', 'laptop', 'garden', 'washbike', 'feed', 'hunt', 'fish', 'roast', 'paint', 'gather']);
/** kegiatan zaman purba (gaya Manusia Gua) */
export const CAVE_CHORES = new Set<ChoreName>(['hunt', 'fish', 'firemake', 'roast', 'paint', 'gather', 'knap', 'gnaw', 'sleep', 'cry']);

export interface ChoreEnv { wb: boolean; t: number; floor: number; prop: (name: string, x: number, floorY: number, k: number) => void; /** stickman: tangan lebih dekat ke badan */ stick?: boolean;
  /** gambar balita duduk (menyuapi): pinggul di (x,y), skala k, mulut 0..1 */ kid?: (x: number, y: number, k: number, mouth: number) => void;
  /** gaya Manusia Gua (alas tidur kulit binatang) */ cave?: boolean; /** detik sejak kegiatan dimulai */ lt?: number; }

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
function stick(E: ChoreEnv, ctx: Ctx, st: CharState, mop: boolean, spear = false): [number, number] {
  const { l, r } = hands(st); let dx = r[0] - l[0], dy = r[1] - l[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const top: [number, number] = [l[0] - dx * 70, l[1] - dy * 70]; const k = (E.floor - 30 - top[1]) / Math.max(.3, dy); const end: [number, number] = [top[0] + dx * k, E.floor - 30];
  if (!spear) { if (E.wb) pen(ctx, `M${top[0]},${top[1]} L${end[0]},${end[1]}`, 9); else { line(ctx, `M${top[0]},${top[1]} L${end[0]},${end[1]}`, 22); line(ctx, `M${top[0]},${top[1]} L${end[0]},${end[1]}`, 12, mop ? '#7FA7E8' : '#D9A877'); } }
  const [ex, ey] = end;
  if (spear) { L(E, ctx, `M${top[0]},${top[1]} L${ex},${ey + 30}`, E.wb ? 9 : 14); if (!E.wb) line(ctx, `M${top[0]},${top[1]} L${ex},${ey + 30}`, 7, '#8A5A36'); const a = Math.atan2(ey + 30 - top[1], ex - top[0]) * 180 / Math.PI; withT(ctx, ex, ey + 30, a, 1, () => S(E, ctx, 'M0,-14 L48,0 L0,14 L8,0Z', '#9A948A', 5)); return end; }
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
function table(E: ChoreEnv, ctx: Ctx, y = 30, x0 = -330, x1 = 330) {
  S(E, ctx, `M${x0},${y} L${x1},${y} L${x1},${y + 40} L${x0},${y + 40}Z`, '#D9A877', 6);
  L(E, ctx, `M${x0 + 40},${y + 40} L${x0 + 40},${E.floor} M${x1 - 40},${y + 40} L${x1 - 40},${E.floor}`, 14);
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
function motorbike(E: ChoreEnv, ctx: Ctx, still = false) {
  const F = E.floor, wy = F - 62;
  // jalan bergerak & garis kecepatan
  if (!still) for (let i = 0; i < 6; i++) { const x = 600 - ((E.t * 900 + i * 260) % 1560); L(E, ctx, `M${x},${F + 4} L${x + 110},${F + 4}`, 8, '#8C9BB0'); }
  if (!still) { ctx.save(); ctx.globalAlpha *= .5; for (let i = 0; i < 4; i++) { const x = -420 - ((E.t * 600 + i * 90) % 300); L(E, ctx, `M${x},${-120 + i * 70} L${x - 120},${-120 + i * 70}`, 5); } ctx.restore(); }
  L(E, ctx, `M-210,${wy - 10} L-350,${wy - 24}`, 14); if (!still) puffs(E, ctx, -380, wy - 34, 4, 60, 18, '#D9DCEF', 1.4);
  for (const x of [-230, 265]) { O(E, ctx, x, wy, 62, '#3D424C'); O(E, ctx, x, wy, 28, '#C9D0E6'); withT(ctx, x, wy, still ? 0 : E.t * 900, 1, () => L(E, ctx, 'M-24,0 L24,0 M0,-24 L0,24', 4)); }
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

// ---------- kegiatan tambahan ----------
/** jalan/tanah bergerak ke kiri (lari, menyetir) */
function road(E: ChoreEnv, ctx: Ctx, speed: number, gap = 260) { for (let i = 0; i < 7; i++) { const x = 700 - ((E.t * speed + i * gap) % (gap * 7)); L(E, ctx, `M${x},${E.floor + 4} L${x + 110},${E.floor + 4}`, 8, '#8C9BB0'); } }
function speedLines(E: ChoreEnv, ctx: Ctx, x0: number, y0: number, n = 4) { ctx.save(); ctx.globalAlpha *= .5; for (let i = 0; i < n; i++) { const x = x0 - ((E.t * 600 + i * 90) % 300); L(E, ctx, `M${x},${y0 + i * 70} L${x - 120},${y0 + i * 70}`, 5); } ctx.restore(); }
function sweat(E: ChoreEnv, ctx: Ctx) { for (let i = 0; i < 3; i++) { const k = (E.t * 1.4 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - k; withT(ctx, -150 - k * 40 - i * 20, -420 + k * 80 + i * 30, 0, 1, () => S(E, ctx, 'M0,-16 Q12,4 0,10 Q-12,4 0,-16Z', '#9ECFEA', 3)); ctx.restore(); } }
function phoneFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { l, r } = hands(st); const x = (l[0] + r[0]) / 2 + 4, y = (l[1] + r[1]) / 2 - 20;
  // cahaya layar ke wajah
  ctx.save(); ctx.globalAlpha *= .2; if (!E.wb) { ctx.fillStyle = '#BFE3F5'; ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x - 60, -330); ctx.lineTo(x + 70, -300); ctx.closePath(); ctx.fill(); } ctx.restore();
  withT(ctx, x, y, -25, 1, () => { S(E, ctx, 'M-26,-46 L26,-46 L26,46 L-26,46Z', '#3D424C', 4); if (!E.wb) { ctx.save(); ctx.fillStyle = '#BFE3F5'; ctx.fillRect(-18, -38, 36, 70); ctx.fillStyle = '#FFFFFF'; const o = (E.t * 40) % 24; for (let i = 0; i < 4; i++) ctx.fillRect(-14, -34 + i * 24 - o + 24, 28, 12); ctx.restore(); } });
  // ikon notifikasi (suka, pesan) muncul dari ponsel
  for (let i = 0; i < 3; i++) { const k = (E.t * .7 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= (1 - k) * .95; const px = x + 40 + i * 30, py = y - 70 - k * 170;
    if (i === 1) S(E, ctx, `M${px},${py + 10} C${px - 26},${py - 8} ${px - 12},${py - 28} ${px},${py - 14} C${px + 12},${py - 28} ${px + 26},${py - 8} ${px},${py + 10}Z`, '#E8696B', 3); else O(E, ctx, px, py, 13, i ? '#8FD3A8' : '#7FA7E8'); ctx.restore(); }
}
function laptopFront(E: ChoreEnv, ctx: Ctx) { // meja + laptop digambar oleh kursi pose 'type'; di sini kopi + kilau layar
  S(E, ctx, 'M190,30 L240,30 L236,-36 L194,-36Z', '#F7A65B', 4); L(E, ctx, 'M236,-20 q24,4 0,30', 6); puffs(E, ctx, 215, -46, 3, 90, 10, '#FFFFFF', .5);
  if (!E.wb) { ctx.save(); ctx.globalAlpha *= .12 + .05 * Math.sin(E.t * 4); ctx.fillStyle = '#BFE3F5'; ctx.beginPath(); ctx.arc(0, -330, 190, 0, 7); ctx.fill(); ctx.restore(); }
}
const CAR = '#7FA7E8';
function carBack(E: ChoreEnv, ctx: Ctx) {
  road(E, ctx, 1100); speedLines(E, ctx, -520, -300);
  ctx.save(); ctx.globalAlpha *= .22; S(E, ctx, 'M-450,-40 L-300,-500 L300,-490 L430,-40Z', '#BFE3F5', 0); ctx.restore();
  S(E, ctx, 'M-150,-40 L-170,-380 Q-160,-420 -110,-410 L-80,-40Z', '#5B6270', 5); // sandaran jok
}
function carFront(E: ChoreEnv, ctx: Ctx) {
  const F = E.floor, wy = F - 62;
  S(E, ctx, `M-480,${wy + 10} L-480,-10 Q-470,-40 -420,-40 L520,-40 Q565,-30 572,20 L572,${wy + 10} Q572,${wy + 24} 556,${wy + 24} L-464,${wy + 24} Q-480,${wy + 24} -480,${wy + 10}Z`, CAR, 6);
  L(E, ctx, `M90,-30 L90,${wy - 10}`, 4); L(E, ctx, `M30,10 L80,10`, 6); // garis pintu + gagang
  for (const [d, w] of [[24, 0], [14, 1]] as const) { const p = 'M430,-40 L300,-490 L-300,-500 L-460,-40'; if (E.wb) { if (!w) pen(ctx, p, 8); } else line(ctx, p, d, w ? CAR : C.O); }
  S(E, ctx, 'M300,-40 L430,-40 L410,-96 L320,-86Z', '#3D424C', 4); // dasbor
  withT(ctx, 222, -128, -18, 1, () => { if (E.wb) S(E, ctx, 'M-14,-62 A14,62 0 1,0 -14,62 A14,62 0 1,0 -14,-62Z', null, 6); else { ell(ctx, 0, 0, 16, 62, null); } });
  L(E, ctx, 'M228,-128 L330,-80', 10);
  S(E, ctx, 'M548,-20 L574,-14 L574,14 L548,10Z', '#FFD97A', 3);
  for (const x of [-300, 370]) { O(E, ctx, x, wy, 62, '#3D424C'); O(E, ctx, x, wy, 28, '#C9D0E6'); withT(ctx, x, wy, E.t * 900, 1, () => L(E, ctx, 'M-24,0 L24,0 M0,-24 L0,24', 4)); }
}
function gardenBack(E: ChoreEnv, ctx: Ctx) { S(E, ctx, `M150,${E.floor - 26} Q330,${E.floor - 46} 520,${E.floor - 26} L540,${E.floor + 6} L130,${E.floor + 6}Z`, '#A87B52', 5); }
function gardenFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const F = E.floor;
  for (const [x, h, col] of [[230, 120, '#E8696B'], [330, 170, '#FFD97A'], [430, 110, '#B79CF2']] as const) {
    const g = h * (.9 + .1 * Math.sin(E.t * 1.5 + x)), sw = Math.sin(E.t * 2 + x) * 6;
    L(E, ctx, `M${x},${F - 30} Q${x + sw},${F - 30 - g / 2} ${x + sw * 1.5},${F - 30 - g}`, 7, '#4FA374');
    for (const sd of [-1, 1]) S(E, ctx, `M${x},${F - 40 - g * .4} q${sd * 40},-20 ${sd * 56},6 q${-sd * 30},10 ${-sd * 56},-6Z`, '#8FD3A8', 4);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; O(E, ctx, x + sw * 1.5 + Math.cos(a) * 18, F - 30 - g + Math.sin(a) * 18, 12, col); } O(E, ctx, x + sw * 1.5, F - 30 - g, 10, '#FFFFFF');
  }
  // gembor di tangan + air
  const { r } = hands(st);
  withT(ctx, r[0], r[1], 18, 1, () => { S(E, ctx, 'M-10,0 L90,0 L84,80 L-4,80Z', '#4FB06D', 5); L(E, ctx, 'M80,20 L170,-20', 12); S(E, ctx, 'M160,-34 L190,-30 L184,-6 L158,-14Z', '#4FB06D', 4); L(E, ctx, 'M10,0 Q40,-50 74,0', 8); });
  ctx.save(); ctx.globalAlpha *= .8; for (let i = 0; i < 10; i++) { const k = (E.t * 1.6 + i / 10) % 1; const sx = r[0] + 165 + (i % 3) * 10, sy = r[1] + 20; O(E, ctx, sx + k * 40, sy + k * (F - 60 - sy), 5, '#7FB8E8'); } ctx.restore();
}
function washbikeFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  withT(ctx, 330, E.floor * .34, 0, .66, () => motorbike(E, ctx, true));
  for (let i = 0; i < 9; i++) { const k = (E.t * .5 + i / 9) % 1; ctx.save(); ctx.globalAlpha *= .9 - k * .6; O(E, ctx, 220 + (i * 47) % 260, -10 + (i * 31) % 120 - k * 40, 10 + (i % 3) * 6, '#FFFFFF'); ctx.restore(); }
  const { r } = hands(st); withT(ctx, r[0] + 6, r[1], 0, 1, () => S(E, ctx, 'M-26,-18 L26,-18 L26,18 L-26,18Z', '#FFD97A', 5));
  for (let i = 0; i < 6; i++) { const k = (E.t * 2 + i / 6) % 1; O(E, ctx, 240 + (i * 61) % 240, 60 + k * (E.floor - 60), 4, '#7FB8E8'); }
}
function highChair(E: ChoreEnv, ctx: Ctx, part: 'back' | 'front', x: number) {
  if (part === 'back') { L(E, ctx, `M${x - 70},${E.floor} L${x - 40},-40 M${x + 70},${E.floor} L${x + 40},-40`, 12, '#D9A877'); S(E, ctx, `M${x - 70},-40 L${x + 70},-40 L${x + 70},-10 L${x - 70},-10Z`, '#F3B37A', 5); S(E, ctx, `M${x + 30},-40 L${x + 60},-260 L${x + 90},-255 L${x + 66},-40Z`, '#F3B37A', 5); return; }
  S(E, ctx, `M${x - 120},-120 L${x + 40},-120 L${x + 40},-100 L${x - 120},-100Z`, '#FFFFFF', 5); // meja makan bayi
  S(E, ctx, `M${x - 90},-100 L${x + 20},-100 L${x + 20},-20 L${x - 90},-20Z`, '#F3B37A', 5);
  S(E, ctx, `M${x - 100},-132 Q${x - 70},-104 ${x - 40},-132Z`, '#FFFFFF', 4); O(E, ctx, x - 70, -132, 10, '#F7A65B'); // mangkuk bubur
}
function feedFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const X = 430; highChair(E, ctx, 'back', X);
  const { r } = hands(st); const reach = clamp((r[0] - 245) / 40, 0, 1);
  E.kid?.(X, -60, .62, reach);
  highChair(E, ctx, 'front', X);
  // sendok dari tangan ke mulut si kecil
  withT(ctx, r[0], r[1] - 6, 10 + reach * 6, 1, () => { L(E, ctx, 'M0,0 L80,0', 7); S(E, ctx, 'M80,-11 Q112,-12 112,0 Q112,12 80,11Z', '#C9D0E6', 4); if (reach < .6) O(E, ctx, 98, -8, 8, '#F7A65B'); });
}


// ---------- kegiatan zaman purba ----------
const WOOD = '#8A5A36', ROCK = '#9A948A', FLAME = '#F7A65B', FLAME2 = '#FFD97A';
function flame(E: ChoreEnv, ctx: Ctx, x: number, y: number, k: number) {
  if (k <= 0) return; const f = (q: number) => Math.sin(E.t * 9 + q) * 10 * k;
  withT(ctx, x, y, 0, k, () => { S(E, ctx, `M-60,0 Q-80,-50 -40,-90 Q${-20 + f(1)},-160 0,-200 Q${24 + f(2)},-150 40,-90 Q80,-50 60,0Z`, FLAME, 5); if (!E.wb) sh(ctx, `M-30,0 Q-40,-40 -14,-70 Q${f(3)},-110 6,-130 Q${24 + f(4)},-80 30,-40 Q40,-10 30,0Z`, FLAME2, false); });
}
function spearAt(E: ChoreEnv, ctx: Ctx, x0: number, y0: number, x1: number, y1: number) {
  L(E, ctx, `M${x0},${y0} L${x1},${y1}`, E.wb ? 9 : 14); if (!E.wb) line(ctx, `M${x0},${y0} L${x1},${y1}`, 7, WOOD);
  const a = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI; withT(ctx, x1, y1, a, 1, () => S(E, ctx, 'M0,-16 L54,0 L0,16 L10,0Z', ROCK, 5));
}
function huntFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { l, r } = hands(st); const dx = l[0] - r[0], dy = l[1] - r[1], n = Math.hypot(dx, dy) || 1;
  spearAt(E, ctx, r[0] - dx / n * 150, r[1] - dy / n * 150, l[0] + dx / n * 90, l[1] + dy / n * 90);
}
function fishBack(E: ChoreEnv, ctx: Ctx) {
  ctx.save(); ctx.globalAlpha *= .9; S(E, ctx, `M40,${E.floor - 10} Q300,${E.floor - 40} 640,${E.floor - 14} L660,${E.floor + 30} L20,${E.floor + 30}Z`, '#7FB8E8', 5); ctx.restore();
  for (let i = 0; i < 3; i++) L(E, ctx, `M${120 + i * 160 + Math.sin(E.t * 2 + i) * 14},${E.floor + 6} q30,-12 60,0`, 4, '#FFFFFF');
}
function fishFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const [ex, ey] = stick(E, ctx, st, false, true); // tombak menusuk air
  const k = (E.t * .55) % 1; if (k < .6) { const q = k / .6; const x = 420 - q * 220, y = E.floor - 20 - Math.sin(q * Math.PI) * 220; // ikan melompat
    withT(ctx, x, y, -60 + q * 120, .8, () => { S(E, ctx, 'M-60,0 Q-20,-34 40,-10 L70,-30 L70,30 L40,10 Q-20,34 -60,0Z', '#9ECFEA', 5); O(E, ctx, -36, -6, 5, C.O); }); }
  if (k > .55 && k < .75) puffs(E, ctx, ex, ey - 10, 4, 60, 12, '#FFFFFF', 2.4);
}
function firemakeFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { l, r } = hands(st); const mx = (l[0] + r[0]) / 2, my = Math.min(l[1], r[1]);
  S(E, ctx, `M${mx - 120},${E.floor - 30} L${mx + 120},${E.floor - 30} L${mx + 110},${E.floor} L${mx - 110},${E.floor}Z`, WOOD, 5); // papan kayu
  const tw = Math.sin(E.t * 18) * 6; L(E, ctx, `M${mx + tw},${my - 30} L${mx},${E.floor - 30}`, E.wb ? 8 : 12, E.wb ? undefined : WOOD);
  const lt = E.lt ?? 0; const k = clamp((lt - 1.2) / 1.6); // asap dulu, lalu api kecil menyala
  puffs(E, ctx, mx + 20, E.floor - 50, 5, 200, 18, '#D8D4CC', .7); flame(E, ctx, mx + 70, E.floor - 26, k * .55);
}
function roastFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { r } = hands(st); const fx = 330;
  for (const [x, a] of [[-90, -12], [90, 12], [0, 0]] as const) withT(ctx, fx + x * .5, E.floor - 14, a * 3, 1, () => S(E, ctx, 'M-90,-14 L90,-14 L90,14 L-90,14Z', WOOD, 5));
  for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; O(E, ctx, fx + Math.cos(an) * 110, E.floor - 4 + Math.sin(an) * 18, 18, ROCK); }
  flame(E, ctx, fx, E.floor - 24, .9);
  for (const x of [fx - 150, fx + 150]) L(E, ctx, `M${x},${E.floor} L${x},${r[1] - 10} M${x - 26},${r[1] - 46} L${x},${r[1] - 10} L${x + 26},${r[1] - 46}`, E.wb ? 7 : 10, E.wb ? undefined : WOOD);
  L(E, ctx, `M${r[0]},${r[1]} L${fx + 190},${r[1] - 10}`, E.wb ? 7 : 10, E.wb ? undefined : WOOD); // tusuk sate besar
  withT(ctx, fx, r[1] - 8, Math.sin(E.t * 2) * 20, 1, () => { S(E, ctx, 'M-90,-40 Q-120,30 -40,50 Q60,70 80,10 Q100,-50 20,-60 Q-60,-70 -90,-40Z', '#C86B4B', 5); S(E, ctx, 'M70,-6 L130,-10 Q150,-24 150,0 Q160,20 134,18 L70,14Z', '#F3EAD6', 4); });
  puffs(E, ctx, fx, r[1] - 80, 4, 160, 16, '#D8D4CC', .6);
}
function paintBack(E: ChoreEnv, ctx: Ctx) {
  S(E, ctx, `M220,${E.floor} L200,-560 Q260,-640 420,-620 Q600,-640 640,-540 L660,${E.floor}Z`, '#B9A588', 6);
  const lt = E.lt ?? 99; const k = (i: number) => clamp((lt - .5 - i * .9) / .6);
  const red = '#B5452F', blk = '#3D2B1F';
  if (k(0) > 0) { ctx.save(); ctx.globalAlpha *= k(0); withT(ctx, 300, -440, -10, 1, () => { S(E, ctx, 'M-40,40 L-44,-20 L-30,-70 L-18,-20 L-12,-80 L0,-20 L8,-76 L16,-16 L30,-60 L34,0 Q40,40 0,56 Q-36,56 -40,40Z', red, 3); }); ctx.restore(); } // cap tangan
  if (k(1) > 0) { ctx.save(); ctx.globalAlpha *= k(1); withT(ctx, 470, -330, 0, .7, () => { L(E, ctx, 'M-120,0 Q-100,-60 0,-60 Q100,-60 120,-10 L170,-70 M-90,0 L-110,90 M-50,0 L-40,90 M60,0 L50,90 M100,-10 L120,90 M150,-50 L190,-120 M150,-50 L210,-90', 9, E.wb ? undefined : blk); }); ctx.restore(); } // rusa
  if (k(2) > 0) { ctx.save(); ctx.globalAlpha *= k(2); withT(ctx, 360, -170, 0, .55, () => { for (const x of [-80, 60]) { O(E, ctx, x, -120, 22, red); L(E, ctx, `M${x},-98 L${x},0 M${x},-70 L${x + 50},-110 M${x},-70 L${x - 40},-40 M${x},0 L${x - 30},70 M${x},0 L${x + 30},70`, 8, E.wb ? undefined : red); } L(E, ctx, 'M80,-110 L200,-160', 6, E.wb ? undefined : blk); }); ctx.restore(); } // pemburu
}
function paintFront(E: ChoreEnv, ctx: Ctx, st: CharState) { const { r } = hands(st); O(E, ctx, r[0] + 12, r[1] - 4, 12, '#B5452F'); }
function gatherBack(E: ChoreEnv, ctx: Ctx) { E.prop('berry-bush', 330, E.floor + 10, .95); E.prop('basket', -230, E.floor + 20, .45); }
function gatherFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { r } = hands(st); const k = (E.t * .7) % 1;
  if (k < .35) O(E, ctx, r[0] + 10, r[1] + 6, 20, '#C94B6D'); // buah di tangan
  else { const q = (k - .35) / .65; const x = r[0] + (-230 - r[0]) * q, y = r[1] + (E.floor - 110 - r[1]) * q - Math.sin(q * Math.PI) * 120; if (q < .95) O(E, ctx, x, y, 20, '#C94B6D'); }
}
function knapFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { l, r } = hands(st); S(E, ctx, `M${l[0] - 50},${l[1] + 10} Q${l[0] - 40},${l[1] - 50} ${l[0] + 10},${l[1] - 46} Q${l[0] + 60},${l[1] - 30} ${l[0] + 50},${l[1] + 14} Q${l[0]},${l[1] + 34} ${l[0] - 50},${l[1] + 10}Z`, ROCK, 5);
  O(E, ctx, r[0], r[1] - 6, 30, '#7E7A72');
  const k = (E.t * 1.4) % 1; if (k < .45) for (let i = 0; i < 4; i++) { const q = k / .45; withT(ctx, l[0] + 30 + q * (60 + i * 30), l[1] - 30 - Math.sin(q * Math.PI) * (60 + i * 20) + q * q * 120, q * 400, 1, () => S(E, ctx, 'M-10,-8 L12,-4 L6,10Z', ROCK, 3)); }
  if (k < .12) for (let i = 0; i < 5; i++) L(E, ctx, `M${l[0] + 20},${l[1] - 40} l${Math.cos(i * 1.3) * 50},${-Math.abs(Math.sin(i * 1.3)) * 50}`, 4, FLAME2);
}
function gnawFront(E: ChoreEnv, ctx: Ctx, st: CharState) {
  const { r } = hands(st); const bite = Math.max(0, Math.sin(E.t * 6)) * 10;
  withT(ctx, r[0] + 60 - bite, r[1] + 20, -40, .4, () => { S(E, ctx, 'M60,40 L200,40 Q240,20 230,60 Q260,80 230,110 Q220,140 200,110 L60,100Z', '#F3EAD6', 5); S(E, ctx, 'M-170,80 Q-210,-60 -90,-120 Q40,-170 100,-60 Q140,40 60,110 Q-60,180 -170,80Z', '#C86B4B', 5); if (!E.wb) sh(ctx, 'M-170,0 Q-190,-30 -160,-60 Q-150,-30 -170,0Z', '#FFF1D6', false); });
}
function furBed(E: ChoreEnv, ctx: Ctx) { // alas tidur kulit binatang + batu bantal
  const F = 0; S(E, ctx, `M-460,${F} Q-480,${F - 80} -380,${F - 96} Q-100,${F - 130} 200,${F - 110} Q440,${F - 120} 470,${F - 40} Q480,${F} 400,${F}Z`, '#B07A4A', 6);
  for (let i = 0; i < 7; i++) L(E, ctx, `M${-360 + i * 110},${F - 60} q24,18 48,0`, 5, '#8A5A36');
  S(E, ctx, `M-380,${F - 100} Q-380,${F - 170} -280,${F - 170} Q-170,${F - 170} -170,${F - 110}Z`, ROCK, 6);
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
    case 'jog': road(E, ctx, 700, 300); speedLines(E, ctx, -300, -360, 3); break;
    case 'drive': carBack(E, ctx); break;
    case 'garden': gardenBack(E, ctx); break;
    case 'washbike': E.prop('bucket', -260, E.floor, .5); break;
    case 'hunt': E.prop('deer', 380, E.floor + 10, .5); break;
    case 'fish': fishBack(E, ctx); break;
    case 'paint': paintBack(E, ctx); break;
    case 'gather': gatherBack(E, ctx); break;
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
    case 'jog': sweat(E, ctx); break;
    case 'phone': phoneFront(E, ctx, st); break;
    case 'laptop': laptopFront(E, ctx); break;
    case 'drive': carFront(E, ctx); break;
    case 'garden': gardenFront(E, ctx, st); break;
    case 'washbike': washbikeFront(E, ctx, st); break;
    case 'feed': feedFront(E, ctx, st); break;
    case 'hunt': huntFront(E, ctx, st); break;
    case 'fish': fishFront(E, ctx, st); break;
    case 'firemake': firemakeFront(E, ctx, st); break;
    case 'roast': roastFront(E, ctx, st); break;
    case 'paint': paintFront(E, ctx, st); break;
    case 'gather': gatherFront(E, ctx, st); break;
    case 'knap': knapFront(E, ctx, st); break;
    case 'gnaw': gnawFront(E, ctx, st); break;
  }
}

/** tidur di kasur: kasur + tokoh berbaring (digambar lewat drawBody) + selimut bernapas. (0,0) = titik tengah kasur di lantai. */
export function drawSleep(ctx: Ctx, E: ChoreEnv, body: () => void, cry = false) { // tubuh: pinggul di (40,-200)
  const F = 0; // lantai
  const top = -150, br = Math.sin(E.t * 1.6) * 5;
  if (E.cave) { furBed(E, ctx); withT(ctx, 0, 60, 0, 1, body); S(E, ctx, `M-140,${-110 + br} Q100,${-150 + br} 420,${-100 + br * .5} Q450,${-40} 430,${-6} L-160,${-6} Q-186,${-60} -140,${-90 + br}Z`, '#C48A5A', 6); for (let i = 0; i < 5; i++) L(E, ctx, `M${-80 + i * 110},${-80 + br} q24,18 48,0`, 5, '#8A5A36'); return; }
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
  if (cry) { // air mata menetes ke bantal yang basah
    ctx.save(); ctx.globalAlpha *= .5; if (E.wb) pen(ctx, `M-300,${top - 10} q40,-12 80,0`, 4); else ell(ctx, -260, top - 8, 60, 10, '#9ECFEA', false); ctx.restore();
    for (let i = 0; i < 4; i++) { const k = (E.t * 1.3 + i / 4) % 1; ctx.save(); ctx.globalAlpha *= 1 - k * .7; withT(ctx, -250 + (i % 2) * 50, -270 + k * 110, 0, 1.8, () => S(E, ctx, 'M0,-14 Q11,4 0,9 Q-11,4 0,-14Z', '#7FB8E8', 3)); ctx.restore(); }
  }
}
