/**
 * 3D Sinematik — penggambar per bingkai. Dunia + sutradara di-cache per rencana; tiap bingkai hanya memindah tokoh, pintu,
 * kendaraan, cahaya & kamera lalu merender ke kanvas 2D. Subtitle kata per kata (kata aktif kuning) digambar di atasnya.
 */
import { THREE, setTime, setRain, followLights, hashStr } from './kit';
import { dressStory, boxOpen, boxCarry, animateStory } from './story';
import { buildWorld, animateWorld, World, placeAt } from './world';
import { worldFor, direct, walkAt, segAt, camAt, keyAt, Direction, PlanLike, Actor, actsOf, CineAct } from './director';
import { Person, PLook } from '../three3d/person';
import { toPPose } from '../flat3d';
import { makeChore3D, Chore3D } from '../three3d/chores3d';
import { makeProp3D } from '../three3d/props3d';
import { FURN } from './furniture';
import { BUILDINGS } from './buildings';
import { STREETS } from './streets';
import type { CharState } from '../character';
import { wordOnsets, setVoice } from '../wordsync';
import { drawEmote, emoteFor, EmoteName } from '../emote';
import { rng } from './kit';

export { CAM_MOVES } from './director';
export type { CineScene, CamMove } from './director';

/** Person → tampilan sinematik: bahan toon diganti PBR, garis tepi dibuang */
export function cinePerson(look: PLook): Person {
  const p = new Person(look, .0001);
  const swap = (t: THREE.MeshToonMaterial, head: boolean) => { const n = new THREE.MeshStandardMaterial({ color: t.color, roughness: .6, metalness: 0, transparent: t.transparent, opacity: t.opacity });
    if (head) { n.emissive = t.color.clone(); n.emissiveIntensity = .12; } return n; };
  const done = new Map<THREE.Material, THREE.Material>();
  p.root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (o.name === 'outline') { o.visible = false; return; }
    const src = m.material as THREE.Material; if ((src as any).isMeshToonMaterial) { let n = done.get(src); if (!n) { const head = p.headMats.includes(src as any) || src === p.skinMat; n = swap(src as THREE.MeshToonMaterial, head); done.set(src, n);
      const i = p.mats.indexOf(src as any); if (i >= 0) (p.mats as any)[i] = n; const j = p.headMats.indexOf(src as any); if (j >= 0) (p.headMats as any)[j] = n; }
      m.material = n; }
    m.castShadow = true; });
  return p;
}

interface Cache { key: string; W: World; D: Direction; people: { a: Actor; p: Person; seed: number }[]; R: THREE.WebGLRenderer; cam: THREE.PerspectiveCamera; w: number; h: number; words: { w: string; a: number; b: number; s: number }[] }
let C: Cache | null = null; const CACHE: Cache[] = []; let ACTS: { key: string; acts: CineAct[] } | null = null; let RR: THREE.WebGLRenderer | null = null;
function renderer(w: number, h: number) {
  if (!RR) { try { RR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); } catch { return null; }
    RR.setPixelRatio(1); RR.outputColorSpace = THREE.SRGBColorSpace; RR.toneMapping = THREE.ACESFilmicToneMapping; RR.toneMappingExposure = 1.05; RR.shadowMap.enabled = true; RR.shadowMap.type = THREE.PCFSoftShadowMap; }
  const s = RR.getSize(new THREE.Vector2()); if (s.x !== w || s.y !== h) RR.setSize(w, h, false); return RR;
}
/** lepas memori GPU dunia lama (geometri, bahan, tekstur). Aman untuk aset bersama: three.js mengunggah ulang bila dipakai lagi. */
function dispose(c: Cache) { const mats = new Set<THREE.Material>(), tex = new Set<THREE.Texture>();
  c.W.scene.traverse(o => { const m = o as THREE.Mesh; if ((m as any).geometry) (m as any).geometry.dispose?.(); const mm = (m as any).material; if (mm) for (const q of Array.isArray(mm) ? mm : [mm]) mats.add(q); });
  for (const m of mats) { for (const v of Object.values(m as any)) if (v && (v as THREE.Texture).isTexture) tex.add(v as THREE.Texture); m.dispose(); }
  for (const t of tex) t.dispose(); const env = c.W.scene.environment; if (env) env.dispose(); c.W.scene.clear(); c.R.renderLists?.dispose?.(); }

