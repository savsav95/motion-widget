/** Karakter berpose — gaya ilustrasi flat organik (outline gelap, blok bayangan, sorotan). */
import { Ctx, C, SW, sh, fl, circ, ell, line, withT, tube, lerp, easeBack, seg, clamp } from './core';

export const POSES = ['idle', 'walk', 'run', 'wave', 'point', 'present', 'shock', 'scared', 'think', 'shrug',
  'cheer', 'hold', 'phone', 'sad', 'facepalm', 'pray', 'count', 'type', 'sit', 'jump', 'dance', 'clap', 'lookfar', 'knock', 'carry',
  'sweep', 'iron', 'cook', 'remote', 'hang', 'scrub', 'sleep', 'eat', 'write', 'brushteeth', 'shampoo', 'raisehands', 'ride', 'scroll', 'water', 'steer', 'feed', 'hips', 'scratch', 'yawn', 'spear',
  'armscross', 'stop', 'salute', 'shush', 'flex', 'heart', 'beckon', 'welcome', 'fistpump', 'thumbsup'] as const;
export type PoseName = typeof POSES[number];
export const EXPRESSIONS = ['neutral', 'happy', 'talk', 'shock', 'scared', 'think', 'sad', 'angry', 'worry', 'wink', 'smirk', 'sleepy'] as const;
export type ExprName = typeof EXPRESSIONS[number];
export const HAIRS = ['tousled', 'short', 'bun', 'long', 'ponytail', 'elder', 'bald', 'cap', 'hijab', 'ghost', 'quiff', 'wavy', 'bob', 'tuft'] as const;
export type HairStyle = typeof HAIRS[number];
export const OUTFITS = ['sweater', 'shirt', 'suit', 'labcoat', 'dress', 'robe', 'armor', 'ghost-dress', 'traditional', 'tshirt', 'hoodie', 'onesie'] as const;
export type OutfitStyle = typeof OUTFITS[number];
export const CHARACTERS = ['man', 'woman', 'elder', 'kid', 'doctor', 'king', 'warrior', 'ghost', 'businessman', 'villager', 'youngman', 'youngwoman', 'toddler', 'baby'] as const;
export type CharacterName = typeof CHARACTERS[number];

