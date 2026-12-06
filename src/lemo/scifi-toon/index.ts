// @ts-nocheck
// Sutradara gaya "Kartun Fiksi Ilmiah" untuk Motion. Kartun sitkom fiksi ilmiah: garis tinta tebal yang bergetar, warna datar cerah,
// ilmuwan jenius bermuka datar dan asistennya yang gugup, portal hijau ke dimensi-dimensi aneh, label terminal retro, gerak 12 fps.
// Diadaptasi dari Lemo-Opuscar (styles/scifi-toon/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { render, OVR } from './film';

export const ST_SHOTS: Record<string, [number, number]> = {
  pot: [0.2, 2.3],        // teko kopi meneteskan tetes terakhir (masalah kecil, habis, awal cerita)
  two: [2.3, 5.6],        // asisten gugup masuk, sang jenius memegang cangkir kosong (dua tokoh, cemas, situasi)
  plan: [5.6, 9.45],      // tatapan datar, asisten menelan ludah, remote diangkat (ide gila, keputusan, rencana)
  portal: [9.5, 12.6],    // portal hijau terbuka, keduanya melompat masuk (petualangan dimulai, nekat)
  jelly: [12.9, 17.55],   // dimensi serba jeli, kafe aneh (dunia asing, mencoba hal baru)
  nope: [17.6, 20.85],    // kopi jeli meluncur, reaksi jijik, kembali ke portal (hasil gagal, menolak)
  mug: [20.9, 24.3],      // dimensi cangkir meminum orang (makin aneh, kacau)
  scream: [24.3, 28.35],  // asisten menjerit ngeri, jenius berkata tidak (panik, ngeri, menolak)
  montage: [28.4, 31.38], // dimensi gigi, merpati, orang kembar berganti cepat (banyak pilihan, mencoba cepat)
  normal: [31.4, 36.0],   // kafe normal, akhirnya dapat kopi (akhirnya, lega, berhasil)
  home: [36.05, 40.7],    // pulang ke lab dan menyeruput (pulang, menikmati hasil)
  alive: [40.7, 44.0],    // kopinya punya wajah dan menyapa (kejutan, plot twist)
  decaf: [44.0, 49.05],   // tatapan canggung, ternyata kopi tanpa kafein (kecewa, ternyata salah)
  toss: [49.1, 52.95],    // cangkir dilempar ke portal, siap berangkat lagi (tak menyerah, mengulang, lucu)
};
export const ST_SHOT_IDS = Object.keys(ST_SHOTS);
export interface ScifiSpec { shot: string; }
export function cleanScifi(o: any): ScifiSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: ST_SHOTS[o.shot] ? o.shot : 'two' }; }
export function stSpec(sc) { return sc.scifi || { shot: 'two' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function width(s, font) { const g = mctx(); g.font = font; return g.measureText(s).width; }

export function stTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = ST_SHOTS[shot] || ST_SHOTS.two; return clamp((b - a) / dur, .55, 1.6); }
const START = ['two', 'plan', 'portal', 'jelly', 'nope', 'mug', 'scream', 'montage', 'normal', 'home', 'alive', 'decaf', 'toss'];
function offOf(shot, dur) { const [a, b] = ST_SHOTS[shot] || ST_SHOTS.two; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = ST_SHOTS[shot] || ST_SHOTS.two; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const SUBF = s => `800 ${s}px "Baloo 2"`;
function subText(c, lines, cx, yBottom, size) {
  c.save(); c.font = SUBF(size); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const lh = size * 1.25;
  lines.forEach((l, i) => { const y = yBottom - (lines.length - 1 - i) * lh; c.strokeStyle = '#1b1530'; c.lineWidth = size * .24; c.strokeText(l, cx, y); c.fillStyle = '#fff'; c.fillText(l, cx, y); });
  c.restore();
}
/** render satu frame gaya Kartun Fiksi Ilmiah */
export function renderScifi(ctx, plan, t, OW, OH) {
  const S = plan.scenes ?? [], tm = stTiming(plan), vert = OH > OW;
  let vt = 3, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(12.3, 9.6 + t * Math.max(1, 2.7 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(57.4, 53.0 + (t - tm.outroStart)); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(stSpec(S[i]).shot, lt, dur);
  }
  const T = (plan.title || '').toUpperCase();
  OVR.title = T; OVR.vert = vert; OVR.showTitle = intro;
  OVR.end = plan.outro ? wrap(plan.outro, SUBF(54), vert ? 900 : 1400).slice(0, 3) : [];
  let cue = null;
  if (plan.showSubtitles !== false && !intro && !outro) cue = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end) || null;
  const cv = render(vt);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    ctx.drawImage(cv, 0, 0, OW, OH);
    if (cue) { const k = OW / 1920; ctx.scale(k, k); subText(ctx, wrap(cue.text, SUBF(52), 1500).slice(0, 2), 960, 1080 - 80, 52); }
  } else {
    ctx.fillStyle = '#241339'; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    ctx.strokeStyle = '#1b1530'; ctx.lineWidth = 10; ctx.strokeRect(-5, dy, OW + 10, dh);
    if (T && !intro && !outro) {
      const ls = wrap(T, '400 84px Bungee', OW - 120).slice(0, 2), z = Math.min(84, Math.floor(84 * (OW - 120) / Math.max(1, ...ls.map(l => width(l, '400 84px Bungee')))));
      ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.font = `400 ${z}px Bungee`;
      ls.forEach((l, i) => { const y = dy - 70 - (ls.length - 1 - i) * z * 1.15; ctx.strokeStyle = '#1b1530'; ctx.lineWidth = 16; ctx.strokeText(l, OW / 2 + 7, y + 7); ctx.fillStyle = '#ff4fa3'; ctx.fillText(l, OW / 2 + 7, y + 7); ctx.strokeText(l, OW / 2, y); ctx.fillStyle = '#fff3d6'; ctx.fillText(l, OW / 2, y); });
    }
    if (cue) { const ls = wrap(cue.text, SUBF(60), OW - 140).slice(0, 4); subText(ctx, ls, OW / 2, dy + dh + 110 + (ls.length - 1) * 75, 60); }
  }
  ctx.restore();
}

/** bunyi otomatis: tetes, portal, boing, slurp, klik remote */
export function scifiCues(plan) {
  const S = plan.scenes ?? [], tm = stTiming(plan), out = [];
  if (plan.title) out.push({ t: .05, kind: 'riser', gain: .5 }, { t: Math.max(.3, (10.0 - 9.6) / Math.max(1, 2.7 / tm.introEnd)), kind: 'hit', gain: .6 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = stSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = ST_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh-soft', gain: .25 });
    const hits = {
      pot: [[1.22, 'drop']], two: [[3.0, 'tick'], [4.6, 'tick']], plan: [[6.98, 'pop'], [9.38, 'tick']], portal: [[9.55, 'riser'], [11.65, 'whoosh'], [12.4, 'whoosh']],
      jelly: [[13.05, 'pop'], [13.5, 'drop'], [16.95, 'splash']], nope: [[17.02, 'swipe'], [19.98, 'tick'], [20.3, 'whoosh']], mug: [[21.02, 'pop'], [22.75, 'splash']],
      scream: [[24.35, 'warning'], [28.1, 'tick']], montage: [[28.4, 'whoosh'], [29.4, 'whoosh'], [30.4, 'whoosh']], normal: [[31.5, 'ping'], [32.95, 'pop']],
      home: [[36.12, 'pop'], [36.5, 'drop'], [38.0, 'splash']], alive: [[40.8, 'pop'], [41.25, 'ping']], decaf: [[44.9, 'tick'], [48.15, 'pop']], toss: [[49.45, 'whoosh'], [49.82, 'riser']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) out.push({ t: tm.outroStart + .05, kind: 'hit', gain: .5 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
