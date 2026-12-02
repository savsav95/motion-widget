/**
 * MotionFeature — halaman fitur "Motion" siap pakai.
 * Alur: naskah + voiceover → penyelarasan waktu → Gemini menyusun adegan → pratinjau → ekspor MP4.
 * Semua berjalan di browser pengguna. Tidak butuh server.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plan, Orientation, validatePlan, renderFrame, canvasSize,
  splitSentences, alignScript, generatePlan, tidyPlan, Sentence,
  loadAudio, loadSfxBank, mixAudio, exportVideo, download,
} from './index';

const TOPICS = ['Keuangan', 'Sejarah', 'Mitos', 'Horor', 'Kesehatan', 'Alam', 'Lainnya'];
const KEY_STORE = 'motion.geminiKey';
const MODEL_STORE = 'motion.geminiModel';
const lsGet = (k: string) => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* abaikan */ } };

type Stage = 'idle' | 'aligning' | 'planning' | 'ready' | 'exporting' | 'done';

export interface MotionFeatureProps {
  /** API key Gemini milik aplikasi (opsional) */
  apiKey?: string;
  defaultModel?: string;
  /** Pemanggil Gemini milik aplikasi. Bila diisi, kolom API key disembunyikan. */
  generate?: (args: { system: string; user: string; model: string }) => Promise<string>;
}
export default function MotionFeature(props: MotionFeatureProps) {
  const hostGen = !!props.generate;
  const [apiKey, setApiKey] = useState(props.apiKey ?? lsGet(KEY_STORE));
  const [model, setModel] = useState(lsGet(MODEL_STORE) || props.defaultModel || 'gemini-flash-latest');
  const [script, setScript] = useState('');
  const [voFile, setVoFile] = useState<File | null>(null);
  const [orientation, setOrientation] = useState<Orientation>('vertical');
  const [topic, setTopic] = useState('Keuangan');
  const [notes, setNotes] = useState('');
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [planText, setPlanText] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ url: string; blob: Blob; ext: string } | null>(null);
  const [playing, setPlaying] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const voBufRef = useRef<AudioBuffer | null>(null);
  const stopRef = useRef<() => void>(() => { });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => { if (!props.apiKey && !hostGen) lsSet(KEY_STORE, apiKey); }, [apiKey, props.apiKey, hostGen]);
  useEffect(() => { lsSet(MODEL_STORE, model); }, [model]);
  useEffect(() => () => { stopRef.current(); abortRef.current?.abort(); }, []);

  // gambar frame diam saat rencana berubah
  useEffect(() => {
    const c = canvasRef.current; if (!c || !plan) return;
    const s = canvasSize(plan.orientation); c.width = s.width; c.height = s.height;
    renderFrame(c.getContext('2d')!, plan, Math.min(1.5, plan.duration / 2));
  }, [plan]);

  const busy = stage === 'aligning' || stage === 'planning' || stage === 'exporting';

  async function decodeVo(): Promise<AudioBuffer> {
    if (!voFile) throw new Error('Unggah file voiceover dulu.');
    if (!voBufRef.current || (voBufRef.current as any)._name !== voFile.name) {
      const b = await loadAudio(voFile); (b as any)._name = voFile.name; voBufRef.current = b;
    }
    return voBufRef.current!;
  }

  async function onGenerate() {
    setError(''); setWarnings([]); setResult(null); stopPreview();
    try {
      if (!script.trim()) throw new Error('Isi naskah dulu.');
      if (!hostGen && !apiKey.trim()) throw new Error('Masukkan API key Gemini.');
      setStage('aligning');
      const vo = await decodeVo();
      const voOffset = 1, duration = Math.ceil(vo.duration + 2.5);
      if (duration > 60) throw new Error(`Durasi video ${duration} detik melebihi batas 60 detik. Perpendek naskah/voiceover.`);
      const sents = alignScript(splitSentences(script), vo, voOffset);
      if (!sents.length) throw new Error('Tidak menemukan suara di file voiceover.');
      setSentences(sents);
      setStage('planning');
      abortRef.current = new AbortController();
      const r = await generatePlan({ apiKey: apiKey.trim(), generate: props.generate, model, sentences: sents, orientation, duration, voOffset, topic, notes, signal: abortRef.current.signal });
      setPlan(r.plan); setPlanText(JSON.stringify(r.plan, null, 2)); setWarnings(r.warnings);
      setStage('ready');
    } catch (e: any) { setError(e?.message ?? String(e)); setStage(plan ? 'ready' : 'idle'); }
  }

  function applyJson() {
    setError('');
    try {
      const { plan: p, warnings: w } = validatePlan(JSON.parse(planText));
      const t = tidyPlan(p, sentences); setPlan(t.plan); setWarnings([...w, ...t.notes]); setStage('ready'); setResult(null);
    } catch (e: any) { setError('JSON tidak valid: ' + (e?.message ?? e)); }
  }

  function stopPreview() { stopRef.current(); stopRef.current = () => { }; setPlaying(false); }
  async function onPreview() {
    if (!plan || !canvasRef.current) return;
    if (playing) { stopPreview(); return; }
    let vo: AudioBuffer | null = null; try { vo = await decodeVo(); } catch { /* tanpa suara */ }
    const c = canvasRef.current, ctx = c.getContext('2d')!; const s = canvasSize(plan.orientation); c.width = s.width; c.height = s.height;
    const ac = new AudioContext(); const t0 = ac.currentTime + .05;
    if (vo) { const src = ac.createBufferSource(); src.buffer = vo; src.connect(ac.destination); src.start(t0 + (plan.voOffset ?? 1)); }
    let raf = 0; const loop = () => { const t = ac.currentTime - t0; if (t > plan.duration) { stopPreview(); return; } renderFrame(ctx, plan, Math.max(0, t)); raf = requestAnimationFrame(loop); };
    loop(); setPlaying(true);
    stopRef.current = () => { cancelAnimationFrame(raf); ac.close(); };
  }

  async function onExport() {
    if (!plan) return; setError(''); stopPreview(); setStage('exporting'); setProgress(0);
    try {
      let vo: AudioBuffer | null = null; try { vo = await decodeVo(); } catch { /* tanpa suara */ }
      const bank = await loadSfxBank();
      const audio = await mixAudio(plan, vo, bank);
      abortRef.current = new AbortController();
      const r = await exportVideo(plan, { audio, onProgress: setProgress, signal: abortRef.current.signal });
      if (result) URL.revokeObjectURL(result.url);
      setResult({ url: URL.createObjectURL(r.blob), blob: r.blob, ext: r.ext }); setStage('done');
    } catch (e: any) { setError(e?.message ?? String(e)); setStage('ready'); }
  }

  const sceneList = useMemo(() => plan?.scenes.map((s, i) => ({ i, s })) ?? [], [plan]);
  const vertical = (plan?.orientation ?? orientation) === 'vertical';

  return (
    <div style={st.wrap}>
      <h2 style={st.h2}>🎬 Motion — Video Animasi dari Naskah</h2>
      <div style={st.grid}>
        {/* ===== Kolom kiri: input ===== */}
        <div style={st.card}>
          {!props.apiKey && !hostGen && (
            <label style={st.label}>API key Gemini (milik Anda, disimpan hanya di browser ini)
              <input style={st.input} type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="AIza..." />
              <a style={st.small} href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Dapatkan API key gratis →</a>
            </label>
          )}
          <label style={st.label}>Naskah (sama persis dengan isi voiceover)
            <textarea style={{ ...st.input, minHeight: 160 }} value={script} onChange={e => setScript(e.target.value)} placeholder="Tulis atau tempel naskah di sini. Pisahkan kalimat dengan titik." />
          </label>
          <label style={st.label}>File voiceover (MP3/WAV, maks. 57 detik)
            <input style={st.input} type="file" accept="audio/*" onChange={e => { setVoFile(e.target.files?.[0] ?? null); voBufRef.current = null; }} />
          </label>
          <div style={st.row}>
            <label style={{ ...st.label, flex: 1 }}>Topik
              <select style={st.input} value={topic} onChange={e => setTopic(e.target.value)}>{TOPICS.map(t => <option key={t}>{t}</option>)}</select>
            </label>
            <label style={{ ...st.label, flex: 1 }}>Orientasi
              <select style={st.input} value={orientation} onChange={e => setOrientation(e.target.value as Orientation)}>
                <option value="vertical">Vertikal 9:16</option><option value="horizontal">Horizontal 16:9</option>
              </select>
            </label>
          </div>
          <label style={st.label}>Catatan untuk sutradara AI (opsional)
            <input style={st.input} value={notes} onChange={e => setNotes(e.target.value)} placeholder="mis. tokoh utama wanita berhijab, nuansa lucu" />
          </label>
          {!hostGen && <details style={st.small}><summary>Pengaturan lanjutan</summary>
            <label style={st.label}>Model Gemini
              <input style={st.input} value={model} onChange={e => setModel(e.target.value)} />
            </label>
          </details>}
          <button style={{ ...st.btn, ...(busy ? st.btnOff : {}) }} disabled={busy} onClick={onGenerate}>
            {stage === 'aligning' ? 'Mencocokkan suara…' : stage === 'planning' ? 'AI menyusun adegan…' : '✨ Buat Adegan'}
          </button>
          {error && <div style={st.err}>{error}</div>}
          {warnings.length > 0 && <details style={st.small}><summary>{warnings.length} penyesuaian otomatis</summary><ul>{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></details>}
        </div>

        {/* ===== Kolom kanan: pratinjau & ekspor ===== */}
        <div style={st.card}>
          <div style={{ ...st.preview, aspectRatio: vertical ? '9 / 16' : '16 / 9', maxWidth: vertical ? 340 : '100%' }}>
            {plan ? <canvas ref={canvasRef} style={st.canvas} /> : <div style={st.empty}>Pratinjau muncul di sini setelah adegan dibuat.</div>}
          </div>
          {plan && (<>
            <div style={st.row}>
              <button style={st.btn2} onClick={onPreview} disabled={stage === 'exporting'}>{playing ? '⏹ Stop' : '▶ Putar pratinjau'}</button>
              <button style={{ ...st.btn, ...(busy ? st.btnOff : {}) }} disabled={busy} onClick={onExport}>⬇ Render MP4</button>
            </div>
            {stage === 'exporting' && <div style={st.bar}><div style={{ ...st.barIn, width: `${Math.round(progress * 100)}%` }} /><span style={st.barTxt}>Merender… {Math.round(progress * 100)}%</span></div>}
            {result && (<div style={{ ...st.row, flexDirection: 'column' }}>
              <video src={result.url} controls style={{ width: '100%', maxWidth: vertical ? 340 : '100%', margin: '0 auto', display: 'block', borderRadius: 12 }} />
              <button style={st.btn} onClick={() => download(result.blob, `motion-${Date.now()}.${result.ext}`)}>💾 Download {result.ext.toUpperCase()}</button>
            </div>)}
            <details style={st.small}><summary>Daftar adegan ({sceneList.length})</summary>
              <ol>{sceneList.map(({ i, s }) => <li key={i}><b>{s.start.toFixed(1)}–{s.end.toFixed(1)}s</b> · {s.bg} · {s.actors.map(a => a.kind === 'person' ? `${a.character}(${a.pose})` : a.name).join(', ')}<br /><i>{s.text}</i></li>)}</ol>
            </details>
          </>)}
          <details style={st.small} open={showJson} onToggle={e => setShowJson((e.target as HTMLDetailsElement).open)}>
            <summary>Edit rencana adegan (JSON) — untuk pengguna mahir / tanpa API</summary>
            <textarea style={{ ...st.input, minHeight: 200, fontFamily: 'monospace', fontSize: 12 }} value={planText} onChange={e => setPlanText(e.target.value)} />
            <button style={st.btn2} onClick={applyJson}>Terapkan JSON</button>
          </details>
        </div>
      </div>
    </div>
  );
}

