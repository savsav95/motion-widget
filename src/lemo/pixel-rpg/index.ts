// @ts-nocheck
// Sutradara gaya "16-bit Pixel RPG" untuk Motion. Mesin, tokoh, latar & UI diadaptasi dari
// Lemo-Opuscar (styles/pixel-rpg/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Tiap kalimat = satu "shot" dari kosakata demo aslinya; kalimat tampil sebagai kotak dialog yang diketik.
import { W, H, C, T, FB, LUT, GBI, darken, whiten, mosaic, bayer, bayer8, hash, clamp, ss, eo, eio } from './px';
import { text, textW, textOutlined, wrap, hasGlyph } from './font';
import { win, battleMsg, hand } from './ui';
import { portraitArlo, portraitWren, portraitWren8 } from './portraits';
import { corridor, doorScene, CORR } from './scenes';
import { village, campfire, battle, BATTLE, half } from './memscenes';
import { crystal, halo } from './props';

export const PX_SHOTS = ['corridor', 'shrine', 'gate', 'village', 'campfire', 'battle', 'menu', 'levelup'] as const;
export const PX_PALETTES = ['full', 'faded', 'gb', 'nes'] as const;
export const PX_TRANS = ['mosaic', 'fade', 'swirl', 'cut', 'flash'] as const;
export interface PixelSpec {
  shot: typeof PX_SHOTS[number]; who?: 'arlo' | 'wren' | 'none'; expr?: 'neutral' | 'wistful' | 'smile' | 'sad' | 'determined';
  palette?: typeof PX_PALETTES[number]; msg?: string; items?: string[]; level?: number; transition?: typeof PX_TRANS[number];
}
const EXPRS = ['neutral', 'wistful', 'smile', 'sad', 'determined'];

// regex dibuat dari string agar aman di bundel ASCII
const RX = { dia: new RegExp('[\\u0300-\\u036f]', 'g'), dq: new RegExp('[\\u201c\\u201d"\\u00ab\\u00bb]', 'g'), sq: new RegExp('[\\u2018\\u2019`\']', 'g'), ell: new RegExp('\\u2026', 'g'), dash: new RegExp('[\\u2013\\u2014]', 'g') };
/** bersihkan teks agar hanya memakai huruf yang ada di font piksel */
export function pxText(s: string, upper = false) {
  let r = String(s ?? '').normalize('NFD').replace(RX.dia, '').replace(RX.dq, '').replace(RX.sq, '').replace(/;/g, ',').replace(RX.ell, '...').replace(RX.dash, '-').replace(/&/g, '+');
  if (upper) r = r.toUpperCase();
  return [...r].map(ch => hasGlyph(ch) ? ch : ch === '\n' ? ' ' : '').join('').replace(/\s+/g, ' ').trim();
}
export function cleanPixel(o: any): PixelSpec | undefined {
  if (!o || typeof o !== 'object') return undefined;
  const shot = PX_SHOTS.includes(o.shot) ? o.shot : 'corridor';
  return {
    shot, who: o.who === 'wren' || o.who === 'none' ? o.who : 'arlo', expr: EXPRS.includes(o.expr) ? o.expr : undefined,
    palette: PX_PALETTES.includes(o.palette) ? o.palette : undefined, transition: PX_TRANS.includes(o.transition) ? o.transition : undefined,
    msg: o.msg ? pxText(o.msg, true).slice(0, 28) : undefined,
    items: Array.isArray(o.items) ? o.items.map(x => pxText(x, true).slice(0, 18)).filter(Boolean).slice(0, 4) : undefined,
    level: o.level != null && isFinite(+o.level) ? clamp(Math.round(+o.level), 1, 99) : undefined,
  };
}

