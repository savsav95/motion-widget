/**
 * Kartun Flat 3D: adegan gaya flat digambar ulang sebagai ruang 3D (three.js) — tokoh chibi bersendi, pose dari data
 * pose 2D (POSE + animArm), kegiatan sehari-hari dengan perabot 3D, latar Indonesia, rumah/toko berpintu, kerumunan,
 * efek ekspresi (2D di atas kepala hasil proyeksi). Dipanggil dari drawScene (motionlib) bila plan.dim === '3d'.
 */
import { THREE, G, part, blit, has3D, project, viewW, canvasTex, lerp, ease, clamp01, disposeTree } from './three3d/core';
import { Person, PLook, HairKind, PPose } from './three3d/person';
import { buildRoom } from './three3d/rooms';
import { makeProp3D, BIG, hasProp3D } from './three3d/props3d';
import { makeChore3D, Chore3D } from './three3d/chores3d';
import { POSE, animArm, PRESETS, Look, PoseName, ExprName, CharState, CharacterName } from './character';
import { drawEmote, EmoteName } from './emote';
import type { Scene, Actor, Plan, StageSpec } from './motionlib';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export interface F3Help {
  state(a: Actor, t: number, sc: Scene): CharState;
  emote(a: Actor, t: number, sc: Scene): [EmoteName, number] | undefined;
  /** posisi x layar (0..1) slot tokoh / benda */ px(a: Actor): number;
  propDraw(name: string): ((g: any, t: number) => void) | undefined;
}

// ---------------------------------------------------------------- latar
const ROOM: Record<string, string> = { livingroom: 'ruang-tamu', bedroom: 'kamar', kitchen: 'dapur', office: 'kantor', classroom: 'kelas', hospital: 'rs', market: 'pasar', warung: 'warung', sekolah: 'sekolah',
  'city-day': 'jalan', 'city-night': 'jalan', plain: 'polos', bank: 'bank', airport: 'bandara', 'plane-cabin': 'kabin', train: 'kereta', 'control-room': 'ruang-kontrol', kos: 'kos', gang: 'gang', 'gang-night': 'gang',
  'pangkalan-ojek': 'ojek', sawah: 'sawah', cave: 'gua', prehistoric: 'purba', masjid: 'masjid', village: 'desa', forest: 'hutan', 'forest-night': 'hutan', enchanted: 'hutan', mountain: 'gunung', volcano: 'gunung', river: 'sungai', beach: 'pantai', ocean: 'pantai', 'dark-room': 'kamar' };
const NIGHT_BG = new Set(['city-night', 'gang-night', 'forest-night', 'dark-room']);
export function flat3dOk(sc: Scene) { const bg = sc.set ? sc.set.rooms[sc.set.to] : sc.bg; return !!ROOM[bg] && !sc.interact && !sc.actors.some(a => a.kind === 'person' && a.chore && !CHORE_OK.has(a.chore)); }
const CAVE_SET = new Set(['sleep', 'cry']);
const CHORE_OK = new Set(['sweep', 'mop', 'iron', 'cook', 'tv', 'hang', 'washer', 'dishes', 'eat', 'brush', 'shower', 'study', 'pray', 'ride', 'checkout', 'call', 'jog', 'phone', 'laptop', 'drive', 'garden', 'washbike', 'feed', 'sleep', 'cry', 'hunt', 'fish', 'firemake', 'roast', 'paint', 'gather', 'knap', 'gnaw']);
/** varian tampilan 3D per gaya: flat (chibi), stick (tokoh lidi), cave (manusia purba), paper (kertas) */
export type V3 = 'flat' | 'stick' | 'cave' | 'paper';
let VAR: V3 = 'flat';
const WALLS: [string, string, string][] = [['#f7d9cf', '#eec3b6', '#d9a877'], ['#d8e8f4', '#c0d4e6', '#c8a070'], ['#f4ecd0', '#e4d6b0', '#b88a5a'], ['#e0f0e0', '#c8e0c8', '#d0a878'], ['#f0dcf0', '#dcc4e0', '#c89868']];

// ---------------------------------------------------------------- tokoh
const SKIN: Record<string, string> = { light: '#f7cfb0', tan: '#e3a77c', dark: '#a86f4c', pale: '#eee6f0' };
const HAIR: Record<string, HairKind> = { tousled: 'curly', short: 'short', bun: 'bun', long: 'long', ponytail: 'pony', elder: 'gray', bald: 'bald', cap: 'short', hijab: 'hijab', ghost: 'long', quiff: 'quiff', wavy: 'long', bob: 'long', tuft: 'baby' };
function lookOf(a: Actor): { L: PLook; flat: Look; scale: number } {
  const ch = (a.character ?? 'man') as CharacterName; const f: Look = { ...(PRESETS[ch] ?? PRESETS.man), ...(a.look ?? {}) };
  const out = f.outfit ?? 'shirt'; const kid = ch === 'kid' || ch === 'toddler' || ch === 'baby';
  const L: PLook = { skin: SKIN[f.skin ?? 'light'] ?? SKIN.light, hair: HAIR[f.hair ?? 'short'] ?? 'short', hairCol: f.hair === 'elder' ? '#d8d8d8' : (f.hairColor ?? '#3b2e4a'), top: f.top ?? '#7ea8f3', bottom: f.bottom ?? '#4a4f8c',
    shoe: f.shoes, glasses: f.glasses, beard: f.beard, head: (f.head ?? 1) * (kid ? 1.1 : 1), legK: ch === 'toddler' || ch === 'baby' ? .7 : kid ? .8 : .86,
    sleeve: out === 'tshirt' ? 'short' : 'long', coat: out === 'labcoat' ? 'doctor' : undefined, tie: out === 'suit' ? '#d04848' : undefined,
    skirt: out === 'dress' || out === 'robe' || out === 'ghost-dress' || (out === 'traditional' && f.hair === 'hijab'), wide: ch === 'king' ? 1.12 : undefined, hunch: ch === 'elder' ? .03 : undefined };
  if (out === 'labcoat') L.steth = !!f.stethoscope;
  if (VAR === 'stick') { const fem = ['long', 'ponytail', 'bun', 'wavy', 'bob', 'hijab'].includes(f.hair ?? ''); Object.assign(L, { skin: '#fbfcff', top: '#fbfcff', bottom: '#fbfcff', shoe: '#e04848', sleeve: 'none', stick: true, skirt: false, coat: undefined, tie: undefined, beard: false, hair: f.hair === 'hijab' ? 'hijab' : fem ? L.hair : kid ? 'baby' : 'baby', hairCol: fem || f.hair === 'hijab' ? (f.hair === 'hijab' ? (f.hairColor ?? '#5a8ad8') : '#2a2230') : '#2a2230', head: (L.head ?? 1) * 1.18, legK: kid ? .82 : .95 }); }
  if (VAR === 'cave') { const fem = ['long', 'ponytail', 'bun', 'wavy', 'bob', 'hijab'].includes(f.hair ?? '') || ch === 'woman' || ch === 'youngwoman'; Object.assign(L, { skin: L.skin === SKIN.light ? '#e3a77c' : L.skin, hair: fem ? 'long' : 'cave', hairCol: '#4a3426', pelt: true, barefoot: true, sleeve: 'none', top: '#a8743a', bottom: '#a8743a', skirt: true, coat: undefined, tie: undefined, glasses: false, beard: !fem && !kid && ch !== 'youngman' }); }
  return { L, flat: f, scale: (f.scale ?? 1) * (a.size ?? 1) };
}
const K = .00163; // satuan badan 2D → dunia
const SEATED = new Set<PoseName>(['sit', 'type', 'remote', 'eat', 'write', 'ride', 'steer']);
const DESK = new Set<PoseName>(['type', 'write', 'eat']);
const EXP: Record<ExprName, [string, number, number]> = { neutral: ['open', 0, 0], happy: ['happy', 0, 0], talk: ['open', 0, .25], shock: ['wide', .2, .7], scared: ['wide', .6, .35], think: ['half', .25, 0],
  sad: ['down', 0, 0], angry: ['squint', 1, 0], worry: ['open', .6, 0], wink: ['happy', 0, 0], smirk: ['open', 0, 0], sleepy: ['half', 0, 0] };
