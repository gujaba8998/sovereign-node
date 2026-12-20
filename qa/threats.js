// Fire the real attacks from controlled starting states on a touch viewport.
// node qa/threats.js [html]  |  set SHOTS=1 to save representative boss frames.
const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ hasTouch:true, viewport:{width:915,height:412}, deviceScaleFactor:2.5, locale:'th-TH' });
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let s=24;
      Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href + '?autotest');
    const out=await page.evaluate(async snapshots=>{
      await document.fonts.ready;
      const check=(ok,msg)=>{ if (!ok) throw Error(msg); };
      Audio.init();
      for(const key of Object.keys(Audio)) if(typeof Audio[key]==='function') Audio[key]=()=>{};
      check(IS_TOUCH && Touch.on,'Touch input required');
      const populated=(image,size,cols,rows)=>{
        const ctx=image.getContext('2d');
        for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
          const rgba=ctx.getImageData(x*size,y*size,size,size).data;
          check(rgba.some((v,i)=>i%4===3 && v>0),'Blank frame '+[size,x,y]);
        }
      };
      populated(Threat.sheet,24,16,10);
      populated(ATLAS.radar,32,24,5);
      const shots={}, seen=new Set(), events=new Set(), tested=[];
      const [sheet,g]=mkCanvas(224,188);
      function make(type,stage=0) {
        G.start(stage); G.startWave(); G.spawnT=999; G.banners=[]; G.toasts=[];
        DayNight.tod=0.88; G.t=3;
        Weather.target=Weather.k=0; Weather.kind='clear';
        const p=G.player;
        p.y+=36; p.cd=999; p.hp=p.maxhp=1000;
        const x=p.x+100, y=p.y-15;
        const e=spawnEnemy(type,{sx:x,sy:y,ex:x,ey:y},type==='drone');
        Object.assign(e,{entered:true,x,y,flip:true,t:0,stun:0});
        G.cam.x=Math.round(p.x+50-VW/2); G.cam.y=Math.round(p.y-182);
        return e;
      }
      function frame(mode) {
        G.cam.trauma=G.cam.kx=G.cam.ky=0;
        Quality.mode=mode;
        TXQ.length=0; render(); present();
        check(SX.globalAlpha===1,'alpha leak');
      }
      for(const [type,state,frames,kind] of [
        ['printer','walk',23,'bill'],['printer','wind',10],['printer','print',10],
        ['cbdc','beam',8],['cbdc','dash',40],['cbdc','ring',29,'orb'],['cbdc','spiral',35,'orb'],['cbdc','spawn',8],
        ['ai','lattice',8],['ai','tele',9,'pred'],['ai','predict',22,'pred'],['ai','spawn',8],['ai','decoy',12],
        ['quantum','qring',34,'qbit'],['quantum','superpose',12,'qbit'],['quantum','entangle',26,'qbit'],['quantum','interfere',36,'qbit'],
        ['enforcer','wind',10],['liquidator','slam',10],['scam','rug',10],['drone','lock',17,'bolt'],
        ['hacker','hack',8],['wraith','attack',5]
      ]) {
        const e=make(type), p=G.player, key=type+'-'+state;
        Object.assign(e,{state,st:0.05,k:0,lockX:p.x,lockY:p.y-4});
        if(e.boss && type!=='printer') { e.hp=e.maxhp*0.25; e.phase=3; }
        if(type==='printer') { e.printT=e.slamT=100; e.sprayT=state==='walk'?0.04:100; }
        if(state==='lattice') {
          const x=p.x+25, y=p.y-4;
          e.lines=[0.1,0.86,1.95].map(a=>[x-300*Math.cos(a),y-300*Math.sin(a),x+300*Math.cos(a),y+300*Math.sin(a)]);
        }
        if(state==='superpose') e.ghost={x:p.x-20,y:p.y+10};
        if(['spiral','predict','entangle','interfere'].includes(state)) e.st=1;
        if(type==='hacker') { e.x=p.x+44; e.hackN=G.nodes[0]; e.blinkCd=4; }
        if(type==='wraith') { e.x=p.x+9; e.y=p.y; }
        if(type==='scam') e.pump=3;
        for(const mode of ['low','medium','high','auto']) frame(mode);
        if(snapshots) {
          g.drawImage(SCR,VW/2-112,38,224,188,0,0,224,188);
          shots[key+'-warn']=sheet.toDataURL();
        }
        let fired=0;
        for(let i=0;i<frames;i++) {
          G.update(1/60); G.hitstop=0;
          for(const b of G.proj) if(b.owner==='e') {
            check(b.kind in Threat.rows && b.heading>=0 && b.heading<16,'Missing projectile '+b.kind);
            seen.add(b.kind);
            if(b.kind===kind) fired++;
          }
          for(const r of G.rings) if(r.style) events.add(r.style);
        }
        if (kind) check(fired>0,key+' did not fire');
        if (state==='lattice' || state==='beam') check(G.beams.length>0,key+' no beam');
        if (state==='beam') check(p.hp<1000,'Beam missed the locked ground line');
        if (state==='wind') check(e.state==='slam','Slam did not fire');
        if (state==='print') check(G.enemies.some(minion=>minion.type==='wraith'),'No print');
        if (state==='spawn') check(G.enemies.length>1,'No reinforcement');
        if (state==='dash') check(e.state==='idle' && !e.dashing,'Dash did not finish');
        if (state==='decoy') check(G.enemies.some(d=>d.type==='aidecoy'),'Missing decoy');
        if (type==='hacker') check(e.hackN,'Hack interrupted');
        if (type==='wraith') check(e.atk>0,'No melee');
        for (const mode of ['low','medium','high','auto']) frame(mode);
        if (snapshots) {
          g.drawImage(SCR,VW/2-112,38,224,188,0,0,224,188);
          shots[key]=sheet.toDataURL();
        }
        tested.push(key);
      }
      for (const name of ['press','slam','storm','rug','warp','eye','grid']) check(events.has(name),'Missing '+name);
      for (let stage=0;stage<4;stage++) {
        const e=make('liquidator',stage);
        e.callT=0;
        for (let i=0;i<10;i++) G.update(1/60);
        check(G.hazards.some(h=>h.kind==='bolt'),'Missing weather hazards');
        frame('low'); frame('high');
        G.hazards.push({x:e.x,y:e.y,t:0,max:1,r:26,dmg:12});
        updateHazards(2); frame('low');
        check(G.rings.some(r=>r.style==='hack'),'Missing mine');
      }
      // Keep the player visible while cloth moves even when standing still.
      const [test,ctx]=mkCanvas(40,36);
      for (const moving of [false,true]) for(const flip of [false,true]) {
        const poses=new Set();
        for(let i=0;i<12;i++) {
          ctx.clearRect(0,0,40,36); drawMantle(ctx,20,30,0,i,moving,flip);
          poses.add(test.toDataURL());
          // Trace the coloured pixels, excluding the dark outline.
          const pixels=ctx.getImageData(0,0,40,36).data, cloth=new Set();
          for(let j=0;j<pixels.length;j+=4) if(pixels[j]>60) cloth.add(j/4);
          const todo=[cloth.values().next().value];
          check(cloth.size>20,'Blank cloth');
          while(todo.length) {
            const j=todo.pop();
            if(!cloth.delete(j)) continue;
            for(const offset of [-41,-40,-39,-1,1,39,40,41]) todo.push(j+offset);
          }
          check(!cloth.size,'Detached hem '+[moving,flip,i]);
        }
        check(poses.size>=10,'Missing cloth phases');
      }
      for(const type of ['printer','cbdc','ai','quantum']) {
        const e=make(type);
        finalForm(e);
        for(const phase of [1,2,3]) {
          e.phase=phase;
          for(let f=0;f<4;f++) {e.t=f/5; frame('low');}
        }
        killBoss(e); updateHelpers(2); frame('auto');
        check(G.rings.some(r=>r.style==='fall'),'No defeat effect');
      }
      return {tested,seen:[...seen],events:[...events],shots};
    },!!process.env.SHOTS);
    if(errors.length) throw Error(errors.join('\n'));
    for(const [key,value] of Object.entries(out.shots)) fs.writeFileSync('dist/'+key+'.png',Buffer.from(value.split(',')[1],'base64'));
    console.log('Touch OK',out.tested.length,'attacks',out.seen,out.events);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
