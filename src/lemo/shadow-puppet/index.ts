// @ts-nocheck
// Sutradara gaya "Wayang Bayangan" untuk Motion. Teater bayangan kulit: layar kain disinari lampu minyak (WebGL), boneka kulit
// berukir berwarna dengan tongkat, sang pemanah, sepuluh matahari, tanah terbakar lalu pulih, panggung kayu, penonton, dan
// pemandangan dari balik layar — diadaptasi dari Lemo-Opuscar (styles/shadow-puppet/demo) — MIT, (c) 2026 Lemomo / LemoLab.
// https://github.com/lemomo-ai/lemo-opuscar. Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan kalimat.
import { init, render, setPlaques } from './film';

export const SP_SHOTS: Record<string, [number, number]> = {
  house: [1.0, 7.0],      // panggung gelap, lampu dinyalakan, penonton menunggu (pembuka, suasana)
  suns: [7.2, 12.0],      // sepuluh matahari muncul satu per satu (masalah datang bertubi-tubi, berlebihan)
  burn: [12.0, 18.0],     // sungai mendidih, tanah retak & terbakar (bencana, krisis, dampak buruk)
  hero: [18.0, 25.2],     // sang pemanah berlari masuk & berpose gagah, menatap langit (pahlawan datang, tekad)
  aim: [25.2, 28.6],      // menarik busur perlahan, panah pertama melesat (fokus, mengambil keputusan)
  volley: [28.3, 34.8],   // panah beruntun, matahari padam satu per satu (aksi cepat, menyelesaikan masalah)
  spare: [34.8, 40.0],    // busur diturunkan, satu matahari disisakan (menahan diri, bijak, cukup)
  heal: [37.2, 43.2],     // sungai mengalir lagi, pohon tumbuh, penonton kembali (pulih, harapan, damai)
  backstage: [43.8, 50.4], // dari balik layar: tangan dalang & lampu terakhir (rahasia, di balik layar, refleksi)
};
export const SP_SHOT_IDS = Object.keys(SP_SHOTS);
export interface ShadowSpec { shot: string; }
export function cleanShadow(o: any): ShadowSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: SP_SHOTS[o.shot] ? o.shot : 'hero' }; }
export function spSpec(sc) { return sc.shadow || { shot: 'hero' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export function spTiming(plan) {
  const S = plan.scenes, introEnd = plan.title ? Math.max(1.6, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 2.4, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = SP_SHOTS[shot] || SP_SHOTS.hero; return clamp((b - a) / dur, .55, 1.6); }
function offOf(shot, dur) { const [a, b] = SP_SHOTS[shot] || SP_SHOTS.hero; return ['house', 'aim', 'volley'].includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = SP_SHOTS[shot] || SP_SHOTS.hero; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

// papan cerita dalang (pernis kayu gelap, garis emas, cap merah "说") — dari hud.js demo, kini bisa 2 baris
let _m = null;
function wrap(text, font, maxW) { const g = (_m ||= mk(8, 8).getContext('2d')); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function board(g, text, cx, yBottom, k, maxW, a, slide) {
  if (!text || a <= 0) return;
  const font = `600 ${46 * k}px "Cormorant Garamond", serif`, ls = wrap(text, font, maxW).slice(0, 3);
  g.save(); g.globalAlpha = a; g.font = font;
  const tw = Math.max(...ls.map(l => g.measureText(l).width)), seal = 46 * k, padL = 22 * k, padR = 36 * k, gap = 20 * k, lh = 54 * k;
  const w = padL + seal + gap + tw + padR, h = 70 * k + (ls.length - 1) * lh, x = cx - w / 2, y = yBottom - h + slide * 18 * k;
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18 * k; g.shadowOffsetY = 4 * k;
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(46,22,14,.93)'); gr.addColorStop(.5, 'rgba(30,14,9,.93)'); gr.addColorStop(1, 'rgba(22,10,7,.93)');
  g.fillStyle = gr; rr(g, x, y, w, h, 6 * k); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(168,129,63,.8)'; g.lineWidth = 1.5 * k; rr(g, x + 6 * k, y + 6 * k, w - 12 * k, h - 12 * k, 3 * k); g.stroke();
  const sx = x + padL, sy = y + (h - seal) / 2;
  g.fillStyle = '#b3261b'; rr(g, sx, sy, seal, seal, 4 * k); g.fill();
  g.strokeStyle = 'rgba(255,220,190,.55)'; g.lineWidth = 1.2 * k; rr(g, sx + 3.5 * k, sy + 3.5 * k, seal - 7 * k, seal - 7 * k, 2 * k); g.stroke();
  g.font = `400 ${34 * k}px "Ma Shan Zheng"`; g.fillStyle = '#f6dcc0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('说', sx + seal / 2, sy + seal / 2 + 2 * k);
  g.font = font; g.fillStyle = '#f3e2bf'; g.textAlign = 'left';
  ls.forEach((l, i) => g.fillText(l, sx + seal + gap, y + 35 * k + i * lh + 1));
  g.restore();
}

/** render satu frame gaya Wayang Bayangan */
export function renderShadow(ctx, plan, t, OW, OH) {
  const cv = init(), S = plan.scenes ?? [], tm = spTiming(plan), vert = OH > OW;
  setPlaques(plan.title || '', plan.spSub || '', plan.outro || '');
  let vt = 4.0, cut = 1;
  if (plan.title && t < tm.introEnd) vt = Math.min(5.4, .9 + t * Math.max(1.6, 2.8 / Math.max(.8, tm.introEnd)));
  else if (t >= tm.outroStart && plan.outro) vt = Math.min(54.3, 51.35 + (t - tm.outroStart) * 1.1);
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur), shot = spSpec(S[i]).shot;
    vt = vtOf(shot, lt, dur);
    if (i === 0 && shot === 'house' && plan.title) vt = Math.max(vt, Math.min(6.9, .9 + tm.introEnd * 2));
    // pindah shot: lampu meredup sebentar lalu menyala (seperti dalang mengganti adegan)
    if (i > 0 && lt < .22) cut = .25 + .75 * ss(lt / .22);
  }
  render(vt);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  let k = OW / 1920, subY = OH - 58 * k, maxW = 1500 * k;
  if (!vert) ctx.drawImage(cv, 0, 0, OW, OH);
  else {
    ctx.fillStyle = '#0d0705'; ctx.fillRect(0, 0, OW, OH);
    const sw = 1180, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    // ukiran kayu di atas & bawah layar
    for (const [y0, dir] of [[dy, -1], [dy + dh, 1]]) { const gr = ctx.createLinearGradient(0, y0, 0, y0 + dir * 120); gr.addColorStop(0, 'rgba(70,30,15,.9)'); gr.addColorStop(1, 'rgba(13,7,5,0)'); ctx.fillStyle = gr; ctx.fillRect(0, Math.min(y0, y0 + dir * 120), OW, 120); }
    if (plan.title) { ctx.fillStyle = '#e9cf9c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; let z = 62; ctx.font = `700 ${z}px "Cormorant Garamond"`; ctx.letterSpacing = '6px';
      while (ctx.measureText(plan.title.toUpperCase()).width > OW - 140 && z > 30) { z -= 4; ctx.font = `700 ${z}px "Cormorant Garamond"`; }
      ctx.fillText(plan.title.toUpperCase(), OW / 2, dy - 150); ctx.letterSpacing = '0px'; ctx.font = 'italic 600 32px "Cormorant Garamond"'; ctx.fillStyle = '#c9a26a'; ctx.fillText(plan.spSub || 'sebuah kisah wayang bayangan', OW / 2, dy - 90); }
    k = 1.05; subY = dy + dh + 60 + 3 * 57; maxW = OW - 240;
  }
  if (cut < 1) { ctx.fillStyle = `rgba(10,5,3,${1 - cut})`; ctx.fillRect(0, 0, OW, OH); }
  if (plan.showSubtitles !== false) {
    const c = (plan.subtitles ?? []).find(c => t >= c.start && t < c.end);
    if (c) { const a = Math.min(ss(seg(t, c.start, c.start + .2)), 1 - ss(seg(t, c.end - .25, c.end))); board(ctx, c.text, OW / 2, subY, k, maxW, a, 1 - ss(seg(t, c.start, c.start + .22))); }
  }
  ctx.restore();
}

/** bunyi otomatis: tepuk dalang, korek & lampu, panah, matahari padam */
export function shadowCues(plan) {
  const S = plan.scenes ?? [], tm = spTiming(plan), out = [];
  if (plan.title) { out.push({ t: .15, kind: 'tick', gain: .6 }); out.push({ t: .3, kind: 'shimmer', gain: .4 }); }
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = spSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = SP_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'tick', gain: .4 });
    const hits = { aim: [27.6, 27.9], volley: [29.4, 30.6, 31.2, 31.8, 32.4, 33.0], suns: [7.8, 8.9, 9.9], hero: [20.9, 21.6] }[shot] || [];
    for (const h of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind: shot === 'suns' ? 'shimmer' : shot === 'hero' ? 'drop' : 'whoosh', gain: .5 }); }
    if (shot === 'burn') out.push({ t: st + .4, kind: 'whoosh', gain: .5 });
    if (shot === 'heal') out.push({ t: st + .5, kind: 'splash', gain: .45 });
  });
  if (plan.outro) out.push({ t: tm.outroStart + .3, kind: 'tick', gain: .6 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
