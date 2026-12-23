/**
 * 3D Sinematik — bangunan tahap 3: pasar, mall, kos, bank, sekolah, rumah sakit.
 * Dipanggil dari buildings.ts (moreBuildings) setelah semua alat di sana siap, supaya tidak ada urutan muat melingkar.
 */
import { THREE, mat, glowMat, texMat, T, box, rb, cyl, M, PLN, group, glassMat, signBoard, rng } from './kit';
import { FURN } from './furniture';
import { H1, tile, woodF, marbleF, concF, R_BATH } from './buildings';
import type { BuildingDef, RoomSpec, LotCtx } from './buildings';

// ------------------------------------------------------------------ fasad umum
interface BlockOpt { fl: number; FH?: number; col: string; trim?: string; win?: 'grid' | 'band' | 'ribbon'; entrance: 'glass' | 'swing' | 'double'; dw?: number; glassGround?: boolean; sign?: boolean; signY?: number }
/** gedung kotak bertingkat: lantai atas berjendela, lantai dasar kaca/berdinding, pintu kaca geser / kayu */
export function blockFacade(c: LotCtx, o: BlockOpt) {
  const { g, E, w } = c; const FH = o.FH ?? 1.7, fl = o.fl; const wall = texMat(T.plaster(o.col), .9); const trim = mat(o.trim ?? '#f2efe8', .7);
  const H = H1 + .12 + FH * fl; box(wall, [w, H - H1 - .12, .2], [0, H1 + .12 + (H - H1 - .12) / 2, -.1], g);
  box(trim, [w + .1, .14, .32], [0, H1 + .1, -.06], g); box(trim, [w + .16, .16, .36], [0, H + .06, -.06], g);
  for (let f = 0; f < fl; f++) { const y = H1 + .12 + f * FH + FH / 2 + .05; const R = rng(f * 13 + w * 7);
    if (o.win === 'band' || o.win === 'ribbon') { const gm = R() > .4 ? glowMat(E, '#fff0d0', '#ffe0a8', .2) : mat('#7aa0b8', .1, .4); box('#2a2f36', [w - .5, FH * .55, .05], [0, y, .02], g); box(gm, [w - .6, FH * .5, .02], [0, y, .05], g);
      for (let k = 1; k < Math.round(w / .9); k++) box(trim, [.05, FH * .55, .07], [-w / 2 + .25 + k * (w - .5) / Math.round(w / .9), y, .05], g); if (o.win === 'ribbon') box(trim, [w - .4, .06, .2], [0, y - FH * .3, .1], g); }
    else { const n = Math.max(2, Math.round(w / 1.15)); for (let k = 0; k < n; k++) { const wx = -w / 2 + (k + .5) * w / n; box('#2b2f36', [.62, .8, .05], [wx, y, .02], g); box(R() > .55 ? glowMat(E, '#ffe2a8', '#ffcf80', .3) : mat('#9cc3d8', .08, .3), [.54, .72, .02], [wx, y, .05], g); box(trim, [.7, .05, .12], [wx, y - .43, .06], g); } } }
  const dx = c.doorX, dw = o.dw ?? (o.entrance === 'glass' ? 1.1 : o.entrance === 'double' ? 1.0 : .72), dh = o.entrance === 'glass' ? H1 : 1.45;
  if (o.glassGround || o.entrance === 'glass') {
    const gl = glassMat('#cfe6f2', .25); for (const [a, b] of [[-w / 2 + .12, dx - dw / 2], [dx + dw / 2, w / 2 - .12]] as [number, number][]) { if (b - a < .05) continue; M(PLN, gl, [b - a, H1 - .1, 1], [(a + b) / 2, H1 / 2, -.04], g, undefined, false); box('#2a2f3a', [b - a, .06, .08], [(a + b) / 2, .03, -.04], g); box('#2a2f3a', [b - a, .08, .08], [(a + b) / 2, H1 - .04, -.04], g); }
    for (const s of [-1, 1]) box(trim, [.14, H1, .22], [s * (w / 2 - .07), H1 / 2, -.1], g);
  } else {
    for (const [a, b] of [[-w / 2, dx - dw / 2], [dx + dw / 2, w / 2]] as [number, number][]) { if (b - a < .02) continue; box(wall, [b - a, H1 + .12, .16], [(a + b) / 2, (H1 + .12) / 2, -.08], g);
      const n = Math.floor((b - a) / 1.3); for (let k = 0; k < n; k++) { const wx = a + (k + .5) * (b - a) / n; box('#f4f4f0', [.78, .74, .04], [wx, 1.0, .01], g); box(mat('#6a8aa0', .1, .4), [.68, .64, .02], [wx, 1.0, .03], g); box('#f4f4f0', [.03, .64, .04], [wx, 1.0, .04], g); } }
    box(wall, [dw, H1 + .12 - dh, .16], [dx, dh + (H1 + .12 - dh) / 2, -.08], g);
  }
  if (!c.interior) { if (o.entrance !== 'glass') box(mat('#4a3a2a'), [dw, dh, .05], [dx, dh / 2, -.06], g); return H; }
  if (o.entrance === 'glass') {
    const gl = glassMat('#cfe6f2', .25); for (const s of [-1, 1]) box('#2a2f3a', [.05, H1, .1], [dx + s * (dw / 2 + .02), H1 / 2, -.04], g);
    for (const s of [-1, 1]) { const lf = group(g, dx + s * dw / 4, 0, -.04); M(PLN, gl, [dw / 2 - .02, H1 - .12, 1], [0, (H1 - .1) / 2, 0], lf, undefined, false); box('#2a2f3a', [.04, H1 - .1, .05], [s * (dw / 4 - .02), (H1 - .1) / 2, 0], lf); lf.userData.slide = s * dw / 2.2; c.leafOut(lf, dx, 0); }
  } else {
    box('#5a3a22', [dw + .1, .06, .18], [dx, dh + .03, -.08], g); for (const s of [-1, 1]) box('#5a3a22', [.05, dh, .18], [dx + s * (dw / 2 + .025), dh / 2, -.08], g);
    const leaves: [number, number, number][] = o.entrance === 'double' ? [[dx - dw / 2, dw / 2, 1], [dx + dw / 2, -dw / 2, -1]] : [[dx - dw / 2, dw, 1]];
    for (const [hx, lw, dir] of leaves) { const leaf = group(g, hx, 0, -.08); const aw = Math.abs(lw) - .02, sx = Math.sign(lw);
      rb('#8a5a3a', [aw, dh - .02, .05], [sx * aw / 2, (dh - .02) / 2, 0], leaf); box(mat('#6a4228'), [aw - .14, .5, .01], [sx * aw / 2, .95, .028], leaf); M(PLN, glassMat('#cfe2ec', .35), [aw - .2, .35, 1], [sx * aw / 2, 1.15, .031], leaf, undefined, false);
      cyl(mat('#c8a050', .3, .8), [.012, .1, .012], [sx * (aw - .08), .7, .04], leaf, [0, 0, Math.PI / 2]); c.leafOut(leaf, hx, dir); }
  }
  return H;
}
const lampAt = (g: THREE.Object3D, x: number, y: number, z: number, col = '#ffd8a0', i = 1.2, r = 3) => { (g.userData.lamps ??= []).push([x, y, z, col, i, r, true]); };

