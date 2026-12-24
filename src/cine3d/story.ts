/**
 * 3D Sinematik — cerita perasaan / pindahan rumah (keluhan pengguna: naskah emosional jadi tokoh berdiri saja).
 * Pembaca kata: duduk di lantai, termenung, mengemas ke kardus, membawa kardus, meninggalkan rumah, kamar kosong, dinding berfoto/bekas paku.
 * Penata dunia `dressStory` (dipanggil setelah buildWorld, sebelum direct): kardus di ruangan, kamar dikosongkan, bingkai/bekas bingkai di dinding.
 */
import { THREE } from './kit';
import { addObst, type World } from './world';

const low = (s: string) => ' ' + s.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f ]+/g, ' ') + ' ';
export const MOVE_RE = /\b(kardus|berkemas|dikemas|mengemas|mengepak|dikepak|pindahan|pindah rumah|rumah lama|rumah baru|mengosongkan|barang barang|koper)\b/;
export const EMPTY_RE = /\b(kosong|melompong|lengang)\b/;
export const FLOOR_RE = /\bduduk( [a-z]+){0,2} di lantai\b|\b(bersila|terduduk|bersimpuh|lesehan|duduk di lantai)\b/;
export const MOPE_RE = /\b(termenung|melamun|merenung|terdiam|tertegun|menerawang)\b/;
export const PACK_RE = /\b(mengemas|dikemas|berkemas|mengepak|dikepak|membereskan barang|memasukkan [a-z ]{0,24}(ke|ke dalam) (kardus|kotak|koper))\b/;
export const BOX_RE = /\b(kardus|kotak kardus|kotak kenangan)\b/;
export const CARRY_RE = /\b(membawa|mengangkat|menggotong|memeluk|mengangkut|menenteng|memikul) ([a-z]+ )?(kardus|kotak)\b/;
export const LEAVE_RE = /\b(melepaskan|meninggalkan|pergi dari|keluar dari|berpamitan dengan|mengucapkan selamat tinggal (pada|untuk|kepada)) rumah\b/;
export const WALL_RE = /\b(dinding|tembok)\b.{0,40}\b(foto|bingkai|lukisan|paku|potret)\b|\b(bekas paku|bingkai foto|foto keluarga)\b/;
export const SCAR_RE = /\b(bekas|hanya menyisakan|kosong|dicopot|dilepas|diturunkan)\b/;

export const isMoveStory = (texts: string[]) => MOVE_RE.test(low(texts.join(' ')));

type PlaceRef = { b: string; room: string } | 'out' | null;
/** cerita pindahan: kalimat tanpa tempat tetap di rumah (kamar), "meninggalkan rumah" → keluar */
export function storyPlaces(texts: string[], places: PlaceRef[]) {
  if (!isMoveStory(texts)) return;
  const home = places.find(p => p && p !== 'out' && /^rumah/.test(p.b)) as { b: string; room: string } | undefined;
  if (!home && places.some(p => p && p !== 'out')) return; // cerita di tempat lain (kantor, kos…)
  const b = home?.b ?? 'rumah'; let cur: PlaceRef = null;
  texts.forEach((tx, i) => { const t = low(tx);
    if (LEAVE_RE.test(t) || (/\b(keluar|melangkah keluar|pergi)\b/.test(t) && CARRY_RE.test(t))) { places[i] = 'out'; cur = 'out'; return; }
    if (places[i]) { cur = places[i]; return; }
    places[i] = cur && cur !== 'out' ? cur : { b, room: /\b(dapur)\b/.test(t) ? 'dapur' : /\b(ruang tamu)\b/.test(t) ? 'ruang-tamu' : 'kamar' }; cur = places[i]; });
}

// ------------------------------------------------------------------ model kardus
const M = (c: string, r = .85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const CARD = M('#b98a56'), CARD2 = M('#a5784a'), TAPE = M('#d9c9a0', .5), INNER = M('#7a5a36');
/** kardus tertutup (lakban) */
export function boxClosed(w = .46, h = .34, d = .36): THREE.Group { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), CARD); b.position.y = h / 2; g.add(b);
  const t = new THREE.Mesh(new THREE.BoxGeometry(.06, .004, d + .004), TAPE); t.position.y = h + .002; g.add(t); const t2 = new THREE.Mesh(new THREE.BoxGeometry(.06, h * .35, .004), TAPE); t2.position.set(0, h - h * .175, d / 2 + .002); g.add(t2);
  const mk = new THREE.Mesh(new THREE.PlaneGeometry(w * .38, h * .2), new THREE.MeshBasicMaterial({ color: '#3a3a3a', transparent: true, opacity: .55 })); mk.position.set(-w * .2, h * .55, d / 2 + .003); g.add(mk);
  g.traverse(o => { o.castShadow = true; o.receiveShadow = true; }); return g; }
