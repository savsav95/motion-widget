// @ts-nocheck
// Dari Lemo-Opuscar (styles/stained-glass/demo/main.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Perubahan: dibungkus untuk Motion (init/render), tanpa pita teks demo (teks bawah digambar sutradara Motion).
import { makeComp } from './comp';
import { renderScene } from './scene';
import * as STORY from './story';
const mk = (w = 1920, h = 1080) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let comp = null, L = null, Lc = null, GLC = null;
export function init() {
  if (GLC) return GLC;
  GLC = mk(); comp = makeComp(GLC);
  L = { G: mk(), S: mk(), R: mk(), O: mk(), P: mk(1024, 768) }; Lc = {}; for (const k in L) Lc[k] = L[k].getContext('2d');
  return GLC;
}
export function render(t) { renderScene(Lc, L, comp, STORY.state(t)); }
export const OVR = STORY.OVR;
