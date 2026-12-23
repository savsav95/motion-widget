/**
 * Tokoh Stickman (tokoh lidi) + varian Manusia Purba.
 * Kepala bulat besar, badan & anggota tubuh garis hitam tebal, wajah ekspresif.
 * Pose & ekspresi sama dengan tokoh lain (memakai armsOf).
 */
import { Ctx, sh, circ, ell, line, withT, lerp } from './core';
import type { CharacterName } from './character';
import { drawHat } from './character';
import { Look, CharState, armsOf } from './character';
import { face } from './doodle';

const INK = '#141414';
const LW = 13; // tebal garis tubuh

function stickHair(ctx: Ctx, L: Look, cave: boolean) {
  const h = L.hair ?? 'tousled'; const c = cave ? '#3B2A1A' : INK;
  if (cave && /^(bun|long|ponytail|wavy|hijab)$/.test(h)) { // perempuan purba: rambut panjang terurai + bunga
    sh(ctx, 'M-86,110 Q-112,20 -92,-50 Q-100,-100 -50,-106 Q-10,-136 36,-110 Q90,-110 94,-50 Q114,20 88,110 Q74,60 70,10 Q66,-40 40,-56 Q0,-40 -40,-56 Q-66,-40 -70,10 Q-74,60 -86,110Z', c, true, 5);
    for (let i = 0; i < 5; i++) circ(ctx, 52 + Math.cos(i * 1.256) * 16, -76 + Math.sin(i * 1.256) * 16, 11, '#F28CB1', true, 3); circ(ctx, 52, -76, 8, '#FFD97A', true, 3);
    return;
  }
  if (cave) { // rambut purba acak-acakan
    sh(ctx, 'M-78,10 Q-100,-40 -80,-70 Q-96,-100 -60,-104 Q-50,-130 -16,-112 Q0,-140 30,-114 Q64,-130 70,-96 Q104,-90 86,-50 Q104,-20 80,14 Q76,-30 56,-50 Q30,-40 10,-56 Q-14,-40 -40,-54 Q-64,-36 -78,10Z', c, true, 5);
    return;
  }
  switch (h) {
    case 'tousled': for (const [x, a] of [[-40, -30], [-12, -8], [16, 12], [42, 32]]) withT(ctx, x, -64, a, 1, () => line(ctx, 'M0,0 L0,-34', 9, INK)); break;
    case 'short': sh(ctx, 'M-70,-18 Q-78,-80 0,-84 Q78,-80 70,-18 Q50,-50 0,-52 Q-50,-50 -70,-18Z', INK, true, 4); break;
    case 'bun': circ(ctx, 0, -86, 26, INK, true, 4); sh(ctx, 'M-70,-10 Q-76,-78 0,-80 Q76,-78 70,-10 Q50,-50 0,-50 Q-50,-50 -70,-10Z', INK, true, 4); break;
    case 'long': case 'ponytail': sh(ctx, 'M-74,60 Q-88,-80 0,-84 Q88,-80 74,60 Q64,-30 0,-48 Q-64,-30 -74,60Z', INK, true, 4); if (h === 'ponytail') sh(ctx, 'M64,-30 Q120,-10 100,70 Q84,30 66,8Z', INK, true, 4); break;
    case 'elder': line(ctx, 'M-70,-10 Q-80,-40 -60,-56 M70,-10 Q80,-40 60,-56', 8, '#9A9A9A'); break;
    case 'cap': sh(ctx, 'M-72,-18 Q-70,-86 0,-88 Q70,-86 72,-18Z', L.hairColor ?? '#E8483B', true, 6); sh(ctx, 'M24,-24 L110,-16 Q102,-4 30,-8Z', L.hairColor ?? '#E8483B', true, 6); break;
    case 'hijab': sh(ctx, 'M-86,100 Q-96,-86 0,-96 Q96,-86 86,100 Q74,30 62,16 Q80,-60 0,-64 Q-80,-60 -62,16 Q-74,30 -86,100Z', L.hairColor ?? '#2F9E73', true, 6); break;
    case 'ghost': sh(ctx, 'M-82,200 Q-104,-86 0,-94 Q104,-86 82,200 Q60,50 34,-26 Q16,-44 0,-34 Q-16,34 -26,104 Q-42,0 -60,-16 Q-74,70 -82,200Z', INK, true, 4); break;
    default: break;
  }
}

