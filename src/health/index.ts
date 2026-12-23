/**
 * Cerita Kesehatan — mesin adegan. Satu kalimat = satu adegan, dan cerita kalimat itu terjadi di SATU bingkai:
 * tokoh berkegiatan (merokok, minum manis, begadang…) → saat organ disebut, tubuhnya tembus pandang, zat mengalir
 * dari mulut ke organ, organ bekerja keras lalu rusak, kamera mendekat ke organ (bisa menyelam ke dunia mikro).
 * Tata letak: body (tokoh + tembus pandang), duo (sehat vs sakit), organ (organ besar), micro (dunia mikro),
 * info (angka/daftar/boleh-jangan/banding/langkah/garis waktu/tips/tanya). 5 tampilan: toon, clinic, holo, micro, sketch.
 */
import { Ctx, AnyCanvas, HLook, HLOOKS, LK, PL, LW, setHLook, paint, stroke, E, R, Pp, dot, clamp, ease, easeOut, easeIn, lerp, hash, glow, alpha, text, backdrop, post, mkCanvas, ctxOf, heartPath } from './kit';
import { drawHealth3D, H3Fig } from './body3d';
import { drawFigure, FigOut, ACTS, WHOS, ANAT, ORGANS, ORGAN_LABEL, STATES, SUBS, OState, drawOrgan, bpmOf, beatAt, drawSub, drawGerm, sparkle, moodOf, setWhoVar } from './body';
import { PROPS, drawProp, drawHeld, matchProp } from './props';
import { SETS, floorY } from './sets';
import { drawMicro, MICRO_SCENES, MICRO_STORIES, STORY_SCENE, MicroSpec } from './micro';
import { drawInfo, InfoSpec, INFO_KINDS, drawCallout, drawWord, drawTitle, drawOutro } from './info';
import { drawHero, ORGAN_ACTS, ORGAN_RELS } from './hero';
import { phraseOnset } from '../wordsync';

export const H_LAYOUTS = ['body', 'duo', 'organ', 'micro', 'info'] as const;
export const H_CAMS = ['still', 'push', 'pull', 'pan', 'rise', 'orbit', 'handheld', 'follow'] as const;
export const H_TRANS = ['cut', 'fade', 'wipe', 'iris', 'pulse', 'zoom', 'scan', 'dive'] as const;
export const H_MINDS = ['tangle', 'rain', 'lift', 'spiral', 'weight', 'talk', 'calm', 'idea'] as const;
export const H_FX = ['ecg', 'alarm', 'sparkle', 'germs', 'smog', 'glow', 'confetti', 'hearts', 'clock', 'warning', 'rain', 'sun'] as const;
export interface HCastH { who: string; act?: string; x?: number; to?: number; face?: number; size?: number; hold?: string; mood?: string; mask?: boolean; target?: number }
export interface HPropH { id: string; x?: number; size?: number; at?: number; act?: string }
export interface XraySpec { organ: string; organs?: string[]; state?: OState; sub?: string; at?: number; word?: string; label?: string; note?: string; who?: number; zoom?: boolean; hold?: boolean; dive?: MicroSpec; diveAt?: number }
export interface HealthSpec {
  look?: HLook; layout?: string; set?: string; cam?: string; cast?: HCastH[]; props?: HPropH[]; xray?: XraySpec; micro?: MicroSpec; info?: InfoSpec;
  organ?: { id: string; state?: OState; sub?: string; label?: string; /** organ beraksi (tangan-kaki): pump, run, lift, cough, block, sugar, pressure, sleep, … */ act?: string; /** organ kedua yang berinteraksi (rel: pass/help/blame/chain/team/talk) */ with?: { id: string; act?: string; state?: OState; rel?: string; label?: string } }; duo?: { a?: string; b?: string; good?: OState };
  fx?: string[]; word?: string; wordAt?: number; trans?: string; itemTimes?: number[];
  /** gambaran pikiran di atas kepala tokoh utama */ mind?: string; /** angka alat ukur (tensi/gula/suhu) */ reading?: string;
}
interface SceneLike { start: number; end: number; text?: string; health?: HealthSpec }
interface PlanLike { scenes: SceneLike[]; duration: number; dim?: string; voOffset?: number; title?: string; outro?: string; hSub?: string; hLook?: string; subtitles?: { start: number; end: number; text: string }[]; voiceEnv?: number[]; orientation?: string }

// ------------------------------------------------------------------ perapian
const num = (v: any) => v != null && v !== '' && isFinite(+v) ? +v : undefined;
const pick = <T extends string>(arr: readonly T[], v: any): T | undefined => (arr as readonly string[]).includes(v) ? v : undefined;
const str = (v: any, n: number) => typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined;
const ORGAN_ALIAS: Record<string, string> = { jantung: 'heart', paru: 'lungs', 'paru-paru': 'lungs', lung: 'lungs', otak: 'brain', hati: 'liver', lever: 'liver', ginjal: 'kidney', kidneys: 'kidney', lambung: 'stomach', usus: 'intestine', intestines: 'intestine', gigi: 'teeth', tooth: 'teeth', mata: 'eye', eyes: 'eye', tulang: 'bone', bones: 'bone', sendi: 'joint', kulit: 'skin', otot: 'muscle', pankreas: 'pancreas', darah: 'blood', pembuluh: 'vessel', vessels: 'vessel', tenggorokan: 'throat', mulut: 'mouth', hidung: 'nose', telinga: 'ear', rahim: 'uterus', tiroid: 'thyroid', empedu: 'gall', 'kandung-kemih': 'bladder' };
export const organOf = (v: any): string | undefined => { const s = String(v ?? '').toLowerCase().trim(); return (ORGANS as readonly string[]).includes(s) ? s : ORGAN_ALIAS[s]; };
export function cleanHealth(h: any): HealthSpec | undefined {
  if (!h || typeof h !== 'object') return undefined;
  const cast = (Array.isArray(h.cast) ? h.cast : []).map((c: any) => c && typeof c === 'object' ? { ...c, who: whoOf(c.who) } : null).filter((c: any) => c && (WHOS as readonly string[]).includes(String(c.who))).slice(0, 3).map((c: any) => ({ who: String(c.who), act: pick(ACTS, c.act) ?? 'idle', x: num(c.x) != null ? clamp(+c.x, -.2, 1.2) : undefined, to: num(c.to) != null ? clamp(+c.to, -.3, 1.3) : undefined, face: c.face === -1 || c.face === 'left' ? -1 : c.face === 1 || c.face === 'right' ? 1 : undefined, size: num(c.size) != null ? clamp(+c.size, .4, 1.6) : undefined, hold: str(c.hold, 20), mood: str(c.mood, 10), mask: c.mask ? true : undefined, target: num(c.target) }));
  const props = (Array.isArray(h.props) ? h.props : []).map((p: any) => { const id = matchProp(typeof p === 'string' ? p : p?.id); return id ? { id, x: num(p?.x) != null ? clamp(+p.x, -.2, 1.2) : undefined, size: num(p?.size) != null ? clamp(+p.size, .3, 3) : undefined, at: num(p?.at), act: str(p?.act, 10) } : null; }).filter(Boolean).slice(0, 6) as HPropH[];
  let xray: XraySpec | undefined; const xo = h.xray && organOf(h.xray.organ);
  if (xo) xray = { organ: xo, organs: (Array.isArray(h.xray.organs) ? h.xray.organs : []).map(organOf).filter(Boolean).slice(0, 3) as string[], state: pick(STATES, h.xray.state), sub: pick(SUBS, h.xray.sub), at: num(h.xray.at), word: str(h.xray.word, 30), label: str(h.xray.label, 24), note: str(h.xray.note, 30), who: num(h.xray.who), zoom: h.xray.zoom === false ? false : undefined, hold: h.xray.hold ? true : undefined, dive: cleanMicro(h.xray.dive), diveAt: num(h.xray.diveAt) };
  const io = h.info && typeof h.info === 'object' && pick(INFO_KINDS, h.info.kind) ? { kind: h.info.kind, title: str(h.info.title, 60), value: num(h.info.value), unit: str(h.info.unit, 14), items: (Array.isArray(h.info.items) ? h.info.items : []).map((s: any) => str(s, 60)).filter(Boolean).slice(0, 5), no: (Array.isArray(h.info.no) ? h.info.no : []).map((s: any) => str(s, 60)).filter(Boolean).slice(0, 4), a: str(h.info.a, 20), b: str(h.info.b, 20), va: num(h.info.va), vb: num(h.info.vb), icon: matchProp(h.info.icon), organ: organOf(h.info.organ), of: Array.isArray(h.info.of) && h.info.of.length === 2 ? h.info.of.map((x: any) => +x || 1) : undefined } as InfoSpec : undefined;
  const og = h.organ && organOf(h.organ.id ?? h.organ) ? { id: organOf(h.organ.id ?? h.organ)!, state: pick(STATES, h.organ.state), sub: pick(SUBS, h.organ.sub), label: str(h.organ.label, 24), act: pick(ORGAN_ACTS, h.organ.act), with: h.organ.with && organOf(h.organ.with.id ?? h.organ.with) && organOf(h.organ.with.id ?? h.organ.with) !== organOf(h.organ.id ?? h.organ) ? { id: organOf(h.organ.with.id ?? h.organ.with)!, act: pick(ORGAN_ACTS, h.organ.with.act), state: pick(STATES, h.organ.with.state), rel: pick(ORGAN_RELS, h.organ.with.rel), label: str(h.organ.with.label, 24) } : undefined } : undefined;
  let layout = pick(H_LAYOUTS, h.layout); if ((layout === 'info' && !io) || (layout === 'micro' && !cleanMicro(h.micro)) || (layout === 'organ' && !og)) layout = undefined;
  return { look: pick(HLOOKS, h.look), layout, set: SETS[h.set] ? h.set : undefined, cam: pick(H_CAMS, h.cam), cast, props, xray, micro: cleanMicro(h.micro), info: io, organ: og,
    duo: h.duo && typeof h.duo === 'object' ? { a: str(h.duo.a, 22), b: str(h.duo.b, 22), good: pick(STATES, h.duo.good) } : undefined,
    fx: (Array.isArray(h.fx) ? h.fx : []).filter((f: any) => (H_FX as readonly string[]).includes(f)).slice(0, 4), word: str(h.word, 22), wordAt: num(h.wordAt), trans: pick(H_TRANS, h.trans), mind: pick(H_MINDS, h.mind), reading: readingOf(h.reading), itemTimes: Array.isArray(h.itemTimes) ? h.itemTimes.map((x: any) => +x || 0) : undefined };
}
const WHO_SYN: [RegExp, string][] = [[/(dokter|doctor)\s*(wanita|perempuan|w\b)/, 'doctor-w'], [/(dokter|doctor|psikolog|konselor)/, 'doctor'], [/(perawat|suster|bidan|nurse)/, 'nurse'], [/(hamil|pregnant)/, 'pregnant'], [/(nenek|granny)/, 'granny'], [/(kakek|lansia|elder)/, 'elder'], [/(bayi|balita|baby)/, 'baby'], [/(anak perempuan|girl)/, 'girl'], [/(anak|boy|kid)/, 'boy'], [/(remaja|pelajar|teen)/, 'teen'], [/(hijab|jilbab)/, 'hijab'], [/(wanita|perempuan|ibu|woman)/, 'woman'], [/(pria|laki|bapak|pasien|\bpak\b|man)/, 'man']];
function whoOf(w: any): string | undefined { const s = String(w ?? '').toLowerCase().trim(); if ((WHOS as readonly string[]).includes(s)) return s; for (const [re, v] of WHO_SYN) if (re.test(s) && (WHOS as readonly string[]).includes(v)) return v; return undefined; }
function readingOf(r: any): string | undefined { if (r == null) return undefined; const s = String(r); const m = s.match(/(\d{2,3})\s*\/\s*(\d{2,3})/); if (m) return m[1] + '/' + m[2]; return str(s, 12); }
function cleanMicro(m: any): MicroSpec | undefined { if (!m || typeof m !== 'object') return undefined; const story = pick(MICRO_STORIES, m.story); const scene = pick(MICRO_SCENES, m.scene); if (!story && !scene) return undefined; return { story: story ?? 'flow', scene: scene ?? STORY_SCENE[story ?? 'flow'] }; }

