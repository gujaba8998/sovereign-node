// ============================================================================
// Game — state, waves, Bitcoin economy, halving, terminal UI, renderer, loop
// ============================================================================
const Input = { k: {}, pressed: {}, mb: [false, false, false], clicked: false, vx: VW / 2, vy: VH / 2, wx: 0, wy: 0, wheel: 0, any: false };

const SHOP = [
  { id: 'smg', name: 'LIGHTNING SMG', desc: 'RAPID FIRE. HITS CHAIN-ARC TO 2 NEARBY TARGETS.', cost: () => 150, avail: p => !p.owned.smg, buy: p => { p.owned.smg = true; p.weapon = 'smg'; p.ammo.smg = playerMag(p, 'smg'); }, tag: p => p.owned.smg ? 'OWNED [2]' : null },
  { id: 'shotgun', name: 'COLD-STORAGE SHOTGUN', desc: '8-PELLET SPREAD. MASSIVE KNOCKBACK. CLEARS SWARMS.', cost: () => 220, avail: p => !p.owned.shotgun, buy: p => { p.owned.shotgun = true; p.weapon = 'shotgun'; p.ammo.shotgun = playerMag(p, 'shotgun'); }, tag: p => p.owned.shotgun ? 'OWNED [3]' : null },
  { id: 'launcher', name: 'BLOCK BOMBER', desc: 'GRENADE LAUNCHER. SHELLS BURST IN A WIDE BLAST.', cost: () => 260, avail: p => !p.owned.launcher, buy: p => { p.owned.launcher = true; p.weapon = 'launcher'; p.ammo.launcher = playerMag(p, 'launcher'); }, tag: p => p.owned.launcher ? 'OWNED [5]' : null },
  { id: 'flamer', name: 'FEE BURNER', desc: 'FLAMETHROWER. PIERCES CROWDS, SETS THEM BURNING.', cost: () => 240, avail: p => !p.owned.flamer, buy: p => { p.owned.flamer = true; p.weapon = 'flamer'; p.ammo.flamer = playerMag(p, 'flamer'); }, tag: p => p.owned.flamer ? 'OWNED [6]' : null },
  { id: 'minigun', name: 'HASH CANNON', desc: 'MINIGUN. SPINS UP TO A BULLET STORM. SLOWS YOU WHILE FIRING.', cost: () => 380, avail: p => !p.owned.minigun, buy: p => { p.owned.minigun = true; p.weapon = 'minigun'; p.ammo.minigun = playerMag(p, 'minigun'); }, tag: p => p.owned.minigun ? 'OWNED [7]' : null },
  { id: 'rail', name: 'HASH RAILGUN', desc: 'CHARGED BEAM PIERCES EVERY TARGET IN LINE. BOSS KILLER.', cost: () => 300, avail: p => !p.owned.rail, buy: p => { p.owned.rail = true; p.weapon = 'rail'; p.ammo.rail = playerMag(p, 'rail'); }, tag: p => p.owned.rail ? 'OWNED [4]' : null },
  { id: 'turret', name: 'SENTRY TURRET', desc: 'AUTO-TURRET GUARDS THE NODE. UP TO 4.', cost: () => Math.round(140 * Math.pow(1.35, G.turrets.length)), avail: () => G.turrets.length < 4, buy: () => { const s = TURRET_SLOTS[G.turrets.length]; G.turrets.push({ x: s[0], y: s[1], aim: 0, cd: 0, flash: 0 }); FX.ring(s[0], s[1], 16, C.CY, 0.4); }, lvl: () => G.turrets.length, max: 4 },
  { id: 'buddy', name: 'HODL DRONE', desc: 'COMPANION DRONE ORBITS YOU AND SNIPES HOSTILES.', cost: () => 200, avail: () => !G.buddy, buy: p => { G.buddy = { x: p.x, y: p.y, t: 0, cd: 0 }; }, tag: () => G.buddy ? 'ACTIVE' : null },
  { id: 'emp', name: 'EMP GRENADE x3', desc: '[Q] THROW: STUNS + FRIES BULLETS IN AREA. MAX 9.', cost: () => 60, avail: p => (p.emp || 0) < 9, buy: p => { p.emp = Math.min(9, (p.emp || 0) + 3); } },
  { id: 'helmet', name: 'VISOR HELMET', desc: '-20% DAMAGE. VISOR HUD SHOWS ENEMY HP. WIDER BEAM.', cost: () => 120, avail: p => !p.helmet, buy: p => { p.helmet = 1; }, tag: p => p.helmet ? 'EQUIPPED' : null },
  { id: 'armor', name: 'ARMORED JACKET', desc: '-25% DAMAGE AND +30 MAX OPERATOR HP.', cost: () => 160, avail: p => !p.armor, buy: p => { p.armor = 1; p.maxhp += 30; p.hp += 30; }, tag: p => p.armor ? 'EQUIPPED' : null },
  { id: 'asic', name: 'ASIC MINER', desc: '+25% HASHRATE. OUT-MINE THE HALVING.', cost: () => Math.round(90 * Math.pow(1.45, G.upg.asic || 0)), avail: () => (G.upg.asic || 0) < 6, buy: () => { G.upg.asic = (G.upg.asic || 0) + 1; }, lvl: () => G.upg.asic || 0, max: 6 },
  { id: 'fw', name: 'FIRMWARE PATCH', desc: '+20% DAMAGE FOR ALL WEAPONS AND BATON.', cost: () => Math.round(120 * Math.pow(1.6, G.upg.fw || 0)), avail: () => (G.upg.fw || 0) < 4, buy: p => { G.upg.fw = (G.upg.fw || 0) + 1; p.dmgMult = (1 + 0.2 * G.upg.fw) * p.metaDmg; }, lvl: () => G.upg.fw || 0, max: 4 },
  { id: 'mags', name: 'EXTENDED MAGS', desc: '+50% MAGAZINE CAPACITY.', cost: () => 110, avail: p => p.magMult < 1.5, buy: p => { p.magMult = 1.5; for (const w of WEAPON_ORDER) p.ammo[w] = playerMag(p, w); }, tag: p => p.magMult > 1 ? 'INSTALLED' : null },
  { id: 'shield', name: 'NODE FIREWALL', desc: '+40 NODE SHIELD CAPACITY. FASTER REGEN.', cost: () => Math.round(90 * Math.pow(1.5, G.upg.shield || 0)), avail: () => (G.upg.shield || 0) < 4, buy: () => { G.upg.shield = (G.upg.shield || 0) + 1; for (const N of G.nodes) { N.maxShield += 40; if (N.state === 'alive') N.shield = N.maxShield; } }, lvl: () => G.upg.shield || 0, max: 4 },
  { id: 'repair', name: 'REPAIR NODES', desc: 'RESTORE 40% INTEGRITY ON EVERY LIVE NODE.', cost: () => 60, avail: () => aliveNodes().some(N => N.hp < N.maxHp), buy: () => { for (const N of aliveNodes()) N.hp = Math.min(N.maxHp, N.hp + N.maxHp * 0.4); } },
  { id: 'stim', name: 'STIM PATCH', desc: 'FULLY RESTORE OPERATOR HP.', cost: () => 35, avail: p => p.hp < p.maxhp, buy: p => { p.hp = p.maxhp; } },
  { id: 'magnet', name: 'SATS MAGNET', desc: 'LARGER PICKUP RADIUS FOR SATS AND PARTS.', cost: () => 70, avail: () => (G.upg.magnet || 0) < 2, buy: () => { G.upg.magnet = (G.upg.magnet || 0) + 1; }, lvl: () => G.upg.magnet || 0, max: 2 },
];

