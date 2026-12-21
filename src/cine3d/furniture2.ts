/**
 * 3D Sinematik — perabot tahap 3: pasar, bank, sekolah, rumah sakit, mall, kos.
 * Aturan sama dengan furniture.ts: digambar di titik asal, lantai y=0, depan menghadap +z, mengembalikan tapak [x, z].
 */
import { THREE, mat, glowMat, texMat, T, textT, box, rb, rb2, cyl, sph, cone, M, PLN, rng, pick, glassMat } from './kit';
import type { Furn, FO } from './furniture';

const DS = THREE.DoubleSide;
const metal = (c = '#b8bcc2', r = .3) => mat(c, r, .8);
const textMat = (key: string, text: string, o: Parameters<typeof textT>[2], glow = 0) => { const t = textT(key, text, o); return new THREE.MeshStandardMaterial({ map: t, roughness: .6, emissive: new THREE.Color('#ffffff'), emissiveMap: t, emissiveIntensity: glow }); };
const lampL = (g: THREE.Object3D, x: number, y: number, z: number, col = '#ffd8a0', i = 1.2, r = 3.5, night = false) => { (g.userData.lamps ??= []).push([x, y, z, col, i, r, night]); };

// barang dagangan pasar per jenis
const GOODS: Record<string, { cols: string[]; shape: 'ball' | 'long' | 'fish' | 'box' | 'leaf' | 'cloth' }> = {
  sayur: { cols: ['#4a9a3a', '#6ab84a', '#e8742a', '#c83a2a', '#3a7a2a', '#f2d24a'], shape: 'leaf' },
  buah: { cols: ['#f2c030', '#e8742a', '#c83a2a', '#7ab83a', '#e8d040', '#8a3a6a'], shape: 'ball' },
  ikan: { cols: ['#a8b8c8', '#8a9aa8', '#c8d0d8', '#e8a0a0'], shape: 'fish' },
  daging: { cols: ['#c84a4a', '#b83a3a', '#e8a090', '#f4e0c8'], shape: 'long' },
  bumbu: { cols: ['#e8a030', '#c84a2a', '#8a5a2a', '#f2d070', '#6a3a1a', '#f4f0e0'], shape: 'ball' },
  telur: { cols: ['#f4e8d0', '#e8d0a8', '#f8f2e8'], shape: 'ball' },
  baju: { cols: ['#c83a5a', '#3a6ac8', '#e8b030', '#4a9a5a', '#8a4ac8', '#f4f4f4'], shape: 'cloth' },
  kue: { cols: ['#e8a0b0', '#7ab84a', '#f2d070', '#c8885a', '#f4f0e0'], shape: 'box' },
};
function pile(g: THREE.Object3D, kind: string, x0: number, x1: number, y: number, z: number, R: () => number) {
  const G = GOODS[kind] ?? GOODS.sayur; const n = Math.round((x1 - x0) / .12);
  for (let k = 0; k < n; k++) for (let r = 0; r < 2; r++) { const x = x0 + (k + .5) * (x1 - x0) / n + (R() - .5) * .03, zz = z + (r - .5) * .16, c = pick(R, G.cols), yy = y + r * .02;
    if (G.shape === 'ball') { const s = .035 + R() * .02; sph(mat(c, .6), [s, s, s], [x, yy + s, zz], g); sph(mat(c, .6), [s, s, s], [x + .03, yy + s * 2.3, zz + .02], g); }
    else if (G.shape === 'leaf') { sph(mat(c, .8), [.05, .04, .06], [x, yy + .04, zz], g); if (R() > .5) cone(mat('#3a7a2a', .8), [.02, .08, .02], [x + .02, yy + .1, zz], g); }
    else if (G.shape === 'fish') { sph(mat(c, .3, .4), [.07, .022, .025], [x, yy + .025, zz], g); cone(mat(c, .3, .4), [.02, .03, .01], [x + .08, yy + .025, zz], g, [0, 0, Math.PI / 2]); }
    else if (G.shape === 'long') { rb(mat(c, .7), [.09, .03, .06], [x, yy + .02, zz], g); }
    else if (G.shape === 'box') { rb(mat(c, .6), [.07, .04, .07], [x, yy + .02, zz], g); }
    else { rb(mat(c, .9), [.1, .025, .1], [x, yy + .015 + r * .025, zz], g); }
  }
}

