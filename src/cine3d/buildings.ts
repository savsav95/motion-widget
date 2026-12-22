/**
 * 3D Sinematik — bangunan: fasad (tampak depan) + rantai ruangan di belakangnya.
 * Koordinat ruangan lokal: x melintang (−w/2..w/2), z dari dinding depan (0) ke belakang (−d). Perabot menghadap +z = ke arah pintu masuk.
 * Tiap ruangan mencatat "titik" (spot) untuk tokoh: berdiri, duduk, memasak, mengetik, tidur, melayani…
 */
import { THREE, Env, mat, glowMat, tex, texMat, T, textT, box, rb, cyl, sph, M, PLN, group, rng, pick, glassMat, signBoard } from './kit';
import { FURN, FO } from './furniture';
import { moreBuildings } from './buildings2';
import { moreBuildings3 } from './buildings3';
import { moreBuildings4 } from './buildings4';

export type SpotAct = 'stand' | 'sit' | 'cook' | 'type' | 'lie' | 'serve' | 'wash' | 'pray' | 'read' | 'shop' | 'wait' | 'look' | 'eat' | 'fix' | 'talk';
export interface SpotDef { x: number; z: number; face: number; act?: SpotAct; seat?: number; npc?: string; words?: string[] }
export interface RoomCtx {
  g: THREE.Group; E: Env; w: number; d: number; h: number; R: () => number; sign: string; obst: THREE.Object3D[];
  put(name: string, x: number, z: number, ry?: number, o?: FO): THREE.Group;
  /** letakkan menempel dinding: 'back' | 'left' | 'right' | 'front'; u = posisi sepanjang dinding (−1..1) */
  wall(name: string, side: 'back' | 'left' | 'right' | 'front', u: number, o?: FO, gap?: number): THREE.Group;
  spot(id: string, x: number, z: number, face: number, act?: SpotAct, extra?: Partial<SpotDef>): void;
  spots: Record<string, SpotDef>;
}
export interface RoomSpec {
  id: string; name: string; d: number; h?: number; words: string[];
  floor?: () => THREE.Material; wall?: string; wall2?: string; ceil?: string; open?: boolean; noCeil?: boolean;
  /** posisi x pintu ke ruangan berikutnya (lokal), default 0 */ door?: number;
  /** pintu ke ruangan berikutnya: geser biasa / lift */ doorKind?: 'swing' | 'open' | 'lift';
  furnish(c: RoomCtx): void;
}
export interface LotCtx { g: THREE.Group; E: Env; w: number; sign: string; signCol: string; col: string; R: () => number; interior: boolean; doorX: number; leafOut: (leaf: THREE.Object3D, hingeX: number, dir: number) => void }
export interface BuildingDef {
  name: string; w: number; words: string[]; sign?: string; signCol?: string; cols?: string[];
  /** tinggi lantai dasar (untuk ruang dalam) */ h?: number; doorX?: number;
  /** dinding depan ruang pertama sudah dibuat fasad (kaca) */ glassFront?: boolean;
  facade(c: LotCtx): void; rooms: RoomSpec[];
  /** luar ruangan di depan bangunan (teras/halaman) jadi bagian tempat jalan */
}

