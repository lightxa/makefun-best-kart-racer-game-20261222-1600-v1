// Tiny WebAudio synth: engine hum, countdown, pickup, boost and spin sounds.
// Everything is generated, so the game needs no audio files.
export class KartAudio {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
    this.engineOsc.start();
  }

  engine(speedRatio, boosting) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165 + (boosting ? 45 : 0), t, 0.08);
    this.engineGain.gain.setTargetAtTime(speedRatio > 0.02 ? 0.035 : 0.012, t, 0.1);
  }

  blip(freq, dur = 0.14, type = 'square', gain = 0.06, slide = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  countdown(final) { this.blip(final ? 880 : 440, final ? 0.4 : 0.18, 'square', 0.07); }
  pickup() { this.blip(660, 0.1, 'triangle', 0.08); setTimeout(() => this.blip(990, 0.16, 'triangle', 0.08), 80); }
  boost() { this.blip(300, 0.45, 'sawtooth', 0.05, 700); }
  spin() { this.blip(700, 0.5, 'square', 0.06, -560); }
  shield() { this.blip(520, 0.3, 'sine', 0.09, 260); }
  finish() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.35, 'triangle', 0.09), i * 160)); }
}
