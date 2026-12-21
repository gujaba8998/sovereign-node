// Compare entire clients with a real-time Web Audio clock and a fixed touch workload.
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
(async()=>{
  const browser=await chromium.launch({executablePath: process.env.CHROME, args:['--mute-audio']});
  try {
    const page=await browser.newPage({hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:3,locale:'th-TH'});
    const errors=[]; page.on('pageerror',e=>errors.push(String(e)));
    await page.addInitScript(()=>{let s=24; Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);});
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?autotest');
    await page.waitForFunction(()=>window.__sn && window.__sn.Quality);
    await page.keyboard.press('Shift');
    await page.waitForFunction(()=>Audio.ctx?.state==='running' && Music.step>0);
    await page.evaluate(crew=>{
      G.start(0); G.wave=17; G.epoch=5; G.startWave(); __autobot(true);
      Object.assign(G.player.skills,{orbs:4,bolt:4,nova:4,aura:4});
      G.buddy={t:0,cd:0,x:G.player.x,y:G.player.y};DayNight.tod=.89;
      G.nodes[0].hp=5000;G.nodes[0].maxHp=5000;
      Weather.target=Weather.k=1;Weather.kind='storm';
      for(let i=0;i<640;i++){window.__bot();G.update(1/60);Input.pressed={};G.hitstop=0;}
      const p=G.player, x=p.x+95, y=p.y;
      const q=spawnEnemy('quantum',{sx:x,sy:y,ex:x,ey:y},false);
      Object.assign(q,{x,y,entered:true,hp:q.maxhp*0.25,phase:3,state:'interfere',st:2.4,k:0});
      p.owned.minigun=true; p.weapon='minigun'; p.ammo.minigun=140; p.spin=1;
      if(crew) {
        const gate=World.gates[0];
        G.crew={id:crew,x:p.x+26,y:p.y+9,gate,state:'help',t:0,cd:.1,flip:false,moving:false,chompT:0};
        tumArrive('player');
      }
    },process.env.CREW||'');
    await page.waitForFunction(()=>Music.mode==='boss');
    const info=await page.evaluate(async()=>{
      const frames=[], populations=[], trace=[];
      const start=performance.now(), audioStart=Audio.t;
      let last=start;
      while(last-start<12000) {
        await new Promise(requestAnimationFrame);
        const now=performance.now();
        frames.push(now-last);last=now;
        if(Math.floor((last-start)/2000)>trace.length){
          populations.push(G.enemies.length);
          trace.push(Math.round(PERF.fps));
        }
      }
      frames.sort((a,b)=>a-b);
      return {audioSeconds:+(Audio.t-audioStart).toFixed(2),state:Audio.ctx.state,mode:Music.mode,
        fps:+(frames.length*1000/(last-start)).toFixed(2),trace,populations,
        wave:G.wave,boss:G.boss?.type,quality:Quality.mode,helper:G.crew?.id,rescue:!!G.tum,
        frameP95:+frames[Math.floor(frames.length*.95)].toFixed(2)};
    });
    console.log(process.argv[2]||'dist/index.html',info);
    if((process.env.CREW && (info.helper!==process.env.CREW || !info.rescue)) || errors.length || info.state!=='running' || info.audioSeconds<10 || info.mode!=='boss')
      throw Error('Expected an active boss mix. '+errors.join(', '));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
