/** Karakter berpose — gaya ilustrasi flat organik (outline gelap, blok bayangan, sorotan). */
import { Ctx, C, SW, sh, fl, circ, ell, line, withT, tube, lerp, easeBack, seg, clamp } from './core';

export const POSES = ['idle', 'walk', 'run', 'wave', 'point', 'present', 'shock', 'scared', 'think', 'shrug',
  'cheer', 'hold', 'phone', 'sad', 'facepalm', 'pray', 'count', 'type', 'sit', 'jump', 'dance', 'clap', 'lookfar', 'knock'] as const;
export type PoseName = typeof POSES[number];
export const EXPRESSIONS = ['neutral', 'happy', 'talk', 'shock', 'scared', 'think', 'sad', 'angry', 'worry', 'wink', 'smirk', 'sleepy'] as const;
export type ExprName = typeof EXPRESSIONS[number];
export const HAIRS = ['tousled', 'short', 'bun', 'long', 'ponytail', 'elder', 'bald', 'cap', 'hijab', 'ghost'] as const;
export type HairStyle = typeof HAIRS[number];
export const OUTFITS = ['sweater', 'shirt', 'suit', 'labcoat', 'dress', 'robe', 'armor', 'ghost-dress', 'traditional'] as const;
export type OutfitStyle = typeof OUTFITS[number];
export const CHARACTERS = ['man', 'woman', 'elder', 'kid', 'doctor', 'king', 'warrior', 'ghost', 'businessman', 'villager'] as const;
export type CharacterName = typeof CHARACTERS[number];

export interface Look {
  hair?: HairStyle; hairColor?: string; skin?: 'light' | 'tan' | 'dark' | 'pale'; outfit?: OutfitStyle;
  top?: string; bottom?: string; shoes?: string; glasses?: boolean; crown?: boolean; headset?: boolean; stethoscope?: boolean; beard?: boolean; scale?: number;
}
/** Preset tokoh siap pakai */
export const PRESETS: Record<CharacterName, Look> = {
  man: { hair: 'tousled', hairColor: '#C9C3F6', skin: 'light', outfit: 'sweater', top: '#7EA8F3', bottom: '#4A4F8C' },
  woman: { hair: 'bun', hairColor: '#5A3E5E', skin: 'tan', outfit: 'sweater', top: '#F59C8E', bottom: '#4A4F8C' },
  elder: { hair: 'elder', hairColor: '#F2F2F7', skin: 'light', outfit: 'shirt', top: '#F3DFBC', bottom: '#8E8A3E', glasses: true },
  kid: { hair: 'short', hairColor: '#3B2E4A', skin: 'tan', outfit: 'shirt', top: '#FFD97A', bottom: '#5FB0B4', scale: .78 },
  doctor: { hair: 'ponytail', hairColor: '#3B2E4A', skin: 'light', outfit: 'labcoat', top: '#9FD8BA', bottom: '#4A4F8C', stethoscope: true },
  king: { hair: 'short', hairColor: '#3B2E4A', skin: 'tan', outfit: 'robe', top: '#9C86E0', bottom: '#7E68C9', crown: true, beard: true },
  warrior: { hair: 'short', hairColor: '#2B2238', skin: 'tan', outfit: 'armor', top: '#C9D0E6', bottom: '#A87B52' },
  ghost: { hair: 'ghost', hairColor: '#1C1A2E', skin: 'pale', outfit: 'ghost-dress', top: '#F4F4F8', bottom: '#F4F4F8' },
  businessman: { hair: 'short', hairColor: '#2B2238', skin: 'light', outfit: 'suit', top: '#4A4F8C', bottom: '#3C406F' },
  villager: { hair: 'hijab', hairColor: '#9FD8BA', skin: 'tan', outfit: 'traditional', top: '#F7A65B', bottom: '#A87B52' },
};
const SKIN: Record<string, [string, string]> = { light: [C.skin, C.skin2], tan: [C.skinTan, C.skinTan2], dark: [C.skinDark, C.skinDark2], pale: [C.pale, C.pale2] };