/** bayi dibedong (kulit binatang untuk manusia purba) / balita di pinggang, di depan dada */
function carriedBundle(ctx: Ctx, kind: 'baby' | 'toddler', st: CharState, cave: boolean) {
  const t = st.t; const kid: CharState = { ...st, expr: kind === 'baby' && Math.sin(t * .7) > .4 ? 'sleepy' : 'happy', blink: (t % 3.1) > 2.95, look: [0, 0], mouth: 0 };
  const wrap = cave ? '#B07A4A' : '#9ECFEA';
  withT(ctx, 30, -96 + Math.sin(t * 2.5) * 3, -8, 1, () => {
    if (kind === 'toddler') { line(ctx, 'M40,20 L40,-60 M40,20 Q0,70 -30,110 M40,20 Q70,70 60,120 M40,-50 Q-10,-70 -40,-110', LW - 3, INK); withT(ctx, 40, -120, 0, .6, () => { circ(ctx, 0, 0, 74, '#FFFFFF', true, 10); face(ctx, kid, { ...PRESET_KID }); if (cave) sh(ctx, 'M-60,-30 Q-50,-90 0,-84 Q50,-90 60,-30 Q30,-56 0,-50 Q-30,-56 -60,-30Z', '#3B2A1A', true, 5); }); return; }
    sh(ctx, 'M-90,-14 Q-104,36 -50,52 L70,48 Q110,40 108,0 Q104,-40 64,-46 L-50,-44 Q-90,-40 -90,-14Z', wrap, true, 6);
    if (cave) for (const [x, y] of [[-40, 0], [10, 20], [40, -20]]) ell(ctx, x, y, 12, 8, '#7A4E2A', false);
    withT(ctx, 74, -16, -8, .5, () => { circ(ctx, 0, 0, 74, '#FFFFFF', true, 10); face(ctx, kid, { ...PRESET_KID }); line(ctx, 'M-4,-70 Q-10,-96 10,-100 Q24,-94 14,-82', 8, INK); });
  });
}
const PRESET_KID = { hair: 'tuft', skin: '#FFFFFF' } as any as Look;

