'use strict';
// ============================================================================
// CREW — three more friendly helpers (nicknames only, with their consent).
// One helper per odd wave from wave 3 (Ajarn Tum owns the even waves), so
// at most one friend is on screen at a time.
//   P'PED    dharma support: heal pulse, node repair, +25% damage blessing
//   JAKK GD  web shooter: webbed hostiles move at 45% speed
//   PIRANYA  orange piranha mascot: dashes and chomps, loves scam coins/hackers
// ============================================================================
const CREW = {
  ped: { name: "P'PED", col: C.PNK, lines: ['CALM MIND, STEADY HANDS', 'MINDFULNESS IS THE BEST HEDGE', 'LET GO OF FIAT, KEEP THE SATS', 'EVERYTHING IS IMPERMANENT. EXCEPT 21M.'], bye: ['MAY YOUR NODE BE AT PEACE', 'BREATHE. STACK. REPEAT.'] },
  jakk: { name: 'JAKK GD', col: C.MAG, lines: ['GOT YOU IN MY WEB!', 'SLOW DOWN, FIAT!', 'STUCK ON THE CHAIN, HUH?', 'NOBODY OUTRUNS THE WEB'], bye: ['WEB IS UP. GOOD LUCK!', 'CATCH YOU NEXT BLOCK'] },
  piranya: { name: 'PIRANYA', col: C.BTC, lines: ['NOM NOM, SCAM COINS!', 'I EAT RUG PULLS FOR BREAKFAST', 'HACKERS TASTE LIKE CHICKEN', 'MORE! I AM STILL HUNGRY!'], bye: ['BURP. SEE YOU LATER!', 'TOO FULL. BYE!'] },
};
const CREW_ORDER = ['ped', 'jakk', 'piranya'];

