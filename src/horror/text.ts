/**
 * Cerita Horor — tipografi seram: judul utama (darah menetes, kabut, kedip, glitch), kartu bab ("AWAL MULA")
 * dengan 5 efek (blood/burn/glitch/smoke/type), dan kata penekanan yang menghantam layar saat diucapkan.
 */
import { Ctx, AnyCanvas, mkCanvas, ctxOf, hash, clamp, ease, easeOut, noise1, fog, glow, rnd } from './kit';

export const H_FONTS = ['Creepster', 'Nosifer', 'Butcherman', 'Eater', 'Metal Mania'] as const;
export const TYPE_FONT = '"Special Elite", "Courier New", monospace';
export const CHAPTER_FX = ['blood', 'burn', 'glitch', 'smoke', 'type'] as const;
export type ChapterFx = typeof CHAPTER_FX[number];
const fam = (f: string) => `"${f}", Impact, "Arial Black", sans-serif`;

let LAY: AnyCanvas | null = null; let LW = 0, LH = 0;
function layer(W: number, H: number) { if (!LAY || LW !== W || LH !== H) { LAY = mkCanvas(W, H); LW = W; LH = H; } const q = ctxOf(LAY); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); return q; }

/** pecah teks jadi baris & cari ukuran huruf yang muat */
function fit(g: Ctx, text: string, font: string, maxW: number, maxH: number, maxSize: number, maxLines = 3) {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean); let size = maxSize; let lines: string[] = [];
  for (; size > 24; size *= .92) {
    g.font = `${Math.round(size)}px ${fam(font)}`; lines = []; let cur = '';
    for (const w of words) { const s = cur ? cur + ' ' + w : w; if (g.measureText(s).width > maxW && cur) { lines.push(cur); cur = w; } else cur = s; } if (cur) lines.push(cur);
    if (lines.length <= maxLines && lines.every(l => g.measureText(l).width <= maxW) && lines.length * size * 1.08 <= maxH) break;
  }
  return { size: Math.round(size), lines };
}
/** tetes darah dari bawah huruf */
function drips(g: Ctx, x0: number, x1: number, y: number, size: number, t: number, seed: number, col: string) {
  const n = Math.max(3, Math.round((x1 - x0) / (size * .45))); g.fillStyle = col;
  for (let i = 0; i < n; i++) { const r = hash(i * 7.1 + seed); if (r < .35) continue; const x = x0 + (i + hash(i + seed)) / n * (x1 - x0); const w = size * (.04 + hash(i * 3 + seed) * .06);
    const L = size * (.15 + hash(i * 5 + seed) * 1.1) * ease(t * (.35 + hash(i * 2) * .3) - hash(i * 9) * .4); if (L <= 1) continue;
    g.beginPath(); g.moveTo(x - w, y - size * .1); g.quadraticCurveTo(x - w * .7, y + L * .5, x - w * .6, y + L); g.arc(x, y + L, w * .85, Math.PI, 0, true); g.quadraticCurveTo(x + w * .7, y + L * .5, x + w, y - size * .1); g.fill(); }
}
function scratches(q: Ctx, W: number, H: number, seed: number, n = 60) { const r = rnd(seed); q.save(); q.globalCompositeOperation = 'destination-out'; q.strokeStyle = 'rgba(0,0,0,.85)'; for (let i = 0; i < n; i++) { q.lineWidth = .8 + r() * 2.2; const x = r() * W, y = r() * H; q.beginPath(); q.moveTo(x, y); q.lineTo(x + (r() - .3) * 90, y + (r() - .5) * 26); q.stroke(); } q.restore(); }
function glitchBlit(g: Ctx, src: AnyCanvas, W: number, H: number, t: number, amt: number) {
  if (amt <= 0) { g.drawImage(src as any, 0, 0); return; }
  const f = Math.floor(t * 30); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.drawImage(src as any, -amt * 14, 0); g.drawImage(src as any, amt * 14, 2); g.restore();
  for (let i = 0; i < 9; i++) { const y = hash(f * 3 + i) * H, h = 8 + hash(f + i * 7) * 70, dx = (hash(f * 5 + i) - .5) * 80 * amt; g.drawImage(src as any, 0, y, W, h, dx, y, W, h); }
  g.drawImage(src as any, 0, 0);
}
const glitchAt = (t: number, seed: number) => { const p = (t + seed) % 1.9; return p > 1.72 ? 1 : (hash(Math.floor(t * 12) + seed) > .97 ? .6 : 0); };

