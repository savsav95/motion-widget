/**
 * Cerita Horor — kendaraan malam dengan tiga sudut pandang:
 *   'side'  = dari samping (bergerak kiri↔kanan di jalan samping),
 *   'front' = menghadap kamera (datang mendekat di jalan perspektif),
 *   'back'  = membelakangi kamera (menjauh ke titik hilang).
 * Pengendara/penumpang ikut digambar (motor, ojek, sepeda, becak, delman, mobil, angkot, bus…).
 * Titik asal = tengah bawah (tempat roda menyentuh jalan), s = tinggi orang dewasa (px).
 */
import { Ctx, P, hash, noise1, glow, rgba, clamp } from './kit';
import { drawFig, shade } from './people';

export type View = 'side' | 'front' | 'back';
export interface VehOpt { t: number; moving: boolean; rider?: string; riders?: string[]; face?: number; off?: boolean; climb?: number }
export interface VehOut { light?: { x: number; y: number; r: number; rgb: string; a: number }[]; beam?: { x: number; y: number; a: number; len: number } }

export const VEH_KINDS = ['motor', 'ojek', 'sepeda', 'becak', 'mobil', 'taksi', 'angkot', 'pickup', 'truk', 'bus', 'ambulans', 'delman', 'gerobak', 'kereta', 'pesawat'] as const;
export type VehKind = typeof VEH_KINDS[number];
export const isVehicle = (id: string) => (VEH_KINDS as readonly string[]).includes(id);
/** kendaraan yang ditunggangi (pengendara terlihat penuh) */
export const OPEN_RIDE = new Set(['motor', 'ojek', 'sepeda', 'becak', 'delman']);
/** kecepatan relatif (untuk lama melintas & putaran roda) */
export const VEH_SPEED: Record<string, number> = { motor: 1.1, ojek: 1.05, sepeda: .55, becak: .45, mobil: 1.25, taksi: 1.2, angkot: 1, pickup: 1.1, truk: .85, bus: .9, ambulans: 1.4, delman: .5, gerobak: .3, kereta: 1.3, pesawat: 1.6 };

const hexA = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const R = (g: Ctx, x: number, y: number, w: number, h: number, c: string, r = 0) => { g.fillStyle = c; g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
const E = (g: Ctx, x: number, y: number, rx: number, ry: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, 7); g.fill(); };
const PL = (g: Ctx, pts: number[], c: string) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? g.lineTo(pts[i], pts[i + 1]) : g.moveTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
const LN = (g: Ctx, pts: number[], c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? g.lineTo(pts[i], pts[i + 1]) : g.moveTo(pts[i], pts[i + 1]); g.stroke(); };
const lit = (out: VehOut, x: number, y: number, r: number, a: number, rgb: string) => { (out.light ??= []).push({ x, y, r, rgb, a }); };
const HEAD = '255,244,205', TAIL = '255,40,30';
/** warna badan: gelap malam dengan sedikit warna asli */
const body = (hex: string, k = -.55) => shade(hex, k);
const rimLine = (g: Ctx, pts: number[], s: number) => LN(g, pts, hexA(P.rim, .35), s * .008);

function wheel(g: Ctx, x: number, y: number, r: number, o: VehOpt, spokes = 5) {
  E(g, x, y, r, r, '#050505'); E(g, x, y, r * .62, r * .62, '#1c1d20');
  const a0 = o.moving ? o.t * 14 * (o.face ?? 1) : 0; g.strokeStyle = '#3a3c40'; g.lineWidth = Math.max(1, r * .08);
  for (let i = 0; i < spokes; i++) { const a = a0 + i * Math.PI * 2 / spokes; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6); g.stroke(); }
  E(g, x, y, r * .15, r * .15, '#4a4c50');
}
function rider(g: Ctx, who: string | undefined, x: number, y: number, s: number, act: string, t: number) {
  if (!who) return; drawFig(g, { who, act, x, y, h: s, t, face: 1, seed: hash(x + s) * 4 });
}
/** kepala penumpang di balik jendela */
function heads(g: Ctx, xs: number[], y: number, r: number, col = '#020203') { for (const x of xs) { E(g, x, y, r, r * 1.08, col); R(g, x - r * .55, y + r * .8, r * 1.1, r * 1.2, col); } }

