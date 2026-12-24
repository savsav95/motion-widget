/**
 * Exporter — pratinjau, mixing audio (VO + SFX), dan ekspor MP4 di browser pengguna.
 * Butuh paket npm: mediabunny
 */
import { directSfx } from './directing';
import type { AudioBufferSource, BufferTarget } from 'mediabunny';
import { ensureStyle, LZ } from './lazy';
import { Plan, SfxName, SFX_NAMES, renderFrame, canvasSize } from './motionlib';
import { assetUrl } from './assets';
import { ensureFonts } from './styles';
import { loadMapDetail, loadKab } from './map';
import { loadEdIcons } from './ed-icons';
import { musicFor, loadMusic, playMusic, voiceEnvelope, trackFor, warWeight, gapVo } from './music';

export type SfxBank = Partial<Record<SfxName, AudioBuffer>> & { [variant: string]: AudioBuffer | undefined };

/** Muat file/URL audio menjadi AudioBuffer */
export async function loadAudio(src: File | Blob | string, sampleRate = 48000): Promise<AudioBuffer> {
  const buf = typeof src === 'string' ? await (await fetch(src)).arrayBuffer() : await src.arrayBuffer();
  const ac = new OfflineAudioContext(2, 1, sampleRate);
  return await ac.decodeAudioData(buf);
}

/** Muat bank SFX. Default: file sfx/*.mp3 dari commit yang sama di jsDelivr (dimuat malas, tidak ikut dibundel). Bisa juga dari folder URL lain. */
let BANK: Promise<SfxBank> | null = null;
/** muat SFX. Dengan `plan`: hanya suara yang dipakai video itu (hemat unduhan di HP); disimpan & ditambah sedikit demi sedikit. */
export async function loadSfxBank(baseUrl?: string, plan?: Plan): Promise<SfxBank> {
  if (baseUrl) return loadSfxBankRaw(baseUrl);
  if (!plan) return BANK ??= loadSfxBankRaw();
  const names = new Set<string>(); for (const e of [...(plan.sfx ?? []), ...directSfx(plan as any)]) names.add(e.name);
  const base = assetUrl('sfx/'); const bank = SOME;
  await Promise.all([...names].filter(n => (SFX_NAMES as readonly string[]).includes(n)).flatMap(n => [
    bank[n] ? null : loadAudio(`${base}${n}.mp3`).then(b => { bank[n] = b; }, () => { }),
    ...(SFX_ALT.includes(n) ? [2, 3].map(v => bank[n + '#' + v] ? null : loadAudio(`${base}alt/${n}-${v}.mp3`).then(b => { bank[n + '#' + v] = b; }, () => { })) : [])]));
  return bank;
}
const SOME: SfxBank = {};
/** SFX yang punya file versi lain di sfx/alt/<nama>-2.mp3 & -3.mp3 */
const SFX_ALT = ['whoosh', 'whoosh-soft', 'pop', 'tick', 'hit', 'shimmer', 'ping', 'splash', 'notification', 'swipe', 'ding', 'click', 'paper', 'scribble', 'steps', 'knock'];
async function loadSfxBankRaw(baseUrl?: string): Promise<SfxBank> {
  const bank: SfxBank = {};
  const base = baseUrl ?? assetUrl('sfx/');
  await Promise.all([...SFX_NAMES.map(async n => { try { bank[n] = await loadAudio(`${base}${n}.mp3`); } catch { /* lewati */ } }),
    // versi lain (nada/warna berbeda) untuk SFX yang sering muncul — dipakai bergantian di mixAudio
    ...SFX_ALT.flatMap(n => [2, 3].map(async v => { try { bank[n + '#' + v] = await loadAudio(`${base}alt/${n}-${v}.mp3`); } catch { /* lewati */ } }))]);
  return bank;
}