export const WAYANG_TOKOH = ['arjuna', 'bima', 'gatotkaca', 'hanoman', 'rahwana', 'kresna'] as const;
export type WayangTokoh = typeof WAYANG_TOKOH[number];
export interface Look {
  hair?: HairStyle; hairColor?: string; skin?: 'light' | 'tan' | 'dark' | 'pale'; outfit?: OutfitStyle;
  top?: string; bottom?: string; shoes?: string; glasses?: boolean; crown?: boolean; headset?: boolean; stethoscope?: boolean; beard?: boolean; scale?: number;
  /** wajah muda (mata besar berkilau) */ young?: boolean; lashes?: boolean; /** skala kepala (balita: besar) */ head?: number;
  /** topi/helm profesi (polisi, tentara, petani, ojol, perawat, koki, tukang) */ hat?: HatKind; hatColor?: string;
  /** sedang menggendong bayi/balita */ carry?: 'baby' | 'toddler'; /** bayi duduk (bukan tokoh berdiri) */ baby?: boolean; /** wayang: raksasa/buto */ giant?: boolean; /** wayang: putri/ratu (gelung, jamang, kemben) */ putri?: boolean; /** wayang: tokoh terkenal */ tokoh?: WayangTokoh; /** wayang: punakawan */ pk?: 'semar' | 'gareng' | 'petruk' | 'bagong';
}
export const HATS = ['police', 'army', 'caping', 'helmet', 'nurse', 'chef', 'hardhat', 'peci'] as const;
export type HatKind = typeof HATS[number];
/** topi profesi dalam koordinat kepala Kartun Flat (jari-jari kepala ±110); gaya lain memakai skala & pengecat sendiri */
export function hatParts(kind: HatKind, col?: string): [string, string][] {
  switch (kind) {
    case 'police': return [['M-98,-62 Q-104,-150 0,-162 Q104,-150 98,-62Z', col ?? '#5C4A30'], ['M-104,-66 Q0,-46 116,-70 L128,-50 Q0,-24 -108,-50Z', '#2B2238'], ['M-14,-128 L14,-128 L18,-96 L0,-86 L-18,-96Z', '#F2C230']];
    case 'army': return [['M-108,-56 Q-124,-142 -6,-164 Q118,-172 134,-90 Q90,-58 -108,-56Z', col ?? '#55693E'], ['M-30,-112 m-14,0 a14,14 0 1,0 28,0 a14,14 0 1,0 -28,0', '#F2C230']];
    case 'caping': return [['M-196,-54 Q-40,-250 0,-252 Q40,-250 196,-54 Q0,-84 -196,-54Z', col ?? '#D9B56A'], ['M-120,-74 Q0,-200 120,-74 M-60,-70 Q0,-230 60,-70', 'line']];
    case 'helmet': return [['M-114,-36 Q-120,-164 0,-168 Q120,-164 114,-36 Q0,-60 -114,-36Z', col ?? '#2FA84F'], ['M-108,-60 Q0,-80 108,-60 L106,-44 Q0,-64 -106,-44Z', '#2B2238'], ['M-20,-166 Q0,-170 20,-166 L18,-90 Q0,-94 -18,-90Z', '#F4F4F8']];
    case 'nurse': return [['M-64,-118 L64,-118 L52,-164 L-52,-164Z', col ?? '#F4F4F8'], ['M-8,-152 L8,-152 L8,-140 L20,-140 L20,-126 L8,-126 L8,-114 L-8,-114 L-8,-126 L-20,-126 L-20,-140 L-8,-140Z', '#E8483B']];
    case 'chef': return [['M-74,-96 L74,-96 L74,-150 Q126,-168 104,-222 Q84,-272 32,-244 Q0,-296 -40,-244 Q-92,-272 -104,-218 Q-124,-170 -74,-150Z', col ?? '#F7F6F1'], ['M-76,-96 L76,-96 L76,-126 L-76,-126Z', '#E3E1DA']];
    case 'hardhat': return [['M-100,-62 Q-104,-176 0,-178 Q104,-176 100,-62Z', col ?? '#F5C842'], ['M-134,-64 L134,-64 L134,-44 L-134,-44Z', shade(col ?? '#F5C842', -.15)], ['M-14,-176 L14,-176 L12,-66 L-12,-66Z', shade(col ?? '#F5C842', .12)]];
    case 'peci': return [['M-92,-80 L-86,-150 Q0,-164 86,-150 L92,-80 Q0,-96 -92,-80Z', col ?? '#2B2238']];
  }
}
/** gambar topi profesi; `paint(path, warna)` = pengecat gaya (bawaan: sh Kartun Flat), warna 'line' = goresan saja */
export function drawHat(ctx: Ctx, L: Look, scale = 1, paint?: (d: string, c: string) => void) {
  if (!L.hat) return; ctx.save(); ctx.scale(scale, scale);
  for (const [d, c] of hatParts(L.hat, L.hatColor)) { if (paint) paint(d, c); else if (c === 'line') line(ctx, d, 4); else sh(ctx, d, c); }
  ctx.restore();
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
  youngman: { hair: 'quiff', hairColor: '#3A2A26', skin: 'light', outfit: 'tshirt', top: '#5FB0B4', bottom: '#3F6C8C', shoes: '#F4F4F8', young: true, scale: .97 },
  youngwoman: { hair: 'wavy', hairColor: '#6B3F2E', skin: 'tan', outfit: 'hoodie', top: '#F7C1DE', bottom: '#5E64A3', shoes: '#F4F4F8', young: true, lashes: true, scale: .94 },
  toddler: { hair: 'tuft', hairColor: '#3B2E4A', skin: 'light', outfit: 'onesie', top: '#FFD97A', bottom: '#FFD97A', young: true, head: 1.45, scale: .5 },
  baby: { hair: 'tuft', hairColor: '#5A3E5E', skin: 'light', outfit: 'onesie', top: '#BFE3F5', bottom: '#BFE3F5', young: true, baby: true, scale: .62 },
};
const SKIN: Record<string, [string, string]> = { light: [C.skin, C.skin2], tan: [C.skinTan, C.skinTan2], dark: [C.skinDark, C.skinDark2], pale: [C.pale, C.pale2] };

