// =====================================================================
// Adegan interaktif: benda + tubuh saling berinteraksi dengan fase
//   before (sebelum) → during (kejadian) → after (sesudah / bekas kejadian)
// + garis penunjuk dari titik benda ke kata di subtitle.
// Tiap aksi ada di src/actions/*.ts (gambar, titik penting, kamera, SFX, kata pemicu).
// =====================================================================
import { C, circ, clamp, lerp, easeIO, easeOut, easeBack, seg } from './core';
import type { SubtitleCue, SubtitleLook } from './styles';
import type { ActionDef, ActSpec, AnchorName, Anchors, Phase } from './actions/kit';
import { inject } from './actions/inject';
import { cut } from './actions/cut';
import { hit } from './actions/hit';
import { swallow } from './actions/swallow';
import { breakGlass } from './actions/break';
import { pour } from './actions/pour';
import { burn } from './actions/burn';
import { give } from './actions/give';

type Ctx = CanvasRenderingContext2D;
interface Frame { W: number; H: number; floor: number; u: number; v: boolean }
export const ACTIONS: ActionDef[] = [inject, cut, hit, swallow, breakGlass, pour, burn, give];
const BY_ID: Record<string, ActionDef> = Object.fromEntries(ACTIONS.map(a => [a.id, a]));
export const INTERACT_ACTIONS = ACTIONS.map(a => a.id);
export const INTERACT_PHASES = ['before', 'during', 'after', 'through', 'all'] as const;
export type InteractPhase = Phase;
export const ANCHORS = ['tool', 'target', 'inner', 'after'] as const;
export type { AnchorName };
export interface Callout { word: string; at: AnchorName }
export type InteractSpec = ActSpec;

export function cleanInteract(g: any): InteractSpec | undefined {
  if (!g || typeof g !== 'object' || !BY_ID[g.action]) return undefined;
  const phase = (INTERACT_PHASES as readonly string[]).includes(g.phase) ? g.phase : 'all';
  const callouts = (Array.isArray(g.callouts) ? g.callouts : []).filter((c: any) => c && typeof c.word === 'string' && c.word.trim() && (ANCHORS as readonly string[]).includes(c.at))
    .slice(0, 3).map((c: any) => ({ word: c.word.trim().slice(0, 30), at: c.at }));
  const str = (x: any) => typeof x === 'string' && x.trim() ? x.trim().toLowerCase().slice(0, 30) : undefined;
  return { action: g.action, phase, callouts, object: str(g.object), spill: g.spill === true ? true : undefined, from: str(g.from), to: str(g.to) };
}

// ---------------- waktu: detik adegan → "waktu cerita" T (0–3.8 sebelum, 3.8–8 kejadian, 8–13 sesudah) ----------------
const before = (u: number, D: number) => Math.min(u * Math.max(1, 2.2 / Math.max(D, .1)), 3.79);
const during = (u: number, D: number) => { const a = Math.min(1.75, D * .6); return u < a ? 3.8 + u / a * 1.75 : Math.min(7.99, 5.55 + (u - a) / Math.max(.3, D - a - .15) * 2.44); };
const after = (u: number, D: number) => 8 + Math.min(4.99, u * Math.max(1, 3.5 / Math.max(D, .1)));
const PH_END: Record<string, number> = { before: 3.79, during: 7.99, after: 12.99, through: 12.99, all: 12.99 };
export function storyTime(phase: InteractPhase, u: number, D: number, cont?: number): number {
  u = Math.max(0, u);
  if (cont != null) return Math.min(PH_END[phase], cont + u * (phase === 'during' ? Math.max(.3, (PH_END.during - cont) / Math.max(D, .5)) : 1));
  if (phase === 'before') return before(u, D);
  if (phase === 'during') return during(u, D);
  if (phase === 'after') return after(u, D);
  if (phase === 'through') { const d = D * .55; return u < d ? during(u, d) : after(u - d, D - d); }
  const d1 = D * .28, d2 = D * .4; return u < d1 ? before(u, d1) : u < d1 + d2 ? during(u - d1, d2) : after(u - d1 - d2, D - d1 - d2);
}
/** efek suara untuk adegan interaktif (detik absolut) */
export function interactSfx(sc: { start: number; end: number; interact?: InteractSpec }): { t: number; name: any; gain?: number }[] {
  const A = sc.interact && BY_ID[sc.interact.action]; if (!A) return [];
  const I = sc.interact!, D = sc.end - sc.start, out: { t: number; name: any; gain?: number }[] = []; const T0 = storyTime(I.phase, 0, D, I.cont) + (I.cont != null ? .01 : 0);
  for (const [T, name, gain] of A.sfx) { if (T < T0 - .01) continue; for (let u = 0; u <= D; u += .02) if (storyTime(I.phase, u, D, I.cont) >= T) { out.push({ t: +(sc.start + u).toFixed(2), name, gain }); break; } }
  return out;
}

