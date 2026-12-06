// @ts-nocheck
// Sutradara gaya "Lukisan Cat Tebal" untuk Motion. Lukisan minyak impasto dengan pisau palet: goresan tebal bertekstur
// yang tersorot cahaya, dunia kelabu di bawah hujan yang berubah warna sedikit demi sedikit (payung merah pertama, lalu seluruh alun-alun).
// Diadaptasi dari Lemo-Opuscar (styles/impasto/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { render, OVR } from './film';
import { POPS } from './timeline';

export const IM_SHOTS: Record<string, [number, number]> = {
  cello: [0.3, 2.6],     // dekat: busur menggesek cello, satu pita nada kuning di dunia kelabu (awal, musik, satu harapan kecil)
  square: [2.7, 7.1],    // alun-alun kelabu diguyur hujan, orang bergegas (latar, kota sibuk, kesepian di keramaian)
  alone: [7.2, 10.1],    // pemain cello di bawah lengkung, orang lalu-lalang tak berhenti (diabaikan, tak dianggap)
  giveup: [9.9, 12.15],  // ia berhenti bermain dan menunduk, hening (menyerah, putus asa, sedih)
  splash: [12.2, 15.0],  // sepatu kecil mendarat di genangan, kamera naik ke gadis kecil (kedatangan, sesuatu berubah)
  umbrella: [14.7, 16.6],// payung merah terbuka: warna pertama (kejutan, harapan, satu tindakan kecil)
  lookup: [16.7, 19.35], // ia mengangkat wajah lalu bermain lagi, warna mengalir dari cello (bangkit, semangat kembali)
  street: [19.4, 23.45], // payung-payung berubah warna satu per satu mengikuti irama (menular, satu per satu ikut)
  dance: [23.5, 31.2],   // dari atas: payung berdansa melingkar membentuk mandala warna (kebersamaan, harmoni, gotong royong)
  chord: [31.7, 35.7],   // seluruh alun-alun penuh warna, hujan berhenti, matahari (kemenangan, akhir bahagia)
};
export const IM_SHOT_IDS = Object.keys(IM_SHOTS);
export interface ImpastoSpec { shot: string; }
export function cleanImpasto(o: any): ImpastoSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: IM_SHOTS[o.shot] ? o.shot : 'square' }; }
export function imSpec(sc) { return sc.impasto || { shot: 'square' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

export function imTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = IM_SHOTS[shot] || IM_SHOTS.square; return clamp((b - a) / dur, .55, 1.6); }
const START = ['cello', 'square', 'alone', 'giveup', 'splash', 'umbrella', 'lookup', 'street', 'chord'];
function offOf(shot, dur) { const [a, b] = IM_SHOTS[shot] || IM_SHOTS.square; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = IM_SHOTS[shot] || IM_SHOTS.square; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const CREAM = '#f6ead0', GOLD = '#f2c879';
function subText(ctx, lines, cx, y0, size, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.font = `italic 600 ${size}px "Cormorant Garamond"`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(10,8,20,.75)'; ctx.shadowBlur = size * .35;
  lines.forEach((l, i) => { const y = y0 + i * size * 1.12; ctx.strokeStyle = 'rgba(22,18,34,.85)'; ctx.lineWidth = size * .16; ctx.strokeText(l, cx, y); });
  ctx.shadowBlur = 0; ctx.fillStyle = CREAM; lines.forEach((l, i) => ctx.fillText(l, cx, y0 + i * size * 1.12));
  ctx.restore();
}
/** render satu frame gaya Lukisan Cat Tebal */
export function renderImpasto(ctx, plan, t, OW, OH) {
  const S = plan.scenes ?? [], tm = imTiming(plan), vert = OH > OW;
  let vt = 4, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(5.5, 2.75 + t * Math.max(1, 2.75 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(39.5, 35.6 + (t - tm.outroStart) * 1.1); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(imSpec(S[i]).shot, lt, dur);
  }
  OVR.title = plan.title || ''; OVR.showTitle = intro; OVR.vert = vert;
  OVR.end = plan.outro ? wrap(plan.outro, 'italic 600 120px "Cormorant Garamond"', vert ? 1000 : 1500).slice(0, 3) : [];
  const cv = render(vt);
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .1 && t < q.end + .15);
    if (c) { cue = c; a = Math.min(seg(t, c.start - .1, c.start + .2), 1 - seg(t, c.end - .05, c.end + .15)); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    ctx.drawImage(cv, 0, 0, OW, OH);
    if (cue && a > 0) { const k = OW / 1920, ls = wrap(cue.text, 'italic 600 66px "Cormorant Garamond"', 1500).slice(0, 2); ctx.scale(k, k); subText(ctx, ls, 960, 1080 - 60 - (ls.length - 1) * 74, 66, a); }
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, OH); bg.addColorStop(0, '#1e2440'); bg.addColorStop(1, '#14182c'); ctx.fillStyle = bg; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    if (plan.title && !intro && !outro) {
      const ls = wrap(plan.title, 'italic 600 96px "Cormorant Garamond"', OW - 140).slice(0, 2), z = 96;
      ctx.font = `italic 600 ${z}px "Cormorant Garamond"`; ctx.textAlign = 'center'; ctx.fillStyle = GOLD;
      ls.forEach((l, i) => ctx.fillText(l, OW / 2, dy - 70 - (ls.length - 1 - i) * z * 1.05));
    }
    if (cue && a > 0) subText(ctx, wrap(cue.text, 'italic 600 68px "Cormorant Garamond"', OW - 140).slice(0, 4), OW / 2, dy + dh + 130, 68, a);
  }
  ctx.restore();
}

/** bunyi otomatis: gesekan pisau palet, hujan, cipratan genangan, payung terbuka, dentang akhir */
export function impastoCues(plan) {
  const S = plan.scenes ?? [], tm = imTiming(plan), out = [];
  if (plan.title) { const at = v => (v - 2.75) / Math.max(1, 2.75 / tm.introEnd); out.push({ t: .1, kind: 'whoosh-soft', gain: .35 }, { t: Math.max(.3, at(3.4)), kind: 'swipe', gain: .5 }); }
  const pops = POPS.map(p => [p.t, 'pop']);
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = imSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = IM_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'swipe', gain: .22 });
    const hits = {
      cello: [[.45, 'shimmer']], square: [[3.0, 'whoosh-soft']], alone: [[7.6, 'whoosh-soft'], [9.1, 'whoosh-soft']], giveup: [[10.15, 'tick'], [11.15, 'drop']],
      splash: [[12.4, 'splash']], umbrella: [[15.3, 'pop'], [15.34, 'shimmer']], lookup: [[18.03, 'riser']], street: pops,
      dance: [[23.6, 'whoosh-soft'], [26.2, 'shimmer'], [28.9, 'shimmer']], chord: [[31.72, 'hit'], [31.8, 'shimmer']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) { const at = v => tm.outroStart + (v - 35.6) / 1.1; out.push({ t: at(35.8), kind: 'swipe', gain: .5 }, { t: at(36.6), kind: 'shimmer', gain: .4 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
