/**
 * 3D Sinematik — bangunan tahap 4: stasiun, bandara, pabrik, restoran, apartemen, rumah mewah,
 * rumah kampung, rumah desa (panggung), warung kelontong.
 * Dipanggil dari buildings.ts (Object.assign) setelah semua alat siap, supaya tidak ada urutan muat melingkar.
 */
import { THREE, mat, glowMat, texMat, T, box, rb, cyl, M, PLN, group, glassMat, signBoard, pick } from './kit';
import { FURN } from './furniture';
import { H1, tile, woodF, marbleF, concF, carpetF, houseFacade, R_BATH } from './buildings';
import { blockFacade } from './buildings2';
import type { BuildingDef, RoomSpec, LotCtx } from './buildings';

// ------------------------------------------------------------------ fasad
function stationFacade(c: LotCtx) { const { g, E, w } = c; const wall = texMat(T.plaster('#f2ead8'), .9); const H = 3.4;
  for (const [a, b] of [[-w / 2, c.doorX - 1.3], [c.doorX + 1.3, w / 2]] as [number, number][]) { box(wall, [b - a, H1 + .3, .2], [(a + b) / 2, (H1 + .3) / 2, -.1], g);
    const n = Math.floor((b - a) / 1.1); for (let k = 0; k < n; k++) { const x = a + (k + .5) * (b - a) / n; box('#2a3a4a', [.55, 1.1, .04], [x, 1.0, .01], g); box(mat('#9cc3d8', .1, .3), [.48, 1.02, .02], [x, 1.0, .03], g); box(mat('#f4f0e0'), [.62, .08, .1], [x, 1.6, .05], g); } }
  box(wall, [w, H - H1 - .3, .2], [0, H1 + .3 + (H - H1 - .3) / 2, -.1], g); box(mat('#a8583a', .8), [w + .6, .12, 1.6], [0, H + .1, -.4], g, [.1, 0, 0]);
  box(mat('#2a4a8a', .6), [2.9, .16, .3], [c.doorX, H1 + .38, .02], g);
  signBoard(E, g, c.sign, c.signCol, '#ffffff', [Math.min(w * .5, 3.6), .4, .06], [0, H - .4, .06]); FURN.clock(group(g, c.doorX, H1 + 1.1, .05), E, {});
  box(mat('#d8d2c6', .7), [3, .08, 1.2], [c.doorX, .04, .6], g); for (const s of [-1, 1]) cyl(mat('#f4f0e0', .6), [.1, H1 + .2, .1], [c.doorX + s * 1.35, (H1 + .2) / 2, .25], g);
  if (!c.interior) box(mat('#2a2a2e'), [2.4, H1, .05], [c.doorX, H1 / 2, -.12], g); }
function airportFacade(c: LotCtx) { const { g, E, w } = c; blockFacade(c, { fl: 1, FH: 1.5, col: '#e8eaee', trim: '#9aa8b8', win: 'ribbon', entrance: 'glass', dw: 1.4, glassGround: true });
  box(mat('#d8dce2', .35, .6), [w + 1.2, .14, 2.6], [0, H1 + 1.62, -.3], g, [-.08, 0, 0]); box(mat('#1c3a6a', .4, .3), [w + 1.2, .3, .06], [0, H1 + 1.5, 1.0], g);
  signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .5, .45, .06], [0, H1 + 1.15, .14]); box(mat('#3a4a5a', .4, .4), [4, .1, 1.6], [c.doorX, H1 + .05, .75], g);
  for (const s of [-1, 1]) cyl(metal(), [.06, H1, .06], [c.doorX + s * 1.8, H1 / 2, 1.4], g); FURN.luggage(group(g, c.doorX + 2.2, 0, .5), E, { n: 2, seed: 4 }); }
const metal = (col = '#c8ccd2') => mat(col, .3, .7);
function factoryFacade(c: LotCtx) { const { g, E, w } = c; const H = 3.2; const seng = texMat(T.roll(), .6, [w, 2], { metalness: .4 });
  box(texMat(T.brick('#b8684a'), .9), [w, H1 + .2, .2], [0, (H1 + .2) / 2, -.1], g); box(seng, [w, H - H1 - .2, .16], [0, H1 + .2 + (H - H1 - .2) / 2, -.08], g);
  for (let k = 0; k < 4; k++) { const x = -w / 2 + (k + .5) * w / 4; box(mat('#8a9098', .5, .4), [w / 4 - .05, .9, .1], [x, H + .45, -.4 - k * 0], g, [-.6, 0, 0]); box(mat('#bfe0f0', .1, .2), [w / 4 - .1, .8, .05], [x, H + .38, -.18], g, [.9, 0, 0]); }
  box(mat('#2a2a2e', .7), [1.6, 1.7, .05], [c.doorX, .85, .01], g); for (let y = .2; y < 1.7; y += .15) box(mat('#5a5e66', .5, .5), [1.6, .02, .02], [c.doorX, y, .04], g);
  if (c.interior) { const lf = group(g, c.doorX, 0, -.06); box(mat('#3a3a3e'), [1.0, 1.6, .03], [0, .8, 0], lf); lf.userData.slide = 1.1; c.leafOut(lf, c.doorX, 1); }
  signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .5, .42, .06], [0, H1 + .55, .06]); cyl(mat('#8a8a8a', .6, .3), [.28, 4.5, .28], [w / 2 - .6, 2.25 + H - 2, -2], g);
  box(mat('#f2c030', .6), [w, .06, .02], [0, .03, .01], g); FURN['safety-sign'](group(g, c.doorX + 1.5, 0, .02), E, {}); FURN.forklift(group(g, -w / 2 + 1.1, 0, .9, .4), E, {}); }
function restoFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 1, FH: 1.5, col: '#3a2a22', trim: '#c8a050', win: 'grid', entrance: 'double', dw: 1.0, glassGround: true });
  box(mat(c.signCol, .6), [w + .2, .5, .3], [0, H1 + .4, .15], g); signBoard(E, g, c.sign, c.signCol, '#f8e8c0', [w * .6, .4, .05], [0, H1 + .4, .32]);
  for (const x of [-w / 2 + .5, w / 2 - .5]) FURN.plant(group(g, x, 0, .35), E, { h: 1.1 }); for (const x of [-w / 2 + .4, w / 2 - .4]) { box(glowMat(E, '#ffe0a0', '#ffd080', 1.5), [.1, .2, .1], [x, 1.6, .1], g); }
  FURN.awning(group(g, 0, 0, 0), E, { w: w - .2, col: '#7a1a1a', col2: '#c8a050' }); void H; }
function aptFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 9, FH: 1.6, col: '#e8e4dc', trim: '#5a6a7a', win: 'band', entrance: 'glass', dw: 1.2, glassGround: true });
  for (let f = 1; f < 9; f++) for (const x of [-w / 4, w / 4]) { box(mat('#f4f4f0', .6), [w / 2 - .4, .06, .5], [x, H1 + .12 + f * 1.6, .25], g); box(glassMat('#cfe6f2', .4), [w / 2 - .4, .4, .02], [x, H1 + .32 + f * 1.6, .5], g); }
  box(mat('#2a3a4a', .4, .4), [3, .12, 1.6], [c.doorX, H1 + .05, .75], g); signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .45, .36, .06], [0, H1 + .6, .16]); void H; }
function mansionFacade(c: LotCtx) { const { g, E, w } = c; const wall = texMat(T.plaster('#f4f2ec'), .9); const H = 3.9, dx = c.doorX, dw = 1.0, dh = 1.7;
  box(wall, [w, H - dh, .2], [0, dh + (H - dh) / 2, -.1], g); for (const [a, b] of [[-w / 2, dx - dw / 2], [dx + dw / 2, w / 2]] as [number, number][]) box(wall, [b - a, dh, .2], [(a + b) / 2, dh / 2, -.1], g);
  for (const x of [-w / 2 + 1, w / 2 - 1, -w / 2 + 2.3, w / 2 - 2.3]) for (const y of [1.0, 2.9]) { if (Math.abs(x - dx) < 1) continue; box('#2a2a2e', [.9, 1.3, .04], [x, y, .01], g); box(mat('#7a9ab0', .05, .5), [.84, 1.24, .02], [x, y, .03], g); }
  box(mat('#2a2a2e', .4), [w + .8, .14, 1.6], [0, H + .05, -.4], g); box(mat('#f4f2ec', .6), [3, .12, 1.4], [dx, 2.05, .7], g); for (const s of [-1, 1]) cyl(mat('#f4f2ec', .4), [.12, 2.05, .12], [dx + s * 1.3, 1.02, 1.3], g);
  for (let k = 0; k < 3; k++) box(mat('#e8e2d6', .6), [2.6 - k * .2, .06, .5 - k * .1], [dx, .03 + k * .06, 1.0 - k * .1], g);
  box(mat('#3a2a1a'), [dw + .12, .08, .16], [dx, dh + .04, -.1], g); if (c.interior) for (const [hx, lw, dir] of [[dx - dw / 2, dw / 2, 1], [dx + dw / 2, -dw / 2, -1]] as [number, number, number][]) { const lf = group(g, hx, 0, -.1); const aw = Math.abs(lw) - .02, sx = Math.sign(lw); rb('#4a2a1a', [aw, dh - .02, .06], [sx * aw / 2, dh / 2, 0], lf); cyl(mat('#c8a050', .3, .8), [.015, .25, .015], [sx * (aw - .06), .85, .04], lf); c.leafOut(lf, hx, dir); }
  else box(mat('#4a2a1a'), [dw, dh, .05], [dx, dh / 2, -.06], g);
  for (const x of [-w / 2 + .5, w / 2 - .5]) FURN.palm(group(g, x, 0, 1.4), E, { seed: x > 0 ? 3 : 5, h: 3 }); FURN.car(group(g, w / 2 - 1.9, 0, 1.9, 0), E, { col: '#1a1a1e' });
  signBoard(E, g, c.sign || 'KELUARGA', '#2a2a2e', '#c8a050', [1.2, .22, .04], [dx - 1.6, 1.4, .02]); }
