/**
 * Kegiatan purba (Manusia Gua 3D): berburu, memancing, membuat api, memanggang, melukis gua, memetik buah,
 * membuat kapak batu, makan daging, tidur di alas kulit. Ruang lokal tokoh: x = kanan tokoh, z = depan, lantai y = 0.
 */
import { THREE, G, part, span, canvasTex } from './core';
import type { Chore3D } from './chores3d';

type V3 = [number, number, number];
const P = (g: THREE.BufferGeometry, c: string | THREE.Material, s: V3, p: V3, par: THREE.Object3D, r?: V3, ow = .004) => { const m = part(g, c, ow); m.scale.set(...s); m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
const glow = (c: string) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .92 });
const V = new THREE.Vector3(), V2 = new THREE.Vector3();
const STONE = '#8a8690', WOOD = '#8a5a3a', FUR = '#a8743a';

/** api unggun: lingkar batu, kayu bersilang, lidah api berkedip, cahaya jingga */
function campfire(par: THREE.Object3D, x: number, z: number, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); par.add(g);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P(G.sphere(8), k % 2 ? STONE : '#a4a0a8', [.045, .03, .04], [Math.cos(a) * .13, .02, Math.sin(a) * .13], g, undefined, .003); }
  for (let k = 0; k < 3; k++) P(G.cyl(8), WOOD, [.018, .2, .018], [0, .03, 0], g, [Math.PI / 2 - .25, k * Math.PI / 3, 0], .003);
  const fl: THREE.Mesh[] = []; for (let k = 0; k < 4; k++) fl.push(P(G.cone(8), glow(['#ff7a1a', '#ffb02e', '#ffd84a', '#ff5a1a'][k]), [.05 - k * .007, .14 - k * .015, .05 - k * .007], [(k - 1.5) * .022, .09, (k % 2 - .5) * .02], g, undefined, 0));
  const light = new THREE.PointLight(0xff9a4a, 1.3, 2.6, 1.6); light.position.set(0, .3, 0); g.add(light);
  return (t: number, k = 1) => { fl.forEach((f, i) => { const s2 = (.6 + .4 * Math.abs(Math.sin(t * (9 + i * 2.3) + i))) * k; f.scale.set((.05 - i * .007) * k, (.14 - i * .015) * s2, (.05 - i * .007) * k); f.visible = k > .02; }); light.intensity = (1 + .3 * Math.sin(t * 13)) * k; };
}
function smoke(par: THREE.Object3D, n = 5) {
  const ps: THREE.Mesh[] = []; for (let k = 0; k < n; k++) ps.push(P(G.sphere(8), new THREE.MeshBasicMaterial({ color: '#d8d4d0', transparent: true, depthWrite: false }), [.03, .03, .03], [0, 0, 0], par, undefined, 0));
  return (t: number, x: number, y: number, z: number, k = 1) => ps.forEach((m, i) => { const ph = (t * .5 + i / n) % 1; m.position.set(x + Math.sin(ph * 6 + i) * .03, y + ph * .45, z); m.scale.setScalar((.025 + ph * .06) * k); (m.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * .7 * k; m.visible = k > .02; });
}
export function deer(par: THREE.Object3D, x: number, z: number, face = -1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face * Math.PI / 2; par.add(g); const c = '#b8743a';
  const body = P(G.capsule(), c, [.09, .16, .08], [0, .3, 0], g, [Math.PI / 2, 0, 0]); void body;
  const neck = P(G.cyl(8), c, [.03, .14, .03], [0, .42, .13], g, [-.5, 0, 0]); void neck; P(G.sphere(12), c, [.05, .045, .08], [0, .5, .2], g);
  for (const sx of [-1, 1]) { P(G.cyl(6), '#6a4a2a', [.006, .08, .006], [sx * .025, .58, .18], g, [0, 0, sx * .4]); P(G.cyl(6), '#6a4a2a', [.005, .05, .005], [sx * .05, .62, .18], g, [0, 0, -sx * .5]); }
  P(G.sphere(8), '#ffffff', [.03, .03, .02], [0, .33, -.16], g, undefined, .002);
  const legs: THREE.Mesh[] = []; for (const sz of [-1, 1]) for (const sx of [-1, 1]) legs.push(P(G.cyl(6), '#8a5a2a', [.014, .25, .014], [sx * .05, .13, sz * .1], g, undefined, .003));
  return (t: number, run = 1) => { legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 14 + i * 1.6) * .5 * run; }); g.position.y = Math.abs(Math.sin(t * 7)) * .03 * run; };
}
/** benda yang dipegang tangan kanan: diletakkan ulang tiap bingkai dari titik tangan */
function inHand(m: THREE.Object3D, from: V3, to: V3, r: number) {
  return (h: THREE.Vector3) => { span(m, V.set(h.x + from[0], h.y + from[1], h.z + from[2]), V2.set(h.x + to[0], h.y + to[1], h.z + to[2]), r); };
}