// =========================================================== tampak samping (depan kendaraan ke +x)
function motorSide(g: Ctx, s: number, o: VehOpt, out: VehOut, ojek: boolean) {
  const r = s * .14; wheel(g, -s * .36, -r, r, o); wheel(g, s * .38, -r, r, o);
  const c = body('#3a4a6a', -.45);
  PL(g, [-s * .5, -s * .3, -s * .42, -s * .4, -s * .05, -s * .42, s * .1, -s * .36, s * .3, -s * .4, s * .36, -s * .3, s * .2, -s * .18, -s * .3, -s * .18], c); // badan skuter
  PL(g, [-s * .45, -s * .42, -s * .44, -s * .47, s * .02, -s * .47, s * .05, -s * .42], '#08090b'); // jok
  LN(g, [s * .38, -r, s * .3, -s * .48, s * .26, -s * .62], '#111', s * .025); LN(g, [s * .22, -s * .62, s * .34, -s * .62], '#111', s * .02); // garpu & setang
  rimLine(g, [-s * .42, -s * .4, s * .1, -s * .38, s * .3, -s * .42], s);
  if (ojek && o.rider) rider(g, o.riders?.[1] ?? 'woman', -s * .32, -s * .1, s * .96, 'ride', o.t + 1.3);
  rider(g, o.rider, -s * .06, -s * .1, s, 'ride', o.t);
  if (!o.off) { E(g, s * .33, -s * .55, s * .035, s * .03, '#fff6d6'); out.beam = { x: s * .35, y: -s * .55, a: .08, len: s * 3.4 }; lit(out, s * .33, -s * .55, s * .25, .7, HEAD); E(g, -s * .5, -s * .36, s * .02, s * .02, '#ff3020'); lit(out, -s * .5, -s * .36, s * .18, .45, TAIL); }
}
function sepedaSide(g: Ctx, s: number, o: VehOpt) {
  const r = s * .18; g.strokeStyle = '#0c0c0d'; g.lineWidth = s * .014; for (const x of [-.3, .3]) { g.beginPath(); g.arc(s * x, -r, r, 0, 7); g.stroke(); wheel(g, s * x, -r, r * .25, o, 3); }
  LN(g, [-s * .3, -r, -s * .05, -s * .4, s * .22, -s * .42, s * .3, -r, -s * .02, -r, -s * .05, -s * .4], '#0c0c0d', s * .02); LN(g, [s * .22, -s * .42, s * .2, -s * .55, s * .26, -s * .56], '#0c0c0d', s * .018);
  rider(g, o.rider, -s * .06, -s * .1, s, 'ride', o.t);
}
function becakSide(g: Ctx, s: number, o: VehOpt, out: VehOut) {
  const r = s * .17; wheel(g, s * .38, -r, r, o, 8); wheel(g, -s * .52, -r, r, o, 8);
  const c = body('#8a2a20', -.5); // becak merah tua
  PL(g, [s * .05, -s * .2, s * .05, -s * .62, s * .55, -s * .62, s * .65, -s * .2], c); R(g, s * .05, -s * .66, s * .55, s * .06, shade(c, -.3)); // kursi penumpang
  g.fillStyle = shade(c, -.2); g.beginPath(); g.moveTo(s * .08, -s * .62); g.quadraticCurveTo(s * .02, -s * 1.12, s * .45, -s * 1.08); g.lineTo(s * .55, -s * .62); g.fill(); // kap
  LN(g, [s * .05, -s * .3, -s * .52, -r, -s * .45, -s * .62], '#0d0d0e', s * .035); LN(g, [-s * .52, -r, -s * .4, -s * .3, s * .05, -s * .3], '#0d0d0e', s * .03); const cr = o.moving ? o.t * 6 : 0; LN(g, [-s * .4 + Math.cos(cr) * s * .07, -s * .3 + Math.sin(cr) * s * .07, -s * .4 - Math.cos(cr) * s * .07, -s * .3 - Math.sin(cr) * s * .07], '#0d0d0e', s * .02); R(g, -s * .5, -s * .66, s * .1, s * .04, '#050505'); // rangka & sadel
  if (o.rider && o.riders?.[1] !== '') rider(g, o.riders?.[1] ?? 'woman', s * .3, -s * .2, s * .92, 'sit', o.t + 2);
  rider(g, o.rider, -s * .46, -s * .32, s, 'ride', o.t);
  if (!o.off) { E(g, s * .62, -s * .3, s * .02, s * .02, '#ffe2a0'); lit(out, s * .62, -s * .3, s * .3, .5, '255,210,130'); }
}
function carSide(g: Ctx, s: number, o: VehOpt, out: VehOut, kind: string) {
  const L = kind === 'angkot' ? 1.05 : kind === 'pickup' ? 1.15 : 1.05; const r = s * .15;
  const col = kind === 'taksi' ? body('#2a5bb0', -.45) : kind === 'angkot' ? body('#1f8a5a', -.4) : kind === 'ambulans' ? body('#d8dde2', -.35) : kind === 'pickup' ? body('#6a6a62', -.5) : body('#2c2e34', -.3);
  const win = '#0b1016', roofY = kind === 'angkot' || kind === 'ambulans' ? -s * .82 : -s * .66;
  if (kind === 'pickup') { PL(g, [-s * L, -s * .2, -s * L, -s * .44, -s * .1, -s * .44, -s * .05, -s * .66, s * .42, -s * .66, s * .6, -s * .45, s * L, -s * .4, s * L, -s * .2], col); PL(g, [s * .0, -s * .62, s * .38, -s * .62, s * .52, -s * .46, s * .0, -s * .46], win); heads(g, [s * .22], -s * .53, s * .055); }
  else if (kind === 'angkot' || kind === 'ambulans') { R(g, -s * L, roofY, s * L * 1.78, s * .64, col, s * .06); PL(g, [s * L * .78, roofY, s * L * .9, roofY + s * .02, s * L, -s * .42, s * L, -s * .2, s * L * .78, -s * .2], col);
    PL(g, [s * L * .8, roofY + s * .06, s * L * .88, roofY + s * .07, s * L * .97, -s * .45, s * L * .8, -s * .45], win);
    if (kind === 'angkot') { for (let i = 0; i < 3; i++) R(g, -s * L + s * .1 + i * s * .38, roofY + s * .08, s * .3, s * .2, win); R(g, s * .15, roofY + s * .08, s * .22, s * .5, '#020202'); heads(g, [-s * .68, -s * .3, s * .02], roofY + s * .2, s * .05); heads(g, [s * L * .86], roofY + s * .22, s * .05);
      R(g, -s * L, roofY - s * .06, s * .5, s * .06, shade(col, .3)); }
    else { R(g, -s * .55, roofY + s * .18, s * .3, s * .08, '#8a0e0e'); R(g, -s * .44, roofY + s * .07, s * .08, s * .3, '#8a0e0e'); const on = Math.sin(o.t * 12) > 0; R(g, s * .2, roofY - s * .07, s * .22, s * .07, on ? '#ff2020' : '#2040ff'); lit(out, s * .3, roofY - s * .05, s * 2.2, .55, on ? '255,40,40' : '60,80,255'); } }
  else { PL(g, [-s * L, -s * .2, -s * L, -s * .42, -s * .62, -s * .46, -s * .38, roofY, s * .3, roofY, s * .55, -s * .46, s * L, -s * .4, s * L, -s * .2], col);
    PL(g, [-s * .55, -s * .47, -s * .34, roofY + s * .04, -s * .02, roofY + s * .04, -s * .02, -s * .47], win); PL(g, [s * .03, roofY + s * .04, s * .27, roofY + s * .04, s * .47, -s * .47, s * .03, -s * .47], win);
    heads(g, [s * .2], -s * .55, s * .055); if (o.riders?.length) heads(g, [-s * .2], -s * .55, s * .055);
    if (kind === 'taksi') { R(g, -s * .12, roofY - s * .07, s * .26, s * .07, '#e8d080'); lit(out, 0, roofY - s * .04, s * .4, .45, '255,220,140'); } }
  rimLine(g, [-s * L, -s * .42, -s * .38, roofY, s * .3, roofY, s * L, -s * .4], s);
  R(g, -s * L, -s * .24, s * L * 2, s * .05, shade(col, -.35));
  wheel(g, -s * L * .62, -r, r, o); wheel(g, s * L * .62, -r, r, o);
  if (!o.off) { E(g, s * L * .98, -s * .34, s * .045, s * .03, '#fff6d6'); out.beam = { x: s * L, y: -s * .34, a: .06, len: s * 4.5 }; lit(out, s * L, -s * .34, s * .3, .6, HEAD); R(g, -s * L - s * .01, -s * .38, s * .04, s * .07, '#d01810'); lit(out, -s * L, -s * .34, s * .45, .5, TAIL); }
}
function trukSide(g: Ctx, s: number, o: VehOpt, out: VehOut, bus: boolean) {
  const r = s * .19; const L = bus ? 2.0 : 1.9; const col = bus ? body('#b0a080', -.55) : body('#4a5a30', -.55);
  if (bus) { R(g, -s * L, -s * 1.42, s * L * 2, s * 1.2, col, s * .08); for (let i = 0; i < 8; i++) { const on = noise1(o.t * 3, i) > .55 && i % 3 === 1; R(g, -s * L + s * .2 + i * s * .44, -s * 1.3, s * .36, s * .4, on ? '#b8a46a' : '#121a22'); if (i % 2 === 0 && i < 7) heads(g, [-s * L + s * .38 + i * s * .44], -s * 1.1, s * .06); if (on) lit(out, -s * L + s * .38 + i * s * .44, -s * 1.1, s * .5, .35, '230,200,130'); }
    R(g, s * L * .78, -s * 1.3, s * .3, s * 1.0, '#05080b'); R(g, -s * L, -s * .7, s * L * 2, s * .05, shade(col, .25)); }
  else { R(g, -s * L, -s * 1.5, s * 2.75, s * 1.25, shade(col, -.15)); for (let i = 0; i < 5; i++) LN(g, [-s * L + s * .1 + i * s * .55, -s * 1.45, -s * L + s * .15 + i * s * .55, -s * .3], 'rgba(0,0,0,.35)', s * .015); // bak tertutup terpal
    PL(g, [s * .85, -s * .25, s * .85, -s * 1.25, s * 1.45, -s * 1.25, s * 1.75, -s * .75, s * L, -s * .62, s * L, -s * .25], col); PL(g, [s * .95, -s * 1.17, s * 1.4, -s * 1.17, s * 1.65, -s * .8, s * .95, -s * .8], '#0b1016'); heads(g, [s * 1.25], -s * .96, s * .07); }
  rimLine(g, [-s * L, -s * (bus ? 1.42 : 1.5), s * (bus ? L : 1.45), -s * (bus ? 1.42 : 1.25)], s);
  for (const x of bus ? [-1.4, 1.35] : [-1.5, -1.05, 1.5]) wheel(g, s * x, -r, r, o, 6);
  if (!o.off) { E(g, s * L - s * .03, -s * .4, s * .06, s * .045, '#fff6d6'); out.beam = { x: s * L, y: -s * .4, a: .05, len: s * 6 }; lit(out, s * L, -s * .4, s * .45, .65, HEAD); R(g, -s * L - s * .02, -s * .5, s * .05, s * .1, '#d01810'); lit(out, -s * L, -s * .45, s * .6, .5, TAIL); }
}
function delmanSide(g: Ctx, s: number, o: VehOpt, out: VehOut) {
  const t = o.t, mv = o.moving, ph = t * 6; const hc = '#0a0908';
  // kuda (berjalan)
  const hx = s * .75; for (let i = 0; i < 4; i++) { const lx = hx + (i < 2 ? s * .32 : -s * .1) + (i % 2) * s * .06, sw = mv ? Math.sin(ph + i * 1.6) * s * .09 : 0; LN(g, [lx, -s * .62, lx + sw * .5, -s * .32, lx + sw, 0], hc, s * .045); }
  E(g, hx + s * .12, -s * .72, s * .36, s * .17, hc); PL(g, [hx + s * .38, -s * .78, hx + s * .5, -s * 1.12, hx + s * .62, -s * 1.12, hx + s * .66, -s * 1.0, hx + s * .5, -s * .7], hc); E(g, hx + s * .66, -s * 1.02, s * .1, s * .06, hc);
  LN(g, [hx - s * .22, -s * .76, hx - s * .36, -s * .5 + Math.sin(t * 3) * s * .03], hc, s * .03); E(g, hx + s * .6, -s * 1.06, s * .012, s * .012, '#d8c8a0');
  // kereta
  const r = s * .3; wheel(g, -s * .15, -r, r, o, 10); g.strokeStyle = '#120f0c'; g.lineWidth = s * .015; g.beginPath(); g.arc(-s * .15, -r, r, 0, 7); g.stroke();
  const c = body('#6a4a2a', -.5); R(g, -s * .62, -s * .78, s * .95, s * .4, c); g.fillStyle = shade(c, -.25); g.beginPath(); g.moveTo(-s * .62, -s * .78); g.quadraticCurveTo(-s * .2, -s * 1.42, s * .3, -s * 1.25); g.lineTo(s * .32, -s * .78); g.fill();
  LN(g, [s * .3, -s * .55, hx - s * .1, -s * .68], '#120f0c', s * .02);
  if (o.rider) rider(g, o.riders?.[1] ?? 'woman', -s * .38, -s * .38, s * .92, 'sit', t + 1); rider(g, o.rider, s * .18, -s * .4, s * .95, 'sit', t);
  if (!o.off) { E(g, s * .34, -s * 1.0, s * .03, s * .04, '#ffd890'); lit(out, s * .34, -s * 1.0, s * .5, .55, '255,210,130'); }
}
function gerobakSide(g: Ctx, s: number, o: VehOpt, out: VehOut) {
  const r = s * .16; wheel(g, -s * .2, -r, r, o, 6); R(g, -s * .65, -s * .7, s * .85, s * .42, body('#7a5a32', -.5)); R(g, -s * .7, -s * .74, s * .95, s * .05, '#0c0a08'); LN(g, [s * .2, -s * .4, s * .55, -s * .45], '#0c0a08', s * .02);
  E(g, -s * .5, -s * .95, s * .04, s * .05, '#ffd890'); lit(out, -s * .5, -s * .95, s * .5, .55, '255,210,130'); rider(g, o.rider, s * .62, 0, s, o.moving ? 'walk' : 'stand', o.t);
}
function keretaSide(g: Ctx, s: number, o: VehOpt, out: VehOut) {
  const col = body('#3a4048', -.4);
  for (let k = 0; k < 4; k++) { const x = -s * 7.8 + k * s * 2.75; R(g, x, -s * 1.5, s * 2.65, s * 1.3, col, s * .06); for (let i = 0; i < 5; i++) { const on = noise1(o.t * 2, k * 5 + i) > .45; R(g, x + s * .2 + i * s * .48, -s * 1.3, s * .34, s * .4, on ? '#c8b880' : '#141c24'); if (on) { lit(out, x + s * .37 + i * s * .48, -s * 1.1, s * .5, .3, '230,210,140'); if ((k + i) % 3 === 0) heads(g, [x + s * .37 + i * s * .48], -s * 1.08, s * .06); } }
    for (const w of [.35, 2.3]) wheel(g, x + s * w, -s * .14, s * .14, o, 6); }
  const lx = s * 3.2; PL(g, [lx, -s * .2, lx, -s * 1.5, lx + s * 1.9, -s * 1.5, lx + s * 2.4, -s * 1.0, lx + s * 2.45, -s * .2], shade(col, -.2)); R(g, lx + s * 1.5, -s * 1.38, s * .5, s * .35, '#0b1016');
  for (const w of [.4, 1.9]) wheel(g, lx + s * w, -s * .14, s * .14, o, 6);
  if (!o.off) { E(g, lx + s * 2.4, -s * .55, s * .07, s * .07, '#fff6d6'); out.beam = { x: lx + s * 2.45, y: -s * .55, a: .03, len: s * 7 }; lit(out, lx + s * 2.4, -s * .55, s * .7, .7, HEAD); }
}
function pesawatSide(g: Ctx, s: number, o: VehOpt, out: VehOut) {
  const c = body('#c8ccd2', -.55);
  g.save(); g.rotate(-(o.climb ?? 0));
  PL(g, [-s * 2.4, -s * .2, -s * 2.9, -s * 1.1, -s * 2.55, -s * 1.1, -s * 1.9, -s * .45], shade(c, -.1)); // ekor
  g.fillStyle = c; g.beginPath(); g.moveTo(-s * 2.6, -s * .2); g.lineTo(s * 2.0, -s * .26); g.quadraticCurveTo(s * 2.75, -s * .2, s * 2.6, s * .05); g.quadraticCurveTo(s * 2.2, s * .2, s * 1.6, s * .2); g.lineTo(-s * 2.2, s * .14); g.closePath(); g.fill();
  PL(g, [-s * .2, s * .02, s * .6, s * .02, -s * .5, s * .65, -s * .95, s * .65], shade(c, -.25)); // sayap
  for (let i = 0; i < 16; i++) R(g, -s * 1.8 + i * s * .22, -s * .14, s * .08, s * .08, noise1(o.t, i) > .4 ? '#d8c890' : '#1a2028');
  R(g, s * 2.15, -s * .18, s * .25, s * .1, '#0b1016');
  const bl = (o.t * 1.3) % 1 < .12; if (bl) { E(g, -s * .9, s * .64, s * .06, s * .06, '#ff3030'); lit(out, -s * .9, s * .64, s * .9, .8, '255,50,50'); E(g, -s * 2.85, -s * 1.08, s * .05, s * .05, '#ffffff'); lit(out, -s * 2.85, -s * 1.08, s * .7, .7, '255,255,255'); }
  if (!o.off) { lit(out, s * 2.6, 0, s * .6, .5, HEAD); }
  g.restore();
}

