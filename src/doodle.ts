/**
 * Tokoh doodle untuk gaya Whiteboard: kepala bulat, badan garis, rambut coretan,
 * warna hanya sentuhan arsiran tipis. Pose & ekspresi sama dengan tokoh kartun (tinggal ganti gambar).
 */
import { Ctx, sh, circ, ell, line, withT, lerp } from './core';
import { Look, CharState, armsOf } from './character';

const INK = '#26221F';

function hair(ctx: Ctx, L: Look) {
  const c = L.hairColor ?? '#6A5ACD'; const h = L.hair ?? 'tousled';
  switch (h) {
    case 'tousled': sh(ctx, 'M-78,-20 Q-92,-70 -60,-92 Q-40,-118 -10,-104 Q10,-126 40,-108 Q74,-112 80,-80 Q96,-60 82,-28 Q60,-62 30,-60 Q0,-48 -30,-62 Q-56,-48 -78,-20Z', c); line(ctx, 'M30,-108 Q36,-140 58,-134', 6); break;
    case 'short': sh(ctx, 'M-80,-18 Q-90,-96 0,-104 Q90,-96 80,-18 Q60,-64 0,-66 Q-60,-64 -80,-18Z', c); break;
    case 'bun': circ(ctx, 0, -112, 36, c); sh(ctx, 'M-82,6 Q-94,-96 0,-102 Q94,-96 82,6 Q66,-60 0,-62 Q-66,-60 -82,6Z', c); break;
    case 'long': case 'ponytail': sh(ctx, 'M-84,70 Q-100,-96 0,-104 Q100,-96 84,70 Q76,-50 0,-60 Q-76,-50 -84,70Z', c); if (h === 'ponytail') sh(ctx, 'M74,-40 Q140,-20 120,90 Q100,40 80,10Z', c); break;
    case 'elder': sh(ctx, 'M-82,10 Q-96,-40 -70,-60 Q-60,-30 -68,10Z', c); sh(ctx, 'M82,10 Q96,-40 70,-60 Q60,-30 68,10Z', c); line(ctx, 'M-30,-80 Q0,-92 30,-80', 4); break;
    case 'cap': sh(ctx, 'M-82,-20 Q-80,-104 0,-106 Q80,-104 82,-20Z', c); sh(ctx, 'M30,-28 L130,-20 Q120,-6 36,-12Z', c); break;
    case 'hijab': sh(ctx, 'M-96,120 Q-110,-100 0,-112 Q110,-100 96,120 Q80,40 70,20 Q90,-70 0,-76 Q-90,-70 -70,20 Q-80,40 -96,120Z', c); break;
    case 'ghost': sh(ctx, 'M-96,220 Q-120,-100 0,-110 Q120,-100 96,220 Q70,60 40,-30 Q20,-50 0,-40 Q-20,40 -30,120 Q-50,0 -70,-20 Q-86,80 -96,220Z', '#2A2622'); break;
    default: break;
  }
}

