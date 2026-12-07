import { PROP_GROUPS } from '../src/props';
import { RS, setBoard, WBP } from '../src/core';
import { WB_PROPS, WBT } from '../src/wbart';
import { WB_HOME } from '../src/wb-home';
(window as any).groups = Object.keys(PROP_GROUPS);
/** galeri benda; board = 'white'|'dark' → versi whiteboard */
(window as any).drawProps = (g: string, t: number, board?: 'white' | 'dark') => {
  const c = document.getElementById('c') as HTMLCanvasElement; const ctx = c.getContext('2d')!;
  RS.mode = board ? 'whiteboard' : 'flat'; if (board) setBoard(board); WBT.t = t;
  const list = Object.keys(PROP_GROUPS[g]); const cols = 6, cw = 260, ch = 260; c.width = cols * cw; c.height = Math.ceil(list.length / cols) * ch;
  list.forEach((n, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip(); ctx.fillStyle = board ? WBP.board : i % 2 ? '#F7C1DE' : '#C9C3EE'; ctx.fillRect(x, y, cw, ch);
    ctx.translate(x + cw / 2, y + ch / 2 + 10); ctx.scale(.45, .45); const fn = (board && (WB_PROPS[n] || WB_HOME[n])) || PROP_GROUPS[g][n]; fn(ctx, t, { progress: .8, inside: n === 'thought' || n === 'speech' ? 'coin' : undefined }); ctx.restore();
    ctx.fillStyle = board ? WBP.ink : '#000'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(n, x + 6, y + 20); });
  RS.mode = 'flat';
};
