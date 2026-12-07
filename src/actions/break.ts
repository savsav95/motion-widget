// Aksi "break": gelas tersenggol tangan → jatuh dari meja → pecah di lantai (gerak lambat) → pecahan & genangan air.
import { C, sh, fl, line, circ, ell, hl, withT, tube, clamp, lerp, easeIO, easeOut, easeBack, seg, rnd } from '../core';
import { ActionDef, burst, sparkleAt, drop, IMPACT, wbFill } from './kit';

const TABLE = 1180, EDGE = 760, FLOOR = 1720, GX = 640;
const GLASS = 'M-62,-190 L62,-190 L50,0 L-50,0 Z';

function bg(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = C.lav; ctx.fillRect(-3000, -3000, 7000, 7000);
  ctx.globalAlpha = .5; circ(ctx, 170, 400, 260, C.white, false); circ(ctx, 950, 700, 180, C.white, false); ctx.globalAlpha = 1;
  sh(ctx, `M-3000,${FLOOR - 20} L4000,${FLOOR - 20} L4000,4000 L-3000,4000 Z`, wbFill(C.cream2));
  fl(ctx, `M-3000,${FLOOR - 20} L4000,${FLOOR - 20} L4000,${FLOOR + 10} L-3000,${FLOOR + 10} Z`, C.sand2);
  sh(ctx, `M${EDGE - 90},${TABLE + 40} L${EDGE - 40},${TABLE + 40} L${EDGE - 50},${FLOOR - 10} L${EDGE - 80},${FLOOR - 10} Z`, C.brown2); // kaki meja
  sh(ctx, `M-3000,${TABLE} L${EDGE},${TABLE} Q${EDGE + 14},${TABLE} ${EDGE + 14},${TABLE + 14} L${EDGE + 14},${TABLE + 40} Q${EDGE + 14},${TABLE + 54} ${EDGE},${TABLE + 54} L-3000,${TABLE + 54} Z`, C.wood);
  fl(ctx, `M-3000,${TABLE + 34} L${EDGE + 12},${TABLE + 34} L${EDGE + 12},${TABLE + 50} L-3000,${TABLE + 50} Z`, C.brown);
}
function glass(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number, water: number, t: number) {
  withT(ctx, x, y, rot, 1, () => {
    ctx.save(); ctx.globalAlpha *= .55; sh(ctx, GLASS, C.sky, false); ctx.restore();
    if (water > .02) { ctx.save(); ctx.clip(new Path2D(GLASS)); ctx.rotate(-rot * Math.PI / 180); const wy = -150 * water + 40 * Math.abs(Math.sin(rot * Math.PI / 180));
      fl(ctx, `M-300,${wy + Math.sin(t * 3) * 4} Q0,${wy - 10} 300,${wy + Math.sin(t * 3 + 2) * 4} L300,400 L-300,400 Z`, C.blue, .75); ctx.restore(); }
    sh(ctx, GLASS, null); hl(ctx, 'M-40,-170 L-32,-20', 10); line(ctx, 'M-62,-190 L62,-190', 8);
  });
}
function hand(ctx: CanvasRenderingContext2D, x: number, y: number) {
  tube(ctx, `M${x + 120},${y - 10} L${x + 900},${y - 60}`, C.skin, 96);
  tube(ctx, `M${x + 330},${y - 26} L${x + 2000},${y - 140}`, C.orange, 140);
  sh(ctx, `M${x},${y - 40} Q${x - 30},${y - 10} ${x},${y + 30} L${x + 140},${y + 40} Q${x + 170},${y} ${x + 140},${y - 46} Z`, C.skin);
  line(ctx, `M${x + 20},${y - 14} L${x + 90},${y - 18} M${x + 20},${y + 10} L${x + 90},${y + 8}`, 4);
}
// pecahan: [arah x, tinggi lompatan, jarak, ukuran, putar]
const SH = Array.from({ length: 13 }, (_, i) => ({ dx: (rnd(i) - .5) * 2, up: 120 + rnd(i + 20) * 260, far: 80 + rnd(i + 40) * 230, s: .6 + rnd(i + 60) * .9, r: (rnd(i + 80) - .5) * 900, tri: i % 3 }));
const SHARD = ['M0,-26 L22,14 L-18,18 Z', 'M-10,-30 L16,-8 L8,26 L-16,10 Z', 'M-24,-6 L20,-16 L8,20 Z'];