/** kardus terbuka berisi barang kenangan (bingkai foto, buku, boneka) */
export function boxOpen(): THREE.Group { const g = new THREE.Group(); const w = .5, h = .3, d = .38, th = .012;
  const wall = (sx: number, sz: number, px: number, pz: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, h, sz), CARD); m.position.set(px, h / 2, pz); g.add(m); };
  wall(w, th, 0, d / 2); wall(w, th, 0, -d / 2); wall(th, d, w / 2, 0); wall(th, d, -w / 2, 0); const fl = new THREE.Mesh(new THREE.BoxGeometry(w, th, d), INNER); fl.position.y = th / 2; g.add(fl);
  // tutup terbuka (4 sayap)
  for (const [px, pz, ax, s, len] of [[0, d / 2, 'x', 1, d * .5], [0, -d / 2, 'x', -1, d * .5], [w / 2, 0, 'z', -1, w * .42], [-w / 2, 0, 'z', 1, w * .42]] as const) {
    const fg = new THREE.Group(); fg.position.set(px, h, pz); const f = new THREE.Mesh(new THREE.BoxGeometry(ax === 'x' ? w : th, th, ax === 'x' ? th : d), CARD2); const L = len;
    if (ax === 'x') { f.geometry = new THREE.BoxGeometry(w * .98, L, th); f.position.set(0, L / 2, 0); fg.rotation.x = s * .55; } else { f.geometry = new THREE.BoxGeometry(th, L, d * .98); f.position.set(0, L / 2, 0); fg.rotation.z = s * .6; }
    fg.add(f); g.add(fg); }
  // isi: bingkai foto, buku, boneka kecil
  const fr = new THREE.Group(); const frame = new THREE.Mesh(new THREE.BoxGeometry(.16, .2, .015), M('#6a4428', .5)); fr.add(frame); const ph = new THREE.Mesh(new THREE.PlaneGeometry(.12, .155), photoMat(3)); ph.position.z = .009; fr.add(ph);
  fr.position.set(-.08, h + .02, -.06); fr.rotation.x = -.35; g.add(fr);
  const bk = new THREE.Mesh(new THREE.BoxGeometry(.18, .04, .13), M('#3a6a9a', .6)); bk.position.set(.11, h - .06, .05); bk.rotation.y = .3; g.add(bk);
  const bear = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), M('#c89a6a', .9)); bear.position.set(.14, h - .01, -.08); g.add(bear); const bh = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8), M('#c89a6a', .9)); bh.position.set(.14, h + .07, -.08); g.add(bh);
  g.traverse(o => { o.castShadow = true; o.receiveShadow = true; }); g.name = 'story-box'; return g; }
/** kardus yang dibawa dua tangan */
export function boxCarry(): THREE.Group { const g = boxClosed(.36, .26, .3); g.position.y = -.13; const w = new THREE.Group(); w.add(g); return w; }

// ------------------------------------------------------------------ foto & bekas foto di dinding
const PH_COLS = [['#f2c79a', '#7fb4ea', '#f6e0b0'], ['#e8a0a0', '#f2e2c8', '#8ec08a'], ['#c8b0e8', '#f8d8a8', '#7a9ad8'], ['#f6d0a8', '#a8d0e8', '#e8c0c8']];
function photoMat(seed: number): THREE.Material { const c = document.createElement('canvas'); c.width = 64; c.height = 80; const x = c.getContext('2d')!; const P = PH_COLS[seed % PH_COLS.length];
  const g = x.createLinearGradient(0, 0, 0, 80); g.addColorStop(0, P[1]); g.addColorStop(1, P[2]); x.fillStyle = g; x.fillRect(0, 0, 64, 80);
  const n = 2 + (seed % 2); for (let i = 0; i < n; i++) { const cx = 14 + i * (40 / Math.max(1, n - 1)), cy = 44 - (i % 2) * 4; x.fillStyle = P[0]; x.beginPath(); x.arc(cx, cy, 7, 0, 7); x.fill(); x.fillStyle = ['#c84a3a', '#3a6ac8', '#e8a030', '#4a9a5a'][(seed + i) % 4]; x.fillRect(cx - 8, cy + 7, 16, 22); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t }); }
/** sekelompok bingkai foto (atau bekasnya: kotak pudar + paku) */
function wallPhotos(scar: boolean): THREE.Group { if (scar === null as any) return new THREE.Group(); const g = new THREE.Group(); const L: [number, number, number, number][] = [[-.5, .12, .26, .32], [-.14, .2, .22, .28], [.2, .1, .3, .24], [.56, .2, .2, .26], [-.32, -.24, .24, .2], [.06, -.22, .2, .26], [.4, -.2, .26, .22]];
  L.forEach(([x, y, w, h], i) => { if (scar) { const pale = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#fbf6ea', roughness: 1, transparent: true, opacity: .75 })); pale.position.set(x, y, .002); g.add(pale);
      const nail = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .03, 6), M('#5a5a5a', .4)); nail.rotation.x = Math.PI / 2; nail.position.set(x, y + h / 2 - .03, .015); g.add(nail);
      const dust = new THREE.Mesh(new THREE.PlaneGeometry(w + .02, .012), new THREE.MeshBasicMaterial({ color: '#b8ad98', transparent: true, opacity: .6 })); dust.position.set(x, y + h / 2 + .004, .003); g.add(dust); }
    else { const fr = new THREE.Mesh(new THREE.BoxGeometry(w, h, .02), M(i % 3 ? '#6a4428' : '#2a2a2e', .5)); fr.position.set(x, y, .01); g.add(fr); const ph = new THREE.Mesh(new THREE.PlaneGeometry(w * .8, h * .8), photoMat(i)); ph.position.set(x, y, .022); g.add(ph); } });
  return g; }

