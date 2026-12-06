// @ts-nocheck
// Diadaptasi dari Lemo-Opuscar (styles/scratch-film/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Film goresan: setiap gambar digores jarum di emulsi hitam, diwarnai pewarna transparan, digambar ulang 15 kali per detik (garis "mendidih").
// base.js + creatures.js + shots.js + main.js digabung dalam make(); kartu judul/penutup lewat OVR.
export const OVR = { title: [] as string[], end: [] as string[], vert: false, intro: false };
let FILM = null;
function make() {
// The Night Climb — base: maths and the scratched marks (needle lines, dye, hatching), shared by every scratch-film page: no film props (perforations, frame lines) are drawn.
// Every mark is drawn in screen space from projected points, so one engine draws a 1 mm eye at 500 px/mm and a whole
// workbench at 2 px/mm. Widths come from the world (mm × px/mm); the hand's tremble (boil) is in screen pixels.

const W = 1920, H = 1080;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function rng(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ss = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const eo = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const ei = x => Math.pow(clamp(x, 0, 1), 3);
const eio = x => { x = clamp(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const elog = (a, b, u) => Math.exp(lerp(Math.log(a), Math.log(b), u));
function h1(n){ const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
let R = rng(1);
const rr = (a, b) => a + (b - a) * R();
const rs = seed => { R = rng(seed); };

const CREAM = '#fff4dc', BLUE = '#2f86ff', RED = '#ff3220', YEL = '#ffc81c', GREEN = '#46d65a', TEAL = '#1fb39a', INK = '#030202';

let G = null;                            // the context being drawn into
const setG = g => { G = g; };

// ---------------- vectors & the line camera ----------------
const v3 = (x, y, z) => [x, y, z];
const vsub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const vadd = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const vmul = (a, s) => [a[0]*s, a[1]*s, a[2]*s];
const vdot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const vcross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const vnorm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
const vlerp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// camera from position, look-at target, roll (rad), focal length in px; screen offset ox/oy for split screens
function cam(pos, tgt, roll = 0, f = 1500, ox = 960, oy = 540, upw = [0, 0, 1]){
  const fw = vnorm(vsub(tgt, pos));
  let rt = vcross(fw, upw); if (Math.hypot(...rt) < 1e-6) rt = [1, 0, 0]; rt = vnorm(rt);
  let up = vcross(rt, fw);
  const c = Math.cos(roll), s = Math.sin(roll);
  const r2 = vadd(vmul(rt, c), vmul(up, s)), u2 = vadd(vmul(up, c), vmul(rt, -s));
  return { pos, fw, rt: r2, up: u2, f, ox, oy, near: Math.max(.3, .05 * Math.hypot(...vsub(tgt, pos))) };
}
// orbit helper: camera at distance d from target, elevation el (rad above the plane), azimuth az (rad, 0 = from −Y)
function orbit(tgt, d, el, az, roll = 0, f = 1500){
  const p = [tgt[0] + d * Math.cos(el) * Math.sin(az), tgt[1] - d * Math.cos(el) * Math.cos(az), tgt[2] + d * Math.sin(el)];
  return cam(p, tgt, roll, f);
}
function pr(C, p){
  const d = vsub(p, C.pos), z = vdot(d, C.fw);
  if (z < C.near) return null;
  const k = C.f / z;
  return [C.ox + vdot(d, C.rt) * k, C.oy - vdot(d, C.up) * k, k];
}
// project a 3D polyline, clipping against the near plane; returns screen points (with scale in [2])
function prl(C, P){
  const out = [];
  let prev = null, pz = 0;
  for (const p of P){
    const z = vdot(vsub(p, C.pos), C.fw);
    if (prev){
      if ((pz < C.near) !== (z < C.near)){
        const t = (C.near - pz) / (z - pz); const q = vlerp(prev, p, t); const s = pr(C, vadd(q, vmul(C.fw, 1e-3)));
        if (s) out.push(s);
      }
    }
    if (z >= C.near) out.push(pr(C, p));
    prev = p; pz = z;
  }
  return out;
}
const scaleAt = (C, p) => { const s = pr(C, p); return s ? s[2] : 0; };

// ---------------- splines & marks ----------------
function spline(P, step = 4){
  if (P.length < 2) return P.slice();
  if (P.length === 2){ const d = Math.hypot(P[1][0]-P[0][0], P[1][1]-P[0][1]), n = Math.max(1, Math.min(200, Math.ceil(d / step))); const out = []; for (let k = 0; k <= n; k++) out.push([lerp(P[0][0], P[1][0], k/n), lerp(P[0][1], P[1][1], k/n)]); return out; }
  const out = [];
  for (let i = 0; i < P.length - 1; i++){
    const p0 = P[Math.max(0, i-1)], p1 = P[i], p2 = P[i+1], p3 = P[Math.min(P.length-1, i+2)];
    const d = Math.hypot(p2[0]-p1[0], p2[1]-p1[1]); const n = Math.max(1, Math.min(200, Math.ceil(d / step)));
    for (let k = 0; k < n; k++){
      const t = k/n, t2 = t*t, t3 = t2*t;
      out.push([.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
                .5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);
    }
  }
  out.push(P[P.length-1]); return out;
}
function onScreen(P, m = 200){ let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P){ if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } return x1 > -m && x0 < W + m && y1 > -m && y0 < H + m; }
// A needle line: near-parallel passes, uneven width, skips, chipped edges, an overshoot tail. w in px.
function scratch(P, o = {}){
  if (P.length < 2 || !onScreen(P)) return;
  let w = o.w ?? 3, A = o.a ?? 1;
  if (w < .7){ A *= w / .7; w = .7; }
  const passes = o.passes ?? (w > 1.6 ? 3 : 2), col = o.col ?? CREAM, jit = o.jit ?? clamp(w * .7, .25, 5);
  const pts = spline(P, Math.max(2, Math.min(6, w * 1.5)));
  G.strokeStyle = col; G.fillStyle = col; G.lineCap = 'round';
  for (let ps = 0; ps < passes; ps++){
    const off = (ps === 0 ? 0 : rr(-1, 1)) * jit, drift = rr(-1, 1) * jit * .6, ph = R() * 100;
    let skip = 0;
    G.globalAlpha = A * (ps === 0 ? .95 : .5 + R() * .4);
    for (let i = 1; i < pts.length; i++){
      const a = pts[i-1], b = pts[i];
      const dx = b[0]-a[0], dy = b[1]-a[1]; const l = Math.hypot(dx, dy) || 1; const nx = -dy/l, ny = dx/l;
      const u = i / pts.length;
      const oo = off + drift * Math.sin(u*6 + ph) + (R() - .5) * jit * .35;
      if (skip > 0){ skip--; continue; }
      if (!o.solid && R() < .012){ skip = 1 + (R()*4|0); continue; }
      const ww = w * (ps === 0 ? 1 : .45) * (.55 + R()*.75) * (o.even ? 1 : (.65 + .35*Math.sin(u*Math.PI)));
      G.lineWidth = Math.max(.6, ww);
      G.beginPath(); G.moveTo(a[0]+nx*oo, a[1]+ny*oo); G.lineTo(b[0]+nx*oo, b[1]+ny*oo); G.stroke();
      if (w > 2.5 && R() < (w > 12 ? .012 : .03)){
        const s = rr(.5, 1.1) * Math.min(w, 7), sd = R() < .5 ? -1 : 1;
        G.beginPath(); G.moveTo(b[0]+nx*oo, b[1]+ny*oo);
        G.lineTo(b[0]+nx*(oo+sd*s*1.3)+dx/l*s, b[1]+ny*(oo+sd*s*1.3)+dy/l*s);
        G.lineTo(b[0]+dx/l*s*2, b[1]+dy/l*s*2); G.closePath(); G.fill();
      }
    }
  }
  if (o.tail !== false && R() < .55 && pts.length > 6){
    const e = pts[pts.length-1], d = pts[pts.length-6];
    const dx = e[0]-d[0], dy = e[1]-d[1], l = Math.hypot(dx, dy) || 1, k = rr(4, 14) * Math.min(4, w);
    G.globalAlpha = .7 * A; G.lineWidth = Math.max(.6, w * .3);
    G.beginPath(); G.moveTo(e[0], e[1]); G.lineTo(e[0]+dx/l*k+rr(-2,2), e[1]+dy/l*k+rr(-2,2)); G.stroke();
  }
  G.globalAlpha = 1;
}
// transparent dye laid with a brush: streaky bristles along a path. w = band width px.
function dye(P, o = {}){
  if (P.length < 2 || !onScreen(P)) return;
  const w = o.w ?? 18, col = o.col, n = o.n ?? 8, a0 = o.a ?? .55, lw0 = o.lw ?? Math.max(1, w / n * 1.3);
  const pts = spline(P, 3);
  G.strokeStyle = col; G.lineCap = 'round'; G.lineJoin = 'round';
  for (let k = 0; k < n; k++){
    const off = (n > 1 ? (k/(n-1) - .5) : 0) * w + rr(-1, 1) * w * .12;
    G.lineWidth = lw0 * rr(.6, 1.4); G.globalAlpha = a0 * rr(.4, 1);
    const start = R() * .08, end = 1 - R() * .1;
    G.beginPath(); let first = true;
    for (let i = 1; i < pts.length; i++){
      const u = i / pts.length; if (u < start || u > end) continue;
      const a = pts[i-1], b = pts[i]; const dx = b[0]-a[0], dy = b[1]-a[1]; const l = Math.hypot(dx, dy) || 1;
      const taper = Math.sin(Math.PI * clamp((u-start)/(end-start), 0, 1));
      const oo = off * (.4 + .6*taper);
      const x = b[0] - dy/l*oo, y = b[1] + dx/l*oo;
      if (first){ G.moveTo(x, y); first = false; } else G.lineTo(x, y);
    }
    G.stroke();
  }
  G.globalAlpha = 1;
}
// fill a polygon by back-and-forth hatching that overshoots the edge (dye or scratched light)
function clipRect(P, x0 = -60, y0 = -60, x1 = W + 60, y1 = H + 60){
  const edge = (P, inside, inter) => { const out = []; for (let i = 0; i < P.length; i++){ const a = P[i], b = P[(i + 1) % P.length]; const ia = inside(a), ib = inside(b); if (ia) out.push(a); if (ia !== ib) out.push(inter(a, b)); } return out; };
  const ix = (x) => (a, b) => { const t = (x - a[0]) / (b[0] - a[0]); return [x, a[1] + (b[1] - a[1]) * t]; };
  const iy = (y) => (a, b) => { const t = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, y]; };
  P = edge(P, p => p[0] >= x0, ix(x0)); if (P.length < 3) return P;
  P = edge(P, p => p[0] <= x1, ix(x1)); if (P.length < 3) return P;
  P = edge(P, p => p[1] >= y0, iy(y0)); if (P.length < 3) return P;
  return edge(P, p => p[1] <= y1, iy(y1));
}
function hatch(p, col, o = {}){
  if (p.length < 3 || !onScreen(p)) return;
  p = clipRect(p); if (p.length < 3) return;
  const ang = o.ang ?? rr(-.6, .6), gap = o.gap ?? 8, a = o.a ?? .6, lw = o.lw ?? [1.2, 3.4];
  let cx = 0, cy = 0; p.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= p.length; cy /= p.length;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const proj = p.map(q => { const x = q[0]-cx, y = q[1]-cy; return [x*ca + y*sa, -x*sa + y*ca]; });
  let dmin = 1e9, dmax = -1e9; proj.forEach(q => { dmin = Math.min(dmin, q[1]); dmax = Math.max(dmax, q[1]); });
  if (dmax - dmin > 6000) return;
  const span = d => { let lo = 1e9, hi = -1e9, c = 0; for (let i = 0; i < proj.length; i++){ const A = proj[i], B = proj[(i+1)%proj.length]; if ((A[1]-d)*(B[1]-d) <= 0 && A[1] !== B[1]){ const x = A[0]+(d-A[1])/(B[1]-A[1])*(B[0]-A[0]); lo = Math.min(lo, x); hi = Math.max(hi, x); c++; } } return c < 2 ? null : [lo, hi]; };
  const toXY = (t, d) => [cx + t*ca - d*sa, cy + t*sa + d*ca];
  const ov = o.over ?? Math.min(14, gap * 1.6);
  G.strokeStyle = col; G.lineJoin = 'round'; G.lineCap = 'round';
  for (let pass = 0; pass < (o.passes ?? 2); pass++){
    const zz = []; let flip = pass % 2;
    for (let d = dmin + gap*R(); d < dmax; d += gap*rr(.6, 1.4)){
      const s = span(d); if (!s) continue;
      const t0 = s[0] - rr(0, ov), t1 = s[1] + rr(0, ov);
      if (flip){ zz.push(toXY(t1, d+rr(-1,1))); zz.push(toXY(t0, d+rr(-1,1))); }
      else     { zz.push(toXY(t0, d+rr(-1,1))); zz.push(toXY(t1, d+rr(-1,1))); }
      flip ^= 1;
    }
    for (let b = 0; b < (o.strands ?? 2); b++){
      const oo = rr(-2, 2);
      G.lineWidth = rr(lw[0], lw[1]); G.globalAlpha = a * rr(.45, .9);
      G.beginPath(); zz.forEach((q, i) => i ? G.lineTo(q[0]+oo, q[1]-oo) : G.moveTo(q[0]+oo, q[1]-oo)); G.stroke();
    }
  }
  G.globalAlpha = 1;
}
function fillPoly(P, col, a = 1){ if (P.length < 3 || P.some(q => q[0] !== q[0])) return; G.globalAlpha = a; G.fillStyle = col; G.beginPath(); P.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.closePath(); G.fill(); G.globalAlpha = 1; }
function fillPolys(list, col, a = 1){ G.globalAlpha = a; G.fillStyle = col; G.beginPath(); for (const P of list){ if (P.length < 3) continue; P.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.closePath(); } G.fill(); G.globalAlpha = 1; }
function disc(x, y, r, col, a = 1){ G.globalAlpha = a; G.fillStyle = col; G.beginPath(); G.arc(x, y, Math.max(.3, r), 0, 7); G.fill(); G.globalAlpha = 1; }
function glow(x, y, r, col, a = 1){ const g = G.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); G.globalAlpha = a; G.fillStyle = g; G.fillRect(x - r, y - r, 2*r, 2*r); G.globalAlpha = 1; }
// circle in 3D (centre, axis vectors a, b) → points
function circ3(c, a, b, n = 36, a0 = 0, a1 = Math.PI * 2){ const P = []; for (let i = 0; i <= n; i++){ const t = a0 + (a1 - a0) * i / n; P.push(vadd(c, vadd(vmul(a, Math.cos(t)), vmul(b, Math.sin(t))))); } return P; }
const rect3 = (c, a, b) => [vadd(c, vadd(vmul(a, -1), vmul(b, -1))), vadd(c, vadd(a, vmul(b, -1))), vadd(c, vadd(a, b)), vadd(c, vadd(vmul(a, -1), b))];
// straight edges stay straight under the spline: subdivide every segment
function densify(P, n = 6){ if (P.length < 2) return P; const out = []; for (let i = 0; i < P.length - 1; i++){ for (let k = 0; k < n; k++) out.push(vlerp(P[i], P[i+1], k / n)); } out.push(P[P.length-1]); return out; }
// 3D convenience: needle line through world points; w in mm
const medScale = S => { const a = S.filter(q => q[0] > -200 && q[0] < W + 200 && q[1] > -200 && q[1] < H + 200).map(q => q[2]).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
function sline(C, P, wmm, o = {}){ const S = prl(C, P.length < 6 ? densify(P) : P); if (S.length < 2) return; const sc = medScale(S); scratch(S, Object.assign({}, o, { w: Math.min(80, (o.wpx ?? 0) + wmm * sc) })); }
function spoly(C, P, col, o = {}){ const S = prl(C, densify(P.concat([P[0]]), 8)); if (S.length < 3) return null; if (o.fill) fillPoly(S, o.fill, o.fa ?? 1); if (o.hatch) hatch(S, o.hatch, o.h || {}); if (o.w) { const sc = medScale(S); scratch(S, Object.assign({ tail: false, col }, o.lo || {}, { w: Math.min(80, o.w * sc + (o.wpx ?? 0)) })); } return S; }

// ---------------- images laid on world planes (tape, writing, counter digits) ----------------
// draw canvas img so that its top-left lands at world o, its width runs along ax (world vector), height along ay
function planeImg(C, img, o, ax, ay, a = 1){
  const p0 = pr(C, o), p1 = pr(C, vadd(o, ax)), p2 = pr(C, vadd(o, ay)), p3_ = pr(C, vadd(o, vadd(ax, ay)));
  if (!p0 || !p1 || !p2 || !p3_) return null;
  const xs_ = [p0[0], p1[0], p2[0], p3_[0]], ys_ = [p0[1], p1[1], p2[1], p3_[1]];
  if (Math.max(...xs_) < -50 || Math.min(...xs_) > W + 50 || Math.max(...ys_) < -50 || Math.min(...ys_) > H + 50) return null;
  if (Math.min(...xs_) < -2500 || Math.max(...xs_) > W + 2500 || Math.min(...ys_) < -2500 || Math.max(...ys_) > H + 2500) return null;
  if (Math.max(p0[2], p1[2], p2[2], p3_[2]) > 3 * Math.min(p0[2], p1[2], p2[2], p3_[2])) return null;
  G.save(); G.globalAlpha = a;
  G.setTransform((p1[0]-p0[0])/img.width, (p1[1]-p0[1])/img.width, (p2[0]-p0[0])/img.height, (p2[1]-p0[1])/img.height, p0[0], p0[1]);
  G.drawImage(img, 0, 0); G.restore();
  const p3 = pr(C, vadd(o, vadd(ax, ay)));
  const xs = [p0[0], p1[0], p2[0], p3 ? p3[0] : p0[0]], ys = [p0[1], p1[1], p2[1], p3 ? p3[1] : p0[1]];
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), h: Math.hypot(p2[0]-p0[0], p2[1]-p0[1]) };
}
// hand lettering: a marker font, every letter set a little off its line and turned, ink thicker at the starts
const LET = {};
function lettering(text, o = {}){
  const key = text + '|' + (o.col || '') + '|' + (o.var || 0) + '|' + (o.font || 'M');
  if (LET[key]) return LET[key];
  const px = 120, font = o.font === 'mono' ? `${px}px "IBM Plex Mono"` : `${px}px Caveat`;
  const c0 = mk(10, 10).getContext('2d'); c0.font = font;
  const chars = [...text]; const ws = chars.map(ch => c0.measureText(ch).width * (ch === ' ' ? .7 : 1));
  const tw = ws.reduce((a, b) => a + b, 0) + 40, th = px * 1.45;
  const c = mk(Math.ceil(tw), Math.ceil(th)), g = c.getContext('2d');
  const q = rng(77 + (o.var || 0) * 131 + text.length * 7);
  g.font = font; g.textBaseline = 'alphabetic';
  let x = 20;
  chars.forEach((ch, i) => {
    const rot = (q() - .5) * (o.rot ?? .09), dy = (q() - .5) * (o.dy ?? 10), sc = 1 + (q() - .5) * .08;
    g.save(); g.translate(x + ws[i] / 2, px * 1.08 + dy); g.rotate(rot); g.scale(sc, sc);
    g.fillStyle = o.col || INK; g.strokeStyle = o.col || INK; g.lineWidth = o.bold ?? 5; g.lineJoin = 'round';
    g.fillText(ch, -ws[i] / 2, 0); g.strokeText(ch, -ws[i] / 2, 0);
    g.restore(); x += ws[i] * (o.track ?? 1);
  });
  if (o.texture !== false){                      // marker streaks: thin gaps where the felt tip skipped
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 120; i++){ g.globalAlpha = .1 + q() * .25; g.lineWidth = 1 + q() * 2.5; const yy = q() * th; g.beginPath(); g.moveTo(0, yy); g.lineTo(tw, yy + (q() - .5) * 30); g.stroke(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  return (LET[key] = c);
}
// masking tape: cream paper, fibres, torn ends; drawn as bright scratched hatching like everything light in this film
const TAPES = {};
function tapeImg(w, h, v){
  const key = w + 'x' + h + ':' + v; if (TAPES[key]) return TAPES[key];
  const c = mk(w, h), g = c.getContext('2d'), q = rng(900 + v * 17 + w);
  const P = []; const n = 14;
  for (let i = 0; i <= n; i++) P.push([6 + q() * 10, i / n * h]);
  const Q = []; for (let i = n; i >= 0; i--) Q.push([w - 6 - q() * 10, i / n * h]);
  g.beginPath(); P.concat(Q).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  g.fillStyle = '#d9c9a2'; g.fill(); g.save(); g.clip();
  g.strokeStyle = '#fff4dc'; g.lineCap = 'round';
  for (let d = -h; d < w + h; d += 3 + q() * 4){ g.globalAlpha = .25 + q() * .5; g.lineWidth = 1 + q() * 3; g.beginPath(); g.moveTo(d, -5); g.lineTo(d + h * .5 + (q() - .5) * 8, h + 5); g.stroke(); }
  g.strokeStyle = '#b8a47a'; for (let i = 0; i < 60; i++){ g.globalAlpha = .25; g.lineWidth = 1; const x = q() * w, y = q() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + q() * 40, y + (q() - .5) * 4); g.stroke(); }
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,40,10,.25)');
  g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.restore();
  return (TAPES[key] = c);
}

// ---------------- the meta film: emulsion, dust, grain ----------------
const EM = [], DUST = [], GRAIN = [];
function makeEmulsion(seed){
  const c = mk(W, H), g = c.getContext('2d'); const r = rng(seed);
  g.fillStyle = '#050403'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 200; i++){
    const x = r()*W, y = r()*H, rad = 40 + r()*240;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); const tone = r() < .5 ? '32,22,16' : '14,16,24';
    gr.addColorStop(0, `rgba(${tone},${.16 + r()*.18})`); gr.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad*2, rad*2);
  }
  return c;
}
function makeDust(seed){
  const c = mk(W, H), g = c.getContext('2d'); const r = rng(seed);
  for (let i = 0; i < 520; i++){ const x = r()*W, y = r()*H, s = (r() < .9 ? .8 : 2.2) * (.6 + r()); g.globalAlpha = .2 + r()*.6; g.fillStyle = r() < .85 ? CREAM : (r() < .5 ? YEL : BLUE); g.fillRect(x, y, s, s); }
  g.strokeStyle = CREAM;
  for (let i = 0; i < 0; i++){ const x = r()*W; g.globalAlpha = .1 + r()*.22; g.lineWidth = .6 + r()*1.1; g.beginPath(); let y = r()*300; g.moveTo(x, y); const y2 = y + H*(.3 + r()*.8); for (let yy = y; yy < y2; yy += 20) g.lineTo(x + Math.sin(yy*.003 + i)*6, yy); g.stroke(); }
  for (let i = 0; i < 70; i++){ const x = r()*W, y = r()*H, a = r()*6.28, l = 8 + r()*50; g.globalAlpha = .15 + r()*.35; g.lineWidth = .5 + r()*.9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a+.3)*l*.5, y + Math.sin(a+.3)*l*.5, x + Math.cos(a)*l, y + Math.sin(a)*l); g.stroke(); }
  // a few dark specks (dirt on the print)
  for (let i = 0; i < 40; i++){ g.globalAlpha = .5; g.fillStyle = '#000'; const x = r()*W, y = r()*H; g.beginPath(); g.ellipse(x, y, 1 + r()*4, 1 + r()*3, r()*3, 0, 7); g.fill(); }
  return c;
}
function makeGrain(seed){
  const c = mk(W, H), g = c.getContext('2d'); const r = rng(seed);
  for (let i = 0; i < 26000; i++){ g.fillStyle = r() < .5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.1)'; g.fillRect(r()*W, r()*H, 1.5, 1.5); }
  return c;
}
// The Night Climb — the animals, drawn as needle lines and dye in their own local units, mapped anywhere by F.
// F = { m(x, y) → [sx, sy], s: px per local unit }. Lanternfish: 1000 units nose to tail (head at +x, y down).

