// @ts-nocheck
// Sutradara gaya "Film Bisu 1920-an" untuk Motion. Gambar tinta bernada (Canvas2D) → gambar ulang garis tinta (WebGL2)
// → cetakan film perak/sepia berbutir, kedip, goyang, goresan (WebGL2) → tirai bioskop & kartu judul art-deco.
// Mesin, tokoh (tukang roti, gadis, polisi, pedagang) & set jalan/pasar dari Lemo-Opuscar (styles/silent-film/demo)
// — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" potongan film demo (diputar menyesuaikan panjang kalimat), boleh didahului kartu judul
// (intertitle) berisi kalimat itu sendiri.
import { Redraw } from './engine/redraw';
import { FilmPost, damage } from './engine/film';
import { intertitle, iris, theatre } from './engine/cards';
import { setFrame, S as IS } from './engine/ink';
import { SEC, HIT, secAt } from './timeline';
import * as SH from './shots';

export const SF_SHOTS = ['bakery', 'chase', 'market', 'roll', 'sil', 'tender', 'iris'] as const;
const SEC_OF = { bakery: 'BAKERY', chase: 'CHASE', market: 'MARKET', roll: 'ROLL', sil: 'SIL', tender: 'TENDER', iris: 'IRIS' };
export const SF_CARDS = ['none', 'narr', 'shout', 'tender'] as const;
export interface SilentSpec { shot: string; card?: string; cardText?: string; }
export function cleanSilent(o: any): SilentSpec | undefined {
  if (!o || typeof o !== 'object') return undefined;
  return { shot: SEC_OF[o.shot] ? o.shot : 'chase', card: SF_CARDS.includes(o.card) ? o.card : 'none', cardText: typeof o.cardText === 'string' && o.cardText.trim() ? o.cardText.replace(/\s+/g, ' ').trim().slice(0, 90) : undefined };
}
export function sfSpec(sc) { return sc.silent || { shot: 'chase', card: 'none' }; }

const W = 1920, H = 1080, FW = 1440, FH = 1080, GATE = { x: 240, y: 0, w: FW, h: FH };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const LOOK = {
  CARD: { str: .55, sepia: .14, fps: 16 }, BAKERY: { str: .5, sepia: .14, fps: 16 }, CHASE: { str: .85, sepia: .1, fps: 18, crank: 1.35 },
  MARKET: { str: .8, sepia: .1, fps: 18, crank: 1.3 }, ROLL: { str: .55, sepia: .14, fps: 16 }, SIL: { str: .45, sepia: .18, fps: 16 },
  TENDER: { str: .32, sepia: .34, fps: 16 }, IRIS: { str: .3, sepia: .36, fps: 16 }, END: { str: .45, sepia: .3, fps: 16 },
};
const SHOTS = { BAKERY: SH.bakery, CHASE: SH.chase, MARKET: SH.market, ROLL: SH.roll, SIL: SH.sil, TENDER: SH.tender, IRIS: SH.irisShot };
let fc = null, fg = null, RD = null, FP = null, OUT = null, CUR = null;
function init() { if (fc) return; fc = mk(FW, FH); fg = fc.getContext('2d'); RD = new Redraw(FW, FH); FP = new FilmPost(FW, FH); OUT = mk(W, H); }