function kampungFacade(c: LotCtx) { houseFacade(c, { roof: '#a8583a', porch: .9 }); const { g, E, w } = c; FURN['flower-pot'](group(g, -w / 2 + .4, 0, .4), E, { seed: 3 }); FURN.chair(group(g, c.doorX + .8, 0, .5, Math.PI * .1), E, { col: '#c83a3a' }); }
function desaFacade(c: LotCtx) { const { g, E, w } = c; const wood = texMat(T.wood('#8a5a32'), .85); const H = 1.95; const dx = c.doorX, dw = .7, dh = 1.4;
  box(wood, [w, H - dh, .12], [0, dh + (H - dh) / 2, -.06], g); for (const [a, b] of [[-w / 2, dx - dw / 2], [dx + dw / 2, w / 2]] as [number, number][]) { box(wood, [b - a, dh, .12], [(a + b) / 2, dh / 2, -.06], g);
    const wx = (a + b) / 2; if (b - a > 1) { box('#3a2a1a', [.6, .6, .04], [wx, 1.0, .01], g); for (const s of [-1, 1]) box(mat('#5a7a3a'), [.28, .56, .03], [wx + s * .45, 1.0, .03], g); } }
  for (let x = -w / 2; x < w / 2; x += .22) box(mat('#6a4224', .9), [.02, H, .02], [x, H / 2, .005], g);
  const roof = texMat(T.roofTile('#8a3a22'), .85, [w, 1]); box(roof, [w + .6, .08, 1.6], [0, H + .45, -.2], g, [.5, 0, 0]); box(mat('#f4f0e0'), [w + .1, .25, .02], [0, H + .1, .02], g);
  box(texMat(T.bamboo(), .9), [w - .4, .05, .9], [0, .3, .5], g); for (const x of [-w / 2 + .3, w / 2 - .3]) cyl(mat('#6a4224'), [.05, .32, .05], [x, .15, .9], g);
  if (c.interior) { const lf = group(g, dx - dw / 2, 0, -.06); rb('#5a3a1e', [dw - .02, dh - .02, .05], [(dw - .02) / 2, dh / 2, 0], lf); c.leafOut(lf, dx - dw / 2, 1); } else box('#3a2a1a', [dw, dh, .05], [dx, dh / 2, -.04], g);
  FURN.chickens(group(g, w / 2 - .7, 0, 1.4), E, { n: 3, seed: 3 }); FURN['bamboo-clump'](group(g, -w / 2 - .3, 0, -.4), E, { seed: 7 }); }
function kelontongFacade(c: LotCtx) { const { g, E, w } = c; houseFacade(c, { roof: '#5a6a7a' }); signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .5, .3, .05], [0, 1.6, .2]);
  FURN.awning(group(g, 0, 0, 0), E, { w: w - .4, col: '#2a7a4a', col2: '#f4f4f0' }); FURN['drink-fridge'](group(g, w / 2 - .5, 0, .5, -Math.PI / 2), E, {}); }

// ------------------------------------------------------------------ ruangan: stasiun
const R_ST_HALL: RoomSpec = { id: 'hall-stasiun', name: 'hall stasiun', d: 5, h: 2.7, door: 0, words: ['stasiun', 'loket', 'tiket', 'beli tiket', 'krl', 'kereta', 'commuter', 'jadwal kereta', 'tap kartu'], floor: () => tile('#e8e2d4', 6)(), wall: '#f4eee0', wall2: '#2a5a8a', ceil: '#fbf8f0',
  furnish: c => { const { w, d } = c; c.put('reg-counter', -w / 2 + 1.5, -d + 1.0, 0, { w: 2.2, col: '#f4f0e8' }); c.wall('depart-board', 'back', .55, { w: 1.6 }); c.put('ticket-gate', 0, -d + 1.5, 0, { n: 4 });
    c.put('waiting-chairs', w / 2 - 1.1, -1.6, Math.PI, { n: 4, col: '#2a5a8a' }); c.wall('vending', 'right', -.6); c.wall('plant', 'left', .6, { h: 1.3 }); for (const [x, z] of [[-1.5, -1.6], [1.5, -1.6], [-1.5, -3.8], [1.5, -3.8]]) c.put('ceiling-panel', x, z, 0, { h: 2.7 });
    c.spot('loket', -w / 2 + 1.5, -d + 1.7, Math.PI, 'talk'); c.spot('petugas', -w / 2 + 1.5, -d + .45, 0, 'serve', { npc: 'petugas' }); c.spot('gerbang', 0, -d + 2.2, Math.PI, 'wait'); c.spot('jadwal', .55 * (w / 2 - .9), -d + 1.2, Math.PI, 'look');
    c.spot('kursi', w / 2 - 1.25, -1.6, Math.PI, 'wait', { seat: .27 }); c.spot('tengah', .4, -1.0, 0); } };
const R_PERON: RoomSpec = { id: 'peron', name: 'peron stasiun', d: 4.6, h: 2.7, open: true, words: ['peron', 'kereta datang', 'naik kereta', 'menunggu kereta', 'jalur', 'gerbong', 'kereta tiba', 'turun dari kereta', 'kereta'], floor: () => tile('#c8c4bc', 5)(),
  furnish: c => { const { w, d, g, E } = c; FURN['platform-roof'](group(g, 0, 0, -1.4), E, { w, d: 3.2, h: 2.6 }); box(mat('#f2d040', .6), [w, .005, .12], [0, .006, -d + 1.15], g);
    FURN['rail-track'](group(g, 0, -.28, -d + .55), E, { w: w + 6 }); box(mat('#8a8680', .9), [w, .28, .1], [0, -.14, -d + 1.0], g); c.put('train', 0, -d + .55, 0, { w: w - .4, col: '#f4f4f6' }).position.y = -.28;
    c.put('bench', -w / 2 + 1.2, -1.4, 0, { col: '#2a5a8a' }); c.put('bench', w / 2 - 1.2, -1.4, 0, { col: '#2a5a8a' }); c.put('depart-board', -w / 2 + .5, -2.6, Math.PI / 2, { w: 1.2, text: 'JALUR 2\nKA 10:22', on: true });
    c.put('trash', 0, -.5); c.spot('tepi-peron', -.6, -d + 1.55, Math.PI, 'wait'); c.spot('bangku-peron', -w / 2 + 1.2, -1.42, 0, 'wait', { seat: .28 }); c.spot('pintu-kereta', 1.3, -d + 1.3, Math.PI, 'stand');
    c.spot('petugas-peron', w / 2 - .6, -d + 1.7, -Math.PI * .6, 'stand', { npc: 'petugas' }); c.spot('penumpang', 2.3, -d + 1.6, Math.PI, 'wait', { npc: 'penumpang' }); c.spot('tengah', .4, -1.0, 0); } };
