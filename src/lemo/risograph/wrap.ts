// @ts-nocheck
// Dari Lemo-Opuscar (styles/risograph/demo/main.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Perubahan: dibungkus untuk Motion (init/render); subtitle Motion dicetak di pelat biru dengan blok kertas putih.
import { makeRiso } from './riso';
import { W, H, g, plate, rrect, text } from './draw';
import { renderFilm, OVR } from './film';
let GLC = null, print = null;
export function init() {
  if (GLC) return GLC;
  GLC = document.createElement('canvas'); GLC.width = W; GLC.height = H;   // kanvas baru khusus WebGL2
  print = makeRiso(GLC, W, H);
  return GLC;
}
function wrap(s, font, maxW) { g.font = font; const ws = s.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
/** sub: teks subtitle yang dicetak di dalam film (lanskap); null = tanpa */
export function render(vt, sub = null, open = 1) {
  const o = renderFilm(vt);
  if (sub && open > 0) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.letterSpacing = '0.5px';
    const font = '500 50px Jost', ls = wrap(sub, font, 1560).slice(0, 2);
    g.font = font; const w = Math.max(...ls.map(l => g.measureText(l).width)) + 64, h = 72 + (ls.length - 1) * 60, y = 1030 - h;
    const ww = w * (.3 + .7 * open);
    rrect(960 - ww / 2, y, ww, h, 6, [0, 0, 0]);
    if (open > .7) ls.forEach((l, i) => text(l, 960, y + 52 + i * 60, font, [1, 0, 0], 'center', 'alphabetic', .5));
    g.letterSpacing = '0px';
  }
  print(plate, o);
}
export { OVR };