const G = {
  state: 'title', t: 0, cam: { x: 0, y: 0, tx: 0, ty: 0, trauma: 0, kx: 0, ky: 0 }, hitstop: 0,
  reset() { Combat.reset(); this.caps = []; this.pint = null; this.beerT = 0; this.pShield = null; this.crew = null; this.crewCall = 0; this.crewTalk = null; this.webs = []; this.dharmaT = 0; this.tum = null; this.gift = null; this.lasers = []; this.hodlT = 0; this.tumCall = 0; this.tumTalk = null; Weather.reset();
    this.enemies = []; this.proj = []; this.parts = []; this.picks = []; this.flashes = []; this.pops = []; this.rings = []; this.arcs = []; this.swings = [];
    this.player = makePlayer(); this.upg = {}; this.turrets = []; this.buddy = null; this.nades = []; this.beams = []; this.timers = []; this.boss = null; this.cards = null; this.pendingLv = 0; this.sats = 40; this.hashParts = 0; this.epoch = 0; this.wave = 0;
    this.hazards = []; this.buildHint = null; makeNodes();
    this.height = 840000; this.blockProg = 0.35; this.phase = 'inter'; this.interT = 6; this.queue = []; this.spawnT = 0;
    this.banners = []; this.toasts = []; this.ambT = 0; this.halvingFx = 0; this.hurtFx = 0; this.coinCombo = 0; this.coinComboT = 0; this.satsFx = 0;
    this.stats = { kills: 0, earned: 0, deaths: 0, blocks: 0 }; this.terminal = false; this.hover = -1; this.firstInter = true;
    Meta.apply(this.player); this.banked = null;
    World.decalX.clearRect(0, 0, WORLD, WORLD);
    const p = this.player; this.cam.x = clamp(p.x - VW / 2, 0, WORLD - VW); this.cam.y = clamp(p.y - VH / 2, 0, WORLD - VH);
  },
  rewardScale() { return 1; }, // tx fees don't halve — only the subsidy does
  blockReward() { return 50 / Math.pow(2, this.epoch) * (World.stage.rewardMul || 1); },
  hashrate() {
    const latched = this.enemies.filter(e => e.latched).length;
    let base = 0; for (const N of this.nodes) if (N.state === 'alive') base += (N.main ? 1 : 0.6) * (0.35 + 0.65 * N.hp / N.maxHp);
    return 100 * (1 + 0.25 * (this.upg.asic || 0) + 0.05 * this.hashParts + 0.1 * Meta.l('hash')) * base * Math.max(0.2, 1 - 0.12 * latched) * Math.max(0.3, 1 - 0.15 * hackersOn());
  },
  toast(msg, col = C.WHITE, dur = 2.6) { this.toasts.push({ msg, col, t: dur, max: dur }); if (this.toasts.length > 4) this.toasts.shift(); },
  banner(big, small, col, dur = 2.8) { this.banners = [{ big, small, col, t: dur, max: dur }]; },
  start(si) {
    Audio.init(); G.helpers = (DEMO_HELPER && DEMO_HELPER !== 'tum') ? [DEMO_HELPER] : []; G.endless = false; G.won = false; G.magnetT = 0; G.cardMode = null;
    const st = STAGES[si === undefined ? STAGES.indexOf(World.stage) : si];
    if (st !== World.stage) { World.build(st); initPuddles(); }
    this.reset(); this.state = 'play';
    this.banner(st.name + ' - ' + st.city, st.tag, C.CY2, 3.6);
    this.toast('GOAL: SURVIVE 21 WAVES TO FREE ' + st.name, C.OR3, 6);
    this.toast(Touch.on ? 'BUILD EXTRA NODES - STAND ON A STRIPED PLATE, TAP BUILD' : 'BUILD EXTRA NODES ON THE STRIPED PLATES  [E]', C.CY, 6); this.toast('SHELTER PLATES ARE STORM-PROOF. DANGER PLATES TAKE 2X', C.CY2, 6);
    this.toasts.forEach(b => { b.tutorial = true; });
  },
  gameOver() { if (this.state !== 'play') return; if (!this.won) { this.nodes.forEach(N => { if (N.state === 'alive') { N.state = 'dead'; } }); syncNodeProps(); } this.state = 'over'; this.banked = Meta.bank(); this.cards = null; this.overT = 0; this.terminal = false; Audio.setMuffle(false); Audio.boom(2); FX.explode(World.node.x, World.node.y - 10, 2); },

  startWave() {
    this.terminal = false; Audio.setMuffle(false);
    if (!this.wave) this.toasts = this.toasts.filter(b => !b.tutorial);
    this.wave++; this.phase = 'wave';
    if (this.wave > 1 && (this.wave - 1) % 3 === 0) this.halving();
    const ST = World.stage, MX = ST.mix;
    if (!(this.wave > 1 && (this.wave - 1) % 3 === 0)) { const w0 = this.wave; this.banner('WAVE ' + w0, w0 === 1 ? 'INFLATION WRAITHS INBOUND' : w0 === 2 ? 'SCAM COINS PUMPING - KILL THEM BEFORE THE RUG PULL' : w0 === 3 ? 'MALWARE ENFORCERS BREACHING' : w0 === ST.hackFrom ? 'HACKERS CRYPTOJACK YOUR NODE - KILL THEM TO GET THE SATS BACK' : 'HOSTILES INBOUND', C.WHITE); Audio.waveStart(); }
    const w = this.wave, q = [], eliteP = Math.min(0.7, this.epoch * 0.28);
    const boss = stageBossAt(ST, w), bm = boss ? 0.45 : 1;
    tumSchedule(w); crewSchedule(w);
    const wx = Weather.roll(w, !!boss), nL = wx === 'storm' && w >= 6 ? Math.floor(w / 6) : 0;
    if (wx === 'storm') this.toast(nL ? stormOf().name + ' - ' + stormOf().liq + ' IS COMING. STORM DAMAGES NODES' : stormOf().name + ' - STORM DAMAGES NODES', stormOf().col, 5); else if (w > 1) this.toast('WEATHER: ' + WEATHER[wx].name, WEATHER[wx].col, 3);
    const wc = w <= 14 ? w : 14 + (w - 14) * 0.85;
    const nW = Math.round((8 + wc * 5 + wc * wc * 0.4) * bm * clamp(1.15 - MX.scam * 0.25, 0.6, 1)), nD = w >= 2 ? Math.round((1 + Math.floor((w - 1) * 0.8)) * bm * MX.drone) : 0, nE = w >= 3 ? Math.round(Math.floor((w - 1) / 2) * bm * MX.enforcer) : 0;
    const nS = w >= 2 ? Math.round((1 + w * 0.9) * bm * MX.scam) : 0, nH = w >= ST.hackFrom ? Math.round((1 + (w - ST.hackFrom) * 0.4) * bm * MX.hacker) : 0;
    if (boss) {
      const halv = this.banners[0] && this.banners[0].big === 'HALVING';
      this.banner(BOSS_INFO[boss].name, BOSS_INFO[boss].sub, BOSS_INFO[boss].col, 4);
      if (halv) this.toast('HALVING: SUBSIDY NOW ' + fmtSats(this.blockReward()) + ' SATS', C.BTC, 4);
      if (boss !== 'printer') Audio.siren(); else { Audio.slamWarn(); Audio.waveStart(); }
      FX.shake(0.4);
      this.bossPending = boss; this.bossT = 2.5;
    }
    for (let i = 0; i < nW; i++) q.push('wraith'); for (let i = 0; i < nD; i++) q.push('drone'); for (let i = 0; i < nE; i++) q.push('enforcer'); for (let i = 0; i < nS; i++) q.push('scam'); for (let i = 0; i < nH; i++) q.push('hacker'); for (let i = 0; i < nL; i++) q.push('liquidator');
    for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
    this.queue = q.map(t => ({ t, elite: Math.random() < eliteP }));
    this.queueTotal = this.queue.length; this.surged = false; this.surgeT = 0;
    this.spawnT = 1.2; this.spawnGap = Math.max(0.35, 1.3 - w * 0.06);
  },
  halving() {
    this.epoch++;
    const r0 = 50 / Math.pow(2, this.epoch - 1), r1 = this.blockReward();
    this.banner('HALVING', 'BLOCK SUBSIDY ' + fmtSats(r0) + ' > ' + fmtSats(r1) + ' SATS. ELITE HOSTILES.', C.BTC, 4.2);
    this.halvingFx = 1; Audio.siren(); FX.shake(0.6);
    this.toast('EPOCH ' + this.epoch + ' — UPGRADE ASICS TO KEEP UP', C.OR2, 4);
  },
  endWave() {
    this.phase = 'inter'; this.interT = 32;
    if (isFinalWave(this.wave)) { winRun(); return; }
    if (BEACON_WAVES.includes(this.wave)) dropBeacon();
    const bonus = 20 + this.wave * 5; this.sats += bonus; this.stats.earned += bonus;
    this.banner('WAVE ' + this.wave + ' CLEARED', '+' + bonus + ' SATS BOUNTY. ' + (Touch.on ? 'TAP SHOP TO UPGRADE' : 'TERMINAL ONLINE — [E] OR [TAB]'), C.GR2, 3.2);
    Audio.block();
    const left = 3 - (this.wave % 3);
    if (left === 3) this.toast('NEXT WAVE TRIGGERS THE HALVING', C.RD2, 4);
  },
  mineBlock() {
    this.height++; this.stats.blocks++;
    const rew = this.blockReward(), n = clamp(Math.round(rew / 5), 2, 10), v = Math.max(1, Math.round(rew / n));
    const AL = aliveNodes(), MN = AL.length ? pick(AL) : G.nodes[0];
    for (let i = 0; i < n; i++) dropPickup('coin', MN.x + rnd(-10, 10), MN.y - 4 + rnd(0, 6), v);
    for (const N of AL) N.pulse = 1; Audio.block();
    FX.ring(MN.x, MN.y, 40, C.BTC, 0.45); FX.flash(MN.x, MN.y - 20, 130, 'or', 0.4, 0.9);
    FX.sparks(MN.x, MN.y, 40, 14, [C.OR3, C.BTC, C.OR2], 90);
    this.toast('BLOCK ' + fmtNum(this.height) + ' MINED  +' + fmtSats(rew) + ' SATS', C.OR2);
  },

  update(dt) {
    this.t += dt;
    const I = Input;
    // banners/toasts tick even when paused
    for (const b of this.banners) b.t -= dt; this.banners = this.banners.filter(b => b.t > 0);
    for (const b of this.toasts) b.t -= dt; this.toasts = this.toasts.filter(b => b.t > 0);
    if (this.state === 'title' || this.state === 'vault' || this.state === 'stages' || this.state === 'crew') { updateTitle(); return; }
    if (this.state === 'win') { updateWin(dt); return; }
    if (this.state === 'over') { this.overT += dt; this.updateWorld(dt, true); if (this.overT > 1.2 && !G.zap && updateShare()) return; if (this.overT > 1.2 && updateZap()) return; if (this.overT > 1.2 && I.clicked && inRect(I.vx, I.vy, TITLE_BTN.vault)) { this.state = 'vault'; return; } if (this.overT > 1.2 && ((I.clicked && inRect(I.vx, I.vy, TITLE_BTN.start)) || I.pressed.Escape)) { this.state = 'stages'; this.stageSel = STAGES.indexOf(World.stage); return; } if (this.overT > 1.2 && (I.clicked || I.pressed.Enter)) this.start(); return; }
    // terminal modal
    const p = this.player, nearTerm = dist(p.x, p.y, World.terminal.x, World.terminal.y) < 34;
    if (this.cards) { updateLevelUp(dt); return; }
    if (this.terminal) {
      this.updateTerminal(); return;
    }
    nodeBuildInput(p);
    if (this.phase === 'inter' && p.dead <= 0 && ((I.pressed.KeyE && nearTerm) || I.pressed.Tab)) { this.terminal = true; Audio.ui(); Audio.setMuffle(true); return; }
    if (this.phase === 'inter' && (I.pressed.Enter || I.pressed.KeyG)) { this.startWave(); }
    this.updateWorld(dt, false);
  },

  updateWorld(dt, frozen) {
    const p = this.player;
    if (!frozen) updatePlayer(p, dt);
    // waves
    if (!frozen) {
      if (this.phase === 'inter') { this.interT -= dt; if (this.interT <= 0) this.startWave(); }
      else {
        this.spawnT -= dt; this.surgeT = (this.surgeT || 0) - dt; maybeSurge(this);
        if (this.queue.length && this.spawnT <= 0 && this.enemies.length < MAX_ALIVE) {
          const gate = pick(World.gates.slice(0, 4).concat(World.gates)), grp = rndi(2, 4 + Math.floor(this.wave / 2)) + (this.surgeT > 0 ? 3 : 0);
          for (let gi = 0; gi < grp && this.queue.length; gi++) {
            const s = this.queue.shift(); if (!s) continue; const g = s.t === 'enforcer' && gate === World.gates[4] ? World.gates[0] : gate;
            spawnEnemy(s.t, g, s.elite);
          }
          this.spawnT = this.spawnGap * rnd(0.6, 1.4) * (this.surgeT > 0 ? 0.35 : 1);
        }
        if (this.bossPending) { this.bossT -= dt; if (this.bossT <= 0) { const g = this.bossPending !== 'printer' ? World.gates[4] : pick(World.gates.slice(0, 4)); const B = spawnEnemy(this.bossPending, g, false); if (B && isFinalWave(this.wave)) finalForm(B); this.bossPending = null; } }
        if (!this.queue.length && !this.enemies.length && !this.bossPending && !this.timers.length) this.endWave();
      }
      // mining
      this.blockProg += this.hashrate() / 100 * dt / 11;
      if (this.blockProg >= 1) { this.blockProg -= 1; this.mineBlock(); }
    }
    updateNodes(dt);
    if (!frozen) { updateHelpers(dt); updateSkills(dt); } else { for (const tm of this.timers) { tm.t -= dt; if (tm.t <= 0 && !tm.done) { tm.done = true; tm.fn(); } } this.timers = this.timers.filter(tm => !tm.done); }
    for (const e of this.enemies) updateEnemy(e, dt);
    if (!frozen) updateHazards(dt);
    if (!frozen && World.layout && World.layout.tick) World.layout.tick(dt);
    if (!frozen) Weather.update(dt);
    if (!frozen && this.state === 'play') { updateTum(dt); updateGifts(dt); updateCrew(dt); progUpdate(dt); }
    separateEnemies(); this.latchedN = this.enemies.filter(e => e.latched).length;
    this.enemies = this.enemies.filter(e => !e.dead);
    for (const b of this.proj) updateProj(b, dt); this.proj = this.proj.filter(b => b.life > 0);
    for (const k of this.picks) updatePick(k, dt); this.picks = this.picks.filter(k => k.life > 0);
    for (const q of this.parts) updatePart(q, dt); this.parts = this.parts.filter(q => q.life > 0);
    for (const f of this.flashes) f.life -= dt; this.flashes = this.flashes.filter(f => f.life > 0);
    for (const f of this.pops) { f.life -= dt; f.y -= 22 * dt; } this.pops = this.pops.filter(f => f.life > 0);
    for (const r of this.rings) r.t += dt; this.rings = this.rings.filter(r => r.t < r.life);
    for (const a of this.arcs) a.life -= dt; this.arcs = this.arcs.filter(a => a.life > 0);
    Combat.update(dt);
    for (const s of this.swings) s.life -= dt; this.swings = this.swings.filter(s => s.life > 0);
    Music.mode = this.state !== 'play' ? 'calm' : this.boss && !this.boss.dead ? 'boss' : this.phase === 'wave' ? 'wave' : 'calm'; Music.epoch = this.epoch;
    if (Input.pressed.KeyM) Music.toggle();
    this.coinComboT -= dt; if (this.coinComboT <= 0) this.coinCombo = 0;
    this.halvingFx = Math.max(0, this.halvingFx - dt * 0.5); this.hurtFx = Math.max(0, this.hurtFx - dt); this.satsFx = Math.max(0, this.satsFx - dt);
    this.ambT = lerp(this.ambT, Math.min(this.epoch, 3), Math.min(1, dt * 0.8));
    // camera: follow with aim look-ahead + trauma shake
    const c = this.cam, look = p.dead > 0 ? 0 : 0.22;
    c.tx = p.x + (Input.wx - p.x) * look - VW / 2; c.ty = p.y - 10 + (Input.wy - p.y) * look - VH / 2;
    if (this.boss && !this.boss.dead && this.boss.entered && p.dead <= 0) { const B = this.boss; c.tx += clamp((B.x - p.x) * 0.25, -60, 60); c.ty += clamp((B.y - (B.fly ? B.z + 50 : 40) - p.y) * 0.25, -50, 40); }
    c.x = lerp(c.x, c.tx, Math.min(1, dt * 7)); c.y = lerp(c.y, c.ty, Math.min(1, dt * 7));
    c.x = clamp(c.x, 0, WORLD - VW); c.y = clamp(c.y, 0, WORLD - VH);
    c.trauma = Math.max(0, c.trauma - dt * 1.6); c.kx *= Math.pow(0.001, dt); c.ky *= Math.pow(0.001, dt);
    // audio hum by distance to node
    const HN = World.nearNode(p.x, p.y) || World.node;
    Audio.setHum(clamp(0.09 - dist(p.x, p.y, HN.x, HN.y) / 3500, 0.01, 0.09));
    // low-integrity alarm
    if (aliveNodes().some(N => N.hp / N.maxHp < 0.3) && this.state === 'play' && Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) Audio.osc('square', 880, 660, 0.12, 0.04);
  },

  updateTerminal() {
    const I = Input, p = this.player;
    const L = termLayout();
    if ((I.clicked && inRect(I.vx, I.vy, L.fx)) || I.pressed.KeyB) {
      Quality.cycle(); Audio.ui(); return;
    }
    this.hover = -1;
    SHOP.forEach((it, i) => { const y = L.y0 + i * L.rh; if (I.vx >= L.x + 6 && I.vx < L.x + L.w - 6 && I.vy >= y - 2 && I.vy < y + L.rh - 2) this.hover = i; });
    const buy = i => {
      const it = SHOP[i]; if (!it || !it.avail(p)) { Audio.deny(); return; }
      const cost = it.cost(); if (this.sats < cost) { Audio.deny(); this.toast('INSUFFICIENT SATS', C.RD2, 1.2); return; }
      this.sats -= cost; it.buy(p); Audio.buy(); this.toast('INSTALLED: ' + it.name, C.CY2, 1.6);
    };
    if (I.clicked) {
      if (this.hover >= 0) buy(this.hover);
      if (inRect(I.vx, I.vy, L.deploy)) { Audio.ui(); this.startWave(); }
      if (inRect(I.vx, I.vy, L.close)) { Audio.ui(); this.terminal = false; Audio.setMuffle(false); }
    }
    if (I.pressed.Escape || I.pressed.Tab || I.pressed.KeyE) { this.terminal = false; Audio.setMuffle(false); }
    if (I.pressed.Enter || I.pressed.KeyG) this.startWave();
  },
};
const fmtNum = n => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const fmtSats = n => (Math.round(n * 100) / 100).toString();
const inRect = (x, y, r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
function termLayout() {
  const rh = 11, w = 330, h = 30 + SHOP.length * rh + 38;
  const x = Math.round((VW - w) / 2), y = Math.round((VH - h) / 2);
  return { x, y, w, h, y0: y + 30, rh,
    fx: { x: x + 91, y: y + h - 22, w: 96, h: 17 },
    deploy: { x: x + w - 128, y: y + h - 21, w: 120, h: 15 },
    close: { x: x + 8, y: y + h - 21, w: 70, h: 15 } };
}

// ============================================================================
// Lighting — dithered, banded light sprites on a 480x270 light buffer
// ============================================================================
const LCOL = { vi: [162, 74, 255], ice: [110, 173, 255], mint: [90, 255, 180], fire: [255, 78, 16], or: [255, 150, 45], cy: [50, 215, 235], rd: [235, 40, 60], wh: [255, 238, 205], mg: [205, 70, 225], gr: [120, 210, 95], am: [255, 120, 40] };
const Light = {
  cache: {}, cone: {},
  spr(r, col) {
    const key = r + col; if (this.cache[key]) return this.cache[key];
    r = Math.round(r); const [c, x] = mkCanvas(r * 2, r * 2), im = x.createImageData(r * 2, r * 2), rgb = LCOL[col], lv = 6;
    for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) {
      const d = Math.hypot(i + 0.5 - r, (j + 0.5 - r)) / r; const k = (j * r * 2 + i) * 4;
      im.data[k + 3] = 255; if (d >= 1) continue;
      const v = Math.pow(1 - d, 1.25) * lv; let b = Math.floor(v); if (v - b > bayer(i, j)) b++;
      const s = b / lv; im.data[k] = rgb[0] * s; im.data[k + 1] = rgb[1] * s; im.data[k + 2] = rgb[2] * s;
    }
    x.putImageData(im, 0, 0); return (this.cache[key] = c);
  },
  // Two cropped cones instead of up to 64 full-size, angle-specific textures.
  coneSpr(wide) {
    const key = wide ? 1 : 0;
    if (this.cone[key]) return this.cone[key];
    const R = wide ? 150 : 130, half = wide ? 0.62 : 0.46, rgb = LCOL.wh, lv = 6;
    const h = Math.ceil(Math.sin(half) * R);
    const [c, x] = mkCanvas(R, h * 2), im = x.createImageData(R, h * 2);
    for (let j = 0; j < h * 2; j++) for (let i = 0; i < R; i++) {
      const dx = i + 0.5, dy = j + 0.5 - h, d = Math.hypot(dx, dy) / R, k = (j * R + i) * 4;
      if (d >= 1 || d < 0.02) continue;
      const da = Math.abs(Math.atan2(dy, dx)); if (da > half) continue;
      im.data[k + 3] = 255;
      const edge = 1 - Math.pow(da / half, 3), v = Math.pow(1 - d, 1.1) * edge * lv * 0.95; let b = Math.floor(v); if (v - b > bayer(i, j)) b++;
      const s = b / lv; im.data[k] = rgb[0] * s; im.data[k + 1] = rgb[1] * s; im.data[k + 2] = rgb[2] * s;
    }
    x.putImageData(im, 0, 0); return (this.cone[key] = c);
  },
};

