/**
 * Aset khusus gaya Wayang Bayangan (tidak dipakai gaya lain):
 * - latar panggung berukir per jenis tempat (drawWayangSet)
 * - benda & hewan kulit berukir (WAYANG_PROPS + sinonim WAYANG_SYN)
 * - efek ekspresi berukir (drawWayangEmote), kilat benturan & sinar kesaktian
 */
import { Ctx, withT } from './core';
import type { Frame } from './backgrounds';
import { INK, GOLD, GOLD2, RED, DEEP, fp, holes, parang } from './wayang';

const WOOD = '#8A5A2B', DARK = '#5A3518', LEAF = '#4E6B34', LEAF2 = '#6F8A3C', WATER = '#3F6A7E', STONE = '#7D6A52', SKY = '#B9874A';
const sw = (t: number, k = 1) => Math.sin(t * 1.1 + k) * 1.6;

// ===================================================================== potongan set (koordinat lokal, dasar di y=0)
function tree(ctx: Ctx, t: number, k = 0, leaf = LEAF) {
  withT(ctx, 0, 0, sw(t, k), 1, () => {
    fp(ctx, 'M-34,0 Q-24,-300 -12,-560 L12,-560 Q24,-300 34,0Z', WOOD, 4);
    const c = 'M0,-1000 C260,-920 340,-640 220,-470 Q0,-420 -220,-470 C-340,-640 -260,-920 0,-1000Z';
    fp(ctx, c, leaf, 5); holes(ctx, c, -340, -1000, 340, -420, 30, 5, 'rgba(255,230,170,.55)');
    ctx.save(); ctx.clip(new Path2D(c)); ctx.strokeStyle = GOLD; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -460); ctx.lineTo(0, -900);
    for (let i = 0; i < 4; i++) { const y = -520 - i * 95, w = 200 - i * 35; for (const s of [-1, 1]) { ctx.moveTo(0, y); ctx.quadraticCurveTo(s * w * .6, y - 70, s * w, y - 10); } }
    ctx.stroke(); ctx.restore();
  });
}
function palm(ctx: Ctx, t: number, k = 0) {
  withT(ctx, 0, 0, sw(t, k) * 1.5, 1, () => {
    fp(ctx, 'M-20,0 Q-10,-400 40,-760 L62,-756 Q14,-400 20,0Z', WOOD, 4);
    for (const [a, l] of [[-150, 330], [-110, 360], [-60, 320], [-20, 300], [30, 330], [80, 300]]) withT(ctx, 50, -760, a, 1, () => {
      const d = `M0,-10 Q${l * .5},-70 ${l},20 Q${l * .5},-30 0,14Z`; fp(ctx, d, LEAF, 4);
      ctx.save(); ctx.strokeStyle = 'rgba(255,230,170,.5)'; ctx.lineWidth = 3; ctx.beginPath(); for (let x = 40; x < l; x += 30) { ctx.moveTo(x, -18 - Math.sin(x / l * 3) * 20); ctx.lineTo(x + 14, 8); } ctx.stroke(); ctx.restore();
    });
  });
}
function mountain(ctx: Ctx, col = STONE, w = 1) {
  const d = `M${-520 * w},0 L${-130 * w},-620 Q0,-700 ${130 * w},-620 L${520 * w},0Z`; fp(ctx, d, col, 5);
  ctx.save(); ctx.clip(new Path2D(d)); ctx.strokeStyle = 'rgba(255,220,160,.35)'; ctx.lineWidth = 8; ctx.beginPath();
  for (let i = 1; i < 6; i++) { ctx.moveTo(-60 * w * i, -620 + i * 110); ctx.quadraticCurveTo(0, -560 + i * 90, 60 * w * i, -620 + i * 110); }
  ctx.stroke(); ctx.restore(); holes(ctx, d, -520 * w, -680, 520 * w, 0, 40, 5, 'rgba(255,230,170,.35)');
}
/** mega mendung */
function cloud(ctx: Ctx, col = '#6E7E92') {
  const d = 'M-220,0 Q-230,-80 -140,-90 Q-130,-170 -40,-160 Q10,-230 100,-170 Q190,-180 190,-90 Q260,-80 240,0Z';
  fp(ctx, d, col, 4); ctx.save(); ctx.strokeStyle = 'rgba(255,240,210,.55)'; ctx.lineWidth = 7;
  for (const k of [.72, .45]) { ctx.save(); ctx.translate(0, -20); ctx.scale(k, k); ctx.stroke(new Path2D(d)); ctx.restore(); } ctx.restore();
}
function joglo(ctx: Ctx, door = true) {
  fp(ctx, 'M-130,-560 L130,-560 L220,-420 L-220,-420Z', DARK, 5);
  fp(ctx, 'M-220,-420 L220,-420 L380,-290 L-380,-290Z', WOOD, 5); parang(ctx, 'M-220,-420 L220,-420 L380,-290 L-380,-290Z', -380, -430, 380, -290, 'rgba(255,214,140,.3)');
  const w = 'M-300,-290 L300,-290 L300,0 L-300,0Z'; fp(ctx, w, '#A8753E', 5); holes(ctx, w, -300, -290, 300, 0, 26, 4, 'rgba(255,230,170,.5)');
  for (const x of [-300, -150, 150, 300]) fp(ctx, `M${x - 14},-290 L${x + 14},-290 L${x + 14},0 L${x - 14},0Z`, DARK, 3);
  if (door) fp(ctx, 'M-70,0 L-70,-200 Q0,-240 70,-200 L70,0Z', INK, 0);
}
function gapura(ctx: Ctx, side: 1 | -1) {
  const d = 'M-150,0 L-150,-300 L-120,-300 L-120,-440 L-90,-440 L-90,-570 L-55,-570 L-55,-680 L0,-760 L0,0Z';
  withT(ctx, 0, 0, 0, 1, () => { fp(ctx, d, '#8C5236', 5); holes(ctx, d, -150, -760, 0, 0, 28, 5, 'rgba(255,230,170,.45)');
    ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.beginPath(); for (const y of [-300, -440, -570]) { ctx.moveTo(-150, y); ctx.lineTo(0, y); } ctx.stroke(); ctx.restore(); }, side, 1);
}
function candi(ctx: Ctx) {
  const d = 'M-380,0 L-380,-120 L-320,-120 L-320,-240 L-250,-240 L-250,-360 L-170,-360 L-170,-480 L-90,-480 L-60,-600 L0,-700 L60,-600 L90,-480 L170,-480 L170,-360 L250,-360 L250,-240 L320,-240 L320,-120 L380,-120 L380,0Z';
  fp(ctx, d, STONE, 5); holes(ctx, d, -380, -700, 380, 0, 30, 5, 'rgba(255,230,170,.45)');
  fp(ctx, 'M-60,0 L-60,-170 Q0,-230 60,-170 L60,0Z', INK, 0);
}
function pendopoBeam(ctx: Ctx, W: number) {
  fp(ctx, `M${-W / 2},0 L${W / 2},0 L${W / 2},40 L${-W / 2},40Z`, DARK, 4);
  parang(ctx, `M${-W / 2},0 L${W / 2},0 L${W / 2},40 L${-W / 2},40Z`, -W / 2, 0, W / 2, 40, 'rgba(255,214,140,.4)');
}
function pillar(ctx: Ctx, h: number) {
  const d = `M-22,0 L22,0 L22,${-h} L-22,${-h}Z`; fp(ctx, d, WOOD, 4);
  fp(ctx, `M-40,0 L40,0 L30,-40 L-30,-40Z`, STONE, 3); fp(ctx, `M-34,${-h} L34,${-h} L26,${-h + 30} L-26,${-h + 30}Z`, GOLD, 3);
}
/** lampu gantung (ting) */
function lantern(ctx: Ctx, t: number, len: number) {
  withT(ctx, 0, 0, Math.sin(t * 1.4) * 3, 1, () => {
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len); ctx.stroke(); ctx.restore();
    const d = `M-46,${len} L46,${len} L60,${len + 70} L36,${len + 120} L-36,${len + 120} L-60,${len + 70}Z`; fp(ctx, d, GOLD, 4); holes(ctx, d, -60, len, 60, len + 120, 16, 3.5, 'rgba(255,250,220,.9)');
  });
}
function gebyok(ctx: Ctx, w: number, h: number) {
  const d = `M${-w / 2},0 L${w / 2},0 L${w / 2},${-h} L${-w / 2},${-h}Z`; fp(ctx, d, '#9A6A38', 5); holes(ctx, d, -w / 2, -h, w / 2, 0, 24, 4, 'rgba(255,230,170,.55)');
  ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 6; for (let x = -w / 2 + w / 4; x < w / 2; x += w / 4) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, -h); ctx.stroke(); } ctx.restore();
}
function waves(ctx: Ctx, W: number, t: number, rows = 3) {
  for (let r = 0; r < rows; r++) {
    const y = r * 55, off = (t * 40 * (r % 2 ? -1 : 1)) % 180; let d = `M${-W / 2 - 200},${y + 80} `;
    for (let x = -W / 2 - 200 + off; x < W / 2 + 200; x += 180) d += `Q${x + 45},${y - 40} ${x + 90},${y} Q${x + 120},${y + 30} ${x + 150},${y} Q${x + 165},${y - 20} ${x + 180},${y} `;
    d += `L${W / 2 + 200},${y + 80}Z`; ctx.fillStyle = r % 2 ? '#35596B' : WATER; const p = new Path2D(d); ctx.fill(p); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(p);
    ctx.save(); ctx.clip(p); ctx.fillStyle = 'rgba(255,240,210,.45)'; for (let x = -W / 2; x < W / 2; x += 34) { ctx.beginPath(); ctx.arc(x + off * .3, y + 30, 4, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
  }
}
function boat(ctx: Ctx, t: number) {
  withT(ctx, 0, Math.sin(t * 1.6) * 8, Math.sin(t * 1.3) * 3, 1, () => {
    fp(ctx, 'M-260,-40 Q-300,-110 -330,-120 Q-160,-60 0,-60 Q160,-60 330,-120 Q300,-110 260,-40 Q0,10 -260,-40Z', DARK, 5);
    fp(ctx, 'M-6,-60 L6,-60 L6,-380 L-6,-380Z', WOOD, 3); const s = 'M14,-370 Q160,-260 150,-90 L14,-90Z'; fp(ctx, s, '#B0503A', 4); holes(ctx, s, 14, -370, 160, -90, 22, 3.5);
  });
}
function building(ctx: Ctx, w: number, h: number, col = '#6C5A48', night = false) {
  const d = `M${-w / 2},0 L${-w / 2},${-h} L${w / 2},${-h} L${w / 2},0Z`; fp(ctx, d, col, 5);
  ctx.save(); ctx.fillStyle = night ? 'rgba(255,220,130,.85)' : 'rgba(255,236,190,.6)';
  for (let y = -h + 40; y < -60; y += 70) for (let x = -w / 2 + 30; x < w / 2 - 40; x += 60) ctx.fillRect(x, y, 28, 40);
  ctx.restore(); fp(ctx, `M${-w / 2 - 14},${-h} L${w / 2 + 14},${-h} L${w / 2 + 14},${-h + 24} L${-w / 2 - 14},${-h + 24}Z`, DARK, 3);
}
function mosque(ctx: Ctx) {
  const d = 'M-200,0 L-200,-220 Q-200,-420 0,-460 Q200,-420 200,-220 L200,0Z'; fp(ctx, d, '#3E6A5A', 5); holes(ctx, d, -200, -460, 200, 0, 26, 4, 'rgba(255,240,200,.55)');
  fp(ctx, 'M-10,-460 L10,-460 L10,-540 L-10,-540Z', GOLD, 3); fp(ctx, 'M0,-600 Q36,-580 30,-550 Q14,-570 0,-566Z', GOLD, 3);
  fp(ctx, 'M300,0 L300,-560 L340,-620 L380,-560 L380,0Z', '#3E6A5A', 5);
}
function moon(ctx: Ctx) { fp(ctx, 'M0,-100 A100,100 0 1,0 0,100 A70,80 0 1,1 0,-100Z', GOLD2, 4); }
function star(ctx: Ctx, r: number, col = GOLD2) {
  let d = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; d += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ',' + (Math.sin(a) * q).toFixed(1); }
  fp(ctx, d + 'Z', col, 3);
}
function grave(ctx: Ctx) { const d = 'M-60,0 L-60,-170 Q0,-230 60,-170 L60,0Z'; fp(ctx, d, '#6E6A60', 4); ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-30, -150); ctx.lineTo(30, -150); ctx.stroke(); ctx.restore(); }
function bareTree(ctx: Ctx, t: number) {
  withT(ctx, 0, 0, sw(t) * .6, 1, () => {
    ctx.save(); ctx.strokeStyle = DARK; ctx.lineCap = 'round'; ctx.lineWidth = 46; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30, -300, 20, -600); ctx.stroke();
    ctx.lineWidth = 18; for (const [a, b, c, d] of [[10, -380, -220, -560], [20, -460, 240, -640], [0, -540, -120, -760], [15, -300, 200, -420]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2, b - 120, c, d); ctx.stroke(); }
    ctx.restore();
  });
}
function fence(ctx: Ctx, W: number) {
  ctx.save(); ctx.fillStyle = '#9A6E3A'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  for (let x = -W / 2; x < W / 2; x += 46) { ctx.beginPath(); ctx.rect(x, -150, 22, 150); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.rect(-W / 2, -120, W, 16); ctx.rect(-W / 2, -60, W, 16); ctx.fill(); ctx.stroke(); ctx.restore();
}
function terraces(ctx: Ctx, W: number) {
  for (let i = 0; i < 4; i++) { const y = -i * 60; const d = `M${-W / 2},${y} Q0,${y - 50} ${W / 2},${y} L${W / 2},${y + 60} L${-W / 2},${y + 60}Z`; fp(ctx, d, i % 2 ? LEAF2 : LEAF, 4);
    ctx.save(); ctx.clip(new Path2D(d)); ctx.strokeStyle = 'rgba(255,240,190,.5)'; ctx.lineWidth = 3; ctx.beginPath(); for (let x = -W / 2; x < W / 2; x += 26) { ctx.moveTo(x, y + 50); ctx.lineTo(x + 8, y + 10); } ctx.stroke(); ctx.restore(); }
}
function cave(ctx: Ctx, W: number, H: number) {
  const d = `M${-W},0 L${-W},${-H * 1.2} L${W},${-H * 1.2} L${W},0 L${W * .32},0 Q${W * .34},${-H * .75} 0,${-H * .8} Q${-W * .34},${-H * .75} ${-W * .32},0Z`;
  fp(ctx, d, '#4E3C2C', 6); holes(ctx, d, -W, -H * 1.2, W, 0, 40, 5, 'rgba(255,230,170,.3)');
}
function flagPole(ctx: Ctx, t: number, col = RED) {
  fp(ctx, 'M-5,0 L5,0 L5,-560 L-5,-560Z', DARK, 2);
  const f = Math.sin(t * 3) * 14; const d = `M5,-550 Q40,${-540 + f} 30,${-460} Q26,${-380 - f} 50,-300 L20,-300 Q10,-380 5,-420Z`; fp(ctx, d, col, 3);
}
function dunes(ctx: Ctx, W: number) { for (let i = 0; i < 3; i++) fp(ctx, `M${-W / 2 - 100},0 Q${-W / 4 + i * 120},${-160 + i * 30} ${i * 100},-40 Q${W / 4 + i * 60},${-180 + i * 40} ${W / 2 + 100},0Z`, i % 2 ? '#B98A4E' : '#A67A42', 4); }
function smoke(ctx: Ctx, t: number) { for (let i = 0; i < 4; i++) { const k = ((t * .25 + i / 4) % 1); ctx.save(); ctx.globalAlpha *= 1 - k; withT(ctx, Math.sin(k * 6 + i) * 40, -k * 500, 0, .5 + k, () => cloud(ctx, '#5A5048')); ctx.restore(); } }

// ===================================================================== susunan latar
type SetFn = (ctx: Ctx, F: Frame, t: number) => void;
const at = (ctx: Ctx, x: number, y: number, s: number, fn: () => void, flip = 1) => withT(ctx, x, y, 0, s, fn, flip, 1);
const KRATON: SetFn = (ctx, F, t) => { const { W, floor: f, u } = F; const s = (F.v ? .8 : .75) * u;
  at(ctx, W / 2, f - 440 * s, s, () => { fp(ctx, 'M-420,-160 L420,-160 L560,0 L-560,0Z', DARK, 5); fp(ctx, 'M-260,-300 L260,-300 L420,-160 L-420,-160Z', WOOD, 5); for (const x of [-360, -120, 120, 360]) withT(ctx, x, 440, 0, 1, () => pillar(ctx, 440)); });
  at(ctx, W * .5 - 170 * s * (F.v ? 1 : 2.2), f, s * 1.1, () => gapura(ctx, 1)); at(ctx, W * .5 + 170 * s * (F.v ? 1 : 2.2), f, s * 1.1, () => gapura(ctx, -1));
  for (const x of [.06, .94]) at(ctx, W * x, f, s, () => flagPole(ctx, t, x < .5 ? RED : GOLD));
};
const CANDI: SetFn = (ctx, F, t) => { const { W, floor: f, u } = F; const s = (F.v ? .85 : .9) * u; at(ctx, W / 2, f, s, () => candi(ctx)); at(ctx, W * .08, f, s * .7, () => tree(ctx, t, 1)); at(ctx, W * .92, f, s * .7, () => tree(ctx, t, 2)); };
const ALAS: SetFn = (ctx, F, t) => { const { W, floor: f, u } = F; const s = (F.v ? .8 : .7) * u;
  const xs = F.v ? [.1, .5, .9] : [.06, .3, .55, .78, .96]; xs.forEach((x, i) => at(ctx, W * x, f + 10, s * (i % 2 ? .82 : 1), () => tree(ctx, t, i, i % 2 ? LEAF2 : LEAF)));
};
const DESA: SetFn = (ctx, F, t) => { const { W, floor: f, u } = F; const s = (F.v ? .75 : .7) * u;
  at(ctx, W * (F.v ? .3 : .25), f, s, () => joglo(ctx)); at(ctx, W * (F.v ? .85 : .7), f, s * .95, () => palm(ctx, t)); if (!F.v) at(ctx, W * .92, f, s * .8, () => palm(ctx, t, 2));
  at(ctx, W / 2, f, s, () => fence(ctx, W / s * .4), 1); at(ctx, W * .7, f - 900 * s, s * .5, () => cloud(ctx));
};
const SAWAH: SetFn = (ctx, F, t) => { const { W, floor: f, u } = F; const s = (F.v ? .8 : .7) * u;
  at(ctx, W * .3, f - 180 * s, s * .9, () => mountain(ctx, '#6C6A5A')); at(ctx, W * .75, f - 180 * s, s * .7, () => mountain(ctx, STONE));
  at(ctx, W / 2, f, s, () => terraces(ctx, W / s + 200)); at(ctx, W * .9, f, s * .8, () => palm(ctx, t, 1)); at(ctx, W * .2, f - 1000 * s, s * .45, () => cloud(ctx));
};
const BANYU: SetFn = (ctx, F, t) => { const { W, floor: f, u } = F; const s = (F.v ? .8 : .7) * u;
  at(ctx, W * .7, f - 200 * s, s * .8, () => mountain(ctx)); at(ctx, W * .5, f - 210 * s, s, () => boat(ctx, t)); at(ctx, W / 2, f - 170 * s, s, () => waves(ctx, W / s, t));
  at(ctx, W * .1, f, s * .8, () => palm(ctx, t)); at(ctx, W * .3, f - 980 * s, s * .45, () => cloud(ctx));
};
const GUNUNG: SetFn = (ctx, F, t) => { const { W, floor: f, u } = F; const s = (F.v ? .85 : .8) * u;
  at(ctx, W * .28, f, s, () => mountain(ctx, '#6C5E4A', 1.1)); at(ctx, W * .72, f, s * .85, () => mountain(ctx, STONE)); at(ctx, W * .5, f - 900 * s, s * .55, () => cloud(ctx)); at(ctx, W * .12, f - 760 * s, s * .4, () => cloud(ctx));
};
const GEMPAR: SetFn = (ctx, F, t) => { GUNUNG(ctx, F, t); const s = (F.v ? .85 : .8) * F.u; at(ctx, F.W * .28, F.floor - 690 * s, s, () => smoke(ctx, t)); };
const PADANG: SetFn = (ctx, F, t) => { const { W, floor: f, u } = F; const s = .8 * u; at(ctx, W / 2, f, s, () => dunes(ctx, W / s)); at(ctx, W * .8, f - 900 * s, s * .6, () => withT(ctx, 0, 0, t * 5, 1, () => star(ctx, 140, GOLD))); };
const PERANG: SetFn = (ctx, F, t) => { GUNUNG(ctx, F, t); const { W, floor: f, u } = F; for (const [x, c] of [[.12, RED], [.25, GOLD], [.78, RED], [.9, GOLD]] as const) at(ctx, W * x, f, .7 * u, () => flagPole(ctx, t + x * 5, c)); };
const LANGIT: SetFn = (ctx, F, t) => { const { W, H, u } = F; [[.2, .2, .6], [.75, .3, .45], [.5, .12, .35]].forEach(([x, y, k], i) => at(ctx, W * x + Math.sin(t * .3 + i) * 30, H * y, k * u, () => cloud(ctx))); };
const MALAM: SetFn = (ctx, F, t) => { const { W, H, u } = F; at(ctx, W * .78, H * .16, .9 * u, () => moon(ctx)); for (let i = 0; i < 9; i++) at(ctx, W * ((i * .137 + .05) % 1), H * (.08 + (i * .21 % .3)), (.25 + (i % 3) * .1) * u * (.8 + .2 * Math.sin(t * 2 + i)), () => star(ctx, 60)); };
const OMAH: SetFn = (ctx, F, t) => { const { W, H, floor: f, u } = F; const s = (F.v ? .85 : .75) * u;
  at(ctx, W / 2, f, s, () => gebyok(ctx, F.v ? 900 : 1300, 620)); at(ctx, W / 2, H * .03, s, () => pendopoBeam(ctx, W / s + 100));
  for (const x of [.04, .96]) at(ctx, W * x, f, s, () => pillar(ctx, (f - H * .03) / s));
  at(ctx, W * (F.v ? .5 : .5), H * .03 + 40 * s, s, () => lantern(ctx, t, 120));
};
const KANTOR: SetFn = (ctx, F, t) => { const { W, H, floor: f, u } = F; const s = (F.v ? .85 : .75) * u;
  at(ctx, W / 2, H * .03, s, () => pendopoBeam(ctx, W / s + 100));
  for (const x of F.v ? [.25, .75] : [.2, .5, .8]) at(ctx, W * x, f - 420 * s, s, () => { const d = 'M-150,0 L150,0 L150,-300 L-150,-300Z'; fp(ctx, d, '#7E8C92', 5); ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -300); ctx.moveTo(-150, -150); ctx.lineTo(150, -150); ctx.stroke(); ctx.restore(); });
  for (const x of [.03, .97]) at(ctx, W * x, f, s, () => pillar(ctx, (f - H * .03) / s));
};
const KOTA: SetFn = (ctx, F, t) => { const { W, floor: f, u } = F; const s = (F.v ? .75 : .65) * u;
  const B = F.v ? [[.15, 300, 900], [.5, 380, 1200], [.85, 300, 800]] : [[.1, 300, 800], [.3, 360, 1100], [.52, 300, 900], [.72, 380, 1250], [.92, 300, 850]];
  for (const [x, w, h] of B) at(ctx, W * x, f, s, () => building(ctx, w, h));
};
const KOTA_MALAM: SetFn = (ctx, F, t) => { MALAM(ctx, F, t); const { W, floor: f, u } = F; const s = (F.v ? .75 : .65) * u; for (const [x, w, h] of [[.15, 300, 900], [.5, 380, 1200], [.85, 300, 800]]) at(ctx, W * x, f, s, () => building(ctx, w, h, '#4A4048', true)); };
const MASJID: SetFn = (ctx, F, t) => { const { W, floor: f, u } = F; const s = (F.v ? .8 : .75) * u; at(ctx, W * .45, f, s, () => mosque(ctx)); at(ctx, W * .08, f, s * .8, () => palm(ctx, t)); at(ctx, W * .92, f, s * .8, () => palm(ctx, t, 1)); };
const MAKAM: SetFn = (ctx, F, t) => { MALAM(ctx, F, t); const { W, floor: f, u } = F; const s = .8 * u; at(ctx, W * .15, f, s, () => bareTree(ctx, t)); for (const x of [.4, .58, .76, .92]) at(ctx, W * x, f, s * (.8 + x * .2), () => grave(ctx)); };
const GUA: SetFn = (ctx, F) => { const { W, H, floor: f } = F; at(ctx, W / 2, f, 1, () => cave(ctx, W * .62, f)); };
const LAUT_DALAM: SetFn = (ctx, F, t) => { const { W, H, u } = F; for (let i = 0; i < 8; i++) { const k = (t * .12 + i / 8) % 1; at(ctx, W * ((i * .29) % 1), H * (1 - k), .3 * u, () => { ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,240,210,.6)'; ctx.lineWidth = 6; ctx.stroke(); }); } at(ctx, W / 2, F.floor, .8 * u, () => { for (const x of [-500, -200, 260, 520]) withT(ctx, x, 0, Math.sin(t + x) * 4, 1, () => fp(ctx, 'M-20,0 Q-60,-200 0,-420 Q50,-200 20,0Z', LEAF2, 4)); }); };

const SETS: Record<string, SetFn> = {
  palace: KRATON, temple: CANDI, forest: ALAS, enchanted: ALAS, 'forest-night': (c, F, t) => { MALAM(c, F, t); ALAS(c, F, t); }, prehistoric: ALAS,
  village: DESA, gang: DESA, 'gang-night': (c, F, t) => { MALAM(c, F, t); DESA(c, F, t); }, warung: DESA, 'pangkalan-ojek': DESA, kos: DESA, sawah: SAWAH,
  river: BANYU, beach: BANYU, ocean: BANYU, underwater: LAUT_DALAM, mountain: GUNUNG, volcano: GEMPAR, desert: PADANG, battlefield: PERANG,
  'sky-day': LANGIT, 'sky-night': MALAM, space: MALAM, kitchen: OMAH, livingroom: OMAH, bedroom: OMAH, 'dark-room': OMAH, 'haunted-house': (c, F, t) => { MALAM(c, F, t); OMAH(c, F, t); },
  office: KANTOR, bank: KANTOR, hospital: KANTOR, classroom: KANTOR, sekolah: KANTOR, market: KOTA, 'city-day': KOTA, 'city-night': KOTA_MALAM, masjid: MASJID, graveyard: MAKAM, cave: GUA,
  plain: (c, F, t) => LANGIT(c, F, t), map: (c, F, t) => LANGIT(c, F, t),
};
/** latar wayang untuk satu tempat (dipanggil di lapisan latar, sudah di dalam kamera) */
export function drawWayangSet(ctx: Ctx, F: Frame, bg: string, t: number) { (SETS[bg] ?? SETS.plain)(ctx, F, t); }

// ===================================================================== benda & hewan berukir
export interface WArgs { color?: string; progress: number; }
type PFn = (ctx: Ctx, t: number, a: WArgs) => void;
/** isi + ukiran titik dalam satu langkah (path lokal benda, ±220) */
const fh = (ctx: Ctx, d: string, col: string, lw = 5, step = 22) => { fp(ctx, d, col, lw); holes(ctx, d, -260, -300, 300, 240, step, 3.6); };
const animal = (ctx: Ctx, t: number, fn: () => void) => withT(ctx, 0, Math.sin(t * 2.2) * 4, 0, 1, fn);

const HORSE: PFn = (ctx, t) => animal(ctx, t, () => {
  const g = Math.sin(t * 4) * 8;
  for (const [x, k] of [[-120, 1], [-80, -1], [100, -1], [140, 1]] as const) fp(ctx, `M${x - 12},40 L${x + 12},40 L${x + 8 + k * g},180 L${x - 8 + k * g},180Z`, DARK, 4);
  fh(ctx, 'M-190,-20 Q-200,-90 -120,-100 L110,-100 Q170,-110 200,-190 L250,-250 Q290,-240 280,-200 L250,-130 Q230,-60 180,-20 Q160,60 60,60 L-150,60 Q-200,50 -190,-20Z', '#9A5A30');
  fp(ctx, 'M-190,-30 Q-260,0 -250,90 Q-220,20 -180,10Z', INK, 3); fp(ctx, 'M170,-150 Q150,-200 200,-230 Q190,-170 210,-130Z', INK, 3);
  ctx.beginPath(); ctx.arc(250, -220, 6, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); fp(ctx, 'M-60,-100 L60,-100 L50,-40 L-50,-40Z', RED, 3);
});
const ELEPHANT: PFn = (ctx, t) => animal(ctx, t, () => {
  for (const x of [-130, -60, 70, 140]) fp(ctx, `M${x - 30},40 L${x + 30},40 L${x + 28},180 L${x - 28},180Z`, '#6E6A66', 4);
  fh(ctx, 'M-220,40 Q-240,-170 -40,-190 Q150,-200 200,-90 Q220,0 180,60 L-200,70Z', '#7E7A74', 5, 26);
  const tr = Math.sin(t * 1.5) * 12; fp(ctx, `M180,-110 Q270,-120 270,-20 Q270,80 ${300 + tr},150 L${270 + tr},160 Q230,80 230,0 Q230,-60 170,-50Z`, '#7E7A74', 5);
  fp(ctx, 'M60,-170 Q-20,-120 40,-10 Q120,-40 130,-120Z', '#5E5A56', 4); fp(ctx, 'M220,-30 Q280,-10 300,30 L290,40 Q260,10 215,0Z', '#F4E8CC', 3);
  ctx.beginPath(); ctx.arc(190, -110, 7, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); fp(ctx, 'M-60,-190 L80,-190 L70,-120 L-50,-120Z', RED, 3);
});
const DEER: PFn = (ctx, t) => animal(ctx, t, () => { // kancil
  const g = Math.sin(t * 5) * 10;
  for (const [x, k] of [[-80, 1], [-50, -1], [70, -1], [100, 1]] as const) fp(ctx, `M${x - 7},20 L${x + 7},20 L${x + 4 + k * g},180 L${x - 4 + k * g},180Z`, DARK, 3);
  fh(ctx, 'M-130,0 Q-140,-70 -60,-80 L80,-80 Q120,-90 140,-150 Q170,-190 210,-170 Q240,-150 230,-130 L190,-120 Q170,-60 120,-20 Q100,40 0,40 L-100,40 Q-140,30 -130,0Z', '#A86A34', 4, 18);
  fp(ctx, 'M150,-170 L130,-240 L165,-180Z', '#A86A34', 3); fp(ctx, 'M-130,-20 L-170,-60 L-150,-10Z', '#A86A34', 3);
  ctx.beginPath(); ctx.arc(190, -150, 5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
});
const TIGER: PFn = (ctx, t) => animal(ctx, t, () => {
  for (const x of [-140, -90, 90, 140]) fp(ctx, `M${x - 16},30 L${x + 16},30 L${x + 14},180 L${x - 14},180Z`, '#C27A2A', 4);
  const b = 'M-210,0 Q-220,-100 -100,-110 L100,-110 Q140,-120 170,-170 Q240,-200 270,-140 Q290,-80 240,-50 Q200,-30 170,-20 Q140,50 60,50 L-150,50 Q-210,40 -210,0Z';
  fp(ctx, b, '#D08A30', 5); ctx.save(); ctx.clip(new Path2D(b)); ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); for (let x = -180; x < 240; x += 50) { ctx.moveTo(x, -120); ctx.quadraticCurveTo(x + 20, -60, x - 10, 0); } ctx.stroke(); ctx.restore();
  fp(ctx, `M-210,-10 Q-300,${-60 + Math.sin(t * 3) * 20} -290,-160 L-270,-150 Q-280,-80 -200,-30Z`, '#D08A30', 4);
  fp(ctx, 'M230,-70 L270,-60 L250,-40Z', '#F4E8CC', 2); ctx.beginPath(); ctx.arc(230, -140, 8, 0, Math.PI * 2); ctx.fillStyle = '#F4E8CC'; ctx.fill(); ctx.beginPath(); ctx.arc(233, -140, 4, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
});
const CROC: PFn = (ctx, t) => animal(ctx, t, () => { // buaya
  const g = Math.sin(t * 4) * 8, jaw = Math.max(0, Math.sin(t * 1.7)) * 14;
  for (const [x, k] of [[-120, 1], [-80, -1], [90, -1], [130, 1]] as const) fp(ctx, `M${x - 14},110 L${x + 14},110 L${x + 18 + k * g},180 L${x - 10 + k * g},180Z`, '#3E5A2A', 3);
  const b = 'M-330,100 Q-250,70 -150,60 Q-40,30 100,40 Q170,40 200,60 L330,60 Q340,80 320,90 L210,100 Q160,140 60,140 L-150,140 Q-260,130 -330,100Z';
  fh(ctx, b, '#5E7A34', 4, 20); fp(ctx, `M200,96 L320,${100 + jaw} Q300,${118 + jaw} 200,120Z`, '#5E7A34', 3);
  ctx.save(); ctx.fillStyle = '#F4E8CC'; for (let x = 220; x < 320; x += 22) { ctx.beginPath(); ctx.moveTo(x, 92); ctx.lineTo(x + 8, 92); ctx.lineTo(x + 4, 102); ctx.fill(); } ctx.restore();
  for (let x = -260; x < 160; x += 40) fp(ctx, `M${x},${62 - (x > -150 ? 20 : 8)} L${x + 14},${46 - (x > -150 ? 20 : 4)} L${x + 28},${62 - (x > -150 ? 20 : 8)}Z`, '#3E5A2A', 2);
  ctx.beginPath(); ctx.arc(190, 46, 8, 0, Math.PI * 2); ctx.fillStyle = GOLD2; ctx.fill(); ctx.beginPath(); ctx.arc(192, 46, 4, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
});
const TURTLE: PFn = (ctx, t) => animal(ctx, t, () => { // kura-kura
  const g = Math.sin(t * 3) * 6;
  for (const x of [-90, 80]) fp(ctx, `M${x - 20},120 L${x + 20},120 L${x + 16 + g},180 L${x - 16 + g},180Z`, '#5E7A34', 3);
  fp(ctx, `M120,110 Q170,${60 + g} 220,70 Q250,90 230,120 Q190,140 130,140Z`, '#7E9A44', 3); ctx.beginPath(); ctx.arc(215, 88, 6, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  const sh = 'M-170,140 Q-160,-20 0,-30 Q160,-20 170,140Z'; fh(ctx, sh, '#8A5A2B', 4, 26);
  ctx.save(); ctx.clip(new Path2D(sh)); ctx.strokeStyle = GOLD; ctx.lineWidth = 6; for (const [x, y] of [[-80, 60], [0, 30], [80, 60], [0, 110]]) { ctx.beginPath(); ctx.arc(x, y, 40, 0, Math.PI * 2); ctx.stroke(); } ctx.restore();
});
const GARUDA: PFn = (ctx, t) => withT(ctx, 0, Math.sin(t * 2) * 12, 0, 1, () => {
  const f = Math.sin(t * 5) * 14;
  for (const s of [-1, 1]) withT(ctx, 0, -40, s * f, 1, () => { const w = 'M0,0 Q120,-160 300,-190 L270,-150 L320,-130 L280,-100 L320,-70 L260,-50 Q140,-20 0,40Z'; fh(ctx, w, GOLD); ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(30, -10); ctx.quadraticCurveTo(150, -100, 280, -150); ctx.stroke(); ctx.restore(); }, s, 1);
  fh(ctx, 'M-60,-60 Q0,-120 60,-60 L50,120 Q0,170 -50,120Z', RED, 5, 18);
  fp(ctx, 'M-50,-90 Q0,-200 60,-110 Q70,-80 110,-70 L60,-50 Q20,-40 -20,-60Z', GOLD, 4); ctx.beginPath(); ctx.arc(30, -110, 8, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  fp(ctx, 'M-40,120 L-100,200 L-20,160 L0,210 L20,160 L100,200 L40,120Z', GOLD, 4);
});
const BIRD: PFn = (ctx, t) => withT(ctx, 0, Math.sin(t * 2.5) * 10, 0, .6, () => GARUDA(ctx, t, { progress: 1 }));
const FISH: PFn = (ctx, t) => withT(ctx, 0, 0, Math.sin(t * 3) * 5, 1, () => { fh(ctx, 'M-180,0 Q-60,-120 120,-40 L220,-110 L200,0 L220,110 L120,40 Q-60,120 -180,0Z', '#4E7E8E', 5, 18); ctx.beginPath(); ctx.arc(-110, -14, 10, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); });
const SNAKE: PFn = (ctx, t) => { ctx.save(); ctx.lineCap = 'round'; let d = 'M-220,150'; for (let x = -200; x <= 160; x += 40) d += ` L${x},${150 - Math.sin(x / 60 + t * 3) * 40}`; ctx.strokeStyle = INK; ctx.lineWidth = 44; ctx.stroke(new Path2D(d)); ctx.strokeStyle = '#5E7A34'; ctx.lineWidth = 34; ctx.stroke(new Path2D(d)); ctx.restore(); fh(ctx, 'M150,120 Q200,60 250,100 Q270,140 230,160 Q190,170 150,150Z', '#5E7A34', 4, 14); };
const TREE: PFn = (ctx, t) => withT(ctx, 0, 190, 0, .42, () => tree(ctx, t));
const HOUSE: PFn = (ctx) => withT(ctx, 0, 190, 0, .55, () => joglo(ctx));
const MOUNT: PFn = (ctx) => withT(ctx, 0, 190, 0, .5, () => mountain(ctx));
const SUN: PFn = (ctx, t) => withT(ctx, 0, -40, t * 8, 1, () => { star(ctx, 200, GOLD); ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI * 2); ctx.fillStyle = RED; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); });
const MOON: PFn = (ctx) => withT(ctx, 0, -40, 0, 1.4, () => moon(ctx));
const CLOUD: PFn = (ctx, t) => withT(ctx, Math.sin(t * .6) * 20, 40, 0, 1, () => cloud(ctx));
const FLOWER: PFn = (ctx, t) => withT(ctx, 0, 0, sw(t), 1, () => { fp(ctx, 'M-8,190 Q-20,60 -6,-40 L8,-40 Q0,60 8,190Z', LEAF, 3); for (let i = 0; i < 8; i++) withT(ctx, 0, -80, i * 45, 1, () => fp(ctx, 'M0,0 Q30,-50 0,-100 Q-30,-50 0,0Z', i % 2 ? RED : GOLD, 3)); ctx.beginPath(); ctx.arc(0, -80, 24, 0, Math.PI * 2); ctx.fillStyle = GOLD2; ctx.fill(); ctx.stroke(); });
const FIRE: PFn = (ctx, t) => { for (let i = 0; i < 3; i++) { const k = 1 - i * .28, f = Math.sin(t * 9 + i) * 12; fp(ctx, `M${-150 * k},190 Q${-170 * k},${40} ${-60 * k + f},${-60 * k} Q${-20 * k},${20} 0,${-220 * k} Q${40 * k},${10} ${70 * k - f},${-80 * k} Q${170 * k},${50} ${150 * k},190Z`, [RED, '#D9602A', GOLD2][i], 4); } };
const KENDI: PFn = (ctx, t) => { fh(ctx, 'M-110,190 L-130,40 Q-150,-40 -70,-60 L-50,-110 L50,-110 L70,-60 Q150,-40 130,40 L110,190Z', '#8A5A2B', 5, 20); ctx.save(); ctx.strokeStyle = '#4E8098'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-60, -120); ctx.quadraticCurveTo(0, -160 + Math.sin(t * 4) * 10, 60, -120); ctx.stroke(); ctx.restore(); };
const ROCK: PFn = (ctx) => fh(ctx, 'M-200,190 Q-220,40 -100,-40 Q20,-120 140,-40 Q230,40 210,190Z', STONE, 5, 26);
const CROWN: PFn = (ctx) => fh(ctx, 'M-160,120 L160,120 Q170,40 130,-20 L100,-160 L60,-60 L0,-220 L-60,-60 L-100,-160 L-130,-20 Q-170,40 -160,120Z', GOLD, 5, 18);
const KERIS: PFn = (ctx) => withT(ctx, 0, 0, -20, 1, () => { fp(ctx, 'M-14,60 Q-40,0 -6,-60 Q-36,-120 0,-180 Q-30,-230 4,-300 Q30,-230 10,-180 Q40,-120 12,-60 Q40,0 16,60Z', '#9AA0A8', 4); fh(ctx, 'M-60,60 L60,60 L50,90 L-50,90Z', GOLD, 4, 12); fh(ctx, 'M-18,90 L18,90 Q40,160 10,220 L-10,220 Q-30,160 -18,90Z', DARK, 4, 12); });
const SWORD: PFn = (ctx) => withT(ctx, 0, 0, -30, 1, () => { fp(ctx, 'M-14,80 L-14,-260 L0,-310 L14,-260 L14,80Z', '#A8AEB6', 4); fh(ctx, 'M-80,80 L80,80 L70,110 L-70,110Z', GOLD, 4, 12); fp(ctx, 'M-14,110 L14,110 L14,220 L-14,220Z', DARK, 4); });
const BOW: PFn = (ctx, t, a) => { const pull = Math.max(0, Math.sin(t * 1.5)) * 40; ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 24; const d = 'M-40,-260 Q140,0 -40,260'; ctx.stroke(new Path2D(d)); ctx.strokeStyle = GOLD; ctx.lineWidth = 14; ctx.stroke(new Path2D(d)); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-40, -260); ctx.lineTo(-40 - pull, 0); ctx.lineTo(-40, 260); ctx.stroke(); ctx.restore(); ARROW(ctx, t, a); };
const ARROW: PFn = (ctx) => { fp(ctx, 'M-200,-5 L160,-5 L160,5 L-200,5Z', WOOD, 3); fp(ctx, 'M160,-20 L230,0 L160,20Z', '#A8AEB6', 3); fp(ctx, 'M-200,0 L-240,-30 L-180,-6Z M-200,0 L-240,30 L-180,6Z', RED, 3); };
const SPEAR: PFn = (ctx) => withT(ctx, 0, 0, -10, 1, () => { fp(ctx, 'M-7,220 L-7,-200 L7,-200 L7,220Z', WOOD, 3); fh(ctx, 'M0,-320 Q30,-260 14,-200 L-14,-200 Q-30,-260 0,-320Z', '#A8AEB6', 4, 12); fp(ctx, 'M-20,-200 L20,-200 L14,-180 L-14,-180Z', RED, 3); });
const MACE: PFn = (ctx) => withT(ctx, 0, 0, -25, 1, () => { fp(ctx, 'M-12,220 L-12,-60 L12,-60 L12,220Z', DARK, 4); fh(ctx, 'M0,-260 Q80,-240 70,-140 Q60,-60 0,-50 Q-60,-60 -70,-140 Q-80,-240 0,-260Z', GOLD, 5, 18); });
const SHIELD: PFn = (ctx) => fh(ctx, 'M0,-200 Q140,-170 150,-60 Q150,100 0,200 Q-150,100 -150,-60 Q-140,-170 0,-200Z', RED, 5, 20);
const SCROLL: PFn = (ctx) => { fh(ctx, 'M-180,-60 L180,-60 L180,60 L-180,60Z', '#C9A26A', 4, 18); ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 4; for (const y of [-25, 0, 25]) { ctx.beginPath(); ctx.moveTo(-150, y); ctx.lineTo(150, y); ctx.stroke(); } ctx.restore(); fp(ctx, 'M-200,-70 L-180,-70 L-180,70 L-200,70Z', DARK, 3); fp(ctx, 'M180,-70 L200,-70 L200,70 L180,70Z', DARK, 3); };
const COIN: PFn = (ctx, t) => withT(ctx, 0, Math.sin(t * 3) * 6, 0, 1, () => { fp(ctx, 'M0,-140 A140,140 0 1,1 0,140 A140,140 0 1,1 0,-140Z', GOLD, 5); fp(ctx, 'M-40,-40 L40,-40 L40,40 L-40,40Z', INK, 0); holes(ctx, 'M0,-140 A140,140 0 1,1 0,140 A140,140 0 1,1 0,-140Z', -140, -140, 140, 140, 30, 4, 'rgba(110,26,20,.6)'); }); // uang kepeng
const MONEY: PFn = (ctx, t) => { for (let i = 0; i < 3; i++) withT(ctx, -90 + i * 90, 60 - i * 40, 0, .6, () => COIN(ctx, t + i, { progress: 1 })); };
const GIFT: PFn = (ctx) => { fh(ctx, 'M-150,190 L-150,-40 L150,-40 L150,190Z', RED, 5); fp(ctx, 'M-170,-90 L170,-90 L170,-30 L-170,-30Z', GOLD, 4); fp(ctx, 'M-20,-90 L20,-90 L20,190 L-20,190Z', GOLD, 3); };
const TUMPENG: PFn = (ctx) => { fp(ctx, 'M-220,190 L220,190 L200,150 L-200,150Z', WOOD, 4); fh(ctx, 'M-170,150 L0,-180 L170,150Z', '#E8C86A', 5, 20); for (const x of [-140, -70, 70, 140]) fp(ctx, `M${x - 26},150 Q${x},100 ${x + 26},150Z`, RED, 3); };
const LAMP: PFn = (ctx, t) => { fh(ctx, 'M-60,190 L60,190 L30,40 L-30,40Z', GOLD, 4, 14); fp(ctx, 'M-120,40 Q0,-20 120,40 Q150,10 170,-10 L140,60 Q0,80 -120,60Z', GOLD, 4); const f = Math.sin(t * 9) * 6; fp(ctx, `M150,-10 Q${170 + f},-80 ${150},-130 Q${130 - f},-80 150,-10Z`, '#F2A23A', 3); }; // blencong
const BOOK: PFn = SCROLL;
const PHONE: PFn = (ctx, t) => { fh(ctx, 'M-80,-160 Q-80,-180 -60,-180 L60,-180 Q80,-180 80,-160 L80,160 Q80,180 60,180 L-60,180 Q-80,180 -80,160Z', DARK, 5, 18); fp(ctx, 'M-60,-140 L60,-140 L60,120 L-60,120Z', `rgba(244,210,122,${.7 + .3 * Math.sin(t * 3)})`, 3); };
const MOTOR: PFn = (ctx, t) => { for (const x of [-150, 150]) withT(ctx, x, 120, t * 200, 1, () => { fp(ctx, 'M0,-70 A70,70 0 1,1 0,70 A70,70 0 1,1 0,-70Z', INK, 4); ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(60, 0); ctx.moveTo(0, -60); ctx.lineTo(0, 60); ctx.stroke(); }); fh(ctx, 'M-200,80 Q-200,0 -120,-20 L60,-20 L120,-140 L170,-140 L150,-100 L190,60 L-200,90Z', RED, 5, 20); };
const CAR: PFn = (ctx, t) => { for (const x of [-140, 140]) withT(ctx, x, 140, t * 200, 1, () => { fp(ctx, 'M0,-55 A55,55 0 1,1 0,55 A55,55 0 1,1 0,-55Z', INK, 4); ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-45, 0); ctx.lineTo(45, 0); ctx.stroke(); }); fh(ctx, 'M-240,120 L-240,30 Q-230,-10 -160,-20 L-100,-110 L110,-110 L170,-20 Q240,-10 250,40 L250,120Z', '#3E6A8E', 5, 22); fp(ctx, 'M-80,-90 L90,-90 L130,-26 L-120,-26Z', 'rgba(244,226,180,.8)', 3); };
const CART: PFn = (ctx, t) => { withT(ctx, 60, 120, t * 120, 1, () => { fp(ctx, 'M0,-90 A90,90 0 1,1 0,90 A90,90 0 1,1 0,-90Z', WOOD, 5); ctx.strokeStyle = INK; ctx.lineWidth = 8; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-Math.cos(i * .785) * 85, -Math.sin(i * .785) * 85); ctx.lineTo(Math.cos(i * .785) * 85, Math.sin(i * .785) * 85); ctx.stroke(); } }); fh(ctx, 'M-140,60 L-140,-140 Q20,-240 180,-140 L180,60Z', '#8E3A22', 5, 22); fp(ctx, 'M-140,40 L-260,40 L-260,60 L-140,60Z', WOOD, 3); }; // pedati / kereta
const SHIP: PFn = (ctx, t) => withT(ctx, 0, 100, 0, .55, () => boat(ctx, t));
const HEART: PFn = (ctx, t) => withT(ctx, 0, 0, 0, 1 + Math.sin(t * 5) * .05, () => fh(ctx, 'M0,170 Q-220,20 -170,-100 Q-110,-200 0,-110 Q110,-200 170,-100 Q220,20 0,170Z', RED, 5, 20));
const UMBRELLA: PFn = (ctx) => { fp(ctx, 'M-6,190 L6,190 L6,-160 L-6,-160Z', DARK, 3); fh(ctx, 'M-230,-60 Q0,-260 230,-60 Q170,-90 115,-60 Q60,-90 0,-60 Q-60,-90 -115,-60 Q-170,-90 -230,-60Z', GOLD, 5, 18); for (let x = -200; x <= 200; x += 50) fp(ctx, `M${x - 10},-70 L${x + 10},-70 L${x},-30Z`, RED, 2); }; // payung kebesaran
const GONG: PFn = (ctx, t) => { fp(ctx, 'M-200,190 L-170,-200 L-150,-200 L-180,190Z M200,190 L170,-200 L150,-200 L180,190Z', WOOD, 4); fp(ctx, 'M-180,-200 L180,-200 L180,-170 L-180,-170Z', DARK, 4); withT(ctx, 0, 0, Math.sin(t * 2) * 2, 1, () => { fp(ctx, 'M0,-150 A140,140 0 1,1 0,130 A140,140 0 1,1 0,-150Z', GOLD, 5); fp(ctx, 'M0,-40 A50,50 0 1,1 0,60 A50,50 0 1,1 0,-40Z', GOLD2, 4); }); };
const CANDLE: PFn = LAMP;
const TORCH: PFn = (ctx, t) => { fp(ctx, 'M-10,190 L10,190 L16,-80 L-16,-80Z', WOOD, 3); withT(ctx, 0, -60, 0, .5, () => FIRE(ctx, t, { progress: 1 })); };
const BULB: PFn = LAMP;
const CLOCK: PFn = (ctx, t) => { fh(ctx, 'M0,-170 A170,170 0 1,1 0,170 A170,170 0 1,1 0,-170Z', GOLD, 5, 26); ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(t) * 110, -Math.cos(t) * 110); ctx.moveTo(0, 0); ctx.lineTo(70, 0); ctx.stroke(); ctx.restore(); };
const BAG: PFn = (ctx) => { fh(ctx, 'M-150,190 Q-170,0 -110,-60 L110,-60 Q170,0 150,190Z', '#8E5A2E', 5, 20); fp(ctx, 'M-60,-60 Q0,-170 60,-60', 'rgba(0,0,0,0)', 8); };
const FOOD: PFn = (ctx) => { fp(ctx, 'M-200,60 Q0,220 200,60Z', '#8E5A2E', 5); fh(ctx, 'M-170,60 Q-150,-60 0,-80 Q150,-60 170,60Z', '#E8DCC0', 4, 18); };
const SKULL: PFn = (ctx) => { fh(ctx, 'M-150,40 Q-170,-180 0,-190 Q170,-180 150,40 L100,60 L100,140 L-100,140 L-100,60Z', '#E8DCC0', 5, 22); for (const x of [-60, 60]) fp(ctx, `M${x - 36},-60 Q${x},-110 ${x + 36},-60 Q${x},-10 ${x - 36},-60Z`, INK, 0); };
const MASK: PFn = (ctx) => { fh(ctx, 'M-160,-60 Q-150,-200 0,-210 Q150,-200 160,-60 Q150,120 0,200 Q-150,120 -160,-60Z', RED, 5, 20); for (const x of [-70, 70]) fp(ctx, `M${x - 40},-40 Q${x},-90 ${x + 40},-40 Q${x},-10 ${x - 40},-40Z`, '#F4E8CC', 3); fp(ctx, 'M-60,90 Q0,120 60,90 L40,120 L-40,120Z', '#F4E8CC', 3); }; // topeng

