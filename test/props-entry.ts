import { PROP_GROUPS } from '../src/props';
(window as any).groups = Object.keys(PROP_GROUPS);
(window as any).drawProps = (g: string, t: number) => {
  const c = document.getElementById('c') as HTMLCanvasElement; const ctx = c.getContext('2d')!;
  const list = Object.keys(PROP_GROUPS[g]); const cols = 6, cw = 260, ch = 260; c.width = cols * cw; c.height = Math.ceil(list.length / cols) * ch;
  list.forEach((n, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip(); ctx.fillStyle = i % 2 ? '#F7C1DE' : '#C9C3EE'; ctx.fillRect(x, y, cw, ch);
    ctx.translate(x + cw / 2, y + ch / 2 + 10); ctx.scale(.45, .45); PROP_GROUPS[g][n](ctx, t, { progress: .8, inside: n === 'thought' || n === 'speech' ? 'coin' : undefined }); ctx.restore();
    ctx.fillStyle = '#000'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(n, x + 6, y + 20); });
};