// ——— keluaran: indeks → RGB → kanvas kecil → diperbesar tanpa penghalusan ———
const mk = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
const outs = new Map();
function out(w, h) {
  const k = w + 'x' + h; if (outs.has(k)) return outs.get(k);
  const c = mk(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), o = { c, g, img, u32: new Uint32Array(img.data.buffer) };
  outs.set(k, o); return o;
}
const fb = new FB(), tall = new FB(320, 569), bufA = new Uint32Array(W * H);
const lutOf = (p) => p === 'gb' ? LUT.gb4 : p === 'nes' ? LUT.nesKeep : p === 'faded' ? LUT.faded : LUT.full;
function present(u32, f, L) { const d = f.d; for (let i = 0; i < d.length; i++) u32[i] = L[d[i]]; }

// ——— kotak dialog: kalimat dipecah per halaman (3 baris), diketik huruf demi huruf ———
function pages(s, maxW, perPage) { const ls = wrap(s, maxW), P = []; for (let i = 0; i < ls.length; i += perPage) P.push(ls.slice(i, i + perPage)); return P.length ? P : [[]]; }
function dialogBox(f, o) {
  const { X, Y, Wd, Hd, skin, portrait, lines: perPage, lh } = o, gb = skin === 'gb', sc = o.sc || 1;
  win(f, X, Y, Wd, Hd, skin);
  let tx = X + (gb ? 6 : 10);
  if (portrait) {
    const p = portrait, px = X + 5, py = Y + Math.min(5, Math.round((Hd - p.h) / 2));
    if (skin === 'snes') { f.rect(px - 1, py - 1, p.w + 2, p.h + 2, C.ink); f.gradV(px, py, p.w, p.h, [C.navy, C.night]); }
    f.blit(p, px, py); tx = px + p.w + 7;
  }
  const P = pages(o.text, (X + Wd - tx - 8) / sc, perPage), total = o.text.length || 1;
  // waktu tiap halaman sebanding jumlah hurufnya; ketikan selesai ±80% durasi halaman
  const lens = P.map(pg => pg.join(' ').length + 1), sum = lens.reduce((a, b) => a + b, 0);
  let acc = 0, pi = 0; const u = clamp(o.u, 0, 1);
  for (; pi < P.length - 1; pi++) { if (u < (acc + lens[pi]) / sum) break; acc += lens[pi]; }
  const pu0 = acc / sum, pu1 = (acc + lens[pi]) / sum, pdur = (pu1 - pu0) * o.dur, lt = (u - pu0) * o.dur;
  const cps = clamp(lens[pi] / Math.max(.4, pdur * .8), 14, 60), n = Math.max(0, Math.floor(lt * cps));
  const col = gb ? GBI[0] : C.white, sh = gb || skin === 'nes' ? null : C.night;
  let used = 0;
  P[pi].forEach((ln, i) => { const vis = ln.slice(0, Math.max(0, n - used)); used += ln.length + 1; text(f, vis, tx, Y + (gb ? 5 : 9) + i * lh, col, sh, sc); });
  if (n >= lens[pi] - 1 && Math.floor(o.t * 3) % 2 === 0) text(f, '▼', X + Wd - (gb ? 10 : 14), Y + Hd - (gb ? 10 : 12), gb ? GBI[1] : C.white);
  void total;
}
function portraitOf(sp, skin) {
  if (!sp || sp.who === 'none') return null;
  if (sp.who === 'wren') return skin === 'nes' ? portraitWren8() : portraitWren(sp.expr === 'smile' || !sp.expr ? 'smile' : 'open');
  return portraitArlo(sp.expr || 'neutral');
}

