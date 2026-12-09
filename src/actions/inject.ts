// Aksi "inject": jarum suntik masuk ke lengan → tembus pandang → setetes darah.
import { C, sh, fl, line, circ, hl, withT, tube, clamp, easeIO, easeOut, easeBack, seg } from '../core';
import { ActionDef, armPath, armY, drawForearm, lens, burst, sparkleAt, drop, roomBg, IMPACT } from './kit';

const ANG = 55 * Math.PI / 180, DX = -Math.cos(ANG), DY = Math.sin(ANG);
const PX = 520, SS = .64, MAXD = 120;
const PY = armY(PX);
const veinY = (x: number) => 985 + x / 760 * 20;

function syringe(ctx: CanvasRenderingContext2D, x: number, y: number, level: number) {
  withT(ctx, x, y, -55, SS, () => {
    const stop = 300 + 250 * level, pad = stop + 290;
    sh(ctx, 'M0,0 L18,-5 L262,-5 L262,5 L18,5 Z', C.silver, true, 4); hl(ctx, 'M30,-1.5 L250,-1.5', 3, C.white, .9);
    sh(ctx, 'M262,-14 L300,-18 L300,18 L262,14 Z', C.green2);
    sh(ctx, 'M295,-38 L560,-38 L560,38 L295,38 Z', C.white);
    fl(ctx, `M299,-34 L${stop},-34 L${stop},34 L299,34 Z`, C.sky);
    ctx.globalAlpha = .55; fl(ctx, `M299,10 L${stop},10 L${stop},34 L299,34 Z`, C.sky2); ctx.globalAlpha = 1;
    for (let i = 0; i < 6; i++) line(ctx, `M${330 + i * 38},-38 L${330 + i * 38},-20`, 3);
    sh(ctx, `M${stop},-34 L${stop + 18},-34 L${stop + 18},34 L${stop},34 Z`, C.dark, true, 3);
    sh(ctx, 'M556,-70 L574,-70 L574,70 L556,70 Z', C.white, true, 4);
    sh(ctx, `M${stop + 18},-12 L${pad},-12 L${pad},12 L${stop + 18},12 Z`, C.grey, true, 4);
    sh(ctx, `M${pad},-46 L${pad + 16},-46 L${pad + 16},46 L${pad},46 Z`, C.grey, true, 4);
    hl(ctx, 'M310,-26 L540,-26', 6, C.white, .8);
    tube(ctx, `M640,72 Q${(640 + pad) / 2 + 30},60 ${pad + 22},10`, C.sky2, 38);
    sh(ctx, 'M590,40 Q600,110 660,125 Q730,130 745,80 Q750,40 700,30 Q640,25 590,40 Z', C.sky2);
    tube(ctx, 'M600,52 Q585,95 548,78', C.sky2, 30); tube(ctx, 'M620,64 Q605,118 566,100', C.sky2, 30);
    fl(ctx, 'M700,40 Q745,50 740,90 Q725,118 690,122 Q730,90 700,40 Z', C.blue);
  });
}

