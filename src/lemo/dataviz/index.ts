// @ts-nocheck
// Sutradara gaya "Data Storytelling" untuk Motion. Kertas krem bertitik, pensil merah–biru yang menggambar sendiri,
// titik data berwarna (biru→merah), tulisan tangan Caveat, judul Newsreader & label IBM Plex Mono — semua primitif dari
// mesin Lemo-Opuscar (styles/dataviz/demo/engine.js, MIT, (c) 2026 Lemomo / LemoLab).
// Film demo-nya khusus data suhu NASA, jadi TIDAK diputar ulang: tiap kalimat digambar sebagai grafik baru dari angka
// yang ADA di naskah (garis, batang, garis-garis warna, angka besar, perbandingan, atau catatan bila tanpa angka).
import * as E from './engine';
import { numCue, withUnit, moreCharts, sideIcon, sourceOp, sticky, highlight } from './charts2';
import { wordOnsets, phraseOnset } from '../../wordsync';
const { P } = E;

export const DV_CHARTS = ['line', 'bar', 'stripes', 'number', 'compare', 'note', 'pie', 'waffle', 'people', 'slope', 'times', 'hbar', 'flow', 'list', 'versus', 'question', 'quote', 'timeline', 'cluster', 'icon'];
const NEEDS = { pie: 1, waffle: 1, people: 2, slope: 2, times: 1, hbar: 3 };
export interface DatavizSpec { chart: string; values?: number[]; labels?: string[]; unit?: string; title?: string; note?: string; highlight?: number; items?: string[]; source?: string; icon?: string; }
const str = (v, n) => (typeof v === 'string' || typeof v === 'number') ? String(v).replace(/\s+/g, ' ').trim().slice(0, n) : '';
export function cleanDataviz(o: any): DatavizSpec | undefined {
  if (!o || typeof o !== 'object') return undefined;
  const values = Array.isArray(o.values) ? o.values.map(v => typeof v === 'string' ? Number(v.replace(/\./g, '').replace(',', '.')) : Number(v)).filter(Number.isFinite).slice(0, 24) : [];
  const labels = Array.isArray(o.labels) ? o.labels.map(s => str(s, 14)).slice(0, 24) : [];
  const items = Array.isArray(o.items) ? o.items.map(s => str(s, 60)).filter(Boolean).slice(0, 5) : undefined;
  return { chart: DV_CHARTS.includes(o.chart) ? o.chart : 'note', values, labels, unit: str(o.unit, 10), title: str(o.title, 44), note: str(o.note, 36), highlight: Number.isInteger(o.highlight) ? o.highlight : undefined, items: items?.length ? items : undefined, source: str(o.source, 30) || undefined, icon: str(o.icon, 40) || undefined };
}
/** bentuk grafik disesuaikan dengan banyaknya angka (tidak pernah mengarang angka) */
export function dvSpec(sc) {
  const sp = { ...(sc.dataviz || { chart: 'note' }) }; const n = (sp.values || []).length;
  if (NEEDS[sp.chart]) { if (n >= NEEDS[sp.chart]) return sp; sp.chart = n ? 'number' : 'icon'; }
  if (['flow', 'list', 'versus', 'timeline', 'cluster'].includes(sp.chart)) { if ((sp.items || []).length >= 2) return sp; sp.chart = 'icon'; }
  if (['question', 'quote', 'icon'].includes(sp.chart)) return sp;
  if (!n) sp.chart = 'note';
  else if (n === 1) sp.chart = 'number';
  else if (n === 2 && sp.chart !== 'bar') sp.chart = 'compare';
  else if (n >= 3 && (sp.chart === 'number' || sp.chart === 'compare' || sp.chart === 'note')) sp.chart = 'bar';
  return sp;
}

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eo = t => 1 - Math.pow(1 - clamp(t), 3);
const hash = E.hash;

export function fmtNum(v) {
  const a = Math.abs(v);
  if (a >= 1e12) return (v / 1e12).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' T';
  if (a >= 1e9) return (v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M';
  if (a >= 1e6) return (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
  return v.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}
const withUnit = (v, u) => !u ? fmtNum(v) : (u === '%' ? fmtNum(v) + '%' : /^(rp|\$|us\$|€)/i.test(u) ? u + ' ' + fmtNum(v) : fmtNum(v) + ' ' + u);

// ---------- tata letak (satuan desain: 1920×1080 mendatar, 1080×1920 tegak) ----------
function layout(vert) {
  return vert
    ? { vert, bw: 1080, bh: 1920, x0: -410, x1: 430, y0: -390, y1: 470, tx: -430, titleY: -620, kickY: -730, tsize: 70, twrap: 860, step: [1500, 260] }
    : { vert, bw: 1920, bh: 1080, x0: -560, x1: 720, y0: -200, y1: 270, tx: -700, titleY: -330, kickY: -410, tsize: 70, twrap: 1400, step: [2400, 190] };
}
function center(i, Lo) { const r = ((i % 3) + 3) % 3; return [i * Lo.step[0], (r - 1) * Lo.step[1]]; }
const rollOf = i => (((i % 2) + 2) % 2 ? .012 : -.008);

function wrapLines(g, s, font, maxW) {
  g.save(); g.font = font; const ws = s.split(' '), out = []; let cur = '';
  for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); g.restore(); return out;
}
function circlePath(x, y, r, n = 48) { return Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2 - Math.PI / 2) * r, y + Math.sin(i / n * Math.PI * 2 - Math.PI / 2) * r]); }
const rectPath = (x0, y0, x1, y1) => [[x0, y1], [x0, y0], [x1, y0], [x1, y1]];
// warna titik: 0..1 (rendah→tinggi) → rampa biru→merah demo
const vcol = u => E.valueColor(-.5 + clamp(u) * 1.55);

