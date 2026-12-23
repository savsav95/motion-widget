/**
 * Musik latar: pilih suasana dari teks naskah, putar berulang, mengecil (ducking) saat narasi bicara.
 * Juga: amplop suara VO (untuk gerak bibir sesuai audio).
 */
import { assetUrl } from './assets';

export const MOODS = ['happy', 'calm', 'sad', 'tense', 'horror', 'epic'] as const;
export type Mood = typeof MOODS[number];
export const MOOD_LABEL: Record<Mood, string> = { happy: 'Ceria', calm: 'Tenang', sad: 'Sedih', tense: 'Tegang', horror: 'Seram', epic: 'Megah / sejarah' };

const RULES: [Mood, RegExp][] = [
  ['horror', /\b(hantu|setan|seram|angker|kuntilanak|pocong|genderuwo|tuyul|mistis|gaib|kerasukan|kuburan|makam|horor|teror|mayat|arwah|jin|santet|ghost|haunted|creepy)\b/g],
  ['tense', /\b(bahaya|tegang|panik|kejar|dikejar|kabur|ledak|meledak|perang|serang|menyerang|krisis|ancam|ancaman|darurat|tewas|bunuh|kriminal|penipuan|tipu|bangkrut|utang|rampok|curi|mencuri|polisi|waspada|awas|gempa|banjir|kebakaran|virus|penyakit)\b/g],
  ['sad', /\b(sedih|menangis|tangis|air mata|duka|meninggal|wafat|kehilangan|rindu|kesepian|sendirian|patah hati|cerai|ditinggal|sakit|miskin|derita|menderita|kecewa|gagal|menyesal|yatim|pilu)\b/g],
  ['epic', /\b(sejarah|kerajaan|raja|sultan|kaisar|pahlawan|kemerdekaan|proklamasi|penjajah|penjajahan|kolonial|belanda|majapahit|sriwijaya|mataram|romawi|mesir|firaun|piramida|candi|abad|dinasti|legenda|mitos|peradaban|pertempuran|revolusi|tahun \d{3,4})\b/g],
  ['happy', /\b(senang|bahagia|gembira|lucu|tertawa|seru|asyik|pesta|liburan|main|bermain|ulang tahun|hadiah|menang|sukses|untung|hemat|tips|cara|mudah|ceria|anak-anak|keluarga)\b/g],
  ['calm', /\b(tenang|santai|damai|alam|hutan|laut|pantai|gunung|pagi|tidur|istirahat|sehat|kesehatan|olahraga|meditasi|doa|bersyukur|sabar|tumbuhan|kebun)\b/g],
];

/** tebak suasana dari teks (judul + kalimat) */
export function guessMood(text: string): Mood {
  const s = ' ' + text.toLowerCase() + ' '; let best: Mood = 'calm', score = 0;
  for (const [m, re] of RULES) { const n = (s.match(re) ?? []).length * (m === 'horror' ? 2.2 : m === 'tense' || m === 'sad' ? 1.4 : m === 'epic' ? 1.3 : 1); if (n > score) { score = n; best = m; } }
  return score > 0 ? best : 'calm';
}

/** suasana musik yang dipakai untuk plan (null = tanpa musik) */
export function musicFor(plan: { music?: string; title?: string; scenes: { text?: string }[]; subtitles?: { text: string }[] }): Mood | null {
  const m = plan.music; if (m === 'none') return null;
  if (m && (MOODS as readonly string[]).includes(m)) return m as Mood;
  const txt = [plan.title ?? '', ...plan.scenes.map(s => s.text ?? ''), ...(plan.subtitles ?? []).map(c => c.text)].join(' ');
  return guessMood(txt);
}

