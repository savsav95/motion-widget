/** Latar adegan + lapisan depan (foreground). Semua relatif terhadap ukuran frame. */
import { Ctx, C, sh, fl, rect, circ, ell, line, hl, withT, rr, rnd, blobPath, sparkle, RS, bgFill, stickLineBg } from './core';
import { shade } from './character';
import { drawMotor } from './props';

export interface Frame { W: number; H: number; floor: number; u: number; v: boolean; }

export const BACKGROUNDS = ['plain', 'kitchen', 'livingroom', 'bedroom', 'office', 'bank', 'market', 'hospital', 'classroom',
  'palace', 'temple', 'desert', 'village', 'battlefield', 'forest', 'enchanted', 'forest-night', 'mountain', 'volcano', 'river',
  'beach', 'ocean', 'underwater', 'sky-day', 'sky-night', 'space', 'graveyard', 'haunted-house', 'dark-room', 'city-day', 'city-night', 'map', 'cave', 'prehistoric',
  'gang', 'gang-night', 'warung', 'pangkalan-ojek', 'kos', 'sawah', 'masjid', 'sekolah', 'airport', 'control-room', 'plane-cabin', 'train',
  'cafe', 'shop', 'park', 'road', 'factory', 'field', 'gym', 'bus-stop', 'salon', 'garden'] as const;
export type BgName = typeof BACKGROUNDS[number];

export const FOREGROUNDS = ['none', 'plant', 'books', 'desk', 'counter', 'clouds', 'palm', 'grass', 'fog', 'leaves', 'curtain', 'cobweb', 'bars'] as const;
export type FgName = typeof FOREGROUNDS[number];

// ---------- helper ----------
const fillAll = (ctx: Ctx, F: Frame, c: string) => { ctx.fillStyle = bgFill(ctx, c); ctx.fillRect(-F.W, -F.H, F.W * 3, F.H * 3); };
const band = (ctx: Ctx, F: Frame, y: number, c: string, stroke = false) => { if (RS.mode === 'whiteboard' || stickLineBg()) { if (stroke) line(ctx, `M${-F.W},${y} L${F.W * 2},${y}`, 6); return; } ctx.fillStyle = c; ctx.fillRect(-F.W, y, F.W * 3, F.H * 3); if (stroke) { ctx.fillStyle = C.O; ctx.fillRect(-F.W, y - 3, F.W * 3, 6); } };
function waveFill(ctx: Ctx, F: Frame, y: number, amp: number, len: number, ph: number, col: string, stroke = true) {
  const p = new Path2D(); p.moveTo(-F.W, y); for (let x = -F.W; x <= F.W * 2; x += 20) p.lineTo(x, y + amp * Math.sin((x / len) * Math.PI * 2 + ph));
  p.lineTo(F.W * 2, F.H * 3); p.lineTo(-F.W, F.H * 3); p.closePath(); sh(ctx, p, col, stroke);
}
function stars(ctx: Ctx, F: Frame, n: number, t: number, seed = 1, hMax = 1) {
  for (let i = 0; i < n; i++) { const x = rnd(i + seed) * F.W, y = rnd(i + seed + 500) * F.H * hMax; const tw = .55 + .45 * Math.sin(t * 2 + i); ctx.save(); ctx.globalAlpha *= (.45 + .55 * tw); sparkle(ctx, x, y, (.25 + rnd(i + seed + 900) * .45) * tw * F.u * 1.4, C.cream); ctx.restore(); }
}
export function cloud(ctx: Ctx, x: number, y: number, s: number, col = C.white, a = 1) {
  const pa = ctx.globalAlpha; ctx.globalAlpha = pa * a; withT(ctx, x, y, 0, s, () => { sh(ctx, 'M-160,40 Q-176,-14 -110,-22 Q-96,-86 -20,-74 Q30,-124 100,-66 Q172,-70 168,-6 Q206,30 160,46 Z', col); fl(ctx, 'M-150,40 Q20,52 160,40 Q120,30 40,34 Q-60,32 -150,40Z', shade(col, -.08)); }); ctx.globalAlpha = pa;
}
function moon(ctx: Ctx, x: number, y: number, s: number, full = true, bg = C.night) {
  withT(ctx, x, y, 0, s, () => { ctx.save(); ctx.globalAlpha *= (.18); circ(ctx, 0, 0, 230, C.cream, false); ctx.restore(); circ(ctx, 0, 0, 140, C.cream); fl(ctx, 'M40,-120 Q130,-40 100,70 Q60,130 -10,138 Q90,90 100,10 Q100,-70 40,-120Z', C.cream2); circ(ctx, -40, -40, 22, C.cream2, false); circ(ctx, 45, 50, 15, C.cream2, false); if (!full) circ(ctx, 70, -50, 140, bg, false); });
}
function sun(ctx: Ctx, x: number, y: number, s: number, t: number) {
  withT(ctx, x, y, 0, s, () => { ctx.save(); ctx.globalAlpha *= (.25); circ(ctx, 0, 0, 230, C.yellow, false); ctx.restore(); for (let i = 0; i < 10; i++) withT(ctx, 0, 0, i * 36 + t * 8, 1, () => sh(ctx, 'M-12,-200 Q0,-215 12,-200 L8,-160 L-8,-160Z', C.yellow, false)); circ(ctx, 0, 0, 130, C.yellow); fl(ctx, 'M60,-100 Q130,0 70,100 Q120,0 60,-100Z', C.yellow2); });
}
function tree(ctx: Ctx, x: number, y: number, s: number, col = C.green, trunk = C.brown, t = 0) {
  withT(ctx, x, y, Math.sin(t * .8 + x) * 1.2, s, () => {
    sh(ctx, 'M-22,0 Q-26,-120 -14,-200 L14,-200 Q26,-120 22,0 Z', trunk); fl(ctx, 'M6,-200 L14,-200 Q26,-120 22,0 L10,0 Q14,-120 6,-200Z', shade(trunk, -.18));
    sh(ctx, blobPath(0, -300, 150, Math.round(x) % 97 + 3, 9, .9, .28), col); fl(ctx, blobPath(40, -260, 90, 5, 7, .8, .2), shade(col, -.12), .7);
    circ(ctx, -50, -340, 14, shade(col, .25), false);
  });
}
function pine(ctx: Ctx, x: number, y: number, s: number, col: string) {
  withT(ctx, x, y, 0, s, () => { rect(ctx, -14, -40, 28, 60, 6, C.brown2); sh(ctx, 'M0,-360 L80,-200 L40,-206 L110,-60 L-110,-60 L-40,-206 L-80,-200 Z', col); fl(ctx, 'M0,-360 L80,-200 L40,-206 L110,-60 L30,-60 L10,-200Z', shade(col, -.14)); });
}
function windowArch(ctx: Ctx, x: number, y: number, w: number, h: number, sky: string, night = false) {
  sh(ctx, `M${x},${y + h} L${x},${y + w / 2} Q${x},${y} ${x + w / 2},${y} Q${x + w},${y} ${x + w},${y + w / 2} L${x + w},${y + h} Z`, sky);
  if (night) { sparkle(ctx, x + w * .3, y + h * .3, 1.2); sparkle(ctx, x + w * .7, y + h * .5, .9); }
  line(ctx, `M${x + w / 2},${y} L${x + w / 2},${y + h} M${x},${y + h * .55} L${x + w},${y + h * .55}`, 6); rect(ctx, x - 14, y + h, w + 28, 22, 8, C.white);
}
function plantPot(ctx: Ctx, x: number, y: number, s: number) {
  withT(ctx, x, y, 0, s, () => {
    for (let i = 0; i < 6; i++) withT(ctx, 0, -110, -70 + i * 28, 1, () => sh(ctx, 'M0,0 Q-40,-90 0,-170 Q40,-90 0,0Z', i % 2 ? C.green : C.green2));
    sh(ctx, 'M-60,-120 L60,-120 L46,0 L-46,0Z', C.coral); fl(ctx, 'M30,-120 L60,-120 L46,0 L28,0Z', C.coral2);
  });
}
function lamp(ctx: Ctx, x: number, y: number, s: number, t: number) { withT(ctx, x, y, 0, s, () => { line(ctx, 'M0,-400 L0,-120', 5); ctx.save(); ctx.globalAlpha *= (.22 + .04 * Math.sin(t * 3)); sh(ctx, 'M-60,-40 L-260,420 L260,420 L60,-40Z', C.yellow, false); ctx.restore(); sh(ctx, 'M-80,-40 Q0,-140 80,-40 Z', C.yellow); circ(ctx, 0, -36, 16, C.white); }); }
function candle(ctx: Ctx, x: number, y: number, s: number, t: number) {
  withT(ctx, x, y, 0, s, () => { const f = 1 + .12 * Math.sin(t * 17) + .06 * Math.sin(t * 31); ctx.save(); ctx.globalAlpha *= (.25); circ(ctx, 0, -120, 120 * f, C.yellow, false); ctx.restore(); rect(ctx, -22, -90, 44, 110, 10, C.cream); sh(ctx, 'M-22,-80 Q-10,-60 0,-80 Q10,-66 22,-80', null, true, 4); withT(ctx, 0, -100, Math.sin(t * 9) * 4, 1, () => sh(ctx, `M0,${-50 * f} Q20,-14 0,0 Q-20,-14 0,${-50 * f}Z`, C.orange, true, 4)); });
}
function grave(ctx: Ctx, x: number, y: number, s: number, kind: number) {
  withT(ctx, x, y, (kind % 3 - 1) * 4, s, () => {
    if (kind % 2) { sh(ctx, 'M-60,0 L-60,-120 Q-60,-180 0,-180 Q60,-180 60,-120 L60,0Z', C.rock); fl(ctx, 'M30,-170 Q60,-150 60,-120 L60,0 L36,0Z', C.rock2); line(ctx, 'M-26,-110 L26,-110 M-26,-80 L20,-80', 5, C.rock2); }
    else { sh(ctx, 'M-14,0 L-14,-150 L14,-150 L14,0Z M-60,-120 L60,-120 L60,-92 L-60,-92Z', C.rock); }
    sh(ctx, 'M-80,0 Q0,-24 80,0 Z', C.green3);
  });
}

// ---------- latar ----------
type BgFn = (ctx: Ctx, F: Frame, t: number, col?: string) => void;
export 
/** teras rumah di gang: tembok, pintu, jendela teralis, jemuran, pagar, lampu, motor */
function gangScene(ctx: Ctx, F: Frame, t: number, night: boolean, col?: string) {
  const u = F.u, W = F.W, fl_ = F.floor;
  const gv = ((BGX.variant % 4) + 4) % 4; // variasi warna rumah di gang
  const sky = col ?? (night ? '#2B3352' : C.sky), wall = night ? '#5D6A86' : ['#F2E3C6', '#D9EAD3', '#F7D6C9', '#DCE3F2'][gv], wall2 = night ? '#4C5873' : shade(['#F2E3C6', '#D9EAD3', '#F7D6C9', '#DCE3F2'][gv], -.08), roof = night ? '#6E3A35' : ['#C4573F', '#3E6E8A', '#8A5A3C', '#6A8A3E'][gv];
  fillAll(ctx, F, sky); if (night) stars(ctx, F, 25, t, 21, .25); else cloud(ctx, W * .8, F.H * .1, .8 * u);
  // rumah tetangga di belakang
  rect(ctx, -40 * u, fl_ - 1180 * u, W * .45, 400 * u, 4, night ? '#46506A' : '#D9C7A6'); sh(ctx, `M${-80 * u},${fl_ - 1180 * u} L${W * .2},${fl_ - 1330 * u} L${W * .5},${fl_ - 1180 * u}Z`, roof);
  rect(ctx, W * .6, fl_ - 1220 * u, W * .5, 440 * u, 4, night ? '#46506A' : '#E6D7B6'); sh(ctx, `M${W * .55},${fl_ - 1220 * u} L${W * .85},${fl_ - 1360 * u} L${W * 1.15},${fl_ - 1220 * u}Z`, roof);
  // rumah utama
  rect(ctx, W * .02, fl_ - 860 * u, W * .96, 860 * u, 4, wall); fl(ctx, rr(W * .02, fl_ - 860 * u, W * .96, 50 * u, 0), wall2);
  sh(ctx, `M${-W * .04},${fl_ - 840 * u} L${W * .1},${fl_ - 1000 * u} L${W * .9},${fl_ - 1000 * u} L${W * 1.04},${fl_ - 840 * u}Z`, roof);
  for (let i = 1; i < 9; i++) line(ctx, `M${W * (i / 9)},${fl_ - 990 * u} L${W * (i / 9) + (i - 4.5) * 8 * u},${fl_ - 846 * u}`, 3, shade(roof, -.25));
  // pintu & jendela teralis
  rect(ctx, W * .38, fl_ - 520 * u, 200 * u, 520 * u, 6, night ? '#5A3A2A' : '#8A5A3C'); rect(ctx, W * .38 + 24 * u, fl_ - 490 * u, 152 * u, 200 * u, 4, night ? '#4A2E22' : '#7A4C30'); rect(ctx, W * .38 + 24 * u, fl_ - 260 * u, 152 * u, 200 * u, 4, night ? '#4A2E22' : '#7A4C30'); circ(ctx, W * .38 + 170 * u, fl_ - 270 * u, 9 * u, C.gold);
  const wx = W * .7, wy = fl_ - 560 * u; rect(ctx, wx, wy, 220 * u, 240 * u, 6, night ? '#F2C86A' : C.window); for (let i = 1; i < 5; i++) line(ctx, `M${wx + i * 44 * u},${wy} L${wx + i * 44 * u},${wy + 240 * u}`, 5, C.dark); line(ctx, `M${wx},${wy + 120 * u} L${wx + 220 * u},${wy + 120 * u}`, 5, C.dark);
  rect(ctx, W * .66, fl_ - 300 * u, 110 * u, 80 * u, 8, '#2F7A55'); // papan nomor rumah (polos)
  // lampu teras
  if (night) { ctx.save(); ctx.globalAlpha *= .22 + .03 * Math.sin(t * 3); circ(ctx, W * .62, fl_ - 700 * u, 220 * u, C.yellow, false); ctx.restore(); }
  circ(ctx, W * .62, fl_ - 700 * u, 26 * u, night ? '#FFF0B0' : C.cream); line(ctx, `M${W * .62},${fl_ - 726 * u} L${W * .62},${fl_ - 780 * u}`, 4);
  // jemuran
  line(ctx, `M${W * .08},${fl_ - 760 * u} Q${W * .5},${fl_ - 720 * u} ${W * .95},${fl_ - 770 * u}`, 4);
  [C.dark, C.blue, C.grey, C.brown].forEach((c, i) => withT(ctx, W * (.2 + i * .19), fl_ - 744 * u + Math.abs(i - 1.5) * 5 * u, Math.sin(t * 2 + i) * 2, u * .9, () => sh(ctx, 'M-46,0 L-20,-10 Q0,4 20,-10 L46,0 L60,30 L40,40 L36,120 L-36,120 L-40,40 L-60,30Z', night ? shade(c, -.3) : c)));
  // pagar & pot
  for (let i = 0; i < 6; i++) rect(ctx, W * .04 + i * 34 * u, fl_ - 300 * u, 18 * u, 300 * u, 4, '#3E8A5C'); rect(ctx, W * .03, fl_ - 300 * u, 220 * u, 22 * u, 4, '#3E8A5C'); rect(ctx, W * .03, fl_ - 140 * u, 220 * u, 18 * u, 4, '#3E8A5C');
  band(ctx, F, fl_, night ? '#3A4256' : '#B9B4A6', true); band(ctx, F, fl_ + 70 * u, night ? '#2C3344' : '#8E8A80');
  withT(ctx, W * .9, fl_ - 30 * u, 0, u * .75, () => drawMotor(ctx, night ? '#8A8F9C' : '#E8E4DA', t));
}

