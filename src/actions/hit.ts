// Aksi "hit": kepalan tangan menghantam lengan → kulit melesak → pembuluh kecil pecah (tembus pandang) → memar & bengkak.
import { C, sh, fl, line, circ, tube, clamp, lerp, easeIO, easeOut, easeBack, seg } from '../core';
import { ActionDef, armPath, armY, drawForearm, lens, burst, roomBg, pain, IMPACT } from './kit';

const X = 560, Y = armY(X);

function fist(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save(); ctx.translate(x, y);
  tube(ctx, 'M10,-140 Q40,-330 110,-560', C.skinTan, 120);
  tube(ctx, 'M70,-400 Q95,-480 130,-600', C.purple, 150);
  sh(ctx, 'M-85,-20 Q-92,-150 -20,-158 L40,-158 Q98,-150 92,-60 Q90,-4 40,0 L-40,0 Q-85,0 -85,-20 Z', C.skinTan);
  fl(ctx, 'M50,-150 Q96,-140 92,-60 Q90,-4 40,0 L30,0 Q80,-60 50,-150 Z', C.skinTan2);
  line(ctx, 'M-42,-8 L-42,-62 M0,-6 L0,-66 M42,-8 L42,-62', 5);
  sh(ctx, 'M-88,-90 Q-120,-80 -112,-40 Q-100,-14 -60,-30 Q-40,-60 -88,-90 Z', C.skinTan);
  ctx.restore();
}