// --- art -------------------------------------------------------------------
const SKIN = [C.SK0, C.SK, C.SK2];
function legs(p, cx, foot, f, walk, ramp, shoe = C.K) {
  const ph = f / 4 * Math.PI * 2;
  for (const [lx, s] of [[cx - 4, 1], [cx + 1, -1]]) {
    const lift = walk ? Math.round(Math.max(0, Math.sin(ph) * s) * 2) : 0;
    p.boxH(lx, foot - 8, 3, 7 - lift, ramp); p.rect(lx - (s > 0 ? 1 : 0), foot - 1 - lift, 4, 1, shoe);
  }
}
function paintPed(f, walk) {
  const p = new Pnt(20, 32), cx = 10, foot = 31, ph = f / 4 * Math.PI * 2;
  const bob = walk ? Math.round(Math.abs(Math.sin(ph))) : (f % 2), PINK = [C.PNK0, C.PNK0, C.PNK, C.PNK];
  legs(p, cx, foot, f, walk, PINK, C.PNK0);
  const ty = foot - 17 + bob;
  p.boxH(cx - 5, ty, 10, 10, PINK, 0.2);
  p.rect(cx - 1, ty, 2, 4, C.PNK0); p.set(cx - 2, ty, C.PNK0); p.set(cx + 1, ty + 1, C.PNK0); // wrap collar
  p.rect(cx - 5, ty + 7, 10, 1, C.PNK0);
  p.rect(cx + 3, ty + 7, 3, 3, C.BR2); p.set(cx + 4, ty + 8, C.OR3); // scroll pouch
  if (walk) {
    for (const s of [-1, 1]) { const sw = Math.round(Math.sin(ph) * s * 1.5), ax = cx + s * 6 - (s > 0 ? 1 : 0); p.rect(ax, ty + 1 + sw, 2, 4, C.PNK); p.rect(ax, ty + 5 + sw, 2, 1, C.OR2); p.rect(ax, ty + 6 + sw, 2, 2, C.SK); }
  } else { // hands pressed together (prayer) at the chest
    for (const s of [-1, 1]) { const ax = cx + s * 5 - (s > 0 ? 1 : 0); p.rect(ax, ty + 1, 2, 4, C.PNK); p.rect(ax + (s < 0 ? 1 : -1), ty + 4, 2, 1, C.OR2); }
    p.rect(cx - 1, ty + 1, 2, 4, C.SK); p.set(cx - 1, ty + 1, C.SK2); p.set(cx, ty, C.SK);
  }
  const top = ty - 14;
  p.ell(cx, top + 4, 6.5, 4.5, [C.SL5, C.PALE, C.WHITE], 0.35); // silver hair, swept
  p.ell(cx, top + 8, 5.5, 5, SKIN, 0.65);
  p.rect(cx - 6, top + 2, 12, 4, C.PALE); p.rect(cx - 4, top + 1, 8, 1, C.WHITE); p.set(cx + 3, top + 5, C.SL5); p.rect(cx - 6, top + 6, 1, 2, C.PALE); p.rect(cx + 5, top + 6, 1, 3, C.PALE);
  for (const ex of [cx - 3, cx + 2]) { p.rect(ex - 1, top + 7, 3, 1, C.K); p.set(ex, top + 8, C.K); }
  p.set(cx, top + 7, C.K); p.set(cx + 1, top + 7, C.K);
  p.rect(cx - 1, top + 11, 3, 1, C.SK0); // calm mouth
  return p.outline(C.K);
}
function paintJakk(f, walk) {
  const p = new Pnt(20, 32), cx = 10, foot = 31, ph = f / 4 * Math.PI * 2;
  const bob = walk ? Math.round(Math.abs(Math.sin(ph))) : (f % 2), WHITE = [C.SL5, C.PALE, C.WHITE, C.WHITE];
  legs(p, cx, foot, f, walk, [C.K, C.MID, C.SL1]);
  const ty = foot - 17 + bob;
  p.boxH(cx - 5, ty, 10, 10, WHITE, 0.25);
  p.rect(cx - 2, ty, 5, 2, C.K); p.set(cx, ty + 2, C.K); // dark collar
  p.rect(cx - 5, ty + 5, 10, 1, C.SL5);
  for (const s of [-1, 1]) {
    const sw = walk ? Math.round(Math.sin(ph) * s * 1.5) : 0, ax = cx + s * 6 - (s > 0 ? 1 : 0);
    p.rect(ax, ty + 1 + sw, 2, 4, C.PALE); p.rect(ax, ty + 5 + sw, 2, 3, C.WHITE); // white gloves
  }
  const top = ty - 14;
  p.ell(cx, top + 8, 5.5, 5, SKIN, 0.65);
  p.rect(cx - 6, top + 5, 2, 4, C.K); // side hair
  // black cap with gold tech trim
  p.ell(cx, top + 4, 6.5, 4, [C.K, C.MID, C.SL1], 0.25); p.rect(cx - 7, top + 5, 14, 2, C.K);
  p.rect(cx - 4, top + 1, 2, 2, C.OR2); p.rect(cx + 1, top + 1, 2, 2, C.OR2); p.rect(cx - 6, top + 5, 12, 1, C.OR1);
  // wraparound visor with a purple glint
  p.rect(cx - 6, top + 7, 12, 3, C.K); p.rect(cx - 5, top + 8, 10, 1, C.PU1);
  p.glow = true; p.set(cx + 2, top + 8, C.MAG); p.set(cx + 2, top + 7, f % 2 ? C.WHITE : C.MAG); p.glow = false;
  p.rect(cx - 1, top + 11, 3, 1, C.SK0);
  return p.outline(C.K);
}
function paintPiranya(f, walk, chomp) {
  const p = new Pnt(20, 26), cx = 10, foot = 25, ph = f / 4 * Math.PI * 2, OR = [C.BR2, C.OR1, C.BTC, C.OR2];
  const bob = walk ? Math.round(Math.abs(Math.sin(ph))) : 0;
  for (const [lx, s] of [[cx - 3, 1], [cx + 2, -1]]) { const lift = walk ? Math.round(Math.max(0, Math.sin(ph) * s) * 2) : 0; p.rect(lx, foot - 5, 2, 5 - lift, C.OR1); p.rect(lx - 1, foot - 1 - lift, 3, 1, C.BR2); }
  const by = foot - 10 + bob;
  p.boxH(cx - 3, by, 6, 6, OR, 0.2); p.glow = true; p.set(cx, by + 2, C.WHITE); p.set(cx - 1, by + 3, C.WHITE); p.set(cx, by + 4, C.WHITE); p.glow = false; // ₿ chest
  for (const s of [-1, 1]) { const sw = walk ? Math.round(Math.sin(ph) * s) : -1; p.rect(cx + s * 4 - (s > 0 ? 1 : 0), by + 1 + sw, 2, 4, C.OR1); }
  const hy = by - 8;
  p.ell(cx, hy, 8.5, 7.5, OR, 0.3); // big round head
  // googly eyes, glancing sideways
  p.ell(cx - 4, hy - 2, 2.2, 1.8, [C.PALE, C.WHITE], 0.6); p.ell(cx + 3, hy - 3, 2.2, 2, [C.PALE, C.WHITE], 0.6);
  p.set(cx - 3, hy - 2, C.K); p.set(cx + 4, hy - 3, C.K); p.set(cx + 4, hy - 2, C.K);
  if (!chomp) { // zigzag grin
    p.rect(cx - 7, hy + 3, 14, 1, C.K);
    for (let i = 0; i < 6; i++) { const x = cx - 6 + i * 2; p.set(x, hy + 2, C.WHITE); if (i % 2 === 0) p.set(x, hy + 1, C.WHITE); }
  } else { // jaws wide open
    p.rect(cx - 6, hy + 1, 12, 4, C.K); p.rect(cx - 5, hy + 2, 10, 2, C.RD1);
    for (let i = 0; i < 6; i++) { p.set(cx - 5 + i * 2, hy + 1, C.WHITE); p.set(cx - 4 + i * 2, hy + 4, C.WHITE); }
  }
  return p.outline(C.K);
}
function crewPortrait(id, f) { // reuse the head from the walk sprite, framed like Tum's portrait
  const p = new Pnt(30, 30); p.rect(0, 0, 30, 30, C.MID);
  for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) { const d = Math.hypot(i - 15, j - 14); if (d > 12 && d < 13.5) p.set(i, j, CREW[id].col); }
  const s = id === 'ped' ? paintPed(f, false) : id === 'jakk' ? paintJakk(f, false) : paintPiranya(f, false, f % 2 === 1);
  const oy = id === 'piranya' ? -1 : -1, sy0 = id === 'piranya' ? 0 : 1, sh = id === 'piranya' ? 15 : 15;
  for (let y = 0; y < sh; y++) for (let x = 0; x < 20; x++) { const c = s.get(x, y + sy0); if (c < 0) continue; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) p.set(-5 + x * 2 + a, oy + y * 2 + b, c); }
  return p;
}
function bakeCrew() {
  ATLAS.crew = {};
  for (const id of CREW_ORDER) {
    const fn = id === 'ped' ? paintPed : id === 'jakk' ? paintJakk : paintPiranya, oy = id === 'piranya' ? 25 : 31;
    ATLAS.crew[id] = { walk: [0, 1, 2, 3].map(f => mkSpr(fn(f, true), 10, oy)), idle: [0, 1].map(f => mkSpr(fn(f, false), 10, oy)), port: [0, 1].map(f => crewPortrait(id, f).toCanvas()) };
  }
  ATLAS.crew.piranya.chomp = mkSpr(paintPiranya(0, false, true), 10, 25);
}

