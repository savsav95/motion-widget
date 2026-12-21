/**
 * 3D Sinematik — penggambar per bingkai. Dunia + sutradara di-cache per rencana; tiap bingkai hanya memindah tokoh, pintu,
 * kendaraan, cahaya & kamera lalu merender ke kanvas 2D. Subtitle kata per kata (kata aktif kuning) digambar di atasnya.
 */
import { THREE, setTime, setRain, followLights, hashStr } from './kit';
import { buildWorld, animateWorld, World } from './world';
import { worldFor, direct, walkAt, segAt, camAt, keyAt, Direction, PlanLike, Actor } from './director';
import { Person, PLook } from '../three3d/person';
import { toPPose } from '../flat3d';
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
let C: Cache | null = null; let RR: THREE.WebGLRenderer | null = null;
function renderer(w: number, h: number) {
  if (!RR) { try { RR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); } catch { return null; }
    RR.setPixelRatio(1); RR.outputColorSpace = THREE.SRGBColorSpace; RR.toneMapping = THREE.ACESFilmicToneMapping; RR.toneMappingExposure = 1.05; RR.shadowMap.enabled = true; RR.shadowMap.type = THREE.PCFSoftShadowMap; }
  const s = RR.getSize(new THREE.Vector2()); if (s.x !== w || s.y !== h) RR.setSize(w, h, false); return RR;
}
function dispose(c: Cache) { c.W.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry?.dispose?.(); } }); }

/** siapkan (atau ambil dari cache) dunia + sutradara untuk rencana ini */
export function prepareCine(plan: PlanLike & { voiceEnv?: number[] }, w: number, h: number): Cache | null {
  const key = JSON.stringify([plan.scenes.map(s => [s.start, s.end, s.text, s.cine]), plan.cine, plan.duration]);
  const R = renderer(w, h); if (!R) return null;
  if (C && C.key === key) { C.w = w; C.h = h; return C; }
  if (C) dispose(C);
  const { spec, places } = worldFor(plan); const W = buildWorld(spec); const D = direct(plan, W, spec, places);
  const people = D.actors.map((a, i) => { const p = cinePerson(a.look); W.scene.add(p.root); return { a, p, seed: i * 1.7 + (hashStr(a.id) % 7) }; });
  const cam = new THREE.PerspectiveCamera(52, w / h, .04, 220);
  C = { key, W, D, people, R, cam, w, h, words: [] }; (globalThis as any).__cineC = C;
  (globalThis as any).__cineInfo = { street: spec.street, lots: W.lots.map(l => l.id + (l.interior ? '*' : '')), beats: D.beats.map(b => [b.a, b.place, b.spot.id, b.act, b.pose, b.expr, b.cam, b.walk && b.walk.map(x => +x.toFixed(1)), b.other?.name]), cam: D.cam.slice(0, 8).map(k => [+k.t.toFixed(2), k.pos.toArray().map(v => +v.toFixed(2)), k.at.toArray().map(v => +v.toFixed(2)), k.cut ? 1 : 0]), actors: D.actors.map(a => [a.name, a.keys.slice(0, 4).map(k => [+k.t.toFixed(2), k.p.toArray().map(v => +v.toFixed(2))])]), hero0: D.actors[0].keys.slice(0, 3).map(k => [k.t, k.p.toArray().map(v => +v.toFixed(2)), k.face]), places: Object.values(W.places).filter((p: any) => p.id.startsWith('rumah4')).map((p: any) => [p.id, p.min.toArray(), p.max.toArray()]) };
  return C;
}
const angLerp = (a: number, b: number, k: number) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; };

