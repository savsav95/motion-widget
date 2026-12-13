/**
 * Kesehatan — "organ beraksi": organ (jantung, paru, otak…) sebagai tokoh utama layar penuh, bertangan-kaki,
 * melakukan aksi sesuai kalimat (batuk di asap rokok, angkat barbel, berlari, tersumbat lemak, kehujanan gula,
 * tensi naik, tidur, minum air, makan sayur, menangkis virus, sembuh, kesakitan, stres, diperiksa dokter…).
 * Benda dari kalimat ikut berinteraksi: benda buruk melayang & menabrak organ, benda baik diserap/dipegang.
 */
import { Ctx, PL, LW, paint, stroke, E, R, Pp, Blob, dot, text, glow, clamp, ease, easeOut, lerp, hash, heartPath, shade } from './kit';
import { drawOrgan, drawSub, drawGerm, sparkle, ORGAN_LABEL, OState, beatAt, bpmOf } from './body';
import { PROPS, drawProp } from './props';

export const ORGAN_ACTS = ['pump', 'run', 'lift', 'cough', 'block', 'sugar', 'pressure', 'sleep', 'tired', 'drink', 'eat', 'shield', 'fight', 'stress', 'heal', 'hurt',
  'check', 'happy', 'meditate', 'dizzy', 'think', 'refuse', 'idle'] as const;
export type OrganAct = typeof ORGAN_ACTS[number];
/** hubungan dua organ dalam satu adegan: pass = mengirim zat (jantung → otak: darah), help = menolong/merawat, blame = menyalahkan,
 *  chain = kerusakan menular (tensi tinggi → ginjal rusak), team = bekerja sama/tos, talk = mengobrol */
export const ORGAN_RELS = ['pass', 'help', 'blame', 'chain', 'team', 'talk'] as const;
export interface HeroWith { id: string; act?: string; state?: OState; rel?: string; label?: string }
export interface HeroSpec { id: string; state?: OState; act?: string; sub?: string; label?: string; with?: HeroWith }
const CARRY: Record<string, string> = { heart: 'blood', vessel: 'blood', blood: 'blood', lungs: 'oxygen', intestine: 'nutrient', stomach: 'nutrient', pancreas: 'insulin', kidney: 'water', bladder: 'water', liver: 'medicine', bone: 'calcium', muscle: 'protein' };
interface PropL { id: string; act?: string }

const BAD = new Set(['smoke', 'vapor', 'tar', 'sugar', 'fat', 'salt', 'alcohol', 'toxin', 'caffeine', 'microplastic', 'virus', 'bacteria']);
const INK = '#3a2733', GLOVE = '#ffffff', SHOE = '#e0405a';
type P2 = [number, number];
interface Pose { hands: [P2, P2]; feet: [P2, P2]; dy: number; rot: number; sx: number; mood: string; sit?: boolean }

