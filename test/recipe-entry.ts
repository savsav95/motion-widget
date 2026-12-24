import { PROPS_ALL } from '../src/props';
import { RS, setBoard, WBP } from '../src/core';
import { cleanRecipe, drawRecipe } from '../src/recipe';
/** galeri resep: baris resep + (opsional) benda buatan tangan sebagai pembanding */
(window as any).drawRecipes = (raws: any[], t: number, hand: string[] = [], board?: 'white' | 'dark') => {
  const c = document.getElementById('c') as HTMLCanvasElement; const ctx = c.getContext('2d')!;
  RS.mode = board ? 'whiteboard' : 'flat'; if (board) setBoard(board);
  const items: { n: string; f: (ctx: any) => void; hand?: boolean }[] = [];
  for (const r of raws) { const rc = cleanRecipe(r); if (rc) items.push({ n: rc.name, f: x => drawRecipe(x, rc, t) }); }
  for (const h of hand) if (PROPS_ALL[h]) items.push({ n: h + ' (tangan)', f: x => PROPS_ALL[h](x, t, { progress: .8 } as any), hand: true });
  const cols = 5, cw = 300, ch = 300; c.width = cols * cw; c.height = Math.ceil(items.length / cols) * ch;
  items.forEach((it, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip();
    ctx.fillStyle = board ? WBP.board : it.hand ? '#FFF1D6' : i % 2 ? '#F7C1DE' : '#C9C3EE'; ctx.fillRect(x, y, cw, ch);
    ctx.translate(x + cw / 2, y + ch / 2 + 6); ctx.scale(.48, .48); it.f(ctx); ctx.restore();
    ctx.fillStyle = board ? WBP.ink : '#1E1B3A'; ctx.font = 'bold 20px sans-serif'; ctx.fillText(it.n, x + 8, y + 24); });
  RS.mode = 'flat';
};
