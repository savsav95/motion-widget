/**
 * Director — "otak" penyusun adegan.
 *  1. alignScript(): mencocokkan kalimat naskah dengan waktu di voiceover (di browser, tanpa API).
 *  2. buildSystemPrompt(): prompt Gemini, dibangun otomatis dari isi pustaka.
 *  3. generatePlan(): memanggil Gemini → JSON rencana adegan → divalidasi & dirapikan.
 */
import { beginVariety, commitVariety, dropVariety, newSeed, once } from './variety';
import {
  Plan, Orientation, validatePlan, BACKGROUNDS, FOREGROUNDS, CHARACTERS, POSES, EXPRESSIONS, PROP_GROUPS,
  SLOTS, PROP_ANIMS, PERSON_ANIMS, SHOTS, CAMERAS, TRANSITIONS, LOOKS, autoSfx, Scene,
} from './motionlib';
import { STYLES, STYLE_IDS, VISIBLE_STYLE_IDS, OPEN_STYLE_IDS, StyleId, buildSubtitles } from './styles';
import { enliven } from './enliven';
import { LZ, ensureStyle } from './lazy';
import { planDirecting, presetsFor } from './directing';
import { interactPromptList } from './interact';
import { EMOTES } from './emote';
import { matchProp } from './props';
import { recipePrompt, recipeOk, registerRecipe, saveLocalRecipe, recipesFor, isRecipe, fetchSharedRecipe, shareRecipe } from './recipe';
import { wayangProp } from './wayang-set';

// =====================================================================
// 1. Penyelarasan naskah ↔ voiceover
// =====================================================================
export interface Sentence { text: string; start: number; end: number; }

/** Pecah naskah menjadi kalimat (titik, tanya, seru, baris baru). */
export function splitSentences(script: string): string[] {
  return script.replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+|\n+/).map(s => s.trim()).filter(s => s.length > 1);
}

/** Cari potongan bicara (di luar jeda hening) dari AudioBuffer. */
export function speechSegments(audio: AudioBuffer, minSilence = .22): { start: number; end: number }[] {
  const sr = audio.sampleRate, ch = audio.getChannelData(0), win = Math.floor(sr * .02);
  const rms: number[] = [];
  for (let i = 0; i + win <= ch.length; i += win) { let s = 0; for (let k = i; k < i + win; k++) s += ch[k] * ch[k]; rms.push(Math.sqrt(s / win)); }
  const sorted = rms.slice().sort((a, b) => a - b); const noise = sorted[Math.floor(sorted.length * .1)] ?? 0; const peak = sorted[Math.floor(sorted.length * .95)] ?? 1;
  const thr = noise + (peak - noise) * .08;
  const segs: { start: number; end: number }[] = []; let cur: { start: number; end: number } | null = null; let quiet = 0;
  rms.forEach((v, i) => { const t = i * .02;
    if (v > thr) { if (!cur) cur = { start: t, end: t + .02 }; cur.end = t + .02; quiet = 0; }
    else if (cur) { quiet += .02; if (quiet >= minSilence) { segs.push(cur); cur = null; quiet = 0; } } });
  if (cur) segs.push(cur);
  return segs;
}

/** Angka → kata Bahasa Indonesia (untuk memperkirakan panjang ucapan). */
export function numberToWordsId(n: number): string { return n === 0 ? 'nol' : words(n).replace(/\s+/g, ' ').trim(); }
function words(n: number): string {
  const numberToWordsId = words;
  if (n === 0) return '';
  const sat = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  if (n < 12) return sat[n];
  if (n < 20) return sat[n - 10] + ' belas';
  if (n < 100) return sat[Math.floor(n / 10)] + ' puluh ' + numberToWordsId(n % 10);
  if (n < 200) return 'seratus ' + numberToWordsId(n - 100);
  if (n < 1000) return sat[Math.floor(n / 100)] + ' ratus ' + numberToWordsId(n % 100);
  if (n < 2000) return 'seribu ' + numberToWordsId(n - 1000);
  if (n < 1e6) return numberToWordsId(Math.floor(n / 1000)) + ' ribu ' + numberToWordsId(n % 1000);
  if (n < 1e9) return numberToWordsId(Math.floor(n / 1e6)) + ' juta ' + numberToWordsId(n % 1e6);
  return numberToWordsId(Math.floor(n / 1e9)) + ' miliar ' + numberToWordsId(n % 1e9);
}
/** Perkiraan panjang ucapan (dalam "huruf terucap"). */
export function spokenLength(s: string): number {
  let x = s.replace(/[A-Z]{2,}(?=\d|\b)/g, m => m.split('').map(() => 'eha').join(' '));           // singkatan dieja
  x = x.replace(/\d{4,}(?=\D|$)/g, m => m.length > 4 ? numberToWordsId(+m) : numberToWordsId(+m));  // tahun / angka besar
  x = x.replace(/\d{1,3}/g, m => numberToWordsId(+m));
  return x.replace(/[^\p{L}]/gu, '').length + 6; // + jeda antar-kalimat
}

/**
 * Cocokkan kalimat dengan waktu voiceover.
 * Jeda hening = kandidat batas kalimat. Pemilihan batas memakai optimasi menyeluruh (DP):
 * dekat posisi ideal (proporsi panjang ucapan) dan lebih suka jeda yang panjang.
 * @param offset detik voiceover mulai di video (default 1)
 */
export function alignScript(sentences: string[], audio: AudioBuffer, offset = 1): Sentence[] {
  const segs = speechSegments(audio); const n = sentences.length;
  if (!segs.length || !n) return [];
  const t0 = segs[0].start, t1 = segs[segs.length - 1].end;
  const lens = sentences.map(spokenLength); const total = lens.reduce((a, b) => a + b, 0);
  // posisi ideal dihitung dalam "waktu bersuara" (jeda hening tidak dihitung) → tetap pas walau narator bicara pelan dengan jeda panjang
  const voiced: number[] = []; let vs = 0; for (const g of segs) { vs += g.end - g.start; voiced.push(vs); }
  const ideal: number[] = []; let acc = 0; for (let i = 0; i < n - 1; i++) { acc += lens[i]; ideal.push(vs * acc / total); }
  const gaps = segs.slice(0, -1).map((s, i) => ({ t: (s.end + segs[i + 1].start) / 2, d: segs[i + 1].start - s.end, v: voiced[i] }));
  const ds = gaps.map(g => g.d).sort((a, b) => a - b); const med = Math.max(.25, ds[Math.floor(ds.length / 2)] ?? .3);
  const m = gaps.length, k = n - 1; let bounds: number[] = [];
  if (k > 0 && m >= k) {
    const cost = (i: number, j: number) => { const dev = gaps[j].v - ideal[i]; return dev * dev - 4 * Math.min(gaps[j].d, 1.4) - 2.5 * Math.min(gaps[j].d / med, 3); };
    const INF = 1e18; const dp = Array.from({ length: k }, () => new Array(m).fill(INF)); const bk = Array.from({ length: k }, () => new Array(m).fill(-1));
    for (let j = 0; j < m; j++) dp[0][j] = cost(0, j);
    for (let i = 1; i < k; i++) { let best = INF, bj = -1; for (let j = i; j < m; j++) { if (dp[i - 1][j - 1] < best) { best = dp[i - 1][j - 1]; bj = j - 1; } dp[i][j] = best + cost(i, j); bk[i][j] = bj; } }
    let j = 0; for (let q = 1; q < m; q++) if (dp[k - 1][q] < dp[k - 1][j]) j = q;
    for (let i = k - 1; i >= 0; i--) { bounds[i] = gaps[j].t; j = bk[i][j]; }
  } else { bounds = ideal.map(v => { let q = 0; while (q < segs.length - 1 && voiced[q] < v) q++; const before = q ? voiced[q - 1] : 0; return segs[q].start + (v - before); }); }
  const out: Sentence[] = [];
  for (let i = 0; i < n; i++) { const s = i === 0 ? t0 : bounds[i - 1], e = i === n - 1 ? t1 : bounds[i]; out.push({ text: sentences[i], start: +(s + offset).toFixed(2), end: +(e + offset).toFixed(2) }); }
  return out;
}

