/**
 * Kesehatan — dunia mikro: tempat (pembuluh darah, alveolus paru, dinding lambung, usus, saraf, kulit, tulang,
 * sel lemak, gigi, hati, sel tubuh) + cerita yang berjalan menurut k (0..1): plak menumpuk, sel darah putih
 * mengejar virus, virus berkembang biak, obat bekerja, gula menempel, oksigen masuk, tar menutup alveolus, sel kanker
 * membelah, luka sembuh, kalsium menguatkan tulang, asam lambung, bakteri baik, alkohol merusak sel hati,
 * saraf menyala / meredup, vaksin melatih antibodi.
 */
import { Ctx, LK, PL, LW, paint, stroke, E, R, Pp, Blob, dot, clamp, hash, rnd, glow, alpha, shade, mix, ease, easeOut, lerp, text } from './kit';
import { drawGerm, drawSub, sparkle } from './body';

export const MICRO_SCENES = ['vessel', 'alveoli', 'stomach', 'gut', 'neuron', 'skin', 'bone', 'fatcell', 'tooth', 'liver', 'cell'] as const;
export const MICRO_STORIES = ['flow', 'plaque', 'immune', 'virus', 'medicine', 'sugar', 'oxygen', 'tar', 'cancer', 'heal', 'calcium', 'acid', 'goodbac', 'alcohol', 'fire', 'dim', 'vaccine', 'fatgrow', 'cavity', 'dehydrate'] as const;
export const MICRO_LABEL: Record<string, string> = { vessel: 'PEMBULUH DARAH', alveoli: 'ALVEOLUS PARU', stomach: 'DINDING LAMBUNG', gut: 'USUS', neuron: 'SEL SARAF', skin: 'LAPISAN KULIT', bone: 'JARINGAN TULANG', fatcell: 'SEL LEMAK', tooth: 'GIGI', liver: 'SEL HATI', cell: 'SEL TUBUH' };
export interface MicroSpec { scene?: string; story?: string; label?: boolean }
/** tempat bawaan tiap cerita */
export const STORY_SCENE: Record<string, string> = { flow: 'vessel', plaque: 'vessel', immune: 'vessel', virus: 'cell', medicine: 'vessel', sugar: 'vessel', oxygen: 'alveoli', tar: 'alveoli', cancer: 'cell', heal: 'skin', calcium: 'bone', acid: 'stomach', goodbac: 'gut', alcohol: 'liver', fire: 'neuron', dim: 'neuron', vaccine: 'vessel', fatgrow: 'fatcell', cavity: 'tooth', dehydrate: 'cell' };

const RBC = (g: Ctx, x: number, y: number, s: number, rot: number, sick = 0) => { g.save(); g.translate(x, y); g.rotate(rot); paint(g, E(0, 0, s, s * .62), mix('#e0283c', '#7a3a3a', sick), { lw: .6 }); paint(g, E(0, 0, s * .5, s * .28), shade(mix('#e0283c', '#7a3a3a', sick), -.2), { noStroke: true, a: .7 }); if (LK === 'toon') { dot(g, -s * .3, -s * .1, s * .09, '#1a1a1a'); dot(g, s * .1, -s * .1, s * .09, '#1a1a1a'); } g.restore(); };
const WBC = (g: Ctx, x: number, y: number, s: number, t: number, angry = 0) => { g.save(); g.translate(x, y); paint(g, Blob(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283, r = s * (1 + .12 * Math.sin(t * 4 + i * 2)); return [Math.cos(a) * r, Math.sin(a) * r]; }).flat()), '#f4f0ff', { lw: .7 }); paint(g, Blob([-s * .4, -s * .1, -s * .1, -s * .4, s * .3, -s * .2, s * .2, s * .2, -s * .2, s * .3]), '#b8a0e8', { lw: .4 }); if (LK === 'toon') { const ey = -s * .45; dot(g, -s * .3, ey, s * .12, '#1a1a1a'); dot(g, s * .3, ey, s * .12, '#1a1a1a'); if (angry > .3) stroke(g, q => { q.beginPath(); q.moveTo(-s * .5, ey - s * .25); q.lineTo(-s * .15, ey - s * .12); q.moveTo(s * .5, ey - s * .25); q.lineTo(s * .15, ey - s * .12); }, PL.ink, s * .07); } g.restore(); };
const PLATE = (g: Ctx, x: number, y: number, s: number, rot: number) => { g.save(); g.translate(x, y); g.rotate(rot); paint(g, Blob([-s, 0, -s * .3, -s * .5, s * .5, -s * .35, s, s * .1, s * .2, s * .45]), '#f4c46a', { lw: .4 }); g.restore(); };
const ANTI = (g: Ctx, x: number, y: number, s: number, rot: number) => { g.save(); g.translate(x, y); g.rotate(rot); stroke(g, q => { q.beginPath(); q.moveTo(0, s); q.lineTo(0, 0); q.lineTo(-s * .7, -s * .7); q.moveTo(0, 0); q.lineTo(s * .7, -s * .7); }, '#4f8cff', s * .28); dot(g, -s * .75, -s * .75, s * .18, '#ffd23f'); dot(g, s * .75, -s * .75, s * .18, '#ffd23f'); g.restore(); };