// =========================================================== tampak depan / belakang
function riderFront(g: Ctx, x: number, y: number, s: number, helmet: boolean, back: boolean) {
  const c = '#030304'; // badan tegak + lengan ke setang
  PL(g, [x - s * .14, y, x - s * .17, y - s * .3, x - s * .1, y - s * .36, x + s * .1, y - s * .36, x + s * .17, y - s * .3, x + s * .14, y], c);
  LN(g, [x - s * .15, y - s * .3, x - s * .2, y - s * .1], c, s * .05); LN(g, [x + s * .15, y - s * .3, x + s * .2, y - s * .1], c, s * .05);
  E(g, x, y - s * .45, s * .085, s * .095, c); if (helmet) { E(g, x, y - s * .47, s * .105, s * .1, '#08090c'); if (!back) R(g, x - s * .07, y - s * .48, s * .14, s * .04, hexA(P.rim, .35)); }
  LN(g, [x - s * .12, y - s * .36, x + s * .12, y - s * .36], hexA(P.rim, .3), s * .01);
}
function motorFB(g: Ctx, s: number, o: VehOpt, out: VehOut, back: boolean, kind: string) {
  const r = s * .14; R(g, -s * .035, -r * 2, s * .07, r * 2, '#050505', s * .03);
  if (kind === 'sepeda') { LN(g, [0, -r * 2, 0, -s * .5, -s * .16, -s * .55, s * .16, -s * .55], '#0c0c0d', s * .02); riderFront(g, 0, -s * .38, s * .95, false, back); return; }
  if (kind === 'becak') { const w = s * .42; R(g, -w - s * .03, -s * .32, s * .06, s * .32, '#050505'); R(g, w - s * .03, -s * .32, s * .06, s * .32, '#050505'); const c = body('#8a2a20', -.5);
    R(g, -w, -s * .62, w * 2, s * .38, c); g.fillStyle = shade(c, -.25); g.beginPath(); g.moveTo(-w, -s * .62); g.quadraticCurveTo(-w * 1.05, -s * 1.15, 0, -s * 1.15); g.quadraticCurveTo(w * 1.05, -s * 1.15, w, -s * .62); g.fill();
    if (!back) { R(g, -w * .8, -s * 1.0, w * 1.6, s * .4, '#020203'); riderFront(g, 0, -s * .56, s * .85, false, false); } else { riderFront(g, 0, -s * .62, s, false, true); } return; }
  const c = body('#3a4a6a', -.45); PL(g, [-s * .16, -s * .22, -s * .2, -s * .48, s * .2, -s * .48, s * .16, -s * .22], c);
  LN(g, [-s * .24, -s * .58, s * .24, -s * .58], '#0e0e10', s * .025); E(g, -s * .26, -s * .6, s * .03, s * .02, '#111'); E(g, s * .26, -s * .6, s * .03, s * .02, '#111');
  if (kind === 'ojek' && !back && o.rider) riderFront(g, s * .06, -s * .44, s * .92, true, false);
  if (o.rider) riderFront(g, 0, -s * .4, s, true, back); if (kind === 'ojek' && back && o.rider) riderFront(g, s * .04, -s * .36, s * .92, true, true);
  if (o.off) return;
  if (back) { R(g, -s * .06, -s * .44, s * .12, s * .05, '#e01810'); lit(out, 0, -s * .42, s * .45, .65, TAIL); }
  else { E(g, 0, -s * .5, s * .06, s * .05, '#fffbea'); lit(out, 0, -s * .5, s * 1.2, .85, HEAD); }
}
function carFB(g: Ctx, s: number, o: VehOpt, out: VehOut, back: boolean, kind: string) {
  const big = kind === 'bus' || kind === 'truk', tall = big || kind === 'angkot' || kind === 'ambulans';
  const w = s * (big ? .78 : kind === 'pickup' ? .6 : .56), h = s * (big ? 1.45 : tall ? .82 : .66), r = s * (big ? .19 : .15);
  const col = kind === 'taksi' ? body('#2a5bb0', -.45) : kind === 'angkot' ? body('#1f8a5a', -.4) : kind === 'ambulans' ? body('#d8dde2', -.35) : kind === 'bus' ? body('#b0a080', -.55) : kind === 'truk' ? body('#4a5a30', -.55) : kind === 'pickup' ? body('#6a6a62', -.5) : body('#2c2e34', -.3);
  for (const sx of [-1, 1]) R(g, sx * w * .82 - s * .07, -r * 1.7, s * .14, r * 1.7, '#040404', s * .03);
  if (big) R(g, -w, -h, w * 2, h * .86, col, s * .05);
  else { PL(g, [-w, -s * .16, -w, -h * .6, -w * .76, -h, w * .76, -h, w, -h * .6, w, -s * .16], col); }
  // kaca
  const gy0 = big ? -h * .95 : -h * .96, gy1 = big ? -h * (back && kind === 'truk' ? .95 : .58) : -h * .6;
  if (!(back && kind === 'truk')) { PL(g, [-w * (big ? .9 : .72), gy0 + h * .04, w * (big ? .9 : .72), gy0 + h * .04, w * (big ? .92 : .88), gy1, -w * (big ? .92 : .88), gy1], '#0a0e14');
    const hy = gy1 - (gy1 - gy0) * .38; heads(g, back ? [-w * .3, w * .3] : [w * .35], hy, s * (big ? .07 : .065)); if (!back && (o.riders?.length || kind === 'angkot' || kind === 'bus')) heads(g, [-w * .35], hy, s * .065);
    g.fillStyle = hexA(P.rim, .08); g.beginPath(); g.moveTo(-w * .6, gy0 + h * .06); g.lineTo(-w * .2, gy0 + h * .06); g.lineTo(-w * .5, gy1); g.lineTo(-w * .85, gy1); g.fill(); }
  else { R(g, -w * .9, -h * .92, w * 1.8, h * .72, shade(col, -.2)); LN(g, [0, -h * .92, 0, -h * .2], 'rgba(0,0,0,.5)', s * .02); }
  if (kind === 'bus' && !back) { R(g, -w * .7, -h * .99, w * 1.4, h * .07, '#1a1206'); g.fillStyle = '#e8b040'; g.font = `${Math.max(6, Math.round(h * .05))}px monospace`; g.textAlign = 'center'; g.fillText('MALAM', 0, -h * .935); }
  if (kind === 'taksi') { R(g, -s * .13, -h - s * .07, s * .26, s * .07, '#e8d080'); lit(out, 0, -h - s * .03, s * .5, .45, '255,220,140'); }
  if (kind === 'ambulans') { const on = Math.sin(o.t * 12) > 0; R(g, -w * .5, -h - s * .06, w, s * .06, on ? '#ff2020' : '#2040ff'); lit(out, 0, -h - s * .03, s * 2.6, .6, on ? '255,40,40' : '60,80,255'); }
  R(g, -w * 1.02, -s * .26, w * 2.04, s * .08, shade(col, -.4), s * .02); // bemper
  R(g, -s * .1, -s * .24, s * .2, s * .055, '#d8d8cc'); // pelat
  LN(g, [-w, -h * .6, -w * .76, -h, w * .76, -h, w, -h * .6], hexA(P.rim, .3), s * .008);
  if (o.off) return;
  const ly = big ? -s * .42 : -s * .33;
  for (const sx of [-1, 1]) { if (back) { R(g, sx * w * .82 - s * .05, ly - s * .05, s * .1, s * .08, '#e01810'); lit(out, sx * w * .8, ly, s * .5, .6, TAIL); } else { E(g, sx * w * .74, ly, s * .065, s * .045, '#fffbea'); lit(out, sx * w * .74, ly, s * 1.1, .8, HEAD); } }
}
function delmanFB(g: Ctx, s: number, o: VehOpt, out: VehOut, back: boolean) {
  const hc = '#0a0908', c = body('#6a4a2a', -.5);
  if (back) { R(g, -s * .45, -s * .8, s * .9, s * .5, c); g.fillStyle = shade(c, -.25); g.beginPath(); g.moveTo(-s * .45, -s * .8); g.quadraticCurveTo(0, -s * 1.5, s * .45, -s * .8); g.fill(); for (const sx of [-1, 1]) R(g, sx * s * .5 - s * .03, -s * .6, s * .06, s * .6, '#050505'); riderFront(g, 0, -s * .8, s * .9, false, true); return; }
  for (const sx of [-1, 1]) R(g, sx * s * .5 - s * .03, -s * .6, s * .06, s * .6, '#050505');
  R(g, -s * .45, -s * .85, s * .9, s * .45, c); riderFront(g, 0, -s * .75, s * .9, false, false);
  const ph = o.moving ? o.t * 6 : 0; for (const sx of [-1, 1]) LN(g, [sx * s * .08, -s * .72, sx * s * .09, -s * .3 + Math.sin(ph + sx) * s * .03, sx * s * .08, 0], hc, s * .05);
  E(g, 0, -s * .82, s * .17, s * .2, hc); PL(g, [-s * .08, -s * .95, s * .08, -s * .95, s * .06, -s * 1.3, -s * .06, -s * 1.3], hc); E(g, 0, -s * 1.3, s * .07, s * .12, hc);
  E(g, -s * .035, -s * 1.33, s * .01, s * .01, '#c8b890'); E(g, s * .035, -s * 1.33, s * .01, s * .01, '#c8b890');
  if (!o.off) { E(g, s * .42, -s * .95, s * .03, s * .04, '#ffd890'); lit(out, s * .42, -s * .95, s * .5, .55, '255,210,130'); }
}

