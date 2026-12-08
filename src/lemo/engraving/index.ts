// @ts-nocheck
// Sutradara gaya "Ukiran Tembaga" untuk Motion. Pelat intaglio yang mengukir dirinya sendiri: pahat burin menggores garis
// yang menebal-menipis di tembaga, cetakan ditarik, gambar terbangun (garis tepi, arsir, arsir silang), lalu lensa pembesar,
// huruf ukir dan cat air yang dioles tangan. Gaya lempeng sejarah alam abad ke-19.
// Diadaptasi dari Lemo-Opuscar (styles/engraving/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo yang diputar menyesuaikan durasi kalimat.
import { makeFilm } from './film';
import { PAL } from './engine/plate';

export const EG_SHOTS: Record<string, [number, number]> = {
  burin: [0.2, 2.45],   // pahat menggores tembaga dari dekat (awal, dibuat dengan teliti, kerja tangan)
  proof: [2.5, 6.2],    // kertas cetak ditarik, gambar terbangun lapis demi lapis (terbentuk, tersusun, lahir)
  plate: [6.2, 9.35],   // pelat utuh, judul terukir (pengenalan, inilah dia)
  d1: [9.4, 15.0],      // kamera mendekat, lensa pembesar mengangkat detail pertama ke sudut (detail menakjubkan, angka besar)
  d2: [15.0, 19.37],    // detail kedua dibesarkan (cara kerjanya, bagian penting)
  d3: [19.4, 23.75],    // detail ketiga (fungsi, kegunaan)
  whole: [23.75, 26.2], // kembali ke pelat utuh, gambar ukuran asli (sebenarnya kecil, gambaran utuh, hening)
  colour: [26.25, 31.2],// cat air dioles tangan, warna menyebar (hidup, indah, berwarna)
  final: [31.25, 35.5], // pelat selesai, keterangan terukir di bawah (kesimpulan, hasil akhir)
};
export const EG_SHOT_IDS = Object.keys(EG_SHOTS);
export interface EngraveSpec { shot: string; subject?: string; }
export function cleanEngrave(o: any): EngraveSpec | undefined { if (!o || typeof o !== 'object') return undefined; const r: any = { shot: EG_SHOTS[o.shot] ? o.shot : 'plate' }; if (o.subject === 'scallop' || o.subject === 'bee') r.subject = o.subject; return r; }
const subjOf = plan => (plan.engraveSubject || (plan.scenes ?? []).map(s => s.engrave?.subject).find(Boolean)) === 'scallop' ? 'scallop' : 'bee';
export function egSpec(sc) { return sc.engrave || { shot: 'plate' }; }
export const EG_SUBJECTS = ['bee', 'scallop'];

