/**
 * Kinetic Typography: kalimat naskah tampil sebagai teks besar yang muncul kata demi kata
 * sinkron dengan suara; kata kunci ditonjolkan (besar, beda font & warna, stabilo/garis bawah).
 */
import { Ctx, clamp, lerp, easeIO, easeOut, easeBack, seg } from './core';

export const K_ANIMS = ['pop', 'slide', 'type', 'stamp', 'wave'] as const;
export type KAnim = typeof K_ANIMS[number];
export const K_THEMES = ['dark', 'yellow', 'pink', 'blue', 'green', 'cream', 'red', 'purple'] as const;
export type KTheme = typeof K_THEMES[number];
export const K_TRANS = ['zoom', 'slide', 'rotate', 'cut'] as const;
export type KTrans = typeof K_TRANS[number];
export interface KineticSpec { emphasis?: string[]; anim?: KAnim; theme?: KTheme; transition?: KTrans; /** 0–2 ikon pendukung (nama benda pustaka) */ icons?: string[]; /** arsiran pada kata penekanan */ hatch?: boolean; }
export type IconDrawer = (ctx: Ctx, name: string, t: number) => void;

const THEME: Record<KTheme, { bg: string; bg2: string; text: string; acc: string; acc2: string }> = {
  dark: { bg: '#15172B', bg2: '#23264A', text: '#FFFFFF', acc: '#FFC93C', acc2: '#FF5D73' },
  yellow: { bg: '#FFC93C', bg2: '#FFB703', text: '#15172B', acc: '#E63946', acc2: '#FFFFFF' },
  pink: { bg: '#FF7AA2', bg2: '#FF5D8F', text: '#FFFFFF', acc: '#15172B', acc2: '#FFE066' },
  blue: { bg: '#2F6FDB', bg2: '#2558B5', text: '#FFFFFF', acc: '#FFE066', acc2: '#7CF0C8' },
  green: { bg: '#1E9E73', bg2: '#17805D', text: '#FFFFFF', acc: '#FFE066', acc2: '#15172B' },
  cream: { bg: '#FFF4E0', bg2: '#FFE7C2', text: '#15172B', acc: '#E8483B', acc2: '#2F6FDB' },
  red: { bg: '#E63946', bg2: '#C92A37', text: '#FFFFFF', acc: '#FFE066', acc2: '#15172B' },
  purple: { bg: '#6C3FD1', bg2: '#5630AE', text: '#FFFFFF', acc: '#7CF0C8', acc2: '#FFC93C' },
};
const EMPH_FONTS = ['400 {s}px "Anton", "Bebas Neue", Impact, sans-serif', '400 {s}px "Pacifico", "Brush Script MT", cursive', '400 {s}px "Permanent Marker", "Comic Sans MS", cursive', '700 {s}px "Fredoka", "Poppins", sans-serif', '400 {s}px "Bebas Neue", "Anton", Impact, sans-serif'];
const BASE_FONT = '800 {s}px "Poppins", "Segoe UI", system-ui, sans-serif';

interface Word { fx?: 'hatch' | 'outline' | 'box'; text: string; emph: boolean; t: number; font: string; size: number; w: number; x: number; y: number; col: string; }
interface Layout { words: Word[]; lines: number; }
const cache = new WeakMap<object, Layout>();
const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const spoken = (w: string) => Math.max(2, w.replace(/[^\p{L}\p{N}]/gu, '').length + (/\d/.test(w) ? 6 : 0));