// ================================================================= fasad
export const H1 = 1.9;
/** ruko 2 lantai: kaca depan + pintu kaca (bila ada ruang dalam) atau rolling door / etalase menyala */
export function rukoFacade(c: LotCtx, opt: { awning?: string; floors?: number } = {}) {
  const { g, E, w, R } = c; const fl = opt.floors ?? 2; const H2 = 1.6;
  const wall = texMat(T.plaster(c.col), .9);
  box(wall, [w, H2 * (fl - 1), .18], [0, H1 + H2 * (fl - 1) / 2 + .12, -.09], g);
  for (const sx of [-1, 1]) box(wall, [.16, H1 + .12, .18], [sx * (w / 2 - .08), (H1 + .12) / 2, -.09], g);
  box(mat('#f2efe8', .7), [w + .06, .1, .26], [0, H1 + .12, -.06], g); box(mat('#f2efe8', .7), [w + .1, .12, .3], [0, H1 + H2 * (fl - 1) + .18, -.05], g);
  for (let f = 1; f < fl; f++) { const nW = Math.max(2, Math.round(w / 1.1)); for (let k = 0; k < nW; k++) { const wx = -w / 2 + (k + .5) * w / nW, wy = H1 + .95 + (f - 1) * H2; box('#2b2f36', [.62, .78, .05], [wx, wy, .02], g);
    const on = R() > .6; const gm = on ? glowMat(E, '#ffe2a8', '#ffcf80', .3) : mat('#9cc3d8', .08, .3); box(gm, [.54, .7, .02], [wx, wy, .05], g); box('#ffffff', [.66, .05, .12], [wx, wy - .41, .06], g);
    if (R() > .5) box(mat(R() > .5 ? '#d8604a' : '#5a8a5a', .8), [.6, .12, .18], [wx, wy - .47, .14], g); } }
  signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .82, .34, .08], [0, H1 + .3, .06]);
  if (opt.awning) FURN.awning(group(g, 0, -.05, .02), E, { w: w - .3, col: opt.awning });
  box(mat('#b8583a', .85), [w + .1, .1, 2.4], [0, H1 + H2 * (fl - 1) + .45, -1.2], g, [.18, 0, 0]);
  if (c.interior) {
    const glass = glassMat(); const dw = 1.0; const dx = c.doorX; const L = -w / 2 + .16, Rr = w / 2 - .16;
    for (const [a, b] of [[L, dx - dw / 2], [dx + dw / 2, Rr]] as [number, number][]) { if (b - a < .05) continue; const cx = (a + b) / 2, sw = b - a; box('#1d2024', [sw, .06, .1], [cx, .03, -.03], g); box('#1d2024', [sw, .06, .1], [cx, H1 - .03, -.03], g); M(PLN, glass, [sw, H1 - .1, 1], [cx, H1 / 2, -.02], g, undefined, false); }
    for (const s of [-1, 1]) box('#1d2024', [.05, H1, .1], [dx + s * (dw / 2 + .02), H1 / 2, -.03], g);
    box('#1d2024', [dw + .04, .08, .1], [dx, H1 - .04, -.03], g);
    const leaf = group(g, dx - dw / 2, 0, 0); const lh = H1 - .14;
    box('#1d2024', [dw - .02, .05, .05], [(dw - .02) / 2, .03, 0], leaf); box('#1d2024', [dw - .02, .05, .05], [(dw - .02) / 2, lh, 0], leaf); box('#1d2024', [.05, lh, .05], [dw - .03, lh / 2, 0], leaf); box('#1d2024', [.05, lh, .05], [.01, lh / 2, 0], leaf);
    M(PLN, glass, [dw - .08, lh - .06, 1], [(dw - .02) / 2, lh / 2, 0], leaf, undefined, false); cyl(mat('#c9a35a', .3, .8), [.012, .4, .012], [dw - .12, .9, .05], leaf);
    c.leafOut(leaf, dx - dw / 2, -1);
  } else {
    if (R() > .5) box(texMat(T.roll(), .5, undefined, { metalness: .4 }), [w - .32, H1 - .05, .06], [0, (H1 - .05) / 2, -.05], g);
    else { box(mat('#1d2024'), [w - .32, H1, .06], [0, H1 / 2, -.12], g); box(glowMat(E, '#ffe9b8', '#ffd88a', .55), [w - .44, H1 - .2, .02], [0, H1 / 2, -.08], g); for (let k = 0; k < 3; k++) box(mat(['#d84a3a', '#3a8ad8', '#e8b030'][k], .7), [.3, .4, .1], [-.5 + k * .5, .5, -.05], g); }
  }
}
/** rumah 1 lantai: dinding bata/plester, pintu kayu, 2 jendela, atap genteng pelana, teras berpagar */
export function houseFacade(c: LotCtx, opt: { roof?: string; fence?: boolean; porch?: number } = {}) {
  const { g, E, w, R } = c; const H = 1.9; const wall = texMat(T.plaster(c.col), .92); const dx = c.doorX, dw = .7, dh = 1.4;
  // dinding depan berlubang pintu & jendela (dibuat potongan)
  const wins = [-w / 4 - .1, w / 4 + .1].filter(x => Math.abs(x - dx) > .8);
  box(wall, [w, H - dh, .14], [0, dh + (H - dh) / 2, -.07], g); // atas pintu
  const segs: [number, number][] = [[-w / 2, dx - dw / 2], [dx + dw / 2, w / 2]];
  for (const [a, b] of segs) { if (b - a < .02) continue; const ws = wins.filter(x => x > a && x < b);
    if (!ws.length) { box(wall, [b - a, dh, .14], [(a + b) / 2, dh / 2, -.07], g); continue; }
    const wx = ws[0], ww = .75, wy0 = .55, wy1 = 1.25; box(wall, [b - a, wy0, .14], [(a + b) / 2, wy0 / 2, -.07], g); box(wall, [b - a, dh - wy1, .14], [(a + b) / 2, wy1 + (dh - wy1) / 2, -.07], g);
    if (wx - ww / 2 > a) box(wall, [wx - ww / 2 - a, wy1 - wy0, .14], [(a + wx - ww / 2) / 2, (wy0 + wy1) / 2, -.07], g); if (b > wx + ww / 2) box(wall, [b - wx - ww / 2, wy1 - wy0, .14], [(b + wx + ww / 2) / 2, (wy0 + wy1) / 2, -.07], g);
    box('#f4f4f0', [ww + .08, .05, .2], [wx, wy0, .0], g); box('#f4f4f0', [ww + .08, .05, .06], [wx, wy1, .0], g); for (const s of [-1, 1]) box('#f4f4f0', [.05, wy1 - wy0, .06], [wx + s * ww / 2, (wy0 + wy1) / 2, 0], g);
    M(PLN, glassMat('#cfe2ec', .3), [ww, wy1 - wy0, 1], [wx, (wy0 + wy1) / 2, -.02], g, undefined, false); box('#f4f4f0', [.03, wy1 - wy0, .04], [wx, (wy0 + wy1) / 2, -.01], g);
    for (const s of [-1, 1]) { const sh = group(g, wx + s * (ww / 2 + .2), (wy0 + wy1) / 2, .04); for (let k = 0; k < 6; k++) box(mat(opt.roof === '#5a6a7a' ? '#3a5a7a' : '#6a8a5a', .8), [.36, .04, .02], [0, -.27 + k * .11, 0], sh, [.3, 0, 0]); }
  }
  // kusen & daun pintu (berengsel, membuka ke dalam)
  box('#5a3a22', [dw + .1, .06, .16], [dx, dh + .03, -.07], g); for (const s of [-1, 1]) box('#5a3a22', [.05, dh, .16], [dx + s * (dw / 2 + .025), dh / 2, -.07], g);
  const leaf = group(g, dx - dw / 2, 0, -.07); rb('#8a5a3a', [dw - .02, dh - .02, .05], [(dw - .02) / 2, (dh - .02) / 2, 0], leaf); for (const y of [.35, .95]) box(mat('#6a4228'), [dw - .2, .4, .01], [(dw - .02) / 2, y, .028], leaf); cyl(mat('#c8a050', .3, .8), [.012, .1, .012], [dw - .1, .7, .04], leaf, [0, 0, Math.PI / 2]);
  c.leafOut(leaf, dx - dw / 2, 1);
  // atap pelana genteng
  const rc = opt.roof ?? pick(R, ['#b8583a', '#8a3a2a', '#5a6a7a', '#a8683a']); const rt = texMat(T.roofTile(rc), .85, [w * 1.2, 2]);
  const rd = 2.6; for (const s of [-1, 1]) { const p = M(PLN, rt, [w + .5, rd, 1], [0, H + .55, -1.2 + s * 1.1], g, [-Math.PI / 2 + s * .5, 0, 0]); (p.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; }
  box(mat('#f4f4f0', .8), [w + .5, .12, .06], [0, H + .02, .25], g); // listplang
  const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, .7); const tg = new THREE.ShapeGeometry(tri);
  for (const z of [-.02, -4.6]) { const m = new THREE.Mesh(tg, wall); m.position.set(0, H, z); g.add(m); m.castShadow = true; }
  // teras: lantai keramik + tiang + pagar
  const pd = opt.porch ?? 1.0; M(PLN, texMat(T.tile('#e8dcc8', 4), .5, [w / .6, pd / .6]), [w, pd, 1], [0, .006, pd / 2], g, [-Math.PI / 2, 0, 0], false);
  box(mat('#d8d0c0'), [w, .04, .06], [0, .02, pd], g);
  if (opt.fence !== false) { const fg = w / 2 - .1; FURN.fence(group(g, -(fg + dx - .5) / 2 - .25 + dx / 2 - .1, 0, pd - .04), E, { w: fg + dx - .5 - .1, col: '#f4f4f0' }); FURN.fence(group(g, (fg + dx + .5) / 2 + .1 - dx / 2 + dx / 2, 0, pd - .04), E, { w: fg - dx - .5 - .1, col: '#f4f4f0' }); }
  FURN['flower-pot'](group(g, dx + .55, 0, .3), E, { seed: 3 }); FURN['shoe-rack'](group(g, dx - .7, 0, .2), E, {});
  const lampG = glowMat(E, '#fff4d8', '#ffd890', 1); sph(lampG, [.05, .05, .05], [dx + .5, 1.55, .06], g); (g.userData.lamps ??= []).push([dx + .5, 1.45, .3, '#ffd8a0', 1.2, 3, true]);
}
/** gedung kantor kaca bertingkat */
export function towerFacade(c: LotCtx) {
  const { g, E, w } = c; const fl = 6, FH = 1.7; const glass = new THREE.MeshStandardMaterial({ color: '#7aa8c8', roughness: .08, metalness: .6, transparent: true, opacity: .78 });
  for (let f = 1; f < fl; f++) { box(glass, [w - .2, FH - .12, .06], [0, H1 + (f - .5) * FH, -.06], g); box(mat('#d8dce0', .5), [w, .12, .3], [0, H1 + f * FH - FH, -.04], g);
    for (let k = 1; k < Math.round(w / .9); k++) box(mat('#c8ccd2', .4, .4), [.04, FH, .1], [-w / 2 + k * w / Math.round(w / .9), H1 + (f - .5) * FH, -.02], g);
    const R = rng(f * 7); for (let k = 0; k < Math.round(w / .9); k++) if (R() > .5) box(glowMat(E, '#fff4d8', '#ffe8b0', .15), [w / Math.round(w / .9) - .08, FH - .3, .02], [-w / 2 + (k + .5) * w / Math.round(w / .9), H1 + (f - .5) * FH, -.1], g); }
  box(mat('#d8dce0', .5), [w + .1, .25, .4], [0, H1 + (fl - 1) * FH + .12, -.06], g);
  // kanopi lobi + nama gedung
  box(mat('#2a2f3a', .4, .5), [w * .6, .08, 1.0], [c.doorX, H1 + .05, .45], g); signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .5, .26, .06], [c.doorX, H1 + .26, .9]);
  for (const s of [-1, 1]) cyl(mat('#c8ccd2', .3, .7), [.04, H1, .04], [c.doorX + s * w * .28, H1 / 2, .9], g);
  if (c.interior) { const dw = 1.1, dx = c.doorX; const gl = glassMat('#cfe6f2', .25); for (const [a, b] of [[-w / 2, dx - dw / 2], [dx + dw / 2, w / 2]] as [number, number][]) { M(PLN, gl, [b - a, H1 - .1, 1], [(a + b) / 2, H1 / 2, -.04], g, undefined, false); box('#2a2f3a', [b - a, .06, .08], [(a + b) / 2, .03, -.04], g); box('#2a2f3a', [b - a, .08, .08], [(a + b) / 2, H1 - .04, -.04], g); }
    // pintu geser otomatis: dua daun kaca
    for (const s of [-1, 1]) { const lf = group(g, dx + s * dw / 4, 0, -.04); M(PLN, gl, [dw / 2 - .02, H1 - .12, 1], [0, (H1 - .1) / 2, 0], lf, undefined, false); box('#2a2f3a', [.04, H1 - .1, .05], [s * (dw / 4 - .02), (H1 - .1) / 2, 0], lf); lf.userData.slide = s * dw / 2.2; c.leafOut(lf, dx, 0); } }
}
/** pom bensin: kanopi terbuka + kios */
function pumpFacade(c: LotCtx) { const { g, E, w } = c; FURN['pump-canopy'](group(g, 0, 0, -2.2), E, { w: w - .4, col: c.signCol }); for (const x of [-w / 4, w / 4]) { rb('#d8d0c0', [.6, .12, 1.2], [x, .06, -2.2], g); FURN['gas-pump'](group(g, x, .12, -2.2), E, { col: c.signCol }); }
  signBoard(E, g, c.sign, c.signCol, '#ffffff', [1.2, .5, .1], [w / 2 - .6, 2.6, -.2]); cyl(mat('#c8ccd2', .3, .7), [.05, 2.3, .05], [w / 2 - .6, 1.15, -.2], g);
  const kiosk = group(g, -w / 2 + 1.2, 0, -4.4); rb('#f4f4f4', [2, 1.6, 1.2], [0, .8, 0], kiosk); box(glowMat(E, '#fff4d8', '#ffe8b0', .5), [1.4, .9, .02], [0, .75, .61], kiosk); signBoard(E, kiosk, 'MINI', c.signCol, '#ffffff', [1, .25, .05], [0, 1.45, .62]); }