export function face(ctx: Ctx, st: CharState, L: Look) {
  const [lx, ly] = st.look; const ex = lx * 8, ey = ly * 6; const e = st.expr;
  const ghost = L.hair === 'ghost';
  if (st.blink && e !== 'shock' && e !== 'scared') { line(ctx, `M${-34},4 L${-14},4`, 5); line(ctx, `M14,4 L34,4`, 5); }
  else if (e === 'shock' || e === 'scared') { circ(ctx, -24 + ex * .3, 2, 14, '#FFFFFF', true, 4); circ(ctx, 24 + ex * .3, 2, 14, '#FFFFFF', true, 4); circ(ctx, -24 + ex, 4 + ey, 5, INK, false); circ(ctx, 24 + ex, 4 + ey, 5, INK, false); }
  else if (e === 'happy') { line(ctx, 'M-36,6 Q-24,-8 -12,6', 5); line(ctx, 'M12,6 Q24,-8 36,6', 5); }
  else if (e === 'wink') { circ(ctx, -24 + ex, 2 + ey, 7, INK, false); line(ctx, 'M12,6 Q24,-8 36,6', 5); }
  else if (e === 'sleepy') { line(ctx, 'M-36,4 L-12,4 M12,4 L36,4', 5); }
  else if (!ghost || true) { circ(ctx, -24 + ex, 2 + ey, 7, INK, false); circ(ctx, 24 + ex, 2 + ey, 7, INK, false); }
  if (e === 'angry') line(ctx, 'M-40,-22 L-12,-12 M12,-12 L40,-22', 5);
  if (e === 'sad' || e === 'worry' || e === 'scared') line(ctx, 'M-40,-12 L-14,-22 M14,-22 L40,-12', 5);
  if (e === 'shock') line(ctx, 'M-40,-26 Q-24,-34 -10,-26 M10,-26 Q24,-34 40,-26', 5);
  switch (e) {
    case 'happy': case 'wink': sh(ctx, 'M-20,30 Q0,58 20,30 Z', '#FFFFFF', true, 5); break;
    case 'talk': ell(ctx, 0, 40, 12, 4 + 10 * st.mouth, '#FFFFFF', true, 0, 5); break;
    case 'shock': ell(ctx, 0, 44, 11, 15, '#FFFFFF', true, 0, 5); break;
    case 'scared': line(ctx, 'M-18,44 L-10,36 L-2,44 L6,36 L14,44', 5); break;
    case 'sad': line(ctx, 'M-16,46 Q0,34 16,46', 5); break;
    case 'angry': line(ctx, 'M-16,42 L16,42', 6); break;
    case 'worry': line(ctx, 'M-16,42 Q-6,36 2,42 Q10,48 18,42', 5); break;
    case 'smirk': line(ctx, 'M-14,40 Q6,46 22,32', 5); break;
    case 'think': line(ctx, 'M-10,42 L14,38', 5); break;
    case 'sleepy': ell(ctx, 0, 42, 6, 8, '#FFFFFF', true, 0, 4); break;
    default: line(ctx, 'M-16,36 Q0,48 16,36', 5);
  }
  if (L.glasses) { circ(ctx, -24, 2, 18, null, true, 4); circ(ctx, 24, 2, 18, null, true, 4); line(ctx, 'M-6,0 L6,0', 4); }
  if (L.beard) sh(ctx, 'M-64,30 Q-50,100 0,104 Q50,100 64,30 Q40,56 0,56 Q-40,56 -64,30Z', L.hairColor ?? INK);
}

function body(ctx: Ctx, L: Look) {
  const top = L.top ?? '#7EA8F3'; const o = L.outfit ?? 'sweater';
  if (o === 'dress' || o === 'ghost-dress' || o === 'robe' || o === 'traditional') {
    const d = o === 'ghost-dress' ? 'M-70,-40 Q-110,130 -120,240 Q-60,226 0,240 Q60,226 120,240 Q110,130 70,-40Z' : 'M-74,-40 Q-100,100 -110,200 L110,200 Q100,100 74,-40Z';
    sh(ctx, d, o === 'traditional' ? (L.bottom ?? '#A87B52') : (o === 'ghost-dress' ? '#FFFFFF' : top));
  }
  sh(ctx, 'M-62,-196 Q-82,-190 -84,-160 L-80,0 Q-78,14 -60,14 L60,14 Q78,14 80,0 L84,-160 Q82,-190 62,-196 Q0,-206 -62,-196Z', o === 'labcoat' || o === 'ghost-dress' ? '#FFFFFF' : top);
  if (o === 'suit') { line(ctx, 'M-30,-196 L0,-140 L30,-196', 5); sh(ctx, 'M-8,-150 L8,-150 L12,-70 L0,-58 L-12,-70Z', '#E8696B'); }
  if (o === 'shirt' || o === 'traditional') { line(ctx, 'M-30,-196 L0,-160 L30,-196', 5); for (let i = 0; i < 3; i++) circ(ctx, 0, -130 + i * 40, 4, INK, false); }
  if (o === 'labcoat') { line(ctx, 'M-30,-196 L-6,-120 L-6,14 M30,-196 L6,-120 L6,14', 5); sh(ctx, 'M26,-90 L66,-90 L66,-50 L26,-50Z', '#FFFFFF', true, 4); }
  if (o === 'armor') { line(ctx, 'M-80,-130 Q0,-150 80,-130 M-80,-80 Q0,-100 80,-80', 5); circ(ctx, 0, -110, 14, '#FFD15C'); }
  if (o === 'robe') { sh(ctx, 'M-80,-196 Q0,-170 80,-196 Q90,-176 80,-160 Q0,-140 -80,-160 Q-90,-176 -80,-196Z', '#FFFFFF'); line(ctx, 'M0,-150 L0,200', 8, '#E8AE2E'); }
  if (o === 'sweater') line(ctx, 'M-40,-196 Q0,-178 40,-196', 5);
  if (L.stethoscope) { line(ctx, 'M-30,-196 Q-50,-120 -16,-86 Q6,-74 16,-100 M30,-196 Q40,-140 16,-100', 5); circ(ctx, -16, -80, 10, '#C9D0E6', true, 4); }
}

