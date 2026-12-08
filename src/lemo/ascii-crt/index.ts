// @ts-nocheck
// Sutradara gaya "Terminal ASCII" untuk Motion. Layar CRT amber: semua gambar dari huruf, ukuran huruf = kamera, ketikan = irama,
// layar menyala dari satu titik dan padam kembali ke titik. Huruf jawaban berjatuhan menjadi gambar Bumi terbit (satu-satunya warna biru).
// Diadaptasi dari Lemo-Opuscar (styles/ascii-crt/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat. Subtitle diketik di panel LOG bawah.
import { film, OVR } from './film';

export const AC_SHOTS: Record<string, [number, number]> = {
  boot: [7.2, 11.35],     // judul menyusut jadi baris log, daftar cek sistem, jam berputar 40 tahun (sistem menyala, laporan, waktu lama berlalu)
  wait: [11.4, 16.1],     // terminal diam, kursor berkedip, panel TAUTAN tanpa sinyal (menunggu, sunyi, sendirian)
  noise: [16.2, 17.55],   // huruf acak membanjiri layar, sinyal masuk (gangguan, kejutan, kacau)
  message: [17.6, 23.1],  // pesan masuk diketik manusia: ADA ORANG DI SANA? (pertanyaan, kontak, panggilan)
  search: [23.2, 29.5],   // perintah ambil gambar, KAMERA TAK DITEMUKAN ×3 (gagal, kendala, keterbatasan)
  reply: [29.6, 33.5],    // kamera mendorong, jawaban diketik besar: AKU MASIH DI SINI. (keputusan, tekad, jawaban)
  fall: [33.6, 37.1],     // huruf jawaban berjatuhan menyusun gambar (transformasi, kata menjadi nyata)
  earth: [37.2, 40.1],    // Bumi biru terbit di atas cakrawala bulan (puncak, harapan, keindahan)
  fractal: [40.2, 47.5],  // kamera masuk ke satu huruf M yang tersusun dari log bertahun-tahun (detail, kesabaran, makna tersembunyi)
  smile: [48.0, 52.5],    // balasan dikirim, Bumi membalas :) (terhubung, dibalas, senyum)
};
export const AC_SHOT_IDS = Object.keys(AC_SHOTS);
export interface AsciiSpec { shot: string; }
export function cleanAscii(o: any): AsciiSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: AC_SHOTS[o.shot] ? o.shot : 'wait' }; }
export function acSpec(sc) { return sc.ascii || { shot: 'wait' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
/** huruf besar ASCII saja (atlas VT323 hanya 32–126) */
const DIA = new RegExp('[\\u0300-\\u036f]', 'g'), NONASCII = new RegExp('[^\\x20-\\x7e]', 'g');
const asc = (s) => (s || '').normalize('NFD').replace(DIA, '').toUpperCase().replace(NONASCII, '');
function wrapN(text, n) { const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (t.length > n && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

export function acTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = AC_SHOTS[shot] || AC_SHOTS.wait; return clamp((b - a) / dur, .55, 1.6); }
const START = ['boot', 'noise', 'message', 'search', 'reply', 'fall', 'earth', 'fractal', 'smile'];
function offOf(shot, dur) { const [a, b] = AC_SHOTS[shot] || AC_SHOTS.wait; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = AC_SHOTS[shot] || AC_SHOTS.wait; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }
const titleOf = plan => asc(plan.title || '').trim().slice(0, 40) || 'CATATAN.LOG';
const introSpan = plan => 3.0 + titleOf(plan).length * .15 + 1.4;
const introVt = (t, tm, plan) => Math.min(7.15, .3 + t * Math.max(1, (introSpan(plan) - .3) / tm.introEnd));
const outroRate = (plan, tm) => Math.max(1, 6.8 / Math.max(1, plan.duration - tm.outroStart));

const AMB = '#ffb020';
function vtText(ctx, lines, x, y, size, n, cur, glow = true) {
  ctx.save(); ctx.font = `${size * 2}px VT323`; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = AMB;
  if (glow) { ctx.shadowColor = 'rgba(255,150,20,.8)'; ctx.shadowBlur = size * .5; }
  let left = n;
  lines.forEach((l, i) => { const k = Math.max(0, Math.min(l.length, left)); left -= l.length; const s = l.slice(0, k); ctx.fillText(s, x, y + i * size * 2.1);
    if (cur && (k < l.length || i === lines.length - 1) && (k > 0 || i === 0) && left <= 0 && k >= 0) { const w = ctx.measureText(s).width; ctx.fillRect(x + w + 4, y + i * size * 2.1 + size * .2, size * .9, size * 1.7); cur = false; } });
  ctx.restore();
}
/** render satu frame gaya Terminal ASCII */
export function renderAscii(ctx, plan, t, OW, OH) {
  const F = film(), S = plan.scenes ?? [], tm = acTiming(plan), vert = OH > OW;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, OW, OH);
  if (!F) { ctx.restore(); return; }
  let vt = 12, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = introVt(t, tm, plan); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(59.5, 52.6 + (t - tm.outroStart) * outroRate(plan, tm)); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(acSpec(S[i]).shot, lt, dur);
  }
  const title = titleOf(plan);
  OVR.title = title; OVR.end = asc(plan.outro || '').slice(0, 58); OVR.noStrip = vert;
  let cue = null, p = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .1);
    if (c) { cue = c; p = seg(t, c.start - .05, c.start + Math.min(1.4, (c.end - c.start) * .6)); }
  }
  OVR.sub = cue && !vert ? { lines: wrapN(asc(cue.text), 68).slice(0, 3), p } : null;
  const cv = F.render(vt, title);
  if (!vert) ctx.drawImage(cv, 0, 0, OW, OH);
  else {
    // vertikal: monitor utuh di tengah, judul diketik di atas, subtitle diketik di bawah
    const dh = Math.round(OW * 1080 / 1920), dy = Math.round(OH * .42 - dh / 2);
    ctx.drawImage(cv, 0, dy, OW, dh);
    if (!intro && !outro) {
      const ls = wrapN(title, 18).slice(0, 2);
      vtText(ctx, ls, 60, dy - 70 - ls.length * 92, 44, 999, Math.floor(t / .5) % 2 === 0);
      ctx.fillStyle = 'rgba(255,176,32,.35)'; ctx.fillRect(60, dy - 50, OW - 120, 3);
    }
    if (cue) { const ls = wrapN(asc(cue.text), 26).slice(0, 5), tot = ls.reduce((s, l) => s + l.length, 0); vtText(ctx, ls.map((l, i) => (i ? '  ' : '> ') + l), 60, dy + dh + 70, 30, Math.ceil((tot + ls.length * 2) * p) + 2, true); }
  }
  ctx.restore();
}

