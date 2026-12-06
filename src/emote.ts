// Efek ekspresi tokoh (gaya kartun): asap dari kepala, menangis, bom marah, urat marah, keringat, hati, ide, dll.
// Digambar di koordinat lokal tokoh (0,0 = pinggul; tengah kepala ±(0,-330); ubun-ubun ±-470).
import { Ctx, C, sh, fl, circ, ell, line, tube, withT, easeBack, easeOut, seg, clamp } from './core';

export const EMOTES = ['steam', 'cry', 'bomb', 'anger', 'sweat', 'love', 'idea', 'question', 'shock', 'zzz', 'gloom', 'dizzy', 'sparkle'] as const;
export type EmoteName = typeof EMOTES[number];

/** ekspresi wajah yang cocok untuk tiap efek */
export const EMOTE_EXPR: Record<EmoteName, string> = { steam: 'angry', cry: 'sad', bomb: 'angry', anger: 'angry', sweat: 'worry', love: 'happy', idea: 'happy', question: 'think', shock: 'shock', zzz: 'sleepy', gloom: 'sad', dizzy: 'worry', sparkle: 'happy' };

function txt(ctx: Ctx, s: string, x: number, y: number, size: number, col: string) {
  ctx.save(); ctx.font = `900 ${size}px "Fredoka", "Poppins", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * .16; ctx.strokeStyle = C.O; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore();
}
const heart = (ctx: Ctx, x: number, y: number, s: number, col = C.red) => withT(ctx, x, y, 0, s, () => sh(ctx, 'M0,26 Q-46,-4 -30,-30 Q-12,-50 0,-24 Q12,-50 30,-30 Q46,-4 0,26Z', col, true, 5));
const star = (ctx: Ctx, x: number, y: number, s: number, rot: number) => withT(ctx, x, y, rot, s, () => sh(ctx, 'M0,-30 L9,-9 L30,-7 L13,7 L19,29 L0,16 L-19,29 L-13,7 L-30,-7 L-9,-9Z', C.yellow, true, 5));

/**
 * @param k  0→1 muncul (pop)
 * @param u  waktu sejak efek dimulai (detik)
 * @param top  y ubun-ubun (lokal tokoh)
 * @param headY y tengah kepala
 */
export function drawEmote(ctx: Ctx, name: EmoteName, t: number, u: number, top = -470, headY = -330) {
  const k = easeBack(seg(u, 0, .35)); if (k <= 0) return;
  ctx.save();
  switch (name) {
    case 'steam': { // asap mengepul dari dua sisi kepala
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const p = ((u * .9 + i / 4) % 1); const x = s * (95 + p * 70), y = top + 70 - p * 200; ctx.save(); ctx.globalAlpha *= (1 - p) * clamp(u * 3);
        circ(ctx, x, y, (26 + p * 40) * k, '#F4F4F8', C.O, 5); ctx.restore();
      }
      if (Math.sin(t * 18) > 0) for (const s of [-1, 1]) line(ctx, `M${s * 80},${top + 50} L${s * 104},${top + 20}`, 6, C.red);
      break;
    }
    case 'cry': { // air mata mengalir deras dari kedua mata + tetes terpercik
      const ey = headY + 8;
      for (const [x, s] of [[-26, -1], [36, 1]] as const) {
        const L = 110 * clamp(u * 1.5) * k;
        tube(ctx, `M${x},${ey} Q${x + s * 8},${ey + L * .5} ${x + s * 4},${ey + L}`, C.O, 22); tube(ctx, `M${x},${ey} Q${x + s * 8},${ey + L * .5} ${x + s * 4},${ey + L}`, '#8FD3F5', 13);
        for (let i = 0; i < 3; i++) { const p = ((u * 1.6 + i / 3) % 1); const dx = x + s * (20 + p * 120), dy = ey - 10 - Math.sin(p * Math.PI) * 60 + p * 80;
          ctx.save(); ctx.globalAlpha *= 1 - p; withT(ctx, dx, dy, 0, .8, () => sh(ctx, 'M0,-16 Q12,0 9,8 Q0,16 -9,8 Q-12,0 0,-16Z', '#8FD3F5', true, 4)); ctx.restore(); }
      }
      break;
    }
    case 'bomb': { // bom bersumbu menyala di atas kepala, bergetar
      const sx = Math.sin(t * 40) * 3 * k;
      withT(ctx, 60 + sx, top - 70, -10, k, () => {
        circ(ctx, 0, 0, 62, '#2A2D52'); fl(ctx, 'M20,-48 Q54,-30 56,10 Q40,-20 20,-48Z', '#5E64A3');
        sh(ctx, 'M18,-66 L50,-66 L50,-48 L18,-48Z', '#5E64A3', true, 5);
        line(ctx, 'M34,-66 Q40,-100 70,-104', 6, C.brown2);
        const f = .8 + .3 * Math.sin(t * 30); withT(ctx, 72, -106, 0, f, () => { sh(ctx, 'M0,-26 L7,-8 L26,-6 L10,6 L16,24 L0,12 L-16,24 L-10,6 L-26,-6 L-7,-8Z', C.orange, true, 4); circ(ctx, 0, 0, 7, C.yellow, false); });
        circ(ctx, -20, -18, 10, '#FFFFFF', false);
      });
      // garis kesal
      for (let i = 0; i < 3; i++) { const a = -2.6 + i * .5; line(ctx, `M${60 + Math.cos(a) * 85},${top - 70 + Math.sin(a) * 85} L${60 + Math.cos(a) * 110},${top - 70 + Math.sin(a) * 110}`, 6, C.red); }
      break;
    }
    case 'anger': { // simbol urat marah (empat siku merah) berdenyut di sisi kepala
      const p = 1 + .15 * Math.sin(t * 10);
      withT(ctx, 95, top + 30, 0, k * p, () => { for (const r of [0, 90, 180, 270]) withT(ctx, 0, 0, r, 1, () => { tube(ctx, 'M8,-34 Q8,-8 34,-8', C.O, 20); tube(ctx, 'M8,-34 Q8,-8 34,-8', C.red, 11); }); });
      break;
    }
    case 'sweat': { // tetes keringat besar meluncur di pelipis
      const p = (u * .6) % 1; const y = top + 70 + p * 80;
      withT(ctx, 100, y, 15, 1.4 * k, () => { sh(ctx, 'M0,-26 Q18,2 14,12 Q0,26 -14,12 Q-18,2 0,-26Z', '#BFE3F5', true, 4); fl(ctx, 'M-6,0 Q-8,10 -2,14', C.white); });
      withT(ctx, -96, top + 90 + ((u * .6 + .5) % 1) * 60, -15, .9 * k, () => sh(ctx, 'M0,-26 Q18,2 14,12 Q0,26 -14,12 Q-18,2 0,-26Z', '#BFE3F5', true, 4));
      break;
    }
    case 'love': for (let i = 0; i < 4; i++) { const p = ((u * .5 + i / 4) % 1); ctx.save(); ctx.globalAlpha *= Math.min(1, (1 - p) * 2); heart(ctx, Math.sin(p * 6 + i * 2) * 60 + (i - 1.5) * 40, top - 20 - p * 200, (.7 + .3 * (i % 2)) * k, i % 2 ? C.pink : C.red); ctx.restore(); } break;
    case 'idea': {
      withT(ctx, 0, top - 110 + Math.sin(t * 3) * 6, 0, k, () => {
        ctx.save(); ctx.globalAlpha *= .5 + .3 * Math.sin(t * 8); circ(ctx, 0, -10, 90, '#FFF3B0', false); ctx.restore();
        for (let i = 0; i < 7; i++) { const a = -Math.PI + i * Math.PI / 6; line(ctx, `M${Math.cos(a) * 80},${-10 + Math.sin(a) * 80} L${Math.cos(a) * 110},${-10 + Math.sin(a) * 110}`, 6, C.yellow2); }
        sh(ctx, 'M-46,-20 Q-50,-76 0,-78 Q50,-76 46,-20 Q40,10 26,28 L-26,28 Q-40,10 -46,-20Z', C.yellow);
        sh(ctx, 'M-24,28 L24,28 L22,58 L-22,58Z', C.grey, true, 5); line(ctx, 'M-22,40 L22,40', 4);
        line(ctx, 'M-12,20 L-12,-10 Q0,-26 12,-10 L12,20', 4, C.orange);
      });
      break;
    }
    case 'question': withT(ctx, 40, top - 80 + Math.abs(Math.sin(t * 4)) * -20, Math.sin(t * 3) * 10, k, () => { txt(ctx, '?', 0, 0, 150, C.yellow); txt(ctx, '?', -90, 40, 80, C.sky); }); break;
    case 'shock': {
      withT(ctx, 0, top - 70, 0, k, () => { txt(ctx, '!', 0, 0, 160, C.red); });
      for (let i = 0; i < 6; i++) { const a = -Math.PI * .95 + i * Math.PI * .18, r0 = 140, r1 = 175 + 15 * Math.sin(t * 20 + i); line(ctx, `M${Math.cos(a) * r0},${headY + Math.sin(a) * r0} L${Math.cos(a) * r1},${headY + Math.sin(a) * r1}`, 7); }
      break;
    }
    case 'zzz': for (let i = 0; i < 3; i++) { const p = ((u * .4 + i / 3) % 1); ctx.save(); ctx.globalAlpha *= Math.min(1, (1 - p) * 2) * k; txt(ctx, 'Z', 80 + p * 110, top - p * 170, 50 + p * 50, C.white); ctx.restore(); } break;
    case 'gloom': { // awan mendung + hujan kecil di atas kepala
      withT(ctx, 0, top - 90 + Math.sin(t * 1.5) * 5, 0, k, () => {
        ctx.save(); ctx.beginPath(); ctx.rect(-140, 30, 280, 160); ctx.clip();
        for (let i = 0; i < 7; i++) { const p = ((t * 1.6 + i * .37) % 1); line(ctx, `M${-100 + i * 33},${40 + p * 140} L${-108 + i * 33},${64 + p * 140}`, 5, '#6A93E6'); }
        ctx.restore();
        sh(ctx, 'M-120,30 Q-150,-10 -110,-36 Q-100,-80 -50,-74 Q-20,-110 30,-90 Q80,-104 100,-60 Q150,-50 136,0 Q140,36 100,38 L-90,40 Q-120,40 -120,30Z', '#7B7F9E');
        fl(ctx, 'M-110,20 Q0,46 130,10 Q132,36 100,38 L-90,40 Q-116,40 -110,20Z', '#626685');
      });
      break;
    }
    case 'dizzy': for (let i = 0; i < 4; i++) { const a = t * 3.5 + i * Math.PI / 2; star(ctx, Math.cos(a) * 120, top + 10 + Math.sin(a) * 30, (.8 + .2 * Math.sin(a)) * k, a * 40); } break;
    case 'sparkle': for (let i = 0; i < 4; i++) { const p = ((u * .7 + i / 4) % 1); ctx.save(); ctx.globalAlpha *= Math.sin(p * Math.PI); const x = [-130, 120, -60, 150][i], y = top + [-20, 10, -90, -70][i];
      withT(ctx, x, y, p * 90, (.6 + .6 * Math.sin(p * Math.PI)) * k, () => sh(ctx, 'M0,-34 Q4,-4 34,0 Q4,4 0,34 Q-4,4 -34,0 Q-4,-4 0,-34Z', i % 2 ? C.yellow : C.white, true, 4)); ctx.restore(); } break;
  }
  ctx.restore();
}

/** emosi dari kalimat (Bahasa Indonesia) → efek */
export const EMOTE_RULES: [RegExp, EmoteName[]][] = [
  [/(menangis|nangis|tangis|air mata|tersedu|terisak|meratap)/i, ['cry']],
  [/(marah|murka|geram|ngamuk|mengamuk|naik pitam|emosi|meledak)/i, ['bomb', 'steam', 'anger']],
  [/(kesal|jengkel|sebal|dongkol|kesel|frustrasi|frustasi|stres|stress)/i, ['steam', 'anger']],
  [/(pusing|bingung sekali|mumet|kepala berputar|linglung|mabuk)/i, ['dizzy']],
  [/(bingung|heran|bertanya-tanya|tidak mengerti|tak mengerti|penasaran)/i, ['question']],
  [/(kaget|terkejut|syok|shock|tersentak|kagetnya)/i, ['shock']],
  [/(gugup|grogi|cemas|khawatir|was-was|panik|takut|malu|canggung|tegang)/i, ['sweat']],
  [/(sedih|kecewa|putus asa|patah hati|murung|galau|duka|terpuruk|kesepian)/i, ['gloom']],
  [/(jatuh cinta|cinta|sayang|kasmaran|romantis|rindu|kangen|naksir|pacar)/i, ['love']],
  [/(\bide\b|gagasan|terpikir|ilham|solusi|akal|tercerahkan|sadar bahwa)/i, ['idea']],
  [/(ngantuk|mengantuk|tertidur|\btidur\b|lelah|capek|letih|begadang)/i, ['zzz']],
  [/(senang|bahagia|gembira|girang|bangga|puas|berhasil|sukses|menang)/i, ['sparkle']],
];
export function emoteFor(text: string, r: () => number): EmoteName | undefined {
  for (const [re, list] of EMOTE_RULES) if (re.test(text)) return list[Math.floor(r() * list.length) % list.length];
  return undefined;
}
export { easeOut };