/** Gambar tokoh doodle. (0,0) = pinggul, sama seperti tokoh kartun. */
export function drawDoodlePerson(ctx: Ctx, L: Look, st: CharState) {
  const A = armsOf(st); const breathe = Math.sin(st.t * 2.4) * 2;
  const pants = L.bottom ?? '#4A4F8C';
  const sw = st.walking || st.running ? Math.sin(st.walkPhase) * (st.running ? 30 : 18) : 0;
  const skirt = L.outfit === 'dress' || L.outfit === 'ghost-dress' || L.outfit === 'robe';
  // kaki: garis + sepatu
  if (L.outfit !== 'ghost-dress') for (const [x, s] of [[-28, sw], [28, -sw]] as const) {
    const kx = x + s * .6 + (x < 0 ? -1 : 1) * A.knee * .3, ky = 120 - A.knee; const fx = x + s * 1.2, fy = 236;
    line(ctx, `M${x},10 Q${kx},${ky} ${fx},${fy}`, 9, skirt ? INK : pants);
    line(ctx, `M${x},10 Q${kx},${ky} ${fx},${fy}`, 4.5);
    ell(ctx, fx + (x < 0 ? -10 : 10), fy + 6, 26, 12, '#FFFFFF', true, 0, 5);
  }
  withT(ctx, 0, A.knee * .6, A.lean, 1, () => {
    if (L.hair === 'ghost' || L.hair === 'long') withT(ctx, 0, -320 + breathe * .4, A.tilt, 1, () => hair(ctx, L));
    body(ctx, L);
    // lengan: garis tipis + tangan bulat
    for (const [arm, sx] of [[A.l, -76], [A.r, 76]] as const) {
      const sy = -170 + breathe * .3;
      line(ctx, `M${sx},${sy} Q${lerp(sx, arm.e[0], .5)},${lerp(sy, arm.e[1], .5)} ${arm.e[0]},${arm.e[1]} L${arm.h[0]},${arm.h[1]}`, 7);
      circ(ctx, arm.h[0], arm.h[1], 17, '#FFFFFF', true, 5);
    }
    withT(ctx, 0, -320 + breathe * .4, A.tilt, 1, () => {
      line(ctx, 'M0,76 L0,118', 6);
      circ(ctx, 0, 0, 80, L.skin === 'pale' ? '#F4F4F8' : '#FFFFFF');
      if (L.hair !== 'ghost' && L.hair !== 'long') hair(ctx, L); else sh(ctx, 'M-80,-10 Q-86,-96 0,-100 Q86,-96 80,-10 Q50,-60 0,-62 Q-50,-60 -80,-10Z', L.hair === 'ghost' ? '#2A2622' : (L.hairColor ?? '#6A5ACD'));
      face(ctx, st, L);
      if (L.crown) sh(ctx, 'M-50,-88 L-60,-150 L-30,-118 L0,-160 L30,-118 L60,-150 L50,-88 Q0,-100 -50,-88Z', '#FFD15C');
      if (L.headset) { line(ctx, 'M-86,0 Q-90,-110 0,-112 Q90,-110 86,0', 6); sh(ctx, 'M-100,-16 L-78,-16 L-78,26 L-100,26Z', '#FFFFFF'); sh(ctx, 'M78,-16 L100,-16 L100,26 L78,26Z', '#FFFFFF'); }
    });
  });
}
