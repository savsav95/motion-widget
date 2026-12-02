/**
 * Tokoh Stickman (tokoh lidi) + varian Manusia Purba.
 * Kepala bulat besar, badan & anggota tubuh garis hitam tebal, wajah ekspresif.
 * Pose & ekspresi sama dengan tokoh lain (memakai armsOf).
 */
import { Ctx, sh, circ, ell, line, withT, lerp } from './core';
import { Look, CharState, armsOf } from './character';
import { face } from './doodle';

const INK = '#141414';
const LW = 13; // tebal garis tubuh

function stickHair(ctx: Ctx, L: Look, cave: boolean) {
  const h = L.hair ?? 'tousled'; const c = cave ? '#3B2A1A' : INK;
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

/** Gambar stickman. (0,0) = pinggul; tinggi ±640 px. cave = varian manusia purba. */
export function drawStickPerson(ctx: Ctx, L: Look, st: CharState, cave = false) {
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
    // kepala
    withT(ctx, 0, -296 + breathe * .4, A.tilt, .92, () => {
      if (ghost) stickHair(ctx, L, cave);
      circ(ctx, 0, 0, 74, ghost ? '#F4F4F8' : '#FFFFFF', true, 10);
      if (!ghost) stickHair(ctx, L, cave);
      if (cave && L.hair !== 'bun' && L.hair !== 'long' && L.hair !== 'ponytail' && L.hair !== 'hijab') sh(ctx, 'M-60,34 Q-56,100 0,108 Q56,100 60,34 Q30,58 0,58 Q-30,58 -60,34Z', '#3B2A1A', true, 5);
      face(ctx, st, { ...L, beard: cave ? false : L.beard, glasses: L.glasses });
      if (L.crown) sh(ctx, 'M-46,-66 L-56,-124 L-28,-96 L0,-132 L28,-96 L56,-124 L46,-66 Q0,-78 -46,-66Z', '#FFD15C', true, 6);
      if (cave) { sh(ctx, 'M-30,-80 Q0,-100 30,-80 L20,-64 L-20,-64Z', '#E8E0D0', true, 5); } // tulang di rambut
    });
  });
}
