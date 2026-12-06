// Pencatat "aset yang belum ada": benda yang disebut naskah tetapi tidak punya gambar.
// Disimpan di browser (localStorage) dan bisa diteruskan ke aplikasi lewat mount({ onMissing }).
import { matchProp } from './props';

export interface MissingEntry { name: string; n: number; styles: string[]; last: number; sample?: string }
const KEY = 'motion.missing.v1';

/** rapikan daftar dari Gemini / benda tak dikenal → nama Inggris pendek, unik, belum ada asetnya */
export interface MissingItem { name: string; text?: string }
export function cleanMissing(list: any[]): MissingItem[] {
  const out: MissingItem[] = [];
  for (const it of Array.isArray(list) ? list : []) {
    const x = typeof it === 'string' ? it : it?.name, text = typeof it?.text === 'string' ? it.text : undefined;
    if (typeof x !== 'string') continue;
    const n = x.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/[\s_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
    if (n.length < 3 || out.some(o => o.name === n)) continue;
    const m = matchProp(n); if (m && m !== 'question') continue; // sudah ada gambarnya
    out.push({ name: n, text }); if (out.length >= 12) break;
  }
  return out;
}

export function getMissing(): MissingEntry[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return Object.values(v as Record<string, MissingEntry>).sort((a, b) => b.n - a.n || b.last - a.last); } catch { return []; }
}

export function recordMissing(items: MissingItem[], style: string) {
  if (!items.length) return;
  try {
    const v: Record<string, MissingEntry> = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const { name, text } of items) {
      const e = v[name] ?? (v[name] = { name, n: 0, styles: [], last: 0 });
      e.n++; e.last = Date.now(); if (!e.styles.includes(style)) e.styles.push(style); if (text) e.sample = text.slice(0, 120);
    }
    const keep = Object.values(v).sort((a, b) => b.last - a.last).slice(0, 300); // batasi ukuran
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keep.map(e => [e.name, e]))));
  } catch { /* penyimpanan diblokir: abaikan */ }
}

export function clearMissing() { try { localStorage.removeItem(KEY); } catch { /* abaikan */ } }

export function missingText(): string {
  return getMissing().map(e => `${e.name}\t${e.n}x\t${e.styles.join(',')}${e.sample ? `\t"${e.sample}"` : ''}`).join('\n');
}