// ============================================================================
// Renderer
// ============================================================================
let SCR, SX, LIT, LX, REF, RX, VIG, PMASK, LOGO, DISP, DX;
const RENDER = { drawList: [], emList: [] };

function initRender() {
  [SCR, SX] = mkCanvas(VW, VH); [LIT, LX] = mkCanvas(VW, VH); [REF, RX] = mkCanvas(VW, VH);
  // Gentle vignette leaves edge projectiles readable.
  let vx; [VIG, vx] = mkCanvas(VW, VH);
  vx.save(); vx.translate(VW / 2, VH / 2); vx.scale(VW / 2, VH / 2);
  const grad = vx.createRadialGradient(0, 0, 0.18, 0, 0, 1.37);
  grad.addColorStop(0, 'rgba(5,9,32,0)'); grad.addColorStop(0.58, 'rgba(5,10,35,0.14)');
  grad.addColorStop(1, 'rgba(4,6,26,0.54)');
  vx.fillStyle = grad; vx.fillRect(-1, -1, 2, 2); vx.restore();
  initPuddles();
  initLogo();
}
function initPuddles() {
  // puddle mask (world space)
  let px; [PMASK, px] = mkCanvas(WORLD, WORLD); px.fillStyle = '#fff';
  for (const p of World.puddles) for (let y = -p.ry; y <= p.ry; y++) for (let x = -p.rx; x <= p.rx; x++) {
    const wob = Math.sin((x + p.x) * 0.3) * 0.08 + Math.sin((y + p.y) * 0.7) * 0.06;
    if ((x * x) / (p.rx * p.rx) + (y * y) / (p.ry * p.ry) + wob < 0.82) px.fillRect(p.x + x, p.y + y, 1, 1);
  }
}
function initLogo() {
  {
    const s = 'SOVEREIGN NODE', w = textW(s, 1) + 2, h = 9, p = new Pnt(w, h);
    const [tc, tx] = mkCanvas(w, h); text(tx, s, 1, 1, C.WHITE, 'l', 1, -1);
    const d = tx.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0) p.set(x, y, 0);
    // upscale x3 with ramp shading
    const S = 3, P2 = new Pnt(w * S + 4, h * S + 6);
    for (let y = 0; y < h * S; y++) for (let x = 0; x < w * S; x++) if (p.get(Math.floor(x / S), Math.floor(y / S)) === 0) P2.set(x + 2, y + 2, Pnt.rampAt([C.OR1, C.BTC, C.OR2, C.OR3], 1 - (y - 3) / (h * S - 6), x, y));
    P2.outline(C.BR1); const shadow = P2.clone(); P2.outline(C.K);
    LOGO = P2.toCanvas();
  }
}

function addDraw(y, fn, efn, refl) { RENDER.drawList.push({ y, fn, efn, refl }); }

