/**
 * Organ 3D prosedural (ukuran ±1 satuan; diskalakan pemanggil). Warna keadaan diatur lewat setOrganLook.
 */
import { THREE, G, toonU, outlineMat } from './core';

export interface Organ3D { g: THREE.Group; mats: THREE.MeshToonMaterial[]; base: string; id: string }
function mk(id: string, col: string): Organ3D { return { g: new THREE.Group(), mats: [], base: col, id }; }
function add(o: Organ3D, geo: THREE.BufferGeometry, col: string | null, s: [number, number, number], p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], ow = .05) {
  const m = toonU(col ?? o.base); if (col == null) o.mats.push(m); m.emissive = new THREE.Color(0, 0, 0);
  const x = new THREE.Mesh(geo, m); x.scale.set(...s); x.position.set(...p); x.rotation.set(...r);
  if (ow > 0) { const ol = new THREE.Mesh(geo, outlineMat(ow * .02, '#5a1a2a')); ol.name = 'outline'; x.add(ol); }
  o.g.add(x); return x;
}
/** bola bergerigi (otak, sel) */
let BRAIN: THREE.BufferGeometry | null = null;
function brainGeo() { if (BRAIN) return BRAIN; const g = new THREE.SphereGeometry(1, 48, 32); const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 9 + Math.sin(v.y * 7) * 2) * Math.cos(v.z * 8 + v.y * 5) * .06 + Math.sin(v.y * 13 + v.z * 4) * .03; const sep = Math.exp(-Math.pow(v.x * 9, 2)) * .1 * (v.y > -.2 ? 1 : 0); v.multiplyScalar(1 + n - sep); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); BRAIN = g; return g; }
let HEART: THREE.BufferGeometry | null = null;
function heartGeo() { if (HEART) return HEART; const sh = new THREE.Shape(); sh.moveTo(0, -1); sh.bezierCurveTo(-.3, -.6, -1.1, -.2, -1, .35); sh.bezierCurveTo(-.95, .85, -.35, 1.05, 0, .62); sh.bezierCurveTo(.35, 1.05, .95, .85, 1, .35); sh.bezierCurveTo(1.1, -.2, .3, -.6, 0, -1);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: true, bevelThickness: .35, bevelSize: .3, bevelSegments: 6, curveSegments: 20 }); g.center(); g.computeVertexNormals(); HEART = g; return g; }
let BEAN: THREE.BufferGeometry | null = null;
function beanGeo() { if (BEAN) return BEAN; const g = new THREE.SphereGeometry(1, 32, 20); const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = Math.exp(-v.y * v.y * 3) * .35 * Math.max(0, v.x); v.x -= k; p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); BEAN = g; return g; }