/** judul utama: muncul berkedip, darah menetes, kabut lewat, glitch sesekali, bara/debu naik */
export function drawTitle(g: Ctx, W: number, H: number, text: string, sub: string | undefined, t: number, dur: number, font: string, seed = 1) {
  const v = H > W; const out = clamp((dur - t) / .55); if (out <= 0) return;
  // gelapkan latar
  g.save(); g.globalAlpha = .55 * Math.min(1, t * 2) * out; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.restore();
  const q = layer(W, H); const cy = H * (v ? .42 : .45);
  const { size, lines } = fit(q, text, font, W * .86, H * (v ? .3 : .45), v ? W * .2 : H * .2);
  const zoom = 1.08 - .08 * easeOut(t / 2.2) + (t > dur - .6 ? (1 - out) * .15 : 0);
  q.save(); q.translate(W / 2, cy); q.scale(zoom, zoom); q.translate(-W / 2, -cy);
  q.font = `${size}px ${fam(font)}`; q.textAlign = 'center'; q.textBaseline = 'alphabetic';
  const lh = size * 1.06, y0 = cy - (lines.length - 1) * lh / 2 + size * .35;
  lines.forEach((ln, li) => {
    const y = y0 + li * lh, wid = q.measureText(ln).width, x0 = W / 2 - wid / 2;
    // huruf per huruf berkedip masuk
    let x = x0; for (let i = 0; i < ln.length; i++) { const ch = ln[i]; const cw = q.measureText(ch).width; const at = .15 + hash(i * 3.7 + li * 11 + seed) * .9; const on = t > at + .25 ? 1 : t > at ? (hash(Math.floor(t * 40) + i) > .45 ? 1 : 0) : 0;
      if (on) { const gr = q.createLinearGradient(0, y - size * .8, 0, y + size * .1); gr.addColorStop(0, '#ff3b2a'); gr.addColorStop(.45, '#b10e0a'); gr.addColorStop(1, '#4a0202'); q.fillStyle = gr; q.textAlign = 'left'; q.fillText(ch, x, y); } x += cw; }
    q.textAlign = 'center'; drips(q, x0, x0 + wid, y, size, Math.max(0, t - .9), li * 13 + seed, '#8c0805');
  });
  q.restore(); scratches(q, W, H, seed + 5, 70);
  // bayangan merah menyala di belakang
  glow(g, W / 2, cy, Math.max(W, H) * .45, '160,0,0', .32 * out * Math.min(1, t), 'source-over');
  g.save(); g.globalAlpha = out; const sh = (noise1(t * 14, seed) - .5) * 4; g.translate(sh, (noise1(t * 11, seed + 3) - .5) * 3);
  g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 0; glitchBlit(g, LAY!, W, H, t, glitchAt(t, seed) * .8); g.restore();
  // kabut di depan huruf
  g.save(); g.globalAlpha = out; fog(g, W, cy - H * .12, cy + H * .14, .55, t, seed + 9, 70, 7, '200,200,205'); g.restore();
  // anak judul
  if (sub) { const a = clamp((t - 1.5) / .6) * out; if (a > 0) { g.save(); g.globalAlpha = a; const spaced = sub.toUpperCase().split('').join(' '); let fs = Math.round(size * .24 + 14); g.font = `${fs}px ${TYPE_FONT}`; const mw = g.measureText(spaced).width; if (mw > W * .88) { fs = Math.max(12, Math.floor(fs * W * .88 / mw)); g.font = `${fs}px ${TYPE_FONT}`; } g.textAlign = 'center'; g.fillStyle = '#e8e0d0'; const sy = y0 + (lines.length - 1) * lh + size * .55 + (v ? H * .05 : H * .08); g.fillText(spaced, W / 2, sy); g.fillStyle = '#9a0c08'; g.fillRect(W / 2 - W * .18, sy + size * .12, W * .36 * clamp((t - 1.6) / .8), 3); g.restore(); } }
  embers(g, W, H, t, seed, out);
}
function embers(g: Ctx, W: number, H: number, t: number, seed: number, a = 1) { for (let i = 0; i < 30; i++) { const per = 4 + hash(i + seed) * 4, k = ((t + hash(i * 3) * per) % per) / per; const x = hash(i * 7 + seed) * W + Math.sin(t + i) * 30, y = H * (1.05 - k * 1.1); const al = Math.sin(k * Math.PI) * a; g.fillStyle = `rgba(255,${120 + (hash(i) * 80 | 0)},60,${al * .8})`; g.fillRect(x, y, 3, 3); } }