export function moreFurn(): Record<string, Furn> {
  return {
    // ------------------------------------------------ pasar
    /** lapak pasar: meja kayu, tiang, terpal miring, barang menumpuk. o.text = jenis barang, o.col = warna terpal */
    'market-stall': (g, E, o) => { const R = rng(o.seed ?? 5); const w = o.w ?? 1.4, kind = o.text ?? 'sayur'; const wood = texMat(T.wood('#a8784a'), .8);
      box(wood, [w, .05, .7], [0, .5, 0], g); for (const a of [-1, 1]) for (const b of [-1, 1]) box(wood, [.05, .5, .05], [a * (w / 2 - .04), .25, b * .3], g);
      box(wood, [w, .14, .03], [0, .42, .34], g);
      const top = new THREE.Group(); top.userData.noObst = true; g.add(top);
      for (const a of [-1, 1]) { box(wood, [.05, 1.6, .05], [a * (w / 2 - .03), .8, -.33], top); box(wood, [.05, 1.4, .05], [a * (w / 2 - .03), .7, .33], top); }
      const tarp = new THREE.MeshStandardMaterial({ map: T.stripes(o.col ?? pick(R, ['#2a7ac8', '#e84a3a', '#f2b030', '#3a9a5a']), '#f4f4f0', 8), roughness: .85, side: DS });
      M(PLN, tarp, [w + .2, .85, 1], [0, 1.55, 0], top, [-Math.PI / 2 + .25, 0, 0]);
      pile(g, kind, -w / 2 + .08, w / 2 - .08, .525, .05, R);
      for (let k = 0; k < 2; k++) { const bx = -w / 2 + .25 + k * (w - .5); cyl(texMat(T.anyam(), .9), [.13, .12, .13], [bx, .06, .5], g); pile(g, kind, bx - .1, bx + .1, .12, .5, R); }
      if (kind === 'ikan' || kind === 'daging') { cyl(metal('#c8ccd0'), [.01, .5, .01], [0, 1.1, .15], top); for (let k = 0; k < 3; k++) rb(mat(GOODS[kind].cols[k], .7), [.06, .16, .03], [-.25 + k * .25, 1.15, .3], top); }
      if (kind === 'baju') { cyl(metal(), [.008, w, .008], [0, 1.25, -.3], top, [0, 0, Math.PI / 2]); for (let k = 0; k < 5; k++) rb(mat(pick(R, GOODS.baju.cols), .9), [.18, .3, .03], [-w / 2 + .2 + k * (w - .4) / 4, 1.05, -.3], top); }
      // timbangan
      cyl(metal('#e8e8e8'), [.07, .05, .07], [w / 2 - .18, .55, .2], g); cyl(metal('#c8ccd0'), [.08, .01, .08], [w / 2 - .18, .6, .2], g);
      return [w, .8]; },
    /** gapura & atap seng los pasar (dipasang di ruangan terbuka) */
    'market-roof': (g, E, o) => { const w = o.w ?? 8, d = o.d ?? 6, h = o.h ?? 2.5; const seng = new THREE.MeshStandardMaterial({ map: T.roll(), color: '#eef0f2', roughness: .8, metalness: .05, side: DS });
      for (const s of [-1, 1]) M(PLN, seng, [w / 2 + .3, d + .2, 1], [s * w / 4, h + .15, -d / 2], g, [-Math.PI / 2, s * .12, 0]);
      if (o.on) for (const x of [-w / 2 + .1, 0, w / 2 - .1]) for (let z = -.2; z > -d; z -= 2.4) cyl(mat('#3a5a7a', .5, .3), [.04, h + .3, .04], [x, (h + .3) / 2, z], g);
      box(mat('#3a5a7a', .5, .3), [w, .08, .08], [0, h + .02, -.2], g);
      for (let z = -1.2; z > -d; z -= 2.4) { cyl(glowMat(E, '#fff4d8', '#ffe2a0', .6), [.05, .1, .05], [-w / 4, h - .05, z], g); lampL(g, -w / 4, h - .2, z, '#ffe2a8', 1.0, 4); cyl(glowMat(E, '#fff4d8', '#ffe2a0', .6), [.05, .1, .05], [w / 4, h - .05, z], g); }
      return [.1, .1]; },
    'market-post': (g, E, o) => { cyl(mat('#3a5a7a', .5, .3), [.045, (o.h ?? 2.5) + .3, .045], [0, ((o.h ?? 2.5) + .3) / 2, 0], g); return [.1, .1]; },
    /** tumpukan peti/karung */
    'sacks': (g, E, o) => { const R = rng(o.seed ?? 9); for (let k = 0; k < (o.n ?? 4); k++) rb2(mat(pick(R, ['#e8dcb8', '#d8c8a0', '#f2ead0']), .95), [.3, .16, .2], [(k % 2) * .32 - .16, .08 + Math.floor(k / 2) * .16, (R() - .5) * .04], g); return [.66, .25]; },
    'crates': (g, E, o) => { const R = rng(o.seed ?? 11); const wood = texMat(T.wood('#c89a5a'), .85); for (let k = 0; k < (o.n ?? 3); k++) { const x = k * .36 - .36, y = 0; box(wood, [.32, .2, .24], [x, y + .1, 0], g); pile(g, o.text ?? pick(R, ['sayur', 'buah']), x - .13, x + .13, .2, 0, R); } return [1.1, .3]; },

    // ------------------------------------------------ bank
    /** meja teller: konter tinggi + kaca pembatas + nomor loket */
    'teller-counter': (g, E, o) => { const w = o.w ?? 3, n = o.n ?? 2; rb(o.col ?? '#e8e2d6', [w, .62, .5], [0, .31, 0], g); rb(mat('#3a3f48', .3), [w + .06, .04, .55], [0, .64, 0], g); box(mat(o.col2 ?? '#1c4a8a', .4, .3), [w, .1, .01], [0, .5, .252], g);
      M(PLN, glassMat('#dceaf4', .22), [w, .55, 1], [0, .94, -.02], g, undefined, false); box(metal(), [w, .03, .04], [0, 1.22, -.02], g);
      for (let k = 0; k < n; k++) { const x = -w / 2 + (k + .5) * w / n; box(metal(), [.03, .58, .04], [-w / 2 + k * w / n, .94, -.02], g); box(textMat('tel' + k, String(k + 1), { bg: o.col2 ?? '#1c4a8a', fg: '#ffffff', w: 128, h: 128 }, .4), [.16, .16, .01], [x, 1.36, -.02], g);
        rb('#2a2a2e', [.28, .18, .02], [x + .2, .76, -.15], g, [-.25, Math.PI, 0]); box(mat('#f4f4f0'), [.16, .005, .11], [x - .1, .665, .12], g); }
      return [w, .55]; },
    atm: (g, E, o) => { rb(o.col ?? '#1c4a8a', [.5, 1.25, .42], [0, .625, 0], g); rb('#2a2f3a', [.42, .3, .05], [0, .95, .2], g, [-.2, 0, 0]); box(glowMat(E, '#3a8ad8', '#5ab0ff', .8), [.34, .22, .01], [0, .95, .23], g, [-.2, 0, 0]);
      rb('#d8dce0', [.4, .05, .14], [0, .72, .25], g); box(textMat('atmsg', 'ATM', { bg: '#f2b020', fg: '#1c2a44', w: 256, h: 128 }, .5), [.44, .14, .01], [0, 1.18, .212], g); box(mat('#1a1a1e'), [.16, .02, .01], [.1, .62, .212], g);
      return [.5, .42]; },
    /** tiang antre bertali (sepanjang x) */
    'queue-post': (g, E, o) => { const w = o.w ?? 1.6, n = Math.max(2, Math.round(w / .8) + 1); for (let k = 0; k < n; k++) { const x = -w / 2 + k * w / (n - 1); cyl(metal('#c8a050'), [.02, .5, .02], [x, .25, 0], g); cyl(metal('#c8a050'), [.06, .02, .06], [x, .01, 0], g); }
      box(mat('#a82a2a', .6), [w, .04, .01], [0, .44, 0], g); return [w, .12]; },
    /** deret kursi tunggu bersambung */
    'waiting-chairs': (g, E, o) => { const n = o.n ?? 4, c = o.col ?? '#3a6ac8'; const w = n * .3; box(metal('#8a8f98'), [w, .03, .05], [0, .2, 0], g); for (const s of [-1, 1]) box(metal('#8a8f98'), [.04, .2, .3], [s * (w / 2 - .1), .1, 0], g);
      for (let k = 0; k < n; k++) { const x = -w / 2 + (k + .5) * .3; rb(c, [.26, .04, .26], [x, .27, 0], g); rb(c, [.26, .26, .04], [x, .42, -.12], g, [-.1, 0, 0]); }
      return [w, .3]; },
    /** layar nomor antrean menyala */
    'queue-screen': (g, E, o) => { rb('#1a1a1e', [.8, .42, .04], [0, 1.45, 0], g); box(textMat('q' + (o.text ?? ''), o.text ?? 'A-012', { bg: '#0a1a2a', fg: '#ff5a3a', sub: o.sub ?? 'LOKET 2', subFg: '#5ad8ff', w: 512, h: 256 }, .9), [.74, .36, .01], [0, 1.45, .022], g); return [.8, .05]; },
    'safe': (g, E, o) => { rb(metal('#5a6068', .4), [.5, .6, .45], [0, .3, 0], g); cyl(metal('#c8ccd0', .2), [.07, .03, .07], [.08, .34, .23], g, [Math.PI / 2, 0, 0]); return [.5, .45]; },

    // ------------------------------------------------ sekolah
    /** meja + kursi siswa; murid duduk di titik asal menghadap +z, meja di depannya */
    'school-desk': (g, E, o) => { const c = o.col ?? '#c89a6a'; const wood = texMat(T.wood(c), .7); box(wood, [.5, .03, .32], [0, .4, .26], g); for (const a of [-1, 1]) for (const b of [-1, 1]) box(metal('#5a6a8a'), [.025, .4, .025], [a * .22, .2, .26 + b * .13], g);
      box(mat('#5a6a8a'), [.46, .12, .01], [0, .32, .42], g); box(wood, [.3, .03, .28], [0, .26, -.02], g); box(wood, [.3, .2, .03], [0, .4, -.15], g, [-.08, 0, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) box(metal('#5a6a8a'), [.02, .26, .02], [a * .13, .13, -.02 + b * .12], g);
      if (o.on !== false) { const R = rng(o.seed ?? 3); rb(mat(pick(R, ['#f4f4f0', '#e8f0f8'])), [.18, .01, .24], [-.08, .42, .24], g, [0, .2, 0]); cyl(mat(pick(R, ['#e8b030', '#3a6ac8', '#c83a3a'])), [.006, .14, .006], [.12, .42, .24], g, [0, 0, Math.PI / 2]); }
      return [.5, .7]; },
    blackboard: (g, E, o) => { rb('#8a5a3a', [1.8, .85, .04], [0, 1.1, 0], g); const t = textT('bb' + (o.text ?? ''), o.text ?? 'MATEMATIKA', { bg: '#2a4a3a', fg: '#f4f4ec', sub: o.sub ?? '12 + 8 = 20', subFg: '#f4e8a0', w: 1024, h: 512, font: 'Comic Sans MS, Chalkboard, cursive' });
      box(new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), [1.7, .76, .005], [0, 1.1, .022], g); box(mat('#8a5a3a'), [1.8, .03, .08], [0, .68, .05], g); rb('#f4f4f4', [.08, .02, .02], [.5, .705, .06], g);
      return [1.8, .1]; },
    'flag-pole': (g, E, o) => { cyl(metal('#e8e8e8', .3), [.025, 3.2, .025], [0, 1.6, 0], g); sph(metal('#c8a050'), [.04, .04, .04], [0, 3.22, 0], g); rb('#d8d2c6', [.5, .12, .5], [0, .06, 0], g);
      const fl = new THREE.Group(); fl.position.set(.02, 2.95, 0); g.add(fl); box(mat('#d82a2a', .8), [.6, .2, .005], [.3, .1, 0], fl); box(mat('#f4f4f4', .8), [.6, .2, .005], [.3, -.1, 0], fl); fl.name = 'flag'; return [.5, .5]; },
    lockers: (g, E, o) => { const n = o.n ?? 4, c = o.col ?? '#3a6ac8'; const w = n * .3; for (let k = 0; k < n; k++) { const x = -w / 2 + (k + .5) * .3; rb(mat(c, .4, .3), [.28, 1.2, .35], [x, .6, 0], g); for (const y of [.95, 1.05]) box(mat('#1a1a1e'), [.18, .015, .005], [x, y, .178], g); box(metal('#c8ccd0'), [.02, .08, .02], [x + .1, .7, .18], g); } return [w, .36]; },
    'trophy-case': (g, E, o) => { rb('#8a5a3a', [1, 1.3, .35], [0, .65, 0], g); M(PLN, glassMat(), [.9, 1.15, 1], [0, .68, .18], g, undefined, false); for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { cyl(metal('#e8c040', .2), [.04, .12, .04], [-.3 + k * .3, .35 + j * .45, 0], g); sph(metal('#e8c040', .2), [.05, .04, .05], [-.3 + k * .3, .45 + j * .45, 0], g); } return [1, .36]; },
    globe: (g, E, o) => { cyl('#5a3a2a', [.06, .02, .06], [0, .01, 0], g); cyl(metal(), [.008, .14, .008], [0, .08, 0], g); sph(mat('#3a8ad8', .5), [.08, .08, .08], [0, .2, 0], g); sph(mat('#4a9a3a', .7), [.05, .04, .04], [.04, .22, .04], g); return [.16, .16]; },

    // ------------------------------------------------ rumah sakit
    /** ranjang RS: kasur atas ±.33 (sama dengan tinggi tidur tokoh), kepala naik di −z */
    'hosp-bed': (g, E, o) => { const w = .7; box(metal('#c8ccd2', .3), [w, .06, 1.42], [0, .2, 0], g); for (const a of [-1, 1]) for (const b of [-1, 1]) { cyl(metal('#8a8f98'), [.015, .18, .015], [a * (w / 2 - .04), .1, b * .64], g); sph('#2a2a2e', [.03, .03, .03], [a * (w / 2 - .04), .03, b * .64], g); }
      rb2(o.col ?? '#e8f0f8', [w - .04, .1, 1.36], [0, .28, 0], g); rb2('#ffffff', [.34, .06, .2], [0, .36, -.54], g, [.25, 0, 0]); rb2(o.col2 ?? '#a8c8e8', [w - .02, .04, .72], [0, .335, .28], g);
      box(metal('#e8eaec', .3), [w, .32, .04], [0, .42, -.72], g); box(metal('#e8eaec', .3), [w, .2, .04], [0, .32, .72], g); for (const s of [-1, 1]) box(metal('#c8ccd2'), [.02, .1, .6], [s * (w / 2 + .01), .4, .05], g);
      return [w + .04, 1.48]; },
    'iv-pole': (g, E, o) => { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; box(metal('#8a8f98'), [.18, .015, .015], [Math.cos(a) * .09, .03, Math.sin(a) * .09], g, [0, -a, 0]); } cyl(metal('#c8ccd2'), [.01, 1.5, .01], [0, .77, 0], g); box(metal('#c8ccd2'), [.2, .01, .01], [0, 1.5, 0], g);
      rb(new THREE.MeshPhysicalMaterial({ color: '#e8f4f8', transparent: true, opacity: .7, roughness: .1 }), [.08, .14, .03], [.07, 1.38, 0], g); cyl(mat('#e8eef0', .3), [.003, .6, .003], [.07, 1.0, .02], g, [.2, 0, 0]); return [.2, .2]; },
    'hosp-curtain': (g, E, o) => { const w = o.w ?? 1.4, h = o.h ?? 1.8; cyl(metal('#c8ccd2'), [.01, w, .01], [0, h, 0], g, [0, 0, Math.PI / 2]); const n = Math.round(w / .12);
      const cm = new THREE.MeshStandardMaterial({ color: o.col ?? '#8ac0d8', roughness: .9, side: DS }); for (let k = 0; k < n; k++) M(PLN, cm, [w / n + .02, h - .25, 1], [-w / 2 + (k + .5) * w / n, (h - .25) / 2 + .2, (k % 2) * .03], g, [0, (k % 2 ? .35 : -.35), 0]);
      return [w, .08]; },
    'exam-bed': (g, E, o) => { rb(metal('#e8eaec', .3), [.6, .26, 1.3], [0, .13, 0], g); rb2(o.col ?? '#5a8ab8', [.6, .08, 1.3], [0, .3, 0], g); rb2(o.col ?? '#5a8ab8', [.6, .08, .4], [0, .36, -.5], g, [.35, 0, 0]); box(mat('#f8f8f4'), [.42, .005, 1.0], [0, .345, .1], g); rb(metal('#c8ccd2'), [.3, .1, .2], [.1, .05, .75], g); return [.62, 1.5]; },
    wheelchair: (g, E, o) => { for (const s of [-1, 1]) { M(new THREE.TorusGeometry(.17, .015, 8, 24), metal('#3a3f48'), [1, 1, 1], [s * .2, .17, -.04], g, [0, Math.PI / 2, 0]); sph('#2a2a2e', [.04, .04, .04], [s * .16, .04, .2], g); box(metal(), [.02, .4, .02], [s * .17, .5, -.16], g); }
      rb(mat('#2a3a5a', .8), [.36, .04, .34], [0, .3, .02], g); rb(mat('#2a3a5a', .8), [.36, .3, .03], [0, .48, -.16], g, [-.12, 0, 0]); box(metal(), [.3, .02, .1], [0, .08, .26], g); return [.46, .5]; },
    'monitor-cart': (g, E, o) => { cyl(metal('#8a8f98'), [.015, .9, .015], [0, .45, 0], g); rb('#e8eaec', [.3, .22, .12], [0, 1.0, 0], g); box(glowMat(E, '#0a2a1a', '#3aff8a', .7), [.24, .16, .01], [0, 1.0, .061], g);
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; box(metal('#8a8f98'), [.16, .015, .015], [Math.cos(a) * .08, .02, Math.sin(a) * .08], g, [0, -a, 0]); } return [.3, .2]; },
    'doctor-desk': (g, E, o) => { rb('#f4f4f0', [1.0, .04, .5], [0, .45, 0], g); rb('#e8eaec', [.3, .42, .46], [.33, .22, 0], g); for (const s of [-1, 1]) box(metal('#8a8f98'), [.03, .44, .03], [-.46, .22, s * .2], g);
      rb('#2a2a2e', [.36, .24, .02], [-.15, .63, -.15], g); box(glowMat(E, '#e8f0f8', '#c8e0ff', .4), [.33, .21, .005], [-.15, .63, -.137], g); rb(mat('#5a8ab8'), [.14, .01, .2], [.15, .47, .08], g); sph(metal('#c8ccd0'), [.03, .03, .03], [.32, .48, .1], g);
      return [1.0, .5]; },
    /** loket pendaftaran berkaca + papan nama */
    'reg-counter': (g, E, o) => { const w = o.w ?? 2.2; rb(o.col ?? '#f4f4f0', [w, .62, .5], [0, .31, 0], g); rb(mat('#5aa8a0', .4), [w + .06, .04, .55], [0, .64, 0], g); M(PLN, glassMat('#dceaf4', .2), [w, .45, 1], [0, .9, -.02], g, undefined, false);
      box(textMat('reg' + (o.text ?? ''), o.text ?? 'PENDAFTARAN', { bg: '#2a8a7a', fg: '#ffffff', w: 1024, h: 160 }, .4), [w, .16, .02], [0, 1.24, -.02], g); return [w, .55]; },
    'red-cross': (g, E, o) => { const m = glowMat(E, '#e82a2a', '#ff3a3a', .6); const s = o.w ?? .6; box(m, [s, s / 3, .06], [0, 0, 0], g); box(m, [s / 3, s, .06], [0, 0, 0], g); return [s, .06]; },
    ambulance: (g, E, o) => { rb('#f4f4f4', [1.7, .62, .78], [0, .5, 0], g); rb('#f4f4f4', [.5, .42, .74], [.95, .4, 0], g); box(mat('#e82a2a', .5), [2.2, .08, .79], [.1, .45, 0], g); rb(mat('#2a3a4a', .1, .4), [.04, .26, .6], [1.2, .5, 0], g);
      for (const s of [-1, 1]) box(textMat('amb', 'AMBULANS', { bg: '#f4f4f4', fg: '#e82a2a', w: 512, h: 128 }), [.9, .16, .005], [-.2, .62, s * .395], g, [0, s > 0 ? 0 : Math.PI, 0]);
      for (const x of [-.55, .85]) for (const s of [-1, 1]) M(new THREE.TorusGeometry(.12, .05, 10, 20), mat('#1a1a1e', .8), [1, 1, 1], [x, .14, s * .38], g);
      box(glowMat(E, '#e82a2a', '#ff2a2a', 1), [.18, .06, .2], [.3, .84, 0], g); box(glowMat(E, '#2a5ae8', '#3a7aff', 1), [.18, .06, .2], [.05, .84, 0], g); return [2.3, .8]; },

    // ------------------------------------------------ mall
    /** etalase toko dalam mall: kaca + papan nama menyala + isi */
    'store-front': (g, E, o) => { const R = rng(o.seed ?? 7); const w = o.w ?? 2, h = o.h ?? 2.2, c = o.col ?? pick(R, ['#c83a5a', '#2a5ab8', '#1a1a1e', '#3a8a5a', '#e8a030']);
      rb(c, [w, .3, .2], [0, h - .15, 0], g); box(textMat('sf' + (o.text ?? ''), o.text ?? 'FASHION', { bg: c, fg: '#ffffff', w: 1024, h: 200 }, .7), [w * .8, .2, .01], [0, h - .15, .105], g);
      box(glowMat(E, '#fff8ec', '#fff0d0', .35), [w - .1, h - .4, .02], [0, (h - .3) / 2, -.35], g); M(PLN, glassMat('#e8f2f8', .16), [w - .1, h - .32, 1], [0, (h - .3) / 2, .05], g, undefined, false);
      for (const s of [-1, 1]) rb(c, [.08, h, .2], [s * (w / 2 - .04), h / 2, 0], g);
      const kind = o.sub ?? 'baju'; for (let k = 0; k < Math.floor(w / .5); k++) { const x = -w / 2 + .3 + k * .5; if (kind === 'baju') { box(mat(pick(R, GOODS.baju.cols), .9), [.22, .4, .04], [x, .95, -.2], g); }
        else { rb(mat('#2a2a2e'), [.3, .4, .25], [x, .2, -.2], g); rb(mat(pick(R, ['#e8e8e8', '#2a2a2e', '#c83a3a'])), [.12, .18, .02], [x, .52, -.2], g); } }
      return [w, .3]; },
    mannequin: (g, E, o) => { const R = rng(o.seed ?? 8); cyl(metal('#c8ccd0'), [.12, .02, .12], [0, .01, 0], g); cyl(metal('#c8ccd0'), [.012, .5, .012], [0, .26, 0], g); const c = o.col ?? pick(R, GOODS.baju.cols);
      rb2(mat(c, .9), [.26, .4, .16], [0, .74, 0], g); rb2(mat(pick(R, ['#2a2f45', '#e8e0d0', '#3a3a3e']), .9), [.24, .3, .14], [0, .44, 0], g); sph(mat('#f4f0ea', .4), [.08, .1, .08], [0, 1.04, 0], g); for (const s of [-1, 1]) rb2(mat(c, .9), [.06, .32, .07], [s * .16, .72, 0], g, [0, 0, s * .12]); return [.3, .3]; },
    /** gerai food court: konter + papan menu menyala */
    'food-stall': (g, E, o) => { const R = rng(o.seed ?? 4); const w = o.w ?? 1.5, c = o.col ?? pick(R, ['#c83a3a', '#e8a030', '#3a8a5a', '#2a5ab8']); rb(c, [w, .6, .45], [0, .3, 0], g); rb('#e8e2d6', [w + .04, .04, .5], [0, .62, 0], g);
      box(textMat('fs' + (o.text ?? ''), o.text ?? 'MIE', { bg: '#1a1a1e', fg: '#ffffff', sub: o.sub ?? 'PAKET Rp 25.000', subFg: '#f2c040', w: 1024, h: 384 }, .7), [w, .5, .03], [0, 1.6, -.42], g); box(mat('#c8ccd0', .4, .5), [w, 1.3, .04], [0, .65, -.46], g);
      rb(mat('#d8d8d8', .4, .4), [w * .25, .5, .18], [-w * .33, .25, -.34], g); for (let k = 0; k < 3; k++) { cyl(metal('#c8ccd0'), [.08, .1, .08], [-w / 2 + .3 + k * (w - .6) / 2, .69, -.08], g); } return [w, 1.0]; },
    'round-planter': (g, E, o) => { const R = rng(o.seed ?? 6); cyl(mat('#e8e2d6', .6), [.6, .4, .6], [0, .2, 0], g); cyl(mat('#5a3a22', .9), [.56, .02, .56], [0, .4, 0], g); for (let k = 0; k < 7; k++) sph(mat(pick(R, ['#3f7f3a', '#4c9445', '#5aa050']), .9), [.2, .25, .2], [(R() - .5) * .7, .55 + R() * .2, (R() - .5) * .7], g);
      return [1.2, 1.2]; },
    kiosk: (g, E, o) => { rb(o.col ?? '#f4f4f0', [1, .6, .6], [0, .3, 0], g); box(textMat('ki' + (o.text ?? ''), o.text ?? 'INFORMASI', { bg: o.col2 ?? '#2a5ab8', fg: '#ffffff', w: 512, h: 128 }, .5), [.9, .18, .01], [0, .45, .305], g); return [1, .6]; },
    'sale-banner': (g, E, o) => { cyl(metal(), [.006, .6, .006], [0, 2.0, 0], g); box(textMat('sb' + (o.text ?? ''), o.text ?? 'SALE 50%', { bg: o.col ?? '#e82a4a', fg: '#ffffff', w: 256, h: 512 }, .4), [.4, .8, .01], [0, 1.4, 0], g); return [.4, .02]; },
    'fitting-room': (g, E, o) => { box(metal(), [.9, .02, .9], [0, 1.6, 0], g); const cm = new THREE.MeshStandardMaterial({ color: o.col ?? '#5a3a5a', roughness: .9, side: DS }); M(PLN, cm, [.9, 1.4, 1], [0, .85, .45], g); for (const s of [-1, 1]) M(PLN, cm, [.9, 1.5, 1], [s * .45, .8, 0], g, [0, Math.PI / 2, 0]); return [.9, .9]; },

    // ------------------------------------------------ kos
    /** pintu kamar bernomor (hiasan dinding) */
    'room-door': (g, E, o) => { rb('#8a5a3a', [.62, 1.36, .05], [0, .68, 0], g); box(mat('#6a4228'), [.5, .5, .01], [0, 1.0, .028], g); cyl(mat('#c8a050', .3, .8), [.012, .1, .012], [.22, .66, .04], g, [0, 0, Math.PI / 2]);
      box(textMat('rd' + (o.text ?? '1'), o.text ?? '1', { bg: '#f4f0e0', fg: '#3a2a1a', w: 128, h: 128 }), [.1, .1, .01], [0, 1.15, .03], g); box(mat('#5a3a22'), [.7, .05, .07], [0, 1.39, 0], g); return [.7, .06]; },
    'drying-rack': (g, E, o) => { const R = rng(o.seed ?? 12); for (const s of [-1, 1]) { box(metal(), [.02, .7, .02], [s * .35, .35, -.15], g, [.3, 0, 0]); box(metal(), [.02, .7, .02], [s * .35, .35, .15], g, [-.3, 0, 0]); }
      for (let k = 0; k < 3; k++) cyl(metal(), [.006, .72, .006], [0, .62 - k * .04, -.08 + k * .08], g, [0, 0, Math.PI / 2]); for (let k = 0; k < 4; k++) box(new THREE.MeshStandardMaterial({ color: pick(R, GOODS.baju.cols), roughness: .95, side: DS }), [.15, .3, .005], [-.25 + k * .17, .46, -.08 + (k % 3) * .08], g);
      return [.75, .4]; },
    'mini-fridge': (g, E, o) => { rb(o.col ?? '#e8eaec', [.4, .5, .4], [0, .25, 0], g); box(metal('#8a8f98'), [.02, .2, .02], [.15, .35, .205], g); cyl(mat('#e8e8e8'), [.1, .1, .1], [0, .55, 0], g); rb('#c83a3a', [.14, .02, .14], [0, .61, 0], g); return [.4, .4]; },
    'low-table': (g, E, o) => { rb(o.col ?? '#8a5a3a', [.6, .03, .4], [0, .2, 0], g); for (const a of [-1, 1]) for (const b of [-1, 1]) box('#5a3a22', [.03, .2, .03], [a * .26, .1, b * .16], g); rb('#2a2a2e', [.28, .02, .2], [0, .225, 0], g); box(mat('#c83a3a'), [.18, .05, .1], [.18, .24, .1], g); return [.6, .4]; },
  };
}
void sph; void lampL;