// ---------------- kamera (pelan → cepat saat kejadian → pelan) ----------------
function camera(A: ActionDef, T: number, F: Frame) {
  const pk = A.cam.peak ?? 1.8;
  let z = lerp(1.2, 1.26, seg(T, 0, 3.8));
  z = lerp(z, 1.34, easeIO(seg(T, 3.8, 4.45)));
  z = lerp(z, pk - .08, easeIO(seg(T, 4.45, 4.85)));
  z = lerp(z, pk, seg(T, 4.85, 8));
  z = lerp(z, 1.2 + (pk - 1.2) * .5, easeIO(seg(T, 8, 8.9)));
  z = lerp(z, 1.2 + (pk - 1.2) * .7, seg(T, 8.9, 13));
  const f = clamp((z - 1.2) / Math.max(.1, pk - 1.3));
  const sk = T > 4.72 ? Math.max(0, 1 - seg(T, 4.72, 5.1)) : 0;
  const base = F.v ? A.cam.base : (A.cam.baseH ?? A.cam.base);
  z *= (A.cam.z0 ?? 1.2) / 1.2;
  return { z: z * (F.v ? 1 : .78), cx: lerp(base[0], A.cam.focus[0], f), cy: lerp(base[1], A.cam.focus[1], f), sx: F.W / 2 + Math.sin(T * 90) * 10 * sk, sy: (F.v ? 1000 : F.H * .47) + Math.cos(T * 77) * 8 * sk };
}

/** titik-titik penting (koordinat layar) di frame terakhir, untuk garis penunjuk */
let ANCH: Anchors = {};

export function drawInteract(ctx: Ctx, F: Frame, sc: { start: number; end: number; bgColor?: string; interact?: InteractSpec }, t: number) {
  const I = sc.interact!; const A = BY_ID[I.action]; if (!A) return;
  const T = storyTime(I.phase, t - sc.start, sc.end - sc.start, I.cont); const cam = camera(A, T, F);
  ctx.save(); ctx.translate(cam.sx, cam.sy); ctx.scale(cam.z, cam.z); ctx.translate(-cam.cx, -cam.cy);
  const an = A.draw(ctx, T, t, I);
  ctx.restore();
  ANCH = {}; for (const k of Object.keys(an) as AnchorName[]) { const p = an[k]; if (p) ANCH[k] = [(p[0] - cam.cx) * cam.z + cam.sx, (p[1] - cam.cy) * cam.z + cam.sy]; }
}

