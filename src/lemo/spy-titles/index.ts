// @ts-nocheck
// Sutradara gaya "Judul Film Mata-mata" untuk Motion. Gaya judul film mata-mata 1960-an: tinta datar di atas kertas, tepi guntingan tangan,
// siluet agen dan kurir dalam profil, huruf kredit menjadi bangunan (pilar, gerbong kereta), potongan diagonal 30°, merah–mustard–hitam–krem.
// Diadaptasi dari Lemo-Opuscar (styles/spy-titles/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { render, drawSub, OVR } from './film';
import { HIT, T } from './story';

export const SP_SHOTS: Record<string, [number, number]> = {
  keyhole: [0.05, 2.2],          // lubang kunci merah di atas hitam, terbelah diagonal (misteri, rahasia, pembuka)
  credits: [2.27, 4.98],         // kisi diagonal merah, kata-kata judul meluncur masuk (pengumuman, judul, babak baru)
  velvet: [5.0, 7.25],           // kunci di atas beludru dicuri tangan kurir (pencurian, sesuatu berharga diambil)
  chase: [7.27, 9.53],           // agen masuk, mengerem, menoleh, lalu berlari mengejar (mengejar, mulai bergerak)
  airport: [9.55, 13.1],         // huruf raksasa jadi pilar bandara, agen bersembunyi di balik huruf (bersembunyi, mengintai)
  plane: [13.18, 16.75],         // agen berjalan, pesawat lepas landas (menyelinap, berangkat, jejak hilang)
  train: [16.8, 21.75],          // kata-kata jadi gerbong kereta, agen melompat antar gerbong, waktu membeku (aksi, rintangan, lompatan)
  casino: [21.8, 24.95],         // roda rolet, kunci dipertaruhkan (taruhan, peluang, risiko)
  pupil: [24.3, 25.85],          // bola mata mengawasi lalu jadi bulan (diawasi, waspada)
  roof: [25.9, 31.3],            // kejar-kejaran di atap di depan bulan, terpojok, melompat, kunci tertangkap (puncak, berhasil)
};
export const SP_SHOT_IDS = Object.keys(SP_SHOTS);
export interface SpySpec { shot: string; }
export function cleanSpy(o: any): SpySpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: SP_SHOTS[o.shot] ? o.shot : 'chase' }; }
export function spSpec(sc) { return sc.spy || { shot: 'chase' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function width(s, font) { const g = mctx(); g.font = font; return g.measureText(s).width; }

export function spTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro || plan.title ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = SP_SHOTS[shot] || SP_SHOTS.chase; return clamp((b - a) / dur, .55, 1.6); }
const START = ['keyhole', 'credits', 'velvet', 'chase', 'airport', 'plane', 'train', 'casino', 'roof'];
function offOf(shot, dur) { const [a, b] = SP_SHOTS[shot] || SP_SHOTS.chase; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = SP_SHOTS[shot] || SP_SHOTS.chase; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

/** judul (1–3 kata) jadi kata-kata kredit pembuka; lebih dari 3 kata digabung */
function titleWords(title) {
  const w = (title || '').toUpperCase().split(/\s+/).filter(Boolean);
  if (!w.length) return ['A', 'MOTION', 'PICTURE'];
  if (w.length <= 3) return w;
  const a = Math.ceil(w.length / 3), out = []; for (let i = 0; i < w.length; i += a) out.push(w.slice(i, i + a).join(' '));
  return out.slice(0, 3);
}
/** render satu frame gaya Judul Film Mata-mata */
export function renderSpy(ctx, plan, t, OW, OH) {
  const S = plan.scenes ?? [], tm = spTiming(plan), vert = OH > OW;
  let vt = 12, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(4.6, t * Math.max(1, 4.3 / tm.introEnd)); }
  else if ((plan.outro || plan.title) && t >= tm.outroStart) { outro = true; vt = Math.min(44.0, T.endCard - .05 + (t - tm.outroStart)); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(spSpec(S[i]).shot, lt, dur);
  }
  OVR.words = titleWords(plan.title); OVR.title = (plan.title || '').toUpperCase();
  OVR.vert = vert; OVR.end = plan.outro ? wrap(plan.outro.toUpperCase(), '92px "League Gothic"', vert ? 1000 : 1500).slice(0, 2) : [];
  const cv = render(vt);
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start && t < q.end + .1);
    if (c) { cue = c; a = Math.min(seg(t, c.start, c.start + .18), 1 - seg(t, c.end - .05, c.end + .1)); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    if (cue && a > 0) { const ls = wrap(cue.text, '600 54px "League Spartan"', 1580).slice(0, 2); ls.forEach((l, i) => drawSub(cv.getContext('2d'), l, a, false, 54, 96, 980 - (ls.length - 1 - i) * 96, 1700)); }
    ctx.drawImage(cv, 0, 0, OW, OH);
  } else {
    ctx.fillStyle = '#1b1714'; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    ctx.fillStyle = '#d23a22'; ctx.save(); ctx.translate(0, dy + dh + 18); ctx.rotate(-Math.PI / 30); ctx.fillRect(-40, 0, OW + 80, 10); ctx.restore();
    if (plan.title && !intro && !outro) {
      const f = '120px "League Gothic"', ls = wrap(OVR.title, f, OW - 120).slice(0, 2), z = Math.min(120, Math.floor(120 * (OW - 120) / Math.max(1, ...ls.map(l => width(l, f)))));
      ctx.font = `${z}px "League Gothic"`; ctx.textAlign = 'center'; ctx.fillStyle = '#efe4c9'; ls.forEach((l, i) => ctx.fillText(l, OW / 2, dy - 60 - (ls.length - 1 - i) * z * .95));
    }
    if (cue && a > 0) { const ls = wrap(cue.text, '600 52px "League Spartan"', OW - 240).slice(0, 4); ls.forEach((l, i) => drawSub(ctx, l, a, false, 52, 70, dy + dh + 150 + i * 96, OW - 200)); }
  }
  ctx.restore();
}

