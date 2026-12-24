/**
 * Benda dari RESEP (uji coba "pustaka benda yang tumbuh sendiri").
 * AI hanya menulis resep JSON (bentuk dasar + warna palet + gerak); mesin ini yang menggambar
 * dengan gaya Kartun Flat yang sama (outline gelap, sisi bayangan, kilap) → hasil seragam.
 * Kotak gambar: berpusat (0,0), alas benda y=200, lebar ±250 (sama dengan PROPS).
 */
import { Ctx, C, sh, fl, hl, withT, tube, clamp } from './core';
import { shade } from './character';

export type Pt = [number, number];
export type Part = {
  /** bentuk: rect | circ | ell | poly | line | tube */
  s: 'rect' | 'circ' | 'ell' | 'poly' | 'line' | 'tube';
  x?: number; y?: number; w?: number; h?: number; r?: number; rx?: number; ry?: number; rot?: number;
  p?: Pt[]; smooth?: boolean;
  /** nama warna palet (C) atau hex (dipaskan ke palet terdekat) */
  c?: string; lw?: number; noLine?: boolean;
  /** sisi kanan digelapkan */ shade?: boolean;
  /** garis kilap di kiri atas */ gloss?: boolean;
  /** kelompok gerak */ g?: string;
};
export type Move = { g: string; k: 'spin' | 'bob' | 'sway' | 'shake' | 'blink' | 'roll'; x?: number; y?: number; sp?: number; amp?: number };
export type Fx = { k: 'steam' | 'smoke' | 'sparkle' | 'drip' | 'wind' | 'sound'; x: number; y: number; n?: number };
export type Recipe = { name: string; parts: Part[]; moves?: Move[]; fx?: Fx[] };

const PAL = Object.entries(C).filter(([k]) => !/^(skin|pale|shadow|counter)/.test(k));
const hex = (s: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(s.trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** warna → warna palet terdekat (nama palet dipakai langsung) */
export function snapColor(c: any): string {
  if (typeof c !== 'string') return C.grey;
  if ((C as any)[c]) return (C as any)[c];
  const base = c.replace(/\d+$/, ''); if ((C as any)[base]) return (C as any)[base];
  const h = hex(c); if (!h) return C.grey;
  let best = C.grey, bd = 1e9;
  for (const [, v] of PAL) { const q = hex(v)!; const d = (q[0] - h[0]) ** 2 * .3 + (q[1] - h[1]) ** 2 * .59 + (q[2] - h[2]) ** 2 * .11; if (d < bd) { bd = d; best = v; } }
  return best;
}
const num = (v: any, d = 0) => (typeof v === 'number' && isFinite(v) ? v : d);
const SHAPES = new Set(['rect', 'circ', 'ell', 'poly', 'line', 'tube']);
const MOVES = new Set(['spin', 'bob', 'sway', 'shake', 'blink', 'roll']);
const FXS = new Set(['steam', 'smoke', 'sparkle', 'drip', 'wind', 'sound']);

function bboxOf(p: Part): [number, number, number, number] {
  const x = num(p.x), y = num(p.y);
  switch (p.s) {
    case 'rect': return [x, y, x + num(p.w, 10), y + num(p.h, 10)];
    case 'circ': { const r = num(p.r, 10); return [x - r, y - r, x + r, y + r]; }
    case 'ell': { const rx = num(p.rx, 10), ry = num(p.ry, 10), m = Math.max(rx, ry); return p.rot ? [x - m, y - m, x + m, y + m] : [x - rx, y - ry, x + rx, y + ry]; }
    default: { const pts = p.p || []; const w = p.s === 'line' || p.s === 'tube' ? num(p.w, 8) / 2 : 0; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [px, py] of pts) { a = Math.min(a, px - w); b = Math.min(b, py - w); c = Math.max(c, px + w); d = Math.max(d, py + w); } return [a, b, c, d]; }
  }
}

/** rapikan resep dari AI: buang bentuk rusak, warna → palet, ukuran & posisi dinormalkan (lebar ≤ 500, tinggi ≤ 440, alas y=200) */
export function cleanRecipe(raw: any): Recipe | null {
  if (!raw || !Array.isArray(raw.parts)) return null;
  const parts: Part[] = [];
  for (const q of raw.parts.slice(0, 60)) {
    if (!q || !SHAPES.has(q.s)) continue;
    const p: Part = { ...q, c: q.s === 'line' ? (q.c ? snapColor(q.c) : C.O) : snapColor(q.c) };
    if (p.p) { if (!Array.isArray(p.p)) continue; p.p = p.p.filter((v: any) => Array.isArray(v) && v.length >= 2 && isFinite(v[0]) && isFinite(v[1])).map((v: any) => [+v[0], +v[1]] as Pt); if (p.p.length < 2 || (p.s === 'poly' && p.p.length < 3)) continue; }
    else if (p.s === 'poly' || p.s === 'line' || p.s === 'tube') continue;
    parts.push(p);
  }
  if (!parts.length) return null;
  // normalisasi ukuran
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const p of parts) { const [x0, y0, x1, y1] = bboxOf(p); a = Math.min(a, x0); b = Math.min(b, y0); c = Math.max(c, x1); d = Math.max(d, y1); }
  const w = c - a, h = d - b; const k = Math.min(500 / Math.max(1, w), 440 / Math.max(1, h));
  const cx = (a + c) / 2, by = d;
  const X = (v: number) => (v - cx) * k, Y = (v: number) => (v - by) * k + 200, S = (v: number) => v * k;
  for (const p of parts) {
    if (p.x != null) p.x = X(num(p.x)); if (p.y != null) p.y = Y(num(p.y));
    for (const key of ['w', 'h', 'r', 'rx', 'ry'] as const) if (p[key] != null) (p as any)[key] = S(num(p[key]));
    if (p.p) p.p = p.p.map(([px, py]) => [X(px), Y(py)] as Pt);
    if (p.lw != null) p.lw = clamp(S(num(p.lw)), 2, 12);
    if (p.s === 'line' || p.s === 'tube') (p as any).w = clamp(S(num((p as any).w, 8)), 3, 60);
  }
  const moves = (Array.isArray(raw.moves) ? raw.moves : []).filter((m: any) => m && MOVES.has(m.k) && typeof m.g === 'string').slice(0, 6)
    .map((m: any) => ({ ...m, x: m.x != null ? X(num(m.x)) : undefined, y: m.y != null ? Y(num(m.y)) : undefined, amp: m.amp }));
  const fx = (Array.isArray(raw.fx) ? raw.fx : []).filter((f: any) => f && FXS.has(f.k)).slice(0, 3).map((f: any) => ({ ...f, x: X(num(f.x)), y: Y(num(f.y)) }));
  return { name: String(raw.name || 'benda'), parts, moves, fx };
}

