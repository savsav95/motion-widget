// @ts-nocheck
// Sutradara gaya "Cetak Risograph" untuk Motion. Cetakan riso tiga tinta (Biru, Kuning, Pink neon) yang saling menimpa,
// meleset registrasi, titik raster & butir tinta; kota dicetak biru dulu, tiap tempat menambah satu pelat warna.
// Diadaptasi dari Lemo-Opuscar (styles/risograph/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { init, render, OVR } from './wrap';

export const RS_SHOTS: Record<string, [number, number]> = {
  bell: [0, 2],          // close-up bel sepeda berdering (panggilan, awal hari, tanda mulai)
  street: [2, 8],        // bersepeda pelan di kota yang masih biru & mengantuk (rutinitas, pagi, sebelum ada perubahan)
  bakery: [8, 16],       // toko roti buka, warna kuning masuk, roti diserahkan tanpa berhenti (hal baik pertama, menerima sesuatu)
  park: [16, 19],        // taman luas, tokoh kecil masuk, warna pink (tempat baru, suasana lapang)
  pigeons: [19.2, 21.5], // kawanan merpati terbang (kejutan, keramaian, kebebasan)
  passenger: [21.5, 24], // merpati hinggap di keranjang, jadi penumpang (teman baru, ikut serta, hal tak terduga)
  sun: [24, 26.2],       // lingkaran pink menelan layar lalu jadi matahari di sungai (perubahan besar, puncak)
  stop: [26, 29],        // berhenti di tepi sungai, warna-warna meleset lalu klik kembali (jeda, merenung, sadar)
  share: [29, 32],       // duduk di tembok, berbagi roti dengan merpati (berbagi, kebersamaan, hasil)
  pull: [32, 35.9],      // kamera mundur: ternyata selembar kertas keluar dari mesin cetak ke tumpukan (gambaran besar, ternyata)
};
export const RS_SHOT_IDS = Object.keys(RS_SHOTS);
export interface RisoSpec { shot: string; }
export function cleanRiso(o: any): RisoSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: RS_SHOTS[o.shot] ? o.shot : 'street' }; }
export function rsSpec(sc) { return sc.riso || { shot: 'street' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function fit(s, wt, px, maxW, fam) { const g = mctx(); let z = px; g.font = `${wt} ${z}px ${fam}`; while (g.measureText(s).width > maxW && z > 28) { z -= 4; g.font = `${wt} ${z}px ${fam}`; } return z; }

export function rsTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 2.4, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = RS_SHOTS[shot] || RS_SHOTS.street; return clamp((b - a) / dur, .55, 1.6); }
// shot yang punya aksi penting di awal ditahan dari awal; lainnya diambil bagian tengah
const START = ['bell', 'park', 'pigeons', 'passenger', 'sun', 'stop', 'pull'];
function offOf(shot, dur) { const [a, b] = RS_SHOTS[shot] || RS_SHOTS.street; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = RS_SHOTS[shot] || RS_SHOTS.street; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const PAPER = '#f6f1e6', BLUE = '#0078bf', PINK = '#ff48b0';

/** render satu frame gaya Risograph */
export function renderRiso(ctx, plan, t, OW, OH) {
  const cv = init(), S = plan.scenes ?? [], tm = rsTiming(plan), vert = OH > OW;
  let vt = 8.5, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(5.4, .9 + t * Math.max(1, 4.5 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(39.95, 36 + (t - tm.outroStart) * 1.1); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(rsSpec(S[i]).shot, lt, dur);
  }
  OVR.title = intro && !vert ? (plan.title || '').toUpperCase() : '';
  OVR.sub = '';
  OVR.outro = outro ? (vert ? '' : (plan.outro || '').toUpperCase()) : '';
  if (outro && !vert) OVR.title = (plan.title || '');
  // subtitle
  let sub = null, open = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .25);
    if (c) { sub = c.text; open = Math.min(ss(seg(t, c.start - .05, c.start + .2)), 1 - ss(seg(t, c.end, c.end + .25))); }
  }
  render(vt, vert ? null : sub, open);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) ctx.drawImage(cv, 0, 0, OW, OH);
  else {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, OW, OH);
    const sw = 1140, sx = Math.round((1920 - sw) / 2), dy = Math.round(OH * .2), dh = Math.round(OW * 1080 / sw);
    ctx.drawImage(cv, sx, 0, sw, 1080, 0, dy, OW, dh);
    // judul dicetak dua pelat (biru + pink meleset) di atas
    const ttl = (plan.title || '').toUpperCase();
    if (ttl) {
      const z = fit(ttl, 800, 84, OW - 120, '"Bricolage Grotesque"'), ls = wrap(ttl, `800 ${z}px "Bricolage Grotesque"`, OW - 120).slice(0, 2);
      ctx.font = `800 ${z}px "Bricolage Grotesque"`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ls.forEach((l, i) => { const y = dy - 70 - (ls.length - 1 - i) * z * 1.02;
        ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = BLUE; ctx.fillText(l, OW / 2 + 4, y + 2); ctx.fillStyle = PINK; ctx.fillText(l, OW / 2 - 4, y - 2); ctx.globalCompositeOperation = 'source-over'; });
    }
    let txt = null, a = 1;
    if (outro) { txt = (plan.outro || '').toUpperCase(); a = ss(seg(t, tm.outroStart + .3, tm.outroStart + 1.1)); }
    else if (sub) { txt = sub; a = open; }
    if (txt && a > 0) {
      const big = outro, font = big ? '800 64px "Bricolage Grotesque"' : '500 46px Jost', lh = big ? 72 : 60, ls = wrap(txt, font, OW - 180).slice(0, 3);
      ctx.font = font; const w = Math.max(...ls.map(l => ctx.measureText(l).width)) + 70, h = 40 + ls.length * lh, y = dy + dh + 70;
      ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(OW / 2 - w / 2, y, w, h, 8); ctx.fill();
      ctx.fillStyle = big ? PINK : BLUE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ls.forEach((l, i) => ctx.fillText(l, OW / 2, y + 20 + lh * (i + .5) + 2));
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/** bunyi otomatis: bel sepeda, kepak merpati, rem, kertas keluar mesin */
export function risoCues(plan) {
  const S = plan.scenes ?? [], tm = rsTiming(plan), out = [];
  if (plan.title) out.push({ t: .3, kind: 'ping', gain: .5 }, { t: Math.min(tm.introEnd - .2, 1.2), kind: 'hit', gain: .45 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = rsSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = RS_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'whoosh', gain: .28 });
    const hits = { bell: [[1.0, 'ping']], bakery: [[8.0, 'hit'], [12.0, 'pop'], [13.0, 'ping']], park: [[16.0, 'hit']], pigeons: [[19.5, 'ping'], [20.0, 'whoosh']], passenger: [[22.05, 'pop']], sun: [[24.0, 'whoosh']], stop: [[26.0, 'tick'], [28.0, 'hit']], share: [[29.5, 'pop']], pull: [[32.6, 'whoosh'], [35.4, 'tick']] }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) out.push({ t: tm.outroStart + .2, kind: 'hit', gain: .45 }, { t: tm.outroStart + 2.0, kind: 'ping', gain: .4 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