function poseFor(act: string, t: number, lt: number, s: number, seed: number): Pose {
  const sw = Math.sin(t * 2.2 + seed), sh = (n: number) => s * n;
  const base: Pose = { hands: [[-sh(1.25), sh(.35) + sw * sh(.03)], [sh(1.25), sh(.35) - sw * sh(.03)]], feet: [[-sh(.38), sh(1.55)], [sh(.38), sh(1.55)]], dy: Math.sin(t * 2) * sh(.02), rot: 0, sx: 1, mood: 'happy' };
  switch (act) {
    case 'pump': { const f = (Math.sin(t * 5) + 1) / 2; return { ...base, hands: [[-sh(1.1), -sh(.2) - f * sh(.25)], [sh(1.1), -sh(.2) - f * sh(.25)]], mood: 'proud' }; }
    case 'run': { const p = t * 9; return { ...base, hands: [[-sh(1.05) + Math.sin(p) * sh(.25), sh(.2)], [sh(1.05) - Math.sin(p) * sh(.25), sh(.2)]], feet: [[-sh(.3) + Math.sin(p) * sh(.4), sh(1.5) - Math.max(0, Math.cos(p)) * sh(.2)], [sh(.3) - Math.sin(p) * sh(.4), sh(1.5) - Math.max(0, -Math.cos(p)) * sh(.2)]], dy: -Math.abs(Math.sin(p)) * sh(.08), rot: .08, mood: 'happy' }; }
    case 'lift': { const u = (Math.sin(t * 2.6) + 1) / 2; const y = lerp(-sh(.25), -sh(1.35), ease(u)); return { ...base, hands: [[-sh(.95), y], [sh(.95), y]], feet: [[-sh(.55), sh(1.55)], [sh(.55), sh(1.55)]], mood: u > .6 ? 'proud' : 'tired' }; }
    case 'cough': { const c = Math.max(0, Math.sin(t * 7)) ** 3; return { ...base, hands: [[-sh(.55), sh(.1)], [sh(1.25), sh(.4)]], dy: c * sh(.05), rot: -c * .06, mood: 'sick' }; }
    case 'block': return { ...base, hands: [[-sh(1.25), sh(1.0)], [sh(1.25), sh(1.0)]], feet: [[-sh(.55), sh(1.55)], [sh(.55), sh(1.55)]], dy: Math.sin(t * 9) * sh(.01), mood: 'worried' };
    case 'sugar': return { ...base, hands: [[-sh(.9), -sh(.85)], [sh(.9), -sh(.85)]], mood: 'worried' };
    case 'pressure': return { ...base, hands: [[-sh(.65), -sh(.55)], [sh(.65), -sh(.55)]], mood: 'worried', sx: 1 + .05 * Math.sin(t * 8) };
    case 'sleep': return { ...base, hands: [[-sh(1.0), sh(.3)], [sh(.2), sh(.5)]], feet: [[sh(1.2), sh(.25)], [sh(1.35), sh(.45)]], dy: sh(.1), rot: -Math.PI / 2 * .92, mood: 'happy-closed', sit: true };
    case 'tired': return { ...base, hands: [[-sh(1.05), sh(.85)], [sh(1.05), sh(.85)]], dy: sh(.12), rot: .05, mood: 'tired' };
    case 'drink': return { ...base, hands: [[-sh(1.2), sh(.45)], [sh(.45), sh(.1)]], mood: 'happy' };
    case 'eat': { const b = Math.max(0, Math.sin(t * 4)); return { ...base, hands: [[-sh(1.2), sh(.45)], [sh(.4) + b * sh(.1), sh(.15) - b * sh(.05)]], mood: 'happy' }; }
    case 'shield': return { ...base, hands: [[-sh(1.25), -sh(.1)], [sh(1.2), sh(.35)]], feet: [[-sh(.6), sh(1.55)], [sh(.4), sh(1.55)]], mood: 'proud' };
    case 'fight': { const p = Math.max(0, Math.sin(t * 8)); const q = Math.max(0, Math.sin(t * 8 + Math.PI)); return { ...base, hands: [[-sh(1.0) - q * sh(.55), -sh(.15)], [sh(1.0) + p * sh(.55), -sh(.15)]], feet: [[-sh(.55), sh(1.55)], [sh(.55), sh(1.55)]], mood: 'angry' }; }
    case 'stress': return { ...base, hands: [[-sh(.75), -sh(.75)], [sh(.75), -sh(.75)]], dy: Math.sin(t * 25) * sh(.012), mood: 'worried' };
    case 'heal': return { ...base, hands: [[-sh(1.2), -sh(.6)], [sh(1.2), -sh(.6)]], mood: 'happy' };
    case 'hurt': return { ...base, hands: [[-sh(.45), sh(.15)], [sh(.35), -sh(.15)]], dy: sh(.06), rot: .07, mood: 'sick' };
    case 'check': return { ...base, hands: [[-sh(1.2), sh(.45)], [sh(1.0), -sh(.15)]], mood: 'worried' };
    case 'happy': { const h = Math.abs(Math.sin(t * 5)); return { ...base, hands: [[-sh(1.15), -sh(.9) - h * sh(.15)], [sh(1.15), -sh(.9) - h * sh(.15)]], dy: -h * sh(.12), mood: 'happy' }; }
    case 'meditate': return { ...base, hands: [[-sh(1.05), sh(.7)], [sh(1.05), sh(.7)]], feet: [[-sh(.6), sh(1.05)], [sh(.6), sh(1.05)]], dy: Math.sin(t * 1.4) * sh(.06) - sh(.08), mood: 'happy-closed', sit: true };
    case 'dizzy': return { ...base, hands: [[-sh(1.2), sh(.2) + Math.sin(t * 3) * sh(.2)], [sh(1.2), sh(.2) - Math.sin(t * 3) * sh(.2)]], rot: Math.sin(t * 2.4) * .14, mood: 'sick' };
    case 'think': return { ...base, hands: [[-sh(1.2), sh(.45)], [sh(.35), sh(.55)]], mood: 'worried' };
    case 'refuse': return { ...base, hands: [[-sh(1.2), sh(.45)], [sh(1.55), -sh(.05)]], feet: [[-sh(.5), sh(1.55)], [sh(.45), sh(1.55)]], rot: -.06, mood: 'angry' };
    default: return base;
  }
}

/** lengan karet bersarung tangan / kaki bersepatu */
function arm(g: Ctx, sx: number, sy: number, hx: number, hy: number, s: number, glove = GLOVE, big = 1) {
  const mx = (sx + hx) / 2 + (hy - sy) * .18, my = (sy + hy) / 2 - (hx - sx) * .12 + s * .1;
  stroke(g, q => { q.beginPath(); q.moveTo(sx, sy); q.quadraticCurveTo(mx, my, hx, hy); }, INK, s * .1);
  paint(g, E(hx, hy, s * .14 * big, s * .13 * big), glove, { lw: .8 }); paint(g, E(hx + (hx > sx ? 1 : -1) * s * .06 * big, hy - s * .1 * big, s * .06 * big, s * .05 * big), glove, { lw: .6 });
}
function leg(g: Ctx, hx: number, hy: number, fx: number, fy: number, s: number) {
  stroke(g, q => { q.beginPath(); q.moveTo(hx, hy); q.quadraticCurveTo((hx + fx) / 2 + (fx > 0 ? s * .05 : -s * .05), (hy + fy) / 2, fx, fy); }, INK, s * .1);
  paint(g, q => { q.beginPath(); q.ellipse(fx + (fx >= 0 ? s * .08 : -s * .08), fy + s * .03, s * .2, s * .1, 0, Math.PI, 0); q.lineTo(fx + (fx >= 0 ? s * .28 : -s * .28), fy + s * .08); q.lineTo(fx - (fx >= 0 ? s * .12 : -s * .12), fy + s * .08); q.closePath(); }, SHOE, { lw: .8 });
  paint(g, R(fx - s * .14 + (fx >= 0 ? s * .02 : -s * .02), fy + s * .06, s * .32, s * .05, s * .02), '#ffffff', { lw: .5 });
}