// bandara
const R_TERMINAL: RoomSpec = { id: 'terminal', name: 'terminal keberangkatan', d: 5.6, h: 2.8, door: 2.2, words: ['bandara', 'terminal', 'check-in', 'check in', 'bagasi', 'koper', 'paspor', 'boarding pass', 'airport', 'keberangkatan'], floor: () => marbleF()(), wall: '#eef0f2', wall2: '#5a6a7a', ceil: '#f8f8f8',
  furnish: c => { const { w, d } = c; for (const x of [-2.4, -.6]) c.put('checkin-counter', x, -d + 1.2, 0, { w: 1.4, text: x < -1 ? 'CHECK-IN 1' : 'CHECK-IN 2' }); c.wall('depart-board', 'right', -.3, { w: 1.8, text: 'BERANGKAT  GA-402  BALI  10:40\nBERANGKAT  JT-211  MEDAN  11:05' });
    c.put('luggage', 1.0, -2.2, .3, { n: 2, seed: 8 }); c.wall('plant', 'left', .75, { h: 1.5 }); for (const [x, z] of [[-1.8, -1.6], [1.8, -1.6], [-1.8, -4], [1.8, -4]]) c.put('ceiling-panel', x, z, 0, { h: 2.8 });
    c.spot('checkin', -2.4, -d + 1.95, Math.PI, 'talk'); c.spot('petugas', -2.4, -d + .5, 0, 'serve', { npc: 'petugas' }); c.spot('petugas2', -.6, -d + .5, 0, 'serve', { npc: 'petugas' }); c.spot('antre', -.6, -d + 2.1, Math.PI, 'wait');
    c.spot('jadwal', w / 2 - .9, -2.6, Math.PI / 2, 'look'); c.spot('tengah', .6, -1.2, 0); } };
const R_GATE: RoomSpec = { id: 'ruang-tunggu', name: 'ruang tunggu bandara', d: 5.2, h: 2.8, words: ['ruang tunggu', 'gate', 'boarding', 'pesawat', 'menunggu pesawat', 'penerbangan', 'delay', 'terbang', 'naik pesawat'], floor: () => carpetF('#3a4a6a')(), wall: '#eef0f2', wall2: '#5a6a7a', ceil: '#f8f8f8',
  furnish: c => { const { w, d } = c; c.wall('view-window', 'back', 0, { w: w - .6, h: 1.8, d: .2, text: 'apron', seed: 3 }); for (const z of [-2.0, -3.0]) { c.put('waiting-chairs', -1.6, z, 0, { n: 5, col: '#2a3a5a' }); c.put('waiting-chairs', 1.6, z, 0, { n: 5, col: '#2a3a5a' }); }
    c.put('checkin-counter', w / 2 - 1.0, -1.0, -Math.PI / 2, { w: 1.0, text: 'GATE 7', col: '#2a3a5a' }); c.wall('plant', 'left', -.7, { h: 1.4 });
    c.spot('kursi', -1.3, -2.0, 0, 'wait', { seat: .27 }); c.spot('kursi2', -.95, -2.0, 0, 'wait', { seat: .27, npc: 'penumpang' }); c.spot('jendela', .3, -d + .85, Math.PI, 'look'); c.spot('gate', w / 2 - 1.6, -1.0, Math.PI / 2, 'talk');
    c.spot('pramugari', w / 2 - .45, -1.0, -Math.PI / 2, 'serve', { npc: 'pramugari' }); c.spot('tengah', 0, -1.0, 0); } };
// pabrik
const R_PRODUKSI: RoomSpec = { id: 'produksi', name: 'lantai produksi', d: 6, h: 3, door: 2.6, words: ['pabrik', 'produksi', 'mesin', 'buruh', 'pekerja', 'shift', 'lini produksi', 'mandor', 'bekerja di pabrik', 'karyawan pabrik', 'helm'], floor: () => concF()(), wall: '#d8d4cc', wall2: '#e8a030', ceil: '#c8ccd2',
  furnish: c => { const { w, d } = c; c.put('conveyor', -.6, -2.3, 0, { w: w - 2.6, seed: 3 }); c.put('machine', w / 2 - .8, -2.3, -Math.PI / 2, { col: '#3a7ab8' }); c.put('machine', -.6, -d + .6, 0, { col: '#3a8a5a' }); c.put('machine', -2.4, -d + .6, 0, { col: '#c84a3a' });
    c.wall('safety-sign', 'left', -.3); c.put('pallet-boxes', -w / 2 + .7, -.9, 0, { n: 2, seed: 5 }); for (const x of [-2, 0, 2]) for (const z of [-2, -4.5]) c.put('ceiling-lamp', x, z, 0, { h: 3, col: '#5a5e66' });
    c.spot('konveyor', -1.4, -1.75, Math.PI, 'fix'); c.spot('buruh', .2, -1.75, Math.PI, 'fix', { npc: 'buruh' }); c.spot('buruh2', -.6, -2.85, 0, 'fix', { npc: 'buruh' }); c.spot('mesin', -.6, -d + 1.3, Math.PI, 'fix');
    c.spot('mandor', w / 2 - 1.6, -1.0, -Math.PI * .7, 'stand', { npc: 'mandor' }); c.spot('tengah', 1.6, -1.0, 0); } };
