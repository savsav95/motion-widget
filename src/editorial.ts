/**
 * Gaya "Editorial" (diadaptasi dari skill Motion Graphics by Nalarka):
 * explainer motion graphic modern-minimalis-premium. Latar terang/hitam, tipografi hitam tebal,
 * satu warna aksen per adegan, komposisi asimetris, angka besar, ikon cut-out bertepi putih,
 * reveal dengan mask, transisi bervariasi (wipe, lingkaran, whip, skala, bilah).
 * Ada kartu judul pembuka (sebelum suara mulai) dan kartu ringkasan penutup.
 */
import { Ctx, clamp, lerp, easeIO, easeOut, easeBack, seg } from './core';

export const E_LAYOUTS = ['headline', 'number', 'split', 'list', 'quote', 'compare'] as const;
export type ELayout = typeof E_LAYOUTS[number];
export const E_ACCENTS = ['yellow', 'orange', 'lime', 'cyan', 'pink'] as const;
export type EAccent = typeof E_ACCENTS[number];
export const E_BGS = ['white', 'gray', 'black', 'accent'] as const;
export type EBg = typeof E_BGS[number];
export const E_TRANS = ['wipe', 'circle', 'whip', 'scale', 'bars', 'cut'] as const;
export type ETrans = typeof E_TRANS[number];

export interface EditorialSpec {
  layout?: ELayout;
  /** teks utama: 2–6 kata dari kalimat */ head?: string;
  /** kata yang disorot warna aksen (harus ada di head) */ emph?: string;
  /** teks pendukung kecil */ sub?: string;
  /** angka besar (layout number), mis. "70%", "3x", "Rp2 juta" */ number?: string;
  /** butir daftar (list ≤3) atau dua sisi (compare) */ items?: string[];
  /** ikon dari pustaka benda */ icon?: string;
  accent?: EAccent; bg?: EBg; transition?: ETrans;
}
export interface EScene { start: number; end: number; text?: string; editorial?: EditorialSpec; }
export interface EPlanInfo { title?: string; outro?: string; duration: number; introEnd?: number; outroStart?: number; }
export type IconDrawer = (ctx: Ctx, name: string, t: number) => void;

const ACC: Record<EAccent, string> = { yellow: '#FFD60A', orange: '#FF7A1A', lime: '#B6F03C', cyan: '#36D3F0', pink: '#FF5C8A' };
const BG: Record<Exclude<EBg, 'accent'>, string> = { white: '#FAFAF6', gray: '#E9E9E4', black: '#121212' };
const HEAD = '400 {s}px "Archivo Black", "Anton", Impact, sans-serif';
const BODY = '600 {s}px "Inter Tight", "Poppins", "Segoe UI", sans-serif';
const BODYB = '800 {s}px "Inter Tight", "Poppins", "Segoe UI", sans-serif';
const fnt = (f: string, s: number) => f.replace('{s}', String(Math.round(s)));
const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const spoken = (w: string) => Math.max(2, w.replace(/[^\p{L}\p{N}]/gu, '').length + (/\d/.test(w) ? 6 : 0));

interface Pal { bg: string; ink: string; soft: string; acc: string; onAcc: string; }
function palette(spec: EditorialSpec, j: number): Pal {
  const accent = ACC[spec.accent ?? E_ACCENTS[j % E_ACCENTS.length]]; const bg = spec.bg ?? 'white';
  if (bg === 'black') return { bg: BG.black, ink: '#FFFFFF', soft: '#9A9A9A', acc: accent, onAcc: '#121212' };
  if (bg === 'accent') return { bg: accent, ink: '#121212', soft: 'rgba(18,18,18,.62)', acc: '#121212', onAcc: accent };
  return { bg: BG[bg], ink: '#121212', soft: '#6B6B6B', acc: accent, onAcc: '#121212' };
}

