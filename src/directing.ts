/**
 * Gaya penyutradaraan & momen kejutan (berlaku untuk semua gaya, di atas gambar tiap gaya).
 *
 * Gaya (plan.direct.preset):
 *  - santai    : vinyet hangat lembut, tanpa hentakan
 *  - dinamis   : hentakan zoom kecil tiap kalimat baru
 *  - sinematik : bingkai lebar (letterbox), dorongan kamera pelan, warna sinematik
 *  - komedi    : pantulan zoom tiap kalimat baru + goyang kecil
 * Momen (plan.direct.moments, 1–2 per video, dipilih dari kalimat):
 *  - punch   : zoom dramatis singkat (angka / kejutan)
 *  - crash   : zoom kencang + garis kecepatan (kejutan, komedi)
 *  - freeze  : gambar membeku seperti foto (kilatan + bingkai miring)
 *  - montage : kilas balik cepat beberapa adegan sebelumnya (kalimat penutup)
 *  - pip     : kartu adegan sebelumnya muncul di pojok (kalimat pembanding "dulu/tapi/sebaliknya")
 */
import type { SfxName } from './motionlib';

export const DIR_PRESETS = ['santai', 'dinamis', 'sinematik', 'komedi'] as const;
export type DirPreset = typeof DIR_PRESETS[number];
export const DIR_LABEL: Record<DirPreset, string> = { santai: 'Santai', dinamis: 'Dinamis (cepat)', sinematik: 'Sinematik', komedi: 'Komedi' };
export type MomentKind = 'punch' | 'crash' | 'freeze' | 'montage' | 'pip';
export interface Moment { kind: MomentKind; t: number; dur: number; srcs?: number[] }
export interface DirectSpec { preset: DirPreset; moments: Moment[] }

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Fr = { W: number; H: number; u: number; v: boolean };
interface PlanLike { style?: string; duration: number; voOffset?: number; orientation?: string; showSubtitles?: boolean; edCaption?: boolean; scenes: { start: number; end: number; text?: string }[]; direct?: DirectSpec }

const TEXTY = new Set(['kinetic', 'editorial', 'dataviz']);
/** gaya yang cocok per gaya visual */
export function presetsFor(style?: string): DirPreset[] {
  if (style === 'horror' || style === 'shadow-puppet') return ['santai', 'sinematik'];
  if (TEXTY.has(style ?? '')) return ['santai', 'dinamis'];
  if (style === 'map') return ['santai', 'dinamis', 'sinematik'];
  return [...DIR_PRESETS];
}
/** momen yang boleh per gaya visual (3D Sinematik: tanpa gambar adegan lain — dunia 3D berat dibangun ulang) */
function kindsFor(style?: string): MomentKind[] {
  if (style === 'cine3d' || style === 'planet') return ['punch', 'crash', 'freeze'];
  if (TEXTY.has(style ?? '')) return ['punch', 'montage'];
  if (style === 'horror') return ['freeze', 'pip'];
  if (style === 'shadow-puppet') return ['freeze', 'pip', 'montage'];
  if (style === 'map') return ['punch', 'freeze', 'pip'];
  return ['punch', 'crash', 'freeze', 'montage', 'pip'];
}
const WANT: Record<DirPreset, MomentKind[]> = {
  santai: ['pip', 'montage', 'freeze'], dinamis: ['punch', 'montage', 'crash'], sinematik: ['freeze', 'pip', 'montage'], komedi: ['crash', 'freeze', 'punch'],
};
const BUDGET: Record<DirPreset, number> = { santai: 1, dinamis: 2, sinematik: 2, komedi: 2 };

