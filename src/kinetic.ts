/**
 * Kinetic Typography: kalimat naskah tampil sebagai teks besar yang muncul kata demi kata tepat saat
 * diucapkan (amplop suara VO lewat wordsync). Kamera mengikuti baris yang sedang dibaca: kalimat panjang
 * bergulir ke atas, baris lama meredup. Satu palet & satu pasangan font untuk seluruh video.
 * Kata kunci: warna aksen, stabilo, garis bawah; angka dihitung naik. Transisi menggambar dua adegan.
 */
import { Ctx, clamp, lerp, easeIO, easeOut, easeBack, seg } from './core';
import { wordOnsets, normWord } from './wordsync';

export const K_ANIMS = ['pop', 'slide', 'type', 'stamp', 'wave'] as const;
export type KAnim = typeof K_ANIMS[number];
export const K_THEMES = ['dark', 'yellow', 'pink', 'blue', 'green', 'cream', 'red', 'purple'] as const;
export type KTheme = typeof K_THEMES[number];
export const K_TRANS = ['zoom', 'slide', 'rotate', 'cut', 'push', 'split', 'blinds', 'card'] as const;
/** urutan transisi bawaan per video (diacak dari vseed, lihat setKineticSeed) */
let K_ORDER: KTrans[] = ['zoom', 'slide', 'rotate', 'cut'];
export function setKineticSeed(seed?: number) {
  const all = [...K_TRANS] as KTrans[]; if (!seed) { K_ORDER = ['zoom', 'slide', 'rotate', 'cut']; return; }
  let s = seed >>> 0 || 1; const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  K_ORDER = all.slice(0, 5); // 5 dari 8 transisi, urutan berbeda tiap video
}
const kTr = (i: number) => K_ORDER[i % K_ORDER.length];
export type KTrans = typeof K_TRANS[number];
export const K_FONTS = ['bold', 'condensed', 'round', 'marker', 'script'] as const;
export type KFont = typeof K_FONTS[number];
export interface KineticSpec {
  emphasis?: string[]; anim?: KAnim; theme?: KTheme; transition?: KTrans;
  /** 0–2 ikon pendukung (nama benda pustaka), hanya bila relevan */ icons?: string[];
  /** bayangan arsiran pada kata penekanan */ hatch?: boolean;
  /** pasangan font (dipakai dari adegan pertama untuk seluruh video) */ font?: KFont;
}
export type IconDrawer = (ctx: Ctx, name: string, t: number) => void;

interface Pal { bg: string; bg2: string; text: string; acc: string; acc2: string; }
const THEME: Record<KTheme, Pal> = {
  dark: { bg: '#15172B', bg2: '#1F2240', text: '#FFFFFF', acc: '#FFC93C', acc2: '#FF5D73' },
  yellow: { bg: '#FFC93C', bg2: '#F7B928', text: '#15172B', acc: '#E63946', acc2: '#FFFFFF' },
  pink: { bg: '#FF7AA2', bg2: '#F7668F', text: '#FFFFFF', acc: '#15172B', acc2: '#FFE066' },
  blue: { bg: '#2F6FDB', bg2: '#2962C4', text: '#FFFFFF', acc: '#FFE066', acc2: '#7CF0C8' },
  green: { bg: '#1E9E73', bg2: '#1A8C66', text: '#FFFFFF', acc: '#FFE066', acc2: '#15172B' },
  cream: { bg: '#FFF4E0', bg2: '#FBEBD0', text: '#15172B', acc: '#E8483B', acc2: '#2F6FDB' },
  red: { bg: '#E63946', bg2: '#D7313E', text: '#FFFFFF', acc: '#FFE066', acc2: '#15172B' },
  purple: { bg: '#6C3FD1', bg2: '#6138C0', text: '#FFFFFF', acc: '#7CF0C8', acc2: '#FFC93C' },
};
/** varian "balik": latar warna aksen, teks warna latar (untuk ritme, tiap beberapa adegan) */
const flip = (p: Pal): Pal => ({ bg: p.acc, bg2: p.acc, text: p.bg, acc: p.text, acc2: p.acc2 === p.acc ? p.text : p.acc2 });
const FONTS: Record<KFont, { base: string; emph: string; caps: boolean }> = {
  bold: { base: '800 {s}px "Poppins", "Segoe UI", sans-serif', emph: '400 {s}px "Anton", "Bebas Neue", Impact, sans-serif', caps: true },
  condensed: { base: '900 {s}px "Big Shoulders Display", "Anton", sans-serif', emph: '400 {s}px "Anton", Impact, sans-serif', caps: true },
  round: { base: '700 {s}px "Fredoka", "Poppins", sans-serif', emph: '400 {s}px "Titan One", "Fredoka", sans-serif', caps: false },
  marker: { base: '800 {s}px "Poppins", "Segoe UI", sans-serif', emph: '400 {s}px "Permanent Marker", "Poppins", sans-serif', caps: false },
  script: { base: '800 {s}px "Poppins", "Segoe UI", sans-serif', emph: '400 {s}px "Pacifico", "Poppins", cursive', caps: false },
};
const f = (font: string, s: number) => font.replace('{s}', String(Math.round(s)));

