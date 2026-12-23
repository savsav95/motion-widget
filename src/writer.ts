/**
 * Penulis naskah & suara untuk fitur Motion.
 * Alur: ide → naskah (Gemini, menyesuaikan gaya visual) → voiceover (Gemini TTS) → adegan.
 * Di AI Studio, panggilan Gemini lewat fungsi milik aplikasi (`generate`, `tts`), memakai API key pengguna.
 */
import { pickNow } from './variety';
import { STYLES, StyleId } from './styles';

export type TtsFn = (args: { text: string; voice: string; tone: string; model: string }) => Promise<Blob | ArrayBuffer | Uint8Array | string>;
export type GenFn = (args: { system: string; user: string; model: string }) => Promise<string>;

/** suara Gemini TTS (nama asli) + keterangan bahasa Indonesia */
export const VOICES: { id: string; label: string }[] = [
  { id: 'Kore', label: 'Kore — wanita, tegas' },
  { id: 'Aoede', label: 'Aoede — wanita, santai' },
  { id: 'Leda', label: 'Leda — wanita, muda' },
  { id: 'Zephyr', label: 'Zephyr — wanita, ceria' },
  { id: 'Charon', label: 'Charon — pria, narator' },
  { id: 'Orus', label: 'Orus — pria, mantap' },
  { id: 'Puck', label: 'Puck — pria, ceria' },
  { id: 'Fenrir', label: 'Fenrir — pria, bersemangat' },
];
/** suara & nada bawaan per gaya */
export const STYLE_VOICE: Record<StyleId, { voice: string; tone: string; write: string }> = {
  flat: { voice: 'Kore', tone: 'jelas, ramah, bercerita', write: 'Gaya bercerita yang mengalir, mudah dibayangkan, ada tokoh dan kejadian konkret.' },
  whiteboard: { voice: 'Charon', tone: 'jelas seperti guru yang menjelaskan, tempo sedang', write: 'Gaya menjelaskan langkah demi langkah: masalah → sebab → solusi. Pakai contoh sehari-hari.' },
  stickman: { voice: 'Puck', tone: 'santai, lucu, seperti curhat ke teman', write: 'Gaya komedi harian yang relatable, bahasa santai (boleh "gue/lo" bila cocok), ada punchline lucu.' },
  caveman: { voice: 'Fenrir', tone: 'jenaka dan bersemangat', write: 'Bandingkan kehidupan manusia purba dengan zaman sekarang secara lucu, atau ceritakan asal-usul sesuatu.' },
  papercut: { voice: 'Aoede', tone: 'hangat seperti pendongeng', write: 'Gaya dongeng: "Dahulu kala…", tokoh, konflik, dan pesan moral di akhir.' },
  map: { voice: 'Charon', tone: 'narator dokumenter yang tenang dan berwibawa', write: 'Gaya dokumenter sejarah: sebut tempat, tahun, dan pergerakan (dari mana ke mana). Urut waktu.' },
  editorial: { voice: 'Charon', tone: 'jelas, yakin, seperti presenter explainer profesional', write: 'Struktur: HOOK di kalimat pertama berupa poin inti atau fakta/angka paling mengejutkan (bukan pertanyaan), lalu 2–3 poin inti, lalu penutup yang menancap. Kalimat pendek dan padat. Angka, singkatan, dan istilah asing ditulis agar mudah dibaca mesin suara (mis. "tujuh puluh persen" boleh ditulis "70 persen"). Jangan mengarang data.' },
  'dataviz': { voice: "Charon", tone: "tenang, jelas seperti pembawa berita data", write: "Tulis naskah cerita data: sebut angka yang jelas dan nyata (tahun, persen, jumlah), satu fakta per kalimat, bandingkan dan beri makna. Jangan mengarang angka; bila tidak yakin, tulis tanpa angka." },
  'shadow-puppet': { voice: "Orus", tone: "berwibawa seperti dalang bercerita", write: "Tulis naskah seperti dalang bercerita: kalimat pendek dan berirama, ada masalah besar, pahlawan datang, aksi, lalu pelajaran bijak di akhir." },
  'scifi-toon': { voice: "Puck", tone: "jenaka, kering dan cepat seperti narator sitkom kartun", write: "Tulis naskah seperti sitkom kartun fiksi ilmiah: tujuan sepele, rencana berlebihan, beberapa percobaan yang gagal secara absurd, berhasil, lalu kejutan lucu di akhir." },
  cine3d: { voice: 'Puck', tone: 'hangat dan bercerita seperti narator film pendek', write: 'Tulis cerita pendek bertokoh: satu tokoh utama bernama (mis. Raka, Sari) di tempat nyata sehari-hari (kedai kopi, warung, rumah, kantor, jalan). Tiap kalimat menyebut di mana tokoh berada dan apa yang ia lakukan (berjalan keluar, duduk, memasak, melayani pembeli, mengetik), boleh tokoh kedua bernama untuk dialog, dan pergantian waktu (pagi, sore, malam). Satu kejadian per kalimat, ada perubahan/pelajaran di akhir.' },
  planet: { voice: 'Charon', tone: 'tenang, kagum dan berwibawa seperti narator dokumenter alam semesta', write: 'Tulis naskah dokumenter luar angkasa: tiap kalimat menyebut jelas BENDA LANGIT yang dibahas (Bumi, Bulan, Matahari, Merkurius, Venus, Mars, Jupiter, Saturnus, Uranus, Neptunus, Pluto) atau tempat di Bumi bila dilihat dari angkasa (Indonesia, Afrika…). Fakta sains yang benar dan populer, angka nyata (jarak, ukuran, suhu, lama hari), satu fakta per kalimat, bahasa membuat takjub tapi sederhana. Kalimat penutup berupa renungan singkat.' },
  health: { voice: 'Kore', tone: 'hangat, jelas dan meyakinkan seperti dokter muda yang ramah menjelaskan', write: 'Tulis naskah edukasi kesehatan: kalimat pertama judul pendek (mis. "Bahaya Rokok bagi Jantung."), lalu ceritakan seorang tokoh dengan kebiasaannya (merokok, minum manis, begadang, olahraga…) dan SEBUT ORGAN yang terdampak beserta akibatnya (jantung bekerja keras, paru-paru menghitam, pembuluh darah tersumbat). Boleh satu angka fakta, satu daftar tips, dan ajakan penutup. Satu ide per kalimat.' },
  horror: { voice: 'Charon', tone: 'tenang, rendah dan hangat seperti pencerita kisah seram pengantar tidur; tempo sedang-pelan yang stabil, jeda wajar di akhir kalimat, tidak berteriak dan tidak berlebihan', write: `Tulis CERITA HOROR PENGANTAR TIDUR yang enak didengarkan (storytelling, seperti orang bercerita di samping tempat tidur), BUKAN daftar fakta seram.
- Kalimat pertama hanya judul/nama tempat (mis. "Sumur Tua di Desa Karangsari.").
- Kalimat kedua langsung HOOK: kejadian paling aneh dari cerita ini, dinyatakan tenang dan jelas (mis. "Setiap malam Jumat, ember di sumur itu naik sendiri, penuh air yang hangat."). Jangan membuka dengan pertanyaan.
- Ceritakan SATU kisah utuh dengan tokoh bernama (nama Indonesia, umur atau pekerjaan), tempat yang spesifik (nama desa/kampung/jalan dan kota/kabupaten), dan waktu yang jelas (tahun, bulan, jam).
- Isi dengan detail indera yang khas, bukan klise: bau kemenyan atau melati, dinginnya lantai, bunyi jangkrik yang tiba-tiba berhenti, cahaya lampu minyak, suara gamelan dari jauh.
- Alur: hook → kehidupan biasa sang tokoh → tanda-tanda kecil yang ganjil → kejadian makin dekat → puncak yang tenang tapi merinding → penutup lembut yang menggantung (tokoh selamat atau rahasia tetap tersimpan).
- Hindari kata dan kalimat generik seperti "konon", "katanya angker", "banyak orang mengaku melihat", "suasana mencekam", "bulu kuduk berdiri" — tunjukkan lewat kejadian. Tidak ada adegan sadis, darah berlebihan, atau teriakan.
- Kalimat mengalir (6–16 kata), tidak terpotong-potong. Boleh satu dialog pendek dalam tanda kutip.` },
  kinetic: { voice: 'Fenrir', tone: 'bersemangat dan menggugah', write: 'Kalimat pendek, padat, kuat, mudah dikutip. Ada kata kunci yang ditekankan.' },
};