/** bunyi otomatis: gunting, kartu ditampar, langkah, desing, rolet, bulan, kunci tertangkap */
export function spyCues(plan) {
  const S = plan.scenes ?? [], tm = spTiming(plan), out = [];
  if (plan.title) { const k = Math.max(1, 4.3 / tm.introEnd), at = v => v / k; out.push({ t: .08, kind: 'paper', gain: .5 }, { t: at(HIT.split), kind: 'swipe', gain: .5 }); T.words.forEach(w => out.push({ t: at(w), kind: 'hit', gain: .45 })); }
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = spSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = SP_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'swipe', gain: .25 });
    const hits = {
      keyhole: [[.08, 'paper'], [HIT.split, 'swipe']], credits: [...T.words.map(w => [w, 'hit'])], velvet: [[HIT.snatch, 'whoosh'], [HIT.snatch + .03, 'ping']],
      chase: [[T.skid, 'swipe'], [T.lookBack, 'paper'], [T.dash, 'whoosh-soft']], airport: [[T.hide, 'hit'], [T.unhide, 'paper']], plane: [[T.planeUp, 'riser']],
      train: [[T.jump1, 'pop'], [T.jump2, 'pop'], [T.freeze, 'hit'], [T.land3, 'pop']], casino: [[T.roulette, 'tick'], [T.keyBet, 'drop']], pupil: [[HIT.pupil, 'ping'], [HIT.moon, 'whoosh-soft']],
      roof: [[T.edge, 'swipe'], [T.toss, 'whoosh'], [T.catch, 'hit'], [T.catch + .03, 'ping']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro || plan.title) out.push({ t: tm.outroStart + .05, kind: 'whoosh', gain: .5 }, { t: tm.outroStart + .4, kind: 'hit', gain: .5 }, { t: tm.outroStart + .8, kind: 'paper', gain: .4 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
