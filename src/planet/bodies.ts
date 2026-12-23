/**
 * Planet — benda langit bertekstur: Bumi (siang/malam/awan/laut berkilau), Bulan & planet berbatu (relief dari tekstur),
 * planet gas (gelap di tepi), Matahari (permukaan bergolak + korona), cincin (bayangan planet di cincin & cincin di planet), atmosfer.
 */
import { THREE, NOISE, VS, BILL, tex } from './kit';

export type BodyKind = 'star' | 'rock' | 'gas' | 'ice' | 'moon' | 'dwarf';
export interface BodyDef {
  id: string; name: string; map: string; km: number; kind: BodyKind; tilt: number; spin: number;
  /** atmosfer: warna & kekuatan pendar tepi */ atm?: [number, number, number, number];
  /** cincin: jari-jari dalam/luar (× jari-jari planet), tekstur (u = jarak), kekuatan */ ring?: { a: number; b: number; tex?: string; k: number; col?: [number, number, number] };
  /** relief dari tekstur (batuan) */ bump?: number; oblate?: number; gamma?: number; bright?: number;
  /** urutan dari Matahari (planet) */ order?: number; desc?: string;
}
/** daftar benda (jari-jari km nyata untuk perbandingan ukuran) */
export const BODIES: Record<string, BodyDef> = {
  sun: { id: 'sun', name: 'Matahari', map: 'sun.jpg', km: 696340, kind: 'star', tilt: 7.25, spin: .02, desc: 'BINTANG' },
  mercury: { id: 'mercury', name: 'Merkurius', map: 'mercury.jpg', km: 2440, kind: 'rock', tilt: .03, spin: .05, bump: 1.1, order: 1, gamma: 1.05 },
  venus: { id: 'venus', name: 'Venus', map: 'venus-atmosphere.jpg', km: 6052, kind: 'rock', tilt: 177, spin: .02, atm: [1, .85, .55, .7], order: 2, gamma: 1.1 },
  earth: { id: 'earth', name: 'Bumi', map: 'earth-day.jpg', km: 6371, kind: 'rock', tilt: 23.4, spin: .06, atm: [.3, .55, 1, 1], order: 3 },
  moon: { id: 'moon', name: 'Bulan', map: 'moon.jpg', km: 1737, kind: 'moon', tilt: 6.7, spin: .03, bump: 1.4, desc: 'SATELIT ALAMI BUMI' },
  mars: { id: 'mars', name: 'Mars', map: 'mars.jpg', km: 3390, kind: 'rock', tilt: 25.2, spin: .05, bump: .9, atm: [1, .55, .35, .35], order: 4 },
  jupiter: { id: 'jupiter', name: 'Jupiter', map: 'jupiter.jpg', km: 69911, kind: 'gas', tilt: 3.1, spin: .07, oblate: .935, atm: [.9, .8, .65, .25], order: 5 },
  saturn: { id: 'saturn', name: 'Saturnus', map: 'saturn.jpg', km: 58232, kind: 'gas', tilt: 26.7, spin: .07, oblate: .9, atm: [.95, .85, .6, .2], order: 6, ring: { a: 1.24, b: 2.27, tex: 'saturn-ring.png', k: 1 } },
  uranus: { id: 'uranus', name: 'Uranus', map: 'uranus.jpg', km: 25362, kind: 'ice', tilt: 97.8, spin: .05, atm: [.55, .9, 1, .55], order: 7, ring: { a: 1.64, b: 2.0, k: .13, col: [.7, .74, .78] } },
  neptune: { id: 'neptune', name: 'Neptunus', map: 'neptune.jpg', km: 24622, kind: 'ice', tilt: 28.3, spin: .05, atm: [.35, .55, 1, .6], order: 8 },
  pluto: { id: 'pluto', name: 'Pluto', map: 'eris.jpg', km: 1188, kind: 'dwarf', tilt: 122, spin: .03, bump: 1, desc: 'PLANET KERDIL' },
  ceres: { id: 'ceres', name: 'Ceres', map: 'ceres.jpg', km: 473, kind: 'dwarf', tilt: 4, spin: .04, bump: 1.2, desc: 'PLANET KERDIL' },
};
export const PLANET_ORDER = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];