function layout(ctx: Ctx, key: object, text: string, start: number, end: number, spec: KineticSpec, W: number, H: number, idx: number): Layout {
  let L = cache.get(key); if (L) return L;
  const th = THEME[spec.theme ?? 'dark']; const raw = text.split(/\s+/).filter(Boolean);
  const emphSet = new Set((spec.emphasis ?? []).flatMap(e => e.split(/\s+/)).map(norm).filter(Boolean));
  if (!emphSet.size && raw.length) emphSet.add(norm(raw.slice().sort((a, b) => spoken(b) - spoken(a))[0]));
  // waktu tiap kata: proporsional panjang ucapan di dalam kalimat
  const voStart = start + .05, span = Math.max(.6, end - start - .35); const tot = raw.reduce((a, w) => a + spoken(w) + 1, 0); let acc = 0;
  const chars = Math.max(8, raw.join(' ').length); const base = Math.round(clamp((W < H ? 4400 : 3600) / chars * (W / 1080), W < H ? 84 : 64, W < H ? 170 : 130));
  const words: Word[] = raw.map((w, i) => { const emph = emphSet.has(norm(w)); const tt = voStart + span * acc / tot; acc += spoken(w) + 1;
    const font = emph ? EMPH_FONTS[(idx + i) % EMPH_FONTS.length] : BASE_FONT; const size = emph ? base * 1.75 : base;
    ctx.font = font.replace('{s}', String(size)); return { text: w, emph, t: tt - .06, font, size, w: ctx.measureText(w).width, x: 0, y: 0, col: emph ? (i % 2 ? th.acc2 : th.acc) : th.text }; });
  // susun baris: kata penting di baris sendiri
  const maxW = W * .84; const lines: Word[][] = []; let cur: Word[] = []; let cw = 0; const gap = base * .28;
  for (const w of words) {
    if (w.emph) { if (cur.length) lines.push(cur); const sc = Math.min(1, maxW / w.w); w.size *= sc; w.w *= sc; lines.push([w]); cur = []; cw = 0; continue; }
    if (cw + w.w + (cur.length ? gap : 0) > maxW && cur.length) { lines.push(cur); cur = []; cw = 0; }
    cur.push(w); cw += w.w + (cur.length > 1 ? gap : 0);
  }
  if (cur.length) lines.push(cur);
  // variasi gaya per kata (tidak semua): arsiran, garis tepi saja, kotak sorot
  let hatched = false; words.forEach((w, i) => { const hsh = (w.text.length * 7 + i * 13 + idx * 5) % 10;
    if (w.emph && spec.hatch && !hatched) { w.fx = 'hatch'; hatched = true; }
    else if (!w.emph && w.text.length > 3 && hsh === 3) w.fx = 'outline';
    else if (!w.emph && w.text.length > 3 && hsh === 7) w.fx = 'box'; });
  const lh = (l: Word[]) => Math.max(...l.map(w => w.size)) * 1.12; const total = lines.reduce((a, l) => a + lh(l), 0); let y = H * .5 - total / 2;
  for (const l of lines) { const h = lh(l); const lw = l.reduce((a, w) => a + w.w, 0) + gap * (l.length - 1); let x = W / 2 - lw / 2; for (const w of l) { w.x = x + w.w / 2; w.y = y + h / 2; x += w.w + gap; } y += h; }
  L = { words, lines: lines.length }; cache.set(key, L); return L;
}

/** latar berwarna + hiasan bergerak halus */
function drawBackdrop(ctx: Ctx, W: number, H: number, theme: KTheme, t: number, idx: number) {
  const th = THEME[theme]; ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = .5;
  if (idx % 3 === 0) { ctx.strokeStyle = th.bg2; ctx.lineWidth = 40; for (let i = -6; i < 12; i++) { const o = ((t * 40) % 160); ctx.beginPath(); ctx.moveTo(i * 160 + o - H, 0); ctx.lineTo(i * 160 + o, H); ctx.stroke(); } }
  else if (idx % 3 === 1) { ctx.fillStyle = th.bg2; for (let i = 0; i < 7; i++) { const x = W * ((i * .37 + .1) % 1) + Math.sin(t * .6 + i) * 40, y = H * ((i * .53 + .15) % 1) + Math.cos(t * .5 + i) * 50; ctx.beginPath(); ctx.arc(x, y, 60 + (i % 3) * 50, 0, Math.PI * 2); ctx.fill(); } }
  else { ctx.strokeStyle = th.bg2; ctx.lineWidth = 26; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(W / 2, H / 2, (H * .18 + i * H * .16 + t * 30) % (H * .8), 0, Math.PI * 2); ctx.stroke(); } }
  ctx.restore();
}

