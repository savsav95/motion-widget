/**
 * 3D Sinematik — perakitan dunia utuh: satu jalan (jenis jalan) + deretan kavling bangunan (fasad + rantai ruangan).
 * Semua tempat punya koordinat tetap, jadi kamera & tokoh bisa berpindah tempat dalam satu shot tanpa potongan.
 * Sumbu: x = sepanjang jalan, z+ = ke arah jalan (depan bangunan di z=0), y = atas. Lantai dalam & trotoar y=0, aspal y=-.12.
 */
import { THREE, Env, makeEnv, mat, texMat, T, box, group, rng, pick, hashStr, floorPlane } from './kit';
import { FURN, finalizeLamps, FO } from './furniture';
import { BUILDINGS, BuildingDef, RoomSpec, RoomCtx, SpotDef, SpotAct, LotCtx } from './buildings';
import { STREETS, StreetDef } from './streets';

export interface Spot { id: string; place: string; p: THREE.Vector3; face: number; act: SpotAct; seat?: number; npc?: string }
export interface Place { id: string; name: string; kind: 'in' | 'out'; min: THREE.Vector3; max: THREE.Vector3; spots: Record<string, Spot>; words: string[]; lot?: string; type?: string; h: number }
export interface Door { a: string; b: string; p: THREE.Vector3; n: THREE.Vector3; w: number; kind: 'swing' | 'open' | 'lift' | 'glass' | 'slide'; leaves: { o: THREE.Object3D; dir: number; slide?: number; x0: number }[] }
export interface Lot { id: string; type: string; x: number; w: number; def: BuildingDef; interior: boolean; sign: string; doorX: number; rooms: string[] }
export interface Mover { o: THREE.Object3D; z: number; speed: number; off: number; span: number; dir: number; wheels?: THREE.Object3D[] }
export interface World extends Env {
  places: Record<string, Place>; doors: Door[]; obst: THREE.Box3[]; out: string; lots: Lot[]; movers: Mover[]; street: StreetDef; spin: THREE.Object3D[];
  /** kotak bangunan (kamera luar tidak boleh masuk) */ solids: THREE.Box3[];
  /** perabot bernama per ruangan (untuk membingkai benda yang disebut) */ items: { name: string; o: THREE.Object3D; place: string }[];
}
export interface LotSpec { type: string; sign?: string; interior?: boolean; id?: string; col?: string }
export interface WorldSpec { street: string; lots: LotSpec[]; opp?: string[]; seed?: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export function addObst(W: World, o: THREE.Object3D, pad = .04) { o.updateWorldMatrix(true, true); const b = new THREE.Box3(); o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; let k: THREE.Object3D | null = q; while (k && k !== o) { if (k.userData.noObst) return; k = k.parent; } b.expandByObject(m); }); if (b.isEmpty() || b.max.y - b.min.y < .02) return; b.expandByScalar(pad); W.obst.push(b); }

/** dinding (kotak) sepanjang x di z tertentu, berlubang pintu */
export function wallX(par: THREE.Object3D, m: THREE.Material, x0: number, x1: number, z: number, h: number, holes: { x: number; w: number; h: number }[], th = .08) {
  let a = x0; const hs = holes.filter(q => q.x - q.w / 2 > x0 - .01 && q.x + q.w / 2 < x1 + .01).sort((p, q) => p.x - q.x);
  for (const q of hs) { if (q.x - q.w / 2 - a > .01) box(m, [q.x - q.w / 2 - a, h, th], [(a + q.x - q.w / 2) / 2, h / 2, z], par); box(m, [q.w, h - q.h, th], [q.x, q.h + (h - q.h) / 2, z], par); a = q.x + q.w / 2; }
  if (x1 - a > .01) box(m, [x1 - a, h, th], [(a + x1) / 2, h / 2, z], par);
}
function wallZ(par: THREE.Object3D, m: THREE.Material, z0: number, z1: number, x: number, h: number, th = .08) { box(m, [th, h, Math.abs(z1 - z0)], [x, h / 2, (z0 + z1) / 2], par); }

