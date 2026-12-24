/**
 * Planet — benda kosmik (tahap 3): lubang hitam (cahaya dibelokkan gravitasi), galaksi spiral (+ tabrakan), nebula, asteroid (+ menabrak Bumi),
 * komet, hujan meteor, gerhana Matahari & Bulan, aurora, supernova, planet asing (lava/es/lautan/dua matahari/raksasa gas).
 * Shader layar penuh yang berat (lubang hitam, nebula) digambar di resolusi ½ lalu diperbesar (pre-pass).
 */
import { THREE, sky, NOISE, VS, BILL, ease, easeIO, lerp, rng, fitDist, D2R, tex } from './kit';
import { makeBody, makeEarth, makeSun, sunFlare, atmosphere, REGIONS, earthFace } from './bodies';
import type { ShotFn, Live, PlanetSpec } from './shots';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { frameUp, bodyCam } from './shots';
import { asteroidVariant } from './rocks';

// ------------------------------------------------------------------ layar penuh di resolusi rendah (pre-pass) → tekstur
const FS_VS = `void main(){gl_Position=vec4(position.xy,0.,1.);}`;
const STARS = `float stars(vec3 d){vec3 g=d*260.;vec3 i=floor(g);float h=fract(sin(dot(i,vec3(12.9898,78.233,37.719)))*43758.5453);
  float s=h>.9965?smoothstep(.45,0.,length(fract(g)-.5))*(h-.9965)*290.:0.;return s;}`;