/** true = perabot besar latar (sofa/kasur) tidak digambar, karena tokoh sedang memakai perabotnya sendiri */
export const BGX = { bare: false, variant: 0 };
/** pesawat tampak samping (latar bandara) */
function planeSide(ctx: Ctx) { sh(ctx, 'M-300,-26 L-345,-140 L-285,-140 L-215,-26 Z', C.white); sh(ctx, 'M-310,-28 L250,-28 Q330,-28 345,8 Q330,40 250,40 L-270,40 Q-320,40 -320,6 Q-320,-28 -310,-28 Z', C.white); sh(ctx, 'M-300,14 L330,14 Q328,24 318,28 L-290,28 Z', C.coral, false); sh(ctx, 'M-60,18 L-200,110 L-140,110 L40,18Z', C.grey); for (let i = 0; i < 10; i++) circ(ctx, -150 + i * 34, -6, 7, C.window, false); }
/** uap kecil (mesin kopi) */
const steamSmall = (ctx: Ctx, t: number, x: number, y: number) => { for (let i = 0; i < 2; i++) { const k = (t * .6 + i / 2) % 1; ctx.save(); ctx.globalAlpha *= (1 - k) * .8; hl(ctx, `M${x + (i - .5) * 40},${y - k * 70} q-12,-20 0,-40 q12,-20 0,-40`, 7, C.white); ctx.restore(); } };
const VV = () => ((BGX.variant % 4) + 4) % 4;
/** pohon kelapa sederhana (pantai/sawah) */
function palm(ctx: Ctx, x: number, y: number, s: number, t: number) { withT(ctx, x, y, 0, s, () => { sh(ctx, 'M-14,0 Q10,-260 40,-520 L62,-516 Q30,-260 14,0Z', C.brown2);
  for (let k = 0; k < 6; k++) { const a = -2.6 + k * .55 + Math.sin(t * 1.2 + k) * .04; withT(ctx, 50, -520, a * 180 / Math.PI, 1, () => sh(ctx, 'M0,0 Q110,-40 220,20 Q110,-10 0,14Z', '#3FA060')); } circ(ctx, 50, -510, 16, C.brown); }); }
