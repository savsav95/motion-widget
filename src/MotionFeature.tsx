/**
 * MotionFeature — halaman fitur "Motion" siap pakai.
 * Alur: pilih gaya visual → naskah + voiceover → penyelarasan waktu → Gemini menyusun adegan → pratinjau → ekspor MP4.
 * Semua berjalan di browser pengguna. Tidak butuh server.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { STYLE_GUIDE } from './style-guide';
import { loadEdIcons } from './ed-icons';
import { ensureStyle, prefetchStyle, LZ } from './lazy';
import { suggestIdeas, type IdeaPick } from './ideas';
import { planDirecting, presetsFor, DIR_LABEL, type DirPreset } from './directing';
import {
  Plan, Orientation, validatePlan, renderFrame, canvasSize,
  splitSentences, alignScript, generatePlan, tidyPlan, Sentence, regenScene, BACKGROUNDS,
  loadAudio, loadSfxBank, mixAudio, exportVideo, download,
  groupedStyles, isLocked, STYLES, StyleId, StyleDef, ensureFonts, StyleFit,
  generateScript, countWords, estimateSeconds, synthVoice, VOICES, STYLE_VOICE, TtsFn,
  MOODS, MOOD_LABEL, Mood, musicFor, voiceEnvelope, sceneReport, gapVo,
} from './index';

const KEY_STORE = 'motion.geminiKey';
const MAX_SEC = 190;
const fmtDur = (s: number) => s < 60 ? `${s} detik` : `${Math.floor(s / 60)} menit ${s % 60} detik`;
const MODEL_STORE = 'motion.geminiModel';
const lsGet = (k: string) => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* abaikan */ } };

type Stage = 'idle' | 'aligning' | 'planning' | 'ready' | 'exporting' | 'done';

/** gaya yang punya versi 3D */
const DIM_STYLES: string[] = []; // pilihan 2D/3D dihapus (gaya khusus 3D: 3D Sinematik & Planet)

export interface MotionFeatureProps {
  /** API key Gemini milik aplikasi (opsional) */
  apiKey?: string;
  defaultModel?: string;
  /** Pemanggil Gemini milik aplikasi. Bila diisi, kolom API key disembunyikan. */
  generate?: (args: { system: string; user: string; model: string }) => Promise<string>;
  /** Pemanggil Gemini TTS milik aplikasi (API key pengguna). Mengembalikan audio (base64 PCM/WAV, Blob, atau ArrayBuffer). */
  tts?: TtsFn;
}

// ------- gambar kartu gaya (dirender dari mesin, kecil, satu per satu, lalu disimpan) -------
// Hanya kelompok yang dibuka yang dirender; hasilnya JPEG kecil disimpan di memori & localStorage agar berikutnya instan.
const MAP_TH_LABEL: Record<string, string> = { vintage: 'kertas kuno', tactical: 'layar taktis', modern: 'modern terang' };
const THUMB_VER = 'mw-thumb-w3-';
// gambar kartu siap pakai (JPEG kecil di folder thumbs/ repo, lewat jsDelivr); bila tidak ada → dirender di perangkat
const THUMB_BASE = 'https://cdn.jsdelivr.net/gh/savsav95/motion-widget@accade4e9ea277803c8923b57edfeb09493b6218/thumbs/';
const thumbMem = new Map<string, string>();
let thumbCanvas: HTMLCanvasElement | null = null;
let thumbQueue: Promise<void> = Promise.resolve();
function thumbGet(id: string) { if (thumbMem.has(id)) return thumbMem.get(id)!; try { const v = localStorage.getItem(THUMB_VER + id); if (v) { thumbMem.set(id, v); return v; } } catch { } return ''; }
function makeThumb(def: StyleDef): Promise<string> {
  const run = thumbQueue.then(async () => {
    const hit = thumbGet(def.id); if (hit) return hit;
    await ensureFonts(); await ensureStyle(def.id);
    await new Promise(r => setTimeout(r, 30)); // beri jeda agar layar tetap responsif
    const { plan } = validatePlan({ ...def.sample, style: def.id });
    if (!thumbCanvas) thumbCanvas = document.createElement('canvas');
    const sz = canvasSize(plan.orientation); thumbCanvas.width = sz.width; thumbCanvas.height = sz.height;
    renderFrame(thumbCanvas.getContext('2d')!, plan, def.sampleT);
    const small = document.createElement('canvas'); small.width = 240; small.height = 426;
    small.getContext('2d')!.drawImage(thumbCanvas, 0, 0, 240, 426);
    thumbCanvas.width = thumbCanvas.height = 1; // lepas memori kanvas besar
    const url = small.toDataURL('image/jpeg', .78);
    thumbMem.set(def.id, url); try { localStorage.setItem(THUMB_VER + def.id, url); } catch { }
    return url;
  });
  thumbQueue = run.then(() => { }, () => { });
  return run;
}
function StyleThumb({ def }: { def: StyleDef }) {
  const [url, setUrl] = useState(() => def.sample ? (thumbGet(def.id) || THUMB_BASE + def.id + '.jpg') : '');
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!def.sample || !live) return;
    let alive = true;
    makeThumb(def).then(u => { if (alive) setUrl(u); }).catch(() => { });
    return () => { alive = false; };
  }, [def, live]);
  if (!def.sample) return <div style={st.thumbSoon}><span style={{ fontSize: 22 }}>🎨</span></div>;
  return url ? <img src={url} alt="" loading="lazy" decoding="async" style={st.thumbCanvas} onError={() => { if (!live) { setUrl(''); setLive(true); } }} /> : <div style={st.thumbSoon}><span style={st.spin}>⏳</span></div>;
}

