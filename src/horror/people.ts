/**
 * Cerita Horor — tokoh (manusia siluet berproporsi nyata), makhluk halus, dan hewan malam.
 * Semua digambar dari titik kaki (x, y) dengan tinggi h, menghadap +x (face = 1) atau −x (face = −1).
 * Gerak tubuh (langkah, lompat, melayang) dihitung di sini dari waktu t; perpindahan posisi diatur mesin adegan.
 */
import { Ctx, P, clamp, hash, noise1, glow, rgba, LOOK } from './kit';

export const HUMANS = ['man', 'woman', 'kid', 'elder', 'granny', 'dukun', 'driver', 'guard', 'hijab', 'girl'] as const;
export const GHOSTS = ['kuntilanak', 'pocong', 'genderuwo', 'tuyul', 'shadow', 'banaspati', 'leak', 'nenek', 'ghost-kid', 'noni', 'suster', 'sundel', 'hands', 'eyes', 'wewe', 'jenglot', 'babi-ngepet', 'kepala'] as const;
export const ANIMALS = ['cat', 'dog', 'crow', 'owl', 'bat', 'bats', 'snake', 'rat', 'spider', 'moth', 'frog', 'crows'] as const;
export type Who = typeof HUMANS[number] | typeof GHOSTS[number] | typeof ANIMALS[number];
export const WHO: readonly string[] = [...HUMANS, ...GHOSTS, ...ANIMALS];
export const ACTS = ['stand', 'walk', 'run', 'sit', 'cower', 'look', 'torch', 'lantern', 'kneel', 'pray', 'fall', 'lie', 'point', 'peek', 'ride', 'walkf', 'runf', 'scream', 'hide', 'dig', 'phone',
  'float', 'fly', 'hop', 'crawl', 'laugh', 'rise', 'perch', 'howl', 'still', 'approach', 'appear', 'vanish', 'chase', 'turn', 'sleep'] as const;
export type Act = typeof ACTS[number];
export const isGhost = (w: string) => (GHOSTS as readonly string[]).includes(w);
export const isHuman = (w: string) => (HUMANS as readonly string[]).includes(w);
export const isAnimal = (w: string) => (ANIMALS as readonly string[]).includes(w);
/** tinggi relatif terhadap orang dewasa */
export const HEIGHT: Record<string, number> = { man: 1, woman: .94, kid: .62, girl: .6, elder: .9, granny: .82, dukun: 1, driver: 1, guard: 1, hijab: .94,
  kuntilanak: 1.08, pocong: 1, genderuwo: 1.6, tuyul: .42, shadow: 1.45, banaspati: .34, leak: .3, kepala: .3, nenek: .86, 'ghost-kid': .6, noni: 1, suster: .45, sundel: 1.06, hands: .4, eyes: .25, wewe: 1.25, jenglot: .2, 'babi-ngepet': .42,
  cat: .2, dog: .32, crow: .12, crows: .4, owl: .2, bat: .1, bats: .5, snake: .1, rat: .07, spider: .09, moth: .08, frog: .07 };

export interface Fig { who: string; act: Act | string; x: number; y: number; h: number; t: number; face: number; wind?: number; seed?: number; /** 0..1 kemajuan aksi (jatuh, bangkit) */ k?: number; rim?: boolean; /** ekspresi wajah manusia: fear/shock/scream/sad/calm/whisper/angry */ emo?: string; /** mulut bicara 0..1 */ talk?: number; }
export interface FigOut { torch?: { x: number; y: number; a: number }; light?: { x: number; y: number; r: number; rgb: string; a: number }; eyes?: [number, number][]; }

// ===================================================================== manusia
type LA = [number, number];
interface Pose { lean: number; drop: number; legs: [LA, LA]; arms: [LA, LA]; head: number; rot: number; bob: number; }
const base = (): Pose => ({ lean: 0, drop: 0, legs: [[.02, 0], [-.02, 0]], arms: [[.06, .08], [-.06, .1]], head: 0, rot: 0, bob: 0 });

