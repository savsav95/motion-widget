import * as Ch from '../src/character';
import { C } from '../src/core';
(window as any).drawGrid = (mode: string, t: number) => {
  const c = document.getElementById('c') as HTMLCanvasElement; const ctx = c.getContext('2d')!;
  const items: any[] = mode === 'presets' ? Ch.CHARACTERS.map(n => [n, 'idle', 'neutral']) :
    mode === 'poses' ? Ch.POSES.map((p, i) => ['man', p, ['neutral','happy','talk','shock','scared','think','sad','angry','worry','wink','smirk','sleepy','happy','sad','angry','neutral','happy'][i]]) :
    Ch.EXPRESSIONS.map(e => ['woman', 'idle', e]);
  const cols = mode === 'expr' ? 6 : 6, cw = 300, chh = mode === 'expr' ? 300 : 460;
  c.width = cols * cw; c.height = Math.ceil(items.length / cols) * chh;
  items.forEach(([name, pose, expr], i) => {
    const x = (i % cols) * cw, y = Math.floor(i / cols) * chh;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, chh); ctx.clip(); ctx.fillStyle = i % 2 ? '#F7C1DE' : '#C9C3EE'; ctx.fillRect(x, y, cw, chh);
    const st: Ch.CharState = { pose, prevPose: pose, poseK: 1, expr, look: [0, 0], blink: false, mouth: .6, walkPhase: t * 10, walking: pose === 'walk', running: pose === 'run', t };
    const L = Ch.PRESETS[name as Ch.CharacterName];
    if (mode === 'expr') { ctx.translate(x + cw / 2, y + 160); ctx.scale(1.0, 1.0); ctx.translate(0, 330); }
    else { const s = .5 * (L.scale ?? 1); ctx.translate(x + cw / 2, y + chh - 50 - 262 * s); ctx.scale(s, s); }
    Ch.drawCharacter(ctx, L, st); ctx.restore();
    ctx.fillStyle = '#000'; ctx.font = 'bold 20px sans-serif'; ctx.fillText(`${name}/${pose}/${expr}`, x + 6, y + 22);
  });
};
