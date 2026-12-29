/**
 * Pemeriksa kecocokan kalimat ↔ gambar (Kartun Flat, Stickman, Paper Cut).
 * Tiap kalimat dibaca kata per kata: benda yang DISEBUT dan bisa digambar harus tampil di adegannya,
 * muncul tepat saat katanya diucapkan (Actor.say → enterOf di motionlib), maks. 2 benda tambahan per kalimat.
 * Benda yang sudah tergambar (dipegang, perabot kegiatan, latar, emote) tidak ditambah lagi.
 */
import type { Plan, Scene, Actor, SlotName } from './motionlib';
import { PROP_SYN, PROPS_ALL } from './props';
import { inFrame } from './flatfit';
import { HEWAN, HEWAN_SYN } from './props-more';
/** kata kerja memegang/membawa tepat sebelum nama benda → benda dipegang tokoh */
const HOLDV = /^(membawa|memegang|menggenggam|menenteng|mengangkat|menunjukkan|memamerkan|menerima|mengambil|memeluk|membaca|meminum|minum|makan|memakan|menyantap|menjinjing|bawa|pegang)$/;
const NO_HOLD_POSE = new Set(['sit', 'sleep', 'ride', 'type', 'eat']);
const BUBBLE = new Set(['thought', 'speech']);

type TextOf = (plan: Plan, sc: Scene) => string;

/** kata yang ada di kamus benda tetapi di kalimat biasanya bermakna lain (kata sifat, kata kerja, kiasan, perabot latar) */
const DENY = new Set(('kaya rich cari search salah benar gagal sukses target bahaya danger alert warning cinta love ide idea laut bintang star stars dunia world kaca harga nilai label juara bola-dunia ' +
  'baju laundry rumah home menyapu mengepel menyetrika menjahit mandi listrik internet gas pot keranjang pintu berita menara surat foto sambal cucian ' +
  'kursi meja lemari kasur ranjang sofa jendela gorden tirai karpet permadani guling bumi planet suntik olahraga gym kunci wartawan reporter rupiah persen ' +
  'charger colokan stopkontak pel gunung gunungapi pohon semak cash map tower towers news plant dot alarm').split(' '));
/** benda yang tidak ditambahkan sendiri (terlalu besar / bagian latar) — hanya diberi waktu muncul bila sudah ada */
const NO_ADD = new Set(['house', 'mountain', 'volcano', 'tree', 'big-tree', 'window', 'door', 'carpet', 'sofa', 'bed', 'wardrobe', 'bookshelf', 'ceiling-lamp', 'socket', 'shower', 'sink', 'toilet', 'shoe-rack', 'table', 'chair', 'globe', 'earth', 'sun', 'cloud']);
/** benda berdiri di lantai */
const GROUND = new Set(['car', 'ship', 'sail-ship', 'motor', 'gerobak', 'statue', 'castle', 'candi-stupa', 'candi-prambanan', 'great-wall', 'pyramid', 'sphinx', 'monas', 'stonehenge', 'colosseum', 'pagoda', 'moai', 'gapura-bali', 'taj-mahal', 'eiffel',
  'fridge', 'washing-machine', 'stove', 'gas-tank', 'galon', 'dispenser', 'trash-can', 'bucket', 'pot-plant', 'crib', 'sewing-machine', 'fire-extinguisher', 'tv', 'mammoth', 'dino', 'cannon',
  // hewan & kendaraan & bangunan kecil (props-more)
  'cat', 'dog', 'cow', 'buffalo', 'goat', 'sheep', 'horse', 'camel', 'tiger', 'lion', 'bear', 'rabbit', 'mouse', 'kancil', 'pig', 'elephant', 'monkey', 'orangutan', 'chicken', 'duck', 'crocodile', 'turtle', 'frog', 'komodo', 'lizard', 'snake',
  'bicycle', 'bus', 'angkot', 'truck', 'box-truck', 'ambulance', 'taxi', 'tank', 'train', 'fire-truck', 'becak', 'storefront', 'display-case', 'cash-register', 'atm', 'factory', 'tent', 'windmill', 'solar-panel', 'wheelchair', 'mosque', 'bedug', 'whiteboard', 'blackboard', 'rice-sack', 'sack', 'open-box', 'package', 'flood', 'earthquake', 'plastic-trash', 'rice-plant']);
