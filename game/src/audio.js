// STARFALL audio: all sound is synthesized with WebAudio — no audio
// files. One clear job: sound effects and the background music sequencer.

const AudioEngine = {
  ctx: null,
  master: null,
  musicGain: null,
  muted: false,
  musicTimer: null,
  step: 0,
  started: false,

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
    } catch (e) { this.ctx = null; }
  },

  resume() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  },

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },

  noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start(t0);
  },

  sfxLaser() { this.tone(880, 0.09, 'square', 0.10, 220); },
  sfxEnemyHit() { this.tone(320, 0.06, 'triangle', 0.12, 180); },
  sfxExplosion(big) {
    this.noise(big ? 0.5 : 0.25, big ? 0.5 : 0.3, big ? 900 : 1600);
    this.tone(big ? 90 : 140, big ? 0.4 : 0.2, 'sine', 0.35, 40);
  },
  sfxPowerup() { this.tone(523, 0.09, 'sine', 0.2); setTimeout(() => this.tone(784, 0.12, 'sine', 0.2), 70); setTimeout(() => this.tone(1046, 0.16, 'sine', 0.2), 140); },
  sfxPlayerHit() { this.noise(0.35, 0.4, 700); this.tone(200, 0.35, 'sawtooth', 0.3, 50); },
  sfxWaveClear() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'triangle', 0.22), i * 90)); },
  sfxBossAlarm() { this.tone(110, 0.3, 'sawtooth', 0.3, 220); setTimeout(() => this.tone(110, 0.3, 'sawtooth', 0.3, 220), 320); },
  sfxBomb() { this.noise(0.7, 0.5, 500); this.tone(60, 0.6, 'sine', 0.4, 30); },
  sfxGameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, 'triangle', 0.25), i * 160)); },

  // A 16-step loop at 132 BPM: driving bass, sparkle arpeggio, hat ticks.
  startMusic() {
    if (!this.ctx || this.started) return;
    this.started = true;
    const bass = [55, 0, 55, 0, 65.4, 0, 55, 0, 49, 0, 49, 0, 58.3, 0, 73.4, 0];
    const arp = [220, 277, 330, 415, 440, 415, 330, 277, 220, 277, 330, 415, 523, 415, 330, 277];
    const stepMs = 60000 / 132 / 4;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) { this.step++; return; }
      const s = this.step % 16;
      if (bass[s]) this.musicNote(bass[s], stepMs * 1.8, 'triangle', 0.5);
      if (s % 2 === 0) this.musicNote(arp[s], stepMs * 0.9, 'sine', 0.18);
      if (s % 4 === 2) this.musicNoise(0.03, 0.06);
      this.step++;
    }, stepMs);
  },

  musicNote(freq, durMs, type, vol) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + durMs / 1000);
    osc.connect(g); g.connect(this.musicGain);
    osc.start(t0); osc.stop(t0 + durMs / 1000 + 0.02);
  },

  musicNoise(dur, vol) {
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(g); g.connect(this.musicGain);
    src.start(t0);
  },
};
