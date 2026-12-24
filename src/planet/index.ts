/**
 * Planet (tata surya, astronomi, cerita luar angkasa) — penggambar per bingkai.
 * Tiap kalimat = satu adegan berisi objek `planet` (PlanetSpec). Adegan dengan `cont` menyambung adegan sebelumnya (kamera tidak diulang).
 * Bingkai: shot 3D (di-cache) → bloom → kanvas 2D; transisi larut antar adegan; label nama benda, kartu judul & penutup, subtitle kata per kata.
 */
import { THREE, renderer, renderBloom, texPending, skyScale, disposeScene, hashStr, tex, LOST } from './kit';
import { SHOTS, PlanetSpec, Live, CAMS } from './shots';
import { BODIES, REGIONS } from './bodies';
import { drawOverlay, overlayCues } from './overlay';
import { universeShot, UNIVERSE_SHOTS, UPart } from './universe';
import { wordOnsets, setVoice } from '../wordsync';
export type { PlanetSpec } from './shots';

interface PScene { start: number; end: number; text: string; planet?: PlanetSpec }
export interface PlanetPlan { scenes: PScene[]; duration: number; title?: string; outro?: string; pSub?: string; showSubtitles?: boolean; voiceEnv?: number[]; orientation?: string; vseed?: number }
interface Run { i0: number; i1: number; start: number; end: number; spec: PlanetSpec; key: string; parts?: UPart[]; exitZ?: 'out' | 'in'; enterZ?: 'near' | 'far'; exitPivot?: string; enterPivot?: string }

// ------------------------------------------------------------------ adegan bersambung → "run"
const RUNS = new WeakMap<object, { sig: string; r: Run[] }>();
export function runsOf(plan: PlanetPlan): Run[] {
  const sig = plan.scenes.map(s => s.start + ':' + s.end + ':' + JSON.stringify(s.planet ?? null)).join('|') + '|' + plan.duration + '|' + (plan.vseed ?? 0);
  const hit = RUNS.get(plan.scenes); if (hit && hit.sig === sig) return hit.r; let r: Run[] = [];
  plan.scenes.forEach((s, i) => { const sp = s.planet ?? { shot: 'body', body: 'earth' }; const last = r![r!.length - 1];
    if (last && sp.cont && last.i1 === i - 1) { last.i1 = i; last.end = s.end; return; }
    r!.push({ i0: i, i1: i, start: s.start, end: s.end, spec: sp, key: JSON.stringify(sp) + '|' + i + '|' + (plan.vseed ?? 0) }); });
  if (r.length) { r[0].start = 0; r[r.length - 1].end = Math.max(r[r.length - 1].end, plan.duration); for (let k = 1; k < r.length; k++) r[k].start = r[k - 1].end = r[k].start; }
  // kalimat berurutan tentang benda tata surya → SATU semesta, kamera terbang antar benda (bukan ganti adegan)
  const out: Run[] = []; for (let k = 0; k < r.length;) { let j = k; while (j < r.length && UNIVERSE_SHOTS.has(r[j].spec.shot) && !r[j].spec.alone) j++;
    if (j - k >= 2) { const seg = r.slice(k, j); out.push({ i0: seg[0].i0, i1: seg[seg.length - 1].i1, start: seg[0].start, end: seg[seg.length - 1].end, spec: { shot: 'universe' }, parts: seg.map(x => ({ spec: x.spec, start: x.start, end: x.end })), key: 'U|' + seg.map(x => x.key).join('~') }); k = j; }
    else { out.push(r[k]); k++; } }
  r = out;
  // tata surya ↔ nebula ↔ lubang hitam ↔ galaksi: disambung ZOOM (menjauh/menyelam), bukan ganti adegan
  for (let k = 1; k < r.length; k++) { const a = scaleOf(r[k - 1]), b = scaleOf(r[k]); if (!a || !b || a === b) continue; if (b > a) { r[k - 1].exitZ = 'out'; r[k].enterZ = 'near'; } else { r[k - 1].exitZ = 'in'; r[k].enterZ = 'far'; }
    r[k - 1].exitPivot = r[k].spec.shot === 'blackhole' ? 'core' : 'arm'; r[k].enterPivot = r[k - 1].spec.shot === 'blackhole' ? 'core' : 'arm'; }
  RUNS.set(plan.scenes, { sig, r }); return r;
}