// ------------------------------------------------------------------ waktu
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export function healthTimes(plan: PlanLike) {
  const S = plan.scenes; const vo = plan.voOffset ?? 1; const s0 = S[0];
  const firstIsTitle = !!s0 && !!s0.text && (words(s0.text) <= 6 || (!!plan.title && norm(s0.text).includes(norm(plan.title))) && words(s0.text) <= 10);
  const titleEnd = plan.title ? Math.max(2.2, firstIsTitle && S.length > 1 ? S[1].start : vo + .1) : 0;
  const lastSub = plan.subtitles?.length ? plan.subtitles[plan.subtitles.length - 1].end : (S.length ? S[S.length - 1].end : plan.duration);
  const outroStart = Math.min(plan.duration - 1.2, lastSub + .35);
  return { titleEnd, outroStart, firstIsTitle };
}
/** saat tembus pandang dimulai (detik mutlak) */
export function xrayTime(sc: SceneLike): number | undefined {
  const x = sc.health?.xray; if (!x) return undefined; if (x.hold) return sc.start - 2; if (x.at != null) return x.at;
  const fb = sc.start + Math.min(1.4, (sc.end - sc.start) * .35); const w = x.word ?? ORGAN_LABEL[x.organ]?.toLowerCase();
  return sc.text && w ? Math.max(sc.start + .35, phraseOnset(w, sc.text, sc.start, sc.end, fb) - .15) : fb;
}
export function diveTime(sc: SceneLike): number | undefined { const x = sc.health?.xray; if (!x?.dive) return undefined; const xa = xrayTime(sc)!; const d = x.diveAt ?? Math.max(xa + 2.4, sc.start + (sc.end - sc.start) * .55); return d < sc.end - 1.6 ? d : undefined; }
export function wordTime(sc: SceneLike) { const h = sc.health; if (!h?.word) return undefined; if (h.wordAt != null) return h.wordAt; const fb = sc.start + (sc.end - sc.start) * .4; return sc.text ? phraseOnset(h.word, sc.text, sc.start, sc.end, fb) : fb; }
export function layoutOf(h: HealthSpec): string { return h.layout ?? (h.info ? 'info' : h.micro ? 'micro' : h.organ && !h.cast?.length ? 'organ' : 'body'); }
export function lookOf(_plan: PlanLike, h: HealthSpec): HLook { return layoutOf(h) === 'micro' ? 'micro' : 'toon'; }

// ------------------------------------------------------------------ kamera
interface Cam { x: number; y: number; z: number; r: number }
const camApply = (g: Ctx, c: Cam, W: number, H: number) => { g.translate(W / 2, H / 2); g.rotate(c.r); g.scale(c.z, c.z); g.translate(-c.x, -c.y); };
const toScreen = (c: Cam, W: number, H: number, x: number, y: number): [number, number] => { const dx = (x - c.x) * c.z, dy = (y - c.y) * c.z, cs = Math.cos(c.r), sn = Math.sin(c.r); return [W / 2 + dx * cs - dy * sn, H / 2 + dx * sn + dy * cs]; };
function clampCam(c: Cam, W: number, H: number): Cam { const hw = W / 2 / c.z, hh = H / 2 / c.z; return { ...c, x: clamp(c.x, hw - W * .12, W * 1.12 - hw), y: clamp(c.y, hh - H * .1, H * 1.06 - hh) }; }

// ------------------------------------------------------------------ penataan tokoh
interface Placed { f: FigOut; x: number; y: number; h: number; face: number; who: string }
function castLayout(h: HealthSpec, W: number, H: number) {
  const vert = H > W, gy = floorY(W, H), n = Math.max(1, h.cast?.length ?? 0); const baseH = H * (vert ? .5 : .56);
  const xs = n === 1 ? [h.props?.length ? (vert ? .42 : .4) : .5] : n === 2 ? (vert ? [.28, .72] : [.32, .68]) : [.2, .5, .8];
  return { gy, baseH, xs };
}