export const WAYANG_PROPS: Record<string, PFn> = {
  horse: HORSE, elephant: ELEPHANT, deer: DEER, tiger: TIGER, crocodile: CROC, turtle: TURTLE, garuda: GARUDA, bird: BIRD, fish: FISH, snake: SNAKE,
  tree: TREE, 'big-tree': TREE, house: HOUSE, mountain: MOUNT, volcano: MOUNT, sun: SUN, moon: MOON, cloud: CLOUD, 'rain-cloud': CLOUD, flower: FLOWER, fire: FIRE, water: KENDI, rock: ROCK,
  crown: CROWN, keris: KERIS, sword: SWORD, bow: BOW, arrow: ARROW, spear: SPEAR, mace: MACE, shield: SHIELD, scroll: SCROLL, book: BOOK, 'old-map': SCROLL,
  coin: COIN, coins: MONEY, money: MONEY, 'money-stack': MONEY, gold: MONEY, wallet: BAG, bag: BAG, gift: GIFT, tumpeng: TUMPENG, mangkok: FOOD, meat: FOOD,
  lamp: LAMP, candle: CANDLE, torch: TORCH, bulb: BULB, clock: CLOCK, hourglass: CLOCK, phone: PHONE, motor: MOTOR, car: CAR, gerobak: CART, cart: CART, ship: SHIP, 'sail-ship': SHIP,
  heart: HEART, umbrella: UMBRELLA, gong: GONG, skull: SKULL, mask: MASK,
};
/** benda khusus wayang (tidak ada di gaya lain) + sinonim Indonesia */
export const WAYANG_ONLY = ['crocodile', 'turtle', 'horse', 'elephant', 'deer', 'tiger', 'garuda', 'snake', 'bow', 'arrow', 'mace', 'tumpeng', 'umbrella', 'gong', 'cart', 'mask'];
export const WAYANG_SYN: Record<string, string> = {
  kuda: 'horse', gajah: 'elephant', buaya: 'crocodile', kura: 'turtle', penyu: 'turtle', kancil: 'deer', rusa: 'deer', kijang: 'deer', harimau: 'tiger', macan: 'tiger', garuda: 'garuda', elang: 'garuda', burung: 'bird', ikan: 'fish', ular: 'snake', naga: 'snake',
  busur: 'bow', gendewa: 'bow', panah: 'arrow', anak_panah: 'arrow', tombak: 'spear', gada: 'mace', perisai: 'shield', tameng: 'shield', pedang: 'sword', mahkota: 'crown', pohon: 'tree', rumah: 'house', gunung: 'mountain',
  matahari: 'sun', bulan: 'moon', awan: 'cloud', bunga: 'flower', api: 'fire', air: 'water', kendi: 'water', batu: 'rock', lontar: 'scroll', kitab: 'book', uang: 'money', koin: 'coin', kepeng: 'coin', emas: 'gold',
  hadiah: 'gift', tumpeng: 'tumpeng', nasi: 'tumpeng', sesaji: 'tumpeng', pelita: 'lamp', blencong: 'lamp', obor: 'torch', lilin: 'candle', jam: 'clock', ponsel: 'phone', hp: 'phone', motor: 'motor', mobil: 'car',
  kereta: 'cart', pedati: 'cart', perahu: 'ship', kapal: 'ship', hati: 'heart', cinta: 'heart', payung: 'umbrella', gong: 'gong', tengkorak: 'skull', topeng: 'mask', tas: 'bag', dompet: 'wallet',
};
export function wayangProp(name: any): string | undefined {
  if (typeof name !== 'string') return; const n = name.toLowerCase().trim().replace(/\s+/g, '_');
  if (WAYANG_PROPS[n]) return n; if (WAYANG_SYN[n]) return WAYANG_SYN[n];
  const w = n.split(/[_-]/).find(x => WAYANG_SYN[x] || WAYANG_PROPS[x]); return w ? (WAYANG_SYN[w] ?? w) : undefined;
}

