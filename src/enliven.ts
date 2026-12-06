/**
 * Penata adegan otomatis: membuat hasil tiap video lebih hidup & bervariasi (acak),
 * tanpa mengubah isi cerita dari Gemini.
 *  - kamera bervariasi (zoom, geser, mengelilingi, zoom cepat, naik)
 *  - benda masuk/keluar frame dengan cara berbeda-beda
 *  - tokoh lebih banyak bergerak (duduk, mengetik, melompat, joget, tepuk tangan, ...)
 *  - latar luas: 2–3 adegan berturut-turut di satu latar bersambung, tokoh berjalan antar ruang
 *  - kata penekanan, set interaktif (rumah berpintu, toko, bahtera, gua)
 *  - whiteboard: efek hapus / garis pindah, zoom-out akhir acak
 */
import type { Plan, Scene, Actor, CameraMove, PropAnim, ExitName, WideSet, StageSpec } from './motionlib';
import type { BgName } from './backgrounds';
import type { PoseName } from './character';
import { matchProp } from './props';

type R = () => number;
const pickOf = <T,>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];

const BIG = new Set(['house', 'car', 'tree', 'big-tree', 'ship', 'sail-ship', 'mountain', 'volcano', 'castle', 'candi-stupa', 'candi-prambanan', 'great-wall', 'pyramid', 'sphinx', 'monas', 'stonehenge', 'colosseum', 'pagoda', 'moai', 'gapura-bali', 'taj-mahal', 'eiffel', 'motor', 'gerobak', 'mammoth', 'dino', 'statue', 'plane', 'dragon', 'thought', 'speech']);

/** latar luas: ruang-ruang yang bersambung */
const SETS: { rooms: BgName[]; outdoor: boolean; styles?: string[] }[] = [
  { rooms: ['livingroom', 'kitchen', 'bedroom'], outdoor: false },
  { rooms: ['office', 'bank'], outdoor: false },
  { rooms: ['sekolah', 'classroom'], outdoor: false },
  { rooms: ['kos', 'gang', 'warung'], outdoor: true },
  { rooms: ['city-day', 'gang', 'warung', 'pangkalan-ojek'], outdoor: true },
  { rooms: ['city-night', 'gang-night'], outdoor: true },
  { rooms: ['village', 'sawah', 'masjid'], outdoor: true },
  { rooms: ['forest', 'river', 'mountain'], outdoor: true },
  { rooms: ['cave', 'prehistoric', 'forest', 'river'], outdoor: true },
  { rooms: ['graveyard', 'haunted-house', 'forest-night'], outdoor: true },
  { rooms: ['palace', 'temple', 'village'], outdoor: true },
  { rooms: ['beach', 'village'], outdoor: true },
  { rooms: ['hospital', 'livingroom'], outdoor: false },
];

const POSE_WORDS: [RegExp, PoseName][] = [
  [/\b(laptop|komputer|ketik|mengetik|email|online|internet|kuliah|tugas|aplikasi|website|coding|freelance)/i, 'type'],
  [/\b(duduk|santai|istirahat|menunggu|nonton|rebahan|bersantai|ngopi)/i, 'sit'],
  [/\b(senang|berhasil|menang|hore|lulus|gajian|untung|bahagia|sukses|cuan)/i, 'jump'],
  [/\b(pesta|joget|musik|rayakan|merayakan|menari|lagu)/i, 'dance'],
  [/\b(selamat|hebat|keren|tepuk|bangga|apresiasi)/i, 'clap'],
  [/\b(cari|mencari|jauh|melihat|menatap|tujuan|masa depan|impian|cakrawala)/i, 'lookfar'],
  [/\b(pintu|ketuk|bertamu|tamu)/i, 'knock'],
  [/\b(bingung|kenapa|mengapa|pikir|berpikir|apakah|ragu|bagaimana)/i, 'think'],
  [/\b(kaget|ternyata|tiba-tiba|terkejut|bahaya|awas)/i, 'shock'],
  [/\b(sedih|rugi|bangkrut|gagal|kehilangan|menyesal)/i, 'sad'],
  [/\b(telepon|chat|whatsapp|hp|ponsel|pesan)/i, 'phone'],
  [/\b(berdoa|doa|ibadah|syukur)/i, 'pray'],
];
const FILLER: PoseName[] = ['point', 'present', 'count', 'think', 'wave', 'shrug', 'lookfar'];
const FILLER_NEG: PoseName[] = ['shock', 'facepalm', 'scared', 'think', 'shrug', 'sad'];

const STORES: [RegExp, Partial<StageSpec>][] = [
  [/indomaret/i, { text: 'INDOMARET', colors: ['#FFD23F', '#D62828'], ink: '#1E4FA3' }],
  [/alfamart/i, { text: 'ALFAMART', colors: ['#FFFFFF', '#E3262F'], ink: '#E3262F' }],
  [/alfamidi/i, { text: 'ALFAMIDI', colors: ['#FFFFFF', '#E3262F'], ink: '#1E4FA3' }],
  [/(mini ?market|swalayan|supermarket)/i, { text: 'MINIMARKET', colors: ['#4FB06D', '#FFD23F'], ink: '#FFFFFF' }],
  [/apotek/i, { text: 'APOTEK', colors: ['#2E9E5B', '#FFFFFF'], ink: '#FFFFFF' }],
  [/\bbank\b/i, { text: 'BANK', colors: ['#1E4FA3', '#FFD23F'], ink: '#FFFFFF' }],
  [/(kafe|cafe|coffee shop|kedai kopi)/i, { text: 'KOPI', colors: ['#6B4226', '#F2D7A6'], ink: '#FFFFFF' }],
  [/(toko|warung|kios)\s+(?!sebelah|lain|itu|ini|yang|kecil|besar|baru|tersebut)([A-Za-z]+)/i, {}],
];

const CROWD_RE = /(berbondong|ramai-ramai|beramai|orang-orang|banyak orang|warga|kerumunan|\bantre|\bantri|penonton|pembeli|pelanggan|rombongan|masyarakat|semua orang|\bpara\b|orang ramai|pengunjung|massa\b|jutaan orang|ribuan orang|ratusan orang)/i;
const MOVE_RE = /(berbondong|pindah|beralih|menuju|datang|berjalan|ke toko|ke warung|ke pasar|berduyun|berangkat|pergi|lari|berlari|meninggalkan|ke sebelah)/i;
const PUBLIC_BG = new Set(['market', 'warung', 'city-day', 'city-night', 'gang', 'sekolah', 'classroom', 'office', 'bank', 'hospital', 'masjid', 'village', 'sawah', 'pangkalan-ojek', 'palace', 'battlefield', 'prehistoric', 'cave', 'street', 'park']);
function textOf(plan: Plan, sc: Scene) { return sc.text || (plan.subtitles ?? []).filter(c => c.end > sc.start + .1 && c.start < sc.end - .1).map(c => c.text).join(' '); }
const firstPerson = (sc: Scene) => sc.actors.find(a => a.kind === 'person');