// ------------------------------------------------------------------ shader planet umum
const BODY_FS = NOISE + `uniform sampler2D map,rtex;uniform vec3 sun,rc,rn;uniform float gas,bump,gam,bright,amb,R,ra,rb,rk,hasR,pluto;varying vec3 vP,vN,vW;varying vec2 vUv;
float lum(vec2 u){return dot(texture2D(map,u).rgb,vec3(.3,.59,.11));}
void main(){vec3 n=normalize(vN);vec3 c=pow(texture2D(map,vUv).rgb,vec3(gam))*bright;
 if(pluto>.5){vec3 p=normalize(vP);float h=smoothstep(.62,.5,length((p.xy-vec2(.25,-.05))*vec2(1.,1.25)))*step(0.,p.z);c=mix(c*vec3(.95,.78,.62),vec3(.96,.92,.86),h*.85);}
 vec3 N=n;
 if(bump>0.){vec3 T=normalize(cross(vec3(0.,1.,0.),n)+vec3(1e-4,0.,0.));vec3 B=cross(n,T);float d=1./2048.;float h0=lum(vUv),hx=lum(vUv+vec2(d,0.)),hy=lum(vUv+vec2(0.,d));
  N=normalize(n-(T*(hx-h0)+B*(hy-h0))*bump*9.);}
 vec3 V=normalize(cameraPosition-vW);float mu=max(dot(V,n),0.);float nd=dot(N,sun);float ndg=dot(n,sun);
 float lit;
 if(gas>.5){lit=smoothstep(-.06,.55,ndg)*(.55+.45*pow(mu,.3));}
 else{lit=max(nd,0.);lit=pow(lit,.85)*smoothstep(-.02,.12,ndg);}
 // bayangan cincin di permukaan
 float sh=1.;if(hasR>.5){float dn=dot(sun,rn);if(abs(dn)>1e-3){float tt=dot(rc-vW,rn)/dn;if(tt>0.){vec3 hp=vW+sun*tt;float r=length(hp-rc)/R;if(r>ra&&r<rb){float u=(r-ra)/(rb-ra);sh=1.-texture2D(rtex,vec2(u,.5)).a*rk*.8;}}}}
 vec3 col=c*(lit*sh*1.02+amb);
 gl_FragColor=vec4(col,1.);}`;

/** bola bertekstur siap pakai; group.userData = { spin, def, upd(t) } */
export function makeBody(id: string, sunDir: THREE.Vector3, o: { surface?: boolean; amb?: number } = {}): THREE.Group {
  const d = BODIES[id] ?? BODIES.mars; if (id === 'earth') return makeEarth(sunDir);
  if (d.kind === 'star') return makeSun();
  const G = new THREE.Group(); G.rotation.z = (d.tilt > 90 ? 180 - d.tilt : d.tilt) * Math.PI / 180 * (d.tilt > 90 ? -1 : 1);
  const map = tex(id === 'venus' && o.surface ? 'venus-surface.jpg' : d.map);
  const rt = d.ring?.tex ? tex(d.ring.tex) : blankRing();
  const u = { map: { value: map }, sun: { value: sunDir }, gas: { value: d.kind === 'gas' || d.kind === 'ice' ? 1 : 0 }, bump: { value: d.bump ?? 0 }, gam: { value: d.gamma ?? 1 }, bright: { value: d.bright ?? 1 }, amb: { value: o.amb ?? .006 },
    rtex: { value: rt }, rc: { value: new THREE.Vector3() }, rn: { value: new THREE.Vector3(0, 1, 0) }, R: { value: 1 }, ra: { value: d.ring?.a ?? 0 }, rb: { value: d.ring?.b ?? 0 }, rk: { value: d.ring?.k ?? 0 }, hasR: { value: d.ring ? 1 : 0 }, pluto: { value: id === 'pluto' ? 1 : 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: BODY_FS });
  const S = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 96), m); if (d.oblate) S.scale.y = d.oblate; G.add(S);
  if (d.atm) G.add(...atmosphere(sunDir, d.atm, d.kind === 'gas' || d.kind === 'ice' ? 1.025 : 1.045));
  let ring: THREE.Mesh | null = null; if (d.ring) { ring = makeRing(d, sunDir); G.add(ring); }
  G.userData = { spin: S, def: d, ring, upd: (t: number) => { S.rotation.y = t * d.spin; G.updateMatrixWorld(true); G.getWorldPosition(u.rc.value); u.rn.value.set(0, 1, 0).applyQuaternion(G.getWorldQuaternion(new THREE.Quaternion())).normalize(); u.R.value = G.getWorldScale(new THREE.Vector3()).x;
    if (ring) (ring.material as THREE.ShaderMaterial).uniforms.inv.value.copy(G.matrixWorld).invert(); } };
  return G;
}
let BLANK: THREE.DataTexture | null = null; function blankRing() { if (!BLANK) { BLANK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); BLANK.needsUpdate = true; } return BLANK; }