// iris demo: terbuka pada roti diangkat (BAKERY), menutup pada si gadis (IRIS)
function irisAt(t) {
  const full = 1900;
  if (t >= SEC.BAKERY.t0 && t < HIT.lift + .5) { const k = ss((t - HIT.irisOpen) / (HIT.lift + .45 - HIT.irisOpen)); return { x: 575, y: 560, r: 6 + k * full }; }
  if (t >= SEC.IRIS.t0 && t < SEC.IRIS.t1) {
    const b = (t - SEC.IRIS.t0) / SEC.IRIS.beat, c = SH.girlFace(t - SEC.TENDER.t0);
    const r = b < 2 ? full - (full - 190) * ss(b / 2) : b < 3.3 ? 190 : 190 * (1 - ss((b - 3.3) / .6));
    return { x: c[0], y: c[1], r: Math.max(.5, r) };
  }
  return null;
}
/** satu bingkai film 4:3 (sudah dicetak/dituakan). card = spesifikasi kartu judul, atau null untuk gambar */
function filmFrame(vt, t, card, cardT, exposure = 1) {
  init();
  const frame = Math.floor(t * 24 + 1e-6), sec = secAt(vt), lk = card ? (card.look || 'CARD') : (SHOTS[sec.name] ? sec.name : 'CHASE'), look = LOOK[lk];
  fg.setTransform(1, 0, 0, 1, 0, 0); fg.globalAlpha = 1; fg.globalCompositeOperation = 'source-over'; fg.filter = 'none';
  let src = fc;
  if (card) intertitle(fg, FW, FH, card, cardT);
  else {
    const ta = Math.floor(vt * look.fps + 1e-6) / look.fps, s2 = SHOTS[sec.name] ? sec : SEC.CHASE, lt = Math.max(0, ta - s2.t0);
    setFrame(ta, { boil: 1 }); IS.sepLine = .5;
    fg.fillStyle = '#fff'; fg.fillRect(0, 0, FW, FH);
    fg.save(); SHOTS[s2.name](fg, lt, ta); fg.restore();
    src = RD.render(fc, { frame });
    const ir = irisAt(vt);
    if (ir) { fg.setTransform(1, 0, 0, 1, 0, 0); fg.drawImage(src, 0, 0); src = fc; iris(fg, FW, FH, ir.x, ir.y, ir.r, 4); }
  }
  const fp = { frame, strength: look.str, sepia: look.sepia, crank: look.crank ?? 1, exposure };
  if (card) fp.halation = 1.4;
  return { dev: FP.render(src, fp), frame, str: look.str, mean: FP.mean };
}