// ------------------------------------------------------------------ fasad khusus
function pasarFacade(c: LotCtx) { const { g, E, w } = c; const gm = mat('#2a6a5a', .6);
  for (const s of [-1, 1]) { rb(gm, [.3, 2.9, .3], [s * (w / 2 - .25), 1.45, .2], g); rb(mat('#f2c040', .6), [.36, .16, .36], [s * (w / 2 - .25), 2.95, .2], g); }
  box(gm, [w - .2, .5, .2], [0, 2.75, .2], g); signBoard(E, g, c.sign, '#2a6a5a', '#ffffff', [w * .62, .4, .06], [0, 2.75, .32]);
  box(mat('#c8ccd0', .5, .5), [w, .05, .9], [0, 2.55, -.2], g, [.12, 0, 0]);
  if (!c.interior) { FURN['market-roof'](group(g, 0, 0, 0), E, { w, d: 5, h: 2.5, on: true }); for (let k = 0; k < 3; k++) FURN['market-stall'](group(g, -w / 2 + 1.4 + k * 2.6, 0, -1.6), E, { seed: k + 3, text: ['sayur', 'buah', 'bumbu'][k] }); }
}
function mallFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 3, FH: 1.9, col: '#e8e4dc', trim: '#c8ccd2', win: 'band', entrance: 'glass', dw: 1.3, glassGround: true });
  const pan = mat(c.signCol, .4, .2); box(pan, [w * .5, 2.2, .1], [w * .22, H1 + 1.6, .08], g); signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .46, .55, .08], [w * .22, H1 + 2.2, .15]);
  box(mat('#2a2f3a', .4, .5), [3, .1, 1.2], [c.doorX, H1 + .02, .5], g); for (const s of [-1, 1]) cyl(mat('#c8ccd2', .3, .7), [.05, H1, .05], [c.doorX + s * 1.35, H1 / 2, 1.0], g);
  for (const x of [-w / 2 + .7, w / 2 - .7]) FURN['sale-banner'](group(g, x, .2, .2), E, { text: x < 0 ? 'SALE' : 'DISKON', col: x < 0 ? '#e82a4a' : '#f2a020' });
  void H; }
function kosFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 1, FH: 1.75, col: c.col, trim: '#f4f4f0', win: 'grid', entrance: 'swing', dw: .72 });
  box(mat('#f4f4f0', .7), [w, .06, .5], [0, H1 + .14, .2], g); for (let k = 0; k <= Math.round(w / .3); k++) box(mat('#3a3a3e', .5, .5), [.02, .5, .02], [-w / 2 + k * w / Math.round(w / .3), H1 + .42, .42], g); box(mat('#3a3a3e', .5, .5), [w, .03, .03], [0, H1 + .66, .42], g);
  const rc = '#a8583a'; box(texMat(T.roofTile(rc), .85, [w * 1.2, 1]), [w + .5, .08, 1.4], [0, H + .25, -.3], g, [.25, 0, 0]);
  signBoard(E, g, c.sign, c.signCol, '#ffffff', [Math.min(1.6, w * .4), .32, .05], [c.doorX + 1.35, 1.68, .08]);
  FURN['parking-bikes'](group(g, w / 4 + .3, 0, .55), E, { n: 2, seed: 5 }); FURN['flower-pot'](group(g, c.doorX - .55, 0, .3), E, { seed: 2 });
  lampAt(g, c.doorX, 1.6, .3); }
function bankFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 2, FH: 1.75, col: '#ece6da', trim: '#d8d0c0', win: 'ribbon', entrance: 'glass', dw: 1.1, glassGround: true });
  for (const x of [-w / 2 + .3, -w / 6, w / 6, w / 2 - .3]) if (Math.abs(x - c.doorX) > .8) cyl(mat('#f2eee6', .5), [.12, H1 + .1, .12], [x, (H1 + .1) / 2, .25], g);
  box(mat('#f2eee6', .5), [w + .1, .18, .6], [0, H1 + .18, .15], g); signBoard(E, g, c.sign, c.signCol, '#f2c040', [w * .6, .38, .06], [0, H1 + .55, .3]);
  box(mat('#d8d2c6', .8), [2.2, .06, .5], [c.doorX, .03, .3], g); lampAt(g, c.doorX, 1.7, .5, '#fff0d0'); void H; }
function schoolFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 1, FH: 1.75, col: c.col, trim: '#f4f4f0', win: 'grid', entrance: 'double', dw: 1.0 });
  box(texMat(T.roofTile('#a8483a'), .85, [w * 1.2, 1]), [w + .6, .08, 1.6], [0, H + .3, -.4], g, [.3, 0, 0]);
  signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .55, .36, .06], [w * .12, H1 + .5, .12], 'JL. PENDIDIKAN NO. 1');
  FURN['flag-pole'](group(g, w / 2 - .5, 0, .7), E, {}); FURN.fence(group(g, -w / 4 - .3, 0, .95), E, { w: w / 2 - 1.6, col: '#2a6a3a' });
  FURN['flower-pot'](group(g, c.doorX + .8, 0, .3), E, { seed: 7 }); void H; }
function rsFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 4, FH: 1.7, col: '#f4f6f6', trim: '#5aa8a0', win: 'band', entrance: 'glass', dw: 1.2, glassGround: true });
  signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .55, .4, .06], [-w * .12, H1 + .45, .12]); FURN['red-cross'](group(g, w * .3, H1 + .45, .14), E, { w: .5 });
  box(mat('#f4f4f4', .5), [2.4, .1, 1.3], [w / 2 - 1.3, H1 - .05, .6], g); for (const s of [-1, 1]) cyl(mat('#c8ccd2', .3, .7), [.04, H1 - .1, .04], [w / 2 - 1.3 + s * 1.05, (H1 - .1) / 2, 1.15], g);
  signBoard(E, g, 'IGD', '#e82a2a', '#ffffff', [.8, .26, .05], [w / 2 - 1.3, H1 + .14, 1.26]); FURN.ambulance(group(g, w / 2 - 1.3, -.12, 2.8), E, {});
  void H; }

// ------------------------------------------------------------------ ruangan: pasar
const roofIn = (c: { g: THREE.Group; E: any; w: number; d: number; put: (n: string, x: number, z: number, ry?: number, o?: any) => any }, h = 2.5) => { FURN['market-roof'](group(c.g, 0, 0, 0), c.E, { w: c.w, d: c.d, h }); for (const x of [-c.w / 2 + .08, 0, c.w / 2 - .08]) for (let z = -.2; z > -c.d; z -= 2.4) c.put('market-post', x, z, 0, { h }); };
const R_LOS: RoomSpec = { id: 'los-pasar', name: 'los pasar', d: 6, h: 2.5, open: true, door: 0, words: ['pasar', 'pasar tradisional', 'belanja', 'sayur', 'buah', 'lapak', 'menawar', 'tawar', 'bumbu', 'telur', 'kios'], floor: () => concF()(),
  furnish: c => { const { w } = c; roofIn(c);
    const L = -w / 2 + .85, Rx = w / 2 - .85;
    [['sayur', -1.3], ['bumbu', -3.0], ['telur', -4.7]].forEach(([k, z], i) => c.put('market-stall', L, z as number, Math.PI / 2, { text: k as string, seed: i + 1 }));
    [['buah', -1.3], ['kue', -3.0], ['baju', -4.7]].forEach(([k, z], i) => c.put('market-stall', Rx, z as number, -Math.PI / 2, { text: k as string, seed: i + 11 }));
    c.put('market-stall', -.45, -2.6, -Math.PI / 2, { text: 'sayur', seed: 21, w: 1.2 }); c.put('market-stall', .45, -2.6, Math.PI / 2, { text: 'buah', seed: 22, w: 1.2 });
    c.put('sacks', -.4, -4.6, 0, { n: 4 }); c.put('crates', 1.2, -4.9, 0, { text: 'sayur' });
    c.spot('sayur', L + .9, -1.3, -Math.PI / 2, 'talk'); c.spot('penjual', -w / 2 + .22, -1.3, Math.PI / 2, 'serve', { npc: 'penjual' });
    c.spot('buah', Rx - .9, -1.3, Math.PI / 2, 'talk'); c.spot('penjual2', w / 2 - .22, -1.3, -Math.PI / 2, 'serve', { npc: 'penjual' });
    c.spot('lapak', L + .9, -3.0, -Math.PI / 2, 'talk'); c.spot('penjual3', -w / 2 + .22, -3.0, Math.PI / 2, 'serve', { npc: 'penjual' });
    c.spot('pilih', -1.3, -2.6, Math.PI / 2, 'shop'); c.spot('pembeli', Rx - .9, -4.7, Math.PI / 2, 'shop', { npc: 'pembeli' }); c.spot('tengah', -1.8, -1.0, 0); } };
