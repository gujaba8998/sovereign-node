'use strict';
// ============================================================================
// Extra arsenal: Block Bomber (grenade launcher), Fee Burner (flamethrower),
// Hash Cannon (spin-up minigun) + the end-of-wave FINAL SURGE
// ============================================================================
Object.assign(WEAPONS, {
  launcher: { name: 'BLOCK BOMBER', mag: 4, rate: 0.72, dmg: 60, spd: 230, spread: 0.02, pellets: 1, kb: 170, reload: 1.6, life: 0.62, kick: 5, recoil: 4, fx: 'shotgun', proj: 'shell' },
  flamer: { name: 'FEE BURNER', mag: 70, rate: 0.035, dmg: 4, spd: 200, spread: 0.2, pellets: 1, kb: 8, reload: 1.9, life: 0.34, kick: 0.3, recoil: 0.5, fx: 'smg', proj: 'flame' },
  minigun: { name: 'HASH CANNON', mag: 140, rate: 0.045, dmg: 8, spd: 470, spread: 0.07, pellets: 1, kb: 40, reload: 2.4, life: 0.6, kick: 1, recoil: 1, fx: 'smg', proj: 'slug' },
});
WEAPON_ORDER.push('launcher', 'flamer', 'minigun');

function paintWeapon2(kind) {
  let p, gx, gy, mz;
  if (kind === 'launcher') { // stubby drum launcher, orange-capped shells
    p = new Pnt(18, 9); gx = 4; gy = 6; mz = 17;
    p.boxV(4, 1, 13, 4, [C.SL2, C.SL3, C.SL4, C.SL5], 0.9, 0.3); p.ell(8, 5, 3.5, 3, [C.MID, C.SL2, C.SL4], 0.3);
    p.boxV(0, 4, 6, 3, R.slate); p.rect(15, 1, 2, 4, C.SL6);
    p.glow = true; p.set(7, 4, C.BTC); p.set(9, 4, C.OR2); p.set(16, 2, C.OR3); p.glow = false;
  } else if (kind === 'flamer') { // tank-fed nozzle with pilot light
    p = new Pnt(19, 9); gx = 4; gy = 6; mz = 18;
    p.boxV(3, 2, 14, 2, R.metal, 0.9, 0.3); p.ell(6, 6, 3, 2.5, [C.RD0, C.RD1, C.RD, C.RD2], 0.3);
    p.boxV(0, 4, 5, 3, R.slate); p.rect(16, 1, 2, 4, C.SL5);
    p.glow = true; p.set(18, 3, C.OR3); p.set(17, 3, C.BTC); p.glow = false;
  } else { // minigun: 3 barrels + drum
    p = new Pnt(22, 9); gx = 4; gy = 6; mz = 21;
    for (let i = 0; i < 3; i++) p.rect(8, 1 + i * 1, 13, 1, [C.SL5, C.SL6, C.SL4][i]);
    p.boxV(3, 1, 6, 5, R.slate); p.ell(5, 6, 3, 2.5, [C.MID, C.SL2, C.SL3], 0.3); p.rect(20, 0, 2, 5, C.SL3);
    p.glow = true; p.set(6, 3, C.BTC); p.set(12, 4, C.OR2); p.glow = false;
  }
  p.set(gx - 1, gy, C.SL2); p.set(gx, gy, C.SL3); p.set(gx - 1, gy + 1, C.SL1); p.set(gx, gy + 1, C.SL2);
  return { p, gx, gy, mz };
}
function bakeArsenal() {
  for (const k of ['launcher', 'flamer', 'minigun']) {
    const { p, gx, gy, mz } = paintWeapon2(k), size = Math.ceil(Math.max(p.w, p.h) * 2.2) + 4, pv = p.flipV(), frames = [];
    for (let i = 0; i < NROT; i++) {
      const a = i / NROT * Math.PI * 2, left = Math.cos(a) < -0.01;
      frames.push(mkSpr(rotPnt(left ? pv : p, gx + 0.5, (left ? p.h - 1 - gy : gy) + 0.5, a, size).outline(C.K), size / 2, size / 2));
    }
    ATLAS.weapons[k] = { frames, mz, size };
  }
}

