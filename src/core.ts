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
export function P(d: string): Path2D { let p = cache.get(d); if (!p) { p = new Path2D(d); if (cache.size > 8000) cache.delete(cache.keys().next().value as string); cache.set(d, p); } return p; }

// =====================================================================
// Mode render: menentukan CARA menggambar (gaya visual) tanpa mengubah aset.
//   flat       = warna blok + outline gelap (gaya asli)
//   whiteboard = sketsa spidol: garis tangan bergores ganda, isi berupa ARSIRAN spidol berwarna cerah
//                (rough.js), garis sedikit "bergetar" seperti animasi gambar tangan
// =====================================================================
import rough from 'roughjs';
export type RenderMode = 'flat' | 'whiteboard' | 'stick' | 'paper';
export const RS = { mode: 'flat' as RenderMode, raw: 0, t: 0, bg: false, cave: false, /** gaya Wayang Bayangan (di atas mode paper) */ wayang: false, /** 0 = semua, 1 = latar, 2 = tokoh, 3 = benda belakang, 4 = benda depan, 5 = cahaya/efek */ layer: 0 as 0 | 1 | 2 | 3 | 4 | 5 };
/** gambar tanpa terpengaruh mode (mis. tangan berwarna di whiteboard) */
export function rawDraw(fn: () => void) { RS.raw++; try { fn(); } finally { RS.raw--; } }
/** papan whiteboard: 'dark' = papan kapur hijau gelap (kapur putih), 'white' = papan putih (spidol hitam + arsiran warna) */
export const WBP = { white: false, ink: '#F2F1EA', board: '#24332C', fill: 'rgba(242,241,234,.6)', bgStroke: '#4A4542' };
/** papan whiteboard; `seed` (plan.vseed) memilih corak papan per video: kapur hijau/biru tua/hitam, putih/krem/abu dingin */
const DARK_B = [['#24332C', '#4A4542'], ['#1F2B3A', '#435064'], ['#26262B', '#4C4A50']];
const WHITE_B = [['#F7F6F1', '#B9B5AD'], ['#F3EDDF', '#BDB29C'], ['#EEF1F4', '#AEB6C0']];
export function setBoard(kind: 'dark' | 'white' | undefined, seed = 0) {
  const k = seed ? (seed >>> 3) % 3 : 0;
  if (kind === 'white') Object.assign(WBP, { white: true, ink: '#262A36', board: WHITE_B[k][0], fill: 'rgba(38,42,54,.5)', bgStroke: WHITE_B[k][1] });
  else Object.assign(WBP, { white: false, ink: '#F2F1EA', board: DARK_B[k][0], fill: 'rgba(242,241,234,.6)', bgStroke: DARK_B[k][1] });
}
function hexRgb(h: string): [number, number, number] | null { const m = /^#([0-9a-f]{6})$/i.exec(h); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
const lum = (c: [number, number, number]) => (.299 * c[0] + .587 * c[1] + .114 * c[2]) / 255;
/** warna pastel → warna spidol (lebih jenuh & tegas) */
const markerCache = new Map<string, string | null>();
export function marker(c: string): string | null {
  const ck = (RS.bg ? 'b' : 'f') + (WBP.white ? 'w' : 'd') + c;
  if (markerCache.has(ck)) return markerCache.get(ck)!;
  const rgb = hexRgb(c); let out: string | null = null;
  if (rgb) {
    const [r, g, b] = rgb.map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, sat = 0; const l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; sat = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    if (l > .88) out = null; // putih/krem terang → papan (tanpa isi)
    else if (l < .3) out = RS.bg ? (WBP.white ? '#8C8A86' : '#5A5550') : WBP.ink;
    else if (RS.mode === 'whiteboard' && !RS.bg && !WBP.white) out = WBP.fill; // semua warna → arsiran kapur putih
    else if (RS.bg) { const s2 = Math.min(.75, sat * .9 + .1), l2 = Math.max(.66, Math.min(.8, l * .95)); out = `hsl(${Math.round(h * 360)},${Math.round(s2 * 100)}%,${Math.round(l2 * 100)}%)`; }
    else { const s2 = Math.min(1, sat * 1.15 + .15), l2 = Math.max(.5, Math.min(.66, l * .86)); out = `hsl(${Math.round(h * 360)},${Math.round(s2 * 100)}%,${Math.round(l2 * 100)}%)`; }
  }
  markerCache.set(ck, out); return out;
}
const SKINS = new Set(['#F5CDB3', '#E9B798', '#D9A27C', '#C48A63', '#A8704B', '#8E5A39', '#E9ECF2', '#CDD2E0', '#F1C7A6']);
const wb = () => RS.mode === 'whiteboard' && RS.raw === 0;
export const isWB = wb;

// ---- rough.js: ubah path SVG jadi sketsa (hasil di-cache agar render tetap cepat) ----
const gen = rough.generator();
type RSet = { kind: 'stroke' | 'sketch' | 'fill'; p: Path2D };
const roughCache = new Map<string, RSet[]>();
function opsToPath(ops: { op: string; data: number[] }[]): Path2D {
  const p = new Path2D();
  for (const o of ops) { const d = o.data; if (o.op === 'move') p.moveTo(d[0], d[1]); else if (o.op === 'bcurveTo') p.bezierCurveTo(d[0], d[1], d[2], d[3], d[4], d[5]); else if (o.op === 'lineTo') p.lineTo(d[0], d[1]); }
  return p;
}
function roughSets(d: string, fill: string | null, stroke: boolean, w: number, seed: number, angle = -41, gap = 0): RSet[] {
  const key = `${seed}|${RS.bg ? 1 : 0}|${WBP.white ? 'w' : 'd'}|${fill ?? ''}|${stroke ? 1 : 0}|${w}|${angle}|${gap}|${d}`;
  let sets: RSet[] | undefined = roughCache.get(key);
  if (!sets) {
    try {
      const dr = gen.path(d, { seed, roughness: 1.15, bowing: 1.1, strokeWidth: w, stroke: stroke ? WBP.ink : 'none', fill: fill ?? undefined,
        fillStyle: 'hachure', hachureAngle: angle, hachureGap: gap || (RS.bg ? 16 : 15), fillWeight: RS.bg ? 3 : 2.6, maxRandomnessOffset: 2.4, curveStepCount: 7 } as any);
      sets = dr.sets.map((st: any) => ({ kind: st.type === 'path' ? 'stroke' : st.type === 'fillSketch' ? 'sketch' : 'fill', p: opsToPath(st.ops) } as RSet));
    } catch { sets = []; }
    if (roughCache.size > 6000) roughCache.delete(roughCache.keys().next().value as string);
    roughCache.set(key, sets!);
  }
  return sets!;
}
function drawRough(ctx: Ctx, sets: RSet[], fill: string | null, w: number) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const st of sets) {
    if (st.kind === 'stroke') { ctx.strokeStyle = RS.bg ? WBP.bgStroke : WBP.ink; ctx.lineWidth = Math.max(2.4, w * (RS.bg ? .5 : .62)); ctx.stroke(st.p); }
    else if (st.kind === 'sketch' && fill) { ctx.strokeStyle = fill; ctx.lineWidth = 3; ctx.stroke(st.p); }
    else if (st.kind === 'fill' && fill) { ctx.fillStyle = fill; ctx.fill(st.p); }
  }
}
const seedNow = () => 1 + (Math.floor(RS.t * 6) % 3); // garis "bergetar" 6×/detik (3 variasi)

