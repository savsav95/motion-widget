/**
 * 3D Sinematik — sutradara otomatis. Naskah (kalimat + waktu) → dunia (jalan + bangunan), jalur tokoh, pose, tokoh pendukung,
 * jalur kamera (tanpa menembus dinding/perabot), waktu (pagi→malam), hujan.
 * Setiap kalimat = satu "beat": tempat tujuan + titik + kegiatan + gerak kamera. Semua beat bersambung dalam satu dunia.
 */
import { THREE, hashStr, rng, pick } from './kit';
import { BUILDINGS, SpotAct } from './buildings';
import { STREETS } from './streets';
import { World, WorldSpec, LotSpec, Spot, Place, route, placeAt, navPath } from './world';
import type { PLook } from '../three3d/person';
import type { PoseName, ExprName } from '../character';
import { storyPlaces, isMoveStory, FLOOR_RE, MOPE_RE, PACK_RE, BOX_RE, CARRY_RE, LEAVE_RE } from './story';

export type CamMove = 'establish' | 'follow' | 'lead' | 'side' | 'orbit' | 'push' | 'pull' | 'crane' | 'slide' | 'over' | 'low' | 'detail' | 'reveal';
export const CAM_MOVES: CamMove[] = ['establish', 'follow', 'lead', 'side', 'orbit', 'push', 'pull', 'crane', 'slide', 'over', 'low', 'detail', 'reveal'];
export interface CineScene { place?: string; act?: string; cam?: CamMove; mood?: string; with?: string; time?: string; /** kegiatan khusus: swim|swing|push|ride|drive|menu|call|phone|piano */ fx?: string; /** benda di tangan: catatan|buku|koran|kopi|teh-manis|gelas|tas|kantong-plastik|payung|uang */ hold?: string }
export interface SceneLike { start: number; end: number; text: string; cine?: CineScene }
export interface PlanLike { scenes: SceneLike[]; duration?: number; cine?: { street?: string; hero?: string } ; title?: string; vseed?: number }
/** angka variasi video yang sedang diarahkan (plan.vseed): susunan kota & wajah tokoh berbeda tiap video */
let VS = 0;

export interface WalkKey { t: number; p: THREE.Vector3; face?: number; cut?: boolean }
export type CineFx = 'swim' | 'swing' | 'push' | 'ride' | 'drive' | 'menu' | 'call' | 'phone' | 'piano' | 'pack';
export interface PoseSeg { t: number; pose: PoseName; expr: ExprName; seat: number; lie?: boolean; face?: number; at?: THREE.Vector3; /** kegiatan khusus (berenang, ayunan, naik motor…) */ fx?: CineFx; /** benda yang ikut digerakkan (perahu) */ obj?: string; /** benda di tangan (buku, kopi, tas, payung…) */ hold?: string; /** duduk di lantai (bersila) */ floor?: boolean }
export interface Actor { id: string; name: string; look: PLook; keys: WalkKey[]; segs: PoseSeg[]; talk: [number, number][]; npc?: boolean }
export interface CamKey { t: number; pos: THREE.Vector3; at: THREE.Vector3; fov: number; cut?: boolean }
export interface Beat { a: number; b: number; text: string; place: string; spot: Spot; act: SpotAct; pose: PoseName; expr: ExprName; cam: CamMove; walk: [number, number] | null; other?: Actor; tod: number; rain: number; /** tokoh lain jadi subjek kalimat (Ibunya tersenyum) */ subjOther?: boolean; /** kegiatan khusus tokoh utama */ fx?: CineFx; /** NPC (peran) menghampiri tokoh utama */ comes?: string; /** potongan ke NPC yang jadi subjek kalimat */ cutaway?: { spot: Spot; pose?: PoseName } }
export interface Direction { spec: WorldSpec; actors: Actor[]; cam: CamKey[]; cuts: number[]; tod: [number, number][]; rain: [number, number][]; beats: Beat[]; dur: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
const low = (s: string) => ' ' + s.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f ]+/g, ' ') + ' ';
const has = (t: string, w: string) => w.length <= 3 ? t.includes(' ' + w + ' ') || t.includes(' ' + w + 'nya ') : t.includes(' ' + w);

// ------------------------------------------------------------------ penampilan tokoh
const SKINS = ['#f1c9a5', '#e8b48a', '#d8a070', '#c88a5a', '#f4d0b0'];
const FEM_RE = /\b(rina|sari|dewi|siti|ani|ayu|putri|nisa|lina|maya|fitri|indah|wati|tari|rani|dina|mega|ratna|yuni|lestari|citra|intan|nia|tika|dian|wulan|lia|mira|sinta|santi|susi|ika|novi|desi|rika|vina|anisa|aisyah|zahra|salsa|nabila|bunga|nurul|rahma|yanti|eva|tina|lisa|dinda|nayla|keisha|kirana|alya|laras|amel|tasya|ibu|istri|mbak|nenek|wanita|perempuan|gadis|ratu|kakak perempuan|pramugari|nyonya|pembantu)\b/i;
export function lookFor(name: string, role: string, seed: number): PLook {
  const R = rng(((seed ^ Math.imul(VS, 2654435761)) >>> 0) || seed); const fem = FEM_RE.test(name) || FEM_RE.test(role);
  const skin = pick(R, SKINS);
  const U: Record<string, Partial<PLook>> = {
    barista: { top: '#3a2a22', bottom: '#2a2f45' }, kasir: { top: pick(R, ['#c83a3a', '#2a5ab8']), bottom: '#2a2f45' }, petugas: { top: '#c83a3a', bottom: '#2a2f45' }, montir: { top: '#2a4a8a', bottom: '#2a4a8a' },
    apoteker: { top: '#ffffff', coat: 'doctor', bottom: '#5a6a8a' }, resepsionis: { top: '#1c2a44', bottom: '#1c2a44' }, bos: { top: '#2a2f3a', bottom: '#2a2f3a', tie: '#c83a3a', belly: .1 }, rekan: { top: pick(R, ['#e8eef4', '#c8d8f0', '#f4e8d8', '#d8e8d0']), bottom: pick(R, ['#2a2f45', '#3a3a3e', '#4a3a2a']), tie: R() > .6 ? '#2a5ab8' : undefined },
    klien: { top: '#3a3a4a', bottom: '#2a2a3a', tie: '#8a2a2a' }, 'tukang cukur': { top: '#f4f4f4', bottom: '#2a2f45' }, penjual: { top: pick(R, ['#e8a040', '#4a9a5a', '#c84a6a']), bottom: '#3a3a4a' }, tamu: {},
    dokter: { top: '#e8eef4', coat: 'doctor', bottom: '#3a4a6a', steth: true }, perawat: { top: '#e8f4f4', bottom: '#e8f4f4', coat: 'nurse' }, guru: { top: pick(R, ['#c8a070', '#8a6a4a', '#5a7a5a']), bottom: '#2a2f3a' },
    siswa: { top: '#f8f8f8', bottom: pick(R, ['#8a8f98', '#8a8f98', '#2a4a8a']), sleeve: 'short' }, teller: { top: '#f4f4f4', bottom: '#1c4a8a', tie: '#1c4a8a' }, cs: { top: '#1c4a8a', bottom: '#1c4a8a' }, 'pegawai bank': { top: '#f4f4f4', bottom: '#2a2f3a', tie: '#1c4a8a' },
    satpam: { top: '#f4f4f4', bottom: '#1a1a1e', tie: '#1a1a1e' }, pasien: { top: '#a8c8e8', bottom: '#a8c8e8', sleeve: 'short' }, 'ibu kos': { top: '#c86a8a', bottom: '#5a3a4a' }, nasabah: {}, pembeli: {}, pengunjung: {},
    pelayan: { top: '#f4f4f4', bottom: '#1a1a1e', tie: '#1a1a1e' }, koki: { top: '#f8f8f8', coat: 'doctor', bottom: '#3a3a3e' }, pramugari: { top: '#1c3a6a', bottom: '#1c3a6a', skirt: true, hair: 'bun', tie: '#c83a3a' }, buruh: { top: pick(R, ['#e8742a', '#2a5ab8']), bottom: '#2a3a5a', sleeve: 'long' }, mandor: { top: '#f2c030', bottom: '#2a2f3a' },
    polisi: { top: '#7a6038', bottom: '#5a4628', tie: '#3a2a1a' }, imam: { top: '#f4f4f4', bottom: '#f4f4f4' }, jamaah: { top: pick(R, ['#f4f4f4', '#e8e0d0', '#c8d8e8']), bottom: '#3a3a3e' }, pendeta: { top: '#1a1a1e', bottom: '#1a1a1e' }, jemaat: {}, 'penata rambut': { top: '#1a1a1e', bottom: '#2a2a2e' }, 'pelanggan salon': {}, dosen: { top: '#e8eef4', bottom: '#2a2f3a', tie: '#8a2a2a' }, mahasiswa: { sleeve: 'long' },
    penumpang: {}, nyonya: { top: '#c8a050', bottom: '#5a3a2a' }, pembantu: { top: '#8ab0c8', bottom: '#5a5a6a' }, nenek: { top: '#8a5a7a', bottom: '#5a3a2a', hairCol: '#d8d8d8' },
  };
  const base: PLook = { skin, hair: fem ? pick(R, ['long', 'hijab', 'hijab', 'long', 'bun', 'pony'] as const) : pick(R, ['short', 'quiff', 'short', 'curly'] as const), hairCol: pick(R, ['#2a2230', '#3a2a22', '#1a1a1e', '#4a3020']),
    top: pick(R, ['#2f8a7a', '#c84a3a', '#3a6ac8', '#e8a030', '#8a4ac8', '#f2f2f2', '#4a9a5a', '#e86a8a', '#2a3a5a']), bottom: pick(R, ['#2a2f45', '#3a3a3e', '#4a3a2a', '#5a6a8a', '#2a2a2a']), shoe: pick(R, ['#f4f4f4', '#2a2a2e', '#8a5a3a']),
    sleeve: R() > .4 ? 'short' : 'long', legK: .84, head: 1.1, skirt: false };
  // bentuk tubuh & wajah beragam (tetap sama untuk nama yang sama)
  const bt = R(); base.wide = bt < .2 ? 1.12 : bt > .85 ? .92 : 1; if (bt < .15) base.belly = .03 + R() * .03;
  base.head = 1.04 + R() * .12; base.legK = .8 + R() * .1; if (R() < .2) base.glasses = true; 
  if (/\b(kakek|nenek|pak tua|lansia|tua)\b/.test(low(name + ' ' + role))) { base.hairCol = '#d8d8d8'; base.hunch = .12; base.legK = .78; }
  if (base.hair === 'hijab') base.hairCol = pick(R, ['#e8a0b0', '#3a5a8a', '#f2e2c8', '#5a8a6a', '#2a2a2e', '#c8a0d8']);
  return { ...base, ...(U[role] ?? {}) } as PLook;
}

// ------------------------------------------------------------------ pembaca naskah: tempat
/** rumah versi lain: dipakai bila cerita di kampung/desa/rumah mewah (ruangan rumah biasa → ruangan padanannya) */
const HOME_ALT: Record<string, Record<string, string>> = { 'rumah-kampung': { 'ruang-tamu': 'ruang-tamu', dapur: 'dapur', kamar: 'ruang-tamu', 'kamar-mandi': 'kamar-mandi' }, 'rumah-desa': { 'ruang-tamu': 'rumah-panggung', dapur: 'rumah-panggung', kamar: 'rumah-panggung', 'kamar-mandi': 'rumah-panggung' } };
const MEWAH_MAP: Record<string, string> = { 'ruang-tamu': 'ruang-tamu-mewah', dapur: 'dapur-mewah', kamar: 'kamar-utama', 'kamar-mandi': 'kamar-utama' };
const PANTAI_RE = /\b(pantai|pesisir|tepi laut|pinggir laut|ombak|berjemur|nelayan)\b/, DESA_RE = /\b(desa|sawah|pedesaan|kampung halaman|petani|mudik|pematang|ladang)\b/, KAMPUNG_RE = /\b(gang|kampung|pos ronda|ronda|gang sempit)\b/, TAMAN_RE = /\b(taman kota|di taman|ke taman|air mancur|jogging|ayunan|perosotan|bangku taman)\b/;
const STREET_OUT_RE = /\b(menjemur|jemuran|pantai|pesisir|tepi laut|di laut|ke laut|ombak|pasir|berjemur|perahu|sampan|naik motor|mengendarai motor|bermotor|motornya|naik ojek|naik mobil|menyetir|mengemudi|mengemudikan|mengendarai mobil|mobilnya|sawah|pematang|ladang|taman kota|di taman|ke taman|air mancur|ayunan|perosotan|pos ronda|ronda|gang|trotoar|pinggir jalan|tepi jalan|halte|seberang jalan|bangku(?! (sekolah|kelas|panjang di kelas)))\b/;
interface Cand { b: string; room: string; words: string[] }
function catalog(): Cand[] { const out: Cand[] = []; for (const [b, def] of Object.entries(BUILDINGS)) if (!HOME_ALT[b]) def.rooms.forEach((r, i) => out.push({ b, room: r.id, words: [...r.words, ...(i === 0 ? def.words : [])] })); return out; }
const CAT = catalog();
const OUT_RE = /\b(keluar|ke luar|di luar|trotoar|pinggir jalan|tepi jalan|di jalan|menyeberang|halte|lampu merah|teras|halaman|depan rumah|depan toko|depan kantor|berjalan kaki|jalan kaki|menunggu bus|naik bus|ojek)\b/;
const HOME_RE = /\b(pulang|di rumah|ke rumah|sampai rumah|tiba di rumah)\b/;
export function matchPlace(text: string, prevB: string | null): { b: string; room: string } | 'out' | null {
  let t = low(text); const pu = /^(.{12,}?)\s+untuk\s.*$/.exec(t); if (pu) t = pu[1]; let best: Cand | null = null, bs = 0;
  for (const c of CAT) { let s = 0; for (const w of c.words) if (has(t, w)) s += (w.length > 5 ? 2 : 1) + (c.room !== BUILDINGS[c.b].rooms[0].id && c.words.indexOf(w) < BUILDINGS[c.b].rooms.find(r => r.id === c.room)!.words.length ? .5 : 0);
    if (c.b === prevB) s += s > 0 ? 1.2 : .4; if (s > bs) { bs = s; best = c; } }
  const out = OUT_RE.test(t) || (STREET_OUT_RE.test(t) && !/\b(kolam|taman belakang)\b/.test(t));
  if (/\b(di|ke|menuju) (halte|trotoar|pinggir jalan|tepi jalan|jalan raya|seberang jalan)\b|\bdepan (gedung|kantor|toko|rumah|kedai|warung|ruko)\b/.test(t) && !/\b(masuk|memasuki)\b/.test(t)) return 'out';
  if (/\b(di laut|ke laut|ke tengah laut|perahu|sampan|naik motor|mengendarai motor|bermotor|naik ojek|naik mobil|menyetir|mengemudi|mengemudikan|mengendarai mobil|mobilnya|motornya)\b/.test(t) && !/\b(masuk|memasuki|parkir)\b/.test(t)) return 'out';
  // cerita di rumah tidak pindah tempat hanya karena kata benda ("menikmati kopi" ≠ kedai kopi) tanpa kata pergi
  if (prevB && /^(rumah|rumah-kampung|rumah-desa|rumah-mewah|apartemen|kos)$/.test(prevB) && best && best.b !== prevB && !/\b(di|ke|menuju|pergi|tiba|sampai|masuk|memasuki|mampir|keluar|berangkat|datang|mendatangi|mengunjungi|kembali)\b/.test(t)) return null;
  if (HOME_RE.test(t.replace(/rumah sakit/g, ' ')) && (!best || (best.b !== 'rumah' && !(best.b === 'kos' && bs >= 1)))) return { b: 'rumah', room: /\b(tidur|kamar)\b/.test(t) ? 'kamar' : /\b(makan|dapur|masak)\b/.test(t) ? 'dapur' : 'ruang-tamu' };
  if (out && (!best || bs < 2.5 || /\b(keluar|ke luar)\b/.test(t) && !/\bmasuk\b/.test(t))) return 'out';
  if (best && /^rumah/.test(best.b) && bs >= 1) { const rm = /\b(di|ke|dalam) kamar mandi\b/.test(t) ? 'kamar-mandi' : /\b(di|ke|dalam) kamar\b/.test(t) ? 'kamar' : /\b(di|ke|dalam) dapur\b/.test(t) ? 'dapur' : null; if (rm && BUILDINGS[best.b]?.rooms.some(r => r.id === rm)) return { b: best.b, room: rm }; }
  return best && bs >= 1 ? { b: best.b, room: best.room } : null;
}
const RAYA_RE = /\b(halte|bus|lampu merah|jalan raya|macet|menyeberang|pom bensin|spbu|bensin|angkot)\b/;
// kegiatan dari kata kerja
const ACT_RULES: [RegExp, SpotAct, PoseName?][] = [
  [/\b(tidur|terlelap|rebahan|berbaring)\b/, 'lie', 'sleep'], [/\b(duduk|bersantai|santai)\b/, 'sit', 'sit'], [/\b(makan|sarapan|menyantap|mencicipi)\b/, 'eat', 'eat'],
  [/\b(masak|memasak|menggoreng)\b/, 'cook', 'cook'], [/\b(mengetik|laptop|komputer|bekerja|lembur|mengerjakan|menulis laporan)\b/, 'type', 'type'], [/\b(mencuci|cuci)\b/, 'wash', 'scrub'],
  [/\b(membayar|bayar|membeli|beli|memesan|pesan|kasir)\b/, 'talk', 'present'], [/\b(menunggu|antre|mengantre)\b/, 'wait', 'idle'], [/\b(memperbaiki|servis|membetulkan)\b/, 'fix', 'scrub'],
  [/\b(berdoa|salat|sholat)\b/, 'pray', 'pray'], [/\b(menatap|melihat|memandang|memperhatikan)\b/, 'look', 'lookfar'], [/\b(berbicara|bicara|berkata|mengobrol|ngobrol|bertanya|menjelaskan|presentasi|rapat|diskusi)\b/, 'talk', 'present'],
  [/\b(melayani|menyajikan|meracik)\b/, 'serve', 'present'], [/\b(berbelanja|belanja|memilih)\b/, 'shop', 'think'],
];
const POSE_RULES: [RegExp, PoseName][] = [[/\b(mencatat|menulis|mencoret|catatan|buku catatan)\b/, 'write'], [/\b(menelepon|telepon|ditelepon)\b/, 'phone'], [/\b(main hp|ponsel|media sosial|scroll|notifikasi|chat)\b/, 'scroll'], [/\b(berpikir|bingung|memikirkan|merenung|ragu)\b/, 'think'],
  [/\b(melambai|menyapa)\b/, 'wave'], [/\b(menunjuk)\b/, 'point'], [/\b(menghitung|uang|untung|omzet)\b/, 'count'], [/\b(bersorak|berhasil|sukses|menang)\b/, 'cheer'], [/\b(tepuk tangan)\b/, 'clap'],
  [/\b(sedih|kecewa|menangis|bangkrut|rugi)\b/, 'sad'], [/\b(kaget|terkejut)\b/, 'shock'], [/\b(menguap|mengantuk|lelah|capek)\b/, 'yawn'], [/\b(menggaruk)\b/, 'scratch']];
