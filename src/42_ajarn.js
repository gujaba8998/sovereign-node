'use strict';
// ============================================================================
// AJARN TUM — friendly Thai Bitcoin educator NPC (appears with his consent,
// nickname only). Drops in every other wave, fights with laser eyes and leaves
// a special item.
// ============================================================================
const TUM_LINES = ['STAY HUMBLE, STACK SATS!', 'NOT YOUR KEYS, NOT YOUR COINS', 'HODL THE LINE!', 'FIX THE MONEY, FIX THE WORLD', '21 MILLION. NEVER MORE.', 'LOW TIME PREFERENCE WINS', 'TICK TOCK, NEXT BLOCK', 'RUN YOUR OWN NODE!'];
const TUM_GIFTS = {
  laser: { name: 'LASER EYES', desc: '20S OF AUTO LASER BEAMS', col: C.RD2 },
  hodl: { name: 'HODL SHIELD', desc: 'NODES INVULNERABLE 15S + FULL SHIELD', col: C.CY2 },
  pill: { name: 'ORANGE PILL', desc: 'FULL HEAL + INSTANT LEVEL UP', col: C.BTC },
  wallet: { name: 'COLD WALLET', desc: 'BONUS SATS STASH', col: C.OR3 },
};

// --- art -------------------------------------------------------------------
function paintTumHead(p, cx, top, eyeFrame) {
  // short black hair with a soft side part
  p.ell(cx, top + 4, 6, 4.5, [C.K, C.MID, C.SL1], 0.3);
  // face
  p.ell(cx, top + 8, 5.5, 5, [C.SK0, C.SK, C.SK2], 0.35);
  p.rect(cx - 6, top + 3, 12, 3, C.K); p.set(cx + 2, top + 3, C.SL1); p.set(cx + 3, top + 2, C.MID); p.rect(cx - 6, top + 6, 1, 2, C.K); p.rect(cx + 5, top + 6, 1, 2, C.K);
  // round thin glasses
  for (const ex of [cx - 3, cx + 2]) { p.rect(ex - 1, top + 6, 3, 1, C.K); p.rect(ex - 1, top + 9, 3, 1, C.K); p.set(ex - 2, top + 7, C.K); p.set(ex - 2, top + 8, C.K); p.set(ex + 2, top + 7, C.K); p.set(ex + 2, top + 8, C.K); p.rect(ex - 1, top + 7, 3, 2, C.SK2); p.set(ex, top + 8, C.K); }
  p.set(cx, top + 7, C.K); p.set(cx + 1, top + 7, C.K); // bridge
  // the laser eye (left lens)
  p.glow = true; p.rect(cx - 4, top + 7, 3, 2, eyeFrame ? C.RD2 : C.RD); p.set(cx - 3, top + 7, C.WHITE); p.glow = false;
  // big friendly smile
  p.rect(cx - 2, top + 11, 5, 1, C.K); p.rect(cx - 2, top + 12, 5, 1, C.WHITE); p.set(cx - 3, top + 11, C.SK0); p.set(cx + 3, top + 11, C.SK0); p.rect(cx - 1, top + 13, 3, 1, C.SK0);
}
function paintTum(f, walk) {
  const W = 20, H = 32, cx = 10, foot = 31, p = new Pnt(W, H), ph = f / 4 * Math.PI * 2;
  const bob = walk ? Math.round(Math.abs(Math.sin(ph))) : (f % 2);
  // legs (dark trousers) + shoes
  for (const [lx, s] of [[cx - 4, 1], [cx + 1, -1]]) {
    const lift = walk ? Math.round(Math.max(0, Math.sin(ph) * s) * 2) : 0;
    p.boxH(lx, foot - 8, 3, 7 - lift, [C.K, C.MID, C.SL1]); p.rect(lx - (s > 0 ? 1 : 0), foot - 1 - lift, 4, 1, C.K);
  }
  // navy polo
  const ty = foot - 17 + bob;
  p.boxH(cx - 5, ty, 10, 10, [C.MID, C.SL1, C.SL2, C.BLU0], 0.2);
  p.rect(cx - 2, ty, 5, 1, C.SL4); p.set(cx, ty + 1, C.SL4); p.set(cx, ty + 2, C.SL1); p.set(cx, ty + 3, C.SL1); // collar + placket
  p.glow = true; p.set(cx + 3, ty + 3, C.BTC); p.glow = false; // little ₿ pin
  // arms (short sleeves → skin forearms), swinging
  for (const s of [-1, 1]) { const sw = walk ? Math.round(Math.sin(ph) * s * 1.5) : 0; p.rect(cx + s * 6 - (s > 0 ? 1 : 0), ty + 1 + sw, 2, 3, C.SL2); p.rect(cx + s * 6 - (s > 0 ? 1 : 0), ty + 4 + sw, 2, 3, C.SK); p.set(cx + s * 6 - (s > 0 ? 1 : 0), ty + 7 + sw, C.SK0); }
  paintTumHead(p, cx, ty - 14, f % 2);
  return p.outline(C.K);
}
function paintTumPortrait(f) {
  const p = new Pnt(30, 30);
  p.rect(0, 0, 30, 30, C.MID);
  for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) if (Math.hypot(i - 15, j - 14) > 12 && Math.hypot(i - 15, j - 14) < 13.5) p.set(i, j, C.OR1);
  // shoulders
  p.ell(15, 31, 13, 7, [C.MID, C.SL1, C.SL2, C.BLU0], 0.2); p.rect(12, 24, 7, 2, C.SL4);
  // head (scaled up by hand)
  p.ell(15, 9, 10, 7, [C.K, C.MID, C.SL1], 0.3);
  p.ell(15, 15, 9, 9, [C.SK0, C.SK, C.SK2], 0.35);
  p.rect(6, 6, 18, 4, C.K); p.rect(19, 5, 3, 1, C.SL1); p.rect(6, 10, 2, 4, C.K); p.rect(22, 10, 2, 4, C.K);
  for (const ex of [11, 19]) { p.rect(ex - 3, 12, 6, 1, C.K); p.rect(ex - 3, 17, 6, 1, C.K); p.rect(ex - 4, 13, 1, 4, C.K); p.rect(ex + 3, 13, 1, 4, C.K); p.rect(ex - 3, 13, 6, 4, C.SK2); p.rect(ex - 1, 14, 2, 2, C.K); p.set(ex + 1, 13, C.WHITE); }
  p.rect(14, 13, 3, 1, C.K);
  p.glow = true; p.rect(8, 13, 6, 4, f ? C.RD2 : C.RD); p.rect(9, 14, 2, 1, C.WHITE); p.rect(0, 14, 8, 1, C.RD2); p.glow = false;
  p.rect(11, 20, 9, 1, C.K); p.rect(11, 21, 9, 2, C.WHITE); p.rect(10, 20, 1, 1, C.SK0); p.rect(20, 20, 1, 1, C.SK0); p.rect(12, 23, 7, 1, C.SK0);
  return p;
}
function paintGift(kind, f) {
  const p = new Pnt(14, 14), col = { laser: [C.RD0, C.RD1, C.RD, C.RD2], hodl: [C.CY0, C.CY1, C.CY, C.CY2], pill: [C.BR1, C.OR1, C.BTC, C.OR3], wallet: [C.SL2, C.SL4, C.SL5, C.OR3] }[kind];
  p.block(1, 4, 12, 3, 8, col, col);
  p.glow = true; p.rect(6, 4, 2, 11 - 4, C.OR3); p.rect(1, 8, 12, 1, C.OR3); if (f) { p.set(3, 3, C.WHITE); p.set(11, 2, C.WHITE); } p.glow = false;
  return p.outline(C.K);
}
function bakeTum() {
  ATLAS.tum = { walk: [0, 1, 2, 3].map(f => mkSpr(paintTum(f, true), 10, 31)), idle: [0, 1].map(f => mkSpr(paintTum(f, false), 10, 31)), port: [0, 1].map(f => paintTumPortrait(f).toCanvas()), gift: {} };
  for (const k in TUM_GIFTS) ATLAS.tum.gift[k] = [0, 1].map(f => mkSpr(paintGift(k, f), 7, 13));
}

