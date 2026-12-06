// @ts-nocheck
// Sutradara gaya "Poster Sablon Perjalanan" untuk Motion. Tiap kota = satu poster sablon penuh: tinta datar dicetak satu lapis per
// tarikan rakel, lapisan sedikit meleset (misregistrasi), kertas polos jadi bagian terang, dan karcis di kanan menghitung jarak dari rumah.
// Diadaptasi dari Lemo-Opuscar (styles/silkscreen-poster/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { setup, render, subStrip, OVR, PAPER } from './film';

export const SS_SHOTS: Record<string, [number, number]> = {
  sun: [0.0, 3.3],        // matahari merah dicetak di kertas kosong, warna langit menyusul (awal, fajar, memulai)
  build: [3.33, 5.5],     // hutan, atap biru, pohon tercetak lapis demi lapis (membangun, tahap demi tahap)
  home: [5.56, 9.95],     // poster Beijing utuh, karcis HARI 1 · 0 KM (titik nol, rumah, permulaan)
  istanbul: [10.0, 14.0], // siluet pohon lewat, Istanbul tercetak cepat, karcis 7.060 KM (berangkat, kota baru, menyeberang)
  paris: [14.2, 17.7],    // rakel diagonal mencetak Paris, kamera naik ke puncak menara (naik, ambisi, lebih jauh)
  boca: [17.8, 21.9],     // rumah warna-warni Buenos Aires, satu tarikan enam warna (keragaman, ramai, sangat jauh)
  far: [21.95, 27.7],     // kamera mendorong ke angka 19.270 KM sampai serat kasa terlihat, hening (titik terjauh, renungan)
  sea: [27.8, 33.3],      // laut malam, bulan, angka jarak pulang menghitung mundur (jalan pulang, malam, perjalanan panjang)
  dusk: [33.35, 36.6],    // kembali ke kuil saat senja, lapisan masih mengambang (kembali, hampir sampai)
  snap: [36.67, 42.1],    // semua lapisan mengunci pas sempurna (utuh, tepat, akhirnya pas)
  night: [42.22, 46.1],   // dicetak ulang dengan tinta malam, aula jadi emas (tenang, akhir yang damai)
};
export const SS_SHOT_IDS = Object.keys(SS_SHOTS);
export interface SilkSpec { shot: string; }
export function cleanSilk(o: any): SilkSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: SS_SHOTS[o.shot] ? o.shot : 'home' }; }
export function ssSpec(sc) { return sc.silk || { shot: 'home' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

export function ssTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = SS_SHOTS[shot] || SS_SHOTS.home; return clamp((b - a) / dur, .55, 1.6); }
const START = ['sun', 'build', 'istanbul', 'paris', 'boca', 'far', 'sea', 'dusk', 'snap', 'night'];
function offOf(shot, dur) { const [a, b] = SS_SHOTS[shot] || SS_SHOTS.home; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = SS_SHOTS[shot] || SS_SHOTS.home; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }
const introVt = (t, tm) => Math.min(7.6, 5.4 + t * Math.max(1, 2.2 / tm.introEnd));

let CV = null;
/** render satu frame gaya Poster Sablon Perjalanan */
export function renderSilk(ctx, plan, t, OW, OH) {
  if (!CV) { CV = document.createElement('canvas'); CV.width = 1920; CV.height = 1080; setup(CV, {}); }
  const S = plan.scenes ?? [], tm = ssTiming(plan), vert = OH > OW;
  let vt = 6, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = introVt(t, tm); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(49.9, 46.1 + (t - tm.outroStart) * 1.1); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(ssSpec(S[i]).shot, lt, dur);
  }
  const T = (plan.title || '').toUpperCase();
  OVR.hdr = intro ? T : '';
  OVR.title = T ? wrap(T, '900 96px "Big Shoulders Display"', 470).slice(0, 3) : [];
  OVR.end = plan.outro ? wrap(plan.outro.toUpperCase(), '600 34px Outfit', 470).slice(0, 4) : [];
  render(vt);
  let cue = null, pIn = 0, pOut = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .12);
    if (c) { cue = c; pIn = seg(t, c.start - .05, c.start + .15); pOut = seg(t, c.end + .02, c.end + .12); }
  }
  const id = cue ? (plan.subtitles.indexOf(cue) % 9) + 3 : 3;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    ctx.drawImage(CV, 0, 0, OW, OH);
    if (cue) { const k = OW / 1920; ctx.scale(k, k); subStrip(ctx, wrap(cue.text, '600 38px Outfit', 1400).slice(0, 2), 960, 1080 - 46, 38, pIn, pOut, id); }
  } else {
    // vertikal: poster utuh di atas kertas, judul tercetak di atas, subtitle strip di bawah
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, OW, OH);
    const m = 24, dw = OW - 2 * m, dh = Math.round(dw * 1080 / 1920), dy = Math.round(OH * .46 - dh / 2);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(m + 8, dy + 10, dw, dh);
    ctx.drawImage(CV, m, dy, dw, dh);
    if (T && !intro && !outro) {
      const ls = wrap(T, '900 110px "Big Shoulders Display"', OW - 120).slice(0, 2);
      ctx.font = '900 110px "Big Shoulders Display"'; ctx.letterSpacing = '6px'; ctx.textAlign = 'left'; ctx.fillStyle = '#1B1F34';
      ls.forEach((l, i) => ctx.fillText(l, m + 10, dy - 50 - (ls.length - 1 - i) * 104)); ctx.letterSpacing = '0px';
      ctx.fillStyle = '#D8432B'; ctx.fillRect(m + 12, dy - 30, 160, 8);
    }
    if (cue) subStrip(ctx, wrap(cue.text, '600 52px Outfit', OW - 220).slice(0, 4), OW / 2, dy + dh + 90 + 4 * 68, 52, pIn, pOut, id);
  }
  ctx.restore();
}

