import { renderCine } from '../src/cine3d';
let plan: any, out: HTMLCanvasElement, g: CanvasRenderingContext2D, OW = 540, OH = 960;
function init(p: any, w = 540, h = 960) { plan = p; OW = w; OH = h; out = document.createElement('canvas'); out.width = w; out.height = h; g = out.getContext('2d')!; document.body.appendChild(out); renderCine(g, plan, 0, OW, OH); return (window as any).__cineInfo; }
function frame(t: number) { renderCine(g, plan, t, OW, OH); }
(window as any).CINE = { init, frame, get dur() { return plan.duration ?? plan.scenes[plan.scenes.length - 1].end + .8; }, canvas: () => out };
