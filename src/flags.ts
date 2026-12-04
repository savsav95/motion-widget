/**
 * Bendera negara (disederhanakan) untuk gaya Peta + bendera Uni Eropa untuk "Eropa".
 * Digambar ke kanvas kecil 300×200 lalu dikibarkan (irisan vertikal bergelombang).
 */
import type { Ctx } from './core';

type Painter = (g: any, W: number, H: number) => void;
const hz = (...c: string[]): Painter => (g, W, H) => c.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, H * i / c.length, W, H / c.length + 1); });
const vt = (...c: string[]): Painter => (g, W, H) => c.forEach((col, i) => { g.fillStyle = col; g.fillRect(W * i / c.length, 0, W / c.length + 1, H); });
const star = (g: any, x: number, y: number, r: number, col: string) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .42 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
const disc = (g: any, x: number, y: number, r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const crescent = (g: any, x: number, y: number, r: number, col: string, bg: string) => { disc(g, x, y, r, col); disc(g, x + r * .28, y, r * .82, bg); };
const cross = (g: any, W: number, H: number, bg: string, c: string, nordic = true, c2?: string) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); const cx = nordic ? W * .36 : W / 2; g.fillStyle = c; g.fillRect(cx - H * .1, 0, H * .2, H); g.fillRect(0, H * .4, W, H * .2); if (c2) { g.fillStyle = c2; g.fillRect(cx - H * .05, 0, H * .1, H); g.fillRect(0, H * .45, W, H * .1); } };

