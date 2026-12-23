/**
 * Kesehatan — tokoh tampak depan yang bisa "tembus pandang" (xray): kerangka, organ, pembuluh, dan zat yang mengalir
 * (asap rokok, gula, lemak, alkohol, air, oksigen, obat, virus…) dari mulut/hidung menuju organ sasaran.
 * Organ punya keadaan (strain, damage, smoke, inflame, fat, block, stone, heal, strong, weak, shrink, sugar) dan
 * wajah lucu di tampilan toon. Satu adegan bisa: orang merokok → tubuhnya menjadi tembus → asap mengalir ke paru
 * lalu ke jantung → jantung berdetak kencang lalu terluka, semuanya di satu bingkai.
 */
import { Ctx, LK, PL, LW, paint, stroke, limb, E, R, Pp, Blob, Arc, heartPath, dot, clamp, ease, easeOut, lerp, hash, noise1, shade, alpha, mix, rnd, glow } from './kit';

// ======================================================================= tokoh
export const WHOS = ['man', 'woman', 'hijab', 'boy', 'girl', 'teen', 'elder', 'granny', 'doctor', 'doctor-w', 'nurse', 'fat', 'athlete', 'office', 'pregnant', 'worker', 'baby'] as const;
export type Who = typeof WHOS[number];
interface WhoDef { hs: number; head: number; hair: string; top: string; bottom: string; skin: number; coat?: 'doctor' | 'nurse'; tie?: string; wide?: number; belly?: number; hunch?: number; hairCol?: string; sleeve?: 'short' | 'long'; shoe?: string; helmet?: boolean }
export const WHO_DEF: Record<Who, WhoDef> = {
  man: { hs: 1, head: 1, hair: 'short', top: '#4f7cff', bottom: '#2d3a55', skin: 1, sleeve: 'short' },
  woman: { hs: .95, head: 1, hair: 'long', top: '#ff8a5c', bottom: '#3f4a6e', skin: 0, sleeve: 'short' },
  hijab: { hs: .95, head: 1, hair: 'hijab', top: '#7a5cc8', bottom: '#3a3358', skin: 1, sleeve: 'long', hairCol: '#4fb6a8' },
  boy: { hs: .66, head: 1.25, hair: 'short', top: '#ffcc3d', bottom: '#3c6ad8', skin: 2, sleeve: 'short' },
  girl: { hs: .64, head: 1.25, hair: 'pony', top: '#ff6fa3', bottom: '#5b4fc8', skin: 1, sleeve: 'short' },
  teen: { hs: .88, head: 1.08, hair: 'quiff', top: '#2fbf8f', bottom: '#2b3445', skin: 2, sleeve: 'short' },
  elder: { hs: .93, head: 1, hair: 'gray', top: '#8a6a4f', bottom: '#4a4034', skin: 2, hunch: .06, sleeve: 'long' },
  granny: { hs: .88, head: 1, hair: 'bun', top: '#b05a7a', bottom: '#5a4050', skin: 1, hunch: .05, hairCol: '#d8d8d8', sleeve: 'long' },
  doctor: { hs: 1, head: 1, hair: 'short', top: '#7fc8ff', bottom: '#2d3a55', skin: 0, coat: 'doctor', sleeve: 'long' },
  'doctor-w': { hs: .95, head: 1, hair: 'bun', top: '#ffb3c6', bottom: '#2d3a55', skin: 1, coat: 'doctor', sleeve: 'long', hairCol: '#3a2a22' },
  nurse: { hs: .95, head: 1, hair: 'hijab', top: '#5fd0c0', bottom: '#5fd0c0', skin: 1, coat: 'nurse', sleeve: 'short', hairCol: '#ffffff' },
  fat: { hs: .98, head: 1.02, hair: 'short', top: '#e8545c', bottom: '#3a3a48', skin: 1, wide: 1.55, belly: .07, sleeve: 'short' },
  athlete: { hs: 1.02, head: .97, hair: 'quiff', top: '#ff4d4d', bottom: '#1f2a44', skin: 3, sleeve: 'none' as any, shoe: '#ffffff' },
  office: { hs: 1, head: 1, hair: 'short', top: '#f4f6fb', bottom: '#2b3040', skin: 0, tie: '#d6402f', sleeve: 'long' },
  pregnant: { hs: .95, head: 1, hair: 'long', top: '#ffb35c', bottom: '#5a4a6e', skin: 1, belly: .1, sleeve: 'short' },
  worker: { hs: 1, head: 1, hair: 'short', top: '#ff9a1f', bottom: '#3d4a5a', skin: 3, helmet: true, sleeve: 'long' },
  baby: { hs: .4, head: 1.55, hair: 'baby', top: '#ffe08a', bottom: '#ffe08a', skin: 0, sleeve: 'short' },
};
export const SKINS = ['#f6d0b0', '#eab48e', '#d49a72', '#a86e4a'];
/** variasi per video (plan.vseed): warna baju/kerudung & kulit tokoh biasa berganti tiap video, tetap sama dalam satu video */
let WV = 0; const WCACHE = new Map<string, WhoDef>();
export function setWhoVar(seed: number) { if (seed !== WV) { WV = seed >>> 0; WCACHE.clear(); } }
const V_TOP = ['#4f7cff', '#ff8a5c', '#7a5cc8', '#2fbf8f', '#ff6fa3', '#ffcc3d', '#e8545c', '#5fb0d8', '#9a6ad8', '#f29a3a', '#3aa88a', '#d85a8a'];
const V_BOT = ['#2d3a55', '#3f4a6e', '#3a3358', '#2b3445', '#4a4034', '#3c6ad8', '#5a4a6e', '#2f4a4a'];
const V_HIJ = ['#4fb6a8', '#e88aa8', '#8aa8e8', '#e8b85a', '#a88ad8', '#d8d0c0', '#5ab8e0'];
const CASUAL = new Set(['man', 'woman', 'hijab', 'boy', 'girl', 'teen', 'elder', 'granny', 'fat', 'pregnant', 'baby']);
function whoDef(who: string): WhoDef {
  const d = (WHO_DEF as any)[who] ? WHO_DEF[who as Who] : WHO_DEF.man; if (!WV || !CASUAL.has(who)) return d;
  let c = WCACHE.get(who); if (c) return c;
  let h = WV ^ 0x9e3779b9; for (const ch of who) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const R = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 1000) / 1000;
  c = { ...d, top: V_TOP[Math.floor(R() * V_TOP.length)], skin: Math.floor(R() * 4) };
  c.bottom = who === 'baby' ? c.top : V_BOT[Math.floor(R() * V_BOT.length)];
  if (d.hair === 'hijab') c.hairCol = V_HIJ[Math.floor(R() * V_HIJ.length)];
  WCACHE.set(who, c); return c;
}
export const HAIRC = ['#2a1d17', '#3a2618', '#1d1a1a', '#4a3020'];

export const ACTS = ['stand', 'idle', 'talk', 'smoke', 'vape', 'eat', 'drink', 'cough', 'sneeze', 'yawn', 'phone', 'laptop', 'sit', 'walk', 'run', 'jump', 'lift', 'stretch', 'pain', 'stress', 'dizzy', 'cheer', 'wave', 'point', 'wash', 'brush', 'fever', 'tired', 'sleep', 'meditate', 'weigh', 'scratch', 'breathe', 'hold', 'faint', 'hot', 'cold', 'inject', 'pray', 'cry', 'thumbs', 'measure', 'pill', 'sad', 'insomnia', 'listen', 'stagger', 'clutch', 'collapse', 'senam', 'look', 'stetho', 'tensi', 'syringe', 'give', 'receive', 'usg', 'dentist', 'ahh', 'comfort', 'push', 'stretcher', 'nod'] as const;
export type Act = typeof ACTS[number];
const SEATED = new Set(['laptop', 'sit', 'meditate']);
export const isSeated = (a: string) => SEATED.has(a);

// ======================================================================= anatomi (satuan = tinggi badan, kaki di 0)
export const ORGANS = ['brain', 'eye', 'mouth', 'teeth', 'throat', 'lungs', 'heart', 'liver', 'stomach', 'pancreas', 'kidney', 'intestine', 'bladder', 'vessel', 'bone', 'joint', 'skin', 'muscle', 'spine', 'nose', 'ear', 'uterus', 'blood', 'gall', 'thyroid'] as const;
export type Organ = typeof ORGANS[number];
/** titik organ relatif ke pusat badan [x, y, ukuran] */
export const ANAT: Record<string, [number, number, number]> = {
  brain: [0, -.875, .062], eye: [.034, -.858, .014], mouth: [0, -.805, .02], teeth: [0, -.806, .018], nose: [0, -.83, .012], ear: [.09, -.85, .016], throat: [0, -.73, .02], thyroid: [0, -.735, .016],
  lungs: [0, -.615, .095], heart: [.016, -.6, .036], liver: [-.045, -.522, .05], gall: [-.03, -.505, .012], stomach: [.045, -.508, .04], pancreas: [.01, -.488, .03], kidney: [0, -.478, .05],
  intestine: [0, -.45, .06], bladder: [0, -.405, .022], uterus: [0, -.43, .04], spine: [0, -.55, .16], bone: [-.065, -.12, .1], joint: [.066, -.21, .03], vessel: [.02, -.58, .05], muscle: [.13, -.6, .05], skin: [.11, -.52, .05], blood: [.02, -.58, .05],
};
export const ORGAN_LABEL: Record<string, string> = { brain: 'OTAK', eye: 'MATA', mouth: 'MULUT', teeth: 'GIGI', nose: 'HIDUNG', ear: 'TELINGA', throat: 'TENGGOROKAN', thyroid: 'TIROID', lungs: 'PARU-PARU', heart: 'JANTUNG', liver: 'HATI', gall: 'EMPEDU', stomach: 'LAMBUNG', pancreas: 'PANKREAS', kidney: 'GINJAL', intestine: 'USUS', bladder: 'KANDUNG KEMIH', uterus: 'RAHIM', spine: 'TULANG BELAKANG', bone: 'TULANG', joint: 'SENDI', vessel: 'PEMBULUH DARAH', muscle: 'OTOT', skin: 'KULIT', blood: 'DARAH' };

export const STATES = ['normal', 'strain', 'damage', 'smoke', 'inflame', 'fat', 'block', 'stone', 'heal', 'strong', 'weak', 'shrink', 'sugar', 'infect'] as const;
export type OState = typeof STATES[number];
export const SUBS = ['smoke', 'vapor', 'tar', 'sugar', 'fat', 'salt', 'alcohol', 'water', 'oxygen', 'nutrient', 'vitamin', 'medicine', 'virus', 'bacteria', 'caffeine', 'toxin', 'blood', 'calcium', 'protein', 'fiber', 'insulin', 'microplastic'] as const;
export type Sub = typeof SUBS[number];

// ======================================================================= organ (berdiri sendiri; dipakai di badan & close-up)
export interface OrganSt { state?: OState; k?: number; t: number; face?: boolean; hi?: boolean; beat?: number; mood?: string; a?: number; seed?: number }
export const ORGAN_COL: Record<string, string> = { brain: '#ff9fb8', heart: '#ff4d6a', lungs: '#ff8fa3', liver: '#b8473f', gall: '#5fae4a', stomach: '#ff9d7a', pancreas: '#ffc27a', kidney: '#c4504c', intestine: '#ffb3a0', bladder: '#ffd36b', uterus: '#ff9fbf', eye: '#ffffff', teeth: '#fffdf3', throat: '#ff8f8f', thyroid: '#ff9a7a', vessel: '#e0344c', bone: '#f3ead2', joint: '#f3ead2', spine: '#f3ead2', skin: '#f0b896', muscle: '#e0505a', nose: '#f0b896', ear: '#f0b896', mouth: '#e05a6a', blood: '#d41f3a' };
const STATE_TINT: Partial<Record<OState, string>> = { damage: '#5a3a36', smoke: '#2c2a2e', inflame: '#ff3b1f', fat: '#f2c94c', heal: '#ff7b93', weak: '#d8c0c4', sugar: '#f4f0e6', infect: '#7ab840', stone: '#8a8070' };

