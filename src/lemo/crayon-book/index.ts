// @ts-nocheck
// Sutradara gaya "Buku Krayon" untuk Motion. Buku cerita anak bergambar krayon: garis krayon bergetar, warna lilin menempel
// di serat kertas, cat air biru menyapu & memunculkan bintang dari krayon putih, lalu kamera mundur ke buku di meja dan halaman dibalik.
// Diadaptasi dari Lemo-Opuscar (styles/crayon-book/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { init, render, OVR } from './wrap';

export const CB_SHOTS: Record<string, [number, number]> = {
  draw: [0.3, 5.3],     // halaman kosong digambar krayon: rumah, bukit, bulan (awal cerita, "pada suatu malam")
  awake: [5.3, 7.5],    // bulan membuka mata lebar, tak bisa tidur (masalah kecil, gelisah)
  toss: [7.5, 10.0],    // bulan berguling ke kiri-kanan (gelisah, bingung)
  sheep: [10.0, 15.0],  // menghitung domba yang melompat, gagal tidur (mencoba, gagal lucu)
  girl: [15.0, 19.8],   // anak di jendela ikut terjaga lalu melambai (teman, ada yang peduli)
  ladder: [19.8, 24.3], // tangga menggambar dirinya, anak memanjat ke atap (usaha, berani, naik)
  sing: [24.3, 30.0],   // anak duduk di atap bernyanyi, cat air mulai menyapu (menghibur, lagu, kasih sayang)
  stars: [30.0, 37.4],  // cat air memunculkan ratusan bintang tersembunyi (keajaiban, terungkap, indah)
  sleep: [37.4, 45.0],  // bulan menguap, diselimuti, semua tertidur (tenang, damai, akhir bahagia)
};
export const CB_SHOT_IDS = Object.keys(CB_SHOTS);
export interface CrayonSpec { shot: string; }
export function cleanCrayon(o: any): CrayonSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: CB_SHOTS[o.shot] ? o.shot : 'girl' }; }
export function cbSpec(sc) { return sc.crayon || { shot: 'girl' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function width(s, font) { const g = mctx(); g.font = font; return g.measureText(s).width; }
function split2(s) { const w = s.split(' '); if (w.length < 2) return [s, '']; let best = 1, bd = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }

export function cbTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 2.8, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = CB_SHOTS[shot] || CB_SHOTS.girl; return clamp((b - a) / dur, .55, 1.6); }
const START = ['awake', 'toss', 'sheep', 'ladder', 'sing'];
function offOf(shot, dur) { const [a, b] = CB_SHOTS[shot] || CB_SHOTS.girl; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = CB_SHOTS[shot] || CB_SHOTS.girl; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const PAPER = '#f3ecdc', INK = '#2d3263';
/** render satu frame gaya Buku Krayon */
export function renderCrayon(ctx, plan, t, OW, OH) {
  const cv = init(), S = plan.scenes ?? [], tm = cbTiming(plan), vert = OH > OW;
  let vt = 16, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(5.2, 1.2 + t * Math.max(1, 4.0 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(51.9, 46.0 + (t - tm.outroStart) * 1.9); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(cbSpec(S[i]).shot, lt, dur);
  }
  const T = plan.title || '', O = plan.outro || '';
  if (T && !vert) { const one = width(T, '700 140px Gaegu') <= 1300; const [a, b] = one ? [T, ''] : split2(T); OVR.t1 = a; OVR.t2 = b;
    OVR.tsize = Math.min(140, Math.floor(140 * 1300 / Math.max(1, width(a.length >= b.length ? a : b, '700 140px Gaegu')))); }
  else { OVR.t1 = ''; OVR.t2 = ''; }
  OVR.left = T ? wrap(T, '400 92px "Patrick Hand"', 1500).slice(0, 3) : [];
  OVR.end2 = O;
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .1 && t < q.end);
    if (c) { cue = c; a = Math.min(seg(t, c.start - .1, c.start + .25), 1 - seg(t, c.end, c.end + .2)); }
  }
  OVR.sub = cue && !vert ? { lines: wrap(cue.text, '400 54px "Patrick Hand"', 1500).slice(0, 2), rv: seg(t, cue.start - .1, cue.start + .45) * (t > cue.end ? 0 : 1) } : null;
  render(vt);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) ctx.drawImage(cv, 0, 0, OW, OH);
  else {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2 + (outro ? 210 * (vt < 48.8 ? 0 : Math.min(1, (vt - 48.8) / 1.4)) : 0)), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = INK;
    if (T) { const z = Math.min(100, Math.floor(100 * (OW - 140) / Math.max(1, width(T, '700 100px Gaegu')))); ctx.font = `700 ${z}px Gaegu`; ctx.fillText(T, OW / 2, dy - 80); }
    let txt = null, al = 1;
    if (outro) { txt = O; al = seg(t, tm.outroStart + .3, tm.outroStart + .9); }
    else if (cue) { txt = cue.text; al = a; }
    if (txt && al > 0) {
      const size = 62, font = `400 ${size}px "Patrick Hand"`, ls = wrap(txt, font, OW - 160).slice(0, 4);
      ctx.globalAlpha = al; ctx.font = font; ctx.fillStyle = INK;
      ls.forEach((l, i) => ctx.fillText(l, OW / 2, dy + dh + 120 + i * size * 1.2));
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/** bunyi otomatis: goresan krayon, domba, tangga, sapuan kuas, kilau bintang, halaman dibalik */
export function crayonCues(plan) {
  const S = plan.scenes ?? [], tm = cbTiming(plan), out = [];
  if (plan.title) out.push({ t: .2, kind: 'scribble', gain: .5 }, { t: Math.max(.5, tm.introEnd - 1), kind: 'scribble', gain: .4 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = cbSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = CB_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh-soft', gain: .25 });
    const hits = { draw: [[0.3, 'scribble'], [1.67, 'pop'], [2.6, 'scribble']], toss: [[7.5, 'swipe'], [9.17, 'swipe']], sheep: [[10.75, 'pop'], [11.58, 'pop'], [12.42, 'pop'], [13.25, 'pop'], [14.3, 'tick']], girl: [[18.33, 'ping']], ladder: [[20.3, 'tick'], [21.2, 'tick'], [22.1, 'tick'], [23.0, 'tick']], sing: [[27.6, 'shimmer']], stars: [[30.5, 'shimmer'], [33.5, 'ping']], sleep: [[38.3, 'whoosh-soft'], [40.0, 'paper']] }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) out.push({ t: tm.outroStart + (47.6 - 46) / 1.9, kind: 'paper', gain: .5 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
