import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import OrbitCanvas from './components/OrbitCanvas.jsx';
import { Synth } from './engine/audio.js';
import { SCALES, KEYS, INSTRUMENTS, PRESETS, fromPreset, randomSystem, encode, decode } from './engine/music.js';

const initial = decode(window.location.hash) || { ...PRESETS['Lullaby'], planets: fromPreset(PRESETS['Lullaby']) };

export default function App() {
  const synth = useMemo(() => new Synth(), []);
  const [planets, setPlanets] = useState(initial.planets);
  const [tempo, setTempo] = useState(initial.tempo);
  const [scale, setScale] = useState(initial.scale);
  const [musicKey, setKey] = useState(initial.key);
  const [tool, setTool] = useState('pluck');
  const [playing, setPlaying] = useState(false);
  const [toast, setToast] = useState('');
  const [recording, setRecording] = useState(false);
  const [notes, setNotes] = useState(0);
  const [intro, setIntro] = useState(true);
  const rec = useRef(null);

  const say = useCallback((t) => { setToast(t); clearTimeout(say.t); say.t = setTimeout(() => setToast(''), 2600); }, []);
  const toggle = useCallback(async () => { await synth.init(); setPlaying((p) => !p); setIntro(false); }, [synth]);

  useEffect(() => { window.history.replaceState(null, '', encode({ tempo, scale, key: musicKey, planets })); }, [tempo, scale, musicKey, planets]);
  useEffect(() => {
    const k = (e) => { if (e.code === 'Space' && e.target.tagName !== 'SELECT' && e.target.tagName !== 'INPUT') { e.preventDefault(); toggle(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [toggle]);

  const loadPreset = (name) => {
    const p = PRESETS[name];
    setPlanets(fromPreset(p)); setTempo(p.tempo); setScale(p.scale); setKey(p.key);
    say(`Loaded "${name}"`);
  };
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); say('Link copied: anyone who opens it hears your system'); }
    catch { say('Copy the address bar to share this system'); }
  };
  const record = async () => {
    await synth.init();
    if (recording) { rec.current?.stop(); return; }
    const mr = new MediaRecorder(synth.recordDest.stream); const chunks = [];
    mr.ondataavailable = (e) => chunks.push(e.data);
    mr.onstop = () => {
      const url = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' }));
      const a = document.createElement('a'); a.href = url; a.download = 'orbitone.webm'; a.click();
      setRecording(false); say('Saved orbitone.webm');
    };
    rec.current = mr; mr.start(); setRecording(true); if (!playing) setPlaying(true); setIntro(false);
    say('Recording. Tap Stop to download');
  };

  return (
    <div className="app">
      <OrbitCanvas planets={planets} setPlanets={setPlanets} tool={tool} playing={playing} tempo={tempo} scale={scale} musicKey={musicKey} synth={synth} onHit={() => setNotes((n) => n + 1)} />

      <header className="brand">
        <h1>Orbitone</h1>
        <p>An orbital synthesizer. Planets sing when they cross the light.</p>
      </header>
      <div className="stats" aria-live="off"><span>{planets.length} planets</span><span>{notes} notes sung</span></div>

      {intro && (
        <div className="intro">
          <p>Tap an orbit to drop a planet. Drag it to move it, right-click or use the eraser to remove it. Inner orbits are faster and higher.</p>
          <button className="btn btn--glow" onClick={toggle}>Start the universe</button>
        </div>
      )}

      <nav className="dock" aria-label="Controls">
        <button className={`play ${playing ? 'is-on' : ''}`} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <svg viewBox="0 0 24 24" width="26" height="26"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" /></svg>
            : <svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5l11 7-11 7z" fill="currentColor" /></svg>}
        </button>
        <div className="tools" role="radiogroup" aria-label="Planet type">
          {INSTRUMENTS.map((i) => (
            <button key={i.id} role="radio" aria-checked={tool === i.id} className="tool" style={{ '--c': i.color }} onClick={() => setTool(i.id)} title={i.label}>
              <span className="dot" /><span className="tool__label">{i.label}</span>
            </button>
          ))}
          <button role="radio" aria-checked={tool === 'erase'} className="tool" style={{ '--c': '#ff8a8a' }} onClick={() => setTool('erase')} title="Eraser">
            <span className="dot dot--x">×</span><span className="tool__label">Eraser</span>
          </button>
        </div>
        <label className="ctl">Tempo <input type="range" min="50" max="160" value={tempo} onChange={(e) => setTempo(+e.target.value)} /><b>{tempo}</b></label>
        <label className="ctl">Scale <select value={scale} onChange={(e) => setScale(e.target.value)}>{Object.keys(SCALES).map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="ctl">Key <select value={musicKey} onChange={(e) => setKey(e.target.value)}>{KEYS.map((k) => <option key={k}>{k}</option>)}</select></label>
        <label className="ctl">Preset <select value="" onChange={(e) => e.target.value && loadPreset(e.target.value)}><option value="">Choose…</option>{Object.keys(PRESETS).map((p) => <option key={p}>{p}</option>)}</select></label>
        <div className="actions">
          <button className="btn" onClick={() => { setPlanets(randomSystem()); say('Big Bang! A new system was born'); }}>Big Bang</button>
          <button className="btn" onClick={() => { setPlanets([]); say('Silence. Tap an orbit to begin'); }}>Clear</button>
          <button className="btn" onClick={share}>Share</button>
          <button className={`btn ${recording ? 'btn--rec' : ''}`} onClick={record}>{recording ? 'Stop & save' : 'Record'}</button>
        </div>
      </nav>
      <div className={`toast ${toast ? 'is-on' : ''}`} role="status">{toast}</div>
    </div>
  );
}