const EXPR_RULES: [RegExp, ExprName][] = [[/\b(senang|bahagia|tersenyum|gembira|berhasil|sukses|tertawa|lega|bangga|ramai)\b/, 'happy'], [/\b(sedih|kecewa|menangis|bangkrut|rugi|sepi)\b/, 'sad'], [/\b(kaget|terkejut|kaget)\b/, 'shock'],
  [/\b(marah|kesal|jengkel)\b/, 'angry'], [/\b(cemas|khawatir|takut|gelisah|bingung|ragu)\b/, 'worry'], [/\b(berpikir|merenung|memikirkan|termenung|melamun|terdiam|menerawang)\b/, 'think'], [/\b(lelah|capek|mengantuk|lembur)\b/, 'sleepy']];
const ACT_POSE: Record<SpotAct, PoseName> = { stand: 'idle', sit: 'sit', cook: 'cook', type: 'type', lie: 'sleep', serve: 'present', wash: 'scrub', pray: 'pray', read: 'hold', shop: 'think', wait: 'idle', look: 'lookfar', eat: 'eat', fix: 'scrub', talk: 'present' };
const SEATED_ACTS = new Set<SpotAct>(['sit', 'type', 'eat']);
/** benda di tangan dari kalimat (tanpa kegiatan khusus) */
const HOLD_RULES: [RegExp, string][] = [[/\b(mencatat|menulis|mencoret|catatan|buku catatan|buku kas|mencatatnya|dicatat)\b/, 'catatan'], [/\b(koran|surat kabar)\b/, 'koran'],
  [/\b(membaca|baca|dibaca) (buku|novel|komik|majalah)\b|\bmembaca\b/, 'buku'], [/\b(minum|meminum|menyeruput|meneguk|menikmati|memegang) (secangkir |segelas )?(teh)\b/, 'teh-manis'],
  [/\b(minum|meminum|menyeruput|meneguk|menikmati|memegang) (secangkir |segelas )?(kopi)\b|\bsecangkir\b/, 'kopi'], [/\b(minum|meminum|meneguk) (segelas |sebotol )?(air|minum)\b|\bsegelas\b/, 'gelas'],
  [/\b(membawa|menenteng|menjinjing|memegang) (kantong|kantong plastik|belanjaan|kresek)\b|\bbelanjaannya\b/, 'kantong-plastik'], [/\b(membawa|menenteng|menjinjing|memegang|menyandang) (tas|koper|ransel)\b|\btasnya\b/, 'tas'],
  [/\b(payung|berpayung|memayungi)\b/, 'payung'], ];
HOLD_RULES.unshift([/\b(dompet|membayar|dibayar|bayar|menghitung uang|mengeluarkan uang|selembar|lembaran uang)\b/, 'uang']);
const NO_HOLD = new Set<SpotAct>(['cook', 'type', 'wash', 'lie', 'pray', 'serve']);
/** kegiatan sungguhan dari kalimat */
const FX_RULES: [RegExp, CineFx][] = [[/\b(berenang|renang)\b/, 'swim'], [/\b(berayun|main ayunan|bermain ayunan|naik ayunan)\b/, 'swing'], [/\b(menarik|mendorong|mendorongnya|menariknya) (perahu|sampan|kapal)\b/, 'push'],
  [/\b(naik motor|mengendarai motor|bermotor|motornya|naik ojek|ngojek|mengojek|naik sepeda motor)\b/, 'ride'], [/\b(naik mobil|menyetir|mengemudi|mengemudikan|mengendarai mobil|mobilnya|menyopir)\b/, 'drive'],
  [/\b(bermain piano|main piano|memainkan piano)\b/, 'piano'], [/\b(memesan|pesan|melihat menu|membaca menu)\b/, 'menu'], [/\b(menelepon|ditelepon|telepon|menerima telepon)\b/, 'call'], [/\b(main hp|bermain hp|ponsel|media sosial|scroll|notifikasi|chat)\b/, 'phone']];
/** lajur kendaraan per jalan (z) */
const RIDE_Z: Record<string, number> = { kota: 4.1, raya: 4.4, perumahan: 3.6, desa: 3.1, kampung: 1.6, pantai: 1.4, taman: 1.3 };
const TOD_RULES: [RegExp, number][] = [[/\b(tengah malam|larut malam|malam hari|malam itu|malam)\b/, 2], [/\b(magrib|maghrib|senja|petang|matahari terbenam)\b/, 1.25], [/\b(sore)\b/, .95], [/\b(siang)\b/, 0], [/\b(pagi|subuh|fajar)\b/, .05]];
const NAME_STOP = new Set(['Setiap', 'Saat', 'Ketika', 'Lalu', 'Kemudian', 'Hari', 'Pagi', 'Siang', 'Sore', 'Malam', 'Di', 'Ke', 'Dari', 'Dia', 'Ia', 'Mereka', 'Kami', 'Kita', 'Tapi', 'Namun', 'Akhirnya', 'Sejak', 'Setelah', 'Sebelum', 'Sampai', 'Hingga', 'Tidak', 'Bukan', 'Inilah', 'Itulah', 'Ini', 'Itu', 'Rp', 'Bus', 'Apotek', 'Kedai', 'Warung', 'Toko', 'Kantor', 'Jalan', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu', 'Tuhan', 'Allah', 'Indonesia', 'Jakarta', 'Esok', 'Besok', 'Kemarin', 'Suatu', 'Dengan', 'Sambil', 'Saat', 'Waktu', 'Sementara', 'Begitu', 'Selama', 'Usai', 'Sesudah', 'Selesai', 'Pasar', 'Bank', 'Mall', 'Sekolah', 'Kelas', 'Dokter', 'Perawat', 'Guru', 'Teller', 'Rumah', 'Sakit', 'Kos', 'Wali', 'Pegawai', 'Petugas', 'Ibu', 'Bapak', 'Beberapa', 'Banyak', 'Semua', 'Para', 'Seorang', 'Sebuah', 'Ayah', 'Istri', 'Suami', 'Anak', 'Teman', 'Kakak', 'Adik', 'Kereta', 'Pesawat', 'Pramugari', 'Mandor', 'Pelayan', 'Koki', 'Satpam', 'Liburan', 'Senja', 'Keluarga', 'Nyonya', 'Kampung', 'Desa', 'Taman', 'Pantai', 'Stasiun', 'Bandara', 'Restoran', 'Pabrik', 'Apartemen', 'Mudik', 'Setiap', 'Siang', 'Penumpang', 'Buruh', 'Nelayan', 'Warga', 'Tetangga', 'Nenek', 'Kakek', 'Keesokan', 'Sepulang', 'Pukul', 'Jam']);
const ROLE_RE = /\b(istrinya|istri|suaminya|suami|ibunya|ibu|ayahnya|ayah|anaknya|anak|temannya|teman|sahabatnya|sahabat|pelanggan|pembeli|bosnya|atasan|atasannya|rekan kerja|rekannya|pacarnya|pacar|kakaknya|adiknya|tetangga|tetangganya|klien)\b/;
function namesIn(text: string): string[] { const out: string[] = []; const ws = text.split(/\s+/); ws.forEach((w, i) => { const m = w.replace(/[^A-Za-z]/g, ''); if (!/[A-Za-z]-[A-Za-z]/.test(w) && /^[A-Z][a-z]{2,}$/.test(m) && !NAME_STOP.has(m) && !/(nya|lah|kah)$/.test(m) && !/^(Pak|Bu|Bapak|Ibu|Mas|Mbak|Kak|Bang|Om|Tante)$/.test(m)) out.push(m); }); return out; }

// ------------------------------------------------------------------ dunia dari naskah
/** papan nama bangunan dari naskah: "SMA Negeri 3", "kos putri", "Puskesmas", "Bank ..." */
function signFor(b: string, all: string): string | undefined {
  if (b === 'sekolah') { const m = /\b(sd|smp|sma|smk|mts|ma)\s*(negeri|n)?\s*(\d+)?/.exec(all); if (m) return (m[1].toUpperCase() + ' NEGERI ' + (m[3] ?? '1')); if (/sekolah dasar/.test(all)) return 'SD NEGERI 1'; }
  if (b === 'kos') return /\b(putri|perempuan|cewek)\b/.test(all) ? 'KOS PUTRI' : /\b(putra|cowok)\b/.test(all) ? 'KOS PUTRA' : undefined;
  if (b === 'rs') return /\bpuskesmas\b/.test(all) ? 'PUSKESMAS' : /\bklinik\b/.test(all) ? 'KLINIK SEHAT' : undefined;
  if (b === 'pasar') { const m = /\bpasar ([a-z]+)\b/.exec(all); if (m && !/^(tradisional|ikan|pagi|malam|yang|itu|ini|dan|untuk|di|ke)$/.test(m[1])) return 'PASAR ' + m[1].toUpperCase(); }
  const NAMED: Record<string, [RegExp, string]> = { stasiun: [/\bstasiun ([a-z]+)\b/, 'STASIUN '], bandara: [/\bbandara ([a-z]+)\b/, 'BANDARA '], restoran: [/\b(?:restoran|resto|rumah makan) ([a-z]+)\b/, 'RESTORAN '], apartemen: [/\bapartemen ([a-z]+)\b/, ''], pabrik: [/\bpabrik ([a-z]+)\b/, 'PABRIK '], kelontong: [/\bwarung (?:bu|mbak|pak|mang|bang) ([a-z]+)\b/, 'WARUNG '] };
  const nm = NAMED[b]; if (nm) { const m = nm[0].exec(all); if (m && !/^(yang|itu|ini|dan|untuk|di|ke|tua|besar|kecil|baru|lama|mewah|kota|tempat|sepi|ramai|internasional|tujuan|terdekat|tersebut|sebelah|ternama|terkenal|keluarga|sederhana)$/.test(m[1])) return nm[1] + (b === 'kelontong' ? (/warung (bu|mbak|pak|mang|bang)/.exec(all)![1].toUpperCase() + ' ') : '') + m[1].toUpperCase() + (b === 'apartemen' ? ' RESIDENCE' : ''); }
  if (b === 'pabrik' && /\b(garmen|konveksi|tekstil|baju)\b/.test(all)) return 'PT GARMEN NUSANTARA'; if (b === 'pabrik' && /\b(makanan|mi|roti|biskuit)\b/.test(all)) return 'PT PANGAN SEJAHTERA';
  return undefined;
}
const GENERIC_ACT: Record<string, SpotAct> = { minimarket: 'shop', kelontong: 'shop', pasar: 'shop', 'ruang-kerja': 'type', 'ruang-tamu': 'sit', kamar: 'sit', 'warung-makan': 'eat', 'kedai-kopi': 'sit', rs: 'wait', sekolah: 'sit', apotek: 'talk', kantor: 'type', rumah: 'sit' };
/** naskah tanpa tokoh/tempat (penjelasan, tips): tempat dipilih dari topik kalimat */
const TOPIC_PLACE: [RegExp, string][] = [
  [/\b(harga|belanja|berbelanja|membeli|beli|kebutuhan pokok|sembako|diskon|promo|kasir|struk)\b/, 'minimarket'],
  [/\b(gaji|bekerja|kerja|kantor|bos|atasan|karier|karir|rapat|lembur|pekerjaan|produktif|produktivitas)\b/, 'kantor/ruang-kerja'],
  [/\b(sakit|dokter|kesehatan|obat|penyakit|gejala|periksa)\b/, 'rs'], [/\b(apotek|vitamin)\b/, 'apotek'],
  [/\b(sekolah|belajar|ujian|guru|murid|siswa|pelajaran|nilai rapor)\b/, 'sekolah'],
  [/\b(makan|lapar|kuliner|nasi|jajan|makanan)\b/, 'warung-makan'], [/\b(kopi|nongkrong|ngopi)\b/, 'kedai-kopi'],
  [/\b(tidur|istirahat|lelah|capek|insomnia|bangun pagi|begadang|mimpi)\b/, 'rumah/kamar'],
  [/\b(uang|tabungan|menabung|utang|hutang|cicilan|tagihan|penghasilan|pengeluaran|keuangan|mencatat|catatan|anggaran|investasi|boros|hemat|cukup)\b/, 'rumah/ruang-tamu'],
  [/\b(ponsel|hp|media sosial|internet|online|scroll|notifikasi|aplikasi)\b/, 'rumah/ruang-tamu'],
  [/\b(jalan|kota|macet|orang-orang|ramai|keramaian|tetangga)\b/, 'jalan']];
export function worldFor(plan: PlanLike): { spec: WorldSpec; places: ({ b: string; room: string } | 'out' | null)[] } {
  VS = plan.vseed ?? 0;
  const generic = !plan.cine?.hero && !realNames(plan).length && !plan.scenes.some(s => s.cine?.place) && plan.scenes.filter(s => matchPlace(s.text, null)).length < plan.scenes.length / 2;
  let prevB: string | null = null; let lastTopic: string | undefined; const places = plan.scenes.map(s => {
    if (generic && !matchPlace(s.text, prevB)) { const tp = TOPIC_PLACE.find(([re]) => re.test(low(s.text)))?.[1] ?? lastTopic ?? 'rumah/ruang-tamu'; lastTopic = tp; s = { ...s, cine: { ...s.cine, place: tp } }; } const fixed = s.cine?.place; let m: { b: string; room: string } | 'out' | null = null;
    if (fixed) { if (/^(jalan|luar|out|trotoar)$/.test(fixed)) m = 'out'; else { const [b, room] = fixed.split('/'); if (BUILDINGS[b]) m = { b, room: room && BUILDINGS[b].rooms.some(r => r.id === room) ? room : BUILDINGS[b].rooms[0].id }; else m = matchPlace(fixed, prevB); } }
    // tempat yang jelas disebut di kalimat ("di dapur", "ke apotek") mengalahkan isian Gemini yang berbeda
    if (fixed && m) { const tx = matchPlace(s.text, prevB); const tl = low(s.text); if (tx && tx !== 'out' && (m === 'out' || tx.b !== m.b || tx.room !== m.room)) { const w = CAT.filter(c => c.b === tx.b && c.room === tx.room).flatMap(c => c.words); if (w.some(x => new RegExp('\\b(di|ke|dalam|menuju|masuk ke|memasuki|samping|sebelah|dekat|depan|atas|tepi) ' + x + '\\b').test(tl)) || (m !== 'out' && tx.b === m.b && !fixed.includes('/'))) m = tx; } else if (tx === 'out' && m !== 'out' && /\b(keluar|ke luar|di jalan|di trotoar|di halte|menyeberang)\b/.test(tl)) m = 'out'; }
    if (!m) m = matchPlace(s.text, prevB); if (m && m !== 'out') prevB = m.b; return m; });
  storyPlaces(plan.scenes.map(s => s.text), places); // cerita pindahan: tetap di rumah, "meninggalkan rumah" → keluar
  const all = low(plan.scenes.map(s => s.text).join(' ')); const used: string[] = []; for (const p of places) if (p && p !== 'out' && !used.includes(p.b)) used.push(p.b);
  // rumah versi kampung / desa / mewah
  const homeAlt = used.includes('rumah-mewah') ? 'rumah-mewah' : DESA_RE.test(all) ? 'rumah-desa' : KAMPUNG_RE.test(all) ? 'rumah-kampung' : null;
  if (homeAlt) { places.forEach((p, i) => { if (p && p !== 'out' && p.b === 'rumah') places[i] = { b: homeAlt, room: (homeAlt === 'rumah-mewah' ? MEWAH_MAP : HOME_ALT[homeAlt])[p.room] ?? BUILDINGS[homeAlt].rooms[0].id }; }); const k = used.indexOf('rumah'); if (k >= 0) { if (used.includes(homeAlt)) used.splice(k, 1); else used[k] = homeAlt; } }
  const pick0 = plan.cine?.street && STREETS[plan.cine.street] ? plan.cine.street : PANTAI_RE.test(all) ? 'pantai' : DESA_RE.test(all) ? 'desa' : KAMPUNG_RE.test(all) && !used.some(b => ['kantor', 'mall', 'bank', 'bandara', 'apartemen'].includes(b)) ? 'kampung' : TAMAN_RE.test(all) ? 'taman' : null;
  let street = pick0 ?? (RAYA_RE.test(all) || ['kantor', 'pom-bensin', 'mall', 'rs', 'bank', 'stasiun', 'bandara', 'pabrik', 'apartemen'].some(b => used.includes(b)) ? 'raya' : used.every(b => b === 'rumah' || b === 'kos' || b === 'rumah-mewah') && used.length ? 'perumahan' : 'kota');
  if (!used.length) used.push(({ perumahan: 'rumah', kampung: 'rumah-kampung', desa: 'rumah-desa', pantai: 'kelontong', taman: 'kedai-kopi' } as Record<string, string>)[street] ?? 'kedai-kopi');
  const st = STREETS[street]; const fill = st.fill.filter(f => !used.includes(f)); const R = rng((hashStr(all) ^ VS) >>> 0 || 1);
  const lots: LotSpec[] = used.map(b => ({ type: b, interior: true, sign: signFor(b, all) }));
  // pengisi kiri-kanan: 2–3 di kiri, sisanya di kanan, total ±7
  const nFill = Math.max(3, 7 - lots.length); const left: LotSpec[] = [], right: LotSpec[] = [];
  const bag = fill.slice().sort(() => R() - .5); for (let i = 0; i < nFill; i++) { const ty = street === 'perumahan' && R() > .35 ? 'rumah' : (street === 'kampung' || street === 'desa') && R() > .3 ? st.fill[0] : bag.length ? bag[i % bag.length] : 'rumah'; (i % 2 ? right : left).push({ type: ty }); }
  return { spec: { street, lots: [...left, ...lots, ...right], seed: (hashStr(all) ^ VS) >>> 0 || 1 }, places };
}

// ------------------------------------------------------------------ jalur & pose
export function walkAt(keys: WalkKey[], t: number): { p: THREE.Vector3; face: number; walking: boolean; phase: number; s: number } {
  if (t <= keys[0].t) return { p: keys[0].p.clone(), face: keys[0].face ?? 0, walking: false, phase: 0, s: 0 };
  let dist = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1]; const seg = b.cut ? 0 : a.p.distanceTo(b.p);
    if (t < b.t || (i === keys.length - 2 && t <= b.t)) { if (a.p.y < -50) return { p: a.p.clone(), face: a.face ?? 0, walking: false, phase: 0, s: dist }; const u = (t - a.t) / Math.max(1e-4, b.t - a.t); const moving = seg > .02; const p = a.p.clone().lerp(b.p, moving ? u : 0);
      const face = moving ? Math.atan2(b.p.x - a.p.x, b.p.z - a.p.z) : (a.face ?? b.face ?? 0); return { p, face, walking: moving, phase: (dist + seg * u) / .17 * Math.PI, s: dist + seg * u }; }
    dist += seg;
  }
  const L = keys[keys.length - 1]; return { p: L.p.clone(), face: L.face ?? 0, walking: false, phase: 0, s: dist };
}
export function segAt(segs: PoseSeg[], t: number): { cur: PoseSeg; prev: PoseSeg; k: number } {
  let i = 0; while (i < segs.length - 1 && t >= segs[i + 1].t) i++; const cur = segs[i], prev = segs[Math.max(0, i - 1)]; return { cur, prev, k: Math.min(1, Math.max(0, (t - cur.t) / .45)) };
}
/** titik di sepanjang jalur tokoh pada jarak s */
function trailAt(keys: WalkKey[], s: number): THREE.Vector3 { let d = 0; for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; const seg = b.cut ? 0 : a.p.distanceTo(b.p); if (d + seg >= s && seg > 0) return a.p.clone().lerp(b.p, (s - d) / seg); d += seg; } return keys[keys.length - 1].p.clone(); }