type HandType = 'open' | 'fist' | 'point' | 'hold' | 'palm';
interface ArmDef { e: [number, number]; h: [number, number]; type: HandType; }
interface PoseDef { l: ArmDef; r: ArmDef; lean?: number; tilt?: number; knee?: number; }
const A = (ex: number, ey: number, hx: number, hy: number, type: HandType = 'open'): ArmDef => ({ e: [ex, ey], h: [hx, hy], type });
const POSE: Record<PoseName, PoseDef> = {
  idle: { l: A(-118, -80, -116, 10), r: A(118, -80, 116, 10) },
  walk: { l: A(-118, -80, -116, 10), r: A(118, -80, 116, 10) },
  run: { l: A(-150, -110, -110, -30, 'fist'), r: A(140, -60, 175, -150, 'fist'), lean: 6 },
  wave: { l: A(-118, -80, -116, 10), r: A(185, -215, 200, -345, 'palm') },
  point: { l: A(-118, -80, -116, 10), r: A(185, -210, 300, -255, 'point') },
  present: { l: A(-118, -80, -116, 10), r: A(180, -120, 285, -165, 'palm') },
  shock: { l: A(-185, -220, -150, -345, 'palm'), r: A(185, -220, 150, -345, 'palm'), tilt: -3 },
  scared: { l: A(-130, -120, -40, -250, 'fist'), r: A(130, -120, 40, -250, 'fist'), knee: 18, tilt: 4 },
  think: { l: A(-118, -80, -116, 10), r: A(105, -80, 45, -265, 'fist'), tilt: 7 },
  shrug: { l: A(-170, -110, -235, -190, 'palm'), r: A(170, -110, 235, -190, 'palm'), tilt: -5 },
  cheer: { l: A(-180, -270, -210, -405, 'fist'), r: A(180, -270, 210, -405, 'fist') },
  hold: { l: A(-130, -85, -60, -130, 'hold'), r: A(130, -85, 60, -130, 'hold') },
  phone: { l: A(-118, -80, -116, 10), r: A(130, -80, 70, -200, 'hold'), tilt: 6 },
  sad: { l: A(-100, -80, -70, 10), r: A(100, -80, 70, 10), tilt: 9 },
  facepalm: { l: A(-118, -80, -116, 10), r: A(95, -130, 30, -330, 'palm'), tilt: 6 },
  pray: { l: A(-120, -95, -14, -200, 'palm'), r: A(120, -95, 14, -200, 'palm') },
  count: { l: A(-130, -85, -60, -130, 'hold'), r: A(140, -90, 70, -170, 'open'), tilt: 5 },
  type: { l: A(-120, -60, -60, -70, 'fist'), r: A(120, -60, 60, -70, 'fist'), lean: 3 },
  sit: { l: A(-115, -60, -70, 30), r: A(115, -60, 70, 30) },
  jump: { l: A(-180, -270, -210, -405, 'fist'), r: A(180, -270, 210, -405, 'fist'), knee: 10 },
  dance: { l: A(-175, -170, -230, -290, 'palm'), r: A(160, -40, 220, 40, 'palm'), tilt: 6 },
  clap: { l: A(-125, -120, -30, -175, 'palm'), r: A(125, -120, 30, -175, 'palm') },
  lookfar: { l: A(-118, -80, -116, 10), r: A(150, -210, 60, -345, 'palm'), tilt: -4 },
  knock: { l: A(-118, -80, -116, 10), r: A(175, -175, 250, -235, 'fist') },
};
/** gerak berulang untuk pose aktif (ketik, tepuk, joget, ketuk) */
function animArm(pose: PoseName, a: ArmDef, side: number, t: number): ArmDef {
  switch (pose) {
    case 'type': return { ...a, h: [a.h[0] + Math.sin(t * 22 + side) * 10, a.h[1] - Math.max(0, Math.sin(t * 22 + side * 2)) * 18] };
    case 'clap': { const o = (Math.sin(t * 13) + 1) * 22; return { ...a, h: [a.h[0] + side * o, a.h[1]], e: [a.e[0] + side * o * .3, a.e[1]] }; }
    case 'dance': { const w = Math.sin(t * 5 + (side > 0 ? Math.PI : 0)); return { ...a, h: [a.h[0], a.h[1] - w * 150], e: [a.e[0], a.e[1] - w * 60] }; }
    case 'knock': return side > 0 ? { ...a, h: [a.h[0] - Math.max(0, Math.sin(t * 12)) * 40, a.h[1]] } : a;
    case 'lookfar': return side > 0 ? { ...a, h: [a.h[0] + Math.sin(t * 1.5) * 6, a.h[1]] } : a;
    default: return a;
  }
}
function armsNow(st: CharState) {
  const pd = POSE[st.pose] ?? POSE.idle, pp = POSE[st.prevPose] ?? pd; const k = st.poseK;
  let l = mixArm(pp.l, pd.l, k), r = mixArm(pp.r, pd.r, k);
  if (k > .6) { l = animArm(st.pose, l, -1, st.t); r = animArm(st.pose, r, 1, st.t); }
  const tilt = lerp(pp.tilt ?? 0, pd.tilt ?? 0, k) + (st.pose === 'dance' ? Math.sin(st.t * 5) * 8 : 0);
  return { l, r, tilt, lean: lerp(pp.lean ?? 0, pd.lean ?? 0, k), knee: lerp(pp.knee ?? 0, pd.knee ?? 0, k) };
}

