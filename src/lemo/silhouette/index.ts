// @ts-nocheck
// Sutradara gaya "Siluet Berirama" untuk Motion. Siluet hitam pekat di depan matahari terbenam raksasa, langit emas → magenta → ungu,
// pantulan dan riak di air dangkal; kawanan flamingo bergerak serempak tiap ketukan, satu flamingo kecil selalu terlambat setengah ketuk.
// Diadaptasi dari Lemo-Opuscar (styles/silhouette-rhythm/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { make, OVR } from './film';

export const SR_SHOTS: Record<string, [number, number]> = {
  beat: [0.0, 4.0],        // lima kepala flamingo mengangguk serempak di depan matahari, satu kepala kecil melompat terlambat (berbeda sendiri, aturan kelompok)
  march: [4.0, 9.7],       // kawanan berbaris di air dangkal, si kecil dua langkah per ketuk lalu menabrak (kikuk, tertinggal, berusaha menyesuaikan)
  lineup: [10.0, 12.0],    // matahari menyentuh cakrawala, kawanan berbaris rapi, si kecil masih menari sendiri (persiapan, belum sadar)
  takeoff: [12.0, 16.3],   // satu per satu flamingo berlari lalu terbang bergantian (yang lain berhasil, berangkat, beruntun)
  leftbehind: [16.5, 18.0],// si kecil menoleh kanan-kiri: tidak ada siapa pun (ditinggal, sendirian, kaget)
  fall: [18.0, 22.5],      // berlari tak seirama, tersandung, membeku di udara lalu tercebur (gagal, jatuh, malu)
  alone: [22.5, 27.0],     // sosok kecil di kilau air, kawanan jadi titik-titik jauh (sedih, sepi, merenung)
  ripple: [27.0, 29.0],    // kepala muncul dari air, riak lewat tepat di ketukan (menemukan petunjuk, sadar)
  path: [29.0, 32.0],      // barisan lingkaran riak menuju matahari menyala satu per satu (jalan terlihat, harapan, langkah demi langkah)
  count: [32.0, 34.0],     // berdiri di lingkaran pertama, mengangguk empat kali tepat ketukan (bersiap, fokus, menghitung)
  run: [34.0, 36.0],       // berlari menginjak tiap lingkaran, sayap makin lebar (mencoba lagi, usaha, momentum)
  freeze: [36.0, 39.0],    // lepas landas membeku di depan matahari, langit berubah ungu (puncak, momen besar, berhasil)
  climb: [39.0, 41.0],     // satu kepakan dan ia naik melewati matahari (terbang, bebas, naik level)
  join: [41.0, 48.8],      // barisan terbang rendah melintasi matahari, si kecil menyusul dan seirama (bersatu, diterima, akhir bahagia)
};
export const SR_SHOT_IDS = Object.keys(SR_SHOTS);
export interface SilhouetteSpec { shot: string; }
export function cleanSilhouette(o: any): SilhouetteSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: SR_SHOTS[o.shot] ? o.shot : 'march' }; }
export function srSpec(sc) { return sc.silhouette || { shot: 'march' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

export function srTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = SR_SHOTS[shot] || SR_SHOTS.march; return clamp((b - a) / dur, .55, 1.6); }
const START = ['beat', 'march', 'lineup', 'takeoff', 'leftbehind', 'fall', 'ripple', 'path', 'count', 'run', 'freeze', 'climb'];
function offOf(shot, dur) { const [a, b] = SR_SHOTS[shot] || SR_SHOTS.march; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = SR_SHOTS[shot] || SR_SHOTS.march; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

let F = null;
function subText(ctx, lines, cx, y0, size, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.font = `700 ${size}px "Barlow Condensed"`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(9,3,7,.9)'; ctx.shadowBlur = size * .4; ctx.lineJoin = 'round';
  lines.forEach((l, i) => { ctx.strokeStyle = 'rgba(9,3,7,.8)'; ctx.lineWidth = size * .14; ctx.strokeText(l, cx, y0 + i * size * 1.1); });
  ctx.shadowBlur = 0; ctx.fillStyle = '#FFF3E4'; lines.forEach((l, i) => ctx.fillText(l, cx, y0 + i * size * 1.1));
  ctx.restore();
}
/** render satu frame gaya Siluet Berirama */
export function renderSilhouette(ctx, plan, t, OW, OH) {
  F ||= make();
  const S = plan.scenes ?? [], tm = srTiming(plan), vert = OH > OW;
  let vt = 5, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(3.99, t * Math.max(1, 3.4 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(48.9, 43.6 + (t - tm.outroStart)); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(srSpec(S[i]).shot, lt, dur);
  }
  OVR.vert = vert;
  const mw = vert ? 900 : 1500;
  OVR.title = plan.title ? wrap(plan.title.toUpperCase(), vert ? '400 112px Anton' : '400 150px Anton', mw).slice(0, 2) : [];
  OVR.end = plan.outro ? wrap(plan.outro.toUpperCase(), vert ? '400 96px Anton' : '400 130px Anton', mw).slice(0, 3) : [];
  F.render(vt, intro ? [.25, t] : null, outro ? [tm.outroStart + .4, t] : null);
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .1 && t < q.end + .15);
    if (c) { cue = c; a = Math.min(seg(t, c.start - .1, c.start + .2), 1 - seg(t, c.end - .05, c.end + .15)); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    ctx.drawImage(F.G, 0, 0, OW, OH); ctx.drawImage(F.O, 0, 0, OW, OH);
    if (cue && a > 0) { const k = OW / 1920, ls = wrap(cue.text, '700 60px "Barlow Condensed"', 1500).slice(0, 2); ctx.scale(k, k); subText(ctx, ls, 960, 1080 - 58 - (ls.length - 1) * 66, 60, a); }
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, OH); bg.addColorStop(0, '#2a0c46'); bg.addColorStop(.5, '#1a083d'); bg.addColorStop(1, '#090307'); ctx.fillStyle = bg; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(F.G, sx, 0, sw, 1080, 0, dy, OW, dh); ctx.drawImage(F.O, sx, 0, sw, 1080, 0, dy, OW, dh);
    if (plan.title && !intro && !outro) {
      const ls = wrap(plan.title.toUpperCase(), '400 84px Anton', OW - 140).slice(0, 2), z = 84;
      ctx.font = `400 ${z}px Anton`; ctx.textAlign = 'center'; ctx.fillStyle = '#FFB347';
      ls.forEach((l, i) => ctx.fillText(l, OW / 2, dy - 70 - (ls.length - 1 - i) * z * 1.08));
    }
    if (cue && a > 0) subText(ctx, wrap(cue.text, '700 68px "Barlow Condensed"', OW - 140).slice(0, 4), OW / 2, dy + dh + 130, 68, a);
  }
  ctx.restore();
}

/** bunyi otomatis mengikuti ketukan: anggukan serempak, langkah, kepakan, cebur, riak, hentakan puncak */
export function silhouetteCues(plan) {
  const S = plan.scenes ?? [], tm = srTiming(plan), out = [];
  if (plan.title) { const n = (plan.title || '').split(' ').length; for (let k = 0; k < Math.min(n, 6); k++) out.push({ t: .25 + k * .5 + (k === n - 1 && n > 1 ? .25 : 0), kind: k === n - 1 && n > 1 ? 'pop' : 'tick', gain: .5 }); }
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = srSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = SR_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh-soft', gain: .2 });
    const hits = {
      beat: [[0, 'tick'], [1, 'tick'], [1.5, 'pop'], [2, 'tick'], [2.25, 'pop'], [3, 'tick'], [3.25, 'pop']], march: [[4, 'tick'], [5, 'tick'], [6, 'tick'], [7, 'tick'], [8.25, 'pop'], [9.72, 'whoosh-soft']],
      lineup: [[10.5, 'swipe']], takeoff: [[13.42, 'whoosh'], [14.5, 'whoosh-soft'], [15.5, 'whoosh-soft'], [16.3, 'swipe']], fall: [[21.2, 'drop'], [21.5, 'glitch'], [22.38, 'splash']],
      ripple: [[28, 'ping'], [28.5, 'ping']], path: [[29, 'tick'], [29.5, 'tick'], [30, 'tick'], [30.5, 'tick'], [31, 'tick'], [31.5, 'ping']],
      count: [[32, 'tick'], [32.5, 'tick'], [33, 'tick'], [33.5, 'tick']], run: [[34, 'riser'], [35.86, 'whoosh']], freeze: [[36, 'hit'], [36.05, 'shimmer']],
      climb: [[39, 'whoosh']], join: [[42.5, 'pop'], [46, 'shimmer']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) { const n = plan.outro.split(' ').length; for (let k = 0; k < Math.min(n, 8); k++) out.push({ t: tm.outroStart + .4 + k * .5 + (k === n - 1 && n > 1 ? .25 : 0), kind: k === n - 1 && n > 1 ? 'pop' : 'tick', gain: .45 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