// ------------------------------------------------------------------ kamera: batas & penghalang
function inBox(b: THREE.Box3, p: THREE.Vector3, pad = 0) { return p.x > b.min.x - pad && p.x < b.max.x + pad && p.y > b.min.y - pad && p.y < b.max.y + pad && p.z > b.min.z - pad && p.z < b.max.z + pad; }
function fixPos(W: World, pos: THREE.Vector3, heroPlace: string): THREE.Vector3 {
  const p = pos.clone(); let pl = W.places[placeAt(W, p)];
  const hp = W.places[heroPlace]; const hl = hp.lot ? W.lots.find(l => l.id === hp.lot) : undefined; const seeThru = !!hl && !!hl.def.glassFront && hl.rooms[0] === heroPlace;
  if (pl.id === W.out && hp.kind === 'in' && placeAt(W, p) === W.out && (p.z < .2 || !seeThru)) pl = hp; else if (heroPlace === W.out && pl.kind === 'in') pl = hp;
  p.x = Math.min(pl.max.x, Math.max(pl.min.x, p.x)); p.z = Math.min(pl.max.z, Math.max(pl.min.z, p.z)); p.y = Math.min(pl.max.y, Math.max(pl.min.y, p.y));
  for (let it = 0; it < 3; it++) for (const b of W.obst) { if (!inBox(b, p, .14)) continue; if (b.max.y < .95 && p.y < b.max.y + .45) { p.y = b.max.y + .45; continue; }
    const dx1 = p.x - (b.min.x - .14), dx2 = (b.max.x + .14) - p.x, dz1 = p.z - (b.min.z - .14), dz2 = (b.max.z + .14) - p.z; const m = Math.min(dx1, dx2, dz1, dz2);
    if (m === dx1) p.x = b.min.x - .15; else if (m === dx2) p.x = b.max.x + .15; else if (m === dz1) p.z = b.min.z - .15; else p.z = b.max.z + .15; }
  if (pl.id === W.out) for (const s of W.solids) if (inBox(s, p)) p.z = Math.max(p.z, s.max.z + .25);
  return p;
}
/** benda padat sungguhan (dinding, pintu, perabot) di garis a→b — raycast ke mesh dunia */
const _rc = new THREE.Raycaster(); const _solid = new WeakMap<World, THREE.Object3D[]>();
function meshBlocked(W: World, a: THREE.Vector3, b: THREE.Vector3, end = .22): boolean {
  let list = _solid.get(W); if (!list) { list = []; W.scene.updateMatrixWorld(true); W.scene.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || (o as THREE.InstancedMesh).isInstancedMesh || !o.visible) return; const mt = m.material as THREE.Material; if (Array.isArray(mt) || mt.transparent || (mt as THREE.MeshBasicMaterial).side === THREE.BackSide) return; let p: THREE.Object3D | null = o, vis = true; while (p) { if (!p.visible) vis = false; p = p.parent; } if (!vis) return; m.geometry.computeBoundingSphere(); if ((m.geometry.boundingSphere?.radius ?? 0) * Math.max(o.matrixWorld.getMaxScaleOnAxis(), 1e-3) > 40) return; list!.push(o); }); _solid.set(W, list); }
  const d = b.clone().sub(a); const L = d.length(); if (L < .3) return false; _rc.set(a, d.normalize()); _rc.near = .05; _rc.far = L - end;
  return _rc.intersectObjects(list, false).some(h => h.point.y > .08);
}
/** garis kamera→tokoh menembus dinding antar-ruang (bukan lewat pintu/kaca depan) */
function crossWall(W: World, a: THREE.Vector3, b: THREE.Vector3): boolean {
  const pa = placeAt(W, a), pb = placeAt(W, b); if (pa === pb) return false; const A = W.places[pa], B = W.places[pb]; if (!A || !B) return false;
  const glass = (out: Place, inn: Place) => out.kind === 'out' && !!inn.lot && (() => { const l = W.lots.find(x => x.id === inn.lot); return !!l && !!l.def.glassFront && l.rooms[0] === inn.id; })();
  if (glass(A, B) || glass(B, A) || (A.kind === 'out' && B.kind === 'out')) return false;
  for (const d of W.doors) { if (!((d.a === pa && d.b === pb) || (d.a === pb && d.b === pa))) continue; const dz = b.z - a.z; if (Math.abs(dz) < 1e-3) continue; const u = (d.p.z - a.z) / dz; if (u < 0 || u > 1) continue;
    const x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u; if (Math.abs(x - d.p.x) < d.w / 2 + .05 && y < 2.1) return false; }
  return true;
}
/** jarak titik c ke ruas a→b (hanya bagian tengah ruas: u0..1-u0) */
function segDist(c: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, u0 = .05) { const ab = b.clone().sub(a); const L2 = ab.lengthSq() || 1; const u = c.clone().sub(a).dot(ab) / L2; if (u < u0 || u > 1 - u0) return 9; return a.clone().addScaledVector(ab, u).distanceTo(c); }
const _ray = new THREE.Ray(); const _hit = new THREE.Vector3();
function blocked(W: World, from: THREE.Vector3, to: THREE.Vector3): boolean {
  const dir = to.clone().sub(from); const L = dir.length(); dir.normalize(); _ray.set(from, dir);
  for (const b of W.obst) { if (inBox(b, to, .05) || inBox(b, from, .05)) continue; if (_ray.intersectBox(b, _hit) && _hit.distanceTo(from) < L - .2 && _hit.y > .05) return true; }
  return false;
}

// ------------------------------------------------------------------ sutradara
const NPC_ROLE: [RegExp, string][] = [[/\b(polisi|polisinya|petugas polisi|penyidik|polwan)\b/, 'polisi'], [/\b(imam)\b/, 'imam'], [/\b(jamaah|jemaah)\b/, 'jamaah'], [/\b(pendeta|pastor|romo)\b/, 'pendeta'], [/\b(jemaat)\b/, 'jemaat'], [/\b(penata rambut|kapster|hairstylist)\b/, 'penata rambut'], [/\b(dosen|dosennya|profesor|dosen pembimbing)\b/, 'dosen'], [/\b(mahasiswa lain|teman kuliah|teman kampus)\b/, 'mahasiswa'], [/\b(pegawai bank|petugas bank|petugas kredit|marketing bank|account officer)\b/, 'pegawai bank'], [/\bteller\b/, 'teller'], [/\b(satpam|security|sekuriti)\b/, 'satpam'], [/\b(customer service|cs)\b/, 'cs'],
  [/\b(dokter|dokternya|dr)\b/, 'dokter'], [/\b(perawat|suster)\b/, 'perawat'], [/\b(guru|gurunya|wali kelas|bu guru|pak guru)\b/, 'guru'], [/\b(siswa|murid|teman sekelas|teman-temannya)\b/, 'siswa'], [/\b(ibu kos|bapak kos|pemilik kos)\b/, 'ibu kos'], [/\b(pasien lain|pasien)\b/, 'pasien'], [/\b(nasabah)\b/, 'nasabah'], [/\b(pembeli)\b/, 'pembeli'],[/\b(bos|bosnya|atasan|atasannya|direktur|manajer|pimpinan)\b/, 'bos'], [/\b(rekan|rekannya|rekan kerja)\b/, 'rekan'], [/\bkasir\b/, 'kasir'], [/\bbarista\b/, 'barista'], [/\bresepsionis\b/, 'resepsionis'], [/\b(pelayan|pelayannya|waiter|pramusaji)\b/, 'pelayan'], [/\b(koki|chef|juru masak)\b/, 'koki'], [/\b(pramugari|pramugara|awak kabin)\b/, 'pramugari'], [/\b(mandor|supervisor|kepala shift)\b/, 'mandor'], [/\b(buruh|buruh lain|pekerja pabrik|operator mesin)\b/, 'buruh'], [/\b(penumpang|penumpang lain)\b/, 'penumpang'], [/\b(nyonya|majikan|majikannya)\b/, 'nyonya'], [/\b(pembantu|asisten rumah tangga)\b/, 'pembantu'], [/\b(nenek|neneknya)\b/, 'nenek'], [/\bpetugas\b/, 'petugas'], [/\bapoteker\b/, 'apoteker'], [/\b(montir|mekanik)\b/, 'montir'], [/\b(penjual|pedagang)\b/, 'penjual'], [/\b(tukang cukur|kapster)\b/, 'tukang cukur']];
/** kata di naskah → titik bernama di jalan (pantai, taman, kampung, desa) */
const OUT_SPOTS: [RegExp, string][] = [[/\b(perahu|sampan)\b/, 'perahu'], [/\b(tepi pantai|bibir pantai|menatap laut|memandang laut|ombak|ke laut|matahari terbenam)\b/, 'tepi-pantai'], [/\b(payung|berjemur)\b/, 'payung'], [/\b(perahu|nelayan|jaring)\b/, 'perahu'], [/\b(kelapa muda|es kelapa)\b/, 'gerobak-kelapa'], [/\b(istana pasir|pasir)\b/, 'pasir'],
  [/\b(air mancur)\b/, 'air-mancur'], [/\b(bangku taman|bangku)\b/, 'bangku-taman'], [/\bayunan\b/, 'ayunan'], [/\b(rumput|piknik)\b/, 'rumput'], [/\b(bunga|taman bunga)\b/, 'bunga'], [/\b(jogging|lari pagi|berlari)\b/, 'jalur'],
  [/\b(pos ronda|ronda)\b/, 'pos-ronda'], [/\b(jemuran|menjemur)\b/, 'jemuran'], [/\b(gang)\b/, 'gang'], [/\b(pematang)\b/, 'pematang'], [/\b(saung|gubuk)\b/, 'saung'], [/\b(sawah|padi|petani)\b/, 'sawah'], [/\b(halaman)\b/, 'halaman'], [/\b(jalan desa|jalan tanah)\b/, 'jalan-desa']];
/** kata di naskah → nama titik dalam ruangan */
const SPOT_ALIAS: [RegExp, string][] = [[/\b(naik kereta|kereta datang|kereta tiba|masuk gerbong|naik ke gerbong|pintu gerbong)\b/g, ' pintu kereta '], [/\b(menunggu kereta|di peron)\b/g, ' tepi peron '], [/\b(tap kartu|gerbang tiket|melewati gerbang)\b/g, ' gerbang '],
  [/\b(check in|check-in|menyerahkan paspor|bagasi)\b/g, ' checkin '], [/\b(memandang|menatap|melihat) (ke )?(luar )?jendela\b|\bpemandangan\b|\bpesawat (lepas landas|mendarat|terparkir)\b/g, ' jendela '], [/\b(boarding|naik pesawat)\b/g, ' gate '],
  [/\b(main piano|bermain piano|memainkan piano)\b/g, ' piano '], [/\b(berenang|tepi kolam|pinggir kolam)\b/g, ' tepi kolam '], [/\b(berjemur|kursi santai)\b/g, ' kursi santai '], [/\b(lini produksi|ban berjalan|konveyor)\b/g, ' konveyor '], [/\b(reservasi|membayar tagihan)\b/g, ' kasir '],
  [/\b(lesehan|di atas tikar|duduk di tikar)\b/g, ' lesehan '], [/\b(merapikan|memotong|potong|mencukur|menata|mewarnai|mengecat) rambut(nya)?\b|\b(creambath|smoothing|keramas)\b/g, ' kursi '], [/\b(melapor|lapor|membuat laporan|mengurus skck|surat kehilangan)\b/g, ' loket '], [/\b(check in|memesan kamar|menyerahkan kunci)\b/g, ' meja-resepsionis ']];
/** kata di kalimat → perabot yang perlu ikut terlihat di bingkai */
const ITEM_WORDS: [RegExp, string[]][] = [[/\b(dinding|tembok|foto|bingkai|paku|potret)\b/, ['wall-photos']], [/\b(akuarium|ikan hias)\b/, ['aquarium']], [/\b(kolam|berenang)\b/, ['pool']], [/\bpiano\b/, ['piano']], [/\b(jendela|pemandangan|pesawat)\b/, ['view-window', 'window']],
  [/\b(papan jadwal|jadwal)\b/, ['depart-board']], [/\b(kereta|gerbong)\b/, ['train']], [/\b(konveyor|ban berjalan|lini produksi)\b/, ['conveyor']], [/\bmesin\b/, ['machine']], [/\bforklift\b/, ['forklift']], [/\b(check in|konter|bagasi)\b/, ['checkin-counter']],
  [/\b(tangga)\b/, ['stairs']], [/\b(lampu gantung|lampu kristal)\b/, ['chandelier']], [/\b(tv|televisi)\b/, ['tv-stand']], [/\b(kulkas)\b/, ['fridge']], [/\b(lemari)\b/, ['wardrobe']], [/\b(cermin)\b/, ['mirror']], [/\b(papan tulis)\b/, ['whiteboard', 'blackboard']], [/\b(atm)\b/, ['atm']], [/\b(ranjang|kasur)\b/, ['bed', 'hosp-bed']], [/\b(rak)\b/, ['rack-shelf', 'bookshelf']], [/\b(mesin cuci)\b/, ['washer-row']], [/\b(kompor)\b/, ['kitchen', 'kitchen-line']]];
/** kalimat bersubjek NPC tapi melibatkan tokoh utama ("menyapanya", "mengantar mereka", "memanggil Andi") */
function involvesHero(t: string, hero: string): boolean { const m = /\b((me|mem|men|meng|ber)[a-z]+)\s+([a-z]+)/.exec(t); if (!m) return false; return /nya$/.test(m[1]) || /^(mereka|kami|kita|dia|ia|beliau)$/.test(m[3]) || (!!hero && m[3] === hero); }
const npcRoleOf = (t: string) => NPC_ROLE.find(([re]) => re.test(t))?.[1];
/** nama tokoh utama untuk seluruh naskah (dipakai semua babak) */
/** nama yang benar-benar nama: muncul di tengah kalimat, atau di awal ≥2 kalimat (kata kapital awal kalimat seperti "Harga" bukan nama) */
/** kata kedua yang menandakan kata pertama adalah nama orang ("Raka duduk…", "Sinta menatap…") */
const BODY_VERB = /^(duduk|berdiri|tidur|berjalan|berlari|menangis|tersenyum|tertawa|termenung|melamun|terdiam|menatap|memandang|melihat|membuka|menutup|memeluk|membawa|mengangkat|memegang|mengambil|bangun|terbangun|pulang|pergi|datang|masuk|keluar|menghela|berbisik|berteriak|berkata|bertanya|menjawab|mengemas|berkemas|menulis|membaca|memasak|mencuci|menyapu|mengetik|menelepon|menunggu|mengingat|teringat|merasa|sedang|masih|sudah|akhirnya|pun|kini|lalu|kemudian|selalu|juga)$/;
function realNames(plan: PlanLike): string[] { const mid = new Set<string>(), start = new Map<string, number>(); for (const s of plan.scenes) for (const part of s.text.split(/(?<=[.!?])\s+/)) { const ns = namesIn(part); const first = part.trim().split(/\s+/)[0]?.replace(/[^A-Za-z]/g, ''); const second = part.trim().split(/\s+/)[1]?.toLowerCase().replace(/[^a-z]/g, '') ?? ''; for (const n of ns) if (n === first) { start.set(n, (start.get(n) ?? 0) + 1); if (BODY_VERB.test(second)) mid.add(n); } else mid.add(n); }
  return plan.scenes.flatMap(s => namesIn(s.text)).filter(n => mid.has(n) || (start.get(n) ?? 0) >= 2); }
