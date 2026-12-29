/**
 * Kartun Flat: penyelaras adegan ↔ kalimat (dipanggil dari enliven).
 *  A. latar ikut kalimat (dapur → dapur, "gaji naik" saat kerja dari rumah ≠ bank), variasi ruang tamu, rumah tidak muncul saat di dalam rumah
 *  B. tokoh memerankan kalimat (begadang → duduk lelah di meja, berantakan → lantai berserakan, pertanyaan → berpikir + tanda tanya)
 *  C. suasana: cerita sedih/tegang tanpa senyum lebar, hati, sorak
 *  D. benda cocok kalimat (uang di dapur dibuang), angka jadi benda (slip/koin/grafik/jam), bukan tulisan layar
 *  E. tidak ada adegan kosong
 *  F. lapisan depan (tanaman, rumput, daun) untuk kedalaman
 *  G. benda penyambung antar adegan & kamera puncak
 */
import { pickKeyword } from './enliven';
import { once } from './variety';
const OUT_VAR = new Set(['cafe', 'shop', 'park', 'road', 'field', 'gym', 'bus-stop', 'salon', 'warung', 'gang', 'gang-night', 'city-day', 'market', 'hospital', 'classroom', 'beach', 'sawah', 'masjid', 'sekolah']);
import type { Plan, Scene, Actor, SlotName } from './motionlib';
import type { BgName, FgName } from './backgrounds';
import type { PoseName, ExprName } from './character';
import { matchProp, PROPS_ALL } from './props';
import { guessMood } from './music';
import { CHORE_PROPS } from './chores';

type R = () => number;
type TextOf = (plan: Plan, sc: Scene) => string;

// ---------------- A. tempat ----------------
const PLACE: [RegExp, BgName][] = [
  [/(\bpabrik\b|\bburuh\b|karyawan pabrik|gudang|produksi massal|jalur produksi)/i, 'factory'],
  [/(\bkafe\b|\bcafe\b|kedai kopi|coffee shop|\bngopi\b|\bbarista\b|\brestoran\b|rumah makan)/i, 'cafe'],
  [/(minimarket|supermarket|swalayan|toko kelontong|\bindomaret|\balfamart|di toko\b|ke toko\b|rak toko)/i, 'shop'],
  [/(\btaman\b|\bjogging\b|lari pagi|joging)/i, 'park'],
  [/(\bhalte\b|menunggu bus|menunggu angkot|naik bus|terminal bus)/i, 'bus-stop'],
  [/(rumah sakit|\bdokter\b|klinik|puskesmas|\bpasien\b|dirawat|opname|\bigd\b)/i, 'hospital'],
  [/(\bdapur\b|memasak|\bmasak\b|menggoreng|membuat kopi|bikin kopi|menyeduh|\bkulkas\b|cuci piring|mencuci piring)/i, 'kitchen'],
  [/(kamar tidur|\bkamar\b|begadang|\btidur\b|tertidur|\bkasur\b|mengantuk|ngantuk|insomnia|bangun pagi|terbangun|ranjang)/i, 'bedroom'],
  [/(ruang tamu|\bsofa\b|nonton tv|menonton tv|televisi|ruang keluarga)/i, 'livingroom'],
  [/(panggilan darurat|\bradar\b|menara kontrol|pengatur lalu lintas udara|kontak (radio )?(terputus|hilang)|sinyal (terakhir|hilang)|transponder|ruang kendali|ruang kontrol)/i, 'control-room'],
  [/(naik pesawat|di (dalam )?pesawat|dalam penerbangan|kabin pesawat|pramugari|lepas landas|mendarat di|terbang (ke|menuju)\b)/i, 'plane-cabin'],
  [/(naik kereta|di (dalam )?kereta|gerbong|\bkrl\b|commuter ?line|kereta (api|cepat)|\bwhoosh\b)/i, 'train'],
  [/(bandara|terminal keberangkatan|\bpenumpang\b|check-in|\bboarding\b|ruang tunggu)/i, 'airport'],
  [/(\bkantor\b|\brapat\b|meeting|atasan|\bbos\b|rekan kerja|ruang kerja kantor)/i, 'office'],
  [/(\bbank\b|\batm\b|teller)/i, 'bank'],
  [/(\bpasar\b|pedagang pasar|lapak)/i, 'market'],
  [/\bwarung\b/i, 'warung'],
  [/(\bkelas\b|\bguru\b|\bmurid\b|\bujian\b)/i, 'classroom'],
  [/\bsekolah\b/i, 'sekolah'],
  [/(masjid|musala|mushola|musholla)/i, 'masjid'],
  [/(\bsawah\b|\bpetani\b|\bpanen\b)/i, 'sawah'],
  [/(\bpantai\b)/i, 'beach'],
  [/(\bkos\b|\bkost\b|indekos)/i, 'kos'],
  [/(jalan raya|\bmacet\b|kemacetan|lalu lintas|lampu merah|menyeberang jalan|di jalan\b|pinggir jalan|trotoar)/i, 'road'],
  [/(lapangan|stadion|sepak bola|sepakbola|\bfutsal\b|\bbola\b|pertandingan)/i, 'field'],
  [/(\bgym\b|pusat kebugaran|\bfitness\b|angkat beban|nge-?gym)/i, 'gym'],
  [/(\bsalon\b|potong rambut|pangkas rambut|barbershop|tukang cukur|creambath|\bmakeup\b|merias)/i, 'salon'],
  [/(\bkebun\b|berkebun|\bladang\b|bercocok tanam|menanam sayur|tanaman sayur)/i, 'garden'],
  [/\bgang\b/i, 'gang'],
  [/(\bhutan\b|rimba)/i, 'forest'],
  [/(\bdesa\b|\bkampung\b)/i, 'village'],
];
/** latar sehari-hari yang boleh diganti mengikuti kalimat (latar dramatis seperti laut/angkasa dibiarkan) */
const EVERYDAY = new Set<string>(['airport', 'plane-cabin', 'train', 'control-room', 'plain', 'kitchen', 'livingroom', 'bedroom', 'office', 'bank', 'market', 'hospital', 'classroom', 'warung', 'kos', 'sekolah', 'gang', 'city-day', 'masjid', 'village', 'sawah', 'pangkalan-ojek', 'cafe', 'shop', 'park', 'road', 'factory', 'field', 'gym', 'bus-stop', 'salon', 'garden']);
export const INDOOR = new Set<string>(['airport', 'plane-cabin', 'train', 'control-room', 'kitchen', 'livingroom', 'bedroom', 'office', 'bank', 'hospital', 'classroom', 'kos', 'dark-room', 'haunted-house', 'cafe', 'shop', 'factory', 'gym', 'salon']);
const HOME_ROOMS = new Set<string>(['kitchen', 'livingroom', 'bedroom', 'kos']);
export const HOME_RE = /(dari rumah|di rumah|dalam rumah|di dalam rumah|\bwfh\b|rumahnya sendiri|seisi rumah|rumah berantakan|rumah (jadi |menjadi )?(kotor|bersih|rapi|sepi|ramai))/i;

