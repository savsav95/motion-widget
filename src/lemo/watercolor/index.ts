// @ts-nocheck
// Sutradara gaya "Watercolor" untuk Motion. Dunia lukisan cat air (tumbuhan sapuan kuas, lapisan bukit, hewan, api, hujan, kabut)
// diadaptasi dari Lemo-Opuscar (styles/watercolor/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot": potongan perjalanan kamera di dunia lukisan demo, diputar ulang dengan kecepatan sesuai panjang kalimat.
import * as Wd from './world';
const { W, H, PAPER, INK, rgba, clamp, lerp, seg, ss, eio, eo, vnoise, withSeed, mk, drawS, qcurve, hand, leader } = Wd;

/** shot → jendela waktu dunia asli [mulai, selesai] */
export const WC_SHOTS: Record<string, [number, number]> = {
  reveal: [10.2, 15.5],     // lukisan mekar dari kertas kosong, matahari merah
  desert: [14.5, 22.5],     // gurun merah, rumput spinifex, kanguru melompat
  mulga: [24, 31.5],        // semak akasia, awan & hujan mengalir ke akar
  woodland: [34.2, 41.2],   // hutan kayu putih, koala
  fire: [41.6, 46.8],       // kebakaran semak, asap, cahaya hangat
  regrow: [47.2, 53],       // batang hangus bertunas lagi
  tall: [53.6, 61],         // pohon raksasa, kamera menengadah, manusia kecil
  rainforest: [61.2, 69.8], // hutan hujan berlapis, kasuari
};
export const WC_SHOT_IDS = Object.keys(WC_SHOTS);
export interface WatercolorSpec { shot: string; head?: string; sub?: string; note?: string; }
export function cleanWatercolor(o: any): WatercolorSpec | undefined {
  if (!o || typeof o !== 'object') return undefined;
  const s = (v, n) => typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined;
  return { shot: WC_SHOTS[o.shot] ? o.shot : 'desert', head: s(o.head, 40), sub: s(o.sub, 60), note: s(o.note, 32) };
}

const mkCv = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
let built = false, PAPER_CV = null, LAND = null;
function init() {
  if (built) return; built = true;
  Wd.build();
  const c612 = Wd.camXf(61.2);
  for (const lay of ['main', 'mid']) for (const pl of Wd.PL[lay]) if (Wd.zoneOf(pl.wx) === 'rain') { const X = 960 + pl.xl - c612 * Wd.LAY[lay].par; if (X < 2150) pl.burst = 61.15 + .5 * clamp(X / 1920); }
  PAPER_CV = makePaper(); LAND = mkCv(W, H);
}
// kertas cat air (meniru paper.py demo: warna dasar, noda halus, serat, vignet)
function makePaper() {
  const cv = mkCv(W, H), g = cv.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  withSeed(3, () => {
    for (let i = 0; i < 60; i++) { const x = Wd.rnd(0, W), y = Wd.rnd(0, H), r = Wd.rnd(120, 420), gr = g.createRadialGradient(x, y, 0, x, y, r); const d = Wd.rnd() < .5; gr.addColorStop(0, d ? 'rgba(120,100,70,.035)' : 'rgba(255,255,250,.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.lineWidth = 1;
    for (let i = 0; i < 2600; i++) { let x = Wd.rnd(0, W), y = Wd.rnd(0, H), a = Wd.rnd(0, Math.PI); const L = Wd.rnd(8, 40); g.strokeStyle = Wd.rnd() < .5 ? 'rgba(90,70,50,.05)' : 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { a += (Wd.rnd() - .5) * .7; x += Math.cos(a) * L / 4; y += Math.sin(a) * L / 4; g.lineTo(x, y); } g.stroke(); }
  });
  const v = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,40,20,.08)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return cv;
}

export function wcSpec(sc) { return sc.watercolor || { shot: 'desert' }; }
export function wcTiming(plan) {
  const S = plan.scenes, introEnd = plan.title ? Math.max(1.2, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 1.6, lastEnd + .4) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : sc.end]; }

