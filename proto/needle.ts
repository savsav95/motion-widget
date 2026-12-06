// PURWARUPA "adegan interaktif": jarum suntik → kulit (sebelum, kejadian, sesudah).
// Belum dipakai widget. Memakai alat gambar yang sama dengan aset (src/core.ts).
import { C, sh, fl, line, circ, hl, withT, tube, clamp, lerp, easeIO, easeOut, easeBack, seg } from '../src/core';

export const W = 1080, H = 1920, DUR = 13;
type Ctx = CanvasRenderingContext2D;

// ---------------- naskah (waktu per kalimat) + kata yang ditunjuk ----------------
export const SENTS = [
  { a: 0, b: 3.8, text: 'Perawat menyiapkan jarum suntik.', call: [{ word: 'jarum', at: 'tip' }] },
  { a: 3.8, b: 8.0, text: 'Jarum menembus kulit dan masuk ke pembuluh darah.', call: [{ word: 'kulit', at: 'skin' }, { word: 'pembuluh darah', at: 'vein' }] },
  { a: 8.0, b: 13, text: 'Setelah jarum dicabut, setetes darah keluar dari bekas suntikan.', call: [{ word: 'darah', at: 'blood' }] },
];
export const SFX: [string, number, number?][] = [
  ['whoosh-soft', .1], ['whoosh', .7], ['ping', 1.85, .6], ['tick', 1.6], ['tick', 4.45], ['hit', 4.72, .7], ['pop', 4.75], ['shimmer', 5.5, .5],
  ['tick', 4.9], ['tick', 6.3], ['whoosh', 8.25], ['drop', 8.95], ['drop', 10.3, .7], ['tick', 9.9],
];

// ---------------- geometri ----------------
const ANG = 55 * Math.PI / 180, DX = -Math.cos(ANG), DY = Math.sin(ANG); // arah tusukan (ke kiri-bawah)
const PX = 520;
const yTop0 = (x: number) => 880 + 50 * Math.pow(clamp((x + 100) / 860), 2);
const PY = yTop0(PX);
const MAXD = 120; const SS = .64; // skala jarum suntik // kedalaman masuk
const veinY = (x: number) => 985 + x / 760 * 20;

// ---------------- waktu kejadian ----------------
function state(t: number) {
  const armIn = easeOut(seg(t, 0, .9));
  const synIn = easeOut(seg(t, .6, 1.8));
  const approach = easeIO(seg(t, 3.8, 4.45));
  const press = seg(t, 4.45, 4.72);
  const pierce = easeOut(seg(t, 4.72, 5.05));
  const pull = easeIO(seg(t, 8.0, 8.35));
  const away = easeIO(seg(t, 8.35, 9.1));
  let depth = MAXD * pierce * (1 - pull);
  const dent = t < 4.72 ? 16 * Math.sin(press * Math.PI / 2) : 16 * (1 - seg(t, 4.72, 4.85));
  const level = 1 - .6 * easeIO(seg(t, 5.6, 7.6));
  const xr = clamp(seg(t, 4.85, 5.3) - seg(t, 8.5, 8.9));
  // posisi ujung jarum
  const hover = 1 - approach;
  let tx = PX - DX * (dent * .5), ty = PY + dent; // saat menekan, ujung ikut turun
  if (t < 4.72) { tx = PX - DX * (200 * hover) + (1 - synIn) * 600; ty = PY - DY * (200 * hover) + dent - (1 - synIn) * 900 + Math.sin(t * 2.2) * 6 * hover; }
  else { tx = PX + DX * depth; ty = PY + DY * depth; }
  if (t > 8.35) { tx += away * 600; ty -= away * 700; }
  const blood = easeBack(seg(t, 8.7, 9.3)), trickle = easeIO(seg(t, 9.3, 11.2)), bruise = seg(t, 9.0, 10.5);
  return { armIn, synIn, depth, dent, level, xr, tx, ty, blood, trickle, bruise, hover };
}

// ---------------- latar ----------------
function drawBg(ctx: Ctx) {
  ctx.fillStyle = C.mint; ctx.fillRect(-400, -400, W + 800, H + 800);
  ctx.globalAlpha = .5; circ(ctx, 170, 300, 260, C.mint2, false); circ(ctx, 950, 620, 180, C.mint2, false); ctx.globalAlpha = 1;
  sh(ctx, `M-400,1180 L${W + 400},1180 L${W + 400},${H + 400} L-400,${H + 400} Z`, C.lav);
  fl(ctx, `M-400,1180 L${W + 400},1180 L${W + 400},1215 L-400,1215 Z`, C.lav2);
}