/** waktu tiap kata `head` diucapkan (dicari di dalam kalimat; perkiraan proporsional) */
function wordTimes(head: string[], sentence: string, start: number, end: number): number[] {
  const toks = sentence.split(/\s+/).filter(Boolean); const span = Math.max(.6, end - start - .3);
  const tot = toks.reduce((a, w) => a + spoken(w) + 1, 0) || 1; let acc = 0;
  const tt = toks.map(w => { const x = start + .05 + span * acc / tot; acc += spoken(w) + 1; return x; });
  let from = 0; let last = start + .1;
  return head.map((w, i) => {
    const k = toks.findIndex((x, n) => n >= from && norm(x) === norm(w));
    if (k >= 0) { from = k + 1; last = Math.max(last, tt[k] - .08); return last; }
    last = Math.min(end - .4, last + (i ? .16 : 0)); return last;
  });
}

interface Line { words: { w: string; x: number; width: number; t: number; emph: boolean }[]; y: number; size: number; }
function wrap(ctx: Ctx, words: string[], times: number[], emph: Set<string>, font: string, size: number, maxW: number, x0: number, y0: number, lh = 1.04): Line[] {
  ctx.font = fnt(font, size); const sp = ctx.measureText(' ').width * 1.1; const lines: Line[] = []; let cur: Line['words'] = []; let cw = 0;
  words.forEach((w, i) => { const width = ctx.measureText(w).width; if (cur.length && cw + sp + width > maxW) { lines.push({ words: cur, y: 0, size }); cur = []; cw = 0; }
    cur.push({ w, x: 0, width, t: times[i], emph: emph.has(norm(w)) }); cw += (cur.length > 1 ? sp : 0) + width; });
  if (cur.length) lines.push({ words: cur, y: 0, size });
  lines.forEach((l, n) => { let x = x0; for (const w of l.words) { w.x = x; x += w.width + sp; } l.y = y0 + n * size * lh; });
  return lines;
}
/** ukuran font terbesar yang muat dalam lebar & jumlah baris */
function fitSize(ctx: Ctx, words: string[], font: string, maxW: number, maxLines: number, hi: number, lo: number): number {
  for (let s = hi; s > lo; s -= 6) { const L = wrap(ctx, words, words.map(() => 0), new Set(), font, s, maxW, 0, 0); if (L.length <= maxLines && L.every(l => l.words.every(w => w.width <= maxW))) return s; }
  return lo;
}

/** kata muncul dari balik garis (mask reveal) + blok aksen menyapu di belakang kata yang disorot */
function drawLines(ctx: Ctx, lines: Line[], t: number, P: Pal) {
  for (const l of lines) for (const w of l.words) {
    const k = seg(t, w.t, w.t + .42); if (k <= 0) continue; const s = l.size;
    if (w.emph) { const b = easeIO(seg(t, w.t + .12, w.t + .5)); ctx.fillStyle = P.acc; ctx.fillRect(w.x - s * .08, l.y - s * .82, (w.width + s * .16) * b, s * 1.0); }
    ctx.save(); ctx.beginPath(); ctx.rect(w.x - s * .2, l.y - s * 1.05, w.width + s * .4, s * 1.4); ctx.clip();
    const dy = (1 - easeOut(k)) * s * 1.05; const ov = Math.sin(Math.min(1, k) * Math.PI) * s * -.03;
    ctx.font = fnt(HEAD, s); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = w.emph ? P.onAcc : P.ink; ctx.fillText(w.w, w.x, l.y + dy + ov); ctx.restore();
  }
}
function textBlock(ctx: Ctx, text: string, font: string, size: number, x: number, y: number, maxW: number, col: string, alpha: number, align: CanvasTextAlign = 'left') {
  if (alpha <= 0 || !text) return; ctx.save(); ctx.globalAlpha *= alpha; ctx.font = fnt(font, size); ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  const ws = text.split(/\s+/); let line = '', yy = y;
  for (const w of ws) { const tl = line ? line + ' ' + w : w; if (ctx.measureText(tl).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += size * 1.25; } else line = tl; }
  if (line) ctx.fillText(line, x, yy); ctx.restore();
}

