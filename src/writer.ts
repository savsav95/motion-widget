/**
 * Penulis naskah & suara untuk fitur Motion.
 * Alur: ide → naskah (Gemini, menyesuaikan gaya visual) → voiceover (Gemini TTS) → adegan.
 * Di AI Studio, panggilan Gemini lewat fungsi milik aplikasi (`generate`, `tts`), memakai API key pengguna.
 */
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
  editorial: { voice: 'Charon', tone: 'jelas, yakin, seperti presenter explainer profesional', write: 'Struktur: HOOK di kalimat pertama (fakta/angka/pertanyaan yang memancing), lalu 2–3 poin inti, lalu penutup yang menancap. Kalimat pendek dan padat. Angka, singkatan, dan istilah asing ditulis agar mudah dibaca mesin suara (mis. "tujuh puluh persen" boleh ditulis "70 persen"). Jangan mengarang data.' },
  watercolor: { voice: 'Aoede', tone: 'tenang, lembut, seperti narator dokumenter alam', write: 'Kalimat puitis tapi jelas, tempo pelan. Alur seperti perjalanan dari kering/sulit menuju hijau/subur. Gambarkan perubahan sedikit demi sedikit.' },
  'neon': { voice: "Puck", tone: "santai, keren, seperti narator iklan malam", write: "Kalimat pendek bergaya sinematik, suasana malam kota, ada sedikit cerita: keinginan, masalah, usaha, lalu tenang." },
  blueprint: { voice: 'Charon', tone: 'seperti insinyur yang menjelaskan dengan tenang dan sedikit jenaka', write: 'Jelaskan seperti merancang sebuah alat: ide, bagian-bagian, cara kerja, masalah, perbaikan, hasil, lalu kesimpulan. Kalimat jelas dan konkret.' },
  'dataviz': { voice: "Charon", tone: "tenang, jelas seperti pembawa berita data", write: "Tulis naskah cerita data: sebut angka yang jelas dan nyata (tahun, persen, jumlah), satu fakta per kalimat, bandingkan dan beri makna. Jangan mengarang angka; bila tidak yakin, tulis tanpa angka." },
  'silent-film': { voice: "Orus", tone: "hangat seperti pendongeng tua di bioskop lama", write: "Tulis naskah kisah pendek bergaya film bisu: kalimat pendek, jelas, sedikit jenaka, ada kejadian lucu, kejar-kejaran, lalu akhir yang hangat." },
  'ukiyoe': { voice: "Orus", tone: "tenang dan bijak seperti pendongeng", write: "Tulis naskah seperti kisah perjalanan seorang pengembara: kalimat tenang dan puitis, ada rintangan (hujan, ombak) lalu tujuan tercapai (gunung)." },
  'shadow-puppet': { voice: "Orus", tone: "berwibawa seperti dalang bercerita", write: "Tulis naskah seperti dalang bercerita: kalimat pendek dan berirama, ada masalah besar, pahlawan datang, aksi, lalu pelajaran bijak di akhir." },
  'stained-glass': { voice: "Charon", tone: "khidmat dan tenang seperti pencerita di katedral", write: "Tulis naskah seperti legenda: kalimat khidmat, ada tugas, perjalanan, konflik, kebenaran terungkap, lalu perdamaian." },
  'risograph': { voice: "Puck", tone: "santai, hangat dan ringan seperti cerita pagi hari", write: "Tulis naskah ringan sehari-hari: suasana awal yang sepi, satu demi satu hal baik datang, ada kejutan kecil, lalu kebersamaan." },
  'ink-wash': { voice: "Orus", tone: "tenang, dalam dan bijak seperti guru tua", write: "Tulis naskah seperti perumpamaan Timur: kalimat pendek dan tenang, ada perjalanan, ujian, usaha melawan, lalu kebijaksanaan menerima." },
  'woodcut': { voice: "Charon", tone: "berat, pelan dan hangat seperti pendongeng tua", write: "Tulis naskah seperti dongeng rakyat: ada kekurangan, kerja bersama, kegagalan, pengorbanan, lalu keberhasilan yang mengharukan." },
  'rubber-hose': { voice: "Puck", tone: "ceria, cepat dan jenaka seperti pembawa acara radio zaman dulu", write: "Tulis naskah lucu bergaya pembawa acara tempo dulu: kalimat pendek berseru, ada kejar-kejaran, bahaya kecil, kebaikan, lalu pesta bahagia." },
  'crayon-book': { voice: "Leda", tone: "lembut, hangat dan pelan seperti ibu membacakan dongeng", write: "Tulis naskah seperti dongeng sebelum tidur: kalimat pendek dan lembut, ada masalah kecil, teman yang peduli, keajaiban, lalu semua tertidur damai." },
  'papercut-red': { voice: "Kore", tone: "hangat dan sedikit menegangkan seperti pendongeng legenda", write: "Tulis naskah seperti legenda rakyat: ada ancaman yang datang, seorang tokoh kecil yang berani berpikir, usaha dengan tangan sendiri, lalu kemenangan dan pagi yang damai." },
  'art-deco': { voice: "Charon", tone: "bersemangat dan elegan seperti penyiar radio tahun 1930-an", write: "Tulis naskah seperti siaran radio lama: ada tujuan dan tenggat waktu, hambatan, usaha keras yang makin cepat, detik-detik genting, lalu perayaan megah." },
  'cel-anime-80s': { voice: "Zephyr", tone: "bersemangat dan dramatis seperti tokoh utama film anime aksi", write: "Tulis naskah seperti film anime aksi: kalimat pendek bertenaga, ada misi penting dan tenggat waktu, rintangan besar, lompatan nekat, lalu fajar dan keberhasilan." },
  'urban-sketch': { voice: "Aoede", tone: "hangat, ringan dan sedikit jenaka seperti membaca catatan harian", write: "Tulis naskah seperti catatan harian: suasana sore yang tenang, kejadian kecil tak terduga, usaha mengejar yang lucu, lalu akhir yang manis." },
  'scifi-toon': { voice: "Puck", tone: "jenaka, kering dan cepat seperti narator sitkom kartun", write: "Tulis naskah seperti sitkom kartun fiksi ilmiah: tujuan sepele, rencana berlebihan, beberapa percobaan yang gagal secara absurd, berhasil, lalu kejutan lucu di akhir." },
  'impasto': { voice: "Sulafat", tone: "lembut, hangat dan puitis seperti pencerita film pendek", write: "Tulis naskah seperti film pendek puitis: dunia yang sepi dan kelabu, seseorang yang hampir menyerah, satu tindakan kecil yang membawa warna, lalu kebaikan itu menular ke semua orang." },
  'silhouette-rhythm': { voice: "Leda", tone: "tenang, berirama dan menyentuh, kalimat pendek seperti ketukan", write: "Tulis naskah berirama dengan kalimat pendek: semua bergerak seirama kecuali satu yang selalu terlambat, ia tertinggal dan jatuh, lalu menemukan iramanya sendiri dan kembali bersama." },
  'gilded-illumination': { voice: "Achernar", tone: "tenang, bijak dan hangat seperti membacakan fabel dari kitab kuno", write: "Tulis naskah seperti fabel bergambar: aturan dunia yang sederhana, kegelapan atau kehilangan, seorang tokoh kecil membawa cahaya dalam perjalanan sulit, lalu cahayanya kembali dan menyebar, ditutup pesan bijak." },
  'one-line': { voice: "Iapetus", tone: "pelan, hangat dan reflektif seperti kakek yang bercerita", write: "Tulis naskah seperti kisah satu kehidupan dari awal sampai akhir dengan kalimat pendek: memulai, belajar, mencintai, membangun, kehilangan, bangkit, menua, lalu mewariskan kepada yang berikutnya." },
  'spy-titles': { voice: "Algenib", tone: "rendah, tegang dan misterius seperti narator film detektif", write: "Tulis naskah seperti pembuka film mata-mata: sesuatu yang berharga dicuri, sang agen mengejar dari satu tempat ke tempat lain, nyaris gagal, lalu menangkapnya di detik terakhir." },
  'pictogram-motion': { voice: "Sulafat", tone: "hangat, jelas dan bersahabat seperti iklan layanan publik", write: "Tulis naskah seperti iklan layanan publik: hal kecil yang terlupakan, dikumpulkan dengan sabar, lalu berguna bagi banyak orang saat badai datang." },
  'silkscreen-poster': { voice: "Erinome", tone: "tenang, hangat dan reflektif seperti catatan perjalanan", write: "Tulis naskah seperti catatan perjalanan: pergi makin jauh dari titik awal, tiap tempat memberi pelajaran, lalu sadar bahwa semua jalan membawa pulang dengan pemahaman baru." },
  'scratch-film': { voice: "Aoede", tone: "pelan, puitis dan penuh rasa kagum seperti narasi dokumenter alam", write: "Tulis naskah seperti narasi dokumenter alam yang puitis: makhluk kecil naik dari kegelapan, menghadapi bahaya dengan kecerdikan, lalu ternyata ia bagian dari jutaan cahaya." },
  'ascii-crt': { voice: "Charon", tone: "datar, pelan dan menyentuh seperti suara mesin yang setia", write: "Tulis naskah seperti catatan log sebuah mesin: lama menunggu tanpa sinyal, pesan masuk, mencoba tapi gagal, lalu menjawab dengan kata-kata dan akhirnya terhubung." },
  'stick-explainer': { voice: "Kore", tone: "jelas, ramah dan penuh rasa ingin tahu seperti video penjelasan sains", write: "Tulis naskah seperti video penjelasan: ajukan satu pertanyaan, uji dengan contoh sederhana, jelaskan mengapa jawabannya mengejutkan (pertumbuhan berlipat, jaringan), lalu tutup dengan kesimpulan yang hangat." },
  'engraving': { voice: "Iapetus", tone: "tenang, kagum dan berwibawa seperti pemandu museum", write: "Tulis naskah seperti pemandu museum di depan satu lempeng ukiran: perkenalkan makhluknya, tunjukkan tiga detail menakjubkan satu per satu, lalu tutup dengan satu pelajaran yang tenang." },
  'pixel-rpg': { voice: 'Puck', tone: 'seperti narator game petualangan, hangat dan bersemangat', write: 'Bingkai isi seperti perjalanan RPG: awal perjalanan, rintangan/musuh (masalah), pilihan, naik level (hasil), dan pesan penutup. Kalimat pendek-pendek (±8–14 kata), mudah dibaca di kotak dialog.' },
  kinetic: { voice: 'Fenrir', tone: 'bersemangat dan menggugah', write: 'Kalimat pendek, padat, kuat, mudah dikutip. Ada kata kunci yang ditekankan.' },
};

