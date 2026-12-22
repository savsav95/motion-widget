/**
 * 3D Sinematik — penggambar per bingkai. Dunia + sutradara di-cache per rencana; tiap bingkai hanya memindah tokoh, pintu,
 * kendaraan, cahaya & kamera lalu merender ke kanvas 2D. Subtitle kata per kata (kata aktif kuning) digambar di atasnya.
 */
import { THREE, setTime, setRain, followLights, hashStr } from './kit';
import { buildWorld, animateWorld, World } from './world';
import { worldFor, direct, walkAt, segAt, camAt, keyAt, Direction, PlanLike, Actor, actsOf, CineAct } from './director';
import { Person, PLook } from '../three3d/person';
import { toPPose } from '../flat3d';
import { makeChore3D, Chore3D } from '../three3d/chores3d';
import { makeProp3D } from '../three3d/props3d';
import { FURN } from './furniture';
import type { CharState } from '../character';
import { wordOnsets, setVoice } from '../wordsync';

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
function dispose(c: Cache) { c.W.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry?.dispose?.(); } }); }

/** siapkan (atau ambil dari cache) dunia + sutradara untuk rencana ini */
function actsFor(plan: PlanLike): CineAct[] { const key = JSON.stringify([plan.scenes.map(s => [s.start, s.end, s.text, s.cine]), plan.cine, plan.duration]); if (!ACTS || ACTS.key !== key) ACTS = { key, acts: actsOf(plan) }; return ACTS.acts; }
/** babak yang berlaku pada waktu t */
export function actAt(plan: PlanLike, t: number): { act: CineAct; i: number; n: number } { const acts = actsFor(plan); let i = 0; while (i < acts.length - 1 && t >= acts[i + 1].start) i++; return { act: acts[i], i, n: acts.length }; }
export function prepareCine(plan0: PlanLike & { voiceEnv?: number[] }, w: number, h: number, t = 0): Cache | null {
  const plan = actAt(plan0, t).act?.plan ?? plan0;
  const key = JSON.stringify([plan.scenes.map(s => [s.start, s.end, s.text, s.cine]), plan.cine, plan.duration]);
  const sc = Math.min(1, 900 / Math.min(w, h)); const R = renderer(Math.round(w * sc), Math.round(h * sc)); if (!R) return null; // resolusi 3D dibatasi (sisi pendek ≤900 px), diperbesar saat ditempel → ekspor lebih cepat
  const hit = CACHE.find(c => c.key === key); if (hit) { hit.w = w; hit.h = h; C = hit; return hit; }
  while (CACHE.length >= 2) dispose(CACHE.shift()!);
  const { spec, places } = worldFor(plan); const W = buildWorld(spec); const D = direct(plan, W, spec, places);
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
function heldOf(W: World, p: Person, id: string): THREE.Object3D { const f = fxOf(p); let o = f.held.get(id); if (!o) { o = id === 'menu' ? menuModel() : makeProp3D(id); W.scene.add(o); f.held.set(id, o); } return o; }
/** kendaraan tokoh utama (model jalan sinematik), menempel di root tokoh */
function vehicleOf(W: World, p: Person, kind: 'ride' | 'drive'): THREE.Group { const f = fxOf(p); if (f.veh && f.vehKind === kind) return f.veh; if (f.veh) f.veh.removeFromParent();
  const g = new THREE.Group(); const inner = new THREE.Group(); inner.rotation.y = -Math.PI / 2; g.add(inner); FURN[kind === 'drive' ? 'car' : 'motorbike'](inner, W, { col: kind === 'drive' ? '#2a6ac8' : '#c83a3a' });
  if (kind === 'drive') { const m = inner.children[0]; const parts = m.children as THREE.Mesh[]; if (parts[1]) parts[1].visible = false; if (parts[2]) { const gm = (parts[2].material as THREE.MeshStandardMaterial).clone(); gm.transparent = true; gm.opacity = .28; gm.depthWrite = false; parts[2].material = gm; }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(.85, .04, 1.0), (parts[0].material as THREE.Material)); roof.position.set(0, .86, -.1); m.add(roof); g.scale.setScalar(1.45); g.position.set(0, -.3, .12); }
  else { g.scale.setScalar(1.2); g.position.set(0, -.32, .1); }
  g.traverse(o => { o.castShadow = true; }); p.root.add(g); f.veh = g; f.vehKind = kind; return g; }