/** cerita mikro di bingkai W×H. k = kemajuan cerita 0..1. */
export function drawMicro(g: Ctx, W: number, H: number, t: number, sp: MicroSpec, k: number) {
  const story = sp.story ?? 'flow'; const sc = sp.scene ?? STORY_SCENE[story] ?? 'vessel'; const U = Math.min(W, H); const r = rnd(7);
  g.save();
  const flowX = (i: number, sp2: number) => ((i * 197.3 + t * U * sp2) % (W * 1.4)) - W * .2;
  // ---------------------------------------------------------------- tempat
  if (sc === 'vessel') {
    const top = H * .2, bot = H * .8, plq = story === 'plaque' ? ease(k) : 0;
    paint(g, R(-W, -H, W * 3, H * 3), LK === 'holo' ? '#0a1424' : LK === 'sketch' ? '#f5ecd8' : '#5a0a18', { noStroke: true });
    paint(g, R(-W, top, W * 3, bot - top), LK === 'holo' ? 'rgba(255,80,110,.12)' : LK === 'sketch' ? '#f2c9bf' : '#9a1a2c', { noStroke: true });
    const wallC = LK === 'sketch' ? '#e89a8a' : '#ff8fa3';
    paint(g, Blob([-W * .2, top, W * .3, top + U * .02, W * .7, top - U * .02, W * 1.2, top, W * 1.2, top - U * .1, -W * .2, top - U * .1]), wallC);
    paint(g, Blob([-W * .2, bot, W * .3, bot - U * .02, W * .7, bot + U * .02, W * 1.2, bot, W * 1.2, bot + U * .1, -W * .2, bot + U * .1]), wallC);
    if (plq > 0) { // plak kuning menebal & menyempitkan
      const ph = (bot - top) * .36 * plq;
      paint(g, Blob([W * .2, top, W * .4, top + ph, W * .55, top + ph * 1.1, W * .75, top + ph * .6, W * .9, top]), '#f2c94c');
      paint(g, Blob([W * .25, bot, W * .45, bot - ph * .9, W * .6, bot - ph * 1.15, W * .8, bot - ph * .5, W * .95, bot]), '#f2c94c');
      for (let i = 0; i < 14; i++) dot(g, W * (.3 + r() * .5), (r() < .5 ? top + ph * r() * .9 : bot - ph * r() * .9), U * .012, '#ffe9a0', .8);
      if (k > .75 && LK === 'toon') text(g, '!', W * .55, H * .5 - U * .02, U * .12, '#ffd23f', 'center', '900');
    }
    const n = 22, sp2 = story === 'plaque' ? lerp(.22, .05, plq) : .22;
    for (let i = 0; i < n; i++) { let x = flowX(i, sp2 * (1 + (i % 3) * .1)), y = lerp(top + U * .06, bot - U * .06, hash(i * 3.1)); if (plq > 0 && x > W * .3 && x < W * .85) y = lerp(H / 2, y, 1 - plq * .6); RBC(g, x, y, U * .045, t * .8 + i, story === 'sugar' ? k * .5 : 0); }
    if (story === 'immune' || story === 'vaccine') {
      const vx = W * (.75 - .5 * ease(clamp(k * 1.3))) + Math.sin(t * 3) * U * .02, vy = H / 2 + Math.cos(t * 2) * U * .04, wx = lerp(-U * .2, vx - U * .08, ease(clamp(k * 1.25)));
      const dead = clamp((k - .75) * 4);
      if (story === 'vaccine') for (let i = 0; i < 9; i++) ANTI(g, lerp(W * (.1 + i * .1), vx + Math.cos(i) * U * .1, ease(clamp(k * 1.4 - i * .05))), lerp(H * (.3 + (i % 3) * .2), vy + Math.sin(i) * U * .1, ease(clamp(k * 1.4 - i * .05))), U * .03, i + t);
      if (dead < 1) { g.save(); g.globalAlpha *= 1 - dead; drawGerm(g, 'virus', vx, vy, U * .06 * (1 - dead * .5), t); g.restore(); }
      if (story === 'immune') WBC(g, wx, vy, U * .1, t, 1); if (dead > 0) for (let i = 0; i < 6; i++) sparkle(g, vx + Math.cos(i) * U * .1 * dead, vy + Math.sin(i * 2) * U * .1 * dead, U * .02, '#ffd23f');
    }
    if (story === 'sugar') for (let i = 0; i < Math.floor(8 + k * 26); i++) drawSub(g, 'sugar', flowX(i * 1.7 + 50, .2), lerp(top + U * .05, bot - U * .05, hash(i * 7.7)), U * .025, t, 1, i);
    if (story === 'medicine') { const cx = lerp(-U * .1, W * .45, ease(clamp(k * 2))), open = clamp((k - .5) * 3); if (open < 1) { g.save(); g.globalAlpha *= 1 - open; drawSub(g, 'medicine', cx, H / 2, U * .12, 0, 1, .3); g.restore(); } for (let i = 0; i < 26 * open; i++) { const a = i * 2.4, d = U * (.05 + open * .35 * hash(i)); dot(g, cx + Math.cos(a) * d, H / 2 + Math.sin(a) * d * .7, U * .01, i % 2 ? '#ffffff' : '#ff8fa3', 1 - open * .4); } }
    if (story === 'flow') for (let i = 0; i < 6; i++) PLATE(g, flowX(i * 3 + 11, .26), lerp(top + U * .08, bot - U * .08, hash(i * 9.1)), U * .02, t + i);
  } else if (sc === 'alveoli') {
    paint(g, R(-W, -H, W * 3, H * 3), LK === 'holo' ? '#0a1424' : '#ffd8dc', { noStroke: true });
    const tar = story === 'tar' ? ease(k) : 0; const cells: [number, number, number][] = [[.3, .38, .2], [.62, .34, .22], [.45, .66, .2], [.78, .66, .17], [.15, .7, .15], [.9, .3, .13]];
    cells.forEach(([cx, cy, cr], i) => { const br = 1 + .06 * Math.sin(t * 1.6 + i) * (1 - tar * .8); const x = W * cx, y = H * cy, rr = U * cr * br;
      paint(g, E(x, y, rr, rr * .92), mix('#ff9fb0', '#4a3a3a', tar * .8), { lw: .8 }); paint(g, E(x - rr * .1, y - rr * .1, rr * .72, rr * .66), mix('#ffd8e0', '#5a4a48', tar * .85), { noStroke: true, a: .8 });
      stroke(g, q => { q.beginPath(); for (let j = 0; j < 5; j++) { const a = j * 1.3 + i; q.moveTo(x + Math.cos(a) * rr * .9, y + Math.sin(a) * rr * .9); q.quadraticCurveTo(x + Math.cos(a + .6) * rr * .6, y + Math.sin(a + .6) * rr * .6, x + Math.cos(a + 1.1) * rr * .92, y + Math.sin(a + 1.1) * rr * .92); } }, '#d8283c', LW * .5, .6);
      if (tar > 0) for (let j = 0; j < 10 * tar; j++) dot(g, x + (hash(i * 9 + j) - .5) * rr * 1.4, y + (hash(i * 5 + j * 3) - .5) * rr * 1.3, U * .012 * (1 + hash(j)), '#1a120c', .85);
      if (LK === 'toon' && i < 3) { const sad = tar > .4; dot(g, x - rr * .25, y - rr * .1, rr * .07, '#1a1a1a'); dot(g, x + rr * .25, y - rr * .1, rr * .07, '#1a1a1a'); stroke(g, q => { q.beginPath(); q.arc(x, y + rr * (sad ? .35 : .1), rr * .18, sad ? Math.PI * 1.15 : .2, sad ? Math.PI * 1.85 : Math.PI - .2); }, PL.ink, rr * .05); } });
    const subK = story === 'tar' ? 'smoke' : 'oxygen';
    for (let i = 0; i < 26; i++) { const u = ((t * .18 + hash(i * 3.3)) % 1), c = cells[i % cells.length]; const x = lerp(W * .5, W * c[0], u), y = lerp(-U * .1, H * c[1], u); drawSub(g, subK, x, y, U * (subK === 'smoke' ? .05 : .025), t, 1 - u * .5, i); }
    if (story === 'oxygen') for (let i = 0; i < 12; i++) RBC(g, flowX(i, .12), H * .9 + Math.sin(i) * U * .03, U * .035, i, 0);
  } else if (sc === 'stomach' || sc === 'gut') {
    const base = sc === 'gut' ? '#ffb3a0' : '#ff9d7a'; paint(g, R(-W, -H, W * 3, H * 3), LK === 'holo' ? '#0a1424' : shade(base, .3), { noStroke: true });
    // vili / lipatan
    for (let i = 0; i < 9; i++) { const x = W * (i + .5) / 9, h = U * (sc === 'gut' ? .3 : .18) * (1 + .1 * Math.sin(t * 2 + i)); paint(g, Blob([x - U * .05, H, x - U * .045, H - h, x, H - h - U * .04, x + U * .045, H - h, x + U * .05, H]), base, { lw: .7 }); }
    if (story === 'acid') { const lvl = lerp(H * .78, H * .45, ease(k)); paint(g, R(-W, lvl, W * 3, H), 'rgba(200,230,60,.45)', { noStroke: true }); for (let i = 0; i < 16; i++) dot(g, W * hash(i), lvl + ((t * U * .05 + i * 30) % (H - lvl)), U * .01, '#e8ff7a', .8); if (k > .5) for (let i = 0; i < 4; i++) paint(g, E(W * (.2 + i * .2), H * .86, U * .03, U * .015), '#a8281c', { a: (k - .5) * 2 }); }
    if (story === 'goodbac') { const good = ease(k); for (let i = 0; i < 14; i++) { const isGood = hash(i * 2.2) < .35 + good * .5; const x = W * hash(i * 4.4), y = H * (.25 + hash(i * 1.9) * .45) + Math.sin(t + i) * U * .02; g.save(); g.translate(x, y); g.rotate(i); paint(g, R(-U * .04, -U * .015, U * .08, U * .03, U * .015), isGood ? '#5ad86a' : '#a46ad8', { lw: .4 }); if (LK === 'toon') { dot(g, -U * .012, -U * .002, U * .004, '#1a1a1a'); dot(g, U * .012, -U * .002, U * .004, '#1a1a1a'); } g.restore(); } }
    if (story === 'flow' || story === 'sugar') for (let i = 0; i < 14; i++) drawSub(g, story === 'sugar' ? 'sugar' : i % 2 ? 'nutrient' : 'fiber', W * hash(i * 3), ((t * U * .06 + i * 70) % (H * .8)), U * .03, t, 1, i);
  } else if (sc === 'neuron') {
    paint(g, R(-W, -H, W * 3, H * 3), LK === 'holo' ? '#06101e' : LK === 'sketch' ? '#f5ecd8' : '#1a1438', { noStroke: true });
    const fire = story === 'dim' ? 1 - ease(k) * .85 : 1; const nodes: [number, number][] = [[.2, .3], [.55, .22], [.85, .4], [.35, .7], [.7, .75], [.1, .62]];
    const links = [[0, 1], [1, 2], [0, 3], [3, 4], [1, 4], [2, 4], [5, 3], [5, 0]];
    links.forEach(([a, b], i) => { const A = nodes[a], B = nodes[b]; stroke(g, q => { q.beginPath(); q.moveTo(W * A[0], H * A[1]); q.quadraticCurveTo(W * (A[0] + B[0]) / 2 + Math.sin(i) * U * .08, H * (A[1] + B[1]) / 2, W * B[0], H * B[1]); }, '#b89aff', LW * 1.2, .7);
      const u = (t * .8 * fire + i * .37) % 1; if (hash(i + Math.floor(t * .8 * fire + i * .37) * 3.1) < fire) { const x = lerp(W * A[0], W * B[0], u), y = lerp(H * A[1], H * B[1], u) + Math.sin(u * Math.PI) * Math.sin(i) * U * .04; glow(g, x, y, U * .05, '255,230,120', .8 * fire); dot(g, x, y, U * .01, '#fff6c0'); } });
    nodes.forEach(([x, y], i) => { paint(g, Blob(Array.from({ length: 8 }, (_, j) => { const a = j / 8 * 6.283, rr = U * (.05 + (j % 2) * .025); return [W * x + Math.cos(a) * rr, H * y + Math.sin(a) * rr]; }).flat()), mix('#7a5ad8', '#4a4a5a', 1 - fire), { lw: .6 }); dot(g, W * x, H * y, U * .02, '#ffd8ff', .9); if (fire > .5) glow(g, W * x, H * y, U * .09, '180,140,255', .25 * fire); });
    if (story === 'dim' && k > .4) for (let i = 0; i < 5; i++) text(g, 'z', W * (.6 + i * .05), H * (.3 - i * .04) - ((t * U * .02) % (U * .1)), U * (.04 + i * .01), '#c8c8ff', 'center', '800');
  } else if (sc === 'skin') {
    paint(g, R(-W, -H, W * 3, H * 3), LK === 'holo' ? '#0a1424' : '#ffe9dc', { noStroke: true });
    const layers: [number, string][] = [[.3, '#f4c0a0'], [.5, '#ffd0b8'], [.75, '#ffe8a8']];
    layers.forEach(([y, c], i) => paint(g, R(-W, H * y, W * 3, H), c, { lw: .6 }));
    const heal = story === 'heal' ? ease(k) : 0; const gap = U * .12 * (1 - heal);
    if (story === 'heal') { paint(g, Pp([W * .5 - gap, H * .3, W * .5 + gap, H * .3, W * .5, H * .52]), '#c8283c', { a: 1 - heal * .3 }); for (let i = 0; i < 12 * heal; i++) PLATE(g, W * .5 + (hash(i) - .5) * gap * 1.6, H * .36 + hash(i * 3) * U * .08, U * .02, i); if (heal > .7) for (let i = 0; i < 4; i++) sparkle(g, W * (.4 + i * .07), H * .25, U * .025, '#ffd23f'); }
    for (let i = 0; i < 8; i++) stroke(g, q => { q.beginPath(); q.moveTo(W * (i + .5) / 8, H * .3); q.lineTo(W * (i + .5) / 8 + U * .01, H * .14); }, '#8a5a3a', LW * .5);
  } else if (sc === 'bone') {
    const cal = story === 'calcium' ? ease(k) : 0, weak = story === 'dim' ? k : 0;
    paint(g, R(-W, -H, W * 3, H * 3), LK === 'holo' ? '#0a1424' : '#fff3e0', { noStroke: true });
    for (let i = 0; i < 40; i++) { const x = W * hash(i * 1.3), y = H * hash(i * 2.9), rr = U * (.03 + hash(i) * .04) * (1 - cal * .55); paint(g, E(x, y, rr, rr * .8, i), mix('#e8d8b8', '#fff', cal * .2), { lw: .5 }); paint(g, E(x, y, rr * .6, rr * .48, i), '#fbf3e2', { noStroke: true, a: .9 }); }
    if (story === 'calcium') for (let i = 0; i < 20; i++) { const u = (t * .25 + hash(i * 6)) % 1; drawSub(g, 'calcium', W * hash(i * 8.8), lerp(-U * .05, H * hash(i * 4.4), u), U * .025, t, 1 - u * .3, i); }
    if (weak) stroke(g, q => { q.beginPath(); q.moveTo(W * .3, H * .2); q.lineTo(W * .45, H * .45); q.lineTo(W * .4, H * .6); q.lineTo(W * .6, H * .85); }, '#5a3a2a', LW * 1.4, weak);
  } else if (sc === 'fatcell') {
    const gro = story === 'fatgrow' ? ease(k) : story === 'flow' ? 0 : .3;
    paint(g, R(-W, -H, W * 3, H * 3), LK === 'holo' ? '#0a1424' : '#ffeec8', { noStroke: true });
    for (let i = 0; i < 12; i++) { const x = W * ((i % 4) + .5) / 4 + (hash(i) - .5) * U * .05, y = H * (Math.floor(i / 4) + .5) / 3, rr = U * (.08 + gro * .07 + hash(i * 2) * .02); paint(g, E(x, y, rr, rr * .92), '#ffd54a', { lw: .7 }); dot(g, x - rr * .3, y - rr * .3, rr * .18, '#fff3b0', .8); if (LK === 'toon' && i % 3 === 0) { dot(g, x - rr * .2, y, rr * .08, '#1a1a1a'); dot(g, x + rr * .2, y, rr * .08, '#1a1a1a'); } }
    if (story === 'fatgrow') for (let i = 0; i < 16; i++) drawSub(g, i % 2 ? 'fat' : 'sugar', flowX(i * 2.3, .1), H * hash(i * 5.5), U * .025, t, 1, i);
  } else if (sc === 'tooth') {
    const cav = story === 'cavity' ? ease(k) : 0; paint(g, R(-W, -H, W * 3, H * 3), LK === 'holo' ? '#0a1424' : '#ffd0d8', { noStroke: true });
    paint(g, R(-W, H * .7, W * 3, H), '#ff8fa3', { lw: .8 });
    const tx = W / 2, ty = H * .45, s = U * .3; paint(g, Blob([tx - s, ty - s * .6, tx - s * .5, ty - s * .9, tx, ty - s * .7, tx + s * .5, ty - s * .9, tx + s, ty - s * .6, tx + s * .8, ty + s * .5, tx + s * .5, ty + s * 1.2, tx + s * .2, ty + s * .5, tx - s * .2, ty + s * .5, tx - s * .5, ty + s * 1.2, tx - s * .8, ty + s * .5]), mix('#fffdf3', '#f0e0b0', cav * .5), { lw: 1.2 });
    if (cav) { paint(g, E(tx + s * .25, ty - s * .55, s * .22 * cav, s * .3 * cav), '#3a2418'); for (let i = 0; i < 10; i++) drawGerm(g, 'bacteria', tx + Math.cos(i * .63 + t * .3) * s * (1.1 + .2 * hash(i)), ty - s * .7 + Math.sin(i * .63 + t * .3) * s * .4, U * .018, t + i); }
    for (let i = 0; i < 10 * (story === 'cavity' ? 1 : 0); i++) drawSub(g, 'sugar', W * hash(i * 3.1), ((t * U * .08 + i * 50) % (H * .5)), U * .022, t, 1, i);
    if (LK === 'toon') { const sad = cav > .4; dot(g, tx - s * .3, ty - s * .1, s * .07, '#1a1a1a'); dot(g, tx + s * .3, ty - s * .1, s * .07, '#1a1a1a'); stroke(g, q => { q.beginPath(); q.arc(tx, ty + s * (sad ? .3 : .05), s * .18, sad ? Math.PI * 1.15 : .2, sad ? Math.PI * 1.85 : Math.PI - .2); }, PL.ink, s * .05); }
  } else if (sc === 'liver') {
    const dmg = story === 'alcohol' ? ease(k) : story === 'fatgrow' ? ease(k) * .6 : 0; paint(g, R(-W, -H, W * 3, H * 3), LK === 'holo' ? '#0a1424' : '#f4c8b0', { noStroke: true });
    for (let i = 0; i < 16; i++) { const x = W * ((i % 4) + .5) / 4 + (i % 2) * U * .04, y = H * (Math.floor(i / 4) + .5) / 4, rr = U * .1; const hurt = hash(i * 3.7) < dmg; paint(g, Pp(Array.from({ length: 6 }, (_, j) => [x + Math.cos(j * 1.047) * rr, y + Math.sin(j * 1.047) * rr]).flat()), hurt ? mix('#b8473f', '#5a3a36', dmg) : '#c8604f', { lw: .6 }); dot(g, x, y, rr * .25, hurt ? '#2a1a18' : '#7a2a24', .8); if (story === 'fatgrow' && hurt) dot(g, x + rr * .3, y + rr * .2, rr * .25, '#ffd54a'); }
    if (story === 'alcohol') for (let i = 0; i < 18; i++) drawSub(g, 'alcohol', flowX(i * 1.9, .12), H * hash(i * 6.6), U * .03, t, 1, i);
  } else { // sel tubuh umum
    paint(g, R(-W, -H, W * 3, H * 3), LK === 'holo' ? '#0a1424' : LK === 'sketch' ? '#f5ecd8' : '#d8f0ff', { noStroke: true });
    const cnt = story === 'cancer' ? 1 + Math.floor(ease(k) * 7) : 5, dry = story === 'dehydrate' ? ease(k) : 0;
    for (let i = 0; i < 8; i++) { if (story === 'cancer' && i >= cnt) break; const bad = story === 'cancer'; const x = W * (.2 + (i % 4) * .2) + (bad ? Math.sin(t + i) * U * .01 : 0), y = H * (.35 + Math.floor(i / 4) * .32), rr = U * .11 * (1 - dry * .35) * (bad && i === cnt - 1 ? ease(clamp((k * 7) % 1 * 1.5)) : 1);
      if (rr <= 0) continue; paint(g, Blob(Array.from({ length: 8 }, (_, j) => { const a = j / 8 * 6.283, q = rr * (1 + (bad ? .2 : .05) * Math.sin(j * 3 + i + t)); return [x + Math.cos(a) * q, y + Math.sin(a) * q * (dry ? 1 - dry * .2 * Math.abs(Math.sin(j)) : 1)]; }).flat()), bad ? '#b86ad8' : mix('#8fd8ff', '#d8c8a0', dry), { lw: .7 }); dot(g, x, y, rr * .32, bad ? '#5a1a7a' : '#3a7ab8', .9);
      if (LK === 'toon' && !bad) { dot(g, x - rr * .3, y - rr * .45, rr * .07, '#1a1a1a'); dot(g, x + rr * .3, y - rr * .45, rr * .07, '#1a1a1a'); } }
    if (story === 'virus') { const nv = Math.floor(1 + ease(k) * 18); for (let i = 0; i < nv; i++) { const a = i * 2.4 + t * .2, d = U * (.05 + i * .022); drawGerm(g, 'virus', W * .45 + Math.cos(a) * d, H * .5 + Math.sin(a) * d * .7, U * .035, t + i); } }
    if (story === 'dehydrate') for (let i = 0; i < 10 * (1 - dry); i++) drawSub(g, 'water', W * hash(i * 2), H * hash(i * 7), U * .03, t, 1, i);
  }
  if (sp.label !== false && MICRO_LABEL[sc]) { const px = U * .052; g.save(); g.font = `800 ${px}px ${PL.font}`; const w = g.measureText(MICRO_LABEL[sc]).width + px * 1.6; const lx = W / 2 - w / 2, ly = H > W ? H * .09 : U * .06; const la = clamp(k * 6); g.globalAlpha *= la; paint(g, R(lx, ly, w, px * 1.9, px * .95), alpha('#0b1424', .72), { noStroke: true }); paint(g, E(lx + px * .75, ly + px * .95, px * .22, px * .22), '#7ae0ff', { noStroke: true }); text(g, MICRO_LABEL[sc], W / 2 + px * .15, ly + px * 1.32, px, '#ffffff', 'center', '800'); g.restore(); }
  g.restore();
}