/** detak jantung: 0..1 tekanan saat ini */
export function beatAt(t: number, bpm: number) { const p = (t * bpm / 60) % 1; return Math.max(0, Math.exp(-p * 14) - .02) + Math.max(0, Math.exp(-Math.abs(p - .22) * 18) * .55); }
export function bpmOf(id: string, st?: OState, k = 1) { if (id !== 'heart') return 0; const base = 72; if (st === 'strain') return lerp(base, 160, k); if (st === 'weak' || st === 'damage') return lerp(base, 50, k * .6); if (st === 'strong' || st === 'heal') return 64; return base; }

/** warna organ sesuai keadaan */
export function organColor(id: string, state: OState | undefined, k: number) { return colOf(id, { state, k, t: 0 }); }
function colOf(id: string, st: OrganSt) { const base = ORGAN_COL[id] ?? '#ff8fa3'; const s = st.state ?? 'normal', k = clamp(st.k ?? 1); const tint = STATE_TINT[s]; if (!tint) return base; return mix(base, tint, s === 'heal' ? k * .5 : s === 'inflame' ? k * .45 : s === 'weak' ? k * .55 : k * .62); }

/** gambar satu organ di (x,y), s ≈ jari-jari (px) */
export function drawOrgan(g: Ctx, id: string, x: number, y: number, s: number, st: OrganSt) {
  const state = st.state ?? 'normal', k = clamp(st.k ?? 1), t = st.t; const col = colOf(id, st); const hi = !!st.hi; const seed = st.seed ?? 3;
  const bpm = bpmOf(id, state, k); const bt = id === 'heart' ? beatAt(t, bpm) * (state === 'weak' ? .5 : 1) : 0;
  g.save(); if (st.a != null) g.globalAlpha *= st.a; g.translate(x, y);
  // getaran saat bekerja keras
  if (state === 'strain') { g.translate((hash(Math.floor(t * 30)) - .5) * s * .05 * k, (hash(Math.floor(t * 30) + 5) - .5) * s * .05 * k); }
  if (state === 'shrink') g.scale(1 - .3 * k, 1 - .3 * k);
  if (state === 'strong') g.scale(1 + .08 * k, 1 + .08 * k);
  // cahaya keadaan
  if (state === 'inflame' && LK !== 'sketch') glow(g, 0, 0, s * 1.8, '255,70,30', .35 * k * (.7 + .3 * Math.sin(t * 6)));
  if (state === 'heal' || state === 'strong') glow(g, 0, 0, s * 1.9, LK === 'holo' ? '60,255,160' : '120,255,170', .3 * k);
  if (hi && LK !== 'holo') glow(g, 0, 0, s * 1.7, PL.hi, .22);
  const P = (f: (q: Ctx) => void, c = col, o: any = {}) => paint(g, f, c, { hi, ...o });
  switch (id) {
    case 'heart': { const sc = 1 + bt * .12; g.save(); g.scale(sc, sc);
      // pembuluh atas
      P(Pp([-s * .2, -s * .55, -s * .22, -s * 1.05, -s * .02, -s * 1.05, 0, -s * .5]), shade(col, -.15)); P(Pp([s * .1, -s * .55, s * .16, -s * 1.0, s * .38, -s * 1.0, s * .32, -s * .5]), '#5a8cff');
      P(q => { q.beginPath(); q.moveTo(0, s * .95); q.bezierCurveTo(-s * 1.15, s * .3, -s * .95, -s * .75, -s * .15, -s * .55); q.quadraticCurveTo(s * .2, -s * .8, s * .5, -s * .55); q.bezierCurveTo(s * 1.0, -s * .2, s * .75, s * .55, 0, s * .95); q.closePath(); });
      if (LK !== 'holo') { dot(g, -s * .4, -s * .3, s * .14, '#ffffff', .4); }
      // pembuluh koroner
      stroke(g, q => { q.beginPath(); q.moveTo(-s * .1, -s * .45); q.quadraticCurveTo(-s * .3, s * .1, -s * .05, s * .6); q.moveTo(s * .15, -s * .4); q.quadraticCurveTo(s * .45, 0, s * .3, s * .45); }, shade(col, -.35), s * .06, .7);
      if (state === 'block') { const bx = -s * .2, by = s * .05; dot(g, bx, by, s * .14 * k, '#f2c94c'); if (Math.sin(t * 8) > 0) dot(g, bx, by, s * .2 * k, `rgba(${PL.hi},.5)`); }
      g.restore(); break; }
    case 'lungs': { const br = Math.sin(t * (state === 'strain' ? 5 : 1.8)) * .04; for (const sd of [-1, 1]) { g.save(); g.scale(1 + br, 1 + br);
        P(Blob([sd * s * .12, -s * .62, sd * s * .55, -s * .5, sd * s * .72, s * .1, sd * s * .62, s * .7, sd * s * .3, s * .75, sd * s * .12, s * .3]));
        // bronkus
        stroke(g, q => { q.beginPath(); q.moveTo(0, -s * .75); q.lineTo(sd * s * .22, -s * .3); q.lineTo(sd * s * .4, 0); q.moveTo(sd * s * .22, -s * .3); q.lineTo(sd * s * .42, -s * .35); q.moveTo(sd * s * .32, -s * .12); q.lineTo(sd * s * .3, s * .3); }, shade(col, -.3), s * .04, .6); g.restore(); }
      stroke(g, q => { q.beginPath(); q.moveTo(0, -s * 1.05); q.lineTo(0, -s * .75); }, '#f0d0d6', s * .1, .9); break; }
    case 'brain': { P(Blob([-s * .95, s * .1, -s * .8, -s * .55, -s * .25, -s * .85, s * .35, -s * .82, s * .9, -s * .4, s * .95, s * .2, s * .55, s * .55, -s * .4, s * .6]));
      stroke(g, q => { q.beginPath(); for (let i = 0; i < 6; i++) { const a = -2.6 + i * .45; q.moveTo(Math.cos(a) * s * .3, Math.sin(a) * s * .25); q.quadraticCurveTo(Math.cos(a) * s * .7, Math.sin(a) * s * .55 + s * .1, Math.cos(a + .2) * s * .78, Math.sin(a + .2) * s * .55); } q.moveTo(0, -s * .8); q.quadraticCurveTo(s * .08, -s * .2, 0, s * .4); }, shade(col, -.25), s * .05, .7);
      P(E(s * .35, s * .62, s * .32, s * .2), shade(col, -.1)); break; }
    case 'liver': P(Blob([-s * 1.0, -s * .2, -s * .4, -s * .55, s * .5, -s * .5, s * .95, -s * .25, s * .2, s * .4, -s * .7, s * .35])); stroke(g, q => { q.beginPath(); q.moveTo(-s * .1, -s * .5); q.lineTo(s * .05, s * .3); }, shade(col, -.3), s * .04, .5); break;
    case 'gall': P(E(0, 0, s * .55, s * .8, .3)); break;
    case 'stomach': P(q => { q.beginPath(); q.moveTo(-s * .4, -s * 1.0); q.quadraticCurveTo(-s * .35, -s * .5, -s * .6, -s * .2); q.quadraticCurveTo(-s * 1.0, s * .7, s * .1, s * .85); q.quadraticCurveTo(s * 1.0, s * .9, s * .95, s * .05); q.quadraticCurveTo(s * .9, -s * .65, s * .2, -s * .55); q.quadraticCurveTo(-s * .05, -s * .5, -s * .1, -s * 1.0); q.closePath(); }); break;
    case 'pancreas': P(Blob([-s * 1.0, s * .1, -s * .6, -s * .3, s * .2, -s * .25, s * 1.0, -s * .1, s * .8, s * .2, 0, s * .2])); break;
    case 'kidney': for (const sd of [-1, 1]) { P(Blob([sd * s * .5, -s * .5, sd * s * .9, -s * .3, sd * s * .9, s * .3, sd * s * .55, s * .5, sd * s * .35, s * .15, sd * s * .4, -s * .1])); stroke(g, q => { q.beginPath(); q.moveTo(sd * s * .38, s * .05); q.quadraticCurveTo(sd * s * .15, s * .4, sd * s * .05, s * 1.0); }, '#ffe08a', s * .06, .8); } break;
    case 'intestine': { P(E(0, 0, s, s * .72), shade(col, -.05)); stroke(g, q => { q.beginPath(); for (let i = 0; i < 5; i++) { const yy = -s * .5 + i * s * .25; q.moveTo(-s * .75, yy); for (let x = -s * .75; x <= s * .75; x += s * .1) q.lineTo(x, yy + Math.sin(x / s * 9 + i) * s * .06); } }, shade(col, -.3), s * .06, .75); break; }
    case 'bladder': P(Blob([0, -s * .9, s * .8, -s * .2, s * .5, s * .7, -s * .5, s * .7, -s * .8, -s * .2])); break;
    case 'uterus': P(Blob([0, -s * .6, s * .75, -s * .4, s * .35, s * .7, -s * .35, s * .7, -s * .75, -s * .4])); break;
    case 'eye': { P(E(0, 0, s, s * .62), '#ffffff'); P(E(0, 0, s * .45, s * .45), state === 'damage' || state === 'inflame' ? '#c0503a' : '#5a8a4a'); dot(g, 0, 0, s * .2, '#111'); dot(g, -s * .15, -s * .15, s * .08, '#fff');
      if (state === 'inflame' || state === 'strain') stroke(g, q => { q.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.05; q.moveTo(Math.cos(a) * s * .95, Math.sin(a) * s * .55); q.lineTo(Math.cos(a) * s * .55, Math.sin(a) * s * .35); } }, '#e0344c', s * .05, k); break; }
    case 'teeth': case 'mouth': { P(R(-s, -s * .5, s * 2, s, s * .4), '#e05a6a'); for (let i = 0; i < 5; i++) { const decay = state === 'damage' && hash(i + seed) < .5 * k + .2; P(R(-s * .85 + i * s * .34, -s * .45, s * .3, s * .42, s * .08), decay ? mix('#fffdf3', '#6a5030', k) : '#fffdf3', { lw: .6 }); } break; }
    case 'throat': case 'thyroid': P(R(-s * .35, -s, s * .7, s * 2, s * .3)); if (id === 'thyroid') P(Blob([-s * .9, 0, -s * .3, -s * .4, 0, -s * .1, s * .3, -s * .4, s * .9, 0, s * .4, s * .45, -s * .4, s * .45]), '#ff9a7a'); break;
    case 'vessel': case 'blood': { // penampang pembuluh darah: dinding, plak kuning menebal, lumen menyempit, sel darah berputar
      const lum = state === 'block' || state === 'fat' ? 1 - .65 * k : 1; P(E(0, 0, s, s), '#c02a40'); P(E(0, 0, s * .82, s * .82), lum < 1 ? '#f2c94c' : '#ff6a80', { lw: .5 });
      if (lum < 1) { P(E(0, 0, s * .8 * lum, s * .8 * lum), '#ff6a80', { lw: .5 }); for (let i = 0; i < 7; i++) { const a = i * .9; dot(g, Math.cos(a) * s * (.8 * lum + .82) / 2, Math.sin(a) * s * (.8 * lum + .82) / 2, s * .05, '#ffe9a0'); } }
      for (let i = 0; i < 5; i++) { const a = t * (2.4 * lum + .3) + i * 1.257, r = s * .45 * lum; P(E(Math.cos(a) * r, Math.sin(a) * r, s * .15 * Math.max(.4, lum), s * .1 * Math.max(.4, lum), a), '#e0203a', { lw: .4 }); } break; }
    case 'bone': case 'spine': { if (id === 'spine') { for (let i = 0; i < 8; i++) P(R(-s * .2, -s + i * s * .26, s * .4, s * .2, s * .06), colOf('bone', st), { lw: .6 }); break; }
      P(q => { q.beginPath(); q.moveTo(-s * .12, -s * .8); q.lineTo(-s * .12, s * .8); q.lineTo(s * .12, s * .8); q.lineTo(s * .12, -s * .8); q.closePath(); }); for (const yy of [-1, 1]) { P(E(-s * .16, yy * s * .85, s * .16, s * .14)); P(E(s * .16, yy * s * .85, s * .16, s * .14)); }
      if (state === 'weak' || state === 'damage') { const r = rnd(seed); for (let i = 0; i < 14 * k; i++) dot(g, (r() - .5) * s * .2, (r() - .5) * s * 1.5, s * .03, '#b0a080', .8); if (state === 'damage') stroke(g, q => { q.beginPath(); q.moveTo(-s * .12, -s * .05); q.lineTo(0, s * .05); q.lineTo(s * .12, -s * .08); }, '#3a2a20', s * .03, k); } break; }
    case 'joint': { P(R(-s * .3, -s * 1.6, s * .6, s * 1.3, s * .2), colOf('bone', st)); P(R(-s * .3, s * .3, s * .6, s * 1.3, s * .2), colOf('bone', st)); P(E(0, -s * .25, s * .55, s * .4), '#d8ecff', { a: .8 }); P(E(0, s * .25, s * .5, s * .35), colOf('bone', st)); break; }
    case 'muscle': P(Blob([-s * .5, -s, s * .5, -s, s * .8, 0, s * .45, s, -s * .45, s, -s * .8, 0])); stroke(g, q => { q.beginPath(); for (let i = -2; i <= 2; i++) { q.moveTo(i * s * .15, -s * .85); q.quadraticCurveTo(i * s * .25, 0, i * s * .15, s * .85); } }, shade(col, -.25), s * .04, .6); break;
    case 'skin': { P(R(-s, -s * .6, s * 2, s * 1.2, s * .2), '#f0b896'); P(R(-s, -s * .6, s * 2, s * .25, s * .1), '#e8a07c', { lw: .5 }); if (state === 'damage' || state === 'inflame') { const r = rnd(seed); for (let i = 0; i < 8 * k + 1; i++) dot(g, (r() - .5) * s * 1.6, (r() - .5) * s * .8, s * (.06 + r() * .08), state === 'inflame' ? '#e0344c' : '#8a5a40', .7); } break; }
    case 'nose': P(Blob([0, -s, s * .5, s * .4, 0, s * .6, -s * .5, s * .4])); break;
    case 'ear': P(Blob([0, -s, s * .7, -s * .4, s * .5, s * .7, 0, s * .9, -s * .2, 0])); break;
    default: P(E(0, 0, s, s * .8));
  }
  // lapisan keadaan
  if (!['eye', 'teeth', 'mouth', 'vessel', 'blood', 'skin', 'bone', 'spine', 'joint'].includes(id)) {
    const r = rnd(seed + 11);
    if (state === 'damage' || state === 'smoke') { const n = Math.floor(5 + k * 9); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() * s * .6; const rr = s * (.08 + r() * .14) * clamp(k * 1.6 - i / n * .6); dot(g, Math.cos(a) * d, Math.sin(a) * d * .8, rr, state === 'smoke' ? '#141214' : '#4a2420', LK === 'holo' ? .5 : .75); }
      if (state === 'damage') stroke(g, q => { q.beginPath(); q.moveTo(-s * .3, -s * .3); q.lineTo(-s * .05, -s * .05); q.lineTo(-s * .2, s * .15); q.lineTo(s * .1, s * .35); }, LK === 'holo' ? `rgb(${PL.hi})` : '#2a0a0a', s * .05, k); }
    if (state === 'fat' || state === 'sugar') { const n = Math.floor(3 + k * 10); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() * s * .65; const rr = s * (.08 + r() * .1) * clamp(k * 1.5 - i / n * .5); if (state === 'fat') paint(g, E(Math.cos(a) * d, Math.sin(a) * d * .8, rr, rr * .85), '#ffd54a', { lw: .4 }); else paint(g, R(Math.cos(a) * d - rr / 2, Math.sin(a) * d * .8 - rr / 2, rr, rr, rr * .2), '#ffffff', { lw: .4 }); } }
    if (state === 'stone') for (let i = 0; i < 4; i++) paint(g, Blob([0, -1, .9, -.3, .6, .8, -.6, .7, -.9, -.2].map((v, j) => v * s * .16 * clamp(k * 2 - i * .3) + (j % 2 ? (r() - .5) * s * .6 : (r() - .5) * s * .8))), '#8a8070', { lw: .5 });
    if (state === 'infect') { const n = Math.floor(2 + k * 6); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() * s * .6; drawGerm(g, 'virus', Math.cos(a) * d, Math.sin(a) * d, s * .13, t + i); } }
    if (state === 'block' && id !== 'heart') dot(g, 0, 0, s * .25 * k, '#f2c94c', .8);
  }
  // wajah (toon)
  if (st.face && LK !== 'holo') { const fy = id === 'lungs' ? s * .05 : id === 'kidney' ? -s * .05 : id === 'heart' ? s * .05 : 0; const fs = id === 'lungs' || id === 'kidney' ? s * .5 : s * .62;
    if (id === 'lungs' || id === 'kidney') { for (const sd of [-1, 1]) organFace(g, sd * s * .42, fy, fs * .7, st.mood ?? moodOf(state, k), t, seed + sd); } else organFace(g, 0, fy, fs, st.mood ?? moodOf(state, k), t, seed); }
  // keringat & uap
  if (state === 'strain' && st.face && LK !== 'holo') for (let i = 0; i < 3; i++) { const p = ((t * .9 + i * .33) % 1); paint(g, q => { const xx = s * (.75 + i * .12), yy = -s * .5 + p * s * .9; q.beginPath(); q.moveTo(xx, yy - s * .14); q.quadraticCurveTo(xx + s * .1, yy, xx, yy + s * .05); q.quadraticCurveTo(xx - s * .1, yy, xx, yy - s * .14); }, '#8fd8ff', { lw: .5, a: 1 - p }); }
  if (state === 'heal' && k > .2) for (let i = 0; i < 4; i++) { const a = t * 1.5 + i * 1.57; sparkle(g, Math.cos(a) * s * 1.2, Math.sin(a) * s * 1.0, s * .14 * (.6 + .4 * Math.sin(t * 5 + i)), LK === 'holo' ? '#3cffa0' : '#ffd23f'); }
  g.restore();
}
export function moodOf(s: OState, k: number) { if (k < .15) return 'happy'; return s === 'strain' ? 'tired' : s === 'damage' || s === 'smoke' ? 'sick' : s === 'inflame' ? 'angry' : s === 'heal' || s === 'strong' ? 'happy' : s === 'fat' || s === 'sugar' || s === 'block' || s === 'stone' ? 'worried' : s === 'weak' || s === 'shrink' ? 'sad' : s === 'infect' ? 'sick' : 'happy'; }
/** wajah lucu organ */
export function organFace(g: Ctx, x: number, y: number, s: number, mood: string, t: number, seed = 1) {
  const ink = PL.ink; const blink = ((t + hash(seed) * 3) % 3.4) < .12; g.save(); g.translate(x, y);
  const ex = s * .32, ey = -s * .12, er = s * .16;
  for (const sd of [-1, 1]) { const cx = sd * ex;
    if (blink || mood === 'happy-closed') { stroke(g, q => { q.beginPath(); q.arc(cx, ey, er * .8, Math.PI * 1.1, Math.PI * 1.9); }, ink, s * .07); continue; }
    if (mood === 'sick') { stroke(g, q => { q.beginPath(); q.moveTo(cx - er, ey - er); q.lineTo(cx + er, ey + er); q.moveTo(cx + er, ey - er); q.lineTo(cx - er, ey + er); }, ink, s * .07); continue; }
    paint(g, E(cx, ey, er, er * 1.15), '#ffffff', { lw: .5 }); dot(g, cx + s * .03, ey + s * .03, er * .55, ink); dot(g, cx + s * .06, ey - s * .02, er * .2, '#fff');
    if (mood === 'tired') { paint(g, q => { q.beginPath(); q.ellipse(cx, ey, er * 1.05, er * 1.2, 0, Math.PI, 0); q.closePath(); }, '#e6a0b0', { lw: .5 }); }
    if (mood === 'angry') stroke(g, q => { q.beginPath(); q.moveTo(cx - sd * er * 1.2, ey - er * 1.6); q.lineTo(cx + sd * er * .6, ey - er * 1.0); }, ink, s * .07);
    if (mood === 'worried' || mood === 'sad') stroke(g, q => { q.beginPath(); q.moveTo(cx - sd * er * 1.0, ey - er * 1.0); q.lineTo(cx + sd * er * .8, ey - er * 1.6); }, ink, s * .06); }
  // pipi
  if (mood === 'happy' || mood === 'proud') { dot(g, -s * .5, s * .1, s * .1, '#ff9fb2', .8); dot(g, s * .5, s * .1, s * .1, '#ff9fb2', .8); }
  const my = s * .2;
  if (mood === 'happy' || mood === 'proud') paint(g, q => { q.beginPath(); q.arc(0, my - s * .04, s * .17, 0, Math.PI); q.closePath(); }, '#7a2a3a', { lw: .5 });
  else if (mood === 'sick' || mood === 'sad') stroke(g, q => { q.beginPath(); q.arc(0, my + s * .12, s * .14, Math.PI * 1.15, Math.PI * 1.85); }, ink, s * .06);
  else if (mood === 'tired') paint(g, E(0, my + s * .03, s * .1, s * .13 + Math.sin(t * 5) * s * .02), '#7a2a3a', { lw: .5 });
  else if (mood === 'angry') paint(g, R(-s * .16, my - s * .02, s * .32, s * .1, s * .04), '#ffffff', { lw: .5 });
  else stroke(g, q => { q.beginPath(); q.moveTo(-s * .12, my + s * .02); q.quadraticCurveTo(0, my + s * .06, s * .12, my); }, ink, s * .06);
  if (mood === 'sad' || mood === 'sick') { const p = (t * .7) % 1; paint(g, E(-ex, ey + er + p * s * .5, s * .05, s * .08), '#8fd8ff', { lw: .4, a: 1 - p }); }
  g.restore();
}
export function sparkle(g: Ctx, x: number, y: number, s: number, col: string) { paint(g, q => { q.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * .32 : s; const a = i * Math.PI / 4 - Math.PI / 2; q.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } q.closePath(); }, col, { lw: .4 }); }

