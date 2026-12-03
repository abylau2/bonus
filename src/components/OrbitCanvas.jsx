import { useEffect, useRef } from 'react';
import { RINGS, PERIODS, INSTRUMENTS, ringFreq } from '../engine/music.js';

const COLORS = Object.fromEntries(INSTRUMENTS.map((i) => [i.id, i.color]));
const TAU = Math.PI * 2;

/**
 * The solar system. Planets orbit at their ring's speed; whenever one crosses the beam of light
 * at the top it plays its note, flashes, and throws off sparks.
 */
export default function OrbitCanvas({ planets, setPlanets, tool, playing, tempo, scale, musicKey, synth, onHit }) {
  const ref = useRef(null);
  const st = useRef({ beats: 0, last: 0, hits: [], sparks: [], trails: {}, drag: null, ringGlow: new Array(RINGS).fill(0), pulse: 0 });
  const props = useRef({});
  props.current = { planets, setPlanets, tool, playing, tempo, scale, musicKey, synth, onHit };

  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d'), s = st.current;
    let raf, stars = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + 0.2, p: Math.random() * TAU }));
    const geo = () => {
      const W = cv.clientWidth, H = cv.clientHeight, cx = W / 2, cy = H / 2;
      const R = Math.min(W, H) * 0.45, r0 = R * 0.2;
      return { W, H, cx, cy, ring: (i) => r0 + ((R - r0) * i) / (RINGS - 1) };
    };
    s.geo = geo;
    const frame = (now) => {
      const p = props.current, g = geo(), dpr = Math.min(devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(g.W * dpr)) { cv.width = Math.round(g.W * dpr); cv.height = Math.round(g.H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const dt = s.last ? Math.min(now - s.last, 50) / 1000 : 0; s.last = now;
      const prevBeats = s.beats;
      if (p.playing) s.beats += dt * (p.tempo / 60);
      // Sky
      const bg = ctx.createRadialGradient(g.cx, g.cy, 0, g.cx, g.cy, Math.max(g.W, g.H) * 0.75);
      bg.addColorStop(0, '#1a1146'); bg.addColorStop(0.45, '#0b0828'); bg.addColorStop(1, '#030210');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, g.W, g.H);
      for (const t of stars) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(now / 900 + t.p); ctx.fillStyle = '#fff'; ctx.fillRect(t.x * g.W, t.y * g.H, t.r, t.r); }
      ctx.globalAlpha = 1;
      // Beam of light
      const beam = ctx.createLinearGradient(g.cx, g.cy, g.cx, g.cy - g.ring(RINGS - 1) - 30);
      beam.addColorStop(0, 'rgba(255,231,168,.55)'); beam.addColorStop(1, 'rgba(255,231,168,0)');
      ctx.strokeStyle = beam; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(g.cx, g.cy); ctx.lineTo(g.cx, g.cy - g.ring(RINGS - 1) - 30); ctx.stroke();
      // Rings
      for (let i = 0; i < RINGS; i++) {
        s.ringGlow[i] *= 0.92;
        ctx.strokeStyle = `rgba(160,140,255,${0.12 + s.ringGlow[i] * 0.7})`; ctx.lineWidth = 1 + s.ringGlow[i] * 2.5;
        ctx.beginPath(); ctx.arc(g.cx, g.cy, g.ring(i), 0, TAU); ctx.stroke();
      }
      // Star
      s.pulse *= 0.9;
      if (p.playing && Math.floor(prevBeats) !== Math.floor(s.beats)) s.pulse = 1;
      const sr = g.ring(0) * 0.45 * (1 + s.pulse * 0.12);
      const sg = ctx.createRadialGradient(g.cx, g.cy, 0, g.cx, g.cy, sr * 3);
      sg.addColorStop(0, '#fff7da'); sg.addColorStop(0.25, '#ffd36e'); sg.addColorStop(0.5, 'rgba(255,120,80,.35)'); sg.addColorStop(1, 'rgba(255,90,80,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(g.cx, g.cy, sr * 3, 0, TAU); ctx.fill();
      // Planets
      for (const pl of p.planets) {
        const per = PERIODS[pl.ring];
        const turns = pl.phase + s.beats / per, prev = pl.phase + prevBeats / per;
        const a = turns * TAU - Math.PI / 2, rr = g.ring(pl.ring);
        const x = g.cx + Math.cos(a) * rr, y = g.cy + Math.sin(a) * rr;
        pl._x = x; pl._y = y;
        if (p.playing && Math.floor(turns) !== Math.floor(prev) && s.drag?.id !== pl.id) {
          p.synth.play(pl.type, ringFreq(pl.ring, p.scale, p.musicKey));
          s.hits.push({ x, y, t: now, c: COLORS[pl.type] }); s.ringGlow[pl.ring] = 1;
          for (let k = 0; k < 14; k++) { const ang = Math.random() * TAU, v = 40 + Math.random() * 120; s.sparks.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t: now, c: COLORS[pl.type] }); }
          p.onHit?.(pl);
        }
        const tr = (s.trails[pl.id] ||= []); tr.push([x, y]); if (tr.length > 22) tr.shift();
        for (let k = 1; k < tr.length; k++) { ctx.strokeStyle = COLORS[pl.type]; ctx.globalAlpha = (k / tr.length) * 0.5; ctx.lineWidth = (k / tr.length) * 4; ctx.beginPath(); ctx.moveTo(tr[k - 1][0], tr[k - 1][1]); ctx.lineTo(tr[k][0], tr[k][1]); ctx.stroke(); }
        ctx.globalAlpha = 1;
        const size = pl.type === 'bass' ? 11 : pl.type === 'pad' ? 10 : 8;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 3); glow.addColorStop(0, COLORS[pl.type]); glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, size * 3, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, size * 0.55, 0, TAU); ctx.fill();
        if (pl.type === 'pad') { ctx.strokeStyle = COLORS.pad; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, size * 1.9, size * 0.6, -0.4, 0, TAU); ctx.stroke(); }
      }
      // Ripples and sparks
      s.hits = s.hits.filter((h) => now - h.t < 900);
      for (const h of s.hits) { const k = (now - h.t) / 900; ctx.strokeStyle = h.c; ctx.globalAlpha = 1 - k; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, 10 + k * 60, 0, TAU); ctx.stroke(); }
      s.sparks = s.sparks.filter((q) => now - q.t < 800);
      for (const q of s.sparks) { const k = (now - q.t) / 1000; ctx.globalAlpha = 1 - k * 1.25; ctx.fillStyle = q.c; ctx.fillRect(q.x + q.vx * k, q.y + q.vy * k + 40 * k * k, 2, 2); }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const locate = (e) => {
    const r = ref.current.getBoundingClientRect(), g = st.current.geo();
    const x = e.clientX - r.left, y = e.clientY - r.top, d = Math.hypot(x - g.cx, y - g.cy);
    let ring = 0, best = Infinity;
    for (let i = 0; i < RINGS; i++) { const dd = Math.abs(d - g.ring(i)); if (dd < best) { best = dd; ring = i; } }
    const ang = Math.atan2(y - g.cy, x - g.cx) + Math.PI / 2;
    const phase = ang / TAU - st.current.beats / PERIODS[ring];
    return { x, y, ring, phase: ((phase % 1) + 1) % 1, near: best < 28, inside: d < g.ring(RINGS - 1) + 30 };
  };
  const hitPlanet = (x, y) => props.current.planets.find((p) => Math.hypot((p._x ?? -99) - x, (p._y ?? -99) - y) < 20);

  const down = async (e) => {
    const p = props.current;
    await p.synth.init();
    const L = locate(e), hit = hitPlanet(L.x, L.y);
    if (hit) {
      if (p.tool === 'erase' || e.button === 2) return p.setPlanets((ps) => ps.filter((q) => q.id !== hit.id));
      st.current.drag = { id: hit.id }; ref.current.setPointerCapture(e.pointerId); return;
    }
    if (p.tool !== 'erase' && L.inside) {
      p.setPlanets((ps) => [...ps, { id: Date.now() + Math.random(), ring: L.ring, phase: L.phase, type: p.tool }]);
      p.synth.play(p.tool, ringFreq(L.ring, p.scale, p.musicKey), 0.8);
      st.current.ringGlow[L.ring] = 1;
    }
  };
  const move = (e) => {
    const d = st.current.drag;
    const L = locate(e);
    ref.current.style.cursor = d ? 'grabbing' : hitPlanet(L.x, L.y) ? (props.current.tool === 'erase' ? 'not-allowed' : 'grab') : 'crosshair';
    if (!d) return;
    props.current.setPlanets((ps) => ps.map((q) => (q.id === d.id ? { ...q, ring: L.ring, phase: L.phase } : q)));
  };
  const up = () => { st.current.drag = null; };

  return (
    <canvas
      ref={ref}
      className="orbit"
      role="img"
      aria-label={`Solar system with ${planets.length} planets on ${RINGS} orbits. Tap an orbit to add a planet; each one plays a note when it crosses the beam of light.`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
}