// ——— satu shot ———
function walkPose(lt, fps = 8) { return 'walk' + (Math.floor(lt * fps) % 4); }
function drawShot(f, sc, sp, t, lt, dur, seed) {
  sp = { ...sp, msg: sp.msg ? pxText(sp.msg, true) : undefined, items: sp.items?.map(x => pxText(x, true)).filter(Boolean) };
  const p = clamp(lt / Math.max(.1, dur), 0, 1), ch = sp.who === 'wren' ? 'wren' : 'arlo';
  switch (sp.shot) {
    case 'corridor': {
      const walkT = Math.min(lt, dur * .75), hx = 70 + Math.min(walkT * 30, 215), moving = lt < dur * .75 && hx < 285;
      const cam = Math.round(clamp(hx - 130, 0, 99));
      corridor(f, t, cam, { x: hx, pose: moving ? walkPose(lt) : (seed % 2 ? 'lookup' : 'idle'), ch, flare: 0 });
      break;
    }
    case 'shrine': {
      const flare = lt > dur * .35 && lt < dur * .35 + .8 ? 7 * (1 - (lt - dur * .35) / .8) : 0;
      corridor(f, t, 99, { x: CORR.heroStop - 6, pose: p < .35 ? 'idle' : p < .7 ? 'lookup' : 'grip', ch, flare });
      break;
    }
    case 'gate': {
      const TOPY = -300, camY = p < .55 ? TOPY * eio(clamp(p / .5, 0, 1)) : TOPY * (1 - eio(clamp((p - .55) / .3, 0, 1)));
      const open = p < .7 ? 0 : eio(clamp((p - .7) / .3, 0, 1)) * .6, y = p > .85 ? 138 - Math.round((p - .85) / .15 * 8) : 146;
      doorScene(f, t, camY, { open, torch: clamp(p * 1.4, 0, 1), runes: 1, hero: { x: 160, y, ch, pose: p > .85 ? 'backwalk' + (Math.floor(lt * 8) % 2) : p > .5 ? 'backbreathe' : 'backlook', wind: .5, sil: 0 } });
      break;
    }
    case 'village': { const h = village(t, Math.min(lt, 7)); return { half: h }; }
    case 'campfire': campfire(f, t, seed % 2 ? 6.5 : Math.min(lt, 4)); break;
    case 'battle': {
      const hitAt = Math.max(1.2, dur * .55), st = { wrenVis: sp.who === 'wren', wrenX: BATTLE.wrenX1, wrenPose: lt < hitAt ? 'cast' : 'idle', arloPose: 'ready' };
      st.ward = sp.who === 'wren' && lt < hitAt ? clamp(lt / .3, 0, 1) : 0;
      st.charge = clamp((lt - .3) / Math.max(.3, hitAt - .3), 0, 1) * (lt < hitAt ? 1 : 0);
      st.beam = lt >= hitAt && lt < hitAt + .2 ? 1 - (lt - hitAt) / .2 : 0;
      if (lt >= hitAt && lt < hitAt + .6) st.arloPose = 'hurt'; else if (lt >= hitAt + .6 && lt < hitAt + 1.1) st.arloPose = 'attack';
      battle(f, t, lt, st);
      if (sp.msg) battleMsg(f, sp.msg, lt);
      return { hitAt };
    }
    case 'menu': {
      corridor(f, t, 99, { x: CORR.heroStop, pose: 'idle', ch, flare: 0 });
      const items = sp.items?.length ? sp.items : ['YA', 'TIDAK'], ttl = sp.msg || 'PILIH';
      const w = Math.max(120, Math.max(textW(ttl), ...items.map(s => textW(s))) + 40), h = 22 + items.length * 13, dx = Math.round(-w * 1.1 * (1 - eo(clamp(lt / .3, 0, 1))));
      const x = 8 + dx, y = 8;
      win(f, x, y, w, h);
      text(f, ttl, x + 10, y + 6, C.yellow, C.night);
      const cur = clamp(Math.floor(clamp((lt - .5) / Math.max(.5, dur * .75 - .5), 0, .999) * items.length), 0, items.length - 1);
      items.forEach((s, i) => text(f, s, x + 22, y + 20 + i * 13, i === cur ? C.white : C.steel, C.night));
      hand(f, x + 7, y + 19 + cur * 13, t, true);
      return { cur };
    }
    case 'levelup': {
      doorScene(f, t, 0, { open: 0, torch: clamp(p * 2, 0, 1), runes: 1, hero: { x: 160, y: 146, ch, pose: p < .5 ? 'backlook' : 'backbreathe', wind: .4, sil: 0 } });
      const nm = sp.msg || (ch === 'wren' ? 'WREN' : 'ARLO'), lv = sp.level ?? 12, fill = eo(clamp((lt - .3) / Math.max(.6, dur * .5), 0, 1)), up = fill >= 1;
      const dy = Math.round(-50 * (1 - eo(clamp(lt / .3, 0, 1)))), x = 6, y = 6 + dy, w = Math.max(160, textW(nm) + 100);
      win(f, x, y, w, 40);
      text(f, nm, x + 8, y + 7, C.white, C.night); text(f, 'LV ' + (up ? lv + 1 : lv), x + w - 44, y + 7, up ? C.yellow : C.steel, C.night);
      text(f, 'EXP', x + 8, y + 22, C.silver, C.night);
      const bx = x + 32, bw = w - 44; f.rect(bx - 1, y + 22, bw + 2, 6, C.ink); f.rect(bx, y + 23, bw, 4, C.night); f.rect(bx, y + 23, Math.round(bw * fill), 2, C.lime); f.rect(bx, y + 25, Math.round(bw * fill), 2, C.green);
      if (up) { const s = 'LEVEL UP!'; textOutlined(f, s, Math.round((W - textW(s, 2)) / 2), 62 + Math.round(Math.sin(lt * 6) * 1.5), y2 => y2 < 2 ? C.white : y2 < 4 ? C.yellow : C.amber, C.ink, 2); }
      return { up };
    }
  }
  return {};
}
const defPalette = (sp) => sp.shot === 'village' ? 'gb' : sp.shot === 'campfire' ? 'nes' : sp.shot === 'corridor' || sp.shot === 'shrine' || sp.shot === 'gate' ? (sp.palette || 'faded') : (sp.palette || 'full');
const skinOf = (pal) => pal === 'gb' ? 'gb' : pal === 'nes' ? 'nes' : 'snes';