export function makeCave3D(name: string): Chore3D | null {
  const g = new THREE.Group(); const c: Chore3D = { g, seat: 0 };
  switch (name) {
    case 'hunt': { const sp = P(G.cyl(8), WOOD, [1, 1, 1], [0, 0, 0], g, undefined, .003); const tip = P(G.cone(4), STONE, [.022, .06, .022], [0, 0, 0], g, undefined, .003);
      const place = inHand(sp, [-.32, -.18, -.06], [.42, .22, .12], .011);
      c.upd = (t, h, L) => { const a = L(V2.copy(h[1])).clone(); place(a); tip.position.set(a.x + .45, a.y + .235, a.z + .125); tip.rotation.set(0, 0, -Math.PI / 2 + .45); }; break; }
    case 'fish': { const w = new THREE.Mesh(G.plane(), new THREE.MeshToonMaterial({ color: '#5cb8e8', transparent: true, opacity: .85 })); w.rotation.x = -Math.PI / 2; w.scale.set(1.4, .7, 1); w.position.set(.25, .012, .55); g.add(w);
      for (let k = 0; k < 5; k++) P(G.sphere(8), STONE, [.06, .035, .05], [-.4 + k * .3, .02, .2 + (k % 2) * .05], g, undefined, .003);
      const sp = P(G.cyl(8), WOOD, [1, 1, 1], [0, 0, 0], g, undefined, .003); const fish = P(G.sphere(10), '#ff9a5a', [.05, .025, .02], [.35, .05, .6], g, undefined, .003); const tail = P(G.cone(4), '#ff9a5a', [.02, .03, .01], [0, 0, 0], fish, [0, 0, Math.PI / 2], .002); tail.position.set(-1.1, 0, 0);
      const ripple = new THREE.Mesh(G.torus(Math.PI * 2, .04), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true })); ripple.rotation.x = Math.PI / 2; g.add(ripple);
      const place = inHand(sp, [-.15, .25, -.1], [.25, -.45, .3], .009);
      c.upd = (t, h, L) => { const a = L(V2.copy(h[1])).clone(); place(a); const ph = (t * .6) % 1; fish.position.set(.35 + Math.sin(t) * .05, .02 + Math.max(0, Math.sin(ph * Math.PI)) * .25, .62); fish.rotation.z = Math.cos(ph * Math.PI) * .9; fish.visible = ph < .5;
        const rp = (t * .8) % 1; ripple.position.set(.3, .015, .6); ripple.scale.setScalar(.03 + rp * .15); (ripple.material as THREE.MeshBasicMaterial).opacity = 1 - rp; }; break; }
    case 'firemake': { c.seat = 2; c.reach = .12; P(G.rbox(.2), WOOD, [.26, .03, .1], [0, .02, .26], g, undefined, .003); const drill = P(G.cyl(8), '#a8743a', [.008, .16, .008], [0, .1, .26], g, undefined, .002);
      const fire = campfire(g, 0, .27, .55); const sm = smoke(g);
      c.upd = (t, h, L) => { const a = L(V2.copy(h[0])).clone(), b = L(V.copy(h[1])).clone(); drill.position.set((a.x + b.x) / 2, Math.min(a.y, b.y) - .02, .26); drill.rotation.y = t * 30; const k = Math.max(0, Math.min(1, (Math.sin(t * .5) + .3)));
        sm(t, 0, .05, .26, 1); fire(t, k * .8); }; break; }
    case 'roast': { const fire = campfire(g, .42, .25, .9); const meat = new THREE.Group(); meat.position.set(.42, .32, .25); g.add(meat);
      P(G.sphere(12), '#c8643a', [.08, .06, .06], [0, 0, 0], meat, undefined, .003); P(G.cyl(8), '#f4efe8', [.012, .08, .012], [.1, 0, 0], meat, [0, 0, Math.PI / 2], .002);
      for (const sx of [-1, 1]) P(G.cyl(6), WOOD, [.01, .34, .01], [.42 + sx * .2, .17, .25], g, [0, 0, sx * .08], .002); P(G.cyl(6), WOOD, [.008, .25, .008], [.42, .32, .25], g, [0, 0, Math.PI / 2], .002);
      const sm = smoke(g, 4); c.upd = (t) => { fire(t); meat.rotation.x = t * 1.5; sm(t, .42, .38, .25, .6); }; break; }
    case 'paint': { const tex = canvasTex('cave-paint', 256, 192, q => { q.fillStyle = '#8a7462'; q.fillRect(0, 0, 256, 192); q.fillStyle = '#a8321e'; for (const [x, y, s] of [[60, 80, 1], [150, 110, .8], [200, 60, .6]] as [number, number, number][]) { q.save(); q.translate(x, y); q.scale(s, s); q.beginPath(); q.ellipse(0, 0, 34, 14, 0, 0, 7); q.fill(); for (const lx of [-22, -10, 14, 24]) q.fillRect(lx, 8, 5, 26); q.fillRect(28, -30, 6, 24); q.restore(); }
        q.fillStyle = '#e8d8b8'; for (let k = 0; k < 3; k++) { q.beginPath(); q.arc(40 + k * 80, 160, 12, 0, 7); q.fill(); for (let f = 0; f < 5; f++) q.fillRect(32 + k * 80 + f * 4, 132, 3, 16); } });
      const wall = new THREE.Mesh(G.rbox(.05), new THREE.MeshToonMaterial({ map: tex })); wall.scale.set(.8, .6, .06); wall.position.set(.55, .72, -.05); wall.rotation.y = -.5; wall.castShadow = wall.receiveShadow = true; g.add(wall);
      const brush = P(G.cyl(6), WOOD, [1, 1, 1], [0, 0, 0], g, undefined, .002); const dab = P(G.sphere(8), '#a8321e', [.015, .015, .015], [0, 0, 0], g, undefined, 0); const place = inHand(brush, [-.02, -.04, 0], [.1, .06, .02], .006);
      P(G.sphere(10), '#a8321e', [.05, .025, .05], [.3, .02, .25], g, undefined, .002);
      c.upd = (t, h, L) => { const a = L(V2.copy(h[1])).clone(); place(a); dab.position.set(a.x + .1, a.y + .06, a.z + .02); }; break; }
    case 'gather': { const bush = new THREE.Group(); bush.position.set(.5, 0, .05); g.add(bush); for (let k = 0; k < 6; k++) P(G.sphere(10), k % 2 ? '#4f9a4a' : '#5cae58', [.16, .14, .13], [(k % 3 - 1) * .12, .14 + Math.floor(k / 3) * .14, (k % 2) * .05], bush, undefined, .004);
      const berries: THREE.Mesh[] = []; for (let k = 0; k < 12; k++) berries.push(P(G.sphere(8), '#c8264a', [.022, .022, .022], [Math.cos(k * 2.3) * .17, .1 + (k % 4) * .07, .1 + Math.sin(k * 1.7) * .06], bush, undefined, .002));
      const basket = new THREE.Group(); basket.position.set(.15, 0, .3); g.add(basket); P(G.cyl(14), '#c8a060', [.1, .1, .1], [0, .05, 0], basket, undefined, .003); for (let k = 0; k < 5; k++) P(G.sphere(8), '#c8264a', [.022, .022, .022], [(k - 2) * .03, .11, (k % 2) * .02], basket, undefined, .002);
      c.upd = (t) => { const k = Math.floor(t * .8) % berries.length; berries.forEach((b, i) => { b.visible = i !== k || (t * .8) % 1 < .5; }); }; break; }
    case 'knap': { c.seat = 2; c.reach = .1; P(G.sphere(10), STONE, [.12, .07, .1], [.05, .04, .27], g, undefined, .004); const st = P(G.sphere(8), '#a4a0a8', [.035, .03, .03], [0, 0, 0], g, undefined, .003);
      const axe = P(G.sphere(6), '#6a6670', [.05, .02, .035], [.1, .085, .27], g, undefined, .003); void axe; const chips: THREE.Mesh[] = []; for (let k = 0; k < 5; k++) chips.push(P(G.sphere(4), '#d8d4dc', [.008, .008, .008], [0, 0, 0], g, undefined, 0));
      c.upd = (t, h, L) => { const a = L(V2.copy(h[1])).clone(); st.position.set(a.x, a.y, a.z); const ph = (t * 2.2) % 1; chips.forEach((m, k) => { const q = (ph + k * .17) % 1; m.position.set(.06 + Math.cos(k * 2.1) * q * .15, .1 + Math.sin(q * Math.PI) * .1, .27 + Math.sin(k * 1.7) * q * .1); m.visible = q < .8; }); }; break; }
    case 'gnaw': { c.seat = 2; const meat = new THREE.Group(); g.add(meat); P(G.sphere(12), '#c8643a', [.06, .045, .045], [0, 0, 0], meat, undefined, .003); P(G.cyl(8), '#f4efe8', [.01, .07, .01], [.08, 0, 0], meat, [0, 0, Math.PI / 2], .002);
      campfire(g, .45, .3, .6); c.upd = (t, h, L) => { const a = L(V2.copy(h[1])).clone(); meat.position.set(a.x + .03, a.y + .02, a.z); meat.rotation.z = .6 + Math.sin(t * 6) * .1; }; break; }
    case 'sleep': case 'cry': { c.seat = 3; P(G.rbox(.4), FUR, [1.05, .06, .6], [0, .03, 0], g, undefined, .004); for (let k = 0; k < 6; k++) P(G.sphere(8), '#8a5a2a', [.04, .01, .03], [-.4 + k * .16, .065, (k % 2 - .5) * .3], g, undefined, 0);
      P(G.capsule(), '#8a5a2a', [.06, .2, .06], [-.42, .1, 0], g, [Math.PI / 2, 0, 0], .003); P(G.rbox(.4), '#7a4a26', [.6, .05, .5], [.17, .2, .02], g, undefined, .003); break; }
    default: return null;
  }
  return c;
}
