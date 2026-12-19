'use strict';
// ============================================================================
// P'CHIT — craft-beer brewer helper (nickname only). Flicks bottle caps,
// leaves a pint (+20% damage for 45s, does not stack with P'Ped's blessing)
// and invites you to clink glasses once per visit: heal 40% + 60s shield.
// ============================================================================
// catchphrase kept bleeped until the user picks the final wording
// P'Chit's lines. To add one: add the English line to CHIT_LINES and its Thai
// version to TH_DICT in 02_th.js. He cycles through them in order while helping.
const CHIT_CATCH = 'INFLATION FUCKING SUCKS!';
const CHIT_LINES = [CHIT_CATCH, '21M COINS, UNLIMITED BEER', 'CHEERS! COME CLINK A GLASS!', 'BEER PRICES RISE, SATS NEVER INFLATE', 'THE BAHT MELTS FASTER THAN BEER FOAM'];
let chitLineI = 0;
function chitNextLine() { const l = CHIT_LINES[chitLineI % CHIT_LINES.length]; chitLineI++; return l; }
CREW.chit = { name: "P'CHIT", col: C.OR2, lines: CHIT_LINES, bye: ['NEXT ROUND IS ON ME!', CHIT_CATCH] };
CREW_ORDER.push('chit');

function paintChit(f, walk) {
  const p = new Pnt(22, 32), cx = 10, foot = 31, ph = f / 4 * Math.PI * 2;
  const bob = walk ? Math.round(Math.abs(Math.sin(ph))) : (f % 2), POLO = [C.K, C.MID, C.SL1, C.SL1];
  legs(p, cx, foot, f, walk, [C.MID, C.SL1, C.SL2]);
  const ty = foot - 17 + bob;
  p.boxH(cx - 5, ty, 10, 10, POLO, 0.2);
  p.rect(cx - 3, ty, 2, 2, C.K); p.rect(cx + 1, ty, 2, 2, C.K); p.rect(cx - 3, ty, 6, 1, C.OR2); p.set(cx - 2, ty + 1, C.OR2); p.set(cx + 1, ty + 1, C.OR2); // gold-tipped collar
  p.rect(cx - 1, ty + 1, 2, 3, C.SK); // open neck
  // arms: right arm swings, left (viewer's right) holds a pint
  const sw = walk ? Math.round(Math.sin(ph) * 1.5) : 0;
  p.rect(cx - 7, ty + 1 + sw, 2, 3, C.K); p.rect(cx - 7, ty + 3 + sw, 2, 1, C.OR2); p.rect(cx - 7, ty + 4 + sw, 2, 3, C.SK);
  p.rect(cx + 5, ty + 1, 2, 3, C.K); p.rect(cx + 5, ty + 3, 2, 1, C.OR2); p.rect(cx + 5, ty + 4, 3, 2, C.SK); p.rect(cx + 5, ty + 4, 1, 2, C.MID); // watch
  const gx = cx + 7, gy = ty - 1; // the pint glass
  p.rect(gx, gy + 1, 3, 6, C.BR2); p.rect(gx, gy + 1, 1, 6, C.OR1); p.rect(gx, gy, 3, 1, C.WHITE); p.set(gx + 1, gy - 1, f % 2 ? C.WHITE : C.PALE);
  p.glow = true; p.set(gx + 2, gy + 3, C.OR3); p.glow = false;
  const top = ty - 14;
  p.ell(cx, top + 8, 5.5, 5, SKIN, 0.6);
  p.ell(cx, top + 4, 5.5, 3.5, [C.K, C.MID], 0.3); p.rect(cx - 5, top + 3, 10, 3, C.K); p.rect(cx - 6, top + 5, 1, 3, C.K); p.rect(cx + 5, top + 5, 1, 2, C.K); // short crop
  p.rect(cx - 3, top + 8, 2, 1, C.K); p.rect(cx + 1, top + 8, 2, 1, C.K); // eyes
  p.glow = true; p.set(cx + 2, top + 7, C.WHITE); p.glow = false; // the lens-flare glint
  p.rect(cx - 1, top + 11, 3, 1, C.SK0);
  return p.outline(C.K);
}
function paintPint(f) {
  const p = new Pnt(9, 14);
  p.rect(2, 3, 5, 10, C.BR2); p.rect(2, 3, 1, 10, C.OR1); p.rect(6, 5, 2, 4, C.PALE); p.rect(7, 6, 1, 2, -1);
  p.rect(1, 1, 7, 3, C.WHITE); p.set(3, 0, C.WHITE); p.set(5, 0, C.PALE);
  p.glow = true; p.set(4, 7 + (f % 2), C.OR3); p.set(3, 10, C.OR2); p.glow = false;
  return p.outline(C.K);
}
function bakeChit() {
  ATLAS.crew.chit = { walk: [0, 1, 2, 3].map(f => mkSpr(paintChit(f, true), 10, 31)), idle: [0, 1].map(f => mkSpr(paintChit(f, false), 10, 31)), port: [0, 1].map(f => { const s = paintChit(f, false), p = new Pnt(30, 30); p.rect(0, 0, 30, 30, C.MID); for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) { const d = Math.hypot(i - 15, j - 14); if (d > 12 && d < 13.5) p.set(i, j, C.OR2); } for (let y = 0; y < 15; y++) for (let x = 0; x < 20; x++) { const c = s.get(x, y + 1); if (c < 0) continue; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) p.set(-5 + x * 2 + a, -1 + y * 2 + b, c); } return p.toCanvas(); }) };
  ATLAS.pint = [0, 1].map(f => mkSpr(paintPint(f), 4, 13));
}
HELPERS.push({ id: 'chit', name: "P'CHIT", col: C.OR2, role: ['BEER: +20% ATK', 'CLINK: HEAL+SHIELD'], port: () => ATLAS.crew.chit.port, idle: () => ATLAS.crew.chit.idle });

