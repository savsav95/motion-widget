// @ts-nocheck
// Sutradara gaya "Lukisan Tinta" untuk Motion. Lukisan tinta Tiongkok di kertas xuan: tinta basah merembes, sapuan kering,
// gulungan panjang yang digeser, pendekar berjalan di atas sungai, cap merah — diadaptasi dari Lemo-Opuscar
// (styles/ink-wash/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { init, render, OVR } from './wrap';

export const IW_SHOTS: Record<string, [number, number]> = {
  drop: [0.4, 5.4],     // setetes tinta jatuh dan mekar di kertas kosong (awal, ide, keheningan)
  scroll: [5.6, 10.4],  // kamera menyusuri gulungan: gunung, tebing, pendekar dilukis (pengenalan, lanskap, tokoh)
  ready: [10.4, 14.4],  // pendekar berdiri tenang lalu jongkok dan melompat (bersiap, keputusan, berani)
  cross: [15.3, 21.3],  // melangkah ringan di atas air (perjalanan, proses, keahlian)
  rise: [21.3, 26.8],   // sungai bangkit menghadang, tergelincir, langit gelap (masalah, ancaman)
  draw: [27.0, 31.4],   // hening, mencabut pedang, air tertulis (konfrontasi, ketegangan)
  cut: [31.4, 35.0],    // tebasan memotong air, cipratan tinta (aksi besar, puncak)
  flow: [35.8, 40.4],   // air kembali menutup dan terus mengalir (tak bisa dilawan, menerima)
  bow: [40.4, 42.6],    // pendekar membungkuk hormat pada sungai (rendah hati, hormat, pelajaran)
};
export const IW_SHOT_IDS = Object.keys(IW_SHOTS);
// ruang kosong (liubai) tempat prasasti ditulis per shot: [x, y]
const SUBXY = { drop: [170, 200], scroll: [150, 120], ready: [170, 860], cross: [150, 250], rise: [1180, 170], draw: [140, 100], cut: [140, 100], flow: [140, 200], bow: [1180, 300] };
export interface InkSpec { shot: string; }
export function cleanInk(o: any): InkSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: IW_SHOTS[o.shot] ? o.shot : 'cross' }; }
export function iwSpec(sc) { return sc.ink || { shot: 'cross' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW, ls = 0) { const g = mctx(); g.font = font; g.letterSpacing = ls + 'px'; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function width(s, font, ls = 0) { const g = mctx(); g.font = font; g.letterSpacing = ls + 'px'; return g.measureText(s).width; }
// bagi teks jadi dua baris seimbang
function split2(s) { const w = s.split(' '); if (w.length < 2) return [s, '']; let best = 1, bd = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }

export function iwTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = IW_SHOTS[shot] || IW_SHOTS.cross; return clamp((b - a) / dur, .55, 1.6); }
const START = ['drop', 'ready', 'rise', 'draw', 'cut', 'bow'];
function offOf(shot, dur) { const [a, b] = IW_SHOTS[shot] || IW_SHOTS.cross; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = IW_SHOTS[shot] || IW_SHOTS.cross; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const PAPER = '#ece4d2', INK = '#151311', VERM = '#b23a2a';

/** render satu frame gaya Lukisan Tinta */
export function renderInk(ctx, plan, t, OW, OH) {
  const cv = init(), S = plan.scenes ?? [], tm = iwTiming(plan), vert = OH > OW;
  let vt = 16, intro = false, outro = false, shot = 'drop';
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(6.3, 2.0 + t * Math.max(1, 4.3 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(47.9, 42.6 + (t - tm.outroStart) * 1.15); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    shot = iwSpec(S[i]).shot; vt = vtOf(shot, lt, dur);
  }
  // teks dalam film (landskap saja)
  const T = (plan.title || '').toUpperCase(), O = plan.outro || '';
  if (!vert && T) { const [a, b] = split2(T); OVR.t1 = a; OVR.t2 = b; OVR.tsize = Math.min(50, Math.floor(50 * 640 / Math.max(1, width(a.length > b.length ? a : b, '600 50px "Cormorant SC"', 9)))); }
  else { OVR.t1 = ''; OVR.t2 = ''; }
  if (!vert && O) { const [a, b] = split2(O); OVR.o1 = a; OVR.o2 = b; OVR.osize = Math.min(58, Math.floor(58 * 760 / Math.max(1, width(a.length > b.length ? a : b, 'italic 500 58px "Cormorant Garamond"', 2)))); }
  else { OVR.o1 = ''; OVR.o2 = ''; }
  OVR.card = vert ? '' : (O || T).toUpperCase(); OVR.csize = Math.min(44, Math.floor(44 * 1700 / Math.max(1, width(OVR.card, '600 44px "Cormorant SC"', 14))));
  // subtitle = prasasti di ruang kosong lukisan
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .3);
    if (c) { cue = c; a = Math.min(clamp((t - c.start + .05) / .35), clamp((c.end + .3 - t) / .4)); }
  }
  let sub = null;
  if (cue && !vert) {
    const [x, y] = SUBXY[shot] || [150, 250], size = 46, maxW = (x > 900 ? 1880 - x : 760) - size;
    const ls = wrap(cue.text, `italic 500 ${size}px "Cormorant Garamond"`, maxW, 1).slice(0, 4);
    sub = { text: ls.join('\n'), x, y, size, a };
  }
  render(vt, sub);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) ctx.drawImage(cv, 0, 0, OW, OH);
  else {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    for (const [y0, dir] of [[dy, -1], [dy + dh, 1]]) { const gr = ctx.createLinearGradient(0, y0 - dir * 4, 0, y0 + dir * 60); gr.addColorStop(0, 'rgba(236,228,210,0)'); gr.addColorStop(1, PAPER); ctx.fillStyle = gr; ctx.fillRect(0, Math.min(y0 - dir * 4, y0 + dir * 60), OW, 64); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (T) {
      const f = '600 64px "Cormorant SC"', z = Math.min(64, Math.floor(64 * (OW - 160) / Math.max(1, width(T, f, 8))));
      ctx.font = `600 ${z}px "Cormorant SC"`; ctx.letterSpacing = '8px'; ctx.fillStyle = INK; ctx.fillText(T, OW / 2, dy - 90); ctx.letterSpacing = '0px';
      ctx.fillStyle = VERM; ctx.fillRect(OW / 2 - 14, dy - 62, 28, 28);
    }
    let txt = null, al = 1, big = false;
    if (outro) { txt = O; big = true; al = ss(seg(t, tm.outroStart + .4, tm.outroStart + 1.3)); }
    else if (cue) { txt = cue.text; al = a; }
    if (txt && al > 0) {
      const size = big ? 66 : 58, font = `italic 500 ${size}px "Cormorant Garamond"`, ls = wrap(txt, font, OW - 180).slice(0, 4);
      ctx.globalAlpha = al; ctx.font = font; ctx.fillStyle = INK;
      const y0 = dy + dh + 120;
      ls.forEach((l, i) => ctx.fillText(l, OW / 2, y0 + i * size * 1.25));
      ctx.fillStyle = VERM; ctx.fillRect(OW / 2 - 9, y0 - size - 34, 18, 18);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/** bunyi otomatis: tetes tinta, sapuan kuas, langkah, cipratan, tebasan, cap */
export function inkCues(plan) {
  const S = plan.scenes ?? [], tm = iwTiming(plan), out = [];
  if (plan.title) out.push({ t: .2, kind: 'drop', gain: .5 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = iwSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = IW_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh-soft', gain: .3 });
    const hits = { drop: [[0.9, 'drop']], scroll: [[8.8, 'scribble'], [9.4, 'scribble'], [10.0, 'scribble']], ready: [[14.15, 'whoosh']], cross: [[15.33, 'tick'], [16.67, 'tick'], [18.0, 'tick'], [19.33, 'tick'], [20.67, 'tick']], rise: [[21.3, 'splash'], [21.55, 'swipe']], draw: [[27.6, 'drop'], [28.0, 'shimmer'], [28.5, 'scribble'], [29.2, 'scribble']], cut: [[32.4, 'hit'], [32.45, 'splash']], flow: [[38.6, 'splash']], bow: [[40.9, 'paper']] }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) out.push({ t: tm.outroStart + Math.max(.2, (44.6 - 42.6) / 1.15), kind: 'hit', gain: .45 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
