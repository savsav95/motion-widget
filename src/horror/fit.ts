/**
 * Cerita Horor — sutradara otomatis: membaca kalimat naskah lalu mengisi/merapikan `scene.horror`
 * (latar, tampilan, kamera, tokoh & hantu bergerak, benda, cuaca, kartu bab, kata penekanan, jump scare, transisi),
 * judul, dan SFX. Isian Gemini dipakai bila valid; yang kosong diisi dari kata-kata di kalimat.
 */
import { once, fresh } from '../variety';
import { HorrorSpec, HCast, HProp, CAMS, Cam, HTrans, horrorCues, wordTime } from './index';
import { Look } from './kit';
import { setFor, SETS } from './sets';
import { storyNiche, nicheScores, placeIn, genericOf, nicheById, nicheOfSet, movesTo } from './niches';
import { PROP_SYN, PROPS } from './props';
import { isVehicle, OPEN_RIDE } from './vehicles';
import { isGhost, isHuman } from './people';
import { ChapterFx } from './text';
import { phraseOnset } from '../wordsync';

type R = () => number;
interface SceneL { start: number; end: number; text?: string; horror?: HorrorSpec; bg?: any; actors?: any[] }
interface PlanL { scenes: SceneL[]; duration: number; voOffset?: number; title?: string; outro?: string; hSub?: string; music?: string; sfx?: any[]; subtitles?: { start: number; end: number; text: string }[] }