export function toPPose(st: CharState, flip: number, seat: number, drop: number): PPose {
  const arm = (p: PoseName, side: number) => { const d = POSE[p] ?? POSE.idle; return animArm(p, side < 0 ? d.l : d.r, side, st.t); };
  const k = clamp01(st.poseK); const p1 = st.pose, p0 = st.prevPose;
  const hand = (side: number): [number, number] => { const a = arm(p0, side), b = arm(p1, side); const hx = lerp(a.h[0], b.h[0], k), hy = lerp(a.h[1], b.h[1], k);
    let h = (262 - hy) * K + (seat ? -.17 + (DESK.has(p1) ? .1 : 0) : -drop); return [hx * K, -h]; };
  const l = hand(-1), r = hand(1); if (p1 === 'phone' || p1 === 'call' as PoseName) { r[0] += .06 * k; r[1] += .02 * k; } const hands: [[number, number], [number, number]] = flip < 0 ? [[-r[0], r[1]], [-l[0], l[1]]] : [l, r];
  const d = POSE[p1] ?? POSE.idle; const e = EXP[st.expr] ?? EXP.neutral;
  const P: PPose = { hands, feet: [[-.07, 0], [.07, 0]], lean: (d.lean ?? 0) * .012, bob: 0, headTilt: (st.look[1] ?? 0) * .08 + (p1 === 'sad' ? .1 : 0), seat, mouth: Math.max(st.mouth * .55, e[2]), eyes: st.blink && e[0] !== 'happy' ? 'shut' : e[0], brow: e[1], handAbs: true,
    sway: (d.tilt ?? 0) * .005 * (flip < 0 ? -1 : 1) };
  if (st.walking) { P.walk = st.walkPhase; P.stride = st.running ? .11 : .075; }
  if (p1 === 'point' && k > .5) P.held = 'tunjuk';
  if (p1 === 'clap' || p1 === 'cheer') P.eyes = 'happy';
  return P;
}

// ---------------------------------------------------------------- benda flat → 3D
const FLAT2ID: Record<string, string> = { phone: 'hp', laptop: 'laptop', cup: 'kopi', coffee: 'kopi', tv: 'tv', bed: 'kasur', sofa: 'sofa', chair: 'kursi', table: 'meja', plant: 'tanaman', tree: 'pohon', apple: 'apel', pill: 'pil', 'medicine-bottle': 'botol-obat',
  water: 'air-putih', dumbbell: 'dumbel', broccoli: 'brokoli', burger: 'burger', donut: 'donat', cake: 'kue', pizza: 'pizza', 'ice-cream': 'es-krim', candy: 'permen', chocolate: 'cokelat', egg: 'telur', fish: 'ikan', bread: 'roti', rice: 'nasi',
  noodle: 'mie', milk: 'susu', juice: 'jus', soda: 'soda', toothbrush: 'sikat-gigi', soap: 'sabun', towel: 'handuk', ball: 'bola', bike: 'sepeda-statis', clock: 'jam-alarm', 'alarm-clock': 'jam-alarm', fan: 'kipas', trash: 'sampah', bag: 'kantong-plastik',
  thermometer: 'termometer', syringe: 'suntik', mask: 'masker', toilet: 'toilet', sink: 'wastafel', cat: 'kucing', mouse: 'tikus', ambulance: 'ambulans', cigarette: 'rokok', 'gas-tank': 'tabung-oksigen', broom: 'sapu', microscope: 'mikroskop', glasses: 'kacamata', pan: 'wajan', remote: 'remote', plate: 'piring' };
const BIG_FLAT = new Set(['house', 'tree', 'big-tree', 'car', 'motor', 'gerobak', 'fridge', 'wardrobe', 'bookshelf', 'door', 'crib', 'washing-machine', 'mountain', 'ship', 'plane', 'statue', 'monas', 'rocket', 'tower']);
function propModel(name: string, help: F3Help): THREE.Group {
  const id = FLAT2ID[name] ?? name; if (hasProp3D(id)) return makeProp3D(id);
  const fn = help.propDraw(name); const g = makeProp3D('__flat_' + name, fn ? (q => { q.save(); q.translate(128, 140); q.scale(.5, .5); try { fn(q, 0); } catch { /* */ } q.restore(); }) : undefined);
  g.userData.card = true; return g;
}