/** Gambar stickman. (0,0) = pinggul; tinggi ±640 px. cave = varian manusia purba. */
export function drawStickPerson(ctx: Ctx, L: Look, st: CharState, cave = false) {
  if (L.carry) st = { ...st, pose: 'carry', prevPose: 'carry', poseK: 1 };
  const A = armsOf(st); const breathe = Math.sin(st.t * 3) * 2.5;
  const sw = st.walking || st.running ? Math.sin(st.walkPhase) * (st.running ? 38 : 24) : 0;
  const ghost = L.hair === 'ghost';
  // bayangan lantai
  ctx.save(); ctx.globalAlpha *= .18; ell(ctx, 0, 250, 110, 16, INK, false); ctx.restore();
  // kaki
  if (!ghost) for (const [x, s] of [[-10, sw], [10, -sw]] as const) {
    const side = x < 0 ? -1 : 1; const kx = side * 34 + s * .5 + side * A.knee * .4, ky = 120 - A.knee; const fx = side * 56 + s * 1.2, fy = 240;
    line(ctx, `M${x},0 Q${kx},${ky} ${fx},${fy}`, LW, INK);
    line(ctx, `M${fx},${fy} L${fx + side * 26},${fy + 2}`, LW, INK);
  }
  withT(ctx, 0, A.knee * .6, A.lean, 1, () => {
    // badan
    if (ghost) sh(ctx, 'M-60,-200 Q-90,40 -100,230 Q-50,214 0,230 Q50,214 100,230 Q90,40 60,-200 Z', '#F4F4F8', true, 7);
    else line(ctx, `M0,-218 L0,0`, LW + 1, INK);
    // pakaian (sentuhan)
    const o = L.outfit;
    if (cave) {
      sh(ctx, 'M-46,-200 L46,-200 Q60,-100 56,10 L40,30 L26,8 L12,30 L-2,8 L-16,30 L-30,8 L-44,30 L-58,10 Q-62,-100 -46,-200Z', '#B87A3D', true, 6);
      for (const [x, y] of [[-20, -150], [18, -100], [-24, -50], [22, -20]]) ell(ctx, x, y, 10, 7, '#6B4423', false);
      line(ctx, 'M-46,-200 L30,-230', 10, '#B87A3D');
    } else if (o === 'dress' || o === 'traditional') sh(ctx, 'M-18,-120 L18,-120 L70,40 L-70,40Z', L.top ?? '#E8483B', true, 6);
    else if (o === 'suit' || o === 'businessman' as any) sh(ctx, 'M-9,-205 L9,-205 L14,-130 L0,-112 L-14,-130Z', '#E8483B', true, 4);
    else if (o === 'labcoat') { line(ctx, 'M-30,-210 L-40,-20 M30,-210 L40,-20', 7, '#9A9A9A'); circ(ctx, -12, -150, 10, '#C9D0E6', true, 4); }
    else if (o === 'robe') sh(ctx, 'M-14,-212 L14,-212 L80,60 L-80,60Z', L.top ?? '#9C86E0', true, 6);
    else if (o === 'armor') sh(ctx, 'M-40,-200 L40,-200 L34,-90 L-34,-90Z', '#C9D0E6', true, 6);
    else if (o === 'sweater' || o === 'shirt') line(ctx, 'M-22,-214 Q0,-200 22,-214', 10, L.top ?? '#2F6FDB');
    // lengan dari satu titik bahu
    const shY = -200 + breathe * .3;
    for (const arm of [A.l, A.r]) {
      const ex = arm.e[0] * .78, ey = arm.e[1] + 10, hx = arm.h[0] * .8, hy = arm.h[1] + 10;
      line(ctx, `M0,${shY} Q${lerp(0, ex, .55)},${lerp(shY, ey, .5)} ${ex},${ey} L${hx},${hy}`, LW, INK);
      circ(ctx, hx, hy, 11, ghost ? '#F4F4F8' : INK, true, 3);
    }
    if (L.carry) carriedBundle(ctx, L.carry, st, cave);
    // kepala
    withT(ctx, 0, -296 + breathe * .4, A.tilt, .92, () => {
      if (ghost) stickHair(ctx, L, cave);
      circ(ctx, 0, 0, 74, ghost ? '#F4F4F8' : '#FFFFFF', true, 10);
      if (!ghost) stickHair(ctx, L, cave);
      if (cave && L.hair !== 'bun' && L.hair !== 'long' && L.hair !== 'ponytail' && L.hair !== 'hijab') sh(ctx, 'M-60,34 Q-56,100 0,108 Q56,100 60,34 Q30,58 0,58 Q-30,58 -60,34Z', '#3B2A1A', true, 5);
      face(ctx, st, { ...L, beard: cave ? false : L.beard, glasses: L.glasses });
      if (L.crown) sh(ctx, 'M-46,-66 L-56,-124 L-28,-96 L0,-132 L28,-96 L56,-124 L46,-66 Q0,-78 -46,-66Z', '#FFD15C', true, 6);
      drawHat(ctx, L, .68, (d, c) => c === 'line' ? undefined : sh(ctx, d, c, true, 6 / .68));
      if (cave) { sh(ctx, 'M-30,-80 Q0,-100 30,-80 L20,-64 L-20,-64Z', '#E8E0D0', true, 5); } // tulang di rambut
    });
  });
}