// --- behaviour (called from updateCrew while P'Chit is helping) ---------------------
function chitHelp(K, dt) {
  K.talkT = (K.talkT === undefined ? 6 : K.talkT) - dt; if (K.talkT <= 0 && K.t < 15) { K.talkT = 6.5; crewSay(chitNextLine()); }
  const p = G.player;
  K.cd -= dt;
  if (K.cd <= 0) { // flick a bottle cap
    const e = nearestEnemy(K.x, K.y, 170);
    if (e) { K.cd = 0.7; K.flip = e.x < K.x; const a = Math.atan2(e.y - 8 - (K.y - 16), e.x - K.x); G.caps.push({ x: K.x, y: K.y - 16, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 0.9, spin: 0 }); Audio.osc('square', 1800, 900, 0.04, 0.03); }
    else K.cd = 0.3;
  }
  if (K.t > 8 && !K.gave) { K.gave = true; G.pint = { x: clamp(K.x + (K.flip ? -14 : 14), 20, WORLD - 20), y: K.y + 4, t: 0 }; crewSay('HAVE A PINT, ON THE HOUSE!'); FX.ring(G.pint.x, G.pint.y, 18, C.OR3, 0.4); }
  if (!K.cheered && p.dead <= 0 && dist(K.x, K.y, p.x, p.y) < 26) {
    K.cheered = true; p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.25);
    G.pShield = { hp: 40 + G.wave * 3, max: 40 + G.wave * 3, t: 60 };
    FX.pop(p.x, p.y - 34, 'CHEERS!', C.OR3); FX.ring(p.x, p.y - 8, 26, C.OR3, 0.4); FX.sparks(p.x, p.y - 22, 10, 12, [C.WHITE, C.OR3, C.PALE], 70);
    crewSay(CHIT_CATCH); Audio.osc('triangle', 1760, 1760, 0.15, 0.07); Audio.osc('triangle', 2350, 2350, 0.2, 0.05, Audio.sfx, 0.06);
  }
}
function updateChitFx(dt) {
  const p = G.player;
  if (G.beerT > 0) G.beerT -= dt;
  if (G.pShield) { G.pShield.t -= dt; if (G.pShield.t <= 0 || G.pShield.hp <= 0) G.pShield = null; }
  for (const c of G.caps) {
    c.life -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.spin += dt * 20;
    for (const e of G.enemies) { if (e.dead || !e.entered) continue; if (dist2(e.x, e.y - 8, c.x, c.y) < (e.r + 4) * (e.r + 4)) { hurtEnemy(e, 26 * (1 + G.wave * 0.08), c.vx / 260, c.vy / 260, 90, 'crew'); FX.sparks(c.x, c.y, 4, 8, [C.OR3, C.WHITE], 80); c.life = 0; break; } }
  }
  if (G.caps.length) G.caps = G.caps.filter(c => c.life > 0);
  const g = G.pint;
  if (g) { g.t += dt; if (g.t > 40) G.pint = null; else if (p.dead <= 0 && dist(p.x, p.y, g.x, g.y) < 16) { G.beerT = 45; G.banner('CRAFT PINT', '+20% ATTACK FOR 45S', C.OR2, 2.4); FX.ring(g.x, g.y, 30, C.OR2, 0.4); Audio.osc('triangle', 660, 990, 0.15, 0.08); G.pint = null; } }
}
// damage bonus: the best of P'Ped's blessing and the pint, never both
function crewDmgMult() { return Math.max(G.dharmaT > 0 ? 1.25 : 1, G.beerT > 0 ? 1.2 : 1); }
function shieldAbsorb(dmg) { const S = G.pShield; if (!S || dmg <= 0) return dmg; const a = Math.min(S.hp, dmg); S.hp -= a; FX.ring(G.player.x, G.player.y - 10, 14, C.OR3, 0.2); return dmg - a; }
function drawChitWorld(addDraw, shadows, t) {
  const g = G.pint; if (!g) return;
  const s = ATLAS.pint[Math.floor(t * 4) % 2], bob = Math.round(Math.sin(t * 4) * 2);
  shadows.push([g.x, g.y, 4]); addDraw(g.y, x => drawSpr(x, s, g.x, g.y - 4 - bob), x => drawSprE(x, s, g.x, g.y - 4 - bob), false);
}
function drawChitFx(ctx, t) {
  for (const c of G.caps) { ctx.fillStyle = PAL[Math.floor(c.spin) % 2 ? C.OR3 : C.SL5]; ctx.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 1, 3, 2); }
  if (G.pint && Math.floor(t * 3) % 2) text(ctx, 'CRAFT PINT', G.pint.x, G.pint.y - 24, C.OR2, 'c');
  const K = G.crew; if (K && K.id === 'chit' && K.state === 'help' && !K.cheered && Math.floor(t * 2) % 2) text(ctx, 'CLINK!', K.x, Math.round(K.y) - 50, C.OR3, 'c');
  const p = G.player;
  if (G.pShield && p.dead <= 0) { // amber ring under the player
    const k = G.pShield.hp / G.pShield.max; ctx.fillStyle = PAL[C.OR3]; ctx.globalAlpha = 0.35 + 0.4 * k;
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + t; ctx.fillRect(Math.round(p.x + Math.cos(a) * 9), Math.round(p.y - 2 + Math.sin(a) * 4), 1, 1); }
    ctx.globalAlpha = 1;
  }
}