/** A. latar mengikuti kalimat + kesinambungan + variasi + rumah tidak muncul saat di dalam rumah */
export function flatPlace(plan: Plan, textOf: TextOf, r: R) {
  const S = plan.scenes; const all = S.map(sc => textOf(plan, sc)).join(' ');
  const homeStory = HOME_RE.test(all) || /(bekerja dari rumah|kerja dari rumah|ibu rumah tangga|keluarga|suami|istri|bayi|anak)/i.test(all);
  let prevHome: BgName | undefined;
  S.forEach(sc => {
    if (sc.interact || sc.set) return; const tx = textOf(plan, sc);
    if (EVERYDAY.has(sc.bg)) {
      let hit: BgName | undefined;
      for (const [re, bg] of PLACE) { if (!re.test(tx)) continue; if (bg === 'office' && (HOME_RE.test(tx) || /(dari rumah|wfh)/i.test(all) && !/\bkantor\b/i.test(tx))) continue; hit = bg; break; }
      if (!hit && /(dari rumah|di rumah|\bwfh\b)/i.test(tx) && !HOME_ROOMS.has(sc.bg)) hit = 'livingroom';
      if (hit) sc.bg = hit;
      else if (!PLACE.some(([re, bg]) => bg === sc.bg && re.test(tx)) && homeStory && sc.bg !== 'plain' && !HOME_ROOMS.has(sc.bg) && INDOOR.has(sc.bg)) {
        // latar umum (bank, kantor, ...) tanpa alasan di kalimat, padahal cerita di rumah → tetap di rumah
        sc.bg = prevHome === 'bedroom' || prevHome === 'livingroom' ? prevHome : 'livingroom';
      }
    }
    if (HOME_ROOMS.has(sc.bg)) prevHome = sc.bg;
  });
  // variasi: ruang yang sama berulang → warna dinding / perabot berbeda tiap 2 adegan
  const count: Record<string, number> = {}; const off = once('flat:bgvar', [0, 1, 2, 3] as const, r); let run = 0;
  S.forEach((sc, i) => {
    const same = i > 0 && S[i - 1].bg === sc.bg;
    run = same ? run + 1 : 0;
    if (!same || run % 2 === 0) count[sc.bg] = (count[sc.bg] ?? -1) + 1;
    if (HOME_ROOMS.has(sc.bg) || sc.bg === 'office') sc.bgVar = (count[sc.bg] + off) % 4;
    else if (OUT_VAR.has(sc.bg) && sc.bgVar == null) sc.bgVar = off; // luar ruangan: warna sama sepanjang video, berbeda antar video
    // ruang sama berturut-turut → sudut lain (latar dicerminkan) + tokoh tunggal lebih dekat
    if (same && run % 2 === 1 && FLIP_OK.has(sc.bg) && !sc.set) {
      sc.bgFlip = true; const ps = sc.actors.filter(a => a.kind === 'person');
      if (ps.length === 1 && !ps[0].chore && !ps[0].carry && (ps[0].shot ?? 'full') === 'full' && r() < .6) ps[0].shot = 'medium';
    }
  });
  // sedang di dalam rumah → benda "rumah" tidak muncul tiba-tiba
  S.forEach(sc => {
    const tx = textOf(plan, sc);
    if (INDOOR.has(sc.bg) || HOME_RE.test(tx)) sc.actors = sc.actors.filter(a => a.kind !== 'prop' || (matchProp(a.name) ?? a.name) !== 'house' || sc.actors.length === 1 && !INDOOR.has(sc.bg));
  });
}
const FLIP_OK = new Set(['livingroom', 'bedroom', 'kitchen', 'kos', 'office', 'hospital', 'classroom', 'warung', 'gang', 'sawah', 'village', 'forest', 'beach', 'city-day', 'city-night', 'control-room']);
/** rumah/toko berpintu digambar di luar: latar dalam ruangan diganti latar luar */
export function outdoorFor(kind: string, bg: string): BgName | undefined {
  if (!INDOOR.has(bg) && bg !== 'plain') return;
  return kind === 'store' ? 'city-day' : 'village';
}

// ---------------- B/C/D/E/F/G ----------------
/** kalimat penanda waktu berlalu */
export const TIMEPASS_RE = /(\b(tahun|dekade|bulan|minggu|pekan|hari|abad|waktu|musim)(-\w+)?\s+(pun\s+|terus\s+)?(ber)?lalu|(bertahun|berbulan|berminggu|berhari)-(tahun|bulan|minggu|hari)\s+(kemudian|berlalu|lamanya)|(beberapa|\d+|satu|dua|tiga|lima|sepuluh|puluhan)\s+(tahun|bulan|minggu|hari|dekade)\s+kemudian|waktu terus berjalan|seiring berjalannya waktu)/i;
const TIRED_RE = /(begadang|mengantuk|ngantuk|kelelahan|\blelah\b|capek|\bletih\b|\blesu\b|kurang tidur|terjaga semalaman)/i;
const MESS_RE = /(berantakan|acak-acakan|berserakan|\bkotor\b|kapal pecah|sampah (di mana-mana|berserakan)|tidak terurus)/i;
const Q_RE = /(\?|^\s*(kenapa|mengapa|bagaimana|apakah|apa yang|siapa|kapan|di mana|benarkah|bisakah)\b)/i;
const GREET_RE = /(\bhalo\b|\bhai\b|selamat (pagi|siang|sore|malam|datang)|menyapa|\bsapa\b|dadah|perkenalkan|kenalan|sampai jumpa|\bbye\b|melambai|assalamualaikum)/i;
const NEG_RE = /(sedih|menangis|marah|kecewa|menghilang|\bhilang\b|lenyap|jatuh(?! cinta| hati)|tewas|meninggal|wafat|tragedi|tragis|bencana|gagal|bangkrut|\brugi\b|kecelakaan|darurat|takut|cemas|khawatir|misteri|tidak pernah ditemukan|duka|korban|hancur|sakit|menderita|kesepian|\bsepi\b|sunyi|hampa|sendirian|putus asa|stres|terpuruk|kehilangan|ditipu|penipuan|utang menumpuk|terjerat|dipecat|\bphk\b)/i;
const POS_RE = /(bahagia|senang|gembira|berhasil|sukses|menang|\blega\b|tersenyum|tertawa|bersyukur|alhamdulillah|akhirnya bisa|bangga|naik|hore|cuan|untung|cinta|jatuh hati)/i;
const HAPPY_EXPR = new Set<string>(['happy', 'wink', 'smirk']);
const HAPPY_POSE = new Set<string>(['cheer', 'jump', 'dance', 'clap', 'wave', 'raisehands', 'fistpump', 'heart', 'thumbsup', 'flex', 'beckon', 'welcome']);
const HAPPY_PROP = new Set<string>(['heart', 'sparkle', 'gift', 'crown']);