function render(alpha) {
  const ctx = SX, c = G.cam, p = G.player;
  Visual.level = Quality.level;
  Visual.dt = clamp(G.t - Visual.last, 0, 0.05); Visual.last = G.t;
  // camera with trauma shake (integer pixels only)
  const tr = c.trauma * c.trauma, sh = Visual.level === 0 ? 4 : 7;
  const camX = Math.round(c.x + (Math.random() * 2 - 1) * sh * tr + c.kx * 0.4), camY = Math.round(c.y + (Math.random() * 2 - 1) * sh * tr + c.ky * 0.4);
  const t = G.t;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = PAL[C.K]; ctx.fillRect(0, 0, VW, VH);
  ctx.setTransform(1, 0, 0, 1, -camX, -camY);
  // ---- floor + decals
  ctx.drawImage(World.floor, camX, camY, VW, VH, camX, camY, VW, VH);
  if (DAYLIFT > 0.02) { ctx.globalAlpha = Math.min(1, DAYLIFT); ctx.drawImage(dayFloor(), camX, camY, VW, VH, camX, camY, VW, VH); ctx.globalAlpha = 1; }
  ctx.globalAlpha = 0.19;
  ctx.fillStyle = World.stage.id === 'sv' ? '#211633' : '#08163b';
  ctx.fillRect(camX, camY, VW, VH); ctx.globalAlpha = 1;
  ctx.drawImage(World.decal, camX, camY, VW, VH, camX, camY, VW, VH);
  if (G.state === 'play' || G.state === 'over') drawSlotZones(ctx, G.t);
  ctx.drawImage(World.facade, 0, 0);
  // ---- gather y-sorted drawables
  const L = RENDER.drawList; L.length = 0;
  const inView = (x, y, m = 64) => x > camX - m && x < camX + VW + m && y > camY - m && y < camY + VH + m * 1.5;
  for (const pr of World.props) {
    if (!inView(pr.x, pr.y, 140)) continue;
    if (pr.type === 'node') { drawNodeProp(pr, t, addDraw); continue; }
    if (!pr.spr) continue;
    const spr = pr.anim ? pr.anim[Math.floor(t * (pr.animRate || 2) + pr.x) % pr.anim.length] : pr.spr;
    addDraw(pr.y, g => {
      drawSpr(g, spr, pr.x, pr.y, pr.flip);
    }, g => {
      if (pr.type === 'lamp') { const L2 = pr.light; const fl = lampFlicker(L2, t); if (fl > 0.3) { g.globalAlpha = fl; drawSprE(g, spr, pr.x, pr.y, pr.flip); g.globalAlpha = 1; } }
      else drawSprE(g, spr, pr.x, pr.y, pr.flip);
    }, true);
  }
  // shadows pass list + entities
  const shadows = [];
  // player
  if (G.state === 'play' || G.state === 'over') { drawTumWorld(addDraw, shadows, t); drawCrewWorld(addDraw, shadows, t); }
  if (p.dead <= 0 && G.state !== 'title') {
    shadows.push([p.x, p.y, 6]);
    // Draw the operator above cover and particles, below hostile shots.
    if (G.state !== 'play') addDraw(p.y, g => drawPlayer(g, p, false), g => drawPlayer(g, p, true), true);
  }
  for (const e of G.enemies) {
    if (!inView(e.x, e.y)) continue;
    const s = enemySprite(e), z = e.type === 'wraith' ? 3 + Math.round(Math.sin(e.t * 4) * 1.5) : e.fly ? Math.round(e.z) : e.hz ? Math.round(e.hz) : 0;
    if (e.type === 'aidecoy') { if (Math.floor(t * 12 + e.orbit * 3) % 4 === 0) continue; shadows.push([e.x, e.y, 12]); addDraw(e.y, g => { g.globalAlpha = 0.75; g.drawImage(e.flip ? s.xf : s.xc, Math.round(e.x) - (e.flip ? s.w - s.ox : s.ox), Math.round(e.y - z) - s.oy); g.globalAlpha = 1; }, g => drawSprE(g, s, e.x, e.y - z, e.flip), false); continue; }
    if (e.type === 'scam' && e.state === 'rug' && Math.floor(t * 16) % 2) { addDraw(e.y, g => drawSpr(g, s, e.x, e.y - z, e.flip, true), null, false); continue; }
    const jx = (e.type === 'enforcer' || e.type === 'printer') && (e.state === 'wind' || e.state === 'print') ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0;
    shadows.push([e.x, e.y, e.boss ? 24 : e.type === 'enforcer' ? 11 : e.type === 'scam' ? 4 + Math.floor(e.pump) * 2 : 6]);
    addDraw(e.fly ? e.y + z + 40 : e.y, g => {
      drawSpr(g, s, e.x + jx, e.y - z, e.flip);
      // Keep the original silhouette and attack pose readable through sustained fire.
      if (e.flash > 0) {
        g.globalAlpha = e.burn > 0 ? 0.24 : e.flash === 1 ? 0.32 : 0.58;
        drawSpr(g, s, e.x + jx, e.y - z, e.flip, true);
        g.globalAlpha = 1;
      }
    }, g => drawSprE(g, s, e.x + jx, e.y - z, e.flip), true);
  }
  for (const tu of G.turrets) {
    shadows.push([tu.x, tu.y, 6]);
    addDraw(tu.y, g => { drawSpr(g, ATLAS.turret, tu.x, tu.y); drawSpr(g, ATLAS.weapons.smg.frames[rotIndex(tu.aim)], tu.x, tu.y - 12); }, g => { drawSprE(g, ATLAS.turret, tu.x, tu.y); drawSprE(g, ATLAS.weapons.smg.frames[rotIndex(tu.aim)], tu.x, tu.y - 12); if (tu.flash > 0) drawSpr(g, ATLAS.fx.flash.smg[0], tu.x + Math.cos(tu.aim) * 12, tu.y - 12 + Math.sin(tu.aim) * 12); }, true);
  }
  if (G.buddy && p.dead <= 0) { const b = G.buddy, s = ATLAS.buddy[Math.floor(t * 24) % 4], bz = 16 + Math.round(Math.sin(t * 5) * 2); shadows.push([b.x, b.y, 6]); addDraw(b.y + 30, g => drawSpr(g, s, b.x, b.y - bz), g => drawSprE(g, s, b.x, b.y - bz), false); }
  for (const n of G.nades) { shadows.push([n.x, n.y, 4]); addDraw(n.y, g => drawSpr(g, ATLAS.nade, n.x, n.y - n.z), g => { if (Math.floor(n.t * 16) % 2) drawSprE(g, ATLAS.nade, n.x, n.y - n.z); }, false); }
  for (const k of G.picks) {
    if (!inView(k.x, k.y)) continue;
    const blink = k.life < 5 && Math.floor(t * 8) % 2 === 0; if (blink) continue;
    const s = k.type === 'coin' ? ATLAS.fx.coin[Math.floor(k.t * 10 + Math.abs(k.x)) % 4] : k.type === 'xp' ? ATLAS.fx.xp[Math.floor(k.t * 3 + Math.abs(k.x)) % 7 === 0 ? 1 : 0] : k.type === 'part' ? ATLAS.fx.part : k.type === 'beacon' || k.type === 'magnet' ? progSprite(k, t) : ATLAS.fx.med;
    const bob = k.z > 0 ? Math.round(k.z) : Math.round(Math.sin(k.t * 4 + k.x) * 1 + 1);
    shadows.push([k.x, k.y, 4]);
    addDraw(k.y, g => drawSpr(g, s, k.x, k.y - bob), g => drawSprE(g, s, k.x, k.y - bob), false);
  }
  // Circuit traces sit on the floor, occluded by enemies and props.
  if (G.state === 'play') Visual.traces(ctx, t, camX, camY);
  // shadows (under everything sorted)
  Visual.castShadow(ctx, p);
  for (const [x, y, r] of shadows) { const s = ATLAS.fx.shadow[r] || ATLAS.fx.shadow[6]; ctx.globalAlpha = 0.5; drawSpr(ctx, s, x, y + 1); }
  ctx.globalAlpha = 1;
  // ---- puddle reflections (masked, pixel-exact)
  if (Visual.level) drawReflections(camX, camY);
  // ---- ground telegraphs (unlit pass later too)
  L.sort((a, b) => a.y - b.y);
  for (const d of L) d.fn(ctx);
  // projectiles (bodies)
  for (const b of G.proj) if (b.kind !== 'flame' && inView(b.x,b.y,4)) drawProj(ctx, b);
  // non-emissive particles
  for (const q of G.parts) {
    if (q.em || !inView(q.x, q.y - q.z, 8)) continue;
    const x = Math.round(q.x), y = Math.round(q.y - q.z);
    if (q.kind === 'bill') { drawSpr(ctx, ATLAS.fx.bill[Math.floor(q.flutter) % 2], x, y); continue; }
    if (q.kind === 'debris') { drawSpr(ctx, q.spr, x, y); continue; }
    if (q.kind === 'smoke') { ctx.globalAlpha = clamp(q.life / q.max, 0, 1) * 0.55; ctx.fillStyle = PAL[q.col]; ctx.fillRect(x, y, q.size, q.size); ctx.globalAlpha = 1; continue; }
    ctx.fillStyle = PAL[q.col]; ctx.fillRect(x, y, q.size, q.kind === 'casing' ? 1 : q.size);
  }
  // ---- roofs (occlusion fade when operator is beneath)
  for (const r of World.roofs) {
    const under = p.dead <= 0 && p.x > r.x - 4 && p.x < r.x + r.w + 4 && p.y > r.y - r.H + 6 && p.y < r.y + r.h + 8;
    r.alpha = lerp(r.alpha, under ? 0.22 : 1, 0.15);
    ctx.globalAlpha = r.alpha; ctx.drawImage(r.spr.c, r.x, r.y - r.H); ctx.globalAlpha = 1;
  }
  // ---- LIGHTING (multiply)
  drawLighting(camX, camY);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(LIT, 0, 0);
  if (DAYLIFT > 0.02) { // daylight: lift the night-painted palette toward a bright, slightly hazy day
    const ash = Weather.kind === 'storm' && stormOf().style === 'ash', snow = World.stage.id === 'us';
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = DAYLIFT * 0.18; ctx.fillStyle = ash ? 'rgb(104,70,48)' : snow ? 'rgb(96,102,114)' : 'rgb(92,86,72)'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1;
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, -camX, -camY);
  // ---- EMISSIVE pass (unaffected by darkness)
  drawTumFx(ctx, t); drawCrewFx(ctx, t);
  ctx.drawImage(World.facadeE, 0, 0);
  for (const s of World.signs) { const f = signFlicker(s, t); if (f < 1) { ctx.globalAlpha = 1 - f; ctx.fillStyle = PAL[C.K]; ctx.fillRect(s.x - 18, s.y - 7, 36, 13); ctx.globalAlpha = 1; } }
  for (const d of L) if (d.efn) d.efn(ctx);
  for (const r of World.roofs) { ctx.globalAlpha = r.alpha; if (r.spr.e) ctx.drawImage(r.spr.e, r.x, r.y - r.H); ctx.globalAlpha = 1; }
  Visual.neon(ctx, t, camX, camY);
  drawSkills(ctx, t);
  for (const b of G.proj) if (b.owner !== 'e' && inView(b.x, b.y - b.z, 24)) drawProjGlow(ctx, b);
  for (const q of G.parts) {
    if (!q.em || !inView(q.x, q.y - q.z, 8)) continue;
    ctx.fillStyle = PAL[q.col];
    if (q.kind === 'smoke') { ctx.globalAlpha = clamp(q.life / q.max, 0, 1); ctx.fillRect(Math.round(q.x) - 1, Math.round(q.y - q.z) - 1, q.size, q.size); ctx.globalAlpha = 1; }
    else ctx.fillRect(Math.round(q.x), Math.round(q.y - q.z), q.size, q.size);
  }
  for (const a of G.arcs) Visual.bolt(ctx, a, camX, camY);
  Combat.impacts(ctx, camX, camY);
  for (const bm of G.beams) {
    if (bm.rail) { Combat.rail(ctx, bm); continue; }
    const k = bm.life / bm.max, w = Math.max(1, Math.round(bm.w * (0.4 + k)));
    const c1 = bm.col === 'rd' ? C.RD : bm.col === 'mg' ? C.MAG : C.CY, c2 = bm.col === 'rd' ? C.RD2 : bm.col === 'mg' ? C.PNK : C.CY2;
    ctx.fillStyle = PAL[c1]; pxLine(ctx, bm.x0, bm.y0 - Math.floor(w / 2), bm.x1, bm.y1 - Math.floor(w / 2), w + 1);
    ctx.fillStyle = PAL[k > 0.5 ? C.WHITE : c2]; pxLine(ctx, bm.x0, bm.y0, bm.x1, bm.y1, Math.max(1, w - 1));
  }
  for (const s of G.swings) Visual.swing(ctx, s);
  // rings
  for (const r of G.rings) {
    if (r.style) { Combat.ring(ctx, r); continue; }
    const k = r.t / r.life; ctx.fillStyle = PAL[k < 0.4 ? C.WHITE : r.col];
    pxRing(ctx, r.x, r.y, r.max * easeOut(k), 0.62, k > 0.6 ? 2 : 0);
  }
  // Keep hostile warnings above decorative blasts, and incoming shots above the operator.
  drawTelegraphs(ctx, t);
  Visual.operator(ctx, p, t);
  // muzzle flash
  Combat.muzzle(ctx, p);
  for (const b of G.proj) if (b.owner === 'e' && inView(b.x, b.y - b.z, 16)) drawProjGlow(ctx, b);
  // enemy hp bars (visor HUD)
  if (p.helmet) for (const e of G.enemies) {
    if (e.hp >= e.maxhp || e.boss) continue; const z = e.type === 'drone' ? e.z : 0, w = e.type === 'enforcer' ? 20 : 12, top = e.y - z - (e.type === 'enforcer' ? 38 : e.type === 'drone' ? 14 : 28);
    ctx.fillStyle = PAL[C.K]; ctx.fillRect(Math.round(e.x - w / 2) - 1, Math.round(top) - 1, w + 2, 4);
    ctx.fillStyle = PAL[C.RD1]; ctx.fillRect(Math.round(e.x - w / 2), Math.round(top), w, 2);
    ctx.fillStyle = PAL[C.CY]; ctx.fillRect(Math.round(e.x - w / 2), Math.round(top), Math.max(0, Math.round(w * e.hp / e.maxhp)), 2);
  }
  // pickups magnet glints & damage pops
  Visual.pops(ctx, camX, camY);
  // ---- rain (screen space)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  Visual.atmosphere(ctx, camX, camY, t);
  drawRain(ctx, camX, camY, t);
  ctx.drawImage(VIG, 0, 0);
  // halving tint / hurt flash
  if (G.halvingFx > 0) { ctx.globalAlpha = G.halvingFx * 0.35 * (0.6 + 0.4 * Math.sin(t * 14)); ctx.fillStyle = PAL[C.RD1]; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
  if (G.hurtFx > 0) {
    ctx.globalAlpha = G.hurtFx; ctx.fillStyle = PAL[C.RD];
    ctx.fillRect(0, 0, VW, 2); ctx.fillRect(0, VH - 2, VW, 2);
    ctx.fillRect(0, 2, 3, VH - 4); ctx.fillRect(VW - 3, 2, 3, VH - 4);
    ctx.globalAlpha = 1;
  }
  // ---- UI
  if (G.state === 'title') drawTitle(ctx, t);
  else if (G.state === 'vault') { drawTitle(ctx, t); drawVault(ctx, t); }
  else if (G.state === 'stages') drawStages(ctx, t);
  else if (G.state === 'crew') drawCrewSel(ctx, t);
  else { drawHUD(ctx, t, camX, camY); drawTouchUI(ctx, t); if (G.terminal) drawTerminal(ctx, t); if (G.cards) drawLevelUp(ctx, t); if (G.state === 'over') drawGameOver(ctx, t); if (G.state === 'win') drawWin(ctx, t); }
  if (G.state === 'over' && G.overT > 1.2) { drawZapButton(ctx, t); drawShareButton(ctx, t); }
  if (G.zap) { if (G.state === 'title' || G.state === 'over') drawZap(ctx, t); else G.zap = null; }
  drawFsButton(ctx, t);
  // crosshair
  if (Touch.on) { /* no cursor on touch */ }
  else if (G.state !== 'title' && G.state !== 'vault' && G.state !== 'stages' && G.state !== 'crew') {
    if (G.terminal || G.cards || G.state === 'over' || G.state === 'win') { drawCursor(ctx); }
    else {
      const ex = p.reloading > 0 ? 2 : Math.round(p.recoil); const cs = ATLAS.fx.cross;
      const cx = Math.round(Input.vx), cy = Math.round(Input.vy);
      if (ex) { ctx.fillStyle = PAL[C.K]; } drawSpr(ctx, cs, cx, cy);
      if (p.reloading > 0) { const k = 1 - p.reloading / p.reloadMax; ctx.fillStyle = PAL[C.K]; ctx.fillRect(cx - 9, cy + 8, 19, 4); ctx.fillStyle = PAL[C.CY]; ctx.fillRect(cx - 8, cy + 9, Math.round(17 * k), 2); }
    }
  } else drawCursor(ctx);
}
function drawCursor(ctx) { const x = Math.round(Input.vx), y = Math.round(Input.vy); ctx.fillStyle = PAL[C.K]; ctx.fillRect(x - 1, y - 1, 3, 9); ctx.fillRect(x - 1, y - 1, 7, 3); ctx.fillStyle = PAL[C.WHITE]; ctx.fillRect(x, y, 1, 7); ctx.fillRect(x, y, 5, 1); ctx.fillRect(x + 1, y + 1, 2, 2); }

function lampFlicker(L, t) {
  const n = Math.sin(t * 13 + L.ph * 7) + Math.sin(t * 31 + L.ph) * 0.6;
  if (L.ph < 3) return (n > 1.2 || (Math.sin(t * 0.7 + L.ph) > 0.85 && hash2(Math.floor(t * 24), 1, L.ph * 100) < 0.5)) ? 0.15 : 1; // two bad lamps
  return 0.92 + 0.08 * Math.sin(t * 50 + L.ph);
}
function signFlicker(s, t) { return (Math.sin(t * 2.3 + s.flick * 20) > 0.96 && hash2(Math.floor(t * 24), s.x, s.y) < 0.6) ? 0.2 : 1; }

function drawPlayer(g, p, em) {
  const spr = playerFrame(p), flip = p.flip;
  const white = p.flash > 0;
  const W = ATLAS.weapons[p.meleeT > 0 ? 'baton' : p.weapon];
  let ang = p.aim; if (p.meleeT > 0) ang = p.aim + (1 - p.meleeT / 0.18) * 2.2 - 1.1;
  const ws = W.frames[rotIndex(ang)];
  const gx = p.x + gripOffset(p) - Math.round(Math.cos(p.aim) * p.recoil), gy = p.y - 11 - Math.round(Math.sin(p.aim) * p.recoil * 0.5);
  const bodyKick = p.recoil > 1.5 ? -Math.sign(Math.cos(p.aim)) : 0;
  const dw = () => em ? drawSprE(g, ws, gx, gy) : drawSpr(g, ws, gx, gy, false, white);
  const db = () => em ? drawSprE(g, spr, p.x + bodyKick, p.y, flip) : drawSpr(g, spr, p.x + bodyKick, p.y, flip, white);
  if (p.dir === 1 || p.dir === 4) { dw(); db(); } else { db(); dw(); }
}
function enemySprite(e) {
  const s2 = enemySprite2(e); if (s2) return s2;
  const el = e.elite ? 1 : 0;
  if (e.type === 'wraith') return ATLAS.wraith[el][Math.floor(e.t * 7) % 4];
  if (e.type === 'drone') return ATLAS.drone[el][Math.floor(e.t * 24) % 2];
  if (e.type === 'printer') { const A = ATLAS.printer; return e.state === 'print' ? A.print : (e.state === 'wind' || e.state === 'slam') ? A.slam : A.walk[Math.floor(e.t * 4) % 4]; }
  if (e.type === 'cbdc') return ATLAS.cbdc[(e.phase || 1) - 1][Math.floor(e.t * 6) % 4];
  const A = ATLAS.enforcer[el];
  if (e.state === 'wind') return A.wind; if (e.state === 'slam') return A.slam;
  return A.walk[Math.floor(e.t * 5) % 4];
}
function drawProj(ctx, b) { /* bodies are drawn in emissive pass; ground shadow dot here */ ctx.fillStyle = PAL[C.K]; ctx.globalAlpha = 0.4; ctx.fillRect(Math.round(b.x), Math.round(b.y), 2, 1); ctx.globalAlpha = 1; }
function drawProjGlow(ctx, b) {
  const x = Math.round(b.x), y = Math.round(b.y - b.z);
  if (b.owner === 'p' && GUN_ART[b.wpn]) { Combat.projectile(ctx,b,x,y); return; }
  const sp = Math.hypot(b.vx, b.vy) || 1, dx = b.vx / sp, dy = b.vy / sp;
  if (b.owner === 'e') {
    ctx.fillStyle = PAL[C.K]; ctx.fillRect(x - 3, y - 2, 7, 5); ctx.fillRect(x - 2, y - 3, 5, 7);
    ctx.fillStyle = PAL[b.kind === 'bolt' ? C.RD2 : b.kind === 'qbit' ? C.MAG : C.RD];
    ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillRect(x - 1, y - 2, 3, 5);
  }
  if (b.kind === 'pulse') { ctx.fillStyle = PAL[C.CY]; pxLine(ctx, x - dx * 7, y - dy * 7, x, y); ctx.fillStyle = PAL[C.CY2]; pxLine(ctx, x - dx * 3, y - dy * 3, x, y); ctx.fillStyle = PAL[C.WHITE]; ctx.fillRect(x, y, 1, 1); }
  else if (b.kind === 'spark') { ctx.fillStyle = PAL[C.OR2]; pxLine(ctx, x - dx * 5, y - dy * 5, x, y); ctx.fillStyle = PAL[C.OR3]; ctx.fillRect(x, y, 1, 1); }
  else if (b.kind === 'bill') { ctx.fillStyle = PAL[C.GR1]; ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillStyle = PAL[C.GR]; ctx.fillRect(x - 1, y - 1, 3, 2); ctx.fillStyle = PAL[C.GR2]; ctx.fillRect(x, y - 1, 1, 1); }
  else if (b.kind === 'qbit') { const c = Math.floor(G.t * 20 + b.x) % 2; ctx.fillStyle = PAL[c ? C.PU1 : C.CY1]; ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillRect(x - 1, y - 2, 3, 5); ctx.fillStyle = PAL[c ? C.MAG : C.CY]; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = PAL[C.WHITE]; ctx.fillRect(x, y, 1, 1); }
  else if (b.kind === 'pred') { ctx.fillStyle = PAL[C.CY1]; pxLine(ctx, x - dx * 6, y - dy * 6, x, y); ctx.fillStyle = PAL[C.CY2]; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); ctx.fillStyle = PAL[C.WHITE]; ctx.fillRect(x, y, 1, 1); }
  else if (b.kind === 'orb') { ctx.fillStyle = PAL[C.RD1]; ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillRect(x - 1, y - 2, 3, 5); ctx.fillStyle = PAL[C.RD2]; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = PAL[C.WHITE]; ctx.fillRect(x, y, 1, 1); }
  else { ctx.fillStyle = PAL[C.RD]; pxLine(ctx, x - dx * 6, y - dy * 6, x, y); ctx.fillStyle = PAL[C.RD2]; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); ctx.fillStyle = PAL[C.WHITE]; ctx.fillRect(x, y, 1, 1); }
}
function drawTelegraphs(ctx, t) {
  drawTelegraphs2(ctx, t);
  for (const e of G.enemies) {
    if (e.type === 'drone' && e.state === 'lock') {
      const sx = e.x, sy = e.y - e.z + 2, a = Math.atan2(e.lockY - sy, e.lockX - sx), L = 240;
      const late = e.st < 0.3;
      ctx.fillStyle = PAL[late ? C.RD2 : C.RD];
      if (late) {
        ctx.fillStyle = PAL[C.RD0]; ctx.globalAlpha = 0.72;
        pxLine(ctx, sx - 1, sy - 1, sx + Math.cos(a) * L - 1, sy + Math.sin(a) * L - 1, 3);
      }
      ctx.globalAlpha = late ? 1 : 0.72;
      ctx.fillStyle = late ? '#ff9999' : '#ff495d';
      pxRing(ctx, e.lockX, e.lockY, late ? 5 : 8, 1, 2);
      pxLine(ctx, sx, sy, sx + Math.cos(a) * L, sy + Math.sin(a) * L, 1, late ? 0 : 3, Math.floor(t * 40)); ctx.globalAlpha = 1;
      ctx.fillStyle = PAL[C.WHITE]; ctx.fillRect(Math.round(e.lockX) - 1, Math.round(e.lockY), 3, 1); ctx.fillRect(Math.round(e.lockX), Math.round(e.lockY) - 1, 1, 3);
    }
    if (e.type === 'cbdc' && (e.state === 'beam' && !e.fired || e.state === 'dash' && !e.dashing)) {
      const sx = e.x, sy = e.y, a = Math.atan2(e.lockY - sy, e.lockX - sx), L = e.state === 'beam' ? 420 : dist(sx, sy, e.lockX, e.lockY);
      ctx.fillStyle = PAL[e.st < 0.4 ? C.RD2 : C.RD1]; if (e.st < 0.4 || Math.floor(t * 20) % 2) pxLine(ctx, sx, sy, sx + Math.cos(a) * L, sy + Math.sin(a) * L, e.st < 0.4 ? 2 : 1, e.st < 0.4 ? 0 : 4, Math.floor(t * 40));
      ctx.fillStyle = PAL[C.RD2]; pxLine(ctx, sx, sy - e.z - 30, sx, sy, 1, 2);
    }
    if (e.type === 'cbdc' && e.state === 'ring' && Math.floor(t * 16) % 2) { ctx.fillStyle = PAL[C.RD2]; pxRing(ctx, e.x, e.y, 30 * (1 - e.st / 0.7) + 6, 0.62); }
    if (e.type === 'printer' && e.state === 'wind') { const k = 1 - e.st / 0.9; ctx.fillStyle = PAL[C.GR1]; pxRing(ctx, e.x, e.y, 64, 0.62, 2); ctx.fillStyle = PAL[Math.floor(t * 20) % 2 ? C.GR2 : C.RD2]; pxRing(ctx, e.x, e.y, 64 * k, 0.62); }
    if (e.type === 'printer' && e.state === 'print') { ctx.fillStyle = PAL[C.GR2]; pxRing(ctx, e.x, e.y, 22 + Math.sin(t * 20) * 3, 0.62, 2); }
    if (e.type === 'enforcer' && e.state === 'wind') {
      const R = e.elite ? 60 : 48, k = 1 - e.st / 1.05;
      ctx.fillStyle = PAL[C.RD1]; pxRing(ctx, e.x, e.y, R, 0.62, 2);
      ctx.fillStyle = PAL[Math.floor(t * 20) % 2 ? C.RD2 : C.RD]; pxRing(ctx, e.x, e.y, R * k, 0.62);
      if (k > 0.5) { ctx.fillStyle = PAL[C.RD]; pxRing(ctx, e.x, e.y, R * k - 2, 0.62); }
    }
  }
}

