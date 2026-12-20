// V27 · Original mono one-shots. Bake at most once per patch, then vary pitch on
// playback. Layered effects cost one source each, even for the rotary cannon.
const Patches = {
  recipes: Object.create(null), cache: new Map(), rate:24000,
  // Leave space for the score and windups under sustained automatic fire.
  trim:{ minigun:.56, smg:.75, flamer:.59, impact:.62, blast:.56, shotgun:.85, launcher:.86, slam:.77 },
  define(name,seconds,paint) { this.recipes[name]={seconds,paint}; },
  get(name) {
    if (this.cache.has(name)) return this.cache.get(name);
    const {seconds,paint}=this.recipes[name], sr=this.rate;
    const buf=Audio.ctx.createBuffer(1,Math.ceil(seconds*sr),sr), data=buf.getChannelData(0);
    const rand=mulberry32([...name].reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),27));
    const tau=2*Math.PI/sr;
    // Exponential pitch fall towards the resting frequency. Finish every
    // envelope at zero, including clipped tails on very short drum transients.
    function layer(noise,at,dur,amp,from,to,decay=5,attack=.002,colour=0) {
      const start=Math.round(at*sr), len=Math.min(data.length-start,Math.round(dur*sr));
      const up=1/(sr*attack), fall=Math.exp(-decay/len), glide=Math.exp(-4/len);
      const base=to*tau, offset=(from-to)*tau;
      let phase=0, env=amp, k=1, lp=0, dc=0;
      for(let i=0;i<len;i++) {
        const hz=base+k*offset;
        let v;
        if(noise) {
          lp+=Math.min(.98,hz)*(2*rand()-1-lp);
          dc+=colour*tau*(lp-dc);
          v=lp-dc;
        } else {
          phase+=hz;
          v=Math.sin(phase+colour*k*Math.sin(phase*2));
        }
        data[start+i]+=v*env*Math.min(1,i*up,(len-1-i)/Math.min(200,len*.15));
        env*=fall; k*=glide;
      }
    }
    const tone=(...args)=>layer(false,...args), air=(...args)=>layer(true,...args);
    paint(tone,air);
    // Soft knee on combined peaks. Leave headroom for simultaneous cues.
    const trim=this.trim[name]||1;
    for(let i=0;i<data.length;i++) data[i]*=trim/(1+.52*Math.abs(data[i]));
    this.cache.set(name,buf);
    return buf;
  },
  warm() {
    // Spread cold work over idle periods. A cue requested sooner bakes on demand.
    const queue=Object.keys(this.recipes);
    const schedule=window.requestIdleCallback ? f=>requestIdleCallback(f,{timeout:180}) : f=>setTimeout(f,40);
    const next=()=>{
      if(!document.hidden && Audio.ctx.state==='running') this.get(queue.shift());
      else return;
      if(queue.length) schedule(next);
    };
    schedule(next);
  }
};
{
  const add=Patches.define.bind(Patches);
  // Weapon signatures: capacitor, spark, pump, long rail echo, tube, gas, rotor.
  add('pistol',.235,(t,n)=>{
    t(0,.16,.49,405,91,5,.001,.7); t(0,.105,.2,1550,360,4);
    n(0,.045,.35,4900,800); t(.048,.18,.061,990,708,4);
  });
  add('smg',.115,(t,n)=>{
    n(0,.061,.36,3900,1300,5,.001,550); t(0,.095,.33,370,113,6,.001,1.6);
    t(.009,.056,.1,1850,490,4); t(.031,.069,.043,1000,1720);
  });
  add('shotgun',.56,(t,n)=>{
    t(0,.39,.68,176,43,5,.002,.88); n(0,.41,1.16,2700,200,5);
    n(.012,.24,.73,600,120,3); n(.027,.14,.4,4200,2100,6,.001,900);
    n(.259,.082,.29,850,3200,2,.009,440); n(.376,.11,.41,3500,700,4,.002,360);
    t(.375,.16,.17,420,202,6,.001,1.1); t(.381,.17,.068,1060,970);
  });
  add('rail',.89,(t,n)=>{
    t(0,.05,.18,390,2100,1); n(.027,.24,.74,5400,370);
    t(.028,.43,.66,195,44,5,.001,.62);
    for(let i=0;i<3;i++) {
      const x=.029+i*.137, v=.21/(1+i*1.9);
      t(x,.43,v,2880,157,6,.001,.65); t(x+.014,.56,v*.7,1010,93,5);
    }
  });
  add('launcher',.59,(t,n)=>{
    t(0,.35,.65,240,47,4,.002,.7); n(0,.27,.92,1150,140);
    t(.019,.19,.15,510,135,5); n(.055,.52,.5,330,1900,3,.085,220);
    t(.04,.49,.077,270,900,3,.05);
  });
  add('flamer',.31,(t,n)=>{
    n(0,.31,.72,780,360,1.8,.035,65); n(.011,.263,.26,1200,2300,2,.05,400);
    for(let i=0;i<4;i++) n(.041+i*.052,.03,.21,3500,510);
    t(0,.24,.083,113,60,2,.035,.94);
  });
  add('minigun',.15,(t,n)=>{
    t(0,.13,.39,236,62,5,.001,1.3); n(0,.085,.49,2380,320,4,.001);
    t(.005,.12,.08,430,351,3,.002,1.8); n(.026,.036,.19,3940,1620,4,.001,980);
    t(.023,.056,.05,1220,635);
  });
  add('emp',.65,(t,n)=>{
    t(0,.54,.53,142,46); n(0,.49,.45,3200,160);
    for(let i=0;i<4;i++) t(i*.055,.39,.103,1500+i*250,112,6,.002,1.1);
  });
  add('impact',.081,(t,n)=>{n(0,.08,.26,2340,417); t(0,.07,.19,277,106,6,.001,1);});
  add('spark',.1,(t,n)=>{t(0,.089,.06,1880,538,5,.001,1.4); n(0,.05,.1,4100,900);});
  add('blast',.86,(t,n)=>{n(0,.83,1.07,1460,72,6);t(0,.68,.48,107,36,6,.002,.55);n(.061,.72,.61,480,70,4,.013);});
  add('baton',.18,(t,n)=>{n(0,.17,.35,680,3800,3,.041,350);t(.02,.14,.12,310,1380,4,.01,.92);});
  add('clink',.148,t=>{ t(0,.126,.037,2448,2430);t(.039,.104,.018,3700,3630); });
  add('pickup',.2,t=>{ t(0,.089,.066,782,782);t(.045,.15,.056,1173,1173); });
  // Hostile windups and collapse cues. Names follow enemy ids.
  add('wraith',.58,(t,n)=>{
    n(0,.56,.22,760,2710,1.8,.11,420);t(0,.53,.095,311,577,1.3,.15,.6);t(.05,.5,.066,329,590,1.6,.15);
  });
  add('wraithDown',.36,(t,n)=>{t(0,.32,.116,660,109,4,.005,.6);t(.026,.33,.07,680,122,4);n(0,.29,.23,2100,410);});
  add('drone',.74,t=>{
    for(let i=0;i<3;i++) t(i*.14,.119,.088,720+i*155,806+i*155,3);
    t(.39,.33,.064,660,1600,1,.08);
  });
  add('bolt',.18,(t,n)=>{t(0,.16,.132,1420,245,5,.002,1.35);n(0,.086,.19,3840,900);});
  add('droneDown',.45,(t,n)=>{t(0,.43,.16,1250,95,5,.001,1.3);n(.074,.31,.39,2700,190);});
  add('enforcer',.97,(t,n)=>{
    for(const x of [0,.19]) { n(x,.15,.42,2150,280);t(x,.19,.24,291,103,5,.001,1.5); }
    t(.27,.67,.22,77,181,1.4,.2,2); n(.35,.56,.29,220,1680,1.6,.18);
  });
  add('enforcerDown',.53,(t,n)=>{for(const x of [0,.08,.19]) {n(x,.26,.33,1300,290);t(x,.31,.18,330-x*800,67,5,.001,1.9);}});
  add('slam',.66,(t,n)=>{t(0,.65,.69,173,36,5,.002,1.1);n(0,.56,.97,940,52);n(.055,.41,.44,1900,128);});
  add('scam',.91,t=>{[1046,1318,1568,2093].forEach((f,i)=>t(i*.082,.18,.087,f,f,4,.002,.5)); t(.32,.58,.16,1720,118,3,.01,1.1);});
  add('scamDown',.23,t=>{for(let i=0;i<3;i++) t(i*.051,.12,.094,1080-i*300,660-i*220,4,.002,.6);});
  add('hacker',.67,t=>{[410,820,615,1230,615,410,820].forEach((f,i)=>t(i*.081,.082,.094,f,f,3,.001,1.4));});
  add('hackTick',.096,t=>t(0,.084,.051,1570,828,5,.002,.67));
  add('hackerDown',.368,t=>{[1170,870,430,215].forEach((f,i)=>t(i*.06,.18,.095,f,f*.6,4,.001,1.4));});
  add('aidecoy',.37,t=>{t(0,.33,.145,1680,87,4,.005,2.2);t(.072,.28,.084,1711,260,5);});
  add('aidecoyDown',.46,t=>{for(let i=0;i<4;i++) t(.067*i,.25,.091,1120-i*157,118,4,.002,1.35);});
  add('liquidator',.72,(t,n)=>{n(0,.67,.48,580,2860,2,.19,350);for(let i=0;i<4;i++) t(.114*i,.26,.14,260,490+i*150,3,.012,.73);});
  add('liquidatorDown',.52,(t,n)=>{n(0,.51,.54,3400,160);for(let i=0;i<5;i++) t(.058*i,.21,.062,1470-i*160,1430-i*160);});
  // Four sonic emblems plus matching attacks. Reprise the emblem higher on phase changes.
  add('printer',1.29,(t,n)=>{
    for(let i=0;i<6;i++) {const x=i*.117;n(x,.13,.49,2400,540);t(x,.2,.24,249,86,5,.001,2);}
    t(.69,.56,.42,168,46,4,.002,1.5);t(.71,.56,.107,932,932);t(.71,.49,.06,1408,1408);
  });
  add('bills',.28,(t,n)=>{for(let i=0;i<3;i++){n(i*.058,.124,.46,3880,420,4,.004,350);t(i*.058,.16,.178,354,195,4,.001,1.9);}});
  add('cbdc',1.61,(t,n)=>{
    for(const f of [93,98,139]) t(0,1.58,.225,f*.71,f,2.2,.19,2.8);
    t(.46,1.03,.128,224,555,2,.11,1.5);n(.06,1.35,.45,1510,245,3,.25);
  });
  add('eye',.64,(t,n)=>{t(0,.61,.19,240,1170,1.5,.22,1); t(0,.6,.12,185,490,1.3,.2);n(0,.61,.32,390,1900,1,.22);});
  add('beam',.68,(t,n)=>{n(0,.64,.72,2700,170);t(0,.65,.28,613,71,4,.002,2.3);t(.055,.52,.14,1420,96,4);});
  add('ai',1.37,t=>{
    for(const f of [196,247,311]) t(0,1.28,.108,f*1.16,f,2,.09,.76);
    [784,622,987,494,784,392,622,311].forEach((f,i)=>t(.14*i,.38,.118,f,f,5,.006,1.8));
  });
  add('predict',.19,t=>{t(0,.155,.135,870,217,5,.001,1.8);t(.057,.115,.074,652,352,4);});
  add('lattice',1.14,t=>{for(let i=0;i<6;i++) t(.154*i,.355,.104,350+130*i,367+130*i,3,.01,1.7);});
  add('quantum',1.64,(t,n)=>{
    for(let i=0;i<3;i++) {
      const x=i*.17;
      t(x,1.24,.13,118+i*20,738+i*20,3,.18,1); t(x,1.28,.145,1420-i*42,119-i*21,4,.015,.46);
    }
    n(.46,1.16,.36,3250,270,4,.2);t(.51,1.1,.38,114,49,4,.05,1.5);
  });
  add('qbit',.31,t=>{t(0,.3,.117,246,1340,6,.001,1.7);t(.01,.23,.101,1360,303,5);});
  add('warp',.77,(t,n)=>{t(0,.75,.174,101,982,1.7,.23,.8); t(0,.75,.139,980,100,2.3,.07);n(.19,.49,.27,610,2450,2,.18);});
  add('down',1.38,(t,n)=>{for(let i=0;i<4;i++) t(.115*i,1,.19,611-i*96,53,4,.005,2); n(.29,1.08,.69,2510,130,5,.014);});
  add('alarm',1.45,t=>{for(let i=0;i<3;i++) t(.41*i,.59,.127,325,657,2,.069,.62);t(0,1.28,.23,133,48,4);});
}