/** isi + outline gelap */
const stick = () => RS.mode === 'stick' && RS.raw === 0;
/** stickman: latar = garis abu-abu tipis tanpa isi (kecuali varian purba) */
export const stickLineBg = () => false; // (tidak dipakai lagi)
/** stickman: latar flat TANPA garis tepi (ilustrasi lembut di belakang tokoh) */
const stickSoftBg = () => stick() && RS.bg && !RS.cave;
// ---- Paper cut: tepi guntingan tak rata (rough 'solid'), bayangan kertas, tanpa garis hitam ----
const paper = () => RS.mode === 'paper' && RS.raw === 0;
export const isPaper = paper;
const paperCache = new Map<string, Path2D | null>();
function paperPath(d: string): Path2D | null {
  let p = paperCache.get(d);
  if (p === undefined) {
    try { const dr = gen.path(d, { seed: 5, roughness: .55, bowing: .4, fill: '#000', fillStyle: 'solid', stroke: 'none', maxRandomnessOffset: 1.6, curveStepCount: 9 } as any); const st = dr.sets.find((x: any) => x.type === 'fillPath'); p = st ? opsToPath(st.ops) : null; } catch { p = null; }
    if (paperCache.size > 6000) paperCache.delete(paperCache.keys().next().value as string);
    paperCache.set(d, p);
  }
  return p;
}
const paperCol = new Map<string, string>();
/** warna → warna kertas karton (sedikit redup & hangat) */
function paperColor(c: string): string {
  let o = paperCol.get(c); if (o) return o; const rgb = hexRgb(c);
  if (!rgb) o = c; else { const m = rgb.map((v, i) => Math.round(v * .9 + [26, 18, 6][i])); o = `rgb(${Math.min(255, m[0])},${Math.min(255, m[1])},${Math.min(255, m[2])})`; }
  paperCol.set(c, o); return o;
}
function paperShape(ctx: Ctx, d: string | Path2D, fill: string | null, stroke: boolean | string, w: number) {
  if (fill) {
    const p = typeof d === 'string' ? (paperPath(d) ?? P(d)) : d;
    const pa = ctx.globalAlpha;
    ctx.save(); ctx.translate(5, 7); ctx.globalAlpha = pa * .28; ctx.fillStyle = '#3A2614'; ctx.fill(p); ctx.restore(); // bayangan kertas
    ctx.fillStyle = paperColor(fill); ctx.fill(p);
    ctx.globalAlpha = pa * .45; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke(p); ctx.globalAlpha = pa; // tepi guntingan
    return;
  }
  if (stroke) { const p = typeof d === 'string' ? P(d) : d; const sc = stroke === true ? C.O : stroke; const rgb = hexRgb(sc); ctx.strokeStyle = rgb && lum(rgb) < .3 ? '#3A2E2A' : paperColor(sc); ctx.lineWidth = w * .85; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(p); }
}
// ---------- Wayang: benda gaya lain digambar ulang sebagai kulit tatah (warna wayang + lubang ukiran) ----------
const wyCache = new Map<string, string>();
function anyRgb(c: string): [number, number, number, number] | null {
  const h = hexRgb(c); if (h) return [...h, 1]; const s3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c); if (s3) return [parseInt(s3[1] + s3[1], 16), parseInt(s3[2] + s3[2], 16), parseInt(s3[3] + s3[3], 16), 1];
  const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?/i.exec(c); return m ? [+m[1], +m[2], +m[3], m[4] != null ? +m[4] : 1] : null;
}
/** warna apa pun → warna kulit wayang terdekat (gading, emas, merah, hijau daun, nila, ungu, coklat, hitam) */
export function wyColor(c: string): string {
  let o = wyCache.get(c); if (o) return o; const v = anyRgb(c);
  if (!v) o = c; else {
    const [r, g, b, a] = v.map((x, i) => i < 3 ? x / 255 : x); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, sat = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
    let hue = 0; if (mx !== mn) { hue = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; hue = (hue * 60 + 360) % 360; }
    let hex: string;
    if (l > .86) hex = '#EFE2C4'; else if (l < .2) hex = '#2A1D16';
    else if (sat < .16) hex = l > .6 ? '#C9A97A' : l > .4 ? '#8A6A48' : '#5A3E28';
    else if (hue < 18 || hue >= 330) hex = l > .65 ? '#C8553E' : '#A82E25';
    else if (hue < 68) hex = l > .62 ? '#E2B455' : '#C27E36';
    else if (hue < 170) hex = l > .55 ? '#7E9A44' : '#4E6B34';
    else if (hue < 260) hex = l > .6 ? '#4E78A6' : '#2D4F86';
    else hex = l > .6 ? '#8E4A72' : '#6E2A4E';
    o = a < 1 ? `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})` : hex;
  }
  wyCache.set(c, o); return o;
}
let wyPat: CanvasPattern | null | undefined;
function wyShape(ctx: Ctx, d: string | Path2D, fill: string | null, stroke: boolean | string, w: number) {
  const p = typeof d === 'string' ? P(d) : d;
  if (fill) {
    ctx.fillStyle = wyColor(fill); ctx.fill(p);
    if (wyPat === undefined) { const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(22, 22) : Object.assign(document.createElement('canvas'), { width: 22, height: 22 }); const g = c.getContext('2d'); g.fillStyle = 'rgba(255,232,176,.6)'; g.beginPath(); g.arc(11, 11, 2.6, 0, Math.PI * 2); g.arc(0, 0, 1.8, 0, Math.PI * 2); g.arc(22, 0, 1.8, 0, Math.PI * 2); g.arc(0, 22, 1.8, 0, Math.PI * 2); g.arc(22, 22, 1.8, 0, Math.PI * 2); g.fill(); wyPat = ctx.createPattern(c, 'repeat'); }
    if (wyPat && !/^rgba/.test(ctx.fillStyle as string)) { ctx.fillStyle = wyPat; ctx.fill(p); }
  }
  if (stroke) { ctx.strokeStyle = '#1A0F08'; ctx.lineWidth = Math.max(2.5, w * (fill ? .75 : 1)); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(p); }
}
export function sh(ctx: Ctx, d: string | Path2D, fill: string | null, stroke: boolean | string = true, w = SW) {
  if (wb()) { wbShape(ctx, d, fill, stroke, w); return; }
  if (RS.wayang && RS.mode === 'paper' && !RS.bg) { wyShape(ctx, d, fill, stroke, w); return; }
  if (paper()) { paperShape(ctx, d, fill, stroke, w); return; }
  if (stick()) {
    const p = typeof d === 'string' ? P(d) : d;
    if (stickSoftBg()) { if (fill) { ctx.fillStyle = fill; ctx.fill(p); } else if (stroke) { ctx.strokeStyle = 'rgba(30,40,60,.35)'; ctx.lineWidth = Math.max(3, w * .7); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(p); } return; }
    if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
    if (stroke) { const sc = stroke === true ? '#141414' : stroke; ctx.strokeStyle = sc === C.O ? '#141414' : sc; ctx.lineWidth = sc === C.O || stroke === true ? w * 1.55 : w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(p); }
    return;
  }
  const p = typeof d === 'string' ? P(d) : d;
  if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
  if (stroke) { ctx.strokeStyle = stroke === true ? C.O : stroke; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(p); }
}
function wbShape(ctx: Ctx, d: string | Path2D, fill: string | null, stroke: boolean | string, w: number) {
  const mf = fill ? marker(fill) : null;
  let doStroke = !!stroke; if (typeof stroke === 'string') { const rgb = hexRgb(stroke); if (rgb && lum(rgb) > .85 && w < 16) doStroke = false; } // sorotan tipis diabaikan, garis tebal putih (mis. centang) tetap digambar
  if (typeof d !== 'string') { // Path2D (jarang): isi tipis + garis
    if (mf) { const pa = ctx.globalAlpha; ctx.globalAlpha = pa * .55; ctx.fillStyle = mf; ctx.fill(d); ctx.globalAlpha = pa; }
    if (doStroke) { ctx.strokeStyle = WBP.ink; ctx.lineWidth = Math.max(3, w * .7); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(d); }
    return;
  }
  if (!doStroke) { // detail tanpa garis (pipi, jendela, sorotan): isi spidol polos
    if (mf) { const pa = ctx.globalAlpha; ctx.globalAlpha = pa * .85; ctx.fillStyle = mf; ctx.fill(P(d)); ctx.globalAlpha = pa; }
    return;
  }
  if (mf === WBP.ink) { drawRough(ctx, roughSets(d, WBP.fill, true, w, seedNow(), -41, 5.5), WBP.fill, w); return; } // warna gelap → arsiran kapur rapat
  if (fill && SKINS.has(fill.toUpperCase())) { drawRough(ctx, roughSets(d, null, true, w, seedNow()), null, w); return; } // kulit: tanpa arsiran agar wajah jelas
  // arsiran kapur TIDAK seragam: longgar di seluruh bentuk + rapat di sebagian sisi
  drawRough(ctx, roughSets(d, mf, true, w, seedNow(), -41, 19), mf, w);
  if (mf) { let h = 0; for (let i = 0; i < d.length; i += 7) h = (h * 31 + d.charCodeAt(i)) | 0; const a = (h % 360) * Math.PI / 180, off = ((h >> 3) % 60) - 30;
    ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.rect(off, -1e4, 2e4, 2e4); ctx.rotate(-a); ctx.clip();
    drawRough(ctx, roughSets(d, mf, false, w, seedNow() + 7, -52, 6.5), mf, w); ctx.restore(); }
}
/** isi saja (untuk bayangan/sorotan) */
export function fl(ctx: Ctx, d: string | Path2D, fill: string, alpha = 1) {
  const pa = ctx.globalAlpha;
  if (stickLineBg()) return;
  if (wb()) { // bayangan → arsiran silang warna spidol lebih gelap
    const rgb = hexRgb(fill); if (rgb && lum(rgb) > .86) return; const mf = marker(fill); if (!mf) return;
    if (typeof d === 'string') { ctx.globalAlpha = pa * .55; drawRough(ctx, roughSets(d, mf, false, 3, seedNow(), 45, 9), mf, 3); ctx.globalAlpha = pa; }
    return;
  }
  ctx.globalAlpha = pa * alpha; ctx.fillStyle = fill; ctx.fill(typeof d === 'string' ? P(d) : d); ctx.globalAlpha = pa;
}
/** latar penuh (mengikuti mode) */
export function bgFill(ctx: Ctx, col: string): string { return wb() ? WBP.board : stickLineBg() ? '#F7F6F1' : col; }
const rrD = (x: number, y: number, w: number, h: number, r: number) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); return `M${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} L${x + r},${y + h} Q${x},${y + h} ${x},${y + h - r} L${x},${y + r} Q${x},${y} ${x + r},${y}Z`; };
const ellD = (x: number, y: number, rx: number, ry: number) => `M${x - rx},${y} C${x - rx},${y - ry * .552} ${x - rx * .552},${y - ry} ${x},${y - ry} C${x + rx * .552},${y - ry} ${x + rx},${y - ry * .552} ${x + rx},${y} C${x + rx},${y + ry * .552} ${x + rx * .552},${y + ry} ${x},${y + ry} C${x - rx * .552},${y + ry} ${x - rx},${y + ry * .552} ${x - rx},${y}Z`;
export function rr(x: number, y: number, w: number, h: number, r: number): Path2D { const p = new Path2D(); (p as any).roundRect ? (p as any).roundRect(x, y, w, h, r) : p.rect(x, y, w, h); return p; }
export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, stroke: boolean | string = true, lw = SW) { sh(ctx, wb() ? rrD(x, y, w, h, r) : rr(x, y, w, h, r), fill, stroke, lw); }
export function circ(ctx: Ctx, x: number, y: number, r: number, fill: string | null, stroke: boolean | string = true, w = SW) { if (wb()) { sh(ctx, ellD(x, y, Math.max(.01, r), Math.max(.01, r)), fill, stroke, w); return; } const p = new Path2D(); p.arc(x, y, Math.max(.01, r), 0, Math.PI * 2); sh(ctx, p, fill, stroke, w); }
export function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | null, stroke: boolean | string = true, rot = 0, w = SW) { if (wb() && !rot) { sh(ctx, ellD(x, y, Math.max(.01, rx), Math.max(.01, ry)), fill, stroke, w); return; } const p = new Path2D(); p.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), rot, 0, Math.PI * 2); sh(ctx, p, fill, stroke, w); }
export function line(ctx: Ctx, d: string, w = SW, col = C.O) { sh(ctx, d, null, col, w); }
/** garis sorot putih */
export function hl(ctx: Ctx, d: string, w = 7, col = C.white, a = .9) { const pa = ctx.globalAlpha; ctx.globalAlpha = pa * a; line(ctx, d, w, col); ctx.globalAlpha = pa; }
export function withT(ctx: Ctx, x: number, y: number, rot: number, s: number, fn: () => void, sx = 1, sy = 1) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot * Math.PI / 180); ctx.scale(s * sx, s * sy); fn(); ctx.restore();
}
/** pipa/tabung tebal ber-outline (lengan, gagang, batang) */
export function tube(ctx: Ctx, d: string, col: string, w: number) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (wb()) {
    const mf = marker(col);
    ctx.strokeStyle = WBP.ink; ctx.lineWidth = w + 6; ctx.stroke(P(d));
    ctx.strokeStyle = WBP.board; ctx.lineWidth = w; ctx.stroke(P(d));
    if (mf) { ctx.strokeStyle = markerHatch(ctx, mf); ctx.lineWidth = w - 4; ctx.stroke(P(d)); }
    return;
  }
  if (stickLineBg()) { ctx.strokeStyle = '#B9B6AE'; ctx.lineWidth = 4; ctx.stroke(P(d)); return; }
  if (paper()) { const pa = ctx.globalAlpha; ctx.save(); ctx.translate(5, 7); ctx.globalAlpha = pa * .28; ctx.strokeStyle = '#3A2614'; ctx.lineWidth = w; ctx.stroke(P(d)); ctx.restore(); ctx.strokeStyle = paperColor(col); ctx.lineWidth = w; ctx.stroke(P(d)); return; }
  ctx.strokeStyle = stick() ? '#141414' : C.O; ctx.lineWidth = w + SW * (stick() ? 3 : 2); ctx.stroke(P(d));
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(P(d));
}
const hatchCache = new Map<string, CanvasPattern | string>();
function markerHatch(ctx: Ctx, col: string): CanvasPattern | string {
  let p = hatchCache.get(col); if (p) return p;
  try { const c = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(12, 12) : Object.assign(document.createElement('canvas'), { width: 12, height: 12 })) as any; const g = c.getContext('2d'); g.strokeStyle = col; g.lineWidth = 3.4; g.lineCap = 'round'; for (const o of [-12, 0, 12]) { g.beginPath(); g.moveTo(o - 2, 14); g.lineTo(o + 14, -2); g.stroke(); } p = ctx.createPattern(c, 'repeat') ?? col; } catch { p = col; }
  hatchCache.set(col, p); return p;
}
export function sparkle(ctx: Ctx, x: number, y: number, s: number, col = C.white) { withT(ctx, x, y, 0, s, () => sh(ctx, 'M0,-14 Q2,-2 14,0 Q2,2 0,14 Q-2,2 -14,0 Q-2,-2 0,-14Z', col, false)); }
export function glyph(ctx: Ctx, ch: string, col: string, size = 300, outline = true) {
  ctx.font = `900 ${size}px "Arial Black", Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (wb()) { ctx.fillStyle = marker(col) ?? '#fff'; ctx.fillText(ch, 0, size * .03); ctx.lineWidth = 6; ctx.strokeStyle = WBP.ink; ctx.strokeText(ch, 0, size * .03); return; }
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
