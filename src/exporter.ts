/**
 * Exporter — pratinjau, mixing audio (VO + SFX), dan ekspor MP4 di browser pengguna.
 * Butuh paket npm: mediabunny
 */
import type { AudioBufferSource, BufferTarget } from 'mediabunny';
import { Plan, SfxName, SFX_NAMES, renderFrame, canvasSize, ensureStyle } from './motionlib';
import { ensureFonts } from './styles';

export type SfxBank = Partial<Record<SfxName, AudioBuffer>>;

/** Muat file/URL audio menjadi AudioBuffer */
export async function loadAudio(src: File | Blob | string, sampleRate = 48000): Promise<AudioBuffer> {
  const buf = typeof src === 'string' ? await (await fetch(src)).arrayBuffer() : await src.arrayBuffer();
  const ac = new OfflineAudioContext(2, 1, sampleRate);
  return await ac.decodeAudioData(buf);
}

/** Muat bank SFX. Default: SFX tertanam di kode. Bisa juga dari folder URL (mis. '/sfx/'). */
export async function loadSfxBank(baseUrl?: string): Promise<SfxBank> {
  const bank: SfxBank = {};
  const SFX_DATA: Record<string, string> = baseUrl ? {} : (await import('./sfx-data')).SFX_DATA; // diunduh hanya saat perlu
  await Promise.all(SFX_NAMES.map(async n => { try { bank[n] = await loadAudio(baseUrl ? `${baseUrl}${n}.mp3` : SFX_DATA[n]); } catch { /* lewati */ } }));
  return bank;
}

/** Gabungkan VO + SFX menjadi satu AudioBuffer stereo 48 kHz */
export async function mixAudio(plan: Plan, vo: AudioBuffer | null, bank: SfxBank, opts: { sfxGain?: number } = {}): Promise<AudioBuffer> {
  const SR = 48000; const len = Math.ceil(plan.duration * SR);
  const ac = new OfflineAudioContext(2, len, SR);
  const play = (b: AudioBuffer, at: number, gain: number) => {
    const s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain(); g.gain.value = gain;
    s.connect(g).connect(ac.destination); s.start(Math.max(0, at));
  };
  if (vo) play(vo, plan.voOffset ?? 1, 1);
  const base = opts.sfxGain ?? 0.35; // SFX ±−9 dB di bawah VO
  let last: Record<string, number> = {};
  for (const e of plan.sfx ?? []) {
    const b = bank[e.name]; if (!b) continue;
    if (last[e.name] != null && e.t - last[e.name] < 0.12) continue; // hindari tumpuk identik
    last[e.name] = e.t; play(b, e.t, base * (e.gain ?? 1));
  }
  if (plan.style === 'editorial' && (plan as any).music !== 'none') addPad(ac, plan.duration, vo, plan.voOffset ?? 1);
  const out = await ac.startRendering();
  // normalisasi puncak ke −1 dBFS
  let peak = 0; for (let c = 0; c < out.numberOfChannels; c++) { const d = out.getChannelData(c); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
  const target = Math.pow(10, -1 / 20); if (peak > 0) { const k = target / peak; for (let c = 0; c < out.numberOfChannels; c++) { const d = out.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } }
  // fade-out 0,5 dtk
  const fs = Math.floor((plan.duration - .5) * SR); for (let c = 0; c < 2; c++) { const d = out.getChannelData(c); for (let i = fs; i < d.length; i++) d[i] *= 1 - (i - fs) / (d.length - fs); }
  return out;
}

/** musik latar sintetis lembut (akor pad + petikan pelan), mengecil saat narator bicara (ducking) */
function addPad(ac: OfflineAudioContext, dur: number, vo: AudioBuffer | null, voOff: number) {
  const bus = ac.createGain(); bus.gain.value = 0; bus.connect(ac.destination);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(bus);
  const BASE = .11, DUCK = .045; const g = bus.gain;
  // ducking dari selubung suara narator (per 0,1 dtk)
  g.setValueAtTime(0, 0); g.linearRampToValueAtTime(BASE, Math.min(1, dur));
  if (vo) { const d = vo.getChannelData(0); const step = Math.floor(vo.sampleRate * .1); let prev = BASE;
    for (let i = 0; i * step < d.length; i++) { let e = 0; for (let j = i * step; j < Math.min(d.length, (i + 1) * step); j += 8) e = Math.max(e, Math.abs(d[j])); const v = e > .04 ? DUCK : BASE; const at = voOff + i * .1; if (at > 1 && at < dur - 2.5 && v !== prev) { g.setTargetAtTime(v, at, v < prev ? .05 : .35); prev = v; } } }
  g.setTargetAtTime(0, Math.max(0, dur - 2.5), .7);
  const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
  const CH = [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]]; // Cmaj7, Am7, Fmaj7, G
  const beat = 60 / 100, bar = beat * 4;
  for (let t = 0, k = 0; t < dur; t += bar * 2, k++) {
    const ch = CH[k % 4]; const end = Math.min(dur, t + bar * 2);
    for (const m of ch) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = (m % 3 - 1) * 6; const a = ac.createGain();
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.16, t + .8); a.gain.setValueAtTime(.16, end - .6); a.gain.linearRampToValueAtTime(0, end); o.connect(a).connect(lp); o.start(t); o.stop(end); }
    for (let b = 0; b < 8; b++) { const bt = t + b * beat; if (bt >= dur) break; const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = hz(ch[(b * 3) % 4] + 24); const a = ac.createGain();
      a.gain.setValueAtTime(0, bt); a.gain.linearRampToValueAtTime(.09, bt + .01); a.gain.exponentialRampToValueAtTime(.0005, bt + .5); o.connect(a).connect(lp); o.start(bt); o.stop(bt + .55); }
  }
}

