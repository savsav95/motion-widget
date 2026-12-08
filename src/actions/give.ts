// Aksi "give": tokoh A membawa benda → menyodorkan → tokoh B menerima → B senang memegangnya.
import { C, RS, sh, fl, circ, ell, clamp, lerp, easeIO, easeOut, easeBack, seg, withT, blink } from '../core';
import { drawCharacter, handPoint, PRESETS, CHARACTERS, CharState, PoseName, ExprName, CharacterName } from '../character';
import { drawPaperPuppet } from '../puppet';
import { drawWayang } from '../wayang';
import { WAYANG_PROPS } from '../wayang-set';
import { drawSketchPerson, WB_PROPS } from '../wbart';
import { WB_HOME } from '../wb-home';
import { PROPS_ALL, matchProp } from '../props';
import { ActionDef, roomBg, sparkleAt, IMPACT } from './kit';

const FLOOR = 1560, S = 1.05, AX = 330, BX = 760;
const WHO: [RegExp, CharacterName][] = [[/\b(anak|adik|bocah|murid|siswa)\b/i, 'kid'], [/\b(kakek|nenek|lansia|orang tua)\b/i, 'elder'], [/\b(dokter|perawat|bidan)\b/i, 'doctor'], [/\b(raja|sultan)\b/i, 'king'],
  [/\b(prajurit|tentara|ksatria)\b/i, 'warrior'], [/\b(bos|pengusaha|manajer|atasan)\b/i, 'businessman'], [/\b(ibu|wanita|perempuan|gadis|sari|rani|siti|ani|dewi|putri)\b/i, 'woman'], [/\b(warga|petani|penduduk)\b/i, 'villager']];

function st(pose: PoseName, prev: PoseName, k: number, expr: ExprName, t: number, walking = false, mouth = 0): CharState {
  return { pose: walking ? 'walk' : pose, prevPose: prev, poseK: k, expr, look: [1, 0], blink: blink(t, 1.3), mouth, walkPhase: t * 9, walking, running: false, t };
}
function body(ctx: CanvasRenderingContext2D, ch: string, s: CharState, x: number, flip: number) {
  const look = { ...(PRESETS[ch as CharacterName] ?? PRESETS.man) }; const sc = S * (look.scale ?? 1);
  ctx.save(); ctx.translate(x, FLOOR - 262 * sc); ctx.scale(sc * flip, sc);
  if (RS.wayang) drawWayang(ctx, look, s); else if (RS.mode === 'paper') drawPaperPuppet(ctx, look, s); else if (RS.mode === 'whiteboard') drawSketchPerson(ctx, look, s); else drawCharacter(ctx, look, s);
  ctx.restore();
  const [hx, hy] = handPoint(s); return [x + hx * sc * flip, FLOOR - 262 * sc + hy * sc] as [number, number];
}

