/**
 * Cerita Horor — alat bersama: palet per tampilan (look), angka acak tetap, kabut, bintik film, vinyet.
 * Semua gambar di gaya ini memakai warna dari palet aktif `P` supaya satu adegan bisa berganti tampilan
 * (malam biru, senter, kamera malam, merah, film tua, kabut) tanpa menggambar ulang aset.
 */
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

export const LOOKS = ['moon', 'torch', 'cctv', 'red', 'old', 'mist'] as const;
export type Look = typeof LOOKS[number];
export const LOOK_LABEL: Record<Look, string> = { moon: 'Malam Mencekam', torch: 'Senter di Kegelapan', cctv: 'Rekaman Kamera Malam', red: 'Merah Suram', old: 'Film Tua', mist: 'Kabut Pekat' };

export interface Pal {
  sky: [string, string, string]; far: string; mid: string; near: string; ground: string; ink: string; rim: string;
  fog: string; /** "r,g,b" */ moon: string; moonGlow: string; light: string; lightRGB: string; ghost: string; ghostGlow: string;
  wall: string; wall2: string; floor: string; wood: string; blood: string; eye: string; text: string;
}
const PALS: Record<Look, Pal> = {
  moon: { sky: ['#03050a', '#142238', '#05070c'], far: '#0d1626', mid: '#0a111d', near: '#05080e', ground: '#060a10', ink: '#020306', rim: '#8fa9c8', fog: '120,145,175', moon: '#dfe6ea', moonGlow: '150,180,210', light: '#d9a24a', lightRGB: '255,190,90', ghost: '#e4ebf0', ghostGlow: '200,225,255', wall: '#1a2232', wall2: '#141b28', floor: '#0e131c', wood: '#1d1a1c', blood: '#7a0a0a', eye: '#f3f0e0', text: '#e9e4dc' },
  torch: { sky: ['#050403', '#1c140d', '#050403'], far: '#2a2018', mid: '#3a2c20', near: '#1a120c', ground: '#2b2017', ink: '#0a0705', rim: '#e8c890', fog: '150,130,105', moon: '#e8dcc0', moonGlow: '200,170,120', light: '#ffd08a', lightRGB: '255,215,150', ghost: '#cfd3c8', ghostGlow: '220,225,210', wall: '#4a3c2c', wall2: '#3e3224', floor: '#33261a', wood: '#2a1d12', blood: '#6e0b08', eye: '#f2eedc', text: '#efe6d6' },
  cctv: { sky: ['#020a04', '#0c2a14', '#020905'], far: '#0e3018', mid: '#0b2613', near: '#06170b', ground: '#0a2412', ink: '#031007', rim: '#7dffa0', fog: '120,230,150', moon: '#c8ffd6', moonGlow: '120,255,160', light: '#b8ffcc', lightRGB: '180,255,200', ghost: '#e8fff0', ghostGlow: '200,255,215', wall: '#123a1e', wall2: '#0f3119', floor: '#0b2814', wood: '#0d2a16', blood: '#062a10', eye: '#ffffff', text: '#d8ffd8' },
  red: { sky: ['#0c0303', '#4a0d0a', '#080202'], far: '#2a0605', mid: '#1a0303', near: '#0b0101', ground: '#090101', ink: '#050101', rim: '#e0502c', fog: '120,25,18', moon: '#c9452c', moonGlow: '200,60,30', light: '#ff5a2a', lightRGB: '255,90,40', ghost: '#ead6cf', ghostGlow: '255,170,150', wall: '#2c0a08', wall2: '#220706', floor: '#180504', wood: '#1a0605', blood: '#b0100c', eye: '#ffe6d0', text: '#f2dcd2' },
  old: { sky: ['#0e0b07', '#3e3426', '#0b0906'], far: '#2e271d', mid: '#241e16', near: '#16120c', ground: '#1a150f', ink: '#0d0a06', rim: '#d8c49a', fog: '170,150,115', moon: '#e9dcc0', moonGlow: '210,190,150', light: '#f0d49a', lightRGB: '240,212,154', ghost: '#e8dfcc', ghostGlow: '235,220,190', wall: '#4a3f30', wall2: '#3f3528', floor: '#2e261c', wood: '#2b2118', blood: '#4a1a10', eye: '#f4ecd8', text: '#efe4cc' },
  mist: { sky: ['#20262a', '#4c585e', '#1a1f22'], far: '#3a4449', mid: '#2a3236', near: '#151a1d', ground: '#161b1e', ink: '#0a0d0f', rim: '#c4d2d8', fog: '190,200,205', moon: '#eef2f2', moonGlow: '210,220,225', light: '#e0b870', lightRGB: '240,200,130', ghost: '#f2f4f4', ghostGlow: '230,240,245', wall: '#2e3639', wall2: '#283033', floor: '#1d2326', wood: '#221f1e', blood: '#5e0e0c', eye: '#ffffff', text: '#eef0ee' },
};
export let P: Pal = PALS.moon;
export let LOOK: Look = 'moon';
export function setLook(l: Look) { LOOK = l; P = PALS[l]; }
export const palOf = (l: Look) => PALS[l];

// ---------- angka acak tetap ----------
export function hash(n: number) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
export function rnd(seed: number) { let s = (Math.floor(seed * 9301) % 2147483646) + 1; if (s <= 0) s += 2147483646; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
export function noise1(t: number, seed = 0) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return hash(i + seed * 57) * (1 - u) + hash(i + 1 + seed * 57) * u; }
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeIn = (x: number) => Math.pow(clamp(x), 2.4);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const rgba = (rgb: string, a: number) => `rgba(${rgb},${a})`;