// ——— kartu judul & penutup (teks sendiri, gaya kartu judul demo) ———
const titleCol = (y) => y < 2 ? C.white : y < 4 ? C.silver : y < 6 ? C.steel : C.slate;
const endCol = (y) => y < 2 ? C.white : y < 4 ? C.yellow : y < 6 ? C.amber : C.orange;
function starsBg(f, t) {
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) f.d[y * f.w + x] = bayer(x, y) < y / f.h * .8 ? C.night : C.ink;
  for (let i = 0; i < 70; i++) { const x = Math.floor(hash(i, 31) * f.w), y = Math.floor(hash(i, 32) * f.h); if (Math.floor(t * 3 + i) % 5) f.px(x, y, hash(i, 33) < .3 ? C.silver : C.slate); }
}
function bigLines(s, maxW) { const sc = textW(s, 2) <= maxW * 2 - 20 ? 2 : 1; const ls = wrap(s, (maxW - 10) / sc); return { sc, ls: ls.slice(0, 3) }; }
function card(f, t, lt, s, end) {
  starsBg(f, t);
  const xs = crystal(Math.floor(t * 8)); halo(f, 160, 36, 16, .9); f.blit(xs, 160 - (xs.w >> 1), 36 - (xs.h >> 1));
  const { sc, ls } = bigLines(s, 300);
  ls.forEach((l, i) => { const y = 64 + i * (sc * 10 + 4); const tmp = l; textOutlined(f, tmp, Math.round((W - textW(tmp, sc)) / 2), y, end ? endCol : titleCol, C.ink, sc); });
  const cue = end ? 'CONTINUE' : 'PRESS START', cy = 64 + ls.length * (sc * 10 + 4) + 16;
  if (lt > .5 && Math.floor(t * 2.5) % 2 === 0) { text(f, cue, 160 - Math.round(textW(cue) / 2) + 4, cy, C.white, C.navy); text(f, '▶', 160 - Math.round(textW(cue) / 2) - 8, cy, C.yellow); }
  if (end) { const u = lt / 4, sx = -20 + u * 360, sy = 170 - u * 150 + Math.sin(u * 9) * 6; for (let i = 0; i < 16; i++) { const x = Math.round(sx - i * 1.4), y = Math.round(sy + i * .6 + Math.sin(t * 7 - i * .7) * 1.6); f.px(x, y, i % 5 === 0 ? C.scarfL : C.scarf); f.px(x, y + 1, C.scarfD); } }
}

