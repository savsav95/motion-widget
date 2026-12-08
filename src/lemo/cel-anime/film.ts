// @ts-nocheck
// Dari Lemo-Opuscar (styles/cel-anime-80s/demo/main.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// City Lights, 1987 — 80s Cel Anime demo
import { canvas, W, H, hash, sizeBig } from './cel';
import { makePost } from './post';
import { DUR, SHOTS, shotAt, T, VO, bar, BEAT } from './story';
import { streetPlate, skylinePlate, smear, reflectPlate, tallFar, tallNear } from './bg';
import { SHOTS_FN as S0 } from './shots';
import * as S1 from './scenes1';
import * as S2 from './scenes2';
import * as S3 from './scenes3';
import * as S4 from './scenes4';

import { OVR } from './story';
export { OVR };
let sc, g, gc, e, ovc, ov, post = null, GLC = null;
const A = {};
const SHOTS_FN = { ...S0, crane: S1.crane, tape: S1.tape, eyes: S1.eyes, title: S1.title,
  rear: S2.rear, bust: S => S2.bustShot(S), wheel: S2.wheelShot, highway: S2.highway,
  bridge: S3.bridge, throttle: S3.throttle, charge: S3.charge, jump: S3.jump, land: S3.land,
  handoff: S4.handoff, deck: S4.deck, liftoff: S4.liftoff, smile: S4.smile, endcard: S4.endcard };
export function init() {
  if (post) return GLC;
  sizeBig();
  [sc, g] = canvas(W, H); [gc, e] = canvas(W, H); [ovc, ov] = canvas(W, H);
  GLC = document.createElement('canvas'); GLC.width = W; GLC.height = H;
  post = makePost(GLC);
  const st = streetPlate(4800, 700, 3, 'night'); A.street = smear(st, 16, 8); A.refl = reflectPlate(A.street, 340, .8);
  A.sky = skylinePlate(3840, 560, 9, 'night');
  const sd = streetPlate(4800, 700, 11, 'dawn'); A.streetDawn = smear(sd, 16, 8); A.reflDawn = reflectPlate(A.streetDawn, 340, .5);
  A.skyDawn = skylinePlate(3840, 560, 5, 'dawn');
  A.tallFar = tallFar(3200); A.tallNear = tallNear(st, 3600);
  A.highway = S2.highwayPlate(); A.jump = S3.jumpPlate(); A.lift = S4.liftPlate();
  return GLC;
}
/** subs(ov) menggambar subtitle di lapisan pita video (ikut efek CRT); null = tanpa subtitle */
export function render(t, subs = null) {
  init();
  for (const x of [g, e]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; }
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const fr = Math.round(t * 24);
  let over = {};
  {
    const st = shotAt(t), [t0, t1, name] = st;
    const fn = SHOTS_FN[name];
    if (fn) over = fn({ t, lt: t - t0, u: (t - t0) / (t1 - t0), g, e, A, name }) || {};
  }
  // subtitles are drawn to an offscreen canvas first and handed to the CRT pipeline for compositing (the subtitles are recorded on the tape)
  ov.setTransform(1, 0, 0, 1, 0, 0); ov.clearRect(0, 0, W, H); if (subs) subs(ov);
  const crt = { power: Math.min(1, t / .6), track: t >= T.play - 1 / 48 && t < T.play + 8 / 24 ? 1 - .5 * ((t - T.play) * 24 / 8) : 0 };
  post.render(sc, gc, fr, ovc, { ...crt, ...over });
  return GLC;
}
