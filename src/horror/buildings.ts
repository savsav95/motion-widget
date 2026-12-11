/**
 * Cerita Horor — bangunan & perabot jalan: warung remang-remang, gedung rumah sakit angker, pom bensin tua,
 * halte, stasiun tua, menara bandara, gedung Belanda, toko tutup, palang kereta, lampu hias, reklame robek…
 * Titik asal = tengah bawah, s = tinggi orang dewasa (px).
 */
import { Ctx, P, hash, noise1, rgba } from './kit';
import { shade } from './people';
import type { PropOpt, PropOut } from './props';

type Fn = (g: Ctx, s: number, o: PropOpt, out: PropOut) => void;
const R = (g: Ctx, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const PL = (g: Ctx, pts: number[], c: string) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? g.lineTo(pts[i], pts[i + 1]) : g.moveTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
const LN = (g: Ctx, pts: number[], c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? g.lineTo(pts[i], pts[i + 1]) : g.moveTo(pts[i], pts[i + 1]); g.stroke(); };
const lit = (out: PropOut, x: number, y: number, r: number, a: number, rgb: string) => { (out.light ??= []).push({ x, y, r, rgb, a }); };
const flick = (t: number, seed = 0) => noise1(t * 7, seed) > .3 ? 1 : .25;
const hexA = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const wall = () => shade(P.far, .1), dark = () => shade(P.far, -.35);
function txt(g: Ctx, s: string, x: number, y: number, px: number, col: string, font = 'bold') { g.font = `${font} ${Math.max(5, Math.round(px))}px "Special Elite", monospace`; g.textAlign = 'center'; g.fillStyle = col; g.fillText(s, x, y); }
function windows(g: Ctx, x0: number, y0: number, cols: number, rows: number, w: number, h: number, gx: number, gy: number, o: PropOpt, out: PropOut, litK = .08, rgb = P.lightRGB) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = x0 + c * gx, y = y0 + r * gy, k = hash(r * 31 + c * 7 + o.seed);
    if (k < litK) { const f = flick(o.t, r * 5 + c); R(g, x, y, w, h, `rgba(${rgb},${.55 * f})`); lit(out, x + w / 2, y + h / 2, w * 2.2, .25 * f, rgb); }
    else { R(g, x, y, w, h, '#05070a'); if (k > .8) { LN(g, [x, y, x + w * .6, y + h * .7, x + w * .3, y + h], hexA(P.rim, .25), Math.max(1, w * .04)); } } // kaca pecah
    if (k > .55 && k < .6) { g.fillStyle = P.ghost; g.globalAlpha = .5; g.beginPath(); g.ellipse(x + w / 2, y + h * .45, w * .18, h * .25, 0, 0, 7); g.fill(); g.globalAlpha = 1; } // sosok di jendela
  }
}

