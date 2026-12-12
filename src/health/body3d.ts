/**
 * Cerita Kesehatan versi 3D: adegan bertokoh (body/duo) digambar dengan mesin 3D bersama.
 * Tokoh tembus pandang memperlihatkan kerangka & organ 3D; kamera memutari tokoh dan organ utama
 * muncul sebagai hologram besar yang berputar di samping tubuh.
 */
import { THREE, G, part, span, basic, blit, has3D, project, viewW, canvasTex, lerp, ease, clamp01, disposeTree } from '../three3d/core';
import { Person, PLook, HairKind, PPose } from '../three3d/person';
import { makeOrgan, setOrganLook, Organ3D } from '../three3d/organs';
import { buildRoom, BACK } from '../three3d/rooms';
import { WHO_DEF, SKINS, HAIRC, poseOf, ANAT, organColor, OState, bpmOf, beatAt } from './body';
import { PL, LK } from './kit';
import { drawProp, PROPS } from './props';
import { makeProp3D, BIG } from '../three3d/props3d';

export interface H3Cast { who: string; act: string; x: number; to?: number; face?: number; size?: number; target?: number; mood?: string; hold?: string }
export interface H3X { organ: string; organs: string[]; state?: OState; sub?: string; xr: number; sk: number; who: number; zoom: boolean; xa: number }
export interface H3In { key: string; set: string; cast: H3Cast[]; t: number; lt: number; dur: number; u: number; W: number; H: number; cam: string; props: string[]; xray?: H3X; inter: Record<string, [string, number]>; seat: Set<string>; lie: Set<string>; seed: number }
export interface H3Fig { head: [number, number]; mouth: [number, number]; hand: [number, number]; top: number; x: number; y: number; h: number; organ?: [number, number, number]; organs: Record<string, [number, number, number]> }

const INSIDE = ['brain', 'lungs', 'heart', 'liver', 'stomach', 'intestine', 'kidney', 'pancreas'];
const SUB_COL: Record<string, string> = { smoke: '#6b6b74', vapor: '#d8e4f0', tar: '#3a2c22', sugar: '#ffffff', fat: '#ffd35a', salt: '#f4f4f4', alcohol: '#b06ad8', water: '#7ad0ff', oxygen: '#7ad0ff', nutrient: '#7bd65a', vitamin: '#ffb020', medicine: '#5cc8ff', virus: '#7ab840', bacteria: '#9ad04a', caffeine: '#7a4a2a', toxin: '#8cff5a', blood: '#ff4d6a', calcium: '#ffffff', protein: '#ff9d7a', fiber: '#7bd65a', insulin: '#5cc8ff', microplastic: '#ff8fe0' };

interface Built { scene: THREE.Scene; cam: THREE.PerspectiveCamera; people: Person[]; organs: Map<string, Organ3D>[]; holo?: { g: THREE.Group; o: Organ3D; ring: THREE.Mesh }; parts: THREE.Mesh[]; beds: (THREE.Group | null)[]; held: (THREE.Group | null)[]; props: THREE.Object3D[]; table?: THREE.Group; blobs: THREE.Mesh[]; dist: number; vw: number; ty: number }
const CACHE = new Map<string, Built>(); const ORDER: string[] = [];

function lookOf(who: string, seed: number): PLook {
  const d = (WHO_DEF as any)[who] ?? WHO_DEF.man; const skin = SKINS[(d.skin + seed) % 4] ?? SKINS[1]; const hc = d.hairCol ?? HAIRC[seed % 4];
  const hair: HairKind = d.hair === 'hijab' ? 'hijab' : (['short', 'long', 'bun', 'pony', 'quiff', 'gray', 'baby'].includes(d.hair) ? d.hair : 'short');
  return { skin, hair, hairCol: hc, top: d.top, bottom: d.bottom, shoe: d.shoe, coat: d.coat, tie: d.tie, wide: d.wide, belly: d.belly, hunch: d.hunch, sleeve: d.sleeve, helmet: d.helmet, head: d.head * (who === 'boy' || who === 'girl' ? 1.05 : 1), hs: 1, steth: d.coat === 'doctor' };
}
const sizeOf = (c: H3Cast) => (c.size ?? 1) * ((WHO_DEF as any)[c.who]?.hs ?? 1) * (c.who === 'boy' || c.who === 'girl' ? 1.05 : c.who === 'baby' ? .9 : 1);