export interface CharState {
  pose: PoseName; prevPose: PoseName; poseK: number; expr: ExprName; look: [number, number];
  blink: boolean; mouth: number; walkPhase: number; walking: boolean; running: boolean; t: number;
}

function mixArm(a: ArmDef, b: ArmDef, k: number): ArmDef {
  return { e: [lerp(a.e[0], b.e[0], k), lerp(a.e[1], b.e[1], k)], h: [lerp(a.h[0], b.h[0], k), lerp(a.h[1], b.h[1], k)], type: k < .5 ? a.type : b.type };
}

function drawHand(ctx: Ctx, x: number, y: number, ang: number, type: HandType, skin: string, skin2: string, mirror: boolean) {
  withT(ctx, x, y, ang, 1, () => {
    const s = 1.15;
    ctx.scale(s, s);
    if (type === 'fist' || type === 'hold') {
      sh(ctx, 'M-18,-26 Q18,-34 38,-16 Q46,4 38,22 Q16,34 -16,26 Q-28,0 -18,-26Z', skin);
      fl(ctx, 'M30,-18 Q42,2 34,20 Q24,26 22,20 Q32,2 24,-16Z', skin2);
      line(ctx, 'M10,-18 Q26,-12 30,0 M8,2 Q24,6 28,16', 3.2);
      if (type === 'hold') sh(ctx, 'M-2,-26 Q10,-46 28,-42 Q36,-34 22,-22', skin, true, 4);
    } else if (type === 'point') {
      sh(ctx, 'M-18,-24 Q18,-32 36,-16 L86,-12 Q96,-4 86,4 L40,6 Q44,16 36,24 Q14,32 -16,24 Q-28,0 -18,-24Z', skin);
      line(ctx, 'M8,8 Q24,12 34,20', 3.2);
      sh(ctx, 'M0,-24 Q10,-44 28,-40 Q34,-32 22,-20', skin, true, 4);
    } else { // open / palm: jari terbuka
      sh(ctx, 'M-20,-24 Q8,-32 30,-24 L62,-26 Q72,-20 62,-12 L36,-10 L70,-6 Q80,1 70,8 L38,8 L66,14 Q74,21 64,26 L36,24 L54,32 Q60,39 50,42 L26,36 Q8,40 -16,26 Q-28,0 -20,-24Z', skin);
      fl(ctx, 'M-10,18 Q8,30 26,34 L28,40 Q6,40 -14,26Z', skin2);
      sh(ctx, 'M6,-26 Q14,-50 34,-48 Q42,-40 28,-26', skin, true, 4);
    }
  }, 1, mirror ? -1 : 1);
}

function drawArm(ctx: Ctx, sx: number, sy: number, arm: ArmDef, sleeve: string, skin: string, skin2: string, side: -1 | 1, sleeveLen = 1) {
  const [ex, ey] = arm.e, [hx, hy] = arm.h;
  // lengan atas + bawah sebagai tabung
  const wx = lerp(ex, hx, .82), wy = lerp(ey, hy, .82);
  tube(ctx, `M${sx},${sy} Q${lerp(sx, ex, .5) + side * 6},${lerp(sy, ey, .5)} ${ex},${ey} L${wx},${wy}`, sleeve, 52);
  if (sleeveLen < 1) { tube(ctx, `M${lerp(ex, wx, .2)},${lerp(ey, wy, .2)} L${wx},${wy}`, skin, 38); }
  // manset
  const ang = Math.atan2(hy - ey, hx - ex) * 180 / Math.PI;
  withT(ctx, wx, wy, ang, 1, () => sh(ctx, 'M-10,-28 Q4,-30 10,-26 L10,26 Q4,30 -10,28 Q-16,0 -10,-28Z', sleeve));
  drawHand(ctx, hx, hy, ang, arm.type, skin, skin2, side < 0 && Math.abs(ang) < 90 ? false : side < 0);
}

