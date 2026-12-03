/**
 * MotionFeature — halaman fitur "Motion" siap pakai.
 * Alur: pilih gaya visual → naskah + voiceover → penyelarasan waktu → Gemini menyusun adegan → pratinjau → ekspor MP4.
 * Semua berjalan di browser pengguna. Tidak butuh server.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plan, Orientation, validatePlan, renderFrame, canvasSize,
  splitSentences, alignScript, generatePlan, tidyPlan, Sentence,
  loadAudio, loadSfxBank, mixAudio, exportVideo, download,
  STYLE_LIST, STYLES, StyleId, StyleDef, ensureFonts, StyleFit,
} from './index';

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

// ------- gambar kartu gaya (dirender langsung dari mesin, jadi selalu sesuai hasil) -------
let thumbCanvas: HTMLCanvasElement | null = null;
function StyleThumb({ def }: { def: StyleDef }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c || !def.sample) return;
    let alive = true;
    ensureFonts().then(() => {
      if (!alive || !ref.current) return;
      const { plan } = validatePlan({ ...def.sample, style: def.id });
      if (!thumbCanvas) thumbCanvas = document.createElement('canvas');
      const s = canvasSize(plan.orientation); thumbCanvas.width = s.width; thumbCanvas.height = s.height;
      renderFrame(thumbCanvas.getContext('2d')!, plan, def.sampleT);
      c.width = 270; c.height = 480; c.getContext('2d')!.drawImage(thumbCanvas, 0, 0, 270, 480);
    });
    return () => { alive = false; };
  }, [def]);
  return def.sample ? <canvas ref={ref} style={st.thumbCanvas} /> : <div style={st.thumbSoon}><span style={{ fontSize: 34 }}>🎨</span><br />Contoh segera hadir</div>;
}

export default function MotionFeature(props: MotionFeatureProps) {
  const hostGen = !!props.generate;
  const [style, setStyle] = useState<StyleId | null>(null);
  const [apiKey, setApiKey] = useState(props.apiKey ?? lsGet(KEY_STORE));
  const [model, setModel] = useState(lsGet(MODEL_STORE) || props.defaultModel || 'gemini-flash-latest');
  const [script, setScript] = useState('');
  const [voFile, setVoFile] = useState<File | null>(null);
  const [orientation, setOrientation] = useState<Orientation>('vertical');
  const [subOn, setSubOn] = useState(true);
  const [board, setBoardOpt] = useState<'random' | 'dark' | 'white'>('random');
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

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const voBufRef = useRef<AudioBuffer | null>(null);
  const stopRef = useRef<() => void>(() => { });
  const abortRef = useRef<AbortController | null>(null);

  const sdef = style ? STYLES[style] : null;
  useEffect(() => { if (!props.apiKey && !hostGen) lsSet(KEY_STORE, apiKey); }, [apiKey, props.apiKey, hostGen]);
  useEffect(() => { lsSet(MODEL_STORE, model); }, [model]);
  useEffect(() => { ensureFonts(); return () => { stopRef.current(); abortRef.current?.abort(); }; }, []);

  // subtitle bisa dinyalakan/dimatikan tanpa membuat ulang adegan
  const shownPlan = useMemo(() => plan ? { ...plan, showSubtitles: subOn && !!sdef?.subtitles, ...(plan.style === 'whiteboard' && board !== 'random' ? { board } : {}) } : null, [plan, subOn, sdef, board]);

  // gambar frame diam saat rencana berubah
  useEffect(() => {
    const c = canvasRef.current; if (!c || !shownPlan) return;
    const s = canvasSize(shownPlan.orientation); c.width = s.width; c.height = s.height;
    const p = shownPlan; ensureFonts().then(() => renderFrame(c.getContext('2d')!, p, Math.min(2.2, p.duration / 2)));
  }, [shownPlan]);

  const busy = stage === 'aligning' || stage === 'planning' || stage === 'exporting';

  async function decodeVo(): Promise<AudioBuffer> {
    if (!voFile) throw new Error('Unggah file voiceover dulu.');
    if (!voBufRef.current || (voBufRef.current as any)._name !== voFile.name) { const b = await loadAudio(voFile); (b as any)._name = voFile.name; voBufRef.current = b; }
    return voBufRef.current!;
  }

  function resetResult() { stopPreview(); if (result) URL.revokeObjectURL(result.url); setResult(null); }

  async function onGenerate(styleOverride?: StyleId) {
    setError(''); setWarnings([]); setFit(null); resetResult();
    const useStyle = styleOverride ?? style;
    try {
      if (!useStyle) throw new Error('Pilih gaya visual dulu.');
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
      const r = await generatePlan({ apiKey: apiKey.trim(), generate: props.generate, model, sentences: sents, orientation, duration, voOffset, notes, style: useStyle, board, subtitles: subOn, signal: abortRef.current.signal });
      setPlan(r.plan); setPlanText(JSON.stringify(r.plan, null, 2)); setWarnings(r.warnings); setFit(r.fit.level === 'weak' ? r.fit : null);
      setStage('ready');
    } catch (e: any) { setError(e?.message ?? String(e)); setStage(plan ? 'ready' : 'idle'); }
  }

  function applyJson() {
    setError('');
    try {
      const raw = JSON.parse(planText); if (style) raw.style = style; delete raw.fit;
      const { plan: p, warnings: w } = validatePlan(raw);
      const t = tidyPlan(p, sentences); setPlan(t.plan); setWarnings([...w, ...t.notes]); setStage('ready'); resetResult();
    } catch (e: any) { setError('JSON tidak valid: ' + (e?.message ?? e)); }
  }

  function stopPreview() { stopRef.current(); stopRef.current = () => { }; setPlaying(false); }
  async function onPreview() {
    if (!shownPlan || !canvasRef.current) return;
    if (playing) { stopPreview(); return; }
    await ensureFonts();
    let vo: AudioBuffer | null = null; try { vo = await decodeVo(); } catch { /* tanpa suara */ }
    const p = shownPlan; const c = canvasRef.current, ctx = c.getContext('2d')!; const s = canvasSize(p.orientation); c.width = s.width; c.height = s.height;
    const ac = new AudioContext(); const t0 = ac.currentTime + .05;
    if (vo) { const src = ac.createBufferSource(); src.buffer = vo; src.connect(ac.destination); src.start(t0 + (p.voOffset ?? 1)); }
    let raf = 0; const loop = () => { const t = ac.currentTime - t0; if (t > p.duration) { stopPreview(); return; } renderFrame(ctx, p, Math.max(0, t)); raf = requestAnimationFrame(loop); };
    loop(); setPlaying(true);
    stopRef.current = () => { cancelAnimationFrame(raf); ac.close(); };
  }

  async function onExport() {
    if (!shownPlan) return; setError(''); stopPreview(); setStage('exporting'); setProgress(0);
    try {
      let vo: AudioBuffer | null = null; try { vo = await decodeVo(); } catch { /* tanpa suara */ }
      const bank = await loadSfxBank();
      const audio = await mixAudio(shownPlan, vo, bank);
      abortRef.current = new AbortController();
      const r = await exportVideo(shownPlan, { audio, onProgress: setProgress, signal: abortRef.current.signal });
      if (result) URL.revokeObjectURL(result.url);
      setResult({ url: URL.createObjectURL(r.blob), blob: r.blob, ext: r.ext }); setStage('done');
    } catch (e: any) { setError(e?.message ?? String(e)); setStage('ready'); }
  }

  const sceneList = useMemo(() => plan?.scenes.map((s, i) => ({ i, s })) ?? [], [plan]);
  const vertical = (plan?.orientation ?? orientation) === 'vertical';

  // ================= LANGKAH 1: PILIH GAYA =================
  if (!style || !sdef) {
    return (
      <div style={st.wrap}>
        <h2 style={st.h2}>🎬 Motion — Pilih Gaya Visual</h2>
        <p style={st.lead}>Pilih gaya video yang ingin dibuat. Gambar di setiap kartu adalah contoh hasilnya.</p>
        <div style={st.styleGrid}>
          {STYLE_LIST.map(d => (
            <button key={d.id} style={{ ...st.styleCard, ...(d.ready ? {} : st.styleCardOff) }} disabled={!d.ready} onClick={() => setStyle(d.id)}>
              <div style={st.thumb}><StyleThumb def={d} />{!d.ready && <span style={st.soonBadge}>Segera hadir</span>}</div>
              <div style={st.styleName}>{d.name}</div>
              <div style={st.styleTag}>{d.tagline}</div>
              <div style={st.styleDesc}>{d.desc}</div>
            </button>
          ))}
        </div>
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
      <div style={st.grid}>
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
          <label style={st.label}>Catatan untuk sutradara AI (opsional)
            <input style={st.input} value={notes} onChange={e => setNotes(e.target.value)} placeholder="mis. tokoh utama wanita berhijab, nuansa lucu" />
          </label>
          {!hostGen && <details style={st.small}><summary>Pengaturan lanjutan</summary>
            <label style={st.label}>Model Gemini
              <input style={st.input} value={model} onChange={e => setModel(e.target.value)} />
            </label>
          </details>}
          <button style={{ ...st.btn, ...(busy ? st.btnOff : {}) }} disabled={busy} onClick={() => onGenerate()}>
            {stage === 'aligning' ? 'Mencocokkan suara…' : stage === 'planning' ? 'AI menyusun adegan…' : '✨ Buat Adegan'}
          </button>
          {error && <div style={st.err}>{error}</div>}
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
                {fit.suggest.map(id => (
                  <button key={id} style={{ ...st.btn, ...(busy ? st.btnOff : {}) }} disabled={busy}
                    onClick={() => { stopPreview(); setStyle(id); setPlan(null); onGenerate(id); }}>Ganti ke {STYLES[id].name}</button>
                ))}
                <button style={st.btn2} disabled={busy} onClick={() => setFit(null)}>Tetap pakai {sdef.name}</button>
              </div>
            </div>
          )}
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