// --- behaviour -----------------------------------------------------------------
function tumSchedule(w) { G.tum = null; G.tumWave = false; G.tumCall = (w === 1 && typeof DEMO_HELPER !== 'undefined' && DEMO_HELPER === 'tum') ? 3 : 0; if (w === 1) G.tumCd = 0; }
// Ajarn Tum is not picked: he shows up by himself when a node or the player is close to dying.
function tumCrisis() {
  const p = G.player;
  if (p.dead <= 0 && p.hp < p.maxhp * 0.25) return 'player';
  for (const n of G.nodes || []) if (n.state === 'alive' && n.hp < n.maxHp * 0.3) return n;
  return null;
}
function tumRescueCheck(dt) {
  G.tumCd = Math.max(0, (G.tumCd || 0) - dt);
  if (G.phase !== 'wave' || G.tum || G.tumWave || G.tumCd > 0 || G.tumCall > 0) return;
  const c = tumCrisis(); if (!c) return;
  G.tumWave = true; G.tumCd = 150; tumArrive(c);
}
function tumArrive(c) {
  const p = G.player, nodeIn = c && c !== 'player';
  const ax = nodeIn ? c.x : p.x, ay = nodeIn ? c.y + 34 : p.y;
  const gate = World.gates.reduce((a, g) => dist(g.ex, g.ey, ax, ay) < dist(a.ex, a.ey, ax, ay) ? g : a);
  G.tum = { x: ax + 18, y: ay + 6, gate, state: 'help', t: 0, shotT: 0.3, flip: true, moving: false, gave: false, line: null, lineT: 0, rescue: c ? (nodeIn ? 'node' : 'player') : null };
  // arrival burst: stun and push back hostiles around the one in danger
  FX.ring(ax, ay, 90, C.OR2, 0.5); FX.ring(ax, ay, 60, C.RD2, 0.4); FX.shake(0.4);
  for (const e of G.enemies) { const d = dist(e.x, e.y, ax, ay); if (d < 90) { e.stun = Math.max(e.stun, e.boss ? 0.4 : 2); if (!e.boss && d > 1) { e.x += (e.x - ax) / d * 14; e.y += (e.y - ay) / d * 14; } } }
  G.toast(c ? 'AJARN TUM TO THE RESCUE!' : 'AJARN TUM HAS ARRIVED TO HELP!', C.OR3, 3);
  Audio.osc('triangle', 660, 990, 0.12, 0.08); Audio.osc('triangle', 990, 1320, 0.12, 0.08, Audio.sfx, 0.12);
  tumSay(c ? pick(['HOLD ON! I GOT YOU!', 'DONT PANIC SELL!', 'STAY CALM AND HODL!']) : pick(TUM_LINES));
}
function tumSay(msg) { const T = G.tum; if (!T) return; T.line = msg; T.lineT = 3.6; G.tumTalk = { msg, t: 4 }; }
function updateTum(dt) {
  const p = G.player;
  if (G.tumTalk) { G.tumTalk.t -= dt; if (G.tumTalk.t <= 0) G.tumTalk = null; }
  if (G.tumCall > 0 && G.phase === 'wave') {
    G.tumCall -= dt;
    if (G.tumCall <= 0) { G.tumWave = true; tumArrive(null); }
  }
  tumRescueCheck(dt);
  const T = G.tum; if (!T) return;
  T.t += dt; T.lineT -= dt;
  let tx, ty, spd = 80;
  if (T.state === 'leave') { tx = T.gate.sx; ty = T.gate.sy; }
  else { const a = G.t * 0.6; tx = p.x + Math.cos(a) * 26; ty = p.y + 12 + Math.sin(a) * 10; }
  const dx = tx - T.x, dy = ty - T.y, d = Math.hypot(dx, dy);
  T.moving = d > 6;
  if (T.moving) { const s = Math.min(d, spd * dt) / d; T.x += dx * s; T.y += dy * s; T.flip = dx < 0; if (T.state !== 'leave') { World.collideCircle(T, 5); } }
  if (T.state === 'enter' && dist(T.x, T.y, p.x, p.y) < 60) { T.state = 'help'; T.t = 0; tumSay(pick(TUM_LINES)); }
  if (T.state === 'help') {
    // laser eyes
    T.shotT -= dt;
    if (T.shotT <= 0) {
      let best = null, bd = 170 * 170; for (const e of G.enemies) { if (e.dead || !e.entered) continue; const q = dist2(e.x, e.y, T.x, T.y); if (q < bd) { bd = q; best = e; } }
      if (best) { T.shotT = 0.75; laserEye(T.x + (T.flip ? 1 : -1), T.y - 23, best, 34 * (1 + G.wave * 0.08), 'tum'); T.flip = best.x < T.x; }
      else T.shotT = 0.3;
    }
    if (T.t > (T.rescue ? 3 : 9) && !T.gave) { T.gave = true; const kind = T.rescue === 'node' ? 'hodl' : T.rescue === 'player' ? 'pill' : pick(Object.keys(TUM_GIFTS)); G.gift = { kind, x: clamp(T.x + (T.flip ? -14 : 14), 20, WORLD - 20), y: T.y + 4, t: 0 }; tumSay('TAKE THIS: ' + TUM_GIFTS[kind].name + '!'); FX.ring(G.gift.x, G.gift.y, 18, C.OR3, 0.4); Audio.levelUp ? Audio.levelUp() : Audio.osc('triangle', 880, 1760, 0.2, 0.08); }
    if (T.t > 24) { T.state = 'leave'; tumSay(pick(['SEE YOU AT THE NEXT BLOCK!', 'KEEP STACKING!', 'HODL ON, FRIEND!'])); }
  }
  if (T.state === 'leave' && d < 8) G.tum = null;
  if (T.moving && Math.random() < dt * 8) FX.part({ x: T.x + rnd(-3, 3), y: T.y, z: 1, vx: rnd(-8, 8), vy: rnd(-4, 4), vz: 8, g: 60, life: 0.3, max: 0.3, col: C.SL3, drag: 0.9 });
}
function laserEye(x, y, e, dmg, src) {
  const ey = e.y - (e.hb ? 22 : e.type === 'drone' ? (e.z || 0) * 0.6 + 6 : 8);
  G.lasers = G.lasers || []; G.lasers.push({ x0: x, y0: y, x1: e.x, y1: ey, life: 0.14 });
  FX.flash(e.x, ey, 40, 'rd', 0.1, 1.2); FX.sparks(e.x, ey, 6, 8, [C.RD2, C.WHITE, C.OR3], 100);
  hurtEnemy(e, dmg, 0, 0, 60, src); Audio.osc('sawtooth', 2400, 600, 0.09, 0.045);
}
function updateGifts(dt) {
  const p = G.player;
  if (G.lasers) { for (const l of G.lasers) l.life -= dt; G.lasers = G.lasers.filter(l => l.life > 0); }
  if (G.hodlT > 0) G.hodlT -= dt;
  if (p.laserT > 0) {
    p.laserT -= dt; p.laserCd = (p.laserCd || 0) - dt;
    if (p.laserCd <= 0 && p.dead <= 0) {
      let best = null, bd = 180 * 180; for (const e of G.enemies) { if (e.dead || !e.entered) continue; const q = dist2(e.x, e.y, p.x, p.y); if (q < bd) { bd = q; best = e; } }
      if (best) { p.laserCd = 0.42; laserEye(p.x + (p.flip ? -2 : 2), p.y - 18, best, 26 * p.dmgMult, 'laser'); } else p.laserCd = 0.2;
    }
  }
  const g = G.gift; if (!g) return;
  g.t += dt;
  if (g.t > 40) { G.gift = null; return; }
  if (p.dead <= 0 && dist(p.x, p.y, g.x, g.y) < 16) {
    const info = TUM_GIFTS[g.kind];
    if (g.kind === 'laser') p.laserT = 20;
    else if (g.kind === 'hodl') { G.hodlT = 15; for (const N of G.nodes) if (N.state === 'alive') N.shield = N.maxShield; }
    else if (g.kind === 'pill') { p.hp = p.maxhp; gainXP(Math.max(0, xpNeed(p.lvl) - p.xp) + 1); }
    else { const s = 100 + 25 * G.wave; G.sats += s; for (let i = 0; i < 8; i++) FX.part({ x: g.x, y: g.y, z: 6, vx: rnd(-50, 50), vy: rnd(-30, 30), vz: rnd(40, 90), g: 200, life: 0.8, max: 0.8, col: C.BTC, em: true }); }
    G.banner(info.name, info.desc, info.col, 2.4); FX.ring(g.x, g.y, 30, info.col, 0.4); Audio.waveStart ? Audio.waveStart() : 0;
    G.gift = null;
  }
}
function drawTumWorld(addDraw, shadows, t) {
  const T = G.tum;
  if (T) {
    const s = T.moving ? ATLAS.tum.walk[Math.floor(t * 8) % 4] : ATLAS.tum.idle[Math.floor(t * 2) % 2];
    shadows.push([T.x, T.y, 6]);
    addDraw(T.y, g => drawSpr(g, s, T.x, T.y, T.flip), g => drawSprE(g, s, T.x, T.y, T.flip), true);
  }
  const gf = G.gift;
  if (gf) { const s = ATLAS.tum.gift[gf.kind][Math.floor(t * 4) % 2], bob = Math.round(Math.sin(t * 4) * 2); shadows.push([gf.x, gf.y, 5]); addDraw(gf.y, g => drawSpr(g, s, gf.x, gf.y - 4 - bob), g => drawSprE(g, s, gf.x, gf.y - 4 - bob), false); }
}
function drawTumFx(ctx, t) { // world space, after sprites
  if (G.lasers) for (const l of G.lasers) { ctx.fillStyle = PAL[C.RD]; pxLine(ctx, l.x0, l.y0 + 1, l.x1, l.y1 + 1); ctx.fillStyle = PAL[Math.floor(t * 30) % 2 ? C.RD2 : C.WHITE]; pxLine(ctx, l.x0, l.y0, l.x1, l.y1); }
  const T = G.tum;
  if (T) text(ctx, 'AJARN TUM', T.x, Math.round(T.y) - 40, C.OR2, 'c');
  if (G.gift) { const k = TUM_GIFTS[G.gift.kind]; if (Math.floor(t * 3) % 2) text(ctx, k.name, G.gift.x, G.gift.y - 26, k.col, 'c'); }
}
function drawTumHUD(ctx, t) {
  const tk = G.tumTalk; if (!tk) return;
  const w = 210, x = Math.round(VW / 2 - w / 2), y = G.boss && !G.boss.dead ? VH - 112 : VH - 80, a = Math.min(1, tk.t * 3);
  ctx.globalAlpha = a; panel(ctx, x, y, w, 34, C.OR2, C.K, 0.9);
  ctx.drawImage(ATLAS.tum.port[Math.floor(t * 4) % 2], x + 2, y + 2);
  text(ctx, 'AJARN TUM', x + 37, y + 6, C.OR2); text(ctx, tk.msg, x + 37, y + 18, C.WHITE);
  ctx.globalAlpha = 1;
}
function tumLights(L) {
  if (G.lasers) for (const l of G.lasers) L((l.x0 + l.x1) / 2, (l.y0 + l.y1) / 2, 40, 'rd', 0.8);
  if (G.tum) { L(G.tum.x, G.tum.y - 22, 14, 'rd', 0.9); L(G.tum.x, G.tum.y - 10, 30, 'or', 0.4); }
  if (G.gift) L(G.gift.x, G.gift.y - 6, 30, 'or', 0.8);
  if (G.player.laserT > 0) L(G.player.x, G.player.y - 18, 14, 'rd', 1);
}
