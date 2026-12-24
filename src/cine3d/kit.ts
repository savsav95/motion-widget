/**
 * 3D Sinematik — kepingan dasar: bahan PBR, tekstur kanvas, bentuk dasar, lingkungan (langit, cahaya, waktu, hujan).
 * Satuan: tinggi orang ±1.05 (±1,6 m). Lantai dalam ruangan di y=0, aspal jalan y=-.12.
 */
import * as THREE from 'three';
export { THREE };

export type V3 = [number, number, number];
// ---------------------------------------------------------------- angka acak tetap
export function rng(seed: number) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function hashStr(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const pick = <T>(R: () => number, a: readonly T[]): T => a[Math.floor(R() * a.length) % a.length];

// ---------------------------------------------------------------- bahan
const MATS = new Map<string, THREE.MeshStandardMaterial>();
export function mat(col: string, rough = .75, metal = 0, emissive?: string, ei = 1): THREE.MeshStandardMaterial {
  const k = col + '|' + rough + '|' + metal + '|' + (emissive ?? '') + '|' + ei; let m = MATS.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal }); if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = ei; } MATS.set(k, m); }
  return m;
}
/** bahan bercahaya (ikut menyala saat malam) */
export function glowMat(W: { glows: THREE.MeshStandardMaterial[] }, col: string, em: string, ei = 1, rough = .5) { const m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, emissive: new THREE.Color(em), emissiveIntensity: ei }); W.glows.push(m); return m; }
const TEX = new Map<string, THREE.CanvasTexture>();
export function tex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, rep?: [number, number]): THREE.CanvasTexture {
  let t = TEX.get(key); if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]);
  TEX.set(key, t); return t;
}
/** bahan bertekstur; repeat diatur per bahan (tekstur disalin supaya repeat tidak saling menimpa) */
export function texMat(t: THREE.Texture, rough = .8, rep?: [number, number], extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  let tt = t; if (rep) { tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(rep[0], rep[1]); }
  return new THREE.MeshStandardMaterial({ map: tt, roughness: rough, ...extra });
}
export const glassMat = (col = '#cfe6f2', op = .22) => new THREE.MeshPhysicalMaterial({ color: col, roughness: .05, metalness: 0, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });

// ---------------------------------------------------------------- geometri dasar
export const BOX = new THREE.BoxGeometry(1, 1, 1); export const CYL = new THREE.CylinderGeometry(1, 1, 1, 20); export const SPH = new THREE.SphereGeometry(1, 20, 14); export const PLN = new THREE.PlaneGeometry(1, 1);
export const CONE = new THREE.ConeGeometry(1, 1, 20);
function rboxG(r = .08) { const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4); const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3(); const h = .5 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = new THREE.Vector3(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z))); const n = v.clone().sub(c); if (n.lengthSq() > 1e-9) n.normalize().multiplyScalar(r); v.copy(c).add(n); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g; }
export const RBOX = rboxG(); export const RBOX2 = rboxG(.22);
type MatLike = string | THREE.Material;
const toM = (c: MatLike) => typeof c === 'string' ? mat(c) : c;
export function M(g: THREE.BufferGeometry, m: MatLike, s: V3, p: V3, par: THREE.Object3D, r?: V3, shadow = true): THREE.Mesh {
  const x = new THREE.Mesh(g, toM(m)); x.scale.set(...s); x.position.set(...p); if (r) x.rotation.set(...r); x.castShadow = shadow; x.receiveShadow = true; par.add(x); return x;
}
export const box = (c: MatLike, s: V3, p: V3, par: THREE.Object3D, r?: V3) => M(BOX, c, s, p, par, r);
export const rb = (c: MatLike, s: V3, p: V3, par: THREE.Object3D, r?: V3) => M(RBOX, c, s, p, par, r);
export const rb2 = (c: MatLike, s: V3, p: V3, par: THREE.Object3D, r?: V3) => M(RBOX2, c, s, p, par, r);
export const cyl = (c: MatLike, s: V3, p: V3, par: THREE.Object3D, r?: V3) => M(CYL, c, s, p, par, r);
export const sph = (c: MatLike, s: V3, p: V3, par: THREE.Object3D) => M(SPH, c, s, p, par);
export const cone = (c: MatLike, s: V3, p: V3, par: THREE.Object3D, r?: V3) => M(CONE, c, s, p, par, r);
/** bidang datar di lantai (y kecil di atas lantai) */
export const floorPlane = (c: MatLike, w: number, d: number, x: number, y: number, z: number, par: THREE.Object3D) => M(PLN, c, [w, d, 1], [x, y, z], par, [-Math.PI / 2, 0, 0], false);
export function group(par: THREE.Object3D, x = 0, y = 0, z = 0, ry = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); return g; }

