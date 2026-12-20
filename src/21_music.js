// V27 · District scores. Sixteenth-note offsets and MIDI notes are written out
// independently for each city. These eight-bar heads alternate with variations.
const SCORES = {
  th:{
    title:'CHAO PHRAYA', voice:'wood', drum:'klong', tempo:[88,116,136],
    chords:[[38,3,7],[36,4,7],[34,4,7],[33,3,7],[38,3,7],[41,4,7],[36,4,7],[33,4,7]],
    kick:[0,6,8,11], snare:[4,12], perc:[3,7,10,14], bass:[0,3,6,8,12,14],
    melody:[
      [0,74,3,69,6,72,7,74,10,77,12,81,15,77],
      [0,79,4,76,6,72,10,67,12,72,14,76],
      [0,77,2,74,4,70,7,74,10,77,11,79,12,77],
      [0,76,3,72,6,69,12,67,14,69],
      [0,62,2,65,3,67,6,69,8,74,11,77,14,81],
      [0,84,4,81,6,77,9,72,12,74,14,77],
      [0,79,3,76,6,72,8,67,10,72,12,76],
      [0,73,2,76,4,81,7,79,10,76,12,73,15,69]
    ]
  },
  jp:{
    title:'NEON TORII', voice:'silk', drum:'taiko', tempo:[84,128,148],
    chords:[[40,7,12],[41,4,7],[40,7,12],[36,4,7],[33,3,7],[41,4,7],[36,4,7],[35,7,12]],
    kick:[0,4,8,12],snare:[4,12],perc:[0,6,7,14],bass:[0,2,4,6,8,10,11,14],
    melody:[
      [0,76,1,77,4,83,7,81,8,76,14,71],
      [0,72,4,77,6,81,10,84,14,81],
      [0,83,2,76,5,77,6,76,10,71,12,64],
      [0,72,6,71,7,72,8,76,14,81],
      [0,81,4,76,5,77,8,81,9,83,12,84],
      [0,89,4,84,7,81,10,77,12,76,13,77],
      [0,76,4,72,8,67,10,71,11,72,14,76],
      [0,71,4,78,6,83,10,81,12,78,14,77]
    ]
  },
  sv:{
    title:'FUEGO DEL PACIFICO', voice:'marimba',drum:'conga',tempo:[92,110,130],
    chords:[[33,3,7],[38,3,7],[43,4,7],[36,4,7],[41,4,7],[38,3,7],[40,4,7],[33,3,7]],
    kick:[0,6,10],snare:[4,7,12],perc:[0,3,6,10,12,15],bass:[0,6,9,12,14],
    melody:[
      [0,69,3,72,6,76,9,81,11,79,14,76],
      [0,77,3,74,6,69,10,65,12,69,15,72],
      [0,71,3,74,6,79,9,83,10,81,14,79],
      [0,76,3,72,6,67,11,71,14,72],
      [0,77,3,81,6,84,9,81,11,79,14,77],
      [0,74,3,69,6,65,10,69,12,74,15,77],
      [0,76,3,71,6,68,8,71,10,76,14,80],
      [0,81,3,76,6,72,10,69,14,64]
    ]
  },
  us:{
    title:'MIDNIGHT GRID', voice:'brass',drum:'rim',tempo:[86,122,144],
    chords:[[36,3,7],[32,4,7],[39,4,7],[34,4,7],[36,3,7],[41,3,7],[32,4,7],[31,4,7]],
    kick:[0,3,7,8,10],snare:[4,12],perc:[2,6,11,14],bass:[0,3,7,8,10,13],
    melody:[
      [0,60,3,63,6,65,7,66,8,67,11,70,14,67],
      [2,68,4,63,7,60,10,63,14,67],
      [0,70,3,67,6,63,10,70,12,75],
      [0,74,3,70,6,65,11,62,14,65],
      [0,67,3,70,6,72,8,75,10,77,11,78,12,79],
      [2,77,4,72,7,68,10,65,14,63],
      [0,60,3,63,6,68,10,72,12,70,15,68],
      [0,67,3,62,6,59,10,62,11,65,14,67]
    ]
  }
};
{
  // Tuned instruments share a single sample per timbre. The lead sample is
  // played at C5, the pad at C4 and the bass at C2 before transposition.
  const add=Patches.define.bind(Patches);
  add('wood',.59,(t,n)=>{
    t(0,.55,.63,530,523,5);t(0,.18,.31,1570,1560,5);t(0,.093,.19,3034,3021,5);
    n(0,.028,.26,3210,1770);t(.024,.56,.126,1050,1046,5);
  });
  add('silk',.91,(t,n)=>{
    t(0,.91,.53,544,523,5,.003,.92); t(0,.52,.23,1060,1047,6);
    t(0,.34,.11,2120,2102,5);t(.014,.75,.152,531,525,6); n(0,.051,.35,3900,950);
  });
  add('marimba',.68,(t,n)=>{
    t(0,.68,.71,523,523,6,.005);t(0,.27,.24,2098,2098,6);
    t(0,.134,.088,3100,3100,6);n(0,.021,.38,1700,700);
  });
  add('brass',.55,t=>{
    for(let i=1;i<=5;i++) t(0,.55,.38/i,502*i,523*i,4,.024);
    t(.001,.46,.27,516,527,4,.019,.65);
  });
  add('pad',1.67,t=>{
    t(0,1.67,.38,261,261,2.6,.15);t(0,1.63,.29,263,263,2.9,.17);
    t(0,1.54,.125,524,524,3.2,.2); t(.09,1.49,.06,783,783,3,.12);
  });
  add('sub',.42,t=>{
    t(0,.42,.67,72,65.41,3,.004,.59); t(0,.4,.33,131,130.81,4);
    t(0,.32,.13,198,196.2,5); t(0,.226,.09,262,261.63,5);
  });
  add('drive',.26,t=>{t(0,.25,.5,66,65.4,3,.004,1.3);t(0,.23,.34,131,130.81,4,.002,1.9);});
  add('kick',.32,(t,n)=>{t(0,.31,.95,138,39,5,.001,.38);t(0,.054,.45,421,66);n(0,.028,.31,2800,620);});
  add('snare',.23,(t,n)=>{n(0,.22,.88,4100,1300,5,.001,370);t(0,.18,.51,287,154,6,.001,.3);n(.014,.13,.59,3600,1200,5,.001,670);});
  add('hat',.108,(t,n)=>n(0,.107,.68,5000,4100,6,.001,1650));
  add('klong',.31,(t,n)=>{t(0,.28,.67,240,121,6,.002,.7);t(.004,.24,.23,488,303);n(0,.07,.31,2010,660);});
  add('taiko',.55,(t,n)=>{t(0,.54,.7,144,71,5,.002,.7);t(.004,.34,.29,291,143);n(0,.19,.61,2510,250);});
  add('conga',.31,(t,n)=>{t(0,.3,.61,388,224,6);t(.002,.15,.23,792,588);n(0,.08,.31,3600,1370);});
  add('rim',.158,(t,n)=>{t(0,.15,.49,550,420,7,.001,1.1);n(0,.124,.58,3200,1550);n(.021,.11,.45,2950,1860);});
}

