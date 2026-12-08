// @ts-nocheck
// Sutradara gaya "Anime 80-an" untuk Motion. Animasi sel Jepang 1980-an: garis tebal, bayangan dua nada, cahaya neon tembus (tōka-kō),
// hujan kota malam, gambar diam dramatis, garis kecepatan, gerak 12 fps, lalu seluruh gambar lewat efek layar TV tabung (CRT, scanline, bloom).
// Diadaptasi dari Lemo-Opuscar (styles/cel-anime-80s/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { render, OVR } from './film';

export const CA_SHOTS: Record<string, [number, number]> = {
  crane: [0.6, 4.1],       // kamera turun dari langit, atap, neon, ke gadis di sudut jalan hujan (latar kota, malam, awal cerita)
  tape: [4.14, 7.2],       // kaset di tangan bersarung (benda penting, misi, pesan)
  eyes: [7.24, 10.3],      // mata gadis terbuka dari dekat (tekad, siap, fokus)
  side: [14.48, 18.6],     // gadis melaju dengan motor di jalan neon, tampak samping (perjalanan, bergerak cepat)
  rear: [18.62, 20.67],    // dari belakang menembus lorong neon (menuju tujuan, maju terus)
  bust: [20.69, 22.74],    // wajah disapu cahaya neon (berpikir, serius, suasana kota)
  wheel: [22.76, 24.8],    // roda menyibak genangan air (detail, kecepatan, hujan)
  highway: [24.83, 26.88], // jalan layang lebar, roket di kejauhan (tujuan terlihat, jarak jauh)
  bridge: [26.9, 28.95],   // jembatan angkat mulai naik di depan (hambatan, bahaya, peringatan)
  throttle: [28.97, 31.0], // gas diputar, jarum takometer ke zona merah (nekat, keputusan berani, tancap gas)
  charge: [31.03, 33.08],  // melaju lurus ke kamera, lampu makin besar, kilat putih (puncak, all-out)
  jump: [33.1, 37.2],      // melompati celah jembatan, gambar diam dramatis (momen heroik, lompatan besar)
  land: [37.24, 39.29],    // mendarat, percikan api, kamera bergetar (berhasil melewati, benturan)
  dawnride: [39.31, 41.36],// melaju di bawah langit fajar (lega, harapan, pagi)
  handoff: [41.38, 42.7],  // kaset diserahkan dari tangan ke tangan (menyerahkan, tugas selesai, kepercayaan)
  deck: [43.45, 45.5],     // tombol PLAY ditekan, jarum VU bergerak (dimulai, diputar, aktif)
  liftoff: [45.52, 49.64], // roket lepas landas di pagi hari (peluncuran, impian terwujud, naik tinggi)
  smile: [49.66, 53.77],   // senyum gadis di cahaya pagi (bahagia, puas, akhir)
};
export const CA_SHOT_IDS = Object.keys(CA_SHOTS);
export interface CelSpec { shot: string; }
export function cleanCel(o: any): CelSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: CA_SHOTS[o.shot] ? o.shot : 'side' }; }
export function caSpec(sc) { return sc.cel || { shot: 'side' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function width(s, font) { const g = mctx(); g.font = font; return g.measureText(s).width; }

export function caTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = CA_SHOTS[shot] || CA_SHOTS.side; return clamp((b - a) / dur, .55, 1.6); }
const START = ['crane', 'side', 'bridge', 'throttle', 'charge', 'jump', 'land', 'handoff', 'deck', 'liftoff'];
function offOf(shot, dur) { const [a, b] = CA_SHOTS[shot] || CA_SHOTS.side; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = CA_SHOTS[shot] || CA_SHOTS.side; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const SUBF = s => `600 ${s}px "Barlow Semi Condensed"`;
function subText(c, lines, cx, yBottom, size) {
  c.save(); c.font = SUBF(size); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const lh = size * 1.12;
  lines.forEach((l, i) => {
    const y = yBottom - (lines.length - 1 - i) * lh;
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 10; c.shadowOffsetY = 3;
    c.strokeStyle = '#120a1e'; c.lineWidth = size * .17; c.strokeText(l, cx, y);
    c.shadowColor = 'transparent'; c.fillStyle = '#fff0a0'; c.fillText(l, cx, y);
  });
  c.restore();
}
/** render satu frame gaya Anime 80-an */
export function renderCel(ctx, plan, t, OW, OH) {
  const S = plan.scenes ?? [], tm = caTiming(plan), vert = OH > OW;
  let vt = 15, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(14.4, 10.34 + t * Math.max(1, 2.6 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(58.9, 53.79 + (t - tm.outroStart)); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(caSpec(S[i]).shot, lt, dur);
  }
  const T = (plan.title || '').toUpperCase();
  OVR.title = T; OVR.sub = ''; OVR.vert = vert; OVR.label = T.length <= 18 ? T : T.slice(0, 17) + '…';
  OVR.end = plan.outro ? wrap(plan.outro.toUpperCase(), SUBF(64), vert ? 980 : 1500).slice(0, 3) : [];
  let cue = null;
  if (plan.showSubtitles !== false && !intro && !outro) cue = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end) || null;
  const subs = cue && !vert ? (c => subText(c, wrap(cue.text, SUBF(54), 1600).slice(0, 2), 960, 1080 - 96, 54)) : null;
  const cv = render(vt, subs);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) ctx.drawImage(cv, 0, 0, OW, OH);
  else {
    const bg = ctx.createLinearGradient(0, 0, 0, OH); bg.addColorStop(0, '#03021a'); bg.addColorStop(.55, '#0d0a36'); bg.addColorStop(1, '#2a0d3a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    ctx.fillStyle = '#ff3fa4'; ctx.fillRect(0, dy - 4, OW, 4); ctx.fillRect(0, dy + dh, OW, 4);
    if (T && !intro && !outro) {
      const ls = wrap(T, 'italic 900 96px Kanit', OW - 120).slice(0, 2), z = Math.min(96, Math.floor(96 * (OW - 120) / Math.max(1, ...ls.map(l => width(l, 'italic 900 96px Kanit')))));
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.font = `italic 900 ${z}px Kanit`;
      ls.forEach((l, i) => { const y = dy - 70 - (ls.length - 1 - i) * z * 1.1;
        const gr = ctx.createLinearGradient(0, y - z * .8, 0, y); gr.addColorStop(0, '#e8f6ff'); gr.addColorStop(.46, '#7fc8ff'); gr.addColorStop(.5, '#ffffff'); gr.addColorStop(.54, '#3a2a7a'); gr.addColorStop(.8, '#ff6aa0'); gr.addColorStop(1, '#ffd08a');
        ctx.strokeStyle = '#120830'; ctx.lineWidth = 12; ctx.strokeText(l, OW / 2, y); ctx.strokeStyle = '#ff3fa4'; ctx.lineWidth = 5; ctx.strokeText(l, OW / 2, y); ctx.fillStyle = gr; ctx.fillText(l, OW / 2, y); });
    }
    if (cue) { const ls = wrap(cue.text, SUBF(62), OW - 140).slice(0, 4); subText(ctx, ls, OW / 2, dy + dh + 110 + (ls.length - 1) * 62 * 1.12, 62); }
  }
  ctx.restore();
}

/** bunyi otomatis: deru motor, cipratan, alarm jembatan, benturan, tombol PLAY, roket */
export function celCues(plan) {
  const S = plan.scenes ?? [], tm = caTiming(plan), out = [];
  if (plan.title) out.push({ t: .05, kind: 'glitch', gain: .4 }, { t: .3, kind: 'riser', gain: .5 }, { t: Math.max(.6, tm.introEnd - 1.2), kind: 'shimmer', gain: .5 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = caSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = CA_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh-soft', gain: .25 });
    const hits = {
      crane: [[1.0, 'whoosh-soft']], tape: [[6.9, 'tick']], eyes: [[7.75, 'ping']], side: [[14.6, 'whoosh'], [16.6, 'whoosh']], rear: [[18.7, 'whoosh']],
      bust: [[21.0, 'swipe']], wheel: [[22.8, 'splash']], highway: [[25.0, 'whoosh-soft']], bridge: [[26.9, 'warning']],
      throttle: [[29.2, 'riser']], charge: [[31.1, 'whoosh'], [32.59, 'hit']], jump: [[33.1, 'hit'], [33.3, 'whoosh-soft']], land: [[37.24, 'hit'], [37.3, 'glitch']],
      dawnride: [[39.4, 'whoosh-soft']], handoff: [[41.6, 'pop']], deck: [[43.8, 'tick'], [44.0, 'glitch']], liftoff: [[45.67, 'riser'], [45.8, 'hit']], smile: [[50.2, 'shimmer']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) out.push({ t: tm.outroStart + .1, kind: 'shimmer', gain: .5 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
