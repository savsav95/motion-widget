/**
 * 3D Sinematik — jenis jalan: tanah/trotoar/aspal, deretan seberang, hiasan, lalu lintas.
 * Bangunan depan berdiri di z ≤ 0; ruang luar = z dari walk[0] sampai walk[1].
 */
import { THREE, mat, glowMat, texMat, T, box, rb, cyl, sph, M, PLN, group, pick, floorPlane, signBoard } from './kit';
import { FURN } from './furniture';
import type { World, Mover } from './world';
import type { SpotAct } from './buildings';
import { BUILDINGS } from './buildings';
import { moreStreets } from './streets2';

export interface StreetCtx { L: number; R: () => number; xmin: number; xmax: number; opp?: string[] }
export interface StreetDef {
  name: string; words: string[]; walk: [number, number]; front?: number; gap?: number; /** tinggi maksimum kamera luar (gang beratap rendah) */ camY?: number;
  spots: Record<string, { x: number; z: number; face: number; act?: SpotAct; y?: number; seat?: number }>;
  /** jenis bangunan pengisi default */ fill: string[];
  build(W: World, c: StreetCtx): void;
}

export const flat = (W: World, m: THREE.Material, w: number, d: number, x: number, y: number, z: number) => floorPlane(m, w, d, x, y, z, W.scene);
export function slab(W: World, m: THREE.Material, w: number, d: number, z: number, top = 0, th = .12) { return M(new THREE.BoxGeometry(1, 1, 1), m, [w, th, d], [0, top - th / 2, z], W.scene); }
export function wet(W: World, m: THREE.MeshStandardMaterial) { W.wetMats.push(m); return m; }
/** aspal + marka */
export function road(W: World, L: number, z0: number, z1: number, o: { center?: 'dash' | 'double' | 'median'; edge?: boolean } = {}) {
  const m = wet(W, texMat(T.asphalt(), .82, [L / 6, (z1 - z0) / 6]) as THREE.MeshStandardMaterial); flat(W, m, L * 2, z1 - z0, 0, -.12, (z0 + z1) / 2);
  const zc = (z0 + z1) / 2;
  if (o.center === 'dash') for (let x = -L; x < L; x += 2.4) flat(W, mat('#f0f0ea', .6), 1.2, .1, x, -.116, zc);
  if (o.center === 'double') for (const s of [-1, 1]) flat(W, mat('#e8b828', .6), L * 2, .07, 0, -.116, zc + s * .07);
  if (o.edge !== false) for (const z of [z0 + .3, z1 - .3]) flat(W, mat('#f0f0ea', .6), L * 2, .08, 0, -.116, z);
}
export function kerb(W: World, L: number, z: number) { M(new THREE.BoxGeometry(1, 1, 1), mat('#d8d2c6', .8), [L * 2, .14, .12], [0, -.05, z], W.scene); }
/** deretan gedung seberang (fasad menghadap ke −z) */
export function oppRow(W: World, z: number, c: { L: number; R: () => number }, kinds: ('shop' | 'tower' | 'house' | 'mixed')[]) {
  const R = c.R; let x = -c.L;
  while (x < c.L) {
    const kind = pick(R, kinds); const w = kind === 'tower' ? 5 + R() * 2 : kind === 'house' ? 4.4 : 4 + R() * 1.6; const g = group(W.scene, x + w / 2, 0, z, Math.PI);
    if (kind === 'house') { const def = BUILDINGS.rumah; def.facade({ g, E: W, w: 4.2, sign: '', signCol: '#000', col: pick(R, def.cols!), R, interior: false, doorX: (R() - .5) * 1.4, leafOut: () => {} }); box(mat('#8a7a6a', .9), [4.2, 1.95, 4.6], [0, .975, -2.4], g); }
    else if (kind === 'tower') { const fl = 4 + Math.floor(R() * 4), FH = 1.7, H = fl * FH; const col = pick(R, ['#7aa8c8', '#8ab8b0', '#a8b8c8', '#c8b8a0']);
      box(mat(col, .3, .4), [w, H, 3], [0, H / 2, -1.5], g); for (let f = 0; f < fl; f++) { box(mat('#e8eaec', .6), [w + .04, .1, 3.04], [0, f * FH + .02, -1.5], g); for (let k = 0; k < Math.round(w / .8); k++) { const on = R() > .55; const gm = on ? glowMat(W, '#ffe8b8', '#ffdca0', .25) : mat('#2a3a4a', .1, .5); box(gm, [w / Math.round(w / .8) - .12, FH - .4, .02], [-w / 2 + (k + .5) * w / Math.round(w / .8), f * FH + FH / 2 + .1, .01], g); } } }
    else { const fl = 2 + Math.floor(R() * 2), H = fl * 1.7; const col = pick(R, ['#7fb8b0', '#e8a87c', '#f2e2b8', '#6fa8c0', '#e8c8a0', '#b8a0c8', '#d88a8a', '#a8c890']);
      box(texMat(T.plaster(col), .9), [w, H, 3], [0, H / 2, -1.5], g); box(mat('#f2efe8', .8), [w + .1, .14, .3], [0, H + .05, 0], g); box(mat('#b8583a', .85), [w + .2, .12, 3.2], [0, H + .3, -1.5], g, [-.12, 0, 0]);
      const n = Math.round(w / 1.2); for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) { const wx = -w / 2 + (k + .5) * w / n, wy = f * 1.7 + 1.0;
        if (f === 0 && k === Math.floor(n / 2)) { box(mat('#3a2a22'), [.7, 1.4, .05], [wx, .7, .02], g); continue; }
        box('#26303a', [.66, .86, .05], [wx, wy, .02], g); const on = R() > .55; const gm = on ? glowMat(W, '#ffe2a8', '#ffcf80', .3) : mat('#8fb4c8', .1, .3); box(gm, [.58, .78, .02], [wx, wy, .05], g);
        if (f === 0) box(mat(R() > .5 ? '#d8604a' : '#3a6a8a', .8), [.8, .06, .4], [wx, wy + .52, .22], g, [-.25, 0, 0]); }
      if (R() > .4) { const sg = pick(R, ['SALON', 'TOKO BANGUNAN', 'BUTIK', 'KLINIK', 'WARNET', 'MIE AYAM', 'BAKSO', 'TOKO KUE', 'SEMBAKO', 'SERVIS AC']); signBoard(W, g, sg, pick(R, ['#c83a3a', '#2a5ab8', '#2a8a4a', '#a8601a']), '#ffffff', [w * .6, .3, .06], [0, 1.72, .08]); } }
    x += w + (kind === 'house' ? .5 : 0);
  }
}
/** lalu lintas: kendaraan melintas berulang (deterministik terhadap waktu) */
export function traffic(W: World, L: number, lanes: { z: number; dir: number; n: number; y?: number }[], R: () => number) {
  for (const ln of lanes) for (let i = 0; i < ln.n; i++) {
    const o = group(W.scene, 0, ln.y ?? -.12, ln.z, ln.dir > 0 ? 0 : Math.PI); const kind = R(); const wheels: THREE.Object3D[] = [];
    if (kind < .55) FURN.car(o, W, { col: pick(R, ['#e8e8ea', '#c83a3a', '#2a5ab8', '#1a1a1e', '#e8c030', '#3a8a5a', '#8a8f98']) });
    else { const m = group(o, 0, 0, 0); FURN.motorbike(m, W, { col: pick(R, ['#c83a3a', '#2a6ac8', '#1a1a1a', '#f4f4f4']) }); const rider = group(o, 0, 0, 0); rb(pick(R, ['#2a8a5a', '#c84a3a', '#3a3a8a', '#e8a030']), [.2, .3, .16], [-.05, .82, 0], rider); sph(pick(R, ['#f4f4f4', '#c83a3a', '#1a1a1a']), [.1, .1, .1], [-.03, 1.08, 0], rider); }
    o.traverse(q => { const mm = q as THREE.Mesh; if (mm.isMesh && (mm.geometry as any).type === 'TorusGeometry') wheels.push(q); });
    const mv: Mover = { o, z: ln.z, speed: 2.2 + R() * 1.6, off: R() * L * 2 + i * L * 2 / ln.n, span: L * 2, dir: ln.dir, wheels }; W.movers.push(mv);
  }
}
export const treesAlong = (W: World, xs: number[], z: number, name = 'round-tree', h = 1) => xs.forEach((x, i) => FURN[name](group(W.scene, x, 0, z), W, { seed: i * 7 + 3, h }));
export function obstAt(W: World, x: number, z: number, r = .2, h = 3) { W.obst.push(new THREE.Box3(new THREE.Vector3(x - r, 0, z - r), new THREE.Vector3(x + r, h, z + r))); }