/** pola bercerita — bergantian antar video supaya naskah tidak selalu berbentuk sama */
export const SCRIPT_FORMS = {
  fakta: { label: 'Fakta mengejutkan', rule: 'POLA: fakta paling mengejutkan → penjelasan sebab-akibat dengan contoh sehari-hari → apa artinya bagi penonton → penutup.' },
  kisah: { label: 'Kisah tokoh', rule: 'POLA KISAH: ceritakan lewat SATU tokoh bernama khas Indonesia (mis. Rina, Pak Darto) yang mengalami topik ini: kejadian pembuka yang paling menegangkan/menarik → keseharian tokoh → masalah memuncak → titik balik → pelajaran yang bisa dipetik penonton. Fakta topik diselipkan di dalam cerita, bukan dibacakan seperti daftar.' },
  hitung: { label: 'Daftar bernomor', rule: 'POLA DAFTAR: kalimat pertama menyebut jumlah dan janji hasilnya (mis. "Tiga kebiasaan kecil ini diam-diam menguras gajimu."). Lalu tiap butir dibuka dengan "Pertama,", "Kedua,", … "Terakhir," diikuti contoh konkret. Butir paling kuat diletakkan di akhir. Jumlah butir 3–5 sesuai panjang naskah.' },
  kontras: { label: 'Sebelum–sesudah', rule: 'POLA KONTRAS: bandingkan dua keadaan (dulu vs sekarang, tanpa vs dengan, si A vs si B). Hook = perbedaan paling mencolok. Lalu gambarkan keadaan pertama dengan rinci, kata peralihan tegas ("Tapi sekarang", "Sebaliknya"), keadaan kedua, lalu kesimpulan.' },
  mitos: { label: 'Mitos vs fakta', rule: 'POLA MITOS: kalimat pertama mematahkan anggapan umum dengan tegas. Bahas 2–3 mitos: sebut mitosnya ("Banyak orang percaya…"), lalu fakta sebenarnya ("Faktanya,…") dengan alasan singkat. Penutup = cara berpikir yang benar.' },
  kronologi: { label: 'Kronologi', rule: 'POLA KRONOLOGI: ceritakan berurutan menurut waktu dengan penanda waktu yang jelas ("Pukul enam pagi,", "Seminggu kemudian,", "Tahun 1998,"). Hook = momen paling dramatis, lalu mundur ke awal dan maju sampai akhir. Tiap kalimat satu kejadian.' },
  tanya: { label: 'Satu pertanyaan besar', rule: 'POLA TEKA-TEKI: hook = kenyataan yang terasa janggal. Di kalimat ke-3 atau ke-4 ajukan SATU pertanyaan kunci (satu-satunya pertanyaan di naskah). Sisa naskah membuka jawabannya selapis demi selapis, jawaban utama baru terungkap menjelang akhir.' },
} as const;
export type ScriptForm = keyof typeof SCRIPT_FORMS;
/** pola yang cocok per gaya (horor & wayang memakai alurnya sendiri) */
export function formsFor(style: StyleId): ScriptForm[] {
  if (style === 'horror' || style === 'shadow-puppet') return [];
  if (style === 'cine3d') return ['kisah', 'kronologi', 'kisah', 'kontras', 'fakta'];
  if (style === 'planet') return ['fakta', 'hitung', 'kontras', 'mitos', 'tanya', 'kisah'];
  if (style === 'map') return ['kronologi', 'fakta', 'kisah', 'kontras', 'tanya'];
  if (style === 'kinetic' || style === 'editorial' || style === 'dataviz') return ['fakta', 'hitung', 'mitos', 'kontras', 'tanya'];
  return ['fakta', 'kisah', 'hitung', 'kontras', 'mitos', 'kronologi', 'tanya'];
}
/** pola yang sudah tersirat dari ide pengguna */
export function formFromIdea(idea: string): ScriptForm | undefined {
  const s = idea.toLowerCase();
  if (/\b(mitos|hoaks|hoax|salah kaprah|anggapan)\b/.test(s)) return 'mitos';
  if (/\b(\d+|tiga|empat|lima|enam|tujuh|delapan|sepuluh)\s+(cara|tips|hal|kebiasaan|alasan|tanda|langkah|fakta|jenis|kesalahan)\b/.test(s)) return 'hitung';
  if (/\b(kronologi|sejarah|kisah nyata|perjalanan|asal-usul|asal usul)\b/.test(s)) return 'kronologi';
  if (/\b(dulu dan sekarang|sebelum dan sesudah|vs|versus|perbedaan|bedanya)\b/.test(s)) return 'kontras';
  if (/\b(kisah|cerita|pengalaman)\b/.test(s)) return 'kisah';
  return undefined;
}