function fsPass(frag: string, uni: Record<string, { value: any }>, scale = .5) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); const res = { value: new THREE.Vector2(4, 4) };
  const mat = new THREE.ShaderMaterial({ uniforms: { ...uni, res }, vertexShader: FS_VS, fragmentShader: NOISE + frag, depthTest: false, depthWrite: false });
  const sc = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; sc.add(q); const oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const show = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { map: { value: rt.texture }, gain: { value: 1 } }, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.999,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform float gain;varying vec2 vUv;void main(){vec4 c=texture2D(map,vUv);gl_FragColor=vec4(c.rgb*gain,1.);}`, depthTest: false, depthWrite: false }));
  show.frustumCulled = false; show.renderOrder = -10;
  const pre = (R: THREE.WebGLRenderer) => { const s = R.getSize(new THREE.Vector2()); const w = Math.max(64, Math.round(s.x * scale)), h = Math.max(64, Math.round(s.y * scale));
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h); res.value.set(w, h); const old = R.getRenderTarget(); R.setRenderTarget(rt); R.render(sc, oc); R.setRenderTarget(old); };
  sc.userData.rt = rt; show.userData.extra = sc; return { show, pre, mat };
}

// ------------------------------------------------------------------ lubang hitam
const BH = STARS + `uniform vec2 res;uniform float t,dist,ang,el,hot;
void main(){vec2 uv=(gl_FragCoord.xy-.5*res)/res.y;vec3 ro=vec3(sin(ang)*cos(el),sin(el),-cos(ang)*cos(el))*dist;vec3 fw=normalize(-ro);vec3 rt=normalize(cross(vec3(.12,1.,0.),fw));vec3 up=cross(fw,rt);
vec3 v=normalize(fw*1.55+uv.x*rt+(uv.y-.04)*up);vec3 p=ro;vec3 hh=cross(p,v);float h2=dot(hh,hh);vec3 col=vec3(0.);float al=1.;
for(int i=0;i<200;i++){float r=length(p);float dt=clamp(.07*r,.016,1.4);vec3 pr=p;v+=-1.5*h2*p/pow(r,5.)*dt;p+=v*dt;
  if(r<1.){al=0.;break;}
  if(pr.y*p.y<0.){vec3 q=mix(pr,p,pr.y/(pr.y-p.y));float rr=length(q.xz);
    if(rr>2.7&&rr<15.){float ph=atan(q.z,q.x)+5.5/sqrt(rr)+t*1.2/rr;vec3 nq=vec3(cos(ph)*rr*.9,sin(ph)*rr*.9,log(rr)*7.);
      float n=fbm(nq)*.5+.5;float n2=fbm(nq*3.1+2.)*.5+.5;float T=pow(2.7/rr,.8);
      vec3 vel=normalize(vec3(-q.z,0.,q.x));float D=pow(clamp(1.+.62*dot(vel,-normalize(v)),.25,2.),3.2);
      vec3 c=mix(vec3(.9,.22,.03),vec3(1.,.78,.5),smoothstep(.45,.95,T));c=mix(c,vec3(.75,.85,1.),smoothstep(1.,1.6,T*D)*.6);
      float st=sin(rr*9.+n*6.)*.5+.5;float dens=smoothstep(2.7,3.2,rr)*smoothstep(15.,7.,rr)*(.15+.85*n*n2*1.7)*(.6+.4*st);float I=pow(T,3.)*1.5*D*(.35+n*1.3)*hot;
      col+=al*c*I*dens;al*=1.-clamp(dens*.85,0.,1.);}}
  if(r>70.)break;}
vec3 d=normalize(v);float mw=pow(1.-abs(dot(d,normalize(vec3(.2,1.,.5)))),5.);
vec3 bg=vec3(stars(d))*vec3(1.,.95,.9)+vec3(.13,.11,.15)*mw*(fbm(d*3.)*.5+.5)*.6;col+=al*bg;gl_FragColor=vec4(col,1.);}`;
function blackhole(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .1, 100); const u = { t: { value: 0 }, dist: { value: 21 }, ang: { value: 0 }, el: { value: .08 }, hot: { value: 1 } };
  const fs = fsPass(BH, u, .38); scene.add(fs.show); const R = rng(seed); const a0 = (R() - .5) * .6; const mv = sp.cam ?? 'push'; const v = aspect < 1;
  return { scene, cam, bloom: [.5, .55, .62], pre: fs.pre, anchor: () => new THREE.Vector3(), zoom: (m: number) => { u.dist.value = Math.max(4, u.dist.value * m); },
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); u.t.value = lt; const base = v ? 31 : 20;
      u.dist.value = mv === 'pull' ? lerp(base * .62, base * 1.05, k) : mv === 'zoom-out' ? lerp(base * .5, base * 1.5, k) : mv === 'hold' ? base : lerp(base * 1.18, base * .78, k);
      u.ang.value = a0 + (mv === 'orbit' ? lerp(-.5, .5, k) : lt * .02); u.el.value = mv === 'rise' ? lerp(-.05, .2, k) : .08 + .04 * Math.sin(lt * .2); } } as Live;
}

// ------------------------------------------------------------------ nebula (berlapis, gaya foto teleskop) — 3 palet
const NEB = `uniform vec2 res;uniform float t,pal;uniform vec2 off;uniform float zoom;
vec3 P(float h){ if(pal<.5) return mix(vec3(.95,.18,.42),vec3(.12,.62,.85),h); if(pal<1.5) return mix(vec3(1.,.5,.12),vec3(.25,.45,1.),h); return mix(vec3(.2,.85,.6),vec3(.85,.25,.75),h);}
float layer(vec2 p,float s){vec3 q=vec3(p*s,s*3.1);vec3 w=vec3(fbm(q*.6),fbm(q*.6+5.2),0.);return fbm(q+w*2.1);}
void main(){vec2 uv=(gl_FragCoord.xy-.5*res)/res.y;uv=uv/zoom+off;vec3 col=vec3(0.);
  for(int i=0;i<3;i++){float fi=float(i);vec2 p=uv*(1.+fi*.35)+vec2(fi*1.7,fi*.9)+off*fi*.4;float d=layer(p,1.6+fi*.5);float e=smoothstep(-.18,.42,d);float h=fbm(vec3(p*1.3,fi+3.))*.5+.5;
    vec3 c=P(smoothstep(.25,.75,h))*pow(e,2.4)*(.7-fi*.16);float dust=smoothstep(.05,.4,fbm(vec3(p*3.2,9.+fi)))*smoothstep(.2,.7,e);col=col*(1.-dust*.55)+c;}
  float core=exp(-length(uv*vec2(1.,1.3))*2.6);col+=P(.6)*core*.6+vec3(1.,.9,.8)*exp(-length(uv)*9.)*.7;
  vec2 g=uv*vec2(260.);vec2 ii=floor(g);float hs=fract(sin(dot(ii,vec2(12.9898,78.233)))*43758.5453);col+=vec3(1.,.95,.9)*(hs>.992?smoothstep(.5,.05,length(fract(g)-.5))*(hs-.992)*120.:0.);
  col=col*1.8;col=mix(vec3(dot(col,vec3(.33))),col,1.7);gl_FragColor=vec4(max(col,0.),1.);}`;
function nebula(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .1, 100); const R = rng(seed); const u = { t: { value: 0 }, pal: { value: Math.floor(R() * 3) }, off: { value: new THREE.Vector2(R() * 4, R() * 4) }, zoom: { value: 1 } };
  const fs = fsPass(NEB, u, .5); scene.add(fs.show); const o0 = u.off.value.clone(); const dir = new THREE.Vector2(R() - .5, R() - .5).normalize();
  return { scene, cam, bloom: [.55, .6, .55], pre: fs.pre, anchor: () => new THREE.Vector3(), zoom: (m: number) => { u.zoom.value /= m; }, upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); u.zoom.value = lerp(.9, 1.3, k); u.off.value.copy(o0).addScaledVector(dir, lt * .04); } } as Live;
}

// ------------------------------------------------------------------ galaksi spiral (titik bintang + debu + inti) — tabrakan dua galaksi
function galaxyObj(R: () => number, N = 140000, tint = 0): THREE.Group {
  const G = new THREE.Group(); const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N);
  const gau = () => { let u = 0; for (let k = 0; k < 4; k++) u += R(); return (u - 2) / .58; };
  for (let i = 0; i < N; i++) { let x, y, z, c, s = 1; if (R() < .22) { const r = Math.pow(R(), 1.8) * 1.3; const v = new THREE.Vector3(gau(), gau(), gau()).normalize().multiplyScalar(r); x = v.x; y = v.y * .55; z = v.z; c = [1, .82, .55]; }
    else { const arm = R() < .5 ? 0 : Math.PI; const r = .4 + Math.pow(R(), .9) * 6.5; const a = arm + Math.log(r) * 2.6 + gau() * (.22 + .06 * r); const sc = gau() * .14 * (1 + r * .08);
      x = Math.cos(a) * r + sc; z = Math.sin(a) * r + gau() * .1; y = gau() * .06; const bl = Math.min(1, r / 4); c = [.85 - .2 * bl + tint * .15, .88 - .05 * bl, 1 - tint * .2]; if (R() < .012 && r > 1.5) { c = [1, .35, .55]; s = 3.4; } }
    const b = .25 + R() * .75; pos.set([x, y, z], i * 3); col.set(c.map(k => k * b), i * 3); sz[i] = s * (.6 + R() * .9); }
  const mat = (blend: THREE.Blending, op: number) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, vertexColors: true, uniforms: { op: { value: op }, px: { value: 1 } },
    vertexShader: `attribute float sz;uniform float px;varying vec3 c;void main(){c=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(sz*(34./-mv.z)*px,1.,7.*px);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float op;varying vec3 c;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,r);gl_FragColor=vec4(c*a*op,a*op);}` });
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); pg.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
  const P = new THREE.Points(pg, mat(THREE.AdditiveBlending, 1)); P.frustumCulled = false; G.add(P);
  const M = Math.round(N * .27), dp = new Float32Array(M * 3), dc = new Float32Array(M * 3), ds = new Float32Array(M);
  for (let i = 0; i < M; i++) { const arm = R() < .5 ? 0 : Math.PI; const r = .7 + Math.pow(R(), .9) * 5.5; const a = arm + Math.log(r) * 2.6 - .28 + gau() * .07; dp.set([Math.cos(a) * r + gau() * .06, gau() * .03, Math.sin(a) * r + gau() * .06], i * 3); dc.set([.05, .035, .025], i * 3); ds[i] = 2 + R() * 3; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('color', new THREE.BufferAttribute(dc, 3)); dg.setAttribute('sz', new THREE.BufferAttribute(ds, 1));
  const D = new THREE.Points(dg, mat(THREE.NormalBlending, .07)); D.renderOrder = 2; D.frustumCulled = false; G.add(D);
  const core = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: BILL,
    uniforms: { k: { value: 1 } }, fragmentShader: `uniform float k;varying vec2 vUv;void main(){float r=length((vUv-.5)*vec2(1.,1.7))*6.;gl_FragColor=vec4(vec3(1.,.8,.55)*(exp(-r*2.2)*1.3+exp(-r*.7)*.12)*k*smoothstep(3.,2.4,r),1.);}` })); G.add(core);
  core.onBeforeRender = (_r, _s, c) => { const d = c.position.distanceTo(core.getWorldPosition(new THREE.Vector3())); (core.material as THREE.ShaderMaterial).uniforms.k.value = Math.min(1, Math.max(.08, (d - 1) / 9)); };
  return G;
}
function galaxy(sp: PlanetSpec, aspect: number, seed: number): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, aspect, .05, 3000); sky(scene, { milky: .25, seed, stars: 3000 }); const coll = sp.fx === 'collision';
  const g1 = galaxyObj(R, coll ? 90000 : 150000); g1.rotation.set(-1.05, .3, .25); scene.add(g1); let g2: THREE.Group | null = null;
  if (coll) { g2 = galaxyObj(R, 90000, 1); g2.rotation.set(-.4, 1.2, -.6); g2.scale.setScalar(.85); scene.add(g2); }
  const v = aspect < 1; const mv = sp.cam ?? 'push';
  const ARM = new THREE.Vector3(Math.cos(2.6 * Math.log(4.2)) * 4.2, 0, Math.sin(2.6 * Math.log(4.2)) * 4.2); const armW = new THREE.Vector3();
  return { scene, cam, bloom: [.5, .6, .7], anchor: () => new THREE.Vector3(), aim: (kind?: string) => kind === 'core' ? g1.getWorldPosition(new THREE.Vector3()) : (g1.updateMatrixWorld(), armW.copy(ARM).applyMatrix4(g1.matrixWorld)),
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); g1.rotation.y = .3 + lt * .03; if (g2) { g2.rotation.y = 1.2 - lt * .025; const s = lerp(11, 5.5, k); g1.position.set(-s * .5, s * .12, 0); g2.position.set(s * .5, -s * .1, -1); }
      const d = (coll ? (v ? 30 : 22) : (v ? 17 : 13)) * (mv === 'pull' ? lerp(.7, 1.05, k) : mv === 'hold' ? 1 : lerp(1.15, .78, k)); const a = .2 + lt * .02; cam.position.set(Math.sin(a) * d * .3, Math.sin(.2) * d * .2, Math.cos(a) * d); cam.lookAt(0, 0, 0); } } as Live;
}

// ------------------------------------------------------------------ asteroid (batu tak beraturan bertekstur) + sabuk asteroid
export function rockGeo(R: () => number, detail = 5, rough = 1): THREE.BufferGeometry {
  const g0 = new THREE.IcosahedronGeometry(1, detail); g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = mergeVertices(g0); const p = g.attributes.position; const v = new THREE.Vector3(); const o = R() * 100;
  const n3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 1.7 + o) * Math.cos(y * 2.3 - o) + Math.sin(z * 2.9 + y * .7) * .6 + Math.sin(x * 5.1 + z * 4.3) * .25 + Math.sin(y * 9.7 - x * 8.1 + o) * .1; return s; };
  const cr = Array.from({ length: 14 }, () => ({ d: new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(), r: .12 + R() * .28 }));
  const stretch = new THREE.Vector3(1 + R() * .5, .7 + R() * .2, .8 + R() * .2);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let h = 1 + n3(v.x, v.y, v.z) * .12 * rough;
    for (const c of cr) { const d = v.distanceTo(c.d); if (d < c.r * 1.3) { const u = d / c.r; h += (u < 1 ? -(1 - u * u) * .09 : Math.max(0, 1.3 - u) * .07) * rough; } }
    v.multiplyScalar(h).multiply(stretch); p.setXYZ(i, v.x, v.y, v.z); }
  const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); uv[i * 2] = Math.atan2(v.z, v.x) / (Math.PI * 2) + .5; uv[i * 2 + 1] = Math.asin(Math.max(-1, Math.min(1, v.y))) / Math.PI + .5; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
export function rockMat(col = 0x8a8178) { return new THREE.MeshStandardMaterial({ color: col, roughness: .95, metalness: 0, map: tex('ceres.jpg'), bumpMap: tex('mercury.jpg', false), bumpScale: 2.2 }); }
function asteroid(sp: PlanetSpec, aspect: number, seed: number): Live {
  const vr = asteroidVariant(sp, aspect, seed); if (vr) return vr; // versi lain: mendekati Bumi, ganda, mengintai orbit, sabuk Jupiter
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 3000); sky(scene, { milky: .9, seed });
  const sunDir = new THREE.Vector3(.9, .25, .4).normalize(); const L = new THREE.DirectionalLight(0xfff4e8, 3.6); L.position.copy(sunDir); scene.add(L); scene.add(new THREE.AmbientLight(0x223344, .08));
  const A = new THREE.Mesh(rockGeo(R, 6), rockMat()); scene.add(A);
  const N = 160; const inst = new THREE.InstancedMesh(rockGeo(R, 2), rockMat(0x77706a), N); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const bits = Array.from({ length: N }, () => ({ p: new THREE.Vector3((R() - .5) * 40, (R() - .5) * 6, -4 - R() * 40), s: .05 + Math.pow(R(), 3) * .6, r: new THREE.Vector3(R(), R(), R()), w: (R() - .5) * .5 }));
  scene.add(inst); const v = aspect < 1; const mv = sp.cam ?? 'push';
  return { scene, cam, bloom: [.22, .45, .9], anchor: () => new THREE.Vector3(),
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); A.rotation.set(lt * .07, lt * .11, .3);
      bits.forEach((b, i) => { e.set(b.r.x + lt * b.w, b.r.y + lt * b.w * .7, b.r.z); q.setFromEuler(e); m4.compose(b.p.clone().add(new THREE.Vector3(lt * .25, 0, 0)), q, new THREE.Vector3(b.s, b.s, b.s)); inst.setMatrixAt(i, m4); }); inst.instanceMatrix.needsUpdate = true;
      const d = fitDist(1.4, v ? .8 : .55, 36, aspect) * (mv === 'pull' ? lerp(.8, 1.2, k) : lerp(1.25, .85, k)); const a = -.3 + lt * .05; cam.position.set(Math.sin(a) * d, .4 + Math.sin(lt * .3) * .2, Math.cos(a) * d); cam.lookAt(0, 0, 0); frameUp(cam, aspect); } } as Live;
}
// ------------------------------------------------------------------ asteroid menuju Bumi (masuk atmosfer, menyala) → kilatan
function impact(sp: PlanetSpec, aspect: number, seed: number): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 3000); sky(scene, { milky: .8, seed });
  const sunDir = new THREE.Vector3(.8, .3, .5).normalize(); const E = makeEarth(sunDir); E.scale.setScalar(4); E.position.set(0, -5.2, -6); scene.add(E); const f = REGIONS[sp.focus ?? ''] ?? REGIONS.amerika; (E.userData.spin as THREE.Object3D).rotation.y = earthFace(f[0], f[1])[1]; E.rotation.x = -.6;
  const L = new THREE.DirectionalLight(0xfff4e8, 3.4); L.position.copy(sunDir); scene.add(L); scene.add(new THREE.AmbientLight(0x223344, .06));
  const A = new THREE.Mesh(rockGeo(R, 4), rockMat()); A.scale.setScalar(.18); scene.add(A);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: BILL,
    fragmentShader: `uniform float k;varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;gl_FragColor=vec4(vec3(1.,.55,.2)*(exp(-r*4.)*2.+exp(-r*1.5)*.4)*k*smoothstep(1.,.6,r),1.);}` })); scene.add(glow);
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, t: { value: 0 } }, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: NOISE + `uniform float k,t;varying vec2 vUv;void main(){float x=vUv.x,y=abs(vUv.y-.5)*2.;float n=fbm(vec3(x*6.-t*3.,vUv.y*5.,t))*.5+.5;float a=(1.-x)*(1.-x)*smoothstep(1.,.0,y/(.25+x*.9))*(.5+n);gl_FragColor=vec4(mix(vec3(1.,.95,.7),vec3(1.,.35,.08),x)*a*k*1.6,1.);}` }));
  scene.add(tail); const flash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), (glow.material as THREE.ShaderMaterial).clone()); scene.add(flash);
  const shock = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 96), new THREE.MeshBasicMaterial({ color: 0xffc080, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(shock);
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: 0x2a1408, transparent: true, opacity: 0, depthWrite: false })); scene.add(scorch);
  const v = aspect < 1; const p0 = new THREE.Vector3(3.2, 3.6, 1.2), p1 = new THREE.Vector3(.2, -1.25, -4.4);
  return { scene, cam, bloom: [.5, .5, .75], anchor: () => new THREE.Vector3(),
    upd: (lt, dur) => { const T = Math.min(dur - .6, Math.max(2.5, dur * .5)); const k = Math.min(1, lt / T); /* kalimat panjang: tabrakan di tengah, sisanya gelombang kejut */ const kk = k * k; A.position.lerpVectors(p0, p1, kk); A.rotation.set(lt, lt * .7, 0); E.userData.upd?.(lt);
      const hot = ease((kk - .45) / .5); (glow.material as THREE.ShaderMaterial).uniforms.k.value = hot; glow.position.copy(A.position); glow.scale.setScalar(.9 + hot * .8);
      const dir = new THREE.Vector3().subVectors(p0, p1).normalize(); tail.position.copy(A.position).addScaledVector(dir, .9 * (.3 + hot)); tail.scale.set(1.8 * (.3 + hot), .45, 1); tail.lookAt(cam.position); tail.rotation.z = Math.atan2(dir.y, dir.x) - (tail.rotation.z * 0); (tail.material as THREE.ShaderMaterial).uniforms.k.value = hot; (tail.material as THREE.ShaderMaterial).uniforms.t.value = lt;
      const fk = k >= 1 ? Math.exp(-(lt - T) * 2.2) : 0; (flash.material as THREE.ShaderMaterial).uniforms.k.value = fk * 3; flash.position.copy(p1); flash.scale.setScalar(2 + (lt - T) * 6);
      { const n = new THREE.Vector3().subVectors(p1, E.position).normalize(); const sp1 = E.position.clone().addScaledVector(n, 4.02); const st = k >= 1 ? lt - T : -1;
        for (const [m, sc, op] of [[shock, st > 0 ? .05 + st * 1.7 : 0, st > 0 ? Math.max(0, .9 - st * .32) : 0], [scorch, st > 0 ? Math.min(.9, .1 + st * .5) : 0, st > 0 ? Math.min(.75, st * .8) : 0]] as const) { m.position.copy(sp1).addScaledVector(n, m === shock ? .03 : .015); m.lookAt(sp1.clone().add(n)); m.scale.setScalar(Math.max(.001, sc)); (m.material as THREE.MeshBasicMaterial).opacity = op; } }
      cam.position.set(v ? 1.4 : 1.8, .9 + k * .2, v ? 6.5 : 5.2); cam.lookAt(lerp(1.4, .4, k), lerp(1.2, -.6, k), -1); if (fk > 0) { cam.position.x += Math.sin(lt * 60) * .04 * fk; cam.position.y += Math.cos(lt * 53) * .04 * fk; } } } as Live;
}

// ------------------------------------------------------------------ komet: inti + koma + ekor debu (melengkung, kekuningan) & ion (lurus, biru)
function comet(sp: PlanetSpec, aspect: number, seed: number): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(38, aspect, .01, 3000); sky(scene, { milky: 1, seed });
  const sunDir = new THREE.Vector3(-1, .15, .2).normalize(); const L = new THREE.DirectionalLight(0xffffff, 3); L.position.copy(sunDir); scene.add(L);
  const C = new THREE.Group(); scene.add(C); const nuc = new THREE.Mesh(rockGeo(R, 3), rockMat(0x5c5550)); nuc.scale.setScalar(.08); C.add(nuc);
  const tailMat = (col: [number, number, number], curve: number, w: number) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, col: { value: new THREE.Vector3(...col) } }, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: NOISE + `uniform float t;uniform vec3 col;varying vec2 vUv;void main(){float x=vUv.x;float yc=.5+${curve.toFixed(2)}*x*x;float y=abs(vUv.y-yc)/(.03+x*${w.toFixed(2)});float n=fbm(vec3(x*8.-t*.6,vUv.y*14.,t*.2))*.5+.5;float st=.6+.4*sin(vUv.y*120.+x*20.);
    float a=exp(-y*y*2.5)*pow(1.-x,1.6)*(.45+n*.8)*(${curve > 0 ? '1.' : 'st'});gl_FragColor=vec4(col*a*1.3,1.);}` });
  const dust = new THREE.Mesh(new THREE.PlaneGeometry(9, 4, 1, 1), tailMat([1, .88, .65], .22, .3)); dust.position.set(4.5, 0, 0); C.add(dust);
  const ion = new THREE.Mesh(new THREE.PlaneGeometry(11, 3, 1, 1), tailMat([.45, .7, 1], 0, .12)); ion.position.set(5.5, .05, .01); C.add(ion);
  const coma = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: BILL, fragmentShader: `varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;gl_FragColor=vec4(vec3(.75,.95,1.)*(exp(-r*6.)*1.6+exp(-r*2.5)*.35)*smoothstep(1.,.55,r),1.);}` })); C.add(coma);
  C.rotation.set(.1, .5, .35); const v = aspect < 1;
  return { scene, cam, bloom: [.55, .55, .7], anchor: () => new THREE.Vector3(),
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); (dust.material as THREE.ShaderMaterial).uniforms.t.value = lt; (ion.material as THREE.ShaderMaterial).uniforms.t.value = lt; nuc.rotation.set(lt * .3, lt * .2, 0);
      C.position.set(lerp(-1.2, .6, k), lerp(.6, -.2, k), 0); const d = v ? 9.5 : 7; cam.position.set(1.2, .9, d * lerp(1.05, .9, k)); cam.lookAt(v ? 1.1 : 1.8, .2, 0); frameUp(cam, aspect); } } as Live;
}

// ------------------------------------------------------------------ hujan meteor dilihat dari bumi (langit malam + siluet bukit)
function meteor(sp: PlanetSpec, aspect: number, seed: number): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(60, aspect, .05, 3000); sky(scene, { milky: 1.4, seed, rot: 2.2 });
  // siluet bukit & pepohonan
  const ridge = new THREE.Shape(); const W = 120; ridge.moveTo(-W, -40); let x = -W; while (x <= W) { const y = -6 + Math.sin(x * .05 + R()) * 2.2 + Math.sin(x * .17) * .8 + (R() < .12 ? R() * 1.6 : 0); ridge.lineTo(x, y); x += 1.2; } ridge.lineTo(W, -40);
  const hill = new THREE.Mesh(new THREE.ShapeGeometry(ridge), new THREE.MeshBasicMaterial({ color: 0x03050a })); hill.position.z = -30; scene.add(hill);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(260, 30), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;void main(){gl_FragColor=vec4(vec3(.1,.16,.3)*pow(1.-vUv.y,3.)*.8,1.);}` })); glow.position.set(0, 4, -31); scene.add(glow);
  // garis meteor
  const N = 34; const ms = Array.from({ length: N }, () => ({ t0: R() * 6, p: new THREE.Vector3((R() - .5) * 60, 8 + R() * 22, -28), d: new THREE.Vector3(-.6 - R() * .5, -1, 0).normalize(), L: 4 + R() * 7, s: 12 + R() * 14, b: .5 + R() }));
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(N * 6), col = new Float32Array(N * 6); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); lines.frustumCulled = false; scene.add(lines);
  return { scene, cam, bloom: [.9, .4, .3], anchor: () => new THREE.Vector3(),
    upd: (lt, dur) => { ms.forEach((m, i) => { const u = ((lt + m.t0) % 6) / .8; const on = u < 1; const head = m.p.clone().addScaledVector(m.d, u * m.s); const tailP = head.clone().addScaledVector(m.d, -m.L * Math.min(1, u * 3));
        pos.set([head.x, head.y, head.z, tailP.x, tailP.y, tailP.z], i * 6); const a = on ? Math.sin(Math.min(1, u) * Math.PI) * m.b : 0; col.set([a, a * .95, a * .85, 0, 0, 0], i * 6); });
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; const k = easeIO(lt / Math.max(2, dur)); cam.position.set(0, 0, 0); cam.lookAt(lerp(-2, 2, k), 9, -30); } } as Live;
}