const BIG = new Set(['cow', 'buffalo', 'horse', 'camel', 'tiger', 'lion', 'bear', 'elephant', 'crocodile', 'bus', 'angkot', 'truck', 'box-truck', 'ambulance', 'taxi', 'tank', 'train', 'fire-truck', 'becak', 'storefront', 'factory', 'mosque', 'flood', 'earthquake', 'car', 'ship', 'sail-ship', 'motor', 'gerobak', 'plane', 'mammoth', 'dino', 'dragon', 'statue', 'castle', 'fridge', 'washing-machine', 'monas', 'eiffel', 'pyramid', 'candi-stupa', 'candi-prambanan']);

const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '');
let LEX: Map<string, string> | null = null; let LEXN = 0;
/** kamus kata (1–2 kata) → nama benda; dibangun ulang bila resep baru terdaftar */
function lex(): Map<string, string> {
  const n = Object.keys(PROP_SYN).length + Object.keys(PROPS_ALL).length;
  if (LEX && n === LEXN) return LEX;
  const m = new Map<string, string>();
  for (const [k, v] of Object.entries(PROP_SYN)) { const key = k.toLowerCase().replace(/[-_]+/g, ' ').trim(); if (PROPS_ALL[v] && !DENY.has(key)) m.set(key, v); }
  // nama benda yang memang kata Indonesia (benda Indonesia & resep: bajaj, gerobak, kentongan, …)
  for (const k of Object.keys(PROPS_ALL)) { const key = k.replace(/-/g, ' '); if (!m.has(key) && !DENY.has(key) && /^[a-z ]+$/.test(key) && !/^(question|exclaim|check|cross|arrow|speech|thought|sparkle|magic|eyes)/.test(k)) m.set(key, k); }
  LEX = m; LEXN = n; return m;
}

const NUMW = /^(\d+|se|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|belas|puluh|puluhan|beberapa|berjam|setengah|per|tiap|setiap)$/;
/** benda yang disebut di kalimat, urut kemunculan: [nama benda, kata persis di kalimat] */
export function mentions(tx: string): [string, string][] {
  const L = lex(); const raw = tx.split(/\s+/).filter(Boolean); const t = raw.map(norm);
  const out: [string, string][] = []; const seen = new Set<string>();
  const push = (name: string, word: string) => { if (!seen.has(name)) { seen.add(name); out.push([name, word]); } };
  for (let i = 0; i < t.length; i++) {
    const w = t[i]; if (!w) continue; const sfx = (x: string) => x.replace(/(nya|ku|mu|lah)$/, ''); const prev = sfx(t[i - 1] ?? ''), next = sfx(t[i + 1] ?? '');
    const two = next ? w + ' ' + next : '';
    if (two && L.has(two)) { push(L.get(two)!, raw[i]); i++; continue; }
    const base = L.has(w) ? w : w.replace(/(nya|ku|mu|lah)$/, '');
    if (base.length < 2 || !L.has(base)) continue;
    // kata bermakna ganda
    if (base === 'bulan' && !/^(purnama|sabit|bersinar)$/.test(next) && !/^(cahaya|sinar|bulan)$/.test(prev)) continue;
    if (base === 'jam' && (NUMW.test(prev) || /^(kerja|terbang|malam|pagi|berapa)$/.test(next))) continue;
    if (base === 'air' && (/^(mata|terjun|liur|muka)$/.test(next) || prev === 'tanah')) continue;
    if (base === 'tulang' && next === 'punggung') continue;
    if (base === 'api' && /^(semangat|cemburu)$/.test(next)) continue;
    if (base === 'hati' || base === 'kepala') continue;
    if (base === 'kartu' && /^(as|truf)$/.test(next)) continue;
    push(L.get(base)!, raw[i]);
  }
  return out;
}


