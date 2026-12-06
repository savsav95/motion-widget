// @ts-nocheck
// Sutradara gaya "Iluminasi Emas" untuk Motion. Lukisan naskah kuno berdaun emas: emas ditempel per lembar dengan sambungan dan titik tekan,
// biru ultramarin, merah vermilion, garis tinta; emas tidak bercahaya sendiri, hanya memantulkan cahaya lampu yang lewat.
// Diadaptasi dari Lemo-Opuscar (styles/gilded-illumination/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { make, OVR } from './film';

export const GI_SHOTS: Record<string, [number, number]> = {
  leaf: [0.2, 5.3],     // dari dekat lembaran emas, kamera mundur memperlihatkan dunia lukisan (awal, pengantar, dunia)
  night: [5.4, 8.6],    // malam, bintang emas berkilau sekali (latar, aturan, keadaan)
  sunout: [8.7, 11.5],  // kilau terakhir matahari emas meluncur hilang (krisis, padam, kehilangan)
  lamp: [11.6, 14.2],   // lampu kecil dalam bingkai berlobus empat, api merah (alat, harapan kecil)
  girl: [14.0, 16.35],  // gadis mengangkat lampu di depan kapel lalu melangkah (tokoh, memutuskan, memulai)
  walk: [16.4, 20.6],   // menyeberang jembatan & kebun, emas menyala di dekat lampunya (perjalanan, dampak kebaikan)
  behind: [20.6, 24.3], // emas tertidur lagi di belakangnya, jalan mendaki berliku (terus berjalan, kesabaran)
  summit: [24.4, 28.5], // puncak gunung, matahari gelap besar di atasnya (tujuan, tantangan besar)
  touch: [28.6, 31.45], // lampu diangkat menyentuh matahari, cincin cahaya menyebar (momen penentu, aksi)
  burn: [31.5, 33.65],  // matahari menyala kembali, pita cahaya melintas langit (berhasil, terang kembali)
  spread: [33.7, 38.6], // cahaya mengalir turun, semua emas kembali bersinar (dampak menyebar, semua ikut bersinar)
  whole: [38.7, 41.0],  // seluruh lukisan terlihat dengan bingkai hiasnya (gambaran utuh, kesimpulan)
};
export const GI_SHOT_IDS = Object.keys(GI_SHOTS);
export interface GildedSpec { shot: string; }
export function cleanGilded(o: any): GildedSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: GI_SHOTS[o.shot] ? o.shot : 'walk' }; }
export function giSpec(sc) { return sc.gilded || { shot: 'walk' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function width(s, font) { const g = mctx(); g.font = font; return g.measureText(s).width; }

export function giTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro || plan.title ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = GI_SHOTS[shot] || GI_SHOTS.walk; return clamp((b - a) / dur, .55, 1.6); }
const START = ['night', 'sunout', 'lamp', 'girl', 'walk', 'behind', 'summit', 'touch', 'burn', 'spread', 'whole'];
function offOf(shot, dur) { const [a, b] = GI_SHOTS[shot] || GI_SHOTS.walk; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = GI_SHOTS[shot] || GI_SHOTS.walk; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const GOLD = '#e8c45a', INK = '#2a1a0c', VELL = '#efe4c8';
let F = null;
function goldTitle(ctx, lines, cx, y0, size, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.font = `${size}px "Uncial Antiqua"`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  lines.forEach((l, i) => {
    const y = y0 + i * size * 1.1, gr = ctx.createLinearGradient(0, y - size, 0, y);
    gr.addColorStop(0, '#fff1b8'); gr.addColorStop(.45, GOLD); gr.addColorStop(1, '#a8761e');
    ctx.shadowColor = 'rgba(10,8,30,.8)'; ctx.shadowBlur = size * .3; ctx.strokeStyle = INK; ctx.lineWidth = size * .09; ctx.strokeText(l, cx, y);
    ctx.shadowBlur = 0; ctx.fillStyle = gr; ctx.fillText(l, cx, y);
  });
  ctx.restore();
}
function vellumSub(ctx, lines, cx, y0, size, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.font = `italic ${size}px "IM Fell English"`; ctx.textAlign = 'center';
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 80, h = lines.length * size * 1.15 + 40;
  ctx.fillStyle = VELL; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(cx - w / 2, y0 - size - 14, w, h, 14); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cx - w / 2 + 8, y0 - size - 6, w - 16, h - 16, 10); ctx.stroke();
  ctx.fillStyle = '#4a2c16'; lines.forEach((l, i) => ctx.fillText(l, cx, y0 + i * size * 1.15));
  ctx.restore();
}
/** render satu frame gaya Iluminasi Emas */
export function renderGilded(ctx, plan, t, OW, OH) {
  F ||= make();
  const S = plan.scenes ?? [], tm = giTiming(plan), vert = OH > OW;
  let vt = 18, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(5.3, .2 + t * Math.max(1, 4.6 / tm.introEnd)); }
  else if ((plan.outro || plan.title) && t >= tm.outroStart) { outro = true; vt = Math.min(46.7, 40.8 + (t - tm.outroStart) * 1.5); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(giSpec(S[i]).shot, lt, dur);
  }
  OVR.vert = vert; OVR.title = plan.title || '';
  OVR.end = plan.outro ? wrap(plan.outro, 'italic 82px "IM Fell English"', 1350).slice(0, 2) : [];
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .25 && t < q.end + .3);
    if (c) { cue = c; a = Math.min(seg(t, c.start - .25, c.start + .1), 1 - seg(t, c.end + .0, c.end + .3)); }
  }
  OVR.sub = cue && !vert ? { lines: wrap(cue.text, 'italic 50px "IM Fell English"', 1400).slice(0, 2), open: a, wipe: seg(t, cue.start, cue.start + .55) } : null;
  const cv = F.render(vt);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    ctx.drawImage(cv, 0, 0, OW, OH);
    if (intro) { const k = OW / 1920; ctx.scale(k, k); const ls = wrap(plan.title, '120px "Uncial Antiqua"', 1500).slice(0, 2); goldTitle(ctx, ls, 960, 560 - (ls.length - 1) * 66, 120, Math.min(seg(t, .3, .9), 1 - seg(t, tm.introEnd - .4, tm.introEnd))); }
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, OH); bg.addColorStop(0, '#1b2350'); bg.addColorStop(1, '#0d1230'); ctx.fillStyle = bg; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    for (const y of [dy - 8, dy + dh + 2]) { ctx.fillStyle = GOLD; ctx.fillRect(0, y, OW, 6); ctx.fillStyle = '#b3261e'; ctx.fillRect(0, y + (y < dy ? -6 : 8), OW, 3); }
    if (plan.title) {
      const f = '84px "Uncial Antiqua"', ls = wrap(plan.title, f, OW - 120).slice(0, 2), z = Math.min(84, Math.floor(84 * (OW - 120) / Math.max(1, ...ls.map(l => width(l, f)))));
      goldTitle(ctx, ls, OW / 2, dy - 70 - (ls.length - 1) * z * 1.1, z, intro ? seg(t, .3, .9) : 1);
    }
    if (cue && a > 0) vellumSub(ctx, wrap(cue.text, 'italic 60px "IM Fell English"', OW - 180).slice(0, 4), OW / 2, dy + dh + 130, 60, a);
    if (outro && plan.outro) vellumSub(ctx, wrap(plan.outro, 'italic 62px "IM Fell English"', OW - 180).slice(0, 4), OW / 2, dy + dh + 130, 62, seg(t, tm.outroStart + .8, tm.outroStart + 1.4));
  }
  ctx.restore();
}