function bg(g: Ctx, W: number, H: number, t: number, act: string, U: number) {
  const night = act === 'sleep'; const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, night ? '#2a2f5a' : act === 'stress' || act === 'hurt' ? '#ffd9d9' : act === 'heal' || act === 'happy' ? '#dff7ea' : '#ffe9ef'); gr.addColorStop(1, night ? '#454a80' : act === 'heal' || act === 'happy' ? '#c4f0d8' : '#ffd3de');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // sel darah melayang di kejauhan
  for (let i = 0; i < 18; i++) { const x = ((hash(i) * W + t * U * (.02 + hash(i + 7) * .05)) % (W + 80)) - 40, y = hash(i + 3) * H, r = U * (.012 + hash(i + 5) * .02);
    g.save(); g.globalAlpha = night ? .15 : .25; paint(g, E(x, y, r, r * .7, hash(i) * 3), night ? '#8a90d0' : '#ff8fa3', { noStroke: true }); paint(g, E(x, y, r * .45, r * .3, hash(i) * 3), night ? '#6a70b0' : '#ff6f8a', { noStroke: true }); g.restore(); }
  // pembuluh besar di latar
  g.save(); g.globalAlpha = night ? .12 : .22; for (const sd of [-1, 1]) stroke(g, q => { q.beginPath(); q.moveTo(W / 2 + sd * W * .62, -H * .05); q.bezierCurveTo(W / 2 + sd * W * .2, H * .3, W / 2 + sd * W * .65, H * .6, W / 2 + sd * W * .3, H * 1.05); }, sd < 0 ? '#ff5a7a' : '#5a8cff', U * .06); g.restore();
  // lantai panggung
  g.save(); g.globalAlpha = .5; paint(g, E(W / 2, H * (H > W ? .74 : .86), U * .5, U * .06), night ? 'rgba(0,0,0,.25)' : 'rgba(180,60,90,.14)', { noStroke: true }); g.restore();
}

/** adegan organ beraksi; kembalikan titik organ (untuk label) */
const isAct = (a?: string) => (ORGAN_ACTS as readonly string[]).includes(a ?? '');
const stOf = (act: string): OState => act === 'heal' ? 'heal' : act === 'hurt' ? 'damage' : act === 'cough' ? 'smoke' : act === 'block' ? 'block' : act === 'sugar' ? 'sugar' : act === 'pump' || act === 'lift' || act === 'run' ? 'strong' : act === 'pressure' ? 'strain' : 'normal';
export function drawHero(g: Ctx, o: HeroSpec, props: PropL[], t: number, lt: number, dur: number, W: number, H: number, si: number) {
  const U = Math.min(W, H), vert = H > W; const act = isAct(o.act) ? o.act! : 'idle';
  if (o.with && o.with.id) return drawPair(g, o, props, t, lt, dur, W, H, si, act);
  bg(g, W, H, t, act, U);
  const s = U * (vert ? .2 : .19), cx = W / 2, cy = H * (vert ? .44 : .44);
  const ent = easeOut(clamp(lt / .5)); // masuk: membesar memantul
  g.save(); g.translate(cx, cy + poseFor(act, t, lt, s, si).dy); g.scale(.6 + .4 * ent, .6 + .4 * ent);
  const st = figure(g, o, act, props, t, lt, dur, W, H, si, s, U);
  g.restore();
  // label & EKG
  const lab = o.label ?? ORGAN_LABEL[o.id]; if (lab) text(g, lab, cx, cy - s * (vert ? 2.6 : 2.25), U * .05, PL.text, 'center');
  return { bpm: o.id === 'heart' ? bpmOf('heart', act === 'run' || act === 'lift' || act === 'pressure' || act === 'stress' ? 'strain' : act === 'sleep' || act === 'meditate' ? 'heal' : st, k0(lt, dur)) : 0, alarm: act === 'hurt' && k0(lt, dur) > .7, beat: beatAt };
}
const k0 = (lt: number, dur: number) => ease(clamp((lt - .3) / Math.max(1.2, dur * .6)));

