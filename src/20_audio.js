// ============================================================================
// Audio — fully procedural Web Audio SFX (no external files)
// ============================================================================
const Audio = {
  ctx: null, master: null, sfx: null, noiseBuf: null, hum: null, rain: null, last: {},
  // Fixed per-family voice limits keep warning and weapon slots free in crowds.
  lanes: { gun:5, foes:5, warning:4, boss:3, detail:6, synth:9 },
  busy:{}, volume:8, random:mulberry32(2701),
  init() {
    if (this.ctx) { if (!document.hidden && ['suspended','interrupted'].includes(this.ctx.state)) this.ctx.resume().catch(()=>{}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch { return; }
    const ctx=this.ctx;
    this.volume=this.loadLevel('fx',8);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -13; comp.knee.value=12; comp.ratio.value = 8; comp.release.value=.14; comp.connect(ctx.destination);
    this.master = ctx.createGain(); this.master.gain.value = 0.7; this.master.connect(comp);
    this.sfx = ctx.createGain(); this.sfx.gain.value = this.volume/10; this.sfx.connect(this.master);
    // Fixed stereo lanes. Even the outer lanes retain a signal on both speakers.
    this.panBus=[-.68,-.34,0,.34,.68].map(p=>{
      if(!p || !ctx.createStereoPanner) return this.sfx;
      const node=ctx.createStereoPanner(); node.pan.value=p; node.connect(this.sfx); return node;
    });
    const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = this.random() * 2 - 1;
    this.noiseBuf = b;
    // node hum (low drone)
    const hg = ctx.createGain(); hg.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 55;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 110.5;
    const g2 = ctx.createGain(); g2.gain.value = 0.6;
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(hg); hg.connect(this.sfx); o1.start(); o2.start();
    this.hum = hg;
    // rain bed
    const rn = ctx.createBufferSource(); rn.buffer = b; rn.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.4;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 600;
    const rg = ctx.createGain(); rg.gain.value = 0; rn.connect(bp); bp.connect(hp); hp.connect(rg); rg.connect(this.sfx); rn.start();
    this.rain = rg;
    Music.start();
    Patches.warm();
  },
  loadLevel(channel,fallback) {
    try {
      const s=localStorage.getItem('sovereign-node-level-'+channel);
      if (s!==null && /^(10|[0-9])$/.test(s)) return Number(s);
    } catch {}
    return fallback;
  },
  saveLevel(channel,v) { try { localStorage.setItem('sovereign-node-level-'+channel,String(v)); } catch {} },
  setLevel(v) {
    this.volume=clamp(v,0,10); this.saveLevel('fx',this.volume);
    if(this.sfx) this.sfx.gain.setTargetAtTime(this.volume/10,this.t,.012);
  },
  get t() { return this.ctx ? this.ctx.currentTime : 0; },
  ok(key,gap) {
    if(!this.ctx || !this.volume || document.hidden) return false;
    const now=this.t*1000;
    if(this.last[key]!==undefined && now-this.last[key]<gap) return false;
    this.last[key]=now; return true;
  },
  reserve(lane,seconds) {
    if(!this.ctx || !this.volume || document.hidden) return false;
    const now=this.t, slots=this.busy[lane] ||= new Float64Array(this.lanes[lane]);
    for(let i=0;i<slots.length;i++) if(slots[i]<=now) {
      slots[i]=now+seconds; return true;
    }
    return false;
  },
  cue(id,lane='detail',gap=55,pan=0,rate=1,level=1) {
    if(!this.ok(id,gap)) return;
    const clip=Patches.get(id);
    if(!this.reserve(lane,clip.duration/rate)) return;
    const src=this.ctx.createBufferSource(), bus=this.panBus[clamp(Math.round(2+pan*2),0,4)];
    src.buffer=clip; src.playbackRate.value=rate;
    if(level===1) src.connect(bus);
    else {const v=this.ctx.createGain(); v.gain.value=level; src.connect(v); v.connect(bus);}
    src.start();
  },
  fire(id,spin=1) {
    const pitch=id==='minigun' ? .8+.33*spin : 1;
    this.cue(id,'gun',id==='flamer'?90:25,0,pitch*(.968+.064*this.random()));
  },
  foe(e,id=e.type,warning=true,rate=1) {
    const pan=clamp((e.x-G.cam.x)*2/VW-1,-1,1);
    this.cue(id,warning?'warning':'foes',warning?(id==='wraith'?890:258):84,pan,rate);
  },
  boss(id,phase=1) {
    this.cue(id,'boss',310,0,1+(phase-1)*.12);
    Music.duck();
  },
  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); },
  osc(type, f0, f1, dur, vol, dest = this.sfx, delay = 0) {
    if(!this.reserve('synth',dur+delay+.05)) return;
    const t = this.t + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    this.env(g, t, 0.002, vol, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
  },
  noise(dur, vol, ftype, f0, f1 = f0, q = 1, delay = 0, pan = 0) {
    if(!this.reserve('synth',dur+delay+.05)) return;
    const t = this.t + delay, s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = 1;
    const f = this.ctx.createBiquadFilter(); f.type = ftype; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); f.Q.value = q;
    const g = this.ctx.createGain(); this.env(g, t, 0.002, vol, dur);
    s.connect(f); f.connect(g);
    if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(this.sfx); } else g.connect(this.sfx);
    s.start(t, this.random() * Math.max(0,2-dur)); s.stop(t + dur + 0.05);
  },
  // ---- weapon & combat
  zap() { this.cue('spark','detail',78); },
  pump(d = 0) { this.noise(0.04, 0.15, 'bandpass', 1800, 1800, 3, d); this.noise(0.05, 0.15, 'bandpass', 1200, 1200, 3, d + 0.09); },
  melee() { this.cue('baton','gun'); },
  meleeHit() { this.osc('sine', 180, 50, 0.14, 0.5); this.noise(0.1, 0.35, 'lowpass', 1800, 300); this.osc('sawtooth', 3000, 800, 0.08, 0.06); },
  clink() { this.cue('clink','detail',92,0,.95+this.random()*.12); },
  reload() { this.noise(0.04, 0.18, 'bandpass', 1500, 1500, 4); this.noise(0.04, 0.2, 'bandpass', 900, 900, 4, 0.18); this.osc('square', 600, 600, 0.03, 0.04, this.sfx, 0.3); },
  empty() { if (!this.ok('empty', 120)) return; this.osc('square', 900, 900, 0.025, 0.06); },
  hit() { this.cue('impact','detail',47,0,.91+this.random()*.2); },
  hurt() { if (!this.ok('hurt', 90)) return; this.osc('sawtooth', 200, 70, 0.2, 0.25); this.noise(0.15, 0.3, 'lowpass', 1200, 200); },
  boom(big=1,pan=0) { this.cue('blast','detail',127,pan,clamp(1.1/big,.72,1.55),clamp(big,.42,1.1)); },
  thunder() { if (!this.ok('thunder', 800)) return; this.noise(2.4, 0.32, 'lowpass', 380, 40, 0.7, 0.12); this.noise(0.2, 0.12, 'lowpass', 2400, 300, 1, 0); },
  slam() { this.cue('slam','foes',126); },
  shieldHit() { if (!this.ok('sh', 70)) return; this.osc('sine', 1200, 500, 0.12, 0.08); this.osc('triangle', 2400, 900, 0.08, 0.05); },
  // ---- economy / UI
  coin(combo=0) { this.cue('pickup','detail',73,0,2**(Math.min(combo,12)/12)); },
  part() { this.osc('triangle', 660, 660, 0.08, 0.1); this.osc('triangle', 990, 990, 0.08, 0.1, this.sfx, 0.08); this.osc('triangle', 1320, 1320, 0.2, 0.1, this.sfx, 0.16); },
  block() { [523, 659, 784, 1046].forEach((f, i) => this.osc('triangle', f, f, 0.35, 0.09, this.sfx, i * 0.07)); this.osc('sine', 130, 130, 0.6, 0.15); },
  buy() { this.osc('square', 880, 880, 0.05, 0.06); this.osc('square', 1320, 1320, 0.1, 0.06, this.sfx, 0.06); },
  deny() { this.osc('square', 200, 160, 0.15, 0.08); },
  ui() { this.osc('square', 1200, 1200, 0.02, 0.04); },
  siren() { this.cue('alarm','boss',1100); },
  waveStart() { this.osc('square', 220, 220, 0.15, 0.06); this.osc('square', 330, 330, 0.25, 0.06, this.sfx, 0.15); },
  setHum(v) { if(this.hum && Math.abs(v-(this.lastHum||0))>.003) {
    this.lastHum=v; this.hum.gain.setTargetAtTime(.48*v,this.t,.2);
  } },
  setMuffle(m) { if (this.master) this.master.gain.setTargetAtTime(m ? 0.35 : 0.7, this.t, 0.1); },
};
