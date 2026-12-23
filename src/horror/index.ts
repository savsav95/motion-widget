/**
 * Cerita Horor — mesin adegan: latar berlapis + kamera menyeramkan + tokoh/hantu/benda bergerak + tampilan
 * (malam, senter, kamera malam, merah, film tua, kabut) + transisi + teks seram (judul, bab, kata) + SFX.
 * Satu kalimat = satu adegan; isi adegan ada di `scene.horror` (diisi Gemini lalu dirapikan `enlivenHorror`).
 */
import { Ctx, AnyCanvas, LOOKS, Look, setLook, P, LOOK, clamp, ease, easeOut, easeIn, lerp, noise1, hash, grain, vignette, fog, glow, mkCanvas, ctxOf, rgba, rnd } from './kit';
import { drawFig, FigOut, ACTS, WHO, isGhost, isHuman, HEIGHT, EMOS } from './people';
import { TYPE_FONT } from './text';
import { PROPS, PropOut, matchHProp } from './props';
import { SETS, LAYER_DEPTH, Layer, zYOf, yRefOf, U_OF as UOF } from './sets';
import './niches';
import { drawVehicle, isVehicle, VEH_SPEED, OPEN_RIDE, roadGeo, roadAt, View, VehOut } from './vehicles';
import { drawTitle, drawChapter, drawWord, drawOutro, H_FONTS, CHAPTER_FX, ChapterFx } from './text';
import { phraseOnset } from '../wordsync';

let TALK = 0; /** bukaan mulut dari suara narator (diisi renderFrame) */
export function setHorrorTalk(v: number) { TALK = v; }

export const CAMS = ['still', 'creep', 'pull', 'drift', 'handheld', 'dutch', 'crash', 'whip', 'peek', 'pov', 'vertigo', 'rise', 'tilt-down', 'orbit', 'shake', 'spin', 'track', 'low', 'talk', 'face'] as const;
export type Cam = typeof CAMS[number];
export const H_TRANS = ['cut', 'black', 'flicker', 'glitch', 'flash', 'smoke', 'blood', 'blink', 'tv'] as const;
export type HTrans = typeof H_TRANS[number];
export const H_FX = ['wind', 'rain', 'lightning', 'fog', 'leaves', 'flicker', 'heartbeat', 'static', 'dust', 'bats', 'crows', 'fireflies', 'blood-drip', 'whisper', 'shake', 'cold'] as const;

export const PATHS = ['toward', 'away', 'along'] as const;
export type HPath = typeof PATHS[number];
export interface HCast { who: string; act?: string; x?: number; to?: number; z?: number; at?: number; dur?: number; face?: number; size?: number; /** naik kendaraan */ veh?: string; /** jalur di jalan */ path?: HPath; lane?: number; /** ekspresi wajah */ emo?: string; /** tokoh ini yang berbicara di kalimat ini */ speak?: boolean; /** kata-kata yang diucapkan (kutipan) */ say?: string; }
export interface HProp { id: string; x?: number; to?: number; z?: number; act?: string; at?: number; dur?: number; size?: number; text?: string; path?: HPath; lane?: number; /** pengendara (who) */ rider?: string; }
export interface HorrorSpec {
  look?: Look; set?: string; /** variasi latar 0..7 (cermin, acak) */ setVar?: number; cam?: Cam; cast?: HCast[]; props?: HProp[]; noDeco?: boolean; fx?: string[];
  chapter?: string; chapterSub?: string; chapterFx?: ChapterFx; /** jeda suara (dtk) untuk kartu bab: narator diam selama ini */ gap?: number; word?: string; wordAt?: number; wordFx?: ChapterFx; scare?: number; trans?: HTrans;
}
interface SceneLike { start: number; end: number; text?: string; horror?: HorrorSpec }
interface PlanLike { scenes: SceneLike[]; duration: number; voOffset?: number; title?: string; outro?: string; hSub?: string; hFont?: string; subtitles?: { start: number; end: number; text: string }[]; voiceEnv?: number[]; orientation?: string }