/** satu organ bertangan-kaki di titik asal (sudah di-translate); reach = tangan sisi itu diarahkan ke titik lokal */
function figure(g: Ctx, o: HeroSpec, act: string, props: PropL[], t: number, lt: number, dur: number, W: number, H: number, si: number, s: number, U: number, reach?: { side: number; x: number; y: number }[], st0?: OState, duo = false): OState {
  const k = k0(lt, dur);
  const P = poseFor(act, t, lt, s, si); const pairs = o.id === 'lungs' || o.id === 'kidney';
  for (const r of reach ?? []) P.hands[r.side > 0 ? 1 : 0] = [r.x, r.y];
  // ---- di belakang tokoh
  if (act === 'sleep') { paint(g, R(-s * 2.2, s * .55, s * 4.4, s * .5, s * .15), '#ffffff'); paint(g, R(-s * 2.2, s * 1.0, s * 4.4, s * .35, s * .08), '#c8904a'); paint(g, R(-s * 2.3, s * .2, s * .9, s * .5, s * .2), '#ffffff'); }
  if (act === 'run') { for (let i = 0; i < 8; i++) { const x = ((i * s * .9 - t * s * 3.2) % (s * 7.2)) + s * 3.6; stroke(g, q => { q.beginPath(); q.moveTo(x, s * 1.72); q.lineTo(x + s * .35, s * 1.72); }, 'rgba(120,60,80,.35)', s * .05); }
    for (let i = 0; i < 3; i++) { const p = (t * 2 + i / 3) % 1; stroke(g, q => { q.beginPath(); q.moveTo(-s * 1.3 - p * s, -s * .2 + i * s * .35); q.lineTo(-s * 1.8 - p * s, -s * .2 + i * s * .35); }, 'rgba(120,60,80,.3)', s * .04, 1 - p); } }
  if (act === 'meditate') glow(g, 0, 0, s * 2.4, '160,230,255', .35 + .1 * Math.sin(t * 1.4));
  if (act === 'heal' || act === 'happy') glow(g, 0, 0, s * 2.2, '120,255,170', .3);
  if (act === 'hurt' || act === 'pressure') { const p = (t * 1.3) % 1; stroke(g, E(0, 0, s * (1.2 + p * .7), s * (1.2 + p * .7)), PL.bad, LW * 1.5 * (1 - p), 1 - p); }
  // ---- tubuh: diputar (tidur/miring)
  g.save(); g.rotate(P.rot + (act === 'sleep' ? 0 : 0)); g.scale(P.sx, 1 / P.sx);
  const hipY = s * .75; const sh: [P2, P2] = pairs ? [[-s * 1.0, -s * .05], [s * 1.0, -s * .05]] : [[-s * .78, s * .05], [s * .78, s * .05]];
  if (!P.sit || act === 'meditate') for (let i = 0; i < 2; i++) leg(g, (i ? 1 : -1) * s * .3, hipY, P.feet[i][0], P.feet[i][1] - (act === 'meditate' ? 0 : 0), s);
  else if (act === 'sleep') for (let i = 0; i < 2; i++) leg(g, s * .5, (i ? 1 : -1) * s * .2, P.feet[i][0], P.feet[i][1], s);
  // lengan belakang (kiri) bila memegang pipa/barbel tetap di depan
  const st: OState = st0 ?? o.state ?? stOf(act);
  drawOrgan(g, o.id, 0, 0, s, { t, state: st, k, face: true, hi: false, seed: si, mood: P.mood });
  if (act === 'heal') { g.save(); g.rotate(-.5); paint(g, R(-s * .45, -s * .12, s * .9, s * .24, s * .08), '#f0c89a'); paint(g, R(-s * .14, -s * .1, s * .28, s * .2, s * .04), '#e0b080', { lw: .5 }); g.restore(); }
  if (act === 'hurt' && k > .3) { stroke(g, q => { q.beginPath(); q.moveTo(-s * .1, -s * .55); q.lineTo(s * .05, -s * .25); q.lineTo(-s * .08, 0); q.lineTo(s * .1, s * .3); }, '#2a0a0a', s * .05, k); }
  for (let i = 0; i < 2; i++) arm(g, sh[i][0], sh[i][1], P.hands[i][0], P.hands[i][1], s, act === 'fight' ? '#e0303a' : GLOVE, act === 'fight' ? 1.5 : 1);
  g.restore();
  // ---- di depan / di tangan
  const [hl, hr] = P.hands;
  if (act === 'lift') { const y = hl[1]; stroke(g, q => { q.beginPath(); q.moveTo(-s * 1.55, y); q.lineTo(s * 1.55, y); }, '#5a6470', s * .08); for (const sd of [-1, 1]) { paint(g, R(sd * s * 1.45 - s * .13, y - s * .38, s * .26, s * .76, s * .06), '#3a4250'); paint(g, R(sd * s * 1.7 - s * .09, y - s * .27, s * .18, s * .54, s * .05), '#4a5260'); } }
  if (act === 'block') { const y = hl[1]; paint(g, R(-s * 1.7, y - s * .22, s * 3.4, s * .44, s * .2), '#c02a40'); paint(g, R(-s * 1.7, y - s * .15, s * 3.4, s * .3, s * .14), '#ff6a80', { lw: .5 });
    for (let i = 0; i < 9; i++) { const gx = -s * 1.5 + i * s * .37, grow = clamp(k * 1.6 - i * .06); dot(g, gx, y - s * .1 + (i % 2) * s * .2, s * .1 * grow, '#f2c94c'); }
    for (let i = 0; i < 4; i++) { const p = ((t * (.9 - k * .6) + i / 4) % 1); dot(g, lerp(-s * 1.6, s * 1.6, p), y, s * .06, '#e0203a'); } }
  if (act === 'sugar' || (act !== 'eat' && props.some(p => p.id === 'gula'))) { const n = Math.floor(6 + k * 10); for (let i = 0; i < n; i++) { const p = ((lt * .55 + hash(i + si) ) % 1); const x = (hash(i * 3) - .5) * s * 3.4, y = lerp(-H * .5, s * 1.4 - (i % 4) * s * .12, Math.min(1, p * 1.25));
      paint(g, R(x - s * .08, y - s * .08, s * .16, s * .16, s * .02), '#ffffff', { lw: .6 }); } }
  if (act === 'pressure') { const gx = duo ? -s * 1.2 : s * 1.9, gy = duo ? -s * 1.55 : -s * .9, rr = s * .55; paint(g, E(gx, gy, rr, rr), '#ffffff'); for (let i = 0; i <= 6; i++) { const a = Math.PI * (1 + i / 6); stroke(g, q => { q.beginPath(); q.moveTo(gx + Math.cos(a) * rr * .8, gy + Math.sin(a) * rr * .8); q.lineTo(gx + Math.cos(a) * rr * .95, gy + Math.sin(a) * rr * .95); }, i >= 4 ? PL.bad : INK, s * .04); }
    paint(g, q => { q.beginPath(); q.arc(gx, gy, rr * .9, Math.PI * 1.66, Math.PI * 2); q.arc(gx, gy, rr * .7, Math.PI * 2, Math.PI * 1.66, true); q.closePath(); }, PL.bad, { noStroke: true, a: .4 });
    const a = Math.PI * (1.1 + .85 * ease(k) + Math.sin(t * 9) * .02); stroke(g, q => { q.beginPath(); q.moveTo(gx, gy); q.lineTo(gx + Math.cos(a) * rr * .75, gy + Math.sin(a) * rr * .75); }, PL.bad, s * .06); dot(g, gx, gy, s * .07, INK);
    if (props.some(p => p.id === 'garam')) { g.save(); g.translate(-s * 1.2, -s * 1.9); g.rotate(2.6); drawProp(g, 'garam', 0, 0, s * .7, { t }); g.restore(); for (let i = 0; i < 10; i++) { const p = ((t * 1.2 + i / 10) % 1); dot(g, -s * 1.0 + (hash(i) - .5) * s * .2, -s * 1.6 + p * s * 1.3, s * .025, '#ffffff', 1 - p); } } }
  if (act === 'drink') { g.save(); g.translate(hr[0], hr[1] + s * .25); drawProp(g, props.find(p => PROPS[p.id]?.sub === 'water')?.id ?? 'air-putih', 0, 0, s * .75, { t }); g.restore(); stroke(g, q => { q.beginPath(); q.moveTo(hr[0], hr[1] - s * .3); q.quadraticCurveTo(hr[0] - s * .15, -s * .1, s * .05, s * .22); }, '#5cc8ff', s * .04); }
  if (act === 'eat') { const id = props.find(p => PROPS[p.id] && !BAD.has(PROPS[p.id].sub ?? ''))?.id ?? 'apel'; g.save(); g.translate(hr[0], hr[1] + s * .3); drawProp(g, id, 0, 0, s * .7, { t }); g.restore(); if (Math.sin(t * 4) > .8) for (let i = 0; i < 3; i++) sparkle(g, hr[0] + (i - 1) * s * .2, hr[1] - s * .5, s * .06, '#ffd23f'); }
  if (act === 'shield' || act === 'fight') { if (act === 'shield') { g.save(); g.translate(hl[0] - s * .1, hl[1]); paint(g, q => { q.beginPath(); q.moveTo(0, -s * .7); q.quadraticCurveTo(-s * .55, -s * .6, -s * .55, -s * .2); q.quadraticCurveTo(-s * .5, s * .45, 0, s * .7); q.quadraticCurveTo(s * .5, s * .45, s * .55, -s * .2); q.quadraticCurveTo(s * .55, -s * .6, 0, -s * .7); q.closePath(); }, '#4f7cff'); paint(g, q => heartPath(q, 0, -s * .05, s * .3), '#ffffff', { lw: .6 }); g.restore(); }
    for (let i = 0; i < 6; i++) { const ph = (lt * .5 + i / 6) % 1; const side = act === 'shield' ? -1 : (i % 2 ? 1 : -1); const x = side * lerp(W * .55, s * 1.75, ease(Math.min(1, ph * 1.6))), y = (hash(i) - .5) * s * 2.2; const hit = ph > .62;
      if (hit) { const q = (ph - .62) / .38; if (act === 'fight') { for (let j = 0; j < 5; j++) dot(g, x + Math.cos(j * 1.3) * s * .3 * q, y + Math.sin(j * 1.3) * s * .3 * q, s * .05 * (1 - q), '#7ab840'); } else drawGerm(g, 'virus', x - side * q * s * 1.4, y - q * s * .6, s * .18 * (1 - q * .5), t + i); }
      else drawGerm(g, i % 2 ? 'virus' : 'bacteria', x, y, s * .2, t + i); } }
  if (act === 'cough') { for (let i = 0; i < 9; i++) { const p = (lt * .25 + i / 9) % 1; const a = i * 2.1; g.save(); g.globalAlpha = .45 * (1 - p); paint(g, E(Math.cos(a) * s * (1 + p * 1.3), Math.sin(a) * s * (.8 + p) - p * s * .6, s * (.35 + p * .4), s * (.25 + p * .3)), '#8a8890', { noStroke: true }); g.restore(); }
    if (Math.sin(t * 7) > .6) text(g, 'uhuk!', s * 1.2, -s * 1.1, s * .3, INK, 'center'); }
  if (act === 'stress') { paint(g, Blob([-s * 1.1, -s * 1.75, -s * .9, -s * 2.15, -s * .3, -s * 2.35, s * .4, -s * 2.3, s * 1.0, -s * 2.0, s * 1.1, -s * 1.7]), '#6a7088'); for (let i = 0; i < 6; i++) { const p = (t * 1.6 + i / 6) % 1; stroke(g, q => { q.beginPath(); q.moveTo(-s * .8 + i * s * .32, -s * 1.7 + p * s * .6); q.lineTo(-s * .85 + i * s * .32, -s * 1.55 + p * s * .6); }, '#8fd0ff', s * .04, 1 - p); }
    if ((t * 1.3) % 1 < .12) paint(g, Pp([s * .1, -s * 1.75, -s * .15, -s * 1.3, s * .05, -s * 1.3, -s * .1, -s * .95, s * .35, -s * 1.45, s * .12, -s * 1.45, s * .3, -s * 1.75]), '#ffd23f'); }
  if (act === 'tired') { const bx = 0, by = -s * 1.6; paint(g, R(bx - s * .35, by - s * .16, s * .7, s * .32, s * .05), '#ffffff'); paint(g, R(bx + s * .35, by - s * .07, s * .06, s * .14, 2), '#ffffff'); paint(g, R(bx - s * .3, by - s * .11, s * .14 * (1 - .5 * Math.abs(Math.sin(t * 2))), s * .22, 2), PL.bad, { noStroke: true }); }
  if (act === 'sleep') { paint(g, R(-s * 1.9, s * .05, s * 3.6, s * .6, s * .2), '#8fb0ff', { lw: .8 }); for (let i = 0; i < 3; i++) { const p = (t * .6 + i / 3) % 1; text(g, 'Z', s * .6 + p * s * .8, -s * .6 - p * s * 1.2, s * (.25 + p * .2), '#ffffff', 'center'); } }
  if (act === 'dizzy') for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.57; sparkle(g, Math.cos(a) * s * .8, -s * 1.15 + Math.sin(a) * s * .2, s * .12, '#ffd23f'); }
  if (act === 'think') text(g, '?', s * .9, -s * 1.3 + Math.sin(t * 3) * s * .05, s * .7, INK, 'center');
  if (act === 'check') { const ex = s * 1.0 + Math.sin(t * 1.5) * s * .1, ey = -s * .1; stroke(g, q => { q.beginPath(); q.moveTo(W * .6, -s * 1.6); q.bezierCurveTo(s * 2.5, -s * 1.7, s * 2.2, ey, ex + s * .15, ey); }, '#3f4a5c', s * .06); paint(g, E(ex, ey, s * .16, s * .16), '#c0c8d0'); paint(g, E(ex, ey, s * .1, s * .1), '#7a8490', { lw: .5 });
    paint(g, R(W * .45, -s * 1.85, s * 1.2, s * .5, s * .2), '#ffffff'); paint(g, E(W * .45, -s * 1.6, s * .2, s * .17), '#f7cfb0'); }
  if (act === 'happy') for (let i = 0; i < 10; i++) { const p = (t * .5 + hash(i)) % 1; paint(g, q => heartPath(q, (hash(i * 7) - .5) * W * .8, -H * .45 + p * H * .9, s * .12), i % 2 ? '#ff6f91' : '#ffd23f', { lw: .5, a: 1 - p * .5 }); }
  if (act === 'pump' && o.id === 'heart') for (let i = 0; i < 8; i++) { const p = (t * .8 + i / 8) % 1; const side = i % 2 ? 1 : -1; dot(g, side * lerp(s * .3, W * .55, p), -s * .8 - Math.sin(p * 3) * s * .4, s * .07, side < 0 ? '#e0203a' : '#5a8cff', 1 - p * .5); }
  // ---- benda dari kalimat: buruk menabrak organ, baik diserap, dicoret = ditolak
  const used = new Set<string>(); if (act === 'eat' || act === 'drink') used.add('*held');
  props.filter(p => PROPS[p.id] && !(act === 'pressure' && p.id === 'garam') && !(act === 'sugar' && p.id === 'gula')).slice(0, 3).forEach((p, i) => {
    const d = PROPS[p.id]; const bad = BAD.has(d.sub ?? '') || p.act === 'cross'; const side = i % 2 ? 1 : -1; const ps = s * (d.tag === 'floor' || d.w ? .9 : .7);
    if (act === 'refuse' || p.act === 'cross') { const x = side > 0 ? s * 2.1 : -s * 2.1, y = s * .9; drawProp(g, p.id, x, y + ps * .45, ps, { t }); const c = ease(clamp((lt - .6) / .4)); stroke(g, q => { q.beginPath(); q.moveTo(x - ps * .45 * c, y - ps * .6 * c); q.lineTo(x + ps * .45 * c, y + ps * .3 * c); q.moveTo(x + ps * .45 * c, y - ps * .6 * c); q.lineTo(x - ps * .45 * c, y + ps * .3 * c); }, PL.bad, s * .1); return; }
    if ((act === 'eat' || act === 'drink') && !bad) return;
    const cyc = 2.6, ph = ((lt + i * .9) % cyc) / cyc; const x0 = side * W * .6, y0 = -s * 1.2 + i * s * .8; const tx = side * s * (bad ? .7 : .4), ty = -s * .1 + i * s * .2;
    const u = clamp(ph / .55); const x = lerp(x0, tx, easeOut(u)), y = lerp(y0, ty, easeOut(u)) - Math.sin(u * Math.PI) * s * .4;
    if (u < 1) { g.save(); g.translate(x, y); g.rotate(Math.sin(t * 3 + i) * .2); drawProp(g, p.id, 0, ps * .45, ps, { t }); g.restore(); }
    else { const q = (ph - .55) / .45; if (bad) { g.save(); g.globalAlpha *= 1 - q; g.translate(tx + side * q * s * 1.2, ty - q * s * .8); g.rotate(side * q * 3); drawProp(g, p.id, 0, ps * .45, ps * (1 - q * .4), { t }); g.restore(); if (q < .25) { const sub = d.sub ?? 'toxin'; for (let j = 0; j < 6; j++) drawSub(g, sub, tx + Math.cos(j) * s * .35 * (1 + q * 3), ty + Math.sin(j) * s * .35 * (1 + q * 3), U * .025, t, 1 - q * 4, j); } }
      else for (let j = 0; j < 5; j++) sparkle(g, tx + Math.cos(j * 1.25 + q * 3) * s * .5 * (1 + q), ty + Math.sin(j * 1.25 + q * 3) * s * .5 * (1 + q), s * .08 * (1 - q), '#ffd23f'); }
  });
  if (o.sub && BAD.has(o.sub) && !['cough', 'block', 'sugar'].includes(act)) for (let i = 0; i < 10; i++) { const p = ((lt * .4 + i / 10) % 1); const a = i * 2.4; drawSub(g, o.sub, lerp(-W * .55, Math.cos(a) * s * .4, easeOut(p)), lerp(Math.sin(a) * H * .25, Math.sin(a) * s * .3, easeOut(p)), U * .026, t, p < .85 ? 1 : (1 - p) / .15, i); }
  return st;
}

