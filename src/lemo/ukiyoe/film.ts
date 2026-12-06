// @ts-nocheck
// Dari Lemo-Opuscar (styles/ukiyoe/demo/main.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Perubahan: ctx dari luar (setCtx), judul dari naskah (OV), tanpa teks bawah/kartu akhir demo.
// Toward the Mountain · 山へ五景 — Ukiyo-e style demo
import { clamp, lerp, seg, ss, eio, eo, ei, hash, mulberry, TAU } from '../lib';
import { W, H, FR, PAL, TX, mk, buildTextures, inkify, stampLayer, stampFn, drawSeal, cartouche, sealCanvas, rgba, poly, vtext } from './print';
import { VIEWS } from './views';
import { traveler } from './traveler';
import { waveGeo, fclaw } from './wave';
import { DUR, T, VO, SLOT, SW, GAP, REVEAL_DUR, q8 } from './story';

let ctx = null, built = false;
const QS = { has: () => false, get: () => null };
/** teks & tampilan yang diisi sutradara Motion */
export const OV = { title: '', sub: '', titleA: 0, titleOut: 0 };
export function setCtx(c) { ctx = c; if (!built) { buildTextures(); built = true; } }
// —— Colour block cache ——
const REG = [[0, 0], [2.2, -1.3], [-1.8, 1.9], [1.5, 2.2]];
const SHIFT = [[4, -5], [-6, 4], [5, 5], [-5, -4]];
const cache = new Map();
function layer(v, name) {
  const k = v.id + ':' + name; if (cache.has(k)) return cache.get(k);
  const d = v.layers[name], c = mk(), x = c.getContext('2d');
  d.draw(x); const hk = hash(k.length * 7.3 + k.charCodeAt(0)); inkify(c, { speck: d.speck ?? .3, grain: (d.grain || 0) * 1.7, gx: hk * 400 - 200, baren: d.baren ?? (d.g ? .38 : .12), bx: (hk - .5) * 300, by: (hash(hk) - .5) * 200 });
  cache.set(k, c); return c;
}
// ink-take progress of each block
function revFor(i, g, t) {
  const list = i === 0 ? T.print1 : i === 4 ? T.print5 : null;
  if (!list) return 1;
  return clamp((t - list[g]) / REVEAL_DUR);
}

// —— Title slip config (position in each picture) ——
const CART = [
  { x: 1800, y: 74, title: '一 田毎の朝', seal: [1800, 0, '旅'] },
  { x: 120, y: 74, title: '二 雨の橋', seal: [120, 0, '旅'] },
  { x: 1230, y: 150, title: '三 茶屋の窓', seal: [1230, 0, '旅'], so: [-82, -40] },
  { x: 120, y: 74, title: '四 海立つ', seal: [120, 0, '旅'] },
  { x: 1800, y: 74, title: '五 山', seal: [1800, 0, '山旅'] },
];
const CART_T = [T.cart.v1, T.cart.v2, T.cart.v3, null, T.cart.v5];

// —— Draw one sheet (picture i) ——
function drawSheet(i, t, M) {
  const v = VIEWS[i];
  ctx.save(); ctx.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  // paper
  if (i % 2) { ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(TX.paper, 0, 0); ctx.restore(); } else ctx.drawImage(TX.paper, 0, 0);
  const blank = i === 4 && t < T.print5[0];
  let borderDone = false;
  const border = () => {
    if (borderDone) return; borderDone = true;
    const r = revFor(i, 0, t); if (r <= 0) return;
    stampFn(ctx, x => { x.strokeStyle = PAL.sumi; x.lineWidth = 3.4; x.strokeRect(FR.x0, FR.y0, FR.x1 - FR.x0, FR.y1 - FR.y0); x.lineWidth = 1.3; x.strokeRect(FR.x0 - 9, FR.y0 - 9, FR.x1 - FR.x0 + 18, FR.y1 - FR.y0 + 18); }, r, SHIFT[0]);
  };
  if (!blank) {
    ctx.save(); ctx.beginPath(); ctx.rect(FR.x0, FR.y0, FR.x1 - FR.x0, FR.y1 - FR.y0); ctx.clip();
    const R = {
      L: name => { const g = v.layers[name].g; stampLayer(ctx, layer(v, name), revFor(i, g, t), REG[g], SHIFT[g]); },
      D: (g, fn) => { const r = revFor(i, g, t); if (r >= 1) { ctx.save(); ctx.translate(REG[g][0], REG[g][1]); fn(ctx); ctx.restore(); } else stampFn(ctx, fn, r, SHIFT[g]); },
      free: fn => { ctx.restore(); ctx.restore(); fn(ctx); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); ctx.save(); ctx.beginPath(); ctx.rect(FR.x0, FR.y0, FR.x1 - FR.x0, FR.y1 - FR.y0); ctx.clip(); },
      border: () => { ctx.restore(); border(); ctx.save(); ctx.beginPath(); ctx.rect(FR.x0, FR.y0, FR.x1 - FR.x0, FR.y1 - FR.y0); ctx.clip(); },
    };
    v.paint(ctx, t, R);
    ctx.restore();
    border();
    // title slip + seal
    const ct = CART_T[i], C = CART[i];
    if (ct && t > ct[0] || (ct && QS.has('cart'))) {
      const p = QS.has('cart') ? 1 : clamp((t - ct[0]) / .35), sp = QS.has('cart') ? 1 : clamp((t - ct[1]) / .3);
      stampFn(ctx, x => { const b = cartouche(x, C.x, C.y, C.title); C._b = b; }, p, [0, -14]);
      if (C._b) drawSeal(ctx, C.seal[2], C.x + (C.so ? C.so[0] : 0), C._b.y0 + C._b.h + (C.so ? C.so[1] : 58), C.seal[2].length > 1 ? 74 : 62, sp, { seed: i + 3, rot: (hash(i) - .5) * .06 });
    }
    if (i === 0 && OV.titleA > 0) titleCard(t);
  }
  ctx.globalAlpha = 1; ctx.drawImage(TX.fiber, 0, 0);
  ctx.restore(); ctx.restore();
}