const num = (v: any) => v != null && isFinite(+v) ? +v : undefined;
const pick = <T extends string>(arr: readonly T[], v: any): T | undefined => (arr as readonly string[]).includes(v) ? v : undefined;
export function cleanHorror(h: any): HorrorSpec | undefined {
  if (!h || typeof h !== 'object') return undefined;
  const cast = (Array.isArray(h.cast) ? h.cast : []).filter((c: any) => c && WHO.includes(String(c.who).toLowerCase())).slice(0, 5).map((c: any) => ({ who: String(c.who).toLowerCase(), act: pick(ACTS, c.act) ?? 'stand', x: num(c.x) != null ? clamp(+c.x, -.3, 1.3) : undefined, to: num(c.to) != null ? clamp(+c.to, -.4, 1.4) : undefined, z: num(c.z) != null ? clamp(+c.z, -.3, 1) : undefined, at: num(c.at), dur: num(c.dur), face: c.face === -1 || c.face === 'left' ? -1 : c.face === 1 || c.face === 'right' ? 1 : undefined, size: num(c.size) != null ? clamp(+c.size, .3, 3) : undefined, veh: typeof c.veh === 'string' && isVehicle(matchHProp(c.veh) ?? '') ? matchHProp(c.veh) : undefined, path: pick(PATHS, c.path), lane: num(c.lane) != null ? clamp(+c.lane, -1.2, 1.2) : undefined, emo: pick(EMOS, c.emo), speak: c.speak || (typeof c.say === 'string' && c.say.trim()) ? true : undefined, say: typeof c.say === 'string' && c.say.trim() ? c.say.trim().replace(/^["“”']+|["“”']+$/g, '').slice(0, 90) : undefined }));
  const props = (Array.isArray(h.props) ? h.props : []).map((p: any) => { const id = matchHProp(typeof p === 'string' ? p : p?.id); return id ? { id, x: num(p.x) != null ? clamp(+p.x, -.5, 1.5) : undefined, to: num(p.to) != null ? clamp(+p.to, -.8, 1.8) : undefined, z: num(p.z) != null ? clamp(+p.z, 0, 1) : undefined, act: typeof p.act === 'string' ? p.act : undefined, at: num(p.at), dur: num(p.dur), size: num(p.size) != null ? clamp(+p.size, .3, 3) : undefined, text: typeof p.text === 'string' ? p.text.slice(0, 18) : undefined, path: pick(PATHS, p.path), lane: num(p.lane) != null ? clamp(+p.lane, -1.2, 1.2) : undefined, rider: typeof p.rider === 'string' && WHO.includes(p.rider.toLowerCase()) ? p.rider.toLowerCase() : undefined } : null; }).filter(Boolean).slice(0, 8) as HProp[];
  const str = (v: any, n: number) => typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined;
  return { look: pick(LOOKS, h.look), set: SETS[h.set] ? h.set : undefined, setVar: num(h.setVar) != null ? Math.abs(Math.round(+h.setVar)) % 8 : undefined, cam: pick(CAMS, h.cam), cast, props, noDeco: h.noDeco ? true : undefined, fx: (Array.isArray(h.fx) ? h.fx : []).filter((f: any) => (H_FX as readonly string[]).includes(f)).slice(0, 5),
    chapter: str(h.chapter, 28), chapterSub: str(h.chapterSub, 30), chapterFx: pick(CHAPTER_FX, h.chapterFx), gap: num(h.gap) != null ? clamp(+h.gap, 0, 5) : undefined, word: str(h.word, 22), wordAt: num(h.wordAt), wordFx: pick(CHAPTER_FX, h.wordFx), scare: num(h.scare), trans: pick(H_TRANS, h.trans) };
}

// ------------------------------------------------------------------ waktu judul / penutup / bab / kata
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export function horrorTimes(plan: PlanLike) {
  const S = plan.scenes; const vo = plan.voOffset ?? 1; const s0 = S[0];
  const firstIsTitle = !!s0 && !!s0.text && (words(s0.text) <= 6 || (!!plan.title && norm(s0.text).includes(norm(plan.title))) && words(s0.text) <= 10);
  const titleEnd = plan.title ? Math.max(2.4, firstIsTitle && S.length > 1 ? S[1].start : vo + .15) : 0;
  const lastSub = plan.subtitles?.length ? plan.subtitles[plan.subtitles.length - 1].end : (S.length ? S[S.length - 1].end : plan.duration);
  const outroStart = Math.min(plan.duration - 1.2, lastSub + .35);
  return { titleEnd, outroStart, firstIsTitle };
}
export function fontOf(plan: PlanLike) { if (plan.hFont && (H_FONTS as readonly string[]).includes(plan.hFont)) return plan.hFont; let h = 0; for (const c of (plan.title ?? 'x')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return H_FONTS[h % H_FONTS.length]; }
function chapterSpan(sc: SceneLike) { if (sc.horror?.gap) return sc.horror.gap; const d = sc.end - sc.start; return Math.min(2.6, Math.max(1.4, d * .5)); }
const GAP_KEYS = new Set(['start', 'end', 't', 'at', 'wordAt', 'scare', 'enterAt', 'exitAt', 'cameraAt', 'keywordAt']);
function shiftAfter(o: any, at: number, dt: number) {
  if (Array.isArray(o)) { for (const x of o) shiftAfter(x, at, dt); return; } if (!o || typeof o !== 'object') return;
  for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'number' && GAP_KEYS.has(k)) { if (v > at + .01) o[k] = +(v + dt).toFixed(3); } else if (v && typeof v === 'object') shiftAfter(v, at, dt); }
}
/** Kartu bab horor: narator berhenti sejenak (jeda hening disisipkan ke suara), kalimat bab dimulai setelah kartu selesai.
 *  Mengisi plan.voGaps (waktu video akhir) dan menggeser semua waktu sesudahnya. */
export function chapterGaps(plan: PlanLike & { voGaps?: { at: number; dur: number }[]; sfx?: any[] }, G = 2.8) {
  if (plan.voGaps?.length) return; const { firstIsTitle } = horrorTimes(plan);
  const ats = plan.scenes.map((sc, i) => ({ sc, i })).filter(({ sc, i }) => sc.horror?.chapter && i > (firstIsTitle ? 1 : 0)).map(({ sc }) => sc);
  if (!ats.length) return; const gaps: { at: number; dur: number }[] = [];
  for (const sc of ats.slice().reverse()) { const at = sc.start;
    for (const s of plan.scenes) { if (s === sc) { s.end = +(s.end + G).toFixed(3); shiftAfter(s.horror, at - .01, G); continue; } shiftAfter(s, at, G); }
    for (const u of plan.subtitles ?? []) { if (u.start >= at - .05) { u.start = +(u.start + G).toFixed(3); u.end = +(u.end + G).toFixed(3); } }
    sc.horror!.gap = G; gaps.unshift({ at, dur: G }); }
  gaps.forEach((g, k) => { g.at = +(g.at + G * k).toFixed(3); });
  plan.duration = +(plan.duration + G * gaps.length).toFixed(2); plan.voGaps = gaps;
}
export function wordTime(sc: SceneLike) { const h = sc.horror; if (!h?.word) return undefined; if (h.wordAt != null) return h.wordAt; const fb = sc.start + (sc.end - sc.start) * .4; return sc.text ? phraseOnset(h.word, sc.text, sc.start, sc.end, fb) : fb; }

// ------------------------------------------------------------------ kamera
interface CamS { x: number; y: number; z: number; r: number; }
function camera(sc: SceneLike, t: number, W: number, H: number, focus: [number, number], trackX?: number): CamS {
  const h = sc.horror ?? {}; const dur = Math.max(.5, sc.end - sc.start), u = clamp((t - sc.start) / dur), k = ease(u);
  let x = W / 2, y = H / 2, z = 1.08, r = 0; const [fx, fy] = focus; const hand = (a: number) => { x += (noise1(t * 1.2, 1) - .5) * W * .03 * a; y += (noise1(t * 1.05, 2) - .5) * H * .02 * a; r += (noise1(t * .9, 3) - .5) * .03 * a; };
  switch (h.cam ?? 'still') {
    case 'still': z = 1.07 + .03 * u; x += Math.sin(t * .35) * W * .006; break;
    case 'creep': z = 1.06 + .3 * k; x = lerp(W / 2, fx, k * .55); y = lerp(H / 2, fy, k * .35); break;
    case 'pull': z = 1.38 - .3 * k; x = lerp(fx, W / 2, k * .8); y = lerp(fy, H / 2, k * .8); break;
    case 'drift': z = 1.14; x = W / 2 + (k - .5) * W * .16; break;
    case 'handheld': z = 1.12 + .04 * k; hand(1); break;
    case 'dutch': z = 1.14 + .12 * k; r = -.12 * ease(clamp(u * 1.6)); x = lerp(W / 2, fx, k * .3); break;
    case 'crash': { const s = h.scare ?? sc.start + dur * .6; const a = clamp((t - s) / .14); z = 1.06 + .1 * clamp((t - sc.start) / (s - sc.start + .01)) + .55 * easeOut(a); x = lerp(W / 2, fx, a * .8); y = lerp(H / 2, fy, a * .6); if (t > s) { const d = Math.exp(-(t - s) * 4); x += (hash(Math.floor(t * 40)) - .5) * W * .05 * d; y += (hash(Math.floor(t * 40) + 7) - .5) * H * .03 * d; } break; }
    case 'whip': { const a = easeOut(clamp((t - sc.start) / .4)); x = W / 2 + (1 - a) * W * .7; z = 1.1 + .1 * k; break; }
    case 'peek': z = 1.16 + .06 * k; x = W / 2 + (1 - k) * W * .05; break;
    case 'pov': z = 1.12 + .16 * k; y += Math.sin(t * 5.4) * H * .007; x += Math.sin(t * 2.7) * W * .008; r = Math.sin(t * 2.7) * .008; break;
    case 'vertigo': z = 1.08 + .22 * k; x = lerp(W / 2, fx, .4); break;
    case 'rise': z = 1.16; y = lerp(H * .64, H * .46, k); break;
    case 'tilt-down': z = 1.14; y = lerp(H * .26, H * .52, k); break;
    case 'orbit': z = 1.14; x = W / 2 + Math.sin((u - .5) * Math.PI) * W * .07; r = Math.sin(u * Math.PI) * .025; break;
    case 'shake': z = 1.16; hand(3); x += (hash(Math.floor(t * 30)) - .5) * W * .012; break;
    case 'spin': z = 1.15 + .2 * k; r = .3 * k; break;
    case 'track': z = 1.2; x = trackX != null ? lerp(W / 2, trackX, .75) : W / 2; break;
    case 'low': z = 1.22 + .08 * k; y = H * .6; break;
    case 'talk': z = 1.55 + .2 * k; x = lerp(W / 2, fx, .8); y = lerp(H / 2, fy, .7); x += Math.sin(t * .4) * W * .004; break; // dialog: dekat ke pembicara
    case 'face': { const a = easeOut(clamp((t - sc.start) / Math.min(1.2, dur * .5))); z = 1.3 + .75 * a; x = lerp(W / 2, fx, .4 + .55 * a); y = lerp(H / 2, fy, .3 + .6 * a); break; } // ekspresi: dorong ke wajah
  }
  return { x, y, z, r };
}
function applyCam(g: Ctx, c: CamS, p: number, W: number, H: number, vert = 0) {
  const z = 1 + (c.z - 1) * p * (1 - vert * (1 - p) * 2); const cx = W / 2 + (c.x - W / 2) * p, cy = H / 2 + (c.y - H / 2) * p;
  g.translate(W / 2, H / 2); g.rotate(c.r); g.scale(z, z); g.translate(-cx, -cy);
}

// ------------------------------------------------------------------ satu adegan
const U_OF = UOF;
/** panjang kendaraan ke belakang/depan (× tinggi orang) untuk masuk/keluar layar */
const EXT: Record<string, [number, number]> = { motor: [.6, .6], ojek: [.6, .6], sepeda: [.5, .5], becak: [.7, .7], mobil: [1.2, 1.2], taksi: [1.2, 1.2], angkot: [1.2, 1.2], pickup: [1.3, 1.3], truk: [2.1, 2.1], bus: [2.2, 2.2], ambulans: [1.2, 1.2], delman: [1.6, 1.6], gerobak: [1, 1], kereta: [8, 8], pesawat: [1.2, 1.2] };
/** pesawat di landasan tampak jauh: diperkecil */
const VSIZE: Record<string, number> = { pesawat: .38 };
const BIG_ON_ROAD = new Set(['rambu', 'batu', 'pagar-kayu', 'sumur', 'gentong', 'kursi', 'meja']);
const HANG_Y: Record<string, number> = { bohlam: -1.0, neon: 0, rantai: 0, kentongan: 0, lentera: -.9 };
const FX_ON = (h: HorrorSpec, f: string) => !!h.fx?.includes(f);
let darkC: AnyCanvas | null = null;

function drawSceneAt(g: Ctx, plan: PlanLike, si: number, t: number, W: number, H: number) {
  const sc = plan.scenes[si]; const h = sc.horror ?? {}; const look = h.look ?? 'moon'; setLook(look);
  const set = SETS[h.set ?? 'kuburan'] ?? SETS.kuburan; const gy = H * set.ground; const U = U_OF(W, H); const vert = H > W;
  const wind = FX_ON(h, 'wind') ? .8 : set.inside ? .05 : .25; const sv = h.setVar ?? 0; const seed = si * 17 + 3 + sv * 101; const lt = t - sc.start; const dur = sc.end - sc.start;
  // posisi tokoh lebih dulu (fokus kamera & track)
  type Item = { z: number; draw: () => void };
  const items: Item[] = []; const lights: { x: number; y: number; r: number; rgb: string; a: number }[] = []; const beams: { x: number; y: number; a: number; len: number }[] = []; const torches: { x: number; y: number; a: number }[] = [];
  const zY = (z: number) => zYOf(W, H, gy, z), zS = (z: number) => 1 - .52 * z;
  const zOfY = (y: number) => (gy + H * (vert ? .11 : .14) - y) / (H * ((vert ? .11 : .14) + .03));
  const road = set.road; const geo = road?.kind === 'persp' ? roadGeo(road, W, H, gy, yRefOf(W, H, gy), U) : null; const side = road?.kind === 'side' ? road : null;
  let focus: [number, number] = [W / 2, gy - U * .6]; let trackX: number | undefined; let ghostAt: [number, number, number] | null = null;
  /** gerak di jalan: perspektif (D = jarak) atau samping (x melintas); null = tidak di jalan */
  type Pos = { x: number; y: number; s: number; view: View; face: number; z: number; k: number };
  const onRoad = (path: string | undefined, kind: 'veh' | 'walk' | 'run', x0: number, x1: number | undefined, laneIn: number | undefined, at: number, dur: number, ext: [number, number] = [.6, .6], vid = '', stop = false, ride = false): Pos | null => {
    const k = clamp((t - at) / Math.max(.3, dur)); if (!path || !road) return null;
    if (geo && (path === 'toward' || path === 'away')) {
      const toward = path === 'toward'; const [dF, dN] = kind === 'veh' ? [ride ? 6 : 8, ride ? 1.05 : .42] : kind === 'run' ? [5, .72] : [3.4, 1.0];
      const kk = stop ? .7 * Math.sin(Math.min(1, k * 1.5) * Math.PI / 2) : kind === 'veh' ? k : ease(k) * .25 + k * .75; const D = toward ? (stop ? lerp(dF * .8, 1.5, Math.sin(Math.min(1, k * 2) * Math.PI / 2)) : lerp(dF, dN, kk)) : lerp(kind === 'veh' ? .55 : .95, kind === 'veh' ? (ride ? 4.5 : 10) : kind === 'run' ? 5 : 3.2, stop ? kk : kind === 'veh' ? (ride ? k * k * .6 + k * .4 : 1 - Math.pow(1 - k, 1.6)) : kk);
      const bl = road.kind === 'persp' && road.bend ? .45 : 1; const lane = laneIn ?? (kind === 'veh' ? (toward ? .48 * bl : -.48) : (x0 < .5 ? -.62 : .62)); const p = roadAt(geo, D, lane);
      return { x: p.x, y: p.y, s: p.s, view: toward ? 'front' : 'back', face: 1, z: zOfY(p.y), k };
    }
    if (side && path === 'along') {
      const dir = x1 != null ? Math.sign(x1 - x0) || 1 : (x0 < .5 ? 1 : -1); const z = kind === 'veh' ? (laneIn ?? (dir > 0 ? side.lanes[0] : side.lanes[1])) : (laneIn ?? side.walk); const sc2 = zS(z); const px = U * sc2;
      let xa = x0 * W, xb = (x1 ?? (dir > 0 ? 1.2 : -.2)) * W; if (kind === 'veh' && x1 == null) { xa = dir > 0 ? -ext[0] * px : W + ext[0] * px; xb = dir > 0 ? W + ext[1] * px : -ext[1] * px; }
      let y = zY(z); if (vid === 'pesawat' && k > .5) y -= Math.pow((k - .5) / .5, 1.8) * H * .7;
      return { x: lerp(xa, xb, stop ? .55 * Math.sin(Math.min(1, k * 1.5) * Math.PI / 2) : kind === 'veh' ? k : ease(k) * .2 + k * .8), y, s: sc2, view: 'side', face: dir, z, k };
    }
    return null;
  };
  const cast = (h.cast ?? []).map((c, i) => {
    const at = c.at ?? sc.start + .25, cd = c.dur ?? Math.max(.6, sc.end - at - .1); const k = clamp((t - at) / cd); const moving = ['walk', 'run', 'chase', 'fly', 'crawl', 'hop'].includes(c.act ?? '') && c.to != null;
    const x0 = (c.x ?? (i ? .7 : .35)) * W, x1 = (c.to ?? c.x ?? .5) * W; let x = moving ? lerp(x0, x1, c.act === 'run' || c.act === 'chase' ? k : ease(k) * .3 + k * .7) : x0;
    let z = c.z ?? (isGhost(c.who) ? .35 : .15), alpha = 1, size = (c.size ?? 1) * (HEIGHT[c.who] ?? 1);
    if (c.act === 'approach') { const a = easeIn(k); z = lerp(z, -.35, a); x = lerp(x0, W / 2, a); }
    if (c.act === 'appear') alpha = t < at ? 0 : t < at + .45 ? (hash(Math.floor(t * 30) + i) > .4 ? 1 : .15) : 1;
    if (c.act === 'vanish') alpha = t < at ? 1 : t < at + .5 ? (hash(Math.floor(t * 30) + i) > .5 ? .8 : 0) : 0;
    let face = c.face ?? (moving ? Math.sign(x1 - x0) || 1 : x0 < W / 2 ? 1 : -1);
    let y = zY(z); let hh = U * size * zS(z); let act = c.act ?? 'stand'; let veh: { kind: string; view: View } | null = null;
    // di jalan: berkendara / berjalan mengikuti arah jalan
    const fast = c.act === 'run' || c.act === 'chase';
    const rp = c.veh ? onRoad(c.path ?? (geo ? 'toward' : side ? 'along' : undefined), 'veh', c.x ?? .5, c.to, c.lane, at, c.dur ?? Math.max(1.2, (sc.end - at) * (1.05 / (VEH_SPEED[c.veh] ?? 1))), EXT[c.veh] ?? [1.2, 1.2], c.veh, c.act === 'stop', true)
      : (c.path && ['walk', 'run', 'chase', 'hop', 'crawl', 'stand'].includes(act)) ? onRoad(c.path, fast ? 'run' : 'walk', c.x ?? .5, c.to, c.lane, at, cd) : null;
    if (c.veh && !rp) { veh = { kind: c.veh, view: 'side' }; if (c.to != null) x = lerp(x0, x1, k); face = Math.sign(x1 - x0) || face; }
    if (rp) { x = rp.x; y = rp.y; z = rp.z; hh = U * size * rp.s; face = rp.face; if (c.veh) veh = { kind: c.veh, view: rp.view }; else if (rp.view !== 'side' && isHuman(c.who)) act = fast ? 'runf' : 'walkf'; }
    if (!rp && !veh && geo && c.lane != null && c.act !== 'approach' && c.act !== 'fly') { const yy = zY(z); x = geo.cx(yy) + c.lane * geo.hw(yy); }
    if (c.act === 'fly') y -= U * (.55 + Math.sin(k * Math.PI) * .35) * zS(z); if (c.act === 'perch') y -= U * 1.15 * zS(z); if (c.act === 'float' && isGhost(c.who)) y -= U * .06;
    if (['leak', 'kepala', 'banaspati'].includes(c.who) && c.act !== 'rise') y -= U * (.45 + Math.sin(t * 1.3 + i) * .06);
    if (c.who === 'bats' || c.who === 'crows') y = gy - U * 1.2;
    if (isGhost(c.who) && !ghostAt) ghostAt = [x, y - hh * .7, hh];
    if (i === 0 || isGhost(c.who)) focus = [x, y - hh * .7]; if ((moving || rp || veh) && trackX == null && (!rp || rp.view === 'side')) trackX = x;
    return { c, x, y, z, hh, face, alpha, k, at, act, veh, moving: !!(moving || rp || (veh && c.to != null)) };
  });
  // dialog: pembicara & pendengar saling berhadapan; kamera ke pembicara
  { const sp = cast.find(q => q.c.speak && isHuman(q.c.who)); if (sp) { const ls = cast.filter(q => q !== sp && isHuman(q.c.who) && !q.moving && !q.veh);
      for (const l of ls) { if (l.c.face == null) l.face = Math.sign(sp.x - l.x) || 1; } const near = ls[0]; if (near && !sp.moving && sp.c.face == null) sp.face = Math.sign(near.x - sp.x) || 1; focus = [sp.x, sp.y - sp.hh * .8]; }
    else if (h.cam === 'face') { const e = cast.find(q => q.c.emo && isHuman(q.c.who)); if (e) focus = [e.x, e.y - e.hh * .85]; } }
  const cam = camera(sc, t, W, H, focus, trackX);
  // langit & lapisan jauh
  const layers: Layer[] = ['sky', 'far', 'mid', 'ground'];
  for (const L of layers) { g.save(); applyCam(g, cam, LAYER_DEPTH[L], W, H, h.cam === 'vertigo' ? clamp(lt / dur) * .35 : 0); set.draw(g, L, W, H, t, wind, seed); if (L === 'far' && !set.inside) fog(g, W, gy - H * .08, gy + H * .02, look === 'mist' ? .9 : .45, t, seed, 14, 7); g.restore(); }
  // benda: hiasan bawaan + benda adegan
  const given = h.props ?? []; const deco = h.noDeco ? [] : set.deco.filter(([id]) => !given.some(p => p.id === id)).map(([id, x, z, act, text]) => ({ id, x: sv % 2 ? 1 - x : x, z, act: act || undefined, text } as HProp));
  const all = [...deco.map(p => ({ ...p, deco: true })), ...given.map(p => ({ ...p, deco: false }))];
  all.forEach((p, i) => { const def = PROPS[p.id]; if (!def) return; const tag = def.tag; let z = p.z ?? (tag === 'back' ? .7 : tag === 'wall' ? .95 : tag === 'sky' ? 1 : .25); let s = U * (p.size ?? 1) * zS(Math.min(z, .95));
    const at = p.at ?? sc.start + .4, pd = p.dur ?? (['open', 'close', 'slam'].includes(p.act ?? '') ? 1.2 : Math.max(.6, sc.end - at)); const k = clamp((t - at) / pd);
    let x = (p.to != null ? lerp(p.x ?? .5, p.to, k) : (p.x ?? .5)) * W; let y = tag === 'sky' ? gy * .38 : zY(z); if (HANG_Y[p.id] != null) y += HANG_Y[p.id] * s; if (tag === 'wall') y = gy - U * .05;
    // kendaraan: ikut jalan (maju/menjauh/melintas) dengan pengendara
    if (isVehicle(p.id)) {
      const vat = p.at ?? sc.start + .15, mv = p.act === 'drive' || p.act === 'stop' || p.to != null || !!p.path; const vdur = p.dur ?? Math.max(1.2, (sc.end - vat) * (1.05 / (VEH_SPEED[p.id] ?? 1)));
      const path = p.path ?? (!mv ? undefined : p.id === 'pesawat' && !side ? undefined : geo ? 'toward' : side ? 'along' : undefined);
      const rp = mv ? onRoad(path, 'veh', p.x ?? .5, p.to, p.lane, vat, vdur, EXT[p.id] ?? [1.2, 1.2], p.id, p.act === 'stop') : null; let view: View = 'side', face = 1;
      if (rp) { x = rp.x; y = rp.y; z = rp.z; s = U * (p.size ?? 1) * rp.s * (VSIZE[p.id] ?? 1); view = rp.view; face = rp.face; }
      else { if (p.to != null) face = Math.sign(p.to - (p.x ?? .5)) || 1; else face = (p.x ?? .5) < .5 ? 1 : -1;
        if (side && !mv && p.z == null) { z = side.lanes[1] - .02; y = zY(z); s = U * (p.size ?? 1) * zS(z); } // parkir di tepi jalan
        if (geo && !mv) { const ly = zY(z); const sd = (x - geo.cx(ly)) >= 0 ? 1 : -1; x = geo.cx(ly) + sd * geo.hw(ly) * .78; }
        if (p.id === 'pesawat' && tag === 'sky') { s = U * .5; y = gy * .3; } }
      const pk = rp?.k ?? k; const vk = p.id;
      const draw = () => { const out: VehOut = {}; g.save(); g.translate(x, y); if (p.id === 'pesawat' && rp && rp.k > .5) g.rotate(-face * .22 * clamp((rp.k - .5) * 4));
        drawVehicle(g, vk, s, view, { t: t + i, moving: mv && pk < 1 && t >= (p.at ?? sc.start), rider: p.rider ?? (OPEN_RIDE.has(vk) && mv ? 'man' : undefined), face, off: p.act === 'off' }, out); g.restore();
        for (const l of out.light ?? []) lights.push({ x: x + l.x, y: y + l.y, r: l.r, rgb: l.rgb, a: l.a }); if (out.beam) beams.push({ x: x + out.beam.x, y: y + out.beam.y, a: out.beam.a, len: out.beam.len }); };
      if (rp && trackX == null && rp.view === 'side' && !p.deco) trackX = x; if (!cast.length && !p.deco) focus = [x, y - s * .5];
      items.push({ z: tag === 'sky' && !rp ? 2 : z + .001, draw }); return; }
    // benda besar tidak boleh berdiri di tengah jalan
    if (geo && tag !== 'sky' && tag !== 'wall' && tag !== 'hang' && (tag === 'back' || BIG_ON_ROAD.has(p.id))) { const ly = zY(z); const dx = x - geo.cx(ly), hw = geo.hw(ly); if (Math.abs(dx) < hw * 1.1) x = geo.cx(ly) + (dx >= 0 ? 1 : -1) * (hw * 1.15 + s * .25); }
    if (side && p.z == null && tag === 'back' && z < side.band[0] + .04 && z > side.walk) { z = side.band[0] + .08; y = zY(z); s = U * (p.size ?? 1) * zS(z); }
    const draw = () => { const out: PropOut = {}; g.save(); g.translate(x, y); def.f(g, s, { act: t < at && ['open', 'slam', 'appear', 'rise', 'turn', 'write', 'spread', 'roll'].includes(p.act ?? '') ? 'still' : p.act, k, t, wind, seed: i * 7 + si, text: p.text, face: 1 }, out); g.restore();
      for (const l of out.light ?? []) lights.push({ x: x + l.x, y: y + l.y, r: l.r, rgb: l.rgb, a: l.a }); if (out.beam) beams.push({ x: x + out.beam.x, y: y + out.beam.y, a: out.beam.a, len: out.beam.len }); };
    if (tag === 'front' || (p.id === 'daun-gugur') || p.id === 'kunang') items.push({ z: -1, draw }); else items.push({ z: tag === 'sky' ? 2 : z + .001, draw });
  });
  for (const q of cast) items.push({ z: q.z, draw: () => { if (q.alpha <= 0) return; g.save(); g.globalAlpha = q.alpha * (isGhost(q.c.who) && LOOK === 'cctv' ? .85 + noise1(t * 20) * .15 : 1);
    if (q.veh) { const out: VehOut = {}; g.translate(q.x, q.y); drawVehicle(g, q.veh.kind, q.hh / (HEIGHT[q.c.who] ?? 1), q.veh.view, { t: t + hash(q.x) * 9, moving: q.moving && q.k < 1, rider: q.c.who, face: q.face }, out); g.restore();
      for (const l of out.light ?? []) lights.push({ x: q.x + l.x, y: q.y + l.y, r: l.r, rgb: l.rgb, a: l.a }); if (out.beam) beams.push({ x: q.x + out.beam.x, y: q.y + out.beam.y, a: out.beam.a, len: out.beam.len }); return; }
    const out: FigOut = drawFig(g, { who: q.c.who, act: q.act, x: q.x, y: q.y, h: q.hh, t: t + hash(q.x) * 9, face: q.face, wind, seed: hash(q.x * 3), k: q.k, emo: q.c.emo, talk: q.c.speak && t >= sc.start && t < sc.end ? TALK : 0 });
    g.restore(); if (out.torch) torches.push(out.torch); if (out.light) lights.push(out.light); } });
  items.sort((a, b) => b.z - a.z);
  const M0 = g.getTransform(); g.save(); applyCam(g, cam, 1, W, H); for (const it of items) if (it.z >= 0) it.draw();
  // cahaya: senter (kerucut), lampu kendaraan, lilin/lentera
  for (const b of [...beams, ...torches.map(q => ({ x: q.x, y: q.y, a: q.a, len: U * 3.2 }))]) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.len); gr.addColorStop(0, rgba(P.lightRGB, .32)); gr.addColorStop(1, rgba(P.lightRGB, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(b.x, b.y); g.arc(b.x, b.y, b.len, b.a - .22, b.a + .22); g.closePath(); g.fill(); g.restore(); }
  for (const l of lights) glow(g, l.x, l.y, l.r, l.rgb, l.a * .55);
  for (const it of items) if (it.z < 0) it.draw();
  // kutipan dialog: tulisan mesin ketik kecil di dekat kepala pembicara, muncul saat diucapkan
  for (const q of cast) { const say = q.c.say; if (!say || q.alpha <= 0) continue; const ws = say.split(/\s+/);
    const on = phraseOnset(ws.slice(0, 2).join(' '), sc.text ?? '', sc.start, sc.end, sc.start + .3), off = phraseOnset(ws.slice(-1)[0], sc.text ?? '', sc.start, sc.end, sc.end - .4) + .35;
    if (t < on) continue; const n = Math.ceil(say.length * clamp((t - on) / Math.max(.4, off - on))); const a = clamp((sc.end + .15 - t) / .35) * clamp((t - on) / .2); if (a <= 0) continue;
    const Mi = M0.inverse().multiply(g.getTransform()); const scr = (x: number, y: number) => { const p = new DOMPoint(x, y).matrixTransform(Mi); return [p.x, p.y]; };
    const [hx, hy] = scr(q.x + q.face * q.hh * .12, q.y - q.hh * 1.12), [mx2, my2] = scr(q.x + q.face * q.hh * .04, q.y - q.hh * .9), [cx2] = scr(q.x + q.face * q.hh * .05, 0);
    const MN = Math.min(W, H), px = MN * .042; g.save(); g.setTransform(M0); g.font = `italic ${px}px ${TYPE_FONT}`; const maxW = MN * .62; const lines: string[] = []; let cur = '';
    for (const w of ('“' + say + '”').split(/\s+/)) { const tryL = cur ? cur + ' ' + w : w; if (g.measureText(tryL).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tryL; } if (cur) lines.push(cur);
    let left = n + 1; const shown = lines.map(l => { const r = l.slice(0, Math.max(0, left)); left -= l.length + 1; return r; });
    const bw = Math.max(...lines.map(l => g.measureText(l).width)), lh = px * 1.3; let bx = hx, by = hy - lines.length * lh;
    bx = clamp(bx - bw / 2, MN * .05, W - bw - MN * .05); by = Math.max(H * .1, by);
    g.globalAlpha = a; g.textAlign = 'left'; g.textBaseline = 'top'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = px * .5; g.fillStyle = P.text;
    shown.forEach((l, k) => g.fillText(l, bx, by + k * lh));
    // garis tipis ke mulut pembicara
    g.shadowBlur = 0; g.strokeStyle = rgba('255,255,255', .25 * a); g.lineWidth = Math.max(1, px * .06); g.beginPath(); g.moveTo(clamp(cx2, bx, bx + bw), by + lines.length * lh + px * .2); g.lineTo(mx2, my2); g.stroke(); g.restore(); }
  g.restore();
  // kabut depan & cuaca
  if (!set.inside || look === 'mist' || FX_ON(h, 'fog')) { g.save(); applyCam(g, cam, 1.25, W, H); fog(g, W, gy - H * .02, gy + H * .16, look === 'mist' ? .85 : FX_ON(h, 'fog') ? .75 : .38, t, seed + 5, 30, 8); g.restore(); }
  if (h.cam === 'peek') { const a = easeOut(clamp(lt / (dur * .45))); g.save(); g.fillStyle = P.ink; const ex = W * (.62 + a * .55); g.beginPath(); g.moveTo(ex, -H * .1); g.quadraticCurveTo(ex - W * .08, H * .5, ex + W * .02, H * 1.1); g.lineTo(W * 2, H * 1.1); g.lineTo(W * 2, -H * .1); g.fill(); g.restore(); }
  if (FX_ON(h, 'rain')) rain(g, W, H, t, seed);
  if (FX_ON(h, 'leaves') || (FX_ON(h, 'wind') && !set.inside)) leaves(g, W, H, t, seed);
  if (FX_ON(h, 'dust') || (set.inside && look !== 'cctv')) dust(g, W, H, t, seed, set.inside ? .5 : 1);
  if (FX_ON(h, 'bats')) { drawFig(g, { who: 'bats', act: 'fly', x: W / 2, y: H * .4, h: U * .5, t, face: 1 }); }
  if (FX_ON(h, 'crows')) { drawFig(g, { who: 'crows', act: 'fly', x: W / 2, y: H * .35, h: U * .4, t, face: 1 }); }
  if (FX_ON(h, 'fireflies')) { g.save(); g.translate(W / 2, gy); PROPS.kunang.f(g, U, { k: 1, t, wind, seed: 1, face: 1 }, {}); g.restore(); }
  if (FX_ON(h, 'blood-drip')) bloodDrip(g, W, H, lt);
  // tampilan
  post(g, plan, sc, si, t, W, H, look, lights, torches, cam, focus, ghostAt);
  // efek kejadian
  if (FX_ON(h, 'lightning')) { const f = lightning(t, seed); if (f > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(200,215,255,${f * .55})`; g.fillRect(0, 0, W, H); if (f > .6) bolt(g, W, H, seed + Math.floor(t)); g.restore(); } }
  if (FX_ON(h, 'flicker')) { const d = noise1(t * 10, seed) < .3 || hash(Math.floor(t * 15) + seed) > .9 ? .75 : 0; if (d) { g.fillStyle = `rgba(0,0,0,${d})`; g.fillRect(0, 0, W, H); } }
  if (FX_ON(h, 'heartbeat')) { const ph = (t * 1.15) % 1, p = Math.exp(-ph * 9) + Math.exp(-Math.max(0, ph - .22) * 9) * .7 * (ph > .22 ? 1 : 0); vignette(g, W, H, .35 + p * .45, '90,0,0', W / 2, H / 2, .15, .55); }
  if (FX_ON(h, 'static') && hash(Math.floor(t * 6) + seed) > .7) { staticNoise(g, W, H, t, .35); }
  if (FX_ON(h, 'cold')) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(40,70,110,.12)'; g.fillRect(0, 0, W, H); g.restore(); }
  // jump scare
  if (h.scare != null && t >= h.scare && t < h.scare + .9) scareShot(g, plan, sc, t - h.scare, W, H, U);
}
function rain(g: Ctx, W: number, H: number, t: number, seed: number) { g.save(); g.strokeStyle = rgba(P.fog, .35); g.lineWidth = 2; for (let i = 0; i < 140; i++) { const x = hash(i + seed) * W * 1.2 - W * .1, sp = 1.4 + hash(i * 3) * .8, y = ((hash(i * 7) + t * sp) % 1) * H * 1.1 - H * .05; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 38); g.stroke(); } g.restore(); }
function leaves(g: Ctx, W: number, H: number, t: number, seed: number) { for (let i = 0; i < 18; i++) { const per = 3 + hash(i + seed) * 3, k = ((t + hash(i * 5) * per) % per) / per; const x = -W * .1 + k * W * 1.3 + Math.sin(t * 2 + i) * 30, y = hash(i * 3 + seed) * H * .8 + Math.sin(k * 6 + i) * 60 + k * H * .2; g.save(); g.translate(x, y); g.rotate(t * 4 + i); g.fillStyle = rgba('30,25,18', .9); g.beginPath(); g.ellipse(0, 0, 9, 4, 0, 0, 7); g.fill(); g.restore(); } }
function dust(g: Ctx, W: number, H: number, t: number, seed: number, a: number) { for (let i = 0; i < 40; i++) { const x = (hash(i + seed) * W + Math.sin(t * .3 + i) * 40), y = (hash(i * 3) * H + t * 8 * (hash(i) - .5)) % H; g.fillStyle = rgba(P.fog, .25 * a * (.5 + .5 * Math.sin(t + i))); g.fillRect(x, y, 2.5, 2.5); } }
function bloodDrip(g: Ctx, W: number, H: number, lt: number) { g.fillStyle = P.blood; for (let i = 0; i < 16; i++) { const x = (i + hash(i)) / 16 * W, w = 6 + hash(i * 3) * 16, L = H * (.05 + hash(i * 7) * .35) * ease(lt * (.2 + hash(i) * .3)); g.fillRect(x - w / 2, 0, w, L); g.beginPath(); g.arc(x, L, w * .7, 0, 7); g.fill(); } }
function lightning(t: number, seed: number) { const per = 4.2 + hash(seed) * 2, p = (t + hash(seed + 1) * per) % per; if (p < .08) return 1; if (p > .16 && p < .22) return .7; if (p < .5) return Math.max(0, .3 - (p - .22)); return 0; }
function bolt(g: Ctx, W: number, H: number, seed: number) { const r = rnd(seed); let x = W * (.2 + r() * .6), y = 0; g.strokeStyle = 'rgba(235,240,255,.95)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); while (y < H * .55) { x += (r() - .5) * 90; y += 40 + r() * 60; g.lineTo(x, y); } g.stroke(); }
let staticC: AnyCanvas | null = null;
function staticNoise(g: Ctx, W: number, H: number, t: number, a: number) { if (!staticC) { staticC = mkCanvas(180, 320); } const q = ctxOf(staticC); const d = q.createImageData(180, 320); const r = rnd(Math.floor(t * 30) + 1); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); g.save(); g.globalAlpha = a; g.imageSmoothingEnabled = false; g.drawImage(staticC as any, 0, 0, W, H); g.restore(); }

/** jump scare: wajah hantu menerjang kamera, kilat putih, layar bergetar */
function scareShot(g: Ctx, plan: PlanLike, sc: SceneLike, k: number, W: number, H: number, U: number) {
  const h = sc.horror!; const who = h.cast?.find(c => isGhost(c.who))?.who ?? 'kuntilanak'; const a = k < .06 ? k / .06 : clamp((.9 - k) / .25);
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, W, H); const sz = U * (2.6 + k * 1.2) * (who === 'pocong' ? 1.1 : 1); const sh = (hash(Math.floor(k * 60)) - .5) * W * .04;
  drawFig(g, { who: who === 'eyes' || who === 'hands' ? 'kuntilanak' : who, act: 'approach', x: W / 2 + sh, y: H * .5 + sz * .78, h: sz, t: k * 4, face: 1, wind: .8 });
  if (k < .12) { g.fillStyle = `rgba(255,255,255,${(1 - k / .12) * .8})`; g.fillRect(0, 0, W, H); }
  g.restore(); staticNoise(g, W, H, k * 9 + 3, .12 * a);
}

/** olahan tampilan per look */
function post(g: Ctx, plan: PlanLike, sc: SceneLike, si: number, t: number, W: number, H: number, look: Look, lights: { x: number; y: number; r: number; rgb: string; a: number }[], torches: { x: number; y: number; a: number }[], cam: CamS, focus: [number, number], ghostAt: [number, number, number] | null) {
  const seed = si * 13;
  if (look === 'torch') { // kegelapan total kecuali sorot senter & nyala api
    if (!darkC || (darkC as any).width !== W || (darkC as any).height !== H) darkC = mkCanvas(W, H); const q = ctxOf(darkC); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); q.fillStyle = 'rgba(0,0,0,.955)'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, r: number, a: number) => { const gr = q.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(.55, `rgba(0,0,0,${a * .7})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(x - r, y - r, r * 2, r * 2); };
    const tx = W / 2 + (focus[0] - W / 2) * .6 + (noise1(t * .5, seed) - .5) * W * .3, ty = focus[1] * .7 + H * .15 + (noise1(t * .43, seed + 2) - .5) * H * .1; const fl = hash(Math.floor(t * 18) + seed) > .985 ? .3 : 1;
    hole(tx, ty, Math.min(W, H) * .5, fl);
    const toScr = (x: number, y: number): [number, number] => { const cx = W / 2 + (cam.x - W / 2), cy = H / 2 + (cam.y - H / 2); const dx = (x - cx) * cam.z, dy = (y - cy) * cam.z; return [W / 2 + dx * Math.cos(cam.r) - dy * Math.sin(cam.r), H / 2 + dx * Math.sin(cam.r) + dy * Math.cos(cam.r)]; };
    for (const l of lights) { const [x, y] = toScr(l.x, l.y); hole(x, y, l.r * cam.z * .9, Math.min(1, l.a * 1.4)); }
    for (const b of torches) { const [x, y] = toScr(b.x + Math.cos(b.a) * W * .2, b.y + Math.sin(b.a) * W * .2); hole(x, y, W * .35, .9); }
    if (ghostAt) { const [x, y] = toScr(ghostAt[0], ghostAt[1]); hole(x, y, ghostAt[2] * .5, .35); }
    g.drawImage(darkC as any, 0, 0); g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(tx, ty, 0, tx, ty, W * .45); gr.addColorStop(0, rgba(P.lightRGB, .1 * fl)); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
    grain(g, W, H, t, .3); vignette(g, W, H, .6); return; }
  if (look === 'cctv') { grain(g, W, H, t, .5); g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2); const by = ((t * .23) % 1) * H; g.fillStyle = 'rgba(200,255,210,.07)'; g.fillRect(0, by, W, H * .02);
    if (hash(Math.floor(t * 8) + seed) > .93) staticNoise(g, W, H, t, .18);
    vignette(g, W, H, .85, '0,8,0', W / 2, H / 2, .3, .62); const v = H > W, fs = Math.round(Math.min(W, H) * .04); g.save(); g.font = `600 ${fs}px "VT323", "DM Mono", monospace`; g.fillStyle = '#d8ffd8'; g.textAlign = 'left';
    const set = SETS[sc.horror?.set ?? ''] ; g.fillText(`CAM ${String(si % 6 + 1).padStart(2, '0')}  ${(set?.label ?? '').toUpperCase().slice(0, 16)}`, W * .06, H * (v ? .075 : .1)); const tt = 2 * 3600 + 47 * 60 + 9 + Math.floor(t); const hh = Math.floor(tt / 3600), mm = Math.floor(tt / 60) % 60, ss = tt % 60; g.fillText(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, W * .06, H * (v ? .93 : .92));
    if (Math.floor(t * 1.6) % 2 === 0) { g.fillStyle = '#ff3030'; g.beginPath(); g.arc(W * .8, H * (v ? .075 : .1) - fs * .3, fs * .3, 0, 7); g.fill(); } g.fillStyle = '#d8ffd8'; g.fillText('REC', W * .83, H * (v ? .075 : .1));
    g.strokeStyle = '#d8ffd8'; g.lineWidth = 3; const L = Math.min(W, H) * .06, m = Math.min(W, H) * .05, top = H * (v ? .1 : .14), bot = H * (v ? .88 : .84); for (const [x, y, sx, sy] of [[m, top, 1, 1], [W - m, top, -1, 1], [m, bot, 1, -1], [W - m, bot, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * L); g.lineTo(x, y); g.lineTo(x + sx * L, y); g.stroke(); } g.restore(); return; }
  if (look === 'old') { grain(g, W, H, t, .32); const f = Math.floor(t * 24); g.fillStyle = `rgba(0,0,0,${hash(f) * .12})`; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(240,230,200,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) if (hash(f * 3 + i) > .4) { const x = hash(f * 7 + i) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (hash(i + f) - .5) * 20, H); g.stroke(); } g.fillStyle = 'rgba(20,14,8,.6)'; for (let i = 0; i < 6; i++) if (hash(f * 11 + i) > .6) { g.beginPath(); g.arc(hash(f + i * 5) * W, hash(f * 2 + i) * H, 1 + hash(i * f) * 4, 0, 7); g.fill(); }
    vignette(g, W, H, .9, '12,8,4', W / 2, H / 2, .18, .6); return; }
  if (look === 'mist') { fog(g, W, H * .1, H * .9, .45, t, seed + 8, 24, 9); grain(g, W, H, t, .2); vignette(g, W, H, .55); return; }
  if (look === 'red') { grain(g, W, H, t, .22); vignette(g, W, H, .9, '10,0,0'); return; }
  grain(g, W, H, t, .22); vignette(g, W, H, .85);
}

// ------------------------------------------------------------------ subtitle tanpa kutipan
const SUBS = new WeakMap<object, { start: number; end: number; text: string }[]>();
const normQ = (x: string) => x.toLowerCase().replace(/[^a-z0-9\u00C0-\u024F ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** subtitle untuk gaya horor: ucapan tokoh yang sudah ditulis di dekat kepala tidak diulang di subtitle */
export function horrorSubs(plan: PlanLike) {
  const cues = plan.subtitles ?? []; const hit = SUBS.get(cues); if (hit) return hit;
  const out: { start: number; end: number; text: string }[] = [];
  for (const c of cues) {
    const mid = (c.start + c.end) / 2; const sc = plan.scenes.find(s => mid >= s.start && mid < s.end);
    const says = (sc?.horror?.cast ?? []).map((q: HCast) => q.say).filter(Boolean) as string[];
    let tx = c.text;
    if (says.length) {
      tx = tx.replace(/["\u201C\u201D][^"\u201C\u201D]*["\u201C\u201D]?/g, ' ');
      for (const sy of says) { const n = normQ(sy); if (n.length > 3 && normQ(tx).includes(n)) { const re = new RegExp(sy.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); tx = tx.replace(re, ' '); } }
      tx = tx.replace(/\s+/g, ' ').replace(/\s+([,.!?:;])/g, '$1').replace(/[\s,:;\u2014-]+$/, '').trim();
      if (tx && !/[.!?\u2026]$/.test(tx)) tx += '\u2026';
    }
    if (normQ(tx).length >= 2) out.push({ ...c, text: tx });
  }
  SUBS.set(cues, out); return out;
}

// ------------------------------------------------------------------ transisi & render utama
let bufC: AnyCanvas | null = null;
function buf(W: number, H: number) { if (!bufC || (bufC as any).width !== W || (bufC as any).height !== H) bufC = mkCanvas(W, H); const q = ctxOf(bufC); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; return q; }
const TR = .42;
/** gambar satu bingkai gaya horor; mengembalikan true bila subtitle boleh tampil */
export function renderHorror(ctx: Ctx, plan: PlanLike, t: number, W: number, H: number): boolean {
  const S = plan.scenes; ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (!S.length) { ctx.restore(); return false; }
  let i = S.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = t < S[0].start ? 0 : S.length - 1;
  const sc = S[i]; const tr: HTrans = sc.horror?.trans ?? 'black';
  const next = S[i + 1], prev = S[i - 1];
  const edgeOut = next ? sc.end - t : 99, edgeIn = prev ? t - sc.start : 99;
  const ptr: HTrans = prev?.horror?.trans ?? 'black';
  drawSceneAt(ctx, plan, i, t, W, H);
  // transisi keluar / masuk
  const mix = (kind: HTrans, a: number, otherIdx: number) => { // a: 0..1 kuat efek (1 di batas)
    if (a <= 0 || kind === 'cut') return;
    if (kind === 'black') { ctx.fillStyle = `rgba(0,0,0,${ease(a)})`; ctx.fillRect(0, 0, W, H); }
    else if (kind === 'flash') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${Math.pow(a, 2) * .9})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    else if (kind === 'flicker') { if (hash(Math.floor(t * 30)) < a) { ctx.fillStyle = `rgba(0,0,0,${.7 + a * .3})`; ctx.fillRect(0, 0, W, H); } }
    else if (kind === 'smoke') { ctx.save(); fog(ctx, W, -H * .1, H * 1.1, a * 1.4, t, 77, 160, 14, '150,150,155'); ctx.fillStyle = `rgba(10,10,12,${a * .6})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    else if (kind === 'blink') { // kelopak mata menutup (atas & bawah melengkung), ujungnya berkedip dua kali
      const e = ease(a), q = a > .85 ? 1 : e * (a > .55 && a < .7 ? .7 : 1), hh = H / 2 * q * 1.02; ctx.save(); ctx.fillStyle = '#050507';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, hh * 1.5); ctx.quadraticCurveTo(W / 2, hh * .5, 0, hh * 1.5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(W, H - hh * 1.5); ctx.quadraticCurveTo(W / 2, H - hh * .5, 0, H - hh * 1.5); ctx.closePath(); ctx.fill(); ctx.restore(); }
    else if (kind === 'tv') { // semut televisi + garis gulung
      const f = Math.floor(t * 24), n = 46, cw = W / n, chh = cw * 1.2; ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.3);
      for (let y = 0; y < H; y += chh) for (let x = 0; x < W; x += cw) { const v = Math.floor(hash(f * 7919 + x * 3 + y * 13) * 200); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, y, cw + 1, chh + 1); }
      ctx.fillStyle = 'rgba(0,0,0,.45)'; const ry = ((t * 1.7) % 1) * H; ctx.fillRect(0, ry, W, H * .08); ctx.restore(); }
    else if (kind === 'blood') { ctx.fillStyle = P.blood; const cover = ease(a); for (let k = 0; k < 18; k++) { const x = k / 18 * W, w = W / 18 + 4, L = H * cover * (.75 + hash(k) * .5); ctx.fillRect(x, 0, w, L); ctx.beginPath(); ctx.arc(x + w / 2, L, w * .5, 0, 7); ctx.fill(); } }
    else if (kind === 'glitch') { const q = buf(W, H); drawSceneAt(q, plan, otherIdx, t, W, H); setLook(sc.horror?.look ?? 'moon'); const f = Math.floor(t * 30); for (let k = 0; k < 10; k++) { if (hash(f * 3 + k) > a) continue; const y = hash(f + k * 7) * H, hh = 10 + hash(f * 5 + k) * 90; ctx.drawImage(bufC as any, 0, y, W, hh, (hash(k + f) - .5) * 60, y, W, hh); } ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * .25; ctx.drawImage(bufC as any, 12, 0); ctx.restore(); }
  };
  if (edgeOut < TR) mix(tr, 1 - edgeOut / TR, i + 1);
  if (edgeIn < TR) mix(ptr, 1 - edgeIn / TR, i - 1);
  // teks seram
  const font = fontOf(plan); const { titleEnd, outroStart } = horrorTimes(plan); let sub = true;
  const h = sc.horror ?? {};
  if (h.chapter && t - sc.start < chapterSpan(sc) && !(i === 0 && plan.title)) { drawChapter(ctx, W, H, h.chapter, h.chapterSub, h.chapterFx ?? 'blood', t - sc.start, chapterSpan(sc), font, i * 7 + 2); sub = t - sc.start > chapterSpan(sc) * (h.gap ? 1 : .7); }
  const wt = wordTime(sc); if (h.word && wt != null && t >= wt && t < wt + 1.4) drawWord(ctx, W, H, h.word, t - wt, 1.4, font, h.wordFx ?? 'blood', i * 3 + 1);
  if (plan.title && t < titleEnd) { drawTitle(ctx, W, H, plan.title, plan.hSub, t, titleEnd, font, 3); sub = false; }
  if (t >= outroStart) { drawOutro(ctx, W, H, plan.outro || 'Percaya atau tidak…', plan.title, t - outroStart, plan.duration - outroStart, font, 5); sub = false; }
  ctx.restore(); return sub;
}

// ------------------------------------------------------------------ SFX
export interface HCue { t: number; name: string; gain: number }
const OUTDOOR_AMB: Record<string, string> = { pantai: 'ocean', sungai: 'water', rel: 'wind', 'jalan-hutan': 'wind', alas: 'wind', kuburan: 'wind', 'makam-keramat': 'wind', beringin: 'wind', sawah: 'wind', 'rumah-angker': 'wind', kampung: 'wind', 'jalan-desa': 'wind', jembatan: 'water', 'kota-malam': 'hum', sekolah: 'wind' };
function vehSfx(id: string, at: number, add: (t: number, n: string, g?: number) => void) {
  if (['motor', 'ojek', 'mobil', 'taksi', 'angkot', 'pickup', 'truk', 'bus'].includes(id)) { add(at, 'motor', .45); if (id === 'truk' || id === 'bus') add(at + .6, 'horn', .3); }
  else if (id === 'ambulans') { add(at, 'motor', .4); add(at + .2, 'warning', .35); } else if (id === 'kereta') { add(at, 'rumble', .65); add(at + .4, 'horn', .4); }
  else if (id === 'pesawat') add(at, 'jet', .5); else if (id === 'delman') add(at, 'gallop', .5); else if (id === 'becak' || id === 'sepeda') add(at, 'tick', .25);
}
/** suara cerita pengantar tidur: kejutan keras diredam */
const SOFT: Record<string, number> = { sting: .35, boom: .35, hit: .3, thunder: .45, slam: .4, glitch: .4, riser: .5, laugh: .55, growl: .55, scream: .3, heartbeat: .6, whoosh: .6, 'whoosh-soft': .7, horn: .5, warning: .5 };
export function horrorCues(plan: PlanLike): HCue[] {
  const out: HCue[] = []; const add = (t: number, name: string, gain = .7) => { if (t >= 0 && t < plan.duration - .1) out.push({ t: +t.toFixed(2), name, gain: +(gain * (SOFT[name] ?? .8)).toFixed(3) }); };
  const { titleEnd, outroStart } = horrorTimes(plan);
  if (plan.title) { add(0, 'riser', .5); add(.55, 'sting', .85); add(Math.max(1.2, titleEnd - .5), 'whoosh', .5); }
  plan.scenes.forEach((sc, i) => { const h = sc.horror ?? {}; const s0 = sc.start, d = sc.end - sc.start; const set = h.set ?? 'kuburan';
    const amb = FX_ON(h, 'rain') ? 'rain' : SETS[set]?.amb ?? OUTDOOR_AMB[set] ?? (SETS[set]?.inside ? (set === 'kamar-mandi' ? 'drip' : 'hum') : 'wind'); for (let k = 0; k < d - .5; k += 3) add(s0 + .05 + k, amb, .3);
    if (i > 0) { const tr = plan.scenes[i - 1].horror?.trans ?? 'black'; add(s0 - .25, tr === 'glitch' || tr === 'tv' ? 'glitch' : tr === 'flash' ? 'thunder' : tr === 'blood' ? 'drip' : 'whoosh-soft', tr === 'flash' ? .7 : .45); }
    if (h.chapter) { add(s0 + .02, h.chapterFx === 'type' ? 'typing' : 'boom', .6); if (h.chapterFx === 'glitch') add(s0 + .05, 'glitch', .4); }
    const wt = wordTime(sc); if (h.word && wt != null) add(wt, 'hit', .7);
    if (h.scare != null) { add(h.scare - .02, 'sting', 1); add(h.scare, 'hit', .9); }
    if (FX_ON(h, 'lightning')) { const per = 4.2 + hash(i * 17 + 3) * 2; for (let tt = s0; tt < sc.end; tt += .1) { const p = (tt + hash(i * 17 + 4) * per) % per; if (p < .1) { add(tt, 'thunder', .8); tt += 1; } } }
    if (FX_ON(h, 'heartbeat')) for (let tt = s0 + .2; tt < sc.end - .3; tt += 1 / 1.15) add(tt, 'heartbeat', .6);
    if (FX_ON(h, 'whisper')) add(s0 + d * .3, 'whisper', .55);
    if (FX_ON(h, 'static')) add(s0 + .3, 'tv', .35);
    for (const c of h.cast ?? []) { const at = c.at ?? s0 + .25;
      if (c.veh) vehSfx(c.veh, at, add);
      if (['walk', 'run', 'chase'].includes(c.act ?? '') && isHuman(c.who)) add(at, 'steps', c.act === 'walk' ? .45 : .6);
      if (c.who === 'pocong' && c.act === 'hop') for (let k = 0; k < 4; k++) add(at + k * .62, 'drop', .3);
      if (c.act === 'laugh' && (c.who === 'kuntilanak' || c.who === 'tuyul' || c.who === 'wewe')) add(at + .2, 'laugh', .6);
      if (c.act === 'appear') add(at, 'bell', .5); if (c.act === 'vanish') add(at, 'whoosh-soft', .5);
      if (c.who === 'owl') add(at + .5, 'owl', .55); if (c.who === 'crow' || c.who === 'crows') add(at + .3, 'crow', .5); if (c.who === 'dog') add(at + .3, 'howl', .6); if (c.who === 'cat') add(at + .4, 'cat', .4);
      if (c.act === 'cower' || c.act === 'hide') add(at, 'breath', .5); if (c.act === 'scream') add(at, 'sting', .6); if (c.who === 'genderuwo') add(at + .3, 'growl', .55); }
    for (const p of h.props ?? []) { const at = p.at ?? s0 + .4;
      if (['open', 'creak', 'close'].includes(p.act ?? '') && ['pintu', 'lemari', 'peti', 'jendela', 'pagar-besi'].includes(p.id)) add(at, 'creak', .65);
      if (p.act === 'slam') { add(at, 'creak', .5); add(at + .66, 'slam', .85); } if (p.act === 'bang') for (let k = 0; k < d - .5; k += 1.2) add(at + k + .4, 'slam', .4);
      if (p.id === 'kursi-goyang' || (p.id === 'ayunan' && p.act !== 'still')) for (let k = 0; k < d - .5; k += 1.5) add(at + k, 'creak', .3);
      if (p.id === 'telepon' && p.act === 'ring') add(at, 'ring', .6); if (p.id === 'kotak-musik') add(at, 'musicbox', .55); if (p.id === 'tv' && p.act !== 'off') add(at, 'tv', .35); if (p.id === 'kentongan' && p.act === 'ring') add(at, 'knock', .6);
      if (p.act !== 'off') vehSfx(p.id, at, add); if (p.id === 'jam-berdiri' || p.id === 'jam-dinding') add(at, 'tick', .35); if (p.id === 'api' || p.id === 'api-unggun' || p.id === 'obor') add(at, 'sizzle', .3); if (p.id === 'tetes-darah') add(at, 'drip', .4); }
  });
  add(outroStart, 'boom', .7); add(outroStart + .2, 'whisper', .5);
  return out;
}
export { LOOKS, isGhost };