// ------------------------------------------------------------------ interaksi
/** gerak pelaku → [titik sasaran, jarak berdiri (× tinggi sasaran)] */
const INTER: Record<string, [string, number]> = { stetho: ['chest', .36], tensi: ['arm', .34], syringe: ['arm', .4], give: ['hand', .48], usg: ['belly', .5], dentist: ['mouth', .34], comfort: ['shoulder', .3], push: ['bed', 1] };
const SEATED = new Set(['sit', 'ahh', 'laptop']); const LIE = new Set(['sleep', 'insomnia', 'stretcher']);
function stoolAt(g: Ctx, x: number, y: number, h: number) { paint(g, R(x - h * .13, y - h * .25, h * .26, h * .05, h * .02), '#8a9bb0'); paint(g, R(x - h * .02, y - h * .2, h * .04, h * .2), '#6a7a8e'); paint(g, R(x - h * .1, y - h * .02, h * .2, h * .025, h * .01), '#6a7a8e'); }
function stretcherAt(g: Ctx, x: number, y: number, h: number, t: number, moving: boolean) {
  const x0 = x - h * .6, x1 = x + h * .52, top = y - h * .4; const rot = moving ? t * 9 : 0;
  stroke(g, q => { q.beginPath(); q.moveTo(x0 + h * .1, top); q.lineTo(x0 + h * .1, y - h * .06); q.moveTo(x1 - h * .1, top); q.lineTo(x1 - h * .1, y - h * .06); q.moveTo(x0 + h * .1, y - h * .16); q.lineTo(x1 - h * .1, y - h * .16); }, '#8a96a3', h * .018);
  for (const wx of [x0 + h * .1, x1 - h * .1]) { paint(g, E(wx, y - h * .04, h * .04, h * .04), '#3a4250'); stroke(g, q => { q.beginPath(); q.moveTo(wx, y - h * .04); q.lineTo(wx + Math.cos(rot) * h * .035, y - h * .04 + Math.sin(rot) * h * .035); }, '#9aa4ae', h * .006); }
  paint(g, R(x0, top - h * .02, x1 - x0, h * .045, h * .015), '#c8d0d8'); paint(g, R(x0 + h * .02, top - h * .065, x1 - x0 - h * .04, h * .05, h * .02), '#ffffff');
  stroke(g, q => { q.beginPath(); q.moveTo(x0, top); q.lineTo(x0 - h * .1, top - h * .05); }, '#8a96a3', h * .016);
}
function tensiGauge(g: Ctx, cuff: [number, number], hand: [number, number], h: number, lt: number, reading: string) {
  const a = clamp((lt - .3) / .4); if (a <= 0) return; g.save(); g.globalAlpha *= a;
  g.save(); g.translate(cuff[0], cuff[1]); paint(g, R(-h * .045, -h * .055, h * .09, h * .11, h * .02), '#2f5f9e'); stroke(g, q => { q.beginPath(); q.moveTo(-h * .035, -h * .02); q.lineTo(h * .035, -h * .02); }, '#9fc3ff', h * .006); g.restore();
  stroke(g, q => { q.beginPath(); q.moveTo(cuff[0], cuff[1] + h * .05); q.quadraticCurveTo((cuff[0] + hand[0]) / 2, cuff[1] + h * .2, hand[0], hand[1]); }, '#3a4658', h * .008);
  const gx = cuff[0], gy = cuff[1] - h * .42, r = h * .1; paint(g, E(gx, gy, r, r), '#ffffff'); stroke(g, E(gx, gy, r * .82, r * .82), '#cfd6de', h * .004);
  for (let i = 0; i <= 10; i++) { const an = Math.PI * .75 + i / 10 * Math.PI * 1.5; stroke(g, q => { q.beginPath(); q.moveTo(gx + Math.cos(an) * r * .72, gy + Math.sin(an) * r * .72); q.lineTo(gx + Math.cos(an) * r * .84, gy + Math.sin(an) * r * .84); }, i >= 7 ? '#e0344c' : PL.ink, h * .005); }
  const sys = parseInt(reading) || 120; const v = clamp((sys - 40) / 200) * clamp((lt - .6) / 1.6) + Math.sin(lt * 9) * .01 * (lt < 2.2 ? 1 : 0); const an = Math.PI * .75 + v * Math.PI * 1.5;
  stroke(g, q => { q.beginPath(); q.moveTo(gx, gy); q.lineTo(gx + Math.cos(an) * r * .7, gy + Math.sin(an) * r * .7); }, sys >= 140 ? '#e0344c' : '#2a3a4a', h * .009); dot(g, gx, gy, h * .012, '#2a3a4a');
  stroke(g, q => { q.beginPath(); q.moveTo(gx, gy + r); q.lineTo(cuff[0], cuff[1] - h * .055); }, '#3a4658', h * .006);
  const ta = clamp((lt - 2) / .4); if (ta > 0) { const px = h * .075; g.globalAlpha *= ta; g.font = `900 ${px}px ${PL.font}`; const w = g.measureText(reading).width + px; paint(g, R(gx - w / 2, gy - r - px * 1.9, w, px * 1.4, px * .4), sys >= 140 ? '#e0344c' : sys < 90 ? '#f0a020' : '#2bb673'); text(g, reading, gx, gy - r - px * 1.18, px, '#fff', 'center', '900'); }
  g.restore();
}
function usgScreen(g: Ctx, x: number, y: number, w: number, t: number, lt: number) {
  const a = clamp((lt - .2) / .4); if (a <= 0) return; const h = w * .72; g.save(); g.globalAlpha *= a;
  paint(g, R(x - w / 2, y - h / 2, w, h, w * .05), '#2a3340'); paint(g, R(x - w * .45, y - h * .42, w * .9, h * .84, w * .03), '#0b0f14');
  g.save(); g.beginPath(); g.moveTo(x, y - h * .38); g.arc(x, y - h * .38, h * .78, Math.PI * .28, Math.PI * .72); g.closePath(); g.clip(); g.fillStyle = '#2c2c2c'; g.fillRect(x - w, y - h, w * 2, h * 2);
  for (let i = 0; i < 40; i++) dot(g, x + (hash(i) - .5) * w * .8, y - h * .3 + hash(i + 9) * h * .7, w * .006, '#888', .5);
  const b = Math.sin(t * 1.3) * w * .006; paint(g, E(x, y + h * .08, w * .2, h * .22), '#555', { noStroke: true }); paint(g, E(x - w * .08, y + b, w * .09, w * .085), '#cfcfcf', { noStroke: true }); paint(g, E(x + w * .05, y + h * .12 + b, w * .12, w * .07, .5), '#bdbdbd', { noStroke: true });
  const hb = (t * 2.3) % 1; dot(g, x + w * .02, y + h * .06 + b, w * .015 * (1 + (hb < .2 ? hb * 3 : 0)), '#fff'); g.restore();
  stroke(g, q => { q.beginPath(); for (let i = 0; i <= 30; i++) { const xx = x - w * .4 + i / 30 * w * .8; const p = ((i / 30 + t * .8) % 1); q.lineTo(xx, y + h * .36 - (p > .45 && p < .52 ? h * .1 : 0)); } }, '#2bd673', w * .012);
  g.restore();
}
/** gambaran pikiran di atas kepala: kusut, awan hujan, beban, bicara, tenang… */
function drawMind(g: Ctx, kind: string, figs: Placed[], t: number, lt: number, dur: number, U: number) {
  const f = figs.find(q => !/doctor|nurse/.test(q.who)) ?? figs[0]; if (!f) return; let [hx, hy] = f.f.head; if (Math.abs(hy - f.y) < f.h * .7) { hx += f.h * .35; hy -= f.h * .05; } const s = f.h * .14; const a = clamp((lt - .25) / .5); if (a <= 0) return;
  g.save(); g.globalAlpha *= a;
  const cloud = (cx: number, cy: number, sc: number, col: string) => paint(g, q => { q.beginPath(); q.arc(cx - sc * .7, cy, sc * .55, Math.PI * .5, Math.PI * 1.5); q.arc(cx - sc * .25, cy - sc * .45, sc * .6, Math.PI, Math.PI * 1.9); q.arc(cx + sc * .45, cy - sc * .3, sc * .55, Math.PI * 1.2, Math.PI * .1); q.arc(cx + sc * .75, cy + sc * .05, sc * .45, Math.PI * 1.6, Math.PI * .5); q.closePath(); }, col);
  if (kind === 'tangle' || kind === 'spiral') {
    const cx = hx + s * .4, cy = hy - s * 1.9 + Math.sin(t * 1.5) * s * .06;
    for (let i = 0; i < 2; i++) paint(g, E(hx + s * (.12 + i * .16), hy - s * (.45 + i * .45), s * (.1 + i * .06), s * (.1 + i * .06)), '#f4f6fa');
    cloud(cx, cy, s * 1.1, '#f4f6fa'); const n = Math.floor(10 + clamp(lt / Math.max(1, dur * .7)) * 50);
    if (kind === 'tangle') stroke(g, q => { q.beginPath(); for (let i = 0; i < n; i++) { const an = i * 1.7 + t * .6, rr = s * (.25 + hash(i) * .5); q.lineTo(cx + Math.cos(an) * rr * 1.3, cy - s * .1 + Math.sin(an * 1.3) * rr * .7); } }, '#3a3f4a', s * .06);
    else for (let i = 0; i < 3; i++) stroke(g, q => { q.beginPath(); for (let a2 = 0; a2 < 9; a2 += .3) q.lineTo(cx + (i - 1) * s * .55 + Math.cos(a2 + t * 5) * a2 * s * .035, cy - s * .1 + Math.sin(a2 + t * 5) * a2 * s * .03); }, '#5a4fcf', s * .05);
  } else if (kind === 'rain' || kind === 'lift') {
    const lf = kind === 'lift' ? ease(clamp((lt - dur * .35) / (dur * .4))) : 0; const cx = hx, cy = hy - s * 1.7 - lf * s * 1.4;
    if (lf > 0) { g.save(); g.globalAlpha *= lf; paint(g, E(hx + s * .3, hy - s * 1.6, s * .55, s * .55), '#ffd23f'); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + t * .5; stroke(g, q => { q.beginPath(); q.moveTo(hx + s * .3 + Math.cos(an) * s * .7, hy - s * 1.6 + Math.sin(an) * s * .7); q.lineTo(hx + s * .3 + Math.cos(an) * s * .95, hy - s * 1.6 + Math.sin(an) * s * .95); }, '#ffb020', s * .08); } g.restore(); }
    g.save(); g.globalAlpha *= 1 - lf; cloud(cx, cy, s * 1.15, '#7d8796');
    for (let i = 0; i < 12; i++) { const p = ((t * 1.4 + hash(i)) % 1); const x = cx + (hash(i + 4) - .5) * s * 1.8; const y = cy + s * .4 + p * s * 1.3; stroke(g, q => { q.beginPath(); q.moveTo(x, y); q.lineTo(x - s * .04, y + s * .2); }, '#7ab8e8', s * .05, 1 - p); } g.restore();
  } else if (kind === 'weight') {
    const sink = Math.sin(t * 2) * s * .05; const cx = hx, cy = hy - s * 1.3 + sink; paint(g, q => { q.beginPath(); q.moveTo(cx - s * 1.1, cy + s * .4); q.lineTo(cx - s * .9, cy - s * .5); q.lineTo(cx - s * .1, cy - s * .8); q.lineTo(cx + s * .9, cy - s * .45); q.lineTo(cx + s * 1.1, cy + s * .4); q.closePath(); }, '#8a8f99');
    stroke(g, q => { q.beginPath(); q.moveTo(cx - s * .2, cy - s * .5); q.lineTo(cx, cy - s * .1); q.lineTo(cx - s * .15, cy + s * .2); }, '#5a5f69', s * .05);
    for (const sd of [-1, 1]) stroke(g, q => { q.beginPath(); q.moveTo(cx + sd * s * 1.3, cy - s * .2); q.lineTo(cx + sd * s * 1.3, cy + s * .3); }, PL.ink, s * .05, .5 + .5 * Math.sin(t * 6));
  } else if (kind === 'talk') {
    figs.slice(0, 2).forEach((q2, i) => { const ph = ((lt / 1.6) | 0) % 2; if (figs.length > 1 && ph !== i) return; const [x, y] = q2.f.head; const bx = x + (i ? -1 : 1) * s * .9, by = y - s * 1.2; const pa = clamp(((lt % 1.6) / .25));
      paint(g, q => { q.beginPath(); q.ellipse(bx, by, s * .85 * pa, s * .55 * pa, 0, 0, Math.PI * 2); q.moveTo(bx - (i ? -1 : 1) * s * .2, by + s * .45); q.lineTo(x + (i ? -1 : 1) * s * .2, y - s * .3); q.lineTo(bx, by + s * .5); }, '#ffffff');
      if (pa > .9) { if (lt > dur * .6 && i === 1) paint(g, q => heartPath(q, bx, by - s * .05, s * .3), '#ff4d6a'); else for (let k2 = 0; k2 < 3; k2++) dot(g, bx + (k2 - 1) * s * .3, by, s * .08, PL.ink, .4 + .6 * (((t * 3 - k2 * .3) % 1 + 1) % 1)); } });
  } else if (kind === 'calm') {
    const gr = g.createRadialGradient(hx, hy + s * .4, 0, hx, hy + s * .4, s * 2.6); gr.addColorStop(0, 'rgba(255,220,120,.45)'); gr.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = gr; g.beginPath(); g.arc(hx, hy + s * .4, s * 2.6, 0, 7); g.fill();
    for (let i = 0; i < 4; i++) { const p = ((t * .35 + i / 4) % 1); paint(g, q => heartPath(q, hx + Math.sin(i * 2.3 + t) * s * 1.4, hy - s * (.3 + p * 1.8), s * .2), '#ff8fb0', { a: 1 - p }); }
  } else if (kind === 'idea') {
    const by = hy - s * 1.3 + Math.sin(t * 2) * s * .05; const on = lt > .8; if (on) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, hx, by, s * 1.4, '255,230,120', .6); g.restore(); }
    paint(g, E(hx, by, s * .45, s * .5), on ? '#ffe45a' : '#e8edf2'); paint(g, R(hx - s * .2, by + s * .42, s * .4, s * .25, s * .06), '#9aa4ae');
  }
  g.restore();
}