// ---------------- lengan ----------------
function armPath(dent: number): string {
  let d = 'M-140,' + yTop0(-140).toFixed(1);
  for (let x = -120; x <= 760; x += 10) { const y = yTop0(x) + dent * Math.exp(-Math.pow((x - PX) / 38, 2)); d += ` L${x},${y.toFixed(1)}`; }
  d += ' Q820,915 880,922 Q905,912 925,926 Q945,920 962,936 Q1012,958 1004,1008 Q996,1050 952,1052 Q885,1060 822,1080 Q800,1090 790,1095 Q330,1170 -140,1155 Z';
  return d;
}
function drawArm(ctx: Ctx, s: ReturnType<typeof state>) {
  const d = armPath(s.dent);
  sh(ctx, d, C.skin);
  fl(ctx, 'M-140,1110 Q330,1130 800,1060 L790,1095 Q330,1170 -140,1155 Z', C.skin2);
  // lengan baju digulung (supaya jelas ini lengan)
  sh(ctx, 'M-160,850 L150,860 Q175,1010 150,1175 L-160,1180 Z', C.coral);
  fl(ctx, 'M100,860 L150,860 Q175,1010 150,1175 L105,1176 Q128,1010 100,860 Z', C.coral2);
  sh(ctx, 'M120,845 Q160,840 185,850 Q205,1010 182,1185 Q150,1192 125,1185 Q148,1010 120,845 Z', C.pink2);
  line(ctx, 'M-60,880 Q-50,1000 -70,1150', 5); line(ctx, 'M40,870 Q55,1010 35,1160', 5);
  // jari tertekuk
  line(ctx, 'M962,950 Q985,985 976,1030', 5); line(ctx, 'M930,935 Q952,975 945,1040', 5);
  sh(ctx, 'M815,1000 Q875,982 918,1006 Q936,1026 912,1040 Q870,1048 818,1036 Z', C.skin);
  line(ctx, 'M890,1008 Q905,1016 902,1030', 4);
  // urat samar di permukaan
  ctx.globalAlpha = .22; tube(ctx, `M-100,1000 Q300,990 760,1012`, C.blue, 10); ctx.globalAlpha = 1;
  hl(ctx, 'M-80,905 Q200,895 420,902', 9, C.white, .55);
  // memar & darah (sesudah)
  if (s.bruise > 0) { ctx.globalAlpha = .28 * s.bruise; circ(ctx, PX - 6, PY + 18, 34, C.coral, false); ctx.globalAlpha = 1; }
}
function drawBlood(ctx: Ctx, s: ReturnType<typeof state>) {
  if (s.blood <= 0) return;
  const r = 13 * s.blood;
  if (s.trickle > 0) {
    const L = 70 * s.trickle; const ex = PX - 10 - 6 * s.trickle, ey = PY + 8 + L;
    tube(ctx, `M${PX - 4},${PY + 4} Q${PX - 14},${PY + L * .5} ${ex},${ey}`, C.red, 8);
    withT(ctx, ex, ey + 4, 0, .6 + .08 * Math.sin(s.trickle * 9), () => sh(ctx, 'M0,-22 Q16,0 12,10 Q0,22 -12,10 Q-16,0 0,-22 Z', C.red));
  }
  sh(ctx, `M${PX - r},${PY + 2} Q${PX - r},${PY - r * 1.5} ${PX},${PY - r * 1.6} Q${PX + r},${PY - r * 1.5} ${PX + r},${PY + 2} Z`, C.red);
  hl(ctx, `M${PX - r * .4},${PY - r * .9} Q${PX - r * .2},${PY - r * 1.2} ${PX + r * .1},${PY - r * 1.25}`, 4);
}