/** atmosfer: pendar tepi (sisi belakang) + lapisan tipis fresnel */
export function atmosphere(sunDir: THREE.Vector3, a: [number, number, number, number], R = 1.045): THREE.Mesh[] {
  const col = new THREE.Vector3(a[0], a[1], a[2]);
  const back = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { sun: { value: sunDir }, col: { value: col }, k: { value: a[3] }, th: { value: (R - 1) * 6.5 } }, vertexShader: VS,
    fragmentShader: `uniform vec3 sun,col;uniform float k,th;varying vec3 vN,vW;void main(){vec3 V=normalize(cameraPosition-vW);float rim=-dot(V,vN);float a=pow(smoothstep(0.,th,rim),3.);
    float l=dot(vN,sun);float lit=smoothstep(-.35,.4,l);float fw=pow(max(dot(-V,sun),0.),6.);vec3 c=mix(col,vec3(1.,.55,.3),smoothstep(.15,-.25,l)*.7)*(lit+fw*2.5);gl_FragColor=vec4(c*a*.9*k,1.);}` }));
  const inner = new THREE.Mesh(new THREE.SphereGeometry(1.012, 96, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sun: { value: sunDir }, col: { value: col }, k: { value: a[3] } }, vertexShader: VS,
    fragmentShader: `uniform vec3 sun,col;uniform float k;varying vec3 vN,vW;void main(){vec3 V=normalize(cameraPosition-vW);float f=pow(1.-max(dot(V,vN),0.),3.5);float l=smoothstep(-.25,.5,dot(vN,sun));gl_FragColor=vec4(col*f*l*.85*k,1.);}` }));
  return [back, inner];
}

