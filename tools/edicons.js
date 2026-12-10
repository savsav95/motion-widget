// Membuat data/ed-icons.json dari paket @phosphor-icons/core (MIT) untuk gaya Editorial.
// Pakai: npm pack @phosphor-icons/core && tar xzf phosphor-icons-core-*.tgz && node tools/edicons.js <folder package>
// Isi: { icons: { nama: [pathLatar(opacity .2), pathUtama] }, tags: { nama: "tag tag ..." } }
const fs = require('fs'), path = require('path');
const pkg = process.argv[2]; if (!pkg) { console.log('pakai: node tools/edicons.js <folder package>'); process.exit(1); }
const src = fs.readFileSync(path.join(pkg, 'dist/index.mjs'), 'utf8');
// metadata: ambil blok {name: "...", ... categories: [...], tags: [...] }
const meta = {}; const re = /name: "([a-z0-9-]+)",\s*pascal_name: "[^"]*",\s*(?:alias: \{[^}]*\},\s*)?categories: \[([^\]]*)\],[\s\S]*?tags: \[([^\]]*)\]/g; let m;
while ((m = re.exec(src))) meta[m[1]] = { cats: m[2], tags: (m[3].match(/"([^"]+)"/g) || []).map(x => x.slice(1, -1)).filter(x => x !== '*new*' && x !== '*updated*') };
const SKIP = /^(text-|align-|arrow|caret|dots-|list-|sort-|rows|columns|selection|cursor|frame-corners|corners-|split-|square-split|paragraph|subtitles|highlighter-circle|brackets|code|function|asterisk|number-|letter-|text|align|minus|plus|equals|divide|x-|check-square|radio|toggle|sliders|squares|grid|layout|sidebar|app-window|browser|copy|clipboard-text|hash|at|placeholder|perspective|bounding|vector|polygon|line-|bezier|pen-nib-straight|dots|circle-half|circle-dashed|square-half|selection|resize|arrows)/;
const KEEP = /^(x-circle|atom|arrows-clockwise|arrows-counter-clockwise|equals|arrow-fat-up|arrow-fat-down|arrow-fat-right|arrow-fat-left|arrow-up-right|arrow-down-right|arrow-right|arrow-bend-up-right|arrows-left-right|arrows-down-up)$/;
const shrink = d => d.replace(/(\d+\.\d{2})\d+/g, '$1');
const icons = {}, tags = {}; let n = 0;
for (const f of fs.readdirSync(path.join(pkg, 'assets/duotone'))) {
  const name = f.replace(/-duotone\.svg$/, ''); const mt = meta[name];
  if (!mt || /BRAND/.test(mt.cats) || /-logo$|^git-|^file-(c|cpp|cs|css|html|ini|js|jsx|md|py|rs|sql|svg|ts|tsx|vue|jpg|png|code)$|^(binary|finn-the-human|lego|coda|matrix|pix)/.test(name) || (SKIP.test(name) && !KEEP.test(name))) continue;
  const svg = fs.readFileSync(path.join(pkg, 'assets/duotone', f), 'utf8');
  const ps = [...svg.matchAll(/<path d="([^"]+)"( opacity="0.2")?\/>/g)];
  const back = ps.filter(p => p[2]).map(p => p[1]).join(''), front = ps.filter(p => !p[2]).map(p => p[1]).join('');
  if (!front) continue; icons[name] = [shrink(back), shrink(front)]; tags[name] = mt.tags.join(' '); n++;
}
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/ed-icons.json', JSON.stringify({ icons, tags }));
fs.copyFileSync(path.join(pkg, 'LICENSE'), 'data/LICENSE-phosphor.txt');
console.log(n, 'ikon', (fs.statSync('data/ed-icons.json').size / 1024).toFixed(0), 'KB');
