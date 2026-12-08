// @ts-nocheck
// Diadaptasi dari Lemo-Opuscar (styles/gilded-illumination/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// lib.js + world.js + film.js demo digabung dalam satu fungsi make() (dibuat malas saat gaya dipilih).
/** teks yang diganti sutradara Motion: judul & penutup (plakat emas di kartu akhir), subtitle (gulungan vellum) */
export const OVR = { title: '', end: [], sub: null, vert: false };
export function make() {
// 借来的光 Borrowed Light. Shared drawing kit: math, pigments, gold leaf laid in squares (texture + vector
// seams + per-square tone) and its glint mask, flat-paint helpers (ink outline, inner rim shade, white-lead strokes and dots).
// Everything is Canvas 2D and procedural; render(t) depends only on t.

const W = 1920, H = 1080;
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d', { willReadFrequently: true });

// ---------------------------------------------------------------- math
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eo = t => 1 - Math.pow(1 - clamp(t), 3), ei = t => Math.pow(clamp(t), 3);
const eo2 = t => 1 - Math.pow(1 - clamp(t), 2);
const popS = (x, k = 1) => x <= 0 ? 0 : 1 - Math.exp(-x * 10 / k) * Math.cos(x * 15 / k); // springy 0→1
const TAU = Math.PI * 2;
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function h2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o = 5) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; a *= .5; } return s; }
function vnT(x, y, p) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), m = k => ((k % p) + p) % p;
  const a = h2(m(xi), m(yi)), b = h2(m(xi + 1), m(yi)), c = h2(m(xi), m(yi + 1)), d = h2(m(xi + 1), m(yi + 1)); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbmT(x, y, p, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vnT(x, y, p); x *= 2; y *= 2; p *= 2; a *= .5; } return s; }
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
function monotone(keys) {
  const n = keys.length, xs = keys.map(k => k[0]), ys = keys.map(k => k[1]); if (n === 1) return () => ys[0];
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; } }
  return t => { if (t <= xs[0]) return ys[0]; if (t >= xs[n - 1]) return ys[n - 1]; let i = 0; while (t > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (t - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1]; };
}
function track(keys) { const dim = keys[0][1].length, fs = []; for (let j = 0; j < dim; j++) fs.push(monotone(keys.map(k => [k[0], k[1][j]]))); return t => fs.map(f => f(t)); }

// ---------------------------------------------------------------- pigments (no large ochre: anything yellow on screen is real leaf)
const LAPIS = '#1f3f9a', LAPIS_D = '#132a6e', LAPIS_L = '#4f74c8', ULTRA = '#22379a', ULTRA_D = '#141f66', ULTRA_V = '#2a2a8c',
  VERM = '#c8321f', VERM_D = '#8e1e12', VERM_L = '#e8603e',
  VERD = '#2f6b3a', VERD_D = '#1d4626', VERD_L = '#5f9a52', VERDI = '#3f8f7a', VERDI_D = '#25604f',
  INK = '#2a1a10', GALL = '#3b2416', ROSE = '#d97a8a', ROSE_D = '#a34a5c',
  WHITE = '#fbf6ea', BOLE = '#a8452c', OCHRE = '#d39a45', OCHRE_D = '#9a6424', OCHRE_L = '#e8bd72',
  AZUR = '#3d7fa6', AZUR_D = '#285a7c', AZUR_L = '#6aa3c2', ASH = '#8d929c', ASH_D = '#666a74',
  LILAC = '#a596c4', LILAC_D = '#6c5d92', LILAC_L = '#d6cdea',
  WOOD = '#6e4424', WOOD_D = '#4a2c15', VELL = '#efe2c4';
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const mixHex = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const c = [16, 8, 0].map(s => Math.round(lerp((A >> s) & 255, (B >> s) & 255, t))); return `rgb(${c[0]},${c[1]},${c[2]})`; };

// ---------------------------------------------------------------- line weight follows the camera (never a hairline in wide shots)
// screen width of a 2.4-unit ink line ≈ 4.0 · z^0.38 px  →  2.8 px at the whole picture, 4.3 px at z 1.2, 6.2 px at z 3.2
let LWK = 1, LWH = 1, ZOOM = 1;
function setZoom(z) { ZOOM = z; LWK = 1.667 * Math.pow(z, -.62); LWH = Math.pow(LWK, .7); }
function ink(g, path, w = 2.4, col = INK) { g.strokeStyle = col; g.lineWidth = w * LWK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(path); }

// ---------------------------------------------------------------- textures
let GOLDC, GOLDF, GOLDFF, SPKC, GRAINC;
function makeGold() {   // gold leaf body: mottle and burnish streaks; 1 texel = 2 world units, period 1200 (seams are vector, see leafSeams)
  const w = 600, h = 600, c = cnv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = fbmT(x / 600 * 24, y / 600 * 24, 24), m = vnT(x / 600 * 240, y / 600 * 240, 240), st = vnT(x / 600 * 8, y / 600 * 60, 8);
    const v = .7 + .36 * (n - .5) + .1 * (m - .5) + .08 * (st - .5);
    const i = (y * w + x) * 4; d[i] = clamp(214 * v + 40, 0, 255); d[i + 1] = clamp(164 * v + 20, 0, 255); d[i + 2] = clamp(62 * v + 4, 0, 255); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
function makeGoldFine(s, seed, k) {   // fine overlay for close-ups: crinkles of the beaten leaf, pinholes, burnish scratches (transparent elsewhere)
  const c = cnv(s, s), g = c.getContext('2d'), im = g.createImageData(s, s), d = im.data, R = mulberry(seed), P = s / 16;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const n = fbmT(x / P, y / P, 16, 4), m = fbmT(x / P * 2 + 3, y / P * .7, 32, 3);
    const crink = Math.abs(Math.sin(n * 26 * k)), cr2 = Math.abs(Math.sin(m * 19 * k));
    let a = 0, col = 0;
    if (crink < .05) { a = .38 * (1 - crink / .05); col = 0; } else if (cr2 < .035) { a = .26 * (1 - cr2 / .035); col = 1; }
    const r = R(); if (r < .0025) { a = .55; col = 0; } else if (r > .996) { a = .5; col = 1; }
    const i = (y * s + x) * 4;
    if (col) { d[i] = 255; d[i + 1] = 246; d[i + 2] = 205; } else { d[i] = 96; d[i + 1] = 56; d[i + 2] = 10; }
    d[i + 3] = 255 * a;
  }
  g.putImageData(im, 0, 0); return c;
}
function makeSpk() {    // tileable fine specks for gold and vellum
  const s = 256, c = cnv(s, s), g = c.getContext('2d'), im = g.createImageData(s, s), d = im.data, R = mulberry(91);
  for (let i = 0; i < s * s; i++) { const r = R(); const v = r < .04 ? 255 : r > .96 ? 0 : 128; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = v === 128 ? 0 : 70; }
  g.putImageData(im, 0, 0); return c;
}
function makeGrain() {  // tileable pigment granules: ground ultramarine is a coarse powder, it reads as grain, never as gloss
  const s = 512, c = cnv(s, s), g = c.getContext('2d'), im = g.createImageData(s, s), d = im.data, R = mulberry(5);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const n = vnT(x / 8, y / 8, 64), m = vnT(x / 2.2, y / 2.2, 232.7 | 0), r = R();
    let v = 128 + 70 * (n - .5) + 40 * (m - .5) + (r < .05 ? 70 : r > .95 ? -70 : 0);
    const i = (y * s + x) * 4; d[i] = d[i + 1] = d[i + 2] = clamp(v, 0, 255); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}

// ---------------------------------------------------------------- the leaf grid: squares of 100 units laid in rows, each row shifted
// The same grid drives the vector seams, the per-square tone and (in film.js) the per-square response to light.
const LS = 100;
const rowOff = j => h2(j, 77) * LS;
const leafTilt = (i, j) => h2(i * 7 + 3, j * 13 + 5) * TAU;        // the square's tilt: which way it throws the light
const leafTone = (i, j) => h2(i * 11 + 1, j * 5 + 9);               // laid a little brighter or darker

// ---------------------------------------------------------------- gold leaf and the glint mask
let MK = null;   // {g, pre, col}: where gold silhouettes are also written (light reaches only these). col '#fff' world leaf, '#f00' screen leaf
let DIM = 0;     // 0 = gold at rest, 1 = night (dark gold)
let GP = [];     // gold points this frame: {x, y, r, k} in world units (for star flashes)
function goldPat(g) { if (!g.__gp) { g.__gp = g.createPattern(GOLDC, 'repeat'); g.__gp.setTransform(new DOMMatrix().scale(2)); g.__sp = g.createPattern(SPKC, 'repeat');
  g.__gf = g.createPattern(GOLDF, 'repeat'); g.__gf.setTransform(new DOMMatrix().scale(.25)); g.__gff = g.createPattern(GOLDFF, 'repeat'); g.__gff.setTransform(new DOMMatrix().scale(.05)); } return g.__gp; }
function maskPath(g, path, rule) { if (!MK) return; MK.g.setTransform(MK.pre.multiply(g.getTransform())); MK.g.fillStyle = MK.col || '#fff'; MK.g.fill(path, rule || 'nonzero'); }
function maskStroke(g, path, lw) { if (!MK) return; MK.g.setTransform(MK.pre.multiply(g.getTransform())); MK.g.strokeStyle = MK.col || '#fff'; MK.g.lineWidth = lw; MK.g.lineCap = 'round'; MK.g.lineJoin = 'round'; MK.g.stroke(path); }
function maskErase(g, path) { if (!MK) return; MK.g.save(); MK.g.setTransform(MK.pre.multiply(g.getTransform())); MK.g.globalCompositeOperation = 'destination-out'; MK.g.fillStyle = '#000'; MK.g.fill(path); MK.g.restore(); }
function gpush(x, y, r, k = 1) { GP.push({ x, y, r, k }); }

// squares, seams and bole inside box (current user space = leaf space)
function leafSquares(g, box, d, scale = 1) {
  const S = LS * scale, x0 = box[0] - 2, y0 = box[1] - 2, x1 = box[0] + box[2] + 2, y1 = box[1] + box[3] + 2;
  const j0 = Math.floor(y0 / S), j1 = Math.floor(y1 / S), px = g.getTransform().a ? 1 / Math.hypot(g.getTransform().a, g.getTransform().b) : 1;
  const amp = .045 + .05 * d;
  for (let j = j0; j <= j1; j++) {
    const oy = j * S, ox = rowOff(j) * scale, i0 = Math.floor((x0 + ox) / S), i1 = Math.floor((x1 + ox) / S);
    for (let i = i0; i <= i1; i++) {
      const sx = i * S - ox, tone = leafTone(i, j) - .5;
      g.fillStyle = tone > 0 ? `rgba(255,236,170,${(tone * 2 * amp).toFixed(3)})` : `rgba(70,38,4,${(-tone * 2.4 * amp).toFixed(3)})`;
      g.fillRect(sx, oy, S, S);
      // a soft burnish within the square, along its tilt
      const th = leafTilt(i, j), cxs = sx + S / 2, cys = oy + S / 2, gr = g.createLinearGradient(cxs - Math.cos(th) * S * .6, cys - Math.sin(th) * S * .6, cxs + Math.cos(th) * S * .6, cys + Math.sin(th) * S * .6);
      gr.addColorStop(0, 'rgba(255,244,200,0)'); gr.addColorStop(.55, `rgba(255,244,200,${(.07 * (1 - .6 * d)).toFixed(3)})`); gr.addColorStop(1, 'rgba(80,44,4,.06)');
      g.fillStyle = gr; g.fillRect(sx, oy, S, S);
      // bole showing where the leaf broke at a corner (one square in four)
      if (h2(i * 3 + 7, j * 17 + 2) < .15) { const R = mulberry(i * 131 + j * 977), bx = sx + (R() < .5 ? 0 : S), by = oy + (R() < .5 ? 0 : S); void 0;
        g.fillStyle = `rgba(122,44,24,${(.42 + .2 * d).toFixed(2)})`; g.beginPath();
        for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, r = S * (.035 + R() * .05); k ? g.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r) : g.moveTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); } g.fill(); }
    }
  }
  // seams: a dark line, and beside it the brighter ridge of the overlapping leaf
  const sw = Math.max(Math.min(.7 * scale, 6 * px), 1.1 * px), so = Math.max(Math.min(1.2 * scale, 9 * px), 1.6 * px);
  g.lineCap = 'butt';
  for (const pass of [0, 1]) {
    g.strokeStyle = pass ? `rgba(255,240,190,${(.4 * (1 - .55 * d)).toFixed(2)})` : `rgba(88,48,6,${(.62).toFixed(2)})`; g.lineWidth = pass ? sw * .8 : sw;
    g.beginPath();
    for (let j = j0; j <= j1 + 1; j++) { const y = j * S + (pass ? so : 0); g.moveTo(x0, y); g.lineTo(x1, y); }
    for (let j = j0; j <= j1; j++) { const oy = j * S, ox = rowOff(j) * scale, i0 = Math.floor((x0 + ox) / S), i1 = Math.floor((x1 + ox) / S);
      for (let i = i0; i <= i1 + 1; i++) { const x = i * S - ox + (pass ? so : 0); g.moveTo(x, oy); g.lineTo(x, oy + S); } }
    g.stroke();
  }
}
// leaf(): fill a path with gold leaf. o.dim overrides DIM; o.rule; o.lw ink width; o.rimW inner rim; o.nomask; o.scale leaf-grid scale
function leaf(g, path, box, o = {}) {
  const d = o.dim ?? DIM;
  g.save(); g.clip(path, o.rule || 'nonzero');
  g.fillStyle = goldPat(g); g.fillRect(box[0] - 2, box[1] - 2, box[2] + 4, box[3] + 4);
  leafSquares(g, box, d, o.scale || 1);
  const sc = Math.hypot(g.getTransform().a, g.getTransform().b);   // device px per unit: fine crinkles only when they can be seen
  const fa = ss((Math.log(sc) - Math.log(1.6)) / (Math.log(5) - Math.log(1.6))), ffa = ss((Math.log(sc) - Math.log(7)) / (Math.log(16) - Math.log(7)));
  if (fa > 0) { g.globalAlpha = fa; g.fillStyle = g.__gf; g.fillRect(box[0], box[1], box[2], box[3]); g.globalAlpha = 1; }
  if (ffa > 0) { g.globalAlpha = ffa; g.fillStyle = g.__gff; g.fillRect(box[0], box[1], box[2], box[3]); g.globalAlpha = 1; }
  const gr = g.createLinearGradient(box[0], box[1], box[0] + box[2], box[1] + box[3]), k = 1 - .75 * d;
  gr.addColorStop(0, 'rgba(255,240,170,0)'); gr.addColorStop(.32, `rgba(255,246,190,${.3 * k})`); gr.addColorStop(.5, `rgba(255,255,230,${.06 * k})`);
  gr.addColorStop(.66, 'rgba(90,50,0,.2)'); gr.addColorStop(.84, `rgba(255,236,160,${.22 * k})`); gr.addColorStop(1, 'rgba(90,50,0,.2)');
  g.fillStyle = gr; g.fillRect(box[0], box[1], box[2], box[3]);
  if (d > 0) { g.fillStyle = `rgba(46,28,10,${.34 * d})`; g.fillRect(box[0] - 2, box[1] - 2, box[2] + 4, box[3] + 4);
    g.fillStyle = `rgba(30,44,90,${.09 * d})`; g.fillRect(box[0] - 2, box[1] - 2, box[2] + 4, box[3] + 4); }   // dark leaf mirrors the blue night
  g.globalAlpha = .45; g.fillStyle = g.__sp; g.fillRect(box[0], box[1], box[2], box[3]); g.globalAlpha = 1;
  if (o.rim !== false) { g.strokeStyle = 'rgba(110,60,5,.5)'; g.lineWidth = o.rimW || 5; g.stroke(path); }
  g.restore();
  if (o.line !== false) ink(g, path, o.lw || 2.2, o.stroke || INK);
  if (!o.nomask) maskPath(g, path, o.rule);
}
function gold(g, path, box, o = {}) { leaf(g, path, box, o); }
function leafCord(g, path, w, o = {}) {      // a gold cord / fillet, dimmable
  goldPat(g); g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.ink !== 0) { g.strokeStyle = INK; g.lineWidth = w + (o.ink ?? 3) * LWK; g.stroke(path); }
  g.strokeStyle = g.__gp; g.lineWidth = w; g.stroke(path);
  g.strokeStyle = `rgba(60,32,6,${.22 + .45 * DIM})`; g.lineWidth = w; g.stroke(path);
  g.strokeStyle = `rgba(255,248,210,${.5 * (1 - .7 * DIM)})`; g.lineWidth = Math.max(.6, w * .22); g.setTransform(g.getTransform().translate(-w * .15, -w * .18)); g.stroke(path);
  g.restore();
  if (!o.nomask) maskStroke(g, path, w);
}
const goldStroke = (g, path, w, o = {}) => leafCord(g, path, w, o);
function P2(fn) { const p = new Path2D(); fn(p); return p; }
function shape(g, path, fill, outline = INK, lw = 1.8) { if (fill) { g.fillStyle = fill; g.fill(path); } if (outline) ink(g, path, lw, outline); }
function rimShade(g, path, col, w) { g.save(); g.clip(path); g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(path); g.restore(); }
function hiLine(g, pts, w = 1.6, a = .8) { g.strokeStyle = `rgba(255,252,238,${a})`; g.lineWidth = w * LWH; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
// white lead laid as dots: a triad (three dots in a little triangle), a ring of pearls, a row of pearls along a line
function triad(g, x, y, r, a = .92, rot = 0) { g.fillStyle = `rgba(255,252,240,${a})`; const rr = r * LWH; for (let k = 0; k < 3; k++) { const an = rot + k * TAU / 3 - Math.PI / 2; g.beginPath(); g.arc(x + Math.cos(an) * rr * 1.5, y + Math.sin(an) * rr * 1.5, rr, 0, TAU); g.fill(); } }
function pearls(g, cx, cy, R, n, r, a = .92, a0 = 0, a1 = TAU) { g.fillStyle = `rgba(255,252,240,${a})`; const rr = r * Math.sqrt(LWH); for (let i = 0; i < n; i++) { const an = a0 + (a1 - a0) * (i + .5) / n; g.beginPath(); g.arc(cx + Math.cos(an) * R, cy + Math.sin(an) * R, rr, 0, TAU); g.fill(); } }
function pearlLine(g, pts, gap, r, a = .92) { const L = arclen(pts), n = Math.floor(L[L.length - 1] / gap); g.fillStyle = `rgba(255,252,240,${a})`; const rr = r * Math.sqrt(LWH);
  for (let k = 0; k <= n; k++) { const q = alongPath(pts, L, k * gap + (L[L.length - 1] - n * gap) / 2); g.beginPath(); g.arc(q.x, q.y, rr, 0, TAU); g.fill(); } }
function star8(q, x, y, r, ri = .42, rot = 0, n = 8) { for (let k = 0; k < n * 2; k++) { const a = rot + k * Math.PI / n - Math.PI / 2, rr = k % 2 ? r * ri : r; k ? q.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : q.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } q.closePath(); }

// ---------------------------------------------------------------- path helpers
function tubePath(pts, ws, capStart = true, capEnd = true) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const w = ws[i] / 2; L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  const p = new Path2D(); p.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2);
  p.lineTo(L[n - 1][0], L[n - 1][1]);
  if (capEnd) { const e = pts[n - 1], a0 = Math.atan2(L[n - 1][1] - e[1], L[n - 1][0] - e[0]); p.arc(e[0], e[1], ws[n - 1] / 2, a0, a0 - Math.PI, true); } else p.lineTo(R[n - 1][0], R[n - 1][1]);
  for (let i = n - 2; i > 0; i--) p.quadraticCurveTo(R[i][0], R[i][1], (R[i][0] + R[i - 1][0]) / 2, (R[i][1] + R[i - 1][1]) / 2);
  p.lineTo(R[0][0], R[0][1]);
  if (capStart) { const s = pts[0], a0 = Math.atan2(R[0][1] - s[1], R[0][0] - s[0]); p.arc(s[0], s[1], ws[0] / 2, a0, a0 - Math.PI, true); }
  p.closePath(); return p;
}
function catmull(pts, k = 6) {
  const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(d => .5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3))); } }
  out.push(pts[pts.length - 1].slice()); return out;
}
function polyPath(pts, close = false) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath(); return p; }
function arclen(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; }
function alongPath(pts, L, s) { // point and tangent at arclength s
  s = clamp(s, 0, L[L.length - 1]); let i = 1; while (i < L.length - 1 && L[i] < s) i++;
  const u = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), a = pts[i - 1], b = pts[i];
  return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), a: Math.atan2(b[1] - a[1], b[0] - a[0]), i };
}

