// @ts-nocheck
// Dari Lemo-Opuscar (styles/rubber-hose/demo/main.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Perubahan: dibungkus untuk Motion (init/render tanpa query/fetch).
import * as T from './toon';
import { makeFilm, post } from './film';
import { paintKitchen, paintCupboard } from './bg';
import * as S from './scenes';
import * as ST from './story';
let F = null, FN = null, cutAt = null;
export function init() {
  if (F) return F.g.canvas;
  const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080;
  T.init(cv); F = makeFilm(cv); T.init(F.scene);
  const bgK = paintKitchen(), bgC = paintCupboard();
  T.init(F.scene); S.initScenes(bgK, bgC, F.sg);
  FN = { title: S.shotTitle, wide1: S.shotWide1, bitterCU: S.shotBitter, wide2: S.shotWide2, chase: S.shotChase, toaster: S.shotToaster, cupboard: S.shotCupboard, sink: S.shotCupboard, twoShot: S.shotTwo, leaving: S.shotLeaving, sweetCU: S.shotSweet, dance: S.shotDance, iris: S.shotIris, end: S.shotEnd };
  cutAt = ST.SHOTS.map(s => s[0]);
  return cv;
}
export function render(t, cut = false) {
  t = Math.min(t, ST.DUR - 1e-4);
  const sg = F.sg; sg.setTransform(1, 0, 0, 1, 0, 0); sg.fillStyle = '#000'; sg.fillRect(0, 0, 1920, 1080);
  FN[ST.shotAt(t)[2]](t);
  S.subtitles(t);
  post(F, t, { jump: cut ? 3 : 0 });
}
export const OVR = ST.OVR;
