// ============================================================================
// Entities — player, enemies, projectiles, pickups, particles & combat juice
// ============================================================================
const WEAPONS = {
  pistol: { name: 'PULSE PISTOL', mag: 12, rate: 0.2, dmg: 26, spd: 430, spread: 0.015, pellets: 1, kb: 90, reload: 0.85, life: 0.7, kick: 2.2, recoil: 2, fx: 'pistol', proj: 'pulse' },
  smg: { name: 'LIGHTNING SMG', mag: 40, rate: 0.072, dmg: 9, spd: 400, spread: 0.08, pellets: 1, kb: 35, reload: 1.25, life: 0.55, kick: 1.2, recoil: 1, fx: 'smg', proj: 'spark', chain: 2 },
  rail: { name: 'HASH RAILGUN', mag: 4, rate: 0.85, dmg: 95, spd: 0, spread: 0, pellets: 1, kb: 260, reload: 1.7, life: 0, kick: 7, recoil: 4, fx: 'pistol', proj: 'rail', hitscan: true },
  shotgun: { name: 'COLD-STORAGE SG', mag: 6, rate: 0.68, dmg: 12, spd: 360, spread: 0.34, pellets: 8, kb: 230, reload: 1.5, life: 0.32, kick: 6, recoil: 4, fx: 'shotgun', proj: 'pellet' },
};
const WEAPON_ORDER = ['pistol', 'smg', 'shotgun', 'rail'];

// ---------------------------------------------------------------------------
// FX helpers
// ---------------------------------------------------------------------------
const FX = {
  part(o) { if (G.parts.length < Quality.particles) G.parts.push(Object.assign({ z: 0, vz: 0, g: 0, drag: 0.9, life: 0.5, max: 0.5, col: C.WHITE, em: false, size: 1 }, o)); },
  sparks(x, y, z, n, cols, spd = 90, dir = null, spread = Math.PI) {
    for (let i = 0; i < n; i++) {
      const a = dir === null ? rnd(0, Math.PI * 2) : dir + rnd(-spread, spread), s = rnd(0.3, 1) * spd;
      const l = rnd(0.12, 0.35);
      this.part({ x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7, vz: rnd(20, 80), g: 300, life: l, max: l, col: pick(cols), em: true, drag: 0.86 });
    }
  },
  smoke(x, y, z, n, col = C.SL2) {
    for (let i = 0; i < n; i++) { const l = rnd(0.5, 1.2); this.part({ x: x + rnd(-4, 4), y: y + rnd(-2, 2), z, vx: rnd(-12, 12), vy: rnd(-6, 6), vz: rnd(10, 30), g: -8, life: l, max: l, col, kind: 'smoke', size: rndi(2, 3), drag: 0.95 }); }
  },
  flash(x, y, r, col, life = 0.08, int = 1) { G.flashes.push({ x, y, r, col, life, max: life, int }); },
  shake(t, dx = 0, dy = 0) { G.cam.trauma = Math.min(1, G.cam.trauma + t); G.cam.kx += dx; G.cam.ky += dy; },
  pop(x, y, txt, col = C.WHITE) { G.pops.push({ x, y, txt: String(txt), col, life: 0.7 }); },
  ring(x, y, max, col, life = 0.35, style = '') { G.rings.push({ x, y, max, col, life, style, t: 0 }); },
  explode(x, y, big = 1) {
    this.flash(x, y - 6, 70 * big, 'or', 0.25, 1.2);
    this.sparks(x, y, 8, 26 * big, [C.OR3, C.OR2, C.BTC, C.WHITE], 150 * big);
    this.smoke(x, y, 6, 10 * big, C.SL2); this.smoke(x, y, 6, 6 * big, C.SL1);
    for (let i = 0; i < 8 * big; i++) { const l = rnd(0.15, 0.4); this.part({ x, y, z: 6, vx: rnd(-50, 50), vy: rnd(-40, 40), vz: rnd(20, 70), g: 0, life: l, max: l, col: pick([C.OR3, C.OR2]), em: true, kind: 'smoke', size: 3, drag: 0.85 }); }
    this.ring(x, y, 26 * big, C.OR2, 0.3);
    World.stamp('scorch', x, y);
    Audio.boom(big, clamp((x - G.cam.x - VW / 2) / VW * 2, -1, 1));
    this.shake(0.35 * big);
  },
  arc(x0, y0, x1, y1, violet = false) { // jagged lightning polyline
    const pts = [[x0, y0]], n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7));
    const nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1;
    for (let i = 1; i < n; i++) { const t = i / n, o = rnd(-5, 5); pts.push([x0 + (x1 - x0) * t + nx / nl * o, y0 + (y1 - y0) * t + ny / nl * o]); }
    pts.push([x1, y1]); G.arcs.push({ pts, life: 0.11, violet });
  },
};

// ---------------------------------------------------------------------------
// PLAYER
// ---------------------------------------------------------------------------
function makePlayer() {
  const p = {
    x: World.node.x, y: World.node.y + 46, vx: 0, vy: 0, r: 5, hp: 100, maxhp: 100, aim: 0, dir: 0, flip: false,
    animT: 0, clothT: 0, moving: false, weapon: 'pistol', owned: { pistol: true }, ammo: { pistol: 12, smg: 40, shotgun: 6, rail: 4, launcher: 4, flamer: 70, minigun: 140 }, spin: 0, emp: 1,
    reloading: 0, reloadMax: 1, cd: 0, meleeCd: 0, meleeT: 0, recoil: 0, inv: 0, dead: 0, flash: 0,
    helmet: 0, armor: 0, dmgMult: 1, magMult: 1, muzzle: 0, step: 0,
  };
  initSkills(p); return p;
}
function playerMag(p, w) { return Math.round(WEAPONS[w].mag * p.magMult); }

