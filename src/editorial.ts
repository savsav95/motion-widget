/**
 * Gaya "Editorial" (diadaptasi dari skill Motion Graphics by Nalarka):
 * explainer motion graphic modern-minimalis-premium. Latar terang/hitam (boleh bertekstur), tipografi hitam tebal,
 * SATU warna aksen untuk seluruh video, komposisi asimetris memenuhi layar, angka besar dihitung naik + grafik
 * (batang, donat, ikon orang, garis, dua angka), ikon dua warna (Phosphor, ed-icons.ts) di judul & tiap butir,
 * caption kalimat di bawah (kata menyala saat diucapkan), label sumber, nama kanal.
 * Kerangka adegan dibangun saat transisi masuk; kata judul & butir menyala/muncul saat diucapkan (wordsync).
 * Ritme: adegan "beat" (kata demi kata), kata raksasa, tumpukan kata; transisi "grow" = blok aksen melebar jadi latar adegan berikutnya.
 */
import { Ctx, clamp, lerp, easeIO, easeOut, easeBack, seg } from './core';
import { subOnsets, phraseOnset, wordOnsets, normWord as norm } from './wordsync';
import { drawEdIcon, hasEdIcon, findEdIcon, edIconsReady } from './ed-icons';

export const E_LAYOUTS = ['headline', 'number', 'split', 'list', 'quote', 'compare', 'question', 'timeline', 'steps', 'cause', 'myth', 'beat', 'giant', 'stack'] as const;
export type ELayout = typeof E_LAYOUTS[number];
export const E_ACCENTS = ['yellow', 'orange', 'lime', 'cyan', 'pink'] as const;
export type EAccent = typeof E_ACCENTS[number];
export const E_BGS = ['white', 'gray', 'black', 'accent'] as const;
export type EBg = typeof E_BGS[number];
export const E_TRANS = ['wipe', 'circle', 'whip', 'scale', 'bars', 'grow', 'cut', 'diagonal', 'shutter'] as const;
export type ETrans = typeof E_TRANS[number];
export const E_VIZ = ['bar', 'donut', 'people', 'line', 'pair', 'times', 'rise'] as const;
export type EViz = typeof E_VIZ[number];
export const E_TEXTURES = ['none', 'paper', 'grain', 'gradient'] as const;
export type ETexture = typeof E_TEXTURES[number];

export interface EditorialSpec {
  layout?: ELayout;
  /** teks utama: 2–6 kata dari kalimat */ head?: string;
  /** kata yang disorot warna aksen (harus ada di head) */ emph?: string;
  /** teks pendukung kecil */ sub?: string;
  /** angka besar (layout number), mis. "70%", "3x", "Rp2 juta" */ number?: string;
  /** angka pembanding untuk viz "pair" (nilai awal), mis. "5 juta" */ number2?: string;
  /** jumlah total untuk viz "people" ("7 dari 10" → number 7, of 10) */ of?: number;
  /** grafik angka */ viz?: EViz; /** arah tren untuk viz line */ trend?: 'up' | 'down';
  /** sumber data yang DISEBUT di naskah, mis. "BPS 2024" */ source?: string;
  /** butir: list ≤3, compare/cause/myth tepat 2, steps ≤3, timeline ≤4 ("1945 Merdeka") */ items?: string[];
  /** ikon (nama ikon Phosphor atau nama benda pustaka) */ icon?: string;
  accent?: EAccent; bg?: EBg; transition?: ETrans; texture?: ETexture;
}
export interface EScene { start: number; end: number; text?: string; editorial?: EditorialSpec; }
export interface EPlanInfo { title?: string; outro?: string; duration: number; introEnd?: number; outroStart?: number;
  /** caption kalimat di bawah (default ya) */ caption?: boolean; /** nama kanal */ brand?: string; accent?: EAccent; texture?: ETexture; }
export type IconDrawer = (ctx: Ctx, name: string, t: number) => void;

const ACC: Record<EAccent, string> = { yellow: '#FFD60A', orange: '#FF7A1A', lime: '#B6F03C', cyan: '#36D3F0', pink: '#FF5C8A' };
const BG: Record<Exclude<EBg, 'accent'>, string> = { white: '#FAFAF6', gray: '#E9E9E4', black: '#121212' };
const RED = '#E5383B';
const HEAD = '400 {s}px "Archivo Black", "Anton", Impact, sans-serif';
const BODY = '600 {s}px "Inter Tight", "Poppins", "Segoe UI", sans-serif';
const BODYB = '800 {s}px "Inter Tight", "Poppins", "Segoe UI", sans-serif';
const fnt = (f: string, s: number) => f.replace('{s}', String(Math.round(s)));
const letters = (w: string) => w.replace(/[^\p{L}\p{N}]/gu, '').length;

interface Pal { bg: string; ink: string; soft: string; acc: string; onAcc: string; card: string; dark: boolean; }
function palette(spec: EditorialSpec, accent: EAccent): Pal {
  const a = ACC[accent]; const bg = spec.bg ?? 'white';
  if (bg === 'black') return { bg: BG.black, ink: '#FFFFFF', soft: '#A0A0A0', acc: a, onAcc: '#121212', card: '#232323', dark: true };
  if (bg === 'accent') return { bg: a, ink: '#121212', soft: 'rgba(18,18,18,.62)', acc: '#121212', onAcc: a, card: '#FFFFFF', dark: false };
  return { bg: BG[bg], ink: '#121212', soft: '#6B6B6B', acc: a, onAcc: '#121212', card: '#FFFFFF', dark: false };
}
/** warna aksen yang selalu terlihat (di latar aksen → hitam) */
const accOn = (P: Pal) => P.acc;

// ---------- teks ----------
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
/** posisi blok aksen terakhir per adegan (titik awal transisi "grow") */
const EMPH = new Map<number, { x: number; y: number; w: number; h: number }>(); let CURJ = 0;
/** simpan kotak aksen dalam koordinat layar (kamera adegan ikut dihitung) */
function setEmph(ctx: Ctx, j: number, r: { x: number; y: number; w: number; h: number }) { const m = ctx.getTransform();
  const a = m.transformPoint ? m.transformPoint({ x: r.x, y: r.y }) : { x: r.x * m.a + r.y * m.c + m.e, y: r.x * m.b + r.y * m.d + m.f }; const b = m.transformPoint ? m.transformPoint({ x: r.x + r.w, y: r.y + r.h }) : { x: (r.x + r.w) * m.a + (r.y + r.h) * m.c + m.e, y: (r.x + r.w) * m.b + (r.y + r.h) * m.d + m.f };
  EMPH.set(j, { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }); }
