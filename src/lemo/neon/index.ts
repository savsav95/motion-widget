// @ts-nocheck
// Sutradara gaya "Neon Tubes" untuk Motion. Jalanan malam basah, papan neon tabung kaca (WebGL), kucing neon & ikan mas
// diadaptasi dari Lemo-Opuscar (styles/neon-tubes/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot": potongan film demo yang diputar ulang dengan kecepatan menyesuaikan panjang kalimat.
import { createNeon } from './film';

export const NEON_SHOTS: Record<string, [number, number]> = {
  wake: [0.3, 3.7],       // mata kucing menyala, papan es menyala satu per satu (awal, bangun, ide)
  sign: [4.0, 7.0],       // papan ikan mas menyala (keinginan, target, godaan)
  leap: [8.0, 11.9],      // kucing melompat, menampar jam, hujan mulai (aksi, nekat, cepat)
  karaoke: [12.0, 15.4],  // papan karaoke & hotel menyala, kucing berlari di atas papan (ramai, semangat, perjalanan)
  crack: [15.6, 22.0],    // mangkuk ikan retak, air surut (masalah, kehilangan, salah langkah)
  dive: [22.4, 26.0],     // kucing menyelam menangkap ikan, jatuh (berani, menyelamatkan)
  street: [26.0, 31.0],   // jalanan basah, pantulan neon, berlari (perjuangan, terus melaju)
  climb: [31.0, 37.4],    // memanjat, melepas ikan ke gelas, ikan hidup lagi (bangkit, berhasil, harapan)
  close: [37.5, 43.6],    // papan padam satu per satu, kucing tidur (selesai, tenang, penutup)
};
export const NEON_SHOT_IDS = Object.keys(NEON_SHOTS);
export interface NeonSpec { shot: string; }
export function cleanNeon(o: any): NeonSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: NEON_SHOTS[o.shot] ? o.shot : 'street' }; }
export function neonSpec(sc) { return sc.neon || { shot: 'street' }; }

const mk = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
const films = new Map();
function film(W, H) {
  const k = W + 'x' + H; if (films.has(k)) return films.get(k);
  const cv = mk(W, H); const f = { cv, ...createNeon(W, H, cv, H > W ? 1.0 : W / 1920) }; films.set(k, f); return f;
}
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const hsh = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };

export function neonTiming(plan) {
  const S = plan.scenes, introEnd = plan.title ? Math.max(1.2, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 1.6, lastEnd + .4) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : sc.end]; }
function vtOf(shot, lt, dur) { const [a, b] = NEON_SHOTS[shot] || NEON_SHOTS.street, len = b - a, rate = clamp(len / dur, .55, 1.6); return Math.min(b, a + Math.max(0, len - dur * rate) * .5 + lt * rate); }

// tulisan neon 2D (huruf Barlow Condensed seperti kartu akhir demo) dengan nyala & kedip saat dinyalakan
function neonText(ctx, s, cx, cy, size, col, t0, t, maxW) {
  const d = t - t0; if (d < 0) return;
  const j = hsh(size) * .03, on = d < .05 + j ? 1 : d < .12 + j ? 0 : d < .17 + j ? .7 : d < .23 + j ? .08 : Math.min(1, .6 + (d - .23) * 5);
  if (on <= 0) return;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let sz = size; ctx.font = `700 ${sz}px "Barlow Condensed", "Arial Narrow", sans-serif`; while (ctx.measureText(s).width > maxW && sz > 30) { sz -= 4; ctx.font = `700 ${sz}px "Barlow Condensed", "Arial Narrow", sans-serif`; }
  ctx.globalAlpha = on; ctx.lineJoin = 'round';
  ctx.shadowColor = col; ctx.shadowBlur = sz * .6; ctx.strokeStyle = col; ctx.lineWidth = sz * .09; ctx.strokeText(s, cx, cy);
  ctx.shadowBlur = sz * .25; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = sz * .03; ctx.strokeText(s, cx, cy);
  ctx.restore();
}

/** render satu frame gaya Neon ke ctx */
export function renderNeon(ctx, plan, t, OW, OH) {
  const F = film(OW, OH), S = plan.scenes ?? [], tm = neonTiming(plan), vert = OH > OW;
  let vt = 0.2, flick = 1;
  if (S.length && t >= tm.introEnd && t < tm.outroStart) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(neonSpec(S[i]).shot, lt, dur);
    // pindah shot: layar padam sebentar lalu menyala dengan kedip seperti tabung neon
    if (i > 0 && lt < .2) { const k = lt / .2; flick = k < .3 ? 0 : k < .5 ? .7 : k < .65 ? .15 : 1; }
  } else if (t >= tm.outroStart) vt = NEON_SHOTS.close[1] - 1 + Math.min(1, (t - tm.outroStart) * .3);
  F.render(vt);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(F.cv, 0, 0, OW, OH);
  if (flick < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - flick})`; ctx.fillRect(0, 0, OW, OH); }
  const u = vert ? 1.3 : 1;
  if (plan.title && t < tm.introEnd + 1.5) {
    const a = 1 - ss(seg(t, tm.introEnd + .6, tm.introEnd + 1.5));
    if (t < tm.introEnd) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, OW, OH); }
    ctx.globalAlpha = a; neonText(ctx, plan.title.toUpperCase(), OW / 2, OH * .42, 150 * u, '#ff3f8e', .2, t, OW * .88); ctx.globalAlpha = 1;
  }
  if (plan.outro && t >= tm.outroStart) {
    const lt = t - tm.outroStart, a = 1 - ss(seg(t, plan.duration - .5, plan.duration));
    ctx.fillStyle = `rgba(0,0,0,${.5 * ss(seg(lt, 0, .5))})`; ctx.fillRect(0, 0, OW, OH);
    ctx.globalAlpha = a; neonText(ctx, plan.outro.toUpperCase(), OW / 2, OH * .45, 130 * u, '#39e6ff', .3, lt, OW * .88);
    if (plan.title) neonText(ctx, plan.title.toUpperCase(), OW / 2, OH * .45 + 120 * u, 56 * u, '#ff3f8e', .9, lt, OW * .8);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** bunyi otomatis: dengung saat tabung menyala & berpindah shot */
export function neonCues(plan) {
  const S = plan.scenes ?? [], tm = neonTiming(plan), out = [];
  if (plan.title) out.push({ t: .2, kind: 'glitch' });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), sp = neonSpec(sc);
    if (i > 0) out.push({ t: st, kind: 'glitch' });
    if (sp.shot === 'crack') out.push({ t: st + (en - st) * .45, kind: 'hit' });
    if (sp.shot === 'climb' || sp.shot === 'dive') out.push({ t: st + (en - st) * .5, kind: 'splash' });
    if (sp.shot === 'wake' || sp.shot === 'sign') out.push({ t: st + .3, kind: 'shimmer' });
  });
  if (plan.outro) out.push({ t: tm.outroStart + .3, kind: 'glitch' });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
