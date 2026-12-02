import { BG, BACKGROUNDS, FG, FOREGROUNDS } from '../src/backgrounds';
(window as any).drawBg = (mode: string, t: number) => {
  const c = document.getElementById('c') as HTMLCanvasElement; const ctx = c.getContext('2d')!;
  const list: readonly string[] = mode === 'bg' ? BACKGROUNDS : FOREGROUNDS.filter(f => f !== 'none');
  const cols = 8, cw = 225, ch = 400; c.width = cols * cw; c.height = Math.ceil(list.length / cols) * ch;
  const F = { W: 1080, H: 1920, floor: 1520, u: 1, v: true };
  list.forEach((n, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip(); ctx.translate(x, y); ctx.scale(cw / 1080, ch / 1920);
    if (mode === 'bg') (BG as any)[n](ctx, F, t); else { ctx.fillStyle = '#C9C3EE'; ctx.fillRect(0, 0, 1080, 1920); (FG as any)[n](ctx, F, t); }
    ctx.restore(); ctx.fillStyle = '#000'; ctx.fillRect(x, y, cw, 26); ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(n, x + 6, y + 19); });
};
