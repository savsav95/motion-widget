/**
 * Planet — sutradara otomatis: membaca tiap kalimat → adegan (benda, jenis shot, wilayah Bumi, gerak kamera).
 * Isian Gemini dipakai bila masuk akal; kalimat yang jelas menyebut benda lain mengalahkan isian Gemini.
 */
import type { PlanetSpec } from './shots';
import { BODIES, REGIONS } from './bodies';
import { rng, hashStr } from './kit';

interface PScene { start: number; end: number; text: string; planet?: PlanetSpec }
interface PlanLike { scenes: PScene[]; duration: number; title?: string; vseed?: number; style?: string }

const W = (re: string) => new RegExp(re, 'i');
/** benda dari kata (urutan = prioritas) */
export const BODY_RE: [RegExp, string][] = [
  [W('\\bmatahari\\b(?!\\s+terbenam)|\\bsang surya\\b|\\bbintang kita\\b'), 'sun'], [W('\\bmerkurius\\b'), 'mercury'], [W('\\bvenus\\b'), 'venus'], [W('\\bmars\\b|planet merah'), 'mars'],
  [W('\\bjupiter\\b|\\byupiter\\b'), 'jupiter'], [W('\\bsaturnus\\b'), 'saturn'], [W('\\buranus\\b'), 'uranus'], [W('\\bneptunus\\b'), 'neptune'], [W('\\bpluto\\b'), 'pluto'], [W('\\bceres\\b'), 'ceres'],
  [W('\\bbulan\\b(?!\\s+(ini|depan|lalu|kemarin|berikutnya|ramadan|puasa|madu|januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember))(?<!(se|ber|per|tiap|setiap|beberapa|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|\\d)\\s?bulan)'), 'moon'],
  [W('\\bbumi\\b|\\bdunia kita\\b|planet kita|planet biru'), 'earth'],
];
const REGION_RE: [RegExp, string][] = [[W('indonesia|nusantara|tanah air'), 'indonesia'], [W('\\bjawa\\b'), 'jawa'], [W('sumatra|sumatera'), 'sumatra'], [W('kalimantan|borneo'), 'kalimantan'], [W('sulawesi'), 'sulawesi'], [W('papua'), 'papua'], [W('\\bbali\\b'), 'bali'],
  [W('asia tenggara'), 'asia-tenggara'], [W('\\bchina\\b|tiongkok'), 'china'], [W('jepang'), 'jepang'], [W('\\bindia\\b'), 'india'], [W('arab|timur tengah'), 'arab'], [W('eropa'), 'eropa'], [W('afrika'), 'afrika'], [W('mesir'), 'mesir'],
  [W('amerika selatan|brasil'), 'amerika-selatan'], [W('amerika'), 'amerika'], [W('australia'), 'australia'], [W('pasifik'), 'pasifik'], [W('atlantik'), 'atlantik'], [W('samudra hindia|samudera hindia'), 'hindia'],
  [W('antartika|kutub selatan'), 'antartika'], [W('kutub utara|arktik'), 'arktik'], [W('rusia|siberia'), 'rusia'], [W('himalaya|everest'), 'himalaya'], [W('sahara'), 'sahara'], [W('amazon'), 'amazon'], [W('\\basia\\b'), 'asia']];