export function heroNameOf(plan: PlanLike): string { const sc = plan.scenes; const allNames = realNames(plan); const fam = (n: string) => sc.some(s => new RegExp('\\b(keluarga|nyonya|tuan|bapak|ibu|pak|bu) ' + n + '\\b', 'i').test(s.text)); return plan.cine?.hero ?? allNames.find(n => !fam(n)) ?? allNames[0] ?? 'Tokoh'; }
const ACT_STREET: [RegExp, string][] = [[/\b(pantai|pesisir|tepi laut|pinggir laut)\b/, 'pantai'], [/\b(desa|kampung halaman|pedesaan|sawah|rumah nenek|rumah kakek)\b/, 'desa'], [/\b(taman kota|ke taman|di taman)\b/, 'taman'], [/\b(gang|kampung)\b/, 'kampung'], [/\b(kota|jakarta|ibu kota|perkotaan|kantor|tempat kerja)\b/, 'kota']];
const TRAVEL_RE = /\b(pergi|berangkat|menuju|tiba|sampai|mudik|pulang|liburan|berlibur|kembali|pindah|perjalanan)\b/;
/** Babak: naskah dipecah saat tokoh berpindah ke lingkungan lain (kota → desa → pantai…); tiap babak punya dunia sendiri */
export interface CineAct { from: number; to: number; start: number; end: number; plan: PlanLike }
export function actsOf(plan: PlanLike): CineAct[] {
  const sc = plan.scenes; if (!sc.length) return []; const hero = heroNameOf(plan); const dur = plan.duration ?? sc[sc.length - 1].end + .6;
  const cuts: [number, string | undefined][] = [[0, undefined]]; let cur: string | undefined;
  sc.forEach((s, i) => { const t = low(s.text); const st = ACT_STREET.find(([re]) => re.test(t))?.[1]; if (!st) return;
    if (i === 0 || cur === undefined && cuts.length === 1 && i < 2 && !TRAVEL_RE.test(t)) { cur = st; cuts[0][1] = st === 'kota' ? undefined : st; return; }
    if (st !== (cur ?? 'kota') && TRAVEL_RE.test(t)) { cuts.push([i, st === 'kota' ? undefined : st]); cur = st; } else if (cur === undefined) cur = st; });
  const hero1 = realNames(plan).length || plan.cine?.hero ? hero : undefined;
  if (!cuts[0][1] && plan.cine?.street && plan.cine.street !== 'kota') cuts[0][1] = plan.cine.street;
  if (cuts.length === 1) return [{ from: 0, to: sc.length, start: 0, end: dur, plan: { ...plan, cine: { ...plan.cine, hero: hero1 } } }];
  return cuts.map(([i, st], k) => { const j = k + 1 < cuts.length ? cuts[k + 1][0] : sc.length; const start = k ? sc[i].start : 0; const end = j < sc.length ? sc[j].start : dur;
    const scenes = sc.slice(i, j).map((s, n) => { if (n || !k) return s; const tx = low(s.text); let fx = s.cine?.fx; if (!fx && !FX_RULES.some(([re]) => re.test(tx)) && /\b(mudik|berangkat|menuju|perjalanan|pergi ke|pulang ke|kembali ke|pindah ke)\b/.test(tx) && !/\b(jalan kaki|berjalan)\b/.test(tx)) fx = /\b(motor|ojek)\b/.test(tx) ? 'ride' : 'drive';
      return fx ? { ...s, cine: { ...s.cine, fx, place: s.cine?.place ?? 'jalan' } } : s; });
    return { from: i, to: j, start, end, plan: { ...plan, scenes, duration: end, cine: { ...plan.cine, hero: hero1, street: st ?? (k ? 'kota' : plan.cine?.street) } } }; });
}
// ------------------------------------------------------------------ pakaian dari naskah ("berkerudung hitam", "kemeja biru", "rok merah")
const COLOR_WORDS: Record<string, string> = { 'ungu muda': '#c8a8e8', 'biru muda': '#7fb4ea', 'biru dongker': '#243a6a', 'biru tua': '#2a4a8a', 'hijau tosca': '#2bb3a6', 'hijau tua': '#2f6a3e', 'hijau muda': '#8ed08a', 'merah muda': '#f08fb0', 'abu-abu': '#9aa0a8', 'abu abu': '#9aa0a8',
  merah: '#d8443c', biru: '#3a6fd8', navy: '#243a6a', hijau: '#3f9a55', tosca: '#2bb3a6', kuning: '#e8c23a', hitam: '#2a2a2e', putih: '#f2f2ef', abu: '#9aa0a8', ungu: '#8a5ad0', pink: '#f08fb0', cokelat: '#7a5236', coklat: '#7a5236', krem: '#e8d8b8', oranye: '#ee8a3a', jingga: '#ee8a3a', emas: '#d4a83a', maroon: '#7a2232', marun: '#7a2232', salem: '#f0a090', mint: '#9ee0c0', lilac: '#c8a8e8' };
