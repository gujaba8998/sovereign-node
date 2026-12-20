// Real touch, keyboard and mouse paths. Each isolated context has its own saves.
const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
const assert = require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--mute-audio']});
  const url=pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?autotest';
  try {
    for(const [width,height,touch,locale] of [[844,390,true,'th-TH'],[568,320,true,'en-US'],[960,540,false,'en-US']]) {
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,locale,deviceScaleFactor:touch?2.5:1});
      page.setDefaultTimeout(7000);
      const errors=[];
      page.on('pageerror',e=>{errors.push(String(e));console.error(e);});
      await page.goto(url);
      await page.waitForFunction(()=>PERF.frames>=2);
      const snap=async name=>{
        if(process.env.SHOTS) await page.screenshot({path:'dist/menu-'+width+'-'+name+'.png',scale:'css'});
      };
      const point=(name,i)=>page.evaluate(([name,i])=>{
        const layout=G.terminal?termLayout():G.state==='vault'?vaultLayout():null;
        const r=G.state==='win'?WIN_BTN[name]:G.state==='over'?OVER_BTN[name]:
          name==='stage'?stageRect(i):name==='card'?cardRects()[i]:name==='zap'?zapBtn():
          name==='dismiss'?zapLayout().close:layout?(i===undefined||i===null?layout[name]:layout[name][i]):
          G.state==='play'?touchButtons().find(b=>b.id===name):TITLE_BTN[name];
        if (!r) throw Error('Missing control '+name);
        return [(OFFX+(r.x+(r.w||0)/2)*SCALE)/EDPR(),(OFFY+(r.y+(r.h||0)/2)*SCALE)/EDPR()];
      },[name,i]);
      const idle=()=>page.waitForFunction(()=>!Input.clicked&&!Object.keys(Input.pressed).length);
      const tap=async(name,i)=>{
        const xy=await point(name,i);
        if(touch) await page.touchscreen.tap(...xy);
        else await page.mouse.click(...xy);
        await idle();
      };
      const key=async value=>{await page.keyboard.press(value);await idle();};
      const value=fn=>page.evaluate(fn);
      await snap('title');
      await tap('outfit');await page.waitForFunction(()=>!!Outfit.draft);
      await snap('outfit');
      if(touch){
        const [x,y]=await value(()=>{const r=Outfit.controls.cancel;return [(OFFX+(r.x+r.w/2)*SCALE)/EDPR(),(OFFY+(r.y+r.h/2)*SCALE)/EDPR()];});
        await page.touchscreen.tap(x,y);
      }else await key('Escape');
      await page.waitForFunction(()=>!Outfit.draft);
      await tap('help'); await page.waitForFunction(()=>Deck.help); await snap('guide');
      await tap('back'); await page.waitForFunction(()=>!Deck.help);
      await tap('zap'); await page.waitForFunction(()=>!!G.zap);
      await tap('dismiss'); await page.waitForFunction(()=>!G.zap);
      await value(()=>{Meta.d.vault=900; Meta.save();});
      if(touch) await tap('vault'); else await key('v');
      await page.waitForFunction(()=>G.state==='vault');
      await tap('cells',1);
      assert.equal(await value(()=>Meta.d.vault),900);
      await snap('vault');
      if(touch) await tap('buy'); else await key('Space');
      assert.deepEqual(await value(()=>[Meta.d.vault,Meta.l('vital')]),[840,1]);
      await tap('close'); await page.waitForFunction(()=>G.state==='title');
      await page.reload(); await page.waitForFunction(()=>PERF.frames>=2);
      assert.deepEqual(await value(()=>[Meta.d.vault,Meta.l('vital')]),[840,1]);
      await tap('start'); await page.waitForFunction(()=>G.state==='stages'); await snap('map');
      await tap('stage',0); await page.waitForFunction(()=>G.state==='play');
      assert.equal(await value(()=>G.player.maxhp),112);
      await value(()=>{G.interT=25;G.banners=[];G.toasts=[];G.sats=50;});
      await snap('break');
      if(touch) await tap('term'); else await key('Tab');
      await page.waitForFunction(()=>G.terminal);
      const paused=await value(()=>G.interT);
      await tap('buy');
      assert.equal(await value(()=>G.sats),50);
      await snap('locked');
      await value(()=>{G.sats=900;});
      if(touch) {
        const [x,y]=await point('buy'), session=await page.context().newCDPSession(page);
        const send=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points});
        const first={x,y,id:1};
        await send('touchStart',[first]);
        await send('touchMove',[{...first,x:x-48}]);
        await send('touchEnd',[]);
        await send('touchStart',[first]); await send('touchCancel',[]);
        await send('touchStart',[first,{x:x-25,y,id:2}]); await send('touchEnd',[]);
        await page.waitForTimeout(90);
        assert.equal(await value(()=>G.sats),900,'drag, cancel and multi-touch must never spend');
      }
      await tap('cells',0); await snap('shop');
      await tap('buy'); await tap('buy');
      assert.deepEqual(await value(()=>[G.sats,G.player.weapon,G.player.owned.smg]),[750,'smg',true]);
      if(touch) await tap('tabs',1); else await key('d');
      await tap('cells',3); await snap('gear');
      await tap('buy');
      assert.deepEqual(await value(()=>[G.sats,G.player.helmet]),[630,1]);
      if(touch) await tap('tabs',2); else await key('3');
      await tap('cells',0); await tap('buy');
      assert.deepEqual(await value(()=>[G.sats,G.upg.asic,Store.item.cost()]),[540,1,131]);
      assert.equal(await value(()=>G.interT),paused);
      await snap('upgrades');
      if(touch) await tap('deploy'); else await key('Enter');
      await page.waitForFunction(()=>G.phase==='wave'&&!G.terminal);
      await value(()=>{G.banners=[];G.toasts=[];G.player.hp=67;G.player.emp=3;});
      await snap('hud');
      await value(()=>{G.pendingLv=1;openLevelUp();});
      await page.waitForFunction(()=>G.cards && G.cardT>0.4);await snap('cards');
      await tap('card',0);await page.waitForFunction(()=>!G.cards);
      assert.deepEqual(await value(()=>[0,1,2,3,4,6,7,18,19].map(w=>HUD.nextHalving(w))),[4,4,4,4,7,7,10,19,22]);
      assert(await value(()=>{
        TXQ.length=0;
        textTH(SX,'จุดหลบภัย',VW/2-98,VH-18,C.CY,'l',1,C.K);
        HUD.nodes(SX,G.t);
        const clear=!TXQ.some(t=>t.s==='จุดหลบภัย');
        TXQ.length=0;return clear;
      }));
      const coverage=await value(()=>{
        G.start(0); G.sats=50000; G.player.hp-=60; G.nodes[0].hp-=50;
        Store.open();
        let count=0, maxRows=0;
        for(let group=0;group<3;group++) for(let i=0;i<6;i++) {
          Store.category=group; Store.slot=i;
          const it=Store.item, L=termLayout();
          maxRows=Math.max(maxRows,Deck.wrap(it.desc,10,L.detail-18).length);
          const st=Store.status(it,false);
          if(st.blocked) throw Error('Unavailable '+it.id);
          TXQ.length=0; render(); present();
          const before=G.sats;
          Store.purchase(false);
          if(G.sats!==before-st.price) throw Error('Charge mismatch '+it.id);
          for(let j=0;j<8;j++) Store.purchase(false);
          const end=G.sats;
          Store.purchase(false);
          if(G.sats!==end || !Store.status(it,false).blocked) throw Error('Cap '+it.id);
          count++;
        }
        if (new Set(Store.groups.flat()).size!==SHOP.length) throw Error('Missing SKU');
        for (const L of [termLayout(),vaultLayout()]) {
          const controls=L===termLayout()?[L.buy,L.close,L.deploy,L.fx,...L.tabs,...L.cells]:[L.buy,L.close,...L.cells];
          for(const r of controls) {
            if (r.x<0 || r.y<0 || r.x+r.w>VW || r.y+r.h>VH || r.h<28) throw Error('Bounds');
            for(const o of controls) if (r!==o && o.x<r.x+r.w && r.x<o.x+o.w && o.y<r.y+r.h && r.y<o.y+o.h) throw Error('Overlap');
          }
        }
        G.terminal=false; G.wave=20; G.startWave(); G.banners=[];G.toasts=[];
        const e=spawnEnemy('quantum',{sx:515,sy:370,ex:515,ey:370},false);
        Object.assign(e,{entered:true,phase:3,crack:30,hp:e.maxhp*0.37});
        G.boss=e;
        G.nodes.forEach((n,i)=>{n.state=i===2?'dead':'alive';});
        G.player.skills={nova:3,bolt:3,orbs:4,aura:2};
        G.player.reloading=G.player.reloadMax=1;
        TXQ.length=0;render();present();
        return {count,maxRows};
      });
      assert.equal(coverage.count,18);
      assert(coverage.maxRows<=4);
      await snap('boss');
      await value(()=>{winRun();G.winT=2;G.banners=[];G.toasts=[];});
      await snap('win');
      await tap('end');await page.waitForFunction(()=>G.state==='over');
      await value(()=>{G.overT=2;}); await page.waitForTimeout(100);await snap('results');
      await tap('start'); await page.waitForFunction(()=>G.state==='stages');
      assert.deepEqual(errors,[]);
      console.log(width,locale,'OK',coverage);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