function pathOf(p: Part): Path2D {
  const P2 = new Path2D(); const x = num(p.x), y = num(p.y);
  switch (p.s) {
    case 'rect': { const w = num(p.w, 10), h = num(p.h, 10), r = Math.min(num(p.r), w / 2, h / 2); (P2 as any).roundRect ? (P2 as any).roundRect(x, y, w, h, Math.max(0, r)) : P2.rect(x, y, w, h); break; }
    case 'circ': P2.arc(x, y, Math.max(.5, num(p.r, 10)), 0, Math.PI * 2); break;
    case 'ell': P2.ellipse(x, y, Math.max(.5, num(p.rx, 10)), Math.max(.5, num(p.ry, 10)), (num(p.rot) * Math.PI) / 180, 0, Math.PI * 2); break;
    default: {
      const pts = p.p!; const closed = p.s === 'poly';
      if (p.smooth && pts.length >= 3) {
        const n = pts.length; const mid = (i: number) => { const A = pts[(i + n) % n], B = pts[(i + 1 + n) % n]; return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; };
        if (closed) { const m0 = mid(-1); P2.moveTo(m0[0], m0[1]); for (let i = 0; i < n; i++) { const m = mid(i); P2.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } P2.closePath(); }
        else { P2.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n - 1; i++) { const m = mid(i); P2.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } P2.lineTo(pts[n - 1][0], pts[n - 1][1]); }
      } else { P2.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) P2.lineTo(pts[i][0], pts[i][1]); if (closed) P2.closePath(); }
    }
  }
  return P2;
}

function moveFor(ctx: Ctx, m: Move, t: number) {
  const sp = num(m.sp, 1), amp = num(m.amp, 1), x = num(m.x), y = num(m.y);
  switch (m.k) {
    case 'spin': ctx.translate(x, y); ctx.rotate(t * sp * 2.4); ctx.translate(-x, -y); break;
    case 'roll': ctx.translate(x, y); ctx.rotate(t * sp * 6); ctx.translate(-x, -y); break;
    case 'bob': ctx.translate(0, Math.sin(t * 3 * sp) * 8 * amp); break;
    case 'sway': ctx.translate(x, y); ctx.rotate(Math.sin(t * 2.2 * sp) * .12 * amp); ctx.translate(-x, -y); break;
    case 'shake': ctx.translate(Math.sin(t * 40 * sp) * 3 * amp, Math.cos(t * 33 * sp) * 2 * amp); break;
    case 'blink': ctx.globalAlpha *= Math.sin(t * 5 * sp) > 0 ? 1 : .25; break;
  }
}