// =====================================================================
// 2. Prompt sistem untuk Gemini (dibangun dari isi pustaka)
// =====================================================================
const L = (arr: readonly string[]) => arr.join(', ');

/** gaya Lemo: kunci objek per adegan */
const LEMO_KEY: Record<string, string> = { 'scifi-toon': 'scifi', 'dataviz': 'dataviz' };
/** kegunaan tiap gaya, untuk cek kecocokan */
const FIT_USE: Record<StyleId, string> = {
  flat: 'serba bisa: cerita, edukasi, keuangan, kesehatan, misteri, sejarah ringan',
  whiteboard: 'penjelasan, edukasi, proses, tips, bisnis, sains',
  stickman: 'komedi harian, relatable, motivasi santai, curhat, tips hidup',
  caveman: 'zaman purba, evolusi, asal-usul, humor "manusia dulu vs sekarang"',
  papercut: 'dongeng, legenda, cerita rakyat, mitos, kisah anak',
  map: 'sejarah, geografi, perang, penjelajahan, kerajaan, rute perdagangan, peristiwa di tempat nyata',
  kinetic: 'kutipan, motivasi, fakta singkat, pengumuman, puisi',
  editorial: 'explainer, fakta & data, bisnis, keuangan, teknologi, tips, berita, perbandingan',
  'dataviz': "data, statistik, angka, survei, ekonomi, keuangan, perbandingan, tren, laporan, riset, penjelasan sebab-akibat, tips/daftar langkah, mitos vs fakta",
  'shadow-puppet': "dongeng, legenda, cerita rakyat, kisah moral, mitologi, sejarah, filosofi, cerita pahlawan",
  cine3d: 'cerita bertokoh sehari-hari di tempat nyata (usaha kecil/UMKM, kedai, warung, rumah, kantor, jalan), kisah inspiratif, keuangan pribadi, karier, cerita moral, drama keluarga',
  planet: 'tata surya, astronomi, luar angkasa, planet, Bulan, Matahari, bintang, Bumi dilihat dari angkasa, misi & stasiun luar angkasa, sains semesta',
  health: 'edukasi kesehatan, bahaya kebiasaan buruk (rokok, gula, alkohol, begadang), manfaat olahraga/makanan sehat, cara kerja organ tubuh, penyakit & pencegahan, tips hidup sehat, fakta medis',
  horror: 'cerita horor, misteri, kisah mistis, tempat angker, urban legend, makhluk halus Nusantara, kisah nyata menyeramkan, kesaksian seram',
  'scifi-toon': "komedi, sains populer, teknologi, eksperimen, mencoba banyak pilihan, perbandingan produk, cerita absurd, kehidupan sehari-hari yang lucu",
};
const STYLE_FIT = OPEN_STYLE_IDS.map(id => `  - ${id} (${STYLES[id].name}): ${FIT_USE[id]}`).join('\n');

export interface StyleFit { level: 'ok' | 'weak'; reason: string; suggest: StyleId[]; }
/** rapikan "fit" dari model */
export function cleanFit(f: any, style: StyleId): StyleFit {
  const level = f?.level === 'weak' ? 'weak' : 'ok';
  const suggest = (Array.isArray(f?.suggest) ? f.suggest : []).filter((x: any) => (OPEN_STYLE_IDS as readonly string[]).includes(x) && x !== style).slice(0, 2) as StyleId[];
  return { level: level === 'weak' && suggest.length ? 'weak' : 'ok', reason: typeof f?.reason === 'string' ? f.reason.slice(0, 200) : '', suggest };
}