function drawReflections(camX, camY) {
  const rx = RX; rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'source-over'; rx.clearRect(0, 0, VW, VH);
  let any = false;
  rx.setTransform(1, 0, 0, 1, -camX, -camY);
  const p = G.player, t = G.t;
  for (const pd of World.puddles) {
    if (pd.x + pd.rx < camX || pd.x - pd.rx > camX + VW || pd.y + pd.ry < camY || pd.y - pd.ry - 60 > camY + VH) continue;
    any = true;
    const near = (x, y) => Math.abs(x - pd.x) < pd.rx + 24 && y > pd.y - pd.ry - 70 && y < pd.y + pd.ry;
    const refl = (spr, x, y, flip, e = false) => { rx.save(); rx.translate(0, Math.round(y) * 2 + 1); rx.scale(1, -1); (e ? drawSprE : drawSpr)(rx, spr, x, Math.round(y), flip); rx.restore(); };
    for (const pr of World.props) if (pr.spr && !pr.off && near(pr.x, pr.y)) { refl(pr.spr, pr.x, pr.y, pr.flip); if (pr.type === 'lamp' || (pr.type === 'node' && pr.spr === ATLAS.props.node)) refl(pr.spr, pr.x, pr.y, pr.flip, true); }
    for (const e of G.enemies) if (near(e.x, e.y)) refl(enemySprite(e), e.x, e.y - (e.fly ? -e.z : 0), e.flip);
    if (p.dead <= 0 && near(p.x, p.y)) refl(playerFrame(p), p.x, p.y, p.flip);
  }
  if (!any) return;
  // Limit the mirrored layer to the current district's puddles.
  rx.setTransform(1, 0, 0, 1, 0, 0);
  rx.globalCompositeOperation = 'destination-in';
  rx.drawImage(PMASK, camX, camY, VW, VH, 0, 0, VW, VH);
  rx.globalCompositeOperation = 'source-over';
  SX.globalAlpha = 0.32 + Weather.k * 0.12;
  SX.drawImage(REF, camX, camY); SX.globalAlpha = 1;
}

