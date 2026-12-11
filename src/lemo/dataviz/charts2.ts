// @ts-nocheck
// Bentuk gambar tambahan gaya Data Storytelling (pensil di kertas krem), dibuat untuk Motion:
// pie/donat, waffle 10×10, orang (X dari Y), slope (dulu→sekarang), kali lipat, batang mendatar,
// alur sebab→akibat, daftar centang, dua kolom (versus / mitos–fakta), pertanyaan, kutipan,
// garis waktu, peta pikiran, ikon sketsa. Semua memakai primitif mesin Lemo-Opuscar (engine.ts).
import * as E from './engine';
import { drawEdIcon, findEdIcon } from '../../ed-icons';
import { findNumbers } from '../../edfit';
/** kata pertama angka di kalimat (untuk sinkron: angka besar muncul saat diucapkan) */
export const numCue = (text, k = 0) => { const n = findNumbers(text || '')[k]; return n ? ((text.slice(n.at).match(/^\S+/)?.[0] ?? '').replace(/^rp/i, '').replace(/[.,;:!?]+$/, '') || undefined) : undefined; };
const { P } = E;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const eo = t => 1 - Math.pow(1 - clamp(t), 3);

let _dm = null; const dummy = () => (_dm ||= new OffscreenCanvas(8, 8).getContext('2d'));
const circle = (x, y, r, n = 56, a0 = -Math.PI / 2) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a0 + i / n * Math.PI * 2) * r, y + Math.sin(a0 + i / n * Math.PI * 2) * r]);
const rrect = (x0, y0, x1, y1, r = 18) => { const o = []; const arc = (cx, cy, a) => { for (let k = 0; k <= 6; k++) { const t = a + k / 6 * Math.PI / 2; o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } };
  arc(x1 - r, y0 + r, -Math.PI / 2); arc(x1 - r, y1 - r, 0); arc(x0 + r, y1 - r, Math.PI / 2); arc(x0 + r, y0 + r, Math.PI); return o; };
function wrap(s, size, maxW, max = 3, font = 'Caveat', weight = 500) {
  const g = dummy(); g.font = `${weight} ${size}px ${font}`; const out = []; let cur = '';
  for (const w of String(s).split(/\s+/).filter(Boolean)) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out.slice(0, max);
}
const fit = (s, size, maxW, min = .5) => { const w = E.measureHand(dummy(), s, size); return w > maxW ? Math.max(size * min, size * maxW / w) : size; };
function fmt(v) { const a = Math.abs(v); if (a >= 1e12) return (v / 1e12).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' T'; if (a >= 1e9) return (v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M'; if (a >= 1e6) return (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt'; return v.toLocaleString('id-ID', { maximumFractionDigits: 2 }); }
export const withUnit = (v, u) => !u ? fmt(v) : (u === '%' ? fmt(v) + '%' : u === 'x' ? fmt(v) + '×' : /^(rp|\$|us\$|€)/i.test(u) ? u + ' ' + fmt(v) : fmt(v) + ' ' + u);
const GENERIC = new Set(['chart-pie', 'chart-pie-slice', 'percent', 'chart-bar', 'chart-line', 'chart-line-up', 'chart-line-down', 'chart-bar-horizontal', 'trend-up', 'trend-down', 'numpad', 'calculator', 'hash', 'list-numbers']);
const HOT = '#C8553D', COOL = '#4F7CAC', TINT = '#E9DFCB';

// ---------- bahan kertas: stabilo, kertas tempel, selotip ----------
export function highlight(g, x0, x1, y, h, p, col = 'rgba(255,214,64,.5)') {
  if (p <= 0) return; const e = x0 + (x1 - x0) * clamp(p); g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.beginPath();
  g.moveTo(x0 - 6, y - h * .45); for (let x = x0; x <= e; x += 24) g.lineTo(x, y - h * .5 + Math.sin(x * .07) * 2.5); g.lineTo(e + 6, y - h * .42); g.lineTo(e + 3, y + h * .5); for (let x = e; x >= x0; x -= 24) g.lineTo(x, y + h * .48 + Math.sin(x * .05 + 1) * 2.5); g.closePath(); g.fill(); g.restore();
  return [e, y];
}
export function tape(g, x, y, w, rot, a = 1) { g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= a * .78; g.fillStyle = '#E9E2CF'; g.beginPath(); g.moveTo(-w / 2, -w * .16); for (let k = 0; k <= 6; k++) g.lineTo(-w / 2 + w * k / 6, -w * .16 + (k % 2 ? 2 : -2)); g.lineTo(w / 2, w * .16); for (let k = 6; k >= 0; k--) g.lineTo(-w / 2 + w * k / 6, w * .16 + (k % 2 ? -2 : 2)); g.closePath(); g.fill(); g.strokeStyle = 'rgba(120,100,70,.25)'; g.lineWidth = 1; g.stroke(); g.restore(); }
export function sticky(g, cx, cy, w, h, rot, p) {
  if (p <= 0) return; const a = clamp(p * 1.6), s = .9 + .1 * eo(p); g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(s, s); g.globalAlpha *= a;
  g.fillStyle = 'rgba(70,50,30,.16)'; g.fillRect(-w / 2 + 8, -h / 2 + 12, w, h);
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, '#FFF0A6'); gr.addColorStop(1, '#F8E27C'); g.fillStyle = gr; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-w / 2, -h / 2, w, h * .12); g.restore(); tape(g, cx + Math.sin(rot) * h * .5, cy - Math.cos(rot) * h * .5, w * .34, rot - .05, a);
}

