/**
 * 3D Sinematik — bangunan tahap L8: masjid, gereja, salon, kampus, hotel, kantor polisi.
 * Dipanggil dari buildings.ts (Object.assign) setelah semua alat siap, supaya tidak ada urutan muat melingkar.
 */
import { mat, glowMat, texMat, T, box, cyl, sph, signBoard } from './kit';
import { H1, tile, woodF, marbleF, carpetF } from './buildings';
import { blockFacade } from './buildings2';
import type { BuildingDef, RoomSpec, LotCtx } from './buildings';

// ------------------------------------------------------------------ fasad
function masjidFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 1, FH: 1.9, col: '#f4f0e6', trim: '#2a7a5a', win: 'grid', entrance: 'double', dw: 1.2 });
  const green = mat('#2a8a5a', .45, .1), gold = mat('#d8b040', .3, .6);
  cyl(mat('#f4f0e6', .8), [.9, .35, .9], [0, H + .17, -1.2], g); sph(green, [1.0, .9, 1.0], [0, H + .35, -1.2], g); cyl(gold, [.03, .35, .03], [0, H + 1.4, -1.2], g); sph(gold, [.08, .08, .08], [0, H + 1.6, -1.2], g);
  const mx = w / 2 - .35; cyl(mat('#f4f0e6', .8), [.2, H + 1.8, .2], [mx, (H + 1.8) / 2, -.3], g); box(mat('#2a7a5a', .5), [.5, .08, .5], [mx, H + .9, -.3], g); sph(green, [.24, .32, .24], [mx, H + 1.85, -.3], g); cyl(gold, [.02, .3, .02], [mx, H + 2.25, -.3], g);
  signBoard(E, g, c.sign, c.signCol, '#f4e8b0', [w * .5, .34, .06], [0, H1 + .5, .14]); box(mat('#d8d2c6', .8), [2.4, .08, .7], [c.doorX, .04, .35], g); }
function gerejaFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 1, FH: 2.1, col: '#f2ece0', trim: '#7a4a3a', win: 'grid', entrance: 'double', dw: 1.1 });
  const roof = texMat(T.roofTile('#7a3a2a'), .85, [w, 1]); for (const s of [-1, 1]) box(roof, [w / 2 + .45, .1, 3.2], [s * w / 4, H + .7, -1.4], g, [0, 0, s * -.5]);
  box(mat('#f2ece0', .8), [1.2, 1.6, .9], [0, H + .8, -.25], g); box(mat('#7a3a2a', .6), [1.4, .1, 1.1], [0, H + 1.65, -.25], g);
  const cr = mat('#f4f4f4', .4); box(cr, [.08, .7, .08], [0, H + 2.05, -.25], g); box(cr, [.4, .08, .08], [0, H + 2.18, -.25], g);
  sph(glowMat(E, '#f8e0a0', '#f2c060', .35), [.32, .32, .05], [0, H + .95, .22], g);
  signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .5, .32, .06], [0, H1 + .5, .14]); box(mat('#d8d2c6', .8), [2.2, .08, .7], [c.doorX, .04, .35], g); }
function salonFacade(c: LotCtx) { const { g, E, w } = c; blockFacade(c, { fl: 2, FH: 1.6, col: '#f4e4ea', trim: '#c86a8a', win: 'grid', entrance: 'glass', dw: .95, glassGround: true });
  signBoard(E, g, c.sign, c.signCol, '#ffffff', [w * .7, .36, .06], [0, H1 + .55, .18], 'POTONG · CREAMBATH · SMOOTHING'); }
function kampusFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 3, FH: 1.7, col: '#e8e2d4', trim: '#8a2a2a', win: 'band', entrance: 'glass', dw: 1.3, glassGround: true });
  for (const x of [-w / 2 + .3, -w / 6, w / 6, w / 2 - .3]) if (Math.abs(x - c.doorX) > .8) box(mat('#8a2a2a', .6), [.22, H, .22], [x, H / 2, .2], g);
  signBoard(E, g, c.sign, c.signCol, '#f2d890', [w * .7, .4, .06], [0, H1 + .6, .32]); }
function hotelFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 4, FH: 1.55, col: '#e4dccc', trim: '#3a2f28', win: 'ribbon', entrance: 'glass', dw: 1.3, glassGround: true });
  box(mat('#3a2f28', .4), [2.6, .14, 1.6], [c.doorX, H1 + .3, .7], g); for (const s of [-1, 1]) cyl(mat('#c8a050', .3, .7), [.04, H1 + .3, .04], [c.doorX + s * 1.2, (H1 + .3) / 2, 1.4], g);
  signBoard(E, g, c.sign, c.signCol, '#f2d890', [w * .55, .42, .06], [0, H - .4, .12]); box(mat('#8a2a2a', .9), [1.4, .02, 1.6], [c.doorX, .02, .8], g); }
function polisiFacade(c: LotCtx) { const { g, E, w } = c; const H = blockFacade(c, { fl: 2, FH: 1.7, col: '#ece6d8', trim: '#3a3a40', win: 'grid', entrance: 'double', dw: 1.1 });
  const fx = w / 2 + .1; cyl(mat('#e8e8e8', .3, .6), [.03, 3.2, .03], [fx, 1.6, .9], g); box(mat('#d02a2a', .8), [.6, .2, .01], [fx + .3, 3.0, .9], g); box(mat('#f4f4f4', .8), [.6, .2, .01], [fx + .3, 2.8, .9], g);
  box(mat('#3a3a40', .5), [w + .1, .16, .5], [0, H1 + .2, .1], g); signBoard(E, g, c.sign, c.signCol, '#f2d890', [w * .6, .36, .06], [0, H1 + .55, .3], 'POLISI REPUBLIK INDONESIA'); void H; }

// ------------------------------------------------------------------ ruangan
const R_MASJID: RoomSpec = { id: 'ruang-salat', name: 'dalam masjid', d: 5.6, h: 2.6, door: 1.4, words: ['masjid', 'musala', 'musholla', 'mushola', 'surau', 'langgar', 'berjamaah', 'salat jumat', 'jumatan', 'azan', 'adzan', 'mengaji', 'imam', 'tarawih', 'iktikaf', 'kajian'], floor: () => carpetF('#2a6a4a')(), wall: '#f4f0e6', wall2: '#2a7a5a', ceil: '#fbf8f0',
  furnish: c => { const { w, d } = c; box(mat('#2a7a5a', .6), [1.0, 1.7, .12], [0, .85, -d + .07], c.g); box(mat('#d8b040', .3, .6), [.8, .06, .13], [0, 1.6, -d + .08], c.g); c.put('bookshelf', w / 2 - .5, -d + .3, 0, { h: 1.1 });
    box(texMat(T.wood('#7a4a2a'), .7), [.5, .9, .5], [-1.0, .45, -d + .4], c.g); c.wall('clock', 'back', .55); c.wall('window', 'left', 0, { w: 1.4, h: .9 }); c.wall('window', 'right', 0, { w: 1.4, h: .9 });
    for (let r = 0; r < 3; r++) for (let k = -2; k <= 2; k++) c.put('prayer-mat', k * .62, -d + 1.5 + r * 1.05, Math.PI, { col: ['#8a2a3a', '#2a5a8a', '#6a4a2a'][r] });
    c.put('ceiling-lamp', 0, -d / 2, 0); c.spot('imam', 0, -d + .85, Math.PI, 'pray', { npc: 'imam' }); c.spot('saf', -.62, -d + 1.5, Math.PI, 'pray'); c.spot('saf2', .62, -d + 1.5, Math.PI, 'pray', { npc: 'jamaah' }); c.spot('saf3', 0, -d + 2.55, Math.PI, 'pray');
    c.spot('rak-quran', w / 2 - .5, -d + .85, Math.PI, 'read'); c.spot('tengah', .3, -1.0, 0); } };