/** bunyi otomatis: ketikan, bip, derau modem, hentakan huruf jatuh */
export function asciiCues(plan) {
  const S = plan.scenes ?? [], tm = acTiming(plan), out = [];
  if (plan.title) { const r = Math.max(1, (introSpan(plan) - .3) / tm.introEnd), at = v => (v - .3) / r, n = titleOf(plan).length; out.push({ t: .05, kind: 'glitch', gain: .3 }); for (let k = 0; k < n; k += 2) out.push({ t: at(3.0 + k * .15), kind: 'typing', gain: .35 }); }
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = acSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = AC_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    out.push({ t: st + .05, kind: 'typing', gain: .3 });
    const hits = {
      boot: [[8.2, 'tick'], [9.0, 'tick'], [10.35, 'riser'], [11.3, 'hit']], wait: [[12.0, 'tick'], [14.0, 'tick']], noise: [[16.2, 'glitch'], [16.9, 'glitch']],
      message: [[17.8, 'notification'], [18.4, 'typing'], [19.2, 'typing'], [20.4, 'tick']], search: [[23.3, 'typing'], [24.6, 'warning'], [25.2, 'warning'], [25.8, 'warning'], [26.4, 'drop']],
      reply: [[29.6, 'whoosh'], [30.3, 'typing'], [31.2, 'typing']], fall: [[33.6, 'glitch'], [34.2, 'riser'], [36.4, 'hit']], earth: [[37.2, 'shimmer']],
      fractal: [[40.2, 'whoosh'], [42.6, 'whoosh-soft'], [46.8, 'swipe']], smile: [[48.0, 'riser'], [51.5, 'ping']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) { const r = outroRate(plan, tm), at = v => tm.outroStart + (v - 52.6) / r; out.push({ t: at(52.7), kind: 'whoosh-soft', gain: .5 }, { t: at(55.2), kind: 'typing', gain: .5 }, { t: at(58.6), kind: 'glitch', gain: .4 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
