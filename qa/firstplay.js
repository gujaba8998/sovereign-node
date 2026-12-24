// What a new phone player meets first: fullscreen on rotation, the rotate screen, helper
// dialogue against the minimap, the shop guns behind New York blocks, and khlong contrast.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, locale: 'th-TH' });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const cdp = await page.context().newCDPSession(page);
    const rotate = (land) => cdp.send('Emulation.setDeviceMetricsOverride', {
      width: land ? 915 : 412, height: land ? 412 : 915, deviceScaleFactor: 2, mobile: true,
      screenWidth: land ? 915 : 412, screenHeight: land ? 412 : 915,
      screenOrientation: land ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } });
    await page.addInitScript(() => {
      const real = Element.prototype.requestFullscreen; window.fsLog = [];
      Element.prototype.requestFullscreen = function (o) {
        const during = window.event && window.event.type, r = real.call(this, o);
        r.then(() => fsLog.push(during + ':ok'), e => fsLog.push(during + ':' + e.message)); return r;
      };
    });
    await rotate(false);
    await page.goto(pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href + '?autotest');
    // page.evaluate() counts as a user gesture in Playwright, so look through raw CDP until the check is done.
    const peek = async expression => (await cdp.send('Runtime.evaluate', { expression, userGesture: false, returnByValue: true })).result.value;
    const until = async s => { for (let i = 0; i < 100; i++) { if (await peek(s)) return; await new Promise(r => setTimeout(r, 100)); } throw Error('timeout: ' + s); };
    await until('!!window.__sn && Touch.portrait && PERF.frames > 1');

    // 1. Rotating asks for fullscreen with no tap, inside the orientation event. Chrome checks twice:
    // the renderer lets the event through, then the browser process wants a physical rotation in the
    // last second. Emulation cannot fake the second, so the expected answer here is "not granted"
    // ("Permissions check failed" would mean we asked at the wrong moment). Real phones pass both.
    assert.equal(await peek('navigator.userActivation.hasBeenActive'), false);
    await rotate(true);
    await until('fsLog.length > 0 && !Touch.portrait');
    const asked = await peek('fsLog[0]');
    assert(['change:not granted', 'change:ok'].includes(asked), asked);
    // Whatever the browser said, the first tap gets there.
    await page.touchscreen.tap(300, 390);
    await until('!!document.fullscreenElement');
    console.log('OK: rotation asks for fullscreen (' + asked + '), first tap enters');

    // 2. Leaving on purpose is respected; a refused request is retried by the next tap.
    await page.evaluate(() => document.exitFullscreen());
    await page.waitForFunction(() => !document.fullscreenElement);
    await page.touchscreen.tap(300, 390); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => !!document.fullscreenElement), false);
    await page.evaluate(async () => {
      const d = document.documentElement, real = d.requestFullscreen; Touch.fsTried = false;
      d.requestFullscreen = () => Promise.reject(new Error('refused')); autoFullscreen(); await 0; await 0;
      d.requestFullscreen = real; if (Touch.fsTried) throw Error('a refusal used up the attempt');
    });
    await page.touchscreen.tap(300, 390);
    await page.waitForFunction(() => document.fullscreenElement);
    console.log('OK: exit respected, refusal retried on tap');

    // 3. A tap on the rotate screen enters fullscreen and never reaches the hidden menu.
    await page.evaluate(() => document.exitFullscreen());
    await page.waitForFunction(() => !document.fullscreenElement);
    await rotate(false); await page.waitForFunction(() => Touch.portrait);
    if (process.env.SHOTS) await page.screenshot({ path: 'dist/firstplay-rotate.png' });
    await page.evaluate(() => { Touch.fsTried = false; Input.clicked = false; });
    await page.touchscreen.tap(200, 500);
    await page.waitForFunction(() => document.fullscreenElement);
    assert.equal(await page.evaluate(() => Input.clicked), false);
    console.log('OK: tap on the rotate screen');
    await rotate(true); await page.waitForFunction(() => !Touch.portrait);

    const res = await page.evaluate(() => {
      window.requestAnimationFrame = () => 0; // drive the rest by hand
      const fail = [], check = (ok, s) => { if (!ok) fail.push(s); };
      // 4. Helper dialogue stays clear of the minimap in both modes.
      for (const hw of [false, true]) {
        HW.want = hw; G.start(0); G.banners = []; G.toasts = [];
        G.tumTalk = { msg: 'HODL THE LINE!', t: 3 }; G.crewTalk = { id: 'ped', msg: CREW.ped.lines[0], t: 3 };
        const real = HUD.frame, boxes = []; HUD.frame = function (g, x, y, w, h, c) { boxes.push([x, y, w, h]); return real.apply(this, arguments); };
        TXQ.length = 0; render(); HUD.frame = real;
        const map = boxes.find(b => b[0] === 5 && b[1] === 75 && b[2] === 64), talk = boxes.filter(b => b[0] === 5 && b[2] > 140 && b[1] > 60);
        check(map && talk.length === 2, 'panels missing hw=' + hw);
        for (const b of talk) check(b[1] >= map[1] + map[3] && b[1] + b[3] <= VH - 21, 'dialogue covers minimap or hostiles hw=' + hw);
      }
      // 5. HODL drone and sentry choose the clear target over a closer one behind a block.
      HW.want = false; G.start(3);
      const b = World.terrain.rects.find(b => b.z === Terrain.BLOCK && b.bh <= 64 && b.bw >= 32), x = b.bx + 16, y = b.by - 16;
      const foe = (x, y) => ({ x, y, z: 0, r: 6, type: 'wraith', entered: true });
      const hidden = foe(x, b.by + b.bh + 14), far = foe(x + 118, y), p = G.player;
      Object.assign(p, { x, y }); G.turrets = []; G.phase = 'wave';
      const shots = (list, frames) => { G.enemies = list; G.proj = []; for (let i = 0; i < frames; i++) updateHelpers(1 / 60); return G.proj; };
      G.buddy = { x, y, t: 0, cd: 0 };
      check(shots([hidden], 300).length === 0, 'drone fires into a building');
      const s = shots([hidden, far], 300);
      check(s.length >= 7, 'drone too slow beside a wall: ' + s.length);
      check(s.every(k => k.vx > 0 && Math.abs(k.vy) < k.vx && !World.terrain.solid(k.px, k.py)), 'drone aim or muzzle in wall');
      G.buddy = null; G.turrets = [{ x, y, cd: 0, flash: 0, aim: 0 }];
      check(shots([hidden], 60).length === 0, 'turret fires into a building');
      check(shots([hidden, far], 60).length > 0, 'turret idle with a clear target');
      G.enemies = []; G.turrets = [];
      // 6. Bangkok: open ground against khlong, average colour of the baked floor.
      const gap = [];
      for (const hw of [false, true]) {
        HW.want = hw; G.start(0);
        const T = World.terrain, g = World.floor.getContext('2d'), sum = [[0, 0, 0, 0], [0, 0, 0, 0]];
        const off = World.floor.height - T.size; // floor canvas may carry a top pad
        for (let j = 4; j < T.n; j++) for (let i = 0; i < T.n; i++) {
          const z = T.cells[j * T.n + i]; if (z !== 0 && z !== Terrain.WATER) continue;
          const d = g.getImageData(i * 16, j * 16 + off, 16, 16).data, q = sum[z === 0 ? 0 : 1];
          for (let k = 0; k < d.length; k += 4) { q[0] += d[k]; q[1] += d[k + 1]; q[2] += d[k + 2]; q[3]++; }
        }
        const [a, c] = sum.map(q => q.slice(0, 3).map(v => v / q[3]));
        gap.push(Math.round(Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])));
      }
      return { fail, gap };
    });
    console.log('ground/khlong colour distance', res.gap.join(' / '));
    assert(res.gap.every(v => v >= 60), 'Thai ground too close to water');
    assert.deepEqual(res.fail, []); assert.deepEqual(errors, []);
    console.log('OK: dialogue, shop guns, khlong contrast');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