/** warung remang-remang: terpal, lampu neon merah muda, tirai, bangku, botol */
const warung: Fn = (g, s, o, out) => {
  const w = s * 1.7, h = s * 1.25; const f = flick(o.t, 3); const pink = '255,60,140';
  R(g, -w, -h, w * 2, h, shade(P.wood, .05)); for (let i = 0; i < 9; i++) LN(g, [-w + i * w / 4.5, -h, -w + i * w / 4.5, 0], 'rgba(0,0,0,.35)', s * .01);
  R(g, -w * .9, -h * .72, w * 1.8, h * .4, `rgba(${pink},${.18 * f + .04})`); // bukaan berlampu
  for (let i = 0; i < 6; i++) { const x = -w * .8 + i * w * .3; R(g, x, -h * .7, s * .05, s * .15, ['#1a4020', '#40201a', '#202a40'][i % 3]); } // botol
  for (let i = 0; i < 5; i++) { const x = -w * .9 + i * w * .38, sw = Math.sin(o.t * 1.3 + i) * s * .02 * (1 + o.wind * 3); PL(g, [x, -h * .75, x + w * .34, -h * .75, x + w * .3 + sw, -h * .32, x + sw, -h * .3], `rgba(80,10,30,.55)`); } // tirai
  R(g, -w * .95, -h * .32, w * 1.9, s * .06, shade(P.wood, -.3)); // meja
  // atap terpal miring
  PL(g, [-w * 1.15, -h * 1.0, w * 1.15, -h * 1.0, w * 1.3, -h * 1.25, -w * 1.05, -h * 1.45], '#1a2a3e'); LN(g, [-w * 1.05, -h * 1.42, w * 1.28, -h * 1.22], 'rgba(255,255,255,.08)', s * .02);
  // neon merah muda + lampu hias
  R(g, -w * .7, -h * .96, w * 1.4, s * .035, `rgba(${pink},${.9 * f})`); lit(out, 0, -h * .9, s * 2.6, .55 * f, pink);
  for (let i = 0; i < 12; i++) { const x = -w + i * w / 5.5, y = -h * 1.0 + Math.sin(i * .9) * s * .03, on = (Math.floor(o.t * 3) + i) % 3 === 0; g.fillStyle = on ? ['#ff4060', '#40ff90', '#ffd040'][i % 3] : '#2a1a1a'; g.beginPath(); g.arc(x, y, s * .02, 0, 7); g.fill(); if (on) lit(out, x, y, s * .2, .4, '255,120,120'); }
  txt(g, 'WARUNG', 0, -h * 1.08, s * .15, `rgba(255,210,220,${.8 * f})`);
  for (const x of [-.75, .7]) { R(g, w * x - s * .3, -s * .32, s * .6, s * .05, shade(P.wood, -.3)); R(g, w * x - s * .26, -s * .28, s * .04, s * .28, '#050505'); R(g, w * x + s * .22, -s * .28, s * .04, s * .28, '#050505'); } // bangku panjang
};
/** gedung rumah sakit tua terbengkalai: 3 lantai, jendela pecah, palang merah pudar, papan nama */
const gedungRS: Fn = (g, s, o, out) => {
  const w = s * 4.2, h = s * 3.4; const c = shade(P.far, .18);
  R(g, -w, -h, w * 2, h, c); R(g, -w * 1.02, -h - s * .1, w * 2.04, s * .12, shade(c, -.3));
  for (let i = 0; i < 18; i++) { const x = -w + hash(i * 3 + o.seed) * w * 2, y = -h + hash(i * 7) * h; LN(g, [x, y, x + (hash(i) - .5) * s * .4, y + s * .3 + hash(i * 2) * s * .5], 'rgba(0,0,0,.35)', s * .012); } // retak & lumut
  g.fillStyle = 'rgba(20,30,10,.35)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(-w + hash(i * 9) * w * 2, -h + s * .1, s * .3, s * (.3 + hash(i) * .6), 0, 0, 7); g.fill(); }
  windows(g, -w * .92, -h * .9, 9, 3, s * .32, s * .48, w * .2, h * .28, o, out, .06, '190,230,210');
  R(g, -s * .5, -s * 1.15, s, s * 1.15, '#020304'); PL(g, [-s * .75, -s * 1.2, s * .75, -s * 1.2, s * .9, -s * 1.45, -s * .9, -s * 1.45], shade(c, -.2)); // pintu & kanopi
  R(g, -w * .5, -h * 1.0 - s * .55, w, s * .4, shade(c, -.15)); txt(g, 'RUMAH SAKIT', 0, -h - s * .25, s * .26, 'rgba(200,190,170,.55)'); // papan
  const f = flick(o.t, 9); R(g, w * .62, -h * .97, s * .42, s * .12, `rgba(200,20,20,${.5 * f + .1})`); R(g, w * .62 + s * .15, -h * .97 - s * .15, s * .12, s * .42, `rgba(200,20,20,${.5 * f + .1})`); lit(out, w * .62 + s * .21, -h * .91, s * .8, .4 * f, '220,30,30');
};
/** pom bensin tua: kanopi, dua pompa, kantor kecil, papan harga berkedip */
const pomBensin: Fn = (g, s, o, out) => {
  const w = s * 2.6, f = flick(o.t, 5); R(g, -w, -s * 2.0, w * 2, s * .28, shade(P.far, .2)); R(g, -w, -s * 1.76, w * 2, s * .05, `rgba(200,40,30,.6)`);
  for (const x of [-.8, .8]) R(g, w * x - s * .07, -s * 1.76, s * .14, s * 1.76, shade(P.far, .05));
  for (let i = 0; i < 4; i++) { const on = noise1(o.t * 5, i) > .25; R(g, -w * .75 + i * w * .5, -s * 1.73, s * .5, s * .04, on ? '#e8f0ee' : '#333'); if (on) lit(out, -w * .75 + i * w * .5 + s * .25, -s * 1.6, s * 1.4, .35, '220,240,235'); }
  for (const x of [-.3, .3]) { R(g, w * x - s * .14, -s * .65, s * .28, s * .65, shade('#a02020', -.55)); R(g, w * x - s * .09, -s * .58, s * .18, s * .14, `rgba(200,230,200,${.35 * f})`); LN(g, [w * x + s * .14, -s * .45, w * x + s * .24, -s * .2, w * x + s * .14, -s * .05], '#050505', s * .02); }
  R(g, w * 1.05, -s * 1.1, s * 1.1, s * 1.1, wall()); R(g, w * 1.15, -s * .9, s * .4, s * .35, `rgba(${P.lightRGB},${.3 * f})`); R(g, w * 1.65, -s * .85, s * .3, s * .85, '#030405');
  R(g, -w - s * .9, -s * 2.4, s * .1, s * 2.4, '#111'); R(g, -w - s * 1.25, -s * 2.5, s * .8, s * .55, shade('#1040a0', -.5)); txt(g, 'BBM', -w - s * .85, -s * 2.2, s * .2, `rgba(255,255,255,${.7 * f})`);
};
const halte: Fn = (g, s, o, out) => { const w = s * 1.3; R(g, -w, -s * 1.55, w * 2, s * .1, shade(P.far, .15)); for (const x of [-.95, .95]) R(g, w * x - s * .03, -s * 1.5, s * .06, s * 1.5, '#0b0b0d'); R(g, -w * .9, -s * 1.45, s * .05, s * 1.2, 'rgba(160,190,200,.12)'); R(g, -w * .8, -s * .42, w * 1.6, s * .06, shade(P.wood, -.2));
  const f = flick(o.t, 2); R(g, -w * .5, -s * 1.42, w, s * .03, `rgba(230,245,240,${.8 * f})`); lit(out, 0, -s * 1.35, s * 1.6, .35 * f, '220,240,235'); txt(g, 'HALTE', 0, -s * 1.58, s * .14, 'rgba(220,220,210,.6)'); };
