/**
 * Planet — "satu semesta": kalimat-kalimat berurutan tentang Matahari, planet, Bulan & bulan-bulan planet digambar di SATU dunia 3D yang sama
 * (Matahari raksasa di kiri, planet berjajar sesuai ukuran nyata). Pindah kalimat = kamera TERBANG dari benda lama ke benda baru
 * (menjauh bila jaraknya jauh, menggeser, lalu mendekat) — bukan ganti adegan. Banding ukuran = kamera membingkai benda-benda itu sekaligus.
 */
import { THREE, sky, fitDist, ease, easeIO, lerp, D2R, rng } from './kit';
import { BODIES, PLANET_ORDER, makeBody, makeEarth, makeSun, REGIONS, earthFace } from './bodies';
import { makeMoon, MOONS } from './shots2';
import type { Live, PlanetSpec } from './shots';
import { frameUp } from './shots';

/** jenis adegan yang bisa digabung ke satu semesta */
export const UNIVERSE_SHOTS = new Set(['body', 'compare', 'earth-night', 'earth-dawn', 'earth-far', 'earth-moon', 'moons', 'moonbody']);
export interface UPart { spec: PlanetSpec; start: number; end: number }

const JR = BODIES.jupiter.km; // jari-jari Jupiter = 1 satuan
interface Obj { id: string; G: THREE.Object3D; pos: THREE.Vector3; r: number; frame: number; isMoon?: boolean }
function layout(): { items: { id: string; pos: THREE.Vector3; r: number }[]; sun: { pos: THREE.Vector3; r: number } } {
  const items: { id: string; pos: THREE.Vector3; r: number }[] = []; let x = 0, prevR = 0;
  PLANET_ORDER.forEach((id, i) => { const r = BODIES[id].km / JR; const rr = id === 'saturn' ? r * 2.25 : r; const gap = .45 + .55 * (prevR + rr); if (i > 0) x += gap; x += i > 0 ? rr : 0;
    items.push({ id, pos: new THREE.Vector3(x, Math.sin(i * 1.7) * .05, Math.cos(i * 2.3) * .25), r }); x += rr; prevR = rr; });
  const sr = BODIES.sun.km / JR; return { items, sun: { pos: new THREE.Vector3(-(sr + 1.4), 0, -1.5), r: sr } };
}