// ---------------- jarum suntik + tangan bersarung ----------------
function drawSyringe(ctx: Ctx, s: ReturnType<typeof state>, t: number) {
  const rot = -55;
  withT(ctx, s.tx, s.ty, rot, SS, () => {
    const stop = 300 + 250 * s.level, pad = stop + 290;
    // jarum
    sh(ctx, 'M0,0 L18,-5 L262,-5 L262,5 L18,5 Z', C.silver, true, 4);
    hl(ctx, 'M30,-1.5 L250,-1.5', 3, C.white, .9);
    // pangkal jarum
    sh(ctx, 'M262,-14 L300,-18 L300,18 L262,14 Z', C.green2);
    // tabung + cairan
    sh(ctx, 'M295,-38 L560,-38 L560,38 L295,38 Z', C.white);
    fl(ctx, `M299,-34 L${stop},-34 L${stop},34 L299,34 Z`, C.sky);
    ctx.globalAlpha = .55; fl(ctx, `M299,10 L${stop},10 L${stop},34 L299,34 Z`, C.sky2); ctx.globalAlpha = 1;
    for (let i = 0; i < 6; i++) line(ctx, `M${330 + i * 38},-38 L${330 + i * 38},-20`, 3);
    sh(ctx, `M${stop},-34 L${stop + 18},-34 L${stop + 18},34 L${stop},34 Z`, C.dark, true, 3);
    // sayap tabung
    sh(ctx, 'M556,-70 L574,-70 L574,70 L556,70 Z', C.white, true, 4);
    // batang pendorong
    sh(ctx, `M${stop + 18},-12 L${pad},-12 L${pad},12 L${stop + 18},12 Z`, C.grey, true, 4);
    sh(ctx, `M${pad},-46 L${pad + 16},-46 L${pad + 16},46 L${pad},46 Z`, C.grey, true, 4);
    hl(ctx, 'M310,-26 L540,-26', 6, C.white, .8);
    // tangan perawat (sarung tangan biru)
    tube(ctx, `M640,72 Q${(640 + pad) / 2 + 30},60 ${pad + 22},10`, C.sky2, 38); // ibu jari ke pendorong
    sh(ctx, 'M590,40 Q600,110 660,125 Q730,130 745,80 Q750,40 700,30 Q640,25 590,40 Z', C.sky2);
    tube(ctx, 'M600,52 Q585,95 548,78', C.sky2, 30); tube(ctx, 'M620,64 Q605,118 566,100', C.sky2, 30); // jari menjepit sayap
    fl(ctx, 'M700,40 Q745,50 740,90 Q725,118 690,122 Q730,90 700,40 Z', C.blue);
  });
  // kilau di ujung jarum
  const g = seg(t, 1.85, 2.4); if (g > 0 && g < 1) { const k = Math.sin(g * Math.PI); withT(ctx, s.tx, s.ty, g * 90, 1, () => { ctx.globalAlpha = k; sh(ctx, 'M0,-34 Q4,-4 34,0 Q4,4 0,34 Q-4,4 -34,0 Q-4,-4 0,-34 Z', C.white, false); ctx.globalAlpha = 1; }); }
}

// ---------------- tembus pandang (sinar-X) ----------------
const XC = { x: 462, y: 978, r: 150 };
function drawXray(ctx: Ctx, s: ReturnType<typeof state>, t: number) {
  if (s.xr <= 0) return;
  ctx.save();
  ctx.beginPath(); ctx.arc(XC.x, XC.y, XC.r * easeOut(s.xr), 0, Math.PI * 2); ctx.clip();
  ctx.clip(new Path2D(armPath(0)));
  ctx.globalAlpha = .93;
  ctx.fillStyle = '#FBE3D6'; ctx.fillRect(0, 700, 1080, 600);
  // lapisan kulit & lemak
  ctx.globalAlpha = 1; tube(ctx, `M150,${yTop0(150) + 16} Q420,${yTop0(420) + 14} 700,${yTop0(700) + 16}`, C.peach, 16);
  for (let i = 0; i < 14; i++) { const x = 270 + i * 24, y = 940 + (i % 3) * 10; circ(ctx, x, y, 9, C.cream2, C.yellow2, 2); }
  // pembuluh darah + sel darah mengalir
  tube(ctx, `M150,${veinY(150)} L700,${veinY(700)}`, C.red, 46);
  hl(ctx, `M160,${veinY(160) - 10} L690,${veinY(690) - 10}`, 6, C.white, .4);
  for (let i = 0; i < 10; i++) { const x = 150 + ((i * 60 - t * 70) % 560 + 560) % 560; circ(ctx, x, veinY(x) + ((i % 2) ? 7 : -6), 7, C.coral2, false); }
  // cairan obat keluar dari ujung jarum
  const push = seg(t, 5.6, 7.9);
  if (push > 0) for (let i = 0; i < 12; i++) { const k = ((t * .9 + i / 12) % 1); if (k > push + .05) continue; const x = s.tx - k * 260, y = veinY(x) + Math.sin(i * 2.1) * 9; ctx.globalAlpha = 1 - k * .7; circ(ctx, x, y, 7, C.sky, false); }
  ctx.globalAlpha = 1;
  // jarum di dalam kulit
  if (s.depth > 2) { const ex = PX + DX * s.depth, ey = PY + DY * s.depth; line(ctx, `M${PX},${PY} L${ex},${ey}`, 15); line(ctx, `M${PX},${PY} L${ex},${ey}`, 8, C.silver); }
  ctx.restore();
  // bingkai lensa
  const r = XC.r * easeOut(s.xr);
  ctx.save(); ctx.globalAlpha = s.xr;
  circ(ctx, XC.x, XC.y, r, null, C.O, 10); circ(ctx, XC.x, XC.y, r, null, C.white, 4);
  ctx.setLineDash([14, 12]); ctx.lineDashOffset = -t * 30; circ(ctx, XC.x, XC.y, r + 16, null, C.white, 4); ctx.setLineDash([]);
  ctx.restore();
}