function updatePlayer(p, dt) {
  if (p.dead > 0) {
    p.dead -= dt;
    if (p.dead <= 0) { const RN = World.nearNode(p.x, p.y), rp = RN ? RN.pr : World.node; p.hp = p.maxhp; p.x = rp.x; p.y = rp.y + 46; p.inv = 2; FX.ring(p.x, p.y, 30, C.CY, 0.5); FX.pop(p.x, p.y - 30, 'REBOOTED', C.CY2); }
    return;
  }
  const I = Input;
  let mx = (I.k.KeyD || I.k.ArrowRight ? 1 : 0) - (I.k.KeyA || I.k.ArrowLeft ? 1 : 0);
  let my = (I.k.KeyS || I.k.ArrowDown ? 1 : 0) - (I.k.KeyW || I.k.ArrowUp ? 1 : 0);
  const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
  if (Touch.on) { const [tx, ty] = touchMove(); if (tx || ty) { mx = tx; my = ty; } }
  const spd = 86 * p.spdMult * (Weather.storming() && stormOf().slow || 1) * (p.weapon === 'minigun' && p.firing ? 0.62 : 1) * HW.pace(), acc = 14;
  p.vx = lerp(p.vx, mx * spd, Math.min(1, acc * dt)); p.vy = lerp(p.vy, my * spd, Math.min(1, acc * dt));
  p.x += p.vx * dt; p.y += p.vy * dt;
  World.collideCircle(p, 4); World.collideCircle(p, 4);
  const pc = World.PCLAMP; p.x = clamp(p.x, pc.x0, pc.x1); p.y = clamp(p.y, pc.y0, pc.y1);
  p.moving = Math.hypot(p.vx, p.vy) > 18;
  p.animT += dt * (p.moving ? 11 : 3);
  p.clothT = (p.clothT + dt * (10 + Math.min(1, Math.hypot(p.vx,p.vy)/86)*10)) % 12;
  if (p.moving) { p.step -= dt; if (p.step <= 0) { p.step = 0.3; if (Math.random() < 0.5) FX.part({ x: p.x + rnd(-3, 3), y: p.y, z: 1, vx: rnd(-10, 10), vy: rnd(-5, 5), vz: 20, g: 200, life: 0.25, max: 0.25, col: C.SL4 }); } }
  // aim
  const gx = p.x, gy = p.y - 11;
  let firing = I.mb[0];
  if (Touch.on) {
    const tg = touchAim(p);
    if (tg) { const ty = tg.y - (tg.hb ? 22 : tg.type === 'drone' ? tg.z * 0.6 : 6); p.aim = Math.atan2(ty - gy, tg.x - gx); firing = true; }
    else { if (Math.abs(p.vx) + Math.abs(p.vy) > 20) p.aim = Math.atan2(p.vy, p.vx); firing = false; }
    I.wx = gx + Math.cos(p.aim) * 50; I.wy = gy + Math.sin(p.aim) * 50;
  } else p.aim = Math.atan2(I.wy - gy, I.wx - gx);
  const s = Math.sin(p.aim), c = Math.cos(p.aim);
  p.dir = Math.abs(s) < 0.382683 ? 2 : Math.abs(c) < 0.382683 ? (s < 0 ? 1 : 0) : (s < 0 ? 4 : 3);
  p.flip = p.dir >= 2 && c < 0;
  // timers
  p.cd -= dt; p.meleeCd -= dt; p.meleeT -= dt; p.inv -= dt; p.recoil = Math.max(0, p.recoil - dt * 30); p.muzzle -= dt;
  if (p.flash > 0) p.flash--;
  const W = WEAPONS[p.weapon];
  if (p.reloading > 0) {
    p.reloading -= dt;
    if (p.reloading <= 0) { p.ammo[p.weapon] = playerMag(p, p.weapon); Audio.osc('square', 1100, 1100, 0.03, 0.05); }
  }
  if (I.pressed.KeyR && p.reloading <= 0 && p.ammo[p.weapon] < playerMag(p, p.weapon)) startReload(p);
  for (let i = 0; i < WEAPON_ORDER.length; i++) if (I.pressed['Digit' + (i + 1)] && p.owned[WEAPON_ORDER[i]] && p.weapon !== WEAPON_ORDER[i]) { p.weapon = WEAPON_ORDER[i]; p.reloading = 0; p.cd = 0.15; Audio.pump(); }
  if (I.wheel) { const own = WEAPON_ORDER.filter(w => p.owned[w]); if (own.length > 1) { const i = own.indexOf(p.weapon); p.weapon = own[(i + (I.wheel > 0 ? 1 : own.length - 1)) % own.length]; p.reloading = 0; p.cd = 0.15; Audio.pump(); } }
  // fire
  p.spin = p.weapon === 'minigun' && firing && p.reloading <= 0 ? Math.min(1, p.spin + dt / (0.8 - wBonus(p, 'minigun') * 0.2)) : Math.max(0, p.spin - dt * 1.5);
  p.firing = firing;
  if (firing && p.cd <= 0 && p.reloading <= 0 && p.meleeT <= 0) {
    if (p.ammo[p.weapon] > 0) fireWeapon(p, W);
    else { if (!Touch.on) Audio.empty(); startReload(p); }
  }
  if (I.pressed.KeyQ) throwNade(p);
  // melee shove
  if ((I.mb[2] || I.pressed.Space) && p.meleeCd <= 0) melee(p);
}
function startReload(p) { const W = WEAPONS[p.weapon]; p.reloading = p.reloadMax = W.reload * p.reloadMult; Audio.reload(); }

