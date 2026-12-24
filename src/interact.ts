// =====================================================================
// Adegan interaktif: benda + tubuh saling berinteraksi dengan fase
//   before (sebelum) → during (kejadian) → after (sesudah / bekas kejadian)
// + garis penunjuk dari titik benda ke kata di subtitle.
// Tiap aksi ada di src/actions/*.ts (gambar, titik penting, kamera, SFX, kata pemicu).
// =====================================================================
import { C, RS, circ, clamp, lerp, easeIO, easeOut, easeBack, seg, isWB, WBP } from './core';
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
/** whiteboard: pindahkan titik garis penunjuk dari koordinat area papan ke layar */
export function mapAnchors(fn: (x: number, y: number) => [number, number]) { for (const k of Object.keys(ANCH) as AnchorName[]) { const p = ANCH[k]; if (p) ANCH[k] = fn(p[0], p[1]); } }

export function drawInteract(ctx: Ctx, F: Frame, sc: { start: number; end: number; bgColor?: string; interact?: InteractSpec }, t: number) {
  const I = sc.interact!; const A = BY_ID[I.action]; if (!A) return;
  const T = storyTime(I.phase, t - sc.start, sc.end - sc.start, I.cont); const cam = camera(A, T, F);
  ctx.save(); ctx.translate(cam.sx, cam.sy); ctx.scale(cam.z, cam.z); ctx.translate(-cam.cx, -cam.cy);
  // whiteboard: bidang latar polos (dinding, lensa tembus pandang) memakai warna papan
  const wbm = isWB(); if (wbm) { const fr = CanvasRenderingContext2D.prototype.fillRect; (ctx as any).fillRect = function (x: number, y: number, w: number, h: number) { const fs = ctx.fillStyle; if (typeof fs === 'string') ctx.fillStyle = WBP.board; fr.call(ctx, x, y, w, h); ctx.fillStyle = fs; }; }
  // wayang: dinding penuh dibuang (adegan tampil di kelir)
  const wym = RS.wayang && !wbm; if (wym) { const fr = ctx.fillRect; (ctx as any).fillRect = function (x: number, y: number, w: number, h: number) { if (w >= 3000 && h >= 3000) return; fr.call(ctx, x, y, w, h); }; }
  let an: Anchors; try { an = A.draw(ctx, T, t, I); } finally { if (wbm || wym) delete (ctx as any).fillRect; }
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
    const A = ACTIONS.find(a => a.trigger.test(tx0) && !a.skip?.test(tx0)); if (!A) continue;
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

// ---------------- garis penekanan: dari titik benda ke label kata (melayang di dekat benda) ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9à-ÿ-]/gi, '');
/** detik saat kata diucapkan (dari subtitle di dalam adegan); tanpa subtitle → awal adegan */
function wordTime(cues: SubtitleCue[] | undefined, sc: { start: number; end: number }, word: string, i: number): number {
  const target = word.split(/\s+/).map(norm).filter(Boolean)[0];
  for (const c of cues ?? []) {
    if (c.end <= sc.start || c.start >= sc.end) continue;
    const words = c.text.split(/\s+/); const k = words.findIndex(w => norm(w) === target || (target.length > 3 && norm(w).startsWith(target)));
    if (k >= 0) return Math.max(sc.start, c.start + (c.end - c.start) * (words.slice(0, k).join(' ').length / Math.max(1, c.text.length)) * .9);
  }
  return sc.start + .35 + i * .8;
}
export function drawCalloutWords(ctx: Ctx, F: Frame, sc: { start: number; end: number; interact?: InteractSpec }, cues: SubtitleCue[] | undefined, t: number, look: SubtitleLook, scale: number) {
  const list = sc.interact?.callouts ?? []; if (!list.length) return;
  const u = F.u, size = Math.round(58 * scale), font = look.font.replace('{s}', String(size));
  const bottom = F.H * look.y - look.size * scale * 1.5 - 14 * u; // jangan menutupi subtitle
  const boxes: { x: number; y: number; w: number; h: number }[] = []; let side0 = 0;
  list.forEach((c, i) => {
    const an = ANCH[c.at]; if (!an) return;
    const t0 = wordTime(cues, sc, c.word, i); const k = easeOut(seg(t, t0, t0 + .35)); if (k <= 0) return;
    const fade = 1 - seg(t, sc.end - .2, sc.end);
    const text = c.word.charAt(0).toUpperCase() + c.word.slice(1);
    ctx.save(); ctx.font = font; const bw = ctx.measureText(text).width + 44 * u, bh = size * 1.45; ctx.restore();
    const [ax, ay] = an; const pad = 30 * u;
    const side = i === 0 || !side0 ? (ax < F.W / 2 ? -1 : 1) : -side0; side0 = side;
    let lx = clamp(ax + side * (bw / 2 + 120 * u), pad + bw / 2, F.W - pad - bw / 2), ly = clamp(ay - 230 * u, pad + bh / 2, bottom - bh / 2);
    for (const b of boxes) if (Math.abs(lx - b.x) < (bw + b.w) / 2 + 10 && Math.abs(ly - b.y) < (bh + b.h) / 2 + 10) ly = b.y - (bh + b.h) / 2 - 16 * u < pad + bh / 2 ? b.y + (bh + b.h) / 2 + 16 * u : b.y - (bh + b.h) / 2 - 16 * u;
    boxes.push({ x: lx, y: ly, w: bw, h: bh });
    // titik di tepi kotak yang paling dekat ke benda
    const ex = clamp(ax, lx - bw / 2, lx + bw / 2), ey = clamp(ay, ly - bh / 2, ly + bh / 2);
    const mx = lerp(ax, ex, .5) + (ex > ax ? -40 : 40) * u, my = lerp(ay, ey, .5);
    const d = new Path2D(`M${ax},${ay} Q${lerp(ax, mx, k)},${lerp(ay, my, k)} ${lerp(ax, ex, k)},${lerp(ay, ey, k)}`);
    ctx.save(); ctx.globalAlpha *= Math.min(1, k * 2) * fade; ctx.lineCap = 'round';
    ctx.strokeStyle = C.O; ctx.lineWidth = 13 * u; ctx.stroke(d); ctx.strokeStyle = C.yellow; ctx.lineWidth = 6 * u; ctx.stroke(d);
    circ(ctx, ax, ay, (16 + 5 * Math.sin(t * 8)) * u, null, C.yellow, 6 * u); circ(ctx, ax, ay, 8 * u, C.yellow, true, 4 * u);
    const pop = easeBack(seg(t, t0 + .2, t0 + .5));
    if (pop > 0) {
      ctx.translate(lx, ly); ctx.scale(pop, pop);
      const p = new Path2D(); (p as any).roundRect ? (p as any).roundRect(-bw / 2, -bh / 2, bw, bh, 18 * u) : p.rect(-bw / 2, -bh / 2, bw, bh);
      ctx.fillStyle = 'rgba(30,27,58,.25)'; ctx.translate(0, 7 * u); ctx.fill(p); ctx.translate(0, -7 * u);
      ctx.fillStyle = C.yellow; ctx.fill(p); ctx.strokeStyle = C.O; ctx.lineWidth = 6 * u; ctx.stroke(p);
      ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.O; ctx.fillText(text, 0, 2 * u);
    }
    ctx.restore();
  });
}
