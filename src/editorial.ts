/**
 * Gaya "Editorial" (diadaptasi dari skill Motion Graphics by Nalarka):
 * explainer motion graphic modern-minimalis-premium. Latar terang/hitam, tipografi hitam tebal,
 * SATU warna aksen untuk seluruh video, komposisi asimetris, angka besar yang dihitung naik + grafik kecil,
 * ikon cut-out bertepi putih, reveal dengan mask, transisi bervariasi (wipe, lingkaran, whip, skala, bilah).
 * Kerangka adegan langsung tampil; kata judul menyala saat diucapkan (amplop suara VO, wordsync);
 * butir daftar/banding/langkah/garis waktu muncul saat bagiannya diucapkan.
 * Ada kartu judul pembuka (sebelum suara mulai) dan kartu penutup berisi ajakan.
 */
import { Ctx, clamp, lerp, easeIO, easeOut, easeBack, seg } from './core';
import { subOnsets, phraseOnset, normWord as norm } from './wordsync';

export const E_LAYOUTS = ['headline', 'number', 'split', 'list', 'quote', 'compare', 'question', 'timeline', 'steps', 'cause', 'myth'] as const;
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
  /** butir: list ≤3, compare/cause/myth tepat 2, steps ≤3, timeline ≤4 ("1945 Merdeka") */ items?: string[];
  /** ikon dari pustaka benda */ icon?: string;
  accent?: EAccent; bg?: EBg; transition?: ETrans;
}
export interface EScene { start: number; end: number; text?: string; editorial?: EditorialSpec; }
export interface EPlanInfo { title?: string; outro?: string; duration: number; introEnd?: number; outroStart?: number; }
export type IconDrawer = (ctx: Ctx, name: string, t: number) => void;

const ACC: Record<EAccent, string> = { yellow: '#FFD60A', orange: '#FF7A1A', lime: '#B6F03C', cyan: '#36D3F0', pink: '#FF5C8A' };
const BG: Record<Exclude<EBg, 'accent'>, string> = { white: '#FAFAF6', gray: '#E9E9E4', black: '#121212' };
const RED = '#E5383B';
const HEAD = '400 {s}px "Archivo Black", "Anton", Impact, sans-serif';
const BODY = '600 {s}px "Inter Tight", "Poppins", "Segoe UI", sans-serif';
const BODYB = '800 {s}px "Inter Tight", "Poppins", "Segoe UI", sans-serif';
const fnt = (f: string, s: number) => f.replace('{s}', String(Math.round(s)));
const letters = (w: string) => w.replace(/[^\p{L}\p{N}]/gu, '').length;

interface Pal { bg: string; ink: string; soft: string; acc: string; onAcc: string; card: string; }
/** aksen satu untuk seluruh video (dari adegan pertama); latar boleh berganti per adegan */
function palette(spec: EditorialSpec, accent: EAccent): Pal {
  const a = ACC[accent]; const bg = spec.bg ?? 'white';
  if (bg === 'black') return { bg: BG.black, ink: '#FFFFFF', soft: '#A0A0A0', acc: a, onAcc: '#121212', card: '#232323' };
  if (bg === 'accent') return { bg: a, ink: '#121212', soft: 'rgba(18,18,18,.62)', acc: '#121212', onAcc: a, card: '#FFFFFF' };
  return { bg: BG[bg], ink: '#121212', soft: '#6B6B6B', acc: a, onAcc: '#121212', card: '#FFFFFF' };
}