function drawWord(ctx: Ctx, w: Word, t: number, anim: KAnim, th: typeof THEME['dark']) {
  const lt = t - w.t; if (lt < 0) return;
  ctx.save(); ctx.font = w.font.replace('{s}', String(Math.round(w.size))); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let sx = 1, dy = 0, alpha = 1, rot = 0; let text = w.text;
  switch (anim) {
    case 'pop': sx = easeBack(seg(lt, 0, .28)); break;
    case 'slide': dy = (1 - easeOut(seg(lt, 0, .3))) * w.size * .8; alpha = seg(lt, 0, .2); break;
    case 'type': text = w.text.slice(0, Math.max(1, Math.ceil(w.text.length * seg(lt, 0, Math.min(.35, w.text.length * .04))))); break;
    case 'stamp': { const k = seg(lt, 0, .18); sx = lerp(2.2, 1, easeIO(k)); alpha = k; rot = (1 - k) * -8; break; }
    case 'wave': dy = Math.sin(t * 5 + w.x * .01) * w.size * .06 + (1 - easeOut(seg(lt, 0, .3))) * w.size * .5; alpha = seg(lt, 0, .2); break;
  }
  if (w.emph) { sx *= 1 + .06 * Math.max(0, 1 - lt / .6) * Math.sin(lt * 18); }
  ctx.globalAlpha *= alpha; ctx.translate(w.x, w.y + dy); ctx.rotate(rot * Math.PI / 180); ctx.scale(sx, sx);
  if (w.emph) { // stabilo di belakang + garis bawah tergambar
    const k = easeOut(seg(lt, .15, .5)); ctx.save(); ctx.globalAlpha *= .9; ctx.fillStyle = w.col === th.acc ? th.acc2 : th.acc; ctx.globalAlpha *= .35;
    ctx.fillRect(-w.w / 2 - w.size * .1, -w.size * .05, (w.w + w.size * .2) * k, w.size * .42); ctx.restore();
  }
  ctx.lineJoin = 'round';
  if (w.fx === 'box') { const k = easeOut(seg(lt, 0, .25)); ctx.save(); ctx.fillStyle = th.acc; ctx.rotate(-.03); const pw = (w.w + w.size * .4) * k; ctx.beginPath(); (ctx as any).roundRect(-w.w / 2 - w.size * .2, -w.size * .55, pw, w.size * 1.05, w.size * .2); ctx.fill(); ctx.restore(); }
  if (w.fx === 'hatch' || w.fx === 'outline') {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillText(text, w.size * .05, w.size * .07);
    if (w.fx === 'hatch') { ctx.fillStyle = hatchPattern(ctx, w.col, Math.max(6, w.size * .07)) ?? w.col; ctx.fillText(text, 0, 0); }
    ctx.strokeStyle = w.col; ctx.lineWidth = Math.max(3, w.size * .045); ctx.strokeText(text, 0, 0);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillText(text, w.size * .04, w.size * .06);
    ctx.fillStyle = w.fx === 'box' ? th.bg : w.col; ctx.fillText(text, 0, 0);
  }
  if (w.emph) { const k = easeOut(seg(lt, .25, .6)); ctx.strokeStyle = w.col; ctx.lineWidth = w.size * .06; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w.w / 2, w.size * .5); ctx.quadraticCurveTo(0, w.size * .58, -w.w / 2 + w.w * k, w.size * .48); ctx.stroke(); }
  ctx.restore();
}

