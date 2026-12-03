/**
 * Peta Sejarah: data negara (Natural Earth 110m via world-atlas, domain publik),
 * proyeksi ekuirektangular, gaya perkamen kuno, dan alat gambar peta.
 */
import { feature } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import { Ctx } from './core';

export const U = 20; // satuan dunia per derajat
export const proj = (lon: number, lat: number): [number, number] => [(lon + 180) * U, (90 - lat) * U];

export interface MapSpec {
  /** titik tengah pandangan [bujur, lintang] */ center: [number, number];
  /** lebar pandangan dalam derajat bujur (kecil = dekat). Default 40 */ span?: number;
  /** teks tahun di pita atas, mis. "1293" */ year?: string;
  highlights?: { country?: string; region?: [number, number][]; color?: string; at?: number }[];
  routes?: { path: [number, number][]; color?: string; icon?: string; at?: number; dur?: number }[];
  markers?: { at: [number, number]; icon: string; label?: string; t?: number; size?: number }[];
  labels?: { at: [number, number]; text: string; t?: number; big?: boolean }[];
}

interface Country { name: string; path: Path2D; bbox: [number, number, number, number]; }
let countries: Country[] | null = null;
export function getCountries(): Country[] {
  if (countries) return countries;
  const fc: any = feature(world as any, (world as any).objects.countries);
  countries = [];
  for (const f of fc.features) {
    if (!f.geometry || f.properties.name === 'Antarctica') continue;
    const polys: number[][][][] = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const p = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const poly of polys) for (const ring of poly) {
      let prevLon = 1e9;
      ring.forEach(([lon, lat], i) => {
        const [x, y] = proj(lon, lat);
        if (i === 0 || Math.abs(lon - prevLon) > 180) p.moveTo(x, y); else p.lineTo(x, y);
        prevLon = lon; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      });
      p.closePath();
    }
    countries.push({ name: f.properties.name, path: p, bbox: [x0, y0, x1, y1] });
  }
  return countries;
}
export const COUNTRY_NAMES = () => getCountries().map(c => c.name);
export function findCountry(name?: string): Country | undefined {
  if (!name) return; const n = name.toLowerCase().trim(); const all = getCountries();
  const alias: Record<string, string> = { 'usa': 'united states of america', 'united states': 'united states of america', 'amerika': 'united states of america', 'inggris': 'united kingdom', 'uk': 'united kingdom', 'belanda': 'netherlands', 'jepang': 'japan', 'tiongkok': 'china', 'cina': 'china', 'mesir': 'egypt', 'arab saudi': 'saudi arabia', 'perancis': 'france', 'prancis': 'france', 'jerman': 'germany', 'india': 'india', 'turki': 'turkey', 'portugis': 'portugal', 'spanyol': 'spain', 'malaysia': 'malaysia', 'filipina': 'philippines', 'thailand': 'thailand', 'vietnam': 'vietnam', 'rusia': 'russia', 'italia': 'italy', 'yunani': 'greece', 'korea selatan': 'south korea', 'korea utara': 'north korea' };
  const key = alias[n] ?? n;
  return all.find(c => c.name.toLowerCase() === key) ?? all.find(c => c.name.toLowerCase().includes(key));
}