// ===================================================================== efek ekspresi berukir
/** efek di atas kepala. top = y puncak kepala (koordinat tokoh), hy = tengah kepala */
export function drawWayangEmote(ctx: Ctx, em: string, t: number, u: number, top: number, hy: number, dir = 1) {
  const k = Math.min(1, u / .3); const e = k * k * (3 - 2 * k); ctx.save(); ctx.globalAlpha *= e;
  const T = top - 70;
  switch (em) {
    case 'gloom': case 'cry': withT(ctx, 0, T - 40, 0, .5 * e, () => cloud(ctx, '#4E5866')); for (let i = 0; i < 4; i++) { const y = ((t * 1.6 + i * .25) % 1) * 160; withT(ctx, -60 + i * 40, T + y, 0, 1, () => fp(ctx, 'M0,-16 Q12,4 0,14 Q-12,4 0,-16Z', '#5E8AA2', 2)); } break;
    case 'anger': case 'steam': case 'bomb': for (let i = 0; i < 3; i++) { const k2 = (t * 1.2 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - k2; withT(ctx, (i - 1) * 60 * dir, T + 40 - k2 * 160, Math.sin(t * 4 + i) * 10, .7 + k2 * .5, () => fp(ctx, 'M0,40 Q-40,0 -10,-30 Q10,-10 0,-50 Q40,-10 30,20 Q24,40 0,40Z', em === 'steam' ? '#9A8E80' : RED, 3)); ctx.restore(); } break;
    case 'love': for (let i = 0; i < 3; i++) { const k2 = (t * .8 + i / 3) % 1; withT(ctx, (i - 1) * 70, T - k2 * 120, 0, .22 * (1 - k2 * .4), () => fh(ctx, 'M0,170 Q-220,20 -170,-100 Q-110,-200 0,-110 Q110,-200 170,-100 Q220,20 0,170Z', RED, 8, 50)); } break;
    case 'idea': withT(ctx, 0, T - 40, t * 20, .5, () => star(ctx, 120, GOLD2)); withT(ctx, 0, T - 40, 0, .5, () => { ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fillStyle = RED; ctx.fill(); }); break;
    case 'sparkle': for (let i = 0; i < 4; i++) withT(ctx, Math.cos(i * 1.6 + t) * 110, T - 20 + Math.sin(i * 1.6 + t) * 50, t * 40 + i * 30, .22 + .06 * Math.sin(t * 5 + i), () => star(ctx, 100, i % 2 ? GOLD2 : GOLD)); break;
    case 'shock': case 'question': ctx.save(); ctx.strokeStyle = INK; ctx.fillStyle = GOLD; ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .32; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 60, hy - 30 + Math.sin(a) * 140); ctx.lineTo(Math.cos(a - .06) * 130, hy - 30 + Math.sin(a - .06) * 230 * (1 + .1 * Math.sin(t * 9))); ctx.lineTo(Math.cos(a + .06) * 130, hy - 30 + Math.sin(a + .06) * 230); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.restore(); if (em === 'question') withT(ctx, 70 * dir, T - 30, Math.sin(t * 2) * 10, .6, () => { ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(0, -40, 50, Math.PI, Math.PI * 2.4); ctx.stroke(); ctx.strokeStyle = GOLD; ctx.lineWidth = 12; ctx.stroke(); ctx.restore(); }); break;
    case 'sweat': for (let i = 0; i < 2; i++) { const y = ((t * 1.1 + i * .5) % 1) * 90; withT(ctx, (70 + i * 30) * dir, hy - 40 + y, 0, 1.4, () => fp(ctx, 'M0,-16 Q12,4 0,14 Q-12,4 0,-16Z', '#7EA6BA', 2)); } break;
    case 'zzz': withT(ctx, 70 * dir, T - 20, 0, .45, () => moon(ctx)); for (let i = 0; i < 3; i++) withT(ctx, (130 + i * 40) * dir, T - 60 - i * 50 + Math.sin(t * 2 + i) * 8, 0, .14, () => star(ctx, 100)); break;
    case 'dizzy': for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; withT(ctx, Math.cos(a) * 100, T + 30 + Math.sin(a) * 26, 0, .18, () => BIRD(ctx, t, { progress: 1 })); } break;
    default: break;
  }
  ctx.restore();
}

