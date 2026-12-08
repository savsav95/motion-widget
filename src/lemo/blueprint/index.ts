// @ts-nocheck
// Sutradara gaya "Blueprint" untuk Motion. Lembar gambar teknik biru (kertas cetak biru WebGL, garis tinta digambar,
// mesin penangkap awan, gambar urai, hujan di atas gambar, stempel) diadaptasi dari Lemo-Opuscar (styles/blueprint/demo)
// — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Judul, catatan umum & kotak NOTE diisi dari naskah; tiap kalimat = satu "shot" potongan film demo.
import { W, H, inkC, fxC, ovC, ov } from './draw';
import { makePaper } from './paper';
import { renderFilm, OVR } from './film';
import { TXT } from './sheet';

export const BP_SHOTS: Record<string, [number, number]> = {
  draft: [0.4, 5.0],      // kertas digelar, bingkai & judul ditulis (pembuka, ide, rencana)
  machine: [5.0, 10.6],   // mesin digambar bagian demi bagian (merancang, membangun, proses)
  explode: [11.0, 17.6],  // gambar urai: bagian-bagian terpisah lalu menyatu (rincian, komponen, analisis)
  run: [17.8, 22.4],      // roda gigi berputar (bekerja, dijalankan, sistem)
  nocloud: [22.4, 29.4],  // menunggu, tak ada awan, revisi (masalah, gagal, perlu perbaikan)
  catch: [29.6, 33.3],    // awan tertangkap jaring (berhasil menangkap peluang)
  rain: [33.3, 39.4],     // hujan di atas gambar, bunga mekar (hasil, dampak, tumbuh)
  stamp: [39.5, 46.0],    // stempel jatuh & tanda tangan (disetujui, selesai, kesimpulan)
};
export const BP_SHOT_IDS = Object.keys(BP_SHOTS);
export interface BlueprintSpec { shot: string; }
export function cleanBlueprint(o: any): BlueprintSpec | undefined { if (!o || typeof o !== 'object') return undefined; return { shot: BP_SHOTS[o.shot] ? o.shot : 'machine' }; }
export function bpSpec(sc) { return sc.blueprint || { shot: 'machine' }; }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const mk = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
let OUT = null, comp = null;
function init() { if (OUT) return; OUT = mk(W, H); comp = makePaper(OUT, W, H); }

export function bpTiming(plan) {
  const S = plan.scenes, introEnd = plan.title ? Math.max(1.2, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 1.8, lastEnd + .4) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : sc.end]; }
function vtOf(shot, lt, dur) { const [a, b] = BP_SHOTS[shot] || BP_SHOTS.machine, len = b - a, rate = clamp(len / dur, .55, 1.6); return Math.min(b, a + Math.max(0, len - dur * rate) * (shot === 'draft' ? 0 : .5) + lt * rate); }