// ——— efek pindah shot ———
function swirl(u32, src, s) {
  const n = 1 + Math.round(6 * s);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x - W / 2, dy = y - H / 2, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + s * 7 * (1.2 - r / 190);
    let sx = Math.round(W / 2 + Math.cos(a) * r * (1 - s * .35)), sy = Math.round(H / 2 + Math.sin(a) * r * (1 - s * .35));
    sx = clamp(Math.floor(sx / n) * n, 0, W - 1); sy = clamp(Math.floor(sy / n) * n, 0, H - 1);
    u32[y * W + x] = src[sy * W + sx];
  }
  if (s > .85) u32.fill(0xffffffff); else if (s > .7) for (let i = 0; i < u32.length; i++) if (bayer(i % W, (i / W) | 0) < .5) u32[i] = 0xffffffff;
}
function shake(u32, dx, dy) { if (!dx && !dy) return; const s = u32.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - dx, Y = y - dy; u32[y * W + x] = X < 0 || Y < 0 || X >= W || Y >= H ? 0xff000000 : s[Y * W + X]; } }

export function pxSpec(sc) { return sc.pixel || { shot: 'corridor', who: 'arlo' }; }
export function transIn(S, i) { const sp = pxSpec(S[i]), pv = S[i - 1] && pxSpec(S[i - 1]); if (!pv) return 'fade'; if (sp.transition) return sp.transition; if (sp.shot === 'battle' && pv.shot !== 'battle') return 'swirl'; return defPalette(sp) !== defPalette(pv) ? 'mosaic' : sp.shot !== pv.shot ? 'fade' : 'cut'; }
export function timing(plan) {
  const S = plan.scenes, introEnd = plan.title ? Math.max(1.2, plan.voOffset ?? 1.5) : 0;
  const lastEnd = Math.max(0, ...(plan.subtitles ?? []).map(c => c.end), S.length ? S[S.length - 1].start + 1 : 0);
  const outroStart = plan.outro ? Math.min(plan.duration - 1.2, lastEnd + .4) : plan.duration;
  return { introEnd, outroStart };
}
function sceneAt(S, t) { let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < (S[0]?.start ?? 0) ? 0 : S.length - 1; return i; }

/** gambar satu shot ke u32 320×180 (sudah ber-LUT), kembalikan info dialog */
function renderScene(S, i, t, u32, withDialog, tm) {
  const sc = S[i], sp = pxSpec(sc), st = i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, en = i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : sc.end;
  const lt = Math.max(0, t - st), dur = Math.max(.5, en - st), pal = defPalette(sp), skin = skinOf(pal);
  fb.clear(C.ink);
  const r = drawShot(fb, sc, sp, t, lt, dur, i);
  const txt = pxText(sc.text || '');
  const dlg = txt ? { text: txt, u: lt / dur, dur, t, skin, portrait: portraitOf(sp, skin) } : null;
  if (r.half) { if (withDialog && dlg) dialogBox(r.half, { ...dlg, X: 3, Y: 62, Wd: 154, Hd: 26, lines: 2, lh: 9, portrait: null }); halfBlit(r.half); }
  else if (withDialog && dlg) dialogBox(fb, { ...dlg, X: 8, Y: 134, Wd: 304, Hd: 42, lines: 3, lh: 12 });
  let L = lutOf(pal);
  if (sp.shot === 'battle' && r.hitAt != null && lt >= r.hitAt && lt < r.hitAt + .09) L = whiten(LUT.full, 1);
  present(u32, fb, L);
  if (sp.shot === 'battle' && r.hitAt != null && lt >= r.hitAt && lt < r.hitAt + .35) { const k = Math.floor((lt - r.hitAt) * 24); shake(u32, [3, -3, 2, -2, 1, -1, 1, 0, 0][k] || 0, [0, 2, -2, 1, -1, 0, 1, 0, 0][k] || 0); }
  return { sp, pal, skin, dlg, lt, dur, st, en };
}
function halfBlit(h) { for (let y = 0; y < 90; y++) for (let x = 0; x < 160; x++) { const c = h.d[y * 160 + x], i = y * 2 * W + x * 2; fb.d[i] = c; fb.d[i + 1] = c; fb.d[i + W] = c; fb.d[i + W + 1] = c; } }