function drawLegs(ctx: Ctx, L: Look, st: CharState, knee: number) {
  const pants = L.bottom ?? C.night, shoe = L.shoes ?? C.O;
  const sw = st.walking || st.running ? Math.sin(st.walkPhase) * (st.running ? 32 : 20) : 0;
  const leg = (x: number, swing: number, side: number) => {
    const kx = x + swing * .6 + side * knee * .3, ky = 120 - Math.abs(swing) * .2 - knee;
    const fx = x + swing * 1.2, fy = 245 - Math.max(0, -swing) * .4;
    tube(ctx, `M${x},10 Q${kx},${ky} ${fx},${fy - 10}`, pants, 60);
    withT(ctx, fx, fy, 0, 1, () => { sh(ctx, `M${-28 * 1},-14 Q${-30},${14} 0,16 L${40 * side > 0 ? 44 : 34},16 Q${52},${6} ${40},-8 Q20,-22 -28,-14Z`, shoe); }, side < 0 ? -1 : 1);
  };
  if (L.outfit === 'dress' || L.outfit === 'ghost-dress' || L.outfit === 'robe') {
    leg(-30, sw, -1); leg(30, -sw, 1);
  } else { leg(-38, sw, -1); leg(38, -sw, 1); }
}

function drawTorso(ctx: Ctx, L: Look, skin: string) {
  const top = L.top ?? C.blue; const dark = shade(top, -0.14);
  const o = L.outfit ?? 'sweater';
  // badan dasar
  const body = 'M-92,-205 Q-112,-195 -112,-150 L-104,-10 Q-100,24 -64,26 L64,26 Q100,24 104,-10 L112,-150 Q112,-195 92,-205 Q0,-222 -92,-205Z';
  if (o === 'dress' || o === 'ghost-dress' || o === 'robe' || o === 'traditional') {
    const skirt = o === 'ghost-dress' ? 'M-100,-40 Q-140,140 -150,250 Q-100,270 -50,256 Q0,276 50,256 Q100,272 150,250 Q140,140 100,-40Z'
      : o === 'robe' ? 'M-104,-60 Q-130,120 -138,236 L138,236 Q130,120 104,-60Z' : 'M-100,-30 Q-126,90 -130,170 Q0,188 130,170 Q126,90 100,-30Z';
    sh(ctx, skirt, o === 'traditional' ? (L.bottom ?? C.brown) : top);
    fl(ctx, o === 'ghost-dress' ? 'M60,-20 Q110,120 120,250 L150,250 Q140,140 100,-40Z' : 'M70,-40 Q100,80 110,200 L130,170 Q126,90 100,-30Z', o === 'traditional' ? shade(L.bottom ?? C.brown, -.15) : dark, .9);
    if (o === 'robe') { sh(ctx, 'M-14,-60 L-14,236 L14,236 L14,-60Z', C.gold, true, 4); }
    if (o === 'traditional') for (let i = 0; i < 4; i++) line(ctx, `M${-110 + i * 6},${20 + i * 40} Q0,${34 + i * 40} ${110 - i * 6},${20 + i * 40}`, 4, shade(L.bottom ?? C.brown, -.3));
  }
  sh(ctx, body, top);
  fl(ctx, 'M70,-200 Q108,-190 110,-150 L102,-10 Q98,22 64,26 L50,26 Q86,10 86,-40 Q90,-150 70,-200Z', dark);
  if (o === 'sweater') {
    sh(ctx, 'M-52,-214 Q0,-232 52,-214 Q60,-190 52,-168 Q0,-152 -52,-168 Q-60,-190 -52,-214Z', top);
    line(ctx, 'M-48,-196 Q0,-184 48,-196 M-46,-178 Q0,-166 46,-178', 4, dark);
    line(ctx, 'M-104,-10 Q0,6 104,-10', 4, dark);
  } else if (o === 'shirt' || o === 'traditional') {
    sh(ctx, 'M-40,-212 L0,-160 L40,-212 Q0,-200 -40,-212Z', skin);
    sh(ctx, 'M-46,-214 L0,-160 L-14,-140 L-60,-200Z', shade(top, .1)); sh(ctx, 'M46,-214 L0,-160 L14,-140 L60,-200Z', shade(top, .1));
    for (let i = 0; i < 3; i++) circ(ctx, 0, -120 + i * 45, 5, C.O, false);
  } else if (o === 'suit') {
    sh(ctx, 'M-36,-212 L0,-150 L36,-212Z', C.white); sh(ctx, 'M-8,-176 L8,-176 L14,-80 L0,-64 L-14,-80Z', C.red);
    sh(ctx, 'M-50,-214 L0,-130 L-6,20 L-40,20 L-70,-120 L-80,-200Z', shade(top, .08)); sh(ctx, 'M50,-214 L0,-130 L6,20 L40,20 L70,-120 L80,-200Z', shade(top, .08));
  } else if (o === 'labcoat') {
    sh(ctx, 'M-40,-212 L0,-160 L40,-212Z', L.top ?? C.mint);
    sh(ctx, 'M-96,-205 Q-116,-190 -116,-150 L-112,130 L-8,130 L-8,-150 L-46,-214Z', C.white); sh(ctx, 'M96,-205 Q116,-190 116,-150 L112,130 L8,130 L8,-150 L46,-214Z', C.white);
    fl(ctx, 'M80,-190 Q112,-170 112,-130 L108,126 L88,126 Q96,0 80,-190Z', C.steel2);
    sh(ctx, 'M30,-90 L80,-90 L80,-40 L30,-40Z', C.white, true, 4); line(ctx, 'M44,-90 L44,-110', 5, C.blue);
  } else if (o === 'armor') {
    sh(ctx, 'M-90,-200 Q0,-230 90,-200 L96,-60 Q0,-30 -96,-60Z', C.silver); fl(ctx, 'M50,-200 Q90,-196 92,-150 L94,-62 Q70,-54 60,-56Z', C.steel2);
    line(ctx, 'M-80,-150 Q0,-170 80,-150 M-84,-104 Q0,-124 84,-104', 4); circ(ctx, 0, -130, 18, C.gold);
    sh(ctx, 'M-140,-210 Q-100,-240 -70,-205 Q-80,-160 -120,-160 Q-150,-170 -140,-210Z', C.silver); sh(ctx, 'M140,-210 Q100,-240 70,-205 Q80,-160 120,-160 Q150,-170 140,-210Z', C.silver);
  } else if (o === 'robe') {
    sh(ctx, 'M-96,-206 Q0,-180 96,-206 Q110,-180 96,-160 Q0,-140 -96,-160 Q-110,-180 -96,-206Z', C.white);
    for (let i = 0; i < 7; i++) circ(ctx, -80 + i * 27, -168 + Math.abs(i - 3) * -2, 4, C.O, false);
  } else if (o === 'ghost-dress' || o === 'dress') {
    sh(ctx, 'M-40,-212 Q0,-180 40,-212 Q0,-196 -40,-212Z', skin);
  }
  if (L.stethoscope) { line(ctx, 'M-40,-206 Q-60,-120 -20,-80 Q10,-70 20,-100', 6, C.O); line(ctx, 'M40,-206 Q50,-140 20,-100', 6, C.O); circ(ctx, -20, -76, 13, C.steel2, true, 4); }
}

