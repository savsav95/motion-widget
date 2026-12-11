/**
 * Kesehatan — papan info & teks: angka dihitung naik, daftar centang, boleh/jangan, perbandingan batang,
 * langkah bernomor, garis waktu, kartu tips, pertanyaan; label organ (garis penunjuk), kata penekanan,
 * kartu judul & penutup. Semua ikut tampilan aktif (PL/LK).
 */
import { Ctx, LK, PL, LW, paint, stroke, E, R, Pp, dot, clamp, ease, easeOut, lerp, alpha, text, textW, wrap, glow, heartPath } from './kit';
import { drawProp } from './props';
import { drawOrgan, sparkle } from './body';

export const INFO_KINDS = ['of', 'number', 'check', 'dodont', 'compare', 'steps', 'timeline', 'tip', 'question', 'percent'] as const;
export interface InfoSpec { kind: string; title?: string; value?: number; unit?: string; items?: string[]; no?: string[]; a?: string; b?: string; va?: number; vb?: number; icon?: string; organ?: string; of?: number[] }

const card = (g: Ctx, x: number, y: number, w: number, h: number, a = 1, col = PL.card) => { g.save(); g.globalAlpha *= a; if (LK !== 'holo' && LK !== 'sketch') { g.shadowColor = 'rgba(0,0,0,.16)'; g.shadowBlur = h * .08; g.shadowOffsetY = h * .03; } paint(g, R(x, y, w, h, Math.min(w, h) * .08), col, { lw: .8 }); g.restore(); };
const tick = (g: Ctx, x: number, y: number, s: number, ok: boolean, k = 1) => { paint(g, E(x, y, s, s), ok ? PL.good : PL.bad, { lw: .6 }); g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = s * .28; g.beginPath(); if (ok) { const p = [[-s * .45, 0], [-s * .1, s * .35], [s * .5, -s * .35]]; g.moveTo(p[0][0] + x, p[0][1] + y); const u = clamp(k * 2); g.lineTo(lerp(p[0][0], p[1][0], clamp(u * 2)) + x, lerp(p[0][1], p[1][1], clamp(u * 2)) + y); if (u > .5) g.lineTo(lerp(p[1][0], p[2][0], (u - .5) * 2) + x, lerp(p[1][1], p[2][1], (u - .5) * 2) + y); } else { const d = s * .4 * clamp(k * 2); g.moveTo(x - d, y - d); g.lineTo(x + d, y + d); g.moveTo(x + d, y - d); g.lineTo(x - d, y + d); } g.stroke(); g.restore(); };
export function fmtNum(v: number) { const r = Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10; return r.toLocaleString('id-ID'); }
/** waktu muncul butir ke-i (detik lokal) */
const itemT = (times: number[] | undefined, i: number, n: number, dur: number) => times?.[i] ?? lerp(.5, Math.max(.8, dur * .7), n <= 1 ? 0 : i / (n - 1));

