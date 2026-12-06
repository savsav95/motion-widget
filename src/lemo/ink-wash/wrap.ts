// @ts-nocheck
// Dari Lemo-Opuscar (styles/ink-wash/demo/main.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Perubahan: dibungkus untuk Motion (init/render); subtitle = prasasti (tiba) dari sutradara Motion.
import { makeComp, layerSet } from './comp';
import * as S from './shots';
import { subtitle } from './subs';
import { OVR } from './story';
let GLC = null, comp = null, A = null, B = null, TMP = null;
export function init() {
  if (GLC) return GLC;
  GLC = document.createElement('canvas'); GLC.width = 1920; GLC.height = 1080;   // kanvas baru khusus WebGL2
  comp = makeComp(GLC); A = layerSet(); B = layerSet(); TMP = layerSet();
  S.init(TMP);
  return GLC;
}
/** sub: {text (baris dipisah \n), x, y, size, a} atau null */
export function render(vt, sub = null) {
  A.clear(); B.clear();
  const o = S.frame(vt, A, B, TMP) || {};
  if (sub && sub.a > 0) subtitle(o.subInB ? B : A, sub.text, sub.x, sub.y, sub.a, { size: sub.size });
  comp(A, B, o);
}
export { OVR };