/** bunyi otomatis: lonceng jauh, kilau bintang, lampu diangkat, emas menyala, sentuhan, pita cahaya, plakat */
export function gildedCues(plan) {
  const S = plan.scenes ?? [], tm = giTiming(plan), out = [];
  if (plan.title) out.push({ t: .1, kind: 'shimmer', gain: .4 }, { t: .5, kind: 'ping', gain: .3 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = giSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = GI_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh-soft', gain: .2 });
    const hits = {
      leaf: [[.4, 'shimmer']], night: [[6.9, 'ping']], sunout: [[9.4, 'shimmer'], [10.6, 'drop']], lamp: [[11.8, 'ping']], girl: [[14.5, 'shimmer']],
      walk: [[17.2, 'ping'], [18.4, 'ping'], [19.6, 'ping']], behind: [[21.4, 'whoosh-soft'], [22.9, 'ping']], summit: [[24.6, 'riser']],
      touch: [[30.7, 'hit'], [30.75, 'shimmer']], burn: [[31.55, 'hit'], [32.2, 'whoosh']], spread: [[34.0, 'whoosh-soft'], [35.3, 'shimmer'], [36.8, 'shimmer']], whole: [[38.9, 'shimmer']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro || plan.title) { const at = v => tm.outroStart + (v - 40.8) / 1.5; out.push({ t: at(41.3), kind: 'paper', gain: .4 }, { t: at(42.0), kind: 'scribble', gain: .4 }, { t: at(42.9), kind: 'shimmer', gain: .6 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