/** WebGL tersedia? (gaya 3D Sinematik butuh WebGL; diperiksa sekali) */
let GL_OK: boolean | null = null;
function hasWebGL(): boolean { if (GL_OK === null) { try { const c = document.createElement('canvas'); GL_OK = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { GL_OK = false; } } return GL_OK; }

export default function MotionFeature(props: MotionFeatureProps) {
  const hostGen = !!props.generate;
  const [style, setStyle] = useState<StyleId | null>(null);
  const [openGroup, setOpenGroup] = useState('');
  const [info, setInfo] = useState<StyleId | null>(null);
  const [apiKey, setApiKey] = useState(props.apiKey ?? lsGet(KEY_STORE));
  const [model, setModel] = useState(lsGet(MODEL_STORE) || props.defaultModel || 'gemini-flash-latest');
  const [script, setScript] = useState('');
  const [voFile, setVoFile] = useState<File | null>(null);
  const [orientation, setOrientation] = useState<Orientation>('vertical');
  const [subOn, setSubOn] = useState(true);
  const [mode, setMode] = useState<'idea' | 'own'>('idea');
  const [idea, setIdea] = useState('');
  const [ideaBusy, setIdeaBusy] = useState(false); const [ideaList, setIdeaList] = useState<IdeaPick[]>([]);
  const [seconds, setSeconds] = useState(55);
  const [voice, setVoice] = useState('');
  const [writing, setWriting] = useState<'' | 'script' | 'voice'>('');
  const [voUrl, setVoUrl] = useState('');
  const [part, setPart] = useState('');
  const [board, setBoardOpt] = useState<'random' | 'dark' | 'white'>('random');
  const [mapTh, setMapTh] = useState<'auto' | 'vintage' | 'tactical' | 'modern'>('auto');
  const [hLook, setHLook] = useState<'auto' | 'toon' | 'clinic' | 'holo' | 'sketch'>('auto');
  const [dim, setDim] = useState<'2d' | '3d'>('2d');
  // Editorial: caption kalimat, nama kanal (diingat), warna aksen & tekstur latar
  const [edCap, setEdCap] = useState(true);
  const [brand, setBrand] = useState(lsGet('motion.brand'));
  const [edAcc, setEdAcc] = useState<string>('auto');
  const [edTex, setEdTex] = useState<string>('auto');
  const [iconsReady, setIconsReady] = useState(0);
  const [music, setMusic] = useState<'auto' | 'none' | Mood>('auto');
  const [dirP, setDirP] = useState<'auto' | 'none' | DirPreset>('auto');
  const [voEnv, setVoEnv] = useState<number[] | null>(null);
  const [notes, setNotes] = useState('');
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [planText, setPlanText] = useState('');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ url: string; blob: Blob; ext: string } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [fit, setFit] = useState<StyleFit | null>(null);
  const [edOpen, setEdOpen] = useState(false);
  const [edIdx, setEdIdx] = useState<number | null>(null);
  const [instr, setInstr] = useState('');
  const [regenAt, setRegenAt] = useState<number | null>(null);
  const [thumbs, setThumbs] = useState<string[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const voBufRef = useRef<AudioBuffer | null>(null);
  const stopRef = useRef<() => void>(() => { });
  const abortRef = useRef<AbortController | null>(null);

  const sdef = style ? STYLES[style] : null;
  useEffect(() => { if (!props.apiKey && !hostGen) lsSet(KEY_STORE, apiKey); }, [apiKey, props.apiKey, hostGen]);
  useEffect(() => { lsSet(MODEL_STORE, model); }, [model]);
  useEffect(() => { lsSet('motion.brand', brand); }, [brand]);
  useEffect(() => { if (plan?.style === 'planet') ensureStyle('planet').then(() => LZ.planet!.loadPlanet(plan as any)).then(() => setIconsReady(x => x + 1)); }, [plan]); // tekstur planet dimuat malas
  useEffect(() => { prefetchStyle(style ?? undefined); setIdeaList([]); }, [style]); // mesin gaya diunduh di latar begitu gaya dipilih
  useEffect(() => { if (plan?.style) ensureStyle(plan.style).then(() => setIconsReady(x => x + 1), () => {}); }, [plan?.style]);
  useEffect(() => { if (style === 'editorial' || plan?.style === 'editorial' || style === 'dataviz' || plan?.style === 'dataviz') loadEdIcons().then(() => setIconsReady(x => x + 1)); }, [style, plan?.style]);
  useEffect(() => { ensureFonts(); return () => { stopRef.current(); abortRef.current?.abort(); }; }, []);

  // subtitle bisa dinyalakan/dimatikan tanpa membuat ulang adegan
  const shownPlan = useMemo(() => plan ? { ...plan, showSubtitles: subOn && !!sdef?.subtitles, ...(plan.style === 'whiteboard' && board !== 'random' ? { board } : {}), ...(plan.style === 'map' && mapTh !== 'auto' ? { mapTheme: mapTh } : {}), dim: DIM_STYLES.includes(plan.style ?? '') && dim === '3d' ? '3d' as const : undefined, ...(music !== 'auto' ? { music } : {}), ...(voEnv ? { voiceEnv: voEnv } : {}), ...(plan.style === 'dataviz' && brand.trim() ? { brand: brand.trim() } : {}), ...(plan.style === 'editorial' ? { edCaption: edCap, brand: brand.trim() || undefined, ...(edAcc !== 'auto' ? { edAccent: edAcc } : {}), ...(edTex !== 'auto' ? { edTexture: edTex } : {}) } : {}), ...(dirP === 'none' ? { direct: undefined } : dirP !== 'auto' && presetsFor(plan.style).includes(dirP) ? { direct: planDirecting(plan, dirP) } : {}) } : null, [plan, subOn, sdef, board, mapTh, hLook, dim, music, voEnv, edCap, brand, edAcc, edTex, iconsReady, dirP]);
  const shownRef = useRef(shownPlan); shownRef.current = shownPlan;
  const report = useMemo(() => plan ? sceneReport(plan) : [], [plan]);
  const autoMood = useMemo(() => plan ? musicFor({ ...plan, music: plan.music === 'none' ? undefined : plan.music }) : null, [plan]);
  // gerak bibir mengikuti keras-pelan suara VO
  useEffect(() => {
    if (!plan || !voFile) { setVoEnv(null); return; } let live = true;
    decodeVo().then(b => { if (live) setVoEnv(voiceEnvelope(gapVo(b, plan.voGaps, plan.voOffset ?? 1), plan.voOffset ?? 1, plan.duration)); }).catch(() => live && setVoEnv(null));
    return () => { live = false; };
  }, [plan?.duration, plan?.voOffset, plan?.voGaps, voFile]); // eslint-disable-line react-hooks/exhaustive-deps

  // gambar frame diam saat rencana berubah
  useEffect(() => {
    const c = canvasRef.current; if (!c || !shownPlan) return;
    const s = canvasSize(shownPlan.orientation); c.width = s.width; c.height = s.height;
    const p = shownPlan; ensureFonts().then(() => ensureStyle(p.style)).then(() => renderFrame(c.getContext('2d')!, p, Math.min(2.2, p.duration / 2)), () => {});
  }, [shownPlan, iconsReady]);

  const busy = stage === 'aligning' || stage === 'planning' || stage === 'exporting' || writing !== '';

  async function decodeVo(): Promise<AudioBuffer> {
    if (!voFile) throw new Error(mode === 'idea' ? 'Buat suara dulu (langkah 3).' : 'Unggah file voiceover dulu.');
    if (!voBufRef.current || (voBufRef.current as any)._name !== voFile.name) { const b = await loadAudio(voFile); (b as any)._name = voFile.name; voBufRef.current = b; }
    return voBufRef.current!;
  }

  function resetResult() { stopPreview(); if (result) URL.revokeObjectURL(result.url); setResult(null); }

  const canDirect = hostGen || !!apiKey.trim();
  async function onWriteScript() {
    setError('');
    try {
      if (!style) return; if (!idea.trim()) throw new Error('Tulis ide atau topik video dulu.');
      if (!canDirect) throw new Error('Masukkan API key Gemini.');
      setWriting('script');
      const s = await generateScript({ style, idea, seconds, notes, generate: props.generate, apiKey: apiKey.trim(), model });
      setScript(s); clearVoice();
    } catch (e: any) { setError(e?.message ?? String(e)); } finally { setWriting(''); setPart(''); }
  }
  function clearVoice() { if (voUrl) URL.revokeObjectURL(voUrl); setVoUrl(''); setVoFile(null); voBufRef.current = null; }
  async function onMakeVoice() {
    setError('');
    try {
      if (!style) return; if (!script.trim()) throw new Error('Naskah masih kosong.');
      if (!props.tts && !apiKey.trim()) throw new Error(hostGen ? 'Aplikasi belum menyediakan fitur suara (tts). Unggah file suara sendiri di tab "Naskah & Suara Sendiri".' : 'Masukkan API key Gemini.');
      setWriting('voice');
      const sv = STYLE_VOICE[style]; const blob = await synthVoice({ text: script.trim(), voice: voice || sv.voice, tone: sv.tone, tts: props.tts, apiKey: apiKey.trim(), onPart: (i, n) => setPart(n > 1 ? ` (bagian ${i}/${n})` : '') });
      clearVoice(); const f = new File([blob], `suara-${Date.now()}.${blob.type.includes('mpeg') ? 'mp3' : blob.type.includes('ogg') ? 'ogg' : 'wav'}`, { type: blob.type });
      setVoFile(f); setVoUrl(URL.createObjectURL(f));
    } catch (e: any) { setError(e?.message ?? String(e)); } finally { setWriting(''); setPart(''); }
  }

  async function onGenerate(styleOverride?: StyleId) {
    setError(''); setWarnings([]); setFit(null); resetResult(); setPart('');
    const useStyle = styleOverride ?? style;
    try {
      if (!useStyle) throw new Error('Pilih gaya visual dulu.');
      if (!script.trim()) throw new Error('Isi naskah dulu.');
      if (!hostGen && !apiKey.trim()) throw new Error('Masukkan API key Gemini.');
      setStage('aligning');
      const vo = await decodeVo();
      const voOffset = useStyle === 'horror' ? 2.4 : useStyle === 'health' || useStyle === 'cine3d' || useStyle === 'planet' ? 2.2 : 1, duration = Math.ceil(vo.duration + voOffset - 1 + (useStyle === 'dataviz' ? 4 : useStyle === 'horror' ? 5.5 : useStyle === 'health' || useStyle === 'cine3d' || useStyle === 'planet' ? 4.5 : 2.5));
      if (duration > MAX_SEC) throw new Error(`Durasi video ${fmtDur(duration)} melebihi batas 3 menit. Perpendek naskah/voiceover.`);
      const sents = alignScript(splitSentences(script), vo, voOffset);
      if (!sents.length) throw new Error('Tidak menemukan suara di file voiceover.');
      setSentences(sents);
      setStage('planning');
      abortRef.current = new AbortController();
      const r = await generatePlan({ apiKey: apiKey.trim(), generate: props.generate, model, sentences: sents, orientation, duration, voOffset, notes, style: useStyle, board, subtitles: subOn, signal: abortRef.current.signal, onPart: (i, n) => setPart(n > 1 ? ` (bagian ${i}/${n})` : '') });
      setPlan(r.plan); setPlanText(JSON.stringify(r.plan, null, 2)); setWarnings(r.warnings); setFit(r.fit.level === 'weak' ? r.fit : null);
      setStage('ready'); setPart('');
    } catch (e: any) { setError(e?.message ?? String(e)); setStage(plan ? 'ready' : 'idle'); setPart(''); }
  }

  async function applyJson() {
    setError('');
    try {
      const raw = JSON.parse(planText); if (style) raw.style = style; delete raw.fit;
      await ensureStyle(raw.style);
      const { plan: p, warnings: w } = validatePlan(raw);
      if (DIM_STYLES.includes(p.style ?? '')) setDim(p.dim === '3d' ? '3d' : '2d'); const t = tidyPlan(p, sentences); setPlan(t.plan); setWarnings([...w, ...t.notes]); setStage('ready'); resetResult();
    } catch (e: any) { setError('JSON tidak valid: ' + (e?.message ?? e)); }
  }

  function stopPreview() { stopRef.current(); stopRef.current = () => { }; setPlaying(false); }
  async function onPreview() {
    if (!shownPlan || !canvasRef.current) return;
    if (playing) { stopPreview(); return; }
    await ensureFonts(); await ensureStyle(shownPlan.style);
    let vo: AudioBuffer | null = null; try { vo = await decodeVo(); } catch { /* tanpa suara */ }
    const p = shownPlan; const c = canvasRef.current, ctx = c.getContext('2d')!; const s = canvasSize(p.orientation); c.width = s.width; c.height = s.height;
    let mix: AudioBuffer | null = null; try { mix = await mixAudio(p, vo, await loadSfxBank(undefined, p)); } catch { /* pakai VO saja */ }
    const ac = new AudioContext(); const t0 = ac.currentTime + .05;
    if (mix) { const src = ac.createBufferSource(); src.buffer = mix; src.connect(ac.destination); src.start(t0); }
    else if (vo) { const src = ac.createBufferSource(); src.buffer = gapVo(vo, p.voGaps, p.voOffset ?? 1); src.connect(ac.destination); src.start(t0 + (p.voOffset ?? 1)); }
    let raf = 0; const loop = () => { const t = ac.currentTime - t0; if (t > p.duration) { stopPreview(); return; } renderFrame(ctx, p, Math.max(0, t)); raf = requestAnimationFrame(loop); };
    loop(); setPlaying(true);
    stopRef.current = () => { cancelAnimationFrame(raf); ac.close(); };
  }

  async function onExport() {
    if (!shownPlan) return; setError(''); stopPreview(); setStage('exporting'); setProgress(0);
    try {
      let vo: AudioBuffer | null = null; try { vo = await decodeVo(); } catch { /* tanpa suara */ }
      const bank = await loadSfxBank(undefined, shownPlan);
      const audio = await mixAudio(shownPlan, vo, bank);
      abortRef.current = new AbortController();
      const r = await exportVideo(shownPlan, { audio, onProgress: setProgress, signal: abortRef.current.signal });
      if (result) URL.revokeObjectURL(result.url);
      setResult({ url: URL.createObjectURL(r.blob), blob: r.blob, ext: r.ext }); setStage('done');
    } catch (e: any) { setError(e?.message ?? String(e)); setStage('ready'); }
  }

  const sceneList = useMemo(() => plan?.scenes.map((s, i) => ({ i, s })) ?? [], [plan]);
  // ---------- ubah satu adegan ----------
  const ACTOR_STYLES = ['flat', 'stickman', 'papercut', 'caveman'];
  const BG_LABEL: Record<string, string> = { plain: 'Polos', kitchen: 'Dapur', livingroom: 'Ruang tamu', bedroom: 'Kamar tidur', office: 'Kantor', bank: 'Bank', market: 'Pasar', hospital: 'Rumah sakit', classroom: 'Ruang kelas', palace: 'Istana', temple: 'Candi/kuil', desert: 'Gurun', village: 'Desa', battlefield: 'Medan perang', forest: 'Hutan', enchanted: 'Hutan ajaib', 'forest-night': 'Hutan malam', mountain: 'Gunung', volcano: 'Gunung berapi', river: 'Sungai', beach: 'Pantai', ocean: 'Laut', underwater: 'Bawah laut', 'sky-day': 'Langit siang', 'sky-night': 'Langit malam', space: 'Luar angkasa', graveyard: 'Kuburan', 'haunted-house': 'Rumah angker', 'dark-room': 'Ruang gelap', 'city-day': 'Kota siang', 'city-night': 'Kota malam', map: 'Peta', cave: 'Gua', prehistoric: 'Zaman purba', gang: 'Gang', 'gang-night': 'Gang malam', warung: 'Warung', 'pangkalan-ojek': 'Pangkalan ojek', kos: 'Kamar kos', sawah: 'Sawah', masjid: 'Masjid', sekolah: 'Sekolah', airport: 'Bandara', 'control-room': 'Ruang kontrol', 'plane-cabin': 'Kabin pesawat', train: 'Kereta' };
  function commitPlan(p: Plan) { setPlan(p); setPlanText(JSON.stringify(p, null, 2)); resetResult(); }
  function showAt(t: number) { stopPreview(); const c = canvasRef.current; const sp = shownRef.current; if (!c || !sp) return; const s = canvasSize(sp.orientation); c.width = s.width; c.height = s.height; ensureFonts().then(() => renderFrame(c.getContext('2d')!, shownRef.current ?? sp, t)); }
  const midOf = (sc: Plan['scenes'][number]) => Math.min(sc.end - .05, sc.start + Math.max(.6, (sc.end - sc.start) * .6));
  function editScene(i: number, f: (sc: any) => void) { if (!plan) return; const sc = JSON.parse(JSON.stringify(plan.scenes[i])); f(sc); const scenes = plan.scenes.slice(); scenes[i] = sc; commitPlan({ ...plan, scenes }); }
  async function onRegen(i: number) {
    if (!plan) return; setError(''); setRegenAt(i);
    try {
      if (!hostGen && !apiKey.trim()) throw new Error('Masukkan API key Gemini.');
      abortRef.current = new AbortController();
      const p = await regenScene({ plan, index: i, instruction: instr, apiKey: apiKey.trim(), generate: props.generate, model, notes, signal: abortRef.current.signal });
      commitPlan(p); setInstr(''); const sc = p.scenes.find(x => x.start >= (plan.scenes[i]?.start ?? 0) - .01); if (sc) setTimeout(() => showAt(midOf(sc)), 50);
    } catch (e: any) { setError(e?.message ?? String(e)); } finally { setRegenAt(null); }
  }
  // gambar kecil tiap adegan (dibuat saat daftar dibuka)
  useEffect(() => {
    if (!edOpen || !shownPlan) return; let live = true; const p = shownPlan; const s = canvasSize(p.orientation);
    const big = document.createElement('canvas'); big.width = s.width; big.height = s.height; const sm = document.createElement('canvas'); const w = 96; sm.width = w; sm.height = Math.round(w * s.height / s.width);
    (async () => { await ensureFonts(); const out: string[] = [];
      for (let i = 0; i < p.scenes.length && live; i++) { try { renderFrame(big.getContext('2d')!, p, midOf(p.scenes[i])); sm.getContext('2d')!.drawImage(big, 0, 0, sm.width, sm.height); out[i] = sm.toDataURL('image/jpeg', .7); } catch { out[i] = ''; }
        if (i % 3 === 2 || i === p.scenes.length - 1) { if (!live) return; setThumbs(out.slice()); await new Promise(r => setTimeout(r, 0)); } }
    })();
    return () => { live = false; };
  }, [edOpen, shownPlan]); // eslint-disable-line react-hooks/exhaustive-deps
  const vertical = (plan?.orientation ?? orientation) === 'vertical';

  // ================= LANGKAH 1: PILIH GAYA =================
  if (!style || !sdef) {
    return (
      <div style={st.wrap}>
        <h2 style={st.h2}>🎬 Motion — Pilih Gaya Visual</h2>
        <p style={st.lead}>Buka satu kelompok, lalu pilih gaya video. Gambar di setiap kartu adalah contoh hasilnya.</p>
        {groupedStyles().map(gr => { const isOpen = openGroup === gr.name; return (<div key={gr.name} style={st.group}>
        <button style={{ ...st.groupHead, ...(isOpen ? st.groupHeadOn : {}) }} onClick={() => setOpenGroup(isOpen ? '' : gr.name)} aria-expanded={isOpen}>
          <span>{gr.name} <span style={{ color: K.muted, fontWeight: 500 }}>· {gr.items.length} gaya</span></span>
          <span style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s', color: K.cyan }}>▾</span>
        </button>
        {isOpen && <div style={st.styleGrid}>
            {gr.items.map(d => { const noGL = (d.id === 'cine3d' || d.id === 'planet') && !hasWebGL(); const lock = isLocked(d.id) || noGL; return (
            <button key={d.id} style={{ ...st.styleCard, ...(d.ready && !lock ? {} : st.styleCardOff) }} disabled={!d.ready || lock} onClick={() => setStyle(d.id)} title={noGL ? d.name + ' — butuh WebGL (3D), tidak tersedia di perangkat/peramban ini' : lock ? d.name + ' — sedang diperbaiki' : d.desc} aria-label={noGL ? d.name + ', tidak tersedia, perangkat tidak mendukung 3D' : lock ? d.name + ', terkunci, sedang diperbaiki' : undefined}>
              <div style={st.thumb}><StyleThumb def={d} />{!d.ready && !lock && <span style={st.soonBadge}>Segera</span>}
                {lock && <span style={st.lockCover}><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#fff" d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/></svg><span style={{ fontSize: 9.5, fontWeight: 700, marginTop: 2 }}>Diperbaiki</span></span>}
                {STYLE_GUIDE[d.id] && !lock && <span role="button" tabIndex={0} aria-label={'Cocok untuk konten apa? ' + d.name} style={st.infoBtn} onClick={e => { e.stopPropagation(); setInfo(d.id); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setInfo(d.id); } }}>i</span>}</div>
              <div style={st.styleName}>{d.name}</div>
              <div style={st.styleTag}>{noGL ? 'Perangkat tidak mendukung 3D' : lock ? 'Sedang diperbaiki' : d.tagline}</div>
            </button>); })}
        </div>}</div>); })}
        <p style={{ ...st.small, marginTop: 10 }}>Bingung memilih? Ketuk tombol <b style={{ color: K.cyan }}>i</b> di pojok kartu untuk melihat konten yang cocok dan contoh judul.</p>
        {info && STYLE_GUIDE[info] && (() => { const g = STYLE_GUIDE[info]; const d = STYLES[info]; return (
          <div style={st.modalBg} onClick={() => setInfo(null)}>
            <div style={st.modal} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={d.name}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ ...st.thumb, width: 78, flex: '0 0 78px' }}><StyleThumb def={d} /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 17, color: K.text }}>{d.name}</div>
                  <div style={{ fontSize: 12.5, color: K.cyan, fontWeight: 600, marginTop: 2 }}>{d.tagline}</div>
                </div>
                <button style={st.modalX} onClick={() => setInfo(null)} aria-label="Tutup">✕</button>
              </div>
              <div style={st.modalH}>✅ Cocok untuk konten</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{g.fit.map(f => <span key={f} style={st.chip}>{f}</span>)}</div>
              <div style={st.modalH}>💡 Contoh judul <span style={{ color: K.muted, fontWeight: 500 }}>(ketuk untuk langsung dipakai)</span></div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{g.topics.map(tp => (
                <button key={tp} style={st.topicBtn} onClick={() => { setInfo(null); setStyle(info); setMode('idea'); setIdea(tp); }}>{tp} <span style={{ color: K.cyan }}>→</span></button>))}</div>
              <div style={st.modalH}>⚠️ Kurang cocok untuk</div>
              <div style={{ fontSize: 13, color: K.muted, lineHeight: 1.45 }}>{g.avoid}</div>
              <div style={st.modalH}>🎯 Tips naskah</div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: K.text, lineHeight: 1.5 }}>{g.tips.map(x => <li key={x}>{x}</li>)}</ul>
              <button style={{ ...st.topicBtn, ...st.modalGo }} onClick={() => { setInfo(null); setStyle(info); }}>Pakai gaya {d.name}</button>
            </div>
          </div>); })()}
      </div>
    );
  }

  // ================= LANGKAH 2: BUAT VIDEO =================
  return (
    <div style={st.wrap}>
      <div style={st.topBar}>
        <button style={st.back} onClick={() => { stopPreview(); setStyle(null); setPlan(null); setFit(null); setStage('idle'); setResult(null); }}>← Ganti gaya</button>
        <h2 style={{ ...st.h2, margin: 0 }}>🎬 {sdef.name}</h2>
      </div>
      <p style={{ ...st.lead, fontSize: 13, marginTop: -4 }}>{sdef.desc}</p>
      <div style={st.grid}>
        <div style={st.card}>
          {!props.apiKey && !hostGen && (
            <label style={st.label}>API key Gemini (milik Anda, disimpan hanya di browser ini)
              <input style={st.input} type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="AIza..." />
              <a style={st.small} href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Dapatkan API key gratis →</a>
            </label>
          )}
          <div style={st.tabs}>
            <button style={{ ...st.tab, ...(mode === 'idea' ? st.tabOn : {}) }} onClick={() => setMode('idea')}>✨ Dari Ide</button>
            <button style={{ ...st.tab, ...(mode === 'own' ? st.tabOn : {}) }} onClick={() => { setMode('own'); clearVoice(); }}>📄 Naskah &amp; Suara Sendiri</button>
          </div>
          {mode === 'idea' ? (<>
            <label style={st.label}><span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><span><span style={st.stepNo}>1</span> Ide atau topik video</span>
              <button type="button" disabled={ideaBusy || busy} style={{ ...st.topicBtn, margin: 0, padding: '6px 12px', fontWeight: 700, opacity: ideaBusy ? .6 : 1 }} onClick={async e => { e.preventDefault(); if (!style) return; setIdeaBusy(true); setError('');
                try { const l = await suggestIdeas({ style, generate: props.generate, apiKey: apiKey.trim() || undefined, model }); setIdeaList(l); if (l[0]) setIdea(l[0].title); } catch (er: any) { setError('Gagal membuat ide: ' + (er?.message ?? er)); } finally { setIdeaBusy(false); } }}>{ideaBusy ? '⏳ Mencari ide…' : '🎲 Hasilkan ide'}</button></span>
              <textarea style={{ ...st.input, minHeight: 70 }} value={idea} onChange={e => setIdea(e.target.value)} placeholder={style === 'map' ? 'mis. Kejayaan Majapahit menguasai Nusantara' : style === 'kinetic' ? 'mis. Kenapa kita suka menunda pekerjaan' : 'mis. Kenapa gaji selalu habis di tengah bulan'} />
            </label>
            {ideaList.length > 1 && <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: -4, marginBottom: 8 }}>
              <span style={{ fontSize: 12, opacity: .75 }}>Pilihan lain (ketuk untuk memakai):</span>
              {ideaList.map(x => <button key={x.title} type="button" title={x.note} style={{ ...st.topicBtn, margin: 0, textAlign: 'left', borderColor: x.title === idea ? K.cyan : undefined }} onClick={() => setIdea(x.title)}>{x.title}{x.note ? <span style={{ display: 'block', fontSize: 11, opacity: .7, fontWeight: 400 }}>{x.note}</span> : null}</button>)}
            </div>}
            <div style={st.row}>
              <label style={{ ...st.label, flex: 1 }}>Durasi
                <select style={st.input} value={seconds} onChange={e => setSeconds(+e.target.value)}>
                  <option value={30}>±30 detik</option><option value={55}>±1 menit</option><option value={85}>±1,5 menit</option><option value={115}>±2 menit</option><option value={145}>±2,5 menit</option><option value={170}>±3 menit (maksimal)</option>
                </select>
              </label>
              <button style={{ ...st.btn, flex: 1, alignSelf: 'flex-end', ...(busy ? st.btnOff : {}) }} disabled={busy} onClick={onWriteScript}>{writing === 'script' ? 'Menulis naskah…' : '✍️ Buat Naskah'}</button>
            </div>
            <label style={st.label}><span><span style={st.stepNo}>2</span> Naskah (boleh diedit)</span>
              <textarea style={{ ...st.input, minHeight: 130 }} value={script} onChange={e => { setScript(e.target.value); if (voFile) clearVoice(); }} placeholder="Naskah muncul di sini setelah klik Buat Naskah. Anda juga bisa menulis sendiri." />
              {script.trim() && <span style={st.small}>{countWords(script)} kata ≈ {fmtDur(estimateSeconds(script))} (maks. 3 menit ≈ 380 kata)</span>}
            </label>
            <div style={st.row}>
              <label style={{ ...st.label, flex: 1 }}><span><span style={st.stepNo}>3</span> Suara</span>
                <select style={st.input} value={voice || STYLE_VOICE[style].voice} onChange={e => { setVoice(e.target.value); if (voFile) clearVoice(); }}>
                  {VOICES.map(v => <option key={v.id} value={v.id}>{v.label}{v.id === STYLE_VOICE[style].voice ? ' (disarankan)' : ''}</option>)}
                </select>
              </label>
              <button style={{ ...st.btn, flex: 1, alignSelf: 'flex-end', ...(busy || !script.trim() ? st.btnOff : {}) }} disabled={busy || !script.trim()} onClick={onMakeVoice}>{writing === 'voice' ? `Membuat suara${part}…` : voUrl ? '🔁 Buat Ulang Suara' : '🎙️ Buat Suara'}</button>
            </div>
            {voUrl && <audio src={voUrl} controls style={{ width: '100%', colorScheme: 'dark', borderRadius: 12 }} />}
          </>) : (<>
            <label style={st.label}>Naskah (sama persis dengan isi voiceover)
              <textarea style={{ ...st.input, minHeight: 160 }} value={script} onChange={e => setScript(e.target.value)} placeholder="Tulis atau tempel naskah di sini. Pisahkan kalimat dengan titik." />
            </label>
            <label style={st.label}>File voiceover (MP3/WAV, maks. 3 menit)
              <input style={st.input} type="file" accept="audio/*" onChange={e => { setVoFile(e.target.files?.[0] ?? null); voBufRef.current = null; }} />
            </label>
          </>)}
          <div style={st.row}>
            <label style={{ ...st.label, flex: 1 }}>Orientasi
              <select style={st.input} value={orientation} onChange={e => setOrientation(e.target.value as Orientation)}>
                <option value="vertical">Vertikal 9:16</option><option value="horizontal">Horizontal 16:9</option>
              </select>
            </label>
            {sdef.subtitles && (
              <label style={{ ...st.label, flex: 1 }}>Subtitle
                <select style={st.input} value={subOn ? 'on' : 'off'} onChange={e => setSubOn(e.target.value === 'on')}>
                  <option value="on">Tampilkan</option><option value="off">Sembunyikan</option>
                </select>
              </label>
            )}
          </div>
          {style === 'whiteboard' && (
            <label style={st.label}>Jenis papan
              <select style={st.input} value={board} onChange={e => setBoardOpt(e.target.value as any)}>
                <option value="random">Acak (papan kapur atau papan putih)</option>
                <option value="dark">Papan kapur hijau gelap</option>
                <option value="white">Papan putih</option>
              </select>
            </label>
          )}
          {style === 'map' && (
            <label style={st.label}>Tampilan peta
              <select style={st.input} value={mapTh} onChange={e => setMapTh(e.target.value as any)}>
                <option value="auto">Otomatis sesuai cerita{plan?.mapTheme ? ` (${MAP_TH_LABEL[plan.mapTheme]})` : ''}</option>
                <option value="vintage">Kertas peta kuno (sejarah)</option>
                <option value="tactical">Layar taktis gelap (perang modern, berita)</option>
                <option value="modern">Peta modern terang (perjalanan, geografi)</option>
              </select>
            </label>
          )}
          {DIM_STYLES.includes(style) && (
            <label style={st.label}>Tampilan 2D / 3D
              <select style={st.input} value={dim} onChange={e => setDim(e.target.value as any)}>
                <option value="2d">2D (gambar datar, seperti biasa)</option>
                <option value="3d">3D (tokoh & ruangan tiga dimensi, kamera berputar)</option>
              </select>
            </label>
          )}
          {style === 'dataviz' && (<div style={st.row}><label style={{ ...st.label, flex: 1 }}>Nama kanal (opsional, tampil di pembuka & penutup)
                <input style={st.input} value={brand} maxLength={24} placeholder="mis. kanalku" onChange={e => setBrand(e.target.value)} />
              </label></div>)}
          {style === 'editorial' && (<>
            <div style={st.row}>
              <label style={{ ...st.label, flex: 1 }}>Teks kalimat di bawah
                <select style={st.input} value={edCap ? 'on' : 'off'} onChange={e => setEdCap(e.target.value === 'on')}>
                  <option value="on">Tampilkan (enak ditonton tanpa suara)</option><option value="off">Sembunyikan</option>
                </select>
              </label>
              <label style={{ ...st.label, flex: 1 }}>Nama kanal (opsional)
                <input style={st.input} value={brand} maxLength={24} placeholder="mis. kanalku" onChange={e => setBrand(e.target.value)} />
              </label>
            </div>
            <div style={st.row}>
              <label style={{ ...st.label, flex: 1 }}>Warna aksen
                <select style={st.input} value={edAcc} onChange={e => setEdAcc(e.target.value)}>
                  <option value="auto">Otomatis</option><option value="yellow">Kuning</option><option value="orange">Oranye</option><option value="lime">Hijau limau</option><option value="cyan">Biru muda</option><option value="pink">Merah muda</option>
                </select>
              </label>
              <label style={{ ...st.label, flex: 1 }}>Latar
                <select style={st.input} value={edTex} onChange={e => setEdTex(e.target.value)}>
                  <option value="auto">Otomatis</option><option value="none">Polos</option><option value="paper">Kertas</option><option value="grain">Butiran halus</option><option value="gradient">Gradasi cahaya</option>
                </select>
              </label>
            </div>
          </>)}
          {plan && <label style={st.label}>Gaya penyutradaraan (ritme kamera & momen kejutan)
            <select style={st.input} value={presetsFor(plan.style).includes(dirP as DirPreset) || dirP === 'auto' || dirP === 'none' ? dirP : 'auto'} onChange={e => { stopPreview(); setDirP(e.target.value as any); }}>
              <option value="auto">Otomatis{plan.direct ? ` (${DIR_LABEL[plan.direct.preset]})` : ''}</option>
              {presetsFor(plan.style).map(k => <option key={k} value={k}>{DIR_LABEL[k]}</option>)}
              <option value="none">Tanpa efek</option>
            </select>
          </label>}
          <label style={st.label}>Musik latar (otomatis mengecil saat narasi bicara)
            <select style={st.input} value={music} onChange={e => { stopPreview(); setMusic(e.target.value as any); }}>
              <option value="auto">Otomatis sesuai cerita{autoMood ? ` (${MOOD_LABEL[autoMood]})` : ''}</option>
              {MOODS.map(m => <option key={m} value={m}>{MOOD_LABEL[m]}{plan?.style === 'shadow-puppet' ? (m === 'sad' || m === 'horror' ? ' — gamelan pelog lirih' : m === 'tense' ? ' — gamelan sampak' : ' — gamelan lancaran') : ''}</option>)}
              <option value="none">Tanpa musik</option>
            </select>
          </label>
          <label style={st.label}>Catatan untuk sutradara AI (opsional)
            <input style={st.input} value={notes} onChange={e => setNotes(e.target.value)} placeholder="mis. tokoh utama wanita berhijab, nuansa lucu" />
          </label>
          {!hostGen && <details style={st.small}><summary>Pengaturan lanjutan</summary>
            <label style={st.label}>Model Gemini
              <input style={st.input} value={model} onChange={e => setModel(e.target.value)} />
            </label>
          </details>}
          {mode === 'idea' && <div style={st.stepHead}><span style={st.stepNo}>4</span> Jadikan video animasi</div>}
          <button style={{ ...st.btn, ...(busy ? st.btnOff : {}) }} disabled={busy} onClick={() => onGenerate()}>
            {stage === 'aligning' ? 'Mencocokkan suara…' : stage === 'planning' ? `AI menyusun adegan${part}…` : '✨ Buat Adegan'}
          </button>
          {error && <div style={st.err}>{error}</div>}
          {report.length > 0 && <details style={{ ...st.small, border: '1px solid #8a6d1f', background: 'rgba(240,190,60,.08)', borderRadius: 10, padding: '6px 10px' }} open={report.some(r => r.level === 'warn')}>
            <summary>🔎 Laporan adegan: {report.filter(r => r.level === 'warn').length} perlu dicek, {report.filter(r => r.level === 'info').length} saran</summary>
            <ul>{report.map((r, k) => <li key={k}>{r.level === 'warn' ? '⚠️' : '💡'} <b>Adegan {r.i + 1}</b> ({r.start.toFixed(1)} dtk): {r.msg}</li>)}</ul>
            <div>Bisa diperbaiki dengan menekan "✨ Buat Adegan" lagi atau mengedit JSON di bawah.</div>
          </details>}
          {warnings.length > 0 && <details style={st.small}><summary>{warnings.length} penyesuaian otomatis</summary><ul>{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></details>}
        </div>

        <div style={st.card}>
          <div style={{ ...st.preview, aspectRatio: vertical ? '9 / 16' : '16 / 9', maxWidth: vertical ? 340 : '100%' }}>
            {plan ? <canvas ref={canvasRef} style={st.canvas} /> : <div style={st.empty}>Pratinjau muncul di sini setelah adegan dibuat.</div>}
          </div>
          {fit && plan && (
            <div style={st.fitBox}>
              <div style={{ fontWeight: 800 }}>⚠️ Topik ini kurang cocok dengan gaya {sdef.name}</div>
              {fit.reason && <div>{fit.reason}</div>}
              <div>Disarankan:</div>
              <div style={st.row}>
                {fit.suggest.filter(id => !isLocked(id)).map(id => (
                  <button key={id} style={{ ...st.btn, ...(busy ? st.btnOff : {}) }} disabled={busy}
                    onClick={() => { stopPreview(); setStyle(id); setPlan(null); onGenerate(id); }}>Ganti ke {STYLES[id].name}</button>
                ))}
                <button style={st.btn2} disabled={busy} onClick={() => setFit(null)}>Tetap pakai {sdef.name}</button>
              </div>
            </div>
          )}
          {plan && (<>
            {DIM_STYLES.includes(plan.style ?? '') && (
              <div style={st.row}>
                <span style={{ ...st.small, alignSelf: 'center' }}>Tampilan:</span>
                {(['2d', '3d'] as const).map(d => <button key={d} style={{ ...st.btn2, ...(dim === d ? { background: '#3b82f6', color: '#fff', borderColor: '#3b82f6' } : {}) }} disabled={busy} onClick={() => { stopPreview(); setDim(d); resetResult(); }}>{d === '2d' ? '🖼 2D' : '🧊 3D'}</button>)}
              </div>
            )}
            <div style={st.row}>
              <button style={st.btn2} onClick={onPreview} disabled={stage === 'exporting'}>{playing ? '⏹ Stop' : '▶ Putar pratinjau'}</button>
              <button style={{ ...st.btn, ...(busy ? st.btnOff : {}) }} disabled={busy} onClick={onExport}>⬇ Render MP4</button>
            </div>
            {stage === 'exporting' && (plan?.duration ?? 0) > 70 && <div style={st.small}>⏳ Video panjang: render bisa beberapa menit (di HP lebih lama). Jangan tutup tab ini atau mematikan layar.</div>}
            {stage === 'exporting' && <div style={st.bar}><div style={{ ...st.barIn, width: `${Math.round(progress * 100)}%` }} /><span style={st.barTxt}>Merender… {Math.round(progress * 100)}%</span></div>}
            {result && (<div style={{ ...st.row, flexDirection: 'column' }}>
              <video src={result.url} controls style={{ width: '100%', maxWidth: vertical ? 340 : '100%', margin: '0 auto', display: 'block', borderRadius: 12 }} />
              <button style={st.btn} onClick={() => download(result.blob, `motion-${Date.now()}.${result.ext}`)}>💾 Download {result.ext.toUpperCase()}</button>
            </div>)}
            <details style={st.small} onToggle={e => setEdOpen((e.target as HTMLDetailsElement).open)}><summary>✏️ Ubah adegan ({sceneList.length}) — perbaiki satu adegan tanpa membuat ulang semuanya</summary>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>{sceneList.map(({ i, s }) => { const on = edIdx === i; const props_ = s.actors.map((a, k) => ({ a, k })).filter(x => x.a.kind === 'prop'); const actorStyle = ACTOR_STYLES.includes(plan.style ?? 'flat'); return (
                <div key={i} style={{ ...st.sceneRow, ...(on ? st.sceneRowOn : {}) }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer' }} onClick={() => { setEdIdx(on ? null : i); setInstr(''); showAt(midOf(s)); }}>
                    <div style={{ ...st.sceneThumb, aspectRatio: vertical ? '9 / 16' : '16 / 9', width: vertical ? 54 : 96 }}>{thumbs[i] ? <img src={thumbs[i]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : null}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ color: K.cyan, fontWeight: 700 }}>Adegan {i + 1} · {s.start.toFixed(1)}–{s.end.toFixed(1)} dtk</div>
                      <div style={{ color: K.text, lineHeight: 1.4 }}>{s.text}</div>
                    </div>
                    <span style={{ color: K.cyan }}>{on ? '▴' : '▾'}</span>
                  </div>
                  {on && <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                    <button style={st.btn2} onClick={() => showAt(midOf(s))}>👁 Lihat adegan ini di pratinjau</button>
                    {actorStyle && !s.set && !s.interact && <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>Latar:
                      <select style={{ ...st.input, flex: 1, padding: '6px 8px' }} value={s.bg} onChange={e => { editScene(i, sc => { sc.bg = e.target.value; delete sc.bgFlip; delete sc.bgVar; delete sc.bare; }); setTimeout(() => showAt(midOf(s)), 30); }}>
                        {BACKGROUNDS.filter(b => b !== 'map').map(b => <option key={b} value={b}>{BG_LABEL[b] ?? b}</option>)}
                      </select></label>}
                    {actorStyle && props_.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>Benda:
                      {props_.map(({ a, k }) => <button key={k} style={st.chipBtn} title="Hapus benda ini" onClick={() => { editScene(i, sc => { sc.actors.splice(k, 1); }); setTimeout(() => showAt(midOf(s)), 30); }}>{a.name} ✕</button>)}</div>}
                    <textarea style={{ ...st.input, minHeight: 54 }} placeholder="Perintah (opsional), mis.: latarnya pasar, tokohnya ibu berhijab sedang belanja sayur" value={instr} onChange={e => setInstr(e.target.value)} />
                    <button style={{ ...st.btn, ...(busy || regenAt !== null ? st.btnOff : {}) }} disabled={busy || regenAt !== null} onClick={() => onRegen(i)}>{regenAt === i ? '⏳ Membuat ulang…' : '🔄 Buat ulang adegan ini saja'}</button>
                    <div style={{ color: K.muted }}>Adegan lain tidak berubah. Tanpa perintah, Gemini membuat versi lain yang tetap sesuai kalimat.</div>
                  </div>}
                </div>); })}</div>
            </details>
          </>)}
          <details style={st.small}>
            <summary>Edit rencana adegan (JSON) — untuk pengguna mahir / tanpa API</summary>
            <textarea style={{ ...st.input, minHeight: 200, fontFamily: 'monospace', fontSize: 12 }} value={planText} onChange={e => setPlanText(e.target.value)} />
            <button style={st.btn2} onClick={applyJson}>Terapkan JSON</button>
          </details>
        </div>
      </div>
    </div>
  );
}

