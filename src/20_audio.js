// ============================================================================
// Audio — fully procedural Web Audio SFX (no external files)
// ============================================================================
const Audio = {
  ctx: null, master: null, sfx: null, noiseBuf: null, hum: null, rain: null, last: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = this.ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ctx.destination);
    this.master = ctx.createGain(); this.master.gain.value = 0.7; this.master.connect(comp);
    this.sfx = ctx.createGain(); this.sfx.gain.value = 1; this.sfx.connect(this.master);
    const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
    // node hum (low drone)
    const hg = ctx.createGain(); hg.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 55;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 110.5;
    const g2 = ctx.createGain(); g2.gain.value = 0.6;
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(hg); hg.connect(this.master); o1.start(); o2.start();
    this.hum = hg;
    // rain bed
    const rn = ctx.createBufferSource(); rn.buffer = b; rn.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.4;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 600;
    const rg = ctx.createGain(); rg.gain.value = 0.006; rn.connect(bp); bp.connect(hp); hp.connect(rg); rg.connect(this.master); rn.start();
    this.rain = rg;
    Music.start();
  },
  get t() { return this.ctx.currentTime; },
  ok(key, gap) { if (!this.ctx) return false; const n = performance.now(); if (gap && this.last[key] && n - this.last[key] < gap) return false; this.last[key] = n; return true; },
  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); },
  osc(type, f0, f1, dur, vol, dest = this.sfx, delay = 0) {
    const t = this.t + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    this.env(g, t, 0.002, vol, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
  },
  noise(dur, vol, ftype, f0, f1 = f0, q = 1, delay = 0, pan = 0) {
    const t = this.t + delay, s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = 1;
    const f = this.ctx.createBiquadFilter(); f.type = ftype; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); f.Q.value = q;
    const g = this.ctx.createGain(); this.env(g, t, 0.002, vol, dur);
    s.connect(f); f.connect(g);
    if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(this.sfx); } else g.connect(this.sfx);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  },
  // ---- weapon & combat
  pistol() { if (!this.ok('pistol', 30)) return; this.osc('square', 1400, 180, 0.09, 0.12); this.osc('sine', 220, 60, 0.12, 0.3); this.noise(0.08, 0.25, 'highpass', 3000, 1500); },
  smg() { if (!this.ok('smg', 40)) return; this.noise(0.05, 0.22, 'bandpass', 3200, 900, 1.2); this.osc('sawtooth', 900 + rnd(-80, 80), 300, 0.05, 0.07); this.osc('sine', 160, 60, 0.06, 0.18); },
  zap() { if (!this.ok('zap', 60)) return; this.osc('sawtooth', 2400, 600, 0.06, 0.05); this.noise(0.05, 0.08, 'highpass', 5000); },
  shotgun() { if (!this.ok('shotgun', 60)) return; this.noise(0.35, 0.55, 'lowpass', 2400, 180); this.osc('sine', 120, 38, 0.3, 0.6); this.noise(0.06, 0.3, 'highpass', 4000, 2000); this.pump(0.28); },
  pump(d = 0) { this.noise(0.04, 0.15, 'bandpass', 1800, 1800, 3, d); this.noise(0.05, 0.15, 'bandpass', 1200, 1200, 3, d + 0.09); },
  melee() { if (!this.ok('melee', 50)) return; this.noise(0.12, 0.2, 'bandpass', 900, 3000, 1.5); this.osc('square', 300, 1800, 0.08, 0.05); },
  meleeHit() { this.osc('sine', 180, 50, 0.14, 0.5); this.noise(0.1, 0.35, 'lowpass', 1800, 300); this.osc('sawtooth', 3000, 800, 0.08, 0.06); },
  clink() { if (!this.ok('clink', 35)) return; const f = rnd(3200, 4600); this.osc('sine', f, f * 0.98, 0.07, 0.05); this.osc('sine', f * 1.5, f * 1.47, 0.05, 0.03, this.sfx, 0.06); },
  reload() { this.noise(0.04, 0.18, 'bandpass', 1500, 1500, 4); this.noise(0.04, 0.2, 'bandpass', 900, 900, 4, 0.18); this.osc('square', 600, 600, 0.03, 0.04, this.sfx, 0.3); },
  empty() { if (!this.ok('empty', 120)) return; this.osc('square', 900, 900, 0.025, 0.06); },
  hit() { if (!this.ok('hit', 25)) return; this.noise(0.05, 0.2, 'bandpass', 1400, 600, 2); this.osc('square', 220, 90, 0.05, 0.08); },
  hurt() { if (!this.ok('hurt', 90)) return; this.osc('sawtooth', 200, 70, 0.2, 0.25); this.noise(0.15, 0.3, 'lowpass', 1200, 200); },
  boom(big = 1, pan = 0) { if (!this.ok('boom', 40)) return; this.noise(0.7 * big, 0.7, 'lowpass', 900, 60, 1, 0, pan); this.osc('sine', 90, 28, 0.6 * big, 0.8); },
  wraithDie(pan) { if (!this.ok('wdie', 40)) return; this.osc('sawtooth', 700, 120, 0.25, 0.08); this.noise(0.25, 0.18, 'bandpass', 2000, 400, 2, 0, pan); },
  wraithHiss() { if (!this.ok('whiss', 900)) return; this.noise(0.4, 0.06, 'bandpass', 3000, 1200, 3); },
  laserCharge() { if (!this.ok('lc', 120)) return; this.osc('sine', 600, 2400, 0.7, 0.05); },
  enemyShot() { if (!this.ok('es', 60)) return; this.osc('square', 1800, 300, 0.12, 0.08); this.noise(0.06, 0.12, 'highpass', 2500); },
  thunder() { if (!this.ok('thunder', 800)) return; this.noise(2.4, 0.32, 'lowpass', 380, 40, 0.7, 0.12); this.noise(0.2, 0.12, 'lowpass', 2400, 300, 1, 0); },
  slamWarn() { this.osc('sawtooth', 70, 140, 0.9, 0.12); },
  slam() { this.noise(0.6, 0.7, 'lowpass', 700, 50); this.osc('sine', 70, 25, 0.6, 0.9); this.osc('square', 140, 40, 0.2, 0.15); },
  shieldHit() { if (!this.ok('sh', 70)) return; this.osc('sine', 1200, 500, 0.12, 0.08); this.osc('triangle', 2400, 900, 0.08, 0.05); },
  // ---- economy / UI
  coin(combo = 0) { if (!this.ok('coin', 30)) return; const b = 988 * Math.pow(2, Math.min(combo, 12) / 12); this.osc('square', b, b, 0.05, 0.05); this.osc('square', b * 1.335, b * 1.335, 0.12, 0.05, this.sfx, 0.05); },
  part() { this.osc('triangle', 660, 660, 0.08, 0.1); this.osc('triangle', 990, 990, 0.08, 0.1, this.sfx, 0.08); this.osc('triangle', 1320, 1320, 0.2, 0.1, this.sfx, 0.16); },
  block() { [523, 659, 784, 1046].forEach((f, i) => this.osc('triangle', f, f, 0.35, 0.09, this.sfx, i * 0.07)); this.osc('sine', 130, 130, 0.6, 0.15); },
  buy() { this.osc('square', 880, 880, 0.05, 0.06); this.osc('square', 1320, 1320, 0.1, 0.06, this.sfx, 0.06); },
  deny() { this.osc('square', 200, 160, 0.15, 0.08); },
  ui() { this.osc('square', 1200, 1200, 0.02, 0.04); },
  siren() {
    const t = this.t, o = this.ctx.createOscillator(), g = this.ctx.createGain(), l = this.ctx.createOscillator(), lg = this.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 650; l.frequency.value = 1.3; lg.gain.value = 260; l.connect(lg); lg.connect(o.frequency);
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.2); g.gain.setValueAtTime(0.13, t + 3.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
    o.connect(f); f.connect(g); g.connect(this.sfx); o.start(t); l.start(t); o.stop(t + 4.1); l.stop(t + 4.1);
    this.osc('sine', 55, 40, 3, 0.4);
  },
  waveStart() { this.osc('square', 220, 220, 0.15, 0.06); this.osc('square', 330, 330, 0.25, 0.06, this.sfx, 0.15); },
  setHum(v) { if (this.hum) this.hum.gain.setTargetAtTime(v, this.t, 0.2); },
  setMuffle(m) { if (this.master) this.master.gain.setTargetAtTime(m ? 0.35 : 0.7, this.t, 0.1); },
};