const stasiun: Fn = (g, s, o, out) => { const w = s * 3.4, h = s * 2.4, c = shade(P.far, .14); R(g, -w, -h, w * 2, h, c); PL(g, [-w * 1.1, -h, w * 1.1, -h, w * .8, -h * 1.35, -w * .8, -h * 1.35], shade(c, -.3));
  for (let i = 0; i < 6; i++) { const x = -w * .85 + i * w * .34; g.fillStyle = '#04060a'; g.beginPath(); g.moveTo(x, -s * .1); g.lineTo(x, -h * .62); g.arc(x + s * .25, -h * .62, s * .25, Math.PI, 0); g.lineTo(x + s * .5, -s * .1); g.fill(); }
  windows(g, -w * .8, -h * .62, 6, 1, s * .3, s * .35, w * .34, 0, o, out, .25); R(g, -s * .5, -h * 1.22, s, s * .4, '#e8e0c8'); g.fillStyle = '#111'; g.beginPath(); g.arc(0, -h * 1.02, s * .16, 0, 7); g.fill(); LN(g, [0, -h * 1.02, 0, -h * 1.1, 0, -h * 1.02, s * .09, -h * .98], '#e8e0c8', s * .015);
  txt(g, 'STASIUN', 0, -h * 1.27, s * .18, 'rgba(220,210,190,.6)'); };
const menara: Fn = (g, s, o, out) => { R(g, -s * .35, -s * 4.2, s * .7, s * 4.2, shade(P.far, .12)); PL(g, [-s * .8, -s * 4.2, s * .8, -s * 4.2, s * .65, -s * 4.9, -s * .65, -s * 4.9], shade(P.far, .2)); R(g, -s * .7, -s * 4.85, s * 1.4, s * .5, `rgba(120,200,190,${.25 + .1 * noise1(o.t)})`);
  lit(out, 0, -s * 4.6, s * 1.5, .3, '120,220,200'); const on = (o.t * .8) % 1 < .1; R(g, -s * .04, -s * 5.2, s * .08, s * .3, '#111'); if (on) { g.fillStyle = '#ff3030'; g.beginPath(); g.arc(0, -s * 5.22, s * .06, 0, 7); g.fill(); lit(out, 0, -s * 5.22, s * 1.2, .8, '255,50,50'); } };
