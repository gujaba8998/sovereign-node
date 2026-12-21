// Scripted touch scenarios. Use SHOTS=1 for close-ups, REPLAY=1 for frame strips.
const {chromium}=require('playwright'), fs=require('node:fs'), path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME,args:['--mute-audio']});
  try{
    const page=await b.newPage({hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:2.5,locale:'th-TH'});
    const errors=[];page.on('pageerror',e=>{console.error(e);errors.push(String(e));});
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let n=27;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?autotest');
    await page.evaluate(async()=>{
      await document.fonts.ready;
      Audio.init(); Audio.setLevel(0);Music.setLevel(0);
      window.check=(ok,msg)=>{if(!ok)throw Error(msg);};
      check(IS_TOUCH&&Touch.on,'expected touch');
      check(!HELPERS.some(h=>h.id==='tum') && HELPERS.length===5,'roster');
      const sheet=CrewArt.sheet, ctx=sheet.getContext('2d');
      check(CrewArt.height<=sheet.height && sheet.width*sheet.height*4<3200000,'art budget');
      for(const [name,{w,h,row}] of Object.entries(CrewArt.strips)) for(let i=0;i<10;i++){
        const data=ctx.getImageData(i*w,row,w,h).data;
        check(data.some((n,j)=>j%4===3 && n>0),'empty '+name+' '+i);
      }
      window.draw=()=>{
        G.cam.trauma=G.cam.kx=G.cam.ky=0;
        G.cam.x=Math.round(anchor.x-VW/2);
        G.cam.y=Math.round(anchor.y-149);
        TXQ.length=0;render();window.labels=TXQ.slice();present();
        check(SX.globalAlpha===1,'alpha leak');
      };
      window.enemy=(type,x,y)=>{
        const e=spawnEnemy(type,{sx:x,sy:y,ex:x,ey:y},false);
        Object.assign(e,{entered:true,x,y,flip:true,t:0,stun:0});
        return e;
      };
    });
    const ids=['ped','jakk','piranya','chit','ek','tum'];
    for(const id of ids){
      const out=await page.evaluate(([id,shots,replay])=>{
        const [c,ctx]=mkCanvas(256,124), [sheet,g]=mkCanvas(256*6,124*6);
        let peak=0,photo,found=false;
        for(const mode of ['low','high']){
          Quality.mode=mode; found=false;
          G.start(0);G.startWave();G.wave=5;G.banners=[];G.toasts=[];G.spawnT=999;
          G.t=0;DayNight.tod=.88;Weather.k=Weather.target=0;
          const p=G.player; p.y+=42;p.cd=999;p.hp=50;p.maxhp=100;p.inv=0;
          const x=p.x,y=p.y;
          window.anchor={x:x+23,y};
          const n=G.nodes[0];n.hp=n.maxHp*.65;
          const foe=enemy('enforcer',x+87,y-5);
          const other=enemy('wraith',x+102,y+3);
          const gate=World.gates[0];
          if(id==='tum'){p.hp=19;foe.x=x+76;}
          else G.crew={id,x:x+(id==='ped'?-31:23),y:y+9,gate,state:'help',t:0,cd:.15,flip:false,moving:false,chompT:0};
          const pick={ped:8,jakk:10,piranya:6,chit:4,ek:4,tum:5}[id];
          for(let frame=0;frame<36;frame++){
            for(let j=0;j<4;j++){
              const dt=1/60;G.t+=dt; CrewFX.tick(dt);
              updateTum(dt);updateGifts(dt);updateCrew(dt);
              for(const e of G.enemies) { e.t+=dt;applyWeb(e,dt);ekTick(e,dt);if(e.flash>0)e.flash--; }
              for(const q of G.parts) updatePart(q,dt);
              G.parts=G.parts.filter(q=>q.life>0);
              for(const q of G.pops){q.y-=22*dt;q.life-=dt;}
              G.pops=G.pops.filter(q=>q.life>0);
              for(const r of G.rings) r.t+=dt;
              G.rings=G.rings.filter(r=>r.t<r.life);
              for(const f of G.flashes) f.life-=dt;
              G.flashes=G.flashes.filter(f=>f.life>0);
              peak=Math.max(peak,CrewFX.active.length);
              if(CrewFX.active.some(a=>a.id===id))found=true;
            }
            // Keep the centre clear for the captured art. Dialogue is tested below.
            G.crewTalk=G.tumTalk=null;G.toasts=[];G.banners=[];
            draw();
            if(mode==='high' && (shots||replay)){
              ctx.drawImage(SX.canvas,VW/2-128,81,256,124,0,0,256,124);
              TXQ.push(...labels);flushTX(ctx,128-VW/2,-81,1);
              if(frame===pick)photo=c.toDataURL();
              if(replay)g.drawImage(c,(frame%6)*256,Math.floor(frame/6)*124);
            }
          }
          check(found && peak<=CrewFX.limit,id+' signature missing');
          if(id==='ped') check(p.hp===58.5 && n.hp>n.maxHp*.65 && crewDmgMult()===1.25,'ped pulse');
          if(id==='jakk') check(foe.web>0 && other.web>0 && foe.spd===foe.spd0*.45,'web spread/slow');
          if(id==='piranya') check(p.hp>50 && foe.hp<foe.maxhp,'bite');
          if(id==='chit'){
            check(G.pShield?.hp===55 && p.hp===75 && foe.hp<foe.maxhp,'clink and cap');
            check(shieldAbsorb(21)===0 && G.pShield.hp===34,'shield');
            G.crew.t=8.05;updateCrew(.01);check(G.pint,'pint drop');
            Object.assign(G.pint,{x:p.x,y:p.y});updateChitFx(.01);
            check(G.beerT===45 && crewDmgMult()===1.2,'pint buff');
            G.dharmaT=1;check(crewDmgMult()===1.25,'no stacking');
          }
          if(id==='ek')check(foe.exposed>0 && ekDmgMult(foe)===1.35 && !other.exposed,'drill target');
          if(id==='tum'){
            check(G.tum?.rescue==='player' && G.tumCd>140 && foe.stun>0 && foe.hp<foe.maxhp,'rescue and laser');
            G.tum.t=3.01;updateTum(.01);check(G.gift?.kind==='pill','rescue gift');
            Object.assign(G.gift,{x:p.x,y:p.y});updateGifts(.01);check(p.hp===p.maxhp,'pill heal');
          }
          G.crewTalk=id==='tum'?null:{id,msg:CREW[id].lines[0],t:3};draw();
        }
        return {peak,photo,strip:replay?sheet.toDataURL():null};
      },[id,!!process.env.SHOTS,!!process.env.REPLAY]);
      for(const key of ['strip','photo'])if(out[key])fs.writeFileSync('dist/v28-'+id+'-'+key+'.png',Buffer.from(out[key].split(',')[1],'base64'));
      console.log(id,'Low & High OK, peak',out.peak);
    }
    await page.evaluate(()=>{
      G.start(0);G.startWave();G.banners=[];G.toasts=[];G.helpers=['ek'];G.wave=3;
      check(helperFor(3)==='ek' && !helperFor(4),'rotation');
      const p=G.player,n=G.nodes[0]; n.hp=1;
      G.crew={id:'ek',x:p.x+30,y:p.y,t:0,cd:0,gate:World.gates[0],chompT:0,state:'help'};
      const boss=enemy('quantum',p.x+96,p.y);
      updateCrew(.01);updateTum(.01);check(boss.exposed>0 && G.tum.rescue==='node','concurrent rescue');
      anchor.y=n.y+9;
      G.tum.t=3.2;updateTum(.01);check(G.gift?.kind==='hodl','node gift');
      Object.assign(G.gift,{x:p.x,y:p.y});updateGifts(.01);
      check(G.hodlT===15 && n.shield===n.maxShield,'node shield');
      G.crewTalk={id:'ek',msg:CREW.ek.lines[0],t:2};G.t=1;G.toasts=[];G.banners=[];draw();
    });
    if(process.env.SHOTS) await page.screenshot({path:'dist/v28-shield.png',scale:'css'});
    await page.evaluate(()=>{
      const p=G.player;
      for(let i=0;i<200;i++)CrewFX.emit('nova',p.x,p.y,.2);
      check(CrewFX.active.length===CrewFX.limit,'burst cap');
      CrewFX.tick(2);check(!CrewFX.active.length && CrewFX.pool.length===CrewFX.limit,'pool return');
      G.start(0);check(!G.ekBeams.length&&!CrewFX.active.length&&!G.pShield&&!G.hodlT,'clean reset');
      G.banners=[];G.toasts=[];openHelperCards();
      G.cards=['ped','jakk','piranya'].map(id=>({kind:'helper',id}));G.cardT=1;draw();
    });
    if(process.env.SHOTS)await page.screenshot({path:'dist/v28-cards.png',scale:'css'});
    await page.evaluate(()=>{
      pickHelperCard(G.cards[1]);
      check(G.helpers.length===1 && helperFor(3)==='jakk' && !G.cards,'beacon selection');
      G.start(1);G.startWave();G.banners=[];G.toasts=[];Quality.mode='low';
      const p=G.player;anchor.x=p.x;anchor.y=p.y;
      for(let j=0;j<96;j++) enemy('wraith',p.x+j%16*14-110,p.y+Math.floor(j/16)*18-52).web=2;
      draw();check(Visual.level===0,'low tier');
    });
    assert.deepEqual(errors,[]);console.log('Concurrent rescue, node shield, reset and beacon OK');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
