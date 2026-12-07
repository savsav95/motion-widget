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

export const CHORES = ['sweep', 'mop', 'iron', 'cook', 'tv', 'sleep', 'hang', 'washer', 'dishes'] as const;
export type ChoreName = typeof CHORES[number];
/** pose tangan untuk tiap pekerjaan */
export const CHORE_POSE: Record<ChoreName, string> = { sweep: 'sweep', mop: 'sweep', iron: 'iron', cook: 'cook', tv: 'remote', sleep: 'sleep', hang: 'hang', washer: 'present', dishes: 'scrub' };
/** benda rumah yang sudah digambar oleh pekerjaan ini (tidak perlu benda terpisah) */
export const CHORE_PROPS: Record<ChoreName, string[]> = {
  sweep: ['broom'], mop: ['mop', 'bucket'], iron: ['iron'], cook: ['stove', 'pan', 'cooking-pot', 'gas-tank'], tv: ['tv', 'sofa', 'remote'],
  sleep: ['bed', 'pillow'], hang: ['hanger', 'laundry-basket'], washer: ['washing-machine', 'laundry-basket'], dishes: ['sink', 'plate', 'glass'],
};
/** pekerjaan dengan perabot di depan tokoh (tokoh sebaiknya di kiri, menghadap kanan) */
export const CHORE_WIDE = new Set<ChoreName>(['iron', 'cook', 'tv', 'washer', 'dishes']);

export interface ChoreEnv { wb: boolean; t: number; floor: number; prop: (name: string, x: number, floorY: number, k: number) => void; }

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
const hands = (st: CharState) => { const A = armsOf(st); return { l: A.l.h, r: A.r.h }; };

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

/** lapisan belakang (sebelum tubuh) */
export function choreBack(ctx: Ctx, ch: ChoreName, st: CharState, E: ChoreEnv) {
  switch (ch) {
    case 'mop': { ctx.save(); ctx.globalAlpha *= .45; if (E.wb) pen(ctx, `M40,${E.floor - 4} Q220,${E.floor - 18} 380,${E.floor - 4}`, 4); else ell(ctx, 220, E.floor - 6, 220, 18, '#9ECFEA', false); ctx.restore(); E.prop('bucket', -280, E.floor, .5); break; }
    case 'iron': ironBoard(E, ctx); break;
    case 'tv': E.prop('tv', 600, E.floor, .8); tvGlow(E, ctx, 520, -40); break;
    case 'hang': clothesLine(E, ctx); E.prop('laundry-basket', -250, E.floor, .5); break;
    case 'washer': E.prop('washing-machine', 380, E.floor, .85); E.prop('laundry-basket', -260, E.floor, .45); break;
  }
}
/** lapisan depan (sesudah tubuh) */
export function choreFront(ctx: Ctx, ch: ChoreName, st: CharState, E: ChoreEnv) {
  switch (ch) {
    case 'sweep': { const [x] = stick(E, ctx, st, false); puffs(E, ctx, x + 40, E.floor - 10, 5, 90, 14, '#E3D3B5', 1.3); break; }
    case 'mop': stick(E, ctx, st, true); break;
    case 'iron': ironTool(E, ctx, st); break;
    case 'cook': stove(E, ctx); wok(E, ctx, st); break;
    case 'tv': { const { r } = hands(st); withT(ctx, r[0] + 8, r[1] - 14, -30, 1, () => { S(E, ctx, 'M-14,-34 L14,-34 L14,34 L-14,34Z', '#3D424C', 5); O(E, ctx, 0, -18, 5, '#E8696B'); }); break; }
    case 'hang': hangShirt(E, ctx, st); break;
    case 'washer': washerClothes(E, ctx, st); break;
    case 'dishes': sinkCounter(E, ctx); dishesFront(E, ctx, st); break;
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
