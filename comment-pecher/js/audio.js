'use strict';
/* =========================================================
   AUDIO — synthèse WebAudio (sons originaux, aucun asset)
   ========================================================= */
const AudioSys = {
  ctx: null,
  enabled: true,
  ambientTimer: 0,

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { this.ctx = null; }
  },

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slideTo = null) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },

  noise(dur, vol = 0.12, when = 0, filterFreq = 1200) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t0);
  },

  // --- effets de jeu ---
  uiClick()   { this.tone(620, 0.06, 'square', 0.05); },
  cast()      { this.noise(0.35, 0.1, 0, 3000); this.tone(300, 0.3, 'sine', 0.06, 0, 900); },
  plop()      { this.tone(180, 0.18, 'sine', 0.2, 0, 70); this.noise(0.12, 0.1, 0, 800); },
  charge(p)   { this.tone(200 + p * 500, 0.05, 'triangle', 0.03); },
  nibble()    { this.tone(500, 0.07, 'sine', 0.1, 0, 380); },
  bite()      { this.tone(880, 0.1, 'square', 0.14); this.tone(1180, 0.1, 'square', 0.12, 0.1); },
  hookFail()  { this.tone(320, 0.2, 'sawtooth', 0.1, 0, 140); },
  reelTick(p) { this.tone(400 + p * 300, 0.03, 'square', 0.03); },
  strain()    { this.tone(140, 0.15, 'sawtooth', 0.08); },
  snap()      { this.noise(0.25, 0.2, 0, 4000); this.tone(700, 0.3, 'sawtooth', 0.15, 0, 80); },
  escape()    { this.tone(500, 0.4, 'sine', 0.1, 0, 150); },
  catchJingle() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this.tone(n, 0.22, 'triangle', 0.12, i * 0.11));
    if (this.ctx) this.noise(0.3, 0.06, 0.44, 5000);
  },
  legendary() {
    const notes = [523, 659, 784, 1047, 1319, 1568];
    notes.forEach((n, i) => this.tone(n, 0.3, 'triangle', 0.13, i * 0.1));
  },
  sell()      { this.tone(988, 0.08, 'square', 0.08); this.tone(1319, 0.15, 'square', 0.08, 0.08); },
  buy()       { this.tone(659, 0.1, 'triangle', 0.1); this.tone(880, 0.18, 'triangle', 0.1, 0.09); },
  deny()      { this.tone(200, 0.15, 'square', 0.1, 0, 150); },
  levelUp()   { const n = [392, 523, 659, 784, 1047]; n.forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.12, i * 0.09)); },
  splashBig() { this.noise(0.5, 0.18, 0, 900); this.tone(120, 0.4, 'sine', 0.15, 0, 50); },

  // ambiance douce : nappe de 3 notes, aléatoire, très bas volume
  ambient(dt) {
    if (!this.enabled || !this.ctx) return;
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 4 + Math.random() * 5;
      const roots = [196, 220, 247, 175];
      const r = roots[Math.floor(Math.random() * roots.length)];
      this.tone(r, 3.5, 'sine', 0.018);
      this.tone(r * 1.5, 3.5, 'sine', 0.012, 0.4);
      this.tone(r * 2, 3.5, 'sine', 0.008, 0.8);
    }
  }
};