// panel status rombongan (hiasan bawah, tampilan tegak)
function partyBar(f, x, y, t, sp, skin) {
  win(f, x, y, 308, 44, skin);
  const gb = skin === 'gb', c1 = gb ? GBI[0] : C.white, c2 = gb ? GBI[1] : C.silver, sh = gb || skin === 'nes' ? null : C.night;
  [['ARLO', 'LV 12', .62 + .1 * Math.sin(t * .7), C.lime], ['WREN', 'LV 11', .8 + .08 * Math.sin(t * .9 + 1), C.cyan]].forEach(([n, lv, v, col], k) => {
    const yy = y + 9 + k * 16, act = (sp?.who === 'wren') === (k === 1);
    if (act && Math.floor(t * 3) % 2 === 0) text(f, '▶', x + 8, yy, gb ? GBI[0] : C.yellow);
    text(f, n, x + 18, yy, act ? c1 : c2, sh); text(f, lv, x + 54, yy, c2, sh);
    const bx = x + 96, bw = 196; f.rect(bx - 1, yy, bw + 2, 7, gb ? GBI[0] : C.ink); f.rect(bx, yy + 1, bw, 5, gb ? GBI[3] : C.night); f.rect(bx, yy + 1, Math.round(bw * v), 5, gb ? GBI[1] : col);
  });
}
/** render penuh satu frame gaya Pixel RPG ke ctx (W×H keluaran) */
export function renderPixelRpg(ctx, plan, t, OW, OH) {
  const S = plan.scenes ?? [], tm = timing(plan), vert = OH > OW;
  const o = out(W, H);
  let info = null, mode = 'scene';
  if (plan.title && t < tm.introEnd) {
    mode = 'title'; fb.clear(C.ink); card(fb, t, t, pxText(plan.title, true), false);
    let L = LUT.full; if (t < .4) L = darken(L, 1 - t / .4); if (t > tm.introEnd - .35) L = darken(L, (t - (tm.introEnd - .35)) / .35);
    present(o.u32, fb, L);
  } else if (plan.outro && t >= tm.outroStart) {
    mode = 'end'; const lt = t - tm.outroStart; fb.clear(C.ink); card(fb, t, lt, pxText(plan.outro, true), true);
    let L = LUT.full; if (lt < .3) L = whiten(L, 1 - lt / .3); if (t > plan.duration - .5) L = darken(L, clamp((t - (plan.duration - .5)) / .5, 0, 1));
    present(o.u32, fb, L);
  } else if (S.length) {
    const i = sceneAt(S, t);
    info = renderScene(S, i, t, o.u32, !vert, tm);
    // transisi masuk
    const tr = transIn(S, i), into = t - info.st;
    if (i > 0 && tr === 'mosaic' && into < .4) { if (into < .2) { renderScene(S, i - 1, S[i - 1].end - .01, o.u32, !vert, tm); mosaic(o.u32, Math.round(1 + 15 * into / .2)); } else mosaic(o.u32, Math.round(1 + 15 * (1 - (into - .2) / .2))); }
    else if (i > 0 && tr === 'swirl' && into < .7) { renderScene(S, i - 1, S[i - 1].end - .01, bufA, !vert, tm); swirl(o.u32, bufA, Math.pow(into / .7, 1.4)); }
    else if (tr === 'fade' && into < .35) { const L = darken(lutOf(info.pal), 1 - into / .35); for (let k = 0; k < fb.d.length; k++) o.u32[k] = L[fb.d[k]]; }
    else if (tr === 'flash' && i > 0 && into < .25) { const L = whiten(lutOf(info.pal), 1 - into / .25); for (let k = 0; k < fb.d.length; k++) o.u32[k] = L[fb.d[k]]; }
    if (i === 0 && into < .35 && tr !== 'fade') { const L = darken(lutOf(info.pal), 1 - into / .35); for (let k = 0; k < fb.d.length; k++) o.u32[k] = L[fb.d[k]]; }
  }
  o.g.putImageData(o.img, 0, 0);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, OW, OH);
  if (!vert) { ctx.drawImage(o.c, 0, 0, OW, OH); ctx.restore(); return; }
  // ——— tegak: layar game di tengah atas, dialog besar di bawahnya ———
  const TH = Math.round(OH / OW * W), sy0 = Math.round(TH * .24);
  const pal = info?.pal ?? 'full', L = lutOf(pal);
  starsBg(tall, t);
  if (plan.title && mode === 'scene') { const s = pxText(plan.title, true), { sc, ls } = bigLines(s, 300); ls.forEach((l, k) => textOutlined(tall, l, Math.round((W - textW(l, sc)) / 2), Math.round(sy0 / 2) - ls.length * (sc * 5 + 2) + k * (sc * 10 + 4), titleCol, C.ink, sc)); }
  // bingkai layar
  tall.rect(0, sy0 - 3, W, 2, C.slate); tall.rect(0, sy0 + H + 1, W, 2, C.slate);
  if (info?.dlg) dialogBox(tall, { ...info.dlg, X: 6, Y: sy0 + H + 14, Wd: 308, Hd: 112, lines: 4, lh: 24, sc: 2, skin: info.skin });
  if (info) partyBar(tall, 6, sy0 + H + 136, t, info.sp, info.skin);
  const ot = out(W, TH); present(ot.u32, tall, L);
  for (let y = 0; y < H; y++) ot.u32.set(o.u32.subarray(y * W, y * W + W), (sy0 + y) * W);
  ot.g.putImageData(ot.img, 0, 0);
  ctx.drawImage(ot.c, 0, 0, OW, OH); ctx.restore();
}

