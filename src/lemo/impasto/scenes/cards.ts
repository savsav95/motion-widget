// @ts-nocheck
// Diadaptasi dari Lemo-Opuscar (styles/impasto/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Painted title + end card
import { Ref, paintRef } from '../engine/plate';
import { P, lin, rad } from './common';
const _m = () => document.createElement('canvas').getContext('2d');
function fitSize(lines, font, size, maxW) { const g = _m(); let z = size; for (;;) { g.font = font.replace('{s}', z); const w = Math.max(...lines.map(l => g.measureText(l).width)); if (w <= maxW || z < 50) return z; z -= 6; } }
export function buildTitle(text = '', maxW = 1420) {
  const R = new Ref(1500, 330, 1), z = fitSize([text], 'italic 600 {s}px "Cormorant Garamond"', 176, maxW);
  R.text(text, 750, 215, `italic 600 ${z}px "Cormorant Garamond"`, lin(0, 60, 0, 240, [[0, '#fff6e2'], [1, '#f2d8a8']]), { dir: 'edge', fallback: 20, maxR: 6, group: 't' });
  const st = paintRef(R, { R: [7, 3.5, 2], T: 10, seed: 21, app: (x, y) => x / 1500 * .9 + (y / 330) * .05 });
  return { strokes: st, ref: R };
}
export function buildEnd(lines = [], maxW = 1500) {
  const R = new Ref(1920, 1080, 1);
  R.fill(P([[0, 0], [1920, 0], [1920, 1080], [0, 1080]]), rad(960, 480, 50, 1200, [[0, '#2c3c78'], [.6, '#1c2654'], [1, '#10142e']]), { dir: -8, fallback: -8, group: 'bg', maxR: 40, detail: 1.8 });
  const z = fitSize(lines.length ? lines : [' '], 'italic 600 {s}px "Cormorant Garamond"', lines.length > 1 ? 120 : 150, maxW), n = lines.length;
  lines.forEach((l, i) => { const y = 470 - (n - 1 - i) * z * 1.05; R.text(l, 960, y, `italic 600 ${z}px "Cormorant Garamond"`, lin(0, y - z, 0, y + 10, [[0, '#ffe6a8'], [1, '#e8a848']]), { dir: 'edge', fallback: 15, maxR: 6, group: 't' + i }); });
  // a single red dab: the umbrella, seen from above
  R.fill(c => c.arc(960, 590, 26, 0, 7), '#dc2f28', { maxR: 5, group: 'u' });
  const st = paintRef(R, { R: [40, 20, 7, 3.5, 2], T: 10, seed: 23, app: (x, y) => x / 1920 * .7 });
  return { strokes: st, ref: R };
}