// ================================================================= ruangan
export const tile = (c = '#e9e1d2', n = 4) => () => texMat(T.tile(c, n), .35, [2, 2]);
export const woodF = (c = '#b8885a') => () => texMat(T.wood(c), .6, [2, 2]);
export const marbleF = () => () => texMat(T.marble(), .25, [3, 3]);
export const carpetF = (c: string) => () => texMat(T.carpet(c), .95, [1, 1]);
export const concF = () => () => texMat(T.concrete(), .85, [2, 2]);

const R_CAFE: RoomSpec = { id: 'kedai', name: 'dalam kedai', d: 5.2, words: ['kedai', 'kafe', 'cafe', 'kopi', 'warkop', 'coffee'], floor: tile(), wall: '#f3efe6', wall2: '#e8dcc6', ceil: '#f4f1ea',
  furnish: c => { const { w, d } = c; c.wall('coffee-bar', 'back', -.1, {}, 1.2); c.wall('menu-board', 'back', -.1, { text: c.sign === 'KEDAI KOPI' ? 'MENU HARI INI' : c.sign }); c.wall('wall-shelf', 'back', .75);
    c.put('cafe-table', w / 2 - 1.1, -1.4); c.put('cafe-table', -w / 2 + 1.0, -1.6); c.put('plant', w / 2 - .4, -.5); for (const [x, z] of [[-.8, -1.4], [.9, -1.6], [-.3, -3.2]]) c.put('ceiling-lamp', x, z);
    c.spot('bar', -.3, -d + 1.9, 0, 'serve'); c.spot('barista', -.3, -d + .55, 0, 'serve', { npc: 'barista' }); c.spot('meja', w / 2 - 1.55, -1.4, Math.PI / 2, 'sit', { seat: .28 }); c.spot('meja2', -w / 2 + 1.45, -1.6, -Math.PI / 2, 'sit', { seat: .28, npc: 'tamu' }); c.spot('tengah', 0, -.9, 0); } };