// ---------------------------------------------------------------- stepped, leaning spires (medieval rock)
function spirePts(bx, by, w, h, lean, R) {
  const L = [], Rt = [], n = 4 + (R() * 3 | 0), topW = w * (.12 + R() * .1), tx = bx + lean * h;
  for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(bx - w / 2, tx - topW / 2, u) + (i && i < n ? (R() - .5) * w * .06 : 0), y = by - h * u;
    if (i > 0 && i < n) { const run = w * (.05 + R() * .05); L.push([x - run, y + h / n * (.15 + R() * .2)]); L.push([x - run, y]); L.push([x + run * .3, y]); } else L.push([x, y]); }
  for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(bx + w / 2, tx + topW / 2, u) + (i && i < n ? (R() - .5) * w * .06 : 0), y = by - h * u;
    if (i > 0 && i < n) { const run = w * (.05 + R() * .05); Rt.push([x + run, y + h / n * (.15 + R() * .2)]); Rt.push([x + run, y]); Rt.push([x - run * .3, y]); } else Rt.push([x, y]); }
  const top = [[tx - topW / 2, by - h], [tx - topW * .1, by - h - h * .03], [tx + topW * .2, by - h + h * .01], [tx + topW / 2, by - h]];
  return L.concat(top.slice(1, 3), Rt.reverse());
}

// ---------------------------------------------------------------- camera
function camMatrix(c) { return new DOMMatrix().translate(W / 2, H / 2).rotate(c.r * 180 / Math.PI).scale(c.z).translate(-c.x, -c.y); }
function viewRect(c) { const hw = W / 2 / c.z, hh = H / 2 / c.z, e = Math.abs(Math.sin(c.r)) * (hw + hh); return [c.x - hw - e, c.y - hh - e, c.x + hw + e, c.y + hh + e]; }
function screenBox(M, x0, y0, x1, y1) {   // world rect → screen bbox
  const ps = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(M));
  return [Math.min(...ps.map(p => p.x)), Math.min(...ps.map(p => p.y)), Math.max(...ps.map(p => p.x)), Math.max(...ps.map(p => p.y))];
}

// ---------------------------------------------------------------- text registry for readcheck (window.TEXTS)
let TX = [];
function reg(id, text, g, x0, y0, x1, y1) { const M = g.getTransform(), b = screenBox(M, x0, y0, x1, y1); TX.push({ id, text, x0: b[0], y0: b[1], x1: b[2], y1: b[3] }); }

// 借来的光 Borrowed Light: the one painted world (4800 × 2700 world units). Every shot is a part of this picture.
// Uses lib.js (pigments, leaf, leafCord, ink, white-lead dots, spirePts, tubePath, catmull, star8, camMatrix).

const WW = 4800, WH = 2700, BRD = 120;           // world size and border band
let PAINTC;
function makePaint() {   // ground ultramarine as paint: granular, deep, matte
  const s = 512, c = cnv(s, s), g = c.getContext('2d'); g.drawImage(GRAINC, 0, 0);
  const im = g.getImageData(0, 0, s, s), d = im.data, A = [20, 30, 98], B = [58, 82, 176];
  for (let i = 0; i < d.length; i += 4) { const v = d[i] / 255, u = clamp(v * 1.15 - .1); d[i] = lerp(A[0], B[0], u); d[i + 1] = lerp(A[1], B[1], u); d[i + 2] = lerp(A[2], B[2], u); }
  g.putImageData(im, 0, 0); return c;
}
function paint(g, path, fill, rim, rimW, lw = 2.4) {   // flat pigment: fill, inner darker band, ink line; covers gold behind it
  g.fillStyle = fill; g.fill(path); if (rim) rimShade(g, path, rim, rimW || 10);
  ink(g, path, lw); maskErase(g, path);
}

// ---------------------------------------------------------------- layout
const SUN = { x: 3720, y: 540, r: 250 };
const BS = { x: 0, y: 640, r: 74 };   // the first star (shot 1 opens inside its leaf); x set in buildWorld so a seam crosses it
const PATH_CTRL = [[520, 2338], [820, 2334], [1080, 2290], [1290, 2222], [1460, 2212], [1640, 2206], [1820, 2130], [1960, 2050], [2120, 2012], [2330, 1972], [2600, 1915],
  [2880, 1842], [3120, 1752], [3320, 1660], [3170, 1585], [3080, 1520], [3220, 1448], [3420, 1365], [3560, 1270], [3460, 1190], [3380, 1120], [3440, 1046]];
const GIRLS = [   // the places she was (feet); the last one is the girl herself on the summit
  { x: 610, y: 2337, dir: 1 }, { x: 1470, y: 2211, dir: 1 }, { x: 2140, y: 2008, dir: 1 }, { x: 3110, y: 1540, dir: -1 }, { x: 3440, y: 1048, dir: 1 }];
const PALE = { lil: ['#cbc1de', '#9a8fb7', '#efeaf7'], az: ['#abc7db', '#7599b5', '#dfecf4'], ro: ['#e6c6bd', '#b78c81', '#f7e5df'], ve: ['#acd0c0', '#76a291', '#ddefe7'] };
const MIDP = { ve: [VERDI, VERDI_D, '#9fd8c0'], ro: ['#d4877c', '#94503f', '#f4c4b6'], az: ['#5f93b8', '#38668a', '#b7d6ea'], li: [LILAC, LILAC_D, LILAC_L] };
let WD = null;
function cluster(out, R, cx, by, h, w, n, cols, o = {}) {   // one tall spire with smaller ones leaning off it: a clump, not a fence
  const items = [{ bx: cx, h, w, lean: (R() - .5) * .06, c: 0 }];
  for (let k = 1; k <= n; k++) { const sd = k % 2 ? -1 : 1, rank = Math.ceil(k / 2), off = w * (.42 + .3 * R()) * rank;
    items.push({ bx: cx + sd * off, h: h * (.26 + .3 * R()) / Math.pow(rank, .35), w: w * (.62 + .25 * R()), lean: sd * (.05 + .09 * R()), c: k, dy: 20 + R() * 50 * rank }); }
  items.sort((a, b) => b.h - a.h);   // tallest behind
  items.forEach(it => { const col = cols[(it.c + (o.shift || 0)) % cols.length], y = by + (it.dy || 0);
    out.push({ pts: spirePts(it.bx, y, it.w, it.h, it.lean, R), col: col[0], colD: col[1], top: col[2], bx: it.bx, by: y, w: it.w, h: it.h, pale: !!o.pale }); });
}
function mesa(R, bx, by, w, h, col) {   // a broad, flat-topped rock: breaks the rhythm of the spires
  const pts = [[bx - w / 2, by]], n = 3; for (let i = 1; i <= n; i++) { const y = by - h * i / n, x = bx - w / 2 + w * .09 * i + (R() - .5) * 20; pts.push([x - 18, y + 16], [x - 18, y], [x + 8, y]); }
  pts.push([bx + w * .12, by - h - 10], [bx + w * .28, by - h]);
  for (let i = n; i >= 1; i--) { const y = by - h * i / n, x = bx + w / 2 - w * .09 * i + (R() - .5) * 20; pts.push([x - 8, y], [x + 18, y], [x + 18, y + 16]); }
  pts.push([bx + w / 2, by]);
  return { pts, col: col[0], colD: col[1], top: col[2], bx, by, w, h, pale: true };
}
function buildWorld() {
  const R = mulberry(2024);
  BS.x = 1200 - rowOff(Math.floor(BS.y / LS)) + 2 * LS + 30;   // a vertical seam passes 30 units left of the star's centre
  // stars: raised gold, kept off the sun and the first star
  const stars = []; let guard = 0;
  while (stars.length < 105 && guard++ < 20000) {
    const x = BRD + 40 + R() * (WW - 2 * BRD - 80), y = BRD + 30 + Math.pow(R(), 1.3) * 1500;
    if (Math.hypot(x - SUN.x, y - SUN.y) < SUN.r + 220 || Math.hypot(x - BS.x, y - BS.y) < 200) continue;
    if (stars.some(s => Math.hypot(s.x - x, s.y - y) < 140)) continue;
    const big = R() < .2; stars.push({ x, y, r: big ? 30 + R() * 10 : 14 + R() * 12, rot: R() * .5, n: R() < .3 ? 6 : 8 });
  }
  const dots = []; for (let i = 0; i < 300; i++) { const x = BRD + R() * (WW - 2 * BRD), y = BRD + Math.pow(R(), 1.2) * 1650; if (Math.hypot(x - SUN.x, y - SUN.y) < SUN.r + 180) continue; dots.push([x, y, 3.2 + R() * 2.8]); }
  const wtri = []; for (let i = 0; i < 95; i++) { const x = BRD + R() * (WW - 2 * BRD), y = BRD + Math.pow(R(), 1.1) * 1650; if (Math.hypot(x - SUN.x, y - SUN.y) < SUN.r + 160) continue; wtri.push([x, y, 2.6 + R() * 1.6, R()]); }
  // three ranges: far and pale (small, behind), middle (stronger pigment), and the big rock at the left edge; gaps between clumps
  const far = [], mid = [];
  cluster(far, R, 760, 2010, 560, 240, 1, [PALE.lil, PALE.az]);
  far.push(mesa(R, 1330, 2010, 560, 170, PALE.az));
  cluster(far, R, 2000, 2010, 720, 250, 2, [PALE.ro, PALE.lil, PALE.az]);
  cluster(far, R, 4420, 2010, 520, 230, 2, [PALE.lil, PALE.az]);
  cluster(mid, R, 90, 2080, 1150, 360, 2, [MIDP.ve, MIDP.az, MIDP.li]);
  cluster(mid, R, 4700, 2080, 760, 300, 2, [MIDP.ro, MIDP.ve]);
  // the massif, right: side clumps behind, then the mountain itself as three stacked slabs (rose, never ochre)
  const massif = [];
  cluster(massif, R, 2760, 2440, 900, 330, 2, [MIDP.li, MIDP.ve]);
  cluster(massif, R, 4080, 2440, 1150, 400, 3, [MIDP.ve, MIDP.ro, MIDP.li]);
  const RS2 = mulberry(31);
  massif.push({ pts: spirePts(3470, 2440, 470, 1400, -.015, RS2), col: '#c98a86', colD: '#8a4d4b', top: '#f2c9c2', bx: 3470, by: 2440, w: 470, h: 1400 });
  massif.push({ pts: spirePts(3400, 2440, 760, 1250, .03, RS2), col: '#ddb0a2', colD: '#a06e60', top: '#f8ddd2', bx: 3400, by: 2440, w: 760, h: 1250 });
  massif.push({ pts: spirePts(3330, 2440, 1120, 1000, -.03, RS2), col: '#bd8a82', colD: '#7e4f48', top: '#ecc6bc', bx: 3330, by: 2440, w: 1120, h: 1000 });
  // clouds (scalloped): mountain band and sky
  const clouds = [[2760, 1650, 560, 1], [3190, 1565, 660, 1.1], [3900, 1470, 640, 1.1], [4470, 1720, 520, .9], [2150, 1380, 400, .8],
    [820, 560, 620, 1.05], [2300, 380, 520, .95], [1500, 1040, 420, .8], [620, 1905, 520, .9], [1600, 1915, 460, .85]].map(([x, y, w, s], i) => {
      const Rc = mulberry(100 + i); return { x, y, w, s, bumps: Array.from({ length: 9 }, () => .7 + Rc() * .6) }; });
  // orchard: round-crowned trees with gold fruit, cypresses
  const trees = [[1880, 2015, 100], [2050, 1985, 62, 1], [2300, 1948, 104], [2530, 1902, 58, 1], [2720, 1872, 80], [1720, 2262, 88], [2430, 2135, 96], [1560, 2050, 56, 1], [3700, 2300, 60, 1], [3760, 2360, 92], [4560, 2340, 86], [4680, 2300, 54, 1], [3070, 2220, 84], [3190, 2190, 54, 1], [1050, 2420, 70], [960, 2380, 46, 1]].map(([x, y, r, cyp], i) => {
    const Rt = mulberry(300 + i), fr = []; let gd = 0;
    while (fr.length < 9 && gd++ < 400) { const a = Rt() * TAU, rr = Math.sqrt(Rt()) * r * .78, fx = Math.cos(a) * rr, fy = Math.sin(a) * rr * .9; if (fr.some(f => Math.hypot(f[0] - fx, f[1] - fy) < 30)) continue; fr.push([fx, fy]); }
    return { x, y, r, th: r * 1.35, fruit: cyp ? [] : fr, seed: i, cyp: !!cyp };
  });
  const meadow = [[0, 1960], [380, 1985], [800, 2010], [1200, 2015], [1600, 2000], [2000, 1975], [2400, 1935], [2800, 1960], [3300, 2010], [3800, 1995], [4300, 1965], [4800, 1990]];
  const river = catmull([[60, 2050], [420, 2090], [820, 2150], [1160, 2200], [1460, 2262], [1650, 2380], [1760, 2520], [1830, 2700]], 8);
  const path = catmull(PATH_CTRL, 8);
  const shrines = [{ x: 2640, y: 1905 }, { x: 3290, y: 1452 }];
  WD = { stars, dots, wtri, far, mid, massif, clouds, trees, meadow, river, path, pathL: arclen(path), shrines };
}