// ---------------------------------------------------------------- tekstur
const noise = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number, R: () => number, dark = false) => { for (let k = 0; k < n; k++) { const v = dark ? 0 : (R() > .5 ? 255 : 0); g.fillStyle = `rgba(${v},${v},${v},${R() * a})`; g.fillRect(R() * w, R() * h, 2 + R() * 2, 2 + R() * 2); } };
export const T = {
  asphalt: () => tex('asphalt', 1024, 1024, (g, w, h) => {
    g.fillStyle = '#6d6f73'; g.fillRect(0, 0, w, h); const R = rng(7);
    for (let k = 0; k < 26000; k++) { const v = 80 + R() * 70; g.fillStyle = `rgba(${v},${v},${v + 4},${.25 + R() * .3})`; g.fillRect(R() * w, R() * h, 1 + R() * 2.5, 1 + R() * 2.5); }
    for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(40,40,44,${.06 + R() * .06})`; g.beginPath(); g.ellipse(R() * w, R() * h, 60 + R() * 160, 30 + R() * 90, R() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(28,28,30,.55)'; g.lineWidth = 2.2;
    for (let k = 0; k < 7; k++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 14; s++) { x += (R() - .5) * 70; y += (R() - .3) * 50; g.lineTo(x, y); } g.stroke(); }
  }),
  paving: (col = '#b9b2a6') => tex('paving' + col, 512, 512, (g, w, h) => {
    const c = new THREE.Color(col); g.fillStyle = '#' + c.clone().multiplyScalar(.8).getHexString(); g.fillRect(0, 0, w, h); const R = rng(3);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = .92 + R() * .14; g.fillStyle = '#' + c.clone().multiplyScalar(k).getHexString(); g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
    noise(g, w, h, 5000, .12, R, true);
  }),
  tile: (col = '#e9e1d2', n = 4) => tex('tile' + col + n, 512, 512, (g, w, h) => {
    const c = new THREE.Color(col); g.fillStyle = '#' + c.clone().multiplyScalar(.82).getHexString(); g.fillRect(0, 0, w, h); const R = rng(11); const s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = .96 + R() * .06; g.fillStyle = '#' + c.clone().multiplyScalar(k).getHexString(); g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); }
  }),
  checker: (a: string, b: string) => tex('chk' + a + b, 256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); } }),
  wood: (col = '#a8784a') => tex('wood' + col, 512, 512, (g, w, h) => {
    const c = new THREE.Color(col); const R = rng(21); const n = 8;
    for (let k = 0; k < n; k++) { const m = .88 + R() * .2; g.fillStyle = '#' + c.clone().multiplyScalar(m).getHexString(); g.fillRect(0, k * h / n, w, h / n - 2); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, (k + 1) * h / n - 2, w, 2); g.fillRect(R() * w, k * h / n, 2, h / n); }
    g.strokeStyle = 'rgba(60,30,10,.12)'; for (let k = 0; k < 60; k++) { const y = R() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 6, w * .6, y - 6, w, y + 3); g.stroke(); }
  }),
  plaster: (base: string) => tex('plaster' + base, 512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const R = rng(base.length * 13 + base.charCodeAt(2));
    noise(g, w, h, 6000, .035, R);
    const gr = g.createLinearGradient(0, h * .8, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,30,20,.16)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }),
  brick: (col = '#b8583a') => tex('brick' + col, 512, 512, (g, w, h) => {
    const c = new THREE.Color(col); g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, w, h); const R = rng(31);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const m = .85 + R() * .25; g.fillStyle = '#' + c.clone().multiplyScalar(m).getHexString(); g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); }
  }),
  grass: () => tex('grass', 512, 512, (g, w, h) => {
    g.fillStyle = '#5f9a48'; g.fillRect(0, 0, w, h); const R = rng(41);
    for (let k = 0; k < 9000; k++) { const v = R(); g.fillStyle = v > .5 ? `rgba(120,180,80,${R() * .5})` : `rgba(50,100,40,${R() * .5})`; g.fillRect(R() * w, R() * h, 2, 4 + R() * 4); }
  }),
  sand: () => tex('sand', 512, 512, (g, w, h) => { g.fillStyle = '#e8d6aa'; g.fillRect(0, 0, w, h); const R = rng(51); noise(g, w, h, 12000, .12, R); }),
  dirt: () => tex('dirt', 512, 512, (g, w, h) => { g.fillStyle = '#a8865a'; g.fillRect(0, 0, w, h); const R = rng(61); noise(g, w, h, 12000, .16, R); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(90,70,40,${R() * .2})`; g.beginPath(); g.ellipse(R() * w, R() * h, 10 + R() * 30, 5 + R() * 12, R() * 3, 0, 7); g.fill(); } }),
  concrete: () => tex('concrete', 512, 512, (g, w, h) => { g.fillStyle = '#b4b2ac'; g.fillRect(0, 0, w, h); const R = rng(71); noise(g, w, h, 9000, .1, R); g.strokeStyle = 'rgba(60,60,60,.25)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); }),
  carpet: (col: string) => tex('carpet' + col, 512, 512, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h); const R = rng(81); noise(g, w, h, 8000, .08, R);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 10; g.strokeRect(30, 30, w - 60, h - 60); g.lineWidth = 4; g.strokeRect(60, 60, w - 120, h - 120);
    g.fillStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(w / 2, h / 2, 30 + k * 26, 0, 7); g.lineWidth = 3; g.stroke(); }
  }),
  marble: () => tex('marble', 512, 512, (g, w, h) => { g.fillStyle = '#efece6'; g.fillRect(0, 0, w, h); const R = rng(91); g.strokeStyle = 'rgba(140,140,150,.25)'; for (let k = 0; k < 30; k++) { g.lineWidth = .5 + R() * 2; let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 10; s++) { x += (R() - .5) * 80; y += (R() - .5) * 80; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }),
  water: () => tex('water', 512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a8ab8'); gr.addColorStop(1, '#2a6a98'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const R = rng(101); g.strokeStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 140; k++) { const x = R() * w, y = R() * h, l = 10 + R() * 30; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 4, x + l, y); g.stroke(); } }),
  roll: () => tex('roll', 256, 256, (q, w2, h2) => { q.fillStyle = '#9aa1a8'; q.fillRect(0, 0, w2, h2); for (let y = 0; y < h2; y += 10) { q.fillStyle = 'rgba(0,0,0,.18)'; q.fillRect(0, y, w2, 2); q.fillStyle = 'rgba(255,255,255,.18)'; q.fillRect(0, y + 3, w2, 2); } }),
  stripes: (a: string, b: string, n = 8) => tex('str' + a + b + n, 256, 64, (q, w, h) => { for (let k = 0; k < n; k++) { q.fillStyle = k % 2 ? a : b; q.fillRect(k * w / n, 0, w / n, h); } }),
  roofTile: (col = '#b8583a') => tex('rooft' + col, 256, 256, (g, w, h) => { const c = new THREE.Color(col); for (let y = 0; y < 8; y++) { g.fillStyle = '#' + c.clone().multiplyScalar(.9 + (y % 2) * .1).getHexString(); g.fillRect(0, y * 32, w, 32); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y * 32 + 28, w, 4); for (let x = 0; x < 8; x++) g.fillRect(x * 32 + (y % 2) * 16, y * 32, 2, 32); } }),
  bamboo: () => tex('bamboo', 256, 256, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#c8a860' : '#b8984e'; g.fillRect(k * 32, 0, 32, h); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(k * 32, 0, 2, h); for (let y = 20; y < h; y += 70) g.fillRect(k * 32, y + k * 9 % 40, 32, 3); } }),
  anyam: () => tex('anyam', 256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#d8b878' : '#c4a060'; g.fillRect(x * 32, y * 32, 32, 32); g.fillStyle = 'rgba(0,0,0,.12)'; if ((x + y) % 2) g.fillRect(x * 32, y * 32 + 14, 32, 3); else g.fillRect(x * 32 + 14, y * 32, 3, 32); } }),
};

/** papan tulisan (tekstur) */
export function textT(key: string, text: string, o: { bg: string; fg: string; font?: string; w?: number; h?: number; glow?: string; sub?: string; subFg?: string; border?: string; align?: 'center' | 'left' }) {
  return tex('txt' + key + text + (o.sub ?? '') + o.bg, o.w ?? 1024, o.h ?? 256, (g, w, h) => {
    g.fillStyle = o.bg; g.fillRect(0, 0, w, h);
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = h * .05; g.strokeRect(h * .05, h * .05, w - h * .1, h - h * .1); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.fg;
    const lines = text.split('\n'); const fs = (o.sub ? h * .36 : h * .5) / Math.max(1, lines.length * .8);
    g.font = `900 ${fs}px ${o.font ?? 'Arial Black, Arial, sans-serif'}`;
    if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = h * .12; }
    lines.forEach((l, i) => { let f = fs; while (g.measureText(l).width > w * .9 && f > 8) { f *= .94; g.font = `900 ${f}px ${o.font ?? 'Arial Black, Arial, sans-serif'}`; } g.fillText(l, w / 2, (o.sub ? h * .38 : h / 2) + (i - (lines.length - 1) / 2) * fs * 1.05); });
    if (o.sub) { g.shadowBlur = 0; g.fillStyle = o.subFg ?? o.fg; let f = h * .26; g.font = `900 ${f}px Arial Black, Arial, sans-serif`; while (g.measureText(o.sub).width > w * .9 && f > 8) { f *= .94; g.font = `900 ${f}px Arial Black, Arial, sans-serif`; } g.fillText(o.sub, w / 2, h * .74); }
  });
}
/** papan nama menyala */
export function signBoard(W: { glows: THREE.MeshStandardMaterial[] }, par: THREE.Object3D, text: string, bg: string, fg: string, s: V3, p: V3, sub?: string, r?: V3) {
  const t = textT('sg', text, { bg, fg, sub, glow: 'rgba(255,240,200,.5)', h: sub ? 384 : 256 });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: new THREE.Color('#ffffff'), emissiveMap: t, emissiveIntensity: .3 }); W.glows.push(m);
  return box(m, s, p, par, r);
}