/** gelembung bicara kecil */
function bubble(g: Ctx, x: number, y: number, w: number, h: number, tail: number, fill: string, draw: (q: Ctx) => void) {
  paint(g, q => { q.beginPath(); q.roundRect(x - w / 2, y - h / 2, w, h, h * .45); q.moveTo(x + tail * w * .1, y + h * .4); q.lineTo(x + tail * w * .32, y + h * .95); q.lineTo(x + tail * w * .3, y + h * .4); q.closePath(); }, fill, { lw: .8 });
  draw(g);
}

/** dua organ beraksi bersama: A (kiri) dan B (kanan) saling berinteraksi sesuai rel */
function drawPair(g: Ctx, o: HeroSpec, props: PropL[], t: number, lt: number, dur: number, W: number, H: number, si: number, actA: string) {
  const U = Math.min(W, H), vert = H > W; const w = o.with!; const rel = (ORGAN_RELS as readonly string[]).includes(w.rel ?? '') ? w.rel! : 'talk';
  const k = k0(lt, dur), turn = clamp((k - .45) / .2);
  // aksi default tiap organ per hubungan
  let actB = isAct(w.act) ? w.act! : rel === 'pass' ? 'happy' : rel === 'help' ? 'idle' : rel === 'blame' ? 'stress' : rel === 'chain' ? (turn > 0 ? 'hurt' : 'idle') : rel === 'team' ? 'happy' : 'idle';
  if (rel === 'chain' && !isAct(w.act)) actB = turn > 0 ? 'hurt' : 'think';
  if (rel === 'team' && !isAct(o.act)) actA = 'happy';
  bg(g, W, H, t, actA === 'sleep' && actB === 'sleep' ? 'sleep' : rel === 'chain' || rel === 'blame' ? 'stress' : rel === 'team' || rel === 'help' ? 'happy' : actA, U);
  const s = U * (vert ? .14 : .155), gap = vert ? W * .23 : Math.min(W * .19, s * 2.9), cy = H * (vert ? .45 : .47);
  const ax = W / 2 - gap, bx = W / 2 + gap; const d = (bx - ax);
  const entA = easeOut(clamp(lt / .5)), entB = easeOut(clamp((lt - .25) / .5));
  // titik tangan lokal menuju pasangan (lokal = s satuan sebelum skala masuk)
  const five = rel === 'team' ? Math.abs(Math.sin(lt * Math.PI / 1.4)) : 0;
  const reachA = rel === 'pass' || rel === 'blame' || rel === 'talk' ? [{ side: 1, x: s * 1.45, y: rel === 'blame' ? -s * .35 : s * .05 }] : rel === 'team' ? [{ side: 1, x: d / 2 - s * .15 * five, y: -s * 1.05 }] : [];
  const reachB = rel === 'pass' ? [{ side: -1, x: -s * 1.4, y: s * .15 }] : rel === 'help' ? [{ side: -1, x: -(d - s * .75), y: -s * .45 }] : rel === 'team' ? [{ side: -1, x: -(d / 2 - s * .15 * five), y: -s * 1.05 }] : [];
  const stB: OState | undefined = w.state ?? (rel === 'chain' ? (turn > 0 ? 'damage' : 'normal') : undefined);
  const stA: OState | undefined = rel === 'help' && !o.state ? (k > .7 ? 'heal' : stOf(actA)) : undefined;
  const aA = rel === 'help' && k > .7 && !isAct(o.act) ? 'heal' : actA;
  const PA = poseFor(aA, t, lt, s, si), PB = poseFor(actB, t, lt, s, si + 3);
  g.save(); g.translate(ax, cy + PA.dy); g.scale(.6 + .4 * entA, .6 + .4 * entA); const sa = figure(g, o, aA, props.slice(0, 2), t, lt, dur, W, H, si, s, U, reachA, stA, true); g.restore();
  g.save(); g.translate(bx, cy + PB.dy); g.scale(.6 + .4 * entB, .6 + .4 * entB); const sb = figure(g, { id: w.id, label: w.label }, actB, [], t + .7, lt, dur, W, H, si + 3, s, U, reachB, stB, true); g.restore();
  // ---- interaksi di antara keduanya
  if (rel === 'pass') { const sub = CARRY[o.id] ?? o.sub ?? 'oxygen'; const x0 = ax + s * 1.45, x1 = bx - s * 1.4;
    for (let i = 0; i < 5; i++) { const p = (lt * .7 + i / 5) % 1; if (lt < .6) break; const x = lerp(x0, x1, p), y = cy - Math.sin(p * Math.PI) * s * .9; drawSub(g, sub, x, y, U * .03, t, p < .85 ? 1 : (1 - p) / .15, i); }
    stroke(g, q => { q.beginPath(); q.moveTo(x0, cy); q.quadraticCurveTo((x0 + x1) / 2, cy - s * 1.8, x1, cy); }, 'rgba(255,255,255,.55)', s * .05); }
  if (rel === 'help') { for (let i = 0; i < 6; i++) { const p = (lt * .8 + i / 6) % 1; const x = lerp(bx - s * .8, ax + s * .3, p), y = cy - s * .5 - Math.sin(p * Math.PI) * s * .5; g.save(); g.globalAlpha *= 1 - p * .6; paint(g, Pp([x - s * .05, y - s * .15, x + s * .05, y - s * .15, x + s * .05, y - s * .05, x + s * .15, y - s * .05, x + s * .15, y + s * .05, x + s * .05, y + s * .05, x + s * .05, y + s * .15, x - s * .05, y + s * .15, x - s * .05, y + s * .05, x - s * .15, y + s * .05, x - s * .15, y - s * .05, x - s * .05, y - s * .05]), '#7be0a0', { lw: .5 }); g.restore(); }
    if (k > .7) for (let j = 0; j < 4; j++) sparkle(g, ax + Math.cos(t * 2 + j * 1.6) * s * 1.1, cy - s * .2 + Math.sin(t * 2 + j * 1.6) * s * .9, s * .1, '#ffd23f'); }
  if (rel === 'blame') { const by = cy - s * 1.75; if (lt > .5) bubble(g, ax + s * .3, by, s * 1.2, s * .65, 1, '#ffffff', q => { text(q, '!!', ax + s * .3, by + s * .1, s * .42, PL.bad, 'center'); });
    for (let i = 0; i < 3; i++) { const p = (t * 1.5 + i / 3) % 1; stroke(g, q => { q.beginPath(); q.moveTo(ax + s * 1.6 + p * s * .4, cy - s * .35 - s * .2 + i * s * .2); q.lineTo(ax + s * 1.85 + p * s * .4, cy - s * .35 - s * .2 + i * s * .2); }, PL.bad, s * .05, 1 - p); }
    if (lt > 1) for (let j = 0; j < 2; j++) { const p = (t * .9 + j / 2) % 1; paint(g, q => { const x = bx + s * (1.0 + j * .25), y = cy - s * 1.3 + p * s * .5; q.beginPath(); q.moveTo(x, y - s * .14); q.quadraticCurveTo(x + s * .1, y, x, y + s * .06); q.quadraticCurveTo(x - s * .1, y, x, y - s * .14); }, '#8fd0ff', { lw: .5, a: 1 - p }); } }
  if (rel === 'chain') { // kerusakan berjalan dari A ke B lewat pembuluh
    const x0 = ax + s * .9, x1 = bx - s * .9; stroke(g, q => { q.beginPath(); q.moveTo(x0, cy + s * .2); q.bezierCurveTo(x0 + d * .2, cy + s * 1.1, x1 - d * .2, cy + s * 1.1, x1, cy + s * .2); }, '#c02a40', s * .16); stroke(g, q => { q.beginPath(); q.moveTo(x0, cy + s * .2); q.bezierCurveTo(x0 + d * .2, cy + s * 1.1, x1 - d * .2, cy + s * 1.1, x1, cy + s * .2); }, '#ff6a80', s * .08);
    const p = clamp((k - .1) / .4); const bez = (u: number) => { const m = 1 - u; return [m ** 3 * x0 + 3 * m * m * u * (x0 + d * .2) + 3 * m * u * u * (x1 - d * .2) + u ** 3 * x1, m ** 3 * (cy + s * .2) + 3 * m * m * u * (cy + s * 1.1) + 3 * m * u * u * (cy + s * 1.1) + u ** 3 * (cy + s * .2)]; };
    if (p > 0 && p < 1) { const [x, y] = bez(p); glow(g, x, y, s * .5, '255,60,60', .6); for (let j = 0; j < 3; j++) { const [x2, y2] = bez(Math.max(0, p - j * .06)); dot(g, x2, y2, s * .1 * (1 - j * .25), PL.bad); } }
    if (turn > 0) { const q = (t * 1.3) % 1; stroke(g, E(bx, cy, s * (1.2 + q * .6), s * (1.2 + q * .6)), PL.bad, LW * 1.4 * (1 - q), 1 - q); } }
  if (rel === 'team' && five > .92) { const mx = W / 2, my = cy - s * 1.15; for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; stroke(g, q => { q.beginPath(); q.moveTo(mx + Math.cos(a) * s * .25, my + Math.sin(a) * s * .25); q.lineTo(mx + Math.cos(a) * s * .5, my + Math.sin(a) * s * .5); }, '#ffd23f', s * .06); } }
  if (rel === 'talk' && o.id === 'brain') { const x0 = ax + s * 1.0, x1 = bx - s * .9; // sinyal saraf: kilat berjalan
    for (let i = 0; i < 3; i++) { const p = (lt * .9 + i / 3) % 1; const x = lerp(x0, x1, p), y = cy - s * .9; g.save(); g.globalAlpha *= p < .85 ? 1 : (1 - p) / .15; paint(g, Pp([x - s * .2, y - s * .05, x + s * .02, y - s * .22, x - s * .02, y - s * .04, x + s * .2, y + s * .05, x - s * .02, y + s * .22, x + s * .02, y + s * .04]), '#ffd23f', { lw: .6 }); g.restore(); }
    for (let i = 0; i < 3; i++) { const p = (t * 1.2 + i / 3) % 1; stroke(g, E(ax, cy - s * .2, s * (1 + p * .8), s * (1 + p * .8)), '#ffd23f', LW * (1 - p), 1 - p); } }
  else if (rel === 'talk') { const who = Math.floor(lt / 1.3) % 2; const x = who ? bx - s * .2 : ax + s * .2, y = cy - s * 1.8; const n = 1 + Math.floor((lt * 3) % 3);
    bubble(g, x, y, s * 1.1, s * .6, who ? -1 : 1, '#ffffff', q => { for (let j = 0; j < n; j++) dot(q, x - s * .25 + j * s * .25, y, s * .07, INK); }); }
  // label
  const ly = vert ? cy - s * 2.55 : cy + s * 2.05; text(g, o.label ?? ORGAN_LABEL[o.id] ?? '', ax, ly, U * .042, PL.text, 'center'); text(g, w.label ?? ORGAN_LABEL[w.id] ?? '', bx, ly, U * .042, PL.text, 'center');
  const hs = o.id === 'heart' ? sa : w.id === 'heart' ? sb : undefined;
  return { bpm: hs ? bpmOf('heart', hs, k) : 0, alarm: rel === 'chain' && turn > .8, beat: beatAt };
}