// —— Film title (a paper slip laid over the first picture, peeled off later) ——
function titleCard(t) {
  const a = OV.titleA, out = OV.titleOut;
  ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(0, -out * 30);
  stampFn(ctx, x => {
    cartouche(x, 170, 100, '山へ五景', { series: '', w: 104, size: 70, fill: '#f3e7c6' });
    x.font = '700 62px "Shippori Mincho B1"'; let sz = 62; while (x.measureText(OV.title).width > 1100 && sz > 34) { sz -= 4; x.font = `700 ${sz}px "Shippori Mincho B1"`; }
    const x0 = 250, y0 = 100, w = Math.max(720, x.measureText(OV.title).width + 120), h = 150;
    x.fillStyle = '#f3e7c6'; x.fillRect(x0, y0, w, h); x.fillStyle = PAL.beniL; x.fillRect(x0, y0 + h - 40, w, 40);
    x.strokeStyle = PAL.sumi; x.lineWidth = 3; x.strokeRect(x0, y0, w, h); x.lineWidth = 1.2; x.strokeRect(x0 + 6, y0 + 6, w - 12, h - 12);
    x.lineWidth = 1.5; x.beginPath(); x.moveTo(x0 + 6, y0 + h - 40); x.lineTo(x0 + w - 6, y0 + h - 40); x.stroke();
    x.fillStyle = PAL.sumi; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(OV.title, x0 + w / 2, y0 + 58);
    x.font = '500 22px "Shippori Mincho B1"'; x.letterSpacing = '5px'; x.fillText((OV.sub || 'lima pemandangan di perjalanan').toUpperCase(), x0 + w / 2, y0 + h - 20); x.letterSpacing = '0px';
  }, a, [0, -12]);
  drawSeal(ctx, '山旅', 925, 300, 80, clamp(a * 2 - 1), { seed: 9, rot: .03 });
  ctx.restore();
}

// —— Camera (world coordinates = handscroll coordinates) ——
const C = i => [SLOT(i) + 960, 540];
const TOTAL = SLOT(0) + W;
const REP = [10.4, 16.3, 22.2, 28.1];   // representative time each picture freezes at when pulling back
function camera(t) {
  let cx, cy, z = 1, rot = 0;
  const pan = (a, b, t0, t1) => { const u = eio(seg(t, t0, t1)); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; };
  if (t < T.pan12[0]) [cx, cy] = C(0);
  else if (t < T.pan12[1]) [cx, cy] = pan(C(0), C(1), ...T.pan12);
  else if (t < T.pan23[0]) [cx, cy] = C(1);
  else if (t < T.pan23[1]) [cx, cy] = pan(C(1), C(2), ...T.pan23);
  else if (t < T.pan34[0]) { const u = ss(seg(t, T.v3[0], T.pan34[0])); [cx, cy] = C(2); cx -= 50 * u; cy -= 22 * u; z = 1 + .065 * u; }
  else if (t < T.pan34[1]) { const u = eio(seg(t, ...T.pan34)); const a = [C(2)[0] - 50, C(2)[1] - 22]; [cx, cy] = [lerp(a[0], C(3)[0], u), lerp(a[1], C(3)[1], u)]; z = lerp(1.065, 1, u); }
  else if (t < T.ma[0]) {
    [cx, cy] = C(3);
    const u = eio(seg(t, T.waveRise[0] + .2, T.hang[0] + .1)), h = ss(seg(t, T.hang[0], T.fall[0]));
    cy = lerp(540, 262, u) - 10 * h; z = lerp(1, .975, u) + .02 * h; rot = lerp(0, -.03, u) - .01 * h;
    const f = ei(seg(t, T.fall[0], T.crash[1]));
    if (f > 0) { const G = waveGeo(1, Math.pow(seg(t, T.fall[0], T.crash[1]), 1.5)); cx = lerp(cx, SLOT(3) + G.tip[0] - 40, f); cy = lerp(cy, G.tip[1] + 60, f); z = lerp(z, 3.0, f); rot = lerp(rot, -.09, f); }
  }
  else if (t < T.pull[0]) { [cx, cy] = C(4); const u = ss(seg(t, T.print5[3], T.pull[0])); z = 1 + .02 * u; }
  else {
    const u = eio(seg(t, ...T.pull)), zEnd = (W * .94) / (TOTAL + 420);
    z = Math.exp(lerp(Math.log(1.02), Math.log(zEnd), u));
    cx = lerp(C(4)[0], (TOTAL - 200) / 2, ss(seg(t, T.pull[0], T.pull[1] - .2))); cy = lerp(540, 470, u);
  }
  return { cx, cy, z, rot };
}
function camMatrix(cam) {
  const c = Math.cos(cam.rot) * cam.z, s = Math.sin(cam.rot) * cam.z;
  // screen = R*z*(world - center) + (W/2,H/2)
  return [c, s, -s, c, W / 2 - (c * cam.cx - s * cam.cy), H / 2 - (s * cam.cx + c * cam.cy)];
}