// ---------- ikon cut-out (siluet putih + bayangan lembut) ----------
let offA: any = null, offB: any = null;
function mk(n: number) { return typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(n, n) : Object.assign(document.createElement('canvas'), { width: n, height: n }); }
function cutout(ctx: Ctx, drawIcon: IconDrawer | undefined, name: string | undefined, t: number, x: number, y: number, size: number, k: number, rot = 0) {
  if (!drawIcon || !name || k <= 0 || size < 30) return; const N = 560;
  offA ??= mk(N); offB ??= mk(N); const a = offA.getContext('2d'), b = offB.getContext('2d');
  a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, N, N); a.translate(N / 2, N / 2); a.scale(.95, .95); drawIcon(a, name, t);
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, N, N); b.globalCompositeOperation = 'source-over';
  const o = 14; for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; b.drawImage(offA, Math.cos(an) * o, Math.sin(an) * o); }
  b.globalCompositeOperation = 'source-in'; b.fillStyle = '#FFFFFF'; b.fillRect(0, 0, N, N); b.globalCompositeOperation = 'source-over'; b.drawImage(offA, 0, 0);
  const sc = size / 420 * k; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 40; ctx.shadowOffsetX = 14; ctx.shadowOffsetY = 22; ctx.drawImage(offB, -N / 2, -N / 2); ctx.restore();
}

