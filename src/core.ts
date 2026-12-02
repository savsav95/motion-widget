/** Utilitas gambar & palet bersama. */
export type Ctx = CanvasRenderingContext2D;

export const C = {
  O: '#1E1B3A',
  // latar pastel
  pink: '#EC9DCF', pink2: '#F7C1DE', lav: '#C9C3EE', lav2: '#B3ACE3', lav3: '#A79FD8', counter: '#BDB9F3', shadow: '#A29DEB',
  mint: '#BFE8D2', mint2: '#9FD8BA', yellow: '#FFD97A', yellow2: '#F5C451', cream: '#FFF1D6', cream2: '#F3DFBC', sky: '#BFE3F5', sky2: '#9ECFEA',
  peach: '#FFC9A8', coral: '#F59C8E', coral2: '#E57F72', red: '#E8696B', orange: '#F7A65B',
  // malam & horor
  night: '#4A4F8C', night2: '#5E64A3', night3: '#3C406F', dark: '#2A2D52', dark2: '#22243F', fog: '#8C8FB8',
  // alam
  green: '#8FD3A8', green2: '#6FBF8E', green3: '#4FA374', leaf: '#7CC498', brown: '#C99A6B', brown2: '#A87B52', wood: '#D9A877', rock: '#B9B4CF', rock2: '#9C97B8',
  sea: '#86CFCB', sea2: '#5FB0B4', deep: '#3F6C8C', deep2: '#2F5675', sand: '#F6DDB0', sand2: '#E8C88E',
  // benda
  white: '#FFFFFF', steel: '#EEF1F8', steel2: '#C9D0E6', grey: '#D9DCEF', window: '#9FC3E8', gold: '#FFD15C', gold2: '#E8AE2E', silver: '#DDE2EE',
  money: '#9FD9A8', money2: '#7CC28A', blood: '#D9575C', bone: '#F4EEDC', purple: '#9C86E0', purple2: '#7E68C9', blue: '#7EA8F3', blue2: '#6A93E6',
  skin: '#F5CDB3', skin2: '#E9B798', skinTan: '#D9A27C', skinTan2: '#C48A63', skinDark: '#A8704B', skinDark2: '#8E5A39', pale: '#E9ECF2', pale2: '#CDD2E0',
};
export const SW = 6; // ketebalan outline pada kanvas 1080 lebar

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeIO = (t: number) => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t: number) => { t = clamp(t); return 1 - Math.pow(1 - t, 3); };
export const easeBack = (t: number) => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const cache = new Map<string, Path2D>();
export function P(d: string): Path2D { let p = cache.get(d); if (!p) { p = new Path2D(d); cache.set(d, p); } return p; }

