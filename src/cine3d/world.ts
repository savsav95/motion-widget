/**
 * 3D Sinematik — dunia utuh (bukan panggung per adegan).
 * Satu "blok kota": deretan ruko (salah satunya terbuka, ada ruang dalam), trotoar, jalan, deretan gedung seberang.
 * Semua tempat punya koordinat tetap, jadi kamera & tokoh bisa berpindah tempat dalam satu shot tanpa potongan.
 *
 * Sumbu: x = sepanjang jalan, z+ = ke arah jalan (depan ruko di z=0), y = atas. Satuan: tinggi orang ±1.05 (±1,6 m).
 */
import * as THREE from 'three';

// ---------------------------------------------------------------- bahan (PBR sederhana, tanpa garis tepi)
const MATS = new Map<string, THREE.MeshStandardMaterial>();
export function mat(col: string, rough = .75, metal = 0, emissive?: string, ei = 1): THREE.MeshStandardMaterial {
  const k = col + rough + metal + (emissive ?? '') + ei; let m = MATS.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal }); if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = ei; } MATS.set(k, m); }
  return m;
}
const TEX = new Map<string, THREE.CanvasTexture>();
export function tex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, rep?: [number, number]): THREE.CanvasTexture {
  let t = TEX.get(key); if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  TEX.set(key, t); return t;
}
function texMat(t: THREE.Texture, rough = .8, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) { return new THREE.MeshStandardMaterial({ map: t, roughness: rough, ...extra }); }
/** angka acak tetap (biar dunia sama tiap render) */
function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const BOX = new THREE.BoxGeometry(1, 1, 1); const CYL = new THREE.CylinderGeometry(1, 1, 1, 20); const SPH = new THREE.SphereGeometry(1, 24, 16); const PLN = new THREE.PlaneGeometry(1, 1);
function rbox(r = .08) { const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4); const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3(); const h = .5 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = new THREE.Vector3(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z))); const n = v.clone().sub(c); if (n.lengthSq() > 1e-9) n.normalize().multiplyScalar(r); v.copy(c).add(n); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g; }
const RBOX = rbox();
type V3 = [number, number, number];
function M(g: THREE.BufferGeometry, m: THREE.Material, s: V3, p: V3, par: THREE.Object3D, r?: V3, shadow = true): THREE.Mesh {
  const x = new THREE.Mesh(g, m); x.scale.set(...s); x.position.set(...p); if (r) x.rotation.set(...r); x.castShadow = shadow; x.receiveShadow = true; par.add(x); return x;
}
const box = (c: string | THREE.Material, s: V3, p: V3, par: THREE.Object3D, r?: V3) => M(BOX, typeof c === 'string' ? mat(c) : c, s, p, par, r);
const rb = (c: string | THREE.Material, s: V3, p: V3, par: THREE.Object3D, r?: V3) => M(RBOX, typeof c === 'string' ? mat(c) : c, s, p, par, r);
const cyl = (c: string | THREE.Material, s: V3, p: V3, par: THREE.Object3D, r?: V3) => M(CYL, typeof c === 'string' ? mat(c) : c, s, p, par, r);
const sph = (c: string | THREE.Material, s: V3, p: V3, par: THREE.Object3D) => M(SPH, typeof c === 'string' ? mat(c) : c, s, p, par);