function gripOffset(p) {
  if (p.dir < 2) return p.dir === 0 ? 4 : -4;
  return (p.flip ? -1 : 1) * (p.dir === 2 ? 2 : 3);
}
function muzzlePos(p) {
  const W = ATLAS.weapons[p.weapon], gx = p.x + gripOffset(p), gy = p.y - 11;
  const len = W.mz - 2 - p.recoil;
  return [gx + Math.cos(p.aim) * len, gy + Math.sin(p.aim) * len, gx, gy];
}
function fireWeapon(p, W) {
  const wn = p.weapon, bon = wBonus(p, wn), dm = wDmg(p, wn);
  p.cd = (wn === 'minigun' ? lerp(0.22, W.rate, p.spin) : W.rate) * wRate(p, wn); p.ammo[p.weapon]--; p.recoil = W.recoil; p.muzzle = 0.05;
  const [mx, my] = muzzlePos(p);
  p.lastShot = wn;
  if (wn === 'minigun') p.barrel = ((p.barrel || 0) + 1) % 3;
  if (W.hitscan) railShot(p, mx, my);
  else for (let i = 0, np = W.pellets + (wn === 'shotgun' ? bon * 3 : wn === 'pistol' ? bon : wn === 'flamer' ? 1 + bon : 0); i < np; i++) {
    const a = wn === 'pistol' && np > 1 ? p.aim + (i - (np - 1) / 2) * 0.09 : p.aim + rnd(-W.spread, W.spread);
    const sp = W.spd * (W.pellets > 1 ? rnd(0.85, 1.1) : 1);
    G.proj.push({ x: mx, y: my + 11, z: 11, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: W.life * (W.pellets > 1 ? rnd(0.8, 1.1) : 1), dmg: W.dmg * p.dmgMult * dm, kb: W.kb, owner: 'p', kind: W.proj, wpn: p.weapon, angle: a, chain: W.chain ? W.chain + (wn === 'smg' ? bon : 0) : 0, px: mx, py: my + 11 , bon: bon});
  }
  FX.flash(mx, my + 11, p.weapon === 'shotgun' || p.weapon === 'rail' ? 70 : 46, GUN_ART[wn].light, 0.06, 1.2);
  FX.shake(W.kick * 0.04, -Math.cos(p.aim) * W.kick, -Math.sin(p.aim) * W.kick);
  // ejected casing (brass for SG/SMG, energy cell for pistol)
  const ea = p.aim + (Math.cos(p.aim) > 0 ? -Math.PI / 2 : Math.PI / 2) + rnd(-0.4, 0.4);
  const ccol = p.weapon === 'pistol' || p.weapon === 'rail' ? C.CY : p.weapon === 'shotgun' ? C.RD : C.OR2;
  if (p.weapon !== 'flamer') FX.part({ x: p.x, y: p.y, z: 12, vx: Math.cos(ea) * rnd(30, 60), vy: Math.sin(ea) * rnd(15, 30), vz: rnd(40, 70), g: 320, life: 6, max: 6, col: ccol, kind: 'casing', drag: 0.98, bounce: 2, size: p.weapon === 'shotgun' ? 2 : 1 });
  Audio.fire(wn,p.spin);
  if (p.ammo[p.weapon] <= 0) setTimeout(() => { if (G.player === p && p.reloading <= 0 && p.ammo[p.weapon] <= 0) startReload(p); }, 160);
}
function melee(p) {
  p.meleeCd = 0.5; p.meleeT = 0.18; Audio.melee();
  const gx = p.x, gy = p.y - 6, reach = 30; let hits = 0;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const dx = e.x - gx, dy = (e.y - (e.type === 'drone' ? 0 : 4)) - gy, d = Math.hypot(dx, dy);
    if (d > reach + (e.hb ? e.hb[0] : e.r)) continue;
    const da = Math.abs(angWrap(Math.atan2(dy, dx) - p.aim));
    if (da > 1.1 && d > 10) continue;
    hits++;
    const nx = dx / (d || 1), ny = dy / (d || 1);
    hurtEnemy(e, 22 * p.dmgMult, nx, ny, 300, 'melee');
    e.stun = Math.max(e.stun, e.boss ? 0.1 : 0.7);
    FX.sparks(e.x, e.y, 10, 8, [C.CY, C.CY2, C.WHITE], 110, Math.atan2(ny, nx), 0.7);
  }
  const ex = gx + Math.cos(p.aim) * 16, ey = gy + Math.sin(p.aim) * 16;
  FX.flash(ex, ey + 6, 40, 'cy', 0.08, 1);
  G.swings.push({ x: gx, y: gy, a: p.aim, life: 0.14 });
  if (hits) { Audio.meleeHit(); FX.shake(0.18, Math.cos(p.aim) * 3, Math.sin(p.aim) * 3); G.hitstop = Math.max(G.hitstop, 0.03); }
}
function hurtPlayer(p, dmg, dx = 0, dy = 0) {
  if (p.dead > 0 || p.inv > 0 || G.state !== 'play') return;
  const red = Math.min(0.75, (p.helmet ? 0.2 : 0) + (p.armor ? 0.25 : 0) + p.armorX);
  dmg = shieldAbsorb(dmg * (1 - red)); p.hp -= dmg; p.inv = 0.45; p.flash = 3;
  p.vx += dx * 160; p.vy += dy * 160;
  Audio.hurt(); FX.shake(0.32, dx * 4, dy * 4); G.hurtFx = 0.3;
  FX.sparks(p.x, p.y, 10, 8, [C.RD, C.RD2, C.WHITE], 90);
  if (p.hp <= 0) {
    p.hp = 0; p.dead = 4 - 0.6 * Meta.l('reboot'); G.stats.deaths++;
    FX.explode(p.x, p.y, 0.8); FX.pop(p.x, p.y - 30, 'OPERATOR DOWN', C.RD2);
    const lost = Math.floor(G.sats * 0.2); if (lost > 0) { G.sats -= lost; FX.pop(p.x, p.y - 20, '-' + lost + ' SATS', C.BTC); }
    G.toast('OPERATOR DOWN — REBOOT IN 4S', C.RD2);
  }
}