export function makeOrgan(id: string, col: string): Organ3D {
  const o = mk(id, col); const S = G.sphere(28);
  switch (id) {
    case 'heart': { add(o, heartGeo(), null, [.62, .62, .62], [0, 0, 0], [0, 0, -.35]); add(o, G.cyl(), '#d6405a', [.16, .55, .16], [.15, .7, 0], [0, 0, .5], .3); add(o, G.cyl(), '#5a8cff', [.13, .45, .13], [-.25, .65, .05], [0, 0, -.3], .3); break; }
    case 'lungs': for (const sx of [-1, 1]) { add(o, S, null, [.42, .85, .38], [sx * .5, 0, 0], [0, 0, sx * -.12]); add(o, G.cyl(), '#f4d6dc', [.05, .45, .05], [sx * .14, .5, 0], [0, 0, sx * .7], .3); } add(o, G.cyl(), '#f4d6dc', [.07, .5, .07], [0, .85, 0], [0, 0, 0], .3); break;
    case 'liver': add(o, S, null, [1, .55, .55], [0, 0, 0], [0, 0, -.25]); add(o, S, null, [.5, .38, .45], [.55, -.08, 0], [0, 0, .3]); break;
    case 'stomach': add(o, beanGeo(), null, [.55, .9, .5], [0, 0, 0], [0, 0, -.9]); add(o, G.cyl(), null, [.15, .5, .15], [-.35, .55, 0], [0, 0, .5]); break;
    case 'intestine': add(o, new THREE.TorusKnotGeometry(.55, .17, 120, 12, 3, 5), null, [1, .8, .6]); add(o, G.torus(Math.PI * 2, .16), '#ff9d7a', [1.05, 1.05, .9], [0, 0, 0], [0, 0, 0]); break;
    case 'brain': add(o, brainGeo(), null, [1, .82, 1.08]); add(o, S, '#f4a0b4', [.3, .28, .3], [0, -.65, -.35]); break;
    case 'kidney': for (const sx of [-1, 1]) add(o, beanGeo(), null, [.3, .5, .25], [sx * .55, 0, 0], [0, sx > 0 ? Math.PI : 0, 0]); break;
    case 'pancreas': add(o, G.capsule(), null, [.2, .55, .2], [0, 0, 0], [0, 0, Math.PI / 2 - .2]); break;
    case 'bladder': add(o, S, null, [.8, .7, .7]); break;
    case 'gall': add(o, S, null, [.5, .8, .5]); break;
    case 'uterus': { add(o, S, null, [.95, .85, .7]); const f = add(o, S, '#ffc2a6', [.38, .38, .38], [-.12, .12, .12], [0, 0, 0], .3); void f; add(o, S, '#ffc2a6', [.28, .34, .26], [.18, -.2, .15], [0, 0, .4], .3); break; }
    case 'vessel': case 'blood': { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.4, 0), new THREE.Vector3(.1, .6, .1), new THREE.Vector3(0, 0, 0), new THREE.Vector3(-.1, -.8, 0), new THREE.Vector3(.15, -1.6, 0)]); add(o, new THREE.TubeGeometry(c, 40, .16, 12), null, [1, 1, 1]); for (let k = 0; k < 5; k++) add(o, S, '#ff6b7a', [.1, .1, .05], [Math.sin(k) * .05, 1.2 - k * .6, .18], [0, 0, 0], 0); break; }
    case 'teeth': for (let k = 0; k < 10; k++) { const a = (k / 9 - .5) * 2.4; add(o, G.rbox(.3), '#ffffff', [.16, .22, .13], [Math.sin(a) * .8, (k % 2 ? -.12 : .12), Math.cos(a) * .4], [0, a, 0], .3); } o.mats.push(...[]); break;
    case 'eye': { add(o, S, '#ffffff', [1, 1, 1]); add(o, S, null, [.48, .48, .2], [0, 0, .9]); add(o, S, '#1a1a22', [.22, .22, .1], [0, 0, 1.02], [0, 0, 0], 0); break; }
    case 'throat': add(o, G.cyl(), null, [.35, 2, .35]); break;
    case 'thyroid': for (const sx of [-1, 1]) add(o, S, null, [.4, .6, .3], [sx * .42, 0, 0]); break;
    case 'spine': for (let k = 0; k < 9; k++) add(o, G.rbox(.3), null, [.28, .16, .22], [0, .8 - k * .2, 0]); break;
    case 'bone': add(o, G.cyl(), null, [.18, 1.6, .18]); for (const sy of [-1, 1]) for (const sx of [-1, 1]) add(o, S, null, [.2, .2, .2], [sx * .12, sy * .82, 0]); break;
    case 'joint': add(o, S, null, [.5, .45, .5]); add(o, G.cyl(), '#f4efe6', [.2, 1, .2], [0, .7, 0]); add(o, G.cyl(), '#f4efe6', [.2, 1, .2], [0, -.7, 0]); break;
    case 'muscle': add(o, G.capsule(), null, [.42, .45, .38]); for (let k = 0; k < 4; k++) add(o, G.cyl(), '#ffd0d8', [.02, .9, .02], [-.18 + k * .12, 0, .4], [0, 0, 0], 0); break;
    case 'skin': for (let k = 0; k < 3; k++) add(o, G.box(), k === 0 ? null : k === 1 ? '#ffd6b8' : '#ff9d9d', [1.4, .18, .9], [0, .2 - k * .2, 0]); break;
    case 'mouth': add(o, G.torus(Math.PI, .3), null, [.8, .5, .5], [0, 0, 0], [0, 0, Math.PI]); break;
    default: add(o, S, null, [.8, .8, .8]);
  }
  return o;
}
/** atur warna/emisi organ: col = warna keadaan, glow 0..1 */
export function setOrganLook(o: Organ3D, col: string, glow: number, opacity = 1) {
  const c = new THREE.Color(col); for (const m of o.mats) { m.color.copy(c); m.emissive.setRGB(c.r * glow * .5, c.g * glow * .5, c.b * glow * .5); m.transparent = opacity < 1; m.opacity = opacity; }
}
