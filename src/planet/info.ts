/**
 * Planet — kartu angka: angka bersatuan di kalimat ("687 hari", "1,3 juta Bumi", "-170 derajat") muncul sebagai kartu kaca di atas layar
 * TEPAT saat angka diucapkan, angka dihitung naik. Isian Gemini `planet.info` {kind:'number', value, unit, title} dipakai bila ada.
 * Angka HANYA dari naskah.
 */
import { phraseOnset } from '../wordsync';
import type { PlanetSpec } from './shots';

interface PScene { start: number; end: number; text: string; planet?: PlanetSpec }
interface Run { i0: number; i1: number; start: number; end: number; spec: PlanetSpec }
export interface InfoCard { i: number; at: number; end: number; num: number; dec: number; neg: boolean; big: string; mag: string; unit: string; label: string; phrase: string }

const WORDN: Record<string, number> = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11, seratus: 100, seribu: 1000, sejuta: 1e6, setengah: .5 };
const UNIT = '(kilometer|km|tahun cahaya|derajat celsius|derajat|°c|kali lipat|kali|hari|jam|menit|detik|tahun|abad|persen|%|meter|ton|kilogram|kg|km/jam|kilometer per jam|kilometer per detik|bumi|planet|bulan|bintang|galaksi|asteroid|satelit)';
const RE = new RegExp(`(minus\\s+|-\\s?)?(\\d+(?:[.,]\\d+)*|${Object.keys(WORDN).join('|')})(\\s+(ribu|juta|miliar|triliun))?\\s*${UNIT}?`, 'gi');
const MAG: Record<string, [number, string]> = { ribu: [1e3, 'RIBU'], juta: [1e6, 'JUTA'], miliar: [1e9, 'MILIAR'], triliun: [1e12, 'TRILIUN'] };
const UNIT_SHOW: Record<string, string> = { kilometer: 'KM', km: 'KM', 'tahun cahaya': 'TAHUN CAHAYA', 'derajat celsius': '°C', derajat: '°C', '°c': '°C', 'kali lipat': 'KALI', kali: 'KALI', hari: 'HARI', jam: 'JAM', menit: 'MENIT', detik: 'DETIK', tahun: 'TAHUN', abad: 'ABAD', persen: '%', '%': '%', meter: 'METER', ton: 'TON', kilogram: 'KG', kg: 'KG', 'km/jam': 'KM/JAM', 'kilometer per jam': 'KM/JAM', 'kilometer per detik': 'KM/DETIK', bumi: 'BUMI', planet: 'PLANET', bulan: 'BULAN', bintang: 'BINTANG', galaksi: 'GALAKSI', asteroid: 'ASTEROID', satelit: 'SATELIT' };