// ---------------- deteksi otomatis dari naskah ----------------
const PH_LVL: Record<Phase, number> = { before: 0, during: 1, through: 1, after: 2, all: 0 };
/** tandai adegan-adegan yang menceritakan kejadian fisik (maks. 3 kejadian per video) */
export function autoInteract(scenes: { start: number; end: number; interact?: InteractSpec; transitionOut?: any; keyword?: string }[], textOf: (i: number) => string) {
  const S = scenes;
  if (S.some(sc => sc.interact)) { S.forEach((sc, i) => { const A = sc.interact && BY_ID[sc.interact.action]; if (A && !sc.interact!.callouts?.length) sc.interact!.callouts = autoCallouts(A, textOf(i), sc.interact!.phase); if (A?.tune) A.tune(sc.interact!, textOf(i)); }); linkInteract(S); return; }
  let events = 0;
  for (let i = 0; i < S.length && events < 3; i++) {
    const tx0 = textOf(i); if (/\?\s*$/.test(tx0.trim())) continue;
    const A = ACTIONS.find(a => a.trigger.test(tx0)); if (!A) continue;
    const ok = (k: number) => { const tx = textOf(k); return !S[k].interact && !/\?\s*$/.test(tx.trim()) && (A.trigger.test(tx) || A.join.test(tx)); };
    // kalimat sebelumnya yang menyebut bendanya ikut jadi fase "sebelum"
    const toolRe = A.calls.find(c => c[1] === 'tool')?.[0];
    if (i > 0 && !S[i - 1].interact && toolRe && toolRe.test(textOf(i - 1)) && !/\?\s*$/.test(textOf(i - 1).trim()) && !ACTIONS.some(a => a.trigger.test(textOf(i - 1)))) i--;
    let j = i; while (j + 1 < S.length && ok(j + 1) && j - i < 3) j++;
    const n = j - i + 1; const ph: Phase[] = []; let lvl = 0;
    for (let k = 0; k < n; k++) { const tx = textOf(i + k); const ev = A.event.test(tx), af = A.after.test(tx);
      let p: Phase = ev && af ? 'through' : af ? 'after' : ev ? 'during' : 'before';
      if (PH_LVL[p] < lvl) p = lvl === 2 ? 'after' : 'during'; lvl = Math.max(lvl, PH_LVL[p]); ph.push(p); }
    if (!ph.some(p => p === 'during' || p === 'through')) { const fa = ph.indexOf('after'); if (fa > 0) ph[fa - 1] = 'during'; else if (fa === 0) ph[0] = 'through'; else ph[n - 1] = n === 1 ? 'all' : 'through'; }
    const all = Array.from({ length: n }, (_, k) => textOf(i + k)).join(' ');
    for (let k = 0; k < n; k++) { const sc = S[i + k]; sc.interact = { action: A.id, phase: ph[k], callouts: autoCallouts(A, textOf(i + k), ph[k]) }; A.tune?.(sc.interact, all); if (k < n - 1) sc.transitionOut = 'cut'; sc.keyword = undefined; }
    events++; i = j;
  }
  linkInteract(S);
}
const CALL_ORDER: Record<Phase, AnchorName[]> = { before: ['tool', 'target'], during: ['inner', 'target', 'tool'], through: ['inner', 'after', 'target', 'tool'], after: ['after', 'inner', 'target', 'tool'], all: ['tool', 'inner', 'after', 'target'] };
function autoCallouts(A: ActionDef, tx: string, phase: Phase): Callout[] {
  const out: Callout[] = [];
  for (const at of CALL_ORDER[phase]) for (const [re, at2, phases] of A.calls) { if (at2 !== at || !phases.includes(phase) || out.some(o => o.at === at)) continue; const m = tx.match(re); if (m && !out.some(o => o.word.toLowerCase().includes(m[1].toLowerCase()) || m[1].toLowerCase().includes(o.word.toLowerCase()))) out.push({ word: m[1], at }); }
  return out.slice(0, 2);
}
/** adegan berurutan dengan aksi & fase sama: waktu cerita berlanjut (tidak mengulang) */
export function linkInteract(scenes: { start: number; end: number; interact?: InteractSpec; transitionOut?: any }[]) {
  for (let i = 1; i < scenes.length; i++) {
    const a = scenes[i - 1].interact, b = scenes[i].interact; if (!b) continue; b.cont = undefined;
    if (a && a.action === b.action) { scenes[i - 1].transitionOut = 'cut'; if (a.phase === b.phase || (b.phase === 'after' && a.phase === 'through') || (b.phase === 'through' && a.phase === 'during')) b.cont = storyTime(a.phase, scenes[i - 1].end - scenes[i - 1].start, scenes[i - 1].end - scenes[i - 1].start, a.cont); }
  }
}
/** bagian aturan Gemini: daftar aksi */
export function interactPromptList(): string { return ACTIONS.map(a => `- "${a.id}": ${a.desc}`).join('\n'); }