/** kelompok benda yang sering salah tempat: hanya boleh tampil bila kalimat menyebut topiknya */
const TOPIC: { props: string[]; re: RegExp }[] = [
  { props: ['money', 'coin', 'coins', 'money-stack', 'wallet', 'piggy', 'card', 'gold', 'safe', 'receipt', 'calculator'], re: /(uang|gaji|\brp\b|rupiah|harga|biaya|bayar|\bbeli|belanja|\bjual|untung|\brugi|mahal|murah|tabung|hutang|utang|kredit|cicil|modal|bisnis|dolar|ekonomi|termahal|\bkaya\b|miskin|bonus|investasi|saham|\bbank|\bdana\b|duit|ongkos|tagihan|pajak|\bjuta|\bribu|miliar|triliun|keuangan|pendapatan|penghasilan|persen|dompet|celengan|emas|kasir)/i },
  { props: ['heart'], re: /(cinta|sayang|kasih|rindu|menikah|pacar|romantis|\bsuka\b|peduli|jantung|hati|\blike\b|komentar|bahagia)/i },
  { props: ['gift', 'crown'], re: /(hadiah|kado|ulang tahun|menang|juara|raja|ratu|bonus|kejutan)/i },
  { props: ['mask'], re: /(masker|virus|covid|pandemi|penyakit|\bflu\b|batuk|polusi|\basap\b|kuman|bersin)/i },
  { props: ['clock', 'hourglass', 'alarm-clock', 'calendar'], re: /(\bjam\b|waktu|menit|detik|\bhari\b|tahun|bulan|minggu|\blama\b|sore|pagi|malam|siang|terlambat|tenggat|deadline|dekade|abad|sejak|berjam|tanggal|setiap|sampai|berlalu|kapan|segera|cepat)/i },
  { props: ['chart-up', 'chart-down', 'percent'], re: /(naik|turun|persen|%|meningkat|menurun|grafik|tumbuh|anjlok|bertambah|berkurang|data|statistik|angka)/i },
  { props: ['sword', 'shield', 'cannon', 'skull', 'coffin', 'tombstone'], re: /(perang|pedang|serang|pertempuran|mati|tewas|kubur|makam|meninggal|hantu|seram|bajak|bahaya|tentara|prajurit)/i },
];
/** kata di kalimat → benda (untuk mengisi adegan / mengganti benda yang salah) */
const NOUNS: [RegExp, string][] = [
  [/(serpihan|puing|bangkai|reruntuhan|terdampar)/i, 'debris'], [/(kapal selam|bawah laut|dasar laut|kedalaman laut)/i, 'submarine'], [/satelit/i, 'satellite'], [/(\bradar\b|sinyal|transponder|kontak radio)/i, 'radar'],
  [/((pencarian|mencari|tim sar|evakuasi)[^.]*(laut|samudra|perairan)|(laut|samudra|perairan)[^.]*(pencarian|mencari))/i, 'search-ship'], [/(wawancara|konferensi pers|pernyataan resmi|juru bicara)/i, 'microphone'],
  [/(berita|wartawan|\bmedia\b|dilaporkan|kabar)/i, 'newspaper'], [/(teropong|mengamati|mengintai)/i, 'binoculars'], [/(pelampung|tenggelam|penyelamatan)/i, 'life-buoy'], [/(bandara|menara kontrol)/i, 'control-tower'],
  [/(kopi|teh|minum|secangkir)/i, 'cup'], [/(laptop|komputer|mengetik)/i, 'laptop'], [/(\bhp\b|ponsel|handphone|telepon|pesan|chat)/i, 'phone'], [/(buku|membaca|belajar)/i, 'book'],
  [/(\bjam\b|waktu|terlambat|menit)/i, 'clock'], [/(kalender|tanggal|tahun|dekade|bulan)/i, 'calendar'], [/(\bide\b|gagasan|solusi|rahasia|tips|cara)/i, 'bulb'], [/(cari|mencari|pencarian|selidik|teori|menyelidiki)/i, 'magnifier'],
  [/(bajak|pembajakan|bahaya|darurat|waspada|ancaman|peringatan)/i, 'warning'], [/(pesawat|terbang|penerbangan)/i, 'plane'], [/(kapal|laut|samudra|pelayaran)/i, 'ship'], [/(rumah sakit|obat|sakit)/i, 'pills'],
  [/(gaji|uang|\brp\b|rupiah|tabungan|biaya)/i, 'money'], [/(sampah|berantakan|kotor)/i, 'trash-can'], [/(tidur|mengantuk|begadang)/i, 'alarm-clock'], [/(cinta|sayang|menikah)/i, 'heart'],
  [/(hadiah|kado)/i, 'gift'], [/(dunia|global|negara)/i, 'globe'], [/(makan|nasi|lapar)/i, 'plate'], [/(hujan|badai|cuaca)/i, 'rain-cloud'], [/(api|kebakaran)/i, 'fire'],
];
const BUBBLE = new Set(['thought', 'speech']);
const canon = (a: Actor) => matchProp(a.name) ?? a.name ?? '';
const persons = (sc: Scene) => sc.actors.filter(a => a.kind === 'person');
const leadOf = (sc: Scene) => persons(sc).find(a => !['baby', 'toddler', 'ghost'].includes(a.character ?? ''));
const has = (name: string) => !!PROPS_ALL[name];
const FG_FOR: Partial<Record<string, FgName>> = { livingroom: 'plant', bedroom: 'plant', office: 'plant', kos: 'plant', classroom: 'books', forest: 'leaves', village: 'grass', sawah: 'grass', mountain: 'grass', river: 'grass', beach: 'palm', 'forest-night': 'leaves', enchanted: 'leaves', prehistoric: 'grass', masjid: 'grass', graveyard: 'fog', 'haunted-house': 'cobweb', 'dark-room': 'cobweb', 'sky-day': 'clouds', 'sky-night': 'clouds' };