const R_GEREJA: RoomSpec = { id: 'ruang-ibadah', name: 'dalam gereja', d: 6.2, h: 2.8, door: 1.4, words: ['gereja', 'kebaktian', 'misa', 'ibadah minggu', 'pendeta', 'pastor', 'romo', 'paduan suara', 'jemaat', 'altar', 'natal'], floor: () => woodF('#a87a52')(), wall: '#f2ece0', wall2: '#7a4a3a', ceil: '#fbf6ec',
  furnish: c => { const { w, d } = c; box(texMat(T.wood('#6a3a22'), .6), [1.6, .9, .6], [0, .45, -d + .6], c.g); box(mat('#f4f0e6', .8), [1.7, .03, .62], [0, .91, -d + .6], c.g);
    const cr = mat('#6a3a22', .5); box(cr, [.1, 1.2, .06], [0, 1.85, -d + .05], c.g); box(cr, [.6, .1, .06], [0, 2.1, -d + .05], c.g); c.put('piano', -w / 2 + .8, -d + 1.0, Math.PI / 2);
    for (let r = 0; r < 4; r++) for (const s of [-1, 1]) c.put('bench', s * 1.0, -d + 2.2 + r * .95, 0, { col: '#7a4a2a' });
    c.wall('window', 'left', -.3, { w: .7, h: 1.4 }); c.wall('window', 'left', .5, { w: .7, h: 1.4 }); c.wall('window', 'right', -.3, { w: .7, h: 1.4 }); c.wall('window', 'right', .5, { w: .7, h: 1.4 }); c.put('ceiling-lamp', 0, -d / 2, 0);
    c.spot('mimbar', .4, -d + 1.25, 0, 'talk', { npc: 'pendeta' }); c.spot('bangku', -1.0, -d + 2.15, Math.PI, 'sit', { seat: .3 }); c.spot('bangku2', 1.0, -d + 2.15, Math.PI, 'sit', { seat: .3, npc: 'jemaat' }); c.spot('bangku3', -1.0, -d + 3.1, Math.PI, 'pray', { seat: .3 });
    c.spot('tengah', 0, -1.0, 0); } };
const R_SALON: RoomSpec = { id: 'salon', name: 'dalam salon', d: 4.4, words: ['salon', 'creambath', 'smoothing', 'catok', 'mewarnai rambut', 'cat rambut', 'keramas', 'potong rambut', 'menata rambut', 'nail art', 'facial', 'make up', 'rias'], floor: () => tile('#f4ecee', 4)(), wall: '#f8eef0', wall2: '#c86a8a', ceil: '#ffffff',
  furnish: c => { const { w, d } = c; for (const u of [-.55, .15]) { c.wall('mirror', 'back', u); c.put('barber-chair', u * (w / 2 - .4), -d + .9, 0, { col: '#e88aa8' }); } c.wall('basin', 'back', .78); c.wall('wall-shelf', 'right', -.2); c.wall('plant', 'right', .7, { h: 1.0 });
    c.put('sofa', -w / 2 + .55, -1.5, Math.PI / 2, { col: '#e8c0cc' }); c.put('ceiling-panel', 0, -1.5); c.put('ceiling-panel', 0, -3);
    c.spot('kursi', -.55 * (w / 2 - .4), -d + .92, 0, 'sit', { seat: .3 }); c.spot('penata', -.55 * (w / 2 - .4) + .35, -d + 1.3, Math.PI * .8, 'serve', { npc: 'penata rambut' }); c.spot('kursi2', .15 * (w / 2 - .4), -d + .92, 0, 'sit', { seat: .3, npc: 'pelanggan salon' });
    c.spot('antre', -w / 2 + .55, -1.5, Math.PI / 2, 'wait', { seat: .3 }); c.spot('tengah', .3, -1, 0); } };