const R_EAT: RoomSpec = { id: 'warung', name: 'dalam warung makan', d: 5, words: ['warung', 'makan', 'nasi', 'rumah makan', 'warteg', 'padang'], floor: tile('#e8e0d0', 6), wall: '#f2e8d0', wall2: '#e8c890', ceil: '#f4f1ea',
  furnish: c => { const { w, d } = c; c.wall('display-case', 'back', -.2, { w: 1.6, seed: 4 }, 1.0); c.wall('menu-board', 'back', -.2, { text: 'MENU', sub: 'NASI + AYAM  Rp 15.000', col: '#7a2a1a' }); c.wall('dispenser', 'back', .8);
    c.put('dining-set', 0, -2.0, 0, { col: '#c8a070' }); c.put('fan', -w / 2 + .4, -1.0); c.put('ceiling-lamp', 0, -2, 0); c.put('ceiling-lamp', 0, -3.6);
    c.spot('etalase', -.3, -d + 1.5, 0, 'shop'); c.spot('penjual', -.3, -d + .4, 0, 'serve', { npc: 'penjual' }); c.spot('meja', -.3, -1.55, Math.PI, 'eat', { seat: .28 }); c.spot('meja2', .3, -2.45, 0, 'eat', { seat: .28, npc: 'tamu' }); c.spot('tengah', 0, -.8, 0); } };
const R_LAUNDRY: RoomSpec = { id: 'laundry', name: 'dalam laundry', d: 4.6, words: ['laundry', 'cuci', 'binatu'], floor: tile('#dfe8ee', 4), wall: '#eef4f8', wall2: '#a8d0e8', ceil: '#f4f8fa',
  furnish: c => { const { w, d } = c; c.wall('washer-row', 'back', 0, { n: 4 }); c.wall('washer-row', 'left', 0, { n: 3 }); c.wall('counter', 'right', .3, { w: 1.2, col: '#3a7ab8', col2: '#ffffff' }, .4); c.put('ceiling-panel', 0, -1.5); c.put('ceiling-panel', 0, -3.2);
    c.wall('clothes-rack', 'right', -.6); c.spot('mesin', 0, -d + 1.0, Math.PI, 'wash'); c.spot('kasir', w / 2 - 1.2, -d * .35, -Math.PI / 2, 'talk'); c.spot('petugas', w / 2 - .3, -d * .35, -Math.PI / 2, 'serve', { npc: 'petugas' }); c.spot('tengah', 0, -1.2, 0); } };
const R_PHARM: RoomSpec = { id: 'apotek', name: 'dalam apotek', d: 4.6, words: ['apotek', 'obat', 'farmasi'], floor: tile('#f0f4f2', 4), wall: '#f4faf6', wall2: '#9ad0b0', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; for (const u of [-.6, .1, .75]) c.wall('goods-shelf', 'back', u, { w: 1.1, col: '#ffffff', seed: 20 + u * 10 }); c.put('counter', 0, -d + 1.3, 0, { w: 2.2, col: '#2a7a4a', col2: '#ffffff' }); c.put('ceiling-panel', 0, -1.5); c.put('ceiling-panel', 0, -3);
    c.spot('kasir', 0, -d + 2.0, Math.PI, 'talk'); c.spot('apoteker', .2, -d + .7, 0, 'serve', { npc: 'apoteker' }); c.spot('tengah', 0, -1, 0); } };