/** titik waktu bunyi (untuk SFX otomatis) */
export function pixelCues(plan) {
  const S = plan.scenes ?? [], tm = timing(plan), cues = [];
  if (plan.title) cues.push({ t: .1, kind: 'shimmer' });
  S.forEach((sc, i) => {
    const sp = pxSpec(sc), st = i === 0 ? Math.max(sc.start, tm.introEnd) : sc.start, en = i === S.length - 1 ? Math.min(sc.end, tm.outroStart) : sc.end, dur = Math.max(.5, en - st), tr = transIn(S, i);
    if (i > 0 && tr === 'mosaic') cues.push({ t: st, kind: 'glitch' });
    if (i > 0 && tr === 'swirl') cues.push({ t: st, kind: 'whoosh' });
    if (sc.text) cues.push({ t: st + .1, kind: 'typing' });
    if (sp.shot === 'battle') cues.push({ t: st + Math.max(1.2, dur * .55), kind: 'hit' });
    if (sp.shot === 'menu') { const n = (sp.items?.length || 2); for (let k = 1; k < n; k++) cues.push({ t: st + .5 + k / n * Math.max(.5, dur * .75 - .5), kind: 'tick' }); }
    if (sp.shot === 'levelup') cues.push({ t: st + .3 + Math.max(.6, dur * .5), kind: 'shimmer' });
    if (sp.shot === 'shrine') cues.push({ t: st + dur * .35, kind: 'ping' });
  });
  if (plan.outro) cues.push({ t: tm.outroStart, kind: 'shimmer' });
  return cues.filter(c => c.t < plan.duration - .2);
}