function poseOf(act: string, t: number, k: number, seed: number): Pose {
  const p = base(); const br = Math.sin(t * 2.1 + seed) * .015;
  switch (act) {
    case 'walk': case 'chase': { const ph = t * 5.2 + seed, s = Math.sin(ph); p.legs = [[s * .42, Math.max(0, -Math.cos(ph)) * .55 + .05], [-s * .42, Math.max(0, Math.cos(ph)) * .55 + .05]]; p.arms = [[-s * .32, .18], [s * .32, .18]]; p.bob = Math.abs(Math.cos(ph)) * .012; p.lean = .04; break; }
    case 'walkf': case 'runf': { const fast = act === 'runf', ph = t * (fast ? 8.5 : 5.2) + seed, s = Math.sin(ph); // berjalan menghadap/membelakangi kamera
      p.legs = [[.07, Math.max(0, s) * (fast ? .5 : .3)], [-.07, Math.max(0, -s) * (fast ? .5 : .3)]]; p.arms = [[.12 + s * (fast ? .25 : .1), fast ? 1 : .15], [-.12 + s * (fast ? .25 : .1), fast ? 1 : .15]]; p.bob = Math.abs(s) * (fast ? .03 : .012); p.head = -.6; p.lean = Math.sin(ph) * .03; break; }
    case 'run': { const ph = t * 9 + seed, s = Math.sin(ph); p.legs = [[s * .8, .4 + Math.max(0, -Math.cos(ph)) * 1.1], [-s * .8, .4 + Math.max(0, Math.cos(ph)) * 1.1]]; p.arms = [[-s * .8, 1.5], [s * .8, 1.5]]; p.lean = .26; p.bob = Math.abs(Math.cos(ph)) * .03; break; }
    case 'sit': p.drop = .2; p.legs = [[1.45, 1.5], [1.4, 1.45]]; p.arms = [[.5, .6], [.4, .7]]; p.lean = -.02 + br; break;
    case 'cower': { const tr = Math.sin(t * 38) * .012; p.drop = .3; p.legs = [[.9, 2.2], [.7, 2.1]]; p.arms = [[.6, 2.4], [.4, 2.5]]; p.lean = .55 + tr; p.head = .25; break; }
    case 'look': p.head = -1; p.lean = -.03; p.arms = [[.1, .3], [-.25, .2]]; p.legs = [[.08, .04], [-.1, .02]]; break;
    case 'turn': p.head = Math.sin(clamp(k * 2) * Math.PI / 2) * -1; break;
    case 'torch': p.arms = [[1.35 + Math.sin(t * 1.3 + seed) * .12, .12], [-.06, .1]]; p.lean = .03; break;
    case 'lantern': p.arms = [[.25, .35], [-.05, .1]]; break;
    case 'phone': p.arms = [[.6, 2.2], [-.05, .1]]; p.head = .2; break;
    case 'kneel': p.drop = .24; p.legs = [[1.4, 1.55], [.1, 1.6]]; p.arms = [[.9, 1.6], [.8, 1.7]]; p.lean = .08; break;
    case 'pray': p.arms = [[1.1, 1.9], [1.0, 2.0]]; p.head = .15; p.lean = .04; break;
    case 'point': p.arms = [[1.45, .05], [-.06, .1]]; break;
    case 'peek': p.lean = .32; p.head = .1; p.arms = [[.3, .4], [-.1, .2]]; break;
    case 'scream': p.arms = [[2.5, 2.2], [2.4, 2.3]]; p.lean = -.12; p.head = -.25; break;
    case 'hide': p.drop = .34; p.legs = [[1.1, 2.4], [1.0, 2.4]]; p.arms = [[1.4, 2.6], [1.3, 2.6]]; p.lean = .72; p.head = .4; break;
    case 'dig': { const s = Math.sin(t * 3); p.lean = .4 + s * .15; p.arms = [[1 + s * .5, .6], [.8 + s * .5, .8]]; p.legs = [[.2, .1], [-.2, .2]]; break; }
    case 'fall': { const e = clamp(k * 2.2); p.rot = -e * 1.5; p.arms = [[2 * e, .3], [2.2 * e, .2]]; p.legs = [[.3 * e, .2], [-.1, .1]]; break; }
    case 'lie': case 'sleep': p.rot = -1.57; p.arms = [[.2, .1], [.1, .1]]; break;
    case 'ride': p.drop = .16; p.legs = [[1.2, 1.3], [1.2, 1.3]]; p.arms = [[1.3, .3], [1.25, .35]]; p.lean = .15; break;
    case 'crawl': { const s = Math.sin(t * 4); p.rot = -1.2; p.arms = [[1.6 + s * .3, .3], [1.6 - s * .3, .3]]; p.legs = [[.2 - s * .3, .9], [.2 + s * .3, .9]]; break; }
    default: p.lean = br; p.arms = [[.05 + br * 2, .1], [-.05 - br * 2, .12]];
  }
  return p;
}
function limb(g: Ctx, x: number, y: number, a: number, k: number, l1: number, l2: number, w: number, dir = 1) {
  const kx = x + Math.sin(a) * l1, ky = y + Math.cos(a) * l1; const b = a - k * dir; const fx = kx + Math.sin(b) * l2, fy = ky + Math.cos(b) * l2;
  g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke(); return [fx, fy];
}
export const EMOS = ['fear', 'shock', 'scream', 'sad', 'calm', 'whisper', 'angry'] as const;
const EMO_OF: Record<string, string> = { scream: 'scream', cower: 'fear', hide: 'fear', fall: 'shock', pray: 'calm', peek: 'fear', kneel: 'sad' };
/** wajah di siluet (koordinat kepala, menghadap +x): putih mata berkilau, alis & mulut dari cahaya tepi, air mata, keringat, uap napas */
function face(g: Ctx, hr: number, emo: string | undefined, talk: number, t: number, seed: number) {
  if (!emo && talk <= 0) emo = 'calm';
  const ex = hr * .5, ey = -hr * .14, big = emo === 'fear' || emo === 'shock' || emo === 'scream';
  const blink = ((t * .37 + seed) % 1) < .035 && !big; const half = emo === 'whisper' || emo === 'sad' || emo === 'angry';
  g.save(); g.lineCap = 'round';
  // putih mata
  const rw = hr * (big ? .2 : .14), rh = blink ? hr * .015 : hr * (big ? .2 : half ? .08 : .12);
  g.fillStyle = P.eye; g.globalAlpha *= .92; g.beginPath(); g.ellipse(ex, ey, rw, rh, 0, 0, 7); g.fill(); g.globalAlpha /= .92;
  if (!blink) { const jit = big ? Math.sin(t * 23 + seed) * hr * .02 : 0; g.fillStyle = P.ink; g.beginPath(); g.arc(ex + rw * .35 + jit, ey + (half ? rh * .2 : 0), hr * (big ? .045 : .06), 0, 7); g.fill(); }
  // alis
  g.strokeStyle = P.rim; g.lineWidth = hr * .09; g.beginPath();
  const by = ey - hr * (big ? .34 : .26);
  if (emo === 'fear' || emo === 'sad' || emo === 'scream') { g.moveTo(ex - hr * .24, by + hr * .1); g.lineTo(ex + hr * .2, by - hr * .08); }
  else if (emo === 'angry') { g.moveTo(ex - hr * .24, by - hr * .08); g.lineTo(ex + hr * .2, by + hr * .1); }
  else if (emo === 'shock') { g.moveTo(ex - hr * .22, by); g.quadraticCurveTo(ex, by - hr * .14, ex + hr * .22, by); }
  else { g.moveTo(ex - hr * .2, by); g.lineTo(ex + hr * .2, by - hr * .02); }
  g.stroke();
  // mulut
  const mx = hr * .7, my = hr * .5; const o = Math.max(talk * .75, emo === 'scream' ? .85 + Math.sin(t * 30) * .05 : emo === 'shock' ? .6 : emo === 'fear' ? .18 : 0);
  if (o > .06) { g.fillStyle = '#1c0606'; g.lineWidth = hr * .06; g.beginPath(); g.ellipse(mx, my, hr * (.1 + o * .06), hr * (.04 + o * .2), 0, 0, 7); g.fill(); g.stroke(); }
  else { g.lineWidth = hr * .06; g.beginPath(); if (emo === 'sad' || emo === 'angry') { g.moveTo(mx - hr * .14, my + hr * .05); g.quadraticCurveTo(mx, my - hr * .06, mx + hr * .1, my + hr * .04); } else { g.moveTo(mx - hr * .14, my); g.quadraticCurveTo(mx - hr * .02, my + hr * .06, mx + hr * .1, my - hr * .01); } g.stroke(); }
  // air mata
  if (emo === 'sad') for (let i = 0; i < 2; i++) { const p = (t * .6 + i * .5 + seed) % 1; g.globalAlpha = (1 - p) * .85; g.fillStyle = P.eye; g.beginPath(); g.ellipse(ex - hr * .05, ey + hr * .15 + p * hr * 1.1, hr * .045, hr * .07, 0, 0, 7); g.fill(); }
  // keringat dingin
  if (emo === 'fear' || emo === 'shock') { const p = (t * .5 + seed) % 1; g.globalAlpha = (1 - p) * .8; g.fillStyle = P.eye; g.beginPath(); g.moveTo(-hr * .2, -hr * .85 + p * hr * .9); g.quadraticCurveTo(-hr * .1, -hr * .62 + p * hr * .9, -hr * .2, -hr * .58 + p * hr * .9); g.quadraticCurveTo(-hr * .3, -hr * .62 + p * hr * .9, -hr * .2, -hr * .85 + p * hr * .9); g.fill(); }
  // uap napas saat berbisik/bicara di malam dingin
  if (talk > .15 || emo === 'whisper') for (let i = 0; i < 3; i++) { const p = (t * .8 + i / 3) % 1; g.globalAlpha = (1 - p) * .22; g.fillStyle = P.eye; g.beginPath(); g.arc(mx + hr * (.3 + p * 1.6), my - p * hr * .5, hr * (.12 + p * .35), 0, 7); g.fill(); }
  g.restore();
}
function human(g: Ctx, f: Fig, col: string, out: FigOut, dx = 0) {
  const who = f.who, h = f.h, act = f.act, kid = who === 'kid' || who === 'girl';
  const p = poseOf(act, f.t, f.k ?? 1, f.seed ?? 0);
  if (who === 'elder' || who === 'granny') { p.lean += .18; }
  const L = h * (kid ? .22 : .245), A1 = h * .17, A2 = h * .16, hr = h * (kid ? .085 : .066), w = h * (kid ? .075 : .068);
  g.save(); g.translate(f.x + dx, f.y - p.bob * h); g.scale(f.face, 1); g.rotate(p.rot);
  g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  const hipY = -h * (kid ? .44 : .48) + p.drop * h;
  for (const [a, k] of p.legs) limb(g, 0, hipY, a, k, L, L, w * 1.05, -1);
  g.save(); g.translate(0, hipY); g.rotate(p.lean);
  const sh = -(h * (kid ? .42 : .33));
  // badan
  g.beginPath(); g.moveTo(-w * 1.35, sh); g.quadraticCurveTo(-w * 1.5, sh + h * .05, -w * 1.1, 0); g.lineTo(w * 1.1, 0); g.quadraticCurveTo(w * 1.5, sh + h * .05, w * 1.35, sh); g.quadraticCurveTo(0, sh - w * .4, -w * 1.35, sh); g.fill();
  if (who === 'woman' || who === 'girl' || who === 'granny' || who === 'hijab') { // rok/gamis
    const dn = act === 'sit' || act === 'kneel' || act === 'cower' || act === 'hide' ? .12 : who === 'hijab' || who === 'granny' ? .4 : .26;
    g.beginPath(); g.moveTo(-w * 1.15, -h * .02); g.lineTo(w * 1.15, -h * .02); g.lineTo(w * 1.7, h * dn); g.lineTo(-w * 1.7, h * dn); g.fill(); }
  if (who === 'dukun' || who === 'guard') { g.beginPath(); g.moveTo(-w * 1.2, -h * .02); g.lineTo(w * 1.2, -h * .02); g.lineTo(w * 1.4, h * .3); g.lineTo(-w * 1.4, h * .3); g.fill(); } // sarung
  // kepala
  const hy = sh - hr * 1.45; g.save(); g.translate(0, hy); g.rotate(p.head * .25);
  g.fillRect(-w * .35, hr * .5, w * .7, hr * .8);
  g.beginPath(); g.ellipse(p.head < -.5 ? -hr * .1 : hr * .08, 0, hr * .88, hr, 0, 0, 7); g.fill();
  if (p.head > -.5) { g.beginPath(); g.moveTo(hr * .8, -hr * .1); g.lineTo(hr * 1.05, hr * .2); g.lineTo(hr * .75, hr * .35); g.fill(); } // hidung
  if (who === 'woman' || who === 'girl') { g.beginPath(); g.ellipse(-hr * .2, -hr * .05, hr * 1, hr * 1.05, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-hr * .9, 0); g.quadraticCurveTo(-hr * 1.3, hr * 1.6 + Math.sin(f.t * 2) * hr * .1 * (f.wind ?? 0), -hr * .4, hr * 2.4); g.lineTo(hr * .1, hr * .6); g.fill(); }
  if (who === 'hijab' || who === 'granny') { g.beginPath(); g.ellipse(-hr * .05, 0, hr * 1.1, hr * 1.2, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-hr * 1.05, 0); g.lineTo(-hr * 1.6, hr * 2.6); g.lineTo(hr * 1.4, hr * 2.6); g.lineTo(hr * 1.05, hr * .3); g.fill(); }
  if (who === 'dukun') { g.beginPath(); g.ellipse(-hr * .1, -hr * .45, hr * 1.02, hr * .62, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-hr * 1, -hr * .1, hr * .35, hr * .3, 0, 0, 7); g.fill(); } // blangkon + mondolan
  if (who === 'driver' || who === 'guard') { g.beginPath(); g.ellipse(0, -hr * .55, hr * .98, hr * .5, 0, Math.PI, 0); g.fill(); g.fillRect(0, -hr * .6, hr * 1.6, hr * .22); }
  if (who === 'man') { g.beginPath(); g.ellipse(-hr * .05, -hr * .4, hr * .95, hr * .65, 0, Math.PI, 0); g.fill(); }
  if (who === 'elder') { g.fillRect(-hr * .9, -hr * 1.05, hr * 1.8, hr * .55); } // peci
  if (dx === 0 && col === P.ink && p.head > -.5 && act !== 'lie' && act !== 'sleep') face(g, hr, f.emo ?? EMO_OF[act], f.talk ?? 0, f.t, f.seed ?? 0);
  g.restore();
  // lengan
  const arms = p.arms; let hand: number[] = [0, 0];
  arms.forEach(([b, e], i) => { const r = limb(g, i ? -w * .3 : w * .5, sh + w * .6, b, -e, A1, A2, w * .72, 1); if (i === 0) hand = r; });
  if (who === 'elder' || who === 'granny') { g.lineWidth = w * .25; g.beginPath(); g.moveTo(hand[0], hand[1]); g.lineTo(hand[0] + h * .03, -hipY); g.stroke(); } // tongkat
  // genggaman: senter / lentera / ponsel
  const M = g.getTransform();
  const toWorld = (x: number, y: number) => { const q = new DOMPoint(x, y).matrixTransform(M); return q; };
  if (act === 'torch') { g.save(); g.translate(hand[0], hand[1]); g.rotate(-(arms[0][0] - Math.PI / 2) * 0 + (Math.PI / 2 - arms[0][0])); g.fillRect(-w * .2, -w * .3, w * 1.4, w * .6); g.restore();
    const tip = toWorld(hand[0] + Math.sin(arms[0][0]) * w * 1.2, hand[1] + Math.cos(arms[0][0]) * w * 1.2); const tip2 = toWorld(hand[0] + Math.sin(arms[0][0]) * w * 3, hand[1] + Math.cos(arms[0][0]) * w * 3);
    if (dx === 0) out.torch = { x: tip.x, y: tip.y, a: Math.atan2(tip2.y - tip.y, tip2.x - tip.x) }; }
  if (act === 'lantern') { g.lineWidth = w * .12; g.beginPath(); g.moveTo(hand[0], hand[1]); g.lineTo(hand[0], hand[1] + w * 1.2); g.stroke(); g.fillRect(hand[0] - w * .6, hand[1] + w * 1.2, w * 1.2, w * 1.6);
    if (dx === 0) { const c = toWorld(hand[0], hand[1] + w * 2); out.light = { x: c.x, y: c.y, r: h * .9, rgb: P.lightRGB, a: .55 + noise1(f.t * 8) * .25 }; g.fillStyle = P.light; g.fillRect(hand[0] - w * .4, hand[1] + w * 1.45, w * .8, w * 1.1); } }
  if (act === 'phone' && dx === 0) { const c = toWorld(hand[0], hand[1]); out.light = { x: c.x, y: c.y, r: h * .3, rgb: '190,215,255', a: .5 }; g.fillStyle = '#cfe0ff'; g.fillRect(hand[0] - w * .25, hand[1] - w * .5, w * .5, w * .8); }
  g.restore(); g.restore();
}