export function universeShot(parts: UPart[], aspect: number, seed: number): Live {
  const R = rng(seed); const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(34, aspect, .002, 6000); sky(scene, { milky: .9, seed, rot: R() * 6 });
  const L0 = layout(); const lightDir = new THREE.Vector3(-1, .14, .42).normalize();
  const objs: Record<string, Obj> = {};
  // Matahari
  const sun = makeSun(L0.sun.r); sun.position.copy(L0.sun.pos); scene.add(sun); ((sun.userData.cor as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.k.value = .07;
  objs.sun = { id: 'sun', G: sun, pos: L0.sun.pos, r: L0.sun.r, frame: L0.sun.r };
  // planet
  for (const it of L0.items) { const dir = lightDir.clone(); const B = it.id === 'earth' ? makeEarth(dir) : makeBody(it.id, dir, { amb: .01 }); B.scale.setScalar(it.r); B.position.copy(it.pos); scene.add(B); objs[it.id] = { id: it.id, G: B, pos: it.pos, r: it.r, frame: it.id === 'saturn' ? it.r * 2.3 : it.id === 'uranus' ? it.r * 1.4 : it.r }; }
  // Bulan & Pluto/Ceres di dekatnya
  const ep = objs.earth.pos; const moonR = BODIES.moon.km / JR; const M = makeBody('moon', lightDir.clone()); M.scale.setScalar(moonR); const mPos = ep.clone().add(new THREE.Vector3(.34, .07, -.85)); M.position.copy(mPos); scene.add(M); objs.moon = { id: 'moon', G: M, pos: mPos, r: moonR, frame: moonR };
  const np = objs.neptune.pos; for (const [id, off] of [['pluto', new THREE.Vector3(.9, .08, -.4)], ['ceres', null]] as [string, THREE.Vector3 | null][]) { const r = BODIES[id].km / JR; const B = makeBody(id, lightDir.clone()); B.scale.setScalar(r);
    const p = off ? np.clone().add(off) : objs.mars.pos.clone().lerp(objs.jupiter.pos, .35).add(new THREE.Vector3(0, .06, .1)); B.position.copy(p); scene.add(B); objs[id] = { id, G: B, pos: p, r, frame: r }; }
  // bulan-bulan Jupiter & Saturnus (diperbesar ×1,8 supaya terlihat)
  const moonSet: Record<string, string[]> = { jupiter: ['io', 'europa', 'ganymede', 'callisto'], saturn: ['titan', 'enceladus'], mars: ['phobos'] };
  for (const [host, ids] of Object.entries(moonSet)) ids.forEach((id, i) => { const h = objs[host]; const r = Math.max(.008, MOONS[id].km / JR * 1.8); const mesh = makeMoon(id, lightDir.clone()); mesh.scale.multiplyScalar(r);
    const a = .9 + i * 1.25, d = h.frame * (host === 'mars' ? 2.6 : 1.5) + i * h.r * .55; const p = h.pos.clone().add(new THREE.Vector3(Math.cos(a) * d, Math.sin(i * 1.3) * h.r * .08, Math.sin(a) * d * .6)); mesh.position.copy(p); scene.add(mesh); objs[id] = { id, G: mesh, pos: p, r, frame: r, isMoon: true }; });
  const L = new THREE.DirectionalLight(0xffffff, 2.6); L.position.copy(lightDir); scene.add(L);

  // ---- tujuan kamera per kalimat
  interface Goal { aim: THREE.Vector3; dir: THREE.Vector3; D: number; drift: string; tags: { p: THREE.Vector3; name: string; sub?: string; r: number; below?: boolean }[]; earthY?: number; earthX?: number; far?: boolean }
  const v = aspect < 1; const fill = v ? .74 : .52; const up = new THREE.Vector3(0, 1, 0);
  const dayDir = (k: number) => { const d = lightDir.clone().multiplyScalar(.5).add(new THREE.Vector3(0, .1, 1)).normalize(); return d.applyAxisAngle(up, (k % 2 ? 1 : -1) * (6 + (k * 7) % 11) * D2R); };
  const fitW = (half: number) => half / (Math.tan(cam.fov * D2R / 2) * Math.min(1, aspect)) * 1.08;
  const goal = (sp: PlanetSpec, k: number): Goal => {
    const sh = sp.shot; const tagsOf = (ids: string[]) => ids.filter(id => objs[id]).map(id => ({ p: objs[id].pos.clone().add(new THREE.Vector3(0, objs[id].frame * 1.15 + .004, 0)), name: id in BODIES ? BODIES[id].name : MOONS[id]?.name ?? id, sub: id in BODIES && ids.length > 1 ? 'Ø ' + (BODIES[id].km * 2).toLocaleString('id-ID') + ' km' : undefined, r: objs[id].r }));
    const frameGroup = (ids: string[]) => { const os = ids.map(i => objs[i]).filter(Boolean); const mn = new THREE.Vector3(1e9, 1e9, 1e9), mx = new THREE.Vector3(-1e9, -1e9, -1e9); for (const o of os) { mn.min(o.pos.clone().subScalar(o.frame)); mx.max(o.pos.clone().addScalar(o.frame)); }
      const c = mn.clone().add(mx).multiplyScalar(.5); const half = Math.max((mx.x - mn.x) / 2, (mx.y - mn.y) / 2 * Math.min(1, aspect) / Math.min(1, 1 / aspect)); return { c, D: Math.max(fitW(half), .05) }; };
    if (sh === 'compare' || sh === 'earth-moon' || sh === 'moons') {
      let ids = sh === 'earth-moon' ? ['earth', 'moon'] : sh === 'moons' ? [sp.body && moonSet[sp.body] ? sp.body : 'jupiter', ...moonSet[sp.body && moonSet[sp.body] ? sp.body : 'jupiter']] : (sp.bodies?.length ? sp.bodies : ['earth', sp.body ?? 'jupiter']).filter(i => objs[i]);
      if (ids.includes('sun') && ids.length > 1) { const others = ids.filter(i => i !== 'sun'); const g0 = frameGroup(others); const s = objs.sun; const edge = s.pos.x + s.r; const c = new THREE.Vector3((edge + g0.c.x) / 2 - .2, g0.c.y, g0.c.z); const half = Math.max(1.2, (g0.c.x - edge) / 2 + objs[others[others.length - 1]].frame + .6);
        return { aim: c, dir: new THREE.Vector3(0, .08, 1).normalize(), D: fitW(half), drift: 'push', tags: tagsOf(ids.filter(i => i !== 'sun')) }; }
      if (ids.length < 2) ids = ['earth', 'jupiter']; const g = frameGroup(ids); return { aim: g.c, dir: dayDir(k), D: g.D, drift: 'push', tags: tagsOf(sh === 'moons' ? ids.slice(1) : ids) };
    }
    const id = sh === 'moonbody' ? (sp.fx && objs[sp.fx] ? sp.fx : 'titan') : sh.startsWith('earth') ? 'earth' : sp.body && objs[sp.body] ? sp.body : 'earth'; const o = objs[id];
    const f = REGIONS[sp.focus ?? ''] ?? (sh === 'earth-dawn' ? REGIONS.asia : REGIONS.indonesia); const [ex, ey] = earthFace(f[0], f[1]);
    let dir = dayDir(k), D = fitDist(o.frame, id === 'sun' ? fill * .8 : fill, cam.fov, aspect), aim = o.pos.clone(), drift = sp.cam ?? 'orbit';
    if (sh === 'earth-night') { { const s = L0.sun.pos.clone().sub(o.pos).normalize(); dir = s.clone().negate().applyAxisAngle(up, 1.15); if (dir.z < 0) dir = s.clone().negate().applyAxisAngle(up, -1.15); dir.y += .12; dir.normalize(); D *= .95; } }
    if (sh === 'earth-dawn') { dir = new THREE.Vector3(0, .05, 1).addScaledVector(lightDir, -.35).normalize(); D = o.r * (v ? 2.4 : 2); aim = o.pos.clone().addScaledVector(lightDir, o.r * .75).add(new THREE.Vector3(0, o.r * .2, 0)); drift = 'hold'; }
    if (sp.cam === 'close') { D = o.r * (v ? 2.05 : 1.75); aim = o.pos.clone().add(new THREE.Vector3(0, o.r * (v ? .7 : .55), 0)); }
    if (o.isMoon) D *= 1.1;
    // planet kita menghadap wilayah yang disebut (fajar/malam: wilayah ke tepi terang/gelap)
    const earthY = id === 'earth' ? ey + Math.atan2(dir.x, dir.z) - (sh === 'earth-night' ? 0 : 0) : undefined;
    return { aim, dir, D, drift, tags: [], earthY, earthX: id === 'earth' ? ex * .85 : undefined, far: sh === 'earth-far' };
  };
  const goals = parts.map((p, k) => goal(p.spec, k));
  const t0 = parts[0].start;
  // posisi kamera dalam satu kalimat (gerak pelan setelah tiba)
  const settle = (k: number, t: number) => { const g = goals[k], p = parts[k]; const dur = Math.max(1, p.end - p.start); const u = Math.max(0, Math.min(1, (t - p.start) / dur)); const e = ease(u);
    let D = g.D, dir = g.dir.clone(); const az = (k % 2 ? -1 : 1);
    if (g.far) D = g.D * Math.pow(26, e * e * (3 - 2 * e));
    else switch (g.drift) { case 'push': D *= lerp(1.1, .9, e); break; case 'pull': D *= lerp(.9, 1.12, e); break; case 'zoom-out': D *= lerp(.9, 2.2, e); break; case 'hold': D *= 1 - .04 * e; break; case 'rise': dir.applyAxisAngle(new THREE.Vector3(1, 0, 0), lerp(.14, -.04, e)); break; default: dir.applyAxisAngle(up, az * lerp(-8, 8, e) * D2R); D *= 1 - .06 * e; }
    return { aim: g.aim.clone(), dir: dir.normalize(), D }; };
  const camAt = (t: number) => { let k = 0; while (k < parts.length - 1 && t >= parts[k + 1].start) k++;
    const now = settle(k, t); if (k === 0) return { ...now, k, f: 1 };
    const F = Math.max(1, Math.min(2.6, (parts[k].end - parts[k].start) * .5)); const u = (t - parts[k].start) / F; if (u >= 1) return { ...now, k, f: 1 };
    const prev = settle(k - 1, parts[k].start); const e = easeIO(Math.max(0, u));
    const aim = prev.aim.clone().lerp(now.aim, e); const dir = prev.dir.clone().lerp(now.dir, e).normalize(); const travel = prev.aim.distanceTo(now.aim);
    const bump = Math.max(0, travel * .7 - Math.min(prev.D, now.D) * .3) * Math.sin(Math.PI * e); const D = Math.exp(lerp(Math.log(prev.D), Math.log(now.D), e)) + bump;
    return { aim, dir, D, k, f: e }; };
  const earth = objs.earth.G; const espin = earth.userData.spin as THREE.Object3D; let eY = goals.find(g => g.earthY != null)?.earthY ?? 0, eX = goals.find(g => g.earthX != null)?.earthX ?? 0;
  let curK = 0; const AIM = new THREE.Vector3();
  return { scene, cam, bloom: [.3, .5, .86], anchor: () => objs.earth.pos.clone(), abs: true,
    tags: () => goals[curK]?.tags ?? [], aim: () => AIM,
    upd: (lt) => { const t = lt; const c = camAt(t); curK = c.k;
      // Bumi berputar ke wilayah yang disebut (lewat jalan terpendek)
      const ge = goals[c.k]; if (ge.earthY != null) { let d = ge.earthY + t * .012 - eY; d = Math.atan2(Math.sin(d), Math.cos(d)); eY += d * Math.min(1, .08 + c.f * .2); eX += (ge.earthX! - eX) * .1; }
      espin.rotation.y = eY; earth.rotation.x = eX; earth.userData.upd?.(t);
      for (const o of Object.values(objs)) if (o.id !== 'earth') { o.G.userData.upd?.(t + seed % 30); if (o.isMoon) o.G.rotation.y = t * .05; }
      AIM.copy(c.aim); cam.position.copy(c.aim).addScaledVector(c.dir, c.D); cam.near = Math.max(.0005, c.D * .01); cam.far = Math.max(3000, c.D * 40); cam.lookAt(c.aim); cam.updateProjectionMatrix(); frameUp(cam, aspect); void t0; } } as Live;
}