/** kuman/virus kecil (dipakai juga di dunia mikro) */
export function drawGerm(g: Ctx, kind: string, x: number, y: number, s: number, t: number) {
  g.save(); g.translate(x, y); g.rotate(t * .6);
  if (kind === 'bacteria') { g.rotate(Math.sin(t) * .4); paint(g, R(-s * 1.2, -s * .45, s * 2.4, s * .9, s * .45), '#a46ad8', { lw: .5 }); for (let i = 0; i < 6; i++) stroke(g, q => { q.beginPath(); const xx = -s * 1.1 + i * s * .44; q.moveTo(xx, s * .4); q.quadraticCurveTo(xx + Math.sin(t * 6 + i) * s * .2, s * .8, xx, s * 1.0); }, '#a46ad8', s * .08); }
  else { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; stroke(g, q => { q.beginPath(); q.moveTo(Math.cos(a) * s * .8, Math.sin(a) * s * .8); q.lineTo(Math.cos(a) * s * 1.25, Math.sin(a) * s * 1.25); }, '#5fc23a', s * .12); dot(g, Math.cos(a) * s * 1.3, Math.sin(a) * s * 1.3, s * .14, '#b6ff6a'); }
    paint(g, E(0, 0, s * .85, s * .85), '#7ad84a', { lw: .5 }); dot(g, s * .2, -s * .15, s * .16, '#3d8f1c', .6); dot(g, -s * .25, s * .2, s * .12, '#3d8f1c', .6); }
  g.restore();
}