// =====================================================================
// STICKMAN (gaya komik harian): kepala bulat putih bergaris gelap, wajah datar
// lucu, badan & anggota tubuh berupa tabung tipis terang bergaris, sepatu berwarna.
// =====================================================================
const OUT = '#1F2A44', LIMB = '#E6EDF7', LIMB2 = '#C9D5E6';
interface TubeLook { acc: 'none' | 'peci' | 'bun' | 'glasses' | 'crown' | 'helmet' | 'tie' | 'cap' | 'tuft' | 'hijab' | 'pony'; shoes: string; scale?: number; accCol?: string; pale?: boolean; young?: boolean; }
export const TUBE: Record<CharacterName, TubeLook> = {
  man: { acc: 'tuft', shoes: '#D9433B' },
  woman: { acc: 'bun', shoes: '#E86AA0' },
  elder: { acc: 'glasses', shoes: '#6B5A48' },
  kid: { acc: 'cap', shoes: '#F2B530', accCol: '#3E7FD9', scale: .78 },
  doctor: { acc: 'glasses', shoes: '#FFFFFF' },
  king: { acc: 'crown', shoes: '#8E2F2B' },
  warrior: { acc: 'helmet', shoes: '#5E4A36' },
  ghost: { acc: 'none', shoes: '#FFFFFF', pale: true },
  businessman: { acc: 'tie', shoes: '#2A2A2A' },
  villager: { acc: 'peci', shoes: '#3E7FD9' },
  youngman: { acc: 'tuft', shoes: '#FFFFFF', young: true },
  youngwoman: { acc: 'pony', shoes: '#FFFFFF', young: true },
  toddler: { acc: 'none', shoes: '#F2B530', scale: .55, young: true },
  baby: { acc: 'none', shoes: '#9ECFEA', scale: .5, young: true },
};
function tubeSeg(ctx: Ctx, d: string, w: number, fill: string) {
  const p = new Path2D(d); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = OUT; ctx.lineWidth = w + 9; ctx.stroke(p); ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.stroke(p);
}
function tubeFace(ctx: Ctx, st: CharState, young = false) {
  const [lx, ly] = st.look; const ex = lx * 7, ey = ly * 5; const e = st.expr;
  const big = e === 'shock' || e === 'scared';
  for (const x of [-22, 22]) {
    if (st.blink && !big) { line(ctx, `M${x - 9},6 L${x + 9},6`, 5, OUT); continue; }
    if (e === 'happy' || (e === 'wink' && x > 0)) { line(ctx, `M${x - 10},8 Q${x},-4 ${x + 10},8`, 5, OUT); continue; }
    if (big) { circ(ctx, x, 2, 14, '#FFFFFF', OUT, 4); circ(ctx, x + ex, 3 + ey, 5, OUT, false); continue; }
    if (young && (e === 'neutral' || e === 'talk' || e === 'think' || e === 'worry' || e === 'sad')) { ell(ctx, x + ex, 5 + ey, 9, 11, OUT, false); circ(ctx, x + ex + 3, ey, 3.2, '#FFFFFF', false); continue; }
    ell(ctx, x + ex, 5 + ey, 6.5, 8.5, OUT, false);
    if (e === 'neutral' || e === 'sleepy' || e === 'smirk' || e === 'think') line(ctx, `M${x - 11},${e === 'sleepy' ? 6 : 0} L${x + 11},${e === 'sleepy' ? 6 : 0}`, 5, OUT); // kelopak setengah: wajah datar
  }
  const brow = (l: string, r: string) => { line(ctx, l, 5, OUT); line(ctx, r, 5, OUT); };
  if (e === 'angry') brow('M-34,-18 L-12,-10', 'M12,-10 L34,-18');
  else if (e === 'sad' || e === 'worry' || e === 'scared') brow('M-32,-10 L-12,-18', 'M12,-18 L32,-10');
  else if (e === 'shock') brow('M-34,-24 Q-22,-32 -10,-24', 'M10,-24 Q22,-32 34,-24');
  else if (e === 'think' || e === 'smirk') brow('M-32,-14 L-12,-16', 'M12,-22 L32,-16');
  else brow('M-32,-14 L-12,-14', 'M12,-14 L32,-14');
  switch (e) {
    case 'happy': case 'wink': sh(ctx, 'M-16,28 Q0,46 16,28Z', OUT, OUT, 3); break;
    case 'talk': ell(ctx, 0, 34, 9, 3 + 7 * st.mouth, OUT, false); break;
    case 'shock': ell(ctx, 0, 38, 9, 12, OUT, false); break;
    case 'scared': line(ctx, 'M-14,36 L-7,30 L0,36 L7,30 L14,36', 4, OUT); break;
    case 'sad': line(ctx, 'M-12,38 Q0,30 12,38', 5, OUT); break;
    case 'angry': line(ctx, 'M-12,36 L12,34', 5, OUT); break;
    case 'smirk': line(ctx, 'M-8,34 L14,28', 5, OUT); break;
    case 'worry': line(ctx, 'M-12,34 Q-4,30 2,34 Q8,38 14,34', 4, OUT); break;
    default: line(ctx, 'M-8,34 L8,34', 5, OUT);
  }
}
function tubeAcc(ctx: Ctx, T: TubeLook) {
  switch (T.acc) {
    case 'peci': sh(ctx, 'M-48,-48 L-44,-84 Q0,-94 44,-84 L48,-48 Q0,-58 -48,-48Z', '#1E1E24', OUT, 5); break;
    case 'bun': circ(ctx, 0, -74, 22, '#22222A', OUT, 4); sh(ctx, 'M-66,-6 Q-70,-70 0,-74 Q70,-70 66,-6 Q46,-44 0,-46 Q-46,-44 -66,-6Z', '#22222A', OUT, 4); break;
    case 'glasses': circ(ctx, -22, 4, 15, null, OUT, 4); circ(ctx, 22, 4, 15, null, OUT, 4); line(ctx, 'M-7,2 L7,2', 4, OUT); break;
    case 'crown': sh(ctx, 'M-42,-56 L-50,-106 L-24,-82 L0,-114 L24,-82 L50,-106 L42,-56 Q0,-66 -42,-56Z', '#F2C230', OUT, 5); break;
    case 'helmet': sh(ctx, 'M-72,-4 Q-76,-82 0,-88 Q76,-82 72,-4 L56,-4 L52,-30 L-52,-30 L-56,-4Z', '#9AA0A8', OUT, 5); break;
    case 'cap': sh(ctx, 'M-66,-20 Q-64,-78 0,-80 Q64,-78 66,-20Z', T.accCol ?? '#3E7FD9', OUT, 5); sh(ctx, 'M20,-26 L96,-20 Q90,-8 26,-12Z', T.accCol ?? '#3E7FD9', OUT, 5); break;
    case 'pony': sh(ctx, 'M-66,-6 Q-70,-70 0,-74 Q70,-70 66,-6 Q46,-44 0,-46 Q-46,-44 -66,-6Z', '#22222A', OUT, 4); sh(ctx, 'M52,-50 Q110,-40 100,30 Q94,60 76,64 Q88,10 50,-20Z', '#22222A', OUT, 4); break;
    case 'tuft': line(ctx, 'M-6,-70 Q-2,-92 12,-98 M6,-70 Q14,-88 28,-90', 5, OUT); break;
    default: break;
  }
}