function drawFx(ctx: Ctx, f: Fx, t: number) {
  const n = clamp(num(f.n, 3), 1, 5);
  for (let i = 0; i < n; i++) {
    const k = (t * .6 + i / n) % 1; ctx.save(); ctx.globalAlpha *= (1 - k) * .9;
    const dx = (i - (n - 1) / 2) * 34;
    switch (f.k) {
      case 'steam': hl(ctx, `M${f.x + dx},${f.y - k * 90} q-16,-24 0,-48 q16,-24 0,-48`, 7, C.white, 1); break;
      case 'smoke': fl(ctx, new Path2D(`M${f.x + dx + k * 40},${f.y - k * 140} m-${20 + k * 30},0 a${20 + k * 30},${20 + k * 30} 0 1,0 ${40 + k * 60},0 a${20 + k * 30},${20 + k * 30} 0 1,0 -${40 + k * 60},0`) as any, C.grey, .8); break;
      case 'sparkle': withT(ctx, f.x + dx * 2, f.y - k * 60, 0, .6 + .5 * Math.sin(k * 3), () => sh(ctx, 'M0,-14 Q2,-2 14,0 Q2,2 0,14 Q-2,2 -14,0 Q-2,-2 0,-14Z', C.yellow, false)); break;
      case 'drip': withT(ctx, f.x + dx, f.y + k * 80, 0, .7, () => sh(ctx, 'M0,-22 Q16,0 12,10 Q0,24 -12,10 Q-16,0 0,-22Z', C.blue, true, 4)); break;
      case 'wind': hl(ctx, `M${f.x + k * 80},${f.y + dx} q30,-14 60,0 q30,14 60,0`, 6, C.sky2, 1); break;
      case 'sound': hl(ctx, `M${f.x + k * 60 + 20},${f.y - 40 - k * 20} q24,${40 + k * 20} 0,${80 + k * 40}`, 6, C.O, 1); break;
    }
    ctx.restore();
  }
}

/** gambar resep yang sudah dirapikan */
export function drawRecipe(ctx: Ctx, r: Recipe, t: number) {
  const mv: Record<string, Move> = {}; for (const m of r.moves || []) mv[m.g] = m;
  for (const p of r.parts) {
    ctx.save();
    if (p.g && mv[p.g]) moveFor(ctx, mv[p.g], t);
    const path = pathOf(p); const lw = p.lw ?? 6;
    if (p.s === 'line') sh(ctx, path, null, p.c || C.O, num((p as any).w, 6));
    else if (p.s === 'tube') tube(ctx, pathD(p), p.c!, num((p as any).w, 20));
    else {
      sh(ctx, path, p.c!, p.noLine ? false : true, lw);
      if (p.shade || p.gloss) {
        const [x0, y0, x1, y1] = bboxOf(p); const w = x1 - x0, h = y1 - y0;
        if (p.shade && w > 30) { ctx.save(); ctx.clip(path); ctx.fillStyle = shade(p.c!, -.13); ctx.beginPath(); ctx.moveTo(x1 - w * .26, y0 - 4); ctx.quadraticCurveTo(x1 - w * .16, (y0 + y1) / 2, x1 - w * .26, y1 + 4); ctx.lineTo(x1 + 4, y1 + 4); ctx.lineTo(x1 + 4, y0 - 4); ctx.fill(); ctx.restore(); sh(ctx, path, null, true, lw); }
        if (p.gloss && w > 40 && h > 40) { ctx.save(); ctx.clip(path); hl(ctx, `M${x0 + w * .16},${y0 + h * .55} Q${x0 + w * .16},${y0 + h * .2} ${x0 + w * .42},${y0 + h * .14}`, clamp(Math.min(w, h) * .07, 5, 12)); ctx.restore(); }
      }
    }
    ctx.restore();
  }
  for (const f of r.fx || []) drawFx(ctx, f, t);
}
function pathD(p: Part): string { return (p.p || []).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' '); }

/** contoh untuk prompt AI (few-shot) */
export const RECIPE_FORMAT = `Resep benda (JSON). Kotak gambar bebas, nanti dinormalkan. Urutan parts = urutan gambar (belakang dulu).
parts: {s:"rect",x,y,w,h,r} | {s:"circ",x,y,r} | {s:"ell",x,y,rx,ry,rot} | {s:"poly",p:[[x,y],..],smooth} | {s:"line",p,w} | {s:"tube",p,w}
tiap part: c = nama warna palet (${Object.keys(C).filter(k => !/^(skin|pale|shadow|counter)/.test(k)).join(',')}), shade:true (sisi kanan gelap) untuk bentuk besar, gloss:true (kilap) untuk bentuk mengkilap, g = nama kelompok gerak.
moves: {g,k:"spin"|"roll"|"sway"|"bob"|"shake"|"blink",x,y(poros),sp}. fx: {k:"steam"|"smoke"|"sparkle"|"drip"|"wind"|"sound",x,y}.
Gaya: kartun flat pastel, bentuk sederhana tebal, maks. 30 part, tanpa teks.`;
