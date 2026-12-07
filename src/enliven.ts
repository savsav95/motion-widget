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
import { interactSfx, autoInteract } from './interact';
import { emoteFor, EMOTE_EXPR } from './emote';
import type { ExprName, CharacterName } from './character';
import { WB_SET_HAS, type WbSetName } from './wbart';
import { CHORE_PROPS, CHORE_WIDE, type ChoreName } from './chores';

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

const EXIT_RE = /(keluar (dari )?(rumah|kamar|toko|warung|kantor|minimarket|apotek|kafe)|keluar rumah|meninggalkan (rumah|toko)|berangkat (kerja|ke kantor|sekolah|kuliah|ke sekolah|ke kampus|pagi)|pergi (dari rumah|bekerja|ke kantor|ke sekolah)|melangkah keluar|keluar pintu|keluar dari pintu)/i;
const ENTER_RE = /(masuk (ke )?(dalam )?(rumah|kamar|toko|warung|minimarket|apotek|kafe)|memasuki (rumah|toko)|pulang ke rumah|pulang kerja|pulang sekolah|\bpulang\b|tiba di rumah|sampai (di )?rumah|kembali ke rumah|masuk lewat pintu)/i;
const HOUSE_COLS: [string, string][] = [['#F2D7A6', '#D9534F'], ['#BFE3F5', '#6A93E6'], ['#FFE3C2', '#8FBF6F'], ['#F7C1DE', '#9C86E0']];
const CROWD_RE = /(berbondong|ramai-ramai|beramai|orang-orang|banyak orang|warga|kerumunan|\bantre|\bantri|penonton|pembeli|pelanggan|rombongan|masyarakat|semua orang|\bpara\b|orang ramai|pengunjung|massa\b|jutaan orang|ribuan orang|ratusan orang)/i;
const MOVE_RE = /(berbondong|pindah|beralih|menuju|datang|berjalan|ke toko|ke warung|ke pasar|berduyun|berangkat|pergi|lari|berlari|meninggalkan|ke sebelah)/i;
const PUBLIC_BG = new Set(['market', 'warung', 'city-day', 'city-night', 'gang', 'sekolah', 'classroom', 'office', 'bank', 'hospital', 'masjid', 'village', 'sawah', 'pangkalan-ojek', 'palace', 'battlefield', 'prehistoric', 'cave', 'street', 'park']);
function textOf(plan: Plan, sc: Scene) { return sc.text || (plan.subtitles ?? []).filter(c => c.end > sc.start + .1 && c.start < sc.end - .1).map(c => c.text).join(' '); }
const firstPerson = (sc: Scene) => sc.actors.find(a => a.kind === 'person');

