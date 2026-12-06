// @ts-nocheck
// Dari Lemo-Opuscar (styles/crayon-book/demo/main.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Perubahan: dibungkus untuk Motion (init/render), kanvas WebGL baru.
import { makeComp } from './gl';
import { BOIL } from './crayon';
import { frame } from './film';
import { OVR } from './pal';
let GLC = null, comp = null;
export function init() {
  if (GLC) return GLC;
  GLC = document.createElement('canvas'); GLC.width = 1920; GLC.height = 1080;
  comp = makeComp(GLC); OVR.gl = GLC;
  return GLC;
}
export function render(t) { BOIL.step = Math.floor(t * 12 + 1e-6); frame(comp, t); }
export { OVR };