function relevant(name: string, tx: string): boolean {
  const g = TOPIC.find(x => x.props.includes(name)); return !g || g.re.test(tx);
}
function nounProp(tx: string, sc: Scene): string | undefined {
  const used = new Set([...sc.actors.map(canon), ...sc.actors.map(a => matchProp(a.holds) ?? '')]);
  for (const [re, p] of NOUNS) if (re.test(tx) && has(p) && !used.has(p) && relevant(p, tx)) return p;
  return undefined;
}
function freeTop(sc: Scene): SlotName {
  const L = leadOf(sc); const taken = new Set(sc.actors.map(a => a.slot));
  const pref: SlotName[] = L && L.slot.includes('right') ? ['top-left', 'mid-left', 'top-right', 'top'] : ['top-right', 'mid-right', 'top-left', 'top'];
  return pref.find(s => !taken.has(s)) ?? 'top';
}
function numberProp(tx: string): string | undefined {
  if (!/\d|persen|setengah|separuh|dua kali|lipat|dekade|abad|bertahun|berbulan/i.test(tx)) return;
  if (/(\d+\s*(%|persen)|persen)/i.test(tx)) return /(naik|meningkat|bertambah|tumbuh|melonjak|lebih banyak)/i.test(tx) ? 'chart-up' : /(turun|anjlok|berkurang|merosot|menyusut|hilang)/i.test(tx) ? 'chart-down' : 'percent';
  if (/(\brp\b|rupiah|juta|ribu|miliar|triliun|dolar|gaji|uang|harga|biaya)/i.test(tx)) return 'money-stack';
  if (/\d+\s*(jam|menit|detik)/i.test(tx)) return 'clock';
  if (/(\d+\s*(hari|minggu|bulan|tahun|dekade|abad))|tahun \d{3,4}|\b(19|20)\d\d\b|dekade|abad|bertahun|berbulan/i.test(tx)) return 'calendar';
  return;
}