export function buildScriptPrompt(style: StyleId, idea: string, seconds: number, notes?: string, form?: ScriptForm): { system: string; user: string } {
  const words = Math.round(seconds * 2.1); const long = seconds > 70;
  const sv = STYLE_VOICE[style];
  const system = `Kamu penulis naskah voiceover video pendek (TikTok/Reels/Shorts) berbahasa Indonesia untuk video animasi gaya "${STYLES[style].name}".
${sv.write}
ATURAN:
- Panjang ±${words} kata (dibacakan ±${seconds} detik). JANGAN lebih dari ${Math.round(words * 1.1)} kata.
- Kalimat pertama adalah HOOK yang LANGSUNG ke inti: poin terpenting, fakta paling mengejutkan, akibat terbesar, atau momen paling menegangkan dari topik ini, dinyatakan dengan tegas (contoh: "Satu batang rokok membuat jantungmu berdetak lebih cepat selama dua puluh menit."). JANGAN membuka dengan pertanyaan ("Pernahkah kamu…?", "Tahukah kamu…?", "Apa jadinya…?"), sapaan, atau basa-basi. Kalimat kedua langsung menambah alasan untuk terus menonton.
- Hindari pertanyaan retoris berturut-turut; paling banyak satu pertanyaan di seluruh naskah, dan tidak di dua kalimat pertama.
- Setiap kalimat diakhiri titik, tanda tanya, atau tanda seru. Satu kalimat = satu gambaran yang bisa divisualkan. Panjang kalimat 5–14 kata.
- Bahasa sederhana, mudah diucapkan. Tanpa emoji, tanpa tagar, tanpa judul, tanpa label (seperti "Narator:" atau "[musik]"), tanpa tanda kurung.
- Fakta harus benar. Bila ragu, jangan sebut angka spesifik.
${form ? `- ${SCRIPT_FORMS[form].rule}\n` : ''}${long ? `- Karena cukup panjang, susun alurnya: hook → latar/konteks → 2–4 poin atau babak utama (masing-masing dengan contoh/kejadian konkret) → klimaks/temuan → penutup. Jaga rasa penasaran di tiap babak.\n` : ''}- Akhiri dengan kalimat penutup yang kuat (kesimpulan, pesan, atau ajakan singkat berkomentar).
Keluarkan NASKAH SAJA, dalam satu paragraf.`;
  const user = `Ide/topik: ${idea.trim()}${notes?.trim() ? `\nCatatan: ${notes.trim()}` : ''}\n\nTulis naskahnya sekarang.`;
  return { system, user };
}