// ---------- gaya perkamen ----------
export const MAPC = { sea: '#E8D7B0', sea2: '#DCC79A', land: '#D6BC88', land2: '#C9AC74', ink: '#5E4224', ink2: '#8A6A42', halo: '#F2E6C8' };
export const HL_COLORS: Record<string, string> = { red: '#B5452F', blue: '#2F5E9C', green: '#4E7D3A', gold: '#C9922E', purple: '#6E4A8E', orange: '#D27A2C', black: '#3A2E26' };
export const hlColor = (c?: string) => (c && (HL_COLORS[c] ?? (/^#[0-9a-f]{6}$/i.test(c) ? c : undefined))) ?? HL_COLORS.red;

/** jalur halus melalui titik-titik (Catmull-Rom) → titik sampel */
export function smoothPath(pts: [number, number][], n = 80): [number, number][] {
  if (pts.length < 2) return pts;
  const P = [pts[0], ...pts, pts[pts.length - 1]]; const out: [number, number][] = [];
  const segs = pts.length - 1; const per = Math.max(4, Math.round(n / segs));
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < per; k++) {
    const t = k / per, t2 = t * t, t3 = t2 * t; const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    out.push([.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      .5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
  }
  out.push(pts[pts.length - 1]); return out;
}

/** gambar dasar peta (laut, graticule, daratan) dengan transformasi kamera yang sudah aktif */
export function drawBaseMap(ctx: Ctx, z: number, view: [number, number, number, number]) {
  const [vx0, vy0, vx1, vy1] = view;
  ctx.fillStyle = MAPC.sea; ctx.fillRect(vx0 - 10, vy0 - 10, vx1 - vx0 + 20, vy1 - vy0 + 20);
  // garis lintang-bujur
  ctx.strokeStyle = 'rgba(94,66,36,.18)'; ctx.lineWidth = 1.4 / z; ctx.beginPath();
  for (let lon = -180; lon <= 180; lon += 10) { const x = (lon + 180) * U; if (x >= vx0 && x <= vx1) { ctx.moveTo(x, vy0); ctx.lineTo(x, vy1); } }
  for (let lat = -80; lat <= 80; lat += 10) { const y = (90 - lat) * U; if (y >= vy0 && y <= vy1) { ctx.moveTo(vx0, y); ctx.lineTo(vx1, y); } }
  ctx.stroke();
  const vis = getCountries().filter(c => c.bbox[2] >= vx0 && c.bbox[0] <= vx1 && c.bbox[3] >= vy0 && c.bbox[1] <= vy1);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = MAPC.halo; ctx.lineWidth = 16 / z; for (const c of vis) ctx.stroke(c.path); // garis pantai bercahaya
  ctx.strokeStyle = MAPC.sea2; ctx.lineWidth = 30 / z; ctx.globalAlpha *= .35; for (const c of vis) ctx.stroke(c.path); ctx.globalAlpha /= .35;
  ctx.fillStyle = MAPC.land; for (const c of vis) ctx.fill(c.path);
  ctx.strokeStyle = MAPC.ink2; ctx.lineWidth = 1.6 / z; for (const c of vis) ctx.stroke(c.path);
}

/** mawar kompas (ruang layar) */
export function compass(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= .85;
  ctx.strokeStyle = MAPC.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate(i * Math.PI / 4); const L = i % 2 ? 60 : 100; ctx.beginPath(); ctx.moveTo(0, -L); ctx.lineTo(10, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = MAPC.ink; ctx.fill(); ctx.beginPath(); ctx.moveTo(0, -L); ctx.lineTo(-10, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = MAPC.halo; ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.font = '700 30px "Cinzel", Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = MAPC.ink; ctx.fillText('N', 0, -122);
  ctx.restore();
}

/** tekstur kertas tua & tepi terbakar (ruang layar) */
let aged: any = null;
export function agedPaper(ctx: Ctx, W: number, H: number) {
  if (!aged) {
    const N = 400; const c: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(N, N) : Object.assign(document.createElement('canvas'), { width: N, height: N });
    const g = c.getContext('2d'); let seed = 3; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 4000; i++) { const v = 200 + r() * 55; g.fillStyle = `rgba(${v},${v - 15},${v - 40},${.3 + r() * .4})`; g.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(170,130,80,${.015 + r() * .02})`; g.beginPath(); g.arc(r() * N, r() * N, 20 + r() * 60, 0, Math.PI * 2); g.fill(); }
    aged = c;
  }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; const p = ctx.createPattern(aged, 'repeat'); if (p) { ctx.fillStyle = p; ctx.fillRect(0, 0, W, H); }
  ctx.globalCompositeOperation = 'source-over';
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .38, W / 2, H / 2, Math.max(W, H) * .72); v.addColorStop(0, 'rgba(90,55,20,0)'); v.addColorStop(.8, 'rgba(90,55,20,.32)'); v.addColorStop(1, 'rgba(60,35,10,.7)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); ctx.restore();
}

/** pita tahun (ruang layar) */
export function yearRibbon(ctx: Ctx, text: string, x: number, y: number, s: number, k: number) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * k, s * k);
  ctx.font = '700 84px "Cinzel", Georgia, serif'; const w = Math.max(220, ctx.measureText(text).width + 120);
  ctx.fillStyle = '#8E3B2A'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * (w / 2 - 20), -40); ctx.lineTo(sx * (w / 2 + 60), -40); ctx.lineTo(sx * (w / 2 + 30), 0); ctx.lineTo(sx * (w / 2 + 60), 40); ctx.lineTo(sx * (w / 2 - 20), 40); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#B5452F'; ctx.strokeStyle = MAPC.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.rect(-w / 2, -56, w, 112); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F6E7C6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 6);
  ctx.restore();
}

/** label nama tempat (ruang dunia, ukuran tetap di layar) */
export function mapLabel(ctx: Ctx, text: string, x: number, y: number, z: number, big: boolean, k: number) {
  if (k <= 0) return; const size = (big ? 64 : 44) / z;
  ctx.save(); ctx.globalAlpha *= k; ctx.font = `700 ${size}px "Cinzel", Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 10 / z; ctx.strokeStyle = 'rgba(242,230,200,.9)'; ctx.strokeText(text.toUpperCase(), x, y);
  ctx.fillStyle = MAPC.ink; ctx.fillText(text.toUpperCase(), x, y); ctx.restore();
}