interface Word { text: string; emph: boolean; num: boolean; box: boolean; t: number; font: string; size: number; w: number; x: number; y: number; line: number; }
interface LineBox { y: number; h: number; t: number; }
interface Layout { words: Word[]; lines: LineBox[]; top: number; bottom: number; }
const cache = new WeakMap<object, { key: string; L: Layout }>();

function parseNum(s: string) {
  const m = s.match(/^(.*?)(\d+(?:[.,]\d+)*)(.*)$/); if (!m) return null; let raw = m[2]; let thou = false, dec = 0;
  if (/^\d{1,3}([.]\d{3})+$/.test(raw)) { thou = true; raw = raw.replace(/\./g, ''); } else if (/[.,]/.test(raw)) { const p = raw.split(/[.,]/); dec = p[p.length - 1].length; raw = raw.replace(',', '.'); }
  return { pre: m[1], val: parseFloat(raw), dec, thou, post: m[3] };
}
const fmtNum = (v: number, n: NonNullable<ReturnType<typeof parseNum>>) => n.pre + (n.thou ? Math.round(v).toLocaleString('id-ID') : v.toFixed(n.dec).replace('.', ',')) + n.post;

function layout(ctx: Ctx, sc: KScene, W: number, H: number, idx: number, font: KFont): Layout {
  const key = `${W}x${H}|${font}|${sc.start}|${sc.end}|${sc.text}`; const c = cache.get(sc); if (c && c.key === key) return c.L;
  const spec = sc.kinetic ?? {}; const F = FONTS[font]; const raw = (sc.text ?? '').split(/\s+/).filter(Boolean);
  const emphSet = new Set((spec.emphasis ?? []).flatMap(e => e.split(/\s+/)).map(normWord).filter(Boolean));
  if (!emphSet.size && raw.length) emphSet.add(normWord(raw.slice().sort((a, b) => b.replace(/\W/g, '').length - a.replace(/\W/g, '').length)[0]));
  const times = wordOnsets(raw, sc.start, sc.end);
  const v = W < H; const chars = Math.max(10, raw.join(' ').length);
  // ukuran dasar: kalimat pendek besar; panjang tetap terbaca (kamera bergulir)
  const base = Math.round(clamp((v ? 3000 : 2600) / Math.sqrt(chars) * (Math.min(W, H) / 1080), v ? 80 : 62, v ? 150 : 110) * (W / Math.min(W, H) > 1.4 && !v ? 1 : 1));
  const maxW = W * (v ? .84 : .74), gap = base * .26;
  const words: Word[] = raw.map((w, i) => {
    const num = /\d/.test(w); const emph = emphSet.has(normWord(w)) || num;
    const text = emph && F.caps ? w.toUpperCase() : w; const fnt = emph ? F.emph : F.base; let size = emph ? base * (num ? 1.9 : 1.6) : base;
    ctx.font = f(fnt, size); let ww = ctx.measureText(text).width; if (ww > maxW) { size *= maxW / ww; ww = maxW; }
    return { text, emph, num, box: false, t: times[i] - .04, font: fnt, size, w: ww, x: 0, y: 0, line: 0 };
  });
  // satu kata biasa (panjang) diberi kotak sorot, maksimal satu per kalimat
  const cand = words.findIndex((w, i) => !w.emph && w.text.replace(/\W/g, '').length > 4 && (i * 7 + idx * 3) % 5 === 2); if (cand >= 0 && words.length > 3) words[cand].box = true;
  // susun baris: kata penekanan di baris sendiri; baris maks 3 kata biasa agar ritmis
  const rows: Word[][] = []; let cur: Word[] = [], cw = 0;
  for (const w of words) {
    if (w.emph) { if (cur.length) rows.push(cur); cur = []; cw = 0; const pr = rows[rows.length - 1];
      // kata penekanan berurutan ("37 KALI") satu baris bila muat
      if (pr && pr.length === 1 && pr[0].emph && words.indexOf(pr[0]) === words.indexOf(w) - 1 && pr[0].w + gap + w.w <= maxW) pr.push(w); else rows.push([w]); continue; }
    if (cur.length && (cw + gap + w.w > maxW || cur.length >= (v ? 3 : 5))) { rows.push(cur); cur = []; cw = 0; }
    cur.push(w); cw += (cur.length > 1 ? gap : 0) + w.w;
  }
  if (cur.length) rows.push(cur);
  const lines: LineBox[] = []; let y = 0;
  rows.forEach((r, n) => {
    const h = Math.max(...r.map(w => w.size)) * (r[0].emph ? 1.08 : 1.18); const lw = r.reduce((a, w) => a + w.w, 0) + gap * (r.length - 1); let x = W / 2 - lw / 2;
    for (const w of r) { w.x = x + w.w / 2; w.y = y + h / 2; w.line = n; x += w.w + gap; }
    lines.push({ y, h, t: r[0].t }); y += h + base * .12;
  });
  const L = { words, lines, top: 0, bottom: y - base * .12 }; cache.set(sc, { key, L }); return L;
}