// ------------------------------------------------------------------ satu adegan
const TRN = .45;
function drawSceneAt(g: Ctx, plan: PlanLike, si: number, t: number, W: number, H: number) {
  const sc = plan.scenes[si]; const h = sc.health ?? {}; const look = lookOf(plan, h); setHLook(look, W, H);
  const U = Math.min(W, H), lt = t - sc.start, dur = Math.max(.5, sc.end - sc.start), u = clamp(lt / dur), lay = layoutOf(h);
  g.save(); backdrop(g, W, H, t, look);
  if (lay === 'info' && h.info) { drawInfoScene(g, h, t, lt, dur, W, H, si); post(g, W, H, t, look); g.restore(); return; }
  if (lay === 'micro') { drawMicro(g, W, H, t, h.micro ?? { story: 'flow' }, ease(clamp((lt - .2) / Math.max(1, dur * .8)))); fxLayer(g, h, t, lt, W, H, si); post(g, W, H, t, look); g.restore(); return; }
  if (lay === 'organ') { drawOrganScene(g, h, t, lt, dur, W, H, si); fxLayer(g, h, t, lt, W, H, si); post(g, W, H, t, look); g.restore(); return; }
  // ---- body / duo
  const { gy, baseH, xs } = castLayout(h, W, H); const cast = h.cast?.length ? h.cast : [{ who: 'man', act: 'idle' } as HCastH];
  const xa = xrayTime(sc), da = diveTime(sc); const xr = xa != null ? ease(clamp((t - xa) / .7)) : 0; const sk = xa != null ? ease(clamp((t - xa - .6) / Math.max(1.4, (sc.end - xa) * .62))) : 0;
  const X = h.xray, xw = clamp(X?.who ?? 0, 0, cast.length - 1);
  // posisi tokoh
  const pos = cast.map((c, i) => { const x0 = (c.x ?? (cast.length === 1 && LIE.has(c.act ?? '') ? .56 : xs[i]) ?? .5) * W; const x = c.to != null ? lerp(x0, c.to * W, ease(u)) : x0; const hh = baseH * (c.size ?? (cast.length === 1 && LIE.has(c.act ?? '') && H > W ? .8 : 1)) * (c.who === 'boy' || c.who === 'girl' ? .72 : c.who === 'baby' ? .4 : c.who === 'teen' ? .9 : 1); const face = c.face ?? (LIE.has(c.act ?? '') ? 1 : cast.length > 1 ? (i === 0 ? 1 : -1) : x0 > W * .55 ? -1 : 1); return { x, y: gy, h: hh, face }; });
  // interaksi: pelaku (dokter/perawat/teman) berdiri pas di samping sasaran, tangannya meraih titik tubuh sasaran
  const reach: ([number, number] | undefined)[] = cast.map(() => undefined); const tgtW: ([number, number] | undefined)[] = cast.map(() => undefined);
  cast.forEach((c, i) => { const it = INTER[c.act ?? '']; if (!it || cast.length < 2) return; const q = clamp(c.target ?? cast.findIndex((_, j) => j !== i), 0, cast.length - 1); if (q === i) return; const P = pos[q], me = pos[i];
    if (c.x == null) { if (c.act === 'push') { const dir = cast[q].to != null && cast[q].to! < (cast[q].x ?? .5) ? -1 : 1; me.x = P.x - dir * P.h * .98; me.face = dir; }
      else { const side = c.x != null ? Math.sign(me.x - P.x) || -1 : -1; me.x = P.x + side * it[1] * P.h; me.face = -side; if (cast[q].face == null) P.face = side; } }
    const side = Math.sign(me.x - P.x) || -1; const sd = SEATED.has(cast[q].act ?? '') ? P.h * .2 : 0; let tx = P.x, ty = P.y;
    if (it[0] === 'chest') { tx = P.x + side * P.h * .05; ty = P.y - P.h * .6 + sd; } else if (it[0] === 'arm') { tx = P.x + side * P.h * .15; ty = P.y - P.h * .6 + sd; } else if (it[0] === 'belly') { tx = P.x + side * P.h * .1; ty = P.y - P.h * .48 + sd; }
    else if (it[0] === 'mouth') { tx = P.x + side * P.h * .05; ty = P.y - P.h * .8 + sd; } else if (it[0] === 'shoulder') { tx = P.x + side * P.h * .12; ty = P.y - P.h * .7 + sd; } else if (it[0] === 'hand') { tx = (P.x + me.x) / 2; ty = P.y - P.h * .52; } else if (it[0] === 'bed') { tx = P.x - me.face * P.h * .6; ty = P.y - P.h * .42; }
    tgtW[i] = [tx, ty]; reach[i] = [(tx - me.x) * me.face / me.h, (ty - me.y) / me.h]; });
  // kamera
  let cam: Cam = { x: W / 2, y: H / 2, z: 1, r: 0 }; const cm = h.cam ?? 'push'; const P0 = pos[xw];
  const chest: [number, number] = [P0.x, P0.y - P0.h * .55];
  if (cm === 'push') cam = { x: lerp(W / 2, chest[0], .25 * u), y: lerp(H / 2, chest[1], .15 * u), z: 1 + .07 * ease(u), r: 0 };
  else if (cm === 'pull') cam = { x: lerp(chest[0], W / 2, ease(u)), y: lerp(chest[1], H / 2, ease(u)), z: lerp(1.35, 1, ease(u)), r: 0 };
  else if (cm === 'pan') cam = { x: W / 2 + lerp(-1, 1, ease(u)) * W * .05, y: H / 2, z: 1.1, r: 0 };
  else if (cm === 'rise') cam = { x: W / 2, y: lerp(H * .58, H * .48, ease(u)), z: 1.12, r: 0 };
  else if (cm === 'orbit') cam = { x: W / 2 + Math.sin(u * 2) * W * .03, y: H / 2, z: 1.06 + .03 * Math.sin(u * 3), r: Math.sin(u * 2.4) * .02 };
  else if (cm === 'handheld') cam = { x: W / 2 + Math.sin(t * 1.3) * U * .006, y: H / 2 + Math.cos(t * 1.7) * U * .005, z: 1.05, r: Math.sin(t * .9) * .004 };
  else if (cm === 'follow') cam = { x: P0.x, y: H / 2, z: 1.12, r: 0 };
  // kamera mendekat ke organ saat tembus pandang
  const zoomOn = X && X.zoom !== false && lay === 'body' && !LIE.has(cast[xw]?.act ?? '') && cast[xw]?.act !== 'collapse';
  if (X && zoomOn && xa != null) { const a = ANAT[X.organ] ?? ANAT.heart; const ox = P0.x + a[0] * P0.h * P0.face, oy = P0.y + a[1] * P0.h; const os = Math.max(8, a[2] * P0.h);
    const zT = H > W ? clamp(U * .1 / os, 1.3, 2.05) : clamp(U * .07 / os, 1.15, 1.55); const k = X.hold ? 1 : ease(clamp((t - xa - .35) / 1.3)); const tgtY = oy + (H > W ? H * .06 : -H * .1) / zT;
    cam = { x: lerp(cam.x, ox, k), y: lerp(cam.y, tgtY, k), z: lerp(cam.z, zT * (1 + .04 * clamp((t - xa) / dur)), k), r: cam.r * (1 - k) };
    if (da != null && t > da) { const kd = easeIn(clamp((t - da) / .8)); cam.z *= 1 + kd * 7; cam.x = lerp(cam.x, ox, kd); cam.y = lerp(cam.y, oy, kd); } }
  cam = clampCam(cam, W, H);
  // dunia
  g.save(); camApply(g, cam, W, H);
  const set = SETS[h.set ?? 'studio'] ?? SETS.studio; g.save(); if (xr > 0) g.globalAlpha *= 1 - xr * .35; set.draw(g, W, H, t, gy); g.restore();
  if (xr > 0 && look !== 'holo') { g.save(); g.fillStyle = look === 'sketch' ? `rgba(40,50,60,${xr * .12})` : `rgba(10,30,60,${xr * .28})`; g.fillRect(-W, -H, W * 3, H * 3); g.restore(); }
  // meja bila ada benda meja
  const props = h.props ?? []; const needTable = props.some(p => PROPS[p.id]?.tag === 'table' || PROPS[p.id]?.tag === 'hand');
  const tableX = W * (cast.length === 1 ? (pos[0].x / W < .5 ? .76 : .24) : .5), tableY = gy - U * .2;
  if (needTable && cast.length < 3) { paint(g, R(tableX - U * .2, tableY, U * .4, U * .035, 4), '#c8904a'); paint(g, R(tableX - U * .17, tableY + U * .035, U * .03, U * .165), '#a8743a'); paint(g, R(tableX + U * .14, tableY + U * .035, U * .03, U * .165), '#a8743a'); }
  let ti = 0; const propPos: [number, number, number, string][] = [];
  props.forEach((p, i) => { const d = PROPS[p.id]; if (!d) return; const tag = d.tag ?? 'floor'; const s = U * .14 * (p.size ?? 1) * (tag === 'big' ? 2.1 : tag === 'icon' ? .8 : 1);
    let x = p.x != null ? p.x * W : W * (cast.length === 1 ? (pos[0].x / W < .5 ? .74 : .26) : .5) + (i % 2 ? 1 : -1) * U * .12 * Math.ceil(i / 2), y = gy;
    if (tag === 'table' || tag === 'hand') { x = p.x != null ? x : tableX + (ti++ - .5) * U * .13; y = tableY; } else if (tag === 'wall') y = gy - U * .55; else if (tag === 'sky' || tag === 'icon') y = gy - baseH * 1.05 + Math.sin(t * 2 + i) * U * .01;
    const at = p.at != null ? p.at - sc.start : 0, pa = clamp((lt - at) / .35); if (pa <= 0) return; const pop = p.act === 'pop' || p.at != null ? easeOut(pa) * (1 + .15 * Math.sin(pa * Math.PI)) : 1;
    let yy = y; if (p.act === 'fall') yy = lerp(-U * .2, y, easeIn(pa)); if (p.act === 'float') yy = y - U * .03 * Math.sin(t * 2 + i);
    g.save(); g.translate(x, yy); if (p.act === 'shake') g.rotate(Math.sin(t * 20) * .06); g.scale(pop, pop); drawProp(g, p.id, 0, 0, s, { t, k: u, seed: i }); g.restore();
    propPos.push([x, yy - s * .5, s, p.act ?? '']);
    if (p.act === 'cross' || p.act === 'crossed') { const ca = clamp((lt - at - .5) / .4); if (ca > 0) { g.save(); g.lineCap = 'round'; stroke(g, q => { q.beginPath(); q.moveTo(x - s * .5, yy - s * .9); q.lineTo(x - s * .5 + s * ca, yy - s * .9 + s * .8 * ca); q.moveTo(x + s * .5, yy - s * .9); q.lineTo(x + s * .5 - s * ca, yy - s * .9 + s * .8 * ca); }, PL.bad, U * .018); g.restore(); } }
    if (p.act === 'check') { const ca = clamp((lt - at - .5) / .4); if (ca > 0) { paint(g, E(x + s * .45, yy - s * .9, s * .2 * ca, s * .2 * ca), PL.good); stroke(g, q => { q.beginPath(); q.moveTo(x + s * .36, yy - s * .9); q.lineTo(x + s * .43, yy - s * .83); q.lineTo(x + s * .55, yy - s * .98); }, '#fff', s * .05, ca); } }
  });
  // tokoh
  const figs: Placed[] = [];
  cast.forEach((c, i) => { const p = pos[i]; const isX = X && (i === xw || lay === 'duo'); const good = lay === 'duo' && i === 0;
    const state: OState | undefined = isX ? (good ? h.duo?.good ?? 'normal' : X!.state ?? 'strain') : undefined;
    const act = c.act === 'walk' && c.to == null ? 'walk' : c.act ?? 'idle'; const lie = LIE.has(act); const str = act === 'stretcher';
    if (lie && !str) drawProp(g, 'kasur', p.x, p.y, p.h * .6, { t }); if (str) stretcherAt(g, p.x, p.y, p.h, t, c.to != null);
    if (SEATED.has(act) && !(SETS[h.set ?? '']?.inside === false && act === 'laptop')) stoolAt(g, p.x, p.y, p.h);
    const fo = drawFigure(g, { who: c.who, act, reach: reach[i], x: lie ? p.x + p.h * .46 : p.x, y: lie ? p.y - p.h * (str ? .58 : .3) : p.y, h: p.h, t, k: u, face: p.face, seed: i, xray: isX ? xr : 0, organ: isX ? X!.organ : undefined, organs: isX ? X!.organs : undefined, state, sk: isX ? sk : 0,
      flow: isX && X!.sub && !(lay === 'duo' && good) ? { sub: X!.sub, organ: X!.organ, at: (xa ?? sc.start) + .15, dur: 2.2 } : null, mood: c.mood ?? (isX && !good && sk > .4 ? moodOf(state ?? 'strain', sk) === 'happy' ? undefined : 'sick' : undefined), hold: c.hold, mask: c.mask, lie, tAbs: t, drawHeld: (q, id, x, y, s, ang) => drawHeld(q, id, x, y, s, ang, t) });
    if (lie) paint(g, str ? R(p.x - p.h * .18, p.y - p.h * .69, p.h * .7, p.h * .2, p.h * .06) : R(p.x - p.h * .29, p.y - p.h * .46, p.h * .88, p.h * .23, p.h * .06), str ? '#e8f1f8' : act === 'insomnia' ? '#b89fe8' : '#8fb8ff', { a: 1 - (isX ? xr : 0) * .85 });
    figs.push({ f: fo, x: p.x, y: p.y, h: p.h, face: p.face, who: c.who }); });
  // alat interaksi & gambaran pikiran
  cast.forEach((c, i) => { const tw = tgtW[i]; if (!tw) return; const me = pos[i];
    if (c.act === 'tensi') tensiGauge(g, tw, figs[i].f.hand, me.h, lt, h.reading ?? '120/80');
    if (c.act === 'usg') usgScreen(g, (me.x + tw[0]) / 2 - me.face * me.h * .12, me.y - me.h * 1.08, me.h * .34, t, lt);
    if (c.act === 'syringe' && lt > .8) { const a = clamp((lt - .8) / .5); dot(g, tw[0], tw[1], me.h * .02 * a, '#ff4d6a', .5 * (1 - clamp((lt - 2) / 1))); } });
  if (h.mind) drawMind(g, h.mind, figs, t, lt, dur, U);
  // garis pindai saat mulai tembus pandang
  if (X && xa != null && t > xa && t < xa + .9 && !X.hold) { const f = figs[xw]; const k = (t - xa) / .9; const y = lerp(f.y - f.h * 1.02, f.y, k); g.save(); g.globalCompositeOperation = look === 'sketch' ? 'source-over' : 'lighter'; const gr = g.createLinearGradient(0, y - U * .03, 0, y + U * .03); gr.addColorStop(0, 'rgba(80,220,255,0)'); gr.addColorStop(.5, look === 'sketch' ? 'rgba(214,64,47,.5)' : 'rgba(120,230,255,.75)'); gr.addColorStop(1, 'rgba(80,220,255,0)'); g.fillStyle = gr; g.fillRect(f.x - f.h * .3, y - U * .03, f.h * .6, U * .06); g.restore(); }
  // denyut bahaya di organ
  if (X && xr > .5 && sk > .55 && (X.state === 'damage' || X.state === 'smoke' || X.state === 'inflame' || X.state === 'block' || X.state === 'infect')) { const o = figs[xw]?.f.organ; if (o) { const p = (t * 1.6) % 1; stroke(g, E(o[0], o[1], o[2] * (1.2 + p * 1.4), o[2] * (1.2 + p * 1.4)), PL.bad, LW * 1.2 * (1 - p), 1 - p); } }
  if (X && xr > .5 && (X.state === 'heal' || X.state === 'strong')) { const o = figs[xw]?.f.organ; if (o && sk > .3) for (let i = 0; i < 4; i++) { const a = t * 1.5 + i * 1.57; sparkle(g, o[0] + Math.cos(a) * o[2] * 1.8, o[1] + Math.sin(a) * o[2] * 1.5, o[2] * .25, '#ffd23f'); } }
  fxWorld(g, h, t, lt, W, H, figs, si);
  g.restore(); // kamera
  // label organ (layar)
  if (X && xa != null && xr > .3) { const f = figs[lay === 'duo' ? Math.min(1, figs.length - 1) : xw]; const o = f?.f.organ; if (o) { const [sx, sy] = toScreen(cam, W, H, o[0], o[1]); const la = clamp((t - xa - .5) / .5); drawCallout(g, sx, sy, X.label ?? ORGAN_LABEL[X.organ] ?? '', W, H, la * (da != null && t > da ? 1 - clamp((t - da) / .3) : 1), undefined, X.note);
      (X.organs ?? []).forEach((id, k) => { const q = f.f.organs[id]; if (!q) return; const [x2, y2] = toScreen(cam, W, H, q[0], q[1]); const a2 = clamp((t - xa - 1.1 - k * .5) / .5); drawCallout(g, x2, y2, ORGAN_LABEL[id] ?? '', W, H, a2 * (da != null && t > da ? 0 : 1), sx < W / 2 ? 1 : -1); }); } }
  if (lay === 'duo') duoLabels(g, h, figs, cam, W, H, lt);
  // menyelam ke dunia mikro
  if (da != null && t > da + .45 && X?.dive) { const k = clamp((t - da - .45) / .45); g.save(); g.beginPath(); g.arc(W / 2, H / 2, Math.hypot(W, H) * .55 * easeOut(k), 0, Math.PI * 2); g.clip(); setHLook('micro', W, H); backdrop(g, W, H, t, 'micro'); drawMicro(g, W, H, t, X.dive, ease(clamp((t - da - .6) / Math.max(1, sc.end - da - 1)))); post(g, W, H, t, 'micro'); g.restore(); setHLook(look, W, H); }
  fxLayer(g, h, t, lt, W, H, si, X && xa != null && t > xa ? X : undefined, sk);
  post(g, W, H, t, look); g.restore();
}