// ------------------------------------------------------------------ cache shot (maks. 4 hidup, sisanya dilepas dari GPU)
const LIVE = new Map<string, Live>(); let LAST_ASPECT = 0; let LAST_LOST = 0;
function liveOf(run: Run, aspect: number, plan: PlanetPlan): Live {
  if (LOST !== LAST_LOST) { LIVE.clear(); LAST_LOST = LOST; } // konteks WebGL hilang → bangun ulang
  if (Math.abs(aspect - LAST_ASPECT) > 1e-3) { for (const l of LIVE.values()) disposeScene(l.scene); LIVE.clear(); LAST_ASPECT = aspect; }
  const key = run.key; let l = LIVE.get(key); if (l) { LIVE.delete(key); LIVE.set(key, l); return l; }
  const seed = (hashStr(plan.scenes[run.i0].text) + (plan.vseed ?? 0) * 977) % 100000; if (run.parts) l = universeShot(run.parts, aspect, seed); else { const fn = SHOTS[run.spec.shot] ?? SHOTS.body; l = fn(run.spec, aspect, seed); }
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
  const draw = (k: number, alpha: number) => { const run = runs[k]; const L = liveOf(run, aspect, plan); skyScale(L.scene, h); const lt = L.abs ? t : Math.max(0, t - run.start + (k > 0 ? XF : 0)); L.upd(lt, run.end - run.start + (k > 0 ? XF : 0)); applyZoom(L, linkZoom(run, t), run.exitZ && t > run.end - 1.2 ? run.exitPivot : run.enterPivot);
    R.toneMappingExposure = L.exposure ?? 1.05; L.pre?.(R); const cv = renderBloom(L.scene, L.cam, L.bloom); ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(cv, 0, 0, W, H); ctx.restore(); return L; };
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const L = draw(ri, 1); const r = runs[ri];
  // transisi larut dari adegan sebelumnya
  if (ri > 0 && t < r.start + XF) { const u = (t - (r.start - XF)) / (2 * XF); draw(ri - 1, 1 - smooth(u)); }
  // lompatan jauh (tata surya → galaksi/lubang hitam/nebula, atau sebaliknya): garis bintang melesat
  for (const b of [ri, ri + 1]) { const rb = runs[b]; if (!rb || b === 0) continue; const d = t - rb.start; if (d > -.7 && d < .5 && !rb.enterZ && isWarp(runs[b - 1].spec.shot, rb.spec.shot)) warp(ctx, W, H, 1 - Math.abs(d + .1) / .6, rb.start); }
  adaptQ(performance.now() - q0);
  // vinyet halus
  const vg = ctx.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .35, W / 2, H * .5, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const card = drawOverlay(ctx, plan, runs, ri, L, t, W, H);
  if (plan.showSubtitles !== false && !card) { setVoice(plan.voiceEnv); drawWords(ctx, W, H, wordsOf(plan), t); }
  ctx.restore(); return true;
}
/** skala benda untuk zoom penyambung: tata surya 1, nebula 2, lubang hitam 2,5, galaksi 3 */
function scaleOf(r: Run): number { const s = r.spec.shot; if (r.parts || UNIVERSE_SHOTS.has(s) || s === 'system' || s === 'station' || s === 'station-detail' || s === 'satellite' || s === 'comet' || s === 'asteroid') return 1; return s === 'nebula' ? 2 : s === 'blackhole' ? 2.5 : s === 'galaxy' ? 3 : 0; }
/** pengali jarak kamera saat keluar/masuk lewat zoom penyambung */
function linkZoom(run: Run, t: number): number { let m = 1; const E = (u: number) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  if (run.exitZ) { const a = run.end - 1.2; if (t > a) m *= Math.pow(run.exitZ === 'out' ? 40 : .03, E((t - a) / (1.2 + XF))); }
  if (run.enterZ) { const a = run.start - XF, d = 2.2 + XF; if (t < a + d) m *= Math.pow(run.enterZ === 'near' ? .03 : 30, 1 - E((t - a) / d)); }
  return m; }