/** hiasan tipis yang sama di semua adegan agar terasa satu kesatuan */
function chrome(ctx: Ctx, W: number, H: number, u: number, P: Pal, j: number, n: number, t: number, t0: number) {
  const k = easeOut(seg(t, t0, t0 + .6));
  ctx.save(); ctx.fillStyle = P.ink; ctx.font = fnt(BODYB, 26 * u); ctx.textBaseline = 'middle'; ctx.globalAlpha = .9 * k;
  const lab = String(j + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'); ctx.fillText(lab, W * .07, H * .055);
  ctx.strokeStyle = P.ink; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(W * .07 + 150 * u, H * .055); ctx.lineTo(W * .07 + 150 * u + (W * .86 - 150 * u - 120 * u) * k, H * .055); ctx.stroke();
  ctx.fillStyle = P.acc === '#121212' ? P.ink : P.acc; ctx.beginPath(); ctx.arc(W * .93 - 30 * u, H * .055, 12 * u * k, 0, Math.PI * 2); ctx.fill();
  // grid titik melayang pelan
  ctx.globalAlpha = .18; ctx.fillStyle = P.ink; const ox = (t * 12) % (40 * u);
  for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { ctx.beginPath(); ctx.arc(W * (j % 2 ? .08 : .74) + a * 40 * u + ox, H * .9 + b * 40 * u * (W < H ? 1 : .7) - (W < H ? 60 : 40) * u, 4 * u, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function parseNum(s: string): { pre: string; val: number; dec: number; thou: boolean; post: string } | null {
  const m = s.match(/^(.*?)(\d+(?:[.,]\d+)*)(.*)$/); if (!m) return null; let raw = m[2]; let thou = false, dec = 0;
  if (/^\d{1,3}([.]\d{3})+$/.test(raw)) { thou = true; raw = raw.replace(/\./g, ''); } else if (/[.,]/.test(raw)) { const p = raw.split(/[.,]/); dec = p[p.length - 1].length; raw = raw.replace(',', '.'); }
  return { pre: m[1], val: parseFloat(raw), dec, thou, post: m[3] };
}
const fmtNum = (v: number, n: NonNullable<ReturnType<typeof parseNum>>) => n.pre + (n.thou ? Math.round(v).toLocaleString('id-ID') : v.toFixed(n.dec).replace('.', ',')) + n.post;

/** gambar satu adegan pada waktu tt */
function drawScene(ctx: Ctx, sc: EScene, j: number, n: number, tt: number, W: number, H: number, drawIcon?: IconDrawer) {
  const spec = sc.editorial ?? {}; const P = palette(spec, j); const v = W < H; const u = Math.min(W, H) / 1080;
  const lay = spec.layout ?? 'headline'; const t0 = sc.start; const len = sc.end - sc.start;
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
  // kamera: dorong pelan (zoom pelan terus)
  const z = 1 + .035 * easeIO(seg(tt, t0, sc.end + .4)); ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  // bentuk geometris besar sebagian keluar layar (kedalaman + parallax)
  ctx.save(); const gk = easeOut(seg(tt, t0, t0 + .7)); ctx.fillStyle = spec.bg === 'accent' ? 'rgba(255,255,255,.35)' : P.acc; ctx.globalAlpha = spec.bg === 'black' ? .22 : .28;
  const gx = (j % 2 ? W * .02 : W * .98) + Math.sin(tt * .4) * 14 * u, gy = j % 3 === 0 ? H * .2 : H * .82; ctx.beginPath();
  if (j % 3 === 1) { ctx.translate(gx, gy); ctx.rotate(.3 + tt * .03); ctx.fillRect(-260 * u * gk, -260 * u * gk, 520 * u * gk, 520 * u * gk); } else { ctx.arc(gx, gy, 330 * u * gk, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  chrome(ctx, W, H, u, P, j, n, tt, t0);
  const headWords = (spec.head || sc.text || '').split(/\s+/).filter(Boolean).slice(0, 9);
  const times = wordTimes(headWords, sc.text ?? spec.head ?? '', t0, sc.end).map((x, i) => Math.min(x, t0 + .3 + i * .15 + Math.min(len * .12, .5)));
  const emph = new Set((spec.emph ?? '').split(/\s+/).map(norm).filter(Boolean));
  if (!emph.size && headWords.length) emph.add(norm(headWords.slice().sort((a, b) => spoken(b) - spoken(a))[0]));
  const doneT = (times[times.length - 1] ?? t0) + .45; const subA = easeOut(seg(tt, doneT, doneT + .5));
  const iconK = (at: number) => easeBack(seg(tt, at, at + .5)); const fl = Math.sin(tt * 1.8 + j) * 12 * u;
  const L = W * .08;

  if (lay === 'number') {
    const num = parseNum(spec.number ?? '') ; const k = easeOut(seg(tt, t0 + .1, t0 + 1.1));
    const txt = num ? fmtNum(num.val * k, num) : (spec.number ?? '');
    ctx.font = fnt(HEAD, 100); const w100 = ctx.measureText(num ? fmtNum(num.val, num) : txt).width || 100; const size = clamp(100 * (W * .84) / w100, 120 * u, (v ? 380 : 330) * u);
    const y = v ? H * .42 : H * .52; const bk = easeIO(seg(tt, t0, t0 + .45));
    ctx.fillStyle = P.acc; ctx.fillRect(L - 20 * u, y - size * .86, (Math.min(W * .86, w100 * size / 100) + 40 * u) * bk, size * 1.02);
    ctx.save(); ctx.beginPath(); ctx.rect(0, y - size * 1.1, W, size * 1.3); ctx.clip(); ctx.font = fnt(HEAD, size); ctx.fillStyle = P.onAcc; ctx.textBaseline = 'alphabetic';
    ctx.fillText(txt, L, y + (1 - easeOut(seg(tt, t0 + .05, t0 + .45))) * size); ctx.restore();
    const hs = fitSize(ctx, headWords, HEAD, W * (v ? .84 : .55), 2, 96 * u, 44 * u);
    drawLines(ctx, wrap(ctx, headWords, times.map(x => Math.max(x, t0 + .5)), emph, HEAD, hs, W * (v ? .84 : .55), L, y + size * .2 + hs * 1.25), tt, { ...P, acc: 'transparent', onAcc: P.ink });
    textBlock(ctx, spec.sub ?? '', BODY, 38 * u, L, y + size * .2 + hs * 3.6, W * (v ? .84 : .55), P.soft, subA);
    cutout(ctx, drawIcon, spec.icon, tt, v ? W * .74 : W * .8, v ? H * .76 + fl : H * .68 + fl, (v ? 330 : 300) * u, iconK(t0 + .9), -.08);
  } else if (lay === 'split') {
    const cx = v ? W * .5 : W * .3, cy = v ? H * .33 : H * .52, R = (v ? 330 : 300) * u; const ck = easeOut(seg(tt, t0, t0 + .7));
    ctx.fillStyle = P.acc; ctx.beginPath(); ctx.arc(cx, cy, R * ck, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 4 * u; ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * easeIO(seg(tt, t0 + .2, t0 + 1.2))); ctx.stroke();
    cutout(ctx, drawIcon, spec.icon, tt, cx, cy + fl, R * 1.35, iconK(t0 + .25), Math.sin(tt) * .04);
    const mw = v ? W * .84 : W * .42, x0 = v ? L : W * .52; const hs = fitSize(ctx, headWords, HEAD, mw, v ? 3 : 4, (v ? 120 : 104) * u, 50 * u);
    const lines = wrap(ctx, headWords, times, emph, HEAD, hs, mw, x0, v ? H * .64 : H * .38); drawLines(ctx, lines, tt, P);
    textBlock(ctx, spec.sub ?? '', BODY, 38 * u, x0, lines[lines.length - 1].y + hs * .9, mw, P.soft, subA);
  } else if (lay === 'list') {
    const mw = W * .84; const hs = fitSize(ctx, headWords, HEAD, mw, 2, (v ? 104 : 88) * u, 48 * u); const lines = wrap(ctx, headWords, times.map(x => Math.min(x, t0 + .6)), emph, HEAD, hs, mw, L, H * (v ? .2 : .24)); drawLines(ctx, lines, tt, P);
    const items = (spec.items ?? []).slice(0, 3); const y0 = lines[lines.length - 1].y + hs * .9; const step = (v ? 230 : 150) * u;
    items.forEach((it, i) => { const at = t0 + .8 + i * Math.max(.5, (len - 1.6) / Math.max(1, items.length)); const k = easeOut(seg(tt, at, at + .45)); if (k <= 0) return; const y = y0 + i * step;
      ctx.strokeStyle = P.ink; ctx.globalAlpha = .25; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + mw * k, y); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = P.acc; const bx = L, by = y + 30 * u; ctx.fillRect(bx, by, 96 * u * k, 76 * u); ctx.font = fnt(HEAD, 44 * u); ctx.fillStyle = P.onAcc; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1).padStart(2, '0'), bx + 16 * u, by + 40 * u);
      ctx.save(); ctx.beginPath(); ctx.rect(L + 120 * u, y + 10 * u, mw, step); ctx.clip(); textBlock(ctx, it, BODYB, (v ? 52 : 46) * u, L + 124 * u + (1 - k) * 50 * u, y + 84 * u, mw - 140 * u, P.ink, k); ctx.restore(); });
    cutout(ctx, drawIcon, spec.icon, tt, W * .82, v ? H * .86 + fl : H * .78 + fl, (v ? 230 : 210) * u, iconK(t0 + .4), .12);
  } else if (lay === 'quote') {
    ctx.save(); ctx.font = fnt(HEAD, (v ? 520 : 420) * u); ctx.fillStyle = P.acc; ctx.globalAlpha = easeOut(seg(tt, t0, t0 + .5)); ctx.textBaseline = 'alphabetic';
    ctx.fillText('“', L - 20 * u, (v ? H * .38 : H * .42) + (1 - easeBack(seg(tt, t0, t0 + .5))) * 80 * u); ctx.restore();
    const mw = v ? W * .84 : W * .62; const hs = fitSize(ctx, headWords, HEAD, mw, v ? 4 : 3, (v ? 116 : 100) * u, 50 * u);
    const lines = wrap(ctx, headWords, times, emph, HEAD, hs, mw, L, v ? H * .45 : H * .56); drawLines(ctx, lines, tt, P);
    const ly = lines[lines.length - 1].y + hs * .7; const lk = easeIO(seg(tt, doneT - .2, doneT + .4)); ctx.fillStyle = P.ink; ctx.fillRect(L, ly, 120 * u * lk, 8 * u);
    textBlock(ctx, spec.sub ?? '', BODYB, 36 * u, L, ly + 70 * u, mw, P.soft, subA);
    if (!v) cutout(ctx, drawIcon, spec.icon, tt, W * .83, H * .55 + fl, 300 * u, iconK(t0 + .6), -.1);
    else cutout(ctx, drawIcon, spec.icon, tt, W * .76, H * .84 + fl, 260 * u, iconK(t0 + .6), -.1);
  } else if (lay === 'compare') {
    const mw = W * .84; const hs = fitSize(ctx, headWords, HEAD, mw, 2, (v ? 96 : 80) * u, 44 * u); const lines = wrap(ctx, headWords, times.map(x => Math.min(x, t0 + .6)), emph, HEAD, hs, mw, L, H * (v ? .17 : .2)); drawLines(ctx, lines, tt, P);
    const [a, b] = [(spec.items ?? [])[0] ?? '', (spec.items ?? [])[1] ?? '']; const top = lines[lines.length - 1].y + hs * .8; const bh = v ? H * .55 : H * .52;
    const pw = v ? mw : (mw - 40 * u) / 2, ph = v ? (bh - 40 * u) / 2 : bh;
    [a, b].forEach((txt, i) => { const at = t0 + .6 + i * Math.max(.6, (len - 1.4) / 2); const k = easeOut(seg(tt, at, at + .5)); if (k <= 0) return;
      const x = v ? L : L + i * (pw + 40 * u), y = v ? top + i * (ph + 40 * u) : top; ctx.save(); ctx.translate(0, (1 - k) * 80 * u); ctx.globalAlpha *= k;
      ctx.fillStyle = i ? P.acc : (spec.bg === 'black' ? '#262626' : '#FFFFFF'); ctx.strokeStyle = P.ink; ctx.lineWidth = 4 * u; ctx.beginPath(); (ctx as any).roundRect(x, y, pw, ph, 28 * u); ctx.fill(); ctx.stroke();
      ctx.font = fnt(HEAD, 40 * u); ctx.fillStyle = i ? P.onAcc : P.ink; ctx.fillText(i ? 'B' : 'A', x + 36 * u, y + 70 * u);
      textBlock(ctx, txt, BODYB, (v ? 56 : 50) * u, x + 36 * u, y + ph * .5, pw - 72 * u, i ? P.onAcc : P.ink, 1); ctx.restore(); });
    const vk = easeBack(seg(tt, t0 + .9, t0 + 1.3)); if (vk > 0) { const cx = v ? W * .5 : L + pw + 20 * u, cy = v ? top + ph + 20 * u : top + ph / 2;
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(cx, cy, 62 * u * vk, 0, Math.PI * 2); ctx.fill(); ctx.font = fnt(HEAD, 44 * u * vk); ctx.fillStyle = P.bg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VS', cx, cy + 2); ctx.textAlign = 'left'; }
  } else { // headline: asimetris rata kiri, ikon besar menimpa sudut
    const mw = v ? W * .84 : W * .56; const hs = fitSize(ctx, headWords, HEAD, mw, v ? 4 : 4, (v ? 150 : 128) * u, 56 * u);
    const lines = wrap(ctx, headWords, times, emph, HEAD, hs, mw, L, v ? H * .26 : H * .3); drawLines(ctx, lines, tt, P);
    const ly = lines[lines.length - 1].y + hs * .55; ctx.fillStyle = P.ink; ctx.fillRect(L, ly, 90 * u * easeIO(seg(tt, doneT - .2, doneT + .3)), 8 * u);
    textBlock(ctx, spec.sub ?? '', BODY, 40 * u, L, ly + 70 * u, mw, P.soft, subA);
    cutout(ctx, drawIcon, spec.icon, tt, v ? W * .66 : W * .79, v ? H * .74 + fl : H * .58 + fl, (v ? 440 : 400) * u, iconK(Math.max(t0 + .3, (times[0] ?? t0) + .2)), -.07 + Math.sin(tt * .9) * .03);
  }
  ctx.restore();
}

/** kartu judul pembuka & kartu ringkasan penutup */
function drawCard(ctx: Ctx, kind: 'intro' | 'outro', text: string, t: number, t0: number, W: number, H: number, accent: string) {
  const u = Math.min(W, H) / 1080; const v = W < H;
  ctx.fillStyle = kind === 'intro' ? '#121212' : accent; ctx.fillRect(0, 0, W, H);
  const ink = kind === 'intro' ? '#FFFFFF' : '#121212';
  ctx.save(); ctx.globalAlpha = .9; ctx.fillStyle = kind === 'intro' ? accent : '#121212'; const bk = easeIO(seg(t, t0, t0 + .5)); ctx.fillRect(0, H * (v ? .64 : .7), W * bk, 14 * u); ctx.restore();
  const words = text.split(/\s+/).filter(Boolean).slice(0, 8); const mw = W * .84;
  const hs = fitSize(ctx, words, HEAD, mw, 3, (v ? 150 : 130) * u, 56 * u);
  const lines = wrap(ctx, words, words.map((_, i) => t0 + .02 + i * .06), new Set(kind === 'intro' && words.length ? [norm(words[words.length - 1])] : []), HEAD, hs, mw, W * .08, (v ? H * .62 : H * .68) - (hs * 1.04) * (0));
  const tot = lines.length * hs * 1.04; const shift = -tot + hs * .2; lines.forEach(l => l.y += shift);
  drawLines(ctx, lines, t, { bg: '', ink, soft: '', acc: kind === 'intro' ? accent : '#FFFFFF', onAcc: '#121212' });
  if (kind === 'outro') { const k = easeOut(seg(t, t0 + .4, t0 + .9)); ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = '#121212'; ctx.beginPath(); ctx.arc(W * .08 + 22 * u, H * (v ? .64 : .7) + 70 * u, 22 * u, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
}

// ---------- transisi ----------
const TR = .45;
function transition(ctx: Ctx, kind: ETrans, p: number, W: number, H: number, drawCur: () => void, drawNext: () => void, accent: string, ox = W / 2, oy = H / 2) {
  const e = easeIO(p);
  if (kind === 'circle') { drawCur(); ctx.save(); ctx.beginPath(); ctx.arc(ox, oy, Math.hypot(W, H) * e, 0, Math.PI * 2); ctx.clip(); drawNext(); ctx.restore(); return; }
  if (kind === 'wipe') { if (p < .5) { drawCur(); ctx.fillStyle = accent; ctx.fillRect(0, 0, W * easeIO(p * 2), H); } else { drawNext(); ctx.fillStyle = accent; const k = easeIO((p - .5) * 2); ctx.fillRect(W * k, 0, W * (1 - k), H); } return; }
  if (kind === 'bars') { drawCur(); const n = 5; for (let i = 0; i < n; i++) { const k = easeIO(clamp(p * 1.6 - i * .12, 0, 1)); ctx.save(); ctx.beginPath(); ctx.rect(W * i / n, 0, W / n + 1, H * k); ctx.clip(); drawNext(); ctx.restore(); } return; }
  if (kind === 'scale') { ctx.save(); ctx.globalAlpha = 1; drawNext(); ctx.restore(); ctx.save(); ctx.globalAlpha = 1 - e; ctx.translate(W / 2, H / 2); ctx.scale(1 + e * .6, 1 + e * .6); ctx.translate(-W / 2, -H / 2); drawCur(); ctx.restore(); return; }
  if (kind === 'whip') { // geser cepat + motion blur (rata-rata beberapa sub-frame)
    const subs = 4; for (let s = 0; s < subs; s++) { const q = easeIO(clamp(p + (s - subs / 2) * .035, 0, 1)); ctx.save(); ctx.globalAlpha = s === 0 ? 1 : 1 / (s + 1);
      ctx.save(); ctx.translate(-W * q, 0); drawCur(); ctx.restore(); ctx.save(); ctx.translate(W * (1 - q), 0); drawNext(); ctx.restore(); ctx.restore(); } return; }
  if (p < .5) drawCur(); else drawNext();
}

const adjCache = new WeakMap<object, { key: string; out: EScene[] }>();
/** adegan pertama mulai setelah kartu judul, adegan terakhir berhenti sebelum kartu penutup */
function adjust(scenes: EScene[], info: EPlanInfo): EScene[] {
  const key = `${info.introEnd}|${info.outroStart}|${scenes.length}`; const c = adjCache.get(scenes); if (c && c.key === key) return c.out;
  const out = scenes.map(s => ({ ...s })); const n = out.length;
  if (info.introEnd != null && info.introEnd > out[0].start && info.introEnd < out[0].end - 1) out[0].start = info.introEnd;
  if (info.outroStart != null && info.outroStart < out[n - 1].end && info.outroStart > out[n - 1].start + 1) out[n - 1].end = info.outroStart;
  adjCache.set(scenes, { key, out }); return out;
}
/** Gambar satu frame gaya Editorial. */
export function renderEditorial(ctx: Ctx, scenes: EScene[], t: number, W: number, H: number, info: EPlanInfo, drawIcon?: IconDrawer) {
  if (!scenes.length) { ctx.fillStyle = BG.white; ctx.fillRect(0, 0, W, H); return; }
  scenes = adjust(scenes, info); const n = scenes.length;
  const firstAcc = ACC[scenes[0].editorial?.accent ?? 'yellow']; const lastAcc = ACC[scenes[n - 1].editorial?.accent ?? E_ACCENTS[(n - 1) % E_ACCENTS.length]];
  const introEnd = info.title ? scenes[0].start : -1, outroStart = info.outro ? scenes[n - 1].end : Infinity;
  const title = info.title || ''; const outro = info.outro || '';
  const at = (j: number, tt: number) => () => drawScene(ctx, scenes[j], j, n, tt, W, H, drawIcon);
  // kartu pembuka (sebelum suara mulai)
  if (title && t < introEnd + TR) { // kartu judul tampil penuh selama ±1 dtk sebelum suara, lalu lingkaran membuka adegan pertama
    const intro = () => drawCard(ctx, 'intro', title, t, 0, W, H, firstAcc);
    const p = seg(t, introEnd, introEnd + TR); if (p > 0) return transition(ctx, 'circle', p, W, H, intro, at(0, t), firstAcc);
    return intro();
  }
  if (t >= outroStart) {
    const outF = () => outro ? drawCard(ctx, 'outro', outro, t, outroStart, W, H, lastAcc) : drawScene(ctx, scenes[n - 1], n - 1, n, t, W, H, drawIcon);
    const p = seg(t, outroStart, outroStart + TR); if (p < 1 && outro) return transition(ctx, 'wipe', p, W, H, at(n - 1, t), outF, '#121212');
    return outF();
  }
  let i = scenes.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = n - 1;
  const cur = scenes[i], next = scenes[i + 1]; const kind = cur.editorial?.transition ?? E_TRANS[i % 5];
  if (next && kind !== 'cut') { const p = seg(t, cur.end - TR, cur.end); if (p > 0) return transition(ctx, kind, p, W, H, at(i, t), at(i + 1, next.start), ACC[next.editorial?.accent ?? 'yellow']); }
  drawScene(ctx, cur, i, n, t, W, H, drawIcon);
}

/** waktu transisi (untuk SFX) */
export function editorialCues(scenes: EScene[], info: EPlanInfo): { t: number; kind: 'whoosh' | 'pop' }[] {
  const out: { t: number; kind: 'whoosh' | 'pop' }[] = []; if (!scenes.length) return out;
  if (info.title) out.push({ t: scenes[0].start - TR, kind: 'whoosh' });
  scenes.forEach((s, i) => { if (s.editorial?.icon) out.push({ t: s.start + .35, kind: 'pop' }); if (i < scenes.length - 1 && s.editorial?.transition !== 'cut') out.push({ t: s.end - TR, kind: 'whoosh' }); });
  if (info.outro) out.push({ t: scenes[scenes.length - 1].end, kind: 'whoosh' });
  return out;
}

export function cleanEditorial(k: any): EditorialSpec | undefined {
  if (!k || typeof k !== 'object') return undefined; const str = (x: any, n: number) => typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : undefined;
  return { layout: (E_LAYOUTS as readonly string[]).includes(k.layout) ? k.layout : undefined, head: str(k.head, 60), emph: str(k.emph, 30), sub: str(k.sub, 90), number: str(k.number, 14),
    items: Array.isArray(k.items) ? k.items.map((x: any) => str(x, 48)).filter(Boolean).slice(0, 3) : undefined, icon: str(k.icon, 30),
    accent: (E_ACCENTS as readonly string[]).includes(k.accent) ? k.accent : undefined, bg: (E_BGS as readonly string[]).includes(k.bg) ? k.bg : undefined, transition: (E_TRANS as readonly string[]).includes(k.transition) ? k.transition : undefined };
}