let DAYLIFT = 0;
// the floor is painted for night; a gamma-lifted, warmer copy is cross-faded in by day
function dayFloor() {
  const W = World; if (W._dayFor === W.floor) return W._day;
  const [c, x] = mkCanvas(W.floor.width, W.floor.height); x.drawImage(W.floor, 0, 0);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data, lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) lut[v] = Math.round(255 * Math.pow(v / 255, 0.6));
  for (let i = 0; i < d.length; i += 4) { let r = lut[d[i]] * 1.05 + 4, g = lut[d[i + 1]] * 1.01, b = lut[d[i + 2]] * 0.92; const y = (r + g + b) / 3; d[i] = y + (r - y) * 1.35; d[i + 1] = y + (g - y) * 1.35; d[i + 2] = y + (b - y) * 1.35; }
  x.putImageData(im, 0, 0); W._day = c; W._dayFor = W.floor; return c;
}
function drawLighting(camX, camY) {
  const g = LX, t = G.t, p = G.player;
  // ambient: night slate → halving amber/crimson
  const A = [[62, 70, 118], [112, 64, 48], [116, 44, 54], [96, 36, 70]];
  const a0 = Math.floor(G.ambT), a1 = Math.min(3, a0 + 1), k = G.ambT - a0;
  const SA = World.stage.amb, wk = 1 - 0.2 * Weather.k, fl = Weather.flash * Weather.flash * 150;
  const dl = G.state === 'play' || G.state === 'over' ? DayNight.day() : 0, gold = G.state === 'play' ? DayNight.golden() : 0, ov = 1 - 0.38 * Weather.k * (Weather.kind === 'storm' && stormOf().style === 'ash' ? 1.4 : 1);
  DAYLIFT = dl * (1 - 0.45 * Weather.k);
  const DAY = [213, 240, 255], GOLD = [60, 18, -40], HV = G.epoch > 0 ? [1.06, 0.9, 0.82] : [1, 1, 1];
  const amb = [0, 1, 2].map(i => clamp(Math.round(lerp(lerp(A[a0][i], A[a1][i], k) * SA[i] * wk, (DAY[i] * ov + GOLD[i] * gold) * HV[i] * lerp(1, SA[i], 0.25), dl) + gold * GOLD[i] * 0.4 * (1 - dl) + fl * (i === 2 ? 1.1 : 0.9)), 0, 255));
  const lampK = 1 - dl * 0.85;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = `rgb(${amb[0]},${amb[1]},${amb[2]})`; g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = 'lighter';
  const soft = [32, 68, 110][Visual.level], hard = [68, 120, 200][Visual.level];
  let nL = 0; // light budget: past 110 lights, drop the small ones (pickups, sparks) first
  const L = (x, y, r, col, int = 1) => {
    const sx = Math.round(x - camX), sy = Math.round(y - camY); if (sx + r < 0 || sy + r < 0 || sx - r > VW || sy - r > VH) return;
    if (nL >= hard || (nL >= soft && r < 24)) return;
    nL++;
    const s = Light.spr(Math.round(r / 2) * 2, col);
    while (int > 0) { g.globalAlpha = Math.min(1, int); g.drawImage(s, sx - s.width / 2, sy - s.height / 2); int -= 1; }
  };
  nodeLights(L, t); tumLights(L); crewLights(L);
  L(World.terminal.x, World.terminal.y - 8, 40, 'cy', 0.8);
  for (const pr of World.props) if (pr.type === 'rack') L(pr.x, pr.y - 10, 28, 'gr', 0.35);
  // street lamps
  for (const lp of World.lamps) { const f = lampFlicker(lp.light, t) * lampK; L(lp.light.x, lp.light.y - 4, 104, G.epoch > 0 && lp.light.col === 'or' ? 'am' : lp.light.col, f * 2); L(lp.light.head.x + 5, lp.light.head.y + 6, 18, lp.light.col, f * 0.8); }
  // neon signs spill onto the sidewalk
  for (const s of World.signs) { const f = signFlicker(s, t); const col = s.col === C.MAG ? 'mg' : s.col === C.CY ? 'cy' : s.col === C.RD2 ? 'rd' : 'or'; L(s.x, s.y + 20, 56, col, 0.7 * f); }
  for (const r of World.roofs) L(r.x + r.w / 2, r.y + r.h - r.H + 10, Math.min(70, r.w * 0.6), r.style === 'market' ? 'mg' : r.style === 'bus' ? 'cy' : 'or', 0.3 * r.alpha + 0.15);
  // operator: personal glow + directional flashlight cone
  for (const pr of World.props) if (pr.type === 'landmark' || pr.type === 'flagpole' || pr.type === 'torii' || pr.type === 'vending') L(pr.x, pr.y - (pr.type === 'landmark' ? 40 : 20), pr.type === 'landmark' ? 120 : 40, pr.type === 'vending' ? 'cy' : 'or', pr.type === 'landmark' ? 0.55 : 0.3);
  if (p.dead <= 0 && G.state !== 'title') {
    L(p.x, p.y - 8, 44, 'wh', 0.75);
    const cone = Light.coneSpr(p.helmet);
    g.save(); g.globalAlpha = 1 - dl * 0.7;
    g.translate(Math.round(p.x - camX), Math.round(p.y - 10 - camY));
    g.rotate(rotIndex(p.aim) * Math.PI / 16);
    g.drawImage(cone, 0, -cone.height / 2); g.restore();
    if (p.helmet) { g.globalAlpha = 0.5; L(p.x, p.y - 14, 20, 'cy', 0.5); }
  }
  // dynamic lights
  for (const f of G.flashes) L(f.x, f.y, f.r, f.col, f.int * (f.life / f.max));
  // A stream shares lights. Its individual flames still render at every quality level.
  let flameLights = 0;
  for (const b of G.proj) {
    if (b.kind === 'flame' && flameLights++ % (Visual.level === 2 ? 2 : 4)) continue;
    const light = GUN_ART[b.wpn]?.light || (b.kind === 'bill' ? 'gr' : b.kind === 'qbit' ? 'mg' : b.kind === 'pred' ? 'cy' : b.owner === 'e' ? 'rd' : b.kind === 'pulse' ? 'cy' : 'or');
    const radius = b.kind === 'pellet' ? 14 : b.kind === 'shell' || b.kind === 'flame' ? 18 : 22;
    L(b.x, b.y - b.z, radius, light, 0.7);
  }
  for (const bm of G.beams) { const n = 6; for (let i = 0; i <= n; i++) L(lerp(bm.x0, bm.x1, i / n), lerp(bm.y0, bm.y1, i / n), 34, bm.col, bm.life / bm.max); }
  for (const tu of G.turrets) L(tu.x, tu.y - 8, 26, 'cy', 0.45);
  if (G.buddy && p.dead <= 0) L(G.buddy.x, G.buddy.y - 16, 26, 'or', 0.5);
  for (const e of G.enemies) {
    if (enemyLights2(e, L)) continue;
    if (e.type === 'wraith') L(e.x, e.y - 10, 22, e.elite ? 'mg' : 'gr', 0.45);
    else if (e.type === 'drone') { L(e.x, e.y - e.z, 20, 'rd', 0.5); if (e.state === 'lock') L(e.lockX, e.lockY, 16, 'rd', 0.9); }
    else if (e.type === 'printer') { L(e.x, e.y - 20, 70, 'gr', 0.7); if (e.state === 'wind') L(e.x, e.y, 70, 'rd', 1 - e.st); }
    else if (e.type === 'cbdc') { L(e.x, e.y - e.z - 30, 110, 'rd', 0.9); L(e.x, e.y, 50, 'rd', 0.4); if ((e.state === 'beam' || e.state === 'dash') && !e.fired) L(e.lockX, e.lockY, 26, 'rd', 1); }
    else { L(e.x, e.y - 24, 24, 'rd', 0.5); if (e.state === 'wind') L(e.x, e.y, 60, 'rd', 1 - e.st); }
  }
  skillLights(L);
  for (const k of G.picks) L(k.x, k.y - 3, k.type === 'coin' || k.type === 'xp' ? 12 : k.type === 'beacon' ? 30 : 18, k.type === 'coin' || k.type === 'beacon' ? 'or' : k.type === 'magnet' ? 'cy' : k.type === 'part' || k.type === 'xp' ? 'cy' : 'rd', 0.6);
  if (Visual.level === 2) for (const q of G.parts) if (q.em && q.kind === 'smoke') L(q.x, q.y - q.z, 12, 'or', 0.4 * q.life / q.max);
  for (const a of G.arcs) { const m = a.pts[a.pts.length >> 1]; L(m[0], m[1], 30, a.violet ? 'vi' : 'cy', 0.8); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

// ---- rain: pixel streaks with world-anchored splashes
const RAIN = [];
for (let i = 0; i < 260; i++) RAIN.push({ x: Math.random() * (VW + 60), y: Math.random() * VH, s: rnd(260, 360), l: rndi(3, 6), z: Math.random() });
const SPLASH = [], FOGC = {};
function fogDither(ci) { if (FOGC[ci]) return FOGC[ci]; const [c, x] = mkCanvas(VW, VH); x.fillStyle = PAL[ci]; for (let y = 0; y < VH; y += 2) for (let i = (y >> 1) & 1; i < VW; i += 2) x.fillRect(i, y, 1, 1); return (FOGC[ci] = c); }
function drawRain(ctx, camX, camY, t) {
  const dt = Visual.dt;
  if (World.stage.weather !== 'rain' && drawWeather(ctx, camX, camY, t, World.stage.weather) && Weather.k < 0.5) return;
  const S = Weather.kind === 'storm' ? stormOf() : null, sty = S ? S.style : 'rain';
  const nR = Math.round([76, 150, RAIN.length][Visual.level] * Weather.k), wind = S ? S.wind : 0.18, vs = sty === 'rain' ? 1 : sty === 'snow' ? 0.28 : 0.2;
  if (sty !== 'rain') {
    for (let ri = 0; ri < nR; ri++) {
      const r = RAIN[ri];
      r.y += r.s * vs * dt; r.x -= r.s * vs * wind * 2.5 * dt + Math.sin(t * 2 + ri) * 0.3;
      if (r.y > VH) { r.y = -4; r.x = Math.random() * (VW + 60); }
      if (r.x < -4) r.x += VW + 60;
      const big = r.z > 0.75;
      ctx.globalAlpha = sty === 'snow' ? 0.55 + r.z * 0.4 : 0.45 + r.z * 0.4;
      ctx.fillStyle = PAL[sty === 'snow' ? (r.z > 0.5 ? C.WHITE : C.PALE) : (r.z > 0.85 ? (Math.sin(t * 8 + ri) > 0 ? C.OR3 : C.OR2) : r.z > 0.4 ? C.SL4 : C.SL3)];
      ctx.fillRect(Math.round(r.x), Math.round(r.y), big ? 2 : 1, big ? 2 : 1);
    }
    if (Weather.k > 0.6) { ctx.globalAlpha = (Weather.k - 0.6) * (sty === 'snow' ? 0.35 : 0.3); ctx.drawImage(fogDither(sty === 'snow' ? C.PALE : C.BR1), 0, 0); }
    ctx.globalAlpha = 1; return;
  }
  for (let ri = 0; ri < nR; ri++) {
    const r = RAIN[ri];
    r.y += r.s * dt; r.x -= r.s * wind * dt;
    if (r.y > VH) { r.y = -6; r.x = Math.random() * (VW + 60); if (Math.random() < 0.35) SPLASH.push({ x: Math.random() * VW + camX, y: Math.random() * VH + camY, t: 0 }); }
    if (r.x < -4) r.x += VW + 60;
    ctx.fillStyle = PAL[r.z > 0.7 ? C.SL6 : C.SL5]; ctx.globalAlpha = r.z > 0.7 ? 0.55 : 0.3;
    const x = Math.round(r.x), y = Math.round(r.y);
    ctx.fillRect(x, y - Math.min(r.l, 5) + 1, 1, Math.min(r.l, 5));
    if (r.l > 5) ctx.fillRect(x + 1, y - r.l + 1, 1, r.l - 5);
  }
  ctx.globalAlpha = 0.6; ctx.fillStyle = PAL[C.SL6];
  for (const s of SPLASH) {
    s.t += dt; const x = Math.round(s.x - camX), y = Math.round(s.y - camY), f = Math.floor(s.t * 20);
    if (f === 0) ctx.fillRect(x, y, 1, 1); else if (f === 1) { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); } else if (f === 2) { ctx.fillRect(x - 2, y, 1, 1); ctx.fillRect(x + 2, y, 1, 1); }
  }
  ctx.globalAlpha = 1;
  for (let i = SPLASH.length - 1; i >= 0; i--) if (SPLASH[i].t > 0.15) SPLASH.splice(i, 1);
}

// ============================================================================
// HUD / UI panels
// ============================================================================
function panel(ctx, x, y, w, h, edge = C.CY1, bg = C.MID, a = 0.88) {
  if (ctx === SX && a >= 0.85 && TXQ.length) txOcclude(x, y, w, h);
  ctx.globalAlpha = a; ctx.fillStyle = PAL[bg]; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
  ctx.fillStyle = PAL[C.K]; ctx.fillRect(x - 1, y - 1, w + 2, 1); ctx.fillRect(x - 1, y + h, w + 2, 1); ctx.fillRect(x - 1, y, 1, h); ctx.fillRect(x + w, y, 1, h);
  ctx.fillStyle = PAL[edge]; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillStyle = PAL[C.CY2]; for (const [cx, cy] of [[x, y], [x + w - 3, y], [x, y + h - 1], [x + w - 3, y + h - 1]]) ctx.fillRect(cx, cy, 3, 1);
}
function bar(ctx, x, y, w, h, k, col, back = C.RD0, seg = 0) {
  ctx.fillStyle = PAL[C.K]; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = PAL[back]; ctx.fillRect(x, y, w, h);
  const fw = Math.round(w * clamp(k, 0, 1)); ctx.fillStyle = PAL[col]; ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, fw, 1);
  if (seg) { ctx.fillStyle = PAL[C.K]; for (let i = seg; i < w; i += seg) ctx.fillRect(x + i, y, 1, h); }
}
function drawHUD(ctx, t, camX, camY) {
  drawRadar(ctx, t, camX, camY);
  drawTumHUD(ctx, t); drawCrewHUD(ctx, t);
  const p = G.player, N = G.nodeS, F = ATLAS.fx;
  // --- XP bar (full width, survivor-style)
  { const k = p.xp / xpNeed(p.lvl); ctx.fillStyle = PAL[C.K]; ctx.fillRect(0, 0, VW, 3); ctx.fillStyle = PAL[C.CY0]; ctx.fillRect(0, 0, VW, 2); ctx.fillStyle = PAL[C.CY]; ctx.fillRect(0, 0, Math.round(VW * k), 2); ctx.fillStyle = PAL[C.CY2]; ctx.fillRect(Math.max(0, Math.round(VW * k) - 2), 0, 2, 2); }
  // --- operator (top-left)
  panel(ctx, 4, 4, 122, 38);
  ctx.drawImage(F.icoHeart, 9, 9); bar(ctx, 19, 10, 100, 4, p.hp / p.maxhp, p.hp / p.maxhp < 0.3 && Math.floor(t * 6) % 2 ? C.RD2 : C.RD, C.RD0, 10);
  text(ctx, WEAPONS[p.weapon].name + (p.wl[p.weapon] > 1 ? ' +' + (p.wl[p.weapon] - 1) : ''), 9, 18, C.CY2);
  const mag = playerMag(p, p.weapon), am = p.ammo[p.weapon];
  if (p.reloading > 0) { text(ctx, 'RELOADING', 9, 29, Math.floor(t * 8) % 2 ? C.OR2 : C.BTC); bar(ctx, 66, 31, 52, 3, 1 - p.reloading / p.reloadMax, C.CY, C.SL1); }
  else {
    // A segmented gauge keeps 140+ rounds readable without per-round draws.
    const ink = am / mag < 0.25 ? PAL[C.RD2] : GUN_ART[p.weapon].hot;
    const cells = Math.min(18, mag), pitch = Math.floor(108 / cells);
    for (let i = 0; i < cells; i++) {
      const x = 9 + i * pitch, fill = clamp(am * cells / mag - i, 0, 1);
      ctx.fillStyle = PAL[C.SL2]; ctx.fillRect(x, 30, pitch - 1, 4);
      if (fill > 0) {
        ctx.fillStyle = ink; ctx.fillRect(x, 30, Math.ceil((pitch - 1) * fill), 4);
      }
    }
  }
  // weapon slots
  WEAPON_ORDER.forEach((w, i) => { const x = 4 + i * 10, y = 45; panel(ctx, x, y, 9, 10, p.weapon === w ? C.BTC : C.SL3, C.K, 0.7); text(ctx, String(i + 1), x + 3, y + 2, p.owned[w] ? (p.weapon === w ? C.OR3 : C.PALE) : C.SL3, 'l', 1, -1); });
  panel(ctx, 100, 45, 26, 10, C.CY, C.K, 0.7); text(ctx, 'LV' + p.lvl, 102, 47, C.CY2, 'l', 1, -1);
  // skill pips
  Object.keys(SKILLS).forEach((id, i) => { const l = p.skills[id] || 0; if (!l) return; const x = 4 + i * 30, y = 58; panel(ctx, x, y, 28, 9, SKILLS[id].col, C.K, 0.6); text(ctx, p.evo[id] ? id.slice(0, 2) + '*' : id.slice(0, 2) + l, x + 3, y + 1, p.evo[id] ? C.OR3 : SKILLS[id].col, 'l', 1, -1); });
  panel(ctx, 76, 45, 22, 10, (p.emp || 0) > 0 ? C.CY1 : C.SL3, C.K, 0.7); text(ctx, 'Q:' + (p.emp || 0), 78, 47, (p.emp || 0) > 0 ? C.CY2 : C.SL4, 'l', 1, -1);
  if (G.boss && !G.boss.dead) {
    const B = G.boss, bw = 220, bx = Math.round(VW / 2 - bw / 2), by = 36;
    const BI = BOSS_INFO[B.type], q = B.type === 'quantum';
    panel(ctx, bx - 4, by - 2, bw + 8, q ? 28 : 20, BI.bar, C.K, 0.85);
    text(ctx, BI.name + (B.phase ? '  PHASE ' + B.phase : ''), VW / 2, by + 1, BI.col, 'c');
    bar(ctx, bx, by + 11, bw, 3, B.hp / B.maxhp, B.flash > 0 ? C.WHITE : BI.bar, C.MID, 22);
    if (q) { const k = B.crack / 100; text(ctx, 'KEY CRACK ' + Math.floor(B.crack) + '%', bx, by + 17, k > 0.7 && Math.floor(t * 6) % 2 ? C.RD2 : C.PNK); bar(ctx, bx + 80, by + 18, bw - 80, 3, k, k > 0.7 ? C.RD2 : C.MAG, C.PU0, 0); }
  }
  // --- chain status (top-centre)
  const cx = VW / 2;
  panel(ctx, cx - 84, 4, 168, 26, C.OR1);
  text(ctx, 'BLOCK ' + fmtNum(G.height), cx - 78, 8, C.OR2);
  text(ctx, G.phase === 'wave' ? 'WAVE ' + G.wave : 'NEXT ' + Math.ceil(Math.max(0, G.interT)) + 'S', cx + 78, 8, G.phase === 'wave' ? C.WHITE : C.GR2, 'r');
  bar(ctx, cx - 78, 18, 72, 3, G.blockProg, C.BTC, C.BR1);
  const until = 3 - (G.wave % 3), hcol = until === 1 && G.phase === 'inter' || (G.phase === 'wave' && (G.wave % 3) === 0) ? (Math.floor(t * 4) % 2 ? C.RD2 : C.RD) : C.SL6;
  const nextHalvingWave = Math.floor(G.wave / 3) * 3 + 4 - (G.phase === 'inter' && G.wave % 3 === 0 && G.wave > 0 ? 3 : 0);
  text(ctx, 'HALVING W' + nextHalvingWave, cx + 78, 17, hcol, 'r');
  { const d = DayNight.day() > 0.5, wcol = Weather.kind === 'storm' ? stormOf().col : WEATHER[Weather.kind].col;
    const tx = 4, ty = 69; panel(ctx, tx, ty, 122, 11, d ? C.OR1 : C.SL3); ctx.fillStyle = PAL[d ? C.OR3 : C.PALE];
    pxRing(ctx, tx + 7, ty + 5, 2, 1); if (d) ctx.fillRect(tx + 6, ty + 4, 3, 3); else { ctx.fillStyle = PAL[C.K]; ctx.fillRect(tx + 8, ty + 3, 2, 3); }
    text(ctx, DayNight.clock(), tx + 13, ty + 2, d ? C.OR3 : C.PALE); text(ctx, Weather.name(), tx + 118, ty + 2, Weather.kind === 'storm' && Math.floor(t * 3) % 2 ? C.WHITE : wcol, 'r');}
  // --- wallet (top-right)
  panel(ctx, VW - 112, 4, 108, 26, C.OR1);
  ctx.drawImage(F.icoCoin, VW - 106, 8);
  text(ctx, fmtNum(G.sats) + ' SATS', VW - 9, 8, G.satsFx > 0 ? C.OR3 : C.OR2, 'r');
  text(ctx, Math.round(G.hashrate()) + ' TH/S', VW - 9, 18, C.CY2, 'r');
  text(ctx, fmtSats(G.blockReward()) + '/BLK', VW - 106, 18, C.SL6);
  // --- node network integrity (bottom-centre)
  const npTop = drawNodePanel(ctx, t);
  const latched = G.enemies.filter(e => e.latched).length;
  if (latched) text(ctx, 'POWER DRAIN x' + latched, cx, npTop - 10, Math.floor(t * 6) % 2 ? C.GR2 : C.GR, 'c');
  // enemies remaining
  if (G.phase === 'wave') text(ctx, 'HOSTILES ' + (G.enemies.length + G.queue.length), 8, VH - 12, C.RD2);
  else if (p.dead <= 0 && G.state === 'play') {
    const near = dist(p.x, p.y, World.terminal.x, World.terminal.y) < 34;
    if (!Touch.on) text(ctx, near ? '[E] OPEN TERMINAL   [ENTER] DEPLOY' : '[TAB] TERMINAL   [ENTER] DEPLOY NOW', cx, npTop - 12, Math.floor(t * 2) % 2 ? C.CY2 : C.CY, 'c');
  }
  if (p.dead > 0) text(ctx, 'REBOOTING ' + Math.ceil(p.dead), cx, VH / 2 + 20, C.RD2, 'c', 2);
  // terminal prompt above kiosk
  if (G.phase === 'inter' && !G.terminal && !Touch.on) { const tx = World.terminal.x - camX, ty = World.terminal.y - 40 - camY + Math.round(Math.sin(t * 4)); text(ctx, 'E', tx, ty, C.CY2, 'c'); ctx.fillStyle = PAL[C.CY]; pxRing(ctx, tx, ty + 3, 6, 1); }
  drawBuildPrompt(ctx, t, camX, camY);
  // off-screen node indicators
  for (const NI of G.nodes) { if (NI.state !== 'alive') continue;
  const nx = NI.x - camX, ny = NI.y - 20 - camY;
  if (nx < 0 || ny < 0 || nx > VW || ny > VH) {
    const a = Math.atan2(ny - VH / 2, nx - VW / 2), ex = clamp(VW / 2 + Math.cos(a) * 400, 14, VW - 14), ey = clamp(VH / 2 + Math.sin(a) * 400, 40, VH - 34);
    ctx.drawImage(F.icoNode, Math.round(ex) - 3, Math.round(ey) - 4);
    ctx.fillStyle = PAL[NI.hitFx > -0.5 && Math.floor(t * 8) % 2 ? C.RD2 : C.BTC]; for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(ex + Math.cos(a) * (8 + i)), Math.round(ey + Math.sin(a) * (8 + i)), 1, 1);
  } }
  // toasts (right side)
  if (!G.wave && G.state === 'play') Visual.tips(ctx);
  else {
    const ty0 = G.boss ? (G.boss.type === 'quantum' ? 70 : 62) : 36;
    G.toasts.forEach((b, i) => {
      ctx.globalAlpha = Math.min(1, b.t * 3, (b.max - b.t) * 6);
      text(ctx, b.msg, VW - (Touch.on && ty0 + i * 10 >= 65 ? 34 : 8), ty0 + i * 10, b.col, 'r');
      ctx.globalAlpha = 1;
    });
  }
  // banners
  for (const b of G.banners) {
    const k = 1 - b.t / b.max, a = Math.min(1, b.t * 2, k * 8);
    const yy = (G.wave ? 75 : 85) + Math.round((1 - Math.min(1, k * 6)) * -10);
    const bw = Math.min(VW, Math.max(196, textW(b.big, 2) + 42, textW(b.small) + 22));
    const bx = Math.floor((VW - bw) / 2);
    ctx.globalAlpha = a * 0.82; ctx.fillStyle = PAL[C.K]; ctx.fillRect(bx, yy - 6, bw, 36); ctx.globalAlpha = a;
    ctx.fillStyle = PAL[b.col]; ctx.fillRect(bx, yy - 6, bw, 1); ctx.fillRect(bx, yy + 29, bw, 1);
    const glitch = b.big === 'HALVING' && Math.random() < 0.2 ? rndi(-2, 2) : 0;
    if (glitch) text(ctx, b.big, VW / 2 + glitch + 2, yy, C.RD, 'c', 2, -1);
    text(ctx, b.big, VW / 2 + glitch, yy, b.col, 'c', 2);
    text(ctx, b.small, VW / 2, yy + 18, C.PALE, 'c');
    ctx.globalAlpha = 1;
  }
}
function drawTerminal(ctx, t) {
  const L = termLayout(), p = G.player;
  ctx.globalAlpha = 0.55; ctx.fillStyle = PAL[C.K]; ctx.fillRect(0, 0, VW, VH); txDim(0.55); ctx.globalAlpha = 1;
  panel(ctx, L.x, L.y, L.w, L.h, C.CY, C.K, 0.95);
  // scanlines
  ctx.fillStyle = 'rgba(31,209,224,0.05)'; for (let y = L.y + 2; y < L.y + L.h; y += 2) ctx.fillRect(L.x + 1, y, L.w - 2, 1);
  text(ctx, 'SOVEREIGN TERMINAL', L.x + 8, L.y + 7, C.CY2);
  text(ctx, fmtNum(G.sats) + ' SATS', L.x + L.w - 8, L.y + 7, C.OR2, 'r');
  ctx.fillStyle = PAL[C.CY1]; ctx.fillRect(L.x + 6, L.y + 16, L.w - 12, 1);
  text(ctx, 'BLK ' + fmtNum(G.height) + '  EPOCH ' + G.epoch + '  SUBSIDY ' + fmtSats(G.blockReward()), L.x + 8, L.y + 19, C.SL6);
  SHOP.forEach((it, i) => {
    const y = L.y0 + i * L.rh, av = it.avail(p), cost = it.cost(), afford = G.sats >= cost, hov = G.hover === i;
    if (hov) { ctx.fillStyle = PAL[av ? C.CY0 : C.MID]; ctx.fillRect(L.x + 6, y - 3, L.w - 12, L.rh - 1); ctx.fillStyle = PAL[C.CY]; ctx.fillRect(L.x + 6, y - 3, 2, L.rh - 1); }
    const tag = it.tag && it.tag(p);
    text(ctx, it.name, L.x + 12, y, av ? (afford ? C.WHITE : C.SL6) : C.SL4);
    if (it.max) for (let j = 0; j < it.max; j++) { ctx.fillStyle = PAL[j < it.lvl() ? C.CY : C.SL2]; ctx.fillRect(L.x + 140 + j * 5, y + 2, 4, 3); }
    if (tag && !av) text(ctx, tag, L.x + L.w - 12, y, C.GR, 'r');
    else if (!av) text(ctx, it.max ? 'MAX' : '--', L.x + L.w - 12, y, C.SL4, 'r');
    else { text(ctx, fmtNum(cost), L.x + L.w - 22, y, afford ? C.OR2 : C.RD1, 'r'); ctx.drawImage(ATLAS.fx.icoCoin, L.x + L.w - 19, y - 1); }
  });
  const dy = L.y0 + SHOP.length * L.rh;
  ctx.fillStyle = PAL[C.CY1]; ctx.fillRect(L.x + 6, dy - 1, L.w - 12, 1);
  if (G.hover >= 0) text(ctx, SHOP[G.hover].desc, L.x + 8, dy + 4, C.CY2);
  else text(ctx, Touch.on ? 'TAP AN ITEM TO BUY' : 'CLICK TO BUY  [1-7] WEAPONS  [Q] EMP', L.x + 8, dy + 4, C.SL5);
  const hd = inRect(Input.vx, Input.vy, L.deploy), hc = inRect(Input.vx, Input.vy, L.close);
  panel(ctx, L.deploy.x, L.deploy.y, L.deploy.w, L.deploy.h, hd ? C.OR3 : C.BTC, hd ? C.OR1 : C.BR1, 1);
  text(ctx, 'DEPLOY WAVE ' + (G.wave + 1), L.deploy.x + L.deploy.w / 2, L.deploy.y + 4, C.WHITE, 'c');
  panel(ctx, L.close.x, L.close.y, L.close.w, L.close.h, hc ? C.CY2 : C.CY1, C.K, 1);
  text(ctx, 'CLOSE', L.close.x + L.close.w / 2, L.close.y + 4, C.CY2, 'c');
  button(ctx, L.fx, Quality.label, false, C.CY);
  text(ctx, 'AUTO ' + Math.ceil(Math.max(0, G.interT)) + 'S', L.x + L.w / 2, L.y + 7, C.PALE, 'c');
}
function drawTitle(ctx, t) {
  ctx.globalAlpha = 0.45; ctx.fillStyle = PAL[C.K]; ctx.fillRect(0, 0, VW, VH); txDim(0.45); ctx.globalAlpha = 1;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  Visual.glow(ctx, VW / 2, 66, '#ff7624', 168, 0.22, 40); ctx.restore();
  const lx = Math.round((VW - LOGO.width) / 2), ly = 50 + Math.round(Math.sin(t * 1.5));
  if (Math.random() < 0.04) { ctx.globalAlpha = 0.6; ctx.drawImage(LOGO, lx + rndi(-3, 3), ly); ctx.globalAlpha = 1; }
  ctx.drawImage(LOGO, lx, ly);
  ctx.globalAlpha = 0.76; ctx.fillStyle = PAL[C.K];
  ctx.fillRect(VW / 2 - 91, ly + 36, 182, 16); ctx.globalAlpha = 1;
  text(ctx, 'A CYPHERPUNK NODE DEFENSE', VW / 2, ly + 40, C.CY2, 'c');
  if (DEMO_HELPER) { const H = HELPERS.find(h => h.id === DEMO_HELPER) || { name: 'AJARN TUM', col: C.OR2 }; text(ctx, 'FEATURING ' + H.name, VW / 2, ly - 12, H.col, 'c'); }
  ctx.fillStyle = PAL[C.BTC]; ctx.fillRect(VW / 2 - 90, ly + 52, 180, 1);
  const lines = Touch.on ? [] : [['WASD', 'MOVE'], ['MOUSE', 'AIM'], ['LMB', 'FIRE'], ['RMB / SPACE', 'EMP BATON SHOVE'], ['R', 'RELOAD'], ['1-7 / WHEEL', 'WEAPONS'], ['Q', 'EMP GRENADE'], ['E / TAB', 'SHOP BETWEEN WAVES'], ['M', 'MUSIC ON/OFF']];
  if (lines.length) {
    ctx.fillStyle = PAL[C.K]; ctx.globalAlpha = 0.64;
    ctx.fillRect(VW / 2 - 112, 106, 224, 90); ctx.globalAlpha = 1;
  }
  lines.forEach(([k, v], i) => { text(ctx, k, VW / 2 - 40, 108 + i * 10, C.OR2, 'r'); text(ctx, v, VW / 2 - 30, 108 + i * 10, C.PALE); });
  if (G.state === 'title') { text(ctx, '(C) 2026 GUJABA. ALL RIGHTS RESERVED.', 6, 6, C.SL6); drawZapButton(ctx, t); }
  if (G.state === 'title') {
    button(ctx, TITLE_BTN.fx, Quality.label, false, C.CY);
    text(ctx, 'V23 COMBAT EFFECTS', VW / 2, 24, C.OR2, 'c');
    if (Touch.on) Visual.titleArt(ctx, t);
  }
  if (G.state === 'title') button(ctx, TITLE_BTN.lang, LANG === 'th' ? 'ภาษา: ไทย' : 'LANG: EN', false, C.CY1);
  if (G.state === 'title') { button(ctx, TITLE_BTN.start, 'BOOT NODE', Math.floor(t * 2) % 2 === 0); button(ctx, TITLE_BTN.vault, 'COLD VAULT', false, C.CY1); }
  text(ctx, 'VAULT ' + fmtNum(Meta.d.vault) + ' SATS   BEST WAVE ' + Meta.d.best, VW / 2, 226, C.OR2, 'c');
  if (Touch.on) text(ctx, 'TOUCH: LEFT STICK MOVES, AIM + FIRE ARE AUTOMATIC', VW / 2, 236, C.CY2, 'c');
  text(ctx, 'DEFEND THE HASHRATE. STACK SATS. SURVIVE THE HALVING.', VW / 2, VH - 16, C.SL6, 'c');
}
function drawGameOver(ctx, t) {
  const k = Math.min(1, G.overT * 1.5);
  ctx.globalAlpha = 0.7 * k; ctx.fillStyle = PAL[C.RD0]; ctx.fillRect(0, 0, VW, VH); txDim(0.7 * k); ctx.globalAlpha = k;
  if (G.won) { text(ctx, 'SOVEREIGN!', VW / 2, 66, C.OR3, 'c', 3); text(ctx, World.stage.name + ' IS NOW FINANCIALLY FREE', VW / 2, 96, C.PALE, 'c'); }
  else { text(ctx, G.endless ? 'ENDLESS RUN OVER' : 'CHAIN HALTED', VW / 2, 66, C.RD2, 'c', 3); text(ctx, G.endless ? 'FREED ' + World.stage.name + ', THEN HELD ON UNTIL WAVE ' + G.wave : 'EVERY NODE IN ' + World.stage.name + ' HAS FALLEN', VW / 2, 96, C.PALE, 'c'); }
  const s = G.stats, rows = [['WAVES SURVIVED', Math.max(0, G.phase === 'inter' ? G.wave : G.wave - 1)], ['BLOCK HEIGHT', fmtNum(G.height)], ['BLOCKS MINED', s.blocks], ['HALVINGS', G.epoch], ['HOSTILES PURGED', s.kills], ['SATS EARNED', fmtNum(s.earned)]];
  rows.forEach(([a, b], i) => { text(ctx, a, VW / 2 - 6, 116 + i * 11, C.SL6, 'r'); text(ctx, b, VW / 2 + 6, 116 + i * 11, C.OR2); });
  if (G.banked !== null) text(ctx, '+' + fmtNum(G.banked) + ' SATS BANKED TO COLD VAULT', VW / 2, 186, C.OR3, 'c');
  if (G.overT > 1.2) { button(ctx, TITLE_BTN.vault, 'COLD VAULT', false, C.CY1); button(ctx, TITLE_BTN.start, 'WORLD MAP', false, C.OR1); if (Math.floor(t * 2) % 2 === 0) text(ctx, 'TAP / CLICK TO RESYNC', VW / 2, 226, C.WHITE, 'c'); }
  ctx.globalAlpha = 1;
}