type HandType = 'open' | 'fist' | 'point' | 'hold' | 'palm';
export interface ArmDef { e: [number, number]; h: [number, number]; type: HandType; }
export interface PoseDef { l: ArmDef; r: ArmDef; lean?: number; tilt?: number; knee?: number; }
const A = (ex: number, ey: number, hx: number, hy: number, type: HandType = 'open'): ArmDef => ({ e: [ex, ey], h: [hx, hy], type });
export const POSE: Record<PoseName, PoseDef> = {
  idle: { l: A(-122, -84, -104, 4), r: A(122, -84, 104, 4) },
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
  carry: { l: A(-130, -60, -20, -70, 'hold'), r: A(150, -60, 105, -20, 'hold') },
  // pekerjaan rumah (dipakai Actor.chore)
  sweep: { l: A(0, -105, 78, -120, 'hold'), r: A(150, -95, 138, -18, 'hold'), lean: 6, tilt: 5 },
  iron: { l: A(-40, -95, 95, -45, 'palm'), r: A(160, -95, 235, -48, 'fist'), lean: 4, tilt: 6 },
  cook: { l: A(-60, -95, 70, -70, 'hold'), r: A(160, -100, 215, -72, 'hold'), tilt: 5 },
  remote: { l: A(-115, -60, -70, 30), r: A(150, -70, 200, -120, 'hold'), tilt: -3 },
  hang: { l: A(-125, -80, -110, 5, 'hold'), r: A(200, -230, 255, -385, 'hold'), tilt: -5 },
  scrub: { l: A(-20, -85, 110, -50, 'hold'), r: A(160, -85, 190, -40, 'fist'), lean: 4, tilt: 6 },
  sleep: { l: A(-80, -80, -30, -10), r: A(80, -80, 30, -10) },
  eat: { l: A(-115, -60, -40, 18, 'palm'), r: A(160, -70, 125, 5, 'hold') },
  write: { l: A(-110, -55, -30, 15, 'palm'), r: A(150, -60, 95, 8, 'fist'), lean: 4, tilt: 7 },
  brushteeth: { l: A(-118, -80, -116, 10), r: A(160, -120, 85, -245, 'fist'), tilt: -3 },
  shampoo: { l: A(-170, -250, -75, -440, 'open'), r: A(170, -250, 75, -440, 'open'), tilt: 3 },
  raisehands: { l: A(-140, -90, -105, -165, 'palm'), r: A(140, -90, 105, -165, 'palm'), tilt: 4 },
  ride: { l: A(40, -95, 215, -95, 'fist'), r: A(150, -95, 250, -85, 'fist'), lean: 8 },
  scroll: { l: A(-70, -70, 55, -150, 'hold'), r: A(120, -70, 95, -160, 'hold'), tilt: 10 },
  water: { l: A(-118, -80, -116, 10), r: A(175, -100, 230, -55, 'hold'), tilt: 6 },
  steer: { l: A(60, -100, 185, -150, 'fist'), r: A(150, -100, 230, -120, 'fist'), lean: 4 },
  feed: { l: A(-118, -80, -116, 10), r: A(170, -140, 245, -190, 'hold'), tilt: 4 },
  // gerak kecil saat diam (tidak kaku)
  hips: { l: A(-185, -120, -100, -40, 'fist'), r: A(185, -120, 100, -40, 'fist'), tilt: -3 },
  scratch: { l: A(-122, -84, -104, 4), r: A(175, -230, 80, -410, 'open'), tilt: 6 },
  yawn: { l: A(-175, -235, -120, -380, 'fist'), r: A(110, -150, 38, -285, 'palm'), tilt: -5 },
  // purba: menombak (tangan kanan terangkat di samping kepala, tangan kiri membidik)
  spear: { l: A(140, -230, 230, -330, 'point'), r: A(-40, -330, -30, -470, 'hold'), lean: -4, tilt: -3 },
  // ---- gerakan tambahan (Tahap 3)
  /** melipat tangan di dada (menolak, kesal, yakin) */ armscross: { l: A(-128, -60, 55, -150, 'fist'), r: A(128, -60, -55, -165, 'fist'), tilt: -2 },
  /** telapak ke depan: jangan / berhenti */ stop: { l: A(-122, -84, -104, 4), r: A(175, -150, 270, -240, 'palm'), lean: -3 },
  /** hormat */ salute: { l: A(-122, -84, -104, 4), r: A(185, -230, 75, -330, 'palm'), tilt: -2 },
  /** telunjuk di bibir: ssst / rahasia */ shush: { l: A(-122, -84, -104, 4), r: A(115, -110, 18, -232, 'point'), tilt: 4 },
  /** pamer otot: kuat / semangat */ flex: { l: A(-205, -175, -175, -310, 'fist'), r: A(205, -175, 175, -310, 'fist') },
  /** tangan membentuk hati di atas kepala: sayang / cinta */ heart: { l: A(-150, -265, -25, -405, 'palm'), r: A(150, -265, 25, -405, 'palm') },
  /** melambai mengajak: ayo / sini */ beckon: { l: A(-122, -84, -104, 4), r: A(160, -110, 250, -175, 'palm'), lean: 3 },
  /** kedua tangan terbuka menyambut: inilah / selamat datang */ welcome: { l: A(-180, -110, -285, -160, 'palm'), r: A(180, -110, 285, -160, 'palm'), tilt: -2 },
  /** tinju diangkat: berhasil / menang */ fistpump: { l: A(-122, -84, -104, 4), r: A(165, -190, 125, -340, 'fist'), tilt: -3 },
  /** jempol / setuju (tinju di depan dada) */ thumbsup: { l: A(-122, -84, -104, 4), r: A(150, -110, 205, -230, 'fist'), tilt: -2 },
};
/** gerak berulang untuk pose aktif (ketik, tepuk, joget, ketuk) */
export function animArm(pose: PoseName, a: ArmDef, side: number, t: number): ArmDef {
  switch (pose) {
    case 'type': return { ...a, h: [a.h[0] + Math.sin(t * 22 + side) * 10, a.h[1] - Math.max(0, Math.sin(t * 22 + side * 2)) * 18] };
    case 'clap': { const o = (Math.sin(t * 13) + 1) * 22; return { ...a, h: [a.h[0] + side * o, a.h[1]], e: [a.e[0] + side * o * .3, a.e[1]] }; }
    case 'dance': { const w = Math.sin(t * 5 + (side > 0 ? Math.PI : 0)); return { ...a, h: [a.h[0], a.h[1] - w * 150], e: [a.e[0], a.e[1] - w * 60] }; }
    case 'knock': return side > 0 ? { ...a, h: [a.h[0] - Math.max(0, Math.sin(t * 12)) * 40, a.h[1]] } : a;
    case 'sweep': { const w = Math.sin(t * 5.5) * 30; return { ...a, h: [a.h[0] + w, a.h[1] + Math.abs(w) * .2], e: [a.e[0] + w * .4, a.e[1]] }; }
    case 'iron': return side > 0 ? { ...a, h: [a.h[0] + Math.sin(t * 3.2) * 55, a.h[1]], e: [a.e[0] + Math.sin(t * 3.2) * 25, a.e[1]] } : a;
    case 'cook': return side > 0 ? { ...a, h: [a.h[0] + Math.sin(t * 7) * 6, a.h[1] - Math.max(0, Math.sin(t * 7)) * 26] } : a;
    case 'remote': return side > 0 ? { ...a, h: [a.h[0], a.h[1] + Math.sin(t * 1.3) * 5] } : a;
    case 'hang': return { ...a, h: [a.h[0] + Math.sin(t * 2 + side) * 8, a.h[1] + Math.sin(t * 2.4 + side) * 6] };
    case 'scrub': { const q = t * 9 + (side > 0 ? 0 : 1.5); return side > 0 ? { ...a, h: [a.h[0] + Math.cos(q) * 16, a.h[1] + Math.sin(q) * 12] } : { ...a, h: [a.h[0] + Math.sin(t * 2) * 4, a.h[1]] }; }
    case 'eat': { if (side < 0) return a; const k = Math.max(0, Math.sin(t * 2.2)) ** .7; return { ...a, h: [lerp(a.h[0], 45, k), lerp(a.h[1], -255, k)], e: [lerp(a.e[0], 135, k), lerp(a.e[1], -120, k)] }; }
    case 'write': return side > 0 ? { ...a, h: [a.h[0] + Math.sin(t * 9) * 10 + ((t * .8) % 1) * 30, a.h[1] + Math.sin(t * 17) * 4] } : a;
    case 'spear': { if (side < 0) return a; const q = (t * .8) % 1, th = q < .18 ? Math.sin(q / .18 * Math.PI) : 0; return { ...a, h: [a.h[0] + th * 150, a.h[1] + th * 40], e: [a.e[0] + th * 90, a.e[1] + th * 20] }; }
    case 'brushteeth': return side > 0 ? { ...a, h: [a.h[0] + Math.sin(t * 16) * 14, a.h[1]] } : a;
    case 'shampoo': return { ...a, h: [a.h[0] + Math.sin(t * 9 + side) * 16, a.h[1] + Math.cos(t * 9 + side) * 10] };
    case 'raisehands': return { ...a, h: [a.h[0], a.h[1] + Math.sin(t * 1.2) * 4] };
    case 'ride': return { ...a, h: [a.h[0], a.h[1] + Math.sin(t * 11) * 3] };
    case 'run': { const w = Math.sin(t * 12) * side; return { ...a, h: [a.h[0] + w * 55, a.h[1] - w * 70], e: [a.e[0] + w * 20, a.e[1]] }; }
    case 'scroll': return side > 0 ? { ...a, h: [a.h[0] + Math.sin(t * 3) * 3, a.h[1] - Math.abs(Math.sin(t * 2.6)) * 8] } : a;
    case 'water': return side > 0 ? { ...a, h: [a.h[0] + Math.sin(t * .9) * 30, a.h[1]] } : a;
    case 'beckon': return side > 0 ? { ...a, h: [a.h[0] - Math.max(0, Math.sin(t * 6)) * 60, a.h[1] + Math.max(0, Math.sin(t * 6)) * 20] } : a;
    case 'fistpump': return side > 0 ? { ...a, h: [a.h[0], a.h[1] + Math.max(0, Math.sin(t * 7)) * 70], e: [a.e[0], a.e[1] + Math.max(0, Math.sin(t * 7)) * 35] } : a;
    case 'stop': return side > 0 ? { ...a, h: [a.h[0] + Math.sin(t * 3) * 10, a.h[1]] } : a;
    case 'heart': return { ...a, h: [a.h[0], a.h[1] + Math.sin(t * 3) * 8] };
    case 'flex': return { ...a, h: [a.h[0] + side * Math.sin(t * 4) * 8, a.h[1] - Math.max(0, Math.sin(t * 4)) * 14] };
    case 'steer': { const w = Math.sin(t * .8) * 12; return { ...a, h: [a.h[0], a.h[1] + side * w] }; }
    case 'feed': { if (side < 0) return a; const k = Math.max(0, Math.sin(t * 1.8)) ** .8; return { ...a, h: [a.h[0] + k * 40, a.h[1] + k * 10], e: [a.e[0] + k * 20, a.e[1]] }; }
    case 'lookfar': return side > 0 ? { ...a, h: [a.h[0] + Math.sin(t * 1.5) * 6, a.h[1]] } : a;
    case 'idle': return { ...a, h: [a.h[0] + Math.sin(t * 1.6 + side) * 5 * side, a.h[1] + Math.sin(t * 2.4 + side) * 3], e: [a.e[0] + Math.sin(t * 1.6 + side) * 2 * side, a.e[1]] };
    case 'scratch': return side > 0 ? { ...a, h: [a.h[0] + Math.sin(t * 15) * 9, a.h[1] + Math.cos(t * 15) * 4] } : a;
    case 'hips': return { ...a, e: [a.e[0] + Math.sin(t * 1.8) * 4 * side, a.e[1]] };
    case 'yawn': return side < 0 ? { ...a, h: [a.h[0], a.h[1] - Math.max(0, Math.sin(t * 1.5)) * 20] } : a;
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
    const s = .94;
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
  const sw = st.walking || st.running ? Math.sin(st.walkPhase) * (st.running ? 58 : 20) : 0;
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
  } else if (o === 'tshirt') {
    sh(ctx, 'M-40,-214 Q0,-176 40,-214 Q0,-196 -40,-214Z', skin); line(ctx, 'M-46,-214 Q0,-168 46,-214', 6, dark);
    circ(ctx, -30, -120, 30, shade(top, .35), false); sh(ctx, 'M-48,-122 L-30,-140 L-12,-122 L-30,-104Z', C.white, false);
  } else if (o === 'hoodie') {
    sh(ctx, 'M-80,-200 Q-100,-250 -40,-262 Q0,-268 40,-262 Q100,-250 80,-200 Q40,-176 0,-178 Q-40,-176 -80,-200Z', dark);
    sh(ctx, 'M-46,-210 Q0,-180 46,-210 Q0,-196 -46,-210Z', skin);
    line(ctx, 'M-18,-196 L-22,-120 M18,-196 L22,-120', 4, C.white); circ(ctx, -22, -116, 5, C.white, false); circ(ctx, 22, -116, 5, C.white, false);
    sh(ctx, 'M-66,-60 L66,-60 L76,0 L-76,0Z', shade(top, -.06), true, 4);
  } else if (o === 'onesie') {
    sh(ctx, 'M-40,-212 Q0,-186 40,-212 Q0,-200 -40,-212Z', skin);
    for (let i = 0; i < 3; i++) circ(ctx, 0, -150 + i * 50, 6, C.white, true, 3);
    sh(ctx, 'M-60,-120 Q-30,-150 0,-120 Q30,-150 60,-120', null, shade(top, -.25), 5);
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
  else if (L.young) eyes(x => { ell(ctx, x + ex, 5 + ey, 10.5, 12.5, C.O, false); circ(ctx, x + ex + 3.5, 0 + ey, 3.6, C.white, false); circ(ctx, x + ex - 3, 10 + ey, 1.8, C.white, false); if (L.lashes) line(ctx, `M${x + 9},${-4} L${x + 17},${-11} M${x + 11},${2} L${x + 19},${-2}`, 3.5); });
  else eyes(x => { circ(ctx, x + ex, 6 + ey, 8.5, C.O, false); circ(ctx, x + ex + 2.5, 2 + ey, 2.6, C.white, false); });
  // alis
  const brow = (d1: string, d2: string, w = 4.5) => { line(ctx, d1, w); line(ctx, d2, w); };
  if (e === 'angry') { brow('M-46,-28 L-10,-12', 'M16,-12 L56,-28', 7); ctx.save(); ctx.globalAlpha *= .28; ell(ctx, 4, -8, 70, 30, '#E8574A', false); ctx.restore(); }
  else if (e === 'happy') brow('M-40,-26 Q-26,-34 -12,-26', 'M22,-28 Q36,-36 50,-28');
  else if (e === 'sad' || e === 'worry' || e === 'scared') brow('M-42,-14 L-12,-24', 'M20,-24 L52,-14');
  else if (e === 'shock') brow('M-42,-32 Q-26,-40 -10,-32', 'M20,-32 Q36,-40 52,-32');
  else if (e === 'think') brow('M-42,-22 L-12,-26', 'M20,-30 Q36,-38 52,-28');
  // mulut
  switch (e) {
    case 'happy': sh(ctx, 'M-24,38 Q8,86 40,38 Q8,48 -24,38Z', C.O, true, 4); fl(ctx, 'M-18,41 Q8,49 34,41 L32,47 Q8,54 -16,47Z', C.white); fl(ctx, 'M-4,62 Q8,74 22,62 Q8,56 -4,62Z', C.coral); break;
    case 'talk': ell(ctx, 8, 50, 14, 4 + 10 * st.mouth, C.O, true, 0, 4); break;
    case 'shock': ell(ctx, 8, 56, 15, 22, C.O, true, 0, 4); ell(ctx, 8, 66, 9, 7, C.coral, false); break;
    case 'scared': sh(ctx, 'M-14,56 Q-6,46 2,56 Q10,46 18,56 Q26,46 32,56', null, true, 4); break;
    case 'sad': line(ctx, 'M-12,62 Q8,42 28,62', 5); break;
    case 'angry': sh(ctx, 'M-20,50 Q8,44 36,50 Q36,68 8,68 Q-20,68 -20,50Z', C.O, true, 4); fl(ctx, 'M-14,52 Q8,48 30,52 L30,62 Q8,64 -14,62Z', C.white); line(ctx, 'M-14,57 L30,57 M-3,50 L-3,64 M8,49 L8,65 M19,50 L19,64', 2.5); break;
    case 'worry': line(ctx, 'M-10,54 Q0,48 8,54 Q16,60 26,54', 4.5); break;
    case 'smirk': line(ctx, 'M-6,52 Q14,58 30,44', 4.5); break;
    case 'think': line(ctx, 'M-4,54 L22,50', 4.5); break;
    case 'sleepy': ell(ctx, 8, 54, 7, 9, C.O, true, 0, 4); break;
    default: line(ctx, 'M-6,53 Q8,55.5 22,53', 4.5);
  }
  // pipi merah hanya saat senang/bicara; wajah datar & sedih tanpa rona (tidak terlihat tersenyum)
  const blush = e === 'happy' || e === 'wink' || e === 'smirk' ? .55 : e === 'talk' ? .4 : e === 'neutral' ? .22 : 0;
  if (blush && L.skin !== 'pale') { ctx.save(); ctx.globalAlpha *= blush; ell(ctx, -50, 34, 14, 8, C.coral, false); ell(ctx, 66, 32, 12, 7, C.coral, false); ctx.restore(); }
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
    case 'quiff':
      sh(ctx, 'M-92,-4 Q-106,-60 -72,-94 Q-24,-128 36,-122 Q92,-112 98,-58 Q100,-24 88,-4 Q82,-40 66,-52 Q50,-46 34,-60 Q14,-44 -8,-58 Q-30,-44 -52,-56 Q-70,-36 -92,-4Z', hc);
      sh(ctx, 'M-60,-96 Q-30,-140 30,-136 Q80,-128 96,-92 Q70,-108 40,-104 Q0,-112 -60,-96Z', hc, true, 5);
      line(ctx, 'M-30,-110 Q10,-124 50,-114 M-50,-80 Q-30,-90 -10,-84', 5, hd); break;
    case 'wavy':
      sh(ctx, 'M-100,40 Q-116,-50 -70,-96 Q-10,-134 50,-114 Q104,-94 98,-20 Q100,10 92,40 Q80,-20 60,-48 Q30,-64 -4,-60 Q-30,-84 -60,-70 Q-84,-30 -86,30Z', hc);
      line(ctx, 'M-60,-82 Q-20,-110 20,-100 M-80,-30 Q-90,0 -84,30', 5, hd); break;
    case 'bob':
      sh(ctx, 'M-104,70 Q-118,-50 -70,-96 Q-10,-134 50,-114 Q108,-94 104,-20 Q104,40 96,70 Q86,74 80,60 Q86,-30 50,-58 Q0,-56 -30,-74 Q-74,-50 -80,60 Q-90,76 -104,70Z', hc);
      line(ctx, 'M-50,-90 Q-10,-104 30,-94', 5, hd); break;
    case 'tuft':
      sh(ctx, 'M-10,-92 Q-14,-130 14,-136 Q34,-130 26,-112 Q16,-118 10,-108 Q14,-96 -10,-92Z', hc, true, 5);
      line(ctx, 'M-60,-74 Q-40,-86 -24,-80 M24,-82 Q44,-88 62,-74', 4, hd); break;
    case 'ghost':
      sh(ctx, 'M-104,120 Q-120,-40 -70,-96 Q0,-136 70,-96 Q118,-40 104,120 Q96,40 70,-20 Q40,-50 20,-40 Q-10,40 -30,110 Q-40,10 -60,-30 Q-90,20 -104,120Z', hc); break;
  }
  if (L.crown) { sh(ctx, 'M-60,-96 L-70,-160 L-36,-126 L0,-174 L36,-126 L70,-160 L60,-96 Q0,-110 -60,-96Z', C.gold); circ(ctx, 0, -130, 9, C.red, true, 4); fl(ctx, 'M30,-110 L50,-140 L56,-100Z', C.gold2); }
  drawHat(ctx, L);
  if (L.headset) { line(ctx, 'M-96,0 Q-100,-120 0,-124 Q100,-120 96,0', 8); ctx.fillStyle = C.night; sh(ctx, 'M-114,-20 L-84,-20 L-84,30 L-114,30Z', C.night); sh(ctx, 'M84,-20 L114,-20 L114,30 L84,30Z', C.night); }
}
function drawBackHair(ctx: Ctx, L: Look) {
  const hc = L.hairColor ?? '#C9C3F6'; const hair = L.hair ?? 'tousled';
  if (hair === 'long' || hair === 'ghost') sh(ctx, hair === 'ghost' ? 'M-108,-60 Q-150,150 -130,330 Q-60,300 0,320 Q60,300 130,330 Q150,150 108,-60 Q0,-140 -108,-60Z' : 'M-100,-40 Q-128,90 -110,190 Q0,214 110,190 Q128,90 100,-40 Q0,-120 -100,-40Z', hc);
  if (hair === 'wavy') sh(ctx, 'M-104,-40 Q-140,80 -118,200 Q-100,240 -60,220 Q0,240 60,220 Q100,240 118,200 Q140,80 104,-40 Q0,-130 -104,-40Z', hc);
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
  if (L.baby) { drawBaby(ctx, L, st, skin, skin2); return; }
  const an = armsNow(L.carry ? { ...st, pose: 'carry', prevPose: 'carry', poseK: 1 } : st); const { tilt, lean, knee } = an; let { l, r } = an;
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
    const hs = L.head ?? 1;
    withT(ctx, 0, -330 + breathe * .4 - (hs - 1) * 110, tilt, hs, () => drawHead(ctx, L, st, skin, skin2));
    const armSwing = L.carry ? 0 : st.walking || st.running ? Math.sin(st.walkPhase) * (st.running ? 20 : 26) : 0;
    const swing = (a: ArmDef, s: number): ArmDef => ({ e: [a.e[0] + s * .4, a.e[1]], h: [a.h[0] + s, a.h[1] - Math.abs(s) * .2], type: a.type });
    const sl = L.outfit === 'tshirt' ? .42 : 1;
    drawArm(ctx, -92, -175 + breathe * .3, swing(l, armSwing), sleeve, skin, skin2, -1, sl);
    drawArm(ctx, 92, -175 + breathe * .3, swing(r, -armSwing), sleeve, skin, skin2, 1, sl);
    if (L.carry) drawCarried(ctx, L.carry, st);
    ctx.restore();
  });
}