const R_PHONE: RoomSpec = { id: 'toko-hp', name: 'dalam toko HP', d: 4.4, words: ['hp', 'handphone', 'ponsel', 'gadget', 'konter', 'pulsa'], floor: tile('#f2f2f4', 4), wall: '#f8f8fa', wall2: '#c8d8f8', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; c.wall('goods-shelf', 'left', 0, { w: 2.2, col: '#f4f4f8', seed: 31 }); c.put('display-case', .3, -d + 1.5, 0, { w: 1.8, col: '#2a3a5a', seed: 32 }); c.wall('screen', 'back', .2, { text: 'HP BARU', sub: 'CICILAN 0%' }); c.put('ceiling-panel', 0, -1.4); c.put('ceiling-panel', 0, -3);
    c.spot('etalase', .3, -d + 2.15, Math.PI, 'shop'); c.spot('penjual', .3, -d + .65, 0, 'serve', { npc: 'penjual' }); c.spot('tengah', 0, -1, 0); } };
const R_SHOP: RoomSpec = { id: 'bengkel', name: 'dalam bengkel', d: 4.8, words: ['bengkel', 'servis', 'service', 'montir', 'tambal ban', 'motor'], floor: concF(), wall: '#d8d4cc', wall2: '#e8a050', ceil: '#c8c4bc',
  furnish: c => { const { w, d } = c; c.wall('workbench', 'back', -.3); c.wall('tires', 'left', .5, { n: 5 }); c.put('motorbike', .4, -2.4, .3, { col: '#2a6ac8' }); c.wall('tires', 'right', -.4, { n: 3 }); c.put('ceiling-panel', 0, -1.6); c.put('ceiling-panel', 0, -3.4);
    c.spot('motor', -.3, -2.2, Math.PI / 2, 'fix'); c.spot('montir', 1.1, -2.6, -Math.PI / 2, 'fix', { npc: 'montir' }); c.spot('meja', -.3, -d + 1.1, Math.PI, 'fix'); c.spot('tengah', 0, -1, 0); } };
const R_MART: RoomSpec = { id: 'minimarket', name: 'dalam minimarket', d: 6, words: ['minimarket', 'indomaret', 'alfamart', 'swalayan', 'toko', 'belanja', 'kasir'], floor: tile('#f4f4f2', 5), wall: '#f8f8f8', wall2: '#e84a3a', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; c.wall('drink-fridge', 'back', -.6); c.wall('drink-fridge', 'back', -.25); c.wall('goods-shelf', 'back', .5, { w: 1.6, seed: 41 }); c.put('goods-island', -.2, -3.4, 0, { seed: 42 }); c.put('goods-island', -.2, -2.0, 0, { seed: 43 });
    c.put('counter', w / 2 - .45, -1.3, -Math.PI / 2, { w: 1.3, col: c.R() > .5 ? '#c83a3a' : '#2a5ab8' }); for (const z of [-1.2, -2.7, -4.4]) c.put('ceiling-panel', -.2, z);
    c.spot('rak', -.2, -2.7, Math.PI / 2, 'shop'); c.spot('kulkas', -w / 4, -d + .9, Math.PI, 'shop'); c.spot('kasir', w / 2 - 1.15, -1.3, Math.PI / 2, 'talk'); c.spot('penjaga', w / 2 - .15, -1.3, -Math.PI / 2, 'serve', { npc: 'kasir' }); c.spot('tengah', -1.2, -1, 0); } };
const R_BAKERY: RoomSpec = { id: 'toko-roti', name: 'dalam toko roti', d: 4.6, words: ['roti', 'kue', 'bakery', 'bolu'], floor: woodF('#c89a6a'), wall: '#fbeee0', wall2: '#e8b8a0', ceil: '#fff8f0',
  furnish: c => { const { w, d } = c; c.put('display-case', 0, -d + 1.5, 0, { w: 2.4, col: '#e8c8a0', seed: 51 }); c.wall('wall-shelf', 'back', -.4, { w: 1.4, seed: 52 }); c.wall('menu-board', 'back', .55, { text: 'ROTI HANGAT', sub: 'MULAI Rp 5.000', col: '#8a4a2a' }); c.put('cafe-table', w / 2 - 1.0, -1.2, 0, { col: '#e8a0a0' }); c.put('ceiling-lamp', -.6, -1.8); c.put('ceiling-lamp', .6, -3);
    c.spot('etalase', 0, -d + 2.15, Math.PI, 'shop'); c.spot('penjual', 0, -d + .7, 0, 'serve', { npc: 'penjual' }); c.spot('meja', w / 2 - 1.45, -1.2, Math.PI / 2, 'eat', { seat: .28 }); c.spot('tengah', -.8, -1, 0); } };
const R_BARBER: RoomSpec = { id: 'pangkas', name: 'dalam pangkas rambut', d: 4.4, words: ['pangkas', 'barber', 'potong rambut', 'cukur', 'tukang cukur'], floor: () => texMat(T.checker('#2a2a2e', '#f4f4f4'), .4, [6, 6]), wall: '#f4f0ea', wall2: '#3a5a8a', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; for (const u of [-.5, .4]) { c.wall('mirror', 'back', u); c.put('barber-chair', u * (w / 2 - .4), -d + .9, 0, { col: '#c83a3a' }); } c.wall('bench', 'left', .4); c.put('ceiling-panel', 0, -1.5); c.put('ceiling-panel', 0, -3);
    c.spot('kursi', -.5 * (w / 2 - .4), -d + .92, 0, 'sit', { seat: .3 }); c.spot('tukang', -.5 * (w / 2 - .4) + .35, -d + 1.3, Math.PI * .8, 'serve', { npc: 'tukang cukur' }); c.spot('antre', -w / 2 + .45, -1.4, Math.PI / 2, 'wait', { seat: .28 }); c.spot('tengah', .3, -1, 0); } };