const NIGHT_RE = W('\\bmalam\\b|lampu kota|lampu-lampu|gelap gulita|sisi gelap');
const DAWN_RE = W('terbit|fajar|matahari pagi|sunrise|cahaya pertama');
const FAR_RE = W('rumah kecil|titik kecil|setitik|titik (biru|kecil|pucat)|debu (kosmik|di alam)|kecil sekali|alam semesta yang luas|menjauh|jutaan kilometer dari|dari kejauhan|tampak kecil|begitu kecil|hanya setitik');
const EARTHRISE_RE = W('dari (permukaan )?bulan[, ]+(bumi|kita)|bumi (terbit|muncul) (dari|di) (cakrawala|balik)|cakrawala bulan|earthrise');
const SYSTEM_RE = W('tata surya|delapan planet|\\b8 planet|sembilan planet|planet-planet|mengelilingi matahari|mengitari matahari|mengorbit matahari|beredar mengelilingi|urutan planet|semua planet');
const COMPARE_RE = W('dibanding|lebih besar|lebih kecil|sebesar|seukuran|kali (lipat )?(lebih )?(besar|kecil)|bisa muat|dapat menampung|menampung|menelan|ukuran(nya)?\\b|diameter|raksasa dibanding|jauh lebih');
const EARTHMOON_RE = W('bulan (mengelilingi|mengitari|mengorbit|berputar mengelilingi) bumi|orbit bulan|jarak (antara )?bumi (ke|dan|dengan) bulan|jarak bulan');
const MOONS_RE = W('\\b(io|europa|ganymede|callisto|titan|enceladus|phobos|deimos)\\b|bulan-bulan|satelit alami(nya)? (jupiter|saturnus|mars)|(jupiter|saturnus|mars) (punya|memiliki) \\d+ bulan|(punya|memiliki) (puluhan|banyak) bulan');
const MOON_OF: [RegExp, string][] = [[W('\\b(io|europa|ganymede|callisto)\\b'), 'jupiter'], [W('\\b(titan|enceladus)\\b'), 'saturn'], [W('\\b(phobos|deimos)\\b'), 'mars']];
const STATION_RE = W('stasiun (luar )?angkasa|\\biss\\b|astronot|antariksawan|mengorbit bumi|di orbit|orbit rendah|kosmonot');

/** benda yang disebut di kalimat (indeks kemunculan paling awal) */
export function bodiesIn(text: string): string[] { const hits: [number, string][] = []; for (const [re, id] of BODY_RE) { const m = re.exec(text); if (m) hits.push([m.index, id]); } return hits.sort((a, b) => a[0] - b[0]).map(h => h[1]).filter((x, i, a) => a.indexOf(x) === i); }
export function regionIn(text: string): string | undefined { for (const [re, id] of REGION_RE) if (re.test(text)) return id; return undefined; }

