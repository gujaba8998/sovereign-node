// Render the same instruments, envelopes, sequencer, mixer and compressor as
// gameplay. WAV=1 saves 24 kHz mono excerpts to dist/ for headphone checks.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {pathToFileURL}=require('node:url');
function wav(base64) {
  const pcm=Buffer.from(base64,'base64'), h=Buffer.alloc(44);
  h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);
  h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);
  h.writeUInt32LE(24000,24);h.writeUInt32LE(48000,28);h.writeUInt16LE(2,32);
  h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);
  return Buffer.concat([h,pcm]);
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--mute-audio']});
  try{
    const p=await browser.newPage();
    const url=pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href;
    await p.goto(url+'?autotest');await p.waitForFunction(()=>PERF.frames>1);
    const clips=await p.evaluate(()=>Object.keys(SCORES).flatMap(s=>['calm','wave','boss'].map(m=>s+'-'+m)));
    const sums=new Set();
    for(const id of [...clips,'weapons','foes','bosses','mix']){
      const {peak,rms,seconds,gap,pcm}=await p.evaluate(async([id,write])=>{
        const [city,mode]=id==='mix'?['jp','boss']:id.split('-');
        const music=!!mode;
        if(music){Music.city=city;Music.mode=mode;}
        const step=15/Music.bpm(), count=id==='mix'?64:128;
        const seconds=music?count*step:8, sr=24000;
        Audio.ctx=Music.gain=null;
        Patches.warm=()=>{};
        window.AudioContext=function(){return new OfflineAudioContext(1,Math.ceil(sr*seconds),sr);};
        Audio.init();clearInterval(Music.timer);
        const ctx=Audio.ctx;
        if(music) for(let i=0;i<count;i++) Music.play(i,i*step,step);
        function emit(name,t,k=1) {
          const src=ctx.createBufferSource();
          src.buffer=Patches.get(name);src.playbackRate.value=k;
          src.connect(Audio.sfx);src.start(t);
        }
        if(id==='weapons') SoundRoom.weapons.forEach((key,i)=>{
          const n=key==='minigun'?11:key==='smg'?7:key==='flamer'?6:1;
          for(let j=0;j<n;j++) emit(key,i+.055+j*(key==='flamer'?.106:.066),key==='minigun'?.82+j*.03:1);
        });
        if(id==='foes') SoundRoom.foes.forEach((key,i)=>emit(key,i*1.1+.05));
        if(id==='bosses') SoundRoom.bosses.forEach((key,i)=>emit(key,i*2+.05));
        if(id==='mix'){
          emit('quantum',.03);Music.duck();
          for(let j=0;j<94;j++){
            const t=j*.065+.6;
            emit('minigun',t,.94+j%3*.06); emit('impact',t+.017);
            if(j%5===0) emit('qbit',t+.015);
            if(j%8===0) emit('blast',t+.046);
            if(j%16===2) emit('enforcer',t);
            if(j%24===0) emit('drone',t+.137);
          }
        }
        const data=(await ctx.startRendering()).getChannelData(0);
        let sum=0,peak=0,gap=0,silent=0;
        const samples=new Int16Array(data.length);
        for(let i=0;i<data.length;i++){
          const v=data[i];
          sum+=v*v;peak=Math.max(peak,Math.abs(v));
          silent=Math.abs(v)<.0005?silent+1:0;gap=Math.max(gap,silent);
          if(write) samples[i]=Math.round(32767*v*Math.min(1,(data.length-1-i)/(sr*.23)));
        }
        let pcm='';
        if(write){
          const b=new Uint8Array(samples.buffer);
          for(let i=0;i<b.length;i+=16383) pcm+=btoa(String.fromCharCode(...b.subarray(i,i+16383)));
        }
        return {peak,rms:Math.sqrt(sum/data.length),seconds,gap:gap/sr,pcm};
      },[id,!!process.env.WAV]);
      console.log(id,'peak',peak.toFixed(3),'RMS',rms.toFixed(4),'max silence',gap.toFixed(3),'s');
      assert(peak<.99 && rms>.003 && Number.isFinite(peak) && seconds>5);
      if(clips.includes(id)) assert(gap<.3);
      sums.add(rms);
      if(pcm)fs.writeFileSync('dist/v27-'+id+'.wav',wav(pcm));
    }
    assert.equal(sums.size,clips.length+4);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