// =====================================================================
// Mode render: menentukan CARA menggambar (gaya visual) tanpa mengubah aset.
//   flat       = warna blok + outline gelap (gaya asli)
//   whiteboard = garis spidol hitam bergetar, isi warna sangat pudar, bayangan diarsir
// =====================================================================
export type RenderMode = 'flat' | 'whiteboard';
export const RS = { mode: 'flat' as RenderMode, raw: 0 };
/** gambar tanpa terpengaruh mode (mis. tangan berwarna di whiteboard) */
export function rawDraw(fn: () => void) { RS.raw++; try { fn(); } finally { RS.raw--; } }
const WB_INK = '#232323';
function hexRgb(h: string): [number, number, number] | null { const m = /^#([0-9a-f]{6})$/i.exec(h); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
const lum = (c: [number, number, number]) => (.299 * c[0] + .587 * c[1] + .114 * c[2]) / 255;
function wbFill(c: string): string | null {
  const rgb = hexRgb(c); if (!rgb) return null;
  const k = .84; const m = rgb.map(v => Math.round(v + (255 - v) * k)); return `rgb(${m[0]},${m[1]},${m[2]})`;
}
const hatchCache = new WeakMap<object, CanvasPattern | null>();
function hatch(ctx: Ctx): CanvasPattern | string {
  let p = hatchCache.get(ctx); if (p !== undefined) return p ?? 'rgba(0,0,0,.08)';
  try { const c = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(18, 18) : Object.assign(document.createElement('canvas'), { width: 18, height: 18 })) as any; const g = c.getContext('2d'); g.strokeStyle = 'rgba(35,35,35,.55)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-2, 20); g.lineTo(20, -2); g.stroke(); p = ctx.createPattern(c, 'repeat'); } catch { p = null; }
  hatchCache.set(ctx, p); return p ?? 'rgba(0,0,0,.08)';
}
const wb = () => RS.mode === 'whiteboard' && RS.raw === 0;

/** isi + outline gelap */
export function sh(ctx: Ctx, d: string | Path2D, fill: string | null, stroke: boolean | string = true, w = SW) {
  const p = typeof d === 'string' ? P(d) : d;
  if (wb()) {
    if (fill) { const f = wbFill(fill); if (f) { ctx.fillStyle = f; ctx.fill(p); } }
    let sc: string | null = null, lw = w;
    if (stroke) { sc = stroke === true ? WB_INK : stroke; const rgb = hexRgb(sc); if (rgb && lum(rgb) > .85) sc = null; else sc = WB_INK; lw = Math.max(w, 5); }
    else if (fill) { const rgb = hexRgb(fill); if (rgb && lum(rgb) < .97) { sc = WB_INK; lw = 3.2; } }
    if (sc) {
      ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = sc; ctx.lineWidth = lw; ctx.stroke(p);
      const pa = ctx.globalAlpha; ctx.globalAlpha = pa * .35; ctx.save(); ctx.translate(1.8, 1.2); ctx.lineWidth = lw * .6; ctx.stroke(p); ctx.restore(); ctx.globalAlpha = pa;
    }
    return;
  }
  if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
  if (stroke) { ctx.strokeStyle = stroke === true ? C.O : stroke; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(p); }
}
/** isi saja (untuk bayangan/sorotan) */
export function fl(ctx: Ctx, d: string | Path2D, fill: string, alpha = 1) {
  const pa = ctx.globalAlpha;
  if (wb()) { const rgb = hexRgb(fill); if (rgb && lum(rgb) > .8) return; ctx.globalAlpha = pa * .9; ctx.fillStyle = hatch(ctx); ctx.fill(typeof d === 'string' ? P(d) : d); ctx.globalAlpha = pa; return; }
  ctx.globalAlpha = pa * alpha; ctx.fillStyle = fill; ctx.fill(typeof d === 'string' ? P(d) : d); ctx.globalAlpha = pa;
}
/** latar penuh (mengikuti mode) */
export function bgFill(ctx: Ctx, col: string): string { return wb() ? '#FBFBF7' : col; }
export function rr(x: number, y: number, w: number, h: number, r: number): Path2D { const p = new Path2D(); (p as any).roundRect ? (p as any).roundRect(x, y, w, h, r) : p.rect(x, y, w, h); return p; }
export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, stroke: boolean | string = true, lw = SW) { sh(ctx, rr(x, y, w, h, r), fill, stroke, lw); }
export function circ(ctx: Ctx, x: number, y: number, r: number, fill: string | null, stroke: boolean | string = true, w = SW) { const p = new Path2D(); p.arc(x, y, Math.max(.01, r), 0, Math.PI * 2); sh(ctx, p, fill, stroke, w); }
export function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | null, stroke: boolean | string = true, rot = 0, w = SW) { const p = new Path2D(); p.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), rot, 0, Math.PI * 2); sh(ctx, p, fill, stroke, w); }
export function line(ctx: Ctx, d: string, w = SW, col = C.O) { sh(ctx, d, null, col, w); }
/** garis sorot putih */
export function hl(ctx: Ctx, d: string, w = 7, col = C.white, a = .9) { const pa = ctx.globalAlpha; ctx.globalAlpha = pa * a; line(ctx, d, w, col); ctx.globalAlpha = pa; }
export function withT(ctx: Ctx, x: number, y: number, rot: number, s: number, fn: () => void, sx = 1, sy = 1) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot * Math.PI / 180); ctx.scale(s * sx, s * sy); fn(); ctx.restore();
}
/** pipa/tabung tebal ber-outline (lengan, gagang, batang) */
export function tube(ctx: Ctx, d: string, col: string, w: number) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (wb()) { ctx.strokeStyle = WB_INK; ctx.lineWidth = w + 10; ctx.stroke(P(d)); ctx.strokeStyle = wbFill(col) ?? '#FFFFFF'; ctx.lineWidth = w; ctx.stroke(P(d)); return; }
  ctx.strokeStyle = C.O; ctx.lineWidth = w + SW * 2; ctx.stroke(P(d));
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(P(d));
}
export function sparkle(ctx: Ctx, x: number, y: number, s: number, col = C.white) { withT(ctx, x, y, 0, s, () => sh(ctx, 'M0,-14 Q2,-2 14,0 Q2,2 0,14 Q-2,2 -14,0 Q-2,-2 0,-14Z', col, false)); }
export function glyph(ctx: Ctx, ch: string, col: string, size = 300, outline = true) {
  ctx.font = `900 ${size}px "Arial Black", Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (wb()) { ctx.lineWidth = 6; ctx.strokeStyle = WB_INK; ctx.strokeText(ch, 0, size * .03); ctx.fillStyle = wbFill(col) ?? '#fff'; ctx.fillText(ch, 0, size * .03); return; }
  if (outline) { ctx.lineWidth = 12; ctx.strokeStyle = C.O; ctx.lineJoin = 'round'; ctx.strokeText(ch, 0, size * .03); }
  ctx.fillStyle = col; ctx.fillText(ch, 0, size * .03);
}
/** gumpalan halus (pulau, semak, awan tak beraturan) */
export function blobPath(cx: number, cy: number, r: number, seed: number, n = 10, squash = .8, jitter = .3): string {
  const pts: [number, number][] = [];
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; const rr_ = r * (1 - jitter / 2 + jitter * rnd(seed * 13 + k)); pts.push([cx + Math.cos(a) * rr_, cy + Math.sin(a) * rr_ * squash]); }
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]); let d = `M${m0[0]},${m0[1]}`;
  for (let k = 0; k < n; k++) { const m = mid(pts[k], pts[(k + 1) % n]); d += ` Q${pts[k][0]},${pts[k][1]} ${m[0]},${m[1]}`; }
  return d + 'Z';
}
export function blink(t: number, ph = 0) { return ((t + ph) % 3.3) > 3.15; }