export const STREETS: Record<string, StreetDef> = {
  // jalan pertokoan kota: trotoar lebar, jalan 2 lajur, deretan ruko seberang
  kota: { name: 'jalan pertokoan', words: ['jalan', 'trotoar', 'luar', 'kota', 'pinggir jalan'], walk: [.22, 10.6], front: 1.0, fill: ['laundry', 'apotek', 'fotokopi', 'toko-hp', 'warung-makan', 'pangkas', 'toko-roti', 'bengkel'],
    spots: { trotoar: { x: 1.5, z: 1.35, face: .4, act: 'look' }, 'tepi-jalan': { x: 2.2, z: 2.05, face: 0, act: 'look' }, bangku: { x: -3.3, z: 1.62, face: 0, act: 'sit', seat: .28 }, seberang: { x: 1.2, z: 9.4, face: Math.PI, act: 'look' }, gerobak: { x: 5.6, z: 1.6, face: Math.PI * .9, act: 'shop' } },
    build(W, c) { const { L, R } = c;
      const pav = texMat(T.paving(), .9, [L / 1.1, 2.3 / 1.1]); slab(W, pav, L * 2, 2.3, 1.15); kerb(W, L, 2.33); road(W, L, 2.3, 8.7, { center: 'dash' });
      slab(W, texMat(T.paving('#c8c0b0'), .9, [L / 1.1, 2.3 / 1.1]), L * 2, 2.3, 9.85); kerb(W, L, 8.67); flat(W, mat('#e8b828', .6), L * 2, .12, 0, -.116, 2.6); flat(W, mat('#e0b030', .7), L * 2, .18, 0, .002, 1.7);
      oppRow(W, 11.2, c, c.opp?.length ? c.opp as any : ['shop', 'shop', 'tower']);
      const tx: number[] = []; for (let x = -L + 3; x < L; x += 8.2) tx.push(x + 1.9); treesAlong(W, tx, 2.0); tx.forEach(x => obstAt(W, x, 2.0, .25));
      for (let x = -L + 3; x < L; x += 9.6) { FURN.palm(group(W.scene, x, 0, 9.6), W, { seed: x | 0 }); }
      for (let x = -L + 2; x < L; x += 7) { FURN['street-lamp'](group(W.scene, x, 0, 2.15), W, {}); obstAt(W, x, 2.15, .08); FURN['street-lamp'](group(W.scene, x + 3.5, 0, 8.85, Math.PI), W, {}); }
      FURN['coffee-cart'](group(W.scene, 5.6, 0, .95, -.2), W, {}); obstAt(W, 5.6, .95, .7, 1.8);
      for (const bx of [-3.3, 9.5]) { FURN.bench(group(W.scene, bx, 0, 1.45), W, {}); obstAt(W, bx, 1.45, .45, .6); }
      for (const mx of [-6.2, 10.8]) FURN['parking-bikes'](group(W.scene, mx, -.12, 2.95), W, { n: 2, seed: mx | 0 });
      FURN.trash(group(W.scene, -1.6, 0, 1.9), W, {});
      traffic(W, L, [{ z: 4.0, dir: 1, n: 3 }, { z: 7.0, dir: -1, n: 3 }], R); } },
  // perumahan: teras + jalan kompleks + rumah seberang
  perumahan: { name: 'jalan perumahan', words: ['jalan', 'kompleks', 'perumahan', 'depan rumah', 'luar', 'tetangga', 'halaman'], walk: [.22, 7.6], front: 1.4, gap: .6, fill: ['rumah'],
    spots: { 'depan-rumah': { x: -.4, z: 1.9, face: 0, act: 'look' }, jalan: { x: .8, z: 3.6, face: Math.PI / 2, act: 'stand' }, 'rumah-seberang': { x: 1.5, z: 6.4, face: Math.PI, act: 'look' } },
    build(W, c) { const { L, R } = c;
      flat(W, texMat(T.grass(), .95, [L / 2, 1]), L * 2, 1.2, 0, -.005, 1.6); slab(W, texMat(T.paving('#c8c4bc'), .9, [L, .6]), L * 2, .6, 1.4, .0, .08);
      road(W, L, 2.0, 6.0, { edge: false }); kerb(W, L, 2.0); kerb(W, L, 6.0); flat(W, texMat(T.grass(), .95, [L / 2, 1]), L * 2, 1.4, 0, -.005, 6.7);
      oppRow(W, 8.4, c, ['house']);
      for (let x = -L + 2; x < L; x += 6.4) { FURN['power-pole'](group(W.scene, x, 0, 1.9), W, {}); obstAt(W, x, 1.9, .1); }
      const wire = mat('#2a2a2a', .6); for (let x = -L + 2; x < L - 6.4; x += 6.4) { const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(x + .3, 2.95, 1.9), new THREE.Vector3(x + 3.2, 2.7, 1.9), new THREE.Vector3(x + 6.1, 2.95, 1.9)]); M(new THREE.TubeGeometry(cv, 12, .008, 4), wire, [1, 1, 1], [0, 0, 0], W.scene); }
      const tx: number[] = []; for (let x = -L + 5; x < L; x += 9) tx.push(x); treesAlong(W, tx, 6.7, 'round-tree', 1.2);
      FURN.car(group(W.scene, 5.5, -.12, 2.55, 0), W, { col: '#c83a3a' }); obstAt(W, 5.5, 2.55, 1.15, 1.2);
      FURN['flower-pot'](group(W.scene, -2.2, 0, 1.4), W, {}); FURN['food-cart'](group(W.scene, -6.5, -.12, 2.6, .1), W, { text: 'BAKSO' }); obstAt(W, -6.5, 2.6, .7, 1.8);
      traffic(W, L, [{ z: 3.4, dir: 1, n: 1 }, { z: 4.8, dir: -1, n: 1 }], R); } },
  // jalan raya: 4 lajur + median, halte, lampu merah, zebra cross, papan reklame, gedung tinggi seberang
  raya: { name: 'jalan raya', words: ['jalan raya', 'halte', 'lampu merah', 'macet', 'jalan besar', 'menyeberang', 'bus', 'luar'], walk: [.22, 13.6], front: 1.0, fill: ['minimarket', 'bengkel', 'warung-makan', 'toko-hp', 'apotek'],
    spots: { halte: { x: -4.0, z: 1.4, face: 0, act: 'wait', seat: .3 }, 'lampu-merah': { x: 3.3, z: 2.0, face: 0, act: 'wait' }, trotoar: { x: 1.2, z: 1.3, face: .4, act: 'look' }, seberang: { x: 3.0, z: 12.4, face: Math.PI, act: 'look' }, zebra: { x: 3.0, z: 7.0, face: 0, act: 'stand', y: -.12 } },
    build(W, c) { const { L, R } = c;
      slab(W, texMat(T.paving(), .9, [L / 1.1, 2.3 / 1.1]), L * 2, 2.3, 1.15); kerb(W, L, 2.33); road(W, L, 2.3, 11.6, { center: 'double' });
      for (const z of [4.6, 9.3]) for (let x = -L; x < L; x += 2.4) flat(W, mat('#f0f0ea', .6), 1.2, .1, x, -.116, z);
      M(new THREE.BoxGeometry(1, 1, 1), mat('#d8d2c6', .8), [L * 2, .16, .5], [0, -.04, 6.95], W.scene); for (let x = -L + 1; x < L; x += 3) FURN.planter(group(W.scene, x, .04, 6.95), W, { w: 1.2, seed: x | 0 });
      slab(W, texMat(T.paving('#c8c0b0'), .9, [L / 1.1, 2.3 / 1.1]), L * 2, 2.3, 12.75); kerb(W, L, 11.57);
      FURN.zebra(group(W.scene, 3.0, 0, 6.95), W, { w: 9.3 }); oppRow(W, 14.1, c, ['tower', 'tower', 'shop']);
      FURN.halte(group(W.scene, -4.0, 0, 1.25), W, { text: 'HALTE' }); obstAt(W, -4.0, 1.0, .5, 2); W.obst.push(new THREE.Box3(new THREE.Vector3(-5.3, 0, .9), new THREE.Vector3(-2.7, 1.7, 1.0)));
      FURN['traffic-light'](group(W.scene, 2.4, 0, 2.1), W, {}); obstAt(W, 2.4, 2.1, .1); FURN['traffic-light'](group(W.scene, 3.6, 0, 11.9, Math.PI), W, {});
      FURN.billboard(group(W.scene, 9, 0, 12.9, Math.PI), W, {}); for (let x = -L + 2; x < L; x += 8) { FURN['street-lamp'](group(W.scene, x, 0, 2.15), W, {}); obstAt(W, x, 2.15, .08); }
      const tx: number[] = []; for (let x = -L + 6; x < L; x += 11) tx.push(x); treesAlong(W, tx, 1.9, 'round-tree', 1.15); tx.forEach(x => obstAt(W, x, 1.9, .25));
      FURN['parking-bikes'](group(W.scene, 8, -.12, 2.9), W, { n: 4, seed: 9 });
      traffic(W, L, [{ z: 3.4, dir: 1, n: 3 }, { z: 5.7, dir: 1, n: 3 }, { z: 8.2, dir: -1, n: 3 }, { z: 10.5, dir: -1, n: 3 }], R); } },
};
Object.assign(STREETS, moreStreets());
void cyl; void PLN; void sph;
