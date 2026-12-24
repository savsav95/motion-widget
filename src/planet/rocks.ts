/**
 * Planet — versi adegan asteroid (keluhan pengguna: naskah asteroid hanya ±3 visual yang sama).
 * `asteroid` + fx: approach (asteroid di depan, Bumi berfoto di belakang) · city (melayang di atas sisi malam Bumi, lampu kota terlihat)
 * · binary (asteroid ganda: batu utama + bulan kecil mengorbit, mis. 1999 KW4) · field (Bumi dikelilingi batuan & garis orbit)
 * · belt (Jupiter + sabuk asteroid, satu asteroid terlempar keluar menuju Bumi, jejak menyala).
 */
import { THREE, sky, ease, easeIO, lerp, rng, fitDist } from './kit';
import { makeBody, makeEarth, REGIONS, earthFace } from './bodies';
import type { Live, PlanetSpec } from './shots';
import { frameUp } from './shots';
import { rockGeo, rockMat } from './cosmic';

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function lights(scene: THREE.Scene, sunDir: THREE.Vector3, amb = .07) { const L = new THREE.DirectionalLight(0xfff4e8, 3.5); L.position.copy(sunDir); scene.add(L); scene.add(new THREE.AmbientLight(0x223344, amb)); }
function debris(scene: THREE.Scene, R: () => number, n: number, spread: [number, number, number], at: THREE.Vector3, size = .05) {
  const inst = new THREE.InstancedMesh(rockGeo(R, 2), rockMat(0x77706a), n); const bits = Array.from({ length: n }, () => ({ p: V3((R() - .5) * spread[0], (R() - .5) * spread[1], (R() - .5) * spread[2]).add(at), s: size * (.4 + Math.pow(R(), 3) * 4), r: V3(R() * 6, R() * 6, R() * 6), w: (R() - .5) * .6 }));
  scene.add(inst); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  return (lt: number, drift: THREE.Vector3) => { bits.forEach((b, i) => { e.set(b.r.x + lt * b.w, b.r.y + lt * b.w * .7, b.r.z); q.setFromEuler(e); m4.compose(b.p.clone().addScaledVector(drift, lt), q, V3(b.s, b.s, b.s)); inst.setMatrixAt(i, m4); }); inst.instanceMatrix.needsUpdate = true; }; }
function faceEarth(E: THREE.Group, focus?: string) { const f = REGIONS[focus ?? ''] ?? REGIONS.indonesia; const [lat, ry] = earthFace(f[0], f[1]); (E.userData.spin as THREE.Object3D).rotation.y = ry; E.rotation.x = lat * .6; }