// ===================================================================== makhluk halus
function hairCurtain(g: Ctx, x: number, top: number, w: number, len: number, t: number, wind: number, col: string, n = 12) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x - w * .55, top);
  for (let i = 0; i <= n; i++) { const xx = x - w * .62 + i * w * 1.24 / n; const sw = Math.sin(t * 2.2 + i * 1.3) * w * .08 + wind * w * .45 * (.5 + .5 * Math.sin(t * 3 + i)); g.lineTo(xx + sw, top + len * (.82 + .18 * hash(i * 3.1)) + Math.sin(i * 1.7) * w * .05); }
  g.lineTo(x + w * .55, top); g.closePath(); g.fill();
}
function kunti(g: Ctx, f: Fig, out: FigOut, variant: 'kunti' | 'sundel' | 'noni' | 'kid' | 'wewe') {
  const h = f.h, u = h / 7.5, t = f.t, wind = f.wind ?? .2; const fly = f.act === 'fly', crawl = f.act === 'crawl', sit = f.act === 'sit' || f.act === 'perch';
  const bob = f.act === 'float' || fly || f.act === 'approach' ? Math.sin(t * 1.6 + (f.seed ?? 0)) * h * .025 - h * .05 : 0;
  g.save(); g.translate(f.x, f.y + bob); g.scale(f.face, 1);
  if (fly) g.rotate(.95); if (crawl) { g.translate(0, -h * .02); g.rotate(1.25); }
  if (f.act === 'laugh') g.rotate(Math.sin(t * 9) * .05 - .1);
  glow(g, 0, -h * .5, h * .55, P.ghostGlow, LOOK === 'cctv' ? .5 : .28);
  const dress = variant === 'noni' ? '#f1ede4' : P.ghost;
  // gaun panjang berkibar
  g.fillStyle = dress; g.globalAlpha *= .94; g.beginPath(); g.moveTo(-u * .9, -h * .8); g.quadraticCurveTo(0, -h * .86, u * .9, -h * .8);
  const hemY = sit ? -h * .35 : variant === 'kid' ? -h * .1 : h * .0; const hemW = u * (variant === 'wewe' ? 1.5 : 1.3);
  g.lineTo(hemW + Math.sin(t * 3) * u * .15, hemY - h * .05);
  for (let i = 0; i <= 9; i++) { const xx = hemW - i * hemW * 2 / 9; g.lineTo(xx - wind * u * .6 * Math.sin(t * 4 + i) - (fly ? u * 1.2 * (i / 9) : 0), hemY + (i % 2) * u * .45 + Math.sin(t * 5 + i * 2) * u * .12 + (fly ? u * i * .25 : 0)); }
  g.closePath(); g.fill(); g.globalAlpha /= .94;
  // lipatan
  g.strokeStyle = rgba('0,0,0', .12); g.lineWidth = u * .08; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * u * .4, -h * .7); g.quadraticCurveTo(i * u * .6 + Math.sin(t * 2 + i) * u * .2, -h * .35, i * u * .8, hemY); g.stroke(); }
  if (variant === 'noni') { g.fillStyle = dress; g.beginPath(); g.moveTo(-u * .9, -h * .8); g.lineTo(-u * 1.2, -h * .55); g.lineTo(u * 1.2, -h * .55); g.lineTo(u * .9, -h * .8); g.fill(); }
  // lengan & jari panjang
  g.strokeStyle = dress; g.lineCap = 'round'; g.lineWidth = u * .3; const reach = f.act === 'approach' || f.act === 'chase' || crawl ? 1 : 0;
  for (const s of [-1, 1]) { const ex = s * u * (.95 + reach * .2), ey = -h * .45 - reach * h * .18; g.beginPath(); g.moveTo(s * u * .8, -h * .77); g.quadraticCurveTo(s * u * 1.1, -h * .62, ex + reach * u * 1.4, ey); g.stroke();
    g.lineWidth = u * .06; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(ex + reach * u * 1.4, ey); g.lineTo(ex + reach * u * 1.4 + (reach ? u * .5 : s * k * u * .05), ey + (reach ? (k - 1.5) * u * .12 : u * .55)); g.stroke(); } g.lineWidth = u * .3; }
  // kepala & rambut
  const hy = -h * .88; const hairCol = '#050505';
  if (variant === 'noni') { g.fillStyle = hairCol; g.beginPath(); g.ellipse(0, hy, u * .48, u * .55, 0, 0, 7); g.fill(); g.fillStyle = dress; g.beginPath(); g.ellipse(0, hy - u * .45, u * 1.3, u * .22, 0, 0, 7); g.fill(); g.fillRect(-u * .5, hy - u * .9, u, u * .5);
    g.globalAlpha *= .55; g.beginPath(); g.moveTo(-u * .9, hy - u * .4); g.lineTo(u * .9, hy - u * .4); g.lineTo(u * .7, hy + u * .8); g.lineTo(-u * .7, hy + u * .8); g.fill(); g.globalAlpha /= .55; }
  else { g.fillStyle = hairCol; g.beginPath(); g.ellipse(0, hy, u * .5, u * .56, 0, 0, 7); g.fill();
    if (f.act === 'approach' || variant === 'kid') { g.fillStyle = '#b9bdb4'; g.beginPath(); g.ellipse(u * .05, hy + u * .05, u * .32, u * .42, 0, 0, 7); g.fill(); g.fillStyle = '#000'; for (const ex of [-.14, .2]) { g.beginPath(); g.ellipse(u * ex, hy, u * .08, u * .1, 0, 0, 7); g.fill(); } }
    hairCurtain(g, 0, hy - u * .3, u * (variant === 'wewe' ? 1.5 : 1.25), variant === 'kid' ? h * .32 : h * .52, t, wind + (fly ? .8 : 0), hairCol, 14); }
  if (variant === 'sundel') { g.fillStyle = '#1a0605'; g.beginPath(); g.ellipse(-u * .1, -h * .55, u * .3, u * .45, 0, 0, 7); g.fill(); }
  // mata menyala di sela rambut
  if (f.act !== 'approach' && variant !== 'noni') { const bl = Math.sin(t * .9 + (f.seed ?? 0) * 3) > .96 ? .1 : 1; g.fillStyle = LOOK === 'red' ? '#ff4030' : '#f4f0e0'; g.beginPath(); g.ellipse(u * .12, hy + u * .02, u * .07, u * .045 * bl, 0, 0, 7); g.fill(); }
  g.restore();
}
function pocong(g: Ctx, f: Fig) {
  const h = f.h, u = h / 7, t = f.t; let jy = 0, sq = 1;
  if (f.act === 'hop' || f.act === 'chase' || f.act === 'walk' || f.act === 'run') { const per = .62, ph = ((t + (f.seed ?? 0)) % per) / per; jy = -Math.sin(ph * Math.PI) * h * .16; sq = ph < .12 || ph > .9 ? .92 : 1.03; }
  if (f.act === 'rise') { jy = (1 - clamp(f.k ?? 1)) * h * .9; }
  const sway = f.act === 'stand' || f.act === 'still' ? Math.sin(t * 1.2) * .03 : 0;
  g.save(); g.translate(f.x, f.y + jy); g.scale(f.face, 1); g.rotate(sway); g.scale(1 / Math.sqrt(sq), sq);
  if (f.act === 'lie') { g.rotate(-1.57); }
  glow(g, 0, -h * .5, h * .5, P.ghostGlow, .16);
  const c = P.ghost; const grd = g.createLinearGradient(-u, 0, u, 0); grd.addColorStop(0, shade(c, -.35)); grd.addColorStop(.5, c); grd.addColorStop(1, shade(c, -.45)); g.fillStyle = grd;
  g.beginPath(); g.moveTo(0, -h * .99); g.bezierCurveTo(u * .62, -h * .99, u * .72, -h * .9, u * .66, -h * .8); g.bezierCurveTo(u * 1.15, -h * .7, u * 1.12, -h * .45, u * .95, -h * .2); g.quadraticCurveTo(u * .7, 0, 0, 0); g.quadraticCurveTo(-u * .7, 0, -u * .95, -h * .2); g.bezierCurveTo(-u * 1.12, -h * .45, -u * 1.15, -h * .7, -u * .66, -h * .8); g.bezierCurveTo(-u * .72, -h * .9, -u * .62, -h * .99, 0, -h * .99); g.fill();
  // ikatan kepala & kaki
  g.fillStyle = shade(c, -.2); for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * u * .22, -h * 1.0, u * .2, u * .12, sx * -.5, 0, 7); g.fill(); } // ikatan kepala: simpul dua cuping (bukan lancip)
  g.strokeStyle = shade(c, -.4); g.lineWidth = u * .1; for (const yy of [-.8, -.08]) { g.beginPath(); g.moveTo(-u * .9, -h * (-yy) + 0); g.quadraticCurveTo(0, h * yy + u * .2, u * .9, h * yy); g.stroke(); }
  // lipatan kain: sedikit, miring, tipis (bukan garis melintang rapat)
  g.strokeStyle = rgba('0,0,0', .1); g.lineWidth = u * .05; for (const [x0, y0, x1, y1] of [[-.55, -.66, .25, -.5], [.45, -.52, -.15, -.32], [-.4, -.36, .4, -.22]]) { g.beginPath(); g.moveTo(u * x0, h * y0); g.quadraticCurveTo(u * (x0 + x1) * .5, h * (y0 + y1) * .5 + u * .12, u * x1, h * y1); g.stroke(); }
  // noda tanah di bawah
  g.fillStyle = rgba('40,30,20', .25); g.beginPath(); g.ellipse(0, -h * .1, u * .7, u * .4, 0, 0, 7); g.fill();
  // wajah gelap
  g.fillStyle = shade(c, -.32); g.beginPath(); g.ellipse(0, -h * .86, u * .4, u * .48, 0, 0, 7); g.fill(); // wajah pucat terbungkus
  g.fillStyle = rgba('0,0,0', .18); g.beginPath(); g.ellipse(0, -h * .8, u * .3, u * .12, 0, 0, 7); g.fill();
  g.fillStyle = '#0a0806'; for (const ex of [-.15, .17]) { g.beginPath(); g.ellipse(u * ex, -h * .88, u * .11, u * .13, 0, 0, 7); g.fill(); }
  g.fillStyle = LOOK === 'red' ? '#ff5a40' : '#e8e2cc'; for (const ex of [-.15, .17]) { g.beginPath(); g.arc(u * ex, -h * .88, u * .03, 0, 7); g.fill(); }
  g.restore();
}
export function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
  const f = (v: number) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); r = f(r); gg = f(gg); b = f(b);
  return '#' + ((1 << 24) + (r << 16) + (gg << 8) + b).toString(16).slice(1);
}
function furPath(g: Ctx, cx: number, cy: number, rx: number, ry: number, t: number, seed: number) {
  g.beginPath(); const n = 46; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; const j = 1 + (hash(i * 7.3 + seed) - .5) * .18 + Math.sin(t * 2 + i) * .02; const x = cx + Math.cos(a) * rx * j, y = cy + Math.sin(a) * ry * j; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath();
}
function genderuwo(g: Ctx, f: Fig, out: FigOut) {
  const h = f.h, t = f.t, br = Math.sin(t * 1.7) * .015; g.save(); g.translate(f.x, f.y); g.scale(f.face, 1); g.fillStyle = P.ink;
  const step = f.act === 'walk' || f.act === 'chase' ? Math.sin(t * 3.2) : 0;
  // kaki
  g.fillRect(-h * .12 + step * h * .03, -h * .3, h * .1, h * .3); g.fillRect(h * .03 - step * h * .03, -h * .3, h * .1, h * .3);
  furPath(g, 0, -h * .55, h * .24, h * .3 * (1 + br), t, 3); g.fill();
  furPath(g, h * .03, -h * .86, h * .11, h * .12, t, 9); g.fill();
  // lengan panjang
  g.strokeStyle = P.ink; g.lineCap = 'round'; g.lineWidth = h * .075; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * h * .17, -h * .72); g.quadraticCurveTo(s * h * .28, -h * .5, s * h * .24 + (f.act === 'chase' ? h * .2 : 0), -h * .25 + Math.sin(t * 1.5 + s) * h * .02); g.stroke(); }
  // mata merah
  const ex = [h * .02, h * .09], ey = -h * .88; for (const x of ex) { glow(g, x, ey, h * .05, '255,40,20', .7); g.fillStyle = '#ff3a20'; g.beginPath(); g.ellipse(x, ey, h * .016, h * .01, 0, 0, 7); g.fill(); }
  out.eyes = ex.map(x => [f.x + x * f.face, f.y + ey]);
  g.restore();
}
function tuyul(g: Ctx, f: Fig) {
  const h = f.h, t = f.t; const run = f.act === 'run' || f.act === 'walk' || f.act === 'chase'; const ph = t * (run ? 11 : 3);
  g.save(); g.translate(f.x, f.y - (run ? Math.abs(Math.sin(ph)) * h * .06 : 0)); g.scale(f.face, 1); const c = LOOK === 'cctv' ? '#b8f0c4' : '#8d9488';
  g.strokeStyle = c; g.fillStyle = c; g.lineCap = 'round'; g.lineWidth = h * .14;
  const s = Math.sin(ph); g.beginPath(); g.moveTo(0, -h * .42); g.lineTo(s * h * .18, 0); g.moveTo(0, -h * .42); g.lineTo(-s * h * .18, 0); g.stroke();
  g.beginPath(); g.ellipse(0, -h * .55, h * .17, h * .2, 0, 0, 7); g.fill();
  g.lineWidth = h * .09; g.beginPath(); g.moveTo(0, -h * .65); g.lineTo(h * .2 - s * h * .1, -h * .45); g.moveTo(0, -h * .65); g.lineTo(-h * .2 + s * h * .1, -h * .45); g.stroke();
  g.beginPath(); g.ellipse(0, -h * .87, h * .2, h * .19, 0, 0, 7); g.fill(); // kepala botak
  g.beginPath(); g.ellipse(-h * .2, -h * .88, h * .07, h * .1, -.3, 0, 7); g.ellipse(h * .2, -h * .88, h * .07, h * .1, .3, 0, 7); g.fill(); // telinga
  g.fillStyle = '#000'; for (const ex of [-.06, .08]) { g.beginPath(); g.ellipse(h * ex, -h * .88, h * .035, h * .045, 0, 0, 7); g.fill(); }
  if (f.act === 'laugh' || run) { g.beginPath(); g.ellipse(h * .02, -h * .79, h * .05, h * .03 + Math.abs(Math.sin(t * 14)) * h * .015, 0, 0, 7); g.fill(); }
  g.restore();
}
function shadowMan(g: Ctx, f: Fig, out: FigOut) {
  const h = f.h, t = f.t; const jit = (noise1(t * 7, 3) - .5) * h * .01; g.save(); g.translate(f.x + jit, f.y); g.scale(f.face, 1);
  glow(g, 0, -h * .5, h * .5, '0,0,0', .6, 'source-over');
  g.fillStyle = '#000'; g.beginPath(); g.moveTo(-h * .06, 0); g.lineTo(-h * .08, -h * .5); g.quadraticCurveTo(-h * .14, -h * .78, -h * .08, -h * .82); g.lineTo(h * .08, -h * .82); g.quadraticCurveTo(h * .14, -h * .78, h * .08, -h * .5); g.lineTo(h * .06, 0); g.fill();
  g.beginPath(); g.ellipse(0, -h * .9, h * .06, h * .085, 0, 0, 7); g.fill();
  g.strokeStyle = '#000'; g.lineWidth = h * .03; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * h * .09, -h * .78); g.quadraticCurveTo(s * h * .14, -h * .55, s * h * .12, -h * .35); g.stroke(); }
  for (const x of [-.022, .022]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(h * x, -h * .9, h * .009, 0, 7); g.fill(); glow(g, h * x, -h * .9, h * .03, '255,255,255', .5); }
  out.eyes = [[f.x - h * .022, f.y - h * .9], [f.x + h * .022, f.y - h * .9]];
  g.restore();
}
function fireball(g: Ctx, f: Fig, out: FigOut, head: boolean) {
  const h = f.h, t = f.t; g.save(); g.translate(f.x, f.y - h * .5); g.scale(f.face, 1);
  const rgb = head ? '120,220,255' : '255,120,30';
  glow(g, 0, 0, h * 2.2, rgb, .45);
  for (let i = 0; i < 9; i++) { const k = ((t * 2.2 + i / 9) % 1); g.fillStyle = head ? `rgba(160,230,255,${(1 - k) * .55})` : `rgba(255,${140 + 80 * (1 - k) | 0},40,${(1 - k) * .7})`; g.beginPath(); g.arc(-k * h * 1.8, Math.sin(i * 2 + t * 6) * h * .2 * k, h * .4 * (1 - k * .7), 0, 7); g.fill(); }
  if (head) { g.fillStyle = '#c9c2b0'; g.beginPath(); g.ellipse(0, 0, h * .32, h * .4, 0, 0, 7); g.fill(); g.fillStyle = '#060606'; g.beginPath(); g.ellipse(-h * .08, -h * .06, h * .42, h * .44, 0, Math.PI * .65, Math.PI * 1.85); g.fill();
    hairCurtain(g, -h * .25, -h * .2, h * .5, h * 1.2, t, 1.5, '#060606', 8); }
  else { g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(0, 0, h * .32, 0, 7); g.fill(); }
  g.fillStyle = '#300'; for (const x of [-.1, .1]) { g.beginPath(); g.ellipse(h * x, -h * .05, h * .05, h * .07, 0, 0, 7); g.fill(); }
  g.beginPath(); g.ellipse(0, h * .15, h * .1, h * .05 + Math.abs(Math.sin(t * 9)) * h * .03, 0, 0, 7); g.fill();
  out.light = { x: f.x, y: f.y - h * .5, r: h * 4, rgb, a: .5 + noise1(t * 9) * .2 };
  g.restore();
}
function nenek(g: Ctx, f: Fig) { // nenek bungkuk berambut putih panjang
  const h = f.h, t = f.t; g.save(); g.translate(f.x, f.y); g.scale(f.face, 1); const c = P.ghost, ink = shade(P.ghost, -.55);
  const step = f.act === 'walk' || f.act === 'chase' ? Math.sin(t * 2.4) : 0;
  g.fillStyle = ink; g.beginPath(); g.moveTo(-h * .14, 0); g.quadraticCurveTo(-h * .2, -h * .45, -h * .05, -h * .7); g.quadraticCurveTo(h * .15, -h * .8, h * .2, -h * .6); g.quadraticCurveTo(h * .18, -h * .3, h * .16, 0); g.fill();
  g.fillStyle = shade(c, -.2); g.beginPath(); g.ellipse(h * .2, -h * .66, h * .07, h * .08, 0, 0, 7); g.fill();
  g.fillStyle = c; hairCurtain(g, h * .17, -h * .74, h * .22, h * .55, t, .3, c, 10);
  g.strokeStyle = ink; g.lineWidth = h * .025; g.beginPath(); g.moveTo(h * .15, -h * .5); g.lineTo(h * .3 + step * h * .02, -h * .35); g.lineTo(h * .3 + step * h * .02, 0); g.stroke();
  g.restore();
}
function suster(g: Ctx, f: Fig) { // suster ngesot: merangkak menyeret badan di lantai
  const h = f.h, t = f.t, s = Math.sin(t * 2.6); g.save(); g.translate(f.x, f.y); g.scale(f.face, 1); const c = P.ghost;
  glow(g, 0, -h * .4, h * 1.2, P.ghostGlow, .2);
  g.fillStyle = c; g.beginPath(); g.moveTo(-h * 1.4, 0); g.quadraticCurveTo(-h * .6, -h * .5, h * .4, -h * .55); g.lineTo(h * .5, -h * .2); g.quadraticCurveTo(-h * .4, 0, -h * 1.4, 0); g.fill();
  g.strokeStyle = c; g.lineWidth = h * .14; g.lineCap = 'round'; g.beginPath(); g.moveTo(h * .35, -h * .45); g.lineTo(h * (.75 + s * .15), -h * .2); g.lineTo(h * (.95 + s * .2), 0); g.stroke();
  g.fillStyle = '#060606'; g.beginPath(); g.ellipse(h * .62, -h * .62, h * .2, h * .22, 0, 0, 7); g.fill(); hairCurtain(g, h * .66, -h * .75, h * .4, h * .65, t, .2, '#060606', 8);
  g.fillStyle = c; g.fillRect(h * .45, -h * .9, h * .3, h * .12); // topi suster
  g.restore();
}
function hands(g: Ctx, f: Fig) { // tangan-tangan muncul dari tanah
  const h = f.h, t = f.t; const k = clamp(f.k ?? 1); g.save(); g.translate(f.x, f.y);
  for (let i = 0; i < 3; i++) { const x = (i - 1) * h * .7, up = clamp(k * 1.4 - i * .2) * h * (.8 + hash(i) * .3), wig = Math.sin(t * 3 + i) * .15;
    g.save(); g.translate(x, 0); g.rotate((i - 1) * .2 + wig); g.fillStyle = P.ghost; g.fillRect(-h * .07, -up, h * .14, up);
    for (let j = 0; j < 4; j++) { g.save(); g.translate(-h * .06 + j * h * .04, -up); g.rotate(-.3 + j * .2 + Math.sin(t * 5 + j) * .2); g.fillRect(-h * .015, -h * .22, h * .03, h * .22); g.restore(); }
    g.restore(); }
  g.fillStyle = P.ground; g.fillRect(-h * 2, 0, h * 4, h * .3); g.restore();
}
function eyes(g: Ctx, f: Fig, out: FigOut) { // pasangan mata dalam gelap, berkedip
  const h = f.h, t = f.t; const pairs = 3; const pts: [number, number][] = [];
  for (let i = 0; i < pairs; i++) { const x = f.x + (hash(i * 3.3 + (f.seed ?? 0)) - .5) * h * 9, y = f.y - h * (1 + hash(i * 7.7) * 3); const op = Math.sin(t * 1.3 + i * 2.1); if (op < -.4) continue; const bl = Math.sin(t * 2 + i * 5) > .95 ? .15 : 1;
    for (const d of [-1, 1]) { glow(g, x + d * h * .22, y, h * .35, LOOK === 'red' ? '255,40,20' : '255,240,180', .35); g.fillStyle = LOOK === 'red' ? '#ff4020' : '#fff6d0'; g.beginPath(); g.ellipse(x + d * h * .22, y, h * .09, h * .05 * bl, 0, 0, 7); g.fill(); pts.push([x + d * h * .22, y]); } }
  out.eyes = pts;
}
function jenglot(g: Ctx, f: Fig) { const h = f.h, t = f.t; g.save(); g.translate(f.x, f.y); g.scale(f.face, 1); g.fillStyle = '#3a2a1c'; g.beginPath(); g.ellipse(0, -h * .4, h * .15, h * .4, Math.sin(t) * .05, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, -h * .88, h * .14, h * .15, 0, 0, 7); g.fill(); hairCurtain(g, 0, -h * .98, h * .35, h * .95, t, .1, '#0b0705', 9); g.fillStyle = '#e8d8a8'; g.beginPath(); g.arc(h * .03, -h * .88, h * .025, 0, 7); g.fill(); g.restore(); }
function pig(g: Ctx, f: Fig) { const h = f.h, t = f.t, s = Math.sin(t * 10); g.save(); g.translate(f.x, f.y - Math.abs(s) * h * .05); g.scale(f.face, 1); g.fillStyle = '#050505'; g.beginPath(); g.ellipse(0, -h * .5, h * .7, h * .36, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(h * .7, -h * .55, h * .3, h * .25, 0, 0, 7); g.fill(); g.fillRect(h * .9, -h * .6, h * .15, h * .16); g.lineWidth = h * .12; g.strokeStyle = '#050505'; for (const x of [-.4, .4]) { g.beginPath(); g.moveTo(h * x, -h * .3); g.lineTo(h * x + s * h * .12, 0); g.stroke(); } g.fillStyle = '#ff3010'; g.beginPath(); g.arc(h * .78, -h * .62, h * .04, 0, 7); g.fill(); glow(g, h * .78, -h * .62, h * .2, '255,50,20', .6); g.restore(); }

// ===================================================================== hewan
function animal(g: Ctx, f: Fig, out: FigOut) {
  const h = f.h, t = f.t, c = P.ink; g.save(); g.translate(f.x, f.y); g.scale(f.face, 1); g.fillStyle = c; g.strokeStyle = c; g.lineCap = 'round';
  switch (f.who) {
    case 'cat': { const walk = f.act === 'walk' || f.act === 'run'; if (walk) { const s = Math.sin(t * 8); g.beginPath(); g.ellipse(0, -h * .55, h * .6, h * .22, 0, 0, 7); g.fill(); g.lineWidth = h * .09; for (const x of [-.4, .4]) { g.beginPath(); g.moveTo(h * x, -h * .45); g.lineTo(h * x + s * h * .15, 0); g.stroke(); } g.beginPath(); g.arc(h * .6, -h * .75, h * .17, 0, 7); g.fill(); g.lineWidth = h * .06; g.beginPath(); g.moveTo(-h * .55, -h * .6); g.quadraticCurveTo(-h * .9, -h * 1, -h * .75, -h * 1.1); g.stroke(); }
      else { g.beginPath(); g.ellipse(0, -h * .35, h * .3, h * .38, 0, 0, 7); g.fill(); g.beginPath(); g.arc(h * .05, -h * .82, h * .2, 0, 7); g.fill(); g.beginPath(); g.moveTo(-h * .12, -h * .95); g.lineTo(-h * .08, -h * 1.12); g.lineTo(h * .02, -h * .98); g.moveTo(h * .1, -h * .98); g.lineTo(h * .2, -h * 1.12); g.lineTo(h * .24, -h * .92); g.fill();
        g.lineWidth = h * .07; g.beginPath(); g.moveTo(-h * .25, -h * .08); g.quadraticCurveTo(-h * .7, -h * .1 + Math.sin(t * 2) * h * .1, -h * .6, -h * .45 + Math.sin(t * 1.7) * h * .15); g.stroke(); }
      const ey = walk ? [[h * .66, -h * .78]] : [[-h * .02, -h * .84], [h * .14, -h * .84]]; const bl = Math.sin(t * 1.1) > .97 ? .1 : 1; for (const [x, y] of ey) { glow(g, x, y, h * .2, '230,255,120', .4); g.fillStyle = '#e8ff8a'; g.beginPath(); g.ellipse(x, y, h * .045, h * .035 * bl, 0, 0, 7); g.fill(); } break; }
    case 'dog': { const howl = f.act === 'howl' || f.act === 'stand'; g.beginPath(); g.ellipse(0, -h * .55, h * .55, h * .22, 0, 0, 7); g.fill(); g.lineWidth = h * .1; for (const x of [-.4, -.25, .3, .45]) { g.beginPath(); g.moveTo(h * x, -h * .45); g.lineTo(h * x, 0); g.stroke(); }
      g.save(); g.translate(h * .45, -h * .7); g.rotate(howl ? -.9 + Math.sin(t * .8) * .1 : 0); g.beginPath(); g.ellipse(h * .15, 0, h * .22, h * .14, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(h * .2, -h * .05); g.lineTo(h * .55, h * .02); g.lineTo(h * .2, h * .1); g.fill(); g.beginPath(); g.moveTo(h * .05, -h * .1); g.lineTo(h * .12, -h * .32); g.lineTo(h * .2, -h * .1); g.fill(); g.restore();
      g.lineWidth = h * .07; g.beginPath(); g.moveTo(-h * .52, -h * .6); g.quadraticCurveTo(-h * .8, -h * .5, -h * .78, -h * .25); g.stroke(); break; }
    case 'crow': case 'crows': { const n = f.who === 'crows' ? 6 : 1; for (let i = 0; i < n; i++) { const fl = f.act === 'fly' || f.who === 'crows'; const x = n > 1 ? (hash(i * 3) - .5) * h * 4 + ((t * 60 + i * 37) % (h * 6)) - h * 3 : 0, y = n > 1 ? -h * (1 + hash(i * 5) * 2) + Math.sin(t * 2 + i) * h * .1 : -h * .3; const s = n > 1 ? h * .25 : h;
      g.save(); g.translate(x, y); if (fl) { const w = Math.sin(t * 12 + i * 2); g.beginPath(); g.ellipse(0, 0, s * .3, s * .1, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-s * .05, 0); g.quadraticCurveTo(-s * .2, -s * .5 * w, -s * .55, -s * .35 * w); g.lineTo(s * .05, 0); g.quadraticCurveTo(s * .25, -s * .5 * w, s * .5, -s * .3 * w); g.fill(); }
      else { g.beginPath(); g.ellipse(0, -s * .45, s * .22, s * .35, -.3, 0, 7); g.fill(); g.beginPath(); g.arc(s * .12, -s * .85, s * .13, 0, 7); g.fill(); const op = f.act === 'laugh' || Math.sin(t * 1.4) > .85 ? .25 : 0; g.beginPath(); g.moveTo(s * .2, -s * .9); g.lineTo(s * .45, -s * .85 - op * s * .3); g.lineTo(s * .2, -s * .8); g.lineTo(s * .45, -s * .8 + op * s * .2); g.fill(); g.beginPath(); g.moveTo(-s * .15, -s * .2); g.lineTo(-s * .45, s * .05); g.lineTo(-s * .1, -s * .1); g.fill(); g.lineWidth = s * .04; g.beginPath(); g.moveTo(0, -s * .1); g.lineTo(0, 0); g.stroke(); g.fillStyle = '#ffeb90'; g.beginPath(); g.arc(s * .16, -s * .88, s * .025, 0, 7); g.fill(); g.fillStyle = c; }
      g.restore(); } break; }
    case 'owl': { g.beginPath(); g.ellipse(0, -h * .45, h * .3, h * .45, 0, 0, 7); g.fill(); const tw = Math.sin(t * .7) > .3 ? Math.sin(t * 2) * .4 : 0; g.save(); g.translate(0, -h * .92); g.scale(Math.cos(tw * 2) * .3 + .7, 1); g.beginPath(); g.ellipse(0, 0, h * .28, h * .24, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-h * .25, -h * .1); g.lineTo(-h * .2, -h * .32); g.lineTo(-h * .08, -h * .18); g.moveTo(h * .25, -h * .1); g.lineTo(h * .2, -h * .32); g.lineTo(h * .08, -h * .18); g.fill();
      const bl = Math.sin(t * .8 + 1) > .95 ? .1 : 1; for (const x of [-.11, .11]) { glow(g, h * x, 0, h * .2, '255,200,60', .45); g.fillStyle = '#ffc840'; g.beginPath(); g.ellipse(h * x, 0, h * .07, h * .07 * bl, 0, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(h * x, 0, h * .03 * bl, 0, 7); g.fill(); } g.restore(); break; }
    case 'bat': case 'bats': { const n = f.who === 'bats' ? 9 : 1; for (let i = 0; i < n; i++) { const s = n > 1 ? h * .22 : h; const x = n > 1 ? ((hash(i) * h * 6 + t * h * (1.5 + hash(i * 2))) % (h * 7)) - h * 3.5 : 0, y = n > 1 ? -h * (.5 + hash(i * 9) * 2.5) + Math.sin(t * 5 + i * 3) * h * .2 : -h * .5; const w = Math.sin(t * 18 + i * 1.7);
      g.save(); g.translate(x, y); g.beginPath(); g.ellipse(0, 0, s * .08, s * .14, 0, 0, 7); g.fill(); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(0, -s * .05); g.quadraticCurveTo(d * s * .3, -s * .35 * w, d * s * .6, -s * .1 * w); g.lineTo(d * s * .45, s * .05); g.lineTo(d * s * .3, -s * .02); g.lineTo(d * s * .15, s * .06); g.fill(); } g.restore(); } break; }
    case 'snake': { const s = t * 3; g.lineWidth = h * .9; g.beginPath(); for (let i = 0; i <= 20; i++) { const x = -h * 6 + i * h * .35, y = -h * .45 + Math.sin(s + i * .7) * h * .6; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.beginPath(); g.ellipse(h * 1.2, -h * .45 + Math.sin(s + 20 * .7) * h * .6, h * .8, h * .55, 0, 0, 7); g.fill(); g.strokeStyle = '#c02020'; g.lineWidth = h * .12; if (Math.sin(t * 6) > 0) { g.beginPath(); g.moveTo(h * 1.9, -h * .45 + Math.sin(s + 14) * h * .6); g.lineTo(h * 2.6, -h * .4); g.stroke(); } break; }
    case 'rat': { const s = Math.sin(t * 16); g.beginPath(); g.ellipse(0, -h * .45, h * 1, h * .45, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(h * .8, -h * .7); g.lineTo(h * 1.6, -h * .35); g.lineTo(h * .8, -h * .2); g.fill(); g.lineWidth = h * .12; g.beginPath(); g.moveTo(-h * .9, -h * .4); g.quadraticCurveTo(-h * 2, -h * .2 + s * h * .3, -h * 2.6, -h * .5); g.stroke(); g.fillStyle = '#ff5040'; g.beginPath(); g.arc(h * 1.1, -h * .55, h * .08, 0, 7); g.fill(); break; }
    case 'spider': { const dy = f.act === 'still' ? 0 : (Math.sin(t * .8) * .5 + .5) * h * 4; g.lineWidth = 1; g.strokeStyle = 'rgba(220,220,220,.5)'; g.beginPath(); g.moveTo(0, -h * 12); g.lineTo(0, -h * 6 + dy); g.stroke(); g.save(); g.translate(0, -h * 6 + dy); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, h * .35, h * .45, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, h * .5, h * .22, 0, 7); g.fill(); g.strokeStyle = c; g.lineWidth = h * .07; for (let i = 0; i < 4; i++) for (const d of [-1, 1]) { const a = -.6 + i * .45 + Math.sin(t * 6 + i) * .08; g.beginPath(); g.moveTo(0, h * .1); g.lineTo(d * h * .7 * Math.cos(a), h * .1 + Math.sin(a) * h * .5 - h * .3); g.lineTo(d * h * 1.05 * Math.cos(a), h * .1 + Math.sin(a) * h * .9 + h * .2); g.stroke(); } g.restore(); break; }
    case 'moth': { const x = Math.sin(t * 1.7) * h * 3, y = -h * 4 + Math.cos(t * 2.3) * h * 1.5, w = Math.abs(Math.sin(t * 22)); g.fillStyle = '#9a8c70'; g.beginPath(); g.ellipse(x - h * .4 * w, y, h * .5 * w + .5, h * .4, 0, 0, 7); g.ellipse(x + h * .4 * w, y, h * .5 * w + .5, h * .4, 0, 0, 7); g.fill(); break; }
    case 'frog': { const j = Math.max(0, Math.sin(t * 2.5)) ; g.translate(0, -j * h * 1.5); g.beginPath(); g.ellipse(0, -h * .4, h * .7, h * .42, 0, 0, 7); g.fill(); for (const x of [-.3, .3]) { g.beginPath(); g.arc(h * x, -h * .8, h * .18, 0, 7); g.fill(); } break; }
  }
  g.restore();
}

/** gambar satu tokoh/makhluk/hewan; mengembalikan titik cahaya (senter/lentera) & mata */
export function drawFig(g: Ctx, f: Fig): FigOut {
  const out: FigOut = {}; const w = f.who;
  if (isHuman(w)) {
    if (f.rim !== false) { g.save(); g.globalAlpha *= .85; human(g, f, P.rim, {}, -f.h * .012 * f.face); human(g, f, P.rim, {}, f.h * .008); g.restore(); }
    human(g, f, P.ink, out); return out;
  }
  switch (w) {
    case 'kuntilanak': kunti(g, f, out, 'kunti'); break; case 'sundel': kunti(g, f, out, 'sundel'); break; case 'noni': kunti(g, f, out, 'noni'); break;
    case 'ghost-kid': kunti(g, f, out, 'kid'); break; case 'wewe': kunti(g, f, out, 'wewe'); break;
    case 'pocong': pocong(g, f); break; case 'genderuwo': genderuwo(g, f, out); break; case 'tuyul': tuyul(g, f); break; case 'shadow': shadowMan(g, f, out); break;
    case 'banaspati': fireball(g, f, out, false); break; case 'leak': case 'kepala': fireball(g, f, out, true); break; case 'nenek': nenek(g, f); break; case 'suster': suster(g, f); break;
    case 'hands': hands(g, f); break; case 'eyes': eyes(g, f, out); break; case 'jenglot': jenglot(g, f); break; case 'babi-ngepet': pig(g, f); break;
    default: if (isAnimal(w)) animal(g, f, out);
  }
  return out;
}