const R_KULIAH: RoomSpec = { id: 'ruang-kuliah', name: 'ruang kuliah', d: 5.4, h: 2.5, door: 1.3, words: ['kampus', 'kuliah', 'universitas', 'mahasiswa', 'mahasiswi', 'dosen', 'skripsi', 'perkuliahan', 'kelas kuliah', 'presentasi', 'seminar', 'semester', 'fakultas', 'wisuda'], floor: () => tile('#e4e0d8', 5)(), wall: '#eeeae2', wall2: '#8a2a2a', ceil: '#fbfaf6',
  furnish: c => { const { w, d } = c; c.wall('screen', 'back', 0, { w: 1.8, h: 1.0 }); c.put('office-desk', w / 2 - 1.0, -d + .8, 0); c.put('office-chair', w / 2 - 1.0, -d + .35, 0);
    for (let r = 0; r < 3; r++) for (const x of [-1.3, -.45, .45, 1.3]) { c.put('school-desk', x, -d + 2.0 + r * 1.0, Math.PI, { col: '#c8a070' }); c.put('chair', x, -d + 2.45 + r * 1.0, Math.PI, { col: '#3a4a6a', h: .3 }); }
    c.wall('window', 'left', 0, { w: 2.0, h: .9 }); c.wall('clock', 'right', .4); c.put('ceiling-panel', -1, -2, 0, { h: 2.5 }); c.put('ceiling-panel', 1, -2, 0, { h: 2.5 });
    c.spot('dosen', -.3, -d + 1.0, 0, 'talk', { npc: 'dosen' }); c.spot('bangku', -.45, -d + 2.45, Math.PI, 'sit', { seat: .3 }); c.spot('bangku2', .45, -d + 2.45, Math.PI, 'sit', { seat: .3, npc: 'mahasiswa' }); c.spot('bangku3', -1.3, -d + 3.45, Math.PI, 'type', { seat: .3 });
    c.spot('depan', .5, -d + 1.1, 0, 'talk'); c.spot('tengah', 1.6, -1.0, 0); } };
const R_PERPUS: RoomSpec = { id: 'perpustakaan', name: 'perpustakaan', d: 4.6, h: 2.5, words: ['perpustakaan', 'perpus', 'membaca buku', 'meminjam buku', 'referensi', 'jurnal', 'belajar', 'mengerjakan skripsi'], floor: () => carpetF('#5a6a7a')(), wall: '#f0ece2', wall2: '#4a3a2a', ceil: '#fbfaf6',
  furnish: c => { const { w, d } = c; for (const u of [-.6, 0, .6]) c.wall('bookshelf', 'back', u, { h: 1.9 }); c.wall('bookshelf', 'left', .3, { h: 1.9 }); c.wall('bookshelf', 'right', .3, { h: 1.9 });
    c.put('meeting-table', 0, -2.0, 0, { w: 1.6 }); c.put('chair', -.45, -2.0, Math.PI / 2, { h: .3 }); c.put('chair', .45, -2.0, -Math.PI / 2, { h: .3 }); c.put('ceiling-panel', 0, -2, 0, { h: 2.5 }); c.put('floor-lamp', w / 2 - .5, -1.0, 0);
    c.spot('meja', -.45, -2.0, Math.PI / 2, 'read', { seat: .3 }); c.spot('meja2', .45, -2.0, -Math.PI / 2, 'read', { seat: .3, npc: 'mahasiswa' }); c.spot('rak', 0, -d + .8, Math.PI, 'look'); c.spot('tengah', .8, -1.0, 0); } };
