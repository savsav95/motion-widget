// @ts-nocheck
// Sutradara gaya "Film Goresan" untuk Motion. Semua gambar digores jarum di emulsi film hitam: garis cahaya krem, pewarna
// transparan biru/merah/kuning, arsiran sebagai cahaya, digambar ulang 15 kali per detik sehingga garisnya bergetar hidup.
// Diadaptasi dari Lemo-Opuscar (styles/scratch-film/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { film, OVR } from './film';

export const SF_SHOTS: Record<string, [number, number]> = {
  horizon: [0.2, 5.5],   // cakrawala digores, matahari tenggelam, kamera turun ke kedalaman 500 m (awal, masuk lebih dalam, malam)
  spark: [5.6, 9.95],    // satu titik cahaya, ikan kecil digores muncul, berkedip (lahir, ide muncul, tokoh diperkenalkan)
  climb: [10.0, 14.25],  // ikan berenang naik melewati salju laut, kedalaman berkurang (naik, berjuang, perjalanan)
  below: [14.3, 18.8],   // dilihat dari bawah: ikan siluet hitam di depan cahaya (sendirian, rapuh, terlihat jelas)
  hunter: [18.9, 23.25], // kamera turun ke pemangsa merah bertaring, rahang membuka (ancaman, bahaya mengintai)
  lights: [23.3, 30.95], // layar terbelah: lampu perut menyala satu per satu, siluet hilang (strategi, menyamar, solusi cerdik)
  bite: [31.0, 32.35],   // pemangsa menerkam dan hanya menggigit kosong (lolos, nyaris, selamat)
  surface: [32.4, 36.45],// permukaan laut, bulan, ikan menyambar plankton (sampai di atas, hadiah, berhasil)
  school: [36.5, 45.5],  // kamera mundur: satu ikan menjadi ribuan cahaya di seluruh samudra (gambaran besar, ternyata banyak, bersama)
  dawn: [45.6, 48.0],    // fajar digores di cakrawala, semua cahaya turun dan padam (pagi, siklus berulang, akhir)
};
export const SF_SHOT_IDS = Object.keys(SF_SHOTS);
export interface ScratchSpec { shot: string; }
export function cleanScratch(o: any): ScratchSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: SF_SHOTS[o.shot] ? o.shot : 'climb' }; }
export function sfSpec(sc) { return sc.scratch || { shot: 'climb' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

export function sfTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = SF_SHOTS[shot] || SF_SHOTS.climb; return clamp((b - a) / dur, .55, 1.6); }
const START = ['horizon', 'spark', 'climb', 'below', 'hunter', 'lights', 'bite', 'surface', 'school', 'dawn'];
function offOf(shot, dur) { const [a, b] = SF_SHOTS[shot] || SF_SHOTS.climb; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = SF_SHOTS[shot] || SF_SHOTS.climb; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

/** render satu frame gaya Film Goresan */
export function renderScratch(ctx, plan, t, OW, OH) {
  const F = film(), S = plan.scenes ?? [], tm = sfTiming(plan), vert = OH > OW;
  let vt = 12, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(5.4, .2 + t * Math.max(1, 3.2 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(51.9, 47.6 + (t - tm.outroStart) * 1.1); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(sfSpec(S[i]).shot, lt, dur);
  }
  const T = (plan.title || '').toUpperCase();
  OVR.vert = vert;
  OVR.title = T ? wrap(T, '800 84px Jost', vert ? 1040 : 1100).slice(0, 3) : [];
  OVR.end = plan.outro ? wrap(plan.outro, '600 38px Jost', vert ? 1040 : 940).slice(0, 3) : [];
  const cv = F.render(vt, intro ? t + .05 : -1);
  let cue = null, p = 0, out = 1;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .15);
    if (c) { cue = c; p = clamp(1 - Math.pow(1 - seg(t, c.start - .05, c.start + .3), 3)); out = 1 - seg(t, c.end - .03, c.end + .15); }
  }
  const dn = Math.floor(t * 15);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    ctx.drawImage(cv, 0, 0, OW, OH);
    if (cue) { const k = OW / 1920; ctx.scale(k, k); const ls = wrap(cue.text, '600 42px Jost', 1450).slice(0, 2); F.subCut(ctx, ls, 96, 1080 - 76 - ls.length * 56, 42, p, out, dn); }
  } else {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    // tepi gambar dilebur ke hitam
    for (const [y0, y1] of [[dy, dy + 60], [dy + dh, dy + dh - 60]]) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, Math.min(y0, y1), OW, 60); }
    if (T && !intro && !outro) { const ls = wrap(T, '800 80px Jost', OW - 140).slice(0, 2); ls.forEach((l, i) => { const im = F.txtImg(l, { f: 'Jost', w: 800 }, 80, '#fff4dc', { hatch: true }); ctx.drawImage(im, 60, dy - 70 - (ls.length - i) * 92); }); }
    if (cue) F.subCut(ctx, wrap(cue.text, '600 54px Jost', OW - 160).slice(0, 4), 80, dy + dh + 60, 54, p, out, dn);
  }
  ctx.restore();
}

/** bunyi otomatis: goresan jarum, desir kamera, kedip, rahang, lampu menyala satu per satu */
export function scratchCues(plan) {
  const S = plan.scenes ?? [], tm = sfTiming(plan), out = [];
  if (plan.title) out.push({ t: .1, kind: 'scribble', gain: .5 }, { t: .5, kind: 'scribble', gain: .4 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = sfSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = SF_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'scribble', gain: .25 });
    const hits = {
      horizon: [[0.3, 'scribble'], [4.85, 'whoosh']], spark: [[5.95, 'scribble'], [7.0, 'scribble'], [9.45, 'pop']], climb: [[10.95, 'swipe'], [11.95, 'swipe'], [13.15, 'swipe']],
      below: [[14.4, 'whoosh-soft']], hunter: [[18.9, 'whoosh'], [20.6, 'ping'], [22.0, 'riser']], lights: [[23.3, 'scribble'], [23.85, 'tick'], [24.35, 'tick'], [24.85, 'tick'], [25.35, 'tick'], [25.85, 'tick'], [26.35, 'tick']],
      bite: [[31.45, 'hit']], surface: [[32.5, 'shimmer'], [35.0, 'pop']], school: [[36.6, 'riser'], [41.0, 'shimmer']], dawn: [[45.75, 'scribble'], [46.3, 'whoosh-soft']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) { const at = v => tm.outroStart + (v - 47.6) / 1.1; out.push({ t: at(48.0), kind: 'scribble', gain: .6 }, { t: at(48.5), kind: 'scribble', gain: .4 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