// ---------------- garis penunjuk ke kata di subtitle ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9à-ÿ-]/gi, '');
interface WordHit { x: number; y: number; w: number; h: number; t0: number; font: string; text: string }
function findWord(ctx: Ctx, cues: SubtitleCue[], t: number, W: number, H: number, look: SubtitleLook, scale: number, word: string): WordHit | null {
  const cue = cues.find(c => t >= c.start && t < c.end); if (!cue) return null;
  const size = look.size * scale, font = look.font.replace('{s}', String(Math.round(size)));
  ctx.save(); ctx.font = font;
  const text = look.upper ? cue.text.toUpperCase() : cue.text; const words = text.split(' ');
  const lines: string[][] = [[]]; for (const w of words) { const test = [...lines[lines.length - 1], w].join(' '); if (ctx.measureText(test).width > W * .82 && lines[lines.length - 1].length) lines.push([w]); else lines[lines.length - 1].push(w); }
  let target = word.split(/\s+/).map(norm).filter(Boolean);
  if (target.length > 1 && !text.toLowerCase().includes(word.toLowerCase())) target = target.slice(0, 1); const lh = size * 1.22; const cy = H * look.y - (lines.length - 1) * lh / 2;
  let res: WordHit | null = null; let idx = 0;
  lines.forEach((L, li) => {
    if (res) return; const lw = ctx.measureText(L.join(' ')).width; const x0 = W / 2 - lw / 2;
    for (let i = 0; i < L.length; i++) {
      if (target.every((tw, j) => norm(L[i + j] ?? '') === tw)) {
        const pre = L.slice(0, i).join(' ') + (i ? ' ' : ''); const seg2 = L.slice(i, i + target.length).join(' ');
        const chars = words.slice(0, idx + i).join(' ').length;
        res = { x: x0 + ctx.measureText(pre).width, y: cy + li * lh, w: ctx.measureText(seg2.replace(/[.,!?;:]+$/, '')).width, h: size, t0: cue.start + (cue.end - cue.start) * (chars / Math.max(1, text.length)) * .9, font, text: seg2.replace(/[.,!?;:]+$/, '') };
        return;
      }
    }
    idx += L.length;
  });
  ctx.restore(); return res;
}
/** pass 1 (sebelum subtitle): garis dari titik benda ke kata */
export function drawCalloutLines(ctx: Ctx, F: Frame, sc: { interact?: InteractSpec }, cues: SubtitleCue[], t: number, look: SubtitleLook, scale: number) {
  for (const c of sc.interact?.callouts ?? []) {
    const an = ANCH[c.at]; const w = findWord(ctx, cues, t, F.W, F.H, look, scale, c.word); if (!an || !w) continue;
    const k = easeOut(seg(t, w.t0, w.t0 + .45)); if (k <= 0) continue;
    const [ax, ay] = an; const wx = w.x + w.w / 2, wy = w.y - w.h * .62;
    const mx = lerp(ax, wx, .5) + (wx > ax ? -60 : 60) * F.u, my = lerp(ay, wy, .45);
    const d = new Path2D(`M${ax},${ay} Q${lerp(ax, mx, k)},${lerp(ay, my, k)} ${lerp(ax, wx, k)},${lerp(ay, wy, k)}`);
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.lineCap = 'round';
    ctx.strokeStyle = C.O; ctx.lineWidth = 14 * F.u; ctx.stroke(d); ctx.strokeStyle = C.yellow; ctx.lineWidth = 7 * F.u; ctx.stroke(d);
    circ(ctx, ax, ay, (16 + 5 * Math.sin(t * 8)) * F.u, null, C.yellow, 6 * F.u); circ(ctx, ax, ay, 8 * F.u, C.yellow, true, 4 * F.u);
    ctx.restore();
  }
}
/** pass 2 (sesudah subtitle): kata yang ditunjuk diberi kotak kuning */
export function drawCalloutWords(ctx: Ctx, F: Frame, sc: { interact?: InteractSpec }, cues: SubtitleCue[], t: number, look: SubtitleLook, scale: number) {
  for (const c of sc.interact?.callouts ?? []) {
    if (!ANCH[c.at]) continue; const w = findWord(ctx, cues, t, F.W, F.H, look, scale, c.word); if (!w || t < w.t0) continue;
    const pop = easeBack(seg(t, w.t0, w.t0 + .3)); const s = 1 + .1 * Math.sin(pop * Math.PI);
    ctx.save(); ctx.translate(w.x + w.w / 2, w.y); ctx.scale(s, s);
    const p = new Path2D(); const pw = w.w + 24 * F.u, ph = w.h * 1.25; (p as any).roundRect ? (p as any).roundRect(-pw / 2, -ph / 2, pw, ph, 16 * F.u) : p.rect(-pw / 2, -ph / 2, pw, ph);
    ctx.fillStyle = C.yellow; ctx.fill(p); ctx.strokeStyle = C.O; ctx.lineWidth = 5 * F.u; ctx.stroke(p);
    ctx.font = w.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.O; ctx.fillText(w.text, 0, 0);
    ctx.restore();
  }
}
