/**
 * Mesin 3D bersama (three.js) untuk semua gaya bertokoh.
 * - satu WebGLRenderer dipakai bergantian, hasilnya digambar ke kanvas 2D video (drawImage)
 * - bahan kartun (toon 3 tingkat) + garis tepi gelap (inverted hull) supaya senada dengan gaya 2D
 * - alat bantu bentuk: segmen antara dua titik (lengan/kaki), bola, kotak membulat
 */
import * as THREE from 'three';
export { THREE };

let RND: THREE.WebGLRenderer | null = null; let RW = 0, RH = 0; let FAILED = false;
/** apakah WebGL tersedia (sekali cek) */
export function has3D(): boolean {
  if (FAILED) return false; if (RND) return true;
  try { const c = document.createElement('canvas'); const g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) { FAILED = true; return false; } return true; } catch { FAILED = true; return false; }
}
export function renderer(W: number, H: number): THREE.WebGLRenderer | null {
  if (FAILED) return null;
  if (!RND) {
    try {
      const cv = document.createElement('canvas');
      RND = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
      RND.outputColorSpace = THREE.SRGBColorSpace; RND.shadowMap.enabled = true; RND.shadowMap.type = THREE.PCFShadowMap; RND.setPixelRatio(1);
      RND.toneMapping = THREE.NoToneMapping;
    } catch { FAILED = true; return null; }
  }
  // render pada resolusi ≤ 880 sisi pendek supaya cepat; hasilnya diperbesar saat digambar
  const sc = Math.min(1, 880 / Math.min(W, H)); const w = Math.round(W * sc), h = Math.round(H * sc);
  if (w !== RW || h !== RH) { RND.setSize(w, h, false); RW = w; RH = h; }
  return RND;
}
/** render lalu tempel ke kanvas 2D */
export function blit(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, scene: THREE.Scene, cam: THREE.Camera, W: number, H: number): boolean {
  const r = renderer(W, H); if (!r) return false;
  r.render(scene, cam); g.drawImage(r.domElement, 0, 0, W, H); return true;
}

// ------------------------------------------------------------------ bahan
let GRAD: THREE.DataTexture | null = null;
function gradMap() {
  if (GRAD) return GRAD; const d = new Uint8Array([150, 150, 150, 255, 205, 205, 205, 255, 240, 240, 240, 255, 255, 255, 255, 255]);
  GRAD = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); GRAD.minFilter = THREE.NearestFilter; GRAD.magFilter = THREE.NearestFilter; GRAD.generateMipmaps = false; GRAD.needsUpdate = true; return GRAD;
}
const MATS = new Map<string, THREE.Material>();
/** sinar tepi (rim light) + sedikit kilap supaya bentuk terasa bulat */
function rimify<T extends THREE.Material>(m: T, k = 1): T {
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
    'float rimK = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);\n outgoingLight += diffuseColor.rgb * pow(rimK, 2.6) * ' + (0.5 * k).toFixed(2) + ' + vec3(1.0, 0.97, 0.92) * pow(rimK, 7.0) * ' + (0.22 * k).toFixed(2) + ';\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'rim' + k; return m;
}
export { rimify };
/** bahan kartun berwarna (di-cache per warna) */
export function toon(col: string | number, o: { emissive?: string; key?: string; transparent?: boolean } = {}): THREE.MeshToonMaterial {
  const key = 'T' + col + (o.emissive ?? '') + (o.key ?? '') + (o.transparent ? 't' : '');
  let m = MATS.get(key) as THREE.MeshToonMaterial | undefined;
  if (!m) { m = rimify(new THREE.MeshToonMaterial({ color: new THREE.Color(col as any), gradientMap: gradMap() })); if (o.emissive) m.emissive = new THREE.Color(o.emissive); if (o.transparent) m.transparent = true; if (!o.key) MATS.set(key, m); }
  return m;
}
/** bahan unik (tidak di-cache) — untuk warna/opasitas yang dianimasikan */
export function toonU(col: string | number): THREE.MeshToonMaterial { return rimify(new THREE.MeshToonMaterial({ color: new THREE.Color(col as any), gradientMap: gradMap() })); }
export function basic(col: string | number, o: { transparent?: boolean; opacity?: number; side?: THREE.Side; add?: boolean } = {}) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(col as any), transparent: o.transparent ?? (o.opacity != null && o.opacity < 1) ?? false, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !o.add && !(o.opacity != null && o.opacity < 1) });
}

// garis tepi: cangkang terbalik yang digelembungkan sepanjang normal (tebal tetap dalam satuan dunia)
const OUTLINES = new Map<string, THREE.ShaderMaterial>();
export function outlineMat(w: number, col = '#2b1d26'): THREE.ShaderMaterial {
  const key = w.toFixed(4) + col; let m = OUTLINES.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { w: { value: w }, col: { value: new THREE.Color(col) }, op: { value: 1 } }, side: THREE.BackSide, transparent: true,
      vertexShader: 'uniform float w; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal); mv.xyz += n * w; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 col; uniform float op; void main(){ gl_FragColor = vec4(col, op); }',
    });
    OUTLINES.set(key, m);
  }
  return m;
}
/** beri garis tepi pada mesh (anak dengan geometri sama). w dalam satuan dunia, dibagi skala mesh supaya tetap */
export function outline(mesh: THREE.Mesh, w = .0045, col?: string): THREE.Mesh {
  const o = new THREE.Mesh(mesh.geometry, outlineMat(w, col)); o.name = 'outline'; o.renderOrder = -1; mesh.add(o); return o;
}