// ======================================================================= zat (partikel)
export function drawSub(g: Ctx, sub: string, x: number, y: number, s: number, t: number, a = 1, seed = 0) {
  if (a <= 0) return; g.save(); g.globalAlpha *= a; g.translate(x, y);
  switch (sub) {
    case 'smoke': case 'vapor': { const c = sub === 'smoke' ? (LK === 'holo' ? 'rgba(200,200,210,' : 'rgba(150,150,158,') : 'rgba(235,240,255,'; const r = s * (1 + .3 * Math.sin(t * 3 + seed)); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, c + '.75)'); gr.addColorStop(1, c + '0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); break; }
    case 'tar': dot(g, 0, 0, s * .55, '#2a1a10'); break;
    case 'sugar': g.rotate(seed + t); paint(g, R(-s * .45, -s * .45, s * .9, s * .9, s * .12), '#ffffff', { lw: .4 }); break;
    case 'salt': g.rotate(seed); paint(g, Pp([0, -s * .5, s * .4, 0, 0, s * .5, -s * .4, 0]), '#f4f8ff', { lw: .4 }); break;
    case 'fat': paint(g, E(0, 0, s * .55, s * .45), '#ffd54a', { lw: .4 }); break;
    case 'alcohol': paint(g, q => { q.beginPath(); q.moveTo(0, -s * .6); q.quadraticCurveTo(s * .45, 0, 0, s * .4); q.quadraticCurveTo(-s * .45, 0, 0, -s * .6); }, '#a05ad8', { lw: .4 }); break;
    case 'water': paint(g, q => { q.beginPath(); q.moveTo(0, -s * .6); q.quadraticCurveTo(s * .45, 0, 0, s * .4); q.quadraticCurveTo(-s * .45, 0, 0, -s * .6); }, '#4fb8ff', { lw: .4 }); break;
    case 'oxygen': paint(g, E(0, 0, s * .45, s * .45), '#9fe0ff', { lw: .4 }); dot(g, -s * .12, -s * .12, s * .12, '#fff', .8); break;
    case 'nutrient': case 'fiber': paint(g, E(0, 0, s * .42, s * .42), sub === 'fiber' ? '#8ac24a' : '#5ad86a', { lw: .4 }); break;
    case 'vitamin': paint(g, E(0, 0, s * .45, s * .45), '#ffa53a', { lw: .4 }); dot(g, 0, 0, s * .15, '#fff3a0'); break;
    case 'calcium': paint(g, E(0, 0, s * .42, s * .42), '#f4f0e0', { lw: .4 }); break;
    case 'protein': g.rotate(seed); paint(g, Pp([-s * .5, 0, -s * .2, -s * .3, s * .2, -s * .3, s * .5, 0, s * .2, s * .3, -s * .2, s * .3]), '#ff9a6a', { lw: .4 }); break;
    case 'medicine': g.rotate(seed + t * .5); paint(g, R(-s * .6, -s * .25, s * .6, s * .5, s * .25), '#ff4d6a', { lw: .4 }); paint(g, R(0, -s * .25, s * .6, s * .5, s * .25), '#ffffff', { lw: .4 }); break;
    case 'insulin': paint(g, E(0, 0, s * .4, s * .4), '#7affd8', { lw: .4 }); break;
    case 'virus': drawGerm(g, 'virus', 0, 0, s * .5, t + seed); break;
    case 'bacteria': drawGerm(g, 'bacteria', 0, 0, s * .4, t + seed); break;
    case 'caffeine': paint(g, E(0, 0, s * .5, s * .35, .6), '#6a3a1a', { lw: .4 }); break;
    case 'toxin': paint(g, E(0, 0, s * .45, s * .45), '#7a8a2a', { lw: .4 }); dot(g, 0, 0, s * .2, '#2a3a0a'); break;
    case 'microplastic': g.rotate(seed); paint(g, Pp([-s * .4, -s * .2, s * .3, -s * .35, s * .45, s * .2, -s * .2, s * .35]), ['#4fb8ff', '#ff5c7a', '#ffd23f'][Math.floor(hash(seed) * 3)], { lw: .4 }); break;
    case 'blood': dot(g, 0, 0, s * .45, '#d41f3a'); break;
    default: dot(g, 0, 0, s * .4, '#ffffff');
  }
  g.restore();
}
/** jalur zat di badan (satuan tinggi), dari pintu masuk ke organ sasaran */
export function routeOf(sub: string, organ: string): number[] {
  const air = ['smoke', 'vapor', 'tar', 'oxygen', 'virus', 'microplastic'].includes(sub) && sub !== 'medicine';
  const mouth = [0, -.805], throat = [0, -.72], lungC = [.04, -.62], heart = [.016, -.6], stomach = [.045, -.508], intest = [0, -.45];
  const pts: number[][] = [mouth, throat];
  if (air) { pts.push([0, -.67], lungC); if (organ !== 'lungs' && organ !== 'throat' && organ !== 'nose' && organ !== 'mouth') pts.push(heart); }
  else { pts.push([.005, -.62], stomach); if (!['stomach', 'throat', 'mouth', 'teeth'].includes(organ)) pts.push(intest, [.02, -.52], heart); }
  const tgt = ANAT[organ]; const last = pts[pts.length - 1];
  if (tgt && !['lungs', 'stomach', 'heart', 'mouth', 'throat', 'teeth'].includes(organ)) { if (organ === 'brain' || organ === 'eye') pts.push([.012, -.72]); if (organ === 'bone' || organ === 'joint') pts.push([.04, -.4]); pts.push([tgt[0], tgt[1]]); }
  else if (organ === 'heart' && last !== heart) pts.push(heart);
  if (organ === 'mouth' || organ === 'teeth') return [0, -.84, 0, -.805, .01, -.8];
  return pts.flat();
}
/** titik pada polyline (satuan) di posisi u 0..1 */
export function along(pts: number[], u: number): [number, number] {
  const n = pts.length / 2; const L: number[] = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]));
  const d = clamp(u) * L[n - 1]; let i = 1; while (i < n - 1 && L[i] < d) i++; const f = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
  return [lerp(pts[i * 2 - 2], pts[i * 2], f), lerp(pts[i * 2 - 1], pts[i * 2 + 1], f)];
}

// ======================================================================= gambar tokoh
export interface FlowSpec { sub: string; organ: string; at: number; dur?: number }
export interface FigSpec {
  who: string; act: string; x: number; y: number; h: number; t: number; k?: number; face?: number; seed?: number;
  /** 0..1 tembus pandang */ xray?: number; organ?: string; state?: OState; sk?: number; organs?: string[]; flow?: FlowSpec | null; mood?: string; hold?: string; walkDx?: number; mask?: boolean; lie?: boolean; tAbs?: number; /** sasaran tangan (satuan badan, relatif kaki, arah hadap) untuk interaksi */ reach?: [number, number];
  /** penggambar benda pegangan dari luar (props) */ drawHeld?: (g: Ctx, id: string, x: number, y: number, s: number, ang: number) => void;
}
export interface FigOut { head: [number, number]; mouth: [number, number]; hand: [number, number]; organ?: [number, number, number]; organs: Record<string, [number, number, number]>; top: number; puffs: { x: number; y: number; t0: number }[] }

function ik(sx: number, sy: number, tx: number, ty: number, L1: number, L2: number, bend: number): [number, number] {
  let dx = tx - sx, dy = ty - sy; let d = Math.hypot(dx, dy); const mx = L1 + L2 - 1e-3; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; } d = Math.max(d, Math.abs(L1 - L2) + 1e-3);
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)); const th = Math.atan2(dy, dx) + bend * a; return [sx + Math.cos(th) * L1, sy + Math.sin(th) * L1];
}
export interface Pose { hands: [[number, number], [number, number]]; feet: [[number, number], [number, number]]; knees?: [[number, number], [number, number]]; lean: number; bob: number; headTilt: number; seat: number; mouth: number; eyes: string; brow: number; heldAt?: number; held?: string; heldAng?: number; dx?: number; sway?: number }