/** latar: warna tema + pola halus yang bergerak pelan */
function drawBackdrop(ctx: Ctx, W: number, H: number, P: Pal, t: number, idx: number) {
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = P.bg2; ctx.strokeStyle = P.bg2; const u = Math.min(W, H) / 1080;
  const k = idx % 3;
  if (k === 0) { ctx.lineWidth = 34 * u; for (let i = -8; i < 14; i++) { const o = (t * 30 * u) % (150 * u); ctx.beginPath(); ctx.moveTo(i * 150 * u + o - H, 0); ctx.lineTo(i * 150 * u + o, H); ctx.stroke(); } }
  else if (k === 1) { for (let i = 0; i < 6; i++) { const x = W * ((i * .37 + .1) % 1) + Math.sin(t * .5 + i) * 30 * u, y = H * ((i * .53 + .15) % 1) + Math.cos(t * .4 + i) * 40 * u; ctx.beginPath(); ctx.arc(x, y, (70 + (i % 3) * 50) * u, 0, Math.PI * 2); ctx.fill(); } }
  else { ctx.lineWidth = 22 * u; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(W / 2, H / 2, (H * .14 + i * H * .15 + t * 24 * u) % (H * .8), 0, Math.PI * 2); ctx.stroke(); } }
  ctx.restore();
}

const hatchCache = new Map<string, CanvasPattern | null>();
function hatchPattern(ctx: Ctx, col: string, gap: number): CanvasPattern | null {
  const g = Math.max(4, Math.round(gap)); const key = col + g; if (hatchCache.has(key)) return hatchCache.get(key)!;
  const n = g * 2; const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(n, n) : Object.assign(document.createElement('canvas'), { width: n, height: n });
  const x = c.getContext('2d'); x.strokeStyle = col; x.lineWidth = g * .5; x.lineCap = 'square';
  for (const o of [-n, 0, n]) { x.beginPath(); x.moveTo(o, n); x.lineTo(o + n, 0); x.stroke(); }
  const p = ctx.createPattern(c, 'repeat'); hatchCache.set(key, p); return p;
}

