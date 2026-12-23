/**
 * Paper Cut: tokoh boneka kertas bersendi (paper puppet).
 * Setiap bagian tubuh adalah potongan kertas terpisah (kepala bulat besar, badan trapesium,
 * lengan & kaki berupa pita kertas) yang disambung paku keling kuningan di bahu, siku, pinggul, lutut.
 * Mode 'paper' di core.ts otomatis memberi tepi guntingan tak rata + bayangan kertas.
 * Titik (0,0) = pinggul; telapak kaki di y≈262 (sama dengan tokoh flat agar slot tetap pas).
 */
import { Ctx, C, sh, circ, ell, rect, withT, rawDraw, lerp } from './core';
import { Look, CharState, armsOf, drawHat } from './character';

const INK = '#3A2E2A';
const SKINP: Record<string, [string, string]> = { light: ['#F6CFAE', '#EDB792'], tan: ['#E2AA7E', '#CF9064'], dark: ['#A8704B', '#8E5A39'], pale: ['#EEF0F5', '#D6DAE4'] };

/** paku keling kuningan */
function pin(ctx: Ctx, x: number, y: number, r = 10) {
  rawDraw(() => { circ(ctx, x, y, r, '#C9A24A', '#7A5C22', 2.5); circ(ctx, x - r * .3, y - r * .3, r * .32, '#F6E3A4', false); line2(ctx, x - r * .45, y + r * .1, x + r * .45, y + r * .1); });
}
function line2(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) { ctx.save(); ctx.strokeStyle = 'rgba(90,64,20,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore(); }

/** pita kertas dari (x1,y1) ke (x2,y2) */
function strip(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, w: number, col: string, taper = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  withT(ctx, x1, y1, ang, 1, () => {
    const h = w / 2, h2 = h * taper;
    sh(ctx, `M${-h},${-h} L${len},${-h2} Q${len + h2},${-h2} ${len + h2},0 Q${len + h2},${h2} ${len},${h2} L${-h},${h} Q${-h - h},${h} ${-h - h},0 Q${-h - h},${-h} ${-h},${-h}Z`, col, false);
  });
}

function face(ctx: Ctx, st: CharState, young = false) {
  const [lx, ly] = st.look; const gx = lx * 7, gy = ly * 5; const e = st.expr;
  // pipi bulat merah muda
  ctx.save(); ctx.globalAlpha *= .75; circ(ctx, -58, 34, 17, '#F2949A', false); circ(ctx, 58, 34, 17, '#F2949A', false); ctx.restore();
  const big = e === 'shock' || e === 'scared';
  for (const x of [-34, 34]) {
    if (st.blink && !big) { rect(ctx, x - 11, 4, 22, 5, 2, INK, false); continue; }
    if (e === 'happy' || (e === 'wink' && x > 0)) { sh(ctx, `M${x - 13},10 Q${x},-8 ${x + 13},10 L${x + 9},12 Q${x},0 ${x - 9},12Z`, INK, false); continue; }
    if (e === 'sleepy') { rect(ctx, x - 12, 6, 24, 6, 3, INK, false); continue; }
    if (big) { circ(ctx, x, 4, 17, '#FFFFFF', false); circ(ctx, x + gx * .6, 5 + gy * .6, 7, INK, false); continue; }
    if (young) { ell(ctx, x + gx, 6 + gy, 13, 15, INK, false); circ(ctx, x + gx + 4, gy, 5, '#FFFFFF', false); circ(ctx, x + gx - 4, 12 + gy, 2.4, '#FFFFFF', false); continue; }
    circ(ctx, x + gx, 6 + gy, 10, INK, false); circ(ctx, x + gx + 3, 2 + gy, 3, '#FFFFFF', false);
  }
  const brow = (l: string, r: string) => { sh(ctx, l, INK, false); sh(ctx, r, INK, false); };
  if (e === 'angry') brow('M-50,-26 L-18,-14 L-20,-8 L-52,-20Z', 'M50,-26 L18,-14 L20,-8 L52,-20Z');
  else if (e === 'sad' || e === 'worry' || e === 'scared') brow('M-50,-12 L-20,-26 L-18,-20 L-48,-6Z', 'M50,-12 L20,-26 L18,-20 L48,-6Z');
  else if (e === 'shock') brow('M-50,-32 Q-34,-46 -18,-32 L-20,-27 Q-34,-38 -48,-27Z', 'M50,-32 Q34,-46 18,-32 L20,-27 Q34,-38 48,-27Z');
  else if (e === 'think' || e === 'smirk') sh(ctx, 'M18,-30 L50,-22 L48,-16 L16,-24Z', INK, false);
  switch (e) {
    case 'happy': case 'wink': sh(ctx, 'M-20,36 Q0,62 20,36Z', '#B23A48', false); break;
    case 'talk': ell(ctx, 0, 44, 11, 4 + 9 * st.mouth, '#B23A48', false); break;
    case 'shock': ell(ctx, 0, 48, 11, 14, '#B23A48', false); break;
    case 'scared': sh(ctx, 'M-16,46 L-8,38 L0,46 L8,38 L16,46 L16,50 L-16,50Z', INK, false); break;
    case 'sad': sh(ctx, 'M-16,52 Q0,36 16,52 L12,54 Q0,44 -12,54Z', INK, false); break;
    case 'angry': rect(ctx, -14, 44, 28, 6, 3, INK, false); break;
    case 'smirk': sh(ctx, 'M-8,46 L16,38 L17,43 L-7,51Z', INK, false); break;
    case 'worry': sh(ctx, 'M-16,46 Q-6,40 2,46 Q10,52 16,44 L17,48 Q10,58 2,50 Q-6,44 -15,50Z', INK, false); break;
    default: sh(ctx, 'M-12,42 Q0,52 12,42 L12,46 Q0,56 -12,46Z', INK, false);
  }
}

function backHair(ctx: Ctx, L: Look) {
  const c = L.hairColor ?? '#3B2E4A';
  switch (L.hair) {
    case 'long': sh(ctx, 'M-112,-10 Q-118,-118 0,-120 Q118,-118 112,-10 L122,150 L70,130 L40,155 L0,135 L-40,155 L-70,130 L-122,150Z', c, false); break;
    case 'ghost': sh(ctx, 'M-114,-10 Q-120,-122 0,-124 Q120,-122 114,-10 L128,230 L80,205 L40,240 L0,210 L-40,240 L-80,205 L-128,230Z', c, false); break;
    case 'hijab': sh(ctx, 'M-128,190 Q-150,-140 0,-140 Q150,-140 128,190 Q60,160 0,170 Q-60,160 -128,190Z', c, false); break;
    case 'wavy': sh(ctx, 'M-112,-10 Q-120,-118 0,-120 Q120,-118 112,-10 Q130,80 104,140 Q120,60 70,40 L-70,40 Q-120,60 -104,140 Q-130,80 -112,-10Z', c, false); break;
    case 'ponytail': sh(ctx, 'M80,-60 Q170,-40 150,80 Q140,140 110,150 Q130,60 70,-10Z', c, false); break;
    default: break;
  }
}
function frontHair(ctx: Ctx, L: Look) {
  const c = L.hairColor ?? '#3B2E4A';
  switch (L.hair) {
    case 'tousled': sh(ctx, 'M-104,-6 Q-118,-92 -54,-112 Q-20,-140 20,-120 Q70,-136 98,-96 Q118,-60 104,-6 L84,-46 L62,-22 L44,-56 L18,-30 L-4,-62 L-30,-30 L-50,-60 L-74,-24Z', c, false); break;
    case 'short': case 'ponytail': sh(ctx, 'M-104,-4 Q-108,-112 0,-116 Q108,-112 104,-4 Q92,-60 30,-62 L10,-44 L-6,-62 Q-92,-62 -104,-4Z', c, false); break;
    case 'bun': circ(ctx, 0, -122, 40, c, false); sh(ctx, 'M-104,-4 Q-108,-112 0,-116 Q108,-112 104,-4 Q86,-74 0,-70 Q-86,-74 -104,-4Z', c, false); break;
    case 'long': case 'ghost': sh(ctx, 'M-106,10 Q-110,-112 0,-118 Q110,-112 106,10 Q90,-50 40,-66 Q0,-40 -40,-66 Q-90,-50 -106,10Z', c, false); break;
    case 'quiff': sh(ctx, 'M-104,-4 Q-110,-104 -20,-118 Q30,-170 110,-130 Q90,-118 96,-96 Q112,-60 104,-4 Q90,-56 40,-64 Q-20,-58 -40,-70 Q-90,-60 -104,-4Z', c, false); break;
    case 'wavy': case 'bob': sh(ctx, 'M-108,40 Q-124,-110 0,-118 Q124,-110 108,40 Q96,-10 80,-40 Q40,-70 0,-60 Q-30,-80 -70,-50 Q-96,-20 -108,40Z', c, false); break;
    case 'tuft': sh(ctx, 'M-10,-106 Q-20,-150 14,-160 Q40,-150 26,-128 Q14,-114 6,-130 Q4,-118 -10,-106Z', c, false); break;
    case 'elder': for (const s of [-1, 1]) withT(ctx, s * 96, -20, 0, 1, () => { circ(ctx, 0, 0, 26, c, false); circ(ctx, s * 6, -26, 20, c, false); circ(ctx, s * 2, 24, 20, c, false); }); break;
    case 'cap': sh(ctx, 'M-104,-20 Q-104,-118 0,-120 Q104,-118 104,-20Z', c, false); sh(ctx, 'M20,-30 L150,-24 Q146,-6 30,-10Z', c, false); circ(ctx, 0, -118, 10, C.white, false); break;
    case 'hijab': sh(ctx, 'M-104,-20 Q-100,-120 0,-122 Q100,-120 104,-20 Q60,-78 0,-80 Q-60,-78 -104,-20Z', c, false);
      sh(ctx, 'M-100,40 Q-120,140 -40,170 L40,170 Q120,140 100,40 Q90,110 0,118 Q-90,110 -100,40Z', c, false); break;
    default: break;
  }
}

function torso(ctx: Ctx, L: Look) {
  const top = L.top ?? C.blue, bot = L.bottom ?? C.night; const o = L.outfit ?? 'sweater';
  if (o === 'dress' || o === 'robe' || o === 'ghost-dress' || o === 'traditional') {
    const hem = o === 'ghost-dress' ? 'L150,200 L110,180 L75,215 L40,185 L0,220 L-40,185 L-75,215 L-110,180 L-150,200' : o === 'traditional' ? 'L120,90 L-120,90' : 'L150,180 L-150,180';
    sh(ctx, `M-74,-206 Q0,-224 74,-206 ${hem}Z`, top, false);
    if (o === 'traditional') { rect(ctx, -118, 40, 236, 40, 6, bot, false); for (let i = -96; i <= 96; i += 32) sh(ctx, `M${i},44 L${i + 12},60 L${i},76 L${i - 12},60Z`, '#FFE08A', false); }
    if (o === 'robe') { rect(ctx, -132, 120, 264, 30, 6, bot, false); rect(ctx, -12, -200, 24, 300, 6, '#F2C230', false); }
    return;
  }
  sh(ctx, 'M-80,-208 Q0,-222 80,-208 L98,24 Q0,34 -98,24Z', o === 'labcoat' ? '#FFFFFF' : o === 'armor' ? '#C4CBDB' : top, false);
  if (o === 'labcoat') { sh(ctx, 'M-36,-210 L0,-120 L36,-210Z', top, false); rect(ctx, 34, -150, 40, 46, 6, '#E9EEF6', false); sh(ctx, 'M50,-140 L58,-140 L58,-130 L68,-130 L68,-122 L58,-122 L58,-112 L50,-112 L50,-122 L40,-122 L40,-130 L50,-130Z', '#E0464E', false); }
  else if (o === 'suit') { sh(ctx, 'M-34,-210 L0,-150 L34,-210Z', '#FFFFFF', false); sh(ctx, 'M-9,-176 L9,-176 L14,-90 L0,-74 L-14,-90Z', '#C8323A', false); }
  else if (o === 'armor') { for (const y of [-150, -96, -42]) rect(ctx, -86, y, 172, 14, 6, '#9AA3B8', false); }
  else if (o === 'shirt') { sh(ctx, 'M-40,-212 L0,-176 L-20,-150Z', '#FFFFFF', false); sh(ctx, 'M40,-212 L0,-176 L20,-150Z', '#FFFFFF', false); for (const y of [-130, -80, -30]) circ(ctx, 0, y, 7, bot, false); }
  else { rect(ctx, -90, -20, 180, 30, 8, bot, false); for (let i = -70; i <= 70; i += 35) circ(ctx, i, -150, 7, '#FFFFFF', false); }
}

function leg(ctx: Ctx, L: Look, x: number, swing: number, side: number, knee: number, long: boolean) {
  const pants = L.bottom ?? C.night, shoe = L.shoes ?? '#5A4038';
  const kx = x + swing * .6 + side * knee * .3, ky = 128 - Math.abs(swing) * .2 - knee;
  const fx = x + swing * 1.2, fy = 238 - Math.max(0, -swing) * .4;
  if (!long) { strip(ctx, x, 6, kx, ky, 50, pants); }
  strip(ctx, kx, ky, fx, fy, 44, long ? pants : pants, .9);
  withT(ctx, fx, fy + 6, 0, 1, () => sh(ctx, 'M-30,8 Q-32,-20 4,-22 Q40,-20 52,4 Q54,18 30,18 L-24,18 Q-32,16 -30,8Z', shoe, false), side < 0 ? -1 : 1);
  if (!long) pin(ctx, kx, ky, 8);
}

/** Boneka kertas bersendi. */
export function drawPaperPuppet(ctx: Ctx, L: Look, st: CharState) {
  const [skin] = SKINP[L.skin ?? 'light'] ?? SKINP.light;
  if (L.baby) { paperBaby(ctx, L, st, skin); return; }
  if (L.carry) st = { ...st, pose: 'carry', prevPose: 'carry', poseK: 1 };
  const A = armsOf(st); const hs = L.head ?? 1; const breathe = Math.sin(st.t * 2.4) * 2.5;
  const sw = st.walking || st.running ? Math.sin(st.walkPhase) * (st.running ? 32 : 20) : 0;
  const o = L.outfit ?? 'sweater'; const long = o === 'dress' || o === 'robe' || o === 'ghost-dress';
  ctx.save(); ctx.globalAlpha *= .2; ell(ctx, 0, 262, 140, 18, INK, false); ctx.restore();
  if (o !== 'ghost-dress') { leg(ctx, L, -36, sw, -1, A.knee, long); leg(ctx, L, 36, -sw, 1, A.knee, long); }
  withT(ctx, 0, A.knee * .6, A.lean, 1, () => {
    const headY = -332 + breathe * .4;
    withT(ctx, 0, headY, A.tilt, 1, () => backHair(ctx, L));
    torso(ctx, L);
    // leher + kepala bulat besar
    rect(ctx, -22, -240, 44, 50, 10, skin, false);
    withT(ctx, 0, headY - (hs - 1) * 100, A.tilt, hs, () => {
      circ(ctx, 0, 0, 108, skin, false);
      circ(ctx, -106, 12, 20, skin, false); circ(ctx, 106, 12, 20, skin, false); // telinga
      frontHair(ctx, L); face(ctx, st, !!L.young);
      if (L.glasses) { ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-34, 6, 22, 0, Math.PI * 2); ctx.moveTo(56, 6); ctx.arc(34, 6, 22, 0, Math.PI * 2); ctx.moveTo(-12, 4); ctx.lineTo(12, 4); ctx.stroke(); ctx.restore(); }
      if (L.beard) sh(ctx, 'M-80,40 Q-70,120 0,128 Q70,120 80,40 Q50,80 0,70 Q-50,80 -80,40Z', L.hairColor ?? '#3B2E4A', false);
      if (L.crown) sh(ctx, 'M-66,-96 L-76,-176 L-38,-132 L0,-190 L38,-132 L76,-176 L66,-96 Q0,-110 -66,-96Z', '#F2C230', false);
      drawHat(ctx, L, 1, (d, c) => c === 'line' ? undefined : sh(ctx, d, c, false));
      if (L.outfit === 'armor') { sh(ctx, 'M-112,-6 Q-114,-128 0,-132 Q114,-128 112,-6 L88,-6 L84,-48 L-84,-48 L-88,-6Z', '#A9B1C4', false); rect(ctx, -6, -150, 12, 40, 4, '#E0464E', false); }
      if (L.headset) { ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 118, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.restore(); }
    });
    pin(ctx, 0, -206, 8); // sendi leher
    // lengan: pita atas & bawah, tangan bulat, paku di bahu & siku
    const armSwing = sw * 1.2;
    const sleeve = o === 'labcoat' ? '#FFFFFF' : o === 'armor' ? '#C4CBDB' : (L.top ?? C.blue);
    for (const [arm, sx, s] of [[A.l, -82, armSwing], [A.r, 82, -armSwing]] as const) {
      const sy = -186 + breathe * .3; const ex = arm.e[0] + s * .4, ey = arm.e[1], hx = arm.h[0] + s, hy = arm.h[1] - Math.abs(s) * .2;
      strip(ctx, sx, sy, ex, ey, 46, sleeve);
      const wx = lerp(ex, hx, .8), wy = lerp(ey, hy, .8);
      strip(ctx, ex, ey, wx, wy, 40, sleeve, .9);
      circ(ctx, hx, hy, 27, skin, false);
      pin(ctx, sx, sy); pin(ctx, ex, ey, 9);
    }
    if (o !== 'ghost-dress') { pin(ctx, -36, 6); pin(ctx, 36, 6); }
    if (L.carry) carried(ctx, L.carry, st);
  });
}

