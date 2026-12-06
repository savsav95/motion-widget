// =====================================================================
// Adegan interaktif: benda + tubuh saling berinteraksi dengan fase
//   before (sebelum) → during (kejadian) → after (sesudah / bekas kejadian)
// + garis penunjuk dari titik benda ke kata di subtitle.
// Aksi pertama: "inject" (jarum suntik masuk ke lengan, tembus pandang, darah).
// =====================================================================
import { C, sh, fl, line, circ, hl, withT, tube, clamp, lerp, easeIO, easeOut, easeBack, seg } from './core';
import type { SubtitleCue, SubtitleLook } from './styles';

type Ctx = CanvasRenderingContext2D;
interface Frame { W: number; H: number; floor: number; u: number; v: boolean }
export const INTERACT_ACTIONS = ['inject'] as const;
export type InteractAction = typeof INTERACT_ACTIONS[number];
export const INTERACT_PHASES = ['before', 'during', 'after', 'through', 'all'] as const;
export type InteractPhase = typeof INTERACT_PHASES[number];
export const ANCHORS = ['tool', 'target', 'inner', 'after'] as const;
export type AnchorName = typeof ANCHORS[number];
export interface Callout { word: string; at: AnchorName }
export interface InteractSpec { action: InteractAction; phase: InteractPhase; callouts?: Callout[] }

export function cleanInteract(g: any): InteractSpec | undefined {
  if (!g || typeof g !== 'object' || !(INTERACT_ACTIONS as readonly string[]).includes(g.action)) return undefined;
  const phase = (INTERACT_PHASES as readonly string[]).includes(g.phase) ? g.phase : 'all';
  const callouts = (Array.isArray(g.callouts) ? g.callouts : []).filter((c: any) => c && typeof c.word === 'string' && c.word.trim() && (ANCHORS as readonly string[]).includes(c.at))
    .slice(0, 3).map((c: any) => ({ word: c.word.trim().slice(0, 30), at: c.at }));
  return { action: g.action, phase, callouts };
}

// ---------------- waktu: detik adegan → "waktu cerita" T (0–3.8 sebelum, 3.8–8 kejadian, 8–13 sesudah) ----------------
const before = (u: number, D: number) => Math.min(u * Math.max(1, 2.2 / Math.max(D, .1)), 3.79);
const during = (u: number, D: number) => { const a = Math.min(1.75, D * .6); return u < a ? 3.8 + u / a * 1.75 : Math.min(7.99, 5.55 + (u - a) / Math.max(.3, D - a - .15) * 2.44); };
const after = (u: number, D: number) => 8 + Math.min(4.99, u * Math.max(1, 3.5 / Math.max(D, .1)));
export function storyTime(phase: InteractPhase, u: number, D: number): number {
  u = Math.max(0, u);
  if (phase === 'before') return before(u, D);
  if (phase === 'during') return during(u, D);
  if (phase === 'after') return after(u, D);
  if (phase === 'through') { const d = D * .55; return u < d ? during(u, d) : after(u - d, D - d); }
  const d1 = D * .28, d2 = D * .4; return u < d1 ? before(u, d1) : u < d1 + d2 ? during(u - d1, d2) : after(u - d1 - d2, D - d1 - d2);
}
/** efek suara untuk adegan interaktif (detik absolut) */
export function interactSfx(sc: { start: number; end: number; interact?: InteractSpec }): { t: number; name: any; gain?: number }[] {
  if (!sc.interact) return [];
  const EV: [number, string, number?][] = [[.7, 'whoosh'], [1.85, 'ping', .6], [4.45, 'tick'], [4.72, 'hit', .7], [4.75, 'pop'], [5.5, 'shimmer', .5], [8.25, 'whoosh'], [8.95, 'drop'], [10.3, 'drop', .7]];
  const D = sc.end - sc.start, out: { t: number; name: any; gain?: number }[] = []; const T0 = storyTime(sc.interact.phase, 0, D);
  for (const [T, name, gain] of EV) { if (T < T0 - .01) continue; for (let u = 0; u <= D; u += .02) if (storyTime(sc.interact.phase, u, D) >= T) { out.push({ t: +(sc.start + u).toFixed(2), name, gain }); break; } }
  return out;
}