/** cincin dengan bayangan planet (sinar ke Matahari terhalang bola) */
function makeRing(d: BodyDef, sunDir: THREE.Vector3): THREE.Mesh {
  const r = d.ring!; const rg = new THREE.RingGeometry(r.a, r.b, 256, 1); const pos = rg.attributes.position, uv = rg.attributes.uv; const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - r.a) / (r.b - r.a), .5); }
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { sun: { value: sunDir }, inv: { value: new THREE.Matrix4() }, map: { value: r.tex ? tex(r.tex) : blankRing() }, has: { value: r.tex ? 1 : 0 }, k: { value: r.k }, col: { value: new THREE.Vector3(...(r.col ?? [1, 1, 1])) }, ob: { value: d.oblate ?? 1 } },
    vertexShader: `varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: NOISE + `uniform vec3 sun,col;uniform mat4 inv;uniform sampler2D map;uniform float has,k,ob;varying vec2 vUv;varying vec3 vW;
    void main(){float r=vUv.x;vec4 tx=has>.5?texture2D(map,vec2(r,.5)):vec4(col,(.45+.55*(noise(vec3(r*80.,0.,0.))*.5+.5))*smoothstep(0.,.08,r)*smoothstep(1.,.85,r)*(1.-step(.3,r)*step(r,.4)*.8));
     vec3 o=(inv*vec4(vW,1.)).xyz;vec3 dd=normalize((inv*vec4(sun,0.)).xyz);o.y/=ob;dd.y/=ob;dd=normalize(dd);float bq=dot(o,dd);float cq=dot(o,o)-1.;float h=bq*bq-cq;
     float sh=(h>0.&&-bq>0.)?.06:1.;vec3 c=tx.rgb*(.42+.58*abs(dd.y))*sh;gl_FragColor=vec4(c*1.05,tx.a*k*.95);}` });
  const ring = new THREE.Mesh(rg, m); ring.rotation.x = -Math.PI / 2; return ring;
}

// ------------------------------------------------------------------ Bumi
export function makeEarth(sunDir: THREE.Vector3): THREE.Group {
  const G = new THREE.Group(); G.rotation.z = 0;
  const S = new THREE.Group(); G.add(S);
  const m = new THREE.ShaderMaterial({ uniforms: { day: { value: tex('earth-day.jpg') }, night: { value: tex('earth-night.jpg') }, spec: { value: tex('earth-spec.jpg', false) }, nrm: { value: tex('earth-normal.jpg', false) }, cl: { value: tex('earth-clouds.jpg', false) }, sun: { value: sunDir }, cro: { value: 0 }, lights: { value: 1 } },
    vertexShader: `varying vec2 vUv;varying vec3 vN,vW,vT,vB;
    void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vT=normalize(mat3(modelMatrix)*vec3(-position.z,0.,position.x));vB=cross(vN,vT);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform sampler2D day,night,spec,nrm,cl;uniform vec3 sun;uniform float cro,lights;varying vec2 vUv;varying vec3 vN,vW,vT,vB;
    void main(){vec3 tn=texture2D(nrm,vUv).xyz*2.-1.;vec3 n=normalize(vN);vec3 N=normalize(n+(tn.x*vT+tn.y*vB)*.35);
    vec3 V=normalize(cameraPosition-vW);float nd=dot(N,sun);float ndG=dot(n,sun);
    vec3 d=pow(texture2D(day,vUv).rgb,vec3(1.08))*1.04;float lit=smoothstep(-.12,.35,nd);
    float tw=smoothstep(-.2,0.,ndG)*(1.-smoothstep(0.,.32,ndG));vec3 col=d*lit*vec3(1.,.97,.93)*.95;col=mix(col,col*vec3(1.25,.62,.38),tw*.75);
    float cs=texture2D(cl,vUv+vec2(cro-.0015,.0006)).r;col*=1.-cs*.42*lit;
    float s=texture2D(spec,vUv).r;vec3 H=normalize(sun+V);float hn=max(dot(n,H),0.);float sp=(pow(hn,900.)*.32+pow(hn,140.)*.035)*s;
    float fr=pow(1.-max(dot(V,n),0.),5.);col+=vec3(1.,.88,.7)*sp*smoothstep(0.,.1,ndG)+vec3(.25,.45,.8)*s*fr*lit*.3;
    vec3 nl=texture2D(night,vUv).rgb;col+=nl*vec3(1.,.78,.45)*1.6*lights*(1.-smoothstep(-.18,.06,ndG))*(1.-cs*.6);
    gl_FragColor=vec4(col,1.);}` });
  const e = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 112), m); S.add(e);
  // awan: foto awan (abu-abu) sebagai alfa + detail halus, ikut gelap di sisi malam
  const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { cl: { value: tex('earth-clouds.jpg', false) }, sun: { value: sunDir } }, vertexShader: VS,
    fragmentShader: NOISE + `uniform sampler2D cl;uniform vec3 sun;varying vec3 vP,vN,vW;varying vec2 vUv;
    void main(){vec3 q=normalize(vP);float a0=texture2D(cl,vUv).r;float dn=fbm(q*140.)*.5+.5;float d2=noise(q*520.)*.5+.5;float a=smoothstep(.08,.85,a0*(.72+dn*.5+d2*.12)-(1.-a0)*.08);float nd=dot(normalize(vN),sun);
    float lit=smoothstep(-.1,.3,nd);float tw=smoothstep(-.15,0.,nd)*(1.-smoothstep(0.,.3,nd));vec3 c=mix(vec3(1.),vec3(1.,.62,.42),tw)*lit*1.02;
    gl_FragColor=vec4(c*.95,a*.92*smoothstep(-.25,.05,nd));}` });
  const c = new THREE.Mesh(new THREE.SphereGeometry(1.006, 192, 112), cm); S.add(c);
  G.add(...atmosphere(sunDir, [.3, .55, 1, 1], 1.06));
  G.userData = { spin: S, clouds: c, mat: m, def: BODIES.earth, upd: (t: number) => { c.rotation.y = t * .006; } };
  return G;
}
/** arah rotasi Bumi agar bujur/lintang tertentu menghadap kamera (+z) */
export function earthFace(lon: number, lat: number): [number, number] { const phi = (lon + 180) / 360 * Math.PI * 2; return [lat * Math.PI / 180, Math.atan2(Math.cos(phi), Math.sin(phi))]; }
export const REGIONS: Record<string, [number, number]> = {
  indonesia: [118, -3], jawa: [110, -7], sumatra: [101, 0], kalimantan: [114, 0], sulawesi: [121, -2], papua: [137, -4], bali: [115, -8],
  asia: [100, 28], 'asia-tenggara': [110, 5], china: [105, 33], jepang: [138, 36], india: [79, 21], arab: [46, 24], eropa: [15, 50], afrika: [20, 4], mesir: [30, 27],
  'amerika-utara': [-100, 40], amerika: [-98, 38], 'amerika-selatan': [-60, -15], brasil: [-52, -10], australia: [134, -25], pasifik: [-155, 5], atlantik: [-35, 20], hindia: [78, -18],
  antartika: [30, -82], arktik: [10, 82], rusia: [95, 60], himalaya: [86, 29], sahara: [10, 23], amazon: [-62, -4],
};

// ------------------------------------------------------------------ Matahari
export function makeSun(r = 1): THREE.Group {
  const G = new THREE.Group();
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, map: { value: tex('sun.jpg') } }, vertexShader: VS,
    fragmentShader: NOISE + `uniform float t;uniform sampler2D map;varying vec3 vP,vN,vW;varying vec2 vUv;
    void main(){vec3 p=normalize(vP);float g=fbm(p*6.+vec3(t*.05));float c=fbm(p*60.+g*3.+t*.12);
    vec2 uv=vUv+vec2(g,c)*.006;vec3 tx=texture2D(map,uv).rgb;float lv=dot(tx,vec3(.35,.5,.15));
    float sf=fbm(p*5.+11.)*.5+.5;float spots=smoothstep(.69,.71,sf);float pen=smoothstep(.65,.69,sf);
    vec3 V=normalize(cameraPosition-vW);float mu=max(dot(V,vN),0.);float limb=pow(mu,.42);
    float gr=noise(p*260.+t*.3)*.5+.5;float v=clamp(lv*1.15+c*.3+(gr-.5)*.28,0.,1.3);vec3 col=mix(vec3(.82,.2,.02),vec3(1.,.72,.3),smoothstep(.2,1.,v))*(.7+.45*v);
    col*=limb*mix(1.,.55,pen)*mix(1.,.12,spots);col=mix(col,vec3(1.,.5,.12)*.9,pow(1.-mu,2.)*.45);gl_FragColor=vec4(col*.95,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 160, 96), m); G.add(s);
  const cor = new THREE.Mesh(new THREE.PlaneGeometry(r * 7, r * 7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: BILL,
    fragmentShader: NOISE + `uniform float t,k;varying vec2 vUv;void main(){vec2 q=(vUv-.5)*7.;float r=length(q);float an=atan(q.y,q.x);
    float ray=fbm(vec3(cos(an)*3.,sin(an)*3.,r*.6-t*.1))*.5+.5;float edge=smoothstep(.985,1.01,r);float prom=smoothstep(.62,.8,fbm(vec3(cos(an)*6.,sin(an)*6.,r*3.+1.+t*.05))*.5+.5)*exp(-(r-1.)*18.)*edge;
    float f=exp(-(r-1.)*3.2)*edge*(.25+ray*.75)*.6+prom*1.4;gl_FragColor=vec4(vec3(1.,.55,.22)*f*k,1.);}` }));
  G.add(cor);
  G.userData = { spin: s, def: BODIES.sun, cor, upd: (t: number) => { m.uniforms.t.value = t; (cor.material as THREE.ShaderMaterial).uniforms.t.value = t; s.rotation.y = t * .02; } };
  return G;
}
/** cahaya matahari jauh (titik terang + pendar), untuk adegan planet yang memperlihatkan Matahari di langit */
export function sunFlare(size = 6, col: [number, number, number] = [1, .9, .75]): THREE.Mesh {
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Vector3(...col) } }, vertexShader: BILL,
    fragmentShader: `uniform vec3 col;varying vec2 vUv;void main(){vec2 q=vUv-.5;float r=length(q)*2.;float core=smoothstep(.13,.1,r);float g=exp(-r*7.)*1.2+exp(-r*2.2)*.25;
    float st=(exp(-abs(q.y)*90.)*exp(-abs(q.x)*3.)+exp(-abs(q.x)*90.)*exp(-abs(q.y)*3.))*.35;gl_FragColor=vec4(col*(core*3.+g+st)*smoothstep(1.,.72,r),1.);}` }));
}