// ---------- kanvas bantu ----------
export function mkCanvas(w: number, h: number): AnyCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(Math.max(1, w | 0), Math.max(1, h | 0));
  const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c;
}
const ctx2d = (c: AnyCanvas) => c.getContext('2d') as Ctx;

/** bintik film: 3 ubin noise, dipilih per frame */
let GRAIN: AnyCanvas[] | null = null;
export function grain(g: Ctx, W: number, H: number, t: number, a: number) {
  if (!GRAIN) {
    GRAIN = [0, 1, 2].map(k => { const c = mkCanvas(256, 256); const q = ctx2d(c); const d = q.createImageData(256, 256); const r = rnd(k + 3);
      for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); return c; });
  }
  const f = Math.floor(t * 24); const tile = GRAIN[f % 3]; const ox = hash(f) * 256, oy = hash(f + 9) * 256;
  g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; const pat = g.createPattern(tile as any, 'repeat')!;
  g.translate(-ox, -oy); g.fillStyle = pat; g.fillRect(ox, oy, W, H); g.restore();
}
export function vignette(g: Ctx, W: number, H: number, s: number, col = '0,0,0', cx = W / 2, cy = H * .47, r0 = .22, r1 = .75) {
  const m = Math.max(W, H); const gr = g.createRadialGradient(cx, cy, m * r0 * .6, cx, cy, m * r1 * .62);
  gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},${s})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
/** sprite gumpalan kabut (lembut, tanpa filter blur) */
let FOG: AnyCanvas | null = null;
function fogSprite() {
  if (FOG) return FOG; FOG = mkCanvas(256, 128); const q = ctx2d(FOG); const r = rnd(5);
  for (let i = 0; i < 14; i++) { const x = 40 + r() * 176, y = 40 + r() * 48, rr = 26 + r() * 40; const gr = q.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 256, 128); }
  return FOG;
}
const FOG_TINT = new Map<string, AnyCanvas>();
function fogTinted(rgb: string) {
  let c = FOG_TINT.get(rgb); if (c) return c; const s = fogSprite(); c = mkCanvas(256, 128); const q = ctx2d(c);
  q.drawImage(s as any, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = `rgb(${rgb})`; q.fillRect(0, 0, 256, 128); FOG_TINT.set(rgb, c); return c;
}
/** lapisan kabut bergerak: y0..y1 = pita, a = kepekatan, speed = px/dtk, seed = susunan */
export function fog(g: Ctx, W: number, y0: number, y1: number, a: number, t: number, seed = 1, speed = 18, n = 9, rgb = P.fog) {
  const sp = fogTinted(rgb); const r = rnd(seed); g.save(); g.globalAlpha = clamp(a, 0, 1);
  for (let i = 0; i < n; i++) { const w = W * (.55 + r() * .7), h = w * .32 * (.7 + r() * .6); const span = W + w; let x = (r() * span + t * speed * (.6 + r() * .8)) % span - w * .5; const y = y0 + r() * (y1 - y0) - h / 2;
    g.drawImage(sp as any, x - w * .25, y, w, h); }
  g.restore();
}
/** cahaya lembut (radial) */
export function glow(g: Ctx, x: number, y: number, r: number, rgb: string, a: number, mode: GlobalCompositeOperation = 'lighter') {
  if (a <= 0 || r <= 0) return; g.save(); g.globalCompositeOperation = mode; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(.45, `rgba(${rgb},${a * .35})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
export function ctxOf(c: AnyCanvas) { return ctx2d(c); }

/** pohon bercabang (siluet). sway = goyang angin (radian) */
export function tree(g: Ctx, x: number, y: number, s: number, col: string, seed: number, sway = 0, leaves = 0) {
  const r = rnd(seed); g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round';
  const br = (x: number, y: number, a: number, l: number, w: number, d: number) => {
    if (d > 6 || l < s * .03) { if (leaves && r() < leaves) { g.beginPath(); g.ellipse(x, y, l * 2.2, l * 1.4, a, 0, 7); g.fill(); } return; }
    const aa = a + sway * (d + 1) * .35; const x2 = x + Math.cos(aa) * l, y2 = y + Math.sin(aa) * l;
    g.lineWidth = Math.max(1, w); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + (r() - .5) * l * .3, (y + y2) / 2, x2, y2); g.stroke();
    br(x2, y2, aa - .32 - r() * .38, l * (.62 + r() * .14), w * .62, d + 1); br(x2, y2, aa + .28 + r() * .38, l * (.6 + r() * .15), w * .6, d + 1);
    if (r() < .35) br(x2, y2, aa + (r() - .5) * .3, l * .52, w * .5, d + 2);
  };
  // akar
  g.beginPath(); g.moveTo(x - s * .09, y + 2); g.quadraticCurveTo(x - s * .02, y - s * .05, x - s * .03, y - s * .15); g.lineTo(x + s * .03, y - s * .15); g.quadraticCurveTo(x + s * .02, y - s * .05, x + s * .1, y + 2); g.fill();
  br(x, y, -Math.PI / 2 + (r() - .5) * .12, s * .42, s * .07, 0); g.restore();
}
/** teks dengan bayangan — untuk HUD/label */
export function label(g: Ctx, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left') {
  g.save(); g.font = font; g.textAlign = align; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(s, x + 2, y + 2); g.fillStyle = col; g.fillText(s, x, y); g.restore();
}
