/**
 * Planet — alat bersama: tekstur (dimuat malas dari data/planet/), renderer WebGL + bloom, langit berbintang, derau GLSL, kamera.
 * Tekstur planet: Solar System Scope (CC BY 4.0) & three.js (MIT) — lihat data/planet/LICENSE-planet.txt.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { assetUrl } from '../assets';
export { THREE };

// ------------------------------------------------------------------ derau GLSL (dipakai banyak shader)
export const NOISE = `
vec3 hash3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453123);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);vec3 u=f*f*(3.-2.*f);
return mix(mix(mix(dot(hash3(i),f),dot(hash3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(hash3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(hash3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
mix(mix(dot(hash3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(hash3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(hash3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(hash3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p*=2.03;a*=.5;}return s;}`;
/** vertex shader umum: posisi lokal, normal dunia, posisi dunia, uv */
export const VS = `varying vec3 vP,vN,vW;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
/** papan selalu menghadap kamera (korona, cahaya) */
export const BILL = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.));}`;

// ------------------------------------------------------------------ tekstur
const TEX = new Map<string, { t: THREE.Texture; p: Promise<void>; ok: boolean }>();
const TL = new THREE.TextureLoader(); TL.setCrossOrigin('anonymous');
/** tekstur dari data/planet/<nama>; langsung dikembalikan (terisi saat selesai dimuat) */
export function tex(name: string, srgb = true): THREE.Texture {
  const k = name + (srgb ? '' : '#lin'); const hit = TEX.get(k); if (hit) return hit.t;
  let done!: () => void; const p = new Promise<void>(r => { done = r; }); const t = new THREE.Texture();
  const e = { t, p, ok: false }; TEX.set(k, e);
  TL.load(assetUrl('data/planet/' + name), img => { t.image = img.image; t.needsUpdate = true; e.ok = true; done(); }, undefined, () => { e.ok = false; done(); });
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t;
}
/** tunggu semua tekstur yang sudah diminta selesai dimuat (ekspor) */
export function texPending(): Promise<void> { return Promise.all([...TEX.values()].map(e => e.p)).then(() => undefined); }
export function texAllReady(): boolean { for (const e of TEX.values()) if (!e.ok && !(e.t as any).__failed) { if (!e.t.image) return false; } return true; }

// ------------------------------------------------------------------ renderer + bloom (satu untuk semua adegan)
export let LOST = 0; let RR: THREE.WebGLRenderer | null = null; let COMP: EffectComposer | null = null; let RP: RenderPass | null = null; let BL: UnrealBloomPass | null = null; let SZ = [0, 0];
export function renderer(w: number, h: number): THREE.WebGLRenderer | null {
  if (RR && RR.getContext().isContextLost()) { try { RR.dispose(); } catch { /* */ } RR = null; COMP = null; RP = null; BL = null; SZ = [0, 0]; LOST++; }
  if (!RR) { try { RR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); } catch { return null; }
    RR.setPixelRatio(1); RR.outputColorSpace = THREE.SRGBColorSpace; RR.toneMapping = THREE.ACESFilmicToneMapping; RR.toneMappingExposure = 1.05; }
  if (SZ[0] !== w || SZ[1] !== h) { RR.setSize(w, h, false); SZ = [w, h]; if (COMP) { COMP.setSize(w, h); BL!.resolution.set(w, h); } }
  return RR;
}
/** render adegan dengan bloom (kuat, radius, ambang) */
export function renderBloom(scene: THREE.Scene, cam: THREE.Camera, bloom: [number, number, number]) {
  const R = RR!; if (!COMP) { COMP = new EffectComposer(R); RP = new RenderPass(scene, cam); BL = new UnrealBloomPass(new THREE.Vector2(SZ[0], SZ[1]), 1, .5, .9); COMP.addPass(RP); COMP.addPass(BL); COMP.addPass(new OutputPass()); COMP.setSize(SZ[0], SZ[1]); }
  RP!.scene = scene; RP!.camera = cam; BL!.strength = bloom[0]; BL!.radius = bloom[1]; BL!.threshold = bloom[2]; COMP.render();
  return R.domElement;
}

// ------------------------------------------------------------------ angka acak berbenih & pelunakan
export function rng(seed: number) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function hashStr(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export const easeIO = (k: number) => { k = Math.max(0, Math.min(1, k)); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const D2R = Math.PI / 180;

// ------------------------------------------------------------------ langit: Bima Sakti (foto) + bintang tajam
export function sky(scene: THREE.Scene, o: { milky?: number; rot?: number; stars?: number; seed?: number } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const mw = tex('milkyway.jpg');
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { map: { value: mw }, k: { value: o.milky ?? 1 } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform float k;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;c=pow(c,vec3(1.15))*1.9*k;gl_FragColor=vec4(c+vec3(.004,.005,.009),1.);}` });
  const sph = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), m); sph.rotation.set(.6, o.rot ?? 0, .3); g.add(sph);
  const R = rng(o.seed ?? 7); const N = o.stars ?? 5000; const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N); const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) { const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u); v.set(s * Math.cos(a), u, s * Math.sin(a)).multiplyScalar(800);
    pos.set([v.x, v.y, v.z], i * 3); const tc = R(); const c = tc < .12 ? [1, .78, .58] : tc < .3 ? [.72, .82, 1] : [1, 1, 1]; const br = Math.pow(R(), 5) * 1.8 + .12;
    col.set(c.map(x => x * br), i * 3); sz[i] = R() < .012 ? 3 : 1 + R() * 1.1; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); pg.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { px: { value: 1 } },
    vertexShader: `attribute float sz;uniform float px;varying vec3 c;void main(){c=color;gl_PointSize=sz*1.5*px;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 c;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,r);gl_FragColor=vec4(c*a*a*1.4,a);}` }));
  pts.frustumCulled = false; g.add(pts); g.userData.pts = pts; return g;
}
/** ukuran titik bintang mengikuti resolusi */
export function skyScale(scene: THREE.Scene, h: number) { scene.traverse(o => { const u = (o as any).material?.uniforms; if (u?.px) u.px.value = Math.max(.7, h / 1280); }); }

// ------------------------------------------------------------------ kamera
/** jarak kamera agar bola berjari-jari r memenuhi `fill` bagian sisi sempit layar */
export function fitDist(r: number, fill: number, fov: number, aspect: number) { const t = Math.tan(fov * D2R / 2); return r / (fill * t * Math.min(1, aspect)); }
/** buang memori GPU sebuah adegan (tekstur bersama tidak dibuang) */
export function disposeScene(s: THREE.Scene) {
  const shared = new Set([...TEX.values()].map(e => e.t));
  s.traverse(o => { const ex = o.userData?.extra as THREE.Scene | undefined; if (ex && ex !== s) { (ex.userData.rt as THREE.WebGLRenderTarget | undefined)?.dispose(); disposeScene(ex); } }); s.traverse(o => { const m = o as THREE.Mesh; (m as any).geometry?.dispose?.(); const mm = (m as any).material; if (mm) for (const q of Array.isArray(mm) ? mm : [mm]) { for (const v of Object.values(q as any)) { const tv = (v as any)?.value; if (tv && tv.isTexture && !shared.has(tv)) tv.dispose(); } q.dispose(); } });
  s.clear();
}
/** papan bertekstur kanvas (untuk teks/ikon di dunia 3D) */
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