/** bayi kertas duduk (tokoh 'baby'): (0,262) = lantai */
function paperBaby(ctx: Ctx, L: Look, st: CharState, skin: string) {
  const top = L.top ?? '#BFE3F5', t = st.t, w = Math.sin(t * 4) * 14;
  ctx.save(); ctx.globalAlpha *= .2; ell(ctx, 0, 262, 160, 20, INK, false); ctx.restore();
  for (const sd of [-1, 1]) { strip(ctx, sd * 50, 200, sd * 150, 240, 64, top); circ(ctx, sd * 165, 236, 30, skin, false); pin(ctx, sd * 50, 200, 8); }
  sh(ctx, 'M-110,250 Q-130,120 -84,50 Q0,20 84,50 Q130,120 110,250 Q0,268 -110,250Z', top, false);
  for (const sd of [-1, 1]) { strip(ctx, sd * 80, 80, sd * 150, 60 - (sd > 0 ? w : -w), 46, top); circ(ctx, sd * 156, 52 - (sd > 0 ? w : -w), 25, skin, false); pin(ctx, sd * 80, 80, 8); }
  withT(ctx, 0, -60, Math.sin(t * 2) * 4, .9, () => { circ(ctx, 0, 0, 108, skin, false); frontHair(ctx, { ...L, hair: 'tuft' }); face(ctx, st, true); });
  pin(ctx, 0, 40, 8);
}
/** bayi (bedong) / balita digendong di depan dada */
export function carried(ctx: Ctx, kind: 'baby' | 'toddler', st: CharState) {
  const t = st.t; const kid: CharState = { ...st, expr: kind === 'baby' && Math.sin(t * .7) > .4 ? 'sleepy' : 'happy', blink: (t % 3.1) > 2.95, look: [0, 0] };
  if (kind === 'baby') withT(ctx, 0, -120 + Math.sin(t * 2.5) * 3, -10, 1, () => {
    sh(ctx, 'M-110,-20 Q-130,40 -60,64 L90,60 Q140,50 136,0 Q130,-50 80,-58 L-60,-56 Q-110,-50 -110,-20Z', '#FFF1D6', false);
    withT(ctx, 96, -14, -8, .56, () => { circ(ctx, 0, 0, 108, SKINP.light[0], false); sh(ctx, 'M-112,-4 Q-110,-120 0,-122 Q110,-120 112,-4 Q60,-50 0,-48 Q-60,-50 -112,-4Z', '#BFE3F5', false); face(ctx, kid, true); });
  });
  else withT(ctx, 120, -110 + Math.sin(t * 2.5) * 3, 0, .5, () => {
    strip(ctx, -50, 140, -150, 300, 60, '#FFD97A'); strip(ctx, 50, 140, 70, 310, 60, '#FFD97A');
    sh(ctx, 'M-100,160 Q-110,-40 -80,-110 Q0,-140 80,-110 Q110,-40 100,160 Q0,190 -100,160Z', '#FFD97A', false);
    strip(ctx, -70, -70, -200, -200, 56, '#FFD97A'); circ(ctx, -205, -210, 32, SKINP.tan[0], false);
    withT(ctx, 0, -250, 0, 1.3, () => { circ(ctx, 0, 0, 108, SKINP.tan[0], false); frontHair(ctx, { hair: 'tuft', hairColor: '#3B2E4A' } as Look); face(ctx, kid, true); });
  });
}
