// @ts-nocheck
// Sutradara gaya "Sketsa Kota" untuk Motion. Sketsa pena & cat air di buku gambar: garis tinta tergambar dulu, warna cat air
// menyebar dari satu titik, tokoh bergerak 12 fps dengan garis bergetar, coretan angin, lalu kamera mundur ke halaman utuh.
// Diadaptasi dari Lemo-Opuscar (styles/urban-sketch/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { render, OVR } from './film';

export const US_SHOTS: Record<string, [number, number]> = {
  bench: [0.3, 2.4],   // sepasang orang duduk di bangku taman, tinta mulai tergambar (awal, sore yang tenang, kebersamaan)
  park: [2.4, 4.7],    // kamera mundur memperlihatkan taman, warna cat air menyebar (latar, suasana, hari biasa)
  gust: [4.6, 6.4],    // angin datang, topi terangkat (tiba-tiba, kejadian tak terduga)
  chase: [6.4, 10.8],  // pria mengejar topi, nyaris menangkap (mengejar, berusaha, gagal pertama)
  lamp: [10.8, 12.0],  // melompat di dekat tiang lampu (mencoba lagi, lompatan)
  trees: [12.0, 15.6], // topi melayang menembus pepohonan, ia terus berlari (pantang menyerah, perjalanan)
  sky: [15.6, 19.2],   // kamera naik tinggi, seluruh kota terlihat (gambaran besar, kota, melayang)
  fall: [19.2, 21.6],  // topi di puncak, hening, lalu jatuh (hening, menegangkan, detik penentu)
  dive: [21.6, 24.3],  // pria menyelam menangkap topi di tepi kolam (puncak, berhasil, menangkap peluang)
  wave: [24.3, 26.8],  // ia bangkit mengangkat topi, sang wanita melambai (bahagia, lega, kebersamaan)
  page: [26.0, 28.1],  // kamera mundur ke halaman buku sketsa utuh (akhir, kenangan, gambaran utuh)
};
export const US_SHOT_IDS = Object.keys(US_SHOTS);
export interface SketchSpec { shot: string; }
export function cleanSketch(o: any): SketchSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: US_SHOTS[o.shot] ? o.shot : 'chase' }; }
export function usSpec(sc) { return sc.sketch || { shot: 'chase' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function width(s, font) { const g = mctx(); g.font = font; return g.measureText(s).width; }

export function usTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = US_SHOTS[shot] || US_SHOTS.chase; return clamp((b - a) / dur, .55, 1.6); }
const START = ['park', 'gust', 'chase', 'lamp', 'trees', 'sky', 'fall', 'dive', 'wave', 'page'];
function offOf(shot, dur) { const [a, b] = US_SHOTS[shot] || US_SHOTS.chase; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = US_SHOTS[shot] || US_SHOTS.chase; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const INK = '#2b2b38', PAPER = '#f6f1e6';
function inkText(ctx, lines, cx, y0, size, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.font = `500 ${size}px Caveat`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => {
    const y = y0 + i * size * 1.08, w = ctx.measureText(l).width;
    ctx.fillStyle = 'rgba(246,241,230,.82)'; ctx.beginPath(); ctx.roundRect(cx - w / 2 - 18, y - size * .82, w + 36, size * 1.08, 10); ctx.fill();
    ctx.fillStyle = INK; ctx.fillText(l, cx, y);
  });
  ctx.restore();
}
/** render satu frame gaya Sketsa Kota */
export function renderSketch(ctx, plan, t, OW, OH) {
  const S = plan.scenes ?? [], tm = usTiming(plan), vert = OH > OW;
  let vt = 8, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(2.39, .2 + t * Math.max(1, 2.2 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(33.3, 27.6 + (t - tm.outroStart) * 1.4); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(usSpec(S[i]).shot, lt, dur);
  }
  OVR.note = plan.title || ''; OVR.vert = vert;
  if (plan.outro) { const mw = vert ? 1000 : 2100; let z = 190, ls = wrap(plan.outro, `500 ${z}px Caveat`, mw); while (ls.length > 2 && z > 110) { z -= 10; ls = wrap(plan.outro, `500 ${z}px Caveat`, mw); } OVR.end = ls.slice(0, 3); OVR.endSize = z; }
  else OVR.end = [];
  const cv = render(vt);
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .1 && t < q.end + .15);
    if (c) { cue = c; a = Math.min(seg(t, c.start - .1, c.start + .2), 1 - seg(t, c.end - .05, c.end + .15)); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    ctx.drawImage(cv, 0, 0, OW, OH);
    if (cue && a > 0) { const k = OW / 1920, ls = wrap(cue.text, '500 62px Caveat', 1500).slice(0, 2); ctx.scale(k, k); inkText(ctx, ls, 960, 1080 - 56 - (ls.length - 1) * 67, 62, a); }
  } else {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-4, dy, OW + 8, dh);
    if (plan.title && !intro && !outro) {
      const ls = wrap(plan.title, '600 92px Caveat', OW - 120).slice(0, 2), z = Math.min(92, Math.floor(92 * (OW - 120) / Math.max(1, ...ls.map(l => width(l, '600 92px Caveat')))));
      ctx.font = `600 ${z}px Caveat`; ctx.textAlign = 'center'; ctx.fillStyle = INK; ls.forEach((l, i) => ctx.fillText(l, OW / 2, dy - 60 - (ls.length - 1 - i) * z));
    }
    if (cue && a > 0) inkText(ctx, wrap(cue.text, '500 70px Caveat', OW - 140).slice(0, 4), OW / 2, dy + dh + 120, 70, a);
  }
  ctx.restore();
}

/** bunyi otomatis: goresan pena, angin, langkah, lonceng sepeda, cipratan, halaman */
export function sketchCues(plan) {
  const S = plan.scenes ?? [], tm = usTiming(plan), out = [];
  if (plan.title) out.push({ t: .15, kind: 'scribble', gain: .4 }, { t: Math.max(.4, (1.55 - .2) / Math.max(1, 2.2 / tm.introEnd)), kind: 'scribble', gain: .5 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = usSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = US_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'paper', gain: .2 });
    const hits = {
      bench: [[.4, 'scribble'], [1.8, 'shimmer']], park: [[2.6, 'whoosh-soft']], gust: [[4.6, 'whoosh'], [6.0, 'whoosh-soft']],
      chase: [[6.9, 'swipe'], [8.4, 'pop'], [9.55, 'ping'], [9.95, 'ping']], lamp: [[10.8, 'whoosh-soft'], [11.55, 'pop']], trees: [[12.0, 'whoosh-soft'], [13.2, 'whoosh-soft'], [14.4, 'whoosh-soft']],
      sky: [[15.8, 'riser']], fall: [[19.2, 'shimmer'], [21.0, 'whoosh-soft']], dive: [[23.55, 'whoosh'], [24.0, 'hit'], [24.05, 'splash']], wave: [[26.2, 'pop']], page: [[26.2, 'paper']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) { const at = v => tm.outroStart + (v - 27.6) / 1.4; out.push({ t: at(28.2), kind: 'scribble', gain: .6 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
