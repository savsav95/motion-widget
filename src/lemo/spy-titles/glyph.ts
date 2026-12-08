// @ts-nocheck
// Diadaptasi dari Lemo-Opuscar (styles/spy-titles/demo/glyph.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Huruf guntingan kertas. Demo aslinya membaca garis huruf dengan opentype.js dari file TTF; di sini garis huruf ditelusuri langsung
// dari huruf "League Gothic" (Google Fonts) yang digambar ke kanvas kecil (marching squares), lalu "digunting ulang" seperti aslinya.
import { rough, piece, g } from './paper';
import { hash } from '../lib';

const FONT = '"League Gothic"';
let _c = null, _x = null;
function scratch(w, h) {
  if (!_c) { _c = document.createElement('canvas'); _x = _c.getContext('2d', { willReadFrequently: true }); }
  if (_c.width < w || _c.height < h) { _c.width = Math.max(_c.width, w); _c.height = Math.max(_c.height, h); }
  return _x;
}
/** garis luar satu huruf pada ukuran size (koordinat: titik awal = garis dasar, y ke bawah) */
function trace(ch, size) {
  const R = 150, s = Math.min(1, R / size), z = size * s;          // digambar pada ±150 px lalu diskalakan
  const pad = 4, w = Math.ceil(z * 1.2 + pad * 2), h = Math.ceil(z * 1.25 + pad * 2), base = Math.round(z * 1.0 + pad);
  const x = scratch(w, h);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
  x.font = `${z}px ${FONT}`; x.textBaseline = 'alphabetic'; x.fillStyle = '#000'; x.fillText(ch, pad, base);
  const d = x.getImageData(0, 0, w, h).data, A = (i, j) => (i < 0 || j < 0 || i >= w || j >= h) ? 0 : d[(j * w + i) * 4 + 3] / 255;
  const iso = .5, segs = new Map(), add = (a, b) => { (segs.get(a) || segs.set(a, []).get(a)).push(b); (segs.get(b) || segs.set(b, []).get(b)).push(a); };
  const pt = new Map();
  const ekey = (i, j, o) => { const k = o + i + ',' + j; if (!pt.has(k)) { let p; if (o === 'h') { const a = A(i, j), b = A(i + 1, j), u = (iso - a) / ((b - a) || 1e-6); p = [i + u, j]; } else { const a = A(i, j), b = A(i, j + 1), u = (iso - a) / ((b - a) || 1e-6); p = [i, j + u]; } pt.set(k, p); } return k; };
  for (let j = -1; j < h; j++) for (let i = -1; i < w; i++) {
    const a = A(i, j) > iso, b = A(i + 1, j) > iso, c = A(i + 1, j + 1) > iso, e = A(i, j + 1) > iso;
    const idx = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (e ? 1 : 0); if (idx === 0 || idx === 15) continue;
    const T = () => ekey(i, j, 'h'), Rr = () => ekey(i + 1, j, 'v'), Bt = () => ekey(i, j + 1, 'h'), L = () => ekey(i, j, 'v');
    switch (idx) {
      case 1: case 14: add(L(), Bt()); break; case 2: case 13: add(Bt(), Rr()); break; case 3: case 12: add(L(), Rr()); break;
      case 4: case 11: add(T(), Rr()); break; case 6: case 9: add(T(), Bt()); break; case 7: case 8: add(L(), T()); break;
      case 5: add(L(), T()); add(Bt(), Rr()); break; case 10: add(T(), Rr()); add(L(), Bt()); break;
    }
  }
  const used = new Set(), polys = [];
  for (const k0 of segs.keys()) {
    if (used.has(k0)) continue;
    const loop = []; let prev = null, k = k0;
    while (k && !used.has(k)) { used.add(k); loop.push(pt.get(k)); const nb = segs.get(k); const nx = nb.find(q => q !== prev && !used.has(q)); prev = k; k = nx; }
    if (loop.length < 6) continue;
    const out = []; for (const p of loop) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.6) out.push(p); }
    polys.push(out.map(([px, py]) => [(px - pad) / s, (py - base) / s]));
  }
  x.font = `${z}px ${FONT}`;
  return { polys, adv: x.measureText(ch).width / s };
}

const gcache = new Map();
/** satu baris huruf: {ch, x, w, polys, x0, x1, top, i} per huruf, sama seperti versi opentype */
export function layout(str, size, opt = {}) {
  const track = (opt.track ?? 0.02) * size;
  let x = 0; const out = [];
  for (let i = 0; i < str.length; i++) {
    const ch = str[i], key = ch + size.toFixed(1);
    let G = gcache.get(key); if (!G) { G = trace(ch, size); let x0 = 1e9, x1 = -1e9, top = 0; for (const p of G.polys) for (const [a, b] of p) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); top = Math.min(top, b); } G.x0 = G.polys.length ? x0 : 0; G.x1 = G.polys.length ? x1 : G.adv; G.top = top; if (document.fonts.check('10px ' + FONT)) gcache.set(key, G); }
    if (ch !== ' ' && G.polys.length) out.push({ ch, x, w: G.adv, polys: G.polys, x0: G.x0, x1: G.x1, top: G.top, i });
    x += G.adv + track;
  }
  return { letters: out, width: x - track };
}
export function cutLetter(L, seed, amp = 1.6) {
  const k = 'cut' + seed + L.ch + L.polys.length + amp + L.x1;
  let r = gcache.get(k);
  if (!r) { r = L.polys.map((p, j) => rough(p, seed * 7 + j * 13, amp, 9)); gcache.set(k, r); }
  return r;
}
export function drawLine(lay, x, y, opt = {}) {
  const col = opt.col || '#000', seed = opt.seed || 1, jit = opt.jit ?? 1;
  for (const L of lay.letters) {
    const e = opt.each ? opt.each(L, L.i) : null; if (e && e.hide) continue;
    const r = (hash(seed * 31 + L.i * 7.3) - .5) * jit * Math.PI / 180 * 2 + (e?.rot || 0);
    const dy = (hash(seed * 11 + L.i * 3.1) - .5) * jit * 3 + (e?.dy || 0);
    const cx = x + L.x + (L.x0 + L.x1) / 2 + (e?.dx || 0), by = y + dy;
    g.save(); g.translate(cx, by); g.rotate(r); if (e?.s) g.scale(e.s, e.s); g.translate(-(L.x0 + L.x1) / 2, 0);
    piece(cutLetter(L, seed + L.i, opt.amp ?? 1.6), e?.col || col, { gap: opt.gap, shadow: opt.shadow, shA: opt.shA });
    g.restore();
  }
}