// Block Bomber shell detonation
function shellBoom(b) {
  if (b.boomed) return; b.boomed = true; b.life = 0;
  const R = 34 + (b.bon || 0) * 8;
  FX.explode(b.x, b.y, 1.1); FX.ring(b.x, b.y, R, C.OR2, 0.3); World.stamp('scorch', b.x, b.y); Audio.boom(0.6); FX.shake(0.22);
  for (const e of G.enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - b.x, (e.y - b.y) / 0.7); if (d > R + (e.r || 6)) continue;
    const k = 1 - 0.5 * clamp(d / R, 0, 1), nx = (e.x - b.x) / (d || 1), ny = (e.y - b.y) / (d || 1);
    hurtEnemy(e, b.dmg * k, nx, ny, b.kb, 'launcher');
  }
  G.hitstop = Math.max(G.hitstop, 0.02);
}
// Fee Burner: flames pierce, set enemies burning
function flameHit(b, e) {
  b.hit = b.hit || new Set(); if (b.hit.has(e)) return; b.hit.add(e);
  const sp = Math.hypot(b.vx, b.vy) || 1; hurtEnemy(e, b.dmg, b.vx / sp, b.vy / sp, b.kb, 'flamer');
  e.burn = Math.max(e.burn || 0, 1.6 + (b.bon || 0) * 0.5); e.burnD = 7 * G.player.dmgMult * (1 + (b.bon || 0) * 0.3);
}
function updateBurn(e, dt) {
  if (!(e.burn > 0) || e.dead) return;
  e.burn -= dt; e.burnT = (e.burnT || 0) - dt;
  if (Math.random() < dt * 14) FX.part({ x: e.x + rnd(-4, 4), y: e.y, z: 6 + rnd(0, 10), vx: rnd(-6, 6), vy: rnd(-4, 4), vz: rnd(15, 30), life: 0.35, max: 0.35, col: pick([C.OR3, C.OR2, C.BTC, C.RD2]), em: true, drag: 0.9 });
  if (e.burnT <= 0) { e.burnT = 0.3; hurtEnemy(e, e.burnD * 0.3, 0, 0, 0, 'burn'); }
}
function flameStep(b, dt) {
  const d = Math.pow(0.06, dt); b.vx *= d; b.vy *= d; b.age = (b.age || 0) + dt;
}
function drawProj2(ctx, b, x, y) {
  if (b.kind === 'shell') { ctx.fillStyle = PAL[C.K]; ctx.fillRect(x - 2, y - 1, 4, 3); ctx.fillStyle = PAL[C.SL5]; ctx.fillRect(x - 1, y - 1, 3, 2); ctx.fillStyle = PAL[C.BTC]; ctx.fillRect(x, y, 1, 1); return true; }
  if (b.kind === 'flame') {
    const k = clamp((b.age || 0) / 0.34, 0, 1), s = 2 + Math.floor(k * 4);
    ctx.globalAlpha = 0.9 - k * 0.5; ctx.fillStyle = PAL[k < 0.25 ? C.OR3 : k < 0.5 ? C.OR2 : k < 0.75 ? C.BTC : C.RD1];
    ctx.fillRect(x - (s >> 1), y - (s >> 1), s, s); if (k < 0.6) { ctx.fillStyle = PAL[C.OR3]; ctx.fillRect(x, y, 1, 1); } ctx.globalAlpha = 1; return true;
  }
  if (b.kind === 'slug') { const sp = Math.hypot(b.vx, b.vy) || 1, dx = b.vx / sp, dy = b.vy / sp; ctx.fillStyle = PAL[C.BTC]; pxLine(ctx, x - dx * 6, y - dy * 6, x, y); ctx.fillStyle = PAL[C.OR3]; ctx.fillRect(x, y, 1, 1); return true; }
  return false;
}

// FINAL SURGE: from wave 3, when most of the wave is out the gates burst open
function maybeSurge(G) {
  if (G.wave < 3 || G.surged || !G.queueTotal || G.bossPending || G.boss) return;
  if (G.queue.length > G.queueTotal * 0.2) return;
  G.surged = true;
  const w = G.wave, n = Math.round(G.queueTotal * (0.55 + Math.min(0.45, w * 0.03)));
  const MX = World.stage.mix, add = [];
  for (let i = 0; i < n; i++) { const r = Math.random(); add.push(r < 0.68 ? 'wraith' : r < 0.68 + 0.14 * MX.scam ? 'scam' : r < 0.9 ? 'drone' : 'enforcer'); }
  G.queue.push(...add.map(t => ({ t, elite: Math.random() < Math.min(0.5, G.epoch * 0.2) })));
  G.surgeT = 7; G.spawnT = 0.3;
  G.banner('FINAL SURGE', n + ' HOSTILES BREACHING ALL GATES', C.RD2, 2.6);
  Audio.siren(); FX.shake(0.3);
}
