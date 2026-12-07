// Aksi "pour": tangan memiringkan botol → air mengalir ke gelas → gelas terisi (atau meluap & tumpah membasahi meja).
import { C, sh, fl, line, circ, ell, hl, withT, tube, clamp, lerp, easeIO, easeOut, seg } from '../core';
import { ActionDef, roomBg, sparkleAt, drop, IMPACT } from './kit';

const TABLE = 1180, GX = 520, GT = TABLE - 300; // gelas: alas di meja, tinggi 300
const GLASS = `M${GX - 100},${GT} L${GX + 100},${GT} L${GX + 80},${TABLE} L${GX - 80},${TABLE} Z`;
const MOUTH0: [number, number] = [GX + 70, GT - 210];

function bottle(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number, level: number, t: number) {
  // (x,y) = mulut botol; botol menjulur ke kanan-atas
  withT(ctx, x, y, rot, 1, () => {
    const B = 'M0,-22 L0,22 L60,22 Q90,22 110,52 L130,60 L420,60 Q450,60 450,30 L450,-30 Q450,-60 420,-60 L130,-60 L110,-52 Q90,-22 60,-22 Z';
    ctx.save(); ctx.globalAlpha *= .5; sh(ctx, B, C.sky, false); ctx.restore();
    if (level > .02) { ctx.save(); ctx.clip(new Path2D(B)); ctx.rotate(-rot * Math.PI / 180); fl(ctx, `M-600,${-60 + 140 * (1 - level) + Math.sin(t * 4) * 4} L600,${-60 + 140 * (1 - level)} L600,800 L-600,800 Z`, C.blue, .7); ctx.restore(); }
    sh(ctx, B, null); sh(ctx, 'M-14,-26 L6,-26 L6,26 L-14,26 Z', C.blue2, true, 4);
    sh(ctx, 'M200,-60 L340,-60 L340,60 L200,60 Z', C.white, true, 4); circ(ctx, 270, 0, 26, C.sky2, true, 4);
    hl(ctx, 'M150,-40 L420,-40', 7);
    // tangan menggenggam badan botol
    sh(ctx, 'M330,-86 Q390,-110 430,-84 Q446,-20 430,40 L330,60 Q300,-10 330,-86 Z', C.skinTan);
    line(ctx, 'M360,-70 L356,40 M394,-74 L392,40', 4);
    tube(ctx, 'M420,-10 L700,-140', C.skinTan, 96); tube(ctx, 'M600,-90 L1700,-640', C.green, 140);
  });
}