/** kilat benturan saat perang tanding (bintang ukir + percik) */
export function drawClash(ctx: Ctx, x: number, y: number, k: number, s: number) {
  if (k <= 0 || k >= 1) return; const e = Math.sin(k * Math.PI), q = easeO(k);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalCompositeOperation = 'lighter';
  // kilatan inti
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 120); g.addColorStop(0, `rgba(255,250,220,${.9 * e})`); g.addColorStop(.5, `rgba(255,190,80,${.45 * e})`); g.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
  // percikan bunga api
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const a = i * 2.39 + .3, r0 = 20 + q * 60, r1 = r0 + 40 + (i % 3) * 30 * q; ctx.strokeStyle = `rgba(255,${200 + (i % 2) * 40},${90 + (i % 3) * 40},${e})`; ctx.lineWidth = 6 - (i % 3) * 1.5;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 + q * q * 30); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 + q * q * 50); ctx.stroke(); }
  // kilat kecil bercabang
  ctx.strokeStyle = `rgba(255,245,200,${e})`; ctx.lineWidth = 5;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); let px = 0, py = 0; for (let j = 1; j <= 4; j++) { px = sd * j * 34; py = -j * 26 + (j % 2 ? 18 : -10); ctx.lineTo(px, py); } ctx.stroke(); }
  ctx.restore();
}
const easeO = (k: number) => 1 - (1 - k) * (1 - k);
/** sinar kesaktian dari tangan */
export function drawAji(ctx: Ctx, x: number, y: number, t: number, k: number, s: number) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= Math.min(1, k * 3);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 260); g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(.4, 'rgba(244,190,90,.55)'); g.addColorStop(1, 'rgba(244,190,90,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 260, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * .8, r1 = 70, r2 = 150 + 60 * Math.sin(t * 6 + i); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke(); }
  ctx.restore();
}
export { DEEP };

