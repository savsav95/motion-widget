/** Benda topik berita, misteri & penerbangan (gaya Kartun Flat). Berpusat di (0,0), lebar ±250–350. */
import { Ctx, C, sh, fl, rect, circ, ell, line, hl, withT } from './core';
import { shade } from './character';
import type { PropArgs } from './props';
type PropFn = (ctx: Ctx, t: number, a: PropArgs) => void;

export const BERITA: Record<string, PropFn> = {
  /** layar radar: lingkaran hijau, garis sapu berputar, titik berkedip */
  radar: (ctx, t, a) => {
    rect(ctx, -230, -230, 460, 460, 40, C.dark); circ(ctx, 0, 0, 190, '#123A2E');
    for (const r of [60, 120, 180]) circ(ctx, 0, 0, r, null, '#3FCF8E', 3);
    line(ctx, 'M-190,0 L190,0 M0,-190 L0,190', 2, '#3FCF8E');
    const ang = t * 2.2; ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 186, ang - .9, ang); ctx.closePath(); ctx.fillStyle = 'rgba(63,207,142,.35)'; ctx.fill(); ctx.restore();
    line(ctx, `M0,0 L${Math.cos(ang) * 186},${Math.sin(ang) * 186}`, 5, '#7CF5B8');
    const bx = 80, by = -60, k = ((ang - Math.atan2(by, bx)) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    ctx.save(); ctx.globalAlpha *= Math.max(.15, 1 - k / 3); circ(ctx, bx, by, 12, a.color ?? '#FFE066', false); ctx.restore();
    circ(ctx, 0, 0, 190, null, true, 6);
  },
  satellite: (ctx, t) => withT(ctx, 0, Math.sin(t * 1.4) * 8, -15, 1, () => {
    for (const s of [-1, 1]) { rect(ctx, s > 0 ? 70 : -250, -50, 180, 100, 6, C.blue2); for (let i = 1; i < 4; i++) line(ctx, `M${(s > 0 ? 70 : -250) + i * 45},-50 L${(s > 0 ? 70 : -250) + i * 45},50`, 3, shade(C.blue2, -.3)); line(ctx, 'M-250,0 L250,0', 3, shade(C.blue2, -.3)); }
    rect(ctx, -70, -80, 140, 160, 18, C.gold); fl(ctx, 'M30,-80 L70,-80 L70,80 L30,80Z', C.gold2);
    line(ctx, 'M0,-80 L0,-140', 6); ell(ctx, 0, -150, 40, 16, C.silver, true, -.3);
    for (let i = 0; i < 3; i++) { const k = (t * .8 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - k; ctx.beginPath(); ctx.arc(0, -150, 40 + k * 120, -2.4, -.7); ctx.strokeStyle = C.white; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
  }),
  submarine: (ctx, t, a) => withT(ctx, 0, Math.sin(t * 1.2) * 6, 0, 1, () => {
    const col = a.color ?? C.yellow2;
    sh(ctx, 'M-280,0 Q-280,-90 -160,-90 L200,-90 Q300,-90 300,0 Q300,90 200,90 L-160,90 Q-280,90 -280,0Z', col);
    rect(ctx, -40, -170, 150, 90, 20, col); line(ctx, 'M60,-170 L60,-230 L110,-230', 8);
    for (const x of [-150, -60, 30, 120]) { circ(ctx, x, 0, 26, C.window); circ(ctx, x, 0, 26, null, true, 5); }
    sh(ctx, 'M-280,-10 L-340,-70 L-340,70 L-280,10Z', shade(col, -.2));
    withT(ctx, -350, 0, 0, 1, () => { ell(ctx, 0, 0, 14, 50 * Math.abs(Math.cos(t * 12)) + 6, C.steel2); });
    for (let i = 0; i < 4; i++) { const k = (t * .7 + i / 4) % 1; ctx.save(); ctx.globalAlpha *= 1 - k; circ(ctx, -360 - k * 60, -k * 160 + Math.sin(i * 3) * 30, 8 + k * 10, C.white, true, 3); ctx.restore(); }
  }),
  /** pesawat dilihat dari atas */
  'plane-top': (ctx, t, a) => {
    const col = a.color ?? C.coral;
    sh(ctx, 'M-20,-60 L-260,90 L-250,130 L-20,60Z M20,-60 L260,90 L250,130 L20,60Z', C.grey);
    sh(ctx, 'M0,-300 Q40,-280 40,-200 L40,230 Q20,300 0,300 Q-20,300 -40,230 L-40,-200 Q-40,-280 0,-300Z', C.white);
    sh(ctx, 'M-20,220 L-120,290 L-110,310 L0,280 L110,310 L120,290 L20,220Z', C.white);
    fl(ctx, 'M-12,-260 Q0,-280 12,-260 L12,-230 L-12,-230Z', C.night2); line(ctx, 'M0,-200 L0,200', 4, col);
    for (const x of [-160, 160]) rect(ctx, x - 16, 40, 32, 70, 12, C.steel2);
  },
  /** serpihan pesawat terapung / terdampar */
  debris: (ctx, t) => {
    const b = Math.sin(t * 1.5) * 5;
    withT(ctx, -120, b, -18, 1, () => { sh(ctx, 'M-110,-30 L90,-50 L120,20 L-90,40Z', C.white); line(ctx, 'M-80,0 L80,-12', 6, C.coral); });
    withT(ctx, 110, -b, 24, 1, () => { sh(ctx, 'M-70,-40 L60,-30 L80,30 L-60,40 L-80,0Z', C.grey); circ(ctx, 0, 0, 14, C.window); });
    withT(ctx, 0, 60 + b, 6, 1, () => { sh(ctx, 'M-60,-14 L70,-20 L60,16 L-70,18Z', C.steel2); });
    line(ctx, 'M-260,110 Q-200,90 -140,110 Q-80,130 -20,110 Q40,90 100,110 Q160,130 220,110', 6, C.sea2);
  },
  'control-tower': (ctx, t) => {
    sh(ctx, 'M-50,200 L-40,-60 L40,-60 L50,200Z', C.white); fl(ctx, 'M20,-60 L40,-60 L50,200 L26,200Z', C.steel2);
    sh(ctx, 'M-120,-60 L120,-60 L150,-170 L-150,-170Z', C.steel); for (let i = 0; i < 5; i++) sh(ctx, `M${-120 + i * 54},-80 L${-90 + i * 54},-80 L${-80 + i * 54},-150 L${-115 + i * 54},-150Z`, C.window, false);
    rect(ctx, -110, -200, 220, 30, 8, C.dark); line(ctx, 'M0,-200 L0,-260', 6); ctx.save(); ctx.globalAlpha *= .5 + .5 * Math.sin(t * 5); circ(ctx, 0, -266, 12, C.red); ctx.restore();
  },
  newspaper: (ctx) => withT(ctx, 0, 0, -6, 1, () => {
    rect(ctx, -200, -240, 400, 480, 10, C.white); fl(ctx, 'M150,-240 L200,-240 L200,240 L150,240Z', C.steel);
    rect(ctx, -170, -210, 340, 50, 6, C.dark, false); rect(ctx, -170, -140, 160, 120, 6, C.sky); sh(ctx, 'M-160,-30 L-110,-90 L-70,-50 L-40,-80 L-20,-30Z', C.green2, false);
    for (let i = 0; i < 6; i++) line(ctx, `M10,${-130 + i * 22} L170,${-130 + i * 22}`, 6, C.steel2);
    for (let i = 0; i < 7; i++) line(ctx, `M-170,${10 + i * 28} L${i % 3 === 2 ? 60 : 170},${10 + i * 28}`, 6, C.steel2);
  }),
  microphone: (ctx, t, a) => {
    rect(ctx, -18, 0, 36, 220, 12, C.dark); rect(ctx, -60, 40, 120, 70, 12, a.color ?? C.red); fl(ctx, 'M-40,62 L40,62 L40,86 L-40,86Z', C.white, .9);
    ell(ctx, 0, -80, 80, 100, C.silver); for (let i = -2; i <= 2; i++) line(ctx, `M${i * 28},-170 L${i * 28},10`, 3, C.steel2); for (let j = 0; j < 4; j++) line(ctx, `M-74,${-140 + j * 40} L74,${-140 + j * 40}`, 3, C.steel2); ell(ctx, 0, -80, 80, 100, null);
  },
  binoculars: (ctx) => {
    for (const s of [-1, 1]) { rect(ctx, s * 90 - 60, -90, 120, 200, 40, C.dark); circ(ctx, s * 90, 110, 56, C.night2); circ(ctx, s * 90 - 14, 96, 14, C.white, false); }
    rect(ctx, -40, -40, 80, 60, 12, C.steel2);
  },
  'life-buoy': (ctx, t) => withT(ctx, 0, Math.sin(t * 1.6) * 8, Math.sin(t) * 6, 1, () => {
    circ(ctx, 0, 0, 170, C.white); circ(ctx, 0, 0, 80, C.sea, true);
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 168, i * Math.PI / 2 + .25, i * Math.PI / 2 + .95); ctx.arc(0, 0, 82, i * Math.PI / 2 + .95, i * Math.PI / 2 + .25, true); ctx.closePath(); ctx.fillStyle = C.red; ctx.fill(); ctx.restore(); }
    circ(ctx, 0, 0, 170, null); circ(ctx, 0, 0, 80, null);
  }),
  'search-ship': (ctx, t, a) => {
    sh(ctx, 'M-280,0 L280,0 L230,100 L-250,100Z', a.color ?? C.coral); fl(ctx, 'M-270,20 L270,20 L262,36 L-262,36Z', C.white);
    rect(ctx, -160, -110, 240, 110, 12, C.white); rect(ctx, -110, -180, 150, 70, 12, C.white); for (const x of [-140, -90, -40, 10]) rect(ctx, x, -80, 34, 30, 6, C.window);
    line(ctx, 'M150,0 L150,-160', 7); withT(ctx, 150, -170, Math.sin(t * 1.2) * 25, 1, () => { rect(ctx, -30, -20, 60, 40, 10, C.yellow); ctx.save(); ctx.globalAlpha *= .3; sh(ctx, 'M30,-18 L360,-110 L360,110 L30,18Z', C.yellow, false); ctx.restore(); });
    line(ctx, 'M-300,110 Q-240,90 -180,110 Q-120,130 -60,110 Q0,90 60,110 Q120,130 180,110 Q240,90 300,110', 6, C.sea2);
  },
};
export const BERITA_SYN: Record<string, string> = {
  satelit: 'satellite', 'kapal-selam': 'submarine', kapalselam: 'submarine', serpihan: 'debris', puing: 'debris', bangkai: 'debris', wreckage: 'debris',
  'menara-kontrol': 'control-tower', menara: 'control-tower', tower: 'control-tower', towers: 'control-tower', koran: 'newspaper', berita: 'newspaper', news: 'newspaper', surat: 'newspaper',
  mikrofon: 'microphone', mic: 'microphone', wartawan: 'microphone', reporter: 'microphone', teropong: 'binoculars', pelampung: 'life-buoy', lifebuoy: 'life-buoy', 'kapal-pencari': 'search-ship', sonar: 'radar',
};
