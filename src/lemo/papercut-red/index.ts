// @ts-nocheck
// Sutradara gaya "Guntingan Kertas Merah" untuk Motion. Seni gunting kertas merah: tokoh, rumah dan makhluk dari kertas merah
// berukir, desa malam kertas nila, jendela kertas yang menyala dari belakang, bunga kertas dilipat-digunting-dibuka, gerak 12 fps.
// Diadaptasi dari Lemo-Opuscar (styles/papercut-red/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { init, render, OVR } from './film';
import { subBanner } from './hud';

export const PR_SHOTS: Record<string, [number, number]> = {
  snip: [0.0, 2.6],      // gunting memotong lembar kertas merah dari dekat (mulai berkarya, persiapan, detail)
  village: [7.0, 12.0],  // desa malam kertas, kamera menyusur rumah-rumah sampai gadis di jendela (latar, pada suatu malam)
  rise: [12.0, 17.0],    // makhluk raksasa bangkit dari gunung, lampu rumah padam satu per satu (ancaman, bahaya datang, takut)
  eye: [17.0, 19.5],     // kamar gelap, mata gadis berkedip (sendirian, cemas, berpikir)
  decide: [19.5, 24.0],  // gadis mengambil kertas merah, menyalakan lilin, membunyikan kerincingan (ide, keputusan, persiapan)
  fold: [24.0, 27.0],    // kertas dilipat berkali-kali (proses, langkah demi langkah, ketelitian)
  cut: [26.4, 31.25],    // kertas digunting lalu dibuka jadi bunga merah besar (hasil karya, kejutan, mekar)
  glow: [31.25, 34.0],   // bunga ditempel di jendela, menyala, lampion berdatangan (harapan, terang, bersatu)
  flee: [34.0, 38.0],    // petasan dan kembang api, makhluk ketakutan lalu kabur (kemenangan, masalah teratasi, perayaan)
  dawn: [38.0, 40.8],    // fajar, desa siang berwarna cerah (awal baru, damai, pagi)
  asleep: [40.2, 42.45], // gadis tertidur tenang (lega, istirahat, akhir bahagia)
};
export const PR_SHOT_IDS = Object.keys(PR_SHOTS);
export interface PaperRedSpec { shot: string; }
export function cleanPaperRed(o: any): PaperRedSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: PR_SHOTS[o.shot] ? o.shot : 'village' }; }
export function prSpec(sc) { return sc.paperRed || { shot: 'village' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function width(s, font) { const g = mctx(); g.font = font; return g.measureText(s).width; }
function split2(s) { const w = s.split(' '); if (w.length < 2) return [s, '']; let best = 1, bd = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }

export function prTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = PR_SHOTS[shot] || PR_SHOTS.village; return clamp((b - a) / dur, .55, 1.6); }
const START = ['snip', 'rise', 'decide', 'fold', 'cut', 'glow', 'flee', 'dawn'];
function offOf(shot, dur) { const [a, b] = PR_SHOTS[shot] || PR_SHOTS.village; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = PR_SHOTS[shot] || PR_SHOTS.village; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const PAPER = '#efe4c8', RED = '#d2201f';
let CV = null, CG = null;
/** render satu frame gaya Guntingan Kertas Merah */
export function renderPaperRed(ctx, plan, t, OW, OH) {
  init();
  if (!CV) { CV = document.createElement('canvas'); CV.width = 1920; CV.height = 1080; CG = CV.getContext('2d'); }
  const S = plan.scenes ?? [], tm = prTiming(plan), vert = OH > OW;
  let vt = 8, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(6.4, 2.5 + t * Math.max(1, 3.9 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(48.9, 44.2 + (t - tm.outroStart) * 1.5); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(prSpec(S[i]).shot, lt, dur);
  }
  const T = (plan.title || '').toUpperCase(), O = plan.outro || '';
  OVR.vert = vert;
  if (T) { const one = width(T, '800 250px Fraunces') <= (vert ? 960 : 1200) || !T.includes(' '); const [a, b] = one ? [T, ''] : split2(T); OVR.t1 = a; OVR.t2 = b; }
  else { OVR.t1 = ''; OVR.t2 = ''; }
  OVR.tag = ''; OVR.end = O.toUpperCase();
  render(CG, vt);
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .2);
    if (c) { cue = c; const u = Math.floor((t - c.start + .05) * 12) / 12; a = Math.min(1, (c.end + .2 - t) / .2); cue.drop = u < .08 ? -14 : u < .16 ? -5 : 0; }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    if (cue && a > 0) {
      const b = subBanner(wrap(cue.text, '600 48px Fraunces', 1450).slice(0, 2), 48);
      CG.save(); CG.setTransform(1, 0, 0, 1, 0, 0); CG.globalAlpha = a; CG.shadowColor = 'rgba(30,4,8,.45)'; CG.shadowBlur = 8; CG.shadowOffsetX = 3; CG.shadowOffsetY = 5;
      CG.drawImage(b.c, 960 - b.w / 2, 1080 - 56 - b.h + cue.drop, b.w, b.h); CG.restore();
    }
    ctx.drawImage(CV, 0, 0, OW, OH);
  } else {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(CV, sx, 0, sw, 1080, 0, dy, OW, dh);
    // pita merah bergerigi di tepi potongan
    ctx.fillStyle = RED;
    for (const y of [dy - 14, dy + dh]) { ctx.beginPath(); ctx.moveTo(0, y); for (let x = 0; x <= OW; x += 18) ctx.lineTo(x, y + (x / 18 % 2 ? 14 : 4)); ctx.lineTo(OW, y + 14); ctx.lineTo(0, y + 14); ctx.fill(); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (T && !intro) { const ls = wrap(T, '800 84px Fraunces', OW - 140).slice(0, 2); const z = Math.min(84, Math.floor(84 * (OW - 140) / Math.max(1, ...ls.map(l => width(l, '800 84px Fraunces'))))); ctx.font = `800 ${z}px Fraunces`; ctx.fillStyle = RED; ls.forEach((l, i) => ctx.fillText(l, OW / 2, dy - 70 - (ls.length - 1 - i) * z * 1.1)); }
    let txt = null, al = 1, drop = 0;
    if (outro) { txt = null; }
    else if (cue) { txt = cue.text; al = a; drop = cue.drop; }
    if (txt && al > 0) {
      const b = subBanner(wrap(txt, '600 60px Fraunces', OW - 240).slice(0, 4), 60), k = Math.min(1, (OW - 40) / b.w);
      ctx.globalAlpha = al; ctx.shadowColor = 'rgba(30,4,8,.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 5;
      ctx.drawImage(b.c, OW / 2 - b.w * k / 2, dy + dh + 70 + drop, b.w * k, b.h * k);
      ctx.globalAlpha = 1; ctx.shadowColor = 'transparent';
    }
  }
  ctx.restore();
}

/** bunyi otomatis: gunting, kertas dilipat, dentum langkah makhluk, petasan, kembang api, burung pagi */
export function paperRedCues(plan) {
  const S = plan.scenes ?? [], tm = prTiming(plan), out = [];
  if (plan.title) { out.push({ t: .15, kind: 'tick', gain: .5 }, { t: .6, kind: 'tick', gain: .5 }); const at = v => (v - 2.5) / Math.max(1, 3.9 / tm.introEnd); out.push({ t: Math.max(.3, at(3.0)), kind: 'paper', gain: .5 }, { t: Math.max(.4, at(3.95)), kind: 'pop', gain: .5 }); }
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = prSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = PR_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh-soft', gain: .25 });
    const hits = {
      snip: [[.25, 'tick'], [1.0, 'tick'], [1.75, 'tick'], [2.62, 'paper']],
      village: [[7.2, 'whoosh-soft']],
      rise: [[12.0, 'hit'], [13.2, 'hit'], [14.0, 'hit'], [15.0, 'hit'], [16.0, 'hit']],
      eye: [[18.3, 'tick']],
      decide: [[21.76, 'paper'], [22.5, 'ping'], [23.28, 'tick']],
      fold: [[24.0, 'paper'], [25.0, 'paper'], [26.0, 'paper']],
      cut: [[27.0, 'tick'], [27.75, 'tick'], [28.5, 'tick'], [30.0, 'paper'], [31.0, 'shimmer']],
      glow: [[31.55, 'pop'], [32.0, 'shimmer'], [32.5, 'pop'], [33.4, 'hit']],
      flee: [[34.1, 'hit'], [34.6, 'hit'], [35.4, 'hit'], [35.5, 'splash'], [36.25, 'splash'], [37.0, 'splash']],
      dawn: [[38.1, 'paper'], [39.2, 'ping'], [40.3, 'ping']],
      asleep: [[40.9, 'whoosh-soft']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) out.push({ t: tm.outroStart + (46 - 44.2) / 1.5, kind: 'paper', gain: .5 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