// ---------- "op" = satu goresan / tulisan; waktunya dijadwalkan per adegan, pensil mengikuti ujungnya ----------
// op: { d, draw(g, p, after) → ujung [x,y] (lokal) atau undefined, at: titik awal, red: pakai ujung merah, pen: pensil ikut }
function headOps(Lo, kicker, title, zoom) {
  const ops = [];
  const font = `400 ${Lo.tsize}px Newsreader, Georgia, serif`, lines = title ? wrapLines(dummy(), title, font, Lo.twrap).slice(0, Lo.vert ? 3 : 2) : [];
  const ty = Lo.titleY - (lines.length - 1) * Lo.tsize * 1.08 * (Lo.vert ? .5 : 0);
  Lo = { ...Lo, kickY: Math.min(Lo.kickY, ty - Lo.tsize * 1.0 - 30) };
  ops.push({ d: .2, par: true, pen: false, at: [Lo.tx, Lo.kickY], draw: (g, p) => { E.setType(g, kicker, Lo.tx, Lo.kickY, { size: Lo.vert ? 24 : 20, color: P.inkSoft, progress: p, track: 2 }); } });
  ops.push({ d: .25, par: true, pen: false, at: [Lo.tx, Lo.kickY + 16], draw: (g, p) => E.pencilStroke(g, [[Lo.tx, Lo.kickY + 16], [Lo.tx + (Lo.vert ? 860 : 1400), Lo.kickY + 16]], { width: 1.3, progress: p, color: P.ink, passes: 1, wobble: .25 }) });
  lines.forEach((ln, k) => ops.push({ d: .2 + ln.length * .012, par: true, pen: false, at: [Lo.tx, ty + k * Lo.tsize * 1.08], draw: (g, p) => { E.setType(g, ln, Lo.tx, ty + k * Lo.tsize * 1.08, { size: Lo.tsize, font: 'Newsreader', color: P.ink, progress: p, rise: 8 }); } }));
  return ops;
}
let _dm = null; function dummy() { if (!_dm) _dm = new OffscreenCanvas(8, 8).getContext('2d'); return _dm; }

function annotate(ops, Lo, mark, note, zoom, r = 26) {
  // cincin merah di sekitar tanda + catatan tangan merah dengan garis penunjuk melengkung
  ops.push({ d: .55, red: true, focus: mark, at: [mark[0] - r, mark[1]], draw: (g, p) => E.pencilStroke(g, E.ringPath(mark[0], mark[1], r, 3), { color: P.red, width: 2.6, progress: p, passes: 2 }) });
  if (!note) return;
  const size = Lo.vert ? 52 : 46, nw = E.measureHand(dummy(), note, size);
  let nx = mark[0] + (mark[0] > (Lo.x0 + Lo.x1) / 2 ? -nw - 90 : 90), ny = mark[1] - (Lo.vert ? 150 : 120);
  nx = clamp(nx, Lo.x0 - 40, Lo.x1 + (Lo.vert ? 20 : 160) - nw); ny = Math.max(Lo.y0 - 40, ny);
  const from = [nx + (nx < mark[0] ? nw + 8 : -8), ny - size * .25], to = [mark[0] + (nx < mark[0] ? -r * .8 : r * .8), mark[1] - r * .7];
  ops.push({ d: .3 + note.length * .035, red: true, at: [nx, ny], draw: (g, p) => E.handText(g, note, nx, ny, { size, color: P.red, progress: p, zoom }).tip });
  ops.push({ d: .4, red: true, at: from, draw: (g, p) => E.leader(g, from, to, { color: P.red, progress: p, width: 1.8 }) });
}

function axisOps(ops, Lo) {
  const { x0, x1, y0, y1 } = Lo;
  ops.push({ d: .6, at: [x0, y0], draw: (g, p) => E.pencilStroke(g, [[x0, y0], [x0, y1], [x1, y1]], { width: 2, progress: p, color: P.ink, passes: 2, wobble: .3 }) });
}
function scaleOf(vals, zeroBase) {
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (zeroBase) lo = Math.min(0, lo);
  else { const pad = (hi - lo) * .15 || Math.abs(hi) * .1 || 1; lo -= pad; hi += pad; }
  if (hi === lo) hi = lo + 1;
  return { lo, hi };
}