const has = (s: string, re: RegExp) => re.test(s);
// ---------------------------------------------------------------- makhluk & manusia dari kata
const GHOST_RULES: [RegExp, string][] = [
  [/kuntilanak|kunti\b|perempuan berbaju putih|wanita berbaju putih|wanita bergaun putih|perempuan bergaun putih|wanita berambut panjang|perempuan berambut panjang/, 'kuntilanak'], [/pocong/, 'pocong'], [/genderuwo|gendruwo|makhluk besar berbulu|sosok besar/, 'genderuwo'], [/tuyul/, 'tuyul'],
  [/sosok hitam|bayangan hitam|sosok tinggi|makhluk hitam|bayangan/, 'shadow'], [/banaspati|bola api/, 'banaspati'], [/leak|kepala (terbang|melayang)|kepala tanpa badan/, 'kepala'], [/nenek (tua|misterius|bungkuk)|wewe gombel|wewe/, 'nenek'],
  [/anak kecil (misterius|pucat|berbaju putih)|suara anak|tawa anak|anak kecil tertawa|hantu anak|arwah anak/, 'ghost-kid'], [/noni belanda|noni\b|wanita belanda/, 'noni'], [/suster ngesot|suster\b|perawat (misterius|hantu)/, 'suster'], [/sundel bolong|sundel/, 'sundel'],
  [/tangan.*(tanah|kubur)|tangan-tangan/, 'hands'], [/mata merah|sepasang mata|mata menyala|mata (yang )?mengawasi/, 'eyes'], [/jenglot/, 'jenglot'], [/babi ngepet|ngepet/, 'babi-ngepet'],
  [/hantu|arwah|makhluk halus|penunggu|jin\b|setan|sosok|penampakan|siluman|dedemit|lelembut/, 'kuntilanak'],
];
const HUMAN_RULES: [RegExp, string][] = [
  [/sopir|supir|pengemudi|pengendara|driver|ojek/, 'driver'], [/dukun|paranormal|orang pintar|kyai|kiai|ustaz|ustadz|juru kunci|kuncen/, 'dukun'], [/penjaga|satpam|hansip|ronda|petugas/, 'guard'],
  [/nenek|kakek|orang tua|sesepuh/, 'elder'], [/anak (perempuan|gadis)|gadis kecil/, 'girl'], [/anak|bocah|murid|siswa/, 'kid'], [/ibu|wanita|perempuan|gadis|istri|mahasiswi|kakak perempuan/, 'woman'],
  [/pekerja|buruh|romusha|tentara|prajurit|serdadu|kuli/, 'man'], [/warga|pria|laki-laki|bapak|lelaki|pemuda|suami|seseorang|orang|saksi|aku\b|saya\b|kami\b|kita\b|dia\b|ia\b|mereka/, 'man'],
];
const ANIMAL_RULES: [RegExp, string][] = [[/kucing hitam|kucing/, 'cat'], [/anjing (melolong|menggonggong)|lolongan|anjing/, 'dog'], [/burung gagak|gagak/, 'crow'], [/burung hantu/, 'owl'], [/kelelawar/, 'bats'], [/ular/, 'snake'], [/tikus/, 'rat'], [/laba-laba/, 'spider'], [/ngengat|kupu-kupu/, 'moth'], [/katak|kodok/, 'frog']];
function ghostAct(s: string, who: string): string {
  if (who === 'pocong') return /lompat|melompat|loncat/.test(s) ? 'hop' : /terbaring|tergeletak/.test(s) ? 'lie' : /mengejar|kejar/.test(s) ? 'chase' : /muncul|tiba-tiba/.test(s) ? 'appear' : 'stand';
  if (/tertawa|cekikikan|tawa|terkikik|hihihi/.test(s)) return 'laugh'; if (/terbang|melesat|melintas di udara/.test(s)) return 'fly'; if (/merangkak|menyeret|ngesot/.test(s) || who === 'suster') return 'crawl';
  if (/duduk di (dahan|pohon|atas)|bertengger|di atas pohon|di dahan/.test(s)) return 'perch'; if (/mendekat|menghampiri|menuju ke arah/.test(s)) return 'approach'; if (/mengejar|dikejar|kejar/.test(s)) return 'chase';
  if (/menghilang|lenyap|hilang begitu saja/.test(s)) return 'vanish'; if (/muncul|tiba-tiba|penampakan|terlihat/.test(s)) return 'appear'; if (/bangkit|keluar dari (kubur|tanah|sumur)/.test(s)) return 'rise';
  if (/berjalan|melangkah/.test(s)) return 'walk'; if (/menoleh|berbalik/.test(s)) return 'turn';
  return ['kuntilanak', 'noni', 'ghost-kid', 'sundel', 'wewe', 'kepala', 'banaspati'].includes(who) ? 'float' : 'stand';
}
const EMO_RULES: [RegExp, string][] = [
  [/(menjerit|berteriak|teriak)/, 'scream'], [/(terkejut|kaget|tersentak|terperanjat|melotot|terbelalak)/, 'shock'],
  [/(ketakutan|takut|gemetar|merinding|ngeri|cemas|gelisah|panik|bulu kuduk)/, 'fear'], [/(menangis|sedih|terisak|duka|berduka|pilu|meratap)/, 'sad'],
  [/(marah|membentak|geram|kesal|murka)/, 'angry'], [/(berbisik|bisik)/, 'whisper'], [/(tenang|tersenyum|lega|pasrah|berdoa)/, 'calm'],
];
const FEM_NAME = /^(Sari|Dewi|Rina|Siti|Ayu|Putri|Nina|Lina|Maya|Rani|Tika|Wati|Yanti|Ani|Indah|Fitri|Lestari|Nur|Nurul|Dian|Wulan|Ratna|Sinta|Santi|Mega|Intan|Laras|Kartika|Ningsih|Asih|Sri|Tari|Nia|Vina|Dina|Ika|Eka|Lia|Mira|Nadia|Salsa|Aisyah|Annisa|Rara|Citra|Bunga|Melati|Anggun|Ayu|Suci|Endah|Yuni|Yuli|Novi|Desi|Lusi|Rika|Mita|Tasya|Sekar|Kinan|Ningrum|Fatimah|Aminah|Ijah|Inah|Tini|Sumi|Darmi|Painem|Tuminah|Juminten|Marni|Surti|Siska|Febri|Vira|Ayla|Hana|Keisha)$/;
const SAY_RE = /(berkata|berbisik|bisiknya|katanya|ujarnya|berteriak|bertanya|tanyanya|menjawab|jawabnya|membalas|menyahut|memanggil|bergumam|berpesan|pesannya|bilang|mengatakan|menegur|memperingatkan|membentak)/;
function humanAct(s: string): string {
  if (/dikejar|kabur|melarikan diri|berlari|lari\b|lari tunggang/.test(s)) return 'run'; if (/menoleh|ke belakang|berbalik/.test(s)) return 'look'; if (/bersembunyi|sembunyi/.test(s)) return 'hide';
  if (/senter|menyusuri|mencari|memeriksa|menerangi/.test(s)) return 'torch'; if (/lentera|petromaks|obor/.test(s)) return 'lantern'; if (/berdoa|mengaji|membaca doa|ayat|salat|sholat|wirid|bertapa|semedi/.test(s)) return 'pray';
  if (/menjerit|berteriak|teriak/.test(s)) return 'scream'; if (/jatuh|terjatuh|pingsan|tersungkur/.test(s)) return 'fall'; if (/membangun(?!kan)|bekerja|kerja paksa|menggali|mencangkul/.test(s)) return 'dig'; if (/meninggal|tewas|mayat|terbaring|tergeletak|tidur|terlelap/.test(s)) return 'lie';
  if (/gemetar|ketakutan|meringkuk|takut|merinding|terpaku|membeku/.test(s)) return 'cower'; if (/berlutut|bersimpuh/.test(s)) return 'kneel'; if (/duduk/.test(s)) return 'sit'; if (/menunjuk/.test(s)) return 'point';
  if (/mengintip|mengawasi/.test(s)) return 'peek'; if (/menggali/.test(s)) return 'dig'; if (/ponsel|hp\b|handphone|menelepon|merekam/.test(s)) return 'phone'; if (/naik motor|mengendarai motor|motor/.test(s)) return 'ride';
  if (/berjalan|melangkah|melewati|melintas|pulang|pergi|menyusuri|menuju|masuk/.test(s)) return 'walk'; return 'stand';
}
// ---------------------------------------------------------------- tampilan, kamera, bab, kata
const LOOK_RULES: [RegExp, Look][] = [
  [/\b(1[5-9]\d\d|20[0-1]\d)\b|zaman (belanda|penjajahan|dulu|kolonial)|dahulu|sejarah|awal mula|asal[- ]usul|konon|tempo dulu|masa lalu|abad/, 'old'],
  [/rekaman|cctv|kamera|terekam|video|viral|foto|siaran|live\b|merekam/, 'cctv'],
  [/senter|gelap gulita|gelap|menyusuri|mencari|lorong|gua\b|goa\b|terowongan|mati lampu|listrik padam|lampu padam/, 'torch'],
  [/tumbal|darah|tewas|meninggal|mati\b|korban|pembunuhan|dibunuh|kecelakaan|terbunuh|santet|kutukan|terkutuk|pesugihan/, 'red'],
  [/kabut|misteri|misterius|hilang|lenyap|gaib|raib|tersesat|tidak pernah kembali/, 'mist'],
];
const CHAPTER_RULES: [RegExp, string, ChapterFx][] = [
  [/^(awal ?mula|awalnya|asal[- ]usul)/, 'AWAL MULA', 'type'], [/^(sejarah|dalam sejarah|pada (zaman|masa|tahun)|dahulu|tahun \d{4})/, 'SEJARAH', 'type'], [/^(konon|menurut (legenda|cerita|kepercayaan)|legenda|mitos)/, 'LEGENDA', 'smoke'],
  [/^(menurut (warga|saksi|penuturan|seorang)|kesaksian|seorang (sopir|warga|pengendara|saksi)|pengalaman|salah satu (warga|saksi|sopir))/, 'KESAKSIAN', 'glitch'], [/^(suatu malam|malam itu|pada suatu|kejadian|peristiwa|beberapa tahun lalu)/, 'KEJADIAN', 'blood'],
  [/^(anehnya|yang (aneh|janggal)|misteri|misterinya)/, 'MISTERI', 'smoke'], [/^(hingga (kini|sekarang|hari ini)|sampai (kini|sekarang|hari ini)|kini|sekarang)/, 'HINGGA KINI', 'burn'], [/^(faktanya|fakta)/, 'FAKTA', 'glitch'],
];
const SCARY = ['tumbal', 'angker', 'terkutuk', 'kutukan', 'pesugihan', 'santet', 'kerasukan', 'tewas', 'hilang', 'lenyap', 'menjerit', 'jeritan', 'darah', 'mayat', 'arwah', 'penunggu', 'gaib', 'mistis', 'teror', 'korban', 'meninggal', 'misterius', 'merinding', 'kematian', 'jenazah', 'kuburan', 'makam', 'hantu', 'sosok', 'penampakan', 'mati'];
const SCARE_RE = /tiba-tiba|mendadak|seketika|muncul di depan|di belakangnya|di belakangku|di belakang saya|menatap(ku| saya| tajam)|wajahnya|menjerit|berteriak/;
const FX_RULES: [RegExp, string][] = [[/angin|berhembus|hembusan|bertiup|badai/, 'wind'], [/hujan|gerimis/, 'rain'], [/petir|guntur|kilat|halilintar|badai/, 'lightning'], [/kabut/, 'fog'], [/lampu (berkedip|mati|padam|kedip)|mati lampu|listrik padam|berkedip/, 'flicker'], [/jantung|berdebar|deg-degan/, 'heartbeat'], [/bisik|berbisik|suara (aneh|lirih|perempuan)|memanggil nama/, 'whisper'], [/dingin|merinding|bulu kuduk/, 'cold'], [/kelelawar/, 'bats'], [/gagak/, 'crows'], [/kunang/, 'fireflies'], [/daun|ranting/, 'leaves'], [/televisi|tv|radio|sinyal|gangguan/, 'static']];
const PROP_ACT_RULES: [RegExp, string, string][] = [
  [/pintu.*(terbuka sendiri|terbuka perlahan|terbuka)|membuka pintu/, 'pintu', 'open'], [/pintu.*(terbanting|dibanting|tertutup keras|menutup sendiri|tertutup)/, 'pintu', 'slam'], [/pintu.*(berderit|diketuk|ketukan)|ketukan/, 'pintu', 'creak'],
  [/jendela.*(terbanting|terbuka|terhempas|berderak)/, 'jendela', 'bang'], [/(sosok|wajah|bayangan).*(di )?jendela|jendela.*(sosok|wajah|bayangan)/, 'jendela', 'appear'], [/cermin.*(sosok|wajah|bayangan)|(sosok|wajah|bayangan).*cermin/, 'cermin', 'appear'],
  [/lampu.*(berkedip|mati|padam)/, 'bohlam', 'flicker'], [/kursi goyang.*(bergoyang|bergerak)|bergoyang sendiri/, 'kursi-goyang', 'swing'], [/ayunan.*(bergerak|berayun)/, 'ayunan', 'swing'], [/telepon.*(berdering|berbunyi)|dering telepon/, 'telepon', 'ring'],
  [/kentongan/, 'kentongan', 'ring'], [/lukisan.*(menatap|bergerak|melirik)|mata lukisan/, 'lukisan', 'turn'], [/boneka.*(menoleh|bergerak|menatap)/, 'boneka', 'turn'], [/tulisan|coretan/, 'tulisan-darah', 'write'], [/peti.*(terbuka|bergerak)/, 'peti', 'open'],
  [/keranda.*(bergerak|bergoyang|berguncang)/, 'keranda', 'shake'], [/sumur.*(keluar|muncul|naik)|dari (dalam )?sumur/, 'sumur', 'rise'], [/keris.*(melayang|terbang)/, 'keris', 'float'], [/lemari.*(terbuka|berderit)/, 'lemari', 'creak'], [/rumah.*(lampu|menyala)/, 'rumah-tua', 'lit'],
];
const nrm = (s: string) => ' ' + s.toLowerCase().replace(/[“”"']/g, '').replace(/\s+/g, ' ') + ' ';

function titleFrom(plan: PlanL): string {
  const all = plan.scenes.map(s => s.text ?? '').join(' '); const first = (plan.scenes[0]?.text ?? '').replace(/[.!?…]+$/, '').trim();
  if (first && first.split(/\s+/).length <= 5) return first.replace(/^(pembahasan|kisah|cerita|misteri)\s+/i, (m) => m).toUpperCase();
  const caps = all.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})\b/g)?.filter(c => !/^(Pada|Konon|Menurut|Hingga|Suatu|Saat|Ketika|Namun|Tapi|Dan|Ia|Dia|Mereka|Sejak|Banyak|Warga|Sampai)\b/.test(c));
  if (caps?.length) return caps[0].toUpperCase();
  const m = all.toLowerCase().match(/(kuntilanak|pocong|genderuwo|tuyul|rumah (kosong|angker|tua)|sumur tua|jembatan tua|makam keramat|alas \w+|hutan \w+)/); if (m) return m[0].toUpperCase();
  return 'KISAH SERAM';
}