// warna senada aplikasi CineDigital Studio (navy gelap + biru/cyan)
const K = { bg: '#071229', card: '#0C1A3A', card2: '#0A1631', line: '#1C3566', line2: '#26467F', text: '#EAF1FF', muted: '#93A6CC', blue: '#2F6BFF', blue2: '#3B82F6', cyan: '#22D3EE', glow: '0 0 0 1px rgba(34,211,238,.18), 0 8px 24px rgba(0,0,0,.35)' };
const st: Record<string, React.CSSProperties> = {
  sceneRow: { border: `1px solid ${K.line}`, borderRadius: 10, padding: 8, background: K.card2 },
  sceneRowOn: { border: `1px solid ${K.cyan}`, boxShadow: K.glow },
  sceneThumb: { flex: '0 0 auto', borderRadius: 6, overflow: 'hidden', background: '#000', border: `1px solid ${K.line2}` },
  chipBtn: { padding: '4px 10px', borderRadius: 999, border: `1px solid ${K.line2}`, background: K.card, color: K.text, fontSize: 12.5, cursor: 'pointer' },
  wrap: { fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', color: K.text, padding: 16, maxWidth: 1100, margin: '0 auto', background: 'transparent' },
  h2: { margin: '0 0 8px', fontSize: 22, color: K.text, fontFamily: '"Poppins", system-ui, sans-serif' },
  lead: { margin: '0 0 16px', color: K.muted, fontSize: 15 },
  topBar: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' },
  back: { padding: '8px 14px', border: `1px solid ${K.line2}`, borderRadius: 10, background: K.card2, color: K.text, fontWeight: 600, cursor: 'pointer' },
  styleGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(30%, 120px), 1fr))', gap: 8, padding: '10px 2px 4px' },
  group: { marginBottom: 8 },
  groupHead: { width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '12px 14px', background: K.card, border: `1px solid ${K.line}`, borderRadius: 12, color: K.text, font: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer', textAlign: 'left' },
  groupHeadOn: { borderColor: K.cyan, background: K.card2 },
  spin: { fontSize: 18, opacity: .6 },
  styleCard: { textAlign: 'left', background: K.card, border: `1px solid ${K.line}`, borderRadius: 12, padding: 6, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, font: 'inherit', color: 'inherit', boxShadow: K.glow },
  styleCardOff: { cursor: 'not-allowed', opacity: .55 },
  thumb: { position: 'relative', width: '100%', aspectRatio: '3 / 4', borderRadius: 8, overflow: 'hidden', background: K.card2 },
  thumbCanvas: { width: '100%', height: '100%', display: 'block', objectFit: 'cover' },
  thumbSoon: { width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: K.muted, fontSize: 13 },
  lockCover: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,16,34,.62)', color: '#fff', borderRadius: 'inherit' },
  soonBadge: { position: 'absolute', top: 4, left: 4, background: K.blue, color: '#fff', fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 8 },
  infoBtn: { position: 'absolute', top: 5, right: 5, width: 22, height: 22, borderRadius: 11, background: 'rgba(7,18,41,.82)', border: `1.5px solid ${K.cyan}`, color: K.cyan, fontWeight: 800, fontSize: 13, fontStyle: 'italic', fontFamily: 'Georgia, serif', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,.4)' },
  modalBg: { position: 'fixed', inset: 0, background: 'rgba(2,6,18,.72)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 14 },
  modal: { background: K.card, border: `1px solid ${K.line2}`, borderRadius: 16, padding: 16, width: '100%', maxWidth: 460, maxHeight: '88vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,.6)', color: K.text },
  modalX: { background: 'transparent', border: `1px solid ${K.line2}`, color: K.muted, borderRadius: 8, width: 30, height: 30, cursor: 'pointer', font: 'inherit', flex: '0 0 30px' },
  modalH: { fontWeight: 800, fontSize: 13.5, color: K.text, margin: '14px 0 7px' },
  chip: { fontSize: 12, padding: '4px 9px', borderRadius: 20, background: K.card2, border: `1px solid ${K.line2}`, color: K.text },
  topicBtn: { font: 'inherit', textAlign: 'left', background: K.card2, border: `1px solid ${K.line}`, color: K.text, borderRadius: 10, padding: '8px 11px', fontSize: 13, cursor: 'pointer' },
  modalGo: { marginTop: 16, width: '100%', textAlign: 'center', background: K.blue, border: 'none', fontWeight: 800, fontSize: 14, padding: '11px 12px' },
  styleName: { fontWeight: 800, fontSize: 13, color: K.text, lineHeight: 1.2 },
  styleTag: { fontSize: 10.5, color: K.cyan, fontWeight: 600, lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as any,
  styleDesc: { fontSize: 12, color: K.muted, lineHeight: 1.4 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 },
  card: { background: K.card, border: `1px solid ${K.line}`, borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, boxShadow: K.glow },
  label: { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, fontWeight: 600, color: K.text },
  input: { padding: '10px 12px', border: `1px solid ${K.line2}`, borderRadius: 10, fontSize: 14, fontWeight: 400, width: '100%', boxSizing: 'border-box', background: K.card2, color: K.text, colorScheme: 'dark', fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif', lineHeight: 1.5 } as React.CSSProperties,
  row: { display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' },
  btn: { padding: '12px 18px', border: 0, borderRadius: 12, background: `linear-gradient(90deg, ${K.blue}, ${K.blue2})`, color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer', boxShadow: '0 4px 14px rgba(47,107,255,.35)' },
  btn2: { padding: '12px 18px', border: `1px solid ${K.cyan}`, borderRadius: 12, background: 'rgba(34,211,238,.08)', color: K.cyan, fontWeight: 700, fontSize: 15, cursor: 'pointer' },
  btnOff: { opacity: .5, cursor: 'not-allowed' },
  tabs: { display: 'flex', gap: 6, background: K.card2, border: `1px solid ${K.line}`, borderRadius: 12, padding: 4 },
  tab: { flex: 1, padding: '9px 10px', border: 0, borderRadius: 9, background: 'transparent', color: K.muted, fontWeight: 700, fontSize: 13, cursor: 'pointer' },
  tabOn: { background: `linear-gradient(90deg, ${K.blue}, ${K.blue2})`, color: '#fff' },
  stepNo: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 22, height: 22, borderRadius: 11, background: 'rgba(34,211,238,.15)', color: K.cyan, fontSize: 12, fontWeight: 800, marginRight: 6, border: `1px solid ${K.cyan}` },
  stepHead: { fontSize: 14, fontWeight: 600, color: K.text, marginTop: 4 },
  fitBox: { background: 'rgba(245,184,46,.1)', border: '1px solid #C9952B', color: '#FFE3A3', padding: 12, borderRadius: 12, fontSize: 14, display: 'flex', flexDirection: 'column', gap: 8 },
  err: { background: 'rgba(239,68,68,.12)', border: '1px solid #B4383B', color: '#FFB4B4', padding: 10, borderRadius: 10, fontSize: 14 },
  small: { fontSize: 13, color: K.muted },
  preview: { width: '100%', margin: '0 auto', background: K.card2, border: `1px solid ${K.line}`, borderRadius: 14, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  canvas: { width: '100%', height: '100%', display: 'block' },
  empty: { padding: 20, textAlign: 'center', fontSize: 14, color: K.muted },
  bar: { position: 'relative', height: 28, background: K.card2, border: `1px solid ${K.line}`, borderRadius: 14, overflow: 'hidden' },
  barIn: { height: '100%', background: `linear-gradient(90deg, ${K.blue}, ${K.cyan})`, transition: 'width .2s' },
  barTxt: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600, color: '#fff' },
};