export function buildSystemPrompt(style: StyleId = 'flat'): string {
  const canInteract = style === 'flat' || style === 'papercut' || style === 'shadow-puppet' || style === 'whiteboard';
  const interactFmt = canInteract ? `      "interact": { "action": "<aksi>", "phase": "before|during|after|through|all", "callouts": [ { "word": "<kata persis di kalimat>", "at": "tool|target|inner|after" } ], "object": "<benda, khusus give>", "spill": <true bila tumpah, khusus pour> } (opsional, adegan interaktif),\n` : '';
  const interactRules = canInteract ? `
## ADEGAN INTERAKTIF (sebelum → kejadian → sesudah)
Bila naskah menceritakan KEJADIAN fisik yang tersedia di bawah, jangan sekadar menampilkan benda mengambang. Pakai "interact" di adegan-adegan berurutan yang menceritakan kejadian itu (actors boleh kosong, latar & tokoh digambar otomatis). Aksi yang tersedia:
${interactPromptList()}
- "phase": "before" = persiapan (benda didekatkan), "during" = kejadiannya, "after" = bekas/akibat kejadian, "through" = during+after dalam satu kalimat, "all" = seluruh kejadian dalam satu kalimat. Urutan fase wajib maju (before → during → after).
- "callouts": maks. 2 per adegan. Garis penunjuk dari titik gambar ke KATA di subtitle. "word" harus kata yang persis ada di kalimat itu. "at": tool = alat/benda pelaku, target = bagian yang dikenai, inner = bagian dalam/inti kejadian (during/through/all), after = bekas/akibat (after/through/all).
- Kalimat umum/pertanyaan (mis. "Pernahkah kamu takut disuntik?") TIDAK memakai interact; pakai tokoh yang berekspresi.
- Maksimal 3 kejadian interaktif per video.
` : '';
  const styleRules = STYLES[style]?.promptRules ? `\n## ATURAN GAYA VISUAL: ${STYLES[style].name.toUpperCase()}\n${STYLES[style].promptRules}\n` : '';
  const props = Object.entries(PROP_GROUPS).map(([g, o]) => `- ${g}: ${Object.keys(o).filter(k => k !== 'question').join(', ')}`).join('\n');
  return `Kamu adalah sutradara motion graphic bergaya "story adegan": ilustrasi vektor flat pastel, tokoh kartun dan benda yang dihidupkan MEMERANKAN isi naskah yang dibacakan, TANPA teks di dalam adegan (subtitle ditambahkan otomatis oleh sistem, bukan tugasmu).
Tugasmu: mengubah naskah bertimestamp menjadi RENCANA ADEGAN dalam JSON. Kamu tidak menggambar. Kamu hanya MEMILIH dari daftar aset di bawah. Nama di luar daftar dilarang.

${styleRules}
## ATURAN CERITA (paling penting)
1. Setiap kalimat naskah = 1 adegan (kalimat sangat pendek boleh digabung, kalimat panjang boleh 2 adegan). Adegan HARUS menggambarkan isi kalimat itu.
2. Gambarkan harfiah dulu (kegiatan nyata apa adanya), pakai metafora hanya untuk konsep abstrak (inflasi → koin menyusut/chart-down; takut → pose scared; ide → bulb).
3. Bangun eskalasi kecil → besar bila naskah membahas sebab-akibat: orang → benda → tempat → dunia.
4. Satu fokus utama per adegan. Maksimal 4 aktor per adegan (termasuk gelembung).
5. Ekspresi & pose tokoh mengikuti nada kalimat. Ubah pose/ekspresi lewat "events" tepat di kata penekanan.
6. Benda yang sedang dibahas boleh dihidupkan ("alive": true) agar lucu dan mudah diingat (jangan untuk topik horor/duka).
7. Penonton harus paham cerita walau suara dimatikan.

## ATURAN GERAK & WAKTU
- Adegan minimal 1.5 detik, idealnya 2–5 detik. Jangan lebih dari 6 detik tanpa perubahan (pose/benda baru/kamera).
- Setelah sesuatu muncul, beri jeda lihat ±1–2 detik sebelum ada kemunculan berikutnya. Jangan munculkan 2 hal di detik yang sama.
- Aksi visual dimulai ±0.1–0.2 detik SEBELUM kata yang digambarkan (pakai timestamp kalimat).
- Kamera bervariasi: static, dolly-in, push (butuh "focus"), pan-left/pan-right (geser pelan), orbit (mengelilingi benda, butuh "focus"), zoom-fast (zoom cepat saat penekanan), tilt-up. Jangan sama 2 adegan berturut-turut.
- shot "close" (wajah besar) untuk puncak emosi (kaget, takut, sedih) — maksimal 1 dari 4 adegan, biasanya hanya 1 tokoh.
- Transisi keluar default "blur". Pakai "cover-water" bila topik air/laut, "cover-cloud" untuk langit/perjalanan, "cover-dark" untuk horor/misteri, "cut" untuk ketukan cepat di lokasi sama, "zoom-through" untuk lompatan skala besar. Jangan pakai jenis yang sama lebih dari 3 kali berturut-turut kecuali blur.
- Untuk daftar/hitungan beruntun di lokasi yang sama: satu adegan dengan "beats" (ganti bgColor tiap ±0.5–1 dtk) dan benda muncul bergantian.

## ATURAN VARIASI & KESESUAIAN (wajib)
- Setiap benda/latar harus DISEBUT atau JELAS TERSIRAT di kalimatnya. DILARANG menambah benda dekorasi acak (mis. rock, cup, potion, shield, wave) yang tidak berhubungan dengan kalimat.
- "alive": true maksimal 2 kali dalam satu video, hanya untuk benda yang menjadi TOPIK utama. Topik sejarah, horor, duka, dan berita serius: jangan pakai alive.
- bg "plain" maksimal 1 dari 4 adegan. Utamakan latar yang sesuai tempat atau suasana kalimat.
- Variasikan tokoh sesuai peran di kalimat: king untuk raja/kerajaan, warrior untuk perang/prajurit, villager untuk rakyat/warga, elder untuk orang tua/leluhur, doctor untuk kesehatan, businessman untuk bisnis, kid untuk anak, ghost untuk hantu. Tokoh "pemandu" yang sama boleh muncul, tapi maksimal di separuh adegan.
- Variasikan jenis adegan, jangan "tokoh berdiri + benda kecil melayang" terus-menerus. Pakai pola berikut bergantian:
  (A) PEMBUKA TEMPAT: latar + bangunan/monumen besar (slot "ground", size 1.2–1.5), tanpa tokoh atau tokoh kecil (size 0.7) di sisi.
  (B) AKSI: tokoh melakukan sesuatu (pose + holds), latar sesuai tempat.
  (C) REAKSI: shot "close" untuk puncak emosi (selalu slot "center").
  (D) FOKUS BENDA: benda yang dibahas besar di "center"/"mid" (size 1.1–1.4), tanpa tokoh.
  (E) DAFTAR: satu lokasi, "beats" ganti warna, benda muncul bergantian.
- (Kartun Flat, Whiteboard, Stickman, Paper Cut) Emosi tokoh ditunjukkan juga dengan "emote" di kepala: marah → bomb/steam/anger, menangis → cry, sedih → gloom, gugup → sweat, bingung → question, kaget → shock, jatuh cinta → love, ide → idea, ngantuk → zzz, pusing → dizzy, senang → sparkle. Tokoh pendukung (aktor kedua / crowd) boleh ikut ber-emote.
- (Kartun Flat, Whiteboard, Stickman, Paper Cut) Bayi digendong → "carry":"baby"; menggendong anak/balita → "carry":"toddler".
- (Kartun Flat, Whiteboard, Stickman, Paper Cut) KEGIATAN SEHARI-HARI: bila tokoh sedang melakukan pekerjaan rumah, isi "chore" pada tokoh itu (alat & perabotnya digambar otomatis, JANGAN tambah benda sapu/kompor/TV/kasur terpisah): sweep=menyapu, mop=mengepel, iron=menyetrika, cook=memasak di kompor, tv=menonton TV di sofa, sleep=tidur di kasur, hang=menjemur pakaian, washer=memasukkan baju ke mesin cuci, dishes=mencuci piring, eat=makan di meja, brush=sikat gigi, shower=mandi/keramas, study=belajar/menulis di meja, pray=salat/berdoa di sajadah, ride=naik motor, checkout=membayar di kasir, call=menelepon, jog=lari pagi/jogging, phone=main HP/media sosial, laptop=bekerja/mengetik di laptop, drive=menyetir mobil, garden=menyiram tanaman/berkebun, washbike=mencuci motor, cry=menangis di kasur, feed=menyuapi anak kecil (kursi makan bayi ikut digambar). Satu tokoh, shot "full". Kalimat dengan DUA kegiatan berurutan (mis. "menyapu lalu memasak") boleh dipecah jadi dua adegan. Tokoh yang sama (nama/peran sama) WAJIB memakai character & look yang sama di semua adegan.
- (Kartun Flat) Tokoh KELUAR rumah/toko → "stage" {"kind":"house", "mode":"exit"}: pintu dibuka dari dalam lalu tokoh keluar. Tokoh MASUK rumah/toko → "mode":"enter": tokoh berjalan ke pintu, membuka pintu, lalu masuk. Jangan tertukar.
- Untuk sejarah, monumen, dan tempat: bangunan/monumen adalah BINTANG adegan (pola A atau D). Tokoh hanya pendamping di sisi berlawanan.
- Jangan mengulang kombinasi bg + tokoh + pose yang sama di dua adegan berturut-turut.

${interactRules}
## ATURAN POSISI (agar tidak bertumpuk)
- Tokoh di slot: center, left, right. Shot "medium"/"close" SELALU di slot "center". Benda besar (bangunan, monumen, pohon, kendaraan) di slot ground/ground-left/ground-right/water.
- Jika ada tokoh DAN benda besar: taruh di sisi berlawanan (tokoh "right" + benda "ground-left", atau sebaliknya), dan beri benda besar size 0.8–1.0.
- Benda kecil yang dipegang tokoh → pakai "holds" pada tokoh, bukan aktor terpisah (phone, coin, money, book, scroll, pill, apple, candle, wand, torch).
- Gelembung (thought/speech) di top-left/top-right/mid-left/mid-right, isi dengan "inside": nama benda.
- Benda pendukung kecil (sparkle, heart, coin, exclaim) di top/top-left/top-right, size 0.5–0.8, HANYA bila berhubungan dengan kalimat. JANGAN memakai tanda tanya.
- Latar harus cocok dengan tempat di kalimat. Benda besar yang sudah ada di latar tidak perlu ditambahkan lagi.

## DAFTAR ASET (HANYA boleh pakai nama ini)
bg: ${L(BACKGROUNDS)}
fg (lapisan depan, opsional): ${L(FOREGROUNDS)}
character (tokoh): ${L(CHARACTERS)}
  (man=pria dewasa, woman=wanita dewasa, youngman=pria muda ±20 th, youngwoman=wanita muda ±20 th, elder=kakek, kid=anak, toddler=balita, baby=bayi duduk, doctor=dokter, king=raja, warrior=prajurit, ghost=hantu wanita rambut panjang, businessman=pengusaha, villager=warga berhijab)
  Cerita pasangan muda/keluarga muda/parenting/mahasiswa → pakai youngman & youngwoman (bukan man/woman). youngman/youngwoman/toddler/baby tersedia di Kartun Flat, Whiteboard, Stickman & Paper Cut.
pose: ${L(POSES)}
  (type=duduk mengetik laptop, sit=duduk di sofa, jump=melompat senang, dance=joget, clap=tepuk tangan, lookfar=memandang jauh, knock=mengetuk pintu, carry=menggendong, armscross=melipat tangan, stop=telapak ke depan (jangan), salute=hormat, shush=ssst, flex=pamer otot (kuat), heart=tangan bentuk hati, beckon=mengajak ke sini, welcome=tangan terbuka menyambut, fistpump=tinju diangkat (berhasil), thumbsup=setuju)
expr: ${L(EXPRESSIONS)}
emote (efek di kepala tokoh, Kartun Flat/Whiteboard/Stickman/Paper Cut): ${L(EMOTES)}
  (steam=asap keluar kepala/kesal, cry=menangis, bomb=bom marah, anger=urat marah, sweat=keringat gugup, love=hati, idea=bohlam ide, question=bingung, shock=kaget, zzz=ngantuk, gloom=awan mendung sedih, dizzy=pusing, sparkle=senang)
gaze: ${L(LOOKS)}
shot: ${L(SHOTS)}
slot: ${L(SLOTS)}
anim benda: ${L(PROP_ANIMS)}
anim tokoh: ${L(PERSON_ANIMS)}
camera: ${L(CAMERAS)} (action = kamera mendekat ke kegiatan tokoh yang memakai chore; crane-down = turun dari atas, pembuka tempat; dutch = miring, HANYA kalimat tegang/genting; handheld = goyang tangan, suasana nyata/terburu-buru; reveal = dekat lalu mundur memperlihatkan seluruh adegan, perlu "focus"; rack = fokus pindah dari tokoh ke benda, perlu tokoh + benda. Variasikan, jangan sama berturut-turut)
transitionOut: ${L(TRANSITIONS)} (whip = sapuan cepat ke samping, adegan berenergi; spin = berputar, kejutan/perubahan besar; cover-wipe = pita warna miring, ganti topik; cover-bubble = gelembung warna, suasana ceria; pakai cut bila tempat & tokoh sama. Jangan dua transisi sama berturut-turut)
Pose isyarat (sesuai kata di kalimat): armscross = bersedekap/menolak, stop = melarang, salute = hormat, shush = menyuruh diam, flex = kuat/sehat, heart = sayang, beckon = memanggil, welcome = menyambut, fistpump = berhasil/menang, thumbsup = setuju/bagus.
Profesi: sebut tokohnya dengan perannya (polisi, tentara, petani, ojol, perawat, koki, tukang, satpam, ustaz, guru, nelayan, pilot, damkar) — seragamnya dipasang otomatis dari naskah.
benda (name/holds/inside), per topik:
${props}
BENDA BARU: bila kalimat menyebut benda PENTING yang tidak ada di daftar (mis. "gerobak cilok", "bajaj", "kentongan"), boleh tulis namanya apa adanya (bahasa Indonesia, huruf kecil) di "name" — gambarnya dibuat otomatis. Maks. 3 benda baru per video; jangan untuk benda yang sudah ada padanannya di daftar.

## CEK KECOCOKAN TOPIK & GAYA (wajib, isi "fit")
Gaya yang dipilih pengguna: ${STYLES[style]?.name ?? style}. Nilai apakah isi naskah cocok dengan gaya ini. Daftar gaya dan kegunaannya:
${STYLE_FIT}
- "level": "ok" bila gaya cocok atau masih bisa digambarkan dengan wajar; "weak" bila isi naskah sulit/dipaksakan di gaya ini (mis. motivasi di Peta Sejarah, tips keuangan modern di Manusia Purba).
- "reason": 1 kalimat singkat bahasa Indonesia sederhana untuk pengguna.
- "suggest": 1–2 id gaya lain yang lebih cocok (hanya bila "weak"), dari: ${OPEN_STYLE_IDS.filter(x => x !== style).join(', ')}.
Walau "weak", TETAP buat rencana adegan sebaik mungkin di gaya yang dipilih.

## FORMAT KELUARAN (JSON saja, tanpa penjelasan)
{
  "fit": { "level": "ok" | "weak", "reason": "<alasan singkat>", "suggest": ["<id gaya>"] },
  "orientation": "vertical" | "horizontal",
  "music": "happy" | "calm" | "sad" | "tense" | "horror" | "epic" | "none",   // musik latar sesuai suasana keseluruhan (ceria/tenang/sedih/tegang/seram/megah-sejarah)
  "duration": <detik total>,
  "voOffset": <detik voiceover mulai>,
  "scenes": [
    {
      "start": <detik>, "end": <detik>, "text": "<kalimat yang digambarkan>",
      "bg": "<bg>", "bgColor": "<#hex opsional>", "fg": "<fg opsional>",
      "camera": "<camera>", "focus": "<slot opsional>", "cameraAt": <detik opsional>,
      "transitionOut": "<transisi>", "keyword": "<kata penekanan opsional>",
      "stage": { "kind": "house|store|ark|cave|hut", "text": "<papan nama toko>", "enterAt": <detik pintu mulai dibuka>, "mode": "enter|exit" } (opsional; mode "exit" bila tokoh KELUAR dari rumah/toko, "enter" bila masuk),
      "stage2": { "kind": "store", "text": "<toko asal>", "small": true, "side": "left|right" } (opsional, toko kedua),
      "crowd": { "mode": "walk|stand", "n": <2-6>, "emote": "<emote opsional>" } (opsional, tokoh pendukung/orang ramai),
${interactFmt}      "beats": [ { "t": <detik>, "color": "<#hex>" } ],
      "actors": [
        { "kind": "person", "character": "<tokoh>", "slot": "<slot>", "pose": "<pose>", "expr": "<expr>", "gaze": "<gaze>",
          "shot": "<shot>", "holds": "<benda opsional>", "anim": "<anim tokoh>", "enterAt": <detik opsional>, "size": <0.6-1.2>,
          "emote": "<emote opsional>", "carry": "baby|toddler (opsional, menggendong)", "chore": "sweep|mop|iron|cook|tv|sleep|hang|washer|dishes|eat|brush|shower|study|pray|ride|checkout|call|jog|phone|laptop|drive|garden|washbike|cry|feed (opsional, kegiatan sehari-hari)",
          "events": [ { "t": <detik>, "pose": "<pose>", "expr": "<expr>", "look": "<gaze>" } ] },
        { "kind": "prop", "name": "<benda>", "slot": "<slot>", "anim": "<anim benda>", "enterAt": <detik opsional>,
          "size": <0.4-1.5>, "alive": <true/false>, "inside": "<benda, untuk thought/speech>", "rotate": <derajat opsional>,
          "exit": "<cara keluar opsional: shrink|slide-left|slide-right|fly-up|drop-down|spin-out>", "label": "<tulisan nama opsional>" }
      ]
    }
  ]
}
Semua waktu dalam detik VIDEO (sudah termasuk voOffset). Adegan pertama start 0, adegan terakhir end = duration. Adegan harus berurutan tanpa celah.
Palet bgColor pastel yang disarankan: #F7C1DE, #FFD97A, #BFE8D2, #C9C3EE, #BFE3F5, #FFC9A8.

## CONTOH SINGKAT 1 (sejarah, pola A → B)
Kalimat: [1.0–3.6] "Borobudur dibangun lebih dari seribu tahun lalu." [3.8–6.4] "Ribuan pekerja memahat batunya satu per satu."
{"orientation":"vertical","duration":7,"voOffset":1,"scenes":[
{"start":0,"end":3.7,"text":"Borobudur dibangun lebih dari seribu tahun lalu.","bg":"sky-day","fg":"grass","camera":"dolly-in","focus":"ground","transitionOut":"blur","actors":[
 {"kind":"prop","name":"candi-stupa","slot":"ground","size":1.4},
 {"kind":"prop","name":"hourglass","slot":"top-right","enterAt":2.0,"anim":"pop","size":0.5}]},
{"start":3.7,"end":7,"text":"Ribuan pekerja memahat batunya satu per satu.","bg":"temple","actors":[
 {"kind":"person","character":"villager","slot":"left","pose":"hold","holds":"rock","expr":"neutral","size":0.9},
 {"kind":"person","character":"elder","slot":"right","pose":"point","expr":"talk","size":0.9,"events":[{"t":5.2,"expr":"happy"}]}]}]}

## CONTOH SINGKAT 2 (keuangan, pola B → E)
Kalimat: [1.0–3.4] "Setiap bulan gaji Rani langsung habis." [3.6–6.2] "Ternyata uangnya bocor untuk jajan online."
{"orientation":"vertical","duration":7,"voOffset":1,"scenes":[
{"start":0,"end":3.5,"text":"Setiap bulan gaji Rani langsung habis.","bg":"livingroom","transitionOut":"blur","actors":[
 {"kind":"person","character":"woman","slot":"left","pose":"count","holds":"money","expr":"happy","events":[{"t":2.4,"pose":"shrug","expr":"sad"}]},
 {"kind":"prop","name":"wallet","slot":"mid-right","enterAt":1.2,"anim":"pop","size":0.7,"alive":true}]},
{"start":3.5,"end":7,"text":"Ternyata uangnya bocor untuk jajan online.","bg":"plain","bgColor":"#FFD97A","camera":"dolly-in","focus":"right","beats":[{"t":5.0,"color":"#BFE8D2"}],"actors":[
 {"kind":"person","character":"woman","slot":"right","pose":"phone","holds":"phone","expr":"smirk","events":[{"t":5.0,"expr":"shock"}]},
 {"kind":"prop","name":"bag","slot":"top-left","enterAt":4.0,"anim":"drop","size":0.6},
 {"kind":"prop","name":"money","slot":"mid-left","enterAt":5.0,"anim":"fly-rl","size":0.5}]}]}`;
}

