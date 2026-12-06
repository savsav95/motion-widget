import { RS, setBoard, WBP } from '../src/core';
import { PROPS_ALL } from '../src/props';
import { validateAiProp, registerAiProp } from '../src/aiprops';
import { matchProp } from '../src/props';
(window as any).loadAi = (list: any[]) => list.map(r => { const v = validateAiProp(r); if (v.ok) registerAiProp(v.prop!); return { name: r.name, ok: v.ok, notes: v.notes }; });
(window as any).matchProp = matchProp;
(window as any).sheet = (names: string[], mode: string, t = .5) => {
  const c = document.getElementById('c') as HTMLCanvasElement; const ctx = c.getContext('2d')!;
  const cols = 6, cw = 260, ch = 260; c.width = cols * cw; c.height = Math.ceil(names.length / cols) * ch;
  RS.mode = (mode === 'dark' || mode === 'white' ? 'whiteboard' : mode) as any; RS.t = t; setBoard(mode === 'white' ? 'white' : 'dark');
  names.forEach((n, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip();
    ctx.fillStyle = RS.mode === 'whiteboard' ? WBP.board : mode === 'paper' ? '#E9DCC4' : mode === 'stick' ? '#F7F6F1' : (i % 2 ? '#F7C1DE' : '#C9C3EE'); ctx.fillRect(x, y, cw, ch);
    ctx.translate(x + cw / 2, y + ch / 2 + 10); ctx.scale(.45, .45); PROPS_ALL[n]?.(ctx, t, { progress: .8 }); ctx.restore();
    ctx.fillStyle = RS.mode === 'whiteboard' && mode !== 'white' ? '#fff' : '#000'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(n, x + 6, y + 20); });
  RS.mode = 'flat';
};