function chartOps(sp, Lo, zoom, seed, key = '', text = '') {
  const more = moreCharts(sp, Lo, zoom, seed, key, text); if (more) return more;
  if (sp.chart === 'icon') sp = { ...sp, chart: 'note' };
  const ops = [], { x0, x1, y0, y1 } = Lo, vals = sp.values || [], n = vals.length, labels = sp.labels || [], unit = sp.unit || '';
  const lsize = Lo.vert ? 26 : 20;
  if (sp.chart === 'line' || sp.chart === 'bar') {
    axisOps(ops, Lo);
    const bar = sp.chart === 'bar', { lo, hi } = scaleOf(vals, bar), ym = v => y1 - (v - lo) / (hi - lo) * (y1 - y0);
    const xs = vals.map((_, i) => bar ? x0 + (x1 - x0) * (i + .5) / n : x0 + 50 + (x1 - x0 - 90) * (n === 1 ? .5 : i / (n - 1)));
    const pts = vals.map((v, i) => [xs[i], ym(v)]), us = vals.map(v => (v - Math.min(...vals)) / ((Math.max(...vals) - Math.min(...vals)) || 1));
    // label sumbu (huruf cetak), dilewati sebagian bila terlalu rapat
    const every = Math.ceil(n / (Lo.vert ? 5 : 9));
    ops.push({ d: .4, pen: false, at: [x0, y1 + 40], draw: (g, p) => {
      labels.forEach((lb, i) => { if (i < n && (i % every === 0 || i === n - 1)) E.setType(g, lb, xs[i], y1 + 40 + (Lo.vert ? 6 : 0), { size: lsize, align: 'center', progress: clamp(p * 1.6 - i / n * .6), color: P.inkSoft }); });
    } });
    if (!bar) {
      ops.push({ d: Math.min(2.6, .35 + n * .22), at: pts[0], draw: (g, p, after) => {
        const f = p * (n - 1), m = Math.floor(f), dPer = Math.min(2.6, .35 + n * .22) / Math.max(1, n - 1);
        const line = pts.slice(0, m + 1); let tip = pts[Math.min(m, n - 1)];
        if (m < n - 1) { const k = f - m; tip = [lerp(pts[m][0], pts[m + 1][0], k), lerp(pts[m][1], pts[m + 1][1], k)]; line.push(tip); }
        E.inkLine(g, line, { width: 2.4 });
        pts.forEach((q, i) => { if (i <= f + 1e-6) E.dataDot(g, q[0], q[1], Lo.vert ? 11 : 9, vcol(us[i]), { fresh: (f - i) * dPer + after }); });
        return tip;
      } });
    } else {
      const bw = (x1 - x0) / n * .58;
      ops.push({ d: Math.min(2.8, .4 + n * .3), at: [xs[0] - bw / 2, y1], draw: (g, p) => {
        let tip;
        vals.forEach((v, i) => {
          const k = clamp(p * n - i); if (k <= 0) return;
          const top = lerp(y1, ym(v), eo(k)), path = rectPath(xs[i] - bw / 2, top, xs[i] + bw / 2, y1);
          const t2 = E.inkShape(g, path, { fill: vcol(us[i]), progress: k, seed: seed + i, hatch: .45 }); if (k < 1) tip = t2;
          if (k >= 1) E.setType(g, withUnit(v, unit), xs[i], ym(v) - 14, { size: lsize, align: 'center', color: P.ink });
        });
        return tip;
      } });
    }
    const hi_i = Number.isInteger(sp.highlight) && sp.highlight >= 0 && sp.highlight < n ? sp.highlight : vals.indexOf(Math.max(...vals));
    if (!bar) ops.push({ d: .4, pen: false, at: pts[hi_i], draw: (g, p) => { pts.forEach((q, i) => { if (n <= 7 || i === 0 || i === n - 1 || i === hi_i) E.setType(g, withUnit(vals[i], unit), q[0], i === hi_i ? q[1] + (Lo.vert ? 64 : 54) : q[1] - (Lo.vert ? 26 : 22), { size: lsize + (i === hi_i ? 4 : 0), align: 'center', color: i === hi_i ? P.ink : P.inkSoft, progress: clamp(p * 1.5 - i / n * .5) }); }); } });
    annotate(ops, Lo, bar ? [xs[hi_i], ym(vals[hi_i]) - 40] : pts[hi_i], sp.note, zoom, bar ? 34 : 26);
  } else if (sp.chart === 'stripes') {
    // garis-garis warna: tiap angka jadi titik yang jatuh lalu melebar menjadi pita (morphMark demo)
    const { lo, hi } = scaleOf(vals, false), ym = v => y1 - (v - lo) / (hi - lo) * (y1 - y0), bwid = (x1 - x0) / n;
    const us = vals.map(v => (v - Math.min(...vals)) / ((Math.max(...vals) - Math.min(...vals)) || 1));
    ops.push({ d: Math.min(3, .6 + n * .2), at: [x0, y0], draw: (g, p) => {
      let tip;
      vals.forEach((v, i) => { const k = clamp(p * (n + 2) - i, 0, 3) / 3; if (k <= 0) return; const bx = x0 + i * bwid;
        E.morphMark(g, k, { x: bx + bwid / 2, y: ym(v), r: Lo.vert ? 11 : 9 }, { x0: bx, x1: bx + bwid, y0, y1 }, vcol(us[i]));
        if (k < 1) tip = [bx + bwid / 2, y0 - 10]; });
      return tip;
    } });
    ops.push({ d: .4, pen: false, at: [x0, y1 + 40], draw: (g, p) => {
      [0, n - 1].forEach(i => { if (labels[i]) E.setType(g, labels[i], x0 + (i + .5) * bwid, y1 + 40, { size: lsize, align: 'center', progress: p }); });
      E.setType(g, withUnit(vals[0], unit), x0, y0 - 18, { size: lsize, progress: p, color: P.blue });
      E.setType(g, withUnit(vals[n - 1], unit), x1, y0 - 18, { size: lsize, align: 'right', progress: p, color: P.red });
    } });
    if (sp.note) { const hy = y1 + (Lo.vert ? 150 : 110); ops.push({ d: .6, red: true, at: [x0, hy], draw: (g, p) => E.pencilStroke(g, E.bracketPath(x0, x1, hy - 40, 16), { color: P.red, width: 2, progress: p, passes: 1 }) });
      const sz = Lo.vert ? 54 : 46; ops.push({ d: .3 + sp.note.length * .035, red: true, at: [(x0 + x1) / 2, hy + 20], draw: (g, p) => E.handText(g, sp.note, (x0 + x1) / 2, hy + 24, { size: sz, color: P.red, align: 'center', progress: p, zoom }).tip }); }
  } else if (sp.chart === 'number') {
    sideIcon(ops, sp, Lo, key, text, Lo.vert ? [(x0 + x1) / 2, y0 + 20, 200] : [x1 - 60, y0 + 90, 190]);
    const v = vals[0], txt = withUnit(v, unit), size = Lo.vert ? 230 : 250, cx = (x0 + x1) / 2 - (Lo.vert ? 0 : 120), cy = (y0 + y1) / 2 + size * .3;
    const w = E.measureHand(dummy(), txt, size, 700);
    ops.push({ d: .5 + txt.length * .09, focus: [cx, cy - size * .3], cue: numCue(text), at: [cx - w / 2, cy], draw: (g, p) => E.handText(g, txt, cx, cy, { size, weight: 700, color: P.blue, align: 'center', progress: p, zoom }).tip });
    ops.push({ d: .7, red: true, at: [cx - w / 2 - 50, cy - size * .3], draw: (g, p) => E.pencilStroke(g, E.ringPath(cx, cy - size * .3, Math.max(w * .5 + 50, size * .55), 5, 1.1, -2.6).map(([x, y]) => [x, cy - size * .3 + (y - cy + size * .3) * (size * .62) / Math.max(w * .5 + 50, size * .55)]), { color: P.red, width: 3, progress: p, passes: 2 }) });
    if (labels[0]) ops.push({ d: .4, pen: false, at: [cx, cy + 80], draw: (g, p) => { E.setType(g, labels[0].toUpperCase(), cx, cy + size * .32 + (Lo.vert ? 70 : 56), { size: lsize + 4, align: 'center', progress: p, track: 2 }); } });
    if (sp.note) { const sz = Lo.vert ? 54 : 48, nx = Lo.vert ? cx : cx + w / 2 + 120, ny = Lo.vert ? cy + 230 : cy - size * .75;
      ops.push({ d: .3 + sp.note.length * .035, red: true, at: [nx, ny], draw: (g, p) => E.handText(g, sp.note, nx, ny, { size: sz, color: P.red, align: Lo.vert ? 'center' : 'left', progress: p, zoom }).tip });
      const from = Lo.vert ? [cx, ny - sz] : [nx - 10, ny - sz * .3], to = Lo.vert ? [cx + 40, cy + 30] : [cx + w / 2 + 40, cy - size * .5];
      ops.push({ d: .4, red: true, at: from, draw: (g, p) => E.leader(g, from, to, { color: P.red, progress: p, width: 1.8 }) }); }
  } else if (sp.chart === 'compare') {
    // dua lingkaran, luasnya sebanding angka
    const [a, b] = vals, mx = Math.max(Math.abs(a), Math.abs(b)) || 1, R = Lo.vert ? 250 : 230;
    const ra = Math.max(18, R * Math.sqrt(Math.abs(a) / mx)), rb = Math.max(18, R * Math.sqrt(Math.abs(b) / mx));
    const ca = Lo.vert ? [-200, -130] : [x0 + 260, 40], cb = Lo.vert ? [200, 170] : [x1 - 340, 40];
    const ua = a <= b ? 0 : 1;
    [[a, ra, ca, ua, 0], [b, rb, cb, 1 - ua, 1]].forEach(([v, r, c, u, k]) => {
      ops.push({ d: .7, at: [c[0], c[1] - r], draw: (g, p) => E.inkShape(g, circlePath(c[0], c[1], r), { fill: vcol(u), progress: p, seed: seed + k * 7, hatch: .4 }) });
      ops.push({ d: .3 + String(v).length * .06, at: [c[0], c[1] + 20], draw: (g, p) => E.handText(g, withUnit(v, unit), c[0], (r > 90 ? c[1] + 22 : c[1] - r - 26), { size: Lo.vert ? 76 : 66, weight: 700, color: r > 90 ? '#fff6ef' : P.ink, align: 'center', progress: p, zoom }).tip });
      if (labels[k]) ops.push({ d: .35, pen: false, at: c, draw: (g, p) => { E.setType(g, labels[k].toUpperCase(), c[0], c[1] + r + (Lo.vert ? 56 : 48), { size: lsize + 2, align: 'center', progress: p, track: 2 }); } });
    });
    const from = [ca[0] + ra + 26, ca[1] - ra * .4], to = [cb[0] - rb - 26, cb[1] - rb * .4];
    ops.push({ d: .5, red: true, at: from, draw: (g, p) => { const tip = E.leader(g, from, to, { color: P.red, progress: p, width: 2.2, bend: -.3 });
      if (p >= 1) { const ang = Math.atan2(to[1] - from[1], to[0] - from[0]) + .35; E.pencilStroke(g, [[to[0] - Math.cos(ang - .5) * 22, to[1] - Math.sin(ang - .5) * 22], to, [to[0] - Math.cos(ang + .4) * 22, to[1] - Math.sin(ang + .4) * 22]], { color: P.red, width: 2.2, passes: 1 }); }
      return tip; } });
    if (sp.note) { const nx = (from[0] + to[0]) / 2, ny = Math.min(from[1], to[1]) - (Lo.vert ? 120 : 110), sz = Lo.vert ? 52 : 46;
      ops.push({ d: .3 + sp.note.length * .035, red: true, at: [nx, ny], draw: (g, p) => E.handText(g, sp.note, nx, ny, { size: sz, color: P.red, align: 'center', progress: p, zoom }).tip }); }
  } else {
    // catatan tanpa angka: frasa tulisan tangan besar, kurung kurawal merah, coretan kecil
    const phrase = sp.note || '', size = Lo.vert ? 96 : 104, lines = phrase ? wrapLines(dummy(), phrase, `500 ${size}px Caveat`, Lo.vert ? 820 : 1100).slice(0, 3) : [];
    const cy = (y0 + y1) / 2 - (lines.length - 1) * size * .5;
    { const lw0 = Math.max(200, ...lines.map(l => E.measureHand(dummy(), l, size))), x0n = Lo.tx + 40;
      if (lines.length && seed % 3 !== 1) { const w = lw0 + 120, h = lines.length * size + 110, rot = (seed % 2 ? -1 : 1) * .025; ops.push({ d: .35, pen: false, at: [x0n, cy], draw: (g, p) => sticky(g, x0n + lw0 / 2, cy + (lines.length - 1) * size / 2 - size * .3, w, h, rot, p) }); }
      else if (lines.length) lines.forEach((ln, k) => { const w = E.measureHand(dummy(), ln, size); ops.push({ d: .25, pen: false, at: [x0n, cy + k * size], draw: (g, p) => { highlight(g, x0n - 8, x0n + w + 8, cy + k * size - size * .28, size * .55, p); } }); }); }
    lines.forEach((ln, k) => ops.push({ d: .3 + ln.length * .045, at: [Lo.tx + 40, cy + k * size], draw: (g, p) => E.handText(g, ln, Lo.tx + 40, cy + k * size, { size, color: P.blue, progress: p, zoom }).tip }));
    const lw = Math.max(200, ...lines.map(l => E.measureHand(dummy(), l, size))), by = cy + (lines.length - 1) * size + 40;
    if (lines.length) ops.push({ d: .6, red: true, at: [Lo.tx + 40, by], draw: (g, p) => E.pencilStroke(g, E.bracketPath(Lo.tx + 40, Lo.tx + 40 + lw, by, 16).map(([x, y]) => [x, 2 * by - y]), { color: P.red, width: 2.2, progress: p, passes: 1 }) });
    void hash;
  }
  if (sp.chart === 'note') sideIcon(ops, sp, Lo, key, text, Lo.vert ? [(x0 + x1) / 2, y0 + 10, 240] : [x1 - 120, (y0 + y1) / 2, 240]);
  sourceOp(ops, sp, Lo);
  return ops;
}