const R_COPY: RoomSpec = { id: 'fotokopi', name: 'dalam fotokopi', d: 4.2, words: ['fotokopi', 'fotocopy', 'print', 'cetak', 'atk'], floor: tile('#e8e8e0', 4), wall: '#f4f4ee', wall2: '#5a6ab8', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; c.wall('copier', 'back', -.5); c.wall('copier', 'back', .1); c.put('counter', 0, -1.6, 0, { w: 2.4, col: '#3a3a8a' }); c.wall('goods-shelf', 'right', -.2, { w: 1.4, seed: 61 }); c.put('ceiling-panel', 0, -1.2); c.put('ceiling-panel', 0, -2.9);
    c.spot('loket', 0, -.95, Math.PI, 'talk'); c.spot('petugas', -.4, -2.3, 0, 'serve', { npc: 'petugas' }); c.spot('mesin', -.5 * (w / 2 - .4), -d + 1.0, Math.PI, 'fix'); c.spot('tengah', -1, -.7, 0); } };

// rumah
const R_LIVING: RoomSpec = { id: 'ruang-tamu', name: 'ruang tamu', d: 3.6, door: .9, words: ['ruang tamu', 'rumah', 'sofa', 'tamu', 'ruang keluarga', 'menonton', 'nonton', 'tv'], floor: tile('#e8dcc8', 4), wall: '#f4ead8', wall2: '#c8d8c0', ceil: '#f8f4ec',
  furnish: c => { const { w, d, R } = c; c.put('rug', -.3, -1.9, 0, { col: pick(R, ['#a84a3a', '#3a6a8a', '#8a6a3a']), w: 1.5, d: 1.0 }); c.wall('sofa', 'left', -.1, { col: pick(R, ['#5a7aa8', '#a85a4a', '#6a8a5a', '#8a7a9a']), w: 1.3 }); c.wall('tv-stand', 'right', -.1);
    c.put('coffee-table', -.55, -1.9, Math.PI / 2); c.wall('frame', 'back', -.4, { seed: R() * 99 | 0, w: .6, h: .45 }); c.wall('clock', 'back', .3); c.wall('plant', 'back', -.85); c.put('ceiling-lamp', -.3, -1.8, 0, { col: '#f4f4f0' }); c.wall('window', 'left', .7, { w: .6, h: .6 });
    c.spot('sofa', -w / 2 + .33, -1.75, Math.PI / 2, 'sit', { seat: .27 }); c.spot('sofa2', -w / 2 + .33, -2.2, Math.PI / 2, 'sit', { seat: .27 }); c.spot('tv', .4, -1.8, Math.PI / 2, 'look'); c.spot('tengah', .2, -1.0, 0); c.spot('pintu', 0, -.6, Math.PI); } };
const R_KITCHEN: RoomSpec = { id: 'dapur', name: 'dapur', d: 3.4, door: -.9, words: ['dapur', 'masak', 'memasak', 'makan', 'sarapan', 'ruang makan', 'kompor'], floor: tile('#d8e0e4', 5), wall: '#f2f0e8', wall2: '#e8c870', ceil: '#f8f8f4',
  furnish: c => { const { w, d } = c; c.wall('kitchen', 'back', -.15, { w: 2.4 }); c.wall('fridge', 'back', .82); c.put('dining-set', -.3, -1.2, 0, { col: '#b8885a', col2: '#8a5a3a' }); c.put('ceiling-lamp', -.3, -1.2); c.put('ceiling-panel', .3, -2.6);
    c.spot('kompor', .55, -d + .75, Math.PI, 'cook'); c.spot('cuci', -.6, -d + .75, Math.PI, 'wash'); c.spot('meja', -.6, -.75, Math.PI, 'eat', { seat: .28 }); c.spot('meja2', 0, -1.65, 0, 'eat', { seat: .28 }); c.spot('tengah', .9, -1.0, 0); } };
const R_BED: RoomSpec = { id: 'kamar', name: 'kamar tidur', d: 3.4, door: .9, words: ['kamar', 'tidur', 'bangun', 'kasur', 'ranjang', 'begadang', 'istirahat'], floor: woodF('#c8986a'), wall: '#e8e4f0', wall2: '#a8b8d8', ceil: '#f8f8fc',
  furnish: c => { const { w, d, R } = c; c.wall('bed', 'back', -.35, { col: pick(R, ['#c8d8f0', '#f0c8c8', '#d8f0c8']), w: 1.1 }); c.wall('wardrobe', 'right', -.4); c.wall('desk', 'right', .55); c.put('office-chair', w / 2 - .72, -1.04, -Math.PI / 2); c.wall('window', 'back', .55, { w: .6, h: .6, col: '#8aa8d8' }); c.put('ceiling-lamp', -.2, -1.6, 0, { col: '#f4f4f0' });
    c.spot('kasur', -.35 * (w / 2 - .6), -d + .75, 0, 'lie', { seat: .3 }); c.spot('tepi-kasur', -.35 * (w / 2 - .6), -d + 1.35, 0, 'sit', { seat: .3 }); c.spot('meja', w / 2 - .74, -1.04, Math.PI / 2, 'type', { seat: .3 }); c.spot('lemari', w / 2 - .8, -d + 1.0, -Math.PI / 2, 'look'); c.spot('tengah', 0, -.9, 0); } };