const R_GUDANG: RoomSpec = { id: 'gudang', name: 'gudang pabrik', d: 5, h: 3, words: ['gudang', 'stok', 'barang', 'forklift', 'muat', 'kardus', 'mengangkat', 'mengangkut'], floor: () => concF()(), wall: '#d8d4cc', wall2: '#5a7a9a', ceil: '#c8ccd2',
  furnish: c => { const { w, d } = c; c.wall('rack-shelf', 'back', -.55, { w: 2, seed: 2 }); c.wall('rack-shelf', 'back', .55, { w: 2, seed: 4 }); c.put('forklift', 1.4, -2.2, -Math.PI * .6); c.put('pallet-boxes', -1.6, -2.0, 0, { n: 3, seed: 6 }); c.put('pallet-boxes', -2.6, -2.0, 0, { n: 2, seed: 7 });
    for (const x of [-1.6, 1.6]) c.put('ceiling-lamp', x, -2.5, 0, { h: 3, col: '#5a5e66' });
    c.spot('rak', -.6, -d + 1.25, Math.PI, 'look'); c.spot('kardus', -1.6, -1.25, Math.PI, 'fix'); c.spot('pekerja-gudang', 1.4, -1.3, Math.PI * .8, 'stand', { npc: 'buruh' }); c.spot('tengah', 0, -1.0, 0); void w; } };
// restoran
const R_RESTO: RoomSpec = { id: 'ruang-makan', name: 'ruang makan restoran', d: 5.4, h: 2.4, door: 2.2, words: ['restoran', 'resto', 'makan malam', 'dinner', 'memesan', 'pesan makanan', 'menu', 'pelayan', 'reservasi', 'kencan', 'makan bersama'], floor: () => woodF('#7a4a2a')(), wall: '#f2e6d2', wall2: '#7a1a1a', ceil: '#f4ecdc',
  furnish: c => { const { w, d } = c; const tables: [number, number][] = [[-1.9, -1.5], [0, -1.5], [-1.9, -3.4], [0, -3.4]];
    for (const [x, z] of tables) { c.put('dine-table', x, z, 0, { col2: '#7a1a1a' }); c.put('chair', x, z - .5, 0, { col: '#3a2a1a', h: .3 }); c.put('chair', x, z + .5, Math.PI, { col: '#3a2a1a', h: .3 }); }
    c.wall('aquarium', 'right', -.2); c.wall('frame', 'back', -.5, { w: .8, h: .55, seed: 41 }); c.wall('plant', 'back', .4, { h: 1.4 }); c.put('chandelier', -1, -2.4, 0, { h: 2.4 }); c.wall('menu-board', 'left', .7, { text: 'MENU' });
    c.put('reception', w / 2 - .9, -.9, -Math.PI / 2, { w: .9, text: 'RESERVASI', col2: '#7a1a1a' });
    c.spot('meja', -1.9, -1.0, Math.PI, 'eat', { seat: .3 }); c.spot('meja-lawan', -1.9, -2.0, 0, 'eat', { seat: .3 }); c.spot('meja2', 0, -3.9, 0, 'eat', { seat: .3, npc: 'tamu' }); c.spot('meja3', 0, -2.9, Math.PI, 'eat', { seat: .3, npc: 'tamu' });
    c.spot('pelayan', -1.1, -1.5, -Math.PI / 2, 'serve', { npc: 'pelayan' }); c.spot('kasir', w / 2 - 1.5, -.9, Math.PI / 2, 'talk'); c.spot('tengah', 1.2, -1.2, 0); } };
const R_RESTO_DAPUR: RoomSpec = { id: 'dapur-resto', name: 'dapur restoran', d: 3.6, h: 2.4, words: ['dapur restoran', 'koki', 'chef', 'memasak', 'masakan', 'dapur', 'wajan', 'menggoreng'], floor: () => tile('#d8dcdc', 6)(), wall: '#f4f4f4', wall2: '#8a9098', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; c.wall('kitchen-line', 'back', -.25, { w: 3 }); c.put('workbench', 0, -1.4, 0, { col: '#c8ccd2' }); c.wall('fridge', 'right', .3); c.wall('goods-shelf', 'left', 0); for (const x of [-1.2, 1.2]) c.put('ceiling-panel', x, -1.8, 0, { h: 2.4 });
    c.spot('kompor', -.6, -d + .8, Math.PI, 'cook'); c.spot('koki', .6, -d + .8, Math.PI, 'cook', { npc: 'koki' }); c.spot('meja-saji', 0, -.8, Math.PI, 'serve'); c.spot('tengah', 1.2, -1.0, 0); void w; } };
// apartemen
const R_APT_LOBI: RoomSpec = { id: 'lobi-apartemen', name: 'lobi apartemen', d: 5, h: 2.6, door: 1.4, doorKind: 'lift', words: ['apartemen', 'lobi apartemen', 'lobi', 'tower', 'unit', 'penghuni', 'satpam'], floor: () => marbleF()(), wall: '#ebe6de', wall2: '#2a2a2e', ceil: '#f8f8f6',
  furnish: c => { const { w, d } = c; c.put('reception', -1, -d + 1.6, 0, { w: 1.8, text: c.sign, col2: '#2a2a2e' }); c.wall('big-sofa', 'left', -.1, { col: '#c8b8a0' }); c.wall('plant', 'right', .7, { h: 1.5 }); c.put('chandelier', -.3, -2.4, 0, { h: 2.6 });
    c.wall('frame', 'right', -.3, { w: .9, h: .6, seed: 12 });
    c.spot('resepsionis', -1, -d + 2.3, Math.PI, 'talk'); c.spot('satpam', -1, -d + 1.0, 0, 'serve', { npc: 'satpam' }); c.spot('lift', 1.4, -d + .75, Math.PI, 'wait'); c.spot('sofa', -w / 2 + .4, -2.3, Math.PI / 2, 'sit', { seat: .27 }); c.spot('tengah', .6, -1.0, 0); } };