/** bersihkan keluaran model menjadi naskah polos */
export function cleanScript(s: string): string {
  return s.replace(/```[a-z]*|```/gi, '').replace(/^\s*(naskah|judul|hook)\s*:\s*/gim, '').replace(/\*\*|__|#+\s*/g, '').replace(/\[[^\]]*\]|\([^)]*\)/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s*\n+\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

export async function generateScript(o: { style: StyleId; idea: string; seconds: number; notes?: string; generate?: GenFn; apiKey?: string; model?: string; form?: ScriptForm }): Promise<string> {
  const forms = formsFor(o.style);
  const form = o.form ?? (forms.length ? (formFromIdea(o.idea) ?? pickNow('script:form', forms)) : undefined);
  const { system, user } = buildScriptPrompt(o.style, o.idea, o.seconds, o.notes, form);
  const target = Math.round(o.seconds * 2.1);
  let best = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const u = attempt === 0 ? user : `${user}\n\nNaskah sebelumnya TERLALU PENDEK (${countWords(best)} kata), padahal video harus ±${o.seconds} detik. Tulis ulang naskah LENGKAP sepanjang ±${target} kata (minimal ${Math.round(target * .9)} kata): tambah contoh, fakta, dan langkah. Naskah sebelumnya:\n${best}`;
    const s1 = await generateScriptOnce(o, system, u);
    if (countWords(s1) > countWords(best)) best = s1;
    if (countWords(best) >= target * .8 && !opensWithQuestion(best, o.style)) break;
  }
  if (opensWithQuestion(best, o.style)) { try { const s2 = await generateScriptOnce(o, system, `${user}\n\nNaskah sebelumnya DIBUKA DENGAN PERTANYAAN. Tulis ulang naskah lengkap (±${target} kata) dengan kalimat pertama berupa pernyataan tegas yang langsung ke poin inti/fakta paling menarik. Naskah sebelumnya:\n${best}`); if (s2 && !opensWithQuestion(s2, o.style) && countWords(s2) >= countWords(best) * .8) best = s2; } catch { /* tetap pakai naskah lama */ } }
  if (!best) throw new Error('Gemini tidak mengembalikan naskah.'); return best;
}
/** dua kalimat pertama (setelah judul untuk horor/kesehatan) berupa pertanyaan? */
export function opensWithQuestion(s: string, style?: StyleId): boolean {
  const sents = s.match(/[^.!?…]+[.!?…]+/g)?.map(x => x.trim()) ?? []; const skip = style === 'horror' || style === 'health' ? 1 : 0;
  return sents.slice(skip, skip + 2).some(x => x.endsWith('?') || /^(pernahkah|tahukah|apa jadinya|bayangkan)\b/i.test(x));
}
export const countWords = (s: string) => s.split(/\s+/).filter(Boolean).length;
/** perkiraan durasi baca (detik) */
export const estimateSeconds = (s: string) => Math.round(countWords(s) / 2.1);
async function generateScriptOnce(o: { generate?: GenFn; apiKey?: string; model?: string }, system: string, user: string): Promise<string> {
  const model = o.model ?? 'gemini-flash-latest';
  let raw: string;
  if (o.generate) raw = await o.generate({ system, user, model });
  else {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': o.apiKey ?? '' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { temperature: .9 } }),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const j = await res.json(); raw = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') ?? '';
  }
  return cleanScript(raw);
}

