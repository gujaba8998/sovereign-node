// ============================================================================
// Bosses (wave 5 mini-boss, wave 10 big boss) + player helpers
// ============================================================================
const BOSS_INFO = {
  printer: { name: 'THE MONEY PRINTER', sub: 'MINI-BOSS — IT PRINTS WRAITHS. BRRRR.' },
  cbdc: { name: 'CBDC LEVIATHAN', sub: 'BOSS — TOTAL SURVEILLANCE. BREAK THE EYE.' },
};
// hitbox test shared by bullets / beams. Bosses use a tall box covering their body.
function enemyHit(e, x, y, pad = 1) {
  if (e.hb) return Math.abs(x - e.x) < e.hb[0] + pad && y > e.y - e.hb[1] - pad && y < e.y + e.hb[2] + pad;
  const rr = e.r + pad, ey = e.y - (e.type === 'enforcer' ? 6 : e.type === 'hacker' ? 9 : e.type === 'scam' ? (e.hz || 0) + e.r * 0.9 : 2);
  return dist2(x, y, e.x, ey) < rr * rr * (e.type === 'enforcer' || e.type === 'hacker' ? 2.2 : e.type === 'scam' ? 2 : 1.6);
}
function bossProj(e, x, y, a, spd, kind, dmg) {
  G.proj.push({ x, y, z: 10, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 3, dmg, kb: 0, owner: 'e', kind, heading: Math.round(a*8/Math.PI)&15, px: x, py: y });
}
function bossTarget(e) { const p = G.player; if (p.dead <= 0) return { x: p.x, y: p.y }; const N = World.nearNode(e.x, e.y) || World.node; return { x: N.x, y: N.y - 6 }; }

