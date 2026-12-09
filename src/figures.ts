/**
 * Tokoh sejarah terkenal untuk gaya Peta: nama disebut di naskah → medali kepala + papan nama + tahun hidup.
 * ch = jenis tokoh (kepala medali), years = tahun hidup ("?" = tidak diketahui pasti, "SM" = sebelum Masehi).
 */
import type { CharacterName } from './character';

export interface Figure { name: string; years: string; ch: CharacterName; alias: string[] }
export const FIGURES: Figure[] = [
  // Nusantara
  { name: 'Pangeran Diponegoro', years: '1785–1855', ch: 'warrior', alias: ['pangeran diponegoro', 'diponegoro'] },
  { name: 'Gajah Mada', years: '?–1364', ch: 'warrior', alias: ['gajah mada', 'gadjah mada', 'mahapatih gajah mada'] },
  { name: 'Hayam Wuruk', years: '1334–1389', ch: 'king', alias: ['hayam wuruk'] },
  { name: 'Raden Wijaya', years: '?–1309', ch: 'king', alias: ['raden wijaya'] },
  { name: 'Ken Arok', years: '?–1227', ch: 'warrior', alias: ['ken arok'] },
  { name: 'Sultan Agung', years: '1593–1645', ch: 'king', alias: ['sultan agung'] },
  { name: 'Sultan Hasanuddin', years: '1631–1670', ch: 'king', alias: ['sultan hasanuddin'] },
  { name: 'Sultan Ageng Tirtayasa', years: '1631–1692', ch: 'king', alias: ['sultan ageng tirtayasa'] },
  { name: 'Laksamana Malahayati', years: '?–1615', ch: 'woman', alias: ['malahayati', 'laksamana malahayati'] },
  { name: 'Kapitan Pattimura', years: '1783–1817', ch: 'warrior', alias: ['pattimura', 'kapitan pattimura'] },
  { name: 'Tuanku Imam Bonjol', years: '1772–1864', ch: 'elder', alias: ['imam bonjol', 'tuanku imam bonjol'] },
  { name: 'Cut Nyak Dhien', years: '1848–1908', ch: 'woman', alias: ['cut nyak dien', 'cut nyak dhien'] },
  { name: 'Teuku Umar', years: '1854–1899', ch: 'warrior', alias: ['teuku umar'] },
  { name: 'R.A. Kartini', years: '1879–1904', ch: 'woman', alias: ['kartini', 'r.a. kartini', 'raden ajeng kartini'] },
  { name: 'Ki Hajar Dewantara', years: '1889–1959', ch: 'elder', alias: ['ki hajar dewantara'] },
  { name: 'Tan Malaka', years: '1897–1949', ch: 'man', alias: ['tan malaka'] },
  { name: 'Soekarno', years: '1901–1970', ch: 'man', alias: ['soekarno', 'sukarno', 'bung karno', 'ir. soekarno'] },
  { name: 'Mohammad Hatta', years: '1902–1980', ch: 'man', alias: ['mohammad hatta', 'moh. hatta', 'bung hatta', 'hatta'] },
  { name: 'Jenderal Sudirman', years: '1916–1950', ch: 'warrior', alias: ['jenderal sudirman', 'jenderal soedirman', 'panglima sudirman', 'sudirman', 'soedirman'] },
  { name: 'Bung Tomo', years: '1920–1981', ch: 'man', alias: ['bung tomo'] },
  { name: 'Soeharto', years: '1921–2008', ch: 'businessman', alias: ['soeharto', 'suharto'] },
  { name: 'B.J. Habibie', years: '1936–2019', ch: 'businessman', alias: ['habibie', 'b.j. habibie', 'bj habibie'] },
  { name: 'Abdurrahman Wahid', years: '1940–2009', ch: 'elder', alias: ['gus dur', 'abdurrahman wahid'] },
  { name: 'Megawati', years: '1947–', ch: 'woman', alias: ['megawati', 'megawati soekarnoputri'] },
  { name: 'Susilo B. Yudhoyono', years: '1949–', ch: 'businessman', alias: ['susilo bambang yudhoyono', 'sby'] },
  { name: 'Joko Widodo', years: '1961–', ch: 'businessman', alias: ['joko widodo', 'jokowi'] },
  { name: 'Prabowo Subianto', years: '1951–', ch: 'businessman', alias: ['prabowo', 'prabowo subianto'] },
  // penjajah & penjelajah
  { name: 'Cornelis de Houtman', years: '1565–1599', ch: 'businessman', alias: ['cornelis de houtman', 'de houtman'] },
  { name: 'J.P. Coen', years: '1587–1629', ch: 'businessman', alias: ['jan pieterszoon coen', 'j.p. coen', 'jp coen'] },
  { name: 'H.W. Daendels', years: '1762–1818', ch: 'warrior', alias: ['daendels', 'herman willem daendels'] },
  { name: 'Thomas S. Raffles', years: '1781–1826', ch: 'businessman', alias: ['raffles', 'thomas stamford raffles'] },
  { name: 'Vasco da Gama', years: '1469–1524', ch: 'man', alias: ['vasco da gama'] },
  { name: 'Christopher Columbus', years: '1451–1506', ch: 'man', alias: ['christopher columbus', 'columbus', 'kolumbus'] },
  { name: 'Ferdinand Magellan', years: '1480–1521', ch: 'man', alias: ['ferdinand magellan', 'magellan', 'magelhaens'] },
  { name: 'Cheng Ho', years: '1371–1433', ch: 'warrior', alias: ['cheng ho', 'zheng he', 'laksamana cheng ho'] },
  { name: 'Marco Polo', years: '1254–1324', ch: 'man', alias: ['marco polo'] },
  { name: 'Ibnu Battuta', years: '1304–1369', ch: 'elder', alias: ['ibnu battuta', 'ibn battuta', 'ibnu batutah'] },
  // dunia
  { name: 'Alexander Agung', years: '356–323 SM', ch: 'king', alias: ['alexander agung', 'iskandar agung', 'alexander the great'] },
  { name: 'Julius Caesar', years: '100–44 SM', ch: 'king', alias: ['julius caesar', 'julius kaisar'] },
  { name: 'Jenghis Khan', years: '1162–1227', ch: 'king', alias: ['jenghis khan', 'genghis khan', 'jengis khan', 'temujin'] },
  { name: 'Kubilai Khan', years: '1215–1294', ch: 'king', alias: ['kubilai khan', 'kublai khan'] },
  { name: 'Mehmed II', years: '1432–1481', ch: 'king', alias: ['mehmed ii', 'sultan mehmed', 'muhammad al-fatih', 'al-fatih', 'al fatih'] },
  { name: 'Napoleon Bonaparte', years: '1769–1821', ch: 'king', alias: ['napoleon', 'napoleon bonaparte'] },
  { name: 'Adolf Hitler', years: '1889–1945', ch: 'man', alias: ['hitler', 'adolf hitler'] },
  { name: 'Joseph Stalin', years: '1878–1953', ch: 'man', alias: ['stalin', 'joseph stalin'] },
  { name: 'Winston Churchill', years: '1874–1965', ch: 'businessman', alias: ['churchill', 'winston churchill'] },
  { name: 'Franklin D. Roosevelt', years: '1882–1945', ch: 'businessman', alias: ['roosevelt', 'franklin roosevelt', 'franklin d. roosevelt'] },
  { name: 'Kaisar Hirohito', years: '1901–1989', ch: 'king', alias: ['hirohito', 'kaisar hirohito'] },
  { name: 'Mao Zedong', years: '1893–1976', ch: 'man', alias: ['mao zedong', 'mao tse-tung', 'mao tse tung'] },
  { name: 'Mahatma Gandhi', years: '1869–1948', ch: 'elder', alias: ['gandhi', 'mahatma gandhi'] },
  { name: 'Ho Chi Minh', years: '1890–1969', ch: 'elder', alias: ['ho chi minh'] },
  { name: 'Vladimir Putin', years: '1952–', ch: 'businessman', alias: ['putin', 'vladimir putin'] },
  { name: 'Volodymyr Zelensky', years: '1978–', ch: 'man', alias: ['zelensky', 'zelenskyy', 'volodymyr zelensky'] },
];
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let RE: { f: Figure; re: RegExp }[] | null = null;
/** tokoh yang disebut di kalimat (paling awal disebut), beserta posisi 0..1 */
export function findFigure(text: string): { f: Figure; pos: number } | undefined {
  RE ??= FIGURES.map(f => ({ f, re: new RegExp('(^|[^\\p{L}])(' + f.alias.map(esc).join('|') + ')(?![\\p{L}-])', 'iu') }));
  let best: { f: Figure; pos: number; ix: number } | undefined;
  for (const { f, re } of RE) { const m = re.exec(text); if (m && (!best || m.index < best.ix)) best = { f, ix: m.index, pos: m.index / Math.max(1, text.length) }; }
  return best && { f: best.f, pos: best.pos };
}
