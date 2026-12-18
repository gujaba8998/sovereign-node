// ============================================================================
// Procedural synthwave soundtrack — 16th-note scheduler, layers by intensity
// modes: calm (intermission/title) · wave (combat) · boss (faster, heavier)
// ============================================================================
const Music = {
  on: true, gain: null, next: 0, step: 0, timer: null, mode: 'calm', epoch: 0,
  start() {
    if (!Audio.ctx || this.gain) return;
    try { this.on = localStorage.getItem('sovereign-node-music') !== '0'; } catch (e) { }
    this.gain = Audio.ctx.createGain(); this.gain.gain.value = this.on ? 0.2 : 0; this.gain.connect(Audio.master);
    this.next = Audio.ctx.currentTime + 0.1; this.timer = setInterval(() => this.tick(), 25);
  },
  toggle() { this.on = !this.on; if (this.gain) this.gain.gain.setTargetAtTime(this.on ? 0.2 : 0, Audio.ctx.currentTime, 0.1); try { localStorage.setItem('sovereign-node-music', this.on ? '1' : '0'); } catch (e) { } },
  tick() {
    const ctx = Audio.ctx; if (!ctx || ctx.state !== 'running') return;
    const bpm = this.mode === 'boss' ? 138 : this.mode === 'wave' ? 120 : 92, s16 = 60 / bpm / 4;
    if (this.next < ctx.currentTime - 0.2) this.next = ctx.currentTime + 0.05; // tab was asleep
    while (this.next < ctx.currentTime + 0.12) { if (this.on) this.play(this.step, this.next, s16); this.next += s16; this.step = (this.step + 1) % 64; }
  },
  note(type, f, t, dur, vol, cut = 2000, q = 1) {
    const ctx = Audio.ctx, o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f, t); fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut, t); fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(this.gain); o.start(t); o.stop(t + dur + 0.02);
  },
  hit(dur, vol, type, f, t) {
    const ctx = Audio.ctx, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = Audio.noiseBuf; fl.type = type; fl.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.gain); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  },
  play(s, t, s16) {
    const m = this.mode, bar = Math.floor(s / 16), b = s % 16;
    // A minor progression; halving epochs darken it (Am F C G → Am Dm E F)
    const prog = this.epoch > 0 ? [[57, 60, 64], [50, 53, 57], [52, 56, 59], [53, 57, 60]] : [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
    const ch = prog[bar], hz = n => 440 * Math.pow(2, (n - 69) / 12), root = ch[0] - 24;
    // bass (8ths, octave bounce)
    if (b % 2 === 0) this.note('sawtooth', hz(root + (b % 4 === 2 ? 12 : 0)), t, s16 * 1.8, m === 'calm' ? 0.12 : 0.18, m === 'calm' ? 380 : m === 'boss' ? 1400 : 900, 6);
    if (m === 'calm') {
      if (b === 0) ch.forEach(n => this.note('triangle', hz(n), t, s16 * 15, 0.045, 1600));
      if (b % 4 === 0) this.note('triangle', hz(ch[(b / 4) % 3] + 12), t, s16 * 3, 0.04, 2400);
      if (b === 8) this.hit(0.25, 0.12, 'lowpass', 200, t);
      return;
    }
    // drums
    if (b % 4 === 0) { this.note('sine', 120, t, 0.18, 0.5, 400); }
    if (b === 4 || b === 12) this.hit(0.14, 0.28, 'bandpass', 1800, t);
    if (b % 2 === 1) this.hit(0.035, 0.07, 'highpass', 7000, t);
    if (m === 'boss' && b % 2 === 0 && b % 4 !== 0) this.note('sine', 95, t, 0.1, 0.3, 300);
    // arpeggio lead
    const arp = [0, 1, 2, 1, 0, 2, 1, 2], n = ch[arp[b % 8]] + (m === 'boss' ? 12 : 0) + (b >= 8 && m === 'boss' ? 12 : 0);
    this.note(m === 'boss' ? 'sawtooth' : 'square', hz(n), t, s16 * 0.9, m === 'boss' ? 0.05 : 0.035, m === 'boss' ? 3200 : 2200);
  },
};