// ---------------- geometri dunia (dirancang di kanvas 1080×1920) ----------------
const ANG = 55 * Math.PI / 180, DX = -Math.cos(ANG), DY = Math.sin(ANG);
const PX = 520, SS = .64, MAXD = 120;
const yTop0 = (x: number) => 880 + 50 * Math.pow(clamp((x + 100) / 860), 2);
const PY = yTop0(PX);
const veinY = (x: number) => 985 + x / 760 * 20;
const XC = { x: 462, y: 978, r: 150 };

function state(T: number, t: number) {
  const armIn = easeOut(seg(T, 0, .9)), synIn = easeOut(seg(T, .6, 1.8));
  const approach = easeIO(seg(T, 3.8, 4.45)), press = seg(T, 4.45, 4.72), pierce = easeOut(seg(T, 4.72, 5.05));
  const pull = easeIO(seg(T, 8.0, 8.35)), away = easeIO(seg(T, 8.35, 9.1));
  const depth = MAXD * pierce * (1 - pull);
  const dent = T < 4.72 ? 16 * Math.sin(press * Math.PI / 2) : 16 * (1 - seg(T, 4.72, 4.85));
  const level = 1 - .6 * easeIO(seg(T, 5.6, 7.6));
  const xr = clamp(seg(T, 4.85, 5.3) - seg(T, 8.5, 8.9));
  const hover = 1 - approach; let tx: number, ty: number;
  if (T < 4.72) { tx = PX - DX * 200 * hover + (1 - synIn) * 600; ty = PY - DY * 200 * hover + dent - (1 - synIn) * 900 + Math.sin(t * 2.2) * 6 * hover; }
  else { tx = PX + DX * depth; ty = PY + DY * depth; }
  if (T > 8.35) { tx += away * 600; ty -= away * 700; }
  return { armIn, depth, dent, level, xr, tx, ty, blood: easeBack(seg(T, 8.7, 9.3)), trickle: easeIO(seg(T, 9.3, 11.2)), bruise: seg(T, 9.0, 10.5), push: seg(T, 5.6, 7.9) };
}
type St = ReturnType<typeof state>;

function camera(T: number, F: Frame) {
  let z = lerp(1.2, 1.26, seg(T, 0, 3.8));
  z = lerp(z, 1.34, easeIO(seg(T, 3.8, 4.45)));
  z = lerp(z, 1.72, easeIO(seg(T, 4.45, 4.85)));
  z = lerp(z, 1.8, seg(T, 4.85, 8));
  z = lerp(z, 1.5, easeIO(seg(T, 8, 8.9)));
  z = lerp(z, 1.62, seg(T, 8.9, 13));
  const f = clamp((z - 1.2) / .5);
  const sk = T > 4.72 ? Math.max(0, 1 - seg(T, 4.72, 5.1)) : 0;
  const fit = F.v ? 1 : .78;
  return { z: z * fit, cx: lerp(F.v ? 690 : 600, 470, f), cy: lerp(F.v ? 990 : 860, 975, f), sx: F.W / 2 + Math.sin(T * 90) * 10 * sk, sy: (F.v ? 1000 : F.H * .47) + Math.cos(T * 77) * 8 * sk };
}