/** hewan yang bisa jadi pemeran (berjalan, menghadap, beremosi) */
export const WAYANG_ANIMALS = ['horse', 'elephant', 'deer', 'tiger', 'crocodile', 'turtle', 'garuda', 'bird', 'snake'] as const;
export type WayangAnimal = typeof WAYANG_ANIMALS[number];
/** gambar hewan pemeran di koordinat tokoh (pinggul 0,0; lantai 262) */
export function drawWayangAnimal(ctx: Ctx, n: string, t: number, walking: boolean, flyUp = 0) {
  const fn = WAYANG_PROPS[n]; if (!fn) return; const air = n === 'garuda' || n === 'bird';
  const k = n === 'elephant' ? 1.2 : n === 'turtle' ? .7 : n === 'deer' ? .72 : n === 'crocodile' ? .9 : 1;
  rodW(ctx, 0, -40, 0, 900, 9);
  withT(ctx, 0, 262 - 180 * k - (air ? 220 + flyUp : 0) + (walking ? -Math.abs(Math.sin(t * 4.5)) * 10 : 0), walking ? Math.sin(t * 4.5) * 2 : 0, k, () => fn(ctx, walking ? t * 1.6 : t * .5, { progress: 1 }));
}
function rodW(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, w: number) { ctx.save(); ctx.strokeStyle = '#2E1B0E'; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore(); }