export function buildScriptPrompt(style: StyleId, idea: string, seconds: number, notes?: string): { system: string; user: string } {
  const words = Math.round(seconds * 2.1); const long = seconds > 70;
  const sv = STYLE_VOICE[style];
  const system = `Kamu penulis naskah voiceover video pendek (TikTok/Reels/Shorts) berbahasa Indonesia untuk video animasi gaya "${STYLES[style].name}".
${sv.write}
ATURAN:
- Panjang ±${words} kata (dibacakan ±${seconds} detik). JANGAN lebih dari ${Math.round(words * 1.1)} kata.
- Kalimat pertama adalah HOOK yang membuat penasaran (pertanyaan, fakta mengejutkan, atau situasi relatable).
- Setiap kalimat diakhiri titik, tanda tanya, atau tanda seru. Satu kalimat = satu gambaran yang bisa divisualkan. Panjang kalimat 5–14 kata.
- Bahasa sederhana, mudah diucapkan. Tanpa emoji, tanpa tagar, tanpa judul, tanpa label (seperti "Narator:" atau "[musik]"), tanpa tanda kurung.
- Fakta harus benar. Bila ragu, jangan sebut angka spesifik.
${long ? `- Karena cukup panjang, susun alurnya: hook → latar/konteks → 2–4 poin atau babak utama (masing-masing dengan contoh/kejadian konkret) → klimaks/temuan → penutup. Jaga rasa penasaran di tiap babak.\n` : ''}- Akhiri dengan kalimat penutup yang kuat (kesimpulan, pesan, atau ajakan singkat berkomentar).
Keluarkan NASKAH SAJA, dalam satu paragraf.`;
  const user = `Ide/topik: ${idea.trim()}${notes?.trim() ? `\nCatatan: ${notes.trim()}` : ''}\n\nTulis naskahnya sekarang.`;
  return { system, user };
}