export function enliven(plan: Plan, r: R = Math.random): Plan {
  const style = plan.style ?? 'flat';
  if (style === 'map') return enlivenMap(plan);
  if (style === 'kinetic') return enlivenKinetic(plan, r);
  if (style === 'whiteboard') enlivenWhiteboard(plan, r);
  const S = plan.scenes;

  // ---------- 1. set interaktif (rumah, toko, bahtera, gua) ----------
  if (style === 'stickman' || style === 'caveman' || style === 'flat' || style === 'whiteboard') {
    let stages = 0; const wbd = style === 'whiteboard';
    S.forEach(sc => {
      if (sc.stage) return; const tx = textOf(plan, sc); let st: StageSpec | undefined;
      // batas: setengah adegan — kecuali kalimat jelas menyebut masuk/keluar atau nama toko
      const explicit = EXIT_RE.test(tx) || ENTER_RE.test(tx) || STORES.some(([re]) => re.test(tx));
      if (stages >= Math.max(1, Math.ceil(S.length / 2)) && !(explicit && stages < Math.ceil(S.length * .75))) return;
      if (style === 'caveman') {
        if (/(bahtera|kapal|perahu)/i.test(tx)) st = { kind: 'ark' }; else if (/\bgua\b|\bgoa\b/i.test(tx)) st = { kind: 'cave' }; else if (/(gubuk|pondok|tempat tinggal|rumah)/i.test(tx)) st = { kind: 'hut' };
      } else {
        for (const [re, v] of STORES) { const m = tx.match(re); if (m) { st = { kind: 'store', ...v }; if (!v.text) st.text = m[2].toUpperCase(); break; } }
        if (!st && /(pulang|masuk rumah|ke rumah|rumahnya|di rumah|rumah)/i.test(tx) && style === 'stickman') st = { kind: 'house' };
        // gaya flat: rumah berpintu hanya bila tokoh benar-benar masuk / keluar
        if (!st && (style === 'flat' || wbd) && (EXIT_RE.test(tx) || ENTER_RE.test(tx))) st = { kind: 'house', colors: pickOf(r, HOUSE_COLS) };
      }
      if (!st) return;
      stages++; st.side = r() < .5 ? 'left' : 'right';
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
  if (style !== 'whiteboard') {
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

  // ---------- 3c. benda yang sudah digambar latar (sofa di ruang tamu, kasur di kamar) tidak digambar dua kali ----------
  S.forEach(sc => { const has = [...(BG_HAS[sc.bg] ?? []), ...(style === 'whiteboard' && sc.wbSet && !sc.bare ? WB_SET_HAS[sc.wbSet] ?? [] : [])];
    if (has.length) sc.actors = sc.actors.filter(a => a.kind !== 'prop' || !has.includes(a.name ?? '') || sc.actors.filter(q => q.kind === 'prop').length === 1 && !sc.actors.some(q => q.kind === 'person')); });

  // ---------- 5b. (flat) tokoh muda untuk cerita keluarga muda, gendong bayi/balita, efek ekspresi ----------
  if (style === 'flat' || style === 'whiteboard' || style === 'stickman' || style === 'papercut') flatPeople(plan, r);

  // ---------- 6. kata penekanan (angka, uang, persen) bila Gemini tidak mengisi ----------
  S.forEach(sc => {
    if (sc.keyword) return; const m = textOf(plan, sc).match(/(Rp\s?[\d.,]+\s?(ribu|juta|miliar|triliun)?|\d+[.,]?\d*\s?(%|persen|juta|ribu|miliar|triliun|tahun|kali|hari|jam|menit|kg|km)|tahun\s\d{3,4})/i);
    if (m) sc.keyword = m[0].trim().slice(0, 24);
  });

  // ---------- 7. adegan interaktif (jarum suntik ↔ lengan) ----------
  if (style === 'flat' || style === 'papercut' || style === 'whiteboard') autoInteractPlan(plan);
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
  [/(rumah|ruang tamu|keluarga|suami|istri|anak|orang tua|parenting|ayah|ibu|bayi|balita|menikah)/i, 'home'],
];
const BG_SET: Partial<Record<string, WbSetName>> = { livingroom: 'home', kos: 'home', bedroom: 'bedroom', kitchen: 'kitchen', office: 'office', bank: 'office', classroom: 'school', sekolah: 'school', hospital: 'hospital', forest: 'park', river: 'park', 'city-day': 'street', 'city-night': 'street', gang: 'street', market: 'street', warung: 'street', village: 'village', sawah: 'village' };
const STOP = new Set('yang dan atau di ke dari untuk dengan pada ini itu juga akan sudah belum tidak bukan ada adalah karena jadi saat ketika lalu kemudian maka agar supaya bisa dapat harus sangat lebih paling kita kami kamu anda mereka dia ia saya aku semua banyak sedikit setiap para sebuah seorang satu dua tiga hanya masih lagi pun begitu seperti tapi tetapi namun jika kalau bila hal cara apa siapa mengapa kenapa bagaimana sering selalu kadang punya membuat menjadi buat oleh tentang sampai hingga antara sebelum sesudah setelah'.split(' '));
const ROLE: [RegExp, string][] = [[/suami/i, 'Suami'], [/istri/i, 'Istri'], [/ayah/i, 'Ayah'], [/ibu/i, 'Ibu'], [/bayi/i, 'Bayi'], [/(balita|si kecil)/i, 'Si Kecil'], [/dokter/i, 'Dokter'], [/guru/i, 'Guru'], [/mahasiswa/i, 'Mahasiswa'], [/(bos|atasan)/i, 'Bos'], [/karyawan/i, 'Karyawan'], [/nenek/i, 'Nenek'], [/kakek/i, 'Kakek'], [/petani/i, 'Petani']];
const ROLE_FIT: Record<string, string[]> = { Suami: ['man', 'youngman', 'businessman'], Ayah: ['man', 'youngman', 'businessman', 'elder'], Istri: ['woman', 'youngwoman', 'villager'], Ibu: ['woman', 'youngwoman', 'villager', 'elder'], Bayi: ['baby'], 'Si Kecil': ['toddler', 'kid'], Dokter: ['doctor'], Guru: ['man', 'woman', 'elder', 'youngwoman', 'youngman'], Mahasiswa: ['youngman', 'youngwoman'], Bos: ['businessman'], Karyawan: ['man', 'woman', 'youngman', 'youngwoman'], Nenek: ['elder'], Kakek: ['elder'], Petani: ['villager', 'man'] };
/** kata kunci: angka/uang dulu, lalu kata benda (nama benda yang dikenal, bukan kata kerja ber-/me-/di-, bukan kata umum) */
const WEAK = new Set('ruang ruangan tempat waktu kali orang hari benar bagian sesuatu semuanya sendiri banyak sekali hanya memang mulai cukup tetap terus pernah selalu mungkin biasanya akhirnya ternyata justru bahkan apalagi padahal sehingga ketika saat lain baru lama nyenyak bersih enak besar kecil cepat pelan lambat bagus baik buruk indah senang sedih lelah capek setiap sampai sambil dulu nanti sekarang kemarin besok pagi siang sore malam halaman tiba-tiba segera langsung sedang sudah lagi juga kembali benar-benar sama-sama'.split(' '));
const VERB = /^(me[mnr]?|meng|meny|ber|ter|di|per|ke)[a-z]{3,}(kan|i|an)?$|^[a-z]+(kan|nya)$/;
function pickKeyword(tx: string): string | undefined {
  const num = tx.match(/(Rp\s?[\d.,]+\s?(ribu|juta|miliar|triliun)?|\d+[.,]?\d*\s?(%|persen|juta|ribu|miliar|triliun|tahun|kali|hari|jam|menit|kg|km)?)/i);
  if (num && /\d/.test(num[0])) return num[0].trim();
  const ws = tx.replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w.toLowerCase()) && !WEAK.has(w.toLowerCase()));
  let best = -1, bs = -99; const verb = (lw: string) => VERB.test(lw);
  ws.forEach((w, i) => { const lw = w.toLowerCase(); const m = matchProp(lw); const prop = !!(m && m !== 'question');
    const sc = Math.min(w.length, 9) * .4 + (prop ? 6 : 0) + (verb(lw) || /^(belanja|bekerja|kerja|pergi|pulang|datang|makan|minum|tidur|mandi|main|jalan|lari|naik|turun|masuk|keluar)$/.test(lw) ? (prop ? -4 : -6) : 0) + (/^[A-Z]/.test(w) && i > 0 ? -1 : 0) + i * .05;
    if (sc > bs) { bs = sc; best = i; } });
  if (best < 0) return undefined;
  // frasa inti dua kata (mis. "NASI GORENG", "MESIN CUCI") bila kata sesudahnya ikut di kalimat
  const w = ws[best], nx = ws[best + 1]; const all = tx.replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ');
  if (nx && /^[a-z]/.test(w) && /^[a-z]/.test(nx) && !verb(nx.toLowerCase()) && (w + ' ' + nx).length <= 14 && new RegExp(`\\b${w}\\s${nx}\\b`, 'i').test(all)) return w + ' ' + nx;
  return w;
}
function enlivenWhiteboard(plan: Plan, r: R) {
  const S = plan.scenes; let fx = 0; let prev: WbSetName | undefined; const named = new Set<string>();
  S.forEach((sc, i) => {
    if (i > 0 && r() < .28 && fx < Math.ceil(S.length / 3)) { sc.wbFx = r() < .5 ? 'erase' : 'line'; fx++; }
    const tx = textOf(plan, sc);
    // latar sketsa sederhana sesuai tempat yang disebut (atau melanjutkan tempat sebelumnya)
    if (!sc.wbSet) { let set: WbSetName | undefined = BG_SET[sc.bg]; if (!set) for (const [re, v] of WB_SET_RULES) if (re.test(tx)) { set = v; break; }
      if (!set && prev && r() < .5) set = prev; const busy = sc.actors.filter(a => a.kind === 'prop').length >= 3; if (set && !busy) sc.wbSet = set; prev = set ?? prev; }
    // kata kunci tulisan tangan di setiap kalimat (bila Gemini tidak mengisi)
    if (!sc.keyword && tx) { const w = pickKeyword(tx); if (w) sc.keyword = (w.toUpperCase() + (/\?\s*$/.test(tx) ? '?' : /!\s*$/.test(tx) ? '!' : '')).slice(0, 18); }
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

// ===================== pekerjaan rumah (tokoh memakai barang) =====================
const BG_HAS: Partial<Record<string, string[]>> = { livingroom: ['sofa', 'window'], bedroom: ['bed', 'window'], kos: ['bed'], kitchen: ['window'], classroom: ['blackboard'], hospital: ['window'] };
const CHORE_RULES: [RegExp, ChoreName][] = [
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
const NO_SLEEP = /(tidak bisa tidur|tak bisa tidur|gak bisa tidur|susah tidur|sulit tidur|insomnia|begadang|kurang tidur|bangun tidur|terbangun|sebelum tidur|jam tidur|pola tidur|waktu tidur|kamar tidur|bangun)/i;
const CHORE_SFX: Partial<Record<ChoreName, string>> = { sweep: 'sweep', mop: 'water', cook: 'sizzle', iron: 'steam', tv: 'tv', sleep: 'snore', hang: 'whoosh-soft', washer: 'washer', dishes: 'water', eat: 'crunch', brush: 'brush', shower: 'water', study: 'page', ride: 'motor', checkout: 'beep', call: 'ring' };
function autoChores(plan: Plan, r: R) {
  let n = 0; const max = plan.scenes.length; let prev: ChoreName | undefined;
  plan.scenes.forEach(sc => {
    if (n >= max || sc.stage || sc.interact || (sc.set && sc.set.from !== sc.set.to)) return; const tx = textOf(plan, sc); if (sc.end - sc.start < 1.8) return;
    let ch: ChoreName | undefined; for (const [re, c] of CHORE_RULES) if (re.test(tx)) { if (c === 'sleep' && NO_SLEEP.test(tx)) continue; ch = c; break; }
    if (!ch) return;
    const ps = sc.actors.filter(a => a.kind === 'person'); const p = ps.find(a => !a.carry && !['baby', 'toddler', 'ghost'].includes(a.character ?? '') && (a.shot ?? 'full') !== 'close'); if (!p || p.chore) return;
    p.chore = ch; p.shot = 'full'; p.holds = undefined; p.pose = 'idle'; p.events = (p.events ?? []).filter(e => !e.pose); p.emote = ch === 'sleep' ? undefined : p.emote; if (ch === 'sleep') p.expr = 'sleepy';
    if (p.anim && p.anim !== 'none' && p.anim !== 'pop' && !String(p.anim).startsWith('walk-in')) p.anim = 'none';
    // perabot pekerjaan ini sudah digambar → buang benda kembarannya; tokoh di kiri bila perabot di depannya
    const dup = CHORE_PROPS[ch]; sc.actors = sc.actors.filter(a => a.kind !== 'prop' || !dup.includes(a.name ?? ''));
    if (ch === 'sleep') { p.slot = 'center'; p.flip = r() < .5; p.size = Math.min(p.size ?? 1, .9); for (const q of ps) if (q !== p) q.slot = q.slot === 'left' ? 'left' : 'right'; }
    else if (CHORE_WIDE.has(ch)) { p.slot = 'left'; p.flip = false; p.size = Math.min(p.size ?? 1, .85);
      sc.actors = sc.actors.filter(a => a === p || a.kind === 'person' || a.slot.startsWith('top') || side(a.slot) === 'L');
      for (const q of ps) if (q !== p) { q.slot = 'right'; q.size = Math.min(q.size ?? 1, .8); } }
    if ((ch === 'tv' && /livingroom|kos/.test(sc.bg)) || (ch === 'sleep' && /bedroom|kos/.test(sc.bg)) || ((ch === 'tv' && sc.wbSet === 'home') || (ch === 'sleep' && sc.wbSet === 'bedroom') || (/cook|dishes|washer|iron/.test(ch) && sc.wbSet === 'kitchen'))) sc.bare = true;
    if (ch === 'shower') delete sc.wbSet; else if (ch === 'ride' && sc.wbSet) sc.wbSet = 'street'; // kamar mandi / jalan raya
    if (sc.camera === 'orbit' || sc.camera === 'zoom-fast') sc.camera = 'dolly-in';
    plan.sfx = plan.sfx ?? []; const t0 = sc.start + .4;
    // suara khas pekerjaan ini, diulang tiap ±2,4 dtk selama adegan
    const nm = CHORE_SFX[ch]; if (nm) for (let tt = t0; tt < sc.end - .8; tt += ch === 'checkout' ? 1.1 : 2.4) { plan.sfx.push({ t: +tt.toFixed(2), name: nm as any, gain: tt === t0 ? .55 : .4 }); if (ch === 'call') break; }
    prev = ch; n++;
  });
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
    if (young) for (const p of ps) if (p.character && swap[p.character] && !p.look) p.character = swap[p.character];
    const lead = ps[0];
    // gendong bayi / balita
    if (lead && (lead.shot ?? 'full') !== 'close' && !lead.carry && !['baby', 'toddler', 'kid', 'ghost'].includes(lead.character ?? '') && !sc.stage) {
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
