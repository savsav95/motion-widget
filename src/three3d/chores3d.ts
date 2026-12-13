/**
 * Perabot & alat kegiatan sehari-hari (Kartun Flat 3D). Semua di ruang lokal tokoh:
 * x = sisi kanan tokoh, z = depan, lantai y = 0. Satuan dunia (tinggi tokoh ±1,1).
 */
import { THREE, G, part, span } from './core';
import { makeCave3D } from './cave3d';

type V3 = [number, number, number];
const P = (g: THREE.BufferGeometry, c: string | THREE.Material, s: V3, p: V3, par: THREE.Object3D, r?: V3, ow = .004) => { const m = part(g, c, ow); m.scale.set(...s); m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
const box = (c: string, s: V3, p: V3, par: THREE.Object3D, r?: V3, ow?: number) => P(G.rbox(.14), c, s, p, par, r, ow);
const cyl = (c: string, r: number, h: number, p: V3, par: THREE.Object3D, rot?: V3, ow?: number) => P(G.cyl(18), c, [r, h, r], p, par, rot, ow);
const ball = (c: string, s: V3, p: V3, par: THREE.Object3D, ow?: number) => P(G.sphere(16), c, s, p, par, undefined, ow);
const WOOD = '#c8904a', DARK = '#3a3f4a', MET = '#c0c8d0';

export interface Chore3D {
  g: THREE.Group;
  /** 0 berdiri, 1 duduk di kursi, 2 duduk di lantai, 3 berbaring */ seat: 0 | 1 | 2 | 3;
  /** jalan bergerak (motor, mobil, lari) */ road?: boolean;
  /** benda di tangan kanan (id props3d) */ held?: string;
  /** perbarui tiap bingkai: tangan dunia → lokal */ upd?: (t: number, hand: [THREE.Vector3, THREE.Vector3], toLocal: (v: THREE.Vector3) => THREE.Vector3) => void;
  /** dorong tangan ke depan saat duduk */ reach?: number;
}

function chair(par: THREE.Object3D, z = -.08, col = WOOD) { box(col, [.24, .03, .22], [0, .27, z], par); box(col, [.24, .3, .03], [0, .43, z - .11], par); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl('#7a5a3a', .012, .27, [sx * .1, .135, z + sz * .09], par, undefined, .002); }
function desk(par: THREE.Object3D, z: number, w = .7, h = .36, col = WOOD) { box(col, [w, .03, .32], [0, h, z], par); for (const sx of [-1, 1]) box('#8a6a48', [.03, h, .28], [sx * (w / 2 - .03), h / 2, z], par, undefined, .002); }
const V = new THREE.Vector3(), V2 = new THREE.Vector3();

export function makeChore3D(name: string, cave = false): Chore3D | null {
  if (cave) { const cv = makeCave3D(name); if (cv) return cv; }
  const g = new THREE.Group(); const c: Chore3D = { g, seat: 0 };
  switch (name) {
    case 'sweep': case 'mop': {
      const stick = P(G.cyl(10), name === 'mop' ? '#4a8ad8' : '#b8844a', [1, 1, 1], [0, 0, 0], g, undefined, .002);
      const head = name === 'mop' ? P(G.sphere(12), '#e8e8f0', [.09, .03, .06], [0, 0, 0], g, undefined, .003) : P(G.rbox(.2), '#d8b050', [.14, .06, .05], [0, 0, 0], g, undefined, .003);
      if (name === 'mop') { cyl('#4a8ad8', .1, .16, [-.38, .08, .15], g); cyl('#8ac8ff', .09, .01, [-.38, .16, .15], g, undefined, 0); }
      else for (let k = 0; k < 4; k++) ball(['#d8c8a8', '#b8a888', '#c8b898'][k % 3], [.02, .008, .02], [.25 + k * .07, .01, .32 + (k % 2) * .05], g, .001);
      c.upd = (t, h, L) => { const a = L(V.copy(h[1])), b = L(V2.copy(h[0])); const dir = a.clone().sub(b).normalize(); const top = b.clone().addScaledVector(dir, -.12); const foot = new THREE.Vector3(a.x + .12 + Math.sin(t * 5.5) * .07, .02, a.z + .22);
        span(stick, top, foot, .012); head.position.set(foot.x, .02, foot.z); head.rotation.y = Math.sin(t * 5.5) * .3; }; break; }
    case 'iron': { box('#8ac8e8', [.5, .025, .16], [.3, .42, .08], g); for (const sx of [-1, 1]) P(G.cyl(8), MET, [.008, .46, .008], [.3 + sx * .12, .21, .08], g, [0, 0, sx * .35], .002);
      for (let k = 0; k < 3; k++) box(['#ff9a8a', '#ffffff', '#8ab8ff'][k], [.18, .012, .12], [.12 + k * .02, .44 + k * .012, .08], g, undefined, .002); c.held = 'setrika'; break; }
    case 'cook': { box('#f4f6f8', [.55, .42, .34], [.36, .21, .05], g); box('#8a8f99', [.57, .03, .36], [.36, .43, .05], g); box(DARK, [.3, .02, .24], [.36, .455, .05], g);
      for (const sx of [-1, 1]) P(G.torus(Math.PI * 2, .15), '#555b66', [.05, .05, .05], [.36 + sx * .08, .47, .05], g, [Math.PI / 2, 0, 0], 0);
      c.held = 'wajan'; c.upd = (t) => { const f = g.getObjectByName('flame') as THREE.Mesh | undefined; if (f) f.scale.y = .03 + Math.abs(Math.sin(t * 20)) * .015; };
      const fl = P(G.cone(8), new THREE.MeshBasicMaterial({ color: '#4ab8ff' }), [.03, .03, .03], [.44, .48, .05], g, undefined, 0); fl.name = 'flame'; break; }
    case 'tv': { c.seat = 1; box('#5b7cfa', [.7, .16, .32], [0, .14, -.08], g); box('#5b7cfa', [.7, .3, .08], [0, .3, -.22], g); for (const sx of [-1, 1]) box('#4a6ae0', [.08, .24, .32], [sx * .35, .2, -.08], g);
      const tv = new THREE.Group(); tv.position.set(.62, 0, .55); tv.rotation.y = -2.3; g.add(tv); box('#5a4a40', [.5, .25, .22], [0, .125, 0], tv); box(DARK, [.5, .3, .03], [0, .45, 0], tv);
      const scr = new THREE.Mesh(G.plane(), new THREE.MeshBasicMaterial({ color: '#7ab8ff' })); scr.scale.set(.46, .26, 1); scr.position.set(0, .45, .017); scr.name = 'scr'; tv.add(scr);
      c.held = 'remote'; c.upd = (t) => { ((scr.material as THREE.MeshBasicMaterial).color).setHSL(.58 + Math.sin(t * 2) * .05, .7, .6 + Math.sin(t * 7) * .06); }; break; }
    case 'sleep': case 'cry': { c.seat = 3; box(WOOD, [1.05, .18, .6], [0, .09, 0], g); box('#ffffff', [1, .1, .56], [0, .22, 0], g); box('#ffffff', [.22, .07, .32], [-.38, .3, 0], g); box('#a8743a', [.05, .42, .6], [-.52, .26, 0], g);
      box(name === 'cry' ? '#b8a8e8' : '#8fb8ff', [.62, .06, .58], [.16, .3, .02], g); break; }
    case 'hang': { for (const sx of [-1, 1]) cyl(MET, .012, 1.1, [.35 + sx * .45, .55, -.15], g); const rope = P(G.cyl(6), '#ffffff', [1, 1, 1], [0, 0, 0], g, undefined, 0); span(rope, new THREE.Vector3(-.1, 1.05, -.15), new THREE.Vector3(.8, 1.05, -.15), .004);
      ['#ff8a8a', '#8ab8ff', '#ffd35a', '#8ae8a8'].forEach((col, k) => { const cl = box(col, [.14, .2, .01], [.05 + k * .2, .94, -.15], g, undefined, .002); cl.name = 'cloth' + k; });
      c.upd = (t) => { for (let k = 0; k < 4; k++) { const o = g.getObjectByName('cloth' + k); if (o) o.rotation.x = Math.sin(t * 2 + k) * .15; } }; break; }
    case 'washer': { const w = new THREE.Group(); w.position.set(.4, 0, .08); w.rotation.y = -.5; g.add(w); box('#f4f6f8', [.36, .45, .34], [0, .225, 0], w); P(G.torus(Math.PI * 2, .16), MET, [.11, .11, .11], [0, .23, .17], w, undefined, .002);
      const drum = new THREE.Mesh(G.circle(), new THREE.MeshBasicMaterial({ color: '#8ac8ff' })); drum.scale.setScalar(.1); drum.position.set(0, .23, .172); w.add(drum); box('#8a8f99', [.3, .05, .02], [0, .41, .17], w, undefined, .002);
      const cl = ball('#ff8a8a', [.04, .04, .01], [0, .23, .174], w, 0); c.upd = (t) => { cl.position.set(Math.cos(t * 9) * .05, .23 + Math.sin(t * 9) * .05, .174); }; break; }
    case 'dishes': { box('#f4f6f8', [.6, .42, .34], [.34, .21, .05], g); box(MET, [.62, .03, .36], [.34, .43, .05], g); box('#8ac8ff', [.3, .01, .2], [.34, .445, .05], g, undefined, 0);
      cyl(MET, .012, .14, [.34, .5, -.1], g); box(MET, [.012, .012, .1], [.34, .57, -.06], g, undefined, 0); for (let k = 0; k < 3; k++) cyl('#ffffff', .07, .012, [.12 + k * .02, .45 + k * .015, .12], g, undefined, .002); c.held = 'piring'; break; }
    case 'eat': case 'study': case 'laptop': { c.seat = 1; c.reach = .14; chair(g); desk(g, .22, .72, .36); if (name === 'eat') { cyl('#ffffff', .1, .012, [.0, .37, .2], g, undefined, .002); ball('#ffffff', [.06, .03, .06], [0, .39, .2], g, .002); ball('#f4b84a', [.03, .015, .03], [.03, .4, .19], g, .001); cyl('#8ac8ff', .03, .08, [.22, .37, .22], g, undefined, .002); c.held = 'sendok'; }
      if (name === 'study') { box('#ffffff', [.2, .012, .15], [0, .38, .22], g, undefined, .002); box('#ff8a5c', [.1, .02, .15], [-.1, .385, .22], g, undefined, .002); cyl(DARK, .04, .01, [.28, .37, .3], g); P(G.cyl(8), DARK, [.008, .2, .008], [.28, .47, .3], g, [-.3, 0, 0], .002); P(G.cone(12), '#ffd35a', [.06, .06, .06], [.28, .56, .26], g); c.held = 'pensil'; }
      if (name === 'laptop') { box(MET, [.3, .012, .2], [0, .38, .2], g); const sc = box(MET, [.3, .2, .012], [0, .48, .31], g, [.25, 0, 0], .003); const s2 = new THREE.Mesh(G.plane(), new THREE.MeshBasicMaterial({ color: '#5cc8ff' })); s2.scale.set(.27, .17, 1); s2.position.set(0, .48, .302); s2.rotation.set(.25, Math.PI, 0); g.add(s2); void sc; cyl('#ffffff', .035, .08, [.26, .37, .22], g, undefined, .002); }
      break; }
    case 'brush': { c.held = 'sikat-gigi'; const foam = ball('#ffffff', [.03, .02, .02], [0, 0, 0], g, .001); foam.name = 'foam'; break; }
    case 'shower': { cyl(MET, .012, 1.3, [-.3, .65, -.15], g); box(MET, [.32, .012, .012], [-.15, 1.3, -.15], g, undefined, .002); P(G.cone(12), MET, [.08, .05, .08], [0, 1.27, -.15], g, [Math.PI, 0, 0], .002);
      const drops: THREE.Mesh[] = []; for (let k = 0; k < 14; k++) { const d = P(G.cyl(6), new THREE.MeshBasicMaterial({ color: '#9ad8ff', transparent: true, opacity: .8 }), [.004, .05, .004], [0, 0, 0], g, undefined, 0); drops.push(d); }
      for (let k = 0; k < 5; k++) ball('#ffffff', [.035, .03, .035], [Math.cos(k * 1.3) * .06, 1.08 + (k % 2) * .03, Math.sin(k * 1.3) * .05 - .02], g, .001);
      c.upd = (t) => drops.forEach((d, k) => { const ph = (t * 1.6 + k * .137) % 1; d.position.set(Math.cos(k * 2.4) * .1, 1.24 - ph * 1.2, Math.sin(k * 2.4) * .08 - .14 + ph * .1); }); break; }
    case 'pray': { box('#3a8a5a', [.4, .01, .7], [0, .005, .05], g, undefined, .002); box('#e8d070', [.36, .012, .08], [0, .007, -.25], g, undefined, 0); break; }
    case 'ride': case 'washbike': { const m = new THREE.Group(); g.add(m); if (name === 'washbike') { m.position.set(.5, 0, .1); m.rotation.y = -1.2; } else { m.rotation.y = Math.PI / 2; c.seat = 1; c.road = true; c.reach = .2; }
      for (const sz of [-1, 1]) { P(G.torus(Math.PI * 2, .3), '#2a2d33', [.11, .11, .14], [sz * .34, .11, 0], m, [0, Math.PI / 2, 0]); cyl(MET, .04, .06, [sz * .34, .11, 0], m, [0, 0, Math.PI / 2], .002); }
      box('#e04848', [.5, .18, .2], [0, .25, 0], m); box(DARK, [.34, .06, .2], [-.04, .36, 0], m); box('#e04848', [.12, .3, .16], [.32, .34, 0], m, [0, 0, -.3]); box(DARK, [.04, .04, .42], [.36, .52, 0], m); ball('#fff3b0', [.04, .04, .04], [.42, .42, 0], m, .002);
      if (name === 'washbike') { const fo: THREE.Mesh[] = []; for (let k = 0; k < 7; k++) fo.push(ball('#ffffff', [.05, .04, .05], [-.2 + k * .07, .38 + (k % 2) * .05, .08], m, .002)); c.held = 'spons'; c.upd = (t) => fo.forEach((f, k) => f.scale.setScalar(.04 + Math.abs(Math.sin(t * 2 + k)) * .015)); } break; }
    case 'checkout': { box('#f4f6f8', [.9, .48, .34], [.05, .24, .32], g); box('#3cc47a', [.92, .04, .36], [.05, .5, .32], g); box(DARK, [.2, .12, .16], [.28, .58, .3], g); box('#5cc8ff', [.16, .08, .01], [.28, .68, .24], g, [-.4, 0, 0], .002);
      box('#8ae8a8', [.12, .01, .07], [-.15, .53, .3], g, undefined, .002); box('#ffd35a', [.1, .05, .08], [-.3, .55, .3], g, undefined, .002); break; }
    case 'call': case 'phone': { c.held = 'hp'; if (name === 'call') { const w: THREE.Mesh[] = []; for (let k = 0; k < 3; k++) w.push(P(G.torus(Math.PI * .6, .06), new THREE.MeshBasicMaterial({ color: '#5cc8ff', transparent: true }), [.05, .05, .05], [0, 0, 0], g, undefined, 0));
        c.upd = (t, h, L) => { const a = L(V.copy(h[1])); w.forEach((m, k) => { const ph = (t * 1.2 + k / 3) % 1; m.position.set(a.x + .06 + ph * .08, a.y + .05, a.z); m.scale.setScalar(.03 + ph * .05); m.rotation.z = -Math.PI * .3; (m.material as THREE.MeshBasicMaterial).opacity = 1 - ph; }); }; } break; }
    case 'jog': { c.road = true; break; }
    case 'drive': { c.seat = 1; c.road = true; c.reach = .18; const car = new THREE.Group(); car.rotation.y = Math.PI / 2; g.add(car);
      box('#3a7ae0', [1.2, .3, .56], [.1, .3, 0], car); box('#3a7ae0', [.6, .28, .52], [-.05, .55, 0], car); box('#bfe6ff', [.02, .22, .46], [.26, .55, 0], car, [0, 0, -.5], .002);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(G.torus(Math.PI * 2, .35), '#2a2d33', [.1, .1, .1], [.1 + sx * .4, .12, sz * .29], car, [0, 0, 0]);
      const wheel = P(G.torus(Math.PI * 2, .12), DARK, [.09, .09, .09], [0, .5, .22], g, [.9, 0, 0], .002); wheel.name = 'wheel'; c.upd = (t) => { wheel.rotation.z = Math.sin(t * .8) * .3; }; break; }
    case 'garden': { c.held = 'gembor'; for (let k = 0; k < 5; k++) { const x = .25 + k * .1, z = .25 + (k % 2) * .08; cyl('#3c9a4a', .006, .14, [x, .07, z], g, undefined, 0); ball(['#ff6b9a', '#ffcc3d', '#ffffff', '#ff8a3d', '#b88cff'][k], [.035, .03, .035], [x, .15, z], g, .002); }
      box('#8a5a3a', [.6, .04, .22], [.45, .02, .29], g, undefined, .002); const drops: THREE.Mesh[] = []; for (let k = 0; k < 6; k++) drops.push(P(G.sphere(6), new THREE.MeshBasicMaterial({ color: '#8ac8ff' }), [.008, .014, .008], [0, 0, 0], g, undefined, 0));
      c.upd = (t, h, L) => { const a = L(V.copy(h[1])); drops.forEach((d, k) => { const ph = (t * 1.5 + k / 6) % 1; d.position.set(a.x + .16 + ph * .05, a.y - ph * (a.y - .15), a.z + .05); }); }; break; }
    case 'feed': { const hc = new THREE.Group(); hc.position.set(.42, 0, .18); hc.rotation.y = -1; g.add(hc); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(G.cyl(8), '#ffffff', [.012, .45, .012], [sx * .1, .22, sz * .1], hc, [sz * .08, 0, -sx * .08], .002);
      box('#ffffff', [.24, .03, .24], [0, .45, 0], hc); box('#ffd35a', [.28, .03, .14], [0, .58, .12], hc); hc.name = 'hchair'; c.held = 'sendok'; break; }
    default: return null;
  }
  return c;
}
