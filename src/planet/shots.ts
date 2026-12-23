/**
 * Planet — "shot" = satu adegan 3D siap putar: benda + langit + cahaya + gerak kamera. Dibangun sekali per adegan (di-cache di index.ts),
 * tiap bingkai hanya memanggil upd(lt, dur): lt = detik sejak adegan mulai, dur = panjang adegan.
 */
import { THREE, sky, fitDist, ease, easeIO, lerp, D2R, rng, NOISE, VS, tex } from './kit';
import { BODIES, makeBody, makeEarth, makeSun, makeStation, earthFace, REGIONS, sunFlare } from './bodies';
import { moreShots } from './shots2';

export interface PlanetSpec {
  /** jenis adegan: body (satu benda), earth-night, earth-dawn, earth-far, earthrise, station, … (lihat SHOTS) */ shot: string;
  /** benda langit untuk shot "body": earth, moon, sun, mercury, venus, mars, jupiter, saturn, uranus, neptune, pluto, ceres */ body?: string;
  /** gerak kamera: hold, push, pull, orbit, rise, flyby, close, reveal, zoom-out, tilt */ cam?: string;
  /** wilayah Bumi yang menghadap kamera (indonesia, asia, eropa, afrika, amerika…) */ focus?: string;
  /** label nama benda (false = tanpa label) */ label?: string | false;
  /** lanjutan adegan sebelumnya (benda & kamera sama, tanpa transisi) */ cont?: boolean;
  /** daftar benda (perbandingan ukuran / tata surya) */ bodies?: string[];
  /** efek tambahan (T3/T4) */ fx?: string;
  /** jangan digabung ke satu semesta (adegan terpisah) */ alone?: boolean;
  /** kartu info (T5) */ info?: { kind: string; value?: string; unit?: string; title?: string; a?: string; b?: string; va?: string; vb?: string; items?: string[] };
}
export interface Live { scene: THREE.Scene; cam: THREE.PerspectiveCamera; upd: (lt: number, dur: number) => void; bloom: [number, number, number];
  /** titik benda utama (dunia) untuk label */ anchor?: () => THREE.Vector3; anchorR?: () => number; exposure?: number;
  /** upd menerima waktu mutlak video (satu semesta) */ abs?: boolean;
  /** titik pandang kamera saat ini (untuk zoom penyambung) */ aim?: (kind?: string) => THREE.Vector3;
  /** zoom penyambung untuk adegan shader layar penuh (m > 1 = menjauh) */ zoom?: (m: number) => void;
  /** pra-render (shader layar penuh beresolusi rendah) */ pre?: (R: THREE.WebGLRenderer) => void;
  /** label nama banyak benda (tata surya, perbandingan, bulan-bulan) */ tags?: () => { p: THREE.Vector3; name: string; sub?: string; k?: number; r?: number; below?: boolean; side?: boolean; left?: boolean }[] }
export type ShotFn = (sp: PlanetSpec, aspect: number, seed: number) => Live;
export const CAMS = ['hold', 'push', 'pull', 'orbit', 'rise', 'flyby', 'close', 'reveal', 'zoom-out', 'tilt'] as const;

/** geser bidang pandang supaya benda sedikit di atas tengah (subtitle di bawah) */
export function frameUp(cam: THREE.PerspectiveCamera, aspect: number, k = 1) { const W = 1000, H = Math.round(1000 / aspect); cam.setViewOffset(W, H, 0, Math.round(H * (aspect < 1 ? .075 : .03) * k), W, H); }