const R_LOS_BASAH: RoomSpec = { id: 'los-basah', name: 'los basah', d: 5, h: 2.5, open: true, words: ['los ikan', 'ikan', 'daging', 'ayam potong', 'los basah', 'los daging', 'pasar ikan', 'udang', 'tukang daging'], floor: () => tile('#c8ccc8', 6)(),
  furnish: c => { const { w } = c; roofIn(c); const L = -w / 2 + .85, Rx = w / 2 - .85;
    c.put('market-stall', L, -1.4, Math.PI / 2, { text: 'ikan', col: '#2a7ac8', seed: 31 }); c.put('market-stall', L, -3.4, Math.PI / 2, { text: 'ikan', col: '#2a7ac8', seed: 32 });
    c.put('market-stall', Rx, -1.4, -Math.PI / 2, { text: 'daging', col: '#e84a3a', seed: 33 }); c.put('market-stall', Rx, -3.4, -Math.PI / 2, { text: 'daging', col: '#e84a3a', seed: 34 });
    c.put('crates', 0, -4.3, 0, { text: 'buah', n: 3 });
    c.spot('ikan', L + .9, -1.4, -Math.PI / 2, 'talk'); c.spot('penjual-ikan', -w / 2 + .22, -1.4, Math.PI / 2, 'serve', { npc: 'penjual' });
    c.spot('daging', Rx - .9, -3.4, Math.PI / 2, 'talk'); c.spot('penjual-daging', w / 2 - .22, -3.4, -Math.PI / 2, 'serve', { npc: 'penjual' }); c.spot('tengah', 0, -2.4, 0); } };

// ------------------------------------------------------------------ ruangan: mall
const R_ATRIUM: RoomSpec = { id: 'atrium', name: 'dalam mall', d: 6.5, h: 2.6, door: 2.8, words: ['mall', 'mal', 'plaza', 'pusat perbelanjaan', 'jalan-jalan', 'atrium', 'cuci mata'], floor: () => marbleF()(), wall: '#f4f2ee', wall2: '#c8b898', ceil: '#fbfaf8',
  furnish: c => { const { w, d } = c; c.wall('store-front', 'left', .45, { w: 2.4, h: 2.4, text: 'FASHION', seed: 1 }); c.wall('store-front', 'left', -.55, { w: 2.4, h: 2.4, text: 'SEPATU', sub: 'sepatu', seed: 2 });
    c.wall('store-front', 'right', .5, { w: 2.2, h: 2.4, text: 'GADGET', sub: 'gadget', seed: 3, col: '#1a1a1e' }); c.wall('store-front', 'back', -.55, { w: 2.6, h: 2.4, text: 'BIOSKOP', sub: 'gadget', seed: 4, col: '#7a1a2a' });
    c.put('round-planter', -.3, -3.3); c.put('bench', -1.5, -3.3, -Math.PI / 2); c.put('bench', .9, -3.3, Math.PI / 2); c.put('kiosk', 1.7, -1.5, Math.PI / 2, { text: 'INFORMASI' });
    for (const [x, z] of [[-1.5, -1.5], [1.2, -1.5], [-1.5, -5], [1.2, -5]]) c.put('ceiling-panel', x, z, 0, { h: 2.6 });
    c.spot('bangku', -1.5, -3.3, -Math.PI / 2, 'sit', { seat: .28 }); c.spot('info', 1.05, -1.5, Math.PI / 2, 'talk'); c.spot('petugas', 2.35, -1.5, -Math.PI / 2, 'serve', { npc: 'petugas' });
    c.spot('etalase', -w / 2 + 1.1, -4.4, -Math.PI / 2, 'look'); c.spot('pengunjung', .9, -3.3, Math.PI / 2, 'sit', { seat: .28, npc: 'pengunjung' }); c.spot('tengah', .2, -1.2, 0); void d; } };
const R_FASHION: RoomSpec = { id: 'toko-baju', name: 'toko baju', d: 5, h: 2.6, door: -2.8, words: ['beli pakaian', 'beli baju', 'membeli baju', 'belanja baju', 'butik', 'fashion', 'mencoba baju', 'gaun baru', 'toko baju', 'kasir', 'membayar', 'bayar'], floor: () => woodF('#d8b890')(), wall: '#f8f2ec', wall2: '#e8c8c0', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; c.put('clothes-rack', -1.6, -1.8, 0, { seed: 5 }); c.put('clothes-rack', -1.6, -3.2, 0, { seed: 6 }); c.put('clothes-rack', .4, -2.5, Math.PI / 2, { seed: 7 });
    c.put('mannequin', -3.4, -.7, 0, { seed: 1 }); c.put('mannequin', 3.4, -.7, 0, { seed: 2 }); c.wall('mirror', 'left', -.3); c.wall('fitting-room', 'right', -.6, { col: '#7a3a5a' });
    c.put('counter', 2.4, -d + 1.0, 0, { w: 1.6, col: '#2a2a2e', col2: '#e8c8c0' }); for (const [x, z] of [[-1.2, -1.5], [1.2, -1.5], [-1.2, -3.6], [1.2, -3.6]]) c.put('ceiling-panel', x, z, 0, { h: 2.6 });
    c.spot('rak', -1.6, -2.5, Math.PI / 2, 'shop'); c.spot('cermin', -w / 2 + .7, -3.2, -Math.PI / 2, 'look'); c.spot('kasir', 2.4, -d + 1.65, Math.PI, 'talk'); c.spot('penjaga', 2.4, -d + .4, 0, 'serve', { npc: 'kasir' }); c.spot('tengah', 0, -1.2, 0); } };