const COLOR_RE = '(' + Object.keys(COLOR_WORDS).sort((a, b) => b.length - a.length).join('|') + ')';
const HIJAB_C = new RegExp('\\b(?:berkerudung|berjilbab|berhijab|kerudung(?:nya)?|jilbab(?:nya)?|hijab(?:nya)?|khimar|pashmina)(?:\\s+(?:yang\\s+)?(?:berwarna\\s+|warna\\s+)?' + COLOR_RE + ')?\\b');
const TOP_C = new RegExp('\\b(?:baju|kemeja|kaos|kaus|gamis|jaket|blus|kebaya|seragam|sweter|sweater|hoodie|batik|tunik)(?:nya)?\\s+(?:yang\\s+)?(?:berwarna\\s+|warna\\s+)?' + COLOR_RE + '\\b');
const BOT_C = new RegExp('\\b(celana|rok|sarung)(?:nya)?\\s+(?:yang\\s+)?(?:berwarna\\s+|warna\\s+)?' + COLOR_RE + '\\b');
function dressFromText(plan: PlanLike, cast: Actor[]) {
  const names = cast.map(a => low(a.name).trim()); const hero = cast[0]; const extra = realNames(plan).map(n => low(n).trim()).filter(n => /^[a-z]+$/.test(n) && !names.includes(n));
  for (const s of plan.scenes) { const t = low(s.text); if (!HIJAB_C.test(t) && !TOP_C.test(t) && !BOT_C.test(t)) continue;
    // pemilik pakaian: nama yang disebut di kalimat; tanpa nama → tokoh utama
    const owners = cast.filter((a, i) => names[i] && new RegExp('\\b' + names[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(t)); if (!owners.length && extra.some(n => new RegExp('\\b' + n + '\\b').test(t))) continue; const who = owners.length ? owners[0] : hero;
    const L = who.look = { ...who.look }; const h = t.match(HIJAB_C); if (h) { L.hair = 'hijab'; if (h[1]) L.hairCol = COLOR_WORDS[h[1]]; }
    const tp = t.match(TOP_C); if (tp) { L.top = COLOR_WORDS[tp[1]]; if (/\b(gamis|tunik)\b/.test(t)) { L.skirt = false; L.bottom = L.top; } }
    const bt = t.match(BOT_C); if (bt) { L.bottom = COLOR_WORDS[bt[2]]; if (bt[1] === 'rok' || bt[1] === 'sarung') L.skirt = true; } }
}
export function direct(plan: PlanLike, W: World, spec: WorldSpec, places: ({ b: string; room: string } | 'out' | null)[]): Direction {
  VS = plan.vseed ?? 0;
  const sc = plan.scenes; const dur = plan.duration ?? (sc.length ? sc[sc.length - 1].end + .6 : 6); const R = rng(spec.seed ?? 1);
  const RN = new Set(realNames(plan)); const generic = !RN.size && !plan.cine?.hero; const allNames = sc.flatMap(s => namesIn(s.text)).filter(n => RN.has(n)); const fam = (n: string) => sc.some(s => new RegExp('\\b(keluarga|nyonya|tuan|bapak|ibu|pak|bu) ' + n + '\\b', 'i').test(s.text)); const heroName = plan.cine?.hero ?? allNames.find(n => !fam(n)) ?? allNames[0] ?? 'Tokoh';
  const hero: Actor = { id: 'hero', name: heroName, look: lookFor(heroName, '', hashStr(heroName) + 3), keys: [], segs: [], talk: [] };
  const actors: Actor[] = [hero]; const beats: Beat[] = [];
  const lotOf = (b: string) => W.lots.find(l => l.type === b && l.interior) ?? W.lots.find(l => l.type === b);
  const moveStory = isMoveStory(sc.map(x => x.text)); let prevFloor: Spot | undefined;
  let sameRun = 0; let prevSpot: Spot | undefined; let curPlace = '', curP = new THREE.Vector3(), curFace = 0, curLot: string | null = null; let tod = 0, rain = 0; const used = new Set<string>();
  const others = new Map<string, Actor>(); const heroTook = new Set<string>(); let lastOther: string | undefined;
  sc.forEach((s, i) => {
    const t = low(s.text); const pm = places[i]; const standUp = /\b(berdiri|bangkit|beranjak)\b/.test(t) && !/\bduduk\b/.test(t);
    // tempat tujuan
    let place = curPlace; let spot: Spot | undefined;
    if (pm === 'out' || (!pm && !curPlace)) { place = W.out; } else if (pm) { const lot = lotOf(pm.b); if (lot) { place = lot.rooms.find(r => r.endsWith('/' + pm.room)) ?? lot.rooms[0] ?? W.out; curLot = lot.id; } }
    if (!place) place = W.out;
    let comesRole: string | undefined; let roleStay = false; let cutaway: Beat['cutaway']; let subjM: RegExpExecArray | null = null; { const r0 = npcRoleOf(t); if (r0 && i > 0 && curPlace && W.places[curPlace]?.kind === 'in' && !t.includes(low(heroName)) && !/^\s*(ia|dia)\b/.test(t) && (subjM = new RegExp('^\\s*(di [a-z]+( [a-z]+)?,?\\s+)?(sang |para |seorang )?' + r0 + '(nya)?( [a-z]+)?\\s+(sibuk\\s+|sedang\\s+|masih\\s+)?((me|mem|men|meng|ber)[a-z]+|duduk|tidur|berdiri|asyik)').exec(t)) && !involvesHero(t, low(heroName).trim())) {
      const want = place; const cand = Object.values(W.places).flatMap(pl => Object.values(pl.spots).filter(q => q.npc === r0)).sort((p, q) => (q.place === want ? 2 : 0) + (W.places[q.place].lot === W.places[curPlace].lot ? 1 : 0) - (p.place === want ? 2 : 0) - (W.places[p.place].lot === W.places[curPlace].lot ? 1 : 0));
      const comes = /\b(mengantar|mengantarkan|membawa|membawakan|menyajikan|menghidangkan|menghampiri|mendatangi|memberikan|menyerahkan)\b/.test(t); if (comes) { place = curPlace; roleStay = true; comesRole = r0; } else if (cand.length && (want === curPlace || W.places[cand[0].place].lot === W.places[curPlace].lot)) { place = curPlace; roleStay = true; let np: PoseName | undefined; for (const [re, , ps] of ACT_RULES) if (re.test(t)) { np = ps; break; } cutaway = { spot: cand[0], pose: np }; } } }
    const P = W.places[place];
    // kegiatan
    const tAct = low(s.text.replace(/^\s*(setelah|sesudah|usai|selesai|seusai)\b[^,]*,/i, ' ').replace(/^(.{12,}?)\s+untuk\s.*$/i, '$1')); let act: SpotAct = 'stand'; let pose: PoseName | undefined; for (const [re, a, ps] of ACT_RULES) if (re.test(tAct)) { act = a; pose = ps; break; }
    if (act === 'stand' && place !== W.out && /^(buku|koran|catatan|kopi|teh-manis|gelas)$/.test(HOLD_RULES.find(([re]) => re.test(t))?.[1] ?? '') && !/\b(berdiri|berjalan|melangkah|menuju|masuk|keluar|antre|mengantre)\b/.test(t)) act = 'sit';
    if (generic && act === 'stand' && place !== W.out && !/\b(berjalan|melangkah|menuju|masuk)\b/.test(tAct)) act = GENERIC_ACT[place.split('/')[1]] ?? GENERIC_ACT[W.lots.find(l => l.id === place.split('/')[0])?.type ?? ''] ?? 'stand';
    if (roleStay) { act = prevSpot?.act ?? 'stand'; pose = undefined; }
    if (s.cine?.act) { const a = s.cine.act as SpotAct; if (ACT_POSE[a]) { act = a; pose = undefined; } }
    // titik: cocokkan kegiatan, hindari titik NPC, utamakan titik yang sama bila tempat sama
    const spots = Object.values(P.spots).filter(q => !q.npc);
    if (place === W.out) { const named0 = OUT_SPOTS.find(([re, id]) => re.test(t) && P.spots[id])?.[1]; const want = named0 ?? (RAYA_RE.test(t) && /\b(halte|bus|angkot)\b/.test(t) ? 'halte' : /\bmenyeberang\b/.test(t) ? 'zebra' : /\b(duduk|bangku)\b/.test(t) ? 'bangku' : /\b(gerobak|jajan)\b/.test(t) ? 'gerobak' : null);
      spot = (want && P.spots[want]) || (curLot && curPlace !== W.out ? P.spots[curLot + '/depan'] : undefined) || (curPlace === W.out ? undefined : P.spots['trotoar'] || spots.find(q => !q.id.includes('/')) || spots[0]);
      if (!spot && curPlace === W.out) spot = { id: 'jalan-' + i, place, p: curP.clone(), face: curFace, act: 'look' };
      if (curPlace === W.out && /\b(berjalan|jalan kaki|melangkah|menyusuri)\b/.test(t)) { const p = curP.clone(); p.x += 3.2; p.z = Math.min(1.6, Math.max(.9, p.z)); spot = { id: 'jalan-' + i, place, p, face: Math.PI / 2, act: 'look' }; }
    } else {
      const own = act === 'serve' ? Object.values(P.spots).find(q => q.npc && q.act === 'serve') : undefined; if (own) heroTook.add(own.place + '#' + own.id);
      let tn = t.replace(/\b(menjenguk|samping (ranjang|kasur|tempat tidur))\b/g, ' jenguk '); for (const [re, w] of SPOT_ALIAS) tn = tn.replace(re, w); const near = (q: Spot) => new RegExp('\\b(dekat|samping|sebelah|depan|belakang) ' + q.id.replace(/-/g, ' ') + '\\b').test(tn) ? 1 : 0; const named = spots.filter(q => q.id.length > 2 && new RegExp('\\b' + q.id.replace(/-/g, ' ') + '\\b').test(tn)).sort((p, q) => (near(p) - near(q)) || (SEATED_ACTS.has(q.act) === SEATED_ACTS.has(act) ? 1 : 0) - (SEATED_ACTS.has(p.act) === SEATED_ACTS.has(act) ? 1 : 0) || (/^(meja|tengah)$/.test(q.id) ? 0 : 1) - (/^(meja|tengah)$/.test(p.id) ? 0 : 1) || q.id.length - p.id.length)[0];
      const nr = npcRoleOf(t); const npcHere = nr ? Object.values(P.spots).find(q => q.npc === nr) : undefined; const npcSubj = !!npcHere && new RegExp('(^|\\s)' + nr + '\\s+(me|mem|men|meng|ber|di)[a-z]+').test(t); const listen = npcSubj ? spots.filter(q => q.act === 'sit' && q.seat && q.p.distanceTo(npcHere!.p) < 5).sort((p, q) => p.p.distanceTo(npcHere!.p) - q.p.distanceTo(npcHere!.p))[0] : undefined; const talkSp = listen ?? (npcHere && !own ? spots.find(q => q.act === 'talk' && q.p.distanceTo(npcHere.p) < 2.6) ?? spots.filter(q => q.act === 'sit' && q.p.distanceTo(npcHere.p) < 2.6).sort((p, q) => p.p.distanceTo(npcHere.p) - q.p.distanceTo(npcHere.p))[0] : undefined);
      const sitTalk = act === 'talk' && curPlace === place && !!prevSpot && SEATED_ACTS.has(prevSpot.act) && !/\b(berdiri|bangkit|berjalan|menuju|mendatangi|ke kasir)\b/.test(t); if (sitTalk) act = prevSpot!.act;
      const stay = standUp && prevSpot && SEATED_ACTS.has(prevSpot.act) && act === 'stand' ? prevSpot : sitTalk && !named ? prevSpot : curPlace === place && act === 'stand' && !named && !talkSp && !own && prevSpot && !/\b(berjalan|melangkah|menuju|mendekati|pindah)\b/.test(t) ? prevSpot : undefined;
      const waitSp = /\b(menunggu|antre|mengantre|antrean)\b/.test(t) ? spots.find(q => q.act === 'wait') : undefined;
      spot = stay ?? own ?? named ?? waitSp ?? talkSp ?? spots.find(q => q.act === act && !used.has(q.id + place)) ?? spots.find(q => q.act === act) ?? (curPlace === place ? spots.find(q => q.p.distanceTo(curP) < .05) : undefined) ?? (act === 'stand' ? spots.find(q => q.id === 'tengah') : undefined) ?? spots.find(q => SEATED_ACTS.has(act) === SEATED_ACTS.has(q.act) && q.act !== 'lie') ?? spots[0];
    }
    if (roleStay && prevSpot && prevSpot.place === place) spot = prevSpot;
    if (prevSpot && prevSpot.place === place && prevSpot.act === act && spot && spot !== prevSpot && spot.act === act && (generic || SEATED_ACTS.has(act)) && !/\b(pindah|berdiri|berjalan|melangkah|menuju|mendekati|duduk di)\b/.test(t)) spot = prevSpot;
    // naskah tips: titik sama ≥2 kalimat berturut-turut → pindah ke titik lain di ruangan yang sama (berdiri, melihat ke luar…) agar tidak kaku
    if (generic && spot && spot === prevSpot && sameRun >= 2 && !HOLD_RULES.some(([re]) => re.test(t))) { const alt = Object.values(P.spots).filter(q => !q.npc && q !== spot && q.act !== 'lie' && !used.has(q.id + place + '#alt')).sort((x, y) => (y.act === 'look' ? 1 : 0) - (x.act === 'look' ? 1 : 0))[0]; if (alt) { spot = alt; used.add(alt.id + place + '#alt'); act = alt.act === 'sit' || alt.act === 'look' ? alt.act : 'stand'; } }
    sameRun = spot && spot === prevSpot ? sameRun + 1 : 1;
    if (!spot) spot = { id: 'x', place, p: V(0, 0, 1.2), face: 0, act: 'stand' };
    // cerita perasaan: duduk di lantai, termenung, mengemas, kardus kenangan — tetap duduk di lantai bila kalimat berikut tidak bergerak
    const carry = CARRY_RE.test(t) || (moveStory && LEAVE_RE.test(t)); const moving = /\b(berjalan|melangkah|menuju|keluar|berdiri|bangkit|beranjak|pergi|masuk|mendekati)\b/.test(t);
    let floorNow = false, packNow = false;
    if (place !== W.out && !carry && act !== 'lie' && (!SEATED_ACTS.has(act) || FLOOR_RE.test(t) || !Object.values(P.spots).some(q => q.seat && !q.npc))) { packNow = PACK_RE.test(t) || s.cine?.fx === 'pack' || (moveStory && BOX_RE.test(t) && !moving);
      floorNow = packNow || FLOOR_RE.test(t) || (SEATED_ACTS.has(act) && act !== 'type' && act !== 'eat') || (MOPE_RE.test(t) && !moving && (moveStory || /\/(kamar|kamar-utama|kamar-hotel)$/.test(place))) || (!!prevFloor && prevFloor.place === place && (act === 'stand' || act === 'look') && !moving); }
    if (floorNow) { if (prevFloor && prevFloor.place === place) spot = prevFloor; else { const c = P.spots['tengah'] ?? spot; const fp = c.p.clone(); if (P.kind === 'in') fp.z = Math.max(P.min.z + .9, Math.min(fp.z, P.max.z - 1.6)); spot = { id: 'lantai', place, p: fp, face: 0, act: 'stand' }; } act = 'stand'; }
    prevFloor = floorNow ? spot : undefined;
    used.add(spot.id + place); prevSpot = spot;
    if (!standUp && (act === 'stand' || (place !== W.out && !SEATED_ACTS.has(act) && SEATED_ACTS.has(spot.act)))) act = spot.act;
    if (standUp && SEATED_ACTS.has(act)) act = 'stand';
    if (!pose) pose = ACT_POSE[act]; for (const [re, ps] of POSE_RULES) if (re.test(t)) { if (!(SEATED_ACTS.has(act) && ['wave', 'cheer', 'clap', 'shock'].includes(ps))) pose = SEATED_ACTS.has(act) && ps !== 'phone' && ps !== 'scroll' && ps !== 'think' && ps !== 'write' && ps !== 'count' ? pose : ps; break; }
    let expr: ExprName = /\b(berbicara|berkata|mengobrol|bertanya|menjelaskan)\b/.test(t) ? 'talk' : 'neutral'; for (const [re, e] of EXPR_RULES) if (re.test(t)) { expr = e; break; }
    if (s.cine?.mood) expr = (s.cine.mood as ExprName) ?? expr;
    for (const [re, v] of TOD_RULES) if (re.test(t)) { tod = v; break; } if (s.cine?.time) { const m = TOD_RULES.find(([re]) => re.test(' ' + s.cine!.time + ' ')); if (m) tod = m[1]; }
    if (/\bhujan\b/.test(t) && !/\b(reda|berhenti)\b/.test(t)) rain = 1; else if (/\b(reda|cerah)\b/.test(t)) rain = 0;
    // perjalanan tokoh utama
    const a = s.start, b = s.end; let walk: [number, number] | null = null; const hk0 = hero.keys.length;
    const seat = SEATED_ACTS.has(act) && spot.seat ? 1 : 0; const lie = act === 'lie';
    const fwd = V(Math.sin(spot.face), 0, Math.cos(spot.face)); const goal = seat || lie ? spot.p.clone().addScaledVector(fwd, lie ? .9 : .42) : standUp && spot.seat ? spot.p.clone().addScaledVector(V(Math.cos(spot.face), 0, -Math.sin(spot.face)), .55).addScaledVector(fwd, -.1) : spot.p.clone();
    if (i === 0) { const start = place === W.out && /\b(berjalan|melangkah|datang|tiba)\b/.test(t) ? goal.clone().add(V(-3, 0, .2)) : goal.clone();
      hero.keys.push({ t: 0, p: start, face: spot.face }); if (start.distanceTo(goal) > .05) { const wt = start.distanceTo(goal) / .9; hero.keys.push({ t: a + .3 + wt, p: goal.clone() }); walk = [a + .3, a + .3 + wt]; } }
    else if (goal.distanceTo(curP) > .08 && !(seat && curPlace === place && curP.distanceTo(spot.p) < .1)) {
      const fromPlace = placeAt(W, curP) === curPlace ? curPlace : placeAt(W, curP); const rt = route(W, fromPlace, curP, place, goal); const pts = rt.pts;
      let len = 0; for (let k = 1; k < pts.length; k++) len += pts[k].distanceTo(pts[k - 1]);
      const prevStatic = hero.keys[hero.keys.length - 1].t; const pre = Math.min(1.2, Math.max(0, a - .6 - prevStatic)); const room = Math.max(1.2, (b - a) * .55 + pre); let speed = 1.1; if (len / speed > room) speed = Math.min(1.7, len / room);
      // melewati ≥2 pintu dalam: potong ke ruangan tujuan (cut on action)
      let forceKeep = 0; const inDoors = rt.doors.filter(d => d.kind !== 'open'); if (inDoors.length >= 2) { const ld = inDoors[inDoors.length - 1]; let bi = 0, bd = 1e9; pts.forEach((q, k) => { const dd = q.distanceTo(ld.p); if (dd < bd) { bd = dd; bi = k; } }); let acc = 0; for (let k = bi + 1; k < pts.length; k++) acc += pts[k].distanceTo(pts[k - 1]); forceKeep = acc + .7; }
      let t0 = a + .2 - (len / 1.1 > (b - a) - .5 ? pre : 0); const lastT = hero.keys[hero.keys.length - 1].t; t0 = Math.max(t0, lastT + .05);
      if (forceKeep || len / speed > room + .4) { // terlalu jauh: lompat potong ke dekat tujuan
        const keep = forceKeep ? Math.min(forceKeep, Math.max(1.6, room * speed)) : Math.max(1.6, room * speed); if (forceKeep) speed = 1.1; let acc = 0, k0 = pts.length - 1; while (k0 > 0 && acc + pts[k0].distanceTo(pts[k0 - 1]) < keep) { acc += pts[k0].distanceTo(pts[k0 - 1]); k0--; }
        const u = (keep - acc) / Math.max(1e-3, pts[k0].distanceTo(pts[k0 + 1] ?? pts[k0])); const st = pts[k0 + 1] ? pts[k0 + 1].clone().lerp(pts[k0], Math.min(1, u)) : pts[k0].clone();
        hero.keys.push({ t: a, p: curP.clone(), face: curFace }); hero.keys.push({ t: a + .001, p: st, cut: true }); pts.splice(0, k0 + 1, st); t0 = a + .05;
      } else hero.keys.push({ t: t0, p: curP.clone(), face: curFace });
      let tt = t0; for (let k = 1; k < pts.length; k++) { const d = pts[k].distanceTo(pts[k - 1]); if (d < .01) continue; tt += d / speed; hero.keys.push({ t: tt, p: pts[k].clone() }); }
      walk = [t0, tt];
      // lift: potong saat masuk lift
      for (const d of rt.doors) if (d.kind === 'lift') { const k = hero.keys.findIndex(q => q.t > t0 && q.p.distanceTo(d.p) < .6 && q.p.z < d.p.z); if (k > 0) hero.keys[k].cut = true; }
    }
    const tArrive = walk ? walk[1] : a;
    // pose: berjalan → tiba → kegiatan
    if (walk) hero.segs.push({ t: walk[0], pose: 'walk', expr: expr === 'sad' ? 'sad' : 'neutral', seat: 0 });
    if (seat || lie) { hero.keys.push({ t: tArrive + .45, p: lie ? V(spot.p.x, 0, spot.p.z + .55) : spot.p.clone(), face: spot.face }); }
    else hero.keys.push({ t: tArrive + .3, p: goal.clone(), face: spot.face });
    let hold: string | undefined = s.cine?.hold; if (!hold && !NO_HOLD.has(act) && !lie) hold = HOLD_RULES.find(([re]) => re.test(t))?.[1]; if (!hold && act === 'read') hold = 'buku'; if (carry) hold = 'kardus'; if (floorNow) hold = undefined;
    if (hold && walk && (hold === 'tas' || hold === 'kantong-plastik' || hold === 'payung' || hold === 'kardus')) hero.segs[hero.segs.length - 1].hold = hold;
    hero.segs.push({ t: tArrive + (walk ? .05 : 0), pose, expr, seat, lie, face: spot.face, hold });
    if (floorNow) { const sg = hero.segs[hero.segs.length - 1]; sg.seat = 1; sg.floor = true; sg.pose = packNow ? 'idle' : 'sit'; if (packNow) sg.fx = 'pack'; if (expr === 'neutral' && MOPE_RE.test(t)) sg.expr = 'think'; }
    // kegiatan sungguhan
    { let fx: CineFx | undefined = s.cine?.fx as CineFx | undefined; if (!fx) for (const [re, f] of FX_RULES) if (re.test(t)) { fx = f; break; } if (spot.id === 'ayunan') fx = 'swing'; if (spot.id === 'piano') fx = 'piano';
      if ((fx === 'ride' || fx === 'drive') && place !== W.out) fx = undefined; if (fx === 'push' && spot.id !== 'perahu') fx = undefined; if (fx === 'swing' && spot.id !== 'ayunan') fx = undefined; if (fx === 'piano' && spot.id !== 'piano') fx = undefined;
      if (fx === 'menu' && !(seat && /restoran|kafe|kedai|warung|ruang-makan|food|kantin/.test(place))) fx = undefined;
      const sg = hero.segs[hero.segs.length - 1]; const t1 = tArrive + (walk ? .3 : .2);
      if (fx === 'swim') { const pool = W.items.find(it => it.name === 'pool' && it.place === place); let A: THREE.Vector3 | null = null, B: THREE.Vector3 | null = null;
        if (pool) { const bb = new THREE.Box3().setFromObject(pool.o); const c = bb.getCenter(V(0, 0, 0)); const sx = bb.max.x - bb.min.x, sz = bb.max.z - bb.min.z; const ax = sx >= sz; const h = (ax ? sx : sz) / 2 - .5; A = c.clone().add(ax ? V(-h, 0, 0) : V(0, 0, -h)); B = c.clone().add(ax ? V(h, 0, 0) : V(0, 0, h)); if (A.distanceTo(curP) > B.distanceTo(curP)) [A, B] = [B, A]; A.y = B.y = .02; }
        else if (place === W.out && spec.street === 'pantai') { A = V(curP.x - 1.5, -.12, 12.2); B = V(curP.x + 3.5, -.12, 12.4); }
        if (A && B) { const t1 = Math.min(tArrive + .3, a + .5); while (hero.keys.length > 1 && hero.keys[hero.keys.length - 1].t > t1 - .02) hero.keys.pop(); while (hero.segs.length > 1 && hero.segs[hero.segs.length - 1].t > t1 - .02) hero.segs.pop(); hero.keys.push({ t: t1 - .01, p: hero.keys[hero.keys.length - 1].p.clone() }); hero.keys.push({ t: t1, p: A.clone(), face: Math.atan2(B.x - A.x, B.z - A.z), cut: true }); const sw = Math.max(1.2, b - t1 - .3); hero.keys.push({ t: t1 + sw, p: B.clone(), face: Math.atan2(B.x - A.x, B.z - A.z) }); hero.keys.push({ t: b - .02, p: B.clone() }); hero.keys.push({ t: b, p: curP.clone(), face: spot.face, cut: true });
          hero.segs.push({ ...sg, t: t1, fx, seat: 0, lie: false, pose: 'idle' }); hero.segs.push({ ...sg, t: b, fx: undefined }); walk = [t1, t1 + sw]; } }
      else if (fx === 'push') { const boat = W.scene.getObjectByName('boat-push'); if (boat) { const st = V(boat.position.x, 0, boat.position.z - 1.3); const en = st.clone().add(V(0, 0, 2.2)); hero.keys.push({ t: t1, p: st.clone(), face: 0 }); hero.keys.push({ t: t1 + .7, p: st.clone(), face: 0 }); hero.keys.push({ t: Math.max(t1 + 1.6, b - .4), p: en.clone(), face: 0 });
          hero.segs.push({ ...sg, t: t1, fx, pose: 'present', obj: 'boat-push', at: st.clone() }); curP = en.clone(); curFace = 0; walk = [t1 + .7, Math.max(t1 + 1.6, b - .4)]; } }
      else if (fx === 'ride' || fx === 'drive') { const z = RIDE_Z[spec.street] ?? 4; const dir = curP.x > 4 ? -1 : 1; const st = V(curP.x - dir * 2, fx === 'drive' ? 0 : 0, z); const L = Math.min(18, (b - a) * (fx === 'drive' ? 4.2 : 3.4)); const en = st.clone().add(V(dir * L, 0, 0)); const f = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          const tr = a + .02; for (let k = hero.keys.length - 1; k >= 0 && hero.keys[k].t > a; k--) hero.keys.pop(); for (let k = hero.segs.length - 1; k >= 0 && hero.segs[k].t >= a - .01; k--) hero.segs.pop();
          hero.keys.push({ t: a, p: hero.keys.length ? hero.keys[hero.keys.length - 1].p.clone() : st.clone() }); hero.keys.push({ t: tr, p: st.clone(), face: f, cut: true }); hero.keys.push({ t: b - .05, p: en.clone(), face: f }); hero.segs.push({ ...sg, t: tr, fx, pose: fx === 'drive' ? 'steer' as PoseName : 'ride' as PoseName, seat: 1, face: f }); curP = en.clone(); curFace = f; walk = [tr, b - .05]; }
      else if (fx) sg.fx = fx; }
    // ekspresi berubah di tengah kalimat bila panjang & ada kata perasaan di akhir
    curPlace = place; curP = lie ? V(spot.p.x, 0, spot.p.z + .55) : seat ? spot.p.clone() : goal.clone(); curFace = spot.face;
    // tokoh lain yang disebut (nama/peran) → muncul di dekat tokoh utama, saling berhadapan
    let subjOther = false; let other: Actor | undefined; const nm = namesIn(s.text).find(n => n !== heroName && RN.has(n)); const role = t.match(ROLE_RE)?.[1]?.replace(/nya$/, '');
    let key = s.cine?.with ?? nm ?? role ?? (/\b(mereka|keduanya|berdua|bersama)\b/.test(t) ? lastOther : undefined); if (key) { const kl = low(key); key = [...others.keys()].find(k => low(k) === kl) ?? key; } if (key) lastOther = key; if (key && !/\b(menelepon|telepon|ditelepon|mengirim pesan|chat|menunggu|mencari|merindukan|rindu|teringat|mengingat|memikirkan|kehilangan)\b/.test(t)) {
      other = others.get(key); if (!other) { other = { id: 'o' + others.size, name: key, look: lookFor(key, /bos|atasan/.test(key) ? 'bos' : /rekan|klien/.test(key) ? 'rekan' : '', hashStr(key) + 11), keys: [], segs: [], talk: [] }; others.set(key, other); actors.push(other); }
      const busy = npcRoleOf(t); const alt = Object.values(P.spots).filter(q => q.id !== spot!.id && SEATED_ACTS.has(q.act) === !!seat && q.p.distanceTo(spot!.p) < 2.2 && q.p.distanceTo(spot!.p) > .4 && !(q.npc && q.npc === busy)).sort((p, q) => (p.npc ? 1 : 0) - (q.npc ? 1 : 0))[0];
      let op: THREE.Vector3, of: number, oseat = 0; const nr2 = npcRoleOf(low(key)) ?? (ROLE_RE.test(low(key)) ? undefined : npcRoleOf(t)); const npcSp = place !== W.out && nr2 ? Object.values(P.spots).find(q => q.npc === nr2 && !heroTook.has(place + '#' + q.id)) : undefined;
      if (npcSp) { op = npcSp.p.clone(); of = npcSp.face; oseat = SEATED_ACTS.has(npcSp.act) && npcSp.seat ? 1 : 0; heroTook.add(place + '#' + npcSp.id); if (!other.keys.length) other.look = lookFor(key, nr2!, hashStr(key) + 11); }
      else if (alt && seat) { op = alt.p.clone(); of = alt.face; oseat = 1; if (alt.npc) heroTook.add(place + '#' + alt.id); } else { const side = V(Math.cos(spot.face), 0, -Math.sin(spot.face)); op = curP.clone().addScaledVector(fwd, .75).addScaledVector(side, .35); of = Math.atan2(curP.x - op.x, curP.z - op.z); }
      // tokoh kedua sakit/terbaring → berbaring di kasur ruangan ini (bila ada & tidak dipakai tokoh utama)
      const wasLie = !!other.segs[other.segs.length - 1]?.lie && other.keys.length > 0 && placeAt(W, other.keys[other.keys.length - 1].p) === place && !new RegExp('\\b' + low(key).replace(/[^a-z ]/g, '') + '(nya)? (sudah |mulai |akhirnya )?(bangun|terbangun|berdiri|bangkit|sembuh|duduk)').test(t);
      let olie = false; if (place !== W.out && !npcSp && (wasLie || /\b(terbaring|berbaring|terbaringnya|tergolek|sakit keras|dirawat|koma|tertidur|terlelap)\b/.test(t)) && !lie) { const bed = Object.values(P.spots).find(q => q.act === 'lie' && q !== spot); if (bed) { op = V(bed.p.x, 0, bed.p.z + .55); of = bed.face; olie = true;
          // tokoh utama tidak ikut duduk di kasur yang sama: berdiri di sisi kasur menghadap yang sakit
          if (spot.p.distanceTo(bed.p) < 1.3) { const sx = bed.p.x <= 0 ? 1 : -1; const hp = V(bed.p.x + sx * .78, 0, bed.p.z + .7); const hf = Math.atan2(op.x - hp.x, op.z - hp.z); const lk = hero.keys[hero.keys.length - 1]; if (lk.t >= a) { lk.p.copy(hp); lk.face = hf; } else hero.keys.push({ t: a + .4, p: hp.clone(), face: hf });
            const sg = hero.segs[hero.segs.length - 1]; sg.seat = 0; sg.face = hf; if (sg.pose === 'sit') sg.pose = 'idle'; curP.copy(hp); curFace = hf; } } }
      if (place !== W.out && !olie) { const pl = W.places[place]; op.x = Math.min(pl.max.x - .1, Math.max(pl.min.x + .1, op.x)); op.z = Math.min(pl.max.z - .1, Math.max(pl.min.z + .1, op.z)); }
      if (!oseat && !npcSp && !olie) of = Math.atan2(curP.x - op.x, curP.z - op.z);
      const enter = other.keys.length ? other.keys[other.keys.length - 1] : null;
      // berjalan bersama: tokoh kedua mengikuti jalur tokoh utama ±0,55 dtk di belakang (lewat pintu yang sama), lalu berhenti di sampingnya
      const hk = hero.keys.slice(Math.max(0, hk0 - 1)); const together = !npcSp && !olie && enter && /\b(bersama|berdua|mereka|keduanya|beriringan|bergandengan|menemani|mengajak|ditemani)\b/.test(t) && hk.length >= 2 && hk[0].p.distanceTo(hk[hk.length - 1].p) > 1.2 && enter.p.distanceTo(hk[0].p) < 3;
      if (together) { const lag = .55; const t0 = Math.max(enter.t + .01, hk[1].t - 1e-3); other.keys.push({ t: Math.max(enter.t + .01, hk[0].t + lag * .3), p: enter.p.clone(), face: enter.face });
        for (let k = 1; k < hk.length; k++) { const q = hk[k]; const last = other.keys[other.keys.length - 1]; const tt = Math.max(last.t + .02, q.t + lag, t0); let fp = q.p.clone(); if (k < hk.length - 1) { const nx = hk[k + 1].p, pv = hk[k - 1].p; const dx = nx.x - pv.x, dz = nx.z - pv.z, dl = Math.hypot(dx, dz) || 1; const sd = V(dz / dl, 0, -dx / dl).multiplyScalar(.45); const cand = q.p.clone().add(sd); if (!W.doors.some(d => Math.hypot(d.p.x - q.p.x, d.p.z - q.p.z) < 1.1) && !W.obst.some(o => o.containsPoint(V(cand.x, Math.min(o.max.y, .5), cand.z))) && placeAt(W, cand) === placeAt(W, q.p) && placeAt(W, q.p.clone().add(sd.clone().multiplyScalar(1.6))) === placeAt(W, q.p)) fp = cand; }
          other.keys.push({ t: tt, p: k === hk.length - 1 ? op.clone() : fp, face: q.face, cut: q.cut }); }
        const lt = other.keys[other.keys.length - 1].t; if (lt < b) other.keys.push({ t: b, p: op.clone(), face: of });
        other.segs.push({ t: a, pose: oseat ? 'sit' : 'idle', expr: 'neutral', seat: 0, face: of }); if (oseat) other.segs.push({ t: lt, pose: 'sit', expr: 'neutral', seat: oseat, face: of }); }
      else {
      other.keys.push({ t: a - .01, p: enter ? enter.p.clone() : op.clone(), face: of, cut: !!enter && enter.p.distanceTo(op) > 3 }); if (enter && enter.p.distanceTo(op) <= 3) other.keys.push({ t: a + .9, p: op.clone(), face: of }); else if (!enter && npcSp) other.keys[other.keys.length - 1].t = 0; else if (enter) other.keys.push({ t: a, p: op.clone(), face: of, cut: true });
      other.keys.push({ t: b, p: op.clone(), face: of }); other.segs.push({ t: npcSp && other.segs.length === 0 ? 0 : a, pose: olie ? 'sleep' : oseat ? 'sit' : 'idle', expr: olie ? 'sad' : 'neutral', seat: oseat, face: of, lie: olie || undefined }); }
      if (!seat && !lie && act !== 'type') { const hf = Math.atan2(op.x - curP.x, op.z - curP.z); hero.segs[hero.segs.length - 1].face = hf; const lk = hero.keys[hero.keys.length - 1]; lk.face = hf; curFace = hf; if (pose === 'lookfar' || pose === 'idle') hero.segs[hero.segs.length - 1].pose = 'present'; }
      const mid = a + (b - a) * .55; if (/\b(berkata|bertanya|menjawab|berbicara|mengobrol|menjelaskan|bilang)\b/.test(t)) { hero.talk.push([a + .2, mid]); other.talk.push([mid, b - .1]); }
      // subjek kalimat = tokoh lain (tanpa menyebut tokoh utama): ekspresi pindah ke dia, kamera membingkai dia
      const kw = low(key).trim().split(' ').pop()!; if (!t.includes(low(heroName)) && t.trim().split(' ').slice(0, 3).some(w => w === kw || w === kw + 'nya')) {
        subjOther = true; const os = other.segs[other.segs.length - 1]; os.expr = expr; if (/\b(berkata|bertanya|menjawab|bilang|bercerita|menjelaskan)\b/.test(t)) other.talk.push([a + .3, b - .2]); hero.segs[hero.segs.length - 1].expr = 'neutral'; }
    }
    // tokoh lain yang tidak disebut lagi: keluar (hilang) di awal kalimat berikutnya
    for (const o of others.values()) if (o !== other && o.keys.length && o.keys[o.keys.length - 1].t >= a - .02 && o.keys[o.keys.length - 1].t < b) { /* tetap */ } else if (o !== other && o.keys.length) { const lk = o.keys[o.keys.length - 1]; if (lk.t < a && !(lk.p.y < -50)) o.keys.push({ t: a, p: V(lk.p.x, -100, lk.p.z), cut: true }); }
    if (/\b(berkata|bertanya|bicara|berbicara|menjelaskan|menelepon|telepon)\b/.test(t) && !other) hero.talk.push([a + .2, b - .2]);
    beats.push({ a, b, text: s.text, place, spot, act, pose, expr, cam: s.cine?.cam ?? 'push', walk, other, tod, rain, cutaway, subjOther, comes: comesRole, fx: hero.segs.slice().reverse().find(q => q.t >= a - .05 && q.fx)?.fx });
  });
  if (!hero.keys.length) hero.keys.push({ t: 0, p: V(0, 0, 1), face: 0 });
  // lompatan mustahil (lebih cepat dari kendaraan) → potongan
  for (let k = 1; k < hero.keys.length; k++) { const q0 = hero.keys[k - 1], q1 = hero.keys[k]; const d = q0.p.distanceTo(q1.p); if (!q1.cut && d > .5 && d / Math.max(1e-3, q1.t - q0.t) > 6.5) q1.cut = true; }
  hero.keys.push({ t: dur + 1, p: hero.keys[hero.keys.length - 1].p.clone(), face: hero.keys[hero.keys.length - 1].face });
  hero.keys.sort((p, q) => p.t - q.t); hero.segs.sort((p, q) => p.t - q.t); if (!hero.segs.length || hero.segs[0].t > 0) hero.segs.unshift({ t: 0, pose: 'idle', expr: 'neutral', seat: 0 });
  // NPC di tempat yang dikunjungi
  const visited = new Set(beats.flatMap(bt => bt.cutaway ? [bt.place, bt.cutaway.spot.place] : [bt.place]));
  for (const pid of visited) for (const sp of Object.values(W.places[pid].spots)) if (sp.npc && !heroTook.has(pid + '#' + sp.id)) { const seat = SEATED_ACTS.has(sp.act) && sp.seat ? 1 : 0; const nl = sp.act === 'lie'; const a2: Actor = { id: 'npc-' + pid + sp.id, name: sp.npc, look: lookFor(sp.npc, sp.npc, hashStr(pid + sp.id)), keys: [{ t: 0, p: nl ? V(sp.p.x, 0, sp.p.z + .55) : sp.p.clone(), face: sp.face }], segs: [{ t: nl ? -2 : 0, lie: nl, pose: nl ? 'sleep' : seat ? (sp.act === 'type' ? 'type' : sp.act === 'eat' ? 'eat' : 'sit') : sp.act === 'serve' ? 'idle' : sp.act === 'fix' ? 'scrub' : 'idle', expr: 'neutral', seat, face: sp.face }], talk: [], npc: true };
    // NPC melayani: menghadap & bicara saat tokoh utama berinteraksi di tempat itu
    for (const bt of beats) if (bt.place === pid && (bt.act === 'talk' || bt.act === 'shop' || bt.act === 'serve') && bt.spot.p.distanceTo(sp.p) < 2.4 && !seat) { a2.segs.push({ t: bt.a + .3, pose: 'present', expr: 'happy', seat: 0, face: Math.atan2(bt.spot.p.x - sp.p.x, bt.spot.p.z - sp.p.z) }); a2.talk.push([bt.a + (bt.b - bt.a) * .5, bt.b - .2]); a2.segs.push({ t: bt.b, pose: 'idle', expr: 'neutral', seat: 0, face: sp.face }); }
    // NPC menghampiri tokoh utama (pelayan mengantar/menyajikan, satpam menghampiri…), lalu kembali
    if (!seat && !nl) for (const bt of beats) if (bt.place === pid && new RegExp('\\b' + sp.npc + '(nya)?\\s+(lalu\\s+|pun\\s+)?(mengantar|mengantarkan|membawa|membawakan|menyajikan|menghidangkan|menghampiri|mendatangi|memberikan|menyerahkan)\\b').test(low(bt.text))) {
      const hp = bt.spot.p; const dir = sp.p.clone().sub(hp).setY(0); if (dir.lengthSq() < .01) continue; dir.normalize(); const tg = hp.clone().addScaledVector(dir, .78); const pl = W.places[pid]; tg.x = Math.min(pl.max.x - .2, Math.max(pl.min.x + .2, tg.x)); tg.z = Math.min(pl.max.z - .2, Math.max(pl.min.z + .2, tg.z));
      let from = sp.p.clone(); if (from.distanceTo(tg) < 1.6) { const far = tg.clone().addScaledVector(dir, 2.2); far.x = Math.min(pl.max.x - .3, Math.max(pl.min.x + .3, far.x)); far.z = Math.min(pl.max.z - .3, Math.max(pl.min.z + .3, far.z)); from = far; }
      const d = from.distanceTo(tg); if (d < .5 || d > 9) continue; const tw = Math.min(bt.b - bt.a - .8, d / 1.35, 2.2); const fh = Math.atan2(hp.x - tg.x, hp.z - tg.z), fb = Math.atan2(sp.p.x - tg.x, sp.p.z - tg.z);
      const back = bt.b + 1.2 + d / 1.1;
      const go = (from: THREE.Vector3, to: THREE.Vector3, t1: number, t2: number, f2: number) => { let pts = [from, ...navPath(W, pid, from, to).slice(1, -1), to]; if (pts.length < 2) pts = [from, to]; let L = 0; const ls = [0]; for (let k = 1; k < pts.length; k++) { L += pts[k].distanceTo(pts[k - 1]); ls.push(L); } pts.forEach((q, k) => a2.keys.push({ t: t1 + (t2 - t1) * (L ? ls[k] / L : k / (pts.length - 1)), p: q.clone(), face: k === pts.length - 1 ? f2 : undefined })); };
      a2.keys.push({ t: bt.a + .19, p: from.clone(), face: sp.face, cut: !from.equals(sp.p) }); go(from, tg, bt.a + .2, bt.a + .2 + tw, fh); a2.keys.push({ t: bt.b + 1.19, p: tg.clone(), face: fh }); go(tg, from, bt.b + 1.2, back, sp.face); if (!from.equals(sp.p)) a2.keys.push({ t: back + .01, p: sp.p.clone(), face: sp.face, cut: true });
      a2.segs.push({ t: bt.a + .2 + tw, pose: 'present', expr: 'happy', seat: 0, face: fh }); a2.segs.push({ t: bt.b + 1.2, pose: 'idle', expr: 'neutral', seat: 0, face: fb });
      if (/\b(menyapa|berkata|mempersilakan)\b/.test(low(bt.text))) a2.talk.push([bt.a + .3 + tw, bt.b - .2]); }
    for (const bt of beats) if (bt.cutaway && bt.cutaway.spot === sp) { const d0 = a2.segs[0]; const ps = bt.cutaway.pose && !(seat && /walk|run/.test(bt.cutaway.pose)) ? bt.cutaway.pose : d0.pose;
      a2.segs.push({ ...d0, t: bt.a - .05, pose: ps, expr: bt.expr === 'neutral' ? 'happy' : bt.expr }); if (/\b(berkata|bertanya|berbicara|menjelaskan|memanggil|menyapa|bilang|menjawab)\b/.test(low(bt.text))) a2.talk.push([bt.a + .3, bt.b - .3]); a2.segs.push({ ...d0, t: bt.b }); }
    actors.push(a2); }
  dressFromText(plan, [hero, ...others.values()]);
  for (const o of actors) { if (!o.keys.length) o.keys.push({ t: 0, p: V(0, -100, 0) }); o.keys.sort((p, q) => p.t - q.t); o.segs.sort((p, q) => p.t - q.t); if (o.keys[0].t > 0) o.keys.unshift({ t: 0, p: V(o.keys[0].p.x, -100, o.keys[0].p.z), face: o.keys[0].face }); if (!o.segs.length || o.segs[0].t > 0) o.segs.unshift({ t: 0, pose: 'idle', expr: 'neutral', seat: 0 }); }
  // ---------------------------------------------------------------- kamera
  const heroAt = (t: number) => { const w = walkAt(hero.keys, t); const sg = segAt(hero.segs, t).cur; const sit = sg.seat && !w.walking; const lie = sg.lie && !w.walking;
    const head = w.p.clone().add(V(0, lie ? .45 : sit && sg.floor ? .5 : sit ? .78 : .92, 0)); if (lie) head.z -= .45; const face = w.walking ? w.face : (sg.face ?? w.face); return { ...w, face, head, place: placeAt(W, w.p) }; };
  const cam: CamKey[] = []; const cuts: number[] = [];
  const K = (t: number, pos: THREE.Vector3, at: THREE.Vector3, fov: number, cut = false) => { const h = heroAt(t); const ap = placeAt(W, at); let p = fixPos(W, pos, ap !== h.place && W.places[ap] && W.places[ap].kind === "out" ? ap : h.place);
    if (blocked(W, p, at)) { const L = V(at.z - p.z, 0, p.x - at.x).normalize(); for (const [dy, lat] of [[.3, 0], [.6, 0], [.25, .6], [.25, -.6], [.55, 1], [.55, -1], [.9, 0]]) { const q = fixPos(W, p.clone().add(V(0, dy, 0)).addScaledVector(L, lat), h.place); if (!blocked(W, q, at)) { p = q; break; } } }
    cam.push({ t, pos: p, at: at.clone(), fov, cut }); };
  const dirOf = (f: number) => V(Math.sin(f), 0, Math.cos(f)); const rightOf = (f: number) => V(Math.cos(f), 0, -Math.sin(f));
  let side = 1; const N = beats.length;
  const hy0 = (t: number) => segAt(hero.segs, t).cur.seat && !walkAt(hero.keys, t).walking ? .92 : 1.08;
  /** over-the-shoulder: kamera di belakang bahu A memandang B; bila punggung A mepet dinding → dibalik (belakang B memandang A) */
  // wajah tertutup tiang/tirai: dua sinar dari pipi kiri & kanan keduanya terhalang
  const faceRays = (hd: THREE.Vector3, cp: THREE.Vector3) => { const sd = cp.clone().sub(hd).setY(0); if (sd.lengthSq() < 1e-4) return 0; sd.normalize(); let n = 0; for (const o of [-.16, -.08, 0, .08, .16]) if (meshBlocked(W, hd.clone().add(V(sd.z * o, 0, -sd.x * o)), cp, .01)) n++; return n; };
  const cheekCost = (hd: THREE.Vector3, cp: THREE.Vector3) => faceRays(hd, cp) * 1.8;
  const faceHidden = (hd: THREE.Vector3, cp: THREE.Vector3) => faceRays(hd, cp) >= 2;
  const ots = (A: THREE.Vector3, B: THREE.Vector3, ay: number, place: string, by: number) => { const try1 = (P: THREE.Vector3, Q: THREE.Vector3, py: number, qy: number, sg = 1) => { const d = Q.clone().sub(P).setY(0); if (d.lengthSq() < 1e-4) d.set(0, 0, 1); d.normalize(); const Rr = V(d.z, 0, -d.x);
      const raw = P.clone().addScaledVector(d, -.95).addScaledVector(Rr, .45 * side * sg).add(V(0, py, 0)); const q = fixPos(W, raw, place); const qh = Q.clone().add(V(0, qy - .05, 0)); const ok = q.clone().setY(0).distanceTo(P.clone().setY(0)) > .6 && !blocked(W, q, Q.clone().add(V(0, qy - .12, 0))) && !meshBlocked(W, qh, q, .01) && !faceHidden(qh, q);
      return { pos: q, at: Q.clone().add(V(0, qy - .12, 0)), ok }; };
    const a = try1(A, B, ay, by); if (a.ok) return a; for (const [P, Q, py, qy, sg] of [[A, B, ay, by, -1], [B, A, by, ay, 1], [B, A, by, ay, -1]] as const) { const r = try1(P, Q, py, qy, sg); if (r.ok) return r; } return a; };
  /** posisi kamera terbaik di sekitar titik: jauh ≥1,2, tidak terhalang, condong ke arah pref (dan arah wajah) */
  const bestView = (p: THREE.Vector3, place: string, pref: THREE.Vector3, faceDir: THREE.Vector3, avoid: THREE.Vector3[] = [], at?: number) => { const head = p.clone().add(V(0, .85, 0)); let best: THREE.Vector3 | null = null, bs = -1e9;
    if (at != null) for (const a of actors) if (a !== hero && a.keys.length) { const q = walkAt(a.keys, at).p; if (q.y > -50 && placeAt(W, q.clone().setY(.5)) === place) avoid = [...avoid, q.clone().setY(0)]; }
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const d = V(Math.sin(a), 0, Math.cos(a)); for (const r of [1.9, 1.5]) { const q = fixPos(W, p.clone().addScaledVector(d, r).add(V(0, 1.1, 0)), place); const dist = q.clone().setY(0).distanceTo(p.clone().setY(0));
      if (placeAt(W, q) !== place && W.places[place].kind === 'in') continue; const sc = Math.min(dist, 1.8) * 2 + d.dot(pref) * 1.2 + d.dot(faceDir) * 1.0 - (blocked(W, q, head) || meshBlocked(W, q, head) ? 6 : 0) - cheekCost(head, q) - (dist < 1.1 ? 5 : 0) - (avoid.some(a => a.distanceTo(q.clone().setY(0)) < .8) ? 9 : 0) - (avoid.some(a => segDist(a.clone().setY(.9), q, head) < .3) ? 7 : 0); if (sc > bs) { bs = sc; best = q; } } }
    return best ?? p.clone().addScaledVector(pref, 1.5).add(V(0, 1.1, 0)); };
  /** arah pandang kamera: bila depan tokoh sempit (menghadap dinding/meja), ambil dari belakang-samping */
  const vface = (p: THREE.Vector3, head: THREE.Vector3, face: number, place: string) => { const pl = W.places[place]; if (!pl || pl.kind !== 'in') return face; const pad = .25;
    for (const da of [0, .6 * side, -.6 * side, 1.1 * side, -1.1 * side, 1.5 * side, -1.5 * side]) { const f = face + da; const q = p.clone().addScaledVector(dirOf(f), 1.5).add(V(0, 1.2, 0));
      const out = q.x < pl.min.x + pad || q.x > pl.max.x - pad || q.z < pl.min.z + pad || q.z > pl.max.z - pad; if (!out && !blocked(W, q, head)) return f; }
    return face + Math.PI - .75 * side; };
  const itemFor = (bt: Beat, hp: THREE.Vector3): THREE.Vector3 | null => { const t = low(bt.text); for (const [re, names] of ITEM_WORDS) { if (!re.test(t)) continue;
      let best: THREE.Vector3 | null = null, bd = 7; for (const it of W.items) { if (!names.includes(it.name) || it.place !== bt.place) continue; const bx = new THREE.Box3().setFromObject(it.o); const c = bx.getCenter(V(0, 0, 0)); c.y = Math.min(1.5, Math.max(.55, c.y)); const d = c.clone().setY(0).distanceTo(hp.clone().setY(0)); if (d < bd && d > .5) { bd = d; best = c; } } if (best) return best; } return null; };
  /** kamera yang melihat kepala tokoh dan benda sekaligus */
  const twoShot = (hd: THREE.Vector3, ob: THREE.Vector3, place: string, F: THREE.Vector3) => { const mid = hd.clone().lerp(ob, .42); const sep = hd.clone().setY(0).distanceTo(ob.clone().setY(0)); let best: THREE.Vector3 | null = null, bs = -1e9;
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; const d = V(Math.sin(a), 0, Math.cos(a)); for (const r of [sep * .9 + 1.3, sep * .7 + 1.0]) { const q = fixPos(W, mid.clone().addScaledVector(d, r).setY(1.25), place); if (W.places[place].kind === 'in' && placeAt(W, q) !== place) continue;
      const u = hd.clone().sub(q).normalize(), v = ob.clone().sub(q).normalize(); const ang = Math.acos(Math.max(-1, Math.min(1, u.dot(v)))); if (ang > .62) continue; if (blocked(W, q, hd) || blocked(W, q, ob)) continue; const dq = q.clone().setY(0).distanceTo(mid.clone().setY(0)); if (dq < .9) continue;
      const sc = d.dot(F) * 1.2 + ang * 2 - Math.abs(dq - (sep * .8 + 1.2)) * .8 - cheekCost(hd, q) - cheekCost(ob, q) * .6; if (sc > bs) { bs = sc; best = q; } } } return best; };
  /** gerak kamera saat tokoh diam (dari waktu t0 sampai t1) */
  const still = (mv: CamMove, t0: number, t1: number, bt: Beat, isOut: boolean, last: boolean) => {
    const h = heroAt(Math.min(t1 - .05, t0 + 1)); if (bt.spot && bt.spot.face != null) h.face = bt.spot.face;
    h.face = vface(h.p, h.head, h.face, bt.place);
    const F = dirOf(h.face), Rt = rightOf(h.face); const sit = !!segAt(hero.segs, t0 + .3).cur.seat; const hy = segAt(hero.segs, t0 + .3).cur.floor ? .92 : sit ? .66 : .78; // duduk di lantai: kamera agak tinggi, melewati kardus di depan
    if (bt.comes && t1 - t0 > 1) { const sp = Object.values(W.places[bt.place].spots).find(q => q.npc === bt.comes); if (sp) { const dir = sp.p.clone().sub(h.p).setY(0); if (dir.lengthSq() > .01) { dir.normalize(); const tg = h.p.clone().addScaledVector(dir, .78); const mid = h.p.clone().lerp(tg, .5).setY(.85); const pr = V(dir.z, 0, -dir.x); const pl = W.places[bt.place];
      let best: THREE.Vector3 | null = null; let bs = -1e9; for (const sg of [1, -1]) for (const r of [2.4, 1.9, 1.5]) for (const sk of [0, .5, -.5]) { const c = mid.clone().addScaledVector(pr, sg * r).addScaledVector(dir, sk).setY(1.45); if (pl.kind === 'in' && (c.x < pl.min.x + .15 || c.x > pl.max.x - .15 || c.z < pl.min.z + .15 || c.z > pl.max.z - .15)) continue; let sc = r - Math.abs(sk) - (meshBlocked(W, c, h.head) ? 5 : 0) - (meshBlocked(W, c, tg.clone().setY(1.1)) ? 5 : 0) + c.clone().sub(h.p).setY(0).normalize().dot(F); if (sc > bs) { bs = sc; best = c; } }
      if (best) { K(t0, best, mid, 54); K(t1, best.clone().lerp(mid, .1), mid, 50); return; } } } }
    // tokoh kedua berbaring (sakit): bidikan tinggi 3/4 dari arah kaki kasur, membingkai yang berbaring & tokoh utama
    if (bt.other && segAt(bt.other.segs, t0 + .5).cur.lie && bt.place !== W.out) { const o = walkAt(bt.other.keys, t0 + .5).p; const tg = V(o.x, .55, o.z - .25).lerp(h.head, .4); const sd = Math.sign(h.p.x - o.x) || 1; const pl = W.places[bt.place];
      const pos = V(Math.min(pl.max.x - .25, Math.max(pl.min.x + .25, tg.x + sd * .75)), 1.75, Math.min(pl.max.z - .2, tg.z + 2.1)); K(t0, pos, tg, 50); K(t1, pos.clone().lerp(tg, .12), tg, 46); return; }
    if (bt.subjOther && bt.other && mv !== 'establish') { const o = walkAt(bt.other.keys, t0 + .5); const oy = segAt(bt.other.segs, t0 + .5).cur.seat ? .92 : 1.08; const sh = ots(h.p, o.p, hy + .3, bt.place, oy); K(t0, sh.pos, sh.at, 44); K(t1, sh.pos.clone().lerp(sh.at, .1), sh.at, 40); return; }
    // dinding berfoto / bekas paku: sisipan menyusuri dinding, lalu potong ke tokoh
    if (!bt.other && t1 - t0 > 2.2) { const wp = W.items.find(it => it.name === 'wall-photos' && it.place === bt.place); if (wp && /\b(dinding|tembok|foto|bingkai|paku|potret)\b/.test(low(bt.text))) {
      const c = new THREE.Box3().setFromObject(wp.o).getCenter(V(0, 0, 0)); const n = V(0, 0, 1).applyQuaternion(wp.o.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize(); const along = V(n.z, 0, -n.x);
      const mid = t0 + (t1 - t0) * .56; const p0 = c.clone().addScaledVector(n, 1.75).addScaledVector(along, -.45).setY(1.02), p1 = c.clone().addScaledVector(n, 1.4).addScaledVector(along, .4).setY(1.08);
      K(t0, p0, c.clone().addScaledVector(along, -.15), 44); K(mid, p1, c.clone().addScaledVector(along, .15), 42); const hp = bestView(h.p, bt.place, F, F, [], mid + .3); K(mid + .02, hp, h.head, 46, true); cuts.push(mid + .02); cutSpans.push([t0, mid + .02]); K(t1, hp.clone().lerp(h.head, .12), h.head, 42); return; } }
    // benda yang disebut di kalimat ikut dibingkai bersama tokoh
    if (!bt.other && mv !== 'establish' && t1 - t0 > 1) { const it = itemFor(bt, h.p); if (it) { const q = twoShot(h.head, it, bt.place, F); if (q) { const mid = h.head.clone().lerp(it, .42); K(t0, q, mid, 52); K(t1, q.clone().lerp(mid, .12), mid, 48); return; } } }
    // berbincang dengan NPC di dekatnya (penjual, teller, dokter…): dua tembakan dari balik bahu
    if (!bt.other && (bt.act === 'talk' || bt.act === 'shop' || (sit && bt.act !== 'type' && bt.act !== 'eat')) && mv !== 'establish' && t1 - t0 > 1.2 && bt.place !== W.out) { const ns = Object.values(W.places[bt.place].spots).filter(q => q.npc && !heroTook.has(bt.place + '#' + q.id) && q.act !== 'lie' && q.p.distanceTo(h.p) < 2.4 && dirOf(bt.spot?.face ?? h.face).dot(q.p.clone().sub(h.p).setY(0).normalize()) > .2).sort((p, q) => p.p.distanceTo(h.p) - q.p.distanceTo(h.p))[0];
      if (ns) { const ny = SEATED_ACTS.has(ns.act) && ns.seat ? .92 : 1.08; const s1 = ots(ns.p, h.p, ny, bt.place, sit ? .92 : 1.08), s2 = ots(h.p, ns.p, sit ? .92 : 1.08, bt.place, ny);
        if (s1.ok && s2.ok && s1.pos.distanceTo(s2.pos) > .5) { const mid = t0 + (t1 - t0) * .5; K(t0, s1.pos, s1.at, 44); K(mid, s1.pos.clone().lerp(s1.at, .07), s1.at, 42); K(mid + .02, s2.pos, s2.at, 44, true); K(t1, s2.pos.clone().lerp(s2.at, .07), s2.at, 42); cuts.push(mid + .02); return; }
        const sh = s1.ok ? s1 : s2; if (sh.ok) { K(t0, sh.pos, sh.at, 46); K(t1, sh.pos.clone().lerp(sh.at, .1), sh.at, 42); return; } } }
    if (mv === 'orbit') { const n = Math.max(2, Math.round((t1 - t0) / 1.1)); const r = isOut ? 2.3 : 1.65; const a0 = h.face - side * .95, a1 = h.face + side * .55;
      for (let k = 0; k <= n; k++) { const u = k / n; const ang = a0 + (a1 - a0) * u; const t = t0 + (t1 - t0) * u; const hh = heroAt(t); K(t, hh.p.clone().add(V(Math.sin(ang) * r, hy - .2 + u * .2, Math.cos(ang) * r)), hh.head.clone().add(V(0, -.1, 0)), 50); } }
    else if (mv === 'crane') { const top = isOut ? 3.3 : Math.min(W.places[bt.place].max.y, 1.75); K(t0, h.p.clone().addScaledVector(F, 1.8).addScaledVector(Rt, .5 * side).add(V(0, hy - .1, 0)), h.head, 50); K(t1, h.p.clone().addScaledVector(F, isOut ? 4.4 : 2.3).addScaledVector(Rt, 1.1 * side).add(V(0, top, 0)), h.p.clone().add(V(0, isOut ? .3 : .5, 0)), isOut ? 58 : 54); }
    else if (mv === 'low') { K(t0, h.p.clone().addScaledVector(F, 1.7).addScaledVector(Rt, .9 * side).add(V(0, .24, 0)), h.head.clone().add(V(0, .05, 0)), 56); K(t1, h.p.clone().addScaledVector(F, 1.35).addScaledVector(Rt, .4 * side).add(V(0, .3, 0)), h.head, 50); }
    else if (mv === 'slide') { K(t0, h.p.clone().addScaledVector(F, 1.75).addScaledVector(Rt, -1.0 * side).add(V(0, hy, 0)), h.head, 50); K(t1, h.p.clone().addScaledVector(F, 1.75).addScaledVector(Rt, 1.0 * side).add(V(0, hy, 0)), h.head, 50); }
    else if (mv === 'detail') { const hand = h.p.clone().addScaledVector(F, .22).add(V(0, sit ? .5 : .6, 0)); K(t0, h.p.clone().addScaledVector(F, 1.15).addScaledVector(Rt, .55 * side).add(V(0, hy + .12, 0)), hand, 44); K(t1, h.p.clone().addScaledVector(F, 1.5).addScaledVector(Rt, .35 * side).add(V(0, hy + .08, 0)), h.head, 46); }
    else if (mv === 'over' && bt.other) { const o = walkAt(bt.other.keys, t0 + .5); const to = h.p.clone().sub(o.p).setY(0); if (to.lengthSq() < 1e-4) to.set(0, 0, 1); to.normalize(); const Ro = V(to.z, 0, -to.x); const oy = segAt(bt.other.segs, t0 + .5).cur.seat ? .92 : 1.08;
      const mid = t0 + (t1 - t0) * .52; const inside = W.places[bt.place].kind === 'in'; const back = o.p.clone().add(V(0, oy - .14, 0));
      const A1 = inside ? bestView(h.p, bt.place, to.clone().negate(), to.clone().negate(), [], t0 + .5) : o.p.clone().addScaledVector(to, -.95).addScaledVector(Ro, .5 * side).add(V(0, oy, 0));
      const B1 = inside ? bestView(o.p, bt.place, to, to, [h.p.clone().setY(0)], t0 + .5) : h.p.clone().addScaledVector(to, .95).addScaledVector(Ro, -.5 * side).add(V(0, hy + .3, 0));
      K(t0, A1, h.head, 42); K(mid, A1.clone().lerp(h.head, .08), h.head, 40);
      K(mid + .02, B1, back, 42, true); K(t1, B1.clone().lerp(back, .08), back, 40); cuts.push(mid + .02); }
    else if (mv === 'reveal') { K(t0, h.p.clone().addScaledVector(F, 1.8).add(V(0, 1.4, 0)), h.p.clone().addScaledVector(F, -1).add(V(0, 1.6, 0)), 54); K(t1, h.p.clone().addScaledVector(F, 1.6).add(V(0, hy, 0)), h.head, 50); }
    else if (mv === 'establish') { const big = isOut ? 1 : .55; K(t0, h.p.clone().addScaledVector(F, 3.4 * big + .8).addScaledVector(Rt, 1.4 * side * big).add(V(0, isOut ? 2.6 : 1.45, 0)), h.head.clone().add(V(0, -.25, 0)), 58);
      K(t0 + Math.min((t1 - t0) * .7, 3.2), h.p.clone().addScaledVector(F, 1.9).addScaledVector(Rt, .7 * side).add(V(0, hy, 0)), h.head, 50); K(t1, h.p.clone().addScaledVector(F, 1.6).addScaledVector(Rt, .55 * side).add(V(0, hy - .04, 0)), h.head, 48); }
    else { const pull = mv === 'pull' || last; const ang = .6 * side; const D = V(Math.sin(h.face + ang), 0, Math.cos(h.face + ang));
      K(t0, h.p.clone().addScaledVector(D, pull ? 1.4 : 2.3).add(V(0, pull ? hy - .04 : hy + .06, 0)), h.head, pull ? 46 : 50); K(t1, h.p.clone().addScaledVector(D, pull ? 2.6 : 1.45).add(V(0, pull ? hy + .3 : hy - .04, 0)), h.head, pull ? 52 : 46); }
  };
  const cutSpans: [number, number][] = []; let afterCut = false;
  beats.forEach((bt, i) => {
    const a = bt.a, b = bt.b; const isOut = bt.place === W.out; side = -side; const c0 = cam.length; const last = i === N - 1;
    if (bt.cutaway) { const sp = bt.cutaway.spot; const ns = SEATED_ACTS.has(sp.act) && sp.seat; const hd = sp.p.clone().add(V(0, ns ? .78 : .92, 0)); const fd = dirOf(sp.face);
      const q = bestView(sp.p, sp.place, fd, fd, [], a + .5); const q2 = bestView(sp.p, sp.place, fd.clone().add(rightOf(sp.face).multiplyScalar(.8 * side)).normalize(), fd, [], a + .5);
      for (let k = cam.length - 1; k >= 0; k--) if (cam[k].t >= a - .01) cam.splice(k, 1);
      K(a, q, hd, 46, true); cuts.push(a); const mid = a + (b - a) * .55; if (b - a > 3 && q2.distanceTo(q) > .8) { K(mid, q.clone().lerp(hd, .1), hd, 44); K(mid + .02, q2, hd.clone().add(V(0, -.15, 0)), 44, true); cuts.push(mid + .02); K(b, q2.clone().lerp(hd, .08), hd, 42); } else K(b, q.clone().lerp(hd, .14), hd, 42);
      cutSpans.push([a, b]); afterCut = true; bt.cam = 'detail'; return; }
    const wasCut = afterCut; afterCut = false;
    if ((bt.fx === 'ride' || bt.fx === 'drive' || bt.fx === 'swim' || bt.fx === 'push') && bt.walk) { const [w0, w1] = bt.walk; const h0 = walkAt(hero.keys, w0 + .1); const sd = rightOf(h0.face).z >= 0 ? 1 : -1; let first = true;
      for (let tt = a; tt <= b + .001; tt += .5) { const tq = Math.min(Math.max(tt, w0 + .05), w1); const h = walkAt(hero.keys, tq); const F = dirOf(h.face), Rt = rightOf(h.face); const k = (tt - a) / Math.max(.1, b - a);
        const far = bt.fx === 'swim' ? 2.6 : bt.fx === 'push' ? 3.0 : bt.fx === 'drive' ? 4.7 : 3.6; const pos = h.p.clone().addScaledVector(Rt, far * sd).addScaledVector(F, lerpN(1.4, -1.2, k)).add(V(0, bt.fx === 'swim' ? 1.1 : bt.fx === 'drive' ? 2.1 : 1.35, 0)); const at = h.p.clone().addScaledVector(F, .4).add(V(0, bt.fx === 'swim' ? .1 : .75, 0)); K(tt, pos, at, 46, first); first = false; }
      cutSpans.push([a, b]); return; } if ((bt.subjOther && bt.other) || bt.comes) cutSpans.push([a + .9, b]);
    const cutHere = hero.keys.some(k => k.cut && k.t >= a - .01 && k.t <= b && k.p.y > -50); if (cutHere && i > 0) cuts.push(a);
    const fixed = sc[i].cine?.cam;
    let stillMv: CamMove = fixed && !['follow', 'lead', 'side'].includes(fixed) ? fixed : i === 0 ? 'establish' : bt.other ? 'over' : last ? (isOut ? 'crane' : 'pull') : isOut ? pick(R, ['orbit', 'orbit', 'low', 'crane', 'slide'] as CamMove[]) : pick(R, ['push', 'slide', 'push', 'detail', 'orbit'] as CamMove[]);
    let t0 = a;
    if (bt.walk && bt.walk[1] - bt.walk[0] > .8) {
      const w0 = bt.walk[0], w1 = bt.walk[1]; const doorWalk = placeAt(W, walkAt(hero.keys, w0 + .05).p) !== placeAt(W, walkAt(hero.keys, w1 - .05).p);
      const p0 = placeAt(W, walkAt(hero.keys, w0 + .05).p), p1 = placeAt(W, walkAt(hero.keys, w1 - .05).p); const inIn = doorWalk && W.places[p1].kind === 'in';
      const wm: CamMove = fixed && ['follow', 'lead', 'side'].includes(fixed) ? fixed : inIn ? 'reveal' : doorWalk ? 'follow' : isOut ? pick(R, ['side', 'lead', 'follow'] as CamMove[]) : 'push';
      const ck = hero.keys.find(k => k.cut && k.t >= w0 - .05 && k.t <= w1 && k.p.y > -50); const sCut = ck ? walkAt(hero.keys, ck.t + .002).s : -9;
      let tDoor = w0; if (inIn) { while (tDoor < w1 && placeAt(W, walkAt(hero.keys, tDoor).p) !== p1) tDoor += .05; }
      const sf = vface(bt.spot.p, bt.spot.p.clone().add(V(0, .85, 0)), bt.spot.face, bt.place); const ent = walkAt(hero.keys, Math.min(w1, tDoor + .1)).p; const away = bt.spot.p.clone().sub(ent).setY(0); if (away.lengthSq() < .01) away.copy(dirOf(sf)); away.normalize(); const path: THREE.Vector3[] = []; for (let u = tDoor; u <= w1; u += .1) path.push(walkAt(hero.keys, u).p.setY(0)); const arr = bestView(bt.spot.p, bt.place, away, dirOf(sf), path, b - .1);
      const te0 = (ck && ck.t <= w0 + .03 ? ck.t + .003 : w0) + .02; const e0 = walkAt(hero.keys, te0); const mv0 = walkAt(hero.keys, Math.min(tDoor, te0 + .4)); const md = mv0.p.clone().sub(e0.p).setY(0); if (md.lengthSq() < 1e-4) md.set(0, 0, -1); md.normalize();
      const pre0 = inIn && tDoor > w0 + .3 ? bestView(e0.p.clone().addScaledVector(md, .8), p0, md, md, []) : null; let arrCut = false; void p0;
      // buang kunci beat sebelumnya yang bertabrakan dengan awal jalan
      for (let k = cam.length - 1; k >= 0; k--) if (cam[k].t > w0 - .15 && k < c0) cam.splice(k, 1);
      const prevK = cam[cam.length - 1]; const hold = prevK && placeAt(W, prevK.pos) === placeAt(W, walkAt(hero.keys, w0 + .05).p) ? prevK.pos.clone() : null;
      let early: THREE.Vector3 | null = null;
      const step = .5; for (let t = ck && ck.t <= w0 + .03 ? ck.t + .003 : w0; t <= w1 + .01; t += step) { const h = heroAt(t); const ws = walkAt(hero.keys, t);
        if (wm === 'reveal') { if (t < tDoor - .05 && (hold || pre0)) { K(t, hold ?? pre0!, h.head, hold ? prevK!.fov : 52); continue; } K(t, arr, h.head.clone().add(V(0, -.1, 0)), 52, !arrCut); if (!arrCut) cuts.push(t); arrCut = true; continue; }
        if (wm === 'push') { const g = W.places[bt.place].kind === 'in' ? arr : bt.spot.p.clone().addScaledVector(dirOf(sf), 2.1).addScaledVector(rightOf(sf), .6 * side).add(V(0, 1.0, 0)); K(t, g, h.head.clone().add(V(0, -.1, 0)), 52); continue; }
        if (wm === 'follow') { if (hold && hold.clone().setY(0).distanceTo(h.p.clone().setY(0)) > 1.1 && !(ck && t >= ck.t) && (h.p.distanceTo(hold) < 2.1 || ws.s < 2.1)) { K(t, hold, h.head, prevK!.fov); continue; } if (ws.s - sCut < 2.2) { const f = ws.face; const pl = placeAt(W, h.p); const bk = dirOf(f).negate(); if (!early || early.clone().setY(0).distanceTo(h.p.clone().setY(0)) < 1.1 || placeAt(W, early) !== pl) early = W.places[pl].kind === 'in' ? bestView(h.p, pl, bk, bk, [], t) : h.p.clone().addScaledVector(bk, 2.0).addScaledVector(rightOf(f), .5 * side).add(V(0, 1.12, 0)); K(t, early, h.head.clone().add(V(0, -.2, 0)), 54, !!ck && Math.abs(t - ck.t) < step + .01 && t >= ck.t); continue; } const tr = trailAt(hero.keys, Math.max(0, ws.s - 2.2)); const ahead = heroAt(Math.min(w1, t + .6)).head; K(t, tr.add(V(0, 1.12, 0)), ahead.clone().add(V(0, -.2, 0)), 54); }
        else if (wm === 'lead') { const f = ws.walking ? ws.face : h.face; K(t, h.p.clone().addScaledVector(dirOf(f), 2.0).addScaledVector(rightOf(f), .35 * side).add(V(0, .78, 0)), h.head, 52); }
        else K(t, h.p.clone().add(V(.4, .72, 2.2)), h.head, 54); }
      t0 = w1 + .35; if (cam.length > c0) cam[c0].cut = cam[c0].cut || false;
      if (b - t0 < 1.3) { const h = heroAt(b); const vf = vface(h.p, h.head, h.face, bt.place); const F = dirOf(vf), Rt = rightOf(vf); const tk = Math.min(b, w1 + .9);
        if (bt.other) { const o = walkAt(bt.other.keys, b); const oy = segAt(bt.other.segs, b).cur.seat ? .92 : 1.08; const sh = ots(o.p, h.p, oy, bt.place, hy0(b)); K(tk, sh.pos, sh.at, 42); }
        else if (W.places[bt.place].kind === 'in') { const q = bestView(h.p, bt.place, F, F, [], b); K(tk, q, h.head, 50); }
        else K(tk, h.p.clone().addScaledVector(F, 1.8).addScaledVector(Rt, .6 * side).add(V(0, .8, 0)), h.head, 50); return; }
      if (stillMv === 'establish') stillMv = 'push';
    }
    const ci = cam.length; still(stillMv, t0, b, bt, isOut, last); bt.cam = stillMv;
    if (ci > 0 && ci < cam.length && !cam[ci].cut) { const hd = heroAt(cam[ci].t).head; const u = cam[ci - 1].pos.clone().sub(hd).setY(0).normalize(), v = cam[ci].pos.clone().sub(hd).setY(0).normalize(); if (u.dot(v) < .25) { cam[ci].cut = true; cuts.push(cam[ci].t); } }
    if (cutHere && i > 0 && cam.length > c0) cam[c0].cut = true;
    if (wasCut && cam.length > c0) { cam[c0].cut = true; cuts.push(cam[c0].t); }
  });
  cam.sort((p, q) => p.t - q.t);
  // kamera di dalam/terlalu dekat kepala orang lain atau pandangan tertutup kepala → pindah ke sudut lain
  const headOf = (ac: Actor, t: number) => { const w = walkAt(ac.keys, t); if (w.p.y < -50) return null; const sg = segAt(ac.segs, t).cur; const sit = sg.seat && !w.walking, lie = sg.lie && !w.walking; const hd = w.p.clone().add(V(0, lie ? .45 : sit ? .78 : .92, 0)); if (lie) hd.z -= .45; return { hd, p: w.p, back: w.walking || lie ? null : dirOf(sg.face ?? w.face) }; };
  for (let k = 0; k < cam.length; k++) { const K0 = cam[k]; const hs = actors.map(ac => headOf(ac, K0.t)).filter(Boolean) as { hd: THREE.Vector3; p: THREE.Vector3; back: THREE.Vector3 | null }[]; if (!hs.length) continue;
    const tgt = hs.reduce((m, h) => h.hd.distanceTo(K0.at) < m.hd.distanceTo(K0.at) ? h : m); if (tgt.hd.distanceTo(K0.at) > .6) continue; const pl = placeAt(W, tgt.p); if (W.places[pl]?.kind !== 'in') continue;
    const bad = hs.some(h => h !== tgt && (h.hd.distanceTo(K0.pos) < .42 || h.p.clone().setY(0).distanceTo(K0.pos.clone().setY(0)) < .45 || segDist(h.hd, K0.pos, K0.at, .02) < (h.hd.distanceTo(K0.pos) < .95 ? .36 : .24))) || tgt.hd.distanceTo(K0.pos) < .55 || (!!tgt.back && tgt.back.dot(K0.pos.clone().sub(tgt.p).setY(0).normalize()) < -.45);
    if (!bad) continue; const pref = K0.pos.clone().sub(tgt.p).setY(0); if (pref.lengthSq() < 1e-4) pref.set(0, 0, 1); pref.normalize();
    const avoid = hs.filter(h => h !== tgt).map(h => h.p.clone().setY(0)); const fd = tgt.back ?? pref; const q = bestView(tgt.p, pl, fd.dot(pref) < 0 ? fd : pref, fd, avoid); const prev = cam[k - 1];
    const moved = q.distanceTo(K0.pos) > .6; K0.pos = q; K0.at = tgt.hd.clone().add(V(0, -.08, 0)); if (moved && prev && !K0.cut) { K0.cut = true; cuts.push(K0.t); }
    const nx = cam[k + 1]; if (nx && !nx.cut && nx.pos.distanceTo(q) > .6) { nx.cut = true; cuts.push(nx.t); } }
  // gerak kamera terlalu cepat antar kunci (menyapu menembus perabot) → jadikan potongan
  for (let k = 1; k < cam.length; k++) { const A = cam[k - 1], B = cam[k]; if (B.cut || cutSpans.some(([x, y]) => A.t >= x - .02 && B.t <= y + .02)) continue; const dt = Math.max(.05, B.t - A.t); const d = A.pos.distanceTo(B.pos);
    const va = A.at.clone().sub(A.pos).normalize(), vb = B.at.clone().sub(B.pos).normalize(); const ang = Math.acos(Math.max(-1, Math.min(1, va.dot(vb)))); if (ang > .75 && ang / dt > 1.1 && !(A.cut && dt < .7)) { B.cut = true; cuts.push(B.t); continue; } if ((d > 1.1 && d / dt > 2.2) || (va.dot(vb) < -.1 && dt < 1.6) || blocked(W, A.pos.clone().lerp(B.pos, .5), B.at)) { if (d > .6) { B.cut = true; cuts.push(B.t); } } }
  // pemeriksaan akhir: tokoh utama harus terlihat (tidak tertutup dinding, tidak keluar bingkai)
  for (let round = 0; round < 3; round++) { const tc = new THREE.PerspectiveCamera(50, 9 / 16, .05, 200); const bad: number[] = []; const STEP = .2;
    for (let t = 0; t <= dur; t += STEP) { const h = heroAt(t); if (h.p.y < -50 || cutSpans.some(([x, y]) => t >= x - .05 && t <= y + .05)) { bad.push(0); continue; } camAt(cam, t, tc, 0); tc.updateMatrixWorld(); const pr = h.head.clone().project(tc); const off = pr.z > 1 || Math.abs(pr.x) > .86 || Math.abs(pr.y) > .95;
      const cd = tc.position.clone().sub(h.p).setY(0); const behind = !h.walking && cd.length() < 1.05 && dirOf(h.face).dot(cd.normalize()) < -.35;
      const cpl = W.places[placeAt(W, tc.position)]; const cpos = tc.position; const outside = !cpl || cpos.x < cpl.min.x - .2 || cpos.x > cpl.max.x + .2 || cpos.z < cpl.min.z - .2 || cpos.z > cpl.max.z + .2 || (cpl.kind === 'in' && cpos.y > cpl.max.y + .15);
      bad.push(outside || off || behind || meshBlocked(W, h.head.clone().add(V(0, .1, 0)), tc.position, .01) || faceHidden(h.head, tc.position) || tc.position.distanceTo(h.head) < .62 || crossWall(W, tc.position, h.head) || meshBlocked(W, tc.position, h.head) && meshBlocked(W, tc.position, h.head.clone().add(V(0, -.35, 0))) || blocked(W, tc.position, h.p.clone().add(V(0, .5, 0))) && blocked(W, tc.position, h.head.clone().add(V(0, .12, 0))) ? 1 : 0); }
    const spans: [number, number][] = []; for (let i = 0; i < bad.length; i++) if (bad[i]) { let j = i; while (j + 1 < bad.length && bad[j + 1]) j++; if ((j - i + 1) * STEP >= .19) spans.push([i * STEP, Math.min(dur, (j + 1) * STEP)]); i = j; }
    if (!spans.length) break;
    for (const [ts, te] of spans) { const back = new THREE.PerspectiveCamera(50, 9 / 16, .05, 200); camAt(cam, te + .01, back, 0); const backAt = back.position.clone().add(back.getWorldDirection(V(0, 0, 0)).multiplyScalar(2));
      for (let k = cam.length - 1; k >= 0; k--) if (cam[k].t >= ts - .01 && cam[k].t <= te + .01) cam.splice(k, 1);
      const add: CamKey[] = []; let q: THREE.Vector3 | null = null;
      for (let t = ts, n = 0; t < te; t += .25, n++) { const h = heroAt(t); const fd = dirOf(h.face); const pref = q ? q.clone().sub(h.p).setY(0).normalize() : fd; if (n % 2 && q) { add.push({ t, pos: q.clone(), at: h.head.clone().add(V(0, -.06, 0)), fov: 50, cut: false }); continue; } const vis = (q: THREE.Vector3) => !meshBlocked(W, q, h.head) && !crossWall(W, q, h.head); const cands = [bestView(h.p, h.place, pref, fd, [], t)];
        if (h.walking) { for (const [bk, up] of [[-1.3, .35], [-1.0, .2], [1.6, .2]] as [number, number][]) cands.push(fixPos(W, h.p.clone().addScaledVector(fd, bk).add(V(0, .9 + up, 0)), h.place)); }
        cands.push(fixPos(W, h.head.clone().add(V(0, .55, 0)).addScaledVector(fd, .9), h.place)); const nq = cands.find(vis) ?? cands[0];
        const cutK = !q || nq.distanceTo(q) > .9 || blocked(W, q, h.head); const cq: THREE.Vector3 = cutK || !q ? nq : q; q = cq; add.push({ t, pos: cq.clone(), at: h.head.clone().add(V(0, -.06, 0)), fov: 50, cut: cutK }); if (cutK) cuts.push(t); }
      add.push({ t: te + .01, pos: back.position.clone(), at: backAt, fov: back.fov, cut: true }); cuts.push(te + .01); cam.push(...add); cam.sort((p, q2) => p.t - q2.t); } }
  // waktu & hujan (bertahap 2,5 dtk di awal kalimat yang mengubahnya)
  const todK: [number, number][] = [[0, beats[0]?.tod ?? 0]]; const rainK: [number, number][] = [[0, beats[0]?.rain ?? 0]];
  for (const bt of beats) { if (bt.tod !== todK[todK.length - 1][1]) { todK.push([bt.a, todK[todK.length - 1][1]]); todK.push([bt.a + 2.5, bt.tod]); } if (bt.rain !== rainK[rainK.length - 1][1]) { rainK.push([bt.a, rainK[rainK.length - 1][1]]); rainK.push([bt.a + 2, bt.rain]); } }
  // pejalan kaki di jalan (warga lalu lalang di trotoar seberang & depan toko)
  const outPl = W.places[W.out]; const ss = (W.street as any).spots?.seberang as { z: number } | undefined; const lines: number[] = [];
  if (ss) lines.push(ss.z - .3, ss.z + .3); else lines.push(W.street.walk[0] + .42); const nPed = beats.some(b => b.place === W.out) ? Math.min(4, lines.length + 1) : 0;
  const PED_N = ['Siti', 'Budi', 'Rina', 'Joko', 'Ani', 'Dedi', 'Wati', 'Agus'];
  for (let i = 0; i < nPed; i++) { const Rp = rng((spec.seed ?? 1) + i * 97); const z = lines[i % lines.length]; const x0 = outPl.min.x + 4, x1 = outPl.max.x - 4; if (x1 - x0 < 4) break; const sp = .95 + Rp() * .35;
    let x = x0 + Rp() * (x1 - x0), d = Rp() > .5 ? 1 : -1, t = 0; const keys: WalkKey[] = [{ t: 0, p: V(x, 0, z), face: d > 0 ? Math.PI / 2 : -Math.PI / 2 }];
    while (t < dur + 1) { const xe = d > 0 ? x1 : x0; const tt = Math.abs(xe - x) / sp; t += tt; x = xe; keys.push({ t, p: V(x, 0, z) }); t += .6 + Rp() * 1.2; keys.push({ t, p: V(x, 0, z) }); d = -d; }
    const nm = PED_N[Math.floor(Rp() * PED_N.length)]; actors.push({ id: 'ped' + i, name: nm, look: lookFor(nm, '', (spec.seed ?? 1) + i * 31 + 7), keys, segs: [{ t: 0, pose: 'idle', expr: 'neutral', seat: 0 }], talk: [], npc: true }); }
  return { spec, actors, cam, cuts, tod: todK, rain: rainK, beats, dur };
}
export function keyAt(k: [number, number][], t: number) { if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) { const u = (t - k[i][0]) / Math.max(1e-3, k[i + 1][0] - k[i][0]); const s = u * u * (3 - 2 * u); return k[i][1] + (k[i + 1][1] - k[i][1]) * s; } return k[k.length - 1][1]; }

