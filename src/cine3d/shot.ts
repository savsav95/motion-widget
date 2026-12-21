/**
 * 3D Sinematik — rekaman satu shot panjang di dunia utuh.
 * Kamera = jalur kunci (posisi + titik pandang) yang dihaluskan (Catmull-Rom), ditambah goyang tangan.
 * Tokoh = Person dari mesin 3D bersama, bahannya diganti PBR (tanpa garis tepi), berjalan di jalur antar tempat.
 */
import * as THREE from 'three';
import { Person, PLook, PPose } from '../three3d/person';
import { buildWorld, setTime, setRain, World } from './proto-world';

/** Person → tampilan sinematik: bahan toon diganti standar, garis tepi dibuang */
export function cinePerson(look: PLook): Person {
  const p = new Person(look, .0001);
  p.root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (o.name === 'outline') { o.visible = false; return; }
    const src = m.material as THREE.Material; if ((src as any).isMeshToonMaterial) { const t = src as THREE.MeshToonMaterial; const n = new THREE.MeshStandardMaterial({ color: t.color, roughness: .62, metalness: 0, transparent: t.transparent, opacity: t.opacity }); m.material = n;
      const i = p.mats.indexOf(t as any); if (i >= 0) (p.mats as any)[i] = n; const j = p.headMats.indexOf(t as any); if (j >= 0) (p.headMats as any)[j] = n; }
    m.castShadow = true; });
  return p;
}

export interface Key { t: number; pos: THREE.Vector3; at: THREE.Vector3; fov?: number }
/** posisi kamera pada waktu t dari daftar kunci (halus, kecepatan berubah pelan) */
export function camAt(keys: Key[], t: number, out: THREE.PerspectiveCamera, shake = 1) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[Math.min(keys.length - 1, i + 1)], d = keys[Math.min(keys.length - 1, i + 2)];
  let u = (t - b.t) / Math.max(1e-3, c.t - b.t); u = Math.max(0, Math.min(1, u)); u = u * u * (3 - 2 * u) * .55 + u * .45; // pelan-cepat-pelan lembut
  const cr = (p0: number, p1: number, p2: number, p3: number) => .5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  const V = (f: (k: Key) => THREE.Vector3) => new THREE.Vector3(cr(f(a).x, f(b).x, f(c).x, f(d).x), cr(f(a).y, f(b).y, f(c).y, f(d).y), cr(f(a).z, f(b).z, f(c).z, f(d).z));
  const P = V(k => k.pos), A = V(k => k.at);
  // goyang tangan: gabungan beberapa gelombang lambat
  const s = .012 * shake; P.x += (Math.sin(t * 1.3) + Math.sin(t * 2.9 + 1) * .5) * s; P.y += (Math.sin(t * 1.7 + 2) + Math.sin(t * 3.7) * .4) * s * .8; A.x += Math.sin(t * .9 + 4) * s * 1.5; A.y += Math.sin(t * 1.1 + 3) * s;
  out.position.copy(P); out.lookAt(A); out.rotateZ(Math.sin(t * .8) * .006 * shake);
  const fov = (b.fov ?? 60) + ((c.fov ?? 60) - (b.fov ?? 60)) * u; if (Math.abs(out.fov - fov) > 1e-3) { out.fov = fov; out.updateProjectionMatrix(); }
}

/** jalur jalan tokoh: titik-titik + waktu; mengembalikan posisi, arah hadap, dan apakah sedang berjalan */
export interface WalkKey { t: number; p: THREE.Vector3; face?: number }
export function walkAt(keys: WalkKey[], t: number): { p: THREE.Vector3; face: number; walking: boolean; phase: number } {
  if (t <= keys[0].t) return { p: keys[0].p.clone(), face: keys[0].face ?? 0, walking: false, phase: 0 };
  let dist = 0; for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1]; const seg = a.p.distanceTo(b.p);
    if (t <= b.t) { const u = (t - a.t) / (b.t - a.t); const moving = seg > .01; const p = a.p.clone().lerp(b.p, moving ? u : 0); const face = moving ? Math.atan2(b.p.x - a.p.x, b.p.z - a.p.z) : (b.face ?? a.face ?? 0);
      return { p, face, walking: moving, phase: (dist + seg * u) / .19 * Math.PI }; }
    dist += seg;
  }
  const L = keys[keys.length - 1]; return { p: L.p.clone(), face: L.face ?? 0, walking: false, phase: 0 };
}

/** pose dasar berdiri/berjalan */
export function basePose(t: number, walking: boolean, phase: number, talk: number): PPose {
  const sw = Math.sin(t * 1.1) * .01;
  const P: PPose = { hands: [[-.15, -.4 + sw], [.15, -.4 - sw]], feet: [[-.07, 0], [.07, 0]], lean: walking ? .02 : 0, bob: 0, headTilt: 0, seat: 0, mouth: talk, eyes: 'open', brow: 0 };
  if (walking) { P.walk = phase; P.stride = .085; }
  return P;
}

/** subtitle kata per kata (tengah layar, kata aktif kuning) */
export interface Word { w: string; a: number; b: number; hi?: boolean }
export function drawWords(g: CanvasRenderingContext2D, W: number, H: number, words: Word[], t: number) {
  const cur = words.findIndex(w => t >= w.a && t < w.b); if (cur < 0) return;
  // tampilkan 1–3 kata: kata sebelumnya dalam frasa yang sama + kata aktif
  const start = Math.max(0, cur - 1); const shown = words.slice(start, cur + 1).filter(w => w.b > t - .9);
  const fs = Math.round(W * .062); g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const gap = fs * .3; const widths = shown.map(w => g.measureText(w.w).width); const tot = widths.reduce((s, x) => s + x, 0) + gap * (shown.length - 1);
  let x = (W - tot) / 2; const y = H * .64;
  shown.forEach((w, i) => { const active = w === words[cur]; const pop = active ? Math.min(1, (t - w.a) / .12) : 1; const sc = .82 + .18 * pop;
    g.save(); g.translate(x + widths[i] / 2, y); g.scale(sc, sc); g.lineWidth = fs * .2; g.strokeStyle = 'rgba(10,10,14,.95)'; g.strokeText(w.w, -widths[i] / 2, 0);
    g.fillStyle = active && w.hi !== false ? '#ffd23a' : '#ffffff'; g.fillText(w.w, -widths[i] / 2, 0); g.restore(); x += widths[i] + gap; });
}
/** kalimat → kata dengan waktu dibagi rata (prototipe; versi akhir memakai penyelaras suara) */
export function wordsOf(text: string, a: number, b: number): Word[] {
  const ws = text.split(/\s+/).filter(Boolean); const L = ws.reduce((s, w) => s + w.length + 2, 0); let t = a;
  return ws.map(w => { const d = (b - a) * (w.length + 2) / L; const o = { w, a: t, b: t + d }; t += d; return o; });
}

export { buildWorld, setTime, setRain };
export type { World };