const R_HOTEL_LOBI: RoomSpec = { id: 'lobi-hotel', name: 'lobi hotel', d: 5.4, h: 2.7, door: 1.6, words: ['hotel', 'penginapan', 'check in hotel', 'resepsionis hotel', 'lobi hotel', 'menginap', 'reservasi kamar', 'kunci kamar'], floor: () => marbleF()(), wall: '#efe6d6', wall2: '#3a2f28', ceil: '#fbf6ec',
  furnish: c => { const { w, d } = c; c.put('reception', -.4, -d + 1.1, 0, { w: 2.2, col: '#3a2f28', col2: '#c8a050' }); c.wall('frame', 'back', -.4, { w: 1.2, h: .5, seed: 9 }); c.wall('plant', 'back', .85, { h: 1.4 });
    c.put('chandelier', 0, -d / 2, 0); c.put('big-sofa', w / 2 - .7, -2.2, -Math.PI / 2, { col: '#8a6a4a' }); c.put('coffee-table', w / 2 - 1.5, -2.2, 0); c.put('rug', w / 2 - 1.3, -2.2, 0, { col: '#8a2a2a' });
    c.spot('resepsionis', -.4, -d + .55, 0, 'serve', { npc: 'resepsionis' }); c.spot('meja-resepsionis', -.4, -d + 1.75, Math.PI, 'talk'); c.spot('sofa', w / 2 - .75, -2.2, -Math.PI / 2, 'sit', { seat: .3 }); c.spot('tengah', -.6, -1.2, 0); } };
const R_KAMAR_HOTEL: RoomSpec = { id: 'kamar-hotel', name: 'kamar hotel', d: 4.0, words: ['kamar hotel', 'kamar nomor', 'room service', 'menginap', 'istirahat di hotel'], floor: () => carpetF('#8a7a6a')(), wall: '#ece4d4', wall2: '#5a4a3a', ceil: '#fbf6ec',
  furnish: c => { const { w, d } = c; c.put('bed', -.35 * (w / 2 - .6), -d + .9, 0, { col: '#f4f4f4' }); c.wall('frame', 'back', -.35, { w: .9, h: .45, seed: 21 }); c.put('desk', w / 2 - .45, -1.6, -Math.PI / 2); c.put('chair', w / 2 - .9, -1.6, Math.PI / 2, { h: .3 });
    c.wall('window', 'right', -.6, { w: 1.2, h: 1.0 }); c.wall('wardrobe', 'left', .75); c.put('floor-lamp', w / 2 - .4, -d + .5, 0);
    c.spot('kasur', -.35 * (w / 2 - .6), -d + .75, 0, 'lie', { seat: .3 }); c.spot('tepi-kasur', -.35 * (w / 2 - .6), -d + 1.45, 0, 'sit', { seat: .3 }); c.spot('meja', w / 2 - .9, -1.6, Math.PI / 2, 'type', { seat: .3 });
    c.spot('jendela', w / 2 - .6, -d + .9, -Math.PI / 2, 'look'); c.spot('tengah', 0, -1.0, 0); } };
const R_SPKT: RoomSpec = { id: 'spkt', name: 'ruang pelayanan polisi', d: 5.0, h: 2.4, door: 1.2, words: ['kantor polisi', 'polsek', 'polres', 'polda', 'polisi', 'melapor', 'lapor polisi', 'laporan polisi', 'spkt', 'kehilangan', 'surat kehilangan', 'skck', 'pengaduan'], floor: () => tile('#dcd8d0', 4)(), wall: '#ece8dc', wall2: '#5a4a2a', ceil: '#fbfaf6',
  furnish: c => { const { w, d } = c; c.put('reception', -.3, -d + 1.1, 0, { w: 2.4, col: '#5a4a2a', col2: '#d8b040' }); c.wall('frame', 'back', -.6, { w: .5, h: .6, seed: 41 }); c.wall('frame', 'back', 0, { w: .5, h: .6, seed: 42 }); c.wall('file-cabinet', 'back', .85);
    c.put('flag-pole', -w / 2 + .4, -d + .4, 0); c.put('waiting-chairs', .9, -1.7, Math.PI, { n: 3, col: '#5a4a2a' }); c.wall('clock', 'left', .3); c.put('ceiling-panel', 0, -2, 0, { h: 2.4 });
    c.spot('petugas', -.3, -d + .55, 0, 'serve', { npc: 'polisi' }); c.spot('loket', -.3, -d + 1.75, Math.PI, 'talk'); c.spot('antre', .9, -1.7, Math.PI, 'wait', { seat: .28 }); c.spot('tengah', -.6, -1.0, 0); } };