// ------------------------------------------------------------------ gerhana Matahari (Bulan menutup, korona tampak) & gerhana Bulan (Bulan memerah)
function eclipse(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(30, aspect, .01, 3000); sky(scene, { milky: .5, seed }); const lunar = sp.fx === 'lunar';
  const v = aspect < 1;
  if (lunar) { const M = makeBody('moon', new THREE.Vector3(.2, .1, 1).normalize()); scene.add(M); const mat = (M.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    const red = new THREE.Mesh(new THREE.SphereGeometry(1.003, 96, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, uniforms: { k: { value: 0 }, c: { value: new THREE.Vector2(-2.5, .1) } }, vertexShader: VS,
      fragmentShader: `uniform float k;uniform vec2 c;varying vec3 vP;void main(){float d=length(vP.xy-c);float um=smoothstep(2.2,1.9,d)*k;float pen=smoothstep(2.8,2.1,d)*k;vec3 m=mix(vec3(1.),vec3(.62,.6,.58),pen);m=mix(m,vec3(.78,.2,.07),um);gl_FragColor=vec4(m,1.);}` })); M.add(red);
    return { scene, cam, bloom: [.25, .5, .85], anchor: () => new THREE.Vector3(), upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); const u = (red.material as THREE.ShaderMaterial).uniforms; u.k.value = 1; u.c.value.set(lerp(-3.2, .3, k), .1); void mat;
      const d = fitDist(1, v ? .62 : .5, 30, aspect); cam.position.set(0, 0, d * lerp(1.05, .92, k)); cam.lookAt(0, 0, 0); frameUp(cam, aspect); } } as Live; }
  const S = makeSun(1); scene.add(S); const cor = S.userData.cor as THREE.Mesh;
  const disk = new THREE.Mesh(new THREE.CircleGeometry(1.02, 128), new THREE.MeshBasicMaterial({ color: 0x000000 })); disk.position.z = 1.5; scene.add(disk);
  const ring = sunFlare(2.2, [1, .95, .9]); scene.add(ring);
  return { scene, cam, bloom: [.85, .6, .55], anchor: () => new THREE.Vector3(),
    upd: (lt, dur) => { const k = easeIO(Math.min(1, lt / Math.max(2, dur * .8))); S.userData.upd(lt); const x = lerp(1.9, 0, k); disk.position.set(x * 1.03, x * .18, 1.5); const tot = 1 - Math.min(1, Math.abs(x) / .06);
      const cm = (cor.material as THREE.ShaderMaterial).uniforms.k; cm.value = .5 + tot * 1.6; const dia = Math.max(0, 1 - Math.abs(x - .07) / .05); ring.position.set(-.9, .25, 1.6); ring.scale.setScalar(.2 + dia * 1.4); (ring.material as THREE.ShaderMaterial).visible = dia > .01;
      const d = fitDist(1, v ? .42 : .3, 30, aspect); cam.position.set(0, 0, d); cam.lookAt(0, 0, 0); frameUp(cam, aspect); } } as Live;
}