/** bersihkan keluaran model menjadi naskah polos */
export function cleanScript(s: string): string {
  return s.replace(/```[a-z]*|```/gi, '').replace(/^\s*(naskah|judul|hook)\s*:\s*/gim, '').replace(/\*\*|__|#+\s*/g, '').replace(/\[[^\]]*\]|\([^)]*\)/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s*\n+\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

export async function generateScript(o: { style: StyleId; idea: string; seconds: number; notes?: string; generate?: GenFn; apiKey?: string; model?: string }): Promise<string> {
  const { system, user } = buildScriptPrompt(o.style, o.idea, o.seconds, o.notes);
  const target = Math.round(o.seconds * 2.1);
  let best = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const u = attempt === 0 ? user : `${user}\n\nNaskah sebelumnya TERLALU PENDEK (${countWords(best)} kata), padahal video harus ±${o.seconds} detik. Tulis ulang naskah LENGKAP sepanjang ±${target} kata (minimal ${Math.round(target * .9)} kata): tambah contoh, fakta, dan langkah. Naskah sebelumnya:\n${best}`;
    const s1 = await generateScriptOnce(o, system, u);
    if (countWords(s1) > countWords(best)) best = s1;
    if (countWords(best) >= target * .8) break;
  }
  if (!best) throw new Error('Gemini tidak mengembalikan naskah.'); return best;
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
