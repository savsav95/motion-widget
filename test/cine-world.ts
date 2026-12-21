import * as THREE from 'three';
import { buildWorld, World, animateWorld } from '../src/cine3d/world';
import { setTime, followLights } from '../src/cine3d/kit';
let R: THREE.WebGLRenderer, W: World, cam: THREE.PerspectiveCamera;
function init(spec: any, w = 540, h = 960) {
  R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(w, h, false); R.setPixelRatio(1);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(R.domElement); W = buildWorld(spec); cam = new THREE.PerspectiveCamera(55, w / h, .05, 200);
  return { places: Object.values(W.places).map(p => ({ id: p.id, min: p.min.toArray(), max: p.max.toArray(), spots: Object.keys(p.spots) })), doors: W.doors.map(d => [d.a, d.b, d.kind, d.leaves.length]), obst: W.obst.length };
}
function shot(pos: number[], at: number[], fov = 55, tod = 0, t = 0) { cam.position.set(pos[0], pos[1], pos[2]); cam.lookAt(at[0], at[1], at[2]); cam.fov = fov; cam.updateProjectionMatrix(); setTime(W, tod, R); followLights(W, new THREE.Vector3(at[0], 0, at[2]), cam.position); animateWorld(W, t, [new THREE.Vector3(at[0], 0, at[2])]); R.render(W.scene, cam); }
(window as any).CW = { init, shot, get W() { return W; } };