function updateBoss(e, dt) {
  const p = G.player, alive = p.dead <= 0, T = bossTarget(e);
  const pd = dist(e.x, e.y, p.x, p.y);
  if (e.type === 'ai' || e.type === 'quantum') { updateBoss2(e, dt); return; }
  if (e.type === 'printer') {
    const nd = World.distToNode(e.x, e.y);
    e.sprayT -= dt; e.printT -= dt; e.slamT -= dt;
    if (e.state === 'walk') {
      if (!e.entered) enemyMove(e, e.entry.x, e.entry.y, e.spd * 1.6, dt);
      else if (nd > 18) { const [fx, fy] = World.flowDir(e.x, e.y); e.x += fx * e.spd * dt; e.y += fy * e.spd * dt; if (Math.abs(fx) > 0.2) e.flip = fx < 0; }
      if (e.entered && e.sprayT <= 0) { // bill spray fan
        const a0 = Math.atan2(T.y - 6 - (e.y - 16), T.x - e.x), n = e.hp < e.maxhp / 2 ? 11 : 7;
        for (let i = 0; i < n; i++) bossProj(e, e.x, e.y - 6, a0 + (i - (n - 1) / 2) * 0.13, 120, 'bill', 9);
        FX.flash(e.x, e.y - 20, 50, 'gr', 0.1); Audio.foe(e,'bills',false); e.sprayT = 2.4;
        for (let i = 0; i < 6; i++) FX.part({ x: e.x, y: e.y, z: 18, vx: rnd(-40, 40), vy: rnd(10, 40), vz: rnd(20, 50), g: 40, life: 1, max: 1, kind: 'bill', drag: 0.94, flutter: rnd(0, 6) });
      }
      if (e.entered && e.printT <= 0) { e.state = 'print'; e.st = 1.1; Audio.foe(e,'bills',true,.71); }
      if (e.entered && e.slamT <= 0 && ((alive && pd < 46) || nd < 26)) { e.state = 'wind'; e.st = 0.9; Audio.foe(e,'enforcer',true,1.18); }
    } else if (e.state === 'print') {
      e.st -= dt;
      if (e.st <= 0) {
        const n = e.hp < e.maxhp / 2 ? 4 : 3;
        for (let i = 0; i < n; i++) { const w = spawnEnemy('wraith', { sx: e.x + rnd(-18, 18), sy: e.y + rnd(4, 14), ex: e.x, ey: e.y + 10 }, G.epoch > 0); w.entered = true; FX.ring(w.x, w.y, 12, C.GR2, 0.3); }
        FX.sparks(e.x, e.y, 8, 20, [C.GR, C.GR2, C.WHITE], 110); Audio.foe(e,'bills',false,1.2);
        e.state = 'walk'; e.printT = rnd(6, 8);
      }
    } else if (e.state === 'wind') {
      e.st -= dt;
      if (e.st <= 0) {
        const R = 64; e.state = 'slam'; e.st = 0.4; e.slamT = 4;
        Audio.slam(); FX.shake(0.6, 0, 5); FX.ring(e.x, e.y, R, C.GR2, 0.35, 'press'); FX.ring(e.x, e.y, R * 0.6, C.WHITE, 0.25); World.stamp('crater', e.x, e.y);
        FX.sparks(e.x, e.y, 2, 24, [C.SL5, C.GR, C.OR2], 150);
        if (alive && Math.hypot(p.x - e.x, (p.y - e.y) / 0.62) < R) hurtPlayer(p, 24, (p.x - e.x) / (pd || 1), (p.y - e.y) / (pd || 1));
        if (nd < R * 0.7) damageNode(20, e.x, e.y - 10);
      }
    } else if (e.state === 'slam') { e.st -= dt; if (e.st <= 0) e.state = 'walk'; }
    if (e.entered) World.collideCircle(e, 10);
  } else if (e.type === 'cbdc') {
    const ph = e.hp < e.maxhp * 0.3 ? 3 : e.hp < e.maxhp * 0.6 ? 2 : 1;
    if (ph !== e.phase) { e.phase = ph; G.banner('PHASE ' + ph, ph === 2 ? 'THE EYE DEPLOYS ITS DRONE SWARM' : 'TOTAL CONTROL MODE — IT WILL RAM YOU', C.RD2, 2.2); Audio.boss(e.type,ph); FX.shake(0.5); FX.explode(e.x, e.y - 30, 1); }
    e.z = 26 + Math.sin(e.t * 1.6) * 3;
    e.st -= dt;
    if (!e.entered) { enemyMove(e, e.entry.x, e.entry.y, 50, dt); return; }
    // hover around the node, keep distance from the operator
    if (e.state !== 'dash') {
      e.orbit += dt * 0.18 * (ph >= 2 ? 1.6 : 1);
      const ox = World.node.x + Math.cos(e.orbit) * 130, oy = World.node.y + 14 + Math.sin(e.orbit) * 54;
      if (dist(e.x, e.y, ox, oy) > 4) enemyMove(e, ox, clamp(oy, 110, WORLD - 40), e.spd, dt);
      e.flip = T.x < e.x;
    }
    if (e.state === 'idle' && e.st <= 0) {
      const pool = ph === 1 ? ['ring', 'beam', 'ring', 'beam'] : ph === 2 ? ['ring', 'beam', 'spawn', 'spiral', 'beam'] : ['spiral', 'dash', 'beam', 'ring', 'dash', 'spawn'];
      e.state = pick(pool); e.st = { ring: 0.7, beam: 1.5, spawn: 0.9, spiral: 2.6, dash: 0.9 }[e.state]; e.k = 0;
      if (e.state === 'beam' || e.state === 'dash') { e.lockX = T.x; e.lockY = T.y; Audio.foe(e,'eye'); }
      if (e.state === 'ring' || e.state === 'spawn') Audio.foe(e,'eye',true,.78);
    } else if (e.state === 'ring') {
      if (e.st <= 0) {
        const n = 14 + ph * 2;
        for (let w = 0; w < (ph >= 2 ? 2 : 1); w++) for (let i = 0; i < n; i++) bossProj(e, e.x, e.y, i / n * Math.PI * 2 + w * Math.PI / n, 95 + w * 30, 'orb', 12);
        FX.ring(e.x, e.y, 40, C.RD2, 0.3, 'eye'); FX.flash(e.x, e.y - 40, 90, 'rd', 0.15); Audio.foe(e,'beam',false,1.4); Audio.boom(0.5);
        e.state = 'idle'; e.st = rnd(1.0, 1.6) - ph * 0.15;
      }
    } else if (e.state === 'beam') {
      if (e.st > 0.55) { e.lockX = lerp(e.lockX, T.x, 0.08); e.lockY = lerp(e.lockY, T.y, 0.08); }
      if (e.st <= 0 && !e.fired) {
        e.fired = true; e.k = 0.5;
        const sx = e.x, sy = e.y, a = Math.atan2(e.lockY - sy, e.lockX - sx), L = 420, ex = sx + Math.cos(a) * L, ey = sy + Math.sin(a) * L;
        G.beams.push({ x0: sx, y0: sy - e.z - 35, x1: ex, y1: ey, gx0: sx, gy0: sy, life: 0.45, max: 0.45, col: 'rd', w: 3 });
        Audio.boom(0.6); Audio.foe(e,'beam',false); FX.shake(0.4);
        // damage along the ground line
        for (let s = 0; s < L; s += 4) {
          const x = sx + Math.cos(a) * s, y = sy + Math.sin(a) * s;
          if (alive && dist2(x, y, p.x, p.y - 4) < 64) { hurtPlayer(p, 26, Math.cos(a), Math.sin(a)); break; }
        }
        for (let s = 0; s < L; s += 4) { const x = sx + Math.cos(a) * s, y = sy + Math.sin(a) * s; if (World.distToNode(x, y) < 3) { damageNode(35, x, y); break; } }
        World.stamp('scorch', e.lockX, e.lockY);
      }
      if (e.fired) { e.k -= dt; if (e.k <= 0) { e.fired = false; e.state = 'idle'; e.st = rnd(0.8, 1.4); } }
    } else if (e.state === 'spawn') {
      if (e.st <= 0) {
        for (let i = 0; i < 1 + ph; i++) { const d = spawnEnemy('drone', { sx: e.x + rnd(-20, 20), sy: e.y + rnd(-10, 10), ex: e.x, ey: e.y }, ph >= 3); d.entered = true; FX.ring(d.x, d.y, 14, C.RD, 0.3); }
        e.state = 'idle'; e.st = 1.2;
      }
    } else if (e.state === 'spiral') {
      e.k += dt; if (e.k > 0.09) { e.k = 0; const a = e.t * 3.2; for (let j = 0; j < 3; j++) bossProj(e, e.x, e.y, a + j * Math.PI * 2 / 3, 105, 'orb', 10); Audio.foe(e,'bolt',false,.65); }
      if (e.st <= 0) { e.state = 'idle'; e.st = 1.2; }
    } else if (e.state === 'dash') {
      if (!e.dashing && e.st <= 0) { e.dashing = true; e.st = 0.55; const a = Math.atan2(e.lockY - e.y, e.lockX - e.x); e.dvx = Math.cos(a) * 330; e.dvy = Math.sin(a) * 330; Audio.boom(0.7); }
      else if (e.dashing) {
        e.x += e.dvx * dt; e.y += e.dvy * dt; e.x = clamp(e.x, 30, WORLD - 30); e.y = clamp(e.y, 100, WORLD - 30);
        FX.smoke(e.x, e.y, 10, 1, C.RD1);
        if (alive && pd < 22) hurtPlayer(p, 30, e.dvx / 330, e.dvy / 330);
        if (World.distToNode(e.x, e.y) < 20 && !e.hitNode) { e.hitNode = true; damageNode(40, e.x, e.y); }
        if (e.st <= 0) {
          e.dashing = false; e.hitNode = false; e.state = 'idle'; e.st = 1.3;
          Audio.slam(); FX.shake(0.6); FX.ring(e.x, e.y, 64, C.RD2, 0.35, 'slam'); World.stamp('crater', e.x, e.y);
          if (alive && Math.hypot(p.x - e.x, (p.y - e.y) / 0.62) < 64) hurtPlayer(p, 18, (p.x - e.x) / (pd || 1), (p.y - e.y) / (pd || 1));
        }
      }
    }
  }
}
function killBoss(e) {
  G.stats.bosses = (G.stats.bosses || 0) + 1;
  const big = e.type !== 'printer';
  G.hitstop = 0.12; FX.shake(1);
  const n = big ? 8 : 4;
  for (let i = 0; i < n; i++) G.timers.push({ t: i * 0.18, fn: () => FX.explode(e.x + rnd(-24, 24), e.y + rnd(-10, 10) - (big ? 20 : 8), 1.3) });
  G.timers.push({ t: n * 0.18 + 0.1, fn: () => { FX.explode(e.x, e.y - 10, 2.2); World.stamp('crater', e.x, e.y); FX.ring(e.x, e.y, 120, C.OR3, 0.6, 'fall'); } });
  const sats = big ? 400 : 150;
  for (let i = 0; i < 16; i++) dropPickup('coin', e.x, e.y, Math.round(sats / 16));
  for (let i = 0; i < (big ? 4 : 2); i++) dropPickup('part', e.x, e.y);
  dropPickup('med', e.x, e.y);
  for (let i = 0; i < 10; i++) dropPickup('xp', e.x + rnd(-10, 10), e.y + rnd(-6, 6), big ? 8 : 4);
  G.player.emp = Math.min(9, (G.player.emp || 0) + 2);
  G.banner(BOSS_INFO[e.type].name + ' DOWN', BOSS_INFO[e.type].dead, C.OR2, 3.5);
  for (const o of G.enemies) if (o.type === 'aidecoy') o.life = 0;
  Audio.boss('down'); Audio.block();
}

