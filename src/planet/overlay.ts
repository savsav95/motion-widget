/**
 * Planet — lapisan 2D di atas gambar 3D: label nama benda (gaya dokumenter), kartu judul pembuka, kartu penutup.
 */
import type { Live, PlanetSpec } from './shots';
import { BODIES } from './bodies';
import { drawInfo, infoCues } from './info';

interface PScene { start: number; end: number; text: string; planet?: PlanetSpec }
interface PlanLike { scenes: PScene[]; duration: number; title?: string; outro?: string; pSub?: string; voOffset?: number }
interface Run { i0: number; i1: number; start: number; end: number; spec: PlanetSpec; parts?: { spec: PlanetSpec; start: number; end: number }[] }
/** satu semesta: bagian (kalimat) yang sedang berlaku dianggap run sendiri untuk label */
function partRun(run: Run, t: number, first: boolean): [Run, Run | undefined, boolean] { if (!run.parts) return [run, undefined, first]; let k = 0; while (k < run.parts.length - 1 && t >= run.parts[k + 1].start) k++; const P = (j: number) => ({ ...run, ...run.parts![j], parts: undefined }); return [P(k), k > 0 ? P(k - 1) : undefined, first && k === 0]; }

const FONT_T = '"Outfit", "Poppins", Arial, sans-serif', FONT_K = '"Jost", "Outfit", Arial, sans-serif';
const cl = (x: number) => Math.max(0, Math.min(1, x));
/** teks dengan jarak huruf (kanvas lama tanpa letterSpacing) */
function spaced(g: CanvasRenderingContext2D, s: string, x: number, y: number, sp: number) { const ws = [...s].map(c => g.measureText(c).width); const tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); let cx = x - tot / 2; g.textAlign = 'left'; [...s].forEach((c, i) => { g.fillText(c, cx, y); cx += ws[i] + sp; }); return tot; }
function wrap(g: CanvasRenderingContext2D, txt: string, max: number) { const out: string[] = []; let line = ''; for (const w of txt.split(/\s+/)) { const tt = line ? line + ' ' + w : w; if (g.measureText(tt).width > max && line) { out.push(line); line = w; } else line = tt; } if (line) out.push(line); return out.slice(0, 3); }

/** label nama benda: muncul di awal adegan yang memperkenalkan benda baru */
function labelOf(run: Run, prev?: Run): { name: string; kick: string } | null {
  const sp = run.spec; if (sp.label === false) return null; const id = sp.shot === 'body' ? sp.body : undefined;
  if (typeof sp.label === 'string') return { name: sp.label.toUpperCase(), kick: id && BODIES[id] ? kickOf(id) : '' };
  if (!id || !BODIES[id]) { if (prev && prev.spec.shot === sp.shot && prev.spec.fx === sp.fx) return null; const L = SHOT_LABEL[sp.shot + ':' + (sp.fx ?? '')] ?? SHOT_LABEL[sp.shot]; return L && L[0] ? { name: L[0], kick: L[1] } : null; } if (prev && prev.spec.shot === 'body' && prev.spec.body === id) return null; if (id === 'earth' && sp.focus && sp.focus !== 'indonesia') return null;
  return { name: BODIES[id].name.toUpperCase(), kick: kickOf(id) };
}
const SHOT_LABEL: Record<string, [string, string]> = { blackhole: ['LUBANG HITAM', 'GRAVITASI EKSTREM'], nebula: ['NEBULA', 'TEMPAT BINTANG LAHIR'], galaxy: ['GALAKSI', 'MILIARAN BINTANG'], 'galaxy:collision': ['TABRAKAN GALAKSI', 'BIMA SAKTI & ANDROMEDA'],
  asteroid: ['ASTEROID', 'BATU SISA TATA SURYA'], 'asteroid:binary': ['ASTEROID GANDA', 'DUA BATU SALING MENGORBIT'], 'asteroid:field': ['BATUAN DEKAT BUMI', 'MELINTAS DI SEKITAR ORBIT'], 'asteroid:belt': ['SABUK ASTEROID', 'GRAVITASI JUPITER'], 'asteroid:city': ['', ''], impact: ['TABRAKAN ASTEROID', ''], comet: ['KOMET', 'BOLA ES BEREKOR'], meteor: ['HUJAN METEOR', ''], eclipse: ['GERHANA MATAHARI', ''], 'eclipse:lunar': ['GERHANA BULAN', ''], aurora: ['AURORA', 'CAHAYA KUTUB'],
  supernova: ['SUPERNOVA', 'LEDAKAN BINTANG'], exoplanet: ['EKSOPLANET', 'PLANET DI LUAR TATA SURYA'], system: ['TATA SURYA', '8 PLANET'], 'earth-moon': ['BUMI & BULAN', ''], station: ['STASIUN LUAR ANGKASA', ''], 'station-detail': ['STASIUN LUAR ANGKASA', ''],
  satellite: ['SATELIT', ''], launch: ['PELUNCURAN', ''] };