/** Wayang memakai gamelan sendiri: suasana → gending (lancaran / sampak / pelog lirih) */
export function trackFor(plan: { style?: string; title?: string; scenes?: { text?: string }[]; musicVar?: number }, mood: Mood): string {
  if (plan.style === 'horror') { // Cerita Horor: musik seram sendiri (dengung / mistis Jawa / tegang)
    if (mood === 'tense') return 'horror-tension'; if (mood !== 'horror' && mood !== 'sad') return variantOf(plan, mood);
    const txt = ((plan.title ?? '') + ' ' + (plan.scenes ?? []).map(s => s.text ?? '').join(' ')).toLowerCase();
    return /(jawa|keraton|kraton|dukun|santet|pesugihan|kemenyan|sesajen|keramat|petilasan|kuntilanak|pocong|genderuwo|tuyul|wewe|alas|desa|kampung|sendang|pusaka|keris|mbah|nyai|ratu kidul|gaib)/.test(txt) ? 'horror-jawa' : 'horror-drone';
  }
  if (plan.style === 'planet') { // Planet & Antariksa: musik luar angkasa sendiri (ambien / kagum / misteri)
    if (mood === 'tense' || mood === 'horror' || mood === 'sad') return 'space-mystery';
    const txt = ((plan.title ?? '') + ' ' + (plan.scenes ?? []).map(s => s.text ?? '').join(' ')).toLowerCase();
    if (/(lubang hitam|alien|misteri|aneh|sinyal|hilang|gelap|kiamat|menabrak|menghantam|punah|ledak)/.test(txt)) return 'space-mystery';
    if (mood === 'epic' || /(roket|meluncur|astronot|mendarat|misi|pertama|sejarah|raksasa|terbesar|megah)/.test(txt)) return (plan.musicVar ?? 1) % 3 === 0 ? 'space' : 'space-wonder';
    return (plan.musicVar ?? 1) % 3 === 1 ? 'space-wonder' : 'space';
  }
  if (plan.style !== 'shadow-puppet') return variantOf(plan, mood);
  return mood === 'sad' || mood === 'horror' ? 'gamelan-sad' : mood === 'tense' ? 'gamelan-war' : 'gamelan';
}
/** tiap suasana punya 6 lagu. `plan.musicVar` 1–6 (acak per video, menghindari video sebelumnya):
 * bila kata di naskah cocok dengan beberapa lagu, musicVar memilih di antara lagu yang cocok itu; selain itu langsung lagu ke-musicVar.
 * Rencana lama tanpa musicVar: lagu yang paling cocok dengan kata, lalu hash judul+kalimat. */