const BEE = {
  plate_no: 'Pl. VII', series: 'Galeri Sejarah Alam · Serangga Kebun', latin: 'Apis mellifera', subject: 'bee',
  details: [
    { name: 'Mata Majemuk', latin: 'oculus compositus', note: 'Lebih dari lima ribu faset, masing-masing sebuah lensa.', focus: 'eye' },
    { name: 'Kait Sayap', latin: 'hamuli', note: 'Deretan kait mungil mengunci kedua sayap menjadi satu.', focus: 'hamuli' },
    { name: 'Keranjang Serbuk Sari', latin: 'corbicula', note: 'Cekungan berumbai untuk membawa serbuk sari pulang.', focus: 'corbicula' }],
  colors: [{ region: 'abdomen', color: '#d9962a' }, { region: 'thorax', color: '#a8743e' }, { region: 'head', color: '#8a6242' }, { region: 'eyes', color: '#6e4a3c' }, { region: 'wings', color: '#a9c3cf' }, { region: 'legs', color: '#7a5a3c' }, { region: 'pollen', color: '#eaa21a' }],
};
const SCALLOP = {
  plate_no: 'Pl. XII', series: 'Galeri Pantai · Kerang Pesisir', latin: 'Pecten maximus', subject: 'scallop',
  details: [
    { name: 'Engsel', latin: 'umbo', note: 'Bagian tertua cangkang, tempat pertumbuhannya bermula.', focus: 'umbo' },
    { name: 'Garis Tumbuh', latin: 'lineae incrementi', note: 'Satu cincin untuk setiap musim pertumbuhan yang lambat.', focus: 'growth' },
    { name: 'Rusuk', latin: 'costae', note: 'Rusuk yang memancar membuat cangkang kokoh.', focus: 'ribs' }],
  colors: [{ region: 'shell', color: '#d98a5c' }, { region: 'bands', color: '#a8423a' }, { region: 'ears', color: '#e0b27a' }],
};

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
let _m = null;
const mctx = () => (_m ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'));
function wrap(text, font, maxW) { const g = mctx(); g.font = font; const ws = text.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

let FK = '', F = null, CV = null, CG = null;
function filmFor(plan) {
  const subj = subjOf(plan) === 'scallop' ? SCALLOP : BEE;
  const title = String(plan.title || '').trim(), outro = String(plan.outro || '').trim();
  const key = subj.subject + '|' + title + '|' + outro;
  if (key !== FK) {
    const C = {
      ...subj, title: title || (subj === BEE ? 'Lebah Madu' : 'Kerang Besar'), caption: '', nat_size_label: 'Ukuran asli',
      endTitle: wrap((title || '').toUpperCase(), '600 50px "Bodoni Moda"', 1300).slice(0, 3),
      endLines: outro ? wrap(outro, 'italic 400 32px "Bodoni Moda"', 1200).slice(0, 2) : [],
    };
    F = makeFilm(C, {}); FK = key;
  }
  return F;
}

export function egTiming(plan) {
  const S = plan.scenes ?? [], introEnd = plan.title ? Math.max(1.8, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 3, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
function rateOf(shot, dur) { const [a, b] = EG_SHOTS[shot] || EG_SHOTS.plate; return clamp((b - a) / dur, .55, 1.6); }
const START = ['burin', 'proof', 'd1', 'd2', 'd3', 'whole', 'colour', 'final'];
function offOf(shot, dur) { const [a, b] = EG_SHOTS[shot] || EG_SHOTS.plate; return START.includes(shot) ? 0 : Math.max(0, (b - a) - dur * rateOf(shot, dur)) * .5; }
function vtOf(shot, lt, dur) { const [a, b] = EG_SHOTS[shot] || EG_SHOTS.plate; return Math.min(b - .01, a + offOf(shot, dur) + lt * rateOf(shot, dur)); }

/** render satu frame gaya Ukiran Tembaga */
export function renderEngrave(ctx, plan, t, OW, OH) {
  if (!CV) { CV = document.createElement('canvas'); CV.width = 1920; CV.height = 1080; CG = CV.getContext('2d'); }
  const film = filmFor(plan), S = plan.scenes ?? [], tm = egTiming(plan), vert = OH > OW;
  let vt = 7, intro = false, outro = false;
  if (plan.title && t < tm.introEnd) { intro = true; vt = Math.min(8.9, 5.6 + t * Math.max(1, 2.6 / tm.introEnd)); }
  else if (plan.outro && t >= tm.outroStart) { outro = true; vt = Math.min(39.9, 35.3 + (t - tm.outroStart) * 1.1); }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
    vt = vtOf(egSpec(S[i]).shot, lt, dur);
  }
  film.render(CG, vt);
  let cue = null, a = 0;
  if (plan.showSubtitles !== false && !intro && !outro) {
    const c = (plan.subtitles ?? []).find(q => t >= q.start - .1 && t < q.end + .2);
    if (c) { cue = c; a = Math.min(seg(t, c.start - .1, c.start + .15), 1 - seg(t, c.end, c.end + .2)); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    if (cue) { CG.save(); CG.setTransform(1, 0, 0, 1, 0, 0); film.drawSlip(CG, cue.text, a, 960, 1062, 1300, 52); CG.restore(); }
    ctx.drawImage(CV, 0, 0, OW, OH);
  } else {
    // vertikal: pelat utuh (tepi kertas dipangkas sedikit), judul ukir di atas, secarik catatan di bawah
    ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, OW, OH);
    const sx = 60, sw = 1800, sh = Math.round(sw * 9 / 16), sy = Math.round((1080 - sh) / 2), dh = Math.round(OW * sh / sw), dy = Math.round(OH * .42 - dh / 2);
    ctx.drawImage(CV, sx, sy, sw, sh, 0, dy, OW, dh);
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.strokeRect(-4, dy, OW + 8, dh); ctx.lineWidth = .8; ctx.strokeRect(-4, dy - 10, OW + 8, dh + 20);
    if (plan.title && !outro) {
      const T = String(plan.title).toUpperCase(), ls = wrap(T, '600 66px "Bodoni Moda"', OW - 160).slice(0, 3);
      ctx.font = '600 66px "Bodoni Moda"'; ctx.letterSpacing = '6px'; ctx.textAlign = 'center'; ctx.fillStyle = PAL.ink;
      ls.forEach((l, i) => ctx.fillText(l, OW / 2, dy - 80 - (ls.length - 1 - i) * 80)); ctx.letterSpacing = '0px';
      ctx.font = 'italic 400 34px "Bodoni Moda"'; ctx.fillStyle = PAL.inkSoft; ctx.fillText((subjOf(plan) === 'scallop' ? SCALLOP : BEE).latin, OW / 2, dy - 30); ctx.textAlign = 'left';
    }
    if (cue) ctx.textAlign = 'left'; film.drawSlip(ctx, cue.text, a, OW / 2, dy + dh + 330, OW - 220, 66);
  }
  ctx.restore();
}

/** bunyi otomatis: goresan pahat, cetak ditarik, lensa, pena bulu, tetes cat */
export function engraveCues(plan) {
  const S = plan.scenes ?? [], tm = egTiming(plan), out = [];
  if (plan.title) out.push({ t: .1, kind: 'paper', gain: .3 }, { t: Math.max(.3, (6.3 - 5.6) / Math.max(1, 2.6 / tm.introEnd)), kind: 'scribble', gain: .5 });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), shot = egSpec(sc).shot, dur = Math.max(.5, en - st), r = rateOf(shot, dur), a = EG_SHOTS[shot][0] + offOf(shot, dur), at = v => st + (v - a) / r;
    if (i > 0) out.push({ t: st, kind: 'paper', gain: .2 });
    const hits = {
      burin: [[.3, 'scribble'], [1.4, 'scribble']], proof: [[2.5, 'paper'], [3.3, 'scribble'], [4.6, 'scribble']], plate: [[6.3, 'scribble'], [7.6, 'tick']],
      d1: [[9.5, 'whoosh-soft'], [10.5, 'ping'], [11.4, 'whoosh-soft'], [13.3, 'scribble']], d2: [[15.1, 'whoosh-soft'], [15.6, 'ping'], [17.3, 'scribble']],
      d3: [[19.5, 'whoosh-soft'], [20.0, 'ping'], [22.1, 'scribble']], whole: [[23.8, 'whoosh-soft'], [24.2, 'tick']],
      colour: [[26.4, 'drop'], [26.8, 'drop'], [27.3, 'drop'], [27.7, 'shimmer']], final: [[31.3, 'scribble'], [32.3, 'tick']],
    }[shot] || [];
    for (const [h, kind] of hits) { const tt = at(h); if (tt > st && tt < en) out.push({ t: tt, kind, gain: .45 }); }
  });
  if (plan.outro) { const at = v => tm.outroStart + (v - 35.3) / 1.1; out.push({ t: at(35.5), kind: 'paper', gain: .5 }, { t: at(36.2), kind: 'scribble', gain: .4 }); }
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