const R_FOOD: RoomSpec = { id: 'food-court', name: 'food court', d: 5.5, h: 2.6, words: ['food court', 'foodcourt', 'makan di mall', 'restoran cepat saji', 'makan siang', 'jajan'], floor: () => tile('#e8e4dc', 5)(), wall: '#f4efe6', wall2: '#e8a050', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; const names = [['MIE AYAM', 'Rp 18.000'], ['AYAM GEPREK', 'Rp 22.000'], ['ES TEH', 'Rp 8.000']];
    names.forEach(([t, s], i) => c.wall('food-stall', 'back', -1 + i, { w: 2.3, text: t, sub: s, seed: i + 2 }));
    for (const [x, z] of [[-2.2, -1.4], [.2, -1.4], [-1.0, -2.8], [1.6, -2.8]]) c.put('cafe-table', x, z, 0, { col: '#e8e2d6' }); for (const [x, z] of [[-1.5, -1.6], [1.2, -1.6], [-1.2, -4], [1.2, -4]]) c.put('ceiling-panel', x, z, 0, { h: 2.6 });
    const sx = -(w / 2 - 1.2 - .05) + 0; void sx;
    c.spot('meja', -2.65, -1.4, Math.PI / 2, 'eat', { seat: .28 }); c.spot('meja2', -1.75, -1.4, -Math.PI / 2, 'eat', { seat: .28, npc: 'tamu' }); c.spot('meja3', 1.15, -2.8, Math.PI / 2, 'eat', { seat: .28, npc: 'tamu' });
    c.spot('gerai', 0, -d + 1.3, Math.PI, 'talk'); c.spot('penjual', 0, -d + .2, 0, 'serve', { npc: 'penjual' }); c.spot('tengah', 2.6, -1.0, 0); } };

// ------------------------------------------------------------------ ruangan: kos
const R_KOS_HALL: RoomSpec = { id: 'lorong-kos', name: 'lorong kos', d: 4.2, door: 1.2, words: ['kos', 'kost', 'kosan', 'indekos', 'anak kos', 'tempat kos', 'ibu kos', 'bapak kos'], floor: () => tile('#e0d8c8', 5)(), wall: '#f2ecd8', wall2: '#c8b890', ceil: '#f8f4ec',
  furnish: c => { const { w } = c; c.wall('room-door', 'left', .45, { text: '1' }); c.wall('room-door', 'left', -.45, { text: '2' }); c.wall('dispenser', 'right', -.35); c.wall('mini-fridge', 'right', -.7);
    c.put('motorbike', w / 2 - .42, -1.1, Math.PI / 2, { col: '#c83a3a' }); c.put('chair', .2, -3.3, 0, { col: '#3a6ac8' }); c.wall('clock', 'back', -.5); c.put('ceiling-lamp', 0, -1.4, 0, { col: '#f4f4f0' }); c.put('ceiling-lamp', 0, -3, 0, { col: '#f4f4f0' });
    c.spot('pintu-kamar', -w / 2 + .75, -1.3, -Math.PI / 2, 'look'); c.spot('ibu-kos', .2, -3.3, 0, 'sit', { seat: .28, npc: 'ibu kos' }); c.spot('dispenser', w / 2 - .75, -2.75, Math.PI / 2, 'serve'); c.spot('tengah', -.4, -1.2, 0); } };
const R_KAMAR_KOS: RoomSpec = { id: 'kamar-kos', name: 'kamar kos', d: 3.2, door: -1.3, words: ['kamar kos', 'kamarnya', 'tidur', 'kasur', 'rebahan', 'begadang', 'mie instan', 'belajar', 'skripsi', 'tugas'], floor: () => tile('#e8e0d0', 5)(), wall: '#e8eef4', wall2: '#a8c0d8', ceil: '#fbfbfb',
  furnish: c => { const { w, d, R } = c; c.wall('bed', 'back', .55, { col: R() > .5 ? '#c8d8f0' : '#f0d0d8', w: .8 }); c.wall('desk', 'left', .1); c.put('office-chair', -w / 2 + .72, -1.5, Math.PI / 2); c.wall('wardrobe', 'right', .75);
    c.wall('drying-rack', 'left', -.75); c.put('low-table', .2, -1.2); c.wall('fan', 'back', -.4); c.wall('window', 'back', -.1, { w: .6, h: .6 }); c.wall('mini-fridge', 'right', -.6); c.put('ceiling-lamp', 0, -1.6, 0, { col: '#f4f4f0' });
    c.spot('kasur', .55 * (w / 2 - .45), -d + .75, 0, 'lie', { seat: .3 }); c.spot('tepi-kasur', .55 * (w / 2 - .45), -d + 1.35, 0, 'sit', { seat: .3 }); c.spot('meja', -w / 2 + .72, -1.5, -Math.PI / 2, 'type', { seat: .3 }); c.spot('tengah', .6, -.7, 0); } };