// ---------- jadwal ----------
export function dvTiming(plan) {
  const S = plan.scenes, introEnd = plan.title ? Math.max(1.2, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 2, lastEnd + .4) : plan.duration;
  return { introEnd, outroStart };
}
function segments(plan) {
  const S = plan.scenes ?? [], tm = dvTiming(plan), out = [];
  if (plan.title) out.push({ i: -1, st: 0, en: tm.introEnd });
  const num = sc => { const d = sc?.dataviz; return d && (d.values || []).length ? (d.unit || '?') : null; };
  let sheet = 0;
  S.forEach((sc, i) => { if (i > 0 && num(sc) && num(sc) === num(S[i - 1]) && num(sc) !== '?') { /* lembar sama */ } else if (i > 0) sheet++; out.push({ i, sheet, same: i > 0 && out[out.length - 1]?.sheet === sheet, st: i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, en: i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end) }); });
  if (plan.title) out[0].sheet = -1;
  if (plan.outro) out.push({ i: S.length, sheet: sheet + 1, st: tm.outroStart, en: plan.duration });
  return out;
}
function buildOps(plan, i, Lo, zoom) {
  const S = plan.scenes ?? [];
  if (i < 0) {
    const ops = headOps({ ...Lo, titleY: Lo.vert ? -60 : -20, kickY: Lo.vert ? -200 : -150, tsize: Lo.vert ? 110 : 120, twrap: Lo.vert ? 880 : 1500 }, plan.brand ? `@${String(plan.brand).replace(/^@/, '').toUpperCase()} · CERITA DATA` : 'CERITA DATA', plan.title, zoom);
    if (plan.dvSub) ops.push({ d: .3 + plan.dvSub.length * .03, at: [Lo.tx, Lo.vert ? 140 : 110], draw: (g, p) => E.handText(g, plan.dvSub, Lo.tx, Lo.vert ? 150 : 120, { size: Lo.vert ? 56 : 50, color: P.blue, progress: p, zoom }).tip });
    return ops;
  }
  if (i >= S.length) {
    // rangkuman: maks. 3 angka kunci (dari adegan) + sumber + nama kanal
    const keys = []; const seen = new Set();
    S.forEach(sc => { const d = sc.dataviz; if (!d || !(d.values || []).length || keys.length >= 3) return; const v = d.chart === 'slope' || d.chart === 'line' ? d.values[d.values.length - 1] : d.chart === 'people' ? null : d.values[0]; if (v == null) return;
      const big = withUnit(v, d.chart === 'times' ? 'x' : d.unit || ''); if (seen.has(big)) return; seen.add(big); keys.push({ big, lab: (d.title || '').split(/\s+/).slice(0, 4).join(' ').replace(/\s+(per|di|ke|dari|untuk|yang|dan|si)$/i, '') }); });
    const srcs = [...new Set(S.map(sc => sc.dataviz?.source).filter(Boolean))].slice(0, 2), brand = plan.brand ? '@' + String(plan.brand).replace(/^@/, '') : '';
    const size = Lo.vert ? 92 : 100, lines = wrapLines(dummy(), plan.outro, `500 ${size}px Caveat`, Lo.vert ? 860 : 1300).slice(0, 3), ops = [];
    const y0 = -(lines.length - 1) * size * .5 - (keys.length ? (Lo.vert ? 120 + keys.length * 115 : 170) : 0);
    lines.forEach((ln, k) => ops.push({ d: .3 + ln.length * .04, at: [0, y0 + k * size], draw: (g, p) => E.handText(g, ln, 0, y0 + k * size, { size, color: P.blue, align: 'center', progress: p, zoom }).tip }));
    const lw = Math.max(...lines.map(l => E.measureHand(dummy(), l, size))), hy = y0 + (lines.length - 1) * size + 60;
    ops.push({ d: .5, red: true, at: [-lw / 2, hy], draw: (g, p) => E.pencilStroke(g, [[-lw / 2, hy], [lw / 2, hy + 4]], { color: P.red, width: 2.6, progress: p, passes: 2 }) });
    ops.push({ d: .6, red: true, at: [lw / 2 + 60, y0 - size * .3], draw: (g, p) => E.pencilStroke(g, E.heartPath(lw / 2 + 80, y0 - size * .3, 3), { color: P.red, width: 2.4, progress: p, passes: 2 }) });
    let ry = hy + (Lo.vert ? 120 : 90);
    if (keys.length) { const n = keys.length, gap = Lo.vert ? 0 : (n > 2 ? 560 : 640), bs = Lo.vert ? 120 : 120, rowH = Lo.vert ? 230 : 0;
      const ky0 = ry; keys.forEach((kk, q) => { const x = (q - (n - 1) / 2) * gap, ky = ky0 + q * rowH, sz = Math.min(bs, bs * ((Lo.vert ? 800 : gap) * .9) / Math.max(1, E.measureHand(dummy(), kk.big, bs, 700)));
        ops.push({ d: .35 + kk.big.length * .03, red: q === 0, at: [x - gap * .3, ky + sz * .5], draw: (g, p) => E.handText(g, kk.big, x, ky + sz * .5, { size: sz, weight: 700, color: q === 0 ? P.red : P.blue, align: 'center', progress: p, zoom }).tip });
        if (kk.lab) ops.push({ d: .2, pen: false, at: [x, ky + bs], draw: (g, p) => { E.setType(g, kk.lab.toUpperCase(), x, ky + bs * .5 + (Lo.vert ? 56 : 46), { size: Lo.vert ? 22 : 18, align: 'center', progress: p, track: 2 }); } }); });
      ry += bs + (Lo.vert ? 120 + rowH * (n - 1) : 90); }
    const foot = [srcs.length ? 'SUMBER: ' + srcs.join(', ').toUpperCase() : '', brand ? brand.toUpperCase() : (plan.title || '').toUpperCase()].filter(Boolean);
    const fy = ry; foot.forEach((f, q) => ops.push({ d: .3, pen: false, at: [0, fy + q * 44], draw: (g, p) => { E.setType(g, f, 0, fy + q * (Lo.vert ? 48 : 40), { size: Lo.vert ? (q && brand ? 30 : 24) : (q && brand ? 24 : 19), weight: q && brand ? 600 : 400, color: q && brand ? P.ink : P.inkSoft, align: 'center', progress: p, track: 3 }); } }));
    return ops;
  }
  const sp = dvSpec(S[i]); const text = S[i].text || (plan.subtitles ?? []).filter(c => c.end > S[i].start + .1 && c.start < S[i].end - .1).map(c => c.text).join(' ');
  const unitK = sp.unit && (sp.values || []).length && sp.unit !== 'x' ? ` · ${sp.unit.toUpperCase()}` : '';
  return [...headOps(Lo, `GAMBAR ${i + 1}` + unitK, sp.title || '', zoom), ...chartOps(sp, Lo, zoom, i * 13 + 5, plan.__dvk + ':' + i, text)];
}
const OPS = new Map(), ENV_ID = new WeakMap(); let envN = 0;
const envKey = e => !e ? 'n' : (ENV_ID.get(e) ?? (ENV_ID.set(e, ++envN), envN));
function scheduled(plan, sg, Lo, zoom) {
  const key = (plan.__dvk ||= Math.random().toString(36).slice(2)) + ':' + sg.i + ':' + Lo.vert + ':' + (sg.en - sg.st).toFixed(2) + ':' + envKey(plan.voiceEnv);
  if (OPS.has(key)) return OPS.get(key);
  const ops = buildOps(plan, sg.i, Lo, zoom), gap = .08, par = sg.i >= 0 && sg.i < (plan.scenes ?? []).length, tot = ops.reduce((s, o) => s + (par && o.par ? 0 : o.d + gap), 0);
  const t0 = sg.i < 0 ? .15 : .3, avail = Math.max(.8, (sg.en - sg.st) * (sg.i < 0 ? .8 : .62) - t0), f = Math.min(1, avail / tot);
  // waktu ucapan: op yang punya `cue` (butir, kotak, cabang…) tidak mulai sebelum katanya diucapkan
  const sc = par ? plan.scenes[sg.i] : null, txt = sc ? (sc.text || (plan.subtitles ?? []).filter(c => c.end > sc.start + .1 && c.start < sc.end - .1).map(c => c.text).join(' ')) : '';
  const cueAt = o => { if (!sc || !o.cue) return -1; const a = phraseOnset(String(o.cue), txt, sc.start, sc.end, -1); return a < 0 ? -1 : a - sg.st - .15; };
  const dur = sg.en - sg.st;
  let t = t0, tp = 0; for (const o of ops) { if (par && o.par) { o.t0 = tp; o.t1 = tp + o.d; tp = o.t1; continue; } const ca = cueAt(o); if (ca > t) t = Math.min(ca, dur * .9 - o.d * f); o.t0 = t; o.t1 = t + o.d * f; t = o.t1 + gap * f; }
  ops.bbox = bboxOf(ops);
  if (OPS.size > 300) OPS.clear(); OPS.set(key, ops); return ops;
}