// ---------------------------------------------------------------- tekstur
const asphaltT = () => tex('asphalt', 1024, 1024, (g, w, h) => {
  g.fillStyle = '#6d6f73'; g.fillRect(0, 0, w, h); const R = rng(7);
  for (let k = 0; k < 26000; k++) { const v = 80 + R() * 70; g.fillStyle = `rgba(${v},${v},${v + 4},${.25 + R() * .3})`; g.fillRect(R() * w, R() * h, 1 + R() * 2.5, 1 + R() * 2.5); }
  for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(40,40,44,${.06 + R() * .06})`; g.beginPath(); g.ellipse(R() * w, R() * h, 60 + R() * 160, 30 + R() * 90, R() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(28,28,30,.55)'; g.lineWidth = 2.2;
  for (let k = 0; k < 7; k++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 14; s++) { x += (R() - .5) * 70; y += (R() - .3) * 50; g.lineTo(x, y); } g.stroke(); }
}, [3, 3]);
const pavingT = () => tex('paving', 512, 512, (g, w, h) => {
  g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, w, h); const R = rng(3);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 170 + R() * 30; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
  for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(80,70,60,${R() * .12})`; g.fillRect(R() * w, R() * h, 2, 2); }
}, [1, 1]);
const tileT = () => tex('tile', 512, 512, (g, w, h) => {
  g.fillStyle = '#e9e1d2'; g.fillRect(0, 0, w, h); const R = rng(11);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 228 + R() * 14; g.fillStyle = `rgb(${v},${v - 8},${v - 22})`; g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124); }
}, [1, 1]);
const plasterT = (base: string, key: string) => tex('plaster' + key, 512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const R = rng(key.length * 13);
  for (let k = 0; k < 6000; k++) { g.fillStyle = `rgba(${R() > .5 ? 255 : 0},${R() > .5 ? 255 : 0},${R() > .5 ? 255 : 0},${R() * .035})`; g.fillRect(R() * w, R() * h, 3, 3); }
  const gr = g.createLinearGradient(0, h * .8, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,30,20,.18)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
function textT(key: string, text: string, o: { bg: string; fg: string; font?: string; w?: number; h?: number; glow?: string; sub?: string; subFg?: string; border?: string }) {
  return tex('txt' + key, o.w ?? 1024, o.h ?? 256, (g, w, h) => {
    g.fillStyle = o.bg; g.fillRect(0, 0, w, h);
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = h * .05; g.strokeRect(h * .05, h * .05, w - h * .1, h - h * .1); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.fg;
    const lines = text.split('\n'); const fs = (o.sub ? h * .36 : h * .5) / Math.max(1, lines.length * .8);
    g.font = `900 ${fs}px ${o.font ?? 'Arial Black, Arial, sans-serif'}`;
    if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = h * .12; }
    lines.forEach((l, i) => { let f = fs; while (g.measureText(l).width > w * .9 && f > 8) { f *= .94; g.font = `900 ${f}px ${o.font ?? 'Arial Black, Arial, sans-serif'}`; } g.fillText(l, w / 2, (o.sub ? h * .38 : h / 2) + (i - (lines.length - 1) / 2) * fs * 1.05); });
    if (o.sub) { g.shadowBlur = 0; g.fillStyle = o.subFg ?? o.fg; g.font = `900 ${h * .3}px Arial Black, Arial, sans-serif`; g.fillText(o.sub, w / 2, h * .74); }
  });
}

// ---------------------------------------------------------------- tempat-tempat
export interface Spot { pos: THREE.Vector3; face: number; label: string }
export interface World {
  scene: THREE.Scene; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; lamps: THREE.PointLight[]; glows: THREE.MeshStandardMaterial[];
  /** titik-titik penting yang bisa dituju tokoh & kamera */
  spots: Record<string, Spot>; door: THREE.Object3D; skyMat: THREE.ShaderMaterial; rain: THREE.LineSegments | null; wetMat: THREE.MeshStandardMaterial;
}