// ---------------------------------------------------------------- sky, stars, sun
function drawSky(g) {
  if (!g.__paint) { g.__paint = g.createPattern(PAINTC, 'repeat'); g.__paint.setTransform(new DOMMatrix().scale(1.1)); }
  g.fillStyle = g.__paint; g.fillRect(-200, -200, WW + 400, WH + 400);
  const gr = g.createLinearGradient(0, 0, 0, 2000); gr.addColorStop(0, 'rgba(8,10,48,.4)'); gr.addColorStop(.7, 'rgba(20,30,100,.08)'); gr.addColorStop(1, 'rgba(80,110,200,.16)');
  g.fillStyle = gr; g.fillRect(-200, -200, WW + 400, 2400);
  for (const [x, y, r, rot] of WD.wtri) triad(g, x, y, r, .45, rot * TAU);   // white-lead dot stars between the gold ones
}
function drawStar(g, s) {
  const p = P2(q => star8(q, s.x, s.y, s.r, s.n === 6 ? .5 : .42, s.rot, s.n));
  g.save(); g.translate(3, 4); g.fillStyle = 'rgba(6,10,40,.55)'; g.fill(p); g.restore();   // raised (gesso) gold casts a small shadow
  leaf(g, p, [s.x - s.r, s.y - s.r, s.r * 2, s.r * 2], { lw: 1.8, rimW: 3 });
  if (s.r > 26) { g.fillStyle = 'rgba(92,48,4,.6)'; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; g.beginPath(); g.arc(s.x + Math.cos(a) * s.r * .26, s.y + Math.sin(a) * s.r * .26, 1.6, 0, TAU); g.fill(); } }
  gpush(s.x, s.y, s.r * 3.2, .9);
}
function drawFirstStar(g) {   // the star the film opens inside: bigger, punched, with an incised ring
  const s = BS, p = P2(q => star8(q, s.x, s.y, s.r, .56, .12, 8));
  g.save(); g.translate(4, 5); g.fillStyle = 'rgba(6,10,40,.55)'; g.fill(p); g.restore();
  leaf(g, p, [s.x - s.r, s.y - s.r, s.r * 2, s.r * 2], { lw: 2.2, rimW: 4 });
  g.save(); g.clip(p);
  const punch = (r, n, d) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r;
    g.fillStyle = `rgba(92,48,4,${.66 + .2 * DIM})`; g.beginPath(); g.arc(x, y, d, 0, TAU); g.fill(); g.fillStyle = `rgba(255,246,200,${.45 * (1 - .6 * DIM)})`; g.beginPath(); g.arc(x - d * .35, y - d * .35, d * .38, 0, TAU); g.fill(); } };
  punch(24, 64, .62); punch(12, 34, .5); punch(31.5, 80, .42);
  g.strokeStyle = 'rgba(92,48,4,.55)'; g.lineWidth = .7; g.beginPath(); g.arc(s.x, s.y, 30, 0, TAU); g.stroke(); g.beginPath(); g.arc(s.x, s.y, 18, 0, TAU); g.stroke();
  g.restore();
  gpush(s.x, s.y, s.r * 3, 1);
}
function drawStars(g) {
  for (const s of WD.stars) drawStar(g, s);
  drawFirstStar(g);
  goldPat(g);
  for (const [x, y, r] of WD.dots) { const c = P2(q => q.arc(x, y, r, 0, TAU)); g.fillStyle = g.__gp; g.fill(c); g.fillStyle = `rgba(52,30,8,${.45 * DIM})`; g.fill(c); g.strokeStyle = 'rgba(42,26,16,.75)'; g.lineWidth = 1.2 * LWK; g.stroke(c); maskPath(g, c); }
}
function sunRayPath(S, k, wavy) {
  return P2(q => {
    const a = k / 24 * TAU, w = TAU / 24 * .36, r0 = S.r - 6, r1 = S.r + (k % 2 ? 80 : 122);
    if (!wavy || k % 2) { q.moveTo(S.x + Math.cos(a - w) * r0, S.y + Math.sin(a - w) * r0); q.lineTo(S.x + Math.cos(a) * r1, S.y + Math.sin(a) * r1); q.lineTo(S.x + Math.cos(a + w) * r0, S.y + Math.sin(a + w) * r0); q.closePath(); }
    else { const pts = [], back = [];
      for (let j = 0; j <= 10; j++) { const u = j / 10, rr = lerp(r0, r1, u), ww = w * (1 - u) * 1.05, off = Math.sin(u * Math.PI * 2.2) * .05 * (1 - u * .4); pts.push([a + off - ww, rr]); back.unshift([a + off + ww, rr]); }
      pts.concat(back).forEach(([an, rr], i) => i ? q.lineTo(S.x + Math.cos(an) * rr, S.y + Math.sin(an) * rr) : q.moveTo(S.x + Math.cos(an) * rr, S.y + Math.sin(an) * rr)); q.closePath(); }
  });
}
// sun: { dim: dark (1) → lit (0); rayDim(k): per ray; glory 0..1 (long thin painted rays); ring: {x, y, r} a lit region spreading over the disc }
function drawSun(g, o) {
  const S = SUN, dim = o.dim ?? DIM;
  if (o.glory > 0) {
    for (let k = 0; k < 48; k++) { const a = (k + .5) / 48 * TAU, r0 = S.r + 150, r1 = r0 + ((k % 2 ? 120 : 250) + 20 * Math.sin(k * 2.3)) * o.glory, w = .013;   // painted rays: thin tapered wedges of leaf
      const p = P2(q => { q.moveTo(S.x + Math.cos(a - w) * r0, S.y + Math.sin(a - w) * r0); q.lineTo(S.x + Math.cos(a) * r1, S.y + Math.sin(a) * r1); q.lineTo(S.x + Math.cos(a + w) * r0, S.y + Math.sin(a + w) * r0); q.closePath(); });
      const mx = S.x + Math.cos(a) * (r0 + r1) / 2, my = S.y + Math.sin(a) * (r0 + r1) / 2, hb = (r1 - r0) / 2 + 12;
      leaf(g, p, [mx - hb, my - hb, hb * 2, hb * 2], { lw: 1.1, rim: false, dim: .35 }); }
  }
  const disc = P2(q => q.arc(S.x, S.y, S.r, 0, TAU));
  g.save(); g.translate(8, 10); g.fillStyle = 'rgba(6,10,40,.5)'; for (let k = 0; k < 24; k++) g.fill(sunRayPath(S, k, true)); g.fill(disc); g.restore();
  for (let k = 0; k < 24; k++) { const p = sunRayPath(S, k, true), a = k / 24 * TAU, mx = S.x + Math.cos(a) * (S.r + 58), my = S.y + Math.sin(a) * (S.r + 58);
    leaf(g, p, [mx - 80, my - 80, 160, 160], { lw: 2.2, rimW: 5, dim: o.rayDim ? o.rayDim(k) : dim }); }
  // the disc: a vermilion ring with white pearls under the gold edge, then leaf
  const ring = P2(q => { q.arc(S.x, S.y, S.r + 16, 0, TAU); });
  g.fillStyle = VERM; g.fill(ring); rimShade(g, ring, VERM_D, 6); ink(g, ring, 2.4); maskErase(g, ring);
  pearls(g, S.x, S.y, S.r + 8.5, 72, 2.6, .9);
  const deco = (dd) => {
    g.save(); g.clip(disc);
    const punch = (r, n, d) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, x = S.x + Math.cos(a) * r, y = S.y + Math.sin(a) * r; g.fillStyle = `rgba(92,48,4,${.62 + .2 * dd})`; g.beginPath(); g.arc(x, y, d, 0, TAU); g.fill(); g.fillStyle = `rgba(255,246,200,${.5 * (1 - .7 * dd)})`; g.beginPath(); g.arc(x - d * .35, y - d * .35, d * .4, 0, TAU); g.fill(); } };
    punch(S.r - 22, 72, 3.6); punch(S.r - 48, 60, 2.6); punch(150, 44, 3); punch(84, 28, 2.6);
    g.strokeStyle = 'rgba(92,48,4,.55)'; g.lineWidth = 2; for (const r of [S.r - 64, 118]) { g.beginPath(); g.arc(S.x, S.y, r, 0, TAU); g.stroke(); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const pet = P2(q => { q.moveTo(S.x, S.y); q.quadraticCurveTo(S.x + Math.cos(a - .32) * 70, S.y + Math.sin(a - .32) * 70, S.x + Math.cos(a) * 62, S.y + Math.sin(a) * 62); q.quadraticCurveTo(S.x + Math.cos(a + .32) * 70, S.y + Math.sin(a + .32) * 70, S.x, S.y); });
      g.strokeStyle = 'rgba(92,48,4,.6)'; g.lineWidth = 1.8; g.stroke(pet); }
    g.restore();
  };
  leaf(g, disc, [S.x - S.r, S.y - S.r, S.r * 2, S.r * 2], { lw: 2.8, rimW: 9, dim }); deco(dim);
  if (o.ring && o.ring.r > 0) {   // the lit leaf spreading from where the flame touched
    const rg = P2(q => q.arc(o.ring.x, o.ring.y, o.ring.r, 0, TAU));
    g.save(); g.clip(rg); leaf(g, disc, [S.x - S.r, S.y - S.r, S.r * 2, S.r * 2], { lw: 2.8, rimW: 9, dim: 0, nomask: true }); deco(0); g.restore();
  }
  gpush(S.x, S.y, S.r * 1.6, .7); for (let k = 0; k < 24; k += 2) { const a = k / 24 * TAU; gpush(S.x + Math.cos(a) * (S.r + 70), S.y + Math.sin(a) * (S.r + 70), 70, .8); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + .13; gpush(S.x + Math.cos(a) * (S.r - 22), S.y + Math.sin(a) * (S.r - 22), 46, .75); }
}