export function enlivenHorror(plan: PlanL, r: R = Math.random): PlanL {
  const S = plan.scenes; if (!S.length) return plan;
  if (!plan.title) plan.title = titleFrom(plan);
  plan.music = plan.music || 'horror';
  const baseLook = once('h:look', ['moon', 'mist', 'moon'] as const, r); // tampilan dasar video (bulan / kabut), bergantian antar video
  const whole = nrm(S.map(s => s.text ?? '').join(' ') + ' ' + (plan.title ?? ''));
  const topicSet = setFor(nrm(plan.title ?? '')) ?? setFor(nrm(S.slice(0, 3).map(x => x.text ?? '').join(' '))) ?? setFor(whole) ?? 'kuburan';
  // sub niche cerita (gunung, pantai, bandara…): semua latar dipilih dari niche ini, kecuali kalimat jelas pindah tempat
  const storyN = storyNiche(nrm(plan.title ?? ''), S.map(x => nrm(x.text ?? ''))); let curN = storyN; const usedSet: Record<string, number> = {}; let prevVar = 0;
  let prevSet = storyN ? (placeIn(storyN, nrm(plan.title ?? '') + ' ' + nrm(S[0]?.text ?? '')) ?? genericOf(storyN)[0] ?? topicSet) : topicSet, prevLook: Look = 'moon', prevCam: string = '', lastChapter = -9, lastWord = -9, scares = 0, lastScare = -9; let lastSpeaker: string | undefined;
  const castMemo: Record<string, string> = {}; // makhluk utama cerita (supaya konsisten)
  const mainGhost = GHOST_RULES.find(([re]) => re.test(whole))?.[1];
  // nama orang: kata berhuruf besar di tengah kalimat (bukan tempat/hari/gelar)
  const NOT_NAME = /^(Belanda|Jawa|Sunda|Bali|Madura|Sumatra|Sumatera|Kalimantan|Sulawesi|Papua|Indonesia|Jakarta|Bandung|Surabaya|Semarang|Yogyakarta|Jogja|Solo|Tuhan|Allah|Nyi|Nyai|Ratu|Roro|Kanjeng|Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu|Malam|Jalan|Gunung|Sungai|Desa|Kampung|Alas|Hutan|Rumah|Pak|Bu|Mbah|Mas|Mbak|Kak|Bang|Si|Sang|Jepang|Cina|Tionghoa|Arab|Islam|Kristen|Ramadan|Lebaran|Suro|Syuro|Kliwon|Legi|Pahing|Pon|Wage|KRL|RS|SPBU|Tol)$/;
  const names: Record<string, string> = {};
  for (const x of S) { const ws = (x.text ?? '').split(/\s+/); ws.forEach((w0, k) => { const w = w0.replace(/[^A-Za-z'-]/g, ''); if (k === 0 || !/^[A-Z][a-z]{2,}$/.test(w) || NOT_NAME.test(w)) return; const pv = (ws[k - 1] ?? '').toLowerCase(); if (/^(di|ke|dari|kota|desa|kampung|jalan|gunung|alas|hutan|sungai|pulau)$/.test(pv)) return; names[w] = /^(bu|ibu|mbak|nyai|neng|nona|nyonya)$/.test(pv) || FEM_NAME.test(w) ? 'woman' : 'man'; }); }
  S.forEach((sc, i) => {
    const s = nrm(sc.text ?? ''); const h: HorrorSpec = sc.horror ?? {}; sc.horror = h; sc.bg = 'plain'; sc.actors = [];
    // --- latar
    let set: string | undefined; const gem = h.set && SETS[h.set] ? h.set : undefined;
    if (storyN) {
      const sc2 = nicheScores(s); if (!(curN && sc2[curN])) { const mv = movesTo(s); if (mv && mv !== curN) curN = mv; }
      set = placeIn(curN!, s) ?? (gem && nicheOfSet(gem) === curN ? gem : undefined);
    } else set = gem ?? setFor(s);
    if (set && !storyN && !h.set && SETS[topicSet].inside && !SETS[set].inside && !/(keluar|halaman|pekarangan|luar rumah|kabur ke|lari ke)/.test(s) && /(kampung|jalan-desa|kota-malam)/.test(set)) set = undefined;
    // kendaraan di kalimat → latar harus punya jalan
    const vehs = PROP_SYN.filter(([re, id]) => isVehicle(id) && re.test(s)).map(([, id]) => id).filter((v, k, a) => a.indexOf(v) === k);
    if (vehs.includes('ojek')) { const k = vehs.indexOf('motor'); if (k >= 0) vehs.splice(k, 1); }
    const parked = /(parkir|terparkir|mogok|ditinggal|terbengkalai|bangkai)/.test(s);
    const driving = vehs.length > 0 && !parked && !(vehs[0] === 'pesawat' && /(terbang|di langit|melintas di atas|jatuh)/.test(s));
    const wantSet = set;
    if (storyN && driving && !(set && SETS[set].road && !SETS[set].inside) && !(set && SETS[set].inside && /(di dalam|dalam) (mobil|bus|angkot|kereta|pesawat|kabin|gerbong)/.test(s))) { const rp = placeIn(curN!, s, true) ?? nicheById(curN)?.road; if (rp) set = rp; }
    if (!storyN && driving && !h.set && !(set && SETS[set].road) && !(set && SETS[set].inside && /(di dalam|dalam) (mobil|bus|angkot|kereta|pesawat)/.test(s))) {
      const v = vehs[0]; set = v === 'kereta' ? (wantSet === 'stasiun' ? 'stasiun' : 'rel') : v === 'pesawat' ? 'bandara' : SETS[prevSet]?.road && !SETS[prevSet].inside ? prevSet : SETS[topicSet]?.road && !SETS[topicSet].inside ? topicSet : (r() < .5 ? 'jalan-raya' : 'jalan-hutan');
      if (wantSet === 'kampung' || wantSet === 'jalan-desa') set = r() < .5 ? 'jalan-kampung' : 'jalan-desa'; if (wantSet === 'sawah') set = 'jalan-sawah'; if (wantSet === 'alas') set = r() < .5 ? 'jalan-hutan' : 'tikungan'; if (wantSet === 'kota-malam') set = r() < .5 ? 'kota-malam' : 'jalan-raya';
    }
    if (!set && storyN) { // kalimat tanpa kata tempat: tetap di tempat sebelumnya, atau latar umum lain di niche yang sama
      const pool = genericOf(curN!); const keep = nicheOfSet(prevSet) === curN && (i === 0 || SETS[prevSet].inside || r() < .55);
      if (keep || !pool.length) set = nicheOfSet(prevSet) === curN || !pool.length ? prevSet : pool[0]; else { const min = Math.min(...pool.map(id => usedSet[id] ?? 0)); const cand = pool.filter(id => (usedSet[id] ?? 0) === min && id !== prevSet); set = (cand.length ? cand : pool)[Math.floor(r() * (cand.length || pool.length))]; } }
    if (!set) set = i === 0 ? topicSet : (r() < .75 ? prevSet : topicSet);
    usedSet[set] = (usedSet[set] ?? 0) + 1; if (h.setVar == null) h.setVar = set === prevSet ? (prevVar + 1 + Math.floor(r() * 3)) % 8 : fresh('h:var:' + set, [0, 1, 2, 3, 4, 5, 6, 7] as const, r); prevVar = h.setVar;
    h.set = set; const inside = !!SETS[set].inside; const road = SETS[set].road;
    // --- tampilan
    if (!h.look) { const hit = LOOK_RULES.find(([re]) => re.test(s)); h.look = hit ? hit[1] : (prevLook === 'old' || prevLook === 'cctv') && r() < .5 ? prevLook : baseLook; }
    if (h.look === 'torch' && !inside && (driving || !/senter|gelap/.test(s))) h.look = 'moon';
    // --- bab
    if (h.chapter && (i - lastChapter < 4 || i < 2)) { delete h.chapter; delete h.chapterFx; delete h.chapterSub; } // bab jarang: narator berhenti di tiap bab
    if (!h.chapter) { const c = CHAPTER_RULES.find(([re]) => re.test(s.trim())); if (c && i - lastChapter >= 4 && i >= 2) { h.chapter = c[1]; h.chapterFx = c[2] === 'glitch' ? 'smoke' : c[2]; } }
    if (h.chapter) { lastChapter = i; if (!h.chapterFx) h.chapterFx = /sejarah|awal|tahun/i.test(h.chapter) ? 'type' : (['smoke', 'burn'] as ChapterFx[])[i % 2]; if (h.chapterFx === 'type' && !h.look) h.look = 'old'; }
    // --- tokoh & makhluk
    const cast: HCast[] = (h.cast ?? []).slice();
    const want = (who: string) => cast.some(c => c.who === who);
    const rawQ = (sc.text ?? '').replace(/["“”][^"“”]*["“”]/g, ' '); const sq = nrm(rawQ);
    const nmAt = Object.keys(names).map(n => [rawQ.search(new RegExp('\\b' + n + '\\b')), n] as [number, string]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0]);
    // makhluk yang tadi muncul berbicara ("perempuan itu berkata …") → makhluk itu yang bicara
    const ghostTalk = castMemo.ghost && S.slice(Math.max(0, i - 3), i).some(x => x.horror?.cast?.some(c => isGhost(c.who))) && /(sosok|perempuan|wanita|makhluk|hantu|suara|anak|kakek|nenek|lelaki|pria) (itu|tadi|tersebut)/.test(sq) && SAY_RE.test(sq);
    if (ghostTalk && !cast.length) cast.push({ who: castMemo.ghost!, act: castMemo.ghost === 'pocong' ? 'stand' : 'float' });
    for (const [re, who] of GHOST_RULES) if (re.test(sq) && !cast.some(c => isGhost(c.who))) { const w = who === 'kuntilanak' && mainGhost && /hantu|arwah|sosok|penunggu|makhluk/.test(s) && !/kuntilanak/.test(s) ? mainGhost : who; cast.push({ who: w, act: ghostAct(s, w) }); castMemo.ghost = w; break; }
    const ghostSosok = cast.some(c => isGhost(c.who)) && /(sosok|bayangan|makhluk) (perempuan|wanita|gadis|anak|pria|lelaki|laki-laki|kakek|nenek)/.test(sq);
    if (!ghostTalk) for (const [re, who] of HUMAN_RULES) { const m = sq.match(re); if (!m || cast.some(c => isHuman(c.who))) continue; if (ghostSosok && /perempuan|wanita|gadis|anak|pria|lelaki|nenek|kakek/.test(m[0])) continue;
      const nmF = nmAt[0]; const useName = nmF && nmF[0] < (m.index ?? 0) && !/^(sopir|supir|dukun|penjaga|satpam)/.test(m[0]); cast.push({ who: useName ? names[nmF[1]] : castMemo[who] ?? who, act: humanAct(sq) }); break; }
    if (ghostTalk && castMemo.hero) cast.push({ who: castMemo.hero, act: 'cower', emo: 'fear' });
    if (!cast.some(c => isHuman(c.who)) && !ghostTalk) { const nm = nmAt[0]?.[1]; if (nm) cast.push({ who: names[nm], act: humanAct(sq) }); }
    { const hu = cast.find(c => isHuman(c.who)); if (hu && !castMemo.hero) castMemo.hero = hu.who; }
    for (const [re, who] of ANIMAL_RULES) if (re.test(sq) && !want(who)) { cast.push({ who, act: who === 'dog' ? 'howl' : who === 'bats' ? 'fly' : 'stand' }); break; }
    // adegan tanpa tokoh: penghuni latar
    if (!cast.length && !(driving && road && !inside)) { const amb = inside ? (r() < .5 ? 'eyes' : 'man') : road ? (['man', 'man', 'cat', 'dog'][Math.floor(r() * 4)]) : (['owl', 'crow', 'cat', 'man', 'eyes'][Math.floor(r() * 5)]); cast.push({ who: amb, act: amb === 'man' ? (r() < .5 ? 'walk' : 'look') : 'stand' }); }
    // banyak orang (ribuan pekerja, para warga) → tiga sosok
    const hu0 = cast.find(c => isHuman(c.who)); if (hu0 && /(ribuan|ratusan|puluhan|banyak (orang|warga|pekerja)|para |warga desa|rombongan|beramai)/.test(s) && cast.length < 3) { cast.push({ ...hu0, x: undefined, z: .22 }); cast.push({ ...hu0, x: undefined, z: .36 }); }
    // posisi & gerak
    let hx = .3 + r() * .08; const gx = .68 + r() * .08; const flip = r() < .35;
    cast.forEach((c, k) => { const ghost = isGhost(c.who);
      if (c.x == null) c.x = ghost ? (flip ? 1 - gx : gx) : (flip ? 1 - hx : hx);
      if (c.z == null) c.z = ghost ? (c.act === 'approach' ? .5 : .32 + r() * .2) : (c.who === 'owl' || c.who === 'crow' ? .6 : .08 + k * .05);
      if (['walk', 'run', 'chase', 'crawl', 'hop'].includes(c.act ?? '') && c.to == null) { const dir = ghost ? -1 : (c.x < .5 ? 1 : -1); c.to = clamp(c.x + dir * (c.act === 'run' || c.act === 'chase' ? .5 : .28), -.2, 1.2); }
      if (c.act === 'fly' && c.to == null) { c.x = flip ? 1.15 : -.15; c.to = flip ? -.2 : 1.2; }
      if (c.who === 'owl' || c.who === 'crow') c.act = c.act === 'fly' ? 'fly' : 'perch';
      if (c.act === 'appear' && c.at == null) { const on = phraseOnset('muncul tiba-tiba terlihat sosok', sc.text ?? '', sc.start, sc.end, sc.start + (sc.end - sc.start) * .35); c.at = Math.max(sc.start + .3, on); }
      hx += .15; });
    // dikejar → hantu mengejar tokoh
    if (/dikejar|mengejar/.test(s)) { const hu = cast.find(c => isHuman(c.who)), gh = cast.find(c => isGhost(c.who)); if (hu && gh) { hu.act = 'run'; hu.x = .55; hu.to = 1.25; hu.face = 1; gh.act = gh.who === 'pocong' ? 'hop' : 'chase'; gh.x = .05; gh.to = .85; gh.face = 1; gh.z = .2; } }
    // --- naik kendaraan: tokoh utama jadi pengendara
    const RIDE_RE = /((motor|mobil|truk|bus|becak|sepeda|angkot|ojek|taksi|pickup|delman)nya|memperlambat|mengerem|menginjak rem|naik|mengendarai|menunggangi|membonceng|dibonceng|berboncengan|menyetir|mengemudi|menumpang|melaju|ngebut|mengayuh|mengendarainya|pulang dengan|pergi dengan)/;
    let rideV: string | undefined; if (driving && road && !inside) { const v = vehs[0]; const drv = cast.find(c => isHuman(c.who));
      if ((RIDE_RE.test(s) || (drv && /(sopir|supir|pengemudi|pengendara|driver|tukang becak|kusir)/.test(s))) && v !== 'kereta' && v !== 'pesawat') { rideV = v; const who = drv ?? (cast.unshift({ who: v === 'becak' || v === 'delman' ? 'elder' : 'driver' }), cast[0]); who.veh = v; who.act = /(berhenti|mogok|menepi)/.test(s) ? 'stop' : 'stand'; delete who.to; } }
    // --- jalan: tokoh & hantu bergerak mengikuti arah jalan
    if (road) {
      const AWAY = /(pulang|pergi|menuju|menyusuri|melanjutkan|meninggalkan|menjauh|masuk ke|berjalan ke arah)/, TOWARD = /(dari arah berlawanan|menyorot|dari depan|datang|mendekat|menghampiri|ke arah(nya| kami| saya| kamera)|muncul dari ujung|dari kejauhan)/;
      const edge = /(pinggir|tepi|sisi|bahu) jalan/.test(s), mid = /tengah jalan/.test(s);
      let side2 = r() < .5 ? -1 : 1;
      for (const c of cast) {
        const mv = ['walk', 'run', 'chase', 'hop', 'crawl'].includes(c.act ?? '');
        if (c.veh) { c.path = road.kind === 'persp' ? (AWAY.test(s) || cast.some(g => isGhost(g.who)) ? 'away' : TOWARD.test(s) ? 'toward' : r() < .6 ? 'toward' : 'away') : 'along'; if (road.kind === 'side') { if (c.to == null) { c.x = r() < .5 ? .1 : .9; c.to = c.x < .5 ? 1.2 : -.2; } const gh = cast.find(g => isGhost(g.who) && g.act !== 'fly'); if (gh) { c.lane = (road as any).lanes[0]; gh.z = Math.max(-.08, (road as any).walk); gh.x = (c.x ?? .5) < .5 ? .72 : .28; delete gh.to; } } continue; }
        if (road.kind === 'persp') {
          if (mv) { c.path = c.act === 'run' || c.act === 'chase' || c.who === 'pocong' ? 'toward' : AWAY.test(s) ? 'away' : TOWARD.test(s) ? 'toward' : r() < .5 ? 'away' : 'toward'; c.lane = c.lane ?? (mid ? 0 : side2 * (.55 + r() * .25)); delete c.to; side2 = -side2; }
          else if (c.act !== 'fly' && c.act !== 'perch' && c.who !== 'eyes' && c.who !== 'bats' && c.who !== 'owl' && c.who !== 'crow') { c.lane = c.lane ?? (mid ? (isGhost(c.who) ? .05 : -.1) : edge || isGhost(c.who) ? side2 * (1.0 + r() * .15) : side2 * (.5 + r() * .3)); side2 = -side2; }
        } else if (mv && c.who !== 'pocong') { c.path = 'along'; c.lane = c.lane ?? (road as any).walk; }
      }
      if (/dikejar|mengejar|kabur|lari/.test(s) && road.kind === 'persp') { const hu = cast.find(c => isHuman(c.who) && !c.veh), gh = cast.find(c => isGhost(c.who));
        if (hu) { hu.act = 'run'; hu.path = 'toward'; hu.lane = .1; hu.at = sc.start + .2; } if (gh && hu) { gh.act = gh.who === 'pocong' ? 'hop' : 'chase'; gh.path = 'toward'; gh.lane = .05; gh.at = sc.start + 1.1; delete gh.to; } }
    }
    // --- ekspresi wajah & dialog
    { const raw = sc.text ?? ''; const hums = cast.filter(c => isHuman(c.who) && !c.veh);
      const emo = EMO_RULES.find(([re]) => re.test(s))?.[1];
      const q = raw.match(/["“”]([^"“”]{2,90})["“”]/); const sayV = SAY_RE.exec(s); const reply = /(menjawab|jawab|membalas|balas|sahut|menyahut)/.test(s);
      if (ghostTalk) { const gh = cast.find(c => isGhost(c.who)); if (gh) { gh.speak = true; if (q) gh.say = q[1].trim(); } }
      else if (hums.length && (q || sayV)) {
        for (const [, n] of nmAt) { const w = names[n]; if (!cast.some(c => isHuman(c.who) && c.who === w) && cast.filter(c => isHuman(c.who)).length < 2 && cast.length < 4) cast.push({ who: w, act: 'stand' }); }
        // pembicara: nama yang disebut sebelum kata kerja bicara, atau yang menjawab = bukan pembicara sebelumnya
        let sp = hums[0]; const nm = Object.keys(names).filter(n => new RegExp('\\b' + n + '\\b').test(raw)).sort((a, b) => raw.indexOf(a) - raw.indexOf(b));
        if (nm.length >= 2 && hums.length < 2 && cast.length < 4) { const other = names[nm[1]] === hums[0].who ? (hums[0].who === 'man' ? 'woman' : 'man') : names[nm[1]]; cast.push({ who: other, act: 'stand' }); }
        if (reply && lastSpeaker && !cast.some(c => c.who === lastSpeaker) && cast.filter(c => isHuman(c.who)).length < 2 && cast.length < 4) cast.push({ who: lastSpeaker, act: 'stand' });
        const hs = cast.filter(c => isHuman(c.who) && !c.veh); const vIx = sayV ? rawQ.toLowerCase().search(SAY_RE) : -1; const before = nmAt.filter(x => x[0] < vIx).pop(); const pron = /^\s*(ia|dia|aku|saya|kami|mereka)\b/i.test(rawQ);
        if (pron) sp = hs.find(c => c.who === castMemo.hero) ?? hs[0];
        else if (before && vIx - before[0] < 40 && !/,/.test(rawQ.slice(before[0], vIx))) sp = hs.find(c => c.who === names[before[1]]) ?? sp;
        else if (reply && lastSpeaker) sp = hs.find(c => c.who !== lastSpeaker) ?? sp;
        sp.speak = true; if (q) sp.say = q[1].trim(); if (sp.act === 'walk' && !/(sambil berjalan|sambil melangkah)/.test(s)) { sp.act = 'stand'; delete sp.to; delete sp.path; }
        if (/bisik/.test(s)) sp.emo = 'whisper'; else if (/(teriak|menjerit|membentak)/.test(s)) sp.emo = /membentak|marah/.test(s) ? 'angry' : 'scream';
        // dua orang berbicara: berdiri berdekatan saling berhadapan
        if (hs.length >= 2) { const a = hs[0], b = hs[1]; if (!a.path && !b.path) { a.x = .36; b.x = .62; a.z = a.z ?? .12; b.z = a.z; for (const c of [a, b]) { if (['walk', 'run'].includes(c.act ?? '')) { c.act = 'stand'; delete c.to; } } } }
        lastSpeaker = sp.who; }
      for (const c of cast) if (isHuman(c.who) && !c.emo && emo && (emo !== 'whisper' || c.speak)) c.emo = emo;
      if (ghostSosok) for (const c of cast) if (isHuman(c.who) && ['sit', 'stand', 'dig'].includes(c.act ?? '')) c.act = 'look';
      if (!q && !sayV) lastSpeaker = undefined; }
    h.cast = cast.slice(0, 4);
    // --- benda
    const props: HProp[] = (h.props ?? []).slice(); const ids = new Set(props.map(p => p.id));
    for (const [re, id, act] of PROP_ACT_RULES) if (re.test(s)) { const p = props.find(q => q.id === id); if (p) p.act = p.act ?? act; else if (!ids.has(id)) { props.push({ id, act }); ids.add(id); } }
    for (const [re, id] of PROP_SYN) { if (props.length >= 5) break; if (re.test(sq) && !ids.has(id)) { if ((id === 'makam' || id === 'nisan') && set === 'kuburan') continue; if (id === 'bulan' && inside) continue; if (SETS[set].deco.some(d => d[0] === id)) continue; if (id === 'kafan' && cast.some(c => c.who === 'pocong')) continue; if (id === 'senter' && cast.some(c => c.act === 'torch')) continue; props.push({ id }); ids.add(id); } }
    let px = .5; for (const p of props) { const def = PROPS[p.id]; if (!def) continue;
      if (isVehicle(p.id)) { if (p.id === rideV || inside) { p.id = ''; continue; }
        if (parked || !road) { p.act = 'off'; if (p.x == null) p.x = r() < .5 ? .2 : .8; }
        else if (p.id === 'pesawat' && !/bandara|landasan/.test(set)) { p.x = r() < .5 ? -.3 : 1.3; p.to = p.x < .5 ? 1.3 : -.3; p.act = 'drive'; }
        else { p.act = /(berhenti|mogok|mati mendadak|menepi)/.test(s) ? 'stop' : 'drive'; if (road.kind === 'persp') p.path = p.act === 'stop' ? 'toward' : /(menyalip|mendahului|di depannya|menjauh|meninggalkan)/.test(s) ? 'away' : /(dari arah berlawanan|datang|mendekat|menyorot)/.test(s) ? 'toward' : (r() < .6 ? 'toward' : 'away'); else { p.path = 'along'; p.x = r() < .5 ? .1 : .9; p.to = p.x < .5 ? 1.2 : -.2; }
          if (OPEN_RIDE.has(p.id)) p.rider = p.rider ?? (r() < .3 ? 'woman' : 'man'); }
        continue; }
      if (p.x == null) { p.x = def.tag === 'back' ? (r() < .5 ? .5 : .78) : px; px = px > .5 ? .25 : .6; }
      if (p.z == null && def.tag !== 'sky' && def.tag !== 'wall') p.z = def.tag === 'back' ? .6 : .2; }
    h.props = props.filter(p => p.id).slice(0, 6);
    // --- efek
    const fx = new Set(h.fx ?? []); for (const [re, f] of FX_RULES) if (re.test(s)) fx.add(f);
    if (!inside && !fx.size && r() < .35) fx.add(r() < .5 ? 'wind' : 'fog'); if (h.look === 'red' && r() < .4) fx.add('heartbeat'); if (inside && r() < .25) fx.add('flicker');
    h.fx = [...fx].slice(0, 4);
    // --- kata penekanan
    if (!h.word && !h.chapter && i - lastWord >= 2 && !(i === 0)) { const w = SCARY.find(k => new RegExp('\\b' + k + '\\b').test(s)); if (w && r() < .8) { h.word = w.toUpperCase(); h.wordFx = (['blood', 'glitch', 'burn'] as ChapterFx[])[Math.floor(r() * 3)]; } }
    if (h.word) lastWord = i;
    // --- jump scare
    if (h.scare == null && SCARE_RE.test(s) && scares < 1 && i - lastScare >= 3 && i > 0) { const m = s.match(SCARE_RE)!; h.scare = Math.min(sc.end - .9, Math.max(sc.start + .5, phraseOnset(m[0], sc.text ?? '', sc.start, sc.end, sc.start + (sc.end - sc.start) * .5) + .15)); }
    if (h.scare != null) { scares++; lastScare = i; h.cam = 'crash'; if (!h.cast!.some(c => isGhost(c.who))) h.cast!.push({ who: mainGhost ?? 'kuntilanak', act: 'appear', x: .7, z: .35, at: h.scare }); if (h.word && Math.abs((wordTime(sc) ?? 0) - h.scare) < 1.5) delete h.word; }
    // --- kamera
    if (!h.cam && h.scare == null) { const sp = h.cast!.find(c => c.speak); const em = h.cast!.find(c => isHuman(c.who) && c.emo && c.emo !== 'calm' && !['run', 'walk', 'chase'].includes(c.act ?? '') && !c.veh);
      if (sp && !sp.veh) h.cam = 'talk'; else if (em && r() < .7 && prevCam !== 'face') h.cam = 'face'; }
    if (!h.cam || !(CAMS as readonly string[]).includes(h.cam)) {
      const moving = h.cast!.find(c => ['walk', 'run', 'chase'].includes(c.act ?? ''));
      const opts: Cam[] = /kerasukan|pusing|berputar/.test(s) ? ['spin'] : moving ? ['track', 'pov', 'drift'] : /mengintip|mengawasi|diawasi|memperhatikan/.test(s) ? ['peek'] : /pohon|beringin|tinggi|menjulang/.test(s) ? ['rise', 'creep'] : /bulan|langit|malam itu|tengah malam/.test(s) ? ['tilt-down', 'creep'] : /tanah|kubur|makam|bawah/.test(s) ? ['low', 'creep'] : h.chapter ? ['pull', 'drift'] : h.look === 'cctv' ? ['still', 'handheld'] : h.look === 'old' ? ['drift', 'pull', 'orbit'] : /takut|ngeri|tegang|panik|gemetar/.test(s) ? ['handheld', 'dutch', 'shake'] : ['creep', 'orbit', 'dutch', 'vertigo', 'handheld', 'drift', 'pull', 'whip'];
      const c = opts.filter(o => o !== prevCam); h.cam = (c.length ? c : opts)[Math.floor(r() * (c.length || opts.length))]; }
    prevCam = h.cam; prevSet = set; prevLook = h.look!;
    if (i === 0) { h.cam = h.cam === 'track' ? 'track' : 'creep'; if (!h.fx!.includes('fog')) h.fx!.push('fog'); }
  });
  // --- transisi (urutan dasar berbeda tiap video)
  const HSEQ: HTrans[] = ['black', 'flicker', 'smoke', 'black', 'cut', 'blink', 'black', 'smoke']; const hOff = once('h:trans', [0, 1, 2, 3, 4, 5, 6, 7], r);
  S.forEach((sc, i) => { const h = sc.horror!; const nx = S[i + 1]?.horror; if (!nx || h.trans) return;
    const t: HTrans = nx.chapter ? (nx.chapterFx === 'type' ? 'flicker' : 'smoke') : h.scare != null ? 'flash' : nx.look === 'cctv' || h.look === 'cctv' ? (i % 2 ? 'tv' : 'glitch') : nx.fx?.includes('lightning') ? 'flash' : /(mata|tertidur|terbangun|mimpi|pingsan|terpejam|kedip)/i.test(sc.text ?? '') ? 'blink' : HSEQ[(i + hOff) % HSEQ.length];
    h.trans = t; });
  plan.sfx = horrorCues(plan as any);
  return plan;
}
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export { CAMS };