export const inject: ActionDef = {
  id: 'inject',
  desc: 'jarum suntik masuk ke lengan (suntik, vaksin, imunisasi, infus, ambil darah). Lengan tembus pandang (kulit, lemak, pembuluh darah), obat mengalir; setelah dicabut keluar setetes darah.',
  trigger: /(suntik|jarum|vaksin|injeksi|imunisasi|infus|ambil darah|diambil darahnya)/i,
  event: /(menembus|menusuk|ditusuk|masuk ke|menyuntikkan|disuntikkan|menancap|mengalir)/i,
  after: /(darah keluar|berdarah|bekas|dicabut|memar\b|perih|nyeri|bengkak|plester)/i,
  join: /(darah keluar|berdarah|bekas suntik|dicabut|memar\b|plester)/i,
  calls: [
    [/\b(jarum suntik|jarum|suntikan)\b/i, 'tool', ['before', 'during', 'all', 'through']],
    [/\b(kulit|lengan|tangan)\b/i, 'target', ['during', 'all', 'through']],
    [/\b(pembuluh darah|pembuluh|vena|nadi|obat|vaksin|cairan)\b/i, 'inner', ['during', 'all', 'through']],
    [/\b(darah|bekas suntikan|bekasnya|bekas)\b/i, 'after', ['after', 'all', 'through']],
  ],
  sfx: [[.7, 'whoosh'], [1.85, 'ping', .6], [4.45, 'tick'], [4.72, 'hit', .7], [4.75, 'pop'], [5.5, 'shimmer', .5], [8.25, 'whoosh'], [8.95, 'drop'], [10.3, 'drop', .7]],
  cam: { base: [690, 990], baseH: [600, 860], focus: [470, 975] },
  draw(ctx, T, t) {
    const armIn = easeOut(seg(T, 0, .9)), synIn = easeOut(seg(T, .6, 1.8));
    const approach = easeIO(seg(T, 3.8, 4.45)), press = seg(T, 4.45, IMPACT), pierce = easeOut(seg(T, IMPACT, 5.05));
    const pull = easeIO(seg(T, 8.0, 8.35)), away = easeIO(seg(T, 8.35, 9.1));
    const depth = MAXD * pierce * (1 - pull);
    const dent = T < IMPACT ? 16 * Math.sin(press * Math.PI / 2) : 16 * (1 - seg(T, IMPACT, 4.85));
    const level = 1 - .6 * easeIO(seg(T, 5.6, 7.6)), xr = clamp(seg(T, 4.85, 5.3) - seg(T, 8.5, 8.9));
    const hover = 1 - approach; let tx: number, ty: number;
    if (T < IMPACT) { tx = PX - DX * 200 * hover + (1 - synIn) * 600; ty = PY - DY * 200 * hover + dent - (1 - synIn) * 900 + Math.sin(t * 2.2) * 6 * hover; }
    else { tx = PX + DX * depth; ty = PY + DY * depth; }
    if (T > 8.35) { tx += away * 600; ty -= away * 700; }
    const blood = easeBack(seg(T, 8.7, 9.3)), trickle = easeIO(seg(T, 9.3, 11.2)), bruise = seg(T, 9.0, 10.5), push = seg(T, 5.6, 7.9);
    const inside = tx < PX + 5 && depth > 0; const bumps = [{ x: PX, d: dent }];
    roomBg(ctx);
    ctx.save(); ctx.translate(-(1 - armIn) * 1600, 0);
    if (inside) syringe(ctx, tx, ty, level);
    drawForearm(ctx, bumps);
    if (bruise > 0) { ctx.globalAlpha = .28 * bruise; circ(ctx, PX - 6, PY + 18, 34, C.coral, false); ctx.globalAlpha = 1; }
    if (blood > 0) { const r = 13 * blood;
      if (trickle > 0) { const L = 70 * trickle, ex = PX - 10 - 6 * trickle, ey = PY + 8 + L; tube(ctx, `M${PX - 4},${PY + 4} Q${PX - 14},${PY + L * .5} ${ex},${ey}`, C.red, 8); drop(ctx, ex, ey + 4, .6 + .08 * Math.sin(trickle * 9), C.red); }
      sh(ctx, `M${PX - r},${PY + 2} Q${PX - r},${PY - r * 1.5} ${PX},${PY - r * 1.6} Q${PX + r},${PY - r * 1.5} ${PX + r},${PY + 2} Z`, C.red); }
    lens(ctx, 462, 978, 150, xr, t, armPath(), () => {
      ctx.globalAlpha = .93; ctx.fillStyle = '#FBE3D6'; ctx.fillRect(0, 700, 1080, 600); ctx.globalAlpha = 1;
      tube(ctx, `M150,${armY(150) + 16} Q420,${armY(420) + 14} 700,${armY(700) + 16}`, C.peach, 16);
      for (let i = 0; i < 14; i++) circ(ctx, 270 + i * 24, 940 + (i % 3) * 10, 9, C.cream2, C.yellow2, 2);
      tube(ctx, `M150,${veinY(150)} L700,${veinY(700)}`, C.red, 46); hl(ctx, `M160,${veinY(160) - 10} L690,${veinY(690) - 10}`, 6, C.white, .4);
      for (let i = 0; i < 10; i++) { const x = 150 + ((i * 60 - t * 70) % 560 + 560) % 560; circ(ctx, x, veinY(x) + (i % 2 ? 7 : -6), 7, C.coral2, false); }
      if (push > 0) for (let i = 0; i < 12; i++) { const k = (t * .9 + i / 12) % 1; if (k > push + .05) continue; const x = tx - k * 260; ctx.globalAlpha = 1 - k * .7; circ(ctx, x, veinY(x) + Math.sin(i * 2.1) * 9, 7, C.sky, false); }
      ctx.globalAlpha = 1;
      if (depth > 2) { const ex = PX + DX * depth, ey = PY + DY * depth; line(ctx, `M${PX},${PY} L${ex},${ey}`, 15); line(ctx, `M${PX},${PY} L${ex},${ey}`, 8, C.silver); }
    });
    ctx.restore();
    if (!inside) syringe(ctx, tx, ty, level);
    sparkleAt(ctx, tx, ty, seg(T, 1.85, 2.4), seg(T, 1.85, 2.4) * 1.6);
    burst(ctx, PX, PY, T);
    return { tool: [tx, ty], target: [PX, PY], inner: xr > .5 ? [395, veinY(395)] : undefined, after: blood > .3 ? [PX - 10 - 6 * trickle, PY + 14 + 70 * trickle] : undefined };
  },
};
