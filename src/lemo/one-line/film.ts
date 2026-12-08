// @ts-nocheck
// Diadaptasi dari Lemo-Opuscar (styles/one-line/demo, main.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Satu garis yang tak pernah terangkat: seluruh film adalah satu larik titik. Teks (judul, subtitle, penutup) digambar sutradara Motion.
import { buildPath, headAt, posAt } from './geom';
import { SEGS } from './face';
import { prepare, drawLine, drawBlots } from './ink';
import { makePaper, drawPaper, vignette, makeTooth, drawTooth } from './paper';
import { HAND } from './story';
import { camAt, worldToScreen } from './cam';
import { CAM } from './shots';
import { penShadow, handShadow } from './hands';
import { clamp, lerp, ss, vnoise } from '../lib';

const W = 1920, H = 1080;
let cv = null, ctx, P, paper, tooth;
function setup() {
  cv = document.createElement('canvas'); cv.width = W; cv.height = H; ctx = cv.getContext('2d');
  P = prepare(buildPath(SEGS)); paper = makePaper(); tooth = makeTooth();
}
function penDir(t) {
  const u = ss((t - HAND.grip) / 0.6);
  const a0 = Math.atan2(0.83, 0.56), a1 = Math.atan2(0.86, -0.42);
  const a = lerp(a0, a1, u);
  return [Math.cos(a), Math.sin(a)];
}
/** render satu frame film pada waktu t → kanvas 1920×1080 */
export function render(t) {
  if (!cv) setup();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  const cam = camAt(P, CAM, t, W, H);
  const M = worldToScreen(cam, W, H);
  drawPaper(ctx, paper, cam, W, H);
  const head = headAt(P, t);
  if (t >= P.T[0]) drawLine(ctx, P, head, M, cam.k);
  drawBlots(ctx, P, t, M, cam.k);
  drawTooth(ctx, tooth, cam, W, H);
  vignette(ctx, W, H);
  const tip = M(...posAt(P, head)), dir = penDir(t), k = cam.k;
  const lift = t < P.T[0] ? clamp((P.T[0] - t) / 0.8) : 0;
  const appear = clamp((t - 0.15) / 0.6);
  const oldA = clamp((t - 39.8) / 0.9) * (1 - ss((t - HAND.oldOut[0]) / (HAND.oldOut[1] - HAND.oldOut[0])));
  if (oldA > 0) {
    const away = ss((t - HAND.oldOut[0]) / (HAND.oldOut[1] - HAND.oldOut[0]));
    const d0 = [0.56, 0.83], L = 270 * k + away * 500, tr = (vnoise(t * 7) - .5) * 3;
    handShadow(ctx, tip[0] + d0[0] * L + tr, tip[1] + d0[1] * L + tr * .6, 400 * k, Math.atan2(-d0[1], -d0[0]) - .15, .12 * oldA);
  }
  const kidA = clamp((t - HAND.enter) / 0.9);
  if (kidA > 0) {
    const reach = ss((t - HAND.enter) / (HAND.grip - HAND.enter));
    const d1 = [-0.42, 0.86], L = 150 * k + (1 - reach) * 420;
    const wob = t > HAND.newLine ? (vnoise(t * 3) - .5) * 6 : 0;
    handShadow(ctx, tip[0] + d1[0] * L + wob, tip[1] + d1[1] * L, 230 * k, Math.atan2(-d1[1], -d1[0]) + .1, .13 * kidA, 1, t);
  }
  if (appear > 0) penShadow(ctx, tip, dir, k, { lift, alpha: appear });
  return cv;
}