/** Pesan pengguna: kalimat bertimestamp + pengaturan */
export function buildUserPrompt(sentences: Sentence[], opts: { orientation: Orientation; duration: number; voOffset: number; topic?: string; notes?: string }): string {
  const lines = sentences.map((s, i) => `${i + 1}. [${s.start.toFixed(2)}–${s.end.toFixed(2)}] ${s.text}`).join('\n');
  return `Orientasi: ${opts.orientation}
Durasi video: ${opts.duration} detik (voiceover mulai di detik ${opts.voOffset})
${opts.topic ? `Topik: ${opts.topic}\n` : ''}${opts.notes ? `Catatan pengguna: ${opts.notes}\n` : ''}
Kalimat naskah bertimestamp (detik video):
${lines}

Buat rencana adegan JSON sesuai aturan. Hanya JSON.`;
}

// =====================================================================
// 3. Panggil Gemini → Plan
// =====================================================================
export interface GenerateOptions {
  /** API key Gemini (dipakai bila `generate` tidak diberikan) */
  apiKey?: string;
  /** Fungsi pemanggil Gemini milik aplikasi (disarankan di AI Studio). Mengembalikan teks balasan model. */
  generate?: (args: { system: string; user: string; model: string }) => Promise<string>;
  sentences: Sentence[]; orientation?: Orientation; duration: number; voOffset?: number;
  topic?: string; notes?: string; model?: string; signal?: AbortSignal;
  /** progres untuk video panjang (bagian ke-i dari n) */ onPart?: (i: number, n: number) => void;
  /** gaya visual */ style?: StyleId; /** whiteboard: jenis papan (default acak) */ board?: 'dark' | 'white' | 'random'; /** tampilkan subtitle (default true) */ subtitles?: boolean;
}