// ============================================================================
// Bootstrap: display scaling, input, fixed-step loop
// ============================================================================
let SCALE = 1, OFFX = 0, OFFY = 0;
function resize() {
  const dpr = EDPR(), w = Math.floor(innerWidth * dpr), h = Math.floor(innerHeight * dpr);
  DISP.width = w; DISP.height = h; DISP.style.width = innerWidth + 'px'; DISP.style.height = innerHeight + 'px';
  const fit = Math.min(w / VW, h / VH); SCALE = Math.max(1, Math.floor(fit)); if (fit / SCALE > 1.2 || IS_TOUCH) SCALE = fit;
  Touch.portrait = Touch.on && innerHeight > innerWidth * 1.05;
  OFFX = Math.floor((w - VW * SCALE) / 2); OFFY = Math.floor((h - VH * SCALE) / 2);
  DX.imageSmoothingEnabled = false;
}
function present() {
  if (Touch.portrait) { drawRotate(DX, DISP.width, DISP.height); return; }
  DX.imageSmoothingEnabled = false; DX.fillStyle = '#030306'; DX.fillRect(0, 0, DISP.width, DISP.height);
  DX.drawImage(SCR, 0, 0, VW, VH, OFFX, OFFY, Math.round(VW * SCALE), Math.round(VH * SCALE));
  flushTX(DX, OFFX, OFFY, SCALE);
}
function setupInput() {
  const mv = e => { const dpr = EDPR(); Input.vx = clamp((e.clientX * dpr - OFFX) / SCALE, 0, VW - 1); Input.vy = clamp((e.clientY * dpr - OFFY) / SCALE, 0, VH - 1); };
  addEventListener('mousemove', mv);
  addEventListener('mousedown', e => { mv(e); Input.mb[e.button] = true; if (e.button === 0) Input.clicked = true; Audio.init(); });
  addEventListener('mouseup', e => { Input.mb[e.button] = false; });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('wheel', e => { Input.wheel = Math.sign(e.deltaY); }, { passive: true });
  addEventListener('keydown', e => { if (!Input.k[e.code]) Input.pressed[e.code] = true; Input.k[e.code] = true; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); Audio.init(); });
  addEventListener('keyup', e => { Input.k[e.code] = false; });
  addEventListener('blur', () => { Input.k = {}; Input.mb = [false, false, false]; });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { try { if (Audio.ctx) { if (document.hidden) Audio.ctx.suspend(); else Audio.ctx.resume(); } } catch (e) { } }); document.addEventListener('fullscreenchange', () => setTimeout(resize, 50)); addEventListener('orientationchange', () => setTimeout(resize, 200));
}

