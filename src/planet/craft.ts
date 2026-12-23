/**
 * Planet — wahana & cerita bebas (tahap 4): roket meluncur (landasan, api, asap), roket di angkasa, satelit, astronaut (melayang/melambai/menunjuk/berjalan),
 * permukaan Bulan/Mars/planet asing (+ bendera Merah Putih, pendarat), stasiun luar angkasa rinci, sosok alien samar (siluet bermata menyala).
 */
import { THREE, sky, NOISE, VS, BILL, ease, easeIO, lerp, rng, fitDist, tex } from './kit';
import { makeEarth, makeBody, makeStation, sunFlare, REGIONS, earthFace, panelTex } from './bodies';
import type { ShotFn, Live, PlanetSpec } from './shots';
import { frameUp } from './shots';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// ------------------------------------------------------------------ lingkungan pantulan (visor helm, logam) — dibuat sekali per renderer
let ENV: THREE.Texture | null = null; let ENV_R: THREE.WebGLRenderer | null = null;
function envPre(scene: THREE.Scene, k = .5) { return (R: THREE.WebGLRenderer) => { if (!ENV || ENV_R !== R) { const pm = new THREE.PMREMGenerator(R); ENV = pm.fromScene(new RoomEnvironment(), .04).texture; ENV_R = R; pm.dispose(); } if (scene.environment !== ENV) { scene.environment = ENV; scene.environmentIntensity = k; } }; }
const STD = (c: number, r = .7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

// ------------------------------------------------------------------ astronaut bersendi
export interface Astro { root: THREE.Group; arm: THREE.Group[]; fore: THREE.Group[]; leg: THREE.Group[]; shin: THREE.Group[]; torso: THREE.Group; head: THREE.Group }
export function makeAstronaut(flag = true): Astro {
  const suit = STD(0xeceae4, .78), soft = STD(0xd8d5cc, .85), dark = STD(0x3b3d42, .6, .3), ring = STD(0x9aa0a8, .35, .8);
  const visor = new THREE.MeshPhysicalMaterial({ color: 0xd9a63a, metalness: 1, roughness: .08, clearcoat: 1, clearcoatRoughness: .05 });
  const cap = (r: number, l: number, m: THREE.Material) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 20), m);
  const root = new THREE.Group(); const torso = new THREE.Group(); torso.position.y = 1.05; root.add(torso);
  const body = cap(.24, .34, suit); body.scale.set(1, 1, .82); torso.add(body);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(.46, .58, .22), soft); pack.position.set(0, .05, -.26); torso.add(pack);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(.22, .14, .06), dark); panel.position.set(0, .02, .21); torso.add(panel);
  if (flag) { const fl = new THREE.Mesh(new THREE.PlaneGeometry(.12, .08), new THREE.MeshBasicMaterial({ map: flagTex() })); fl.position.set(-.21, .2, .1); fl.rotation.y = -1.1; torso.add(fl); }
  const head = new THREE.Group(); head.position.y = .42; torso.add(head);
  const hel = new THREE.Mesh(new THREE.SphereGeometry(.2, 48, 32), suit); head.add(hel); const vis = new THREE.Mesh(new THREE.SphereGeometry(.185, 48, 32, -1.1, 2.2, .55, 1.4), visor); vis.position.z = .035; head.add(vis);
  const nr = new THREE.Mesh(new THREE.TorusGeometry(.17, .025, 12, 32), ring); nr.rotation.x = Math.PI / 2; nr.position.y = -.16; head.add(nr);
  const arm: THREE.Group[] = [], fore: THREE.Group[] = [], leg: THREE.Group[] = [], shin: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * .3, .22, 0); torso.add(sh); const ua = cap(.085, .2, suit); ua.position.y = -.15; sh.add(ua);
    const el = new THREE.Group(); el.position.y = -.3; sh.add(el); const fa = cap(.078, .18, suit); fa.position.y = -.13; el.add(fa); const gl = cap(.07, .05, soft); gl.position.y = -.29; el.add(gl);
    arm.push(sh); fore.push(el);
    const hp = new THREE.Group(); hp.position.set(s * .12, -.3, 0); torso.add(hp); const th = cap(.1, .26, suit); th.position.y = -.2; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -.42; hp.add(kn); const sn = cap(.095, .24, suit); sn.position.y = -.18; kn.add(sn); const bt = new THREE.Mesh(new THREE.BoxGeometry(.17, .11, .27), soft); bt.position.set(0, -.38, .04); kn.add(bt);
    leg.push(hp); shin.push(kn); }
  return { root, arm, fore, leg, shin, torso, head };
}
let FT: THREE.CanvasTexture | null = null; function flagTex() { if (FT) return FT; const c = document.createElement('canvas'); c.width = 96; c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#d7192b'; g.fillRect(0, 0, 96, 32); g.fillStyle = '#f4f4f4'; g.fillRect(0, 32, 96, 32); FT = new THREE.CanvasTexture(c); FT.colorSpace = THREE.SRGBColorSpace; return FT; }
/** gerak astronaut: float, wave, point, walk (lompat kecil di Bulan), stand */
export function poseAstro(a: Astro, mode: string, t: number) {
  const s = Math.sin, c = Math.cos; a.arm.forEach(x => x.rotation.set(0, 0, 0)); a.fore.forEach(x => x.rotation.set(0, 0, 0)); a.leg.forEach(x => x.rotation.set(0, 0, 0)); a.shin.forEach(x => x.rotation.set(0, 0, 0)); a.torso.rotation.set(0, 0, 0); a.torso.position.y = 1.05;
  if (mode === 'float') { a.arm[0].rotation.z = -.5 - .1 * s(t * .8); a.arm[1].rotation.z = .55 + .1 * s(t * .7 + 1); a.fore[0].rotation.x = -.4; a.fore[1].rotation.x = -.5; a.leg[0].rotation.x = .2 + .1 * s(t * .6); a.leg[1].rotation.x = -.15; a.shin[0].rotation.x = .5; a.shin[1].rotation.x = .3; a.torso.rotation.x = .08 * s(t * .5); }
  else if (mode === 'wave') { a.arm[1].rotation.z = 2.5; a.fore[1].rotation.z = .35 * s(t * 5); a.arm[0].rotation.z = -.15; a.head.rotation.y = .1 * s(t); }
  else if (mode === 'point') { a.arm[1].rotation.x = -1.4; a.arm[1].rotation.z = .15; a.arm[0].rotation.z = -.15; a.head.rotation.y = .25; }
  else if (mode === 'walk') { const ph = t * 3.2; a.leg[0].rotation.x = .45 * s(ph); a.leg[1].rotation.x = -.45 * s(ph); a.shin[0].rotation.x = .3 + .3 * s(ph + 1); a.shin[1].rotation.x = .3 - .3 * s(ph + 1); a.arm[0].rotation.x = -.3 * s(ph); a.arm[1].rotation.x = .3 * s(ph); a.arm[0].rotation.z = -.2; a.arm[1].rotation.z = .2; a.torso.position.y = 1.05 + Math.abs(s(ph)) * .14; }
  else { a.arm[0].rotation.z = -.12; a.arm[1].rotation.z = .12; a.head.rotation.y = .15 * s(t * .4); }
  void c;
}

// ------------------------------------------------------------------ roket (dua tingkat, sirip, mesin) + api mesin
function makeRocket(): THREE.Group {
  const G = new THREE.Group(); const white = STD(0xf2f2ee, .45, .1), dark = STD(0x26282c, .5, .3), metal = STD(0x8a8d92, .3, .9), red = STD(0xc0222c, .5, .1);
  const seg = (r1: number, r2: number, h: number, y: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 64), m); o.position.y = y; G.add(o); return o; };
  seg(.5, .5, 7, 3.5, white); seg(.505, .505, .25, 6.2, dark); seg(.505, .505, .12, 1.2, red); seg(.42, .5, 3, 8.6, white); seg(.42, .42, .2, 10.2, dark);
  const fair = new THREE.Mesh(new THREE.SphereGeometry(.42, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), white); fair.scale.y = 2.2; fair.position.y = 10.3; G.add(fair);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.1, .7), dark); const a = i * Math.PI / 2; f.position.set(Math.cos(a) * .6, .65, Math.sin(a) * .6); f.rotation.y = -a; G.add(f); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, r = i === 4 ? 0 : .26; const n = new THREE.Mesh(new THREE.CylinderGeometry(.09, .17, .35, 24, 1, true), metal); n.position.set(Math.cos(a) * r, -.15, Math.sin(a) * r); G.add(n); }
  return G;
}
function flame(len = 3, w = .45): THREE.Mesh {
  const g = new THREE.CylinderGeometry(w * .35, w, len, 32, 1, true); g.translate(0, -len / 2, 0);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: NOISE + `uniform float t,k;varying vec2 vUv;void main(){float y=vUv.y;float n=noise(vec3(vUv.x*12.,y*8.-t*30.,t))*.5+.5;float a=pow(y,1.4)*(.55+n*.7);vec3 c=mix(vec3(1.,.35,.05),vec3(1.,.92,.7),pow(y,3.));gl_FragColor=vec4(c*a*k*1.6,1.);}` }));
}
/** asap/awan berbintik lembut (titik lunak, menyebar) */
function smoke(n: number, R: () => number): { pts: THREE.Points; upd: (t: number, src: THREE.Vector3, k: number, fire: number) => void } {
  const pos = new Float32Array(n * 3), sz = new Float32Array(n), al = new Float32Array(n), seed = Array.from({ length: n }, () => [R(), R(), R(), R()]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('al', new THREE.BufferAttribute(al, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 1 }, fire: { value: 0 } }, vertexShader: `attribute float sz,al;uniform float px;varying float a;varying float h;void main(){a=al;vec4 mv=modelViewMatrix*vec4(position,1.);h=position.y;gl_PointSize=sz*(300./-mv.z)*px;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float fire;varying float a;varying float h;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);float s=smoothstep(.5,.1,r)*(.8+.2*sin(q.x*20.+q.y*13.));vec3 c=mix(vec3(.82,.8,.78),vec3(1.,.55,.2),fire*smoothstep(4.,0.,h));gl_FragColor=vec4(c*(.75+.25*(1.-r)),s*a*.55);}` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  return { pts, upd: (t, src, k, fire) => { m.uniforms.fire.value = fire; for (let i = 0; i < n; i++) { const [a, b, c2, d] = seed[i]; const life = 4 + d * 4; const age = ((t * (.6 + a * .5) + b * life) % life); const u = age / life; const dir = a * Math.PI * 2;
    const spread = (.8 + u * 12) * (1 + c2); const x = src.x + Math.cos(dir) * spread, z = src.z + Math.sin(dir) * spread * .6, y = Math.max(.2, src.y + (u < .15 ? -u * 6 : -.9 + u * 3 * c2));
    pos.set([x, y, z], i * 3); sz[i] = (1.6 + u * 12) * (.6 + d); al[i] = k * Math.sin(Math.min(1, u * 3) * Math.PI / 2) * (1 - u) * (t > b * 1.2 ? 1 : 0) * 1.4; }
    g.attributes.position.needsUpdate = true; g.attributes.sz.needsUpdate = true; g.attributes.al.needsUpdate = true; } };
}
// ------------------------------------------------------------------ peluncuran roket (senja, menara, asap mengepul, kamera ikut naik)
function launch(sp: PlanetSpec, aspect: number, seed: number): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(42, aspect, .1, 5000);
  const skyM = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { up: { value: 0 } }, vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float up;varying vec3 d;void main(){float h=d.y;vec3 c=mix(vec3(1.,.55,.32),vec3(.18,.25,.5),smoothstep(-.02,.25,h));c=mix(c,vec3(.01,.015,.04),smoothstep(.2,.8,h+up*.4));gl_FragColor=vec4(c,1.);}` })); scene.add(skyM);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), STD(0x2a2a2c, .95)); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1400), new THREE.MeshStandardMaterial({ color: 0x1d2a40, roughness: .25, metalness: .2 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -.05, -1100); scene.add(sea);
  const sun = new THREE.DirectionalLight(0xffb27a, 2.2); sun.position.set(-60, 12, -100); scene.add(sun); scene.add(new THREE.HemisphereLight(0x6a7fb0, 0x201814, .9)); const fill = new THREE.DirectionalLight(0x9fb2d8, 1.1); fill.position.set(30, 10, 40); scene.add(fill);
  const fire = new THREE.PointLight(0xff8a3a, 0, 60, 1.5); scene.add(fire);
  const rocket = makeRocket(); scene.add(rocket); const fl = flame(4, .55); rocket.add(fl); fl.position.y = -.3;
  // menara peluncuran (rangka)
  const tower = new THREE.Group(); const tm = STD(0x7a4b2a, .7, .4); for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.12, 14, .12), tm); p.position.set(-2.2 + (i % 2) * 1.2, 7, -.6 + Math.floor(i / 2) * 1.2); tower.add(p); }
  for (let y = 0; y < 14; y += .8) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, .06, .06), tm); b.position.set(-1.6, y, -.6); tower.add(b); const b2 = b.clone(); b2.position.z = .6; tower.add(b2); const d = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.1, .06), tm); d.position.set(-2.2, y + .4, 0); d.rotation.x = .8; tower.add(d); }
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, .15, .3), tm); arm.position.set(-1.2, 10, 0); tower.add(arm); scene.add(tower);
  const sm = smoke(420, R); scene.add(sm.pts); const v = aspect < 1; const T0 = 1.1;
  const lights = Array.from({ length: 30 }, (_, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); l.position.set((R() - .5) * 200, .3, -40 - R() * 200); scene.add(l); return l; }); void lights;
  return { scene, cam, bloom: [.55, .5, .72], anchor: () => rocket.position.clone(),
    upd: (lt, dur) => { const go = Math.max(0, lt - T0); const y = go * go * 1.6; rocket.position.y = y; rocket.rotation.z = -Math.min(.08, go * .012); const ign = Math.min(1, lt / T0);
      (fl.material as THREE.ShaderMaterial).uniforms.t.value = lt; (fl.material as THREE.ShaderMaterial).uniforms.k.value = .3 + ign * .9; fl.scale.set(1, .6 + ign * .6 + go * .25, 1); fire.position.set(0, y - 1, 0); fire.intensity = 40 * ign; arm.rotation.y = Math.min(1.2, lt * .8);
      sm.upd(lt, new THREE.Vector3(0, .4, 0), ign, 1); skyM.material.uniforms.up.value = Math.min(1, y / 300);
      const k = easeIO(lt / Math.max(2, dur)); const cy = lerp(4, Math.max(6, y * .85 + 4), ease(go / 5)); cam.position.set(v ? 13 : 16, lerp(1.6, cy * .4, ease(go / 6)), v ? 26 : 22); cam.lookAt(0, Math.max(5, y + 3 - (1 - k) * 2), 0);
      if (go > 0 && go < 3) { cam.position.x += Math.sin(lt * 50) * .06 * (1 - go / 3); cam.position.y += Math.cos(lt * 47) * .05 * (1 - go / 3); } } } as Live;
}
// ------------------------------------------------------------------ roket di angkasa di atas Bumi
function rocketSpace(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 4000); sky(scene, { milky: .7, seed });
  const sunDir = new THREE.Vector3(.9, .3, .3).normalize(); const E = makeEarth(sunDir); E.scale.setScalar(14); E.position.set(0, -15.2, -3); E.rotation.x = -1.3; scene.add(E); const f = REGIONS[sp.focus ?? ''] ?? REGIONS.indonesia; (E.userData.spin as THREE.Object3D).rotation.y = earthFace(f[0], f[1])[1];
  const L = new THREE.DirectionalLight(0xfff4e8, 3.2); L.position.copy(sunDir); scene.add(L); scene.add(new THREE.HemisphereLight(0x6f9fe0, 0x000000, .4));
  const r = makeRocket(); r.scale.setScalar(.16); r.rotation.set(0, 0, -1.25); scene.add(r); const fl = flame(4, .55); r.add(fl); fl.position.y = -.3; const v = aspect < 1;
  return { scene, cam, bloom: [.4, .5, .78], anchor: () => r.position.clone(), upd: (lt, dur) => { const k = lt / Math.max(1, dur); r.position.set(lerp(-1.2, 1.4, k), lerp(-.2, .35, k), 0); (fl.material as THREE.ShaderMaterial).uniforms.t.value = lt; E.userData.upd(lt);
    cam.position.set(lerp(-.6, .8, k), .5, v ? 6.2 : 4.6); cam.lookAt(r.position.x * .6, 0, 0); } } as Live;
}
// ------------------------------------------------------------------ satelit (panel surya, foil emas, antena piring) mengorbit Bumi
function makeSatellite(): THREE.Group {
  const G = new THREE.Group(); const foil = new THREE.MeshStandardMaterial({ color: 0xd6a540, roughness: .3, metalness: .9 }); const white = STD(0xe6e6e2, .5, .2);
  const panelM = new THREE.MeshStandardMaterial({ map: panelTex(), roughness: .3, metalness: .4 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(.6, .7, .6), foil); G.add(body);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .5, 8), white); arm.rotation.z = Math.PI / 2; arm.position.x = s * .55; G.add(arm); const p = new THREE.Mesh(new THREE.BoxGeometry(1.6, .02, .6), panelM); p.position.x = s * 1.6; G.add(p); }
  const dish = new THREE.Mesh(new THREE.SphereGeometry(.38, 32, 12, 0, Math.PI * 2, 0, .9), white); dish.rotation.x = Math.PI; dish.position.y = .62; G.add(dish); const feed = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .35, 6), white); feed.position.y = .5; G.add(feed);
  return G;
}
function satellite(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 4000); sky(scene, { milky: .7, seed }); scene.userData.pre = 1;
  const sunDir = new THREE.Vector3(.8, .4, .45).normalize(); const E = makeEarth(sunDir); E.scale.setScalar(10); E.position.set(0, -11.2, -4); E.rotation.x = -1.2; scene.add(E); const f = REGIONS[sp.focus ?? ''] ?? REGIONS.indonesia; (E.userData.spin as THREE.Object3D).rotation.y = earthFace(f[0], f[1])[1];
  const L = new THREE.DirectionalLight(0xfff4e8, 3.2); L.position.copy(sunDir); scene.add(L); scene.add(new THREE.HemisphereLight(0x6f9fe0, 0x000000, .35));
  const S = makeSatellite(); S.scale.setScalar(.55); scene.add(S); const v = aspect < 1;
  return { scene, cam, bloom: [.25, .45, .9], pre: envPre(scene, .6), anchor: () => S.position.clone(), upd: (lt, dur) => { const k = easeIO(lt / Math.max(1, dur)); S.rotation.set(.3, lt * .12, .15); S.position.set(lerp(.3, -.3, k), .3, 0); E.userData.upd(lt); (E.userData.spin as THREE.Object3D).rotation.y += .0002;
    cam.position.set(lerp(1.6, -.8, k), .9, v ? 5.4 : 4); cam.lookAt(0, .05, 0); } } as Live;
}
// ------------------------------------------------------------------ astronaut melayang di dekat stasiun, Bumi di bawah
function astronaut(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(34, aspect, .01, 4000); sky(scene, { milky: .7, seed });
  const sunDir = new THREE.Vector3(.85, .35, .45).normalize(); const E = makeEarth(sunDir); E.scale.setScalar(12); E.position.set(0, -14, -6); E.rotation.x = -1.25; scene.add(E); const f = REGIONS[sp.focus ?? ''] ?? REGIONS.indonesia; (E.userData.spin as THREE.Object3D).rotation.y = earthFace(f[0], f[1])[1];
  const L = new THREE.DirectionalLight(0xfff4e8, 3.4); L.position.copy(sunDir); scene.add(L); scene.add(new THREE.HemisphereLight(0x7aa6e8, 0x05070a, .5));
  const A = makeAstronaut(); A.root.scale.setScalar(.5); scene.add(A.root); const st = makeDetailedStation(); st.scale.setScalar(.55); st.position.set(-2.4, .9, -3.5); st.rotation.set(.15, .5, .05); scene.add(st);
  const mode = sp.fx === 'wave' || sp.fx === 'point' ? sp.fx : 'float'; const v = aspect < 1;
  return { scene, cam, bloom: [.25, .45, .9], pre: envPre(scene, .55), anchor: () => A.root.position.clone().add(new THREE.Vector3(0, .9, 0)), upd: (lt, dur) => { const k = easeIO(lt / Math.max(1, dur)); poseAstro(A, mode, lt); A.root.position.set(0, -.5 + Math.sin(lt * .5) * .05, 0); A.root.rotation.set(.1 + Math.sin(lt * .3) * .05, .45 - lt * .03, .08);
    E.userData.upd(lt); st.rotation.y = .5 + lt * .01; cam.position.set(lerp(.8, .2, k), .45, (v ? 3.6 : 2.6) * lerp(1.1, .9, k)); cam.lookAt(0, .05, 0); } } as Live;
}
// ------------------------------------------------------------------ permukaan Bulan / Mars / planet asing (+ astronaut berjalan, bendera, pendarat)
const hh = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vn(x: number, y: number) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return (hh(ix, iy) * (1 - u) + hh(ix + 1, iy) * u) * (1 - v) + (hh(ix, iy + 1) * (1 - u) + hh(ix + 1, iy + 1) * u) * v - .5; }
function noiseH(x: number, z: number, o: number) { let s = 0, a = 2.2, f = .025; for (let i = 0; i < 6; i++) { s += a * vn(x * f + o, z * f - o); a *= .5; f *= 2.05; } return s; }
function terrain(kind: string, R: () => number): THREE.Mesh {
  const g = new THREE.PlaneGeometry(400, 400, 256, 256); g.rotateX(-Math.PI / 2); const p = g.attributes.position; const o = R() * 50; const cr = Array.from({ length: kind === 'moon' ? 70 : 12 }, () => ({ x: (R() - .5) * 120, z: -8 - R() * 140, r: 1 + Math.pow(R(), 3) * 14 })).filter(c => c.z + c.r * 1.4 < -5);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const far = Math.min(1, Math.hypot(x, z) / 120); let h = noiseH(x, z, o) * (kind === 'mars' ? 1.6 : 1) * (.12 + far * 2.4) + (kind === 'mars' ? Math.max(0, -z - 90) * .12 : 0);
    for (const c of cr) { const d = Math.hypot(x - c.x, z - c.z) / c.r; if (d < 1.4) h += d < 1 ? -(1 - d * d) * c.r * .18 : (1.4 - d) * c.r * .12; } p.setY(i, h); }
  g.computeVertexNormals(); const map = tex(kind === 'mars' ? 'mars.jpg' : kind === 'alien' ? 'eris.jpg' : 'moon.jpg'); const mm = map.clone(); mm.wrapS = mm.wrapT = THREE.RepeatWrapping; mm.repeat.set(10, 10);
  const col = kind === 'mars' ? 0xd08a62 : kind === 'alien' ? 0x7a6a8a : 0xb8b6b2; return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, map: mm, roughness: .98, metalness: 0 }));
}
function surface(sp: PlanetSpec, aspect: number, seed: number): Live {
  const kind = sp.body === 'mars' ? 'mars' : sp.fx === 'alien' ? 'alien' : 'moon'; const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, aspect, .05, 3000);
  if (kind === 'moon') { sky(scene, { milky: .9, seed }); } else { scene.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { m: { value: kind === 'mars' ? 1 : 0 } }, vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float m;varying vec3 d;void main(){float h=max(d.y,0.);vec3 a=m>.5?vec3(.86,.62,.42):vec3(.45,.25,.55);vec3 b=m>.5?vec3(.42,.3,.24):vec3(.06,.04,.12);gl_FragColor=vec4(mix(a,b,pow(h,.5)),1.);}` }))); scene.fog = new THREE.FogExp2(kind === 'mars' ? 0xc48a62 : 0x4a3060, .009); }
  const T = terrain(kind, R); scene.add(T);
  const sunD = new THREE.Vector3(-.7, kind === 'moon' ? .22 : .35, -.4).normalize(); const L = new THREE.DirectionalLight(0xfff4e8, kind === 'moon' ? 3.6 : 2.6); L.position.copy(sunD).multiplyScalar(100); scene.add(L); scene.add(new THREE.HemisphereLight(kind === 'mars' ? 0xe0a070 : 0x8a9ab8, 0x111111, kind === 'moon' ? .12 : .5));
  const sunF = sunFlare(kind === 'mars' ? 40 : 60, kind === 'mars' ? [.9, .95, 1] : [1, .95, .85]); sunF.position.copy(sunD).multiplyScalar(900); scene.add(sunF);
  // batu-batu
  const rg = new THREE.DodecahedronGeometry(1, 1); const rmat = new THREE.MeshStandardMaterial({ color: kind === 'mars' ? 0x8a5238 : 0x8f8d88, roughness: .95, flatShading: true }); const rocks = new THREE.InstancedMesh(rg, rmat, 120); const m4 = new THREE.Matrix4();
  for (let i = 0; i < 120; i++) { const x = (R() - .5) * 40, z = -R() * 50 + 4, s = .05 + Math.pow(R(), 3) * .7; m4.compose(new THREE.Vector3(x, s * .3, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 3, R() * 3, R() * 3)), new THREE.Vector3(s, s * .7, s)); rocks.setMatrixAt(i, m4); } scene.add(rocks);
  // Bumi di langit Bulan
  let E: THREE.Group | null = null; if (kind === 'moon') { E = makeEarth(new THREE.Vector3(-.7, .2, .5).normalize()); E.scale.setScalar(3.2); E.position.set(aspect < 1 ? -5 : -14, aspect < 1 ? 26 : 18, -90); scene.add(E); }
  const A = makeAstronaut(); A.root.scale.setScalar(.95); A.root.position.set(.6, 0, -2); if (kind !== 'alien') scene.add(A.root);
  const wantFlag = sp.fx === 'flag' || (kind === 'moon' && sp.fx !== 'lander'); let flagM: THREE.Mesh | null = null;
  if (wantFlag) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 2.2, 8), STD(0xcccccc, .3, .8)); pole.position.set(-1.1, 1.1, -3.6); scene.add(pole); const fg = new THREE.PlaneGeometry(1.1, .72, 20, 10); fg.translate(.55, 0, 0);
    flagM = new THREE.Mesh(fg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: flagTex() }, t: { value: 0 }, sun: { value: sunD } }, vertexShader: `uniform float t;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.z+=sin(p.x*5.-t*2.)*.05*p.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D map;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(map,vUv).rgb*.85,1.);}` })); flagM.position.set(-1.1, 1.85, -3.6); flagM.rotation.y = .25; flagM.scale.setScalar(.8); scene.add(flagM); }
  let lander: THREE.Group | null = null; if (kind === 'moon' && (sp.fx === 'lander' || sp.fx === 'walk')) { lander = makeLander(); lander.position.set(4.5, 0, -7); lander.rotation.y = -.6; scene.add(lander); }
  const v = aspect < 1; const walk = sp.fx === 'walk' || kind !== 'moon';
  return { scene, cam, bloom: [.3, .45, .85], pre: envPre(scene, .4), anchor: () => A.root.position.clone(),
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(1, dur)); poseAstro(A, walk ? 'walk' : sp.fx === 'wave' ? 'wave' : 'stand', lt); if (walk) { A.root.position.z = -2 - lt * .5; A.root.rotation.y = Math.PI * .95; } else { A.root.rotation.y = .5; }
      if (flagM) (flagM.material as THREE.ShaderMaterial).uniforms.t.value = lt * (kind === 'moon' ? 0 : 1); E?.userData.upd(lt);
      const tg = A.root.position.clone().add(new THREE.Vector3(0, 1.1, 0)); cam.position.set(lerp(2.6, 1.2, k), 1.3 + k * .3, tg.z + (v ? 6.2 : 4.6) * lerp(1.05, .9, k)); cam.lookAt(tg.x - .4, tg.y + (v ? .9 : .5), tg.z - 3); } } as Live;
}
function makeLander(): THREE.Group {
  const G = new THREE.Group(); const foil = new THREE.MeshStandardMaterial({ color: 0xc9a03e, roughness: .35, metalness: .85 }), grey = STD(0xb0b0aa, .5, .4), dark = STD(0x333438, .6, .3);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .9, 8), foil); base.position.y = 1.4; G.add(base); const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, .9, 1.2), grey); top.position.y = 2.3; G.add(top);
  const win = new THREE.Mesh(new THREE.BoxGeometry(.3, .25, .05), dark); win.position.set(-.3, 2.4, .62); G.add(win);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const l = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.9, 8), grey); l.position.set(Math.cos(a) * 1.25, .8, Math.sin(a) * 1.25); l.rotation.set(Math.sin(a) * .45, 0, -Math.cos(a) * .45); G.add(l);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(.22, .25, .06, 16), grey); pad.position.set(Math.cos(a) * 1.65, .03, Math.sin(a) * 1.65); G.add(pad); }
  return G;
}
// ------------------------------------------------------------------ stasiun rinci (modul, simpul, radiator, panel bersayap, kapsul berlabuh)
export function makeDetailedStation(): THREE.Group {
  const G = makeStation(); const white = STD(0xe9e7e1, .45, .2), dark = STD(0x2b2d31, .5, .3), rad = STD(0xf4f4f2, .6, .1);
  const node = new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), white); node.position.set(.65, 0, 0); G.add(node);
  const mod = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .9, 32), white); mod.rotation.x = Math.PI / 2; mod.position.set(.65, 0, .5); G.add(mod);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(.15, .35, 24), dark); cap.rotation.x = -Math.PI / 2; cap.position.set(.65, 0, 1.12); G.add(cap);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.9, .01, .32), rad); r.position.set(s * .9, .1, -.55); r.rotation.x = .1; G.add(r); }
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .06), dark); b.position.set(-2.4 + i * .95, .32, 0); G.add(b); }
  return G;
}
function stationDetail(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 3000); sky(scene, { milky: .7, seed });
  const sunDir = new THREE.Vector3(.9, .35, .4).normalize(); const E = makeEarth(sunDir); E.scale.setScalar(12); E.position.set(0, -12.9, -2); E.rotation.set(-1.4, 0, 0); scene.add(E);
  const f = REGIONS[sp.focus ?? ''] ?? REGIONS.indonesia; (E.userData.spin as THREE.Object3D).rotation.y = earthFace(f[0], f[1])[1];
  const L = new THREE.DirectionalLight(0xfff4e8, 3.4); L.position.copy(sunDir); scene.add(L); scene.add(new THREE.HemisphereLight(0x6f9fe0, 0x000000, .35));
  const st = makeDetailedStation(); st.rotation.set(.12, -.5, .08); scene.add(st); const A = makeAstronaut(); A.root.scale.setScalar(.22); A.root.position.set(.9, .45, .35); scene.add(A.root); const v = aspect < 1;
  return { scene, cam, bloom: [.25, .45, .9], pre: envPre(scene, .5), anchor: () => st.position.clone(), upd: (lt, dur) => { st.rotation.y = -.5 + lt * .035; st.position.x = .4 - lt * .07; poseAstro(A, 'float', lt); A.root.position.x = st.position.x + .5; A.root.rotation.y = lt * .1; E.userData.upd(lt);
    cam.position.set((v ? 3.4 : 2.6) - lt * .12, 1.5, (v ? 6.6 : 5.2) - lt * .1); cam.lookAt(0, -.25, 0); void dur; } } as Live;
}
// ------------------------------------------------------------------ sosok alien samar: planet asing berkabut, siluet tinggi bermata menyala di kejauhan
function alien(sp: PlanetSpec, aspect: number, seed: number): Live {
  const L0 = surface({ ...sp, fx: 'alien', body: undefined }, aspect, seed); const scene = L0.scene; const cam = L0.cam;
  const fig = new THREE.Group(); const blk = new THREE.MeshBasicMaterial({ color: 0x05030a, fog: true });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.22, 1.6, 8, 16), blk); body.position.y = 1.4; fig.add(body); const head = new THREE.Mesh(new THREE.SphereGeometry(.32, 24, 16), blk); head.scale.set(1, 1.35, 1); head.position.y = 2.55; fig.add(head);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.06, 1.5, 6, 10), blk); arm.position.set(s * .32, 1.3, 0); arm.rotation.z = s * .08; fig.add(arm); const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.08, 1, 6, 10), blk); leg.position.set(s * .12, .45, 0); fig.add(leg);
    const eye = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { k: { value: 1 } }, vertexShader: BILL, fragmentShader: `uniform float k;varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;gl_FragColor=vec4(vec3(.4,1.,.7)*(exp(-r*9.)*3.+exp(-r*3.)*.3)*k*smoothstep(1.,.6,r),1.);}` }));
    eye.position.set(s * .11, 2.6, .3); fig.add(eye); }
  fig.position.set(-.8, 0, -16); scene.add(fig); const v = aspect < 1;
  return { ...L0, bloom: [.5, .5, .6], upd: (lt, dur) => { const k = easeIO(lt / Math.max(1, dur)); fig.children.forEach(c => { const m = (c as THREE.Mesh).material as THREE.ShaderMaterial; if (m.uniforms?.k) m.uniforms.k.value = ((lt % 4) < .12 ? .1 : 1) * Math.min(1, lt / 1.5); });
    cam.position.set(.4, 1.5, lerp(v ? 4 : 2, v ? -2 : -5, k)); cam.lookAt(-.6, 2.2, -16); } } as Live;
}

export const craftShots: Record<string, ShotFn> = { launch, rocket: rocketSpace, satellite, astronaut, surface, 'station-detail': stationDetail, alien };
void fitDist; void frameUp; void VS; void makeBody;