/** gambar kendaraan + pengendaranya; o.face = arah (side) */
export function drawVehicle(g: Ctx, kind: string, s: number, view: View, o: VehOpt, out: VehOut) {
  g.save();
  // bayangan di jalan
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(0, 0, s * (view === 'side' ? (kind === 'bus' || kind === 'truk' ? 2 : kind === 'kereta' ? 8 : 1.0) : .7), s * .05, 0, 0, 7); g.fill();
  const bump = o.moving ? Math.sin(o.t * 17) * s * .004 : 0; g.translate(0, bump);
  if (view === 'side') {
    g.scale(o.face ?? 1, 1);
    switch (kind) {
      case 'motor': motorSide(g, s, o, out, false); break; case 'ojek': motorSide(g, s, o, out, true); break; case 'sepeda': sepedaSide(g, s, o); break; case 'becak': becakSide(g, s, o, out); break;
      case 'truk': trukSide(g, s, o, out, false); break; case 'bus': trukSide(g, s, o, out, true); break; case 'delman': delmanSide(g, s, o, out); break; case 'gerobak': gerobakSide(g, s, o, out); break;
      case 'kereta': keretaSide(g, s, o, out); break; case 'pesawat': pesawatSide(g, s, o, out); break;
      default: carSide(g, s, o, out, kind);
    }
    g.restore(); flipOut(out, o.face ?? 1); return;
  }
  const back = view === 'back';
  switch (kind) {
    case 'motor': case 'ojek': case 'sepeda': case 'becak': motorFB(g, s, o, out, back, kind); break;
    case 'delman': delmanFB(g, s, o, out, back); break;
    case 'gerobak': case 'kereta': case 'pesawat': carFB(g, s, o, out, back, 'truk'); break;
    default: carFB(g, s, o, out, back, kind);
  }
  g.restore();
}
/** titik cahaya digambar di ruang dunia: cerminkan bila kendaraan menghadap kiri */
function flipOut(out: VehOut, f: number) { if (f >= 0) return; for (const l of out.light ?? []) l.x = -l.x; if (out.beam) { out.beam.x = -out.beam.x; out.beam.a = Math.PI - out.beam.a; } }