// ---------- kartu judul (intertitle) ----------
let _mc = null;
function wrap(text, font, maxW) {
  const g = (_mc ||= mk(8, 8).getContext('2d')); g.font = font; const ws = text.split(' '), out = []; let cur = '';
  for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
function fitLines(text, mkFont, size, maxW, maxLines) {
  let sz = size, ls = wrap(text, mkFont(sz), maxW);
  while ((ls.length > maxLines) && sz > 40) { sz -= 6; ls = wrap(text, mkFont(sz), maxW); }
  return { sz, ls: ls.slice(0, maxLines + 1) };
}
function cardSpec(kind, text, seed) {
  if (kind === 'shout') {
    const { sz, ls } = fitLines(text.toUpperCase(), s => `900 ${s}px "Playfair Display SC"`, 118, 1180, 3);
    return { level: 0, shake: .35, seed, gap: 1.12, look: 'CARD', lines: ls.map(l => ({ text: l, font: 'Playfair Display SC', weight: 900, size: sz })) };
  }
  const { sz, ls } = fitLines(text, s => `italic 400 ${s}px "Old Standard TT"`, kind === 'tender' ? 72 : 76, kind === 'tender' ? 1000 : 1100, 4);
  return { level: kind === 'tender' ? 2 : 1, seed, gap: 1.3, look: kind === 'tender' ? 'TENDER' : 'CARD', lines: ls.map(l => ({ text: l, italic: true, size: sz })) };
}
function titleCard(plan) {
  const { sz, ls } = fitLines(plan.title, s => `900 ${s}px "Playfair Display SC"`, 112, 1150, 2);
  return { level: 1, gap: 1.35, look: 'CARD', lines: [...ls.map(l => ({ text: l, font: 'Playfair Display SC', weight: 900, size: sz })), { text: plan.silentSub || 'sebuah kisah dalam satu gulungan', italic: true, size: 40, spacing: 2 }] };
}
function endCard(plan) {
  const lines = [{ text: 'Tamat', font: 'Playfair Display SC', weight: 900, size: 104 }];
  if (plan.outro) { const { sz, ls } = fitLines(plan.outro, s => `italic 400 ${s}px "Old Standard TT"`, 46, 1050, 2); ls.forEach(l => lines.push({ text: l, italic: true, size: sz })); }
  if (plan.title) lines.push({ text: plan.title.toUpperCase(), font: 'Playfair Display SC', weight: 700, size: 30, spacing: 8 });
  return { level: 2, dy: -10, gap: 1.5, look: 'END', lines };
}

// ---------- jadwal ----------
export function sfTiming(plan) {
  const S = plan.scenes, introEnd = plan.title ? Math.max(1.6, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro || plan.title ? Math.min(plan.duration - 2.2, lastEnd + .3) : plan.duration;
  return { introEnd, outroStart };
}
function span(S, i, tm) { const sc = S[i]; return [i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : (S[i + 1]?.start ?? sc.end)]; }
const cardDur = (sp, dur) => sp.card && sp.card !== 'none' ? Math.min(2.6, Math.max(1.2, dur * .42)) : 0;
function win(shot) { const s = SEC[SEC_OF[shot] || 'CHASE']; return [s.t0, s.t1]; }
function rateOf(shot, dur) { const [a, b] = win(shot); return clamp((b - a) / dur, .55, 1.6); }
function vtOf(shot, lt, dur) { const [a, b] = win(shot), len = b - a, rate = rateOf(shot, dur); return Math.min(b - .01, a + Math.max(0, len - dur * rate) * (shot === 'bakery' ? 0 : .5) + lt * rate); }

let _cv = null;
function curtainsOver(g, open, spill, W2, H2) {
  const cover = (1 - open) * (W2 / 2 + 10); if (cover < 1) return;
  if (!_cv || _cv.width !== W2 || _cv.height !== H2) _cv = mk(W2, H2);
  const x = _cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); theatre(x, W2, H2, { x: W2 / 2, y: 0, w: 0, h: H2 }, spill, 1);
  g.save();
  g.drawImage(_cv, 0, 0, W2 / 2, H2, cover - W2 / 2, 0, W2 / 2, H2);
  g.drawImage(_cv, W2 / 2, 0, W2 / 2, H2, W2 - cover, 0, W2 / 2, H2);
  g.beginPath(); g.rect(0, 0, cover, H2); g.rect(W2 - cover, 0, cover, H2); g.clip(); g.globalCompositeOperation = 'screen';
  const fl = g.createRadialGradient(W2 / 2, H2 + 120, 60, W2 / 2, H2 + 120, 1250);
  fl.addColorStop(0, 'rgba(255,170,110,.42)'); fl.addColorStop(.55, 'rgba(170,70,50,.16)'); fl.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fl; g.fillRect(0, 0, W2, H2); g.restore();
}

/** render satu frame gaya Film Bisu */
export function renderSilent(ctx, plan, t, OW, OH) {
  const S = plan.scenes ?? [], tm = sfTiming(plan), vert = OH > OW;
  let vt = SEC.CHASE.t0, card = null, cardT = 0, exposure = 1, cur = -1;
  if (plan.title && t < tm.introEnd) { card = titleCard(plan); cardT = t; exposure = .25 + .75 * ss((t - .15) / .6); }
  else if (t >= tm.outroStart && (plan.outro || plan.title)) { card = endCard(plan); cardT = t - tm.outroStart; }
  else if (S.length) {
    let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
    const [st, en] = span(S, i, tm), sp = sfSpec(S[i]), dur = Math.max(.5, en - st), cd = cardDur(sp, dur), lt = clamp(t - st, 0, dur); cur = i;
    if (lt < cd) { card = cardSpec(sp.card, sp.cardText || S[i].text || '', i + 1); cardT = lt; }
    else vt = vtOf(sp.shot, lt - cd, Math.max(.5, dur - cd));
  }
  const fr = filmFrame(vt, t, card, cardT, exposure);
  const curtain = Math.min(plan.title ? ss((t - .25) / 1.1) : 1, 1 - ss((t - (plan.duration - 1.5)) / 1.1));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!vert) {
    const g = OUT.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    theatre(g, W, H, GATE, Math.max(.3, fr.mean), 1);
    g.save(); g.beginPath(); g.roundRect(GATE.x, GATE.y, GATE.w, GATE.h, 22); g.clip(); g.drawImage(fr.dev, GATE.x, GATE.y); damage(g, GATE.x, GATE.y, FW, FH, fr.frame, fr.str); g.restore();
    if (curtain < 1) curtainsOver(g, curtain, Math.max(.55, fr.mean), W, H);
    ctx.drawImage(OUT, 0, 0, OW, OH);
  } else {
    // tegak: layar 4:3 di tengah, tirai di sisi, papan nama di atas, kartu kalimat di bawah
    const cw = 70, gw = OW - cw * 2, gh = Math.round(gw * FH / FW), gy = Math.round(OH * .25);
    theatre(ctx, OW, OH, { x: cw, y: 0, w: gw, h: OH }, Math.max(.3, fr.mean), 1);
    ctx.save(); ctx.beginPath(); ctx.roundRect(cw, gy, gw, gh, 16); ctx.clip(); ctx.drawImage(fr.dev, cw, gy, gw, gh);
    ctx.translate(cw, gy); ctx.scale(gw / FW, gh / FH); damage(ctx, 0, 0, FW, FH, fr.frame, fr.str); ctx.restore();
    const glow = ctx.createRadialGradient(OW / 2, gy + gh / 2, gw * .3, OW / 2, gy + gh / 2, gw * .95); glow.addColorStop(0, `rgba(255,236,200,${.08 * fr.mean})`); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, OW, OH);
    if (plan.title) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ece5d5'; let sz = 70; ctx.font = `900 ${sz}px "Playfair Display SC"`;
      while (ctx.measureText(plan.title.toUpperCase()).width > OW - 200 && sz > 34) { sz -= 4; ctx.font = `900 ${sz}px "Playfair Display SC"`; }
      ctx.globalAlpha = .9; ctx.fillText(plan.title.toUpperCase(), OW / 2, gy - 150);
      ctx.font = 'italic 400 34px "Old Standard TT"'; ctx.fillText(plan.silentSub || 'sebuah kisah dalam satu gulungan', OW / 2, gy - 82); ctx.globalAlpha = 1;
    }
    if (cur >= 0 && !card && plan.showSubtitles !== false) {
      const sc = S[cur], [st, en] = span(S, cur, tm), a = clamp((t - st) / .3) * (1 - clamp((t - en + .25) / .25));
      const font = s => `italic 400 ${s}px "Old Standard TT"`, { sz, ls } = fitLines(sc.text || '', font, 50, OW - 260, 4);
      const ch = ls.length * sz * 1.3 + 90, cy = gy + gh + 60;
      ctx.globalAlpha = a; ctx.fillStyle = '#0e0d0b'; ctx.fillRect(cw + 20, cy, gw - 40, ch);
      ctx.strokeStyle = '#ece5d5'; ctx.lineWidth = 2; ctx.strokeRect(cw + 34, cy + 14, gw - 68, ch - 28); ctx.lineWidth = 4; ctx.strokeRect(cw + 46, cy + 26, gw - 92, ch - 52);
      ctx.fillStyle = '#ece5d5'; ctx.font = font(sz); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ls.forEach((l, k) => ctx.fillText(l, OW / 2, cy + 45 + sz * .65 + k * sz * 1.3)); ctx.globalAlpha = 1;
    }
    if (curtain < 1) curtainsOver(ctx, curtain, Math.max(.55, fr.mean), OW, OH);
  }
  ctx.restore();
}