/** kartu bab di awal adegan (mis. "AWAL MULA", "KESAKSIAN"), adegan tetap terlihat redup di belakang */
export function drawChapter(g: Ctx, W: number, H: number, text: string, sub: string | undefined, fx: ChapterFx, t: number, dur: number, font: string, seed = 3) {
  const v = H > W; const inA = clamp(t / .35), out = clamp((dur - t) / .45); const a = Math.min(inA, out); if (a <= 0) return;
  g.save(); g.globalAlpha = .7 * a; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.restore();
  const q = layer(W, H); const cy = H * (v ? .44 : .46); const f = fx === 'type' ? 'Special Elite' : font;
  const { size, lines } = fit(q, text, f, W * .84, H * (v ? .22 : .36), v ? W * .16 : H * .17, 2);
  q.font = fx === 'type' ? `${size}px ${TYPE_FONT}` : `${size}px ${fam(f)}`; q.textAlign = 'center';
  const lh = size * 1.05, y0 = cy - (lines.length - 1) * lh / 2 + size * .35;
  lines.forEach((ln, li) => { const y = y0 + li * lh; const wid = q.measureText(ln).width;
    if (fx === 'type') { const n = Math.floor(clamp((t - .1) / Math.max(.4, dur * .45)) * ln.length + (li ? -ln.length * .3 : 0)); const s = ln.slice(0, Math.max(0, n)); q.fillStyle = '#e9dfc8'; q.textAlign = 'left'; q.fillText(s, W / 2 - wid / 2, y); if (n < ln.length && Math.floor(t * 4) % 2) q.fillRect(W / 2 - wid / 2 + q.measureText(s).width + 4, y - size * .7, size * .08, size * .8); q.textAlign = 'center'; return; }
    if (fx === 'burn') { const gr = q.createLinearGradient(0, y - size, 0, y); gr.addColorStop(0, '#ffe08a'); gr.addColorStop(.5, '#ff7a1a'); gr.addColorStop(1, '#7a1500'); q.fillStyle = gr; q.fillText(ln, W / 2, y); q.save(); q.globalCompositeOperation = 'destination-in'; const rv = clamp(t / .9); const g2 = q.createLinearGradient(0, y + size * .2, 0, y - size); g2.addColorStop(0, '#000'); g2.addColorStop(rv, 'rgba(0,0,0,1)'); g2.addColorStop(Math.min(1, rv + .08), 'rgba(0,0,0,0)'); q.fillStyle = g2; q.fillRect(0, y - size * 1.1, W, size * 1.4); q.restore(); return; }
    if (fx === 'smoke') { q.fillStyle = `rgba(230,230,235,${clamp(t / 1.1)})`; q.fillText(ln, W / 2, y); return; }
    const gr = q.createLinearGradient(0, y - size * .8, 0, y); gr.addColorStop(0, fx === 'glitch' ? '#f2f2f2' : '#e63323'); gr.addColorStop(1, fx === 'glitch' ? '#9a9a9a' : '#5a0303'); q.fillStyle = gr; q.fillText(ln, W / 2, y);
    if (fx === 'blood') drips(q, W / 2 - wid / 2, W / 2 + wid / 2, y, size, t, seed + li * 5, '#7a0604');
  });
  if (fx !== 'type') scratches(q, W, H, seed, 50);
  // garis hiasan
  const lw = W * .5 * easeOut(t / .6); q.fillStyle = fx === 'burn' ? '#ff7a1a' : fx === 'glitch' ? '#ddd' : '#9a0c08'; q.fillRect(W / 2 - lw / 2, y0 - size * 1.05, lw, 3); q.fillRect(W / 2 - lw / 2, y0 + (lines.length - 1) * lh + size * .45, lw, 3);
  if (sub) { q.font = `${Math.round(size * .26 + 12)}px ${TYPE_FONT}`; q.fillStyle = `rgba(232,224,208,${clamp((t - .5) / .5)})`; q.fillText(sub.toUpperCase(), W / 2, y0 - size * 1.25); }
  g.save(); g.globalAlpha = a; const sh = fx === 'glitch' ? glitchAt(t * 1.6, seed) : 0;
  if (fx === 'burn') glow(g, W / 2, cy, W * .5, '255,110,30', .25, 'lighter');
  if (fx === 'blood') { const r = rnd(seed); g.fillStyle = 'rgba(120,6,4,.85)'; const k = easeOut(t / .25); for (let i = 0; i < 24; i++) { const ang = r() * 7, d = (.2 + r() * .9) * W * .32 * k; g.beginPath(); g.arc(W / 2 + Math.cos(ang) * d, cy + Math.sin(ang) * d * .55, (2 + r() * 10) * (1 - r() * .5), 0, 7); g.fill(); } }
  g.translate((noise1(t * 16, seed) - .5) * (fx === 'glitch' ? 10 : 3), 0); glitchBlit(g, LAY!, W, H, t, sh + (fx === 'glitch' && t < .3 ? 1 : 0)); g.restore();
  if (fx === 'smoke' || fx === 'blood') { g.save(); g.globalAlpha = a * (fx === 'smoke' ? clamp(1.3 - t / 1.4) * .9 + .25 : .35); fog(g, W, cy - H * .1, cy + H * .1, 1, t, seed + 2, 90, 8, '210,210,215'); g.restore(); }
  if (fx === 'burn') embers(g, W, H, t * 1.5, seed, a);
}