/** Ambil JSON dari teks balasan model (kadang dibungkus ```json). */
export function extractJson(text: string): any {
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/); const raw = (m ? m[1] : text).trim();
  const a = raw.indexOf('{'), b = raw.lastIndexOf('}'); return JSON.parse(raw.slice(a, b + 1));
}

async function callGemini(apiKey: string, model: string, system: string, user: string, signal?: AbortSignal): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: .7 } }),
  });
  if (!res.ok) { const e = await res.text(); throw new Error(`Gemini ${res.status}: ${e.slice(0, 300)}`); }
  const j = await res.json(); return j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') ?? '';
}

/** Video panjang (>65 dtk): adegan disusun per bagian ±1 menit, lalu disambung. */
export async function generatePlan(o: GenerateOptions): Promise<{ plan: Plan; warnings: string[]; raw: string; fit: StyleFit }> {
  await ensureStyle(o.style); // mesin gaya berat diunduh dulu
  beginVariety();
  const r = await generatePlanParts(o);
  r.plan.vseed = newSeed(); r.plan.musicVar = once('music', [1, 2, 3, 4, 5, 6] as const); // tampilan & musik berbeda tiap video
  if (r.plan.style === 'horror' && !r.plan.hFont) r.plan.hFont = once('h:font', LZ.horrorText!.H_FONTS);
  if (r.plan.style === 'horror') { LZ.horror!.chapterGaps(r.plan); r.plan.sfx = autoSfx(r.plan); } // kartu bab: narator berhenti sejenak
  r.plan.direct = planDirecting(r.plan, once('dir', presetsFor(r.plan.style))); // gaya penyutradaraan & momen kejutan, bergantian antar video
  r.plan.recipes = usedRecipes(r.plan);
  commitVariety(); // ingat pilihan video ini agar video berikutnya tidak sama
  return r;
}
async function generatePlanParts(o: GenerateOptions): Promise<{ plan: Plan; warnings: string[]; raw: string; fit: StyleFit }> {
  const S = o.sentences; if (!S.length || o.duration <= 65) return generatePlanOne(o);
  // kelompokkan kalimat per ±55 detik, potong di batas kalimat
  const groups: Sentence[][] = []; let cur: Sentence[] = [];
  for (const st of S) { if (cur.length && st.end - cur[0].start > 55) { groups.push(cur); cur = []; } cur.push(st); }
  if (cur.length) { if (groups.length && cur[cur.length - 1].end - cur[0].start < 15) groups[groups.length - 1].push(...cur); else groups.push(cur); }
  const bases = groups.map((g, i) => i === 0 ? 0 : +(g[0].start - .3).toFixed(2));
  const scenes: Plan['scenes'] = []; const sfx: NonNullable<Plan['sfx']> = []; const warnings: string[] = []; let raws = ''; let fit: StyleFit | null = null; let first: Plan | null = null;
  let cast: string[] = [];
  for (let i = 0; i < groups.length; i++) {
    o.onPart?.(i + 1, groups.length);
    const base = bases[i], end = i < groups.length - 1 ? bases[i + 1] : o.duration;
    const sents = groups[i].map(x => ({ ...x, start: +(x.start - base).toFixed(2), end: +(x.end - base).toFixed(2) }));
    const cont = `Ini BAGIAN ${i + 1} dari ${groups.length} video yang sama (±${Math.round(o.duration / 60)} menit).${i > 0 ? ` Lanjutkan cerita bagian sebelumnya${cast.length ? `; tokoh yang sudah muncul: ${cast.join(', ')} (pakai lagi bila perannya sama)` : ''}. Jangan mengulang latar & benda yang sama persis dengan bagian sebelumnya.` : ''}`;
    const r = await generatePlanOne({ ...o, sentences: sents, duration: +(end - base).toFixed(2), voOffset: i === 0 ? o.voOffset : .3, notes: [o.notes, cont].filter(Boolean).join('\n') });
    if (!first) { first = r.plan; fit = r.fit; }
    shiftTimes(r.plan.scenes, base); shiftTimes(r.plan.sfx ?? [], base);
    scenes.push(...r.plan.scenes); sfx.push(...(r.plan.sfx ?? [])); warnings.push(...r.warnings.map(w => `Bagian ${i + 1}: ${w}`)); raws += r.raw + '\n';
    cast = Array.from(new Set([...cast, ...r.plan.scenes.flatMap(sc => sc.actors.filter(a => a.kind === 'person').map(a => a.character ?? ''))].filter(Boolean)));
  }
  const plan: Plan = { ...first!, duration: o.duration, voOffset: o.voOffset ?? 1, scenes, sfx, subtitles: buildSubtitles(S) };
  const fixed = tidyPlan(plan, S);
  return { plan: fixed.plan, warnings: [...warnings, ...fixed.notes], raw: raws, fit: fit! };
}
/**
 * Buat ulang SATU adegan (indeks `index`) dengan Gemini, opsional dengan perintah tambahan dari pengguna.
 * Kalimat sebelum & sesudahnya ikut dikirim sebagai konteks; hanya adegan dalam rentang waktu adegan itu yang diganti.
 * Penampilan tokoh (look) disamakan dengan tokoh sejenis di rencana lama.
 */
