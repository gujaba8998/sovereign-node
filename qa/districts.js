// Exercise actual controls and the same atlas and light passes used in play.
const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
const fs = require('fs');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio'] });
  const url = pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href + '?autotest';
  const phone = {hasTouch:true, viewport:{width:915,height:412}, deviceScaleFactor:2.5, locale:'th-TH'};
  const errors = [];
  const ready = async page => {
    page.on('pageerror', e => { errors.push(e.message); console.error(e); });
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready.then(()=>true));
  };
  try {
    for (const touch of [true,false]) {
      const page = await browser.newPage(touch ? phone : {viewport:{width:960,height:540},locale:'en-US'});
      page.setDefaultTimeout(6000);
      await ready(page);
      const snap = async s => {
        if (process.env.SHOTS) await page.screenshot({path:'dist/v25-'+(touch?'th':'en')+s+'.png',scale:'css'});
      };
      const tap = async (name,c) => {
        const [x,y] = await page.evaluate(([s,i]) => {
          const b = typeof s === 'number' ? Outfit.cell(s,i) : Outfit.controls[s] || TITLE_BTN[s];
          return [(OFFX+(b.x+b.w/2)*SCALE)/EDPR(), (OFFY+(b.y+b.h/2)*SCALE)/EDPR()];
        },[name,c]);
        await page.touchscreen.tap(x,y);
      };
      const key = async k => {
        await page.keyboard.press(k);
        await page.waitForFunction(()=>Object.keys(Input.pressed).length===0);
      };
      const open = async () => {
        if (touch) await tap('outfit'); else await key('c');
        await page.waitForFunction(()=>!!Outfit.draft);
      };
      await page.waitForFunction(()=>PERF.frames>=2);
      await snap('title');
      const original = await page.evaluate(()=>ATLAS.player[0][3].run[2].c.toDataURL());
      await open();
      if (touch) { await tap(0,4); await tap('rotate'); }
      else { await key('ArrowRight'); await key('r'); }
      await page.waitForFunction(()=>Outfit.turn===1 && Outfit.draft.head>0);
      if (touch) await tap('cancel'); else await key('Escape');
      await page.waitForFunction(()=>!Outfit.draft);
      assert.equal(await page.evaluate(()=>ATLAS.player[0][3].run[2].c.toDataURL()),original);
      const meta = await page.evaluate(()=>localStorage.getItem('sovereign-node-meta-v1'));
      await open();
      for (const [i,col] of [1,1,2,1].entries()) {
        if (touch) await tap(i,col);
        else {
          if (i) await key('ArrowDown');
          for (let j=0;j<col;j++) { await key('ArrowRight'); await page.waitForFunction(([r,n])=>Outfit.draft[Outfit.rows[r]]===n,[i,j+1]); }
        }
        await page.waitForFunction(([r,n])=>Outfit.draft[Outfit.rows[r]]===n,[i,col]);
      }
      await snap('outfit');
      if (touch) await tap('apply'); else await key('Enter');
      await page.waitForFunction(()=>!Outfit.draft);
      assert.equal(await page.evaluate(()=>localStorage.getItem('sovereign-node-meta-v1')),meta);
      const changed = await page.evaluate(()=>ATLAS.player[0][3].run[2].c.toDataURL());
      assert.notEqual(changed,original);
      await page.reload(); await page.waitForFunction(()=>PERF.frames>=2);
      assert.deepEqual(await page.evaluate(()=>Outfit.saved),{head:1,suit:1,cape:2,eyes:1});
      assert.equal(await page.evaluate(()=>ATLAS.player[0][3].run[2].c.toDataURL()),changed);
      assert.equal(await page.evaluate(()=>new Set(Object.values(ATLAS.player).map(set=>set[0].idle[1].c.toDataURL())).size),4);
      if (touch) {
        await open(); await tap('reset'); await page.waitForFunction(()=>Outfit.draft.head===0);
        await tap('apply'); await page.waitForFunction(()=>!Outfit.draft);
        assert.equal(await page.evaluate(()=>ATLAS.player[0][3].run[2].c.toDataURL()),original);
      }
      await page.evaluate(()=>localStorage.setItem(Outfit.key,'{'));
      await page.reload(); await page.waitForFunction(()=>PERF.frames>=2);
      assert.deepEqual(await page.evaluate(()=>Outfit.saved),{head:0,suit:0,cape:0,eyes:0});
      await page.close();
      console.log(touch?'touch TH OK':'keyboard EN OK');
    }
    const page = await browser.newPage(phone);
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let seed=25;
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    });
    await ready(page);
    await page.evaluate(()=>{
      Audio.init();
      for (const key of Object.keys(Audio)) if (typeof Audio[key]==='function') Audio[key]=()=>{};
      Quality.mode='auto';
    });
    const combinations = await page.evaluate(()=>{
      const frames = new Set();
      for (let head=0;head<5;head++) for (let suit=0;suit<5;suit++)
        for(let cape=0;cape<5;cape++) for(let eyes=0;eyes<5;eyes++) {
          frames.add(paintPlayer(3,0,false,0,0,{head,suit,cape,eyes}).d.join(','));
        }
      return frames.size;
    });
    assert.equal(combinations,625);
    console.log('Distinct operator combinations',combinations);
    const samples = new Set();
    for(let i=0;i<4;i++) {
      const stats = await page.evaluate(stage=>{
        Outfit.saved = Outfit.validate([
          {},{head:1,suit:1,cape:2,eyes:1},{head:3,suit:4,cape:1,eyes:4},{head:2,suit:3,cape:3,eyes:3}
        ][stage]);
        bakePlayer();
        G.start(stage); G.wave=1; G.phase='wave'; G.banners=[]; G.toasts=[];
        G.cam.x=Math.round(G.player.x-VW/2); G.cam.y=222;
        G.cam.kx=G.cam.ky=G.cam.trauma=0;
        G.t=18; G.player.dir=3; G.player.aim=0.36;
        return [World.stage.id,World.boxes.length,World.props.length,District.lights.length,World.gates.length];
      },i);
      assert.equal(stats[0],['th','jp','sv','us'][i]); assert.equal(stats[4],7);
      assert(stats[3]>8);
      for(const [label,tod] of [['dawn',0.27],['day',0.5],['dusk',0.735],['night',0],['storm',0.95]]) {
        const frame=await page.evaluate(({label,tod})=>{
          DayNight.tod=tod;
          const storm=label==='storm';
          Weather.kind=storm?'storm':'clear'; Weather.k=Weather.target=storm?1:0;
          for(let j=0;j<3;j++){ G.t+=1/30; TXQ.length=0; render(); present(); }
          if (Math.abs(DAYLIFT-DayNight.day()*(1-Weather.k*0.45))>0.01) throw Error('Late daylight');
          return DISP.toDataURL().split(',')[1];
        },{label,tod});
        samples.add(frame);
        if(process.env.SHOTS) fs.writeFileSync('dist/v25-'+i+'-'+label+'.png',Buffer.from(frame,'base64'));
      }
      await page.evaluate(()=>{
        for (const mode of ['low','medium','high']) {
          Quality.mode=mode;
          for (const [x,y] of [[0,355],[WORLD-VW,WORLD-VH],[0,0]]) {
            G.cam.x=x; G.cam.y=y;
            for(const kind of ['drizzle','rain','storm']) {
              Weather.kind=kind; Weather.k=Weather.target=WEATHER[kind].k;
              DayNight.tod=0.27;
              TXQ.length=0; render(); present();
            }
          }
        }
        Quality.mode='auto';
      });
      console.log('district OK',stats);
    }
    assert.equal(samples.size,20);
    await page.close();
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