/** satu ruangan di kavling */
function buildRoom(W: World, lot: Lot, spec: RoomSpec, zf: number, last: boolean, R: () => number): Place {
  const w = lot.w - .2, d = spec.d, h = spec.h ?? lot.def.h ?? 1.9; const g = group(W.scene, lot.x, 0, zf);
  const wallM = texMat(T.plaster(spec.wall ?? '#f2efe8'), .95); const band = mat(spec.wall2 ?? '#d8d0c0', .8);
  floorPlane(spec.floor ? spec.floor() : texMat(T.tile(), .4), w, d, 0, .003, -d / 2, g).receiveShadow = true;
  if (!spec.open && !spec.noCeil) { box(mat(spec.ceil ?? '#f4f1ea', .9), [w + .1, .06, d], [0, h + .03, -d / 2], g); box(mat('#8a7a6a', .9), [w + .3, .08, d + .1], [0, h + .12, -d / 2], g); }
  const holes = last ? [] : [{ x: spec.door ?? 0, w: spec.doorKind === 'lift' ? .9 : .72, h: spec.doorKind === 'lift' ? 1.3 : 1.4 }];
  if (!spec.open) {
    for (const s of [-1, 1]) { wallZ(g, wallM, 0, -d, s * (w / 2 + .04), h); box(band, [.01, .32, d], [s * (w / 2 - .005), .16, -d / 2], g); box(mat('#6a5a4a'), [.02, .05, d], [s * (w / 2 - .01), .025, -d / 2], g); }
    wallX(g, wallM, -w / 2, w / 2, -d - .04, h, holes);
    for (const [a, b] of (holes.length ? [[-w / 2, holes[0].x - holes[0].w / 2], [holes[0].x + holes[0].w / 2, w / 2]] : [[-w / 2, w / 2]])) if (b - a > .02) box(band, [b - a, .32, .01], [(a + b) / 2, .16, -d + .005], g);
    if (holes.length && spec.doorKind !== 'lift') { const hx = holes[0].x; box('#6a4a30', [.8, .06, .12], [hx, 1.43, -d - .04], g); for (const s of [-1, 1]) box('#6a4a30', [.05, 1.4, .12], [hx + s * .385, .7, -d - .04], g); }
  }
  const spots: Record<string, SpotDef> = {}; const obst: THREE.Object3D[] = []; const its: { name: string; o: THREE.Object3D }[] = [];
  const ctx: RoomCtx = { g, E: W, w, d, h, R, sign: lot.sign, obst, spots,
    put(name, x, z, ry = 0, o: FO = {}) { const q = group(g, x, 0, z, ry); const f = FURN[name]; if (f) { f(q, W, o); its.push({ name, o: q }); if (!/rug|ceiling|prayer|zebra/.test(name)) obst.push(q); } return q; },
    wall(name, side, u, o: FO = {}, gap = .02) { const q = new THREE.Group(); g.add(q); const f = FURN[name]; const [fw, fd] = f ? f(q, W, o) : [.3, .3]; its.push({ name, o: q });
      if (side === 'back') q.position.set(u * Math.max(0, w / 2 - fw / 2 - .05), 0, -d + fd / 2 + gap);
      else if (side === 'front') { q.position.set(u * Math.max(0, w / 2 - fw / 2 - .05), 0, -fd / 2 - gap); q.rotation.y = Math.PI; }
      else { const s = side === 'left' ? -1 : 1; q.position.set(s * (w / 2 - fd / 2 - gap), 0, -d / 2 + u * Math.max(0, d / 2 - fw / 2 - .05)); q.rotation.y = -s * Math.PI / 2; }
      if (!/frame|clock|window|menu|screen|whiteboard|mirror|rug/.test(name)) obst.push(q); return q; },
    spot(id, x, z, face, act = 'stand', extra = {}) { spots[id] = { x, z, face, act, ...extra }; } };
  spec.furnish(ctx);
  if (spec.doorKind === 'lift' && !last) FURN.lift(group(g, spec.door ?? 0, 0, -d + .07), W, {});
  for (const o of obst) addObst(W, o);
  const id = lot.id + '/' + spec.id; const pl: Place = { id, name: spec.name, kind: spec.open && !spec.h ? 'out' : 'in', min: V(lot.x - w / 2 + .14, .22, zf - d + .14), max: V(lot.x + w / 2 - .14, h - .12, zf - .12), spots: {}, words: spec.words, lot: lot.id, type: lot.type, h }; for (const it of its) W.items.push({ ...it, place: id });
  if (spec.open) { pl.min.y = .3; pl.max.y = spec.h ? spec.h - .15 : 4; if (zf === 0) pl.max.z = zf + .5; }
  for (const [k, s] of Object.entries(spots)) pl.spots[k] = { id: k, place: id, p: V(lot.x + s.x, 0, zf + s.z), face: s.face, act: s.act ?? 'stand', seat: s.seat, npc: s.npc };
  return pl;
}

