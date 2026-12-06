// Aksi "swallow": tangan menyuapkan pil ke mulut → ditelan → tembus pandang: pil turun di kerongkongan ke lambung → larut → menyebar ke tubuh.
import { C, sh, fl, line, circ, hl, withT, tube, rr, clamp, lerp, easeIO, easeOut, easeBack, seg } from '../core';
import { ActionDef, roomBg, sparkleAt, IMPACT } from './kit';

const MOUTH: [number, number] = [700, 578];
const ESO: [number, number][] = [[668, 590], [600, 640], [560, 720], [548, 820], [540, 940], [536, 1060], [552, 1120]];
const STOM: [number, number] = [610, 1185];
function onPath(k: number): [number, number] {
  const n = ESO.length - 1, f = clamp(k) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
  return [lerp(ESO[i][0], ESO[i + 1][0], u), lerp(ESO[i][1], ESO[i + 1][1], u)];
}
const BODY = 'M250,1560 L250,990 Q262,820 420,792 L620,792 Q776,820 790,990 L790,1560 Z';

function head(ctx: CanvasRenderingContext2D, open: number, happy: number, t: number) {
  const o = open * 30;
  sh(ctx, 'M452,820 L446,640 L606,640 L612,820 Z', C.skin); // leher
  fl(ctx, 'M560,640 L606,640 L612,820 L566,820 Z', C.skin2);
  sh(ctx, BODY, C.blue); fl(ctx, 'M700,820 Q776,830 790,990 L790,1560 L720,1560 Z', C.blue2);
  sh(ctx, 'M420,792 Q530,850 620,792 L600,770 Q530,810 440,770 Z', C.white); // kerah
  const face = `M600,690 Q520,700 450,660 Q330,600 335,460 Q345,320 480,290 Q620,270 670,360 Q685,400 688,440 L735,498 Q742,510 725,515 L698,522 Q706,540 700,556 Q706,566 694,${574 + o * .3} Q706,${584 + o} 698,${596 + o} Q708,${612 + o} 690,${640 + o} Q670,${680 + o * .6} 600,690 Z`;
  sh(ctx, face, C.skin);
  if (open > .05) { sh(ctx, `M694,${566} Q${660},${576 + o * .5} 694,${590 + o * .9} Z`, C.dark2, true, 4); }
  sh(ctx, 'M335,470 Q330,300 480,280 Q610,265 662,340 Q600,330 560,360 Q480,330 430,400 Q400,440 410,520 Q380,560 362,584 Q335,540 335,470 Z', C.dark);
  circ(ctx, 470, 505, 34, C.skin); line(ctx, 'M462,490 Q480,505 466,522', 4);
  ctx.globalAlpha = .45; circ(ctx, 640, 530, 26, C.pink, false); ctx.globalAlpha = 1;
  const blink = (t % 3.4) > 3.25;
  if (happy > .5) line(ctx, 'M622,432 Q640,414 658,432', 6);
  else if (blink || (open > .7)) line(ctx, 'M624,432 L656,432', 6);
  else { circ(ctx, 640, 430, 11, C.O, false); circ(ctx, 643, 426, 3.5, C.white, false); }
  line(ctx, `M618,${398 - happy * 6} Q640,${388 - happy * 6} 664,${396 - happy * 6}`, 6);
}
function pill(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot = -20) {
  if (s <= .02) return;
  withT(ctx, x, y, rot, s, () => { sh(ctx, 'M-28,-13 L0,-13 L0,13 L-28,13 Q-42,0 -28,-13 Z', C.red, true, 4); sh(ctx, 'M0,-13 L28,-13 Q42,0 28,13 L0,13 Z', C.white, true, 4); hl(ctx, 'M-24,-6 L-6,-6', 4, C.white, .8); });
}
function hand(ctx: CanvasRenderingContext2D, x: number, y: number) {
  tube(ctx, `M${x + 300},${y + 420} Q${x + 200},${y + 200} ${x + 110},${y + 70}`, C.skin, 90);
  tube(ctx, `M${x + 330},${y + 480} Q${x + 270},${y + 360} ${x + 230},${y + 300}`, C.green, 120);
  sh(ctx, `M${x + 40},${y + 20} Q${x + 70},${y - 30} ${x + 130},${y - 10} Q${x + 175},${y + 30} ${x + 150},${y + 100} Q${x + 110},${y + 140} ${x + 60},${y + 110} Q${x + 20},${y + 70} ${x + 40},${y + 20} Z`, C.skin);
  tube(ctx, `M${x + 60},${y + 30} Q${x + 30},${y + 10} ${x + 14},${y - 8}`, C.skin, 26);
  tube(ctx, `M${x + 50},${y + 70} Q${x + 20},${y + 40} ${x + 14},${y + 14}`, C.skin, 24);
}