// ------------------------------------------------------------------ kamera di sekitar bola (jari-jari r di titik asal)
export function bodyCam(cam: THREE.PerspectiveCamera, move: string, r: number, aspect: number, o: { az?: number; el?: number; fill?: number; target?: THREE.Vector3; rb?: number; lit?: number } = {}) {
  const fill = o.fill ?? (aspect < 1 ? .8 : .55); const d0 = fitDist(r, fill, cam.fov, aspect); const az0 = o.az ?? 0, el0 = o.el ?? 6; const tg = o.target ?? new THREE.Vector3();
  const place = (d: number, az: number, el: number, look = tg) => { cam.position.set(Math.sin(az * D2R) * Math.cos(el * D2R) * d, Math.sin(el * D2R) * d, Math.cos(az * D2R) * Math.cos(el * D2R) * d).add(tg); cam.lookAt(look); };
  return (lt: number, dur: number) => { const k = ease(lt / Math.max(1, dur)), kk = easeIO(lt / Math.max(1, dur)); const dr = lt * .6; // napas kecil
    switch (move) {
      case 'push': place(d0 * lerp(1.22, .84, kk), az0 + 3 * k, el0, tg); break;
      case 'pull': place(d0 * lerp(.84, 1.22, kk), az0 - 3 * k, el0, tg); break;
      case 'orbit': place(d0 * 1.02, az0 + lerp(-24, 24, kk), el0 + 3 * Math.sin(k * 3), tg); break;
      case 'rise': { place(d0 * 1.05, az0, lerp(-16, el0, kk)); const v = tg.clone(); v.y -= lerp(r * .55, 0, kk); cam.lookAt(v); break; }
      case 'flyby': { const x = lerp(1.1, -1.1, kk) * r; place(d0 * .95, az0 + lerp(26, -26, kk), el0); cam.position.x += x * .3; break; }
      case 'close': { const rb = o.rb ?? r; const ring = (o.rb ?? 1) > 1.3; if (ring) { place(rb * 2.25 - k * rb * .15, az0 + 38 * (o.lit ?? 1) + lerp(-6, 6, kk), 7); cam.lookAt(tg.clone().add(new THREE.Vector3(-(o.lit ?? 1) * .45, -.15, 0))); } else { place(rb * (aspect < 1 ? 2.05 : 1.75) - k * rb * .1, az0 + lerp(-10, 12, kk), el0 + 2); cam.lookAt(tg.clone().add(new THREE.Vector3(0, rb * (aspect < 1 ? .78 : .62), 0))); } break; }
      case 'reveal': place(lerp(r * 1.38, d0 * 1.05, kk), az0 + lerp(-14, 4, kk), el0 + lerp(10, 0, kk)); break;
      case 'zoom-out': place(d0 * Math.pow(18, kk * kk), az0 + 8 * k, el0); break;
      case 'tilt': { place(d0 * 1.02, az0 + 4 * k, el0); cam.rotation.z += lerp(.18, -.05, kk); break; }
      default: place(d0 * (1.04 - .06 * k), az0 + 5 * k + Math.sin(dr) * .3, el0 + Math.sin(dr * .7) * .3, tg);
    } };
}

// ------------------------------------------------------------------ shot: satu benda (Bumi/Bulan/Matahari/planet)
const SUN_SIDE = () => new THREE.Vector3(.78, .22, .58).normalize();
export function bodyShot(sp: PlanetSpec, aspect: number, seed: number): Live {
  const id = BODIES[sp.body ?? ''] ? sp.body! : 'earth'; const d = BODIES[id]; const R = rng(seed);
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(34, aspect, .01, 3000); sky(scene, { milky: id === 'sun' ? .4 : .85, rot: R() * 6, seed });
  const sunDir = SUN_SIDE(); if (R() < .5) sunDir.x *= -1; const B = id === 'sun' ? makeSun() : makeBody(id, sunDir, { surface: sp.fx === 'surface' }); scene.add(B);
  // Bumi: wilayah yang disebut menghadap kamera, matahari di sisi depan
  let baseY = R() * 6.28;
  if (id === 'earth') { const f = REGIONS[sp.focus ?? ''] ?? REGIONS.indonesia; const [rx, ry] = earthFace(f[0], f[1]); B.rotation.x = rx * .9; baseY = ry - .25; sunDir.set(.62 * Math.sign(sunDir.x), .18, .76).normalize(); }
  // cahaya untuk benda ber-bahan standar (bila ada)
  const L = new THREE.DirectionalLight(0xffffff, 3); L.position.copy(sunDir); scene.add(L);
  const move = sp.cam ?? 'hold'; const el = id === 'saturn' ? 13 + R() * 6 : id === 'uranus' ? 10 : 5; const az = id === 'sun' ? 0 : -sunDir.x * 14;
  const camF = bodyCam(cam, move, id === 'saturn' ? 1.55 : id === 'uranus' ? 1.2 : 1, aspect, { az, el, lit: Math.sign(sunDir.x) || 1, rb: id === 'sun' ? 1.15 : id === 'saturn' ? 1.5 : id === 'uranus' ? 1.2 : 1, fill: id === 'sun' ? (aspect < 1 ? .66 : .5) : undefined });
  const spin = B.userData.spin as THREE.Object3D; const isEarth = id === 'earth';
  return { scene, cam, bloom: id === 'sun' ? [.6, .5, .8] : [.22, .45, .9], anchor: () => new THREE.Vector3(), anchorR: () => id === 'saturn' ? 1.6 : 1,
    upd: (lt, dur) => { B.userData.upd?.(lt + (isEarth ? 0 : seed % 50)); if (isEarth) spin.rotation.y = baseY + lt * .02; else if (id !== 'sun') spin.rotation.y = baseY + lt * d.spin; camF(lt, dur); frameUp(cam, aspect); } };
}