/** gunungan sebagai alam: api berkobar, angin topan, air bergelora (tradisi dalang). Di tengah panggung, di belakang tokoh */
export function drawKayonFx(ctx: Ctx, F: Frame, kind: 'fire' | 'wind' | 'water', t: number, k: number, gun: (ctx: Ctx, x: number, y: number, h: number, rot: number, t: number) => void) {
  if (k <= 0) return; const { W, H, u } = F; const base = F.floor + 30 * u, h = H * (F.v ? .42 : .62) * (.6 + .4 * k);
  ctx.save(); ctx.globalAlpha *= Math.min(1, k * 1.5);
  if (kind === 'wind') {
    const rot = Math.sin(t * 5.5) * 32 + Math.sin(t * 13) * 6; gun(ctx, W / 2 + Math.sin(t * 2.2) * W * .12, base, h, rot, t);
    for (let i = 0; i < 9; i++) { const q = (t * .9 + i / 9) % 1; withT(ctx, W * (1.1 - q * 1.3), base - H * (.15 + (i % 4) * .09) + Math.sin(t * 4 + i) * 30 * u, q * 720 + i * 40, u * .5, () => fp(ctx, 'M0,-30 Q22,-10 0,30 Q-22,-10 0,-30Z', i % 2 ? LEAF : LEAF2, 3)); }
  } else if (kind === 'fire') {
    gun(ctx, W / 2 + Math.sin(t * 23) * 4 * u, base + Math.sin(t * 31) * 3 * u, h, Math.sin(t * 17) * 4, t);
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha *= .35; ctx.fillStyle = '#E0502A'; ctx.beginPath(); ctx.ellipse(W / 2, base - h * .5, h * .45, h * .55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    for (let i = 0; i < 7; i++) { const x = W / 2 + (i - 3) * h * .14, fl = .55 + .25 * Math.sin(t * 9 + i * 1.7); withT(ctx, x, base - 10 * u, Math.sin(t * 7 + i) * 6, u * fl * (i % 2 ? .9 : 1.2), () => WAYANG_PROPS.fire(ctx, t * 1.5 + i, { progress: 1 })); }
  } else {
    gun(ctx, W / 2 + Math.sin(t * 1.6) * W * .05, base - Math.abs(Math.sin(t * 1.6)) * 30 * u, h, Math.sin(t * 1.6) * 22, t);
    for (let row = 0; row < 3; row++) { let d = `M-40,${base + 20 * u}`; for (let x = -40; x <= W + 40; x += 30) d += ` L${x},${base - (40 + row * 55) * u + Math.sin(x / (90 * u) + t * (2.4 + row * .5) + row) * 24 * u}`; d += ` L${W + 40},${base + 20 * u}Z`; ctx.save(); ctx.globalAlpha *= .75 - row * .15; fp(ctx, d, ['#2D5E7A', '#3F6A7E', '#5E8AA2'][row], 3); ctx.restore(); }
  }
  ctx.restore();
}