export interface ExportOptions { fps?: number; audio?: AudioBuffer | null; onProgress?: (p: number) => void; signal?: AbortSignal; bitrate?: number; }

/** Ekspor Plan menjadi video. Hasil: { blob, mime, ext } */
export async function exportVideo(plan: Plan, opts: ExportOptions = {}): Promise<{ blob: Blob; mime: string; ext: string }> {
  await ensureStyle(plan.style);
  const { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource, QUALITY_HIGH, QUALITY_MEDIUM, canEncodeAudio, canEncodeVideo } = await import('mediabunny'); // pustaka ekspor diunduh saat ekspor
  await ensureFonts();
  const fps = opts.fps ?? 30; const { width, height } = canvasSize(plan.orientation);
  const canvas: OffscreenCanvas | HTMLCanvasElement = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

  if (typeof (globalThis as any).VideoEncoder === 'undefined') return exportRealtime(plan, opts); // cadangan (Safari lama)

  const useMp4 = await canEncodeVideo('avc', { width, height });
  const vCodec = useMp4 ? 'avc' : 'vp9';
  const aCodec = useMp4 ? ((await canEncodeAudio('aac')) ? 'aac' : 'opus') : 'opus';
  const output = new Output({ format: useMp4 ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(), target: new BufferTarget() });
  const vs = new CanvasSource(canvas as any, { codec: vCodec as any, bitrate: opts.bitrate ?? (plan.duration > 70 ? QUALITY_MEDIUM : QUALITY_HIGH) }); // video panjang: file lebih kecil, hemat memori HP
  output.addVideoTrack(vs, { frameRate: fps });
  let as: AudioBufferSource | null = null;
  if (opts.audio) { as = new AudioBufferSource({ codec: aCodec as any, bitrate: QUALITY_HIGH }); output.addAudioTrack(as); }
  await output.start();
  const N = Math.round(plan.duration * fps);
  for (let f = 0; f < N; f++) {
    if (opts.signal?.aborted) { await output.cancel(); throw new Error('Dibatalkan'); }
    renderFrame(ctx, plan, f / fps);
    await vs.add(f / fps, 1 / fps);
    if (f % 10 === 0) { opts.onProgress?.(f / N); await new Promise(r => setTimeout(r, 0)); }
  }
  vs.close();
  if (as && opts.audio) { await as.add(opts.audio); as.close(); }
  await output.finalize();
  opts.onProgress?.(1);
  const mime = useMp4 ? 'video/mp4' : 'video/webm';
  return { blob: new Blob([(output.target as BufferTarget).buffer!], { type: mime }), mime, ext: useMp4 ? 'mp4' : 'webm' };
}

/** Cadangan untuk browser tanpa WebCodecs: rekam real-time lewat MediaRecorder */
async function exportRealtime(plan: Plan, opts: ExportOptions) {
  const { width, height } = canvasSize(plan.orientation);
  const canvas = Object.assign(document.createElement('canvas'), { width, height }); const ctx = canvas.getContext('2d')!;
  const stream = (canvas as any).captureStream(opts.fps ?? 30) as MediaStream;
  let ac: AudioContext | null = null;
  if (opts.audio) { ac = new AudioContext({ sampleRate: opts.audio.sampleRate }); const dst = ac.createMediaStreamDestination(); const s = ac.createBufferSource(); s.buffer = opts.audio; s.connect(dst); s.start(); dst.stream.getAudioTracks().forEach(t => stream.addTrack(t)); }
  const mime = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8e6 }); const chunks: Blob[] = [];
  rec.ondataavailable = e => chunks.push(e.data);
  const done = new Promise<void>(r => rec.onstop = () => r()); rec.start(250);
  const t0 = performance.now();
  await new Promise<void>(res => { const tick = () => { const t = (performance.now() - t0) / 1000; renderFrame(ctx, plan, Math.min(t, plan.duration)); opts.onProgress?.(t / plan.duration); if (t < plan.duration) requestAnimationFrame(tick); else res(); }; tick(); });
  rec.stop(); await done; ac?.close();
  const type = mime.split(';')[0]; return { blob: new Blob(chunks, { type }), mime: type, ext: type.includes('mp4') ? 'mp4' : 'webm' };
}

/** Pratinjau langsung di <canvas>, sinkron dengan audio. Mengembalikan fungsi stop. */
export function preview(canvas: HTMLCanvasElement, plan: Plan, audio?: AudioBuffer | null): () => void {
  const { width, height } = canvasSize(plan.orientation); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d')!; let raf = 0; let ac: AudioContext | null = null; const start = performance.now();
  if (audio) { ac = new AudioContext(); const s = ac.createBufferSource(); s.buffer = audio; s.connect(ac.destination); s.start(); }
  const loop = () => { const t = ac ? ac.currentTime : (performance.now() - start) / 1000; if (t > plan.duration) return; renderFrame(ctx, plan, t); raf = requestAnimationFrame(loop); };
  loop(); return () => { cancelAnimationFrame(raf); ac?.close(); };
}

/** Unduh blob sebagai file */
export function download(blob: Blob, name: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
