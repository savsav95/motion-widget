/**
 * Membuat src/map-detail.json: data peta rinci (zoom dekat).
 *  - "w": negara Natural Earth 50m (world-atlas), disederhanakan ringan.
 *  - "p": provinsi Indonesia Natural Earth 10m admin-1 (domain publik), disederhanakan.
 * Pakai: node tools/mapdata.js <ne_10m_admin_1_states_provinces.geojson>
 * (unduh dari https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson)
 */
const fs = require('fs');
const { topology } = require('topojson-server');
const { presimplify, simplify, quantile } = require('topojson-simplify');
const { feature, quantize } = require('topojson-client');

function shrink(topo, q) {
  const p = presimplify(topo); const t = simplify(p, quantile(p, q));
  t.arcs = t.arcs.map(a => a.map(([x, y]) => [x, y]));
  return t;
}
function strip(topo) { // buang properti selain name, bulatkan transform
  for (const k in topo.objects) for (const g of topo.objects[k].geometries) g.properties = { name: g.properties.name };
  return topo;
}

// 1) dunia 50m
const w50 = require('world-atlas/countries-50m.json');
const wf = feature(w50, w50.objects.countries);
wf.features = wf.features.filter(f => f.properties.name !== 'Antarctica');
let wt = topology({ c: wf }); wt = quantize(shrink(wt, .5), 3e4); strip(wt);

// 2) provinsi Indonesia 10m
const adm = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const idn = { type: 'FeatureCollection', features: adm.features.filter(f => f.properties.adm0_a3 === 'IDN').map(f => ({ type: 'Feature', properties: { name: f.properties.name }, geometry: f.geometry })) };
let pt = topology({ p: idn }); pt = quantize(shrink(pt, .9), 2e4); strip(pt);

const out = JSON.stringify({ w: wt, p: pt });
fs.writeFileSync(__dirname + '/../src/map-detail.json', out);
console.log('map-detail.json', (out.length / 1024).toFixed(0), 'KB');
