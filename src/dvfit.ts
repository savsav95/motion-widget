/**
 * Penata otomatis gaya Data Storytelling (dipanggil enliven). Tiap kalimat dibaca: angka (digit & kata bilangan),
 * tahun, persen, "X dari Y", naik/turun, kali lipat, daftar, sebab-akibat, perbandingan, pertanyaan, kutipan —
 * lalu dipilih bentuk gambar pensil yang cocok. Angka TIDAK PERNAH dikarang: hanya angka yang ada di naskah.
 * Kalimat tanpa angka tetap digambar (ikon sketsa, peta pikiran, alur, daftar centang, dua kolom, garis waktu…),
 * dan bentuk yang sama tidak dipakai berturut-turut.
 */
import type { Plan, Scene } from './motionlib';
import { findNumbers, OF_RE, edLayoutFor, edItems, sourceOf, type FoundNum } from './edfit';

const textOf = (plan: Plan, sc: Scene) => sc.text || (plan.subtitles ?? []).filter(c => c.end > sc.start + .1 && c.start < sc.end - .1).map(c => c.text).join(' ');
const STOP = new Set(['yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'untuk', 'dengan', 'akan', 'juga', 'ada', 'tidak', 'bisa', 'kita', 'kamu', 'anda', 'saya', 'karena', 'jadi', 'atau', 'pada', 'dalam', 'lebih', 'sudah', 'masih', 'agar', 'supaya', 'kalau', 'jika', 'bahwa', 'adalah', 'para', 'saat', 'tapi', 'namun', 'sangat', 'banyak', 'hanya', 'begitu', 'semua', 'mereka', 'kami', 'dia', 'ia', 'lagi', 'pun', 'nya', 'setiap', 'tiap', 'sampai', 'hingga', 'baru', 'saja', 'akhirnya', 'selalu', 'sering', 'pernah', 'sedang', 'telah', 'oleh', 'bagi', 'seperti', 'lalu', 'kemudian', 'menjadi', 'jadi', 'sebuah', 'seorang', 'satu', 'tahun', 'hari', 'kali', 'orang', 'bahkan', 'tetap', 'mulai', 'bukan', 'belum', 'harus', 'perlu', 'ingin', 'mau', 'apa', 'kenapa', 'mengapa', 'bagaimana', 'siapa', 'kapan', 'dimana', 'sebenarnya', 'ternyata', 'sekarang', 'dulu', 'nanti', 'besar', 'kecil', 'sambil', 'si', 'sang', 'pula', 'sekali', 'terus', 'benar', 'cukup', 'hampir', 'sekitar', 'paling', 'makin', 'semakin', 'secara', 'antara', 'tanpa', 'masing', 'beberapa', 'seluruh', 'pertama', 'kedua', 'ketiga', 'terakhir', 'mungkin', 'tentu', 'memang', 'justru', 'apalagi', 'walau', 'meski', 'setelah', 'sebelum', 'ketika', 'waktu', 'jangan']);
const YEAR_RE = /\b(1[5-9]\d\d|20\d\d)\b/g;
const UP_RE = /\b(naik|meningkat|melonjak|bertambah|tumbuh|melesat|menjadi|berubah|turun|menurun|anjlok|berkurang|merosot|susut)\b/i;
const DOWN_RE = /\b(turun|menurun|anjlok|berkurang|merosot|susut|hilang)\b/i;
const VS_RE = /\b(vs|versus|dibanding(kan)?|daripada|sedangkan|sementara itu|berbeda dengan|lawan)\b/i;
const NARR = ['icon', 'cluster', 'icon', 'note'];
const NUMW = '(?:nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|seratus|seribu|sejuta|belas|puluh|ratus|ribu|juta|miliar|triliun)';
/** teks tepat setelah sebuah angka (digit atau kata bilangan) */
const afterNum = (tx: string, n: FoundNum) => tx.slice(n.at).replace(new RegExp('^(?:Rp\\s?)?(?:[\\d.,]+\\s*)?(?:' + NUMW + '\\s*)*', 'i'), '');
/** frasa catatan: kalimat tanpa nama pelaku di depan ("Andi dan Sinta baru saja menikah" → "baru saja menikah") */
function notePhrase(tx: string): string {
  let s = tx.replace(/[“”"]/g, '').replace(/[.!?]+$/, '').split(/[,;:]/)[0].trim();
  s = s.replace(/^((?:[A-Z][a-z]+|dan|bersama|si|sang|pak|bu|mereka|kami|kita|dia|ia)\s+)+/, '');
  const ws = s.split(/\s+/).filter(Boolean).slice(0, 4); while (ws.length > 1 && STOP.has(ws[ws.length - 1].toLowerCase())) ws.pop();
  return ws.join(' ').toLowerCase();
}

/** kata penting (kata benda kira-kira) dari kalimat, urut kemunculan */
export function keyWords(tx: string, n = 4): string[] {
  const ws = tx.replace(/["“”'’]/g, '').split(/[\s,.;:!?()]+/).filter(Boolean);
  const out: string[] = []; const names: string[] = [];
  for (const [k, w] of ws.entries()) { if (k > 0 && /^[A-Z][a-z]+$/.test(w) && !STOP.has(w.toLowerCase())) { if (!names.includes(w)) names.push(w); continue; } if (k === 0 && /^[A-Z][a-z]+$/.test(w) && ws.slice(1).includes(w)) continue; const l = w.toLowerCase(); if (l.length < 4 || STOP.has(l) || /^\d/.test(l) || /^(me|ber|di|ter)\w{4,}(kan|i)?$/.test(l) && !/^(beras|bera|teras|meja|desa|dinas|dingin|dinding)/.test(l)) continue;
    if (!out.some(o => o.toLowerCase() === l)) out.push(w); if (out.length >= n) break; }
  return [...out, ...names].slice(0, n);
}
/** judul grafik pendek dari kalimat (2–6 kata), bukan salinan kalimat */
function headOf(tx: string): string {
  let s = tx.replace(/[“”"]/g, '').replace(/^(dan|tapi|namun|lalu|kemudian|bahkan|padahal|jadi|nah|ternyata|akhirnya|sementara itu)[,]?\s+/i, '');
  const parts = s.split(/[,;:—]|\s-\s/).map(x => x.trim()).filter(Boolean);
  s = (parts.find(x => !/^(menurut|kata|data|survei|laporan|riset|studi|penelitian|sumber)\b/i.test(x) && x.split(/\s+/).length >= 2) ?? parts[0] ?? '').replace(/[.!?]+$/, '').trim();
  let ws = s.split(/\s+/); const isN = (w: string) => /^(rp)?\d/i.test(w) || new RegExp('^' + NUMW + '$', 'i').test(w); const cut = ws.findIndex((w, k) => k >= 2 && isN(w) && !ws.slice(0, k).some(isN)); if (cut > 0) { ws = ws.slice(0, cut); while (ws.length > 2 && /^(dari|ke|sebesar|sebanyak|mencapai|hingga|sampai|hanya|ada|sekitar|rp|jadi|menjadi)$/i.test(ws[ws.length - 1])) ws.pop(); } const cj = ws.findIndex((w, k) => k >= 2 && /^(sambil|karena|sebab|tetapi|tapi|namun|sehingga|yang|agar|supaya|ketika|saat|padahal|meski|meskipun|walau|walaupun|lalu|kemudian|dan)$/i.test(w)); if (cj > 0) ws = ws.slice(0, cj);
  ws = ws.slice(0, 6); while (ws.length > 2 && STOP.has(ws[ws.length - 1].toLowerCase()) && !/^(kecil|besar|baru|lama|muda|tua)$/i.test(ws[ws.length - 1])) ws.pop();
  if (ws.length > 2 && /^(si|sang|para|sebuah|seorang|yang|di|ke|dari|untuk)$/i.test(ws[ws.length - 1])) ws.pop(); s = ws.join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
/** untuk persen: frasa setelah angka ("70% gaji habis untuk makan" → "gaji habis untuk makan") */
const pctOf = (ns: FoundNum[]) => ns[0]?.unit === '%';
function labelAfter(tx: string, n: FoundNum): string {
  let rest = tx.slice(n.at); const m = rest.match(/^.{0,40}?(persen|%)\s*/i); rest = (m ? rest.slice(m[0].length) : rest.replace(/^\S+\s*/, '')).replace(/^(dari|para|yang)\s+/i, '');
  const ws = rest.split(/[,.;:!?]/)[0].split(/\s+/).slice(0, 5); while (ws.length > 1 && STOP.has(ws[ws.length - 1].toLowerCase())) ws.pop(); return ws.join(' ');
}
/** label tiap angka: dua kata sebelum angka (tanpa kata kerja/penghubung) */
function labelBefore(tx: string, at: number): string {
  const seg = tx.slice(0, at).split(/[,;:.]|\bdan\b|\bsedangkan\b|\bsementara\b/i).pop() ?? '';
  const ws = seg.split(/\s+/).filter(w => w && !/^(terjual|sebanyak|sekitar|hanya|mencapai|sebesar|ada|yaitu|naik|turun|menjadi|jadi|dari|ke|dengan|adalah|sampai|hingga|yang|di|lewat|via|rp)$/i.test(w));
  return ws.slice(-2).join(' ').replace(/[^\p{L}\p{N} -]/gu, '').slice(0, 14);
}

export function enlivenDataviz(plan: Plan) {
  const S = plan.scenes; let prev = '';
  const all = S.map(sc => textOf(plan, sc)).join(' ');
  const pool = findNumbers(all).map(n => n.value);
  const honest = (v: number) => pool.some(p => [1, 1e3, 1e6, 1e9, 1e12].some(k => Math.abs(p - v * k) < 1e-6 * Math.max(1, Math.abs(p)) || Math.abs(p * k - v) < 1e-6 * Math.max(1, Math.abs(v))));
  S.forEach((sc, i) => {
    const o: any = (sc as any).dataviz ?? ((sc as any).dataviz = {}); const tx = textOf(plan, sc);
    const nums: FoundNum[] = findNumbers(tx).filter(n => n.unit === '%' || n.unit === 'x' || n.unit === 'Rp' || !(/^\s*(tahun|bulan|minggu|pekan|hari|jam|menit|detik|abad|dekade)\b(?!\s+(ini|lalu|depan|kemarin))/i.test(afterNum(tx, n)) || n.word && !n.unit && n.value <= 10 && /^\s*(cara|tips|langkah|hal|alasan|kebiasaan|tanda|jenis|macam|faktor|kunci|rahasia|trik|fakta|mitos|kesalahan|manfaat)\b/i.test(afterNum(tx, n)))); const years = [...new Set((tx.match(YEAR_RE) ?? []))];
    // angka dari Gemini hanya dipakai bila memang ada di naskah
    let vals: number[] = Array.isArray(o.values) ? o.values.map(Number).filter(Number.isFinite) : [];
    let labs: string[] = Array.isArray(o.labels) ? o.labels.map(String) : [];
    const keep = vals.map(honest); vals = vals.filter((_, k) => keep[k]); if (labs.length === keep.length) labs = labs.filter((_, k) => keep[k]);
    const pct = nums.filter(n => n.unit === '%'), times = nums.find(n => n.unit === 'x'); const of = tx.match(OF_RE);
    let chart: string = typeof o.chart === 'string' ? o.chart : '';
    if (!vals.length && nums.length) {
      vals = nums.map(n => n.value).slice(0, 12); o.unit = o.unit || (nums[0].unit === '%' || nums[0].unit === 'Rp' ? nums[0].unit : (nums[0].text.match(/\d\s+([a-z]+)$/i)?.[1] ?? nums[0].unit));
      if (/^(juta|ribu|miliar|triliun|jt|rb)$/i.test(o.unit) && nums[0].value >= 1000) o.unit = /\bRp|rupiah/i.test(tx) ? 'Rp' : '';
      if (!o.unit && !/\bRp|rupiah/i.test(tx)) { const after = afterNum(tx, nums[0]).match(/^\s*([a-z]{3,10})/i)?.[1]; if (after && !STOP.has(after.toLowerCase()) && !/^(dan|lalu|di|pada|dari|yang|menjadi|dalam|ke)$/i.test(after)) o.unit = after.toLowerCase(); }
      if (years.length === vals.length && years.length >= 2) labs = years; else labs = nums.map(n => labelBefore(tx, n.at));
      if (vals.length === 1 && pctOf(nums)) labs = [labelAfter(tx, nums[0])];
    }
    // naskah berangka menang atas bentuk naratif usulan Gemini; satuan & isian asal-asalan dirapikan
    if (vals.length && nums.length && /^(list|flow|versus|question|quote|timeline|cluster|icon|note)$/.test(chart)) chart = '';
    if (typeof o.unit === 'string' && /^(rupiah|idr|rp\.?)$/i.test(o.unit.trim())) o.unit = 'Rp';
    const junk = (x: any) => typeof x !== 'string' || !x.trim() || x.length > 42 || /(.)\1{4,}/.test(x);
    if (Array.isArray(o.items)) { o.items = o.items.filter((x: any) => !junk(x)); if (!o.items.length) delete o.items; } else delete o.items;
    if (o.source && junk(o.source)) delete o.source;
    if (o.icon != null && typeof o.icon !== 'string') delete o.icon;
    // pilih bentuk
    if (of && nums.length >= 2) { const a = nums[0].value, b = nums[1].value; if (a < b && b === 100) { chart = 'waffle'; vals = [a]; o.unit = '%'; labs = [of[3].toLowerCase()]; o.note = `${a} dari 100 ${of[3].toLowerCase()}`; } else if (a < b && b <= 100) { chart = 'people'; vals = [a, b]; o.unit = ''; labs = [of[3].toLowerCase()]; } }
    if (!chart || chart === 'note' || chart === 'number' || chart === 'compare' || chart === 'bar') {
      const n = vals.length;
      if (chart === 'people' || (chart === 'waffle' && of)) { /* sudah */ }
      else if (times && n <= 2) { chart = 'times'; vals = [times.value]; o.unit = 'x'; }
      else if (n === 1 && pct.length) chart = prev === 'pie' ? 'waffle' : prev === 'waffle' ? 'pie' : (i % 2 ? 'waffle' : 'pie');
      else if (n === 2 && UP_RE.test(tx) && !VS_RE.test(tx)) { chart = 'slope'; labs = years.length === 2 ? years : /\b(sekarang|kini|saat ini)\b/i.test(tx) || /\b(dulu|dahulu)\b/i.test(tx) ? ['dulu', 'sekarang'] : ['awal', 'akhir']; }
      else if (n === 2) chart = pct.length === 2 && Math.abs(vals[0] + vals[1] - 100) < .5 ? 'pie' : 'compare';
      else if (n >= 3 && years.length >= 3) chart = 'line';
      else if (n >= 3) chart = labs.filter(l => /\p{L}{3}/u.test(l)).length >= n - 1 ? 'hbar' : 'bar';
      else if (n === 1) chart = 'number';
    }
    const given = ['flow', 'list', 'versus', 'question', 'quote', 'timeline', 'cluster', 'icon'].includes(o.chart) && (o.chart === 'question' || o.chart === 'quote' || o.chart === 'icon' || (Array.isArray(o.items) && o.items.length >= 2));
    if (!vals.length && given) { chart = o.chart; if (chart === prev && (chart === 'icon' || chart === 'cluster')) chart = chart === 'icon' ? 'note' : 'icon'; }
    else if (!vals.length) {
      const lay = edLayoutFor(tx, i, S.length, []);
      let items = lay ? edItems(lay, tx) : null;
      if (lay === 'cause') { const c = tx.replace(/[.!?]+$/, '').match(/^(.*?)\b(karena|sebab)\b(.*)$/i);
        if (c && c[1].trim() && c[3].trim()) { const eff = c[1].split(/,|\b(?:tetapi|tapi|namun|sehingga|padahal)\b/i).map(x => x.trim()).filter(Boolean).pop() ?? c[1];
          const short = (x: string) => x.replace(/^(dan|lalu|setiap akhir bulan|akhirnya)\s+/i, '').split(/\s+/).slice(0, 6).join(' '); items = [short(c[3]), short(eff)]; } }
      chart = lay === 'timeline' && items ? 'timeline' : lay === 'cause' && items ? 'flow' : (lay === 'steps' || lay === 'list') && items && items.length >= 2 ? 'list'
        : (lay === 'compare' && items && items.length === 2) || (lay === 'myth' && items) ? 'versus' : lay === 'question' ? 'question' : /["“”]/.test(tx) || (lay === 'quote' && S.length > 2) ? 'quote' : '';
      if (items && items.length) o.items = items.slice(0, 4);
      if (lay === 'myth') o.items = ['MITOS: ' + (items?.[0] ?? ''), 'FAKTA: ' + (items?.[1] ?? '')];
      if (!chart) { const kw = keyWords(tx, 5); chart = NARR[(i + (kw.length >= 3 ? 1 : 0)) % NARR.length]; if (chart === 'cluster' && kw.length < 3) chart = 'icon'; o.items = kw; }
      if (chart === prev) chart = chart === 'icon' ? 'cluster' : chart === 'cluster' || chart === 'note' ? 'icon' : chart;
      if (chart === 'cluster' && (o.items ?? []).length < 3) chart = 'icon';
      if (chart === prev && chart === 'icon') chart = 'note';
      if (!o.note) o.note = notePhrase(tx) || keyWords(tx, 3).join(' ').toLowerCase();
    }
    o.chart = chart; o.values = vals; o.labels = labs.slice(0, vals.length || 12);
    if (!o.title || o.title.length < 3) o.title = headOf(tx);
    if (!o.source) { const s = sourceOf(tx); if (s) o.source = s; }
    if (!o.note && vals.length) {
      if (chart === 'slope') { const d = (vals[1] - vals[0]) / (Math.abs(vals[0]) || 1) * 100; o.note = (d > 0 ? 'naik ' : 'turun ') + Math.round(Math.abs(d)) + '%'; }
      else if (chart === 'people') o.note = `${vals[0]} dari ${vals[1]}`;
      else o.note = keyWords(tx, 2).join(' ').toLowerCase();
    }
    prev = chart;
  });
  if (!plan.outro && S.length) { const lt = textOf(plan, S[S.length - 1]); plan.outro = /\b(jadi|intinya|kesimpulan|artinya|ingat|mulai)\b/i.test(lt) ? headOf(lt.replace(/^.*?\b(jadi|intinya|kesimpulannya|artinya)[,]?\s+/i, '')) : 'Itu kata datanya'; }
  if (!plan.title) plan.title = headOf(textOf(plan, S[0] ?? ({} as any)) || '').split(/\s+/).slice(0, 5).join(' ');
  return plan;
}