/** angka pertama yang layak jadi kartu di satu kalimat */
export function numberIn(text: string): { num: number; dec: number; neg: boolean; mag: string; unit: string; phrase: string; idx: number } | null {
  RE.lastIndex = 0; let m: RegExpExecArray | null; let best: any = null;
  while ((m = RE.exec(text))) { const raw = m[2].toLowerCase(); const unit = (m[5] ?? '').toLowerCase(); const magW = (m[4] ?? '').toLowerCase(); const isWord = raw in WORDN;
    if (!unit && !magW) { if (!(/^\d{4}$/.test(raw) && /tahun\s*$/i.test(text.slice(0, m.index)))) continue; }
    if (isWord && !unit && !magW) continue; if (unit === 'bulan' && /^\d+$/.test(raw) && +raw <= 12 && !magW) { /* "27 hari", "3 bulan" tetap boleh */ }
    let num: number, dec = 0; if (isWord) num = WORDN[raw]; else { const s = raw.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); num = parseFloat(s); dec = (s.split('.')[1] ?? '').length; }
    if (!isFinite(num)) continue; const neg = !!m[1];
    const cand = { num, dec: Math.min(dec, 2), neg, mag: magW ? MAG[magW][1] : '', unit: unit ? UNIT_SHOW[unit] ?? unit.toUpperCase() : (/^\d{4}$/.test(raw) ? '' : ''), phrase: m[0].trim(), idx: m.index };
    if (!best || (cand.unit && !best.unit)) best = cand; if (best.unit) break; }
  return best;
}
/** keterangan singkat setelah angka ("di dalam Matahari", "untuk satu putaran") */
function labelAfter(text: string, phrase: string): string {
  const i = text.toLowerCase().indexOf(phrase.toLowerCase()); if (i < 0) return ''; let rest = text.slice(i + phrase.length).replace(/^[\s,:;-]+/, '');
  rest = rest.split(/[.,;:!?]|\b(dan|tapi|namun|sehingga|karena|yang membuat)\b/i)[0].trim(); const ws = rest.split(/\s+/).filter(Boolean).slice(0, 5); return ws.join(' ').toUpperCase();
}
const CACHE = new WeakMap<object, { sig: string; cards: InfoCard[] }>();
export function infoCards(plan: { scenes: PScene[] }, runs: Run[]): InfoCard[] {
  const sig = plan.scenes.map(s => s.start + s.text + (s.planet?.shot ?? "") + JSON.stringify(s.planet?.info ?? null)).join('|'); const hit = CACHE.get(plan.scenes); if (hit && hit.sig === sig) return hit.cards;
  const cards: InfoCard[] = []; let last = -9;
  plan.scenes.forEach((s, i) => { const g = s.planet?.info; const shot = s.planet?.shot ?? '';
    if (['compare', 'system'].includes(shot) && !g) return; // label benda sudah memberi ukuran
    let n = numberIn(s.text); if (g && g.kind === 'number' && g.value) { const gv = numberIn(String(g.value) + ' ' + (g.unit ?? '')); if (gv && s.text.replace(/\s/g, '').includes(String(g.value).replace(/\s/g, ''))) n = { ...gv, phrase: n?.phrase ?? String(g.value) }; }
    if (!n) return; if (s.start - last < 4.5 && cards.length) return; // tidak beruntun
    const at = phraseOnset(n.phrase, s.text, s.start, s.end, s.start + (s.end - s.start) * .35); const lab = (g?.title?.toUpperCase() ?? labelAfter(s.text, n.phrase)).slice(0, 34);
    const big = n.num.toLocaleString('id-ID', { minimumFractionDigits: n.dec, maximumFractionDigits: n.dec });
    cards.push({ i, at, end: Math.min(s.end - .1, at + 3.6), num: n.num, dec: n.dec, neg: n.neg, big, mag: n.mag, unit: n.unit, label: lab, phrase: n.phrase }); last = s.start; });
  CACHE.set(plan.scenes, { sig, cards }); return cards;
}
const cl = (x: number) => Math.max(0, Math.min(1, x));
export function drawInfo(g: CanvasRenderingContext2D, plan: { scenes: PScene[] }, runs: Run[], _ri: number, t: number, W: number, H: number) {
  const c = infoCards(plan, runs).find(c => t >= c.at && t < c.end + .4); if (!c) return; const u = t - c.at; const k = cl(u / .35) * cl((c.end + .4 - t) / .4); if (k <= 0) return;
  const v = H > W, S = Math.min(W, H); const cnt = cl(u / .9); const e = 1 - Math.pow(1 - cnt, 3); const val = c.num * e;
  const txt = (c.neg ? '−' : '') + val.toLocaleString('id-ID', { minimumFractionDigits: c.dec, maximumFractionDigits: c.dec }); const big = (c.neg ? '−' : '') + c.big;
  const ns = S * (v ? .12 : .1), us = S * (v ? .036 : .03), ls = S * (v ? .028 : .024);
  g.save(); g.globalAlpha = k; g.font = `700 ${ns}px "Outfit", "Poppins", sans-serif`; const bw = g.measureText(big).width; g.font = `600 ${us}px "Jost", "Outfit", sans-serif`; const uw = g.measureText(((c.mag ? c.mag + ' ' : '') + c.unit).trim()).width;
  g.font = `500 ${ls}px "Jost", "Outfit", sans-serif`; const lw = g.measureText(c.label).width; const bxW = Math.min(W * .9, Math.max(bw + uw + ns * .35, lw) + S * .08), bxH = ns * 1.05 + (c.label ? ls * 1.9 : 0) + S * .03;
  const x0 = (W - bxW) / 2, y0 = H * (v ? .19 : .2) + (1 - cl(u / .35)) * S * .02;
  const gr = g.createLinearGradient(0, y0, 0, y0 + bxH); gr.addColorStop(0, 'rgba(20,34,70,.58)'); gr.addColorStop(1, 'rgba(6,12,30,.62)'); g.fillStyle = gr; rr(g, x0, y0, bxW, bxH, S * .02); g.fill();
  g.strokeStyle = 'rgba(150,195,255,.45)'; g.lineWidth = Math.max(1, S * .0018); rr(g, x0, y0, bxW, bxH, S * .02); g.stroke();
  g.fillStyle = 'rgba(255,212,90,.95)'; g.fillRect(x0 + S * .02, y0 + S * .018, S * .05 * cl(u / .5), Math.max(2, S * .004));
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const by = y0 + S * .02 + ns * .92; const tw = bw + uw + ns * .25; const bx = W / 2 - tw / 2;
  g.font = `700 ${ns}px "Outfit", "Poppins", sans-serif`; g.fillStyle = '#fff'; g.shadowColor = 'rgba(120,170,255,.6)'; g.shadowBlur = ns * .25; g.fillText(txt, bx, by); g.shadowBlur = 0;
  g.font = `600 ${us}px "Jost", "Outfit", sans-serif`; g.fillStyle = 'rgba(170,210,255,1)'; g.fillText(((c.mag ? c.mag + ' ' : '') + c.unit).trim(), bx + bw + ns * .25, by);
  if (c.label) { g.font = `500 ${ls}px "Jost", "Outfit", sans-serif`; g.fillStyle = 'rgba(225,235,255,.9)'; g.textAlign = 'center'; g.fillText(c.label, W / 2, by + ls * 1.6); }
  g.restore();
}
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export function infoCues(plan: { scenes: PScene[] }, runs: Run[]): { t: number; name: string; g: number }[] { return infoCards(plan, runs).map(c => ({ t: c.at, name: 'tick', g: .18 })); }