const Music = {
  on:true, volume:7, gain:null, next:0, step:0, mode:'calm', city:'th', epoch:0, preview:null,
  start() {
    const ctx=Audio.ctx;
    if(!ctx || this.gain) return;
    try { this.on=localStorage.getItem('sovereign-node-music')!=='0'; } catch {}
    this.volume=Audio.loadLevel('music',7)||7;
    this.gain=ctx.createGain(); this.gain.gain.value=this.level(); this.gain.connect(Audio.master);
    this.mix=ctx.createGain(); this.mix.connect(this.gain);
    // A single short, dark echo for the melody only.
    const delay=ctx.createDelay(), filter=ctx.createBiquadFilter(), send=ctx.createGain();
    delay.delayTime.value=.294; filter.frequency.value=2400; send.gain.value=.22;
    delay.connect(filter); filter.connect(send); send.connect(this.mix); this.echo=delay;
    this.next=Audio.t+.035; this.timer=setInterval(()=>this.tick(),52);
  },
  level() { return this.on ? this.volume*.076 : 0; },
  setLevel(v) {
    this.on=v>0;
    if(this.on) { this.volume=clamp(v,1,10); Audio.saveLevel('music',this.volume); }
    try { localStorage.setItem('sovereign-node-music',this.on?'1':'0'); } catch {}
    if(this.gain) this.gain.gain.setTargetAtTime(this.level(),Audio.t,.018);
  },
  toggle() { this.setLevel(this.on?0:this.volume); },
  duck() {
    if(!this.mix || !Audio.volume) return;
    const t=Audio.t, g=this.mix.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(.49,t,.024); g.setTargetAtTime(1,t+.38,.16);
  },
  follow() {
    const p=this.preview, live=G.state==='play';
    const city=p?p.city:G.state==='stages' ? STAGES[G.stageSel]?.id||'th' : World.stage?.id||'th';
    const mode=p?p.mode:!live||G.phase!=='wave'?'calm':(G.boss&&!G.boss.dead)||G.bossPending?'boss':'wave';
    if(this.city!==city || this.mode!==mode) {
      this.city=city; this.mode=mode; this.step=0;
    }
    this.epoch=live?G.epoch:0;
    this.rush=live && (G.surgeT>0 || G.boss?.phase>=3);
  },
  tick() {
    if(Audio.ctx.state!=='running' || document.hidden) return;
    this.follow();
    const now=Audio.t;
    if(!this.on) {this.next=now+.025; return;}
    if(this.next<now) this.next=now+.015;
    const beat=15/this.bpm();
    while(this.next<now+.166) {
      this.play(this.step,this.next,beat);
      this.next+=beat; this.step=(this.step+1)%256;
    }
  },
  bpm() { return SCORES[this.city].tempo[this.mode==='calm'?0:this.mode==='wave'?1:2]; },
  sound(id,time,vol,pitch=1,echo=false) {
    const ctx=Audio.ctx, src=ctx.createBufferSource(), gain=ctx.createGain();
    src.buffer=Patches.get(id); src.playbackRate.value=pitch;
    gain.gain.value=vol; src.connect(gain); gain.connect(this.mix);
    if(echo) gain.connect(this.echo);
    src.start(time);
  },
  play(s,t,beat) {
    const a=SCORES[this.city], calm=this.mode==='calm', boss=this.mode==='boss';
    const bar=(s>>4)&7, b=s&15, variation=s>=128;
    const ch=a.chords[bar], melody=a.melody[bar], root=ch[0];
    const swing=this.city==='us'?.125:this.city==='sv'?.06:0;
    if(b%2) t+=beat*swing;
    const tail=bar%4===3, accent=variation || this.epoch>0;
    // Downbeats carry harmony. Alternate inversion on the second pass.
    if(!b || (b===8 && !boss)) {
      for(let i=0;i<3;i++) {
        const midi=root+24+(i?ch[i]:0)-(variation&&i===2?12:0);
        this.sound('pad',t+i*.017,calm?.143:boss?.073:.098,2**((midi-60)/12));
      }
    }
    if(calm?(b===0||b===10):a.bass.includes(b) || (boss && b===15)) {
      const note=root+(b===10||b===6?7:b===14||b===15?12:0);
      this.sound(boss?'drive':'sub',t,calm?.188:.34,2**((note-36)/12));
    }
    // Rest the lead between phrases and shift the answer up at the cadence.
    for(let i=0;i<melody.length;i+=2) if(b===melody[i]) {
      if(calm && i%4) break;
      let note=melody[i+1];
      if(calm && note>72) note-=12;
      if(variation && tail && i>=6 && note<74) note+=12;
      if(boss && i===0 && note>72) this.sound(a.voice,t,.13,2**((note-84)/12));
      this.sound(a.voice,t,calm?.19:boss?.29:.269,2**((note-72)/12),true);
      break;
    }
    if(calm) {
      if(b===8 || (tail && b===14)) this.sound(a.drum,t,.135);
      return;
    }
    if(a.kick.includes(b) || (boss && (b===2||b===14))) this.sound('kick',t,boss?.51:.45);
    if(a.snare.includes(b)) this.sound('snare',t,b===7?.13:.264);
    if(a.perc.includes(b)) this.sound(a.drum,t,b%4?.195:.246,b%2?1.27:1);
    if(b%2 || (boss && b%4===2)) this.sound('hat',t,b%4===3?.116:.074,b%4===3?.87:1.08);
    if((boss || this.rush || (accent && bar%2)) && b%4===2) {
      const interval=b===6?ch[1]:b===14?0:ch[2];
      this.sound('brass',t,boss?.145:.089,2**((root+24+interval-72)/12));
    }
    if((tail || this.rush) && b>=12 && (b%2 || boss))
      this.sound(a.drum,t,.105+(b-12)*.039,.77+(b-12)*.14);
  }
};