// ---------------- gambar ----------------
function drawBg(ctx: Ctx, wall: string) {
  ctx.fillStyle = wall; ctx.fillRect(-3000, -3000, 7000, 7000);
  ctx.globalAlpha = .5; circ(ctx, 170, 300, 260, C.mint2, false); circ(ctx, 950, 620, 180, C.mint2, false); ctx.globalAlpha = 1;
  sh(ctx, 'M-3000,1180 L4000,1180 L4000,4000 L-3000,4000 Z', C.lav);
  fl(ctx, 'M-3000,1180 L4000,1180 L4000,1215 L-3000,1215 Z', C.lav2);
}
function armPath(dent: number): string {
  let d = 'M-1400,880';
  for (let x = -120; x <= 760; x += 10) d += ` L${x},${(yTop0(x) + dent * Math.exp(-Math.pow((x - PX) / 38, 2))).toFixed(1)}`;
  return d + ' Q830,916 900,926 Q990,936 1072,956 Q1104,966 1100,990 Q1096,1012 1064,1014 Q996,1020 934,1040 Q880,1058 822,1080 Q800,1090 790,1095 Q330,1170 -140,1155 L-1400,1155 Z';
}
function drawArm(ctx: Ctx, s: St) {
  sh(ctx, armPath(s.dent), C.skin);
  fl(ctx, 'M-1400,1110 L-140,1110 Q330,1130 800,1060 L790,1095 Q330,1170 -140,1155 L-1400,1155 Z', C.skin2);
  sh(ctx, 'M-1400,850 L150,860 Q175,1010 150,1175 L-1400,1180 Z', C.coral);
  fl(ctx, 'M100,860 L150,860 Q175,1010 150,1175 L105,1176 Q128,1010 100,860 Z', C.coral2);
  sh(ctx, 'M120,845 Q160,840 185,850 Q205,1010 182,1185 Q150,1192 125,1185 Q148,1010 120,845 Z', C.pink2);
  line(ctx, 'M-60,880 Q-50,1000 -70,1150', 5); line(ctx, 'M40,870 Q55,1010 35,1160', 5);
  line(ctx, 'M968,966 Q1030,972 1086,984', 4); line(ctx, 'M958,988 Q1012,994 1070,1003', 4);
  sh(ctx, 'M818,1012 Q880,996 938,1014 Q962,1030 938,1046 Q880,1054 820,1046 Z', C.skin);
  fl(ctx, 'M830,1036 Q880,1046 935,1040 Q925,1048 880,1050 Q840,1050 830,1036 Z', C.skin2);
  ctx.globalAlpha = .22; tube(ctx, 'M190,1000 Q400,995 760,1012', C.blue, 10); ctx.globalAlpha = 1;
  hl(ctx, 'M200,898 Q320,895 420,902', 9, C.white, .55);
  if (s.bruise > 0) { ctx.globalAlpha = .28 * s.bruise; circ(ctx, PX - 6, PY + 18, 34, C.coral, false); ctx.globalAlpha = 1; }
}
function drawBlood(ctx: Ctx, s: St) {
  if (s.blood <= 0) return; const r = 13 * s.blood;
  if (s.trickle > 0) { const L = 70 * s.trickle, ex = PX - 10 - 6 * s.trickle, ey = PY + 8 + L;
    tube(ctx, `M${PX - 4},${PY + 4} Q${PX - 14},${PY + L * .5} ${ex},${ey}`, C.red, 8);
    withT(ctx, ex, ey + 4, 0, .6 + .08 * Math.sin(s.trickle * 9), () => sh(ctx, 'M0,-22 Q16,0 12,10 Q0,22 -12,10 Q-16,0 0,-22 Z', C.red)); }
  sh(ctx, `M${PX - r},${PY + 2} Q${PX - r},${PY - r * 1.5} ${PX},${PY - r * 1.6} Q${PX + r},${PY - r * 1.5} ${PX + r},${PY + 2} Z`, C.red);
}
function drawSyringe(ctx: Ctx, s: St, T: number) {
  withT(ctx, s.tx, s.ty, -55, SS, () => {
    const stop = 300 + 250 * s.level, pad = stop + 290;
    sh(ctx, 'M0,0 L18,-5 L262,-5 L262,5 L18,5 Z', C.silver, true, 4); hl(ctx, 'M30,-1.5 L250,-1.5', 3, C.white, .9);
    sh(ctx, 'M262,-14 L300,-18 L300,18 L262,14 Z', C.green2);
    sh(ctx, 'M295,-38 L560,-38 L560,38 L295,38 Z', C.white);
    fl(ctx, `M299,-34 L${stop},-34 L${stop},34 L299,34 Z`, C.sky);
    ctx.globalAlpha = .55; fl(ctx, `M299,10 L${stop},10 L${stop},34 L299,34 Z`, C.sky2); ctx.globalAlpha = 1;
    for (let i = 0; i < 6; i++) line(ctx, `M${330 + i * 38},-38 L${330 + i * 38},-20`, 3);
    sh(ctx, `M${stop},-34 L${stop + 18},-34 L${stop + 18},34 L${stop},34 Z`, C.dark, true, 3);
    sh(ctx, 'M556,-70 L574,-70 L574,70 L556,70 Z', C.white, true, 4);
    sh(ctx, `M${stop + 18},-12 L${pad},-12 L${pad},12 L${stop + 18},12 Z`, C.grey, true, 4);
    sh(ctx, `M${pad},-46 L${pad + 16},-46 L${pad + 16},46 L${pad},46 Z`, C.grey, true, 4);
    hl(ctx, 'M310,-26 L540,-26', 6, C.white, .8);
    tube(ctx, `M640,72 Q${(640 + pad) / 2 + 30},60 ${pad + 22},10`, C.sky2, 38);
    sh(ctx, 'M590,40 Q600,110 660,125 Q730,130 745,80 Q750,40 700,30 Q640,25 590,40 Z', C.sky2);
    tube(ctx, 'M600,52 Q585,95 548,78', C.sky2, 30); tube(ctx, 'M620,64 Q605,118 566,100', C.sky2, 30);
    fl(ctx, 'M700,40 Q745,50 740,90 Q725,118 690,122 Q730,90 700,40 Z', C.blue);
  });
  const g = seg(T, 1.85, 2.4); if (g > 0 && g < 1) withT(ctx, s.tx, s.ty, g * 90, 1, () => { ctx.globalAlpha = Math.sin(g * Math.PI); sh(ctx, 'M0,-34 Q4,-4 34,0 Q4,4 0,34 Q-4,4 -34,0 Q-4,-4 0,-34 Z', C.white, false); ctx.globalAlpha = 1; });
}
function drawXray(ctx: Ctx, s: St, t: number) {
  if (s.xr <= 0) return; const r = XC.r * easeOut(s.xr);
  ctx.save(); ctx.beginPath(); ctx.arc(XC.x, XC.y, r, 0, Math.PI * 2); ctx.clip(); ctx.clip(new Path2D(armPath(0)));
  ctx.globalAlpha = .93; ctx.fillStyle = '#FBE3D6'; ctx.fillRect(0, 700, 1080, 600); ctx.globalAlpha = 1;
  tube(ctx, `M150,${yTop0(150) + 16} Q420,${yTop0(420) + 14} 700,${yTop0(700) + 16}`, C.peach, 16);
  for (let i = 0; i < 14; i++) circ(ctx, 270 + i * 24, 940 + (i % 3) * 10, 9, C.cream2, C.yellow2, 2);
  tube(ctx, `M150,${veinY(150)} L700,${veinY(700)}`, C.red, 46);
  hl(ctx, `M160,${veinY(160) - 10} L690,${veinY(690) - 10}`, 6, C.white, .4);
  for (let i = 0; i < 10; i++) { const x = 150 + ((i * 60 - t * 70) % 560 + 560) % 560; circ(ctx, x, veinY(x) + (i % 2 ? 7 : -6), 7, C.coral2, false); }
  if (s.push > 0) for (let i = 0; i < 12; i++) { const k = (t * .9 + i / 12) % 1; if (k > s.push + .05) continue; const x = s.tx - k * 260; ctx.globalAlpha = 1 - k * .7; circ(ctx, x, veinY(x) + Math.sin(i * 2.1) * 9, 7, C.sky, false); }
  ctx.globalAlpha = 1;
  if (s.depth > 2) { const ex = PX + DX * s.depth, ey = PY + DY * s.depth; line(ctx, `M${PX},${PY} L${ex},${ey}`, 15); line(ctx, `M${PX},${PY} L${ex},${ey}`, 8, C.silver); }
  ctx.restore();
  ctx.save(); ctx.globalAlpha = s.xr; circ(ctx, XC.x, XC.y, r, null, C.O, 10); circ(ctx, XC.x, XC.y, r, null, C.white, 4);
  ctx.setLineDash([14, 12]); ctx.lineDashOffset = -t * 30; circ(ctx, XC.x, XC.y, r + 16, null, C.white, 4); ctx.setLineDash([]); ctx.restore();
}
function drawBurst(ctx: Ctx, T: number) {
  const k = seg(T, 4.72, 5.15); if (k <= 0 || k >= 1) return; const e = easeOut(k);
  ctx.save(); ctx.globalAlpha = 1 - k;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (.12 + i * .13), r0 = 30 + 40 * e, r1 = 60 + 80 * e;
    tube(ctx, `M${PX + Math.cos(a) * r0},${PY + Math.sin(a) * r0} L${PX + Math.cos(a) * r1},${PY + Math.sin(a) * r1}`, i % 2 ? C.yellow : C.white, 9); }
  ctx.restore();
}