/** siapkan (atau ambil dari cache) dunia + sutradara untuk rencana ini */
function actsFor(plan: PlanLike): CineAct[] { const key = JSON.stringify([plan.scenes.map(s => [s.start, s.end, s.text, s.cine]), plan.cine, plan.duration, plan.vseed]); if (!ACTS || ACTS.key !== key) ACTS = { key, acts: actsOf(plan) }; return ACTS.acts; }
/** babak yang berlaku pada waktu t */
export function actAt(plan: PlanLike, t: number): { act: CineAct; i: number; n: number } { const acts = actsFor(plan); let i = 0; while (i < acts.length - 1 && t >= acts[i + 1].start) i++; return { act: acts[i], i, n: acts.length }; }
export function prepareCine(plan0: PlanLike & { voiceEnv?: number[] }, w: number, h: number, t = 0): Cache | null {
  const plan = actAt(plan0, t).act?.plan ?? plan0;
  const key = JSON.stringify([plan.scenes.map(s => [s.start, s.end, s.text, s.cine]), plan.cine, plan.duration, plan.vseed]);
  const sc = Math.min(1, QMAX / Math.min(w, h)); const R = renderer(Math.round(w * sc), Math.round(h * sc)); if (!R) return null; // resolusi 3D dibatasi (sisi pendek ≤900 px), diperbesar saat ditempel → ekspor lebih cepat
  const hit = CACHE.find(c => c.key === key); if (hit) { hit.w = w; hit.h = h; C = hit; return hit; }
  while (CACHE.length >= 2) dispose(CACHE.shift()!);
  const { spec, places } = worldFor(plan); const W = buildWorld(spec); dressStory(W, plan.scenes.map(s => s.text), places, plan.scenes.map(s => [s.start, s.end] as [number, number])); const D = direct(plan, W, spec, places);
  const people = D.actors.map((a, i) => { const p = cinePerson(a.look); W.scene.add(p.root); return { a, p, seed: i * 1.7 + (hashStr(a.id) % 7) }; });
  const cam = new THREE.PerspectiveCamera(52, w / h, .04, 220);
  C = { key, W, D, people, R, cam, w, h, words: [] }; CACHE.push(C); (globalThis as any).__cineC = C;
  (globalThis as any).__cineInfo = { street: spec.street, lots: W.lots.map(l => l.id + (l.interior ? '*' : '')), beats: D.beats.map(b => [b.a, b.place, b.spot.id, b.act, b.pose, b.expr, b.cam, b.walk && b.walk.map(x => +x.toFixed(1)), b.other?.name]), cam: D.cam.slice(0, 8).map(k => [+k.t.toFixed(2), k.pos.toArray().map(v => +v.toFixed(2)), k.at.toArray().map(v => +v.toFixed(2)), k.cut ? 1 : 0]), actors: D.actors.map(a => [a.name, a.keys.slice(0, 4).map(k => [+k.t.toFixed(2), k.p.toArray().map(v => +v.toFixed(2))])]), hero0: D.actors[0].keys.slice(0, 3).map(k => [k.t, k.p.toArray().map(v => +v.toFixed(2)), k.face]), places: Object.values(W.places).filter((p: any) => p.id.startsWith('rumah4')).map((p: any) => [p.id, p.min.toArray(), p.max.toArray()]) };
  return C;
}
// ------------------------------------------------------------------ kegiatan sungguhan (berenang, ayunan, motor…)
interface FxState { chores: Map<string, Chore3D>; held: Map<string, THREE.Object3D>; swing?: THREE.Object3D | null; veh?: THREE.Group; vehKind?: string }
const FXS = new WeakMap<Person, FxState>(); const _Q = new THREE.Quaternion(), _V = new THREE.Vector3(), _INV = new THREE.Matrix4(), _X = new THREE.Vector3(1, 0, 0);
function fxOf(p: Person): FxState { let f = FXS.get(p); if (!f) { f = { chores: new Map(), held: new Map() }; FXS.set(p, f); } return f; }
function menuModel(): THREE.Group { const g = new THREE.Group(); const cov = new THREE.MeshStandardMaterial({ color: '#7a1e22', roughness: .6 }), pg = new THREE.MeshStandardMaterial({ color: '#f6efe0', roughness: .8 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.13, .19, .006), cov); m.position.set(s * .062, .06, 0); m.rotation.y = s * .32; g.add(m); const q = new THREE.Mesh(new THREE.BoxGeometry(.12, .17, .002), pg); q.position.set(s * .06, .06, .005); q.rotation.y = s * .32; g.add(q); } return g; }
const HOLD_MODEL: Record<string, () => THREE.Object3D> = {
  menu: menuModel, kardus: boxCarry,
  buku: () => bookModel('#2f5d9a', false), catatan: () => { const g = bookModel('#c9862f', true); return g; },
  koran: () => { const g = new THREE.Group(); const pg = new THREE.MeshStandardMaterial({ color: '#e9e4d6', roughness: .9, side: THREE.DoubleSide }), ink = new THREE.MeshBasicMaterial({ color: '#4a4a4a' });
    for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.2, .3), pg); m.position.set(sd * .098, .1, 0); m.rotation.y = sd * .22; g.add(m); for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(k === 0 ? .16 : .15, k === 0 ? .025 : .008), ink); l.position.set(sd * .098 - sd * .002, .22 - k * .032 - (k ? .015 : 0), .004); l.rotation.y = sd * .22; l.position.z += .002; g.add(l); } } return g; },
  tas: () => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#6b3f25', roughness: .55 }); const b = new THREE.Mesh(new THREE.BoxGeometry(.24, .18, .08), m); b.position.y = -.14; g.add(b);
    const h = new THREE.Mesh(new THREE.TorusGeometry(.05, .008, 6, 16, Math.PI), m); h.position.y = -.05; g.add(h); const c = new THREE.Mesh(new THREE.BoxGeometry(.04, .02, .085), new THREE.MeshStandardMaterial({ color: '#c8a24a', metalness: .6, roughness: .3 })); c.position.y = -.08; g.add(c); return g; },
  payung: () => { const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .62, 6), new THREE.MeshStandardMaterial({ color: '#333' })); sh.position.y = .3; g.add(sh);
    const cv = new THREE.Mesh(new THREE.ConeGeometry(.4, .16, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: .6, side: THREE.DoubleSide })); cv.position.y = .62; g.add(cv); return g; },
  uang: () => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#d1495b', roughness: .8, side: THREE.DoubleSide }), m2 = new THREE.MeshStandardMaterial({ color: '#3a7bc8', roughness: .8, side: THREE.DoubleSide });
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(.15, .07), k === 1 ? m2 : m); b.position.set(k * .012, .03 + k * .006, k * .003); b.rotation.z = (k - 1) * .25; g.add(b); } return g; },
  'kantong-plastik': () => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: .7, transparent: true, opacity: .93 }); const b = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), m); b.scale.set(1, 1.15, .7); b.position.y = -.2; g.add(b);
    for (const sd of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.035, .008, 5, 10, Math.PI), m); h.position.set(sd * .025, -.06, 0); g.add(h); }
    const it = new THREE.Mesh(new THREE.BoxGeometry(.07, .09, .05), new THREE.MeshStandardMaterial({ color: '#e08a2a' })); it.position.set(.03, -.1, 0); g.add(it); return g; },
  pensil: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .13, 6), new THREE.MeshStandardMaterial({ color: '#f2c230' })); b.rotation.x = .9; g.add(b); return g; },
};
/** buku terbuka (catatan = halaman bergaris) */
function bookModel(col: string, lines: boolean): THREE.Group { const g = new THREE.Group(); const cov = new THREE.MeshStandardMaterial({ color: col, roughness: .6 }), pg = new THREE.MeshStandardMaterial({ color: '#f8f4ea', roughness: .85 }), ln = new THREE.MeshBasicMaterial({ color: '#8fb0d8' });
  for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.12, .17, .008), cov); m.position.set(sd * .058, .06, 0); m.rotation.y = sd * .28; g.add(m); const q = new THREE.Mesh(new THREE.BoxGeometry(.11, .155, .012), pg); q.position.set(sd * .055, .06, .006); q.rotation.y = sd * .28; g.add(q);
    if (lines) for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.09, .003), ln); l.position.set(sd * .055 - sd * .004, .12 - k * .022, .0135); l.rotation.y = sd * .28; g.add(l); } } return g; }