// ---------------------------------------------------------------- lingkungan
export interface Env {
  scene: THREE.Scene; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; skyMat: THREE.ShaderMaterial; glows: THREE.MeshStandardMaterial[];
  /** titik lampu (posisi + warna); kolam PointLight dipindah ke lampu terdekat kamera */
  lampPts: { p: THREE.Vector3; col: string; i: number; r: number; night?: boolean }[]; pool: THREE.PointLight[];
  rain: THREE.LineSegments | null; wetMats: THREE.MeshStandardMaterial[]; tod: number; indoorSky?: boolean;
}
export function makeEnv(sky: { top: string; mid: string; bot: string } = { top: '#4f8fd8', mid: '#bcdcf4', bot: '#f2e6d0' }): Env {
  const scene = new THREE.Scene();
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color(sky.top) }, mid: { value: new THREE.Color(sky.mid) }, bot: { value: new THREE.Color(sky.bot) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float y = vP.y; vec3 c = y > 0.12 ? mix(mid, top, smoothstep(0.12, 0.6, y)) : mix(bot, mid, smoothstep(-0.05, 0.12, y)); gl_FragColor = vec4(c, 1.0); }' });
  const sk = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), skyMat); sk.frustumCulled = false; sk.renderOrder = -1; scene.add(sk);
  scene.fog = new THREE.Fog('#cfdbe6', 22, 80);
  const hemi = new THREE.HemisphereLight('#cfe4ff', '#8a7a68', 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d8', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera as THREE.OrthographicCamera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 60; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
  const pool: THREE.PointLight[] = []; for (let i = 0; i < 4; i++) { const L = new THREE.PointLight('#ffcf8a', 0, 4, 1.6); scene.add(L); pool.push(L); }
  return { scene, sun, hemi, skyMat, glows: [], lampPts: [], pool, rain: null, wetMats: [], tod: 0 };
}
/** matahari & kolam lampu mengikuti pusat perhatian (tokoh/kamera) */
export function followLights(E: Env, focus: THREE.Vector3, cam: THREE.Vector3) {
  const k = E.tod; E.sun.target.position.copy(focus); E.sun.position.set(focus.x - 8 - k * 4, 14 - Math.min(k, 1) * 8, focus.z + 10);
  const night = Math.max(0, k - .6) / 1.4;
  const near = E.lampPts.map(l => ({ l, d: l.p.distanceToSquared(cam) * .6 + l.p.distanceToSquared(focus) * .4 })).sort((a, b) => a.d - b.d).slice(0, E.pool.length);
  E.pool.forEach((L, i) => { const n = near[i]; if (!n) { L.intensity = 0; return; } L.position.copy(n.l.p); L.color.set(n.l.col); L.distance = n.l.r; L.intensity = n.l.night ? n.l.i * night * 1.6 : n.l.i * (1 + night * 1.4); });
}
/** suasana: 0 = siang, 1 = senja, 2 = malam (pecahan = transisi halus) */
export function setTime(E: Env, k: number, renderer?: THREE.WebGLRenderer) {
  E.tod = k;
  const c = (a: string, b: string, cc: string) => { const A = new THREE.Color(a), B = new THREE.Color(b), C = new THREE.Color(cc); return k <= 1 ? A.lerp(B, k) : B.lerp(C, Math.min(1, k - 1)); };
  E.skyMat.uniforms.top.value = c('#4f8fd8', '#3a4f8a', '#0b1a44'); E.skyMat.uniforms.mid.value = c('#bcdcf4', '#f0a878', '#1d3170'); E.skyMat.uniforms.bot.value = c('#f2e6d0', '#ffcf9a', '#3a3f6a');
  (E.scene.fog as THREE.Fog).color = c('#cfdbe6', '#e8b896', '#1d2850');
  E.sun.intensity = k <= 1 ? 2.6 - k * 1.3 : 1.3 - (k - 1) * 1.05; E.sun.color = c('#fff0d8', '#ffb070', '#8aa0ff');
  E.hemi.intensity = k <= 1 ? 1.15 - k * .3 : .85 - (k - 1) * .5; // malam: ruangan lebih remang, lampu lebih terasa E.hemi.color = c('#cfe4ff', '#f4c8a8', '#6a80c8');
  const night = Math.max(0, k - .6) / 1.4; for (const g of E.glows) g.emissiveIntensity = (g.userData.base ??= g.emissiveIntensity || 1) * (.3 + night * 2.2);
  if (renderer) renderer.toneMappingExposure = 1.05 + Math.max(0, k - .8) * .12;
}
/** hujan: garis tipis jatuh mengikuti kamera; permukaan basah mengkilap */
export function setRain(E: Env, amount: number, t: number, cam: THREE.Camera) {
  if (!E.rain && amount > 0) {
    const N = 2600; const pos = new Float32Array(N * 6); const R = rng(99);
    for (let i = 0; i < N; i++) { const x = (R() - .5) * 16, y = R() * 8, z = (R() - .5) * 16; pos.set([x, y, z, x + .02, y - .28, z], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    E.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: .45, depthWrite: false })); E.rain.frustumCulled = false; E.scene.add(E.rain);
  }
  if (E.rain) { E.rain.visible = amount > .01; (E.rain.material as THREE.LineBasicMaterial).opacity = .5 * amount; const p = cam.position; E.rain.position.set(p.x, ((-t * 9) % 8 + 8) % 8 - 4, p.z); }
  for (const m of E.wetMats) { m.userData.r0 ??= m.roughness; m.roughness = m.userData.r0 - amount * (m.userData.r0 - .2); m.metalness = amount * .25; m.color.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#8a8f9a'), amount * .8)); }
}
