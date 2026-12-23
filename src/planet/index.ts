/**
 * Planet (tata surya, astronomi, cerita luar angkasa) — penggambar per bingkai.
 * Tiap kalimat = satu adegan berisi objek `planet` (PlanetSpec). Adegan dengan `cont` menyambung adegan sebelumnya (kamera tidak diulang).
 * Bingkai: shot 3D (di-cache) → bloom → kanvas 2D; transisi larut antar adegan; label nama benda, kartu judul & penutup, subtitle kata per kata.
 */
import { THREE, renderer, renderBloom, texPending, skyScale, disposeScene, hashStr, tex, LOST } from './kit';
import { SHOTS, PlanetSpec, Live, CAMS } from './shots';
import { BODIES, REGIONS } from './bodies';
import { drawOverlay, overlayCues } from './overlay';
import { wordOnsets, setVoice } from '../wordsync';
export type { PlanetSpec } from './shots';

interface PScene { start: number; end: number; text: string; planet?: PlanetSpec }
export interface PlanetPlan { scenes: PScene[]; duration: number; title?: string; outro?: string; pSub?: string; showSubtitles?: boolean; voiceEnv?: number[]; orientation?: string; vseed?: number }
interface Run { i0: number; i1: number; start: number; end: number; spec: PlanetSpec; key: string }

// ------------------------------------------------------------------ adegan bersambung → "run"
const RUNS = new WeakMap<object, { sig: string; r: Run[] }>();
export function runsOf(plan: PlanetPlan): Run[] {
  const sig = plan.scenes.map(s => s.start + ':' + s.end + ':' + JSON.stringify(s.planet ?? null)).join('|') + '|' + plan.duration + '|' + (plan.vseed ?? 0);
  const hit = RUNS.get(plan.scenes); if (hit && hit.sig === sig) return hit.r; let r: Run[] = [];
  plan.scenes.forEach((s, i) => { const sp = s.planet ?? { shot: 'body', body: 'earth' }; const last = r![r!.length - 1];
    if (last && sp.cont && last.i1 === i - 1) { last.i1 = i; last.end = s.end; return; }
    r!.push({ i0: i, i1: i, start: s.start, end: s.end, spec: sp, key: JSON.stringify(sp) + '|' + i + '|' + (plan.vseed ?? 0) }); });
  if (r.length) { r[0].start = 0; r[r.length - 1].end = Math.max(r[r.length - 1].end, plan.duration); for (let k = 1; k < r.length; k++) r[k].start = r[k - 1].end = r[k].start; }
  RUNS.set(plan.scenes, { sig, r }); return r;
}

// ------------------------------------------------------------------ cache shot (maks. 4 hidup, sisanya dilepas dari GPU)
const LIVE = new Map<string, Live>(); let LAST_ASPECT = 0; let LAST_LOST = 0;
function liveOf(run: Run, aspect: number, plan: PlanetPlan): Live {
  if (LOST !== LAST_LOST) { LIVE.clear(); LAST_LOST = LOST; } // konteks WebGL hilang → bangun ulang
  if (Math.abs(aspect - LAST_ASPECT) > 1e-3) { for (const l of LIVE.values()) disposeScene(l.scene); LIVE.clear(); LAST_ASPECT = aspect; }
  const key = run.key; let l = LIVE.get(key); if (l) { LIVE.delete(key); LIVE.set(key, l); return l; }
  const fn = SHOTS[run.spec.shot] ?? SHOTS.body; l = fn(run.spec, aspect, (hashStr(plan.scenes[run.i0].text) + (plan.vseed ?? 0) * 977) % 100000);
  LIVE.set(key, l); while (LIVE.size > 4) { const k0 = LIVE.keys().next().value as string; disposeScene(LIVE.get(k0)!.scene); LIVE.delete(k0); }
  return l;
}

// ------------------------------------------------------------------ mutu menyesuaikan perangkat
let QMAX = 1080, qAvg = 0, qN = 0;
function adaptQ(ms: number) { if (ms > 3000) return; qAvg = qN ? qAvg * .85 + ms * .15 : ms; qN++; if (qN >= 10 && qAvg > 240 && QMAX > 640) { QMAX = QMAX > 960 ? 900 : QMAX > 800 ? 760 : 640; qN = 0; } }
const XF = .45; // setengah lama transisi larut