// ---------------------------------------------------------------- rock, ground, water, buildings
function drawSpire(g, S, o = {}) {
  const p = polyPath(S.pts, true);
  g.fillStyle = S.col; g.fill(p);
  g.save(); g.clip(p); const tip = S.pts.reduce((a, q) => q[1] < a[1] ? q : a, S.pts[0]);
  g.fillStyle = rgba(S.colD, S.pale ? .32 : .5); g.beginPath(); g.moveTo(tip[0] + S.w * .02, tip[1] - 5); g.lineTo(S.bx + S.w * .6, S.by + 5); g.lineTo(S.bx + S.w * .1, S.by + 5); g.closePath(); g.fill();
  g.strokeStyle = S.colD; g.lineWidth = Math.max(4, S.w * .03); g.stroke(p);
  const R = mulberry(Math.round(S.bx * 7 + S.h)); g.strokeStyle = rgba(S.colD, .55); g.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) { const y = S.by - S.h * (.15 + R() * .7), x = S.bx + (R() - .5) * S.w * .5; g.beginPath(); g.moveTo(x - S.w * .15, y + 8); g.quadraticCurveTo(x, y - 6, x + S.w * .17, y + 4); g.stroke(); }
  g.restore();
  ink(g, p, S.pale ? 2.0 : 2.6, S.pale ? '#4a3a40' : INK);
  g.strokeStyle = 'rgba(255,252,238,.88)'; g.lineWidth = 2.4 * LWH; g.lineCap = 'round';
  let st = 0;
  for (let k = 1; k < S.pts.length - 1; k++) { const a = S.pts[k], b = S.pts[k + 1]; if (Math.abs(a[1] - b[1]) < .5 && Math.abs(a[0] - b[0]) > 2) { const d = Math.sign(b[0] - a[0]); g.beginPath(); g.moveTo(a[0] + d * 3, a[1] + 4); g.lineTo(b[0] - d * 3, b[1] + 4); g.stroke();
    if (!S.pale && (st++ % 2 === 0)) triad(g, (a[0] + b[0]) / 2, a[1] + 16, 2.6, .85, R() * TAU); } }
  g.strokeStyle = rgba(S.top, .92); g.lineWidth = 2.4 * LWH * 1.7; g.beginPath(); g.moveTo(tip[0] - S.w * .04, tip[1] + S.h * .05); g.lineTo(lerp(tip[0], S.bx - S.w * .3, .45), lerp(tip[1], S.by, .45)); g.stroke();
  if (!S.pale) for (let i = 0; i < 2; i++) triad(g, S.bx - S.w * (.12 + .1 * i), S.by - S.h * (.3 + .25 * i), 3, .8, R() * TAU);
  maskErase(g, p);
}
function topAt(x) { const m = WD.meadow; for (let i = 1; i < m.length; i++) if (x <= m[i][0]) return lerp(m[i - 1][1], m[i][1], (x - m[i - 1][0]) / (m[i][0] - m[i - 1][0])); return m[m.length - 1][1]; }
function drawMeadow(g) {
  const top = catmull(WD.meadow, 6), p = polyPath([...top, [WW + 200, WH + 200], [-200, WH + 200]], true);
  paint(g, p, VERD, VERD_D, 22, 2.8);
  const HUMPS = [[-200, 1250, 2440, 150, '#2a6136'], [2050, 3600, 2330, 170, '#326f3d'], [3300, 5000, 2250, 190, '#2a6136'], [1500, 2700, 2560, 120, '#2a6136'], [3000, 4900, 2520, 130, '#3a7a44'], [-200, 1700, 2620, 110, '#326f3d'],
    [600, 1500, 2060, 70, '#3a7a44'], [2300, 3000, 2010, 60, '#3a7a44']];
  for (const [x0, x1, yb, hh, col] of HUMPS) {
    const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([lerp(x0, x1, u), yb - hh * Math.pow(Math.sin(Math.PI * u), .7)]); }
    const hp = polyPath([...pts, [x1, WH + 200], [x0, WH + 200]], true); g.save(); g.clip(p); paint(g, hp, col, VERD_D, 18, 2.4); g.restore();
    hiLine(g, pts.slice(6, 20).map(q => [q[0], q[1] + 7]), 2.6, .6);
    pearlLine(g, pts.slice(21, 32).map(q => [q[0], q[1] + 12]), 26, 2.6, .7);
  }
  const R = mulberry(8);
  for (let i = 0; i < 460; i++) { const x = R() * WW, y = 2010 + R() * 700; if (y < topAt(x) + 20) continue;
    if (R() < .4) { g.strokeStyle = VERD_L; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (R() - .5) * 10, y - 14, x + (R() - .5) * 8, y - 24); g.stroke(); continue; }
    if (R() < .35) { triad(g, x, y, 2.6, .85, R() * TAU); continue; }
    const c = [WHITE, VERM_L, ROSE, '#9ec1e6'][(R() * 4) | 0], r = 4.5 + R() * 3; g.fillStyle = c; for (let k = 0; k < 5; k++) { const an = k * 1.2566; g.beginPath(); g.arc(x + Math.cos(an) * r, y + Math.sin(an) * r, r * .6, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(42,26,16,.8)'; g.beginPath(); g.arc(x, y, r * .3, 0, TAU); g.fill(); }
}
function drawRiver(g) {
  const pts = WD.river, ws = pts.map((_, i) => lerp(90, 170, i / (pts.length - 1)));
  const p = tubePath(pts, ws, false, false);
  paint(g, p, LAPIS_L, LAPIS, 14, 2.6);
  g.save(); g.clip(p); g.strokeStyle = 'rgba(250,250,255,.85)'; g.lineWidth = 2.6 * LWH; g.lineCap = 'round';
  const L = arclen(pts); for (let s = 30; s < L[L.length - 1]; s += 46) { const q = alongPath(pts, L, s), off = ((s * 7) % 50) - 25; const nx = -Math.sin(q.a), ny = Math.cos(q.a);
    const x = q.x + nx * off, y = q.y + ny * off; g.beginPath(); g.moveTo(x - 12, y + 4); g.quadraticCurveTo(x - 6, y - 6, x, y + 2); g.quadraticCurveTo(x + 6, y - 6, x + 12, y + 4); g.stroke(); }
  g.restore();
}
function drawPath(g) {
  const pts = WD.path, ws = pts.map((_, i) => lerp(48, 26, i / (pts.length - 1)));
  const p = tubePath(pts, ws);
  paint(g, p, '#ece4d6', '#b9ab98', 7, 2.2);
  g.save(); g.clip(p); const R = mulberry(4); g.fillStyle = 'rgba(120,100,84,.5)';
  for (let s = 0; s < WD.pathL[WD.pathL.length - 1]; s += 22) { const q = alongPath(pts, WD.pathL, s); g.beginPath(); g.arc(q.x + (R() - .5) * 18, q.y + (R() - .5) * 10, 2.2 + R() * 2, 0, TAU); g.fill(); }
  g.restore();
}
function drawBridge(g) {
  const x0 = 1300, x1 = 1640, y = 2212, cx = 1462, cy = 2300, r = 112;
  const body = P2(q => { q.moveTo(x0 - 30, y + 70); q.lineTo(x0, y - 6); q.lineTo(x1, y - 10); q.lineTo(x1 + 30, y + 70); q.lineTo(cx + r, y + 70); q.arc(cx, cy, r, 0, Math.PI, true); q.closePath(); });
  paint(g, body, '#dcae9e', '#a26e60', 12, 2.6);
  g.save(); g.clip(body); g.strokeStyle = 'rgba(42,26,16,.45)'; g.lineWidth = 1.8;
  for (let k = 0; k <= 10; k++) { const a = Math.PI + k / 10 * Math.PI; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * (r + 34), cy + Math.sin(a) * (r + 34)); g.stroke(); }
  g.restore(); hiLine(g, [[x0 + 6, y - 2], [x1 - 6, y - 6]], 2.2, .7);
  const par = P2(q => q.rect(x0 + 4, y - 44, x1 - x0 - 8, 38)); paint(g, par, '#e9c6b8', '#b07e70', 8, 2.2);
  for (let i = 0; i < 7; i++) { const bx = x0 + 34 + i * ((x1 - x0 - 68) / 6), by = y - 25, c = P2(q => q.arc(bx, by, 14, 0, TAU)); leaf(g, c, [bx - 14, by - 14, 28, 28], { lw: 1.8, rimW: 2.5 }); gpush(bx, by, 46, 1); }
}
function drawChapel(g) {
  const x = 330, b = 2348, wall = '#efd9cc', wallD = '#b99482';
  const tw = P2(q => q.rect(x - 70, b - 420, 112, 420)); paint(g, tw, wall, wallD, 12, 2.6);
  const troof = P2(q => { q.moveTo(x - 84, b - 418); q.lineTo(x - 14, b - 560); q.lineTo(x + 56, b - 418); q.closePath(); }); paint(g, troof, VERM, VERM_D, 10, 2.6);
  g.save(); g.clip(troof); g.strokeStyle = 'rgba(42,26,16,.4)'; g.lineWidth = 1.6; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x - 84 + k * 10, b - 418 - k * 24); g.lineTo(x + 56 - k * 10, b - 418 - k * 24); g.stroke(); } g.restore();
  pearlLine(g, [[x - 80, b - 424], [x - 14, b - 554]], 14, 2.4, .85);
  const ball = P2(q => q.arc(x - 14, b - 574, 15, 0, TAU)); leaf(g, ball, [x - 29, b - 589, 30, 30], { lw: 1.8 }); gpush(x - 14, b - 574, 50);
  const bellw = P2(q => { q.moveTo(x - 44, b - 300); q.lineTo(x - 44, b - 352); q.arc(x - 14, b - 352, 30, Math.PI, 0); q.lineTo(x + 16, b - 300); q.closePath(); });
  g.fillStyle = ULTRA_D; g.fill(bellw); ink(g, bellw, 2.2); maskErase(g, bellw);
  const bell = P2(q => { q.moveTo(x - 30, b - 312); q.quadraticCurveTo(x - 28, b - 360, x - 14, b - 362); q.quadraticCurveTo(x, b - 360, x + 2, b - 312); q.closePath(); }); leaf(g, bell, [x - 30, b - 362, 32, 50], { lw: 1.6 }); gpush(x - 14, b - 335, 60);
  const nave = P2(q => q.rect(x + 40, b - 230, 300, 230)); paint(g, nave, '#ebc0b2', '#b07a6c', 12, 2.6);
  const roof = P2(q => { q.moveTo(x + 22, b - 228); q.lineTo(x + 190, b - 352); q.lineTo(x + 358, b - 228); q.closePath(); }); paint(g, roof, VERM, VERM_D, 10, 2.6);
  pearlLine(g, [[x + 34, b - 236], [x + 190, b - 344], [x + 346, b - 236]], 15, 2.4, .85);
  // the gold-ground pointed arch: a doorway of burnished leaf with a punched diaper, pearls round it
  const ax = x + 190, aw = 64, ah = 170;
  const arch = P2(q => { q.moveTo(ax - aw, b); q.lineTo(ax - aw, b - ah + 40); q.quadraticCurveTo(ax - aw, b - ah - 30, ax, b - ah - 54); q.quadraticCurveTo(ax + aw, b - ah - 30, ax + aw, b - ah + 40); q.lineTo(ax + aw, b); q.closePath(); });
  const archO = P2(q => { const e = 12; q.moveTo(ax - aw - e, b); q.lineTo(ax - aw - e, b - ah + 40); q.quadraticCurveTo(ax - aw - e, b - ah - 40, ax, b - ah - 68); q.quadraticCurveTo(ax + aw + e, b - ah - 40, ax + aw + e, b - ah + 40); q.lineTo(ax + aw + e, b); q.closePath(); });
  paint(g, archO, VERM, VERM_D, 4, 2.4);
  leaf(g, arch, [ax - aw, b - ah - 54, aw * 2, ah + 54], { lw: 2.6, rimW: 7 });
  g.save(); g.clip(arch); g.strokeStyle = 'rgba(100,54,6,.45)'; g.lineWidth = 1.3;
  for (let k = -12; k <= 12; k++) { g.beginPath(); g.moveTo(ax + k * 22, b); g.lineTo(ax + k * 22 + 260, b - 260); g.stroke(); g.beginPath(); g.moveTo(ax + k * 22, b); g.lineTo(ax + k * 22 - 260, b - 260); g.stroke(); }
  g.fillStyle = 'rgba(100,54,6,.6)'; for (let i = -6; i <= 6; i++) for (let j = 0; j < 12; j++) { g.beginPath(); g.arc(ax + i * 22, b - 11 - j * 22, 2.2, 0, TAU); g.fill(); }
  g.restore(); gpush(ax, b - 60, 130, 1.1); gpush(ax, b - 170, 90, 1);
  for (const wx of [x + 80, x + 300]) { const wn = P2(q => { q.moveTo(wx - 14, b - 120); q.lineTo(wx - 14, b - 160); q.arc(wx, b - 160, 14, Math.PI, 0); q.lineTo(wx + 14, b - 120); q.closePath(); }); g.fillStyle = ULTRA_D; g.fill(wn); ink(g, wn, 2.2); }
  for (const [hx, hw, hh, wallc, roofc] of [[x - 250, 150, 140, '#e9d6ea', VERDI], [x + 400, 120, 112, '#ebc8bc', AZUR]]) {
    const hb = P2(q => q.rect(hx, b - hh, hw, hh)); paint(g, hb, wallc, '#a88e9a', 10, 2.4);
    const hr = P2(q => { q.moveTo(hx - 14, b - hh + 2); q.lineTo(hx + hw / 2, b - hh - hw * .6); q.lineTo(hx + hw + 14, b - hh + 2); q.closePath(); }); paint(g, hr, roofc, mixHex(roofc, '#000000', .35), 9, 2.4);
    pearlLine(g, [[hx - 6, b - hh - 4], [hx + hw / 2, b - hh - hw * .6 + 6], [hx + hw + 6, b - hh - 4]], 14, 2.2, .8);
    const dr = P2(q => q.rect(hx + hw / 2 - 16, b - 54, 32, 54)); g.fillStyle = WOOD_D; g.fill(dr); ink(g, dr, 2);
  }
}
function drawTown(g) {
  const b = 2330;
  const wall = P2(q => q.rect(3880, b - 120, 520, 120)); paint(g, wall, '#e3b8a8', '#a8735c', 12, 2.6);
  g.save(); g.clip(wall); g.strokeStyle = 'rgba(42,26,16,.35)'; g.lineWidth = 1.6; for (let yy = b - 100; yy < b; yy += 26) { g.beginPath(); g.moveTo(3880, yy); g.lineTo(4400, yy); g.stroke(); } g.restore();
  for (let x = 3890; x < 4390; x += 40) { const cr = P2(q => q.rect(x, b - 146, 22, 26)); paint(g, cr, '#e3b8a8', '#a8735c', 5, 2.2); }
  const gate = P2(q => { q.moveTo(4110, b); q.lineTo(4110, b - 60); q.arc(4140, b - 60, 30, Math.PI, 0); q.lineTo(4170, b); q.closePath(); });
  leaf(g, gate, [4110, b - 90, 60, 90], { lw: 2.4, rimW: 5 }); gpush(4140, b - 45, 90, 1);
  for (const [tx, tw, th, roof] of [[3850, 110, 300, VERM], [4060, 90, 380, ULTRA], [4380, 110, 280, VERM]]) {
    const tb = P2(q => q.rect(tx, b - th, tw, th)); paint(g, tb, '#ecd6ca', '#b0907e', 11, 2.6);
    const wn = P2(q => { q.moveTo(tx + tw / 2 - 11, b - th + 110); q.lineTo(tx + tw / 2 - 11, b - th + 74); q.arc(tx + tw / 2, b - th + 74, 11, Math.PI, 0); q.lineTo(tx + tw / 2 + 11, b - th + 110); q.closePath(); }); g.fillStyle = ULTRA_D; g.fill(wn); ink(g, wn, 2);
    const cone = P2(q => { q.moveTo(tx - 14, b - th + 2); q.lineTo(tx + tw / 2, b - th - tw * 1.3); q.lineTo(tx + tw + 14, b - th + 2); q.closePath(); }); paint(g, cone, roof, roof === VERM ? VERM_D : ULTRA_D, 9, 2.6);
    pearlLine(g, [[tx - 4, b - th - 6], [tx + tw / 2, b - th - tw * 1.3 + 14]], 14, 2.2, .8);
    const fx = tx + tw / 2, fy = b - th - tw * 1.3 - 14, fin = P2(q => q.arc(fx, fy, 14, 0, TAU)); leaf(g, fin, [fx - 14, fy - 14, 28, 28], { lw: 1.8 }); gpush(fx, fy, 50);
  }
}
function drawShrine(g, S) {   // a wayside shrine: a post, a vermilion gable, a gold-ground panel with a punched rosette
  const { x, y } = S;
  const post = P2(q => q.rect(x - 9, y - 120, 18, 120)); paint(g, post, '#e9d6ca', '#a88e80', 4, 2.2);
  const box = P2(q => q.rect(x - 44, y - 210, 88, 96)); paint(g, box, '#ecc6b8', '#b07a6c', 6, 2.4);
  const pan = P2(q => { q.moveTo(x - 32, y - 122); q.lineTo(x - 32, y - 180); q.quadraticCurveTo(x - 32, y - 200, x, y - 206); q.quadraticCurveTo(x + 32, y - 200, x + 32, y - 180); q.lineTo(x + 32, y - 122); q.closePath(); });
  leaf(g, pan, [x - 32, y - 206, 64, 84], { lw: 2, rimW: 4 });
  g.fillStyle = 'rgba(100,54,6,.65)'; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 14, y - 160 + Math.sin(a) * 14, 1.8, 0, TAU); g.fill(); }
  const gab = P2(q => { q.moveTo(x - 58, y - 206); q.lineTo(x, y - 262); q.lineTo(x + 58, y - 206); q.closePath(); }); paint(g, gab, VERM, VERM_D, 6, 2.4);
  pearlLine(g, [[x - 50, y - 212], [x, y - 254], [x + 50, y - 212]], 12, 2.2, .85);
  gpush(x, y - 160, 70, 1.1);
}
function drawTree(g, T, front) {
  const { x, y, r, th } = T, cy = y - th - r * .55;
  if (!front) { if (T.cyp) return;
    const tr = P2(q => { q.moveTo(x - 12, y); q.quadraticCurveTo(x - 8, y - th * .6, x - 18, cy + r * .4); q.lineTo(x + 16, cy + r * .4); q.quadraticCurveTo(x + 7, y - th * .6, x + 13, y); q.closePath(); });
    paint(g, tr, '#7a4a26', '#4f2c12', 6, 2.4); hiLine(g, [[x - 5, y - 10], [x - 4, y - th * .7]], 2, .55);
    return;
  }
  const R = mulberry(50 + T.seed);
  if (T.cyp) {
    const h = r * 5.2, top = y - h, cp = P2(q => { q.moveTo(x, top); q.bezierCurveTo(x + r * .9, top + h * .35, x + r * 1.0, y - h * .25, x + r * .35, y - 20); q.lineTo(x - r * .35, y - 20); q.bezierCurveTo(x - r * 1.0, y - h * .25, x - r * .9, top + h * .35, x, top); q.closePath(); });
    paint(g, cp, VERDI_D, '#163f33', r * .22, 2.6);
    g.save(); g.clip(cp); g.strokeStyle = VERDI; g.lineWidth = 2.6; for (let i = 1; i < 9; i++) { const yy = top + h * i / 9.5, ww = r * .7 * Math.sin(Math.PI * i / 9.5); g.beginPath(); g.moveTo(x - ww, yy + 10); g.quadraticCurveTo(x, yy - 8, x + ww, yy + 10); g.stroke(); } g.restore();
    hiLine(g, [[x - r * .25, top + h * .12], [x - r * .55, top + h * .45], [x - r * .5, y - h * .3]], 2.2, .6);
    for (let i = 0; i < 3; i++) triad(g, x - r * .1 + (R() - .5) * r * .5, top + h * (.25 + .2 * i), 2.4, .8, R() * TAU);
    return;
  }
  const pts = []; for (let k = 0; k < 64; k++) { const a = k / 64 * TAU, rr = r * (1 + .07 * Math.abs(Math.sin(a * 6))); pts.push([x + Math.cos(a) * rr, cy + Math.sin(a) * rr * .92]); }
  const cr = polyPath(pts, true);
  paint(g, cr, VERD, VERD_D, r * .2, 2.8);
  g.save(); g.clip(cr); g.strokeStyle = VERD_L; g.lineWidth = 2.6; g.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const a = R() * TAU, rr = Math.sqrt(R()) * r * .8, lx = x + Math.cos(a) * rr, ly = cy + Math.sin(a) * rr; g.beginPath(); g.arc(lx, ly, 10 + R() * 6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.restore();
  g.strokeStyle = 'rgba(255,252,238,.82)'; g.lineWidth = 2.6 * LWH; g.beginPath(); g.arc(x, cy, r * .82, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
  pearls(g, x, cy, r * .9, 9, 2.4, .85, Math.PI * 1.5, Math.PI * 1.95);
  for (let i = 0; i < 4; i++) { const a = R() * TAU, rr = Math.sqrt(R()) * r * .6; triad(g, x + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2.4, .8, R() * TAU); }
  for (const [fx, fy] of T.fruit) { const X = x + fx, Y = cy + fy, c = P2(q => q.arc(X, Y, 13, 0, TAU));
    g.fillStyle = 'rgba(20,40,20,.45)'; g.beginPath(); g.arc(X + 2.5, Y + 3, 13, 0, TAU); g.fill();
    leaf(g, c, [X - 13, Y - 13, 26, 26], { lw: 1.8, rimW: 2.5 }); gpush(X, Y, 44, 1); }
}
function drawCloud(g, c) {
  const n = 14, pts = []; for (let k = 0; k <= n; k++) { const u = k / n; pts.push([c.x - c.w / 2 + u * c.w, c.y - Math.sin(u * Math.PI) * 18 * c.s]); }
  const th = 70 * c.s, top = [], bot = [], C = catmull(pts, 4);
  for (let i = 0; i < C.length; i++) { const u = i / (C.length - 1), env = Math.sin(u * Math.PI), b = c.bumps[Math.floor(u * 8.999)], sc = Math.abs(Math.sin(u * Math.PI * 9)) * 22 * c.s * b;
    top.push([C[i][0], C[i][1] - th * env * .7 - sc * env]); bot.push([C[i][0], C[i][1] + th * env * .3]); }
  const p = polyPath(top.concat(bot.reverse()), true);
  g.fillStyle = '#eef0f8'; g.fill(p); rimShade(g, p, 'rgba(110,140,210,.65)', 16); ink(g, p, 2.4); maskErase(g, p);
  g.strokeStyle = 'rgba(80,110,190,.65)'; g.lineWidth = 2.6; for (let k = 1; k < 5; k++) { const i = Math.floor(k / 5 * (C.length - 1)); g.beginPath(); g.arc(C[i][0], C[i][1] - th * .12, th * .26, Math.PI * .1, Math.PI * 1.3); g.stroke(); }
  pearlLine(g, bot.slice(Math.floor(bot.length * .2), Math.floor(bot.length * .8)).map(q => [q[0], q[1] - 9]), 18 * c.s, 2.2, .7);
}

// ---------------------------------------------------------------- the girl (feet at 0,0; facing +x; ~250 units tall)
// layers 0..1: a = gold of the lamp, b = colour, c = ink and white lead (used when she is painted in, layer by layer)
// lift 0..1 raises the lamp from her side to above her head
function girlRig(lift) {
  const L = lift, hand = [lerp(44, 46, L), lerp(-122, -250, L)], tip = [lerp(80, 72, L), lerp(-156, -326, L)];
  return { hand, tip, lamp: [tip[0] + 4, tip[1] + 35], elbow: [lerp(28, 40, L), lerp(-140, -200, L)], hx: lerp(14, 0, L), hy: lerp(-210, -212, L), tilt: lerp(-.06, -.34, L) };
}
function drawGirl(g, G, o = {}) {
  const { x, y, dir } = G, s = o.sc ?? 1.1, lay = o.layers ?? 1, la = clamp(lay * 3), lb = clamp(lay * 3 - 1), lc = clamp(lay * 3 - 2);
  const lift = o.lift ?? (G.lift || 0), step = o.step ?? 0, bob = o.bob ?? 0;
  const rg = girlRig(lift), { hand, tip, lamp, elbow, hx, hy, tilt } = rg;
  g.save(); g.translate(x, y + bob); g.scale(dir * s, s);
  const cloak = P2(q => { q.moveTo(8, -186); q.bezierCurveTo(-14, -190, -34, -176, -42, -140); q.bezierCurveTo(-52, -92, -64, -40, -84 - step * 6, -6); q.bezierCurveTo(-64, 0, -46, -2, -32, -10);
    q.bezierCurveTo(-26, -60, -18, -120, -2, -160); q.closePath(); });
  const robe = P2(q => { q.moveTo(-10, -184); q.bezierCurveTo(4, -190, 18, -186, 22, -170); q.bezierCurveTo(28, -120, 38, -54, 50 + step * 7, -3); q.bezierCurveTo(22, 5, -20, 5, -52 - step * 5, -3); q.bezierCurveTo(-42, -56, -28, -124, -10, -184); q.closePath(); });
  const hairP = () => P2(q => { q.moveTo(12, -16); q.bezierCurveTo(4, -28, -18, -28, -24, -10); q.bezierCurveTo(-30, 6, -30, 24, -40, 40); q.bezierCurveTo(-30, 44, -20, 36, -14, 22); q.bezierCurveTo(-10, 12, -6, 2, -6, -6); q.bezierCurveTo(-2, -12, 8, -12, 16, -8); q.closePath(); });
  const arm = tubePath([[4, -170], elbow, hand], [17, 14, 12]);
  const face = P2(q => q.ellipse(hx, hy, 18, 21, tilt, 0, TAU)), hd = P2(q => q.arc(hand[0], hand[1], 7.5, 0, TAU));
  if (lb > 0) {
    g.save(); g.globalAlpha = lb;
    for (const sx of [-12, 12]) { const sh = P2(q => q.ellipse(sx + (sx > 0 ? step * 7 : -step * 5), 1, 13, 6, 0, 0, TAU)); g.fillStyle = INK; g.fill(sh); }
    g.fillStyle = VERM; g.fill(robe); rimShade(g, robe, VERM_D, 9); maskErase(g, robe);
    g.fillStyle = ULTRA; g.fill(cloak); rimShade(g, cloak, ULTRA_D, 8); maskErase(g, cloak);
    const neck = P2(q => q.rect(hx - 9, hy + 12, 14, 18)); g.fillStyle = '#efcdb0'; g.fill(neck); maskErase(g, neck);
    g.fillStyle = '#f4d8bd'; g.fill(face); rimShade(g, face, '#dcae8e', 3.5); maskErase(g, face);
    g.save(); g.translate(hx, hy); g.rotate(tilt); const hair = hairP(); g.fillStyle = '#b5713a'; g.fill(hair); rimShade(g, hair, '#7a4518', 5); maskErase(g, hair); g.restore();
    g.fillStyle = VERM_L; g.fill(arm); rimShade(g, arm, VERM_D, 5); maskErase(g, arm);
    const st = polyPath([[hand[0] - (tip[0] - hand[0]) * .3, hand[1] - (tip[1] - hand[1]) * .3], tip]); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 4 + 3.5 * LWK; g.stroke(st); g.strokeStyle = '#8a5a30'; g.lineWidth = 4; g.stroke(st);
    g.fillStyle = '#f4d8bd'; g.fill(hd); maskErase(g, hd);
    g.restore();
    if (lc > 0) { g.save(); g.globalAlpha = lc;
      [robe, cloak, face, arm, hd].forEach(p => ink(g, p, 2.4));
      g.save(); g.translate(hx, hy); g.rotate(tilt); ink(g, hairP(), 2.2);
      g.strokeStyle = '#7a4518'; g.lineWidth = 1.7; for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(-6 - k * 5, -20 + k * 2); g.bezierCurveTo(-16 - k * 4, -6, -18 - k * 4, 14, -26 - k * 4, 34); g.stroke(); }
      hiLine(g, [[-2, -22], [-14, -20], [-20, -10]], 2, .7);
      g.strokeStyle = '#5a3420'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(3, -7); g.quadraticCurveTo(8, -10, 13, -7); g.stroke();
      g.fillStyle = '#2f1d12'; g.beginPath(); g.ellipse(8, -1, 2.2, 2.8, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(15, -3); g.quadraticCurveTo(19, 5, 15, 7); g.stroke();
      g.strokeStyle = '#b5523e'; g.lineWidth = 1.9; g.beginPath(); g.moveTo(7, 12); g.quadraticCurveTo(10, 14, 13, 12); g.stroke();
      g.fillStyle = 'rgba(217,122,138,.4)'; g.beginPath(); g.arc(2, 6, 5, 0, TAU); g.fill();
      g.restore();
      hiLine(g, [[-6, -156], [-14, -100], [-26, -34], [-32, -8]], 2.2, .75); hiLine(g, [[10, -150], [16, -86], [24, -14]], 2, .6); hiLine(g, [[-6, -184], [-30, -160], [-40, -120]], 2.2, .7);
      g.strokeStyle = VERM_D; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-34, -64); g.quadraticCurveTo(-28, -32, -38, -6); g.stroke(); g.beginPath(); g.moveTo(26, -76); g.quadraticCurveTo(34, -40, 36, -6); g.stroke();
      g.strokeStyle = ULTRA_D; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-30, -150); g.quadraticCurveTo(-46, -90, -62, -16); g.stroke();
      // white-lead pearls: a row above the hem, the cloak's front edge, the cuff
      pearlLine(g, [[-46 - step * 4, -17], [-20, -12], [20, -12], [44 + step * 6, -17]], 9, 2.2, .9);
      pearlLine(g, [[-6, -164], [-20, -120], [-28, -60], [-34, -14]], 11, 2, .85);
      triad(g, -2, -134, 2, .9); triad(g, 6, -64, 2, .9);
      g.restore(); }
  }
  if (la > 0) { g.save(); g.globalAlpha = la;
    leafCord(g, P2(q => { q.moveTo(-50 - step * 5, -7); q.bezierCurveTo(-20, 0, 20, 0, 48 + step * 7, -7); }), 6.5, { ink: 2.4 });
    leafCord(g, P2(q => { q.moveTo(-24, -116); q.quadraticCurveTo(2, -110, 28, -118); }), 4.5, { ink: 2 });
    leafCord(g, P2(q => { q.moveTo(-4, -186); q.lineTo(8, -186); }), 5.5, { ink: 2 });
    g.restore(); }
  drawLantern(g, lamp[0], lamp[1], tip, la, o.flame ?? 1, o.t || 0);
  g.restore();
  if (la > 0) gpush(x, y - 8, 80, .8);
  const M = new DOMMatrix().translate(x, y + bob).scale(dir * s, s), q = new DOMPoint(lamp[0], lamp[1]).matrixTransform(M);
  return { lamp: [q.x, q.y] };
}
function drawAureole(g, G, sc, k) {   // a round gold glory behind her (as painters mark the holy or the chosen): vermilion ring, pearls, punched rays
  const cx = G.x, cy = G.y - 128 * sc, R = 118 * sc * eo(k); if (R < 2) return;
  const ring = P2(q => q.arc(cx, cy, R + 12 * sc, 0, TAU)), disc = P2(q => q.arc(cx, cy, R, 0, TAU));
  g.fillStyle = VERM; g.fill(ring); rimShade(g, ring, VERM_D, 5 * sc); ink(g, ring, 2.4); maskErase(g, ring);
  leaf(g, disc, [cx - R, cy - R, R * 2, R * 2], { lw: 2, rimW: 6 * sc, dim: .1 });
  g.save(); g.clip(disc); g.strokeStyle = 'rgba(100,54,6,.5)'; g.lineWidth = 2;
  for (let a = 0; a < 24; a++) { const an = a / 24 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(an) * R * .35, cy + Math.sin(an) * R * .35); g.lineTo(cx + Math.cos(an) * R * .92, cy + Math.sin(an) * R * .92); g.stroke(); }
  g.restore();
  pearls(g, cx, cy, R + 6 * sc, 28, 2.4 * sc, .9);
  gpush(cx, cy - R * .5, 120 * sc, 1.1);
}
function drawLantern(g, x, y, tip, la, flame, t) {
  if (la <= 0) return;
  g.save(); g.globalAlpha = la;
  g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(tip[0], tip[1]); g.lineTo(x, y - 30); g.stroke();
  const glass = P2(q => { q.moveTo(x - 14, y - 22); q.lineTo(x + 14, y - 22); q.lineTo(x + 17, y + 14); q.lineTo(x - 17, y + 14); q.closePath(); });
  g.fillStyle = flame > 0 ? '#f3d28c' : '#3a3550'; g.fill(glass); maskErase(g, glass);
  if (flame > 0) {
    const f = Math.floor(t * 10) % 3, wob = [0, 1.5, -1.2][f], hgt = [0, 2, -1.5][f];
    const fl = (w, h, c) => { const p = P2(q => { q.moveTo(x, y + 9); q.bezierCurveTo(x - w, y + 6, x - w * .7, y - h * .5, x + wob, y - h - hgt); q.bezierCurveTo(x + w * .7, y - h * .5, x + w, y + 6, x, y + 9); }); g.fillStyle = c; g.fill(p); return p; };
    const p1 = fl(9, 20, VERM); g.strokeStyle = 'rgba(42,26,16,.7)'; g.lineWidth = 1.2; g.stroke(p1); fl(6, 13, OCHRE_L); fl(3, 7, WHITE);
  }
  ink(g, glass, 1.6);
  const cap = P2(q => { q.moveTo(x - 20, y - 22); q.quadraticCurveTo(x - 16, y - 40, x, y - 42); q.quadraticCurveTo(x + 16, y - 40, x + 20, y - 22); q.closePath(); });
  leaf(g, cap, [x - 20, y - 42, 40, 22], { lw: 1.6, rimW: 2.5 });
  const base = P2(q => q.rect(x - 20, y + 13, 40, 8)); leaf(g, base, [x - 20, y + 13, 40, 8], { lw: 1.6, rimW: 2 });
  for (const bx of [-15, 0, 15]) leafCord(g, polyPath([[x + bx * .9, y - 22], [x + bx * 1.08, y + 14]]), 3, { ink: 1.4 });
  goldPat(g); const ring = P2(q => q.arc(x, y - 46, 5, 0, TAU)); g.strokeStyle = g.__gp; g.lineWidth = 3; g.stroke(ring); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(ring);
  g.restore();
}
// painted glory around the flame: thin gold rays (how a medieval painter draws light)
function drawLampGlory(g, L, a, t) {
  if (a <= 0) return;
  const [x, y] = L; goldPat(g); const zk = Math.min(1, 1.5 / Math.max(ZOOM, .01));
  for (let k = 0; k < 16; k++) { const an = k / 16 * TAU + .1, r0 = 44, r1 = r0 + ((k % 2 ? 40 : 84) * zk * (1 + .05 * Math.sin(t * 9 + k))) * a;
    const p = P2(q => { const w = .05; q.moveTo(x + Math.cos(an - w) * r0, y + Math.sin(an - w) * r0); q.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); q.lineTo(x + Math.cos(an + w) * r0, y + Math.sin(an + w) * r0); q.closePath(); });
    g.save(); g.fillStyle = g.__gp; g.fill(p); g.fillStyle = 'rgba(255,240,190,.3)'; g.fill(p); g.strokeStyle = 'rgba(42,26,16,.6)'; g.lineWidth = .8 * LWK; g.stroke(p); g.restore(); maskPath(g, p); }
}