/** titik-titik penting (koordinat layar) di frame terakhir, untuk garis penunjuk */
let ANCH: Partial<Record<AnchorName, [number, number]>> = {};

export function drawInteract(ctx: Ctx, F: Frame, sc: { start: number; end: number; bgColor?: string; interact?: InteractSpec }, t: number) {
  const I = sc.interact!; const T = storyTime(I.phase, t - sc.start, sc.end - sc.start); const s = state(T, t), cam = camera(T, F);
  ctx.save(); ctx.translate(cam.sx, cam.sy); ctx.scale(cam.z, cam.z); ctx.translate(-cam.cx, -cam.cy);
  drawBg(ctx, typeof sc.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(sc.bgColor) ? sc.bgColor : C.mint);
  const inside = s.tx < PX + 5 && s.depth > 0;
  ctx.save(); ctx.translate(-(1 - s.armIn) * 1600, 0);
  if (inside) drawSyringe(ctx, s, T);
  drawArm(ctx, s); drawBlood(ctx, s); drawXray(ctx, s, t);
  ctx.restore();
  if (!inside) drawSyringe(ctx, s, T);
  drawBurst(ctx, T);
  ctx.restore();
  const scr = (x: number, y: number): [number, number] => [(x - cam.cx) * cam.z + cam.sx, (y - cam.cy) * cam.z + cam.sy];
  ANCH = { tool: scr(s.tx, s.ty), target: scr(PX, PY) };
  if (s.xr > .5) ANCH.inner = scr(395, veinY(395));
  if (s.blood > .3) ANCH.after = scr(PX - 10 - 6 * s.trickle, PY + 14 + 70 * s.trickle);
}

// ---------------- garis penunjuk ke kata di subtitle ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9à-ÿ-]/gi, '');
interface WordHit { x: number; y: number; w: number; h: number; t0: number; font: string; text: string }
function findWord(ctx: Ctx, cues: SubtitleCue[], t: number, W: number, H: number, look: SubtitleLook, scale: number, word: string): WordHit | null {
  const cue = cues.find(c => t >= c.start && t < c.end); if (!cue) return null;
  const size = look.size * scale, font = look.font.replace('{s}', String(Math.round(size)));
  ctx.save(); ctx.font = font;
  const text = look.upper ? cue.text.toUpperCase() : cue.text; const words = text.split(' ');
  const lines: string[][] = [[]]; for (const w of words) { const test = [...lines[lines.length - 1], w].join(' '); if (ctx.measureText(test).width > W * .82 && lines[lines.length - 1].length) lines.push([w]); else lines[lines.length - 1].push(w); }
  const target = word.split(/\s+/).map(norm).filter(Boolean); const lh = size * 1.22; const cy = H * look.y - (lines.length - 1) * lh / 2;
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