// ---------------- efek benturan ----------------
function drawBurst(ctx: Ctx, t: number) {
  const k = seg(t, 4.72, 5.15); if (k <= 0 || k >= 1) return;
  const e = easeOut(k);
  ctx.save(); ctx.globalAlpha = 1 - k;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (.12 + i * .13); const r0 = 30 + 40 * e, r1 = 60 + 80 * e;
    tube(ctx, `M${PX + Math.cos(a) * r0},${PY + Math.sin(a) * r0} L${PX + Math.cos(a) * r1},${PY + Math.sin(a) * r1}`, i % 2 ? C.yellow : C.white, 9); }
  ctx.restore();
}

// ---------------- kamera (pelan-cepat-pelan) ----------------
function camera(t: number) {
  let z = lerp(1.2, 1.26, seg(t, 0, 3.8));
  z = lerp(z, 1.34, easeIO(seg(t, 3.8, 4.45)));
  z = lerp(z, 1.72, easeIO(seg(t, 4.45, 4.85)));
  z = lerp(z, 1.8, seg(t, 4.85, 8));
  z = lerp(z, 1.5, easeIO(seg(t, 8, 8.9)));
  z = lerp(z, 1.62, seg(t, 8.9, 13));
  const f = clamp((z - 1.2) / .5);
  const cx = lerp(690, 470, f), cy = lerp(990, 975, f);
  const sk = Math.max(0, 1 - seg(t, 4.72, 5.1)) * (t > 4.72 ? 1 : 0); const shx = Math.sin(t * 90) * 10 * sk, shy = Math.cos(t * 77) * 8 * sk;
  return { z, cx, cy, shx, shy };
}