// ---------------------------------------------------------------- the border (grows from the four corners; k 0..1)
function drawBorder(g, k = 1) {
  if (k <= 0) return;
  const b = BRD, segL = 300;
  g.save();
  const outer = P2(q => { q.rect(-10, -10, WW + 20, WH + 20); q.rect(b, b, WW - 2 * b, WH - 2 * b); });
  const clipG = P2(q => { const L = k * WW * .52, Lh = k * WH * .52; q.rect(-10, -10, L + 10, b + 10); q.rect(WW - L, -10, L + 10, b + 10); q.rect(-10, WH - b, L + 10, b + 10); q.rect(WW - L, WH - b, L + 10, b + 10);
    q.rect(-10, -10, b + 10, Lh + 10); q.rect(-10, WH - Lh, b + 10, Lh + 10); q.rect(WW - b, -10, b + 10, Lh + 10); q.rect(WW - b, WH - Lh, b + 10, Lh + 10); });
  g.clip(clipG); g.clip(outer, 'evenodd');
  const segs = [];
  for (let x = b; x < WW - b; x += segL) segs.push([x, 0, Math.min(segL, WW - b - x), b, 'h']), segs.push([x, WH - b, Math.min(segL, WW - b - x), b, 'h']);
  for (let y = b; y < WH - b; y += segL) segs.push([0, y, b, Math.min(segL, WH - b - y), 'v']), segs.push([WW - b, y, b, Math.min(segL, WH - b - y), 'v']);
  segs.forEach(([sx, sy, sw, sh, o]) => {
    const idx = o === 'h' ? Math.round((sx - b) / segL) : Math.round((sy - b) / segL), col = idx % 2 ? [VERM, VERM_D] : [ULTRA, ULTRA_D];
    const p = P2(q => q.rect(sx, sy, sw, sh)); g.fillStyle = col[0]; g.fill(p); rimShade(g, p, col[1], 12); maskErase(g, p);
    g.strokeStyle = 'rgba(255,252,238,.88)'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath();
    if (o === 'h') { const cy = sy + sh / 2; for (let x = sx + 20; x <= sx + sw - 20; x += 4) { const u = (x - sx) / 60 * TAU; const yy = cy + Math.sin(u) * 16; x === sx + 20 ? g.moveTo(x, yy) : g.lineTo(x, yy); } }
    else { const cx = sx + sw / 2; for (let y = sy + 20; y <= sy + sh - 20; y += 4) { const u = (y - sy) / 60 * TAU; const xx = cx + Math.sin(u) * 16; y === sy + 20 ? g.moveTo(xx, y) : g.lineTo(xx, y); } }
    g.stroke(); g.fillStyle = 'rgba(255,252,238,.9)';
    for (let j = 0; j < 10; j++) { const u = (j + .5) / 10; const dx = o === 'h' ? sx + sw * u : sx + sw / 2 + (j % 2 ? 30 : -30), dy = o === 'h' ? sy + sh / 2 + (j % 2 ? 30 : -30) : sy + sh * u; g.beginPath(); g.arc(dx, dy, 4.5, 0, TAU); g.fill(); }
    ink(g, p, 2.4);
  });
  for (let x = b; x <= WW - b; x += segL) for (const yy of [b / 2, WH - b / 2]) { const c = P2(q => star8(q, x, yy, 32, .45)); leaf(g, c, [x - 32, yy - 32, 64, 64], { lw: 2.2 }); gpush(x, yy, 80, .8); }
  for (let y = b; y <= WH - b; y += segL) for (const xx of [b / 2, WW - b / 2]) { const c = P2(q => star8(q, xx, y, 32, .45)); leaf(g, c, [xx - 32, y - 32, 64, 64], { lw: 2.2 }); gpush(xx, y, 80, .8); }
  for (const [cx, cy] of [[b / 2, b / 2], [WW - b / 2, b / 2], [b / 2, WH - b / 2], [WW - b / 2, WH - b / 2]]) {
    const sq = P2(q => q.rect(cx - b / 2, cy - b / 2, b, b)); leaf(g, sq, [cx - b / 2, cy - b / 2, b, b], { lw: 2.6, rimW: 8 });
    const qf = P2(q => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; q.moveTo(cx + Math.cos(a) * 22 + 20, cy + Math.sin(a) * 22); q.arc(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, 20, 0, TAU); } });
    g.fillStyle = ULTRA; g.fill(qf); ink(g, qf, 2.2); maskErase(g, qf);
    const dot = P2(q => q.arc(cx, cy, 12, 0, TAU)); leaf(g, dot, [cx - 12, cy - 12, 24, 24], { lw: 1.8 }); gpush(cx, cy, 90, 1);
    pearls(g, cx, cy, 48, 16, 3, .9);
  }
  g.restore();
  const fil = (inset, w) => { const L = k * WW * .52, Lh = k * WH * .52; const p = new Path2D();
    const e = inset; p.moveTo(e, e + Lh); p.lineTo(e, e); p.lineTo(e + L, e); p.moveTo(WW - e - L, e); p.lineTo(WW - e, e); p.lineTo(WW - e, e + Lh);
    p.moveTo(WW - e, WH - e - Lh); p.lineTo(WW - e, WH - e); p.lineTo(WW - e - L, WH - e); p.moveTo(e + L, WH - e); p.lineTo(e, WH - e); p.lineTo(e, WH - e - Lh); leafCord(g, p, w, { ink: 3 }); };
  fil(8, 13); fil(b - 2, 11);
}

