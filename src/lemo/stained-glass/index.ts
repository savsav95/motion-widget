// @ts-nocheck
// Sutradara gaya "Kaca Patri" untuk Motion. Jendela katedral kaca patri (empat jendela runcing + mawar), cahaya matahari
// bergerak dari subuh ke malam & memproyeksikan kaca ke lantai, ksatria & naga dari potongan kaca bertimah, retak lalu
// disambung lagi — diadaptasi dari Lemo-Opuscar (styles/stained-glass/demo) — MIT, (c) 2026 Lemomo / LemoLab.
// https://github.com/lemomo-ai/lemo-opuscar. Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan kalimat.
import { init, render, OVR } from './film';

export const SG_SHOTS: Record<string, [number, number]> = {
  window: [0.6, 9.6],    // berkas cahaya subuh menyapu jendela, kamera mundur melihat seluruh jendela (pembuka, suasana)
  knight: [9.6, 15.6],   // ksatria mengangkat pedang di jendela pertama (tekad, tugas, misi)
  journey: [16.4, 22.6], // ksatria berjalan melewati bukit & sungai, burung merpati (perjalanan, proses)
  duel: [24.2, 30.0],    // pertarungan dilihat dari bayangan kaca di lantai (konflik, persaingan)
  blow: [30.0, 33.8],    // pukulan pedang, kaca retak bercahaya (kesalahan besar, kejutan, titik balik)
  ember: [33.8, 41.3],   // ternyata naga menjaga bara matahari terakhir (kebenaran terungkap, salah paham)
  mend: [41.3, 47.2],    // retakan disambung timah, ksatria berlutut (memperbaiki, berdamai, rendah hati)
  night: [47.2, 52.6],   // senja ke malam, satu kaca tetap bercahaya (penutup tenang, harapan kecil)
};
export const SG_SHOT_IDS = Object.keys(SG_SHOTS);
export interface GlassSpec { shot: string; }
export function cleanGlass(o: any): GlassSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: SG_SHOTS[o.shot] ? o.shot : 'journey' }; }
export function sgSpec(sc) { return sc.glass || { shot: 'journey' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export function sgTiming(plan) {
  const S = plan.scenes, introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 2.6, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = SG_SHOTS[shot] || SG_SHOTS.journey; return clamp((b - a) / dur, .55, 1.7); }
function offOf(shot, dur) { const [a, b] = SG_SHOTS[shot] || SG_SHOTS.journey; return ['blow', 'mend'].includes(shot) ? Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .3 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = SG_SHOTS[shot] || SG_SHOTS.journey; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

// pita perkamen (subtitle demo) — kini bisa 2 baris & berskala
let _m = null;
function wrap(text, font, maxW) { const g = (_m ||= mk(8, 8).getContext('2d')); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function banderole(O, text, k, cx, cy, maxW, open) {
  if (open <= 0) return;
  const font = `${44 * k}px "IM Fell English", serif`, ls = wrap(text, font, maxW).slice(0, 3);
  O.save(); O.font = font;
  const tw = Math.max(...ls.map(l => O.measureText(l).width)), W = (tw + 150 * k) * (.25 + .75 * open), H = 64 * k + (ls.length - 1) * 50 * k;
  const x0 = cx - W / 2, x1 = cx + W / 2, sag = 7 * k;
  O.globalAlpha = clamp(open * 1.4);
  const end = (x, dir) => { O.fillStyle = '#b39a6c'; O.beginPath(); O.moveTo(x, cy - H / 2 + 6 * k); O.lineTo(x + dir * 34 * k, cy - H / 2 + 14 * k); O.lineTo(x + dir * 20 * k, cy); O.lineTo(x + dir * 34 * k, cy + H / 2 + 10 * k); O.lineTo(x, cy + H / 2 + 2 * k); O.closePath(); O.fill();
    O.fillStyle = '#8c7348'; O.beginPath(); O.ellipse(x + dir * 2 * k, cy + 4 * k, 6 * k, H / 2 - 2 * k, 0, 0, 7); O.fill(); };
  end(x0 + 4 * k, -1); end(x1 - 4 * k, 1);
  O.shadowColor = 'rgba(0,0,0,.45)'; O.shadowBlur = 14 * k; O.shadowOffsetY = 4 * k;
  O.beginPath(); O.moveTo(x0, cy - H / 2); O.quadraticCurveTo(cx, cy - H / 2 + sag, x1, cy - H / 2); O.lineTo(x1, cy + H / 2); O.quadraticCurveTo(cx, cy + H / 2 + sag, x0, cy + H / 2); O.closePath();
  const gr = O.createLinearGradient(0, cy - H / 2, 0, cy + H / 2); gr.addColorStop(0, '#f3e6c6'); gr.addColorStop(.5, '#ecdcb6'); gr.addColorStop(1, '#d9c497');
  O.fillStyle = gr; O.fill(); O.shadowColor = 'transparent';
  O.strokeStyle = 'rgba(110,80,40,.55)'; O.lineWidth = 1.5 * k; O.stroke();
  O.save(); O.beginPath(); O.rect(x0 + 8 * k, cy - H, W - 16 * k, H * 2); O.clip();
  O.globalAlpha = clamp((open - .75) / .25); O.fillStyle = '#3a2412'; O.textAlign = 'center'; O.textBaseline = 'middle';
  ls.forEach((l, i) => O.fillText(l, cx, cy + 5 * k + (i - (ls.length - 1) / 2) * 50 * k));
  O.restore(); O.restore();
}
function fitSize(s, px, maxW) { const g = (_m ||= mk(8, 8).getContext('2d')); let z = px; g.font = `600 ${z}px Cinzel`; while (g.measureText(s).width > maxW && z > 24) { z -= 4; g.font = `600 ${z}px Cinzel`; } return z; }

/** render satu frame gaya Kaca Patri */
export function renderGlass(ctx, plan, t, OW, OH) {
  const cv = init(), S = plan.scenes ?? [], tm = sgTiming(plan), vert = OH > OW;
  OVR.title = (plan.title || '').toUpperCase(); OVR.tsize = fitSize(OVR.title, 60, 1500);
  OVR.outro = (plan.outro || '').toUpperCase(); OVR.osize = fitSize(OVR.outro, 64, 1500); OVR.title2 = (plan.title || '').toUpperCase();
  if (vert) { OVR.title = ''; OVR.outro = ''; OVR.title2 = ''; }
  let vt = 7.8;
  if (plan.title && t < tm.introEnd) vt = Math.min(7.9, .4 + t * Math.min(4, Math.max(1.3, 7.3 / tm.introEnd)));
  else if (t >= tm.outroStart && plan.outro) vt = Math.min(56.4, 52.9 + (t - tm.outroStart) * 1.25);
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur), shot = sgSpec(S[i]).shot;
    vt = vtOf(shot, lt, dur);
    if (i === 0 && shot === 'window' && plan.title) vt = Math.max(vt, Math.min(9.5, 7.8 + lt));
  }
  render(vt);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  let k = OW / 1920, cy = 968 * OH / 1080, maxW = 1500 * k;
  if (!vert) ctx.drawImage(cv, 0, 0, OW, OH);
  else {
    ctx.fillStyle = '#0b0a0d'; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    for (const [y0, dir] of [[dy, -1], [dy + dh, 1]]) { const gr = ctx.createLinearGradient(0, y0, 0, y0 + dir * 70); gr.addColorStop(0, 'rgba(11,10,13,.0)'); gr.addColorStop(1, 'rgba(11,10,13,1)'); ctx.fillStyle = gr; ctx.fillRect(0, Math.min(y0, y0 + dir * 70), OW, 70); }
    if (plan.title) { ctx.fillStyle = '#e8d4a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const z = fitSize(plan.title.toUpperCase(), 64, OW - 140); ctx.font = `600 ${z}px Cinzel`; ctx.fillText(plan.title.toUpperCase(), OW / 2, dy - 130);
      ctx.strokeStyle = 'rgba(214,168,74,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(OW * .25, dy - 80); ctx.lineTo(OW * .75, dy - 80); ctx.stroke(); }
    k = 1.08; cy = dy + dh + 160; maxW = OW - 260;
    if (plan.outro && t >= tm.outroStart) {
      const a = ss(seg(t, tm.outroStart + .6, tm.outroStart + 1.6)), txt = plan.outro.toUpperCase();
      ctx.globalAlpha = a; ctx.fillStyle = '#f1dcae'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(255,190,90,.55)'; ctx.shadowBlur = 24;
      const ls = wrap(txt, '600 60px Cinzel', OW - 160).slice(0, 3); ctx.font = '600 60px Cinzel';
      ls.forEach((l, i) => ctx.fillText(l, OW / 2, dy + dh + 150 + (i - (ls.length - 1) / 2) * 76));
      ctx.shadowColor = 'transparent'; ctx.globalAlpha = 1;
    }
  }
  if (plan.showSubtitles !== false) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .3);
    if (c) { const open = Math.min(ss(seg(t, c.start - .05, c.start + .28)), 1 - ss(seg(t, c.end, c.end + .28))); banderole(ctx, c.text, k, OW / 2, cy, maxW, open); }
  }
  ctx.restore();
}

/** bunyi otomatis: denting kaca, langkah, pedang beradu, retak, las timah */
export function glassCues(plan) {
  const S = plan.scenes ?? [], tm = sgTiming(plan), out = [];
  if (plan.title) out.push({ t: .4, kind: 'shimmer', gain: .5 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = sgSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = SG_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh', gain: .3 });
    const hits = { knight: [[10.6, 'ping'], [11.1, 'ping']], duel: [[24.75, 'hit'], [26.25, 'hit'], [27.75, 'hit'], [29.25, 'hit']], blow: [[31.8, 'glitch']], ember: [[34.2, 'shimmer']], mend: [[41.75, 'tick'], [42.5, 'tick'], [43.25, 'tick'], [44.0, 'tick'], [44.6, 'ping']] }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .55 }); }
  });
  if (plan.outro) out.push({ t: tm.outroStart + .3, kind: 'shimmer', gain: .5 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