/** gambar satu bingkai; false bila WebGL tidak tersedia */
export function renderPlanet(ctx: CanvasRenderingContext2D, plan: PlanetPlan, t: number, W: number, H: number): boolean {
  const sc = Math.min(1, QMAX / Math.min(W, H)); const w = Math.round(W * sc), h = Math.round(H * sc); const R = renderer(w, h); if (!R) return false;
  const runs = runsOf(plan); if (!runs.length) return false; const aspect = w / h;
  let ri = runs.findIndex(r => t >= r.start && t < r.end); if (ri < 0) ri = t < runs[0].start ? 0 : runs.length - 1;
  const q0 = performance.now();
  const draw = (k: number, alpha: number) => { const run = runs[k]; const L = liveOf(run, aspect, plan); skyScale(L.scene, h); const lt = Math.max(0, t - run.start + (k > 0 ? XF : 0)); L.upd(lt, run.end - run.start + (k > 0 ? XF : 0));
    R.toneMappingExposure = L.exposure ?? 1.05; L.pre?.(R); const cv = renderBloom(L.scene, L.cam, L.bloom); ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(cv, 0, 0, W, H); ctx.restore(); return L; };
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const L = draw(ri, 1); const r = runs[ri];
  // transisi larut dari adegan sebelumnya
  if (ri > 0 && t < r.start + XF) { const u = (t - (r.start - XF)) / (2 * XF); draw(ri - 1, 1 - smooth(u)); }
  adaptQ(performance.now() - q0);
  // vinyet halus
  const vg = ctx.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .35, W / 2, H * .5, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const card = drawOverlay(ctx, plan, runs, ri, L, t, W, H);
  if (plan.showSubtitles !== false && !card) { setVoice(plan.voiceEnv); drawWords(ctx, W, H, wordsOf(plan), t); }
  ctx.restore(); return true;
}
const smooth = (u: number) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