/** kata → gerakan tangan (+ ekspresi) tokoh utama, muncul saat kata diucapkan */
const GESTURES: [RegExp, string, string?][] = [
  [/\b(jangan|hindari|stop|berhenti|dilarang|larang|awas|hati-hati)\b/i, 'stop', 'worry'],
  [/\b(rahasia|diam-diam|sst|ssst|jangan bilang|bisik)\w*/i, 'shush', 'smirk'],
  [/\b(hormat|upacara|siap laksanakan|bendera|pahlawan)\b/i, 'salute'],
  [/\b(kuat|perkasa|semangat|bertenaga|otot|fit|bugar)\b/i, 'flex', 'happy'],
  [/\b(cinta|sayang|mencintai|menyayangi|kasih sayang|jatuh hati)\b/i, 'heart', 'happy'],
  [/\b(ayo|mari|yuk|ajak|mengajak|ikuti)\b/i, 'beckon', 'happy'],
  [/\b(selamat datang|inilah|perkenalkan|kenalkan|ini dia)\b/i, 'welcome', 'happy'],
  [/\b(berhasil|sukses|menang|juara|lulus|tercapai|akhirnya bisa)\b/i, 'fistpump', 'happy'],
  [/\b(setuju|oke|mantap|bagus|benar sekali|tepat|rekomendasi|terbaik)\b/i, 'thumbsup', 'happy'],
  [/\b(menolak|tidak mau|ogah|cemberut|ngambek|kesal|keras kepala|gengsi)\b/i, 'armscross', 'angry'],
];
/** kalimat penegas: seruan, kata penekanan, atau kalimat sangat pendek */
const PENEGAS_RE = /!\s*$|\b(ingat|ingatlah|penting|jangan|harus|wajib|kunci(nya)?|rahasia(nya)?|intinya|faktanya|justru|stop|berhenti|cukup|camkan|catat|hati-hati|awas|percayalah|ternyata|satu hal)\b|^\s*(\S+\s+){0,2}\S+[.!?]?\s*$/i;
export function flatAct(plan: Plan, textOf: TextOf, r: R, style: string) {
  const S = plan.scenes; const all = S.map(sc => textOf(plan, sc)).join(' ');
  const mood = guessMood(all); const darkPlan = mood === 'sad' || mood === 'tense' || mood === 'horror';
  const flat = style === 'flat' || style === 'stickman' || style === 'papercut';
  plan.sfx = plan.sfx ?? [];
  S.forEach((sc, i) => {
    if (sc.interact) return; const tx = textOf(plan, sc); const L = leadOf(sc);
    const t0 = Math.max(L?.enterAt ?? sc.start, sc.start);
    // ---- B. lelah / begadang ----
    if (L && TIRED_RE.test(tx) && !/(tidak (lagi )?(lelah|capek|mengantuk))/i.test(tx)) {
      L.expr = 'sleepy'; L.events = (L.events ?? []).map(e => ({ ...e, expr: undefined }));
      if (!L.chore) { L.pose = 'idle'; L.events = [{ t: +(t0 + .4).toFixed(2), pose: 'yawn' }, ...(sc.end - t0 > 3 ? [{ t: +(t0 + 2.2).toFixed(2), pose: 'sad' as PoseName }] : [])]; }
      if (!L.emote || L.emote === 'sparkle' || L.emote === 'love') { L.emote = /(mengantuk|ngantuk|begadang|kurang tidur|terjaga)/i.test(tx) ? 'zzz' : 'sweat'; L.emoteAt = +(t0 + .8).toFixed(2); }
    }
    // ---- B. rumah berantakan ----
    if (MESS_RE.test(tx) && (INDOOR.has(sc.bg) || HOME_RE.test(tx))) { sc.mess = true; if (!INDOOR.has(sc.bg)) sc.bg = 'livingroom'; }
    // ---- B. pertanyaan → berpikir + tanda tanya, bukan melambai ----
    if (L && !L.chore && Q_RE.test(tx)) {
      L.pose = 'think'; L.events = (L.events ?? []).filter(e => !e.pose); L.expr = 'think';
      if (!L.emote || !['question', 'shock', 'dizzy'].includes(L.emote)) { L.emote = 'question'; L.emoteAt = +(t0 + .5).toFixed(2); }
      if (sc.end - t0 > 3.2) L.events.push({ t: +(t0 + 2).toFixed(2), pose: 'scratch' });
    }
    // melambai hanya untuk sapaan
    if (!GREET_RE.test(tx)) for (const p of persons(sc)) {
      if (p.pose === 'wave') p.pose = i === 0 ? 'hips' : 'idle';
      p.events = (p.events ?? []).map(e => e.pose === 'wave' ? { ...e, pose: (Q_RE.test(tx) ? 'think' : r() < .5 ? 'hips' : 'present') as PoseName } : e);
    }
    // ---- B. gerakan dari kata di kalimat (melipat tangan, jangan, hormat, ssst, otot, hati, ajak, sambut, berhasil, setuju) ----
    if (L && !L.chore && !L.carry && (!L.pose || /^(idle|talk|hips|present|point|walk)$/.test(L.pose)) && !Q_RE.test(tx)) {
      const g = GESTURES.find(([re]) => re.test(tx));
      if (g) { const words = tx.split(/\s+/); const k = Math.max(0, words.findIndex(w => g[0].test(w))); const at = +Math.min(sc.end - 1, Math.max(t0 + .3, sc.start + (sc.end - sc.start) * (k + .3) / words.length)).toFixed(2);
        L.events = [...(L.events ?? []).filter(e => !e.pose || e.t < at - .5 || e.t > at + 2.2), { t: at, pose: g[1] as PoseName, ...(g[2] ? { expr: g[2] as ExprName } : {}) }].sort((a, b) => a.t - b.t);
        if (sc.end - at > 3.2) L.events.push({ t: +(at + 2.4).toFixed(2), pose: 'idle' }); }
    }
    // ---- C. suasana ----
    const neg = NEG_RE.test(tx) && !POS_RE.test(tx); const calm = darkPlan && !POS_RE.test(tx);
    if (neg || calm) {
      const ex: ExprName = neg ? (/(marah|kesal|geram)/i.test(tx) ? 'angry' : /(takut|cemas|khawatir|misteri|darurat)/i.test(tx) ? 'worry' : 'sad') : 'neutral';
      for (const p of persons(sc)) {
        if (!p.expr || HAPPY_EXPR.has(p.expr) || neg && p.expr === 'neutral') p.expr = ex === 'neutral' && p.expr === 'happy' ? 'worry' : ex;
        if (neg && !p.chore) p.events = (p.events ?? []).map(e => e.pose && /^(shrug|present|count|point|hips|scratch|lookfar)$/.test(e.pose) ? { ...e, pose: 'sad' as PoseName } : e);
        p.events = (p.events ?? []).map(e => ({ ...e, expr: e.expr && HAPPY_EXPR.has(e.expr) ? ex : e.expr, pose: e.pose && HAPPY_POSE.has(e.pose) ? (neg ? 'sad' : 'think') as PoseName : e.pose }));
        if (p.pose && HAPPY_POSE.has(p.pose)) p.pose = neg ? 'sad' : 'think';
        if (p.emote === 'love' || p.emote === 'sparkle') { delete p.emote; delete p.emoteAt; }
      }
      if (sc.crowd?.emote === 'love' || sc.crowd?.emote === 'sparkle') delete sc.crowd.emote;
      const rest = sc.actors.filter(a => !(a.kind === 'prop' && HAPPY_PROP.has(canon(a))));
      if (rest.length) sc.actors = rest;
      for (const a of sc.actors) if (a.kind === 'prop' && BUBBLE.has(canon(a)) && a.inside && HAPPY_PROP.has(matchProp(a.inside) ?? a.inside)) a.inside = 'question';
    }
    // ---- B2. dua tokoh saling berinteraksi (saling menghadap, yang diajak bicara bereaksi) ----
    const ps = persons(sc).filter(p => !['baby', 'toddler', 'ghost'].includes(p.character ?? '') && (p.shot ?? 'full') === 'full');
    const lis = L && ps.find(p => p !== L && !p.chore && !p.carry);
    if (L && lis && !sc.stage) {
      const col = (x: string) => x.includes('left') ? 0 : x.includes('right') ? 2 : 1; const lc = col(L.slot), mc = col(lis.slot);
      if (lc !== mc && !sc.set) { if (!L.chore) L.flip = lc > mc; lis.flip = mc > lc; delete L.gaze; delete lis.gaze; }
      const at = (d: number) => +Math.min(sc.end - .5, t0 + d).toFixed(2);
      const talk = /(berkata|bilang|bertanya|menjelaskan|menegur|memarahi|mengomel|mengobrol|ngobrol|bercerita|menasihati|membentak|berbicara|mengatakan|meminta|menyuruh|memberi tahu|curhat|berdebat|bertengkar)/i.test(tx);
      if (talk && L.expr !== 'angry' && !L.chore && (!L.expr || L.expr === 'neutral')) L.expr = 'talk';
      if (L.expr === 'angry' || /(marah|memarahi|membentak|mengomel|kesal|menegur)/i.test(tx)) { lis.expr = 'worry'; lis.events = [{ t: at(.9), pose: 'scratch' }, { t: at(2.4), pose: 'sad' }]; }
      else if (L.expr === 'sad' || /(menangis|sedih|kehilangan)/i.test(tx)) { lis.expr = 'worry'; lis.events = [{ t: at(1), pose: 'present' }]; }
      else if (Q_RE.test(tx)) { lis.expr = 'think'; lis.events = [{ t: at(1.6), pose: 'shrug' }]; }
      else if (POS_RE.test(tx) && !darkPlan) { lis.expr = 'happy'; lis.events = (lis.events ?? []).length ? lis.events : [{ t: at(1.2), pose: 'clap' }]; }
      else if (talk) { lis.expr = 'neutral'; lis.events = [{ t: at(1.4), pose: 'hips' }]; }
    }
    // ---- D. benda cocok kalimat ----
    if (sc.bg === 'underwater' || sc.bg === 'ocean') for (const a of sc.actors) if (a.kind === 'prop' && (canon(a) === 'plane' || canon(a) === 'plane-top') && (sc.bg === 'underwater' || /(jatuh|tenggelam|hilang|serpihan|puing)/i.test(tx))) a.name = 'debris';
    const bad = sc.actors.filter(a => a.kind === 'prop' && !BUBBLE.has(canon(a)) && !relevant(canon(a), tx));
    for (const b of bad) { const np = nounProp(tx, sc); if (np) { b.name = np; b.alive = b.alive ?? true; } else if (sc.actors.length > 1) sc.actors.splice(sc.actors.indexOf(b), 1); }
    for (const a of sc.actors) if (a.kind === 'prop' && BUBBLE.has(canon(a)) && a.inside) {
      const ins = matchProp(a.inside) ?? a.inside;
      if (!relevant(ins, tx) || ins === 'mask' && !/(masker|topeng|penyamaran|menyamar)/i.test(tx)) a.inside = nounProp(tx, sc) ?? 'question';
    }
    // angka → benda (bukan tulisan layar)
    if (flat) {
      // Stickman: kata penegas di atas HANYA di kalimat penegas (seruan, "ingat/jangan/harus/kuncinya…", kalimat sangat pendek)
      if (style === 'stickman' && PENEGAS_RE.test(tx)) { if (!sc.keyword) { const words = tx.replace(/[.!?,]+/g, ' ').trim().split(/\s+/); const w = (words.length <= 3 ? words.join(' ') : '') || pickKeyword(tx); if (w) sc.keyword = (w.toUpperCase() + (/!\s*$/.test(tx) ? '!' : /\?\s*$/.test(tx) ? '?' : '')).slice(0, 20); } }
      else { delete sc.keyword; delete sc.keywordAt; }
      const np = numberProp(tx);
      if (np && has(np) && !sc.actors.some(a => canon(a) === np || (np === 'money-stack' && /^(money|coins?|money-stack)$/.test(canon(a)))) && sc.actors.filter(a => a.kind === 'prop').length < 3 && !sc.stage)
        sc.actors.push({ kind: 'prop', name: np, slot: freeTop(sc), size: .7, anim: 'pop', alive: np !== 'calendar', enterAt: +Math.min(sc.end - 1, sc.start + .7).toFixed(2) });
    }
    // ---- E. tidak kosong ----
    const visible = sc.actors.filter(a => a.kind === 'person' || !BUBBLE.has(canon(a)) || a.inside);
    if (!visible.length && !sc.stage && !sc.crowd) {
      const prevL = i > 0 ? leadOf(S[i - 1]) : undefined;
      if (prevL && EVERYDAY.has(sc.bg) && !prevL.chore) sc.actors.unshift({ ...prevL, events: [], pose: 'idle', anim: 'none', enterAt: undefined, exitAt: undefined, exit: undefined, emote: undefined, emoteAt: undefined, holds: undefined });
      else { const np = nounProp(tx, sc) ?? 'question'; sc.actors.push({ kind: 'prop', name: np, slot: 'center', size: 1, anim: 'pop', alive: true, enterAt: sc.start + .3 }); }
    }
    // adegan sepi (hanya satu benda di latar polos/sehari-hari) → tokoh cerita ikut bereaksi
    if (flat && !persons(sc).length && !sc.stage && !sc.crowd && (EVERYDAY.has(sc.bg)) && sc.actors.filter(a => a.kind === 'prop' && !BUBBLE.has(canon(a))).length <= 1) {
      const cast = S.map(leadOf).find(Boolean);
      if (cast) { const pr = sc.actors.find(a => a.kind === 'prop'); const side: SlotName = pr && /right/.test(pr.slot) ? 'left' : pr && /left/.test(pr.slot) ? 'right' : 'left';
        if (pr && (pr.slot === 'center' || pr.slot === 'mid')) pr.slot = side === 'left' ? 'mid-right' : 'mid-left';
        const neg2 = NEG_RE.test(tx) || darkPlan;
        sc.actors.unshift({ kind: 'person', character: cast.character, look: cast.look, who: (cast as any).who, slot: side, shot: 'full', pose: Q_RE.test(tx) ? 'think' : neg2 ? 'sad' : 'idle', expr: Q_RE.test(tx) ? 'think' : neg2 ? 'worry' : 'neutral', flip: side === 'right', anim: 'none' } as Actor); }
    }
    // ---- waktu & cuaca (flat): malam/senja/hujan terlihat ----
    if (flat) {
      const night = /(malam|larut|dini hari|begadang|gelap gulita|tengah malam)/i.test(tx) && !/(semalam suntuk tidak|tadi malam)/i.test(tx), dusk = /(\bsore\b|senja|petang|magrib|maghrib|matahari terbenam)/i.test(tx);
      const NIGHT_BG: Partial<Record<string, BgName>> = { 'city-day': 'city-night', gang: 'gang-night', forest: 'forest-night', 'sky-day': 'sky-night' };
      if (night && !sc.set) { if (NIGHT_BG[sc.bg]) sc.bg = NIGHT_BG[sc.bg]!; else if (EVERYDAY.has(sc.bg) || sc.bg === 'plain') sc.tod = 'night'; }
      else if (dusk && !sc.set && (EVERYDAY.has(sc.bg) || sc.bg === 'beach')) sc.tod = 'dusk';
      if (/(hujan|gerimis|badai|banjir)/i.test(tx) && !/hujan (uang|pujian|kritik|hadiah)/i.test(tx)) { sc.rain = INDOOR.has(sc.bg) ? 'in' : 'out';
        for (let tt = sc.start + .2; tt < sc.end - .5; tt += 3) plan.sfx!.push({ t: +tt.toFixed(2), name: 'ocean' as any, gain: .3 }); }
    }
    // di kabin pesawat / gerbong kereta → tokoh duduk, suara mesin
    if (flat && (sc.bg === 'plane-cabin' || sc.bg === 'train')) {
      for (const p of persons(sc)) if (!p.chore && !p.carry && !['baby', 'toddler'].includes(p.character ?? '')) { p.pose = 'sit'; p.events = (p.events ?? []).filter(e => !e.pose); if (String(p.anim ?? '').startsWith('walk')) p.anim = 'none'; }
      plan.sfx!.push({ t: +(sc.start + .1).toFixed(2), name: (sc.bg === 'train' ? 'motor' : 'hum') as any, gain: .35 });
    }
    // perabot latar tidak dobel dengan perabot kegiatan
    if (flat && L?.chore) {
      if (sc.bg === 'kitchen' && /^(cook|dishes|washer|eat|feed)$/.test(L.chore)) sc.bare = true;
      if ((sc.bg === 'bedroom' || sc.bg === 'livingroom' || sc.bg === 'kos') && /^(laptop|study|eat|feed|iron)$/.test(L.chore)) sc.bare = true;
    }
    // isi pertama tidak terlambat muncul (adegan tidak kosong lama)
    const first = Math.min(...sc.actors.map(a => a.enterAt ?? sc.start));
    if (first > sc.start + 1.1) { const a = sc.actors.find(x => (x.enterAt ?? sc.start) === first)!; a.enterAt = +(sc.start + .4).toFixed(2); }
    // ---- F. lapisan depan ----
    if (flat && (!sc.fg || sc.fg === 'none') && !sc.set && !persons(sc).some(p => p.shot === 'close' || p.shot === 'medium')) {
      const fg = FG_FOR[sc.bg];
      if (fg && !(fg === 'plant' && sc.actors.some(a => a.slot === 'left' || a.slot === 'ground-left' || a.slot === 'bottom-left')) && !(fg === 'books' && sc.actors.some(a => /right/.test(a.slot) && a.kind === 'person'))) sc.fg = fg;
    }
  });
  if (!flat) return;
  flatProps(plan, textOf);
  // ---- perpindahan tempat: tokoh yang sama berjalan keluar layar lalu masuk di adegan berikutnya ----
  const same = (a: Actor, b: Actor) => ((a as any).who && (a as any).who === (b as any).who) || (!(a as any).who && !(b as any).who && a.character === b.character);
  const SEATED_BG = new Set(['plane-cabin', 'train']); let lastWalk = -3;
  for (let i = 1; i < S.length; i++) {
    const A = S[i - 1], B = S[i]; if (i - lastWalk < 2) continue;
    if (A.bg === B.bg || A.interact || B.interact || A.set || B.set || A.stage || B.stage || A.crowd || B.crowd || SEATED_BG.has(A.bg) || SEATED_BG.has(B.bg)) continue;
    if (!EVERYDAY.has(A.bg) || !EVERYDAY.has(B.bg) || A.bg === 'plain' || B.bg === 'plain' || A.end - A.start < 3.2) continue;
    const a = leadOf(A), b = leadOf(B); if (!a || !b || !same(a, b) || a.chore || b.chore || (a.shot ?? 'full') !== 'full' || (b.shot ?? 'full') !== 'full' || a.exitAt != null || r() < .25) continue;
    if ((persons(A).length > 1 && a.flip) || (persons(B).length > 1 && b.flip)) continue;
    a.flip = false; a.anim = 'walk-out-right'; a.exitAt = +(A.end - .05).toFixed(2); a.events = (a.events ?? []).filter(e => e.t < a.exitAt! - 1.3);
    b.flip = false; b.anim = 'walk-in-left'; b.enterAt = undefined; A.transitionOut = 'cut'; lastWalk = i;
  }
  // ---- H. waktu berlalu ("satu dekade berlalu", "bertahun-tahun kemudian") → latar adegan sebelumnya + siang-malam cepat ----
  S.forEach((sc, i) => {
    if (sc.interact || !TIMEPASS_RE.test(textOf(plan, sc))) return;
    const prev = [...S.slice(0, i)].reverse().find(p => !p.interact);
    if (prev) { if (prev.set) { const last = prev.set.rooms[prev.set.to] ?? prev.set.rooms[prev.set.rooms.length - 1]; if (last) sc.bg = last; } else { sc.bg = prev.bg; sc.bgVar = prev.bgVar; sc.bgFlip = prev.bgFlip; sc.bare = prev.bare; } }
    delete sc.set; delete sc.tod; delete sc.rain; delete sc.mess; sc.timelapse = true; sc.camera = 'dolly-in';
    const keep = sc.actors.filter(a => a.kind === 'person' || ['clock', 'hourglass'].includes(canon(a)));
    for (const p of keep) if (p.kind === 'person') { if (!p.chore) { p.pose = 'lookfar'; p.events = []; } delete p.emote; delete p.emoteAt; }
    if (!keep.some(a => a.kind === 'prop')) keep.push({ kind: 'prop', name: 'clock', slot: keep.some(a => a.kind === 'person' && a.slot === 'center') ? 'top-right' : 'top', size: .75, anim: 'pop', enterAt: +(sc.start + .2).toFixed(2) } as Actor);
    for (const a of keep) if (a.kind === 'prop') { a.enterAt = +(sc.start + .2).toFixed(2); a.anim = 'pop'; delete a.exit; delete a.exitAt; a.slot = keep.some(p => p.kind === 'person' && p.slot === 'center') ? 'top' : a.slot; }
    sc.actors = keep;
    for (let tt = sc.start + .3; tt < sc.end - .3; tt += .38) plan.sfx!.push({ t: +tt.toFixed(2), name: 'tick' as any, gain: .35 });
  });
  // ---- G. benda penyambung: benda yang sama di adegan berurutan tetap di tempatnya (tidak keluar-masuk) ----
  for (let i = 1; i < S.length; i++) {
    const A = S[i - 1], B = S[i]; if (A.interact || B.interact || A.set || B.set) continue;
    for (const b of B.actors) {
      if (b.kind !== 'prop' || BUBBLE.has(canon(b))) continue;
      const a = A.actors.find(x => x.kind === 'prop' && canon(x) === canon(b)); if (!a) continue;
      delete a.exit; delete a.exitAt; b.anim = 'none'; b.enterAt = undefined; b.slot = a.slot; b.size = a.size; b.on = a.on; delete b.exit;
      if (A.bg === B.bg) A.transitionOut = 'cut';
    }
  }
  // ---- G. eskalasi: satu adegan puncak dengan kamera cepat, adegan lain tenang, penutup mundur pelan ----
  const score = (sc: Scene, i: number) => { const tx = textOf(plan, sc); return (tx.includes('!') ? 2 : 0) + (/\d/.test(tx) ? 1 : 0) + (/(akhirnya|ternyata|tiba-tiba|puncak|meledak|menghilang|melonjak|drastis|langsung|seketika)/i.test(tx) ? 1.5 : 0) + i / S.length * .8; };
  let top = -1, best = 1.4;
  S.forEach((sc, i) => { if (i === 0 || i === S.length - 1 || sc.set || sc.stage || sc.interact || sc.camera === 'action') return; const s = score(sc, i); if (s > best) { best = s; top = i; } });
  S.forEach((sc, i) => {
    if (sc.set || sc.interact || sc.camera === 'action') return;
    if (i === top) {
      const f = sc.actors.find(a => a.kind === 'prop' && !BUBBLE.has(canon(a)) && /^(center|mid|top|top-left|top-right|mid-left|mid-right)$/.test(a.slot)) ?? leadOf(sc);
      if (f) { sc.camera = 'zoom-fast'; sc.focus = f.slot; sc.cameraAt = +Math.min(sc.end - 1, Math.max(f.enterAt ?? sc.start, sc.start) + .3).toFixed(2); }
    } else if (sc.camera === 'zoom-fast') sc.camera = i < top || top < 0 ? 'dolly-in' : 'pan-left';
    if (i === S.length - 1 && S.length > 2 && (sc.camera === 'push' || sc.camera === 'orbit' || sc.camera === 'zoom-fast' || sc.camera === 'tilt-up')) sc.camera = 'dolly-in';
  });
}