function drawWord(ctx: Ctx, w: Word, t: number, anim: KAnim, P: Pal, hatch: boolean, dim: number) {
  const lt = t - w.t; if (lt < 0) return;
  ctx.save(); ctx.font = f(w.font, w.size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let sx = 1, dy = 0, alpha = 1, rot = 0; let text = w.text;
  if (w.num) { const n = parseNum(w.text); if (n) text = fmtNum(n.val * easeOut(seg(lt, 0, .7)), n); }
  switch (w.emph ? (anim === 'type' ? 'pop' : anim) : anim) {
    case 'pop': sx = easeBack(seg(lt, 0, .26)); break;
    case 'slide': dy = (1 - easeOut(seg(lt, 0, .26))) * w.size * .45; alpha = seg(lt, 0, .16); break;
    case 'type': if (!w.num) text = w.text.slice(0, Math.max(1, Math.ceil(w.text.length * seg(lt, 0, Math.min(.3, w.text.length * .035))))); break;
    case 'stamp': { const k = seg(lt, 0, .16); sx = lerp(1.7, 1, easeIO(k)); alpha = k; rot = (1 - k) * -6; break; }
    case 'wave': dy = Math.sin(t * 4 + w.x * .01) * w.size * .04 + (1 - easeOut(seg(lt, 0, .28))) * w.size * .4; alpha = seg(lt, 0, .18); break;
  }
  if (w.emph) sx *= 1 + .05 * Math.max(0, 1 - lt / .5) * Math.sin(lt * 16);
  ctx.globalAlpha *= alpha * dim; ctx.translate(w.x, w.y + dy); ctx.rotate(rot * Math.PI / 180); ctx.scale(sx, sx);
  const tw = ctx.measureText(text).width;
  if (w.emph) { // stabilo melebar di belakang kata
    const k = easeOut(seg(lt, .1, .4)); ctx.save(); ctx.fillStyle = P.acc2; ctx.globalAlpha *= .3; ctx.fillRect(-tw / 2 - w.size * .08, -w.size * .02, (tw + w.size * .16) * k, w.size * .38); ctx.restore();
  }
  if (w.box) { const k = easeOut(seg(lt, 0, .22)); ctx.save(); ctx.fillStyle = P.acc; ctx.rotate(-.025); ctx.beginPath(); (ctx as any).roundRect(-tw / 2 - w.size * .18, -w.size * .56, (tw + w.size * .36) * k, w.size * 1.08, w.size * .18); ctx.fill(); ctx.restore(); }
  const col = w.box ? P.bg : w.emph ? P.acc : P.text;
  // bayangan: arsiran (kata penekanan, bila diminta) atau bayangan padat lembut
  if (w.emph && hatch) { ctx.fillStyle = hatchPattern(ctx, P.acc2, w.size * .06) ?? 'rgba(0,0,0,.25)'; ctx.fillText(text, w.size * .07, w.size * .09); }
  else { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillText(text, w.size * .035, w.size * .055); }
  ctx.fillStyle = col; ctx.fillText(text, 0, 0);
  if (w.emph) { const k = easeOut(seg(lt, .2, .55)); ctx.strokeStyle = col; ctx.lineWidth = Math.max(4, w.size * .055); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-tw / 2, w.size * .5); ctx.quadraticCurveTo(-tw / 2 + tw * k * .5, w.size * .58, -tw / 2 + tw * k, w.size * .48); ctx.stroke(); }
  ctx.restore();
}

export interface KScene { start: number; end: number; text?: string; kinetic?: KineticSpec; }