export const R_BATH: RoomSpec = { id: 'kamar-mandi', name: 'kamar mandi', d: 2.4, words: ['kamar mandi', 'mandi', 'wc', 'toilet', 'sikat gigi', 'cuci muka'], floor: tile('#c8dce8', 6), wall: '#e8f2f8', wall2: '#8ac0d8', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; c.wall('basin', 'back', -.4); c.wall('toilet', 'back', .45); c.wall('shower', 'left', -.3); c.put('ceiling-panel', 0, -1.2);
    c.spot('wastafel', -.4 * (w / 2 - .3), -d + .62, Math.PI, 'wash'); c.spot('shower', -w / 2 + .5, -1.0, Math.PI / 2, 'wash'); c.spot('tengah', .3, -.8, 0); } };

// kantor
const R_LOBBY: RoomSpec = { id: 'lobi', name: 'lobi kantor', d: 5.2, h: 2.4, door: 1.2, doorKind: 'lift', words: ['lobi', 'lobby', 'resepsionis', 'kantor', 'gedung'], floor: marbleF(), wall: '#efece6', wall2: '#c8b898', ceil: '#f8f8f6',
  furnish: c => { const { w, d } = c; c.put('reception', -.6, -d + 1.8, 0, { w: 2, text: c.sign, col2: '#1c2a44' }); c.wall('plant', 'left', .7, { h: 1.4 }); c.wall('sofa', 'left', -.2, { col: '#3a3a3e', w: 1.2 }); c.wall('plant', 'right', .7, { h: 1.4 });
    for (const [x, z] of [[-1, -1.4], [1, -1.4], [-1, -3.4], [1, -3.4]]) c.put('ceiling-panel', x, z, 0, { h: 2.4 });
    c.spot('resepsionis', -.6, -d + 2.6, Math.PI, 'talk'); c.spot('petugas', -.6, -d + 1.15, 0, 'serve', { npc: 'resepsionis' }); c.spot('lift', 1.2, -d + .75, Math.PI, 'wait'); c.spot('sofa', -w / 2 + .33, -2.3, Math.PI / 2, 'sit', { seat: .27 }); c.spot('tengah', .4, -1.2, 0); } };
const R_OFFICE: RoomSpec = { id: 'ruang-kerja', name: 'ruang kerja', d: 5.4, h: 2.1, door: -1.1, words: ['ruang kerja', 'bekerja', 'meja kerja', 'laptop', 'komputer', 'karyawan', 'lembur', 'kantor'], floor: carpetF('#5a6a7a'), wall: '#f2f2ee', wall2: '#a8c0d8', ceil: '#f8f8f6',
  furnish: c => { const { w, d } = c; for (const z of [-1.4, -3.4]) { c.put('cubicle', 0, z, 0, { w: w - .9 }); for (const s of [-1, 1]) for (const x of [-.9, .9]) { c.put('office-desk', x, z + s * .26, s > 0 ? Math.PI : 0); c.put('office-chair', x, z + s * .78, s > 0 ? 0 : Math.PI); } }
    c.wall('whiteboard', 'back', -.3, { text: 'TARGET' }); c.wall('file-cabinet', 'back', .7); c.wall('window', 'right', .2, { w: 1.4, h: .8, col: '#c8ccd2' }); for (const [x, z] of [[-.9, -1.4], [.9, -1.4], [-.9, -3.4], [.9, -3.4]]) c.put('ceiling-panel', x, z, 0, { h: 2.1 });
    c.spot('meja', -.9, -.62, Math.PI, 'type', { seat: .3 }); c.spot('meja2', .9, -.62, Math.PI, 'type', { seat: .3, npc: 'rekan' }); c.spot('meja3', .9, -2.18, 0, 'type', { seat: .3, npc: 'rekan' }); c.spot('meja4', -.9, -2.62, Math.PI, 'type', { seat: .3, npc: 'rekan' }); c.spot('papan', -.3, -d + .9, 0, 'talk'); c.spot('tengah', -1.7, -2.4, 0); } };
const R_MEET: RoomSpec = { id: 'ruang-rapat', name: 'ruang rapat', d: 4.2, h: 2.1, door: 1.1, words: ['rapat', 'meeting', 'presentasi', 'diskusi', 'klien'], floor: carpetF('#3a4a5a'), wall: '#ecebe6', wall2: '#5a6a7a', ceil: '#f8f8f6',
  furnish: c => { const { w, d } = c; c.put('meeting-table', 0, -2.2, 0, { w: 2.0 }); c.wall('screen', 'back', 0, { text: 'PRESENTASI', sub: 'PENJUALAN NAIK 30%' }); c.wall('plant', 'left', .8); c.put('ceiling-panel', -.6, -2.2, 0, { h: 2.1 }); c.put('ceiling-panel', .6, -2.2, 0, { h: 2.1 });
    c.spot('kursi', -.25, -2.72, 0, 'sit', { seat: .3 }); c.spot('kursi2', .25, -1.68, Math.PI, 'sit', { seat: .3, npc: 'rekan' }); c.spot('kursi3', -.25, -1.68, Math.PI, 'sit', { seat: .3, npc: 'klien' }); c.spot('presentasi', .9, -d + .7, Math.PI / 4, 'talk'); c.spot('tengah', w / 2 - .6, -1, 0); } };
const R_PANTRY: RoomSpec = { id: 'pantry', name: 'pantry kantor', d: 3, h: 2.1, door: -1.1, words: ['pantry', 'istirahat', 'ngopi', 'kopi', 'makan siang'], floor: tile('#e8e8e4', 5), wall: '#f4f2ec', wall2: '#e8b860', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; c.wall('kitchen', 'back', -.3, { w: 2 }); c.wall('fridge', 'back', .75); c.wall('dispenser', 'left', .2); c.put('cafe-table', .4, -1.2, 0, { col: '#3a3a3e' }); c.wall('vending', 'right', .4); c.put('ceiling-panel', 0, -1.5, 0, { h: 2.1 });
    c.spot('dispenser', -w / 2 + .6, -d / 2 - .3, -Math.PI / 2, 'serve'); c.spot('meja', -.05, -1.2, Math.PI / 2, 'eat', { seat: .28 }); c.spot('meja2', .85, -1.2, -Math.PI / 2, 'eat', { seat: .28, npc: 'rekan' }); c.spot('tengah', -.6, -.8, 0); } };