const R_PERIKSA_POL: RoomSpec = { id: 'ruang-penyidik', name: 'ruang penyidik', d: 3.6, h: 2.4, words: ['penyidik', 'diperiksa', 'diinterogasi', 'interogasi', 'saksi', 'berita acara', 'bap', 'tersangka', 'ditahan', 'menyelidiki'], floor: () => tile('#d0ccc4', 4)(), wall: '#e4e0d6', wall2: '#4a4a50', ceil: '#f4f4f0',
  furnish: c => { const { d } = c; c.put('office-desk', 0, -d + 1.3, 0); c.put('office-chair', 0, -d + .75, 0); c.put('chair', 0, -d + 1.95, Math.PI, { col: '#4a4a50', h: .3 }); c.wall('file-cabinet', 'back', .8); c.wall('frame', 'left', 0, { w: .6, h: .45, seed: 43 });
    c.put('ceiling-lamp', 0, -d / 2, 0); c.spot('penyidik', 0, -d + .78, 0, 'sit', { seat: .32, npc: 'polisi' }); c.spot('kursi', 0, -d + 1.95, Math.PI, 'sit', { seat: .3 }); c.spot('tengah', .8, -1, 0); } };

// ------------------------------------------------------------------ katalog
export function moreBuildings4(): Record<string, BuildingDef> {
  return {
    masjid: { name: 'masjid', w: 6.4, words: ['masjid', 'musala', 'musholla', 'mushola', 'surau', 'langgar'], sign: 'MASJID AL-IKHLAS', signCol: '#2a7a5a', cols: ['#f4f0e6'], h: 2.6, doorX: 0, facade: c => masjidFacade(c), rooms: [R_MASJID] },
    gereja: { name: 'gereja', w: 6.0, words: ['gereja'], sign: 'GEREJA KASIH', signCol: '#7a4a3a', cols: ['#f2ece0'], h: 2.8, doorX: 0, facade: c => gerejaFacade(c), rooms: [R_GEREJA] },
    salon: { name: 'salon', w: 4.4, words: ['salon', 'salon kecantikan'], sign: 'SALON CANTIK', signCol: '#c86a8a', cols: ['#f4e4ea'], h: 2.2, doorX: -1.1, glassFront: true, facade: c => salonFacade(c), rooms: [R_SALON] },
    kampus: { name: 'kampus', w: 8.2, words: ['kampus', 'universitas', 'kuliah'], sign: 'UNIVERSITAS NUSANTARA', signCol: '#8a2a2a', cols: ['#e8e2d4'], h: 2.5, doorX: -2.4, glassFront: true, facade: c => kampusFacade(c), rooms: [R_KULIAH, R_PERPUS] },
    hotel: { name: 'hotel', w: 7.4, words: ['hotel', 'penginapan', 'menginap'], sign: 'HOTEL MELATI', signCol: '#3a2f28', cols: ['#e4dccc'], h: 2.7, doorX: -1.6, glassFront: true, facade: c => hotelFacade(c), rooms: [R_HOTEL_LOBI, R_KAMAR_HOTEL] },
    'kantor-polisi': { name: 'kantor polisi', w: 6.6, words: ['kantor polisi', 'polsek', 'polres', 'polda'], sign: 'POLSEK KOTA', signCol: '#5a4a2a', cols: ['#ece6d8'], h: 2.4, doorX: -1.4, facade: c => polisiFacade(c), rooms: [R_SPKT, R_PERIKSA_POL] },
  };
}