/** Gabungkan VO + SFX + musik latar (mengecil saat narasi) menjadi satu AudioBuffer stereo 48 kHz */
export async function mixAudio(plan: Plan, vo: AudioBuffer | null, bank: SfxBank, opts: { sfxGain?: number; music?: boolean; musicVol?: number } = {}): Promise<AudioBuffer> {
  const SR = 48000; const len = Math.ceil(plan.duration * SR); if (vo) vo = gapVo(vo, plan.voGaps, plan.voOffset ?? 1);
  const calm = plan.style === 'horror'; // cerita horor pengantar tidur: musik & SFX lebih lembut
  const ac = new OfflineAudioContext(2, len, SR);
  const play = (b: AudioBuffer, at: number, gain: number) => {
    const s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain(); g.gain.value = gain;
    s.connect(g).connect(ac.destination); s.start(Math.max(0, at));
  };
  if (vo) play(vo, plan.voOffset ?? 1, 1);
  const mood = opts.music === false ? null : musicFor(plan);
  if (mood) { try {
    const key = trackFor(plan, mood); const mb = await loadMusic(key, ac); const env = plan.voiceEnv ?? (vo ? voiceEnvelope(vo, plan.voOffset ?? 1, plan.duration) : null);
    const war = key !== 'gamelan-war' ? warWeight(plan) : null; // wayang: gending berganti sampak saat perang
    if (mb) playMusic(ac, mb, ac.destination, 0, plan.duration, env, (opts.musicVol ?? 1) * (calm ? .62 : 1), war ? t => 1 - war(t) : undefined);
    if (war) { const wb = await loadMusic('gamelan-war', ac); if (wb) playMusic(ac, wb, ac.destination, 0, plan.duration, env, (opts.musicVol ?? 1) * 1.1, war); }
  } catch { /* tanpa musik */ } }
  const base = opts.sfxGain ?? (calm ? .24 : 0.35); // SFX ±−9 dB di bawah VO
  let last: Record<string, number> = {}; const uses: Record<string, number> = {}; const vs = (plan as { vseed?: number }).vseed ?? 0;
  for (const e of [...(plan.sfx ?? []), ...directSfx(plan as any)].sort((a, b) => a.t - b.t)) {
    const b = bank[e.name]; if (!b) continue;
    if (last[e.name] != null && e.t - last[e.name] < 0.12) continue; // hindari tumpuk identik
    last[e.name] = e.t; const k = ((uses[e.name] = (uses[e.name] ?? -1) + 1) + vs) % 3; // bergantian: asli, versi 2, versi 3
    play((k && bank[e.name + '#' + (k + 1)]) || b, e.t, base * (e.gain ?? 1));
  }
  const out = await ac.startRendering();
  // normalisasi puncak ke −1 dBFS
  let peak = 0; for (let c = 0; c < out.numberOfChannels; c++) { const d = out.getChannelData(c); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
  const target = Math.pow(10, -1 / 20); if (peak > 0) { const k = target / peak; for (let c = 0; c < out.numberOfChannels; c++) { const d = out.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } }
  // fade-out 0,5 dtk
  const fs = Math.floor((plan.duration - .5) * SR); for (let c = 0; c < 2; c++) { const d = out.getChannelData(c); for (let i = fs; i < d.length; i++) d[i] *= 1 - (i - fs) / (d.length - fs); }
  return out;
}

export interface ExportOptions { fps?: number; audio?: AudioBuffer | null; onProgress?: (p: number) => void; signal?: AbortSignal; bitrate?: number; }

/** Ekspor Plan menjadi video. Hasil: { blob, mime, ext } */
export async function exportVideo(plan: Plan, opts: ExportOptions = {}): Promise<{ blob: Blob; mime: string; ext: string }> {
  await ensureFonts(); await ensureStyle(plan.style); if (plan.style === 'planet') await LZ.planet!.loadPlanet(plan as any); if (plan.style === 'editorial' || plan.style === 'dataviz') await Promise.race([loadEdIcons(), new Promise(r => setTimeout(r, 8000))]); if (plan.style === 'map') await Promise.race([Promise.all([loadMapDetail(), plan.scenes.some(s => s.map?.highlights?.some(h => h.prov?.startsWith('kab:')) || (s.map?.span ?? 99) < 8) ? loadKab() : null]), new Promise(r => setTimeout(r, 8000))]);
  const fps = opts.fps ?? 30; const { width, height } = canvasSize(plan.orientation);
  const canvas: OffscreenCanvas | HTMLCanvasElement = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

  if (typeof (globalThis as any).VideoEncoder === 'undefined') return exportRealtime(plan, opts); // cadangan (Safari lama)

  const { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource, QUALITY_HIGH, QUALITY_MEDIUM, canEncodeAudio, canEncodeVideo } = await import('mediabunny'); // pustaka MP4 diunduh saat ekspor saja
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