const hatchCache = new Map<string, CanvasPattern | null>();
/** pola arsiran miring */
function hatchPattern(ctx: Ctx, col: string, gap: number): CanvasPattern | null {
  const g = Math.round(gap); const key = col + g; if (hatchCache.has(key)) return hatchCache.get(key)!;
  const n = g * 2; const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(n, n) : Object.assign(document.createElement('canvas'), { width: n, height: n });
  const x = c.getContext('2d'); x.strokeStyle = col; x.lineWidth = g * .55; x.lineCap = 'square';
  for (const o of [-n, 0, n]) { x.beginPath(); x.moveTo(o, n); x.lineTo(o + n, 0); x.stroke(); }
  const p = ctx.createPattern(c, 'repeat'); hatchCache.set(key, p); return p;
}
/** ikon kecil melayang di sudut-sudut (selalu ada di setiap frame) */
function cornerIcons(ctx: Ctx, names: string[], W: number, H: number, tt: number, t0: number, drawIcon: IconDrawer, j: number) {
  const P: [number, number][] = W < H ? [[.15, .1], [.86, .13], [.12, .9], [.88, .87]] : [[.08, .15], [.93, .18], [.07, .85], [.92, .83]];
  const size = Math.min(W, H) * .15;
  P.forEach(([px, py], n) => {
    const name = names[(n + j) % names.length]; const k = easeBack(seg(tt, t0 + .15 + n * .12, t0 + .5 + n * .12)); if (k <= 0) return;
    ctx.save(); ctx.translate(W * px + Math.sin(tt * 1.3 + n) * 10, H * py + Math.cos(tt * 1.1 + n * 2) * 12); ctx.rotate(Math.sin(tt * .9 + n) * .18 + (n % 2 ? .15 : -.15)); const sc = size / 420 * k; ctx.scale(sc, sc);
    ctx.globalAlpha *= .92; drawIcon(ctx, name, tt); ctx.restore();
  });
}
export interface KScene { start: number; end: number; text?: string; kinetic?: KineticSpec; }
/** Gambar satu frame kinetic typography. */
export function renderKinetic(ctx: Ctx, scenes: KScene[], t: number, W: number, H: number, duration: number, drawIcon?: IconDrawer) {
  let i = scenes.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < (scenes[0]?.start ?? 0) ? 0 : scenes.length - 1;
  const draw = (j: number, tt: number) => {
    const sc = scenes[j]; const spec = sc.kinetic ?? {}; const theme = spec.theme ?? (K_THEMES[j % K_THEMES.length]); const th = THEME[theme];
    drawBackdrop(ctx, W, H, theme, tt, j);
    const L = layout(ctx, sc, sc.text ?? '', sc.start, sc.end, { ...spec, theme }, W, H, j);
    if (drawIcon && spec.icons?.length) cornerIcons(ctx, spec.icons.length > 2 ? spec.icons.slice(2) : spec.icons, W, H, tt, sc.start, drawIcon, j);
    for (const w of L.words) drawWord(ctx, w, tt, spec.anim ?? K_ANIMS[j % K_ANIMS.length], th);
    // ikon pendukung: di atas & di bawah blok teks, muncul bersama kata kunci, melayang halus
    if (drawIcon && spec.icons?.length && L.words.length) {
      const top = Math.min(...L.words.map(w => w.y - w.size * .6)), bot = Math.max(...L.words.map(w => w.y + w.size * .6));
      const eW = L.words.find(w => w.emph) ?? L.words[0]; const tA = eW.t;
      const slots: [number, number, number][] = [[W * .5, top - Math.min(W * .22, top * .55), Math.min(W * .32, top * .9)], [W * .5, bot + Math.min(W * .22, (H - bot) * .5), Math.min(W * .32, (H - bot) * .9)]];
      spec.icons.slice(0, 2).forEach((name, n) => {
        const [x, y, size] = slots[n]; if (size < 40) return; const k = easeBack(seg(tt, tA + n * .35, tA + n * .35 + .35)); if (k <= 0) return;
        ctx.save(); ctx.translate(x, y + Math.sin(tt * 2.2 + n) * size * .04); ctx.rotate(Math.sin(tt * 1.6 + n) * .05); const sc = size / 420 * k; ctx.scale(sc, sc);
        ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(10, 230, 170, 26, 0, 0, Math.PI * 2); ctx.fill();
        drawIcon(ctx, name, tt); ctx.restore();
      });
    }
  };
  const cur = scenes[i], next = scenes[i + 1]; const tr = (cur.kinetic?.transition) ?? K_TRANS[i % 3]; const TR = .35;
  const out = next && tr !== 'cut' ? easeIO(seg(t, cur.end - TR, cur.end)) : 0;
  const prev = scenes[i - 1]; const ptr = prev ? (prev.kinetic?.transition ?? K_TRANS[(i - 1) % 3]) : 'cut'; const inn = prev && ptr !== 'cut' ? 1 - easeIO(seg(t, cur.start, cur.start + TR)) : 0;
  ctx.save();
  const apply = (k: number, dir: 1 | -1, kind: KTrans) => {
    if (k <= 0) return;
    if (kind === 'zoom') { const s = dir > 0 ? 1 + k * 2.5 : 1 - k * .6; ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2); }
    else if (kind === 'slide') ctx.translate(dir * -k * W, 0);
    else if (kind === 'rotate') { ctx.translate(W / 2, H / 2); ctx.rotate(dir * k * Math.PI / 2); ctx.scale(1 - k * .3, 1 - k * .3); ctx.translate(-W / 2, -H / 2); }
  };
  if (out > 0) apply(out, 1, tr); else if (inn > 0) apply(inn, -1, ptr);
  draw(i, t); ctx.restore();
  if (out > 0 && tr === 'zoom') { ctx.save(); ctx.globalAlpha = out; ctx.fillStyle = THEME[(scenes[i + 1].kinetic?.theme) ?? K_THEMES[(i + 1) % K_THEMES.length]].bg; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  const fe = seg(t, duration - .5, duration); if (fe > 0) { ctx.save(); ctx.globalAlpha = fe; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}
export { clamp };