function duoLabels(g: Ctx, h: HealthSpec, figs: Placed[], cam: Cam, W: number, H: number, lt: number) {
  const U = Math.min(W, H); const a = clamp((lt - .2) / .4); if (a <= 0) return; const labs = [h.duo?.a ?? 'SEHAT', h.duo?.b ?? 'TIDAK SEHAT'];
  figs.slice(0, 2).forEach((f, i) => { const [sx] = toScreen(cam, W, H, f.x, f.y); const y = H * (H > W ? .14 : .1); const px = U * .045; g.save(); g.globalAlpha *= a; g.font = `800 ${px}px ${PL.font}`; const w = g.measureText(labs[i].toUpperCase()).width + px * 1.6; paint(g, R(sx - w / 2, y - px * 1.2, w, px * 1.8, px * .9), i ? PL.bad : PL.good, { lw: .6 }); g.restore(); g.save(); g.globalAlpha *= a; text(g, labs[i].toUpperCase(), sx, y + px * .05, px, '#fff', 'center'); g.restore(); });
  if (figs.length >= 2) { const [x1] = toScreen(cam, W, H, figs[0].x, 0), [x2] = toScreen(cam, W, H, figs[1].x, 0); g.save(); g.globalAlpha *= a; text(g, 'VS', (x1 + x2) / 2, H * (H > W ? .14 : .1) + U * .1, U * .06, PL.sub, 'center', '900'); g.restore(); }
}