export const breakGlass: ActionDef = {
  id: 'break',
  desc: 'gelas/piring/kaca tersenggol lalu jatuh dari meja dan pecah di lantai (gerak lambat), air tumpah, pecahan kaca berserakan dan berbahaya.',
  trigger: /(pecah|terjatuh dan pecah|jatuh (ke lantai|dari meja)|pecahan (kaca|gelas|piring)|tersenggol|menyenggol|beling)/i,
  event: /(\bpecah\b|jatuh|tersenggol|menyenggol|terhempas|terlepas)/i,
  after: /(pecahan|berserakan|serpihan|beling|jangan (injak|sentuh)|hati-hati|tajam|genangan|basah)/i,
  join: /(pecahan|berserakan|serpihan|beling|tajam|jangan injak)/i,
  calls: [
    [/\b(gelas|piring|kaca|mangkuk|botol|vas)\b/i, 'tool', ['before', 'during', 'all', 'through']],
    [/\b(lantai|meja)\b/i, 'target', ['during', 'all', 'through']],
    [/\b(pecahan|serpihan|beling|kaca)\b/i, 'inner', ['during', 'all', 'through']],
    [/\b(pecahan|serpihan|beling|genangan|air|tajam)\b/i, 'after', ['after', 'all', 'through']],
  ],
  sfx: [[.6, 'whoosh-soft'], [3.95, 'tick'], [4.1, 'whoosh'], [4.72, 'hit'], [4.74, 'glass', .9], [4.76, 'splash', .4], [4.8, 'ping', .7], [5.1, 'ping', .5], [5.5, 'ping', .4], [8.4, 'shimmer', .5], [9.4, 'warning', .35]],
  cam: { base: [600, 1280], baseH: [640, 1350], focus: [760, 1580], peak: 1.85, z0: 1.05 },
  draw(ctx, T, t) {
    bg(ctx);
    const handIn = easeOut(seg(T, 2.4, 3.5)), nudge = easeIO(seg(T, 3.6, 3.95)), handOut = easeIO(seg(T, 4.3, 5.2));
    const tip = easeIO(seg(T, 3.95, 4.15)), fall = seg(T, 4.15, IMPACT);
    // gelas: menggeser ke tepi, miring, lalu jatuh
    let gx = GX + 120 * nudge, gy = TABLE, gr = 0;
    if (T >= 3.95) { gx = GX + 120 + 40 * tip; gr = 35 * tip; }
    if (T >= 4.15) { gx = lerp(GX + 160, 880, fall); gy = TABLE + (FLOOR - TABLE) * fall * fall; gr = 35 + 85 * fall; }
    const hx = lerp(1500, GX + 90, handIn) + 120 * nudge + handOut * 700, hy = TABLE - 95;
    // air yang terciprat saat jatuh
    if (T > 4.15 && T < IMPACT) for (let i = 0; i < 6; i++) { const k = seg(T, 4.15 + i * .05, IMPACT); if (k <= 0) continue; drop(ctx, lerp(GX + 170, 860, k) - i * 8, TABLE - 120 + (FLOOR - TABLE - 40) * k * k + i * 18, .6, C.blue); }
    // genangan & cipratan
    const pud = easeOut(seg(T, IMPACT, 7.5));
    if (pud > 0) { ctx.save(); ctx.globalAlpha = .8; ell(ctx, 880, FLOOR - 4, 60 + 200 * pud, 10 + 26 * pud, C.sky2, C.O, 0, 4); ctx.restore(); hl(ctx, `M${880 - 120 * pud},${FLOOR - 10} L${880 - 40 * pud},${FLOOR - 16}`, 5, C.white, .7); }
    const spl = seg(T, IMPACT, 5.6);
    if (spl > 0 && spl < 1) for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 + i * .1), r = 40 + 220 * easeOut(spl); const x = 880 + Math.cos(a) * r, y = FLOOR - 20 + Math.sin(a) * r * .9 + 260 * spl * spl; ctx.save(); ctx.globalAlpha = 1 - spl; drop(ctx, x, y, .7, C.blue); ctx.restore(); }
    // pecahan (gerak lambat 4.72–6, lalu diam berkilau)
    if (T >= IMPACT) {
      const k = easeOut(seg(T, IMPACT, 6.2));
      SH.forEach((p, i) => {
        const x = 880 + p.dx * p.far * k, hop = Math.sin(Math.PI * Math.min(1, k * 1.05)) * p.up, y = FLOOR - 16 - hop;
        withT(ctx, x, y, p.r * k, p.s, () => { ctx.save(); ctx.globalAlpha *= .75; sh(ctx, SHARD[p.tri], C.sky, true, 4); ctx.restore(); hl(ctx, 'M-4,-12 L4,6', 3, C.white, .9); });
        if (T > 7.6 && i % 3 === 0) sparkleAt(ctx, x, y - 20, ((t * .7 + i * .17) % 1), 0, .6);
      });
      // alas gelas yang masih utuh
      withT(ctx, 860, FLOOR - 20, -12 * k, 1, () => { ctx.save(); ctx.globalAlpha *= .6; sh(ctx, 'M-50,0 L50,0 L54,-40 L30,-56 L10,-30 L-14,-62 L-40,-36 Z', C.sky, false); ctx.restore(); line(ctx, 'M-50,0 L50,0 L54,-40 L30,-56 L10,-30 L-14,-62 L-40,-36 Z', 6); });
    }
    if (T < IMPACT) glass(ctx, gx, gy, gr, 1 - .4 * fall, t);
    if (T < 5.4) hand(ctx, hx, hy);
    // tanda bahaya: lingkaran putus-putus mengelilingi pecahan
    const warn = easeBack(seg(T, 8.6, 9.2));
    if (warn > 0) { ctx.save(); ctx.globalAlpha *= Math.min(1, warn); ctx.setLineDash([22, 16]); ctx.lineDashOffset = -t * 40; ell(ctx, 880, FLOOR - 40, 420 * warn, 120 * warn, null, C.red, 0, 9); ctx.setLineDash([]); ctx.restore(); }
    burst(ctx, 880, FLOOR - 40, T, IMPACT, 1.5, -.05, .15, 8);
    const sh0 = SH[2], k0 = easeOut(seg(T, IMPACT, 6.2));
    return { tool: T < IMPACT ? [gx, gy - 100] : undefined, target: [880, FLOOR - 10], inner: T >= IMPACT ? [880 + sh0.dx * sh0.far * k0, FLOOR - 16 - Math.sin(Math.PI * Math.min(1, k0 * 1.05)) * sh0.up] : undefined, after: T > 7 ? [800, FLOOR - 30] : undefined };
  },
};