const R_APT_UNIT: RoomSpec = { id: 'unit', name: 'unit apartemen', d: 4.4, h: 2.3, door: -1.6, words: ['unit', 'apartemennya', 'ruang tengah', 'jendela kota', 'pemandangan kota', 'sofa', 'tv', 'menonton', 'balkon'], floor: () => woodF('#c8a078')(), wall: '#f2f0ec', wall2: '#5a6a7a', ceil: '#fafafa',
  furnish: c => { const { w, d, R } = c; c.wall('view-window', 'back', .3, { w: 2.6, h: 1.4, d: .4, text: 'city', seed: 7 }); c.wall('sofa', 'left', .1, { col: pick(R, ['#3a4a5a', '#a89880', '#5a7a6a']), w: 1.4 }); c.put('coffee-table', -.9, -2.0, Math.PI / 2);
    c.wall('tv-stand', 'right', .1); c.put('rug', -.6, -2.0, 0, { col: '#5a6a7a', w: 1.6, d: 1.1 }); c.put('kitchen-island', 1.0, -.9, 0, { w: 1.1 }); c.wall('plant', 'back', -.9, { h: 1.2 }); c.put('ceiling-lamp', -.4, -2, 0, { col: '#2a2a2e', h: 2.3 });
    c.spot('sofa', -w / 2 + .35, -1.9, Math.PI / 2, 'sit', { seat: .27 }); c.spot('sofa2', -w / 2 + .35, -2.4, Math.PI / 2, 'sit', { seat: .27 }); c.spot('jendela', .3, -d + .75, Math.PI, 'look'); c.spot('dapur', 1.0, -.35, Math.PI, 'cook'); c.spot('tengah', .2, -1.4, 0); } };
const R_APT_KAMAR: RoomSpec = { id: 'kamar-apartemen', name: 'kamar apartemen', d: 3.4, h: 2.3, words: ['kamar', 'tidur', 'kasur', 'bangun', 'istirahat'], floor: () => woodF('#b8906a')(), wall: '#eceef2', wall2: '#8a9ab0', ceil: '#fafafa',
  furnish: c => { const { w, d } = c; c.wall('bed', 'back', -.3, { col: '#e8eef4', w: 1.2 }); c.wall('view-window', 'right', -.2, { w: 1.6, h: 1.2, d: .5, text: 'city', seed: 11 }); c.wall('wardrobe', 'left', .5); c.put('ceiling-lamp', 0, -1.6, 0, { col: '#f4f4f0', h: 2.3 });
    c.spot('kasur', -.3 * (w / 2 - .65), -d + .75, 0, 'lie', { seat: .3 }); c.spot('tepi-kasur', -.3 * (w / 2 - .65), -d + 1.4, 0, 'sit', { seat: .3 }); c.spot('jendela', w / 2 - .7, -1.8, Math.PI / 2, 'look'); c.spot('tengah', .2, -.8, 0); } };
// rumah mewah
const R_MANSION_HALL: RoomSpec = { id: 'ruang-tamu-mewah', name: 'ruang tamu mewah', d: 5.6, h: 2.9, door: 2.0, words: ['rumah mewah', 'mansion', 'ruang tamu', 'tamu', 'piano', 'tangga', 'sofa', 'kaya', 'konglomerat', 'crazy rich'], floor: () => marbleF()(), wall: '#f4f0e8', wall2: '#c8a050', ceil: '#fbf8f2',
  furnish: c => { const { w, d } = c; c.put('stairs', -w / 2 + .7, -1.4, 0, { w: .9, h: 2.8 }); c.put('big-sofa', .9, -3.4, 0, { col: '#f0e6d4' }); c.put('coffee-table', .9, -2.5, 0); c.put('rug', .9, -2.7, 0, { col: '#7a5a3a', w: 2.6, d: 1.8 });
    c.put('armchair', 2.4, -2.4, -Math.PI / 2); c.put('piano', -1.0, -d + 1.0, 0); c.put('chandelier', .8, -2.6, 0, { h: 2.9 }); c.wall('frame', 'back', .5, { w: 1.1, h: .75, seed: 88 }); c.wall('plant', 'right', .8, { h: 1.6 });
    c.spot('sofa', .6, -3.45, 0, 'sit', { seat: .3 }); c.spot('sofa2', 1.3, -3.45, 0, 'sit', { seat: .3, npc: 'nyonya' }); c.spot('kursi', 2.4, -2.4, -Math.PI / 2, 'sit', { seat: .3 }); c.spot('piano', -1.0, -d + 1.75, Math.PI, 'type', { seat: .3 });
    c.spot('tangga', -w / 2 + .7, -.75, Math.PI, 'look'); c.spot('pembantu', w / 2 - .5, -1.0, -Math.PI / 2, 'stand', { npc: 'pembantu' }); c.spot('tengah', .4, -1.2, 0); } };
const R_MANSION_DAPUR: RoomSpec = { id: 'dapur-mewah', name: 'dapur mewah', d: 3.8, h: 2.6, door: -1.6, words: ['dapur', 'masak', 'memasak', 'sarapan', 'makan', 'kopi'], floor: () => marbleF()(), wall: '#f4f4f2', wall2: '#2a2a2e', ceil: '#fafafa',
  furnish: c => { const { w, d } = c; c.wall('kitchen', 'back', -.2, { w: 3.2, col: '#2a2a2e' }); c.wall('fridge', 'back', .9, { col: '#c8ccd2' }); c.put('kitchen-island', 0, -1.6, 0, { w: 1.8 });
    c.spot('kompor', .3, -d + .75, Math.PI, 'cook'); c.spot('meja', -.5, -1.15, Math.PI, 'eat', { seat: .32 }); c.spot('koki', -1.0, -d + .75, Math.PI, 'cook', { npc: 'pembantu' }); c.spot('tengah', 1.4, -.9, 0); void w; } };