export const pour: ActionDef = {
  id: 'pour',
  desc: 'menuang air/minuman dari botol atau teko ke gelas; gelas terisi. Isi "spill":true bila naskah menyebut air meluap/tumpah membasahi meja.',
  trigger: /(menuang|menuangkan|dituang|tuang|mengisi gelas|tumpah|meluap|kebanyakan air)/i,
  event: /(menuang|menuangkan|dituang|mengalir|mengisi|terisi)/i,
  after: /(penuh|tumpah|meluap|membasahi|basah|genangan|tetes|menetes|segar|lega)/i,
  join: /(tumpah|meluap|membasahi|basah|penuh|menetes)/i,
  calls: [
    [/\b(botol|teko|air|minuman|jus|susu)\b/i, 'tool', ['before', 'during', 'all', 'through']],
    [/\b(gelas|cangkir|mug)\b/i, 'target', ['during', 'all', 'through', 'before']],
    [/\b(air|isi|cairan)\b/i, 'inner', ['during', 'all', 'through']],
    [/\b(meja|tumpahan|genangan|air|gelas)\b/i, 'after', ['after', 'all', 'through']],
  ],
  sfx: [[.6, 'whoosh-soft'], [3.9, 'whoosh-soft', .6], [4.72, 'splash', .6], [4.8, 'water', .7], [5.6, 'drop', .5], [6.6, 'drop', .5], [7.3, 'splash', .5], [8.6, 'drop', .6], [9.6, 'drop', .5], [10.5, 'shimmer', .4]],
  tune(spec, text) { if (/(tumpah|meluap|membasahi|kebanyakan|terlalu banyak|berlebihan)/i.test(text)) spec.spill = true; },
  cam: { base: [600, 960], baseH: [600, 900], focus: [560, 1040], peak: 1.45, z0: 1.05 },
  draw(ctx, T, t, spec) {
    roomBg(ctx, C.peach, TABLE, C.wood, C.brown);
    const spill = !!spec.spill;
    const inK = easeOut(seg(T, .3, 1.5)), tilt = easeIO(seg(T, 3.8, 4.5)), untilt = easeIO(seg(T, spill ? 8.0 : 7.3, spill ? 8.6 : 7.9)), away = easeIO(seg(T, 8.6, 9.4));
    const ang = 25 - 65 * tilt + 65 * untilt;
    const mx = MOUTH0[0] + (1 - inK) * 600 + away * 600, my = MOUTH0[1] - (1 - inK) * 300 - away * 300 + Math.sin(t * 2) * 4 * (1 - tilt);
    const pourK = T > 4.5 && T < (spill ? 8.0 : 7.3) ? 1 : 0;
    const fillEnd = spill ? 6.4 : 7.2, lvl = .9 * easeIO(seg(T, IMPACT, fillEnd)) * (spill ? 1.12 : 1);
    const L = Math.min(lvl, .95), wy = TABLE - 300 * L;
    // air di gelas
    ctx.save(); ctx.globalAlpha *= .5; sh(ctx, GLASS, C.sky, false); ctx.restore();
    if (L > .01) { ctx.save(); ctx.clip(new Path2D(GLASS)); const wob = pourK ? 6 : 2; fl(ctx, `M${GX - 140},${wy + Math.sin(t * 7) * wob} Q${GX},${wy - wob * 2} ${GX + 140},${wy + Math.sin(t * 7 + 2) * wob} L${GX + 140},${TABLE} L${GX - 140},${TABLE} Z`, C.blue, .78);
      if (pourK) for (let i = 0; i < 8; i++) { const k = (t * 1.3 + i / 8) % 1; circ(ctx, MOUTH0[0] - 10 + Math.sin(i * 3) * 30, TABLE - 20 - k * (TABLE - wy - 30), 5 + 4 * (i % 2), C.white, false); }
      ctx.restore(); }
    // aliran air dari mulut botol
    if (pourK || (T > 4.3 && T < 4.5)) {
      const reach = T < IMPACT ? easeOut(seg(T, 4.3, IMPACT)) : 1, y1 = lerp(my, wy, reach);
      tube(ctx, `M${mx},${my} Q${mx + 8},${(my + y1) / 2} ${mx - 4},${y1}`, C.O, 34); tube(ctx, `M${mx},${my} Q${mx + 8},${(my + y1) / 2} ${mx - 4},${y1}`, C.blue, 22);
      hl(ctx, `M${mx - 4},${my + 20} L${mx - 6},${y1 - 10}`, 5, C.white, .7);
      if (T > IMPACT) for (let i = 0; i < 4; i++) { const k = (t * 2.2 + i / 4) % 1; drop(ctx, mx - 4 + (i % 2 ? 1 : -1) * (20 + 50 * k), wy - 10 - Math.sin(k * Math.PI) * 60, .45, C.blue); }
    }
    // meluap & tumpah membasahi meja
    const over = spill ? easeOut(seg(T, 6.4, 8.6)) : 0, drip = spill ? seg(T, 8.4, 13) : 0;
    if (over > 0) {
      for (const s of [-1, 1]) { const x0 = GX + s * 100; tube(ctx, `M${x0},${GT + 6} Q${x0 + s * 6},${GT + 140} ${GX + s * 82},${TABLE - 4}`, C.O, 18 * over + 2); tube(ctx, `M${x0},${GT + 6} Q${x0 + s * 6},${GT + 140} ${GX + s * 82},${TABLE - 4}`, C.blue, 10 * over); }
      ctx.save(); ctx.globalAlpha *= .85; ell(ctx, GX + 40, TABLE + 10, 120 + 360 * over, 14 + 22 * over, C.sky2, C.O, 0, 4); ctx.restore();
      hl(ctx, `M${GX - 200 * over},${TABLE + 2} L${GX - 80 * over},${TABLE - 2}`, 5, C.white, .8);
      if (drip > 0) for (let i = 0; i < 3; i++) { const k = ((T - 8.4) * .7 + i / 3) % 1; drop(ctx, GX + 480, TABLE + 50 + k * 500, .6, C.blue); }
      if (drip > 0) tube(ctx, `M${GX + 440},${TABLE + 20} Q${GX + 482},${TABLE + 24} ${GX + 480},${TABLE + 46}`, C.blue, 12);
    }
    sh(ctx, GLASS, null); hl(ctx, `M${GX - 74},${GT + 20} L${GX - 60},${TABLE - 24}`, 10); line(ctx, `M${GX - 100},${GT} L${GX + 100},${GT}`, 8);
    if (T < 9.4) bottle(ctx, mx, my, ang, 1 - .7 * easeIO(seg(T, IMPACT, fillEnd)), t);
    if (!spill && T > 8) { for (let i = 0; i < 3; i++) sparkleAt(ctx, GX - 70 + i * 70, GT + 60 + (i % 2) * 90, ((t * .6 + i * .3) % 1), 0, .6); }
    return { tool: T < 9 ? [mx, my] : undefined, target: [GX + 90, GT + 120], inner: L > .25 ? [GX - 20, wy + 40] : undefined, after: spill ? (over > .3 ? [GX - 220 * over, TABLE + 6] : undefined) : (T > 8 ? [GX, GT + 80] : undefined) };
  },
};