const VARIANT_HINT: Partial<Record<Mood, [RegExp, string][]>> = {
  happy: [[/(tips|cara|langkah|trik|tutorial|hemat|resep|mudah)/, 'happy-2'], [/(keluarga|anak|liburan|jalan-jalan|teman|sahabat|piknik|vlog|rumah)/, 'happy-3'],
    [/(anak|bayi|balita|liburan|pantai|main|bermain|lucu)/, 'happy-4'], [/(teknologi|aplikasi|hp|internet|bisnis|gen z|anak muda|motivasi|semangat)/, 'happy-5'], [/(makan|kuliner|kopi|kafe|masak|resep|gaya hidup|santai)/, 'happy-6']],
  calm: [[/(belajar|kuliah|sekolah|membaca|buku|renungan|refleksi|malam|tidur)/, 'calm-2'], [/(alam|hutan|laut|sehat|kesehatan|napas|olahraga|tubuh|meditasi)/, 'calm-3'],
    [/(meditasi|tidur|tenang|napas|relaksasi|langit|bintang)/, 'calm-4'], [/(keluarga|kisah|cerita|kenangan|rumah|ibu|ayah)/, 'calm-5'], [/(desa|sawah|budaya|tradisi|pagi|kampung|gunung)/, 'calm-6']],
  sad: [[/(meninggal|wafat|duka|kehilangan|perang|korban|tragedi|bencana)/, 'sad-2'], [/(kenangan|kecil|anak|ibu|ayah|nenek|kakek|rindu|perpisahan)/, 'sad-3'],
    [/(sendiri|kesepian|renungan|menyesal|sesal|pergi)/, 'sad-4'], [/(patah hati|cinta|rindu|hujan|malam|putus)/, 'sad-5'], [/(perjuangan|berjuang|miskin|sakit|derita|bertahan)/, 'sad-6']],
  tense: [[/(misteri|hilang|menghilang|selidik|investigasi|polisi|detik|tenggat|waktu habis)/, 'tense-2'], [/(rahasia|penipuan|tipu|curang|korupsi|rencana|mata-mata|pencuri)/, 'tense-3'],
    [/(kejahatan|pembunuhan|penjara|detik|hitung mundur|bom)/, 'tense-4'], [/(kejar|lari|bencana|darurat|banjir|gempa|kebakaran|selamat)/, 'tense-5'], [/(hacker|retas|peretas|data|online|siber|konspirasi|teknologi)/, 'tense-6']],
  epic: [[/(perang|pertempuran|pasukan|kerajaan|penjajah|merdeka|revolusi|sejarah)/, 'epic-2'], [/(sukses|berhasil|juara|prestasi|mimpi|inspirasi|tokoh|pahlawan)/, 'epic-3'],
    [/(kerajaan|candi|raja|agung|kuno|peradaban|suci|nabi)/, 'epic-4'], [/(perang|pertempuran|petualangan|serangan|invasi|aksi)/, 'epic-5'], [/(olahraga|sepak bola|juara|pertandingan|menang|atlet|semangat)/, 'epic-6']],
};
export const MUSIC_VARS = [1, 2, 3, 4, 5, 6] as const;
const nameOf = (mood: Mood, v: number) => v <= 1 ? mood : mood + '-' + v;
function variantOf(plan: { title?: string; scenes?: { text?: string }[]; musicVar?: number }, mood: Mood): string {
  const hints = VARIANT_HINT[mood]; if (!hints) return mood;
  const txt = ((plan.title ?? '') + ' ' + (plan.scenes ?? []).map(s => s.text ?? '').join(' ')).toLowerCase();
  const score = new Map<string, number>(); for (const [re, id] of hints) { const k = (txt.match(new RegExp(re.source, 'g')) ?? []).length; if (k) score.set(id, (score.get(id) ?? 0) + k); }
  const mv = plan.musicVar;
  if (mv && mv >= 1 && mv <= 6) { const fit = [...score.keys()]; return fit.length >= 2 ? fit[(mv - 1) % fit.length] : nameOf(mood, mv); }
  let best = '', n = 0; for (const [id, k] of score) if (k > n) { n = k; best = id; } if (best) return best;
  let h = 0; for (const c of txt.slice(0, 200)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return nameOf(mood, 1 + h % 6);
}
/** bobot 0..1 gending perang (sampak) per waktu: naik saat adegan perang tanding */
export function warWeight(plan: { style?: string; scenes: { start: number; end: number; duel?: unknown }[] }): ((t: number) => number) | null {
  if (plan.style !== 'shadow-puppet') return null; const sp = plan.scenes.filter(s => s.duel).map(s => [s.start - .4, s.end + .3] as const); if (!sp.length) return null;
  return t => Math.max(0, ...sp.map(([a, b]) => Math.min(1, (t - a) / .5, (b - t) / .6)));
}
const musicBytes = new Map<string, Promise<ArrayBuffer | null>>();
/** musik latar (MP3 di sfx/music/, dimuat saat dibutuhkan; gagal → null = tanpa musik) */
export async function loadMusic(m: Mood | string, ac: BaseAudioContext): Promise<AudioBuffer | null> {
  let p = musicBytes.get(m); if (!p) { p = fetch(assetUrl('sfx/music/' + m + '.mp3')).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); musicBytes.set(m, p); }
  const b = await p; if (!b) { musicBytes.delete(m); return null; }
  try { return await ac.decodeAudioData(b.slice(0)); } catch { return null; }
}