/** samakan ukuran benda pegangan dari props3d (tinggi sasaran) */
function fitH(o: THREE.Object3D, h: number) { const bb = new THREE.Box3().setFromObject(o); const k = h / Math.max(.01, bb.max.y - bb.min.y); o.scale.multiplyScalar(k); o.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(o); o.position.y -= b2.min.y; const w = new THREE.Group(); w.add(o); return w; }
const HOLD_H: Record<string, number> = { kopi: .09, 'teh-manis': .1, gelas: .11, hp: .14 };
function heldOf(W: World, p: Person, id: string): THREE.Object3D { const f = fxOf(p); let o = f.held.get(id); if (!o) { o = HOLD_MODEL[id] ? HOLD_MODEL[id]() : HOLD_H[id] ? fitH(makeProp3D(id), HOLD_H[id]) : makeProp3D(id); o.traverse(q => { q.castShadow = true; }); W.scene.add(o); f.held.set(id, o); } return o; }
/** kendaraan tokoh utama (model jalan sinematik), menempel di root tokoh */
function vehicleOf(W: World, p: Person, kind: 'ride' | 'drive'): THREE.Group { const f = fxOf(p); if (f.veh && f.vehKind === kind) return f.veh; if (f.veh) f.veh.removeFromParent();
  const g = new THREE.Group(); const inner = new THREE.Group(); inner.rotation.y = -Math.PI / 2; g.add(inner); FURN[kind === 'drive' ? 'car' : 'motorbike'](inner, W, { col: kind === 'drive' ? '#2a6ac8' : '#c83a3a' });
  if (kind === 'drive') { const m = inner.children[0]; const parts = m.children as THREE.Mesh[]; if (parts[1]) parts[1].visible = false; if (parts[2]) { const gm = (parts[2].material as THREE.MeshStandardMaterial).clone(); gm.transparent = true; gm.opacity = .28; gm.depthWrite = false; parts[2].material = gm; }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(.85, .04, 1.0), (parts[0].material as THREE.Material)); roof.position.set(0, .86, -.1); m.add(roof); g.scale.setScalar(1.45); g.position.set(0, -.3, .12); }
  else { g.scale.setScalar(1.2); g.position.set(0, -.32, .1); }
  g.traverse(o => { o.castShadow = true; }); p.root.add(g); f.veh = g; f.vehKind = kind; return g; }
function choreOf(p: Person, name: string): Chore3D | null { const f = fxOf(p); let c = f.chores.get(name); if (c === undefined) { c = makeChore3D(name) ?? undefined as any; if (c) { p.root.add(c.g); if (name === 'ride' || name === 'drive') c.g.rotation.y = Math.PI; } f.chores.set(name, c as Chore3D); } return c ?? null; }

/** tinggi dudukan dari titik duduk terdekat (kursi/sofa/bangku); undefined bila tidak ada */
function seatHAt(Wd: any, p: THREE.Vector3): number | undefined { let best: number | undefined, bd = .35;
  for (const pl of Object.values(Wd.places) as any[]) for (const sp of Object.values(pl.spots) as any[]) if (sp.seat) { const d = Math.hypot(sp.p.x - p.x, sp.p.z - p.z); if (d < bd) { bd = d; best = sp.p.y + sp.seat; } }
  return best; }
/** mutu menyesuaikan perangkat: bila menggambar 3D rata-rata > 220 ms/bingkai (perangkat lambat), sisi pendek render diturunkan 900 → 760 → 640 px (hanya turun, tidak naik lagi) */
let QMAX = 900, qAvg = 0, qN = 0;
function adaptQ(ms: number) { if (ms > 2000) return; qAvg = qN ? qAvg * .85 + ms * .15 : ms; qN++; if (qN >= 10 && qAvg > 220 && QMAX > 640) { QMAX = QMAX > 800 ? 760 : 640; qN = 0; } }
const XPREV: { cv?: HTMLCanvasElement; i: number; t: number } = { i: -1, t: -9 };
const angLerp = (a: number, b: number, k: number) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; };