// ---------------------------------------------------------------- the end plaque in the lower border: frame, title in bole → gilded → flash, two lines
const PLQ = { x0: 1720, x1: 3400, y0: 2140, y1: 2640 };
function drawPlaque(g, t, T0) {
  const k = ss(seg(t, T0, T0 + .6)); if (k <= 0) return;
  const { x0, x1, y0, y1 } = PLQ, cx = (x0 + x1) / 2, hw = (x1 - x0) / 2 * (.3 + .7 * eo(k)), cy = (y0 + y1) / 2, hh = (y1 - y0) / 2;
  const outer = P2(q => { const r = 40; q.moveTo(cx - hw + r, cy - hh); q.lineTo(cx + hw - r, cy - hh); q.arc(cx + hw - r, cy - hh + r, r, -Math.PI / 2, 0); q.lineTo(cx + hw, cy + hh - r); q.arc(cx + hw - r, cy + hh - r, r, 0, Math.PI / 2); q.lineTo(cx - hw + r, cy + hh); q.arc(cx - hw + r, cy + hh - r, r, Math.PI / 2, Math.PI); q.lineTo(cx - hw, cy - hh + r); q.arc(cx - hw + r, cy - hh + r, r, Math.PI, Math.PI * 1.5); q.closePath(); });
  g.save(); g.translate(8, 12); g.fillStyle = 'rgba(20,10,30,.35)'; g.fill(outer); g.restore();
  leaf(g, outer, [cx - hw, cy - hh, hw * 2, hh * 2], { lw: 3, rimW: 10 });
  const mid = P2(q => q.rect(cx - hw + 26, cy - hh + 26, hw * 2 - 52, hh * 2 - 52)); paint(g, mid, VERM, VERM_D, 8, 2.6);
  const inner = P2(q => q.rect(cx - hw + 44, cy - hh + 44, hw * 2 - 88, hh * 2 - 88));
  g.fillStyle = VELL; g.fill(inner); g.save(); g.clip(inner); g.globalAlpha = .45; g.fillStyle = g.__sp || (g.__sp = g.createPattern(SPKC, 'repeat')); g.fillRect(cx - hw, cy - hh, hw * 2, hh * 2); g.restore();
  rimShade(g, inner, '#cdb88c', 14); ink(g, inner, 2.4); maskErase(g, inner);
  pearlLine(g, [[cx - hw + 35, cy - hh + 35], [cx + hw - 35, cy - hh + 35]], 22, 3.2, .9);
  pearlLine(g, [[cx - hw + 35, cy + hh - 35], [cx + hw - 35, cy + hh - 35]], 22, 3.2, .9);
  if (k < 1) return;
  // title: first lettered in red bole, then the leaf is laid over it and burnished (a flash), then the closing line is written
  const tb = seg(t, T0 + .5, T0 + 1.1), tg = seg(t, T0 + 1.2, T0 + 1.7), tl = seg(t, T0 + .75, T0 + 1.45);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const title = OVR.title || '', maxW = hw * 2 - 150;
  let tz = 128; g.font = `${tz}px "Uncial Antiqua"`; while (g.measureText(title).width > maxW && tz > 56) { tz -= 6; g.font = `${tz}px "Uncial Antiqua"`; }
  const TF = `${tz}px "Uncial Antiqua"`, ty = OVR.end.length > 1 ? cy - 70 : cy - 40;
  const tw = g.measureText(title).width;
  if (title && tb > 0) { g.save(); g.beginPath(); g.rect(cx - tw / 2 - 10, ty - 130, (tw + 20) * eo(tb), 170); g.clip();
    g.fillStyle = BOLE; g.fillText(title, cx, ty); g.restore(); }
  if (title && tg > 0) {
    g.save(); g.beginPath(); g.rect(cx - tw / 2 - 10, ty - 130, (tw + 20) * eo(tg), 170); g.clip();
    goldPat(g); g.fillStyle = g.__gp; g.fillText(title, cx, ty);
    g.fillStyle = 'rgba(255,240,180,.18)'; g.fillText(title, cx, ty);
    g.lineWidth = 2.2 * LWK; g.strokeStyle = 'rgba(70,36,6,.9)'; g.strokeText(title, cx, ty);
    g.restore();
    if (MK) { MK.g.setTransform(MK.pre.multiply(g.getTransform())); MK.g.font = TF; MK.g.textAlign = 'center'; MK.g.textBaseline = 'alphabetic'; MK.g.fillStyle = '#fff';
      MK.g.save(); MK.g.beginPath(); MK.g.rect(cx - tw / 2 - 10, ty - 130, (tw + 20) * eo(tg), 170); MK.g.clip(); MK.g.fillText(title, cx, ty); MK.g.restore(); }
  }
  if (tl > 0 && OVR.end.length) {
    g.save(); g.beginPath(); g.rect(cx - hw, ty + 10, hw * 2 * eo(tl), hh * 2); g.clip();
    let ez = 82; g.font = `italic ${ez}px "IM Fell English"`; while (Math.max(...OVR.end.map(l => g.measureText(l).width)) > maxW && ez > 40) { ez -= 4; g.font = `italic ${ez}px "IM Fell English"`; }
    g.textAlign = 'center'; g.fillStyle = '#5c3a1e';
    OVR.end.forEach((l, k) => g.fillText(l, cx, ty + 104 + k * ez * 1.1));
    g.restore();
  }
}

// ---------------------------------------------------------------- whole world
// st: { dim, sun: {dim, rayDim, glory, ring}, girls: [{G, layers, flame, lift}], walker: {G, step, lift, bob}, border, plaque: T0, t }
function drawWorld(g, st) {
  DIM = st.dim; GP = [];
  drawSky(g); drawStars(g); drawSun(g, st.sun || { dim: st.dim, glory: 0 });
  for (const c of WD.clouds) if (c.y < 1200) drawCloud(g, c);
  for (const S of WD.far) drawSpire(g, S);
  for (const S of WD.mid) drawSpire(g, S);
  for (const S of WD.massif) drawSpire(g, S);
  drawMeadow(g); drawRiver(g); drawPath(g); drawBridge(g); drawChapel(g); drawTown(g);
  for (const S of WD.shrines) drawShrine(g, S);
  for (const c of WD.clouds) if (c.y >= 1200) drawCloud(g, c);
  const items = [];
  WD.trees.forEach(T => items.push({ y: T.y, f: () => { drawTree(g, T, false); drawTree(g, T, true); } }));
  const lamps = [];
  (st.girls || []).filter(o => o.layers > 0).forEach(o => items.push({ y: o.G.y + 1, f: () => { if (o.aur > 0) drawAureole(g, o.G, o.sc || 1.1, o.aur); const r = drawGirl(g, o.G, { layers: o.layers, flame: o.flame, lift: o.lift, sc: o.sc, t: st.t }); if (o.flame > 0 && o.layers > .34) lamps.push(r.lamp); } }));
  if (st.walker) items.push({ y: st.walker.G.y + 1, f: () => { const r = drawGirl(g, st.walker.G, { step: st.walker.step, lift: st.walker.lift, bob: st.walker.bob, flame: 1, t: st.t }); lamps.push(r.lamp); } });
  items.sort((a, b) => a.y - b.y).forEach(it => it.f());
  drawBorder(g, st.border || 0);
  if (st.plaque != null) drawPlaque(g, st.t, st.plaque);
  return lamps;
}

// 借来的光 Borrowed Light: one timeline. 8 shots written on a 51.8 s story clock, shown on a 46.8 s film clock (WK below).
// Light: radial (a lamp, the sun), bands (a raking sweep) and rings (light spreading from a touch). It reaches only gold,
// computed per pixel per leaf square (each square has its own tilt), see glintPass.

// The film clock (what the viewer sees, 0–46.8 s) is mapped onto the story clock that the shots are written in.
// Faster walk, a short summit, the touch as the hardest beat, a longer final hold.
const WK = [[0, 0], [5.4, 6.0], [11.6, 12.6], [16.4, 18.4], [19.6, 22.65], [22.0, 25.625], [24.4, 28.0], [28.6, 33.2], [30.7, 35.4], [31.5, 36.6], [33.7, 39.2], [38.7, 44.2], [41.0, 46.0], [46.8, 51.8]];
const WARP = monotone(WK);
function INV(to) { let a = 0, b = WK[WK.length - 1][0]; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (WARP(m) < to) a = m; else b = m; } return (a + b) / 2; }
const DUR = 46.8, SDUR = 51.8;
const SHOTS = [[0, 1], [6.0, 2], [12.6, 3], [18.4, 4], [28.0, 5], [33.2, 6], [39.2, 7], [46.0, 8]];
const shotOf = t => SHOTS.reduce((a, s) => t >= s[0] ? s[1] : a, 1);
// [start, end (text complete until), 中文, English]  (voice start = start; end ≥ voice length + 0.6 s)
const SUBS = [   // film clock
  [0.6, 4.85, '在这个画出来的世界里，会发光的都是金子。', 'In the painted world, everything that shines is gold.'],
  [5.5, 8.65, '可金子自己不会发光。', 'But gold has no light of its own.'],
  [8.85, 11.95, '有一天夜里，连太阳也熄了。', 'One night, even the sun went out.'],
  [12.15, 16.15, '于是一个女孩提起最后一盏灯，开始往山上走。', 'So a girl took the last lamp, and began to climb.'],
  [16.6, 20.75, '她走到哪里，哪里的金子就想起了怎么发光。', 'Wherever she passed, the gold remembered how to shine.'],
  [20.9, 24.1, '她一走过，金子又睡着了。', 'Behind her, it fell asleep again.'],
  [24.5, 28.5, '到了山顶，太阳只是一片冰冷的金箔。', 'At the top, the sun was only a cold disc of leaf.'],
  [28.75, 31.2, '她举起了灯。', 'And she lifted her lamp.'],
  [34.0, 37.15, '金子不留自己的光。', 'Gold keeps no light of its own.'],
  [37.3, 40.6, '它只把得到的，还回去。', 'It only gives back what it is given.']];
const PLAQUE_T0 = 46.25;   // story clock (film 41.25)

let FR, FRg, MC, MCg, OCC, OCCg, OCCd = null;
function resetCtx(g) { if (g.reset) g.reset(); g.__gp = g.__sp = g.__paint = g.__gf = g.__gff = null; }

// ---------------------------------------------------------------- light
function lightAt(lights, x, y) {
  let v = 0; for (const L of lights) {
    if (L.type === 'r') { const d = Math.hypot(x - L.x, y - L.y) / L.r; if (d < 1) v += L.a * Math.pow(1 - d, 1.4); }
    else if (L.type === 'b') { const d = ((x - L.x) * L.nx + (y - L.y) * L.ny) / L.w; v += L.a * Math.exp(-d * d); }
    else if (L.type === 'o') { const d = (Math.hypot(x - L.x, y - L.y) - L.rad) / L.w; v += L.a * Math.exp(-d * d); }
  } return v;
}
// per pixel: where the mask says gold, find the leaf square (world grid, or a screen grid for leaf drawn in screen space),
// its tilt, and add light: squares facing the light flash, the others stay darker. The leaf's own texture is brightened
// (multiplied), so a lit square still shows its mottle and seams instead of turning into flat yellow.
const SCR_LS = .6;   // screen leaf: 1 px = 1 unit
function glintPass(M, lights, amb) {
  if (!lights.length && amb <= 0) { if (GWD) GWD.fill(0); return; }
  const md = MCg.getImageData(0, 0, W, H).data, img = ctx.getImageData(0, 0, W, H), fd = img.data;
  if (!GW) { GW = cnv(W / 4, H / 4); GWg = GW.getContext('2d'); GWD = new Float32Array(W / 4 * H / 4); GWI = GWg.createImageData(W / 4, H / 4); }
  GWD.fill(0); const QW = W / 4;
  const inv = M.inverse(), ia = inv.a, ib = inv.b, ic = inv.c, id = inv.d, ie = inv.e, iff = inv.f;
  const Ls = lights.map(L => ({ ...L, r2: L.r ? L.r * L.r : 0 }));
  let ci = 1e9, cj = 1e9, nx = 1, ny = 0, th = 0, fam = 0, tone = 0, ox = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 4, A = md[p + 3]; if (A < 6) continue;
      const wx = ia * x + ic * y + ie, wy = ib * x + id * y + iff, scr = md[p + 1] < 128;
      const fx = scr ? x / SCR_LS : wx, fy = scr ? y / SCR_LS : wy;
      const j = Math.floor(fy / LS), ro = rowOff(j), i = Math.floor((fx + ro) / LS), gk = scr ? .6 : 1;
      if (i !== ci || j !== cj) { ci = i; cj = j; ox = ro; th = leafTilt(i, j); nx = Math.cos(th); ny = Math.sin(th); const fa = .5 + .5 * Math.cos(th - .9); fam = fa * fa * fa * fa; tone = leafTone(i, j); }
      // the leaf is not flat: each square is a little cupped along its tilt
      const lu = (fx + ox) / LS - i - .5, lv = fy / LS - j - .5, cup = 1 + .55 * (lu * nx + lv * ny);
      let R = amb * (.55 + .55 * fam);
      for (let k = 0; k < Ls.length; k++) { const L = Ls[k];
        if (L.type === 'r') { const dx = wx - L.x, dy = wy - L.y, d2 = dx * dx + dy * dy; if (d2 >= L.r2) continue; const d = Math.sqrt(d2), v = L.a * Math.pow(1 - d / L.r, 1.4);
          let f = .5 + .5 * (dx * nx + dy * ny) / (d + 1e-3); f *= f; R += v * (.5 + .75 * f); }
        else if (L.type === 'b') { const dd = ((wx - L.x) * L.nx + (wy - L.y) * L.ny) / L.w; if (dd > 3 || dd < -3) continue; const v = L.a * Math.exp(-dd * dd);
          let f = .5 + .5 * Math.cos(dd * 1.9 + th); f *= f; R += v * (.45 + .8 * f); }
        else { const dx = wx - L.x, dy = wy - L.y, dd = (Math.sqrt(dx * dx + dy * dy) - L.rad) / L.w; if (dd > 3 || dd < -3) continue; const v = L.a * Math.exp(-dd * dd);
          let f = .5 + .5 * Math.cos(dd * 2.2 + th); f *= f; R += v * (.5 + .8 * f); }
      }
      if (R < .004) continue;
      const k = A / 255 * Math.min(R * cup * gk, 2.2) * (.9 + .2 * tone);
      if (k > .6) GWD[(y >> 2) * QW + (x >> 2)] += (k - .6);
      const f = .82 * (1 - Math.exp(-1.15 * k)), r0 = fd[p], g0 = fd[p + 1], b0 = fd[p + 2];
      fd[p] = Math.min(255, r0 * (1 + .5 * k) + (250 - r0) * f); fd[p + 1] = Math.min(232, g0 * (1 + .45 * k) + (204 - g0) * f); fd[p + 2] = Math.min(150, b0 * (1 + .2 * k) + (96 - b0) * f);
    }
  }
  ctx.putImageData(img, 0, 0);
}
let GW, GWg, GWD, GWI;
function glowPass(gain) {   // a soft halo around the brightest gold (the eye's bloom), from the quarter-size light record
  if (!GWD) return; const n = GWD.length, d = GWI.data;
  for (let i = 0; i < n; i++) { const v = Math.min(1, GWD[i] / 16 * gain); d[i * 4] = 255; d[i * 4 + 1] = 196; d[i * 4 + 2] = 110; d[i * 4 + 3] = 255 * v * v; }
  GWg.putImageData(GWI, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
  ctx.filter = 'blur(10px)'; ctx.globalAlpha = .55; ctx.drawImage(GW, 0, 0, W, H);
  ctx.filter = 'blur(36px)'; ctx.globalAlpha = .55; ctx.drawImage(GW, 0, 0, W, H);
  ctx.restore();
}
function hidden(M, x, y) { if (!OCCd) return false; const q = new DOMPoint(x, y).matrixTransform(M), X = Math.round(q.x), Y = Math.round(q.y); if (X < 0 || Y < 0 || X >= W || Y >= H) return false; return OCCd[(Y * W + X) * 4 + 3] > 100; }
function flashes(M, lights) {   // four-point flashes where the light is strongest on a piece of gold
  ctx.setTransform(M); ctx.globalCompositeOperation = 'lighter'; const z = Math.hypot(M.a, M.b);
  for (const p of GP) {
    const v = lightAt(lights, p.x, p.y) * p.k; if (v < .55 || hidden(M, p.x, p.y)) continue; const a = clamp((v - .55) * 1.4), r = Math.min(p.r * (.4 + .45 * a), 160 / z);
    const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * .5); rg.addColorStop(0, `rgba(255,246,215,${.4 * a})`); rg.addColorStop(1, 'rgba(255,232,160,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p.x, p.y, r * .5, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255,250,232,${.8 * a})`;
    for (const an of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) { const rr = an % (Math.PI / 2) ? r * .45 : r; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(an + .2); ctx.beginPath(); ctx.moveTo(-rr, 0); ctx.quadraticCurveTo(0, -rr * .06, rr, 0); ctx.quadraticCurveTo(0, rr * .06, -rr, 0); ctx.fill(); ctx.restore(); }
  }
  ctx.globalCompositeOperation = 'source-over';
}

// ---------------------------------------------------------------- subtitles: a vellum speech scroll across the foot of the picture
function subAt(t) {   // the scroll stays open across a short gap; returns {s, open, prev}
  let cur = null, idx = -1; SUBS.forEach((s, i) => { if (t >= s[0] - .25 && t < s[1] + .35) { cur = s; idx = i; } });
  if (!cur) return null;
  const prev = SUBS[idx - 1], next = SUBS[idx + 1];
  const joinedIn = prev && cur[0] - prev[1] < .9, joinedOut = next && next[0] - cur[1] < .9;
  const open = (joinedIn ? 1 : eo(seg(t, cur[0] - .25, cur[0] + .1))) * (joinedOut ? 1 : 1 - ss(seg(t, cur[1] + .05, cur[1] + .35)));
  return { s: cur, open, prev: joinedIn ? prev : null };
}
let BANDW = 0;   // one width for every line: the widest line of the film
function bandWidth(g) { if (!BANDW) SUBS.forEach(s => { g.font = '500 36px ZhSerif5'; const wz = g.measureText(s[2]).width; g.font = 'italic 32px FellI'; BANDW = Math.max(BANDW, wz, g.measureText(s[3]).width); }); return BANDW; }
const SHOTF = () => [null, shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot7];
function girlBoxes(t) {   // screen boxes of every visible her at film time t
  const ts = WARP(t), S = SHOTF()[shotOf(ts)](ts), M = camMatrix(S.c), out = [], st = S.st;
  const list = [...(st.girls || []).filter(o => o.layers > 0).map(o => ({ G: o.G, sc: o.sc || 1.1, aur: o.aur || 0 })), ...(st.walker ? [{ G: st.walker.G, sc: 1.1, aur: 0 }] : [])];
  for (const o of list) { const r = o.aur > 0 ? 135 * o.sc : 0, h = 300 * o.sc;
    out.push(screenBox(M, o.G.x - Math.max(110 * o.sc, r), o.G.y - Math.max(h, 128 * o.sc + r), o.G.x + Math.max(110 * o.sc, r), o.G.y + 10)); }
  return out;
}
function drawBanderole(g, t) {
  const A = OVR.sub; if (!A || A.open <= 0) return;
  const open = A.open;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = 'italic 50px "IM Fell English"'; const one = A.lines.length < 2, cx = W / 2, cy = one ? 970 : 952, hw = (Math.max(...A.lines.map(l => g.measureText(l).width)) / 2 + 70) * open, h = one ? 104 : 140;
  for (const sd of [-1, 1]) { const ex = cx + sd * hw; const tail = P2(q => { q.moveTo(ex - sd * 6, cy - h / 2 + 22); q.lineTo(ex + sd * 62, cy - h / 2 + 34); q.lineTo(ex + sd * 38, cy + 4); q.lineTo(ex + sd * 70, cy + h / 2 + 22); q.lineTo(ex - sd * 6, cy + h / 2 - 6); q.closePath(); });
    g.fillStyle = '#d8c69c'; g.fill(tail); rimShade(g, tail, '#a8926a', 8); g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(tail);
    const fold = P2(q => { q.moveTo(ex - sd * 3, cy + h / 2 - 6); q.lineTo(ex - sd * 3, cy + h / 2 + 14); q.lineTo(ex + sd * 24, cy + h / 2 + 2); q.closePath(); }); g.fillStyle = '#8a7552'; g.fill(fold); g.lineWidth = 2; g.stroke(fold); }
  const band = P2(q => { q.moveTo(cx - hw, cy - h / 2); q.bezierCurveTo(cx - hw * .4, cy - h / 2 - 10, cx + hw * .4, cy - h / 2 + 9, cx + hw, cy - h / 2); q.lineTo(cx + hw, cy + h / 2);
    q.bezierCurveTo(cx + hw * .4, cy + h / 2 + 9, cx - hw * .4, cy + h / 2 - 10, cx - hw, cy + h / 2); q.closePath(); });
  g.fillStyle = VELL; g.fill(band); g.save(); g.clip(band); g.globalAlpha = .5; g.fillStyle = g.__sp || (g.__sp = g.createPattern(SPKC, 'repeat')); g.fillRect(cx - hw, cy - h, hw * 2, h * 2); g.restore();
  rimShade(g, band, '#c9b386', 9); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(band);
  g.strokeStyle = 'rgba(255,252,238,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - hw + 12, cy - h / 2 + 7); g.lineTo(cx + hw - 12, cy - h / 2 + 6); g.stroke();
  g.save(); g.globalAlpha = clamp((open - .2) / .3); g.clip(band); g.beginPath(); g.rect(cx - hw, 0, hw * 2 * eo(A.wipe), H); g.clip();
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = 'italic 50px "IM Fell English"'; g.fillStyle = '#4a2c16';
  if (one) g.fillText(A.lines[0], cx, cy + 16); else { g.fillText(A.lines[0], cx, cy - 10); g.fillText(A.lines[1], cx, cy + 44); }
  g.restore();
}

// ---------------------------------------------------------------- the walk: arclength on the path over film time
let SW;   // monotone s(t)
function sAtX(x, ymin = 0, ymax = 1e9) { let bi = -1, bd = 1e18; WD.path.forEach((p, i) => { if (p[1] < ymin || p[1] > ymax) return; const d = Math.abs(p[0] - x); if (d < bd) { bd = d; bi = i; } }); return WD.pathL[bi]; }
function sNear(x, y) { let bi = 0, bd = 1e18; WD.path.forEach((p, j) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; bi = j; } }); return WD.pathL[bi]; }
function buildWalk() {
  const sEnd = WD.pathL[WD.pathL.length - 1];
  // three stretches, each continuous; the jumps between them are hidden by the rock wipe (22.65) and the cloud wipe (25.625)
  const A = monotone([[15.9, sNear(GIRLS[0].x, GIRLS[0].y)], [16.6, sNear(GIRLS[0].x, GIRLS[0].y) + 90], [20.0, sNear(1470, 2211)], [22.65, sAtX(2010, 1900, 2100)]]);
  const B = monotone([[22.65, sNear(3300, 1652)], [24.3, sNear(GIRLS[3].x, GIRLS[3].y)], [25.625, sNear(3240, 1440)]]);
  const C = monotone([[25.625, sNear(3545, 1282)], [27.2, sNear(3420, 1150)], [28.6, sEnd - 30], [29.3, sEnd]]);
  SW = t => t < 22.65 ? A(t) : t < 25.625 ? B(t) : C(t);
}
function walkerAt(t, lift = 0) {
  const s = SW(t), q = alongPath(WD.path, WD.pathL, s), moving = t > 15.9 && t < 29.3;
  const dir = Math.cos(q.a) >= 0 ? 1 : -1;
  return { G: { x: q.x, y: q.y + 2, dir }, step: moving ? Math.sin(t * 5.4) : 0, bob: moving ? -Math.abs(Math.sin(t * 5.4)) * 3 : 0, lift };
}

