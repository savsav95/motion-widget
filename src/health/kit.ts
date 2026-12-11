/**
 * Kesehatan — alat bersama: 5 tampilan (look) + "sistem cat" (paint) sehingga satu aset (tokoh, organ, benda, latar)
 * otomatis tergambar sesuai tampilan: toon (kartun pastel bergaris tebal), clinic (infografis flat), holo (hologram
 * tembus pandang menyala), micro (dunia mikroskopis) dan sketch (gambar tangan di buku catatan).
 */
import { mkCanvas, ctxOf, hash, rnd, noise1, clamp, ease, easeOut, easeIn, lerp, grain, vignette, glow } from '../horror/kit';
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;
export { mkCanvas, ctxOf, hash, rnd, noise1, clamp, ease, easeOut, easeIn, lerp, grain, vignette, glow };

export const HLOOKS = ['toon', 'clinic', 'holo', 'micro', 'sketch'] as const;
export type HLook = typeof HLOOKS[number];
export const HLOOK_LABEL: Record<HLook, string> = { toon: 'Organ Lucu', clinic: 'Klinik Infografis', holo: 'Anatomi Hologram', micro: 'Dunia Mikro', sketch: 'Sketsa Medis' };

export interface HPal {
  bg: [string, string]; ink: string; lw: number; text: string; sub: string; accent: string; accent2: string; good: string; bad: string; warn: string;
  card: string; cardInk: string; glow: string; /** "r,g,b" warna sorot */ hi: string; font: string; fontB: string; floor: string; wall: string; wall2: string;
}
export const PALS: Record<HLook, HPal> = {
  toon: { bg: ['#fff1f4', '#ffd9e3'], ink: '#4a2333', lw: 1, text: '#4a2333', sub: '#8a5566', accent: '#ff5c7a', accent2: '#5cc8ff', good: '#3cc47a', bad: '#ff4d4d', warn: '#ffb020', card: '#ffffff', cardInk: '#4a2333', glow: '255,120,150', hi: '255,80,110', font: '"Baloo 2", "Fredoka", sans-serif', fontB: '800', floor: '#ffc7d4', wall: '#ffe6ec', wall2: '#ffd2dd' },
  clinic: { bg: ['#eef9f7', '#d8f0ec'], ink: '#173a40', lw: .7, text: '#173a40', sub: '#4a6a6d', accent: '#0f9488', accent2: '#ff7a45', good: '#22a55a', bad: '#e5484d', warn: '#f5a524', card: '#ffffff', cardInk: '#173a40', glow: '40,200,190', hi: '255,90,80', font: '"Poppins", "Inter Tight", sans-serif', fontB: '800', floor: '#cfe9e4', wall: '#eaf7f5', wall2: '#dcefeb' },
  holo: { bg: ['#06223f', '#01060d'], ink: '#7fe0ff', lw: .8, text: '#dff6ff', sub: '#8fd8ff', accent: '#ff4d6d', accent2: '#3cffa0', good: '#3cffa0', bad: '#ff4d6d', warn: '#ffc94d', card: 'rgba(8,40,70,.72)', cardInk: '#dff6ff', glow: '60,200,255', hi: '255,70,100', font: '"B612", "Inter Tight", sans-serif', fontB: '700', floor: '#0a2a48', wall: '#06223f', wall2: '#0a2c50' },
  micro: { bg: ['#7a1020', '#14030a'], ink: '#3a0a14', lw: .8, text: '#ffffff', sub: '#ffc9d2', accent: '#8cff5a', accent2: '#ffffff', good: '#8cff5a', bad: '#ff3355', warn: '#ffd23f', card: 'rgba(0,0,0,.55)', cardInk: '#ffffff', glow: '255,140,160', hi: '140,255,90', font: '"Inter Tight", sans-serif', fontB: '800', floor: '#4a0814', wall: '#5a0a18', wall2: '#3a0610' },
  sketch: { bg: ['#fbf8f0', '#f4efe2'], ink: '#26323c', lw: .85, text: '#26323c', sub: '#5a6670', accent: '#d6402f', accent2: '#2f6fd6', good: '#2e9a4a', bad: '#d6402f', warn: '#e0a020', card: '#fffdf6', cardInk: '#26323c', glow: '255,224,102', hi: '214,64,47', font: '"Caveat", "Patrick Hand", cursive', fontB: '600', floor: '#efe8d6', wall: '#fbf8f0', wall2: '#f2ecdd' },
};
export let LK: HLook = 'toon';
export let PL: HPal = PALS.toon;
/** tebal garis dasar (px) — diatur per bingkai dari ukuran layar */
export let LW = 4;
export function setHLook(l: HLook, W?: number, H?: number) { LK = l; PL = PALS[l]; if (W && H) LW = Math.max(1.5, Math.min(W, H) * .0055 * PL.lw); }
export function setLW(px: number) { LW = px; }