/** pasang satu kavling: fasad + ruangan + pintu masuk */
function buildLot(W: World, lot: Lot, R: () => number, col: string) {
  const def = lot.def; const g = group(W.scene, lot.x, 0, 0); const leaves: Door['leaves'] = [];
  const lc: LotCtx = { g, E: W, w: lot.w, sign: lot.sign, signCol: def.signCol ?? '#1c2a44', col, R, interior: lot.interior, doorX: lot.doorX, leafOut: (o, _x0, dir) => leaves.push({ o, dir, slide: o.userData.slide, x0: o.position.x }) };
  def.facade(lc);
  const open0 = !!def.rooms[0].open;
  // hiasan depan berbeda tiap kavling (pot, tanaman, tempat sampah, motor parkir, spanduk) — RNG sendiri agar tata letak dunia tetap
  if (!open0 && lot.w >= 3 && W.street.front != null) { const Rd = rng(hashStr(lot.id + lot.type) + 5); const n = Rd() < .8 ? 1 + (Rd() < .45 ? 1 : 0) : 0; const used: number[] = [];
    for (let k = 0; k < n; k++) { const side = Rd() > .5 ? 1 : -1; const x = side * (lot.w / 2 - .42); if (Math.abs(x - lot.doorX) < 1 || used.includes(side)) continue; used.push(side);
      const nm = pick(Rd, ['flower-pot', 'flower-pot', 'planter', 'trash', 'parking-bikes', 'banner'] as const); const gg = group(g, x, 0, nm === 'banner' ? .2 : .38, nm === 'parking-bikes' ? Math.PI / 2 : 0); (FURN as any)[nm]?.(gg, W, { col: pick(Rd, ['#c83a3a', '#2a6ac8', '#e8a030', '#2a8a4a']) }); if (nm !== 'banner') addObst(W, gg); } }
  const depth = lot.interior ? def.rooms.reduce((s, r) => s + r.d, 0) : 5;
  if (!lot.interior && !open0) box(mat('#8a7a6a', .9), [lot.w - .12, (def.h ?? 1.9) + .05, depth - .3], [0, ((def.h ?? 1.9) + .05) / 2, -depth / 2 - .1], g);
  const allOpen = def.rooms.every(r => r.open); W.solids.push(allOpen && lot.interior ? new THREE.Box3(V(lot.x - lot.w / 2, -1, -depth - 1.2), V(lot.x + lot.w / 2, 30, -depth - .1)) : new THREE.Box3(V(lot.x - lot.w / 2, -1, -depth - .2), V(lot.x + lot.w / 2, 30, open0 ? -4.6 : .02)));
  if (!lot.interior) return;
  let zf = 0; const rs = def.rooms; let prev = W.out;
  rs.forEach((spec, i) => {
    const pl = buildRoom(W, lot, spec, zf, i === rs.length - 1, R); W.places[pl.id] = pl; lot.rooms.push(pl.id);
    if (i === 0) W.doors.push({ a: W.out, b: pl.id, p: V(lot.x + lot.doorX, 0, open0 ? .3 : 0), n: V(0, 0, -1), w: open0 ? 3 : .9, kind: open0 ? 'open' : leaves.some(l => l.slide) ? 'slide' : def.glassFront ? 'glass' : 'swing', leaves });
    else { const ps = rs[i - 1]; W.doors.push({ a: prev, b: pl.id, p: V(lot.x + (ps.door ?? 0), 0, zf), n: V(0, 0, -1), w: .7, kind: ps.doorKind === 'lift' ? 'lift' : 'open', leaves: [] }); }
    prev = pl.id; zf -= spec.d;
  });
  for (const d of W.doors) if (d.kind === 'lift' && !d.leaves.length) W.scene.traverse(o => { if (/^liftdoor/.test(o.name)) { const wp = new THREE.Vector3(); o.getWorldPosition(wp); if (Math.abs(wp.x - d.p.x) < .5 && Math.abs(wp.z - d.p.z) < .5) { const r = o.name.endsWith('R'); d.leaves.push({ o, dir: r ? 1 : -1, slide: (r ? 1 : -1) * .3, x0: o.position.x }); } } });
}