// ---------------------------------------------------------------- rumah / toko berpintu
interface StageB { g: THREE.Group; door: THREE.Group; x: number; z: number; front: number }
function makeStage(st: StageSpec, x: number): StageB {
  const g = new THREE.Group(); g.position.set(x, 0, -.55); const store = st.kind === 'store', cave = st.kind === 'cave', hut = st.kind === 'hut'; const [c1, c2] = cave ? ['#7a6a5e', '#6a5a50'] : hut ? ['#b8844a', '#c8a050'] : st.colors ?? (store ? ['#f4e3c3', '#e04848'] : ['#f7e6cf', '#c94a3a']);
  const w = store ? 1.3 : 1.2, h = store ? 1.05 : .95, d = .6, front = d / 2;
  const P = (geo: THREE.BufferGeometry, c: string, s: [number, number, number], p: [number, number, number], par: THREE.Object3D, r?: [number, number, number]) => { const m = part(geo, c, .0045); m.scale.set(...s); m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  // dinding depan dengan lubang pintu (3 balok), samping & belakang
  const dw = .32, dh = .62, dx = store ? -.25 : .25;
  P(G.rbox(.05), c1, [w / 2 + dx - dw / 2, h, .06], [(-w / 2 + dx - dw / 2) / 2, h / 2, front], g); P(G.rbox(.05), c1, [w / 2 - dx - dw / 2, h, .06], [(w / 2 + dx + dw / 2) / 2, h / 2, front], g); P(G.rbox(.05), c1, [dw, h - dh, .06], [dx, dh + (h - dh) / 2, front], g);
  P(G.rbox(.05), c1, [w, h, .06], [0, h / 2, -front], g); for (const sx of [-1, 1]) P(G.rbox(.05), c1, [.06, h, d], [sx * w / 2, h / 2, 0], g);
  const dark = new THREE.Mesh(G.plane(), new THREE.MeshBasicMaterial({ color: '#2a2238' })); dark.scale.set(dw, dh, 1); dark.position.set(dx, dh / 2, front - .12); g.add(dark);
  const glow = new THREE.Mesh(G.circle(), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: .55 })); glow.scale.setScalar(.08); glow.position.set(dx, dh * .8, front - .115); g.add(glow);
  if (store) { P(G.rbox(.05), c2, [w + .1, .08, .7], [0, h + .04, .05], g); const t = canvasTex('store-' + (st.text ?? 'TOKO'), 512, 96, q => { q.fillStyle = c2; q.fillRect(0, 0, 512, 96); q.fillStyle = st.ink ?? '#ffffff'; q.font = '900 60px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText((st.text ?? 'TOKO').toUpperCase().slice(0, 16), 256, 50); });
    const sg = new THREE.Mesh(G.plane(), new THREE.MeshBasicMaterial({ map: t })); sg.scale.set(w * .9, w * .9 * 96 / 512, 1); sg.position.set(0, h - .12, front + .035); g.add(sg);
    P(G.rbox(.05), '#bfe6ff', [.42, .4, .02], [.3, .45, front + .03], g); for (let k = 0; k < 4; k++) P(G.sphere(8), ['#ff6b3d', '#ffcc3d', '#3cc47a', '#5cc8ff'][k], [.035, .035, .035], [.18 + k * .08, .32, front + .05], g); }
  else if (cave) { P(G.hemi(), c2, [w * .72, h * .75, d * .9], [0, h * .6, 0], g); for (let k = 0; k < 7; k++) P(G.sphere(8), k % 2 ? '#8a7a6e' : '#6a5a50', [.16, .12, .14], [-w / 2 + k * w / 6, h - .05 + (k % 3) * .06, front - .05], g); }
  else if (hut) { P(G.cone(10), c2, [w * .78, .55, d * .95], [0, h + .26, 0], g); for (let k = 0; k < 9; k++) P(G.cyl(5), '#a88a40', [.01, .1, .01], [-w * .7 + k * w * .175, h - .02, front + .08], g, [.3, 0, 0]); }
  else { P(G.cone(4), c2, [w * .8, .45, d * .85], [0, h + .22, 0], g, [0, Math.PI / 4, 0]); P(G.rbox(.05), '#bfe6ff', [.3, .26, .02], [-.28, .55, front + .03], g); P(G.rbox(.05), '#ffffff', [.34, .03, .05], [-.28, .41, front + .04], g); }
  if (!cave) P(G.rbox(.05), '#ffffff', [dw + .06, .04, .07], [dx, dh + .02, front + .005], g); if (!cave) P(G.rbox(.05), '#b8b0a4', [dw + .2, .03, .2], [dx, .015, front + .1], g);
  const door = new THREE.Group(); door.position.set(dx - dw / 2, 0, front + .01); g.add(door); P(G.rbox(.08), store ? '#6aa8d8' : hut ? '#7a5030' : '#a8743a', [dw - .01, dh - .01, .025], [dw / 2, dh / 2, 0], door); if (cave) door.visible = false;
  P(G.sphere(8), '#e8c060', [.018, .018, .018], [dw - .05, dh * .48, .025], door);
  return { g, door, x: x + dx, z: -.55 + front, front };
}
function doorOpen(st: StageSpec, u: number) { if (st.mode === 'exit') return u < 0 ? 0 : u < .45 ? ease(u / .45) : u < 1.6 ? 1 : 1 - ease((u - 1.6) / .5); return u < 1.1 ? 0 : u < 1.7 ? ease((u - 1.1) / .6) : u < 2.8 ? 1 : 1 - ease((u - 2.8) / .5); }

// ---------------------------------------------------------------- bangun & simpan adegan
interface PersonB { a: Actor; p: Person; flat: Look; scale: number; chore?: Chore3D; choreName?: string; held?: THREE.Group; heldId?: string; child?: Person; childKind?: string; blob: THREE.Mesh; baby: boolean }
interface Built { scene: THREE.Scene; cam: THREE.PerspectiveCamera; people: PersonB[]; props: { a: Actor; o: THREE.Group; table?: THREE.Group; kind: string }[]; stage?: StageB; stage2?: StageB; crowd: Person[]; dist: number; vw: number; ty: number; road?: THREE.Mesh; outdoor: boolean }
const CACHE = new Map<Scene, Built>();
let BLOB: THREE.MeshBasicMaterial | null = null;
function blob(w: number, d: number) { if (!BLOB) BLOB = new THREE.MeshBasicMaterial({ map: canvasTex('blob', 128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(40,20,30,.5)'); gr.addColorStop(.55, 'rgba(40,20,30,.28)'); gr.addColorStop(1, 'rgba(40,20,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false });
  const m = new THREE.Mesh(G.plane(), BLOB); m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); m.position.y = .004; m.renderOrder = 1; return m; }
const HELD_FIX: Record<string, string> = { book: 'buku', money: 'uang' };
const CROWD_LOOKS: CharacterName[] = ['man', 'woman', 'youngman', 'youngwoman', 'elder', 'kid', 'businessman', 'villager'];

function build(plan: Plan, sc: Scene, W: number, H: number, help: F3Help): Built {
  const vert = H > W; const scene = new THREE.Scene(); const bg0 = sc.set ? sc.set.rooms[sc.set.to] : sc.bg; const night = sc.tod === 'night' || NIGHT_BG.has(bg0); const dusk = sc.tod === 'dusk';
  const cols = WALLS[(sc.bgVar ?? 0) % WALLS.length]; const room = buildRoom(ROOM[bg0] ?? 'polos', { wall: cols[0], wall2: cols[1], floor: cols[2], accent: '#7ea8f3' }, { night }); scene.add(room.g);
  if (sc.bgFlip) room.g.scale.x = -1;
  const skyCol = night ? '#1c2448' : dusk ? '#f4b08a' : '#bfe6ff';
  scene.background = new THREE.Color(room.outdoor ? skyCol : room.bg); scene.fog = room.outdoor ? new THREE.Fog(new THREE.Color(night ? '#2a3058' : dusk ? '#f6c8a0' : '#d6efff'), 5, 12) : new THREE.Fog(new THREE.Color(night ? '#2a2a48' : room.bg), 3.2, 8.5);
  const amb = night ? .55 : 1.05; scene.add(new THREE.HemisphereLight(night ? 0x8090d0 : 0xfff4ea, night ? 0x403850 : 0xc9a89a, amb));
  const sun = new THREE.DirectionalLight(night ? 0xb8c8ff : dusk ? 0xffc08a : 0xfff0dc, night ? .55 : 1.35); sun.position.set(-1.4, 3, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const sc2 = sun.shadow.camera as THREE.OrthographicCamera; sc2.left = -2.4; sc2.right = 2.4; sc2.top = 2.2; sc2.bottom = -.8; sc2.near = .5; sc2.far = 9; sun.shadow.radius = 3; sun.shadow.bias = -.0012; sun.shadow.normalBias = .01; scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffe8f0, .38); fill.position.set(2.2, 1.2, 1.5); scene.add(fill); const rim = new THREE.DirectionalLight(0xffffff, .55); rim.position.set(.6, 2, -2.5); scene.add(rim);
  if (night) { const lamp = new THREE.PointLight(0xffc890, 1.6, 4.5, 1.6); lamp.position.set(0, 1.6, .6); scene.add(lamp); }
  const cam = new THREE.PerspectiveCamera(vert ? 34 : 26, W / H, .05, 40); const viewHt = vert ? 1.62 : 1.42; const dist = viewHt / (2 * Math.tan(cam.fov * Math.PI / 360)); const vw = viewW(cam, dist);
  const people: PersonB[] = []; const props: Built['props'] = [];
  sc.actors.forEach((a, i) => {
    if (a.kind === 'person') { const { L, flat, scale } = lookOf(a); const p = new Person(L); const baby = !!flat.baby; p.root.scale.setScalar(scale * (baby ? .85 : 1)); scene.add(p.root);
      const pb: PersonB = { a, p, flat, scale, blob: blob(.36 * scale, .26 * scale), baby }; scene.add(pb.blob);
      if (a.chore) { const c = makeChore3D(a.chore, VAR === 'cave'); if (c) { pb.chore = c; pb.choreName = a.chore; c.g.visible = false; (c.seat === 3 ? scene : p.root).add(c.g); if (c.held) pb.heldId = c.held; } }
      if (!pb.heldId && a.holds && !a.chore) pb.heldId = FLAT2ID[a.holds] ?? HELD_FIX[a.holds] ?? a.holds;
      if (pb.heldId) { const h = makeProp3D(pb.heldId, help.propDraw(pb.heldId) ? (q => { q.save(); q.translate(128, 140); q.scale(.5, .5); help.propDraw(pb.heldId!)!(q, 0); q.restore(); }) : undefined); const o = new THREE.Group(); const sz = new THREE.Box3().setFromObject(h).getSize(new THREE.Vector3()); const mx = Math.max(sz.x, sz.y, sz.z) || .05; h.scale.setScalar(Math.min(2.2, Math.max(1, .09 / mx))); o.add(h); scene.add(o); pb.held = o; }
      if (a.carry && !baby) { const ck = a.carry; const cl = lookOf({ kind: 'person', character: ck, slot: 'center' } as Actor); const c = new Person({ ...cl.L, top: ck === 'baby' ? '#bfe3f5' : cl.L.top }); c.root.scale.setScalar(ck === 'baby' ? .42 : .5); scene.add(c.root); pb.child = c; pb.childKind = ck; }
      people.push(pb); void i; }
    else if (a.kind === 'prop' && a.name && a.name !== 'thought' && a.name !== 'speech') { const o = propModel(a.name, help); const holder = new THREE.Group(); const sz = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); const mx = Math.max(sz.x, sz.y, sz.z) || .1;
      const big = BIG.has(FLAT2ID[a.name] ?? a.name) || BIG_FLAT.has(a.name) || a.slot.startsWith('ground'); const sky = a.slot.startsWith('top') || a.slot.startsWith('sky');
      const kind = sky ? 'sky' : big ? 'floor' : 'table'; const want = kind === 'floor' ? (o.userData.card ? (BIG_FLAT.has(a.name) ? .9 : .45) : Math.min(1.2, Math.max(.3, mx))) : kind === 'sky' ? .3 : .16;
      o.scale.setScalar(want / mx * (a.size ?? 1)); holder.add(o); if (kind === 'floor') holder.add(blob(Math.min(1.2, sz.x * want / mx * 1.3), Math.min(.8, Math.max(sz.z, sz.x * .5) * want / mx * 1.3)));
      let table: THREE.Group | undefined; if (kind === 'table') { table = new THREE.Group(); const top = part(G.cyl(28), '#e8c08a', .004); top.scale.set(.17, .022, .17); top.position.y = .36; top.receiveShadow = top.castShadow = true; table.add(top); const leg = part(G.cyl(10), '#a8743a', .003); leg.scale.set(.02, .36, .02); leg.position.y = .18; table.add(leg); const ft = part(G.cyl(16), '#a8743a', .003); ft.scale.set(.09, .014, .09); ft.position.y = .007; table.add(ft); table.add(blob(.45, .4)); scene.add(table); }
      scene.add(holder); props.push({ a, o: holder, table, kind }); }
  });
  const stage = sc.stage ? makeStage(sc.stage, (sc.stage.side === 'left' ? -1 : 1) * vw * .28) : undefined; if (stage) scene.add(stage.g);
  const stage2 = sc.stage2 ? makeStage(sc.stage2, (sc.stage2.side === 'left' ? -1 : 1) * vw * .3) : undefined; if (stage2) scene.add(stage2.g);
  const crowd: Person[] = []; if (sc.crowd) for (let k = 0; k < Math.min(6, sc.crowd.n ?? 4); k++) { const ch = CROWD_LOOKS[(k * 3 + 1) % CROWD_LOOKS.length]; const { L } = lookOf({ kind: 'person', character: ch, slot: 'center' } as Actor); const p = new Person({ ...L, ...(VAR === 'cave' ? { top: ['#a8743a', '#8a5a2a', '#c8945a'][k % 3], bottom: ['#a8743a', '#8a5a2a', '#c8945a'][k % 3] } : VAR === 'stick' ? {} : { top: ['#ff9a8a', '#8ab8ff', '#ffd35a', '#8ae8a8', '#c8a8ff', '#ffb0d0'][k] }) }); p.root.scale.setScalar(.92 + (k % 3) * .05); scene.add(p.root); crowd.push(p); }
  let road: THREE.Mesh | undefined; if (people.some(q => q.chore?.road)) { const t = canvasTex('road-lines', 256, 64, q => { q.fillStyle = '#6a6f7a'; q.fillRect(0, 0, 256, 64); q.fillStyle = '#ffffff'; q.fillRect(0, 28, 90, 8); }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1);
    road = new THREE.Mesh(G.plane(), new THREE.MeshToonMaterial({ map: t })); road.scale.set(8, .9, 1); road.rotation.x = -Math.PI / 2; road.position.set(0, .006, .05); road.receiveShadow = true; scene.add(road); }
  return { scene, cam, people, props, stage, stage2, crowd, dist, vw, ty: vert ? .55 : .52, road, outdoor: room.outdoor };
}

/** lapisan kertas: serat + tepi gelap + sedikit goyang stop-motion */
let PAPER: HTMLCanvasElement | OffscreenCanvas | null = null;
function paperOver(ctx: Ctx, W: number, H: number, t: number) {
  if (!PAPER) { const n = 256; const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(n, n) : Object.assign(document.createElement('canvas'), { width: n, height: n }); const g = c.getContext('2d'); const im = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const v = 200 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 55 + ((i % n) % 7 === 0 ? -10 : 0); im.data[i * 4] = v; im.data[i * 4 + 1] = v * .97; im.data[i * 4 + 2] = v * .9; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); PAPER = c; }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .35; const pat = ctx.createPattern(PAPER as any, 'repeat'); if (pat) { ctx.fillStyle = pat; const o = (Math.floor(t * 12) % 3) * 17; ctx.translate(-o, -o); ctx.fillRect(0, 0, W + o, H + o); }
  ctx.restore(); ctx.save(); const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); gr.addColorStop(0, 'rgba(60,40,20,0)'); gr.addColorStop(1, 'rgba(60,40,20,.28)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); ctx.restore();
}
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion();
const INV = new THREE.Matrix4();