/** papan info. lt = waktu lokal adegan, dur = durasi adegan. */
export function drawInfo(g: Ctx, W: number, H: number, t: number, sp: InfoSpec, lt: number, dur: number, times?: number[]) {
  const U = Math.min(W, H), vert = H > W, cx = W / 2; const items = sp.items ?? [];
  const inA = easeOut(clamp(lt / .5)); g.save(); g.globalAlpha *= inA;
  const titleY = H * (vert ? .2 : .16);
  if (sp.title && sp.kind !== 'question') { const lines = wrap(g, sp.title.toUpperCase(), U * .07, W * .86); lines.forEach((l, i) => text(g, l, cx, titleY + i * U * .08 - (1 - inA) * U * .05, U * .07, PL.text, 'center')); }
  const top = titleY + (sp.title ? U * .08 * Math.max(1, wrap(g, (sp.title ?? '').toUpperCase(), U * .07, W * .86).length) : 0) + U * .04;
  if (sp.kind === 'of' && sp.of?.length === 2) {
    const [a, b] = sp.of; const N = Math.min(Math.max(1, Math.round(b)), 20), hiN = Math.max(1, Math.round(a / b * N)); const cols = Math.min(N, vert ? 5 : 10), rows = Math.ceil(N / cols);
    const big = `${fmtNum(a)} dari ${fmtNum(b)}`; text(g, big, cx, top + U * .12, U * .12, PL.accent, 'center');
    const cell = Math.min(W * .86 / cols, (H * .78 - top - U * .2) / rows, U * .2); const gx = cx - cell * cols / 2, gy = top + U * .2;
    for (let k = 0; k < N; k++) { const x = gx + cell * (k % cols + .5), y = gy + cell * Math.floor(k / cols); const ap = easeOut(clamp((lt - .3 - k * .06) / .3)); if (ap <= 0) continue; const hiK = k < hiN && lt > .5 + N * .06; const col = hiK ? PL.bad : alpha(PL.sub.startsWith('#') ? PL.sub : '#888888', .45); const s = cell * .42 * (hiK ? 1 + .08 * Math.sin(t * 5) : 1) * ap;
      paint(g, E(x, y + s * .35, s * .3, s * .3), col, { lw: .5 }); paint(g, R(x - s * .42, y + s * .72, s * .84, s * .95, s * .35), col, { lw: .5 }); }
  } else if (sp.kind === 'number' || sp.kind === 'percent') {
    const v = sp.value ?? 0, cnt = v * easeOut(clamp((lt - .3) / Math.min(1.6, dur * .5))); const unit = sp.unit ?? (sp.kind === 'percent' ? '%' : '');
    const s = fmtNum(cnt) + (unit && unit.length <= 2 ? unit : ''); const px = Math.min(U * .26, W * .8 / Math.max(2, s.length * .62));
    const ny = top + (vert ? H * .2 : H * .22);
    if (sp.kind === 'percent' || unit === '%') { const R0 = U * (vert ? .26 : .22), fr = clamp(cnt / 100); stroke(g, q => { q.beginPath(); q.arc(cx, ny - px * .3, R0, 0, Math.PI * 2); }, alpha(PL.sub, .25), U * .045); g.save(); g.lineCap = 'round'; stroke(g, q => { q.beginPath(); q.arc(cx, ny - px * .3, R0, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2); }, PL.accent, U * .045); g.restore(); text(g, s, cx, ny - px * .3 + px * .34, px * .75, PL.text, 'center'); }
    else { if (LK === 'holo') glow(g, cx, ny - px * .3, px * 1.2, PL.glow, .3); text(g, s, cx, ny, px, PL.accent, 'center'); }
    if (unit && unit.length > 2) text(g, unit, cx, ny + px * .5 + (unit === '%' ? U * .1 : 0), U * .055, PL.sub, 'center', '700');
    if (sp.icon) drawProp(g, sp.icon, cx, Math.min(H * .92, ny + px * .5 + U * .3), U * .16, { t });
    else if (sp.organ) drawOrgan(g, sp.organ, cx, Math.min(H * .86, ny + px * .5 + U * .22), U * .13, { t, face: LK === 'toon', state: 'normal' });
  } else if (sp.kind === 'check' || sp.kind === 'steps' || sp.kind === 'timeline') {
    const n = Math.max(1, items.length), rowH = Math.min(U * (vert ? .22 : .15), (H * .8 - top) / n), bw = W * (vert ? .84 : .62), bx = cx - bw / 2;
    if (sp.kind === 'timeline') stroke(g, q => { q.beginPath(); q.moveTo(bx + rowH * .4, top + rowH * .5); q.lineTo(bx + rowH * .4, top + rowH * (n - .5)); }, alpha(PL.sub, .5), LW * 1.5);
    items.forEach((it, i) => { const at = itemT(times, i, n, dur), u = easeOut(clamp((lt - at) / .4)); if (u <= 0) return; const y = top + rowH * i; g.save(); g.globalAlpha *= u; g.translate((1 - u) * W * .06, 0);
      if (sp.kind !== 'timeline') card(g, bx, y + rowH * .08, bw, rowH * .84);
      const ix = bx + rowH * .45, iy = y + rowH * .5, ir = rowH * .26;
      if (sp.kind === 'check') tick(g, ix, iy, ir, true, clamp((lt - at) / .5));
      else if (sp.kind === 'steps') { paint(g, E(ix, iy, ir, ir), PL.accent, { lw: .5 }); text(g, String(i + 1), ix, iy + ir * .38, ir * 1.1, '#fff', 'center'); }
      else { paint(g, E(ix - rowH * .05, iy, ir * .6, ir * .6), PL.accent, { lw: .5 }); }
      let label = it, head = ''; const m = /^(.{1,14}?)[:|]\s*(.+)$/.exec(it); if (m && sp.kind === 'timeline') { head = m[1]; label = m[2]; }
      const tx = bx + rowH * .9, px = Math.min(rowH * .32, U * (vert ? .062 : .05));
      if (head) { text(g, head.toUpperCase(), tx, iy - px * .2, px * .9, PL.accent, 'left'); text(g, label, tx, iy + px * .95, px * .85, PL.text, 'left', '600', bw - rowH); }
      else { const ls = wrap(g, it, px, bw - rowH * 1.1, '700'); ls.slice(0, 2).forEach((l, j) => text(g, l, tx, iy + px * .35 + (j - (ls.length > 1 ? .5 : 0)) * px * 1.15, px, PL.cardInk, 'left', '700')); }
      g.restore(); });
  } else if (sp.kind === 'dodont') {
    const Q = vert ? U * 1.3 : U; const ok = items, no = sp.no ?? []; const colW = W * (vert ? .45 : .36), gap = W * .03; const xs = [cx - colW - gap / 2, cx + gap / 2];
    [[ok, true], [no, false]].forEach(([list, good], c) => { const L = list as string[]; const x = xs[c]; const hdr = good ? 'LAKUKAN' : 'HINDARI'; const hy = vert ? Math.max(top + Q * .02, H * .3) : top + Q * .02;
      card(g, x, hy, colW, Q * .1, 1, good ? PL.good : PL.bad); text(g, hdr, x + colW / 2, hy + Q * .068, Q * .05, '#fff', 'center');
      L.forEach((it, i) => { const at = itemT(times, c ? ok.length + i : i, ok.length + L.length, dur), u = easeOut(clamp((lt - at) / .4)); if (u <= 0) return; const y = hy + Q * .13 + i * Q * .12; g.save(); g.globalAlpha *= u; card(g, x, y, colW, Q * .1); tick(g, x + Q * .055, y + Q * .05, Q * .028, good as boolean, clamp((lt - at) / .5)); const ls = wrap(g, it, Q * .036, colW - Q * .1, '700'); ls.slice(0, 2).forEach((l, j) => text(g, l, x + Q * .1, y + Q * .062 + (j - (ls.length > 1 ? .5 : 0)) * Q * .04, Q * .036, PL.cardInk, 'left', '700')); g.restore(); }); });
  } else if (sp.kind === 'compare') {
    const va = sp.va ?? 1, vb = sp.vb ?? 2, mx = Math.max(va, vb, 1e-6); const bh = H * (vert ? .4 : .46), baseY = Math.min(H * .86, top + bh + U * .06), bw = W * (vert ? .22 : .14);
    [[sp.a ?? 'A', va, PL.good], [sp.b ?? 'B', vb, PL.bad]].forEach(([lab, v, col], i) => { const x = cx + (i ? 1 : -1) * W * (vert ? .16 : .12) - bw / 2; const at = .3 + i * .5, u = easeOut(clamp((lt - at) / 1)); const h = bh * (v as number) / mx * u;
      paint(g, R(x, baseY - h, bw, h, bw * .1), col as string, { lw: .8 }); text(g, fmtNum((v as number) * u) + (sp.unit && sp.unit.length <= 2 ? sp.unit : ''), x + bw / 2, baseY - h - U * .025, U * .06, PL.text, 'center'); text(g, String(lab).toUpperCase(), x + bw / 2, baseY + U * .06, U * .04, PL.sub, 'center', '800', bw * 1.6); });
    stroke(g, q => { q.beginPath(); q.moveTo(cx - W * .35, baseY); q.lineTo(cx + W * .35, baseY); }, PL.ink, LW, .6);
  } else if (sp.kind === 'question') {
    const s = U * (.32 + .02 * Math.sin(t * 3)); paint(g, E(cx, H * .42, s * .75, s * .75), PL.accent, { lw: 1 }); text(g, '?', cx, H * .42 + s * .3, s * .9, '#fff', 'center');
    if (sp.title) wrap(g, sp.title, U * .06, W * .84).forEach((l, i) => text(g, l, cx, H * .42 + s + U * .04 + i * U * .07, U * .06, PL.text, 'center'));
  } else if (sp.kind === 'tip') {
    const bw = W * (vert ? .86 : .6), bh = U * .44, bx = cx - bw / 2, by = top + U * .02; card(g, bx, by, bw, bh); paint(g, R(bx, by, bw, U * .09, U * .03), PL.accent, { noStroke: true });
    text(g, 'TIPS SEHAT', bx + bw / 2, by + U * .063, U * .045, '#fff', 'center');
    const body = items.join(' • '); wrap(g, body, U * .045, bw * .86, '700').slice(0, 5).forEach((l, i) => text(g, l, cx, by + U * .17 + i * U * .058, U * .045, PL.cardInk, 'center', '700'));
    if (sp.icon) drawProp(g, sp.icon, bx + bw * .88, by + bh, U * .12, { t });
  }
  g.restore();
}

