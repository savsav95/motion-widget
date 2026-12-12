/**
 * Penyelaras kata ↔ suara untuk gaya teks (Kinetic Typography, Editorial).
 * Bila ada amplop suara VO (`plan.voiceEnv`, 50 nilai/dtk, sudah digeser voOffset), waktu tiap kata
 * dihitung dari bagian yang benar-benar bersuara: jeda dilewati, kata dibagi menurut jumlah suku katanya.
 * Tanpa audio: dibagi rata menurut suku kata di dalam rentang kalimat.
 */
let ENV: number[] | undefined;
const cache = new Map<string, number[]>();
export function setVoice(env?: number[]) { if (env !== ENV) { ENV = env; cache.clear(); } }

export const normWord = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** perkiraan suku kata (angka dibaca panjang) */
export function syl(w: string): number {
  const d = w.replace(/[^0-9]/g, '');
  if (d) return Math.max(2, d.length * 2 + (/[%]/.test(w) ? 2 : 0));
  const v = w.toLowerCase().match(/[aiueoéè]+/g); return Math.max(1, v ? v.length : 1);
}

/** waktu mulai tiap kata `words` (urutan kalimat) di dalam [start, end] */
export function wordOnsets(words: string[], start: number, end: number): number[] {
  const key = words.join(' ') + '|' + start.toFixed(2) + '|' + end.toFixed(2) + '|' + (ENV ? ENV.length : 0);
  const c = cache.get(key); if (c) return c;
  const n = words.length; if (!n) return [];
  const wts = words.map(syl); const tot = wts.reduce((a, b) => a + b, 0);
  const cum: number[] = []; let acc = 0; for (const w of wts) { cum.push(acc / tot); acc += w; }
  let out: number[] | null = null;
  if (ENV && ENV.length) {
    const R = 50, a = Math.max(0, Math.floor(start * R)), b = Math.min(ENV.length, Math.ceil(end * R));
    if (b - a > 10) {
      const seg = ENV.slice(a, b); const mx = Math.max(...seg);
      if (mx > 1e-4) {
        const thr = mx * .12; const act: number[] = seg.map(x => x > thr ? 1 : 0);
        // tutup lubang pendek (<120 ms) di tengah kata
        for (let i = 0; i < act.length; i++) if (!act[i]) { let j = i; while (j < act.length && !act[j]) j++; if (j - i < 6 && i > 0 && j < act.length) for (let k = i; k < j; k++) act[k] = 1; i = j; }
        const total = act.reduce((x, y) => x + y, 0);
        if (total > 8) {
          const at = (f: number) => { const target = f * total; let s = 0; for (let i = 0; i < act.length; i++) { if (act[i]) { if (s >= target) return (a + i) / R; s++; } } return (a + act.length) / R; };
          out = cum.map(f => at(f) - .04);
        }
      }
    }
  }
  if (!out) { const s0 = start + .08, span = Math.max(.5, end - start - .35); out = cum.map(f => s0 + span * f); }
  cache.set(key, out); return out;
}

/** potongan subtitle diselaraskan ke suara: tiap potongan muncul saat kata pertamanya diucapkan (jeda narator dilewati).
 *  Potongan satu kalimat dikenali dari tanda baca akhir (. ! ? …) di potongan sebelumnya. */
const cueCache = new WeakMap<object, { env?: number[]; out: { start: number; end: number; text: string }[] }>();
export function syncCues<T extends { start: number; end: number; text: string }>(cues: T[]): T[] {
  if (!ENV || !ENV.length || !cues.length) return cues; const hit = cueCache.get(cues); if (hit && hit.env === ENV) return hit.out as T[];
  const out = cues.map(c => ({ ...c })); let g0 = 0;
  for (let i = 0; i < out.length; i++) {
    const endS = /[.!?…]["'”’)]*$/.test(out[i].text.trim()) || i === out.length - 1 || out[i + 1].start - out[i].end > .3;
    if (!endS) continue; const grp = out.slice(g0, i + 1); const s = grp[0].start, e = grp[grp.length - 1].end;
    const toks: string[] = []; const firstTok: number[] = []; for (const c of grp) { firstTok.push(toks.length); toks.push(...c.text.split(/\s+/).filter(Boolean)); }
    const on = wordOnsets(toks, s, e);
    grp.forEach((c, k) => { c.start = k === 0 ? s : Math.max(grp[k - 1].start + .25, Math.min(e - .3, on[firstTok[k]] - .05)); });
    grp.forEach((c, k) => { c.end = k < grp.length - 1 ? grp[k + 1].start : e; });
    g0 = i + 1;
  }
  cueCache.set(cues, { env: ENV, out }); return out as T[];
}
/** waktu kata-kata `sub` (bagian kalimat) diucapkan; dicari berurutan di dalam kalimat */
export function subOnsets(sub: string[], sentence: string, start: number, end: number): number[] {
  const toks = sentence.split(/\s+/).filter(Boolean); const on = wordOnsets(toks, start, end);
  let from = 0, last = start + .1;
  return sub.map(w => {
    const k = toks.findIndex((x, i) => i >= from && normWord(x) === normWord(w) && normWord(w) !== '');
    if (k >= 0) { from = k + 1; last = on[k]; return last; }
    last = Math.min(end - .3, last + .15); return last;
  });
}
/** waktu sebuah frasa mulai diucapkan (kata pertama yang cocok) */
export function phraseOnset(phrase: string, sentence: string, start: number, end: number, fallback: number): number {
  const ws = phrase.split(/\s+/).map(normWord).filter(w => w.length > 1); if (!ws.length) return fallback;
  const toks = sentence.split(/\s+/).filter(Boolean); const on = wordOnsets(toks, start, end); const tn = toks.map(normWord);
  for (let i = 0; i < tn.length; i++) if (tn[i] === ws[0] && (ws.length < 2 || tn.slice(i, i + 4).includes(ws[1]))) return on[i];
  for (let i = 0; i < tn.length; i++) if (ws.includes(tn[i])) return on[i];
  return fallback;
}
