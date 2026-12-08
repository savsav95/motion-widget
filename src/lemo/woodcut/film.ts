// @ts-nocheck
// Dari Lemo-Opuscar (styles/woodcut/demo/film.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Perubahan untuk Motion: timeline disisipkan langsung (tanpa fetch), meja kayu = tekstur buatan kode (bukan foto),
// teks judul/keterangan/kartu akhir diisi sutradara Motion lewat OVR.
import * as WC from './engine/index';
import * as ST from './stage';
import { mulberry } from '../lib';
import { SHOTS, setup as setupShots } from './shots';

const W = 1920, H = 1080;
export const TL = {"dur": 58.5, "grid": [{"id": "A", "t0": 0, "t1": 3.0, "bpm": null, "note": "free, no music"}, {"id": "B", "t0": 3.0, "t1": 23.0, "bpm": 60}, {"id": "C", "t0": 23.0, "t1": 32.3333, "bpm": 90, "note": "music cuts dead at 28.3333; silence to 32.3333"}, {"id": "D", "t0": 32.3333, "t1": 36.3333, "bpm": 60}, {"id": "E", "t0": 36.3333, "t1": 44.3333, "bpm": 90, "note": "fade out 43.0-44.3333"}, {"id": "F", "t0": 44.3333, "t1": 47.3333, "bpm": null, "note": "DIGITAL SILENCE"}, {"id": "G", "t0": 47.3333, "t1": 48.3333, "bpm": null, "note": "bell alone (foley)"}, {"id": "H", "t0": 48.3333, "t1": 58.5, "bpm": 60, "note": "strings in the bell decay, D major"}], "keys": {"knife_first": 1.0, "line_end": 2.8, "carve_ridge": 3.0, "carve_village": 4.0, "carve_fine": 5.0, "carve_title": 6.0, "ink_roll": 7.0, "paper_lay": 7.6667, "rub": 8.0, "peel": 8.5, "print_land": 9.0, "L1": 11.1, "fire_jcut": 14.5, "cut_hands": 15.0, "rasp1": 15.6, "rasp2": 17.6, "gift_pot": 19.0, "L2": 19.2, "gift_candle": 20.0, "gift_keys": 21.0, "gift_ring": 21.5, "gift_spoon": 22.0, "gift_bracelet": 22.25, "clutch": 22.5, "furnace": 23.0, "glow": 24.3333, "tongs": 25.0, "pour1": 25.6667, "smash": 27.0, "reveal1": 27.6667, "clunk": 28.3333, "crack_end": 29.6, "silence1": 29.6667, "click": 32.3333, "L3": 32.6, "compass_drop": 35.5, "bellows2": 36.3333, "lift": 37.6667, "pour2": 39.0, "rays2": 39.3333, "reveal2": 41.6667, "pull2": 43.0, "silence2": 44.3333, "bell": 47.3333, "echo1": 48.0, "echo2": 48.9, "strings": 48.3333, "L4": 51.8, "vanish": 52.5, "endcard": 55.0, "end": 58.5}};
export let DUR = TL.dur;
export const ctx = { K: TL.keys, T: TL, table: null, printer: null, bufs: [] };
/** Motion: judul diukir, keterangan bawah, kartu akhir */
export const OVR = { title: '', cap: null, end1: '', end2: '' };

function woodTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), R = mulberry(11);
  g.fillStyle = '#7a5236'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const y = R() * 1024, a = .04 + R() * .12, w = 1 + R() * 5, dark = R() < .6;
    g.strokeStyle = dark ? `rgba(40,22,10,${a})` : `rgba(190,140,95,${a * .8})`; g.lineWidth = w; g.beginPath();
    for (let x = -20; x <= 1044; x += 32) g.lineTo(x, y + Math.sin(x * .004 + i) * 10 + Math.sin(x * .021 + i * 3) * 3);
    g.stroke();
  }
  return c;
}
let ready = false;
export function init() {
  if (ready) return; ready = true;
  ctx.table = woodTex(); ctx.printer = ST.printer();
  for (let i = 0; i < 4; i++) ctx.bufs.push(WC.canvas(W, H));
  setupShots(ctx);
}
export function captionAt(t) { return OVR.cap; }
export function render(g, t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  const s = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  s.draw(g, t, t - s.t0);
}