function kickOf(id: string) { const d = BODIES[id]; return d.desc ?? (d.order ? `PLANET KE-${d.order} DARI MATAHARI` : ''); }

/** true bila kartu judul/penutup sedang menutupi layar (subtitle disembunyikan) */
export function drawOverlay(g: CanvasRenderingContext2D, plan: PlanLike, runs: Run[], ri: number, L: Live, t: number, W: number, H: number): boolean {
  const v = H > W; const first = Math.max(plan.scenes[0]?.start ?? 0, (plan.voOffset ?? 0) - .05), last = plan.scenes[plan.scenes.length - 1]?.end ?? 0; const dur = plan.duration ?? last + .8; const S = Math.min(W, H);
  // ---- kartu judul
  const title = (plan.title ?? '').trim();
  if (title && first >= 1.2 && t < first) { const k = cl(t / .6) * cl((first - t) / .5);
    g.save(); g.globalAlpha = k; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(2,4,12,0)'); gr.addColorStop(.5, 'rgba(2,4,12,0)'); gr.addColorStop(.75, 'rgba(2,4,12,.55)'); gr.addColorStop(1, 'rgba(2,4,12,.7)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const ks = S * (v ? .032 : .028), ts = S * (v ? .092 : .085); g.font = `700 ${ts}px ${FONT_T}`; const nL = wrap(g, title, W * .86).length; const y0 = H * (v ? .66 : .6) - (nL - 1) * ts * .55;
    g.textBaseline = 'middle'; g.font = `500 ${ks}px ${FONT_K}`; g.fillStyle = 'rgba(160,200,255,.95)'; const kw = spaced(g, (plan.pSub || 'ANTARIKSA').toUpperCase(), W / 2, y0, ks * .55);
    g.strokeStyle = 'rgba(160,200,255,.55)'; g.lineWidth = Math.max(1, S * .0018); const lw = Math.min(W * .14, ks * 4) * cl(t / .9); g.beginPath(); g.moveTo(W / 2 - kw / 2 - ks - lw, y0); g.lineTo(W / 2 - kw / 2 - ks, y0); g.moveTo(W / 2 + kw / 2 + ks, y0); g.lineTo(W / 2 + kw / 2 + ks + lw, y0); g.stroke();
    g.font = `700 ${ts}px ${FONT_T}`; g.textAlign = 'center'; const ls = wrap(g, title, W * .86); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = ts * .4; g.fillStyle = '#fff';
    ls.forEach((l, i) => { const a = cl((t - .25 - i * .18) / .5); g.globalAlpha = k * a; g.fillText(l, W / 2, y0 + ks * 2 + ts * .75 + i * ts * 1.1 + (1 - a) * ts * .3); });
    g.restore(); return true; }
  // ---- kartu penutup
  const outro = (plan.outro ?? '').trim() || title;
  if (outro && dur - last >= 1.6 && t > last + .2) { const k = cl((t - last - .2) / .7);
    g.save(); g.fillStyle = `rgba(2,4,12,${.6 * k})`; g.fillRect(0, 0, W, H); g.globalAlpha = k; g.textBaseline = 'middle'; g.textAlign = 'center';
    const ts = S * (v ? .078 : .07); g.font = `700 ${ts}px ${FONT_T}`; const ls = wrap(g, outro, W * .82); const y0 = H * .44 - (ls.length - 1) * ts * .55; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = ts * .3;
    ls.forEach((l, i) => g.fillText(l, W / 2, y0 + i * ts * 1.1)); g.shadowBlur = 0; const ks = S * .03; g.font = `500 ${ks}px ${FONT_K}`; g.fillStyle = 'rgba(160,200,255,.95)'; spaced(g, 'TERUS MENATAP LANGIT', W / 2, y0 + ls.length * ts * 1.1 + ks * 1.2, ks * .5);
    g.restore(); return true; }
  // ---- label nama benda
  const [run, pprev, isFirst] = partRun(runs[ri], t, ri === 0); const lb = labelOf(run, pprev ?? (runs[ri].parts && !isFirst ? undefined : runs[ri - 1]));
  if (lb) { const a0 = run.start + (!isFirst ? (pprev ? 1.1 : .35) : .5), u = t - a0, D = Math.min(3.4, run.end - a0 - .3); if (u > 0 && u < D) { const k = cl(u / .45) * cl((D - u) / .5);
    g.save(); g.globalAlpha = k; g.textBaseline = 'middle'; let ns = S * (v ? .085 : .07); const ks = S * (v ? .032 : .028); const y = H * (v ? .08 : .1); g.font = `600 ${ns}px ${FONT_K}`; const est = g.measureText(lb.name).width + lb.name.length * ns * .2; if (est > W * .9) ns *= W * .9 / est;
    g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = ns * .3; g.font = `600 ${ns}px ${FONT_K}`; g.fillStyle = '#fff'; const nw = spaced(g, lb.name, W / 2, y + ks * 1.2 + ns * .62, ns * .2 * (.6 + .4 * k));
    if (lb.kick) { g.font = `500 ${ks}px ${FONT_K}`; g.fillStyle = 'rgba(165,205,255,.95)'; spaced(g, lb.kick, W / 2, y, ks * .45); }
    g.shadowBlur = 0; g.strokeStyle = 'rgba(165,205,255,.7)'; g.lineWidth = Math.max(1, S * .0016); const lw = nw * .5 * cl(u / .8); const yl = y + ks * 1.2 + ns * 1.3; g.beginPath(); g.moveTo(W / 2 - lw, yl); g.lineTo(W / 2 + lw, yl); g.stroke();
    g.restore(); } }
  // ---- label banyak benda (tata surya, perbandingan ukuran, bulan-bulan)
  if (L.tags) { const run2 = partRun(runs[ri], t, ri === 0)[0]; const u = t - run2.start - (ri > 0 || run2.start > 0 ? (runs[ri].parts ? 1.2 : .45) : .3); if (u > 0) { const k0 = cl(u / .6) * cl((run2.end - t) / .35); const ns = S * (v ? .03 : .026); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    const tags = L.tags(); tags.forEach((tg, i) => { const k = k0 * cl((u - i * .12) / .4) * (tg.k ?? 1); if (k <= 0) return; const q = tg.p.clone().project(L.cam); if (q.z > 1 || Math.abs(q.x) > 1.02 || Math.abs(q.y) > 1.02) return;
      const x = (q.x + 1) / 2 * W, y = (1 - q.y) / 2 * H; g.globalAlpha = k; if (tg.side) { g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = ns * .5; g.strokeStyle = 'rgba(165,205,255,.6)'; g.lineWidth = Math.max(1, S * .0014); const sd = tg.left ? -1 : 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + sd * ns * 1.2, y); g.stroke();
        g.textAlign = tg.left ? 'right' : 'left'; g.font = `600 ${ns}px ${FONT_K}`; g.fillStyle = '#fff'; g.fillText(tg.name.toUpperCase(), x + sd * ns * 1.5, y - (tg.sub ? ns * .45 : 0)); if (tg.sub) { g.font = `500 ${ns * .74}px ${FONT_K}`; g.fillStyle = 'rgba(165,205,255,.95)'; g.fillText(tg.sub, x + sd * ns * 1.5, y + ns * .6); } g.textAlign = 'center'; return; } g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = ns * .5; g.font = `600 ${ns}px ${FONT_K}`; g.fillStyle = '#fff'; const yy = tg.below ? y + ns * .9 : y - ns * .9;
      spaced(g, tg.name.toUpperCase(), x, yy, ns * .18); if (tg.sub) { g.font = `500 ${ns * .78}px ${FONT_K}`; g.fillStyle = 'rgba(165,205,255,.95)'; g.textAlign = 'center'; g.fillText(tg.sub, x, yy + ns * 1.15); }
      g.shadowBlur = 0; g.strokeStyle = 'rgba(165,205,255,.6)'; g.lineWidth = Math.max(1, S * .0014); g.beginPath(); g.moveTo(x, tg.below ? yy - ns * .7 : yy + ns * .65); g.lineTo(x, tg.below ? y - ns * .1 : y + ns * .1); g.stroke(); });
    g.restore(); } }
  // ---- kartu info (angka, perbandingan) dari naskah
  drawInfo(g, plan as any, runs as any, ri, t, W, H);
  return false;
}
export function overlayCues(plan: PlanLike, runs: Run[]): { t: number; name: string; g: number }[] {
  const out: { t: number; name: string; g: number }[] = []; const first = plan.scenes[0]?.start ?? 0;
  if ((plan.title ?? '').trim() && first >= 1.2) out.push({ t: .15, name: 'shimmer', g: .25 });
  runs.forEach((r, i) => { if (r.parts) { r.parts.forEach((p, k) => { const pr = { ...r, ...p, parts: undefined }; const pp = k > 0 ? { ...r, ...r.parts![k - 1], parts: undefined } : runs[i - 1]; if (labelOf(pr, pp)) out.push({ t: p.start + (k > 0 ? 1.1 : i > 0 ? .35 : .5), name: 'ping', g: .12 }); }); return; } if (labelOf(r, runs[i - 1])) out.push({ t: r.start + (i > 0 ? .35 : .5), name: 'ping', g: .12 }); });
  out.push(...infoCues(plan as any, runs as any));
  return out;
}
