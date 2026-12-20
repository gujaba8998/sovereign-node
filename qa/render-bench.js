// Paired synthetic workload: no frame pacing or real device thermal effects.
// CHROME=... NODE_PATH=... node qa/render-bench.js [html] [auto|low|medium|high] [weapon id]
const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ hasTouch: true, viewport: {width: 915, height: 412}, deviceScaleFactor: 2.5, locale: 'th-TH' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(mode => {
      localStorage.setItem('sovereign-node-quality', mode);
      window.requestAnimationFrame = () => 0;
      let seed = 22;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    }, process.argv[3] || 'auto');
    await page.goto(pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href + '?autotest');
    await page.evaluate(async () => { await document.fonts.ready; });
    for (const wave of [1, 18]) {
      const result = await page.evaluate(({ w, weapon }) => {
        // Keep the simulation reproducible despite WebAudio's clock and random noise.
        Audio.init();
        for (const key of Object.keys(Audio)) if (typeof Audio[key] === 'function') Audio[key] = () => {};
        let seed = 217, paintSeed = 239;
        const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
        const nextPaint = () => ((paintSeed = (Math.imul(paintSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
        Math.random = random;
        G.start(0); G.wave = w - 1; G.epoch = Math.floor((w - 1) / 3); G.startWave(); __autobot(true);
        Weather.kind = w === 1 ? 'clear' : 'storm'; Weather.target = Weather.k = w === 1 ? 0 : 1;
        if (w > 1) {
          Object.assign(G.player.skills, { orbs: 4, aura: 4, bolt: 4, nova: 3 });
          G.buddy = { x: G.player.x, y: G.player.y, t: 0, cd: 0 };
        }
        function step() {
          Math.random = random; __bot(); G.update(1/60); Input.pressed = {}; G.hitstop = 0;
        }
        for (let i = 0; i < (w === 1 ? 235 : 740); i++) step();
        // Start from the same wave state for all loadouts.
        const p = G.player;
        if (!WEAPON_ORDER.includes(weapon)) throw Error('Unknown weapon '+weapon);
        p.weapon = weapon; p.owned[weapon] = true;
        p.ammo[weapon] = playerMag(p,weapon); p.cd = p.reloading = 0;
        if (weapon === 'minigun') p.spin = 1;
        let shots = 0;
        const samples = [], sim = [], counts = [], levels = new Set();
        for (let i = 0; i < 150; i++) {
          const t0 = performance.now();
          const before = p.ammo[weapon];
          step();
          if (p.ammo[weapon] < before) shots++;
          const t1 = performance.now();
          Math.random = nextPaint; TXQ.length = 0; render(); present();
          const t2 = performance.now();
          if (i >= 30) {
            sim.push(t1 - t0); samples.push(t2 - t1); counts.push(G.enemies.length);
            levels.add(typeof Quality === 'undefined' ? 'v21' : Quality.level);
          }
        }
        function ms(a) {
          a.sort((a,b) => a-b);
          return [0.5,0.95].map(k => +a[Math.floor(k*a.length)].toFixed(2));
        }
        if (G.state !== 'play' || G.wave !== w) throw Error('Unexpected scenario');
        return {wave:w, weapon, shots, levels:[...levels], enemies:[Math.min(...counts), Math.max(...counts)], renderMedianP95:ms(samples), simMedianP95:ms(sim)};
      }, {w:wave, weapon:process.argv[4] || 'pistol'});
      console.log(JSON.stringify(result));
    }
    if (errors.length) throw Error(errors.join('\n'));
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
