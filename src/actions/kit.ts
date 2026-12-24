// Alat bersama untuk aksi interaktif. Dunia dirancang di kanvas 1080×1920 (meja di y=1180).
// Garis waktu cerita T: 0–3.8 sebelum · 3.8–4.72 mendekat · 4.72 KEJADIAN · 4.72–8 berlangsung · 8–13 sesudah.
import { C, RS, sh, fl, line, circ, hl, tube, clamp, easeOut, seg, isWB } from '../core';
import type { SfxName } from '../motionlib';

export type Ctx = CanvasRenderingContext2D;
export type XY = [number, number];
export type AnchorName = 'tool' | 'target' | 'inner' | 'after';
export type Anchors = Partial<Record<AnchorName, XY>>;
export type Phase = 'before' | 'during' | 'after' | 'through' | 'all';
export interface ActSpec { action: string; phase: Phase; /** waktu cerita awal bila melanjutkan adegan sebelumnya (fase sama) */ cont?: number; callouts?: { word: string; at: AnchorName }[]; object?: string; spill?: boolean; from?: string; to?: string }
export interface ActionDef {
  id: string;
  /** penjelasan untuk Gemini */ desc: string;
  /** kalimat yang memicu aksi ini */ trigger: RegExp;
  /** kalimat yang cocok trigger tapi BUKAN kejadian ini (mis. memukul kentongan) */ skip?: RegExp;
  /** kalimat kejadian (fase during) */ event: RegExp;
  /** kalimat bekas kejadian (fase after) */ after: RegExp;
  /** kalimat lanjutan yang ikut digabung walau tanpa kata pemicu */ join: RegExp;
  /** kata → titik garis penunjuk */ calls: [RegExp, AnchorName, Phase[]][];
  sfx: [number, SfxName, number?][];
  cam: { base: XY; baseH?: XY; focus: XY; peak?: number; z0?: number };
  /** ubah spesifikasi dari isi kalimat (mis. tumpah / benda yang diberikan) */ tune?: (spec: ActSpec, text: string) => void;
  draw(ctx: Ctx, T: number, t: number, spec: ActSpec): Anchors;
}
export const IMPACT = 4.72;

/** bidang lantai/tanah luas: di papan tulis tanpa arsiran (cukup garis tepi) */
export const wbFill = (c: string) => (isWB() ? null : c);
export function roomBg(ctx: Ctx, wall = C.mint, tableY = 1180, table = C.lav, edge = C.lav2) {
  if (RS.wayang) { if (tableY < 2000) { sh(ctx, `M-3000,${tableY} L4000,${tableY} L4000,4000 L-3000,4000 Z`, C.wood); fl(ctx, `M-3000,${tableY} L4000,${tableY} L4000,${tableY + 35} L-3000,${tableY + 35} Z`, C.brown); } return; } // wayang: tanpa dinding, tampil di kelir
  ctx.fillStyle = wall; ctx.fillRect(-3000, -3000, 7000, 7000);
  ctx.globalAlpha = .5; circ(ctx, 170, 300, 260, C.white, false); circ(ctx, 950, 620, 180, C.white, false); ctx.globalAlpha = 1;
  if (isWB()) { line(ctx, `M-3000,${tableY} L4000,${tableY}`, 8); line(ctx, `M-3000,${tableY + 40} L4000,${tableY + 40}`, 4); return; } // papan tulis: meja cukup garis
  sh(ctx, `M-3000,${tableY} L4000,${tableY} L4000,4000 L-3000,4000 Z`, table);
  fl(ctx, `M-3000,${tableY} L4000,${tableY} L4000,${tableY + 35} L-3000,${tableY + 35} Z`, edge);
}