export const swallow: ActionDef = {
  id: 'swallow',
  desc: 'minum/menelan obat (pil, tablet, kapsul). Pil disuapkan ke mulut lalu ditelan; tubuh tembus pandang: pil turun di kerongkongan ke lambung, larut, lalu zatnya menyebar ke tubuh.',
  trigger: /(minum obat|meminum obat|menelan|ditelan|\bpil\b|tablet|kapsul|obat (masuk|diminum)|diminum)/i,
  event: /(menelan|ditelan|masuk ke (mulut|kerongkongan|lambung|perut)|turun ke|meluncur|diminum|meminumnya)/i,
  after: /(larut|diserap|bekerja|menyebar|reaksi|efek|lega|sembuh|membaik)/i,
  join: /(larut|diserap|bekerja|menyebar|lambung|perut|kerongkongan)/i,
  calls: [
    [/\b(obat|pil|tablet|kapsul)\b/i, 'tool', ['before', 'during', 'all', 'through']],
    [/\b(mulut|kerongkongan|tenggorokan)\b/i, 'target', ['during', 'all', 'through']],
    [/\b(lambung|perut|usus)\b/i, 'inner', ['during', 'all', 'through']],
    [/\b(tubuh|darah|zat|obat|lambung)\b/i, 'after', ['after', 'all', 'through']],
  ],
  sfx: [[.7, 'whoosh-soft'], [4.4, 'pop', .6], [4.8, 'drop'], [5.1, 'whoosh-soft', .6], [6.5, 'pop', .5], [6.8, 'shimmer', .6], [8.3, 'shimmer', .5], [9.2, 'ping', .4]],
  cam: { base: [560, 860], baseH: [560, 860], focus: [585, 900], peak: 1.4, z0: .95 },
  draw(ctx, T, t) {
    roomBg(ctx, C.pink2, 3000);
    const synIn = easeOut(seg(T, .4, 1.6)), appr = easeIO(seg(T, 3.8, 4.45)), push = seg(T, 4.45, IMPACT), back = easeIO(seg(T, IMPACT, 5.5));
    const open = clamp(seg(T, 4.15, 4.45) - seg(T, IMPACT, 4.9));
    const happy = seg(T, 8.4, 8.8);
    const hover: [number, number] = [810, 560];
    let px = lerp(hover[0], MOUTH[0], appr), py = lerp(hover[1], MOUTH[1], appr) + Math.sin(t * 2.2) * 5 * (1 - appr);
    if (T >= 4.45) { px = lerp(MOUTH[0], MOUTH[0] - 26, push); py = MOUTH[1]; }
    const hx = px + 14 + (1 - synIn) * 600 + back * 500, hy = py - 12 + (1 - synIn) * 500 + back * 400;
    head(ctx, open, happy, t);
    // tembus pandang (jendela tubuh dari mulut sampai lambung)
    const xr = clamp(seg(T, 4.9, 5.35) - seg(T, 9.8, 10.3));
    const travel = easeIO(seg(T, 5.0, 6.4)), into = easeOut(seg(T, 6.4, 6.7)), dissolve = seg(T, 6.7, 7.9), spread = easeOut(seg(T, 8.0, 9.8));
    if (xr > 0) {
      const win = rr(400, 560, 340, 800, 60);
      ctx.save(); ctx.globalAlpha = xr; ctx.clip(win);
      ctx.fillStyle = 'rgba(255,240,232,.93)'; ctx.fillRect(380, 540, 380, 840);
      tube(ctx, 'M668,590 Q600,640 560,720 L548,820 L540,940 L536,1060 Q534,1100 552,1120', C.pink, 44);
      line(ctx, 'M664,592 Q600,642 562,722 L550,822 L542,940 L538,1060', 3, C.coral2);
      sh(ctx, 'M540,1110 Q490,1190 540,1260 Q610,1330 690,1250 Q730,1190 676,1126 Q620,1080 572,1110 Z', C.pink);
      fl(ctx, 'M640,1270 Q700,1250 708,1200 Q712,1250 680,1270 Q660,1282 640,1270 Z', C.coral);
      hl(ctx, 'M560,1140 Q540,1180 556,1220', 6, C.white, .6);
      // partikel obat larut, lalu menyebar
      if (dissolve > 0) for (let i = 0; i < 16; i++) { const a = i * 2.39, r = (10 + (i % 5) * 14) * (.3 + .7 * dissolve) + spread * (140 + (i % 4) * 60);
        const x = STOM[0] + Math.cos(a + t * .6) * r, y = STOM[1] + Math.sin(a + t * .6) * r * .7; ctx.globalAlpha = xr * (1 - spread * .6); circ(ctx, x, y, 8, C.sky, true, 3); }
      ctx.globalAlpha = xr;
      if (T > IMPACT && dissolve < 1) { const [x, y] = into > 0 ? [lerp(ESO[ESO.length - 1][0], STOM[0], into), lerp(ESO[ESO.length - 1][1], STOM[1], into)] : onPath(travel); pill(ctx, x, y, 1 - dissolve, -80 + into * 60); }
      ctx.restore();
      ctx.save(); ctx.globalAlpha = xr; ctx.lineWidth = 10; ctx.strokeStyle = C.O; ctx.stroke(win); ctx.lineWidth = 4; ctx.strokeStyle = C.white; ctx.stroke(win);
      ctx.setLineDash([14, 12]); ctx.lineDashOffset = -t * 30; ctx.stroke(rr(386, 546, 368, 828, 70)); ctx.setLineDash([]); ctx.restore();
    }
    if (spread > 0 && spread < 1) for (let i = 0; i < 5; i++) sparkleAt(ctx, 300 + i * 120, 1000 - (i % 2) * 260, seg(spread, i * .12, .5 + i * .1), i, .8);
    if (T < 4.45 + .27) pill(ctx, px, py, 1);
    if (T < 6) hand(ctx, hx, hy);
    sparkleAt(ctx, 660, 400, seg(T, 8.6, 9.3), 0, 1.1);
    const pp = T > IMPACT ? (into > 0 ? STOM : onPath(travel)) : [px, py] as [number, number];
    return { tool: dissolve < 1 && (T < 4.9 || xr > .5) ? pp : undefined, target: [MOUTH[0] - 6, MOUTH[1]], inner: xr > .5 ? STOM : undefined, after: xr > .3 && T > 8 ? STOM : (T > 10.3 ? [560, 1000] : undefined) };
  },
};