// ---------------------------------------------------------------------------
// NODE
// ---------------------------------------------------------------------------
// damageNode lives in 37_nodes.js (multi-node network)

// ---------------------------------------------------------------------------
// ENEMIES
// ---------------------------------------------------------------------------
function spawnEnemy(type, gate, elite) {
  const ep = G.epoch, m = (1 + Math.min(ep, 4) * 0.4 + Math.max(0, ep - 4) * 0.22 + (G.wave - 1) * 0.07) * (G.wave >= 15 ? 1 + (G.wave - 14) * 0.07 : 1) * (World.stage ? World.stage.diff : 1);
  const e = { type, x: gate.sx + rnd(-6, 6), y: gate.sy + rnd(-6, 6), entry: { x: gate.ex + rnd(-8, 8), y: gate.ey + rnd(-6, 6) }, entered: false, kvx: 0, kvy: 0, flash: 0, stun: 0, t: rnd(0, 10), dead: false, elite: !!elite, flip: false, atk: 0 };
  if (type === 'wraith') Object.assign(e, { hp: 11 * m, r: 5, spd: rnd(50, 64) * (elite ? 1.3 : 1), kbRes: 0, latched: false, sats: Math.random() < 0.55 ? 1 : 0 });
  if (type === 'drone') Object.assign(e, { hp: 40 * m, r: 6, spd: 60, kbRes: 0.3, z: 16, state: 'move', st: rnd(1, 2), lock: null, sats: 6, orbit: rnd(0, 6.28) });
  if (type === 'enforcer') Object.assign(e, { hp: 150 * m * (elite ? 1.3 : 1), r: 9, spd: 24, kbRes: 0.8, state: 'walk', st: 0, sats: 15 });
  if (type === 'printer') Object.assign(e, { hp: 1100 * m, r: 15, spd: 20, kbRes: 0.97, state: 'walk', st: 0, sprayT: 3, printT: 5, slamT: 2, sats: 0, boss: true, hb: [17, 38, 4] });
  if (type === 'cbdc') Object.assign(e, { hp: 3000 * m, r: 20, spd: 34, kbRes: 1, state: 'idle', st: 2, z: 26, orbit: -Math.PI / 2, phase: 1, sats: 0, boss: true, hb: [22, 90, 6] });
  spawnExtra(e, type, m, elite);
  if (HW.on) HW.enlist(e);
  e.maxhp = e.hp; G.enemies.push(e); if (e.boss) G.boss = e; return e;
}
function hurtEnemy(e, dmg, nx, ny, kb, src) {
  if (e.dead) return;
  let crit = false; if (G.player.crit && src !== 'aura' && Math.random() < G.player.crit) { dmg *= 2; crit = true; }
  dmg *= crewDmgMult() * ekDmgMult(e);
  e.hp -= dmg; e.flash = 2;
  if (e.type === 'quantum') e.crack = Math.max(0, e.crack - dmg / e.maxhp * 320);
  e.kvx += nx * kb * (1 - e.kbRes); e.kvy += ny * kb * (1 - e.kbRes);
  if (src !== 'arc') FX.pop(e.x + rnd(-4, 4), e.y - (e.hb ? e.hb[1] : e.type === 'enforcer' ? 34 : 26) - (e.z || 0), crit ? Math.round(dmg) + '!' : Math.round(dmg), crit ? C.RD2 : dmg >= 20 ? C.OR3 : C.WHITE);
  Audio.hit();
  if (e.hp <= 0) killEnemy(e, src, nx, ny);
}
function killEnemy(e, src, nx = 0, ny = 0) {
  e.dead = true; G.stats.kills++; maybeMagnet(e);
  if (HW.on && HW.onKill(e)) return;
  if (e.boss) { killBoss(e); if (G.boss === e) G.boss = null; return; }
  Audio.foe(e,e.type+'Down',false,.94+.12*Audio.random());
  if (e.type === 'wraith') {
    for (let i = 0; i < 10; i++) { const l = rnd(0.6, 1.3); FX.part({ x: e.x, y: e.y, z: 10, vx: rnd(-40, 40) + nx * 50, vy: rnd(-30, 30) + ny * 40, vz: rnd(20, 60), g: 40, life: l, max: l, kind: 'bill', drag: 0.94, flutter: rnd(0, 6) }); }
    FX.sparks(e.x, e.y, 10, 8, e.elite ? [C.MAG, C.PU1] : [C.GR, C.GR2], 70);
    World.stamp('ecto', e.x, e.y, e.elite);
    if (src === 'shotgun' || src === 'melee') G.hitstop = Math.max(G.hitstop, 0.02);
  } else if (e.type === 'drone') {
    FX.explode(e.x, e.y, 0.7);
    for (let i = 0; i < 5; i++) FX.part({ x: e.x, y: e.y, z: e.z, vx: rnd(-60, 60), vy: rnd(-40, 40), vz: rnd(20, 70), g: 260, life: 4, max: 4, kind: 'debris', spr: pick(ATLAS.fx.debris), bounce: 1, drag: 0.97 });
    G.hitstop = Math.max(G.hitstop, 0.045);
    if (Math.random() < 0.3) dropPickup('part', e.x, e.y);
  } else if (e.type === 'liquidator') {
    killLiquidator(e);
  } else if (e.type === 'scam' || e.type === 'hacker' || e.type === 'aidecoy') {
    killEnemy2(e, src, nx, ny);
  } else {
    FX.explode(e.x, e.y - 6, 1.4); World.stamp('crater', e.x, e.y); World.stamp('oil', e.x + 8, e.y + 2);
    for (let i = 0; i < 8; i++) FX.part({ x: e.x, y: e.y, z: 14, vx: rnd(-80, 80), vy: rnd(-50, 50), vz: rnd(30, 90), g: 260, life: 5, max: 5, kind: 'debris', spr: pick(ATLAS.fx.debris), bounce: 1, drag: 0.97 });
    G.hitstop = Math.max(G.hitstop, 0.045); FX.shake(0.5);
    dropPickup('part', e.x, e.y); if (Math.random() < 0.35) dropPickup('med', e.x + 6, e.y);
  }
  const xpv = e.type === 'wraith' ? 1 : e.type === 'scam' || e.type === 'aidecoy' ? 2 : e.type === 'drone' ? 3 : e.type === 'hacker' ? 4 : 6;
  dropPickup('xp', e.x + rnd(-3, 3), e.y, xpv);
  // transaction fees
  const fee = Math.round(e.sats * G.rewardScale());
  if (fee > 0) for (let i = 0; i < Math.min(fee, 4); i++) dropPickup('coin', e.x, e.y, Math.ceil(fee / Math.min(fee, 4)));
}
function enemyMove(e, tx, ty, spd, dt) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
  e.x += dx / d * spd * dt; e.y += dy / d * spd * dt; if (Math.abs(dx) > 1) e.flip = dx < 0;
}
function updateEnemy(e, dt) {
  const p = G.player, N = World.nearNode(e.x, e.y) || World.node;
  e.t += dt; if (e.flash > 0) e.flash--; e.stun -= dt; updateBurn(e, dt); applyWeb(e, dt); ekTick(e, dt);
  if (e.type === 'farm') { HW.farmTick(e, dt); return; }
  // knockback velocity
  e.x += e.kvx * dt; e.y += e.kvy * dt; const kd = Math.pow(0.0008, dt); e.kvx *= kd; e.kvy *= kd;
  if (!e.entered && dist(e.x, e.y, e.entry.x, e.entry.y) < 10) e.entered = true;
  if (e.boss) { if (e.stun <= 0) updateBoss(e, dt); else if (e.fly) e.z = Math.max(8, e.z - dt * 20); if (e.entered) { e.x = clamp(e.x, 20, WORLD - 20); e.y = clamp(e.y, 80, WORLD - 14); } return; }
  if (e.type === 'scam' || e.type === 'hacker' || e.type === 'aidecoy' || e.type === 'liquidator') {
    if (e.type === 'liquidator') updateLiquidator(e, dt); else updateEnemy2(e, dt);
    if (!e.fly && e.entered) World.collideCircle(e, e.r);
    if (e.entered) { e.x = clamp(e.x, 8, WORLD - 8); e.y = clamp(e.y, 70, WORLD - 8); }
    return;
  }
  const stunned = e.stun > 0, alive = p.dead <= 0;
  const pd = dist(e.x, e.y, p.x, p.y);
  if (e.type === 'wraith') {
    e.latched = false;
    if (!stunned) {
      const spd = e.spd * (e.elite ? 1 : 1);
      if (!e.entered) enemyMove(e, e.entry.x, e.entry.y, spd, dt);
      else if (alive && pd < 64 && !World.crosses(e.x,e.y,p.x,p.y)) { enemyMove(e, p.x, p.y, spd * 1.1, dt); if (pd < e.r + p.r + 3 && e.atk <= 0) { hurtPlayer(p, e.elite ? 11 : 7, (p.x - e.x) / pd, (p.y - e.y) / pd); e.atk = 0.8; } }
      else if (e.raid && HW.raid(e, spd, dt)) { /* raiders go for the mining rigs */ }
      else {
        const nd = World.distToNode(e.x, e.y);
        if (nd < e.r + 4) { e.latched = true; damageNode((e.elite ? 3.6 : 2.6) / Math.sqrt(Math.max(1, G.latchedN || 1)) * dt, e.x, e.y - 8); Audio.foe(e); if (Math.random() < dt * 6) FX.part({ x: e.x, y: e.y, z: 10, vx: (N.x - e.x) * 0.8, vy: (N.y - 14 - e.y) * 0.8, vz: 0, life: 0.3, max: 0.3, col: C.BTC, em: true, drag: 0.9 }); }
        else { const [fx, fy] = World.flowDir(e.x, e.y); e.x += fx * spd * dt; e.y += fy * spd * dt; if (Math.abs(fx) > 0.2) e.flip = fx < 0; }
      }
    }
    e.atk -= dt;
    if (Math.random() < dt * 2) FX.part({ x: e.x + rnd(-4, 4), y: e.y, z: rnd(2, 10), vx: 0, vy: 0, vz: 6, life: 0.6, max: 0.6, col: e.elite ? C.PU1 : C.GR1, kind: 'smoke', size: 1, drag: 0.9 });
  } else if (e.type === 'drone') {
    e.z = 16 + Math.sin(e.t * 3) * 2;
    const tgt = alive ? p : { x: N.x, y: N.y - 4 };
    e.st -= dt;
    if (e.state === 'move') {
      if (!e.entered) enemyMove(e, e.entry.x, e.entry.y, e.spd * 1.3, dt);
      else if (!stunned) {
        e.orbit += dt * 0.4;
        const ox = tgt.x + Math.cos(e.orbit) * 96, oy = tgt.y + Math.sin(e.orbit) * 60;
        if (dist(e.x, e.y, ox, oy) > 6) enemyMove(e, ox, oy, e.spd, dt);
        e.flip = tgt.x < e.x;
      }
      if (e.entered && e.st <= 0 && dist(e.x, e.y, tgt.x, tgt.y) < 190 && !stunned) { e.state = 'lock'; e.st = 0.85; e.lockX = tgt.x; e.lockY = tgt.y - 8; Audio.foe(e); }
    } else if (e.state === 'lock') {
      if (e.st > 0.3) { e.lockX = lerp(e.lockX, tgt.x, 0.2); e.lockY = lerp(e.lockY, tgt.y - 8, 0.2); }
      if (stunned) { e.state = 'move'; e.st = 1; }
      if (e.st <= 0) {
        const shots = e.elite ? [-0.18, 0, 0.18] : [0];
        const a0 = Math.atan2(e.lockY - (e.y - e.z + 4), e.lockX - e.x);
        for (const da of shots) G.proj.push({ x: e.x, y: e.y, z: e.z - 4, vx: Math.cos(a0 + da) * 175, vy: Math.sin(a0 + da) * 175, life: 1.6, dmg: 11, kb: 0, owner: 'e', kind: 'bolt', heading: Math.round((a0+da)*8/Math.PI)&15, px: e.x, py: e.y });
        FX.flash(e.x, e.y, 34, 'rd', 0.08); Audio.foe(e,'bolt',false);
        e.state = 'move'; e.st = rnd(1.8, 2.6) - G.epoch * 0.25;
      }
    }
  } else if (e.type === 'enforcer') {
    const nd = World.distToNode(e.x, e.y);
    const chaseP = alive && pd < 54 && !World.crosses(e.x,e.y,p.x,p.y);
    if (e.state === 'walk') {
      if (!stunned) {
        if (!e.entered) enemyMove(e, e.entry.x, e.entry.y, e.spd * 1.4, dt);
        else if (chaseP) enemyMove(e, p.x, p.y, e.spd * 1.2, dt);
        else if (nd > e.r + 6) { const [fx, fy] = World.flowDir(e.x, e.y); e.x += fx * e.spd * dt; e.y += fy * e.spd * dt; if (Math.abs(fx) > 0.2) e.flip = fx < 0; }
      }
      e.st -= dt;
      if (e.entered && e.st <= 0 && !stunned && (pd < 40 && alive || nd < e.r + 10)) { e.state = 'wind'; e.st = 1.05; Audio.foe(e); }
    } else if (e.state === 'wind') {
      e.st -= dt;
      if (e.st <= 0) {
        e.state = 'slam'; e.st = 0.35;
        const R = e.elite ? 60 : 48;
        Audio.slam(); FX.shake(0.55, 0, 5); FX.ring(e.x, e.y, R, C.RD2, 0.35, 'slam'); FX.ring(e.x, e.y, R * 0.6, C.OR2, 0.25);
        FX.sparks(e.x, e.y, 2, 24, [C.SL5, C.SL6, C.OR2], 140); FX.smoke(e.x, e.y, 2, 10, C.SL3);
        World.stamp('crater', e.x, e.y);
        if (alive && Math.hypot(p.x - e.x, (p.y - e.y) / 0.62) < R) hurtPlayer(p, e.elite ? 30 : 22, (p.x - e.x) / (pd || 1), (p.y - e.y) / (pd || 1));
        if (nd < R * 0.7) damageNode(e.elite ? 26 : 18, e.x, e.y - 10);
        for (const o of G.enemies) if (o !== e && o.type === 'wraith' && dist(o.x, o.y, e.x, e.y) < R) { o.kvx += (o.x - e.x) * 3; o.kvy += (o.y - e.y) * 3; }
      }
    } else if (e.state === 'slam') { e.st -= dt; if (e.st <= 0) { e.state = 'walk'; e.st = 2.2; } }
  }
  if (e.type !== 'drone' && e.entered) World.collideCircle(e, e.r);
  if (e.entered) { e.x = clamp(e.x, 8, WORLD - 8); e.y = clamp(e.y, 70, WORLD - 8); }
}
// soft separation so swarms don't stack
function separateEnemies() {
  // spatial hash: only test neighbours in the same / adjacent 16px cells (was O(n^2))
  const E = G.enemies, CS = 16, grid = new Map();
  for (let i = 0; i < E.length; i++) { const e = E[i]; if (e.dead) continue; const k = ((e.x / CS) | 0) * 4096 + ((e.y / CS) | 0); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(i); }
  for (let i = 0; i < E.length; i++) {
    const a0 = E[i]; if (a0.dead) continue; const cx = (a0.x / CS) | 0, cy = (a0.y / CS) | 0;
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const c = grid.get((cx + ox) * 4096 + cy + oy); if (!c) continue;
      for (const j of c) { if (j <= i) continue; const a = a0, b = E[j];
      if (a.dead || b.dead || !!a.fly !== !!b.fly) continue;
    const dx = b.x - a.x, dy = b.y - a.y, r = a.r + b.r, d2 = dx * dx + dy * dy;
    if (d2 < r * r && d2 > 0.01) { const d = Math.sqrt(d2), o = (r - d) / 2, nx = dx / d, ny = dy / d; const wa = a.boss ? 0 : a.type === 'enforcer' ? 0.2 : 1, wb = b.boss ? 0 : b.type === 'enforcer' ? 0.2 : 1; a.x -= nx * o * wa; a.y -= ny * o * wa; b.x += nx * o * wb; b.y += ny * o * wb; }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// PROJECTILES
// ---------------------------------------------------------------------------
function updateProj(b, dt) {
  const steps = 3;
  for (let s = 0; s < steps; s++) {
    b.px = b.x; b.py = b.y;
    if (b.kind === 'flame') flameStep(b, dt / steps);
    b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
    const blk = World.pointBlocked(b.x, b.y);
    if (blk && !(b.owner === 'e' && blk.type === 'node') && !(b.owner === 'p' && blk.friendly)) {
      if (b.kind === 'shell') { b.x = b.px; b.y = b.py; shellBoom(b); return; }
      if (b.owner === 'p') Combat.hit(b.wpn, b.x, b.y - b.z, b.angle);
      if (b.kind === 'flame') { b.life = 0; return; }
      FX.sparks(b.x, b.y, b.z, 5, b.owner === 'e' ? [C.RD, C.RD2] : [C.OR2, C.WHITE, C.CY2], 80, Math.atan2(-b.vy, -b.vx), 1);
      FX.flash(b.x, b.y, 18, b.owner === 'e' ? 'rd' : 'or', 0.05); Audio.clink();
      b.life = 0; return;
    }
    if (b.owner === 'p') {
      for (const e of G.enemies) {
        if (e.dead) continue;
        if (enemyHit(e, b.x, b.y, b.kind === 'pellet' || b.kind === 'flame' ? 3 : 1)) {
          if (b.kind === 'shell') { shellBoom(b); return; }
          if (b.kind === 'flame') { flameHit(b, e); continue; }
          Combat.hit(b.wpn, b.x, b.y - b.z, b.angle);
          const sp = Math.hypot(b.vx, b.vy) || 1;
          hurtEnemy(e, b.dmg, b.vx / sp, b.vy / sp, b.kb, b.wpn);
          FX.sparks(b.x, b.y, b.z, b.kind === 'pellet' ? 3 : 5, b.kind === 'pulse' || b.kind === 'pellet' ? [C.CY, C.CY2, C.WHITE] : b.wpn === 'smg' ? [C.MAG, C.PNK, C.WHITE] : [C.OR2, C.OR3, C.WHITE], 90, Math.atan2(b.vy, b.vx), 0.6);
          if (b.chain) chainArc(e, b.dmg * 0.6, b.chain, true);
          b.life = 0; return;
        }
      }
    } else {
      const p = G.player;
      if (p.dead <= 0 && dist2(b.x, b.y, p.x, p.y - 4) < (b.kind === 'orb' || b.kind === 'qbit' ? 64 : 49)) { const sp = Math.hypot(b.vx, b.vy); hurtPlayer(p, b.dmg, b.vx / sp, b.vy / sp); b.life = 0; return; }
      if (World.distToNode(b.x, b.y) < 2) { damageNode(b.dmg, b.x, b.y); b.life = 0; FX.sparks(b.x, b.y, 12, 6, [C.CY, C.CY2], 70); return; }
    }
  }
  b.life -= dt;
  if (b.kind === 'shell' && b.life <= 0) shellBoom(b);
  if (b.kind === 'spark' && Math.random() < 0.4) FX.part({ x: b.x, y: b.y, z: b.z, vx: rnd(-20, 20), vy: rnd(-20, 20), vz: 0, life: 0.12, max: 0.12, col: pick(b.wpn === 'smg' ? [C.PNK, C.MAG] : [C.CY2, C.OR3]), em: true });
}
function chainArc(src, dmg, n, violet = false) {
  let cur = src; const hit = new Set([src]);
  for (let k = 0; k < n; k++) {
    let best = null, bd = 56 * 56;
    for (const e of G.enemies) { if (e.dead || hit.has(e)) continue; const d = dist2(cur.x, cur.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
    if (!best) break;
    FX.arc(cur.x, cur.y - 10 - (cur.z || 0), best.x, best.y - 10 - (best.z || 0), violet);
    hit.add(best); const dx = best.x - cur.x, dy = best.y - cur.y, d = Math.hypot(dx, dy) || 1;
    hurtEnemy(best, dmg, dx / d, dy / d, 40, 'arc'); best.stun = Math.max(best.stun, 0.15);
    FX.flash(best.x, best.y - 8, 26, violet ? 'vi' : 'cy', 0.06);
    cur = best;
  }
  if (hit.size > 1) Audio.zap();
}

// ---------------------------------------------------------------------------
// PICKUPS
// ---------------------------------------------------------------------------
function dropPickup(type, x, y, val = 1) {
  // merge XP into a nearby shard once the floor gets crowded (fewer things to draw and light)
  if (type === 'xp' && G.picks.length > 50) { for (const k of G.picks) if (k.type === 'xp' && k.life > 5 && Math.abs(k.x - x) < 28 && Math.abs(k.y - y) < 28) { k.val += val; return; } }
  // A flyer can die over deep water or a roof. Land its loot on the closest reachable bank.
  if (World.terrain.solid(x,y)) {
    const i=clamp(x>>4,0,MAP-1), j=clamp(y>>4,4,MAP-1);
    let best=Infinity, bx=x, by=y;
    for(let r=1;r<MAP && best===Infinity;r++) {
      for(let v=Math.max(4,j-r);v<=Math.min(MAP-1,j+r);v++) for(let u=Math.max(0,i-r);u<=Math.min(MAP-1,i+r);u++) {
        if (Math.max(Math.abs(v-j),Math.abs(u-i))!==r || World.flow[v*MAP+u]>=1e9) continue;
        const d=dist2(x,y,u*TS+8,v*TS+8);
        if (d<best) { best=d; bx=u*TS+8; by=v*TS+8; }
      }
    }
    x=bx; y=by;
  }
  const a = rnd(0, Math.PI * 2), s = rnd(20, 60);
  G.picks.push({ type, x, y, z: 8, vx: Math.cos(a) * s * (type === 'xp' ? 0.4 : 1), vy: Math.sin(a) * s * 0.7 * (type === 'xp' ? 0.4 : 1), vz: rnd(50, 90), val, t: 0, life: type === 'coin' ? 40 : type === 'xp' ? 60 : 30 });
}
function updatePick(k, dt) {
  const p = G.player;
  k.t += dt; k.life -= dt;
  k.vz -= 300 * dt; k.z += k.vz * dt; if (k.z < 0) { k.z = 0; k.vz = -k.vz * 0.45; if (Math.abs(k.vz) < 15) k.vz = 0; k.vx *= 0.7; k.vy *= 0.7; if (k.type === 'coin' && Math.abs(k.vz) > 10) Audio.clink(); }
  k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= Math.pow(0.2, dt); k.vy *= Math.pow(0.2, dt); k.x = clamp(k.x, 6, WORLD - 6); k.y = clamp(k.y, 70, WORLD - 6);
  if (p.dead > 0) return;
  const d = dist(k.x, k.y, p.x, p.y - 4), mag = (magnetOn() && (k.type === 'coin' || k.type === 'xp' || k.type === 'part' || k.type === 'med')) ? 1e5 : 34 + (G.upg.magnet || 0) * 20 + p.magBonus + (k.type === 'xp' ? 14 : 0) + (p.evo && p.evo.orbs ? 40 : 0);
  if (d < mag && k.t > 0.35) { const f = mag > 1e4 ? 520 : (1 - d / mag) * 600 + 80; k.x += (p.x - k.x) / d * f * dt; k.y += (p.y - 4 - k.y) / d * f * dt; }
  if (d < 7 && k.t > 0.35) {
    k.life = 0;
    if (k.type === 'coin') { const gv = Math.round(k.val * (1 + 0.1 * Meta.l('greed'))); G.sats += gv; G.stats.earned += gv; G.coinCombo = Math.min(G.coinCombo + 1, 16); G.coinComboT = 0.6; Audio.coin(G.coinCombo); FX.pop(k.x, k.y - 12, '+' + gv, C.OR2); G.satsFx = 0.2; }
    if (k.type === 'xp') { gainXP(k.val); if(Audio.ok('xp',90)) Audio.osc('sine', 1800 + Math.min(G.coinCombo, 12) * 60, 2400, 0.04, 0.035); }
    if (k.type === 'part') { G.hashParts++; Audio.part(); FX.pop(k.x, k.y - 14, 'ASIC +5% HASH', C.CY2); FX.ring(k.x, k.y, 14, C.CY, 0.3); }
    if (k.type === 'beacon' || k.type === 'magnet') progPick(k);
    if (k.type === 'med') { p.hp = Math.min(p.maxhp, p.hp + 30); Audio.part(); FX.pop(k.x, k.y - 14, '+30 HP', C.RD2); }
  }
}

// ---------------------------------------------------------------------------
// PARTICLES
// ---------------------------------------------------------------------------
function updatePart(q, dt) {
  q.life -= dt;
  q.vz -= q.g * dt; q.z += q.vz * dt;
  const dr = Math.pow(q.drag, dt * 60); q.vx *= dr; q.vy *= dr;
  q.x += q.vx * dt; q.y += q.vy * dt;
  if (q.kind === 'bill') { q.flutter += dt * 8; q.vx += Math.sin(q.flutter) * 30 * dt; q.vz = Math.max(q.vz, -18); }
  if (q.z < 0) {
    q.z = 0;
    if (q.bounce > 0) { q.vz = -q.vz * 0.4; q.bounce--; q.vx *= 0.6; q.vy *= 0.6; if (q.kind === 'casing') Audio.clink(); }
    else if (q.kind === 'casing' || q.kind === 'debris') { // rest → bake into persistent floor decal
      if (q.kind === 'casing') { World.stamp('px', q.x, q.y, q.col === C.CY ? C.CY1 : q.col === C.RD ? C.RD1 : C.OR1); if (q.size > 1) World.stamp('px', q.x + 1, q.y, C.K); }
      else World.stamp('spr', q.x, q.y, q.spr);
      q.life = 0;
    } else { q.vz = 0; q.vx *= 0.5; q.vy *= 0.5; if (q.kind === 'bill' || q.kind === undefined) { if (q.kind === 'bill' && Math.random() < 0.6) World.stamp('px', q.x, q.y, C.GR1); q.life = Math.min(q.life, 0.05); } }
  }
}