// ---------------------------------------------------------------- screen-space pieces of the painting (drawn into the frame before night)
let QF = null, ROCK = null, BIGC = null;
function buildOverlays() {
  // the near rock: a stepped pillar wider than the frame (so the cut under it is hidden), with two spires leaning off it
  const R = mulberry(77), Lf = [], Rf = [], n = 7, y0 = 1500, y1 = -500, hw = 1520;
  for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n), xl = -hw + (R() - .5) * 120 + i * 30, xr = hw + (R() - .5) * 120 - i * 30;
    if (i > 0 && i < n) { const r1 = 60 + R() * 90, r2 = 60 + R() * 90; Lf.push([xl - r1, y + 70], [xl - r1, y], [xl + r1 * .3, y]); Rf.push([xr + r2, y + 70], [xr + r2, y], [xr - r2 * .3, y]); }
    else { Lf.push([xl, y]); Rf.push([xr, y]); } }
  ROCK = [{ pts: spirePts(-1750, 1500, 1000, 1500, -.12, R), col: MIDP.az[0], colD: MIDP.az[1], top: MIDP.az[2], bx: -1750, by: 1500, w: 1000, h: 1500 },
    { pts: spirePts(1800, 1500, 900, 1250, .13, R), col: MIDP.li[0], colD: MIDP.li[1], top: MIDP.li[2], bx: 1800, by: 1500, w: 900, h: 1250 },
    { pts: Lf.concat(Rf.reverse()), col: MIDP.ve[0], colD: MIDP.ve[1], top: MIDP.ve[2], bx: 0, by: 1500, w: 3040, h: 2000 }];
  const top = [], bot = [], nc = 26;
  for (let i = 0; i <= nc; i++) { const u = i / nc, x = -400 + u * 2720; top.push([x, -1000 - Math.abs(Math.sin(u * Math.PI * 7)) * 130 - 40 * Math.sin(u * 9)]); bot.push([x, 1000 + Math.abs(Math.sin(u * Math.PI * 6 + .7)) * 120]); }
  BIGC = { top, bot };
}
let OV, OVg, OM, OMg;
function quatrefoil(cx, cy, Lx, Ly, R) {   // the outer outline of four lobes (right, bottom, left, top)
  const C = [[cx + Lx, cy], [cx, cy + Ly], [cx - Lx, cy], [cx, cy - Ly]], P = [];
  for (let i = 0; i < 4; i++) { const A = C[i], B = C[(i + 1) % 4], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy), h = Math.sqrt(Math.max(0, R * R - d * d / 4));
    const p1 = [mx - dy / d * h, my + dx / d * h], p2 = [mx + dy / d * h, my - dx / d * h]; P.push(Math.hypot(p1[0] - cx, p1[1] - cy) > Math.hypot(p2[0] - cx, p2[1] - cy) ? p1 : p2); }
  return P2(q => { for (let i = 0; i < 4; i++) { const c = C[i], a0 = Math.atan2(P[(i + 3) % 4][1] - c[1], P[(i + 3) % 4][0] - c[0]), a1 = Math.atan2(P[i][1] - c[1], P[i][0] - c[0]); q.arc(c[0], c[1], R, a0, a1, false); } q.closePath(); });
}
function drawQuatrefoil(g, s, dimv) {   // the gold-ground roundel around the close-up: scale s about the screen centre
  if (!OV) { OV = cnv(W, H); OVg = OV.getContext('2d'); OM = cnv(W, H); OMg = OM.getContext('2d'); }
  const cx = W / 2, cy = H / 2, Lx = 250 * s, Ly = 205 * s, Rl = 300 * s, qf = e => quatrefoil(cx, cy, Lx, Ly, Rl + e * s);
  const open = qf(0), e3 = qf(10), e2 = qf(36), e1 = qf(46), all = P2(q => q.rect(-50, -50, W + 100, H + 100));
  const o = OVg; o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H); o.__gp = null;
  const saveMK = MK; MK = null;
  // gold ground with a punched diaper of lozenges and rosettes
  leaf(o, all, [-50, -50, W + 100, H + 100], { dim: dimv, line: false, rim: false, nomask: true, scale: SCR_LS });
  o.strokeStyle = 'rgba(100,54,6,.42)'; o.lineWidth = 1.4; const step = 64 * s;
  for (let k = -40; k <= 40; k++) { o.beginPath(); o.moveTo(cx + k * step, -60); o.lineTo(cx + k * step + 1300, 1240); o.stroke(); o.beginPath(); o.moveTo(cx + k * step, -60); o.lineTo(cx + k * step - 1300, 1240); o.stroke(); }
  o.fillStyle = 'rgba(100,54,6,.6)';
  for (let i = -20; i <= 20; i++) for (let j = -12; j <= 12; j++) { const x = cx + i * step, y = cy + j * step; if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    for (let a = 0; a < 6; a++) { o.beginPath(); o.arc(x + Math.cos(a * TAU / 6) * 7 * s, y + Math.sin(a * TAU / 6) * 7 * s, 1.9 * s, 0, TAU); o.fill(); } o.beginPath(); o.arc(x, y, 2.2 * s, 0, TAU); o.fill(); }
  // outer gold fillet sits on the ground; the vermilion band with pearls; inner gold fillet
  o.save(); o.translate(6 * s, 8 * s); o.fillStyle = 'rgba(40,20,4,.35)'; o.fill(e1); o.restore();
  o.fillStyle = VERM; o.fill(e2); rimShade(o, e2, VERM_D, 10 * s);
  o.save(); o.clip(e3); leaf(o, all, [-50, -50, W + 100, H + 100], { dim: dimv, line: false, rim: false, nomask: true, scale: SCR_LS }); o.restore();
  const band = new Path2D(); band.addPath(e2); band.addPath(e3);
  o.save(); o.clip(band, 'evenodd');
  for (let i = 0; i < 4; i++) { const c = [[cx + Lx, cy], [cx, cy + Ly], [cx - Lx, cy], [cx, cy - Ly]][i]; pearls(o, c[0], c[1], Rl + 23 * s, 40, 3.6 * s, .92); }
  o.restore();
  for (const p of [e1, e2, e3]) { o.strokeStyle = INK; o.lineWidth = 3.4; o.lineJoin = 'round'; o.stroke(p); }
  // cut the window
  o.globalCompositeOperation = 'destination-out'; o.fillStyle = '#000'; o.fill(open); o.globalCompositeOperation = 'source-over';
  o.strokeStyle = INK; o.lineWidth = 4; o.stroke(open);
  MK = saveMK;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(OV, 0, 0); g.restore();
  // the light mask: outside the window it is this frame's leaf (screen grid), the band and ink stay matte
  const m = OMg; m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H);
  m.fillStyle = '#f00'; m.fillRect(0, 0, W, H); m.globalCompositeOperation = 'destination-out'; m.fill(e2); m.globalCompositeOperation = 'source-over'; m.fill(e3);
  m.globalCompositeOperation = 'destination-out'; m.fill(open); m.globalCompositeOperation = 'source-over';
  if (MK) { MK.g.save(); MK.g.setTransform(1, 0, 0, 1, 0, 0);
    const out = new Path2D(); out.addPath(all); out.addPath(open); MK.g.globalCompositeOperation = 'destination-out'; MK.g.fill(out, 'evenodd');
    MK.g.globalCompositeOperation = 'source-over'; MK.g.drawImage(OM, 0, 0); MK.g.restore(); }
}
function drawRockWipe(g, u) {   // a near spire clump crossing the frame right → left (u 0..1)
  g.save(); g.translate(lerp(3500, -1580, u), 0);
  for (const S of ROCK) drawSpire(g, S);
  OCCg.setTransform(g.getTransform()); OCCg.fillStyle = '#000'; for (const S of ROCK) OCCg.fill(polyPath(S.pts, true));
  g.restore();
}
function drawCloudWipe(g, u) {   // a bank of scalloped cloud passing down the frame as the camera rises (u 0..1)
  const oy = lerp(-1300, 2380, u), { top, bot } = BIGC;
  g.save(); g.translate(0, oy);
  const tp = catmull(top, 6), bp = catmull(bot, 6), p = polyPath(tp.concat(bp.slice().reverse()), true);
  g.fillStyle = '#eef0f8'; g.fill(p); rimShade(g, p, 'rgba(110,140,210,.7)', 60); ink(g, p, 2.6); maskErase(g, p);
  OCCg.setTransform(g.getTransform()); OCCg.fillStyle = '#000'; OCCg.fill(p);
  g.strokeStyle = 'rgba(80,110,190,.6)'; g.lineWidth = 5;
  for (let r = 0; r < 7; r++) for (let k = 0; k < 7; k++) { const x = -200 + k * 380 + (r % 2) * 190, y = -760 + r * 250; g.beginPath(); g.arc(x, y, 70, Math.PI * .1, Math.PI * 1.3); g.stroke(); }
  pearlLine(g, tp.slice(4, tp.length - 4).map(q => [q[0], q[1] + 40]), 34, 3.2, .8);
  g.restore();
}