const FLAGS: Record<string, Painter> = {
  'Indonesia': hz('#E70011', '#FFFFFF'),
  'Russia': hz('#FFFFFF', '#1C3FAA', '#E4181C'),
  'Ukraine': hz('#0057B7', '#FFD700'),
  'Netherlands': hz('#AE1C28', '#FFFFFF', '#21468B'),
  'Germany': hz('#000000', '#DD0000', '#FFCE00'),
  'France': vt('#0055A4', '#FFFFFF', '#EF4135'),
  'Italy': vt('#009246', '#FFFFFF', '#CE2B37'),
  'Ireland': vt('#169B62', '#FFFFFF', '#FF883E'),
  'Belgium': vt('#000000', '#FDDA24', '#EF3340'),
  'Poland': hz('#FFFFFF', '#DC143C'),
  'Austria': hz('#ED2939', '#FFFFFF', '#ED2939'),
  'Hungary': hz('#CE2939', '#FFFFFF', '#477050'),
  'Bulgaria': hz('#FFFFFF', '#00966E', '#D62612'),
  'Estonia': hz('#0072CE', '#000000', '#FFFFFF'),
  'Lithuania': hz('#FDB913', '#006A44', '#C1272D'),
  'Romania': vt('#002B7F', '#FCD116', '#CE1126'),
  'Belarus': (g, W, H) => { hz('#C8313E', '#C8313E', '#4AA657')(g, W, H); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W * .1, H); },
  'Spain': (g, W, H) => { hz('#AA151B', '#F1BF00', '#F1BF00', '#AA151B')(g, W, H); },
  'Portugal': (g, W, H) => { g.fillStyle = '#006600'; g.fillRect(0, 0, W * .4, H); g.fillStyle = '#FF0000'; g.fillRect(W * .4, 0, W * .6, H); disc(g, W * .4, H / 2, H * .2, '#FFCC00'); disc(g, W * .4, H / 2, H * .12, '#FF0000'); },
  'Japan': (g, W, H) => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); disc(g, W / 2, H / 2, H * .3, '#BC002D'); },
  'South Korea': (g, W, H) => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); disc(g, W / 2, H / 2, H * .25, '#CD2E3A'); g.fillStyle = '#0047A0'; g.beginPath(); g.arc(W / 2, H / 2, H * .25, 0, Math.PI); g.fill(); },
  'North Korea': (g, W, H) => { hz('#024FA2', '#ED1C27', '#ED1C27', '#ED1C27', '#024FA2')(g, W, H); g.fillStyle = '#FFFFFF'; g.fillRect(0, H * .19, W, H * .04); g.fillRect(0, H * .77, W, H * .04); disc(g, W * .33, H / 2, H * .2, '#FFFFFF'); star(g, W * .33, H / 2, H * .18, '#ED1C27'); },
  'China': (g, W, H) => { g.fillStyle = '#DE2910'; g.fillRect(0, 0, W, H); star(g, W * .17, H * .27, H * .17, '#FFDE00'); [[.33, .1], [.4, .2], [.4, .35], [.33, .45]].forEach(([x, y]) => star(g, W * x, H * y, H * .055, '#FFDE00')); },
  'Taiwan': (g, W, H) => { g.fillStyle = '#FE0000'; g.fillRect(0, 0, W, H); g.fillStyle = '#000095'; g.fillRect(0, 0, W / 2, H / 2); disc(g, W / 4, H / 4, H * .12, '#FFFFFF'); },
  'Vietnam': (g, W, H) => { g.fillStyle = '#DA251D'; g.fillRect(0, 0, W, H); star(g, W / 2, H / 2, H * .3, '#FFFF00'); },
  'Malaysia': (g, W, H) => { for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#FFFFFF' : '#CC0001'; g.fillRect(0, H * i / 14, W, H / 14 + 1); } g.fillStyle = '#010066'; g.fillRect(0, 0, W / 2, H * 8 / 14); crescent(g, W * .18, H * .29, H * .2, '#FFCC00', '#010066'); star(g, W * .34, H * .29, H * .12, '#FFCC00'); },
  'Singapore': (g, W, H) => { hz('#EF3340', '#FFFFFF')(g, W, H); crescent(g, W * .17, H * .25, H * .17, '#FFFFFF', '#EF3340'); },
  'Philippines': (g, W, H) => { hz('#0038A8', '#CE1126')(g, W, H); g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .45, H / 2); g.lineTo(0, H); g.fill(); star(g, W * .14, H / 2, H * .12, '#FCD116'); },
  'Thailand': hz('#A51931', '#F4F5F8', '#2D2A4A', '#2D2A4A', '#F4F5F8', '#A51931'),
  'Cambodia': hz('#032EA1', '#E00025', '#E00025', '#032EA1'),
  'Myanmar': (g, W, H) => { hz('#FECB00', '#34B233', '#EA2839')(g, W, H); star(g, W / 2, H * .55, H * .35, '#FFFFFF'); },
  'Laos': (g, W, H) => { hz('#CE1126', '#002868', '#002868', '#CE1126')(g, W, H); disc(g, W / 2, H / 2, H * .2, '#FFFFFF'); },
  'Brunei': (g, W, H) => { g.fillStyle = '#F7E017'; g.fillRect(0, 0, W, H); g.strokeStyle = '#FFFFFF'; g.lineWidth = H * .14; g.beginPath(); g.moveTo(0, H * .2); g.lineTo(W, H * .7); g.stroke(); g.strokeStyle = '#000000'; g.lineWidth = H * .1; g.beginPath(); g.moveTo(0, H * .32); g.lineTo(W, H * .82); g.stroke(); disc(g, W / 2, H / 2, H * .15, '#CF1126'); },
  'Timor-Leste': (g, W, H) => { g.fillStyle = '#DC241F'; g.fillRect(0, 0, W, H); g.fillStyle = '#FFC726'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .5, H / 2); g.lineTo(0, H); g.fill(); g.fillStyle = '#000000'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .33, H / 2); g.lineTo(0, H); g.fill(); star(g, W * .11, H / 2, H * .1, '#FFFFFF'); },
  'India': (g, W, H) => { hz('#FF9933', '#FFFFFF', '#138808')(g, W, H); g.strokeStyle = '#000080'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, H / 2, H * .13, 0, Math.PI * 2); g.stroke(); },
  'Pakistan': (g, W, H) => { g.fillStyle = '#01411C'; g.fillRect(0, 0, W, H); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W * .25, H); crescent(g, W * .6, H / 2, H * .28, '#FFFFFF', '#01411C'); },
  'Bangladesh': (g, W, H) => { g.fillStyle = '#006A4E'; g.fillRect(0, 0, W, H); disc(g, W * .45, H / 2, H * .3, '#F42A41'); },
  'Turkey': (g, W, H) => { g.fillStyle = '#E30A17'; g.fillRect(0, 0, W, H); crescent(g, W * .38, H / 2, H * .25, '#FFFFFF', '#E30A17'); star(g, W * .55, H / 2, H * .1, '#FFFFFF'); },
  'Egypt': (g, W, H) => { hz('#CE1126', '#FFFFFF', '#000000')(g, W, H); disc(g, W / 2, H / 2, H * .1, '#C09300'); },
  'Iraq': hz('#CE1126', '#FFFFFF', '#000000'),
  'Syria': (g, W, H) => { hz('#CE1126', '#FFFFFF', '#000000')(g, W, H); star(g, W * .38, H / 2, H * .1, '#007A3D'); star(g, W * .62, H / 2, H * .1, '#007A3D'); },
  'Yemen': hz('#CE1126', '#FFFFFF', '#000000'),
  'Iran': hz('#239F40', '#FFFFFF', '#DA0000'),
  'Afghanistan': vt('#000000', '#D32011', '#007A36'),
  'Saudi Arabia': (g, W, H) => { g.fillStyle = '#006C35'; g.fillRect(0, 0, W, H); g.fillStyle = '#FFFFFF'; g.fillRect(W * .2, H * .62, W * .6, H * .05); g.fillRect(W * .25, H * .35, W * .5, H * .12); },
  'United Arab Emirates': (g, W, H) => { hz('#00732F', '#FFFFFF', '#000000')(g, W, H); g.fillStyle = '#FF0000'; g.fillRect(0, 0, W * .25, H); },
  'Israel': (g, W, H) => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); g.fillStyle = '#0038B8'; g.fillRect(0, H * .1, W, H * .14); g.fillRect(0, H * .76, W, H * .14); g.strokeStyle = '#0038B8'; g.lineWidth = 5; for (const s of [1, -1]) { g.beginPath(); g.moveTo(W / 2, H / 2 - s * H * .2); g.lineTo(W / 2 + H * .17, H / 2 + s * H * .1); g.lineTo(W / 2 - H * .17, H / 2 + s * H * .1); g.closePath(); g.stroke(); } },
  'Palestine': (g, W, H) => { hz('#000000', '#FFFFFF', '#007A3D')(g, W, H); g.fillStyle = '#CE1126'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .4, H / 2); g.lineTo(0, H); g.fill(); },
  'Jordan': (g, W, H) => { hz('#000000', '#FFFFFF', '#007A3D')(g, W, H); g.fillStyle = '#CE1126'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .45, H / 2); g.lineTo(0, H); g.fill(); star(g, W * .14, H / 2, H * .07, '#FFFFFF'); },
  'Lebanon': (g, W, H) => { hz('#ED1C24', '#FFFFFF', '#FFFFFF', '#ED1C24')(g, W, H); star(g, W / 2, H / 2, H * .2, '#00A651'); },
  'Libya': (g, W, H) => { hz('#E70013', '#000000', '#000000', '#239E46')(g, W, H); crescent(g, W * .47, H / 2, H * .14, '#FFFFFF', '#000000'); },
  'Morocco': (g, W, H) => { g.fillStyle = '#C1272D'; g.fillRect(0, 0, W, H); g.strokeStyle = '#006233'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI * 4 / 5; g.lineTo(W / 2 + Math.cos(a) * H * .25, H / 2 + Math.sin(a) * H * .25); } g.closePath(); g.stroke(); },
  'Algeria': (g, W, H) => { vt('#006233', '#FFFFFF')(g, W, H); crescent(g, W / 2, H / 2, H * .25, '#D21034', '#FFFFFF'); },
  'Tunisia': (g, W, H) => { g.fillStyle = '#E70013'; g.fillRect(0, 0, W, H); disc(g, W / 2, H / 2, H * .25, '#FFFFFF'); crescent(g, W / 2, H / 2, H * .18, '#E70013', '#FFFFFF'); },
  'Nigeria': vt('#008751', '#FFFFFF', '#008751'),
  'South Africa': (g, W, H) => { hz('#E03C31', '#007749', '#001489')(g, W, H); g.fillStyle = '#000000'; g.beginPath(); g.moveTo(0, H * .15); g.lineTo(W * .3, H / 2); g.lineTo(0, H * .85); g.fill(); },
  'Ethiopia': (g, W, H) => { hz('#078930', '#FCDD09', '#DA121A')(g, W, H); disc(g, W / 2, H / 2, H * .2, '#0F47AF'); star(g, W / 2, H / 2, H * .15, '#FCDD09'); },
  'Kenya': hz('#000000', '#BB0000', '#006600'),
  'Sweden': (g, W, H) => cross(g, W, H, '#006AA7', '#FECC00'),
  'Finland': (g, W, H) => cross(g, W, H, '#FFFFFF', '#002F6C'),
  'Norway': (g, W, H) => cross(g, W, H, '#BA0C2F', '#FFFFFF', true, '#00205B'),
  'Denmark': (g, W, H) => cross(g, W, H, '#C8102E', '#FFFFFF'),
  'Iceland': (g, W, H) => cross(g, W, H, '#02529C', '#FFFFFF', true, '#DC1E35'),
  'Switzerland': (g, W, H) => { g.fillStyle = '#DA291C'; g.fillRect(0, 0, W, H); g.fillStyle = '#FFFFFF'; g.fillRect(W / 2 - H * .07, H * .2, H * .14, H * .6); g.fillRect(W / 2 - H * .3, H * .43, H * .6, H * .14); },
  'Greece': (g, W, H) => { for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#FFFFFF' : '#0D5EAF'; g.fillRect(0, H * i / 9, W, H / 9 + 1); } g.fillStyle = '#0D5EAF'; g.fillRect(0, 0, H * 5 / 9, H * 5 / 9); g.fillStyle = '#FFFFFF'; g.fillRect(H * 2 / 9, 0, H / 9, H * 5 / 9); g.fillRect(0, H * 2 / 9, H * 5 / 9, H / 9); },
  'United Kingdom': (g, W, H) => { g.fillStyle = '#012169'; g.fillRect(0, 0, W, H); g.strokeStyle = '#FFFFFF'; g.lineWidth = H * .2; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, H); g.moveTo(W, 0); g.lineTo(0, H); g.stroke(); g.strokeStyle = '#C8102E'; g.lineWidth = H * .07; g.stroke(); g.fillStyle = '#FFFFFF'; g.fillRect(W / 2 - H * .17, 0, H * .34, H); g.fillRect(0, H * .33, W, H * .34); g.fillStyle = '#C8102E'; g.fillRect(W / 2 - H * .1, 0, H * .2, H); g.fillRect(0, H * .4, W, H * .2); },
  'United States of America': (g, W, H) => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#FFFFFF' : '#B22234'; g.fillRect(0, H * i / 13, W, H / 13 + 1); } g.fillStyle = '#3C3B6E'; g.fillRect(0, 0, W * .4, H * 7 / 13); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) star(g, W * (.05 + c * .075), H * (.07 + r * .12), H * .035, '#FFFFFF'); },
  'Canada': (g, W, H) => { vt('#D80621', '#FFFFFF', '#FFFFFF', '#D80621')(g, W, H); star(g, W / 2, H / 2, H * .25, '#D80621'); },
  'Mexico': (g, W, H) => { vt('#006847', '#FFFFFF', '#CE1126')(g, W, H); disc(g, W / 2, H / 2, H * .1, '#8C5A2B'); },
  'Brazil': (g, W, H) => { g.fillStyle = '#009C3B'; g.fillRect(0, 0, W, H); g.fillStyle = '#FFDF00'; g.beginPath(); g.moveTo(W / 2, H * .1); g.lineTo(W * .9, H / 2); g.lineTo(W / 2, H * .9); g.lineTo(W * .1, H / 2); g.fill(); disc(g, W / 2, H / 2, H * .22, '#002776'); },
  'Argentina': (g, W, H) => { hz('#74ACDF', '#FFFFFF', '#74ACDF')(g, W, H); disc(g, W / 2, H / 2, H * .1, '#F6B40E'); },
  'Chile': (g, W, H) => { hz('#FFFFFF', '#D52B1E')(g, W, H); g.fillStyle = '#0039A6'; g.fillRect(0, 0, W / 3, H / 2); star(g, W / 6, H / 4, H * .1, '#FFFFFF'); },
  'Colombia': hz('#FCD116', '#FCD116', '#003893', '#CE1126'),
  'Peru': vt('#D91023', '#FFFFFF', '#D91023'),
  'Venezuela': hz('#FFCC00', '#00247D', '#CF142B'),
  'Cuba': (g, W, H) => { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#FFFFFF' : '#002A8F'; g.fillRect(0, H * i / 5, W, H / 5 + 1); } g.fillStyle = '#CF142B'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .43, H / 2); g.lineTo(0, H); g.fill(); star(g, W * .14, H / 2, H * .1, '#FFFFFF'); },
  'Australia': (g, W, H) => { g.fillStyle = '#012169'; g.fillRect(0, 0, W, H); star(g, W * .25, H * .75, H * .1, '#FFFFFF'); [[.75, .2], [.65, .45], [.85, .4], [.75, .8]].forEach(([x, y]) => star(g, W * x, H * y, H * .06, '#FFFFFF')); g.fillStyle = '#FFFFFF'; g.fillRect(0, H * .2, W * .5, H * .1); g.fillRect(W * .2, 0, W * .1, H * .5); g.fillStyle = '#C8102E'; g.fillRect(0, H * .22, W * .5, H * .06); g.fillRect(W * .22, 0, W * .06, H * .5); },
  'New Zealand': (g, W, H) => { g.fillStyle = '#012169'; g.fillRect(0, 0, W, H); [[.75, .2], [.65, .45], [.85, .4], [.75, .8]].forEach(([x, y]) => star(g, W * x, H * y, H * .07, '#C8102E')); g.fillStyle = '#FFFFFF'; g.fillRect(0, H * .2, W * .5, H * .1); g.fillRect(W * .2, 0, W * .1, H * .5); },
  'Papua New Guinea': (g, W, H) => { g.fillStyle = '#000000'; g.fillRect(0, 0, W, H); g.fillStyle = '#CE1126'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H); g.fill(); },
  'Mongolia': vt('#C4272F', '#015197', '#C4272F'),
  'Kazakhstan': (g, W, H) => { g.fillStyle = '#00AFCA'; g.fillRect(0, 0, W, H); disc(g, W / 2, H * .45, H * .2, '#FEC50C'); },
  'Sri Lanka': (g, W, H) => { g.fillStyle = '#FFBE29'; g.fillRect(0, 0, W, H); g.fillStyle = '#8D153A'; g.fillRect(W * .3, H * .08, W * .62, H * .84); g.fillStyle = '#00534E'; g.fillRect(W * .06, H * .08, W * .1, H * .84); g.fillStyle = '#EB7400'; g.fillRect(W * .17, H * .08, W * .1, H * .84); },
  'Nepal': (g, W, H) => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); g.fillStyle = '#DC143C'; g.beginPath(); g.moveTo(W * .2, 0); g.lineTo(W * .75, H * .45); g.lineTo(W * .35, H * .45); g.lineTo(W * .75, H); g.lineTo(W * .2, H); g.fill(); },
  'Czechia': (g, W, H) => { hz('#FFFFFF', '#D7141A')(g, W, H); g.fillStyle = '#11457E'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .5, H / 2); g.lineTo(0, H); g.fill(); },
  'Serbia': hz('#C6363C', '#0C4076', '#FFFFFF'),
  'Croatia': hz('#FF0000', '#FFFFFF', '#171796'),
  'Georgia': (g, W, H) => cross(g, W, H, '#FFFFFF', '#FF0000', false),
  'Qatar': (g, W, H) => { g.fillStyle = '#8A1538'; g.fillRect(0, 0, W, H); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W * .3, H); },
  'Kuwait': (g, W, H) => { hz('#007A3D', '#FFFFFF', '#CE1126')(g, W, H); g.fillStyle = '#000000'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .25, H / 3); g.lineTo(W * .25, H * 2 / 3); g.lineTo(0, H); g.fill(); },
  'Oman': (g, W, H) => { hz('#FFFFFF', '#DB161B', '#008000')(g, W, H); g.fillStyle = '#DB161B'; g.fillRect(0, 0, W * .25, H); },
  'Sudan': (g, W, H) => { hz('#D21034', '#FFFFFF', '#000000')(g, W, H); g.fillStyle = '#007229'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .33, H / 2); g.lineTo(0, H); g.fill(); },
  'Somalia': (g, W, H) => { g.fillStyle = '#4189DD'; g.fillRect(0, 0, W, H); star(g, W / 2, H / 2, H * .25, '#FFFFFF'); },
  '_EU': (g, W, H) => { g.fillStyle = '#003399'; g.fillRect(0, 0, W, H); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; star(g, W / 2 + Math.cos(a) * H * .32, H / 2 + Math.sin(a) * H * .32, H * .05, '#FFCC00'); } },
  '_ASEAN': (g, W, H) => { g.fillStyle = '#0039A6'; g.fillRect(0, 0, W, H); disc(g, W / 2, H / 2, H * .3, '#CE1126'); disc(g, W / 2, H / 2, H * .25, '#FFCC00'); },
  '_UN': (g, W, H) => { g.fillStyle = '#5B92E5'; g.fillRect(0, 0, W, H); g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.beginPath(); g.arc(W / 2, H / 2, H * .25, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(W / 2 - H * .25, H / 2); g.lineTo(W / 2 + H * .25, H / 2); g.moveTo(W / 2, H / 2 - H * .25); g.lineTo(W / 2, H / 2 + H * .25); g.stroke(); },
};
/** kawasan → bendera organisasi */
export const REGION_FLAG: Record<string, string> = { 'eropa': '_EU', 'uni eropa': '_EU', 'asia tenggara': '_ASEAN', 'asean': '_ASEAN', 'pbb': '_UN', 'dunia': '_UN' };
export const hasFlag = (k?: string) => !!k && !!FLAGS[k];