const R_MANSION_KAMAR: RoomSpec = { id: 'kamar-utama', name: 'kamar utama', d: 4, h: 2.6, door: 1.6, words: ['kamar', 'tidur', 'kasur', 'bangun', 'istirahat', 'walk-in', 'lemari'], floor: () => woodF('#8a5a3a')(), wall: '#f2ece4', wall2: '#a89070', ceil: '#fbf8f4',
  furnish: c => { const { w, d } = c; c.wall('bed', 'back', -.3, { col: '#f4f0e8', w: 1.5 }); c.wall('wardrobe', 'left', .3); c.wall('wardrobe', 'left', -.4); c.put('armchair', w / 2 - .7, -1.6, -Math.PI * .7); c.put('rug', -.4, -2, 0, { col: '#c8b89a', w: 1.8, d: 1.2 }); c.put('chandelier', -.3, -2, 0, { h: 2.6 });
    c.spot('kasur', -.3 * (w / 2 - .85), -d + .75, 0, 'lie', { seat: .3 }); c.spot('tepi-kasur', -.3 * (w / 2 - .85), -d + 1.5, 0, 'sit', { seat: .3 }); c.spot('kursi', w / 2 - .7, -1.6, -Math.PI * .7, 'sit', { seat: .3 }); c.spot('tengah', .6, -.8, 0); } };
const R_KOLAM: RoomSpec = { id: 'kolam', name: 'kolam renang', d: 5, h: 3.2, open: true, words: ['kolam', 'kolam renang', 'berenang', 'renang', 'taman belakang', 'halaman belakang', 'bersantai'], floor: () => tile('#e8e2d4', 3)(),
  furnish: c => { const { w, d } = c; c.put('pool', -.4, -2.9, 0, { w: w - 3, d: 2.2 }); c.put('sunbed', w / 2 - .7, -2.4, 0); c.put('sunbed', w / 2 - .7, -3.5, 0, { col2: '#e8a030' }); c.put('beach-umbrella', w / 2 - 1.3, -3.0, 0, { col: '#2a7ac8' });
    for (const x of [-w / 2 + .4, w / 2 - .4]) for (const z of [-1, -d + .5]) c.put('palm', x, z, 0, { seed: (x * 3 + z) | 0, h: 2.6 }); c.put('flower-bed', -1, -d + .4, 0, { w: 3 }); c.put('flower-bed', 1.5, -.5, 0, { w: 1.6, seed: 9 });
    c.spot('tepi-kolam', -.4, -1.5, Math.PI, 'look'); c.spot('kursi-santai', w / 2 - .7, -2.25, 0, 'sit', { seat: .25 }); c.spot('tengah', -1.6, -1.0, 0); } };
// rumah kampung & desa & kelontong
const R_KMP_TAMU: RoomSpec = { id: 'ruang-tamu', name: 'ruang tamu', d: 3.4, door: .9, words: ['ruang tamu', 'rumah', 'tamu', 'menonton', 'tv', 'tikar', 'lesehan'], floor: () => tile('#d8c8b0', 4)(), wall: '#e8f0e0', wall2: '#5a8a6a', ceil: '#f4f4ec',
  furnish: c => { const { w, d } = c; c.put('rug', -.2, -1.9, 0, { col: '#8a3a2a', w: 1.6, d: 1.1 }); c.put('low-table', -.2, -1.9); c.wall('tv-stand', 'right', -.1); c.wall('frame', 'back', -.4, { w: .55, h: .4, seed: 5 }); c.wall('clock', 'back', .3); c.wall('fan', 'left', .6); c.put('ceiling-lamp', -.2, -1.8, 0, { col: '#f4f4f0' });
    c.spot('lesehan', -.75, -1.9, Math.PI / 2, 'sit', { seat: .05 }); c.spot('lesehan2', .35, -1.9, -Math.PI / 2, 'sit', { seat: .05 }); c.spot('tengah', .4, -1.0, 0); c.spot('pintu', 0, -.6, Math.PI); void w; void d; } };
const R_KMP_DAPUR: RoomSpec = { id: 'dapur', name: 'dapur', d: 3, words: ['dapur', 'masak', 'memasak', 'makan', 'sarapan', 'kompor'], floor: () => tile('#c8ccc8', 5)(), wall: '#eeeae0', wall2: '#a8885a', ceil: '#f4f4ec',
  furnish: c => { const { w, d } = c; c.wall('kitchen', 'back', -.2, { w: 2.2 }); c.put('dining-set', .2, -1.1, 0, { col: '#a8784a', col2: '#7a4a2a' }); c.put('ceiling-lamp', .2, -1.2);
    c.spot('kompor', .4, -d + .75, Math.PI, 'cook'); c.spot('meja', -.2, -.65, Math.PI, 'eat', { seat: .28 }); c.spot('tengah', 1.0, -1.0, 0); void w; } };