// kotak NOTE ala demo (teks tulisan tangan diketik dari kiri), digambar di kanvas akhir
function wrapW(g, s, maxW) { const ws = s.split(' '), out = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function noteBox(g, n, str, u, a, x0, y0, maxW, sc = 1) {
  if (a <= 0 || !str) return;
  g.save(); g.globalAlpha = a; g.translate(x0, y0); g.scale(sc, sc);
  g.font = '400 38px "Architects Daughter", cursive';
  const ls = wrapW(g, str, maxW), tw = Math.max(...ls.map(l => g.measureText(l).width)), w = 124 + tw + 36, h = 58 + ls.length * 46;
  g.fillStyle = 'rgba(12,28,62,.62)'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(232,240,250,.9)'; g.lineWidth = 1.2; g.strokeRect(.5, .5, w, h); g.lineWidth = .8; g.strokeRect(5.5, 5.5, w - 10, h - 10);
  g.beginPath(); g.moveTo(108, 16); g.lineTo(108, h - 16); g.stroke();
  g.fillStyle = '#eaf1fa'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 17px B612, sans-serif'; g.letterSpacing = '3px'; g.fillText('NOTE', 56, 28);
  g.font = '700 30px B612, sans-serif'; g.letterSpacing = '0px'; g.fillText(String(n), 55, 58);
  g.textAlign = 'left'; g.font = '400 38px "Architects Daughter", cursive';
  const total = ls.reduce((s, l) => s + l.length, 0); let acc = 0;
  ls.forEach((l, i) => { const uu = clamp((u * total - acc) / l.length); acc += l.length; if (uu <= 0) return; const lw = g.measureText(l).width; g.save(); g.beginPath(); g.rect(116, 0, (lw + 16) * uu, h); g.clip(); g.fillText(l, 124, 30 + 23 + i * 46); g.restore(); });
  g.restore();
}

/** render satu frame gaya Blueprint */
export function renderBlueprint(ctx, plan, t, OW, OH) {
  init();
  const S = plan.scenes ?? [], tm = bpTiming(plan), vert = OH > OW;
  TXT.title = (plan.title || 'RANCANGAN').toUpperCase().slice(0, 34);
  TXT.sub = (plan.blueprintSub || 'RANCANGAN · NO. 1').toUpperCase();
  TXT.desc = (S[0]?.text || '').toUpperCase().slice(0, 80);
  if (plan.outro) TXT.stamp = plan.blueprintStamp || 'BERES';
  let vt = Math.min(1.9, t * 1.2), cur = -1, lt = 0, dur = 1;
  if (S.length && t >= tm.introEnd && t < tm.outroStart) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm); dur = Math.max(.5, en - st); lt = clamp(t - st, 0, dur); cur = i;
    vt = vtOf(bpSpec(S[i]).shot, lt, dur);
  } else if (t >= tm.outroStart && plan.outro) vt = Math.min(46.0, 39.4 + (t - tm.outroStart) * 1.1);
  // catatan umum di lembar = kalimat-kalimat yang sudah diucapkan (maks. 5 terakhir)
  const shown = [];
  S.forEach((sc, k) => { if (k > cur && !(t >= tm.outroStart)) return; shown.push([String(sc.text || '').replace(/\s+/g, ' ').slice(0, 90), k === cur ? seg(t, sc.start, sc.start + 1.2) : 1]); });
  OVR.notes = shown.slice(-5);
  const o = renderFilm(vt);
  ov.setTransform(1, 0, 0, 1, 0, 0); ov.clearRect(0, 0, W, H);
  comp(inkC, fxC, ovC, o);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) ctx.drawImage(OUT, 0, 0, OW, OH);
  else {
    const g = ctx.createLinearGradient(0, 0, 0, OH); g.addColorStop(0, '#1b3d78'); g.addColorStop(1, '#122c5c'); ctx.fillStyle = g; ctx.fillRect(0, 0, OW, OH);
    const sw = 864, sx = Math.round((W - sw) / 2), dy = Math.round(OH * .12), dh = Math.round(OW * H / sw);
    ctx.drawImage(OUT, sx, 0, sw, H, 0, dy, OW, dh);
    ctx.strokeStyle = 'rgba(232,240,250,.8)'; ctx.lineWidth = 2; ctx.strokeRect(14, dy, OW - 28, dh);
  }
  // kotak NOTE = kalimat yang sedang dibacakan
  if (cur >= 0) {
    const sc = S[cur], a = seg(lt, 0, .2) * (1 - seg(lt, dur - .2, dur)), u = clamp(lt / Math.max(.6, dur * .7));
    if (!vert) noteBox(ctx, cur + 1, sc.text, u, a, 90 * OW / 1920, 60 * OH / 1080, 1100, OW / 1920);
    else noteBox(ctx, cur + 1, sc.text, u, a, 30, OH * .12 + OW * H / 864 + 50, 560, 1.6);
  }
  if (plan.outro && t >= tm.outroStart) { const lt2 = t - tm.outroStart; noteBox(ctx, '✓', plan.outro, clamp(lt2 / 1.2), seg(lt2, 0, .3), vert ? 30 : 90 * OW / 1920, vert ? OH * .12 + OW * H / 864 + 50 : 60 * OH / 1080, vert ? 560 : 1100, vert ? 1.6 : OW / 1920); }
  if (t > plan.duration - .5) { ctx.fillStyle = `rgba(10,22,48,${seg(t, plan.duration - .5, plan.duration)})`; ctx.fillRect(0, 0, OW, OH); }
  ctx.restore();
}

/** bunyi otomatis: goresan pena, stempel, hujan */
export function blueprintCues(plan) {
  const S = plan.scenes ?? [], tm = bpTiming(plan), out = [];
  out.push({ t: .2, kind: 'paper' });
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), sp = bpSpec(sc);
    out.push({ t: st + .05, kind: 'scribble', gain: .5 });
    if (sp.shot === 'stamp') out.push({ t: st + Math.max(0, (B19 - BP_SHOTS.stamp[0])) / clamp((BP_SHOTS.stamp[1] - BP_SHOTS.stamp[0]) / Math.max(.5, en - st), .55, 1.6), kind: 'hit' });
    if (sp.shot === 'rain') out.push({ t: st + .3, kind: 'splash' });
    if (sp.shot === 'run') out.push({ t: st + .2, kind: 'tick' });
    if (sp.shot === 'catch') out.push({ t: st + .5, kind: 'pop' });
  });
  if (plan.outro) out.push({ t: tm.outroStart + (40.0 - 39.4) / 1.1, kind: 'hit' });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
const B19 = 40.0;
