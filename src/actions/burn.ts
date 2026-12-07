// Aksi "burn": korek api dinyalakan → api menyambar kayu → kobaran besar → padam, tinggal arang, abu, dan asap.
import { C, sh, fl, line, circ, ell, hl, withT, tube, clamp, lerp, easeIO, easeOut, easeBack, seg, rnd } from '../core';
import { ActionDef, burst, smoke, sparkleAt, IMPACT, wbFill } from './kit';

const GROUND = 1240, FX = 540;
const LOGS: [number, number, number][] = [[-120, -40, -18], [110, -40, 18], [0, -80, 0], [-60, -120, -30], [70, -120, 28]];

function bg(ctx: CanvasRenderingContext2D, glow: number) {
  ctx.fillStyle = C.night2; ctx.fillRect(-3000, -3000, 7000, 7000);
  ctx.globalAlpha = .6; circ(ctx, 180, 300, 8, C.yellow, false); circ(ctx, 880, 220, 6, C.yellow, false); circ(ctx, 760, 480, 5, C.white, false); circ(ctx, 300, 620, 5, C.white, false); ctx.globalAlpha = 1;
  if (glow > 0) { const g = ctx.createRadialGradient(FX, GROUND - 180, 40, FX, GROUND - 180, 620); g.addColorStop(0, 'rgba(255,200,110,.75)'); g.addColorStop(.5, 'rgba(247,166,91,.3)'); g.addColorStop(1, 'rgba(247,166,91,0)'); ctx.save(); ctx.globalAlpha = glow; ctx.fillStyle = g; ctx.fillRect(FX - 700, GROUND - 900, 1400, 900); ctx.restore(); }
  sh(ctx, `M-3000,${GROUND} L4000,${GROUND} L4000,4000 L-3000,4000 Z`, wbFill(C.green3));
  fl(ctx, `M-3000,${GROUND} L4000,${GROUND} L4000,${GROUND + 30} L-3000,${GROUND + 30} Z`, C.green2);
  for (const [x, r] of [[FX - 210, 50], [FX - 150, 44], [FX + 150, 46], [FX + 214, 52], [FX - 270, 40], [FX + 276, 42]]) ell(ctx, x, GROUND + 6, r, r * .6, C.rock, true, 0, 5);
}
function logs(ctx: CanvasRenderingContext2D, char: number) {
  // char 0 = kayu segar, 1 = arang hitam
  const col = char < .5 ? C.brown : C.dark, col2 = char < .5 ? C.brown2 : C.dark2;
  for (const [x, y, r] of LOGS) withT(ctx, FX + x, GROUND + y, r, 1 - .25 * char, () => {
    sh(ctx, 'M-150,-30 L150,-30 L150,30 L-150,30 Z', col); fl(ctx, 'M-150,10 L150,10 L150,30 L-150,30 Z', col2);
    ell(ctx, 150, 0, 18, 30, char < .5 ? C.wood : C.night3, true, 0, 5); if (char < .5) circ(ctx, 150, 0, 9, null, C.brown2, 3);
    if (char > .5) { ctx.save(); ctx.globalAlpha = .9 * Math.min(1, (char - .5) * 3); line(ctx, 'M-100,-10 L-60,4 M-20,-14 L20,2 M60,-8 L100,6', 4, C.orange); ctx.restore(); }
  });
}
function flame(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, i = 0) {
  if (s <= .02) return; const w = Math.sin(t * 9 + i) * 10, w2 = Math.sin(t * 13 + i * 2) * 8;
  withT(ctx, x, y, 0, s, () => {
    sh(ctx, `M-90,0 Q-110,-90 -50,-160 Q-40,-110 -10,-120 Q${-20 + w},-230 ${30 + w},-300 Q30,-200 70,-170 Q${80 + w2},-210 70,-240 Q130,-150 100,-50 Q90,0 0,10 Q-80,10 -90,0 Z`, C.orange);
    fl(ctx, `M-50,0 Q-60,-70 -20,-110 Q-10,-80 10,-90 Q${0 + w2},-170 ${30 + w2},-200 Q40,-130 70,-110 Q90,-60 60,-10 Q40,6 0,6 Q-40,6 -50,0 Z`, C.yellow);
    fl(ctx, `M-20,0 Q-26,-40 0,-60 Q${10 + w},-90 20,-110 Q40,-60 34,-20 Q26,4 0,4 Q-16,4 -20,0 Z`, C.white, .8);
  });
}
function match(ctx: CanvasRenderingContext2D, x: number, y: number, lit: number, t: number) {
  // (x,y) = kepala korek
  withT(ctx, x, y, 30, 1, () => {
    sh(ctx, 'M0,-7 L170,-7 L170,7 L0,7 Z', C.wood, true, 4); ell(ctx, 0, 0, 14, 12, C.red, true, 0, 4);
    sh(ctx, 'M120,-40 Q170,-60 200,-30 Q214,10 196,40 Q160,58 120,40 Q104,0 120,-40 Z', C.skin);
    line(ctx, 'M148,-40 L146,40 M176,-40 L176,40', 4);
    tube(ctx, 'M200,0 L520,90', C.skin, 86); tube(ctx, 'M420,60 L1700,430', C.coral, 130);
  });
  if (lit > 0) flame(ctx, x - 4, y + 4, .22 * lit, t, 3);
}