/** Stickman tabung. (0,0) = pinggul; tinggi ±640 px. */
export function drawStickTube(ctx: Ctx, who: CharacterName, st: CharState, carry?: 'baby' | 'toddler', L?: Look) {
  const T0 = TUBE[who] ?? TUBE.man; const T: TubeLook & { hatL?: Look } = L?.hat ? { ...T0, acc: T0.acc === 'hijab' || T0.acc === 'glasses' || T0.acc === 'tie' ? T0.acc : 'none', hatL: L } : T0;
  if (who === 'baby') { tubeBaby(ctx, T, st); return; }
  if (carry) st = { ...st, pose: 'carry', prevPose: 'carry', poseK: 1 };
  const A = armsOf(st); const hs = who === 'toddler' ? 1.35 : 1; const breathe = Math.sin(st.t * 2.6) * 2;
  const sw = st.walking || st.running ? Math.sin(st.walkPhase) * (st.running ? 40 : 26) : 0;
  const fill = T.pale ? '#F4F6FA' : LIMB;
  ctx.save(); if (T.pale) ctx.globalAlpha *= .9;
  ctx.save(); ctx.globalAlpha *= .2; ell(ctx, 0, 262, 100, 14, OUT, false); ctx.restore();
  // kaki
  for (const [x, s] of [[-8, sw], [8, -sw]] as const) {
    const side = x < 0 ? -1 : 1; const kx = side * 22 + s * .5 + side * A.knee * .5, ky = 125 - A.knee; const fx = side * 34 + s * 1.2, fy = 246;
    tubeSeg(ctx, `M${x},0 Q${kx},${ky} ${fx},${fy}`, 15, fill);
    sh(ctx, `M${fx - 14 * side},${fy - 8} Q${fx + 30 * side},${fy - 14} ${fx + 36 * side},${fy + 6} Q${fx + 30 * side},${fy + 16} ${fx - 14 * side},${fy + 14}Z`, T.shoes, OUT, 5);
  }
  withT(ctx, 0, A.knee * .6, A.lean, 1, () => {
    tubeSeg(ctx, 'M0,6 L0,-226', 17, fill);
    if (T.acc === 'tie') sh(ctx, 'M-8,-210 L8,-210 L12,-140 L0,-126 L-12,-140Z', '#C8323A', OUT, 4);
    const shY = -204 + breathe * .3;
    for (const arm of [A.l, A.r]) {
      const ex = arm.e[0] * .72, ey = arm.e[1] + 6, hx = arm.h[0] * .76, hy = arm.h[1] + 8;
      tubeSeg(ctx, `M0,${shY} Q${lerp(0, ex, .6)},${lerp(shY, ey, .4)} ${ex},${ey} L${hx},${hy}`, 13, fill);
      circ(ctx, hx, hy, 10, fill, OUT, 4);
    }
    withT(ctx, 0, -300 + breathe * .4 - (hs - 1) * 60, A.tilt, hs, () => {
      tubeHead(ctx, T, st);
    });
    if (carry) tubeCarried(ctx, carry, st);
  });
  ctx.restore();
}
/** bayi tabung duduk: (0,262) = lantai */
function tubeBaby(ctx: Ctx, T: TubeLook, st: CharState) {
  const w = Math.sin(st.t * 4) * 14;
  ctx.save(); ctx.globalAlpha *= .2; ell(ctx, 0, 262, 120, 14, OUT, false); ctx.restore();
  for (const sd of [-1, 1]) { tubeSeg(ctx, `M${sd * 10},150 Q${sd * 60},250 ${sd * 120},240`, 15, LIMB); sh(ctx, `M${sd * 110},226 Q${sd * 150},222 ${sd * 152},242 Q${sd * 146},256 ${sd * 110},254Z`, T.shoes, OUT, 5); }
  tubeSeg(ctx, 'M0,150 L0,30', 17, LIMB);
  for (const sd of [-1, 1]) { tubeSeg(ctx, `M0,50 Q${sd * 60},60 ${sd * 110},${10 - (sd > 0 ? w : -w)}`, 13, LIMB); circ(ctx, sd * 112, 8 - (sd > 0 ? w : -w), 10, LIMB, OUT, 4); }
  withT(ctx, 0, -50, Math.sin(st.t * 2) * 4, 1.15, () => { tubeHead(ctx, T, st); line(ctx, 'M-4,-70 Q-10,-96 10,-100 Q24,-94 14,-82', 5, OUT); });
}
/** bayi (bedong) / balita digendong di depan dada */
function tubeCarried(ctx: Ctx, kind: 'baby' | 'toddler', st: CharState) {
  const t = st.t; const kid: CharState = { ...st, expr: kind === 'baby' && Math.sin(t * .7) > .4 ? 'sleepy' : 'happy', blink: (t % 3.1) > 2.95, look: [0, 0] };
  if (kind === 'baby') withT(ctx, 10, -112 + Math.sin(t * 2.5) * 3, -10, 1, () => {
    sh(ctx, 'M-90,-14 Q-104,36 -50,52 L70,48 Q110,40 108,0 Q104,-40 64,-46 L-50,-44 Q-90,-40 -90,-14Z', '#FFFFFF', OUT, 5);
    withT(ctx, 74, -12, -8, .55, () => { circ(ctx, 0, 0, 70, '#FFFFFF', OUT, 6); tubeFace(ctx, kid, true); sh(ctx, 'M-66,-10 Q-64,-74 0,-76 Q64,-74 66,-10 Q30,-40 0,-38 Q-30,-40 -66,-10Z', '#9ECFEA', OUT, 4); });
  });
  else withT(ctx, 96, -100 + Math.sin(t * 2.5) * 3, 0, .55, () => {
    tubeSeg(ctx, 'M0,40 L0,-140', 17, LIMB); tubeSeg(ctx, 'M0,40 Q-60,120 -100,200', 15, LIMB); tubeSeg(ctx, 'M0,40 Q50,120 40,210', 15, LIMB);
    tubeSeg(ctx, 'M0,-120 Q-80,-160 -120,-230', 13, LIMB); circ(ctx, -122, -234, 10, LIMB, OUT, 4);
    withT(ctx, 0, -230, 0, 1.3, () => { circ(ctx, 0, 0, 70, '#FFFFFF', OUT, 6); tubeFace(ctx, kid, true); line(ctx, 'M-4,-70 Q-10,-96 10,-100 Q24,-94 14,-82', 5, OUT); });
  });
}