/** fasad satu ruko (2 lantai) di depan z=0, lebar w, pusat x */
function ruko(par: THREE.Object3D, x: number, w: number, col: string, sign: string, signCol: string, open: boolean, seed: number, W: World) {
  const g = new THREE.Group(); g.position.x = x; par.add(g); const H1 = 1.9, H2 = 1.6, R = rng(seed);
  const wall = texMat(plasterT(col, 'r' + seed), .9);
  // lantai 2 (fasad penuh)
  box(wall, [w, H2, .18], [0, H1 + H2 / 2 + .12, -.09], g);
  for (const sx of [-1, 1]) box(wall, [.16, H1 + .12, .18], [sx * (w / 2 - .08), (H1 + .12) / 2, -.09], g); // pilar
  box(mat('#f2efe8', .7), [w + .06, .1, .26], [0, H1 + .12, -.06], g); // lis
  box(mat('#f2efe8', .7), [w + .1, .12, .3], [0, H1 + H2 + .18, -.05], g); // lis atap
  // jendela lantai 2
  const nW = Math.max(2, Math.round(w / 1.1));
  for (let k = 0; k < nW; k++) { const wx = -w / 2 + (k + .5) * w / nW; box('#2b2f36', [.62, .78, .05], [wx, H1 + .95, .02], g); box(mat('#9cc3d8', .08, .3), [.54, .7, .02], [wx, H1 + .95, .05], g); box('#ffffff', [.66, .05, .12], [wx, H1 + .54, .06], g);
    if (R() > .45) box(mat(R() > .5 ? '#d8604a' : '#5a8a5a', .8), [.6, .12, .18], [wx, H1 + .48, .14], g); }
  // papan nama
  const sm = texMat(textT('sg' + sign, sign, { bg: signCol, fg: '#ffffff', glow: 'rgba(255,240,200,.6)' }), .5, { emissive: new THREE.Color('#ffffff'), emissiveMap: textT('sg' + sign, sign, { bg: signCol, fg: '#ffffff' }), emissiveIntensity: .35 });
  W.glows.push(sm); box(sm, [w * .82, .34, .08], [0, H1 + .3, .06], g);
  // lantai 1
  if (open) {
    // kaca depan dengan pintu tengah yang terbuka (lebar 1.0)
    const glass = new THREE.MeshPhysicalMaterial({ color: '#cfe6f2', roughness: .05, metalness: 0, transmission: 0, transparent: true, opacity: .22, depthWrite: false });
    const sideW = (w - .32 - 1.0) / 2;
    for (const sx of [-1, 1]) { const cx = sx * (.5 + sideW / 2); box('#1d2024', [sideW, .06, .1], [cx, .03, -.03], g); box('#1d2024', [sideW, .06, .1], [cx, H1 - .03, -.03], g); M(PLN, glass, [sideW, H1 - .1, 1], [cx, H1 / 2, -.02], g, undefined, false); box('#1d2024', [.05, H1, .1], [sx * .52, H1 / 2, -.03], g); }
    box('#1d2024', [1.04, .08, .1], [0, H1 - .04, -.03], g);
    // daun pintu kaca terbuka ke luar (engsel kanan)
    const door = new THREE.Group(); door.position.set(-.5, 0, 0); g.add(door); W.door = door;
    box('#1d2024', [.98, .05, .05], [.49, .03, 0], door); box('#1d2024', [.98, .05, .05], [.49, H1 - .14, 0], door); box('#1d2024', [.05, H1 - .14, .05], [.97, (H1 - .14) / 2, 0], door); box('#1d2024', [.05, H1 - .14, .05], [.01, (H1 - .14) / 2, 0], door);
    M(PLN, glass, [.92, H1 - .2, 1], [.49, (H1 - .14) / 2, 0], door, undefined, false); cyl(mat('#c9a35a', .3, .8), [.012, .4, .012], [.88, .9, .05], door);
    door.rotation.y = -1.45;
  } else {
    // rolling door tertutup / kaca toko
    const shut = R() > .5;
    if (shut) { const rt = tex('roll', 256, 256, (q, w2, h2) => { q.fillStyle = '#9aa1a8'; q.fillRect(0, 0, w2, h2); for (let y = 0; y < h2; y += 10) { q.fillStyle = 'rgba(0,0,0,.18)'; q.fillRect(0, y, w2, 2); q.fillStyle = 'rgba(255,255,255,.18)'; q.fillRect(0, y + 3, w2, 2); } }); box(texMat(rt, .5, { metalness: .4 }), [w - .32, H1 - .05, .06], [0, (H1 - .05) / 2, -.05], g); }
    else { box(mat('#1d2024'), [w - .32, H1, .06], [0, H1 / 2, -.12], g); const lit = mat('#ffe9b8', .6, 0, '#ffd88a', .55); W.glows.push(lit); box(lit, [w - .44, H1 - .2, .02], [0, H1 / 2, -.08], g); for (let k = 0; k < 3; k++) box(mat(['#d84a3a', '#3a8ad8', '#e8b030'][k], .7), [.3, .4, .1], [-.5 + k * .5, .5, -.05], g); }
  }
  // atap genteng di belakang
  box(mat('#b8583a', .85), [w + .1, .1, 2.4], [0, H1 + H2 + .45, -1.2], g, [.18, 0, 0]);
  return g;
}