export function enliven(plan: Plan, r: R = Math.random): Plan {
  const style = plan.style ?? 'flat';
  if (style === 'map') return enlivenMap(plan);
  if (style === 'kinetic') return enlivenKinetic(plan, r);
  if (style === 'editorial') return enlivenEditorial(plan, r);
  if (style === 'pixel-rpg') return enlivenPixel(plan, r);
  if (style === 'watercolor') return enlivenWatercolor(plan, r);
  if (style === 'dataviz') return enlivenDataviz(plan);
  if (style === 'silent-film') return enlivenSilent(plan, r);
  if (LEMO_RULES[style]) return enlivenLemo(plan, r, style);
  if (style === 'whiteboard') enlivenWhiteboard(plan, r);
  const S = plan.scenes;

  // ---------- 1. set interaktif (rumah, toko, bahtera, gua) ----------
  if (style === 'stickman' || style === 'caveman' || style === 'flat') {
    let stages = 0;
    S.forEach(sc => {
      if (sc.stage || stages >= Math.max(1, Math.ceil(S.length / 2))) return; const tx = textOf(plan, sc); let st: StageSpec | undefined;
      if (style === 'caveman') {
        if (/(bahtera|kapal|perahu)/i.test(tx)) st = { kind: 'ark' }; else if (/\bgua\b|\bgoa\b/i.test(tx)) st = { kind: 'cave' }; else if (/(gubuk|pondok|tempat tinggal|rumah)/i.test(tx)) st = { kind: 'hut' };
      } else {
        for (const [re, v] of STORES) { const m = tx.match(re); if (m) { st = { kind: 'store', ...v }; if (!v.text) st.text = m[2].toUpperCase(); break; } }
        if (!st && /(pulang|masuk rumah|ke rumah|rumahnya|di rumah|rumah)/i.test(tx) && style === 'stickman') st = { kind: 'house' };
      }
      if (!st) return;
      stages++; st.side = r() < .5 ? 'left' : 'right';
      const p = firstPerson(sc);
      // benda besar lain disingkirkan agar set terlihat
      sc.actors = sc.actors.filter(a => a.kind === 'person' || !BIG.has(a.name ?? '')).map(a => a.kind === 'prop' && a.slot.startsWith('ground') ? { ...a, slot: st!.side === 'left' ? 'top-right' : 'top-left', size: Math.min(a.size ?? 1, .7) } : a);
      if (p) { p.slot = st.side === 'left' ? 'right' : 'left'; p.shot = 'full'; p.size = Math.min(p.size ?? 1, .9); if (/(masuk|naik|menaiki|pulang|belanja|ke dalam|memasuki|berlindung)/i.test(tx) && sc.end - sc.start > 2.6) st.enterAt = Math.max(sc.start + 1, sc.end - 1.9); }
      sc.stage = st; if (sc.camera === 'push' || sc.camera === 'orbit') sc.camera = 'static';
    });
  }

  // ---------- 1b. tokoh pendukung (orang-orang beriringan / ramai di latar) ----------
  if (style !== 'whiteboard' || r() < .7) {
    let extras = 0; const maxExtra = Math.max(1, Math.ceil(S.length / 4));
    S.forEach(sc => {
      if (sc.crowd) return; const tx = textOf(plan, sc); const len = sc.end - sc.start;
      const many = CROWD_RE.test(tx); const pub = PUBLIC_BG.has(sc.bg) && !sc.actors.some(a => a.kind === 'person' && a.shot === 'close');
      if (!many && !(pub && extras < maxExtra && r() < .25 && !sc.stage)) return;
      if (!many) extras++;
      const walk = many && (MOVE_RE.test(tx) || r() < .4) && len > 2.4;
      const shop = /(ke|menuju|beralih ke|pindah ke)\s+(toko|warung|kios|pasar|minimarket|indomaret|alfamart|swalayan|supermarket|apotek|kafe|bank)|toko sebelah|warung sebelah/i.test(tx);
      sc.crowd = { mode: walk ? 'walk' : 'stand', n: many ? 4 + Math.floor(r() * 3) : 2 + Math.floor(r() * 2), from: r() < .5 ? 'left' : 'right', at: sc.start + .5 };
      // pindah dari toko A ke toko B: dua toko berhadapan, orang berjalan dari pintu A ke pintu B
      if (walk && shop && style !== 'papercut' && style !== 'caveman') {
        const sideB: 'left' | 'right' = sc.stage?.side ?? (r() < .5 ? 'left' : 'right'); const sideA = sideB === 'left' ? 'right' : 'left';
        const label = /warung/i.test(tx) ? 'WARUNG' : /pasar/i.test(tx) ? 'PASAR' : 'TOKO';
        sc.stage = { ...(sc.stage ?? { kind: 'store', text: /sebelah/i.test(tx) ? label + ' B' : label, colors: ['#4FB06D', '#FFD23F'], ink: '#FFFFFF' }), side: sideB, small: true, enterAt: undefined };
        sc.stage2 = { kind: 'store', text: /sebelah/i.test(tx) ? label + ' A' : label + ' LAMA', colors: ['#8C9BB0', '#E9EDF2'], ink: '#FFFFFF', side: sideA, small: true };
        sc.actors = sc.actors.filter(a => a.kind === 'person' || a.slot.startsWith('top')).map(a => a.kind === 'prop' ? { ...a, slot: 'top-center' as any, size: Math.min(a.size ?? 1, .6) } : a);
        const ps = sc.actors.filter(a => a.kind === 'person'); ps.slice(1).forEach(a => sc.actors.splice(sc.actors.indexOf(a), 1));
        if (ps[0]) { ps[0].slot = 'center'; ps[0].shot = 'full'; ps[0].size = Math.min(ps[0].size ?? 1, .8); ps[0].anim = 'none'; }
        sc.crowd.at = sc.start + .3; if (sc.camera !== 'static' && sc.camera !== 'dolly-in') sc.camera = 'static';
      } else if (walk && sc.camera && ['push', 'orbit', 'zoom-fast'].includes(sc.camera)) sc.camera = 'static';
    });
  }

  // ---------- 2. latar luas berjalan antar ruang ----------
  if (style !== 'whiteboard') {
    for (let i = 0; i < S.length - 1; i++) {
      const sc = S[i]; const lead = firstPerson(sc);
      if (sc.set || sc.stage || sc.crowd || !lead || lead.shot === 'close' || r() > .5) continue;
      const set = SETS.find(x => x.rooms.includes(sc.bg)); if (!set || set.rooms.length < 2) continue;
      if (style === 'caveman' && !set.rooms.includes('cave') && !set.rooms.includes('forest')) continue;
      let room = set.rooms.indexOf(sc.bg); const n = r() < .55 ? 2 : 3;
      sc.set = { rooms: set.rooms, from: room, to: room, outdoor: set.outdoor };
      if (!sc.camera || sc.camera === 'static') { sc.camera = 'dolly-in'; sc.focus = lead.slot; } // kamera mendekat dulu ke tokoh
      let prev = sc, prevLead = lead; let used = 1;
      for (let j = 1; j < n && i + j < S.length; j++) {
        const nx = S[i + j]; if (nx.set || nx.stage || nx.crowd || nx.actors.some(a => a.kind === 'person' && a.shot === 'close')) break;
        let to = set.rooms.indexOf(nx.bg);
        if (to < 0) { if (nx.bg !== 'plain') break; to = room + 1 < set.rooms.length ? room + 1 : room - 1; } // latar lain → set selesai
        nx.set = { rooms: set.rooms, from: room, to, outdoor: set.outdoor }; nx.bg = set.rooms[to];
        prev.transitionOut = 'cut';
        let p = firstPerson(nx); if (p && p.character !== prevLead.character) break; // tokoh lain → bukan kelanjutan
        if (!p) { p = { ...prevLead, events: [], holds: undefined, anim: 'none', enterAt: undefined, exitAt: undefined, pose: 'idle' }; nx.actors.unshift(p); }
        else { nx.actors = [p, ...nx.actors.filter(a => a !== p)]; p.character = prevLead.character; p.look = prevLead.look; p.anim = 'none'; p.enterAt = undefined; }
        p.slot = prevLead.slot === 'center' ? (r() < .5 ? 'left' : 'right') : prevLead.slot; p.shot = 'full';
        p.events = (p.events ?? []).filter(e => e.t > nx.start + 1.7);
        for (const a of nx.actors) if (a !== p) a.enterAt = Math.max(a.enterAt ?? nx.start, nx.start + 1.6);
        // benda tidak menumpuk di sisi tokoh
        for (const a of nx.actors) if (a.kind === 'prop' && side(a.slot) === side(p.slot) && !a.slot.startsWith('top')) a.slot = (side(p.slot) === 'L' ? 'mid-right' : 'mid-left') as any;
        if (nx.camera === 'push' || nx.camera === 'orbit' || nx.camera === 'zoom-fast') nx.camera = 'static';
        nx.cameraAt = nx.start + 1.6;
        room = to; prev = nx; prevLead = p; used++;
      }
      if (used === 1) { delete sc.set; } i += used - 1;
    }
  }

  // ---------- 3. tokoh lebih banyak bergerak ----------
  S.forEach(sc => {
    const tx = textOf(plan, sc); const len = sc.end - sc.start;
    for (const p of sc.actors.filter(a => a.kind === 'person')) {
      const full = (p.shot ?? 'full') === 'full';
      const t0 = Math.max(p.enterAt ?? sc.start, sc.set && sc.set.from !== sc.set.to ? sc.start + 1.7 : sc.start);
      const want = POSE_WORDS.filter(([re, pz]) => re.test(tx) && (full || (pz !== 'sit' && pz !== 'type')) && !(style === 'caveman' && pz === 'type')).map(([, pz]) => pz);
      if (want.length && (p.pose ?? 'idle') === 'idle' && !(p.events ?? []).length) { p.events = [{ t: +(t0 + .3).toFixed(2), pose: want[0] }]; continue; }
      if ((p.events ?? []).length >= 2 || len < 2.6) continue;
      const cur = (p.events ?? []).slice(-1)[0]?.pose ?? p.pose ?? 'idle';
      const neg = /^(sad|shock|scared|worry|angry)$/.test(p.expr ?? '');
      const opts = [...want, ...(neg ? FILLER_NEG : FILLER)].filter(x => x !== cur && (full || (x !== 'sit' && x !== 'type')));
      const k = style === 'papercut' ? 2 : 1; p.events = p.events ?? [];
      for (let q = 0; q < k; q++) { const tt = t0 + (len - (t0 - sc.start)) * (q + 1) / (k + 1.2); if (tt > sc.end - .6) break; p.events.push({ t: +tt.toFixed(2), pose: pickOf(r, opts) }); }
      if (!p.anim || p.anim === 'none') if (!sc.set && !sc.stage && full && p.slot !== 'center' && r() < .3) p.anim = p.slot.includes('left') ? 'walk-in-left' : 'walk-in-right';
    }
  });

  // ---------- 4. benda masuk & keluar bervariasi ----------
  const IN_SMALL: PropAnim[] = ['pop', 'drop', 'fly-in-left', 'fly-in-right', 'spin-in', 'swing-in', 'rise', 'grow'];
  const IN_BIG: PropAnim[] = ['rise', 'grow', 'pop'];
  const OUTS: ExitName[] = ['shrink', 'slide-left', 'slide-right', 'fly-up', 'drop-down', 'spin-out'];
  if (style !== 'whiteboard') S.forEach((sc, i) => {
    const props = sc.actors.filter(a => a.kind === 'prop');
    let tNext = sc.start + .45;
    for (const a of props) {
      if (!a.anim || a.anim === 'none' || a.anim === 'pop') a.anim = BIG.has(a.name ?? '') || a.slot.startsWith('ground') ? pickOf(r, IN_BIG) : pickOf(r, IN_SMALL);
      if (a.enterAt == null) { a.enterAt = Math.min(+tNext.toFixed(2), sc.end - .8); tNext += 1.1; }
      const keep = S[i + 1]?.set && S[i + 1].set!.from !== S[i + 1].set!.to; // jangan ganggu peralihan ruang
      if (!a.exit && !keep && (style === 'papercut' ? true : r() < .35) && sc.end - (a.enterAt ?? sc.start) > 1.6) a.exit = BIG.has(a.name ?? '') ? pickOf(r, ['shrink', 'slide-left', 'slide-right'] as ExitName[]) : pickOf(r, OUTS);
    }
  });

  // ---------- 5. kamera bervariasi ----------
  const CAMS: [CameraMove, number][] = style === 'flat' || style === 'papercut'
    ? [['static', .2], ['dolly-in', .14], ['pan-left', .13], ['pan-right', .13], ['orbit', .14], ['zoom-fast', .08], ['tilt-up', .08], ['push', .1]]
    : [['static', .34], ['dolly-in', .16], ['pan-left', .14], ['pan-right', .14], ['zoom-fast', .08], ['tilt-up', .14]];
  let last: CameraMove | undefined;
  if (style !== 'whiteboard') S.forEach(sc => {
    if (sc.set && sc.set.from !== sc.set.to) { last = sc.camera; return; }
    if (sc.camera && sc.camera !== 'static') { last = sc.camera; return; }
    let pick: CameraMove = 'static'; for (let g = 0; g < 4; g++) { let x = r(); for (const [c, w] of CAMS) { x -= w; if (x <= 0) { pick = c; break; } } if (pick !== last) break; }
    const focusA = sc.actors.find(a => a.kind === 'prop' && !BIG.has(a.name ?? '') && /^(center|mid)$/.test(a.slot)) ?? sc.actors.find(a => a.kind === 'person' && a.slot === 'center');
    if (sc.set && (pick === 'orbit' || pick === 'push' || pick === 'zoom-fast')) pick = r() < .5 ? 'pan-left' : 'tilt-up';
    if ((pick === 'orbit' || pick === 'push' || pick === 'zoom-fast') && !focusA) pick = 'pan-left';
    if (pick === 'orbit' || pick === 'push' || pick === 'zoom-fast') { sc.focus = focusA!.slot; sc.cameraAt = Math.min(sc.end - 1, (focusA!.enterAt ?? sc.start) + .2); }
    if (sc.actors.some(a => a.kind === 'person' && a.shot === 'close') && pick !== 'static') pick = 'dolly-in';
    sc.camera = pick; last = pick;
  });

  // ---------- 6. kata penekanan (angka, uang, persen) bila Gemini tidak mengisi ----------
  S.forEach(sc => {
    if (sc.keyword) return; const m = textOf(plan, sc).match(/(Rp\s?[\d.,]+\s?(ribu|juta|miliar|triliun)?|\d+[.,]?\d*\s?(%|persen|juta|ribu|miliar|triliun|tahun|kali|hari|jam|menit|kg|km)|tahun\s\d{3,4})/i);
    if (m) sc.keyword = m[0].trim().slice(0, 24);
  });
  return plan;
}
const side = (x: string) => x.includes('left') ? 'L' : x.includes('right') ? 'R' : 'C';