// ---------- benda yang sudah "dipakai" di layar tidak muncul lagi sebagai benda melayang ----------
const EMOTE_PROP: Record<string, string[]> = { love: ['heart'], idea: ['bulb'], question: ['question'], shock: ['exclaim'], sparkle: ['sparkle'] };
const POSE_PROP: Record<string, string[]> = { phone: ['phone'], scroll: ['phone'], type: ['laptop'], remote: ['tv'], brushteeth: ['toothbrush'] };
const STAGE_PROP: Record<string, string[]> = { house: ['house', 'door'], store: ['house', 'door', 'store', 'shop'], hut: ['house'], cave: ['cave'], ark: ['sail-ship', 'ship'] };
const BG_PROP: Partial<Record<string, string[]>> = { airport: ['plane'], 'control-room': ['radar', 'control-tower'], 'city-night': ['moon'], 'sky-night': ['moon'] };
/** nama benda yang sudah tergambar oleh tokoh/latar adegan ini (pegangan, kegiatan, gendongan, emote, pose, rumah, latar, hujan) */
export function inFrame(sc: Scene): Set<string> {
  const u = new Set<string>(); const add = (n?: string) => { if (!n) return; u.add(n); const m = matchProp(n); if (m) u.add(m); };
  for (const a of sc.actors) {
    if (a.kind !== 'person') continue;
    add(a.holds); if (a.chore) (CHORE_PROPS as Record<string, string[]>)[a.chore]?.forEach(add);
    if (a.carry) ['baby', 'toddler', a.carry].forEach(add);
    for (const e of [a.emote, ...(a.events ?? []).map(x => x.emote)]) if (e && e !== 'none') EMOTE_PROP[e]?.forEach(add);
    for (const ps of [a.pose, ...(a.events ?? []).map(x => x.pose)]) if (ps) POSE_PROP[ps]?.forEach(add);
  }
  if (sc.stage) STAGE_PROP[(sc.stage as { kind?: string }).kind ?? '']?.forEach(add);
  BG_PROP[sc.bg]?.forEach(add);
  if (sc.rain === 'out') ['rain-cloud'].forEach(add);
  return u;
}
export function dropInFrame(plan: Plan) {
  for (const sc of plan.scenes) {
    if (sc.interact) continue; const used = inFrame(sc); const seen = new Set<string>();
    const keep = sc.actors.filter(a => {
      if (a.kind !== 'prop') return true; const c = canon(a);
      if (BUBBLE.has(c)) return true;
      if (used.has(c) || used.has(a.name ?? '') || seen.has(c)) return false; // sudah dipegang/dipakai, atau benda kembar
      seen.add(c); return true;
    });
    if (keep.length) sc.actors = keep;
  }
}