export async function regenScene(o: Omit<GenerateOptions, 'sentences' | 'duration'> & { plan: Plan; index: number; instruction?: string }): Promise<Plan> {
  await ensureStyle(o.plan.style);
  const P = o.plan; const S = P.scenes; const sc = S[o.index]; if (!sc) return P;
  const lo = sc.start, hi = sc.end; const inRange = (x: Scene) => { const m = (x.start + x.end) / 2; return m >= lo - .01 && m < hi + .01; };
  // kalimat konteks: adegan sebelum & sesudah (teks berbeda)
  const pick = (k: number) => S[k] && S[k].text && S[k].text !== sc.text ? S[k] : undefined;
  let a = o.index - 1; while (a >= 0 && S[a].text === sc.text) a--; let b = o.index + 1; while (b < S.length && S[b].text === sc.text) b++;
  const ctx = [pick(a), sc, pick(b)].filter(Boolean) as Scene[];
  const sentences: Sentence[] = ctx.map(x => ({ text: x.text ?? '', start: x === sc ? lo : x.start, end: x === sc ? hi : x.end }));
  const cast = Array.from(new Set(S.flatMap(x => x.actors.filter(q => q.kind === 'person').map(q => q.character ?? '')).filter(Boolean)));
  const note = [o.notes, `UBAH SATU ADEGAN SAJA: hanya adegan untuk kalimat "${sc.text}" (${lo.toFixed(1)}–${hi.toFixed(1)} dtk) yang dipakai; kalimat lain hanya konteks.`,
    o.instruction?.trim() ? `PERMINTAAN PENGGUNA untuk adegan ini (WAJIB diikuti): ${o.instruction.trim()}` : 'Buat versi berbeda dari sebelumnya (latar/kamera/benda lain yang tetap sesuai kalimat).',
    cast.length ? `Tokoh yang sudah ada di video: ${cast.join(', ')} — pakai lagi bila perannya sama.` : ''].filter(Boolean).join('\n');
  beginVariety();
  const r = await generatePlanOne({ ...o, sentences, duration: P.duration, voOffset: P.voOffset ?? 1, style: (P.style ?? o.style) as StyleId, orientation: P.orientation, notes: note, subtitles: P.showSubtitles !== false });
  dropVariety();
  let fresh = r.plan.scenes.filter(inRange);
  if (!fresh.length) { const best = r.plan.scenes.find(x => x.text === sc.text); if (best) fresh = [{ ...best, start: lo, end: hi }]; }
  if (!fresh.length) throw new Error('Gemini tidak membuat adegan untuk kalimat ini. Coba lagi.');
  // tokoh sejenis → penampilan sama dengan rencana lama
  const looks = new Map<string, any>(); for (const x of S) for (const q of x.actors) if (q.kind === 'person' && q.look && !looks.has(q.character ?? '')) looks.set(q.character ?? '', q.look);
  for (const x of fresh) for (const q of x.actors) if (q.kind === 'person' && looks.has(q.character ?? '')) q.look = looks.get(q.character ?? '');
  // horor: jeda bab tetap
  const oldH = (sc as any).horror; if (oldH?.gap) for (const x of fresh) if ((x as any).horror) (x as any).horror.gap = oldH.gap;
  if (!o.instruction?.trim()) for (const x of fresh) { // tanpa perintah: latar tetap (cerita nyambung), isi adegan yang berganti
    const ax = x as any, os = sc as any;
    if (os.horror?.set && ax.horror) { ax.horror.set = os.horror.set; if (os.horror.look) ax.horror.look = os.horror.look; }
    else if (os.health?.set && ax.health) ax.health.set = os.health.set;
    else if (!sc.set && !x.set && x.bg !== 'plain' && sc.bg) { x.bg = sc.bg; x.bgVar = sc.bgVar; x.tod = sc.tod; }
  }
  fresh[0].start = lo; fresh[fresh.length - 1].end = hi;
  const scenes = [...S.filter(x => x.end <= lo + .01), ...fresh, ...S.filter(x => x.start >= hi - .01)].filter((x, k, arr) => arr.indexOf(x) === k);
  const keep = (P.sfx ?? []).filter(e => e.t < lo || e.t >= hi); const add = (r.plan.sfx ?? []).filter(e => e.t >= lo && e.t < hi);
  const plan: Plan = { ...P, scenes };
  plan.sfx = P.style === 'horror' ? autoSfx(plan) : [...keep, ...add].sort((x, y) => x.t - y.t);
  if (P.direct) plan.direct = planDirecting(plan, P.direct.preset);
  plan.recipes = usedRecipes(plan);
  return plan;
}
const TIME_KEYS = new Set(['start', 'end', 't', 'enterAt', 'exitAt', 'cameraAt', 'keywordAt']);
/** geser semua waktu (start, end, t, enterAt, …) sebanyak dt detik */
function shiftTimes(o: any, dt: number) {
  if (!dt) return;
  if (Array.isArray(o)) { for (const x of o) shiftTimes(x, dt); return; }
  if (!o || typeof o !== 'object') return;
  for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'number' && (TIME_KEYS.has(k) || k === 'at')) o[k] = +(v + dt).toFixed(3); else if (v && typeof v === 'object') shiftTimes(v, dt); }
}