/** variasi warna gedung jalan kota */
const CITY_PAL = [[C.lav2, C.blue, C.pink2, C.lav], ['#F2B880', '#9FD8BA', '#F59C8E', '#F5D27A'], ['#9DB8E0', '#C9A3D8', '#7EC8E3', '#B9C7EE'], ['#E8C9A0', '#C4573F', '#D9C7A6', '#8AA87A']];
const pick = <T,>(a: T[]) => a[((BGX.variant % a.length) + a.length) % a.length];
/** lantai berantakan: pakaian, kertas, mainan, kaleng, buku berserakan (lapisan latar, di belakang tokoh) */
export function drawMess(ctx: Ctx, F: Frame, t: number) {
  const u = F.u, W = F.W, y0 = F.floor;
  const shirt = 'M-46,0 L-20,-10 Q0,4 20,-10 L46,0 L60,30 L40,40 L36,110 L-36,110 L-40,40 L-60,30Z';
  const items: [number, number, number, number][] = [[.1, 60, -18, 0], [.3, 150, 12, 1], [.47, 40, 0, 2], [.62, 170, -8, 3], [.82, 70, 25, 4], [.92, 190, -30, 5], [.2, 220, 40, 6], [.72, 260, 0, 1]];
  for (const [fx, dy, rot, k] of items) withT(ctx, W * fx, y0 + dy * u, rot, u * .9, () => {
    if (k === 0) { withT(ctx, 0, 0, 90, .8, () => sh(ctx, shirt, C.blue)); }
    else if (k === 1) { rect(ctx, -60, -10, 120, 80, 4, C.white); line(ctx, 'M-40,10 L40,10 M-40,30 L30,30 M-40,50 L20,50', 3, C.steel2); }
    else if (k === 2) { sh(ctx, 'M-70,0 L50,0 Q80,0 80,-24 L60,-40 L-70,-40Z', C.coral); circ(ctx, -40, 6, 16, C.dark); circ(ctx, 40, 6, 16, C.dark); }
    else if (k === 3) { withT(ctx, 0, 0, 0, 1, () => { rect(ctx, -26, -70, 52, 70, 10, C.red); rect(ctx, -26, -50, 52, 20, 0, C.white, false); }); }
    else if (k === 4) { circ(ctx, 0, -38, 38, C.yellow); line(ctx, 'M-36,-38 Q0,-20 36,-38', 4, C.orange); }
    else if (k === 5) { rect(ctx, -70, -30, 140, 30, 6, C.purple); rect(ctx, -60, -58, 120, 28, 6, C.mint2); }
    else { withT(ctx, 0, 0, 0, .7, () => sh(ctx, 'M-20,-90 L20,-90 L24,-20 Q50,-10 70,10 L60,30 Q30,10 -20,10Z', C.pink)); }
  });
}
export const BG: Record<BgName, BgFn> = {
  plain: (ctx, F, t, col) => { fillAll(ctx, F, col ?? C.pink); band(ctx, F, F.floor, C.counter); },

  kitchen: (ctx, F, t, col) => {
    // dapur sungguhan: lemari atas, keramik dinding, meja dapur + lemari bawah, kompor + wajan, kulkas, rak bumbu
    const u = F.u, W = F.W, fl_ = F.floor; const wall = col ?? pick(['#FCE9CF', '#DDF0E4', '#E3ECF8']); const cab = pick([C.mint2, '#F2B880', C.blue]), tile = pick([C.white, '#FFF6E6', '#F0F6FF']);
    fillAll(ctx, F, wall);
    const top = fl_ - 330 * u, tH = 300 * u;
    ctx.save(); ctx.beginPath(); ctx.rect(-W, top - tH, W * 3, tH); ctx.clip(); ctx.fillStyle = tile; ctx.fillRect(-W, top - tH, W * 3, tH);
    for (let i = -20; i < 40; i++) line(ctx, `M${i * 75 * u},${top - tH} L${i * 75 * u},${top}`, 2, C.steel2); for (let j = 1; j < 4; j++) line(ctx, `M${-W},${top - j * 75 * u} L${W * 2},${top - j * 75 * u}`, 2, C.steel2); ctx.restore();
    windowArch(ctx, W * .5 - 150 * u, fl_ - 1130 * u, 300 * u, 420 * u, C.sky);
    for (const [x0, n] of [[-W * .1, 3], [W * .5 + 200 * u, 3]] as [number, number][]) for (let i = 0; i < n; i++) { const x = x0 + i * 150 * u; rect(ctx, x, fl_ - 1150 * u, 140 * u, 300 * u, 10, cab); rect(ctx, x + 50 * u, fl_ - 880 * u, 40 * u, 10 * u, 4, C.steel2); }
    // rak bumbu
    rect(ctx, W * .5 - 170 * u, top - 190 * u, 340 * u, 16 * u, 4, C.wood); [C.red, C.yellow2, C.green2, C.coral].forEach((c, i) => { rect(ctx, W * .5 - 150 * u + i * 85 * u, top - 260 * u, 50 * u, 70 * u, 10, c); rect(ctx, W * .5 - 146 * u + i * 85 * u, top - 280 * u, 42 * u, 22 * u, 6, C.white); });
    // meja & lemari bawah
    sh(ctx, `M${-W},${top} L${W * 2},${top} L${W * 2},${top + 40 * u} L${-W},${top + 40 * u}Z`, C.steel);
    band(ctx, F, top + 40 * u, cab); for (let i = -6; i < 16; i++) { const x = i * 190 * u; line(ctx, `M${x},${top + 40 * u} L${x},${fl_}`, 4, shade(cab, -.25)); rect(ctx, x + 70 * u, top + 90 * u, 50 * u, 10 * u, 4, C.steel2); }
    // kompor + wajan berasap
    if (!BGX.bare) withT(ctx, W * .16, top, 0, u, () => { rect(ctx, -120, -26, 240, 26, 6, C.dark); circ(ctx, -55, -30, 6, C.orange, false); sh(ctx, 'M-110,-40 Q-60,-6 -10,-40Z', C.dark); line(ctx, 'M-10,-38 L60,-60', 10, C.dark); rect(ctx, 40, -110, 80, 80, 14, C.silver); rect(ctx, 30, -120, 100, 16, 6, C.steel2);
      ctx.save(); ctx.globalAlpha *= .5; for (let k = 0; k < 3; k++) { const ph = (t * .6 + k / 3) % 1; circ(ctx, 80 + Math.sin(t * 2 + k) * 14, -140 - ph * 140, 14 + ph * 16, C.white, false); } ctx.restore(); });
    // kulkas
    if (!BGX.bare) withT(ctx, W * .9, fl_, 0, u, () => { rect(ctx, -130, -1000, 260, 1000, 24, C.silver); line(ctx, 'M-130,-620 L130,-620', 5); rect(ctx, -110, -760, 16, 90, 6, C.steel2); rect(ctx, -110, -560, 16, 140, 6, C.steel2); circ(ctx, 40, -860, 22, C.coral); rect(ctx, 10, -800, 70, 50, 6, C.yellow); });
    band(ctx, F, fl_, pick(['#E9D2B0', '#CFC6E8', '#D8E3D0']), true);
    for (let i = -8; i < 20; i++) line(ctx, `M${i * 160 * u},${fl_} L${i * 160 * u - 60 * u},${F.H}`, 3, '#00000012');
  },
  airport: (ctx, F, t, col) => {
    // ruang tunggu bandara: jendela kaca besar, landasan & pesawat lewat, papan jadwal (tanpa tulisan), kursi tunggu
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#E6EEF7');
    const top = fl_ - 1250 * u, wh = 900 * u;
    ctx.fillStyle = C.sky; ctx.fillRect(-W, top, W * 3, wh); cloud(ctx, W * .2, top + 160 * u, .8 * u); cloud(ctx, W * .8, top + 260 * u, .6 * u);
    ctx.fillStyle = '#9FB7C9'; ctx.fillRect(-W, top + wh - 160 * u, W * 3, 160 * u); line(ctx, `M${-W},${top + wh - 80 * u} L${W * 2},${top + wh - 80 * u}`, 6, C.white);
    const px = ((t * 120 * u) % (W * 1.8)) - W * .4; withT(ctx, px, top + wh - 220 * u - Math.max(0, px - W * .4) * .25, -Math.min(12, Math.max(0, px - W * .4) * .03), .55 * u, () => planeSide(ctx));
    for (let i = -6; i < 16; i++) rect(ctx, i * 260 * u, top - 10 * u, 22 * u, wh + 20 * u, 4, C.steel2);
    rect(ctx, -W, top - 40 * u, W * 3, 40 * u, 0, C.steel2); rect(ctx, -W, top + wh, W * 3, 30 * u, 0, C.steel2);
    // papan jadwal
    withT(ctx, W * .5, top - 160 * u, 0, u, () => { rect(ctx, -260, -90, 520, 150, 14, C.dark); for (let i = 0; i < 4; i++) { rect(ctx, -230, -70 + i * 32, 140, 18, 4, C.yellow, false); rect(ctx, -70, -70 + i * 32, 200, 18, 4, '#7CF5B8', false); circ(ctx, 200, -61 + i * 32, 8, i === 1 ? C.red : '#7CF5B8', false); } });
    band(ctx, F, fl_, '#CBD5E1', true); for (let i = -8; i < 20; i++) line(ctx, `M${i * 200 * u},${fl_} L${i * 200 * u - 80 * u},${F.H}`, 3, '#00000010');
    // kursi tunggu
    if (!BGX.bare) for (const cx of [W * .12, W * .88]) withT(ctx, cx, fl_, 0, u * .9, () => { for (let k = -1; k <= 1; k++) { rect(ctx, k * 110 - 48, -230, 96, 120, 20, C.blue2); rect(ctx, k * 110 - 50, -120, 100, 36, 12, C.blue); } line(ctx, 'M-150,-84 L150,-84 M-120,-84 L-120,0 M120,-84 L120,0', 8, C.dark); });
  },
  'plane-cabin': (ctx, F, t, col) => {
    // kabin pesawat: dinding melengkung, jendela oval berawan bergerak, bagasi kabin, deretan kursi
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#EEF0F4');
    sh(ctx, `M${-W},${fl_ - 1500 * u} Q${W * .5},${fl_ - 1700 * u} ${W * 2},${fl_ - 1500 * u} L${W * 2},${-F.H} L${-W},${-F.H}Z`, '#D9DEE7', false);
    rect(ctx, -W, fl_ - 1480 * u, W * 3, 200 * u, 0, '#C9D0DC'); for (let i = -6; i < 16; i++) { rect(ctx, i * 300 * u + 20 * u, fl_ - 1470 * u, 260 * u, 180 * u, 18, '#DDE2EA'); circ(ctx, i * 300 * u + 150 * u, fl_ - 1310 * u, 8 * u, '#FFE58A', false); }
    for (let i = -4; i < 12; i++) { const x = i * 330 * u + 120 * u, y = fl_ - 1020 * u;
      withT(ctx, x, y, 0, u, () => { ell(ctx, 0, 0, 95, 130, '#B9C2D0', true, 0, 6); ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 70, 104, 0, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = C.sky; ctx.fillRect(-80, -120, 160, 240); const cx = ((t * 160 + i * 97) % 320) - 160; cloud(ctx, -cx, -20, .45); cloud(ctx, -cx + 200, 50, .35); ctx.restore(); ell(ctx, 0, 0, 70, 104, null as any, true, 0, 5); });
    }
    if (!BGX.bare) for (let i = -3; i < 10; i++) withT(ctx, i * 420 * u + 210 * u, fl_, 0, u * .95, () => { rect(ctx, -110, -560, 220, 420, 50, '#3E6FB0'); rect(ctx, -90, -600, 180, 70, 24, '#F1F3F7'); rect(ctx, -130, -170, 260, 90, 30, '#2F5C96'); rect(ctx, -20, -90, 40, 90, 6, '#8C96A8'); });
    band(ctx, F, fl_, '#8E7FB0', true); for (let i = -8; i < 20; i++) line(ctx, `M${i * 200 * u},${fl_ + 30 * u} L${i * 200 * u + 90 * u},${fl_ + 30 * u}`, 5, '#ffffff22');
  },
  train: (ctx, F, t, col) => {
    // gerbong kereta: jendela lebar dengan pemandangan bergerak (sawah, bukit, tiang listrik), pegangan gantung, kursi
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#E8EFE9');
    const top = fl_ - 1350 * u, wh = 620 * u;
    ctx.save(); ctx.beginPath(); ctx.rect(-W, top, W * 3, wh); ctx.clip();
    ctx.fillStyle = C.sky; ctx.fillRect(-W, top, W * 3, wh); const sp = t * 420 * u;
    for (let i = -2; i < 8; i++) { const x = ((i * 700 * u - sp * .35) % (W * 3.5) + W * 3.5) % (W * 3.5) - W; sh(ctx, `M${x - 500 * u},${top + wh} Q${x},${top + wh * .25} ${x + 500 * u},${top + wh}Z`, i % 2 ? '#9BCB8A' : '#86BC7A', false); }
    ctx.fillStyle = '#B9DD8C'; ctx.fillRect(-W, top + wh * .78, W * 3, wh * .22);
    for (let i = -2; i < 12; i++) { const x = ((i * 520 * u - sp) % (W * 3) + W * 3) % (W * 3) - W; line(ctx, `M${x},${top + wh} L${x},${top + wh * .15}`, 8, '#6B5B4B'); line(ctx, `M${x - 40 * u},${top + wh * .22} L${x + 40 * u},${top + wh * .22}`, 6, '#6B5B4B'); }
    line(ctx, `M${-W},${top + wh * .2} L${W * 2},${top + wh * .26}`, 3, '#55555588');
    ctx.restore();
    for (let i = -4; i < 12; i++) rect(ctx, i * 560 * u - 30 * u, top - 20 * u, 60 * u, wh + 40 * u, 8, '#C7D3CB');
    rect(ctx, -W, top - 40 * u, W * 3, 40 * u, 0, '#C7D3CB'); rect(ctx, -W, top + wh, W * 3, 40 * u, 0, '#C7D3CB');
    line(ctx, `M${-W},${top - 260 * u} L${W * 2},${top - 260 * u}`, 10, '#9AA5A0');
    for (let i = -4; i < 14; i++) { const x = i * 240 * u + 120 * u, sw = Math.sin(t * 2 + i) * 4; withT(ctx, x, top - 260 * u, sw, u, () => { line(ctx, 'M0,0 L0,110', 6, '#9AA5A0'); ell(ctx, 0, 140, 34, 34, null as any, true, 0, 8); }); }
    if (!BGX.bare) { rect(ctx, -W, fl_ - 330 * u, W * 3, 200 * u, 30, '#D9704F'); rect(ctx, -W, fl_ - 150 * u, W * 3, 80 * u, 20, '#B85A3E'); }
    band(ctx, F, fl_, '#9AA0A8', true);
  },
  'control-room': (ctx, F, t, col) => {
    // ruang kontrol / radar: gelap, layar radar & peta, meja konsol berlampu
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#24304F');
    for (let i = -6; i < 16; i++) line(ctx, `M${i * 220 * u},${-F.H} L${i * 220 * u},${fl_}`, 3, '#2E3B5E');
    // dinding layar
    withT(ctx, W * .5, fl_ - 1050 * u, 0, u, () => {
      rect(ctx, -440, -220, 880, 430, 18, '#0E1A2E'); circ(ctx, -220, 0, 160, '#123A2E'); for (const r of [55, 110, 160]) circ(ctx, -220, 0, r, null, '#3FCF8E', 3);
      const a = t * 2; ctx.save(); ctx.beginPath(); ctx.moveTo(-220, 0); ctx.arc(-220, 0, 156, a - .8, a); ctx.closePath(); ctx.fillStyle = 'rgba(63,207,142,.35)'; ctx.fill(); ctx.restore(); line(ctx, `M-220,0 L${-220 + Math.cos(a) * 156},${Math.sin(a) * 156}`, 4, '#7CF5B8');
      ctx.save(); ctx.globalAlpha *= .5 + .5 * Math.sin(t * 4); circ(ctx, -160, -60, 9, '#FFE066', false); ctx.restore();
      rect(ctx, 0, -170, 380, 330, 10, '#16355A'); sh(ctx, 'M40,-120 Q120,-150 180,-90 Q150,-40 90,-50 Q40,-70 40,-120Z M220,10 Q300,-20 340,40 Q300,110 230,80Z', '#3E6E8E', false);
      line(ctx, 'M60,90 Q160,-20 300,-100', 4, C.yellow); circ(ctx, 300, -100, 10, C.red, false);
    });
    withT(ctx, W * .5, fl_ - 1350 * u, 0, u, () => { for (let i = 0; i < 6; i++) { ctx.save(); ctx.globalAlpha *= .6 + .4 * Math.sin(t * 3 + i); circ(ctx, -250 + i * 100, 0, 10, i % 2 ? C.red : '#7CF5B8', false); ctx.restore(); } });
    // meja konsol
    if (!BGX.bare) { rect(ctx, -W, fl_ - 380 * u, W * 3, 70 * u, 0, '#3B4A6E'); rect(ctx, -W, fl_ - 310 * u, W * 3, 310 * u, 0, '#2B385A');
      for (let i = -4; i < 14; i++) { const x = i * 200 * u; rect(ctx, x + 20 * u, fl_ - 520 * u, 150 * u, 120 * u, 10, '#0E1A2E'); line(ctx, `M${x + 40 * u},${fl_ - 450 * u} L${x + 80 * u},${fl_ - 480 * u} L${x + 120 * u},${fl_ - 440 * u} L${x + 150 * u},${fl_ - 470 * u}`, 4, '#7CF5B8');
        for (let k = 0; k < 4; k++) { ctx.save(); ctx.globalAlpha *= .5 + .5 * Math.sin(t * 2.5 + i + k); circ(ctx, x + 40 * u + k * 34 * u, fl_ - 345 * u, 7 * u, [C.red, C.yellow, '#7CF5B8', C.blue][k], false); ctx.restore(); } } }
    band(ctx, F, fl_, '#1B2440', true);
  },
  livingroom: (ctx, F, t, col) => {
    // 4 variasi ruang tamu (warna dinding, sofa, perabot) supaya adegan berurutan tidak kembar
    const u = F.u, W = F.W, fl_ = F.floor; const v = ((BGX.variant % 4) + 4) % 4;
    const wall = col ?? [C.mint, '#FFD9BF', '#CFE6F7', '#DCD3F2'][v], sofa = [C.pink2, C.blue, '#7CC6A4', C.yellow2][v];
    fillAll(ctx, F, wall);
    if (v === 0) sh(ctx, `M${-W},${fl_ - 600 * u} L${W * .55},${-F.H} L${W * 2},${-F.H} L${W * 2},${fl_ - 900 * u}Z`, C.cream, false);
    else { band(ctx, F, fl_ - 420 * u, shade(wall, -.06)); line(ctx, `M${-W},${fl_ - 420 * u} L${W * 2},${fl_ - 420 * u}`, 5, C.white); }
    if (v === 0) windowArch(ctx, W * .66, fl_ - 1150 * u, 280 * u, 420 * u, C.sky);
    if (v === 1) { [[.18, 200, 150, C.sky], [.4, 140, 180, C.yellow], [.72, 220, 160, C.coral]].forEach(([x, w, h, c]) => { rect(ctx, W * (x as number), fl_ - 1080 * u, (w as number) * u, (h as number) * u, 6, C.white); rect(ctx, W * (x as number) + 14 * u, fl_ - 1066 * u, (w as number) * u - 28 * u, (h as number) * u - 28 * u, 4, c as string, false); circ(ctx, W * (x as number) + (w as number) * u * .6, fl_ - 1030 * u, 18 * u, C.white, false); });
      withT(ctx, W * .9, fl_, 0, u, () => { line(ctx, 'M0,0 L0,-760', 8); sh(ctx, 'M-80,-760 L80,-760 L50,-900 L-50,-900Z', C.cream); ctx.save(); ctx.globalAlpha *= .2; sh(ctx, 'M-80,-760 L80,-760 L200,-300 L-200,-300Z', C.yellow, false); ctx.restore(); rect(ctx, -60, -12, 120, 12, 6, C.dark); }); }
    if (v === 2) { withT(ctx, W * .02, fl_, 0, u, () => { rect(ctx, 0, -1100, 300, 1100, 8, C.wood); for (let k = 0; k < 4; k++) { const y = -1060 + k * 260; line(ctx, `M10,${y + 220} L290,${y + 220}`, 8, C.brown2); for (let b = 0; b < 6; b++) rect(ctx, 22 + b * 44, y + 220 - (130 + (b * 37 % 50)), 36, 130 + (b * 37 % 50), 4, [C.coral, C.blue, C.yellow2, C.mint2, C.purple, C.peach][(b + k) % 6]); } });
      withT(ctx, W * .72, fl_ - 1000 * u, 0, u, () => { circ(ctx, 0, 0, 90, C.white); line(ctx, `M0,0 L0,-60 M0,0 L${Math.cos(t) * 40},${Math.sin(t) * 40}`, 7); }); }
    if (v === 3) { windowArch(ctx, W * .62, fl_ - 1150 * u, 280 * u, 420 * u, C.sky); for (const sx of [W * .62 - 70 * u, W * .62 + 280 * u + 10 * u]) sh(ctx, `M${sx},${fl_ - 1180 * u} L${sx + 60 * u},${fl_ - 1180 * u} Q${sx + 40 * u},${fl_ - 900 * u} ${sx + 70 * u},${fl_ - 660 * u} L${sx},${fl_ - 660 * u}Z`, C.coral);
      withT(ctx, W * .14, fl_, 0, u, () => { rect(ctx, -170, -260, 340, 260, 10, C.wood); line(ctx, 'M-170,-130 L170,-130', 5, C.brown2); rect(ctx, -150, -640, 300, 190, 10, C.dark); rect(ctx, -134, -624, 268, 158, 6, '#3B4C7A', false); rect(ctx, -20, -450, 40, 190, 4, C.dark); }); }
    // sofa
    if (!BGX.bare) withT(ctx, W * .5, fl_, 0, u, () => { rect(ctx, -420, -330, 840, 210, 70, sofa); rect(ctx, -460, -200, 920, 200, 60, sofa); fl(ctx, rr(-440, -60, 880, 50, 25), shade(sofa, -.12)); rect(ctx, -500, -240, 130, 240, 60, sofa); rect(ctx, 370, -240, 130, 240, 60, sofa);
      if (v) { rect(ctx, -330, -300, 140, 120, 40, v === 1 ? C.yellow : v === 2 ? C.coral : C.purple); rect(ctx, 200, -300, 140, 120, 40, C.white); } });
    band(ctx, F, fl_, [C.cream2, '#E9C9A8', '#D9CFB8', '#E3D6C8'][v], true);
    if (v) withT(ctx, W * .5, fl_ + 160 * F.u, 0, F.u, () => { ell(ctx, 0, 0, 520, 90, [C.coral, C.blue2, C.mint2, C.purple][v], true); ell(ctx, 0, 0, 420, 60, shade([C.coral, C.blue2, C.mint2, C.purple][v], .25), false); });
    if (v !== 2) plantPot(ctx, W * (v === 3 ? .9 : .08), fl_, u * 1.2);
  },
  bedroom: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? pick([C.lav, '#F7D6C9', '#CFE3F2']));
    windowArch(ctx, W * .12, fl_ - 1150 * u, 280 * u, 400 * u, C.night2, true);
    rect(ctx, W * .58, fl_ - 1080 * u, 220 * u, 160 * u, 10, C.cream); circ(ctx, W * .58 + 110 * u, fl_ - 1000 * u, 40 * u, C.mint);
    if (!BGX.bare) withT(ctx, W * .5, fl_, 0, u, () => { rect(ctx, -460, -420, 60, 420, 20, C.wood); rect(ctx, -440, -220, 880, 140, 30, C.white); rect(ctx, -440, -260, 300, 90, 40, C.white); rect(ctx, -140, -250, 580, 170, 40, pick([C.blue, C.coral, C.mint2])); fl(ctx, rr(-140, -110, 580, 30, 14), shade(pick([C.blue, C.coral, C.mint2]), -.15)); rect(ctx, -440, -80, 880, 80, 10, C.wood); });
    band(ctx, F, fl_, C.lav3, true); lamp(ctx, W * .85, fl_ - 700 * u, u * .7, t);
  },
  office: (ctx, F, t, col) => {
    // 4 variasi kantor: jendela berjajar / papan tulis + grafik / jendela kota panjang / jam + bingkai + lampu gantung
    const u = F.u, W = F.W, fl_ = F.floor; const v = ((BGX.variant % 4) + 4) % 4;
    fillAll(ctx, F, col ?? [C.lav, '#DDEFE6', '#E3ECF8', '#FCE9CF'][v]);
    if (v === 0) for (let i = 0; i < 3; i++) { rect(ctx, W * (.1 + i * .28), fl_ - 1200 * u, 230 * u, 380 * u, 14, C.sky); line(ctx, `M${W * (.1 + i * .28) + 115 * u},${fl_ - 1200 * u} L${W * (.1 + i * .28) + 115 * u},${fl_ - 820 * u}`, 5); cloud(ctx, W * (.1 + i * .28) + 80 * u, fl_ - 1080 * u, .35 * u); }
    if (v === 1) { rect(ctx, W * .18, fl_ - 1230 * u, W * .64, 420 * u, 12, C.white); rect(ctx, W * .18, fl_ - 820 * u, W * .64, 22 * u, 6, C.grey);
      line(ctx, `M${W * .24},${fl_ - 880 * u} L${W * .36},${fl_ - 960 * u} L${W * .46},${fl_ - 930 * u} L${W * .58},${fl_ - 1080 * u} L${W * .7},${fl_ - 1140 * u}`, 9, C.coral);
      for (let k = 0; k < 4; k++) rect(ctx, W * (.25 + k * .12), fl_ - 870 * u - (60 + k * 40) * u, 50 * u, (60 + k * 40) * u, 4, [C.blue, C.mint, C.yellow, C.purple][k], false); }
    if (v === 2) { rect(ctx, W * .04, fl_ - 1250 * u, W * .92, 460 * u, 10, '#BFE3F5'); for (let i = 0; i < 9; i++) { const bw = (70 + rnd(i) * 60) * u, bh = (120 + rnd(i + 4) * 220) * u; rect(ctx, W * .05 + i * W * .1, fl_ - 790 * u - bh, bw, bh, 4, ['#9DB8E0', '#B9C7EE', '#A9D4E4'][i % 3], false); }
      for (let i = 1; i < 4; i++) line(ctx, `M${W * (.04 + i * .23)},${fl_ - 1250 * u} L${W * (.04 + i * .23)},${fl_ - 790 * u}`, 8, C.white); line(ctx, `M${W * .04},${fl_ - 790 * u} L${W * .96},${fl_ - 790 * u}`, 10, C.white); }
    if (v === 3) { withT(ctx, W * .5, fl_ - 1150 * u, 0, u, () => { circ(ctx, 0, 0, 80, C.white); line(ctx, `M0,0 L0,-50 M0,0 L${Math.cos(t * .5) * 36},${Math.sin(t * .5) * 36}`, 6); });
      [[.16, C.coral], [.74, C.mint]].forEach(([x, c]) => { rect(ctx, W * (x as number), fl_ - 1180 * u, 170 * u, 220 * u, 8, C.wood); rect(ctx, W * (x as number) + 18 * u, fl_ - 1162 * u, 134 * u, 184 * u, 4, c as string, false); });
      for (const x of [.3, .7]) { line(ctx, `M${W * x},${-F.H} L${W * x},${fl_ - 1330 * u}`, 4); sh(ctx, `M${W * x - 70 * u},${fl_ - 1250 * u} L${W * x + 70 * u},${fl_ - 1250 * u} L${W * x + 40 * u},${fl_ - 1330 * u} L${W * x - 40 * u},${fl_ - 1330 * u}Z`, C.yellow); } }
    if (v !== 1) { rect(ctx, W * .05, fl_ - 700 * u, 240 * u, 40 * u, 8, C.wood); for (let i = 0; i < 5; i++) rect(ctx, W * .05 + 10 * u + i * 44 * u, fl_ - 800 * u, 34 * u, 100 * u, 4, [C.coral, C.blue, C.yellow, C.mint, C.purple][i]); }
    band(ctx, F, fl_, [C.lav3, '#C9DCCF', '#C9D3E6', '#E6D3B8'][v], true); plantPot(ctx, W * (v === 2 ? .1 : .9), fl_, u);
  },
  bank: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.cream);
    for (let i = 0; i < 4; i++) { const x = W * (.1 + i * .27); rect(ctx, x - 40 * u, fl_ - 1250 * u, 80 * u, 900 * u, 10, C.white); fl(ctx, rr(x + 10 * u, fl_ - 1250 * u, 30 * u, 900 * u, 10), C.steel2); rect(ctx, x - 60 * u, fl_ - 1280 * u, 120 * u, 40 * u, 8, C.white); }
    sh(ctx, `M${-W},${fl_ - 1300 * u} L${W * 2},${fl_ - 1300 * u} L${W * 2},${fl_ - 1380 * u} L${-W},${fl_ - 1380 * u}Z`, C.white);
    withT(ctx, W * .5, fl_ - 1400 * u, 0, u * .9, () => { sh(ctx, 'M-260,0 L0,-120 L260,0Z', C.white); circ(ctx, 0, -50, 34, C.gold); });
    rect(ctx, -W, fl_ - 330 * u, W * 3, 330 * u, 0, C.wood); fl(ctx, rr(-W, fl_ - 330 * u, W * 3, 30 * u, 0), shade(C.wood, -.15)); band(ctx, F, fl_, C.cream2, true);
  },
  market: (ctx, F, t, col) => {
    const v = VV(); const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? [C.sky, '#FCE3C4', '#D8ECF8', '#E6DDF5'][v]); cloud(ctx, W * .2, F.H * .1, u * .8);
    const AW = [[C.mint, C.coral], [C.yellow, C.blue], [C.coral, C.purple], ['#2F9E73', C.orange]][v];
    if (v % 2) for (let i = 0; i < 7; i++) { const x = W * (.06 + i * .15); line(ctx, `M${x},${fl_ - 1150 * u} L${x + W * .15},${fl_ - 1150 * u}`, 3); sh(ctx, `M${x + W * .075 - 22 * u},${fl_ - 1150 * u} l${44 * u},0 l${-8 * u},${-36 * u} l${-28 * u},0Z`, [C.red, C.yellow, C.mint][i % 3]); } // bendera hias
    for (let k = 0; k < 2; k++) { const x0 = W * (k ? .55 : .02), w = W * .43; rect(ctx, x0, fl_ - 700 * u, w, 500 * u, 10, C.cream);
      for (let i = 0; i < 6; i++) sh(ctx, `M${x0 + i * w / 6},${fl_ - 760 * u} L${x0 + (i + 1) * w / 6},${fl_ - 760 * u} L${x0 + (i + 1) * w / 6},${fl_ - 660 * u} Q${x0 + (i + .5) * w / 6},${fl_ - 620 * u} ${x0 + i * w / 6},${fl_ - 660 * u}Z`, i % 2 ? C.white : AW[k]);
      if (v >= 2) for (let i = 0; i < 3; i++) { const x = x0 + w * (.2 + i * .3); line(ctx, `M${x},${fl_ - 660 * u} L${x},${fl_ - 600 * u}`, 3); ell(ctx, x, fl_ - 560 * u, 26 * u, 40 * u, i % 2 ? C.yellow : C.green, true); } // pisang/sayur tergantung
      for (let i = 0; i < 5; i++) circ(ctx, x0 + 50 * u + i * 70 * u, fl_ - 380 * u, 28 * u, [C.orange, C.red, C.yellow, C.green, C.purple][(i + k) % 5]);
      rect(ctx, x0 - 10 * u, fl_ - 340 * u, w + 20 * u, 140 * u, 10, C.wood); }
    band(ctx, F, fl_ - 200 * u, C.sand2); band(ctx, F, fl_, C.sand, true);
  },
  hospital: (ctx, F, t, col) => {
    const v = VV(); const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? [C.mint, '#D6E9F8', '#F6EBD8', '#E7E0F5'][v]);
    band(ctx, F, fl_ - 520 * u, ['#D5F0E2', '#EAF4FC', '#FBF4E8', '#F2EDFA'][v]);
    if (v === 1 || v === 3) { const x0 = W * (v === 1 ? .3 : .42); line(ctx, `M${x0},${fl_ - 1250 * u} L${x0 + W * .3},${fl_ - 1250 * u}`, 6); for (let k = 0; k < 6; k++) sh(ctx, `M${x0 + k * W * .05},${fl_ - 1250 * u} Q${x0 + (k + .5) * W * .05},${fl_ - 700 * u} ${x0 + k * W * .05 + 8 * u},${fl_ - 560 * u} L${x0 + (k + 1) * W * .05},${fl_ - 560 * u} Q${x0 + (k + .5) * W * .05 + 10 * u},${fl_ - 900 * u} ${x0 + (k + 1) * W * .05},${fl_ - 1250 * u}Z`, k % 2 ? '#BFDCEB' : '#A9CFE2'); } // tirai bilik
    if (v === 2) { withT(ctx, W * .45, fl_ - 1130 * u, 0, u, () => { rect(ctx, -110, -70, 220, 140, 12, C.night); line(ctx, 'M-90,0 L-40,0 L-25,-40 L-5,45 L15,-20 L30,0 L90,0', 6, C.mint); }); } // monitor detak jantung line(ctx, `M${-W},${fl_ - 520 * u} L${W * 2},${fl_ - 520 * u}`, 5);
    rect(ctx, W * .08, fl_ - 1180 * u, 280 * u, 360 * u, 14, C.sky); line(ctx, `M${W * .08 + 140 * u},${fl_ - 1180 * u} L${W * .08 + 140 * u},${fl_ - 820 * u}`, 5);
    withT(ctx, W * .78, fl_ - 1050 * u, 0, u, () => { rect(ctx, -70, -70, 140, 140, 20, C.white); sh(ctx, 'M-18,-50 L18,-50 L18,-18 L50,-18 L50,18 L18,18 L18,50 L-18,50 L-18,18 L-50,18 L-50,-18 L-18,-18Z', C.red); });
    withT(ctx, W * .78, fl_ - 520 * u, 0, u, () => { line(ctx, 'M0,0 L0,-360 M-60,-360 L60,-360', 6); rect(ctx, -40, -350, 80, 110, 20, C.sky); line(ctx, 'M0,-240 Q20,-100 -60,-40', 4); });
    band(ctx, F, fl_, C.white, true);
  },
  classroom: (ctx, F, t, col) => {
    const v = VV(); const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? [C.cream, '#DCEBF7', '#F7E1D3', '#E3F1DD'][v]);
    rect(ctx, W * .1, fl_ - 1200 * u, W * .8, 480 * u, 16, [C.green3, C.wood, C.green3, C.steel2][v]); rect(ctx, W * .1 + 20 * u, fl_ - 1180 * u, W * .8 - 40 * u, 440 * u, 10, ['#3F7A5C', '#2E3A48', '#3F7A5C', '#F7F6F1'][v], false);
    if (v >= 1) { withT(ctx, W * (v === 2 ? .12 : .88), fl_ - 1320 * u, 0, u, () => { circ(ctx, 0, 0, 56, C.white); line(ctx, 'M0,0 L0,-34 M0,0 L24,10', 5); }); } // jam dinding
    if (v === 2 || v === 3) { for (const x of [.3, .7]) withT(ctx, W * x, fl_ - 1320 * u, 0, u, () => { rect(ctx, -60, -70, 120, 150, 6, C.wood); rect(ctx, -46, -56, 92, 122, 4, x < .5 ? C.sky : C.peach ?? C.yellow, false); }); } // bingkai pahlawan
    hl(ctx, `M${W * .2},${fl_ - 1080 * u} L${W * .5},${fl_ - 1080 * u} M${W * .2},${fl_ - 1000 * u} L${W * .6},${fl_ - 1000 * u} M${W * .2},${fl_ - 920 * u} L${W * .42},${fl_ - 920 * u}`, 8);
    rect(ctx, W * .1, fl_ - 720 * u, W * .8, 26 * u, 6, C.wood); band(ctx, F, fl_, C.wood, true);
  },
  palace: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#F2C9A0');
    for (let i = 0; i < 4; i++) { const x = W * (.08 + i * .28); rect(ctx, x - 45 * u, fl_ - 1300 * u, 90 * u, 1300 * u, 8, C.cream); fl(ctx, rr(x + 10 * u, fl_ - 1300 * u, 35 * u, 1300 * u, 8), C.cream2); rect(ctx, x - 65 * u, fl_ - 1320 * u, 130 * u, 40 * u, 8, C.gold); rect(ctx, x - 65 * u, fl_ - 40 * u, 130 * u, 40 * u, 8, C.gold); }
    sh(ctx, `M${W * .5 - 260 * u},${fl_} L${W * .5 - 260 * u},${fl_ - 900 * u} Q${W * .5},${fl_ - 1180 * u} ${W * .5 + 260 * u},${fl_ - 900 * u} L${W * .5 + 260 * u},${fl_}Z`, C.red);
    fl(ctx, `M${W * .5 - 200 * u},${fl_} L${W * .5 - 200 * u},${fl_ - 880 * u} Q${W * .5},${fl_ - 1100 * u} ${W * .5 + 200 * u},${fl_ - 880 * u} L${W * .5 + 200 * u},${fl_}Z`, shade(C.red, -.1));
    band(ctx, F, fl_, C.purple, true); sh(ctx, `M${W * .5 - 180 * u},${F.H * 3} L${W * .5 - 120 * u},${fl_} L${W * .5 + 120 * u},${fl_} L${W * .5 + 180 * u},${F.H * 3}Z`, C.red);
  },
  temple: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#FFD9B0'); sun(ctx, W * .8, F.H * .12, .5 * u, t);
    withT(ctx, W * .5, fl_ - 120 * u, 0, u, () => {
      const lv = [[520, 120], [430, 120], [340, 110], [250, 100], [160, 90]]; let y = 0;
      lv.forEach(([w, h], i) => { sh(ctx, `M${-w},${y} L${-w + 30},${y - h} L${w - 30},${y - h} L${w},${y}Z`, C.rock); fl(ctx, `M${w * .5},${y - h} L${w - 30},${y - h} L${w},${y} L${w * .55},${y}Z`, C.rock2); for (let k = -2; k <= 2; k++) rect(ctx, k * w / 3 - 18, y - h + 25, 36, 50, 18, C.rock2, true, 4); y -= h; });
      sh(ctx, `M-60,${y} Q0,${y - 220} 60,${y}Z`, C.rock); rect(ctx, -70, -200, 140, 200, 70, C.dark);
    });
    band(ctx, F, fl_, C.green, true); tree(ctx, W * .05, fl_, .9 * u, C.green2, C.brown, t); tree(ctx, W * .97, fl_, .8 * u, C.green2, C.brown, t);
  },
  desert: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#FFE3A8'); sun(ctx, W * .78, F.H * .14, .55 * u, t);
    const pyr = (x: number, s: number) => withT(ctx, x, fl_ - 200 * u, 0, s * u, () => { sh(ctx, 'M-400,0 L0,-480 L400,0Z', C.sand2); fl(ctx, 'M0,-480 L400,0 L120,0Z', shade(C.sand2, -.15)); for (let i = 1; i < 6; i++) line(ctx, `M${-400 + i * 66},${-i * 80} L${400 - i * 66},${-i * 80}`, 3, shade(C.sand2, -.22)); });
    pyr(W * .3, 1); pyr(W * .8, .6);
    sh(ctx, `M${-W},${fl_ - 220 * u} Q${W * .3},${fl_ - 320 * u} ${W * .7},${fl_ - 200 * u} Q${W * 1.2},${fl_ - 120 * u} ${W * 2},${fl_ - 220 * u} L${W * 2},${F.H * 3} L${-W},${F.H * 3}Z`, C.sand);
  },
  village: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.sky); cloud(ctx, W * .25, F.H * .12, u); cloud(ctx, W * .8, F.H * .2, .8 * u);
    sh(ctx, `M${-W},${fl_ - 500 * u} Q${W * .3},${fl_ - 760 * u} ${W * .7},${fl_ - 540 * u} Q${W},${fl_ - 400 * u} ${W * 2},${fl_ - 560 * u} L${W * 2},${F.H * 3} L${-W},${F.H * 3}Z`, C.green2);
    const hut = (x: number, s: number) => withT(ctx, x, fl_ - 220 * u, 0, s * u, () => { rect(ctx, -150, -200, 300, 200, 6, C.wood); for (let i = 0; i < 6; i++) line(ctx, `M${-150 + i * 50},-200 L${-150 + i * 50},0`, 3, C.brown2); sh(ctx, 'M-210,-180 Q0,-400 210,-180 Q0,-230 -210,-180Z', C.brown2); fl(ctx, 'M0,-330 Q150,-280 210,-180 Q120,-210 40,-210Z', shade(C.brown2, -.15)); rect(ctx, -40, -120, 80, 120, 6, C.brown2); for (const x of [-120, 100]) rect(ctx, x - 10, 0, 20, 40, 4, C.brown2); });
    hut(W * .25, 1); hut(W * .78, .75);
    band(ctx, F, fl_ - 180 * u, C.green); tree(ctx, W * .05, fl_ - 160 * u, .9 * u, C.green3, C.brown, t); tree(ctx, W * .95, fl_ - 180 * u, .7 * u, C.green3, C.brown, t); band(ctx, F, fl_, C.sand2, true);
  },
  battlefield: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#F7B98E'); sun(ctx, W * .2, F.H * .16, .55 * u, t);
    for (let i = 0; i < 6; i++) { ctx.save(); ctx.globalAlpha *= (.5); cloud(ctx, W * (i / 5), fl_ - 300 * u - (i % 2) * 80 * u, 1.3 * u, '#E8D6C8'); ctx.restore(); }
    sh(ctx, `M${-W},${fl_ - 300 * u} Q${W * .5},${fl_ - 420 * u} ${W * 2},${fl_ - 300 * u} L${W * 2},${F.H * 3} L${-W},${F.H * 3}Z`, C.sand2);
    for (let i = 0; i < 4; i++) withT(ctx, W * (.1 + i * .27), fl_ - 300 * u, (i - 1.5) * 5, u, () => { line(ctx, 'M0,0 L0,-300', 8, C.brown2); sh(ctx, 'M0,-300 L140,-270 Q120,-240 140,-210 L0,-220Z', i % 2 ? C.red : C.blue); });
    band(ctx, F, fl_, C.sand, true);
  },
  forest: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.sky);
    for (let i = 0; i < 6; i++) pine(ctx, W * (i / 5), fl_ - 260 * u, (1 + rnd(i) * .5) * u, '#A8DDB9');
    band(ctx, F, fl_ - 260 * u, C.green); for (let i = 0; i < 5; i++) tree(ctx, W * (-.05 + i * .27), fl_ - 120 * u, (1.1 + rnd(i + 3) * .4) * u, i % 2 ? C.green2 : C.green3, C.brown2, t);
    band(ctx, F, fl_, C.green2, true);
  },
  enchanted: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#B9A6EC'); stars(ctx, F, 30, t, 9, .5);
    for (let i = 0; i < 5; i++) tree(ctx, W * (-.05 + i * .27), fl_ - 120 * u, (1.2 + rnd(i) * .3) * u, i % 2 ? '#8E7CD8' : '#A28EE6', '#6E5AA8', t);
    band(ctx, F, fl_, '#8C7AD0', true);
    for (let i = 0; i < 14; i++) { const x = W * rnd(i + 40) + Math.sin(t + i) * 20 * u, y = F.H * (.3 + .5 * rnd(i + 60)) + Math.cos(t * .8 + i) * 25 * u; ctx.save(); ctx.globalAlpha *= (.3); circ(ctx, x, y, 22 * u, C.yellow, false); ctx.restore(); circ(ctx, x, y, 7 * u, '#FFF6C2', false); }
    for (let i = 0; i < 5; i++) withT(ctx, W * (.1 + i * .2), fl_ + 20 * u, 0, u, () => { rect(ctx, -10, -60, 20, 60, 8, C.cream); sh(ctx, 'M-50,-50 Q0,-110 50,-50Z', i % 2 ? C.coral : C.pink); circ(ctx, -16, -70, 7, C.white, false); });
  },
  'forest-night': (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.dark); stars(ctx, F, 30, t, 5, .4); moon(ctx, W * .78, F.H * .13, .55 * u, true, C.dark);
    for (let i = 0; i < 6; i++) pine(ctx, W * (i / 5), fl_ - 260 * u, (1.1 + rnd(i) * .5) * u, C.night3);
    band(ctx, F, fl_ - 260 * u, '#2F3360');
    for (let i = 0; i < 4; i++) withT(ctx, W * (.02 + i * .32), fl_ - 60 * u, 0, (1.1 + rnd(i) * .3) * u, () => { sh(ctx, 'M-30,0 Q-40,-200 -20,-380 Q-60,-420 -110,-400 M-20,-380 Q10,-460 60,-470 M-20,-300 Q30,-320 80,-300 M-30,0 L30,0 Q20,-200 30,-380 Q30,-200 30,0', '#262848'); sh(ctx, 'M-30,0 Q-40,-200 -20,-380 L30,-380 Q20,-200 30,0Z', '#262848'); });
    band(ctx, F, fl_, '#252846', true);
    ctx.save(); ctx.globalAlpha *= (.25); for (let i = 0; i < 4; i++) cloud(ctx, ((t * 20 * u + i * W * .4) % (W * 1.4)) - W * .2, fl_ - 80 * u, 2 * u, C.fog); ctx.restore();
  },
  mountain: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.sky); cloud(ctx, W * .2, F.H * .1, u); sun(ctx, W * .82, F.H * .1, .45 * u, t);
    const mt = (x: number, h: number, w: number, c: string) => { sh(ctx, `M${x - w},${fl_ - 300 * u} L${x},${fl_ - 300 * u - h} L${x + w},${fl_ - 300 * u}Z`, c); fl(ctx, `M${x},${fl_ - 300 * u - h} L${x + w},${fl_ - 300 * u} L${x + w * .25},${fl_ - 300 * u}Z`, shade(c, -.14)); sh(ctx, `M${x - w * .22},${fl_ - 300 * u - h * .78} L${x},${fl_ - 300 * u - h} L${x + w * .22},${fl_ - 300 * u - h * .78} L${x + w * .1},${fl_ - 300 * u - h * .72} L${x},${fl_ - 300 * u - h * .8} L${x - w * .1},${fl_ - 300 * u - h * .72}Z`, C.white); };
    mt(W * .25, 760 * u, 520 * u, C.rock); mt(W * .75, 560 * u, 420 * u, '#A9A3D6');
    sh(ctx, `M${-W},${fl_ - 300 * u} Q${W * .5},${fl_ - 420 * u} ${W * 2},${fl_ - 300 * u} L${W * 2},${F.H * 3} L${-W},${F.H * 3}Z`, C.green2);
    for (let i = 0; i < 4; i++) pine(ctx, W * (.05 + i * .3), fl_ - 120 * u, .8 * u, C.green3); band(ctx, F, fl_, C.green, true);
  },
  volcano: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#F7B98E');
    for (let i = 0; i < 4; i++) { const k = ((t * .25 + i / 4) % 1); ctx.save(); ctx.globalAlpha *= (.6 * (1 - k)); cloud(ctx, W * .5 + Math.sin(i * 2) * 120 * u, fl_ - 1100 * u - k * 600 * u, (1 + k * 1.5) * u, '#8C8FA8'); } ctx.restore();
    withT(ctx, W * .5, fl_ - 250 * u, 0, u, () => { sh(ctx, 'M-620,0 L-140,-760 L140,-760 L620,0Z', '#8C7C9E'); fl(ctx, 'M60,-760 L140,-760 L620,0 L200,0Z', '#76668A'); sh(ctx, 'M-140,-760 Q-60,-700 -80,-560 Q-30,-620 -10,-500 Q20,-620 60,-560 Q70,-700 140,-760Z', C.orange); fl(ctx, 'M-60,-740 Q-20,-680 -30,-600 Q0,-660 20,-620 Q30,-690 60,-740Z', C.yellow); });
    band(ctx, F, fl_ - 250 * u, '#7E6E90'); band(ctx, F, fl_, '#6C5C7E', true);
  },
  river: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.sky); cloud(ctx, W * .75, F.H * .1, u);
    sh(ctx, `M${-W},${fl_ - 520 * u} Q${W * .3},${fl_ - 700 * u} ${W * .6},${fl_ - 560 * u} Q${W},${fl_ - 420 * u} ${W * 2},${fl_ - 560 * u} L${W * 2},${F.H * 3} L${-W},${F.H * 3}Z`, C.green2);
    // air terjun
    withT(ctx, W * .55, fl_ - 760 * u, 0, u, () => { sh(ctx, 'M-260,0 L-200,-260 L200,-260 L260,0Z', C.rock); rect(ctx, -110, -250, 220, 560, 10, C.sea); for (let i = 0; i < 5; i++) { const y = ((t * 300 + i * 120) % 560) - 250; hl(ctx, `M${-80 + i * 40},${y} L${-80 + i * 40},${y + 60}`, 6); } });
    sh(ctx, `M${W * .55 - 300 * u},${fl_ - 200 * u} Q${W * .55},${fl_ - 260 * u} ${W * .55 + 300 * u},${fl_ - 200 * u} L${W * 1.2},${F.H * 3} L${-W * .2},${F.H * 3}Z`, C.sea);
    for (let i = 0; i < 4; i++) hl(ctx, `M${W * (.3 + i * .12) + Math.sin(t * 2 + i) * 20 * u},${fl_ + i * 50 * u} q${30 * u},${-12 * u} ${60 * u},0`, 6);
    for (let i = 0; i < 3; i++) sh(ctx, blobPath(W * (.1 + i * .4), fl_ - 120 * u + i * 40 * u, 60 * u, i + 7, 8, .6, .3), C.rock);
    band(ctx, F, fl_ + 260 * u, C.green, true);
  },
  beach: (ctx, F, t, col) => {
    const v = VV(); const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? [C.yellow, C.sky, '#F9C9A8', '#CBE7F4'][v]); circ(ctx, W * .78, F.H * .12, 110 * u, v === 2 ? '#FFE3A0' : C.cream);
    if (v === 1 || v === 3) { cloud(ctx, W * .22, F.H * .1, u); cloud(ctx, W * .6, F.H * .17, .7 * u); }
    const sy = fl_ - (F.v ? 640 : 380) * u; waveFill(ctx, F, sy, 12 * u, 360 * u, t * 1.2, C.sea2); band(ctx, F, sy + 60 * u, C.sea);
    if (v === 3) withT(ctx, W * .3, sy - 10 * u, 0, u, () => { sh(ctx, 'M-60,0 L60,0 L40,30 L-40,30Z', C.coral); line(ctx, 'M0,0 L0,-90', 4); sh(ctx, 'M2,-88 L50,-20 L2,-20Z', C.white); }); // perahu layar
    const edge = sy + 200 * u + Math.sin(t * .9) * 25 * u; band(ctx, F, edge, C.sand);
    const p = new Path2D(); p.moveTo(-F.W, edge); for (let x = -F.W; x <= F.W * 2; x += 30) p.lineTo(x, edge + 14 * u * Math.sin(x / (200 * u) + t * 1.5)); sh(ctx, p, null, C.white, 12 * u);
    for (let i = 0; i < 6; i++) circ(ctx, W * rnd(i + 70), edge + 120 * u + rnd(i + 80) * 400 * u, 6 * u, C.sand2, false);
    if (v === 1 || v === 2) palm(ctx, W * (v === 1 ? .9 : .08), fl_ + 40 * u, u * 1.4, t);
    if (v === 0 || v === 3) withT(ctx, W * .86, fl_, 0, u, () => { line(ctx, 'M0,0 L-30,-430', 7); sh(ctx, 'M-240,-380 Q-30,-560 180,-420Z', v ? C.yellow : C.coral); for (const x of [-170, -30, 110]) sh(ctx, `M${x},-402 Q${x + 35},-470 ${x + 70},-410Z`, C.white); }); // payung pantai
  },
  ocean: (ctx, F, t, col) => { const u = F.u; fillAll(ctx, F, col ?? C.lav); cloud(ctx, F.W * .2, F.H * .14, u); cloud(ctx, F.W * .8, F.H * .22, .9 * u); const y = F.floor - (F.v ? 420 : 260) * u; waveFill(ctx, F, y, 16 * u, 380 * u, t * 1.4, C.sea2); waveFill(ctx, F, y + 40 * u, 18 * u, 340 * u, -t * 1.2, C.sea); waveFill(ctx, F, y + 160 * u, 0, 1, 0, C.deep, false); },
  underwater: (ctx, F, t, col) => {
    const u = F.u; fillAll(ctx, F, col ?? C.deep2);
    for (let i = 0; i < 5; i++) { ctx.save(); ctx.globalAlpha *= (.08); sh(ctx, `M${F.W * (.1 + i * .2)},${-50} L${F.W * (.05 + i * .2)},${F.H} L${F.W * (.2 + i * .2)},${F.H} L${F.W * (.18 + i * .2)},-50Z`, C.white, false); ctx.restore(); }
    for (let i = 0; i < 16; i++) { const y = ((F.H - (t * 60 * u + rnd(i) * F.H)) % F.H + F.H) % F.H; ctx.save(); ctx.globalAlpha *= (.5); circ(ctx, rnd(i + 9) * F.W, y, (4 + rnd(i + 3) * 10) * u, null, C.sky, 3); ctx.restore(); }
    waveFill(ctx, F, F.floor - 60 * u, 30 * u, 900 * u, 0, '#4B6E86'); waveFill(ctx, F, F.floor + 80 * u, 25 * u, 700 * u, 1, '#5A7F93');
    for (const [x, h] of [[.12, 170], [.9, 210], [.7, 120]]) { const sw = Math.sin(t * 1.5 + x * 9) * 8; sh(ctx, `M${F.W * x},${F.floor} Q${F.W * x - 25 * u + sw},${F.floor - h * .55 * u} ${F.W * x + 10 * u + sw},${F.floor - h * u} Q${F.W * x + 30 * u},${F.floor - h * .5 * u} ${F.W * x + 20 * u},${F.floor}Z`, C.mint); }
  },
  'sky-day': (ctx, F, t, col) => { const u = F.u; fillAll(ctx, F, col ?? C.sky); sun(ctx, F.W * .8, F.H * .12, .5 * u, t); cloud(ctx, F.W * .2, F.H * .25, 1.2 * u); cloud(ctx, F.W * .75, F.H * .55, u); cloud(ctx, F.W * .3, F.H * .82, 1.4 * u); },
  'sky-night': (ctx, F, t, col) => { const u = F.u; fillAll(ctx, F, col ?? C.night); stars(ctx, F, 70, t, 40); moon(ctx, F.W * (F.v ? .8 : .86), F.H * (F.v ? .1 : .17), .6 * u, true, col ?? C.night); cloud(ctx, F.W * .2, F.H * .8, 1.3 * u, C.night2); cloud(ctx, F.W * .85, F.H * .88, 1.6 * u, C.night2); },
  space: (ctx, F, t, col) => { fillAll(ctx, F, col ?? '#3A3F78'); stars(ctx, F, 80, t, 77); const R = F.W * 1.4; circ(ctx, F.W / 2, F.H + R - F.H * .12, R, C.sea); ctx.save(); ctx.beginPath(); ctx.arc(F.W / 2, F.H + R - F.H * .12, R, 0, Math.PI * 2); ctx.clip(); for (let i = 0; i < 4; i++) sh(ctx, blobPath(F.W * (.1 + i * .3), F.H * .95, 120 * F.u, i + 2, 8, .5, .4), C.green); ctx.restore(); },
  graveyard: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#3E3A6E'); stars(ctx, F, 25, t, 12, .4); moon(ctx, W * .75, F.H * .14, .7 * u, true, col ?? '#3E3A6E');
    withT(ctx, W * .2, fl_ - 360 * u, 0, u, () => { sh(ctx, 'M-30,0 Q-40,-200 -10,-380 Q-80,-420 -140,-390 M-10,-380 Q30,-470 90,-480 M-10,-300 Q50,-330 120,-300', null, '#2B2850', 18); sh(ctx, 'M-30,0 Q-40,-200 -10,-380 L20,-380 Q10,-200 30,0Z', '#2B2850'); });
    band(ctx, F, fl_ - 360 * u, '#4E4A82');
    for (let i = 0; i < 6; i++) grave(ctx, W * (.08 + i * .17), fl_ - 300 * u + (i % 2) * 50 * u, (.8 + rnd(i) * .3) * u, i);
    for (let i = 0; i < 9; i++) line(ctx, `M${W * i / 8},${fl_ - 120 * u} L${W * i / 8},${fl_ - 300 * u} M${W * i / 8 - 10 * u},${fl_ - 290 * u} L${W * i / 8},${fl_ - 310 * u} L${W * i / 8 + 10 * u},${fl_ - 290 * u}`, 6, '#2B2850');
    line(ctx, `M${-W},${fl_ - 260 * u} L${W * 2},${fl_ - 260 * u} M${-W},${fl_ - 170 * u} L${W * 2},${fl_ - 170 * u}`, 6, '#2B2850');
    band(ctx, F, fl_ - 120 * u, '#3A3768'); band(ctx, F, fl_, '#34315E', true);
    ctx.save(); ctx.globalAlpha *= (.3); for (let i = 0; i < 4; i++) cloud(ctx, ((t * 25 * u + i * W * .45) % (W * 1.5)) - W * .25, fl_ - 40 * u, 2.2 * u, C.fog); ctx.restore();
  },
  'haunted-house': (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#3E3A6E'); stars(ctx, F, 25, t, 15, .35); moon(ctx, W * .2, F.H * .1, .6 * u, true, col ?? '#3E3A6E');
    withT(ctx, W * .55, fl_ - 200 * u, 0, u, () => {
      rect(ctx, -330, -620, 660, 620, 6, '#5B557F'); fl(ctx, rr(180, -620, 150, 620, 6), '#4C4670');
      sh(ctx, 'M-380,-600 L0,-900 L380,-600Z', '#3A3560'); rect(ctx, 150, -1000, 100, 260, 6, '#5B557F'); sh(ctx, 'M130,-1000 L200,-1100 L270,-1000Z', '#3A3560');
      const glow = .6 + .4 * Math.sin(t * 5) * Math.sin(t * 1.3);
      for (const [x, y] of [[-220, -480], [80, -480], [-220, -260]]) { rect(ctx, x, y, 140, 160, 8, glow > .5 ? C.yellow : '#8B7A3E'); line(ctx, `M${x + 70},${y} L${x + 70},${y + 160} M${x},${y + 80} L${x + 140},${y + 80}`, 5); }
      line(ctx, 'M-180,-430 L-120,-340 L-170,-300', 4); rect(ctx, 60, -240, 150, 240, 70, '#2A2546'); circ(ctx, -40, -760, 46, C.yellow); line(ctx, 'M-40,-806 L-40,-714 M-86,-760 L6,-760', 5);
    });
    band(ctx, F, fl_ - 200 * u, '#3A3768'); band(ctx, F, fl_, '#34315E', true);
    for (let i = 0; i < 3; i++) { const x = ((t * 80 * u + i * 400 * u) % (W * 1.3)) - W * .15, y = F.H * .25 + Math.sin(t * 3 + i) * 40 * u; withT(ctx, x, y, 0, u * .5, () => sh(ctx, `M0,0 Q-30,${-30 + Math.sin(t * 20) * 20} -70,-10 Q-50,0 -40,14 Q-20,4 0,14 Q20,4 40,14 Q50,0 70,-10 Q30,${-30 + Math.sin(t * 20) * 20} 0,0Z`, C.O)); }
  },
  'dark-room': (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.dark2);
    windowArch(ctx, W * .62, fl_ - 1150 * u, 280 * u, 400 * u, C.night, true);
    rect(ctx, W * .08, fl_ - 1050 * u, 180 * u, 240 * u, 8, '#3A3560'); circ(ctx, W * .08 + 90 * u, fl_ - 950 * u, 40 * u, '#4C4670');
    band(ctx, F, fl_, '#2A2546', true);
    withT(ctx, W * .2, fl_, 0, u, () => { rect(ctx, -110, -280, 220, 30, 6, C.brown2); rect(ctx, -100, -250, 20, 250, 4, C.brown2); rect(ctx, 80, -250, 20, 250, 4, C.brown2); });
    candle(ctx, W * .2, fl_ - 280 * u, u, t);
    if (RS.mode !== 'whiteboard' && !stickLineBg()) { const g = ctx.createRadialGradient(W * .2, fl_ - 380 * u, 50 * u, W * .2, fl_ - 380 * u, 900 * u); g.addColorStop(0, 'rgba(255,217,122,0.12)'); g.addColorStop(1, 'rgba(10,8,30,0.45)'); ctx.fillStyle = g; ctx.fillRect(-W, -F.H, W * 3, F.H * 3); }
  },
  'city-day': (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.sky); sun(ctx, W * .82, F.H * .12, .45 * u, t); cloud(ctx, W * .25, F.H * .16, u);
    for (let i = 0; i < 7; i++) { const bw = (140 + rnd(i) * 120) * u, bh = (300 + rnd(i + 3) * 480) * u, x = i * W / 6 - 40 * u; rect(ctx, x, fl_ - bh, bw, bh + 10, 6, CITY_PAL[((BGX.variant % 4) + 4) % 4][i % 4]); fl(ctx, rr(x + bw * .7, fl_ - bh, bw * .3, bh, 6), C.O, .08); for (let k = 0; k < 8; k++) rect(ctx, x + 20 * u + (k % 2) * 60 * u, fl_ - bh + 30 * u + Math.floor(k / 2) * 70 * u, 30 * u, 40 * u, 4, C.white, true, 3); }
    band(ctx, F, fl_, C.grey, true); band(ctx, F, fl_ + 80 * u, '#B9BCD6');
  },
  'city-night': (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.night); stars(ctx, F, 40, t, 3, .5); moon(ctx, W * .8, F.H * .12, .5 * u, false, col ?? C.night);
    for (let i = 0; i < 7; i++) { const bw = (140 + rnd(i) * 120) * u, bh = (300 + rnd(i + 3) * 480) * u, x = i * W / 6 - 40 * u; rect(ctx, x, fl_ - bh, bw, bh + 10, 6, C.night2, false); for (let k = 0; k < 8; k++) if (rnd(i * 9 + k) > .45) rect(ctx, x + 20 * u + (k % 2) * 60 * u, fl_ - bh + 30 * u + Math.floor(k / 2) * 70 * u, 30 * u, 40 * u, 4, C.yellow, false); }
    band(ctx, F, fl_, C.night3);
  },
  gang: (ctx, F, t, col) => gangScene(ctx, F, t, false, col),
  'gang-night': (ctx, F, t, col) => gangScene(ctx, F, t, true, col),
  warung: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.sky); cloud(ctx, W * .2, F.H * .08, .8 * u);
    const wv = ((BGX.variant % 4) + 4) % 4; // variasi warna warung (dinding & tenda)
    rect(ctx, W * .04, fl_ - 1000 * u, W * .92, 1000 * u, 4, ['#3E8A9C', '#B85C38', '#4C7A3D', '#6A4C93'][wv]);
    for (let i = 0; i < 8; i++) sh(ctx, `M${W * .02 + i * W * .12},${fl_ - 1060 * u} L${W * .02 + (i + 1) * W * .12},${fl_ - 1060 * u} L${W * .02 + (i + 1) * W * .12},${fl_ - 960 * u} Q${W * .02 + (i + .5) * W * .12},${fl_ - 920 * u} ${W * .02 + i * W * .12},${fl_ - 960 * u}Z`, i % 2 ? C.white : [C.orange, C.red, '#2F9E73', '#3E7FD9'][wv]);
    rect(ctx, W * .08, fl_ - 900 * u, W * .84, 520 * u, 6, '#F4E6C8');
    for (let r = 0; r < 3; r++) { rect(ctx, W * .1, fl_ - 700 * u + r * 160 * u, W * .8, 16 * u, 4, C.wood); for (let k = 0; k < 6; k++) { const x = W * .14 + k * W * .13; const y = fl_ - 760 * u + r * 160 * u; rect(ctx, x, y, 60 * u, 60 * u, 14, ['#F5D27A', '#E8483B', '#7EC8E3', '#9FD9A8', '#F7A65B', '#C9A3D8'][(k + r) % 6]); } }
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) rect(ctx, W * .12 + i * W * .11, fl_ - 900 * u + j * 34 * u, 70 * u, 30 * u, 4, ['#E8483B', '#F5D27A', '#3E7FD9', '#2F9E73'][(i + j) % 4]);
    rect(ctx, W * .06, fl_ - 380 * u, W * .88, 380 * u, 6, C.wood); fl(ctx, rr(W * .06, fl_ - 380 * u, W * .88, 30 * u, 0), shade(C.wood, -.15));
    for (let i = 0; i < 4; i++) { circ(ctx, W * .18 + i * W * .2, fl_ - 420 * u, 40 * u, C.sky); rect(ctx, W * .18 + i * W * .2 - 34 * u, fl_ - 470 * u, 68 * u, 20 * u, 6, C.red); }
    band(ctx, F, fl_, '#B9B4A6', true);
  },
  'pangkalan-ojek': (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#F7C98A'); sun(ctx, W * .82, F.H * .1, .45 * u, t);
    for (let i = 0; i < 5; i++) { const bw = (150 + rnd(i) * 120) * u, bh = (300 + rnd(i + 3) * 300) * u, x = i * W / 4 - 40 * u; rect(ctx, x, fl_ - 380 * u - bh, bw, bh, 4, ['#D9B98E', '#C9A3D8', '#9FC3E8', '#E8C88E'][i % 4]); for (let k = 0; k < 4; k++) rect(ctx, x + 20 * u + (k % 2) * 60 * u, fl_ - 380 * u - bh + 30 * u + Math.floor(k / 2) * 80 * u, 34 * u, 44 * u, 4, C.window, true, 3); }
    line(ctx, `M${W * .1},${fl_ - 1200 * u} L${W * .1},${fl_ - 380 * u}`, 12, C.dark); line(ctx, `M${-W},${fl_ - 1150 * u} Q${W * .5},${fl_ - 1080 * u} ${W * 2},${fl_ - 1160 * u} M${-W},${fl_ - 1110 * u} Q${W * .5},${fl_ - 1040 * u} ${W * 2},${fl_ - 1120 * u}`, 3);
    // pos ojek
    withT(ctx, W * .3, fl_ - 380 * u, 0, u, () => { for (const x of [-170, 170]) rect(ctx, x - 10, -260, 20, 260, 4, C.brown2); sh(ctx, 'M-220,-260 L0,-340 L220,-260Z', C.orange); rect(ctx, -150, -90, 300, 26, 6, C.wood); });
    band(ctx, F, fl_ - 380 * u, '#C9C4B6'); band(ctx, F, fl_ - 300 * u, '#5E6272', true);
    for (let i = 0; i < 6; i++) rect(ctx, i * W / 4 - 40 * u, fl_ - 150 * u, 120 * u, 14 * u, 4, C.white, false);
    withT(ctx, W * .62, fl_ - 420 * u, 0, u * .6, () => drawMotor(ctx, C.red, t)); withT(ctx, W * .88, fl_ - 420 * u, 0, u * .6, () => drawMotor(ctx, C.blue, t));
  },
  kos: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#CDE3D2'); band(ctx, F, fl_, '#D9C7A6', true);
    rect(ctx, W * .55, fl_ - 1120 * u, 260 * u, 260 * u, 6, C.sky); line(ctx, `M${W * .55 + 130 * u},${fl_ - 1120 * u} L${W * .55 + 130 * u},${fl_ - 860 * u}`, 5); sh(ctx, `M${W * .53},${fl_ - 1140 * u} L${W * .55 + 60 * u},${fl_ - 1140 * u} Q${W * .55 + 30 * u},${fl_ - 980 * u} ${W * .55 + 50 * u},${fl_ - 840 * u} L${W * .53},${fl_ - 840 * u}Z`, C.coral);
    rect(ctx, W * .1, fl_ - 1080 * u, 180 * u, 240 * u, 4, C.cream); circ(ctx, W * .1 + 90 * u, fl_ - 990 * u, 40 * u, C.purple);
    for (const [x, c] of [[.32, C.blue], [.42, C.yellow]] as const) { line(ctx, `M${W * x},${fl_ - 900 * u} L${W * x},${fl_ - 870 * u}`, 5); sh(ctx, `M${W * x - 50 * u},${fl_ - 860 * u} L${W * x + 50 * u},${fl_ - 860 * u} L${W * x + 60 * u},${fl_ - 700 * u} L${W * x - 60 * u},${fl_ - 700 * u}Z`, c); }
    if (!BGX.bare) {
    rect(ctx, W * .05, fl_ - 140 * u, W * .6, 140 * u, 24, C.white); rect(ctx, W * .07, fl_ - 200 * u, 200 * u, 80 * u, 30, C.white); fl(ctx, rr(W * .05, fl_ - 40 * u, W * .6, 40 * u, 10), C.steel2);
    rect(ctx, W * .25, fl_ - 140 * u, W * .38, 130 * u, 20, '#E8483B'); for (let i = 0; i < 5; i++) line(ctx, `M${W * .27 + i * 70 * u},${fl_ - 140 * u} L${W * .27 + i * 70 * u},${fl_ - 14 * u}`, 3, '#C8323A');
    }
  },
  sawah: (ctx, F, t, col) => {
    const v = VV(); const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? [C.sky, '#FBD3A6', '#CDEBF7', '#BFE3F5'][v]); cloud(ctx, W * .25, F.H * .1, u); sun(ctx, W * (v === 1 ? .2 : .8), F.H * (v === 1 ? .18 : .1), .45 * u, t);
    sh(ctx, `M${-W * .2},${fl_ - 620 * u} L${W * .25},${fl_ - 1080 * u} L${W * .7},${fl_ - 620 * u}Z`, v === 1 ? '#9C7FA8' : '#7E8FB8'); sh(ctx, `M${W * .35},${fl_ - 620 * u} L${W * .78},${fl_ - 980 * u} L${W * 1.25},${fl_ - 620 * u}Z`, '#95A3C8');
    const rows = [[fl_ - 620 * u, '#9FD08A'], [fl_ - 470 * u, '#86C273'], [fl_ - 320 * u, '#6FB35E'], [fl_ - 170 * u, '#5EA350']] as const;
    rows.forEach(([y, c], i) => { sh(ctx, `M${-W},${y} Q${W * .5},${y - 40 * u} ${W * 2},${y} L${W * 2},${F.H * 3} L${-W},${F.H * 3}Z`, c); for (let k = 0; k < 16; k++) { const x = (k / 15) * W + (i % 2) * 30 * u; line(ctx, `M${x},${y + 30 * u} l${-8 * u},${-26 * u} M${x},${y + 30 * u} l${8 * u},${-26 * u} M${x},${y + 30 * u} l0,${-30 * u}`, 3, shade(c, -.3)); } });
    if (v !== 2) withT(ctx, W * (v === 3 ? .2 : .75), fl_ - 520 * u, 0, u * .7, () => { for (const x of [-120, 120]) rect(ctx, x - 10, -60, 20, 200, 4, C.brown2); rect(ctx, -150, -80, 300, 140, 6, C.wood); sh(ctx, 'M-200,-70 L0,-220 L200,-70Z', '#B8A27E'); });
    if (v === 2) withT(ctx, W * .72, fl_ - 470 * u, 0, u * .8, () => { line(ctx, 'M0,0 L0,-260 M-90,-190 L90,-190', 8, C.brown2); circ(ctx, 0, -290, 40, C.sand); sh(ctx, 'M-80,-300 L80,-300 L0,-370Z', '#C4A15A'); rect(ctx, -40, -230, 80, 120, 8, C.coral); }); // orang-orangan sawah
    if (v === 3) { palm(ctx, W * .82, fl_ - 600 * u, u * .9, t); palm(ctx, W * .93, fl_ - 620 * u, u * .75, t); }
    band(ctx, F, fl_, '#A8885E', true);
  },
  masjid: (ctx, F, t, col) => {
    const v = VV(); const DOME = ['#2F9E73', '#D9A93A', '#3E7FD9', '#4FA9A0'][v];
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? ['#BFE3F5', '#FBDDB8', '#D6EEF9', '#E9E1F6'][v]); cloud(ctx, W * .2, F.H * .1, .8 * u);
    withT(ctx, W * .5, fl_ - 200 * u, 0, u, () => {
      rect(ctx, -360, -440, 720, 440, 6, v === 1 ? '#FFF6E6' : C.white); fl(ctx, rr(220, -440, 140, 440, 0), C.steel2);
      sh(ctx, 'M-220,-440 Q-230,-700 0,-760 Q230,-700 220,-440Z', DOME); fl(ctx, 'M60,-750 Q230,-690 220,-440 L150,-440 Q170,-640 60,-750Z', shade(DOME, -.18)); line(ctx, 'M0,-760 L0,-850', 8, C.gold); sh(ctx, 'M0,-870 Q22,-850 0,-830 Q14,-850 0,-870Z', C.gold);
      for (const x of [-260, -130, 0, 130, 260]) sh(ctx, `M${x - 46},0 L${x - 46},-200 Q${x},-270 ${x + 46},-200 L${x + 46},0Z`, '#6E9FC8');
      for (const x of (v === 2 ? [470] : [-470, 470])) { rect(ctx, x - 34, -900, 68, 900, 6, C.white); sh(ctx, `M${x - 44},-900 Q${x},-990 ${x + 44},-900Z`, DOME); rect(ctx, x - 50, -640, 100, 26, 6, DOME); }
      if (v === 3) for (const x of [-290, 290]) sh(ctx, `M${x - 70},-440 Q${x - 70},-560 ${x},-580 Q${x + 70},-560 ${x + 70},-440Z`, DOME); // kubah kecil
    });
    band(ctx, F, fl_ - 200 * u, '#C9C4B6'); band(ctx, F, fl_, '#9FD08A', true);
    tree(ctx, W * .04, fl_, .7 * u, C.green2, C.brown, t); tree(ctx, W * .97, fl_, .7 * u, C.green2, C.brown, t);
  },
  sekolah: (ctx, F, t, col) => {
    const v = VV(); const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.sky); cloud(ctx, W * .7, F.H * .1, .8 * u);
    rect(ctx, -20 * u, fl_ - 900 * u, W + 40 * u, 560 * u, 4, ['#F4E6C8', '#DDEFD8', '#F6DCCF', '#DCE6F4'][v]); sh(ctx, `M${-60 * u},${fl_ - 880 * u} L${W * .5},${fl_ - 1060 * u} L${W + 60 * u},${fl_ - 880 * u}Z`, ['#C4573F', '#3E6E8A', '#8A5A3C', '#2F9E73'][v]);
    for (let i = 0; i < 4; i++) { const x = W * (.04 + i * .25); rect(ctx, x, fl_ - 760 * u, 120 * u, 300 * u, 6, ['#3E8A9C', '#8A5A3C', '#3E7FD9', '#C4573F'][v]); rect(ctx, x + 140 * u, fl_ - 740 * u, 100 * u, 120 * u, 6, C.window); }
    rect(ctx, -20 * u, fl_ - 360 * u, W + 40 * u, 26 * u, 4, '#C9C4B6');
    // tiang bendera merah putih
    line(ctx, `M${W * .5},${fl_ - 60 * u} L${W * .5},${fl_ - 1250 * u}`, 10, C.silver); circ(ctx, W * .5, fl_ - 1258 * u, 12 * u, C.gold);
    const w = (x: number) => Math.sin(t * 4 - x / 60) * 10 * u; const fx = W * .5, fy = fl_ - 1240 * u;
    sh(ctx, `M${fx},${fy} Q${fx + 100 * u},${fy - 10 * u + w(0)} ${fx + 220 * u},${fy + w(200)} L${fx + 220 * u},${fy + 70 * u + w(200)} Q${fx + 100 * u},${fy + 60 * u + w(0)} ${fx},${fy + 70 * u}Z`, '#E8483B');
    sh(ctx, `M${fx},${fy + 70 * u} Q${fx + 100 * u},${fy + 60 * u + w(0)} ${fx + 220 * u},${fy + 70 * u + w(200)} L${fx + 220 * u},${fy + 140 * u + w(200)} Q${fx + 100 * u},${fy + 130 * u + w(0)} ${fx},${fy + 140 * u}Z`, C.white);
    band(ctx, F, fl_ - 340 * u, '#9FD08A'); band(ctx, F, fl_, '#C9B48A', true);
  },
  cave: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#5A4636');
    sh(ctx, `M${-W},${-F.H} L${W * 2},${-F.H} L${W * 2},${fl_ + 40 * u} Q${W * .95},${F.H * .1} ${W * .5},${F.H * .12} Q${W * .05},${F.H * .1} ${-W},${fl_ + 40 * u}Z`, '#7A5F48');
    sh(ctx, `M${W * .62},${fl_} Q${W * .6},${fl_ - 560 * u} ${W * .8},${fl_ - 620 * u} Q${W * 1.05},${fl_ - 560 * u} ${W * 1.02},${fl_}Z`, '#F7B05B');
    for (const [x, y] of [[.15, .3], [.3, .22], [.22, .42]] as const) withT(ctx, W * x, F.H * y, -12, u * .5, () => { sh(ctx, 'M-20,40 Q-30,-10 -10,-40 L0,-10 L10,-46 L18,-8 L30,-36 Q36,0 26,40Z', '#C7553B', false); });
    withT(ctx, W * .38, F.H * .35, 0, u * .7, () => { line(ctx, 'M-80,0 Q-40,-40 0,-10 Q40,20 90,-10 M-60,30 L-50,60 M60,10 L66,50', 7, '#E8C88E'); line(ctx, 'M30,-30 L60,-70 M60,-70 L50,-40', 6, '#E8C88E'); });
    band(ctx, F, fl_, '#6B5340', true);
    for (let i = 0; i < 6; i++) sh(ctx, blobPath(W * rnd(i + 30), fl_ + 80 * u + rnd(i + 3) * 200 * u, 30 * u, i + 4, 7, .55, .3), '#8A7058');
  },
  prehistoric: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#F9C98A'); sun(ctx, W * .78, F.H * .12, .5 * u, t);
    withT(ctx, W * .3, fl_ - 380 * u, 0, u * .8, () => { sh(ctx, 'M-420,0 L-100,-500 L100,-500 L420,0Z', '#9C7E6A'); sh(ctx, 'M-100,-500 Q-40,-460 -50,-380 Q0,-420 20,-360 Q40,-440 100,-500Z', C.orange); for (let i = 0; i < 3; i++) { const k = ((t * .3 + i / 3) % 1); const pa = ctx.globalAlpha; ctx.globalAlpha = pa * .6 * (1 - k); circ(ctx, Math.sin(i * 2) * 30, -560 - k * 260, 50 + k * 60, '#B9AFA8', false); ctx.globalAlpha = pa; } });
    sh(ctx, `M${-W},${fl_ - 380 * u} Q${W * .5},${fl_ - 520 * u} ${W * 2},${fl_ - 380 * u} L${W * 2},${F.H * 3} L${-W},${F.H * 3}Z`, '#B7C46A');
    for (let i = 0; i < 5; i++) withT(ctx, W * (-.05 + i * .27), fl_ - 120 * u, 0, (1 + rnd(i) * .3) * u, () => { sh(ctx, 'M-12,0 Q-20,-160 -6,-280 L6,-280 Q20,-160 12,0Z', C.brown2); for (let k = 0; k < 6; k++) withT(ctx, 0, -280, -75 + k * 30, 1, () => sh(ctx, 'M0,0 Q-30,-70 0,-150 Q30,-70 0,0Z', k % 2 ? C.green3 : C.green2)); });
    band(ctx, F, fl_, '#C9A46A', true);
    for (let i = 0; i < 6; i++) sh(ctx, blobPath(W * rnd(i + 50), fl_ + 90 * u + rnd(i + 7) * 220 * u, 26 * u, i + 9, 7, .55, .3), C.rock);
  },
  map: (ctx, F, t, col) => { const u = F.u; fillAll(ctx, F, col ?? C.sea); for (let i = 0; i < 4; i++) { const p = [[.2, .18, 360], [.85, .3, 280], [.3, .75, 260], [.8, .82, 200]][i]; sh(ctx, blobPath(F.W * p[0], F.H * p[1], p[2] * u, i + 1, 10, .8, .3), C.cream); } for (let i = 0; i < 6; i++) hl(ctx, `M${F.W * rnd(i + 3)},${F.H * rnd(i + 8)} q${20 * u},${-10 * u} ${40 * u},0`, 5); },
  // ---------- latar tambahan (Tahap 3): kafe, minimarket, taman, jalan raya, pabrik, lapangan, gym, halte, salon, kebun ----------
  cafe: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; const v = VV(); const wall = col ?? ['#F3E1C7', '#DCE8D8', '#EAD9E6', '#D8E2EE'][v];
    fillAll(ctx, F, wall); rect(ctx, -10, fl_ - 520 * u, W + 20, 520 * u, 0, ['#8A5A3C', '#5E7A55', '#7A5A7A', '#5A6E8A'][v]);
    for (let i = 0; i < 14; i++) line(ctx, `M${-10 + i * 90 * u},${fl_ - 520 * u} L${-10 + i * 90 * u},${fl_}`, 3, shade(['#8A5A3C', '#5E7A55', '#7A5A7A', '#5A6E8A'][v], -.2));
    rect(ctx, W * .08, fl_ - 1150 * u, 380 * u, 260 * u, 10, '#2F3B35'); for (let i = 0; i < 5; i++) line(ctx, `M${W * .08 + 40 * u},${fl_ - 1100 * u + i * 44 * u} L${W * .08 + (200 + (i % 3) * 50) * u},${fl_ - 1100 * u + i * 44 * u}`, 6, i ? C.cream : C.yellow);
    for (let r = 0; r < 2; r++) { rect(ctx, W * .55, fl_ - 1150 * u + r * 150 * u, W * .4, 16 * u, 4, C.wood); for (let k = 0; k < 6; k++) withT(ctx, W * .58 + k * W * .06, fl_ - 1150 * u + r * 150 * u, 0, u * .5, () => { sh(ctx, 'M-40,-100 L40,-100 L32,0 L-32,0Z', [C.white, C.coral, C.mint, C.yellow][(k + r) % 4]); }); }
    for (const x of [.25, .5, .75]) { line(ctx, `M${W * x},0 L${W * x},${fl_ - 1320 * u}`, 4); sh(ctx, `M${W * x - 70 * u},${fl_ - 1250 * u} Q${W * x},${fl_ - 1340 * u} ${W * x + 70 * u},${fl_ - 1250 * u}Z`, C.dark); ctx.save(); ctx.globalAlpha *= .2; circ(ctx, W * x, fl_ - 1200 * u, 140 * u, C.yellow, false); ctx.restore(); circ(ctx, W * x, fl_ - 1244 * u, 18 * u, '#FFF0B0'); }
    rect(ctx, W * .5, fl_ - 520 * u, W * .52, 100 * u, 6, C.wood); withT(ctx, W * .72, fl_ - 520 * u, 0, u * .7, () => { rect(ctx, -110, -200, 220, 200, 16, C.silver); rect(ctx, -80, -170, 160, 60, 8, C.dark); for (const x of [-50, 50]) { rect(ctx, x - 14, -110, 28, 50, 4, C.dark); } steamSmall(ctx, t, 0, -220); });
    band(ctx, F, fl_, '#C99A6B', true); for (let i = 0; i < 12; i++) line(ctx, `M${i * 160 * u},${fl_ + 6} L${i * 160 * u - 40 * u},${F.H * 2}`, 3, '#B5865A');
  },
  shop: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; const v = VV(); fillAll(ctx, F, col ?? ['#EEF1F8', '#FFF6E6', '#EAF6F0', '#F6ECF6'][v]);
    rect(ctx, -10, fl_ - 1500 * u, W + 20, 90 * u, 0, ['#E8483B', '#2F7FD9', '#2F9E73', '#F2A33A'][v]);
    const goods = ['#F5D27A', '#E8483B', '#7EC8E3', '#9FD9A8', '#F7A65B', '#C9A3D8', '#FFFFFF', '#F59C8E'];
    for (let s = 0; s < 2; s++) { const x0 = W * (.04 + s * .5), w = W * .44; rect(ctx, x0, fl_ - 1250 * u, w, 1250 * u, 6, C.silver);
      for (let r = 0; r < 5; r++) { const y = fl_ - 1180 * u + r * 220 * u; rect(ctx, x0 + 14 * u, y + 150 * u, w - 28 * u, 20 * u, 4, C.steel2); for (let k = 0; k < 7; k++) { const gx = x0 + 24 * u + k * (w - 48 * u) / 7; const h = (90 + ((k * 7 + r * 3 + s) % 4) * 18) * u; rect(ctx, gx, y + 150 * u - h, (w - 60 * u) / 7.6, h, 6, goods[(k + r * 3 + s) % 8], true, 3); } } }
    band(ctx, F, fl_, '#E3E6EF', true); for (let i = 0; i < 14; i++) line(ctx, `M${i * 140 * u},${fl_} L${i * 140 * u},${F.H * 2}`, 2, C.grey);
  },
  park: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; const v = VV(); fillAll(ctx, F, col ?? C.sky); cloud(ctx, W * .25, F.H * .08, .8 * u); cloud(ctx, W * .8, F.H * .14, .6 * u); sun(ctx, W * .85, F.H * .06, .4 * u, t);
    sh(ctx, `M${-W},${fl_ - 380 * u} Q${W * .3},${fl_ - 520 * u} ${W * .7},${fl_ - 400 * u} Q${W},${fl_ - 340 * u} ${W * 2},${fl_ - 420 * u} L${W * 2},${F.H * 2} L${-W},${F.H * 2}Z`, C.green2);
    for (const [x, s] of [[.1, 1], [.42, .8], [.9, 1.1]] as [number, number][]) withT(ctx, W * x, fl_ - 300 * u, 0, s * u, () => { rect(ctx, -22, -260, 44, 280, 10, C.brown2); for (const [cx, cy, r] of [[0, -380, 150], [-100, -300, 110], [100, -290, 115]]) circ(ctx, cx, cy, r, ['#5FB37A', '#4FA374', '#7CC498', '#6FBF8E'][v]); });
    withT(ctx, W * .62, fl_ - 300 * u, 0, u, () => { line(ctx, 'M0,0 L0,-520', 12); circ(ctx, 0, -540, 34, C.cream); }); 
    withT(ctx, W * .25, fl_ - 230 * u, 0, u, () => { rect(ctx, -150, -60, 300, 24, 6, C.wood); rect(ctx, -150, -110, 300, 24, 6, C.wood); rect(ctx, -130, -36, 16, 70, 4, C.dark); rect(ctx, 114, -36, 16, 70, 4, C.dark); });
    for (let i = 0; i < 10; i++) circ(ctx, W * (.05 + i * .1), fl_ - 260 * u + (i % 2) * 20 * u, 14 * u, [C.pink, C.yellow, C.coral, C.lav][(i + v) % 4], true, 3);
    band(ctx, F, fl_ - 200 * u, C.green); sh(ctx, `M${W * .35},${F.H * 2} L${W * .45},${fl_ - 200 * u} L${W * .62},${fl_ - 200 * u} L${W * .9},${F.H * 2}Z`, C.sand, false); band(ctx, F, fl_, C.sand, true);
  },
  road: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; const v = VV(); fillAll(ctx, F, col ?? C.sky); cloud(ctx, W * .7, F.H * .08, .7 * u);
    const pal = CITY_PAL[v]; for (let i = 0; i < 6; i++) { const bw = (220 + rnd(i + 9) * 100) * u, bh = (500 + rnd(i + 2) * 500) * u, x = i * W / 5 - 60 * u; rect(ctx, x, fl_ - 520 * u - bh, bw, bh, 4, pal[i % 4]); for (let k = 0; k < 6; k++) rect(ctx, x + 26 * u + (k % 2) * 90 * u, fl_ - 520 * u - bh + 40 * u + Math.floor(k / 2) * 110 * u, 50 * u, 70 * u, 4, C.window, true, 3); }
    band(ctx, F, fl_ - 520 * u, '#C9C4B8', true); band(ctx, F, fl_ - 470 * u, '#5E6275'); for (let i = -2; i < 10; i++) { const x = ((i * 260 - t * 300) % (W + 520)) - 260; rect(ctx, x * u / u, fl_ - 300 * u, 140 * u, 16 * u, 4, C.white, false); }
    const cx = ((t * 420) % (W + 800)) - 400; withT(ctx, cx, fl_ - 370 * u, 0, u * .7, () => { sh(ctx, 'M-220,40 L-220,-20 Q-215,-50 -170,-55 L-110,-60 L-60,-130 L90,-130 L150,-60 L200,-50 Q225,-40 225,0 L225,40Z', [C.coral, C.blue, C.yellow2, C.mint2][v]); for (const x of [-130, 130]) circ(ctx, x, 45, 40, C.dark); });
    band(ctx, F, fl_ - 110 * u, '#9C9AA8', true); withT(ctx, W * .85, fl_ - 110 * u, 0, u, () => { line(ctx, 'M0,0 L0,-700 L-120,-740', 12, C.dark); rect(ctx, -150, -760, 70, 30, 8, C.cream); });
    withT(ctx, W * .12, fl_ - 110 * u, 0, u, () => { line(ctx, 'M0,0 L0,-460', 14, C.dark); rect(ctx, -40, -620, 80, 190, 14, C.dark); const ph = Math.floor(t / 2.5) % 3; [C.red, C.yellow, C.green].forEach((c, i) => circ(ctx, 0, -590 + i * 56, 22, i === ph ? c : C.night3)); });
    band(ctx, F, fl_, '#C9C4B8', true);
  },
  factory: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? '#C9CEDB');
    for (let i = 0; i < 4; i++) { rect(ctx, W * (.05 + i * .24), fl_ - 1500 * u, W * .18, 420 * u, 6, C.window, true, 4); line(ctx, `M${W * (.14 + i * .24)},${fl_ - 1500 * u} L${W * (.14 + i * .24)},${fl_ - 1080 * u}`, 5); }
    line(ctx, `M${-10},${fl_ - 1000 * u} L${W + 10},${fl_ - 1000 * u}`, 26, '#9AA3B8'); line(ctx, `M${-10},${fl_ - 940 * u} L${W + 10},${fl_ - 940 * u}`, 16, C.orange);
    for (const x of [.15, .85]) withT(ctx, W * x, fl_ - 380 * u, 0, u, () => { rect(ctx, -120, -360, 240, 360, 16, '#7E8BA8'); rect(ctx, -80, -310, 160, 100, 10, C.dark); circ(ctx, -40, -150, 26, Math.sin(t * 5 + x * 9) > 0 ? C.green : C.night3); circ(ctx, 40, -150, 26, C.yellow2); });
    rect(ctx, W * .1, fl_ - 400 * u, W * .8, 50 * u, 20, C.dark); for (let i = 0; i < 8; i++) circ(ctx, W * .12 + i * W * .107, fl_ - 375 * u, 18 * u, C.grey); 
    for (let i = 0; i < 4; i++) { const x = W * .1 + ((t * 120 * u + i * W * .22) % (W * .78)); withT(ctx, x, fl_ - 400 * u, 0, u * .4, () => { sh(ctx, 'M-120,0 L-120,-180 L120,-180 L120,0Z', C.wood); fl(ctx, 'M-20,-180 L20,-180 L20,0 L-20,0Z', C.yellow2); }); }
    rect(ctx, W * .12, fl_ - 350 * u, 30 * u, 350 * u, 4, C.dark); rect(ctx, W * .86, fl_ - 350 * u, 30 * u, 350 * u, 4, C.dark);
    band(ctx, F, fl_, '#9EA4B4', true); for (let i = 0; i < 10; i++) sh(ctx, `M${i * 220 * u},${fl_ + 20 * u} L${i * 220 * u + 110 * u},${fl_ + 20 * u} L${i * 220 * u + 70 * u},${fl_ + 50 * u} L${i * 220 * u - 40 * u},${fl_ + 50 * u}Z`, C.yellow2, false);
  },
  field: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; const v = VV(); fillAll(ctx, F, col ?? C.sky); cloud(ctx, W * .3, F.H * .07, .7 * u);
    rect(ctx, -10, fl_ - 900 * u, W + 20, 420 * u, 0, ['#5E6E8C', '#8C5E5E', '#5E8C6E', '#6E5E8C'][v]); for (let r = 0; r < 6; r++) for (let i = 0; i < 26; i++) circ(ctx, (i + (r % 2) * .5) * W / 24, fl_ - 860 * u + r * 66 * u + Math.sin(t * 6 + i + r) * 3, 16 * u, [C.peach, C.red, C.yellow, C.white, C.blue, C.coral][(i + r * 2) % 6], false);
    rect(ctx, -10, fl_ - 480 * u, W + 20, 40 * u, 0, C.white); band(ctx, F, fl_ - 440 * u, '#5FB07E');
    for (let i = 0; i < 8; i++) rect(ctx, -10 + i * W / 7, fl_ - 440 * u, W / 14, F.H * 2, 0, '#6FBF8E', false);
    line(ctx, `M${-10},${fl_ - 200 * u} L${W + 10},${fl_ - 200 * u}`, 8, C.white); ell(ctx, W * .5, fl_ - 200 * u, 260 * u, 60 * u, null, C.white, 0, 8);
    withT(ctx, W * .9, fl_ - 260 * u, 0, u, () => { line(ctx, 'M-160,0 L-160,-260 L160,-260 L160,0', 18, C.white); for (let i = 0; i < 7; i++) line(ctx, `M${-150 + i * 50},-250 L${-150 + i * 50},0`, 2, C.grey); });
    band(ctx, F, fl_, '#5FB07E');
  },
  gym: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; const v = VV(); fillAll(ctx, F, col ?? ['#3B4258', '#4A3B58', '#2E4A4A', '#4A4038'][v]);
    rect(ctx, -10, fl_ - 1250 * u, W + 20, 60 * u, 0, ['#F2A33A', '#E8483B', '#2FBF9E', '#3E7FD9'][v]);
    ctx.save(); ctx.globalAlpha *= .5; rect(ctx, W * .05, fl_ - 1100 * u, W * .9, 560 * u, 6, '#9FB8D8'); ctx.restore(); for (let i = 1; i < 4; i++) line(ctx, `M${W * (.05 + i * .225)},${fl_ - 1100 * u} L${W * (.05 + i * .225)},${fl_ - 540 * u}`, 5, C.dark);
    rect(ctx, W * .06, fl_ - 470 * u, W * .38, 24 * u, 6, C.dark); for (let i = 0; i < 6; i++) withT(ctx, W * .09 + i * W * .06, fl_ - 490 * u, 0, u * .5, () => { rect(ctx, -60, -20, 120, 40, 10, C.silver); rect(ctx, -90, -50, 40, 100, 12, C.dark); rect(ctx, 50, -50, 40, 100, 12, C.dark); });
    withT(ctx, W * .78, fl_ - 10 * u, 0, u * .9, () => { rect(ctx, -220, -60, 440, 60, 20, C.dark); const k = (t * 200) % 40; for (let i = 0; i < 11; i++) line(ctx, `M${-200 + i * 40 + k},-52 L${-200 + i * 40 + k},-8`, 3, C.night2); line(ctx, 'M180,-60 L230,-420 M230,-420 L120,-430', 16, C.silver); rect(ctx, 80, -470, 120, 70, 10, C.dark); });
    band(ctx, F, fl_, '#4A4F66', true); for (let i = 0; i < 6; i++) rect(ctx, i * W / 5, fl_ + 10 * u, W / 5 - 10 * u, 160 * u, 0, i % 2 ? '#3E4258' : '#454A62', false);
  },
  'bus-stop': (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; const v = VV(); fillAll(ctx, F, col ?? C.sky); cloud(ctx, W * .2, F.H * .1, .7 * u);
    const pal = CITY_PAL[(v + 1) % 4]; for (let i = 0; i < 5; i++) { const bw = (240 + rnd(i + 4) * 80) * u, bh = (420 + rnd(i + 7) * 400) * u, x = i * W / 4 - 80 * u; rect(ctx, x, fl_ - 560 * u - bh, bw, bh, 4, pal[i % 4]); for (let k = 0; k < 4; k++) rect(ctx, x + 30 * u + (k % 2) * 100 * u, fl_ - 560 * u - bh + 40 * u + Math.floor(k / 2) * 120 * u, 56 * u, 70 * u, 4, C.window, true, 3); }
    band(ctx, F, fl_ - 560 * u, '#5E6275', true); for (let i = -1; i < 9; i++) rect(ctx, ((i * 300 - t * 260) % (W + 600)) - 300, fl_ - 420 * u, 160 * u, 14 * u, 4, C.white, false);
    const bx = ((t * 380 + 600) % (W + 1600)) - 800; withT(ctx, bx, fl_ - 430 * u, 0, u * .9, () => { rect(ctx, -280, -180, 560, 310, 30, ['#3E7FD9', '#E8483B', '#2F9E73', '#F2A33A'][v]); for (let i = 0; i < 5; i++) rect(ctx, -250 + i * 98, -150, 80, 90, 8, C.window, true, 4); for (const x of [-170, 170]) circ(ctx, x, 140, 56, C.dark); });
    band(ctx, F, fl_ - 330 * u, '#C9C4B8', true);
    withT(ctx, W * .5, fl_ - 330 * u, 0, u, () => { rect(ctx, -420, -720, 840, 50, 10, ['#2F7FD9', '#E8483B', '#2F9E73', '#F2A33A'][v]); for (const x of [-380, 380]) rect(ctx, x - 12, -680, 24, 680, 6, C.silver); ctx.save(); ctx.globalAlpha *= .35; rect(ctx, -380, -660, 760, 440, 6, C.sky2); ctx.restore(); rect(ctx, -300, -200, 600, 34, 8, C.wood); rect(ctx, -280, -166, 20, 166, 4, C.dark); rect(ctx, 260, -166, 20, 166, 4, C.dark); });
    band(ctx, F, fl_, '#C9C4B8', true);
  },
  salon: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; const v = VV(); fillAll(ctx, F, col ?? ['#F7DDE6', '#E6E0F7', '#DDF0EA', '#F7EBDD'][v]);
    for (let i = 0; i < 2; i++) { const x = W * (.12 + i * .5); rect(ctx, x, fl_ - 1200 * u, W * .3, 520 * u, 30, C.white); rect(ctx, x + 24 * u, fl_ - 1176 * u, W * .3 - 48 * u, 472 * u, 20, '#CFE3F2'); hl(ctx, `M${x + 60 * u},${fl_ - 1120 * u} L${x + 120 * u},${fl_ - 1060 * u}`, 14); for (let k = 0; k < 6; k++) circ(ctx, x + (k + .5) * W * .05, fl_ - 1220 * u, 16 * u, '#FFF0B0', true, 3); rect(ctx, x, fl_ - 660 * u, W * .3, 30 * u, 6, C.wood); for (let k = 0; k < 4; k++) rect(ctx, x + 30 * u + k * 70 * u, fl_ - 740 * u, 40 * u, 80 * u, 10, [C.pink, C.lav, C.mint, C.yellow][(k + i) % 4], true, 3); }
    withT(ctx, W * .88, fl_ - 10 * u, 0, u * .8, () => { line(ctx, 'M0,0 L0,-560', 14, C.silver); sh(ctx, 'M-140,-560 Q-150,-760 0,-760 Q150,-760 140,-560Z', C.pink2); rect(ctx, -60, -10, 120, 20, 6, C.silver); });
    band(ctx, F, fl_, '#F2F2F2', true); for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) rect(ctx, i * 150 * u, fl_ + j * 150 * u, 150 * u, 150 * u, 0, '#2A2D52', false);
  },
  garden: (ctx, F, t, col) => {
    const u = F.u, W = F.W, fl_ = F.floor; fillAll(ctx, F, col ?? C.sky); sun(ctx, W * .15, F.H * .07, .45 * u, t); cloud(ctx, W * .75, F.H * .1, .7 * u);
    sh(ctx, `M${-W},${fl_ - 520 * u} Q${W * .5},${fl_ - 640 * u} ${W * 2},${fl_ - 520 * u} L${W * 2},${F.H * 2} L${-W},${F.H * 2}Z`, C.green3);
    withT(ctx, W * .82, fl_ - 520 * u, 0, u, () => { rect(ctx, -140, -260, 280, 260, 6, C.wood); sh(ctx, 'M-170,-250 L0,-370 L170,-250Z', C.red); rect(ctx, -50, -150, 100, 150, 6, C.brown2); });
    for (let i = 0; i < 14; i++) rect(ctx, i * 80 * u - 20, fl_ - 500 * u, 16 * u, 130 * u, 4, C.wood); line(ctx, `M-10,${fl_ - 470 * u} L${W + 10},${fl_ - 470 * u} M-10,${fl_ - 410 * u} L${W + 10},${fl_ - 410 * u}`, 8, C.wood);
    band(ctx, F, fl_ - 370 * u, '#9B6B45');
    for (let r = 0; r < 3; r++) { const y = fl_ - 320 * u + r * 110 * u; sh(ctx, `M-10,${y + 30 * u} Q${W * .5},${y - 10 * u} ${W + 10},${y + 30 * u} L${W + 10},${y + 60 * u} L-10,${y + 60 * u}Z`, '#7A4F31', false);
      for (let k = 0; k < 9; k++) withT(ctx, (k + .3 + (r % 2) * .5) * W / 9, y + 20 * u, Math.sin(t * 2 + k + r) * 4, u * (.55 + r * .15), () => { for (const a of [-40, 0, 40]) withT(ctx, 0, 0, a, 1, () => sh(ctx, 'M0,0 Q-30,-60 0,-110 Q30,-60 0,0Z', r === 1 ? C.green : C.green2, true, 3)); if (r === 0 && k % 3 === 0) circ(ctx, 0, -60, 16, C.red, true, 3); }); }
    band(ctx, F, fl_, '#8A5A3C', true);
  },
};