// ---------- ikon sketsa: ikon Phosphor dibuka pensil kiri→kanan, latar ikon diarsir warna data ----------
const ICONS = new Map();
export function iconFor(key, text, avoid, fallback = false) { if (ICONS.has(key)) return ICONS.get(key); let n = text ? findEdIcon(text, avoid) : undefined;
  if (!n && fallback && text) { const names = new Set((text.match(/(?<=\s)[A-Z][a-z]{2,}/g) || [])); n = /\?/.test(text) ? 'question' : names.size >= 2 || /\b(mereka|kami|kita|keluarga|warga|orang-orang)\b/i.test(text) ? 'users' : names.size === 1 || /\b(dia|ia|aku|saya)\b/i.test(text) ? 'user' : 'lightbulb'; if (avoid?.has(n)) n = 'chat-circle-text'; }
  if (n || ICONS.size > 600) ICONS.set(key, n); return n; }
export function sketchIcon(g, name, x, y, size, p, o = {}) {
  if (!name || p <= 0) return undefined;
  const { back = HOT, alpha = .55 } = o, e = clamp(p);
  g.save(); g.beginPath(); g.rect(x - size / 2 - 4, y - size / 2 - 4, (size + 8) * e, size + 8); g.clip();
  const ok = drawEdIcon(g, name, x, y, size, back, P.ink, alpha);
  g.restore(); if (!ok) return undefined;
  return e < 1 ? [x - size / 2 + size * e, y + Math.sin(e * 26) * size * .32] : undefined;
}
function iconOp(ops, name, x, y, size, d = .8, o = {}) { if (!name) return false; ops.push({ d, cue: o.cue, at: [x - size / 2, y], draw: (g, p) => sketchIcon(g, name, x, y, size, p, o) }); return true; }
function handOp(ops, s, x, y, size, o = {}) { if (!s) return; ops.push({ d: .25 + s.length * .03, cue: o.cue, red: o.color === P.red, at: [x, y], draw: (g, p) => E.handText(g, s, x, y, { size, progress: p, color: P.blue, ...o }).tip }); }
function typeOp(ops, s, x, y, size, o = {}) { if (!s) return; ops.push({ d: .3, pen: false, at: [x, y], draw: (g, p) => { E.setType(g, s, x, y, { size, progress: p, track: 2, ...o }); } }); }
function arrow(g, a, b, p, o = {}) {
  const tip = E.leader(g, a, b, { color: P.red, width: 2.2, progress: p, bend: o.bend ?? .18 });
  if (p >= 1) { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + (o.bend ?? .18) * 1.2, L = o.head ?? 22; E.pencilStroke(g, [[b[0] - Math.cos(ang - .5) * L, b[1] - Math.sin(ang - .5) * L], b, [b[0] - Math.cos(ang + .5) * L, b[1] - Math.sin(ang + .5) * L]], { color: P.red, width: 2.2, passes: 1 }); }
  return tip;
}
const sourceOp = (ops, sp, Lo) => { if (sp.source) ops.push({ d: .3, pen: false, at: [Lo.x0, Lo.y1], draw: (g, p) => { E.setType(g, 'SUMBER: ' + sp.source.toUpperCase(), Lo.x1, Lo.y1 + (Lo.vert ? 110 : 80), { size: Lo.vert ? 22 : 18, align: 'right', progress: p, track: 1 }); } }); };

