const { chromium } = require('playwright');
const fs = require('fs');
const URL0 = 'file:///home/user/sovereign-node/dist/index.html?autotest';
const W = 1280, H = 720;
const INIT = () => {
  window.__capDest = null;
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (d, ...r) {
    const res = orig.call(this, d, ...r);
    try { if (d instanceof AudioDestinationNode) { const c = d.context; if (!window.__capDest) window.__capDest = c.createMediaStreamDestination(); orig.call(this, window.__capDest); } } catch (e) {}
    return res;
  };
  window.__cap = null;
  window.__setCap = (a, b) => { window.__cap = a ? { a, b, t: performance.now() } : null; };
  window.__wrapPresent = () => {
    const P = window.present;
    window.present = function () {
      P();
      const c = window.__cap; if (!c) return;
      const g = DX, w = DISP.width, h = DISP.height, k = Math.min(1, (performance.now() - c.t) / 250);
      g.save(); g.globalAlpha = k;
      const bh = c.b ? 112 : 74, y = h - bh - 26;
      const grd = g.createLinearGradient(0, y - 30, 0, h); grd.addColorStop(0, 'rgba(3,3,8,0)'); grd.addColorStop(0.35, 'rgba(3,3,8,0.82)'); grd.addColorStop(1, 'rgba(3,3,8,0.92)');
      g.fillStyle = grd; g.fillRect(0, y - 30, w, h - y + 30);
      g.fillStyle = '#F7931A'; g.fillRect(w / 2 - 40, y + 2, 80, 4);
      g.textAlign = 'center'; g.textBaseline = 'top';
      g.font = "600 44px 'Chakra Petch'"; g.fillStyle = '#000'; g.fillText(c.a, w / 2 + 3, y + 17); g.fillStyle = '#FFFFFF'; g.fillText(c.a, w / 2, y + 14);
      if (c.b) { g.font = "600 30px 'Chakra Petch'"; g.fillStyle = '#FFB347'; g.fillText(c.b, w / 2, y + 68); }
      g.restore();
    };
  };
  window.__startRec = () => {
    const vs = DISP.captureStream(30);
    const tracks = [...vs.getVideoTracks()];
    if (window.__capDest) tracks.push(...window.__capDest.stream.getAudioTracks());
    const rec = new MediaRecorder(new MediaStream(tracks), { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond: 12e6 });
    window.__chunks = []; rec.ondataavailable = e => window.__chunks.push(e.data); rec.start(200); window.__rec = rec;
  };
  window.__stopRec = () => new Promise(res => { window.__rec.onstop = async () => { const b = new Blob(window.__chunks, { type: 'video/webm' }); const buf = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); res(btoa(s)); }; window.__rec.stop(); });
};
const SETUP = {
  // common combat staging
  combat: `(o) => { const G = __sn.G; LANG = 'th'; G.helpers = o.helpers || ['ped','jakk','piranya']; G.start(o.stage); const p = G.player; p.hp = p.maxhp = 1e6;
    for (const w of WEAPON_ORDER) { p.owned[w] = true; p.ammo[w] = playerMag(p, w); } p.weapon = o.weapon || 'smg';
    G.wave = o.wave; G.startWave(); G.crewCall = 0; G.tumCall = 0; G.tumCd = 999;
    if (o.weather) { Weather.kind = o.weather; Weather.target = WEATHER[o.weather].k; Weather.k = Weather.target; }
    if (o.tod !== undefined) DayNight.tod = o.tod; __autobot(true); }`,
};
const SCENES = [
  { name: 'title', dur: 3.2, cap: [null, null], setup: `() => { LANG = 'th'; Audio.init(); }` },
  { name: 'th', dur: 5, cap: ['ปกป้องโหนด Bitcoin ของคุณ', 'จากเงินเฟ้อ แฮกเกอร์ และเหรียญ scam'], o: { stage: 0, wave: 6, tod: 0.42, weather: 'clear', weapon: 'smg' }, pre: 9 },
  { name: 'jp', dur: 4.2, cap: ['4 ประเทศ พายุไม่ซ้ำกัน', 'ไต้ฝุ่นญี่ปุ่น ลมแรงจนเซ'], o: { stage: 1, wave: 4, tod: 0.9, weather: 'storm', weapon: 'flamer' }, pre: 4 },
  { name: 'us', dur: 4.2, cap: ['พายุหิมะที่อเมริกา', 'กลางวัน กลางคืน เปลี่ยนตามเวลา'], o: { stage: 3, wave: 8, tod: 0.78, weather: 'storm', weapon: 'minigun' }, pre: 4 },
  { name: 'crew', dur: 5.2, cap: ['ผู้ช่วยจากคนจริงในวงการ Bitcoin ไทย', 'เลือกทีมได้ 3 คนก่อนเริ่มเกม'], o: { stage: 2, wave: 5, tod: 0.3, weather: 'clear', weapon: 'shotgun', helpers: ['chit'] }, pre: 1.2, crew: 'chit' },
  { name: 'tum', dur: 5, cap: ['อาจารย์ตั๊มโผล่มาช่วยตอนคับขัน', 'โหนดใกล้พังเมื่อไหร่ มาเมื่อนั้น'], o: { stage: 0, wave: 5, tod: 0.95, weather: 'rain', weapon: 'pistol' }, pre: 3, tum: true },
  { name: 'surge', dur: 4.6, cap: ['FINAL SURGE', 'ท้ายเวฟศัตรูทะลักเข้ามาทุกทิศ'], o: { stage: 0, wave: 7, tod: 0.6, weather: 'drizzle', weapon: 'launcher' }, pre: 3, surge: true, post: 4.5 },
  { name: 'boss', dur: 5, cap: ['บอสใหญ่ทุก 10 เวฟ', 'AI, ควอนตัมคอมพิวเตอร์ และ CBDC'], o: { stage: 3, wave: 9, tod: 0.85, weather: 'clear', weapon: 'rail' }, pre: 1.5, boss: true },
  { name: 'end', dur: 4.5, cap: [null, null], setup: `() => { LANG = 'th'; Audio.init(); const P = window.present; const t0 = performance.now();
    window.present = function () { P(); const g = DX, w = DISP.width, h = DISP.height, k = Math.min(1, (performance.now() - t0) / 400);
      g.save(); g.globalAlpha = 0.97 * k; g.fillStyle = '#05050b'; g.fillRect(0, 0, w, h); g.globalAlpha = k; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = "600 92px 'Chakra Petch'"; g.fillStyle = '#5a2a00'; g.fillText('SOVEREIGN NODE', w / 2 + 5, 150 + 5); g.fillStyle = '#F7931A'; g.fillText('SOVEREIGN NODE', w / 2, 150);
      g.font = "600 38px 'Chakra Petch'"; g.fillStyle = '#fff'; g.fillText('เล่นฟรี บนมือถือและคอม ไม่ต้องติดตั้ง', w / 2, 232);
      const ports = [ATLAS.tum.port[0]].concat(HELPERS.map(H => H.port()[0])); const ps = 5, pw = ports[0].width * ps, gap = 26, tot = ports.length * pw + (ports.length - 1) * gap;
      g.imageSmoothingEnabled = false; ports.forEach((c, i) => { const x = w / 2 - tot / 2 + i * (pw + gap); g.fillStyle = '#F7931A'; g.fillRect(x - 4, 300 - 4, pw + 8, c.height * ps + 8); g.fillStyle = '#111'; g.fillRect(x - 2, 300 - 2, pw + 4, c.height * ps + 4); g.drawImage(c, x, 300, pw, c.height * ps); });
      g.font = "600 40px 'Chakra Petch'"; g.fillStyle = '#5FE6FF'; g.fillText('gujaba8998.github.io/sovereign-node', w / 2, 300 + ports[0].height * ps + 70);
      g.font = "600 26px 'Chakra Petch'"; g.fillStyle = '#9aa3b8'; g.fillText('© 2026 Gujaba', w / 2, h - 60); g.restore(); }; }` },
];
(async () => {
  const only = process.argv[2];
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const S of SCENES) {
    if (only && S.name !== only) continue;
    const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(INIT);
    await pg.goto(URL0); await pg.waitForFunction(() => window.__sn); await pg.evaluate(() => document.fonts.ready);
    await pg.evaluate(() => { window.__wrapPresent(); });
    if (S.setup) await pg.evaluate(`(${S.setup})()`);
    else {
      await pg.evaluate(`(${SETUP.combat})(${JSON.stringify(S.o)})`);
      if (S.crew) await pg.evaluate(id => { const G = __sn.G; G.crewNext = id; G.crewCall = 0.05; }, S.crew);
      if (S.boss) { await pg.evaluate(() => __autobot(false)); for (let i = 0; i < 40; i++) { await pg.waitForTimeout(500); const ok = await pg.evaluate(() => { const B = __sn.G.boss; if (B && B.entered) { const p = __sn.G.player; p.x = B.x; p.y = B.y + 90; B.hp = B.maxhp = B.maxhp * 4; __autobot(true); return true; } return false; }); if (ok) break; } }
      await pg.waitForTimeout(S.pre * 1000);
      if (S.crew) await pg.evaluate(() => { const G = __sn.G, K = G.crew; if (K) { K.x = G.player.x + 30; K.y = G.player.y + 6; K.state = 'help'; K.t = 0; } });
      if (S.tum) await pg.evaluate(() => { const G = __sn.G; G.tumCd = 0; const p = G.player, n = G.nodes[0]; p.x = n.x + 30; p.y = n.y + 50; n.hp = n.maxHp * 0.2; });
      if (S.surge) { await pg.evaluate(() => { __sn.G.queue.length = Math.min(__sn.G.queue.length, 2); }); await pg.waitForTimeout(S.post * 1000); }
    }
    await pg.evaluate(c => window.__setCap(c[0], c[1]), S.cap);
    await pg.evaluate(() => window.__startRec());
    if (S.crew) { await pg.waitForTimeout(2600); await pg.evaluate(() => { const G = __sn.G, K = G.crew; if (K) { K.t = 9; } }); await pg.waitForTimeout(S.dur * 1000 - 2600); }
    else await pg.waitForTimeout(S.dur * 1000);
    const b64 = await pg.evaluate(() => window.__stopRec());
    fs.writeFileSync(`clip_${S.name}.webm`, Buffer.from(b64, 'base64'));
    console.log(S.name, 'fps', await pg.evaluate(() => Math.round(__sn.PERF.fps)), errs.slice(0,3).join(' | ') || 'ok', await pg.evaluate(() => JSON.stringify({ w: __sn.G.wave, en: __sn.G.enemies.length, crew: __sn.G.crew && __sn.G.crew.id, tum: !!__sn.G.tum, surged: __sn.G.surged, boss: __sn.G.boss && __sn.G.boss.type, wk: Weather.kind })));
    await pg.close();
  }
  await b.close();
})();