const SURPRISE = /\b(ternyata|tiba-tiba|tiba tiba|mendadak|mengejutkan|kaget|astaga|wow|bayangkan|justru|padahal|rupanya|siapa sangka|tak disangka)\b|!/i;
const NUMBER = /\d|\b(persen|juta|miliar|ribu|triliun|setengah)\b/i;
const CONTRAST = /\b(dulu|dahulu|sebelumnya|tapi|tetapi|namun|sedangkan|sebaliknya|berbeda|dibandingkan|bandingkan|sekarang|kini)\b/i;
const CLOSE = /\b(jadi|intinya|akhirnya|kesimpulannya|ingat|mulai sekarang|pada akhirnya|itulah)\b/i;
const FUNNY = /\b(malah|eh|lho|loh|kok|wkwk|haha|lucu|konyol|panik|kabur|jatuh|kepeleset|salah)\b/i;

interface Sent { text: string; start: number; end: number }
function sentences(plan: PlanLike): Sent[] {
  const out: Sent[] = [];
  for (const s of plan.scenes) { const tx = (s.text ?? '').trim(); if (!tx) continue; const last = out[out.length - 1]; if (last && last.text === tx && s.start - last.end < .3) last.end = s.end; else out.push({ text: tx, start: s.start, end: s.end }); }
  return out;
}
/** waktu kata pemicu di kalimat (perkiraan dari urutan kata) */
function wordTime(s: Sent, re: RegExp): number {
  const words = s.text.split(/\s+/); const k = words.findIndex(w => re.test(w)); const f = k < 0 ? .25 : (k + .5) / Math.max(1, words.length);
  return s.start + (s.end - s.start) * Math.min(.8, Math.max(.08, f));
}
function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