/** gedung tua peninggalan Belanda: pilar & lengkung, atap curam, seribu pintu */
const gedungBelanda: Fn = (g, s, o, out) => { const w = s * 4.4, h = s * 3.0, c = shade('#c8c0a8', -.72);
  R(g, -w, -h, w * 2, h, c); PL(g, [-w * 1.02, -h, w * 1.02, -h, w * .7, -h * 1.45, -w * .7, -h * 1.45], shade(c, -.35)); PL(g, [-w * .35, -h * 1.2, 0, -h * 1.75, w * .35, -h * 1.2], shade(c, -.25));
  for (let i = 0; i < 2; i++) R(g, -w * .6 + i * w * 1.1, -h * 1.75, s * .25, s * .9, shade(c, -.2));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = -w * .9 + i * w * .225, y = -h * (.95 - r * .48), on = hash(r * 9 + i + o.seed) < .07; g.fillStyle = on ? `rgba(${P.lightRGB},.5)` : '#030405'; g.beginPath(); g.moveTo(x, y + h * .4); g.lineTo(x, y + s * .15); g.arc(x + s * .17, y + s * .15, s * .17, Math.PI, 0); g.lineTo(x + s * .34, y + h * .4); g.fill(); if (on) lit(out, x + s * .17, y + s * .3, s * .8, .3, P.lightRGB); }
  R(g, -w * 1.02, -h * .5, w * 2.04, s * .07, shade(c, .15)); };
const tokoTutup: Fn = (g, s, o, out) => { const w = s * 1.2; R(g, -w, -s * 1.9, w * 2, s * 1.9, wall()); R(g, -w * .85, -s * 1.3, w * 1.7, s * 1.3, shade(P.far, -.1)); for (let i = 0; i < 14; i++) LN(g, [-w * .85, -s * 1.3 + i * s * .093, w * .85, -s * 1.3 + i * s * .093], 'rgba(0,0,0,.4)', s * .01); // rolling door
  R(g, -w * .9, -s * 1.75, w * 1.8, s * .3, shade(P.far, .25)); txt(g, 'TOKO', 0, -s * 1.52, s * .2, 'rgba(210,200,180,.45)'); LN(g, [-w * .4, -s * .9, -w * .1, -s * .6, w * .3, -s * .95], 'rgba(120,10,10,.6)', s * .03); };
const palangKereta: Fn = (g, s, o, out) => { R(g, -s * .04, -s * 1.2, s * .08, s * 1.2, '#1a1a1a'); const down = o.act === 'close' ? Math.min(1, o.k * 2) : o.act === 'open' ? 1 - Math.min(1, o.k * 2) : 1; g.save(); g.translate(0, -s * .9); g.rotate(-(1 - down) * 1.3);
  for (let i = 0; i < 6; i++) R(g, i * s * .35, -s * .04, s * .35, s * .08, i % 2 ? '#c01010' : '#d8d8d8'); g.restore(); const on = Math.floor(o.t * 2.5) % 2; for (const [x, k] of [[-.14, 0], [.14, 1]] as const) { g.fillStyle = on === k ? '#ff2020' : '#300'; g.beginPath(); g.arc(s * x, -s * 1.15, s * .07, 0, 7); g.fill(); if (on === k) (out.light ??= []).push({ x: s * x, y: -s * 1.15, r: s * 1.2, rgb: '255,40,40', a: .7 }); } };
