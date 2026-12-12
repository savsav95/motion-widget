/**
 * Benda 3D prosedural (kartun bergaris tepi). Ukuran ditulis dalam cm lalu diskalakan ke satuan dunia
 * (1 satuan ≈ 160 cm). Dasar benda di y=0, menghadap +z. Benda yang belum punya model → kartu tebal bertekstur.
 */
import { THREE, G, part, basic, canvasTex } from './core';

type V3 = [number, number, number];
const CM = 1 / 160;
let GR: THREE.Group;
/** tambahkan bagian: geometri, warna, skala (cm), posisi (cm), rotasi */
function S(geo: THREE.BufferGeometry, col: string | THREE.Material, s: V3, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], ow = .0022, par: THREE.Object3D = GR) {
  const m = part(geo, col, ow); m.scale.set(s[0] * CM, s[1] * CM, s[2] * CM); m.position.set(p[0] * CM, p[1] * CM, p[2] * CM); m.rotation.set(...r); par.add(m); return m;
}
const cyl = (c: string | THREE.Material, r: number, h: number, p: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], ow?: number) => S(G.cyl(24), c, [r, h, r], [p[0], p[1] + (rot[0] || rot[2] ? 0 : h / 2), p[2]], rot, ow);
const box = (c: string | THREE.Material, w: number, h: number, d: number, p: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], ow?: number) => S(G.rbox(.16), c, [w, h, d], [p[0], p[1] + h / 2, p[2]], rot, ow);
const ball = (c: string | THREE.Material, rx: number, ry: number, rz: number, p: V3, rot: V3 = [0, 0, 0], ow?: number) => S(G.sphere(20), c, [rx, ry, rz], p, rot, ow);
const glass = (c = '#dff4ff', o = .45) => { const m = new THREE.MeshToonMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }); return m; };
const shiny = (c: string) => { const m = new THREE.MeshBasicMaterial({ color: c }); return m; };

function bottle(body: string, h: number, r: number, cap = '#ffffff', label?: string, mat?: THREE.Material) {
  cyl(mat ?? body, r, h * .68); S(G.taper(.42), mat ?? body, [r, h * .18, r], [0, h * .77, 0]); cyl(mat ?? body, r * .42, h * .1, [0, h * .86, 0]); cyl(cap, r * .48, h * .06, [0, h * .94, 0]);
  if (label) cyl(label, r * 1.02, h * .3, [0, h * .2, 0], undefined, 0);
}
function cup(body: string, r: number, h: number, liquid?: string, handle = true) {
  S(G.taper(1.15), body, [r * .9, h, r * .9], [0, h / 2, 0]); if (liquid) cyl(liquid, r * .98, .3, [0, h - .6, 0], undefined, 0);
  if (handle) S(G.torus(Math.PI * 2, .22), body, [h * .28, h * .28, h * .28], [r * 1.05, h * .52, 0], [0, 0, 0]);
}
function plate(r = 9, col = '#ffffff') { S(G.taper(1.25), col, [r * .8, 1, r * .8], [0, .5, 0]); }
function bowl(r = 7, col = '#ffffff') { const g = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); g.scale(1, -1, 1); S(g, col, [r, r * .7, r], [0, r * .7, 0]); }
function leaf(col: string, s: number, p: V3, rz: number) { ball(col, s * .35, s, s * .12, p, [0, 0, rz]); }
function wheel(r: number, w: number, p: V3, col = '#2a2d33') { S(G.torus(Math.PI * 2, .28), col, [r, r, r * 1.2], p, [0, Math.PI / 2, 0]); cyl('#c0c8d0', r * .35, w, [p[0] - w / 2, p[1], p[2]], [0, 0, Math.PI / 2], 0); }