/** gambar satu bingkai; mengembalikan false bila WebGL tidak tersedia */
export function renderCine(ctx: CanvasRenderingContext2D, plan: PlanLike & { voiceEnv?: number[]; showSubtitles?: boolean }, t: number, W: number, H: number): boolean {
  const sc = Math.min(1, 1280 / Math.max(W, H)); const w = Math.round(W * sc), h = Math.round(H * sc);
  const c = prepareCine(plan, w, h, t); if (!c) return false; const AA = actAt(plan, t);
  const { W: Wd, D, cam } = c; if (Math.abs(cam.aspect - w / h) > 1e-3) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
  camAt(D.cam, t, cam, 1); const hk0 = c.people[0] ? walkAt(c.people[0].a.keys, t).p : null;
  // tokoh
  const pos: THREE.Vector3[] = [];
  for (const { a, p, seed } of c.people) {
    const wk = walkAt(a.keys, t); let vis = wk.p.y > -50;
    // pejalan kaki tidak boleh menghalangi kamera → disembunyikan saat dekat kamera atau di antara kamera & tokoh utama
    if (vis && hk0 && a.id.startsWith('ped')) { const cp = cam.position; const dc = Math.hypot(wk.p.x - cp.x, wk.p.z - cp.z); const ab = _V.set(hk0.x - cp.x, 0, hk0.z - cp.z); const L = ab.length(); const u = L > 1e-3 ? ((wk.p.x - cp.x) * ab.x + (wk.p.z - cp.z) * ab.z) / (L * L) : 0;
      const dl = Math.hypot(cp.x + ab.x * u - wk.p.x, cp.z + ab.z * u - wk.p.z); if (dc < 1.4 || (u > -.1 && u < 1.05 && dl < .55) || Math.hypot(wk.p.x - hk0.x, wk.p.z - hk0.z) < .8) vis = false; }
    p.root.visible = vis; if (!vis) continue;
    const sg = segAt(a.segs, t); const cur = sg.cur; const fx = cur.fx; const moveFx = fx === 'swim' || fx === 'ride' || fx === 'drive'; const walking = wk.walking && !moveFx;
    const talk = a.talk.some(([x, y]) => t >= x && t <= y);
    const st: CharState = { pose: walking ? 'walk' : cur.pose, prevPose: walking ? 'walk' : sg.prev.pose, poseK: walking ? 1 : sg.k, expr: walking ? (cur.expr === 'sad' ? 'sad' : 'neutral') : talk && cur.expr === 'neutral' ? 'talk' : cur.expr, look: [0, 0],
      blink: ((t + seed * 1.3) % 3.9) < .11, mouth: talk ? Math.abs(Math.sin(t * 8.5 + seed)) * .8 * (.6 + .4 * Math.abs(Math.sin(t * 2.3))) : 0, walkPhase: wk.phase, walking, running: false, t };
    const seat = !walking && cur.seat ? 1 : 0; const lie = !walking && cur.lie && sg.k > .6;
    if (fx === 'push' && wk.walking) { st.walking = true; st.walkPhase = wk.phase * .7; st.pose = 'present'; st.prevPose = 'present'; st.poseK = 1; }
    if (fx === 'menu' || fx === 'phone') { st.pose = fx === 'menu' ? 'hold' as any : 'scroll' as any; }
    if (fx === 'call') st.pose = 'phone' as any;
    const hold = !fx && !walking ? cur.hold : walking && (cur.hold === 'tas' || cur.hold === 'kantong-plastik' || cur.hold === 'payung' || cur.hold === 'kardus') ? cur.hold : undefined;
    if (hold === 'buku' || hold === 'catatan' || hold === 'koran') { st.pose = 'hold' as any; st.prevPose = 'hold' as any; st.poseK = 1; }
    if (hold === 'uang') { st.pose = 'count' as any; }
    if (!walking && (hold === 'tas' || hold === 'kantong-plastik' || hold === 'payung') && !['present', 'talk', 'shock', 'sad', 'think'].includes(st.pose)) { st.pose = 'idle' as any; st.prevPose = 'idle' as any; st.poseK = 1; }
    const P = toPPose(st, 1, seat, p.drop);
    if (seat) { const sh = cur.floor ? wk.p.y + .03 : seatHAt(Wd, wk.p); if (sh != null) P.seatH = (sh - wk.p.y) / (p.root.scale.y || 1); }
    if (seat && cur.floor && !walking && cur.pose === 'sit' && (cur.expr === 'think' || cur.expr === 'sad')) P.headTilt = (P.headTilt ?? 0) + .18; // termenung: kepala menunduk
    if (seat && cur.floor && !walking && sg.k < 1) P.seatH = (P.seatH ?? .03) + (1 - sg.k) * .25; // turun duduk pelan
    const FX = fxOf(p); for (const [n, c] of FX.chores) if (c) c.g.visible = n === fx; for (const [, o] of FX.held) o.visible = false;
    if (lie) { p.root.rotation.set(-Math.PI / 2, 0, 0); p.root.position.set(wk.p.x, .34, wk.p.z); P.eyes = 'shut'; }
    else if (fx === 'swim') { const ph = t * 4.2 + seed; p.root.rotation.set(Math.PI / 2 * .9, wk.face, 0, 'YXZ'); p.root.position.set(wk.p.x, wk.p.y + .03 + Math.sin(ph * 2) * .012, wk.p.z);
      P.hands = [[-.16, .18 + .32 * Math.sin(ph)], [.16, .18 - .32 * Math.sin(ph)]]; P.handZ = [.12 * Math.cos(ph), -.12 * Math.cos(ph)]; P.handAbs = true; P.sway = 0; P.lean = 0; P.walk = ph * 1.6; P.stride = .04; P.eyes = 'squint'; }
    else if (fx === 'swing') { if (FX.swing === undefined) { let best: THREE.Object3D | null = null, bd = 1.2; Wd.scene.traverse(o => { if (o.name === 'swing-seat') { o.getWorldPosition(_V); const d = Math.hypot(_V.x - wk.p.x, _V.z - wk.p.z); if (d < bd) { bd = d; best = o; } } }); FX.swing = best; }
      const th = .5 * Math.sin(t * 2.3 + seed) * Math.min(1, (t - cur.t) / 1.5); if (FX.swing) FX.swing.rotation.x = th; const face = cur.face ?? wk.face; const fd = new THREE.Vector3(Math.sin(face), 0, Math.cos(face));
      p.root.rotation.set(0, face, 0, 'YXZ'); p.root.position.copy(wk.p).add(_V.set(0, .97 * (1 - Math.cos(th)), -.97 * Math.sin(th))); p.root.rotateOnWorldAxis(_X, th); void fd; P.hands = [[-.13, .02], [.13, .02]]; P.handAbs = true; P.eyes = 'happy'; P.mouth = Math.max(P.mouth, .25); }
    else { const face = walking || moveFx ? wk.face : angLerp(wk.face, cur.face ?? wk.face, sg.k); p.root.rotation.set(0, face, 0); p.root.position.copy(wk.p); if (fx === 'push') P.lean = .22; }
    if (FX.swing && fx !== 'swing') FX.swing.rotation.x *= .9;
    // kendaraan & benda pegangan
    if (FX.veh) FX.veh.visible = fx === FX.vehKind;
    if (fx === 'ride' || fx === 'drive') { const v = vehicleOf(Wd, p, fx); v.visible = true; p.root.position.y += fx === 'ride' ? .3 : .3; P.handZ = [.24, .24]; }
    if (fx === 'call' || fx === 'phone') { const c = choreOf(p, fx); if (c) { c.g.visible = true; if (c.reach) P.handZ = [c.reach, c.reach]; } }
    { let bx = FX.held.get('#box'); if (fx === 'pack') { if (!bx) { bx = boxOpen(); Wd.scene.add(bx); FX.held.set('#box', bx); } bx.visible = true; const f0 = cur.face ?? wk.face; bx.position.set(wk.p.x + Math.sin(f0) * .5, wk.p.y, wk.p.z + Math.cos(f0) * .5); bx.rotation.y = f0;
        const ph = (t - cur.t) * 1.6 + seed; const k1 = Math.max(0, Math.sin(ph)), k2 = Math.max(0, Math.sin(ph + 2.2)); P.hands = [[-.12, -.2 - .12 * k1], [.12, -.2 - .12 * k2]]; P.handZ = [.3 + .06 * k1, .3 + .06 * k2]; P.handAbs = true; P.headTilt = (P.headTilt ?? 0) + .22; }
      else if (hold !== 'kardus') { const ps = a.segs.filter(q => q.fx === 'pack' && q.t < t).pop(); const carried = a.segs.some(q => q.hold === 'kardus' && q.t < t && ps && q.t > ps.t);
        if (ps && !carried) { if (!bx) { bx = boxOpen(); Wd.scene.add(bx); FX.held.set('#box', bx); } const pp = walkAt(a.keys, ps.t + .6).p; const f0 = ps.face ?? 0; bx.position.set(pp.x + Math.sin(f0) * .5, pp.y, pp.z + Math.cos(f0) * .5); bx.rotation.y = f0; bx.visible = true; } } } // kardus tetap di lantai setelah dikemas
    // benda di tangan: minum (tangan naik ke mulut berkala), payung di atas kepala, menulis (tangan kanan bergoyang)
    if (hold === 'kopi' || hold === 'teh-manis' || hold === 'gelas') { const ph = ((t - cur.t + seed) % 3.6) / 3.6; const sip = ph > .55 && ph < .9 ? Math.sin((ph - .55) / .35 * Math.PI) : 0; const sitK = seat ? 1 : 0;
      const y0 = sitK ? -.45 : -.58, y1 = sitK ? -.71 : -.78; P.hands[1] = [.13 - .05 * sip, y0 + (y1 - y0) * sip]; P.handZ = [P.handZ?.[0] ?? 0, .1 - .04 * sip]; P.handAbs = true; if (sip > .6) P.mouth = Math.max(P.mouth, .15); }
    if (hold === 'kardus') { P.hands = [[-.15, -.6], [.15, -.6]]; P.handZ = [.24, .24]; P.handAbs = true; P.sway = 0; }
    if (hold === 'payung') { P.hands[1] = [.07, (seat ? -.47 : -.64)]; P.handZ = [P.handZ?.[0] ?? 0, .1]; P.handAbs = true; }
    if (hold === 'catatan') { P.hands[1] = [P.hands[1][0] - .03 + .012 * Math.sin(t * 9), P.hands[1][1] + .02 + .008 * Math.sin(t * 13)]; P.headTilt = (P.headTilt ?? 0) + .14; }
    if (hold === 'buku' || hold === 'koran') P.headTilt = (P.headTilt ?? 0) + .1;
    p.pose(P, t, seed); pos.push(wk.p);
    if (fx === 'call' || fx === 'phone') { const c = FX.chores.get(fx); if (c?.upd) { p.root.updateMatrixWorld(true); _INV.copy(p.root.matrixWorld).invert(); c.upd(t, p.handW, v => v.clone().applyMatrix4(_INV)); } }
    const hid = fx === 'menu' ? 'menu' : fx === 'call' || fx === 'phone' ? 'hp' : null;
    if (hold) { const o = heldOf(Wd, p, hold); o.visible = true; const face = p.root.rotation.y;
      if (hold === 'buku' || hold === 'catatan' || hold === 'koran') { o.position.copy(p.handW[0]).lerp(p.handW[1], .5).add(_V.set(0, hold === 'koran' ? -.02 : .03, 0)); o.rotation.set(hold === 'koran' ? -.15 : -.55, face, 0, 'YXZ');
        if (hold === 'catatan') { const pc = heldOf(Wd, p, 'pensil'); pc.visible = true; pc.position.copy(p.handW[1]); pc.rotation.set(0, face, 0, 'YXZ'); } }
      else if (hold === 'tas' || hold === 'kantong-plastik') { o.position.copy(p.handW[1]); o.rotation.set(0, face + Math.PI / 2, 0); }
      else if (hold === 'payung') { o.position.copy(p.handW[1]).add(_V.set(0, -.08, 0)); o.rotation.set(0, face, 0); }
      else if (hold === 'kardus') { o.position.copy(p.handW[0]).lerp(p.handW[1], .5).add(_V.set(Math.sin(face) * .08, .02, Math.cos(face) * .08)); o.rotation.set(0, face, 0); }
      else { o.position.copy(p.handW[1]).add(_V.set(0, -.035, 0)); o.rotation.set(0, face, 0); } }
    if (hid) { const o = heldOf(Wd, p, hid); o.visible = true; const hi = 1; const ho = p.handObj(hi); ho.updateMatrixWorld(true); o.position.copy(p.handW[hi]); ho.getWorldQuaternion(_Q); o.quaternion.copy(_Q); o.position.add(_V.set(0, .02, 0).applyQuaternion(_Q)); if (hid === 'menu') { o.position.copy(p.handW[0]).lerp(p.handW[1], .5).add(_V.set(0, .05, 0)); o.rotation.set(-.5, wk.face, 0, 'YXZ'); } }
    // perahu yang didorong ikut bergerak
    for (let k = 0; k < a.segs.length; k++) { const q = a.segs[k]; if (!q.obj || !q.at || t < q.t) continue; const o = Wd.scene.getObjectByName(q.obj); if (!o) continue; if (!o.userData.p0) o.userData.p0 = o.position.clone(); const te = Math.min(t, a.segs[k + 1]?.t ?? 1e9); const off = walkAt(a.keys, te).p.sub(q.at).setY(0); o.position.copy(o.userData.p0).add(off); }
  }
  animateWorld(Wd, t, pos); animateStory(Wd, t);
  const tod = keyAt(D.tod, t), rain = keyAt(D.rain, t); setTime(Wd, tod, c.R); if (tod > 1.4 && hk0 && Wd.places[placeAt(Wd, hk0)]?.kind === 'in') { const k = Math.min(1, (tod - 1.4) / .6); Wd.hemi.intensity *= 1 - .45 * k; Wd.sun.intensity *= 1 - .7 * k; } // malam di dalam ruangan: remang, lampu kuning menonjol
  const hero = c.people[0]; const hp = hero ? walkAt(hero.a.keys, t).p : new THREE.Vector3();
  followLights(Wd, hp, cam.position); setRain(Wd, rain, t, cam);
  const q0 = performance.now(); c.R.render(Wd.scene, cam);
  ctx.save(); ctx.drawImage(c.R.domElement, 0, 0, W, H); adaptQ(performance.now() - q0);
  // vinyet halus
  const vg = ctx.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .35, W / 2, H * .5, Math.max(W, H) * .72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.3)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  // lompat potong → kedip gelap singkat
  for (const ct of D.cuts) { const d = Math.abs(t - ct); if (d < .14 && D.actors[0].keys.some(k => k.cut && Math.abs(k.t - ct) < .2)) { ctx.fillStyle = `rgba(0,0,0,${(1 - d / .14) * .8})`; ctx.fillRect(0, 0, W, H); } }
  // pindah babak (tempat lain): gelap sebentar
  // pindah babak (tempat lain): bingkai terakhir babak lama larut ke babak baru (tanpa layar hitam); bila bingkai lama tidak ada (lompat waktu), gelap sebentar
  if (AA.n > 1) { const st = AA.act.start, en = AA.act.end, XF = .8; const cv = ctx.canvas as HTMLCanvasElement;
    if (AA.i < AA.n - 1 && t > en - .25 && t < en) { try { if (!XPREV.cv) XPREV.cv = document.createElement('canvas'); const pc = XPREV.cv; if (pc.width !== cv.width || pc.height !== cv.height) { pc.width = cv.width; pc.height = cv.height; } const g = pc.getContext('2d')!; g.clearRect(0, 0, pc.width, pc.height); g.drawImage(cv, 0, 0); XPREV.i = AA.i; XPREV.t = t; } catch { XPREV.i = -1; } }
    if (AA.i > 0 && t < st + XF) { const u = (t - st) / XF; if (XPREV.cv && XPREV.i === AA.i - 1 && st - XPREV.t < .4) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - u * u * (3 - 2 * u); ctx.drawImage(XPREV.cv, 0, 0); ctx.restore(); }
      else if (u < .6) { ctx.fillStyle = `rgba(0,0,0,${1 - u / .6})`; ctx.fillRect(0, 0, W, H); } } }
  drawEmotes(ctx, c, AA.act.plan, t, W, H);
  const card = drawCards(ctx, plan, t, W, H);
  if (plan.showSubtitles !== false && !card) { setVoice(plan.voiceEnv); drawWords(ctx, W, H, wordsOf(c, AA.act.plan), t); }
  ctx.restore();
  return true;
}