/** gambar satu bingkai; mengembalikan false bila WebGL tidak tersedia */
export function renderCine(ctx: CanvasRenderingContext2D, plan: PlanLike & { voiceEnv?: number[]; showSubtitles?: boolean }, t: number, W: number, H: number): boolean {
  const sc = Math.min(1, 1280 / Math.max(W, H)); const w = Math.round(W * sc), h = Math.round(H * sc);
  const c = prepareCine(plan, w, h); if (!c) return false;
  const { W: Wd, D, cam } = c; if (Math.abs(cam.aspect - w / h) > 1e-3) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
  // tokoh
  const pos: THREE.Vector3[] = [];
  for (const { a, p, seed } of c.people) {
    const wk = walkAt(a.keys, t); const vis = wk.p.y > -50; p.root.visible = vis; if (!vis) continue;
    const sg = segAt(a.segs, t); const cur = sg.cur; const walking = wk.walking;
    const talk = a.talk.some(([x, y]) => t >= x && t <= y);
    const st: CharState = { pose: walking ? 'walk' : cur.pose, prevPose: walking ? 'walk' : sg.prev.pose, poseK: walking ? 1 : sg.k, expr: walking ? (cur.expr === 'sad' ? 'sad' : 'neutral') : talk && cur.expr === 'neutral' ? 'talk' : cur.expr, look: [0, 0],
      blink: ((t + seed * 1.3) % 3.9) < .11, mouth: talk ? Math.abs(Math.sin(t * 8.5 + seed)) * .8 * (.6 + .4 * Math.abs(Math.sin(t * 2.3))) : 0, walkPhase: wk.phase, walking, running: false, t };
    const seat = !walking && cur.seat ? 1 : 0; const lie = !walking && cur.lie && sg.k > .6;
    const P = toPPose(st, 1, seat, p.drop);
    if (lie) { p.root.rotation.set(-Math.PI / 2, 0, 0); p.root.position.set(wk.p.x, .34, wk.p.z); P.eyes = 'shut'; }
    else { const face = walking ? wk.face : angLerp(wk.face, cur.face ?? wk.face, sg.k); p.root.rotation.set(0, face, 0); p.root.position.copy(wk.p); }
    p.pose(P, t, seed); pos.push(wk.p);
  }
  animateWorld(Wd, t, pos);
  const tod = keyAt(D.tod, t), rain = keyAt(D.rain, t); setTime(Wd, tod, c.R);
  camAt(D.cam, t, cam, 1);
  const hero = c.people[0]; const hp = hero ? walkAt(hero.a.keys, t).p : new THREE.Vector3();
  followLights(Wd, hp, cam.position); setRain(Wd, rain, t, cam);
  c.R.render(Wd.scene, cam);
  ctx.save(); ctx.drawImage(c.R.domElement, 0, 0, W, H);
  // vinyet halus
  const vg = ctx.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .35, W / 2, H * .5, Math.max(W, H) * .72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.3)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  // lompat potong → kedip gelap singkat
  for (const ct of D.cuts) { const d = Math.abs(t - ct); if (d < .14 && D.actors[0].keys.some(k => k.cut && Math.abs(k.t - ct) < .2)) { ctx.fillStyle = `rgba(0,0,0,${(1 - d / .14) * .8})`; ctx.fillRect(0, 0, W, H); } }
  if (plan.showSubtitles !== false) { setVoice(plan.voiceEnv); drawWords(ctx, W, H, wordsOf(c, plan), t); }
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
  const c = prepareCine(plan, 540, 960); if (!c) return []; const { W, D } = c; const hero = D.actors[0]; const out: { t: number; name: string; g: number }[] = [];
  let lastPl = '', lastStep = -9; const dur = D.dur;
  for (let t = 0; t < dur; t += .1) { const w = walkAt(hero.keys, t); if (w.p.y < -50) continue; let pl = W.out; for (const p of Object.values(W.places)) if (p.id !== W.out && w.p.x >= p.min.x - .16 && w.p.x <= p.max.x + .16 && w.p.z >= p.min.z - .16 && w.p.z <= p.max.z + .14) { pl = p.id; break; }
    if (w.walking && t - lastStep > 2.3) { out.push({ t, name: 'steps', g: .3 }); lastStep = t; }
    if (lastPl && pl !== lastPl) { const d = W.doors.find(d => (d.a === pl && d.b === lastPl) || (d.b === pl && d.a === lastPl)); if (d) out.push({ t: t - .35, name: d.kind === 'lift' ? 'ping' : d.kind === 'swing' ? 'creak' : 'whoosh-soft', g: d.kind === 'swing' ? .22 : .25 }); }
    lastPl = pl; }
  for (const b of D.beats) if (b.place === W.out) out.push({ t: b.a + .1, name: 'hum', g: .18 });
  let pr = 0; for (const [t, v] of D.rain) { if (v > .5 && pr <= .5) out.push({ t, name: 'rain', g: .3 }); pr = v; }
  for (const t of D.cuts) if (t > .5) out.push({ t: t - .05, name: 'whoosh-soft', g: .12 });
  return out.sort((a, b) => a.t - b.t);
}
