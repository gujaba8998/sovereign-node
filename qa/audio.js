// Usage: node qa/audio.js [dist/index.html]. SHOTS=1 captures the Sound Room.
// One isolated browser context per device. Headless output is muted at the OS
// boundary, but a running Web Audio graph and rendered PCM are both verified.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'), assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?autotest';

async function checkRoom(browser,touch) {
  const width=touch?568:960;
  const p=await browser.newPage({viewport:{width,height:touch?320:540},hasTouch:touch,deviceScaleFactor:touch?2.5:1,locale:touch?'th-TH':'en-US'});
  const errors=[];
  p.on('pageerror',e=>{errors.push(String(e)); console.error(e);});
  p.setDefaultTimeout(6500);
  const wait=()=>p.waitForFunction(()=>!Input.clicked&&!Object.keys(Input.pressed).length);
  const tap=async(name,i)=>{
    const coords=await p.evaluate(([name,i])=>{
      const btn=SoundRoom.open?SoundRoom.layout():TITLE_BTN;
      const r=i===undefined||i===null?btn[name]:btn[name][i];
      return [(OFFX+(r.x+r.w/2)*SCALE)/EDPR(),(OFFY+(r.y+r.h/2)*SCALE)/EDPR()];
    },[name,i]);
    if(touch) await p.touchscreen.tap(...coords); else await p.mouse.click(...coords);
    await wait();
  };
  async function snap(id){
    if(process.env.SHOTS) await p.screenshot({path:'dist/room-'+width+'-'+id+'.png',scale:'css'});
  }
  await p.goto(url); await p.waitForFunction(()=>PERF.frames>1);
  assert.equal(await p.evaluate(()=>Audio.ctx),null);
  await snap('title');
  if(touch) await tap('sound'); else await p.keyboard.press('j');
  await p.waitForFunction(()=>SoundRoom.open && Audio.ctx?.state==='running' && Music.step>1);
  await snap('music');
  await p.evaluate(()=>{
    window.analyser=Audio.ctx.createAnalyser();
    Audio.master.connect(analyser);
    window.peak=()=>{
      const a=new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(a);
      return Math.max(...a.map(Math.abs));
    };
  });
  await p.waitForFunction(()=>peak()>.01);
  for(let i=0;i<4;i++){
    await tap('tiles',i);
    for(let j=0;j<3;j++){
      await tap('modes',j);
      await p.waitForFunction(([i,j])=>Music.city===STAGES[i].id && Music.mode===SoundRoom.tracks[j],[i,j]);
    }
  }
  for(let tab=1;tab<=3;tab++){
    await tap('tabs',tab);
    assert.equal(await p.evaluate(()=>SoundRoom.tab),tab);
    const n=[0,8,7,4][tab];
    for(let i=0;i<n;i++){
      await tap('tiles',i);
      assert.equal(await p.evaluate(()=>SoundRoom.selection),i);
    }
    if(tab>1) await tap('modes',1);
    await snap(tab);
  }
  await tap('minus',0);await tap('plus',1);
  assert.deepEqual(await p.evaluate(()=>[Music.volume,Audio.volume]),[6,9]);
  await p.keyboard.press('m');await wait();
  assert.equal(await p.evaluate(()=>Music.on),false);
  await tap('back');await p.waitForFunction(()=>!SoundRoom.open&&!Music.preview);
  await p.reload();await p.waitForFunction(()=>PERF.frames>1); await tap('sound');
  assert.deepEqual(await p.evaluate(()=>[Music.on,Music.volume,Audio.volume]),[false,6,9]);
  await p.keyboard.press('m');await wait();
  await p.evaluate(()=>{Audio.setLevel(0);Music.setLevel(0);});
  await p.waitForTimeout(350);
  assert.equal(await p.evaluate(()=>Audio.sfx.gain.value<.0001 && Music.gain.gain.value<.0001),true);
  await tap('plus',0);await tap('plus',1);
  await tap('back');await p.waitForFunction(()=>!SoundRoom.open);
  const stats=await p.evaluate(()=>{
    const ids=Object.keys(Patches.recipes), peaks=new Set();
    let bytes=0;
    for(const id of ids){
      const b=Patches.get(id), data=b.getChannelData(0);
      let sum=0;
      for(const x of data) sum+=x*x;
      if(!Number.isFinite(sum)||sum<=.01||data.at(-1)!==0) throw Error('Invalid sample '+id);
      peaks.add(sum); bytes+=data.byteLength;
      if(Patches.get(id)!==b) throw Error('Cache miss '+id);
    }
    if(peaks.size!==ids.length || bytes>4*1024*1024) throw Error('Sample bank');
    for(let i=0;i<800;i++) { Audio.fire('minigun'); Audio.boom(); Audio.hit(); Audio.foe({x:300,type:'drone'}); }
    for(const lane in Audio.busy) if(Audio.busy[lane].length>Audio.lanes[lane]) throw Error('Unbounded '+lane);
    return {samples:ids.length,bytes};
  });
  for(let i=0;i<4;i++){
    await p.evaluate(i=>G.start(i),i);
    await p.waitForFunction(i=>Music.city===STAGES[i].id && Music.mode==='calm',i);
    await p.evaluate(()=>G.startWave());
    await p.waitForFunction(()=>Music.mode==='wave');
    await p.evaluate(()=>{G.bossPending='quantum';G.bossT=5;});
    await p.waitForFunction(()=>Music.mode==='boss');
  }
  await p.evaluate(async()=>{await Audio.ctx.suspend();Audio.init();});
  await p.waitForFunction(()=>Audio.ctx.state==='running');
  assert.deepEqual(errors,[]);
  console.log('Room OK',width,stats);
  await p.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--mute-audio']});
  try{
    await checkRoom(browser,true); await checkRoom(browser,false);
    const p=await browser.newPage();
    const errors=[];p.on('pageerror',e=>errors.push(String(e)));
    await p.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined;});
    await p.goto(url); await p.waitForFunction(()=>PERF.frames>=2);
    await p.evaluate(()=>{SoundRoom.enter();G.start(0);G.startWave();Audio.siren();Audio.boss('ai');Audio.noise(.1,.1,'lowpass',500);});
    assert.deepEqual(errors,[]);console.log('No audio device OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