function spriteTex(key: string, draw: (g: CanvasRenderingContext2D) => void) { return canvasTex(key, 256, 256, draw); }
function propSprite(id: string): THREE.Sprite { const t = spriteTex('hp-' + id + LK, g => drawProp(g as any, id, 128, 236, 100, { t: 0, k: 1, seed: 0 } as any)); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); s.center.set(.5, .08); return s; }
let BLOB: THREE.MeshBasicMaterial | null = null;
function blob(w: number, d: number): THREE.Mesh { if (!BLOB) BLOB = new THREE.MeshBasicMaterial({ map: canvasTex('blob', 128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(40,20,30,.5)'); gr.addColorStop(.55, 'rgba(40,20,30,.28)'); gr.addColorStop(1, 'rgba(40,20,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false });
  const m = new THREE.Mesh(G.plane(), BLOB); m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); m.position.y = .004; m.renderOrder = 1; return m; }
const FACE_ACTS = new Set(['smoke', 'vape', 'eat', 'drink', 'brush', 'cough', 'sneeze', 'yawn', 'cry', 'pill', 'fever', 'sad', 'ahh']);
const HAND_ACTS = new Set(['phone', 'wash', 'measure', 'stetho', 'tensi', 'syringe', 'give', 'usg', 'dentist', 'weigh']);
const HELD_ID: Record<string, string> = { gelas: 'air-putih', obat: 'botol-obat', barbel: 'dumbel', kipas: 'kipas-tangan' };
const UPRIGHT = new Set(['air-putih', 'botol-obat', 'kopi', 'teh-manis', 'soda', 'botol-air', 'tensimeter', 'es-krim', 'jus-buah', 'boba', 'susu', 'bir', 'botol-miras', 'yogurt', 'mie-instan']);
const ALONG: Record<string, [number, number, number]> = { rokok: [0, 0, Math.PI / 2], cerutu: [0, 0, Math.PI / 2], suntik: [0, 0, Math.PI / 2], 'pena-insulin': [0, 0, Math.PI / 2], sosis: [0, 0, Math.PI / 2], dumbel: [0, 0, Math.PI / 2], pil: [0, 0, 0] };
function heldObj(id0: string): THREE.Group { const id = HELD_ID[id0] ?? id0; const o = new THREE.Group(); const m = makeProp3D(id, g => drawProp(g as any, id, 128, 236, 100, { t: 0, k: 1, seed: 0 } as any)); const r = ALONG[id]; if (r) m.rotation.set(...r);
  const sz = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); const mx = Math.max(sz.x, sz.y, sz.z) || .05; m.scale.setScalar(Math.min(2.4, Math.max(1.2, .085 / mx))); if (UPRIGHT.has(id)) m.position.y = -.02; o.add(m); o.userData.upright = UPRIGHT.has(id); o.userData.along = !!r; return o; }