/** adegan bertokoh versi 3D; false bila WebGL tidak tersedia (jatuh ke 2D) */
function draw3D(g: Ctx, plan: PlanLike, si: number, t: number, W: number, H: number, look: HLook): boolean {
  const sc = plan.scenes[si]; const h = sc.health ?? {}; const U = Math.min(W, H), lt = t - sc.start, dur = Math.max(.5, sc.end - sc.start), u = clamp(lt / dur), lay = layoutOf(h);
  const { xs } = castLayout(h, W, H); const cast = h.cast?.length ? h.cast : [{ who: 'man', act: 'idle' } as HCastH];
  const xa = xrayTime(sc), da = diveTime(sc); const xr = xa != null ? ease(clamp((t - xa) / .7)) : 0; const sk = xa != null ? ease(clamp((t - xa - .6) / Math.max(1.4, (sc.end - xa) * .62))) : 0;
  const X = h.xray, xw = clamp(X?.who ?? 0, 0, cast.length - 1);
  const zoom = !!X && X.zoom !== false && lay === 'body' && !LIE.has(cast[xw]?.act ?? '') && cast[xw]?.act !== 'collapse';
  const c3 = cast.map((c, i) => ({ who: c.who, act: c.act === 'walk' && c.to == null ? 'walk' : c.act ?? 'idle', x: c.x ?? (cast.length === 1 && LIE.has(c.act ?? '') ? .5 : xs[i] ?? .5), to: c.to, face: c.face, size: c.size, target: c.target, mood: c.mood, hold: c.hold }));
  const inter: Record<string, [string, number]> = {}; for (const k in INTER) inter[k] = [INTER[k][0], INTER[k][1]];
  const figs3 = drawHealth3D(g as any, { key: si + ':' + (plan.orientation ?? '') + look + W + 'x' + H, set: h.set ?? 'studio', cast: c3, t, lt, dur, u, W, H, cam: h.cam ?? 'push', props: (h.props ?? []).map(p => p.id), seat: SEATED, lie: LIE, inter, seed: si,
    xray: X && xa != null && t >= xa ? { organ: X.organ, organs: X.organs ?? [], state: X.state ?? 'strain', sub: X.sub, xr: lay === 'duo' ? 0 : xr, sk, who: xw, zoom, xa } : undefined });
  if (!figs3) return false;
  const figs: Placed[] = figs3.map((f: H3Fig, i) => ({ f: { head: f.head, mouth: f.mouth, hand: f.hand, organ: f.organ, organs: f.organs, top: f.top, puffs: [] }, x: f.x, y: f.y, h: f.h, face: 1, who: cast[i].who }));
  // asap dari mulut saat merokok
  cast.forEach((c, i) => { if (c.act !== 'smoke' && c.act !== 'vape') return; const [mx, my] = figs[i].f.mouth; for (let k = 0; k < 5; k++) { const ph = ((t * .5 + k / 5) % 1); drawSub(g, c.act === 'vape' ? 'vapor' : 'smoke', mx + ph * U * .05 + Math.sin(t + k) * U * .01, my - ph * U * .18, U * .05 * (.4 + ph), t, (1 - ph) * .6, k); } });
  // alat interaksi
  cast.forEach((c, i) => { if (c.act === 'tensi') tensiGauge(g, figs[i].f.hand, figs[i].f.hand, figs[i].h, lt, h.reading ?? '120/80'); if (c.act === 'usg') usgScreen(g, W * .5 - U * .17, H * (H > W ? .2 : .14), U * .34, t, lt); });
  if (h.mind) drawMind(g, h.mind, figs, t, lt, dur, U);
  fxWorld(g, h, t, lt, W, H, figs, si);
  if (X && xa != null && xr > .3 && lay !== 'duo') { const f = figs[xw]; const o = f?.f.organ; if (o) { const la = clamp((t - xa - .5) / .5); drawCallout(g, o[0], o[1], X.label ?? ORGAN_LABEL[X.organ] ?? '', W, H, la * (da != null && t > da ? 1 - clamp((t - da) / .3) : 1), undefined, X.note);
      (X.organs ?? []).forEach((id, k) => { const q = f.f.organs[id]; if (!q) return; const a2 = clamp((t - xa - 1.1 - k * .5) / .5); drawCallout(g, q[0], q[1], ORGAN_LABEL[id] ?? '', W, H, a2 * (da != null && t > da ? 0 : 1), o[0] < W / 2 ? 1 : -1); }); } }
  if (lay === 'duo') { const a = clamp((lt - .2) / .4); const labs = [h.duo?.a ?? 'SEHAT', h.duo?.b ?? 'TIDAK SEHAT']; figs.slice(0, 2).forEach((f, i) => { const y = H * (H > W ? .14 : .1); const px = U * .045; g.save(); g.globalAlpha *= a; g.font = `800 ${px}px ${PL.font}`; const w = g.measureText(labs[i].toUpperCase()).width + px * 1.6; paint(g, R(f.x - w / 2, y - px * 1.2, w, px * 1.8, px * .9), i ? PL.bad : PL.good, { lw: .6 }); g.restore(); g.save(); g.globalAlpha *= a; text(g, labs[i].toUpperCase(), f.x, y + px * .05, px, '#fff', 'center'); g.restore(); }); }
  if (da != null && t > da + .45 && X?.dive) { const k = clamp((t - da - .45) / .45); g.save(); g.beginPath(); g.arc(W / 2, H / 2, Math.hypot(W, H) * .55 * easeOut(k), 0, Math.PI * 2); g.clip(); setHLook('micro', W, H); backdrop(g, W, H, t, 'micro'); drawMicro(g, W, H, t, X.dive, ease(clamp((t - da - .6) / Math.max(1, sc.end - da - 1)))); post(g, W, H, t, 'micro'); g.restore(); setHLook(look, W, H); }
  fxLayer(g, h, t, lt, W, H, si, X && xa != null && t > xa ? X : undefined, sk);
  post(g, W, H, t, look); return true;
}

function drawOrganScene(g: Ctx, h: HealthSpec, t: number, lt: number, dur: number, W: number, H: number, si: number) {
  if (h.organ?.act) { const r = drawHero(g, h.organ, h.props ?? [], t, lt, dur, W, H, si); if (r.bpm) ecgStrip(g, W, H, t, r.bpm, r.alarm); return; }
  const U = Math.min(W, H), o = h.organ ?? { id: h.xray?.organ ?? 'heart', state: h.xray?.state }; const cx = W / 2, cy = H * (H > W ? .44 : .5), s = U * (H > W ? .26 : .3);
  const k = ease(clamp((lt - .4) / Math.max(1.2, dur * .7))); const z = 1 + .06 * ease(clamp(lt / dur));
  g.save(); g.translate(cx, cy); g.scale(z, z);
  if (LK !== 'holo') { g.save(); g.globalAlpha *= .5; paint(g, E(0, s * 1.1, s * .9, s * .12), 'rgba(0,0,0,.12)', { noStroke: true }); g.restore(); } else glow(g, 0, 0, s * 1.6, PL.glow, .25);
  const sub = o.sub; if (sub) for (let i = 0; i < 16; i++) { const p = ((lt * .45 + i / 16) % 1); const a = i * 2.4; const x = lerp(-W * .6, Math.cos(a) * s * .3, easeOut(p)), y = lerp(-H * .1 + Math.sin(a) * H * .3, Math.sin(a) * s * .3, easeOut(p)); drawSub(g, sub, x, y, U * .03, t, p < .85 ? 1 : (1 - p) / .15, i); }
  drawOrgan(g, o.id, 0, 0, s, { t, state: o.state ?? 'normal', k, face: LK === 'toon', hi: false, seed: si, mood: undefined });
  if ((o.state === 'damage' || o.state === 'inflame' || o.state === 'smoke') && k > .5) { const p = (t * 1.4) % 1; stroke(g, E(0, 0, s * (1.15 + p * .5), s * (1.15 + p * .5)), PL.bad, LW * 1.4 * (1 - p), 1 - p); }
  if ((o.state === 'heal' || o.state === 'strong') && k > .3) for (let i = 0; i < 6; i++) { const a = t + i * 1.05; sparkle(g, Math.cos(a) * s * 1.3, Math.sin(a) * s * 1.1, s * .07, '#ffd23f'); }
  g.restore();
  const lab = o.label ?? ORGAN_LABEL[o.id]; if (lab) { const px = U * .05; text(g, lab, cx, cy - s * 1.35, px, PL.text, 'center'); }
  if (o.id === 'heart') ecgStrip(g, W, H, t, bpmOf('heart', o.state, k), o.state === 'damage' && k > .7);
}