// ------------------------------------------------------------------ stasiun luar angkasa (prosedural)
export function panelTex() { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d')!; g.fillStyle = '#0b1a3a'; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 6; x++) { const v = 30 + ((x * 7 + y * 13) % 11) * 2.5; g.fillStyle = `rgb(${v * .4},${v * .7},${v * 1.9})`; g.fillRect(x * 42 + 3, y * 32 + 3, 38, 28); }
  g.strokeStyle = '#c8a050'; g.lineWidth = 2; g.strokeRect(1, 1, 254, 510); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function foilTex() { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#d9b45a'; g.fillRect(0, 0, 256, 256);
  let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,240,190' : '120,80,20'},${R() * .35})`; g.beginPath(); const x = R() * 256, y = R() * 256; g.moveTo(x, y); g.lineTo(x + R() * 40 - 20, y + R() * 40 - 20); g.lineTo(x + R() * 40 - 20, y + R() * 40 - 20); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function makeStation(): THREE.Group {
  const G = new THREE.Group(); const white = new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: .45, metalness: .2 }); const foil = new THREE.MeshStandardMaterial({ map: foilTex(), roughness: .25, metalness: .85 });
  const truss = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: .5, metalness: .6 }); const pan = new THREE.MeshStandardMaterial({ map: panelTex(), roughness: .32, metalness: .35 });
  const cyl = (r: number, l: number, m: THREE.Material, x = 0, y = 0, z = 0, rz = Math.PI / 2) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 48, 1), m); o.position.set(x, y, z); o.rotation.z = rz; G.add(o); return o; };
  cyl(.17, 1.3, white); cyl(.15, .7, foil, 0, 0, -.55, 0).rotation.x = Math.PI / 2; cyl(.16, .8, white, -1.0); cyl(.13, .5, foil, .95);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(5.2, .07, .07), truss); tb.position.set(0, .32, 0); G.add(tb);
  for (const x of [-2.3, -1.6, 1.6, 2.3]) for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.5, .012, 1.7), pan); p.position.set(x, .32, s * .95); p.rotation.z = -.75; G.add(p); }
  const rad = new THREE.Mesh(new THREE.BoxGeometry(.6, .01, .35), white); rad.position.set(.2, -.32, .2); G.add(rad);
  return G;
}
