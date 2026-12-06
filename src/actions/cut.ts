// Aksi "cut": pisau menyayat kulit lengan → luka terbuka → darah menetes, perih.
import { C, sh, line, circ, hl, withT, tube, lerp, easeIO, easeOut, seg } from '../core';
import { ActionDef, armY, drawForearm, burst, sparkleAt, drop, roomBg, pain, IMPACT } from './kit';

const S: [number, number] = [660, armY(660) + 40], E: [number, number] = [470, armY(470) + 46];
const along = (k: number): [number, number] => [lerp(S[0], E[0], k), lerp(S[1], E[1], k) + Math.sin(k * Math.PI) * 6];

function knife(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number) {
  // titik (x,y) = titik mata pisau yang menyentuh kulit (60 px dari ujung)
  withT(ctx, x, y, rot, .9, () => {
    ctx.translate(-60, 0);
    tube(ctx, 'M430,-40 Q520,-150 640,-330', C.blue, 120); // lengan baju pemegang
    sh(ctx, 'M-6,0 Q30,-50 90,-58 L255,-58 L255,6 L20,6 Q0,6 -6,0 Z', C.silver);
    hl(ctx, 'M14,1 L250,1', 4, C.white, .95); line(ctx, 'M60,-40 L240,-40', 3);
    sh(ctx, 'M255,-64 L278,-64 L278,12 L255,12 Z', C.grey);
    sh(ctx, 'M278,-52 L430,-56 Q450,-30 430,8 L278,6 Z', C.brown2);
    circ(ctx, 320, -24, 7, C.silver, true, 3); circ(ctx, 380, -24, 7, C.silver, true, 3);
    sh(ctx, 'M300,-78 Q360,-104 424,-80 Q452,-36 424,22 Q360,40 300,24 Q282,-26 300,-78 Z', C.skin);
    line(ctx, 'M330,-70 Q326,-30 334,16', 4); line(ctx, 'M366,-74 Q362,-30 370,20', 4); line(ctx, 'M400,-72 Q396,-30 404,18', 4);
    sh(ctx, 'M296,-60 Q262,-70 260,-44 Q262,-22 300,-30 Z', C.skin);
  });
}

export const cut: ActionDef = {
  id: 'cut',
  desc: 'pisau/silet/kaca menyayat kulit lengan (teriris, tersayat, tergores). Kulit terbelah, darah keluar dan menetes, terasa perih.',
  trigger: /(teriris|tersayat|tergores|luka sayat|luka gores|terpotong pisau|jari(nya)? (terpotong|teriris)|(pisau|silet|cutter|kaca|pecahan)[^.]{0,30}(melukai|menggores|mengiris|menyayat|mengenai) (tangan|jari|kulit|lengan))/i,
  event: /(teriris|tersayat|menyayat|mengiris|menggores|tergores|melukai|terpotong)/i,
  after: /(darah|berdarah|perih|bekas|plester|menetes|luka(nya)? (terbuka|menganga))/i,
  join: /(darah|berdarah|perih|plester|menetes|lukanya)/i,
  calls: [
    [/\b(pisau|silet|cutter|kaca|pecahan kaca)\b/i, 'tool', ['before', 'during', 'all', 'through']],
    [/\b(kulit|lengan|tangan|jari)\b/i, 'target', ['during', 'all', 'through']],
    [/\b(luka|sayatan|goresan)\b/i, 'inner', ['during', 'all', 'through']],
    [/\b(darah|luka|perih)\b/i, 'after', ['after', 'all', 'through']],
  ],
  sfx: [[.7, 'whoosh'], [1.9, 'ping', .5], [4.45, 'tick'], [4.72, 'swipe'], [4.78, 'hit', .4], [6.4, 'drop', .6], [8.2, 'whoosh-soft'], [9.0, 'drop'], [10.6, 'drop', .7]],
  cam: { base: [690, 990], baseH: [600, 860], focus: [560, 990], peak: 1.75 },
  draw(ctx, T, t) {
    roomBg(ctx, C.sky);
    const armIn = easeOut(seg(T, 0, .9)), synIn = easeOut(seg(T, .6, 1.8)), hover = 1 - easeIO(seg(T, 3.8, 4.45));
    const press = seg(T, 4.45, IMPACT), slice = easeIO(seg(T, IMPACT, 5.6)), lift = easeOut(seg(T, 5.6, 6.1)), away = easeIO(seg(T, 8.0, 8.8));
    const dent = T < IMPACT ? 10 * Math.sin(press * Math.PI / 2) : T < 5.6 ? 8 : 8 * (1 - seg(T, 5.6, 5.8));
    let [kx, ky] = along(slice); ky += dent * .6 - hover * 170 - lift * 70 - (1 - synIn) * 800 + Math.sin(t * 2.2) * 5 * hover; kx += (1 - synIn) * 700 + away * 700; ky -= away * 600;
    ctx.save(); ctx.translate(-(1 - armIn) * 1600, 0);
    drawForearm(ctx, [{ x: lerp(S[0], E[0], slice), d: T > 4.4 && T < 5.8 ? dent : 0, w: 40 }]);
    // luka: garis terbuka dari S ke titik pisau
    const open = T < IMPACT ? 0 : Math.max(slice, 0);
    if (open > .02) {
      const g = (T < 5.6 ? 6 : 6 + 5 * easeOut(seg(T, 5.6, 7.5))), N = 14; const top: string[] = [], bot: string[] = [];
      for (let i = 0; i <= N; i++) { const k = open * i / N; const [x, y] = along(k); const w = g * Math.sin(Math.PI * i / N); top.push(`${x.toFixed(1)},${(y - w).toFixed(1)}`); bot.unshift(`${x.toFixed(1)},${(y + w).toFixed(1)}`); }
      sh(ctx, 'M' + top.join(' L') + ' L' + bot.join(' L') + ' Z', C.red, true, 5);
      const c: string[] = []; for (let i = 2; i <= N - 2; i++) { const [x, y] = along(open * i / N); c.push(`${x.toFixed(1)},${y.toFixed(1)}`); }
      if (c.length > 1) line(ctx, 'M' + c.join(' L'), 3, '#9E3B45');
      // aliran darah yang menetes ke bawah
      for (const [b, L0, t0] of [[.32, 95, 6.2], [.68, 60, 6.9]] as const) { if (b > open) continue; const [bx, by] = along(b); const L = easeIO(seg(T, t0, t0 + 3)) * L0 + easeIO(seg(T, 9.5, 12)) * 35;
        if (L > 3) { sh(ctx, `M${bx - 7},${by + g * .5} Q${bx - 6},${by + L * .6} ${bx - 3},${by + L} L${bx + 3},${by + L} Q${bx + 6},${by + L * .6} ${bx + 7},${by + g * .5} Z`, C.red, true, 4); drop(ctx, bx, by + L + 6, .5, C.red); } }
    }
    pain(ctx, lerp(S[0], E[0], .5), lerp(S[1], E[1], .5) - 30, seg(T, 8.6, 9.2), t);
    ctx.restore();
    if (T < 9) knife(ctx, kx, ky, -8 + hover * -6);
    sparkleAt(ctx, kx - 40, ky - 20, seg(T, 1.9, 2.45), seg(T, 1.9, 2.45) * 1.6);
    burst(ctx, S[0], S[1] - 10, T, IMPACT, .8);
    const mid = along(Math.min(open, .5));
    return { tool: [kx, ky], target: [S[0], S[1]], inner: open > .3 ? mid : undefined, after: T > 8.4 ? [lerp(S[0], E[0], .5), lerp(S[1], E[1], .5) + 8] : undefined };
  },
};