// —— Handscroll mounting paper and background ——
const BAND = [-430, 1510];
function drawScroll(M, t) {
  ctx.save(); ctx.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
  ctx.fillStyle = PAL.mount; ctx.fillRect(-60, BAND[0], TOTAL + 120, BAND[1] - BAND[0]);
  // mounting texture: tiled washi (darkened)
  ctx.globalAlpha = .55; ctx.globalCompositeOperation = 'multiply';
  for (let X = -60; X < TOTAL + 60; X += W) for (let Y = BAND[0]; Y < BAND[1]; Y += H) ctx.drawImage(TX.paper, X, Y);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // thin borders top and bottom
  ctx.fillStyle = PAL.mountD; ctx.fillRect(-60, BAND[0], TOTAL + 120, 34); ctx.fillRect(-60, BAND[1] - 34, TOTAL + 120, 34);
  // roller at the left end (the unrolled part is wound on the left)
  const rx = -160, rw = 150;
  const g = ctx.createLinearGradient(rx, 0, rx + rw, 0); g.addColorStop(0, '#8f7a55'); g.addColorStop(.35, '#d8c69c'); g.addColorStop(1, '#8a744e');
  ctx.fillStyle = g; ctx.fillRect(rx, BAND[0] - 30, rw, BAND[1] - BAND[0] + 60);
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(rx + 30, BAND[0] - 120, rw - 60, 90); ctx.fillRect(rx + 30, BAND[1] + 30, rw - 60, 90);
  ctx.restore();
}

// —— Breaking-wave white-out: claws burst from the lip and fill the screen; the white is the paper ——
function whiteout(t, M) {
  const c = seg(t, T.crash[0] - .15, T.crash[1]); if (c <= 0 || t >= T.ma[0]) return;
  const G = waveGeo(1, Math.pow(seg(t, T.fall[0], T.crash[1]), 1.5)), wx = SLOT(3) + G.tip[0] - 60, wy = G.tip[1] + 40;
  const sx = M[0] * wx + M[2] * wy + M[4], sy = M[1] * wx + M[3] * wy + M[5];
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const R = mulberry(9), e = Math.pow(c, 1.7), st = { fill: '#f4ecd6', ink: PAL.prusD, lw: 3 }, st2 = { fill: '#cfdde6', ink: PAL.prusD, lw: 2.6 };
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + R() * .3 + pass * .2, len = (160 + R() * 220) * (.3 + e * 7), wid = (40 + R() * 40) * (.4 + e * 6);
    fclaw(ctx, sx + Math.cos(a) * 30, sy + Math.sin(a) * 30, a, len, wid, .9 + R() * .4, 2, pass ? st : st2, R);
  }
  const R2 = mulberry(11);
  for (let i = 0; i < 26; i++) { const a = R2() * TAU, d = (40 + R2() * 400) * (.3 + e * 3), r = (6 + R2() * 20) * (.5 + e * 5); ctx.fillStyle = '#f4ecd6'; ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d, r, 0, TAU); ctx.fill(); ctx.strokeStyle = PAL.prusD; ctx.lineWidth = 2.4; ctx.stroke(); }
  if (c > .72) { ctx.globalAlpha = ss(clamp((c - .72) / .26)); ctx.drawImage(TX.paper, 0, 0); }
  ctx.restore();
}

export function renderFrame(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#161a22'; ctx.fillRect(0, 0, W, H);
  const cam = camera(t), M = camMatrix(cam);
  drawScroll(M, t);
  // visible sheets (coarse culling)
  const half = (W / 2) / cam.z * 1.6;
  for (let i = 0; i < 5; i++) {
    const x0 = SLOT(i); if (x0 + W < cam.cx - half || x0 > cam.cx + half) continue;
    const Mi = [M[0], M[1], M[2], M[3], M[4] + M[0] * x0, M[5] + M[1] * x0];
    drawSheet(i, t >= T.pull[0] ? (i === 4 ? t : REP[i]) : t, Mi);
  }
  whiteout(t, M);
}