const lampuMerah: Fn = (g, s, o, out) => { R(g, -s * .04, -s * 2.0, s * .08, s * 2.0, '#151515'); R(g, -s * .12, -s * 2.5, s * .24, s * .55, '#0b0b0b'); const on = Math.floor(o.t * 1.6) % 2 === 0; g.fillStyle = on ? '#ffb020' : '#2a1e05'; g.beginPath(); g.arc(0, -s * 2.23, s * .07, 0, 7); g.fill(); if (on) (out.light ??= []).push({ x: 0, y: -s * 2.23, r: s * 1.4, rgb: '255,180,40', a: .75 }); };
const reklame: Fn = (g, s, o) => { for (const x of [-.8, .8]) R(g, s * x - s * .05, -s * 2.4, s * .1, s * 2.4, '#111'); R(g, -s * 1.3, -s * 3.4, s * 2.6, s * 1.1, shade(P.far, .2)); PL(g, [s * .2, -s * 3.4, s * 1.3, -s * 3.4, s * 1.3, -s * 2.6, s * .9, -s * 2.9 + Math.sin(o.t * 2) * s * .05], shade(P.far, -.3)); txt(g, 'HATI-HATI', -s * .4, -s * 2.8, s * .22, 'rgba(200,40,30,.55)'); };
const lampuHias: Fn = (g, s, o, out) => { for (let i = 0; i < 14; i++) { const x = -s * 1.5 + i * s * .23, y = -s * 2.1 + Math.sin(i / 13 * Math.PI) * s * .3, on = (Math.floor(o.t * 4) + i) % 3 === 0; g.fillStyle = on ? ['#ff4060', '#40ff90', '#ffd040', '#40a0ff'][i % 4] : '#1a1414'; g.beginPath(); g.arc(x, y, s * .03, 0, 7); g.fill(); if (on) (out.light ??= []).push({ x, y, r: s * .3, rgb: '255,140,140', a: .4 }); } LN(g, [-s * 1.5, -s * 2.1, 0, -s * 1.8, s * 1.5, -s * 2.1], '#0a0a0a', s * .01); };
const posSatpam: Fn = (g, s, o, out) => { R(g, -s * .6, -s * 1.5, s * 1.2, s * 1.5, wall()); PL(g, [-s * .75, -s * 1.5, s * .75, -s * 1.5, s * .6, -s * 1.75, -s * .6, -s * 1.75], shade(P.far, -.3)); const f = flick(o.t, 4); R(g, -s * .45, -s * 1.15, s * .9, s * .45, `rgba(${P.lightRGB},${.35 * f})`); lit(out, 0, -s * .95, s * 1.2, .35 * f, P.lightRGB); };
const portal: Fn = (g, s) => { for (const x of [-1.6, 1.6]) R(g, s * x - s * .08, -s * 2.4, s * .16, s * 2.4, shade(P.far, .1)); R(g, -s * 1.7, -s * 2.6, s * 3.4, s * .3, shade(P.far, .15)); txt(g, 'SELAMAT JALAN', 0, -s * 2.39, s * .16, 'rgba(210,200,180,.5)'); };

export const BUILDINGS: Record<string, { f: Fn; s: number; tag?: 'back' }> = {
  warung: { f: warung, s: 1, tag: 'back' }, 'gedung-rs': { f: gedungRS, s: 1, tag: 'back' }, 'pom-bensin': { f: pomBensin, s: 1, tag: 'back' }, halte: { f: halte, s: 1, tag: 'back' },
  stasiun: { f: stasiun, s: 1, tag: 'back' }, menara: { f: menara, s: 1, tag: 'back' }, 'gedung-belanda': { f: gedungBelanda, s: 1, tag: 'back' }, 'toko-tutup': { f: tokoTutup, s: 1, tag: 'back' },
  'palang-kereta': { f: palangKereta, s: 1 }, 'lampu-merah': { f: lampuMerah, s: 1, tag: 'back' }, reklame: { f: reklame, s: 1, tag: 'back' }, 'lampu-hias': { f: lampuHias, s: 1, tag: 'back' }, 'pos-satpam': { f: posSatpam, s: 1, tag: 'back' }, gapura2: { f: portal, s: 1, tag: 'back' },
};
export const BUILDING_SYN: [RegExp, string][] = [
  [/\bwarung (remang|kopi|pinggir|malam)|warung\b|kedai/, 'warung'], [/\b(gedung |bekas )?rumah sakit (tua|angker|terbengkalai|kosong)|bekas rumah sakit/, 'gedung-rs'], [/\bpom bensin|spbu|pompa bensin/, 'pom-bensin'], [/\bhalte/, 'halte'],
  [/\bstasiun/, 'stasiun'], [/\bbandara|menara (kontrol|bandara)/, 'menara'], [/\bgedung (tua|belanda|kolonial)|lawang sewu|bangunan belanda/, 'gedung-belanda'], [/\btoko (tutup|kosong|tua)|ruko/, 'toko-tutup'],
  [/\bpalang (kereta|pintu)|perlintasan/, 'palang-kereta'], [/\blampu (merah|lalu lintas)|traffic/, 'lampu-merah'], [/\breklame|baliho|billboard/, 'reklame'], [/\blampu (hias|kelap)|lampu warna-warni/, 'lampu-hias'], [/\bpos (satpam|jaga|penjaga)/, 'pos-satpam'],
];
export { rgba };