export const give: ActionDef = {
  id: 'give',
  desc: 'satu tokoh memberikan/menyerahkan benda (hadiah, uang, buku, bunga, obat, dll.) kepada tokoh lain yang menerimanya dengan senang. Isi "object" (nama benda), "from" & "to" (man/woman/kid/elder/doctor/king/warrior/businessman/villager).',
  trigger: /(memberikan|memberi(kan)? (hadiah|uang|kado|bunga|buku)|menyerahkan|diberikan|diserahkan|menerima (hadiah|uang|kado|bunga|buku|pemberian)|menyodorkan|memberi \w+ kepada|hadiah)/i,
  event: /(memberikan|memberi|menyerahkan|diberikan|diserahkan|menyodorkan|menerima|menerimanya|diterima)/i,
  after: /(senang|bahagia|gembira|tersenyum|berterima kasih|terima kasih|memeluk|terharu|menyimpan)/i,
  join: /(senang|bahagia|gembira|tersenyum|terima kasih|terharu)/i,
  calls: [
    [/\b(hadiah|kado|uang|bunga|buku|bingkisan|obat|surat|kue|makanan|apel|koin|emas|tas|ponsel|mainan)\b/i, 'tool', ['before', 'during', 'all', 'through', 'after']],
    [/\b(menerima|menerimanya|diterima|tangan)\b/i, 'target', ['during', 'all', 'through']],
    [/\b(memberikan|memberi|menyerahkan|diberikan|diserahkan)\b/i, 'inner', ['during', 'all', 'through']],
    [/\b(senang|bahagia|gembira|tersenyum|terharu)\b/i, 'after', ['after', 'all', 'through']],
  ],
  sfx: [[.4, 'whoosh-soft'], [1.6, 'pop', .5], [3.9, 'whoosh-soft'], [4.72, 'pop'], [4.8, 'ping', .6], [5.5, 'shimmer', .5], [8.2, 'shimmer', .6], [8.4, 'notification', .4]],
  tune(spec, text) {
    if (!spec.object) { for (const w of text.toLowerCase().split(/[^a-zà-ÿ]+/)) { const p = w.length > 2 && !/^(dan|itu|ini|yang|kepada|dengan|sari|budi)$/.test(w) ? matchProp(w) : undefined; if (p && PROPS_ALL[p] && w !== 'air') { spec.object = p; break; } } }
    const m = text.match(/^(.*?)\b(memberikan|memberi|menyerahkan|menyodorkan)\b(.*)$/i);
    const who = (s: string) => { for (const [re, c] of WHO) if (re.test(s)) return c; return undefined; };
    if (m) { spec.from = spec.from ?? who(m[1]); spec.to = spec.to ?? who(m[3].replace(/^.*?\bkepada\b/i, '')); }
  },
  cam: { base: [545, 1150], baseH: [545, 1120], focus: [545, 1130], peak: 1.32, z0: 1.0 },
  draw(ctx, T, t, spec) {
    roomBg(ctx, C.mint, FLOOR, C.cream2, C.sand2);
    ctx.save(); ctx.globalAlpha = .5; sh(ctx, 'M120,500 L420,500 L420,820 L120,820 Z', C.white, true, 5); fl(ctx, 'M140,520 L400,520 L400,800 L140,800 Z', C.sky); ctx.restore();
    const from = (CHARACTERS as readonly string[]).includes(spec.from ?? '') ? spec.from! : 'man';
    let to = (CHARACTERS as readonly string[]).includes(spec.to ?? '') ? spec.to! : 'woman'; if (to === from) to = from === 'woman' ? 'man' : 'woman';
    const obj = spec.object && PROPS_ALL[spec.object] ? spec.object : 'gift';
    const walk = seg(T, 0, 1.6), ax = lerp(-250, AX, easeOut(walk));
    const reach = seg(T, 3.8, 4.2), take = seg(T, 4.25, 4.65), hand = easeIO(seg(T, IMPACT, 5.5)), joy = seg(T, 8.0, 8.4);
    // tokoh A (pemberi)
    const aPose: [PoseName, PoseName, number] = T < 3.8 ? ['hold', 'hold', 1] : T < 5.5 ? ['present', 'hold', easeBack(reach)] : T < 8 ? ['idle', 'present', easeBack(seg(T, 5.5, 5.9))] : ['wave', 'idle', easeBack(joy)];
    const aS = st(aPose[0], aPose[1], aPose[2], T > 5.5 ? 'happy' : 'talk', t, walk < 1, T > 2 && T < 3.6 ? Math.abs(Math.sin(t * 9)) * .6 : 0);
    // tokoh B (penerima)
    const bPose: [PoseName, PoseName, number] = T < 4.25 ? ['idle', 'idle', 1] : T < 5.5 ? ['present', 'idle', easeBack(take)] : T < 8 ? ['hold', 'present', easeBack(seg(T, 5.5, 5.9))] : ['hold', 'hold', 1];
    const bS = st(bPose[0], bPose[1], bPose[2], T < 3.8 ? 'neutral' : T < IMPACT ? 'shock' : 'happy', t + 1.7, false, T > 5.6 && T < 7.6 ? Math.abs(Math.sin(t * 9)) * .5 : 0);
    const bob = T > 8 ? Math.abs(Math.sin(t * 5)) * 18 * Math.min(1, joy * 2) : 0;
    ctx.save(); ctx.translate(0, -bob);
    const hb = body(ctx, to, bS, BX, -1); ctx.restore(); hb[1] -= bob;
    const ha = body(ctx, from, aS, ax, 1);
    // benda berpindah dari tangan A ke tangan B
    const ox = lerp(ha[0], hb[0], hand), oy = lerp(ha[1], hb[1], hand) - Math.sin(hand * Math.PI) * 50;
    const pop = T >= IMPACT ? 1 + .15 * Math.sin(seg(T, IMPACT, 5.1) * Math.PI) : 1;
    withT(ctx, ox, oy, Math.sin(t * 2) * 3, .3 * pop, () => ((RS.wayang && WAYANG_PROPS[obj]) || (RS.mode === 'whiteboard' && (WB_PROPS[obj] || WB_HOME[obj])) || PROPS_ALL[obj])(ctx, t, { progress: 1, color: obj === 'gift' ? C.purple : undefined }));
    if (T > IMPACT - .1 && T < 5.8) for (let i = 0; i < 4; i++) sparkleAt(ctx, ox - 90 + i * 60, oy - 90 + (i % 2) * 40, seg(T, IMPACT + i * .08, IMPACT + .5 + i * .08), i, .8);
    // hati kecil melayang (senang)
    if (T > 8.2) for (let i = 0; i < 3; i++) { const k = ((t * .5 + i / 3) % 1); ctx.save(); ctx.globalAlpha = (1 - k) * Math.min(1, joy * 2); withT(ctx, BX - 40 + i * 50 + Math.sin(k * 6 + i) * 20, hb[1] - 260 - k * 280, 0, .7 + i * .1, () => sh(ctx, 'M0,14 Q-30,-6 -18,-22 Q-6,-34 0,-18 Q6,-34 18,-22 Q30,-6 0,14 Z', C.pink, true, 4)); ctx.restore(); }
    return { tool: [ox, oy - 40], target: [hb[0], hb[1]], inner: T > 3.8 && T < 6 ? [ha[0], ha[1]] : undefined, after: T > 8.2 ? [BX - 10, hb[1] - 300] : undefined };
  },
};