/** benda kosmik (tahap 3) — diperiksa sebelum benda tata surya ("gerhana matahari" bukan adegan Matahari) */
/** asteroid berturut-turut tidak memakai gambar yang sama */
let rockTurn = 0; const ROCK_SEQ = ['approach', 'city', undefined] as const; export function resetRocks() { rockTurn = 0; }
function nextRock(): string | undefined { return ROCK_SEQ[rockTurn++ % ROCK_SEQ.length]; }
function impactOf(t: string): PlanetSpec { const reg = Object.keys(REGIONS).find(k => new RegExp('\\b' + k.replace('-', ' ') + '\\b', 'i').test(t)); return { shot: 'impact', focus: /dinosaurus|punah|meksiko|chicxulub/i.test(t) ? 'amerika' : reg }; }
export const COSMIC_RE: [RegExp, (t: string) => PlanetSpec][] = [
  [W('lubang hitam|black hole|horizon peristiwa|singularitas'), () => ({ shot: 'blackhole' })],
  [W('gerhana bulan|bulan merah darah|blood moon|bulan (ber)?warna merah'), () => ({ shot: 'eclipse', fx: 'lunar' })],
  [W('gerhana( matahari)?( total| cincin)?|korona matahari'), () => ({ shot: 'eclipse' })],
  [W('supernova|bintang (itu )?meledak|ledakan bintang|bintang (raksasa )?mati|kematian bintang|hipernova'), () => ({ shot: 'supernova' })],
  [W('nebula|awan (gas|debu) (antariksa|raksasa|kosmik)|tempat bintang(-bintang)? (baru )?lahir|kelahiran bintang|pembibitan bintang'), () => ({ shot: 'nebula' })],
  [W('galaksi|bima sakti|andromeda|milky way'), t => ({ shot: 'galaxy', fx: /tabrak|bertabrakan|bergabung|menyatu|bertemu/i.test(t) ? 'collision' : undefined })],
  [W('aurora|cahaya (utara|selatan|kutub)|northern lights'), () => ({ shot: 'aurora' })],
  [W('komet|halley|ekor (es|debu|panjang) (bercahaya|bersinar)'), () => ({ shot: 'comet' })],
  [W('hujan meteor|bintang jatuh|meteor(?!it)|bintang berpindah'), () => ({ shot: 'meteor' })],
  [W('mengintai orbit|orbit bumi|batuan (ruang )?(angkasa|antariksa)|ruang angkasa (itu )?kosong|dekat bumi|mengelilingi bumi'), t => /menghantam|menabrak|jatuh ke bumi/i.test(t) ? impactOf(t) : { shot: 'asteroid', fx: 'field' }],
  [W('asteroid|meteorit|batu (raksasa )?(angkasa|antariksa)'), t => /menabrak|menghantam|jatuh ke bumi|menghujam|dinosaurus|punah|kepunahan|tabrakan dengan bumi|mendekati bumi/i.test(t) ? impactOf(t)
    : /jupiter|sabuk asteroid|keluar dari jalur|terlempar|berbelok/i.test(t) ? { shot: 'asteroid', fx: 'belt' } : /dua bagian|biner|ganda|kembar|bulan kecil|kw4|satelit(nya)? sendiri/i.test(t) ? { shot: 'asteroid', fx: 'binary' }
    : /kota|gunung|ukuran|sebesar|berukuran|raksasa|besar/i.test(t) ? { shot: 'asteroid', fx: nextRock() } : { shot: 'asteroid', fx: nextRock() }],
  [W('planet (lava|lahar|neraka|yang meleleh|terpanas)|lautan lava|55 cancri|hujan (besi|kaca)'), () => ({ shot: 'exoplanet', fx: 'lava' })],
  [W('planet (es|beku|salju)|dunia es'), () => ({ shot: 'exoplanet', fx: 'ice' })],
  [W('planet (lautan|air|samudra|samudera)|dunia (air|lautan)|planet mirip bumi|bumi kedua|layak huni|zona layak'), () => ({ shot: 'exoplanet', fx: 'ocean' })],
  [W('dua matahari|dua bintang|bintang kembar|tata surya ganda'), () => ({ shot: 'exoplanet', fx: 'desert' })],
  [W('planet lain|dunia lain|kehidupan (di luar|lain|di planet)'), () => ({ shot: 'exoplanet', fx: 'ocean' })],
  [W('eksoplanet|planet (di )?luar tata surya|planet asing|planet (yang )?jauh|planet raksasa gas'), t => ({ shot: 'exoplanet', fx: ['gas', 'ocean', 'ice', 'lava'][t.length % 4] })],
];
/** wahana & cerita bebas (tahap 4) — diperiksa paling awal */
export const CRAFT_RE: [RegExp, (t: string) => PlanetSpec][] = [
  [W('\\balien\\b|makhluk (luar angkasa|asing|aneh)|\\bufo\\b|piring terbang|sosok (tinggi|hitam|aneh) (di|berdiri)'), () => ({ shot: 'alien' })],
  [W('(mendarat|berjalan|menginjak|melangkah|berdiri|menancapkan|tiba) (di|ke|pertama (kali )?di) (permukaan )?bulan|permukaan bulan|kawah bulan|bendera (di|ke) bulan|apollo'), t => ({ shot: 'surface', fx: /bendera|merah putih/i.test(t) ? 'flag' : /pendarat|modul|mendarat/i.test(t) ? 'lander' : /berjalan|melangkah/i.test(t) ? 'walk' : undefined })],
  [W('(mendarat|berjalan|menginjak|tiba|tinggal|hidup) (di|ke) (permukaan )?mars|permukaan mars|penjelajah mars|rover|koloni (di )?mars'), () => ({ shot: 'surface', body: 'mars' })],
  [W('roket|meluncur|peluncuran|lepas landas|hitung mundur|diluncurkan'), t => (/(di|ke) (luar angkasa|angkasa|orbit)|menembus|mengorbit/i.test(t) && !/landasan|hitung mundur|lepas landas/i.test(t) ? { shot: 'rocket' } : { shot: 'launch' })],
  [W('satelit(?! alami)|teleskop (luar )?angkasa|gps|starlink|palapa'), () => ({ shot: 'satellite' })],
  [W('astronot|antariksawan|kosmonot|spacewalk|berjalan di luar angkasa|melayang di (luar )?angkasa'), t => ({ shot: /stasiun/i.test(t) && !/melayang|keluar/i.test(t) ? 'station-detail' : 'astronaut', fx: /melambai|menyapa|dadah/i.test(t) ? 'wave' : /menunjuk|memandang|menatap|melihat/i.test(t) ? 'point' : undefined })],
  [W('stasiun (luar )?angkasa|\\biss\\b|tiangong'), () => ({ shot: 'station-detail' })],
];
const DEEP_SHOTS = new Set(['galaxy', 'nebula', 'blackhole', 'supernova']);
/** shot untuk satu kalimat (tanpa kamera) */
export function shotFor(text: string, prev?: PlanetSpec): PlanetSpec {
  const bs = bodiesIn(text); const reg = regionIn(text);
  if (EARTHRISE_RE.test(text)) return { shot: 'earthrise' };
  // tokoh yang sama melanjutkan aksi ("Ia melambai ke arah Bumi") → tetap di adegan astronot
  if (prev && ['astronaut', 'surface', 'station-detail'].includes(prev.shot) && /^(ia|dia|mereka|sang astronot|astronot itu|[A-Z][a-z]+)\b/.test(text.trim()) && /melambai|menyapa|menunjuk|memandang|menatap|melihat|tersenyum|berjalan|melangkah/i.test(text))
    return { shot: prev.shot === 'station-detail' ? 'astronaut' : prev.shot, body: prev.body, fx: /melambai|menyapa/i.test(text) ? 'wave' : /berjalan|melangkah/i.test(text) && prev.shot === 'surface' ? 'walk' : /menunjuk|memandang|menatap|melihat/i.test(text) && prev.shot !== 'surface' ? 'point' : prev.fx };
  for (const [re, f] of CRAFT_RE) if (re.test(text)) return f(text);
  for (const [re, f] of COSMIC_RE) if (re.test(text)) return f(text);
  if (EARTHRISE_RE.test(text)) return { shot: 'earthrise' };
  if (EARTHMOON_RE.test(text)) return { shot: 'earth-moon' };
  { const one = /\b(io|europa|ganymede|callisto|titan|enceladus|phobos)\b/i.exec(text); if (one && !/bulan-bulan|dan (io|europa|ganymede|callisto|titan|enceladus)/i.test(text)) return { shot: 'moonbody', fx: one[1].toLowerCase(), body: MOON_OF.find(([re]) => re.test(text))?.[1] }; }
  if (MOONS_RE.test(text)) { const host = MOON_OF.find(([re]) => re.test(text))?.[1] ?? bs.find(b => b === 'jupiter' || b === 'saturn' || b === 'mars') ?? 'jupiter'; return { shot: 'moons', body: host }; }
  if (/dari (yang )?(terkecil|terbesar|paling kecil|paling besar)|berjajar|berbaris|dijejerkan|ukuran (semua|para) planet|semua planet (dari|berdasarkan)/i.test(text)) return { shot: 'compare', bodies: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] };
  if (/semua planet|planet-planet|seluruh planet/i.test(text) && bs.includes('sun') && COMPARE_RE.test(text)) return { shot: 'compare', bodies: ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] };
  if (SYSTEM_RE.test(text)) { const pl = bs.find(b => b !== 'sun' && b !== 'moon' && b !== 'earth') ?? (bs.includes('earth') && bs.length === 1 ? 'earth' : undefined); return { shot: 'system', body: pl }; }
  if (COMPARE_RE.test(text) && (bs.length >= 2 || (bs.length === 1 && bs[0] !== 'earth' && /\\bbumi\\b|planet kita/i.test(text)))) return { shot: 'compare', bodies: bs.includes('earth') ? bs : ['earth', ...bs] };
  if (COMPARE_RE.test(text) && bs.length === 1 && bs[0] !== 'earth' && bs[0] !== 'moon') return { shot: 'compare', bodies: ['earth', bs[0]] };
  if (STATION_RE.test(text) && (!bs.length || bs[0] === 'earth')) return { shot: 'station', focus: reg };
  if (bs[0] === 'earth' || (!bs.length && reg)) {
    if (FAR_RE.test(text)) return { shot: 'earth-far', focus: reg };
    if (DAWN_RE.test(text) && bs.includes('sun')) return { shot: 'earth-dawn', focus: reg };
    if (NIGHT_RE.test(text)) return { shot: 'earth-night', focus: reg ?? 'indonesia' };
    return { shot: 'body', body: 'earth', focus: reg ?? (prev?.body === 'earth' ? prev.focus : undefined) };
  }
  if (bs.length) { if (bs[0] === 'sun' && DAWN_RE.test(text)) return { shot: 'earth-dawn' }; return { shot: 'body', body: bs[0] }; }
  if (FAR_RE.test(text)) return { shot: 'earth-far' };
  if (/alam semesta|jagat raya|kosmos|semesta (ini|yang)/i.test(text) && !(prev && DEEP_SHOTS.has(prev.shot))) return { shot: 'galaxy' };
  if (prev) return { ...prev, cont: true };
  return { shot: 'body', body: 'earth', focus: 'indonesia' };
}
/** kamera bawaan per jenis shot (bergiliran, tidak sama berturut-turut) */
const CAM_POOL: Record<string, string[]> = {
  body: ['push', 'orbit', 'pull', 'flyby', 'rise', 'close', 'reveal', 'hold', 'tilt'],
  sun: ['push', 'hold', 'orbit', 'close'],
};
export function enlivenPlanet<T extends PlanLike>(plan: T): T {
  resetRocks(); const R = rng(hashStr(plan.scenes.map(s => s.text).join('|')) + (plan.vseed ?? 0)); let prev: PlanetSpec | undefined; let lastCam = '';
  plan.scenes.forEach((s, i) => {
    const txt = s.text; const mine = shotFor(txt, prev); const g = s.planet;
    // isian Gemini kalah bila kalimat jelas menyebut benda lain
    let sp: PlanetSpec = mine;
    if (g && g.shot) { const said = bodiesIn(txt); const gb = g.shot === 'body' ? g.body : undefined; const conflict = !!(gb && said.length && !said.includes(gb));
      if (!conflict) sp = { ...g, focus: g.focus ?? (mine.cont ? undefined : mine.focus), cont: g.cont ? true : undefined };
      if (!mine.cont && mine.shot !== 'body' && !g.cont && g.shot === 'body' && gb === 'earth') sp = { ...mine, cam: g.cam };  if (sp.shot === mine.shot && !sp.fx && mine.fx) sp.fx = mine.fx; if (mine.shot === 'impact' && sp.shot === 'impact' && mine.focus) sp.focus = mine.focus; }
    // lanjutan: benda & shot sama dengan kalimat sebelumnya → sambung (kamera terus bergerak) bila adegan sebelumnya belum terlalu panjang
    if (prev && !sp.cont && sp.shot === prev.shot && sp.body === prev.body && sp.focus === prev.focus && sp.fx === prev.fx && JSON.stringify(sp.bodies ?? []) === JSON.stringify(prev.bodies ?? []) && !['compare', 'system', 'earth-far', 'earth-dawn', 'earthrise'].includes(sp.shot) && !g?.cam) { const runLen = s.start - runStart(plan.scenes, i - 1); if (runLen < 9) sp.cont = true; }
    if (i === 0) delete sp.cont;
    if (!sp.cont && !sp.cam && (sp.shot === 'body')) { const pool = (sp.body === 'sun' ? CAM_POOL.sun : CAM_POOL.body).filter(c => c !== lastCam && !(i === 0 && c === 'close')); sp.cam = i === 0 ? (R() < .5 ? 'push' : 'reveal') : pool[Math.floor(R() * pool.length)]; }
    if (!sp.cont && sp.cam) lastCam = sp.cam;
    s.planet = sp; prev = sp.cont ? { ...prev!, cont: false } : { ...sp, cont: false };
  });
  return plan;
}
function runStart(sc: PScene[], i: number): number { let k = i; while (k > 0 && sc[k].planet?.cont) k--; return sc[k].start; }
export { BODIES, REGIONS };