// ------------------------------------------------------------------ ruangan: bank
const R_BANK: RoomSpec = { id: 'aula-bank', name: 'dalam bank', d: 6.2, h: 2.3, door: 2.2, words: ['bank', 'teller', 'menabung', 'tabungan', 'setor', 'transfer', 'rekening', 'antre di bank', 'nomor antrean', 'antrean', 'atm', 'tarik tunai', 'satpam'], floor: () => marbleF()(), wall: '#f2efe8', wall2: '#1c4a8a', ceil: '#fbfaf6',
  furnish: c => { const { w, d } = c; c.put('teller-counter', -.7, -d + 1.3, 0, { w: 3.4, n: 2 }); c.wall('queue-screen', 'back', -.2, { text: 'A-027', sub: 'LOKET 1' }); c.wall('plant', 'back', .95, { h: 1.3 });
    c.wall('atm', 'left', .8); c.wall('atm', 'left', .5, { col: '#c83a3a' }); c.put('waiting-chairs', -.9, -2.6, Math.PI, { n: 4, col: '#1c4a8a' }); c.put('waiting-chairs', -.9, -1.6, Math.PI, { n: 4, col: '#1c4a8a' });
    c.put('office-desk', w / 2 - 1.0, -2.6, Math.PI / 2); c.put('office-chair', w / 2 - .45, -2.6, Math.PI / 2); c.put('office-chair', w / 2 - 1.55, -2.6, -Math.PI / 2); c.put('queue-post', 1.0, -.9, Math.PI / 2, { w: 1.2 });
    for (const [x, z] of [[-1.2, -1.6], [1.2, -1.6], [-1.2, -4.4], [1.2, -4.4]]) c.put('ceiling-panel', x, z, 0, { h: 2.3 });
    c.spot('teller', -1.55, -d + 1.95, Math.PI, 'talk'); c.spot('teller-1', -1.55, -d + .62, 0, 'serve', { npc: 'teller' }); c.spot('teller2', .15, -d + 1.95, Math.PI, 'talk'); c.spot('teller-2', .15, -d + .62, 0, 'serve', { npc: 'teller' });
    c.spot('antre', -.75, -2.6, Math.PI, 'wait', { seat: .27 }); c.spot('antre2', -1.35, -1.6, Math.PI, 'wait', { seat: .27, npc: 'nasabah' });
    c.spot('atm', -w / 2 + .85, -d / 2 + .8 * (d / 2 - .3), -Math.PI / 2, 'talk'); c.spot('cs', w / 2 - 1.55, -2.6, Math.PI / 2, 'sit', { seat: .3 }); c.spot('petugas-cs', w / 2 - .45, -2.6, -Math.PI / 2, 'sit', { seat: .3, npc: 'cs' });
    c.spot('satpam', c.w / 2 - .5, -.8, -Math.PI * .75, 'stand', { npc: 'satpam' }); c.spot('tengah', .2, -1.1, 0); } };
const R_KREDIT: RoomSpec = { id: 'ruang-kredit', name: 'ruang kredit', d: 3.6, h: 2.3, words: ['kredit', 'pinjaman', 'pinjam uang', 'kur', 'modal usaha', 'cicilan', 'mengajukan', 'agunan'], floor: () => carpetFlat('#3a4a6a')(), wall: '#ece8e0', wall2: '#1c4a8a', ceil: '#fbfaf6',
  furnish: c => { const { d } = c; c.put('boss-desk', 0, -d + 1.2, 0); c.put('big-chair', 0, -d + .6, 0); c.put('chair', -.3, -d + 2.0, Math.PI, { col: '#1c4a8a', h: .3 }); c.put('chair', .3, -d + 2.0, Math.PI, { col: '#1c4a8a', h: .3 });
    c.wall('file-cabinet', 'back', -.8); c.wall('safe', 'back', .85); c.wall('frame', 'left', 0, { w: .6, h: .45, seed: 31 }); c.wall('plant', 'right', .6, { h: 1.2 }); c.put('ceiling-panel', 0, -1.8, 0, { h: 2.3 });
    c.spot('kursi-pegawai', 0, -d + .62, 0, 'sit', { seat: .32, npc: 'pegawai bank' }); c.spot('meja', .3, -d + 2.0, Math.PI, 'sit', { seat: .3 }); c.spot('depan-meja', -.3, -d + 2.2, Math.PI, 'talk'); c.spot('tengah', .9, -1, 0); } };
function carpetFlat(col: string) { return () => texMat(T.tile(col, 2), .95, [2, 2]); }

// ------------------------------------------------------------------ ruangan: sekolah
const R_KELAS: RoomSpec = { id: 'kelas', name: 'ruang kelas', d: 6, h: 2.1, door: 2.6, words: ['sekolah', 'kelas', 'belajar', 'pelajaran', 'ujian', 'murid', 'siswa', 'mengajar', 'guru', 'papan tulis', 'ulangan', 'bel masuk'], floor: () => tile('#e8e2d2', 6)(), wall: '#f4f0e0', wall2: '#8ab08a', ceil: '#fbfaf4',
  furnish: c => { const { w, d } = c; c.wall('blackboard', 'back', -.15); c.put('office-desk', -2.5, -d + 1.1, Math.PI, { col: '#c89a6a' }); c.put('chair', -2.5, -d + .58, 0, { col: '#8a5a3a', h: .3 });
    c.wall('window', 'left', .3, { w: 1.4, h: .8 }); c.wall('window', 'left', -.5, { w: 1.4, h: .8 }); c.wall('clock', 'back', .75); c.wall('frame', 'back', -.8, { w: .4, h: .5, seed: 41 }); c.wall('lockers', 'right', .55, { n: 4 }); c.wall('plant', 'right', -.2);
    const cols = [-2.0, -.65, .7, 2.05], rows = [-d + 2.4, -d + 3.4, -d + 4.4]; let k = 0;
    for (const z of rows) for (const x of cols) { c.put('school-desk', x, z, Math.PI, { seed: k }); k++; }
    for (const [x, z] of [[-1.3, -1.8], [1.3, -1.8], [-1.3, -4], [1.3, -4]]) c.put('ceiling-panel', x, z, 0, { h: 2.1 });
    const st = (x: number, z: number) => ({ x, z: z + .02 });
    const hero = st(-.65, rows[1]); c.spot('bangku', hero.x, hero.z, Math.PI, 'sit', { seat: .27 });
    const npcSeats = [[-2.0, rows[0]], [.7, rows[0]], [2.05, rows[1]], [-2.0, rows[2]], [.7, rows[2]], [.7, rows[1]]];
    npcSeats.forEach(([x, z], i) => { const p = st(x, z); c.spot('siswa' + (i + 1), p.x, p.z, Math.PI, 'sit', { seat: .27, npc: 'siswa' }); });
    c.spot('papan', .6, -d + .85, 0, 'talk', { npc: 'guru' }); c.spot('depan-kelas', -.9, -d + 1.0, 0, 'talk'); c.spot('tengah', 1.4, -1.0, 0); void w; } };
