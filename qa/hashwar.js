// Hashwar mode: mode switch (keyboard + touch), map resize, repair, link, capture, 51% attack,
// reorg, censorship, farm, statue, defeat rule and Thai coverage. Fails on any page error.
const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
const assert = require('node:assert/strict');
const url = pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href + '?autotest';
const phone = { hasTouch: true, isMobile: true, viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.5, locale: 'th-TH' };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio'] });
  const errors = [];
  const open = async opt => {
    const page = await browser.newPage(opt); page.setDefaultTimeout(8000);
    page.on('pageerror', e => { errors.push(e.message); console.error(e); });
    await page.goto(url); await page.waitForFunction(() => window.__sn && PERF.frames >= 2); return page;
  };
  const snap = async (page, s) => { if (process.env.SHOTS) await page.screenshot({ path: 'dist/v29-' + s + '.png' }); };
  try {
    // --- switching modes with real input, and back to an untouched classic map
    for (const touch of [false, true]) {
      const page = await open(touch ? phone : { viewport: { width: 960, height: 540 }, locale: 'en-US' });
      if (touch) await page.evaluate(() => { Touch.fsTried = true; }); // no fullscreen resize mid-test
      const press = async (key, rect) => {
        if (!touch) return page.keyboard.press(key);
        const [x, y] = await page.evaluate(r => { r = Function('return ' + r)(); return [(OFFX + (r.x + r.w / 2) * SCALE) / EDPR(), (OFFY + (r.y + r.h / 2) * SCALE) / EDPR()]; }, rect);
        await page.touchscreen.tap(x, y);
      };
      await press('Enter', 'TITLE_BTN.start'); await page.waitForFunction(() => G.state === 'stages');
      await press('h', 'HW.btn'); await page.waitForFunction(() => HW.want);
      await press('2', 'stageRect(1)'); await page.waitForFunction(() => G.state === 'play');
      assert.deepEqual(await page.evaluate(() => [HW.on, World.stage.id, HW.rigs.length]), [true, 'jp', 10]);
      await page.evaluate(() => { G.start(0); });
      assert.deepEqual(await page.evaluate(() => [HW.on, WORLD, OX, World.floor.width, World.flow.length, HW.rigs.length, G.nodes.length]), [true, 1152, 288, 1152, 72 * 72, 10, 5]);
      await page.waitForTimeout(400); await snap(page, touch ? 'touch' : 'desk');
      await page.evaluate(() => { HW.want = false; G.start(0); });
      assert.deepEqual(await page.evaluate(() => [HW.on, WORLD, OX, World.floor.width, World.gates[2].sy, World.PCLAMP.x1]), [false, 832, 128, 832, 850, 820]);
      await page.close();
    }
    // --- every country: reachable, linkable, uncluttered, own boss, own save slot
    const maps = await open({ viewport: { width: 960, height: 540 }, locale: 'th-TH' });
    const m = await maps.evaluate(() => {
      const real = G.update; G.update = () => {}; HW.want = true; Meta.d.hwWin = true; delete Meta.d.hwWins; Meta.d.sbest = {}; const bad = [], boss = [];
      for (let i = 0; i < 4; i++) {
        G.start(i); const id = World.stage.id, say = s => bad.push(id + ' ' + s), M = HW.map;
        // walkable tile right next to the spot, connected to the main node
        const near = (o, r) => { for (let y = o.y - r; y <= o.y + r; y += 8) for (let x = o.x - r; x <= o.x + r; x += 8) if (dist(x, y, o.x, o.y) < r && World.flow[Math.floor(y / TS) * MAP + Math.floor(x / TS)] < 1e9) return true; return false; };
        HW.rigs.forEach((r, k) => { if (!near(r, 24)) say('rig ' + k + ' unreachable'); if (!G.nodes.some(n => dist(n.x, n.y, r.x, r.y) < HW.RANGE)) say('rig ' + k + ' has no node'); });
        G.nodes.forEach((n, k) => { if (!near(n, 30)) say('node ' + k + ' unreachable'); if (!HW.rigs.some(r => dist(n.x, n.y, r.x, r.y) < HW.RANGE)) say('node ' + k + ' has no rig'); });
        M.farms.forEach(([x, y], k) => { if (!near({ x: x + OX, y }, 30)) say('farm ' + k + ' unreachable'); }); if (!near(World.shrine, 40)) say('statue unreachable');
        World.gates.forEach((g, k) => { if (!near({ x: g.ex, y: g.ey }, 30)) say('gate ' + k + ' unreachable'); });
        // nothing solid or roofed sits on a rig, plate or the statue
        for (const o of [...HW.rigs, ...G.nodes, World.shrine]) {
          for (const b of World.boxes) if (b !== o.pr && b !== o && b.type !== 'barrier' && b.type !== 'rack' && b.type !== 'terminal' && Math.abs(b.bx + b.bw / 2 - o.x) < b.bw / 2 + 12 && Math.abs(b.by + b.bh / 2 - o.y + 4) < b.bh / 2 + 8) say(b.type + ' crowds ' + Math.round(o.x - OX) + ',' + Math.round(o.y));
          for (const r of World.roofs) if (o.x > r.x - 14 && o.x < r.x + r.w + 14 && o.y > r.y - r.H - 4 && o.y - 20 < r.y + r.h) say('roof covers ' + Math.round(o.x - OX) + ',' + Math.round(o.y));
        }
        const S = World.shrine; for (const r of World.roofs) if (S.x + 44 > r.x && S.x - 44 < r.x + r.w && S.y > r.y - r.H && S.y - 128 < r.y + r.h) say('roof over the statue');
        boss.push(stageBossAt(World.stage, HW.FINAL)); G.wave = i + 3; if (i) winRun(); Meta.bank();
      }
      G.update = real; return { bad, boss, wins: Object.keys(HW.wins()).sort(), best: Meta.d.sbest };
    });
    assert.deepEqual(m, { bad: [], boss: ['cbdc', 'ai', 'cbdc', 'quantum'], wins: ['jp', 'sv', 'th', 'us'], best: { hw: 3, hw_jp: 4, hw_sv: 5, hw_us: 6 } }); await maps.close();
    // --- rules, stepped by hand
    const page = await open({ viewport: { width: 960, height: 540 }, locale: 'th-TH' });
    const r = await page.evaluate(() => {
      const out = {}, real = G.update; HW.want = true; G.start(0); G.update = () => {}; // freeze the page loop
      const step = (s, f) => { for (let i = 0; i < s * 60; i++) { G.player.hp = G.player.maxhp; if (f) f(); if (G.cards) pickCard(0); real(1 / 60); } };
      const calm = () => { G.interT = 30; };
      // every rig, node plate, farm spot and the statue can be reached from the start
      const free = (x, y) => { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (World.flow[(ty + b) * MAP + tx + a] < 1e9) return true; return false; };
      out.reach = [...HW.rigs, ...G.nodes, World.shrine, ...HW.map.farms.map(([x, y]) => ({ x: x + OX, y }))].every(o => free(o.x, o.y));
      out.linkable = HW.rigs.every(q => G.nodes.some(n => dist(n.x, n.y, q.x, q.y) < HW.RANGE));
      const put = o => { G.player.x = o.x; G.player.y = o.y + 14; };
      const a0 = HW.shareRaw(); put(HW.rigs[0]); step(3, calm); out.repair = [HW.rigs[0].state, HW.shareRaw() < a0, !!HW.rigs[0].link];
      put(HW.rigs[2]); step(3, calm); out.half = [HW.rigs[2].state, HW.rigs[2].link];
      const h0 = HW.ours(), n1 = G.nodes[1]; n1.state = 'alive'; syncNodeProps(); step(0.1, calm); out.linked = [HW.rigs[2].link === n1, HW.ours() > h0];
      // raiders capture a rig nobody defends
      G.startWave(); G.queue = []; G.enemies = []; put(G.nodes[0]); G.player.x += 400;
      const R = HW.rigs[0]; for (let i = 0; i < 6; i++) { const e = spawnEnemy('wraith', { sx: R.x + 60 + i * 4, sy: R.y + 40, ex: R.x + 60, ey: R.y + 40 }, false); e.entered = true; e.raid = true; e.hp = 1e6; }
      step(30, () => { G.spawnT = 9; G.player.x = 1100; G.player.y = 1100; G.player.inv = 1; Input.mb[0] = false; }); out.captured = R.state;
      // 51%: own recent blocks are orphaned, shop closes, nodes stay up, the run goes on
      G.enemies = []; G.queue = []; G.wave = 9; for (const q of HW.rigs) HW.setRig(q, 'foe'); HW.buildFlow();
      HW.enemyK = 0.55; HW.push({ own: true, v: 50 }); const old = { own: true, v: 50 }; HW.push(old); old.t = HW.time - 60; G.sats = 500;
      const quiet = () => { G.phase = 'inter'; G.interT = 30; };
      step(9, quiet); out.attack = [HW.atk, HW.censored(), HW.chain.some(b => b.orphan), old.own, G.sats < 500, G.state];
      step(60, quiet); out.survives = [G.state, aliveNodes().length];
      for (const q of HW.rigs) HW.setRig(q, 'ours'); HW.buildFlow(); G.nodes.forEach(n => { n.state = 'alive'; }); step(6, quiet); out.recovered = [HW.atk, HW.censored()];
      // repair drones: classic never offers them, the first Hashwar level-up always does
      const P = G.player, offers = () => { let n = 0; for (let i = 0; i < 40; i++) { G.pendingLv = 1; openLevelUp(); if (G.cards.some(c => c.id === 'mech')) n++; G.cards = null; } G.pendingLv = 0; Audio.setMuffle(false); return n; };
      HW.on = false; const inClassic = offers(); HW.on = true; HW.offered = false; P.skills = {}; G.pendingLv = 1; openLevelUp(); const first = G.cards.some(c => c.id === 'mech'); G.cards = null; G.pendingLv = 0;
      out.offer = [inClassic, first];
      const away = () => { quiet(); P.x = G.nodes[0].x; P.y = G.nodes[0].y + 40; }, Q = HW.rigs[9], foeAt = () => { G.enemies = []; const e = spawnEnemy('wraith', { sx: Q.x + 30, sy: Q.y, ex: Q.x + 30, ey: Q.y }, false); e.entered = true; e.hp = 1e6; e.stun = 99; };
      P.skills = { mech: 1 }; HW.setRig(Q, 'broken'); step(30, away); const solo = Q.state;
      HW.setRig(Q, 'foe'); step(10, away); const low = Q.state; P.skills.mech = 3; step(30, away); const back = Q.state;
      HW.setRig(Q, 'broken'); step(30, () => { away(); foeAt(); }); const blocked = Q.state; P.skills.mech = 5; P.evo.mech = true; step(20, () => { away(); foeAt(); });
      out.drones = [solo, low, back, blocked, Q.state, HW.drones.length]; P.x = Q.x; P.y = Q.y + 40; step(1, quiet); render(); P.skills = {}; P.evo = {}; HW.drones = []; G.enemies = [];
      // the farm holds the wave open, adds hashrate and falls to damage
      G.phase = 'wave'; G.queue = []; G.enemies = []; G.timers = []; const e0 = HW.theirs(); HW.spawnFarm(6); const F = HW.farm; out.farmHash = HW.theirs() > e0;
      const home = [F.x, F.y]; hurtEnemy(F, 50, 1, 0, 900, 'shotgun'); step(1); out.farmStill = home[0] === F.x && home[1] === F.y && G.phase === 'wave';
      hurtEnemy(F, 1e6, 1, 0, 0, 'rail'); step(2); out.farmDown = [HW.farm, HW.theirs() === e0];
      // the statue heals nodes and nothing can hurt it
      const M = G.nodes[0]; M.hp = 100; HW.shrineCd = 0; G.player.x = World.shrine.x; G.player.y = World.shrine.y + 14; step(0.2, quiet); out.verify = M.hp > 100;
      out.shrineShoot = World.pointBlocked(World.shrine.x, World.shrine.y - 3) === null;
      // lost only when the last node falls
      const live = G.nodes.slice(); live.slice(1).forEach(nodeDestroyed); out.oneLeft = G.state; nodeDestroyed(live[0]); out.noneLeft = G.state;
      // Thai text for every note
      setLang('th'); out.thai = [...Object.values(HW_FACTS), ...HW_FACTS_WAVE]
        .concat(['mech'].flatMap(k => [SKILLS[k].desc, ...SKILLS[k].next, EVOS[k].desc].flat()), 'DRONE NEEDS COVER').filter(s => !/[\u0E00-\u0E7F]/.test(tr(s)));
      G.update = real; return out;
    });
    console.log(JSON.stringify(r));
    assert.deepEqual(r, { reach: true, linkable: true, repair: ['ours', true, true], half: ['ours', null], linked: [true, true], captured: 'foe', attack: [true, true, true, true, true, 'play'], survives: ['play', 2], recovered: [false, false], offer: [0, true], drones: ['ours', 'foe', 'ours', 'broken', 'ours', 3],
      farmHash: true, farmStill: true, farmDown: [null, true], verify: true, shrineShoot: true, oneLeft: 'play', noneLeft: 'over', thai: [] });
    assert.deepEqual(errors, []); console.log('OK: hashwar');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