/** kata penekanan: menghantam layar, bergetar, lalu larut */
export function drawWord(g: Ctx, W: number, H: number, word: string, t: number, dur: number, font: string, kind: ChapterFx, seed = 5) {
  if (t < 0 || t > dur) return; const v = H > W; const inA = easeOut(t / .16), out = clamp((dur - t) / .35); const a = Math.min(1, inA) * out; if (a <= 0) return;
  const q = layer(W, H); const cy = H * (v ? .3 : .3); const { size, lines } = fit(q, word, font, W * .8, H * (v ? .16 : .26), v ? W * .2 : H * .22, 2);
  const sc = 1.6 - .6 * inA + (1 - out) * .25; q.save(); q.translate(W / 2, cy); q.scale(sc, sc); q.translate(-W / 2, -cy);
  q.font = `${size}px ${fam(font)}`; q.textAlign = 'center'; const lh = size * 1.02, y0 = cy - (lines.length - 1) * lh / 2 + size * .35;
  lines.forEach((ln, li) => { const y = y0 + li * lh; const wid = q.measureText(ln).width; q.lineWidth = size * .08; q.strokeStyle = '#000'; q.strokeText(ln, W / 2, y); const gr = q.createLinearGradient(0, y - size * .8, 0, y); gr.addColorStop(0, kind === 'glitch' ? '#ffffff' : kind === 'burn' ? '#ffcf6a' : '#ff3a26'); gr.addColorStop(1, kind === 'glitch' ? '#b0b0b0' : kind === 'burn' ? '#c2400a' : '#6a0303'); q.fillStyle = gr; q.fillText(ln, W / 2, y); if (kind === 'blood') drips(q, W / 2 - wid / 2, W / 2 + wid / 2, y, size, t * 1.6, seed + li, '#7a0604'); });
  q.restore(); scratches(q, W, H, seed, 30);
  g.save(); g.globalAlpha = a; g.translate((noise1(t * 20, seed) - .5) * 8 * out, (noise1(t * 17, seed + 1) - .5) * 6 * out); glitchBlit(g, LAY!, W, H, t, kind === 'glitch' || t < .12 ? .7 : 0); g.restore();
}

/** penutup: kalimat penutup + judul kecil, kabut tebal & layar menghitam */
export function drawOutro(g: Ctx, W: number, H: number, text: string, title: string | undefined, t: number, dur: number, font: string, seed = 8) {
  const v = H > W; const a = clamp(t / .6); g.save(); g.globalAlpha = .82 * a; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.restore();
  fog(g, W, H * .35, H * .7, .6 * a, t, seed, 40, 8, '170,170,175');
  const q = layer(W, H); const cy = H * .45; const { size, lines } = fit(q, text, font, W * .84, H * (v ? .2 : .3), v ? W * .13 : H * .13, 3);
  q.font = `${size}px ${fam(font)}`; q.textAlign = 'center'; const lh = size * 1.08, y0 = cy - (lines.length - 1) * lh / 2 + size * .35;
  lines.forEach((ln, li) => { const y = y0 + li * lh; q.fillStyle = '#d8d2c6'; q.fillText(ln, W / 2, y); const wid = q.measureText(ln).width; drips(q, W / 2 - wid / 2, W / 2 + wid / 2, y, size, t * .7, seed + li, '#7a0604'); });
  if (title) { q.font = `${Math.round(size * .32 + 10)}px ${TYPE_FONT}`; q.fillStyle = 'rgba(200,40,30,.95)'; q.fillText(title.toUpperCase(), W / 2, y0 + (lines.length - 1) * lh + size * 1.0); }
  scratches(q, W, H, seed, 40); g.save(); g.globalAlpha = clamp((t - .3) / .8) * clamp((dur - t) / .3 + .2); glitchBlit(g, LAY!, W, H, t, glitchAt(t, seed) * .6); g.restore();
  embers(g, W, H, t, seed, a * .6);
}