// ---------- lapisan depan ----------
export const FG: Record<FgName, (ctx: Ctx, F: Frame, t: number) => void> = {
  none: () => { },
  plant: (ctx, F, t) => { const u = F.u; withT(ctx, -F.W * .01, F.H + 30 * u, Math.sin(t) * 2, 1.05 * u, () => { for (let i = 0; i < 5; i++) withT(ctx, 0, 0, -62 + i * 15, 1, () => { sh(ctx, 'M0,0 Q-70,-200 0,-400 Q70,-200 0,0Z', i % 2 ? C.green : C.green2); line(ctx, 'M0,-20 Q-6,-200 0,-380', 4, shade(C.green2, -.2)); }); }); },
  books: (ctx, F, t) => { const u = F.u; for (let i = 0; i < 4; i++) { const y = F.H - (110 + i * 90) * u; rect(ctx, F.W - 400 * u + (i % 2) * 24 * u, y, 480 * u, 90 * u, 14, [C.coral, C.blue, C.yellow, C.mint][i]); fl(ctx, rr(F.W - 400 * u + (i % 2) * 24 * u, y + 60 * u, 480 * u, 16 * u, 6), C.white, .8); } },
  desk: (ctx, F, t) => { const u = F.u; band(ctx, F, F.floor - 300 * u, C.wood, true); fl(ctx, rr(-F.W, F.floor - 300 * u, F.W * 3, 30 * u, 0), shade(C.wood, -.15)); },
  counter: (ctx, F, t) => { const u = F.u; sh(ctx, `M${-F.W},${F.floor - 200 * u} L${F.W * 2},${F.floor - 360 * u} L${F.W * 2},${F.H * 3} L${-F.W},${F.H * 3}Z`, C.counter); },
  clouds: (ctx, F, t) => { const u = F.u; ctx.save(); ctx.globalAlpha *= .55; ctx.filter = `blur(${6 * u}px)`; cloud(ctx, F.W * .05 + Math.sin(t * .4) * 20 * u, F.H + 60 * u, 1.8 * u); cloud(ctx, F.W * .95 - Math.sin(t * .4) * 20 * u, F.H + 90 * u, 2 * u); ctx.restore(); },
  palm: (ctx, F, t) => { const u = F.u; withT(ctx, -40 * u, F.H - 150 * u, 0, 1.5 * u, () => { sh(ctx, 'M-10,200 Q-30,0 20,-200 L50,-195 Q10,0 30,200Z', C.brown); withT(ctx, 35, -200, Math.sin(t * 1.2) * 3, 1, () => { sh(ctx, 'M0,0 Q-115,-70 -235,20 Q-125,-20 0,10Z', C.green); sh(ctx, 'M0,0 Q115,-80 225,20 Q105,-20 0,10Z', C.green2); sh(ctx, 'M0,0 Q-75,-120 -135,-160 Q-15,-100 10,0Z', C.green2); sh(ctx, 'M0,0 Q85,-120 165,-140 Q55,-80 5,5Z', C.green); }); }); },
  grass: (ctx, F, t) => { const u = F.u; for (let i = 0; i < 14; i++) { const x = F.W * i / 13, h = (80 + rnd(i) * 80) * u; withT(ctx, x, F.H + 10 * u, Math.sin(t * 1.5 + i) * 4, 1, () => sh(ctx, `M${-20 * u},0 Q${-10 * u},${-h * .6} 0,${-h} Q${10 * u},${-h * .6} ${20 * u},0Z`, i % 2 ? C.green2 : C.green3)); } },
  fog: (ctx, F, t) => { const u = F.u; ctx.save(); ctx.globalAlpha *= (.35); for (let i = 0; i < 5; i++) cloud(ctx, ((t * 30 * u + i * F.W * .35) % (F.W * 1.6)) - F.W * .3, F.H - 60 * u - (i % 2) * 120 * u, 2.6 * u, C.fog); ctx.restore(); },
  leaves: (ctx, F, t) => { const u = F.u; for (const [x, y, r] of [[0, 0, 140], [F.W, 0, -140], [0, F.H * .3, 120]] as const) withT(ctx, x, y, r + Math.sin(t) * 3, 1.3 * u, () => { for (let i = 0; i < 4; i++) withT(ctx, 0, 0, -30 + i * 20, 1, () => sh(ctx, 'M0,0 Q-50,-160 0,-320 Q50,-160 0,0Z', i % 2 ? C.green : C.green3)); }); },
  curtain: (ctx, F, t) => { const u = F.u; for (const s of [1, -1]) { const x0 = s > 0 ? 0 : F.W; withT(ctx, x0, 0, 0, u, () => { sh(ctx, `M0,-20 L${s * 260},-20 Q${s * 200},${F.H / u * .4} ${s * 120},${F.H / u * .55} Q${s * 150},${F.H / u * .8} ${s * 200},${F.H / u + 20} L0,${F.H / u + 20}Z`, C.red); for (let k = 1; k < 4; k++) line(ctx, `M${s * k * 55},0 Q${s * k * 40},${F.H / u * .45} ${s * k * 35},${F.H / u}`, 4, shade(C.red, -.25)); }); } },
  cobweb: (ctx, F, t) => { const u = F.u; withT(ctx, 0, 0, 0, u * 1.4, () => { ctx.save(); ctx.globalAlpha *= (.85); for (let i = 0; i < 6; i++) { const a = i / 5 * Math.PI / 2; line(ctx, `M0,0 L${Math.cos(a) * 360},${Math.sin(a) * 360}`, 3, C.grey); } for (let r = 70; r <= 350; r += 70) { let d = ''; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; d += `${i ? 'Q' + Math.cos(a - .15) * r * .85 + ',' + Math.sin(a - .15) * r * .85 + ' ' : 'M'}${Math.cos(a) * r},${Math.sin(a) * r} `; } line(ctx, d, 3, C.grey); } ctx.restore(); }); },
  bars: (ctx, F, t) => { const u = F.u; for (let i = 0; i < 6; i++) rect(ctx, F.W * (i + .5) / 6 - 16 * u, -20, 32 * u, F.H + 40, 10, C.rock2); },
};
