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
import { WAYANG_SYN, type WayangAnimal } from './wayang-set';
import { wayangActSfx } from './motionlib';
import { interactSfx, autoInteract } from './interact';
import { emoteFor, EMOTE_EXPR } from './emote';
import { PRESETS, type ExprName, type CharacterName, type Look } from './character';
import { findPlace } from './places';
import { WB_SET_HAS, type WbSetName } from './wbart';
import { CHORE_PROPS, CHORE_WIDE, type ChoreName } from './chores';
import { flatPlace, flatAct, outdoorFor, HOME_RE, dropInFrame } from './flatfit';
import { ensureSaid, animalCast } from './saidfit';
import { enlivenEditorial } from './edfit';
import { LZ } from './lazy';
import { enlivenCave } from './cavefit';
import { fresh, keep, once } from './variety';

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
const FILLER: PoseName[] = ['hips', 'scratch', 'present', 'count', 'think', 'shrug', 'lookfar'];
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

const EXIT_RE = /(keluar (dari )?(rumah|kamar|toko|warung|kantor|minimarket|apotek|kafe)|keluar rumah|meninggalkan (rumah|toko)|berangkat (kerja|ke kantor|sekolah|kuliah|ke sekolah|ke kampus|pagi)|pergi (dari rumah|bekerja|ke kantor|ke sekolah)|melangkah keluar|keluar pintu|keluar dari pintu)/i;
const ENTER_RE = /(masuk (ke )?(dalam )?(rumah|kamar|toko|warung|minimarket|apotek|kafe)|memasuki (rumah|toko)|pulang ke rumah|pulang kerja|pulang sekolah|\bpulang\b|tiba di rumah|sampai (di )?rumah|kembali ke rumah|masuk lewat pintu)/i;
const HOUSE_COLS: [string, string][] = [['#F2D7A6', '#D9534F'], ['#BFE3F5', '#6A93E6'], ['#FFE3C2', '#8FBF6F'], ['#F7C1DE', '#9C86E0']];
const CROWD_RE = /(berbondong|ramai-ramai|beramai|orang-orang|banyak orang|warga|kerumunan|\bantre|\bantri|penonton|pembeli|pelanggan|rombongan|masyarakat|semua orang|\bpara\b|orang ramai|pengunjung|massa\b|jutaan orang|ribuan orang|ratusan orang)/i;
const MOVE_RE = /(berbondong|pindah|beralih|menuju|datang|berjalan|ke toko|ke warung|ke pasar|berduyun|berangkat|pergi|lari|berlari|meninggalkan|ke sebelah)/i;
const PUBLIC_BG = new Set(['market', 'warung', 'city-day', 'city-night', 'gang', 'sekolah', 'classroom', 'office', 'bank', 'hospital', 'masjid', 'village', 'sawah', 'pangkalan-ojek', 'palace', 'battlefield', 'prehistoric', 'cave', 'street', 'park']);
function textOf(plan: Plan, sc: Scene) { return sc.text || (plan.subtitles ?? []).filter(c => c.end > sc.start + .1 && c.start < sc.end - .1).map(c => c.text).join(' '); }
const firstPerson = (sc: Scene) => sc.actors.find(a => a.kind === 'person');

