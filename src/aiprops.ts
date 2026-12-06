// Aset buatan AI (uji coba tahap 2 "perpustakaan aset yang tumbuh sendiri").
// AI tidak menulis kode program: ia hanya mengirim DATA gambar (daftar lapisan bentuk + nama warna palet).
// Data dicek ketat (validateAiProp), lalu digambar memakai alat gambar yang sama dengan aset buatan tangan
// (sh/fl/line/circ), sehingga otomatis ikut semua gaya: flat, whiteboard, stickman, paper cut.
import { Ctx, C, sh, fl, line, circ, hl, tube } from './core';
import { PROPS_ALL, PROP_NAMES, PROP_SYN, PropArgs } from './props';

export type AiLayer =
  | ['shape', string, string]          // bentuk berisi warna + garis tepi gelap
  | ['shade', string, string]          // isi tanpa garis tepi (bayangan / warna kedua)
  | ['line', string, number?]          // garis gelap saja (detail)
  | ['circle', number, number, number, string] // lingkaran berisi + garis tepi
  | ['tube', string, string, number]   // pipa/batang berwarna dengan tepi gelap (gagang, rangka, belalai)
  | ['shine', string];                 // garis sorotan putih
export interface AiProp { name: string; aka?: string[]; group?: string; layers: AiLayer[] }

export const AI_COLORS = ['white', 'cream', 'cream2', 'grey', 'steel', 'steel2', 'silver', 'yellow', 'yellow2', 'gold', 'gold2', 'orange', 'peach', 'coral', 'coral2', 'red', 'pink', 'pink2',
  'lav', 'lav2', 'purple', 'purple2', 'blue', 'blue2', 'sky', 'sky2', 'window', 'sea', 'sea2', 'deep', 'deep2', 'mint', 'mint2', 'green', 'green2', 'green3', 'leaf',
  'brown', 'brown2', 'wood', 'sand', 'sand2', 'rock', 'rock2', 'night', 'dark', 'dark2', 'bone', 'skin', 'skin2', 'money', 'money2'] as const;
const COLOR_SET = new Set<string>(AI_COLORS);

// ---------------------------------------------------------------- pengecekan
const PATH_RE = /^M[\sMLQCZmlqcz0-9.,-]*$/;
const LIM = 300;
function hexRgb(h: string) { const m = /^#?([0-9a-f]{6})$/i.exec(h.trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
/** warna tidak dikenal → warna palet terdekat */
function snapColor(c: any, errs: string[]): string | null {
  if (typeof c !== 'string') return null; const k = c.trim();
  if (COLOR_SET.has(k)) return k;
  const rgb = hexRgb(k); if (!rgb) { errs.push(`warna "${k}" tidak dikenal`); return 'grey'; }
  let best = 'grey', bd = 1e9;
  for (const n of AI_COLORS) { const q = hexRgb((C as any)[n])!; const d = (q[0] - rgb[0]) ** 2 + (q[1] - rgb[1]) ** 2 + (q[2] - rgb[2]) ** 2; if (d < bd) { bd = d; best = n; } }
  errs.push(`warna ${k} dipaskan ke ${best}`); return best;
}
function cleanPath(d: any, errs: string[]): string | null {
  if (typeof d !== 'string') return null; const s = d.trim().replace(/\s+/g, ' ');
  if (!s || s.length > 2000 || !PATH_RE.test(s)) { errs.push('path tidak valid dibuang'); return null; }
  const nums = s.match(/-?\d*\.?\d+/g) ?? []; if (nums.length < 4) { errs.push('path terlalu pendek'); return null; }
  if (nums.some(n => Math.abs(+n) > LIM)) { errs.push('path keluar kotak dibuang'); return null; }
  try { new Path2D(s); } catch { return null; }
  return s;
}
const num = (x: any) => typeof x === 'number' && isFinite(x) && Math.abs(x) <= LIM ? x : null;

/** cek & rapikan data dari AI. ok=false bila gambar tidak layak dipakai. */
export function validateAiProp(raw: any): { ok: boolean; prop?: AiProp; notes: string[] } {
  const notes: string[] = [];
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.layers)) return { ok: false, notes: ['bukan data gambar'] };
  const name = String(raw.name ?? '').toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
  if (name.length < 2) return { ok: false, notes: ['nama kosong'] };
  const layers: AiLayer[] = [];
  for (const L of raw.layers.slice(0, 60)) {
    if (!Array.isArray(L)) continue; const kind = L[0];
    if (kind === 'shape' || kind === 'shade') { const d = cleanPath(L[1], notes), c = snapColor(L[2], notes); if (d && c) layers.push([kind, d, c]); }
    else if (kind === 'line') { const d = cleanPath(L[1], notes); const w = num(L[2]); if (d) layers.push(['line', d, w ? Math.max(2, Math.min(14, w)) : 6]); }
    else if (kind === 'tube') { const d = cleanPath(L[1], notes), c = snapColor(L[2], notes), w = num(L[3]); if (d && c) layers.push(['tube', d, c, w ? Math.max(8, Math.min(60, w)) : 20]); }
    else if (kind === 'shine') { const d = cleanPath(L[1], notes); if (d) layers.push(['shine', d]); }
    else if (kind === 'circle') { const x = num(L[1]), y = num(L[2]), r = num(L[3]), c = snapColor(L[4], notes); if (x != null && y != null && r && r > 0 && c) layers.push(['circle', x, y, r, c]); }
    else notes.push(`lapisan "${kind}" tidak dikenal`);
  }
  const solid = layers.filter(l => l[0] === 'shape' || l[0] === 'circle' || l[0] === 'tube').length;
  if (solid < 1 || layers.length < 3) return { ok: false, notes: [...notes, 'terlalu sedikit bentuk'] };
  const aka = (Array.isArray(raw.aka) ? raw.aka : []).filter((x: any) => typeof x === 'string').map((x: string) => x.toLowerCase().trim()).filter(Boolean).slice(0, 8);
  return { ok: true, prop: { name, aka, group: typeof raw.group === 'string' ? raw.group : undefined, layers }, notes };
}