/** ruang dalam ruko terbuka: kedai kopi kecil */
function interior(par: THREE.Object3D, x: number, w: number, W: World) {
  const g = new THREE.Group(); g.position.x = x; par.add(g); const D = 5.2, H = 1.9;
  M(PLN, texMat(tileT(), .35), [w - .3, D, 1], [0, .002, -D / 2], g, [-Math.PI / 2, 0, 0], false);
  const ceil = mat('#f4f1ea', .9); M(PLN, ceil, [w - .3, D, 1], [0, H, -D / 2], g, [Math.PI / 2, 0, 0], false);
  for (let k = 0; k < 4; k++) box('#3a2a22', [w - .3, .1, .14], [0, H - .05, -.6 - k * 1.3], g); // balok
  const wall = texMat(plasterT('#f3efe6', 'in'), .95);
  M(PLN, wall, [D, H, 1], [-(w - .3) / 2, H / 2, -D / 2], g, [0, Math.PI / 2, 0], false); M(PLN, wall, [D, H, 1], [(w - .3) / 2, H / 2, -D / 2], g, [0, -Math.PI / 2, 0], false);
  M(PLN, texMat(plasterT('#e8dcc6', 'back'), .95), [w - .3, H, 1], [0, H / 2, -D], g, undefined, false);
  // meja bar + mesin kopi
  const bar = new THREE.Group(); bar.position.set(-.3, 0, -3.6); g.add(bar);
  rb('#24364a', [2.2, .66, .5], [0, .33, 0], bar); for (let k = 0; k < 9; k++) box(mat('#e0a838', .5), [.035, .5, .01], [-1 + k * .25, .33, .255], bar);
  rb('#d8b88a', [2.3, .05, .58], [0, .685, 0], bar);
  rb(mat('#c0c4c8', .25, .9), [.38, .32, .26], [.6, .87, -.05], bar); cyl(mat('#2a2a2a', .4), [.03, .06, .03], [.52, .8, .1], bar); cyl('#ffffff', [.04, .05, .04], [.52, .73, .12], bar);
  for (let k = 0; k < 3; k++) cyl(mat(['#ffffff', '#d8a878', '#ffffff'][k], .6), [.035, .07, .035], [-.5 + k * .12, .745, .1], bar);
  rb('#2a2d33', [.22, .16, .02], [-.9, .82, 0], bar, [-.3, .3, 0]); // layar kasir
  // papan menu di dinding belakang
  const menu = texMat(textT('menu', 'MENU HARI INI', { bg: '#1c2a44', fg: '#f4f1ea', w: 1024, h: 512, sub: 'KOPI SUSU  Rp 20.000', subFg: '#f2c04a', border: '#f2c04a' }), .6, { emissive: new THREE.Color('#ffffff'), emissiveMap: textT('menu', 'MENU HARI INI', { bg: '#1c2a44', fg: '#f4f1ea', w: 1024, h: 512, sub: 'KOPI SUSU  Rp 20.000', subFg: '#f2c04a', border: '#f2c04a' }), emissiveIntensity: .25 });
  box(menu, [1.4, .7, .04], [-.3, 1.35, -D + .03], g);
  // rak dinding + toples
  for (const y of [1.05, 1.4]) { box('#8a5a3a', [.9, .04, .2], [w / 2 - .7, y, -D + .12], g); for (let k = 0; k < 4; k++) cyl(mat(['#e8d8b8', '#c8a068', '#e8e0d0', '#a87850'][k], .4), [.05, .1, .05], [w / 2 - 1.0 + k * .2, y + .07, -D + .14], g); }
  // meja & kursi pengunjung
  for (const [tx, tz] of [[1.0, -1.4], [-1.3, -1.6]] as [number, number][]) { cyl('#3a2a22', [.025, .44, .025], [tx, .22, tz], g); cyl(mat('#f4f1ea', .4), [.3, .03, .3], [tx, .45, tz], g); cyl('#3a2a22', [.12, .02, .12], [tx, .01, tz], g);
    for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(tx + s * .45, 0, tz); g.add(c); rb('#c84a3a', [.24, .04, .24], [0, .28, 0], c); rb('#c84a3a', [.24, .26, .04], [s * .12, .42, 0], c, [0, Math.PI / 2, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl('#2a2a2a', [.01, .28, .01], [a * .09, .14, b * .09], c); } }
  // lampu gantung (cahaya hangat nyata)
  for (const [lx, lz] of [[-.8, -1.4], [.9, -1.6], [-.3, -3.2]] as [number, number][]) {
    cyl('#2a2a2a', [.004, .35, .004], [lx, H - .18, lz], g); const sh = M(new THREE.ConeGeometry(.13, .12, 20, 1, true), mat('#2a2a2a', .5), [1, 1, 1], [lx, H - .4, lz], g); sh.material = new THREE.MeshStandardMaterial({ color: '#2a2a2a', side: THREE.DoubleSide });
    const bulb = mat('#fff4d8', .4, 0, '#ffd890', 3); W.glows.push(bulb); sph(bulb, [.04, .04, .04], [lx, H - .45, lz], g);
    const L = new THREE.PointLight('#ffcf8a', 1.6, 4.2, 1.6); L.position.set(x + lx, H - .5, lz); W.scene.add(L); W.lamps.push(L);
  }
  // tanaman pot dekat pintu
  cyl(mat('#c8724a', .8), [.12, .26, .12], [w / 2 - .5, .13, -.5], g); for (let k = 0; k < 6; k++) sph(mat(k % 2 ? '#4f9a4a' : '#3c8a42', .9), [.12, .2, .12], [w / 2 - .5 + Math.cos(k) * .08, .45 + (k % 3) * .08, -.5 + Math.sin(k) * .08], g);
  return g;
}

function palm(par: THREE.Object3D, x: number, z: number, h: number, seed: number) {
  const R = rng(seed); const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); let px = 0, pz = 0;
  for (let k = 0; k < 8; k++) { const y = k * h / 8; px += (R() - .4) * .03; cyl(mat('#8a6a4a', .95), [.06 - k * .003, h / 8 + .01, .06 - k * .003], [px, y + h / 16, pz], g); }
  const leaf = new THREE.MeshStandardMaterial({ color: '#3f8a3a', roughness: .8, side: THREE.DoubleSide });
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; const lg = new THREE.PlaneGeometry(1.1, .22, 6, 1); const p = lg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const lx = p.getX(i) + .55; p.setY(i, p.getY(i) * (1 - lx * .6)); p.setZ(i, -lx * lx * .35); p.setX(i, lx); } lg.computeVertexNormals();
    const l = new THREE.Mesh(lg, leaf); l.position.set(px, h, pz); l.rotation.set(-.25, a, 0); l.castShadow = true; g.add(l); }
}
function roundTree(par: THREE.Object3D, x: number, z: number, s: number, seed: number) {
  const R = rng(seed); cyl(mat('#6a4a32', .95), [.07 * s, 1.1 * s, .07 * s], [x, .55 * s, z], par);
  for (let k = 0; k < 7; k++) sph(mat(['#3f7f3a', '#4c9445', '#356f33'][k % 3], .9), [.45 * s * (.7 + R() * .4), .4 * s * (.7 + R() * .4), .45 * s * (.7 + R() * .4)], [x + (R() - .5) * .6 * s, 1.35 * s + (R() - .3) * .5 * s, z + (R() - .5) * .6 * s], par);
}
function streetLamp(par: THREE.Object3D, x: number, z: number, side: number, W: World) {
  cyl(mat('#2f343c', .5, .6), [.03, 2.6, .03], [x, 1.3, z], par); box(mat('#2f343c', .5, .6), [.03, .03, .5], [x, 2.6, z + side * .22], par);
  const g = mat('#fff6dc', .3, 0, '#ffe2a0', 0); W.glows.push(g); box(g, [.12, .04, .2], [x, 2.57, z + side * .45], par);
}
function cart(par: THREE.Object3D, x: number, z: number, ry: number, W: World) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g);
  rb('#2f7a5a', [1.1, .5, .5], [0, .5, 0], g); for (let k = 0; k < 2; k++) box(mat('#e88a2a', .7), [1.12, .08, .52], [0, .38 + k * .2, 0], g);
  const sg = texMat(textT('gerobak', 'GEROBAK KOPI', { bg: '#2f7a5a', fg: '#ffffff' }), .6); box(sg, [.8, .16, .01], [0, .55, .26], g);
  rb('#d8a878', [1.2, .04, .56], [0, .77, 0], g);
  for (const sx of [-1, 1]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(.2, .025, 8, 24), mat('#2a2a2a', .6)); wh.position.set(sx * .4, .22, .28); g.add(wh); wh.castShadow = true; }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl('#e8e8e8', [.012, .8, .012], [sx * .55, 1.18, sz * .25], g);
  const aw = tex('awning', 256, 64, (q, w, h) => { for (let k = 0; k < 8; k++) { q.fillStyle = k % 2 ? '#e84a3a' : '#ffffff'; q.fillRect(k * w / 8, 0, w / 8, h); } }); box(texMat(aw, .8), [1.3, .04, .7], [0, 1.6, 0], g, [.08, 0, 0]);
  const bulbs = mat('#fff3c8', .4, 0, '#ffcf70', 0); W.glows.push(bulbs); for (let k = 0; k < 7; k++) sph(bulbs, [.025, .025, .025], [-.6 + k * .2, 1.52, .34], g);
  for (let k = 0; k < 3; k++) cyl(mat('#ffffff', .5), [.04, .09, .04], [-.3 + k * .14, .835, .05], g);
}