// ------------------------------------------------------------------ geometri bersama
const GEO = new Map<string, THREE.BufferGeometry>();
function geo<T extends THREE.BufferGeometry>(key: string, mk: () => T): T { let g = GEO.get(key) as T | undefined; if (!g) { g = mk(); GEO.set(key, g); } return g; }
export const G = {
  sphere: (seg = 24) => geo('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.round(seg * .7))),
  cyl: (seg = 18) => geo('c' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg, 1)),
  cone: (seg = 18) => geo('k' + seg, () => new THREE.CylinderGeometry(0, 1, 1, seg, 1)),
  box: () => geo('b', () => new THREE.BoxGeometry(1, 1, 1)),
  rbox: (r = .18) => geo('rb' + r, () => roundBox(1, 1, 1, r)),
  capsule: () => geo('cap', () => new THREE.CapsuleGeometry(1, 1, 8, 18)),
  torus: (arc = Math.PI * 2, tube = .25) => geo('t' + arc.toFixed(2) + tube, () => new THREE.TorusGeometry(1, tube, 10, 32, arc)),
  plane: () => geo('p', () => new THREE.PlaneGeometry(1, 1)),
  circle: () => geo('ci', () => new THREE.CircleGeometry(1, 32)),
  hemi: () => geo('hemi', () => new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
  halfDisc: () => geo('hd', () => new THREE.CircleGeometry(1, 24, Math.PI, Math.PI)),
  /** silinder meruncing: jari-jari bawah 1, atas = top (tinggi 1, sumbu Y) */
  taper: (top = .8, seg = 20) => geo('tp' + top + seg, () => new THREE.CylinderGeometry(top, 1, 1, seg, 1, false)),
  lathe: (key: string, pts: [number, number][], seg = 32) => geo('la' + key, () => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.computeVertexNormals(); return g; }),
};
/** kotak bersudut bulat (satuan 1) */
export function roundBox(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6); const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
  const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const c = new THREE.Vector3(Math.max(-hw, Math.min(hw, v.x)), Math.max(-hh, Math.min(hh, v.y)), Math.max(-hd, Math.min(hd, v.z)));
    const n = v.clone().sub(c); if (n.lengthSq() > 1e-9) n.normalize().multiplyScalar(r); v.copy(c).add(n); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

/** mesh berbahan kartun + garis tepi */
export function part(geom: THREE.BufferGeometry, col: string | THREE.Material, ow = .0045, ocol?: string): THREE.Mesh {
  const m = new THREE.Mesh(geom, typeof col === 'string' ? toon(col) : col); m.castShadow = true; m.receiveShadow = false; if (ow > 0) outline(m, ow, ocol); return m;
}
/** atur mesh silinder (tinggi 1, sumbu Y) agar membentang dari a ke b dengan jari-jari r */
const _Y = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function span(m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number) {
  _d.subVectors(b, a); const L = Math.max(1e-4, _d.length()); m.position.copy(a).addScaledVector(_d, .5);
  m.quaternion.setFromUnitVectors(_Y, _d.multiplyScalar(1 / L)); m.scale.set(r, L, r);
}

/** IK dua ruas 3D: dari pangkal S ke sasaran T, panjang L1/L2, arah tekuk "pole". Hasil: titik siku/lutut */
export function ik2(S: THREE.Vector3, T: THREE.Vector3, L1: number, L2: number, pole: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  const d = new THREE.Vector3().subVectors(T, S); let L = d.length(); const mx = L1 + L2 - 1e-4;
  if (L > mx) { d.multiplyScalar(mx / L); L = mx; T = S.clone().add(d); } L = Math.max(L, Math.abs(L1 - L2) + 1e-4);
  const u = d.clone().normalize(); const ca = Math.max(-1, Math.min(1, (L1 * L1 + L * L - L2 * L2) / (2 * L1 * L))); const sa = Math.sqrt(1 - ca * ca);
  const p = pole.clone().sub(u.clone().multiplyScalar(pole.dot(u))); if (p.lengthSq() < 1e-8) p.set(0, 0, 1); p.normalize();
  return out.copy(S).addScaledVector(u, L1 * ca).addScaledVector(p, L1 * sa);
}

// ------------------------------------------------------------------ kamera & proyeksi
export function project(v: THREE.Vector3, cam: THREE.Camera, W: number, H: number): [number, number, number] {
  const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z];
}
/** lebar terlihat (satuan dunia) pada jarak d dari kamera perspektif */
export function viewW(cam: THREE.PerspectiveCamera, d: number) { return 2 * d * Math.tan(cam.fov * Math.PI / 360) * cam.aspect; }
export function viewH(cam: THREE.PerspectiveCamera, d: number) { return 2 * d * Math.tan(cam.fov * Math.PI / 360); }

/** tekstur dari kanvas 2D (untuk benda pipih/papan) */
const TEX = new Map<string, THREE.CanvasTexture>();
export function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  let t = TEX.get(key); if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; draw(g);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX.set(key, t); return t;
}
export function disposeTree(o: THREE.Object3D) {
  o.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh) { const mats = Array.isArray(m.material) ? m.material : [m.material]; for (const x of mats) if (x && !MATS_HAS(x) && !(x as any).isShaderMaterial) x.dispose(); } });
}
function MATS_HAS(m: THREE.Material) { for (const v of MATS.values()) if (v === m) return true; return false; }
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (k: number) => { k = clamp01(k); return k * k * (3 - 2 * k); };