/** ops bentuk tambahan, atau null bila bentuk lama */
export function moreCharts(sp, Lo, zoom, seed, key, text) {
  const ops = [], { x0, x1, y0, y1, vert } = Lo, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, Wd = x1 - x0, Ht = y1 - y0;
  const vals = sp.values || [], labels = sp.labels || [], unit = sp.unit || '', items = (sp.items || []).filter(Boolean);
  const hs = vert ? 60 : 50; // ukuran tulisan tangan
  const mainIcon = sp.icon || iconFor(key + ':m', (sp.title || '') + ' ' + text + ' ' + items.join(' '), GENERIC, true);
  switch (sp.chart) {
    case 'pie': {
      const two = vals.length === 2, a = clamp(vals[0] / 100), R = vert ? 300 : 200, c = vert ? [cx, y0 + R + 20] : [x0 + 260, cy];
      ops.push({ d: .5, at: [c[0], c[1] - R], draw: (g, p) => E.pencilStroke(g, circle(c[0], c[1], R), { width: 2, progress: p, color: P.ink, passes: 2 }) });
      ops.push({ d: 1.1, red: true, at: [c[0], c[1] - R], draw: (g, p) => { const e = eo(p) * a, path = [c, ...circle(c[0], c[1], R - 2, Math.max(2, Math.ceil(64 * e)), -Math.PI / 2).map(([x, y], i, A) => { const t = -Math.PI / 2 + e * Math.PI * 2 * i / (A.length - 1); return [c[0] + Math.cos(t) * (R - 2), c[1] + Math.sin(t) * (R - 2)]; })];
        if (two && p >= 1) { const rest = [c, ...Array.from({ length: 49 }, (_, i) => { const t = -Math.PI / 2 + (a + (1 - a) * i / 48) * Math.PI * 2; return [c[0] + Math.cos(t) * (R - 2), c[1] + Math.sin(t) * (R - 2)]; })]; E.inkShape(g, rest, { fill: COOL, hatch: .4, seed: seed + 3, width: 1.2 }); }
        if (e > .005) E.inkShape(g, path, { fill: HOT, hatch: .5, seed, width: 1.4 }); const t = -Math.PI / 2 + e * Math.PI * 2; return [c[0] + Math.cos(t) * R, c[1] + Math.sin(t) * R]; } });
      ops.push({ d: .3, pen: false, at: c, draw: (g, p) => { g.save(); g.globalAlpha *= p; g.fillStyle = P.paper; g.beginPath(); g.arc(c[0], c[1], R * .56, 0, Math.PI * 2); g.fill(); g.restore(); E.pencilStroke(g, circle(c[0], c[1], R * .56), { width: 1.4, progress: p, color: P.ink, passes: 1 }); } });
      const big = withUnit(vals[0], '%'), bs = fit(big, R * .5, R * .95, .4);
      ops.push({ d: .5, focus: c, cue: numCue(text), at: [c[0] - R * .4, c[1]], draw: (g, p) => E.handText(g, big, c[0], c[1] + bs * .32, { size: bs, weight: 700, color: P.red, align: 'center', progress: p, zoom }).tip });
      const lab = (labels[0] && labels[0].length > 2 ? labels[0] : sp.note) || '';
      const tx = vert ? cx : x0 + 560, ty = vert ? c[1] + R + 110 : cy - 60;
      if (lab) { const fs = fit(lab, hs, vert ? Wd : Wd - 600), lw = E.measureHand(dummy(), lab, fs), hx = vert ? tx - lw / 2 : tx; ops.push({ d: .35, pen: false, at: [hx, ty], draw: (g, p) => { highlight(g, hx - 8, hx + lw + 8, ty - fs * .3, fs * .62, p); } }); handOp(ops, lab, tx, ty, fs, { align: vert ? 'center' : 'left' }); }
      if (two && labels[1]) handOp(ops, withUnit(vals[1], '%') + ' ' + labels[1], tx, ty + hs * 1.2, hs * .8, { align: vert ? 'center' : 'left', color: COOL });
      if (!two) iconOp(ops, mainIcon, vert ? cx + R * .95 : x0 + 560 + 110, vert ? c[1] - R * .9 : cy + 110, vert ? 150 : 170);
      break;
    }
    case 'waffle': {
      const a = Math.round(clamp(vals[0] / 100) * 100), side = vert ? Math.min(Wd, Ht * .6) : Ht * .98, s = side / 10, gx = vert ? cx - side / 2 : x0 + 20, gy = vert ? y0 : cy - side / 2;
      ops.push({ d: 1.8, at: [gx, gy], draw: (g, p) => { const k = Math.floor(p * 100); let tip;
        for (let i = 0; i < 100; i++) { const r = Math.floor(i / 10), col = i % 10, x = gx + col * s, y = gy + (9 - r) * s; // isi dari bawah
          if (i < k) { if (i < a) { g.fillStyle = E.valueColor(.5 + .7 * (i / Math.max(1, a))); g.fillRect(x + s * .1, y + s * .1, s * .8, s * .8); } else { g.strokeStyle = 'rgba(110,102,92,.45)'; g.lineWidth = 1.2; g.strokeRect(x + s * .14, y + s * .14, s * .72, s * .72); } }
          if (i === k) tip = [x + s / 2, y + s / 2]; }
        return tip; } });
      const big = withUnit(vals[0], '%'), bx = vert ? cx : gx + side + 80, by = vert ? gy + side + 150 : cy + 20;
      ops.push({ d: .6, focus: [bx, by - 60], cue: numCue(text), at: [bx, by], draw: (g, p) => E.handText(g, big, bx, by, { size: vert ? 170 : 160, weight: 700, color: P.red, align: vert ? 'center' : 'left', progress: p, zoom }).tip });
      const lab = (labels[0] && labels[0].length > 2 ? labels[0] : sp.note) || ''; if (lab) handOp(ops, lab, bx, by + (vert ? 90 : 80), fit(lab, hs, vert ? Wd : x1 - bx), { align: vert ? 'center' : 'left' });
      if (!vert) iconOp(ops, mainIcon, x1 - 90, y0 + 60, 140);
      break;
    }
    case 'people': {
      const [a, b] = vals, n = b <= 20 ? b : 10, fill = Math.round(a / b * n), cols = n <= 5 ? n : n <= 10 ? 5 : n <= 12 ? 6 : n <= 16 ? 8 : 10, rows = Math.ceil(n / cols);
      const areaW = vert ? Wd : Wd * .55, cell = Math.min(areaW / cols, (vert ? Ht * .62 : Ht) / rows), gx = vert ? cx - cell * cols / 2 : x0, gy = vert ? y0 + 20 : cy - cell * rows / 2;
      for (let i = 0; i < n; i++) { const x = gx + (i % cols + .5) * cell, y = gy + (Math.floor(i / cols) + .5) * cell, r = cell * .16, on = i < fill;
        const body = [...Array.from({ length: 17 }, (_, k) => { const t = Math.PI + k / 16 * Math.PI; return [x + Math.cos(t) * cell * .3, y + cell * .38 + Math.sin(t) * cell * .3]; })];
        ops.push({ d: .18, red: on, at: [x - r, y - cell * .14], draw: (g, p) => { E.inkShape(g, circle(x, y - cell * .14, r, 28), { fill: on ? HOT : null, progress: p, seed: seed + i, hatch: .35, width: 1.4 }); return E.inkShape(g, body, { fill: on ? HOT : null, progress: p, seed: seed + i + 9, hatch: .35, width: 1.4 }); } }); }
      const big = `${fmt(a)} dari ${fmt(b)}`, bx = vert ? cx : x0 + areaW + 70, by = vert ? gy + rows * cell + 150 : cy;
      ops.push({ d: .6, focus: [bx, by - 40], cue: numCue(text), at: [bx, by], draw: (g, p) => E.handText(g, big, bx, by, { size: fit(big, vert ? 130 : 110, vert ? Wd : x1 - bx), weight: 700, color: P.red, align: vert ? 'center' : 'left', progress: p, zoom }).tip });
      if (labels[0]) typeOp(ops, labels[0].toUpperCase(), bx, by + (vert ? 70 : 60), vert ? 30 : 24, { align: vert ? 'center' : 'left' });
      break;
    }
    case 'slope': {
      const [a, b] = vals, lo = Math.min(a, b, 0), hi = Math.max(a, b) * 1.12 || 1, ym = v => y1 - 30 - (v - lo) / (hi - lo) * (Ht - 80);
      const xa = x0 + Wd * .2, xb = x1 - Wd * .2, pa = [xa, ym(a)], pb = [xb, ym(b)], up = b >= a;
      ops.push({ d: .5, at: [xa, y1], draw: (g, p) => { E.pencilStroke(g, [[x0, y1], [x1, y1]], { width: 2, progress: p, color: P.ink, passes: 2 }); E.pencilStroke(g, [[xa, y1], [xa, y0]], { width: 1, progress: p, color: P.rule, passes: 1 }); return E.pencilStroke(g, [[xb, y1], [xb, y0]], { width: 1, progress: p, color: P.rule, passes: 1 }); } });
      ops.push({ d: .4, at: pa, draw: (g, p, after) => { E.dataDot(g, pa[0], pa[1], vert ? 16 : 13, COOL, { fresh: after + p * .4 - .4 }); return undefined; } });
      typeOp(ops, withUnit(a, unit), xa, pa[1] - (vert ? 40 : 30), vert ? 34 : 26, { align: 'center', color: P.ink });
      ops.push({ d: .9, red: true, at: pa, draw: (g, p, after) => { const tip = E.pencilStroke(g, [pa, pb], { color: up ? HOT : COOL, width: 5, progress: eo(p), passes: 2, wobble: .25 }); if (p >= 1) { E.dataDot(g, pb[0], pb[1], vert ? 20 : 16, up ? HOT : COOL, { fresh: after }); } return tip; } });
      const vb = withUnit(b, unit);
      ops.push({ d: .4 + vb.length * .05, focus: pb, cue: numCue(text, 1), at: pb, draw: (g, p) => E.handText(g, vb, pb[0], pb[1] - (vert ? 46 : 36), { size: vert ? 84 : 70, weight: 700, color: up ? P.red : P.blue, align: 'center', progress: p, zoom }).tip });
      [0, 1].forEach(k => labels[k] && typeOp(ops, String(labels[k]).toUpperCase(), k ? xb : xa, y1 + (vert ? 50 : 40), vert ? 26 : 20, { align: 'center' }));
      if (sp.note) { const mx = (xa + xb) / 2, my = Math.min(pa[1], pb[1]) - (vert ? 150 : 90); handOp(ops, sp.note, mx, my, hs, { color: P.red, align: 'center' });
        ops.push({ d: .35, red: true, at: [mx, my + 10], draw: (g, p) => E.leader(g, [mx, my + 14], [mx, (pa[1] + pb[1]) / 2 - 14], { color: P.red, progress: p, width: 1.8 }) }); }
      break;
    }
    case 'times': {
      const n = Math.max(1, vals[0] || 2), s0 = vert ? 90 : 70, s1 = s0 * Math.min(4, Math.sqrt(n)), base = vert ? y0 + 560 : y1 - 20;
      const ax = vert ? cx - s1 / 2 - s0 - 40 : x0 + 40, bx = ax + s0 + 80;
      ops.push({ d: .5, at: [ax, base], draw: (g, p) => E.inkShape(g, [[ax, base], [ax, base - s0], [ax + s0, base - s0], [ax + s0, base]], { fill: COOL, progress: p, seed, hatch: .4 }) });
      typeOp(ops, '1×', ax + s0 / 2, base + (vert ? 50 : 40), vert ? 30 : 24, { align: 'center', color: P.ink });
      ops.push({ d: 1, red: true, at: [bx, base], draw: (g, p) => { const s = lerp(s0, s1, eo(p)); return E.inkShape(g, [[bx, base], [bx, base - s], [bx + s, base - s], [bx + s, base]], { fill: HOT, progress: Math.min(1, p * 2), seed: seed + 5, hatch: .45 }); } });
      const big = fmt(n) + '×'; ops.push({ d: .5, focus: [bx + s1 / 2, base - s1 / 2], cue: numCue(text), at: [bx + s1 / 2, base - s1 / 2], draw: (g, p) => E.handText(g, big, bx + s1 / 2, base - s1 / 2 + 30, { size: Math.min(s1 * .55, vert ? 200 : 160), weight: 700, color: '#fff6ef', align: 'center', progress: p, zoom }).tip });
      const lab = sp.note || labels[0] || ''; if (lab) handOp(ops, lab, vert ? cx : bx + s1 + 70, vert ? base + 150 : cy, hs, { align: vert ? 'center' : 'left', color: P.red });
      if (!vert) iconOp(ops, mainIcon, x1 - 100, y0 + 70, 150);
      break;
    }
    case 'hbar': {
      const n = Math.min(6, vals.length), mx = Math.max(...vals.slice(0, n)) || 1, lw = vert ? 260 : 300, bx = x0 + lw, rowH = Math.min(vert ? 130 : 90, Ht / n), top = cy - rowH * n / 2;
      const order = vals.slice(0, n).map((v, i) => i), hiI = vals.indexOf(mx);
      order.forEach(i => { const y = top + i * rowH, w = (x1 - bx - (vert ? 120 : 160)) * vals[i] / mx, hot = i === hiI;
        handOp(ops, labels[i] || '', bx - 20, y + rowH * .62, fit(labels[i] || '', vert ? 48 : 42, lw - 30), { align: 'right', color: P.ink, cue: labels[i] });
        ops.push({ d: .45, red: hot, focus: hot ? [bx + w * .7, y + rowH / 2] : undefined, at: [bx, y + rowH * .2], draw: (g, p) => { const ww = Math.max(4, w * eo(p)); E.inkShape(g, [[bx, y + rowH * .78], [bx, y + rowH * .22], [bx + ww, y + rowH * .22], [bx + ww, y + rowH * .78]], { fill: hot ? HOT : E.valueColor(-.1 + .5 * vals[i] / mx), progress: Math.min(1, p * 2), seed: seed + i, hatch: .4 }); if (p >= 1) E.setType(g, withUnit(vals[i], unit), bx + w + 16, y + rowH * .62, { size: vert ? 30 : 24, color: hot ? P.red : P.ink }); return [bx + ww, y + rowH / 2]; } }); });
      ops.push({ d: .4, at: [bx, top], draw: (g, p) => E.pencilStroke(g, [[bx, top - 10], [bx, top + rowH * n + 10]], { width: 2, progress: p, color: P.ink, passes: 2 }) });
      if (sp.note) { const y = top + hiI * rowH + rowH / 2; handOp(ops, sp.note, x1, y - rowH * .55 - 10, hs * .8, { color: P.red, align: 'right' }); }
      break;
    }
    case 'flow': {
      const its = items.slice(0, 3), n = Math.max(2, its.length), gap = vert ? 120 : 110, bw = vert ? Wd * .82 : (Wd - gap * (n - 1)) / n, bh = vert ? (Ht - gap * (n - 1)) / n : Ht * .92;
      const box = k => vert ? [cx - bw / 2, y0 + k * (bh + gap), cx + bw / 2, y0 + k * (bh + gap) + bh] : [x0 + k * (bw + gap), cy - bh / 2, x0 + k * (bw + gap) + bw, cy + bh / 2];
      its.forEach((it, k) => { const [a0, b0, a1, b1] = box(k), ic = iconFor(key + ':f' + k, it, new Set([mainIcon])), isz = Math.min(bh * .42, vert ? 130 : 120);
        ops.push({ d: .55, at: [a0, b0], draw: (g, p) => E.inkShape(g, rrect(a0, b0, a1, b1, 22), { fill: k === n - 1 ? '#F3D9CF' : TINT, progress: p, seed: seed + k, hatch: .25, width: 1.6 }) });
        if (n === 2) typeOp(ops, k ? 'AKIBAT' : 'SEBAB', a0 + 22, b0 - 14, vert ? 24 : 20, { color: k ? P.red : P.inkSoft });
        const hasI = iconOp(ops, ic, vert ? a0 + isz * .75 + 10 : (a0 + a1) / 2, vert ? (b0 + b1) / 2 : b0 + isz * .7 + 10, isz, .6, { back: k === n - 1 ? HOT : COOL });
        const tx = vert ? (hasI ? a0 + isz * 1.5 + 30 : a0 + 40) : (a0 + a1) / 2, tw = vert ? a1 - tx - 30 : bw - 40, lines = wrap(it, hs, tw, 2);
        lines.forEach((ln, j) => handOp(ops, ln, tx, vert ? (b0 + b1) / 2 + (j - (lines.length - 1) / 2) * hs * 1.05 + hs * .3 : (hasI ? b0 + isz * 1.45 + 40 : cy) + j * hs * 1.05, fit(ln, hs, tw), { align: vert ? 'left' : 'center', color: k === n - 1 ? P.red : P.ink }));
        if (k < n - 1) { const [, , , bb] = box(k), [c0, d0] = box(k + 1); ops.push({ d: .45, red: true, at: vert ? [cx, bb + 10] : [a1 + 10, cy], draw: (g, p) => vert ? arrow(g, [cx - 30, bb + 14], [cx - 10, d0 - 14], p, { bend: .5 }) : arrow(g, [a1 + 14, cy - 20], [c0 - 14, cy - 10], p, { bend: -.3 }) }); }
      });
      break;
    }
    case 'list': {
      const its = items.slice(0, 4), n = its.length, rowH = Math.min(vert ? 200 : 110, Ht / n), top = cy - rowH * n / 2, box = vert ? 56 : 44;
      its.forEach((it, k) => { const y = top + k * rowH + rowH / 2, ic = iconFor(key + ':l' + k, it, new Set([mainIcon]));
        ops.push({ d: .35, cue: it, at: [x0, y - box / 2], draw: (g, p) => E.pencilStroke(g, [[x0, y - box / 2], [x0 + box, y - box / 2], [x0 + box, y + box / 2], [x0, y + box / 2], [x0, y - box / 2]], { width: 2, progress: p, color: P.ink, passes: 2 }) });
        const tx = x0 + box + 40, iw = ic ? (vert ? 150 : 120) : 0, ln = wrap(it, hs, x1 - tx - iw, 2);
        ln.forEach((l, j) => handOp(ops, l, tx, y + hs * .32 + (j - (ln.length - 1) / 2) * hs, fit(l, hs, x1 - tx - iw), { color: P.ink }));
        ops.push({ d: .3, red: true, at: [x0 + 8, y], draw: (g, p) => E.pencilStroke(g, [[x0 + 8, y], [x0 + box * .42, y + box * .38], [x0 + box * 1.15, y - box * .7]], { color: P.red, width: 3.4, progress: p, passes: 2 }) });
        if (ic) iconOp(ops, ic, x1 - iw / 2, y, iw * .85, .4, { back: k % 2 ? COOL : HOT }); });
      break;
    }
    case 'versus': {
      const its = items.slice(0, 2), myth = /^MITOS:/.test(its[0] || ''), ttl = its.map(s => s.replace(/^(MITOS|FAKTA):\s*/, ''));
      const colW = vert ? Wd : Wd / 2 - 60, cA = vert ? [cx, y0 + Ht * .22] : [x0 + colW / 2, cy - 30], cB = vert ? [cx, y0 + Ht * .76] : [x1 - colW / 2, cy - 30];
      ops.push({ d: .5, at: vert ? [x0, cy] : [cx, y0], draw: (g, p) => vert ? E.pencilStroke(g, [[x0, cy + 20], [x1, cy + 20]], { width: 1.6, progress: p, color: P.ink, passes: 1 }) : E.pencilStroke(g, [[cx, y0 - 20], [cx, y1 + 20]], { width: 1.6, progress: p, color: P.ink, passes: 1 }) });
      [cA, cB].forEach((c, k) => { const ic = iconFor(key + ':v' + k, ttl[k], new Set(k ? [ICONS.get(key + ':v0')] : [])), isz = vert ? 210 : 170;
        if (myth) typeOp(ops, k ? 'FAKTA' : 'MITOS', c[0], c[1] - isz * .65 - 30, vert ? 32 : 26, { align: 'center', color: k ? P.blue : P.red });
        iconOp(ops, ic, c[0], c[1] - (vert ? 40 : 30), isz, .6, { back: k ? COOL : HOT, cue: ttl[k] });
        const lines = wrap(ttl[k] || '', hs, colW - 40, 2); lines.forEach((ln, j) => handOp(ops, ln, c[0], c[1] + isz * .55 + 20 + j * hs * 1.05, fit(ln, hs, colW - 40), { align: 'center', color: k ? P.blue : P.ink }));
        if (myth && !k) ops.push({ d: .4, red: true, at: [c[0] - isz * .5, c[1] - isz * .5], draw: (g, p) => { E.pencilStroke(g, [[c[0] - isz * .55, c[1] - isz * .6], [c[0] + isz * .55, c[1] + isz * .45]], { color: P.red, width: 5, progress: clamp(p * 2), passes: 2 }); return E.pencilStroke(g, [[c[0] + isz * .55, c[1] - isz * .6], [c[0] - isz * .55, c[1] + isz * .45]], { color: P.red, width: 5, progress: clamp(p * 2 - 1), passes: 2 }); } });
      });
      if (!myth) { const m = vert ? [cx, cy + 20] : [cx, cy]; ops.push({ d: .5, red: true, at: [m[0] - 50, m[1]], draw: (g, p) => { g.save(); g.fillStyle = P.paper; g.beginPath(); g.arc(m[0], m[1], 56, 0, Math.PI * 2); g.fill(); g.restore(); E.handText(g, 'vs', m[0], m[1] + 20, { size: 64, weight: 700, color: P.red, align: 'center', progress: p, zoom }); return E.pencilStroke(g, E.ringPath(m[0], m[1], 56, seed), { color: P.red, width: 2.6, progress: p, passes: 2 }); } }); }
      break;
    }
    case 'question': {
      const qx = vert ? cx : x0 + 220, qy = vert ? y0 + 380 : cy + 130, size = vert ? 520 : 420;
      ops.push({ d: .7, red: true, at: [qx - 60, qy - size * .6], draw: (g, p) => E.handText(g, '?', qx, qy, { size, weight: 700, color: P.red, align: 'center', progress: p, zoom }).tip });
      ops.push({ d: .6, red: true, at: [qx - size * .35, qy - size * .3], draw: (g, p) => E.pencilStroke(g, E.ringPath(qx, qy - size * .3, size * .42, seed), { color: P.red, width: 2.8, progress: p, passes: 2 }) });
      [[-1, -.9, .26], [1, -.6, .2], [.8, .4, .16]].forEach(([dx, dy, s], k) => ops.push({ d: .25, pen: false, at: [qx, qy], draw: (g, p) => E.handText(g, '?', qx + dx * size * .7, qy + dy * size * .5, { size: size * s, color: k % 2 ? P.blue : P.inkSoft, align: 'center', progress: p, zoom, alpha: .8 }) }));
      const ic = mainIcon, ix = vert ? cx : x1 - 200, iy = vert ? qy + size * .38 + 130 : cy - 40; iconOp(ops, ic, ix, iy, vert ? 220 : 200, .7, { back: COOL });
      if (sp.note) handOp(ops, sp.note, vert ? cx : ix, (vert ? iy + 170 : iy + 160), fit(sp.note, hs, vert ? Wd : 520), { align: 'center' });
      break;
    }
    case 'quote': {
      const size = vert ? 64 : 58, qw = vert ? Wd - 40 : Wd - 360, lines = wrap(text.replace(/[“”"]/g, ''), size, qw, vert ? 6 : 4), top = cy - lines.length * size * 1.1 / 2 + size * .5, lx = vert ? x0 + 20 : x0 + 140;
      ops.push({ d: .5, red: true, at: [lx - 80, top - size], draw: (g, p) => E.handText(g, '“', lx - (vert ? 20 : 100), top - size * (vert ? 1.6 : .4), { size: size * 4, weight: 700, color: P.red, progress: p, zoom }).tip });
      lines.forEach((ln, j) => { if (j === lines.length - 1) { const w = E.measureHand(dummy(), ln, size); ops.push({ d: .3, pen: false, at: [lx, top + j * size * 1.1], draw: (g, p) => { highlight(g, lx - 6, lx + w + 6, top + j * size * 1.1 - size * .3, size * .6, p); } }); } handOp(ops, ln, lx, top + j * size * 1.1, size, { color: j === lines.length - 1 ? P.red : P.blue }); });
      const lw = Math.max(...lines.map(l => E.measureHand(dummy(), l, size))), by = top + (lines.length - 1) * size * 1.1 + 40;
      ops.push({ d: .5, red: true, at: [lx, by], draw: (g, p) => E.pencilStroke(g, [[lx, by], [lx + Math.min(lw, qw), by + 5]], { color: P.red, width: 2.6, progress: p, passes: 2 }) });
      if (!vert) iconOp(ops, mainIcon, x1 - 110, cy, 170, .6, { back: COOL });
      break;
    }
    case 'timeline': {
      const its = items.slice(0, 4), n = its.length;
      if (vert) { const lx = x0 + 70, sy = y0 + 20, ey = y1 - 20; ops.push({ d: .6, at: [lx, sy], draw: (g, p) => E.pencilStroke(g, [[lx, sy], [lx, ey]], { width: 2.4, progress: p, color: P.ink, passes: 2 }) });
        its.forEach((it, k) => { const y = sy + (ey - sy) * (n === 1 ? .5 : k / (n - 1)), m = it.match(/^(\d{3,4})\s*(.*)$/) || [, '', it];
          ops.push({ d: .3, cue: m[1] || m[2], red: true, at: [lx, y], draw: (g, p, after) => { E.dataDot(g, lx, y, 16, k === n - 1 ? HOT : COOL, { fresh: after + p * .3 - .3 }); return undefined; } });
          if (m[1]) ops.push({ d: .4, at: [lx + 50, y], draw: (g, p) => E.handText(g, m[1], lx + 50, y + 22, { size: 84, weight: 700, color: k === n - 1 ? P.red : P.blue, progress: p, zoom }).tip });
          handOp(ops, m[2], lx + 60, y + 80, fit(m[2], hs * .85, x1 - lx - 80), { color: P.ink }); }); }
      else { const ly = cy + 10, sx = x0 + 60, ex = x1 - 60; ops.push({ d: .6, at: [sx, ly], draw: (g, p) => E.pencilStroke(g, [[sx, ly], [ex, ly]], { width: 2.4, progress: p, color: P.ink, passes: 2 }) });
        its.forEach((it, k) => { const x = sx + (ex - sx) * (n === 1 ? .5 : k / (n - 1)), m = it.match(/^(\d{3,4})\s*(.*)$/) || [, '', it];
          ops.push({ d: .3, cue: m[1] || m[2], red: true, at: [x, ly], draw: (g, p, after) => { E.dataDot(g, x, ly, 14, k === n - 1 ? HOT : COOL, { fresh: after + p * .3 - .3 }); return undefined; } });
          if (m[1]) ops.push({ d: .4, at: [x, ly - 40], draw: (g, p) => E.handText(g, m[1], x, ly - 40, { size: 76, weight: 700, color: k === n - 1 ? P.red : P.blue, align: 'center', progress: p, zoom }).tip });
          const ln = wrap(m[2], hs * .8, (ex - sx) / Math.max(1, n - 1) * .95, 2); ln.forEach((l, j) => handOp(ops, l, x, ly + 70 + j * hs * .85, hs * .8, { align: 'center', color: P.ink })); }); }
      break;
    }
    case 'cluster': {
      const kw = items.slice(0, 5), main = kw[0] || sp.note || '', rest = kw.slice(1, 5), R0 = vert ? 170 : 130, c = vert ? [cx, cy - 20] : [cx - 40, cy + 10];
      ops.push({ d: .6, at: [c[0], c[1] - R0], draw: (g, p) => E.inkShape(g, circle(c[0], c[1], R0), { fill: TINT, progress: p, seed, hatch: .3, width: 2 }) });
      const ic = iconFor(key + ':c', main + ' ' + text); const hasI = iconOp(ops, ic, c[0], c[1] - R0 * .22, R0 * .95, .6);
      handOp(ops, main, c[0], c[1] + (hasI ? R0 * .62 : 18), fit(main, hs, R0 * 1.8), { align: 'center', color: P.ink });
      const angs = vert ? [-2.2, -.95, 2.25, .9] : [-2.6, -.5, 2.6, .5];
      rest.forEach((w, k) => { const a = angs[k], L = vert ? 330 : 360, e = [c[0] + Math.cos(a) * L * (vert ? .95 : 1.25), c[1] + Math.sin(a) * L * (vert ? 1.15 : .62)], s = [c[0] + Math.cos(a) * (R0 + 8), c[1] + Math.sin(a) * (R0 + 8)];
        ops.push({ d: .4, cue: w, at: s, draw: (g, p, after) => { const tip = E.leader(g, s, e, { color: P.ink, width: 1.8, progress: p, bend: .15 }); if (p >= 1) E.dataDot(g, e[0], e[1], 9, k % 2 ? HOT : COOL, { fresh: after }); return tip; } });
        const right = Math.cos(a) > 0, tx = e[0] + (right ? 22 : -22);
        handOp(ops, w, tx, e[1] + hs * .3, fit(w, hs, vert ? 330 : 360), { align: right ? 'left' : 'right', color: k % 2 ? P.red : P.blue }); });
      break;
    }
    case 'icon': {
      const isz = vert ? 460 : 330, c = vert ? [cx, y0 + isz / 2 + 10] : [x0 + isz / 2 + 60, cy];
      if (!mainIcon) return null;
      if (!(seed % 2)) ops.push({ d: .5, pen: false, at: c, draw: (g, p) => { g.save(); g.globalAlpha *= .35 * p; g.fillStyle = P.rule; g.beginPath(); g.ellipse(c[0], c[1] + isz * .55, isz * .42, isz * .06, 0, 0, Math.PI * 2); g.fill(); g.restore(); } });
      if (seed % 2) ops.push({ d: .35, pen: false, at: c, draw: (g, p) => { const a = clamp(p * 2), w = isz * 1.08, rot = (seed % 4 > 1 ? 1 : -1) * .035;
        g.save(); g.globalAlpha *= a; g.translate(c[0], c[1]); g.rotate(rot); g.shadowColor = 'rgba(60,40,20,.18)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = '#FBF8F0'; g.fillRect(-w / 2, -w / 2, w, w * 1.04); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(120,100,70,.18)'; g.lineWidth = 1; g.strokeRect(-w / 2, -w / 2, w, w * 1.04); g.restore();
        tape(g, c[0] - w * .46, c[1] - w * .48, isz * .28, -.7, a); tape(g, c[0] + w * .46, c[1] - w * .48, isz * .28, .7, a); } });
      iconOp(ops, mainIcon, c[0], c[1], isz, 1.1, { back: seed % 2 ? COOL : HOT });
      const kw = items.find(w => !/^[A-Z]/.test(w)) || '', note = sp.note || '';
      if (kw) { const lx = vert ? c[0] + isz * .2 : c[0] + isz * .62, ly = vert ? c[1] + isz * .72 + 40 : c[1] - isz * .3;
        handOp(ops, kw, vert ? cx : lx + 40, ly, fit(kw, hs * 1.1, vert ? Wd : x1 - lx - 40), { color: P.red, align: vert ? 'center' : 'left' });
        ops.push({ d: .35, red: true, at: [lx, ly], draw: (g, p) => vert ? arrow(g, [cx + 60, ly - hs], [c[0] + isz * .2, c[1] + isz * .42], p, { bend: -.4, head: 18 }) : arrow(g, [lx + 30, ly - hs * .3], [c[0] + isz * .4, c[1] - isz * .1], p, { bend: .4, head: 18 }) }); }
      if (note && note.toLowerCase() !== kw.toLowerCase()) { const ln = wrap(note, hs * 1.15, vert ? Wd : x1 - c[0] - isz * .62, 2), nx = vert ? cx : c[0] + isz * .62 + 40, ny = vert ? c[1] + isz * .72 + 150 : c[1] + 60;
        ln.forEach((l, j) => handOp(ops, l, nx, ny + j * hs * 1.2, hs * 1.15, { align: vert ? 'center' : 'left' }));
        const lw = Math.max(...ln.map(l => E.measureHand(dummy(), l, hs * 1.15))), by = ny + (ln.length - 1) * hs * 1.2 + 30, bx0 = vert ? cx - lw / 2 : nx;
        ops.push({ d: .5, red: true, at: [bx0, by], draw: (g, p) => E.pencilStroke(g, E.bracketPath(bx0, bx0 + lw, by, 14).map(([x, y]) => [x, 2 * by - y]), { color: P.red, width: 2.2, progress: p, passes: 1 }) }); }
      break;
    }
    default: return null;
  }
  sourceOp(ops, sp, Lo);
  return ops;
}
/** ikon kecil penghias untuk bentuk lama (angka besar, catatan) */
export function sideIcon(ops, sp, Lo, key, text, where) { const n = sp.icon || iconFor(key + ':s', ' ' + (sp.title || '') + ' ' + text, GENERIC, true); if (!n) return false; const [x, y, s] = where; iconOp(ops, n, x, y, s, .6); return true; }
export { sourceOp };