/** label organ: garis dari titik organ ke kotak label (tampil saat a>0) */
export function drawCallout(g: Ctx, ox: number, oy: number, label: string, W: number, H: number, a: number, side?: number, sub?: string) {
  if (a <= 0 || !label) return; const U = Math.min(W, H); const sd = side ?? (ox < W / 2 ? -1 : 1);
  const lx = clamp(ox + sd * U * .26, U * .2, W - U * .2), ly = clamp(oy - U * .12, H * .12, H * .62); const px = U * .042; const w = textW(g, label, px) + px * 1.4;
  g.save(); g.globalAlpha *= a; const u = easeOut(a);
  stroke(g, q => { q.beginPath(); q.moveTo(ox, oy); q.lineTo(lerp(ox, lx, u), lerp(oy, ly + px * .9, u)); }, LK === 'holo' ? '#7fe0ff' : PL.ink, LW * .9);
  dot(g, ox, oy, LW * 2.2, PL.accent); if (LK === 'holo') glow(g, ox, oy, U * .03, PL.glow, .6);
  const bx = lx - w / 2, by = ly; card(g, bx, by, w * u, px * 1.8, 1, LK === 'holo' ? 'rgba(8,40,70,.85)' : LK === 'sketch' ? '#fff3a0' : PL.accent);
  if (u > .7) text(g, label, lx, by + px * 1.25, px, LK === 'holo' ? '#dff6ff' : LK === 'sketch' ? PL.ink : '#fff', 'center');
  if (sub && u > .9) text(g, sub, lx, by + px * 2.9, px * .75, LK === 'micro' || LK === 'holo' ? '#fff' : PL.text, 'center', '700');
  g.restore();
}