const MAPF = (cx, cy, s, ang = 0, flipY = 1) => {
  const c = Math.cos(ang), si = Math.sin(ang);
  return { s, m: (x, y) => { y *= flipY; return [cx + (x * c - y * si) * s, cy + (x * si + y * c) * s]; } };
};
const polyLen = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i-1][0], P[i][1] - P[i-1][1]); return l; };
// first fraction u of a polyline (by length) and its end point
function partial(P, u){
  if (u >= 1) return P.slice();
  const L = polyLen(P) * Math.max(0, u), out = [P[0]]; let acc = 0;
  for (let i = 1; i < P.length; i++){
    const d = Math.hypot(P[i][0] - P[i-1][0], P[i][1] - P[i-1][1]);
    if (acc + d >= L){ const k = (L - acc) / (d || 1); out.push([lerp(P[i-1][0], P[i][0], k), lerp(P[i-1][1], P[i][1], k)]); return out; }
    out.push(P[i]); acc += d;
  }
  return out;
}
const ringPts = (cx, cy, rx, ry, n = 28, a0 = 0, a1 = 6.2832) => { const P = []; for (let i = 0; i <= n; i++){ const a = lerp(a0, a1, i / n); P.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return P; };

// ---------------- the lanternfish, side view ----------------
const F_TOP = [[500,4],[488,-40],[440,-82],[370,-112],[260,-128],[120,-124],[-40,-104],[-200,-70],[-320,-42],[-350,-38]];
const F_BOT = [[500,4],[492,30],[455,62],[380,98],[260,118],[120,120],[-40,102],[-200,66],[-320,40],[-350,36]];
const F_TAIL = [[-350,-38],[-420,-82],[-505,-128],[-478,-48],[-445,0],[-478,48],[-505,128],[-420,82],[-350,36]];
const F_OUT = F_TOP.concat(F_TAIL.slice(1), F_BOT.slice().reverse().slice(1));
const F_EYE = [388, -30], F_EYER = 54;
const FINS = {
  dorsal: [[110,-124],[60,-212],[-10,-214],[-90,-100]],
  adipose: [[-245,-62],[-262,-96],[-298,-90],[-312,-50]],
  anal: [[-50,102],[-110,176],[-220,150],[-262,58]],
  pect: [[300,46],[205,118],[150,126],[262,64]],
  pelv: [[90,120],[52,186],[18,178],[34,118]],
};
// photophores: 12 along the belly, a little inside the lower edge, head → tail
const PHOTO = (() => { const P = [], B = F_BOT; for (let i = 0; i < 12; i++){ const u = .16 + i / 11 * .78; const q = partial(B, u); const e = q[q.length - 1]; P.push([e[0], e[1] - 24 - 6 * Math.sin(i)]); } return P; })();
function fishBend(st){
  const A = st.bend ?? 0, ph = st.ph ?? 0;
  return p => { const x = p[0], y = p[1]; if (x > -40) return p; const k = Math.pow((-x - 40) / 470, 2); return [x + (st.sq || 0) * 0, y + A * k * Math.sin(ph - (-x) / 260)]; };
}
// the order the needle cuts the fish in (scratch-in): each [points, width, kind]
function fishStrokes(){
  return [
    [ringPts(F_EYE[0], F_EYE[1], F_EYER, F_EYER, 30, -1.2, 5.08), 8, 'eye'],
    [F_OUT, 9, 'out'],
    [[[322,-104],[300,-50],[298,10],[318,84]], 6, 'gill'],
    [[[498,20],[452,38],[404,34]], 6, 'mouth'],
    [FINS.dorsal, 6, 'fin'], [FINS.pect, 6, 'fin'], [FINS.pelv, 5, 'fin'], [FINS.anal, 6, 'fin'], [FINS.adipose, 5, 'fin'],
  ];
}
const FSTR = fishStrokes(), FSTR_L = FSTR.map(s => polyLen(s[0])), FSTR_TOT = FSTR_L.reduce((a, b) => a + b, 0);
// st: { ph, bend, mouth 0..1, draw 0..1 (scratch-in progress), dye 0..1, rings 0..1, light: [12 × 0..1], blink, dim }
// returns the needle tip (screen) while being cut, else null
function drawFish(F, st, o = {}){
  const bend = fishBend(st), s = F.s;
  const M = P => P.map(p => F.m(...bend(p)));
  const lw = u => Math.max(.8, u * s);
  const prog = st.draw ?? 1;
  let tip = null;
  const mo = st.mouth || 0;
  // body dye: teal hatching, swept in from the head
  if ((st.dye ?? 1) > 0){
    const sw = lerp(560, -560, st.dye ?? 1);
    G.save();
    const clipP = M([[sw, -320], [620, -320], [620, 320], [sw, 320]]);
    G.beginPath(); clipP.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.closePath(); G.clip();
    const tiny = s * 1000 < 60;
    if (tiny) fillPoly(M(F_OUT), TEAL, .75);
    else {
      hatch(M(F_OUT), TEAL, { gap: clamp(s * 16, 2, 14), a: .8 * (o.dyeA ?? 1), ang: .9, lw: [Math.max(.8, s * 5), Math.max(1.2, s * 13)], passes: 2 });
      // darker back: a second, sparser pass of blue along the top half
      hatch(M([[480,-30],[400,-100],[200,-128],[-200,-70],[-340,-40],[-340,0],[0,-30],[300,-20]]), BLUE, { gap: clamp(s * 22, 2, 18), a: .45 * (o.dyeA ?? 1), ang: -.5, lw: [Math.max(.8, s * 4), Math.max(1, s * 9)], passes: 1 });
      Object.values(FINS).forEach(P => hatch(M(P), TEAL, { gap: clamp(s * 14, 2, 12), a: .45 * (o.dyeA ?? 1), ang: -.3, lw: [Math.max(.6, s * 3), Math.max(1, s * 7)], passes: 1 }));
    }
    G.restore();
  }
  // needle lines in cutting order
  let acc = 0;
  for (let k = 0; k < FSTR.length; k++){
    const [P, w, kind] = FSTR[k], L = FSTR_L[k];
    const u = clamp((prog * FSTR_TOT - acc) / L, 0, 1); acc += L;
    if (u <= 0) break;
    let Q = P;
    if (kind === 'mouth' && mo > 0) Q = [[498, 20 + 40 * mo], [452, 38 + 20 * mo], [404, 34]];
    const part = u < 1 ? partial(Q, u) : Q;
    const S = M(part);
    scratch(S, { w: lw(w) * (o.wk ?? 1), tail: false, a: o.lineA ?? 1 });
    if (u < 1) tip = S[S.length - 1];
    if (kind === 'fin' && u >= 1){ // fin rays
      const b0 = P[0], b1 = P[P.length - 1];
      for (let r = 1; r < 5; r++){ const f = r / 5, base = [lerp(b0[0], b1[0], f), lerp(b0[1], b1[1], f)]; const tipq = partial(P, f); const e = tipq[tipq.length - 1]; scratch(M([base, [lerp(base[0], e[0], .85), lerp(base[1], e[1], .85)]]), { w: lw(2.5), tail: false, passes: 1, a: .6 * (o.lineA ?? 1) }); }
    }
  }
  const done = prog >= 1;
  // eye: iris dye, pupil, glint
  if (prog > .02){
    const eA = clamp(prog * 8, 0, 1), bl = st.blink || 0;
    const ring = M(ringPts(F_EYE[0], F_EYE[1], F_EYER * .8, F_EYER * .8 * (1 - .9 * bl), 22));
    if (s * F_EYER > 4) hatch(ring, YEL, { gap: clamp(s * 6, 1.5, 6), a: .35 * eA, ang: .4, lw: [Math.max(.6, s * 2), Math.max(.8, s * 4)], passes: 1 });
    const pc = F.m(...bend([F_EYE[0] + 8, F_EYE[1] + 2]));
    disc(pc[0], pc[1], Math.max(.8, 26 * s * (1 - .9 * bl)), INK, .95 * eA);
    disc(pc[0] + 9 * s, pc[1] - 9 * s, Math.max(.6, 8 * s * (1 - bl)), CREAM, .95 * eA);
  }
  // lateral line: a dotted row of small cuts
  if (done && s * 1000 > 120){ for (let i = 0; i < 16; i++){ const x = lerp(290, -320, i / 15), y = lerp(-36, -2, i / 15) + 6 * Math.sin(i * 1.3); const S = M([[x, y], [x - 16, y + 1]]); scratch(S, { w: lw(3), tail: false, passes: 1, a: .55 }); } }
  // photophores: cut as rings, then lit one by one (blue dye + cream core + light thrown downward)
  const rings = st.rings ?? (done ? 1 : 0);
  PHOTO.forEach((p, i) => {
    const r0 = clamp(rings * 12 - i, 0, 1); if (r0 <= 0) return;
    const L = st.light ? st.light[i] : 0;
    const c = F.m(...bend(p)), R = Math.max(1, 15 * s);
    if (L > 0){
      glow(c[0], c[1], R * (4 + 5 * L), 'rgba(47,134,255,1)', .55 * L);
      disc(c[0], c[1], R * 1.15, BLUE, .9 * Math.min(1, L * 1.4));
      disc(c[0], c[1], R * .55, CREAM, Math.min(1, L * 1.6));
      if (o.rays && L > .2){ // the light points down
        for (let j = -1; j <= 1; j++){ const a = Math.PI / 2 + j * .22 + (st.ang || 0); const l = R * (6 + 6 * L); dye([[c[0], c[1] + R], [c[0] + Math.cos(a) * l, c[1] + R + Math.sin(a) * l]], { w: R * 1.2, col: BLUE, n: 4, a: .5 * L }); }
      }
    }
    if (s * 15 > 2) scratch(ringPts(c[0], c[1], R, R, 12).slice(0, Math.max(2, Math.round(13 * r0))), { w: Math.max(.8, 3.5 * s), tail: false, passes: 1, a: .85 });
  });
  return tip;
}
const fishPhotoScreen = (F, st, i) => F.m(...fishBend(st)(PHOTO[i]));

// ---------------- the lanternfish seen from below (ventral silhouette) ----------------
function ventralHalf(){ // half-width along the body, from snout (x 500) to tail (−500)
  const xs = [500, 470, 420, 340, 250, 120, -40, -200, -330, -360, -430, -500];
  const ws = [0, 34, 62, 80, 86, 84, 72, 46, 20, 16, 10, 6];
  return xs.map((x, i) => [x, ws[i]]);
}
const VH = ventralHalf();
function ventralOutline(ph, A){
  const off = x => x > -40 ? 0 : A * Math.pow((-x - 40) / 470, 2) * Math.sin(ph - (-x) / 260);
  const up = VH.map(([x, w]) => [x, -w + off(x)]), dn = VH.map(([x, w]) => [x, w + off(x)]).reverse();
  return { body: up.concat(dn), off };
}
// cover: 12 segments (head → tail) each 0..1 lit (1 = matched to the glow: the shadow is gone there)
function drawSilhouette(F, st){
  const { body, off } = ventralOutline(st.ph || 0, st.bend ?? 40);
  const fins = [[[300, -80], [200, -210], [140, -200], [220, -84]], [[300, 80], [200, 210], [140, 200], [220, 84]]];
  const tail = [[-430, off(-430)], [-520, -6 + off(-520)], [-520, 6 + off(-520)]];
  const S = body.map(p => F.m(...p));
  const cover = st.cover || [];
  // the dark shape, segment by segment
  G.save(); G.beginPath(); S.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.closePath();
  fins.forEach(P => { const Q = P.map(p => F.m(...p)); Q.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.closePath(); });
  G.clip();
  for (let k = 0; k < 12; k++){
    const x0 = lerp(560, -560, k / 12), x1 = lerp(560, -560, (k + 1) / 12) - 4;
    const a = 1 - clamp(cover[k] || 0, 0, 1);
    if (a <= .01) continue;
    fillPoly([F.m(x0, -260), F.m(x1, -260), F.m(x1, 260), F.m(x0, 260)], '#040303', a * (st.dark ?? 1));
  }
  G.restore();
  // rim of light around the edge (backlit), fading as it is matched
  const rimA = (st.rim ?? 1);
  if (rimA > .02){
    scratch(S.concat([S[0]]), { w: Math.max(1, 4 * F.s), tail: false, a: .55 * rimA, passes: 2 });
    fins.forEach(P => scratch(P.map(p => F.m(...p)), { w: Math.max(1, 3 * F.s), tail: false, a: .45 * rimA, passes: 1 }));
    scratch(tail.map(p => F.m(...p)), { w: Math.max(1, 3 * F.s), tail: false, a: .4 * rimA, passes: 1 });
  }
  // two rows of belly lights, as seen from below
  const L = st.light || [];
  for (let i = 0; i < 12; i++){
    const x = lerp(380, -300, i / 11), lv = L[i] || 0;
    if (lv <= 0) continue;
    for (const sd of [-1, 1]){
      const c = F.m(x, sd * (VH[Math.min(11, 2 + (i * 6 / 11 | 0))][1] * .45) + off(x));
      glow(c[0], c[1], 40 * F.s * (1 + lv), 'rgba(47,134,255,1)', .35 * lv * (st.dotA ?? 1));
      disc(c[0], c[1], Math.max(1, 10 * F.s), BLUE, .9 * lv * (st.dotA ?? 1));
      disc(c[0], c[1], Math.max(.7, 4.5 * F.s), CREAM, .9 * lv * (st.dotA ?? 1));
    }
  }
}

// ---------------- the hunter (a deep-sea dragonfish-like predator), side view, head at +x ----------------
const P_TOP = [[-1300,-26],[-1000,-44],[-700,-70],[-400,-96],[-140,-112],[40,-108],[170,-80],[290,-46]];
const P_UJAW = [[290,-46],[200,-22],[110,-8],[40,4]];
const P_BOT = [[40,70],[-120,96],[-420,86],[-760,56],[-1060,34],[-1300,22]];
const P_HINGE = [40, 6];
function predJaw(open){ // lower jaw rotated about the hinge
  const base = [[40,6],[150,18],[300,16],[312,30],[180,62],[40,70]];
  const a = .7 * open, c = Math.cos(a), s = Math.sin(a);
  return base.map(([x, y]) => { const dx = x - P_HINGE[0], dy = y - P_HINGE[1]; return [P_HINGE[0] + dx * c - dy * s, P_HINGE[1] + dx * s + dy * c]; });
}
function drawPredator(F, st){
  const s = F.s, M = P => P.map(p => F.m(...p)), lw = u => Math.max(.8, u * s);
  const jaw = predJaw(st.jaw || 0);
  const body = P_TOP.concat(P_UJAW.slice(1), [[40, 30]], P_BOT);
  // body dye: deep red hatching, darker toward the tail
  hatch(M(body), RED, { gap: clamp(s * 18, 2, 16), a: .62, ang: .5, lw: [Math.max(.8, s * 5), Math.max(1.2, s * 12)], passes: 2 });
  hatch(M(jaw), RED, { gap: clamp(s * 14, 2, 12), a: .55, ang: -.4, lw: [Math.max(.8, s * 4), Math.max(1, s * 9)], passes: 1 });
  // mouth inside: black
  if ((st.jaw || 0) > .05) fillPoly(M([[40, 6], [290, -40], ...jaw.slice(1, 3)]), '#070303', .95);
  // outline
  scratch(M(P_TOP.concat(P_UJAW.slice(1))), { w: lw(10), tail: false });
  scratch(M(jaw), { w: lw(9), tail: false });
  scratch(M(P_BOT), { w: lw(9), tail: false });
  scratch(M([[-1300, -26], [-1420, -110], [-1390, 0], [-1420, 110], [-1300, 22]]), { w: lw(8), tail: false });
  // fangs: upper jaw down, lower jaw up
  const rq = rng(77);
  for (let i = 0; i < 7; i++){ const u = .1 + i / 7 * .85, q = partial(P_UJAW, u); const b = q[q.length - 1]; const L = 30 + rq() * 55; scratch(M([b, [b[0] - 8, b[1] + L]]), { w: lw(6), tail: false, passes: 2 }); }
  for (let i = 0; i < 6; i++){ const u = .15 + i / 6 * .8, q = partial(jaw.slice(0, 3), u); const b = q[q.length - 1]; const L = 30 + rq() * 60; const a = .7 * (st.jaw || 0) - Math.PI / 2; scratch(M([b, [b[0] + Math.cos(a) * L * .3 + 6, b[1] + Math.sin(a) * L]]), { w: lw(6), tail: false, passes: 2 }); }
  // eye and the red light under it
  const e = F.m(110, -60), er = 30 * s;
  hatch(ringPts(e[0], e[1], er, er, 20), RED, { gap: clamp(s * 5, 1.5, 5), a: .8, lw: [Math.max(.6, s * 2), Math.max(.8, s * 4)], passes: 1 });
  scratch(ringPts(e[0], e[1], er, er, 22), { w: lw(6), tail: false });
  disc(e[0] + 6 * s, e[1] + 2 * s, Math.max(1, 11 * s), CREAM, .9 + .1 * (st.eye || 0));
  const c = F.m(190, -16);
  glow(c[0], c[1], 160 * s * (1 + (st.eye || 0)), 'rgba(255,50,32,1)', .35 + .35 * (st.eye || 0));
  hatch(ringPts(c[0], c[1], 34 * s, 20 * s, 16), RED, { gap: clamp(s * 5, 1.5, 5), a: .95, lw: [Math.max(.6, s * 2), Math.max(.8, s * 4)], passes: 2 });
  scratch(ringPts(c[0], c[1], 34 * s, 20 * s, 18), { w: lw(5), tail: false, passes: 1 });
  // gill and fin
  scratch(M([[-20, -100], [-50, -30], [-40, 50], [-10, 80]]), { w: lw(6), tail: false, passes: 1 });
  scratch(M([[-60, 40], [-200, 150], [-260, 140], [-120, 60]]), { w: lw(5), tail: false, passes: 1 });
  // the chin barbel with its lure
  const bt = st.t || 0;
  const bar = []; for (let i = 0; i <= 12; i++){ const u = i / 12; bar.push([60 - 420 * u, 70 + 300 * u + 40 * Math.sin(u * 4 + bt * 2)]); }
  scratch(M(bar), { w: lw(3), tail: false, passes: 1, a: .8 });
  const lb = F.m(...bar[12]); glow(lb[0], lb[1], 70 * s, 'rgba(255,244,220,1)', .5); disc(lb[0], lb[1], Math.max(1.2, 12 * s), CREAM, .95);
}

// ---------------- small things ----------------
function drawCopepod(F, o = {}){
  const s = F.s, M = P => P.map(p => F.m(...p));
  const body = [[50,0],[34,-17],[-6,-20],[-38,-12],[-52,0],[-38,12],[-6,20],[34,17]];
  if (s * 100 < 6){ const c = F.m(0, 0); disc(c[0], c[1], Math.max(1, 30 * s), GREEN, .8 * (o.a ?? 1)); return; }
  hatch(M(body), GREEN, { gap: clamp(s * 9, 1.5, 6), a: .85 * (o.a ?? 1), lw: [Math.max(.6, s * 3), Math.max(.8, s * 6)], passes: 1 });
  scratch(M(body.concat([body[0]])), { w: Math.max(.8, 4 * s), tail: false, passes: 1, a: o.a ?? 1 });
  const fl = o.flick || 0;
  scratch(M([[40,-8],[10,-60 - 10 * fl],[-50,-110]]), { w: Math.max(.6, 2.5 * s), tail: false, passes: 1, a: .8 * (o.a ?? 1) });
  scratch(M([[40,8],[10,60 + 10 * fl],[-50,110]]), { w: Math.max(.6, 2.5 * s), tail: false, passes: 1, a: .8 * (o.a ?? 1) });
  scratch(M([[-50,0],[-90,-14]]), { w: Math.max(.6, 2 * s), tail: false, passes: 1, a: .7 * (o.a ?? 1) });
  scratch(M([[-50,0],[-90,14]]), { w: Math.max(.6, 2 * s), tail: false, passes: 1, a: .7 * (o.a ?? 1) });
  const e = F.m(36, 0); disc(e[0], e[1], Math.max(.8, 5 * s), RED, .9 * (o.a ?? 1));
}
function drawJelly(F, t, col = TEAL){
  const s = F.s, M = P => P.map(p => F.m(...p));
  const pulse = .5 + .5 * Math.sin(t * 2.4);
  const rx = 100 * (1 + .08 * pulse), ry = 70 * (1 - .1 * pulse);
  const bell = ringPts(0, 0, rx, ry, 24, Math.PI, Math.PI * 2).concat([[rx, 8], [-rx, 8]]);
  hatch(M(bell), col, { gap: clamp(s * 10, 2, 8), a: .55, lw: [Math.max(.6, s * 3), Math.max(.8, s * 7)], passes: 1 });
  scratch(M(ringPts(0, 0, rx, ry, 24, Math.PI, Math.PI * 2)), { w: Math.max(.8, 5 * s), tail: false });
  scratch(M([[-rx, 4], [rx, 4]]), { w: Math.max(.8, 4 * s), tail: false, passes: 1 });
  for (let k = 0; k < 6; k++){ const x0 = lerp(-rx * .8, rx * .8, k / 5); const P = []; for (let i = 0; i <= 10; i++){ const u = i / 10; P.push([x0 + 18 * Math.sin(u * 5 + t * 2 + k), 8 + u * (220 + 40 * (k % 3))]); } scratch(M(P), { w: Math.max(.6, 2.5 * s), tail: false, passes: 1, a: .7 }); }
}
// The Night Climb — timeline and shots. Each shot takes t (already stepped to 15 drawings a second) and the drawing
// number dn, draws into G, and returns { texts: [...], dof, flash, split }.
// World shots use metres: x across, y = depth (surface at 0, down is +). Camera c = { x, y, s (px per metre) }.

const T = {
  s2: 5.6, zoom0: 4.85, zoom1: 6.45, cut0: 5.95, cut1: 8.3, dye0: 7.75, dye1: 8.95, rings0: 8.3, rings1: 8.95, blink: 9.45,
  s3: 10.0, s4: 14.3, tilt0: 18.9, tilt1: 20.0, jaw0: 22.0, s5: 23.3, lit0: 23.85, litStep: .25, match0: 27.6, match1: 29.7,
  merge: 31.0, snap: 31.45, s6: 32.4, bite: 35.0, s7: 36.5, pull0: 36.6, pull1: 43.4, s8: 45.6, dawn0: 45.75, dawn1: 46.95,
  sink0: 46.3, sink1: 49.0, card: 48.0, DUR: 52.0,
};
const LIT = i => T.lit0 + i * T.litStep;                       // photophore i switches on
const W2S = (c, x, y) => [960 + (x - c.x) * c.s, 540 + (y - c.y) * c.s];
const HERO = [40, 500];                                       // where the lanternfish starts (m)
const FISH_M = .08 / 1000;                                    // metres per local unit (8 cm fish)

// ---------------- text as cuts ----------------
const TXT = {};
function txtImg(str, font, px, col = CREAM, o = {}){
  const key = [str, font.f, font.w, px, col, o.hatch ? 1 : 0].join('|'); if (TXT[key]) return TXT[key];
  const c0 = mk(10, 10).getContext('2d'); c0.font = `${font.w || ''} ${px}px ${font.f}`;
  const tw = Math.ceil(c0.measureText(str).width) + 24, th = Math.ceil(px * 1.4);
  const c = mk(tw, th), g = c.getContext('2d');
  g.font = c0.font; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(str, 12, px * 1.08);
  const q = rng(str.length * 31 + px);
  g.globalCompositeOperation = 'destination-out';           // the needle skipped: thin gaps through the cut
  for (let i = 0; i < (o.hatch ? 0 : 14); i++){ g.globalAlpha = .25 + q() * .35; g.lineWidth = .6 + q() * 1.2; const y = q() * th; g.beginPath(); g.moveTo(0, y); g.lineTo(tw, y + (q() - .5) * 18); g.stroke(); }
  if (o.hatch){                                             // heavy title: the letters are filled by diagonal cuts
    g.globalAlpha = 1;
    for (let x = -th; x < tw + th; x += 7 + q() * 3){ g.lineWidth = 2 + q() * 1.6; g.beginPath(); g.moveTo(x, th + 4); g.lineTo(x + th * .55, -4); g.stroke(); }
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return (TXT[key] = c);
}
const MONO = { f: '"IBM Plex Mono"' }, MARK = { f: 'Caveat', w: 600 }, JOST = { f: 'Jost', w: 600 }, JOSTB = { f: 'Jost', w: 800 };
// draw a text image cut in from the left (prog 0..1); returns its screen box
function cutText(img, x, y, prog, dn, o = {}){
  if (prog <= 0) return null;
  const sc = o.sc ?? 1, w = img.width * sc, h = img.height * sc;
  const jx = (h1(dn * 1.3 + x) - .5) * .8, jy = (h1(dn * 2.1 + y) - .5) * .8;   // a small boil only: text must stay readable
  G.save(); G.globalAlpha = o.a ?? 1;
  G.beginPath(); G.rect(x - 4, y - 4, (w + 8) * clamp(prog, 0, 1), h + 8); G.clip();
  G.drawImage(img, x + jx, y + jy, w, h); G.restore();
  if (prog < 1 && o.tip !== false) tipSpark(x + w * prog, y + h * .62, dn, o.tipR ?? 40);
  return { x0: x, y0: y + h * .12, x1: x + w, y1: y + h * .95 };
}
// the hot point of a fresh cut: glow and chips thrown off (no tool shown, only the cut)
function tipSpark(x, y, dn, r = 50){
  glow(x, y, r * 2.2, 'rgba(255,240,200,1)', .8);
  disc(x, y, r * .12, '#ffffff', .95);
  const q = rng(dn * 13 + 5);
  for (let i = 0; i < 12; i++){ const a = -Math.PI * q() - .2, d = r * (.3 + q() * 1.6), s = 2 + q() * r * .12; const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .8; G.globalAlpha = .85; G.fillStyle = q() < .7 ? CREAM : '#3a2a1c'; G.beginPath(); G.moveTo(px, py); G.lineTo(px + s, py + s * .3); G.lineTo(px + s * .2, py + s); G.closePath(); G.fill(); }
  G.globalAlpha = 1;
}

// ---------------- the sea ----------------
function specks(c, seed, n, x0, x1, y0, y1, o = {}){       // marine snow in world metres
  const q = rng(seed);
  for (let i = 0; i < n; i++){
    const x = lerp(x0, x1, q()), y = lerp(y0, y1, q()), sz = .4 + q() * 1.6, a = .15 + q() * .4;
    const p = W2S(c, x, y + (o.fall ?? 0) * (o.t ?? 0) * (.5 + q()));
    if (p[0] < -10 || p[0] > W + 10 || p[1] < -10 || p[1] > H + 10) continue;
    disc(p[0], p[1], Math.max(.6, Math.min(4, sz * (o.k ?? 1))), CREAM, a * (o.a ?? 1));
  }
}
function screenSnow(seed, n, vx, vy, t, o = {}){           // marine snow in screen space for tracking shots (parallax layers)
  const q = rng(seed);
  for (let i = 0; i < n; i++){
    const x0 = q() * (W + 200), y0 = q() * (H + 200), sz = (o.sz ?? 1.4) * (.5 + q()), a = (o.a ?? .45) * (.4 + q() * .6);
    const x = ((x0 + vx * t) % (W + 200) + (W + 200)) % (W + 200) - 100, y = ((y0 + vy * t + (o.dy || 0)) % (H + 200) + (H + 200)) % (H + 200) - 100;
    if (o.streak){ scratch([[x, y], [x - vx * .02, y - vy * .02]], { w: sz, a, tail: false, passes: 1, solid: true }); }
    else disc(x, y, sz, CREAM, a);
  }
}
// the depth ruler: a scratched line with ticks in world metres, and a marker with the current depth at screen y mY
function ruler(c, xw, step, o = {}){
  const top = W2S(c, xw, 0), bot = W2S(c, xw, 700);
  const x = top[0]; if (x < -50 || x > W + 50) return [];
  const y0 = Math.max(-20, top[1]), y1 = Math.min(o.ymax ?? 860, bot[1]);
  if (y1 <= y0) return [];
  rs(700 + (o.dn || 0) * 3);
  scratch([[x, y0], [x + 1, (y0 + y1) / 2], [x, y1]], { w: 3, a: .8 * (o.a ?? 1), tail: false });
  const out = [];
  for (let d = Math.ceil(Math.max(0, c.y - 600 / c.s) / step) * step; d <= 700; d += step){
    const p = W2S(c, xw, d); if (p[1] < -10 || p[1] > y1) continue;
    const major = Math.abs(d / (step * 2) - Math.round(d / (step * 2))) < 1e-6;
    scratch([[x, p[1]], [x + (major ? 34 : 18), p[1] + 1]], { w: major ? 3 : 2, a: .75 * (o.a ?? 1), tail: false, passes: 1 });
    if (o.labels && major && d > 0 && d % 100 === 0){ const im = txtImg(`${d} m`, MONO, 38, CREAM); const b = cutText(im, x + 44, p[1] - 30, 1, o.dn || 0, { a: .85 * (o.a ?? 1), tip: false }); if (b && (o.a ?? 1) > .9) out.push(Object.assign(b, { id: 'rule' + d, text: `${d} m` })); }
  }
  return out;
}
function depthMarker(x, y, depth, dn, a = 1){                // "you are here": a small cut arrow and the depth, fixed on screen
  rs(900 + dn);
  scratch([[x + 4, y], [x + 30, y - 12]], { w: 3, a, tail: false, passes: 1 }); scratch([[x + 4, y], [x + 30, y + 12]], { w: 3, a, tail: false, passes: 1 });
  const v = Math.round(depth / 10) * 10, im = txtImg(`${v} m`, MONO, 44, CREAM);
  const b = cutText(im, x + 40, y - 36, 1, dn, { a, tip: false });
  return b ? [Object.assign(b, { id: 'depth', text: '000 m' })] : [];
}
function surfaceLine(c, dn, a = 1, o = {}){                 // the sea's surface: several boiling passes, small waves
  const y = W2S(c, 0, 0)[1]; if (y < -40 || y > H + 40) return y;
  rs(300 + dn * 7);
  for (let k = 0; k < (o.passes ?? 3); k++){
    const P = []; for (let x = -40; x <= W + 40; x += 40){ const wx = (x - 960) / c.s + c.x; const amp = 7 * seg(Math.log(c.s), Math.log(20), Math.log(2000)) * (k ? .6 : 1); P.push([x, y + k * 5 + amp * Math.sin(x * .035 + wx * .02 + dn * .15 + k)]); }
    scratch(P, { w: k ? 2 : 3.5, a: (k ? .45 : .9) * a, tail: false });
  }
  return y;
}
function stars(dn, horizonY, a = 1, seed = 5){
  const q = rng(seed);
  for (let i = 0; i < 140; i++){
    const x = q() * W, y = q() * (horizonY - 30), b = q(), tw = .6 + .4 * Math.sin(dn * .7 + i);
    if (y < 0) continue;
    const al = a * (.35 + .65 * b) * tw * (1 - clamp((y - horizonY + 140) / 140, 0, 1) * .6);
    disc(x, y, .8 + b * 1.8, CREAM, al);
    if (b > .9){ rs(i * 9 + dn); scratch([[x - 9, y], [x + 9, y]], { w: 1.4, a: al * .8, tail: false, passes: 1 }); scratch([[x, y - 9], [x, y + 9]], { w: 1.4, a: al * .8, tail: false, passes: 1 }); }
  }
}
function moon(x, y, r, dn, a = 1){
  rs(500 + dn);
  glow(x, y, r * 3.2, 'rgba(255,200,28,1)', .22 * a);
  hatch(ringPts(x, y, r, r, 30), YEL, { gap: 6, a: .8 * a, ang: .5, lw: [1.4, 3.4] });
  hatch(ringPts(x - r * .25, y - r * .2, r * .55, r * .55, 20), CREAM, { gap: 7, a: .45 * a, ang: -.6, lw: [1, 2.4], passes: 1 });
  scratch(ringPts(x, y, r, r, 34), { w: 3.5, a, tail: false });
}
// the downwelling glow seen from below: concentric hatch, cream over blue
function glowAbove(cx, cy, rx, ry, dn, a = 1){
  rs(600 + dn * 5);
  glow(cx, cy, rx * 1.1, 'rgba(120,170,255,1)', .22 * a);
  for (let k = 0; k < 7; k++){
    const f = 1 - k * .12;
    hatch(ringPts(cx, cy, rx * f, ry * f, 36), k < 3 ? BLUE : CREAM, { gap: 12 - k, a: (.1 + .07 * k) * a, ang: .35 + k * .9, lw: [1, 2.6], passes: 1, over: 2 });
  }
  hatch(ringPts(cx, cy, rx * .2, ry * .2, 24), CREAM, { gap: 5, a: .4 * a, ang: -.2, lw: [1.2, 3], passes: 2 });
}

// ---------------- shot 1–2: sunset, the descent, the push into a point of light, the fish is cut ----------------
function cam12(t){
  const d = eio(seg(t, 2.2, 5.0));
  const y = lerp(-25, HERO[1], d), x = lerp(0, HERO[0], ss(seg(t, 2.5, 5.0)));
  const z = eio(seg(t, T.zoom0, T.zoom1));
  const s = elog(3, 11500, z);
  // the fish settles left of centre: a fixed offset in metres matters only when we are close
  return { x: x + .006 * z, y: y - .004 * z, s };            // locked from 6.45 s: nothing drifts into the cut at 10 s
}
const SUN = t => [70, lerp(-58, 8, ss(seg(t, 0, 2.9)))];
function fishStateS2(t){
  const st = { draw: seg(t, T.cut0, T.cut1), dye: eo(seg(t, T.dye0, T.dye1)), rings: seg(t, T.rings0, T.rings1), ph: 0, bend: 0, light: null };
  const sw = seg(t, 9.0, 9.4); st.bend = 30 * sw; st.ph = (t - 9) * 9;
  st.blink = Math.max(0, Math.sin(Math.PI * seg(t, T.blink, T.blink + .2)));
  return st;
}
function shot12(t, dn){
  const c = cam12(t), texts = [];
  const hz = surfaceLine(c, dn, 1, { passes: 0 });
  // the horizon is cut first, left to right
  const hp = eo(seg(t, .15, 1.15));
  if (hz > -40 && hz < H + 40){
    rs(30 + dn * 3);
    const P = []; for (let x = -30; x <= -30 + (W + 60) * hp; x += 30) P.push([x, hz + 1.5 * Math.sin(x * .02 + dn)]);
    if (P.length > 1) scratch(P, { w: 4, tail: false });
    if (P.length > 1 && hp > 0) for (let k = 1; k < 3; k++) scratch(P.map(p => [p[0], p[1] + k * 6]), { w: 2, a: .35, tail: false, passes: 1 });
    if (hp > 0 && hp < 1) tipSpark(P[P.length - 1][0], P[P.length - 1][1], dn, 46);
    // sky: the sun sinking into the cut
    const sp = SUN(t), sc = W2S(c, ...sp), r = 22 * c.s;
    if (sc[1] - r < hz){
      G.save(); G.beginPath(); G.rect(0, -2000, W, hz - 3 + 2000); G.clip();
      glow(sc[0], sc[1], r * 3.5, 'rgba(255,200,28,1)', .35 * hp);
      hatch(ringPts(sc[0], sc[1], r, r, 30), YEL, { gap: 6, a: .85 * hp, ang: .5, lw: [1.4, 3.4] });
      hatch(ringPts(sc[0], sc[1] + r * .35, r * .95, r * .62, 24), RED, { gap: 7, a: .55 * hp, ang: -.4, lw: [1.2, 3], passes: 1 });
      scratch(ringPts(sc[0], sc[1], r, r, 34), { w: 3.5, a: hp, tail: false });
      G.restore();
      // its broken reflection under the horizon
      const ra = hp * (1 - seg(sp[1], -10, 8));
      for (let i = 0; i < 9; i++){ const y = hz + 14 + i * 13, wdt = r * (1.1 - i * .09) * (.7 + .3 * h1(i + dn)); dye([[sc[0] - wdt, y], [sc[0] + wdt, y + 1]], { w: 6, col: YEL, n: 3, a: .7 * ra * (1 - i / 10) }); }
    }
    stars(dn, hz, seg(t, 1.6, 2.8) * (1 - seg(t, 3, 3.6)), 11);
  }
  // under water: light shafts thinning with depth
  const shaftA = seg(t, 1.8, 2.8);
  if (shaftA > 0 && c.s < 40){
    // drawn into their own layer, then faded with depth by a gradient mask (no steps)
    setG(tctx); tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalCompositeOperation = 'source-over'; tctx.clearRect(0, 0, W, H);
    rs(80 + dn * 5);
    [[-150, .2, 7], [-40, .12, 10], [70, .16, 6], [160, .22, 12], [260, .14, 8]].forEach(([x0, lean, w0], i) => {
      const yb = 300, wb = w0 + yb * .1;
      const P = [W2S(c, x0 - w0, 0), W2S(c, x0 + w0, 0), W2S(c, x0 + lean * yb + wb, yb), W2S(c, x0 + lean * yb - wb, yb)];
      hatch(P, CREAM, { gap: 5, a: .5 * (.75 + .25 * h1(i * 7 + dn * .3)), ang: Math.PI / 2 - Math.atan(lean), lw: [.8, 2], passes: 1, over: 2 });
    });
    const g0 = W2S(c, 0, 0)[1], g1 = W2S(c, 0, 260)[1];
    const gr = tctx.createLinearGradient(0, g0, 0, g1); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.35, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.globalCompositeOperation = 'destination-in'; tctx.fillStyle = gr; tctx.fillRect(0, 0, W, H); tctx.globalCompositeOperation = 'source-over';
    setG(sctx); sctx.save(); sctx.globalAlpha = shaftA * .55; sctx.drawImage(TMP, 0, 0); sctx.restore();
  }
  // marine snow and the ruler during the descent
  if (c.s < 60){
    specks(c, 41, 420, -400, 400, 5, 640, { a: seg(t, 2.2, 3) });
    const rA = seg(c.y, 25, 60) * (1 - seg(t, 4.9, 5.3));
    if (rA > 0){
      ruler(c, -250, 25, { dn, a: rA });
      const depth = clamp(c.y + (540 - 540) / c.s, 0, 500);
      if (rA > .02) texts.push(...depthMarker(W2S(c, -250, 0)[0] + 2, 540, Math.max(0, depth), dn, rA));
    }
  }
  // a point of light far below: the fish's eye catching the last light
  const gA = seg(t, 4.2, 4.8);
  const fishC = W2S(c, ...HERO), fs = c.s * FISH_M;
  const F = MAPF(fishC[0], fishC[1], fs, -.3);
  if (gA > 0 && fs < .05){ const e = F.m(...F_EYE); glow(e[0], e[1], 26, 'rgba(255,244,220,1)', gA * (.6 + .4 * Math.sin(dn))); disc(e[0], e[1], 2.4, CREAM, gA); }
  // fish scale specks: rushing past during the push
  if (c.s > 200){ const k = seg(Math.log(c.s), Math.log(200), Math.log(1500)); specks(c, 77, 260, HERO[0] - .25, HERO[0] + .25, HERO[1] - .15, HERO[1] + .15, { a: k * .9 * (1 - .6 * seg(t, 9.2, 10)), k: c.s / 3000 }); }
  let tip = null;
  if (fs >= .05){
    const st = fishStateS2(t);
    // before the outline exists, the first cut is the eye around the glint
    if (t < T.cut0){ const e = F.m(...F_EYE); glow(e[0], e[1], 60, 'rgba(255,244,220,1)', .7); disc(e[0], e[1], 4, CREAM, 1); }
    tip = drawFish(F, st, { rays: false });
    if (tip) tipSpark(tip[0], tip[1], dn, 46);
  }
  const near = seg(Math.log(c.s), Math.log(800), Math.log(6000)) * (1 - seg(t, 8.8, 9.6));
  return { texts, dof: near > .05 ? { x: fishC[0], y: fishC[1], band: 520, r: 5 * near, radial: true } : null };
}

// ---------------- shot 3: the climb (tracking alongside) ----------------
const FLICKS = [10.95, 11.95, 13.15];
const S2END = (() => { let P = null; return () => P || (P = (() => { const c = cam12(T.s3); const f = W2S(c, ...HERO); return { x: f[0], y: f[1], s: c.s * FISH_M, ang: -.3 }; })()); })();
function fishS3(t){
  const u = (t - T.s3) / (T.s4 - T.s3), p0 = S2END();
  const k = eio(seg(t, T.s3 + .4, T.s3 + 1.7));                // still at the cut; the climb starts after it
  const x = lerp(p0.x, lerp(860, 1060, u), k), y = lerp(p0.y, lerp(610, 470, u), k);
  // the tail keeps the beat it had in shot 2, then three strong flicks: anticipation, flick, recover
  let bend = lerp(30, 46, k), ph = (t - 9) * 9;
  FLICKS.forEach(f => { const d = t - f; if (d > -.2 && d < .45) { bend += 60 * Math.exp(-Math.pow((d - .05) / .14, 2)); ph += 4 * ss(seg(d, -.2, .3)); } });
  return { x, y, s: lerp(p0.s, .72, k), ang: lerp(p0.ang, -.36 + .03 * Math.sin(t * 3), k), st: { ph, bend, light: null, dye: 1, draw: 1 } };
}
function shot3(t, dn){
  const u = (t - T.s3) / (T.s4 - T.s3);
  // far layer: a jellyfish drifting, out of focus (drawn into its own layer, blurred)
  setG(tctx); tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, W, H);
  rs(1200 + dn);
  const inA = ss(seg(t, T.s3 + .2, T.s3 + 1.2));
  drawJelly(MAPF(1520 - 60 * u, 300 + 260 * u, .55, .25), t, TEAL);
  screenSnow(31, 70, -60, 220, t - T.s3, { sz: 3.2, a: .35 });
  setG(sctx); sctx.save(); sctx.filter = 'blur(5px)'; sctx.globalAlpha = .8 * inA; sctx.drawImage(TMP, 0, 0); sctx.restore();
  screenSnow(32, 160, -90, 330, t - T.s3, { sz: 1.3, a: .5 * inA });
  // the glow of the surface, still far above, starting to show
  const ga = seg(t, 12.2, 14.3);
  if (ga > 0) glowAbove(1300, -420, 1200, 520, dn, ga * .55);
  const f = fishS3(t);
  rs(1300 + dn * 3);
  drawFish(MAPF(f.x, f.y, f.s, f.ang), Object.assign({ ang: f.ang }, f.st), {});
  // near layer: a few big specks streaking past, soft
  setG(tctx); tctx.clearRect(0, 0, W, H); screenSnow(33, 14, -160, 620, t - T.s3, { sz: 5, a: .5 });
  setG(sctx); sctx.save(); sctx.filter = 'blur(4px)'; sctx.globalAlpha = inA; sctx.drawImage(TMP, 0, 0); sctx.restore();
  // the ruler on the left keeps counting
  const depth = lerp(480, 260, u);
  const c = { x: 0, y: depth, s: 6 };
  const texts = [];
  ruler(c, (110 - 960) / 6, 10, { dn, a: inA });
  texts.push(...depthMarker(112, 540, depth, dn, inA));
  return { texts };
}

// ---------------- shot 4: from below, the shadow; tilt down to the hunter ----------------
const TILT = 220;
function silS4(t){ const u = seg(t, T.s4, T.tilt1 + 1); return { x: lerp(980, 1110, u), y: lerp(330, 300, u), ang: lerp(-.1, -.2, u) }; }
function predState(t){
  const tilt = eio(seg(t, T.tilt0, T.tilt1));
  const rise = ss(seg(t, T.tilt1, T.s5));
  return { x: 900 + 20 * rise, y: 1130 - TILT * tilt - 60 * rise, ang: -1.32 - .06 * rise, jaw: .55 * eio(seg(t, T.jaw0, T.s5)), eye: seg(t, 20.6, 21.0) * (.7 + .3 * Math.sin(t * 9)), t };
}
function shot4(t, dn){
  const tilt = eio(seg(t, T.tilt0, T.tilt1)), dy = -TILT * tilt;
  glowAbove(980, -120 + dy, 1150, 560, dn);
  const s = silS4(t);
  rs(1400 + dn * 3);
  drawSilhouette(MAPF(s.x, s.y + dy, .62, s.ang), { ph: (t - T.s4) * 8, bend: 40, cover: [], light: [] });
  if (tilt > 0){
    const p = predState(t);
    rs(1500 + dn * 3);
    drawPredator(MAPF(p.x, p.y, .74, p.ang), p);
  }
  screenSnow(51, 90, 30, -40, t - T.s4, { sz: 1.3, a: .45, dy: dy });
  return { texts: [] };
}

// ---------------- shot 5: split — the belly lights (left) and the shadow vanishing from below (right) ----------------
const R5 = { glow: [1440, -60, 760, 470], sil: [1440, 330, .6, -.12], pred: [1500, 1170, .62, -1.45] };   // the hunter's view in the right half
const lightLevels = t => { const L = []; for (let i = 0; i < 12; i++){ const a = eo(seg(t, LIT(i), LIT(i) + .18)); L.push(a * (1 + .35 * seg(t, T.match0, T.match1))); } return L; };
function shot5(t, dn){
  if (t >= T.merge) return shot5b(t, dn);
  const L = lightLevels(t), texts = [];
  const cutP = eo(seg(t, T.s5, T.s5 + .4));
  // right half: what the hunter sees
  G.save(); G.beginPath(); G.rect(964, 0, W - 964, H); G.clip();
  const k = eio(seg(t, T.s5 + .6, T.s5 + 1.7)), s4 = silS4(T.s5), p4 = predState(T.s5);
  const gl = [lerp(980, R5.glow[0], k), lerp(-120 - TILT, R5.glow[1], k), lerp(1150, R5.glow[2], k), lerp(560, R5.glow[3], k)];
  glowAbove(gl[0], gl[1], gl[2], gl[3], dn);
  const m = seg(t, T.match0, T.match1);
  const cover = L.map((l, i) => Math.min(1, l) * .55 + .45 * m);
  rs(1600 + dn * 3);
  drawSilhouette(MAPF(lerp(s4.x, R5.sil[0], k), lerp(s4.y - TILT, R5.sil[1], k), lerp(.62, R5.sil[2], k), lerp(s4.ang, R5.sil[3], k)), { ph: (t - T.s4) * 8, bend: lerp(40, 30, k), cover, light: L, rim: 1 - m, dotA: 1 - .75 * m });
  // the hunter, looking up from below
  const p = { x: lerp(p4.x, R5.pred[0], k), y: lerp(p4.y, R5.pred[1], k), ang: lerp(p4.ang, R5.pred[3], k), jaw: .55, eye: .8, t };
  drawPredator(MAPF(p.x, p.y, lerp(.74, R5.pred[2], k), p.ang), p);
  G.restore();
  // left half: the fish's belly, close
  G.save(); G.beginPath(); G.rect(0, 0, 956, H * cutP + 2); G.clip();
  const ph = (t - T.s5) * 6;
  rs(1700 + dn * 3);
  drawFish(MAPF(400, 430, .96, -.06), { ph, bend: 18, light: L, dye: 1, draw: 1, ang: -.06 }, { rays: true });
  G.restore();
  // the divider: a cut from top to bottom
  rs(1800 + dn);
  const yb = H * cutP;
  scratch([[960, -10], [961, yb * .5], [960, yb]], { w: 4, tail: false });
  if (cutP < 1) tipSpark(960, yb, dn, 40);
  return { texts };
}
function shot5b(t, dn){                                       // back to one picture: the hunter bites on nothing, and leaves
  glowAbove(R5.glow[0], R5.glow[1], R5.glow[2], R5.glow[3], dn);
  const L = lightLevels(t);
  // the fish is still there, invisible against the glow: only its lights, faint
  rs(1900 + dn * 3);
  drawSilhouette(MAPF(R5.sil[0], R5.sil[1], R5.sil[2], R5.sil[3]), { ph: (t - T.s4) * 8, bend: 30, cover: L.map(() => 1), light: L, rim: 0, dotA: .25 });
  const sn = seg(t, T.snap - .1, T.snap + .02), leave = eio(seg(t, T.snap + .35, T.s6)), lunge = eo(seg(t, T.merge, T.snap - .05));
  const p = { x: lerp(R5.pred[0], 1440, lunge) - 220 * leave, y: lerp(R5.pred[1], 860, lunge) + 520 * leave, ang: R5.pred[3] - .45 * leave, jaw: t < T.snap - .1 ? lerp(.55, 1.25, lunge) : 1.25 * (1 - sn), eye: .8 * (1 - leave), t };
  rs(2000 + dn * 3);
  drawPredator(MAPF(p.x, p.y, lerp(R5.pred[2], .7, lunge), p.ang), p);
  screenSnow(52, 80, 20, -30, t, { sz: 1.3, a: .4 });
  return { texts: [], flash: 0 };
}

// ---------------- shots 6–8: the surface, the long pull back, dawn ----------------
// all in metres around the hero, who has reached the surface (hero at x 0, depth HY)
const HY = .062;
const SWARM = (() => {
  const q = rng(4242), A = [];
  const gs = () => { let u = 0; for (let k = 0; k < 4; k++) u += q(); return (u - 2) / .577; };      // ~gaussian
  const add = (n, box, kind) => { for (let i = 0; i < n; i++){ const x = box * .55 * gs(), y = box < 1 ? .015 + .075 * q() : Math.min(560, .02 + box * .32 * Math.abs(gs()) * (.4 + .6 * q())); A.push({ x, y, box, ph: q() * 6.28, rate: .6 + q() * 1.6, sz: .7 + q() * .7, k: kind ?? (q() < .86 ? 0 : 1), dv: .5 + q(), sink: 220 + q() * 260, ang: -.45 + q() * .5 }); } };
  // the school around the hero (drawn as fish when close): placed by hand, above and beside its path, smaller than it
  [[.13, .022], [.21, .04], [.3, .02], [.38, .05], [.47, .028], [-.27, .022], [-.36, .045], [-.46, .03], [.56, .045], [-.56, .02]].forEach(([x, y], i) =>
    A.push({ x, y, box: .5, ph: q() * 6.28, rate: .6 + q() * 1.6, sz: .62 + .12 * (i % 3), k: 0, dv: .5 + q(), sink: 220 + q() * 260, ang: -.2 + .12 * Math.sin(i * 2.3) }));
  [2, 8, 30, 120].forEach(b => add(260, b));
  add(700, 450);
  for (let i = 0; i < 2600; i++){ const y = 2 + 530 * Math.pow(q(), 2.2); A.push({ x: -800 + 1600 * q(), y, box: 4000, ph: q() * 6.28, rate: .6 + q() * 1.6, sz: .7 + q() * .7, k: q() < .86 ? 0 : 1, dv: .5 + q(), sink: 220 + q() * 260, ang: -.45 + q() * .5 }); }
  return A.filter(p => !(Math.abs(p.x) < .09 && Math.abs(p.y - HY) < .07));
})();
const COPE = (() => { const q = rng(77), A = []; for (let i = 0; i < 46; i++) A.push({ x: -.24 + q() * .5, y: .008 + q() * .2, sz: .0022 + q() * .0026, ph: q() * 6.28, ang: q() * 6.28 }); return A; })();
function cam678(t){
  if (t < T.s7){ const u = seg(t, T.s6, T.s7); const s = 7000 * (1 + .06 * u); return { x: .002 + .004 * u, y: (540 - 330) / s, s }; }
  const z = eio(seg(t, T.pull0, T.pull1));
  const s = elog(7000 * 1.06, 1.45, z) * (t > T.s8 ? (1 - .03 * seg(t, T.s8, T.DUR)) : 1);
  return { x: .006 * Math.pow(s / 7420, 1), y: (540 - 330) / s, s };
}
function heroS6(t){
  const u = seg(t, T.s6, T.bite);
  const x = lerp(-.13, .01, eo(u)), y = lerp(.085, HY, eo(u));
  const sq = Math.exp(-Math.pow((t - T.bite) / .1, 2));
  return { x, y, ang: lerp(-.5, -.12, eo(u)), mouth: seg(t, T.bite - .25, T.bite - .05) * (1 - seg(t, T.bite + .1, T.bite + .3)), sq };
}
function shot678(t, dn){
  const c = cam678(t), texts = [];
  const hz = W2S(c, 0, 0)[1];
  const dawn = seg(t, T.dawn0, T.DUR), dawnCut = eo(seg(t, T.dawn0, T.dawn1));
  // sky: stars and the moon (fixed on screen: they are at infinity)
  const starA = 1 - seg(t, T.dawn0 + .4, T.dawn0 + 2.6);
  if (hz > 0){
    G.save(); G.beginPath(); G.rect(0, 0, W, hz); G.clip();
    stars(dn, hz, starA, 7);
    moon(1530, 150, 62, dn, 1 - .7 * seg(t, T.dawn0, T.dawn0 + 3));
    // dawn: warm hatching grows over the horizon, the sun's rim rises on the left
    if (dawnCut > 0){
      const gh = 40 + 230 * ss(seg(t, T.dawn0 + .3, T.sink1));
      rs(3100 + dn * 3);
      [[1, .16, 14], [.7, .26, 11], [.42, .38, 8]].forEach(([f, al, gp]) => hatch([[-40, hz - gh * f], [W + 40, hz - gh * f * .45], [W + 40, hz], [-40, hz]], YEL, { gap: gp, a: al * dawnCut, ang: 0.02, lw: [1, 2.6], passes: 1, over: 2 }));
      hatch([[-40, hz - gh * .4], [W + 40, hz - gh * .2], [W + 40, hz], [-40, hz]], RED, { gap: 10, a: .4 * dawnCut, ang: -.03, lw: [1.2, 3], passes: 1 });
      const sr = 70, sy = hz + sr - 75 * ss(seg(t, T.dawn1, T.sink1));
      glow(330, sy, sr * 3.4, 'rgba(255,200,28,1)', .5 * dawnCut);
      hatch(ringPts(330, sy, sr, sr, 30), YEL, { gap: 6, a: .9 * dawnCut, ang: .5, lw: [1.4, 3.4] });
      scratch(ringPts(330, sy, sr, sr, 34), { w: 3.5, a: dawnCut, tail: false });
    }
    G.restore();
  }
  // under the surface: everything that glows
  const sinkU = ss(seg(t, T.sink0, T.sink1));
  const sinkA = 1 - .92 * seg(t, T.sink0 + .5, T.sink1 - .3);
  rs(3200 + dn * 7);
  const nearK = c.s > 300;
  // plankton near the surface
  if (c.s > 400){
    COPE.forEach((p, i) => {
      if (t > T.bite - .05 && i === 0) return;               // eaten
      const x = i === 0 ? .045 : p.x + .006 * Math.sin(t * .8 + p.ph), y = i === 0 ? .052 : p.y + .004 * Math.cos(t + p.ph);
      const sc = W2S(c, x, y); if (sc[0] < -80 || sc[0] > W + 80 || sc[1] < hz - 20 || sc[1] > H + 80) return;
      const s = p.sz / 100 * c.s;
      drawCopepod(MAPF(sc[0], sc[1], s, p.ang + .3 * Math.sin(t * 2 + p.ph)), { a: seg(Math.log(c.s), Math.log(400), Math.log(1500)), flick: Math.sin(t * 6 + p.ph) });
    });
  }
  // the others
  for (const p of SWARM){
    let y = p.y * (1 - .05 * seg(t, T.s7, T.s8) * p.dv) + p.sink * sinkU * p.dv;
    const sc = W2S(c, p.x, y);
    if (sc[0] < -60 || sc[0] > W + 60 || sc[1] < hz + 2 || sc[1] > H + 60) continue;
    const len = .08 * p.sz * c.s;
    const blink = .55 + .45 * Math.sin(dn * .4 * p.rate + p.ph);
    const lod = p.box >= 4000 ? seg(c.s, 40, 6) : seg(p.box * c.s, 120, 420) * (1 - seg(p.box * c.s, 5200, 12000));   // a level shows while it fits the frame
    if (lod <= .01) continue;
    const a = lod * sinkA * (p.y > 200 ? .7 : 1) * (1 - .6 * seg(y, 120, 500) * seg(t, T.sink0, T.sink1));
    if (p.k === 0 && len > 40){
      const st = { ph: t * 8 + p.ph, bend: 40, light: new Array(12).fill(.65 * blink), dye: 1, draw: 1, ang: p.ang };
      drawFish(MAPF(sc[0], sc[1], len / 1000, p.ang), st, { lineA: Math.min(1, a) * .85, dyeA: .75 });
      continue;
    }
    const col = p.k === 0 ? BLUE : TEAL, r = Math.max(1.6 + .9 * p.sz, Math.min(9, len * .06));
    glow(sc[0], sc[1], r * 6, p.k === 0 ? 'rgba(47,134,255,1)' : 'rgba(31,179,154,1)', .42 * a * blink);
    disc(sc[0], sc[1], r, col, .95 * a);
    disc(sc[0], sc[1], r * .38, CREAM, .75 * a * blink);
    // rising: a fine wake under some of the lights once the pull is wide; at dawn the wake is above (they sink)
    if (!nearK && c.s < 40 && p.y < 260 && p.ph < 2.2){
      const wl = 8 + 12 * p.dv, dir = sinkU > .02 ? -1 : 1;
      scratch([[sc[0], sc[1] + dir * r * 1.4], [sc[0] + .5, sc[1] + dir * (r + wl)]], { w: 1.1, col, a: .45 * a, tail: false, passes: 1 });
    }
  }
  // the hero
  if (c.s > 30){
    const h = t < T.s7 ? heroS6(t) : { x: .01, y: HY, ang: -.12, mouth: 0, sq: 0 };
    const sc = W2S(c, h.x, h.y), fs = c.s * FISH_M;
    const lightsOn = new Array(12).fill(.7);
    rs(3300 + dn * 3);
    if (fs > .04) drawFish(MAPF(sc[0], sc[1], fs * (1 + .04 * h.sq), h.ang), { ph: t * 9, bend: 36 + 30 * h.sq, light: lightsOn, dye: 1, draw: 1, mouth: h.mouth, ang: h.ang }, {});
  }
  // surface line on top of everything under it; the moon's broken path on it
  surfaceLine(c, dn, 1);
  if (hz > 0 && hz < H){
    const ma = 1 - .7 * seg(t, T.dawn0, T.dawn0 + 3);
    rs(3400 + dn);
    for (let i = 0; i < 8; i++){ const y = hz + 10 + i * 12, w = (60 - i * 5) * (.6 + .4 * h1(i + dn * .5)); dye([[1530 - w, y], [1530 + w, y + 1]], { w: 5, col: YEL, n: 3, a: .55 * ma * (1 - i / 9) }); }
    if (dawnCut > 0){ for (let i = 0; i < 8; i++){ const y = hz + 10 + i * 12, w = (90 - i * 8) * (.6 + .4 * h1(i * 3 + dn * .5)); dye([[330 - w, y], [330 + w, y + 1]], { w: 6, col: YEL, n: 3, a: .7 * dawnCut * (1 - i / 9) }); } }
  }
  // dawn: the horizon cut again, left to right, warm
  if (dawnCut > 0){
    rs(3500 + dn * 3);
    const x1 = -30 + (W + 60) * dawnCut, P = [];
    for (let x = -30; x <= x1; x += 30) P.push([x, hz - 2 + 1.5 * Math.sin(x * .02 + dn)]);
    if (P.length > 1){ scratch(P, { w: 6, col: '#ffe9a8', tail: false }); dye(P.map(p => [p[0], p[1] - 4]), { w: 10, col: YEL, n: 4, a: .7 }); }
    if (dawnCut < 1 && P.length) tipSpark(P[P.length - 1][0], P[P.length - 1][1], dn, 52);
  }
  // the ruler comes back for the scale (same marks as the descent)
  const rA = seg(t, 41.4, 42.4) * (1 - seg(t, T.dawn1, T.dawn1 + .8));
  if (rA > 0 && c.s < 3){ const xw = (150 - 960) / c.s + c.x; texts.push(...ruler(c, xw, 50, { dn, labels: true, a: rA })); }
  // the end card, cut into the dark water once the lights have gone down
  if (t >= T.card) texts.push(...endCard(t, dn));
  // one last light, near the card
  if (t > T.card + .8){ const b = Math.max(0, Math.sin(Math.PI * seg(t, 50.5, 50.9))) + Math.max(0, Math.sin(Math.PI * seg(t, 51.2, 51.6))); glow(760, 770, 60, 'rgba(47,134,255,1)', .25 + .5 * b); disc(760, 770, 5, BLUE, .9); disc(760, 770, 2.4, CREAM, .5 + .5 * b); }
  const near = c.s > 1500 ? 1 : 0;
  return { texts, dof: near && t < T.s7 + 1 ? { x: 960, y: 640, band: 640, r: 2.5, radial: true } : null };
}
function endCard(t, dn){
  // kartu penutup (dan judul pembuka): judul digores berarsir, baris penutup digores tipis, garis pewarna merah di bawahnya
  const out = [], tc = t - T.card, intro = OVR.intro;
  const TL = OVR.title.length ? OVR.title : [], EL = intro ? [] : OVR.end;
  const a1 = eo(seg(tc, 0, .55)), a3 = eo(seg(tc, .4, .8));
  rs(4000 + dn);
  const mw = OVR.vert ? 1040 : (intro ? 1500 : 940);
  let tz = intro ? (OVR.vert ? 120 : 150) : (OVR.vert ? 96 : 84); const tm = mk(8, 8).getContext('2d'); tm.font = `800 ${tz}px Jost`; const tw = Math.max(1, ...TL.map(l => tm.measureText(l).width)); if (tw > mw) tz = Math.floor(tz * mw / tw);
  let ez = OVR.vert ? 54 : 40; tm.font = `600 ${ez}px Jost`; const ew = Math.max(1, ...EL.map(l => tm.measureText(l).width)); if (ew > mw) ez = Math.floor(ez * mw / ew);
  tm.font = `800 ${tz}px Jost`; const twz = Math.max(1, ...TL.map(l => tm.measureText(l).width));
  const x = OVR.vert ? 420 : (intro ? 960 - twz / 2 : 900);
  let y = intro ? 150 - (TL.length - 1) * tz * .6 : 560 - (TL.length - 1) * tz * 1.1;
  TL.forEach((l, k) => { const im = txtImg(l, JOSTB, tz, CREAM, { hatch: true }); const b = cutText(im, x, y, eo(seg(tc, k * .18, .55 + k * .18)), dn, { tipR: 50 }); if (b) out.push(b); y += tz * 1.12; });
  y += 20;
  let last = null;
  EL.forEach((l, k) => { const im = txtImg(l, JOST, ez, '#e6d8b8'); last = [im, y]; const b = cutText(im, x + 8, y, eo(seg(tc, .4 + k * .2, .8 + k * .2)), dn, { tipR: 28 }); if (b) out.push(b); y += ez * 1.35; });
  if (last && a3 > .3) { const yy = y + 12; dye([[x + 16, yy], [x + 16 + (Math.max(...EL.map(l => txtImg(l, JOST, ez, '#e6d8b8').width)) - 16) * a3, yy + 2]], { w: 6, col: RED, n: 3, a: .75 }); }
  return out;
}

const SC = mk(W, H), sctx = SC.getContext('2d');
const TMP = mk(W, H), tctx = TMP.getContext('2d');
const OUT = mk(W, H), ctx = OUT.getContext('2d');
for (let i = 0; i < 4; i++){ EM.push(makeEmulsion(9 + i * 17)); DUST.push(makeDust(55 + i * 13)); }
for (let i = 0; i < 3; i++) GRAIN.push(makeGrain(7 + i));
function shotAt(t){
  if (t < T.s3) return shot12;
  if (t < T.s4) return shot3;
  if (t < T.s5) return shot4;
  if (t < T.s6) return shot5;
  return shot678;
}
function applyDOF(d){
  tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalCompositeOperation = 'copy'; tctx.filter = `blur(${d.r}px)`; tctx.drawImage(SC, 0, 0); tctx.filter = 'none';
  tctx.globalCompositeOperation = 'destination-in';
  const g = tctx.createRadialGradient(d.x, d.y, d.band * .5, d.x, d.y, d.band * 1.6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  tctx.fillStyle = g; tctx.fillRect(0, 0, W, H);
  tctx.globalCompositeOperation = 'source-over';
  sctx.drawImage(TMP, 0, 0);
}
function render(t, introT = -1){
  const dn = Math.floor(t * 15 + 1e-6), tq = Math.max(0, dn / 15);
  setG(sctx);
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1; sctx.globalCompositeOperation = 'source-over'; sctx.filter = 'none';
  sctx.drawImage(EM[dn % 4], 0, 0);
  const res = shotAt(tq)(tq, dn) || {};
  setG(sctx);
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1;
  if (introT >= 0) { OVR.intro = true; endCard(T.card + Math.floor(introT * 15) / 15, dn); OVR.intro = false; setG(sctx); sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1; }
  if (res.dof && res.dof.r > .3) applyDOF(res.dof);
  const wx = Math.sin(dn * 1.7) * .9, wy = Math.cos(dn * 1.3) * 1.1;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(SC, wx, wy);
  ctx.save(); ctx.filter = 'blur(9px)'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .4; ctx.drawImage(SC, wx, wy); ctx.restore();
  ctx.save(); ctx.filter = 'blur(28px)'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .2; ctx.drawImage(SC, wx, wy); ctx.restore();
  ctx.drawImage(DUST[dn % DUST.length], 0, 0);
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * 1.0);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = `rgba(0,0,0,${.05 * h1(dn * 3.3)})`; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(GRAIN[Math.floor(t * 30) % GRAIN.length], 0, 0);
  setG(sctx);
  return OUT;
}
// subtitle digores: teks krem tipis, masuk dari kiri dengan percik ujung jarum (digambar sutradara)
function subCut(g, lines, x, y, size, p, out, dn){
  setG(g); g.save(); g.globalAlpha = out;
  let yy = y;
  for (const l of lines){ const im = txtImg(l, JOST, size, CREAM); cutText(im, x - 12, yy, p, dn, { tipR: 26, tip: p < 1 }); yy += size * 1.32; }
  g.restore(); setG(sctx);
}
return { render, subCut, txtImg, JOST };

}
export function film() { return FILM || (FILM = make()); }