/** bunyi otomatis: tarikan rakel (whoosh), stempel karcis, angka berjalan, jepitan */
export function silkCues(plan) {
  const S = plan.scenes ?? [], tm = ssTiming(plan), out = [];
  if (plan.title) { const r = Math.max(1, 2.2 / tm.introEnd), at = v => (v - 5.4) / r; out.push({ t: .05, kind: 'swipe', gain: .4 }, { t: Math.max(.2, at(5.9)), kind: 'paper', gain: .4 }, { t: at(6.67), kind: 'paper', gain: .5 }); }
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = ssSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = SS_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'swipe', gain: .3 });
    const hits = {
      sun: [[0.2, 'swipe'], [1.1, 'whoosh-soft'], [1.7, 'whoosh-soft'], [2.3, 'whoosh-soft']], build: [[3.4, 'whoosh-soft'], [4.44, 'drop']],
      home: [[5.9, 'paper'], [6.4, 'pop'], [6.7, 'paper'], [7.2, 'ping']], istanbul: [[10.0, 'whoosh'], [10.7, 'swipe'], [11.0, 'pop'], [11.2, 'ping']],
      paris: [[14.2, 'swipe'], [14.6, 'pop'], [15.2, 'riser']], boca: [[17.8, 'swipe'], [19.2, 'pop'], [19.45, 'ping']],
      far: [[22.0, 'riser'], [24.4, 'drop']], sea: [[27.8, 'hit'], [28.0, 'swipe'], [28.6, 'tick'], [30.0, 'tick'], [31.5, 'tick']],
      dusk: [[33.4, 'swipe'], [35.0, 'tick']], snap: [[36.67, 'hit'], [36.75, 'shimmer']], night: [[42.3, 'swipe'], [43.5, 'shimmer']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) { const at = v => tm.outroStart + (v - 46.1) / 1.1; out.push({ t: at(46.2), kind: 'swipe', gain: .5 }, { t: at(46.6), kind: 'paper', gain: .6 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