/** kata penekanan besar yang meletup */
export function drawWord(g: Ctx, W: number, H: number, word: string, lt: number, dur: number, y?: number, col?: string) {
  const U = Math.min(W, H); const a = clamp(lt / .2) * clamp((dur - lt) / .3); if (a <= 0) return; const sc = 1 + .25 * Math.max(0, 1 - lt / .25) * Math.sin(lt * 30);
  const px = Math.min(U * .11, W * .9 / Math.max(3, word.length * .62)); g.save(); g.globalAlpha *= a; g.translate(W / 2, y ?? H * .22); g.scale(sc, sc); g.rotate(-.03);
  const w = textW(g, word.toUpperCase(), px) + px * .8; paint(g, R(-w / 2, -px * .95, w, px * 1.3, px * .25), col ?? (LK === 'holo' ? 'rgba(255,70,100,.85)' : PL.bad), { lw: .8 });
  text(g, word.toUpperCase(), 0, px * .02, px, '#fff', 'center'); g.restore();
}

/** kartu judul (k 0..1 masuk, out 0..1 keluar) */
export function drawTitle(g: Ctx, W: number, H: number, t: number, title: string, sub: string | undefined, k: number, out: number) {
  const U = Math.min(W, H), cx = W / 2, cy = H * .46, a = clamp(k * 2) * (1 - out); if (a <= 0) return; g.save(); g.globalAlpha *= a;
  // ikon hati berdetak + garis EKG
  const hb = 1 + .12 * Math.max(0, Math.sin(t * 7.5)) ** 8; g.save(); g.translate(cx, cy - U * .22); g.scale(hb, hb); paint(g, q => heartPath(q, 0, 0, U * .1), PL.accent, { lw: 1 }); g.restore();
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; const ex = W * .1, ew = W * .8, u = ease(clamp(k * 1.4)); stroke(g, q => { q.beginPath(); const pts = [0, 0, .35, 0, .4, -.06, .45, .08, .5, -.16, .55, .1, .6, 0, 1, 0]; q.moveTo(ex, cy - U * .05); for (let i = 2; i < pts.length; i += 2) { const x = pts[i]; if (x > u) { const px0 = pts[i - 2], py0 = pts[i - 1]; const f = (u - px0) / (x - px0); q.lineTo(ex + ew * u, cy - U * .05 + U * lerp(py0, pts[i + 1], f)); break; } q.lineTo(ex + ew * x, cy - U * .05 + U * pts[i + 1]); } }, PL.accent2, LW * 1.4); g.restore();
  const lines = wrap(g, title.toUpperCase(), U * .085, W * .86); lines.forEach((l, i) => text(g, l, cx, cy + U * .08 + i * U * .095 + (1 - easeOut(clamp(k * 1.5 - i * .15))) * U * .05, U * .085, PL.text, 'center'));
  if (sub) text(g, sub, cx, cy + U * .1 + lines.length * U * .095, U * .042, PL.sub, 'center', '700', W * .86);
  g.restore();
}

