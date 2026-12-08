// @ts-nocheck
// Sutradara gaya "Satu Garis" untuk Motion. Seluruh cerita digambar dengan satu garis tinta di kertas putih hangat, pena tak pernah terangkat:
// kamera mengikuti ujung pena, gambar berubah menjadi gambar berikutnya, dan di akhir kamera mundur — semua bagian ternyata satu wajah utuh.
// Diadaptasi dari Lemo-Opuscar (styles/one-line/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { render } from './film';

export const OL_SHOTS: Record<string, [number, number]> = {
  touch: [0.3, 4.4],    // pena menyentuh kertas kosong, tangan kecil menggenggam jari (awal, lahir, memulai)
  kite: [5.0, 9.0],     // garis naik menjadi benang dan layang-layang (masa kecil, bermain, mimpi)
  bike: [10.0, 13.6],    // garis menjadi sepeda yang melaju, dilepas (belajar, mandiri, melepaskan)
  love: [14.7, 19.6],   // dua profil wajah bertemu, satu garis untuk berdua — garis merah (cinta, kebersamaan, pasangan)
  house: [19.7, 22.9],  // garis menggambar rumah dengan jendela bundar (membangun hidup, keluarga, rumah)
  stop: [23.2, 26.6],   // garis berhenti, tinta merembes, air mata (kehilangan, duka, jeda)
  goes: [26.4, 30.2],   // garis berjalan lagi, menggambar anak (bangkit, melanjutkan, generasi baru)
  old: [30.3, 35.0],    // garis bergetar menuruni sisi wajah (menua, waktu berlalu, perjalanan panjang)
  reveal: [35.0, 39.7], // kamera mundur: semua gambar ternyata satu wajah orang tua (gambaran utuh, makna hidup)
  handoff: [40.0, 43.3],// pena berpindah ke tangan anak kecil (mewariskan, giliranmu, meneruskan)
};
export const OL_SHOT_IDS = Object.keys(OL_SHOTS);
export interface OneLineSpec { shot: string; }
export function cleanOneLine(o: any): OneLineSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: OL_SHOTS[o.shot] ? o.shot : 'bike' }; }
export function olSpec(sc) { return sc.oneline || { shot: 'bike' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function fitFont(lines, fam, size, maxW, min = 30) { const g = mctx(); let z = size; for (;;) { g.font = fam.replace('{s}', z); if (Math.max(...lines.map(l => g.measureText(l).width)) <= maxW || z <= min) return z; z -= 4; } }

export function olTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = OL_SHOTS[shot] || OL_SHOTS.bike; return clamp((b - a) / dur, .55, 1.6); }
const START = ['kite', 'bike', 'love', 'house', 'stop', 'goes', 'old', 'reveal', 'handoff'];
function offOf(shot, dur) { const [a, b] = OL_SHOTS[shot] || OL_SHOTS.bike; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = OL_SHOTS[shot] || OL_SHOTS.bike; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const INK = 'rgba(29,26,23,', PAPER = '#f4efe4';
function halo(ctx, text, x, y, w) { ctx.strokeStyle = 'rgba(244,239,228,0.92)'; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.filter = 'blur(3px)'; ctx.strokeText(text, x, y); ctx.filter = 'none'; }
/** tulisan tangan yang "ditulis" dari kiri ke kanan */
function written(ctx, lines, x, y0, font, size, write, alpha, align = 'center', col = .86) {
  ctx.save(); ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = alpha;
  lines.forEach((l, i) => {
    const y = y0 + i * size * 1.12, w = ctx.measureText(l).width, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    const k = clamp(write * lines.length - i);
    if (k <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 24, y - size * 1.3, (w + 48) * ss(k), size * 2); ctx.clip();
    halo(ctx, l, x, y, size * .26); ctx.fillStyle = INK + col + ')'; ctx.fillText(l, x, y); ctx.restore();
  });
  ctx.restore();
}
/** render satu frame gaya Satu Garis */
export function renderOneLine(ctx, plan, t, OW, OH) {
  const S = plan.scenes ?? [], tm = olTiming(plan), vert = OH > OW;
  let vt = 10, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(4.3, t * Math.max(1, 3.6 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(47.4, 42.6 + (t - tm.outroStart) * 1.2); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(olSpec(S[i]).shot, lt, dur);
  }
  const cv = render(vt);
  let cue = null, a = 0, wr = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .01 && t < q.end + .4);
    if (c) { cue = c; a = 1 - seg(t, c.end, c.end + .4); wr = seg(t, c.start, c.start + Math.min(.85, .2 + c.text.length * .017)); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const titleW = seg(t, .3, 1.9), titleA = 1 - seg(t, tm.introEnd - .4, tm.introEnd);
  const endW = seg(t, tm.outroStart + .5, tm.outroStart + 1.9);
  if (!vert) {
    ctx.drawImage(cv, 0, 0, OW, OH); const k = OW / 1920; ctx.scale(k, k);
    if (intro) { const ls = wrap(plan.title, '96px Sacramento', 900).slice(0, 2), z = fitFont(ls, '{s}px Sacramento', 96, 900); written(ctx, ls, 1830, 200, `${z}px Sacramento`, z, titleW, titleA, 'right', .9); }
    if (outro && plan.outro) { const ls = wrap(plan.outro, '84px Sacramento', 640).slice(0, 4), z = fitFont(ls, '{s}px Sacramento', 84, 640); written(ctx, ls, 1330, 400 - (ls.length - 1) * z * .4, `${z}px Sacramento`, z, endW, 1, 'left', .9); }
    if (cue && a > 0) { const ls = wrap(cue.text, '500 64px Caveat', 1500).slice(0, 2); written(ctx, ls, 960, 1080 - 66 - (ls.length - 1) * 72, '500 64px Caveat', 64, wr, a); }
  } else {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    // tepi kertas memudar ke kertas polos di atas & bawah
    for (const [y0, y1] of [[dy, dy + 60], [dy + dh, dy + dh - 60]]) { const gr = ctx.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, PAPER); gr.addColorStop(1, 'rgba(244,239,228,0)'); ctx.fillStyle = gr; ctx.fillRect(0, Math.min(y0, y1), OW, 60); }
    if (plan.title && !outro) { const ls = wrap(plan.title, '92px Sacramento', OW - 140).slice(0, 2), z = fitFont(ls, '{s}px Sacramento', 92, OW - 140); written(ctx, ls, OW / 2, dy - 60 - (ls.length - 1) * z * 1.12, `${z}px Sacramento`, z, intro ? titleW : 1, 1, 'center', .9); }
    if (outro && plan.outro) { const ls = wrap(plan.outro, '84px Sacramento', OW - 140).slice(0, 3), z = fitFont(ls, '{s}px Sacramento', 84, OW - 140); written(ctx, ls, OW / 2, dy + dh + 140, `${z}px Sacramento`, z, endW, 1, 'center', .9); }
    if (cue && a > 0) written(ctx, wrap(cue.text, '500 68px Caveat', OW - 140).slice(0, 4), OW / 2, dy + dh + 130, '500 68px Caveat', 68, wr, a);
  }
  ctx.restore();
}

/** bunyi otomatis: ketukan pena, goresan, lonceng kecil saat pena berpindah tangan */
export function oneLineCues(plan) {
  const S = plan.scenes ?? [], tm = olTiming(plan), out = [];
  if (plan.title) out.push({ t: .2, kind: 'tick', gain: .4 }, { t: .4, kind: 'scribble', gain: .35 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = olSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = OL_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    out.push({ t: st + .05, kind: 'scribble', gain: .25 });
    const hits = {
      touch: [[.9, 'tick']], kite: [[6.6, 'whoosh-soft']], bike: [[10.6, 'whoosh-soft'], [12.4, 'ping']], love: [[17.5, 'shimmer']], house: [[21.0, 'pop']],
      stop: [[23.8, 'drop']], goes: [[26.85, 'tick'], [28.5, 'pop']], old: [[31.2, 'whoosh-soft']], reveal: [[35.3, 'riser'], [38.5, 'shimmer']], handoff: [[41.1, 'pop'], [41.7, 'ping']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) out.push({ t: tm.outroStart + .5, kind: 'scribble', gain: .45 }, { t: tm.outroStart + 1.8, kind: 'ping', gain: .35 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