/** amplop keras-pelan VO, 50 nilai per detik (0..1), sudah digeser voOffset */
export const ENV_RATE = 50;
/** sisipkan jeda hening ke suara VO (plan.voGaps; waktu video akhir) */
export function gapVo(vo: AudioBuffer, gaps: { at: number; dur: number }[] | undefined, offset: number): AudioBuffer {
  if (!gaps?.length) return vo; const sr = vo.sampleRate; const G = gaps.slice().sort((a, b) => a.at - b.at);
  const add = G.reduce((s, g) => s + Math.round(g.dur * sr), 0); const out = new AudioBuffer({ length: vo.length + add, numberOfChannels: vo.numberOfChannels, sampleRate: sr });
  for (let c = 0; c < vo.numberOfChannels; c++) { const src = vo.getChannelData(c), dst = out.getChannelData(c); let si = 0, di = 0, before = 0;
    for (const g of G) { const cut = Math.max(si, Math.min(src.length, Math.round((g.at - offset - before) * sr))); const fade = Math.min(cut - si, Math.round(.03 * sr));
      dst.set(src.subarray(si, cut), di); for (let k = 0; k < fade; k++) dst[di + cut - si - 1 - k] *= k / fade; di += cut - si; si = cut; const n = Math.round(g.dur * sr); di += n; before += g.dur; }
    dst.set(src.subarray(si), di); }
  return out;
}
export function voiceEnvelope(vo: AudioBuffer, offset: number, duration: number): number[] {
  const n = Math.ceil(duration * ENV_RATE), out = new Array(n).fill(0), d = vo.getChannelData(0), hop = Math.floor(vo.sampleRate / ENV_RATE);
  let peak = 1e-6; const raw: number[] = [];
  for (let i = 0; i * hop < d.length; i++) { let s = 0; const a = i * hop, b = Math.min(d.length, a + hop); for (let j = a; j < b; j++) s += d[j] * d[j]; const r = Math.sqrt(s / Math.max(1, b - a)); raw.push(r); peak = Math.max(peak, r); }
  const sorted = [...raw].sort((a, b) => a - b); const ref = Math.max(sorted[Math.floor(sorted.length * .95)] ?? peak, 1e-6); // acuan: persentil 95
  const sh = Math.round(offset * ENV_RATE);
  for (let i = 0; i < raw.length; i++) { const k = i + sh; if (k >= 0 && k < n) out[k] = Math.round(Math.min(1, raw[i] / ref) * 100) / 100; }
  return out;
}

/** kurva gain musik: pelan saat VO bicara, naik saat jeda. Nilai per 1/ENV_RATE dtk. */
export function duckCurve(env: number[] | null, duration: number, base: number, ducked: number): Float32Array {
  const n = Math.max(2, Math.ceil(duration * ENV_RATE)), g = new Float32Array(n);
  let cur = base; const att = 1 - Math.exp(-1 / (ENV_RATE * .12)), rel = 1 - Math.exp(-1 / (ENV_RATE * .6));
  // lihat 0,15 dtk ke depan supaya musik sudah turun saat kata pertama
  const look = Math.round(.15 * ENV_RATE);
  for (let i = 0; i < n; i++) {
    let talk = 0; if (env) for (let j = i; j <= i + look && j < env.length; j++) talk = Math.max(talk, env[j]);
    const target = talk > .12 ? ducked : base; cur += (target - cur) * (target < cur ? att : rel);
    const fin = Math.min(1, i / (ENV_RATE * 1.2)), fout = Math.min(1, (n - i) / (ENV_RATE * 2)); g[i] = cur * fin * fout;
  }
  return g;
}

/** sambungkan musik (loop + ducking) ke tujuan audio, mulai di waktu `at` */
export function playMusic(ac: BaseAudioContext, buf: AudioBuffer, dest: AudioNode, at: number, duration: number, env: number[] | null, vol = 1, mask?: (t: number) => number) {
  const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const g = ac.createGain(); g.gain.value = 0;
  const c = duckCurve(env, duration, .24 * vol, .07 * vol); if (mask) for (let i = 0; i < c.length; i++) c[i] *= Math.max(0, Math.min(1, mask(i / ENV_RATE)));
  g.gain.setValueCurveAtTime(c, at, duration);
  s.connect(g).connect(dest); s.start(at); s.stop(at + duration); return s;
}