function applyZoom(L: Live, m: number, pivot?: string) { if (Math.abs(m - 1) < 1e-4) return; if (L.zoom) { L.zoom(m); return; } const p = L.aim?.(pivot) ?? new THREE.Vector3(); L.cam.position.sub(p).multiplyScalar(m).add(p); L.cam.near = Math.min(L.cam.near, Math.max(1e-4, L.cam.near * m)); L.cam.far = Math.max(L.cam.far, L.cam.far * m); L.cam.updateProjectionMatrix(); L.cam.updateMatrixWorld(); }
const DEEP = new Set(['blackhole', 'nebula', 'galaxy', 'supernova', 'exoplanet']);
const isWarp = (a: string, b: string) => DEEP.has(a) !== DEEP.has(b) || (DEEP.has(b) && a !== b && b !== 'exoplanet');
function warp(g: CanvasRenderingContext2D, W: number, H: number, k: number, seed: number) { if (k <= 0) return; let s = Math.floor(seed * 1000) + 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.save(); g.globalCompositeOperation = 'lighter'; const cx = W / 2, cy = H * .45, M = Math.hypot(W, H) * .6;
  for (let i = 0; i < 140; i++) { const a = R() * Math.PI * 2, r0 = (.05 + R() * .5) * M, len = (.15 + R() * .5) * M * k; const x0 = cx + Math.cos(a) * r0, y0 = cy + Math.sin(a) * r0;
    const gr = g.createLinearGradient(x0, y0, x0 + Math.cos(a) * len, y0 + Math.sin(a) * len); gr.addColorStop(0, 'rgba(180,210,255,0)'); gr.addColorStop(1, `rgba(220,235,255,${.55 * k})`); g.strokeStyle = gr; g.lineWidth = .6 + R() * 1.8; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * len, y0 + Math.sin(a) * len); g.stroke(); }
  g.fillStyle = `rgba(200,220,255,${.18 * k * k})`; g.fillRect(0, 0, W, H); g.restore(); }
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
  const SHOT_TEX: Record<string, string[]> = { asteroid: ['ceres.jpg', 'mercury.jpg#lin', 'jupiter.jpg'], impact: ['ceres.jpg', 'mercury.jpg#lin'], comet: ['ceres.jpg', 'mercury.jpg#lin'], exoplanet: ['haumea.jpg', 'makemake.jpg', 'neptune.jpg'], eclipse: ['moon.jpg', 'sun.jpg'], supernova: ['sun.jpg'], system: ['mercury.jpg', 'venus-atmosphere.jpg', 'mars.jpg', 'jupiter.jpg', 'saturn.jpg', 'saturn-ring.png', 'uranus.jpg', 'neptune.jpg', 'sun.jpg'], moons: ['jupiter.jpg', 'saturn.jpg', 'saturn-ring.png', 'mars.jpg'], moonbody: ['jupiter.jpg', 'saturn.jpg', 'saturn-ring.png', 'mars.jpg'], 'earth-moon': ['moon.jpg'], universe: ['sun.jpg', 'moon.jpg', 'mercury.jpg', 'venus-atmosphere.jpg', 'mars.jpg', 'jupiter.jpg', 'saturn.jpg', 'saturn-ring.png', 'uranus.jpg', 'neptune.jpg', 'eris.jpg', 'ceres.jpg'] };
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
  runs.forEach((r, i) => { const sh = r.spec.shot, a = r.start + (i > 0 ? -XF : 0), d = r.end - r.start + (i > 0 ? XF : 0);
    if (i > 0) out.push(isWarp(runs[i - 1].spec.shot, sh) ? { t: r.start - .55, name: 'whoosh', g: .35 } : { t: r.start - .35, name: 'whoosh-soft', g: .2 });
    if (r.parts) r.parts.forEach((p, k) => { if (k > 0) out.push({ t: p.start + .15, name: 'whoosh-soft', g: .13 }); });
    if (sh === 'launch') { out.push({ t: a + .9, name: 'rocket', g: .6 }); out.push({ t: a + 3.5, name: 'rumble', g: .3 }); }
    else if (sh === 'rocket') out.push({ t: a + .2, name: 'rumble', g: .25 });
    else if (sh === 'impact') { const T = Math.max(2.5, d - .6); out.push({ t: a + T * .5, name: 'riser', g: .3 }, { t: a + T, name: 'boom', g: .7 }, { t: a + T + .2, name: 'rumble', g: .4 }); }
    else if (sh === 'supernova') { const T = Math.min(2.2, d * .35); out.push({ t: a + .2, name: 'riser', g: .3 }, { t: a + T, name: 'boom', g: .65 }); }
    else if (sh === 'blackhole') out.push({ t: a + .3, name: 'hum', g: .3 });
    else if (sh === 'eclipse') out.push({ t: a + d * .75, name: 'shimmer', g: .35 });
    else if (sh === 'earth-dawn' || sh === 'comet' || sh === 'nebula') out.push({ t: a + .8, name: 'shimmer', g: .22 });
    else if (sh === 'meteor') out.push({ t: a + 1.2, name: 'whoosh-soft', g: .18 }, { t: a + 3.1, name: 'whoosh-soft', g: .15 });
    else if (sh === 'satellite' || sh === 'station-detail' || sh === 'station') out.push({ t: a + .8, name: 'radio', g: .3 });
    else if (sh === 'astronaut') out.push({ t: a + .5, name: 'breath', g: .22 }, { t: a + 1.6, name: 'radio', g: .28 });
    else if (sh === 'surface') out.push({ t: a + .6, name: 'radio', g: .25 }, ...(r.spec.fx === 'walk' || r.spec.body === 'mars' ? [{ t: a + 1.2, name: 'steps', g: .2 }] : []));
    else if (sh === 'alien') out.push({ t: a + .8, name: 'heartbeat', g: .25 }, { t: a + 2.4, name: 'sting', g: .2 });
    else if (sh === 'galaxy' && r.spec.fx === 'collision') out.push({ t: a + d * .6, name: 'rumble', g: .3 }); });
  out.push(...overlayCues(plan, runs));
  return out.sort((a, b) => a.t - b.t);
}
export { BODIES, REGIONS, SHOTS, CAMS };
void THREE;
