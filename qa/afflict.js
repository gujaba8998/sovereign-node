// Ice, shock and fire on hostiles, and the Cold Storage crystals: cause, duration, expiry, quality tiers, preview.
// CHROME=... NODE_PATH=... node qa/afflict.js [html]
const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ hasTouch: true, viewport:{width:915,height:412}, deviceScaleFactor:2.5, locale:'th-TH' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.goto(pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href + '?autotest');
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      const check = (ok,msg) => { if (!ok) throw Error(msg); };
      Audio.init();
      for (const key of Object.keys(Audio)) if (typeof Audio[key] === 'function') Audio[key] = () => {};
      const types = ['enforcer','wraith','drone','scam','hacker','wraith'];
      const setup = () => {
        G.start(0); G.startWave(); G.spawnT = 999; G.banners = []; G.toasts = []; DayNight.tod = 0.88;
        const p = G.player; p.sk.novaT = p.sk.boltT = 99;
        return types.map((type,i) => {
          const a = i*1.05, x = p.x+Math.cos(a)*48, y = p.y+Math.sin(a)*32;
          const e = spawnEnemy(type,{sx:x,sy:y,ex:x,ey:y},false);
          return Object.assign(e,{x,y,entered:true,hp:10000,maxhp:10000,kbRes:1});
        });
      };
      const step = n => { for (let i=0;i<n;i++) { G.update(1/60); G.hitstop = 0; } };
      const frame = () => {
        const p = G.player; G.cam.x = Math.round(p.x-VW/2); G.cam.y = Math.round(p.y-135);
        G.cam.trauma = G.cam.kx = G.cam.ky = 0; TXQ.length = 0; render(); present();
      };
      const sheet = document.createElement('canvas'); sheet.width = 720*2; sheet.height = 170*3*2;
      const g = sheet.getContext('2d'); g.imageSmoothingEnabled = false;
      const shot = (row,col) => { frame(); g.drawImage(SCR, VW/2-120, 50, 240, 170, col*480, row*340, 480, 340); };

      // Cold Storage Nova: same stun as before, frozen pose, crystals gone after their life.
      let foes = setup(); const p = G.player;
      p.skills.nova = 5; p.sk.novaT = 0; G.update(1/60); G.hitstop = 0; p.sk.novaT = 99;
      check(foes.every(e => Math.abs(e.stun-1.2) < 0.02 && Afflict.held(e) === 'ice'), 'Nova stun or cause changed: '+foes.map(e=>[e.type,e.stun]));
      step(5); shot(0,0); const held = foes[1].iceSpr; check(held, 'No frozen pose');
      step(18); shot(0,1); check(foes[1].iceSpr === held, 'Frozen body kept walking');
      stunEnemy(foes[1], 0.1, 'zap'); check(Afflict.held(foes[1]) === 'ice', 'A shorter stun replaced the ice');
      step(22); shot(0,2);
      step(12); check(!G.rings.some(r => r.style === 'nova'), 'Crystals outlived the ring');
      step(20); frame(); check(foes.every(e => !Afflict.held(e) && !e.iceSpr), 'Ice outlived the stun');

      foes = setup(); empBlast(G.player.x, G.player.y); step(1);
      check(foes.filter(e => Afflict.held(e) === 'zap').length >= 4, 'EMP not shown');
      const heavy = foes[0]; heavy.state = 'wind'; check(!Afflict.held(heavy), 'A live slam looks held'); heavy.state = 'walk';
      // Every solid stun breaks a wind-up; short jolts and the aura tick do not.
      for (const [name, dur, breaks] of [['emp',2.6,true],['nova',0.8,true],['baton',0.7,true],['bolt',0.3,false],['chain',0.15,false]]) {
        heavy.state = 'wind'; heavy.st = 1; heavy.stun = 0; stunEnemy(heavy, dur, 'zap');
        check((heavy.state === 'walk') === breaks, 'Stagger rule broken for '+name);
      }
      heavy.state = 'wind'; heavy.st = 0.1; heavy.stun = 0; let slammed = false;
      stunEnemy(heavy, 2.6, 'zap'); for (let i=0;i<60;i++) { step(1); slammed ||= heavy.state === 'slam'; }
      check(!slammed, 'Slam landed through an EMP'); check(tr('STAGGERED') !== 'STAGGERED' || LANG !== 'th', 'No Thai');
      foes = setup(); empBlast(G.player.x, G.player.y); step(1);
      step(5); shot(1,0); step(18); shot(1,1); step(22); shot(1,2);

      foes = setup(); foes.forEach(e => { e.burn = 9; e.burnD = 0; });
      step(6); shot(2,0); step(6); shot(2,1); step(6); shot(2,2);

      // One stamp per affliction at every tier, and no leaked alpha.
      const tiers = {};
      for (const mode of Quality.modes) {
        Quality.mode = mode; frame(); check(SX.globalAlpha === 1, 'Leaked alpha');
        let n = 0; const fake = { drawImage(){n++;}, fillRect(){} };
        Afflict.nova(fake,{x:0,y:0,max:90,t:0.4,life:0.8}); tiers[mode] = n;
        n = 0; foes[1].stun = 1; foes[1].stunFx = 'zap'; Afflict.draw(fake,foes[1],0,0,1); check(n === 2,'Stamp count '+n);
      }
      return { tiers, preview: sheet.toDataURL() };
    });
    if (errors.length) throw Error(errors.join('\n'));
    fs.writeFileSync('dist/afflict.png',Buffer.from(result.preview.split(',')[1],'base64'));
    console.log('Afflictions OK, crystals per tier', JSON.stringify(result.tiers));
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
