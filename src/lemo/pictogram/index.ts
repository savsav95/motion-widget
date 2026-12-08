// @ts-nocheck
// Sutradara gaya "Piktogram Bergerak" untuk Motion. Piktogram rata ala rambu (payung, tetes hujan, matahari, jejak kaki)
// di atas pola grid lima warna, huruf tebal yang naik dari balik garis, transisi baris/kolom/kotak yang bergeser seirama ketukan.
// Diadaptasi dari Lemo-Opuscar (styles/pictogram-motion/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { render, palAt, OVR } from './film';

export const PG_SHOTS: Record<string, [number, number]> = {
  rain: [0.0, 2.45],    // hujan turun, payung kuning mengembang (awal, perlindungan, siap siaga)
  bus: [2.5, 6.35],     // bus datang ke halte, matahari muncul, penumpang naik dan payung tertinggal (lupa, perubahan cuaca)
  allday: [10.5, 13.45],// bus melaju seharian, nama halte berkelebat; tulisan SEHARIAN (waktu berlalu, perjalanan)
  clock: [13.5, 16.45], // kartu jam 10:00, 14:00, 18:00, payung tetap di kursi (rutinitas, menunggu, jam)
  depot: [16.5, 18.45], // halte terakhir, matahari terbenam, bulan naik (akhir hari, selesai)
  lost: [18.5, 21.45],  // kartu BARANG TEMUAN, payung diberi nomor (kehilangan, dicatat, disimpan)
  shelf: [21.5, 24.95], // kamera mundur: rak berisi 313 payung, angka menghitung naik (jumlah besar, angka, tumpukan)
  days: [25.0, 27.95],  // hari demi hari cerah, tak pernah hujan (menunggu lama, sia-sia)
  storm: [28.0, 30.95], // petir membelah rak, BADAI dan hujan deras (krisis, masalah datang tiba-tiba)
  split: [31.0, 33.95], // layar terbelah: orang basah menunggu vs payung kering di gudang (kontras, ironi, ketimpangan)
  shutter: [34.0, 36.45],// rolling door terbuka, papan TUTUP berbalik jadi AMBIL GRATIS (solusi, berbagi, membuka diri)
  bloom: [36.5, 40.45], // ratusan payung mekar serentak jadi pola (bersatu, gotong royong, ledakan positif)
  route: [40.5, 43.95], // payung mengalir ke setiap halte di sepanjang jalur (menyebar, dampak luas)
  morning: [44.0, 46.45],// pagi berikutnya, seseorang berjalan di bawah payung dalam hujan (kembali, harapan, keesokan)
};
export const PG_SHOT_IDS = Object.keys(PG_SHOTS);
export interface PictoSpec { shot: string; }
export function cleanPicto(o: any): PictoSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: PG_SHOTS[o.shot] ? o.shot : 'rain' }; }
export function pgSpec(sc) { return sc.pictogram || { shot: 'rain' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

export function pgTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = PG_SHOTS[shot] || PG_SHOTS.rain; return clamp((b - a) / dur, .55, 1.6); }
const START = ['rain', 'bus', 'allday', 'clock', 'depot', 'lost', 'shelf', 'storm', 'split', 'shutter', 'bloom', 'route', 'morning'];
function offOf(shot, dur) { const [a, b] = PG_SHOTS[shot] || PG_SHOTS.rain; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = PG_SHOTS[shot] || PG_SHOTS.rain; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

const CREAM = '#fbf6ec';
function band(ctx, lines, x, y, size, col, a, align) {
  ctx.save(); ctx.font = `800 ${size}px "Inter Tight"`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const lh = size * 1.25, w = Math.max(...lines.map(l => ctx.measureText(l).width)) + size * 1.1, h = lines.length * lh + size * .6;
  const p = 1 - Math.pow(1 - a, 3), x0 = align === 'center' ? x - w / 2 : x;
  ctx.fillStyle = col; ctx.fillRect(x0, y, w * p, h);
  ctx.beginPath(); ctx.rect(x0, y, w * p, h); ctx.clip();
  ctx.fillStyle = CREAM; lines.forEach((l, i) => { const dy = (1 - p) * size; ctx.fillText(l, x0 + size * .55, y + size * 1.05 + i * lh + dy); });
  ctx.restore();
}
/** render satu frame gaya Piktogram Bergerak */
export function renderPicto(ctx, plan, t, OW, OH) {
  const S = plan.scenes ?? [], tm = pgTiming(plan), vert = OH > OW;
  let vt = 1, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(10.4, 6.5 + t * Math.max(1, 3.2 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(49.9, 46.5 + (t - tm.outroStart) * 1.2); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(pgSpec(S[i]).shot, lt, dur);
  }
  const T = (plan.title || '').toUpperCase();
  OVR.title = T ? wrap(T, '900 150px "Inter Tight"', 1020).slice(0, 3) : [];
  OVR.end = plan.outro ? wrap(plan.outro.toUpperCase(), '800 56px "Inter Tight"', 1000).slice(0, 3) : [];
  OVR.vert = false; OVR.noHud = vert;
  const cv = render(vt), P = palAt(vt);
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .05 && t < q.end + .15);
    if (c) { cue = c; a = Math.min(seg(t, c.start - .05, c.start + .25), 1 - seg(t, c.end - .05, c.end + .15)); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    ctx.drawImage(cv, 0, 0, OW, OH);
    if (cue && a > 0) { const k = OW / 1920; ctx.scale(k, k); const ls = wrap(cue.text, '800 40px "Inter Tight"', 1500).slice(0, 2); band(ctx, ls, 64, 1080 - 70 - ls.length * 50 - 24, 40, P.t[0], a, 'left'); }
  } else {
    // vertikal: bingkai utuh (huruf di film tidak terpotong), judul di atas, subtitle pita di bawah
    ctx.fillStyle = P.t[1]; ctx.fillRect(0, 0, OW, OH);
    const dh = Math.round(OW * 1080 / 1920), dy = Math.round(OH * .5 - dh * .5 - OH * .04);
    ctx.fillStyle = P.t[2]; for (let j = 0; j * 54 < OH; j += 2) ctx.fillRect(0, j * 54, OW, 54);
    ctx.drawImage(cv, 0, dy, OW, dh);
    ctx.fillStyle = CREAM; ctx.fillRect(0, dy - 6, OW, 6); ctx.fillRect(0, dy + dh, OW, 6);
    if (T && !intro && !outro) {
      const ls = wrap(T, '900 96px "Inter Tight"', OW - 120).slice(0, 3); ctx.font = '900 96px "Inter Tight"'; ctx.fillStyle = CREAM; ctx.textAlign = 'left';
      ls.forEach((l, i) => ctx.fillText(l, 60, dy - 60 - (ls.length - 1 - i) * 92));
      ctx.font = '500 26px "DM Mono"'; ctx.fillStyle = 'rgba(251,246,236,.7)'; ctx.fillText('JALUR 4  ·  ' + String(Math.min(12, 1 + Math.floor(t / 4))).padStart(2, '0') + ' / 12', 64, dy - 60 - ls.length * 92 - 6);
    }
    if (cue && a > 0) band(ctx, wrap(cue.text, '800 56px "Inter Tight"', OW - 200).slice(0, 4), 50, dy + dh + 70, 56, P.t[0] === P.t[1] ? '#111521' : P.t[0], a, 'left');
  }
  ctx.restore();
}

/** bunyi otomatis: payung mengembang, rem bus, ding, ketukan transisi grid, petir, rolling door, payung mekar */
export function pictoCues(plan) {
  const S = plan.scenes ?? [], tm = pgTiming(plan), out = [];
  if (plan.title) { const r = Math.max(1, 3.2 / tm.introEnd), at = v => (v - 6.5) / r; out.push({ t: .05, kind: 'swipe', gain: .4 }, { t: Math.max(.3, at(7.0)), kind: 'hit', gain: .5 }, { t: at(9.0), kind: 'tick', gain: .4 }); }
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = pgSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = PG_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'swipe', gain: .3 });
    const hits = {
      rain: [[0.5, 'pop'], [2.0, 'whoosh-soft']], bus: [[3.0, 'drop'], [3.5, 'ping'], [4.0, 'swipe'], [4.5, 'whoosh-soft']],
      allday: [[11.0, 'whoosh'], [11.5, 'whoosh-soft'], [12.0, 'whoosh'], [12.5, 'whoosh-soft']], clock: [[13.5, 'tick'], [14.5, 'tick'], [15.5, 'tick']],
      depot: [[17.0, 'drop'], [17.5, 'shimmer']], lost: [[18.5, 'hit'], [19.5, 'pop']], shelf: [[22.0, 'riser'], [24.0, 'hit']],
      days: [[26.0, 'tick'], [26.5, 'tick'], [27.0, 'tick'], [27.5, 'tick']], storm: [[28.0, 'glitch'], [28.05, 'hit'], [29.5, 'drop']],
      split: [[31.0, 'swipe']], shutter: [[34.5, 'swipe'], [35.0, 'tick'], [35.5, 'tick'], [36.0, 'tick']], bloom: [[36.6, 'shimmer'], [39.0, 'pop'], [39.5, 'pop'], [40.0, 'pop']],
      route: [[41.0, 'tick'], [41.75, 'tick'], [42.5, 'tick'], [43.25, 'ping']], morning: [[44.5, 'tick'], [45.5, 'tick']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .5 }); }
  });
  if (plan.outro) { const at = v => tm.outroStart + (v - 46.5) / 1.2; out.push({ t: at(46.5), kind: 'swipe', gain: .5 }, { t: at(46.9), kind: 'pop', gain: .5 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