// ---------- Tahap 4: perumpamaan visual untuk kalimat abstrak (keuangan, perasaan, motivasi) ----------
interface Meta { re: RegExp; props: string[]; emote?: string; expr?: string; dream?: string; }
/** kalimat tanpa benda nyata → benda perumpamaan yang muncul saat kata kuncinya diucapkan */
const META: Meta[] = [
  { re: /\b(inflasi|harga[- ](naik|melonjak|meroket|mahal)|serba mahal|kenaikan harga|daya beli)\w*/i, props: ['price-tag', 'chart-up'], expr: 'worry', emote: 'sweat' },
  { re: /\b(investasi|berinvestasi|reksadana|reksa dana|saham|bunga majemuk|jangka panjang|aset)\w*/i, props: ['chart-up', 'coins'], expr: 'happy' },
  { re: /\b(menabung|tabungan|dana darurat|sisihkan|menyisihkan)\w*/i, props: ['piggy', 'coin'], expr: 'happy' },
  { re: /\b(utang|hutang|cicilan|pinjol|pinjaman|kredit macet|tunggakan|riba)\w*/i, props: ['receipt', 'warning'], expr: 'worry', emote: 'sweat' },
  { re: /\b(boros|konsumtif|gaji habis|uang habis|bokek|kantong kering|tanggal tua|gali lubang)\w*/i, props: ['wallet', 'money'], expr: 'sad', emote: 'gloom' },
  { re: /\b(penghasilan|pendapatan|cuan|untung|keuntungan|omzet|passive income|gaji naik)\w*/i, props: ['money-stack', 'chart-up'], expr: 'happy', emote: 'sparkle' },
  { re: /\b(rugi|kerugian|bangkrut|gulung tikar|anjlok|merosot)\w*/i, props: ['chart-down', 'cross'], expr: 'sad', emote: 'gloom' },
  { re: /\b(stres|stress|tertekan|beban pikiran|depresi|burnout|overthinking|cemas|gelisah|panik)\w*/i, props: ['rain-cloud'], expr: 'worry', emote: 'dizzy' },
  { re: /\b(marah|emosi|kesal|jengkel|murka|naik darah)\w*/i, props: [], expr: 'angry', emote: 'steam' },
  { re: /\b(kesepian|sendirian|kesendirian|merasa sendiri|terasing|dikucilkan)\w*/i, props: ['rain-cloud'], expr: 'sad', emote: 'gloom' },
  { re: /\b(patah hati|putus cinta|diputusin|ditinggal)\w*/i, props: ['heart'], expr: 'sad', emote: 'cry' },
  { re: /\b(jatuh cinta|kasmaran|menikah|pernikahan|lamaran)\w*/i, props: ['heart', 'ring'], expr: 'happy', emote: 'love' },
  { re: /\b(sukses|berhasil|kesuksesan|meraih|pencapaian|prestasi|menang)\w*/i, props: ['trophy', 'sparkle'], expr: 'happy', emote: 'sparkle' },
  { re: /\b(gagal|kegagalan|ditolak|jatuh bangun)\w*/i, props: ['cross'], expr: 'sad', emote: 'gloom' },
  { re: /\b(ide|gagasan|kreatif|inovasi|solusi|terpikir)\w*/i, props: ['bulb'], expr: 'happy', emote: 'idea' },
  { re: /\b(bingung|pusing|ragu|tidak tahu harus|bimbang)\w*/i, props: ['question'], expr: 'think', emote: 'question' },
  { re: /\b(waktu terbuang|menunda|prokrastinasi|deadline|tenggat|terlambat|tepat waktu|disiplin waktu)\w*/i, props: ['clock', 'hourglass'], expr: 'worry' },
  { re: /\b(target|tujuan|resolusi|rencana|strategi)\w*/i, props: ['check', 'calendar'], expr: 'think' },
  { re: /\b(semangat|motivasi|pantang menyerah|kerja keras|berjuang|perjuangan|bangkit)\w*/i, props: ['rocket'], expr: 'happy' },
  { re: /\b(lelah|capek|kelelahan|letih|kurang tidur)\w*/i, props: ['battery'], expr: 'sleepy', emote: 'zzz' },
  { re: /\b(sehat|kesehatan|imun|daya tahan tubuh|bugar)\w*/i, props: ['apple', 'dumbbell'], expr: 'happy' },
  { re: /\b(belajar|ilmu|pengetahuan|pendidikan|sekolah)\w*/i, props: ['book', 'grad-cap'], expr: 'think' },
  { re: /\b(rahasia|tersembunyi|misteri)\w*/i, props: ['padlock', 'magnifier'], expr: 'think' },
  { re: /\b(aman|keamanan|melindungi|proteksi|asuransi)\w*/i, props: ['shield', 'padlock'], expr: 'happy' },
  { re: /\b(internet|online|daring|media sosial|medsos|viral|konten)\w*/i, props: ['phone', 'speech'], expr: 'happy' },
];
/** bermimpi/cita-cita punya X → gelembung pikiran berisi X */
const DREAM_RE = /\b(mimpi|bermimpi|impian|cita-cita|bercita-cita|membayangkan|berharap|ingin punya|ingin memiliki|ingin menjadi|kepingin|pengen)\w*/i;
export interface MetaHit { props: [string, string][]; emote?: string; expr?: string; dream?: string }
export function metaphor(tx: string, direct: [string, string][]): MetaHit | undefined {
  const raw = tx.split(/\s+/);
  const wordAt = (idx: number) => { let n = 0; for (const w of raw) { if (n + w.length >= idx) return w; n += w.length + 1; } return raw[0]; };
  const d = tx.match(DREAM_RE);
  if (d && d.index != null) { for (const w0 of tx.slice(d.index + d[0].length).split(/\s+/).slice(0, 6)) { const w = norm(w0).replace(/(nya|ku|mu)$/, ''); const n = (PROP_SYN[w] && PROPS_ALL[PROP_SYN[w]]) ? PROP_SYN[w] : PROPS_ALL[w] ? w : undefined; if (n && !BUBBLE.has(n)) return { props: [], dream: n, expr: 'happy' }; } }
  if (direct.length >= 2) return;
  for (const m of META) { const k = tx.match(m.re); if (!k || k.index == null) continue; if (/(tidak|belum|bukan|tak|jangan)\s+(\S+\s+)?$/i.test(tx.slice(0, k.index))) continue; const w = wordAt(k.index); return { props: m.props.filter(p => PROPS_ALL[p]).slice(0, 2 - direct.length).map(p => [p, w] as [string, string]), emote: m.emote, expr: m.expr }; }
  return;
}