// ---------------------------------------------------------------------------
// HELPERS: sentry turrets, HODL companion drone, EMP grenades, railgun
// ---------------------------------------------------------------------------
const TURRET_SLOTS = [[226, 336], [350, 336], [288, 388], [288, 250], [198, 260], [378, 380]]; // district-local, add OX when placing
function nearestEnemy(x, y, range) {
  let best = null, bd = range * range;
  for (const e of G.enemies) { if (e.dead || !e.entered) continue; const d = dist2(x, y, e.x, e.y - (e.hb ? 14 : 0)); if (d < bd) { bd = d; best = e; } }
  return best;
}
// Shop guns shoot straight, so they only pick targets with no city block in the way.
// Other terrain (water, garden banks, rock) lets shots through. Test the ray last: it is the slow part.
function clearTarget(x, y, range) {
  let best = null, bd = range * range;
  const city = World.stage.id === 'us';
  for (const e of G.enemies) {
    if (e.dead || !e.entered) continue;
    const d = dist2(x, y, e.x, e.y - (e.hb ? 14 : 0));
    if (d < bd && !(city && World.crosses(x, y, e.x, e.y))) { bd = d; best = e; }
  }
  return best;
}
function updateHelpers(dt) {
  for (const t of G.turrets) {
    t.cd -= dt; t.flash -= dt;
    const e = clearTarget(t.x, t.y, 140);
    if (e) {
      const ty = e.y - (e.hb ? 18 : e.type === 'drone' ? e.z * 0.4 : 4);
      t.aim = Math.atan2(ty - (t.y - 12), e.x - t.x);
      if (t.cd <= 0) {
        t.cd = 0.32; t.flash = 0.05;
        const mx = t.x + Math.cos(t.aim) * 12, my = t.y - 12 + Math.sin(t.aim) * 12, a = t.aim + rnd(-0.04, 0.04);
        G.proj.push({ x: mx, y: my + 11, z: 11, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, life: 0.45, dmg: 9 * G.player.dmgMult, kb: 30, owner: 'p', kind: 'spark', wpn: 'turret', px: mx, py: my });
        FX.flash(mx, my + 10, 26, 'or', 0.05); Audio.osc('square', 1200, 400, 0.04, 0.025);
      }
    } else t.aim += dt * 0.6;
  }
  const b = G.buddy, p = G.player;
  if (b) {
    b.t += dt; b.cd -= dt;
    let tx = p.x + Math.cos(b.t * 1.4) * 20, ty = p.y + Math.sin(b.t * 1.4) * 12;
    // beside a building the orbit would dip into the wall and jam the gun: hold over the operator
    if (World.stage.id === 'us' && World.crosses(p.x, p.y, tx, ty)) { tx = p.x; ty = p.y; }
    b.x = lerp(b.x, tx, Math.min(1, dt * 4)); b.y = lerp(b.y, ty, Math.min(1, dt * 4));
    const e = p.dead <= 0 ? clearTarget(b.x, b.y, 130) : null;
    if (e && b.cd <= 0) {
      b.cd = 0.55; const ty2 = e.y - (e.hb ? 18 : 2), a = Math.atan2(ty2 - b.y, e.x - b.x);
      G.proj.push({ x: b.x, y: b.y, z: 16, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, life: 0.5, dmg: 13 * p.dmgMult, kb: 50, owner: 'p', kind: 'pulse', wpn: 'buddy', px: b.x, py: b.y });
      FX.flash(b.x, b.y - 16, 22, 'cy', 0.05); Audio.osc('square', 1600, 600, 0.04, 0.03);
    }
  }
  for (const n of G.nades) {
    n.t += dt; n.vz -= 420 * dt; n.z += n.vz * dt; n.x += n.vx * dt; n.y += n.vy * dt;
    if (n.z <= 0 && n.t > 0.1) { n.z = 0; n.vz = Math.abs(n.vz) * 0.3; n.vx *= 0.5; n.vy *= 0.5; }
    if (n.t >= 0.75) { n.done = true; empBlast(n.x, n.y); }
  }
  G.nades = G.nades.filter(n => !n.done);
  for (const bm of G.beams) bm.life -= dt; G.beams = G.beams.filter(bm => bm.life > 0);
  for (const tm of G.timers) { tm.t -= dt; if (tm.t <= 0 && !tm.done) { tm.done = true; tm.fn(); } }
  G.timers = G.timers.filter(tm => !tm.done);
}
function throwNade(p) {
  if (!p.emp || p.dead > 0) { Audio.empty(); return; }
  p.emp--;
  const tx = Input.wx, ty = Input.wy + 8, d = Math.min(150, dist(p.x, p.y, tx, ty)), a = Math.atan2(ty - p.y, tx - p.x);
  G.nades.push({ x: p.x, y: p.y, z: 14, vx: Math.cos(a) * d / 0.7, vy: Math.sin(a) * d / 0.7, vz: 150, t: 0 });
  Audio.melee();
}
function empBlast(x, y) {
  const R = 58;
  FX.ring(x, y, R, C.CY2, 0.4, 'emp'); FX.ring(x, y, R * 0.6, C.WHITE, 0.25); FX.flash(x, y, 110, 'cy', 0.35, 1.3);
  FX.sparks(x, y, 4, 30, [C.CY, C.CY2, C.WHITE], 160); FX.shake(0.35);
  Audio.cue('emp','gun');
  for (const e of G.enemies) {
    if (e.dead || Math.hypot(e.x - x, (e.y - y) / 0.62) > R + e.r) continue;
    const d = dist(x, y, e.x, e.y) || 1;
    e.stun = Math.max(e.stun, e.boss ? 1.2 : 2.6);
    if (e.type === 'drone' && e.state === 'lock') e.state = 'move';
    FX.arc(x, y - 6, e.x, e.y - 10 - (e.z || 0));
    hurtEnemy(e, 30 * G.player.dmgMult, (e.x - x) / d, (e.y - y) / d, 160, 'emp');
  }
  for (const k of G.proj) if (k.owner === 'e' && dist(k.x, k.y, x, y) < R) k.life = 0; // fries hostile projectiles
}
function railShot(p, mx, my) {
  const a = p.aim, L = 340, hit = new Set(); let ex = mx + Math.cos(a) * L, ey = my + Math.sin(a) * L;
  for (let s = 0; s < L; s += 2) {
    const x = mx + Math.cos(a) * s, y = my + 11 + Math.sin(a) * s;
    const blk = World.pointBlocked(x, y);
    if (blk && !blk.friendly) { ex = x; ey = y - 11; Combat.hit('rail', ex, ey, a); FX.sparks(x, y, 11, 10, [C.CY2, C.WHITE], 110, a + Math.PI, 1); break; }
    for (const e of G.enemies) if (!e.dead && !hit.has(e) && enemyHit(e, x, y, 3 + wBonus(p, 'rail') * 3)) hit.add(e);
  }
  for (const e of hit) { Combat.hit('rail', e.x, e.y - 11, a); hurtEnemy(e, WEAPONS.rail.dmg * p.dmgMult * wDmg(p, 'rail'), Math.cos(a), Math.sin(a), WEAPONS.rail.kb, 'rail'); FX.sparks(e.x, e.y, 12, 10, [C.CY, C.CY2, C.WHITE], 120, a, 0.6); }
  // Leave a translucent residue along the exact, unobstructed shot path.
  const g = World.decalX;
  g.save(); g.globalAlpha = 0.32; g.fillStyle = PAL[C.K];
  pxLine(g, mx, my + 11, ex, ey + 11, 2, 5); g.restore();
  G.beams.push({ rail: true, x0: mx, y0: my, x1: ex, y1: ey, life: 0.16, max: 0.16, col: 'mint', w: 2 + wBonus(p, 'rail') * 2 });
  if (hit.size >= 2) { G.hitstop = Math.max(G.hitstop, 0.045); FX.pop(p.x, p.y - 34, 'PIERCE x' + hit.size, C.CY2); }
}