/** gambar adegan flat dalam 3D; false = tidak bisa (pakai 2D) */
export function drawFlat3D(ctx: Ctx, plan: Plan, sc: Scene, t: number, W: number, H: number, help: F3Help): boolean {
  if (!has3D() || !flat3dOk(sc)) return false;
  VAR = plan.style === 'stickman' ? 'stick' : plan.style === 'caveman' ? 'cave' : plan.style === 'papercut' ? 'paper' : 'flat';
  let B = CACHE.get(sc); if (!B) { B = build(plan, sc, W, H, help); CACHE.set(sc, B); if (CACHE.size > 3) { const k0 = CACHE.keys().next().value as Scene; const o = CACHE.get(k0)!; disposeTree(o.scene); CACHE.delete(k0); } }
  const vert = H > W; const lt = t - sc.start; const dur = sc.end - sc.start;
  const persons = B.people; const n = persons.length;
  // posisi dasar tokoh (dari slot layar), dijaga tidak bertumpuk
  const wx = persons.map(q => (help.px(q.a) - .5) * B!.vw * 1.2);
  const order = wx.map((x, i) => [x, i] as [number, number]).sort((a, b) => a[0] - b[0]); for (let k = 1; k < order.length; k++) { const i = order[k][1], j = order[k - 1][1]; const need = .44 * Math.max(persons[i].scale, persons[j].scale) * (persons[i].chore || persons[j].chore ? 1.4 : 1); if (wx[i] - wx[j] < need) wx[i] = wx[j] + need; }
  if (n > 1) { const c = (Math.min(...wx) + Math.max(...wx)) / 2; const avg = persons.reduce((s, q) => s + (help.px(q.a) - .5), 0) / n * B.vw * 1.2; for (let i = 0; i < n; i++) wx[i] += avg - c; }
  const lead = persons.find(q => !q.baby);
  persons.forEach((q, i) => {
    const a = q.a; const p = q.p; const st = help.state(a, t, sc); const t0 = a.enterAt ?? sc.start; const an = (a.anim ?? 'none') as string; const s = q.scale;
    if (t < t0 || (a.exitAt != null && t > a.exitAt && !an.startsWith('walk-out'))) { p.root.visible = false; q.blob.visible = false; if (q.held) q.held.visible = false; if (q.child) q.child.root.visible = false; if (q.chore) q.chore.g.visible = false; return; }
    p.root.visible = true; q.blob.visible = true;
    let x = wx[i], z = 0, yaw = n > 1 ? (wx[i] < (wx.reduce((u, v) => u + v, 0) / n) ? .38 : -.38) : ((sc.start * 7) % 2 > 1 ? .18 : -.18), y = 0, flip = a.flip ? -1 : 1, alpha = 1;
    const off = B!.vw * .75;
    if (an === 'walk-in-left' || an === 'walk-in-right') { const k = ease(clamp01((t - t0) / 1.2)); const fromX = an.endsWith('left') ? -off : off; x = lerp(fromX, x, k); if (k < 1) { st.walking = true; st.pose = 'walk'; st.poseK = 1; yaw = an.endsWith('left') ? 1.25 : -1.25; } }
    if (an.startsWith('walk-out') && a.exitAt != null) { const k = ease(clamp01((t - (a.exitAt - 1.2)) / 1.2)); if (k > 0) { x = lerp(x, an.endsWith('left') ? -off : off, k); st.walking = true; st.pose = 'walk'; st.poseK = 1; yaw = an.endsWith('left') ? -1.25 : 1.25; } }
    if (an === 'pop') p.root.scale.setScalar(s * Math.max(.01, ease(clamp01((t - t0) / .35))));
    // latar luas: tokoh utama berjalan masuk ruang
    if (sc.set && sc.set.from !== sc.set.to && q === lead) { const k = clamp01(lt / 1.6); if (k < 1) { x = lerp(sc.set.to > sc.set.from ? -off : off, x, ease(k)); st.walking = true; st.pose = 'walk'; st.poseK = 1; yaw = sc.set.to > sc.set.from ? 1.25 : -1.25; } }
    // pintu rumah/toko
    if (sc.stage && B!.stage && q === lead && sc.stage.enterAt != null) { const S = B!.stage; const u = t - sc.stage.enterAt; const home = x; const fz = S.z + .18;
      if (sc.stage.mode === 'exit') { if (u < .45) { p.root.visible = false; q.blob.visible = false; if (q.held) q.held.visible = false; return; }
        const em = clamp01((u - .45) / .9), away = clamp01((u - 1.35) / 1.15); if (away <= 0) { x = S.x; z = lerp(S.z - .2, fz, ease(em)); yaw = 0; st.walking = em < 1; } else { x = lerp(S.x, home, ease(away)); z = lerp(fz, 0, ease(away)); yaw = home > S.x ? 1.25 : -1.25; st.walking = away < 1; }
        if (st.walking) { st.pose = 'walk'; st.poseK = 1; } }
      else if (u > 0) { const walk = clamp01(u / 1.0), inK = clamp01((u - 1.75) / .85);
        if (walk < 1) { x = lerp(home, S.x, ease(walk)); z = lerp(0, fz, ease(walk)); yaw = S.x > home ? 2.2 : -2.2; st.walking = true; st.pose = 'walk'; st.poseK = 1; }
        else if (inK <= 0) { x = S.x; z = fz; yaw = Math.PI; st.walking = false; st.pose = 'knock'; st.prevPose = 'idle'; st.poseK = ease(clamp01((u - 1) / .3)); }
        else { x = S.x; z = lerp(fz, S.z - .25, ease(inK)); yaw = Math.PI; st.walking = true; st.pose = 'walk'; st.poseK = 1; }
        if (inK >= 1) { p.root.visible = false; q.blob.visible = false; if (q.held) q.held.visible = false; return; } } }
    // kegiatan
    const ch = q.chore; const c0 = a.choreAt ?? t0 + (an.startsWith('walk-in') ? 1.2 : 0); const choreOn = !!ch && t >= c0 && !st.walking;
    if (ch) ch.g.visible = choreOn;
    let seat = 0;
    if (choreOn && ch) { const pz = ({ sweep: 'sweep', mop: 'sweep', iron: 'iron', cook: 'cook', tv: 'remote', hang: 'hang', washer: 'present', dishes: 'scrub', eat: 'eat', brush: 'brushteeth', shower: 'shampoo', study: 'write', pray: 'raisehands', ride: 'ride', checkout: 'present', call: 'phone', jog: 'run', phone: 'scroll', laptop: 'type', drive: 'steer', garden: 'water', washbike: 'scrub', feed: 'feed', sleep: 'sleep', cry: 'sleep', hunt: 'spear', fish: 'sweep', firemake: 'scrub', roast: 'cook', paint: 'present', gather: 'hang', knap: 'scrub', gnaw: 'brushteeth' } as Record<string, PoseName>)[q.choreName!] ?? 'idle';
      if (st.pose !== pz) { st.prevPose = st.pose; st.pose = pz; st.poseK = ease(clamp01((t - c0) / .4)); }
      if (q.choreName === 'jog') { st.walking = true; st.running = true; st.walkPhase = t * 12; }
      seat = ch.seat === 1 ? 1 : ch.seat === 2 ? 2 : 0;
      if (['iron', 'cook', 'washer', 'dishes', 'checkout', 'garden', 'washbike', 'feed'].includes(q.choreName!)) yaw = .45; if (q.choreName === 'tv') yaw = .5; if (['eat', 'study', 'laptop'].includes(q.choreName!)) yaw = (wx[i] > 0 ? -1 : 1) * .5; if (q.choreName === 'ride' || q.choreName === 'drive') yaw = .9; }
    if (SEATED.has(st.pose) && !seat && st.poseK > .5) seat = 1;
    if (q.baby) seat = 2;
    if (st.pose === 'jump') y = Math.abs(Math.sin(t * 5.5)) * .18 * s; if (st.pose === 'dance') y = Math.abs(Math.sin(t * 10)) * .03 * s;
    if (q.choreName === 'jog' && choreOn) y = Math.abs(Math.cos(t * 12)) * .02 * s;
    if (q.child) { st.pose = 'carry'; st.poseK = 1; }
    const P = toPPose(st, flip, seat, p.drop);
    if (q.child) { P.hands = q.childKind === 'baby' ? [[-.06, -.5], [.1, -.46]] : [[-.03, -.42], [.16, -.36]]; }
    const lie = choreOn && ch?.seat === 3;
    if (lie && ch) { ch.g.position.set(x, 0, -.1); ch.g.rotation.y = 0; p.root.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'); p.root.position.set(x + .47 * s, VAR === 'cave' && CAVE_SET.has(q.choreName!) ? .14 : .32, -.1); P.sway = 0; P.eyes = q.choreName === 'cry' ? 'cry' : 'shut'; P.mouth = q.choreName === 'cry' ? .3 + .3 * Math.abs(Math.sin(t * 6)) : 0; P.hands = [[-.12, -.38], [.12, -.38]]; P.handAbs = true; }
    else { p.root.position.set(x, y, z); p.root.rotation.set(0, yaw, 0, 'YXZ'); }
    if (ch?.reach) P.handZ = [ch.reach, ch.reach];
    p.pose(P, t, i * 1.3 + sc.start);
    // alat kegiatan & benda pegangan
    if (choreOn && ch?.upd) { p.root.updateMatrixWorld(true); INV.copy(p.root.matrixWorld).invert(); const toL = (v: THREE.Vector3) => v.clone().applyMatrix4(INV); ch.upd(t, p.handW, toL); }
    if (q.held) { const hi = flip < 0 ? 0 : 1; const show = (!q.chore || choreOn) && !SEATED.has(st.pose) || (choreOn && !!ch?.held); q.held.visible = show; if (show) { const ho = p.handObj(hi); ho.updateMatrixWorld(true); q.held.position.copy(p.handW[hi]); ho.getWorldQuaternion(Q); q.held.quaternion.copy(Q); q.held.position.add(V2.set(0, .02, 0).applyQuaternion(Q)); q.held.scale.setScalar(s); } }
    if (q.child) { const c = q.child; c.root.visible = true; const loc = q.childKind === 'baby' ? new THREE.Vector3(.02, .5, .1) : new THREE.Vector3(.14, .4, .04); p.root.localToWorld(loc); c.root.position.copy(loc);
      if (q.childKind === 'baby') { c.root.rotation.set(-1.3, yaw + Math.PI / 2, 0, 'YXZ'); c.root.position.y -= .03; } else c.root.rotation.set(0, yaw - .4, 0, 'YXZ');
      const m = Math.abs(Math.sin(t * 2)); c.pose({ hands: [[-.08, -.3], [.08, -.3]], feet: [[-.05, 0], [.05, 0]], lean: 0, bob: 0, headTilt: 0, seat: 2, mouth: 0, eyes: m > .9 ? 'shut' : 'happy', brow: 0 }, t, i + 5); }
    q.blob.visible = !lie && p.root.visible; q.blob.position.set(p.root.position.x, .004, p.root.position.z + .02); const kk = 1 / (1 + y * 4); q.blob.scale.set(.36 * s * kk, .26 * s * kk, 1);
    void alpha;
  });
  // benda
  let nt = 0; B.props.forEach((pr, k) => { const a = pr.a; const t0 = a.enterAt ?? sc.start; const an = (a.anim ?? 'none') as string; const vis = t >= t0 && !(a.exitAt != null && t > a.exitAt + .01 && !a.exit);
    pr.o.visible = vis; if (pr.table) pr.table.visible = vis; if (!vis) return; const l2 = t - t0;
    let x = (help.px(a) - .5) * B!.vw * 1.2, y = 0, z = pr.kind === 'floor' ? -.25 : .05, sc0 = 1, ry = 0;
    for (let i = 0; i < n; i++) if (persons[i].p.root.visible && Math.abs(persons[i].p.root.position.x - x) < .32 && pr.kind !== 'sky') x = persons[i].p.root.position.x + (x >= persons[i].p.root.position.x ? .34 : -.34);
    if (pr.kind === 'table') { pr.table!.position.set(x, 0, z); y = .38; nt++; } if (pr.kind === 'sky') { y = vert ? 1.25 : 1.15; z = -.2; }
    if (['pop', 'grow', 'spin-in', 'swing-in'].includes(an)) sc0 = ease(clamp01(l2 / (an === 'grow' ? .8 : .4))) * (1 + Math.sin(clamp01(l2 / .4) * Math.PI) * .12);
    if (an === 'fly-in-left' || an === 'fly-in-right') x = lerp(an.endsWith('left') ? -B!.vw : B!.vw, x, ease(clamp01(l2 / .7)));
    if (an === 'fly-lr' || an === 'fly-rl') { const pg = clamp01(l2 / Math.max(.5, sc.end - t0)); x = lerp(an === 'fly-lr' ? -B!.vw * .8 : B!.vw * .8, an === 'fly-lr' ? B!.vw * .8 : -B!.vw * .8, pg); y = Math.max(y, .9); }
    if (an === 'drop') y += (1 - ease(clamp01(l2 / .6))) * 1.4; if (an === 'rise') y -= (1 - ease(clamp01(l2 / 1.2))) * .5;
    if (an === 'float' || pr.kind === 'sky') y += Math.sin(t * 2 + k) * .03; if (an === 'bounce' || a.alive) y += Math.abs(Math.sin(t * 4)) * .06; if (an === 'spin' || an === 'spin-in') ry = l2 * 2; if (an === 'pulse') sc0 *= 1 + .06 * Math.sin(t * 6); if (an === 'shake') ry = Math.sin(t * 40) * .1;
    const ex = a.exit ? (a.exitAt ?? sc.end) : null; if (ex != null) { const e = ease(clamp01((t - (ex - .45)) / .45)); if (a.exit === 'shrink' || a.exit === 'spin-out') sc0 *= 1 - e; if (a.exit === 'slide-left') x = lerp(x, -B!.vw, e); if (a.exit === 'slide-right') x = lerp(x, B!.vw, e); if (a.exit === 'fly-up') y += e * 1.5; if (a.exit === 'drop-down') y -= e * 1.5; }
    pr.o.position.set(x, y, z); pr.o.scale.setScalar(Math.max(.001, sc0)); pr.o.rotation.y = ry + (pr.kind === 'floor' ? (x > 0 ? -.35 : .35) : 0);
  }); void nt;
  // pintu
  for (const [S, spec] of [[B.stage, sc.stage], [B.stage2, sc.stage2]] as [StageB | undefined, StageSpec | undefined][]) if (S && spec) S.door.rotation.y = -1.7 * (spec.enterAt != null ? doorOpen(spec, t - spec.enterAt) : 0);
  // kerumunan
  if (sc.crowd) B.crowd.forEach((p, k) => { const walkM = sc.crowd!.mode === 'walk'; const dir = sc.crowd!.from === 'right' ? -1 : 1; const span = B!.vw * 1.8; let x: number, z = -.55 - (k % 2) * .25;
    if (walkM) { x = ((t * .32 + k * span / B!.crowd.length) % span) - span / 2; x *= dir; } else x = (k - (B!.crowd.length - 1) / 2) * .42;
    p.root.position.set(x, 0, z); p.root.rotation.set(0, walkM ? dir * 1.3 : (x > 0 ? -.3 : .3), 0, 'YXZ');
    p.pose({ hands: [[-.15, -.36], [.15, -.36]], feet: [[-.07, 0], [.07, 0]], lean: 0, bob: 0, headTilt: 0, seat: 0, mouth: walkM ? 0 : Math.abs(Math.sin(t * 6 + k)) * .3, eyes: 'open', brow: 0, walk: walkM ? t * 8 + k : undefined, stride: .07 }, t, k * 2.1); });
  if (B.road) { const m = B.road.material as THREE.MeshToonMaterial; if (m.map) m.map.offset.x = t * .9; }
  // kamera
  const cam = B.cam; const d = B.dist; let tx = 0, ty = B.ty, tz = 0, dd = d, ya = ((Math.round(sc.start * 3)) % 2 ? .16 : -.16) + Math.sin(t * .25) * .05, pit = .12;
  const vis = persons.filter(q => q.p.root.visible); if (vis.length) { const xs = vis.map(q => q.p.root.position.x); const lo = Math.min(...xs) - .25, hi = Math.max(...xs) + .25; tx = (lo + hi) / 2 * .5; const need = (hi - lo + .3) / (B.vw / d); if (need > d) dd = Math.min(d * 1.7, need); }
  if (sc.stage) tx = lerp(tx, (B.stage?.x ?? 0) * .5, .5);
  const u = clamp01(lt / Math.max(.5, dur)); const at = sc.cameraAt != null ? clamp01((t - sc.cameraAt) / 1.6) : ease(u);
  switch (sc.camera) { case 'dolly-in': case 'push': dd *= lerp(1.05, .82, at); break; case 'dolly-out': dd *= lerp(.82, 1.05, at); break; case 'pan-left': tx += lerp(.2, -.2, at); break; case 'pan-right': tx += lerp(-.2, .2, at); break;
    case 'orbit': ya = lerp(-.5, .5, ease(u)); break; case 'tilt-up': ty += lerp(-.18, .08, at); pit = lerp(-.04, .16, at); break; case 'zoom-fast': { const k = ease(clamp01((lt - dur * .35) / .35)); dd *= lerp(1, .74, k); break; } }
  const fa = sc.focus ? sc.actors.find(q => q.slot === sc.focus) : undefined; const fp = fa ? persons.find(q => q.a === fa) : undefined;
  if (fp && fp.p.root.visible && sc.camera !== 'action') { tx = lerp(tx, fp.p.root.position.x, .5 * at); }
  let foc = 0; const actor = persons.find(q => q.chore && q.p.root.visible);
  if (sc.camera === 'action' && actor && actor.chore?.seat !== 3 && !['hunt', 'fish', 'gather', 'roast', 'paint'].includes(actor.choreName!)) { foc = ease(clamp01((lt - .9) / 2)) * (1 - ease(clamp01((lt - dur + .6) / .6)));
    const face = ['brush', 'call', 'eat', 'shower', 'phone'].includes(actor.choreName!); const tp = face ? V.copy(actor.p.headW) : V.copy(actor.p.handW[1]).lerp(actor.p.headW, .25); tx = lerp(tx, tp.x, foc); ty = lerp(ty, tp.y - .02, foc); tz = lerp(tz, tp.z * .5, foc); dd = lerp(dd, d * (vert ? .72 : .74), foc); pit = lerp(pit, .06, foc); }
  if (lead?.a.shot === 'medium') { dd *= .62; ty += .12; } if (lead?.a.shot === 'close') { dd *= .55; ty = lead.p.headW.y; tx = lead.p.headW.x; }
  if (B.scene.fog instanceof THREE.Fog) { const f0 = (B.scene.userData.fog0 ??= {}) as { n?: number; f?: number }; if (f0.n == null) { f0.n = B.scene.fog.near; f0.f = B.scene.fog.far; } B.scene.fog.near = lerp(f0.n!, dd + .35, foc); B.scene.fog.far = lerp(f0.f!, dd + 3.4, foc); }
  cam.position.set(tx + Math.sin(ya) * dd, ty + Math.sin(pit) * dd + .05, tz + Math.cos(ya) * dd); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  if (!blit(ctx, B.scene, cam, W, H)) return false;
  if (VAR === 'paper') paperOver(ctx, W, H, t);
  // efek ekspresi 2D di atas kepala
  persons.forEach(q => { if (!q.p.root.visible || q.a.shot === 'close') return; const em = help.emote(q.a, t, sc); if (!em) return; const hd = project(q.p.headW, cam, W, H); const top = project(V.copy(q.p.headW).add(V2.set(0, .14 * q.scale * (q.flat.head ?? 1), 0)), cam, W, H);
    const px = Math.max(4, hd[1] - top[1]); ctx.save(); ctx.translate(hd[0], hd[1]); ctx.scale(px / 140, px / 140); drawEmote(ctx as CanvasRenderingContext2D, em[0], t, t - em[1], -140, 0); ctx.restore(); });
  return true;
}
