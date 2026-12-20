// Boot the real build on both input paths. Optional snapshots in dist/.
const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio'] });
  try {
    for (const touch of [true, false]) {
      const viewport = touch ? { width: 915, height: 412 } : { width: 1440, height: 810 };
      const page = await browser.newPage({ viewport, hasTouch: touch, deviceScaleFactor: touch ? 2.5 : 1, locale: touch ? 'th-TH' : 'en-US' });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const snap = async name => {
        if (process.env.SHOTS) await page.screenshot({path: 'dist/' + (touch ? 'phone-' : 'pc-') + name + '.png', scale: 'css'});
      };
      await page.goto(pathToFileURL(path.resolve('dist/index.html')).href + '?autotest');
      await page.waitForFunction(() => window.__sn && PERF.frames >= 2);
      await snap('title');
      const tap = async expression => {
        const [x,y] = await page.evaluate(s => {
          const b = s === 'stage' ? stageRect(0) : G.terminal ? termLayout()[s] : TITLE_BTN[s] || touchButtons().find(b => b.id === s);
          return [(OFFX + (b.x + (b.w || 0)/2) * SCALE) / EDPR(), (OFFY + (b.y + (b.h || 0)/2) * SCALE) / EDPR()];
        }, expression);
        if (touch) await page.touchscreen.tap(x,y); else await page.mouse.click(x,y);
      };
      await tap('fx'); await page.waitForFunction(() => Quality.mode === 'high');
      await page.reload(); await page.waitForFunction(() => window.__sn && Quality.mode === 'high');
      for (const mode of ['medium','low','auto']) {
        if (touch) await tap('fx'); else await page.keyboard.press('b');
        await page.waitForFunction(m => Quality.mode === m, mode);
      }
      assert(await page.evaluate(() => {
        Quality.tier = 2;
        for (let i = 0; i < 80; i++) Quality.sample(1/30);
        return Quality.tier === 2;
      }));
      await tap('start'); await page.waitForFunction(() => G.state === 'stages');
      await tap('stage'); await page.waitForFunction(() => G.state === 'play');
      await page.waitForTimeout(500); await snap('start');
      await page.evaluate(() => {
        for (let i = 0; i < 85; i++) Quality.sample(1/30);
        if (Quality.tier !== 0) throw Error('No backoff');
        for (let i = 0; i < 1100; i++) Quality.sample(1/60);
        if (Quality.tier !== 2) throw Error('No recovery');
      });
      if (touch) {
        await tap('term'); await page.waitForFunction(() => G.terminal);
        await tap('fx'); await page.waitForFunction(() => Quality.mode === 'high');
        await snap('shop');
        for (const m of ['medium','low','auto']) {
          await tap('fx'); await page.waitForFunction(v => Quality.mode === v, m);
        }
        await tap('close'); await page.waitForFunction(() => !G.terminal);
        const session = await page.context().newCDPSession(page);
        const dispatch = (type, x) => session.send('Input.dispatchTouchEvent', {type, touchPoints:x ? [{x,y:260,id:1}] : []});
        const pos = await page.evaluate(() => G.player.x);
        await dispatch('touchStart',135); await dispatch('touchMove',185);
        await page.waitForTimeout(260); await dispatch('touchEnd');
        assert(await page.evaluate(x => G.player.x > x + 3 && !Touch.joy,pos));
        await tap('melee'); await page.waitForFunction(() => G.player.meleeCd > 0);
        await tap('deploy');
      } else {
        await page.keyboard.press('Enter');
        const facings = await page.evaluate(() => {
          const p = G.player, set = new Set();
          for (let i = 0; i < 8; i++) {
            Input.wx = p.x + Math.cos(i * Math.PI / 4) * 50;
            Input.wy = p.y - 11 + Math.sin(i * Math.PI / 4) * 50;
            updatePlayer(p, 1/60);
            set.add(p.dir + ':' + p.flip);
          }
          return set.size;
        });
        assert.equal(facings,8);
      }
      await page.waitForFunction(() => G.wave === 1);
      await page.evaluate(() => {
        const { player: p } = G;
        for (const helmet of [0,1]) for (const armor of [0,1]) for (const moving of [true,false]) {
          Object.assign(p, { helmet, armor, moving });
          for (let i = 0; i < 8; i++) {
            p.dir = [2,3,0,3,2,4,1,4][i]; p.flip = i >= 3 && i <= 5;
            p.aim = i * Math.PI / 4;
            TXQ.length = 0; render(); present();
          }
        }
        if (Object.keys(Light.cone).length !== 2) throw Error('Flashlight cache');
      });
      // Behind the tallest prop the operator must be cut out (depth) and shown as an x-ray.
      assert(await page.evaluate(() => {
        G.start(3); G.banners = []; G.toasts = [];
        const pr = World.props.filter(q => q.spr && q.spr.h > 50).sort((a, b) => b.spr.h - a.spr.h)[0];
        Object.assign(G.player, { x: pr.x, y: pr.y - 14 });
        TXQ.length = 0; render(); present();
        return RENDER.occluders.length > 0;
      }));
      for (const stage of [1,2,3,0]) {
        await page.evaluate(i => {
          G.start(i); G.toasts = []; G.wave = i === 0 ? 3 : 9; G.startWave();
          G.banners = []; G.toasts = []; DayNight.tod = i === 0 ? 0.94 : 0.33;
          G.buddy = {x:G.player.x,y:G.player.y,t:0,cd:0};
          if (!i) Weather.target = Weather.k = 1;
          else Object.assign(G.player.skills,{bolt:3,orbs:3,aura:2});
        },stage);
        await page.waitForTimeout(stage ? 300 : 750);
        await snap('stage'+stage);
        await page.evaluate(() => {
          for (const mode of Quality.modes) {
            Quality.mode = mode;
            for (const weapon of WEAPON_ORDER) {
              G.player.weapon = weapon;
              TXQ.length = 0; render(); present();
            }
          }
          Quality.mode = 'auto'; G.player.weapon = 'pistol';
        });
      }
      if (touch) {
        // A tap may have entered fullscreen; Chromium refuses to resize a fullscreen window.
        await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
        await page.waitForFunction(() => !document.fullscreenElement);
        await page.setViewportSize({width:412,height:915}); await page.waitForFunction(() => Touch.portrait);
        await page.setViewportSize(viewport); await page.waitForFunction(() => !Touch.portrait);
      }
      assert.deepEqual(errors,[]);
      console.log(touch ? 'Touch OK' : 'Desktop OK');
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e => {console.error(e);process.exitCode=1;});
