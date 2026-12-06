// @ts-nocheck
// Sutradara gaya "Penjelasan Orang Lidi" untuk Motion. Tokoh lidi bergaris rata di kertas polos, satu warna aksen merah;
// gerak pegas (antisipasi, follow-through), tangan saling menggenggam menjadi rantai, rantai jadi cincin, grafik, lalu bola dunia.
// Diadaptasi dari Lemo-Opuscar (styles/stick-explainer/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { film, OVR } from './film';

export const SE_SHOTS: Record<string, [number, number]> = {
  hook: [1.6, 6.0],     // garis tergambar, "kamu" dan "orang asing" di dua ujung, lima orang muncul dan berpegangan (menghubungkan, langkah demi langkah)
  lift: [5.8, 9.6],     // aliran merah berjalan dari kamu ke orang asing, semua mengangkat tangan (terhubung, berhasil bersama)
  chains: [9.65, 15.0], // kamera mundur: empat rantai orang, surat berpindah dari tangan ke tangan (banyak jalur, estafet, mencoba)
  breaks: [15.0, 22.7], // tiga rantai melepas tangan dan surat jatuh, satu rantai sampai (gagal sebagian, hanya sedikit yang berhasil)
  rings: [22.8, 30.8],  // semua memudar, cincin orang terbentuk di sekelilingmu (lingkaran pertemanan, jaringan tumbuh)
  grow: [30.8, 37.1],   // cincin demi cincin makin besar, kamera terus mundur (pertumbuhan berlipat, skala sangat besar)
  dive: [37.15, 38.6],  // kamera menyelam menembus kepala merah (masuk lebih dalam, fokus pada satu hal)
  bars: [38.6, 44.3],   // tiga rantai makin pendek seperti grafik batang (perbandingan, makin singkat, makin efisien)
  globe: [44.3, 47.0],  // rantai melengkung jadi bola dunia, orang tumbuh di kedua sisi sampai lingkaran tertutup (seluruh dunia, menyatu)
};
export const SE_SHOT_IDS = Object.keys(SE_SHOTS);
export interface StickExSpec { shot: string; }
export function cleanStickEx(o: any): StickExSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: SE_SHOTS[o.shot] ? o.shot : 'hook' }; }
export function seSpec(sc) { return sc.stickx || { shot: 'hook' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

export function seTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = SE_SHOTS[shot] || SE_SHOTS.hook; return clamp((b - a) / dur, .55, 1.6); }
const START = ['hook', 'chains', 'breaks', 'rings', 'grow', 'dive', 'bars', 'globe'];
function offOf(shot, dur) { const [a, b] = SE_SHOTS[shot] || SE_SHOTS.hook; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = SE_SHOTS[shot] || SE_SHOTS.hook; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const INK = '#24242C', SIG = '#EB4A2A', PAPER = '#F3F0EA', MUTE = '#9C978C';
function subs(ctx, lines, x, y, size, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = SIG; ctx.fillRect(x - 22, y - size * .95, 5, lines.length * size * 1.28 + size * .1);
  ctx.font = `500 ${size}px Jost`; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * size * 1.28)); ctx.restore();
}
/** render satu frame gaya Penjelasan Orang Lidi */
export function renderStickEx(ctx, plan, t, OW, OH) {
  const F = film(), S = plan.scenes ?? [], tm = seTiming(plan), vert = OH > OW;
  let vt = 4, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(1.9, .3 + t * Math.max(1, 1.6 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(51.8, 46.9 + (t - tm.outroStart) * 1.2); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(seSpec(S[i]).shot, lt, dur);
  }
  const T = plan.title || '';
  OVR.title = outro ? wrap(T, '600 92px Jost', 760).slice(0, 3) : intro && !vert ? wrap(T, '600 84px Jost', 1500).slice(0, 3) : [];
  OVR.end = plan.outro ? wrap(plan.outro, '600 32px Jost', 1100).slice(0, 3) : [];
  const cv = F.render(vt);
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .1 && t < q.end + .12);
    if (c) { cue = c; a = Math.min(seg(t, c.start - .1, c.start + .1), 1 - seg(t, c.end, c.end + .12)); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    ctx.drawImage(cv, 0, 0, OW, OH);
    if (cue && a > 0) { const k = OW / 1920; ctx.scale(k, k); const ls = wrap(cue.text, '500 44px Jost', 1300).slice(0, 2); subs(ctx, ls, 146, 1080 - 58 - (ls.length - 1) * 56, 44, a); }
  } else {
    // vertikal: kertas utuh, gambar 16:9 diperbesar sedikit (tepi kertas kosong dipotong), judul di atas, subtitle di bawah
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, OW, OH);
    const sw = 1500, sx = (1920 - sw) / 2, sh = 1080, dh = Math.round(OW * sh / sw), dy = Math.round(OH * .45 - dh / 2);
    ctx.drawImage(cv, sx, 0, sw, sh, 0, dy, OW, dh);
    if (T && !outro) {
      const ls = wrap(T, '600 76px Jost', OW - 140).slice(0, 3); ctx.font = '600 76px Jost'; ctx.letterSpacing = '-1.5px'; ctx.textAlign = 'left';
      ls.forEach((l, i) => { ctx.fillStyle = i === ls.length - 1 && ls.length > 1 ? SIG : INK; ctx.fillText(l, 70, dy - 40 - (ls.length - 1 - i) * 84); }); ctx.letterSpacing = '0px';
    }
    if (cue && a > 0) subs(ctx, wrap(cue.text, '500 54px Jost', OW - 200).slice(0, 4), 100, dy + dh + 90, 54, a);
  }
  ctx.restore();
}

/** bunyi otomatis: pop orang muncul, genggaman tangan, surat, cincin, desir kamera */
export function stickExCues(plan) {
  const S = plan.scenes ?? [], tm = seTiming(plan), out = [];
  if (plan.title) out.push({ t: .1, kind: 'scribble', gain: .3 }, { t: .5, kind: 'pop', gain: .4 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = seSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = SE_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh-soft', gain: .25 });
    const hits = {
      hook: [[2.5, 'pop'], [3.5, 'pop'], [4.25, 'pop'], [4.75, 'pop'], [5.25, 'pop'], [5.75, 'pop']], lift: [[6.0, 'riser'], [6.75, 'ping'], [7.0, 'shimmer']],
      chains: [[9.7, 'whoosh'], [10.2, 'swipe'], [12.5, 'paper'], [13.5, 'paper']], breaks: [[15.6, 'drop'], [16.1, 'ping'], [17.5, 'drop'], [19.5, 'tick'], [19.62, 'tick'], [19.74, 'tick']],
      rings: [[22.8, 'whoosh-soft'], [25.0, 'pop'], [27.0, 'shimmer']], grow: [[30.84, 'tick'], [33.35, 'tick'], [33.95, 'tick'], [34.6, 'hit']],
      dive: [[37.15, 'whoosh']], bars: [[39.5, 'pop'], [41.0, 'pop'], [42.5, 'ping']], globe: [[44.5, 'whoosh-soft'], [45.6, 'pop'], [46.4, 'pop'], [47.0, 'shimmer']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) { const at = v => tm.outroStart + (v - 46.9) / 1.2; out.push({ t: at(47.0), kind: 'shimmer', gain: .5 }, { t: at(48.8), kind: 'pop', gain: .4 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