/** bangun dunia */
export function buildWorld(): World {
  const scene = new THREE.Scene();
  const W = { scene, lamps: [], glows: [], spots: {}, rain: null } as unknown as World;
  // langit (gradasi shader, bisa diubah siang→senja→malam)
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color('#4f8fd8') }, mid: { value: new THREE.Color('#bcdcf4') }, bot: { value: new THREE.Color('#f2e6d0') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float y = vP.y; vec3 c = y > 0.12 ? mix(mid, top, smoothstep(0.12, 0.6, y)) : mix(bot, mid, smoothstep(-0.05, 0.12, y)); gl_FragColor = vec4(c, 1.0); }' });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), skyMat); sky.frustumCulled = false; scene.add(sky); W.skyMat = skyMat;
  scene.fog = new THREE.Fog('#cfdbe6', 18, 70);
  // cahaya
  const hemi = new THREE.HemisphereLight('#cfe4ff', '#8a7a68', 1.1); scene.add(hemi); W.hemi = hemi;
  const sun = new THREE.DirectionalLight('#fff0d8', 2.6); sun.position.set(-8, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera as THREE.OrthographicCamera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 50; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.target.position.set(0, 0, 3); scene.add(sun, sun.target); W.sun = sun;

  const world = new THREE.Group(); scene.add(world);
  // tanah: trotoar depan ruko (z 0..2.2), kerb, jalan (2.3..8.7), trotoar seberang (8.8..11)
  const wet = new THREE.MeshStandardMaterial({ map: asphaltT(), roughness: .82, metalness: 0 }); W.wetMat = wet;
  M(PLN, wet, [80, 6.4, 1], [0, -.12, 5.5], world, [-Math.PI / 2, 0, 0], false);
  const pav = texMat(pavingT(), .9); (pav.map as THREE.Texture).repeat.set(40, 1.1);
  M(BOX, pav, [80, .12, 2.3], [0, -.06, 1.15], world); M(BOX, mat('#d8d2c6', .8), [80, .14, .12], [0, -.05, 2.33], world);
  const pav2 = texMat(pavingT(), .9); M(BOX, pav2, [80, .12, 2.3], [0, -.06, 9.85], world); M(BOX, mat('#d8d2c6', .8), [80, .14, .12], [0, -.05, 8.67], world);
  // marka: garis kuning dekat kerb, garis putih putus-putus tengah
  M(PLN, mat('#e8b828', .6), [80, .12, 1], [0, -.116, 2.6], world, [-Math.PI / 2, 0, 0], false);
  for (let x = -40; x < 40; x += 2.4) M(PLN, mat('#f0f0ea', .6), [1.2, .1, 1], [x, -.116, 5.5], world, [-Math.PI / 2, 0, 0], false);
  // ubin pemandu (kuning) di trotoar
  M(PLN, mat('#e0b030', .7), [80, .18, 1], [0, .002, 1.7], world, [-Math.PI / 2, 0, 0], false);
  // deretan ruko depan (ruko terbuka di x=0)
  const fronts: [number, number, string, string, string][] = [[-12.6, 4.2, '#e8dcc8', 'TOKO EMAS', '#8a1f2a'], [-8.4, 4.2, '#9ec8c0', 'APOTEK SEHAT', '#2a7a4a'], [-4.2, 4.2, '#efe3c2', 'LAUNDRY', '#2a5a9a'],
    [0, 4.2, '#f4f1ea', 'KEDAI KOPI', '#1c2a44'], [4.2, 4.2, '#e9b8a0', 'BENGKEL', '#a8401a'], [8.4, 4.2, '#c8d8a8', 'WARUNG MAKAN', '#5a7a1a'], [12.6, 4.2, '#e8dcc8', 'FOTOKOPI', '#3a3a8a']];
  fronts.forEach(([x, w, c, s, sc2], i) => ruko(world, x, w, c, s, sc2, x === 0, i + 3, W));
  interior(world, 0, 4.2, W);
  // dinding samping ruang dalam (tertutup dari ruko sebelah)
  // deretan gedung seberang (lebih tinggi, warna-warni)
  const opp: [number, number, string, number][] = [[-14, 5, '#7fb8b0', 3], [-8.6, 5.4, '#e8a87c', 2], [-3, 5.2, '#f2e2b8', 3], [2.4, 5.4, '#6fa8c0', 3], [7.8, 5, '#e8c8a0', 2], [13, 5.2, '#b8a0c8', 3]];
  opp.forEach(([x, w, c, fl], i) => { const g = new THREE.Group(); g.position.set(x, 0, 11.2); g.rotation.y = Math.PI; world.add(g); const R = rng(40 + i); const H = fl * 1.7;
    box(texMat(plasterT(c, 'o' + i), .9), [w, H, 3], [0, H / 2, -1.5], g); box(mat('#f2efe8', .8), [w + .1, .14, .3], [0, H + .05, 0], g); box(mat('#b8583a', .85), [w + .2, .12, 3.2], [0, H + .3, -1.5], g, [-.12, 0, 0]);
    for (let f = 0; f < fl; f++) for (let k = 0; k < Math.round(w / 1.2); k++) { const wx = -w / 2 + (k + .5) * w / Math.round(w / 1.2), wy = f * 1.7 + 1.0; box('#26303a', [.66, .86, .05], [wx, wy, .02], g);
      const on = R() > .55; const gm = on ? mat('#ffe2a8', .5, 0, '#ffcf80', 0) : mat('#8fb4c8', .1, .3); if (on) W.glows.push(gm); box(gm, [.58, .78, .02], [wx, wy, .05], g); if (f === 0) { box(mat(R() > .5 ? '#d8604a' : '#3a6a8a', .8), [.8, .06, .4], [wx, wy + .52, .22], g, [-.25, 0, 0]); } }
  });
  // pohon, palem, lampu jalan, gerobak, bangku
  for (const x of [-10, -2.2, 6.3, 14]) roundTree(world, x, 2.0 + (x > 0 ? 0 : 0), 1, x * 7 | 0);
  for (const x of [-11, -5, 1, 7, 13]) palm(world, x, 9.6, 2.9, x * 3 | 0);
  for (const x of [-8, -1, 6, 13]) streetLamp(world, x, 2.15, 1, W);
  for (const x of [-12, -4.5, 3, 10.5]) streetLamp(world, x, 8.85, -1, W);
  cart(world, 5.6, .95, -.2, W);
  for (const [bx, bz] of [[-3.3, 1.6], [4.8, 1.55]] as [number, number][]) { rb('#8a5a3a', [.9, .05, .26], [bx, .38, bz], world); for (const s of [-1, 1]) box(mat('#2f343c', .5, .5), [.05, .38, .22], [bx + s * .38, .19, bz], world); }
  // kendaraan parkir sederhana (motor) di tepi jalan
  for (const mx of [-6.2, 9.2]) { const m = new THREE.Group(); m.position.set(mx, -.12, 2.95); m.rotation.y = Math.PI / 2; world.add(m); for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(.16, .05, 10, 24), mat('#1a1a1a', .7)); wh.position.set(0, .2, s * .42); wh.rotation.y = Math.PI / 2; wh.castShadow = true; m.add(wh); }
    rb(mx < 0 ? '#c83a3a' : '#2a6ac8', [.22, .3, .8], [0, .42, 0], m); rb('#1a1a1a', [.2, .08, .4], [0, .62, -.12], m); cyl(mat('#c0c4c8', .3, .8), [.012, .5, .012], [0, .75, .36], m, [.3, 0, 0]); }

  // titik-titik tempat
  W.spots = {
    'meja-bar': { pos: new THREE.Vector3(-.4, 0, -3.0), face: 0, label: 'di dalam kedai, depan meja bar' },
    'dalam-pintu': { pos: new THREE.Vector3(0, 0, -.5), face: 0, label: 'tepat di dalam pintu' },
    'depan-pintu': { pos: new THREE.Vector3(0, 0, .9), face: 0, label: 'trotoar depan kedai' },
    'trotoar': { pos: new THREE.Vector3(1.5, 0, 1.35), face: .5, label: 'trotoar, dekat gerobak' },
    'jalan': { pos: new THREE.Vector3(1.0, -.12, 4.2), face: 0, label: 'tengah jalan' },
  };
  return W;
}