// ------------------------------------------------------------------ subtitle kata per kata (2–3 kata, kata aktif kuning)
const WORDS = new WeakMap<object, { w: string; a: number; b: number; s: number }[]>(); let WENV: unknown = null;
function wordsOf(plan: PlanetPlan) {
  if (WENV !== plan.voiceEnv) { WENV = plan.voiceEnv; } let ws = WORDS.get(plan.scenes); if (ws && (ws as any).env === plan.voiceEnv) return ws; ws = []; (ws as any).env = plan.voiceEnv;
  plan.scenes.forEach((s, si) => { const xs = s.text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean); const on = wordOnsets(xs, s.start, s.end); xs.forEach((x, i) => ws!.push({ w: x, a: on[i], b: i < xs.length - 1 ? on[i + 1] : s.end, s: si })); });
  WORDS.set(plan.scenes, ws); return ws;
}
function drawWords(g: CanvasRenderingContext2D, W: number, H: number, words: { w: string; a: number; b: number; s: number }[], t: number) {
  const cur = words.findIndex(w => t >= w.a && t < w.b + .15); if (cur < 0) return;
  const si = words[cur].s; const first = words.findIndex(w => w.s === si); const k = cur - first; const grp = first + Math.floor(k / 3) * 3; const shown = words.slice(grp, Math.min(words.length, grp + 3)).filter(w => w.s === si && w.a <= t + .02);
  const v = H > W; const fs = Math.round(v ? W * .074 : H * .068); g.font = `800 ${fs}px "Outfit", "Poppins", Arial, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const gap = fs * .3; const widths = shown.map(w => g.measureText(w.w).width); const tot = widths.reduce((s, x) => s + x, 0) + gap * (shown.length - 1);
  let x = (W - tot) / 2; const y = H * (v ? .72 : .86);
  shown.forEach((w, i) => { const active = w === words[cur]; const pop = active ? Math.min(1, (t - w.a) / .12) : 1; const s = .86 + .14 * pop;
    g.save(); g.translate(x + widths[i] / 2, y); g.scale(s, s); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = fs * .35; g.lineWidth = fs * .16; g.strokeStyle = 'rgba(4,8,20,.9)'; g.strokeText(w.w, -widths[i] / 2, 0); g.shadowBlur = 0;
    g.fillStyle = active ? '#ffd45a' : '#ffffff'; g.fillText(w.w, -widths[i] / 2, 0); g.restore(); x += widths[i] + gap; });
}

// ------------------------------------------------------------------ penyambung widget
/** muat semua tekstur yang dipakai rencana (ekspor menunggu ini) */
export async function loadPlanet(plan: PlanetPlan): Promise<void> {
  tex('milkyway.jpg'); for (const run of runsOf(plan)) { const ids = [run.spec.body, ...(run.spec.bodies ?? [])].filter(Boolean) as string[]; for (const id of ids) { const d = BODIES[id]; if (d) tex(d.map); if (d?.ring?.tex) tex(d.ring.tex); }
    if (run.spec.shot !== 'body' || run.spec.body === 'earth' || ids.includes('earth')) { for (const f of ['earth-day.jpg', 'earth-night.jpg', 'earth-clouds.jpg']) tex(f); tex('earth-spec.jpg', false); tex('earth-normal.jpg', false); tex('earth-clouds.jpg', false); tex('moon.jpg'); tex('sun.jpg'); } }
  const SHOT_TEX: Record<string, string[]> = { asteroid: ['ceres.jpg', 'mercury.jpg#lin'], impact: ['ceres.jpg', 'mercury.jpg#lin'], comet: ['ceres.jpg', 'mercury.jpg#lin'], exoplanet: ['haumea.jpg', 'makemake.jpg', 'neptune.jpg'], eclipse: ['moon.jpg', 'sun.jpg'], supernova: ['sun.jpg'], system: ['mercury.jpg', 'venus-atmosphere.jpg', 'mars.jpg', 'jupiter.jpg', 'saturn.jpg', 'saturn-ring.png', 'uranus.jpg', 'neptune.jpg', 'sun.jpg'], moons: ['jupiter.jpg', 'saturn.jpg', 'saturn-ring.png', 'mars.jpg'], moonbody: ['jupiter.jpg', 'saturn.jpg', 'saturn-ring.png', 'mars.jpg'], 'earth-moon': ['moon.jpg'] };
  for (const run of runsOf(plan)) for (const f of SHOT_TEX[run.spec.shot] ?? []) { const lin = f.endsWith('#lin'); tex(f.replace('#lin', ''), !lin); }
  await Promise.race([texPending(), new Promise(r => setTimeout(r, 15000))]);
}
const low = (v: any, n = 24) => typeof v === 'string' && v.trim() ? v.trim().toLowerCase().slice(0, n) : undefined;
const BODY_SYN: Record<string, string> = { bumi: 'earth', bulan: 'moon', matahari: 'sun', merkurius: 'mercury', venus: 'venus', mars: 'mars', jupiter: 'jupiter', yupiter: 'jupiter', saturnus: 'saturn', uranus: 'uranus', neptunus: 'neptune', pluto: 'pluto', ceres: 'ceres', luna: 'moon', sol: 'sun' };
/** rapikan isian Gemini untuk satu adegan */
export function cleanPlanet(p: any): PlanetSpec | undefined {
  if (!p || typeof p !== 'object') return undefined; const o: any = {};
  let shot = low(p.shot, 20); let body = low(p.body, 16); if (body) body = BODY_SYN[body] ?? body; if (body && !BODIES[body]) body = undefined;
  if (shot && BODIES[BODY_SYN[shot] ?? shot]) { body = body ?? (BODY_SYN[shot] ?? shot); shot = 'body'; }
  if (!shot || !SHOTS[shot]) shot = body ? 'body' : undefined; if (!shot) return undefined; o.shot = shot; if (body) o.body = body;
  const cam = low(p.cam, 12); if (cam && (CAMS as readonly string[]).includes(cam)) o.cam = cam;
  const f = low(p.focus, 20)?.replace(/\s+/g, '-'); if (f && REGIONS[f]) o.focus = f;
  if (p.label === false) o.label = false; else if (typeof p.label === 'string' && p.label.trim()) o.label = p.label.trim().slice(0, 24);
  if (p.cont) o.cont = true; if (Array.isArray(p.bodies)) { const b = p.bodies.map((x: any) => BODY_SYN[low(x, 16) ?? ''] ?? low(x, 16)).filter((x: any) => x && BODIES[x]); if (b.length) o.bodies = b.slice(0, 9); }
  if (typeof p.fx === 'string') o.fx = p.fx.slice(0, 20);
  if (p.info && typeof p.info === 'object' && typeof p.info.kind === 'string') o.info = { ...p.info };
  return o;
}
/** SFX otomatis */
export function planetCues(plan: PlanetPlan): { t: number; name: string; g: number }[] {
  const out: { t: number; name: string; g: number }[] = []; const runs = runsOf(plan);
  out.push({ t: 0, name: 'hum', g: .14 });
  runs.forEach((r, i) => { if (i > 0) out.push({ t: r.start - .35, name: 'whoosh-soft', g: .2 }); });
  out.push(...overlayCues(plan, runs));
  return out.sort((a, b) => a.t - b.t);
}
export { BODIES, REGIONS, SHOTS, CAMS };
void THREE;