interface LWord { w: string; x: number; width: number; t: number; say: number; emph: boolean; }
interface Line { words: LWord[]; y: number; size: number; }
function wrap(ctx: Ctx, words: string[], times: number[], says: number[], emph: Set<string>, font: string, size: number, maxW: number, x0: number, y0: number, lh = 1.04): Line[] {
  ctx.font = fnt(font, size); const sp = ctx.measureText(' ').width * 1.1; const lines: Line[] = []; let cur: LWord[] = []; let cw = 0;
  words.forEach((w, i) => { const width = ctx.measureText(w).width; if (cur.length && cw + sp + width > maxW) { lines.push({ words: cur, y: 0, size }); cur = []; cw = 0; }
    cur.push({ w, x: 0, width, t: times[i], say: says[i] ?? times[i], emph: emph.has(norm(w)) }); cw += (cur.length > 1 ? sp : 0) + width; });
  if (cur.length) lines.push({ words: cur, y: 0, size });
  lines.forEach((l, n) => { let x = x0; for (const w of l.words) { w.x = x; x += w.width + sp; } l.y = y0 + n * size * lh; });
  return lines;
}
function fitSize(ctx: Ctx, words: string[], font: string, maxW: number, maxLines: number, hi: number, lo: number): number {
  for (let s = hi; s > lo; s -= 6) { const L = wrap(ctx, words, words.map(() => 0), [], new Set(), font, s, maxW, 0, 0); if (L.length <= maxLines && L.every(l => l.words.every(w => w.width <= maxW))) return s; }
  return lo;
}
/** kata muncul cepat dari balik garis (mask reveal), redup sampai diucapkan lalu menyala; blok aksen menyapu saat kata kunci diucapkan */
function drawLines(ctx: Ctx, lines: Line[], t: number, P: Pal, karaoke = true) {
  for (const l of lines) for (const w of l.words) {
    const k = seg(t, w.t, w.t + .38); if (k <= 0) continue; const s = l.size;
    const lit = karaoke ? easeOut(seg(t, w.say - .05, w.say + .18)) : 1;
    if (w.emph) { const b = easeIO(seg(t, Math.max(w.t + .1, w.say - .05), Math.max(w.t + .1, w.say - .05) + .36)); ctx.fillStyle = P.acc; ctx.fillRect(w.x - s * .08, l.y - s * .82, (w.width + s * .16) * b, s * 1.0); }
    ctx.save(); ctx.beginPath(); ctx.rect(w.x - s * .2, l.y - s * 1.05, w.width + s * .4, s * 1.4); ctx.clip();
    const dy = (1 - easeOut(k)) * s * 1.05;
    ctx.font = fnt(HEAD, s); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = P.ink; ctx.globalAlpha *= lerp(.38, 1, lit);
    ctx.fillText(w.w, w.x, l.y + dy);
    if (w.emph && P.acc !== 'transparent') { const sa = Math.max(w.t + .1, w.say - .05); const b = easeIO(seg(t, sa, sa + .36)); if (b > 0) { ctx.beginPath(); ctx.rect(w.x - s * .08, l.y - s * .82, (w.width + s * .16) * b, s * 1.0); ctx.clip(); ctx.fillStyle = P.onAcc; ctx.fillText(w.w, w.x, l.y + dy); } }
    ctx.restore();
  }
}
function textBlock(ctx: Ctx, text: string, font: string, size: number, x: number, y: number, maxW: number, col: string, alpha: number, align: CanvasTextAlign = 'left'): number {
  if (alpha <= 0 || !text) return y; ctx.save(); ctx.globalAlpha *= alpha; ctx.font = fnt(font, size); ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  const ws = text.split(/\s+/); let line = '', yy = y;
  for (const w of ws) { const tl = line ? line + ' ' + w : w; if (ctx.measureText(tl).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += size * 1.22; } else line = tl; }
  if (line) ctx.fillText(line, x, yy); ctx.restore(); return yy;
}
function card(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, stroke: string | null, r: number, lw = 4) {
  ctx.beginPath(); (ctx as any).roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function tag(ctx: Ctx, text: string, x: number, y: number, u: number, bg: string, fg: string) {
  ctx.font = fnt(BODYB, 26 * u); const w = ctx.measureText(text).width + 28 * u; card(ctx, x, y - 22 * u, w, 44 * u, bg, null, 10 * u); ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(text, x + 14 * u, y + 1); return w;
}
function arrow(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, k: number, col: string, lw: number) {
  if (k <= 0) return; const x = lerp(x0, x1, k), y = lerp(y0, y1, k); const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x - Math.cos(a) * lw * 1.5, y - Math.sin(a) * lw * 1.5); ctx.stroke();
  ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-lw * 3.2, -lw * 2.2); ctx.lineTo(-lw * 3.2, lw * 2.2); ctx.closePath(); ctx.fill(); ctx.restore();
}
function checkMark(ctx: Ctx, x: number, y: number, r: number, k: number, col: string, lw: number) { if (k <= 0) return; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  const p: [number, number][] = [[x - r * .5, y], [x - r * .12, y + r * .4], [x + r * .55, y - r * .42]]; const L1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), L2 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]); const d = k * (L1 + L2);
  ctx.moveTo(...p[0]); if (d <= L1) ctx.lineTo(lerp(p[0][0], p[1][0], d / L1), lerp(p[0][1], p[1][1], d / L1)); else { ctx.lineTo(...p[1]); ctx.lineTo(lerp(p[1][0], p[2][0], (d - L1) / L2), lerp(p[1][1], p[2][1], (d - L1) / L2)); } ctx.stroke(); ctx.restore(); }
function crossMark(ctx: Ctx, x: number, y: number, r: number, k: number, col: string, lw: number) { if (k <= 0) return; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; const a = Math.min(1, k * 2), b = clamp(k * 2 - 1);
  ctx.beginPath(); ctx.moveTo(x - r * .45, y - r * .45); ctx.lineTo(x - r * .45 + r * .9 * a, y - r * .45 + r * .9 * a); if (b > 0) { ctx.moveTo(x + r * .45, y - r * .45); ctx.lineTo(x + r * .45 - r * .9 * b, y - r * .45 + r * .9 * b); } ctx.stroke(); ctx.restore(); }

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