/** posisi kamera pada waktu t (Catmull-Rom per bagian antar potongan + goyang tangan) */
export function camAt(keys: CamKey[], t: number, out: THREE.PerspectiveCamera, shake = 1) {
  if (!keys.length) return; let s = 0; for (let i = 0; i < keys.length; i++) if (keys[i].cut && keys[i].t <= t) s = i; let e = keys.length - 1; for (let i = s + 1; i < keys.length; i++) if (keys[i].cut) { e = i - 1; break; }
  const ks = keys.slice(s, e + 1); let i = 0; while (i < ks.length - 2 && t > ks[i + 1].t) i++;
  const a = ks[Math.max(0, i - 1)], b = ks[i], c = ks[Math.min(ks.length - 1, i + 1)], d = ks[Math.min(ks.length - 1, i + 2)];
  let u = (t - b.t) / Math.max(1e-3, c.t - b.t); u = Math.max(0, Math.min(1, u)); u = u * u * (3 - 2 * u) * .5 + u * .5;
  const cr = (p0: number, p1: number, p2: number, p3: number) => .5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  const Vv = (f: (k: CamKey) => THREE.Vector3) => new THREE.Vector3(cr(f(a).x, f(b).x, f(c).x, f(d).x), cr(f(a).y, f(b).y, f(c).y, f(d).y), cr(f(a).z, f(b).z, f(c).z, f(d).z));
  const P = ks.length === 1 ? b.pos.clone() : Vv(k => k.pos), A = ks.length === 1 ? b.at.clone() : Vv(k => k.at);
  const sh = .01 * shake; P.x += (Math.sin(t * 1.3) + Math.sin(t * 2.9 + 1) * .5) * sh; P.y += (Math.sin(t * 1.7 + 2) + Math.sin(t * 3.7) * .4) * sh * .8; A.x += Math.sin(t * .9 + 4) * sh * 1.4; A.y += Math.sin(t * 1.1 + 3) * sh;
  out.position.copy(P); out.lookAt(A); out.rotateZ(Math.sin(t * .8) * .005 * shake);
  // layar mendatar: sudut pandang tegak dipersempit agar tokoh tidak tampak kecil (komposisi dirancang untuk 9:16)
  const fov = (b.fov + (c.fov - b.fov) * u) * (out.aspect > 1.2 ? .74 : 1); if (Math.abs(out.fov - fov) > 1e-3) { out.fov = fov; out.updateProjectionMatrix(); }
}