/** render satu frame gaya Data Storytelling */
export function renderDataviz(ctx, plan, t, OW, OH) {
  const vert = OH > OW, Lo = layout(vert), k = vert ? OW / 1080 : OW / 1920;
  E.setSize(OW, OH);
  const sgs = segments(plan); if (!sgs.length) return;
  let j = sgs.findIndex(s => t >= s.st && t < s.en); if (j < 0) j = t < sgs[0].st ? 0 : sgs.length - 1;
  const sg = sgs[j], prev = sgs[j - 1], lt = t - sg.st;
  // kamera: geser dari lembar sebelumnya (zoom sedikit mundur di tengah), lalu dorong pelan
  // kamera membingkai isi lembar (tidak ada ruang kosong besar), di atas area teks kalimat; lalu dorong ke titik penting
  const view = vert ? [.05, .775] : [.06, .85];
  const frameOf = s => { const c = center(s ? s.sheet : sg.sheet - 1, Lo); if (!s) return { x: c[0], y: c[1] + (vert ? 60 : 30), z: k };
    const ops = scheduled(plan, s, Lo, k), b = ops.bbox; if (!b) return { x: c[0], y: c[1] + (vert ? 60 : 30), z: k };
    const vh = (view[1] - view[0]) * OH, z = clamp(Math.min(OW * .9 / (b[2] - b[0]), vh / (b[3] - b[1])), k * .6, k * 1.5), vcy = (view[0] + view[1]) / 2 * OH;
    let x = c[0] + (b[0] + b[2]) / 2, y = c[1] + (b[1] + b[3]) / 2 - (vcy - OH / 2) / z;
    const fo = s === sg ? ops.find(o => o.focus) : null;
    if (fo) { const q = eio(seg(lt, fo.t1 + .1, fo.t1 + 1.2)); x = lerp(x, c[0] + fo.focus[0], .28 * q); y = lerp(y, c[1] + fo.focus[1] - (vcy - OH / 2) / z, .22 * q); const zf = Math.min(OW * .9 / (b[2] - b[0]), vh / (b[3] - b[1])), z2 = Math.max(z, Math.min(z * (1 + .1 * q), zf)), hw = OW * .47 / z2, lo = c[0] + b[2] - hw, hi = c[0] + b[0] + hw; x = lo <= hi ? clamp(x, lo, hi) : c[0] + (b[0] + b[2]) / 2;
      const top = c[1] + b[1] - (view[0] * OH - OH / 2) / z2, bot = c[1] + b[3] - (view[1] * OH - OH / 2) / z2; y = bot <= top ? clamp(y, bot, top) : top; return { x, y, z: z2 }; }
    if ((b[3] - b[1]) * z > (view[1] - view[0]) * OH) y = c[1] + b[1] - (view[0] * OH - OH / 2) / z;
    return { x, y, z }; };
  const fa = frameOf(prev), fb = frameOf(sg), u = eio(seg(lt, 0, .8));
  const cam = { x: lerp(fa.x, fb.x, u), y: lerp(fa.y, fb.y, u), zoom: lerp(fa.z, fb.z, u) * (1 - .12 * Math.sin(Math.PI * u)) * (1 + .03 * seg(lt, .8, Math.max(1, sg.en - sg.st))), roll: lerp(rollOf(prev ? prev.sheet : sg.sheet - 1), rollOf(sg.sheet), u) };
  ctx.save();
  E.drawPaper(ctx, cam, { dots: 1 });
  const drawSeg = (s, ltime, live) => {
    const ops = scheduled(plan, s, Lo, cam.zoom), c = center(s.sheet, Lo);
    E.applyCam(ctx, cam); ctx.translate(c[0], c[1]);
    let pen = null;
    // goresan yang sudah selesai (>1 dtk) disimpan sebagai gambar → tidak digambar ulang tiap frame (ekspor cepat)
    let n0 = 0; while (n0 < ops.length && ltime >= ops[n0].t1 + 1) n0++;
    if (n0 > 0) n0 = bakeOps(ctx, ops, n0);
    ops.forEach((o, n) => {
      if (n < n0) return;
      const p = clamp((ltime - o.t0) / Math.max(.01, o.t1 - o.t0)); if (p <= 0) return;
      const tip = o.draw(ctx, p, Math.max(0, ltime - o.t1));
      if (live && p < 1 && o.pen !== false && tip) pen = { tip, red: o.red, lift: 0 };
    });
    if (live && !pen) {
      // pensil terangkat: melayang di antara goresan / di dekat goresan terakhir
      const done = ops.filter(o => o.pen !== false && ltime >= o.t1), next = ops.find(o => o.pen !== false && ltime < o.t0);
      const a = done.length ? done[done.length - 1] : null;
      const pa = a ? (a.end ||= endTip(a)) : (next ? [next.at[0] - 120, next.at[1] - 160] : [0, 0]);
      if (next && a) { const q = seg(ltime, a.t1, next.t0); pen = { tip: [lerp(pa[0], next.at[0], eio(q)), lerp(pa[1], next.at[1], eio(q))], red: q > .5 ? next.red : a.red, lift: Math.sin(Math.PI * q) * .8 }; }
      else if (next) { const q = seg(ltime, 0, next.t0); pen = { tip: [lerp(pa[0], next.at[0], eio(q)), lerp(pa[1], next.at[1], eio(q))], red: next.red, lift: 1 - eio(q) }; }
      else { const q = seg(ltime, a ? a.t1 : 0, (a ? a.t1 : 0) + 1.1); pen = { tip: [pa[0] + 900 * eio(q), pa[1] + 500 * eio(q)], red: a?.red, lift: eo(q) * .9, alpha: 1 - seg(q, .6, 1) }; }
    }
    return pen;
  };
  if (prev) { const fade = sg.same ? 1 - seg(lt, .05, .45) : 1; if (fade > 0) { ctx.save(); ctx.globalAlpha = fade; drawSeg(prev, 1e3, false); ctx.restore(); } }
  const pen = drawSeg(sg, lt, true);
  if (pen) {
    const c = center(sg.sheet, Lo), sp = E.w2s(cam, c[0] + pen.tip[0], c[1] + pen.tip[1]);
    E.drawPencil(ctx, { tip: sp, s: (vert ? OW / 1080 : OW / 1920) * (vert ? .32 : .46), lift: pen.lift, flip: pen.red ? 1 : 0, ang: .62, alpha: pen.alpha ?? 1 });
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // teks bawah (keterangan gambar) = kalimat yang dibacakan, muncul kata demi kata
  const cue = (plan.subtitles ?? []).find(c => t >= c.start && t < c.end + .3);
  if (cue && plan.dvSubs !== false) {
    const ws = String(cue.text).split(/\s+/).filter(Boolean), on = wordOnsets(ws, cue.start, cue.end);
    const words = ws.map((w, i) => ({ w, t: on[i] ?? cue.start }));
    if (vert) E.caption(ctx, words, t, { down: true, x: 70 * k, y: OH - 330 * k, size: 50 * k, maxW: OW - 140 * k, t0: cue.start, t1: cue.end });
    else E.caption(ctx, words, t, { x: 180 * k, y: 1000 * k, size: 40 * k, maxW: 1500 * k, t0: cue.start, t1: cue.end });
  }
  if (t > plan.duration - .5) { ctx.fillStyle = `rgba(246,243,236,${seg(t, plan.duration - .5, plan.duration)})`; ctx.fillRect(0, 0, OW, OH); }
  ctx.restore();
}
// kotak isi (koordinat lembar) — digambar sekali di kanvas kecil, dipakai kamera untuk membingkai isi
function bboxOf(ops) {
  const S = .2, N = 700, c = new OffscreenCanvas(N, N), g = c.getContext('2d'); g.translate(N / 2, N / 2); g.scale(S, S);
  for (const o of ops) { try { o.draw(g, 1, 9); } catch { } }
  const d = g.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) if (d[(y * N + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null; const w = v => (v - N / 2) / S; return [w(x0) - 20, w(y0) - 20, w(x1) + 20, w(y1) + 20];
}
// ujung pensil di akhir sebuah op (dihitung sekali pada kanvas kecil tak terlihat)
let _sink = null;
const BAKED = [];
/** gambar ops[0..n) ke kanvas cache (koordinat lembar) lalu tempel; mengembalikan jumlah op yang sudah tertempel */
function bakeOps(ctx, ops, n) {
  const b = ops.bbox; if (!b) return 0;
  const tr = ctx.getTransform(), sc = Math.min(2.5, Math.hypot(tr.a, tr.b) * 1.15), pad = 80, x0 = b[0] - pad, y0 = b[1] - pad, w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2;
  let C = ops.cache;
  if (!C || C.scale < sc * .9 || C.n > n) {
    const scale = Math.min(sc * 1.1, 4096 / w, 4096 / h); if (!(scale > 0)) return 0;
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(Math.ceil(w * scale), Math.ceil(h * scale)) : Object.assign(document.createElement('canvas'), { width: Math.ceil(w * scale), height: Math.ceil(h * scale) });
    const g = cv.getContext('2d'); if (!g) return 0;
    C = ops.cache = { cv, g, scale, n: 0 };
    const k = BAKED.indexOf(ops); if (k >= 0) BAKED.splice(k, 1); BAKED.push(ops);
    while (BAKED.length > 3) { const old = BAKED.shift(); if (old && old !== ops) old.cache = null; }
  }
  if (C.n < n) { const g = C.g; g.save(); g.setTransform(C.scale, 0, 0, C.scale, -x0 * C.scale, -y0 * C.scale);
    for (let i = C.n; i < n; i++) { try { g.save(); ops[i].draw(g, 1, 9); g.restore(); } catch { } }
    g.restore(); C.n = n; }
  ctx.drawImage(C.cv, x0, y0, w, h);
  return n;
}
function endTip(o) { if (!_sink) _sink = new OffscreenCanvas(4, 4).getContext('2d'); try { return o.draw(_sink, 1, 9) || o.at; } catch { return o.at; } }

/** bunyi otomatis: kertas, goresan pensil, titik data */
export function datavizCues(plan) {
  const out = [{ t: .15, kind: 'paper', gain: .6 }];
  segments(plan).forEach(s => {
    if (s.i >= 0) out.push({ t: s.st + .05, kind: 'whoosh', gain: .3 });
    out.push({ t: s.st + .6, kind: 'scribble', gain: .45 });
    const sc = plan.scenes?.[s.i];
    if (sc) { const sp = dvSpec(sc), d = s.en - s.st;
      if (['number', 'compare', 'pie', 'waffle', 'times', 'icon', 'question', 'cluster', 'versus'].includes(sp.chart)) out.push({ t: s.st + Math.min(1.4, d * .35), kind: 'pop', gain: .5 });
      if (['line', 'bar', 'hbar', 'slope', 'people', 'timeline'].includes(sp.chart)) out.push({ t: s.st + Math.min(1.6, d * .4), kind: 'tick', gain: .4 });
      if (sp.chart === 'list' || sp.chart === 'flow') (sp.items || []).slice(0, 4).forEach((_, k) => out.push({ t: s.st + .6 + k * Math.min(.9, d * .5 / Math.max(1, (sp.items || []).length)), kind: 'tick', gain: .35 })); }
  });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