function build(inp: H3In): Built {
  const { W, H } = inp; const vert = H > W; const scene = new THREE.Scene();
  const room = buildRoom(inp.set, { wall: PL.wall, wall2: PL.wall2, floor: PL.floor, accent: PL.accent, sky: LK === 'holo' ? '#06223f' : undefined }); scene.add(room.g);
  scene.background = new THREE.Color(room.outdoor ? '#bfe6ff' : room.bg); if (LK === 'holo') scene.background = new THREE.Color('#06223f');
  if (room.outdoor) scene.fog = new THREE.Fog(new THREE.Color('#d6efff'), 5, 12);
  // cahaya
  scene.add(new THREE.HemisphereLight(room.night ? 0x8a90d8 : 0xfff4ea, room.night ? 0x2a2a4a : 0xc9a89a, room.night ? .7 : 1.05));
  const sun = new THREE.DirectionalLight(room.night ? 0xb8c8ff : 0xfff0dc, room.night ? .75 : 1.35); sun.position.set(-1.4, 3, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera as THREE.OrthographicCamera; sc.left = -2.2; sc.right = 2.2; sc.top = 2.2; sc.bottom = -.8; sc.near = .5; sc.far = 9; sun.shadow.radius = 3; sun.shadow.bias = -.0012; sun.shadow.normalBias = .01; scene.add(sun);
  const fill = new THREE.DirectionalLight(room.night ? 0x6070c0 : 0xd8e8ff, .38); fill.position.set(2.2, 1.2, 1.5); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, room.night ? .5 : .55); rim.position.set(.6, 2, -2.5); scene.add(rim);
  if (!room.outdoor && !room.night) scene.fog = new THREE.Fog(new THREE.Color(room.bg), 3.2, 8.5);
  // kamera dasar
  const cam = new THREE.PerspectiveCamera(vert ? 34 : 26, W / H, .05, 40); const viewHt = vert ? 1.72 : 1.5; const dist = viewHt / (2 * Math.tan(cam.fov * Math.PI / 360)); const ty = vert ? .6 : .58;
  const vw = viewW(cam, dist);
  const people: Person[] = []; const organs: Map<string, Organ3D>[] = []; const beds: (THREE.Group | null)[] = []; const held: (THREE.Group | null)[] = []; const blobs: THREE.Mesh[] = [];
  inp.cast.forEach((c, i) => {
    const p = new Person(lookOf(c.who, inp.cast.slice(0, i).filter(o => o.who === c.who).length)); p.root.scale.setScalar(sizeOf(c)); scene.add(p.root); people.push(p); const bl = blob(.36 * sizeOf(c), .26 * sizeOf(c)); scene.add(bl); blobs.push(bl);
    const om = new Map<string, Organ3D>(); const list = new Set<string>(); if (inp.xray && (i === inp.xray.who)) { INSIDE.forEach(o => list.add(o)); list.add(inp.xray.organ); inp.xray.organs.forEach(o => list.add(o)); if (c.who === 'pregnant') list.add('uterus'); }
    for (const id of list) { const a = ANAT[id]; if (!a) continue; const o = makeOrgan(id, organColor(id, 'normal', 0)); const s = a[2] * (id === 'lungs' ? .95 : id === 'intestine' ? .9 : id === 'brain' ? .95 : id === 'liver' ? .9 : 1);
      o.g.scale.setScalar(s); const inHead = ['brain', 'eye', 'teeth', 'mouth', 'nose', 'ear'].includes(id);
      if (inHead) { o.g.position.set(a[0], -a[1] - .858, id === 'teeth' || id === 'mouth' ? .07 : id === 'eye' ? .08 : 0); p.head.add(o.g); o.g.position.y = (-a[1] - .858) / (lookOf(c.who, 0).head ?? 1); }
      else { o.g.position.set(a[0] * (id === 'liver' ? -1 : 1), -a[1], id === 'spine' ? -.045 : id === 'kidney' ? -.03 : .01); p.organRoot.add(o.g); }
      o.g.visible = false; om.set(id, o); }
    organs.push(om);
    if (inp.lie.has(c.act)) { const bg = new THREE.Group(); const stretcher = c.act === 'stretcher';
      if (stretcher) { const fr = part(G.rbox(.12), '#e8f1f8'); fr.scale.set(1.15, .08, .48); fr.position.y = .5; bg.add(fr); for (const sx of [-1, 1]) { const leg = part(G.cyl(), '#9aa4ae'); leg.scale.set(.015, .45, .015); leg.position.set(sx * .45, .25, 0); bg.add(leg); const w = part(G.cyl(), '#2a2d33'); w.scale.set(.05, .03, .05); w.rotation.x = Math.PI / 2; w.position.set(sx * .45, .05, 0); bg.add(w); } }
      else { const fr = part(G.rbox(.12), '#c8904a'); fr.scale.set(1.15, .22, .58); fr.position.y = .11; bg.add(fr); const mat = part(G.rbox(.15), '#ffffff'); mat.scale.set(1.1, .1, .54); mat.position.y = .26; bg.add(mat); const pil = part(G.rbox(.2), '#ffffff'); pil.scale.set(.22, .08, .3); pil.position.set(-.42, .34, 0); bg.add(pil); const hb = part(G.rbox(.12), '#a8743a'); hb.scale.set(.06, .5, .58); hb.position.set(-.58, .3, 0); bg.add(hb); }
      const blank = part(G.rbox(.2), stretcher ? '#e8f6ff' : c.act === 'insomnia' ? '#b89fe8' : '#8fb8ff'); blank.name = 'blanket'; blank.scale.set(.66, .09, .5); blank.position.set(.16, stretcher ? .66 : .43, .01); bg.add(blank);
      scene.add(bg); beds.push(bg); } else beds.push(null);
    if (inp.seat.has(c.act)) { const st = part(G.cyl(20), '#7a8aa0'); st.scale.set(.13 * sizeOf(c), .27 * sizeOf(c), .13 * sizeOf(c)); st.name = 'stool' + i; scene.add(st); }
    held.push(null);
  });
  // benda
  const props: THREE.Object3D[] = []; let table: THREE.Group | undefined;
  inp.props.forEach(id => { const d = PROPS[id]; if (!d) return;
    if (d.tag === 'icon' || d.tag === 'sky' || d.tag === 'wall') { const s = propSprite(id); s.userData.kind = 'icon'; scene.add(s); props.push(s); return; }
    const m = makeProp3D(id, g => drawProp(g as any, id, 128, 236, 100, { t: 0, k: 1, seed: 0 } as any)); const big = BIG.has(id) || d.tag === 'floor'; const sz = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); const mx = Math.max(sz.x, sz.y, sz.z) || .1;
    const sc = big ? (m.userData.card ? .45 / mx : mx > 1.2 ? 1.1 / mx : 1) : Math.min(3.2, Math.max(1, .14 / mx)); const o = new THREE.Group(); o.add(m); if (big) { const bl = blob(sz.x * 1.3, Math.max(sz.z, sz.x * .5) * 1.3); m.add(bl); } o.userData = { kind: big ? 'floor' : 'table', sc, w: sz.x * sc }; scene.add(o); props.push(o);
    if (!big && !table) { table = new THREE.Group(); const top = part(G.cyl(32), '#e8c08a'); top.scale.set(.19, .025, .19); top.position.y = .36; top.receiveShadow = true; table.add(top); const leg = part(G.cyl(12), '#a8743a'); leg.scale.set(.022, .36, .022); leg.position.y = .18; table.add(leg); const ft = part(G.cyl(20), '#a8743a'); ft.scale.set(.1, .015, .1); ft.position.y = .008; table.add(ft); table.add(blob(.5, .45)); scene.add(table); } });
  // hologram organ berputar
  let holo: Built['holo'];
  if (inp.xray && inp.xray.zoom && ANAT[inp.xray.organ]) { const g = new THREE.Group(); const o = makeOrgan(inp.xray.organ, organColor(inp.xray.organ, 'normal', 0)); g.add(o.g); const ring = new THREE.Mesh(G.torus(Math.PI * 2, .04), basic('#5ce0ff', { add: true, opacity: .8 })); ring.rotation.x = Math.PI / 2; ring.position.y = -1.25; ring.scale.setScalar(1.1); g.add(ring);
    const beam = new THREE.Mesh(G.cone(32), basic('#5ce0ff', { add: true, opacity: .035, side: THREE.DoubleSide })); beam.scale.set(1.1, 2.4, 1.1); beam.rotation.x = Math.PI; beam.position.y = -.05; g.add(beam); g.visible = false; scene.add(g); holo = { g, o, ring }; }
  return { scene, cam, people, organs, holo, parts: [], beds, held, props, table, blobs, dist, vw, ty };
}