// ---------------- lengan bawah + tangan (dipakai suntik, iris, pukul) ----------------
export const armTop = (x: number) => 880 + 50 * Math.pow(clamp((x + 100) / 860), 2);
export interface Bump { x: number; d: number; w?: number }
export const armY = (x: number, bumps: Bump[] = []) => armTop(x) + bumps.reduce((a, b) => a + b.d * Math.exp(-Math.pow((x - b.x) / (b.w ?? 38), 2)), 0);
export function armPath(bumps: Bump[] = []): string {
  let d = 'M-1400,880';
  for (let x = -120; x <= 760; x += 10) d += ` L${x},${armY(x, bumps).toFixed(1)}`;
  return d + ' Q830,916 900,926 Q990,936 1072,956 Q1104,966 1100,990 Q1096,1012 1064,1014 Q996,1020 934,1040 Q880,1058 822,1080 Q800,1090 790,1095 Q330,1170 -140,1155 L-1400,1155 Z';
}
export function drawForearm(ctx: Ctx, bumps: Bump[] = [], sleeve = C.coral, sleeve2 = C.coral2) {
  sh(ctx, armPath(bumps), C.skin);
  fl(ctx, 'M-1400,1110 L-140,1110 Q330,1130 800,1060 L790,1095 Q330,1170 -140,1155 L-1400,1155 Z', C.skin2);
  sh(ctx, 'M-1400,850 L150,860 Q175,1010 150,1175 L-1400,1180 Z', sleeve);
  fl(ctx, 'M100,860 L150,860 Q175,1010 150,1175 L105,1176 Q128,1010 100,860 Z', sleeve2);
  sh(ctx, 'M120,845 Q160,840 185,850 Q205,1010 182,1185 Q150,1192 125,1185 Q148,1010 120,845 Z', C.pink2);
  line(ctx, 'M-60,880 Q-50,1000 -70,1150', 5); line(ctx, 'M40,870 Q55,1010 35,1160', 5);
  line(ctx, 'M968,966 Q1030,972 1086,984', 4); line(ctx, 'M958,988 Q1012,994 1070,1003', 4);
  sh(ctx, 'M818,1012 Q880,996 938,1014 Q962,1030 938,1046 Q880,1054 820,1046 Z', C.skin);
  fl(ctx, 'M830,1036 Q880,1046 935,1040 Q925,1048 880,1050 Q840,1050 830,1036 Z', C.skin2);
  ctx.globalAlpha = .22; tube(ctx, 'M190,1000 Q400,995 760,1012', C.blue, 10); ctx.globalAlpha = 1;
  hl(ctx, 'M200,898 Q320,895 420,902', 9, C.white, .55);
}

// ---------------- lensa tembus pandang ----------------
export function lens(ctx: Ctx, x: number, y: number, r0: number, k: number, t: number, clip: string | null, inside: () => void) {
  if (k <= 0) return; const r = r0 * easeOut(k);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip(); if (clip) ctx.clip(new Path2D(clip));
  inside(); ctx.restore();
  ctx.save(); ctx.globalAlpha *= k; circ(ctx, x, y, r, null, C.O, 10); circ(ctx, x, y, r, null, C.white, 4);
  ctx.setLineDash([14, 12]); ctx.lineDashOffset = -t * 30; circ(ctx, x, y, r + 16, null, C.white, 4); ctx.setLineDash([]); ctx.restore();
}

// ---------------- efek ----------------
/** garis-garis benturan memancar */
export function burst(ctx: Ctx, x: number, y: number, T: number, t0 = IMPACT, big = 1, from = -.12, step = .13, n = 7) {
  const k = seg(T, t0, t0 + .43); if (k <= 0 || k >= 1) return; const e = easeOut(k);
  ctx.save(); ctx.globalAlpha *= 1 - k;
  for (let i = 0; i < n; i++) { const a = Math.PI * (from - i * step), r0 = (30 + 40 * e) * big, r1 = (60 + 80 * e) * big;
    tube(ctx, `M${x + Math.cos(a) * r0},${y + Math.sin(a) * r0} L${x + Math.cos(a) * r1},${y + Math.sin(a) * r1}`, i % 2 ? C.yellow : C.white, 9); }
  ctx.restore();
}
/** tanda perih / berdenyut (garis zig-zag kecil) */
export function pain(ctx: Ctx, x: number, y: number, k: number, t: number, col = C.coral) {
  if (k <= 0) return; const p = .7 + .3 * Math.sin(t * 9);
  ctx.save(); ctx.globalAlpha *= k;
  for (const [a, r] of [[-2.4, 70], [-1.6, 80], [-.8, 70]] as const) { const cx = x + Math.cos(a) * r * p, cy = y + Math.sin(a) * r * p;
    tube(ctx, `M${cx - 12},${cy + 10} L${cx - 2},${cy - 8} L${cx + 6},${cy + 6} L${cx + 16},${cy - 12}`, col, 7); }
  ctx.restore();
}
export function sparkleAt(ctx: Ctx, x: number, y: number, k: number, rot = 0, s = 1) {
  if (k <= 0 || k >= 1) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= Math.sin(k * Math.PI);
  sh(ctx, 'M0,-34 Q4,-4 34,0 Q4,4 0,34 Q-4,4 -34,0 Q-4,-4 0,-34 Z', C.white, false); ctx.restore();
}
/** tetes cairan */
export function drop(ctx: Ctx, x: number, y: number, s: number, col: string) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); sh(ctx, 'M0,-22 Q16,0 12,10 Q0,22 -12,10 Q-16,0 0,-22 Z', col); ctx.restore();
}
/** asap mengepul */
export function smoke(ctx: Ctx, x: number, y: number, k: number, t: number, n = 6, col = C.grey) {
  if (k <= 0) return; ctx.save();
  for (let i = 0; i < n; i++) { const p = ((t * .35 + i / n) % 1); const r = 22 + p * 60; ctx.globalAlpha = k * (1 - p) * .75;
    circ(ctx, x + Math.sin(p * 6 + i) * 30 + p * 40, y - p * 420, r, col, false); }
  ctx.restore();
}
export { seg, easeOut };