/** bangun dunia dari resep */
export function buildWorld(spec: WorldSpec): World {
  const E = makeEnv(); const W = E as World; Object.assign(W, { places: {}, doors: [], obst: [], lots: [], movers: [], spin: [], solids: [], items: [], out: 'jalan' });
  const R = rng(spec.seed ?? hashStr(JSON.stringify(spec))); const st = STREETS[spec.street] ?? STREETS.kota; W.street = st;
  const lots = spec.lots.filter(l => BUILDINGS[l.type]); const widths = lots.map(l => BUILDINGS[l.type].w); const gap = st.gap ?? 0;
  const total = widths.reduce((s, w) => s + w, 0) + gap * Math.max(0, lots.length - 1);
  const mainI = Math.max(0, lots.findIndex(l => l.interior)); let before = 0; for (let i = 0; i < mainI; i++) before += widths[i] + gap;
  let x = -(before + widths[mainI] / 2); const used = new Map<string, number>();
  lots.forEach((l, i) => { const def = BUILDINGS[l.type]; const n = (used.get(l.type) ?? 0) + 1; used.set(l.type, n); const id = l.id ?? (n > 1 ? l.type + n : l.type);
    const lot: Lot = { id, type: l.type, x: x + widths[i] / 2, w: widths[i], def, interior: !!l.interior, sign: (l.sign ?? def.sign ?? def.name).toUpperCase(), doorX: def.doorX ?? 0, rooms: [] };
    W.lots.push(lot); buildLot(W, lot, R, l.col ?? pick(R, def.cols ?? ['#e8dcc8'])); x += widths[i] + gap; });
  const xmin = Math.min(...W.lots.map(l => l.x - l.w / 2)), xmax = Math.max(...W.lots.map(l => l.x + l.w / 2));
  const L = Math.max(Math.max(-xmin, xmax) + 10, 26);
  st.build(W, { L, R, xmin, xmax, opp: spec.opp });
  W.places[W.out] = { id: W.out, name: st.name, kind: 'out', min: V(xmin - 3, .25, st.walk[0]), max: V(xmax + 3, st.camY ?? 7, st.walk[1]), spots: {}, words: st.words, h: 8 };
  const S = W.places[W.out].spots;
  for (const lot of W.lots) { const dz = lot.def.rooms[0].open ? 1.0 : (st.front ?? 1.0); S[lot.id + '/depan'] = { id: lot.id + '/depan', place: W.out, p: V(lot.x + lot.doorX + .35, 0, dz), face: 0, act: 'look' }; }
  for (const [k, sp] of Object.entries(st.spots)) S[k] = { id: k, place: W.out, p: V(sp.x, sp.y ?? 0, sp.z), face: sp.face, act: sp.act ?? 'stand', seat: sp.seat };
  finalizeLamps(W, W.scene);
  W.scene.traverse(o => { if (o.name === 'spin') W.spin.push(o); });
  return W;
}