// kabut/kertas menyapu naik (cara demo menutup lukisan kembali ke kertas putih)
function paperWash(g, k, t, w = W, h = H) {
  if (k <= 0) return;
  for (const [lift, a] of [[120, .55], [0, 1]]) {
    const top = h + 100 - k * (h + 320) - lift;
    g.save(); g.beginPath(); g.moveTo(-10, h + 20);
    for (let x = -10; x <= w + 40; x += 40) g.lineTo(x, top + (vnoise(x * .006 + lift) - .5) * 160 + Math.sin(x * .01 + t) * 12);
    g.lineTo(w + 10, h + 20); g.closePath(); g.clip(); g.globalAlpha = a; g.drawImage(PAPER_CV, 0, 0, w, h); g.restore();
  }
}
// tulisan judul ala demo (Cormorant miring, dibuka dari kiri)
function titleBlock(g, cx, y, big, s, sub, t, t0, alpha, maxW) {
  g.save(); g.globalAlpha = alpha; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  let size = big; g.font = `italic 500 ${size}px "Cormorant Garamond", Georgia, serif`;
  while (g.measureText(s).width > maxW && size > 40) { size -= 4; g.font = `italic 500 ${size}px "Cormorant Garamond", Georgia, serif`; }
  const w = g.measureText(s).width;
  g.save(); g.beginPath(); g.rect(cx - w / 2 - 20, y - size, (w + 40) * eio(seg(t, t0, t0 + .8)), size * 1.4); g.clip();
  g.fillStyle = INK; g.fillText(s, cx, y); g.restore();
  if (sub) { g.font = '500 25px "Cormorant Garamond", Georgia, serif'; g.letterSpacing = '7px'; g.fillStyle = rgba(INK, .75 * ss(seg(t, t0 + .9, t0 + 1.7))); g.fillText(sub.toUpperCase(), cx + 3, y + 70); g.letterSpacing = '0px'; }
  g.restore();
}
// kepala bab ala HUD demo: garis kuas warna, nomor, judul, sub-judul
const ZCOL = { reveal: '#cf7c4f', desert: '#cf7c4f', mulga: '#cda35f', woodland: '#b3b07a', fire: '#c8643a', regrow: '#8a8f5a', tall: '#7f9a6c', rainforest: '#46705a' };
function hud(g, x, y, sp, num, total, lt, dur, scale = 1) {
  if (!sp.head) return;
  const f = ss(seg(lt, 0, .6)) * (1 - ss(seg(lt, dur - .45, dur))); if (f <= 0) return;
  const dy = (1 - eo(seg(lt, 0, .8))) * 14;
  g.save(); g.globalAlpha = f; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.translate(x, y); g.scale(scale, scale);
  withSeed(40 + num, () => drawS(g, mk(qcurve(4, dy, 4 + 30 * eo(seg(lt, 0, .6)), dy, 0, 5), 9, ZCOL[sp.shot] || '#cf7c4f', { prof: 'even', nb: 3, a: .9 })));
  g.font = '400 15px "IBM Plex Mono", monospace'; g.letterSpacing = '3px'; g.fillStyle = rgba(INK, .7); g.fillText(String(num).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), 46, 6 + dy); g.letterSpacing = '0px';
  g.font = '500 52px "Cormorant Garamond", Georgia, serif'; g.fillStyle = INK; g.fillText(sp.head, 0, 62 + dy);
  if (sp.sub) { g.font = 'italic 500 28px "Cormorant Garamond", Georgia, serif'; g.fillStyle = rgba(INK, .7); g.fillText(sp.sub, 4, 100 + dy); }
  g.restore();
}
// catatan tulisan tangan dengan garis penunjuk (fungsi hand/leader demo)
function noteAt(sp, lt, dur) {
  if (!sp.note) return;
  const t0 = Math.min(.8, dur * .2), f = 1 - ss(seg(lt, dur - .5, dur)); if (lt < t0 || f <= 0) return;
  Wd.setCtx(LAND.getContext('2d')); const c = LAND.getContext('2d');
  const ax = 1060, ay = 700, lx = 1180, ly = 470;
  c.globalAlpha = f; leader(lx, ly + 18, ax, ay, seg(lt, t0, t0 + .6), 18); hand(sp.note, lx, ly, seg(lt, t0 + .3, t0 + 1.3), { size: 54, w: 600 }); c.globalAlpha = 1;
}