/** asteroid melintas di depan, Bumi (foto) di belakang — atau sangat dekat di atas sisi malam (city) */
function approach(sp: PlanetSpec, aspect: number, seed: number, city: boolean): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(city ? 44 : 34, aspect, .01, 3000); sky(scene, { milky: .7, seed });
  const sunDir = (city ? V3(-.4, .5, -.8) : V3(.9, .3, .45)).normalize(); lights(scene, sunDir, city ? .05 : .07);
  const E = makeEarth(sunDir); faceEarth(E, sp.focus); if (city) { E.scale.setScalar(9); E.position.set(0, -9.6, -4); } else { E.scale.setScalar(2.2); E.position.set(-1.6, -1.1, -12); } scene.add(E);
  const A = new THREE.Mesh(rockGeo(R, 6), rockMat()); A.scale.setScalar(city ? .9 : .55); scene.add(A); const v = aspect < 1;
  const dz = debris(scene, R, 70, [8, 3, 6], V3(0, 0, -1), .04);
  return { scene, cam, bloom: [.35, .5, .85], anchor: () => A.position.clone(), anchorR: () => .6,
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); E.userData.upd?.(lt); A.rotation.set(lt * .06, lt * .09, .4);
      A.position.set(lerp(1.2, .2, k), city ? lerp(1.6, 1.2, k) : lerp(.5, .15, k), 0); dz(lt, V3(-.12, 0, 0));
      if (city) cam.position.set(lerp(-1.6, -.6, k), .45, v ? 5.4 : 4.4); else cam.position.set(lerp(2.6, -.4, k), lerp(.4, .1, k), v ? 4.2 : 3.4);
      cam.lookAt(city ? V3(0, .4, -2) : A.position.clone().lerp(E.position, .32)); frameUp(cam, aspect); } } as Live;
}
/** asteroid ganda: batu utama berputar + bulan kecil mengorbit (garis orbit tipis) */
function binary(sp: PlanetSpec, aspect: number, seed: number): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 3000); sky(scene, { milky: .9, seed });
  const sunDir = V3(.8, .35, .5).normalize(); lights(scene, sunDir);
  const A = new THREE.Mesh(rockGeo(R, 6, .7), rockMat(0x958a7e)); A.scale.set(1, .92, 1); scene.add(A);
  const B = new THREE.Mesh(rockGeo(R, 4, 1.2), rockMat(0x847a70)); B.scale.set(.34, .26, .3); scene.add(B);
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(.35, 0, .2)); const rOrb = 2.6;
  const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 96 }, (_, i) => { const a = i / 96 * Math.PI * 2; return V3(Math.cos(a) * rOrb, 0, Math.sin(a) * rOrb).applyQuaternion(tilt); })), new THREE.LineBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: .28 })); scene.add(ring);
  const v = aspect < 1; const dz = debris(scene, R, 60, [16, 5, 12], V3(0, 0, -6), .05);
  return { scene, cam, bloom: [.22, .45, .9], anchor: () => new THREE.Vector3(), anchorR: () => 1.2,
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); A.rotation.set(.2, lt * .35, .1); B.rotation.set(lt * .4, lt * .5, 0);
      const a = 1.2 + lt * .55; B.position.copy(V3(Math.cos(a) * rOrb, 0, Math.sin(a) * rOrb).applyQuaternion(tilt)); dz(lt, V3(.08, 0, 0));
      const d = fitDist(2.4, v ? .95 : .7, 36, aspect) * lerp(1.1, .82, k); const c = -.5 + lt * .06; cam.position.set(Math.sin(c) * d, d * .28, Math.cos(c) * d); cam.lookAt(0, 0, 0); frameUp(cam, aspect); } } as Live;
}
/** Bumi dikelilingi batuan yang melintas di orbitnya + garis lintasan */
function field(sp: PlanetSpec, aspect: number, seed: number): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 3000); sky(scene, { milky: .8, seed });
  const sunDir = V3(.9, .25, .35).normalize(); lights(scene, sunDir); const E = makeEarth(sunDir); faceEarth(E, sp.focus); scene.add(E);
  const N = 260; const inst = new THREE.InstancedMesh(rockGeo(R, 2), rockMat(0x8a8178), N); scene.add(inst); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const rocks = Array.from({ length: N }, () => { const ring = Math.floor(R() * 3); return { r: 1.8 + ring * .9 + R() * .5, a: R() * Math.PI * 2, y: (R() - .5) * .25, w: (.08 + R() * .06) / (1 + ring * .5) * (R() < .5 ? 1 : 1), s: .012 + Math.pow(R(), 4) * .09, inc: [.25, -.18, .42][ring] }; });
  for (const [rr, inc] of [[2.1, .25], [3.0, -.18], [3.9, .42]] as const) { const qq = new THREE.Quaternion().setFromEuler(new THREE.Euler(inc, 0, 0)); scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, i) => { const a = i / 128 * Math.PI * 2; return V3(Math.cos(a) * rr, 0, Math.sin(a) * rr).applyQuaternion(qq); })), new THREE.LineBasicMaterial({ color: 0xff9a6a, transparent: true, opacity: .22 }))); }
  const v = aspect < 1;
  return { scene, cam, bloom: [.3, .5, .85], anchor: () => new THREE.Vector3(), anchorR: () => 1,
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); E.userData.upd?.(lt);
      rocks.forEach((b, i) => { const a = b.a + lt * b.w; const p = V3(Math.cos(a) * b.r, b.y, Math.sin(a) * b.r).applyAxisAngle(V3(1, 0, 0), b.inc); e.set(lt * .3 + i, lt * .2, i); q.setFromEuler(e); m4.compose(p, q, V3(b.s, b.s, b.s)); inst.setMatrixAt(i, m4); }); inst.instanceMatrix.needsUpdate = true;
      const d = fitDist(3.4, v ? 1 : .8, 36, aspect) * lerp(1.1, .85, k); const c = .4 + lt * .04; cam.position.set(Math.sin(c) * d, d * .32, Math.cos(c) * d); cam.lookAt(0, 0, 0); frameUp(cam, aspect); } } as Live;
}
/** Jupiter + sabuk asteroid; satu asteroid terlempar keluar jalur menuju Bumi kecil, jejak menyala */
function belt(sp: PlanetSpec, aspect: number, seed: number): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, aspect, .01, 3000); sky(scene, { milky: .8, seed });
  const v = aspect < 1; const sunDir = V3(.35, .45, 1).normalize(); lights(scene, sunDir, .12);
  const J = makeBody('jupiter', sunDir); J.scale.setScalar(v ? 1.7 : 2.2); if (v) J.position.set(-.9, 3.4, -2.5); else J.position.set(-4.4, .3, -2.5); scene.add(J);
  const E = makeEarth(sunDir); E.scale.setScalar(v ? .5 : .45); if (v) E.position.set(.9, -3.6, 1.2); else E.position.set(4.4, -.6, 1.4); faceEarth(E, sp.focus); scene.add(E);
  // sabuk: lengkung batuan di antara Jupiter & Bumi
  const N = 320; const inst = new THREE.InstancedMesh(rockGeo(R, 2), rockMat(0x8a8178), N); scene.add(inst); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const C = V3(-6, v ? 9 : 0, -9); const rocks = Array.from({ length: N }, () => ({ r: v ? 10.5 + (R() - .5) * 1.4 : 9 + (R() - .5) * 1.6, a: v ? -1.25 + R() * 1.1 : -.35 + R() * 1.25, y: (R() - .5) * .5, s: .02 + Math.pow(R(), 4) * .12, w: .012 + R() * .01 }));
  const A = new THREE.Mesh(rockGeo(R, 5), rockMat(0x9a8f84)); A.scale.setScalar(.16); scene.add(A);
  const p0 = v ? V3(.2, .9, -1) : V3(-1.2, .1, -.4), p1 = v ? V3(1.6, -1.2, .4) : V3(1.4, .35, 1.6), p2 = v ? V3(.98, -3.15, 1.2) : V3(3.7, -.45, 1.45); const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
  const trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(80)), new THREE.LineDashedMaterial({ color: 0xffa060, dashSize: .12, gapSize: .08, transparent: true, opacity: .0 })); trail.computeLineDistances(); scene.add(trail);
  const glow = new THREE.PointLight(0xffa060, 0, 2.5); scene.add(glow);
  return { scene, cam, bloom: [.4, .55, .8], anchor: () => A.position.clone(), anchorR: () => .3,
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); J.rotation.y = lt * .05; E.userData.upd?.(lt);
      rocks.forEach((b, i) => { const a = b.a + lt * b.w; const p = v ? V3(C.x + Math.cos(a) * b.r, C.y + Math.sin(a) * b.r * .9, b.y - 1) : V3(C.x + Math.cos(a) * b.r, b.y, C.z + Math.sin(a) * b.r); e.set(lt * .3 + i, lt * .2, i); q.setFromEuler(e); m4.compose(p, q, V3(b.s, b.s, b.s)); inst.setMatrixAt(i, m4); }); inst.instanceMatrix.needsUpdate = true;
      const u = ease(Math.min(1, Math.max(0, (lt - .8) / Math.max(1.5, dur - 1.6)))); A.position.copy(curve.getPoint(u)); A.rotation.set(lt, lt * .8, 0);
      (trail.material as THREE.LineDashedMaterial).opacity = .7 * Math.min(1, lt / 1.2); glow.position.copy(A.position); glow.intensity = 1.2 * u;
      if (v) { cam.position.set(lerp(-.6, .4, k), .2, lerp(12.5, 11, k)); cam.lookAt(0, lerp(.4, -.3, k), 0); } else { cam.position.set(lerp(-1.4, .6, k), 2.8, 7.4); cam.lookAt(lerp(-1.2, .8, k), 0, 0); } frameUp(cam, aspect); } } as Live;
}

export function asteroidVariant(sp: PlanetSpec, aspect: number, seed: number): Live | null {
  switch (sp.fx) { case 'approach': return approach(sp, aspect, seed, false); case 'city': return approach(sp, aspect, seed, true); case 'binary': return binary(sp, aspect, seed); case 'field': return field(sp, aspect, seed); case 'belt': return belt(sp, aspect, seed); default: return null; }
}