const R_GURU: RoomSpec = { id: 'ruang-guru', name: 'ruang guru', d: 4, h: 2.1, door: -2.4, words: ['ruang guru', 'kepala sekolah', 'dipanggil guru', 'wali kelas', 'bk', 'guru bk'], floor: () => tile('#e4dccc', 5)(), wall: '#f2ecdc', wall2: '#a89878', ceil: '#fbfaf4',
  furnish: c => { const { d } = c; for (const x of [-1.4, 1.2]) { c.put('office-desk', x, -2.1, 0, { col: '#c89a6a' }); c.put('office-chair', x, -2.62, Math.PI); c.put('chair', x, -1.55, Math.PI, { col: '#8a5a3a', h: .28 }); }
    c.wall('file-cabinet', 'back', -.8); c.wall('file-cabinet', 'back', -.55); c.wall('whiteboard', 'back', .3, { text: 'JADWAL' }); c.wall('trophy-case', 'left', .1); c.wall('plant', 'right', .7); c.put('ceiling-panel', 0, -2, 0, { h: 2.1 });
    c.spot('guru', -1.4, -2.62, 0, 'sit', { seat: .3, npc: 'guru' }); c.spot('kursi', -1.4, -1.55, Math.PI, 'sit', { seat: .28 }); c.spot('meja-guru', 1.2, -2.62, 0, 'type', { seat: .3 }); c.spot('tengah', .2, -.9, 0); void d; } };
const R_KANTIN: RoomSpec = { id: 'kantin', name: 'kantin sekolah', d: 4.4, h: 2.1, words: ['kantin', 'jam istirahat', 'istirahat', 'jajan', 'bekal'], floor: () => tile('#e8dcc8', 5)(), wall: '#f4ecd8', wall2: '#e8a050', ceil: '#fbfaf4',
  furnish: c => { const { w } = c; c.wall('food-stall', 'back', -.35, { w: 2.4, text: 'KANTIN', sub: 'NASI GORENG Rp 10.000', col: '#2a8a4a' }); c.wall('drink-fridge', 'back', .7);
    c.put('dining-set', -1.6, -1.8, 0, { col: '#c8a070' }); c.put('dining-set', 1.4, -1.8, 0, { col: '#c8a070' }); c.put('ceiling-panel', -1, -2, 0, { h: 2.1 }); c.put('ceiling-panel', 1, -2, 0, { h: 2.1 });
    c.spot('meja', -1.9, -1.35, Math.PI, 'eat', { seat: .28 }); c.spot('meja2', -1.3, -2.25, 0, 'eat', { seat: .28, npc: 'siswa' }); c.spot('meja3', 1.1, -1.35, Math.PI, 'eat', { seat: .28, npc: 'siswa' });
    c.spot('jajan', -.35 * (w / 2 - 1.25), -4.4 + 1.3, Math.PI, 'talk'); c.spot('penjual', -.35 * (w / 2 - 1.25), -4.4 + .2, 0, 'serve', { npc: 'penjual' }); c.spot('tengah', .1, -.8, 0); } };

// ------------------------------------------------------------------ ruangan: rumah sakit
const R_RS_LOBI: RoomSpec = { id: 'lobi-rs', name: 'lobi rumah sakit', d: 6, h: 2.3, door: 2.4, words: ['rumah sakit', 'rs', 'puskesmas', 'klinik', 'berobat', 'pendaftaran', 'antre', 'ruang tunggu', 'igd', 'dibawa ke rumah sakit'], floor: () => tile('#eef2f2', 6)(), wall: '#f4f8f8', wall2: '#5aa8a0', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; c.put('reg-counter', -1.2, -d + 1.3, 0, { w: 2.6 }); c.wall('queue-screen', 'right', .2, { text: 'B-014', sub: 'POLI UMUM' });
    c.put('waiting-chairs', .9, -2.5, Math.PI, { n: 5, col: '#5aa8a0' }); c.put('waiting-chairs', .9, -1.5, Math.PI, { n: 5, col: '#5aa8a0' }); c.wall('wheelchair', 'left', .7); c.wall('plant', 'left', -.2, { h: 1.3 }); c.wall('plant', 'back', .95, { h: 1.3 });
    for (const [x, z] of [[-1.3, -1.5], [1.3, -1.5], [-1.3, -4.2], [1.3, -4.2]]) c.put('ceiling-panel', x, z, 0, { h: 2.3 });
    c.spot('pendaftaran', -1.2, -d + 1.95, Math.PI, 'talk'); c.spot('petugas', -1.2, -d + .65, 0, 'serve', { npc: 'petugas' });
    c.spot('antre', .6, -2.5, Math.PI, 'wait', { seat: .27 }); c.spot('ruang-tunggu', 1.5, -1.5, Math.PI, 'wait', { seat: .27 }); c.spot('pasien-antre', 1.2, -2.5, Math.PI, 'wait', { seat: .27, npc: 'pasien' });
    c.spot('tengah', -.6, -1.0, 0); void w; } };