const cacheC = new Map<string, any>();
function flagCanvas(key: string): any {
  let c = cacheC.get(key); if (c) return c; const W = 300, H = 200;
  c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d'); (FLAGS[key] ?? FLAGS._UN)(g, W, H); cacheC.set(key, c); return c;
}
/** bendera berkibar di tiang. (0,0) = kaki tiang; tinggi total ±h px */
export function drawWavingFlag(ctx: Ctx, key: string, t: number, h: number, k = 1) {
  const c = flagCanvas(key); const fw = h * .62, fh = fw * 2 / 3; const pole = h; const top = -pole;
  ctx.save();
  ctx.fillStyle = 'rgba(40,25,10,.3)'; ctx.beginPath(); ctx.ellipse(4, 2, h * .06, h * .02, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4A3520'; ctx.lineWidth = Math.max(2, h * .028); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, top); ctx.stroke();
  ctx.fillStyle = '#C9922E'; ctx.beginPath(); ctx.arc(0, top, h * .03, 0, Math.PI * 2); ctx.fill();
  const N = 24; const sw = fw / N; const amp = fh * .09;
  for (let i = 0; i < N; i++) {
    const u = i / N; const off = Math.sin(t * 5 - u * 6) * amp * u; const shade = .85 + .15 * Math.cos(t * 5 - u * 6);
    ctx.globalAlpha = k; ctx.drawImage(c, 300 * u, 0, 300 / N + .6, 200, i * sw, top + h * .02 + off, (sw + .6) * k, fh);
    if (shade < .95) { ctx.fillStyle = `rgba(0,0,0,${(1 - shade) * .9})`; ctx.fillRect(i * sw, top + h * .02 + off, sw + .6, fh); }
  }
  ctx.restore();
}