function drawScene(S, i, t, tm) {
  const sc = S[i], sp = wcSpec(sc), [st, en] = span(S, i, tm), dur = Math.max(.5, en - st), lt = clamp(t - st, 0, dur);
  const [a, b] = WC_SHOTS[sp.shot] || WC_SHOTS.desert;
  // kecepatan dunia mengikuti panjang kalimat, tapi tidak terlalu lambat/cepat
  const len = b - a, rate = clamp(len / dur, .5, 1.8), vt = Math.min(b, a + lt * rate + (len - Math.min(len, dur * rate)) * .5 * (sp.shot === 'reveal' ? 0 : 1));
  const g = LAND.getContext('2d'); Wd.setCtx(g);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0;
  g.drawImage(PAPER_CV, 0, 0);
  Wd.drawLandscape(vt);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  noteAt(sp, lt, dur);
  return { sp, st, en, dur, lt };
}

/** render satu frame gaya Watercolor ke ctx (keluaran OW×OH) */
export function renderWatercolor(ctx, plan, t, OW, OH) {
  init();
  const S = plan.scenes ?? [], tm = wcTiming(plan), vert = OH > OW, TR = .45;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(PAPER_CV, 0, 0, OW, OH);
  let info = null;
  const inScenes = S.length && t >= tm.introEnd && t < tm.outroStart;
  if (inScenes) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    info = drawScene(S, i, t, tm);
    const g = LAND.getContext('2d');
    // transisi: kertas menyapu naik di akhir shot, lalu turun membuka shot berikutnya
    if (i < S.length - 1 && t > info.en - TR) paperWash(g, eio(seg(t, info.en - TR, info.en)), t);
    else if (t < info.st + TR) paperWash(g, 1 - eio(seg(t, info.st, info.st + TR)), t);
    if (i === S.length - 1 && plan.outro && t > tm.outroStart - .8) paperWash(g, eio(seg(t, tm.outroStart - .8, tm.outroStart)), t);
    if (!vert) ctx.drawImage(LAND, 0, 0, OW, OH);
    else { const sw = 864, sx = Math.round((W - sw) / 2), dy = Math.round(OH * .17), dh = Math.round(OW * H / sw); ctx.drawImage(LAND, sx, 0, sw, H, 0, dy, OW, dh);
      // pinggiran kertas lembut di atas & bawah lukisan
      for (const [y0, dir] of [[dy, 1], [dy + dh, -1]]) { const gr = ctx.createLinearGradient(0, y0, 0, y0 + dir * 90); gr.addColorStop(0, rgba(PAPER, 1)); gr.addColorStop(1, rgba(PAPER, 0)); ctx.fillStyle = gr; ctx.fillRect(0, Math.min(y0, y0 + dir * 90), OW, 90); } }
    const num = i + 1;
    if (!vert) hud(ctx, 82, 84, info.sp, num, S.length, info.lt, info.dur, 1);
    else hud(ctx, 60, 105, info.sp, num, S.length, info.lt, info.dur, 1.7);
  }
  // kartu judul & penutup di atas kertas
  if (plan.title && t < tm.introEnd + 2) {
    const a = 1 - ss(seg(t, tm.introEnd + 1.2, tm.introEnd + 2)); const s = plan.title;
    if (a > 0) titleBlock(ctx, OW / 2, vert ? OH * .4 : OH * .42, vert ? 110 : 124, s, plan.subtitleLine, t, .15, a, OW * .86);
  }
  if (plan.outro && t >= tm.outroStart) { const lt = t - tm.outroStart, a = 1 - ss(seg(t, plan.duration - .6, plan.duration)); titleBlock(ctx, OW / 2, vert ? OH * .45 : OH * .46, vert ? 100 : 118, plan.outro, plan.title, lt, .1, a, OW * .86); }
  ctx.restore();
}

/** titik bunyi otomatis */
export function watercolorCues(plan) {
  const S = plan.scenes ?? [], tm = wcTiming(plan), out = [];
  if (plan.title) out.push({ t: .15, kind: 'shimmer' });
  S.forEach((sc, i) => {
    const sp = wcSpec(sc), [st, en] = span(S, i, tm);
    if (i > 0) out.push({ t: st - .35, kind: 'paper' });
    if (sp.note) out.push({ t: st + Math.min(.8, (en - st) * .2) + .3, kind: 'scribble' });
    if (sp.shot === 'fire') out.push({ t: st + .2, kind: 'whoosh' });
    if (sp.shot === 'mulga' || sp.shot === 'rainforest') out.push({ t: st + .3, kind: 'splash' });
  });
  if (plan.outro) out.push({ t: tm.outroStart - .6, kind: 'paper' });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