/** Buat Plan dari kalimat bertimestamp. Mengulang sekali bila JSON rusak. */
// =====================================================================
// Benda baru dari resep: nama benda yang belum dikenal → Gemini menulis resep → digambar mesin kita (recipe.ts)
// =====================================================================
const RECIPE_STYLES = new Set(['flat', 'whiteboard', 'stickman', 'papercut', 'caveman']);
const NOT_THING = /^(question|orang|manusia|people|person|sesuatu|thing|object|benda|barang|hal)$/;
/** isi resep untuk benda yang belum ada (maks. 4 per panggilan); gagal → benda dilewati seperti dulu */
async function makeRecipes(json: any, o: GenerateOptions, model: string) {
  const want = new Map<string, string>();
  for (const sc of Array.isArray(json.scenes) ? json.scenes : []) for (const a of Array.isArray(sc?.actors) ? sc.actors : []) {
    if (a?.kind === 'person') { if (typeof a.holds === 'string') add(a.holds); continue; }
    add(a?.name); add(a?.inside);
  }
  function add(n: any) { if (typeof n !== 'string') return; const k = n.toLowerCase().trim().replace(/[\s_]+/g, '-'); if (!k || k.length < 3 || k.length > 32 || NOT_THING.test(k) || matchProp(k) || wayangProp(k)) return; if (!want.has(k)) want.set(k, n.trim()); }
  let names = Array.from(want.values()).slice(0, 4); if (!names.length) return;
  // pustaka bersama dulu (sudah dibuat pengguna lain → tanpa Gemini, gambar sama untuk semua)
  const found = await Promise.all(names.map(n => fetchSharedRecipe(n)));
  names = names.filter((_, i) => !found[i]); if (!names.length) return;
  try {
    const { system, user } = recipePrompt(names);
    const raw = o.generate ? await o.generate({ system, user, model }) : await callGemini(o.apiKey ?? '', model, system, user, o.signal);
    const list = extractJson(raw)?.recipes; if (!Array.isArray(list)) return;
    for (const r of list) {
      if (!r || typeof r.name !== 'string' || !recipeOk(r)) continue;
      const alias = Array.isArray(r.alias) ? r.alias.map(String) : [];
      const want1 = names.find(n => n.toLowerCase() === r.name.toLowerCase()) ?? r.name;
      const k = registerRecipe({ ...r, name: want1, alias: [...alias, want1] }); if (k && isRecipe(k)) { saveLocalRecipe({ ...r, name: want1, alias }); shareRecipe({ ...r, name: want1, alias }); }
    }
  } catch { /* resep gagal: benda dilewati */ }
}
/** resep yang benar-benar dipakai di rencana (disimpan di JSON agar ekspor & perangkat lain menggambar sama) */
export function usedRecipes(plan: Plan): Record<string, any> | undefined {
  const u = new Set<string>(); for (const sc of plan.scenes) for (const a of sc.actors) for (const n of [a.name, a.holds, a.inside]) if (n && isRecipe(n)) u.add(n);
  return recipesFor(u);
}
async function generatePlanOne(o: GenerateOptions): Promise<{ plan: Plan; warnings: string[]; raw: string; fit: StyleFit }> {
  const model = o.model ?? 'gemini-flash-latest'; const voOffset = o.voOffset ?? 1; const orientation = o.orientation ?? 'vertical';
  const style = o.style ?? 'flat'; const system = buildSystemPrompt(style); let user = buildUserPrompt(o.sentences, { orientation, duration: o.duration, voOffset, topic: o.topic, notes: o.notes });
  let raw = '', lastErr: any = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    raw = o.generate ? await o.generate({ system, user, model }) : await callGemini(o.apiKey ?? '', model, system, user, o.signal);
    try {
      const json = extractJson(raw); const fit = cleanFit(json.fit, style); delete json.fit; json.orientation = orientation; json.duration = o.duration; json.voOffset = voOffset;
      json.style = style; json.subtitles = buildSubtitles(o.sentences); json.showSubtitles = o.subtitles !== false;
      if (style === 'whiteboard') { delete json.sfx; json.board = o.board === 'dark' || o.board === 'white' ? o.board : once('wb:board', ['dark', 'white'] as const); } // SFX whiteboard dibuat otomatis (goresan spidol)
      if (LEMO_KEY[style]) { // satu adegan per kalimat; shot dari Gemini
        const key = LEMO_KEY[style];
        const g = Array.isArray(json.scenes) ? json.scenes : []; const n = o.sentences.length;
        json.scenes = o.sentences.map((st, i) => { const mid = (st.start + st.end) / 2; const src = g.find((x: any) => +x.start <= mid && +x.end > mid) ?? g[i] ?? {};
          return { start: i === 0 ? Math.max(.4, st.start - .05) : st.start, end: i < n - 1 ? o.sentences[i + 1].start : Math.min(o.duration - .8, st.end + .5), text: st.text, bg: 'plain', actors: [], [key]: src[key] }; });
        delete json.sfx;
      }
      if (style === 'editorial') { // satu adegan per kalimat; teks dari naskah, tata letak dari Gemini; kartu judul sebelum suara & kartu penutup setelahnya
        const g = Array.isArray(json.scenes) ? json.scenes : []; const n = o.sentences.length;
        json.scenes = o.sentences.map((st, i) => { const mid = (st.start + st.end) / 2; const src = g.find((x: any) => +x.start <= mid && +x.end > mid) ?? g[i] ?? {};
          return { start: i === 0 ? Math.max(.4, st.start - .05) : st.start, end: i < n - 1 ? o.sentences[i + 1].start : Math.min(o.duration - .8, st.end + .35), text: st.text, bg: 'plain', actors: [], editorial: src.editorial }; });
        delete json.sfx;
      }
      if (style === 'planet') { // satu adegan per kalimat; benda langit & kamera dibaca enlivenPlanet dari kalimat
        const g = Array.isArray(json.scenes) ? json.scenes : []; const n = o.sentences.length;
        json.scenes = o.sentences.map((st, i) => { const mid = (st.start + st.end) / 2; const src = g.find((x: any) => +x.start <= mid && +x.end > mid) ?? g[i] ?? {};
          return { start: i === 0 ? Math.max(.3, st.start - .1) : st.start, end: i < n - 1 ? o.sentences[i + 1].start : Math.min(o.duration - .3, st.end + .6), text: st.text, bg: 'plain', actors: [], planet: src.planet }; });
        delete json.sfx;
      }
      if (style === 'cine3d') { // satu adegan per kalimat; tempat/kegiatan/kamera dibaca sutradara 3D dari kalimat
        const g = Array.isArray(json.scenes) ? json.scenes : []; const n = o.sentences.length;
        json.scenes = o.sentences.map((st, i) => { const mid = (st.start + st.end) / 2; const src = g.find((x: any) => +x.start <= mid && +x.end > mid) ?? g[i] ?? {};
          return { start: i === 0 ? Math.max(.3, st.start - .1) : st.start, end: i < n - 1 ? o.sentences[i + 1].start : Math.min(o.duration - .3, st.end + .6), text: st.text, bg: 'plain', actors: [], cine: src.cine }; });
        delete json.sfx;
      }
      if (style === 'health') { // satu adegan per kalimat; isian kesehatan dari Gemini, sisanya oleh enlivenHealth
        const g = Array.isArray(json.scenes) ? json.scenes : []; const n = o.sentences.length;
        json.scenes = o.sentences.map((st, i) => { const mid = (st.start + st.end) / 2; const src = g.find((x: any) => +x.start <= mid && +x.end > mid) ?? g[i] ?? {};
          return { start: i === 0 ? Math.max(.3, st.start - .1) : st.start, end: i < n - 1 ? o.sentences[i + 1].start : Math.min(o.duration - .5, st.end + .6), text: st.text, bg: 'plain', actors: [], health: src.health }; });
        delete json.sfx;
      }
      if (style === 'horror') { // satu adegan per kalimat; isian horor dari Gemini, sisanya oleh enlivenHorror
        const g = Array.isArray(json.scenes) ? json.scenes : []; const n = o.sentences.length;
        json.scenes = o.sentences.map((st, i) => { const mid = (st.start + st.end) / 2; const src = g.find((x: any) => +x.start <= mid && +x.end > mid) ?? g[i] ?? {};
          return { start: i === 0 ? Math.max(.3, st.start - .1) : st.start, end: i < n - 1 ? o.sentences[i + 1].start : Math.min(o.duration - .5, st.end + .6), text: st.text, bg: 'plain', actors: [], horror: src.horror }; });
        delete json.sfx;
      }
      if (style === 'kinetic') { // satu adegan per kalimat; teks dari naskah, gaya dari Gemini
        const g = Array.isArray(json.scenes) ? json.scenes : [];
        json.scenes = o.sentences.map((st, i) => { const mid = (st.start + st.end) / 2; const src = g.find((x: any) => +x.start <= mid && +x.end > mid) ?? g[i] ?? {};
          return { start: i === 0 ? 0 : st.start, end: i < o.sentences.length - 1 ? o.sentences[i + 1].start : o.duration, text: st.text, bg: 'plain', actors: [], kinetic: src.kinetic }; });
        delete json.sfx;
      }
      if (RECIPE_STYLES.has(style)) await makeRecipes(json, o, model);
      const { plan, warnings } = validatePlan(json); const fixed = tidyPlan(plan, o.sentences); enliven(fixed.plan);
      return { plan: fixed.plan, warnings: [...warnings, ...fixed.notes], raw, fit };
    } catch (e) { lastErr = e; user += `\n\nBalasan sebelumnya bukan JSON valid (${String(e).slice(0, 120)}). Kirim ulang JSON lengkap saja.`; }
  }
  throw new Error('Gemini tidak mengembalikan JSON valid: ' + lastErr);
}