/** kartu penutup */
export function drawOutro(g: Ctx, W: number, H: number, t: number, msg: string, k: number) {
  const U = Math.min(W, H), cx = W / 2, a = clamp(k * 2); if (a <= 0) return; g.save(); g.globalAlpha *= a;
  const s = U * .15; g.save(); g.translate(cx, H * .36); g.scale(1 + .06 * Math.sin(t * 4), 1 + .06 * Math.sin(t * 4)); paint(g, q => heartPath(q, 0, 0, s), PL.good, { lw: 1 }); stroke(g, q => { q.beginPath(); q.moveTo(-s * .5, -s * .1); q.lineTo(-s * .2, -s * .1); q.lineTo(-s * .05, -s * .4); q.lineTo(s * .1, s * .1); q.lineTo(s * .22, -s * .1); q.lineTo(s * .5, -s * .1); }, '#fff', s * .09); g.restore();
  for (let i = 0; i < 6; i++) sparkle(g, cx + Math.cos(i + t) * s * 1.6, H * .36 + Math.sin(i * 2 + t) * s * 1.2, U * .02, PL.warn);
  wrap(g, msg.toUpperCase(), U * .07, W * .84).forEach((l, i) => text(g, l, cx, H * .58 + i * U * .08, U * .07, PL.text, 'center'));
  const pill = 'JAGA KESEHATAN • BAGIKAN'; const pw = textW(g, pill, U * .035) + U * .08; paint(g, R(cx - pw / 2, H * .74, pw, U * .07, U * .035), PL.accent, { noStroke: true }); text(g, pill, cx, H * .74 + U * .048, U * .035, '#fff', 'center');
  g.restore();
}