/** susun momen kejutan untuk gaya ini dari kalimat-kalimat naskah */
export function planDirecting(plan: PlanLike, preset: DirPreset): DirectSpec {
  const S = sentences(plan); const ok = new Set(kindsFor(plan.style)); const moments: Moment[] = [];
  const first = (plan.voOffset ?? 1) + .5; const n = S.length;
  const free = (a: number, b: number) => moments.every(m => b < m.t - 2.5 || a > m.t + m.dur + 2.5);
  const add = (m: Moment) => { if (m.t >= first && m.t + m.dur <= plan.duration - .3 && free(m.t, m.t + m.dur)) { moments.push(m); return true; } return false; };
  const order = [...WANT[preset], ...(['punch', 'freeze', 'pip', 'montage', 'crash'] as MomentKind[])].filter((k, i, a) => a.indexOf(k) === i && ok.has(k));
  const seed = hash(S.map(s => s.text).join('|'));
  for (const kind of order) {
    if (moments.length >= BUDGET[preset]) break;
    if (kind === 'montage') { // kilas balik di kalimat penutup
      if (n < 5) continue; let i = -1; for (let k = n - 1; k >= Math.max(3, n - 3); k--) if (CLOSE.test(S[k].text)) { i = k; break; } if (i < 0) i = n - 1;
      const s = S[i]; if (s.end - s.start < 1.6) continue; const pool = S.slice(1, i); const cnt = Math.min(4, pool.length); if (cnt < 3) continue;
      const srcs = Array.from({ length: cnt }, (_, k) => { const p = pool[Math.floor((k + .5) * pool.length / cnt)]; return +(p.start + (p.end - p.start) * .55).toFixed(2); });
      add({ kind, t: +(s.start + .12).toFixed(2), dur: +(cnt * .24).toFixed(2), srcs }); continue;
    }
    if (kind === 'pip') { // kartu adegan sebelumnya saat kalimat membandingkan
      for (let i = 2; i < n; i++) { const s = S[i]; if (!CONTRAST.test(s.text) || s.end - s.start < 2) continue; const back = /\b(dulu|dahulu|sebelumnya)\b/i.test(s.text) ? S[Math.max(1, i - 2)] : S[i - 1];
        if (add({ kind, t: +(s.start + .25).toFixed(2), dur: +Math.min(2.6, s.end - s.start - .45).toFixed(2), srcs: [+(back.start + (back.end - back.start) * .6).toFixed(2)] })) break; }
      continue;
    }
    // punch / crash / freeze: kalimat kejutan → angka → lucu → kalimat di tengah
    const re = kind === 'punch' ? new RegExp(SURPRISE.source + '|' + NUMBER.source, 'i') : kind === 'crash' ? new RegExp(SURPRISE.source + '|' + FUNNY.source, 'i') : SURPRISE;
    const cands = S.map((s, i) => ({ s, i })).filter(({ s, i }) => i > 0 && re.test(s.text) && s.end - s.start > (kind === 'freeze' ? 2.2 : 1.2));
    if (!cands.length) cands.push(...S.map((s, i) => ({ s, i })).filter(({ s, i }) => i > 1 && i < n - 1 && s.end - s.start > (kind === 'freeze' ? 3 : 2)).slice(0, 3));
    const pickC = cands.length ? [cands[seed % cands.length], ...cands] : [];
    for (const { s } of pickC) {
      const at = wordTime(s, kind === 'punch' ? new RegExp(SURPRISE.source + '|' + NUMBER.source, 'i') : re);
      const dur = kind === 'freeze' ? .75 : kind === 'crash' ? .75 : .55;
      if (kind === 'freeze' && at + dur > s.end - .1) continue;
      if (add({ kind, t: +at.toFixed(2), dur })) break;
    }
  }
  moments.sort((a, b) => a.t - b.t);
  return { preset, moments };
}
export function cleanDirect(d: any): DirectSpec | undefined {
  if (!d || !(DIR_PRESETS as readonly string[]).includes(d.preset)) return undefined;
  const K = ['punch', 'crash', 'freeze', 'montage', 'pip'];
  const moments = (Array.isArray(d.moments) ? d.moments : []).filter((m: any) => m && K.includes(m.kind) && isFinite(+m.t) && +m.dur > 0)
    .map((m: any) => ({ kind: m.kind, t: +m.t, dur: Math.min(3, +m.dur), srcs: Array.isArray(m.srcs) ? m.srcs.map(Number).filter(isFinite).slice(0, 5) : undefined }));
  return { preset: d.preset, moments };
}
/** SFX momen (ditambahkan saat mixing, ikut pilihan gaya di UI) */
export function directSfx(plan: PlanLike): { t: number; name: SfxName; gain?: number }[] {
  const D = plan.direct; if (!D) return []; const soft = plan.style === 'horror' ? .5 : 1; const out: { t: number; name: SfxName; gain?: number }[] = [];
  for (const m of D.moments) {
    if (m.kind === 'punch') out.push({ t: m.t - .02, name: 'whoosh-soft', gain: .7 * soft });
    if (m.kind === 'crash') { out.push({ t: m.t - .05, name: 'whoosh', gain: .8 * soft }); out.push({ t: m.t + .1, name: 'pop', gain: .7 * soft }); }
    if (m.kind === 'freeze') { out.push({ t: m.t, name: 'click', gain: .9 * soft }); out.push({ t: m.t + .02, name: 'shimmer', gain: .35 * soft }); }
    if (m.kind === 'montage') (m.srcs ?? []).forEach((_, k) => out.push({ t: m.t + k * (m.dur / (m.srcs!.length)), name: 'swipe', gain: .45 * soft }));
    if (m.kind === 'pip') out.push({ t: m.t, name: 'swipe', gain: .55 * soft });
  }
  return out;
}