// ---------------------------------------------------------------- menggambar
export function drawAiProp(ctx: Ctx, p: AiProp, a?: PropArgs) {
  let first = true;
  for (const L of p.layers) {
    if (L[0] === 'shape') { sh(ctx, L[1], first && a?.color ? a.color : (C as any)[L[2]]); first = false; }
    else if (L[0] === 'shade') fl(ctx, L[1], (C as any)[L[2]]);
    else if (L[0] === 'line') line(ctx, L[1], L[2] ?? 6);
    else if (L[0] === 'circle') circ(ctx, L[1], L[2], L[3], (C as any)[L[4]]);
    else if (L[0] === 'tube') tube(ctx, L[1], (C as any)[L[2]], L[3]);
    else if (L[0] === 'shine') hl(ctx, L[1], 10);
  }
}

/** daftarkan aset AI supaya bisa dipilih rencana adegan (matchProp akan menemukannya) */
export function registerAiProp(p: AiProp) {
  if (!PROPS_ALL[p.name]) PROP_NAMES.push(p.name);
  PROPS_ALL[p.name] = (ctx, _t, a) => drawAiProp(ctx, p, a);
  for (const k of p.aka ?? []) for (const w of [k.replace(/\s+/g, '-'), ...k.split(/\s+/)]) if (w.length >= 3 && !PROPS_ALL[w] && !PROP_SYN[w]) PROP_SYN[w] = p.name;
}

// ---------------------------------------------------------------- perintah untuk AI
export function buildAiPropPrompt(name: string, context?: string): { system: string; user: string } {
  const system = `Kamu ilustrator aset untuk mesin animasi 2D. Gambarkan SATU benda sebagai DATA JSON (bukan SVG, bukan kode).

GAYA: ilustrasi kartun flat yang lucu dan sederhana, bentuk membulat, warna pastel dari palet, garis tepi gelap tebal (otomatis dari mesin), bayangan di sisi kanan/bawah memakai warna yang lebih gelap, satu sorotan putih kecil di kiri atas. Tanpa tulisan/huruf, tanpa wajah kecuali hewan.

KANVAS: titik tengah (0,0). x dan y dari -260 sampai 260 (y ke BAWAH positif). Benda mengisi ±400 px lebarnya ATAU tingginya. Benda yang berdiri di tanah: bagian bawahnya di y≈+180.

LAPISAN (digambar berurutan, belakang → depan), maks. 40:
- ["shape", "<path>", "<warna>"]  bentuk utama berisi warna + garis tepi
- ["shade", "<path>", "<warna>"]  warna kedua/bayangan TANPA garis tepi, di atas bentuk sebelumnya
- ["line", "<path>", <tebal 4-10>] garis detail gelap
- ["circle", x, y, r, "<warna>"]  lingkaran berisi + garis tepi (roda, jendela bulat, mata)
- ["tube", "<path>", "<warna>", <tebal 8-60>]  pipa/batang berwarna bertepi gelap (gagang, rangka sepeda, belalai, cincin)
- ["shine", "<path>"]  garis sorotan putih pendek
Lubang tidak bisa dibuat transparan: untuk cincin/gelang pakai "tube" melingkar.
PATH: hanya perintah huruf besar M, L, Q, C, Z dengan angka mutlak. Contoh: "M-100,50 L100,50 Q120,0 100,-50 Z".
WARNA (hanya nama ini): ${AI_COLORS.join(', ')}.

CONTOH (roket):
{"name":"rocket","aka":["roket"],"group":"kendaraan","layers":[
 ["shape","M-80,100 L-140,190 L-60,170 Z","coral"],["shape","M80,100 L140,190 L60,170 Z","coral"],
 ["shape","M0,-230 Q90,-130 80,60 L60,180 L-60,180 L-80,60 Q-90,-130 0,-230 Z","white"],
 ["shade","M30,-200 Q90,-120 80,60 L60,180 L30,180 Q60,0 30,-200 Z","steel2"],
 ["circle",0,-40,40,"window"],["shape","M-48,-150 Q0,-235 48,-150 Z","coral"],["shine","M-50,-100 Q-45,-160 -20,-190"]]}

CONTOH (rumah):
{"name":"house","aka":["rumah"],"group":"bangunan","layers":[
 ["shape","M-170,-60 L170,-60 L170,180 L-170,180 Z","cream"],["shade","M100,-60 L170,-60 L170,180 L100,180 Z","cream2"],
 ["shape","M-210,-50 L0,-220 L210,-50 Z","coral"],["shade","M0,-220 L210,-50 L130,-50 Z","coral2"],
 ["shape","M-40,60 L40,60 L40,180 L-40,180 Z","wood"],["shape","M-140,0 L-80,0 L-80,60 L-140,60 Z","window"],["line","M-110,0 L-110,60",5]]}

Balas JSON saja: {"name": "<nama inggris, huruf kecil, pakai -", "aka": ["<sebutan Indonesia/Inggris lain>"], "group": "<kelompok>", "layers": [...]}`;
  const user = `Gambarkan: ${name}${context ? `\nKalimat naskah: "${context}"` : ''}`;
  return { system, user };
}
