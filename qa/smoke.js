// Headless smoke test: boots dist/index.html?autotest, starts a run with the
// built-in aimbot (god-mode) and reports wave reached, FPS-ish stats and JS errors.
// Usage: node build.js && NODE_PATH=$(npm root -g) node qa/smoke.js [seconds=60] [stage=0] [helper]
// Exit code 1 if any page error was thrown.
const { chromium } = require('playwright');
const path = require('path');
const secs = +(process.argv[2] || 60), stage = +(process.argv[3] || 0), helper = process.argv[4];
const url = 'file://' + path.resolve(__dirname, '../dist/index.html') + '?autotest' + (helper ? '&helper=' + helper : '');
(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => window.__sn && window.__autobot, null, { timeout: 60000 });
  await page.evaluate(s => { __sn.G.start(s); __autobot(true); }, stage);
  const t0 = Date.now();
  while (Date.now() - t0 < secs * 1000) {
    await page.waitForTimeout(5000);
    const s = await page.evaluate(() => {
      const G = __sn.G;
      if (G.state === 'play' && G.phase === 'inter') G.startWave(); // skip the break between waves
      return { state: G.state, phase: G.phase, wave: G.wave, enemies: G.enemies.length, hp: Math.round(G.player.hp) };
    });
    console.log(Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(s));
  }
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'OK: 0 errors');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