// ---------- whiteboard: efek hapus & garis pindah di sebagian adegan, zoom-out akhir acak ----------
function enlivenWhiteboard(plan: Plan, r: R) {
  const S = plan.scenes; let fx = 0;
  S.forEach((sc, i) => {
    if (i === 0) return;
    if (r() < .28 && fx < Math.ceil(S.length / 3)) { sc.wbFx = r() < .5 ? 'erase' : 'line'; fx++; }
  });
  plan.wbZoomOut = r() < .5;
}

// ---------- peta: label nama pada benda; medali tokoh tidak di bawah (tertutup subtitle) ----------
function enlivenMap(plan: Plan) {
  plan.scenes.forEach((sc, i) => {
    const tx = textOf(plan, sc);
    // nama diri di kalimat (huruf besar, bukan kata pertama) → label benda
    const names = (tx.match(/(?<=\s)[A-Z][a-zA-Z'-]{3,}(?:\s[A-Z][a-zA-Z'-]{2,})?/g) ?? []).filter(w => !/^(Pada|Namun|Lalu|Kemudian|Akhirnya|Mereka|Sejak|Saat|Ketika|Ini|Itu|Tahun)$/.test(w));
    let ni = 0; let side = i % 2;
    for (const a of sc.actors) {
      // medali tokoh & benda layar tidak di bawah (tertutup subtitle) dan tidak menabrak kompas
      if (!/^mid-(left|right)$/.test(a.slot)) { a.slot = (side ? 'mid-left' : 'mid-right') as any; side ^= 1; }
      if (a.kind === 'person' && !a.label && names[ni] && !/^(Majapahit|Sriwijaya|Nusantara|Indonesia)$/.test(names[ni])) { a.label = names[ni++].slice(0, 20); continue; }
      if (a.kind === 'prop' && !a.label) { const nm = sc.keyword && !/\d/.test(sc.keyword) ? sc.keyword.split('|').pop()! : names[ni++]; if (nm) a.label = nm.slice(0, 20); }
    }
  });
  return plan;
}

// ---------- kinetic: ikon di setiap adegan & arsiran pada sebagian kata ----------
function enlivenKinetic(plan: Plan, r: R) {
  plan.scenes.forEach(sc => {
    const k = sc.kinetic ?? (sc.kinetic = {});
    if (!k.hatch && r() < .45) k.hatch = true;
    // ikon di setiap adegan: dari kata-kata kalimat, lalu ikon umum
    const icons = [...(k.icons ?? [])];
    for (const w of textOf(plan, sc).toLowerCase().split(/[^a-z0-9-]+/)) { if (w.length < 3) continue; const m = matchProp(w); if (m && m !== 'question' && !icons.includes(m)) icons.push(m); if (icons.length >= 6) break; }
    const GEN = ['sparkle', 'bulb', 'check', 'arrow-up', 'heart', 'clock', 'chart-up', 'gift', 'rocket', 'coin'];
    while (icons.length < 6) { const g = pickOf(r, GEN); if (!icons.includes(g)) icons.push(g); }
    k.icons = icons;
  });
  return plan;
}