/** bunyi otomatis: derak proyektor saat kartu, jatuh / tabrakan / roti patah di gambar */
export function silentCues(plan) {
  const S = plan.scenes ?? [], tm = sfTiming(plan), out = [];
  if (plan.title) out.push({ t: .2, kind: 'tick', gain: .5 });
  const at = (shot, st, dur, hit) => { const [a] = win(shot), len = win(shot)[1] - a, r = rateOf(shot, dur), off = Math.max(0, len - dur * r) * (shot === 'bakery' ? 0 : .5); return st + (hit - a - off) / r; };
  S.forEach((sc, i) => {
    const [st, en] = span(S, i, tm), sp = sfSpec(sc), dur = Math.max(.5, en - st), cd = cardDur(sp, dur), d2 = Math.max(.5, dur - cd), s2 = st + cd;
    if (cd) out.push({ t: st + .05, kind: sp.card === 'shout' ? 'hit' : 'tick', gain: .45 }); else if (i > 0) out.push({ t: st + .02, kind: 'tick', gain: .35 });
    const hits = { bakery: [['fall', 'drop'], ['bounce', 'pop']], market: [['plank', 'pop'], ['melonDown', 'hit']], chase: [['grab', 'swipe']], roll: [['stop', 'pop']], tender: [['crack', 'pop']] }[sp.shot] || [];
    for (const [h, kind] of hits) { const tt = at(sp.shot, s2, d2, HIT[h]); if (tt > s2 && tt < en) out.push({ t: tt, kind, gain: .55 }); }
  });
  if (plan.outro || plan.title) out.push({ t: tm.outroStart + .05, kind: 'tick', gain: .45 });
  return out.filter(c => c.t > 0 && c.t < plan.duration - .2);
}
