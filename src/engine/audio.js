// Small Web Audio synth: five voices, a feedback delay and a generated reverb.
export class Synth {
  init() {
    if (this.ctx) return this.ctx.resume();
    const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.master = ctx.createGain(); this.master.gain.value = 0.7;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ctx.destination);
    this.recordDest = ctx.createMediaStreamDestination(); comp.connect(this.recordDest);
    // Echo
    this.delay = ctx.createDelay(1); this.delay.delayTime.value = 0.33;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    const dl = ctx.createGain(); dl.gain.value = 0.25;
    this.delay.connect(fb); fb.connect(this.delay); this.delay.connect(dl); dl.connect(this.master);
    // Space reverb from a decaying noise impulse
    this.verb = ctx.createConvolver();
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    this.verb.buffer = buf;
    const vg = ctx.createGain(); vg.gain.value = 0.45; this.verb.connect(vg); vg.connect(this.master);
    this.bus = ctx.createGain(); this.bus.connect(this.master); this.bus.connect(this.delay); this.bus.connect(this.verb);
    return ctx.resume();
  }
  env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  play(type, f, vel = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx, t = ctx.currentTime + 0.01, out = ctx.createGain(); out.connect(this.bus);
    const osc = (wave, freq) => { const o = ctx.createOscillator(); o.type = wave; o.frequency.value = freq; return o; };
    const stop = (nodes, at) => nodes.forEach((n) => { n.start(t); n.stop(at); });
    if (type === 'pluck') {
      const o = osc('triangle', f), lp = ctx.createBiquadFilter(); lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.4);
      o.connect(lp); lp.connect(out); this.env(out, t, 0.005, 0.35 * vel, 0.9); stop([o], t + 1.2);
    } else if (type === 'bell') {
      const c = osc('sine', f * 2), m = osc('sine', f * 7), mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 6, t); mg.gain.exponentialRampToValueAtTime(1, t + 1.8);
      m.connect(mg); mg.connect(c.frequency); c.connect(out); this.env(out, t, 0.004, 0.22 * vel, 2.4); stop([c, m], t + 2.6);
    } else if (type === 'pad') {
      const a = osc('sawtooth', f), b = osc('sawtooth', f * 1.006), lp = ctx.createBiquadFilter(); lp.frequency.value = f * 3; lp.Q.value = 2;
      a.connect(lp); b.connect(lp); lp.connect(out); this.env(out, t, 0.35, 0.12 * vel, 2.2); stop([a, b], t + 2.8);
    } else if (type === 'bass') {
      const o = osc('sine', f / 2), s = osc('square', f / 4), sg = ctx.createGain(); sg.gain.value = 0.08;
      o.connect(out); s.connect(sg); sg.connect(out); this.env(out, t, 0.01, 0.5 * vel, 0.8); stop([o, s], t + 1);
    } else {
      const len = ctx.sampleRate * 0.4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const n = ctx.createBufferSource(); n.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
      const k = osc('sine', 140); k.frequency.exponentialRampToValueAtTime(45, t + 0.2);
      const kg = ctx.createGain(); this.env(kg, t, 0.002, 0.5 * vel, 0.25); k.connect(kg); kg.connect(out);
      n.connect(bp); bp.connect(out); out.gain.value = 1;
      const ng = ctx.createGain(); bp.disconnect(); bp.connect(ng); ng.connect(out); this.env(ng, t, 0.002, 0.35 * vel, 0.18);
      stop([n, k], t + 0.45);
    }
  }
}