function tubeHead(ctx: Ctx, T: TubeLook, st: CharState) {
  if (T.acc === 'hijab') sh(ctx, 'M-84,90 Q-92,-80 0,-90 Q92,-80 84,90Z', T.accCol ?? '#2F9E73', OUT, 5);
  circ(ctx, 0, 0, 70, T.pale ? '#F4F6FA' : '#FFFFFF', OUT, 6);
  ctx.save(); ctx.globalAlpha *= .5; sh(ctx, 'M40,-50 Q78,0 40,52 Q60,0 40,-50Z', LIMB2, false); ctx.restore();
  tubeFace(ctx, st, !!T.young); tubeAcc(ctx, T);
  const hl = (T as { hatL?: Look }).hatL; if (hl) drawHat(ctx, hl, .64, (d, c) => c === 'line' ? line(ctx, d, 4 / .64, OUT) : sh(ctx, d, c, OUT, 5 / .64));
}
/** Kepala putih + leher & bahu tabung (untuk medali peta). (0,0) = pusat kepala. */
export function drawTubeBust(ctx: Ctx, who: CharacterName, st: CharState) {
  const T = TUBE[who] ?? TUBE.man; const fill = T.pale ? '#F4F6FA' : LIMB;
  tubeSeg(ctx, 'M0,60 L0,140', 17, fill);
  tubeSeg(ctx, 'M-90,170 Q-60,112 0,108 Q60,112 90,170', 13, fill);
  if (T.acc === 'tie') sh(ctx, 'M-8,112 L8,112 L12,170 L-12,170Z', '#C8323A', OUT, 4);
  withT(ctx, 0, 0, 0, 1, () => tubeHead(ctx, T, st));
}