// ------------------------------------------------------------------ ekspresi 2D di atas kepala (asap marah, tanda tanya, hati, zzz…)
const EMO_CACHE = new WeakMap<object, (EmoteName | undefined)[]>();
function drawEmotes(ctx: CanvasRenderingContext2D, c: Cache, plan: PlanLike, t: number, W: number, H: number) {
  let list = EMO_CACHE.get(plan.scenes); if (!list) { list = plan.scenes.map((s, i) => emoteFor(s.text.toLowerCase(), rng(hashStr(s.text) + i))); EMO_CACHE.set(plan.scenes, list); }
  const i = plan.scenes.findIndex(s => t >= s.start && t < s.end); if (i < 0) return; const em = list[i]; if (!em) return; const s = plan.scenes[i]; const u = t - (s.start + .35); if (u < 0 || t > s.end - .15) return;
  const hero = c.people[0]; if (!hero || !hero.p.root.visible) return; const hd = hero.p.headW.clone(); const top = hd.clone().add(new THREE.Vector3(0, .17, 0));
  const a = hd.project(c.cam), b = top.project(c.cam); if (a.z > 1 || a.z < -1 || Math.abs(a.x) > 1.05 || a.y > 1.05) return;
  const ax = (a.x + 1) / 2 * W, ay = (1 - a.y) / 2 * H, by = (1 - b.y) / 2 * H; const px = Math.max(4, ay - by); if (px > H * .16) return; // terlalu dekat: wajah sudah bercerita
  const fade = Math.min(1, (s.end - .15 - t) / .3); ctx.save(); ctx.globalAlpha = Math.max(0, fade); ctx.translate(ax, ay); ctx.scale(px / 140, px / 140); drawEmote(ctx, em, t, u, -140, 0); ctx.restore();
}