function choreOf(p: Person, name: string): Chore3D | null { const f = fxOf(p); let c = f.chores.get(name); if (c === undefined) { c = makeChore3D(name) ?? undefined as any; if (c) { p.root.add(c.g); if (name === 'ride' || name === 'drive') c.g.rotation.y = Math.PI; } f.chores.set(name, c as Chore3D); } return c ?? null; }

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
    const P = toPPose(st, 1, seat, p.drop);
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
    p.pose(P, t, seed); pos.push(wk.p);
    if (fx === 'call' || fx === 'phone') { const c = FX.chores.get(fx); if (c?.upd) { p.root.updateMatrixWorld(true); _INV.copy(p.root.matrixWorld).invert(); c.upd(t, p.handW, v => v.clone().applyMatrix4(_INV)); } }
    const hid = fx === 'menu' ? 'menu' : fx === 'call' || fx === 'phone' ? 'hp' : null;
    if (hid) { const o = heldOf(Wd, p, hid); o.visible = true; const hi = 1; const ho = p.handObj(hi); ho.updateMatrixWorld(true); o.position.copy(p.handW[hi]); ho.getWorldQuaternion(_Q); o.quaternion.copy(_Q); o.position.add(_V.set(0, .02, 0).applyQuaternion(_Q)); if (hid === 'menu') { o.position.copy(p.handW[0]).lerp(p.handW[1], .5).add(_V.set(0, .05, 0)); o.rotation.set(-.5, wk.face, 0, 'YXZ'); } }
    // perahu yang didorong ikut bergerak
    for (let k = 0; k < a.segs.length; k++) { const q = a.segs[k]; if (!q.obj || !q.at || t < q.t) continue; const o = Wd.scene.getObjectByName(q.obj); if (!o) continue; if (!o.userData.p0) o.userData.p0 = o.position.clone(); const te = Math.min(t, a.segs[k + 1]?.t ?? 1e9); const off = walkAt(a.keys, te).p.sub(q.at).setY(0); o.position.copy(o.userData.p0).add(off); }
  }
  animateWorld(Wd, t, pos);
  const tod = keyAt(D.tod, t), rain = keyAt(D.rain, t); setTime(Wd, tod, c.R);
  const hero = c.people[0]; const hp = hero ? walkAt(hero.a.keys, t).p : new THREE.Vector3();
  followLights(Wd, hp, cam.position); setRain(Wd, rain, t, cam);
  c.R.render(Wd.scene, cam);
  ctx.save(); ctx.drawImage(c.R.domElement, 0, 0, W, H);
  // vinyet halus
  const vg = ctx.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .35, W / 2, H * .5, Math.max(W, H) * .72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.3)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  // lompat potong → kedip gelap singkat
  for (const ct of D.cuts) { const d = Math.abs(t - ct); if (d < .14 && D.actors[0].keys.some(k => k.cut && Math.abs(k.t - ct) < .2)) { ctx.fillStyle = `rgba(0,0,0,${(1 - d / .14) * .8})`; ctx.fillRect(0, 0, W, H); } }
  // pindah babak (tempat lain): gelap sebentar
  if (AA.n > 1) { const st = AA.act.start, en = AA.act.end; let k = 0; if (AA.i > 0 && t < st + .5) k = 1 - (t - st) / .5; if (AA.i < AA.n - 1 && t > en - .3) k = Math.max(k, (t - (en - .3)) / .3); if (k > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, k)})`; ctx.fillRect(0, 0, W, H); } }
  if (plan.showSubtitles !== false) { setVoice(plan.voiceEnv); drawWords(ctx, W, H, wordsOf(c, AA.act.plan), t); }
  ctx.restore();
  return true;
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
  let x = (W - tot) / 2; const y = H * (v ? .66 : .8);
  shown.forEach((w, i) => { const active = w === words[cur]; const pop = active ? Math.min(1, (t - w.a) / .12) : 1; const s = .84 + .16 * pop;
    g.save(); g.translate(x + widths[i] / 2, y); g.scale(s, s); g.lineWidth = fs * .2; g.strokeStyle = 'rgba(10,10,14,.95)'; g.strokeText(w.w, -widths[i] / 2, 0);
    g.fillStyle = active ? '#ffd23a' : '#ffffff'; g.fillText(w.w, -widths[i] / 2, 0); g.restore(); x += widths[i] + gap; });
}

// ------------------------------------------------------------------ penyambung widget
const MOVES = ['establish', 'follow', 'lead', 'side', 'orbit', 'push', 'pull', 'crane', 'slide', 'over', 'low', 'detail', 'reveal'];
/** rapikan isian Gemini untuk satu adegan */
export function cleanCine(c: any): import('./director').CineScene | undefined {
  if (!c || typeof c !== 'object') return undefined; const o: any = {}; const str = (v: any, n = 40) => typeof v === 'string' && v.trim() ? v.trim().toLowerCase().slice(0, n) : undefined;
  o.place = str(c.place); o.act = str(c.act, 20); o.mood = str(c.mood, 16); o.with = typeof c.with === 'string' && c.with.trim() ? c.with.trim().slice(0, 30) : undefined; o.time = str(c.time, 12);
  if (MOVES.includes(c.cam)) o.cam = c.cam; for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return Object.keys(o).length ? o : undefined;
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