const MAX_ALIVE = 150; // keeps late-wave swarms smooth; extra hostiles queue at the gates
const STEP = 1 / 60; let acc = 0, lastT = 0; const PERF = { frames: 0, t0: 0, fps: 0, worst: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  Quality.sample((now - lastT) / 1000);
  let dt = Math.min(0.1, (now - lastT) / 1000 || 0); lastT = now;
  PERF.frames++; PERF.worst = Math.max(PERF.worst, dt); if (now - PERF.t0 > 1000) { PERF.fps = PERF.frames * 1000 / (now - PERF.t0); PERF.frames = 0; PERF.t0 = now; }
  if (Touch.on) { const pr = innerHeight > innerWidth * 1.05; if (pr !== Touch.portrait) resize(); }
  if (Touch.portrait) dt = 0;
  if (G.hitstop > 0) { G.hitstop -= dt; dt = 0; }
  acc += dt;
  let steps = 0;
  while (acc >= STEP) {
    if (++steps > 3) { acc = 0; break; } // a slow frame drops time instead of snowballing
    Input.wx = Input.vx + G.cam.x; Input.wy = Input.vy + G.cam.y;
    if (window.__bot) window.__bot();
    G.update(STEP);
    Input.pressed = {}; Input.clicked = false; Input.wheel = 0;
    acc -= STEP;
  }
  TXQ.length = 0; render(); present();
}

function boot() {
  DISP = document.getElementById('game'); DX = DISP.getContext('2d');
  bakeAtlas(); Combat.bake(); World.build(); initRender();
  G.reset(); G.state = 'title';
  // title camera: drift around node
  G.cam.x = World.node.x - VW / 2; G.cam.y = World.node.y - VH / 2 - 30;
  resize(); setupInput(); setupTouch();
  const L = document.getElementById('loading'); if (L) L.remove();
  // title idle animation: drift camera
  const titleDrift = () => { if (G.state === 'title' || G.state === 'stages' || G.state === 'crew') { G.cam.x = World.node.x - VW / 2 + Math.sin(G.t * 0.15) * 90; G.cam.y = World.node.y - VH / 2 - 40 + Math.cos(G.t * 0.11) * 50; G.t += 1 / 60; } };
  const _u = G.update.bind(G); G.update = dt => { if (G.state === 'title' || G.state === 'vault' || G.state === 'stages' || G.state === 'crew') { titleDrift(); for (const b of G.toasts) b.t -= dt; if (Input.pressed.KeyM) Music.toggle(); updateTitle(); return; } _u(dt); };
  requestAnimationFrame(t => { lastT = t; PERF.t0 = t; frame(t); });
  if (/autotest/.test(location.search)) setupAutotest();
}

// ---- headless QA hooks
function setupAutotest() {
  window.__sn = { G, World, PERF, ATLAS, Input, Quality, Visual, Combat };
  window.__autobot = on => {
    window.__bot = on ? () => {
      const p = G.player; let best = null, bd = 1e9;
      for (const e of G.enemies) { if (!e.entered) continue; const d = dist2(e.x, e.y, p.x, p.y); if (d < bd) { bd = d; best = e; } } if (G.boss && G.boss.entered && dist(G.boss.x, G.boss.y, p.x, p.y) < 170 && Math.random() < 0.7) { best = G.boss; bd = dist2(best.x, best.y, p.x, p.y); }
      Input.k = {};
      if (G.cards) { pickCard(0); return; }
      if (best) { Input.wx = best.x; Input.wy = best.y - (best.hb ? 20 : 8); Input.vx = Input.wx - G.cam.x; Input.vy = Input.wy - G.cam.y; Input.mb[0] = true; const d = Math.sqrt(bd); if (d < 40) { Input.k.KeyS = best.y < p.y; Input.k.KeyW = best.y > p.y; Input.k.KeyA = best.x > p.x; Input.k.KeyD = best.x < p.x; } else if (d > 110) { Input.k.KeyS = best.y > p.y + 6; Input.k.KeyW = best.y < p.y - 6; Input.k.KeyA = best.x < p.x - 6; Input.k.KeyD = best.x > p.x + 6; } if (d < 22) Input.pressed.Space = true; }
      else { Input.mb[0] = false; const c = G.picks[0]; const tx = c ? c.x : World.node.x + Math.cos(G.t * 0.5) * 60, ty = c ? c.y : World.node.y + 40; Input.k.KeyA = p.x > tx + 6; Input.k.KeyD = p.x < tx - 6; Input.k.KeyW = p.y > ty + 6; Input.k.KeyS = p.y < ty - 6; }
      if (p.hp < 40) p.hp = p.maxhp; // god-mode for the soak test
    } : null;
  };
}
window.addEventListener('load', boot);