function drawHead(ctx: Ctx, L: Look, st: CharState, skin: string, skin2: string) {
  const hc = L.hairColor ?? '#C9C3F6'; const hd = shade(hc, -0.16); const hair = L.hair ?? 'tousled';
  // rambut belakang (panjang)
  if (hair === 'hijab') sh(ctx, 'M-112,-40 Q-120,120 -96,170 Q0,200 96,170 Q120,120 112,-40 Q100,-130 0,-132 Q-100,-130 -112,-40Z', hc);
  // leher
  sh(ctx, 'M-30,70 L-30,120 L30,120 L30,70Z', skin); fl(ctx, 'M-30,84 Q0,104 30,84 L30,96 Q0,114 -30,96Z', skin2);
  // telinga
  if (hair !== 'hijab' && hair !== 'ghost') { sh(ctx, 'M-82,-6 Q-112,-16 -112,14 Q-110,44 -80,40', skin); line(ctx, 'M-90,6 Q-100,14 -90,28', 3.5); }
  // wajah (sedikit 3/4 ke kanan)
  sh(ctx, 'M-84,-50 Q-90,30 -72,64 Q-52,96 0,98 Q56,96 76,66 Q90,40 86,-50 Q0,-96 -84,-50Z', skin);
  fl(ctx, 'M60,-40 Q86,-36 86,-10 Q86,44 72,68 Q52,94 20,98 Q60,80 70,40 Q76,0 60,-40Z', skin2);
  // mata
  const [lx, ly] = st.look; const ex = lx * 9, ey = ly * 7;
  const eyes = (fn: (x: number) => void) => { fn(-26); fn(36); };
  const e = st.expr;
  if (st.blink && e !== 'shock' && e !== 'scared') eyes(x => line(ctx, `M${x - 11},${8} Q${x},${12} ${x + 11},${8}`, 4.5));
  else if (e === 'shock' || e === 'scared') eyes(x => { ell(ctx, x + ex * .3, 4 + ey * .3, 15, 17, C.white, true, 0, 4); circ(ctx, x + ex, 6 + ey, 6.5, C.O, false); });
  else if (e === 'happy') eyes(x => line(ctx, `M${x - 12},${10} Q${x},${-4} ${x + 12},${10}`, 4.5));
  else if (e === 'wink') { circ(ctx, -26 + ex, 6 + ey, 8.5, C.O, false); line(ctx, 'M24,10 Q36,-4 48,10', 4.5); }
  else if (e === 'sleepy') eyes(x => line(ctx, `M${x - 12},${8} L${x + 12},${8}`, 4.5));
  else eyes(x => { circ(ctx, x + ex, 6 + ey, 8.5, C.O, false); circ(ctx, x + ex + 2.5, 2 + ey, 2.6, C.white, false); });
  // alis
  const brow = (d1: string, d2: string) => { line(ctx, d1, 4.5); line(ctx, d2, 4.5); };
  if (e === 'angry') brow('M-44,-24 L-12,-12', 'M18,-12 L54,-24');
  else if (e === 'sad' || e === 'worry' || e === 'scared') brow('M-42,-14 L-12,-24', 'M20,-24 L52,-14');
  else if (e === 'shock') brow('M-42,-32 Q-26,-40 -10,-32', 'M20,-32 Q36,-40 52,-32');
  else if (e === 'think') brow('M-42,-22 L-12,-26', 'M20,-30 Q36,-38 52,-28');
  // mulut
  switch (e) {
    case 'happy': sh(ctx, 'M-18,40 Q8,72 34,40 Q8,48 -18,40Z', C.O, true, 4); fl(ctx, 'M-4,56 Q8,66 20,56 Q8,52 -4,56Z', C.coral); break;
    case 'talk': ell(ctx, 8, 50, 14, 4 + 10 * st.mouth, C.O, true, 0, 4); break;
    case 'shock': ell(ctx, 8, 54, 13, 17, C.O, true, 0, 4); break;
    case 'scared': sh(ctx, 'M-14,56 Q-6,46 2,56 Q10,46 18,56 Q26,46 32,56', null, true, 4); break;
    case 'sad': line(ctx, 'M-8,58 Q8,46 24,58', 4.5); break;
    case 'angry': sh(ctx, 'M-14,52 L30,52 Q30,64 8,64 Q-14,64 -14,52Z', C.O, true, 4); line(ctx, 'M-10,56 L26,56', 3, C.white); break;
    case 'worry': line(ctx, 'M-10,54 Q0,48 8,54 Q16,60 26,54', 4.5); break;
    case 'smirk': line(ctx, 'M-6,52 Q14,58 30,44', 4.5); break;
    case 'think': line(ctx, 'M-4,54 L22,50', 4.5); break;
    case 'sleepy': ell(ctx, 8, 54, 7, 9, C.O, true, 0, 4); break;
    default: line(ctx, 'M-8,50 Q8,58 24,50', 4.5);
  }
  if (e !== 'scared' && L.skin !== 'pale') { ctx.save(); ctx.globalAlpha *= (.55); ell(ctx, -50, 34, 14, 8, C.coral, false); ell(ctx, 66, 32, 12, 7, C.coral, false); ctx.restore(); }
  if (L.skin === 'pale') { ctx.save(); ctx.globalAlpha *= (.5); ell(ctx, -26, 22, 16, 8, C.fog, false); ell(ctx, 36, 22, 16, 8, C.fog, false); ctx.restore(); }
  if (L.beard) sh(ctx, 'M-74,50 Q-60,110 8,116 Q70,110 80,50 Q60,70 40,64 Q8,82 -24,64 Q-50,70 -74,50Z', L.hairColor ?? C.O);
  if (L.glasses) { circ(ctx, -26, 6, 22, null, true, 4.5); circ(ctx, 36, 6, 22, null, true, 4.5); line(ctx, 'M-4,4 L14,4 M-48,2 L-80,-4', 4.5); }
  // rambut depan
  switch (hair) {
    case 'tousled':
      sh(ctx, 'M-96,8 Q-112,-30 -92,-60 Q-98,-96 -62,-104 Q-52,-130 -18,-122 Q0,-142 30,-128 Q56,-140 72,-118 Q104,-112 98,-82 Q114,-58 94,-34 Q96,-10 84,-2 Q78,-30 64,-44 Q40,-40 22,-50 Q0,-38 -24,-48 Q-46,-34 -62,-42 Q-78,-20 -96,8Z', hc);
      sh(ctx, 'M40,-128 Q44,-160 70,-160 Q86,-154 80,-136 Q96,-144 104,-130 Q100,-112 82,-114', hc, true, 5);
      line(ctx, 'M-60,-80 Q-40,-92 -20,-82 M8,-96 Q28,-106 48,-94', 5, hd); break;
    case 'short':
      sh(ctx, 'M-92,-4 Q-106,-60 -70,-96 Q-20,-132 40,-120 Q96,-106 94,-40 Q94,-14 86,-4 Q80,-40 60,-50 Q10,-42 -30,-56 Q-60,-50 -70,-30 Q-80,-20 -92,-4Z', hc);
      line(ctx, 'M-40,-92 Q-10,-104 24,-96', 5, hd); break;
    case 'bun':
      circ(ctx, 10, -138, 46, hc); line(ctx, 'M-14,-150 Q10,-166 34,-150', 4, hd);
      sh(ctx, 'M-94,20 Q-108,-50 -70,-92 Q-10,-130 50,-112 Q100,-92 94,-30 Q92,-10 86,0 Q70,-46 30,-56 Q-20,-40 -60,-60 Q-80,-30 -94,20Z', hc);
      line(ctx, 'M-50,-84 Q-10,-98 30,-90', 5, hd); break;
    case 'long': case 'ponytail':
      sh(ctx, 'M-96,30 Q-110,-50 -70,-94 Q-10,-130 50,-112 Q102,-92 96,-20 Q94,0 88,20 Q72,-40 36,-58 Q-10,-50 -50,-64 Q-76,-30 -84,20Z', hc);
      line(ctx, 'M-40,-90 Q0,-104 40,-92', 5, hd); break;
    case 'elder':
      sh(ctx, 'M-88,20 Q-104,-20 -96,-50 Q-84,-70 -66,-66 Q-58,-46 -66,-24 Q-74,0 -88,20Z', hc); sh(ctx, 'M88,18 Q104,-20 96,-50 Q84,-70 66,-66 Q58,-46 66,-24 Q74,0 88,18Z', hc);
      sh(ctx, 'M-44,-88 Q-20,-104 4,-96 Q20,-108 40,-94 Q24,-86 8,-88 Q-10,-80 -44,-88Z', hc);
      hl(ctx, 'M-30,-70 Q-10,-80 14,-76', 6); break;
    case 'bald': hl(ctx, 'M-30,-70 Q-10,-80 14,-76', 7); break;
    case 'cap':
      sh(ctx, 'M-90,-20 Q-92,-110 0,-116 Q92,-110 90,-20 Q0,-44 -90,-20Z', hc); sh(ctx, 'M40,-34 Q120,-40 150,-20 Q140,-6 60,-14Z', hc);
      fl(ctx, 'M40,-110 Q86,-90 88,-28 L70,-30 Q70,-80 40,-110Z', hd); circ(ctx, 0, -114, 8, hd); break;
    case 'hijab':
      sh(ctx, 'M-100,40 Q-110,-60 -60,-100 Q0,-136 60,-100 Q110,-60 100,40 Q96,-30 60,-58 Q0,-80 -60,-58 Q-96,-30 -100,40Z', hc);
      fl(ctx, 'M50,-96 Q100,-60 100,30 L90,40 Q90,-40 50,-96Z', hd); break;
    case 'ghost':
      sh(ctx, 'M-104,120 Q-120,-40 -70,-96 Q0,-136 70,-96 Q118,-40 104,120 Q96,40 70,-20 Q40,-50 20,-40 Q-10,40 -30,110 Q-40,10 -60,-30 Q-90,20 -104,120Z', hc); break;
  }
  if (L.crown) { sh(ctx, 'M-60,-96 L-70,-160 L-36,-126 L0,-174 L36,-126 L70,-160 L60,-96 Q0,-110 -60,-96Z', C.gold); circ(ctx, 0, -130, 9, C.red, true, 4); fl(ctx, 'M30,-110 L50,-140 L56,-100Z', C.gold2); }
  if (L.headset) { line(ctx, 'M-96,0 Q-100,-120 0,-124 Q100,-120 96,0', 8); ctx.fillStyle = C.night; sh(ctx, 'M-114,-20 L-84,-20 L-84,30 L-114,30Z', C.night); sh(ctx, 'M84,-20 L114,-20 L114,30 L84,30Z', C.night); }
}
function drawBackHair(ctx: Ctx, L: Look) {
  const hc = L.hairColor ?? '#C9C3F6'; const hair = L.hair ?? 'tousled';
  if (hair === 'long' || hair === 'ghost') sh(ctx, hair === 'ghost' ? 'M-108,-60 Q-150,150 -130,330 Q-60,300 0,320 Q60,300 130,330 Q150,150 108,-60 Q0,-140 -108,-60Z' : 'M-100,-40 Q-128,90 -110,190 Q0,214 110,190 Q128,90 100,-40 Q0,-120 -100,-40Z', hc);
  if (hair === 'ponytail') sh(ctx, 'M70,-60 Q150,-50 140,60 Q130,120 104,140 Q118,70 86,-10Z', hc);
}
function hl(ctx: Ctx, d: string, w: number) { ctx.save(); ctx.globalAlpha *= (.9); line(ctx, d, w, C.white); ctx.restore(); }