const st: Record<string, React.CSSProperties> = {
  wrap: { fontFamily: 'system-ui, sans-serif', color: '#1E1B3A', padding: 16, maxWidth: 1100, margin: '0 auto' },
  h2: { margin: '0 0 8px', fontSize: 22 },
  lead: { margin: '0 0 16px', color: '#55507A', fontSize: 15 },
  topBar: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' },
  back: { padding: '8px 14px', border: '1px solid #CFCBEA', borderRadius: 10, background: '#fff', color: '#1E1B3A', fontWeight: 600, cursor: 'pointer' },
  styleGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 14 },
  styleCard: { textAlign: 'left', background: '#fff', border: '2px solid #E4E1F5', borderRadius: 16, padding: 10, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6, font: 'inherit', color: 'inherit' },
  styleCardOff: { cursor: 'not-allowed', opacity: .62 },
  thumb: { position: 'relative', width: '100%', aspectRatio: '9 / 16', borderRadius: 12, overflow: 'hidden', background: '#EDEAFB' },
  thumbCanvas: { width: '100%', height: '100%', display: 'block' },
  thumbSoon: { width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: '#7A75A0', fontSize: 13 },
  soonBadge: { position: 'absolute', top: 8, left: 8, background: '#1E1B3A', color: '#fff', fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 8 },
  styleName: { fontWeight: 800, fontSize: 15 },
  styleTag: { fontSize: 12, color: '#6A5AE0', fontWeight: 600 },
  styleDesc: { fontSize: 12, color: '#55507A', lineHeight: 1.4 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 },
  card: { background: '#fff', border: '1px solid #E4E1F5', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 },
  label: { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, fontWeight: 600 },
  input: { padding: '10px 12px', border: '1px solid #CFCBEA', borderRadius: 10, fontSize: 14, fontWeight: 400, width: '100%', boxSizing: 'border-box', background: '#FBFAFF', color: '#1E1B3A' },
  row: { display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' },
  btn: { padding: '12px 18px', border: 0, borderRadius: 12, background: '#6A5AE0', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' },
  btn2: { padding: '12px 18px', border: '1px solid #6A5AE0', borderRadius: 12, background: '#fff', color: '#6A5AE0', fontWeight: 700, fontSize: 15, cursor: 'pointer' },
  btnOff: { opacity: .55, cursor: 'wait' },
  fitBox: { background: '#FFF4D6', border: '1px solid #F0C75E', color: '#5A4300', padding: 12, borderRadius: 12, fontSize: 14, display: 'flex', flexDirection: 'column', gap: 8 },
  err: { background: '#FDECEC', color: '#A12A2A', padding: 10, borderRadius: 10, fontSize: 14 },
  small: { fontSize: 13, color: '#55507A' },
  preview: { width: '100%', margin: '0 auto', background: '#EDEAFB', borderRadius: 14, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  canvas: { width: '100%', height: '100%', display: 'block' },
  empty: { padding: 20, textAlign: 'center', fontSize: 14, color: '#7A75A0' },
  bar: { position: 'relative', height: 28, background: '#EDEAFB', borderRadius: 14, overflow: 'hidden' },
  barIn: { height: '100%', background: '#9C86E0', transition: 'width .2s' },
  barTxt: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600 },
};
