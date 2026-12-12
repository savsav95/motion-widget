/**
 * Latar 3D (ruangan & luar ruang) dari bentuk dasar. Lantai di y=0, dinding belakang di z=-BACK.
 * Satuan: tinggi orang dewasa ±1.
 */
import { THREE, G, part, toon, basic, canvasTex, rimify } from './core';
const rimifyT = (c: string) => rimify(new THREE.MeshToonMaterial({ color: c, side: THREE.DoubleSide }));

export interface RoomCols { wall: string; wall2: string; floor: string; accent: string; sky?: string }
export const BACK = 1.15;
const P = (g: THREE.BufferGeometry, c: string, s: [number, number, number], p: [number, number, number], parent: THREE.Object3D, ow = .0045, r?: [number, number, number]) => { const m = part(g, c, ow); m.scale.set(...s); m.position.set(...p); if (r) m.rotation.set(...r); m.receiveShadow = true; parent.add(m); return m; };
const box = (c: string, s: [number, number, number], p: [number, number, number], par: THREE.Object3D, r?: [number, number, number], ow = .0045) => P(G.rbox(.12), c, s, p, par, ow, r);

function floorTex(kind: 'wood' | 'tile' | 'grass' | 'road' | 'plain', base: string) {
  return canvasTex('floor-' + kind + base, 512, 512, g => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    const c = new THREE.Color(base); const dk = `rgba(${Math.round(c.r * 120)},${Math.round(c.g * 120)},${Math.round(c.b * 120)},.35)`;
    g.strokeStyle = dk; g.lineWidth = 3;
    if (kind === 'wood') for (let y = 0; y < 512; y += 64) for (let x = (y / 64 % 2) * 120 - 240; x < 512; x += 240) { const v = ((x * 7 + y * 13) % 5 - 2) * 6; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 240 : 0},${v > 0 ? 220 : 0},${Math.abs(v) / 90})`; g.fillRect(x, y, 240, 64); }
    if (kind === 'wood') for (let y = 0; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); for (let x = (y / 64 % 2) * 120; x < 512; x += 240) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); } }
    if (kind === 'tile') for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
    if (kind === 'grass') for (let k = 0; k < 900; k++) { g.fillStyle = k % 2 ? 'rgba(40,120,40,.18)' : 'rgba(255,255,255,.08)'; const x = (k * 97) % 512, y = (k * 211) % 512; g.fillRect(x, y, 3, 9); }
    if (kind === 'road') { g.fillStyle = 'rgba(255,255,255,.7)'; for (let x = 20; x < 512; x += 128) g.fillRect(x, 250, 70, 12); }
  });
}
function plane(col: string, w: number, h: number, tex?: THREE.Texture, rep = 1) {
  const m = new THREE.MeshToonMaterial({ color: tex ? '#ffffff' : col, map: tex ?? null }); if (tex) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rep * w / 2, rep * h / 2); }
  const x = new THREE.Mesh(G.plane(), m); x.scale.set(w, h, 1); x.receiveShadow = true; return x;
}
function windowAt(par: THREE.Object3D, x: number, y: number, w: number, h: number, night: boolean, z = -BACK + .01) {
  const fr = box('#ffffff', [w + .06, h + .06, .04], [x, y, z + .02], par); void fr;
  box('#ffffff', [w + .14, .035, .09], [x, y - h / 2 - .03, z + .05], par);
  const sk = canvasTex('sky' + (night ? 'n' : 'd'), 64, 128, q => { const gr = q.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, night ? '#0f1838' : '#7cc4ff'); gr.addColorStop(1, night ? '#2d3d78' : '#d8f0ff'); q.fillStyle = gr; q.fillRect(0, 0, 64, 128); });
  const pane = new THREE.Mesh(G.plane(), new THREE.MeshBasicMaterial({ map: sk })); pane.scale.set(w, h, 1); pane.position.set(x, y, z + .05); par.add(pane);
  if (night) { const moon = new THREE.Mesh(G.circle(), basic('#fff3b0')); moon.scale.setScalar(h * .12); moon.position.set(x + w * .22, y + h * .2, z + .06); par.add(moon); }
  else { const sun = new THREE.Mesh(G.circle(), basic('#fff6c8')); sun.scale.setScalar(h * .1); sun.position.set(x + w * .25, y + h * .22, z + .06); par.add(sun); }
  box('#ffffff', [.02, h, .02], [x, y, z + .07], par, undefined, 0); box('#ffffff', [w, .02, .02], [x, y, z + .07], par, undefined, 0);
}
function plant(par: THREE.Object3D, x: number, z: number, s = 1) { P(G.cyl(), '#c8724a', [.07 * s, .12 * s, .07 * s], [x, .06 * s, z], par); for (let k = 0; k < 5; k++) P(G.sphere(), k % 2 ? '#4fb35a' : '#3c9a4a', [.07 * s, .1 * s, .07 * s], [x + Math.cos(k * 1.3) * .05 * s, .2 * s + (k % 3) * .04 * s, z + Math.sin(k * 1.3) * .04 * s], par); }
function lamp(par: THREE.Object3D, x: number, y: number, z: number, on = false) { P(G.cyl(), '#5a4a40', [.012, .2, .012], [x, y + .1, z], par); P(G.cone(), on ? '#fff1a8' : '#f4d58a', [.07, .08, .07], [x, y + .23, z], par); }
function tree(par: THREE.Object3D, x: number, z: number, s = 1) { P(G.cyl(), '#8a5a3a', [.05 * s, .5 * s, .05 * s], [x, .25 * s, z], par); for (let k = 0; k < 4; k++) P(G.sphere(), k % 2 ? '#5cbf5a' : '#48a84e', [.22 * s, .2 * s, .2 * s], [x + Math.cos(k * 1.7) * .1 * s, .62 * s + (k % 2) * .1 * s, z + Math.sin(k * 1.7) * .08 * s], par); }
function sofa(par: THREE.Object3D, x: number, z: number, c: string) { box(c, [.9, .2, .35], [x, .14, z], par); box(c, [.9, .28, .1], [x, .32, z - .14], par); box(c, [.1, .22, .35], [x - .45, .22, z], par); box(c, [.1, .22, .35], [x + .45, .22, z], par); }
function bed(par: THREE.Object3D, x: number, z: number, blanket: string, w = 1.1) { box('#c8904a', [w, .2, .62], [x, .1, z], par); box('#ffffff', [w * .96, .1, .58], [x, .24, z], par); box(blanket, [w * .6, .06, .6], [x + w * .17, .3, z], par); box('#ffffff', [.22, .07, .3], [x - w * .36, .31, z], par); box('#a8743a', [.06, .45, .62], [x - w / 2, .3, z], par); }
function shelf(par: THREE.Object3D, x: number, y: number, z: number, cols: string[]) { box('#c8904a', [.5, .03, .15], [x, y, z], par); cols.forEach((c, k) => P(G.cyl(), c, [.03, .08 + (k % 2) * .03, .03], [x - .18 + k * .09, y + .06, z], par)); }
function table(par: THREE.Object3D, x: number, z: number, w = .6, h = .38, c = '#c8904a') { box(c, [w, .04, .35], [x, h, z], par); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(G.cyl(), '#a8743a', [.018, h, .018], [x + sx * (w / 2 - .05), h / 2, z + sz * .13], par); }
function lightbox(par: THREE.Object3D, x: number, y: number) { box('#20262e', [.36, .44, .03], [x, y, -BACK + .02], par); const t = canvasTex('xrayribs', 128, 160, g => { g.fillStyle = '#13181e'; g.fillRect(0, 0, 128, 160); g.strokeStyle = '#dfe9f2'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 15); g.lineTo(64, 150); g.stroke(); for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(64, 40 + k * 18, 44 - Math.abs(k - 2) * 3, 10, 0, Math.PI * .05, Math.PI * .95); g.stroke(); } });
  const p = new THREE.Mesh(G.plane(), new THREE.MeshBasicMaterial({ map: t })); p.scale.set(.32, .4, 1); p.position.set(x, y, -BACK + .04); par.add(p); }

function wallTex(base: string, low: string) {
  return canvasTex('wall-' + base + low, 64, 512, g => { const gr = g.createLinearGradient(0, 0, 0, 512); const c = new THREE.Color(base); const hi = c.clone().lerp(new THREE.Color('#ffffff'), .22);
    gr.addColorStop(0, '#' + hi.getHexString()); gr.addColorStop(.62, base); gr.addColorStop(.621, low); gr.addColorStop(1, '#' + new THREE.Color(low).multiplyScalar(.93).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, 316, 64, 6); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 322, 64, 3); });
}
const ART = ['#ff8a5c', '#5b7cfa', '#3cc47a', '#ffcc3d', '#ff6b9a', '#8a6ad8'];
function frame(par: THREE.Object3D, x: number, y: number, w: number, h: number, seed: number) {
  box('#ffffff', [w + .04, h + .04, .025], [x, y, -BACK + .015], par);
  const t = canvasTex('art' + seed, 128, 128, g => { g.fillStyle = '#fff7ea'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 3; k++) { g.fillStyle = ART[(seed + k) % ART.length]; g.beginPath(); if ((seed + k) % 2) g.arc(30 + k * 34, 50 + (k % 2) * 30, 26 - k * 4, 0, Math.PI * 2); else g.rect(18 + k * 30, 30 + k * 18, 46, 40); g.fill(); } });
  const p = new THREE.Mesh(G.plane(), new THREE.MeshBasicMaterial({ map: t })); p.scale.set(w, h, 1); p.position.set(x, y, -BACK + .03); par.add(p);
}
let CURT: THREE.BufferGeometry | null = null;
function curtGeo() { if (CURT) return CURT; const g = new THREE.PlaneGeometry(1, 1, 28, 2); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin((x + .5) * Math.PI * 7) * .05 * (1.2 - y * .4)); p.setX(i, x * (1 - (y < 0 ? 0 : 0))); } g.computeVertexNormals(); CURT = g; return g; }
function curtain(par: THREE.Object3D, x: number, y: number, w: number, h: number, col: string) {
  const m = rimifyT(col);
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(curtGeo(), m); c.scale.set(.2, h + .25, 1); c.position.set(x + sx * (w / 2 + .07), y - .05, -BACK + .07); c.castShadow = true; par.add(c); P(G.sphere(10), col, [.05, .03, .03], [x + sx * (w / 2 + .07), y - .02, -BACK + .1], par, .003); }
  P(G.cyl(10), '#8a6a4a', [.008, w + .5, .008], [x, y + h / 2 + .1, -BACK + .08], par, 0, [0, 0, Math.PI / 2]);
}
function rug(par: THREE.Object3D, x: number, z: number, w: number, d: number, col: string) {
  const t = canvasTex('rug' + col, 256, 256, g => { g.fillStyle = col; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 8; g.strokeRect(18, 18, 220, 220); g.lineWidth = 3; g.strokeRect(34, 34, 188, 188); g.fillStyle = 'rgba(255,255,255,.3)'; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.beginPath(); g.arc(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52, 11, 0, Math.PI * 2); g.fill(); } g.beginPath(); g.arc(128, 128, 16, 0, Math.PI * 2); g.fill(); });
  const m = new THREE.Mesh(roundBoxFlat(), new THREE.MeshToonMaterial({ map: t })); m.scale.set(w, d, 1); m.rotation.x = -Math.PI / 2; m.position.set(x, .004, z); m.receiveShadow = true; par.add(m);
}
let RRF: THREE.BufferGeometry | null = null;
function roundBoxFlat() { if (RRF) return RRF; const sh = new THREE.Shape(); const r = .12, w = .5, h = .5; sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h); sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
  const g = new THREE.ShapeGeometry(sh, 8); const uv = g.attributes.uv as THREE.BufferAttribute; const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + .5, p.getY(i) + .5); RRF = g; return g; }
const WOOD = '#d7a46a';
export function buildRoom(set: string, C: RoomCols): { g: THREE.Group; bg: string; outdoor: boolean; night: boolean } {
  const g = new THREE.Group(); const night = set === 'kamar-malam'; const outdoor = ['taman', 'lapangan', 'jalan', 'warung', 'sekolah', 'pasar'].includes(set);
  if (outdoor) {
    const sky = C.sky ?? '#bfe6ff';
    const ground = set === 'jalan' ? plane('#8a8f99', 14, 8, floorTex('road', '#7a7f8a'), .5) : set === 'lapangan' ? plane('#d46a4a', 14, 8) : plane('#8fd17a', 14, 8, floorTex('grass', '#8fd17a'), .6);
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 0); g.add(ground);
    const far = plane('#bfe6a8', 20, 3); far.position.set(0, 1.2, -4.5); g.add(far);
    const hill = P(G.sphere(), '#a6dc8c', [4, 1, 1.2], [-1.5, 0, -4], g, 0); void hill; P(G.sphere(), '#98d27c', [3.5, .8, 1.2], [2.5, 0, -4.2], g, 0);
    const cloud = (x: number, y: number) => { for (let k = 0; k < 3; k++) P(G.sphere(), '#ffffff', [.25, .14, .1], [x + k * .2 - .2, y + (k === 1 ? .06 : 0), -4.3], g, 0); }; cloud(-1, 2.3); cloud(1.4, 2.6);
    const sun = new THREE.Mesh(G.circle(), basic('#ffe680')); sun.scale.setScalar(.28); sun.position.set(1.8, 2.8, -4.4); g.add(sun);
    if (set === 'taman' || set === 'sekolah') { tree(g, -1.3, -1.6, 1.3); tree(g, 1.4, -1.9, 1.4); tree(g, 2.2, -1, 1.1); plant(g, -.9, -.6, 1.4);
      const path = plane('#e8d6a8', .8, 8); path.rotation.x = -Math.PI / 2; path.position.set(.2, .003, 0); g.add(path);
      box('#a8743a', [.6, .04, .16], [-1.1, .22, -.5], g); for (const sx of [-1, 1]) box('#5a4a40', [.04, .22, .14], [-1.1 + sx * .25, .11, -.5], g); }
    if (set === 'sekolah') { box('#f4e3c3', [3.6, 1.1, .6], [0, .55, -2.6], g); for (let k = 0; k < 5; k++) box('#7fb8e0', [.35, .3, .02], [-1.4 + k * .7, .65, -2.29], g); box('#c94a3a', [3.8, .12, .8], [0, 1.15, -2.6], g); P(G.cyl(), '#cccccc', [.015, 1.4, .015], [1.9, .7, -1.8], g); box('#e04040', [.3, .1, .01], [2.05, 1.32, -1.8], g, undefined, 0); box('#ffffff', [.3, .1, .01], [2.05, 1.22, -1.8], g, undefined, 0); }
    if (set === 'lapangan') { for (let k = 0; k < 4; k++) { const l = plane('#ffffff', 14, .03); l.rotation.x = -Math.PI / 2; l.position.set(0, .004, -.9 + k * .6); g.add(l); } tree(g, -2, -3, 1.6); tree(g, 2.3, -3.2, 1.6); }
    if (set === 'jalan') { const walk = plane('#c9c3b8', 14, 1); walk.rotation.x = -Math.PI / 2; walk.position.set(0, .01, -1.6); g.add(walk); for (let k = 0; k < 6; k++) { const h = 1.2 + (k * 37 % 5) * .25; box(['#e8c48a', '#b8c8d8', '#e8a8a0', '#c8d8b0'][k % 4], [.9, h, .6], [-2.6 + k * 1.05, h / 2, -2.6], g); for (let j = 0; j < 3; j++) box('#7fb8e0', [.18, .18, .02], [-2.8 + k * 1.05 + j * .2, h * .7, -2.29], g, undefined, 0); }
      for (const [x, c] of [[-1.2, '#e04848'], [1.6, '#3c7ae0']] as [number, string][]) { box(c, [.7, .22, .32], [x, .2, -2.0], g); box(c, [.4, .16, .3], [x - .05, .38, -2.0], g); for (const sx of [-1, 1]) P(G.cyl(), '#222', [.07, .05, .07], [x + sx * .22, .07, -1.84], g, .004, [Math.PI / 2, 0, 0]); } }
    if (set === 'warung' || set === 'pasar') { box('#c8904a', [1.6, .5, .45], [.4, .25, -1.3], g); box(set === 'pasar' ? '#3cae6a' : '#e04848', [1.8, .06, .7], [.4, 1.05, -1.25], g, [-.15, 0, 0]); for (const sx of [-1, 1]) P(G.cyl(), '#8a5a3a', [.025, 1, .025], [.4 + sx * .8, .5, -1.0], g);
      for (let k = 0; k < 7; k++) P(G.sphere(), ['#ff6b3d', '#ffcc3d', '#4fb35a', '#e04848'][k % 4], [.05, .05, .05], [-.15 + k * .17, .55, -1.25], g); if (set === 'warung') { box('#ffffff', [.5, .2, .02], [.4, .85, -1.52], g); } tree(g, -1.8, -2, 1.3); }
    return { g, bg: sky, outdoor, night };
  }
  // dalam ruang
  const floorKind: 'wood' | 'tile' = ['rs', 'lorong-rs', 'klinik', 'lab', 'apotek', 'kamar-mandi', 'dapur', 'gym'].includes(set) ? 'tile' : 'wood';
  const floor = plane(C.floor, 8, 5, floorTex(floorKind, C.floor), floorKind === 'tile' ? 1.4 : .9); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 1.2); g.add(floor);
  const wt = wallTex(C.wall, C.wall2); const wall = new THREE.Mesh(G.plane(), new THREE.MeshToonMaterial({ map: wt })); wall.scale.set(8, 3.2, 1); wall.position.set(0, 1.6, -BACK); wall.receiveShadow = true; g.add(wall);
  box('#ffffff', [8, .07, .03], [0, .035, -BACK + .02], g, undefined, 0);
  const side = plane(C.wall2, 4, 3.2); side.rotation.y = Math.PI / 2; side.position.set(-2.2, 1.6, .8); g.add(side); const side2 = side.clone(); side2.rotation.y = -Math.PI / 2; side2.position.x = 2.2; g.add(side2);
  const B = -BACK + .2;
  switch (set) {
    case 'studio': { g.remove(wall, side, side2); break; }
    case 'ruang-tamu': windowAt(g, -.75, 1.05, .7, .55, false); curtain(g, -.75, 1.05, .7, .55, '#f4b860'); frame(g, .55, 1.15, .32, .24, 1); frame(g, .98, 1.2, .2, .26, 3); rug(g, .1, -.15, 1.9, 1.1, '#e8a87c'); sofa(g, .55, B + .05, '#5b7cfa'); plant(g, 1.25, B, 1.3); table(g, -.2, B + .45, .5, .2); lamp(g, -1.25, 0, B, false); break;
    case 'kamar': case 'kamar-malam': windowAt(g, -.6, 1.05, .6, .5, night); curtain(g, -.6, 1.05, .6, .5, night ? '#5a5aa8' : '#ff9fb8'); frame(g, .6, 1.2, .3, .22, 2); rug(g, -.2, .1, 1.2, .8, night ? '#6a6ab8' : '#a8d8ff'); bed(g, .55, B + .18, night ? '#7a6ad8' : '#8fb8ff'); box('#c8904a', [.25, .3, .25], [-.25, .15, B], g); lamp(g, -.25, .3, B, night); plant(g, -1.3, B, 1.2); break;
    case 'dapur': box('#f4f6f8', [2.6, .45, .4], [.2, .225, B], g); box('#8a8f99', [2.6, .04, .42], [.2, .47, B], g); box('#f4f6f8', [2.2, .35, .25], [.2, 1.25, -BACK + .14], g); box('#dfe9f2', [.4, .9, .4], [-1.25, .45, B], g); box('#2a2d33', [.4, .02, .3], [.6, .49, B], g); windowAt(g, .2, 1.0, .5, .3, false); P(G.cyl(), '#c94a3a', [.08, .08, .08], [.5, .54, B], g); break;
    case 'ruang-makan': table(g, .2, B + .3, 1.2, .38); for (const sx of [-1, 1]) box('#a8743a', [.25, .05, .25], [.2 + sx * .4, .24, B + .65], g); P(G.cone(), '#ffd35a', [.15, .12, .15], [.2, 1.6, B + .3], g); P(G.cyl(), '#444', [.005, .8, .005], [.2, 2.05, B + .3], g, 0); windowAt(g, -1, 1.1, .6, .5, false); break;
    case 'kantor': box('#ffffff', [.9, .04, .4], [.55, .4, B + .05], g); box('#2a2d33', [.35, .22, .02], [.55, .58, B - .05], g); box('#5cc8ff', [.32, .19, .01], [.55, .58, B - .03], g, undefined, 0); for (const sx of [-1, 1]) box('#8a8f99', [.03, .4, .35], [.55 + sx * .42, .2, B + .05], g); shelf(g, -.9, 1.05, -BACK + .1, ['#ff8a5c', '#5b7cfa', '#3cc47a', '#ffcc3d', '#b05a7a']); windowAt(g, -.9, 1.5, .6, .35, false); plant(g, 1.3, B, 1.3); break;
    case 'kelas': box('#2f5a4a', [1.6, .7, .03], [0, 1.15, -BACK + .02], g); box('#c8904a', [1.66, .76, .02], [0, 1.15, -BACK + .01], g, undefined, 0); for (const x of [-.9, .9]) { box('#c8904a', [.5, .04, .3], [x, .38, B + .5], g); } windowAt(g, 1.35, 1.2, .5, .5, false); break;
    case 'rs': case 'lorong-rs': box('#e8f1f8', [1.1, .1, .5], [.6, .45, B + .15], g); box('#cfd8e0', [.04, .5, .5], [.06, .55, B + .15], g); P(G.cyl(), '#c0c8d0', [.012, 1.2, .012], [1.3, .6, B], g); box('#e8f6ff', [.12, .18, .05], [1.3, 1.15, B], g); box('#20262e', [.35, .25, .05], [-.4, 1.2, -BACK + .05], g); box('#3cffa0', [.3, .02, .01], [-.4, 1.2, -BACK + .09], g, undefined, 0); box('#9fd8d0', [.8, 1.6, .02], [-1.3, .9, B - .1], g, undefined, 0); windowAt(g, .6, 1.35, .5, .35, false); break;
    case 'klinik': lightbox(g, -.9, 1.15); frame(g, 1.25, 1.25, .22, .3, 4); shelf(g, .7, 1.05, -BACK + .1, ['#ff8a3d', '#5cc8ff', '#ffffff', '#3cc47a', '#ff4d6a']); box('#ffffff', [.8, .04, .4], [.8, .4, B + .1], g); for (const sx of [-1, 1]) box('#cfd8e0', [.03, .4, .35], [.8 + sx * .37, .2, B + .1], g); plant(g, 1.45, B, 1.3); const c = new THREE.Mesh(G.circle(), basic('#3cc47a')); c.scale.setScalar(.09); c.position.set(.7, 1.5, -BACK + .03); g.add(c); box('#ffffff', [.1, .03, .01], [.7, 1.5, -BACK + .05], g, undefined, 0); box('#ffffff', [.03, .1, .01], [.7, 1.5, -BACK + .05], g, undefined, 0); break;
    case 'lab': box('#ffffff', [2.4, .45, .4], [0, .225, B], g); box('#20262e', [2.4, .04, .42], [0, .47, B], g); for (let k = 0; k < 5; k++) P(G.cone(), ['#5cc8ff', '#3cc47a', '#ff6b9a', '#ffcc3d', '#b88cff'][k], [.05, .12, .05], [-.8 + k * .4, .55, B], g); break;
    case 'apotek': for (let r = 0; r < 3; r++) shelf(g, 0, .7 + r * .35, -BACK + .1, ['#ff8a3d', '#5cc8ff', '#3cc47a', '#ff4d6a', '#ffcc3d', '#b88cff']); box('#ffffff', [1.8, .5, .35], [0, .25, B + .3], g); box('#3cc47a', [1.8, .06, .37], [0, .53, B + .3], g); break;
    case 'gym': box('#9fb8d8', [3, 1.2, .02], [0, .9, -BACK + .02], g, undefined, 0); for (let k = 0; k < 4; k++) { P(G.cyl(), '#2a2d33', [.05, .1, .05], [-1 + k * .22, .45, B], g, .004, [0, 0, Math.PI / 2]); } box('#2a2d33', [1, .04, .2], [-.7, .4, B], g); box('#3a3d48', [.5, .12, .9], [1.1, .06, B + .3], g); break;
    case 'kafe': box('#8a5a3a', [2, .5, .4], [.3, .25, B], g); box('#2f2a26', [2, .04, .42], [.3, .52, B], g); box('#2a2d33', [.6, .4, .02], [-.9, 1.3, -BACK + .02], g); for (let k = 0; k < 3; k++) { P(G.cone(), '#ffd35a', [.08, .08, .08], [-.4 + k * .6, 1.55, B + .2], g); P(G.cyl(), '#444', [.004, .6, .004], [-.4 + k * .6, 1.9, B + .2], g, 0); } break;
    case 'kamar-mandi': { const t = canvasTex('tilewall', 256, 256, q => { q.fillStyle = '#dff1f6'; q.fillRect(0, 0, 256, 256); q.strokeStyle = '#b8d8e0'; q.lineWidth = 4; for (let k = 0; k <= 256; k += 64) { q.beginPath(); q.moveTo(k, 0); q.lineTo(k, 256); q.moveTo(0, k); q.lineTo(256, k); q.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 3); (wall.material as THREE.MeshToonMaterial).map = t; (wall.material as THREE.MeshToonMaterial).color.set('#ffffff');
      box('#ffffff', [.45, .1, .32], [.7, .6, B], g); P(G.cyl(), '#cfd8e0', [.04, .6, .04], [.7, .3, B], g); box('#bfe6ff', [.4, .5, .02], [.7, 1.1, -BACK + .03], g); box('#ffffff', [1, .4, .5], [-.9, .2, B + .1], g); break; }
    default: windowAt(g, -.6, 1.05, .6, .5, false); curtain(g, -.6, 1.05, .6, .5, '#9fd0c0'); frame(g, .6, 1.2, .3, .22, 5); plant(g, 1.2, B, 1.3);
  }
  return { g, bg: night ? '#1a2240' : C.wall, outdoor, night };
}
export { toon };