const canonOf = (a: Actor) => a.name ?? '';
const persons = (sc: Scene) => sc.actors.filter(a => a.kind === 'person');
function freeSlot(sc: Scene, ground: boolean): SlotName | undefined {
  const taken = new Set(sc.actors.map(a => a.slot)); const P = persons(sc); const L = P[0];
  const right = !L || !/right/.test(L.slot);
  if (ground) {
    const side = (k: string) => P.some(p => (k === 'C' ? !/left|right/.test(p.slot) : p.slot.includes(k === 'L' ? 'left' : 'right')));
    const pref: [SlotName, string][] = right ? [['ground-right', 'R'], ['ground-left', 'L'], ['ground', 'C']] : [['ground-left', 'L'], ['ground-right', 'R'], ['ground', 'C']];
    return pref.find(([s, k]) => !taken.has(s) && !side(k))?.[0];
  }
  const pref: SlotName[] = right ? ['mid-right', 'top-right', 'mid-left', 'top-left', 'top', 'mid'] : ['mid-left', 'top-left', 'mid-right', 'top-right', 'top', 'mid'];
  // di atas kepala tokoh hanya baris paling atas (baris tengah menutupi wajah)
  const head = (s: SlotName) => s.startsWith('mid') && P.some(p => (s === 'mid' ? !/left|right/.test(p.slot) : p.slot.includes(s.slice(4))));
  return pref.find(s => !taken.has(s) && !head(s));
}

export interface SaidReport { scene: number; missing: string[] }
/**
 * Pastikan benda yang disebut tampil & muncul saat diucapkan.
 * bgHas: benda yang sudah ada di gambar latar (sofa di ruang tamu, dst.)
 */