const st: Record<string, React.CSSProperties> = {
  wrap: { fontFamily: 'system-ui, sans-serif', color: '#1E1B3A', padding: 16, maxWidth: 1100, margin: '0 auto' },
  h2: { margin: '0 0 12px', fontSize: 22 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 },
  card: { background: '#fff', border: '1px solid #E4E1F5', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 },
  label: { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, fontWeight: 600 },
  input: { padding: '10px 12px', border: '1px solid #CFCBEA', borderRadius: 10, fontSize: 14, fontWeight: 400, width: '100%', boxSizing: 'border-box', background: '#FBFAFF', color: '#1E1B3A' },
  row: { display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' },
  btn: { padding: '12px 18px', border: 0, borderRadius: 12, background: '#6A5AE0', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' },
  btn2: { padding: '12px 18px', border: '1px solid #6A5AE0', borderRadius: 12, background: '#fff', color: '#6A5AE0', fontWeight: 700, fontSize: 15, cursor: 'pointer' },
  btnOff: { opacity: .55, cursor: 'wait' },
  err: { background: '#FDECEC', color: '#A12A2A', padding: 10, borderRadius: 10, fontSize: 14 },
  small: { fontSize: 13, color: '#55507A' },
  preview: { width: '100%', margin: '0 auto', background: '#EDEAFB', borderRadius: 14, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  canvas: { width: '100%', height: '100%', display: 'block' },
  empty: { padding: 20, textAlign: 'center', fontSize: 14, color: '#7A75A0' },
  bar: { position: 'relative', height: 28, background: '#EDEAFB', borderRadius: 14, overflow: 'hidden' },
  barIn: { height: '100%', background: '#9C86E0', transition: 'width .2s' },
  barTxt: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600 },
};