/** pose per gerak; satuan badan, kaki di 0, hasil relatif pusat badan */
export function poseOf(act: string, t: number, k: number, organ?: string, seed = 0, reach?: [number, number]): Pose {
  const P: Pose = { hands: [[-.16, -.42], [.16, -.42]], feet: [[-.07, 0], [.07, 0]], lean: 0, bob: 0, headTilt: 0, seat: 0, mouth: 0, eyes: 'open', brow: 0 };
  const sw = Math.sin(t * 1.6 + seed) * .006; P.hands[0][1] += sw; P.hands[1][1] -= sw;
  const cyc = (per: number, off = 0) => ((t + off) % per) / per;
  const org = ANAT[organ ?? ''] ?? ANAT.heart;
  const RC = reach ?? [.3, -.6]; const reachTo = (tx: number, ty: number): [number, number] => { const sx = .12, sy = -.68; const dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy), m = .315; return d > m ? [sx + dx * m / d, sy + dy * m / d] : [tx, ty]; };
  switch (act) {
    case 'stetho': P.hands[1] = reachTo(RC[0], RC[1]); P.hands[0] = [-.1, -.5]; P.eyes = 'down'; P.headTilt = .1; P.lean = .05; break;
    case 'tensi': P.hands[1] = reachTo(RC[0], RC[1]); P.hands[0] = [.05, -.5 - Math.max(0, Math.sin(t * 5)) * .02]; P.eyes = 'down'; P.headTilt = .08; break;
    case 'syringe': case 'usg': case 'dentist': P.hands[1] = reachTo(RC[0], RC[1]); P.hands[0] = [-.08, -.48]; P.eyes = 'down'; P.headTilt = .06; P.lean = .04; break;
    case 'give': { const g2 = ease(clamp(k * 2.2)); const hh = reachTo(RC[0], RC[1]); P.hands[1] = [lerp(.14, hh[0], g2), lerp(-.5, hh[1], g2)]; P.held = 'obat'; P.mouth = Math.abs(Math.sin(t * 8)) * .4; break; }
    case 'receive': { const g2 = ease(clamp(k * 2.2 - .2)); P.hands[1] = [lerp(.14, .27, g2), lerp(-.44, -.52, g2)]; P.mouth = .2; break; }
    case 'comfort': P.hands[1] = reachTo(RC[0], RC[1]); P.headTilt = .1 + Math.sin(t * 1.5) * .03; P.mouth = Math.abs(Math.sin(t * 7)) * .35; break;
    case 'push': { const h1 = reachTo(RC[0], RC[1]); P.hands = [[h1[0] - .04, h1[1] + .01], h1]; P.lean = .1; const a = Math.sin(t * 4.2 + seed); P.feet = [[-.07, -Math.max(0, a) * .03], [.07, -Math.max(0, -a) * .03]]; P.knees = [[-.07, -.21 - Math.max(0, a) * .035], [.07, -.21 - Math.max(0, -a) * .035]]; P.brow = .6; break; }
    case 'ahh': P.seat = 1; P.mouth = .95; P.headTilt = -.14; P.hands = [[-.11, -.32], [.11, -.32]]; P.eyes = 'half'; break;
    case 'look': P.hands[1] = [.07, -.9]; P.headTilt = -.04; P.eyes = 'open'; P.lean = -.02; break;
    case 'senam': { const c = Math.sin(t * 3.2 + seed); P.hands = [[-.22, -.62 - .38 * Math.max(0, c)], [.22, -.62 - .38 * Math.max(0, -c)]]; P.feet = [[-.1 - Math.max(0, c) * .04, 0], [.1 + Math.max(0, -c) * .04, 0]]; P.bob = Math.abs(c) * .012; P.mouth = .3; P.eyes = 'happy'; break; }
    case 'stagger': { const a = Math.sin(t * 3 + seed); P.feet = [[-.08, -Math.max(0, a) * .025], [.08, -Math.max(0, -a) * .025]]; P.sway = Math.sin(t * 1.7) * .11; P.hands = [[-.22, -.5 + a * .05], [.22, -.5 - a * .05]]; P.eyes = 'spiral'; P.mouth = .25; break; }
    case 'clutch': P.hands = [[.03, -.6], [-.02, -.62]]; P.lean = .12; P.brow = 1; P.eyes = 'squint'; P.mouth = .45; P.sway = Math.sin(t * 3) * .02; break;
    case 'collapse': { const f1 = ease(clamp((k - .3) / .22)); P.hands = [[.03, -.6], [-.02, -.62]]; P.brow = 1; P.mouth = .45; P.lean = .12 * (1 - f1); P.eyes = f1 > .9 ? 'shut' : f1 > 0 ? 'spiral' : 'squint'; P.sway = -f1 * 1.5 + (f1 === 0 ? Math.sin(t * 3) * .02 : 0); if (f1 > .5) P.hands = [[-.13, -.36], [.13, -.36]]; break; }
    case 'sad': P.hands = [[-.12, -.38], [.12, -.38]]; P.headTilt = .24; P.eyes = 'down'; P.lean = .05; P.brow = .5; P.bob = Math.sin(t * .9) * .003; break;
    case 'insomnia': { P.hands = [[-.13, -.36], [.13, -.36]]; const bl = ((t + seed) % 3.1) < .14; P.eyes = bl ? 'shut' : 'open'; P.brow = .7; break; }
    case 'stretcher': P.hands = [[-.13, -.36], [.13, -.36]]; P.eyes = 'shut'; P.brow = .6; break;
    case 'listen': case 'nod': P.hands = [[-.05, -.5], [.05, -.5]]; P.headTilt = .05 + Math.max(0, Math.sin(t * 2.4)) * .08; break;
    case 'talk': { const g2 = Math.sin(t * 3.1); P.hands[1] = [.17 + g2 * .02, -.52 - Math.abs(g2) * .05]; P.mouth = Math.abs(Math.sin(t * 9)) * .7; break; }
    case 'smoke': case 'vape': { const c = cyc(4.2, seed); const up = c < .32 ? ease(c / .12) : c < .42 ? 1 - ease((c - .32) / .1) : 0; P.hands[1] = [lerp(.16, .03, up), lerp(-.5, -.795, up)]; P.held = act === 'vape' ? 'vape' : 'rokok'; P.heldAng = lerp(.3, -1.2, up); P.mouth = c > .42 && c < .62 ? .5 : 0; P.eyes = up > .5 ? 'half' : 'open'; break; }
    case 'eat': { const c = cyc(2.2, seed); const up = c < .4 ? ease(c / .2) : 1 - ease((c - .4) / .25); P.hands[1] = [lerp(.13, .02, up), lerp(-.5, -.8, up)]; P.hands[0] = [-.1, -.5]; P.held = 'sendok'; P.mouth = up > .7 ? .6 : Math.abs(Math.sin(t * 8)) * .3 * (c > .6 ? 1 : 0); break; }
    case 'drink': { const c = cyc(3.4, seed); const up = c < .5 ? ease(c / .2) : 1 - ease((c - .5) / .2); P.hands[1] = [lerp(.14, .03, up), lerp(-.52, -.8, up)]; P.held = 'gelas'; P.heldAng = -up * .9; P.headTilt = -up * .12; break; }
    case 'cough': { const c = cyc(1.6, seed); const j = c < .15 ? Math.sin(c / .15 * Math.PI) : 0; P.hands[1] = [.03, -.79]; P.lean = j * .1; P.bob = j * .015; P.mouth = j > .3 ? .8 : .2; P.eyes = j > .3 ? 'shut' : 'half'; P.brow = 1; break; }
    case 'sneeze': { const c = cyc(3, seed); const b = c < .5 ? c / .5 : 0; const j = c >= .5 && c < .6 ? 1 : 0; P.headTilt = b * -.12 + j * .18; P.lean = j * .12; P.mouth = b * .6 + j; P.eyes = j || b > .6 ? 'shut' : 'open'; P.hands[1] = [.05, -.76]; break; }
    case 'yawn': { const c = cyc(3.5, seed); const y2 = Math.sin(clamp(c / .6) * Math.PI); P.mouth = y2; P.hands[1] = [lerp(.16, .04, y2), lerp(-.42, -.79, y2)]; P.eyes = y2 > .3 ? 'shut' : 'half'; break; }
    case 'phone': P.hands = [[-.035, -.56], [.035, -.56]]; P.held = 'hp'; P.headTilt = .16; P.eyes = 'down'; break;
    case 'laptop': P.seat = 1; P.hands = [[-.07 + Math.sin(t * 14) * .005, -.42], [.07 + Math.sin(t * 13 + 1) * .005, -.42]]; P.eyes = 'down'; P.headTilt = .06; break;
    case 'sit': P.seat = 1; P.hands = [[-.11, -.32], [.11, -.32]]; break;
    case 'sleep': P.hands = [[-.13, -.36], [.13, -.36]]; P.eyes = 'shut'; P.bob = 0; break;
    case 'meditate': P.seat = 2; P.hands = [[-.14, -.26], [.14, -.26]]; P.eyes = 'shut'; break;
    case 'walk': case 'run': { const f = act === 'run' ? 7 : 4.2; const a = Math.sin(t * f + seed); const amp = act === 'run' ? .055 : .03; P.feet = [[-.07, -Math.max(0, a) * amp], [.07, -Math.max(0, -a) * amp]]; P.knees = [[-.07, -.21 - Math.max(0, a) * amp * 1.2], [.07, -.21 - Math.max(0, -a) * amp * 1.2]]; P.hands = [[-.17, -.44 - a * (act === 'run' ? .1 : .04)], [.17, -.44 + a * (act === 'run' ? .1 : .04)]]; P.bob = Math.abs(Math.sin(t * f + seed)) * (act === 'run' ? .02 : .01); if (act === 'run') { P.hands = [[-.18, -.5 - a * .1], [.18, -.5 + a * .1]]; P.mouth = .4; } break; }
    case 'jump': { const c = cyc(1, seed); const up = Math.sin(c * Math.PI); P.bob = up * .06; P.hands = [[lerp(-.16, -.22, up), lerp(-.42, -.95, up)], [lerp(.16, .22, up), lerp(-.42, -.95, up)]]; P.feet = [[lerp(-.07, -.15, up), 0], [lerp(.07, .15, up), 0]]; P.mouth = .3; break; }
    case 'lift': { const c = cyc(2.2, seed); const up = c < .5 ? ease(c / .5) : 1 - ease((c - .5) / .5); P.hands = [[-.2, lerp(-.66, -1.0, up)], [.2, lerp(-.66, -1.0, up)]]; P.held = 'barbel'; P.brow = up; P.mouth = up > .6 ? .3 : 0; break; }
    case 'stretch': { const s2 = Math.sin(t * 1.3); P.hands = [[-.06 + s2 * .03, -1.02], [.06 + s2 * .03, -1.02]]; P.lean = s2 * .05; P.eyes = 'shut'; break; }
    case 'pain': { const ox = org[0] * .9, oy = clamp(org[1], -.88, -.3); P.hands = [[ox - .03, oy + .01], [ox + .04, oy - .01]]; if (oy < -.78) P.hands = [[-.09, oy], [.09, oy]]; P.lean = .05 + Math.sin(t * 2) * .01; P.brow = 1; P.eyes = 'squint'; P.mouth = .25; P.headTilt = .05; break; }
    case 'stress': { P.hands = [[-.1, -.9], [.1, -.9]]; P.headTilt = Math.sin(t * 5) * .05; P.brow = 1; P.eyes = 'squint'; P.mouth = .2; break; }
    case 'dizzy': { P.sway = Math.sin(t * 2.2) * .07; P.eyes = 'spiral'; P.hands[1] = [.06, -.88]; break; }
    case 'cheer': { const b = Math.abs(Math.sin(t * 4)); P.hands = [[-.2, -.98 - b * .03], [.2, -.98 - b * .03]]; P.bob = b * .02; P.mouth = .7; P.eyes = 'happy'; break; }
    case 'thumbs': P.hands[1] = [.13, -.66]; P.held = 'jempol'; P.mouth = .5; P.eyes = 'happy'; break;
    case 'wave': P.hands[1] = [.2 + Math.sin(t * 7) * .035, -.92]; P.mouth = .4; P.eyes = 'happy'; break;
    case 'point': P.hands[1] = [.3, -.74 + Math.sin(t * 2) * .01]; P.held = 'tunjuk'; P.mouth = Math.abs(Math.sin(t * 8)) * .5; break;
    case 'wash': { const r = Math.sin(t * 9) * .02; P.hands = [[-.02 + r, -.5], [.02 - r, -.52]]; P.held = 'busa'; P.eyes = 'down'; P.headTilt = .08; break; }
    case 'brush': P.hands[1] = [.02 + Math.sin(t * 12) * .02, -.8]; P.held = 'sikat-gigi'; P.mouth = .35; break;
    case 'fever': P.hands[1] = [.02, -.93]; P.eyes = 'half'; P.brow = 1; P.held = 'termometer'; P.mouth = .1; break;
    case 'measure': P.hands = [[-.08, -.5], [.03, -.52]]; P.held = 'tensimeter'; P.eyes = 'down'; break;
    case 'pill': { const c = cyc(3, seed); const up = c < .4 ? ease(c / .2) : 1 - ease((c - .4) / .2); P.hands[1] = [lerp(.14, .02, up), lerp(-.5, -.8, up)]; P.held = 'pil'; P.hands[0] = [-.13, -.5]; break; }
    case 'tired': P.hands = [[-.15, -.38], [.15, -.38]]; P.lean = .06; P.headTilt = .12; P.eyes = 'half'; P.bob = .01; break;
    case 'weigh': P.hands = [[-.17, -.44], [.17, -.44]]; P.eyes = 'down'; P.headTilt = .1; break;
    case 'scratch': P.hands = [[-.13, -.55], [-.06 + Math.sin(t * 14) * .015, -.58]]; P.brow = 1; P.eyes = 'squint'; break;
    case 'breathe': { const b = (Math.sin(t * 1.6) + 1) / 2; P.hands = [[-.18 - b * .04, -.46 - b * .03], [.18 + b * .04, -.46 - b * .03]]; P.eyes = 'shut'; P.bob = -b * .008; P.headTilt = -b * .06; break; }
    case 'hold': P.hands[1] = [.11, -.56]; break;
    case 'hot': P.hands[1] = [.06 + Math.sin(t * 10) * .03, -.82]; P.held = 'kipas'; P.eyes = 'half'; P.mouth = .3; break;
    case 'cold': P.hands = [[.1, -.6], [-.1, -.6]]; P.sway = Math.sin(t * 30) * .004; P.eyes = 'squint'; break;
    case 'inject': P.hands = [[-.3, -.6], [.15, -.42]]; P.eyes = 'shut'; P.brow = 1; break;
    case 'pray': P.hands = [[-.015, -.64], [.015, -.64]]; P.eyes = 'shut'; break;
    case 'cry': P.hands = [[-.05, -.84], [.05, -.84]]; P.eyes = 'cry'; P.brow = 1; P.mouth = .3; break;
    case 'faint': { P.sway = ease(clamp(k * 1.4)) * 1.35; P.eyes = 'spiral'; break; }
    case 'idle': P.headTilt = Math.sin(t * .7) * .03; break;
  }
  return P;
}

/** mulut bicara (dipakai bila act=talk/point) */
export let TALK = 0;
export function setTalk(v: number) { TALK = v; }