/** hiasan tipis yang sama di semua adegan: nomor, garis progres adegan, titik aksen, grid titik bergerak */
function chrome(ctx: Ctx, W: number, H: number, u: number, P: Pal, j: number, n: number, t: number, t0: number, t1: number) {
  const k = easeOut(seg(t, t0, t0 + .5));
  ctx.save(); ctx.fillStyle = P.ink; ctx.font = fnt(BODYB, 26 * u); ctx.textBaseline = 'middle'; ctx.globalAlpha = .9 * k;
  const lab = String(j + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'); ctx.fillText(lab, W * .07, H * .055);
  const x0 = W * .07 + 150 * u, x1 = W * .93 - 60 * u; ctx.strokeStyle = P.ink; ctx.globalAlpha = .25 * k; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(x0, H * .055); ctx.lineTo(x1, H * .055); ctx.stroke();
  ctx.globalAlpha = .9 * k; ctx.strokeStyle = P.acc === '#121212' ? P.ink : P.acc; ctx.lineWidth = 6 * u; ctx.beginPath(); ctx.moveTo(x0, H * .055); ctx.lineTo(x0 + (x1 - x0) * clamp((t - t0) / Math.max(.5, t1 - t0)), H * .055); ctx.stroke();
  ctx.fillStyle = P.acc === '#121212' ? P.ink : P.acc; ctx.beginPath(); ctx.arc(W * .93 - 24 * u, H * .055, 12 * u * k, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = .16; ctx.fillStyle = P.ink; const ox = (t * 14 * u) % (40 * u);
  for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { ctx.beginPath(); ctx.arc(W * (j % 2 ? .08 : .74) + a * 40 * u + ox, H * .9 + b * 40 * u * (W < H ? 1 : .7) - (W < H ? 60 : 40) * u, 4 * u, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function parseNum(s: string): { pre: string; val: number; dec: number; thou: boolean; post: string } | null {
  const m = s.match(/^(.*?)(\d+(?:[.,]\d+)*)(.*)$/); if (!m) return null; let raw = m[2]; let thou = false, dec = 0;
  if (/^\d{1,3}([.]\d{3})+$/.test(raw)) { thou = true; raw = raw.replace(/\./g, ''); } else if (/[.,]/.test(raw)) { const p = raw.split(/[.,]/); dec = p[p.length - 1].length; raw = raw.replace(',', '.'); }
  return { pre: m[1], val: parseFloat(raw), dec, thou, post: m[3] };
}
const fmtNum = (v: number, n: NonNullable<ReturnType<typeof parseNum>>) => n.pre + (n.thou ? Math.round(v).toLocaleString('id-ID') : v.toFixed(n.dec).replace('.', ',')) + n.post;
/** grafik kecil untuk angka: persen → batang meter; "x"/"kali" → dua batang; lainnya → tiga batang naik */
function numberViz(ctx: Ctx, num: ReturnType<typeof parseNum>, x: number, y: number, w: number, h: number, k: number, P: Pal, u: number) {
  if (!num || k <= 0) return; const ink = P.ink, acc = P.acc === '#121212' ? '#121212' : P.acc; const post = num.post.toLowerCase();
  ctx.save(); ctx.font = fnt(BODYB, 26 * u); ctx.textBaseline = 'alphabetic';
  if (/%|persen/.test(post) && num.val <= 100) {
    const bh = Math.min(70 * u, h * .4); card(ctx, x, y, w, bh, 'transparent', ink, bh / 2, 4 * u);
    ctx.save(); ctx.beginPath(); (ctx as any).roundRect(x, y, w, bh, bh / 2); ctx.clip(); ctx.fillStyle = acc; ctx.fillRect(x, y, w * num.val / 100 * k, bh); ctx.restore();
    ctx.fillStyle = ink; ctx.globalAlpha = .7; ctx.fillText('0', x, y + bh + 36 * u); ctx.textAlign = 'right'; ctx.fillText('100', x + w, y + bh + 36 * u);
  } else if (/^\s*(x|kali)/.test(post) && num.val > 1 && num.val <= 1000) {
    const bw = Math.min(110 * u, w * .3), gap = bw * .8, base = y + h; const big = h * .95, small = Math.max(14 * u, big / Math.min(num.val, 40));
    ctx.fillStyle = ink; ctx.globalAlpha = .3; ctx.fillRect(x, base - small * k, bw, small * k); ctx.globalAlpha = 1; ctx.fillStyle = acc; ctx.fillRect(x + bw + gap, base - big * k, bw, big * k);
    ctx.strokeStyle = ink; ctx.lineWidth = 3 * u; ctx.strokeRect(x + bw + gap, base - big * k, bw, big * k);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.fillText('1×', x + bw / 2, base + 36 * u); ctx.fillText(fmtNum(num.val, { ...num, pre: '', post: '' }) + '×', x + bw * 1.5 + gap, base + 36 * u);
  } else {
    const n = 4, bw = w / (n * 1.6), base = y + h;
    for (let i = 0; i < n; i++) { const kk = easeOut(clamp(k * 1.6 - i * .2)); const hh = h * (.25 + .75 * (i + 1) / n) * kk; ctx.fillStyle = i === n - 1 ? acc : ink; ctx.globalAlpha = i === n - 1 ? 1 : .22 + i * .1; ctx.fillRect(x + i * bw * 1.6, base - hh, bw, hh); }
    ctx.globalAlpha = 1; ctx.strokeStyle = ink; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(x - 10 * u, base); ctx.lineTo(x + w, base); ctx.stroke();
  }
  ctx.restore();
}

/** waktu butir muncul: saat bagiannya diucapkan (dibatasi agar tetap terbaca) */
function itemTimes(items: string[], sc: EScene, first: number): number[] {
  const len = sc.end - sc.start; let last = first - .3;
  return items.map((it, i) => { const fb = first + i * Math.max(.45, (len - 1.4) / Math.max(1, items.length));
    let at = phraseOnset(it, sc.text ?? '', sc.start, sc.end, fb); if (at < last + .3) at = last + .3; at = clamp(at, first, sc.end - .5); last = at; return at; });
}

/** gambar satu adegan pada waktu tt */
function drawScene(ctx: Ctx, sc: EScene, j: number, n: number, tt: number, W: number, H: number, accent: EAccent, drawIcon?: IconDrawer) {
  const spec = sc.editorial ?? {}; const P = palette(spec, accent); const v = W < H; const u = Math.min(W, H) / 1080;
  const lay = spec.layout ?? 'headline'; const t0 = sc.start - (j > 0 ? TR * .9 : 0);
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
  // kamera: dorong pelan + geser halus terus-menerus (tidak pernah diam)
  const z = 1 + .04 * easeIO(seg(tt, t0, sc.end + .4)); const dx = Math.sin((tt - t0) * .45 + j) * 10 * u, dyc = Math.cos((tt - t0) * .35 + j) * 6 * u;
  ctx.save(); ctx.translate(W / 2 + dx, H / 2 + dyc); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  // bentuk geometris besar sebagian keluar layar, bergerak lebih cepat dari isi (parallax)
  ctx.save(); const gk = easeOut(seg(tt, t0, t0 + .6)); ctx.fillStyle = spec.bg === 'accent' ? 'rgba(255,255,255,.35)' : P.acc; ctx.globalAlpha = spec.bg === 'black' ? .22 : .28;
  const gx = (j % 2 ? W * .02 : W * .98) + dx * 2.5 + Math.sin(tt * .4) * 18 * u, gy = (j % 3 === 0 ? H * .2 : H * .82) + dyc * 2; ctx.beginPath();
  if (j % 3 === 1) { ctx.translate(gx, gy); ctx.rotate(.3 + tt * .05); ctx.fillRect(-260 * u * gk, -260 * u * gk, 520 * u * gk, 520 * u * gk); } else { ctx.arc(gx, gy, 330 * u * gk * (1 + .03 * Math.sin(tt * 1.2)), 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  chrome(ctx, W, H, u, P, j, n, tt, t0, sc.end);
  const headWords = (spec.head || sc.text || '').split(/\s+/).filter(Boolean).slice(0, 9);
  // kata judul tampil cepat di awal adegan (bertahap 70 ms), lalu menyala saat diucapkan
  const appear = headWords.map((_, i) => t0 + .06 + i * .07);
  const says = subOnsets(headWords, sc.text ?? spec.head ?? '', t0, sc.end).map((x, i) => Math.max(x, appear[i] + .05));
  const emph = new Set((spec.emph ?? '').split(/\s+/).map(norm).filter(Boolean));
  if (!emph.size && headWords.length) emph.add(norm(headWords.slice().sort((a, b) => letters(b) - letters(a))[0]));
  const doneT = (appear[appear.length - 1] ?? t0) + .35; const subA = easeOut(seg(tt, doneT, doneT + .45));
  const iconK = (at: number) => easeBack(seg(tt, at, at + .5)); const fl = Math.sin(tt * 1.8 + j) * 12 * u;
  const L = W * .08; const items = (spec.items ?? []).filter(Boolean);

  if (lay === 'number') {
    const num = parseNum(spec.number ?? ''); const nt = Math.max(t0 + .05, phraseOnset(spec.number ?? '', sc.text ?? '', t0, sc.end, t0 + .1) - .15);
    const k = easeOut(seg(tt, nt, nt + 1.0)); const txt = num ? fmtNum(num.val * k, num) : (spec.number ?? '');
    ctx.font = fnt(HEAD, 100); const w100 = ctx.measureText(num ? fmtNum(num.val, num) : txt).width || 100; const size = clamp(100 * (W * (v ? .84 : .5)) / w100, 120 * u, (v ? 360 : 320) * u);
    const y = v ? H * .36 : H * .46; const bk = easeIO(seg(tt, t0, t0 + .4));
    ctx.fillStyle = P.acc; ctx.fillRect(L - 20 * u, y - size * .86, (Math.min(W * .86, w100 * size / 100) + 40 * u) * bk, size * 1.02);
    ctx.save(); ctx.beginPath(); ctx.rect(0, y - size * 1.1, W, size * 1.3); ctx.clip(); ctx.font = fnt(HEAD, size); ctx.fillStyle = P.onAcc; ctx.textBaseline = 'alphabetic';
    ctx.fillText(txt, L, y + (1 - easeOut(seg(tt, t0 + .05, t0 + .4))) * size); ctx.restore();
    const mw = W * (v ? .84 : .46); const hs = fitSize(ctx, headWords, HEAD, mw, 2, 92 * u, 44 * u);
    const lines = wrap(ctx, headWords, appear.map(x => x + .25), says, emph, HEAD, hs, mw, L, y + size * .2 + hs * 1.2); drawLines(ctx, lines, tt, { ...P, acc: 'transparent', onAcc: P.ink });
    const sy = textBlock(ctx, spec.sub ?? '', BODY, 36 * u, L, lines[lines.length - 1].y + hs * .95, mw, P.soft, subA);
    const vizK = easeOut(seg(tt, nt + .2, nt + 1.1)); const hasViz = !!num && (/%|persen|x|kali/i.test(num.post) || num.val > 0);
    if (hasViz) { if (v) numberViz(ctx, num, L, Math.max(sy + 60 * u, H * .7), W * .62, H * .14, vizK, P, u); else numberViz(ctx, num, W * .6, H * .3, W * .32, H * .4, vizK, P, u); }
    cutout(ctx, drawIcon, spec.icon, tt, v ? W * .8 : W * .86, v ? H * .8 + fl : H * .8 + fl, (v ? 230 : 200) * u, iconK(t0 + .5), -.08);
  } else if (lay === 'split') {
    const cx = v ? W * .5 : W * .3, cy = v ? H * .33 : H * .52, R = (v ? 330 : 300) * u; const ck = easeOut(seg(tt, t0, t0 + .5));
    ctx.fillStyle = P.acc; ctx.beginPath(); ctx.arc(cx, cy, R * ck, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 4 * u; ctx.beginPath(); const sp0 = -Math.PI / 2 + (tt - t0) * .25; ctx.arc(cx, cy, R * 1.12, sp0, sp0 + Math.PI * 2 * easeIO(seg(tt, t0 + .1, t0 + 1))); ctx.stroke();
    cutout(ctx, drawIcon, spec.icon, tt, cx, cy + fl, R * 1.35, iconK(t0 + .12), Math.sin(tt) * .04);
    const mw = v ? W * .84 : W * .42, x0 = v ? L : W * .52; const hs = fitSize(ctx, headWords, HEAD, mw, v ? 3 : 4, (v ? 120 : 104) * u, 50 * u);
    const lines = wrap(ctx, headWords, appear, says, emph, HEAD, hs, mw, x0, v ? H * .64 : H * .38); drawLines(ctx, lines, tt, P);
    textBlock(ctx, spec.sub ?? '', BODY, 38 * u, x0, lines[lines.length - 1].y + hs * .9, mw, P.soft, subA);
  } else if (lay === 'list' || lay === 'steps') {
    const mw = W * .84; const hs = fitSize(ctx, headWords, HEAD, mw, 2, (v ? 100 : 84) * u, 46 * u); const lines = wrap(ctx, headWords, appear, says, emph, HEAD, hs, mw, L, H * (v ? .19 : .22)); drawLines(ctx, lines, tt, P);
    const its = items.slice(0, 3); const times = itemTimes(its, sc, t0 + .45); const y0 = lines[lines.length - 1].y + hs * .9;
    if (lay === 'list') {
      const step = (v ? 210 : 140) * u;
      its.forEach((it, i) => { const k = easeOut(seg(tt, times[i], times[i] + .4)); if (k <= 0) return; const y = y0 + i * step;
        ctx.strokeStyle = P.ink; ctx.globalAlpha = .25; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + mw * k, y); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.fillStyle = P.acc; const by = y + 28 * u; ctx.fillRect(L, by, 96 * u * k, 76 * u); ctx.font = fnt(HEAD, 44 * u); ctx.fillStyle = P.onAcc; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1).padStart(2, '0'), L + 16 * u, by + 40 * u);
        ctx.save(); ctx.beginPath(); ctx.rect(L + 120 * u, y + 6 * u, mw, step); ctx.clip(); textBlock(ctx, it, BODYB, (v ? 50 : 44) * u, L + 124 * u + (1 - k) * 50 * u, y + 82 * u, mw - 140 * u, P.ink, k); ctx.restore(); });
      cutout(ctx, drawIcon, spec.icon, tt, W * .82, v ? H * .86 + fl : H * .8 + fl, (v ? 220 : 200) * u, iconK(t0 + .3), .12);
    } else { // langkah 1 → 2 → 3 dengan panah
      const m = its.length || 1; const gap = (v ? 90 : 80) * u;
      const bw = v ? mw : (mw - gap * (m - 1)) / m, bh = v ? Math.min(220 * u, (H * .9 - y0 - gap * (m - 1)) / m) : H * .34;
      its.forEach((it, i) => { const k = easeOut(seg(tt, times[i], times[i] + .4)); if (k <= 0) return;
        const x = v ? L : L + i * (bw + gap), y = v ? y0 + 10 * u + i * (bh + gap) : y0 + 40 * u;
        ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 50 * u); card(ctx, x, y, bw, bh, i === m - 1 ? P.acc : P.card, P.ink, 24 * u);
        ctx.font = fnt(HEAD, 64 * u); ctx.fillStyle = i === m - 1 ? P.onAcc : P.ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillText(String(i + 1), x + 28 * u, y + 80 * u);
        textBlock(ctx, it, BODYB, (v ? 46 : 42) * u, x + (v ? 110 : 28) * u, y + (v ? 76 : 150) * u, bw - (v ? 140 : 56) * u, i === m - 1 ? P.onAcc : P.ink, 1); ctx.restore();
        if (i < m - 1) { const ak = easeOut(seg(tt, times[i] + .25, times[i] + .55)); if (v) arrow(ctx, W / 2, y + bh + 12 * u, W / 2, y + bh + gap - 12 * u, ak, P.ink, 7 * u); else arrow(ctx, x + bw + 12 * u, y + bh / 2, x + bw + gap - 12 * u, y + bh / 2, ak, P.ink, 7 * u); } });
    }
  } else if (lay === 'timeline') {
    const mw = W * .84; const hs = fitSize(ctx, headWords, HEAD, mw, 2, (v ? 100 : 84) * u, 46 * u); const lines = wrap(ctx, headWords, appear, says, emph, HEAD, hs, mw, L, H * (v ? .19 : .22)); drawLines(ctx, lines, tt, P);
    const its = items.slice(0, 4); const m = Math.max(1, its.length); const times = itemTimes(its.map(x => x.split(/\s+/)[0]), sc, t0 + .45);
    const top = lines[lines.length - 1].y + hs * (v ? 1.1 : 1.4); const lk = easeIO(seg(tt, t0 + .2, (times[m - 1] ?? t0 + 1) + .3));
    ctx.strokeStyle = P.ink; ctx.lineWidth = 6 * u; ctx.lineCap = 'round'; ctx.beginPath();
    if (v) { const x = L + 40 * u, y1 = H * .9; ctx.moveTo(x, top); ctx.lineTo(x, lerp(top, y1, lk)); } else { const y = top + H * .18; ctx.moveTo(L, y); ctx.lineTo(lerp(L, L + mw, lk), y); }
    ctx.stroke();
    its.forEach((it, i) => { const k = easeBack(seg(tt, times[i], times[i] + .4)); if (k <= 0) return; const [yr, ...rest] = it.split(/\s+/);
      const px = v ? L + 40 * u : L + mw * (i + .5) / m, py = v ? top + (H * .9 - top) * (i + .5) / m : top + H * .18;
      ctx.fillStyle = i === m - 1 ? P.acc : P.bg; ctx.strokeStyle = P.ink; ctx.lineWidth = 6 * u; ctx.beginPath(); ctx.arc(px, py, 26 * u * k, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const a = easeOut(seg(tt, times[i] + .1, times[i] + .45)); ctx.save(); ctx.globalAlpha *= a; ctx.textBaseline = 'alphabetic';
      if (v) { ctx.font = fnt(HEAD, 64 * u); ctx.fillStyle = P.ink; ctx.textAlign = 'left'; ctx.fillText(yr, px + 60 * u, py + 8 * u); textBlock(ctx, rest.join(' '), BODYB, 38 * u, px + 60 * u, py + 58 * u, W * .7, P.soft, 1); }
      else { ctx.font = fnt(HEAD, 56 * u); ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.fillText(yr, px, py - 56 * u); textBlock(ctx, rest.join(' '), BODYB, 34 * u, px, py + 76 * u, mw / m - 30 * u, P.soft, 1, 'center'); }
      ctx.restore(); });
  } else if (lay === 'compare' || lay === 'cause' || lay === 'myth') {
    const mw = W * .84; const hs = fitSize(ctx, headWords, HEAD, mw, 2, (v ? 92 : 78) * u, 44 * u); const lines = wrap(ctx, headWords, appear, says, emph, HEAD, hs, mw, L, H * (v ? .17 : .2)); drawLines(ctx, lines, tt, P);
    const [a, b] = [items[0] ?? '', items[1] ?? '']; const times = itemTimes([a, b], sc, t0 + .45); const top = lines[lines.length - 1].y + hs * .8; const bh = v ? H * .56 : H * .5;
    const gap = (lay === 'compare' ? (v ? 40 : 90) : 110) * u; const pw = v ? mw : (mw - gap) / 2, ph = v ? (bh - gap) / 2 : bh;
    const tags = lay === 'cause' ? ['SEBAB', 'AKIBAT'] : lay === 'myth' ? ['MITOS', 'FAKTA'] : ['A', 'B'];
    [a, b].forEach((txt, i) => { const k = easeOut(seg(tt, times[i], times[i] + .45)); if (k <= 0) return;
      const x = v ? L : L + i * (pw + gap), y = v ? top + i * (ph + gap) : top; ctx.save(); ctx.translate(0, (1 - k) * 70 * u); ctx.globalAlpha *= k;
      const fill = i ? P.acc : P.card; const fg = i ? P.onAcc : P.ink; card(ctx, x, y, pw, ph, fill, P.ink, 28 * u);
      if (lay === 'compare') { ctx.font = fnt(HEAD, 40 * u); ctx.fillStyle = fg; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillText(tags[i], x + 36 * u, y + 70 * u); }
      else tag(ctx, tags[i], x + 30 * u, y + 52 * u, u, lay === 'myth' && !i ? RED : P.ink, lay === 'myth' && !i ? '#FFFFFF' : (i ? P.acc === '#121212' ? '#FFFFFF' : P.acc : P.bg === BG.black ? '#121212' : '#FFFFFF'));
      const ty = textBlock(ctx, txt, BODYB, (v ? 54 : 48) * u, x + 36 * u, y + ph * .5, pw - (lay === 'myth' ? 190 : 72) * u, fg, 1);
      if (lay === 'myth') { const mk2 = easeOut(seg(tt, times[i] + .35, times[i] + .8)); if (i === 0) { crossMark(ctx, x + pw - 70 * u, y + ph / 2, 70 * u, mk2, RED, 12 * u);
          ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 6 * u; ctx.globalAlpha = .9; ctx.beginPath(); ctx.moveTo(x + 32 * u, y + ph * .5 - 18 * u); ctx.lineTo(x + 32 * u + (pw - 190 * u) * mk2, y + ph * .5 - 18 * u); ctx.stroke(); ctx.restore(); void ty; }
        else checkMark(ctx, x + pw - 70 * u, y + ph / 2, 70 * u, mk2, fg, 12 * u); }
      ctx.restore(); });
    if (lay === 'compare') { const vk = easeBack(seg(tt, times[1] - .2, times[1] + .2)); if (vk > 0) { const cx = v ? W * .5 : L + pw + gap / 2, cy = v ? top + ph + gap / 2 : top + ph / 2;
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(cx, cy, 62 * u * vk, 0, Math.PI * 2); ctx.fill(); ctx.font = fnt(HEAD, 44 * u * vk); ctx.fillStyle = P.bg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VS', cx, cy + 2); ctx.textAlign = 'left'; } }
    else { const ak = easeOut(seg(tt, times[0] + .3, times[1])); if (v) arrow(ctx, W / 2, top + ph + 14 * u, W / 2, top + ph + gap - 14 * u, ak, P.ink, 8 * u); else arrow(ctx, L + pw + 16 * u, top + ph / 2, L + pw + gap - 16 * u, top + ph / 2, ak, P.ink, 8 * u); }
  } else if (lay === 'question') {
    const R = (v ? 210 : 200) * u, cx = v ? W * .72 : W * .78, cy = v ? H * .25 : H * .42; const qk = easeBack(seg(tt, t0, t0 + .5));
    ctx.fillStyle = P.acc; ctx.beginPath(); ctx.arc(cx, cy + fl * .5, R * qk, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(cx, cy + fl * .5); ctx.rotate(Math.sin(tt * 1.6) * .08); ctx.font = fnt(HEAD, R * 1.5 * qk); ctx.fillStyle = P.onAcc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, R * .08); ctx.restore();
    const mw = v ? W * .84 : W * .56; const hs = fitSize(ctx, headWords, HEAD, mw, 4, (v ? 140 : 120) * u, 56 * u);
    const lines = wrap(ctx, headWords, appear, says, emph, HEAD, hs, mw, L, v ? H * .5 : H * .3); drawLines(ctx, lines, tt, P);
    textBlock(ctx, spec.sub ?? '', BODY, 40 * u, L, lines[lines.length - 1].y + hs * .9, mw, P.soft, subA);
    cutout(ctx, drawIcon, spec.icon, tt, v ? W * .74 : W * .6, v ? H * .86 + fl : H * .8 + fl, (v ? 240 : 200) * u, iconK(t0 + .4), .1);
  } else if (lay === 'quote') {
    ctx.save(); ctx.font = fnt(HEAD, (v ? 520 : 420) * u); ctx.fillStyle = P.acc; ctx.globalAlpha = easeOut(seg(tt, t0, t0 + .4)); ctx.textBaseline = 'alphabetic';
    ctx.fillText('“', L - 20 * u, (v ? H * .38 : H * .42) + (1 - easeBack(seg(tt, t0, t0 + .4))) * 80 * u); ctx.restore();
    const mw = v ? W * .84 : W * .62; const hs = fitSize(ctx, headWords, HEAD, mw, v ? 4 : 3, (v ? 116 : 100) * u, 50 * u);
    const lines = wrap(ctx, headWords, appear, says, emph, HEAD, hs, mw, L, v ? H * .45 : H * .56); drawLines(ctx, lines, tt, P);
    const ly = lines[lines.length - 1].y + hs * .7; const lk = easeIO(seg(tt, doneT - .2, doneT + .4)); ctx.fillStyle = P.ink; ctx.fillRect(L, ly, 120 * u * lk, 8 * u);
    textBlock(ctx, spec.sub ?? '', BODYB, 36 * u, L, ly + 70 * u, mw, P.soft, subA);
    if (!v) cutout(ctx, drawIcon, spec.icon, tt, W * .83, H * .55 + fl, 300 * u, iconK(t0 + .4), -.1);
    else cutout(ctx, drawIcon, spec.icon, tt, W * .76, H * .84 + fl, 260 * u, iconK(t0 + .4), -.1);
  } else { // headline: asimetris rata kiri, ikon besar menimpa sudut
    const mw = v ? W * .84 : W * .56; const hs = fitSize(ctx, headWords, HEAD, mw, 4, (v ? 150 : 128) * u, 56 * u);
    const lines = wrap(ctx, headWords, appear, says, emph, HEAD, hs, mw, L, v ? H * .26 : H * .3); drawLines(ctx, lines, tt, P);
    const ly = lines[lines.length - 1].y + hs * .55; ctx.fillStyle = P.ink; ctx.fillRect(L, ly, 90 * u * easeIO(seg(tt, doneT - .2, doneT + .3)), 8 * u);
    textBlock(ctx, spec.sub ?? '', BODY, 40 * u, L, ly + 70 * u, mw, P.soft, subA);
    cutout(ctx, drawIcon, spec.icon, tt, v ? W * .66 : W * .79, v ? H * .74 + fl : H * .58 + fl, (v ? 440 : 400) * u, iconK(t0 + .2), -.07 + Math.sin(tt * .9) * .03);
  }
  ctx.restore();
}

/** kartu judul pembuka & kartu penutup (dengan ajakan Simpan · Bagikan) */
function drawCard(ctx: Ctx, kind: 'intro' | 'outro', text: string, t: number, t0: number, W: number, H: number, accent: string) {
  const u = Math.min(W, H) / 1080; const v = W < H;
  ctx.fillStyle = kind === 'intro' ? '#121212' : accent; ctx.fillRect(0, 0, W, H);
  const z = 1 + .03 * easeIO(seg(t, t0, t0 + 3)); ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  const ink = kind === 'intro' ? '#FFFFFF' : '#121212';
  ctx.save(); ctx.globalAlpha = .9; ctx.fillStyle = kind === 'intro' ? accent : '#121212'; const bk = easeIO(seg(t, t0, t0 + .5)); ctx.fillRect(0, H * (v ? .64 : .7), W * bk, 14 * u); ctx.restore();
  const words = text.split(/\s+/).filter(Boolean).slice(0, 8); const mw = W * .84;
  const hs = fitSize(ctx, words, HEAD, mw, 3, (v ? 150 : 130) * u, 56 * u);
  const ts = words.map((_, i) => t0 + .02 + i * .06);
  const lines = wrap(ctx, words, ts, ts, new Set(kind === 'intro' && words.length ? [norm(words[words.length - 1])] : []), HEAD, hs, mw, W * .08, v ? H * .62 : H * .68);
  const tot = lines.length * hs * 1.04; const shift = -tot + hs * .2; lines.forEach(l => l.y += shift);
  drawLines(ctx, lines, t, { bg: '', ink, soft: '', acc: kind === 'intro' ? accent : '#FFFFFF', onAcc: '#121212', card: '' }, false);
  if (kind === 'outro') { // ajakan: dua pil "SIMPAN" & "BAGIKAN" dengan ikon garis sederhana
    const y = H * (v ? .64 : .7) + 90 * u; let x = W * .08;
    ['SIMPAN', 'BAGIKAN'].forEach((lab, i) => { const k = easeBack(seg(t, t0 + .5 + i * .18, t0 + .9 + i * .18)); if (k <= 0) return;
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.font = fnt(BODYB, 34 * u); const w = ctx.measureText(lab).width + 110 * u;
      card(ctx, 0, -40 * u, w, 80 * u, '#121212', null, 40 * u); ctx.strokeStyle = accent; ctx.fillStyle = accent; ctx.lineWidth = 5 * u; ctx.lineJoin = 'round';
      if (i === 0) { ctx.beginPath(); ctx.moveTo(30 * u, -20 * u); ctx.lineTo(62 * u, -20 * u); ctx.lineTo(62 * u, 22 * u); ctx.lineTo(46 * u, 10 * u); ctx.lineTo(30 * u, 22 * u); ctx.closePath(); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(32 * u, 0); ctx.lineTo(62 * u, -18 * u); ctx.moveTo(32 * u, 0); ctx.lineTo(62 * u, 18 * u); ctx.stroke(); for (const [px, py] of [[32, 0], [62, -18], [62, 18]]) { ctx.beginPath(); ctx.arc(px * u, py * u, 8 * u, 0, Math.PI * 2); ctx.fill(); } }
      ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(lab, 84 * u, 2 * u); ctx.restore(); x += w + 34 * u; });
  }
  ctx.restore();
}

// ---------- transisi ----------
const TR = .45;
function transition(ctx: Ctx, kind: ETrans, p: number, W: number, H: number, drawCur: () => void, drawNext: () => void, accent: string, ox = W / 2, oy = H / 2) {
  const e = easeIO(p);
  if (kind === 'circle') { drawCur(); ctx.save(); ctx.beginPath(); ctx.arc(ox, oy, Math.hypot(W, H) * e, 0, Math.PI * 2); ctx.clip(); drawNext(); ctx.restore(); return; }
  if (kind === 'wipe') { if (p < .5) { drawCur(); ctx.fillStyle = accent; ctx.fillRect(0, 0, W * easeIO(p * 2), H); } else { drawNext(); ctx.fillStyle = accent; const k = easeIO((p - .5) * 2); ctx.fillRect(W * k, 0, W * (1 - k), H); } return; }
  if (kind === 'bars') { drawCur(); const n = 5; for (let i = 0; i < n; i++) { const k = easeIO(clamp(p * 1.6 - i * .12, 0, 1)); ctx.save(); ctx.beginPath(); ctx.rect(W * i / n, 0, W / n + 1, H * k); ctx.clip(); drawNext(); ctx.restore(); } return; }
  if (kind === 'scale') { drawNext(); ctx.save(); ctx.globalAlpha = 1 - e; ctx.translate(W / 2, H / 2); ctx.scale(1 + e * .6, 1 + e * .6); ctx.translate(-W / 2, -H / 2); drawCur(); ctx.restore(); return; }
  if (kind === 'whip') { const subs = 4; for (let s = 0; s < subs; s++) { const q = easeIO(clamp(p + (s - subs / 2) * .035, 0, 1)); ctx.save(); ctx.globalAlpha = s === 0 ? 1 : 1 / (s + 1);
      ctx.save(); ctx.translate(-W * q, 0); drawCur(); ctx.restore(); ctx.save(); ctx.translate(W * (1 - q), 0); drawNext(); ctx.restore(); ctx.restore(); } return; }
  if (p < .5) drawCur(); else drawNext();
}

/** kartu judul/penutup memendekkan adegan pertama/terakhir (salinan dangkal tiap panggilan: isi adegan bisa dilengkapi belakangan) */
function adjust(scenes: EScene[], info: EPlanInfo): EScene[] {
  const out = scenes.slice(); const n = out.length;
  if (info.introEnd != null && info.introEnd > out[0].start && info.introEnd < out[0].end - 1) out[0] = { ...out[0], start: info.introEnd };
  if (info.outroStart != null && info.outroStart < out[n - 1].end && info.outroStart > out[n - 1].start + 1) out[n - 1] = { ...out[n - 1], end: info.outroStart };
  return out;
}
const accentOf = (scenes: EScene[]): EAccent => scenes[0]?.editorial?.accent ?? 'yellow';
/** Gambar satu frame gaya Editorial. */
export function renderEditorial(ctx: Ctx, scenes: EScene[], t: number, W: number, H: number, info: EPlanInfo, drawIcon?: IconDrawer) {
  if (!scenes.length) { ctx.fillStyle = BG.white; ctx.fillRect(0, 0, W, H); return; }
  scenes = adjust(scenes, info); const n = scenes.length; const accent = accentOf(scenes); const A = ACC[accent];
  const introEnd = info.title ? scenes[0].start : -1, outroStart = info.outro ? scenes[n - 1].end : Infinity;
  const at = (j: number, tt: number) => () => drawScene(ctx, scenes[j], j, n, tt, W, H, accent, drawIcon);
  if (info.title && t < introEnd + TR) {
    const intro = () => drawCard(ctx, 'intro', info.title!, t, 0, W, H, A);
    const p = seg(t, introEnd, introEnd + TR); if (p > 0) return transition(ctx, 'circle', p, W, H, intro, at(0, t), A);
    return intro();
  }
  if (t >= outroStart) {
    const outF = () => info.outro ? drawCard(ctx, 'outro', info.outro, t, outroStart, W, H, A) : drawScene(ctx, scenes[n - 1], n - 1, n, t, W, H, accent, drawIcon);
    const p = seg(t, outroStart, outroStart + TR); if (p < 1 && info.outro) return transition(ctx, 'wipe', p, W, H, at(n - 1, t), outF, '#121212');
    return outF();
  }
  let i = scenes.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = n - 1;
  const cur = scenes[i], next = scenes[i + 1]; const kind = cur.editorial?.transition ?? E_TRANS[i % 5];
  if (next && kind !== 'cut') { const p = seg(t, cur.end - TR, cur.end); if (p > 0) return transition(ctx, kind, p, W, H, at(i, t), at(i + 1, t), A); }
  drawScene(ctx, cur, i, n, t, W, H, accent, drawIcon);
}

/** waktu kejadian untuk SFX: transisi, ikon, butir, angka */
export function editorialCues(scenes: EScene[], info: EPlanInfo): { t: number; kind: 'whoosh' | 'pop' | 'tick' }[] {
  const out: { t: number; kind: 'whoosh' | 'pop' | 'tick' }[] = []; if (!scenes.length) return out;
  scenes = adjust(scenes, info);
  if (info.title) out.push({ t: scenes[0].start - TR, kind: 'whoosh' });
  scenes.forEach((s, i) => { const e = s.editorial ?? {};
    if (e.icon) out.push({ t: s.start + .25, kind: 'pop' });
    if (e.layout === 'number' && e.number) { const nt = Math.max(s.start + .05, phraseOnset(e.number, s.text ?? '', s.start, s.end, s.start + .1) - .15); for (let k = 0; k < 5; k++) out.push({ t: nt + k * .18, kind: 'tick' }); }
    if (['list', 'steps', 'timeline', 'compare', 'cause', 'myth'].includes(e.layout ?? '') && e.items?.length) {
      const its = e.layout === 'timeline' ? e.items.map(x => x.split(/\s+/)[0]) : e.items; itemTimes(its.slice(0, e.layout === 'timeline' ? 4 : 3), s, s.start + .45).forEach(x => out.push({ t: x, kind: 'pop' })); }
    if (i < scenes.length - 1 && e.transition !== 'cut') out.push({ t: s.end - TR, kind: 'whoosh' }); });
  if (info.outro) { out.push({ t: scenes[scenes.length - 1].end, kind: 'whoosh' }); out.push({ t: scenes[scenes.length - 1].end + .55, kind: 'pop' }); }
  return out;
}

export function cleanEditorial(k: any): EditorialSpec | undefined {
  if (!k || typeof k !== 'object') return undefined; const str = (x: any, n: number) => typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : undefined;
  return { layout: (E_LAYOUTS as readonly string[]).includes(k.layout) ? k.layout : undefined, head: str(k.head, 60), emph: str(k.emph, 30), sub: str(k.sub, 90), number: str(k.number, 14),
    items: Array.isArray(k.items) ? k.items.map((x: any) => str(x, 48)).filter(Boolean).slice(0, 4) : undefined, icon: str(k.icon, 30),
    accent: (E_ACCENTS as readonly string[]).includes(k.accent) ? k.accent : undefined, bg: (E_BGS as readonly string[]).includes(k.bg) ? k.bg : undefined, transition: (E_TRANS as readonly string[]).includes(k.transition) ? k.transition : undefined };
}