export const hit: ActionDef = {
  id: 'hit',
  desc: 'kepalan tangan memukul/meninju lengan (dipukul, terbentur, ditendang). Kulit melesak, tembus pandang: pembuluh darah kecil pecah; sesudahnya memar kebiruan dan bengkak berdenyut.',
  trigger: /(dipukul|memukul|pukulan|ditinju|meninju|terbentur|benturan|ditendang|menendang|memar\b|lebam|benjol)/i,
  skip: /(kentongan|kentong|bedug|beduk|gong|gendang|kendang|drum|rebana|gamelan|lonceng|paku|palu|bola|kasur|karpet|meja|pintu|tembok)\b/i,
  event: /(dipukul|memukul|menghantam|ditinju|meninju|terbentur|ditendang|menendang|pukulan|benturan)/i,
  after: /(memar\b|lebam|bengkak|kebiruan|biru|nyeri|sakit|benjol|berdenyut)/i,
  join: /(memar\b|lebam|bengkak|kebiruan|benjol|berdenyut)/i,
  calls: [
    [/\b(pukulan|tinju|kepalan|tendangan|tangan)\b/i, 'tool', ['before', 'during', 'all', 'through']],
    [/\b(lengan|kulit|tubuh|badan)\b/i, 'target', ['during', 'all', 'through']],
    [/\b(pembuluh darah|pembuluh|kapiler|darah)\b/i, 'inner', ['during', 'all', 'through']],
    [/\b(memar|lebam|bengkak|benjol|kebiruan|biru)\b/i, 'after', ['after', 'all', 'through']],
  ],
  sfx: [[.7, 'whoosh'], [4.5, 'whoosh'], [4.72, 'hit'], [4.74, 'pop'], [5.3, 'shimmer', .4], [8.2, 'whoosh-soft'], [8.9, 'pop', .4]],
  cam: { base: [690, 960], baseH: [600, 840], focus: [560, 990], peak: 1.75 },
  draw(ctx, T, t) {
    roomBg(ctx, C.cream);
    const armIn = easeOut(seg(T, 0, .9)), synIn = easeOut(seg(T, .6, 1.8));
    const wind = easeIO(seg(T, 3.8, 4.5)), slam = seg(T, 4.5, IMPACT), rebound = easeOut(seg(T, IMPACT, 5.15)), away = easeIO(seg(T, 8.0, 8.8));
    let fy = T < 4.5 ? -360 - 130 * wind + Math.sin(t * 30) * 4 * (T > 1.8 ? 1 : 0) : T < IMPACT ? lerp(-490, 0, slam * slam) : -230 * rebound;
    const hitK0 = T >= IMPACT ? Math.max(0, Math.exp(-(T - IMPACT) * 9) * Math.cos((T - IMPACT) * 30)) : 0; fy += 46 * hitK0;
    fy += -(1 - synIn) * 900 - away * 900; const fx = X + (1 - synIn) * 500 + away * 400;
    const hitK = T >= IMPACT ? Math.exp(-(T - IMPACT) * 9) * Math.cos((T - IMPACT) * 30) : 0;
    const swell = easeOut(seg(T, 6.0, 7.9)) * 8 + easeOut(seg(T, 8.2, 10)) * 22;
    const bumps = [{ x: X, d: 46 * Math.max(0, hitK) - swell, w: 70 }];
    const xr = clamp(seg(T, 5.05, 5.5) - seg(T, 8.3, 8.7)), leak = easeOut(seg(T, 5.4, 7.9)), bruise = easeOut(seg(T, 8.4, 10.5));
    ctx.save(); ctx.translate(-(1 - armIn) * 1600, 0);
    drawForearm(ctx, bumps);
    if (bruise > 0) { // memar: merah → ungu kebiruan
      const by = armY(X, bumps) + 52; const col = bruise < .5 ? C.coral2 : C.purple2;
      ctx.save(); ctx.globalAlpha = .35 + .3 * bruise; sh(ctx, `M${X - 70 * bruise},${by} Q${X - 60 * bruise},${by - 40 * bruise} ${X},${by - 42 * bruise} Q${X + 72 * bruise},${by - 38 * bruise} ${X + 74 * bruise},${by + 4} Q${X + 60 * bruise},${by + 44 * bruise} ${X - 6},${by + 40 * bruise} Q${X - 70 * bruise},${by + 36 * bruise} ${X - 70 * bruise},${by} Z`, col, false);
      ctx.globalAlpha = .35 * bruise; circ(ctx, X + 10, by - 4, 30 * bruise, C.blue2, false); ctx.restore();
    }
    lens(ctx, X - 20, Y + 90, 150, xr, t, armPath(bumps), () => {
      ctx.globalAlpha = .93; ctx.fillStyle = '#FBE3D6'; ctx.fillRect(200, 700, 800, 600); ctx.globalAlpha = 1;
      for (const [y0, a] of [[965, 0], [1010, 1.3], [1055, 2.1]] as const) { let d = `M410,${y0}`; for (let x = 430; x <= 700; x += 20) d += ` L${x},${(y0 + Math.sin(x / 38 + a) * 9).toFixed(1)}`; tube(ctx, d, C.red, 8); }
      tube(ctx, 'M520,968 Q540,990 548,1008', C.red, 6); tube(ctx, 'M600,1012 Q610,1035 628,1052', C.red, 6);
      for (let i = 0; i < 6; i++) { const a = i * 1.1, r = 26 + (i % 3) * 22; const g = easeOut(seg(leak, i * .1, .5 + i * .1));
        if (g > 0) { ctx.globalAlpha = .75; circ(ctx, X - 20 + Math.cos(a) * r, Y + 95 + Math.sin(a) * r * .6, 6 + 22 * g, C.red, false); ctx.globalAlpha = 1; } }
      if (leak > 0) { ctx.globalAlpha = .25 * leak; circ(ctx, X - 20, Y + 95, 90 * leak, C.red, false); ctx.globalAlpha = 1; }
    });
    pain(ctx, X, armY(X, bumps) - 20, seg(T, 8.6, 9.2), t, C.purple);
    ctx.restore();
    if (T < 9) {
      if (T > 4.5 && T < IMPACT) for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = .6; tube(ctx, `M${fx - 60 + i * 60},${Y + fy - 180} L${fx - 60 + i * 60},${Y + fy - 330}`, C.white, 10); ctx.restore(); }
      fist(ctx, fx, Y + fy);
    }
    burst(ctx, X, Y, T, IMPACT, 1.4, -.05, .15, 8);
    return { tool: [fx, Y + fy], target: [X, Y], inner: xr > .5 ? [X - 20, Y + 95] : undefined, after: bruise > .3 ? [X, armY(X, bumps) + 52] : undefined };
  },
};