/** sorot merah/hijau tembus (xray). 0 = biasa */
export let XR = 0;
export function setXR(a: number) { XR = a; }

export type Build = (g: Ctx) => void;
export interface PaintOpt { lw?: number; hi?: boolean; a?: number; noStroke?: boolean; noFill?: boolean; ink?: string; glowCol?: string }

const RGB = (hex: string): [number, number, number] => { const h = hex.replace('#', ''); if (h.length < 6) return [128, 128, 128]; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
export function shade(hex: string, k: number) { if (!hex.startsWith('#')) return hex; const [r, g, b] = RGB(hex); const f = (v: number) => Math.round(clamp(k >= 0 ? v + (255 - v) * k : v * (1 + k), 0, 255)); return `rgb(${f(r)},${f(g)},${f(b)})`; }
export function alpha(hex: string, a: number) { if (!hex.startsWith('#')) return hex; const [r, g, b] = RGB(hex); return `rgba(${r},${g},${b},${a})`; }
export function mix(a: string, b: string, k: number) { const A = RGB(a), B = RGB(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`; }

/** isi + garis sesuai tampilan aktif. build() HARUS memulai path sendiri (beginPath) */
export function paint(g: Ctx, build: Build, col: string, o: PaintOpt = {}) {
  const lw = LW * (o.lw ?? 1); g.save(); if (o.a != null) g.globalAlpha *= o.a; g.lineJoin = 'round'; g.lineCap = 'round';
  if (LK === 'holo') {
    const c = o.hi ? `rgb(${PL.hi})` : o.glowCol ?? '#7fe0ff';
    if (!o.noFill) { build(g); g.fillStyle = o.hi ? `rgba(${PL.hi},.32)` : 'rgba(80,200,255,.09)'; g.fill(); }
    if (!o.noStroke) { build(g); g.strokeStyle = o.hi ? `rgba(${PL.hi},.25)` : 'rgba(80,200,255,.22)'; g.lineWidth = lw * 3.2; g.stroke(); g.strokeStyle = c; g.lineWidth = lw * .9; g.stroke(); }
  } else if (LK === 'sketch') {
    if (!o.noFill) { g.save(); g.translate(lw * .8, lw * .5); build(g); g.fillStyle = col; g.globalAlpha *= .55; g.fill(); g.restore(); }
    if (!o.noStroke) { build(g); g.strokeStyle = o.ink ?? PL.ink; g.lineWidth = lw * .8; g.stroke(); g.save(); g.translate(lw * .35, -lw * .3); build(g); g.globalAlpha *= .45; g.lineWidth = lw * .5; g.stroke(); g.restore(); }
  } else {
    build(g); if (!o.noFill) { g.fillStyle = col; g.fill(); }
    if (!o.noStroke) { g.strokeStyle = o.ink ?? PL.ink; g.lineWidth = lw; g.stroke(); }
  }
  if (o.hi && LK !== 'holo') { build(g); g.strokeStyle = `rgba(${PL.hi},.45)`; g.lineWidth = lw * 2.6; g.globalCompositeOperation = 'source-over'; g.stroke(); build(g); g.strokeStyle = o.ink ?? PL.ink; g.lineWidth = lw; g.stroke(); }
  g.restore();
}
/** garis saja (tanpa isi) dengan warna & tebal; tetap ikut tampilan */
export function stroke(g: Ctx, build: Build, col: string, w: number, a = 1) {
  g.save(); g.globalAlpha *= a; g.lineCap = 'round'; g.lineJoin = 'round';
  if (LK === 'holo') { build(g); g.strokeStyle = 'rgba(80,200,255,.22)'; g.lineWidth = w * 2.4; g.stroke(); build(g); g.strokeStyle = '#9fe9ff'; g.lineWidth = Math.max(1, w * .5); g.stroke(); }
  else { build(g); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  g.restore();
}
/** anggota badan: garis tebal berwarna + garis tepi */
export function limb(g: Ctx, pts: number[], col: string, w: number, o: PaintOpt = {}) {
  const path = (q: Ctx) => { q.beginPath(); q.moveTo(pts[0], pts[1]); if (pts.length === 6) q.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) q.lineTo(pts[i], pts[i + 1]); };
  g.save(); if (o.a != null) g.globalAlpha *= o.a; g.lineCap = 'round'; g.lineJoin = 'round';
  if (LK === 'holo') { path(g); g.strokeStyle = 'rgba(80,200,255,.16)'; g.lineWidth = w + LW * 2.2; g.stroke(); path(g); g.strokeStyle = 'rgba(80,200,255,.07)'; g.lineWidth = w; g.stroke(); }
  else if (LK === 'sketch') { g.save(); g.translate(LW * .7, LW * .4); path(g); g.strokeStyle = col; g.globalAlpha *= .55; g.lineWidth = w; g.stroke(); g.restore(); path(g); g.strokeStyle = PL.ink; g.lineWidth = LW * .7; g.globalAlpha *= .8; g.stroke(); }
  else { path(g); g.strokeStyle = o.ink ?? PL.ink; g.lineWidth = w + LW * 2 * (o.lw ?? 1); g.stroke(); path(g); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  g.restore();
}

// ---------- bentuk dasar (pembuat path) ----------
export const E = (x: number, y: number, rx: number, ry: number, rot = 0): Build => q => { q.beginPath(); q.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); };
export const R = (x: number, y: number, w: number, h: number, r = 0): Build => q => { q.beginPath(); if (r > 0) rrPath(q, x, y, w, h, r); else q.rect(x, y, w, h); };
export const Pp = (pts: number[], close = true): Build => q => { q.beginPath(); q.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) q.lineTo(pts[i], pts[i + 1]); if (close) q.closePath(); };
export const Arc = (x: number, y: number, r: number, a0: number, a1: number, close = false): Build => q => { q.beginPath(); q.arc(x, y, r, a0, a1); if (close) q.closePath(); };
export function rrPath(q: Ctx, x: number, y: number, w: number, h: number, r: number) { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); q.closePath(); }
/** path halus melalui titik (Catmull-Rom tertutup) */
export const Blob = (pts: number[], close = true): Build => q => {
  const n = pts.length / 2; q.beginPath(); const P = (i: number) => { i = close ? ((i % n) + n) % n : clamp(i, 0, n - 1); return [pts[i * 2], pts[i * 2 + 1]]; };
  const [x0, y0] = P(0); q.moveTo(x0, y0);
  for (let i = 0; i < (close ? n : n - 1); i++) { const [ax, ay] = P(i - 1), [bx, by] = P(i), [cx, cy] = P(i + 1), [dx, dy] = P(i + 2); q.bezierCurveTo(bx + (cx - ax) / 6, by + (cy - ay) / 6, cx - (dx - bx) / 6, cy - (dy - by) / 6, cx, cy); }
  if (close) q.closePath();
};
export function heartPath(q: Ctx, x: number, y: number, s: number) { q.beginPath(); q.moveTo(x, y + s * .35); q.bezierCurveTo(x - s * 1.1, y - s * .35, x - s * .5, y - s * 1.05, x, y - s * .45); q.bezierCurveTo(x + s * .5, y - s * 1.05, x + s * 1.1, y - s * .35, x, y + s * .35); q.closePath(); }

/** lingkaran sederhana tanpa garis (titik, partikel) */
export function dot(g: Ctx, x: number, y: number, r: number, col: string, a = 1) { if (r <= 0) return; g.save(); g.globalAlpha *= a; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.restore(); }

// ---------- teks ----------
export function font(px: number, w?: string) { return `${w ?? PL.fontB} ${Math.round(px)}px ${PL.font}`; }
export function text(g: Ctx, s: string, x: number, y: number, px: number, col: string, align: CanvasTextAlign = 'center', w?: string, maxW?: number) {
  g.save(); g.font = font(px, w); g.textAlign = align; g.textBaseline = 'middle'; if (maxW) { const m = g.measureText(s).width; if (m > maxW) { g.font = font(px * maxW / m, w); } }
  if (LK === 'holo') { g.shadowColor = `rgba(${PL.glow},.9)`; g.shadowBlur = px * .4; }
  g.fillStyle = col; g.fillText(s, x, y); g.restore();
}
export function textW(g: Ctx, s: string, px: number, w?: string) { g.save(); g.font = font(px, w); const m = g.measureText(s).width; g.restore(); return m; }
/** bungkus kata ke beberapa baris */
export function wrap(g: Ctx, s: string, px: number, maxW: number, w?: string): string[] {
  g.save(); g.font = font(px, w); const out: string[] = []; let line = ''; for (const wd of s.split(/\s+/)) { const tst = line ? line + ' ' + wd : wd; if (g.measureText(tst).width > maxW && line) { out.push(line); line = wd; } else line = tst; } if (line) out.push(line); g.restore(); return out;
}

/** latar dasar per tampilan (gradien + tekstur khas) */
export function backdrop(g: Ctx, W: number, H: number, t: number, look: HLook = LK) {
  const p = PALS[look];
  if (look === 'holo') { const gr = g.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, Math.max(W, H) * .75); gr.addColorStop(0, p.bg[0]); gr.addColorStop(1, p.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(60,180,255,.07)'; g.lineWidth = 1; const s = Math.min(W, H) / 18; g.beginPath(); for (let x = (t * 6) % s; x < W; x += s) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y < H; y += s) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); return; }
  if (look === 'micro') { const gr = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * .7); gr.addColorStop(0, p.bg[0]); gr.addColorStop(1, p.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H); return; }
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, p.bg[0]); gr.addColorStop(1, p.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (look === 'sketch') { g.strokeStyle = 'rgba(80,140,200,.16)'; g.lineWidth = 1; const s = Math.min(W, H) / 30; g.beginPath(); for (let y = s * 3; y < H; y += s) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); g.strokeStyle = 'rgba(220,80,80,.3)'; g.beginPath(); g.moveTo(W * .1, 0); g.lineTo(W * .1, H); g.stroke(); }
  if (look === 'toon') { const r = rnd(7); for (let i = 0; i < 22; i++) dot(g, r() * W, (r() * H + t * 8 * (r() + .3)) % H, Math.min(W, H) * (.004 + r() * .014), '#ffffff', .25 + r() * .3); }
  if (look === 'clinic') { g.fillStyle = 'rgba(15,148,136,.05)'; const s = Math.min(W, H) / 14; for (let y = 0; y < H; y += s) for (let x = ((y / s) % 2) * s / 2; x < W; x += s) { g.beginPath(); g.arc(x, y, s * .06, 0, 7); g.fill(); } }
}
/** olahan akhir per tampilan */
export function post(g: Ctx, W: number, H: number, t: number, look: HLook = LK) {
  if (look === 'holo') { g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1); const by = ((t * .3) % 1) * H; const gr = g.createLinearGradient(0, by - H * .05, 0, by); gr.addColorStop(0, 'rgba(80,200,255,0)'); gr.addColorStop(1, 'rgba(80,200,255,.08)'); g.fillStyle = gr; g.fillRect(0, by - H * .05, W, H * .05); vignette(g, W, H, .7, '0,4,12'); return; }
  if (look === 'micro') { vignette(g, W, H, .75, '20,0,4', W / 2, H / 2, .2, .72); return; }
  if (look === 'sketch') { grain(g, W, H, 0, .06); return; }
  vignette(g, W, H, look === 'toon' ? .12 : .1, '60,20,30');
}