/** ubah kecerahan warna hex (k negatif = lebih gelap) */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (v: number) => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255);
  r = f(r); g = f(g); b = f(b); return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

/** Gambar tokoh. Titik (0,0) = pinggul; tinggi total ±720 px (kepala sampai sepatu). */
export function drawCharacter(ctx: Ctx, L: Look, st: CharState) {
  const [skin, skin2] = SKIN[L.skin ?? 'light'] ?? SKIN.light;
  const { l, r, tilt, lean, knee } = armsNow(st);
  const breathe = Math.sin(st.t * 2.4) * 2.5;
  // bayangan lantai
  ctx.save(); ctx.globalAlpha *= (.22); ell(ctx, 0, 262, 150, 22, C.O, false); ctx.restore();
  if (L.outfit !== 'ghost-dress') drawLegs(ctx, L, st, knee);
  withT(ctx, 0, knee * .6, lean, 1, () => {
    const sleeve = L.outfit === 'labcoat' ? C.white : (L.outfit === 'armor' ? C.silver : (L.top ?? C.blue));
    const ghost = L.outfit === 'ghost-dress';
    ctx.save(); if (ghost) ctx.globalAlpha *= .96;
    withT(ctx, 0, -330 + breathe * .4, tilt, 1, () => drawBackHair(ctx, L));
    drawTorso(ctx, L, skin);
    withT(ctx, 0, -330 + breathe * .4, tilt, 1, () => drawHead(ctx, L, st, skin, skin2));
    const armSwing = st.walking || st.running ? Math.sin(st.walkPhase) * (st.running ? 20 : 26) : 0;
    const swing = (a: ArmDef, s: number): ArmDef => ({ e: [a.e[0] + s * .4, a.e[1]], h: [a.h[0] + s, a.h[1] - Math.abs(s) * .2], type: a.type });
    drawArm(ctx, -92, -175 + breathe * .3, swing(l, armSwing), sleeve, skin, skin2, -1);
    drawArm(ctx, 92, -175 + breathe * .3, swing(r, -armSwing), sleeve, skin, skin2, 1);
    ctx.restore();
  });
}

/** Posisi tangan (untuk menempelkan benda yang dipegang) */
export function handPoint(st: CharState): [number, number] {
  const { l, r } = armsNow(st);
  if (st.pose === 'hold' || st.pose === 'count' || st.pose === 'pray') return [(l.h[0] + r.h[0]) / 2, (l.h[1] + r.h[1]) / 2 - 30];
  return [r.h[0], r.h[1] - 30];
}

export function poseBlendK(t: number, t0: number) { return easeBack(seg(t, t0, t0 + .4)); }

/** Posisi siku & tangan saat ini (dipakai gaya lain, mis. doodle whiteboard) */
export function armsOf(st: CharState): { l: { e: [number, number]; h: [number, number]; type: string }; r: { e: [number, number]; h: [number, number]; type: string }; tilt: number; lean: number; knee: number } {
  return armsNow(st);
}

/** Kepala saja (untuk medali di gaya Peta). Titik (0,0) = tengah kepala. */
export function drawHeadBust(ctx: Ctx, L: Look, st: CharState) {
  const [skin, skin2] = SKIN[L.skin ?? 'light'] ?? SKIN.light;
  drawBackHair(ctx, L); drawHead(ctx, L, st, skin, skin2);
}
