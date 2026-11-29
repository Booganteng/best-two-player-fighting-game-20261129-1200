// EMBER CLASH — sound: everything synthesised with WebAudio, no files.
// The context only starts after a user gesture (browser policy).
// M toggles mute. A tiny pentatonic loop plays under the fight.
'use strict';

const AudioSys = {
  ctx: null,
  master: null,
  muted: false,
  musicStep: 0,
  musicTimer: null,
  noiseBuf: null,

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 0.2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.startMusic();
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  },

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  },

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  },

  hit(heavy) {
    this.noise(heavy ? 0.18 : 0.1, heavy ? 0.7 : 0.45, heavy ? 900 : 1400);
    this.tone(heavy ? 90 : 140, 0.12, 'square', 0.25, 50);
  },

  block() {
    this.tone(220, 0.08, 'square', 0.18, 180);
    this.noise(0.06, 0.2, 3000);
  },

  jump() {
    this.tone(280, 0.12, 'sine', 0.2, 520);
  },

  special() {
    this.tone(180, 0.3, 'sawtooth', 0.25, 900);
    this.noise(0.25, 0.3, 2200);
  },

  ko() {
    this.tone(70, 0.7, 'sawtooth', 0.4, 30);
    this.noise(0.5, 0.5, 500);
  },

  round() {
    this.tone(523, 0.12, 'square', 0.25);
    setTimeout(() => this.tone(784, 0.18, 'square', 0.25), 130);
  },

  startMusic() {
    if (this.musicTimer) return;
    // A-minor pentatonic walk: A3 C4 D4 E4 G4 A4, slow and low.
    const notes = [220, 261.6, 293.7, 329.6, 392, 440, 392, 329.6];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const n = notes[this.musicStep % notes.length];
      this.musicStep++;
      this.tone(n, 0.5, 'triangle', 0.07);
      if (this.musicStep % 2 === 0) this.tone(n / 2, 0.5, 'sine', 0.08);
    }, 320);
  },
};

export { AudioSys };
