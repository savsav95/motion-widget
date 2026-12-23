/**
 * Cerita Kesehatan — sutradara otomatis. Membaca tiap kalimat lalu mengisi `scene.health`:
 * kebiasaan (rokok, gula, alkohol, gorengan, begadang…) → tokoh berkegiatan + zat; organ yang disebut → tembus pandang
 * tepat saat kata organ diucapkan, zat mengalir ke organ, keadaan organ (kerja keras/rusak/tersumbat/sembuh…);
 * kata mikro → menyelam ke dunia mikro; angka/daftar/boleh-jangan/tanya → papan info; banding → sehat vs sakit.
 * Tokoh, latar, dan keadaan tembus pandang bersambung antar kalimat. Isian Gemini dipakai bila valid.
 */
import { once } from '../variety';
import { HealthSpec, HCastH, HPropH, XraySpec, layoutOf, organOf } from './index';
import { HLOOKS, HLook } from './kit';
import { OState, ORGAN_LABEL } from './body';
import { PROPS, PROP_SYN } from './props';
import { setFor, SETS } from './sets';
import { findNumbers, OF_RE } from '../edfit';
import { phraseOnset } from '../wordsync';

type R = () => number;
interface SceneL { start: number; end: number; text?: string; health?: HealthSpec; bg?: any; actors?: any[] }
interface PlanL { scenes: SceneL[]; duration: number; voOffset?: number; title?: string; outro?: string; hSub?: string; hLook?: string; music?: string }
const nrm = (s: string) => ' ' + s.toLowerCase().replace(/[“”"'’]/g, '').replace(/\s+/g, ' ') + ' ';

// ---------------------------------------------------------------- kebiasaan → kegiatan, zat, latar, benda, organ, label banding
interface Habit { re: RegExp; act: string; sub: string; set: string; props: string[]; organ: string; good?: boolean; a: string; b: string; hold?: string }
const HABITS: Habit[] = [
  { re: /(rokok elektrik|vape|vaping|\bpod\b)/, act: 'vape', sub: 'vapor', set: 'kafe', props: [], organ: 'lungs', a: 'Tidak nge-vape', b: 'Pengguna vape' },
  { re: /(merokok|perokok|rokok|nikotin|asap rokok|sebatang|kretek|cerutu)/, act: 'smoke', sub: 'smoke', set: 'ruang-tamu', props: ['bungkus-rokok', 'asbak'], organ: 'lungs', a: 'Tidak merokok', b: 'Perokok' },
  { re: /(alkohol|miras|minuman keras|mabuk|bir\b|tuak|ciu)/, act: 'drink', sub: 'alcohol', set: 'kafe', props: ['bir'], organ: 'liver', a: 'Tanpa alkohol', b: 'Peminum' },
  { re: /(minuman manis|minuman bersoda|soda|teh manis|boba|es kopi susu|kopi susu|minuman kemasan|gula berlebih|terlalu manis|makanan manis|kebanyakan gula|konsumsi gula|\bgula\b|permen|cokelat|kue manis)/, act: 'drink', sub: 'sugar', set: 'warung', props: ['teh-manis', 'boba'], organ: 'pancreas', a: 'Cukup gula', b: 'Kebanyakan gula' },
  { re: /(gorengan|makanan berminyak|junk food|makanan cepat saji|fast food|lemak jenuh|kolesterol|santan|jeroan)/, act: 'eat', sub: 'fat', set: 'warung', props: ['gorengan', 'burger'], organ: 'vessel', a: 'Makan sehat', b: 'Suka gorengan' },
  { re: /(garam|terlalu asin|makanan asin|mi instan|mie instan|sodium|natrium)/, act: 'eat', sub: 'salt', set: 'ruang-makan', props: ['mie-instan', 'garam'], organ: 'kidney', a: 'Rendah garam', b: 'Suka asin' },
  { re: /(kopi|kafein|minuman berenergi|energy drink)/, act: 'drink', sub: 'caffeine', set: 'kantor', props: ['kopi'], organ: 'heart', a: 'Kopi secukupnya', b: 'Kebanyakan kopi' },
  { re: /(begadang|kurang tidur|tidur larut|insomnia|susah tidur|terjaga sampai)/, act: 'phone', sub: '', set: 'kamar-malam', props: ['jam-alarm'], organ: 'brain', a: 'Tidur cukup', b: 'Begadang' },
  { re: /(duduk (terlalu )?lama|mager|jarang bergerak|kurang gerak|rebahan seharian|malas bergerak)/, act: 'laptop', sub: 'fat', set: 'kantor', props: [], organ: 'muscle', a: 'Aktif bergerak', b: 'Kurang gerak' },
  { re: /(main (hp|ponsel|gadget)|layar (hp|ponsel)|scroll|gawai|screen time|menatap layar)/, act: 'phone', sub: '', set: 'kamar', props: [], organ: 'eye', a: 'Batasi layar', b: 'Kecanduan layar' },
  { re: /(polusi|asap kendaraan|knalpot|udara kotor|kabut asap)/, act: 'cough', sub: 'smoke', set: 'jalan', props: ['knalpot'], organ: 'lungs', a: 'Udara bersih', b: 'Udara kotor' },
  { re: /(stres|cemas|kecemasan|tertekan|overthinking|depresi|burnout)/, act: 'stress', sub: '', set: 'kantor', props: [], organ: 'brain', a: 'Tenang', b: 'Stres' },
  { re: /(olahraga|berolahraga|jogging|lari pagi|berlari|bersepeda|senam|aktivitas fisik|jalan kaki)/, act: 'run', sub: 'oxygen', set: 'taman', props: ['botol-olahraga'], organ: 'heart', good: true, a: 'Rutin olahraga', b: 'Jarang olahraga' },
  { re: /(air putih|minum air|minum cukup|cairan tubuh|dehidrasi|kurang minum)/, act: 'drink', sub: 'water', set: 'dapur', props: ['botol-air'], organ: 'kidney', good: true, a: 'Cukup minum', b: 'Kurang minum', hold: 'gelas' },
  { re: /(sayur|buah|serat\b|makanan bergizi|gizi seimbang|vitamin)/, act: 'eat', sub: 'vitamin', set: 'ruang-makan', props: ['keranjang-buah', 'brokoli'], organ: 'intestine', good: true, a: 'Makan sayur', b: 'Jarang sayur' },
  { re: /(tidur (yang )?cukup|tidur nyenyak|istirahat cukup|tidur 7|tidur tujuh)/, act: 'sleep', sub: '', set: 'kamar', props: [], organ: 'brain', good: true, a: 'Tidur cukup', b: 'Kurang tidur' },
  { re: /(cuci tangan|mencuci tangan|kebersihan tangan)/, act: 'wash', sub: 'medicine', set: 'kamar-mandi', props: ['sabun'], organ: 'skin', good: true, a: 'Cuci tangan', b: 'Tangan kotor' },
  { re: /(sikat gigi|menyikat gigi|gosok gigi)/, act: 'brush', sub: 'medicine', set: 'kamar-mandi', props: ['pasta-gigi'], organ: 'teeth', good: true, a: 'Rajin sikat gigi', b: 'Malas sikat gigi' },
  { re: /(flu|pilek|batuk|bersin|virus|covid|influenza|tertular|menular)/, act: 'cough', sub: 'virus', set: 'ruang-tamu', props: ['masker'], organ: 'lungs', a: 'Sehat', b: 'Tertular' },
  { re: /(meditasi|yoga|napas dalam|pernapasan dalam|relaksasi)/, act: 'meditate', sub: '', set: 'taman', props: ['matras-yoga'], organ: 'brain', good: true, a: 'Rileks', b: 'Tegang' },
];
// ---------------------------------------------------------------- organ
const ORGAN_RULES: [RegExp, string][] = [
  [/(jantung|serangan jantung|kardiovaskular|detak|denyut|\bdada)/, 'heart'], [/(paru|pernapasan|bernapas|sesak napas|napas|asma|bronkitis|tbc)/, 'lungs'], [/(otak|stroke|pikun|demensia|alzheimer|konsentrasi|daya ingat|ingatan|memori|fokus|saraf|endorfin)/, 'brain'],
  [/( hati (?!-)| liver| lever|sirosis|hepatitis|perlemakan hati)/, 'liver'], [/(ginjal|cuci darah|batu ginjal)/, 'kidney'], [/(lambung|maag|asam lambung|gerd|perut perih|tukak)/, 'stomach'], [/(usus|pencernaan|sembelit|diare|bab\b|wasir)/, 'intestine'],
  [/(pembuluh darah|tekanan darah|darah tinggi|hipertensi|kolesterol|plak|arteri|aterosklerosis|peredaran darah)/, 'vessel'], [/(pankreas|insulin|gula darah|diabetes|kencing manis)/, 'pancreas'], [/(gigi|gusi|karies|berlubang)/, 'teeth'],
  [/(\bmata\b|penglihatan|rabun|minus|katarak)/, 'eye'], [/(tulang|osteoporosis|keropos|kalsium)/, 'bone'], [/(sendi|asam urat|lutut|rematik|encok)/, 'joint'], [/(kulit|keriput|jerawat|penuaan dini|kusam)/, 'skin'], [/(otot(?! mata)|pegal|kram)/, 'muscle'],
  [/(tenggorokan|radang tenggorokan|kanker mulut|pita suara)/, 'throat'], [/(janin|kehamilan|ibu hamil|rahim)/, 'uterus'], [/(tiroid|gondok)/, 'thyroid'], [/(tulang belakang|punggung|postur)/, 'spine'],
];
const STATE_RULES: [RegExp, OState][] = [
  [/(sembuh|pulih|memulihkan|memperbaiki|regenerasi|membaik|kembali normal|berangsur normal)/, 'heal'], [/(pecah|memecahkan|pendarahan|perdarahan)/, 'damage'], [/(tekanan darah|gula darah|kolesterol)( \w+)? (turun|menurun|normal|stabil|terkendali)/, 'heal'], [/(tersumbat|menyumbat|penyumbatan|plak|menyempit|penyempitan|aterosklerosis|pengerasan pembuluh)/, 'block'],
  [/(batu ginjal|batu empedu|endapan|kristal)/, 'stone'], [/(perlemakan|berlemak|lemak menumpuk|penumpukan lemak|obesitas)/, 'fat'], [/(tar|menghitam|hitam|jelaga)/, 'smoke'],
  [/(radang|meradang|peradangan|iritasi|perih|bengkak)/, 'inflame'], [/(infeksi|terinfeksi|kuman|bakteri|virus|tertular)/, 'infect'], [/(gula darah|kadar gula|diabetes|kencing manis)/, 'sugar'],
  [/(keropos|rapuh|melemah|lemah|menurun|berkurang|turun drastis)/, 'weak'], [/(menyusut|mengecil|mengerut)/, 'shrink'],
  [/(kerja (lebih )?keras|bekerja (lebih )?keras|berdetak (lebih )?cepat|berdebar|memompa|terbebani|kelelahan|dipaksa|lebih berat|tekanan)/, 'strain'],
  [/(rusak|merusak|kerusakan|luka|terluka|melukai|mengeras|kanker|gagal|mati|cedera|sobek|serangan|berbahaya|penyakit|sakit|mengancam|kabur|memanjang|berlubang|mengikis|patah|rapuh)/, 'damage'],
  [/(lebih kuat|menguatkan|memperkuat|kuat|sehat|bugar|lancar|meningkat|optimal|terjaga|segar|terlindungi|melindungi)/, 'strong'],
];
// ---------------------------------------------------------------- dunia mikro
const MICRO_RULES: [RegExp, string][] = [
  [/(vaksin|imunisasi)/, 'vaccine'], [/(sel darah putih|sistem imun|kekebalan|imunitas|antibodi|daya tahan tubuh)/, 'immune'], [/(plak|menyumbat pembuluh|aterosklerosis|kolesterol menumpuk)/, 'plaque'],
  [/(alveol|kantung udara|kantong udara)/, 'tar'], [/(sel kanker|kanker|tumor)/, 'cancer'], [/(virus (berkembang|memperbanyak|menyebar)|menginfeksi sel|menggandakan diri)/, 'virus'], [/(obat (bekerja|melawan|masuk)|antibiotik)/, 'medicine'],
  [/(kalsium|kepadatan tulang)/, 'calcium'], [/(asam lambung)/, 'acid'], [/(bakteri baik|probiotik|mikrobiota|flora usus)/, 'goodbac'], [/(sel hati|merusak hati|perlemakan hati)/, 'alcohol'],
  [/(sel saraf|neuron|sinyal otak|sambungan saraf)/, 'fire'], [/(sel lemak|lemak menumpuk|penumpukan lemak)/, 'fatgrow'], [/(gigi berlubang|karies|bakteri di mulut|lapisan email|email gigi)/, 'cavity'], [/(dehidrasi|kekurangan cairan)/, 'dehydrate'], [/(gula darah|kadar gula)/, 'sugar'], [/(anemia|sel darah merah|hemoglobin|darah membawa)/, 'flow'], [/(oksigen|sirkulasi)/, 'oxygen'],
];
// ---------------------------------------------------------------- kegiatan dari kalimat
const ACT_RULES: [RegExp, string][] = [
  [/(pingsan|tak sadarkan diri|ambruk|kolaps)/, 'faint'], [/(batuk)/, 'cough'], [/(bersin)/, 'sneeze'], [/(pusing|vertigo|kepala berputar|sakit kepala)/, 'dizzy'], [/(demam|panas tinggi|meriang)/, 'fever'],
  [/(nyeri|sakit|perih|kesakitan|nyeri dada|sesak)/, 'pain'], [/(lelah|capek|letih|lemas|lesu|ngantuk)/, 'tired'], [/(menguap)/, 'yawn'], [/(stres|cemas|panik|tertekan)/, 'stress'], [/(menangis|sedih)/, 'cry'],
  [/(bahagia|senang|gembira|semangat|berhasil|lebih sehat|bugar)/, 'cheer'], [/(menimbang|berat badan|timbangan)/, 'weigh'], [/(mengukur|tensi|cek tekanan|memeriksa)/, 'measure'], [/(minum obat|meminum obat|pil|tablet)/, 'pill'],
  [/(disuntik|suntik|vaksin)/, 'inject'], [/(berdoa|bersyukur)/, 'pray'], [/(gerah|kepanasan|berkeringat)/, 'hot'], [/(kedinginan|menggigil)/, 'cold'], [/(gatal|menggaruk)/, 'scratch'],
  [/(mengangkat|angkat beban|gym)/, 'lift'], [/(peregangan|stretching)/, 'stretch'], [/(melompat|lompat)/, 'jump'], [/(berjalan|jalan kaki)/, 'walk'], [/(tidur)/, 'sleep'], [/(menelepon)/, 'phone'],
  [/(makan|mengunyah|menyantap|sarapan)/, 'eat'], [/(minum|meneguk)/, 'drink'], [/(bekerja|kantor|laptop)/, 'laptop'], [/(duduk)/, 'sit'], [/(menghirup|tarik napas|bernapas)/, 'breathe'], [/(jempol|keren|mantap)/, 'thumbs'],
];
const NEG_RE = /(bahaya|berbahaya|rusak|merusak|risiko|penyakit|kanker|mati|kematian|meninggal|serangan|gagal|buruk|racun|beracun|mengancam|menyebabkan|memicu|sakit|luka|radang|kronis|fatal)/;
const POS_RE = /(sehat|menyehatkan|baik untuk|bermanfaat|manfaat|menguatkan|melindungi|memperbaiki|pulih|sembuh|bugar|segar|mencegah|menurunkan risiko|membantu|kuat)/;
const STOP_RE = /(berhenti|hindari|menghindari|jangan|kurangi|mengurangi|batasi|membatasi|stop|tinggalkan)/;
const MAIN_RULES: [RegExp, string][] = [[/(ibu hamil|kehamilan|janin)/, 'pregnant'], [/(lansia|orang tua|kakek|usia lanjut)/, 'elder'], [/(nenek)/, 'granny'], [/(balita|bayi)/, 'baby'], [/(anak perempuan)/, 'girl'], [/(anak-anak|\banak\b(?! muda))/, 'boy'], [/(remaja|pelajar|siswa|mahasiswa|anak muda|gen z)/, 'teen'], [/(karyawan|pekerja kantor|orang kantoran|kantor)/, 'office'], [/(\bburuh\b|\bpekerja\b)/, 'worker'], [/(atlet|pelari)/, 'athlete'], [/(obesitas|kegemukan|kelebihan berat)/, 'fat'], [/(wanita|perempuan|ibu-ibu|\bibu\b)/, 'hijab']];
const DOC_RE = /(dokter|ahli|pakar|tenaga medis|perawat|bidan|psikolog|konselor|who\b|kemenkes|penelitian|studi|riset|ilmuwan)/;
// gerak yang disebut jelas di kalimat menang atas gerak kebiasaan
const STRONG_ACTS: [RegExp, string][] = [
  [/(memegang(i)? dada|mencengkeram dada|dadanya sesak)/, 'clutch'], [/(sulit berjalan|sempoyongan|terhuyung|limbung|berjalan lurus)/, 'stagger'], [/(sulit tidur|susah tidur|tidak bisa tidur|tak bisa tidur|gelisah di tempat tidur|terjaga semalaman)/, 'insomnia'],
  [/(menangis)/, 'cry'], [/(sedih|murung|merasa kosong|kosong,|putus asa|kehilangan semangat|hampa)/, 'sad'], [/(cemas|panik|gelisah|khawatir|tertekan)/, 'stress'], [/(pusing|vertigo|sakit kepala)/, 'dizzy'],
  [/(batuk)/, 'cough'], [/(bersin)/, 'sneeze'], [/(demam|meriang)/, 'fever'], [/(merasa (nyeri|sakit|ngilu)|terasa (nyeri|sakit|ngilu)|nyeri di|sakit di|kesakitan|ngilu|linu)/, 'pain'],
  [/(senam|aerobik)/, 'senam'], [/(berjalan kaki|jalan kaki|jalan pagi)/, 'walk'], [/(lari pagi|berlari|jogging|\blari\b)/, 'run'], [/(lihat(lah)? (benda )?(yang )?(jauh|sejauh)|memandang jauh|melihat jauh|melihat ke kejauhan)/, 'look'],
];
// interaksi tenaga kesehatan ↔ pasien: [pola, gerak pelaku, gerak pasien]
const CARE: [RegExp, string, string][] = [
  [/(stetoskop|mendengarkan (detak )?jantung)/, 'stetho', 'sit'], [/(mengukur tensi|mengukur tekanan darah|cek tekanan darah|memeriksa tekanan darah|\btensi)/, 'tensi', 'sit'],
  [/(\busg\b|periksa(kan)? kandungan|memeriksa kandungan|cek kandungan)/, 'usg', 'idle'], [/(dokter gigi|memeriksa gigi|periksa(kan)? gigi)/, 'dentist', 'ahh'],
  [/(menyuntik|disuntik|diimunisasi|disuntikkan)/, 'syringe', 'sit'], [/(memberi(kan)? (obat|vitamin|pil|tablet|suplemen)|meresepkan|memberi(kan)? resep|diberi (obat|vitamin))/, 'give', 'receive'], [/(memeluk|menenangkan|menghibur|mendampingi|menemani)/, 'comfort', 'sad'],
  [/(psikolog|konselor|konsultasi|berkonsultasi|terapis)/, 'talk', 'sit'], [/(dokter|bidan|perawat).{0,30}(memeriksa|periksa)|(memeriksa|periksa)(kan)? .{0,25}(dokter|bidan)|diperiksa/, 'stetho', 'sit'],
];
const MIND_RULES: [RegExp, string][] = [
  [/(bercerita|curhat|berbicara dengan|berbicara kepada|mengobrol|ngobrol|berbagi cerita|berbagi perasaan)/, 'talk'], [/(pikiran(nya)? (terus )?(berputar|kacau|penuh|ruwet)|overthinking|memikirkan|cemas|khawatir|gelisah)/, 'tangle'],
  [/(sedih|kosong|murung|depresi|putus asa|kehilangan semangat|hampa)/, 'rain'], [/((?<!angkat |mengangkat )beban(?! (berat|olahraga|latihan|\d))|tertekan|terbebani|tekanan hidup|tumpukan pekerjaan)/, 'weight'],
  [/(meringankan|lega|tenang|suasana hati membaik|rileks|endorfin|bahagia)/, 'calm'], [/(punya ide|menemukan solusi|menyadari)/, 'idea'],
];
// organ beraksi: aksi organ dari kalimat (urutan = prioritas)
const OACT: [RegExp, string][] = [
  [/(sembuh|pulih|membaik|memperbaiki|regenerasi|kembali normal|berangsur normal)/, 'heal'], [/(serangan jantung|gagal jantung|henti jantung|stroke)/, 'hurt'],
  [/(rokok|merokok|asap|\btar\b|nikotin|vape|polusi|knalpot)/, 'cough'], [/(tersumbat|menyumbat|penyumbatan|plak|kolesterol|lemak|gorengan|menyempit|berminyak|santan|jeroan)/, 'block'],
  [/(\bgula|manis|diabetes|soda|boba|permen)/, 'sugar'], [/(garam|asin|tekanan darah|hipertensi|darah tinggi|tensi|natrium)/, 'pressure'], [/(dokter|diperiksa|memeriksa|periksa|cek kesehatan|check.?up|skrining)/, 'check'],
  [/(angkat beban|lebih kuat|semakin kuat|memperkuat|menguatkan|\botot)/, 'lift'], [/(olahraga|berolahraga|\blari\b|berlari|jogging|bersepeda|senam|jalan kaki|aktif bergerak|aktivitas fisik)/, 'run'],
  [/(begadang|kurang tidur|lelah|capek|kelelahan|lemas|letih|lesu)/, 'tired'], [/(tidur|istirahat)/, 'sleep'], [/(air putih|minum air|cairan tubuh|dehidrasi|kurang minum)/, 'drink'],
  [/(sayur|buah|serat\b|makanan sehat|bergizi|gizi seimbang|vitamin|\bikan\b|kacang|oat)/, 'eat'], [/(virus|kuman|bakteri|infeksi|menular)/, 'fight'], [/(imun|kekebalan|vaksin|melindungi|perlindungan|terlindungi|antibodi)/, 'shield'],
  [/(stres|cemas|marah|tertekan|panik|emosi|khawatir)/, 'stress'], [/(alkohol|mabuk|miras|pusing|vertigo)/, 'dizzy'],
  [/(kopi|kafein|berdebar|berdetak|detak|denyut|kerja (lebih )?keras|bekerja (lebih )?keras|memompa|terbebani|jantung bekerja)/, 'pump'], [/(meditasi|napas dalam|rileks|tenang|yoga|relaksasi)/, 'meditate'],
  [/(rusak|merusak|kerusakan|luka|nyeri|sakit|kanker|mati|meninggal|cedera|bahaya|berbahaya|mengancam)/, 'hurt'], [/(bahagia|senang|tertawa|sehat|bugar|semangat|hebat)/, 'happy'],
];
function organAct(s: string, raw: string, stop: boolean, organ: string): string {
  if (OACT[0][0].test(s)) return 'heal';
  if (stop && /(hindari|jauhi|kurangi|batasi|jangan|stop|berhenti|tinggalkan)/.test(s) && OACT.slice(2, 6).some(([re]) => re.test(s))) return 'refuse';
  if (/\?\s*$/.test(raw.trim())) return 'think';
  return firstMatch(OACT.slice(1), s) ?? (organ === 'heart' ? 'pump' : 'idle');
}
// dua organ dalam satu kalimat → hubungan (urutan = prioritas)
const REL_RULES: [RegExp, string][] = [
  [/(bekerja sama|kerja sama|bersama-sama|kompak|satu tim|saling (membantu|bekerja|mendukung))/, 'team'],
  [/(membantu|menolong|melindungi|merawat|memperbaiki|mendukung|meringankan)/, 'help'],
  [/(menyalahkan|gara-gara|protes|mengeluh)/, 'blame'],
  [/(sinyal|pesan|memberi tahu|memerintah|berkomunikasi|berbicara|mengobrol|perintah)/, 'talk'],
  [/(memompa|mengalirkan|mengirim|membawa|menyalurkan|memasok|menyuplai|mengantar|menyerahkan|memberi(kan)? (darah|oksigen|nutrisi|gizi|insulin))|(oksigen|darah|nutrisi|insulin|hormon)\s.{0,25}\b(ke|menuju)\b/, 'pass'],
  [/(merusak|membebani|menyerang|memicu|menyebabkan|berujung|berdampak|ikut (rusak|sakit|terganggu|lelah)|akibatnya|menjalar|menular ke|merembet|mengganggu)/, 'chain'],
];
const MOOD_HATI = /(suasana hati|sakit hati|patah hati|hati-hati|berhati|rendah hati|isi hati|dalam hati|hatinya)/g;
const INTER_A = new Set(['stetho', 'tensi', 'syringe', 'give', 'usg', 'dentist', 'comfort', 'push']);
const LIE_A = new Set(['sleep', 'insomnia', 'stretcher']);
const OF2 = /(\S+)\s+dari\s+(\S+)\s+(\w+)/;

function titleFrom(plan: PlanL): string {
  const first = (plan.scenes[0]?.text ?? '').replace(/[.!?…]+$/, '').trim(); if (first && first.split(/\s+/).length <= 6) return first.toUpperCase();
  const all = nrm(plan.scenes.map(s => s.text ?? '').join(' ')); const h = HABITS.find(x => x.re.test(all)); if (h) { const m = all.match(h.re); if (m) return ('Bahaya ' + m[0].trim()).toUpperCase(); }
  const o = ORGAN_RULES.find(([re]) => re.test(all)); return o ? ('Rahasia ' + (ORGAN_LABEL[o[1]] ?? 'tubuh').toLowerCase()).toUpperCase() : 'HIDUP SEHAT';
}
const WN: Record<string, number> = { satu: 1, se: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, seratus: 100, seribu: 1000 };
const numW = (w: string): number | undefined => WN[w.toLowerCase()] ?? findNumbers(w)[0]?.value ?? findNumbers(w + ' ')[0]?.value;
const firstMatch = <T>(rules: [RegExp, T][], s: string) => rules.find(([re]) => re.test(s))?.[1];
const shortItem = (s: string, n: number) => { const w = s.replace(/^\s*(dan|serta|atau|lalu|kemudian|yaitu|seperti|pertama|kedua|ketiga|keempat|terakhir)\b,?\s*/i, '').trim().split(/\s+/).slice(0, n).join(' '); return w.charAt(0).toUpperCase() + w.slice(1); };

export function enlivenHealth(plan: PlanL, r: R = Math.random): PlanL {
  const S = plan.scenes; if (!S.length) return plan;
  if (!plan.title) plan.title = titleFrom(plan);
  const whole = nrm(S.map(s => s.text ?? '').join(' ') + ' ' + (plan.title ?? ''));
  plan.hLook = 'toon'; // satu tampilan saja (organ kartun berwarna)
  const base = plan.hLook as HLook;
  plan.music = plan.music || (NEG_RE.test(whole) && !POS_RE.test(whole) ? 'tense' : 'calm');
  let topic = HABITS.find(h => h.re.test(nrm(plan.title ?? ''))) ?? HABITS.find(h => h.re.test(whole));
  const FEM = /\b(rina|sari|dewi|siti|ani|ayu|putri|nisa|lina|maya|fitri|indah|wati|tari|rani|dina|mega|ratna|yuni|lestari|citra|intan|nia|tika|dian|wulan|lia|mira|sinta|santi|susi|ika|novi|desi|rika|vina|anisa|aisyah|zahra|salsa|nabila|bunga|nurul|rahma|yanti|eva|tina|lisa|ijah|dinda|nayla|keisha|kirana|alya|laras|amel|tasya|mbak|bu|nenek|ibu)\b/;
  const MAS = /\b(andi|budi|joko|agus|rudi|dedi|eko|hendra|bambang|tono|anton|rizky|fajar|dimas|bayu|arif|yoga|reza|adi|doni|raka|darto|pak|mas|kakek)\b/;
  // tokoh utama per bagian cerita: naskah panjang bisa berisi beberapa tokoh (Budi, Bu Ani, Nenek Ijah…)
  const mainFor = (txt: string): string => { const t = nrm(txt); const names = (txt.match(/\b[A-Z][a-z]{2,}\b/g) ?? []).map(w => w.toLowerCase()); const first = names.find(w => FEM.test(w) || MAS.test(w)); const capsBu = /\b([Bb]u|[Ii]bu)\s+[A-Z]/.test(txt);
    let m = firstMatch(MAIN_RULES, t) ?? (first ? (FEM.test(first) ? (capsBu || r() < .5 ? 'hijab' : 'woman') : 'man') : (FEM.test(t) && !MAS.test(t) ? 'woman' : r() < .3 ? 'woman' : 'man'));
    if (first && FEM.test(first) && m === 'boy') m = 'girl';
    if (first && FEM.test(first) && ['man', 'worker', 'office', 'athlete', 'teen', 'fat'].includes(m)) m = capsBu ? 'hijab' : 'woman';
    if (/\bhamil\b/.test(t) && (FEM.test(t) || m === 'woman' || m === 'hijab')) m = 'pregnant'; return m; };
  const PERSON = /\b(?:(?:Pak|Bu|Ibu|Nenek|Kakek|Mbak|Mas|Bapak)\s+)?([A-Z][a-z]{2,})\b/g;
  const whoKey = (txt: string) => [...txt.matchAll(PERSON)].map(m => m[1].toLowerCase()).find(w => (FEM.test(w) || MAS.test(w)) && !/^(pak|bu|ibu|mas|mbak|bapak)$/.test(w));
  const cuts: number[] = [0]; let curKey = whoKey(S[0]?.text ?? '') ?? whoKey(S[1]?.text ?? '');
  S.forEach((x, k) => { if (k < 2) return; const tx = x.text ?? ''; const key = whoKey(tx); const lead = nrm(tx).split(' ').slice(0, 3).join(' ');
    const ws = tx.split(/\s+/); const isTitle = ws.length <= 7 && ws.filter(w => /^[A-Z0-9]/.test(w)).length / ws.length >= .6 && k + 1 < S.length && !key;
    if ((key && key !== curKey) || (!key && firstMatch(MAIN_RULES, lead)) || isTitle) { if (k - cuts[cuts.length - 1] >= 2) cuts.push(k); if (key) curKey = key; else if (isTitle) curKey = undefined; } });
  const segMain: string[] = []; cuts.forEach((a, c) => { const b = cuts[c + 1] ?? S.length; const m = mainFor(S.slice(a, b).map(x => x.text ?? '').join(' ')); for (let k = a; k < b; k++) segMain[k] = m; });
  let main = segMain[0] ?? mainFor(S.map(x => x.text ?? '').join(' '));
  const topicSet = topic?.set ?? setFor(whole) ?? 'ruang-tamu';
  // naskah yang membahas satu organ → organ itu jadi tokoh utama (organ beraksi) di hampir semua adegan
  const orgCount: Record<string, number> = {}; S.forEach(x => { const t = nrm(x.text ?? ''); for (const [re, o] of ORGAN_RULES) if (re.test(t)) orgCount[o] = (orgCount[o] ?? 0) + 1; });
  const tOrg = firstMatch(ORGAN_RULES, nrm(plan.title ?? '')) ?? Object.entries(orgCount).sort((a, b) => b[1] - a[1]).find(([, n]) => n >= Math.max(2, S.length * .3))?.[0];
  const heroOrg = tOrg === 'vessel' ? 'heart' : tOrg;
  let prevSet = topicSet, prevX: XraySpec | undefined, prevLay = '', lastWord = -9, lastInfo = -9, lastMicro = -9, lastStory = ''; const camCycle = ['push', 'pan', 'orbit', 'rise', 'push', 'still'];
  S.forEach((sc, i) => {
    main = segMain[i] ?? main;
    if (i > 0 && cuts.includes(i)) { const seg = nrm(S.slice(i, cuts[cuts.indexOf(i) + 1] ?? S.length).map(x => x.text ?? '').join(' ')); topic = HABITS.find(x => x.re.test(seg)); prevSet = topic?.set ?? setFor(seg) ?? 'ruang-tamu'; prevX = undefined; }
    const s = nrm(sc.text ?? '').replace(MOOD_HATI, m => m.replace(/hati/g, 'h_ti')); const raw = sc.text ?? ''; const h: HealthSpec = sc.health ?? {}; sc.health = h; sc.bg = 'plain'; sc.actors = []; const dur = sc.end - sc.start;
    const hb = HABITS.find(x => { const m = s.match(x.re); if (!m) return false; if (x.good && /(malas|jarang|tidak|tak|lupa|kurang|enggan)\s+$/.test(s.slice(Math.max(0, m.index! - 12), m.index))) return false; return true; }); const habit = hb ?? (/(ini|itu|kebiasaan|tersebut)/.test(s) ? topic : undefined);
    const orgHits = ORGAN_RULES.map(([re, o]) => { const m = s.match(re); return m ? [m.index!, o] as [number, string] : null; }).filter(Boolean).sort((a, b) => a![0] - b![0]).map(x => x![1]).filter((o, k, a) => a.indexOf(o) === k);
    const orgPos = ORGAN_RULES.map(([re, o]) => { const m = s.match(re); return m ? [m.index!, o, m[0]] as [number, string, string] : null; }).filter(Boolean) as [number, string, string][];
    const atOrg = ORGAN_RULES.map(([re, o]) => [...s.matchAll(new RegExp(re.source, 'g'))].map(m => [m.index!, o] as [number, string])).flat().find(([ix]) => /(\bdi|di dalam|\bke|\bpada)\s+$/.test(s.slice(Math.max(0, ix - 10), ix)) && ix > 3);
    if (atOrg && orgHits[0] !== atOrg[1] && !/^\s*di\b/.test(s)) { orgHits.splice(orgHits.indexOf(atOrg[1]), 1); orgHits.unshift(atOrg[1]); }
    for (const [ix, o, w] of orgPos) if (o !== orgHits[0] && (/^(fokus|konsentrasi|saraf|endorfin|kortisol)$/.test(w.trim()) || orgHits[0] === 'uterus') && ix >= 0) { const k = orgHits.indexOf(o); if (k > 0) orgHits.splice(k, 1); }
    const organ = organOf(h.xray?.organ) ?? orgHits[0];
    const stM = STATE_RULES.map(([re, st]) => { const m = s.match(re); return m ? [m.index!, st] as [number, OState] : null; }).filter(Boolean) as [number, OState][];
    let state = firstMatch(STATE_RULES, s); if (/(hingga|sampai|akhirnya|lama-lama|lama kelamaan|lama-kelamaan)/.test(s) && stM.length > 1 && state !== 'heal') state = stM.sort((a, b) => b[0] - a[0])[0][1];
    if (state === 'strain' && /(lebih kuat|semakin kuat|makin kuat|lebih sehat|lebih efisien)/.test(s) && !NEG_RE.test(s)) state = 'strong';
    const strong = firstMatch(STRONG_ACTS, s); const care = CARE.find(([re]) => re.test(s)); const mind = firstMatch(MIND_RULES, s);
    const stretch = /(ambulans|dilarikan ke rumah sakit|dibawa(nya)? ke rumah sakit|membawa(nya)? ke rumah sakit|\bigd\b|\bugd\b)/.test(s);
    let micro = firstMatch(MICRO_RULES, s); if (micro === 'immune' && /(kalah|melemah|lemah|turun|menurun)/.test(s)) micro = 'virus'; if (micro === 'fire' && /(melemah|lemah|lambat|sulit|lelah|kurang tidur|redup)/.test(s)) micro = 'dim'; const nums = findNumbers(raw).filter(n => !(n.word && !n.unit && n.value <= 10)).filter(n => !(/(usia|umur|berusia)/.test(s) && (n.unit === 'tahun' || !n.unit))); const neg = NEG_RE.test(s), pos = POS_RE.test(s), stop = STOP_RE.test(s);
    // ---------- tata letak
    // isian Gemini yang lemah kalah oleh pembacaan naskah yang jelas (pemeriksaan, tandu, gerak kuat)
    if ((care || stretch || strong) && h.layout !== 'info' && h.layout !== 'micro') { const weak = !h.cast?.length || h.cast.every(c => !c.act || c.act === 'idle' || c.act === 'talk' || c.act === 'measure'); if (weak) { h.cast = undefined; if (h.layout === 'duo' || h.layout === 'organ') { h.layout = undefined; h.duo = undefined; h.organ = undefined; } if (care || stretch) h.xray = undefined; } }
    let lay = h.layout ?? (h.info ? 'info' : undefined);
    if (!lay) {
      const isQ = /\?\s*$/.test(raw.trim()); const many = raw.split(/,|;|\bdan\b/).length >= 3;
      const isList = many && /(yaitu|antara lain|seperti|caranya|tips|cara|langkah|pertama|beberapa|berikut|gejala|tanda-tanda|tandanya|cirinya|ciri-ciri)/.test(s); const rule = /\b(aturan|rumus|prinsip)\b/.test(s) && nums.length > 0;
      const of2 = OF2.exec(raw); const ofW = of2 && numW(of2[1]) && numW(of2[2]) && numW(of2[2])! > numW(of2[1])! ? of2 : null;
      const isDoDont = stop && /(perbanyak|sebaiknya|lakukan|ganti|pilih|lebih baik)/.test(s);
      const durs = raw.match(/\b(\d+|dua|tiga|lima|sepuluh|dua puluh)\s+(menit|jam|hari|minggu|bulan|tahun)\b/gi) ?? [];
      if (i > 0 && (care || stretch)) lay = 'body';
      else if (i > 0 && rule) lay = 'info:tip';
      else if (i > 0 && ofW && !organ) lay = 'info:number';
      else if (i > 0 && durs.length >= 2) lay = 'info:timeline';
      else if (i > 0 && isDoDont) lay = 'info:dodont';
      else if (i > 0 && isList) lay = /(langkah|pertama|lalu|kemudian)/.test(s) ? 'info:steps' : 'info:check';
      else if ((nums.length || OF_RE.test(raw)) && !strong && i - lastInfo > 1 && !(hb && !/(persen|%|juta|ribu|dari)/.test(s)) && !(organ && habit && !OF_RE.test(raw))) lay = /(kali lipat|kali lebih|x lebih)/.test(s) ? 'info:compare' : 'info:number';
      else if (isQ && i > 0 && i < S.length - 1 && !organ) lay = 'info:question';
      else if (micro && ['immune', 'vaccine', 'virus', 'cancer', 'goodbac', 'plaque'].includes(micro) && !organ && (i - lastMicro > 1 || micro !== lastStory)) lay = 'micro';
      else if (micro && !habit && i - lastMicro > 1 && (/(di dalam|dalam tubuh|sel|tingkat sel|mikroskop)/.test(s) || ['immune', 'vaccine', 'virus', 'cancer', 'goodbac', 'fire', 'calcium'].includes(micro) || !organ)) lay = 'micro';
      else if (micro && prevX && prevX.organ === organ && i - lastMicro > 2 && !care && !strong) lay = 'micro';
      else if (organ && habit && /(dibanding|daripada|sementara|berbeda dengan|bukan perokok|tidak merokok)/.test(s)) lay = 'duo';
      else if (organ && !habit && !prevX && /\b(organ|bentuknya|terletak|berfungsi|fungsinya)\b/.test(s)) lay = 'organ';
      else lay = 'body';
    }
    if (lay.startsWith('info')) { const kind = lay.split(':')[1] ?? h.info?.kind ?? 'tip'; lay = 'info'; lastInfo = i;
      if (!h.info) { const info: any = { kind };
        if (kind === 'number' || kind === 'compare') { const n = nums[0] ?? findNumbers(raw)[0]; const unit = n?.unit === 'persen' ? '%' : n?.unit ?? ''; const of = OF_RE.exec(raw) ?? (() => { const m = OF2.exec(raw); return m && numW(m[1]) && numW(m[2]) ? m : null; })();
          if (kind === 'compare') { Object.assign(info, { a: habit?.a ?? 'Normal', b: habit?.b ?? 'Berisiko', va: 1, vb: n?.value ?? 2, unit: 'x', title: shortItem(raw.replace(/[.!?]+$/, ''), 6) }); }
          else if (of && numW(of[1]) && numW(of[2])) { Object.assign(info, { kind: 'of', of: [numW(of[1])!, numW(of[2])!], title: shortItem(raw.replace(/[.!?]+$/, '').replace(of[0], of[3]).trim() || raw, 7) }); }
          else { Object.assign(info, { kind: unit === '%' || of ? 'percent' : 'number', value: of ? (findNumbers(of[1])[0]?.value ?? 1) / Math.max(1, findNumbers(of[2])[0]?.value ?? 10) * 100 : n?.value ?? 0, unit: of ? '%' : unit === 'x' || unit === 'kali' ? 'x' : unit, title: shortItem(raw.replace(/[.!?]+$/, '').replace(/^[^,]{0,30},\s*/, ''), 7) });
            const ic = PROP_SYN.find(([re]) => re.test(s))?.[1]; if (ic) info.icon = ic; else if (organ) info.organ = organ; } }
        else if (kind === 'timeline') { const parts = raw.replace(/[.!?]+$/, '').split(/,|;|\bdan\b/).map(p => p.trim()).filter(Boolean); void parts; const re = /\b(\d+|dua|tiga|lima|sepuluh|dua puluh)\s+(menit|jam|hari|minggu|bulan|tahun)\b/gi; const ms = [...raw.matchAll(re)]; info.items = ms.map((m, k) => { const seg = raw.slice(m.index! + m[0].length, k + 1 < ms.length ? ms[k + 1].index : undefined).replace(/[.!?]+$/, ''); const ps = seg.split(/,|;/).map(x => x.replace(/\b(setelah|dalam|selama|lalu|dan|kemudian)\s*$/i, '').replace(/^\s*(dan|lalu|kemudian)\b/i, '').trim()).filter(x => x.split(/\s+/).length >= 2 && !/^berhenti\b/i.test(x)); return `${m[1]} ${m[2]}: ${shortItem(ps[ps.length - 1] ?? ps[0] ?? seg, 5)}`; }).slice(0, 4); info.title = 'Yang terjadi pada tubuh'; }
        else if (kind === 'dodont') { const tx = raw.replace(/[.!?]+$/, '').replace(/\bganti(?:lah|kan)?\s+(.+?)\s+dengan\s+/i, 'hindari $1, perbanyak '); const marks = [...tx.matchAll(/\b(berhenti|hindari|menghindari|jangan|kurangi|mengurangi|batasi|membatasi|tinggalkan|perbanyak|sebaiknya|lakukan|ganti dengan|ganti|pilih|lebih baik|rutin)\b/gi)]; const bad: string[] = [], good: string[] = [];
          marks.forEach((m, k) => { const seg = tx.slice(m.index! + m[0].length, k + 1 < marks.length ? marks[k + 1].index : undefined); const its = seg.split(/,|\bdan\b|\batau\b|\bserta\b/).map(x => shortItem(x, 3)).filter(x => x.length > 2); const isBad = STOP_RE.test(nrm(m[0])); for (const it of its) (isBad ? bad : good).push((isBad ? '' : m[0].toLowerCase() === 'rutin' ? 'Rutin ' : '') + it); }); info.items = good.slice(0, 3); info.no = bad.slice(0, 3); if (!info.items.length) info.items = ['Pola hidup sehat']; if (!info.no.length) info.no = [habit?.b ?? 'Kebiasaan buruk']; }
        else if (kind === 'check' || kind === 'steps') { info.items = raw.replace(/[.!?]+$/, '').replace(/^.*?(gejalanya|gejala\w*|tanda-tanda\w*|tandanya|cirinya|ciri-ciri\w*)\s*(adalah|yaitu|antara lain|:)?\s*/i, '').replace(/^.*?(yaitu|antara lain|berikut|caranya|seperti|:)\s*/i, '').split(/,|;|\bdan\b|\blalu\b|\bkemudian\b/).map(x => shortItem(x, 5)).filter(x => x.length > 2).slice(0, 4); info.title = /(gejala)/i.test(raw) ? 'Gejala' : /(tanda)/i.test(raw) ? 'Tanda-tanda' : /(ciri)/i.test(raw) ? 'Ciri-ciri' : shortItem(raw.split(/,|:|yaitu|antara lain/)[0], 5); if (info.items.length < 2) { info.kind = 'tip'; info.items = [raw.replace(/[.!?]+$/, '')]; } }
        else if (kind === 'question') { info.title = raw.trim(); }
        else if (kind === 'tip') { const ns = raw.split(/[,;]|\bdan\b/).flatMap(x => findNumbers(x).map(n => n.value)); const rm = raw.match(/\b(aturan|rumus|prinsip)\b/i); info.title = rm ? (rm[1][0].toUpperCase() + rm[1].slice(1).toLowerCase()) + (ns.length ? ' ' + ns.slice(0, 3).join('-') : '') : 'Tips'; info.items = [raw.replace(/[.!?]+$/, '')]; }
        h.info = info;
        if (['check', 'steps', 'timeline', 'dodont'].includes(info.kind)) { const all: string[] = [...(info.items ?? []), ...(info.no ?? [])]; const spoken = Math.max(1, sc.end - sc.start - .8);
          h.itemTimes = all.map((it, k) => { const w = it.replace(/^\d+\s+\w+:\s*/, '').split(/\s+/)[0] ?? ''; const fb = sc.start + .4 + spoken * .85 * k / Math.max(1, all.length - 1); const st = w.length > 2 && sc.text ? phraseOnset(info.kind === 'timeline' ? it.split(':')[0] : w, sc.text, sc.start, sc.end, fb) : fb; return Math.max(.3, st - sc.start - .1); }); } }
      if (!h.cast?.length && DOC_RE.test(s)) h.cast = [{ who: r() < .5 ? 'doctor' : 'doctor-w', act: 'point' }];
      h.trans = h.trans ?? (r() < .5 ? 'wipe' : 'pulse'); prevLay = 'info'; return; }
    if (heroOrg && (lay === 'body' || lay === 'duo') && !LIE_A.has(h.cast?.[0]?.act ?? '')) { lay = 'organ'; h.cast = undefined; h.xray = undefined; }
    // dua organ + kata hubungan → dua organ beraksi bersama
    { const ord = orgPos.slice().sort((a, b) => a[0] - b[0]).map(x => x[1]).filter((o, k, a) => a.indexOf(o) === k && o !== 'blood'); const rel = ord.length >= 2 ? firstMatch(REL_RULES, s) : undefined;
      if (rel && !h.organ?.with && (lay === 'body' || lay === 'duo' || lay === 'organ') && !care && !stretch && !LIE_A.has(h.cast?.[0]?.act ?? '')) {
        const vx = s.search(REL_RULES.find(([, r]) => r === rel)![0]); const pos2 = orgPos.filter(x => x[1] !== 'blood').sort((p, q) => p[0] - q[0]);
        const before = pos2.filter(x => x[0] < vx).map(x => x[1]), after = pos2.filter(x => x[0] > vx).map(x => x[1]);
        let [a, b] = ord; if (rel !== 'team' && before.length && after.some(o => o !== before[before.length - 1])) { a = before[before.length - 1]; b = after.find(o => o !== a)!; }
        if (rel === 'help') [a, b] = [b, a]; lay = 'organ'; h.cast = undefined; h.xray = undefined;
        const act = organAct(s, raw, !!stop, a); h.organ = { id: a, sub: habit?.sub, act: rel === 'team' ? 'happy' : act === 'think' || act === 'idle' ? (a === 'heart' ? 'pump' : 'idle') : act, with: { id: b, rel } }; } }
    h.layout = lay as any;
    if (lay === 'micro') { lastMicro = i; lastStory = micro ?? 'flow'; h.micro = h.micro ?? { story: micro ?? 'flow' }; if (i > 0 && !S[i - 1].health?.trans) S[i - 1].health!.trans = 'dive'; h.trans = h.trans ?? 'fade'; h.look = 'micro'; prevLay = 'micro'; return; }
    if (lay === 'organ') { const id = organ && organ !== heroOrg && organ !== 'vessel' && i > 0 ? organ : heroOrg ?? organ ?? 'heart';
      h.organ = h.organ ?? { id, state, sub: habit?.sub }; if (!h.organ.act) h.organ.act = organAct(s, raw, !!stop, h.organ.id);
      if (h.organ.act === 'pump' && !h.organ.state && /(kerja (lebih )?keras|terbebani|berdebar|cepat)/.test(s)) h.organ.state = 'strain';
      { const ps: HPropH[] = []; for (const [re, pid] of PROP_SYN) { if (ps.length >= 3) break; if (!re.test(s) || ps.some(p => p.id === pid) || !PROPS[pid]) continue; const tg = PROPS[pid].tag; if (tg === 'sky' || tg === 'icon' || tg === 'wall') continue; ps.push({ id: pid }); }
        if (!ps.length && habit && ['cough', 'block', 'sugar', 'pressure', 'dizzy', 'refuse'].includes(h.organ.act)) ps.push(...habit.props.slice(0, 2).map(pid => ({ id: pid })));
        if (h.organ.act === 'refuse') ps.forEach(p => p.act = 'cross'); h.props = ps.filter(p => !(h.organ!.act === 'pressure' && p.id === 'tensimeter') && !(h.organ!.act === 'check' && /stetoskop|tensimeter/.test(p.id))); }
      h.trans = h.trans ?? (prevLay === 'organ' ? (r() < .5 ? 'zoom' : 'pulse') : 'iris'); prevLay = 'organ'; return; }
    // ---------- body / duo
    const doc = DOC_RE.test(s) && !habit && !organ;
    let set = h.set ?? (stretch ? 'rs' : care && care[1] !== 'comfort' ? (/(rumah sakit|\brs\b)/.test(s) ? 'rs' : 'klinik') : doc ? 'klinik' : setFor(s) ?? ((prevLay === 'body' || prevLay === 'duo') ? prevSet : habit?.set ?? prevSet)); if (set === 'kamar' && prevSet === 'kamar-malam') set = prevSet; if (strong === 'insomnia' && !h.set) set = 'kamar-malam'; h.set = SETS[set] ? set : prevSet;
    let act = (strong === 'clutch' && /(pingsan|ambruk|kolaps|jatuh)/.test(s) ? 'collapse' : strong) ?? (habit && !(stop && !habit.good) ? habit.act : firstMatch(ACT_RULES, s)) ?? (prevX && organ ? S[i - 1].health?.cast?.[0]?.act : undefined) ?? (pos ? 'cheer' : neg ? 'pain' : 'idle');
    if (stop && habit && !habit.good && !strong) act = /(berhenti|stop|tinggalkan)/.test(s) ? 'thumbs' : 'idle';
    const fresh = !!(strong || care || stretch || mind === 'talk' || hb);
    if (act === 'drink' && hb?.sub === 'sugar' && /(permen|cokelat|kue|makan)/.test(s)) act = 'eat';
    if (organ && act === 'pain' && state === 'strain') act = 'tired';
    if (act === 'cheer' && (main === 'pregnant' || /(hamil|janin|kandungan)/.test(s))) act = 'idle';
    if (!h.cast?.length) {
      if (lay === 'duo' && !h.duo && habit) h.duo = { a: habit.a, b: habit.b };
      const cast: HCastH[] = lay === 'duo' ? [{ who: main, act: habit?.good ? habit.act : 'idle', mood: 'happy' }, { who: main, act: habit?.good ? 'sit' : habit?.act ?? act }] : [{ who: main, act, mood: pos && !neg ? 'happy' : undefined, hold: act === 'drink' ? habit?.hold : undefined, mask: /masker/.test(s) && act !== 'smoke' ? true : undefined }];
      if (care && lay === 'body') { h.props = h.props ?? []; const cf = care[1] === 'comfort'; const dw = cf ? (/(ayah|bapak|kakek|suami)/.test(s) ? 'man' : /(nenek)/.test(s) ? 'granny' : /(ibu|istri)/.test(s) ? 'hijab' : main === 'woman' || main === 'hijab' ? 'man' : 'woman') : /bidan|psikolog|konselor|terapis/.test(s) ? 'doctor-w' : /perawat/.test(s) ? 'nurse' : /dokter gigi/.test(s) ? 'doctor' : (i % 2 ? 'doctor' : 'doctor-w'); cast.splice(0, cast.length, { who: dw, act: care[1], target: 1 }, { who: care[1] === 'give' && /(kepada|untuk|ke) (ibu|ibunya|sang ibu)/.test(s) ? 'hijab' : care[1] === 'give' && /(kepada|untuk|ke) (ayah|ayahnya|bapak)/.test(s) ? 'man' : main, act: care[1] === 'comfort' && /(menangis|tangis)/.test(s) ? 'cry' : care[2], mood: care[2] === 'sit' && neg ? 'sick' : undefined });
        if (care[1] === 'tensi') { const v = findNumbers(raw).map(n => n.value).find(v => v >= 70 && v <= 260); h.reading = v ? `${v}/${v >= 160 ? 100 : v >= 140 ? 90 : 80}` : undefined; }
        if (care[1] === 'talk') h.mind = 'lift'; }
      else if (stretch && lay === 'body') cast.splice(0, cast.length, { who: main, act: 'stretcher', x: .22, to: .62 }, { who: 'nurse', act: 'push', target: 0 });
      else if (doc && lay === 'body') { cast.unshift({ who: r() < .5 ? 'doctor' : 'doctor-w', act: 'talk' }); }
      else if (mind === 'talk' && lay === 'body') cast.splice(0, cast.length, { who: main, act: 'talk', mood: 'happy' }, { who: /orang tua|ibu\b/.test(s) ? 'granny' : main === 'woman' ? 'hijab' : main === 'hijab' ? 'woman' : 'man', act: 'listen', mood: 'happy' });
      if (act === 'sad' || act === 'cry') cast[0].mood = 'sad';
      if ((act === 'walk' || act === 'run' || act === 'stagger') && cast.length === 1 && !organ && lay === 'body') { const lr = i % 2 ? -1 : 1; cast[0].x = .5 - lr * .2; cast[0].to = .5 + lr * .2; cast[0].face = lr; }
      if (act === 'collapse' && cast.length === 1) { cast[0].x = .76; cast[0].face = 1; cast[0].size = .72; }
      if (cast.some(c => c.act === 'stretcher')) { cast.forEach(c => c.size = .66); h.cam = 'still'; }
      if (/(keluarga|anak dan|bersama anak|orang terdekat|perokok pasif|asap rokok orang)/.test(s) && lay === 'body' && cast.length === 1) cast.push({ who: /perokok pasif|asap rokok orang/.test(s) ? 'boy' : 'woman', act: /perokok pasif|asap/.test(s) ? 'cough' : 'idle' });
      h.cast = cast;
    }
    // benda dari kalimat
    if (!h.props?.length && !care) { const ps: HPropH[] = []; const held = new Set(['rokok', 'vape', 'hp', 'sikat-gigi', 'termometer']);
      for (const [re, id] of PROP_SYN) { if (ps.length >= 3) break; if (!re.test(s) || ps.some(p => p.id === id) || held.has(id) || !PROPS[id]) continue; const tg = PROPS[id].tag; if (tg === 'sky' && !/matahari|bulan|awan/.test(id)) continue; const m = s.match(re); const before = m ? s.slice(0, m.index) : ''; ps.push({ id, act: STOP_RE.test(before.slice(-40)) ? 'cross' : /(perbanyak|konsumsi|pilih|ganti dengan)/.test(before.slice(-40)) ? 'check' : undefined }); }
      if (!ps.length && habit && lay === 'body') for (const id of habit.props.slice(0, 2)) ps.push({ id, act: stop && !habit.good ? 'cross' : undefined });
      h.props = ps; }
    // ---------- tembus pandang (organ disebut di kalimat) — atau lanjutan kalimat sebelumnya
    if (!h.xray && organ && act !== 'collapse') { const st = state ?? (habit?.good || pos && !neg ? 'strong' : neg ? 'damage' : 'strain');
      const ow = (sc.text ?? '').match(new RegExp(ORGAN_RULES.find(([, o]) => o === organ)![0].source, 'i'))?.[0]?.trim();
      const same = prevX && prevX.organ === organ && prevLay === 'body'; const cont = prevX && prevLay === 'body' && S[i - 1].health?.set === h.set;
      h.xray = { organ, organs: orgHits.filter(o => o !== organ).slice(0, 2), state: st, sub: (st === 'heal' || st === 'strong') && habit && !habit.good ? 'oxygen' : habit ? habit.sub || undefined : (st === 'heal' || st === 'strong' ? 'oxygen' : st === 'infect' ? 'virus' : st === 'sugar' ? 'sugar' : undefined), word: ow, hold: cont ? true : undefined, who: h.cast!.findIndex(c => !c.who.startsWith('doctor')) };
      if (h.xray.who! < 0) h.xray.who = 0;
      if (same && st === prevX!.state) h.xray.state = st === 'strain' ? 'damage' : st;
      if (micro && dur >= 5.5 && i - lastMicro > 1 && lay === 'body') { h.xray.dive = { story: micro }; lastMicro = i; lastStory = micro; }
      if (cont) { const p = S[i - 1].health!; if (!p.trans || p.trans === 'fade') p.trans = 'cut'; if (!fresh) { h.cast = p.cast?.map(c => ({ ...c })); h.props = p.props; } else { const pc = p.cast?.find(c => !/doctor|nurse/.test(c.who)); if (pc) h.cast!.forEach(c => { if (c.who === main) Object.assign(c, { who: pc.who }); }); } }
      h.xray.who = Math.max(0, h.cast!.findIndex(c => !/doctor|nurse/.test(c.who))); if (care || h.cast!.length > 1 && h.cast!.some(c => INTER_A.has(c.act ?? ''))) h.xray.zoom = false;
    }
    else if (!h.xray && prevX && prevLay === 'body' && /(akibatnya|lama-kelamaan|lama kelamaan|perlahan|seiring waktu|jika terus|bila terus|kalau dibiarkan|dibiarkan|lalu|kemudian)/.test(s)) { h.xray = { ...prevX, hold: true, state: state ?? (prevX.state === 'strain' ? 'damage' : prevX.state), dive: undefined, at: undefined, word: undefined }; const p = S[i - 1].health!; if (!p.trans || p.trans === 'fade') p.trans = 'cut'; if (!fresh) h.cast = p.cast?.map(c => ({ ...c })); h.set = p.set; h.xray.who = Math.max(0, h.cast!.findIndex(c => !/doctor|nurse/.test(c.who))); }
    if (!h.mind && mind && !(h.xray && !h.xray.hold && !LIE_A.has(h.cast?.[0]?.act ?? ''))) h.mind = act === 'insomnia' && mind === 'rain' ? 'tangle' : mind;
    if (!h.mind && act === 'insomnia') h.mind = 'tangle';
    if (h.mind === 'talk' && (h.cast?.length ?? 0) < 2) h.mind = undefined;
    // ---------- kamera, efek, kata, transisi
    if (!h.cam) h.cam = h.xray ? 'push' : (act === 'stress' || act === 'dizzy' || act === 'faint' || act === 'collapse' || act === 'stagger') ? 'handheld' : (act === 'walk' || act === 'run') ? 'follow' : camCycle[i % camCycle.length];
    const fx = new Set(h.fx ?? []);
    if (/(virus|kuman|bakteri|menular|tertular)/.test(s) && !h.xray) fx.add('germs'); if (/(polusi|asap kendaraan|kabut asap)/.test(s)) fx.add('smog');
    if (pos && !neg && !h.xray) fx.add('sparkle'); if (/(begadang|larut malam|jam \d+ malam|tengah malam|bertahun|seiring waktu)/.test(s)) fx.add('clock');
    if (/(berbahaya|bahaya|mematikan|fatal)/.test(s) && !h.xray) fx.add('warning'); if (/(berhasil|selamat|luar biasa)/.test(s)) fx.add('confetti'); if (/(sinar matahari|berjemur|vitamin d)/.test(s)) fx.add('sun');
    if (/(cinta|sayang|keluarga)/.test(s) && pos) fx.add('hearts');
    h.fx = [...fx].slice(0, 3);
    if (!h.word && i - lastWord > 2 && !h.xray) { const w = s.match(/(berbahaya|mematikan|kanker|stroke|serangan jantung|diabetes|hipertensi|obesitas|berhenti|sehat)/)?.[1]; if (w) { h.word = w === 'berbahaya' || w === 'mematikan' ? 'BAHAYA!' : w === 'berhenti' ? 'STOP!' : w.toUpperCase(); lastWord = i; } }
    if (!h.trans) h.trans = i % 4 === 3 ? 'iris' : h.xray ? 'scan' : r() < .5 ? 'fade' : 'zoom';
    if (h.look === undefined && lay === 'body' && base === 'micro') h.look = 'toon';
    if (i > 0 && prevLay === 'body' && S[i - 1].health?.set === h.set && S[i - 1].health?.layout === 'body' && ['fade', 'zoom', 'scan'].includes(S[i - 1].health?.trans ?? '')) S[i - 1].health!.trans = 'cut';
    prevSet = h.set!; prevX = h.xray && h.layout !== 'duo' ? { ...h.xray, dive: undefined } : undefined; prevLay = lay;
  });
  // kesinambungan tokoh: semua tokoh utama memakai jenis yang sama
  topic = HABITS.find(h => h.re.test(nrm(plan.title ?? ''))) ?? HABITS.find(h => h.re.test(whole));
  { // transisi yang belum diisi: bergantian, tidak sama berturut-turut, urutan berbeda tiap video
    const SEQ = ['fade', 'wipe', 'zoom', 'scan', 'cut', 'iris', 'fade', 'pulse'] as const; let k = once('hs:trans', [0, 1, 2, 3, 4, 5, 6, 7], r), last = '';
    S.forEach((sc, i) => { const h = sc.health; if (!h || i === S.length - 1) return; if (h.trans) { last = h.trans; return; } let c: string = SEQ[k++ % SEQ.length]; if (c === last) c = SEQ[k++ % SEQ.length]; h.trans = c as any; last = c; });
  }
  if (!plan.outro) plan.outro = POS_RE.test(whole) || topic?.good ? 'Mulai hidup sehat hari ini' : topic ? `Sayangi tubuhmu, ${topic.a.toLowerCase()}` : 'Sehat itu pilihan';
  return plan;
}
export { layoutOf };