/** kata muncul cepat dari balik garis (mask reveal), redup sampai diucapkan lalu menyala; blok aksen menyapu saat kata kunci diucapkan */
function drawLines(ctx: Ctx, lines: Line[], t: number, P: Pal, karaoke = true) {
  for (const l of lines) for (const w of l.words) {
    const k = seg(t, w.t, w.t + .38); if (k <= 0) continue; const s = l.size;
    const lit = karaoke ? easeOut(seg(t, w.say - .05, w.say + .18)) : 1; const sa = Math.max(w.t + .1, w.say - .05); const b = w.emph ? easeIO(seg(t, sa, sa + .36)) : 0;
    if (w.emph && P.acc !== 'transparent') { ctx.fillStyle = P.acc; ctx.fillRect(w.x - s * .08, l.y - s * .82, (w.width + s * .16) * b, s * 1.0); setEmph(ctx, CURJ, { x: w.x - s * .08, y: l.y - s * .82, w: w.width + s * .16, h: s }); }
    ctx.save(); ctx.beginPath(); ctx.rect(w.x - s * .2, l.y - s * 1.05, w.width + s * .4, s * 1.4); ctx.clip();
    const dy = (1 - easeOut(k)) * s * 1.05;
    ctx.font = fnt(HEAD, s); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = P.ink; ctx.globalAlpha *= lerp(.38, 1, lit);
    ctx.fillText(w.w, w.x, l.y + dy);
    if (b > 0 && P.acc !== 'transparent') { ctx.beginPath(); ctx.rect(w.x - s * .08, l.y - s * .82, (w.width + s * .16) * b, s * 1.0); ctx.clip(); ctx.fillStyle = P.onAcc; ctx.fillText(w.w, w.x, l.y + dy); }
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
  ctx.font = fnt(BODYB, 28 * u); const w = ctx.measureText(text).width + 30 * u; card(ctx, x, y - 24 * u, w, 48 * u, bg, null, 10 * u); ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(text, x + 15 * u, y + 1); return w;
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

// ---------- ikon ----------
let offA: any = null, offB: any = null;
function mk(n: number) { return typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(n, n) : Object.assign(document.createElement('canvas'), { width: n, height: n }); }
/** benda pustaka sebagai stiker cut-out (cadangan bila ikon Phosphor belum dimuat) */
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
interface Icons { main?: string; prop?: string; items: (string | undefined)[]; }
const ICONS = new WeakMap<EScene[], { ready: boolean; list: Icons[] }>();
/** ikon tiap adegan: ikon Phosphor dari nama/teks; cadangan benda pustaka; butir diberi ikon masing-masing (tidak kembar) */
function iconsOf(scenes: EScene[]): Icons[] {
  const ready = edIconsReady(); const c = ICONS.get(scenes); if (c && c.ready === ready) return c.list;
  let prev = new Set<string>();
  const list = scenes.map(sc => { const e = sc.editorial ?? {}; const used = new Set<string>(prev); if (e.layout === 'question') { used.add('question'); used.add('seal-question'); }
    let main: string | undefined = hasEdIcon(e.icon) ? e.icon : findEdIcon([e.icon ?? '', e.head ?? '', sc.text ?? ''].join(' '), used);
    if (main) used.add(main);
    const items = (e.items ?? []).map(it => { const n = findEdIcon(it, used); if (n) used.add(n); return n; });
    prev = new Set(main ? [main] : []);
    return { main, prop: main ? undefined : e.icon, items }; });
  ICONS.set(scenes, { ready, list }); return list;
}
/** gambar ikon dua warna; latar ikon = aksen (di latar aksen → putih) */
function glyph(ctx: Ctx, name: string | undefined, x: number, y: number, size: number, k: number, P: Pal, rot = 0, front?: string, back?: string): boolean {
  if (!name || k <= 0) return !!name; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  const ok = drawEdIcon(ctx, name, 0, 0, size, back ?? (P.acc === '#121212' ? '#FFFFFF' : P.acc), front ?? P.ink, P.acc === '#121212' ? .9 : 1); ctx.restore(); return ok;
}
function bigIcon(ctx: Ctx, ic: Icons, drawIcon: IconDrawer | undefined, tt: number, x: number, y: number, size: number, k: number, P: Pal, rot = 0) {
  if (ic.main && edIconsReady()) glyph(ctx, ic.main, x, y, size, k, P, rot);
  else cutout(ctx, drawIcon, ic.prop ?? ic.main, tt, x, y, size, k, rot);
}

// ---------- latar bertekstur (dibuat sekali, diulang sebagai pola) ----------
const TEX = new Map<string, CanvasPattern | null>();
function rnd(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function texPattern(ctx: Ctx, kind: ETexture, dark: boolean): CanvasPattern | null {
  const key = kind + dark; if (TEX.has(key)) return TEX.get(key)!; const N = 256; const c = mk(N); const g = c.getContext('2d') as any; const r = rnd(7);
  for (let i = 0; i < 2600; i++) { const a = r(); g.fillStyle = (dark ? r() < .7 : r() < .25) ? `rgba(255,255,255,${.25 * a})` : `rgba(0,0,0,${.22 * a})`; g.fillRect(r() * N, r() * N, 1.2, 1.2); }
  if (kind === 'paper') { g.lineWidth = .8; for (let i = 0; i < 70; i++) { const x = r() * N, y = r() * N, a = r() * 6.28, l = 6 + r() * 18; g.strokeStyle = `rgba(${dark ? '255,255,255' : '90,70,40'},${.12 + r() * .12})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .6) * l / 2, y + Math.sin(a + .6) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
  const p = ctx.createPattern(c as any, 'repeat'); TEX.set(key, p); return p;
}
function texture(ctx: Ctx, kind: ETexture | undefined, W: number, H: number, P: Pal, u: number) {
  if (!kind || kind === 'none') return; ctx.save();
  if (kind === 'gradient') {
    const g = ctx.createRadialGradient(W * .2, H * .15, 0, W * .2, H * .15, Math.hypot(W, H) * .8); g.addColorStop(0, P.dark ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.hypot(W, H) * .62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, P.dark ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.10)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  } else {
    if (kind === 'paper' && !P.dark) { ctx.fillStyle = 'rgba(255,236,205,.16)'; ctx.fillRect(0, 0, W, H); }
    const p = texPattern(ctx, kind, P.dark); if (p) { ctx.globalAlpha = kind === 'paper' ? .9 : .7; const s = Math.max(1, u * 1.6); ctx.scale(s, s); ctx.fillStyle = p; ctx.fillRect(0, 0, W / s, H / s); }
  }
  ctx.restore();
}

/** hiasan tipis: nomor adegan, garis progres, nama kanal / titik aksen, grid titik bergerak */
function chrome(ctx: Ctx, W: number, H: number, u: number, P: Pal, j: number, n: number, t: number, t0: number, t1: number, brand?: string) {
  const k = easeOut(seg(t, t0, t0 + .5)); const y = H * .05;
  ctx.save(); ctx.fillStyle = P.ink; ctx.font = fnt(BODYB, 28 * u); ctx.textBaseline = 'middle'; ctx.globalAlpha = .9 * k;
  const lab = String(j + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'); ctx.textAlign = 'left'; ctx.fillText(lab, W * .07, y);
  let x1 = W * .93 - 60 * u; if (brand) { ctx.font = fnt(BODYB, 28 * u); ctx.textAlign = 'right'; ctx.fillText('@' + brand, W * .93, y); x1 = W * .93 - ctx.measureText('@' + brand).width - 34 * u; }
  const x0 = W * .07 + 160 * u; ctx.strokeStyle = P.ink; ctx.globalAlpha = .25 * k; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  ctx.globalAlpha = .9 * k; ctx.strokeStyle = accOn(P); ctx.lineWidth = 6 * u; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (x1 - x0) * clamp((t - t0) / Math.max(.5, t1 - t0)), y); ctx.stroke();
  if (!brand) { ctx.fillStyle = accOn(P); ctx.beginPath(); ctx.arc(W * .93 - 24 * u, y, 12 * u * k, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function dots(ctx: Ctx, W: number, H: number, u: number, P: Pal, j: number, t: number) {
  ctx.save(); ctx.globalAlpha = .14; ctx.fillStyle = P.ink; const ox = (t * 14 * u) % (40 * u); const v = W < H;
  for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { ctx.beginPath(); ctx.arc(W * (j % 2 ? .06 : .76) + a * 40 * u + ox, H * (v ? .1 : .14) + b * 40 * u, 4 * u, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// ---------- angka ----------
type Num = { pre: string; val: number; dec: number; thou: boolean; post: string };
function parseNum(s: string): Num | null {
  const m = s.match(/^(.*?)(\d+(?:[.,]\d+)*)(.*)$/); if (!m) return null; let raw = m[2]; let thou = false, dec = 0;
  if (/^\d{1,3}([.]\d{3})+$/.test(raw)) { thou = true; raw = raw.replace(/\./g, ''); } else if (/[.,]/.test(raw)) { const p = raw.split(/[.,]/); dec = p[p.length - 1].length; raw = raw.replace(',', '.'); }
  return { pre: m[1], val: parseFloat(raw), dec, thou, post: m[3] };
}
const fmtNum = (v: number, n: Num) => n.pre + (n.thou ? Math.round(v).toLocaleString('id-ID') : v.toFixed(n.dec).replace('.', ',')) + n.post;
/** besaran nyata (juta/ribu) untuk membandingkan dua angka */
const magnitude = (n: Num) => n.val * (/miliar/i.test(n.post) ? 1e9 : /juta/i.test(n.post) ? 1e6 : /ribu/i.test(n.post) ? 1e3 : 1);
function vizKind(spec: EditorialSpec, num: Num | null): EViz {
  if (spec.viz) return spec.viz; if (!num) return 'rise'; const post = num.post.toLowerCase();
  if (spec.of) return 'people'; if (spec.number2) return 'pair';
  if (/%|persen/.test(post) && num.val <= 100) return 'bar'; if (/^\s*(x|kali)/.test(post) && num.val > 1) return 'times';
  return spec.trend ? 'line' : 'rise';
}
/** grafik angka di kotak (x,y,w,h) */
function numberViz(ctx: Ctx, kind: EViz, num: Num | null, spec: EditorialSpec, x: number, y: number, w: number, h: number, k: number, P: Pal, u: number, icon?: string) {
  if (k <= 0) return; const ink = P.ink, acc = accOn(P); const lab = 30 * u;
  ctx.save(); ctx.font = fnt(BODYB, lab); ctx.textBaseline = 'alphabetic';
  if (kind === 'donut' && num) {
    const R = Math.min(w, h) / 2 * .92, cx = x + w / 2, cy = y + h / 2, lw = R * .3; const f = clamp(num.val / 100) * k;
    ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.globalAlpha = .12; ctx.beginPath(); ctx.arc(cx, cy, R - lw / 2, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = acc; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(cx, cy, R - lw / 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.stroke();
    if (icon && glyph(ctx, icon, cx, cy, R * .95, easeBack(k), P)) { /* ikon di tengah donat */ } else { ctx.font = fnt(HEAD, R * .42); ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(fmtNum(num.val * k, num), cx, cy); }
  } else if (kind === 'bar' && num) {
    const bh = Math.min(96 * u, h * .3), by = y + (h - bh) / 2; card(ctx, x, by, w, bh, 'transparent', ink, bh / 2, 4 * u);
    ctx.save(); ctx.beginPath(); (ctx as any).roundRect(x, by, w, bh, bh / 2); ctx.clip(); ctx.fillStyle = acc; ctx.fillRect(x, by, w * clamp(num.val / 100) * k, bh); ctx.restore();
    ctx.fillStyle = ink; ctx.globalAlpha = .7; ctx.fillText('0', x, by + bh + 42 * u); ctx.textAlign = 'right'; ctx.fillText('100', x + w, by + bh + 42 * u);
  } else if (kind === 'people' && num) {
    let total = spec.of ?? 10, on = num.val; if (total > 20) { on = Math.round(on / total * 10); total = 10; }
    const cols = total <= 5 ? total : Math.ceil(total / 2), rows = Math.ceil(total / cols); const cell = Math.min(w / cols, h / rows); const ox = x + (w - cell * cols) / 2, oy = y + (h - cell * rows) / 2;
    for (let i = 0; i < total; i++) { const kk = easeBack(clamp(k * (total * .35 + 1) - i * .35)); if (kk <= 0) continue; const cx = ox + (i % cols + .5) * cell, cy = oy + (Math.floor(i / cols) + .5) * cell; const hit = i < on;
      ctx.save(); ctx.globalAlpha = hit ? 1 : .22; if (!glyph(ctx, 'person', cx, cy, cell * .95, kk, P, 0, hit ? ink : ink, hit ? acc : ink)) { ctx.fillStyle = hit ? acc : ink; ctx.beginPath(); ctx.arc(cx, cy - cell * .22, cell * .14 * kk, 0, 7); ctx.fill(); ctx.fillRect(cx - cell * .16 * kk, cy - cell * .04, cell * .32 * kk, cell * .4 * kk); } ctx.restore(); }
  } else if (kind === 'line') {
    const up = spec.trend !== 'down'; const pts = [.15, .3, .22, .5, .44, .72, .95].map((v, i, a) => [x + w * i / (a.length - 1), y + h * (1 - (up ? v : 1.1 - v) * .9)] as [number, number]);
    const L = pts.length - 1, f = k * L; ctx.lineWidth = 9 * u; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = ink; ctx.globalAlpha = .18; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke(); ctx.globalAlpha = 1;
    const path = () => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (let i = 1; i <= Math.floor(f); i++) ctx.lineTo(...pts[i]); const i0 = Math.floor(f), fr = f - i0; let end = pts[Math.min(L, i0)]; if (i0 < L) { end = [lerp(pts[i0][0], pts[i0 + 1][0], fr), lerp(pts[i0][1], pts[i0 + 1][1], fr)]; ctx.lineTo(...end); } return end; };
    const end = path(); ctx.save(); ctx.lineTo(end[0], y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fillStyle = acc; ctx.globalAlpha = .3; ctx.fill(); ctx.restore();
    path(); ctx.strokeStyle = ink; ctx.stroke(); ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(end[0], end[1], (16 + 4 * Math.sin(k * 20)) * u, 0, 7); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5 * u; ctx.stroke();
  } else if (kind === 'pair' && num) {
    const n2 = parseNum(spec.number2 ?? ''); const a = n2 ? magnitude(n2) : num.val / 2, b = magnitude(num); const mx = Math.max(a, b, 1e-9);
    const bw = Math.min(w * .32, 200 * u), gap = w - bw * 2, base = y + h - 50 * u, hh = h - 110 * u;
    [[a, n2 ? fmtNum(n2.val, n2) : ''], [b, fmtNum(num.val, num)]].forEach(([v, t], i) => { const bh2 = hh * (v as number) / mx * easeOut(clamp(k * 1.4 - i * .3)); const bx = x + i * (bw + gap);
      ctx.fillStyle = i ? acc : ink; ctx.globalAlpha = i ? 1 : .25; ctx.fillRect(bx, base - bh2, bw, bh2); ctx.globalAlpha = 1; if (i) { ctx.strokeStyle = ink; ctx.lineWidth = 4 * u; ctx.strokeRect(bx, base - bh2, bw, bh2); }
      ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = fnt(HEAD, 40 * u); ctx.fillText(t as string, bx + bw / 2, base - bh2 - 16 * u); });
    arrow(ctx, x + bw + 20 * u, base - hh * .5, x + bw + gap - 20 * u, base - hh * .7, easeOut(clamp(k * 1.4 - .4)), ink, 7 * u);
    ctx.strokeStyle = ink; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(x - 10 * u, base); ctx.lineTo(x + w + 10 * u, base); ctx.stroke();
  } else if (kind === 'times' && num) {
    const bw = Math.min(150 * u, w * .3), gap = bw * .8, base = y + h - 46 * u; const big = h - 80 * u, small = Math.max(16 * u, big / Math.min(num.val, 40)); const x0 = x + (w - bw * 2 - gap) / 2;
    ctx.fillStyle = ink; ctx.globalAlpha = .3; ctx.fillRect(x0, base - small * k, bw, small * k); ctx.globalAlpha = 1; ctx.fillStyle = acc; ctx.fillRect(x0 + bw + gap, base - big * k, bw, big * k);
    ctx.strokeStyle = ink; ctx.lineWidth = 4 * u; ctx.strokeRect(x0 + bw + gap, base - big * k, bw, big * k);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.fillText('1×', x0 + bw / 2, base + 40 * u); ctx.fillText(fmtNum(num.val, { ...num, pre: '', post: '' }) + '×', x0 + bw * 1.5 + gap, base + 40 * u);
  } else {
    const n = 5, bw = w / (n * 1.6), base = y + h;
    for (let i = 0; i < n; i++) { const kk = easeOut(clamp(k * 1.6 - i * .2)); const hh = h * (.25 + .75 * (i + 1) / n) * kk; ctx.fillStyle = i === n - 1 ? acc : ink; ctx.globalAlpha = i === n - 1 ? 1 : .2 + i * .08; ctx.fillRect(x + i * bw * 1.6, base - hh, bw, hh); }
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

/** caption kalimat di bawah: kata yang sudah diucapkan menyala, sisanya redup; maks. 2 baris (bergeser mengikuti suara) */
function caption(ctx: Ctx, sc: EScene, tt: number, t0: number, W: number, H: number, u: number, P: Pal) {
  const words = (sc.text ?? '').split(/\s+/).filter(Boolean); if (!words.length) return; const v = W < H;
  const on = wordOnsets(words, sc.start, sc.end); const size = (v ? 42 : 34) * u; const maxW = W * .84; const x0 = W * .08;
  ctx.save(); ctx.font = fnt(BODYB, size); const sp = ctx.measureText(' ').width; const lines: { i: number; x: number }[][] = []; let cur: { i: number; x: number }[] = [], cw = 0;
  words.forEach((w, i) => { const ww = ctx.measureText(w).width; if (cur.length && cw + sp + ww > maxW) { lines.push(cur); cur = []; cw = 0; } cur.push({ i, x: x0 + cw + (cur.length ? sp : 0) }); cw += (cur.length > 1 ? sp : 0) + ww; });
  if (cur.length) lines.push(cur);
  let act = 0; on.forEach((o, i) => { if (tt >= o) act = i; }); const li = Math.max(0, lines.findIndex(l => l.some(w => w.i === act))); const first = Math.min(Math.max(0, li - 1), Math.max(0, lines.length - 2));
  const k = easeOut(seg(tt, t0 + .1, t0 + .5)); const y0 = H * (v ? .855 : .87);
  ctx.globalAlpha = k; ctx.fillStyle = accOn(P); ctx.fillRect(x0, y0 - size * 1.35, 64 * u, 7 * u);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  lines.slice(first, first + 2).forEach((l, n) => { for (const w of l) { const said = tt >= on[w.i] - .02; ctx.globalAlpha = k * (said ? 1 : .42); ctx.fillStyle = said ? P.ink : P.soft; ctx.fillText(words[w.i], w.x, y0 + n * size * 1.25); } });
  ctx.restore();
}
/** label sumber kecil rata kanan (sejajar garis caption) */
function sourceTag(ctx: Ctx, text: string | undefined, xr: number, y: number, u: number, P: Pal, k: number) {
  if (!text || k <= 0) return; ctx.save(); ctx.globalAlpha = k; ctx.font = fnt(BODYB, 26 * u); ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
  const lab = 'SUMBER: ' + text.toUpperCase(); const w = ctx.measureText(lab).width; ctx.fillStyle = P.soft; ctx.fillText(lab, xr, y + 1);
  ctx.fillStyle = accOn(P); ctx.fillRect(xr - w - 30 * u, y - 9 * u, 18 * u, 18 * u); ctx.restore();
}

interface G { accent: EAccent; caption: boolean; texture?: ETexture; brand?: string; icons: Icons[]; }
/** gambar satu adegan pada waktu tt */
function drawScene(ctx: Ctx, sc: EScene, j: number, n: number, tt: number, W: number, H: number, g: G, drawIcon?: IconDrawer) {
  const spec = sc.editorial ?? {}; const P = palette(spec, g.accent); const v = W < H; const u = Math.min(W, H) / 1080; CURJ = j;
  const lay = spec.layout ?? 'headline'; const t0 = sc.start - (j > 0 ? TR * .9 : 0); const ic = g.icons[j] ?? { items: [] };
  const cap = g.caption && lay !== 'beat'; const bot = cap ? H * (v ? .79 : .78) : H * .9;
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H); texture(ctx, g.texture, W, H, P, u);
  // kamera: dorong pelan + geser halus terus-menerus (tidak pernah diam)
  const z = 1 + .04 * easeIO(seg(tt, t0, sc.end + .4)); const dx = Math.sin((tt - t0) * .45 + j) * 10 * u, dyc = Math.cos((tt - t0) * .35 + j) * 6 * u;
  ctx.save(); ctx.translate(W / 2 + dx, H / 2 + dyc); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  // bentuk geometris besar sebagian keluar layar, bergerak lebih cepat dari isi (parallax)
  if (lay !== 'beat') { ctx.save(); const gk = easeOut(seg(tt, t0, t0 + .6)); ctx.fillStyle = spec.bg === 'accent' ? 'rgba(255,255,255,.35)' : P.acc; ctx.globalAlpha = spec.bg === 'black' ? .2 : .24;
    const gx = (j % 2 ? W * .02 : W * .98) + dx * 2.5 + Math.sin(tt * .4) * 18 * u, gy = (j % 3 === 0 ? H * .2 : H * .7) + dyc * 2; ctx.beginPath();
    if (j % 3 === 1) { ctx.translate(gx, gy); ctx.rotate(.3 + tt * .05); ctx.fillRect(-260 * u * gk, -260 * u * gk, 520 * u * gk, 520 * u * gk); } else { ctx.arc(gx, gy, 330 * u * gk * (1 + .03 * Math.sin(tt * 1.2)), 0, Math.PI * 2); ctx.fill(); }
    ctx.restore(); dots(ctx, W, H, u, P, j, tt); }
  if (lay !== 'beat') chrome(ctx, W, H, u, P, j, n, tt, t0, sc.end, g.brand);
  const headWords = (spec.head || sc.text || '').split(/\s+/).filter(Boolean).slice(0, 9);
  const appear = headWords.map((_, i) => t0 + .06 + i * .07);
  const says = subOnsets(headWords, sc.text ?? spec.head ?? '', sc.start, sc.end).map((x, i) => Math.max(x, appear[i] + .05));
  const emph = new Set((spec.emph ?? '').split(/\s+/).map(norm).filter(Boolean));
  if (!emph.size && headWords.length) emph.add(norm(headWords.slice().sort((a, b) => letters(b) - letters(a))[0]));
  const doneT = (appear[appear.length - 1] ?? t0) + .35; const subA = easeOut(seg(tt, doneT, doneT + .45));
  const iconK = (at: number) => easeBack(seg(tt, at, at + .5)); const fl = Math.sin(tt * 1.8 + j) * 12 * u;
  const L = W * .08; const items = (spec.items ?? []).filter(Boolean); const mw = W * .84;
  const head = (maxLines: number, hi: number, y: number, w = mw, x = L) => { const hs = fitSize(ctx, headWords, HEAD, w, maxLines, hi * u, 44 * u); const lines = wrap(ctx, headWords, appear, says, emph, HEAD, hs, w, x, y); drawLines(ctx, lines, tt, P); return { hs, lines, last: lines[lines.length - 1].y }; };
  const srcY = bot + 36 * u;

  if (lay === 'number') {
    const num = parseNum(spec.number ?? ''); const nt = Math.max(t0 + .05, phraseOnset(spec.number ?? '', sc.text ?? '', sc.start, sc.end, sc.start + .1) - .15);
    const k = easeOut(seg(tt, nt, nt + 1.0)); const txt = num ? fmtNum(num.val * k, num) : (spec.number ?? '');
    ctx.font = fnt(HEAD, 100); const w100 = ctx.measureText(num ? fmtNum(num.val, num) : txt).width || 100; const size = clamp(100 * (W * (v ? .84 : .48)) / w100, 120 * u, (v ? 330 : 300) * u);
    const y = v ? H * .27 : H * .4; const bk = easeIO(seg(tt, t0, t0 + .4)); const bw2 = Math.min(W * .86, w100 * size / 100) + 40 * u;
    ctx.fillStyle = P.acc; ctx.fillRect(L - 20 * u, y - size * .86, bw2 * bk, size * 1.02); setEmph(ctx, j, { x: L - 20 * u, y: y - size * .86, w: bw2, h: size * 1.02 });
    ctx.save(); ctx.beginPath(); ctx.rect(0, y - size * 1.1, W, size * 1.3); ctx.clip(); ctx.font = fnt(HEAD, size); ctx.fillStyle = P.onAcc; ctx.textBaseline = 'alphabetic';
    ctx.fillText(txt, L, y + (1 - easeOut(seg(tt, t0 + .05, t0 + .4))) * size); ctx.restore();
    const hw = v ? mw : W * .46; const hs = fitSize(ctx, headWords, HEAD, hw, 2, (v ? 84 : 72) * u, 44 * u);
    const lines = wrap(ctx, headWords, appear.map(x => x + .25), says, emph, HEAD, hs, hw, L, y + size * .2 + hs * 1.2); drawLines(ctx, lines, tt, { ...P, acc: 'transparent', onAcc: P.ink });
    const sy = textBlock(ctx, spec.sub ?? '', BODY, (v ? 44 : 38) * u, L, lines[lines.length - 1].y + hs * 1.0, hw, P.soft, subA);
    const kind = vizKind(spec, num); const vizK = easeOut(seg(tt, nt + .2, nt + 1.3));
    if (v) { const vy = sy + 70 * u; const vh = clamp(bot - vy - 30 * u, 160 * u, 560 * u); const vw = kind === 'donut' ? Math.min(mw, vh) : mw; numberViz(ctx, kind, num, spec, kind === 'donut' ? L + (mw - vw) / 2 : L, vy, vw, vh, vizK, P, u, ic.main); }
    else numberViz(ctx, kind, num, spec, W * .58, H * .18, W * .34, Math.min(H * .56, bot - H * .2), vizK, P, u, ic.main);
    if (kind !== 'donut' && (v || !['pair', 'people', 'times'].includes(kind))) bigIcon(ctx, ic, drawIcon, tt, v ? W * .82 : W * .9, v ? H * .12 + fl * .3 : H * .14, (v ? 150 : 130) * u, iconK(sc.start + .3), P, -.08);
  } else if (lay === 'split') {
    const cx = v ? W * .5 : W * .3, cy = v ? H * .33 : H * .5, R = (v ? 330 : 300) * u; const ck = easeOut(seg(tt, t0, t0 + .5));
    ctx.fillStyle = P.acc; ctx.beginPath(); ctx.arc(cx, cy, R * ck, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 4 * u; ctx.beginPath(); const sp0 = -Math.PI / 2 + (tt - t0) * .25; ctx.arc(cx, cy, R * 1.12, sp0, sp0 + Math.PI * 2 * easeIO(seg(tt, t0 + .1, t0 + 1))); ctx.stroke();
    if (ic.main && edIconsReady()) glyph(ctx, ic.main, cx, cy + fl, R * 1.25, iconK(t0 + .12), P, Math.sin(tt) * .04, P.ink, P.acc === '#121212' ? '#FFFFFF' : '#FFFFFF');
    else cutout(ctx, drawIcon, ic.prop, tt, cx, cy + fl, R * 1.35, iconK(t0 + .12), Math.sin(tt) * .04);
    const hw = v ? mw : W * .42, x0 = v ? L : W * .52; const H1 = head(v ? 3 : 4, v ? 120 : 104, v ? H * .64 : H * .36, hw, x0);
    textBlock(ctx, spec.sub ?? '', BODY, (v ? 44 : 40) * u, x0, H1.last + H1.hs * .95, hw, P.soft, subA);
  } else if (lay === 'list' || lay === 'steps') {
    const H1 = head(2, v ? 100 : 84, H * (v ? .17 : .2)); const its = items.slice(0, 3); const times = itemTimes(its, sc, sc.start + .3); const y0 = H1.last + H1.hs * .9; const m = its.length || 1;
    if (lay === 'list') {
      const step = Math.min((v ? 290 : 180) * u, (bot - y0) / m);
      its.forEach((it, i) => { const k = easeOut(seg(tt, times[i], times[i] + .4)); if (k <= 0) return; const y = y0 + i * step;
        ctx.strokeStyle = P.ink; ctx.globalAlpha = .25; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + mw * k, y); ctx.stroke(); ctx.globalAlpha = 1;
        const bs = Math.min(110 * u, step * .55); const by = y + (step - bs) / 2; ctx.fillStyle = P.acc; ctx.fillRect(L, by, bs * k, bs); ctx.font = fnt(HEAD, bs * .5); ctx.fillStyle = P.onAcc; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(String(i + 1).padStart(2, '0'), L + bs / 2, by + bs / 2 + 2); ctx.textAlign = 'left';
        const isz = Math.min(step * .7, (v ? 170 : 130) * u); const hasI = !!ic.items[i] && edIconsReady();
        ctx.save(); ctx.beginPath(); ctx.rect(L + bs + 10 * u, y + 4 * u, mw, step); ctx.clip(); textBlock(ctx, it, BODYB, (v ? 58 : 46) * u, L + bs + 30 * u + (1 - k) * 50 * u, by + bs / 2 + (v ? 20 : 16) * u, mw - bs - 40 * u - (hasI ? isz : 0), P.ink, k); ctx.restore();
        if (hasI) glyph(ctx, ic.items[i], L + mw - isz / 2, y + step / 2 + Math.sin(tt * 1.6 + i) * 5 * u, isz, easeBack(seg(tt, times[i] + .1, times[i] + .5)), P); });
      if (!ic.items.some(Boolean)) bigIcon(ctx, ic, drawIcon, tt, W * .82, v ? H * .1 : H * .14, (v ? 160 : 130) * u, iconK(t0 + .3), P, .12);
    } else { // langkah 1 → 2 → 3 dengan panah
      const gap = (v ? 80 : 80) * u;
      const bw = v ? mw : (mw - gap * (m - 1)) / m, bh = v ? Math.min(300 * u, (bot - y0 - gap * (m - 1)) / m) : Math.min(H * .44, bot - y0 - 40 * u);
      its.forEach((it, i) => { const k = easeOut(seg(tt, times[i], times[i] + .4)); if (k <= 0) return;
        const x = v ? L : L + i * (bw + gap), y = v ? y0 + 10 * u + i * (bh + gap) : y0 + 30 * u; const last = i === m - 1;
        ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 50 * u); card(ctx, x, y, bw, bh, last ? P.acc : P.card, P.ink, 24 * u);
        ctx.font = fnt(HEAD, 70 * u); ctx.fillStyle = last ? P.onAcc : P.ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillText(String(i + 1), x + 28 * u, y + 86 * u);
        const isz = v ? bh * .62 : Math.min(bw * .5, bh * .38); const hasI = !!ic.items[i] && edIconsReady();
        if (v) textBlock(ctx, it, BODYB, 52 * u, x + 110 * u, y + bh / 2 + 16 * u, bw - 140 * u - (hasI ? isz : 0), last ? P.onAcc : P.ink, 1);
        else textBlock(ctx, it, BODYB, 44 * u, x + 28 * u, y + bh - 90 * u, bw - 56 * u, last ? P.onAcc : P.ink, 1);
        if (hasI) glyph(ctx, ic.items[i], v ? x + bw - isz / 2 - 20 * u : x + bw - isz / 2 - 24 * u, v ? y + bh / 2 : y + isz / 2 + 30 * u, isz, 1, last ? { ...P, acc: '#FFFFFF' } : P, 0, last ? P.onAcc : P.ink);
        ctx.restore();
        if (i < m - 1) { const ak = easeOut(seg(tt, times[i] + .25, times[i] + .55)); if (v) arrow(ctx, W / 2, y + bh + 12 * u, W / 2, y + bh + gap - 12 * u, ak, P.ink, 7 * u); else arrow(ctx, x + bw + 12 * u, y + bh / 2, x + bw + gap - 12 * u, y + bh / 2, ak, P.ink, 7 * u); } });
    }
  } else if (lay === 'timeline') {
    const H1 = head(2, v ? 100 : 84, H * (v ? .17 : .2)); const its = items.slice(0, 4); const m = Math.max(1, its.length); const times = itemTimes(its.map(x => x.split(/\s+/)[0]), sc, sc.start + .3);
    const top = H1.last + H1.hs * (v ? 1.1 : 1.4); const lk = easeIO(seg(tt, t0 + .2, (times[m - 1] ?? t0 + 1) + .3));
    ctx.strokeStyle = P.ink; ctx.lineWidth = 6 * u; ctx.lineCap = 'round'; ctx.beginPath();
    const ly = v ? 0 : top + (bot - top) * .45;
    if (v) { const x = L + 40 * u; ctx.moveTo(x, top); ctx.lineTo(x, lerp(top, bot, lk)); } else { ctx.moveTo(L, ly); ctx.lineTo(lerp(L, L + mw, lk), ly); }
    ctx.stroke();
    its.forEach((it, i) => { const k = easeBack(seg(tt, times[i], times[i] + .4)); if (k <= 0) return; const [yr, ...rest] = it.split(/\s+/);
      const px = v ? L + 40 * u : L + mw * (i + .5) / m, py = v ? top + (bot - top) * (i + .5) / m : ly;
      ctx.fillStyle = i === m - 1 ? P.acc : P.bg; ctx.strokeStyle = P.ink; ctx.lineWidth = 6 * u; ctx.beginPath(); ctx.arc(px, py, 28 * u * k, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const a = easeOut(seg(tt, times[i] + .1, times[i] + .45)); ctx.save(); ctx.globalAlpha *= a; ctx.textBaseline = 'alphabetic';
      const isz = (v ? 120 : 110) * u; const hasI = !!ic.items[i] && edIconsReady();
      if (v) { ctx.font = fnt(HEAD, 72 * u); ctx.fillStyle = P.ink; ctx.textAlign = 'left'; ctx.fillText(yr, px + 64 * u, py + 10 * u); textBlock(ctx, rest.join(' '), BODYB, 42 * u, px + 64 * u, py + 64 * u, W * .52, P.soft, 1);
        if (hasI) glyph(ctx, ic.items[i], L + mw - isz / 2, py, isz, a, P); }
      else { ctx.font = fnt(HEAD, 58 * u); ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.fillText(yr, px, py - 56 * u); textBlock(ctx, rest.join(' '), BODYB, 36 * u, px, py + 80 * u, mw / m - 30 * u, P.soft, 1, 'center');
        if (hasI) glyph(ctx, ic.items[i], px, py - 56 * u - 50 * u - isz / 2, isz, a, P); }
      ctx.restore(); });
  } else if (lay === 'compare' || lay === 'cause' || lay === 'myth') {
    const H1 = head(2, v ? 92 : 78, H * (v ? .16 : .19)); const [a, b] = [items[0] ?? '', items[1] ?? '']; const times = itemTimes([a, b], sc, sc.start + .3); const top = H1.last + H1.hs * .8;
    const gap = (lay === 'compare' ? (v ? 44 : 90) : 110) * u; const pw = v ? mw : (mw - gap) / 2, ph = v ? (bot - top - gap) / 2 : bot - top;
    const tags = lay === 'cause' ? ['SEBAB', 'AKIBAT'] : lay === 'myth' ? ['MITOS', 'FAKTA'] : [/\bdulu\b/i.test(sc.text ?? '') ? 'DULU' : 'A', /\bsekarang\b/i.test(sc.text ?? '') ? 'SEKARANG' : 'B'];
    [a, b].forEach((txt, i) => { const k = easeOut(seg(tt, times[i], times[i] + .45)); if (k <= 0) return;
      const x = v ? L : L + i * (pw + gap), y = v ? top + i * (ph + gap) : top; ctx.save(); ctx.translate(0, (1 - k) * 70 * u); ctx.globalAlpha *= k;
      const fill = i ? P.acc : P.card; const fg = i ? P.onAcc : P.ink; card(ctx, x, y, pw, ph, fill, P.ink, 28 * u);
      tag(ctx, tags[i], x + 30 * u, y + 56 * u, u, lay === 'myth' && !i ? RED : i ? P.onAcc : P.ink, lay === 'myth' && !i ? '#FFFFFF' : i ? fill : P.card);
      const isz = Math.min(ph * .42, pw * .3, 220 * u); const hasI = lay !== 'myth' && !!ic.items[i] && edIconsReady();
      textBlock(ctx, txt, BODYB, (v ? 60 : 50) * u, x + 36 * u, y + Math.max(ph * .42, 120 * u), pw - (lay === 'myth' ? 200 : hasI ? isz + 90 : 72) * u, fg, 1);
      if (hasI) glyph(ctx, ic.items[i], x + pw - isz / 2 - 30 * u, y + ph - isz / 2 - 26 * u + Math.sin(tt * 1.5 + i) * 4 * u, isz, easeBack(seg(tt, times[i] + .1, times[i] + .5)), i ? { ...P, acc: '#FFFFFF' } : P, 0, fg);
      if (lay === 'myth') { const mk2 = easeOut(seg(tt, times[i] + .35, times[i] + .8)); if (i === 0) { crossMark(ctx, x + pw - 80 * u, y + ph / 2, 80 * u, mk2, RED, 13 * u);
          ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 7 * u; ctx.globalAlpha = .9; ctx.beginPath(); ctx.moveTo(x + 32 * u, y + Math.max(ph * .42, 120 * u) - 20 * u); ctx.lineTo(x + 32 * u + (pw - 230 * u) * mk2, y + Math.max(ph * .42, 120 * u) - 20 * u); ctx.stroke(); ctx.restore(); }
        else checkMark(ctx, x + pw - 80 * u, y + ph / 2, 80 * u, mk2, fg, 13 * u); }
      ctx.restore(); });
    if (lay === 'compare') { const vk = easeBack(seg(tt, times[1] - .2, times[1] + .2)); if (vk > 0) { const cx = v ? W * .5 : L + pw + gap / 2, cy = v ? top + ph + gap / 2 : top + ph / 2;
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(cx, cy, 64 * u * vk, 0, Math.PI * 2); ctx.fill(); ctx.font = fnt(HEAD, 44 * u * vk); ctx.fillStyle = P.bg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VS', cx, cy + 2); ctx.textAlign = 'left'; } }
    else { const ak = easeOut(seg(tt, times[0] + .3, times[1])); if (v) arrow(ctx, W / 2, top + ph + 14 * u, W / 2, top + ph + gap - 14 * u, ak, P.ink, 8 * u); else arrow(ctx, L + pw + 16 * u, top + ph / 2, L + pw + gap - 16 * u, top + ph / 2, ak, P.ink, 8 * u); }
  } else if (lay === 'question') {
    const R = (v ? 220 : 200) * u, cx = v ? W * .72 : W * .78, cy = v ? H * .26 : H * .42; const qk = easeBack(seg(tt, t0, t0 + .5));
    ctx.fillStyle = P.acc; ctx.beginPath(); ctx.arc(cx, cy + fl * .5, R * qk, 0, Math.PI * 2); ctx.fill(); setEmph(ctx, j, { x: cx - R, y: cy - R, w: R * 2, h: R * 2 });
    ctx.save(); ctx.translate(cx, cy + fl * .5); ctx.rotate(Math.sin(tt * 1.6) * .08); ctx.font = fnt(HEAD, R * 1.5 * qk); ctx.fillStyle = P.onAcc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, R * .08); ctx.restore();
    const hw = v ? mw : W * .56; const H1 = head(4, v ? 140 : 120, v ? H * .52 : H * .3, hw);
    textBlock(ctx, spec.sub ?? '', BODY, (v ? 46 : 40) * u, L, H1.last + H1.hs * .9, hw, P.soft, subA);
    if (v) bigIcon(ctx, ic, drawIcon, tt, W * .26, H * .25 + fl, 240 * u, iconK(t0 + .4), P, -.1); else bigIcon(ctx, ic, drawIcon, tt, W * .6, H * .78 + fl, 200 * u, iconK(t0 + .4), P, .1);
  } else if (lay === 'quote') {
    ctx.save(); ctx.font = fnt(HEAD, (v ? 520 : 420) * u); ctx.fillStyle = accOn(P); ctx.globalAlpha = easeOut(seg(tt, t0, t0 + .4)); ctx.textBaseline = 'alphabetic';
    ctx.fillText('“', L - 20 * u, (v ? H * .38 : H * .42) + (1 - easeBack(seg(tt, t0, t0 + .4))) * 80 * u); ctx.restore();
    const hw = v ? mw : W * .62; const H1 = head(v ? 4 : 3, v ? 116 : 100, v ? H * .45 : H * .56, hw);
    const ly = H1.last + H1.hs * .7; const lk = easeIO(seg(tt, doneT - .2, doneT + .4)); ctx.fillStyle = P.ink; ctx.fillRect(L, ly, 120 * u * lk, 8 * u);
    textBlock(ctx, spec.sub ?? '', BODYB, (v ? 42 : 36) * u, L, ly + 70 * u, hw, P.soft, subA);
    bigIcon(ctx, ic, drawIcon, tt, v ? W * .76 : W * .83, v ? H * .22 + fl : H * .5 + fl, (v ? 220 : 280) * u, iconK(t0 + .4), P, -.1);
  } else if (lay === 'beat') { // kata demi kata, besar memenuhi layar, ganti tepat saat diucapkan
    const words = (sc.text ?? spec.head ?? '').replace(/[.,!?;:]+/g, '').split(/\s+/).filter(Boolean); const on = wordOnsets(words, sc.start, sc.end);
    let i = 0; on.forEach((o, x) => { if (tt >= o - .04) i = x; }); const w = words[i] ?? ''; const isE = emph.has(norm(w)) || /\d/.test(w);
    if (isE) { ctx.fillStyle = P.acc; ctx.fillRect(-W, -H, W * 3, H * 3); }
    const size = fitSize(ctx, [w.toUpperCase()], HEAD, W * .86, 1, (v ? 300 : 280) * u, 60 * u); const k = easeOut(seg(tt, on[i] - .04, on[i] + .12));
    ctx.save(); ctx.translate(W / 2, H * .5); ctx.scale(1.25 - .25 * k, 1.25 - .25 * k); ctx.font = fnt(HEAD, size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = isE ? P.onAcc : P.ink; ctx.fillText(w.toUpperCase(), 0, 0); ctx.restore();
    ctx.save(); ctx.globalAlpha = .5; ctx.fillStyle = isE ? P.onAcc : P.ink; for (let q = 0; q < words.length; q++) { ctx.beginPath(); ctx.arc(W / 2 + (q - (words.length - 1) / 2) * 26 * u, H * .5 + size * .8, (q === i ? 8 : 5) * u, 0, 7); ctx.fill(); } ctx.restore();
    setEmph(ctx, j, { x: 0, y: 0, w: W, h: H });
  } else if (lay === 'giant') { // satu kata raksasa: garis luar dulu, terisi aksen saat diucapkan
    const words = headWords; const gi = Math.max(0, words.findIndex(w => emph.has(norm(w)))); const gw = (words[gi] ?? '').toUpperCase(); const rest = words.filter((_, q) => q !== gi).join(' ');
    const size = fitSize(ctx, [gw], HEAD, W * .92, 1, (v ? 420 : 380) * u, 80 * u); const cy = v ? H * .5 : H * .56; const say = says[gi] ?? sc.start + .3; const ak = easeOut(seg(tt, t0 + .05, t0 + .45));
    textBlock(ctx, rest, BODYB, (v ? 56 : 48) * u, L, cy - size * .78, mw, P.ink, ak);
    ctx.save(); ctx.font = fnt(HEAD, size); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; const tw = ctx.measureText(gw).width; const x0 = W / 2 - tw / 2;
    const yy = cy + size * .35 + (1 - ak) * 40 * u; ctx.globalAlpha = ak; ctx.lineWidth = 5 * u; ctx.strokeStyle = P.ink; ctx.lineJoin = 'round'; ctx.strokeText(gw, W / 2, yy);
    const f = easeIO(seg(tt, say - .05, say + .45)); if (f > 0) { ctx.beginPath(); ctx.rect(x0 - 10 * u, yy - size, (tw + 20 * u) * f, size * 1.2); ctx.clip(); ctx.fillStyle = accOn(P); ctx.fillText(gw, W / 2, yy); ctx.strokeText(gw, W / 2, yy); }
    ctx.restore(); setEmph(ctx, j, { x: x0, y: yy - size * .75, w: tw, h: size * .8 });
    textBlock(ctx, spec.sub ?? '', BODY, (v ? 44 : 38) * u, L, yy + size * .45, mw, P.soft, subA);
    bigIcon(ctx, ic, drawIcon, tt, v ? W * .78 : W * .86, v ? H * .2 + fl : H * .2 + fl, (v ? 200 : 170) * u, iconK(t0 + .3), P, -.08);
  } else if (lay === 'stack') { // kata bertumpuk besar-kecil bergantian, sebagian garis luar
    const words = headWords.slice(0, 6); const sizes = words.map((w, q) => { const big = q % 2 === 0 || emph.has(norm(w)); return Math.min(fitSize(ctx, [w.toUpperCase()], HEAD, mw, 1, (v ? 200 : 150) * u, 50 * u) * (big ? 1 : .55), (v ? 200 : 150) * u); });
    let tot = sizes.reduce((a, s) => a + s * .98, 0); const avail = bot - H * .14; const sc2 = tot > avail ? avail / tot : 1; tot *= sc2; let y = H * .14 + (avail - tot) / 2;
    words.forEach((w, q) => { const s = sizes[q] * sc2; y += s * .9; const k = easeOut(seg(tt, appear[q], appear[q] + .35)); if (k <= 0) { y += s * .08; return; } const lit = easeOut(seg(tt, says[q] - .05, says[q] + .2)); const ww = w.toUpperCase(); const isE = emph.has(norm(w));
      ctx.save(); ctx.font = fnt(HEAD, s); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; const tw = ctx.measureText(ww).width; ctx.globalAlpha = k; const x = L + (1 - k) * -60 * u;
      if (isE) { ctx.fillStyle = P.acc; ctx.fillRect(x - s * .06, y - s * .8, (tw + s * .12) * easeIO(seg(tt, says[q] - .05, says[q] + .3)), s * .92); setEmph(ctx, j, { x: x - s * .06, y: y - s * .8, w: tw + s * .12, h: s * .92 }); }
      if (q % 2 === 1 && !isE) { ctx.lineWidth = 4 * u; ctx.strokeStyle = P.ink; ctx.strokeText(ww, x, y); ctx.globalAlpha = k * lit; ctx.fillStyle = P.ink; ctx.fillText(ww, x, y); }
      else { ctx.fillStyle = isE && lit > .5 ? P.onAcc : P.ink; ctx.globalAlpha = k * lerp(.4, 1, lit); ctx.fillText(ww, x, y); }
      ctx.restore(); y += s * .08; });
    bigIcon(ctx, ic, drawIcon, tt, v ? W * .8 : W * .8, v ? H * .72 + fl : H * .5 + fl, (v ? 220 : 280) * u, iconK(t0 + .4), P, .08);
  } else { // headline: asimetris rata kiri, ikon besar di sudut
    const hw = v ? mw : W * .56; const H1 = head(4, v ? 150 : 128, v ? H * .22 : H * .3, hw);
    const ly = H1.last + H1.hs * .55; ctx.fillStyle = P.ink; ctx.fillRect(L, ly, 90 * u * easeIO(seg(tt, doneT - .2, doneT + .3)), 8 * u);
    textBlock(ctx, spec.sub ?? '', BODY, (v ? 46 : 40) * u, L, ly + 74 * u, hw, P.soft, subA);
    const iy = v ? Math.max(ly + 300 * u, (ly + bot) / 2 + 60 * u) : H * .5; bigIcon(ctx, ic, drawIcon, tt, v ? W * .64 : W * .79, iy + fl, (v ? Math.min(460, (bot - ly) / u * .8) : 420) * u, iconK(t0 + .2), P, -.07 + Math.sin(tt * .9) * .03);
  }
  ctx.restore();
  if (cap) caption(ctx, sc, tt, t0, W, H, u, P);
  sourceTag(ctx, spec.source, W * .92, cap ? H * (v ? .855 : .87) - (v ? 42 : 34) * u * 1.35 + 3 * u : srcY, u, P, easeOut(seg(tt, sc.start + .6, sc.start + 1.1)));
}

/** kartu judul pembuka & kartu penutup (ajakan Simpan · Bagikan · Ikuti) */
function drawCard(ctx: Ctx, kind: 'intro' | 'outro', text: string, t: number, t0: number, W: number, H: number, accent: string, g: G) {
  const u = Math.min(W, H) / 1080; const v = W < H; const P: Pal = { bg: kind === 'intro' ? '#121212' : accent, ink: kind === 'intro' ? '#FFFFFF' : '#121212', soft: '', acc: kind === 'intro' ? accent : '#FFFFFF', onAcc: '#121212', card: '', dark: kind === 'intro' };
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H); texture(ctx, g.texture, W, H, P, u);
  const z = 1 + .03 * easeIO(seg(t, t0, t0 + 3)); ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  ctx.save(); ctx.globalAlpha = .9; ctx.fillStyle = kind === 'intro' ? accent : '#121212'; const bk = easeIO(seg(t, t0, t0 + .5)); ctx.fillRect(0, H * (v ? .64 : .7), W * bk, 14 * u); ctx.restore();
  if (g.brand) { ctx.save(); ctx.font = fnt(BODYB, 30 * u); ctx.fillStyle = P.ink; ctx.globalAlpha = .85 * easeOut(seg(t, t0 + .2, t0 + .6)); ctx.textBaseline = 'middle'; ctx.fillText('@' + g.brand, W * .08, H * .07); ctx.restore(); }
  const words = text.split(/\s+/).filter(Boolean).slice(0, 8); const mw = W * .84;
  const hs = fitSize(ctx, words, HEAD, mw, 3, (v ? 150 : 130) * u, 56 * u);
  const ts = words.map((_, i) => t0 + .02 + i * .06);
  const lines = wrap(ctx, words, ts, ts, new Set(kind === 'intro' && words.length ? [norm(words[words.length - 1])] : []), HEAD, hs, mw, W * .08, v ? H * .62 : H * .68);
  const tot = lines.length * hs * 1.04; const shift = -tot + hs * .2; lines.forEach(l => l.y += shift);
  CURJ = -1; drawLines(ctx, lines, t, P, false);
  if (kind === 'outro') {
    const y = H * (v ? .64 : .7) + 90 * u; let x = W * .08; const labs = g.brand ? ['SIMPAN', 'BAGIKAN', 'IKUTI'] : ['SIMPAN', 'BAGIKAN'];
    labs.forEach((lab, i) => { const k = easeBack(seg(t, t0 + .5 + i * .18, t0 + .9 + i * .18)); if (k <= 0) return;
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.font = fnt(BODYB, 34 * u); const w = ctx.measureText(lab).width + 110 * u;
      card(ctx, 0, -40 * u, w, 80 * u, '#121212', null, 40 * u); ctx.strokeStyle = accent; ctx.fillStyle = accent; ctx.lineWidth = 5 * u; ctx.lineJoin = 'round';
      if (i === 0) { ctx.beginPath(); ctx.moveTo(30 * u, -20 * u); ctx.lineTo(62 * u, -20 * u); ctx.lineTo(62 * u, 22 * u); ctx.lineTo(46 * u, 10 * u); ctx.lineTo(30 * u, 22 * u); ctx.closePath(); ctx.stroke(); }
      else if (i === 1) { ctx.beginPath(); ctx.moveTo(32 * u, 0); ctx.lineTo(62 * u, -18 * u); ctx.moveTo(32 * u, 0); ctx.lineTo(62 * u, 18 * u); ctx.stroke(); for (const [px, py] of [[32, 0], [62, -18], [62, 18]]) { ctx.beginPath(); ctx.arc(px * u, py * u, 8 * u, 0, Math.PI * 2); ctx.fill(); } }
      else { ctx.beginPath(); ctx.arc(46 * u, -8 * u, 11 * u, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(46 * u, 24 * u, 20 * u, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(lab, 84 * u, 2 * u); ctx.restore(); x += w + 30 * u; });
    if (g.brand) { const k = easeOut(seg(t, t0 + 1.1, t0 + 1.5)); ctx.save(); ctx.globalAlpha = k; ctx.font = fnt(HEAD, 54 * u); ctx.fillStyle = '#121212'; ctx.textBaseline = 'alphabetic'; ctx.fillText('@' + g.brand, W * .08, y + 150 * u); ctx.restore(); }
  }
  ctx.restore();
}

// ---------- transisi ----------
const TR = .45;
function transition(ctx: Ctx, kind: ETrans, p: number, W: number, H: number, drawCur: () => void, drawNext: () => void, accent: string, fromOf?: () => { x: number; y: number; w: number; h: number } | undefined, nextBg?: string) {
  const e = easeIO(p);
  if (kind === 'grow') { // blok aksen adegan ini melebar menjadi latar adegan berikutnya (koordinat layar)
    const m0 = ctx.getTransform(); const FW = W * m0.a + m0.e, FH = H * m0.d + m0.f; W = FW; H = FH;
    if (p < .6) { drawCur(); const r = fromOf?.() ?? { x: W / 2 - 40, y: H / 2 - 40, w: 80, h: 80 }; const k = easeIO(p / .6);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = accent; ctx.fillRect(lerp(r.x, 0, k), lerp(r.y, 0, k), lerp(r.w, W, k), lerp(r.h, H, k)); ctx.restore(); }
    else { drawNext(); const k = easeIO((p - .6) / .4); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = accent; ctx.fillRect(0, H * k, W, H * (1 - k)); ctx.restore(); } return;
  }
  if (kind === 'circle') { drawCur(); ctx.save(); ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.hypot(W, H) * e, 0, Math.PI * 2); ctx.clip(); drawNext(); ctx.restore(); return; }
  if (kind === 'wipe') { if (p < .5) { drawCur(); ctx.fillStyle = accent; ctx.fillRect(0, 0, W * easeIO(p * 2), H); } else { drawNext(); ctx.fillStyle = accent; const k = easeIO((p - .5) * 2); ctx.fillRect(W * k, 0, W * (1 - k), H); } return; }
  if (kind === 'bars') { drawCur(); const n = 5; for (let i = 0; i < n; i++) { const k = easeIO(clamp(p * 1.6 - i * .12, 0, 1)); ctx.save(); ctx.beginPath(); ctx.rect(W * i / n, 0, W / n + 1, H * k); ctx.clip(); drawNext(); ctx.restore(); } return; }
  if (kind === 'scale') { drawNext(); ctx.save(); ctx.globalAlpha = 1 - e; ctx.translate(W / 2, H / 2); ctx.scale(1 + e * .6, 1 + e * .6); ctx.translate(-W / 2, -H / 2); drawCur(); ctx.restore(); return; }
  if (kind === 'whip') { const subs = 4; for (let s = 0; s < subs; s++) { const q = easeIO(clamp(p + (s - subs / 2) * .035, 0, 1)); ctx.save(); ctx.globalAlpha = s === 0 ? 1 : 1 / (s + 1);
      ctx.save(); ctx.translate(-W * q, 0); drawCur(); ctx.restore(); ctx.save(); ctx.translate(W * (1 - q), 0); drawNext(); ctx.restore(); ctx.restore(); } return; }
  if (kind === 'diagonal') { // pita aksen miring menyapu, adegan baru terbuka di belakangnya
    const sk = H * .5, x = lerp(-sk, W + sk, e); const band = (x0: number, x1: number) => { ctx.beginPath(); ctx.moveTo(x0 + sk, 0); ctx.lineTo(x1 + sk, 0); ctx.lineTo(x1 - sk, H); ctx.lineTo(x0 - sk, H); ctx.closePath(); };
    drawCur(); ctx.save(); band(-W * 2, x - W * .12); ctx.clip(); drawNext(); ctx.restore(); ctx.save(); ctx.fillStyle = accent; band(x - W * .12, x + W * .08); ctx.fill(); ctx.restore(); return; }
  if (kind === 'shutter') { // dua panel aksen menutup dari atas & bawah lalu membuka
    const k = p < .5 ? easeIO(p * 2) : 1 - easeIO((p - .5) * 2); if (p < .5) drawCur(); else drawNext();
    ctx.save(); ctx.fillStyle = accent; ctx.fillRect(0, 0, W, H / 2 * k); ctx.fillRect(0, H - H / 2 * k, W, H / 2 * k); ctx.restore(); return; }
  if (p < .5) drawCur(); else drawNext();
}

/** kartu judul/penutup memendekkan adegan pertama/terakhir (salinan dangkal tiap panggilan: isi adegan bisa dilengkapi belakangan) */
function adjust(scenes: EScene[], info: EPlanInfo): EScene[] {
  const out = scenes.slice(); const n = out.length;
  if (info.introEnd != null && info.introEnd > out[0].start && info.introEnd < out[0].end - 1) out[0] = { ...out[0], start: info.introEnd };
  if (info.outroStart != null && info.outroStart < out[n - 1].end && info.outroStart > out[n - 1].start + 1) out[n - 1] = { ...out[n - 1], end: info.outroStart };
  return out;
}
const globals = (scenes: EScene[], info: EPlanInfo, orig: EScene[]): G => ({ accent: info.accent ?? scenes[0]?.editorial?.accent ?? 'yellow', caption: info.caption !== false,
  texture: info.texture ?? scenes[0]?.editorial?.texture, brand: info.brand?.trim().replace(/^@/, '').slice(0, 24) || undefined, icons: iconsOf(orig) });
/** Gambar satu frame gaya Editorial. */
export function renderEditorial(ctx: Ctx, scenes: EScene[], t: number, W: number, H: number, info: EPlanInfo, drawIcon?: IconDrawer) {
  if (!scenes.length) { ctx.fillStyle = BG.white; ctx.fillRect(0, 0, W, H); return; }
  const orig = scenes; scenes = adjust(scenes, info); const n = scenes.length; const g = globals(scenes, info, orig); const A = ACC[g.accent];
  const introEnd = info.title ? scenes[0].start : -1, outroStart = info.outro ? scenes[n - 1].end : Infinity;
  const at = (j: number, tt: number) => () => drawScene(ctx, scenes[j], j, n, tt, W, H, g, drawIcon);
  if (info.title && t < introEnd + TR) {
    const intro = () => drawCard(ctx, 'intro', info.title!, t, 0, W, H, A, g);
    const p = seg(t, introEnd, introEnd + TR); if (p > 0) return transition(ctx, 'circle', p, W, H, intro, at(0, t), A);
    return intro();
  }
  if (t >= outroStart) {
    const outF = () => info.outro ? drawCard(ctx, 'outro', info.outro, t, outroStart, W, H, A, g) : drawScene(ctx, scenes[n - 1], n - 1, n, t, W, H, g, drawIcon);
    const p = seg(t, outroStart, outroStart + TR); if (p < 1 && info.outro) return transition(ctx, 'wipe', p, W, H, at(n - 1, t), outF, '#121212');
    return outF();
  }
  let i = scenes.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = n - 1;
  const cur = scenes[i], next = scenes[i + 1]; const kind = cur.editorial?.transition ?? E_TRANS[i % 6];
  if (next && kind !== 'cut') { const p = seg(t, cur.end - TR, cur.end); if (p > 0) return transition(ctx, kind, p, W, H, at(i, t), at(i + 1, t), A, () => EMPH.get(i), palette(next.editorial ?? {}, g.accent).bg); }
  // potongan langsung (cut / beat): hentakan kecil di awal adegan
  const prevCut = i > 0 && (scenes[i - 1].editorial?.transition === 'cut'); const pk = prevCut ? 1 - easeOut(seg(t, cur.start, cur.start + .2)) : 0;
  if (pk > 0) { ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1 + .05 * pk, 1 + .05 * pk); ctx.translate(-W / 2, -H / 2); drawScene(ctx, cur, i, n, t, W, H, g, drawIcon); ctx.restore(); }
  else drawScene(ctx, cur, i, n, t, W, H, g, drawIcon);
}

/** waktu kejadian untuk SFX: transisi, ikon, butir, angka, kata beat */
export function editorialCues(scenes: EScene[], info: EPlanInfo): { t: number; kind: 'whoosh' | 'pop' | 'tick' }[] {
  const out: { t: number; kind: 'whoosh' | 'pop' | 'tick' }[] = []; if (!scenes.length) return out;
  scenes = adjust(scenes, info);
  if (info.title) out.push({ t: scenes[0].start - TR, kind: 'whoosh' });
  scenes.forEach((s, i) => { const e = s.editorial ?? {};
    if (e.layout === 'number' && e.number) { const nt = Math.max(s.start + .05, phraseOnset(e.number, s.text ?? '', s.start, s.end, s.start + .1) - .15); for (let k = 0; k < 5; k++) out.push({ t: nt + k * .18, kind: 'tick' }); }
    else if (e.layout === 'beat') { const ws = (s.text ?? '').split(/\s+/).filter(Boolean); wordOnsets(ws, s.start, s.end).forEach(x => out.push({ t: x, kind: 'tick' })); }
    else out.push({ t: s.start + .25, kind: 'pop' });
    if (['list', 'steps', 'timeline', 'compare', 'cause', 'myth'].includes(e.layout ?? '') && e.items?.length) {
      const its = e.layout === 'timeline' ? e.items.map(x => x.split(/\s+/)[0]) : e.items; itemTimes(its.slice(0, e.layout === 'timeline' ? 4 : 3), s, s.start + .3).forEach(x => out.push({ t: x, kind: 'pop' })); }
    if (i < scenes.length - 1 && e.transition !== 'cut') out.push({ t: s.end - TR, kind: 'whoosh' }); });
  if (info.outro) { out.push({ t: scenes[scenes.length - 1].end, kind: 'whoosh' }); out.push({ t: scenes[scenes.length - 1].end + .55, kind: 'pop' }); }
  return out;
}

export function cleanEditorial(k: any): EditorialSpec | undefined {
  if (!k || typeof k !== 'object') return undefined; const str = (x: any, n: number) => typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : undefined;
  const has = <T extends string>(arr: readonly T[], x: any): T | undefined => (arr as readonly string[]).includes(x) ? x : undefined;
  return { layout: has(E_LAYOUTS, k.layout), head: str(k.head, 60), emph: str(k.emph, 30), sub: str(k.sub, 90), number: str(k.number, 14), number2: str(k.number2, 14),
    of: typeof k.of === 'number' && k.of > 1 && k.of <= 1000 ? Math.round(k.of) : undefined, viz: has(E_VIZ, k.viz), trend: k.trend === 'up' || k.trend === 'down' ? k.trend : undefined, source: str(k.source, 40),
    items: Array.isArray(k.items) ? k.items.map((x: any) => str(x, 48)).filter(Boolean).slice(0, 4) : undefined, icon: str(k.icon, 30),
    accent: has(E_ACCENTS, k.accent), bg: has(E_BGS, k.bg), transition: has(E_TRANS, k.transition), texture: has(E_TEXTURES, k.texture) };
}
