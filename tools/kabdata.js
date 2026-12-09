/**
 * Membuat data kabupaten/kota Indonesia untuk gaya Peta:
 *  - data/idn-kab.json  : batas 519 kabupaten/kota (topojson, disederhanakan) — dimuat saat dibutuhkan
 *  - src/kab-index.json : daftar nama → [bujur, lintang, lebar pandangan] (ikut dibundel, untuk validatePlan)
 * Sumber: geoBoundaries gbOpen IDN ADM2 (BPS, WFP, OCHA ROAP), lisensi CC BY 3.0 IGO — kredit di data/LICENSE-kab.txt.
 * Pakai: node tools/kabdata.js <geoBoundaries-IDN-ADM2_simplified.geojson>
 * (unduh dari https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/IDN/ADM2/geoBoundaries-IDN-ADM2_simplified.geojson)
 */
const fs = require('fs');
const { topology } = require('topojson-server');
const { presimplify, simplify, quantile } = require('topojson-simplify');
const { quantize } = require('topojson-client');

const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const feats = src.features.map(f => ({ type: 'Feature', properties: { name: f.properties.shapeName }, geometry: f.geometry }));
// indeks: pusat (kotak poligon terbesar) & lebar pandangan
const index = {};
for (const f of feats) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  let best = null, ba = -1;
  for (const p of polys) { const r = p[0]; let a = 0; for (let i = 0; i < r.length; i++) { const [x, y] = r[i], [x2, y2] = r[(i + 1) % r.length]; a += x * y2 - x2 * y; } if (Math.abs(a) > ba) { ba = Math.abs(a); best = r; } }
  const lo = best.map(q => q[0]), la = best.map(q => q[1]);
  const x0 = Math.min(...lo), x1 = Math.max(...lo), y0 = Math.min(...la), y1 = Math.max(...la);
  const r1 = n => Math.round(n * 100) / 100;
  index[f.properties.name.toLowerCase()] = [r1((x0 + x1) / 2), r1((y0 + y1) / 2), r1(Math.max(x1 - x0, (y1 - y0)) )];
}
let t = topology({ k: { type: 'FeatureCollection', features: feats } });
const p = presimplify(t); t = simplify(p, quantile(p, .07)); t.arcs = t.arcs.map(a => a.map(([x, y]) => [x, y]));
t = quantize(t, 3e4);
for (const g of t.objects.k.geometries) g.properties = { name: g.properties.name };
const out = JSON.stringify(t);
fs.mkdirSync(__dirname + '/../data', { recursive: true });
fs.writeFileSync(__dirname + '/../data/idn-kab.json', out);
fs.writeFileSync(__dirname + '/../src/kab-index.json', JSON.stringify(index));
console.log('idn-kab.json', (out.length / 1024).toFixed(0), 'KB; kab-index.json', (JSON.stringify(index).length / 1024).toFixed(0), 'KB;', feats.length, 'wilayah');