/** janin meringkuk di dalam kantung ketuban (ibu hamil, tembus pandang) */
function drawFetus(g: Ctx, x: number, y: number, s: number, t: number) {
  paint(g, E(x, y, s, s * .9), '#ffe3d6', { lw: .6, a: .95 }); paint(g, E(x, y, s * .86, s * .76), '#ffd0bf', { lw: 0, noStroke: true, a: .6 });
  const b = Math.sin(t * 1.3) * s * .02; g.save(); g.translate(x, y + b);
  paint(g, q => { q.beginPath(); q.moveTo(-s * .05, -s * .2); q.quadraticCurveTo(s * .55, -s * .25, s * .45, s * .3); q.quadraticCurveTo(s * .2, s * .62, -s * .25, s * .45); q.quadraticCurveTo(-s * .45, s * .2, -s * .05, -s * .2); q.closePath(); }, '#ffb39c', { lw: .6 });
  paint(g, E(-s * .18, -s * .32, s * .3, s * .28), '#ffb39c', { lw: .6 }); dot(g, -s * .27, -s * .33, s * .03, '#8a4a3a');
  stroke(g, q => { q.beginPath(); q.moveTo(s * .05, s * .05); q.quadraticCurveTo(-s * .12, s * .12, -s * .1, -s * .05); q.moveTo(s * .3, s * .38); q.quadraticCurveTo(s * .05, s * .5, -s * .1, s * .35); }, '#e8937a', s * .07);
  stroke(g, q => { q.beginPath(); q.moveTo(s * .15, s * .2); q.quadraticCurveTo(s * .6, s * .5, s * .7, s * .85); }, '#e07a8a', s * .05, .8); g.restore();
  const hb = (t * 2.3) % 1; if (hb < .2) dot(g, x + s * .1, y + s * .02, s * .05 * (1 + hb * 3), '#ff4d6a', .8 - hb * 3);
}
const HEADORG = new Set(['brain', 'eye', 'teeth', 'mouth', 'nose', 'ear']);
export function drawFigure(g: Ctx, f: FigSpec): FigOut {
  const W = whoDef(f.who); const h = f.h; const t = f.t; const k = f.k ?? 1; const sd = f.seed ?? 0;
  const P = poseOf(f.act, t, k, f.organ, sd, f.reach); if (TALK > 0 && (f.act === 'talk' || f.act === 'point' || f.act === 'stand' || f.act === 'idle')) P.mouth = Math.max(P.mouth, TALK);
  const u = h; const hd = W.head; const wide = W.wide ?? 1; const hunch = W.hunch ?? 0;
  const skin = SKINS[(W.skin + sd) % 4] ?? SKINS[1]; const hairC = W.hairCol ?? HAIRC[sd % 4]; const xr = clamp(f.xray ?? 0); const holo = LK === 'holo';
  const out: FigOut = { head: [0, 0], mouth: [0, 0], hand: [0, 0], organs: {}, top: 0, puffs: [] };
  g.save(); g.translate(f.x, f.y); if (f.face && f.face < 0) g.scale(-1, 1);
  if (P.sway) { if (f.act === 'collapse' || f.act === 'faint') g.translate(0, -u * .13 * clamp(Math.abs(P.sway) / 1.4)); g.rotate(P.sway); }
  if (f.lie) g.rotate(-Math.PI / 2);
  const seatDrop = P.seat === 1 ? .2 : P.seat === 2 ? .3 : 0; const by = -P.bob * u + seatDrop * u;
  // koordinat badan → layar lokal
  const X = (v: number) => v * u, Y = (v: number) => v * u + by;
  const xa = holo ? 1 : 1 - xr * .9; // tembus pandang: baju memudar, tubuh jadi kaca bercahaya
  const ghost = (pts: number[], w: number, inner = .7, rim = 1) => { if (xr <= .01 || holo) return; const sk2 = LK === 'sketch'; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const path = () => { g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); };
    path(); g.strokeStyle = sk2 ? `rgba(214,64,47,${.8 * xr * rim})` : `rgba(110,215,255,${.9 * xr * rim})`; g.lineWidth = w + u * .01; g.stroke();
    path(); g.strokeStyle = sk2 ? `rgba(255,250,240,${inner * xr})` : `rgba(222,243,255,${inner * xr})`; g.lineWidth = w; g.stroke();
    path(); g.strokeStyle = sk2 ? `rgba(120,110,90,${.7 * xr * rim})` : `rgba(255,255,255,${.95 * xr * rim})`; g.lineWidth = w * .26; g.stroke(); g.restore(); };
  const hip: [number, number] = [0, -.43], neck = -.735 + hunch * .3; const shY = -.705 + hunch * .5; const shX = .12 * (wide > 1 ? 1.15 : 1);
  const lean = P.lean + hunch; const leanX = (y: number) => (y - hip[1]) * -lean * .0 + (hip[1] - y) * lean * .45; // condong ke depan = turun sedikit (tampak depan)
  const legW = u * .06 * Math.min(1.4, wide), armW = u * .048 * Math.min(1.3, wide * .9 + .1);
  // ---------- kaki
  g.save(); g.globalAlpha *= xa;
  const pants = W.bottom; const shoe = W.shoe ?? '#2b2b33';
  if (P.seat === 2) { // bersila
    paint(g, E(X(0), Y(-.24), X(.2 * wide), Y(-.06) - Y(0) + u * .04), pants); g.restore(); g.save(); ghost([X(-.15 * wide), Y(-.24), X(.15 * wide), Y(-.24)], u * .09); }
  else if (P.seat === 1) { for (const s of [-1, 1]) { const hx = s * .06 * wide; paint(g, E(X(hx), Y(-.25), u * .055 * wide, u * .06), pants); limb(g, [X(hx), Y(-.22), X(hx * 1.05), Y(-.02) - seatDrop * u], pants, legW); paint(g, E(X(hx * 1.05), -u * .01 + 0, u * .045, u * .022), shoe); } g.restore(); g.save(); for (const s of [-1, 1]) { const hx = s * .06 * wide; ghost([X(hx), Y(-.22), X(hx * 1.05), Y(-.02) - seatDrop * u], legW); } }
  else for (const s of [0, 1]) { const sx = s ? 1 : -1; const fx = P.feet[s][0] * (wide > 1 ? 1.2 : 1), fy = P.feet[s][1]; const kn = P.knees?.[s] ?? [sx * .066 * (wide > 1 ? 1.2 : 1), -.21];
      limb(g, [X(sx * .06 * wide), Y(-.42), X(kn[0]), Y(kn[1]), X(fx), Y(fy - .03)], pants, legW);
      if (f.who === 'athlete' || W.sleeve === 'short' && f.who.match(/boy|girl/)) limb(g, [X(kn[0]), Y(kn[1] + .03), X(fx), Y(fy - .03)], skin, legW * .9);
      paint(g, E(X(fx + sx * .012), Y(fy - .015), u * .045, u * .022), shoe); }
  g.restore();
  if (P.seat !== 1 && P.seat !== 2) for (const s of [0, 1]) { const sx = s ? 1 : -1; const fx = P.feet[s][0] * (wide > 1 ? 1.2 : 1), fy = P.feet[s][1]; const kn = P.knees?.[s] ?? [sx * .066 * (wide > 1 ? 1.2 : 1), -.21]; ghost([X(sx * .06 * wide), Y(-.42), X(kn[0]), Y(kn[1]), X(fx), Y(fy - .03)], legW); }
  // ---------- badan
  const torso = (q: Ctx) => { const w0 = shX * wide, w1 = .1 * wide + (W.belly ?? 0) * .4; q.beginPath(); q.moveTo(X(-w0 * .85), Y(shY)); q.quadraticCurveTo(X(-w0), Y(shY), X(-w0 * 1.02), Y(shY + .05));
    q.lineTo(X(-w1), Y(-.44)); q.quadraticCurveTo(X(0), Y(-.4), X(w1), Y(-.44)); q.lineTo(X(w0 * 1.02), Y(shY + .05)); q.quadraticCurveTo(X(w0), Y(shY), X(w0 * .85), Y(shY)); q.closePath(); };
  g.save(); g.globalAlpha *= xa; paint(g, torso, W.top);
  if (W.belly) paint(g, E(X(0), Y(-.5), X(.1 * wide + W.belly), u * (.09 + W.belly * .5)), W.top, { lw: .9 });
  if (W.tie) { paint(g, Pp([X(-.012), Y(neck + .02), X(.012), Y(neck + .02), X(.02), Y(-.5), X(0), Y(-.47), X(-.02), Y(-.5)]), W.tie, { lw: .6 }); }
  if (W.coat === 'doctor') { for (const s of [-1, 1]) paint(g, Pp([X(s * .03), Y(shY), X(s * shX * wide * 1.06), Y(shY + .04), X(s * .115 * wide), Y(-.3), X(s * .03), Y(-.3)]), '#ffffff', { lw: .8 }); stroke(g, q => { q.beginPath(); q.moveTo(X(-.05), Y(shY + .01)); q.quadraticCurveTo(X(-.06), Y(-.55), X(0), Y(-.54)); q.quadraticCurveTo(X(.06), Y(-.55), X(.05), Y(shY + .01)); }, '#33454f', u * .009); dot(g, X(0), Y(-.535), u * .012, '#9fb0b8'); }
  if (W.coat === 'nurse') paint(g, R(X(-.03), Y(-.66), u * .06, u * .02, 2), '#ff4d6a', { lw: .4 });
  if (f.who === 'athlete') stroke(g, q => { q.beginPath(); q.moveTo(X(-.07), Y(shY)); q.lineTo(X(-.05), Y(-.6)); q.moveTo(X(.07), Y(shY)); q.lineTo(X(.05), Y(-.6)); }, '#ffffff', u * .008);
  g.restore();
  // ---------- tembus pandang: isi badan
  const organPos = (id: string): [number, number, number] => { const a = ANAT[id] ?? ANAT.heart; return [X(a[0] * (id === 'lungs' || id === 'kidney' ? 1 : 1)), Y(a[1]), a[2] * u]; };
  for (const id of Object.keys(ANAT)) out.organs[id] = organPos(id);
  const showIn = holo ? Math.max(.55, xr) : xr;
  if (showIn > .01) {
    g.save(); g.globalAlpha *= showIn;
    // siluet dalam
    if (!holo) { g.save(); torso(g); const gr = g.createLinearGradient(0, Y(shY), 0, Y(-.42)); if (LK === 'sketch') { gr.addColorStop(0, 'rgba(255,246,236,.92)'); gr.addColorStop(1, 'rgba(255,240,228,.92)'); } else { gr.addColorStop(0, 'rgba(214,240,255,.93)'); gr.addColorStop(1, 'rgba(190,226,252,.93)'); } g.fillStyle = gr; g.fill(); torso(g); g.strokeStyle = LK === 'sketch' ? 'rgba(214,64,47,.8)' : 'rgba(110,215,255,.95)'; g.lineWidth = u * .012; g.stroke(); g.restore(); }
    const S = (id: string) => (f.organs?.includes(id) || id === f.organ);
    // kerangka (iga & tulang belakang)
    stroke(g, q => { q.beginPath(); q.moveTo(X(0), Y(neck)); q.lineTo(X(0), Y(-.43)); for (let i = 0; i < 6; i++) { const yy = -.67 + i * .028; q.moveTo(X(0), Y(yy)); q.quadraticCurveTo(X(.1 * wide), Y(yy - .01), X(.095 * wide), Y(yy + .03)); q.moveTo(X(0), Y(yy)); q.quadraticCurveTo(X(-.1 * wide), Y(yy - .01), X(-.095 * wide), Y(yy + .03)); } }, LK === 'sketch' ? '#b0a890' : '#e8eef5', u * .007, .55);
    // pembuluh utama
    stroke(g, q => { q.beginPath(); q.moveTo(X(.016), Y(-.63)); q.quadraticCurveTo(X(.03), Y(-.7), X(0), Y(-.66)); q.lineTo(X(0), Y(-.42)); q.lineTo(X(-.05), Y(-.3)); q.moveTo(X(0), Y(-.42)); q.lineTo(X(.05), Y(-.3)); q.moveTo(X(.01), Y(-.68)); q.lineTo(X(.012), Y(-.8)); }, '#e0344c', u * .006, .5);
    const order = ['kidney', 'spine', 'intestine', 'bladder', 'liver', 'gall', 'stomach', 'pancreas', 'lungs', 'heart', 'brain', 'throat'];
    if (W.belly && f.who === 'pregnant') order.push('uterus');
    for (const id of order) { if (HEADORG.has(id)) continue; const [ox, oy, os] = out.organs[id]; const on = S(id); if (id === 'spine' && !on) continue; if (id === 'throat' && !on) continue; if (id === 'gall' && !on) continue;
      const st: OrganSt = { t: f.tAbs ?? t, state: on ? f.state ?? 'normal' : 'normal', k: on ? f.sk ?? 0 : 0, face: LK === 'toon' && on && showIn > .5, hi: on, a: on ? 1 : .55, seed: sd + id.length };
      if (id === 'lungs') drawOrgan(g, id, ox, oy, os * .7, st); else if (id === 'kidney') drawOrgan(g, id, ox, oy, os * .55, st); else drawOrgan(g, id, ox, oy, os * (on ? 1.05 : 1), st);
      if (id === 'uterus') drawFetus(g, ox, oy, os * .62, f.tAbs ?? t); }
    // organ di luar batang badan (mata, gigi, sendi, tulang, otot, kulit, pembuluh) bila disorot
    for (const id of ['joint', 'bone', 'muscle', 'skin', 'vessel', 'blood', 'thyroid']) if (S(id)) { const [ox, oy, os] = out.organs[id]; drawOrgan(g, id, ox, oy, os, { t: f.tAbs ?? t, state: f.state ?? 'normal', k: f.sk ?? 0, hi: true, face: LK === 'toon' && ['joint', 'bone', 'muscle'].includes(id), seed: sd }); }
    // aliran zat
    if (f.flow) { const fl = f.flow; const pts = routeOf(fl.sub, fl.organ); const tt = (f.tAbs ?? t) - fl.at; const dur = fl.dur ?? 2.4; const N = 14;
      for (let i = 0; i < N; i++) { const u0 = tt / dur - i / N * .9; if (u0 < 0 || u0 > 1.25) continue; const [px, py] = along(pts, Math.min(1, u0)); const a = u0 > 1 ? 1 - (u0 - 1) / .25 : 1; drawSub(g, fl.sub, X(px) + Math.sin(i * 7 + tt * 3) * u * .006, Y(py), u * (fl.sub === 'smoke' || fl.sub === 'vapor' ? .028 : .02), f.tAbs ?? t, a * clamp(tt * 3), i); } }
    g.restore();
  }
  // ---------- lengan
  const shL: [number, number] = [-shX * wide * .98, shY + .025], shR: [number, number] = [shX * wide * .98, shY + .025];
  const L1 = .165, L2 = .16; const sleeve = W.coat === 'doctor' ? '#ffffff' : W.top; const longSl = W.sleeve === 'long' || W.coat === 'doctor';
  const arm = (sh: [number, number], hand: [number, number], side: number) => { const el = ik(sh[0], sh[1], hand[0], hand[1], L1, L2, side > 0 ? -1 : 1);
    g.save(); g.globalAlpha *= xa;
    if ((W.sleeve as any) === 'none') limb(g, [X(sh[0]), Y(sh[1]), X(el[0]), Y(el[1]), X(hand[0]), Y(hand[1])], skin, armW);
    else if (longSl) limb(g, [X(sh[0]), Y(sh[1]), X(el[0]), Y(el[1]), X(hand[0]), Y(hand[1])], sleeve, armW);
    else { limb(g, [X(el[0]), Y(el[1]), X(hand[0]), Y(hand[1])], skin, armW * .9); limb(g, [X(sh[0]), Y(sh[1]), X(lerp(sh[0], el[0], .7)), Y(lerp(sh[1], el[1], .7))], sleeve, armW * 1.12); limb(g, [X(lerp(sh[0], el[0], .6)), Y(lerp(sh[1], el[1], .6)), X(el[0]), Y(el[1])], skin, armW * .9); }
    paint(g, E(X(hand[0]), Y(hand[1]), u * .03, u * .03), skin); g.restore(); ghost([X(sh[0]), Y(sh[1]), X(el[0]), Y(el[1]), X(hand[0]), Y(hand[1])], armW, .22, .55); };
  arm(shL, P.hands[0], -1);
  // ---------- kepala
  const hx = X(leanX(-.86)), hy = Y(-.86 + (hd - 1) * .02);
  const hr = u * .1 * hd; out.head = [hx, hy - hr]; out.top = hy - hr * 1.3;
  g.save(); g.translate(hx, hy); g.rotate(P.headTilt * .6); g.globalAlpha *= holo ? 1 : 1 - xr * (HEADORG.has(f.organ ?? '') ? .6 : .12);
  // leher
  limb(g, [0, hr * .7, 0, hr * 1.25], skin, u * .045);
  // rambut belakang
  if (W.hair === 'long') paint(g, R(-hr * 1.08, -hr * .5, hr * 2.16, hr * 2.0, hr * .6), hairC);
  if (W.hair === 'hijab') paint(g, q => { q.beginPath(); q.moveTo(-hr * 1.15, -hr * .2); q.quadraticCurveTo(-hr * 1.25, hr * 1.6, -hr * .2, hr * 1.9); q.lineTo(hr * .2, hr * 1.9); q.quadraticCurveTo(hr * 1.25, hr * 1.6, hr * 1.15, -hr * .2); q.closePath(); }, W.hairCol ?? '#4fb6a8');
  if (W.hair === 'pony') paint(g, E(hr * 1.0, -hr * .1, hr * .35, hr * .7, -.4), hairC);
  // wajah
  paint(g, E(0, 0, hr * .92, hr), skin);
  if (W.hair !== 'hijab' && W.hair !== 'baby') { paint(g, E(-hr * .92, hr * .05, hr * .14, hr * .2), skin, { lw: .7 }); paint(g, E(hr * .92, hr * .05, hr * .14, hr * .2), skin, { lw: .7 }); }
  // rambut depan
  const hair = W.hair;
  if (hair === 'short' || hair === 'quiff') paint(g, q => { q.beginPath(); q.moveTo(-hr * .95, hr * .05); q.quadraticCurveTo(-hr * 1.05, -hr * 1.15, 0, -hr * 1.1 - (hair === 'quiff' ? hr * .2 : 0)); q.quadraticCurveTo(hr * 1.05, -hr * 1.1, hr * .95, hr * .05); q.quadraticCurveTo(hr * .8, -hr * .55, hr * .1, -hr * .62); q.quadraticCurveTo(-hr * .7, -hr * .5, -hr * .95, hr * .05); q.closePath(); }, hairC);
  if (hair === 'long' || hair === 'pony') paint(g, q => { q.beginPath(); q.moveTo(-hr * 1.0, hr * .5); q.quadraticCurveTo(-hr * 1.1, -hr * 1.2, 0, -hr * 1.08); q.quadraticCurveTo(hr * 1.1, -hr * 1.2, hr * 1.0, hr * .5); q.quadraticCurveTo(hr * .9, -hr * .4, hr * .15, -hr * .55); q.quadraticCurveTo(-hr * .2, -hr * .3, -hr * .55, -hr * .45); q.quadraticCurveTo(-hr * .85, -hr * .2, -hr * 1.0, hr * .5); q.closePath(); }, hairC);
  if (hair === 'bun') { paint(g, E(0, -hr * 1.05, hr * .38, hr * .3), hairC); paint(g, q => { q.beginPath(); q.moveTo(-hr * .95, hr * .1); q.quadraticCurveTo(-hr * 1.0, -hr * 1.05, 0, -hr * 1.0); q.quadraticCurveTo(hr * 1.0, -hr * 1.05, hr * .95, hr * .1); q.quadraticCurveTo(hr * .7, -hr * .5, 0, -hr * .55); q.quadraticCurveTo(-hr * .7, -hr * .5, -hr * .95, hr * .1); q.closePath(); }, hairC); }
  if (hair === 'gray') paint(g, q => { q.beginPath(); q.moveTo(-hr * .95, hr * .1); q.quadraticCurveTo(-hr * .9, -hr * .9, -hr * .3, -hr * .85); q.lineTo(-hr * .5, -hr * .55); q.quadraticCurveTo(-hr * .85, -hr * .3, -hr * .95, hr * .1); q.moveTo(hr * .95, hr * .1); q.quadraticCurveTo(hr * .9, -hr * .9, hr * .3, -hr * .85); q.lineTo(hr * .5, -hr * .55); q.quadraticCurveTo(hr * .85, -hr * .3, hr * .95, hr * .1); }, '#d8d8d8');
  if (hair === 'hijab') paint(g, q => { q.beginPath(); q.moveTo(-hr * .98, hr * .55); q.quadraticCurveTo(-hr * 1.15, -hr * 1.3, 0, -hr * 1.18); q.quadraticCurveTo(hr * 1.15, -hr * 1.3, hr * .98, hr * .55); q.quadraticCurveTo(hr * .85, -hr * .62, 0, -hr * .7); q.quadraticCurveTo(-hr * .85, -hr * .62, -hr * .98, hr * .55); q.closePath(); }, W.hairCol ?? '#4fb6a8');
  if (hair === 'baby') paint(g, q => { q.beginPath(); q.moveTo(-hr * .1, -hr); q.quadraticCurveTo(hr * .1, -hr * 1.25, hr * .2, -hr * 1.05); }, hairC, { noFill: true });
  if (W.helmet) paint(g, q => { q.beginPath(); q.ellipse(0, -hr * .35, hr * 1.1, hr * .85, 0, Math.PI, 0); q.closePath(); }, '#ffcc1f');
  if (f.who === 'nurse') paint(g, R(-hr * .5, -hr * 1.35, hr, hr * .35, 3), '#ffffff', { lw: .6 });
  // mata & mulut
  const eyeY = -hr * .05, eyeX = hr * .36; const ink = holo ? '#bff0ff' : PL.ink;
  for (const s of [-1, 1]) { const ex = s * eyeX; const ey = eyeY + (P.eyes === 'down' ? hr * .08 : 0);
    if (P.eyes === 'shut' || P.eyes === 'happy') stroke(g, q => { q.beginPath(); q.arc(ex, ey + (P.eyes === 'happy' ? hr * .05 : 0), hr * .12, P.eyes === 'happy' ? Math.PI * 1.15 : .15, P.eyes === 'happy' ? Math.PI * 1.85 : Math.PI - .15); }, ink, hr * .07);
    else if (P.eyes === 'spiral') stroke(g, q => { q.beginPath(); for (let a = 0; a < 12; a += .4) q.lineTo(ex + Math.cos(a + t * 6) * a * hr * .012, ey + Math.sin(a + t * 6) * a * hr * .012); }, ink, hr * .04);
    else if (P.eyes === 'squint') stroke(g, q => { q.beginPath(); q.moveTo(ex - s * hr * .13, ey - hr * .06); q.lineTo(ex + s * hr * .06, ey); q.lineTo(ex - s * hr * .13, ey + hr * .06); }, ink, hr * .06);
    else if (P.eyes === 'cry') { stroke(g, q => { q.beginPath(); q.arc(ex, ey, hr * .1, .15, Math.PI - .15); }, ink, hr * .06); const p = (t * .8 + (s > 0 ? .5 : 0)) % 1; paint(g, E(ex, ey + hr * (.15 + p * .6), hr * .05, hr * .08), '#8fd8ff', { lw: .4, a: 1 - p }); }
    else { const blink = ((t + sd * .7) % 3.8) < .12; if (blink) stroke(g, q => { q.beginPath(); q.moveTo(ex - hr * .1, ey); q.lineTo(ex + hr * .1, ey); }, ink, hr * .06); else { dot(g, ex, ey, hr * (P.eyes === 'half' ? .07 : .1), ink); if (!holo) dot(g, ex + hr * .03, ey - hr * .04, hr * .03, '#fff'); if (P.eyes === 'half') stroke(g, q => { q.beginPath(); q.moveTo(ex - hr * .13, ey - hr * .05); q.lineTo(ex + hr * .13, ey - hr * .05); }, skin === '#fff' ? ink : shade(skin, -.3), hr * .06); } }
    if (P.brow > 0) stroke(g, q => { q.beginPath(); q.moveTo(ex - s * hr * .16, eyeY - hr * .2); q.lineTo(ex + s * hr * .1, eyeY - hr * .28); }, ink, hr * .05, P.brow); }
  if (LK !== 'holo' && LK !== 'sketch') { dot(g, -hr * .55, hr * .22, hr * .1, '#ff8fa3', .35); dot(g, hr * .55, hr * .22, hr * .1, '#ff8fa3', .35); }
  const my = hr * .42; out.mouth = [hx + (f.face && f.face < 0 ? -1 : 1) * 0, hy + my];
  if (f.mask) { paint(g, R(-hr * .62, hr * .12, hr * 1.24, hr * .6, hr * .2), '#bfe6ff'); stroke(g, q => { q.beginPath(); q.moveTo(-hr * .62, hr * .25); q.lineTo(-hr * .92, hr * .05); q.moveTo(hr * .62, hr * .25); q.lineTo(hr * .92, hr * .05); }, '#9fc8e0', hr * .04); }
  else if (P.mouth > .05) paint(g, E(0, my, hr * (.12 + P.mouth * .08), hr * (.04 + P.mouth * .16)), '#7a2a3a', { lw: .6 });
  else if (P.eyes === 'happy' || f.mood === 'happy') stroke(g, q => { q.beginPath(); q.arc(0, my - hr * .1, hr * .2, .3, Math.PI - .3); }, ink, hr * .06);
  else if (f.mood === 'sad' || f.mood === 'sick' || P.brow > .5) stroke(g, q => { q.beginPath(); q.arc(0, my + hr * .18, hr * .16, Math.PI * 1.2, Math.PI * 1.8); }, ink, hr * .06);
  else stroke(g, q => { q.beginPath(); q.moveTo(-hr * .12, my); q.quadraticCurveTo(0, my + hr * .05, hr * .12, my); }, ink, hr * .06);
  if (f.mood === 'sick') { paint(g, E(-hr * .55, hr * .05, hr * .2, hr * .1), '#b8e0a0', { lw: 0, noStroke: true, a: .5 }); }
  g.restore();
  // organ di kepala (otak, mata, gigi…) digambar di atas wajah saat tembus pandang
  if (showIn > .01) { g.save(); g.globalAlpha *= showIn; const S2 = (id: string) => (f.organs?.includes(id) || id === f.organ);
    for (const id of ['brain', 'eye', 'teeth', 'mouth', 'nose', 'ear']) { const on = S2(id); if (!on && id !== 'brain') continue; const [ox, oy, os] = out.organs[id]; drawOrgan(g, id, ox, oy, os * (on ? 1.05 : 1), { t: f.tAbs ?? t, state: on ? f.state ?? 'normal' : 'normal', k: on ? f.sk ?? 0 : 0, face: LK === 'toon' && on && id === 'brain' && showIn > .5, hi: on, a: on ? 1 : .28, seed: sd + id.length }); }
    g.restore(); }
  // keringat (sakit/panas/kerja keras)
  if (['fever', 'hot', 'run', 'lift', 'pain', 'stress', 'jump', 'clutch', 'collapse', 'push', 'senam'].includes(f.act) && !holo) for (let i = 0; i < 2; i++) { const p = ((t * .8 + i * .5) % 1); paint(g, q => { const xx = hx + (i ? 1 : -1) * hr * 1.05, yy = hy - hr * .5 + p * hr; q.beginPath(); q.moveTo(xx, yy - hr * .15); q.quadraticCurveTo(xx + hr * .1, yy, xx, yy + hr * .05); q.quadraticCurveTo(xx - hr * .1, yy, xx, yy - hr * .15); }, '#8fd8ff', { lw: .4, a: 1 - p }); }
  // ---------- lengan depan + pegangan
  arm(shR, P.hands[1], 1);
  const hand: [number, number] = [X(P.hands[1][0]), Y(P.hands[1][1])]; out.hand = hand;
  if (W.coat === 'doctor' || W.coat === 'nurse') { if (f.act === 'stetho') { stroke(g, q => { q.beginPath(); q.moveTo(X(-.05), Y(neck + .02)); q.quadraticCurveTo(X(-.06), Y(-.55), X(0), Y(-.56)); q.quadraticCurveTo(X(.1), Y(-.57), hand[0], hand[1]); }, '#2c3e50', u * .008); paint(g, E(hand[0] + u * .012, hand[1], u * .02, u * .02), '#c8d0d8', { lw: .6 }); }
    else if (W.coat === 'doctor') stroke(g, q => { q.beginPath(); q.moveTo(X(-.05), Y(neck + .02)); q.quadraticCurveTo(X(-.06), Y(-.58), X(-.02), Y(-.6)); q.moveTo(X(.05), Y(neck + .02)); q.quadraticCurveTo(X(.06), Y(-.58), X(.02), Y(-.6)); }, '#2c3e50', u * .007); }
  if (f.act === 'tensi') { const hb: [number, number] = [X(P.hands[0][0]), Y(P.hands[0][1])]; paint(g, E(hb[0], hb[1], u * .022, u * .03), '#3a4658'); }
  if (f.act === 'syringe') { g.save(); g.translate(hand[0], hand[1]); g.rotate(.35); g.scale(1.7, 1.7); g.translate(-u * .05, 0); paint(g, R(0, -u * .012, u * .075, u * .024, 2), '#eaf6ff'); paint(g, R(u * .01, -u * .008, u * .055 * (1 - clamp(k * 1.6 - .5) * .7), u * .016, 1), '#7ad0ff', { lw: .3 }); stroke(g, q => { q.beginPath(); q.moveTo(u * .075, 0); q.lineTo(u * .11, 0); }, '#9aa4ae', u * .004); stroke(g, q => { q.beginPath(); q.moveTo(-u * .02, 0); q.lineTo(0, 0); q.moveTo(-u * .02, -u * .014); q.lineTo(-u * .02, u * .014); }, '#9aa4ae', u * .006); g.restore(); }
  if (f.act === 'give' && k > .05) { g.save(); g.translate(hand[0] + u * .02, hand[1] - u * .02); paint(g, R(-u * .04, -u * .03, u * .08, u * .055, u * .008), '#ffffff'); paint(g, R(-u * .04, -u * .03, u * .08, u * .016, u * .006), '#2bb673', { lw: .5 }); paint(g, R(-u * .008, -u * .005, u * .016, u * .03, 1), '#ff4d6a', { lw: 0, noStroke: true }); paint(g, R(-u * .015, u * .002, u * .03, u * .016, 1), '#ff4d6a', { lw: 0, noStroke: true }); g.restore(); }
  if (f.act === 'usg') { paint(g, R(hand[0] - u * .01, hand[1] - u * .025, u * .03, u * .045, u * .01), '#dfe6ee'); stroke(g, q => { q.beginPath(); q.moveTo(hand[0], hand[1] - u * .025); q.quadraticCurveTo(hand[0] - u * .1, hand[1] - u * .15, hand[0] - u * .2, hand[1] - u * .1); }, '#4a5568', u * .005); }
  if (f.act === 'dentist') { stroke(g, q => { q.beginPath(); q.moveTo(hand[0] - u * .02, hand[1] + u * .01); q.lineTo(hand[0] + u * .05, hand[1] - u * .01); }, '#9aa4ae', u * .007); paint(g, E(hand[0] + u * .058, hand[1] - u * .012, u * .012, u * .012), '#e8f6ff', { lw: .5 }); }
  if (P.held && f.drawHeld) { const id = f.hold ?? P.held; if (P.held === 'barbel') { stroke(g, q => { q.beginPath(); q.moveTo(X(P.hands[0][0]) - u * .05, Y(P.hands[0][1])); q.lineTo(hand[0] + u * .05, hand[1]); }, '#555b66', u * .012); for (const xx of [X(P.hands[0][0]) - u * .05, hand[0] + u * .05]) paint(g, R(xx - u * .015, hand[1] - u * .045, u * .03, u * .09, 3), '#3f4a5c'); }
    else if (P.held === 'tunjuk' || P.held === 'jempol' || P.held === 'busa') { if (P.held === 'busa') for (let i = 0; i < 6; i++) paint(g, E(hand[0] + Math.sin(i * 2 + t * 3) * u * .03, hand[1] + Math.cos(i * 3) * u * .02, u * .012, u * .012), '#ffffff', { lw: .4 }); if (P.held === 'jempol') paint(g, R(hand[0] - u * .008, hand[1] - u * .05, u * .016, u * .035, u * .008), skin, { lw: .6 }); }
    else f.drawHeld(g, id, hand[0], hand[1], u * .1, P.heldAng ?? 0); }
  if (f.act === 'meditate' || f.act === 'pray') { /* tangan di depan */ }
  // ---------- asap keluar dari mulut (rokok/vape/batuk/bersin)
  const mouthW: [number, number] = [hx, hy + my];
  if (f.act === 'smoke' || f.act === 'vape') { const per = 4.2; const base = Math.floor((t + sd) / per); for (let b = base - 2; b <= base; b++) { const t0 = b * per - sd + per * .42; const age = t - t0; if (age < 0 || age > 2.2) continue; for (let i = 0; i < 7; i++) { const a = age - i * .06; if (a < 0) continue; const xx = mouthW[0] + (a * u * .07 + i * u * .008) * (1 + i * .1), yy = mouthW[1] - a * u * .06 - Math.sin(a * 2 + i) * u * .02; drawSub(g, f.act === 'vape' ? 'vapor' : 'smoke', xx, yy, u * (.025 + a * .03), t, clamp(1 - a / 2.2) ** 1.5 * .6, i); } }
    // asap tipis dari ujung rokok
    if (f.act === 'smoke') for (let i = 0; i < 5; i++) { const a = ((t * .6 + i * .2) % 1); drawSub(g, 'smoke', hand[0] + u * .06 + Math.sin(a * 6 + i) * u * .015, hand[1] - u * .03 - a * u * .25, u * (.012 + a * .03), t, (1 - a) * .5, i); } }
  if (f.act === 'cough' || f.act === 'sneeze') { const per = f.act === 'cough' ? 1.6 : 3; const c = ((t + sd) % per) / per; const st0 = f.act === 'cough' ? 0 : .5; if (c > st0 && c < st0 + .35) { const a = (c - st0) / .35; for (let i = 0; i < 10; i++) drawSub(g, f.act === 'sneeze' ? 'water' : 'vapor', mouthW[0] + a * u * (.15 + hash(i) * .2) * (hash(i + 3) > .5 ? 1 : .8), mouthW[1] + (hash(i * 3) - .5) * a * u * .15, u * .012, t, 1 - a, i); } }
  if (f.act === 'insomnia' && !holo) for (let i = 0; i < 3; i++) { const p = ((t * .5 + i / 3) % 1); g.save(); g.globalAlpha *= (1 - p) * .9; g.fillStyle = PL.ink; g.font = `900 ${Math.round(u * (.035 + p * .02))}px ${PL.font}`; g.fillText('?', hx + u * (.08 + i * .05), hy - u * (.12 + p * .15)); g.restore(); }
  if (f.act === 'sleep' && !holo) for (let i = 0; i < 3; i++) { const p = ((t * .4 + i / 3) % 1); g.save(); g.globalAlpha *= 1 - p; g.fillStyle = PL.ink; g.font = `800 ${Math.round(u * (.04 + p * .03))}px ${PL.font}`; g.fillText('z', hx + u * (.1 + p * .1), hy - u * (.1 + p * .2)); g.restore(); }
  if (f.act === 'stress' && !holo) for (let i = 0; i < 3; i++) { const p = ((t * .7 + i / 3) % 1); drawSub(g, 'vapor', hx + (i - 1) * hr * .6, hy - hr * (1.2 + p * 1.2), u * (.015 + p * .03), t, (1 - p) * .7, i); }
  if (f.act === 'dizzy' || f.act === 'faint' || f.act === 'stagger' || (f.act === 'collapse' && k > .3)) for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.57; sparkle(g, hx + Math.cos(a) * hr * 1.3, hy - hr * 1.3 + Math.sin(a) * hr * .3, hr * .2, '#ffd23f'); }
  if (f.act === 'cheer' || f.mood === 'happy') if (!holo) for (let i = 0; i < 3; i++) { const a = t * 1.2 + i * 2.1; sparkle(g, hx + Math.cos(a) * hr * 2.1, hy - hr * .8 + Math.sin(a) * hr * .6, hr * .18 * (.6 + .4 * Math.sin(t * 4 + i)), '#ffd23f'); }
  if (f.act === 'cold') for (let i = 0; i < 3; i++) { const p = ((t * .5 + i / 3) % 1); drawSub(g, 'vapor', mouthW[0] + p * u * .08, mouthW[1] - p * u * .04, u * (.01 + p * .02), t, (1 - p) * .6, i); }
  // posisi organ sasaran (untuk label & kamera)
  if (f.organ && out.organs[f.organ]) out.organ = out.organs[f.organ];
  g.restore();
  // ubah posisi lokal → posisi layar (tanpa rotasi miring kecil)
  const sx = f.face && f.face < 0 ? -1 : 1; const toS = (p: [number, number]): [number, number] => f.lie ? [f.x + p[1] * sx, f.y - p[0]] : [f.x + p[0] * sx, f.y + p[1]];
  out.head = toS(out.head); out.mouth = toS(out.mouth); out.hand = toS(out.hand); out.top = f.lie ? f.y - u * .1 : f.y + out.top;
  for (const id of Object.keys(out.organs)) { const [a, b, c] = out.organs[id]; const [x2, y2] = toS([a, b]); out.organs[id] = [x2, y2, c]; }
  if (out.organ) { const [a, b, c] = out.organ; const [x2, y2] = toS([a, b]); out.organ = [x2, y2, c]; }
  return out;
}
