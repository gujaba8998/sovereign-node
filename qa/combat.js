// Fire every weapon with touch auto-aim, then capture actual game frames at flight and contact.
// CHROME=... NODE_PATH=... node qa/combat.js [html]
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
    await page.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
      let seed = 23;
      Math.random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
    });
    await page.goto(pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href + '?autotest');
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      const check = (ok,msg) => { if (!ok) throw Error(msg); };
      check(Touch.on && IS_TOUCH, 'Touch required');
      Audio.init();
      for (const key of Object.keys(Audio)) if (typeof Audio[key] === 'function') Audio[key] = () => {};
      const sheet = document.createElement('canvas');
      sheet.width = 948; sheet.height = 48 + WEAPON_ORDER.length*200;
      const g = sheet.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#090e1b'; g.fillRect(0,0,sheet.width,sheet.height);
      g.fillStyle = '#acc0e6'; g.font = 'bold 16px monospace';
      g.fillText('SOVEREIGN NODE   /   V23',18,30);
      g.fillText('FIRE',300,30); g.fillText('CONTACT',708,30);
      const flight = {pistol:9,smg:13,shotgun:6,rail:2,launcher:18,flamer:12,minigun:10};
      const shots = [];
      function frame(p) {
        G.cam.x = Math.round(p.x-VW/2+45); G.cam.y = Math.round(p.y-135);
        G.cam.trauma = G.cam.kx = G.cam.ky = 0;
        TXQ.length = 0; render(); present();
      }
      for (const id of WEAPON_ORDER) {
        G.start(0); G.startWave(); G.spawnT = 999;
        G.banners = []; G.toasts = []; DayNight.tod = 0.88;
        check(!Combat.hits.some(h => h.life>0), 'Stale impacts after restart');
        const p = G.player;
        p.weapon = id; p.owned[id] = true; p.wl[id] = 1;
        p.ammo[id] = playerMag(p,id); p.spin = 1;
        function target(x,y) {
          const e = spawnEnemy('enforcer',{sx:x,sy:y,ex:x,ey:y},false);
          Object.assign(e,{x,y,entered:true,hp:10000,maxhp:10000,stun:30,kbRes:1});
          return e;
        }
        const e = target(p.x + (id === 'flamer' ? 64 : id === 'shotgun' ? 87 : 112),p.y);
        if (id === 'smg') target(e.x+33,e.y-17);
        const row = 48 + shots.length*200;
        g.fillStyle = GUN_ART[id].hot;
        g.fillRect(14,row,4,192);
        g.font = 'bold 20px monospace'; g.fillText(WEAPONS[id].name,32,row+102);
        let first = 0, chain = false, captured = false;
        for (let i = 1; i <= 60; i++) {
          G.update(1/60); G.hitstop = 0;
          if (!first && Combat.hits.some(h=>h.id===id && h.life>0)) first = i;
          if (G.arcs.some(a=>a.violet)) chain = true;
          if (i === flight[id]) {
            captured = true; frame(p);
            g.drawImage(SCR, Math.round(p.x-G.cam.x)-24, 90, 154, 64, 228,row,462,192);
          }
          if (first && i === first + (id === 'launcher' ? 7 : id === 'minigun' ? 2 : 4)) {
            frame(p);
            g.drawImage(SCR, Math.round(e.x-G.cam.x)-40, 90, 80, 64, 696,row,240,192);
            break;
          }
        }
        check(captured && first && e.hp < e.maxhp && p.lastShot === id, 'No damage or impact: '+id+' '+[first,e.hp,p.lastShot,p.aim]);
        if (id==='smg') check(chain, 'Missing chain');
        if (id==='flamer') check(e.burn > 0, 'Missing burn');
        shots.push([id,first,e.maxhp-e.hp]);
      }
      const p = G.player;
      Object.assign(p.skills,{nova:4,aura:4,orbs:4,bolt:4});
      Object.assign(p.evo,{aura:true,orbs:true});
      p.sk.novaT = 0; G.update(1/60); empBlast(p.x+100,p.y);
      for (let i = 0; i < 6; i++) G.update(1/60);
      for (const style of ['emp','nova']) check(G.rings.some(r=>r.style===style),style);
      for (let i=0; i<100; i++) Combat.hit('pistol',p.x+i,p.y);
      check(Combat.hits.length===24, 'Impact pool grew');
      for (const mode of Quality.modes) {
        Quality.mode = mode;
        frame(p);
        check(SX.globalAlpha === 1, 'Leaked alpha');
        let drawn = 0;
        Combat.impacts({drawImage(){drawn++;}},G.cam.x,G.cam.y);
        check(drawn === [5,12,19][Quality.level], 'Unexpected hit budget at '+mode);
      }
      Combat.update(1);
      check(!Combat.hits.some(h=>h.life>0), 'Impacts did not expire');
      return {shots,sprites:Combat.count,preview:sheet.toDataURL()};
    });
    if (errors.length) throw Error(errors.join('\n'));
    fs.writeFileSync('dist/arsenal.png',Buffer.from(result.preview.split(',')[1],'base64'));
    console.log('Touch auto-aim [weapon, impact frame, damage]',result.shots,'sprites',result.sprites);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
