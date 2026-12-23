/**
 * Penata otomatis gaya Editorial (dipanggil enliven): memecah kalimat panjang, memilih tata letak
 * (termasuk ritme beat / kata raksasa / tumpukan), butir, angka (kata bilangan → digit), grafik angka,
 * sumber data, transisi (grow = blok aksen jadi latar berikutnya), satu aksen & satu tekstur per video.
 */
import { once } from './variety';
import type { Plan, Scene } from './motionlib';
import { wordOnsets } from './wordsync';

type R = () => number;
const pickOf = <T,>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];
const textOf = (plan: Plan, sc: Scene) => sc.text || (plan.subtitles ?? []).filter(c => c.end > sc.start + .1 && c.start < sc.end - .1).map(c => c.text).join(' ');

const ED_TRANS = ['grow', 'wipe', 'grow', 'circle', 'whip', 'scale', 'bars', 'diagonal', 'shutter'] as const;
const ED_STOP = new Set(['yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'untuk', 'dengan', 'akan', 'juga', 'ada', 'tidak', 'bisa', 'kita', 'kamu', 'anda', 'saya', 'karena', 'jadi', 'atau', 'pada', 'dalam', 'lebih', 'sudah', 'masih', 'agar', 'supaya', 'kalau', 'jika', 'bahwa', 'adalah', 'para', 'saat', 'tapi', 'namun', 'sangat', 'banyak', 'hanya', 'begitu', 'semua', 'mereka', 'kami', 'dia', 'ia', 'lagi', 'pun', 'nya']);
const ITEM_LAY = ['list', 'compare', 'steps', 'timeline', 'cause', 'myth'];
const shortItem = (x: string, n = 6) => x.trim().replace(/^(dan|lalu|kemudian|setelah itu|pertama|kedua|ketiga|terakhir|yaitu|yakni)[,:]?\s+/i, '').replace(/[.,!?;:]+$/, '').split(/\s+/).slice(0, n).join(' ');

// ---------- bilangan ----------
const UNIT: Record<string, number> = { nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9 };
const SPECIAL: Record<string, number> = { sepuluh: 10, sebelas: 11, seratus: 100 };
const BIG: Record<string, number> = { ribu: 1e3, juta: 1e6, miliar: 1e9, triliun: 1e12 };
const SBIG: Record<string, number> = { seribu: 1e3, sejuta: 1e6, semiliar: 1e9 };
const fmtBig = (v: number) => v >= 1e12 && v % 1e11 === 0 ? (v / 1e12).toString().replace('.', ',') + ' triliun' : v >= 1e9 && v % 1e8 === 0 ? (v / 1e9).toString().replace('.', ',') + ' miliar'
  : v >= 1e6 && v % 1e5 === 0 ? (v / 1e6).toString().replace('.', ',') + ' juta' : v >= 1e4 && v % 1e3 === 0 ? v / 1e3 + ' ribu' : v >= 1000 ? v.toLocaleString('id-ID') : String(v);
export interface FoundNum { text: string; value: number; at: number; unit: string; word?: boolean; }
/** semua angka di kalimat, baik digit ("70%", "Rp2 juta") maupun kata ("tujuh puluh persen", "sepuluh ribu rupiah") */
export function findNumbers(tx: string): FoundNum[] {
  const out: FoundNum[] = [];
  const re = /(Rp\s?)?(\d+(?:[.,]\d+)*)\s?(%|persen|x\b|kali|triliun|miliar|juta|ribu|rupiah)?/gi; let m;
  while ((m = re.exec(tx))) { let raw = m[2]; if (/^(1[5-9]\d\d|20\d\d)$/.test(raw) && !m[3]) continue; // tahun
    let unit = (m[3] ?? '').toLowerCase(); const rpAfter = unit in BIG && /^\s*rupiah\b/i.test(tx.slice(m.index + m[0].length)); if (rpAfter) unit = unit;  const v = parseFloat(/^\d{1,3}(\.\d{3})+$/.test(raw) ? raw.replace(/\./g, '') : raw.replace(',', '.'));
    const pre = m[1] || unit === 'rupiah' || rpAfter ? 'Rp' : ''; const post = unit === 'persen' || unit === '%' ? '%' : unit === 'kali' || unit === 'x' ? 'x' : unit && unit !== 'rupiah' ? ' ' + unit : '';
    out.push({ text: pre + raw + post, value: v * (BIG[unit] ?? 1), at: m.index, unit: post.trim() === '%' || post.trim() === 'x' || !pre ? post.trim() : 'Rp' }); }
  // pecahan kata: setengah/separuh/sepertiga/seperempat/dua pertiga/tiga perempat → persen
  const FR: Record<string, number> = { setengah: 50, separuh: 50, sepertiga: 33, seperempat: 25, 'dua pertiga': 67, 'tiga perempat': 75 };
  for (const f of tx.matchAll(/\b(setengah|separuh|sepertiga|seperempat|dua pertiga|tiga perempat)\b(?!\s+(juta|miliar|ribu|triliun|persen|jam|hari|kali))/gi)) {
    const before = tx.slice(0, f.index).match(/(\S+)\s*$/)?.[1]?.toLowerCase() ?? ''; if (/^(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|\d+)$/.test(before) && /^setengah$/i.test(f[1])) continue;
    const v = FR[f[1].toLowerCase()]; out.push({ text: v + '%', value: v, at: f.index!, unit: '%', word: true }); }
  const toks = [...tx.matchAll(/[A-Za-z]+/g)];
  for (let i = 0; i < toks.length; i++) {
    const w0 = toks[i][0].toLowerCase(); if (/^(pertiga|perempat)$/i.test(toks[i + 1]?.[0] ?? '')) { i++; continue; } if (!(w0 in UNIT || w0 in SPECIAL || w0 in SBIG) || w0 === 'satu' && !/^(juta|miliar|ribu|persen|kali|setengah)$/i.test(toks[i + 1]?.[0] ?? '')) continue;
    let total = 0, cur = 0, last = 0, j = i, any = false;
    for (; j < toks.length; j++) { const w = toks[j][0].toLowerCase();
      if (w in UNIT) { cur += UNIT[w]; last = UNIT[w]; } else if (w in SPECIAL) { cur += SPECIAL[w]; last = SPECIAL[w]; }
      else if (w === 'belas') { cur += 10; } else if (w === 'setengah' && any) { cur += .5; last = 0; } else if (w === 'puluh') { cur = cur - last + last * 10; last = 0; } else if (w === 'ratus') { cur = cur - last + last * 100; last = 0; }
      else if (w in SBIG) { total += SBIG[w]; } else if (w in BIG) { total += (cur || 1) * BIG[w]; cur = 0; last = 0; } else break; any = true; }
    if (!any) continue; const v = total + cur; const nx = (toks[j]?.[0] ?? '').toLowerCase();
    if (v < 2 && nx !== 'persen' && !(v % 1) ) { i = j - 1; continue; }
    const rp = nx === 'rupiah' || /^\s*rupiah\b/i.test(tx.slice((toks[j]?.index ?? 0) + nx.length)) && toks[j - 1] && toks[j - 1][0].toLowerCase() in BIG; const post = nx === 'persen' ? '%' : nx === 'kali' || nx === 'lipat' ? 'x' : '';
    out.push({ text: (rp ? 'Rp' : '') + (post ? String(v).replace('.', ',') : fmtBig(v)) + post, value: v, at: toks[i].index!, unit: post || (rp ? 'Rp' : ''), word: true }); i = j - 1;
  }
  return out.sort((a, b) => a.at - b.at);
}

export const OF_RE = /(\S+)\s+dari\s+(\S+)\s+(orang|warga|penduduk|anak|pekerja|karyawan|siswa|mahasiswa|perempuan|wanita|pria|keluarga|pengguna|responden|rumah|anak muda|remaja)/i;
/** tebak tata letak dari isi kalimat */
export function edLayoutFor(tx: string, i: number, n: number, nums: FoundNum[]): string | null {
  const years = tx.match(/\b(1[5-9]\d\d|20\d\d)\b/g) ?? [];
  if (new Set(years).size >= 2) return 'timeline';
  if (/\b(mitos|katanya|banyak yang (mengira|percaya|bilang)|anggapan)\b/i.test(tx) && /\b(padahal|faktanya|fakta|ternyata|sebenarnya|nyatanya)\b/i.test(tx)) return 'myth';
  if (/\b(karena|sebab|akibat(nya)?|sehingga|menyebabkan|membuat|berdampak|dampaknya)\b/i.test(tx) && tx.split(/\s+/).length >= 7) return 'cause';
  if (/\b(langkah|pertama|lalu|kemudian|setelah itu|terakhir)\b/i.test(tx) && tx.split(/,|\blalu\b|\bkemudian\b|\bsetelah itu\b/i).length >= 3) return 'steps';
  if (/\?\s*$/.test(tx) || (i === 0 && /^(apa|kenapa|mengapa|bagaimana|pernah(kah)?|siapa|benarkah)\b/i.test(tx))) return 'question';
  if (/\b(pertama|kedua|ketiga|cara|tips|yaitu|antara lain)\b/i.test(tx) && tx.split(/,|\bdan\b/).length >= 3) return 'list';
  if (OF_RE.test(tx) || nums.some(n => !(n.word && !n.unit && n.value <= 10))) return 'number';
  if (/\b(vs|versus|dibanding(kan)?|daripada|dulu|sekarang)\b/i.test(tx)) return 'compare';
  if (/\b(pertama|kedua|ketiga|cara|tips|yaitu|antara lain)\b/i.test(tx)) return 'list';
  if (i === n - 1) return 'quote';
  return null;
}
export function edItems(lay: string, tx: string): string[] | null {
  const clean = tx.replace(/[.!?]+$/, '');
  if (lay === 'timeline') { const out: string[] = []; const re = /\b(1[5-9]\d\d|20\d\d)\b([^,;.]*)/g; let m; while ((m = re.exec(clean)) && out.length < 4) { const rest = m[2].replace(/^\s*(,|—|-|:)?\s*/, ''); out.push((m[1] + ' ' + shortItem(rest.replace(/^(saat|ketika|lalu|kemudian)\s+/i, ''), 3)).trim()); } return out.length >= 2 ? out : null; }
  if (lay === 'myth') { const m = clean.split(/\b(?:padahal|faktanya|ternyata|sebenarnya|nyatanya)\b,?/i); if (m.length >= 2) return [shortItem(m[0].replace(/\b(mitos|katanya|banyak yang (mengira|percaya|bilang)|anggapan)\b:?/i, ''), 7), shortItem(m[1], 7)]; return null; }
  if (lay === 'cause') { const m = clean.match(/^(.*?)\b(sehingga|menyebabkan|akibatnya|berdampak|dampaknya|membuat)\b(.*)$/i); if (m && m[1].trim() && m[3].trim()) return [shortItem(m[1], 6), shortItem(m[3], 6)];
    const c = clean.match(/^(.*?)\b(karena|sebab)\b(.*)$/i); if (c && c[1].trim() && c[3].trim()) return [shortItem(c[3], 6), shortItem(c[1], 6)]; return null; }
  if (lay === 'steps') { const parts = clean.replace(/^[^:]{0,40}:\s*/, '').split(/,|;|\blalu\b|\bkemudian\b|\bsetelah itu\b|\bdan terakhir\b/i).map(x => shortItem(x, 5)).filter(x => x.length > 2); return parts.length >= 2 ? parts.slice(-3) : null; }
  if (lay === 'list') { const parts = clean.replace(/^.*?(yaitu|yakni|antara lain|:)\s*/i, '').split(/,|\bdan\b|;/).map(x => shortItem(x, 5)).filter(x => x.length > 2); return parts.length >= 2 ? parts.slice(0, 3) : null; }
  if (lay === 'compare') { const parts = clean.split(/\b(?:vs|versus|dibanding(?:kan)?|daripada|sekarang|bukan)\b|,/i).map(x => shortItem(x, 6)).filter(Boolean); return parts.length >= 2 ? parts.slice(0, 2) : null; }
  return [];
}
/** sumber data yang disebut naskah: "menurut BPS", "data Bank Dunia", "survei Katadata 2024" */
export function sourceOf(tx: string): string | undefined {
  const m = tx.match(/\b(?:[Mm]enurut|[Kk]ata|[Dd]ata|[Ss]urvei|[Ll]aporan|[Rr]iset|[Ss]tudi|[Pp]enelitian|[Ss]umber:?)\s+(?:dari\s+)?((?:[A-Z][\w&.-]*|\d{4})(?:\s+(?:[A-Z][\w&.-]*|\d{4})){0,3})/);
  return m ? m[1].replace(/[.,]+$/, '') : undefined;
}

/** pecah kalimat panjang (>16 kata, >6,5 dtk) jadi dua adegan di koma/kata sambung terdekat dari tengah */
function splitLong(plan: Plan) {
  const out: Scene[] = [];
  for (const sc of plan.scenes) {
    const tx = textOf(plan, sc); const ws = tx.split(/\s+/).filter(Boolean); const e: any = sc.editorial ?? {};
    if (ws.length <= 16 || sc.end - sc.start < 6.5 || ITEM_LAY.includes(e.layout) || e.layout === 'number') { out.push(sc); continue; }
    let best = -1, bd = 1e9; const n = ws.length;
    ws.forEach((w, i) => { if (i < n * .35 || i > n * .65) return; const cut = /[,;:]$/.test(w) ? i + 1 : /^(tetapi|tapi|namun|sehingga|karena|lalu|kemudian|padahal|bahkan|sedangkan)$/i.test(ws[i + 1] ?? '') ? i + 1 : -1;
      if (cut > 0 && Math.abs(cut - n / 2) < bd) { bd = Math.abs(cut - n / 2); best = cut; } });
    if (best < 0) { out.push(sc); continue; }
    const at = wordOnsets(ws, sc.start, sc.end)[best] - .05; const a = ws.slice(0, best).join(' '), b = ws.slice(best).join(' ');
    const headIn = (t: string) => !e.head || e.head.split(/\s+/).every((h: string) => t.toLowerCase().includes(h.toLowerCase()));
    out.push({ ...sc, end: at, text: a, editorial: headIn(a) ? { ...e, transition: e.transition ?? 'grow' } : { transition: 'grow' } } as Scene);
    out.push({ ...sc, start: at, text: b, editorial: headIn(a) ? { accent: e.accent } : { ...e } } as Scene);
  }
  plan.scenes = out;
}

export function enlivenEditorial(plan: Plan, r: R) {
  splitLong(plan);
  const S = plan.scenes; let prevLay = '', prevBg = '', pctN = 0, beats = -9;
  // aksen & tekstur: acak per video, menghindari video-video sebelumnya (pilihan pengguna plan.edAccent/edTexture tetap menang saat render)
  const accent = once('ed:accent', ['yellow', 'orange', 'lime', 'cyan', 'pink'] as const, r);
  const texture = once('ed:texture', ['paper', 'grain', 'gradient', 'none', 'paper', 'grain'] as const, r);
  S.forEach((sc, i) => {
    const e = sc.editorial ?? (sc.editorial = {}); const tx = textOf(plan, sc); const words = tx.split(/\s+/).filter(Boolean); const dur = sc.end - sc.start;
    const nums = findNumbers(tx);
    const autoHead = !e.head;
    if (!e.head) { const key = words.filter(w => !ED_STOP.has(w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))); e.head = (key.length >= 2 ? key : words).slice(0, words.length <= 6 ? 6 : 5).join(' ').replace(/[.,!?;:]+$/, ''); }
    if (!e.layout || (e.layout === prevLay && !ITEM_LAY.includes(e.layout) && e.layout !== 'number')) {
      let want = edLayoutFor(tx, i, S.length, nums);
      // ritme: kalimat pendek & tegas → kata demi kata (beat), maks. sekali tiap 3 adegan
      if ((!want || want === 'quote') && i > 0 && words.length <= 6 && dur <= 3.4 && i - beats >= 3 && (/!\s*$/.test(tx) || r() < .6)) { want = 'beat'; beats = i; }
      if (!want) { const pool = ['headline', 'split', 'giant', 'stack'].filter(l => l !== prevLay && (l !== 'stack' || e.head!.split(/\s+/).length >= 3) && (l !== 'giant' || words.length <= 12)); want = pickOf(r, pool); }
      if (want === prevLay && !ITEM_LAY.includes(want) && want !== 'number') want = want === 'split' ? 'headline' : 'split';
      e.layout = want as any;
    }
    if (e.layout === 'number' && !e.number) { const big = nums.filter(n => !(n.word && !n.unit && n.value <= 10)); if (big.length || OF_RE.test(tx)) e.number = (big[0] ?? nums[0])?.text ?? ''; else e.layout = 'headline'; }
    if (e.layout === 'number' && !e.viz) { // grafik angka
      const ofM = tx.match(OF_RE);
      const asNum = (w: string) => findNumbers(w)[0]?.value ?? (findNumbers(w + ' ')[0]?.value);
      if (ofM) { const a = asNum(ofM[1]), b = asNum(ofM[2]); if (a && b && a < b && b <= 100) { e.number = `${a} dari ${b}`; e.of = b; e.viz = 'people'; } }
      if (!e.viz && nums.length >= 2 && /\b(dari|menjadi|jadi|ke|naik|turun|melonjak|anjlok)\b/i.test(tx) && nums[0].unit === nums[1].unit) { e.number2 = nums[0].text; e.number = nums[1].text; e.viz = 'pair'; }
      if (!e.viz && /%$/.test(e.number ?? '')) { e.viz = pctN++ % 2 ? 'bar' : 'donut'; }
      if (!e.viz && /\b(naik|meningkat|tumbuh|melonjak|bertambah|melambung)\b/i.test(tx)) { e.viz = 'line'; e.trend = 'up'; }
      if (!e.viz && /\b(turun|menurun|merosot|anjlok|berkurang|susut)\b/i.test(tx)) { e.viz = 'line'; e.trend = 'down'; }
    }
    if (!e.source) e.source = sourceOf(tx);
    if (autoHead && e.layout === 'number') { // judul angka = kata penting setelah membuang sumber & bilangan
      const rest = tx.replace(/\b([Mm]enurut|[Kk]ata|[Dd]ata|[Ss]urvei|[Ll]aporan)\s+[A-Z][^,]*,?/g, '').replace(/\b(se|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|\d+)\s+(tahun|bulan|minggu|hari|jam|menit)\b/gi, ' ').replace(/\b(menjadi|jadi|dalam|sekitar|hampir|sebesar|sebanyak)\b/gi, ' ').replace(/(Rp\s?)?\d+(?:[.,]\d+)*\s?(%|persen|x\b|kali|juta|ribu|miliar|triliun)?/gi, ' ')
        .replace(/\b(se|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|belas|puluh|ratus|seratus|ribu|seribu|juta|miliar|triliun|persen|lipat|kali|rupiah)\b/gi, ' ').replace(/^\s*dari\s+/i, '');
      const key = rest.split(/\s+/).filter(w => w && !ED_STOP.has(w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))); if (key.length >= 2) e.head = key.slice(0, 5).join(' ').replace(/[.,!?;:]+$/, ''); }
    if (ITEM_LAY.includes(e.layout!) && !((e.items?.length ?? 0) >= 2)) { const it = edItems(e.layout!, tx); if (it && it.length >= 2) e.items = it; else e.layout = (prevLay === 'split' ? 'headline' : 'split') as any; }
    // judul singkat untuk tata letak berbutir yang dipilih otomatis (agar tidak mengulang isi butir)
    if (autoHead && e.items?.length) { const pre = tx.match(/^([^:]{3,40}):/);
      if (e.layout === 'myth') { e.head = 'Mitos atau fakta?'; e.emph = 'fakta?'; }
      else if (e.layout === 'cause') { e.head = 'Sebab dan akibat'; e.emph = 'akibat'; }
      else if ((e.layout === 'steps' || e.layout === 'list') && pre) { e.head = pre[1].trim(); e.emph = undefined; } }
    // ikon dipilih saat menggambar dari kamus ed-icons (kata di kalimat); nama dari Gemini dipertahankan bila bentuknya nama ikon
    if (e.icon && !/^[a-z0-9-]+$/.test(e.icon)) e.icon = undefined;
    e.accent = accent; if (i === 0) e.texture = texture;
    if (!e.bg || e.bg === prevBg && e.bg !== 'white') e.bg = i === 0 ? (r() < .5 ? 'black' : 'accent') : e.layout === 'beat' ? 'black' : r() < .15 ? 'black' : r() < .1 ? 'accent' : r() < .55 ? 'white' : 'gray';
    if (!e.transition) e.transition = e.layout === 'beat' ? 'cut' : ED_TRANS[Math.floor(r() * ED_TRANS.length)];
    prevLay = e.layout!; prevBg = e.bg!;
  });
  if (!plan.title && S[0]) plan.title = (S[0].editorial?.head ?? '').split(/\s+/).slice(0, 4).join(' ');
  if (!plan.outro && S.length) plan.outro = (S[S.length - 1].editorial?.head ?? '').split(/\s+/).slice(0, 5).join(' ');
  return plan;
}