/** pintu & kendaraan bergerak pada waktu t (deterministik: dihitung dari posisi tokoh-tokoh saat itu) */
export function animateWorld(W: World, t: number, people: THREE.Vector3[]) {
  for (const d of W.doors) { if (!d.leaves.length) continue; let k = 0; for (const p of people) { const q = Math.hypot(p.x - d.p.x, p.z - d.p.z); k = Math.max(k, 1 - Math.min(1, Math.max(0, (q - .55) / .75))); } k = k * k * (3 - 2 * k);
    for (const l of d.leaves) { if (l.slide != null) l.o.position.x = l.x0 + l.slide * k; else l.o.rotation.y = l.dir * 1.45 * k; } }
  for (const m of W.movers) { const u = ((m.off + m.speed * t) % m.span + m.span) % m.span; m.o.position.x = m.dir > 0 ? -m.span / 2 + u : m.span / 2 - u; if (m.wheels) for (const w of m.wheels) w.rotation.x = m.speed * t * 6; }
  for (const s of W.spin) s.rotation.z = -t * 14;
}

/** jalur antar tempat lewat pintu (BFS): titik-titik dunia */
export function route(W: World, fromPlace: string, from: THREE.Vector3, toPlace: string, to: THREE.Vector3): { pts: THREE.Vector3[]; doors: Door[] } {
  if (fromPlace === toPlace) return { pts: navPath(W, fromPlace, from, to), doors: [] };
  const prev = new Map<string, { d: Door; from: string }>(); const q = [fromPlace]; const seen = new Set(q);
  while (q.length) { const c = q.shift()!; if (c === toPlace) break; for (const d of W.doors) { const nx = d.a === c ? d.b : d.b === c ? d.a : null; if (!nx || seen.has(nx)) continue; seen.add(nx); prev.set(nx, { d, from: c }); q.push(nx); } }
  if (!prev.has(toPlace)) return { pts: [from.clone(), to.clone()], doors: [] };
  const chain: { d: Door; dir: number }[] = []; let c = toPlace; while (c !== fromPlace) { const p = prev.get(c)!; chain.unshift({ d: p.d, dir: p.d.a === p.from ? 1 : -1 }); c = p.from; }
  const pts = [from.clone()];
  for (const { d, dir } of chain) { const n = d.n.clone().multiplyScalar(dir); pts.push(d.p.clone().addScaledVector(n, -.5)); pts.push(d.p.clone().addScaledVector(n, .5)); }
  pts.push(to.clone());
  // tiap potongan di dalam satu tempat dicari jalannya (menghindari perabot)
  const out: THREE.Vector3[] = [pts[0]]; const placesSeq = [fromPlace, ...chain.map(c2 => (c2.dir > 0 ? c2.d.b : c2.d.a))];
  for (let k = 0; k < placesSeq.length; k++) { const a = pts[k * 2], b = pts[k * 2 + 1]; const seg = navPath(W, placesSeq[k], a, b); out.push(...seg.slice(1)); if (k < placesSeq.length - 1) out.push(pts[k * 2 + 2]); }
  return { pts: out, doors: chain.map(c2 => c2.d) };
}
/** pencari jalan A* di lantai satu tempat (menghindari perabot), hasil dihaluskan */
const NAV = new WeakMap<World, Map<string, { x0: number; z0: number; nx: number; nz: number; cs: number; bl: Uint8Array }>>();
export function navPath(W: World, place: string, from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] {
  const pl = W.places[place]; const cs = .12; const out = place === W.out;
  const x0 = out ? Math.min(from.x, to.x) - 4 : pl.min.x - .06, x1 = out ? Math.max(from.x, to.x) + 4 : pl.max.x + .06, z0 = out ? Math.max(.3, pl.min.z) : pl.min.z - .06, z1 = out ? Math.min(pl.max.z, Math.max(from.z, to.z) + 3) : pl.max.z + .14;
  const key = out ? '' : place; let m = NAV.get(W); if (!m) { m = new Map(); NAV.set(W, m); }
  let gr = key ? m.get(key) : undefined;
  if (!gr) { const nx = Math.max(2, Math.ceil((x1 - x0) / cs)), nz = Math.max(2, Math.ceil((z1 - z0) / cs)); const bl = new Uint8Array(nx * nz);
    for (const b of W.obst) { if (b.min.y > .55) continue; const r = .17; const ia = Math.floor((b.min.x - r - x0) / cs), ib = Math.ceil((b.max.x + r - x0) / cs), ja = Math.floor((b.min.z - r - z0) / cs), jb = Math.ceil((b.max.z + r - z0) / cs);
      for (let i = Math.max(0, ia); i < Math.min(nx, ib); i++) for (let j = Math.max(0, ja); j < Math.min(nz, jb); j++) bl[j * nx + i] = 1; }
    gr = { x0, z0, nx, nz, cs, bl }; if (key) m.set(key, gr); }
  const { nx, nz, bl } = gr; const gx0 = gr.x0, gz0 = gr.z0;
  const ci = (p: THREE.Vector3) => [Math.min(nx - 1, Math.max(0, Math.round((p.x - gx0) / cs))), Math.min(nz - 1, Math.max(0, Math.round((p.z - gz0) / cs)))];
  const [si, sj] = ci(from), [ti, tj] = ci(to); const free = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < nz && (!bl[j * nx + i] || (Math.abs(i - si) + Math.abs(j - sj) < 3) || (Math.abs(i - ti) + Math.abs(j - tj) < 3));
  const N = nx * nz; const g = new Float32Array(N).fill(1e9); const par = new Int32Array(N).fill(-1); const open: number[] = []; const s0 = sj * nx + si, goal = tj * nx + ti; g[s0] = 0; open.push(s0);
  const h = (k: number) => Math.hypot((k % nx) - ti, Math.floor(k / nx) - tj); const closed = new Uint8Array(N); let it = 0;
  while (open.length && it++ < 20000) { let bi = 0; for (let q = 1; q < open.length; q++) if (g[open[q]] + h(open[q]) < g[open[bi]] + h(open[bi])) bi = q; const c = open.splice(bi, 1)[0]; if (c === goal) break; if (closed[c]) continue; closed[c] = 1;
    const ci2 = c % nx, cj = Math.floor(c / nx); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const ni = ci2 + di, nj = cj + dj; if (!free(ni, nj)) continue; if (di && dj && (!free(ci2 + di, cj) || !free(ci2, cj + dj))) continue; const k = nj * nx + ni; const ng = g[c] + (di && dj ? 1.414 : 1); if (ng < g[k]) { g[k] = ng; par[k] = c; open.push(k); } } }
  if (par[goal] < 0 && goal !== s0) return [from.clone(), to.clone()];
  const cells: number[] = []; for (let k = goal; k >= 0 && k !== s0; k = par[k]) cells.unshift(k); cells.unshift(s0);
  const P = (k: number) => new THREE.Vector3(gx0 + (k % nx) * cs, 0, gz0 + Math.floor(k / nx) * cs);
  const los = (a: number, b: number) => { const ax = a % nx, az = Math.floor(a / nx), bx = b % nx, bz = Math.floor(b / nx); const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2); for (let q = 0; q <= n; q++) { const i = Math.round(ax + (bx - ax) * q / n), j = Math.round(az + (bz - az) * q / n); if (!free(i, j)) return false; } return true; };
  const pts = [from.clone()]; let a = 0; while (a < cells.length - 1) { let b = cells.length - 1; while (b > a + 1 && !los(cells[a], cells[b])) b--; if (b < cells.length - 1) pts.push(P(cells[b]).setY(from.y)); a = b; }
  pts.push(to.clone()); return pts;
}
/** tempat yang memuat titik p */
export function placeAt(W: World, p: THREE.Vector3): string {
  for (const pl of Object.values(W.places)) { if (pl.id === W.out) continue; if (p.x >= pl.min.x - .16 && p.x <= pl.max.x + .16 && p.z >= pl.min.z - .16 && p.z <= pl.max.z + .14) return pl.id; }
  return W.out;
}