/** gambar satu adegan lengkap (latar + kamera + kata + ikon) pada waktu tt */
function drawScene(ctx: Ctx, scenes: KScene[], j: number, tt: number, W: number, H: number, drawIcon?: IconDrawer) {
  const sc = scenes[j]; const spec = sc.kinetic ?? {}; const s0 = scenes[0].kinetic ?? {};
  const base = THEME[s0.theme ?? 'dark']; const P = j % 4 === 3 ? flip(base) : base; const font = s0.font ?? 'bold';
  drawBackdrop(ctx, W, H, P, tt, j);
  const L = layout(ctx, sc, W, H, j, font); if (!L.words.length) return;
  const u = Math.min(W, H) / 1080; const v = W < H;
  // ikon relevan (maks. 1 besar): muncul saat kata kunci diucapkan; diberi ruang di bawah teks
  const icon = drawIcon ? spec.icons?.[0] : undefined; const iconSize = icon ? Math.min(W * .34, H * .2) : 0;
  const view = H * (icon ? (v ? .66 : .72) : .82); const blockH = L.bottom - L.top;
  // kamera: blok pas di layar → diam di tengah, dorong pelan ke baris aktif; blok panjang → bergulir mengikuti baris aktif
  let act = 0; L.lines.forEach((l, n) => { if (tt >= l.t) act = n; });
  const prev = Math.max(0, act - 1), mv = easeIO(seg(tt, L.lines[act].t, L.lines[act].t + .35));
  const lc = (n: number) => L.lines[n].y + L.lines[n].h / 2;
  const cy = icon ? H * .42 : H * .5;
  let camY: number;
  if (blockH <= view) camY = blockH / 2 + (lerp(lc(prev), lc(act), mv) - blockH / 2) * .12;
  else camY = clamp(lerp(lc(prev), lc(act), mv), view / 2 - 20 * u, blockH - view / 2 + 20 * u);
  const z = 1 + .04 * easeIO(seg(tt, sc.start, sc.end)) + (blockH <= view ? .03 * mv * (act > 0 ? 1 : 0) : 0);
  const rot = Math.sin(tt * .5 + j) * .006;
  const scroll = blockH > view;
  ctx.save(); ctx.translate(W / 2, cy); ctx.rotate(rot); ctx.scale(z, z); ctx.translate(-W / 2, -camY);
  const anim = spec.anim ?? K_ANIMS[j % K_ANIMS.length];
  for (const w of L.words) { const old = act - w.line; const dim = scroll && old >= 2 ? lerp(1, w.emph ? .6 : .4, easeIO(seg(tt, L.lines[act].t, L.lines[act].t + .3))) : 1; drawWord(ctx, w, tt, anim, P, !!spec.hatch, dim); }
  ctx.restore();
  if (icon && drawIcon) {
    const eW = L.words.find(w => w.emph) ?? L.words[0]; const k = easeBack(seg(tt, eW.t, eW.t + .4)); if (k > 0) {
      const x = W / 2, y = H * (v ? .82 : .8) + Math.sin(tt * 2 + j) * iconSize * .04; const s = iconSize / 420 * k;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(tt * 1.4 + j) * .05); ctx.scale(s, s);
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(10, 230, 170, 26, 0, 0, Math.PI * 2); ctx.fill(); drawIcon(ctx, icon, tt); ctx.restore();
    }
  }
}