// ---------------------------------------------------------------- gambar
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeO = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeIO = (x: number) => { x = clamp01(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
function mk(W: number, H: number): { c: any; g: Ctx } {
  const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  return { c, g: c.getContext('2d') };
}
let buf: { c: any; g: Ctx } | null = null;
function bufOf(W: number, H: number) { if (!buf || buf.c.width !== W || buf.c.height !== H) buf = mk(W, H); return buf; }
/** gambar diam (adegan lain / bingkai beku) disimpan per rencana */
const stills = new WeakMap<object, Map<string, any>>();
const noSubPlans = new WeakMap<object, any>();
function noSub(plan: any) { let p = noSubPlans.get(plan); if (!p) { p = { ...plan, showSubtitles: false, edCaption: false, direct: undefined }; noSubPlans.set(plan, p); } return p; }
function still(plan: any, key: string, F: Fr, draw: (g: Ctx) => void) {
  let m = stills.get(plan); if (!m) { m = new Map(); stills.set(plan, m); }
  let c = m.get(key); if (!c) { if (m.size > 8) m.delete(m.keys().next().value!); const o = mk(F.W, F.H); o.g.fillStyle = '#000'; o.g.fillRect(0, 0, F.W, F.H); draw(o.g); c = o.c; m.set(key, c); }
  return c;
}

function sentStarts(plan: PlanLike): number[] { const S = sentences(plan); return S.slice(1).map(s => s.start); }
const startCache = new WeakMap<object, number[]>();
function startsOf(plan: PlanLike) { let s = startCache.get(plan); if (!s) { s = sentStarts(plan); startCache.set(plan, s); } return s; }
function sentAt(plan: PlanLike, t: number): [number, number] { const S = sentences(plan); const s = S.find(x => t >= x.start && t < x.end); return s ? [s.start, s.end] : [t, t + 1]; }

/**
 * Gambar satu bingkai dengan gaya penyutradaraan. `base(ctx, plan, t)` = penggambar asli gaya itu.
 */
export function renderDirected(ctx: Ctx, plan: PlanLike, t: number, F: Fr, base: (c: Ctx, p: any, t: number) => void) {
  const D = plan.direct!; const P = D.preset; const M = D.moments.find(m => t >= m.t && t < m.t + m.dur);
  const W = F.W, H = F.H, cx = W / 2, cy = H * (F.v ? .46 : .5);

  // ---- momen yang mengganti seluruh gambar
  if (M && M.kind === 'freeze') {
    const img = still(plan, 'fz' + M.t, F, g => base(g, plan, M.t)); const k = (t - M.t) / M.dur;
    ctx.save(); ctx.fillStyle = '#14141c'; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .35; ctx.drawImage(img, -W * .05, -H * .05, W * 1.1, H * 1.1); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(10,10,16,.55)'; ctx.fillRect(0, 0, W, H);
    const s = .84 + .03 * easeO(k * 3), rot = (-3.2 + 1.2 * easeO(k * 2)) * Math.PI / 180, b = 18 * F.u;
    ctx.translate(cx, H / 2); ctx.rotate(rot); ctx.scale(s, s);
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 40 * F.u; ctx.fillStyle = '#fbfaf6'; ctx.fillRect(-W / 2 - b, -H / 2 - b, W + b * 2, H + b * (F.v ? 5 : 4)); ctx.shadowBlur = 0;
    ctx.drawImage(img, -W / 2, -H / 2, W, H); ctx.restore();
    const fl = 1 - clamp01((t - M.t) / .16); if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${fl * .9})`; ctx.fillRect(0, 0, W, H); }
    return;
  }
  if (M && M.kind === 'montage' && M.srcs?.length) {
    const n = M.srcs.length, step = M.dur / n, k = Math.min(n - 1, Math.floor((t - M.t) / step)), lt = (t - M.t - k * step) / step;
    const img = still(plan, 'mt' + M.srcs[k], F, g => base(g, noSub(plan), M.srcs![k]));
    ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); const z = 1.12 - .1 * easeO(lt), dx = (k % 2 ? 1 : -1) * W * .03 * (1 - lt);
    ctx.translate(cx + dx, H / 2); ctx.scale(z, z); ctx.drawImage(img, -W / 2, -H / 2, W, H); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 10 * F.u; ctx.strokeRect(22 * F.u, 22 * F.u, W - 44 * F.u, H - 44 * F.u); ctx.restore();
    const fl = 1 - clamp01(lt / .35); if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${fl * .75})`; ctx.fillRect(0, 0, W, H); }
    return;
  }

  // ---- transformasi kamera seluruh bingkai
  let z = 1, rot = 0, ox = 0, oy = 0, lines = 0;
  const starts = startsOf(plan); const since = (() => { let b = -1; for (const s of starts) if (s <= t) b = s; return b < 0 ? 99 : t - b; })();
  if (P === 'dinamis' && since < .4) z *= 1 + .05 * (1 - easeO(since / .4));
  if (P === 'komedi' && since < .5) { const x = since / .5; z *= 1 + .07 * Math.sin(x * Math.PI * 2.2) * (1 - x); rot += .012 * Math.sin(x * Math.PI * 3) * (1 - x); }
  if (P === 'sinematik') { const [a, b] = sentAt(plan, t); z *= 1 + .035 * easeIO((t - a) / Math.max(1, b - a)); }
  if (M && M.kind === 'punch') { const x = (t - M.t) / M.dur; z *= 1 + .13 * (x < .18 ? easeO(x / .18) : 1 - easeIO((x - .18) / .82)); }
  if (M && M.kind === 'crash') { const x = (t - M.t) / M.dur; const a = x < .14 ? easeO(x / .14) : x > .72 ? 1 - easeIO((x - .72) / .28) : 1; z *= 1 + .3 * a; lines = a;
    ox += Math.sin(t * 90) * 6 * F.u * a; oy += Math.cos(t * 77) * 6 * F.u * a; }
  if (z !== 1 || rot || ox || oy) {
    const B = bufOf(W, H); base(B.g, plan, t); // (tidak dibersihkan: Paper Cut 12 fps melewati bingkai kembar)
    ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.translate(cx + ox, cy + oy); ctx.rotate(rot); ctx.scale(z, z); ctx.drawImage(B.c, -cx, -cy); ctx.restore();
  } else base(ctx, plan, t);

  // ---- lapisan di atas gambar
  if (lines > .05) { // garis kecepatan (zoom kencang)
    ctx.save(); ctx.globalAlpha = .55 * lines; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; const R = Math.hypot(W, H) * .6;
    for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2 + (hash('l' + k) % 100) / 300; const r0 = R * (.62 + (hash('r' + k) % 100) / 500); ctx.lineWidth = (3 + (k % 3) * 3) * F.u;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * R * 1.3, cy + Math.sin(a) * R * 1.3); ctx.stroke(); }
    ctx.restore();
  }
  if (M && M.kind === 'pip' && M.srcs?.length) { // kartu adegan sebelumnya
    const img = still(plan, 'pp' + M.srcs[0], F, g => base(g, noSub(plan), M.srcs![0])); const x = (t - M.t) / M.dur;
    const inK = easeO(x / .18), outK = x > .85 ? easeIO((x - .85) / .15) : 0; const cw = W * (F.v ? .36 : .28), ch = cw * H / W, b = 10 * F.u;
    const px = 40 * F.u + cw / 2 - (1 - inK + outK) * (cw + 80 * F.u), py = (F.v ? H * .075 : H * .07) + ch / 2;
    ctx.save(); ctx.translate(px, py); ctx.rotate((-4 + 2 * inK) * Math.PI / 180);
    ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 26 * F.u; ctx.shadowOffsetY = 8 * F.u; ctx.fillStyle = '#fff'; ctx.fillRect(-cw / 2 - b, -ch / 2 - b, cw + b * 2, ch + b * 2); ctx.shadowColor = 'transparent';
    ctx.drawImage(img, -cw / 2, -ch / 2, cw, ch); ctx.fillStyle = 'rgba(40,30,20,.12)'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.restore();
  }
  if (P === 'santai') { const g = ctx.createRadialGradient(cx, H / 2, Math.min(W, H) * .35, cx, H / 2, Math.hypot(W, H) * .6); g.addColorStop(0, 'rgba(255,220,170,0)'); g.addColorStop(1, 'rgba(120,70,30,.2)'); ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (P === 'sinematik') {
    ctx.save(); const g = ctx.createRadialGradient(cx, H / 2, Math.min(W, H) * .3, cx, H / 2, Math.hypot(W, H) * .62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,8,16,.38)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(20,70,90,.28)'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    const bh = (F.v ? .045 : .075) * H * easeO((t - (plan.voOffset ?? 1) * .2) / .8); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh); ctx.restore();
  }
}