const R_DESA: RoomSpec = { id: 'rumah-panggung', name: 'rumah kayu desa', d: 3.6, words: ['rumah', 'pulang', 'rumah nenek', 'rumah kakek', 'gubuk', 'rumah kayu', 'balai', 'tikar'], floor: () => woodF('#8a5a32')(), wall: '#a87a4a', wall2: '#6a4424', ceil: '#8a6a4a',
  furnish: c => { const { w, d } = c; c.put('rug', 0, -1.9, 0, { col: '#c8a050', w: 1.8, d: 1.2 }); c.put('low-table', 0, -1.9); c.wall('wardrobe', 'right', .5, { col: '#6a4224' }); c.wall('frame', 'back', 0, { w: .5, h: .4, seed: 17 }); c.put('ceiling-lamp', 0, -1.8, 0, { col: '#3a2a1a', h: 1.9 }); c.wall('bed', 'left', .55, { col: '#e8d0b0', w: .9 });
    c.spot('lesehan', -.55, -1.9, Math.PI / 2, 'sit', { seat: .05 }); c.spot('lesehan2', .55, -1.9, -Math.PI / 2, 'sit', { seat: .05, npc: 'nenek' }); c.spot('tengah', .5, -.8, 0); void w; void d; } };
const R_KELONTONG: RoomSpec = { id: 'warung-kelontong', name: 'warung kelontong', d: 3.6, words: ['warung', 'kelontong', 'toko kelontong', 'beli', 'jajan', 'rokok', 'sembako', 'mi instan', 'gula', 'beras'], floor: () => tile('#e8e4dc', 4)(), wall: '#f2eee0', wall2: '#2a7a4a', ceil: '#f8f8f0',
  furnish: c => { const { w, d } = c; c.put('counter', 0, -1.3, 0, { w: 2.2, col: '#2a7a4a', col2: '#f2c030' }); c.wall('goods-shelf', 'back', -.4); c.wall('goods-shelf', 'back', .4); c.wall('drink-fridge', 'right', .2); c.put('sacks', -w / 2 + .5, -.7, 0, { n: 3 }); c.put('ceiling-lamp', 0, -1.6);
    c.spot('beli', .2, -.75, Math.PI, 'shop'); c.spot('penjual', 0, -1.95, 0, 'serve', { npc: 'penjual' }); c.spot('rak', -.4 * (w / 2 - .6), -d + 1.0, Math.PI, 'look'); c.spot('tengah', .8, -.6, 0); } };

// ------------------------------------------------------------------ katalog
export function moreBuildings3(): Record<string, BuildingDef> {
  return {
    stasiun: { name: 'stasiun', w: 9, words: ['stasiun', 'kereta', 'krl', 'peron', 'commuter'], sign: 'STASIUN KOTA', signCol: '#2a4a8a', cols: ['#f2ead8'], h: 2.7, doorX: 0, facade: c => stationFacade(c), rooms: [R_ST_HALL, R_PERON] },
    bandara: { name: 'bandara', w: 9, words: ['bandara', 'airport', 'pesawat', 'terminal', 'penerbangan'], sign: 'BANDARA NUSANTARA', signCol: '#1c3a6a', cols: ['#e8eaee'], h: 2.8, doorX: 2.2, glassFront: true, facade: c => airportFacade(c), rooms: [R_TERMINAL, R_GATE] },
    pabrik: { name: 'pabrik', w: 8.4, words: ['pabrik', 'buruh', 'produksi', 'gudang'], sign: 'PT SENTOSA MAKMUR', signCol: '#3a4a5a', cols: ['#d8d4cc'], h: 3, doorX: 2.6, facade: c => factoryFacade(c), rooms: [R_PRODUKSI, R_GUDANG] },
    restoran: { name: 'restoran', w: 7, words: ['restoran', 'resto', 'pelayan', 'koki', 'chef'], sign: 'RESTORAN BUMI', signCol: '#5a1a1a', cols: ['#3a2a22'], h: 2.4, doorX: 2.2, glassFront: true, facade: c => restoFacade(c), rooms: [R_RESTO, R_RESTO_DAPUR] },
    apartemen: { name: 'apartemen', w: 6.4, words: ['apartemen', 'apartment', 'unit', 'tower'], sign: 'GRAND RESIDENCE', signCol: '#2a2a2e', cols: ['#e8e4dc'], h: 2.6, doorX: -1, glassFront: true, facade: c => aptFacade(c), rooms: [R_APT_LOBI, R_APT_UNIT, R_APT_KAMAR] },
    'rumah-mewah': { name: 'rumah mewah', w: 8.4, words: ['rumah mewah', 'mansion', 'istana', 'konglomerat', 'crazy rich', 'kolam renang'], sign: '', signCol: '#2a2a2e', cols: ['#f4f2ec'], h: 2.9, doorX: 2.0, facade: c => mansionFacade(c), rooms: [R_MANSION_HALL, R_MANSION_DAPUR, R_MANSION_KAMAR, R_KOLAM] },
    'rumah-kampung': { name: 'rumah kampung', w: 4.2, words: ['rumah', 'pulang', 'di rumah', 'kampung'], cols: ['#e8f0e0', '#f2e2c2', '#d8e4f0', '#f4d8d0', '#e8e0f0'], doorX: -.9, h: 1.9, facade: c => kampungFacade(c), rooms: [R_KMP_TAMU, R_KMP_DAPUR, { ...R_BATH, d: 2 }] },
    'rumah-desa': { name: 'rumah desa', w: 4.6, words: ['rumah', 'pulang', 'rumah nenek', 'rumah kakek', 'desa', 'gubuk'], cols: ['#a87a4a'], doorX: -.9, h: 1.95, facade: c => desaFacade(c), rooms: [R_DESA] },
    kelontong: { name: 'warung kelontong', w: 4, words: R_KELONTONG.words, sign: 'WARUNG BU SRI', signCol: '#2a7a4a', cols: ['#f2eee0', '#e8f0e0'], doorX: 0, h: 1.9, facade: c => kelontongFacade(c), rooms: [R_KELONTONG] },
  };
}
void rb; void M; void PLN; void glassMat; void cyl;
