// Prototipe 3D Sinematik: satu shot panjang ruko → trotoar → kamera mengitari tokoh → naik melihat jalan (siang → senja)
import * as THREE from 'three';
import { buildWorld, setTime, setRain, cinePerson, camAt, walkAt, basePose, drawWords, wordsOf, Key, WalkKey, Word } from '../src/cine3d/shot';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
let R: THREE.WebGLRenderer, W: ReturnType<typeof buildWorld>, cam: THREE.PerspectiveCamera, out: HTMLCanvasElement, g: CanvasRenderingContext2D, hero: ReturnType<typeof cinePerson>;
let OW = 720, OH = 1280;

const WALK: WalkKey[] = [
  { t: 0, p: V(-.4, 0, -3.0), face: 0 }, { t: 2.4, p: V(-.4, 0, -3.0), face: 0 },
  { t: 4.6, p: V(0, 0, -.7) }, { t: 5.9, p: V(0, 0, .8) }, { t: 7.5, p: V(1.5, 0, 1.35) },
  { t: 8.1, p: V(1.5, 0, 1.35), face: .35 }, { t: 16, p: V(1.5, 0, 1.35), face: .35 },
];
const C = V(1.5, 0, 1.35);
const orbit = (t: number, deg: number, r: number, y: number, fov: number, lookY = .72): Key => { const a = deg * Math.PI / 180; return { t, pos: V(C.x + Math.sin(a) * r, y, C.z + Math.cos(a) * r), at: V(C.x, lookY, C.z), fov }; };
const KEYS: Key[] = [
  { t: 0, pos: V(.95, .66, -1.45), at: V(-.4, .64, -3.0), fov: 52 },
  { t: 2.2, pos: V(.6, .62, -1.85), at: V(-.38, .68, -3.0), fov: 48 },
  { t: 3.2, pos: V(.35, .58, -.75), at: V(-.25, .62, -2.4), fov: 56 },
  { t: 4.4, pos: V(.28, .52, .95), at: V(-.05, .62, -1.3), fov: 62 },
  { t: 5.7, pos: V(.9, .62, 3.3), at: V(.2, .6, .4), fov: 58 },
  orbit(7.4, 30, 2.6, .62, 54, .6),
  orbit(8.6, 62, 2.4, .66, 50, .62),
  orbit(9.8, 92, 2.3, .72, 50, .64),
  orbit(10.9, 112, 2.3, .8, 52, .64),
  { t: 12.4, pos: V(C.x + .9, 1.1, C.z + 2.6), at: V(C.x - .1, .62, C.z - .1), fov: 56 },
  { t: 14.2, pos: V(C.x + .7, 2.5, C.z + 4.6), at: V(C.x - .4, .7, C.z - .6), fov: 58 },
  { t: 16, pos: V(C.x + .6, 3.0, C.z + 5.4), at: V(C.x - .5, .75, C.z - .8), fov: 58 },
];
const WORDS: Word[] = [
  ...wordsOf('Setiap pagi Raka membuka kedainya', .3, 3.3),
  ...wordsOf('lalu melangkah keluar ke trotoar', 3.6, 7.1),
  ...wordsOf('menatap jalan yang mulai ramai', 7.4, 10.6),
  ...wordsOf('sampai sore datang tanpa terasa', 11, 15.2),
];

function init(w = 720, h = 1280) {
  OW = w; OH = h;
  R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(w, h, false); R.setPixelRatio(1);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  W = buildWorld(); cam = new THREE.PerspectiveCamera(55, w / h, .05, 200);
  hero = cinePerson({ skin: '#f1c9a5', hair: 'short', hairCol: '#2a2230', top: '#2f8a7a', bottom: '#2a2f45', shoe: '#f4f4f4', sleeve: 'long', legK: .82, head: 1.12 });
  W.scene.add(hero.root);
  // apron cokelat di depan baju
  const ap = new THREE.Mesh(new THREE.BoxGeometry(.13, .2, .01), new THREE.MeshStandardMaterial({ color: '#b8743a', roughness: .8 })); ap.position.set(0, .11, .085); hero.upper.add(ap);
  out = document.createElement('canvas'); out.width = w; out.height = h; g = out.getContext('2d')!; document.body.appendChild(out);
}
function frame(t: number) {
  const st = walkAt(WALK, t); hero.root.position.copy(st.p); hero.root.rotation.y = st.face;
  const P = basePose(t, st.walking, st.phase, 0); if (t < 2.2) P.eyes = t > .8 && t < 1.8 ? 'happy' : 'open'; if (t > 8.5 && t < 10.5) P.headTilt = -.06;
  hero.pose(P, t);
  camAt(KEYS, t, cam, t > 11.5 ? .6 : 1);
  const tod = t < 10.8 ? 0 : Math.min(1.25, (t - 10.8) / 4 * 1.25); setTime(W, tod, R); setRain(W, 0, t, cam);
  R.render(W.scene, cam);
  g.drawImage(R.domElement, 0, 0, OW, OH);
  // vinyet halus
  const vg = g.createRadialGradient(OW / 2, OH * .5, OH * .3, OW / 2, OH * .5, OH * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = vg; g.fillRect(0, 0, OW, OH);
  drawWords(g, OW, OH, WORDS, t);
}
(window as any).CINE = { init, frame, dur: 15.6, canvas: () => out };