// ------------------------------------------------------------------ aurora: tirai hijau-ungu di kutub, dilihat dari orbit malam
function aurora(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 3000); sky(scene, { milky: 1, seed });
  const sunDir = new THREE.Vector3(-.85, .1, -.5).normalize(); const E = makeEarth(sunDir); scene.add(E); E.rotation.x = .9; const f = REGIONS[sp.focus ?? ''] ?? REGIONS.arktik; (E.userData.spin as THREE.Object3D).rotation.y = earthFace(f[0], f[1])[1];
  const au = new THREE.Mesh(new THREE.SphereGeometry(1.035, 192, 96), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: VS,
    fragmentShader: NOISE + `uniform float t;varying vec3 vP,vN,vW;void main(){vec3 p=normalize(vP);float lat=asin(p.y);float lon=atan(p.z,p.x);float band=exp(-pow((lat-1.15-.05*sin(lon*3.+t*.4))/.07,2.));
    float cur=fbm(vec3(lon*7.+t*.3,lat*3.,t*.2))*.5+.5;float rays=pow(.5+.5*sin(lon*90.+cur*12.+t),3.);vec3 V=normalize(cameraPosition-vW);float rim=pow(1.-abs(dot(V,normalize(vN))),1.5);
    vec3 c=mix(vec3(.15,1.,.45),vec3(.65,.25,1.),smoothstep(.55,.9,cur));gl_FragColor=vec4(c*band*(.35+rays*.9)*(.4+rim*1.6)*cur*1.6,1.);}` }));
  E.add(au); const v = aspect < 1; const camF = bodyCam(cam, sp.cam ?? 'orbit', 1, aspect, { az: 0, el: 8, fill: v ? .9 : .7 });
  return { scene, cam, bloom: [.65, .55, .55], anchor: () => new THREE.Vector3(), upd: (lt, dur) => { E.userData.upd(lt); (au.material as THREE.ShaderMaterial).uniforms.t.value = lt; (E.userData.spin as THREE.Object3D).rotation.y = earthFace(f[0], f[1])[1] + lt * .02; camF(lt, dur); frameUp(cam, aspect); } } as Live;
}