// ------------------------------------------------------------------ Bumi malam: lampu kota, matahari di belakang
function earthNight(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(34, aspect, .01, 3000); sky(scene, { milky: 1, seed, rot: seed % 6 });
  const sunDir = new THREE.Vector3(-.85, .18, -.5).normalize(); const E = makeEarth(sunDir); scene.add(E);
  const f = REGIONS[sp.focus ?? ''] ?? REGIONS.indonesia; const [rx, ry] = earthFace(f[0], f[1]); E.rotation.x = rx * .85; const S = E.userData.spin as THREE.Object3D;
  const camF = bodyCam(cam, sp.cam ?? 'push', 1, aspect, { az: 10, el: 4, fill: aspect < 1 ? .95 : .75 });
  return { scene, cam, bloom: [.45, .5, .7], anchor: () => new THREE.Vector3(), upd: (lt, dur) => { E.userData.upd(lt); S.rotation.y = ry - .1 + lt * .02; camF(lt, dur); frameUp(cam, aspect); } };
}
// ------------------------------------------------------------------ fajar: Matahari terbit di balik tepi Bumi
function earthDawn(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(34, aspect, .01, 3000); sky(scene, { milky: 1, seed });
  const az = 2.35; const sunDir = new THREE.Vector3(); const setSun = (deg: number) => { const a = deg * D2R; sunDir.set(Math.sin(a) * Math.cos(az), Math.sin(a) * Math.sin(az), -Math.cos(a)).normalize(); };
  setSun(19); const E = makeEarth(sunDir); E.rotation.z = .41; scene.add(E); const S = E.userData.spin as THREE.Object3D; const f = REGIONS[sp.focus ?? ''] ?? REGIONS.asia; S.rotation.y = earthFace(f[0], f[1])[1] + 1.6;
  const sun = makeSun(3); scene.add(sun); const v = aspect < 1;
  return { scene, cam, bloom: [.7, .55, .82], anchor: () => new THREE.Vector3(-.42, .46, 0), upd: (lt, dur) => { const k = ease(lt / Math.max(3, dur * .8)); setSun(19.4 - 1.7 * k * (2 - k));
    cam.position.set(0, 0, (v ? 3.1 : 2.6) + lt * .025); sun.position.copy(cam.position).addScaledVector(sunDir, 420); cam.lookAt(-.42, .46, 0); sun.userData.upd(lt); E.userData.upd(lt); S.rotation.y += .0004; } };
}
// ------------------------------------------------------------------ menjauh dari Bumi sampai jadi titik biru
function earthFar(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(34, aspect, .01, 4000); sky(scene, { milky: 1, seed });
  const sunDir = new THREE.Vector3(.75, .25, .6).normalize(); const E = makeEarth(sunDir); E.rotation.x = .2; scene.add(E); const S = E.userData.spin as THREE.Object3D;
  const f = REGIONS[sp.focus ?? ''] ?? REGIONS.indonesia; const [, ry] = earthFace(f[0], f[1]); const d0 = fitDist(1, aspect < 1 ? .85 : .6, 34, aspect);
  return { scene, cam, bloom: [.35, .6, .7], anchor: () => new THREE.Vector3(), upd: (lt, dur) => { const k = ease(lt / Math.max(2, dur * .85)); cam.position.set(0, 0, d0 * Math.pow(30, k * k * (3 - 2 * k))); cam.lookAt(0, 0, 0); frameUp(cam, aspect, 1 - k);
    S.rotation.y = ry - .3 + lt * .05; E.userData.upd(lt); } };
}
// ------------------------------------------------------------------ Bulan: permukaan dekat (kawah prosedural + foto) — cakrawala
export function moonSurface(scale = 6): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex('moon.jpg') }, sun: { value: new THREE.Vector3(1, .3, .2).normalize() } }, vertexShader: VS,
    fragmentShader: NOISE + `uniform sampler2D map;uniform vec3 sun;varying vec3 vP,vN,vW;varying vec2 vUv;
    float crater(vec3 p){vec3 i=floor(p);vec3 f=fract(p);float h=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 o=hash3(i+g)*.5+.5;if(o.z<.62)continue;float r=length(g+o-f);float s=.08+.38*o.x*o.x;
      h+=(-smoothstep(s,0.,r)*.8+smoothstep(s*1.3,s,r)*smoothstep(s*.75,s,r)*.6)*(.4+o.y);}return h;}
    float height(vec3 p){return crater(p*28.)*.6+crater(p*95.)*.22+crater(p*330.)*.08+fbm(p*60.)*.35+fbm(p*500.)*.06;}
    void main(){vec3 p=normalize(vP);float e=.0015;vec3 n=normalize(vN);vec3 t1=normalize(cross(n,vec3(0,1,.01)));vec3 t2=cross(n,t1);
    float h0=height(p);float hx=height(normalize(p+t1*e));float hy=height(normalize(p+t2*e));vec3 N=normalize(n-(t1*(hx-h0)+t2*(hy-h0))/e*.004);
    vec3 alb=mix(vec3(.5),texture2D(map,vUv).rgb,.55)*(.85+.3*fbm(p*200.));float l=max(dot(N,sun),0.);gl_FragColor=vec4(alb*l*1.15+alb*.012,1.);}` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 256, 128), mat); m.scale.setScalar(scale); return m;
}
function earthrise(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(32, aspect, .01, 3000); sky(scene, { milky: .8, seed });
  const sunDir = new THREE.Vector3(1, .3, .2).normalize();
  const mo = moonSurface(6); (mo.material as THREE.ShaderMaterial).uniforms.sun.value.copy(sunDir); mo.position.set(0, -6.12, 0); mo.rotation.set(.3, 1.2, 0); scene.add(mo);
  const E = makeEarth(sunDir); E.scale.setScalar(.8); E.position.set(.3, 1.25, -14); scene.add(E); const S = E.userData.spin as THREE.Object3D; const f = REGIONS[sp.focus ?? ''] ?? REGIONS.afrika; S.rotation.y = earthFace(f[0], f[1])[1] - .6;
  const v = aspect < 1;
  return { scene, cam, bloom: [.25, .45, .9], anchor: () => E.position.clone(), upd: (lt, dur) => { const k = ease(lt / Math.max(3, dur * .9)); E.position.y = .45 + .8 * k * (2 - k) + (v ? 0 : -.25); S.rotation.y += 0; E.userData.upd(lt);
    cam.position.set(0, .05, (v ? 3.5 : 3.2) - lt * .05); cam.lookAt(0, .55, -10); } };
}
// ------------------------------------------------------------------ stasiun luar angkasa di atas Bumi
function stationShot(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 3000); sky(scene, { milky: .7, seed });
  const sunDir = new THREE.Vector3(.9, .35, .4).normalize(); const E = makeEarth(sunDir); E.scale.setScalar(12); E.position.set(0, -12.9, -2); E.rotation.set(-1.4, 0, 0); scene.add(E);
  const S = E.userData.spin as THREE.Object3D; const f = REGIONS[sp.focus ?? ''] ?? REGIONS.indonesia; S.rotation.y = earthFace(f[0], f[1])[1];
  const L = new THREE.DirectionalLight(0xfff4e8, 3.4); L.position.copy(sunDir); scene.add(L); scene.add(new THREE.HemisphereLight(0x6f9fe0, 0x000000, .35));
  const st = makeStation(); st.rotation.set(.12, -.5, .08); scene.add(st); const v = aspect < 1;
  return { scene, cam, bloom: [.25, .45, .9], anchor: () => st.position.clone(), upd: (lt, dur) => { const k = lt / Math.max(1, dur); st.rotation.y = -.5 + lt * .035; st.position.x = .4 - lt * .08; S.rotation.y = earthFace(f[0], f[1])[1] + lt * .004; E.userData.upd(lt);
    cam.position.set((v ? 3.4 : 2.6) - lt * .12, 1.5, (v ? 6.6 : 5.2) - lt * .1); cam.lookAt(0, -.25, 0); void k; } };
}

export const SHOTS: Record<string, ShotFn> = { body: bodyShot, 'earth-night': earthNight, 'earth-dawn': earthDawn, 'earth-far': earthFar, earthrise, station: stationShot, ...moreShots };
export { makeBody, makeSun, sunFlare };
