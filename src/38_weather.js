'use strict';
// ============================================================================
// Dynamic weather (rolled per wave) + THE LIQUIDATOR, a storm-only brute
// ============================================================================
const WEATHER = {
  clear: { k: 0, name: 'CLEAR SKIES', col: C.SL6 },
  drizzle: { k: 0.3, name: 'DRIZZLE', col: C.CY1 },
  rain: { k: 0.65, name: 'HEAVY RAIN', col: C.CY },
  storm: { k: 1, name: 'THUNDERSTORM', col: C.CY2 },
};
// country-specific storms
const STORMS = {
  th: { name: 'MONSOON STORM', short: 'MONSOON', style: 'rain', wind: 0.4, strike: 'LIGHTNING STRIKE', liq: 'THE LIQUIDATOR', col: C.CY2 },
  jp: { name: 'TYPHOON', short: 'TYPHOON', style: 'rain', wind: 1.1, push: 34, strike: 'TYPHOON DEBRIS', liq: 'TYPHOON LIQUIDATOR', col: C.CY2 },
  sv: { name: 'VOLCANIC ASH STORM', short: 'ASH STORM', style: 'ash', wind: 0.3, strike: 'LAVA BOMB', liq: 'MOLTEN LIQUIDATOR', col: C.OR2, pal: { [C.BLU0]: C.RD0, [C.CY0]: C.RD1, [C.BLU]: C.BR2, [C.CY1]: C.OR1, [C.CY2]: C.OR3, [C.SL2]: C.MID, [C.SL3]: C.SL1, [C.SL4]: C.SL2, [C.SL5]: C.SL3 } },
  us: { name: 'BLIZZARD', short: 'BLIZZARD', style: 'snow', wind: 0.8, slow: 0.8, strike: 'ICE STORM', liq: 'FROZEN LIQUIDATOR', col: C.WHITE, pal: { [C.BLU0]: C.SL4, [C.CY0]: C.SL5, [C.BLU]: C.SL6, [C.CY1]: C.PALE, [C.SL2]: C.SL5, [C.SL3]: C.SL6, [C.SL4]: C.PALE, [C.SL5]: C.WHITE } },
};
const stormOf = () => STORMS[World.stage.id] || STORMS.th;
// day / night: tod 0 = midnight, 0.25 dawn, 0.5 noon, 0.75 dusk. One full day = 10 minutes.
const DayNight = {
  tod: 0.27, len: 600, // runs start at 06:30; dusk lands around wave 6, night after
  reset() { this.tod = 0.27; },
  update(dt) { this.tod = (this.tod + dt / this.len) % 1; },
  sun() { return Math.sin((this.tod - 0.25) * Math.PI * 2); },
  day() { return clamp(this.sun() * 1.8 + 0.3, 0, 1); },
  golden() { return clamp(1 - Math.abs(this.sun() - 0.08) * 2.8, 0, 1); },
  clock() { const m = Math.floor(this.tod * 1440); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
};
const Weather = {
  kind: 'drizzle', k: 0.3, target: 0.3, flash: 0, boltT: 8,
  reset() { this.kind = 'clear'; this.k = this.target = 0; this.flash = 0; this.boltT = 8; this.nodeT = 9; DayNight.reset(); },
  name() { return this.kind === 'storm' ? stormOf().short : WEATHER[this.kind].name; },
  storming() { return this.kind === 'storm' && this.k > 0.7; },
  roll(w, bossWave) {
    let kind = w <= 1 ? 'clear' : 'drizzle';
    if (w === 4) kind = 'storm'; // first storm is guaranteed so every run meets the Liquidator
    else if (w > 1) {
      const r = Math.random(), ps = bossWave ? 0 : Math.min(0.4, 0.06 + w * 0.03);
      kind = r < ps ? 'storm' : r < ps + 0.3 ? 'rain' : r < ps + 0.62 ? 'drizzle' : 'clear';
    }
    this.kind = kind; this.target = WEATHER[kind].k; this.boltT = rnd(3, 6);
    return kind;
  },
  update(dt) {
    this.k += clamp(this.target - this.k, -dt * 0.25, dt * 0.25);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    if(Audio.rain && Math.abs((Audio.lastRain??-1)-this.k)>.025) {
      Audio.lastRain=this.k; Audio.rain.gain.setTargetAtTime(.002+.012*this.k,Audio.t,.6);
    }
    if (G.state === 'play') DayNight.update(dt);
    if (this.kind === 'storm' && G.state === 'play') {
      const S = stormOf();
      this.boltT -= dt;
      if (this.boltT <= 0 && S.style !== 'snow') { this.boltT = rnd(5, 11); this.flash = S.style === 'ash' ? 0.6 : 1; FX.shake(0.12); Audio.thunder(); }
      // typhoon gusts shove everyone west
      if (S.push && this.k > 0.6) {
        const gust = S.push * (0.6 + 0.4 * Math.sin(G.t * 0.9)) * this.k, p = G.player;
        if (p.dead <= 0) { p.x -= gust * dt; World.collideCircle(p, 4); p.x = clamp(p.x, 8, WORLD - 8); }
        for (const e of G.enemies) if (!e.boss && !e.fly && e.entered && !e.dead) { e.x -= gust * 0.6 * dt; e.x = clamp(e.x, 8, WORLD - 8); }
      }
      // the storm itself batters the node network
      if (this.storming() && G.phase === 'wave') {
        this.nodeT -= dt;
        if (this.nodeT <= 0) { this.nodeT = rnd(8, 13); stormStrike(S); }
      }
    }
  },
};

function stormStrike(S) {
  const live = G.nodes.filter(N => N.state === 'alive'); if (!live.length) return;
  const tot = live.reduce((a, N) => a + ZONES[N.zone].w, 0);
  if (tot <= 0) { const N = pick(live); FX.ring(N.x, N.y - 10, 34, C.CY2, 0.4); FX.pop(N.x, N.y - 44, 'SHELTERED', C.CY2); return; }
  let r = Math.random() * tot, N = live[0]; for (const n of live) { r -= ZONES[n.zone].w; if (r <= 0) { N = n; break; } }
  const x = N.x + rnd(-14, 14), y = N.y - 6, dmg = (10 + G.wave * 0.8) * ZONES[N.zone].dmg;
  if (S.style === 'rain' && !S.push) { FX.arc(x + rnd(-10, 10), y - 170, x, y - 20); FX.arc(x + rnd(-10, 10), y - 170, x, y - 20); FX.flash(x, y, 90, 'cy', 0.18, 1.5); Weather.flash = 1; Audio.thunder(); Audio.zap(); }
  else if (S.push) { FX.sparks(x, y - 10, 10, 18, [C.BR1, C.BR2, C.SL4, C.GR1], 160); FX.smoke(x, y, 8, 5, C.SL3); Audio.boom(0.5); }
  else if (S.style === 'ash') { FX.explode(x, y - 6, 0.8); FX.sparks(x, y, 10, 20, [C.OR2, C.OR3, C.BTC, C.RD], 140); FX.flash(x, y, 80, 'or', 0.2, 1.3); Audio.boom(0.7); }
  else { FX.sparks(x, y - 10, 8, 22, [C.WHITE, C.PALE, C.CY2], 120); FX.ring(x, y, 30, C.WHITE, 0.3); Audio.osc('sawtooth', 2200, 300, 0.25, 0.05); }
  FX.shake(0.2); damageNode(dmg, x, y - 10); FX.pop(x, y - 40, S.strike, S.col);
}
// --- THE LIQUIDATOR: a hulking storm elemental of black water and lightning ---
function paintLiquidator(f, slam, id) {
  const W = 40, H = 50, cx = 20, foot = 48, p = new Pnt(W, H), body = [C.K, C.BLU0, C.CY0, C.BLU, C.CY1];
  const bob = slam ? 2 : Math.round(Math.sin(f / 4 * Math.PI * 2));
  // legs: columns of churning water
  for (const [lx, s] of [[cx - 9, 1], [cx + 3, -1]]) {
    const lift = slam ? 0 : Math.round(Math.max(0, Math.sin(f / 4 * Math.PI * 2) * s) * 2);
    p.boxH(lx, foot - 12, 7, 12 - lift, body, 0.2); p.rect(lx - 1, foot - 1 - lift, 9, 1, C.CY1);
  }
  // torso
  p.ell(cx, foot - 22 + bob, 13, 11, body, 0.15);
  // shoulders + arms (raised when slamming)
  for (const s of [-1, 1]) {
    const ax = cx + s * 14, ay = foot - 30 + bob;
    p.ell(ax, ay, 5, 4, body, 0.2);
    if (slam) { p.boxH(ax - 3, ay - 16, 6, 14, body); p.ell(ax, ay - 17, 4, 4, [C.BLU, C.CY1, C.CY2], 0.4); }
    else { p.boxH(ax - 3, ay + 2, 6, 14, body); p.ell(ax, ay + 17, 4, 4, [C.BLU, C.CY1, C.CY2], 0.4); }
  }
  // storm-cloud head
  for (const [hx, hy, r] of [[cx - 5, 9, 5], [cx + 4, 8, 6], [cx, 5, 5], [cx + 8, 12, 4], [cx - 8, 12, 4]]) p.ell(hx, hy + bob, r, r - 1, [C.SL2, C.SL3, C.SL4, C.SL5], 0.2);
  p.glow = true;
  p.rect(cx - 5, 11 + bob, 3, 2, C.WHITE); p.rect(cx + 3, 11 + bob, 3, 2, C.WHITE); // eyes
  // lightning veins (crawl per frame)
  const veins = [[[cx - 6, 18], [cx - 2, 24], [cx - 5, 29], [cx, 34]], [[cx + 7, 19], [cx + 3, 25], [cx + 7, 30]], [[cx - 1, 22], [cx + 2, 28], [cx - 1, 33]]];
  veins.forEach((v, i) => { if ((f + i) % 3 === 2) return; for (let k = 0; k < v.length - 1; k++) p.line(v[k][0], v[k][1] + bob, v[k + 1][0], v[k + 1][1] + bob, (f + k) % 2 ? C.CY2 : C.WHITE); });
  // the ₿-crushing liquidation sigil on its chest
  p.rect(cx - 2, foot - 25 + bob, 4, 1, C.RD2); p.rect(cx - 2, foot - 22 + bob, 4, 1, C.RD2); p.set(cx, foot - 27 + bob, C.RD2); p.set(cx, foot - 20 + bob, C.RD2);
  p.glow = false;
  // Storm armour follows the local storm, with a different crest in each district.
  for (const s of [-1,1]) {
    const x = cx+s*11, y = 15+bob;
    p.line(cx+s*4,y+5,x,y+1,C.CY2);
    p.line(cx+s*4,y+6,x,y+2,C.CY1);
    p.line(cx+s*3,y+18,x,y+13,C.CY1);
    p.line(cx+s*9,y-4,cx+s*2,y-2,C.MID);
    p.set(x+s*4,y+4,C.CY2,true);
    if (id === 'jp') {
      for (let j=0;j<3;j++) p.line(x-s*4,y-6+j*3,x+s*(6-j),y-13+j*4,j===1 ? C.WHITE : C.CY1);
    } else if (id === 'us') {
      for(let i=0;i<3;i++) {
        const tip = x+s*(i*2), h = 6+i*3;
        p.thick(tip-1,y,tip,y-h,C.SL6,C.CY2);
        p.line(tip,y-h,tip+s*2,y-3,C.WHITE);
      }
    } else if (id === 'sv') {
      p.thick(x-s*4,y-5,x+s*2,y-9,C.BLU0,C.CY1);
      p.thick(x+s*2,y-9,x+s*2,y-14,C.BLU,C.CY2);
      p.set(x+s*4,y-10+f,C.BTC,true);
    } else {
      p.line(x-s*3,y-5,x+s*3,y-11,C.CY2);
      p.line(x+s*3,y-11,x+s*4,y-8,C.BLU);
      p.line(x+s*4,y-8,x+s*7,y-12,C.CY2);
    }
  }
  return p.outline(C.K);
}
function bakeWeather() {
  ATLAS.liq = {};
  for (const id in STORMS) {
    const bake = (f, slam) => {
      const p = paintLiquidator(f, slam, id);
      return mkSpr(STORMS[id].pal ? p.swap(STORMS[id].pal) : p, 20, 48);
    };
    ATLAS.liq[id] = {walk: [0,1,2,3].map(f=>bake(f,false)), slam: [0,1].map(f=>bake(f,true))};
  }
}

function spawnLiquidator(e, m) {
  Object.assign(e, { hp: 520 * m, r: 11, spd: 30, kbRes: 0.92, state: 'walk', st: 0, callT: 3, sats: 45, hb: [13, 44, 5] });
}
function updateLiquidator(e, dt) {
  const p = G.player, alive = p.dead <= 0, stunned = e.stun > 0;
  if (!e.entered) { enemyMove(e, e.entry.x, e.entry.y, e.spd * 1.6, dt); return; }
  if (stunned) return;
  const pd = dist(e.x, e.y, p.x, p.y), N = World.nearNode(e.x, e.y) || World.node;
  if (e.state === 'slam') {
    e.st -= dt;
    if (e.st <= 0) {
      e.state = 'walk';
      FX.ring(e.x, e.y, 40, C.CY2, 0.35, 'storm'); FX.ring(e.x, e.y, 26, C.WHITE, 0.25); FX.flash(e.x, e.y - 10, 80, 'cy', 0.15, 1.3);
      FX.sparks(e.x, e.y, 4, 26, [C.CY, C.CY2, C.WHITE], 140); World.stamp('crater', e.x, e.y); Audio.boom(0.8); FX.shake(0.35);
      if (alive && Math.hypot(p.x - e.x, (p.y - e.y) / 0.62) < 40) hurtPlayer(p, 24, (p.x - e.x) / (pd || 1) * 3, (p.y - e.y) / (pd || 1) * 3);
      if (World.distToNode(e.x, e.y) < 34) damageNode(30, e.x, e.y - 8);
    }
    return;
  }
  // call down lightning on the player (telegraphed strike circles)
  e.callT -= dt;
  if (e.callT <= 0 && alive && pd < 220) {
    e.callT = e.elite ? 3.6 : 4.6;
    const n = e.elite ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.28), d = i === 0 ? 0 : rnd(22, 46);
      G.hazards.push({ x: clamp(p.x + p.vx * 0.5 + Math.cos(a) * d, 12, WORLD - 12), y: clamp(p.y + p.vy * 0.5 + Math.sin(a) * d * 0.7, 90, WORLD - 12), t: -i * 0.18, max: 1.1, r: 18, dmg: 18, kind: 'bolt' });
    }
    FX.arc(e.x - 6, e.y - 50, e.x - 10, e.y - 120); FX.arc(e.x + 6, e.y - 50, e.x + 12, e.y - 120);
    FX.pop(e.x, e.y - 56, 'MARGIN CALL', C.CY2); Audio.foe(e);
  }
  // close enough to something worth crushing → wind-up slam
  const nd = World.distToNode(e.x, e.y);
  if ((alive && pd < 30) || nd < 26) { e.state = 'slam'; e.st = 0.6; Audio.foe(e,'liquidator',true,1.28); return; }
  // hunt the player when near, else wade toward the node
  if (alive && pd < 150 && !World.crosses(e.x,e.y,p.x,p.y)) { enemyMove(e, p.x, p.y, e.spd * (e.elite ? 1.25 : 1), dt); }
  else { const [fx, fy] = World.flowDir(e.x, e.y); e.x += fx * e.spd * dt; e.y += fy * e.spd * dt; if (Math.abs(fx) > 0.2) e.flip = fx < 0; }
  if (Math.random() < dt * 6) FX.part({ x: e.x + rnd(-8, 8), y: e.y, z: 2, vx: rnd(-15, 15), vy: rnd(-8, 8), vz: rnd(10, 30), g: 120, life: 0.4, max: 0.4, col: C.CY1, drag: 0.95 });
}
function killLiquidator(e) {
  FX.explode(e.x, e.y - 10, 1.6); FX.ring(e.x, e.y, 50, C.CY2, 0.4);
  for (let i = 0; i < 4; i++) FX.arc(e.x + rnd(-10, 10), e.y - 140, e.x + rnd(-14, 14), e.y - 10);
  FX.sparks(e.x, e.y, 10, 30, [C.CY, C.CY2, C.WHITE, C.BLU], 140); FX.flash(e.x, e.y, 120, 'cy', 0.2, 1.5);
  World.stamp('crater', e.x, e.y); FX.pop(e.x, e.y - 50, 'LIQUIDATED', C.CY2);
  G.hitstop = Math.max(G.hitstop, 0.06); FX.shake(0.4); Audio.boom(1); Audio.thunder();
  dropPickup('part', e.x, e.y); for (let i = 0; i < 4; i++) dropPickup('xp', e.x, e.y, 6);
}
function liquidatorSprite(e) { const A = ATLAS.liq[World.stage.id] || ATLAS.liq.th; return e.state === 'slam' ? A.slam[Math.floor(e.t * 10) % 2] : A.walk[Math.floor(e.t * 5) % 4]; }