// ---------- benda tidak melayang: diletakkan di meja kecil (dalam ruangan) atau dipegang tokoh ----------
const ON_TABLE = new Set('phone laptop clock calendar book magnifier gift cup wallet piggy calculator bag receipt safe vase tablet crystal-ball potion amulet candle doll mirror pill pills medicine-bottle thermometer stethoscope apple broccoli carrot water bandage mask flower lamp newspaper microphone binoculars coins money-stack money card gold hourglass tv rice-cooker microwave blender radio router kettle hairdryer remote pot-plant plate cutlery glass toothbrush soap key photo-frame alarm-clock teddy baby-bottle first-aid toolbox sewing-machine globe scroll'.split(' '));
const HANDHELD = new Set('phone book magnifier gift cup wallet bag receipt tablet pill pills medicine-bottle thermometer apple flower newspaper microphone binoculars money money-stack card key umbrella photo-frame teddy baby-bottle scroll calculator remote toothbrush'.split(' '));
const HANG = new Set(['bag', 'umbrella', 'baby-bottle', 'key', 'toolbox']);
const HOLD_RE = /\b(membawa|memegang|menggenggam|membaca|mengangkat|menunjukkan|menenteng|menerima|mengambil|memeluk)\s+([a-z-]+)(?:\s+([a-z-]+))?/i;
function freeHand(p?: Actor) { return !!p && !p.chore && !p.carry && !p.holds && (p.shot ?? 'full') !== 'close' && !['sit', 'sleep', 'ride', 'type', 'eat'].includes(p.pose ?? ''); }
export function flatProps(plan: Plan, textOf: TextOf) {
  for (const sc of plan.scenes) {
    if (sc.interact || sc.set || sc.stage) continue; const tx = textOf(plan, sc); const L = leadOf(sc);
    // 1. kalimat "membawa/memegang/membaca X" → tokoh memegang X
    const m = tx.match(HOLD_RE);
    if (m && freeHand(L)) { const nm = [m[3] ? m[2] + ' ' + m[3] : '', m[2], m[3] ?? ''].map(w => w && matchProp(w)).find(n => n && HANDHELD.has(n) && PROPS_ALL[n]);
      if (nm) { L!.holds = nm; L!.events = (L!.events ?? []).filter(e => !e.pose); if (((L!.pose ?? 'idle') === 'idle' || L!.pose === 'hips') && !HANG.has(nm)) L!.pose = 'hold'; else if (HANG.has(nm)) L!.pose = 'idle'; sc.actors = sc.actors.filter(a => a.kind !== 'prop' || canon(a) !== nm); } }
    const props = sc.actors.filter(a => a.kind === 'prop' && !BUBBLE.has(canon(a)) && !a.slot.startsWith('ground') && !a.slot.startsWith('sky') && !/^(fly|sink|rise)/.test(String(a.anim ?? '')));
    if (!props.length) continue;
    // 2. di dalam ruangan: benda kecil pertama diletakkan di meja, di sisi yang kosong
    if (INDOOR.has(sc.bg) || sc.bg === 'warung') {
      const busy = persons(sc).some(p => p.chore && CHORE_PROPS[p.chore] && /^(cook|tv|iron|washer|dishes|checkout|laptop|garden|washbike|feed|eat|study)$/.test(p.chore));
      const it = props.find(a => ON_TABLE.has(canon(a)));
      if (it && !busy && persons(sc).length <= 1) {
        if (L && L.slot === 'center') L.slot = 'left';
        const side = L && /right/.test(L.slot) ? 'left' : 'right';
        it.slot = side === 'right' ? 'mid-right' : 'mid-left'; it.on = 'table'; it.size = Math.min(it.size ?? 1, 1); if (!it.anim || it.anim === 'float' || it.anim === 'bounce') it.anim = 'pop';
        if (L && side === 'right' && L.flip && persons(sc).length === 1) L.flip = false;
        continue;
      }
    }
    // 3. di luar ruangan: benda genggam dipegang tokoh (bila tangannya bebas)
    const h = props.find(a => HANDHELD.has(canon(a)));
    if (h && freeHand(L) && !INDOOR.has(sc.bg)) { L!.holds = canon(h); L!.events = (L!.events ?? []).filter(e => !e.pose); if ((L!.pose ?? 'idle') === 'idle' && !HANG.has(canon(h))) L!.pose = 'hold'; sc.actors = sc.actors.filter(a => a !== h); }
  }
}