type Mk = () => void;
const M: Record<string, Mk> = {
  // --- rokok & minuman keras
  rokok: () => { cyl('#ffffff', .5, 6, [0, .5, 0], [0, 0, Math.PI / 2]); cyl('#e8a050', .52, 2.4, [-4.2, .5, 0], [0, 0, Math.PI / 2]); ball('#ff5a1f', .5, .5, .5, [3.1, .5, 0], [0, 0, 0], 0); },
  cerutu: () => { cyl('#8a5a32', .9, 11, [0, .9, 0], [0, 0, Math.PI / 2]); cyl('#d8a83a', .95, 1.2, [-3, .9, 0], [0, 0, Math.PI / 2], 0); },
  'bungkus-rokok': () => { box('#ffffff', 5.6, 8.6, 2.4); box('#d8343a', 5.7, 3.2, 2.5, [0, 5.4, 0], undefined, 0); box('#2a2a2a', 3.6, 1.6, .2, [0, 1.6, 1.25], undefined, 0); for (let k = 0; k < 3; k++) { cyl('#e8a050', .5, 2, [-1.4 + k * 1.4, 8.6, 0]); } },
  asbak: () => { cyl('#9aa4ae', 5, 1.6); cyl('#4a4f57', 4, .2, [0, 1.5, 0], undefined, 0); cyl('#ffffff', .45, 3, [1, 2, 1], [0, 0, 1.2]); ball('#aaaaaa', .8, .4, .8, [-1.5, 1.8, -.5]); },
  korek: () => { box('#ff4d6a', 2.6, 6, 1.4); box('#c0c8d0', 2.6, 1.4, 1.4, [0, 6, 0]); },
  vape: () => { box('#2c3e50', 2.4, 9, 1.6); box('#5cc8ff', 1.6, 1.4, .2, [0, 4.5, .85], undefined, 0); box('#111111', 1, 2, 1, [0, 9, 0]); },
  bir: () => bottle('#8a4a1a', 22, 3.2, '#d8b83a', '#f4e3b0'),
  'botol-miras': () => bottle('#3a7a3a', 26, 3.5, '#c0c8d0', '#f4f0e0'),
  anggur: () => bottle('#5a1a2a', 26, 3.4, '#2a1a1a', '#f4e3c8'),
  // --- minuman
  kopi: () => cup('#ffffff', 3.6, 8, '#6a3a1a'),
  'kopi-susu': () => cup('#f4e3c8', 3.6, 8, '#c08a5a'),
  'teh-manis': () => { cup('#ffffff', 3.4, 10, '#c86a1a', false); },
  'air-putih': () => { S(G.taper(1.12), glass(), [3.3, 10, 3.3], [0, 5, 0]); cyl(glass('#7cc8ff', .55), 3.1, 7, [0, .3, 0], undefined, 0); },
  gelas: () => M['air-putih'](),
  'botol-air': () => bottle('#7cc8ff', 20, 3.4, '#3a7ae0', '#ffffff', glass('#a8dcff', .6)),
  'botol-olahraga': () => bottle('#3cc47a', 20, 3.6, '#2a2d33'),
  soda: () => { cyl('#e0343c', 3.2, 11); cyl('#d0d8e0', 3.0, .8, [0, 11, 0]); cyl('#ffffff', 3.25, 2, [0, 4.5, 0], undefined, 0); },
  'minuman-energi': () => { cyl('#2a2d33', 2.8, 14); cyl('#9cff3c', 2.85, 3, [0, 5, 0], undefined, 0); cyl('#d0d8e0', 2.6, .8, [0, 14, 0]); },
  boba: () => { S(G.taper(1.15), glass('#f4d8b0', .75), [3.6, 13, 3.6], [0, 6.5, 0]); for (let k = 0; k < 9; k++) ball('#3a2418', .7, .7, .7, [Math.cos(k) * 2, 1.2, Math.sin(k) * 2], [0, 0, 0], 0); ball('#ffffff', 3.9, 1.2, 3.9, [0, 13, 0]); cyl('#ff6b9a', .4, 8, [1, 15, 0], [0, 0, .25]); },
  susu: () => { box('#ffffff', 7, 15, 7); box('#3a7ae0', 7.1, 5, 7.1, [0, 4, 0], undefined, 0); S(G.cone(4), '#ffffff', [5, 4, 5], [0, 17, 0], [0, Math.PI / 4, 0]); },
  'jus-buah': () => { S(G.taper(1.12), glass('#ffffff', .4), [3.3, 11, 3.3], [0, 5.5, 0]); cyl('#ff9d3a', 3.1, 8, [0, .3, 0], undefined, 0); cyl('#3cc47a', .3, 8, [1, 9, 0], [0, 0, .25]); },
  'teh-hijau': () => cup('#ffffff', 3.6, 7, '#8ab84a'),
  // --- makanan
  apel: () => { ball('#e8343c', 4, 3.7, 4, [0, 3.6, 0]); cyl('#6a4a2a', .3, 1.8, [0, 7, 0]); leaf('#3cc47a', 1.6, [1.3, 7.6, 0], -1); },
  pisang: () => { for (let k = 0; k < 3; k++) S(G.torus(Math.PI * .7, .28), '#ffd93a', [7, 7, 7 * 1.1], [0, 8, -1.5 + k * 1.5], [0, 0, Math.PI * 1.15 + k * .1]); },
  wortel: () => { S(G.cone(16), '#ff8a1f', [1.6, 13, 1.6], [0, 1.5, 0], [0, 0, Math.PI / 2 - .2]); for (let k = 0; k < 3; k++) leaf('#3cc47a', 2, [7, 2.5 + k * .5, 0], -1.2 + k * .5); },
  brokoli: () => { cyl('#9fd07a', 1.3, 5); for (let k = 0; k < 6; k++) ball('#3ca04a', 2.6, 2.4, 2.6, [Math.cos(k) * 2, 6.5 + (k % 2), Math.sin(k) * 2]); ball('#48b85a', 2.8, 2.6, 2.8, [0, 8, 0]); },
  bayam: () => { for (let k = 0; k < 6; k++) leaf('#2e9a4a', 4, [Math.cos(k) * 1.5, 4, Math.sin(k) * 1.5], -.6 + k * .25); },
  tomat: () => { ball('#ff3a2a', 3.8, 3.2, 3.8, [0, 3.2, 0]); for (let k = 0; k < 5; k++) leaf('#3cc47a', 1, [Math.cos(k * 1.26) * .8, 6.4, Math.sin(k * 1.26) * .8], Math.PI / 2); },
  semangka: () => { const g = new THREE.CylinderGeometry(1, 1, 1, 24, 1, false, 0, Math.PI * .5); S(g, '#ff4d5a', [9, 2.5, 9], [0, 1.25, 0], [Math.PI / 2, 0, 0]); },
  'anggur-buah': () => { for (let y = 0; y < 4; y++) for (let k = 0; k < 4 - y; k++) ball('#8a4ac8', 1.4, 1.4, 1.4, [(k - (3 - y) / 2) * 2.3, 9 - y * 2.2, (k % 2) * .8]); cyl('#6a4a2a', .3, 2, [0, 10, 0]); },
  stroberi: () => { S(G.cone(16), '#ff3a4a', [2.6, 5, 2.6], [0, 2.5, 0], [Math.PI, 0, 0]); leaf('#3cc47a', 1.2, [0, 5.2, 0], Math.PI / 2); },
  pepaya: () => { ball('#ff9d3a', 4, 7, 4, [0, 7, 0]); },
  alpukat: () => { ball('#5a8a2a', 4, 5.5, 3.6, [0, 5.5, 0]); },
  'keranjang-buah': () => { bowl(9, '#c8904a'); ball('#e8343c', 3, 3, 3, [-3, 6, 0]); ball('#ff9d3a', 3, 3, 3, [3, 6, 1]); ball('#3cc47a', 2.8, 2.8, 2.8, [0, 6.5, -2]); S(G.torus(Math.PI * .7, .25), '#ffd93a', [5, 5, 5], [0, 7, 2], [0, 0, Math.PI * 1.15]); },
  burger: () => { ball('#e8a04a', 5.5, 2.6, 5.5, [0, 6.5, 0]); cyl('#5a2e1a', 5.4, 1.6, [0, 3.2, 0]); cyl('#ffcc3a', 5.6, .4, [0, 4.8, 0], undefined, 0); cyl('#5cc84a', 5.8, .4, [0, 3, 0], undefined, 0); cyl('#e8a04a', 5.3, 2.4, [0, 0, 0]); for (let k = 0; k < 6; k++) ball('#fff6d8', .4, .25, .2, [Math.cos(k) * 3, 8.5, Math.sin(k) * 3], [0, 0, 0], 0); },
  'junk-food': () => M.burger(),
  donat: () => { S(G.torus(Math.PI * 2, .45), '#e8a04a', [4, 4, 4], [0, 1.8, 0], [Math.PI / 2, 0, 0]); S(G.torus(Math.PI * 2, .42), '#ff7ab0', [4, 4, 3.2], [0, 2.6, 0], [Math.PI / 2, 0, 0], 0); },
  kue: () => { cyl('#fff0d8', 6, 4); cyl('#ff9fbf', 6.1, 1.2, [0, 4, 0]); cyl('#fff0d8', 4.5, 3, [0, 5.2, 0]); cyl('#ff9fbf', 4.6, 1, [0, 8.2, 0]); ball('#e8343c', 1, 1, 1, [0, 9.8, 0]); },
  pizza: () => { const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1, false, 0, Math.PI * .4); S(g, '#ffcc4a', [10, 1.2, 10], [0, .6, 0]); for (let k = 0; k < 3; k++) cyl('#e0343c', 1, .4, [Math.sin(.4 + k * .35) * 6, 1.1, Math.cos(.4 + k * .35) * 6], undefined, 0); },
  'es-krim': () => { S(G.cone(16), '#e8b06a', [2.2, 8, 2.2], [0, 4, 0], [Math.PI, 0, 0]); ball('#ff9fbf', 2.8, 2.5, 2.8, [0, 9, 0]); ball('#fff6e0', 2.4, 2.2, 2.4, [0, 11.5, 0]); },
  lolipop: () => { cyl('#ffffff', .3, 9); S(G.cyl(28), '#ff5a8a', [3.5, 1, 3.5], [0, 11, 0], [Math.PI / 2, 0, 0]); },
  permen: () => { ball('#ff5a8a', 2, 1.6, 1.6, [0, 1.6, 0]); for (const sx of [-1, 1]) S(G.cone(8), '#ff5a8a', [1.2, 1.4, 1.2], [sx * 2.6, 1.6, 0], [0, 0, sx * Math.PI / 2]); },
  cokelat: () => { box('#6a3a1a', 7, 1, 12); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) box('#7a4a2a', 3, .5, 2.6, [-1.6 + i * 3.2, 1, -4.4 + j * 2.9], undefined, 0); box('#e8343c', 7.2, 1.2, 4, [0, 0, 4.5], undefined, 0); },
  gula: () => { cyl(glass(), 4, 10); cyl('#ffffff', 3.8, 7, [0, .2, 0], undefined, 0); cyl('#ff9d3a', 4.2, 1.2, [0, 10, 0]); },
  garam: () => { cyl(glass(), 2.5, 8); cyl('#ffffff', 2.3, 6, [0, .2, 0], undefined, 0); ball('#c0c8d0', 2.5, 1.5, 2.5, [0, 8, 0]); },
  madu: () => { cyl('#ffb31f', 4, 8); cyl('#f4d8a0', 4.2, 1.5, [0, 8, 0]); },
  'mie-instan': () => { S(G.taper(1.25), '#ffffff', [4, 9, 4], [0, 4.5, 0]); cyl('#e8343c', 5.05, 3, [0, 3, 0], undefined, 0); },
  nasi: () => { bowl(6, '#ffffff'); ball('#ffffff', 5.5, 3, 5.5, [0, 4.5, 0]); },
  roti: () => { box('#d8904a', 12, 6, 7); ball('#e8a05a', 6, 2.5, 3.6, [0, 6, 0]); },
  telur: () => { ball('#fff6e8', 2.6, 3.4, 2.6, [0, 3.4, 0]); },
  ikan: () => { plate(10); ball('#9fb8d8', 7, 2.4, 2.6, [0, 3, 0]); S(G.cone(4), '#9fb8d8', [2.4, 3, .6], [8, 3, 0], [0, 0, Math.PI / 2]); },
  'ayam-goreng': () => { plate(9); ball('#c8782a', 4, 3, 3, [0, 3.5, 0]); cyl('#fff6e0', .8, 4, [3.5, 3.5, 0], [0, 0, Math.PI / 2]); },
  gorengan: () => { plate(9); for (let k = 0; k < 3; k++) ball('#d8902a', 2.8, 1.6, 2, [-3 + k * 3, 2.5, (k % 2) * 2]); },
  'kentang-goreng': () => { S(G.taper(1.2), '#e0343c', [3.5, 8, 2.4], [0, 4, 0]); for (let k = 0; k < 8; k++) box('#ffd34a', .7, 6, .7, [-2.4 + k * .7, 6, (k % 3) - 1], [0, 0, (k % 3 - 1) * .15]); },
  sosis: () => { S(G.capsule(), '#c8503a', [1.4, 5, 1.4], [0, 1.4, 0], [0, 0, Math.PI / 2]); },
  salad: () => { bowl(7, '#ffffff'); for (let k = 0; k < 7; k++) ball(['#5cc84a', '#3ca04a', '#ff3a2a'][k % 3], 2, 1.4, 2, [Math.cos(k) * 3, 5, Math.sin(k) * 3]); },
  tempe: () => { box('#e8c88a', 10, 2, 6); },
  tahu: () => { box('#fff4d0', 6, 4, 6); },
  kacang: () => { bowl(5, '#c8904a'); for (let k = 0; k < 6; k++) ball('#d8a86a', 1.2, .9, .9, [Math.cos(k) * 2, 3.5, Math.sin(k) * 2]); },
  martabak: () => M.pizza(),
  oatmeal: () => { bowl(6, '#ffffff'); cyl('#f4e0b0', 5.6, .5, [0, 3.8, 0], undefined, 0); for (let k = 0; k < 4; k++) ball('#e8343c', .7, .7, .7, [Math.cos(k * 1.6) * 2.5, 4.5, Math.sin(k * 1.6) * 2.5]); },
  yogurt: () => { S(G.taper(1.15), '#ffffff', [3.2, 7, 3.2], [0, 3.5, 0]); cyl('#ff9fbf', 3.7, .4, [0, 7, 0]); },
  // --- obat & alat medis
  pil: () => { S(G.capsule(), '#ff4d6a', [.9, 1.2, .9], [-.7, 1, 0], [0, 0, Math.PI / 2]); S(G.capsule(), '#ffffff', [.9, 1.2, .9], [.7, 1, 0], [0, 0, Math.PI / 2]); },
  obat: () => M['botol-obat'](),
  vitamin: () => M['botol-obat'](),
  'botol-obat': () => { cyl(glass('#ff9d3a', .8), 3, 7); cyl('#ffffff', 3.1, 2, [0, 7, 0]); cyl('#ffffff', 3.05, 3, [0, 1.8, 0], undefined, 0); },
  sirup: () => bottle('#8a3a1a', 13, 2.8, '#ffffff', '#ffffff'),
  'strip-obat': () => { box('#d0d8e0', 6, .4, 10); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) ball('#ffffff', .9, .5, .9, [-1.4 + i * 2.8, .5, -3.4 + j * 2.3]); },
  suntik: () => { cyl(glass('#dff4ff', .7), .9, 7, [0, 1, 0], [0, 0, Math.PI / 2]); cyl('#7cc8ff', .8, 4, [-1, 1, 0], [0, 0, Math.PI / 2], 0); cyl('#ffffff', .3, 3, [-5, 1, 0], [0, 0, Math.PI / 2]); cyl('#ffffff', 1.1, .3, [-6.5, 1, 0], [0, 0, Math.PI / 2]); cyl('#c0c8d0', .1, 3, [5, 1, 0], [0, 0, Math.PI / 2], 0); },
  vaksin: () => { cyl(glass('#dff4ff', .8), 1.6, 4); cyl('#ff9d3a', 1.7, 1, [0, 4, 0]); },
  termometer: () => { box('#ffffff', 1.4, 10, .8); ball('#ff3a3a', .6, .6, .6, [0, .6, 0], [0, 0, 0], 0); box('#ff3a3a', .3, 6, .1, [0, 1, .45], undefined, 0); },
  stetoskop: () => { S(G.torus(Math.PI * 1.4, .08), '#2c3e50', [6, 7, 6], [0, 7, 0], [0, 0, -Math.PI * .2]); cyl('#c0c8d0', 2, .8, [0, 0, 3]); },
  tensimeter: () => { box('#2c3e50', 8, 4, 6); cyl('#ffffff', 2.3, .4, [0, 3, 3.2], [Math.PI / 2, 0, 0]); box('#3a7ae0', 6, 3, 1, [6, 0, 0]); },
  glukometer: () => { box('#5b7cfa', 4, 7, 1.6); box('#bff0d0', 3, 2.4, .2, [0, 3.8, .85], undefined, 0); },
  'pena-insulin': () => { cyl('#5b7cfa', .9, 12, [0, 1, 0], [0, 0, Math.PI / 2]); cyl('#ffffff', 1, 3, [-5, 1, 0], [0, 0, Math.PI / 2]); },
  inhaler: () => { box('#5cc8ff', 3, 8, 2.4); box('#ffffff', 3, 2.4, 3.6, [0, 0, 2]); },
  masker: () => { const g = new THREE.SphereGeometry(1, 20, 12, Math.PI * .65, Math.PI * .7, Math.PI * .3, Math.PI * .4); S(g, '#a8dcff', [8, 7, 6], [0, 5, -4], [0, 0, 0], .002); },
  'sarung-tangan': () => { box('#a8dcff', 5, 2, 9); },
  perban: () => { cyl('#ffffff', 3.5, 4, [0, 3.5, 0], [Math.PI / 2, 0, 0]); },
  plester: () => { box('#f0c8a0', 8, .3, 2.4); box('#ffffff', 2.4, .4, 2.2, [0, .1, 0], undefined, 0); },
  infus: () => { cyl('#c0c8d0', .8, 170); cyl('#c0c8d0', 25, 1, [0, 0, 0], undefined, 0); S(G.rbox(.3), glass('#dff4ff', .75), [10, 16, 3], [6, 150, 0]); cyl('#d8e8f0', .3, 70, [6, 75, 0], undefined, 0); },
  'tabung-oksigen': () => { cyl('#3cc47a', 11, 70); ball('#3cc47a', 11, 6, 11, [0, 70, 0]); cyl('#c0c8d0', 2, 8, [0, 74, 0]); cyl('#ffffff', 3, 1.5, [3, 80, 0], [Math.PI / 2, 0, 0]); },
  'monitor-ekg': () => { cyl('#8a8f99', 1.5, 90); box('#2a2d33', 40, 30, 8, [0, 90, 0]); const t = canvasTex('ekg3d', 256, 160, g => { g.fillStyle = '#0a1a14'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#3cff8a'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x < 256; x += 4) { const k = x % 64; const y = 80 - (k > 26 && k < 30 ? 55 : k > 30 && k < 34 ? -25 : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }); const sc = new THREE.Mesh(G.plane(), new THREE.MeshBasicMaterial({ map: t })); sc.scale.set(34 * CM, 24 * CM, 1); sc.position.set(0, 105 * CM, 4.2 * CM); GR.add(sc); for (const sx of [-1, 1]) cyl('#2a2d33', 3, 2, [sx * 12, 0, 0]); },
  'kursi-roda': () => { box('#3a7ae0', 45, 6, 42, [0, 45, 0]); box('#3a7ae0', 45, 40, 5, [0, 50, -20]); for (const sx of [-1, 1]) { wheel(28, 4, [sx * 26, 30, -4]); wheel(8, 3, [sx * 20, 8, 22]); } },
  tongkat: () => { cyl('#8a5a32', 1.4, 85); S(G.torus(Math.PI, .25), '#8a5a32', [6, 6, 6], [6, 85, 0], [0, 0, 0]); },
  timbangan: () => { box('#e8ecf0', 30, 5, 30); box('#2a2d33', 10, .4, 5, [0, 5, 10], undefined, 0); box('#3cff8a', 7, .5, 3, [0, 5.1, 10], undefined, 0); },
  'jam-alarm': () => { cyl('#ff4d6a', 6, 4, [0, 7, 0], [Math.PI / 2, 0, 0]); cyl('#ffffff', 5, .5, [0, 7, 2.1], [Math.PI / 2, 0, 0], 0); for (const sx of [-1, 1]) { ball('#c0c8d0', 2.4, 2, 2, [sx * 4, 13, 0]); cyl('#2a2d33', .4, 4, [sx * 4, 0, 0], [0, 0, sx * .3]); } box('#2a2d33', .4, 3.6, .2, [0, 7, 2.5], undefined, 0); box('#2a2d33', 2.6, .4, .2, [1.2, 8.6, 2.5], undefined, 0); },
  // --- kebersihan & rumah
  'sikat-gigi': () => { box('#3a7ae0', 1.2, 15, .9); box('#ffffff', 1.4, 3, 1.6, [0, 13, .6]); },
  'pasta-gigi': () => { S(G.capsule(), '#ffffff', [2, 8, 1.3], [0, 2, 0], [0, 0, Math.PI / 2]); cyl('#e8343c', 1.2, 2, [-6.6, 2, 0], [0, 0, Math.PI / 2]); },
  sabun: () => { box('#ff9fbf', 8, 3, 5); for (let k = 0; k < 3; k++) ball('#ffffff', 1, 1, 1, [-2 + k * 2, 4, 0], [0, 0, 0], .001); },
  'hand-sanitizer': () => { box(glass('#bff0ff', .8), 6, 11, 4); box('#ffffff', 2, 3, 2, [0, 11, 0]); box('#ffffff', 4, 1, 1.4, [1.5, 14, 0]); },
  handuk: () => { box('#5cc8ff', 18, 6, 12); box('#ffffff', 18.2, 1, 12.2, [0, 4, 0], undefined, 0); },
  hp: () => { box('#2a2d33', 7, 14.5, 1); const sc = new THREE.Mesh(G.plane(), shiny('#5cc8ff')); sc.scale.set(6 * CM, 12.5 * CM, 1); sc.position.set(0, 7.25 * CM, .56 * CM); GR.add(sc); },
  laptop: () => { box('#c0c8d0', 30, 1.5, 21); const sc = new THREE.Group(); GR.add(sc); sc.position.set(0, 1.5 * CM, -10 * CM); sc.rotation.x = -.25; S(G.rbox(.1), '#c0c8d0', [30, 20, 1], [0, 10, 0], [0, 0, 0], .0022, sc); const s2 = new THREE.Mesh(G.plane(), shiny('#7cc8ff')); s2.scale.set(27 * CM, 17 * CM, 1); s2.position.set(0, 10 * CM, .55 * CM); sc.add(s2); },
  tv: () => { box('#2a2d33', 100, 58, 5, [0, 50, 0]); const sc = new THREE.Mesh(G.plane(), shiny('#4a8ad8')); sc.scale.set(94 * CM, 52 * CM, 1); sc.position.set(0, 79 * CM, 2.6 * CM); GR.add(sc); box('#5a4a40', 120, 45, 40); },
  bantal: () => { box('#ffffff', 50, 12, 32); },
  kursi: () => { box('#c8904a', 42, 5, 40, [0, 42, 0]); box('#c8904a', 42, 40, 4, [0, 47, -18]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl('#a8743a', 2, 42, [sx * 18, 0, sz * 16]); },
  meja: () => { box('#c8904a', 80, 5, 50, [0, 70, 0]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl('#a8743a', 2.5, 70, [sx * 34, 0, sz * 20]); },
  kipas: () => { cyl('#ffffff', 12, 3); cyl('#ffffff', 2, 80); S(G.cyl(28), '#5cc8ff', [22, 5, 22], [0, 92, 0], [Math.PI / 2, 0, 0]); },
  sampah: () => { S(G.taper(1.15), '#3cae6a', [16, 40, 16], [0, 20, 0]); cyl('#2e8a52', 18, 4, [0, 40, 0]); },
  'kantong-plastik': () => { ball(glass('#ffffff', .8), 12, 14, 10, [0, 14, 0]); },
  tanaman: () => { S(G.taper(1.2), '#c8724a', [10, 18, 10], [0, 9, 0]); for (let k = 0; k < 7; k++) leaf(k % 2 ? '#4fb35a' : '#3c9a4a', 10, [Math.cos(k) * 4, 28, Math.sin(k) * 4], (k - 3) * .4); },
  pohon: () => { cyl('#8a5a3a', 6, 90); for (let k = 0; k < 4; k++) ball(k % 2 ? '#5cbf5a' : '#48a84e', 34, 30, 30, [Math.cos(k * 1.7) * 16, 110 + (k % 2) * 16, Math.sin(k * 1.7) * 12]); },
  // --- olahraga
  dumbel: () => { cyl('#8a8f99', 1.2, 22, [0, 4, 0], [0, 0, Math.PI / 2]); for (const sx of [-1, 1]) cyl('#2a2d33', 4, 4, [sx * 8, 4, 0], [0, 0, Math.PI / 2]); },
  barbel: () => M.dumbel(),
  'matras-yoga': () => { box('#8a6ad8', 60, 1, 180); cyl('#8a6ad8', 6, 60, [0, 6, -90], [0, 0, Math.PI / 2]); },
  'sepatu-lari': () => { box('#ff5a3a', 10, 8, 26); box('#ffffff', 11, 3, 27); },
  bola: () => { ball('#ffffff', 11, 11, 11, [0, 11, 0]); for (let k = 0; k < 3; k++) S(G.torus(Math.PI * 2, .06), '#e8343c', [11.1, 11.1, 11.1], [0, 11, 0], [k, k * .7, 0], 0); },
  'sepeda-statis': () => { box('#2a2d33', 70, 6, 30); cyl('#e8343c', 3, 70, [-10, 0, 0], [0, 0, .3]); box('#2a2d33', 20, 5, 12, [-20, 70, 0]); cyl('#8a8f99', 2, 40, [25, 30, 0]); wheel(18, 4, [20, 26, 0], '#e8343c'); },
  'tali-skipping': () => { S(G.torus(Math.PI, .03), '#ff5a8a', [30, 40, 30], [0, 42, 0], [0, 0, Math.PI]); for (const sx of [-1, 1]) cyl('#ffcc3a', 1.5, 12, [sx * 30, 36, 0]); },
  'jam-pintar': () => { S(G.torus(Math.PI * 2, .15), '#2a2d33', [3, 3, 4], [0, 3, 0]); box('#2a2d33', 3.5, 4, 1, [0, 6, 0]); },

  // --- tambahan
  sendok: () => { box('#c0c8d0', 1, .4, 12, [0, 0, -3]); ball('#c0c8d0', 2, .6, 2.6, [0, .3, 4]); },
  'kipas-tangan': () => { S(new THREE.CircleGeometry(1, 20, Math.PI * .2, Math.PI * .6), '#ff6b9a', [14, 14, 1], [0, 0, 0], [0, 0, -Math.PI / 2 + Math.PI * .0]); box('#a8743a', 1, 4, 1, [0, -4, 0]); },
  keripik: () => { box('#ffcc3d', 14, 18, 5); box('#e04848', 14.2, 5, 5.2, [0, 9, 0], undefined, 0); for (let k = 0; k < 3; k++) ball('#f4b84a', 2.5, .6, 2, [-3 + k * 3, 19, 0], [k, 0, .3]); },
  'minyak-jelantah': () => bottle('#c89a2a', 24, 4.5, '#e04848', undefined, glass('#e0b040', .75)),
  saus: () => bottle('#e04848', 18, 3.2, '#ffffff', '#ffffff'),
  jahe: () => { for (let k = 0; k < 4; k++) ball('#d8b070', 3 + k % 2, 2, 2.2, [-4 + k * 3, 2, (k % 2) * 2], [0, k, .4]); },
  p3k: () => { box('#ffffff', 24, 15, 9); box('#e04848', 3, 9, 1, [0, 3, 4.6], undefined, 0); box('#e04848', 9, 3, 1, [0, 6, 4.6], undefined, 0); box('#c0c8d0', 8, 1.5, 3, [0, 15, 0]); },
  'ranjang-rs': () => { box('#e8eef4', 190, 12, 90, [0, 55, 0]); box('#ffffff', 180, 12, 84, [0, 67, 0]); box('#8fc8e8', 100, 6, 88, [30, 77, 0]); box('#ffffff', 36, 10, 56, [-70, 79, 0]); box('#cfd8e0', 6, 60, 90, [-95, 60, 0]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl('#9aa4ae', 2, 50, [sx * 85, 5, sz * 38]); ball('#2a2d33', 4, 4, 4, [sx * 85, 4, sz * 38]); } },
  mikroskop: () => { box('#2a2d33', 14, 3, 16); cyl('#ffffff', 2, 22, [0, 0, -5], [-.15, 0, 0]); box('#2a2d33', 10, 1.5, 10, [0, 9, 0]); cyl('#ffffff', 2.4, 14, [0, 22, 1], [.35, 0, 0]); cyl('#2a2d33', 1.6, 4, [0, 30, 4], [.35, 0, 0]); },
  'tabung-reaksi': () => { box('#c8904a', 18, 2, 6); for (let k = 0; k < 4; k++) { cyl(glass(), 1.3, 12, [-6 + k * 4, 1, 0]); cyl(['#5cc8ff', '#3cc47a', '#ff6b9a', '#ffcc3d'][k], 1.2, 5, [-6 + k * 4, 1, 0], undefined, 0); } },
  kacamata: () => { for (const sx of [-1, 1]) S(G.torus(Math.PI * 2, .14), '#2a2d33', [3, 2.4, 3], [sx * 3.6, 3, 0]); box('#2a2d33', 2, .6, .6, [0, 3.3, 0]); },
  meteran: () => { cyl('#ffcc3d', 4, 2.5, [0, 4, 0], [Math.PI / 2, 0, 0]); box('#ffe680', 14, .4, 2, [9, .5, 0]); },
  kasur: () => { box('#c8904a', 100, 25, 200, [0, 0, 0]); box('#ffffff', 96, 15, 190, [0, 25, 0]); box('#8fb8ff', 98, 6, 110, [0, 39, 40]); box('#ffffff', 50, 10, 30, [0, 41, -75]); },
  sofa: () => { box('#5b7cfa', 160, 30, 70, [0, 10, 0]); box('#5b7cfa', 160, 45, 18, [0, 25, -26]); for (const sx of [-1, 1]) box('#4a6ae0', 18, 40, 70, [sx * 80, 10, 0]); for (const sx of [-1, 1]) box('#7a96ff', 60, 10, 50, [sx * 35, 40, 4]); },
  lampu: () => { cyl('#5a4a40', 6, 2); cyl('#5a4a40', 1, 28, [0, 2, 0]); S(G.taper(.6), '#f4d58a', [10, 14, 10], [0, 34, 0]); },
  wastafel: () => { cyl('#ffffff', 7, 70); ball('#ffffff', 24, 8, 18, [0, 76, 0]); ball('#bfe6ff', 18, 3, 13, [0, 82, 2], [0, 0, 0], 0); cyl('#c0c8d0', 1.4, 14, [0, 80, -14]); box('#c0c8d0', 2, 2, 8, [0, 92, -10]); },
  toilet: () => { box('#ffffff', 36, 40, 18, [0, 35, -24]); S(G.taper(.8), '#ffffff', [17, 38, 20], [0, 19, 0]); ball('#ffffff', 19, 4, 23, [0, 40, 3]); ball('#bfe6ff', 13, 1, 16, [0, 42, 3], [0, 0, 0], 0); box('#c0c8d0', 5, 1.5, 1.5, [10, 70, -15]); },
  tikus: () => { ball('#9aa4ae', 6, 4.5, 9, [0, 4.5, 0]); ball('#9aa4ae', 3, 3, 4, [0, 6, 9]); for (const sx of [-1, 1]) ball('#ffb0c0', 1.8, 1.8, .6, [sx * 2.4, 9, 7]); ball('#2a2d33', .7, .7, .7, [0, 6.5, 13]); S(G.torus(Math.PI, .1), '#ffb0c0', [8, 8, 8], [0, 3, -12], [Math.PI / 2, 0, 0]); },
  kucing: () => { ball('#ff9a3d', 12, 10, 18, [0, 14, 0]); ball('#ff9a3d', 9, 8.5, 8, [0, 26, 14]); for (const sx of [-1, 1]) { S(G.cone(8), '#ff9a3d', [3, 5, 2], [sx * 5, 35, 14]); ball('#2a2d33', 1.2, 1.8, .6, [sx * 3.5, 27, 21.6], [0, 0, 0], 0); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl('#ff9a3d', 2.4, 8, [sx * 6, 0, sz * 9]); cyl('#ff9a3d', 2, 20, [0, 18, -20], [-.9, 0, 0]); },
  pabrik: () => { box('#b8b0a0', 160, 70, 80); for (let k = 0; k < 3; k++) S(G.rbox(.1), '#9a8f80', [50, 26, 80], [-55 + k * 55, 80, 0], [0, 0, .45]); cyl('#8a5a4a', 9, 110, [55, 70, -20]); for (let k = 0; k < 3; k++) ball('#d0d0d0', 14 + k * 4, 10 + k * 3, 12, [55 + k * 8, 190 + k * 18, -20]); for (let k = 0; k < 4; k++) box('#7fb8e0', 18, 14, 1, [-60 + k * 38, 30, 40.5], undefined, 0); },
  knalpot: () => { cyl('#8a8f99', 4, 40, [0, 8, 0], [0, 0, Math.PI / 2]); cyl('#5a6070', 5, 10, [-22, 8, 0], [0, 0, Math.PI / 2]); for (let k = 0; k < 3; k++) ball('#b8b8b8', 4 + k * 2, 3 + k * 2, 4 + k * 2, [26 + k * 8, 10 + k * 3, 0]); },

  setrika: () => { S(G.sphere(16), '#e04848', [6, 4, 11], [0, 4, 0]); box('#c0c8d0', 12, 1.2, 20, [0, 0, 0]); S(G.torus(Math.PI, .25), '#2a2d33', [5, 5, 5], [0, 7, 0], [0, Math.PI / 2, 0]); },
  wajan: () => { const g = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, Math.PI * .6, Math.PI * .4); S(g, '#3a3f4a', [12, 6, 12], [0, 6, 0]); cyl('#2a1a10', 1, 16, [15, 5, 0], [0, 0, Math.PI / 2]); for (let k = 0; k < 4; k++) ball(['#3cc47a', '#e04848', '#ffcc3d'][k % 3], 1.8, 1, 1.8, [Math.cos(k * 1.6) * 4, 2.5, Math.sin(k * 1.6) * 4]); },
  remote: () => { box('#2a2d33', 4, 1.5, 14); for (let k = 0; k < 3; k++) box(['#e04848', '#5cc8ff', '#ffffff'][k], 1.2, .4, 1.2, [0, 1.5, 4 - k * 3], undefined, 0); },
  piring: () => { S(G.taper(1.25), '#ffffff', [9, 1.2, 9], [0, .6, 0]); },
  pensil: () => { cyl('#ffcc3d', .5, 14, [0, .5, 0], [0, 0, Math.PI / 2]); S(G.cone(8), '#f4d8b0', [.5, 1.6, .5], [7.8, .5, 0], [0, 0, -Math.PI / 2], 0); },
  spons: () => { box('#ffcc3d', 9, 4, 6); box('#3cc47a', 9.1, 1.2, 6.1, [0, 4, 0], undefined, 0); },
  gembor: () => { cyl('#3cc47a', 7, 14, [0, 0, 0]); cyl('#3cc47a', 1, 16, [10, 10, 0], [0, 0, -1]); S(G.torus(Math.PI, .2), '#3cc47a', [6, 6, 6], [-3, 14, 0], [0, 0, 0]); },
  // --- kendaraan
  ambulans: () => { box('#ffffff', 180, 110, 90, [0, 25, 0]); box('#ffffff', 60, 70, 88, [140, 25, 0]); box('#9fd8ff', 40, 30, 89, [145, 60, 0], undefined, 0); box('#e8343c', 182, 12, 91, [0, 60, 0], undefined, 0); box('#e8343c', 12, 40, 2, [0, 80, 46], undefined, 0); box('#e8343c', 40, 12, 2, [0, 94, 46], undefined, 0); box('#3a7ae0', 30, 10, 20, [20, 135, 0]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheel(22, 14, [sx * 70 + 30, 22, sz * 42]); },
};
/** ukuran tampil (lebar/tinggi kira-kira, satuan dunia) setelah dibesarkan; benda kecil dibesarkan supaya terbaca */
export const BIG = new Set(['ranjang-rs', 'kasur', 'sofa', 'wastafel', 'toilet', 'pabrik', 'kucing', 'kursi-roda', 'tabung-oksigen', 'monitor-ekg', 'infus', 'tongkat', 'timbangan', 'tv', 'kursi', 'meja', 'kipas', 'sampah', 'tanaman', 'pohon', 'matras-yoga', 'sepeda-statis', 'ambulans', 'bola', 'kantong-plastik', 'tali-skipping']);
export function hasProp3D(id: string) { return !!M[id]; }
/** bangun benda; exag = pembesaran kartun untuk benda kecil */
export function makeProp3D(id: string, fallback?: (g: CanvasRenderingContext2D) => void): THREE.Group {
  const g = new THREE.Group(); GR = g;
  if (M[id]) M[id]();
  else {
    // kartu tebal (papercraft) dari gambar 2D
    const t = fallback ? canvasTex('pc-' + id, 256, 256, fallback) : null; const w = 22, h = 22;
    S(G.rbox(.05), '#ffffff', [w, h, 1.2], [0, h / 2, 0]);
    if (t) { const f = new THREE.Mesh(G.plane(), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05 })); f.scale.set(w * CM, h * CM, 1); f.position.set(0, h / 2 * CM, .65 * CM); g.add(f); }
    S(G.rbox(.2), '#c8904a', [10, 1.6, 6], [0, .8, 0]); g.userData.card = true;
  }
  g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.name !== 'outline') { m.castShadow = true; } });
  void basic; return g;
}
/** kotak batas benda (satuan dunia) */
export function sizeOf3D(g: THREE.Object3D): THREE.Vector3 { const b = new THREE.Box3().setFromObject(g); return b.getSize(new THREE.Vector3()); }