// ---------------- suara ----------------
function b64ToBytes(b64: string): Uint8Array {
  const s = b64.includes(',') && b64.startsWith('data:') ? b64.slice(b64.indexOf(',') + 1) : b64;
  const bin = atob(s.replace(/\s/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u;
}
/** PCM 16-bit mono (keluaran Gemini TTS, 24 kHz) → WAV */
export function pcmToWav(pcm: Uint8Array, rate = 24000): Blob {
  const h = new DataView(new ArrayBuffer(44)); const w = (o: number, s: string) => { for (let i = 0; i < 4; i++) h.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); h.setUint32(4, 36 + pcm.length, true); w(8, 'WAVE'); w(12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
  h.setUint32(24, rate, true); h.setUint32(28, rate * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, pcm.length, true);
  return new Blob([h.buffer, pcm as BlobPart], { type: 'audio/wav' });
}
/** terima apa pun dari fungsi TTS aplikasi (Blob, ArrayBuffer, base64, data URL) → Blob audio siap putar */
export async function toAudioBlob(x: Blob | ArrayBuffer | Uint8Array | string, rate = 24000): Promise<Blob> {
  let u: Uint8Array;
  if (typeof x === 'string') { if (/^(blob:|https?:)/.test(x)) return await (await fetch(x)).blob(); u = b64ToBytes(x); }
  else if (x instanceof Blob) u = new Uint8Array(await x.arrayBuffer());
  else u = x instanceof Uint8Array ? x : new Uint8Array(x);
  const tag = String.fromCharCode(...u.slice(0, 4));
  if (tag === 'RIFF') return new Blob([u as BlobPart], { type: 'audio/wav' });
  if (tag === 'OggS') return new Blob([u as BlobPart], { type: 'audio/ogg' });
  if (tag.startsWith('ID3') || (u[0] === 0xff && (u[1] & 0xe0) === 0xe0)) return new Blob([u as BlobPart], { type: 'audio/mpeg' });
  return pcmToWav(u, rate); // PCM mentah dari Gemini TTS
}

/** pecah naskah per batas kalimat, ±maxWords kata per bagian */
export function splitForTts(text: string, maxWords = 140): string[] {
  const sents = text.match(/[^.!?…]+[.!?…]+["'”’)]*\s*|[^.!?…]+$/g)?.map(x => x.trim()).filter(Boolean) ?? [text];
  const out: string[] = []; let cur = ''; const wc = (x: string) => x.split(/\s+/).filter(Boolean).length;
  for (const st of sents) { if (cur && wc(cur) + wc(st) > maxWords) { out.push(cur); cur = ''; } cur = cur ? cur + ' ' + st : st; }
  if (cur) { if (out.length && wc(cur) < 25) out[out.length - 1] += ' ' + cur; else out.push(cur); }
  return out;
}
/** sambung beberapa audio jadi satu WAV mono 24 kHz, dengan jeda pendek di antaranya */
export async function concatAudio(blobs: Blob[], gap = .35, rate = 24000): Promise<Blob> {
  if (blobs.length === 1) return blobs[0];
  const parts: Float32Array[] = [];
  for (const b of blobs) { const buf = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await b.arrayBuffer()); parts.push(buf.getChannelData(0).slice()); }
  const g = Math.round(gap * rate); const n = parts.reduce((a, p) => a + p.length, 0) + g * (parts.length - 1);
  const pcm = new Int16Array(n); let o = 0;
  parts.forEach((p, i) => { for (let k = 0; k < p.length; k++) pcm[o + k] = Math.max(-32768, Math.min(32767, Math.round(p[k] * 32767))); o += p.length + (i < parts.length - 1 ? g : 0); });
  return pcmToWav(new Uint8Array(pcm.buffer), rate);
}

/** Suara dari naskah. Naskah panjang dibuat per bagian ±1 menit lalu disambung. */
export async function synthVoice(o: { text: string; voice: string; tone: string; tts?: TtsFn; apiKey?: string; model?: string; onPart?: (i: number, n: number) => void }): Promise<Blob> {
  const chunks = splitForTts(o.text); const out: Blob[] = [];
  for (let i = 0; i < chunks.length; i++) { o.onPart?.(i + 1, chunks.length); out.push(await synthOne({ ...o, text: chunks[i] })); }
  return concatAudio(out);
}
async function synthOne(o: { text: string; voice: string; tone: string; tts?: TtsFn; apiKey?: string; model?: string }): Promise<Blob> {
  const model = o.model ?? 'gemini-2.5-flash-preview-tts';
  if (o.tts) return toAudioBlob(await o.tts({ text: o.text, voice: o.voice, tone: o.tone, model }));
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': o.apiKey ?? '' },
    body: JSON.stringify({ contents: [{ parts: [{ text: `Bacakan dengan nada ${o.tone}:\n${o.text}` }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: o.voice } } } } }),
  });
  if (!res.ok) throw new Error(`Gemini TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json(); const d = j?.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData)?.inlineData?.data;
  if (!d) throw new Error('Gemini TTS tidak mengembalikan suara.');
  return toAudioBlob(d);
}