// ------------------------------------------------------------------ penata dunia
type Ref = { b: string; room: string } | 'out' | null;
const placeOf = (W: World, r: Ref) => { if (!r || r === 'out') return null; const lot = W.lots.find(l => l.type === r.b && l.interior) ?? W.lots.find(l => l.type === r.b); return lot ? lot.rooms.find(x => x.endsWith('/' + r.room)) ?? lot.rooms[0] : null; };
export function dressStory(W: World, texts: string[], places: Ref[], times: [number, number][] = []) {
  const move = isMoveStory(texts); const done = new Set<string>(); let last: string | null = null;
  texts.forEach((tx, i) => { const t = low(tx); const pid = placeOf(W, places[i]) ?? last; if (!pid) return; last = pid; const P = W.places[pid]; if (!P || P.kind !== 'in') return;
    // kamar kosong: perabot disingkirkan (jendela, tirai, lampu tetap)
    if (EMPTY_RE.test(t) && !done.has('empty' + pid)) { done.add('empty' + pid);
      const gone = W.items.filter(it => it.place === pid && !/window|curtain|door|lamp|ceiling|pendant|rug|blinds/.test(it.name));
      for (const it of gone) { const bb = new THREE.Box3().setFromObject(it.o); it.o.removeFromParent(); W.obst = W.obst.filter(o => !bb.containsBox(o) && !(o.intersectsBox(bb) && o.min.y >= bb.min.y - .05 && o.max.y <= bb.max.y + .1)); }
      W.items = W.items.filter(it => !gone.includes(it));
      for (const [k, q] of Object.entries(P.spots)) if (!q.npc && (q.seat || q.act !== 'stand' && q.act !== 'look' && q.act !== 'wait')) delete P.spots[k]; } // titik duduk/kerja perabot yang dibuang
    // dinding berfoto / bekas paku
    if (WALL_RE.test(t) && !done.has('wall' + pid)) { done.add('wall' + pid); const scar = SCAR_RE.test(t); const g = new THREE.Group(); const sc = wallPhotos(true); g.add(sc);
      // "Dulu … penuh foto, namun kini … bekas": foto tampil dulu lalu memudar menjadi bekasnya saat kata peralihan diucapkan
      const ws = t.trim().split(/\s+/); const turn = ws.findIndex(w => /^(namun|tapi|tetapi|kini|sekarang|sayangnya)$/.test(w)); const tm = times[i];
      if (scar && /\b(dulu|dahulu|pernah|dulunya)\b/.test(t) && turn > 0 && tm) { const ph = wallPhotos(false); ph.position.z = .006; g.add(ph); const at = tm[0] + (tm[1] - tm[0]) * turn / ws.length; g.userData.fade = { ph, sc, at, from: tm[0] }; }
      else if (!scar) { sc.visible = false; g.add(wallPhotos(false)); }
      const sideX = P.max.x + .1; const zc = (P.min.z + P.max.z) / 2;
      // dinding samping (jarang tertutup lemari): bingkai menghadap ke dalam ruangan
      g.position.set(sideX, 1.12, zc); g.rotation.y = -Math.PI / 2; W.scene.add(g); W.items.push({ name: 'wall-photos', o: g, place: pid }); }
    // cerita pindahan: tumpukan kardus di ruangan rumah yang dipakai
    if (move && !done.has('box' + pid)) { done.add('box' + pid); const spots: [number, number, number][] = [[P.min.x + .3, P.min.z + .32, 2], [P.max.x - .32, P.min.z + .3, 1], [P.min.x + .3, P.max.z - .55, 1]];
      spots.forEach(([x, z, n], k) => { for (let j = 0; j < n; j++) { const bx = boxClosed(.44 - j * .05, .32, .34); bx.position.set(x + (j ? .02 : 0), j * .32, z); bx.rotation.y = (k + j) * .35 - .3; W.scene.add(bx); addObst(W, bx); } }); }
  });
}

/** foto memudar menjadi bekasnya (dipanggil tiap bingkai) */
export function animateStory(W: World, t: number) { for (const it of W.items) { const f = it.o.userData.fade as { ph: THREE.Group; sc: THREE.Group; at: number; from: number } | undefined; if (!f) continue;
  // sebelum kilas balik: bekas; "Dulu…": foto muncul; kata peralihan: memudar kembali jadi bekas
  const k = t < f.from ? 1 : t < f.at ? 1 - Math.min(1, (t - f.from) / .5) : Math.min(1, (t - f.at) / 1.1); f.ph.visible = k < 1; f.ph.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) { m.transparent = true; m.opacity = 1 - k; } });
  f.sc.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) { m.transparent = true; m.opacity = (m.userData.o0 ??= m.opacity) * k; } }); } }
