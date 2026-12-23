/**
 * Variasi antar video: pilihan tampilan (warna, font, latar, musik, penampilan tokoh…) diacak per video
 * dan menghindari pilihan yang dipakai di ±10 video terakhir di perangkat ini (localStorage, tidak dikirim ke mana pun).
 *
 * Pemakaian:
 *  - `beginVariety()` di awal pembuatan rencana, `commitVariety()` setelah selesai (menyimpan riwayat).
 *  - `once(cat, opts, r)`  : satu nilai untuk seluruh video (dipanggil berulang → nilai sama), hindari yang baru dipakai.
 *  - `fresh(cat, opts, r)` : nilai baru tiap panggilan (mis. warna baju tiap tokoh), hindari yang baru dipakai.
 */
type R = () => number;
const KEY = 'mw-variety-v1'; const KEEP = 14;
let mem: Record<string, string[]> | null = null;
let pending: Record<string, string[]> = {};
let memo: Record<string, string> = {};
let kept = new Map<string, unknown>();

function store(): Storage | null { try { return (globalThis as any).localStorage ?? null; } catch { return null; } }
function load(): Record<string, string[]> {
  if (mem) return mem;
  try { const s = store()?.getItem(KEY); const j = s ? JSON.parse(s) : {}; mem = j && typeof j === 'object' ? j : {}; } catch { mem = {}; }
  return mem!;
}
/** riwayat kategori: terbaru di depan (riwayat lama + pilihan video yang sedang dibuat) */
export function recentOf(cat: string): string[] { return [...(pending[cat] ?? []).slice().reverse(), ...(load()[cat] ?? [])]; }

/** bobot pilihan: belum dipakai = 1, baru saja dipakai = hampir 0, makin lama makin pulih */
function weigh(cat: string, opts: readonly (string | number)[]): number[] {
  const rec = recentOf(cat);
  return opts.map(o => { const i = rec.indexOf(String(o)); return i < 0 ? 1 : Math.min(1, .02 + i * .07); });
}
function draw<T extends string | number>(cat: string, opts: readonly T[], r: R): T {
  if (opts.length <= 1) return opts[0];
  const w = weigh(cat, opts); let s = w.reduce((a, b) => a + b, 0) * r();
  for (let k = 0; k < opts.length; k++) { s -= w[k]; if (s <= 0) return opts[k]; }
  return opts[opts.length - 1];
}
export function noteVariety(cat: string, v: string | number) { (pending[cat] ??= []).push(String(v)); }

/** satu nilai per video untuk kategori ini */
export function once<T extends string | number>(cat: string, opts: readonly T[], r: R = Math.random): T {
  if (cat in memo) { const m = opts.find(o => String(o) === memo[cat]); if (m !== undefined) return m; }
  const v = draw(cat, opts, r); memo[cat] = String(v); noteVariety(cat, v); return v;
}
/** nilai baru tiap panggilan, menghindari yang baru dipakai (termasuk di video ini) */
export function fresh<T extends string | number>(cat: string, opts: readonly T[], r: R = Math.random): T {
  const v = draw(cat, opts, r); noteVariety(cat, v); return v;
}
/** angka acak per video (untuk pilihan saat render yang harus sama di pratinjau & ekspor) */
export function newSeed(r: R = Math.random): number { return 1 + Math.floor(r() * 2147483646); }

/** nilai yang sama untuk kunci ini selama satu video (mis. penampilan tokoh bernama di semua bagian video panjang) */
export function keep<T>(key: string, make: () => T): T { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) as T; }
export function beginVariety() { pending = {}; memo = {}; kept = new Map(); }
/** simpan pilihan video ini ke riwayat perangkat */
export function commitVariety() {
  const m = load();
  for (const [c, vs] of Object.entries(pending)) m[c] = [...new Set([...vs.slice().reverse(), ...(m[c] ?? [])])].slice(0, KEEP);
  pending = {}; memo = {}; kept = new Map();
  try { store()?.setItem(KEY, JSON.stringify(m)); } catch { /* penyimpanan penuh / diblokir: abaikan */ }
}
/** batalkan pilihan yang belum disimpan (mis. ubah satu adegan) */
/** pilih sekarang & langsung simpan (dipakai sebelum generatePlan, mis. pola naskah) */
export function pickNow<T extends string | number>(cat: string, opts: readonly T[], r: R = Math.random): T {
  const v = draw(cat, opts, r); const m = load(); m[cat] = [String(v), ...(m[cat] ?? []).filter(x => x !== String(v))].slice(0, KEEP);
  try { store()?.setItem(KEY, JSON.stringify(m)); } catch { /* penyimpanan penuh/terkunci */ } return v;
}
export function dropVariety() { pending = {}; memo = {}; kept = new Map(); }