const R_BOSS: RoomSpec = { id: 'ruang-bos', name: 'ruang direktur', d: 4, h: 2.1, words: ['bos', 'atasan', 'direktur', 'manajer', 'pimpinan', 'ruang direktur', 'dipanggil'], floor: woodF('#6a4a2a'), wall: '#e8e0d0', wall2: '#5a3a22', ceil: '#f8f4ec',
  furnish: c => { const { w, d } = c; c.put('boss-desk', 0, -d + 1.2, 0); c.put('big-chair', 0, -d + .6, 0); c.put('chair', -.3, -d + 2.0, Math.PI, { col: '#3a3a3e', h: .3 }); c.put('chair', .3, -d + 2.0, Math.PI, { col: '#3a3a3e', h: .3 }); c.wall('bookshelf', 'back', -.75); c.wall('bookshelf', 'back', .75); c.wall('frame', 'left', -.2, { w: .7, h: .5, seed: 77 }); c.wall('plant', 'right', .7, { h: 1.3 }); c.put('rug', 0, -1.8, 0, { col: '#7a2a2a', w: 1.8, d: 1.4 }); c.put('ceiling-lamp', 0, -2, 0, { col: '#c8a050', h: 2.1 });
    c.spot('kursi-bos', 0, -d + .62, 0, 'sit', { seat: .32, npc: 'bos' }); c.spot('tamu', .3, -d + 2.0, Math.PI, 'sit', { seat: .3 }); c.spot('depan-meja', -.3, -d + 2.2, Math.PI, 'talk'); c.spot('tengah', .8, -1, 0); } };
const R_PUMP: RoomSpec = { id: 'pom', name: 'pom bensin', d: 5.2, open: true, words: ['pom', 'spbu', 'bensin', 'isi bensin', 'bbm'], floor: concF(),
  furnish: c => { const { w } = c; c.spot('pompa', -w / 4 + .55, -2.2, -Math.PI / 2, 'serve'); c.spot('petugas', -w / 4 - .55, -2.2, Math.PI / 2, 'serve', { npc: 'petugas' }); c.put('parking-bikes', w / 4 + .9, -2.2, 0, { n: 1 }); c.spot('antre', w / 4 + .2, -1, Math.PI, 'wait'); c.spot('tengah', 0, -1.2, 0); } };

// ================================================================= katalog bangunan
const shop = (name: string, sign: string, signCol: string, room: RoomSpec, words: string[], cols = ['#e8dcc8', '#f4f1ea', '#c8d8a8', '#e9b8a0', '#9ec8c0', '#efe3c2'], awning?: string): BuildingDef =>
  ({ name, w: 4.2, words, sign, signCol, cols, glassFront: true, facade: c => rukoFacade(c, { awning }), rooms: [room] });
export const BUILDINGS: Record<string, BuildingDef> = {
  'kedai-kopi': shop('kedai kopi', 'KEDAI KOPI', '#1c2a44', R_CAFE, R_CAFE.words),
  'warung-makan': shop('warung makan', 'WARUNG MAKAN', '#5a7a1a', R_EAT, R_EAT.words, undefined, '#2a8a4a'),
  laundry: shop('laundry', 'LAUNDRY', '#2a5a9a', R_LAUNDRY, R_LAUNDRY.words),
  apotek: shop('apotek', 'APOTEK SEHAT', '#2a7a4a', R_PHARM, R_PHARM.words),
  'toko-hp': shop('toko HP', 'TOKO HP', '#3a3a8a', R_PHONE, R_PHONE.words),
  bengkel: shop('bengkel', 'BENGKEL MOTOR', '#a8401a', R_SHOP, R_SHOP.words),
  minimarket: { ...shop('minimarket', 'MINIMARKET', '#c83a3a', R_MART, R_MART.words), w: 5.4 },
  'toko-roti': shop('toko roti', 'TOKO ROTI', '#8a4a2a', R_BAKERY, R_BAKERY.words, undefined, '#e8a0a0'),
  pangkas: shop('pangkas rambut', 'PANGKAS RAMBUT', '#2a3a6a', R_BARBER, R_BARBER.words, undefined, '#3a5ab8'),
  fotokopi: shop('fotokopi', 'FOTOKOPI', '#3a3a8a', R_COPY, R_COPY.words),
  rumah: { name: 'rumah', w: 4.6, words: ['rumah', 'pulang', 'di rumah'], cols: ['#f2e2c2', '#e8d0b8', '#d8e4d0', '#f4efe4', '#e4d4e8', '#f8e0c8'], doorX: -.9, h: 1.9,
    facade: c => houseFacade(c), rooms: [R_LIVING, R_KITCHEN, R_BED, R_BATH] },
  kantor: { name: 'gedung kantor', w: 6.4, words: ['kantor', 'gedung', 'perusahaan'], sign: 'PT MAJU JAYA', signCol: '#1c2a44', cols: ['#d8dce0'], h: 2.4, doorX: -.6, glassFront: true,
    facade: c => towerFacade(c), rooms: [R_LOBBY, R_OFFICE, R_MEET, R_PANTRY, R_BOSS] },
  'pom-bensin': { name: 'pom bensin', w: 6.4, words: R_PUMP.words, sign: 'SPBU', signCol: '#c83a3a', cols: ['#e8e8e8'], glassFront: true, facade: c => pumpFacade(c), rooms: [R_PUMP] },
};
Object.assign(BUILDINGS, moreBuildings(), moreBuildings3(), moreBuildings4());
export { R_CAFE };
void sph; void tex; void textT;