// ------------------------------------------------------------------ kartu judul & penutup
/** judul (plan.title) sebelum kalimat pertama, penutup (plan.outro / judul) setelah kalimat terakhir; true = kartu sedang tampil */
function drawCards(ctx: CanvasRenderingContext2D, plan: PlanLike & { title?: string; outro?: string; duration?: number }, t: number, W: number, H: number): boolean {
  const first = plan.scenes[0]?.start ?? 0, last = plan.scenes[plan.scenes.length - 1]?.end ?? 0, dur = plan.duration ?? last + .8; const v = H > W; const sz = Math.min(W, H) * (v ? .085 : .075);
  const wrap = (txt: string, max: number, font: string) => { ctx.font = font; const out: string[] = []; let line = ''; for (const w of txt.split(/\s+/)) { const tt = line ? line + ' ' + w : w; if (ctx.measureText(tt).width > max && line) { out.push(line); line = w; } else line = tt; } if (line) out.push(line); return out.slice(0, 3); };
  const title = (plan.title ?? '').trim();
  if (title && first >= 1.2 && t < first) { const k = Math.min(1, t / .5) * Math.min(1, (first - t) / .45); if (k <= 0) return true;
    ctx.save(); ctx.globalAlpha = k; const g = ctx.createLinearGradient(0, H * .35, 0, H * .8); g.addColorStop(0, 'rgba(10,12,20,0)'); g.addColorStop(.35, 'rgba(10,12,20,.72)'); g.addColorStop(1, 'rgba(10,12,20,.85)'); ctx.fillStyle = g; ctx.fillRect(0, H * .35, W, H * .65);
    const f = `800 ${sz}px "Poppins", sans-serif`; const ls = wrap(title.toUpperCase(), W * .84, f); const y0 = H * (v ? .58 : .62) - (ls.length - 1) * sz * .6 + (1 - Math.min(1, t / .6)) * sz * .5; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ls.forEach((l, i) => { ctx.lineWidth = sz * .16; ctx.strokeStyle = '#111'; ctx.lineJoin = 'round'; ctx.strokeText(l, W / 2, y0 + i * sz * 1.18); ctx.fillStyle = '#fff'; ctx.fillText(l, W / 2, y0 + i * sz * 1.18); });
    const bw = Math.min(W * .3, sz * 3.2) * Math.min(1, t / .8); ctx.fillStyle = '#f2c030'; ctx.fillRect(W / 2 - bw / 2, y0 + ls.length * sz * 1.18 - sz * .35, bw, sz * .12); ctx.restore(); return true; }
  const outro = ((plan as any).outro ?? '').trim() || title; if (outro && dur - last >= 1.6 && t > last + .25) { const k = Math.min(1, (t - last - .25) / .6);
    ctx.save(); ctx.fillStyle = `rgba(10,12,20,${.78 * k})`; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = k; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const f = `800 ${sz * .9}px "Poppins", sans-serif`; const ls = wrap(outro, W * .82, f); const y0 = H * .46 - (ls.length - 1) * sz * .55; ls.forEach((l, i) => { ctx.fillStyle = '#fff'; ctx.fillText(l, W / 2, y0 + i * sz * 1.08); });
    ctx.font = `600 ${sz * .42}px "Poppins", sans-serif`; ctx.fillStyle = '#f2c030'; ctx.fillText('— terima kasih sudah menonton —', W / 2, y0 + ls.length * sz * 1.08 + sz * .3); ctx.restore(); return true; }
  return false;
}