const R_PERIKSA: RoomSpec = { id: 'ruang-periksa', name: 'ruang periksa', d: 4.2, h: 2.3, door: -2.4, words: ['dokter', 'periksa', 'diperiksa', 'memeriksa', 'konsultasi', 'poli', 'keluhan', 'resep', 'ruang dokter', 'didiagnosis', 'stetoskop'], floor: () => tile('#e8f0f0', 6)(), wall: '#f2f8f8', wall2: '#8ac0d8', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; c.put('doctor-desk', -1.0, -2.1, 0); c.put('office-chair', -1.0, -2.68, Math.PI); c.put('chair', -1.0, -1.5, Math.PI, { col: '#5a8ab8', h: .28 });
    c.wall('exam-bed', 'back', .55); c.put('hosp-curtain', .55 * (w / 2 - .36) - .55, -d + .9, Math.PI / 2, { w: 1.4 }); c.put('iv-pole', w / 2 - .35, -d + .4); c.wall('monitor-cart', 'right', .5); c.wall('file-cabinet', 'left', -.6); c.wall('frame', 'left', .3, { w: .5, h: .6, seed: 51 });
    c.put('ceiling-panel', -1, -2, 0, { h: 2.3 }); c.put('ceiling-panel', 1.2, -2.6, 0, { h: 2.3 });
    c.spot('dokter', -1.0, -2.68, 0, 'sit', { seat: .3, npc: 'dokter' }); c.spot('kursi-pasien', -1.0, -1.5, Math.PI, 'sit', { seat: .28 });
    c.spot('ranjang', .55 * (w / 2 - .36), -d + .75, 0, 'lie', { seat: .3 }); c.spot('tengah', .6, -.8, 0); } };
const R_INAP: RoomSpec = { id: 'rawat-inap', name: 'kamar rawat inap', d: 4.4, h: 2.3, words: ['rawat inap', 'dirawat', 'opname', 'kamar pasien', 'menjenguk', 'jenguk', 'infus', 'ranjang rumah sakit', 'perawat', 'sembuh', 'sakit parah'], floor: () => tile('#e8eef0', 6)(), wall: '#eef6f4', wall2: '#8ac0b0', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; const bx1 = -.55 * (w / 2 - .4), bx2 = .55 * (w / 2 - .4);
    c.wall('hosp-bed', 'back', -.55); c.wall('hosp-bed', 'back', .55, { col2: '#c8e0c8' }); c.put('hosp-curtain', 0, -d + 1.1, Math.PI / 2, { w: 1.8 }); c.put('iv-pole', bx1 - .55, -d + .5); c.put('iv-pole', bx2 + .55, -d + .5); c.put('monitor-cart', bx1 + .55, -d + .35);
    c.put('chair', bx1 + .7, -d + 1.5, -Math.PI / 2, { col: '#5aa8a0', h: .28 }); c.wall('window', 'left', 0, { w: 1.2, h: .8 }); c.wall('clock', 'right', .3); c.wall('plant', 'right', .85); c.put('ceiling-panel', -1, -2, 0, { h: 2.3 }); c.put('ceiling-panel', 1, -2, 0, { h: 2.3 });
    c.spot('ranjang', bx1, -d + .75, 0, 'lie', { seat: .3 }); c.spot('jenguk', bx1 + .7, -d + 1.5, -Math.PI / 2, 'sit', { seat: .28 }); c.spot('ranjang2', bx2, -d + .75, 0, 'lie', { seat: .3, npc: 'pasien' });
    c.spot('perawat', bx2 - .6, -d + 1.6, Math.PI * .8, 'stand', { npc: 'perawat' }); c.spot('tengah', 0, -1.0, 0); } };

// ------------------------------------------------------------------ katalog
export function moreBuildings(): Record<string, BuildingDef> {
  return {
    pasar: { name: 'pasar', w: 8.4, words: ['pasar', 'pasar tradisional'], sign: 'PASAR RAKYAT', signCol: '#2a6a5a', cols: ['#e8e8e8'], h: 2.5, doorX: 0, glassFront: true, facade: c => pasarFacade(c), rooms: [R_LOS, R_LOS_BASAH] },
    mall: { name: 'mall', w: 9, words: ['mall', 'mal', 'plaza'], sign: 'CITY MALL', signCol: '#7a1a4a', cols: ['#e8e4dc'], h: 2.6, doorX: -1.6, glassFront: true, facade: c => mallFacade(c), rooms: [R_ATRIUM, R_FASHION, R_FOOD] },
    kos: { name: 'rumah kos', w: 4.4, words: ['kos', 'kost', 'kosan'], sign: 'TERIMA KOS', signCol: '#2a6a9a', cols: ['#f2e2c2', '#d8e4d0', '#e8d8f0', '#f8e0c8'], h: 1.9, doorX: -1.2, facade: c => kosFacade(c), rooms: [R_KOS_HALL, R_KAMAR_KOS, { ...R_BATH, words: ['kamar mandi', 'mandi', 'wc', 'toilet', 'antre mandi'] }] },
    bank: { name: 'bank', w: 6.6, words: ['bank'], sign: 'BANK NUSANTARA', signCol: '#1c4a8a', cols: ['#ece6da'], h: 2.3, doorX: -.4, glassFront: true, facade: c => bankFacade(c), rooms: [R_BANK, R_KREDIT] },
    sekolah: { name: 'sekolah', w: 7.2, words: ['sekolah', 'sd', 'smp', 'sma', 'smk'], sign: 'SEKOLAH NUSANTARA', signCol: '#2a5a3a', cols: ['#f2ead2', '#e8eef2', '#f4e8d8'], h: 2.1, doorX: -2.4, facade: c => schoolFacade(c), rooms: [R_KELAS, R_GURU, R_KANTIN] },
    rs: { name: 'rumah sakit', w: 7.6, words: ['rumah sakit', 'rs', 'puskesmas', 'klinik'], sign: 'RUMAH SAKIT SEHAT', signCol: '#2a8a7a', cols: ['#f4f6f6'], h: 2.3, doorX: -1.4, glassFront: true, facade: c => rsFacade(c), rooms: [R_RS_LOBI, R_PERIKSA, R_INAP] },
  };
}
void rb;
