// @ts-nocheck
// Sutradara gaya "Kartun 1930-an" untuk Motion. Kartun karet hitam-putih era 1930-an: tokoh benda hidup bertangan selang,
// semua bernapas mengikuti ketukan, bingkai film 4:3 bergoyang, goresan & debu seluloid, kartu pembawa acara, iris penutup.
// Diadaptasi dari Lemo-Opuscar (styles/rubber-hose/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { init, render, OVR } from './wrap';

const B = 5 / 3, bar = (b, beat = 1) => (b - 1) * B + (beat - 1) * B / 4;
export const RH_SHOTS: Record<string, [number, number]> = {
  wake: [bar(4), bar(6)],          // jam weker berdering, si cangkir bangun & menyeruput (pagi, bangun, rutinitas)
  bitter: [bar(6), bar(7)],        // close-up wajah: pahit! (kaget, tidak suka, masalah)
  spot: [bar(7), bar(8)],          // melihat gula, saling tatap, lalu lari (melihat peluang, tekad, mulai)
  chase: [bar(8), bar(10)],        // kejar-kejaran di sepanjang meja dapur (mengejar, berlomba, sibuk)
  toaster: [bar(10), bar(11)],     // pemanggang roti meloncat, gag lucu (rintangan, kejutan kecil)
  climb: [bar(11), bar(15)],       // memanjat piring seperti xilofon, meluncur, jatuh (usaha, naik, jatuh bangun)
  sink: [bar(15), bar(19)],        // pusaran wastafel, lengan karet memanjang menolong (bahaya, menolong, puncak)
  pat: [bar(19), bar(20)],         // diletakkan, ditepuk, lalu berbalik (kebaikan, merelakan)
  leave: [bar(20), bar(23, 1.5)],  // berjalan pergi, si gula ragu lalu melompat ikut (pilihan, membalas budi)
  dance: [bar(23, 1.5), bar(27)],  // manis! seluruh dapur menari (bahagia, berhasil, pesta)
};
export const RH_SHOT_IDS = Object.keys(RH_SHOTS);
export interface RubberSpec { shot: string; }
export function cleanRubber(o: any): RubberSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: RH_SHOTS[o.shot] ? o.shot : 'chase' }; }
export function rhSpec(sc) { return sc.rubber || { shot: 'chase' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function width(s, font) { const g = mctx(); g.font = font; return g.measureText(s).width; }
function split2(s) { const w = s.split(' '); if (w.length < 2) return [s, '']; let best = 1, bd = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }

export function rhTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 2.6, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = RH_SHOTS[shot] || RH_SHOTS.chase; return clamp((b - a) / dur, .55, 1.6); }
const START = ['wake', 'bitter', 'spot', 'toaster', 'sink', 'pat', 'leave', 'dance'];
function offOf(shot, dur) { const [a, b] = RH_SHOTS[shot] || RH_SHOTS.chase; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = RH_SHOTS[shot] || RH_SHOTS.chase; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

let lastShot = null;
/** render satu frame gaya Kartun 1930-an */
export function renderRubber(ctx, plan, t, OW, OH) {
  const cv = init(), S = plan.scenes ?? [], tm = rhTiming(plan), vert = OH > OW;
  let vt = 14, intro = false, outro = false, shot = 'title';
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(6.6, 2.4 + t * Math.max(1, 4.2 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; shot = 'end'; vt = Math.min(49.9, 45.9 + (t - tm.outroStart) * 1.1); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    shot = rhSpec(S[i]).shot + i; vt = vtOf(rhSpec(S[i]).shot, lt, dur);
    if (shot.startsWith('sink')) OVR.subTop = true; else OVR.subTop = false;
  }
  const cut = shot !== lastShot; lastShot = shot;
  // judul di kartu
  const T = plan.title || '';
  if (T) { const one = width(T, '132px Shrikhand') <= 900; const [a, b] = one ? [T, ''] : split2(T); OVR.t1 = a; OVR.t2 = b;
    OVR.tsize = Math.min(132, Math.floor(132 * 900 / Math.max(1, width(a.length >= b.length ? a : b, '132px Shrikhand')))); }
  OVR.tag = '';
  const O = plan.outro || '';
  if (O) { let z = 44, ls = wrap(O, `${z}px Limelight`, 860); while (ls.length > 2 && z > 28) { z -= 4; ls = wrap(O, `${z}px Limelight`, 860); } OVR.end = ls.slice(0, 2); OVR.endSize = z; } else OVR.end = '';
  // keterangan = kartu pembawa acara
  OVR.sub = null;
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .15);
    if (c) { cue = c; a = Math.min(seg(t, c.start - .05, c.start + .1), 1 - seg(t, c.end, c.end + .15)); }
  }
  if (cue && !vert) OVR.sub = { lines: wrap(cue.text, '46px "IM Fell English SC"', 1080).slice(0, 3), size: 46, a };
  render(vt, cut);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, OW, OH); ctx.drawImage(cv, 0, 0, OW, OH); }
  else {
    ctx.fillStyle = '#0c0b0a'; ctx.fillRect(0, 0, OW, OH);
    const sw = 1180, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (T) {
      const z = Math.min(92, Math.floor(92 * (OW - 140) / Math.max(1, width(T, '92px Shrikhand'))));
      ctx.font = `${z}px Shrikhand`; ctx.lineJoin = 'round';
      ctx.fillStyle = '#000'; ctx.strokeStyle = '#000'; ctx.lineWidth = z * .16; ctx.strokeText(T, OW / 2 + 5, dy - 85 + 6); ctx.fillText(T, OW / 2 + 5, dy - 85 + 6);
      ctx.strokeStyle = '#F4F1EA'; ctx.lineWidth = 3; ctx.fillStyle = '#F4F1EA'; ctx.fillText(T, OW / 2, dy - 85);
    }
    let txt = null, al = 1;
    if (outro) { txt = O; al = seg(t, tm.outroStart + .4, tm.outroStart + .9); }
    else if (cue) { txt = cue.text; al = a; }
    if (txt && al > 0) {
      const size = 50, font = `${size}px "IM Fell English SC"`, ls = wrap(txt, font, OW - 200).slice(0, 4), lh = size * 1.25;
      ctx.font = font; const w = Math.max(...ls.map(l => ctx.measureText(l).width)) + 90, h = 50 + ls.length * lh, y0 = dy + dh + 60;
      ctx.globalAlpha = al; ctx.fillStyle = '#F4F1EA'; ctx.beginPath(); ctx.roundRect(OW / 2 - w / 2, y0, w, h, 14); ctx.fill();
      ctx.strokeStyle = '#0c0b0a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(OW / 2 - w / 2 + 9, y0 + 9, w - 18, h - 18, 10); ctx.stroke();
      ctx.fillStyle = '#0c0b0a'; ctx.textBaseline = 'middle'; ls.forEach((l, i) => ctx.fillText(l, OW / 2, y0 + 25 + lh * (i + .5) + 3));
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/** bunyi otomatis: weker, "wah-wah", lari, ding, xilofon, pusaran, pop, pesta */
export function rubberCues(plan) {
  const S = plan.scenes ?? [], tm = rhTiming(plan), out = [];
  if (plan.title) out.push({ t: .2, kind: 'pop', gain: .5 }, { t: Math.max(.4, tm.introEnd - .5), kind: 'whoosh-soft', gain: .4 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = rhSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = RH_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'swipe', gain: .3 });
    const hits = { wake: [[bar(4), 'notification'], [bar(5, 3), 'pop']], bitter: [[bar(6, 2), 'warning']], spot: [[bar(7, 3), 'pop'], [bar(8) - .05, 'whoosh']], chase: [[bar(8, 3), 'whoosh'], [bar(9, 3), 'whoosh']], toaster: [[bar(10, 3), 'ping']], climb: [[bar(11, 2), 'tick'], [bar(12, 2), 'tick'], [bar(13, 3), 'whoosh'], [bar(14), 'hit']], sink: [[bar(15), 'splash'], [bar(17), 'riser'], [bar(18, 3), 'pop']], pat: [[bar(19, 3.5), 'tick']], leave: [[bar(22, 4.5), 'whoosh-soft'], [bar(23), 'drop']], dance: [[bar(23, 3), 'ping'], [bar(24), 'shimmer']] }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .55 }); }
  });
  if (plan.outro) out.push({ t: tm.outroStart + .1, kind: 'pop', gain: .45 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