// =====================================================================
// 4. Perapi: menegakkan aturan yang sering dilanggar model
// =====================================================================
const BIG = new Set(['house', 'car', 'tree', 'big-tree', 'ship', 'sail-ship', 'mountain', 'volcano', 'castle', 'candi-stupa', 'candi-prambanan', 'great-wall', 'pyramid', 'sphinx', 'monas', 'stonehenge', 'colosseum', 'pagoda', 'moai', 'gapura-bali', 'taj-mahal', 'eiffel', 'dragon', 'plane', 'statue', 'coffin']);
const HOLDABLE = new Set(['phone', 'coin', 'money', 'book', 'scroll', 'pill', 'apple', 'candle', 'wand', 'torch', 'card', 'cup', 'magnifier', 'potion', 'crystal-ball', 'amulet', 'water', 'carrot', 'flower', 'keris', 'sword', 'calculator', 'receipt', 'thermometer']);

export function tidyPlan(plan: Plan, sentences: Sentence[] = []): { plan: Plan; notes: string[] } {
  const notes: string[] = [];
  // gabung adegan terlalu pendek ke adegan sebelumnya
  for (let i = plan.scenes.length - 1; i > 0; i--) {
    const s = plan.scenes[i]; if (s.end - s.start < 1.2) { plan.scenes[i - 1].end = s.end; plan.scenes.splice(i, 1); notes.push(`Adegan ${s.start.toFixed(1)}s digabung (terlalu pendek)`); }
  }
  let pushes = 0, closes = 0;
  plan.scenes.forEach((s, i) => {
    // batasi aktor
    if (s.actors.length > 4) { s.actors = s.actors.slice(0, 4); notes.push(`Adegan ${i + 1}: aktor dikurangi jadi 4`); }
    // kamera & close-up tidak berlebihan
    if (s.camera === 'push' || s.camera === 'dolly-in') { if (++pushes > Math.ceil(plan.scenes.length / 3)) { s.camera = 'static'; notes.push(`Adegan ${i + 1}: gerak kamera dihapus (terlalu sering)`); } }
    const people = s.actors.filter(a => a.kind === 'person');
    if (people.some(p => p.shot === 'close')) { if (++closes > Math.ceil(plan.scenes.length / 4)) { people.forEach(p => p.shot = 'full'); notes.push(`Adegan ${i + 1}: close-up diganti full`); } else s.actors = s.actors.filter(a => a.kind === 'person' ? a.shot === 'close' : !BIG.has(a.name ?? '')).slice(0, 2); }
    // shot medium/close selalu di tengah
    for (const p of people) if ((p.shot === 'medium' || p.shot === 'close') && p.slot !== 'center') { p.slot = 'center'; notes.push(`Adegan ${i + 1}: close-up dipindah ke tengah`); }
    // benda kecil di tangan tokoh
    const person = people[0];
    if (person && !person.holds) { const small = s.actors.find(a => a.kind === 'prop' && HOLDABLE.has(a.name ?? '') && (a.slot === person.slot || a.slot === 'center') && !a.enterAt); if (small) { person.holds = small.name; if (!['hold', 'phone', 'count'].includes(person.pose ?? '')) person.pose = small.name === 'phone' ? 'phone' : 'hold'; s.actors = s.actors.filter(a => a !== small); notes.push(`Adegan ${i + 1}: ${small.name} dipegang tokoh`); } }
    // tokoh & benda besar jangan sesisi
    for (const p of people) for (const b of s.actors.filter(a => a.kind === 'prop' && BIG.has(a.name ?? ''))) {
      const side = (x: string) => x.includes('left') ? 'L' : x.includes('right') ? 'R' : 'C';
      if (side(p.slot) === side(b.slot) || (side(p.slot) === 'C' && b.slot.startsWith('ground'))) {
        if (side(p.slot) === 'C') p.slot = 'right';
        b.slot = side(p.slot) === 'R' ? 'ground-left' : 'ground-right'; if (b.name === 'plane' || b.name === 'dragon') b.slot = side(p.slot) === 'R' ? 'mid-left' : 'mid-right';
        b.size = Math.min(b.size ?? 1, 1); notes.push(`Adegan ${i + 1}: ${b.name} dipindah agar tidak menutupi tokoh`);
      }
    }
    if (s.camera === 'push' && (!s.focus || !s.actors.some(a => a.slot === s.focus))) s.focus = s.actors[0]?.slot;
    // jarak kemunculan minimal 0.8 dtk
    const ents = s.actors.filter(a => a.enterAt != null).sort((a, b) => a.enterAt! - b.enterAt!);
    for (let k = 1; k < ents.length; k++) if (ents[k].enterAt! - ents[k - 1].enterAt! < .8) ents[k].enterAt = +(ents[k - 1].enterAt! + .8).toFixed(2);
    for (const a of ents) if (a.enterAt! > s.end - .6) a.enterAt = Math.max(s.start, s.end - .9);
  });
  // whiteboard: slot atas (kata kunci) & bawah (subtitle) dipindah ke tengah; tanpa close-up
  if (plan.style === 'whiteboard') {
    const map: Record<string, string> = { top: 'mid', 'top-left': 'mid-left', 'top-right': 'mid-right', bottom: 'center', 'bottom-left': 'left', 'bottom-right': 'right', 'sky-left': 'mid-left', 'sky-right': 'mid-right', water: 'center' };
    for (const sc of plan.scenes) for (const a of sc.actors) { if (a.kind === 'prop' && map[a.slot]) a.slot = map[a.slot] as any; if (a.kind === 'person') a.shot = 'full'; }
  }
  // peta: tokoh (kepala) sedikit — maks. 1 per adegan & ±1/3 adegan; bg tidak dipakai
  if (plan.style === 'map') {
    let withPerson = 0; const maxP = Math.max(1, Math.round(plan.scenes.length / 3));
    for (const sc of plan.scenes) { let first = true; sc.actors = sc.actors.filter(a => { if (a.kind !== 'person') return true; if (!first || withPerson >= maxP) { notes.push('Tokoh di peta dikurangi (fokus pada benda)'); return false; } first = false; withPerson++; return true; }); }
  }
  // batasi benda "hidup" maksimal 2 per video
  let alive = 0; for (const s of plan.scenes) for (const a of s.actors) if (a.alive && ++alive > 2) { a.alive = false; notes.push(`"${a.name}" tidak dihidupkan (maksimal 2 per video)`); }
  // naskah yang terlewat (tidak ada adegan yang menutupinya) → catatan
  for (const st of sentences) if (!plan.scenes.some(s => s.start <= st.start + .3 && s.end >= st.start + .3)) notes.push(`Kalimat tidak tertutup adegan: "${st.text.slice(0, 40)}"`);
  return { plan, notes };
}