// ---------------------------------------------------------------- shots: each returns camera c, world state st, night, lights(lamps), amb, overlay
const CAM1_END = { x: 2400, y: 1320, z: .5, r: 0 };
function shot1(t) {
  const u = seg(t, .6, 6.0), e = eio(u), z = Math.exp(lerp(Math.log(26), Math.log(CAM1_END.z), e)), r = lerp(-.32, 0, eo2(u));
  const fin = [W / 2 + (BS.x - CAM1_END.x) * CAM1_END.z, H / 2 + (BS.y - CAM1_END.y) * CAM1_END.z];
  const ps = [lerp(W / 2, fin[0], e), lerp(H / 2, fin[1], e)], dx = (ps[0] - W / 2) / z, dy = (ps[1] - H / 2) / z;
  const c = { x: BS.x - (Math.cos(-r) * dx - Math.sin(-r) * dy), y: BS.y - (Math.sin(-r) * dx + Math.cos(-r) * dy), z, r };
  return { c, st: { dim: 1, sun: { dim: .8, glory: 0 }, t }, night: lerp(.82, 1, e), amb: lerp(.32, .3, e), lights: () => [{ type: 'b', x: SUN.x + 42, y: SUN.y + 42, nx: .7, ny: -.7, w: 90, a: .85 * ss(seg(t, 2.5, 4.5)) },
    { type: 'b', x: BS.x + .9 * lerp(-34, 46, seg(t, 0, 3.4)), y: BS.y + .44 * lerp(-34, 46, seg(t, 0, 3.4)), nx: .9, ny: .44, w: 16, a: 1.7 * (1 - ss(seg(t, 2.6, 3.6))) }] };
}
const cam2 = track([[6.0, [CAM1_END.x, CAM1_END.y, Math.log(.5)]], [8.6, [2750, 1150, Math.log(.66)]], [10.4, [3350, 800, Math.log(1.15)]], [12.6, [SUN.x, SUN.y + 10, Math.log(2.5)]]]);
function shot2(t) {
  const [x, y, lz] = cam2(t), c = { x, y, z: Math.exp(lz), r: lerp(0, .04, seg(t, 9, 12.6)) };
  const g1 = seg(t, 7.2, 8.7), g2 = seg(t, 10.0, 11.9);
  const lights = () => {
    const L = [];
    if (g1 > 0 && g1 < 1) L.push({ type: 'r', x: lerp(BS.x - 420, BS.x + 420, g1), y: lerp(BS.y + 60, BS.y - 60, g1), r: 300, a: .95 * Math.sin(Math.PI * g1) });
    if (g2 < 1) L.push({ type: 'b', x: SUN.x + .7 * lerp(-60, 420, ss(g2)), y: SUN.y - .7 * lerp(-60, 420, ss(g2)), nx: .7, ny: -.7, w: 90, a: .85 * (1 - ss(seg(t, 10.9, 11.9))) });
    return L;
  };
  return { c, st: { dim: 1, sun: { dim: lerp(.8, 1, ss(g2)), glory: 0 }, t }, night: 1, amb: lerp(.38, .2, seg(t, 6, 12.6)), lights };
}
const camIn3 = track([[12.6, [0, 0, Math.log(3.6)]], [13.4, [0, 0, Math.log(3.4)]], [16.0, [1, 0, Math.log(1.3)]], [16.3, [1, 0, Math.log(1.3)]]]);
function lift3(t) { return .15 + .3 * ss(seg(t, 14.4, 15.0)) - .45 * ss(seg(t, 15.5, 16.0)); }
function shot3(t) {
  const lift = lift3(t), standing = t < 15.9;
  const w = standing ? { G: { ...GIRLS[0] }, step: 0, bob: 0, lift } : walkerAt(t, 0);
  const L0 = girlRig(lift).lamp, lamp = [GIRLS[0].x + L0[0] * 1.1, GIRLS[0].y + L0[1] * 1.1];
  const [k, , lz] = camIn3(t);
  let c = { x: lerp(lamp[0], 780, k), y: lerp(lamp[1] + 70, 2120, k), z: Math.exp(lz), r: 0 };
  const pu = seg(t, 16.2, 18.4);
  if (pu > 0) { const c4 = cam4(18.4), e = eio(pu); c = { x: lerp(c.x, c4.x, e), y: lerp(c.y, c4.y, e), z: Math.exp(lerp(Math.log(c.z), Math.log(c4.z), e)), r: lerp(0, c4.r, e) }; }
  const qs = 1 + Math.pow(eio(seg(t, 16.3, 18.3)), 1.4) * 3.4;
  return { c, st: { dim: 1, sun: { dim: 1, glory: 0 }, walker: w, t }, night: 1, amb: .22, lamp: 1, lights: L => L.map(p => ({ type: 'r', x: p[0], y: p[1], r: 600, a: 1.25 })),
    overlay: g => { if (qs < 4.3) drawQuatrefoil(g, qs, 1); } };
}
function cam4(t) {
  const w = walkerAt(t);
  if (t < 22.65) return { x: w.G.x + 470, y: w.G.y - 270, z: 1.15, r: -.02 };
  if (t < 25.63) return { x: w.G.x + 40 - (t - 22.65) * 20, y: w.G.y - 190, z: 1.3, r: -.1 };
  return { x: w.G.x + lerp(30, -60, seg(t, 25.63, 28)), y: w.G.y - lerp(250, 300, seg(t, 25.63, 28)), z: lerp(1.2, 1.05, seg(t, 25.63, 28)), r: lerp(-.06, 0, seg(t, 25.63, 28)) };
}
function shot4(t) {
  const w = walkerAt(t), c = cam4(t);
  return { c, st: { dim: 1, sun: { dim: 1, glory: 0 }, walker: w, t }, night: 1, amb: .24, lamp: 1, lights: L => L.map(p => ({ type: 'r', x: p[0], y: p[1], r: 660, a: 1.3 })),
    overlay: g => { const ur = seg(t, 22.15, 23.15), uc = seg(t, 25.1, 26.15); if (ur > 0 && ur < 1) drawRockWipe(g, eio(ur)); if (uc > 0 && uc < 1) drawCloudWipe(g, ss(uc)); } };
}
function shot5(t) {
  const u = seg(t, 28, 33.2), c = { x: lerp(3615, 3600, u), y: lerp(790, 760, u), z: lerp(1.0, 1.1, eio(u)), r: lerp(-.035, -.05, u) };
  const w = walkerAt(t, 0);
  return { c, st: { dim: 1, sun: { dim: 1, glory: 0 }, walker: w, t }, night: 1, amb: .16, lamp: .8, lights: L => L.map(p => ({ type: 'r', x: p[0], y: p[1], r: 430, a: .95 })) };
}
const TOUCH = 35.4, CUT6 = 36.6;
function contactPt() { const lp = girlRig(1).lamp, lx = GIRLS[4].x + lp[0] * 1.1, ly = GIRLS[4].y + lp[1] * 1.1, a = Math.atan2(ly - SUN.y, lx - SUN.x); return { x: SUN.x + Math.cos(a) * SUN.r, y: SUN.y + Math.sin(a) * SUN.r, a, lx, ly }; }
function sunState(t) {
  const C = contactPt();
  if (t < TOUCH) return { dim: 1, glory: 0 };
  const rr = eo(seg(t, TOUCH, CUT6 + .1)) * 540, sw = seg(t, TOUCH + .15, CUT6 + .3);
  const rayDim = k => { let d = (k / 24 * TAU - C.a) % TAU; if (d < 0) d += TAU; return 1 - ss((sw * TAU - d) / .5); };
  return { dim: 1, ring: { x: C.x, y: C.y, r: rr }, rayDim, glory: ss(seg(t, CUT6, CUT6 + 1.2)), C };
}
function shot6(t) {
  const lift = ss(seg(t, 33.4, 34.9)) * .7 + .3, C = contactPt();
  const w = { G: { ...GIRLS[4] }, step: 0, bob: 0, lift };
  if (t < CUT6) {
    const u = seg(t, 33.2, 35.2), c = { x: lerp(3740, 3760, u), y: lerp(870, 752, eio(u)), z: lerp(2.3, 2.55, u), r: -.05 };
    const S = sunState(t);
    return { c, st: { dim: 1, sun: S, walker: w, t }, night: 1, amb: .3, lamp: 1,
      lights: L => [...L.map(p => ({ type: 'r', x: p[0], y: p[1], r: 360, a: .95 })), ...(t >= TOUCH ? [{ type: 'o', x: C.x, y: C.y, rad: eo(seg(t, TOUCH, CUT6 + .1)) * 540, w: 44, a: 1.35 }, { type: 'o', x: C.x, y: C.y, rad: eo(seg(t, TOUCH + .2, CUT6 + .3)) * 540, w: 30, a: .6 }, { type: 'r', x: C.x, y: C.y, r: 200, a: .5 }] : [])] };
  }
  // wide: the sun burns, a band of light leaves it and crosses the night sky right → left; the night lifts
  const u = seg(t, CUT6, 39.2), c = { x: lerp(3050, 2350, eio(u)), y: lerp(1080, 1120, u), z: lerp(.62, .58, u), r: 0 };
  const day = ss(seg(t, 36.7, 38.6)), S = sunState(t), bx = lerp(SUN.x - 200, -600, ss(seg(t, 36.8, 39.0)));
  return { c, st: { dim: lerp(1, .15, day), sun: { dim: 0, rayDim: () => 0, glory: S.glory }, walker: w, t }, night: 1 - day, amb: lerp(.3, .7, day), lamp: .6,
    lights: L => [{ type: 'r', x: SUN.x, y: SUN.y, r: 900, a: .42 }, { type: 'b', x: bx, y: 900, nx: -.9, ny: .44, w: 260, a: 1.1 * (1 - ss(seg(t, 38.7, 39.2))) }, ...L.map(p => ({ type: 'r', x: p[0], y: p[1], r: 300, a: .6 }))] };
}
const cam7 = track([[39.2, [3400, 930, Math.log(2.0)]], [40.6, [3220, 1340, Math.log(1.45)]], [41.6, [2850, 1700, Math.log(.98)]], [42.6, [2420, 1750, Math.log(.64)]], [43.4, [2400, 1500, Math.log(.47)]], [44.2, [WW / 2, WH / 2, Math.log(.4)]]]);
const PAINT = [43.1, 42.2, 41.3, 40.4, null];   // when each earlier "her" starts being painted (index = GIRLS index)
function shot7(t) {
  const [x, y, lz] = cam7(t), c = { x, y, z: Math.exp(lz), r: 0 };
  // the band travels down from the summit along the path, reaching each place as she is painted there, then leaves the picture
  const keys = [[39.3, sNear(GIRLS[4].x, GIRLS[4].y) + 120], [40.4, sNear(GIRLS[3].x, GIRLS[3].y)], [41.3, sNear(GIRLS[2].x, GIRLS[2].y)], [42.2, sNear(GIRLS[1].x, GIRLS[1].y)], [43.1, sNear(GIRLS[0].x, GIRLS[0].y)], [44.4, -500]];
  const bp = monotone(keys)(clamp(t, 39.3, 44.4)), bq = alongPath(WD.path, WD.pathL, clamp(bp, 0, WD.pathL[WD.pathL.length - 1]));
  const bx = bq.x + (bp < 0 ? bp * .9 : 0), by = bq.y - (bp < 0 ? bp * .3 : 0), ba = 1 - ss(seg(t, 43.8, 44.6));
  const sc = 1.1 + .55 * ss(seg(t, 40.4, 44.2));
  const girls = GIRLS.map((G, i) => ({ G, layers: i === 4 ? 1 : clamp((t - PAINT[i]) / .9), flame: 1, lift: i === 4 ? 1 : 0, sc,
    aur: i === 4 ? ss(seg(t, 39.4, 40.2)) : ss(seg(t, PAINT[i] + .1, PAINT[i] + .8)) }));
  const pulse = (i, t0) => Math.sin(Math.PI * seg(t, t0 + i * .32, t0 + i * .32 + .7));
  const pulses = GIRLS.map((G, i) => ({ type: 'r', x: G.x, y: G.y - 128 * sc, r: 340, a: 1.5 * (pulse(i, 44.5) + pulse(i, 49.3)) })).filter(L => L.a > .01);
  const end = t >= 46.0, sweep = seg(t, 44.6, SDUR);
  return { c, st: { dim: .12, sun: { dim: 0, rayDim: () => 0, glory: 1 }, girls, t, border: ss(seg(t, 43.4, 45.4)), plaque: PLAQUE_T0 }, night: 0, amb: .8, lamp: .35,
    lights: L => [{ type: 'r', x: SUN.x, y: SUN.y, r: 900, a: .45 }, { type: 'b', x: bx, y: by, nx: -.83, ny: .56, w: 230, a: .95 * ba },
      ...(t > 44.6 ? [{ type: 'b', x: lerp(-400, 5200, sweep), y: 1350, nx: 1, ny: -.25, w: 360, a: .55 * Math.sin(Math.PI * sweep) }] : []),
      ...(end ? [{ type: 'r', x: 2500, y: 2330, r: 900, a: 1.1 * Math.sin(Math.PI * seg(t, PLAQUE_T0 + 1.55, PLAQUE_T0 + 2.4)) }] : []),
      ...pulses, ...girls.filter(o => o.aur > 0).map(o => ({ type: 'r', x: o.G.x, y: o.G.y - 128 * sc, r: 260, a: .8 * o.aur })),
      ...L.map(p => ({ type: 'r', x: p[0], y: p[1], r: 220, a: .6 }))] };
}

function render(tf) {
  tf = clamp(tf, 0, DUR - 1e-4); TX = []; const t = WARP(tf);
  const sh = shotOf(t), S = [null, shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot7][sh](t);
  resetCtx(FRg); MCg.setTransform(1, 0, 0, 1, 0, 0); MCg.clearRect(0, 0, W, H);
  MK = { g: MCg, pre: new DOMMatrix(), col: '#fff' };
  const M = camMatrix(S.c); setZoom(S.c.z); FRg.setTransform(M);
  const lamps = drawWorld(FRg, S.st);
  for (const L of lamps) drawLampGlory(FRg, L, 1, t);
  OCCd = null;
  if (S.overlay) { OCCg.setTransform(1, 0, 0, 1, 0, 0); OCCg.clearRect(0, 0, W, H); FRg.setTransform(1, 0, 0, 1, 0, 0); setZoom(1); S.overlay(FRg); setZoom(S.c.z); FRg.setTransform(M);
    OCCg.setTransform(1, 0, 0, 1, 0, 0); OCCd = OCCg.getImageData(0, 0, W, H).data; }
  FRg.setTransform(1, 0, 0, 1, 0, 0); FRg.save(); FRg.globalCompositeOperation = 'multiply'; FRg.globalAlpha = .14; const gp = FRg.createPattern(GRAINC, 'repeat'); FRg.fillStyle = gp; FRg.fillRect(0, 0, W, H); FRg.restore();
  MK = null;
  const day = S.day || 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(FR, 0, 0);
  if (S.night > 0) { ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = S.night; ctx.fillStyle = 'rgb(150,158,206)'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  // the lamp warms what is near it (a soft pool, under the gold's own light)
  ctx.setTransform(M); ctx.globalCompositeOperation = 'screen';
  for (const L of lamps) { if (hidden(M, L[0], L[1])) continue; const rr = 420; const rg = ctx.createRadialGradient(L[0], L[1], 0, L[0], L[1], rr); rg.addColorStop(0, `rgba(255,190,110,${.32 * (S.lamp || 0)})`); rg.addColorStop(.4, `rgba(220,150,80,${.12 * (S.lamp || 0)})`); rg.addColorStop(1, 'rgba(200,140,80,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(L[0], L[1], rr, 0, TAU); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(1, 0, 0, 1, 0, 0);
  const lights = S.lights(lamps);
  glintPass(M, lights, S.amb || 0);
  glowPass(.6);
  flashes(M, lights);
  ctx.setTransform(M); ctx.globalCompositeOperation = 'lighter';
  for (const L of lamps) { if (hidden(M, L[0], L[1])) continue; const rr = 90; const rg = ctx.createRadialGradient(L[0], L[1], 0, L[0], L[1], rr); rg.addColorStop(0, 'rgba(255,220,150,.5)'); rg.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(L[0], L[1], rr, 0, TAU); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(1, 0, 0, 1, 0, 0);
  const v = ctx.createRadialGradient(W * .5, H * .45, H * .42, W / 2, H / 2, H * 1.05); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(${S.night > .5 ? '10,12,40,.4' : '40,20,5,.24'})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (!OVR.vert) drawBanderole(ctx, tf);
  return cv;
}

// ---------------------------------------------------------------- sound cues (window.EV)
function buildEvents() {
  const ev = [];
  const E = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
  E(0.05, 'bell_far'); E(7.6, 'star_glint'); E(10.2, 'band_out'); E(12.6, 'cut_lamp'); E(14.5, 'lamp_lift'); E(16.3, 'push_frame');
  E(15.9, 'walk_start'); E(22.15, 'rock_wipe'); E(25.1, 'cloud_wipe'); E(28.0, 'summit'); E(32.0, 'silence'); E(33.2, 'close'); E(33.6, 'lift');
  E(TOUCH, 'touch'); E(CUT6, 'cut_wide'); E(39.2, 'band_down'); E(43.4, 'border'); E(45.3, 'border_full');
  E(PLAQUE_T0, 'plaque'); E(PLAQUE_T0 + .5, 'bole'); E(PLAQUE_T0 + 1.2, 'gild'); E(PLAQUE_T0 + 1.95, 'title_flash'); E(PLAQUE_T0 + .75, 'write');
  for (let i = 3; i >= 0; i--) E(PAINT[i], 'paint', { i });
  // fruit and other gold lit by her lamp on the climb: the first frame each piece comes inside the lamp's reach
  const pieces = [];
  WD.trees.forEach(T => T.fruit.forEach(([fx, fy]) => pieces.push([T.x + fx, T.y - T.th - T.r * .55 + fy])));
  for (let i = 0; i < 7; i++) pieces.push([1300 + 34 + i * ((340 - 68) / 6), 2187]);
  WD.shrines.forEach(s => pieces.push([s.x, s.y - 160]));
  const on = new Set(); let n = 0;
  for (let t = 16.0; t < 28.0; t += 1 / 60) {
    const w = walkerAt(t), lp = girlRig(0).lamp, lx = w.G.x + lp[0] * 1.1 * w.G.dir, ly = w.G.y + lp[1] * 1.1;
    pieces.forEach((p, k) => { if (!on.has(k) && Math.hypot(p[0] - lx, p[1] - ly) < 230) { on.add(k); if (!(t > 22.1 && t < 23.2) && !(t > 25.0 && t < 26.2)) E(t, 'gold_lit', { n: n++ }); } });
  }
  // the stars lit by the band in the wide shot, right to left
  WD.stars.forEach(s => { for (let t = 36.8; t < 39.0; t += 1 / 30) { const bx = lerp(SUN.x - 200, -600, ss(seg(t, 36.8, 39.0))), d = ((s.x - bx) * -.9 + (s.y - 900) * .44) / 260; if (Math.abs(d) < .3 && s.r > 24) { E(t, 'star', { x: s.x }); break; } } });
  SUBS.forEach((s, i) => E(s[0], 'vo', { i }));
  ev.forEach(e => { if (e.type !== 'vo') e.t = +INV(e.t).toFixed(3); });
  return ev.sort((a, b) => a.t - b.t);
}

GOLDC = makeGold(); GOLDF = makeGoldFine(512, 3, 1); GOLDFF = makeGoldFine(1024, 9, 1.6); SPKC = makeSpk(); GRAINC = makeGrain(); PAINTC = makePaint();
buildWorld(); buildWalk(); buildOverlays();
FR = cnv(W, H); FRg = FR.getContext('2d'); OCC = cnv(W, H); OCCg = OCC.getContext('2d', { willReadFrequently: true }); MC = cnv(W, H); MCg = MC.getContext('2d', { willReadFrequently: true });
return { render, WARP, INV };
}