// ------------------------------------------------------------------ supernova: bintang membengkak → kilatan → cangkang gas meluas + gelombang kejut
function supernova(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 3000); sky(scene, { milky: .6, seed });
  const S = makeSun(.6); scene.add(S); const flash = sunFlare(6, [1, .95, .9]); scene.add(flash);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: VS,
    fragmentShader: NOISE + `uniform float t,k;varying vec3 vP,vN,vW;void main(){vec3 p=normalize(vP);float n=fbm(p*3.+t*.1)*.5+.5;float n2=fbm(p*9.-t*.05)*.5+.5;vec3 V=normalize(cameraPosition-vW);float rim=pow(1.-abs(dot(V,normalize(vN))),2.2);
    vec3 c=mix(vec3(1.,.35,.15),vec3(.3,.6,1.),smoothstep(.35,.75,n));float fil=smoothstep(.5,.78,n2)+pow(1.-abs(noise(p*7.+t*.05)),12.)*.8;gl_FragColor=vec4(c*(rim*1.3+.05)*fil*k*.9,1.);}` })); scene.add(shell);
  const ringM = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 128), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float k;varying vec2 vUv;void main(){gl_FragColor=vec4(vec3(.7,.85,1.)*k,1.);}` })); ringM.rotation.x = 1.25; scene.add(ringM);
  const v = aspect < 1;
  return { scene, cam, bloom: [.9, .6, .5], anchor: () => new THREE.Vector3(),
    upd: (lt, dur) => { const T = Math.min(2.2, dur * .35); S.userData.upd(lt); const pre = Math.min(1, lt / T); const post = Math.max(0, lt - T);
      S.scale.setScalar(post > 0 ? Math.max(.001, 1 - post * 4) : 1 + pre * pre * .35 + Math.sin(lt * 18) * .02 * pre);
      const fk = post > 0 ? Math.exp(-post * 1.6) : pre * pre * .2; (flash.material as THREE.ShaderMaterial).uniforms.col.value.set(1, .95, .9).multiplyScalar(fk * 3); flash.scale.setScalar(1 + post * 6);
      const sk = post > 0 ? Math.min(1, post * 2) * Math.exp(-post * .15) : 0; (shell.material as THREE.ShaderMaterial).uniforms.k.value = sk; (shell.material as THREE.ShaderMaterial).uniforms.t.value = lt; shell.scale.setScalar(.6 + post * .95);
      (ringM.material as THREE.ShaderMaterial).uniforms.k.value = post > 0 ? Math.exp(-post * 1.4) * .25 : 0; ringM.scale.setScalar(.6 + post * 2.4);
      const d = (v ? 15 : 11) * lerp(.8, 1.15, Math.min(1, post / 5)); cam.position.set(Math.sin(lt * .03) * d * .2, d * .1, d); cam.lookAt(0, 0, 0); if (post > 0 && post < .8) { cam.position.x += Math.sin(lt * 70) * .06 * (1 - post / .8); } } } as Live;
}

// ------------------------------------------------------------------ planet asing: lava, es, lautan, dua matahari (gurun), raksasa gas
const EXO: Record<string, { map?: string; tint: [number, number, number]; atm?: [number, number, number, number]; star: [number, number, number]; two?: boolean; lava?: boolean; ocean?: boolean }> = {
  lava: { tint: [1, 1, 1], star: [1, .45, .3], lava: true, atm: [1, .35, .12, .6] },
  ice: { map: 'haumea.jpg', tint: [.85, .95, 1.1], star: [.8, .85, 1], atm: [.6, .8, 1, .5] },
  ocean: { tint: [1, 1, 1], star: [1, .92, .8], ocean: true, atm: [.35, .6, 1, 1] },
  desert: { map: 'makemake.jpg', tint: [1.15, .85, .6], star: [1, .7, .45], two: true, atm: [1, .7, .45, .5] },
  gas: { map: 'neptune.jpg', tint: [1.1, .7, 1.25], star: [1, .9, .8], atm: [.8, .55, 1, .5] },
};
function exo(sp: PlanetSpec, aspect: number, seed: number): Live {
  const kind = EXO[sp.fx ?? ''] ? sp.fx! : 'lava'; const X = EXO[kind]; const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(34, aspect, .01, 3000); sky(scene, { milky: .9, seed });
  const sunDir = new THREE.Vector3(.9, .4, -.25).normalize(); let mat: THREE.ShaderMaterial;
  if (X.lava) mat = new THREE.ShaderMaterial({ uniforms: { sun: { value: sunDir }, t: { value: 0 } }, vertexShader: VS, fragmentShader: NOISE + `uniform vec3 sun;uniform float t;varying vec3 vP,vN,vW;float ridge(vec3 p){return 1.-abs(noise(p));}
    void main(){vec3 p=normalize(vP);vec3 w=vec3(fbm(p*2.),fbm(p*2.+4.),fbm(p*2.+8.));vec3 q=p*3.+w*1.2;float cr=pow(ridge(q*2.),14.)+pow(ridge(q*5.3+1.),18.)*.6+pow(ridge(q*13.),22.)*.3;float sea=smoothstep(.32,.45,fbm(p*2.5+w));
    float rock=fbm(p*18.)*.5+.5;vec3 base=mix(vec3(.04,.035,.035),vec3(.16,.12,.1),rock);vec3 lavaC=mix(vec3(.9,.12,.01),vec3(1.,.6,.2),smoothstep(.55,1.,cr+sea*.3));float glow=clamp(smoothstep(.55,1.,cr)*1.2+sea*.7,0.,1.)*(.85+.15*sin(t*2.+p.x*20.));
    float nd=dot(vN,sun);gl_FragColor=vec4(base*max(nd,0.)*vec3(1.,.82,.75)*1.8+lavaC*glow*1.3,1.);}` });
  else if (X.ocean) mat = new THREE.ShaderMaterial({ uniforms: { sun: { value: sunDir }, t: { value: 0 } }, vertexShader: VS, fragmentShader: NOISE + `uniform vec3 sun;uniform float t;varying vec3 vP,vN,vW;
    void main(){vec3 p=normalize(vP);float land=smoothstep(.28,.32,fbm(p*2.2+7.));float cl=smoothstep(.0,.5,fbm(p*4.+vec3(t*.02,0.,0.)+fbm(p*8.)))*.9;vec3 n=normalize(vN);float nd=dot(n,sun);vec3 V=normalize(cameraPosition-vW);vec3 H=normalize(sun+V);
    vec3 sea=vec3(.02,.12,.32);vec3 isl=mix(vec3(.15,.35,.12),vec3(.75,.68,.5),fbm(p*20.)*.5+.5);vec3 c=mix(sea,isl,land);float sp=pow(max(dot(n,H),0.),300.)*(1.-land)*.8;c=mix(c,vec3(1.),cl);
    gl_FragColor=vec4(c*smoothstep(-.1,.4,nd)+vec3(1.,.9,.7)*sp*step(0.,nd),1.);}` });
  else mat = new THREE.ShaderMaterial({ uniforms: { sun: { value: sunDir }, map: { value: tex(X.map!) }, tint: { value: new THREE.Vector3(...X.tint) } }, vertexShader: VS, fragmentShader: `uniform vec3 sun,tint;uniform sampler2D map;varying vec3 vP,vN,vW;varying vec2 vUv;
    void main(){vec3 c=texture2D(map,vUv).rgb*tint;float nd=dot(normalize(vN),sun);gl_FragColor=vec4(c*smoothstep(-.05,.45,nd),1.);}` });
  const P = new THREE.Group(); const S = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 96), mat); P.add(S); if (X.atm) P.add(...atmosphere(sunDir, X.atm, X.ocean ? 1.06 : 1.04)); scene.add(P);
  const v0 = aspect < 1; const st1 = sunFlare(X.two ? 9 : 16, X.star); let st2: THREE.Mesh | null = null;
  if (X.two) { st1.position.set(v0 ? -6.5 : -14, v0 ? 7.5 : 6, -60); sunDir.copy(st1.position).normalize(); st2 = sunFlare(6, [1, .55, .35]); st2.position.set(v0 ? -2 : -6, v0 ? 10 : 9, -60); scene.add(st2); } else st1.position.copy(sunDir).multiplyScalar(60); scene.add(st1);
  const camF = bodyCam(cam, sp.cam ?? 'push', 1, aspect, { az: 18, el: 6 });
  const D1 = new THREE.Vector3(v0 ? -.11 : -.36, v0 ? .19 : .17, -1).normalize(), D2 = new THREE.Vector3(v0 ? -.02 : -.25, v0 ? .25 : .23, -1).normalize(); const tmp = new THREE.Vector3();
  return { scene, cam, bloom: [.45, .5, .78], anchor: () => new THREE.Vector3(), upd: (lt, dur) => { S.rotation.y = lt * .05; if (mat.uniforms.t) mat.uniforms.t.value = lt; camF(lt, dur); frameUp(cam, aspect);
    if (X.two) { cam.updateMatrixWorld(true); tmp.copy(D1).transformDirection(cam.matrixWorld); st1.position.copy(cam.position).addScaledVector(tmp, 60); sunDir.copy(st1.position).normalize().addScaledVector(cam.position.clone().normalize(), .75).normalize();
      tmp.copy(D2).transformDirection(cam.matrixWorld); st2!.position.copy(cam.position).addScaledVector(tmp, 60); } } } as Live;
}

export const cosmicShots: Record<string, ShotFn> = { blackhole, nebula, galaxy, asteroid, impact, comet, meteor, eclipse, aurora, supernova, exoplanet: exo };
void makeBody; void D2R;