function drawInfoScene(g: Ctx, h: HealthSpec, t: number, lt: number, dur: number, W: number, H: number, si: number) {
  const info = h.info!; drawInfo(g, W, H, t, info, lt, dur, h.itemTimes?.map(x => x));
  const pres = h.cast?.[0]; const vert = H > W;
  if (pres && (!vert || info.kind === 'question' || info.kind === 'number' || info.kind === 'percent')) { const gy = floorY(W, H); const hh = H * (vert ? .3 : .5); const x = vert ? W * .2 : W * .86; drawFigure(g, { who: pres.who, act: pres.act ?? 'point', x, y: gy + (vert ? H * .1 : H * .12), h: hh, t, k: clamp(lt / dur), face: vert ? 1 : -1, seed: si, drawHeld: (q, id, x2, y2, s, ang) => drawHeld(q, id, x2, y2, s, ang, t) }); }
}

/** pita EKG di bawah: detak & angka BPM */
function ecgStrip(g: Ctx, W: number, H: number, t: number, bpm: number, alarm = false) {
  const U = Math.min(W, H), w = W * (H > W ? .7 : .4), hh = U * .1, x0 = W - w - U * .05, y0 = U * .05; g.save();
  paint(g, R(x0, y0, w, hh, U * .02), LK === 'holo' ? 'rgba(4,20,30,.75)' : 'rgba(10,25,30,.82)', { lw: .6 });
  g.save(); g.beginPath(); g.rect(x0, y0, w, hh); g.clip(); g.lineJoin = 'round'; g.strokeStyle = alarm ? '#ff4d6a' : '#3cffa0'; g.lineWidth = Math.max(2, U * .004); g.beginPath();
  for (let i = 0; i <= 120; i++) { const x = x0 + w * i / 120; const tt = t - (1 - i / 120) * 2.2; const v = alarm && Math.sin(tt * 37) > .6 ? (hash(Math.floor(tt * 40)) - .5) * .8 : beatAt(tt, bpm); const y = y0 + hh * .62 - v * hh * .5; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke(); g.restore(); text(g, Math.round(bpm) + ' BPM', x0 + U * .02, y0 + hh * .35, U * .03, alarm ? '#ff4d6a' : '#3cffa0', 'left', '800');
  g.save(); g.translate(x0 + w - U * .04, y0 + hh * .3); const b = 1 + beatAt(t, bpm) * .3; g.scale(b, b); paint(g, q => heartPath(q, 0, 0, U * .018), '#ff4d6a', { noStroke: true }); g.restore();
  g.restore();
}

/** efek di dunia (ikut kamera) */
function fxWorld(g: Ctx, h: HealthSpec, t: number, lt: number, W: number, H: number, figs: Placed[], si: number) {
  const U = Math.min(W, H); const on = (f: string) => !!h.fx?.includes(f);
  if (on('germs')) for (let i = 0; i < 9; i++) drawGerm(g, i % 3 ? 'virus' : 'bacteria', W * hash(i + si) + Math.sin(t + i) * U * .03, H * (.15 + hash(i * 3 + si) * .5) + Math.cos(t * 1.3 + i) * U * .02, U * .022, t + i);
  if (on('smog')) for (let i = 0; i < 10; i++) drawSub(g, 'smoke', ((i * W * .17 + t * U * .02) % (W * 1.3)) - W * .15, H * (.2 + (i % 4) * .14), U * .1, t, .4, i);
  if (on('hearts')) for (let i = 0; i < 6; i++) { const p = ((t * .3 + i / 6) % 1); const f = figs[0]; if (!f) break; g.save(); g.globalAlpha *= 1 - p; g.translate(f.x + Math.sin(i * 2 + t) * U * .08, f.y - f.h * (1 + p * .3)); paint(g, q => heartPath(q, 0, 0, U * .02), PL.accent, { lw: .5 }); g.restore(); }
  if (on('sun')) { drawProp(g, 'matahari', W * .85, H * .14, U * .12, { t }); }
  if (on('rain')) { g.save(); g.strokeStyle = 'rgba(120,170,230,.55)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 90; i++) { const x = (hash(i) * W * 1.2 + t * 60) % (W * 1.2) - W * .1, y = (hash(i * 3) * H + t * H * 1.3) % H; g.moveTo(x, y); g.lineTo(x - 6, y + 22); } g.stroke(); g.restore(); }
}
/** efek di layar */
function fxLayer(g: Ctx, h: HealthSpec, t: number, lt: number, W: number, H: number, si: number, X?: XraySpec, sk = 0) {
  const U = Math.min(W, H); const on = (f: string) => !!h.fx?.includes(f);
  const heartX = X && X.organ === 'heart';
  if (on('ecg') || heartX) ecgStrip(g, W, H, t, heartX ? bpmOf('heart', X!.state ?? 'strain', sk) : 80, heartX && X!.state === 'damage' && sk > .75);
  if (on('alarm') || (X && sk > .6 && (X.state === 'damage' || X.state === 'block'))) { const a = (.5 + .5 * Math.sin(t * 6)) * .35; const gr = g.createRadialGradient(W / 2, H / 2, U * .3, W / 2, H / 2, Math.hypot(W, H) * .6); gr.addColorStop(0, 'rgba(255,40,60,0)'); gr.addColorStop(1, `rgba(255,40,60,${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  if (on('warning')) { const s = U * .07 * (1 + .08 * Math.sin(t * 8)); g.save(); g.translate(U * .1, H * (H > W ? .26 : .2)); paint(g, Pp([0, -s, s, s * .75, -s, s * .75]), PL.warn, { lw: 1 }); text(g, '!', 0, s * .55, s, PL.ink, 'center', '900'); g.restore(); }
  if (on('sparkle') || on('glow')) for (let i = 0; i < 8; i++) { const a = t * .7 + i * .79; sparkle(g, W / 2 + Math.cos(a) * W * .38, H * .45 + Math.sin(a * 1.3) * H * .3, U * .02 * (.6 + .4 * Math.sin(t * 3 + i)), on('glow') ? PL.good : '#ffd23f'); }
  if (on('glow')) glow(g, W / 2, H * .45, U * .6, '120,255,170', .15);
  if (on('confetti')) for (let i = 0; i < 40; i++) { const x = W * hash(i + si), y = ((hash(i * 7) * H + lt * H * .35 * (1 + hash(i))) % (H * 1.1)) - H * .05; g.save(); g.translate(x, y); g.rotate(t * 3 + i); g.fillStyle = [PL.accent, PL.accent2, PL.good, PL.warn][i % 4]; g.fillRect(-U * .008, -U * .004, U * .016, U * .008); g.restore(); }
  if (on('clock')) { const s = U * .07; g.save(); g.translate(W - U * .12, H * (H > W ? .26 : .2)); paint(g, E(0, 0, s, s), '#ffffff', { lw: 1 }); g.lineCap = 'round'; stroke(g, q => { q.beginPath(); q.moveTo(0, 0); q.lineTo(Math.sin(t * 6) * s * .75, -Math.cos(t * 6) * s * .75); q.moveTo(0, 0); q.lineTo(Math.sin(t * .5) * s * .5, -Math.cos(t * .5) * s * .5); }, PL.ink, s * .09); g.restore(); }
}

// ------------------------------------------------------------------ transisi & render utama
let bufC: AnyCanvas | null = null;
function buf(W: number, H: number) { if (!bufC || (bufC as any).width !== W || (bufC as any).height !== H) bufC = mkCanvas(W, H); const q = ctxOf(bufC); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; return q; }
function transFx(g: Ctx, kind: string, a: number, out: boolean, t: number, W: number, H: number) {
  if (a <= 0 || kind === 'cut') return; const U = Math.min(W, H), e = ease(a);
  if (kind === 'fade' || kind === 'dive') { g.fillStyle = alpha(PL.bg[1], e); g.fillRect(0, 0, W, H); if (kind === 'dive') { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,255,255,${e * .5})`; g.fillRect(0, 0, W, H); g.restore(); } }
  else if (kind === 'wipe') { const x = out ? lerp(-W, 0, e) : lerp(W, 0, e); paint(g, R(x - U * .04, 0, W + U * .08, H), PL.accent, { noStroke: true }); paint(g, R(x + (out ? W : -U * .08) - U * .02, 0, U * .06, H), PL.accent2, { noStroke: true }); }
  else if (kind === 'iris') { const r = Math.hypot(W, H) * .55 * (1 - e); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H * .45, Math.max(0, r), 0, Math.PI * 2, true); g.fillStyle = PL.bg[1]; g.fill('evenodd'); stroke(g, q => { q.beginPath(); q.arc(W / 2, H * .45, Math.max(0, r), 0, Math.PI * 2); }, PL.accent, U * .012); g.restore(); }
  else if (kind === 'pulse') { g.fillStyle = alpha(PL.bg[0], e * .95); g.fillRect(0, 0, W, H); g.save(); g.strokeStyle = PL.accent; g.lineWidth = U * .012; g.lineJoin = 'round'; g.beginPath(); const xm = (out ? a : 1 - a) * W * 1.2; for (let x = 0; x <= Math.min(W, xm); x += 8) { const p = (x / W * 3) % 1; const v = p > .45 && p < .55 ? Math.sin((p - .45) / .1 * Math.PI * 2) * .5 : 0; const y = H / 2 - v * U * .3; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); g.restore(); }
  else if (kind === 'zoom') { const src = (g as any).canvas as AnyCanvas | undefined; if (src) { const q = buf(W, H); q.drawImage(src as any, 0, 0); const s = 1 + e * (out ? .35 : .2); g.save(); g.globalAlpha = 1; g.translate(W / 2, H / 2); g.scale(s, s); g.drawImage(bufC as any, -W / 2, -H / 2); g.restore(); } g.fillStyle = `rgba(255,255,255,${e * .7})`; g.fillRect(0, 0, W, H); }
  else if (kind === 'scan') { const y = out ? lerp(0, H, e) : lerp(H, 0, 1 - e); g.fillStyle = alpha(PL.bg[1], .9); if (out) g.fillRect(0, 0, W, y); else g.fillRect(0, y, W, H - y); g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, y - U * .05, 0, y + U * .05); gr.addColorStop(0, 'rgba(80,220,255,0)'); gr.addColorStop(.5, 'rgba(140,240,255,.9)'); gr.addColorStop(1, 'rgba(80,220,255,0)'); g.fillStyle = gr; g.fillRect(0, y - U * .05, W, U * .1); g.restore(); }
}
/** gambar satu bingkai gaya Kesehatan; true bila subtitle boleh tampil */
export function renderHealth(ctx: Ctx, plan: PlanLike, t: number, W: number, H: number): boolean {
  const S = plan.scenes; ctx.save(); setHLook('toon', W, H); setWhoVar((plan as any).vseed ?? 0); backdrop(ctx, W, H, t);
  if (!S.length) { ctx.restore(); return false; }
  let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
  const sc = S[i]; const next = S[i + 1], prev = S[i - 1];
  const { titleEnd, outroStart, firstIsTitle } = healthTimes(plan); let sub = true;
  const titleOnly = plan.title && t < titleEnd && (firstIsTitle && i === 0 || t < S[0].start);
  if (!titleOnly) drawSceneAt(ctx, plan, i, t, W, H);
  const h = sc.health ?? {}; setHLook(lookOf(plan, h), W, H);
  const tOut: string = h.trans ?? 'fade', tIn: string = prev?.health?.trans ?? 'fade';
  if (next && sc.end - t < TRN) transFx(ctx, tOut, 1 - (sc.end - t) / TRN, true, t, W, H);
  if (prev && t - sc.start < TRN) transFx(ctx, tIn, 1 - (t - sc.start) / TRN, false, t, W, H);
  const wt = wordTime(sc); if (h.word && wt != null && t >= wt && t < wt + 1.5) drawWord(ctx, W, H, h.word, t - wt, 1.5, H * (H > W ? .2 : .16));
  if (plan.title && t < titleEnd) { const k = clamp(t / .6), out = clamp((t - (titleEnd - .45)) / .45); if (!titleOnly) { ctx.fillStyle = alpha(PL.bg[0], .9 * (1 - out)); ctx.fillRect(0, 0, W, H); } drawTitle(ctx, W, H, t, plan.title, plan.hSub, k, titleOnly ? 0 : out); sub = false; }
  if (layoutOf(h) === 'info' && h.info?.kind === 'question') sub = false;
  if (t >= outroStart) { const k = clamp((t - outroStart) / .6); ctx.fillStyle = alpha(PL.bg[0], .92 * k); ctx.fillRect(0, 0, W, H); drawOutro(ctx, W, H, t, plan.outro || 'Sehat itu pilihan', k); sub = false; }
  ctx.restore(); return sub;
}