export function ensureSaid(plan: Plan, textOf: TextOf, bgHas: (bg: string) => string[]): SaidReport[] {
  const rep: SaidReport[] = [];
  plan.scenes.forEach((sc, si) => {
    if (sc.interact || sc.timelapse || sc.map) return;
    const tx = (sc.text || textOf(plan, sc) || '').trim(); if (!tx) return;
    if (!sc.text) sc.text = tx;
    const direct = mentions(tx); const mh = metaphor(tx, direct); const ms = [...direct, ...(mh?.props ?? [])];
    const leadM = persons(sc).find(p => !['baby', 'toddler', 'ghost'].includes(p.character ?? ''));
    if (mh && leadM) {
      if (mh.expr && (!leadM.expr || leadM.expr === 'neutral' || leadM.expr === 'talk')) leadM.expr = mh.expr as Actor['expr'];
      if (mh.emote && !leadM.emote && !leadM.chore) { leadM.emote = mh.emote as Actor['emote']; leadM.emoteAt = Math.min(sc.end - 1, sc.start + .6); }
    }
    if (mh?.dream && leadM && !sc.actors.some(a => a.name === 'thought')) {
      sc.actors = sc.actors.filter(a => a.kind !== 'prop' || !!a.say); // benda pengisi disingkirkan, fokus ke gelembung mimpi
      const side = /right/.test(leadM.slot) ? 'top-left' : 'top-right';
      sc.actors.push({ kind: 'prop', name: 'thought', inside: mh.dream, slot: side as SlotName, anim: 'pop', size: .8, enterAt: Math.min(sc.end - 1.2, sc.start + .5) });
      leadM.expr = 'happy'; if ((leadM.pose ?? 'idle') === 'idle') leadM.pose = 'think';
    }
    if (!ms.length) return;
    const used = inFrame(sc); bgHas(sc.bg).forEach(n => used.add(n));
    let added = 0; const miss: string[] = []; const toks = tx.split(/\s+/).map(norm);
    const lead = persons(sc).find(p => !['baby', 'toddler', 'ghost'].includes(p.character ?? ''));
    for (const [name, word] of ms) {
      const have = sc.actors.find(a => a.kind === 'prop' && canonOf(a) === name);
      if (have) { if (!have.say) have.say = word; continue; }
      if (used.has(name) || NO_ADD.has(name)) continue;
      if (name === 'water' && /^(river|ocean|beach|underwater|sawah|sea)$/.test(sc.bg)) continue;
      if (/^(underwater|ocean)$/.test(sc.bg) && /^(plane|car|train|bus|truck|taxi|angkot|motor|bicycle|helicopter)$/.test(name)) continue; // pesawat di laut = puing (flatAct), bukan pesawat terbang
      // "membawa piala" → dipegang tokoh utama (benda kecil, tangan bebas)
      const wi = toks.indexOf(norm(word)); const verb = wi > 0 && (HOLDV.test(toks[wi - 1]) || (wi > 1 && HOLDV.test(toks[wi - 2])));
      if (verb && lead && !lead.holds && !lead.chore && !lead.carry && !GROUND.has(name) && !NO_HOLD_POSE.has(lead.pose ?? '') && (lead.shot ?? 'full') !== 'close') {
        lead.holds = name; if ((lead.pose ?? 'idle') === 'idle' || lead.pose === 'hips') lead.pose = 'hold'; lead.events = (lead.events ?? []).filter(e => !e.pose); used.add(name); continue;
      }
      if (added >= 2 || (sc.stage && added >= 1)) { miss.push(word); continue; }
      let props = sc.actors.filter(a => a.kind === 'prop' && !BUBBLE.has(canonOf(a)));
      if (props.length >= 3) { // penuh: buang benda pengisi yang tidak disebut kalimat
        const filler = props.find(a => !a.say); if (!filler) { miss.push(word); continue; }
        sc.actors = sc.actors.filter(a => a !== filler); props = props.filter(a => a !== filler);
      }
      const ground = GROUND.has(name) && !sc.set; const slot = freeSlot(sc, ground) ?? (ground ? freeSlot(sc, false) : undefined);
      if (!slot) { miss.push(word); continue; }
      const onGround = slot.startsWith('ground');
      const lag = sc.actors.filter(a => a.say === word).length * .55;
      sc.actors.push({ kind: 'prop', name, slot, anim: 'pop', sayLag: lag || undefined, size: slot === 'ground' ? .5 : onGround ? (BIG.has(name) ? .85 : .7) : (BIG.has(name) ? .7 : .58), say: word });
      added++;
    }
    // kamera dekat (aksi/dorong) memotong benda yang baru ditambah → kamera maju pelan saja
    if (added && /^(action|push|zoom-fast|orbit|reveal|rack)$/.test(sc.camera ?? '')) { sc.camera = 'dolly-in'; delete sc.focus; }
    if (miss.length) rep.push({ scene: si, missing: miss });
  });
  return rep;
}