// ---------- editorial: lengkapi tata letak, ikon, variasi warna & transisi ----------
const ED_LAYOUTS = ['headline', 'number', 'split', 'list', 'quote', 'compare'] as const;
const ED_TRANS = ['wipe', 'circle', 'whip', 'scale', 'bars'] as const;
const STOP = new Set(['yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'untuk', 'dengan', 'akan', 'juga', 'ada', 'tidak', 'bisa', 'kita', 'kamu', 'anda', 'saya', 'karena', 'jadi', 'atau', 'pada', 'dalam', 'lebih', 'sudah', 'masih', 'agar', 'supaya', 'kalau', 'jika', 'bahwa', 'adalah', 'para', 'saat', 'tapi', 'namun', 'sangat', 'banyak', 'hanya', 'begitu', 'semua', 'mereka', 'kami', 'dia', 'ia', 'lagi', 'pun', 'nya']);
function enlivenEditorial(plan: Plan, r: R) {
  const S = plan.scenes; let prevLay = '', prevBg = '';
  S.forEach((sc, i) => {
    const e = sc.editorial ?? (sc.editorial = {}); const tx = textOf(plan, sc); const words = tx.split(/\s+/).filter(Boolean);
    const num = tx.match(/(Rp\s?)?\d+(?:[.,]\d+)*\s?(%|persen|x|kali|juta|ribu|miliar|triliun|tahun|jam|menit|detik|hari|kg|km)?/i);
    if (!e.head) { const key = words.filter(w => !STOP.has(w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))); e.head = (key.length >= 2 ? key : words).slice(0, words.length <= 6 ? 6 : 5).join(' ').replace(/[.,!?;:]+$/, ''); }
    if (!e.layout || e.layout === prevLay) {
      const want = num && !e.number ? 'number' : /\b(vs|versus|dibanding|daripada|dulu|sekarang|bukan)\b/i.test(tx) ? 'compare' : /\b(pertama|kedua|ketiga|langkah|cara|tips|yaitu)\b/i.test(tx) ? 'list' : i === S.length - 1 ? 'quote' : i % 2 ? 'split' : 'headline';
      e.layout = want !== prevLay ? want : (ED_LAYOUTS.filter(l => l !== prevLay && l !== 'list' && l !== 'compare')[Math.floor(r() * 3)]);
    }
    if (e.layout === 'number' && !e.number) { if (num) e.number = num[0].replace(/\s?persen/i, '%').trim(); else e.layout = 'headline'; }
    if (e.layout === 'list' && !(e.items?.length)) { const parts = tx.split(/,|\bdan\b|;/).map(x => x.trim()).filter(x => x.split(/\s+/).length <= 7 && x.length > 2); if (parts.length >= 2) e.items = parts.slice(0, 3); else e.layout = 'headline'; }
    if (e.layout === 'compare' && (e.items?.length ?? 0) < 2) { const parts = tx.split(/\b(?:vs|versus|dibanding|daripada|bukan)\b|,/i).map(x => x.trim()).filter(Boolean); if (parts.length >= 2) e.items = parts.slice(0, 2).map(x => x.split(/\s+/).slice(0, 6).join(' ')); else e.layout = 'split'; }
    if (!e.icon) { for (const w of tx.toLowerCase().split(/[^a-z0-9-]+/)) { if (w.length < 3) continue; const m = matchProp(w); if (m && m !== 'question') { e.icon = m; break; } } }
    if (!e.icon && (e.layout === 'split' || e.layout === 'headline')) e.icon = pickOf(r, ['bulb', 'chart-up', 'check', 'rocket', 'target', 'clock', 'sparkle'].filter(x => matchProp(x)));
    if (!e.accent) e.accent = (['yellow', 'yellow', 'orange', 'lime', 'cyan', 'pink'] as const)[Math.floor(i / 3 + (r() < .3 ? 1 : 0)) % 6];
    if (!e.bg || e.bg === prevBg && e.bg !== 'white') e.bg = i === 0 ? (r() < .5 ? 'black' : 'accent') : r() < .15 ? 'black' : r() < .12 ? 'accent' : r() < .5 ? 'white' : 'gray';
    if (!e.transition) e.transition = ED_TRANS[(i + Math.floor(r() * 2)) % ED_TRANS.length];
    prevLay = e.layout!; prevBg = e.bg!;
  });
  if (!plan.title && S[0]) plan.title = (S[0].editorial?.head ?? '').split(/\s+/).slice(0, 4).join(' ');
  if (!plan.outro && S.length) plan.outro = (S[S.length - 1].editorial?.head ?? '').split(/\s+/).slice(0, 5).join(' ');
  return plan;
}

// ---------- pixel-rpg: pilih shot dari isi kalimat bila Gemini tidak mengisi, cegah shot kembar beruntun ----------
const PX_RULES: [RegExp, string][] = [
  [/\b(masalah|musuh|lawan|serang|hutang|utang|gagal|bahaya|ancam|krisis|inflasi|sakit|takut|melawan|perang|tantangan|rintangan|godaan)/i, 'battle'],
  [/\b(pilih|pilihan|langkah|cara|tips|pertama|kedua|ketiga|opsi|atau)\b/i, 'menu'],
  [/\b(naik|berhasil|sukses|hasil|tumbuh|meningkat|level|menang|kaya|untung|bisa)\b/i, 'levelup'],
  [/\b(dulu|kecil|kenangan|masa lalu|kampung|desa|ingat|waktu itu)\b/i, 'village'],
  [/\b(malam|istirahat|teman|sahabat|keluarga|bersama|cerita|nasihat|renung)/i, 'campfire'],
  [/\b(akhirnya|keputusan|pintu|gerbang|babak|mulai hari ini|siap|berani)/i, 'gate'],
  [/\b(temukan|menemukan|rahasia|kunci|inti|penting|tujuan|impian|mimpi)/i, 'shrine'],
];
const PX_ORDER = ['corridor', 'battle', 'menu', 'campfire', 'levelup', 'village', 'shrine', 'gate'];
function enlivenPixel(plan: Plan, r: R) {
  const S = plan.scenes; let prev = '', prev2 = '';
  S.forEach((sc, i) => {
    const tx = textOf(plan, sc); const p: any = sc.pixel ?? (sc.pixel = { shot: '' as any });
    if (!p.shot || (p.shot === prev && p.shot === prev2)) {
      let want = i === 0 ? 'corridor' : (PX_RULES.find(([re]) => re.test(tx))?.[1] ?? PX_ORDER[(i + Math.floor(r() * 3)) % PX_ORDER.length]);
      if (want === prev) want = PX_ORDER.filter(x => x !== prev)[Math.floor(r() * 7)];
      p.shot = want;
    }
    if (!p.who) p.who = p.shot === 'campfire' || r() < .25 ? 'wren' : 'arlo';
    if (!p.expr) p.expr = /\b(sedih|kehilangan|gagal|sepi|hampa|menyesal)/i.test(tx) ? 'sad' : /\b(senang|bahagia|berhasil|sukses)/i.test(tx) ? 'smile' : p.shot === 'battle' || p.shot === 'gate' ? 'determined' : p.shot === 'village' ? 'wistful' : 'neutral';
    if (p.shot === 'battle' && !p.msg) { const ws = tx.split(/\s+/), w = ws.find(x => PX_RULES[0][0].test(x) && !/^musuh|^lawan/i.test(x)) ?? ws.find(x => PX_RULES[0][0].test(x)); p.msg = ((w ?? 'MUSUH').replace(/[^\p{L}\p{N}]/gu, '') + ' MUNCUL!').toUpperCase(); }
    if (p.shot === 'menu' && !(p.items?.length)) { const parts = (tx.includes(':') ? tx.slice(tx.indexOf(':') + 1) : tx).split(/,|\batau\b|\bdan\b|;/).map(x => x.trim().split(/\s+/).slice(0, 3).join(' ')).filter(x => x.length > 1); p.items = (parts.length >= 2 ? parts : ['YA', 'TIDAK']).slice(0, 4).map(x => x.toUpperCase()); }
    if (p.shot === 'levelup' && !p.level) p.level = 2 + Math.floor(r() * 40);
    prev2 = prev; prev = p.shot;
  });
  if (!plan.title) plan.title = 'PETUALANGAN DIMULAI';
  if (!plan.outro) plan.outro = 'SAMPAI JUMPA';
  return plan;
}

// ---------- watercolor: pilih shot dari isi kalimat, urut dari kering ke hijau bila kosong ----------
const WC_RULES: [RegExp, string][] = [
  [/\b(api|terbakar|kebakaran|krisis|bencana|hancur|kehilangan|runtuh|bangkrut|gagal)/i, 'fire'],
  [/\b(bangkit|pulih|tumbuh lagi|tunas|harapan|lagi dari awal|mulai lagi|sembuh)/i, 'regrow'],
  [/\b(hujan|air|tetes|sedikit demi sedikit|pelan|sabar|bertahan|akar)/i, 'mulga'],
  [/\b(tinggi|puncak|besar|raksasa|mimpi|cita|ambisi|kagum)/i, 'tall'],
  [/\b(subur|lebat|melimpah|kaya|hijau|hasil|panen|bahagia)/i, 'rainforest'],
  [/\b(kering|sulit|miskin|gurun|panas|kosong|sendiri|sederhana)/i, 'desert'],
  [/\b(nyaman|tenang|stabil|rumah|keluarga|hutan)/i, 'woodland'],
];
const WC_ORDER = ['desert', 'mulga', 'woodland', 'tall', 'rainforest'];
function enlivenWatercolor(plan: Plan, r: R) {
  const S = plan.scenes; let prev = '';
  S.forEach((sc, i) => {
    const tx = textOf(plan, sc); const w: any = sc.watercolor ?? (sc.watercolor = { shot: '' });
    if (!w.shot || w.shot === prev || (w.shot === 'reveal' && i > 0)) {
      let want = i === 0 ? 'reveal' : (WC_RULES.find(([re]) => re.test(tx))?.[1] ?? WC_ORDER[Math.min(WC_ORDER.length - 1, Math.floor(i / Math.max(1, S.length - 1) * WC_ORDER.length))]);
      if (want === prev) want = WC_ORDER.filter(x => x !== prev)[Math.floor(r() * 4)];
      w.shot = want;
    }
    prev = w.shot;
  });
  if (!plan.title) plan.title = (textOf(plan, S[0] ?? ({} as any)) || 'Sebuah Perjalanan').split(/\s+/).slice(0, 4).join(' ').replace(/[.,!?;:]+$/, '');
  return plan;
}

// ---------- gaya Lemo lain: pilih shot dari kata kunci, urutan cadangan, tanpa shot kembar beruntun ----------
const LEMO_RULES: Record<string, { key: string; rules: [RegExp, string][]; order: string[]; first?: string; last?: string; title?: string }> = {
  'shadow-puppet': { key: 'shadow', first: 'house', last: 'heal', order: ['house', 'suns', 'burn', 'hero', 'aim', 'volley', 'spare', 'heal', 'backstage'], rules: [
    [/\b(terlalu banyak|berlebih|serakah|bertubi|sepuluh|banyak sekali)/i, 'suns'], [/\b(bencana|krisis|terbakar|panas|kering|rusak|hancur)/i, 'burn'],
    [/\b(pahlawan|datang|muncul|tekad|berani|gagah)/i, 'hero'], [/\b(fokus|bidik|sasaran|target|keputusan|memutuskan)/i, 'aim'],
    [/\b(satu per satu|cepat|beruntun|selesaikan|menyelesaikan|berhasil)/i, 'volley'], [/\b(cukup|secukupnya|menahan|bijak|sisakan|tidak semua)/i, 'spare'],
    [/\b(pulih|damai|harapan|tumbuh|kembali|sembuh)/i, 'heal'], [/\b(rahasia|di balik|pelajaran|renung|refleksi|ternyata)/i, 'backstage']] },
  'pictogram-motion': { key: 'pictogram', first: 'rain', last: 'morning', order: ['rain', 'bus', 'allday', 'clock', 'depot', 'lost', 'shelf', 'days', 'storm', 'split', 'shutter', 'bloom', 'route', 'morning'], rules: [
    [/\b(hujan|melindungi|perlindungan|siap)/i, 'rain'], [/\b(lupa|tertinggal|ketinggalan|naik bus)/i, 'bus'], [/\b(seharian|sepanjang hari|berlalu|perjalanan)/i, 'allday'],
    [/\b(jam|pagi|siang|sore|rutin)/i, 'clock'], [/\b(malam|terakhir|selesai|tutup)/i, 'depot'], [/\b(hilang|kehilangan|disimpan|dicatat)/i, 'lost'],
    [/\b(ratusan|ribuan|jumlah|menumpuk|angka)/i, 'shelf'], [/\b(menunggu|hari demi hari|tak pernah|sia-sia)/i, 'days'], [/\b(badai|krisis|masalah|tiba-tiba)/i, 'storm'],
    [/\b(sementara|di sisi lain|padahal|ironis)/i, 'split'], [/\b(gratis|berbagi|membuka|ambil)/i, 'shutter'], [/\b(bersama|serentak|gotong royong|bersatu)/i, 'bloom'],
    [/\b(menyebar|setiap|seluruh|semua tempat)/i, 'route'], [/\b(keesokan|besok|harapan|kembali)/i, 'morning']] },
  'silkscreen-poster': { key: 'silk', first: 'sun', last: 'night', order: ['sun', 'build', 'home', 'istanbul', 'paris', 'boca', 'far', 'sea', 'dusk', 'snap', 'night'], rules: [
    [/\b(fajar|pagi|awal|memulai)/i, 'sun'], [/\b(membangun|lapis|tahap|perlahan)/i, 'build'], [/\b(rumah|titik nol|asal|kampung)/i, 'home'],
    [/\b(berangkat|pergi|kota baru|menyeberang)/i, 'istanbul'], [/\b(naik|tinggi|ambisi|menara)/i, 'paris'], [/\b(warna|beragam|ramai|jauh sekali)/i, 'boca'],
    [/\b(terjauh|ujung|hening|renung)/i, 'far'], [/\b(pulang|malam|laut|kembali ke)/i, 'sea'], [/\b(senja|hampir|sampai)/i, 'dusk'],
    [/\b(pas|utuh|mengerti|akhirnya)/i, 'snap'], [/\b(damai|tenang|selesai|terang)/i, 'night']] },
  'scratch-film': { key: 'scratch', first: 'horizon', last: 'dawn', order: ['horizon', 'spark', 'climb', 'below', 'hunter', 'lights', 'bite', 'surface', 'school', 'dawn'], rules: [
    [/\b(malam|gelap|dalam|tenggelam)/i, 'horizon'], [/\b(lahir|muncul|kecil|ide|titik)/i, 'spark'], [/\b(naik|berenang|berjuang|perjalanan)/i, 'climb'],
    [/\b(sendiri|rapuh|terlihat)/i, 'below'], [/\b(pemangsa|bahaya|ancaman|mengintai)/i, 'hunter'], [/\b(cahaya|menyala|lampu|cerdik|strategi)/i, 'lights'],
    [/\b(lolos|selamat|nyaris|gagal menangkap)/i, 'bite'], [/\b(permukaan|bulan|sampai|berhasil)/i, 'surface'], [/\b(ribuan|jutaan|bersama|samudra|seluruh)/i, 'school'],
    [/\b(fajar|pagi|siklus|akhirnya)/i, 'dawn']] },
  'ascii-crt': { key: 'ascii', first: 'boot', last: 'smile', order: ['boot', 'wait', 'noise', 'message', 'search', 'reply', 'fall', 'earth', 'fractal', 'smile'], rules: [
    [/\b(menyala|sistem|tahun|catatan)/i, 'boot'], [/\b(menunggu|sunyi|sepi|tanpa sinyal)/i, 'wait'], [/\b(gangguan|tiba-tiba|kacau|sinyal masuk)/i, 'noise'],
    [/\b(pesan|bertanya|pertanyaan|memanggil)/i, 'message'], [/\b(gagal|tidak ditemukan|tak ada|kendala)/i, 'search'], [/\b(menjawab|jawaban|memutuskan|aku masih)/i, 'reply'],
    [/\b(berubah|menjadi|huruf|kata-kata)/i, 'fall'], [/\b(bumi|harapan|indah|terbit)/i, 'earth'], [/\b(setiap|detail|bertahun|sabar)/i, 'fractal'],
    [/\b(dibalas|terhubung|senyum|akhirnya)/i, 'smile']] },
  'stick-explainer': { key: 'stickx', first: 'hook', last: 'globe', order: ['hook', 'lift', 'chains', 'breaks', 'rings', 'grow', 'dive', 'bars', 'globe'], rules: [
    [/\b(berapa|antara|menghubungkan|langkah)/i, 'hook'], [/\b(terhubung|berhasil|bersama|mengangkat)/i, 'lift'], [/\b(jalur|estafet|mengirim|surat)/i, 'chains'],
    [/\b(putus|gagal|hilang|sebagian)/i, 'breaks'], [/\b(teman|lingkaran|kenal|jaringan)/i, 'rings'], [/\b(berlipat|jutaan|miliar|tumbuh|lebih banyak)/i, 'grow'],
    [/\b(lebih dalam|fokus|sebenarnya)/i, 'dive'], [/\b(dibanding|makin pendek|grafik|data)/i, 'bars'], [/\b(dunia|bumi|seluruh|semua orang)/i, 'globe']] },
  'engraving': { key: 'engrave', first: 'plate', last: 'final', order: ['burin', 'proof', 'plate', 'd1', 'd2', 'd3', 'whole', 'colour', 'final'], rules: [
    [/\b(teliti|tangan|pahat|mengukir|dibuat)/i, 'burin'], [/\b(terbentuk|lapis|tersusun|lahir)/i, 'proof'], [/\b(inilah|perkenalkan|bernama)/i, 'plate'],
    [/\b(mata|lensa|ribuan|engsel|tertua)/i, 'd1'], [/\b(sayap|kait|garis|cincin|musim)/i, 'd2'], [/\b(kaki|serbuk|membawa|rusuk|kokoh)/i, 'd3'],
    [/\b(kecil|ukuran|sebenarnya|utuh)/i, 'whole'], [/\b(warna|indah|hidup|cat)/i, 'colour'], [/\b(akhirnya|pelajaran|selesai|kesimpulan)/i, 'final']] },
  'spy-titles': { key: 'spy', first: 'keyhole', last: 'roof', order: ['keyhole', 'credits', 'velvet', 'chase', 'airport', 'plane', 'train', 'casino', 'pupil', 'roof'], rules: [
    [/\b(rahasia|misteri|kunci|tersembunyi)/i, 'keyhole'], [/\b(memperkenalkan|inilah|babak|judul)/i, 'credits'], [/\b(dicuri|mencuri|diambil|hilang)/i, 'velvet'],
    [/\b(mengejar|berlari|kejar)/i, 'chase'], [/\b(bersembunyi|mengintai|diam-diam|menyelinap)/i, 'airport'], [/\b(pesawat|terbang|berangkat|kabur)/i, 'plane'],
    [/\b(kereta|melompat|rintangan|aksi)/i, 'train'], [/\b(taruhan|peluang|risiko|untung)/i, 'casino'], [/\b(diawasi|waspada|mata|mengawasi)/i, 'pupil'],
    [/\b(akhirnya|tertangkap|berhasil|atap|puncak)/i, 'roof']] },
  'one-line': { key: 'oneline', first: 'touch', last: 'handoff', order: ['touch', 'kite', 'bike', 'love', 'house', 'stop', 'goes', 'old', 'reveal', 'handoff'], rules: [
    [/\b(lahir|awal|memulai|menggenggam)/i, 'touch'], [/\b(kecil|bermain|mimpi|layang)/i, 'kite'], [/\b(belajar|sepeda|melepas|mandiri)/i, 'bike'],
    [/\b(cinta|bertemu|berdua|pasangan)/i, 'love'], [/\b(rumah|keluarga|membangun)/i, 'house'], [/\b(berhenti|kehilangan|duka|pergi untuk selamanya)/i, 'stop'],
    [/\b(lagi|melanjutkan|bangkit|anak)/i, 'goes'], [/\b(tua|menua|waktu|tahun)/i, 'old'], [/\b(ternyata|utuh|seluruh|makna)/i, 'reveal'], [/\b(giliran|mewariskan|meneruskan)/i, 'handoff']] },
  'gilded-illumination': { key: 'gilded', first: 'leaf', last: 'whole', order: ['leaf', 'night', 'sunout', 'lamp', 'girl', 'walk', 'behind', 'summit', 'touch', 'burn', 'spread', 'whole'], rules: [
    [/\b(dahulu|di dunia|emas|berkilau)/i, 'leaf'], [/\b(malam|bintang|gelap)/i, 'night'], [/\b(padam|hilang|redup|kehilangan)/i, 'sunout'],
    [/\b(lampu|pelita|cahaya kecil|harapan)/i, 'lamp'], [/\b(gadis|anak|memutuskan|berangkat)/i, 'girl'], [/\b(berjalan|di mana pun|menyala|kebaikan)/i, 'walk'],
    [/\b(di belakang|mendaki|sabar|terus)/i, 'behind'], [/\b(puncak|tujuan|tantangan)/i, 'summit'], [/\b(mengangkat|menyentuh|saat itu)/i, 'touch'],
    [/\b(menyala kembali|terang|berhasil)/i, 'burn'], [/\b(menyebar|mengalir|semua|seluruh)/i, 'spread'], [/\b(akhirnya|pelajaran|hanya memberi|kesimpulan)/i, 'whole']] },
  'silhouette-rhythm': { key: 'silhouette', first: 'beat', last: 'join', order: ['beat', 'march', 'lineup', 'takeoff', 'leftbehind', 'fall', 'alone', 'ripple', 'path', 'count', 'run', 'freeze', 'climb', 'join'], rules: [
    [/\b(serempak|semua sama|berbeda|aturan)/i, 'beat'], [/\b(berbaris|berjalan|kikuk|menabrak|tertinggal)/i, 'march'], [/\b(bersiap|matahari terbenam|berbaris rapi)/i, 'lineup'],
    [/\b(terbang|berangkat|satu per satu|pergi)/i, 'takeoff'], [/\b(ditinggal|tak ada siapa|menoleh)/i, 'leftbehind'], [/\b(jatuh|gagal|tersandung|tercebur)/i, 'fall'],
    [/\b(sendiri|sepi|sedih|merenung)/i, 'alone'], [/\b(riak|petunjuk|sadar|menemukan)/i, 'ripple'], [/\b(jalan|harapan|langkah demi langkah)/i, 'path'],
    [/\b(hitung|fokus|siap)/i, 'count'], [/\b(berlari|mencoba lagi|usaha)/i, 'run'], [/\b(puncak|momen|detik itu)/i, 'freeze'],
    [/\b(berhasil|bebas|naik)/i, 'climb'], [/\b(bersama|seirama|kembali|diterima)/i, 'join']] },
  'impasto': { key: 'impasto', first: 'cello', last: 'chord', order: ['cello', 'square', 'alone', 'giveup', 'splash', 'umbrella', 'lookup', 'street', 'dance', 'chord'], rules: [
    [/\b(musik|lagu|nada|cello|bermain)/i, 'cello'], [/\b(kota|hujan|kelabu|sibuk|bergegas|ramai)/i, 'square'], [/\b(tak ada yang|diabaikan|sendiri|sepi|lewat)/i, 'alone'],
    [/\b(menyerah|berhenti|menunduk|sedih|putus asa)/i, 'giveup'], [/\b(datang|muncul|genangan|langkah kecil)/i, 'splash'], [/\b(payung|warna pertama|tindakan kecil|kejutan)/i, 'umbrella'],
    [/\b(bangkit|semangat|lagi|mengangkat)/i, 'lookup'], [/\b(satu per satu|menular|ikut|berwarna)/i, 'street'], [/\b(bersama|berdansa|harmoni|gotong royong|semua orang)/i, 'dance'],
    [/\b(akhirnya|matahari|reda|bahagia|penuh warna)/i, 'chord']] },
  'scifi-toon': { key: 'scifi', first: 'pot', last: 'toss', order: ['pot', 'two', 'plan', 'portal', 'jelly', 'nope', 'mug', 'scream', 'montage', 'normal', 'home', 'alive', 'decaf', 'toss'], rules: [
    [/\b(habis|kosong|tetes|masalah kecil)/i, 'pot'], [/\b(asisten|gugup|cemas|berdua)/i, 'two'], [/\b(ide|rencana|memutuskan|remote)/i, 'plan'],
    [/\b(portal|berangkat|melompat|petualangan)/i, 'portal'], [/\b(aneh|asing|jeli|dunia lain|dimensi)/i, 'jelly'], [/\b(tidak|gagal|jijik|menolak)/i, 'nope'],
    [/\b(kacau|makin aneh|terbalik)/i, 'mug'], [/\b(panik|menjerit|ngeri|takut)/i, 'scream'], [/\b(satu per satu|berganti|banyak pilihan|cepat)/i, 'montage'],
    [/\b(akhirnya|normal|berhasil|lega)/i, 'normal'], [/\b(pulang|menikmati|menyeruput)/i, 'home'], [/\b(kejutan|ternyata hidup|wajah|menyapa)/i, 'alive'],
    [/\b(ternyata|kecewa|salah|tanpa kafein)/i, 'decaf'], [/\b(lagi|sekali lagi|tak menyerah|ulang)/i, 'toss']] },
  'urban-sketch': { key: 'sketch', first: 'bench', last: 'page', order: ['bench', 'park', 'gust', 'chase', 'lamp', 'trees', 'sky', 'fall', 'dive', 'wave', 'page'], rules: [
    [/\b(duduk|bangku|sore|berdua|bersama)/i, 'bench'], [/\b(taman|kota|suasana|hari itu|biasa)/i, 'park'], [/\b(angin|tiba-tiba|terbang|terbawa)/i, 'gust'],
    [/\b(mengejar|berlari|nyaris|hampir)/i, 'chase'], [/\b(melompat|lompat|mencoba lagi)/i, 'lamp'], [/\b(pohon|terus|tak menyerah|pantang)/i, 'trees'],
    [/\b(tinggi|langit|seluruh|dari atas)/i, 'sky'], [/\b(hening|jatuh|turun|detik)/i, 'fall'], [/\b(menangkap|tertangkap|berhasil|kolam)/i, 'dive'],
    [/\b(melambai|tertawa|senyum|bahagia|lega)/i, 'wave'], [/\b(kenangan|halaman|catatan|akhirnya)/i, 'page']] },
  'cel-anime-80s': { key: 'cel', first: 'crane', last: 'smile', order: ['crane', 'tape', 'eyes', 'side', 'rear', 'bust', 'wheel', 'highway', 'bridge', 'throttle', 'charge', 'jump', 'land', 'dawnride', 'handoff', 'deck', 'liftoff', 'smile'], rules: [
    [/\b(kota|malam|hujan|dahulu)/i, 'crane'], [/\b(kaset|paket|barang|pesan|misi)/i, 'tape'], [/\b(mata|siap|fokus|bertekad)/i, 'eyes'],
    [/\b(melaju|motor|berangkat|perjalanan|pergi)/i, 'side'], [/\b(maju|menembus|lorong|terus)/i, 'rear'], [/\b(wajah|berpikir|serius|diam)/i, 'bust'],
    [/\b(cepat|kencang|genangan|roda)/i, 'wheel'], [/\b(jauh|di kejauhan|terlihat|tujuan)/i, 'highway'], [/\b(jembatan|hambatan|bahaya|awas|putar balik)/i, 'bridge'],
    [/\b(gas|nekat|berani|tidak ada waktu)/i, 'throttle'], [/\b(sekuat|habis-habisan|menerjang|puncak)/i, 'charge'], [/\b(melompat|lompatan|terbang)/i, 'jump'],
    [/\b(mendarat|selamat|berhasil melewati)/i, 'land'], [/\b(fajar|pagi|matahari|harapan)/i, 'dawnride'], [/\b(menyerahkan|diterima|tugas selesai|tepat waktu)/i, 'handoff'],
    [/\b(diputar|dimulai|tombol|aktif|menyala)/i, 'deck'], [/\b(roket|meluncur|lepas landas|tinggi|impian)/i, 'liftoff'], [/\b(senyum|bahagia|puas|akhirnya)/i, 'smile']] },
  'art-deco': { key: 'deco', first: 'street', last: 'pull', order: ['street', 'envelope', 'lobby', 'face', 'stairs', 'kitchen', 'roof', 'catch', 'sign', 'ballroom', 'pull'], rules: [
    [/\b(kota|menara|gedung|tujuan|impian|ambisi)/i, 'street'], [/\b(surat|pesan|undangan|amplop|tugas)/i, 'envelope'],
    [/\b(rusak|gagal|macet|hambatan|tertutup|tidak bisa)/i, 'lobby'], [/\b(tekad|bertekad|menyerah|berani|siap)/i, 'face'],
    [/\b(tangga|naik|mendaki|lantai|kerja keras|berjuang)/i, 'stairs'], [/\b(sibuk|dapur|rintangan|menghindar|lincah)/i, 'kitchen'],
    [/\b(detik|waktu|jam|terlambat|berlari|tengah malam)/i, 'roof'], [/\b(jatuh|menangkap|nyaris|hampir|selamat)/i, 'catch'],
    [/\b(menyala|lampu|satu per satu|berhasil|terang)/i, 'sign'], [/\b(pesta|menari|dansa|merayakan|bersama|harmoni)/i, 'ballroom'],
    [/\b(akhirnya|kembang api|kemenangan|seluruh|gemerlap)/i, 'pull']] },
  'papercut-red': { key: 'paperRed', first: 'village', last: 'asleep', order: ['village', 'rise', 'eye', 'decide', 'fold', 'cut', 'glow', 'flee', 'dawn', 'asleep'], rules: [
    [/\b(menggunting|gunting|memotong|mulai membuat|kerajinan)/i, 'snip'], [/\b(pada suatu|dahulu|desa|kampung|malam itu|di sebuah)/i, 'village'],
    [/\b(makhluk|raksasa|monster|bangkit|turun dari|ancaman|padam|gelap)/i, 'rise'], [/\b(takut|cemas|sendirian|berpikir|kamar)/i, 'eye'],
    [/\b(memutuskan|ide|mengambil|lilin|menyalakan|tiga hal)/i, 'decide'], [/\b(melipat|lipat|langkah|proses|sabar)/i, 'fold'],
    [/\b(bunga|mekar|membuka|jadi|hasil)/i, 'cut'], [/\b(menempel|jendela|menyala|lampion|terang|cahaya)/i, 'glow'],
    [/\b(petasan|kembang api|kabur|lari|menang|mengusir|pergi)/i, 'flee'], [/\b(pagi|fajar|matahari|esok|siang)/i, 'dawn'],
    [/\b(tidur|tertidur|lega|damai|tenang)/i, 'asleep']] },
  'crayon-book': { key: 'crayon', first: 'draw', last: 'sleep', order: ['draw', 'awake', 'toss', 'sheep', 'girl', 'ladder', 'sing', 'stars', 'sleep'], rules: [
    [/\b(pada suatu|dahulu|malam itu|di sebuah)/i, 'draw'], [/\b(tak bisa tidur|terjaga|membuka mata|bangun)/i, 'awake'], [/\b(gelisah|berguling|bingung|resah)/i, 'toss'],
    [/\b(menghitung|domba|mencoba|berusaha)/i, 'sheep'], [/\b(anak|teman|melambai|jendela|peduli)/i, 'girl'], [/\b(memanjat|tangga|naik|berani)/i, 'ladder'],
    [/\b(bernyanyi|lagu|menghibur|bersenandung)/i, 'sing'], [/\b(bintang|ajaib|keajaiban|berkilau|indah)/i, 'stars'], [/\b(tidur|tertidur|selimut|damai|tenang)/i, 'sleep']] },
  'rubber-hose': { key: 'rubber', first: 'wake', last: 'dance', order: ['wake', 'bitter', 'spot', 'chase', 'toaster', 'climb', 'sink', 'pat', 'leave', 'dance'], rules: [
    [/\b(pagi|bangun|weker|alarm)/i, 'wake'], [/\b(pahit|kaget|astaga|aduh|tidak enak)/i, 'bitter'], [/\b(melihat|lihat|itu dia|incar)/i, 'spot'],
    [/\b(kejar|lari|berlari|berlomba|cepat)/i, 'chase'], [/\b(meloncat|kejutan|tiba-tiba|ups)/i, 'toaster'], [/\b(memanjat|naik|jatuh|tergelincir)/i, 'climb'],
    [/\b(bahaya|awas|tenggelam|tolong|menolong)/i, 'sink'], [/\b(baik hati|menepuk|merelakan|melepaskan)/i, 'pat'], [/\b(pergi|pamit|ragu|ikut|melompat)/i, 'leave'],
    [/\b(manis|menari|pesta|bahagia|senang|berhasil)/i, 'dance']] },
  'woodcut': { key: 'woodcut', first: 'village', last: 'ring', order: ['carve', 'village', 'hands', 'gifts', 'furnace', 'fail', 'silence', 'sacrifice', 'pour', 'ring'], rules: [
    [/\b(mengukir|mencipta|membuat|memulai|awal)/i, 'carve'], [/\b(desa|kampung|musim|salju|dingin|sepi)/i, 'village'],
    [/\b(tangan|bekerja|pengrajin|tukang|keahlian|kerja keras)/i, 'hands'], [/\b(memberi|menyumbang|gotong|bersama|setiap rumah|warga)/i, 'gifts'],
    [/\b(tungku|api|membakar|menuang|logam|panas)/i, 'furnace'], [/\b(gagal|retak|pecah|kecewa|rusak)/i, 'fail'],
    [/\b(hening|diam|sedih|menangis|merenung)/i, 'silence'], [/\b(mengorbankan|berharga|satu-satunya|merelakan)/i, 'sacrifice'],
    [/\b(sekali lagi|mencoba lagi|kedua|harapan|bersinar)/i, 'pour'], [/\b(berbunyi|berdentang|lonceng|berhasil|akhirnya)/i, 'ring']] },
  'ink-wash': { key: 'ink', first: 'drop', last: 'bow', order: ['drop', 'scroll', 'ready', 'cross', 'rise', 'draw', 'cut', 'flow', 'bow'], rules: [
    [/\b(hening|sunyi|awal|setetes|kosong|ide)/i, 'drop'], [/\b(gunung|lembah|negeri|dahulu|hiduplah|tebing)/i, 'scroll'],
    [/\b(bersiap|memutuskan|berani|melompat|tekad)/i, 'ready'], [/\b(melangkah|berjalan|menyeberang|perjalanan|proses|ringan)/i, 'cross'],
    [/\b(menghadang|badai|ancaman|ujian|masalah|bangkit|gelap)/i, 'rise'], [/\b(pedang|mencabut|tegang|menghadapi)/i, 'draw'],
    [/\b(menebas|memotong|melawan|sekuat|berusaha keras)/i, 'cut'], [/\b(mengalir|tetap|menerima|kenyataan|tak bisa)/i, 'flow'],
    [/\b(membungkuk|hormat|rendah hati|pelajaran|belajar)/i, 'bow']] },
  'risograph': { key: 'riso', first: 'street', last: 'pull', order: ['street', 'bakery', 'park', 'pigeons', 'passenger', 'sun', 'stop', 'share', 'pull'], rules: [
    [/\b(bel|berdering|panggilan|alarm|bangun)/i, 'bell'], [/\b(pagi|kota|rutinitas|setiap hari|berangkat|bersepeda)/i, 'street'],
    [/\b(toko|roti|warung|membeli|menerima|usaha|jualan)/i, 'bakery'], [/\b(taman|lapang|luas|tempat baru)/i, 'park'],
    [/\b(burung|merpati|terbang|ramai|kerumunan|bebas)/i, 'pigeons'], [/\b(teman|ikut|menumpang|tak terduga|tiba-tiba)/i, 'passenger'],
    [/\b(berubah|perubahan|puncak|matahari|cerah)/i, 'sun'], [/\b(berhenti|merenung|diam|sadar|sungai)/i, 'stop'],
    [/\b(berbagi|bersama|makan|kebersamaan|memberi)/i, 'share'], [/\b(ternyata|gambaran|akhirnya|kesimpulan|selalu)/i, 'pull']] },
  'stained-glass': { key: 'glass', first: 'window', last: 'night', order: ['window', 'knight', 'journey', 'duel', 'blow', 'ember', 'mend', 'night'], rules: [
    [/\b(tugas|misi|tekad|bertekad|diutus|bersumpah)/i, 'knight'], [/\b(perjalanan|berjalan|melewati|waktu berlalu|proses)/i, 'journey'],
    [/\b(bertarung|berperang|melawan|konflik|bertengkar|bersaing|debat)/i, 'duel'], [/\b(retak|pecah|kesalahan|salah langkah|tiba-tiba|kaget)/i, 'blow'],
    [/\b(ternyata|sebenarnya|kebenaran|rahasia|menjaga|salah paham)/i, 'ember'], [/\b(memperbaiki|berdamai|maaf|berlutut|menyambung|rendah hati)/i, 'mend'],
    [/\b(malam|akhirnya|sejak itu|selamanya|tenang)/i, 'night']] },
  ukiyoe: { key: 'ukiyoe', first: 'field', last: 'mountain', order: ['field', 'rain', 'tea', 'sea', 'wave', 'mountain', 'scroll'], rules: [
    [/\b(hujan|sedih|rintang|susah|sulit|berat|air mata)/i, 'rain'], [/\b(istirahat|teh|jeda|renung|duduk|tenang)/i, 'tea'],
    [/\b(badai|krisis|ombak|gelombang|bencana|kejutan|hantam|runtuh)/i, 'wave'], [/\b(angin|firasat|tegang|cemas|laut|pantai)/i, 'sea'],
    [/\b(gunung|puncak|tujuan|berhasil|sampai|tercapai|akhirnya)/i, 'mountain'], [/\b(siap|persiapan|membangun|menyusun|merancang)/i, 'print'],
    [/\b(kesimpulan|ringkas|semua itu|pada akhirnya)/i, 'scroll'], [/\b(mulai|langkah|jalan|pagi|perjalanan)/i, 'field']] },
  'silent-film': { key: 'silent', first: 'bakery', last: 'iris', order: ['bakery', 'chase', 'market', 'roll', 'tender'], rules: [
    [/\b(kejar|lari|buru|hilang|kabur|pergi)/i, 'chase'], [/\b(kacau|ribut|pasar|sial|masalah|polisi|tabrak|jatuh)/i, 'market'],
    [/\b(pelan|menggelinding|berhenti|bertemu|takdir)/i, 'roll'], [/\b(hening|diam|sunyi|tiba-tiba)/i, 'sil'],
    [/\b(berbagi|baik|tolong|sahabat|teman|bersama|hikmah|senyum)/i, 'tender'], [/\b(bangga|kerja|roti|pagi|mulai)/i, 'bakery']] },
  neon: { key: 'neon', first: 'wake', last: 'close', order: ['wake', 'sign', 'leap', 'karaoke', 'street', 'climb', 'close'], rules: [
    [/\b(masalah|gagal|retak|hilang|kehilangan|rusak|salah|jatuh)/i, 'crack'], [/\b(ingin|mau|target|impian|godaan|tergiur)/i, 'sign'],
    [/\b(lompat|cepat|nekat|aksi|tiba-tiba|hujan)/i, 'leap'], [/\b(ramai|musik|pesta|semangat|lagu|nyanyi)/i, 'karaoke'],
    [/\b(selamat|berani|tangkap|menolong|menyelam)/i, 'dive'], [/\b(bangkit|berhasil|hidup lagi|harapan|sukses|naik)/i, 'climb'],
    [/\b(terus|jalan|berjuang|lari|melaju|kota|malam)/i, 'street'], [/\b(akhirnya|tidur|tenang|selesai|pulang|istirahat)/i, 'close']] },
};
function enlivenLemo(plan: Plan, r: R, style: string) {
  const L = LEMO_RULES[style], S = plan.scenes; let prev = '';
  S.forEach((sc, i) => {
    const o: any = (sc as any)[L.key] ?? ((sc as any)[L.key] = {}); const tx = textOf(plan, sc);
    if (!o.shot || o.shot === prev) {
      let want = i === 0 && L.first ? L.first : i === S.length - 1 && S.length > 2 && L.last ? L.last : (L.rules.find(([re]) => re.test(tx))?.[1] ?? L.order[Math.min(L.order.length - 1, Math.floor(i / Math.max(1, S.length) * L.order.length))]);
      if (want === prev) want = L.order.filter(x => x !== prev)[Math.floor(r() * (L.order.length - 1))];
      o.shot = want;
    }
    prev = o.shot;
  });
  if (!plan.title) plan.title = L.title ?? (textOf(plan, S[0] ?? ({} as any)) || '').split(/\s+/).slice(0, 3).join(' ').replace(/[.,!?;:]+$/, '');
  return plan;
}

// ---------- Data Storytelling: angka hanya dari naskah ----------
const NUM_RE = new RegExp('(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,(\\d+))?\\s*(%|persen|ribu|rb|juta|jt|miliar|triliun)?', 'gi');
const MULT: Record<string, number> = { ribu: 1e3, rb: 1e3, juta: 1e6, jt: 1e6, miliar: 1e9, triliun: 1e12 };
function numsIn(s: string) {
  const out: { v: number; unit: string; year: boolean }[] = []; let m: RegExpExecArray | null; NUM_RE.lastIndex = 0;
  while ((m = NUM_RE.exec(s))) { const v = Number(m[1].replace(/\./g, '') + (m[2] ? '.' + m[2] : '')); const u = (m[3] || '').toLowerCase();
    out.push({ v, unit: u === 'persen' ? '%' : u === 'rb' ? 'ribu' : u === 'jt' ? 'juta' : u, year: !m[2] && !u && v >= 1900 && v <= 2100 && Number.isInteger(v) }); }
  return out;
}
function enlivenDataviz(plan: Plan) {
  const all = plan.scenes.map(sc => textOf(plan, sc)).join(' ') + ' ' + (plan.subtitles ?? []).map(c => c.text).join(' ');
  const pool = numsIn(all), ok = (v: number) => pool.some(p => [1, 1e3, 1e6, 1e9, 1e12].some(k => Math.abs(p.v * k - v) < 1e-6 * Math.max(1, Math.abs(v)) || Math.abs(p.v - v * k) < 1e-6 * Math.max(1, Math.abs(p.v))));
  plan.scenes.forEach(sc => {
    const o: any = (sc as any).dataviz ?? ((sc as any).dataviz = {}); const tx = textOf(plan, sc);
    let vals: number[] = Array.isArray(o.values) ? o.values : [], labs: string[] = Array.isArray(o.labels) ? o.labels : [];
    const keep = vals.map(v => ok(+v)); vals = vals.filter((_, i) => keep[i]); if (labs.length === keep.length) labs = labs.filter((_, i) => keep[i]);
    if (!vals.length) {
      const ns = numsIn(tx), years = ns.filter(n => n.year), data = ns.filter(n => !n.year);
      if (data.length) {
        vals = data.map(n => n.v).slice(0, 12); if (!o.unit) o.unit = data[0].unit;
        if (years.length === data.length && years.length >= 2) { labs = years.map(y => String(y.v)); o.chart = 'line'; } else labs = years.length === 1 && data.length === 1 ? [String(years[0].v)] : [];
      }
    }
    o.values = vals; o.labels = labs;
    if (!vals.length) { o.chart = 'note'; if (!o.note) o.note = tx.replace(/[.,!?;:"]/g, '').split(/\s+/).filter(w => w.length > 3).slice(0, 4).join(' '); }
  });
  if (!plan.title) plan.title = (textOf(plan, plan.scenes[0] ?? ({} as any)) || '').split(/\s+/).slice(0, 4).join(' ').replace(/[.,!?;:]+$/, '');
  return plan;
}

function enlivenSilent(plan: Plan, r: R) {
  const S = plan.scenes;
  S.forEach(sc => { const o: any = (sc as any).silent; if (o?.shot === 'iris') o.shot = ''; });
  enlivenLemo(plan, r, 'silent-film');
  S.forEach((sc, i) => { const o: any = (sc as any).silent; if (i === S.length - 1 && S.length > 2) o.shot = 'iris'; else if (o.shot === 'iris') o.shot = 'tender'; });
  if (!S.some(sc => (sc as any).silent.card && (sc as any).silent.card !== 'none'))
    S.forEach((sc, i) => { const o: any = (sc as any).silent, tx = textOf(plan, sc); if (i % 3 === 1 || /!/.test(tx)) o.card = /!/.test(tx) ? 'shout' : /\b(berbagi|sahabat|senyum|bersama|terima kasih)/i.test(tx) ? 'tender' : 'narr'; });
  return plan;
}