export function enliven(plan: Plan, r: R = Math.random): Plan {
  const style = plan.style === 'shadow-puppet' ? 'papercut' : plan.style ?? 'flat'; // wayang = mesin Paper Cut, tampilan beda
  if (style === 'map') return enlivenMap(plan);
  if (style === 'kinetic') return enlivenKinetic(plan, r);
  if (style === 'editorial') return enlivenEditorial(plan, r);
  if (style === 'dataviz') return LZ.dvfit ? LZ.dvfit.enlivenDataviz(plan) : plan;
  if (style === 'horror') return LZ.horrorFit?.enlivenHorror(plan as any, r) as any;
  if (style === 'cine3d') return plan;
  if (style === 'planet') return LZ.planetFit?.enlivenPlanet(plan as any) as any;
  if (style === 'health') return LZ.healthFit?.enlivenHealth(plan as any, r) as any;
  if (LEMO_RULES[style]) return enlivenLemo(plan, r, style);
  if (style === 'flat' || style === 'whiteboard' || style === 'stickman' || style === 'papercut') splitActivities(plan);
  if (style === 'whiteboard') enlivenWhiteboard(plan, r);
  const S = plan.scenes;
  const people = style === 'flat' || style === 'whiteboard' || style === 'stickman' || style === 'papercut';
  if (people) bindCast(plan);
  const flatLike = (style === 'flat' || style === 'stickman' || style === 'papercut') && plan.style !== 'shadow-puppet';
  if (flatLike) flatPlace(plan, textOf, r);

  // ---------- 1. set interaktif (rumah, toko, bahtera, gua) ----------
  if (style === 'stickman' || style === 'caveman' || style === 'flat' || style === 'whiteboard') {
    let stages = 0; const wbd = style === 'whiteboard';
    S.forEach(sc => {
      if (sc.stage) return; const tx = textOf(plan, sc); let st: StageSpec | undefined;
      if (/^(cafe|shop|salon|gym|factory)$/.test(sc.bg) && !EXIT_RE.test(tx) && !ENTER_RE.test(tx)) return; // sudah di dalam kafe/toko/salon
      if (style !== 'caveman' && RIDE_RE.test(tx)) return; // berangkat naik motor → adegan motor, bukan pintu
      // kegiatan (menyetir, cuci motor di depan rumah, ...) lebih penting daripada rumah berpintu, kecuali kalimat jelas masuk/keluar
      if (style !== 'caveman' && !EXIT_RE.test(tx) && !ENTER_RE.test(tx) && activitiesIn(tx).some(o => o.k !== 'exit' && o.k !== 'enter')) return;
      // batas: setengah adegan — kecuali kalimat jelas menyebut masuk/keluar atau nama toko
      const explicit = EXIT_RE.test(tx) || ENTER_RE.test(tx) || STORES.some(([re]) => re.test(tx));
      if (stages >= Math.max(1, Math.ceil(S.length / 2)) && !(explicit && stages < Math.ceil(S.length * .75))) return;
      if (style === 'caveman') {
        if (/(bahtera|kapal|perahu)/i.test(tx)) st = { kind: 'ark' }; else if (/\bgua\b|\bgoa\b/i.test(tx)) st = { kind: 'cave' }; else if (/(gubuk|pondok|tempat tinggal|rumah)/i.test(tx)) st = { kind: 'hut' };
      } else {
        for (const [re, v] of STORES) { const m = tx.match(re); if (m) { st = { kind: 'store', ...v }; if (!v.text) st.text = m[2].toUpperCase(); break; } }
        if (!st && /(pulang|masuk rumah|ke rumah|rumahnya|di rumah|rumah)/i.test(tx) && style === 'stickman' && !(HOME_RE.test(tx) && !EXIT_RE.test(tx) && !ENTER_RE.test(tx))) st = { kind: 'house' };
        // gaya flat: rumah berpintu hanya bila tokoh benar-benar masuk / keluar
        if (!st && (style === 'flat' || wbd) && (EXIT_RE.test(tx) || ENTER_RE.test(tx))) st = { kind: 'house', colors: pickOf(r, HOUSE_COLS) };
      }
      if (!st) return;
      stages++; st.side = r() < .5 ? 'left' : 'right';
      if (style === 'flat') { const ob = outdoorFor(st.kind, sc.bg); if (ob) { sc.bg = ob; delete sc.bgVar; sc.mess = false; } } // rumah/toko berpintu = tampak luar
      const p = firstPerson(sc);
      // benda besar lain disingkirkan agar set terlihat
      sc.actors = sc.actors.filter(a => a.kind === 'person' || !BIG.has(a.name ?? '')).map(a => a.kind === 'prop' && a.slot.startsWith('ground') ? { ...a, slot: st!.side === 'left' ? 'top-right' : 'top-left', size: Math.min(a.size ?? 1, .7) } : a);
      if (p) { p.slot = st.side === 'left' ? 'right' : 'left'; p.shot = 'full'; p.size = Math.min(p.size ?? 1, .9);
        if ((style === 'flat' || wbd) && (st.kind === 'house' || st.kind === 'store')) {
          // pintu realistis: buka pintu dulu, lalu masuk / keluar sesuai kalimat
          p.size = Math.min(p.size, .74); p.anim = 'none'; p.events = []; p.pose = 'idle';
          const ex = tx.search(EXIT_RE), en = tx.search(ENTER_RE);
          if (ex >= 0 && (en < 0 || ex <= en)) { st.mode = 'exit'; st.enterAt = sc.start + (wbd ? 1.0 : .2); }
          else if ((en >= 0 || /(belanja|ke dalam)/i.test(tx)) && sc.end - sc.start > (wbd ? 4.4 : 2.4)) st.enterAt = Math.max(sc.start + (wbd ? 1.9 : .2), sc.end - 3.1);
          if (st.enterAt != null) { const e = st.enterAt; plan.sfx = (plan.sfx ?? []).filter(x => x.t < sc.start || x.t >= sc.end);
            plan.sfx.push(...(st.mode === 'exit' ? [{ t: e, name: 'tick' as const }, { t: e + .2, name: 'whoosh-soft' as const }, { t: e + 2.2, name: 'hit' as const, gain: .35 }] : [{ t: e + .3, name: 'pop' as const, gain: .4 }, { t: e + 1.15, name: 'tick' as const }, { t: e + 1.35, name: 'whoosh-soft' as const }, { t: e + 3.2, name: 'hit' as const, gain: .35 }])); }
        } else if (/(masuk|naik|menaiki|pulang|belanja|ke dalam|memasuki|berlindung)/i.test(tx) && sc.end - sc.start > 2.6) st.enterAt = Math.max(sc.start + 1, sc.end - 1.9); }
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

  // ---------- 1c. pekerjaan rumah: tokoh memakai barang (menyapu, memasak, nonton TV, tidur, ...) ----------
  if (style === 'flat' || style === 'whiteboard' || style === 'stickman' || style === 'papercut') autoChores(plan, r);

  // ---------- 2. latar luas berjalan antar ruang ----------
  if (style !== 'whiteboard' && plan.style !== 'shadow-puppet') { // wayang: babak berganti lewat gunungan
    for (let i = 0; i < S.length - 1; i++) {
      const sc = S[i]; const lead = firstPerson(sc);
      if (sc.set || sc.stage || sc.crowd || !lead || lead.chore || lead.shot === 'close' || r() > .5) continue;
      const set = SETS.find(x => x.rooms.includes(sc.bg)); if (!set || set.rooms.length < 2) continue;
      if (style === 'caveman' && !set.rooms.includes('cave') && !set.rooms.includes('forest')) continue;
      let room = set.rooms.indexOf(sc.bg); const n = r() < .55 ? 2 : 3;
      sc.set = { rooms: set.rooms, from: room, to: room, outdoor: set.outdoor };
      if (!sc.camera || sc.camera === 'static') { sc.camera = 'dolly-in'; sc.focus = lead.slot; } // kamera mendekat dulu ke tokoh
      let prev = sc, prevLead = lead; let used = 1;
      for (let j = 1; j < n && i + j < S.length; j++) {
        const nx = S[i + j]; if (nx.set || nx.stage || nx.crowd || nx.actors.some(a => a.chore) || nx.actors.some(a => a.kind === 'person' && a.shot === 'close')) break;
        let to = set.rooms.indexOf(nx.bg);
        if (to < 0) { if (nx.bg !== 'plain') break; to = room + 1 < set.rooms.length ? room + 1 : room - 1; } // latar lain → set selesai
        nx.set = { rooms: set.rooms, from: room, to, outdoor: set.outdoor }; nx.bg = set.rooms[to];
        prev.transitionOut = 'cut';
        let p = firstPerson(nx); if (p && p.character !== prevLead.character) break; // tokoh lain → bukan kelanjutan
        if (!p) { p = { ...prevLead, events: [], holds: undefined, anim: 'none', enterAt: undefined, exitAt: undefined, pose: 'idle' }; nx.actors.unshift(p); }
        else { nx.actors = [p, ...nx.actors.filter(a => a !== p)]; p.character = prevLead.character; p.look = prevLead.look; p.anim = 'none'; p.enterAt = undefined; }
        p.slot = prevLead.slot === 'center' ? (r() < .5 ? 'left' : 'right') : prevLead.slot; p.shot = 'full';
        for (const q of nx.actors) if (q !== p && q.kind === 'person' && side(q.slot) === side(p.slot)) q.slot = side(p.slot) === 'L' ? 'right' : 'left'; // tokoh lain tidak menumpuk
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
    for (const p of sc.actors.filter(a => a.kind === 'person' && !a.chore)) {
      const full = (p.shot ?? 'full') === 'full';
      const t0 = Math.max(p.enterAt ?? sc.start, sc.set && sc.set.from !== sc.set.to ? sc.start + 1.7 : sc.start);
      const want = POSE_WORDS.filter(([re, pz]) => re.test(tx) && (full || (pz !== 'sit' && pz !== 'type')) && !(style === 'caveman' && pz === 'type')).map(([, pz]) => pz);
      if (want.length && (p.pose ?? 'idle') === 'idle' && !(p.events ?? []).length) { p.events = [{ t: +(t0 + .3).toFixed(2), pose: want[0] }]; continue; }
      if ((p.events ?? []).length >= 2 || len < 2.6) continue;
      if (style === 'flat' && p.pose && p.pose !== 'idle' && !(p.events ?? []).length) continue; // pose pilihan Gemini dipertahankan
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
    ? [['static', .15], ['dolly-in', .11], ['pan-left', .09], ['pan-right', .09], ['orbit', .1], ['zoom-fast', .06], ['tilt-up', .06], ['push', .08], ['crane-down', .07], ['dutch', .04], ['handheld', .06], ['reveal', .06], ['rack', .03]]
    : [['static', .28], ['dolly-in', .13], ['pan-left', .11], ['pan-right', .11], ['zoom-fast', .07], ['tilt-up', .1], ['crane-down', .07], ['handheld', .06], ['reveal', .07]];
  let last: CameraMove | undefined;
  if (style !== 'whiteboard') S.forEach(sc => {
    if (sc.set && sc.set.from !== sc.set.to) { last = sc.camera; return; }
    if (sc.camera && sc.camera !== 'static') { last = sc.camera; return; }
    let pick: CameraMove = 'static'; for (let g = 0; g < 4; g++) { let x = r(); for (const [c, w] of CAMS) { x -= w; if (x <= 0) { pick = c; break; } } if (pick !== last) break; }
    const focusA = sc.actors.find(a => a.kind === 'prop' && !BIG.has(a.name ?? '') && /^(center|mid)$/.test(a.slot)) ?? sc.actors.find(a => a.kind === 'person' && a.slot === 'center');
    if (sc.set && (pick === 'orbit' || pick === 'push' || pick === 'zoom-fast')) pick = r() < .5 ? 'pan-left' : 'tilt-up';
    if ((pick === 'orbit' || pick === 'push' || pick === 'zoom-fast') && !focusA) pick = 'pan-left';
    if (pick === 'rack' && !(sc.actors.some(a => a.kind === 'person') && sc.actors.some(a => a.kind === 'prop'))) pick = 'dolly-in';
    if (pick === 'dutch' && !/(takut|tegang|aneh|curiga|bingung|panik|bahaya|marah|gelisah|cemas|misteri)/i.test(sc.text ?? '')) pick = 'handheld'; // miring hanya untuk suasana tegang
    if (pick === 'reveal') { if (!focusA) pick = 'crane-down'; else { sc.focus = focusA.slot; sc.cameraAt = sc.start + .3; } }
    if (pick === 'orbit' || pick === 'push' || pick === 'zoom-fast') { sc.focus = focusA!.slot; sc.cameraAt = Math.min(sc.end - 1, (focusA!.enterAt ?? sc.start) + .2); }
    if (sc.actors.some(a => a.kind === 'person' && a.shot === 'close') && pick !== 'static') pick = 'dolly-in';
    sc.camera = pick; last = pick;
  });

  // ---------- 5e. transisi bervariasi saat latar berganti (isian Gemini hampir selalu 'blur') ----------
  if (style === 'flat' || style === 'stickman' || style === 'papercut' || style === 'caveman') {
    const TR: [string, number][] = [['blur', .26], ['whip', .17], ['cover-wipe', .12], ['cover-bubble', .1], ['spin', .07], ['zoom-through', .1], ['cut', .18]];
    let lastT = '';
    S.forEach((sc, i) => { const nx = S[i + 1]; if (!nx || (sc.transitionOut && sc.transitionOut !== 'blur')) return; if (sc.bg === nx.bg && !sc.set && !nx.set) return;
      if (sc.interact || nx.interact) return;
      let pick = 'blur'; for (let g = 0; g < 4; g++) { let x = r(); for (const [c, w] of TR) { x -= w; if (x <= 0) { pick = c; break; } } if (pick !== lastT) break; }
      sc.transitionOut = pick as any; lastT = pick; });
  }

  // ---------- 3c. benda yang sudah digambar latar (sofa di ruang tamu, kasur di kamar) tidak digambar dua kali ----------
  S.forEach(sc => { const has = [...(BG_HAS[sc.bg] ?? []), ...(style === 'whiteboard' && sc.wbSet && !sc.bare ? WB_SET_HAS[sc.wbSet] ?? [] : [])];
    if (has.length) sc.actors = sc.actors.filter(a => a.kind !== 'prop' || !has.includes(a.name ?? '') || sc.actors.filter(q => q.kind === 'prop').length === 1 && !sc.actors.some(q => q.kind === 'person')); });

  // ---------- 5b. (flat) tokoh muda untuk cerita keluarga muda, gendong bayi/balita, efek ekspresi ----------
  if (style === 'flat' || style === 'whiteboard' || style === 'stickman' || style === 'papercut') flatPeople(plan, r);

  // ---------- 5c. tokoh konsisten: nama/peran yang sama → tokoh & penampilan yang sama di semua adegan ----------
  if (people) castLock(plan, style, r);

  // ---------- 5d. (flat) adegan ikut kalimat: lelah, berantakan, bertanya, suasana, benda cocok, tidak kosong, lapisan depan, penyambung ----------
  if (flatLike) flatAct(plan, textOf, r, style);

  // ---------- 6. kata penekanan (angka, uang, persen) bila Gemini tidak mengisi ----------
  if (style !== 'flat') S.forEach(sc => {
    if (sc.keyword) return; const m = textOf(plan, sc).match(/(Rp\s?[\d.,]+\s?(ribu|juta|miliar|triliun)?|\d+[.,]?\d*\s?(%|persen|juta|ribu|miliar|triliun|tahun|kali|hari|jam|menit|kg|km)|tahun\s\d{3,4})/i);
    if (m) sc.keyword = m[0].trim().slice(0, 24);
  });

  // ---------- 7. adegan interaktif (jarum suntik ↔ lengan) ----------
  if (style === 'flat' || style === 'papercut' || style === 'whiteboard') autoInteractPlan(plan);
  if (style === 'caveman') enlivenCave(plan, r, sc => textOf(plan, sc));
  if (/^(flat|whiteboard|stickman|papercut|caveman|shadow-puppet)$/.test(style)) dropInFrame(plan);
  // ---------- 8. pemeriksa kecocokan: benda yang disebut kalimat tampil & muncul saat diucapkan ----------
  if (flatLike) { animalCast(plan, textOf); ensureSaid(plan, textOf, bg => BG_HAS[bg] ?? []); }
  if (plan.style === 'shadow-puppet') enlivenWayang(plan);
  return plan;
}
const side = (x: string) => x.includes('left') ? 'L' : x.includes('right') ? 'R' : 'C';

// ---------- whiteboard: efek hapus & garis pindah di sebagian adegan, zoom-out akhir acak ----------
const WB_SET_RULES: [RegExp, WbSetName][] = [
  [/(rumah sakit|dokter|pasien|perawat|klinik|puskesmas|opname|dirawat)/i, 'hospital'],
  [/(sekolah|kelas|guru|murid|siswa|ujian|pelajaran|kampus|kuliah|dosen|mahasiswa)/i, 'school'],
  [/(dapur|memasak|masak|sarapan|makan malam|kulkas|resep)/i, 'kitchen'],
  [/(tidur|kamar|begadang|insomnia|kasur|bangun pagi|terjaga)/i, 'bedroom'],
  [/(kantor|bekerja|karyawan|atasan|bos|rapat|meeting|gaji|lembur|klien|laptop|pekerjaan)/i, 'office'],
  [/(taman|jalan-jalan|olahraga|lari pagi|piknik|udara segar|bermain di luar)/i, 'park'],
  [/(jalan raya|kota|macet|ojek|motor|mobil|jalanan|pasar|toko|perjalanan|belanja|indomaret|alfamart|minimarket|warung|kafe|apotek)/i, 'street'],
  [/(desa|sawah|kampung|petani|panen|ladang|kebun)/i, 'village'],
  [/(bandara|bandar udara|lepas landas|mendarat|landasan|terminal keberangkatan)/i, 'airport'],
  [/(pantai|pesisir|pasir putih|ombak|liburan ke laut)/i, 'beach'],
  [/(laut|samudra|samudera|lautan|kapal|pelaut|nelayan|perairan|selat)/i, 'sea'],
  [/(luar angkasa|antariksa|planet|astronot|galaksi|bintang-bintang|satelit|roket|bulan purnama)/i, 'space'],
  [/(langit|awan|terbang|udara|cuaca|hujan|badai|pesawat)/i, 'sky'],
  [/(peta|benua|negara-negara|pulau-pulau|wilayah|perbatasan|nusantara)/i, 'map'],
  [/(rumah|ruang tamu|keluarga|suami|istri|anak|orang tua|parenting|ayah|ibu|bayi|balita|menikah)/i, 'home'],
];
const BG_SET: Partial<Record<string, WbSetName>> = { livingroom: 'home', kos: 'home', bedroom: 'bedroom', kitchen: 'kitchen', office: 'office', bank: 'office', classroom: 'school', sekolah: 'school', hospital: 'hospital', forest: 'park', river: 'park', 'city-day': 'street', 'city-night': 'street', gang: 'street', market: 'street', warung: 'street', village: 'village', sawah: 'village', sky: 'sky', 'sky-night': 'night', night: 'night', ocean: 'sea', underwater: 'sea', sea: 'sea', beach: 'beach', pantai: 'beach', space: 'space', airport: 'airport', map: 'map' };
const STOP = new Set('yang dan atau di ke dari untuk dengan pada ini itu juga akan sudah belum tidak bukan ada adalah karena jadi saat ketika lalu kemudian maka agar supaya bisa dapat harus sangat lebih paling kita kami kamu anda mereka dia ia saya aku semua banyak sedikit setiap para sebuah seorang satu dua tiga hanya masih lagi pun begitu seperti tapi tetapi namun jika kalau bila hal cara apa siapa mengapa kenapa bagaimana sering selalu kadang punya membuat menjadi buat oleh tentang sampai hingga antara sebelum sesudah setelah saja pula pun tadi nya sangatlah amat masing bersama secara tanpa tersebut hampir sekitar kira kurang terlalu agak benar mana sini sana situ sudahlah ya'.split(' '));
const ROLE: [RegExp, string][] = [[/suami/i, 'Suami'], [/istri/i, 'Istri'], [/ayah/i, 'Ayah'], [/ibu/i, 'Ibu'], [/bayi/i, 'Bayi'], [/(balita|si kecil)/i, 'Si Kecil'], [/dokter/i, 'Dokter'], [/guru/i, 'Guru'], [/mahasiswa/i, 'Mahasiswa'], [/(bos|atasan)/i, 'Bos'], [/karyawan/i, 'Karyawan'], [/nenek/i, 'Nenek'], [/kakek/i, 'Kakek'], [/petani/i, 'Petani']];
const ROLE_FIT: Record<string, string[]> = { Suami: ['man', 'youngman', 'businessman'], Ayah: ['man', 'youngman', 'businessman', 'elder'], Istri: ['woman', 'youngwoman', 'villager'], Ibu: ['woman', 'youngwoman', 'villager', 'elder'], Bayi: ['baby'], 'Si Kecil': ['toddler', 'kid'], Dokter: ['doctor'], Guru: ['man', 'woman', 'elder', 'youngwoman', 'youngman'], Mahasiswa: ['youngman', 'youngwoman'], Bos: ['businessman'], Karyawan: ['man', 'woman', 'youngman', 'youngwoman'], Nenek: ['elder'], Kakek: ['elder'], Petani: ['villager', 'man'] };
/** kata kunci: angka/uang dulu, lalu kata benda (nama benda yang dikenal, bukan kata kerja ber-/me-/di-, bukan kata umum) */
const WEAK = new Set('ruang ruangan tempat waktu kali orang hari benar bagian sesuatu semuanya sendiri banyak sekali hanya memang mulai cukup tetap terus pernah selalu mungkin biasanya akhirnya ternyata justru bahkan apalagi padahal sehingga ketika saat lain baru lama nyenyak bersih enak besar kecil cepat pelan lambat bagus baik buruk indah senang sedih lelah capek setiap sampai sambil dulu nanti sekarang kemarin besok pagi siang sore malam halaman tiba-tiba segera langsung sedang sudah lagi juga kembali benar-benar sama-sama'.split(' '));
const VERB = /^(me[mnr]?|meng|meny|ber|ter|di|per|ke)[a-z]{3,}(kan|i|an)?$|^[a-z]+(kan|nya)$/;
const MONTHS = 'januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember';
export function pickKeyword(tx: string): string | undefined {
  const date = tx.match(new RegExp(`\\b(\\d{1,2}\\s+(${MONTHS})(\\s+\\d{4})?|(${MONTHS})\\s+\\d{4})\\b`, 'i')); if (date) return date[0];
  const num = tx.match(/(Rp\s?[\d.,]+\s?(ribu|juta|miliar|triliun)?|\d+[.,]?\d*\s?(%|persen|juta|ribu|miliar|triliun|tahun|kali|hari|jam|menit|kg|km)?)/i);
  if (num && /\d/.test(num[0])) return num[0].trim();
  const ws = tx.replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(w => (w.length > 3 || /^[A-Z]{2,}$/.test(w)) && !STOP.has(w.toLowerCase()) && !WEAK.has(w.toLowerCase()));
  let best = -1, bs = -99; const verb = (lw: string) => VERB.test(lw);
  ws.forEach((w, i) => { const lw = w.toLowerCase(); const m = matchProp(lw); const prop = !!(m && m !== 'question') && !verb(lw);
    const sc = Math.min(w.length, 9) * .4 + (prop ? 6 : 0) + (verb(lw) || /^(belanja|bekerja|kerja|pergi|pulang|datang|makan|minum|tidur|mandi|main|jalan|lari|naik|turun|masuk|keluar)$/.test(lw) ? (prop ? -4 : -6) : 0) + (/^[A-Z][a-z]/.test(w) ? -4 : 0) + (/^[A-Z]{2,}$/.test(w) ? 2 : 0) + i * .05;
    if (sc > bs) { bs = sc; best = i; } });
  if (best < 0 || bs < .5) return undefined; // hanya nama orang / kata kerja → tanpa kata kunci
  // frasa inti dua kata (mis. "NASI GORENG", "MESIN CUCI") bila kata sesudahnya ikut di kalimat
  const w = ws[best], nx = ws[best + 1]; const all = tx.replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ');
  if (nx && /^[a-z]/.test(w) && /^[a-z]/.test(nx) && !verb(nx.toLowerCase()) && (w + ' ' + nx).length <= 14 && new RegExp(`\\b${w}\\s${nx}\\b`, 'i').test(all)) return w + ' ' + nx;
  return w;
}
function enlivenWhiteboard(plan: Plan, r: R) {
  const S = plan.scenes; let fx = 0; let prev: WbSetName | undefined; const named = new Set<string>();
  { // kamera papan bervariasi (renderWhiteboard: dorong/mundur/turun/geser/goyang), tidak sama berturut-turut
    const POOL = ['static', 'dolly-in', 'dolly-out', 'crane-down', 'pan-left', 'pan-right', 'handheld', 'dolly-in'] as const; let last = '';
    for (const sc of S) { if (sc.camera && sc.camera !== 'static') { last = sc.camera; continue; } let c: string = last; for (let g = 0; g < 5 && c === last; g++) c = POOL[Math.floor(r() * POOL.length)]; sc.camera = c as any; last = c; }
  }
  S.forEach((sc, i) => {
    if (i > 0 && S[i - 1].end - S[i - 1].start >= 2.6 && r() < .22 && fx < Math.ceil(S.length / 4)) { sc.wbFx = 'erase'; fx++; } // goresan 'line' lama terlihat kasar → hanya hapus
    const tx = textOf(plan, sc);
    // latar sketsa sederhana sesuai tempat yang disebut (atau melanjutkan tempat sebelumnya)
    if (!sc.wbSet) { let set: WbSetName | undefined = BG_SET[sc.bg]; if (!set) for (const [re, v] of WB_SET_RULES) if (re.test(tx)) { set = v; break; }
      const OUT = /^(sky|night|sea|beach|space|airport|map|park|street|village)$/;
      if (!set && prev && !OUT.test(prev) && /^(plain|livingroom|kos|bedroom|kitchen|office)$/.test(sc.bg) && r() < .5) set = prev;
      if (set === 'sky' && /(malam|gelap|tengah malam)/i.test(tx)) set = 'night';
      const busy = sc.actors.filter(a => a.kind === 'prop').length >= 3 && !(set && OUT.test(set)); if (set && !busy) sc.wbSet = set; prev = set ?? prev; }
    // benda yang langsung keluar sebelum selesai digambar → tetap tinggal
    for (const a of sc.actors) if (a.kind === 'prop' && a.exitAt != null && a.exitAt < sc.start + 1.6) a.exitAt = undefined;
    // papan tulis: benda digambar di tempatnya (gerak terbang/naik/tenggelam membuat gambar keluar area)
    for (const a of sc.actors) if (a.kind === 'prop' && /^(fly-lr|fly-rl|rise|sink|drop|fly-in-left|fly-in-right|swing-in|spin-in)$/.test(a.anim ?? '')) a.anim = 'float';
    // adegan hanya berisi 1–2 benda → benda diperbesar supaya papan tidak terlihat kosong
    const ps = sc.actors.filter(a => a.kind === 'prop'), pp = sc.actors.filter(a => a.kind === 'person');
    if (!pp.length && ps.length === 1 && !sc.interact && !/^(sky|water|ground)/.test(ps[0].slot)) ps[0].slot = 'center' as any;
    // kata kunci ditulis di atas: benda di baris atas turun ke tengah (selain gelembung pikiran / ikon kecil di atas kepala)
    if (sc.keyword || pickKeyword(tx)) { const used = new Set(sc.actors.map(a => a.slot as string)); const pside = pp.length ? side(pp[0].slot as string) : ''; for (const a of ps) { if (a.name === 'thought' || !/^top/.test(a.slot)) continue; const to = a.slot === 'top' ? (pside === 'C' ? 'mid-right' : pside === 'L' ? 'mid-right' : pside === 'R' ? 'mid-left' : 'mid') : a.slot === 'top-left' ? 'mid-left' : 'mid-right'; if (!used.has(to)) { used.delete(a.slot); a.slot = to as any; used.add(to); } } }
    if (!pp.length && ps.length && ps.length <= 2 && !sc.interact) for (const a of ps) if (!/^(warning|sparkle|heart|question)$/.test(a.name ?? '')) a.size = Math.max(a.size ?? 1, ps.length === 1 ? 1.5 : 1.2);
    // kata kunci tulisan tangan di setiap kalimat (bila Gemini tidak mengisi)
    if (!sc.keyword && tx) { const w = pickKeyword(tx); if (w) sc.keyword = (w.toUpperCase() + (/\?\s*$/.test(tx) ? '?' : /!\s*$/.test(tx) ? '!' : '')).slice(0, 18); }
    // garis penanda kata kunci: lingkari benda yang disebut kata kunci, selain itu panah ke tokoh
    { const kw = (sc.keyword ?? '').toLowerCase().replace(/[?!]/g, ''); const kp = kw ? kw.split(/\s+/).map(w => matchProp(w)).find(m => m && m !== 'question') : undefined;
      const ix = kp ? sc.actors.findIndex(a => a.kind === 'prop' && a.name === kp) : -1;
      sc.wbMark = ix >= 0 ? ix : pp.length ? sc.actors.indexOf(pp[0]) : ps.length === 1 ? sc.actors.indexOf(ps[0]) : -1; }
    // label peran di samping kepala tokoh (sekali per peran)
    for (const [re, name] of ROLE) { if (named.has(name) || !re.test(tx)) continue; const p = sc.actors.find(a => a.kind === 'person' && !a.label && (ROLE_FIT[name] ?? []).includes(a.character ?? 'man')); if (p) { p.label = name; named.add(name); } }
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

// ---------- kinetic: satu tema & satu font untuk seluruh video, ikon hanya bila benar-benar disebut ----------
function enlivenKinetic(plan: Plan, r: R) {
  const S = plan.scenes; if (!S.length) return plan;
  const k0 = S[0].kinetic ?? (S[0].kinetic = {});
  // tema & font: acak per video, menghindari video-video sebelumnya (isian Gemini cenderung sama terus)
  const theme = once('k:theme', ['dark', 'yellow', 'cream', 'blue', 'purple'] as const, r);
  const font = once('k:font', ['bold', 'condensed', 'round', 'marker'] as const, r);
  const hatch = once('k:hatch', [0, 0, 1] as const, r) === 1;
  S.forEach(sc => {
    const k = sc.kinetic ?? (sc.kinetic = {}); k.theme = theme; k.font = font; k.hatch = hatch;
    // ikon: hanya benda yang disebut di kalimat (maks. 2), tanpa ikon umum pengisi
    const icons = (k.icons ?? []).filter(x => matchProp(x)).slice(0, 2);
    if (!icons.length) for (const w of textOf(plan, sc).toLowerCase().split(/[^a-z0-9-]+/)) { if (w.length < 4) continue; const m = matchProp(w); if (m && m !== 'question' && !icons.includes(m)) icons.push(m); if (icons.length >= 1) break; }
    k.icons = icons;
  });
  return plan;
}

// ===================== pekerjaan rumah (tokoh memakai barang) =====================
const BG_HAS: Partial<Record<string, string[]>> = { factory: ['factory', 'open-box', 'package'], gym: ['dumbbell'], shop: ['storefront', 'display-case'], cafe: ['storefront'], 'bus-stop': ['bus'], field: [], salon: ['mirror'], garden: ['rice-plant'], road: ['car'], park: ['tree', 'big-tree'], livingroom: ['sofa', 'window'], bedroom: ['bed', 'window'], kos: ['bed'], kitchen: ['window'], classroom: ['blackboard'], hospital: ['window'] };
const CHORE_RULES: [RegExp, ChoreName][] = [
  [/((begadang|sampai larut|semalaman|tengah malam)[^.]*(belajar|tugas|skripsi|ujian|pr\b)|(belajar|tugas|skripsi|ujian)[^.]*(begadang|sampai larut|semalaman|tengah malam))/i, 'study'],
  [/(begadang|lembur sampai|bekerja sampai larut|kerja sampai (larut|malam|pagi)|terjaga semalaman)/i, 'laptop'],
  [/(mencuci motor|cuci motor|nyuci motor|memandikan motor|mencuci (sepeda motor|kendaraan)|cuci mobil|mencuci mobil)/i, 'washbike'],
  [/(menyuapi|menyuap(kan)?\b|suapi|disuapi|memberi makan (anak|bayi|si kecil|adik|balita)|mpasi|makan bubur bayi)/i, 'feed'],
  [/((menangis|nangis|terisak|tersedu)[^.]{0,30}(kasur|kamar|tempat tidur|bantal|semalaman|sendirian|tersedu)|menangis sampai tertidur|membenamkan wajah)/i, 'cry'],
  [/(menyiram (tanaman|bunga|kebun|pohon)|berkebun|merawat (tanaman|bunga)|menanam (bunga|sayur|pohon|bibit)|di kebun|bercocok tanam)/i, 'garden'],
  [/(menyetir|nyetir|mengemudi|mengendarai mobil|naik mobil|bawa mobil|membawa mobil|berkendara dengan mobil|pakai mobil|mobilnya melaju)/i, 'drive'],
  [/(jogging|joging|lari pagi|lari sore|berlari pagi|berlari keliling|olahraga lari|lari keliling|marathon|maraton)/i, 'jog'],
  [/(\blaptop\b|mengetik|di depan komputer|bekerja dari rumah|kerja dari rumah|\bwfh\b|mengerjakan laporan|lembur di|mengirim email|membalas email)/i, 'laptop'],
  [/(main (hp|ponsel|handphone|gawai|gadget)|bermain (hp|ponsel|handphone|gawai|gadget)|scroll|menggulir|media sosial|\bmedsos\b|tiktok|instagram|menatap (layar )?(hp|ponsel)|melihat (hp|ponsel)|sibuk dengan (hp|ponsel)|memegang (hp|ponsel)|chatting|berkirim pesan|membuka (hp|ponsel))/i, 'phone'],
  [/(sikat gigi|menyikat gigi|gosok gigi|menggosok gigi)/i, 'brush'],
  [/(\bmandi\b|keramas|mandi pagi|mandi sore)/i, 'shower'],
  [/(\bsalat\b|\bsholat\b|\bshalat\b|berdoa|berdo'a|beribadah|bersujud|mengaji)/i, 'pray'],
  [/(naik motor|mengendarai motor|mengendarai sepeda motor|bermotor|membonceng|dibonceng|ngojek|ojek online|pakai motor)/i, 'ride'],
  [/(\bkasir\b|bayar di kasir|membayar belanja|antre di kasir|antri di kasir|di meja kasir|struk belanja)/i, 'checkout'],
  [/(mencuci piring|cuci piring|nyuci piring|mencuci gelas|cuci gelas)/i, 'dishes'],
  [/(mencuci (baju|pakaian)|nyuci (baju|pakaian)|cuci baju|mesin cuci|cucian kotor)/i, 'washer'],
  [/(menjemur|jemuran|\bjemur\b|dijemur)/i, 'hang'],
  [/(menyetrika|nyetrika|setrika|disetrika)/i, 'iron'],
  [/(mengepel|ngepel|\bdipel\b|pel lantai)/i, 'mop'],
  [/(menyapu|nyapu|\bsapu\b|disapu|bersih-bersih rumah|membersihkan rumah|membersihkan lantai)/i, 'sweep'],
  [/(memasak|\bmasak\b|menggoreng|menumis|dimasak|masakan|di dapur|menyiapkan makan)/i, 'cook'],
  [/(menonton (tv|televisi|sinetron|film|berita)|nonton (tv|televisi|sinetron|film|berita)|di depan (tv|televisi)|rebahan di sofa|santai di sofa|duduk di sofa)/i, 'tv'],
  [/(\bmakan (siang|malam|pagi|bersama|nasi|di meja)|sedang makan|sarapan|menyantap|\bmakan\b)/i, 'eat'],
  [/(belajar|mengerjakan (pr|tugas|soal)|membaca buku|menulis di buku|\bmencatat\b|les privat)/i, 'study'],
  [/(\btidur\b|tertidur|terlelap|rebahan di kasur|berbaring di kasur|istirahat malam)/i, 'sleep'],
];
CHORE_RULES.push([/(menelepon|menelpon|\btelepon\b|ditelepon|nelpon|mengangkat telepon|panggilan telepon)/i, 'call']);
/** latar yang cocok untuk tiap kegiatan (pertama = pengganti bila latar sekarang tidak cocok) */
const CHORE_BG: Partial<Record<ChoreName, BgName[]>> = {
  jog: ['park', 'road', 'city-day', 'village', 'gang', 'forest', 'beach', 'sawah', 'field'], drive: ['road', 'city-day', 'city-night', 'gang', 'village', 'sawah', 'mountain'], garden: ['garden', 'park', 'village', 'sawah', 'forest', 'gang'],
  washbike: ['gang', 'village', 'kos'], cry: ['bedroom', 'kos'], feed: ['kitchen', 'livingroom', 'kos'], laptop: ['office', 'bedroom', 'livingroom', 'kos', 'classroom'], phone: [],
  ride: ['gang', 'road', 'city-day', 'city-night', 'gang-night', 'village', 'pangkalan-ojek', 'sawah'], cook: ['kitchen', 'kos', 'warung'], dishes: ['kitchen', 'kos', 'warung'], washer: ['kitchen', 'kos'],
  shower: ['plain'], brush: ['plain', 'bedroom', 'kos'], tv: ['livingroom', 'kos'], sleep: ['bedroom', 'kos'], study: ['bedroom', 'classroom', 'kos', 'sekolah', 'livingroom', 'office'],
  sweep: ['livingroom', 'kitchen', 'bedroom', 'kos', 'office', 'warung', 'classroom', 'sekolah', 'masjid', 'gang', 'village'], mop: ['livingroom', 'kitchen', 'bedroom', 'kos', 'office', 'warung', 'classroom', 'hospital'],
  iron: ['livingroom', 'bedroom', 'kos', 'kitchen'], hang: ['village', 'gang', 'kos', 'plain'], checkout: ['market', 'warung'], pray: ['masjid', 'bedroom', 'livingroom', 'kos'], eat: ['kitchen', 'livingroom', 'warung', 'kos'],
};
/** "memberi makan ayam", "dimakan", "makanan" bukan tokoh yang sedang makan */
const NOT_EAT = /((mem)?beri(kan)?|kasih|memberikan|mencari|cari) (makan|pakan)|\bdimakan\b|dimakan(nya)?\b/i;
const CALL_RE = CHORE_RULES.find(([, c]) => c === 'call')![0];
const RIDE_RE = CHORE_RULES.find(([, c]) => c === 'ride')![0];
const NO_SLEEP = /(tidak bisa tidur|tak bisa tidur|gak bisa tidur|susah tidur|sulit tidur|insomnia|begadang|kurang tidur|bangun tidur|terbangun|sebelum tidur|jam tidur|pola tidur|waktu tidur|kamar tidur|bangun)/i;
const CHORE_SFX: Partial<Record<ChoreName, string>> = { sweep: 'sweep', mop: 'water', cook: 'sizzle', iron: 'steam', tv: 'tv', sleep: 'snore', hang: 'whoosh-soft', washer: 'washer', dishes: 'water', eat: 'crunch', brush: 'brush', shower: 'water', study: 'page', ride: 'motor', checkout: 'beep', call: 'ring', jog: 'whoosh-soft', drive: 'motor', garden: 'water', washbike: 'water', laptop: 'typing', phone: 'notification', feed: 'pop' };
function autoChores(plan: Plan, r: R) {
  let n = 0; const max = plan.scenes.length; let prev: ChoreName | undefined;
  plan.scenes.forEach(sc => {
    if (n >= max || sc.stage || sc.interact || (sc.set && sc.set.from !== sc.set.to)) return; const tx = textOf(plan, sc); if (sc.end - sc.start < 1.8) return;
    let ch: ChoreName | undefined; for (const [re, c] of CHORE_RULES) if (re.test(tx)) { if (c === 'sleep' && NO_SLEEP.test(tx)) continue; if (c === 'phone' && CALL_RE.test(tx)) continue; if (c === 'eat' && NOT_EAT.test(tx)) continue; ch = c; break; }
    if (!ch) return;
    const ps = sc.actors.filter(a => a.kind === 'person'); const okP = (a: Actor) => !a.carry && !['baby', 'toddler', 'ghost'].includes(a.character ?? '') && (a.shot ?? 'full') !== 'close';
    const subj = subjectOf(plan, sc); const p = subj && okP(subj) ? subj : ps.find(a => !a.carry && !['baby', 'toddler', 'ghost'].includes(a.character ?? '') && (a.shot ?? 'full') !== 'close'); if (!p || p.chore) return;
    const okBg = CHORE_BG[ch]; if (okBg?.length && !okBg.includes(sc.bg)) sc.bg = okBg[0];
    p.chore = ch; p.shot = 'full'; p.holds = undefined; p.pose = 'idle'; p.events = (p.events ?? []).filter(e => !e.pose); p.emote = ch === 'sleep' || ch === 'cry' ? undefined : p.emote; if (ch === 'sleep') p.expr = 'sleepy'; if (ch === 'cry') p.expr = 'sad';
    if (ch === 'feed') sc.actors = sc.actors.filter(a => a === p || a.kind === 'prop' || !['toddler', 'baby', 'kid'].includes(a.character ?? ''));
    if (p.anim && p.anim !== 'none' && p.anim !== 'pop' && !String(p.anim).startsWith('walk-in')) p.anim = 'none';
    // perabot pekerjaan ini sudah digambar → buang benda kembarannya; tokoh di kiri bila perabot di depannya
    const dup = CHORE_PROPS[ch]; sc.actors = sc.actors.filter(a => a.kind !== 'prop' || !dup.includes(a.name ?? ''));
    if (ch === 'sleep' || ch === 'cry') { p.slot = 'center'; p.flip = r() < .5; p.size = Math.min(p.size ?? 1, .9); for (const q of ps) if (q !== p) q.slot = q.slot === 'left' ? 'left' : 'right'; }
    else if (CHORE_WIDE.has(ch)) { p.slot = 'left'; p.flip = false; p.size = Math.min(p.size ?? 1, .85);
      sc.actors = sc.actors.filter(a => a === p || a.kind === 'person' || a.slot.startsWith('top') || side(a.slot) === 'L');
      for (const q of ps) if (q !== p) { q.slot = 'right'; q.size = Math.min(q.size ?? 1, .8); } }
    if ((ch === 'tv' && /livingroom|kos/.test(sc.bg)) || ((ch === 'sleep' || ch === 'cry') && /bedroom|kos/.test(sc.bg)) || ((ch === 'tv' && sc.wbSet === 'home') || ((ch === 'sleep' || ch === 'cry') && sc.wbSet === 'bedroom') || (/cook|dishes|washer|iron/.test(ch) && sc.wbSet === 'kitchen'))) sc.bare = true;
    if (ch === 'shower') delete sc.wbSet; else if (ch === 'ride' && sc.wbSet) sc.wbSet = 'street'; // kamar mandi / jalan raya
    // kamera ikut aksi (mendekat ke wajan / wajah / setrika) bila adegan cukup panjang
    if (sc.end - sc.start >= 2.8 && sc.camera !== 'pan-left' && sc.camera !== 'pan-right' && (sc.camera !== 'tilt-up' || r() < .7)) sc.camera = 'action';
    else if (sc.camera === 'orbit' || sc.camera === 'zoom-fast') sc.camera = 'dolly-in';
    plan.sfx = plan.sfx ?? []; const t0 = sc.start + .4;
    // suara khas pekerjaan ini, diulang tiap ±2,4 dtk selama adegan
    const nm = CHORE_SFX[ch]; if (nm) for (let tt = t0; tt < sc.end - .8; tt += ch === 'checkout' ? 1.1 : 2.4) { plan.sfx.push({ t: +tt.toFixed(2), name: nm as any, gain: tt === t0 ? .55 : .4 }); if (ch === 'call') break; }
    prev = ch; n++;
  });
}

// ===================== satu kalimat dua kegiatan → dua adegan =====================
const JOIN_RE = /(,\s*(lalu|kemudian|setelah itu|sesudah itu|lantas|terus|dan)\b|\b(lalu|kemudian|setelah itu|sesudah itu|lantas|selanjutnya|sebelum|sesudah|setelahnya)\b|,\s*(dan\s+)?|\bdan\b)/gi;
function activitiesIn(tx: string): { pos: number; end: number; k: string }[] {
  const out: { pos: number; end: number; k: string }[] = [];
  for (const [re, c] of CHORE_RULES) { const m = tx.match(re); if (!m || m.index == null) continue; if (c === 'sleep' && NO_SLEEP.test(tx)) continue; if (c === 'phone' && CALL_RE.test(tx)) continue; if (c === 'eat' && NOT_EAT.test(tx)) continue; if (!out.some(o => o.k === c)) out.push({ pos: m.index, end: m.index + m[0].length, k: c }); }
  for (const [re, k] of [[EXIT_RE, 'exit'], [ENTER_RE, 'enter']] as const) { const m = tx.match(re); if (m && m.index != null) out.push({ pos: m.index, end: m.index + m[0].length, k }); }
  // kegiatan yang bertumpuk di kata yang sama (mis. "mandi" di dalam "memandikan") → ambil yang pertama
  out.sort((a, b) => a.pos - b.pos); let r = out.filter((o, i) => !out.slice(0, i).some(q => o.pos < q.end));
  // "mandi lalu berangkat kerja naik motor": berangkat + motor cukup jadi satu adegan naik motor
  if (r.length >= 3 && r.some(o => o.k === 'ride')) r = r.filter(o => o.k !== 'exit');
  return r;
}
function splitActivities(plan: Plan) { for (let k = 0; k < 2; k++) splitOnce(plan); }
function splitOnce(plan: Plan) {
  const out: Scene[] = [];
  for (const sc of plan.scenes) {
    const tx = textOf(plan, sc), dur = sc.end - sc.start; const acts = activitiesIn(tx);
    if (sc.interact || dur < 4.2 || acts.length < 2 || /\bsambil\b/i.test(tx.slice(acts[0].pos, acts[1].end))) { out.push(sc); continue; }
    const a = acts[0], b = acts[1]; const mid = tx.slice(a.end, b.pos);
    if (a.k === 'exit' && b.k === 'enter' || a.k === 'enter' && b.k === 'exit') { out.push(sc); continue; }
    // titik potong: kata sambung di antara dua kegiatan, atau awal kegiatan kedua (mundur ke awal kata kerja)
    let cut = b.pos; JOIN_RE.lastIndex = 0; let m: RegExpExecArray | null; while ((m = JOIN_RE.exec(mid))) cut = a.end + m.index;
    const pre = tx.slice(Math.max(a.end, cut - 30), cut).match(/\b(dia|ia|mereka|lalu|ia pun|segera|langsung)\s*$/i); if (pre && cut === b.pos) cut -= pre[0].length;
    const tcut = +(sc.start + dur * Math.min(.75, Math.max(.25, cut / tx.length))).toFixed(2);
    if (tcut - sc.start < 2 || sc.end - tcut < 2) { out.push(sc); continue; }
    const t1 = tx.slice(0, cut).replace(/[,\s]+$/, '').trim(), t2 = tx.slice(cut).replace(/^[,\s]*(lalu|kemudian|setelah itu|sesudah itu|lantas|terus|dan|selanjutnya)?[,\s]*/i, '').trim();
    const A: Scene = JSON.parse(JSON.stringify(sc)), B: Scene = JSON.parse(JSON.stringify(sc));
    (A as any).split = (B as any).split = true;
    A.end = tcut; A.text = t1; A.transitionOut = 'cut'; B.start = tcut; B.text = t2.charAt(0).toUpperCase() + t2.slice(1);
    for (const P of [A, B]) {
      delete P.stage; delete P.stage2; delete P.set;
      if (P.keyword && !P.text!.toLowerCase().includes(P.keyword.toLowerCase())) { delete P.keyword; delete P.keywordAt; }
      for (const x of P.actors) {
        if (x.enterAt != null && (x.enterAt < P.start || x.enterAt > P.end - 1)) delete x.enterAt; if (x.exitAt != null && (x.exitAt <= P.start + 1 || x.exitAt > P.end)) delete x.exitAt;
        if (x.events) x.events = x.events.filter(e => e.t >= P.start && e.t < P.end); if (x.emoteAt != null && (x.emoteAt < P.start || x.emoteAt >= P.end)) delete x.emoteAt;
      }
      if (P.cameraAt != null && (P.cameraAt < P.start || P.cameraAt >= P.end)) delete P.cameraAt;
    }
    delete B.crowd; out.push(A, B);
  }
  plan.scenes.splice(0, plan.scenes.length, ...out);
}

// ===================== adegan interaktif otomatis =====================
function autoInteractPlan(plan: Plan) {
  const S = plan.scenes;
  autoInteract(S, i => textOf(plan, S[i]));
  const IS = S.filter(sc => sc.interact); if (!IS.length) return;
  plan.sfx = (plan.sfx ?? []).filter(e => !IS.some(sc => e.t >= sc.start && e.t < sc.end));
  for (const sc of IS) plan.sfx.push(...interactSfx(sc));
}

// ===================== tokoh (flat): usia, gendongan, efek ekspresi =====================
const YOUNG_RE = /(suami|istri|pasangan|pengantin|menikah|pernikahan|rumah tangga|parenting|pola asuh|orang tua baru|ayah muda|ibu muda|mama muda|papa muda|bayi|balita|anak pertama|si kecil|pacar|pacaran|mahasiswa|kuliah|kampus|anak muda|remaja|gen ?z|milenial|fresh graduate|lulusan baru|kerja pertama|first jobber|anak kos)/i;
const BABY_RE = /(bayi|newborn|menyusui|\basi\b|menimang|bayinya|si bayi)/i;
const CARRY_KID_RE = /(menggendong|gendong|digendong|memangku)\s+(anak|balita|si kecil|adik|putra|putri)/i;
const TODDLER_RE = /(balita|si kecil|batita|anak kecil|anak usia \d|anaknya yang masih kecil)/i;
const WITH_ALL_RE = /(mereka|keduanya|semua|bersama|pasangan|suami istri|orang tua)/i;
function flatPeople(plan: Plan, r: R) {
  const S = plan.scenes; const all = S.map(sc => textOf(plan, sc)).join(' ');
  const young = YOUNG_RE.test(all) && !/(kakek|nenek|lansia|pensiun|orang tua kita yang sudah)/i.test(all);
  const swap: Partial<Record<CharacterName, CharacterName>> = { man: 'youngman', woman: 'youngwoman' };
  let emotes = 0; const maxEm = Math.max(2, Math.ceil(S.length * .6));
  S.forEach(sc => {
    if (sc.interact) return; const tx = textOf(plan, sc); const ps = sc.actors.filter(a => a.kind === 'person');
    if (young) for (const p of ps) if (p.character && swap[p.character] && p.look?.hair !== 'elder' && !p.look?.beard) p.character = swap[p.character];
    const lead = ps[0];
    // gendong bayi / balita
    if (lead && !lead.chore && (lead.shot ?? 'full') !== 'close' && !lead.carry && !['baby', 'toddler', 'kid', 'ghost'].includes(lead.character ?? '') && !sc.stage) {
      if (CARRY_KID_RE.test(tx)) lead.carry = 'toddler';
      else if (BABY_RE.test(tx) && !ps.some(a => a.character === 'baby')) lead.carry = 'baby';
      if (lead.carry) { lead.holds = undefined; lead.events = (lead.events ?? []).filter(e => !e.pose); lead.pose = 'idle'; if (lead.expr === 'neutral' || !lead.expr) lead.expr = 'happy'; }
      else if (TODDLER_RE.test(tx) && ps.length === 1 && !ps.some(a => a.character === 'toddler' || a.character === 'kid')) {
        const side = lead.slot.includes('left') ? 'right' : lead.slot.includes('right') ? 'left' : (r() < .5 ? 'left' : 'right');
        if (lead.slot === 'center') lead.slot = side === 'left' ? 'right' : 'left';
        sc.actors.push({ kind: 'person', character: 'toddler', slot: side, pose: 'wave', expr: 'happy', flip: side === 'right', anim: 'pop', enterAt: sc.start + .5 });
      }
    }
    // efek ekspresi di kepala
    if (!lead || emotes >= maxEm) return; const em = emoteFor(tx, r); if (!em) return;
    const at = +(Math.max(lead.enterAt ?? sc.start, sc.start) + .5).toFixed(2); if (at > sc.end - .8) return;
    const EP: Partial<Record<string, PoseName>> = { cry: 'sad', gloom: 'sad', sweat: 'scared', question: 'think', idea: 'point', shock: 'shock', sparkle: 'cheer', dizzy: 'facepalm' };
    const give = (p: Actor) => { if (p.emote || p.character === 'ghost' || p.chore) return; p.emote = em; p.emoteAt = at; p.expr = EMOTE_EXPR[em] as ExprName;
      if (p.carry || (p.shot ?? 'full') === 'close') { p.events = (p.events ?? []).map(e => ({ ...e, expr: undefined })); return; }
      const pz = EP[em]; p.pose = (p.events ?? []).length && !pz ? p.pose : 'idle'; p.events = pz ? [{ t: at, pose: pz }] : []; };
    give(lead); emotes++;
    if (WITH_ALL_RE.test(tx)) ps.slice(1).forEach(give);
    if (sc.crowd && (WITH_ALL_RE.test(tx) || r() < .5)) sc.crowd.emote = em;
  });
}

// ===================== tokoh konsisten (cast lock) =====================
const NAME_STOP = new Set(('Dia Ia Mereka Kita Kami Saya Aku Anda Kamu Lalu Kemudian Setelah Saat Ketika Tapi Tetapi Namun Di Ke Dari Pagi Siang Sore Malam Hari Minggu Senin Selasa Rabu Kamis Jumat Sabtu ' +
  'Indonesia Allah Tuhan Ini Itu Akhirnya Sementara Sambil Hingga Sampai Karena Jika Kalau Bahkan Padahal Begitu Sejak Selama Sebelum Sesudah Waktu Suatu Seorang Sang Dan Atau Juga Yang Untuk Dengan ' +
  'Pada Tak Tidak Bukan Ada Semua Setiap Banyak Para Kini Sekarang Besok Kemarin Nah Ya Oh Wah Apa Siapa Mengapa Kenapa Bagaimana Kapan Dimana Mana Jadi Maka Agar Supaya Lebih Paling Sangat Terus Lagi ' +
  'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember Rp Bersama Tiba Pertama Kedua Ketiga Dulu Dahulu Konon Menurut Sebab Meski Walau Walaupun Biasanya Sering Selalu ' +
  'Mari Ayo Coba Bayangkan Lihat Ternyata Rupanya Memang Hanya Cuma Masih Sudah Belum Pernah Mungkin Tentu Pasti Sebenarnya Misalnya Contohnya Sedangkan Selain Tanpa Bila Apabila Kau Engkau Beliau').split(' '));
const NAME_RE = /\b(?:(?:Pak|Bu|Mas|Mbak|Kak|Bang|Om|Tante|Mbah|Bu\.|Pak\.)\s+)?[A-Z][a-z]{2,}\b/g;
const ROLE_KEY: [RegExp, string][] = [[/\bsuami(nya)?\b/i, '@suami'], [/\bistri(nya)?\b/i, '@istri'], [/\b(ayah|bapak)(nya)?\b/i, '@ayah'], [/\b(ibu|mama|bunda)(nya)?\b(?!\s+[A-Z])/i, '@ibu'], [/\b(nenek)\b/i, '@nenek'], [/\b(kakek)\b/i, '@kakek'], [/\b(bos|atasan)\b/i, '@bos'], [/\b(raja|prabu|sang prabu|baginda)\b/i, '@raja'], [/\b(ratu|permaisuri|putri)\b/i, '@ratu'],
  [/\bpolisi(nya)?\b/i, '@polisi'], [/\b(tentara|prajurit|serdadu|TNI)\b/i, '@tentara'], [/\b(petani|pak tani)\b/i, '@petani'], [/\b(ojol|ojek online|driver ojek|pengemudi ojek|abang ojek)\b/i, '@ojol'],
  [/\b(perawat|suster)\b/i, '@perawat'], [/\b(koki|chef|juru masak)\b/i, '@koki'], [/\b(tukang|kuli bangunan|pekerja bangunan|mandor)\b/i, '@tukang'], [/\b(satpam|security|penjaga keamanan)\b/i, '@satpam'],
  [/\b(ustaz|ustadz|ustad|kiai|kyai|pak haji)\b/i, '@ustaz'], [/\bguru(nya)?\b(?!\s+besar)/i, '@guru'], [/\bnelayan\b/i, '@nelayan'], [/\bpilot\b/i, '@pilot'], [/\b(pemadam|damkar)\b/i, '@damkar']];
/** seragam profesi: dipakai tokoh yang dikenali sebagai peran itu (bindCast), menimpa penampilan acak */
const JOB_LOOK: Record<string, Look> = {
  '@polisi': { hat: 'police', outfit: 'shirt', top: '#8A6E45', bottom: '#5C4A30' },
  '@tentara': { hat: 'army', outfit: 'shirt', top: '#5E7346', bottom: '#4A5A36' },
  '@petani': { hat: 'caping', outfit: 'shirt', top: '#E2D2B0', bottom: '#5A4A3A' },
  '@ojol': { hat: 'helmet', outfit: 'hoodie', top: '#2FA84F', bottom: '#3C406F' },
  '@perawat': { hat: 'nurse', outfit: 'shirt', top: '#F4F4F8', bottom: '#F4F4F8' },
  '@koki': { hat: 'chef', outfit: 'labcoat', top: '#F7F6F1', bottom: '#3C3F4F' },
  '@tukang': { hat: 'hardhat', outfit: 'tshirt', top: '#F7A65B', bottom: '#4A4F8C' },
  '@satpam': { hat: 'police', hatColor: '#2B2E4A', outfit: 'shirt', top: '#E8E8EE', bottom: '#2B2E4A' },
  '@ustaz': { hat: 'peci', outfit: 'shirt', top: '#F4F4F8', bottom: '#5A4A6E' },
  '@guru': { outfit: 'shirt', top: '#C8B68A', bottom: '#5C4A30', glasses: true },
  '@nelayan': { hat: 'caping', hatColor: '#C9A45A', outfit: 'tshirt', top: '#6FB7E8', bottom: '#5A4A3A' },
  '@pilot': { hat: 'police', hatColor: '#2B2E4A', outfit: 'suit', top: '#F4F4F8', bottom: '#2B2E4A' },
  '@damkar': { hat: 'hardhat', hatColor: '#E8483B', outfit: 'shirt', top: '#C4573F', bottom: '#3C3F4F' },
};
const GROUP: Partial<Record<CharacterName, string>> = { man: 'm', youngman: 'm', businessman: 'm', king: 'k', warrior: 'w', woman: 'f', youngwoman: 'f', kid: 'c', toddler: 'c' };
const ROLE_CHAR: Record<string, CharacterName> = { '@raja': 'king' };
const ROLE_GROUP: Record<string, string> = { '@raja': 'm', '@ratu': 'f', '@suami': 'm', '@ayah': 'm', '@kakek': 'm', '@istri': 'f', '@ibu': 'f', '@nenek': 'f' };
const ALT_TOPS = ['#F28C8C', '#7CC6A4', '#F5B85C', '#B79CF2', '#6FB7E8', '#E89AC7'];
function namesIn(tx: string): string[] {
  const out: { k: string; pos: number }[] = [];
  for (const m of tx.matchAll(NAME_RE)) {
    const w = m[0].replace(/\.$/, ''), last = w.split(/\s+/).pop()!; const pos = m.index ?? 0;
    if (NAME_STOP.has(last) || findPlace(last)) continue;
    out.push({ k: last, pos });
  }
  for (const [re, k] of ROLE_KEY) { const m = tx.match(re); if (m) out.push({ k, pos: m.index ?? 0 }); }
  return Array.from(new Set(out.sort((a, b) => a.pos - b.pos).map(o => o.k)));
}
function castLook(a: Actor): Look | undefined { if (!a.look) return undefined; const { carry, baby, scale, ...rest } = a.look as any; return Object.keys(rest).length ? rest : undefined; }
type Who = Actor & { who?: string };
function castKeys(plan: Plan): (sc: Scene) => string[] {
  const texts = plan.scenes.map(sc => textOf(plan, sc).trim().replace(/[^.!?]$/, '$&.')); const all = texts.join(' ');
  // nama di awal kalimat dianggap nama hanya bila juga muncul di tengah kalimat atau ≥2 kali
  const midCap = new Set(texts.flatMap(t => Array.from(t.matchAll(/[a-z,]\s+((?:Pak|Bu|Mas|Mbak|Kak|Bang)\s+)?([A-Z][a-z]{2,})/g)).map(m => m[2])));
  const freq = (k: string) => (all.match(new RegExp('\\b' + k + '\\b', 'g')) ?? []).length;
  const real = (k: string) => k.startsWith('@') || midCap.has(k) || freq(k) >= 2;
  return sc => namesIn(textOf(plan, sc)).filter(real);
}
/** tahap awal: tandai tokoh mana yang bernama siapa (who) — dipakai autoChores memilih pelaku */
function bindCast(plan: Plan) {
  const keys = castKeys(plan); const first = new Map<string, CharacterName>();
  for (const sc of plan.scenes) {
    const split = (sc as any).split; delete (sc as any).split;
    if (sc.interact) continue; const ps = sc.actors.filter(a => a.kind === 'person' && a.character && a.character !== 'baby' && a.character !== 'ghost') as Who[]; if (!ps.length) continue;
    const used = new Set<Actor>();
    for (const k of keys(sc)) {
      const free = ps.filter(a => !used.has(a) && !a.who); if (!free.length) break; const c0 = first.get(k), g = c0 ? GROUP[c0] : ROLE_GROUP[k];
      const p = (c0 && free.find(a => a.character === c0)) || (ROLE_CHAR[k] && free.find(a => a.character === ROLE_CHAR[k])) || free.find(a => g && GROUP[a.character!] === g) || (!g && !c0 ? free[0] : undefined); if (!p) continue;
      p.who = k; used.add(p); if (!first.has(k)) first.set(k, p.character!);
    }
    // potongan kalimat: tokoh lain yang tidak disebut tidak ikut tampil
    if (split) { if (used.size && !WITH_ALL_RE.test(textOf(plan, sc))) sc.actors = sc.actors.filter(a => a.kind !== 'person' || used.has(a) || ['baby', 'toddler', 'kid'].includes(a.character ?? '')); }
  }
}
/** pelaku utama kalimat: tokoh yang namanya disebut paling awal */
function subjectOf(plan: Plan, sc: Scene): Actor | undefined {
  const ws = (sc.actors as Who[]).filter(a => a.who); if (!ws.length) return; const tx = textOf(plan, sc);
  let best: Actor | undefined, pos = 1e9; for (const a of ws) { const i = a.who!.startsWith('@') ? (ROLE_KEY.find(([, k]) => k === a.who)?.[0].exec(tx)?.index ?? -1) : tx.indexOf(a.who!); if (i >= 0 && i < pos) { pos = i; best = a; } }
  return best;
}
/** penampilan acak per video (rambut, warna rambut/kerudung, kulit, baju) — menghindari pilihan video-video sebelumnya */
const V_TOPS = ['#7EA8F3', '#F59C8E', '#F28C8C', '#7CC6A4', '#F5B85C', '#B79CF2', '#6FB7E8', '#E89AC7', '#FFD97A', '#5FB0B4', '#F7A65B', '#9FD8BA'];
const V_BOTS = ['#4A4F8C', '#3F6C8C', '#5E64A3', '#3C406F', '#6B5A4A', '#2F5D6E', '#5A4A6E', '#8E8A3E'];
const V_HAIRC = ['#2B2238', '#3B2E4A', '#5A3E5E', '#3A2A26', '#6B3F2E', '#4A3426'];
const V_HIJAB = ['#9FD8BA', '#F7C1DE', '#BFE3F5', '#F5B85C', '#B79CF2', '#E8E3D6', '#7CC6A4', '#F28C8C', '#6FB7E8'];
const V_SUIT = ['#4A4F8C', '#3C3F4F', '#5B4A6E', '#2F5D6E', '#6B5A4A', '#3C406F'];
const V_SKIN = ['light', 'tan', 'tan', 'dark'] as const;
const V_HAIR: Partial<Record<CharacterName, Look['hair'][]>> = {
  man: ['tousled', 'short', 'quiff', 'cap', 'short'], youngman: ['quiff', 'tousled', 'short', 'cap'],
  woman: ['bun', 'long', 'ponytail', 'hijab', 'hijab', 'bob', 'wavy'], youngwoman: ['wavy', 'long', 'ponytail', 'hijab', 'bob'],
  kid: ['short', 'tousled'], doctor: ['ponytail', 'short', 'hijab', 'bun'], businessman: ['short', 'tousled', 'quiff'],
};
const V_OUT: Partial<Record<CharacterName, Look['outfit'][]>> = {
  man: ['sweater', 'shirt', 'tshirt', 'hoodie'], youngman: ['tshirt', 'hoodie', 'shirt'], woman: ['sweater', 'shirt', 'dress', 'tshirt'], youngwoman: ['hoodie', 'tshirt', 'dress', 'sweater'],
};
const DRESS_RE = /\b(baju|kemeja|kaos|gamis|jaket|hoodie|kerudung|jilbab|hijab|rok|celana|seragam|gaun)\s+(berwarna\s+|warna\s+)?(merah|biru|hijau|kuning|hitam|putih|ungu|pink|merah muda|oranye|jingga|cokelat|coklat|abu|krem|emas)/i;
const VARY_STYLES = new Set(['flat', 'stickman', 'papercut', 'whiteboard']);
export function varyLook(c: CharacterName, r: R): Look {
  if (c === 'ghost' || c === 'king' || c === 'warrior') return {};
  const L: Look = {}; const h = V_HAIR[c]; const o = V_OUT[c];
  if (h) L.hair = fresh('look:hair:' + c, h as string[], r) as Look['hair'];
  const hijab = (L.hair ?? PRESETS[c]?.hair) === 'hijab';
  if (c !== 'elder') L.hairColor = hijab ? fresh('look:hijab', V_HIJAB, r) : fresh('look:hairc', V_HAIRC, r);
  if (c !== 'baby' && c !== 'toddler') L.skin = fresh('look:skin', V_SKIN, r);
  if (o) L.outfit = fresh('look:out:' + c, o as string[], r) as Look['outfit'];
  if (c === 'businessman') { L.top = fresh('look:suit', V_SUIT, r); L.bottom = L.top; }
  else if (c !== 'doctor') { L.top = fresh('look:top', V_TOPS, r); if (c !== 'baby' && c !== 'toddler') L.bottom = fresh('look:bot', V_BOTS, r); else L.bottom = L.top; }
  return L;
}
/** tahap akhir: nama sama → tokoh & penampilan sama; dua nama berbeda bertokoh sama → warna baju dibedakan */
function castLock(plan: Plan, style: string, r: R) {
  const V = VARY_STYLES.has(style);
  const dressed = DRESS_RE.test(plan.scenes.map(sc => sc.text ?? '').join(' ')); // naskah menyebut warna pakaian → warna isian Gemini dipakai
  // isian Gemini menentukan bentuk (rambut, pakaian, kacamata…); warna baju & kulit diacak per video (warna Gemini cenderung sama terus)
  const vl = (c: CharacterName, given?: Look, key?: string) => { if (!V) return given; const v = keep('look:' + (key ?? '~' + c), () => varyLook(c, r));
    const m: Look = { ...v, ...(given ?? {}) }; if (dressed) return m; if (v.top) m.top = v.top; if (v.bottom) m.bottom = v.bottom; if (v.skin) m.skin = v.skin; if (v.hairColor && !given?.hair) m.hairColor = v.hairColor; return m; };
  const cast = new Map<string, { character: CharacterName; look?: Look }>(); const canon = new Map<CharacterName, Look>();
  const canonOf = (c: CharacterName) => { if (!canon.has(c)) { const l = vl(c); if (l) canon.set(c, l); } return canon.get(c); };
  const sig = (c: CharacterName, l?: Look) => c + '|' + (l?.top ?? PRESETS[c]?.top ?? '') + '|' + (l?.hair ?? '');
  const wear = (p: Actor, look?: Look) => { p.look = look || p.look?.carry ? { ...(look ?? {}), ...(p.look?.carry ? { carry: p.look.carry } : {}) } : undefined; };
  for (const sc of plan.scenes) for (const p of sc.actors as Who[]) {
    if (p.kind !== 'person' || !p.who || cast.has(p.who)) continue;
    const given = castLook(p); let look = given || V ? vl(p.character!, given, p.who + ':' + p.character) : canon.get(p.character!);
    if ([...cast.values()].some(v => sig(v.character, v.look) === sig(p.character!, look))) {
      const usedTops = new Set([...cast.values()].filter(v => v.character === p.character).map(v => v.look?.top ?? PRESETS[v.character]?.top));
      look = { ...(look ?? {}), top: ALT_TOPS.find(c => !usedTops.has(c)) ?? ALT_TOPS[0] };
    }
    const job = JOB_LOOK[p.who]; if (job) { const hh = look?.hair === 'hijab' || p.character === 'villager'; look = { ...(look ?? {}), ...job, ...(hh && job.hat !== 'nurse' && job.hat !== 'caping' ? { hat: undefined } : {}) }; if (job.hat && !hh && (look.hair === 'bun' || look.hair === 'tousled' || look.hair === 'quiff')) look.hair = 'short'; cast.set(p.who, { character: p.character!, look }); continue; }
    cast.set(p.who, { character: p.character!, look }); if (look && !canon.has(p.character!)) canon.set(p.character!, look);
  }
  for (const sc of plan.scenes) {
    const ps = sc.actors.filter(a => a.kind === 'person' && a.character && a.character !== 'baby' && a.character !== 'ghost') as Who[];
    for (const p of ps) if (p.who) { const c = cast.get(p.who)!; p.character = c.character; wear(p, c.look); }
    // tokoh tanpa nama sejenis dengan tepat satu tokoh bernama yang tidak ada di adegan → dia orangnya
    for (const p of ps) {
      if (p.who) continue; const g = GROUP[p.character!];
      const cand = [...cast.entries()].filter(([k, v]) => !JOB_LOOK[k] && (v.character === p.character || (g && GROUP[v.character] === g)) && !ps.some(q => q.who === k));
      if (cand.length === 1 && ps.filter(q => !q.who && GROUP[q.character!] === g).length === 1) { p.who = cand[0][0]; p.character = cand[0][1].character; wear(p, cand[0][1].look); }
    }
    // tokoh tanpa nama lainnya: penampilan acak per video, sama untuk tokoh sejenis di semua adegan
    if (V) for (const p of sc.actors as Who[]) if (p.kind === 'person' && p.character && !p.who) { const cl = canonOf(p.character as CharacterName); if (cl) p.look = { ...(p.look ?? {}), ...cl, ...(castLook(p) ?? {}) }; }
  }
  for (const sc of plan.scenes) for (const a of sc.actors as Who[]) delete a.who;
}

// ===================== laporan adegan bermasalah (ditampilkan di UI) =====================
export interface SceneIssue { i: number; start: number; level: 'warn' | 'info'; msg: string; }
const ACTION_WORDS = /(berlari|lari|memasak|makan|tidur|menangis|membeli|belanja|menulis|membaca|bekerja|mengetik|menyapu|mencuci|menyetir|naik|masuk|keluar|memberi|memukul|minum|menelepon)/i;
export function sceneReport(plan: Plan): SceneIssue[] {
  const out: SceneIssue[] = []; const S = plan.scenes; const style = plan.style ?? 'flat';
  const actorStyle = ['flat', 'whiteboard', 'stickman', 'papercut', 'caveman', 'shadow-puppet'].includes(style);
  const voEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end));
  S.forEach((sc, i) => {
    const add = (level: SceneIssue['level'], msg: string) => out.push({ i, start: sc.start, level, msg });
    const tx = textOf(plan, sc); const len = sc.end - sc.start;
    const ps = sc.actors.filter(a => a.kind === 'person'), pr = sc.actors.filter(a => a.kind === 'prop');
    const special = !!(sc.stage || sc.interact || sc.map || sc.kinetic || sc.set || sc.crowd);
    if (actorStyle && !ps.length && !pr.length && !special) add('warn', 'adegan kosong (tidak ada tokoh/benda) — hanya latar');
    if (len < 1.2) add('warn', `terlalu singkat (${len.toFixed(1)} dtk)`);
    if (len > 9 && !sc.set) add('info', `cukup lama (${len.toFixed(0)} dtk) dengan satu gambar — pertimbangkan dipecah`);
    if (actorStyle && ps.length > 4) add('info', `${ps.length} tokoh sekaligus — layar bisa terlalu ramai`);
    if (ps.length && !ps.some(p => p.chore || (p.pose && p.pose !== 'idle') || p.events?.length || (p.anim && p.anim !== 'none')) && !special && ACTION_WORDS.test(tx) && actorStyle) add('info', 'kalimat berisi kegiatan, tapi tokoh hanya berdiri diam');
    if (!tx.trim() && voEnd > sc.start + .5) add('info', 'tidak ada narasi yang cocok di adegan ini');
    if (i > 0 && sc.start > S[i - 1].end + .3) add('warn', `celah kosong ${(sc.start - S[i - 1].end).toFixed(1)} dtk sebelum adegan ini`);
  });
  if (S.length && plan.duration > S[S.length - 1].end + .5) out.push({ i: S.length - 1, start: S[S.length - 1].end, level: 'warn', msg: `${(plan.duration - S[S.length - 1].end).toFixed(1)} dtk terakhir tanpa adegan` });
  return out;
}

const PX_RULES: [RegExp, string][] = [
  [/\b(masalah|musuh|lawan|serang|hutang|utang|gagal|bahaya|ancam|krisis|inflasi|sakit|takut|melawan|perang|tantangan|rintangan|godaan)/i, 'battle'],
  [/\b(pilih|pilihan|langkah|cara|tips|pertama|kedua|ketiga|opsi|atau)\b/i, 'menu'],
  [/\b(naik|berhasil|sukses|hasil|tumbuh|meningkat|level|menang|kaya|untung|bisa)\b/i, 'levelup'],
  [/\b(dulu|kecil|kenangan|masa lalu|kampung|desa|ingat|waktu itu)\b/i, 'village'],
  [/\b(malam|istirahat|teman|sahabat|keluarga|bersama|cerita|nasihat|renung)/i, 'campfire'],
  [/\b(akhirnya|keputusan|pintu|gerbang|babak|mulai hari ini|siap|berani)/i, 'gate'],
  [/\b(temukan|menemukan|rahasia|kunci|inti|penting|tujuan|impian|mimpi)/i, 'shrine'],
];
const LEMO_RULES: Record<string, { key: string; rules: [RegExp, string][]; order: string[]; first?: string; last?: string; title?: string }> = {
  'shadow-puppet': { key: 'shadow', first: 'house', last: 'heal', order: ['house', 'suns', 'burn', 'hero', 'aim', 'volley', 'spare', 'heal', 'backstage'], rules: [
    [/\b(terlalu banyak|berlebih|serakah|bertubi|sepuluh|banyak sekali)/i, 'suns'], [/\b(bencana|krisis|terbakar|panas|kering|rusak|hancur)/i, 'burn'],
    [/\b(pahlawan|datang|muncul|tekad|berani|gagah)/i, 'hero'], [/\b(fokus|bidik|sasaran|target|keputusan|memutuskan)/i, 'aim'],
    [/\b(satu per satu|cepat|beruntun|selesaikan|menyelesaikan|berhasil)/i, 'volley'], [/\b(cukup|secukupnya|menahan|bijak|sisakan|tidak semua)/i, 'spare'],
    [/\b(pulih|damai|harapan|tumbuh|kembali|sembuh)/i, 'heal'], [/\b(rahasia|di balik|pelajaran|renung|refleksi|ternyata)/i, 'backstage']] },
  'scifi-toon': { key: 'scifi', first: 'pot', last: 'toss', order: ['pot', 'two', 'plan', 'portal', 'jelly', 'nope', 'mug', 'scream', 'montage', 'normal', 'home', 'alive', 'decaf', 'toss'], rules: [
    [/\b(habis|kosong|tetes|masalah kecil)/i, 'pot'], [/\b(asisten|gugup|cemas|berdua)/i, 'two'], [/\b(ide|rencana|memutuskan|remote)/i, 'plan'],
    [/\b(portal|berangkat|melompat|petualangan)/i, 'portal'], [/\b(aneh|asing|jeli|dunia lain|dimensi)/i, 'jelly'], [/\b(tidak|gagal|jijik|menolak)/i, 'nope'],
    [/\b(kacau|makin aneh|terbalik)/i, 'mug'], [/\b(panik|menjerit|ngeri|takut)/i, 'scream'], [/\b(satu per satu|berganti|banyak pilihan|cepat)/i, 'montage'],
    [/\b(akhirnya|normal|berhasil|lega)/i, 'normal'], [/\b(pulang|menikmati|menyeruput)/i, 'home'], [/\b(kejutan|ternyata hidup|wajah|menyapa)/i, 'alive'],
    [/\b(ternyata|kecewa|salah|tanpa kafein)/i, 'decaf'], [/\b(lagi|sekali lagi|tak menyerah|ulang)/i, 'toss']] },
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

// ===================== Wayang Bayangan: raksasa, perang tanding, terbang, ajian, benda berukir =====================
const PK_RE = /\b(Semar|Gareng|Petruk|Bagong)\b/gi;
const PUTRI_RE = /\b(putri|ratu|permaisuri|dewi|sinta|srikandi|subadra|drupadi|banowati|sembadra|bidadari)/i;
const FEM = new Set(['woman', 'youngwoman']);
const PANAH_RE = /\b(memanah|dipanah|panah|melepaskan anak panah|membidik|melesatkan)/i;
const SPEAK_RE = /\b(berkata|bertanya|menjawab|menasihati|berseru|berteriak|bersabda|berbicara|bicara|mengadu|menyapa|memerintah|bercerita|berpesan|berucap|mengajak|menantang|membujuk|merayu|bilang|menghibur|bercanda|memohon|meminta)\b|["“:]/i;
const SHADOW_RE = /\b(mimpi|bermimpi|teringat|kenangan|masa lalu|kilas balik|gugur|wafat|meninggal|kematian|arwah|roh|alam gaib|bayang-bayang|bayangan|sukma|moksa)\b/i;
const KAYON_RE: ['fire' | 'wind' | 'water', RegExp][] = [['fire', /\b(kebakaran|terbakar|api berkobar|kobaran api|membakar|lautan api|lahar|meletus)\b/i], ['wind', /\b(angin|badai|topan|puting beliung|prahara)\b/i], ['water', /\b(banjir|ombak|tsunami|bergelora|air bah|hujan deras|tenggelam)\b/i]];
const TOKOH_KEY: Record<string, NonNullable<Actor['tokoh']>> = { arjuna: 'arjuna', janaka: 'arjuna', permadi: 'arjuna', bima: 'bima', werkudara: 'bima', bratasena: 'bima', gatotkaca: 'gatotkaca', gatutkaca: 'gatotkaca', hanoman: 'hanoman', anoman: 'hanoman', rahwana: 'rahwana', dasamuka: 'rahwana', kresna: 'kresna', krisna: 'kresna' };
const TOKOH_RE = new RegExp('\\b(' + Object.keys(TOKOH_KEY).join('|') + ')\\b', 'gi');
const GIANT_RE = /\b(raksasa|buto|denawa|siluman|monster|rahwana|kumbakarna|cakil|rasaksa|angkara)/i;
const DUEL_RE = /\b(bertarung|berperang|bertempur|perang tanding|berduel|berkelahi|beradu|bertanding|menyerang|melawan|menantang|bergulat)/i;
const LOSE_RE = /\b(kalah|tumbang|terlempar|terpental|mundur|lari terbirit|tewas|binasa|dikalahkan)/i;
const FLY_RE = /\b(terbang|melayang|mengangkasa|melesat ke (langit|udara)|ke angkasa)/i;
const AJI_RE = /\b(ajian|aji |kesaktian|sakti|kekuatan gaib|mantra|petir|cahaya ajaib|bertapa|semedi)/i;
const SKY = new Set(['sun', 'moon', 'cloud', 'garuda', 'bird']);
const ANIMAL_W: Record<string, WayangAnimal> = { kancil: 'deer', rusa: 'deer', kijang: 'deer', buaya: 'crocodile', harimau: 'tiger', macan: 'tiger', gajah: 'elephant', 'kura-kura': 'turtle', kura: 'turtle', penyu: 'turtle', garuda: 'garuda', burung: 'bird', ular: 'snake', kuda: 'horse' };
const ANIMAL_RE = new RegExp('\\b(' + Object.keys(ANIMAL_W).join('|') + ')\\b', 'gi');
const MOUNT_RE = /\b(naik|menunggang|mengendarai|menaiki|berkuda|di atas)\s*(kuda|gajah)?/i;
function enlivenWayang(plan: Plan) {
  const had = new Set<unknown>(); for (const sc of plan.scenes) { if (sc.duel || sc.kayon) had.add(sc); for (const a of sc.actors) if (a.shoot || a.aji || a.fly) had.add(a); }
  enlivenWayang0(plan);
  // gerak yang baru ditambahkan → SFX-nya (yang dari Gemini sudah dibuat autoSfx)
  const fresh = new Set<Scene | Actor>(); for (const sc of plan.scenes) { if ((sc.duel || sc.kayon) && !had.has(sc)) fresh.add(sc); for (const a of sc.actors) if ((a.shoot || a.aji || a.fly) && !had.has(a)) fresh.add(a); }
  if (fresh.size) plan.sfx = [...(plan.sfx ?? []), ...wayangActSfx(plan, fresh)].sort((p, q) => p.t - q.t);
}
function enlivenWayang0(plan: Plan) {
  const giants = new Set<CharacterName>(); const animalChar = new Map<string, CharacterName>(); const tokohChar = new Map<Actor['tokoh'], CharacterName>();
  // hewan yang jadi tokoh cerita: disebut "si/sang X" atau membuka kalimat (Kancil berkata…)
  const all = plan.scenes.map(sc => textOf(plan, sc)).join(' . ');
  const castAnimals = new Set<string>(); for (const m of all.matchAll(/(?:\b(?:si|sang)\s+|(?:^|[.!?]\s+))(kancil|rusa|kijang|buaya|harimau|macan|gajah|kura-kura|penyu|garuda|burung|ular|kuda)\b/gi)) castAnimals.add(m[1].toLowerCase());
  for (const sc of plan.scenes) {
    const tx = textOf(plan, sc); const ps = () => sc.actors.filter(x => x.kind === 'person');
    if (sc.crowd && ps().length >= 2) sc.crowd = undefined; // siluet tetap terbaca
    // hewan pemeran: tokoh manusia diganti hewan (atau ditambah) — benda hewan yang sama dibuang
    const lowT = tx.toLowerCase(); const named = [...new Set([...lowT.matchAll(ANIMAL_RE)].map(m => m[1]).filter(w => castAnimals.has(w)))];
    named.sort((a, b) => +animalChar.has(ANIMAL_W[b]) - +animalChar.has(ANIMAL_W[a])); // hewan yang sudah punya pemeran dulu
    for (const w of named) {
      const an = ANIMAL_W[w]; if (sc.actors.some(p => p.animal === an)) continue;
      sc.actors = sc.actors.filter(x => !(x.kind === 'prop' && x.name === an));
      const free = ps().filter(p => !p.animal && !p.pk && !p.giant && p.character !== 'king' && !p.putri);
      let p = free.find(q => q.character === animalChar.get(an)) ?? free.find(q => q.character === 'villager' || q.character === 'kid' || q.character === 'man') ?? (ps().length >= named.length ? free[free.length - 1] : undefined);
      if (!p && ps().length < 2) { const sd = ps()[0] && side(ps()[0].slot) === 'L' ? 'right' : ps()[0] ? 'left' : 'center'; p = { kind: 'person', character: 'villager', slot: sd as any, pose: 'idle', expr: 'neutral', flip: sd === 'right' } as Actor; sc.actors.push(p); }
      if (p) { if (!animalChar.has(an)) animalChar.set(an, p.character!); p.animal = an; p.chore = undefined; p.holds = undefined; p.carry = undefined; }
    }
    // menunggang kuda/gajah
    const mm = MOUNT_RE.exec(tx); if (mm && (mm[2] || mm[1].toLowerCase() === 'berkuda')) { const rider = ps().find(p => !p.animal && !p.giant && !p.pk); if (rider) { rider.mount = mm[2]?.toLowerCase() === 'gajah' ? 'elephant' : 'horse'; rider.chore = undefined; sc.actors = sc.actors.filter(x => !(x.kind === 'prop' && x.name === rider.mount)); } }
    // putri/ratu/dewi → tokoh perempuan bergaya putri keraton
    if (PUTRI_RE.test(tx)) { const f = ps().filter(p => FEM.has(p.character!) && !p.pk); (f.length ? f : []).slice(0, 1).forEach(p => { p.putri = true; }); if (!f.length && ps().length < 2) { const sd = ps()[0] && side(ps()[0].slot) === 'L' ? 'right' : ps()[0] ? 'left' : 'center'; sc.actors.push({ kind: 'person', character: 'woman', slot: sd as any, pose: 'idle', expr: 'neutral', flip: sd === 'right', putri: true } as Actor); } }
    // tokoh terkenal disebut namanya → bentuk khas (Arjuna, Bima, Gatotkaca, Hanoman, Rahwana, Kresna)
    for (const m of tx.matchAll(TOKOH_RE)) {
      const k = TOKOH_KEY[m[1].toLowerCase()]; if (ps().some(p => p.tokoh === k)) continue;
      const free = ps().filter(p => !p.tokoh && !p.pk && !p.animal && !p.putri && (k === 'rahwana' || !p.giant));
      let p = (tokohChar.has(k) && free.find(q => q.character === tokohChar.get(k))) || (k === 'rahwana' ? free.find(q => q.giant || q.character === 'ghost' || q.character === 'king') : k === 'kresna' ? free.find(q => q.character === 'king') ?? free.find(q => q.character === 'warrior') : free.find(q => q.character === 'warrior')) || free.find(q => q.character !== 'king' && q.character !== 'elder') || (free.length === 1 && ps().length === 1 ? free[0] : undefined);
      if (!p && ps().length < 2) { const sd = ps()[0] && side(ps()[0].slot) === 'L' ? 'right' : ps()[0] ? 'left' : 'center'; p = { kind: 'person', character: 'warrior', slot: sd as any, pose: 'idle', expr: 'neutral', flip: sd === 'right' } as Actor; sc.actors.push(p); }
      if (p) { if (!tokohChar.has(k)) tokohChar.set(k, p.character!); p.tokoh = k; if (k === 'rahwana') { p.giant = true; if (p.character === 'ghost') p.character = 'warrior'; } }
    }
    // adegan tanpa nama: tokoh yang sama (jenis sama, satu-satunya) tetap memakai bentuk khasnya
    for (const [k, ch] of tokohChar) if (!ps().some(p => p.tokoh === k)) { const c = ps().filter(p => p.character === ch && !p.tokoh && !p.pk && !p.animal); if (c.length === 1 && !TOKOH_RE.test(tx)) c[0].tokoh = k; TOKOH_RE.lastIndex = 0; }
    // punakawan disebut namanya → tokoh itu jadi Semar/Gareng/Petruk/Bagong
    for (const m of tx.matchAll(PK_RE)) {
      const k = m[1].toLowerCase() as Actor['pk']; if (ps().some(p => p.pk === k)) continue;
      const free = ps().filter(p => !p.pk && !p.giant && p.character !== 'king'); let p = free.find(q => q.character === 'villager' || q.character === 'man' || q.character === 'elder') ?? (ps().length >= 2 ? free[free.length - 1] : undefined);
      if (!p && ps().length < 2) { const sd = ps()[0] && side(ps()[0].slot) === 'L' ? 'right' : ps()[0] ? 'left' : 'center'; p = { kind: 'person', character: 'villager', slot: sd as any, pose: 'idle', expr: 'talk', flip: sd === 'right' } as Actor; sc.actors.push(p); }
      if (p) p.pk = k;
    }
    // raksasa: tokoh hantu/penjahat → buto; disebut tapi tak ada → ditambahkan berhadapan dengan tokoh lain
    if (GIANT_RE.test(tx)) {
      let g = ps().find(p => p.giant) ?? ps().find(p => p.character === 'ghost') ?? ps().find(p => p.expr === 'angry') ?? (ps().length >= 2 ? ps()[ps().length - 1] : undefined);
      if (!g && ps().length < 2) { const sd = ps()[0] && side(ps()[0].slot) === 'L' ? 'right' : ps()[0] ? 'left' : 'right'; g = { kind: 'person', character: 'warrior', slot: sd as any, pose: 'point', expr: 'angry', flip: sd === 'right' } as Actor; sc.actors.push(g); }
      if (g) { if (g.character === 'ghost') g.character = 'warrior'; g.giant = true; giants.add(g.character!); if (!g.expr || g.expr === 'neutral') g.expr = 'angry'; }
    } else for (const p of ps()) if (p.character === 'ghost' && giants.size) { p.character = 'warrior'; p.giant = true; }
    // perang tanding: dua tokoh pertama beradu; raksasa yang kalah
    const two = ps();
    const shooter = PANAH_RE.test(tx) ? two.find(p => !p.giant && !p.animal && !p.pk) : undefined;
    if (shooter) { shooter.shoot = true; shooter.holds = 'bow'; shooter.chore = undefined; shooter.pose = 'point'; const tg = two.find(p => p !== shooter); if (tg && !tg.flip === !shooter.flip) tg.flip = !shooter.flip; }
    else if (DUEL_RE.test(tx) && two.length >= 2 && !sc.interact && (sc.end - sc.start) >= 2.4) {
      const [a, b] = two; const gA = !!a.giant, gB = !!b.giant; const loseA = gA && !gB ? true : gB && !gA ? false : LOSE_RE.test(tx) ? false : false;
      const aLeft = side(a.slot) !== 'R' && (side(b.slot) === 'R' || a.slot < b.slot);
      sc.duel = { win: (loseA ? !aLeft : aLeft) ? 'left' : 'right' };
      for (const p of [a, b]) { p.chore = undefined; p.holds = p.holds ?? 'keris'; if (p.expr !== 'angry') p.expr = 'angry'; }
      sc.actors = sc.actors.filter(x => x.kind === 'person' ? two.indexOf(x) < 2 : true);
    } else {
      const p0 = two.find(p => !p.giant) ?? two[0];
      if (p0 && FLY_RE.test(tx)) { p0.fly = true; p0.chore = undefined; }
      else if (p0 && AJI_RE.test(tx) && !p0.chore) p0.aji = true;
    }
    if (!sc.kayon) { const kk = KAYON_RE.find(([, re]) => re.test(tx)); if (kk && (!sc.interact || kk[0] !== 'fire' || /\b(hutan|desa|kebakaran|berkobar|lautan|lahar|meletus|istana|kota)\b/i.test(tx))) {
      if (sc.interact) { delete sc.interact; plan.sfx = (plan.sfx ?? []).filter(e => e.t < sc.start || e.t >= sc.end); } // bencana besar: gunungan, bukan adegan aksi dekat
      sc.kayon = kk[0]; } }
    if (SHADOW_RE.test(tx) && !sc.interact) sc.shadow = true; // sisi bayangan untuk mimpi/kenangan/kematian/gaib
    // siapa yang bicara di kalimat ini (dalang menggerakkan wayangnya)
    if (!sc.duel) {
      const pp = ps().filter(p => !p.animal || ps().length === 1); const talk = pp.find(p => p.expr === 'talk');
      let sp = talk; if (!sp && SPEAK_RE.test(tx) && pp.length) { const byName = pp.map(p => ({ p, i: p.pk ? lowT.indexOf(p.pk) : p.tokoh ? lowT.indexOf(p.tokoh) : -1 })).filter(o => o.i >= 0).sort((a, b) => a.i - b.i)[0]; sp = byName?.p ?? pp.find(p => !p.giant) ?? pp[0]; }
      if (sp && !sp.chore && !sp.fly && !sp.shoot) sp.speak = true;
    }
    // benda khas wayang yang disebut di kalimat (kuda, gajah, keris, gunungan…)
    const low = ' ' + tx.toLowerCase().replace(/[^a-z\s]/g, ' ') + ' ';
    let props = sc.actors.filter(x => x.kind === 'prop').length;
    for (const [w, nm] of Object.entries(WAYANG_SYN)) {
      if (props >= 2) break; if (!low.includes(' ' + w.replace(/_/g, ' ') + ' ')) continue;
      if (sc.actors.some(x => x.kind === 'prop' && x.name === nm) || sc.actors.some(x => x.holds === nm || x.animal === nm || x.mount === nm || (x.shoot && (nm === 'arrow' || nm === 'bow')))) continue;
      if (['money', 'water', 'heart', 'house', 'phone', 'mountain', 'tree', 'cloud', 'rock', 'flower'].includes(nm)) continue; // terlalu umum: biar Gemini yang memilih
      const used = new Set(sc.actors.map(x => x.slot)); const sky = SKY.has(nm);
      const slot = sky ? (used.has('top-right') ? 'top-left' : 'top-right') : !used.has('center') ? 'center' : !used.has('mid') ? 'mid' : undefined; if (!slot) continue;
      sc.actors.push({ kind: 'prop', name: nm, slot: slot as any, anim: sky && (nm === 'garuda' || nm === 'bird') ? 'fly-rl' : 'pop' } as Actor); props++;
    }
  }
}
