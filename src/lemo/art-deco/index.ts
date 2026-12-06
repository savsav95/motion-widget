// @ts-nocheck
// Sutradara gaya "Art Deco" untuk Motion. Kemewahan 1930-an: garis emas di atas hitam pernis, simetri sumbu tengah,
// lengkung bertingkat, sinar matahari, papan lampu bohlam yang menyala huruf demi huruf, dansa ala Busby Berkeley, pintu sebagai transisi.
// Diadaptasi dari Lemo-Opuscar (styles/art-deco/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { renderFilm, OVR } from './film';
import * as T from './engine/type';

export const AD_SHOTS: Record<string, [number, number]> = {
  street: [6.21, 10.3],    // kamera turun dari papan nama gelap di puncak menara ke pemuda kecil di jalan (tujuan besar, kota, ambisi)
  envelope: [10.35, 12.4], // amplop undangan bersegel dipegang tangan bersarung (pesan penting, tugas, undangan)
  lobby: [12.45, 16.5],    // lobi megah, tombol lift ditekan, papan RUSAK jatuh (hambatan, rencana gagal, masalah)
  face: [16.56, 18.1],     // wajah pemuda membetulkan topi, bertekad (tekad, tidak menyerah)
  stairs: [18.62, 26.15],  // naik tangga berputar puluhan lantai, makin cepat (usaha keras, perjuangan, naik level)
  kitchen: [26.2, 30.95],  // dapur sibuk, nampan beterbangan, ia menyelinap lincah (rintangan, kesibukan, kelincahan)
  roof: [31.42, 34.3],     // berlari di atap, jam menara menuju XII, melempar surat (detik terakhir, berpacu dengan waktu)
  catch: [34.36, 37.9],    // surat jatuh melayang lalu ditangkap, pemimpin band membuka partitur (momen genting, nyaris, terselamatkan)
  sign: [37.93, 42.0],     // papan nama menyala huruf demi huruf tiap dentang (berhasil bertahap, hitungan, terang)
  ballroom: [42.07, 48.2], // penari membuka kipas serempak jadi pola matahari & jam (perayaan, harmoni, kerja sama)
  pull: [48.27, 52.35],    // kamera mundur ke seluruh menara, kota dan kembang api (gambaran besar, kemenangan, akhir)
};
export const AD_SHOT_IDS = Object.keys(AD_SHOTS);
export interface DecoSpec { shot: string; }
export function cleanDeco(o: any): DecoSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: AD_SHOTS[o.shot] ? o.shot : 'street' }; }
export function adSpec(sc) { return sc.deco || { shot: 'street' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

export function adTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3.2, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = AD_SHOTS[shot] || AD_SHOTS.street; return clamp((b - a) / dur, .55, 1.6); }
const START = ['street', 'lobby', 'stairs', 'kitchen', 'roof', 'catch', 'sign', 'ballroom', 'pull'];
function offOf(shot, dur) { const [a, b] = AD_SHOTS[shot] || AD_SHOTS.street; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = AD_SHOTS[shot] || AD_SHOTS.street; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

let CV = null, CG = null;
/** render satu frame gaya Art Deco */
export function renderDeco(ctx, plan, t, OW, OH) {
  if (!CV) { CV = document.createElement('canvas'); CV.width = 1920; CV.height = 1080; CG = CV.getContext('2d'); }
  const S = plan.scenes ?? [], tm = adTiming(plan), vert = OH > OW;
  let vt = 7, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(5.1, .5 + t * Math.max(1, 4.4 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(58.3, 52.45 + (t - tm.outroStart) * 1.35); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(adSpec(S[i]).shot, lt, dur);
  }
  OVR.title = (plan.title || '').toUpperCase(); OVR.sub = ''; OVR.vert = vert;
  OVR.end = plan.outro ? wrap(plan.outro.toUpperCase(), '70px Limelight', vert ? 860 : 1000).slice(0, 3) : [];
  CG.setTransform(1, 0, 0, 1, 0, 0); CG.globalAlpha = 1; CG.globalCompositeOperation = 'source-over';
  renderFilm(CG, vt, null);
  let cue = null, p = 0, out = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .25);
    if (c) { cue = c; p = seg(t, c.start - .05, c.start + .3); out = seg(t, c.end - .05, c.end + .25); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    if (cue) { CG.save(); CG.setTransform(1, 0, 0, 1, 0, 0); T.subtitleCard(CG, wrap(cue.text, '600 44px "Josefin Sans"', 1450).slice(0, 2), { p, out, cy: 975, size: 44, maxW: 1700 }); CG.restore(); }
    ctx.drawImage(CV, 0, 0, OW, OH);
  } else {
    ctx.fillStyle = '#050403'; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(CV, sx, 0, sw, 1080, 0, dy, OW, dh);
    // bingkai emas & sinar di ruang kosong atas-bawah
    ctx.save(); ctx.translate(OW / 2, dy - 60);
    for (let i = 0; i < 24; i++) { const a = Math.PI + (i + .5) / 24 * Math.PI; ctx.strokeStyle = 'rgba(201,162,75,.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 60, Math.sin(a) * 60); ctx.lineTo(Math.cos(a) * 900, Math.sin(a) * 900); ctx.stroke(); }
    ctx.restore();
    for (const y of [dy - 6, dy + dh + 2]) { ctx.fillStyle = '#c9a24b'; ctx.fillRect(0, y, OW, 3); ctx.fillRect(0, y + (y < dy ? -8 : 8), OW, 1.2); }
    if (plan.title && !intro && !outro) {
      const ls = wrap(OVR.title, '64px Limelight', OW - 140).slice(0, 2), z = 64;
      ls.forEach((l, i) => T.goldText(ctx, l, OW / 2, dy - 90 - (ls.length - 1 - i) * z * 1.2, { size: z, font: 'Limelight', track: 4 }));
    }
    if (cue) T.subtitleCard(ctx, wrap(cue.text, '600 50px "Josefin Sans"', OW - 200).slice(0, 4), { p, out, cx: OW / 2, cy: dy + dh + 200, size: 50, maxW: OW - 40 });
  }
  ctx.restore();
}

/** bunyi otomatis: kilau emas, ding lift, langkah tangga, nampan, dentang jam, lampu menyala, pintu */
export function decoCues(plan) {
  const S = plan.scenes ?? [], tm = adTiming(plan), out = [];
  if (plan.title) { const at = v => (v - .5) / Math.max(1, 4.4 / tm.introEnd); out.push({ t: .1, kind: 'riser', gain: .4 }, { t: Math.max(.3, at(2.07)), kind: 'shimmer', gain: .6 }, { t: Math.max(.5, at(2.6)), kind: 'hit', gain: .4 }); }
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = adSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = AD_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh-soft', gain: .25 });
    const hits = {
      street: [[6.5, 'whoosh-soft']], envelope: [[10.86, 'ping']], lobby: [[14.48, 'tick'], [15.0, 'tick'], [15.26, 'tick'], [15.5, 'drop']],
      face: [[17.06, 'tick'], [17.6, 'tick']], stairs: [[18.62, 'whoosh'], [20.5, 'tick'], [22.5, 'tick'], [24.4, 'tick'], [25.5, 'whoosh']],
      kitchen: [[27.9, 'hit'], [28.4, 'pop'], [29.7, 'ping'], [30.98, 'swipe']], roof: [[31.5, 'whoosh'], [33.15, 'hit'], [34.35, 'whoosh-soft']],
      catch: [[35.86, 'hit'], [36.38, 'paper'], [37.4, 'ping']], sign: [[37.93, 'ping'], [38.96, 'ping'], [39.99, 'ping'], [41.0, 'ping'], [41.55, 'shimmer']],
      ballroom: [[42.07, 'shimmer'], [44.14, 'swipe'], [46.2, 'swipe']], pull: [[48.6, 'riser'], [50.5, 'pop'], [51.3, 'pop']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) { const at = v => tm.outroStart + (v - 52.45) / 1.35; out.push({ t: at(52.93), kind: 'ping', gain: .6 }, { t: at(53.45), kind: 'whoosh-soft', gain: .5 }, { t: at(54.1), kind: 'shimmer', gain: .4 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