/** suasana: 0 = siang, 1 = senja, 2 = malam (boleh pecahan untuk transisi halus) */
export function setTime(W: World, k: number, renderer?: THREE.WebGLRenderer) {
  const c = (a: string, b: string, cc: string) => { const A = new THREE.Color(a), B = new THREE.Color(b), C = new THREE.Color(cc); return k <= 1 ? A.lerp(B, k) : B.lerp(C, k - 1); };
  W.skyMat.uniforms.top.value = c('#4f8fd8', '#3a4f8a', '#0b1a44'); W.skyMat.uniforms.mid.value = c('#bcdcf4', '#f0a878', '#1d3170'); W.skyMat.uniforms.bot.value = c('#f2e6d0', '#ffcf9a', '#3a3f6a');
  (W.scene.fog as THREE.Fog).color = c('#cfdbe6', '#e8b896', '#1d2850');
  W.sun.intensity = k <= 1 ? 2.6 - k * 1.4 : 1.2 - (k - 1) * 1.05; W.sun.color = c('#fff0d8', '#ffb070', '#8aa0ff');
  W.sun.position.set(-8 - k * 4, 14 - Math.min(k, 1) * 8, 10);
  W.hemi.intensity = k <= 1 ? 1.1 - k * .35 : .75 - (k - 1) * .4; W.hemi.color = c('#cfe4ff', '#f4c8a8', '#5a70b8');
  const night = Math.max(0, k - .6) / 1.4; for (const g of W.glows) g.emissiveIntensity = (g.userData.base ??= g.emissiveIntensity || 1) * (.25 + night * 2.2);
  for (const L of W.lamps) L.intensity = 1.2 + night * 2.2;
  if (renderer) renderer.toneMappingExposure = 1 - Math.max(0, k - 1) * .1;
}

/** hujan: garis-garis tipis yang jatuh mengikuti kamera; jalan jadi basah & mengkilap */
export function setRain(W: World, amount: number, t: number, cam: THREE.Camera) {
  if (!W.rain && amount > 0) {
    const N = 2600; const pos = new Float32Array(N * 6); const R = rng(99);
    for (let i = 0; i < N; i++) { const x = (R() - .5) * 16, y = R() * 8, z = (R() - .5) * 16; pos.set([x, y, z, x + .02, y - .28, z], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    W.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: .45, depthWrite: false })); W.rain.frustumCulled = false; W.scene.add(W.rain);
  }
  if (W.rain) { W.rain.visible = amount > 0.01; (W.rain.material as THREE.LineBasicMaterial).opacity = .5 * amount; const p = cam.position; W.rain.position.set(p.x, ((-t * 9) % 8 + 8) % 8 - 4, p.z); }
  W.wetMat.roughness = .82 - amount * .62; W.wetMat.metalness = amount * .25; W.wetMat.color.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#8a8f9a'), amount));
}