/** wajah bayi kecil (dipakai bayi duduk & bayi digendong) */
function babyFace(ctx: Ctx, r: number, skin: string, skin2: string, hc: string, st: CharState, cap?: string, pom = true) {
  circ(ctx, 0, 0, r, skin); fl(ctx, `M${r * .5},${-r * .6} Q${r},${-r * .2} ${r * .9},${r * .3} Q${r * .7},${r * .9} ${r * .1},${r}  Q${r * .8},${r * .5} ${r * .5},${-r * .6}Z`, skin2, .8);
  if (cap) { sh(ctx, `M${-r * 1.02},${-r * .05} Q${-r},${-r * 1.1} 0,${-r * 1.08} Q${r},${-r * 1.1} ${r * 1.02},${-r * .05} Q0,${-r * .45} ${-r * 1.02},${-r * .05}Z`, cap); if (pom) circ(ctx, 0, -r * 1.12, r * .2, cap); }
  else sh(ctx, `M${-r * .1},${-r * .95} Q${-r * .15},${-r * 1.35} ${r * .2},${-r * 1.4} Q${r * .42},${-r * 1.3} ${r * .3},${-r * 1.12}`, null, hc, 5);
  const sleep = st.expr === 'sleepy', cry = st.expr === 'sad';
  for (const x of [-r * .36, r * .36]) { if (sleep || st.blink) line(ctx, `M${x - r * .14},${r * .05} Q${x},${r * .16} ${x + r * .14},${r * .05}`, 4); else { circ(ctx, x, r * .08, r * .12, C.O, false); circ(ctx, x + r * .04, r * .03, r * .04, C.white, false); } }
  ctx.save(); ctx.globalAlpha *= .55; ell(ctx, -r * .58, r * .38, r * .16, r * .1, C.coral, false); ell(ctx, r * .58, r * .38, r * .16, r * .1, C.coral, false); ctx.restore();
  if (cry) ell(ctx, 0, r * .52, r * .16, r * .2, C.O, true, 0, 4); else if (st.expr === 'happy' || st.expr === 'talk') sh(ctx, `M${-r * .18},${r * .44} Q0,${r * .7} ${r * .18},${r * .44}Z`, C.O, true, 3); else line(ctx, `M${-r * .1},${r * .5} Q0,${r * .58} ${r * .1},${r * .5}`, 4);
}
/** bayi duduk (tokoh 'baby'): titik (0,262) = lantai */
function drawBaby(ctx: Ctx, L: Look, st: CharState, skin: string, skin2: string) {
  const top = L.top ?? C.sky, t = st.t, wave = Math.sin(t * 4) * 12;
  ctx.save(); ctx.globalAlpha *= .22; ell(ctx, 0, 262, 170, 24, C.O, false); ctx.restore();
  // kaki
  for (const s of [-1, 1]) { tube(ctx, `M${s * 50},180 Q${s * 120},220 ${s * 150},240`, top, 70); circ(ctx, s * 168, 238, 30, skin); }
  sh(ctx, 'M-120,250 Q-140,120 -90,40 Q0,0 90,40 Q140,120 120,250 Q0,272 -120,250Z', top);
  fl(ctx, 'M70,50 Q130,120 118,248 L90,252 Q110,140 70,50Z', shade(top, -.14));
  sh(ctx, 'M-80,200 Q0,180 80,200 Q90,250 0,262 Q-90,250 -80,200Z', C.white);
  // lengan melambai
  for (const s of [-1, 1]) { const hy = 60 - (s > 0 ? wave : -wave); tube(ctx, `M${s * 90},70 Q${s * 150},90 ${s * 160},${hy}`, top, 50); circ(ctx, s * 166, hy - 10, 26, skin); }
  withT(ctx, 0, -70, Math.sin(t * 2) * 4, 1, () => babyFace(ctx, 120, skin, skin2, L.hairColor ?? C.O, st));
}
/** bayi (bedong) atau balita dalam gendongan, di depan dada; lengan penggendong digambar sesudahnya */
function drawCarried(ctx: Ctx, kind: 'baby' | 'toddler', st: CharState) {
  const t = st.t; const kid: CharState = { ...st, expr: kind === 'baby' && Math.sin(t * .7) > .4 ? 'sleepy' : 'happy', blink: (t % 3.1) > 2.95 };
  if (kind === 'baby') {
    withT(ctx, 0, -120 + Math.sin(t * 2.5) * 3, -10, 1, () => {
      sh(ctx, 'M-110,-20 Q-130,40 -60,64 L90,60 Q140,50 136,0 Q130,-50 80,-58 L-60,-56 Q-110,-50 -110,-20Z', C.cream);
      fl(ctx, 'M-60,40 Q20,70 120,40 Q110,60 90,60 L-60,64Z', C.cream2);
      line(ctx, 'M-20,-50 Q0,0 -20,60 M30,-56 Q50,0 30,60', 4, C.cream2);
      withT(ctx, 92, -18, -8, 1, () => babyFace(ctx, 60, C.skin, C.skin2, C.O, kid, C.sky));
    });
  } else {
    withT(ctx, 120, -110 + Math.sin(t * 2.5) * 3, 0, .5, () => {
      tube(ctx, 'M-50,140 Q-120,200 -150,300', C.yellow2, 64); tube(ctx, 'M50,140 Q90,220 70,310', C.yellow2, 64);
      sh(ctx, 'M-100,160 Q-110,-40 -80,-110 Q0,-140 80,-110 Q110,-40 100,160 Q0,190 -100,160Z', C.yellow);
      tube(ctx, 'M-70,-70 Q-160,-120 -200,-200', C.yellow, 60); circ(ctx, -205, -210, 34, C.skinTan);
      tube(ctx, 'M80,-60 Q140,0 120,60', C.yellow, 56); circ(ctx, 118, 70, 32, C.skinTan);
      tube(ctx, 'M0,-120 L0,-180', C.skinTan, 70);
      withT(ctx, 0, -250, 0, 1.3, () => babyFace(ctx, 110, C.skinTan, C.skinTan2, '#3B2E4A', kid, '#3B2E4A', false));
    });
  }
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