// ---------------- subtitle + garis penunjuk ----------------
const FONT = (px: number) => `700 ${px}px "Fredoka","Inter",sans-serif`;
interface WordBox { w: string; x: number; y: number; wd: number; t: number; key?: string }
function layoutSentence(ctx: Ctx, si: number): WordBox[] {
  const S = SENTS[si]; ctx.font = FONT(62); const words = S.text.split(' ');
  const total = S.text.length; let acc = 0; const lines: WordBox[][] = [[]]; let lw = 0; const space = ctx.measureText(' ').width + 16, maxW = 900;
  for (const w of words) { const wd = ctx.measureText(w).width; if (lw + wd > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; }
    lines[lines.length - 1].push({ w, x: lw, y: 0, wd, t: S.a + .3 + (S.b - S.a - .8) * (acc / total) }); lw += wd + space; acc += w.length + 1; }
  const out: WordBox[] = []; const lh = 82, y0 = 1560 - (lines.length - 1) * lh / 2;
  lines.forEach((L, li) => { const tw = L[L.length - 1].x + L[L.length - 1].wd; const ox = (W - tw) / 2; for (const b of L) { b.x += ox; b.y = y0 + li * lh; out.push(b); } });
  for (const c of S.call) { const parts = c.word.split(' '); const i = out.findIndex((b, k) => parts.every((p, j) => out[k + j]?.w.toLowerCase().replace(/[.,]/g, '') === p)); if (i >= 0) for (let j = 0; j < parts.length; j++) out[i + j].key = c.at; }
  return out;
}
function anchorOf(key: string, s: ReturnType<typeof state>): [number, number] | null {
  if (key === 'tip') return [s.tx, s.ty];
  if (key === 'skin') return [PX, PY];
  if (key === 'vein') return s.xr > .5 ? [395, veinY(395)] : null;
  if (key === 'blood') return s.blood > .3 ? [PX - 10 - 6 * s.trickle, PY + 14 + 70 * s.trickle] : null;
  return null;
}
function drawSubs(ctx: Ctx, t: number, s: ReturnType<typeof state>, cam: ReturnType<typeof camera>) {
  const si = SENTS.findIndex(x => t >= x.a && t < x.b); if (si < 0) return;
  const S = SENTS[si]; const fade = Math.min(seg(t, S.a, S.a + .25), 1 - seg(t, S.b - .2, S.b));
  const boxes = layoutSentence(ctx, si);
  const toScreen = (x: number, y: number): [number, number] => [(x - cam.cx) * cam.z + W / 2 + cam.shx, (y - cam.cy) * cam.z + 1000 + cam.shy];
  // garis penunjuk (di belakang teks)
  for (const c of S.call) {
    const grp = boxes.filter(b => b.key === c.at); if (!grp.length) continue;
    const k = easeOut(seg(t, grp[0].t, grp[0].t + .45)) * fade; const an = anchorOf(c.at, s); if (k <= 0 || !an) continue;
    const [ax, ay] = toScreen(an[0], an[1]);
    const wx = grp[0].x + grp[0].wd / 2, wy = grp[0].y - 44;
    const mx = lerp(ax, wx, .5) + (wx > ax ? -60 : 60), my = lerp(ay, wy, .45);
    const ex = lerp(ax, wx, k), ey = lerp(ay, wy, k);
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 2);
    const d = `M${ax},${ay} Q${lerp(ax, mx, k)},${lerp(ay, my, k)} ${ex},${ey}`;
    ctx.lineCap = 'round'; ctx.strokeStyle = C.O; ctx.lineWidth = 14; ctx.stroke(new Path2D(d)); ctx.strokeStyle = C.yellow; ctx.lineWidth = 7; ctx.stroke(new Path2D(d));
    const pr = 16 + 5 * Math.sin(t * 8); circ(ctx, ax, ay, pr, null, C.yellow, 6); circ(ctx, ax, ay, 8, C.yellow, true, 4);
    ctx.restore();
  }
  // teks
  ctx.save(); ctx.globalAlpha = fade; ctx.font = FONT(62); ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const b of boxes) {
    const on = b.key && t >= b.t; const pop = on ? easeBack(seg(t, b.t, b.t + .3)) : 0; const said = t >= b.t;
    ctx.save(); ctx.translate(b.x + b.wd / 2, b.y); ctx.scale(1 + .12 * pop * (1 - seg(t, b.t + .3, b.t + .6)) + (on ? .04 : 0), 1 + .12 * pop * (1 - seg(t, b.t + .3, b.t + .6)) + (on ? .04 : 0));
    if (on) { ctx.fillStyle = C.yellow; ctx.strokeStyle = C.O; ctx.lineWidth = 5; const p = new Path2D(); (p as any).roundRect(-b.wd / 2 - 12, -40, b.wd + 24, 80, 18); ctx.fill(p); ctx.stroke(p); }
    ctx.strokeStyle = C.O; ctx.lineWidth = on ? 0 : 12; if (!on) ctx.strokeText(b.w, -b.wd / 2, 2);
    ctx.fillStyle = on ? C.O : said ? '#FFFFFF' : 'rgba(255,255,255,.75)'; ctx.fillText(b.w, -b.wd / 2, 2);
    ctx.restore();
  }
  ctx.restore();
}

// ---------------- satu frame ----------------
export function drawFrame(ctx: Ctx, t: number) {
  const s = state(t), cam = camera(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2 + cam.shx, 1000 + cam.shy); ctx.scale(cam.z, cam.z); ctx.translate(-cam.cx, -cam.cy);
  drawBg(ctx);
  ctx.save(); ctx.translate(-(1 - s.armIn) * 1200, 0);
  if (s.tx < PX + 5 && s.depth > 0) { drawSyringe(ctx, s, t); drawArm(ctx, s); } else { drawArm(ctx, s); }
  drawBlood(ctx, s);
  drawXray(ctx, s, t);
  ctx.restore();
  if (!(s.tx < PX + 5 && s.depth > 0)) drawSyringe(ctx, s, t);
  drawBurst(ctx, t);
  ctx.restore();
  drawSubs(ctx, t, s, cam);
  // fade masuk & keluar
  const f = Math.max(1 - seg(t, 0, .35), seg(t, DUR - .4, DUR)); if (f > 0) { ctx.fillStyle = `rgba(30,27,58,${f})`; ctx.fillRect(0, 0, W, H); }
}
(window as any).drawFrame = drawFrame; (window as any).DUR = DUR; (window as any).SFX = SFX;