// --- behaviour -------------------------------------------------------------------
function crewSchedule(w) {
  G.crew = null; G.webs = [];
  const id = helperFor(w); G.crewNext = id;
  G.crewCall = id && CREW[id] ? (w === 1 ? 3 : rnd(8, 14)) : 0;
}
function crewSay(msg) { const K = G.crew; if (!K) return; G.crewTalk = { id: K.id, msg, t: 4 }; }
function nearestEnemy(x, y, r, pref) {
  let best = null, bd = r * r;
  for (const e of G.enemies) { if (e.dead || !e.entered) continue; let q = dist2(e.x, e.y, x, y); if (pref) q *= pref(e); if (q < bd) { bd = q; best = e; } }
  return best;
}
function updateCrew(dt) {
  const p = G.player;
  if (G.crewTalk) { G.crewTalk.t -= dt; if (G.crewTalk.t <= 0) G.crewTalk = null; }
  if (G.dharmaT > 0) G.dharmaT -= dt;
  updateChitFx(dt); updateEkFx(dt);
  if (G.webs.length) { for (const w of G.webs) updateWeb(w, dt); G.webs = G.webs.filter(w => w.life > 0); }
  if (G.crewCall > 0 && G.phase === 'wave' && !G.tum) {
    G.crewCall -= dt;
    if (G.crewCall <= 0 && !CREW[G.crewNext]) G.crewCall = 0;
    else if (G.crewCall <= 0) {
      const id = G.crewNext, gate = World.gates.reduce((a, g) => dist(g.ex, g.ey, p.x, p.y) < dist(a.ex, a.ey, p.x, p.y) ? g : a);
      G.crew = { id, x: gate.sx, y: gate.sy, gate, state: 'enter', t: 0, cd: 1, flip: false, moving: true, chompT: 0 };
      G.toast(CREW[id].name + ' HAS ARRIVED TO HELP!', CREW[id].col, 3); Audio.osc('triangle', 520, 1040, 0.14, 0.08);
    }
  }
  const K = G.crew; if (!K) return;
  K.t += dt; K.chompT -= dt;
  let tx, ty, spd = K.id === 'piranya' ? 150 : 80;
  let target = null;
  if (K.state === 'leave') { tx = K.gate.sx; ty = K.gate.sy; }
  else if (K.id === 'piranya' && K.state === 'help') {
    target = nearestEnemy(K.x, K.y, 200, e => (e.type === 'scam' || e.type === 'hacker') ? 0.35 : e.boss ? 2.5 : 1);
    if (target) { tx = target.x; ty = target.y; } else { const a = G.t * 1.4; tx = p.x + Math.cos(a) * 22; ty = p.y + 8 + Math.sin(a) * 9; }
  } else { const a = G.t * 0.5 + (K.id === 'ped' ? Math.PI : 0); tx = p.x + Math.cos(a) * 28; ty = p.y + 12 + Math.sin(a) * 10; }
  const dx = tx - K.x, dy = ty - K.y, d = Math.hypot(dx, dy);
  K.moving = d > 6;
  if (K.moving) { const s = Math.min(d, spd * dt) / d; K.x += dx * s; K.y += dy * s; K.flip = dx < 0; if (K.state !== 'leave') World.collideCircle(K, 5); }
  if (K.state === 'enter' && (dist(K.x, K.y, p.x, p.y) < 70 || K.t > 7)) { K.state = 'help'; K.t = 0; crewSay(pick(CREW[K.id].lines)); }
  if (K.state === 'help') {
    K.cd -= dt;
    if (K.id === 'ped' && K.cd <= 0) { // dharma pulse
      K.cd = 2.6; G.dharmaT = 3.2;
      if (p.dead <= 0) p.hp = Math.min(p.maxhp, p.hp + 6 + G.wave * 0.5);
      for (const N of G.nodes) if (N.state === 'alive') N.hp = Math.min(N.maxHp, N.hp + N.maxHp * 0.015);
      FX.ring(K.x, K.y - 6, 70, C.OR3, 0.6); FX.ring(p.x, p.y - 6, 18, C.GR2, 0.4);
      Audio.osc('sine', 392, 392, 0.5, 0.05); Audio.osc('sine', 588, 588, 0.5, 0.035, Audio.sfx, 0.08);
    }
    if (K.id === 'jakk' && K.cd <= 0) {
      const e = nearestEnemy(K.x, K.y, 180, e => e.web > 0.8 ? 4 : 1);
      if (e) { K.cd = 0.8; K.flip = e.x < K.x; const a = Math.atan2(e.y - 8 - (K.y - 18), e.x - K.x); G.webs.push({ x: K.x + (K.flip ? -6 : 6), y: K.y - 18, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, life: 1, x0: K.x, y0: K.y - 18 }); Audio.osc('triangle', 1400, 500, 0.08, 0.05); }
      else K.cd = 0.3;
    }
    if (K.id === 'piranya' && target && K.chompT <= 0 && dist(K.x, K.y, target.x, target.y) < target.r + 10) {
      K.chompT = 0.45;
      const tasty = target.type === 'scam' || target.type === 'hacker';
      const dmg = target.boss ? 45 : tasty ? 9999 : 70 * (1 + G.wave * 0.1);
      hurtEnemy(target, dmg, (target.x - K.x) / (d || 1), 0, 120, 'crew');
      if (p.dead <= 0) p.hp = Math.min(p.maxhp, p.hp + 2);
      FX.pop(target.x, target.y - 20, tasty ? 'YUM!' : 'CHOMP!', C.OR3); FX.sparks(target.x, target.y - 6, 6, 10, [C.WHITE, C.BTC, C.OR3], 90);
      Audio.osc('square', 220, 90, 0.08, 0.06);
    }
    if (K.id === 'chit') chitHelp(K, dt);
    if (K.id === 'ek') ekHelp(K, dt);
    if (K.t > 16) { K.state = 'leave'; crewSay(pick(CREW[K.id].bye)); }
  }
  if (K.state === 'leave' && d < 8) G.crew = null;
}
function updateWeb(w, dt) {
  w.life -= dt; w.x += w.vx * dt; w.y += w.vy * dt;
  for (const e of G.enemies) {
    if (e.dead || !e.entered) continue;
    if (dist2(e.x, e.y - 8, w.x, w.y) < (e.r + 5) * (e.r + 5)) {
      for (const o of G.enemies) if (!o.dead && dist2(o.x, o.y, e.x, e.y) < 26 * 26) o.web = Math.max(o.web || 0, o === e ? 4 : 2.5);
      hurtEnemy(e, 10 * (1 + G.wave * 0.05), 0, 0, 0, 'crew');
      FX.ring(e.x, e.y - 6, 22, C.WHITE, 0.3); w.life = 0; return;
    }
  }
}
// called from updateEnemy: webbed hostiles crawl
function applyWeb(e, dt) {
  if (e.web > 0) { e.web -= dt; if (!e.spd0) e.spd0 = e.spd; e.spd = e.spd0 * (e.boss ? 0.75 : 0.45); }
  else if (e.spd0) { e.spd = e.spd0; e.spd0 = 0; }
}
function drawCrewWorld(addDraw, shadows, t) {
  drawChitWorld(addDraw, shadows, t);
  const K = G.crew; if (!K) return;
  const A = ATLAS.crew[K.id], s = K.chompT > 0.25 && A.chomp ? A.chomp : K.moving ? A.walk[Math.floor(t * (K.id === 'piranya' ? 12 : 8)) % 4] : A.idle[Math.floor(t * 2) % 2];
  shadows.push([K.x, K.y, 6]);
  addDraw(K.y, g => drawSpr(g, s, K.x, K.y, K.flip), g => drawSprE(g, s, K.x, K.y, K.flip), true);
}
function drawCrewFx(ctx, t) {
  drawChitFx(ctx, t); drawEkFx(ctx, t);
  for (const w of G.webs) { ctx.fillStyle = PAL[C.PALE]; pxLine(ctx, w.x0, w.y0, w.x, w.y); ctx.fillStyle = PAL[C.WHITE]; ctx.fillRect(Math.round(w.x) - 1, Math.round(w.y) - 1, 3, 3); w.x0 += (w.x - w.x0) * 0.25; w.y0 += (w.y - w.y0) * 0.25; }
  // webs stuck on hostiles
  ctx.fillStyle = PAL[C.PALE];
  for (const e of G.enemies) {
    if (!(e.web > 0) || e.dead) continue;
    const x = Math.round(e.x), y = Math.round(e.y - 8 - (e.z || 0) * 0.6), r = Math.min(9, e.r + 2);
    ctx.globalAlpha = Math.min(1, e.web) * 0.8;
    ctx.fillRect(x - r, y, r * 2 + 1, 1); ctx.fillRect(x, y - r, 1, r * 2 + 1);
    for (let i = -r + 2; i <= r - 2; i += 2) { ctx.fillRect(x + i, y + i, 1, 1); ctx.fillRect(x + i, y - i, 1, 1); }
    ctx.globalAlpha = 1;
  }
  const K = G.crew;
  if (K) text(ctx, CREW[K.id].name, K.x, Math.round(K.y) - (K.id === 'piranya' ? 34 : 40), CREW[K.id].col, 'c');
  if (G.dharmaT > 0 && G.player.dead <= 0 && Math.floor(t * 4) % 2) { const p = G.player; ctx.fillStyle = PAL[C.OR3]; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 30, 3, 1); ctx.fillRect(Math.round(p.x), Math.round(p.y) - 31, 1, 3); }
}
function drawCrewHUD(ctx, t) {
  const tk = G.crewTalk; if (!tk) return;
  const w = 220, x = Math.round(VW / 2 - w / 2), y = G.boss && !G.boss.dead ? VH - 80 : 44, a = Math.min(1, tk.t * 3), col = CREW[tk.id].col;
  ctx.globalAlpha = a; panel(ctx, x, y, w, 34, col, C.K, 0.9);
  ctx.drawImage(ATLAS.crew[tk.id].port[Math.floor(t * 4) % 2], x + 2, y + 2);
  text(ctx, CREW[tk.id].name, x + 37, y + 6, col); text(ctx, tk.msg, x + 37, y + 18, C.WHITE);
  ctx.globalAlpha = 1;
}
function crewLights(L) {
  const K = G.crew;
  if (K) { L(K.x, K.y - 12, 34, K.id === 'jakk' ? 'mg' : 'or', 0.45); if (K.id === 'ped') L(K.x, K.y - 8, 60, 'or', 0.25 + 0.15 * Math.sin(G.t * 3)); }
  for (const w of G.webs) L(w.x, w.y, 16, 'wh', 0.5);
  if (G.dharmaT > 0 || G.beerT > 0) L(G.player.x, G.player.y - 10, 26, 'or', 0.35);
  if (G.pint) L(G.pint.x, G.pint.y - 6, 26, 'or', 0.7);
}
