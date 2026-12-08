// @ts-nocheck
// Sutradara gaya "Cukil Kayu" untuk Motion. Cetakan cukil kayu hitam-putih: gambar diukir pisau garis demi garis, balok ditinta
// dan dicetak (terbalik → benar), salju = tusukan pisau, satu pelat warna tembaga untuk hal yang paling penting.
// Diadaptasi dari Lemo-Opuscar (styles/woodcut/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { init, render, OVR } from './film';

export const WC_SHOTS: Record<string, [number, number]> = {
  carve: [0.9, 6.9],     // pisau mengukir garis cakrawala, lembah & desa muncul goresan demi goresan (awal, mencipta, kerja sabar)
  print: [7.0, 9.0],     // balok ditinta, kertas ditekan & diangkat: gambar terbalik jadi benar (hasil, terungkap)
  village: [9.0, 15.0],  // desa bersalju, kamera mendekat ke menara tanpa lonceng (latar, masa sulit, ada yang kurang)
  hands: [15.0, 19.0],   // tangan pengrajin mengikir & membentuk cetakan (kerja keras, keahlian)
  gifts: [19.0, 22.5],   // tiap rumah memberikan logamnya: panci, kunci, cincin, sendok (gotong royong, sumbangan)
  furnace: [23.0, 26.8], // tungku menyala, logam cair dituang, cahaya tembaga (proses, usaha, panas)
  fail: [26.8, 29.6],    // cetakan dipecah: lonceng retak (gagal, kecewa)
  silence: [29.7, 32.3], // hening setelah gagal (sedih, merenung)
  sacrifice: [32.3, 36.3], // anak menyerahkan kompas berharganya (pengorbanan, memberi yang paling berharga)
  pour: [36.4, 43.0],    // tuangan kedua, cahaya tembaga membanjiri layar (usaha kedua, puncak, harapan)
  ring: [47.33, 53.4],   // lonceng berdentang, gema melingkar, salju berhenti (berhasil, keajaiban, damai)
};
export const WC_SHOT_IDS = Object.keys(WC_SHOTS);
export interface WoodcutSpec { shot: string; }
export function cleanWoodcut(o: any): WoodcutSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: WC_SHOTS[o.shot] ? o.shot : 'village' }; }
export function wcSpec(sc) { return sc.woodcut || { shot: 'village' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function fit(s, font, px, maxW) { const g = mctx(); let z = px; g.font = font.replace('{s}', z); while (g.measureText(s).width > maxW && z > 28) { z -= 4; g.font = font.replace('{s}', z); } return z; }

export function wcTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 2.6, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = WC_SHOTS[shot] || WC_SHOTS.village; return clamp((b - a) / dur, .55, 1.6); }
const START = ['carve', 'print', 'fail', 'sacrifice', 'ring'];
function offOf(shot, dur) { const [a, b] = WC_SHOTS[shot] || WC_SHOTS.village; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = WC_SHOTS[shot] || WC_SHOTS.village; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

let CV = null, CX = null;
const PAPER = '#efe8da', INK = '#141210', COPPER = '#c0642c';

/** render satu frame gaya Cukil Kayu */
export function renderWoodcut(ctx, plan, t, OW, OH) {
  init();
  if (!CV) { CV = document.createElement('canvas'); CV.width = 1920; CV.height = 1080; CX = CV.getContext('2d'); }
  const S = plan.scenes ?? [], tm = wcTiming(plan), vert = OH > OW;
  let vt = 12, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(6.95, 2.6 + t * Math.max(1, 4.35 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(58.4, 54.4 + (t - tm.outroStart) * 1.2); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(wcSpec(S[i]).shot, lt, dur);
  }
  OVR.title = vert ? '' : (plan.title || '').toUpperCase();
  OVR.end1 = (plan.title || '').toUpperCase(); OVR.end2 = vert ? '' : (plan.outro || '');
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .2);
    if (c) { cue = c; a = Math.min(seg(t, c.start - .05, c.start + .1), 1 - seg(t, c.end + .05, c.end + .2)); }
  }
  OVR.cap = cue && !vert ? { text: cue.text, a } : null;
  render(CX, vt);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) ctx.drawImage(CV, 0, 0, OW, OH);
  else {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, OW, OH);
    const sw = 1100, sx = Math.round((1920 - sw) / 2), sy = 36, sh = 912, dy = Math.round(OH * .2), dh = Math.round(OW * sh / sw);
    ctx.drawImage(CV, sx, sy, sw, sh, 0, dy, OW, dh);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK;
    const T = (plan.title || '').toUpperCase();
    if (T) { const z = fit(T, '400 {s}px "IM Fell English SC"', 76, OW - 140); ctx.font = `400 ${z}px "IM Fell English SC"`; ctx.fillText(T, OW / 2, dy - 110);
      ctx.fillRect(OW * .3, dy - 62, OW * .4, 4); }
    let txt = null, al = 1, big = false;
    if (outro) { txt = plan.outro || ''; big = true; al = ss(seg(t, tm.outroStart + .5, tm.outroStart + 1.2)); }
    else if (cue) { txt = cue.text; al = a; }
    if (txt && al > 0) {
      const size = big ? 64 : 54, font = `${big ? 'italic ' : ''}400 ${size}px "IM Fell English"`, ls = wrap(txt, font, OW - 160).slice(0, 4);
      ctx.globalAlpha = al; ctx.font = font; ctx.fillStyle = big ? INK : INK;
      ls.forEach((l, i) => ctx.fillText(l, OW / 2, dy + dh + 110 + i * size * 1.2));
      if (big) { ctx.fillStyle = COPPER; ctx.fillRect(OW / 2 - 60, dy + dh + 50, 120, 6); }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/** bunyi otomatis: pisau mengukir, kertas, logam, retak, lonceng */
export function woodcutCues(plan) {
  const S = plan.scenes ?? [], tm = wcTiming(plan), out = [];
  if (plan.title) out.push({ t: .3, kind: 'scribble', gain: .45 }, { t: Math.max(.5, tm.introEnd - 1.0), kind: 'scribble', gain: .4 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = wcSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = WC_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'paper', gain: .35 });
    const hits = { carve: [[1.0, 'scribble'], [3.0, 'scribble'], [5.0, 'scribble']], print: [[7.6667, 'paper'], [8.5, 'paper']], village: [[12.6, 'tick']], hands: [[15.6, 'scribble'], [17.6, 'scribble']], gifts: [[19.0, 'drop'], [20.0, 'tick'], [21.0, 'tick'], [21.5, 'ping'], [22.0, 'tick']], furnace: [[24.3333, 'riser'], [25.6667, 'splash']], fail: [[27.0, 'hit'], [28.3333, 'drop']], sacrifice: [[32.3333, 'tick'], [35.5, 'drop']], pour: [[37.6667, 'whoosh'], [39.0, 'splash'], [39.3333, 'shimmer']], ring: [[47.3333, 'ping'], [48.0, 'ping'], [48.9, 'shimmer']] }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) out.push({ t: tm.outroStart, kind: 'paper', gain: .4 }, { t: tm.outroStart + .6 / 1.2, kind: 'scribble', gain: .4 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