// ---------- Tahap 5: hewan sebagai tokoh (dongeng/fabel) ----------
const SMALL_ANIMAL = new Set(['ant', 'mosquito', 'bee', 'mouse', 'frog', 'lizard', 'goldfish']);
const HUMAN_RE = /\b(petani|manusia|orang|pemburu|anak-anak|raja|ratu|ibu|ayah|kakek|nenek|warga|penduduk|nelayan|pak|bu|pemilik)\b/i;
const SPEAK_RE = /\b(berkata|bertanya|menjawab|berteriak|berseru|berbisik|kata|ujar|sahut|menyapa|membujuk|menipu|merayu|memohon)\b/i;
const animalOf = (w: string): string | undefined => { let k = w.toLowerCase().replace(/[^a-z-]/g, '').replace(/(nya|lah)$/, ''); const rd = k.match(/^([a-z]+)-\1$/); if (rd && rd[1] !== 'kura') k = rd[1]; const v = HEWAN_SYN[k] ?? (HEWAN[k] ? k : undefined); return v && HEWAN[v] ? v : undefined; };
/** hewan yang disebut di kalimat, urut kemunculan */
function animalsIn(tx: string): string[] { const out: string[] = []; for (const w of tx.split(/\s+/)) { const a = animalOf(w); if (a && !out.includes(a)) out.push(a); } return out; }
/**
 * Naskah dongeng ("Si Kancil", "Sang Buaya") → hewan bernama menjadi pemeran: berdiri di tanah, saling berhadapan,
 * yang berbicara mulutnya bergerak; adegan tanpa nama hewan meneruskan pemeran adegan sebelumnya.
 */
export function animalCast(plan: Plan, textOf: TextOf) {
  const all = plan.scenes.map(sc => sc.text || textOf(plan, sc)).join(' ');
  const named = new Set<string>(); for (const m of all.matchAll(/\b(si|sang)\s+([a-z-]+)/gi)) { const a = animalOf(m[2]); if (a) named.add(a); }
  if (!named.size) return;
  let prev: string[] = []; const seen = new Set<string>(); const sideOf = new Map<string, 'L' | 'R'>();
  for (const sc of plan.scenes) {
    if (sc.interact || sc.map) continue; const tx = sc.text || textOf(plan, sc);
    const plain = tx.replace(/["“][^"”]*["”]/g, ' '); // kata di dalam kutipan bukan pemeran
    let cast = animalsIn(tx).filter(a => named.has(a));
    if (cast.length === 1 && prev.some(a => a !== cast[0]) && !HUMAN_RE.test(plain)) cast = [cast[0], ...prev.filter(a => a !== cast[0])].slice(0, 2); // lawan bicara tetap di layar
    if (!cast.length && !HUMAN_RE.test(plain)) cast = prev.slice(0, 2);
    if (!cast.length) continue;
    const human = HUMAN_RE.test(plain); if (human) cast = cast.slice(0, 1); else cast = cast.slice(0, 3);
    if (!human) sc.actors = sc.actors.filter(a => a.kind !== 'person'); else for (const p of persons(sc)) p.slot = 'left';
    sc.actors = sc.actors.filter(a => a.kind !== 'prop' || !cast.includes(a.name ?? ''));
    delete sc.set; delete sc.stage; delete sc.crowd;
    // yang berbicara: hewan yang disebut tepat sebelum kata kerja bicara, atau kalimat berkutip → hewan pertama
    const sp = tx.match(SPEAK_RE); let speaker: string | undefined;
    if (sp && sp.index != null) { const before = animalsIn(tx.slice(0, sp.index)).filter(a => cast.includes(a)); speaker = before[before.length - 1] ?? cast[0]; } else if (/["“”]/.test(tx)) speaker = cast[0];
    // sisi tetap per pemeran (pertama muncul = kiri, kedua = kanan) supaya tidak bertukar tempat antar adegan
    for (const a of cast) if (!sideOf.has(a)) sideOf.set(a, sideOf.size % 2 ? 'R' : 'L');
    if (cast.length === 2 && sideOf.get(cast[0]) === 'R' && sideOf.get(cast[1]) !== 'R') cast.reverse();
    const slots: SlotName[] = human ? ['ground-right'] : cast.length === 1 ? ['ground'] : ['ground-left', 'ground-right', 'ground'];
    cast.forEach((a, i) => {
      const big = /^(elephant|camel|horse|cow|buffalo|crocodile)$/.test(a), small = SMALL_ANIMAL.has(a);
      sc.actors.push({ kind: 'prop', name: a, slot: slots[i], size: (small ? .85 : big ? .95 : 1.1) * (i === 2 ? .7 : 1), flip: slots[i] === 'ground-right' && !human ? true : undefined,
        say: '-', speak: a === speaker || undefined, anim: seen.has(a) ? 'none' : 'pop' });
      seen.add(a);
    });
    if (sc.camera === 'action') sc.camera = 'dolly-in';
    prev = [...cast, ...prev.filter(a => !cast.includes(a))].slice(0, 2);
  }
}
