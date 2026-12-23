/**
 * Planet — adegan tahap 2: tata surya berorbit, perbandingan ukuran, Bulan mengitari Bumi, planet raksasa dengan bulan-bulannya.
 */
import { THREE, sky, ease, easeIO, lerp, D2R, rng, NOISE, VS, fitDist } from './kit';
import { BODIES, PLANET_ORDER, makeBody, makeEarth, makeSun, sunFlare } from './bodies';
import type { ShotFn, Live, PlanetSpec } from './shots';
import { cosmicShots } from './cosmic';
import { craftShots } from './craft';

export interface Tag { p: THREE.Vector3; name: string; sub?: string; k?: number; r?: number }

// ------------------------------------------------------------------ bulan-bulan prosedural (Io, Europa, Ganymede, Callisto, Titan, Phobos…)
const MOONS: Record<string, { name: string; km: number; fs: string }> = {
  io: { name: 'Io', km: 1821, fs: `vec3 c=mix(vec3(.93,.86,.45),vec3(.86,.55,.2),smoothstep(-.1,.4,n));c=mix(c,vec3(.98,.96,.85),smoothstep(.3,.6,n2)*.5);c=mix(c,vec3(.22,.1,.04),smoothstep(.56,.7,fbm(p*9.+3.)));` },
  europa: { name: 'Europa', km: 1561, fs: `vec3 c=mix(vec3(.92,.9,.86),vec3(.78,.68,.58),smoothstep(0.,.5,n)*.6);float cr=pow(1.-abs(noise(p*14.+n*2.)),26.)+pow(1.-abs(noise(p*31.+3.)),40.)*.7;c=mix(c,vec3(.55,.32,.2),clamp(cr,0.,1.)*.8);` },
  ganymede: { name: 'Ganymede', km: 2634, fs: `vec3 c=mix(vec3(.42,.38,.33),vec3(.72,.68,.62),smoothstep(-.1,.3,n));c*=.85+.3*n2;` },
  callisto: { name: 'Callisto', km: 2410, fs: `vec3 c=mix(vec3(.25,.22,.19),vec3(.45,.4,.34),n2);float sp=smoothstep(.62,.7,noise(p*40.)*.5+.5);c=mix(c,vec3(.85,.82,.78),sp*.8);` },
  titan: { name: 'Titan', km: 2575, fs: `vec3 c=mix(vec3(.85,.58,.25),vec3(.75,.48,.18),n*.6+.3);c=mix(c,vec3(.95,.72,.4),smoothstep(.2,.6,n2)*.3);` },
  enceladus: { name: 'Enceladus', km: 252, fs: `vec3 c=vec3(.95,.97,1.)*(.9+.1*n2);float cr=pow(1.-abs(noise(p*12.)),30.);c=mix(c,vec3(.6,.75,.85),cr*.7);` },
  phobos: { name: 'Phobos', km: 11, fs: `vec3 c=vec3(.38,.33,.29)*(.75+.4*n2);` },
};
export function makeMoon(id: string, sunDir: THREE.Vector3): THREE.Mesh {
  const d = MOONS[id] ?? MOONS.ganymede;
  const m = new THREE.ShaderMaterial({ uniforms: { sun: { value: sunDir } }, vertexShader: VS, fragmentShader: NOISE + `uniform vec3 sun;varying vec3 vP,vN,vW;void main(){vec3 p=normalize(vP);float n=fbm(p*3.);float n2=fbm(p*11.+n)*.5+.5;${d.fs}
    float l=max(dot(normalize(vN),sun),0.);gl_FragColor=vec4(c*pow(l,.85)*1.05+c*.008,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), m); if (id === 'phobos') s.scale.set(1.3, .95, 1); return s;
}

// ------------------------------------------------------------------ garis orbit
function orbitLine(r: number, col = 0x8fb4ff, op = .28, tilt = 0): THREE.Line {
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); l.rotation.x = tilt; return l;
}

// ------------------------------------------------------------------ tata surya: Matahari + 8 planet di orbitnya (jarak & ukuran dirapatkan)
const SYS_R = [3.2, 4.4, 5.7, 7.0, 9.6, 12.4, 14.8, 17.0]; // jari-jari orbit (tidak sesuai skala, supaya muat)
const SYS_S = [.12, .2, .21, .15, .62, .52, .34, .33];    // ukuran tampil (dibesarkan)
const SYS_W = [4.15, 1.62, 1, .53, .084, .034, .012, .006]; // kecepatan sudut relatif (periode nyata)
function system(sp: PlanetSpec, aspect: number, seed: number): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, aspect, .05, 4000); sky(scene, { milky: .9, seed });
  const sun = makeSun(1.6); scene.add(sun); const ph0 = PLANET_ORDER.map(() => R() * Math.PI * 2);
  const lights = new THREE.PointLight(0xfff2dd, 3.2, 0, 0); scene.add(lights);
  const items = PLANET_ORDER.map((id, i) => { const dir = new THREE.Vector3(1, 0, 0); const B = makeBody(id, dir, { amb: .02 }); B.scale.setScalar(SYS_S[i]); scene.add(B); scene.add(orbitLine(SYS_R[i], id === sp.body ? 0xffd45a : 0x8fb4ff, id === sp.body ? .7 : .22)); return { id, B, dir, i }; });
  const focus = sp.body && PLANET_ORDER.includes(sp.body) ? PLANET_ORDER.indexOf(sp.body) : -1;
  const v = aspect < 1; const D = v ? 46 : 41; const tg = new THREE.Vector3(); const P = new THREE.Vector3();
  const posOf = (i: number, lt: number) => { const a = ph0[i] + lt * SYS_W[i] * .35; return P.set(Math.cos(a) * SYS_R[i], 0, Math.sin(a) * SYS_R[i]).clone(); };
  return { scene, cam, bloom: [.55, .5, .78], anchor: () => new THREE.Vector3(),
    tags: () => items.map(it => ({ p: it.B.position.clone().add(new THREE.Vector3(0, SYS_S[it.i] * 1.15, 0)), name: BODIES[it.id].name, k: focus < 0 || focus === it.i ? 1 : .45, r: SYS_S[it.i] })),
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur));
      for (const it of items) { const p = posOf(it.i, lt); it.B.position.copy(p); it.dir.copy(p).negate().normalize(); it.B.userData.upd?.(lt); const sp2 = it.B.userData.spin as THREE.Object3D; if (it.id !== 'earth') sp2.rotation.y = lt * .3; }
      sun.userData.upd(lt);
      if (focus >= 0) { const p = posOf(focus, lt); tg.lerpVectors(new THREE.Vector3(), p, ease(k * 1.6)); const d = lerp(D, SYS_S[focus] * 14 + 3, ease(k * 1.4)); const a = Math.atan2(p.z, p.x) + Math.PI - .55; cam.position.set(tg.x + Math.cos(a) * d * .7, d * .34, tg.z + Math.sin(a) * d * .7); cam.lookAt(tg); }
      else { const a = .6 + lt * .025 + R() * 0; const hy = v ? .74 : .5, hr = v ? .62 : .78; cam.position.set(Math.cos(a) * D * hr * lerp(1.08, .92, k), D * lerp(hy, hy * .8, k), Math.sin(a) * D * hr * lerp(1.08, .92, k)); cam.lookAt(0, 0, 0); }
      if (v) cam.setViewOffset(1000, Math.round(1000 / aspect), 0, Math.round(1000 / aspect * .05), 1000, Math.round(1000 / aspect)); } } as Live & { tags: () => Tag[] };
}

// ------------------------------------------------------------------ perbandingan ukuran: benda berjajar sesuai skala nyata
const hasSunOf = (ids: string[]) => ids.includes('sun');
function compare(sp: PlanetSpec, aspect: number, seed: number): Live {
  const ids0 = (sp.bodies?.length ? sp.bodies : sp.body ? ['earth', sp.body] : ['earth', 'jupiter']).filter((x, i, a) => BODIES[x] && a.indexOf(x) === i).slice(0, 9);
  const ids = ids0.length >= 2 ? ids0 : ['earth', 'jupiter']; const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(32, aspect, .01, 6000); sky(scene, { milky: .7, seed });
  const sunDir = new THREE.Vector3(.35, .3, .88).normalize(); const L = new THREE.DirectionalLight(0xffffff, 2.5); L.position.copy(sunDir); scene.add(L);
  // urut kecil → besar; Matahari (sangat besar) tampil sebagian di tepi
  const sorted = [...ids].sort((a, b) => BODIES[a].km - BODIES[b].km); const hasSun = sorted.includes('sun'); const big = sorted.filter(x => x !== 'sun'); const kmMax = BODIES[big[big.length - 1] ?? 'earth'].km;
  const unit = 1 / kmMax; // planet terbesar = jari-jari 1
  const objs: { id: string; B: THREE.Group; r: number; x: number }[] = []; let x = 0; const gap = .22;
  for (const id of big) { const r = Math.max(.012, BODIES[id].km * unit); const rr = BODIES[id].ring && BODIES[id].ring!.k > .5 ? r * 2.15 : r; const B = id === 'earth' ? makeEarth(sunDir) : makeBody(id, sunDir, { amb: .015 }); B.scale.setScalar(r); x += rr; B.position.set(x, 0, 0); x += rr + gap; scene.add(B); objs.push({ id, B, r, x: B.position.x }); }
  const v0 = aspect < 1; const col = v0 && objs.length > 3 && !hasSunOf(ids);
  if (col) { let y = 0; for (const o of objs) { const rr = BODIES[o.id].ring && BODIES[o.id].ring!.k > .5 ? o.r * 1.25 : o.r; y -= rr; o.B.position.set(0, y, 0); y -= rr + gap * .8; } const hgt = -y - gap * .8; for (const o of objs) o.B.position.y += hgt / 2 - .35; }
  const width = col ? 2.6 : x - gap; if (!col) for (const o of objs) o.B.position.x -= width / 2; const cx = 0;
  let sunG: THREE.Group | null = null; if (hasSun) { const rs = BODIES.sun.km * unit; sunG = makeSun(rs); sunG.position.set(-width / 2 - rs - .45, 0, 0); scene.add(sunG); ((sunG.userData.cor as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.k.value = .3; sunG.position.z = -rs * .02; }
  const v = aspect < 1; const span = Math.max(width, 2.2) + (hasSun ? 2.2 : 0); const colTop = col ? objs[0].B.position.y + objs[0].r : 0, colBot = col ? objs[objs.length - 1].B.position.y - objs[objs.length - 1].r : 0; const colVis = col ? (colTop - colBot) / .56 : 0; const colTg = col ? (colTop + colBot) / 2 - .14 * colVis : 0;
  const fitW = (w: number) => (w / 2) / (Math.tan(cam.fov * D2R / 2) * aspect) * 1.12;
  const rsun = hasSun ? BODIES.sun.km * unit : 0; const sunView = hasSun && rsun > 8; // Matahari jauh lebih besar → tampil sebagai lengkung raksasa
  const dEnd = sunView ? rsun * (v ? 1.3 : .7) : col ? (colVis / 2) / Math.tan(cam.fov * D2R / 2) : Math.max(fitW(span), fitDist(1, v ? .5 : .62, cam.fov, aspect)); const small = objs[0];
  return { scene, cam, bloom: hasSun ? [.5, .5, .8] : [.22, .45, .9], anchor: () => new THREE.Vector3(),
    tags: () => [...(sunG ? [{ p: sunG.position.clone().add(new THREE.Vector3(BODIES.sun.km * unit * .7, BODIES.sun.km * unit * .55, 0)), name: 'Matahari', sub: 'Ø 1.392.700 km', r: 0, below: false }] : []), ...objs.map((o, oi) => ({ p: o.B.position.clone().add(new THREE.Vector3(0, -o.r * 1.12, 0)), name: BODIES[o.id].name, sub: objs.length > 4 ? undefined : 'Ø ' + (BODIES[o.id].km * 2).toLocaleString('id-ID') + ' km', r: o.r, below: col ? false : objs.length > 4 ? oi % 2 === 1 : !v })).map((t2, oi) => col ? { ...t2, p: objs[oi].B.position.clone().add(new THREE.Vector3(Math.max(objs[oi].r * (BODIES[objs[oi].id].ring ? 2.3 : 1.1), .12) * (objs[oi].r < .1 && oi % 2 === 1 ? -1 : 1), 0, 0)), side: true, left: objs[oi].r < .1 && oi % 2 === 1, sub: 'Ø ' + (BODIES[objs[oi].id].km * 2).toLocaleString('id-ID') + ' km' } : t2.below ? t2 : { ...t2, p: t2.p.add(new THREE.Vector3(0, t2.r! * 2.24, 0)) })] as any,
    upd: (lt, dur) => { const k = easeIO(Math.min(1, lt / Math.max(2.5, dur * .75)));
      for (const o of objs) { o.B.userData.upd?.(lt); const s2 = o.B.userData.spin as THREE.Object3D; s2.rotation.y = lt * .12 + o.x; } sunG?.userData.upd(lt);
      // mulai dekat benda terkecil, mundur memperlihatkan semuanya
      const tg = new THREE.Vector3(lerp(small.B.position.x, sunView ? -width / 2 - .45 - dEnd * Math.tan(cam.fov * D2R / 2) * Math.min(1, aspect) * (v ? .2 : .35) : cx + (hasSun ? -1.1 : 0) + (col ? .55 : 0), k), lerp(col ? small.B.position.y : 0, col ? colTg : v ? -.1 : 0, k), 0); const d = lerp(fitDist(small.r, v ? .4 : .3, cam.fov, aspect), dEnd, k);
      cam.position.set(tg.x + d * .08, tg.y + d * .12, d); cam.lookAt(tg); } } as Live;
}

// ------------------------------------------------------------------ Bulan mengitari Bumi
function earthMoon(sp: PlanetSpec, aspect: number, seed: number): Live {
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 4000); sky(scene, { milky: .9, seed });
  const sunDir = new THREE.Vector3(.85, .2, .5).normalize(); const E = makeEarth(sunDir); scene.add(E); const M = makeBody('moon', sunDir); M.scale.setScalar(.273); scene.add(M);
  const v = aspect < 1; const OR = v ? 3.3 : 5; const ring = orbitLine(OR, 0x9fc0ff, .3, .09); scene.add(ring); const R = rng(seed); const a0 = R() * 6;
  return { scene, cam, bloom: [.22, .45, .9], anchor: () => new THREE.Vector3(),
    tags: () => [{ p: M.position.clone().add(new THREE.Vector3(0, .42, 0)), name: 'Bulan', r: .27 }, { p: new THREE.Vector3(0, 1.25, 0), name: 'Bumi', r: 1 }],
    upd: (lt, dur) => { const a = a0 + lt * .32; M.position.set(Math.cos(a) * OR, Math.sin(a) * OR * .09, Math.sin(a) * OR); M.userData.upd?.(lt); (M.userData.spin as THREE.Object3D).rotation.y = -a + Math.PI / 2; E.userData.upd(lt); (E.userData.spin as THREE.Object3D).rotation.y = lt * .08;
      const k = easeIO(lt / Math.max(2, dur)); const d = v ? 14 : 13; const ca = .4 + lt * .03; cam.position.set(Math.sin(ca) * d * lerp(1.05, .95, k), d * .42, Math.cos(ca) * d * lerp(1.05, .95, k)); cam.lookAt(0, -.3, 0); } } as Live;
}

// ------------------------------------------------------------------ planet raksasa + bulan-bulannya (Jupiter: Galilean, Saturnus: Titan & Enceladus)
function moonsShot(sp: PlanetSpec, aspect: number, seed: number): Live {
  const id = sp.body === 'saturn' ? 'saturn' : sp.body === 'mars' ? 'mars' : 'jupiter'; const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, aspect, .01, 4000); sky(scene, { milky: .9, seed });
  const sunDir = new THREE.Vector3(.8, .15, .58).normalize(); const B = makeBody(id, sunDir); scene.add(B);
  const list = id === 'jupiter' ? ['io', 'europa', 'ganymede', 'callisto'] : id === 'saturn' ? ['enceladus', 'titan'] : ['phobos'];
  const R = rng(seed); const ms = list.map((m, i) => { const mesh = makeMoon(m, sunDir); const s = id === 'mars' ? .08 : Math.max(.09, MOONS[m].km / BODIES[id].km * 3.2); mesh.scale.multiplyScalar(s); scene.add(mesh); return { m, mesh, r: (id === 'saturn' ? 2.7 : 1.7) + i * (id === 'jupiter' ? .62 : 1.1), a: R() * 6.28, w: .35 / (1 + i * .8), s }; });
  const v = aspect < 1;
  return { scene, cam, bloom: [.22, .45, .9], anchor: () => new THREE.Vector3(),
    tags: () => ms.map(o => ({ p: o.mesh.position.clone().add(new THREE.Vector3(0, o.s + .12, 0)), name: MOONS[o.m].name, k: .9, r: o.s })),
    upd: (lt, dur) => { B.userData.upd?.(lt); (B.userData.spin as THREE.Object3D).rotation.y = lt * .08; for (const o of ms) { const a = o.a + lt * o.w; o.mesh.position.set(Math.cos(a) * o.r, Math.sin(a) * o.r * .06, Math.sin(a) * o.r); o.mesh.rotation.y = -a; }
      const k = easeIO(lt / Math.max(2, dur)); const d = (v ? 11.5 : 8.5) * (id === 'saturn' ? 1.25 : 1) * lerp(1.06, .94, k); const ca = -.25 + lt * .02; cam.position.set(Math.sin(ca) * d, d * .2, Math.cos(ca) * d); cam.lookAt(0, -.2, 0); } } as Live;
}

function moonBody(sp: PlanetSpec, aspect: number, seed: number): Live {
  const mid = MOONS[sp.fx ?? ''] ? sp.fx! : 'titan'; const host = sp.body === 'saturn' || ['titan', 'enceladus'].includes(mid) ? 'saturn' : sp.body === 'mars' || ['phobos'].includes(mid) ? 'mars' : 'jupiter';
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(34, aspect, .01, 4000); sky(scene, { milky: .9, seed }); const sunDir = new THREE.Vector3(.7, .2, .68).normalize();
  const M = makeMoon(mid, sunDir); scene.add(M); if (mid === 'titan') { const h = new THREE.Mesh(new THREE.SphereGeometry(1.06, 96, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { sun: { value: sunDir } }, vertexShader: VS,
    fragmentShader: `uniform vec3 sun;varying vec3 vN,vW;void main(){vec3 V=normalize(cameraPosition-vW);float rim=-dot(V,vN);float a=pow(smoothstep(0.,.36,rim),2.5);gl_FragColor=vec4(vec3(1.,.65,.3)*a*.8*smoothstep(-.3,.4,dot(vN,sun)),1.);}` })); M.add(h); }
  const H = makeBody(host, sunDir); H.scale.setScalar(9); H.position.set(-14, 3, -38); scene.add(H); const R = rng(seed); const v = aspect < 1;
  return { scene, cam, bloom: [.22, .45, .9], anchor: () => new THREE.Vector3(), tags: () => [{ p: new THREE.Vector3(0, 1.25, 0), name: MOONS[mid].name, sub: 'BULAN ' + BODIES[host].name.toUpperCase(), r: 1 }],
    upd: (lt, dur) => { const k = easeIO(lt / Math.max(2, dur)); M.rotation.y = R() * 0 + lt * .06; H.userData.upd?.(lt); const d = fitDist(1, v ? .74 : .55, 34, aspect) * lerp(1.12, .92, k); const a = -.2 + lt * .02; cam.position.set(Math.sin(a) * d, d * .08, Math.cos(a) * d); cam.lookAt(0, v ? -.15 : 0, 0); } } as Live;
}
export const moreShots: Record<string, ShotFn> = { system, compare, 'earth-moon': earthMoon, moons: moonsShot, moonbody: moonBody, ...cosmicShots, ...craftShots };
export { MOONS, sunFlare };