export const burn: ActionDef = {
  id: 'burn',
  desc: 'api membakar sesuatu (kayu, kertas, sampah, hutan): korek dinyalakan, api menyambar lalu berkobar besar, akhirnya padam menyisakan arang, abu, dan asap.',
  trigger: /(membakar|terbakar|dibakar|kebakaran|menyalakan (api|korek)|korek api|api (menyala|membesar|berkobar|menjalar)|kobaran|hangus)/i,
  event: /(membakar|terbakar|dibakar|menyambar|berkobar|menjalar|membesar|melahap|menyala\b)/i,
  after: /(abu|arang|hangus|padam|asap|sisa|tersisa|gosong)/i,
  join: /(abu|arang|hangus|padam|asap|gosong)/i,
  calls: [
    [/\b(korek api|korek|api|obor)\b/i, 'tool', ['before', 'during', 'all', 'through']],
    [/\b(kayu bakar|kayu|kertas|sampah|ranting|daun)\b/i, 'target', ['before', 'during', 'all', 'through']],
    [/\b(api|kobaran|nyala)\b/i, 'inner', ['during', 'all', 'through']],
    [/\b(arang|abu|asap|sisa)\b/i, 'after', ['after', 'all', 'through']],
  ],
  sfx: [[.6, 'whoosh-soft'], [3.9, 'swipe'], [4.0, 'tick'], [4.72, 'whoosh'], [4.8, 'riser', .6], [5.2, 'sizzle', .3], [5.6, 'whoosh', .6], [6.8, 'whoosh-soft'], [8.2, 'whoosh-soft', .7], [9.2, 'shimmer', .4]],
  cam: { base: [560, 1000], baseH: [560, 980], focus: [540, 1080], peak: 1.45, z0: 1.05 },
  draw(ctx, T, t) {
    const inK = easeOut(seg(T, .3, 1.4)), strike = seg(T, 3.8, 4.05), lit = easeBack(seg(T, 4.0, 4.3)), toWood = easeIO(seg(T, 4.2, IMPACT)), away = easeIO(seg(T, 5.0, 5.8));
    const grow = easeOut(seg(T, IMPACT, 6.8)), die = easeIO(seg(T, 8.0, 9.6)), fire = grow * (1 - die * .95), char = easeIO(seg(T, 6.2, 9.0)), ash = easeOut(seg(T, 8.8, 10.5));
    bg(ctx, fire);
    // kepala korek: tergores di kotak, lalu dibawa ke kayu
    let mx = 820 + (1 - inK) * 600, my = 960 - (1 - inK) * 300 + Math.sin(t * 2) * 4;
    if (T > 3.8) { mx = 820 - 90 * Math.sin(strike * Math.PI); my = 960 + 10 * strike; }
    if (T > 4.2) { mx = lerp(820, FX + 80, toWood); my = lerp(960, GROUND - 110, toWood); }
    mx += away * 700; my -= away * 500;
    logs(ctx, char);
    if (ash > 0) { sh(ctx, `M${FX - 300 * ash},${GROUND + 4} Q${FX - 200},${GROUND - 50 * ash} ${FX},${GROUND - 60 * ash} Q${FX + 200},${GROUND - 50 * ash} ${FX + 300 * ash},${GROUND + 4} Z`, C.grey, true, 5);
      for (let i = 0; i < 9; i++) circ(ctx, FX - 200 + i * 50, GROUND - 10 - (i % 3) * 12 * ash, 7, C.pale2, false); }
    // api di beberapa titik kayu
    const pts: [number, number, number][] = [[0, -140, 1.25], [-120, -90, .95], [120, -90, 1], [-200, -50, .7], [200, -50, .7]];
    if (fire > 0) pts.forEach(([x, y, s], i) => flame(ctx, FX + x, GROUND + y + 20, s * clamp(fire * 1.4 - i * .12), t, i));
    // percikan bara naik
    if (fire > .2) for (let i = 0; i < 10; i++) { const k = (t * .5 + i / 10) % 1; ctx.save(); ctx.globalAlpha = (1 - k) * fire; circ(ctx, FX + Math.sin(i * 4 + k * 5) * 160, GROUND - 200 - k * 600, 6, C.yellow, false); ctx.restore(); }
    // kotak korek
    if (T < 5.8) withT(ctx, 860 + (1 - inK) * 600 + away * 700, 1010 + away * 300, -8, 1, () => { sh(ctx, 'M-110,-40 L110,-40 L110,40 L-110,40 Z', C.yellow); fl(ctx, 'M-110,22 L110,22 L110,40 L-110,40 Z', C.brown2); circ(ctx, 0, -4, 18, C.red, true, 4); });
    if (T < 5.8) match(ctx, mx, my, lit, t);
    if (strike > 0 && strike < 1) for (let i = 0; i < 5; i++) sparkleAt(ctx, mx - 30 + i * 12, my - 20 - i * 6, strike, i, .5);
    smoke(ctx, FX, GROUND - 260, Math.max(fire * .4, die), t, 7, die > .3 ? C.fog : C.grey);
    burst(ctx, FX, GROUND - 150, T, IMPACT, 1.4, -.05, .15, 8);
    return { tool: T < 5.4 ? [mx, my] : undefined, target: [FX + 60, GROUND - 90], inner: fire > .4 ? [FX, GROUND - 260] : undefined, after: T > 8.6 ? [FX, GROUND - 50] : undefined };
  },
};