// ---------------------------------------------------------------- jalur jalan
/** jalan perspektif: garis tengah & setengah lebar di tiap ketinggian layar */
export interface RoadP { kind: 'persp'; vx: number; half: number; bend?: number; hz?: number; edge?: number }
/** jalan dilihat dari samping: jalur kendaraan (kedalaman z) + trotoar */
export interface RoadS { kind: 'side'; lanes: [number, number]; walk: number; band: [number, number] }
export type Road = RoadP | RoadS;
export interface RoadGeo { hz: number; yRef: number; cx: (y: number) => number; hw: (y: number) => number; }
/** geometri jalan perspektif; yRef = garis kaki tokoh (skala 1), skala benda di jalan = (y−hz)/(yRef−hz) */
export function roadGeo(r: RoadP, W: number, H: number, gy: number, yRef: number, U: number): RoadGeo {
  const hz = gy + (r.hz ?? 0) * H; const K = r.half * U / (yRef - hz); const yb = H * 1.35;
  return { hz, yRef, cx: (y: number) => W * r.vx + (r.bend ?? 0) * W * Math.pow(1 - clamp((y - hz) / (yb - hz)), 2.2), hw: (y: number) => W * .004 + Math.max(0, y - hz) * K };
}
/** posisi di jalan perspektif: D = jarak (1 = garis kaki tokoh), lane −1..1 (kiri..kanan dari setengah lebar) */
export function roadAt(geo: RoadGeo, D: number, lane: number) { const y = geo.hz + (geo.yRef - geo.hz) / Math.max(.05, D); return { x: geo.cx(y) + lane * geo.hw(y), y, s: 1 / Math.max(.05, D) }; }