/** Gambar satu frame kinetic typography. */
export function renderKinetic(ctx: Ctx, scenes: KScene[], t: number, W: number, H: number, duration: number, drawIcon?: IconDrawer) {
  if (!scenes.length) { ctx.fillStyle = THEME.dark.bg; ctx.fillRect(0, 0, W, H); return; }
  let i = scenes.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < scenes[0].start ? 0 : scenes.length - 1;
  const cur = scenes[i], next = scenes[i + 1]; const TR = .4;
  const tr: KTrans = cur.kinetic?.transition ?? kTr(i);
  const p = next && tr !== 'cut' ? seg(t, cur.end - TR, cur.end) : 0;
  const A = () => drawScene(ctx, scenes, i, t, W, H, drawIcon), B = () => drawScene(ctx, scenes, i + 1, next!.start + Math.max(0, t - cur.end), W, H, drawIcon);
  if (p > 0) {
    const e = easeIO(p);
    if (tr === 'zoom') { ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1.14 - .14 * e, 1.14 - .14 * e); ctx.translate(-W / 2, -H / 2); B(); ctx.restore();
      ctx.save(); ctx.globalAlpha = 1 - e; ctx.translate(W / 2, H / 2); ctx.scale(1 + e * .9, 1 + e * .9); ctx.translate(-W / 2, -H / 2); A(); ctx.restore(); }
    else if (tr === 'slide') { ctx.save(); ctx.translate(0, -H * e); A(); ctx.restore(); ctx.save(); ctx.translate(0, H * (1 - e)); B(); ctx.restore(); }
    else if (tr === 'push') { ctx.save(); ctx.translate(-W * e, 0); A(); ctx.restore(); ctx.save(); ctx.translate(W * (1 - e), 0); B(); ctx.restore(); }
    else if (tr === 'split') { B(); for (const sd of [-1, 1]) { ctx.save(); ctx.beginPath(); ctx.rect(sd < 0 ? 0 : W / 2, 0, W / 2, H); ctx.clip(); ctx.translate(sd * W * .5 * e, 0); A(); ctx.restore(); } }
    else if (tr === 'blinds') { A(); const n = 7, bh = H / n; ctx.save(); ctx.beginPath(); for (let k = 0; k < n; k++) { const q = clamp(e * 1.6 - k * .08, 0, 1); ctx.rect(0, k * bh, W, bh * q); } ctx.clip(); B(); ctx.restore(); }
    else if (tr === 'card') { B(); ctx.save(); const sc = 1 - .35 * e; ctx.globalAlpha = 1 - easeIO(seg(p, .55, 1)); ctx.translate(W / 2, H / 2 + H * .9 * easeIO(seg(p, .35, 1))); ctx.rotate(-.12 * e); ctx.scale(sc, sc); ctx.translate(-W / 2, -H / 2); A(); ctx.restore(); }
    else { // rotate: ayunan dari poros bawah
      ctx.save(); ctx.translate(W / 2, H * 1.6); ctx.rotate(-e * .5); ctx.translate(-W / 2, -H * 1.6); A(); ctx.restore();
      ctx.save(); ctx.translate(W / 2, H * 1.6); ctx.rotate((1 - e) * .5); ctx.translate(-W / 2, -H * 1.6); B(); ctx.restore(); }
  } else {
    // potongan langsung: hentakan kecil di awal adegan
    const prevCut = i > 0 && (scenes[i - 1].kinetic?.transition ?? kTr(i - 1)) === 'cut';
    const k = prevCut ? 1 - easeOut(seg(t, cur.start, cur.start + .22)) : 0;
    if (k > 0) { ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1 + .06 * k, 1 + .06 * k); ctx.translate(-W / 2, -H / 2); A(); ctx.restore(); } else A();
  }
  const fe = seg(t, duration - .5, duration); if (fe > 0) { ctx.save(); ctx.globalAlpha = fe; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}

/** waktu kejadian untuk SFX: kata penekanan, angka, transisi */
export function kineticCues(scenes: KScene[], W = 1080, H = 1920): { t: number; kind: 'whoosh' | 'pop' | 'hit' | 'tick' }[] {
  const out: { t: number; kind: 'whoosh' | 'pop' | 'hit' | 'tick' }[] = [];
  scenes.forEach((sc, i) => {
    const raw = (sc.text ?? '').split(/\s+/).filter(Boolean); const on = wordOnsets(raw, sc.start, sc.end);
    const emph = new Set((sc.kinetic?.emphasis ?? []).flatMap(e => e.split(/\s+/)).map(normWord));
    raw.forEach((w, k) => { if (/\d/.test(w)) out.push({ t: on[k], kind: 'tick' }); else if (emph.has(normWord(w))) out.push({ t: on[k], kind: sc.kinetic?.anim === 'stamp' ? 'hit' : 'pop' }); });
    if (i < scenes.length - 1 && (sc.kinetic?.transition ?? kTr(i)) !== 'cut') out.push({ t: sc.end - .35, kind: 'whoosh' });
  });
  return out;
}
export { clamp };