const V = new THREE.Vector3(), V2 = new THREE.Vector3();
export function drawHealth3D(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, inp: H3In): H3Fig[] | null {
  if (!has3D()) return null;
  let B = CACHE.get(inp.key); if (!B) { B = build(inp); CACHE.set(inp.key, B); ORDER.push(inp.key); while (ORDER.length > 3) { const k = ORDER.shift()!; const o = CACHE.get(k); if (o) disposeTree(o.scene); CACHE.delete(k); } }
  const { W, H, t, u, cast } = inp; const vert = H > W; const X = inp.xray;
  // posisi & arah hadap
  const xs = cast.map(c => (c.to != null ? lerp(c.x, c.to, ease(u)) : c.x));
  const wx = xs.map(f => (f - .5) * B!.vw * (vert ? .95 : .9));
  if (cast.length > 1) { const ord = wx.map((x, i) => i).sort((a, b) => wx[a] - wx[b]); for (let k = 1; k < ord.length; k++) { const a = ord[k - 1], b = ord[k]; const gap = .46 * Math.max(sizeOf(cast[a]), sizeOf(cast[b])); if (wx[b] - wx[a] < gap) { const m = (wx[a] + wx[b]) / 2; wx[a] = m - gap / 2; wx[b] = m + gap / 2; } } }
  const yaw = cast.map((c, i) => (c.face ?? (cast.length > 1 ? (i === 0 ? 1 : -1) : wx[i] > .05 ? -1 : 1)) * (cast.length > 1 ? .55 : .3));
  // interaksi: pelaku di samping sasaran, menghadap sasaran
  cast.forEach((c, i) => { const it = inp.inter[c.act]; if (!it || cast.length < 2) return; const q = Math.max(0, Math.min(cast.length - 1, c.target ?? (i === 0 ? 1 : 0))); if (q === i) return;
    const side = wx[i] <= wx[q] ? -1 : 1; if (c.act === 'push') { const dir = (cast[q].to ?? cast[q].x) < cast[q].x ? -1 : 1; wx[i] = wx[q] - dir * .95 * sizeOf(cast[q]); yaw[i] = dir * Math.PI / 2; }
    else { wx[i] = wx[q] + side * (it[1] * .72 + .04) * sizeOf(cast[q]); yaw[i] = -side * 1.15; yaw[q] = side * .75; } });
  const time = t; const reachHand: number[] = [];
  B.people.forEach((p, i) => { if (inp.lie.has(cast[i].act)) return; p.root.position.set(wx[i], 0, 0); p.root.rotation.set(0, cast[i].to != null && cast[i].act !== 'push' ? (cast[i].to! > cast[i].x ? 1 : -1) * 1.25 : yaw[i], 0, 'YXZ'); p.root.updateMatrixWorld(true); });
  B.people.forEach((p, i) => {
    const c = cast[i]; const s = sizeOf(c); const lie = inp.lie.has(c.act); const seat = inp.seat.has(c.act);
    const P = poseOf(c.act, time, u, X && X.who === i ? X.organ : undefined, i + inp.seed) as any as PPose & { held?: string; sway?: number };
    const pp: PPose = { ...P, hands: P.hands.map(h => [h[0], h[1]]) as any, feet: P.feet.map(f => [f[0], f[1]]) as any };
    if (c.act === 'walk' || c.act === 'run' || c.act === 'push' || c.act === 'stagger' || c.act === 'senam' && false) { pp.walk = time * (c.act === 'run' ? 7 : 4.2) + i; pp.stride = c.act === 'run' ? .11 : .07; }
    p.root.position.set(wx[i], 0, (c.act === 'push' ? 0 : 0)); p.root.rotation.set(0, yaw[i], 0, 'YXZ');
    if (c.to != null && !lie && c.act !== 'push') p.root.rotation.y = (c.to > c.x ? 1 : -1) * 1.25;
    if (lie) { const bed = B!.beds[i]!; const moving = c.to != null; bed.position.set(wx[i], 0, -.1); bed.rotation.y = 0;
      p.root.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'); p.root.position.set(wx[i] + .47 * s, c.act === 'stretcher' ? .62 : .38, -.1); pp.sway = 0; if (moving) { for (const ch of bed.children) if ((ch as THREE.Mesh).geometry === G.cyl() && ch.rotation.x) ch.rotation.y = time * 6; } }
    else if (seat) { const st = B!.scene.getObjectByName('stool' + i); if (st) st.position.set(wx[i] - Math.sin(yaw[i]) * .04 * s, .135 * s, -Math.cos(yaw[i]) * .04 * s); }
    // sasaran tangan interaksi (dunia)
    const it = inp.inter[c.act]; if (it && cast.length > 1) { const q = Math.max(0, Math.min(cast.length - 1, c.target ?? (i === 0 ? 1 : 0))); const pr = B!.people[q]; pr.root.updateMatrixWorld(true); const qs = inp.seat.has(cast[q].act) ? -.17 : 0;
      const dq = qs ? qs : -pr.drop; const loc: Record<string, [number, number, number]> = { chest: [0, .6 + dq, .1], arm: [.17, .52 + dq, .02], belly: [0, .5 + dq, .14], mouth: [0, .8 + dq, .12], shoulder: [-.12, .7 + dq, -.02], hand: [.15, .5 - pr.drop, .12], bed: [.3, .55, 0] };
      const L = loc[it[0]] ?? loc.chest; const w = pr.root.localToWorld(new THREE.Vector3(L[0], L[1], L[2]));
      if (it[0] === 'hand') w.copy(pr.handW[1]).lerp(p.root.position.clone().setY(.5 * s), .5);
      const hi = Math.sin(yaw[i]) > 0 ? 0 : 1; reachHand[i] = hi; const ri: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null]; ri[hi] = w; if (c.act === 'push') { ri[0] = w.clone().add(new THREE.Vector3(0, 0, -.15)); ri[1] = w.clone().add(new THREE.Vector3(0, 0, .15)); } pp.reachW = ri; }
    p.pose(pp, time, i * 1.3 + inp.seed);
    if (lie) p.root.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ');
    // tembus pandang
    const xr = X && X.who === i ? X.xr : 0; const headFocus = X ? ['brain', 'eye', 'teeth', 'mouth', 'nose', 'ear'].includes(X.organ) : false;
    p.setXray(xr, headFocus ? .78 : .3);
    const mood = c.mood ?? (xr > 0 && X && X.sk > .4 && ['damage', 'smoke', 'inflame', 'block', 'infect'].includes(X.state ?? '') ? 'sick' : undefined); p.setTint(mood === 'sick' ? '#b8d8a0' : null, mood === 'sick' ? .35 : 0);
    const om = B!.organs[i]; om.forEach((o, id) => { o.g.visible = xr > .05; if (!o.g.visible) return; const focus = X && id === X.organ; const extra = X && X.organs.includes(id);
      const st = focus ? X!.state : extra ? X!.state : 'normal'; const k = focus || extra ? X!.sk : 0; setOrganLook(o, organColor(id, st, k), focus ? .35 + .25 * Math.sin(time * 4) : extra ? .2 : 0, focus || extra ? xr : xr * .85);
      const a = ANAT[id]; const base = a ? a[2] : .04; let sc = base; if (id === 'heart' && focus) sc *= 1 + beatAt(time, bpmOf('heart', st, k)) * .12; if (id === 'lungs') sc *= 1 + Math.sin(time * 1.6) * .03; o.g.scale.setScalar(sc * (focus ? 1.08 : 1)); });
    { const bl = B!.blobs[i]; bl.visible = !lie; const fy = Math.max(0, p.root.position.y); bl.position.set(p.root.position.x, .004, p.root.position.z + .02); const k2 = 1 / (1 + fy * 4); bl.scale.set(.36 * s * k2, .26 * s * k2, 1); (bl as any).visible = !lie && !(pp.sway && Math.abs(pp.sway) > .3); }
    // benda pegangan
    if (c.act === 'stetho') { let st = B!.scene.getObjectByName('steth' + i) as THREE.Group | undefined; if (!st) { st = new THREE.Group(); st.name = 'steth' + i; for (let k = 0; k < 3; k++) st.add(part(G.cyl(8), '#2c3e50', 0)); const dsk = part(G.cyl(16), '#c0c8d0', .004); dsk.name = 'disk'; st.add(dsk); B!.scene.add(st); }
      const hw = p.handW[reachHand[i] ?? 1]; const nk = p.headW.clone().add(V2.set(0, -.13 * s, 0)); const n2 = p.root.localToWorld(new THREE.Vector3(.03, .6 - p.drop, .12)); const mid = n2.clone().lerp(hw, .5).add(V2.set(0, -.05 * s, .03));
      span(st.children[0], nk, n2, .009 * s); span(st.children[1], n2, mid, .009 * s); span(st.children[2], mid, hw, .009 * s); const dk = st.getObjectByName('disk')!; dk.position.copy(hw); dk.scale.set(.034 * s, .012 * s, .034 * s); dk.rotation.set(Math.PI / 2, 0, yaw[i]); }
    const TOOL: Record<string, string> = { stetho: '', tensi: 'tensimeter', syringe: 'suntik', dentist: 'sikat-gigi' }; const hid = c.act in TOOL ? TOOL[c.act] :  (P.held && !['tunjuk', 'jempol', 'busa'].includes(P.held) ? P.held : c.hold); if (hid) { let hs = B!.held[i]; if (!hs) { hs = heldObj(hid); B!.scene.add(hs); B!.held[i] = hs; } const hi2 = reachHand[i] ?? 1; const ho = p.handObj(hi2); ho.updateMatrixWorld(true);
      hs.position.copy(p.handW[hi2]); if (hs.userData.upright) { hs.quaternion.copy(p.root.quaternion); hs.position.y += .005; hs.position.add(V2.set(0, 0, .015).applyQuaternion(p.root.quaternion)); } else { ho.getWorldQuaternion(hs.quaternion); hs.position.add(V2.set(hs.userData.along ? .04 * (hi2 ? 1 : -1) : 0, .02, hs.userData.along ? .025 : 0).applyQuaternion(hs.quaternion)); } hs.scale.setScalar(s); hs.visible = true; }
    else if (B!.held[i]) B!.held[i]!.visible = false;
    { let bar = B!.scene.getObjectByName('bar' + i) as THREE.Group | undefined; const on = P.held === 'barbel';
      if (on && !bar) { bar = new THREE.Group(); bar.name = 'bar' + i; bar.add(part(G.cyl(12), '#8a8f99', .002)); for (let k = 0; k < 2; k++) bar.add(part(G.cyl(20), '#2a2d33', .003)); B!.scene.add(bar); }
      if (bar) { bar.visible = on; if (on) { const a = p.handW[0], b2 = p.handW[1]; const dir = V2.subVectors(b2, a).normalize(); const e0 = a.clone().addScaledVector(dir, -.09 * s), e1 = b2.clone().addScaledVector(dir, .09 * s); span(bar.children[0], e0, e1, .008 * s);
        [a.clone().addScaledVector(dir, -.06 * s), b2.clone().addScaledVector(dir, .06 * s)].forEach((c0, k) => { span(bar.children[k + 1], c0.clone().addScaledVector(dir, -.015 * s), c0.clone().addScaledVector(dir, .015 * s), .055 * s); });
        if (B!.held[i]) B!.held[i]!.visible = false; } } }
  });
  // benda di lantai/meja: di sisi kosong
  { const free = cast.length === 1 ? (wx[0] < 0 ? 1 : -1) : (Math.min(...wx) > -.2 ? -1 : 1); const edge = cast.length ? (free > 0 ? Math.max(...wx) : Math.min(...wx)) : 0;
    const tx0 = edge + free * .4; if (B.table) B.table.position.set(tx0, 0, .05);
    let nt = 0, nf = 0, ni = 0; const tabs = B.props.filter(o => o.userData.kind === 'table').length;
    B.props.forEach((o, k) => { const pa = ease(clamp01((inp.lt - .2 - k * .15) / .35)); const pop = pa * (1 + Math.sin(pa * Math.PI) * .15); const kd = o.userData.kind;
      if (kd === 'icon') { o.position.set(tx0 + free * .2, 1.3 + ni * .24 + Math.sin(t * 2 + k) * .02, -.1); o.scale.setScalar(.22 * pop); ni++; return; }
      if (kd === 'table') { const off = (nt - (tabs - 1) / 2) * .13; o.position.set(tx0 + off, .375, .05 + (nt % 2) * .05); o.rotation.y = -free * .4; o.scale.setScalar(o.userData.sc * pop); nt++; return; }
      const x = tx0 + free * (B!.table ? .36 : 0) + free * nf * .45; o.position.set(x, 0, -.15 - nf * .1); o.rotation.y = -free * .5; o.scale.setScalar(o.userData.sc * pop); nf++; }); }
  // zat mengalir dari mulut ke organ
  const scene = B.scene; let flow = scene.getObjectByName('flow') as THREE.Group | undefined;
  if (X && X.sub && X.xr > .3) { const p = B.people[X.who]; const o = B.organs[X.who].get(X.organ); if (o) { if (!flow) { flow = new THREE.Group(); flow.name = 'flow'; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(G.sphere(10), basic(SUB_COL[X.sub] ?? '#ffffff', { opacity: .7 })); flow.add(m); } scene.add(flow); }
      const a = p.mouthW.clone(); const b = o.g.getWorldPosition(V); const mid = a.clone().lerp(b, .35).add(V2.set(0, .03, .05));
      flow.children.forEach((m, k) => { const ph = ((time - X.xa) * .45 + k / 14) % 1; const q = ph < .5 ? a.clone().lerp(mid, ph * 2) : mid.clone().lerp(b, (ph - .5) * 2); m.position.copy(q); const r = .007 * (X.sub === 'smoke' || X.sub === 'vapor' ? 1.5 : 1) * (.4 + Math.sin(ph * Math.PI)); m.scale.setScalar(r); m.visible = time - X.xa > .2 && time - X.xa < 4.5; }); } }
  else if (flow) flow.visible = false;
  // kamera
  const cam = B.cam; const d = B.dist; let tx = 0, ty = B.ty, tz = 0, dd = d, ya = ((inp.seed % 2) ? .2 : -.2) + Math.sin(t * .25 + inp.seed) * .07, pit = .13;
  const ext: number[] = []; cast.forEach((c, i) => { const s = sizeOf(c); if (inp.lie.has(c.act)) { const bx = wx[i] - (c.act === 'stretcher' ? 0 : 0); ext.push(bx - .62 * s, bx + .62 * s); } else ext.push(wx[i] - .2 * s, wx[i] + .2 * s); });
  const lo = ext.length ? Math.min(...ext) : 0, hi = ext.length ? Math.max(...ext) : 0; tx = (lo + hi) / 2 * (hi - lo > B.vw * .8 ? 1 : .4); const need = (hi - lo + .25) / (B.vw / d); if (need > d) dd = Math.min(d * 1.9, need);
  switch (inp.cam) { case 'push': dd *= lerp(1.05, .9, ease(u)); break; case 'pull': dd *= lerp(.82, 1.02, ease(u)); break; case 'pan': tx += lerp(-.18, .18, ease(u)); break; case 'rise': ty += lerp(-.15, .05, ease(u)); pit = lerp(-.02, .14, ease(u)); break; case 'orbit': ya = lerp(-.45, .45, ease(u)); break; case 'handheld': tx += Math.sin(t * 1.3) * .012; ty += Math.cos(t * 1.7) * .01; break; case 'follow': tx = wx[0]; break; }
  // sorot dekat saat aksi (wajah/tangan), latar dikaburkan kabut
  let foc = 0;
  if (!(X && X.zoom && X.xr > 0) && inp.dur >= 2.8 && (inp.seed * 7 + cast.length) % 5 !== 0) { const i = cast.findIndex(c => FACE_ACTS.has(c.act) || HAND_ACTS.has(c.act)); if (i >= 0 && !inp.lie.has(cast[i].act)) { const p = B.people[i]; const face = FACE_ACTS.has(cast[i].act);
      foc = ease(clamp01((inp.lt - inp.dur * .22) / .9)) * (1 - ease(clamp01((inp.lt - inp.dur + .7) / .6))); if (foc > 0) { const tp = face ? V.copy(p.headW).add(V2.set(0, -.05 * sizeOf(cast[i]), 0)) : V.copy(p.handW[reachHand[i] ?? 1]).lerp(p.headW, .3);
        tx = lerp(tx, tp.x, foc); ty = lerp(ty, tp.y, foc); tz = lerp(tz, tp.z * .5, foc); dd = lerp(dd, d * (vert ? .5 : .55) * sizeOf(cast[i]), foc); pit = lerp(pit, .05, foc); } } }
  if (scene.fog instanceof THREE.Fog) { const f0 = (scene.userData.fog0 ??= {}) as { n?: number; f?: number }; if (f0.n == null) { f0.n = scene.fog.near; f0.f = scene.fog.far; } scene.fog.near = lerp(f0.n!, dd + .35, foc); scene.fog.far = lerp(f0.f!, dd + 3.4, foc); }
  if (X && X.zoom && X.xr > 0) { const p = B.people[X.who]; const o = B.organs[X.who].get(X.organ); if (o) { o.g.getWorldPosition(V); const k = ease(clamp01((t - X.xa - .3) / 1.4)); const side = wx[X.who] > 0 ? -1 : 1;
      tx = lerp(tx, V.x + side * (vert ? .11 : .2), k); ty = lerp(ty, V.y + (vert ? .04 : .02), k); tz = lerp(0, V.z, k); dd = lerp(dd, vert ? 1.95 : 1.7, k); ya = lerp(ya, side * -.35 + Math.sin(t * .4) * .12, k); pit = lerp(pit, .06, k);
      // hologram
      if (B.holo) { const hg = B.holo.g; hg.visible = k > .05; const hs = Math.min(.15, (ANAT[X.organ]?.[2] ?? .04) * 2.3); hg.position.set(V.x + side * (vert ? .27 : .36), V.y + .03, V.z + .05); hg.scale.setScalar(hs * ease(clamp01((t - X.xa - .9) / .7)));
        B.holo.o.g.rotation.set(.15, t * 1.1, 0); setOrganLook(B.holo.o, organColor(X.organ, X.state, X.sk), .45 + .2 * Math.sin(t * 4), 1); B.holo.ring.rotation.z = t; if (X.organ === 'heart') B.holo.o.g.scale.setScalar(1 + beatAt(t, bpmOf('heart', X.state, X.sk)) * .1); }
      void p; } }
  else if (B.holo) B.holo.g.visible = false;
  cam.position.set(tx + Math.sin(ya) * dd, ty + Math.sin(pit) * dd + .05, tz + Math.cos(ya) * dd); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  if (!blit(g, scene, cam, W, H)) return null;
  // proyeksi untuk lapisan 2D
  return B.people.map((p, i) => { const pr = (v: THREE.Vector3) => project(v, cam, W, H); const hd = pr(p.headW); const mo = pr(p.mouthW); const ha = pr(p.handW[1]); const ft = pr(p.root.getWorldPosition(V));
    const top = pr(V.copy(p.headW).add(V2.set(0, .14 * sizeOf(cast[i]), 0))); const hh = Math.abs(ft[1] - top[1]) * 1.05;
    const out: H3Fig = { head: [hd[0], hd[1]], mouth: [mo[0], mo[1]], hand: [ha[0], ha[1]], top: top[1], x: ft[0], y: ft[1], h: Math.max(10, hh), organs: {} };
    B!.organs[i].forEach((o, id) => { o.g.getWorldPosition(V); const q = pr(V); const r = pr(V.clone().add(V2.set((ANAT[id]?.[2] ?? .04) * sizeOf(cast[i]), 0, 0))); out.organs[id] = [q[0], q[1], Math.abs(r[0] - q[0])]; });
    if (X && X.who === i) out.organ = out.organs[X.organ]; return out; });
}
export function clear3D() { for (const b of CACHE.values()) disposeTree(b.scene); CACHE.clear(); ORDER.length = 0; }
void BACK;