// ------------------------------------------------------------------ SFX
export interface HCue { t: number; name: string; gain: number }
const ACT_SFX: Record<string, [string, number, number]> = { smoke: ['lighter', .5, 0], vape: ['steam', .35, .3], cough: ['cough', .6, .4], sneeze: ['cough', .55, .5], drink: ['gulp', .5, .5], eat: ['crunch', .45, .4], run: ['steps', .35, 0], walk: ['steps', .25, 0], sleep: ['snore', .3, .3], brush: ['brush', .4, .2], wash: ['water', .35, .2], lift: ['hit', .35, .8], cheer: ['chime', .45, .3], phone: ['ring', .25, .2], jump: ['whoosh', .35, .3], faint: ['hit', .5, 1.2], collapse: ['hit', .55, -1], stagger: ['steps', .25, 0], stetho: ['heartbeat', .4, .8], tensi: ['click', .4, .5], syringe: ['click', .35, .9], give: ['pop', .35, .8], stretcher: ['siren', .35, 0], push: ['steps', .25, 0], sad: ['sigh', .4, .5], insomnia: ['tick', .3, .2], senam: ['steps', .3, 0], usg: ['heartbeat', .35, .6], dentist: ['click', .3, .6], comfort: ['chime', .25, 1.2] };
export function healthCues(plan: PlanLike): HCue[] {
  const out: HCue[] = []; const add = (t: number, name: string, gain = .5) => { if (t >= 0 && t < plan.duration) out.push({ t, name, gain }); };
  const { titleEnd, outroStart } = healthTimes(plan);
  plan.scenes.forEach((sc, i) => { const h = sc.health ?? {}; const lay = layoutOf(h); if (sc.end < titleEnd - .1) return;
    if (i > 0) { const tr = plan.scenes[i - 1].health?.trans ?? 'fade'; if (tr === 'wipe' || tr === 'zoom' || tr === 'dive') add(sc.start - .25, 'whoosh', .35); else if (tr === 'pulse') add(sc.start - .2, 'beep', .4); else if (tr === 'scan') add(sc.start - .3, 'scan', .4); }
    for (const c of h.cast ?? []) { const s = ACT_SFX[c.act ?? '']; if (s) add(s[2] < 0 ? sc.start + (sc.end - sc.start) * .45 : sc.start + s[2], s[0], s[1]); if (c.act === 'tensi') add(sc.start + 2.05, 'ding', .35); if ((c.act === 'smoke' || c.act === 'cough') && sc.end - sc.start > 5) add(sc.start + 4.3, c.act === 'smoke' ? 'lighter' : 'cough', .3); }
    const xa = xrayTime(sc); if (h.xray && xa != null && !h.xray.hold) { add(xa, 'scan', .5); add(xa + .55, 'pop', .35); const st = h.xray.state; if (h.xray.organ === 'heart') { for (let k = 0; k < Math.min(6, (sc.end - xa) / .7); k++) add(xa + .6 + k * .7, 'heartbeat', .3 + k * .05); } if (st === 'damage' || st === 'block' || st === 'infect') add(xa + 1.6, 'alarm', .3); if (st === 'heal' || st === 'strong') add(xa + 1.4, 'chime', .4); if (h.xray.sub === 'smoke') add(xa + .2, 'breath', .35); const da = diveTime(sc); if (da != null) { add(da, 'whoosh', .5); add(da + .6, 'bubble', .4); } }
    if (lay === 'micro') { add(sc.start + .1, 'bubble', .4); const st = h.micro?.story; if (st === 'immune' || st === 'vaccine') add(sc.start + (sc.end - sc.start) * .75, 'pop', .5); if (st === 'plaque' || st === 'tar') add(sc.start + (sc.end - sc.start) * .7, 'alarm', .25); }
    const rel = lay === 'organ' ? h.organ?.with?.rel : undefined; if (rel) { const d = sc.end - sc.start, K = (k: number) => sc.start + .3 + k * Math.max(1.2, d * .6);
      if (rel === 'pass') { add(sc.start + .8, 'bubble', .3); add(sc.start + 2.2, 'bubble', .25); } else if (rel === 'help') add(K(.7), 'chime', .4); else if (rel === 'blame') add(sc.start + .55, 'buzz', .3);
      else if (rel === 'chain') add(K(.45), 'alarm', .3); else if (rel === 'team') { for (let k = 0; .7 + k * 1.4 < d; k++) add(sc.start + .7 + k * 1.4, 'pop', .35); } else add(sc.start + .4, h.organ?.id === 'brain' ? 'beep' : 'pop', .3); }
    if (lay === 'organ') { if (h.organ?.id === 'heart') for (let k = 0; k < (sc.end - sc.start) / .8; k++) add(sc.start + .3 + k * .8, 'heartbeat', .3); else add(sc.start + .3, 'pop', .3); }
    if (lay === 'info' && h.info) { const n = Math.max(1, h.info.items?.length ?? 0) + (h.info.no?.length ?? 0); const isList = ['check', 'steps', 'timeline', 'dodont'].includes(h.info.kind); if (isList) for (let k = 0; k < n; k++) add(sc.start + (h.itemTimes?.[k] ?? lerp(.5, Math.max(.8, (sc.end - sc.start) * .7), n <= 1 ? 0 : k / (n - 1))), h.info.kind === 'dodont' && k >= (h.info.items?.length ?? 0) ? 'buzz' : 'ding', .35); else if (h.info.kind === 'number' || h.info.kind === 'percent') { for (let k = 0; k < 6; k++) add(sc.start + .3 + k * .22, 'tick', .25); add(sc.start + 1.7, 'ding', .45); } else add(sc.start + .3, 'pop', .4); }
    if (h.mind === 'rain') add(sc.start + .3, 'rain', .2); if (h.mind === 'tangle' || h.mind === 'spiral') add(sc.start + .3, 'scribble', .3); if (h.mind === 'lift' || h.mind === 'calm') add(sc.start + (sc.end - sc.start) * .5, 'chime', .35); if (h.mind === 'idea') add(sc.start + .8, 'ding', .4); if (h.mind === 'talk') add(sc.start + .2, 'pop', .25);
    const wt = wordTime(sc); if (h.word && wt != null) add(wt, 'pop', .45);
    if (h.fx?.includes('confetti')) add(sc.start + .2, 'chime', .45); if (h.fx?.includes('alarm')) add(sc.start + .3, 'alarm', .3);
  });
  const kept = out.filter(e => e.t >= titleEnd - .05 && e.t < outroStart - .05); out.length = 0; out.push(...kept);
  if (plan.title) { add(.05, 'heartbeat', .55); add(.6, 'chime', .4); }
  add(outroStart, 'chime', .5);
  return out.sort((a, b) => a.t - b.t);
}
export { HLOOKS };