// ------------------------------------------------------------------ subtitle kata per kata
function wordsOf(c: Cache, plan: PlanLike) {
  if (c.words.length) return c.words;
  plan.scenes.forEach((s, si) => { const ws = s.text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean); const on = wordOnsets(ws, s.start, s.end);
    ws.forEach((x, i) => c.words.push({ w: x, a: on[i], b: i < ws.length - 1 ? on[i + 1] : s.end, s: si })); });
  return c.words;
}
export function drawWords(g: CanvasRenderingContext2D, W: number, H: number, words: { w: string; a: number; b: number; s: number }[], t: number) {
  const cur = words.findIndex(w => t >= w.a && t < w.b + .15); if (cur < 0) return;
  // potongan 2–3 kata yang sedang diucapkan
  const si = words[cur].s; const first = words.findIndex(w => w.s === si); const k = cur - first; const grp = first + Math.floor(k / 3) * 3; const shown = words.slice(grp, Math.min(words.length, grp + 3)).filter(w => w.s === si && w.a <= t + .02);
  const v = H > W; const fs = Math.round((v ? W * .075 : H * .07)); g.font = `900 ${fs}px "Arial Black", "Archivo Black", Arial, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const gap = fs * .3; const widths = shown.map(w => g.measureText(w.w).width); const tot = widths.reduce((s, x) => s + x, 0) + gap * (shown.length - 1);
  let x = (W - tot) / 2; const y = H * (v ? .66 : .87);
  shown.forEach((w, i) => { const active = w === words[cur]; const pop = active ? Math.min(1, (t - w.a) / .12) : 1; const s = .84 + .16 * pop;
    g.save(); g.translate(x + widths[i] / 2, y); g.scale(s, s); g.lineWidth = fs * .2; g.strokeStyle = 'rgba(10,10,14,.95)'; g.strokeText(w.w, -widths[i] / 2, 0);
    g.fillStyle = active ? '#ffd23a' : '#ffffff'; g.fillText(w.w, -widths[i] / 2, 0); g.restore(); x += widths[i] + gap; });
}

// ------------------------------------------------------------------ penyambung widget
const MOVES = ['establish', 'follow', 'lead', 'side', 'orbit', 'push', 'pull', 'crane', 'slide', 'over', 'low', 'detail', 'reveal'];
/** rapikan isian Gemini untuk satu adegan */
const low1 = (v: any, n = 40) => typeof v === 'string' && v.trim() ? v.trim().toLowerCase().slice(0, n) : undefined;
const PLACE_SYN: [RegExp, string][] = [[/^(rumah[- ]sakit|hospital|puskesmas|klinik)$/, 'rs'], [/^(jalan[- ]raya|jalan|street|road|outside|luar|out|trotoar|halte|sidewalk|teras luar)$/, 'jalan'], [/^(kafe|cafe|coffee[- ]?shop|kedai|kedai kopi)$/, 'kedai-kopi'],
  [/^(warung|warung makan|warteg|rumah makan)$/, 'warung-makan'], [/^(home|house|rumah)$/, 'rumah'], [/^(office|kantor)$/, 'kantor'], [/^(market|pasar tradisional|pasar)$/, 'pasar'], [/^(school|sekolah)$/, 'sekolah'], [/^(station|stasiun kereta|stasiun)$/, 'stasiun'], [/^(airport|bandara)$/, 'bandara'], [/^(ruang[- ]direktur|ruang direktur)$/, 'ruang-bos']];
const ROOM_SYN: Record<string, string> = { kitchen: 'dapur', bedroom: 'kamar', 'living-room': 'ruang-tamu', livingroom: 'ruang-tamu', 'ruang-keluarga': 'ruang-tamu', bathroom: 'kamar-mandi', toilet: 'kamar-mandi', wc: 'kamar-mandi', 'ruang-direktur': 'ruang-bos', 'meeting-room': 'ruang-rapat', lobby: 'lobi', 'ruang-makan': 'dapur', office: 'ruang-kerja' };
const ACT_SYN: Record<string, string> = { duduk: 'sit', sitting: 'sit', berdiri: 'stand', standing: 'stand', walk: 'stand', walking: 'stand', berjalan: 'stand', masak: 'cook', memasak: 'cook', cooking: 'cook', makan: 'eat', eating: 'eat', tidur: 'lie', sleep: 'lie', sleeping: 'lie', berbaring: 'lie',
  mengetik: 'type', typing: 'type', work: 'type', bekerja: 'type', bicara: 'talk', berbicara: 'talk', mengobrol: 'talk', talking: 'talk', menunggu: 'wait', waiting: 'wait', melihat: 'look', menatap: 'look', looking: 'look', melayani: 'serve', serving: 'serve', belanja: 'shop', shopping: 'shop', membaca: 'read', reading: 'read', salat: 'pray', berdoa: 'pray', praying: 'pray', mencuci: 'wash', washing: 'wash', memperbaiki: 'fix', fixing: 'fix' };
const ACTS_OK = ['stand', 'sit', 'cook', 'type', 'lie', 'serve', 'wash', 'pray', 'read', 'shop', 'wait', 'look', 'eat', 'fix', 'talk'];
const MOOD_SYN: [RegExp, string][] = [[/^(happy|senang|gembira|bahagia|ceria|joy|excited|semangat)$/, 'happy'], [/^(sad|sedih|kecewa|upset|murung)$/, 'sad'], [/^(worry|worried|cemas|khawatir|anxious|gelisah|nervous|bingung|confused)$/, 'worry'], [/^(angry|marah|kesal|mad)$/, 'angry'],
  [/^(shock|shocked|kaget|terkejut|surprised|surprise)$/, 'shock'], [/^(scared|takut|fear|afraid)$/, 'scared'], [/^(think|thinking|berpikir|merenung|pensive)$/, 'think'], [/^(tired|lelah|capek|sleepy|mengantuk)$/, 'sleepy'], [/^(neutral|calm|tenang|biasa|serius|serious)$/, 'neutral']];
const CAM_SYN: Record<string, string> = { 'close-up': 'detail', closeup: 'detail', close: 'detail', wide: 'establish', 'wide-shot': 'establish', tracking: 'follow', ots: 'over', 'over-the-shoulder': 'over', 'dolly-in': 'push', 'zoom-in': 'push', 'zoom-out': 'pull', 'dolly-out': 'pull', pan: 'slide', 'low-angle': 'low', reveal: 'reveal' };
const TIME_SYN: [RegExp, string][] = [[/(morning|pagi|subuh|dawn)/, 'pagi'], [/(noon|siang|day)/, 'siang'], [/(afternoon|sore)/, 'sore'], [/(evening|dusk|senja|petang|magrib|maghrib|sunset)/, 'senja'], [/(night|malam|midnight)/, 'malam']];
const FX_OK = ['swim', 'swing', 'push', 'ride', 'drive', 'menu', 'call', 'phone', 'piano', 'pack'];
const HOLD_OK = ['catatan', 'buku', 'koran', 'kopi', 'teh-manis', 'gelas', 'tas', 'kantong-plastik', 'payung', 'uang', 'kardus'];
/** rapikan isian "cine" dari Gemini: ejaan/bahasa lain dipetakan, nilai tak dikenal dibuang (bukan dipakai mentah) */
export function cleanCine(c: any): import('./director').CineScene | undefined {
  if (!c || typeof c !== 'object') return undefined; const o: any = {};
  let pl = low1(c.place); if (pl) { pl = pl.replace(/_/g, '-'); const [b0, r0] = pl.split('/'); let b = b0.trim(); let r: string | undefined = r0?.trim().replace(/\s+/g, '-'); const m = PLACE_SYN.find(([re]) => re.test(b)); if (m) { if (m[1] === 'ruang-bos') { b = 'kantor'; r = 'ruang-bos'; } else b = m[1]; } else if (!BUILDINGS[b] && BUILDINGS[b.replace(/\s+/g, '-')]) b = b.replace(/\s+/g, '-'); if (r) r = ROOM_SYN[r] ?? r; if (r && b !== 'jalan' && BUILDINGS[b] && !BUILDINGS[b].rooms.some(q => q.id === r)) { const q = BUILDINGS[b].rooms.find(q => q.id.startsWith(r!) || r!.startsWith(q.id)); r = q?.id; } o.place = r && b !== 'jalan' ? b + '/' + r : b; }
  const a = low1(c.act, 20); if (a) { const v = ACT_SYN[a] ?? a; if (ACTS_OK.includes(v) && !(v === 'stand' && /walk|berjalan/.test(a))) o.act = v; }
  const md = low1(c.mood, 16); if (md) { const m = MOOD_SYN.find(([re]) => re.test(md)); if (m) o.mood = m[1]; }
  const cm = low1(c.cam, 20); if (cm) { const v = CAM_SYN[cm] ?? cm; if (MOVES.includes(v)) o.cam = v; }
  const tm = low1(c.time, 16); if (tm) { const m = TIME_SYN.find(([re]) => re.test(tm)); if (m) o.time = m[1]; }
  o.with = typeof c.with === 'string' && c.with.trim() && !/^(none|null|-|tidak ada)$/i.test(c.with.trim()) ? c.with.trim().slice(0, 30) : undefined;
  const fx = low1(c.fx, 12); if (fx && FX_OK.includes(fx)) o.fx = fx; const hd = low1(c.hold, 20); if (hd && HOLD_OK.includes(hd)) o.hold = hd;
  for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return Object.keys(o).length ? o : undefined;
}
/** isian tingkat atas {street, hero} */
export function cleanCinePlan(c: any): { street?: string; hero?: string } | undefined {
  if (!c || typeof c !== 'object') return undefined; const o: any = {}; const st = low1(c.street, 16); if (st && STREETS[st]) o.street = st;
  if (typeof c.hero === 'string' && /^[A-Za-z][A-Za-z .'-]{1,24}$/.test(c.hero.trim())) o.hero = c.hero.trim(); return Object.keys(o).length ? o : undefined;
}
/** SFX otomatis: langkah kaki saat berjalan, pintu/lift saat lewat, suasana jalan di luar, hujan */
export function cineCues(plan: PlanLike & { voiceEnv?: number[] }): { t: number; name: string; g: number }[] {
  const out: { t: number; name: string; g: number }[] = [];
  for (const act of actsFor(plan)) { out.push(...actCues(prepareCine(plan, 540, 960, act.start + .01), act.start, act.end)); if (act.start > 0) out.push({ t: act.start - .2, name: 'whoosh-soft', g: .2 }); }
  return out.sort((a, b) => a.t - b.t);
}
function actCues(c: Cache | null, t0: number, t1: number): { t: number; name: string; g: number }[] {
  if (!c) return []; const { W, D } = c; const hero = D.actors[0]; const out: { t: number; name: string; g: number }[] = [];
  let lastPl = '', lastStep = -9;
  for (let t = t0; t < t1; t += .1) { const w = walkAt(hero.keys, t); if (w.p.y < -50) continue; let pl = W.out; for (const p of Object.values(W.places)) if (p.id !== W.out && w.p.x >= p.min.x - .16 && w.p.x <= p.max.x + .16 && w.p.z >= p.min.z - .16 && w.p.z <= p.max.z + .14) { pl = p.id; break; }
    if (w.walking && t - lastStep > 2.3) { out.push({ t, name: 'steps', g: .3 }); lastStep = t; }
    if (lastPl && pl !== lastPl) { const d = W.doors.find(d => (d.a === pl && d.b === lastPl) || (d.b === pl && d.a === lastPl)); if (d) out.push({ t: t - .35, name: d.kind === 'lift' ? 'ping' : d.kind === 'swing' ? 'creak' : 'whoosh-soft', g: d.kind === 'swing' ? .22 : .25 }); }
    lastPl = pl; }
  for (const b of D.beats) if (b.place === W.out) out.push({ t: b.a + .1, name: 'hum', g: .18 });
  let pr = 0; for (const [t, v] of D.rain) { if (v > .5 && pr <= .5) out.push({ t, name: 'rain', g: .3 }); pr = v; }
  for (const t of D.cuts) if (t > .5) out.push({ t: t - .05, name: 'whoosh-soft', g: .12 });
  for (const b of D.beats) if (b.fx === 'ride' || b.fx === 'drive') out.push({ t: b.a + .1, name: 'motor', g: .2 }); else if (b.fx === 'swim') out.push({ t: b.a + .2, name: 'water', g: .2 });
  return out.filter(o => o.t >= t0 - .5 && o.t < t1);
}
