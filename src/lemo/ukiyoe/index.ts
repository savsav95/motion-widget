// @ts-nocheck
// Sutradara gaya "Ukiyo-e" untuk Motion. Cetak kayu Jepang di gulungan tangan: blok warna dicetak satu per satu, kertas washi,
// pengembara bertopi caping, sawah pagi, jembatan hujan, kedai teh, ombak besar, gunung, cap merah — diadaptasi dari
// Lemo-Opuscar (styles/ukiyoe/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot": potongan film demo yang diputar ulang dengan kecepatan sesuai panjang kalimat.
import { W, H, PAL, TX, stampFn, sealCanvas, drawSeal } from './print';
import { setCtx, renderFrame, OV } from './film';

export const UK_SHOTS: Record<string, [number, number]> = {
  print: [0.3, 2.9],    // blok kayu dicetak satu per satu: garis → biru → hijau → merah (awal, persiapan, membangun)
  field: [3.0, 10.4],   // pengembara berjalan di pematang sawah pagi, angsa terbang (memulai perjalanan, tenang)
  rain: [11.5, 16.4],   // menyeberang jembatan di bawah hujan deras (rintangan, perjuangan, sedih)
  tea: [17.3, 22.3],    // istirahat minum teh di kedai, lonceng angin (jeda, merenung, istirahat)
  sea: [22.9, 27.6],    // pantai, angin kencang, ombak mulai naik (firasat, ketegangan)
  wave: [25.4, 30.4],   // ombak raksasa naik, menggantung, lalu pecah memenuhi layar (puncak masalah, krisis, kejutan)
  mountain: [32.2, 38.8], // gunung dicetak, pengembara melepas topi menatap puncak (tujuan, berhasil, takjub)
  scroll: [38.9, 40.9], // kamera mundur: seluruh gulungan lima gambar terlihat (rangkuman, kesimpulan)
};
export const UK_SHOT_IDS = Object.keys(UK_SHOTS);
export interface UkiyoeSpec { shot: string; }
export function cleanUkiyoe(o: any): UkiyoeSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: UK_SHOTS[o.shot] ? o.shot : 'field' }; }
export function ukSpec(sc) { return sc.ukiyoe || { shot: 'field' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
let LAND = null;
function init() { if (LAND) return; LAND = mk(W, H); setCtx(LAND.getContext('2d')); }

export function ukTiming(plan) {
  const S = plan.scenes, introEnd = plan.title ? Math.max(1.6, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 2, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = UK_SHOTS[shot] || UK_SHOTS.field; return clamp((b - a) / dur, .55, 1.6); }
function offOf(shot, dur) { const [a, b] = UK_SHOTS[shot] || UK_SHOTS.field; return ['print', 'wave', 'scroll', 'mountain'].includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = UK_SHOTS[shot] || UK_SHOTS.field; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

// teks bawah: lembar judul kertas krem + cap merah "旅" (gaya subtitle demo)
let _m = null;
function wrap(text, font, maxW) { const g = (_m ||= mk(8, 8).getContext('2d')); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function slip(ctx, text, cx, yBottom, size, maxW, a, fo) {
  const font = `500 ${size}px "Shippori Mincho B1", serif`, ls = wrap(text, font, maxW).slice(0, 3);
  ctx.save(); ctx.font = font;
  const tw = Math.max(...ls.map(l => ctx.measureText(l).width)), lh = size * 1.3, w = tw + size * 3.4, h = ls.length * lh + size * .75, x0 = cx - w / 2, y0 = yBottom - h;
  ctx.globalAlpha = fo;
  stampFn(ctx, x => {
    x.fillStyle = 'rgba(243,231,198,.96)'; x.fillRect(x0, y0, w, h);
    x.strokeStyle = PAL.sumi; x.lineWidth = 2.6; x.strokeRect(x0, y0, w, h); x.lineWidth = 1; x.strokeRect(x0 + 5, y0 + 5, w - 10, h - 10);
    x.fillStyle = PAL.sumi; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = font;
    ls.forEach((l, k) => x.fillText(l, x0 + size * 2.3, y0 + size * .4 + lh * (k + .5) + 2));
  }, a, [0, 0]);
  const sc = sealCanvas('旅', size, { seed: 17 }); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = fo * a * .92; ctx.drawImage(sc, x0 + size * .7, y0 + h / 2 - sc.height / 2);
  ctx.restore();
}

/** render satu frame gaya Ukiyo-e */
export function renderUkiyoe(ctx, plan, t, OW, OH) {
  init();
  const S = plan.scenes ?? [], tm = ukTiming(plan), vert = OH > OW;
  OV.title = plan.title || ''; OV.sub = plan.ukSub || '';
  let vt = 2.9, fade = 0, cur = -1;
  OV.titleA = 0; OV.titleOut = 0;
  if (plan.title && t < tm.introEnd + .6) {
    // pembuka: blok-blok dicetak cepat, lalu lembar judul ditempel & dilepas saat kalimat pertama
    vt = Math.min(2.85, .3 + t * Math.max(1, 2.5 / Math.max(.8, tm.introEnd - .6)));
    OV.titleA = clamp((t - Math.min(1, tm.introEnd * .5)) / .3); OV.titleOut = ss(seg(t, tm.introEnd, tm.introEnd + .6));
    if (S.length && t >= tm.introEnd) { const sp = ukSpec(S[0]), [st, en] = span(S, 0, tm); if (sp.shot !== 'field' && sp.shot !== 'print') { vt = vtOf(sp.shot, t - st, Math.max(.5, en - st)); OV.titleA = 0; } }
  } else if (t >= tm.outroStart && plan.outro) {
    vt = Math.min(40.9, 38.9 + (t - tm.outroStart) * 1.3);
  } else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur), sp = ukSpec(S[i]); cur = i;
    vt = vtOf(sp.shot, lt, dur);
    // pindah shot: kertas washi menutup sebentar (lembar baru diletakkan)
    if (i > 0 && lt < .3) fade = 1 - ss(lt / .3);
    if (i < S.length - 1 && dur - lt < .25 && ukSpec(S[i + 1]).shot !== sp.shot) fade = Math.max(fade, ss(1 - (dur - lt) / .25));
  }
  if (vert) OV.titleA = 0;
  const g = LAND.getContext('2d');
  renderFrame(vt);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (fade > 0) { g.globalAlpha = fade; g.drawImage(TX.paper, 0, 0); g.globalAlpha = 1; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  let subY = OH - 72 * OH / 1080, subSize = 42 * OW / 1920, subW = OW * .7;
  if (!vert) ctx.drawImage(LAND, 0, 0, OW, OH);
  else {
    ctx.fillStyle = '#161a22'; ctx.fillRect(0, 0, OW, OH);
    ctx.drawImage(TX.paper, 0, 0, W, H, 0, 0, OW, OH);
    ctx.fillStyle = 'rgba(70,55,35,.18)'; ctx.fillRect(0, 0, OW, OH);
    const sw = 1020, sx = Math.round((W - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * H / sw);
    ctx.drawImage(LAND, sx, 0, sw, H, 0, dy, OW, dh);
    ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 4; ctx.strokeRect(10, dy, OW - 20, dh);
    // judul vertikal kecil di atas: lembar judul + cap
    if (plan.title) {
      ctx.fillStyle = PAL.sumi; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; let sz = 64; ctx.font = `700 ${sz}px "Shippori Mincho B1", serif`;
      while (ctx.measureText(plan.title).width > OW - 220 && sz > 32) { sz -= 4; ctx.font = `700 ${sz}px "Shippori Mincho B1", serif`; }
      ctx.fillText(plan.title, OW / 2, dy - 140); ctx.font = '500 26px "Shippori Mincho B1", serif'; ctx.letterSpacing = '6px'; ctx.fillText((plan.ukSub || 'lima pemandangan di perjalanan').toUpperCase(), OW / 2, dy - 78); ctx.letterSpacing = '0px';
      drawSeal(ctx, '旅', OW - 90, dy - 170, 64, 1, { seed: 5 });
    }
    subY = dy + dh + 70 + 3 * 60; subSize = 46; subW = OW - 280;
  }
  // teks bawah = kalimat yang sedang dibacakan
  if (plan.showSubtitles !== false) {
    const c = (plan.subtitles ?? []).find(c => t >= c.start - .05 && t < c.end);
    if (c) { const a = clamp((t - c.start + .05) / .22), fo = 1 - clamp((t - (c.end - .25)) / .25); slip(ctx, c.text, OW / 2, vert ? subY : subY, subSize, subW, a, fo); }
  }
  // penutup: kertas gelap, judul & kesimpulan (gaya kartu akhir demo, tanpa kredit demo)
  if (plan.outro && t >= tm.outroStart) {
    const lt = t - tm.outroStart, a = ss(seg(lt, 1.2, 2.0)) * (1 - ss(seg(t, plan.duration - .5, plan.duration)));
    if (a > 0) {
      ctx.fillStyle = `rgba(22,26,34,${.75 * a})`; ctx.fillRect(0, 0, OW, OH);
      ctx.globalAlpha = a; ctx.fillStyle = PAL.paper; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const k = vert ? 1.1 : OW / 1920; let sz = 70 * k; ctx.font = `700 ${sz}px "Shippori Mincho B1", serif`;
      while (ctx.measureText(plan.outro).width > OW * .86 && sz > 30) { sz -= 4; ctx.font = `700 ${sz}px "Shippori Mincho B1", serif`; }
      ctx.fillText(plan.outro, OW / 2, OH * .46);
      if (plan.title) { ctx.font = `500 ${30 * k}px "Shippori Mincho B1", serif`; ctx.letterSpacing = `${6 * k}px`; ctx.fillText(plan.title.toUpperCase(), OW / 2, OH * .46 + 80 * k); ctx.letterSpacing = '0px'; }
      ctx.globalAlpha = 1; drawSeal(ctx, '山旅', OW / 2, OH * .46 + 150 * k, 64 * k, clamp((lt - 1.8) / .3), { seed: 31, normal: true });
    }
  }
  ctx.restore();
}

/** bunyi otomatis: ketukan blok kayu, cap, gulungan bergeser, ombak pecah */
export function ukiyoeCues(plan) {
  const S = plan.scenes ?? [], tm = ukTiming(plan), out = [];
  if (plan.title) { [.3, .7, 1.1].forEach(t => out.push({ t, kind: 'tick', gain: .5 })); out.push({ t: Math.min(1, tm.introEnd * .5) + .1, kind: 'paper', gain: .5 }); }
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), sp = ukSpec(sc), dur = Math.max(.5, en - st), r = rateOf(sp.shot, dur), a = UK_SHOTS[sp.shot][0] + offOf(sp.shot, dur);
    const at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'paper', gain: .45 });
    if (sp.shot === 'wave') { out.push({ t: at(25.6), kind: 'whoosh', gain: .5 }); out.push({ t: at(29.7), kind: 'splash', gain: .8 }); }
    if (sp.shot === 'mountain' || sp.shot === 'print') [0, .5, 1, 1.5].forEach(k => out.push({ t: at(UK_SHOTS[sp.shot][0] + k), kind: 'tick', gain: .5 }));
    for (const c of [9.6, 15.5, 21.5, 37.9]) { const tt = at(c + .5); if (tt > st && tt < en) out.push({ t: tt, kind: 'pop', gain: .55 }); }
    if (sp.shot === 'scroll') out.push({ t: st + .1, kind: 'swipe', gain: .5 });
  });
  if (plan.outro) { out.push({ t: tm.outroStart + .1, kind: 'swipe', gain: .5 }); out.push({ t: tm.outroStart + 1.9, kind: 'pop', gain: .6 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
