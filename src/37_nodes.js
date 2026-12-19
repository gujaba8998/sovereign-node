// ============================================================================
// Multi-node network — main node + 2 buildable slots; destroyed nodes rebuild
// ============================================================================
const NODE_SLOTS = [{ x: 288, y: 318, cost: 0 }, { x: 112, y: 378, cost: 200 }, { x: 288, y: 488, cost: 300 }, { x: -30, y: 440, cost: 250 }, { x: 634, y: 430, cost: 250 }];
// each run the extra plates are dealt a zone: shelter = storm-proof, danger = storms hit it more and 2.2x harder
const ZONES = { shelter: { w: 0, dmg: 0, col: C.CY2, edge: C.CY, label: 'SHELTER' }, normal: { w: 1, dmg: 1 }, danger: { w: 3, dmg: 2.2, col: C.RD2, edge: C.RD, label: 'DANGER' } };
const REBUILD_COST = { main: 180, extra: 120 };

function paintSlotPlates(ctx) {
  for (const sl of NODE_SLOTS.slice(1)) {
    const x0 = sl.x + OX - 30, y0 = sl.y - 24, w = 60, h = 32;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const edge = x < 2 || y < 2 || x >= w - 2 || y >= h - 2;
      let ci = edge ? ((((x + y) >> 2) & 1) ? C.BTC : C.K) : Pnt.rampAt([C.MID, C.SL1, C.SL2, C.SL3], 0.45 + fbm((x0 + x) / 9, (y0 + y) / 9, 4) * 0.3 - ((x % 15 === 2 || y % 15 === 2) ? 0.4 : 0), x0 + x, y0 + y);
      ctx.fillStyle = PAL[ci]; ctx.fillRect(x0 + x, y0 + y, 1, 1);
    }
  }
}

function bakeNodeWreck() {
  const N = ATLAS.props.node;
  const map = {};
  for (const [a, b] of [[C.BTC, C.BR1], [C.OR2, C.BR2], [C.OR3, C.OR1], [C.OR1, C.BR1], [C.CY, C.SL2], [C.CY2, C.SL3], [C.CY1, C.SL1], [C.CY0, C.MID], [C.WHITE, C.SL3], [C.PALE, C.SL3], [C.SL6, C.SL2], [C.SL5, C.SL2], [C.SL4, C.SL1], [C.SL3, C.MID], [C.GR, C.SL2], [C.GR2, C.SL3]]) map[a] = b;
  const w = recolorSpr(N, map);
  const rng = mulberry32(99);
  for (const k of ['c', 'f']) {
    const x = w[k].getContext('2d');
    for (let i = 0; i < 70; i++) { const px = Math.floor(rng() * N.w), py = Math.floor(rng() * N.h * 0.8); const d = x.getImageData(px, py, 1, 1).data; if (d[3]) { x.fillStyle = PAL[rng() > 0.5 ? C.K : C.BR1]; x.fillRect(px, py, 1 + (rng() > 0.6), 1); } }
    // a slumped broken top edge
    x.clearRect(Math.floor(N.w * 0.55), 0, Math.ceil(N.w * 0.3), 4);
  }
  w.e = null; w.ef = null;
  ATLAS.nodeWreck = w;
}

function makeNodes() {
  const fw = Meta.l('firewall');
  G.nodes = World.nodeProps.map((pr, i) => {
    const main = i === 0, maxHp = main ? 400 + 50 * fw : 260 + 30 * fw, maxShield = main ? 80 : 50;
    return { i, pr, x: pr.x, y: pr.y, main, zone: 'normal', state: main ? 'alive' : 'empty', hp: maxHp, maxHp, shield: maxShield, maxShield, lastHit: 9, shieldFx: 0, hitFx: 0, pulse: 0, buildT: 0, alarm: 0 };
  });
  const deal = ['shelter', 'danger', 'danger', 'normal'].sort(() => Math.random() - 0.5);
  G.nodes.slice(1).forEach((N, k) => N.zone = deal[k % deal.length]);
  G.nodeS = G.nodes[0];
  syncNodeProps();
}
function syncNodeProps() {
  for (const n of G.nodes) { n.pr.off = n.state === 'empty'; n.pr.spr = n.state === 'dead' ? ATLAS.nodeWreck : ATLAS.props.node; }
  World.buildFlow();
}
const aliveNodes = () => G.nodes.filter(n => n.state === 'alive');
const nodeCost = n => n.state === 'empty' ? NODE_SLOTS[n.i].cost : n.main ? REBUILD_COST.main : REBUILD_COST.extra;

function damageNode(amount, x, y, pierce) {
  if (G.state !== 'play') return;
  if (G.hodlT > 0) { if (Math.random() < 0.3) FX.pop(x === undefined ? World.node.x : x, (y === undefined ? World.node.y : y) - 20, 'HODL', C.CY2); return; }
  const N = World.nearNode(x === undefined ? World.node.x : x, y === undefined ? World.node.y : y); if (!N) return;
  N.lastHit = 0;
  if (N.shield > 0 && !pierce) {
    N.shield -= amount; Audio.shieldHit();
    if (x !== undefined && Math.random() < 0.5) FX.sparks(x, y, 10, 3, [C.CY, C.CY2], 60);
    N.shieldFx = 0.15;
    if (N.shield < 0) { N.hp += N.shield; N.shield = 0; }
  } else { N.hp -= amount; if (x !== undefined && Math.random() < 0.6) FX.sparks(x, y, 14, 3, pierce ? [C.GR, C.GR2, C.WHITE] : [C.BTC, C.OR2, C.WHITE], 70); if (pierce) N.hackFx = 0.2; else N.hitFx = 0.12; }
  if (N.hp <= 0) nodeDestroyed(N);
}
function nodeDestroyed(N) {
  N.state = 'dead'; N.hp = 0; N.shield = 0;
  FX.explode(N.x, N.y - 12, 2); FX.explode(N.x - 14, N.y - 6, 1); FX.explode(N.x + 14, N.y - 8, 1);
  FX.shake(0.9); Audio.boom(2); World.stamp('crater', N.x, N.y + 4);
  for (const e of G.enemies) e.latched = false;
  syncNodeProps();
  if (!G.nodes.some(n => n.state === 'alive')) { G.gameOver(); return; }
  G.banner(N.main ? 'MAIN NODE DOWN' : 'NODE ' + (N.i + 1) + ' DOWN', 'STAND AT THE WRECK  [E] REBUILD  ' + nodeCost(N) + ' SATS', C.RD2, 3.5);
  Audio.siren();
}
// E near an empty slot / wreck builds it. Returns true when the key was used.
function nodeBuildInput(p) {
  G.buildHint = null;
  if (!G.nodes || p.dead > 0) return false;
  let best = null, bd = 38;
  for (const n of G.nodes) { if (n.state === 'alive') continue; const d = dist(p.x, p.y, n.x, n.y + 4); if (d < bd) { bd = d; best = n; } }
  G.buildHint = best;
  if (!best || !Input.pressed.KeyE) return false;
  delete Input.pressed.KeyE;
  const c = nodeCost(best);
  if (G.sats < c) { Audio.deny(); G.toast('NEED ' + c + ' SATS TO ' + (best.state === 'empty' ? 'BUILD' : 'REBUILD'), C.RD2); return true; }
  G.sats -= c;
  const was = best.state;
  best.state = 'alive'; best.hp = best.maxHp * (was === 'dead' ? 0.7 : 1); best.maxShield = (best.main ? 80 : 50) + 40 * (G.upg.shield || 0); best.shield = best.maxShield; best.buildT = 1; best.lastHit = 9;
  syncNodeProps();
  FX.ring(best.x, best.y, 44, C.CY, 0.5); FX.sparks(best.x, best.y, 10, 30, [C.CY, C.CY2, C.BTC], 110); FX.flash(best.x, best.y - 16, 110, 'cy', 0.5, 1);
  Audio.buy(); Audio.block();
  G.banner(was === 'empty' ? 'NODE ' + (best.i + 1) + ' ONLINE' : 'NODE ' + (best.i + 1) + ' REBUILT', 'MORE NODES = MORE HASHRATE. HOSTILES SPLIT UP.', C.CY2, 2.6);
  return true;
}
function updateNodes(dt) {
  for (const N of G.nodes) {
    N.shieldFx -= dt; N.hitFx -= dt; N.hackFx = (N.hackFx || 0) - dt; N.pulse = Math.max(0, N.pulse - dt * 1.5); N.buildT = Math.max(0, N.buildT - dt * 0.8);
    if (N.state === 'alive') { N.lastHit += dt; if (N.lastHit > 3 && N.shield < N.maxShield) N.shield = Math.min(N.maxShield, N.shield + (6 + 3 * (G.upg.shield || 0)) * dt); }
    else if (N.state === 'dead' && Math.random() < dt * 3) { FX.smoke(N.x + rnd(-14, 14), N.y - 6, 12, 1, C.SL2); if (Math.random() < 0.3) FX.sparks(N.x + rnd(-12, 12), N.y - 10, 10, 3, [C.OR2, C.WHITE], 50); }
  }
}

// ---- rendering
function drawNodeProp(pr, t, addDraw) {
  const N = G.nodes ? G.nodes[pr.nodeIdx] : null, st = N ? N.state : (pr.nodeIdx ? 'empty' : 'alive');
  if (st === 'empty') {
    addDraw(pr.y - 20, g => {
      if (G.state !== 'play') return;
      g.globalAlpha = 0.16 + 0.08 * Math.sin(t * 3 + pr.x); const s = ATLAS.props.node; g.drawImage(s.xc, Math.round(pr.x) - s.ox, Math.round(pr.y) - s.oy - 2); g.globalAlpha = 1;
    }, null, false);
    return;
  }
  const spr = st === 'dead' ? ATLAS.nodeWreck : ATLAS.props.node;
  const k = N && N.buildT > 0 ? 1 - N.buildT : 1;
  addDraw(pr.y, g => {
    if (k < 1) { // build-in: reveal from the floor up with a scan line
      const h = Math.max(1, Math.round(spr.h * k)), x0 = Math.round(pr.x) - spr.ox, y0 = Math.round(pr.y) - spr.oy;
      g.drawImage(spr.c, 0, spr.h - h, spr.w, h, x0, y0 + spr.h - h, spr.w, h);
      g.drawImage(spr.xc, 0, 0, spr.w, spr.h - h, x0, y0, spr.w, spr.h - h);
    } else drawSpr(g, spr, pr.x, pr.y, false, N && N.hitFx > 0 && Math.floor(t * 60) % 2 === 0);
  }, g => {
    if (st !== 'alive' || k < 1) return;
    g.globalAlpha = clamp(0.65 + 0.35 * Math.sin(t * 3 + pr.x) + (N ? N.pulse : 0), 0, 1); drawSprE(g, spr, pr.x, pr.y); g.globalAlpha = 1;
  }, true);
}
function nodeLights(L, t) {
  if (!G.nodes) return;
  for (const N of G.nodes) {
    if (N.state === 'alive') {
      L(N.x, N.y - 16, N.main ? 110 : 84, 'or', 0.75 + 0.15 * Math.sin(t * 3 + N.i) + N.pulse * 0.8);
      if (N.shield > 0) L(N.x, N.y - 10, 54, 'cy', 0.25 + N.shield / N.maxShield * 0.25 + (N.shieldFx > 0 ? 0.6 : 0));
      if (N.buildT > 0) L(N.x, N.y - 10, 70, 'cy', N.buildT);
    } else if (N.state === 'dead') L(N.x, N.y - 6, 40, 'rd', 0.35 + 0.25 * Math.sin(t * 9 + N.i));
    else if (G.state === 'play') L(N.x, N.y - 6, 30, 'cy', 0.15);
  }
}
// HUD: node integrity panel (bottom centre). Returns the panel's top y.
function drawNodePanel(ctx, t) {
  const F = ATLAS.fx, cx = VW / 2, list = G.nodes.filter(n => n.state !== 'empty');
  if (list.length === 1) {
    const N = list[0], low = N.hp / N.maxHp < 0.3;
    panel(ctx, cx - 92, VH - 26, 184, 22, low && Math.floor(t * 4) % 2 ? C.RD : C.OR1);
    ctx.drawImage(F.icoNode, cx - 86, VH - 22);
    text(ctx, 'NODE', cx - 76, VH - 22, C.OR2);
    bar(ctx, cx - 48, VH - 21, 134, 4, N.hp / N.maxHp, N.hitFx > 0 ? C.WHITE : N.hackFx > 0 ? C.GR : C.BTC, C.BR1, 0);
    ctx.drawImage(F.icoShield, cx - 86, VH - 14);
    bar(ctx, cx - 48, VH - 12, 134, 3, N.shield / N.maxShield, N.shieldFx > 0 ? C.WHITE : C.CY, C.CY0, 0);
    text(ctx, Math.ceil(N.hp), cx - 76, VH - 13, C.PALE);
    return VH - 26;
  }
  const rh = 10, h = 6 + list.length * rh, y0 = VH - 4 - h;
  const anyLow = list.some(n => n.state === 'alive' && n.hp / n.maxHp < 0.3);
  panel(ctx, cx - 92, y0, 184, h, anyLow && Math.floor(t * 4) % 2 ? C.RD : C.OR1);
  list.forEach((N, i) => {
    const y = y0 + 4 + i * rh;
    text(ctx, N.main ? 'MAIN' : 'NODE' + (N.i + 1), cx - 86, y, N.state === 'dead' ? C.RD1 : C.OR2);
    if (N.zone !== 'normal') text(ctx, N.zone === 'shelter' ? '+' : '!', cx - 54, y, ZONES[N.zone].col);
    if (N.state === 'dead') { text(ctx, 'OFFLINE - REBUILD ' + nodeCost(N), cx - 48, y, Math.floor(t * 3) % 2 ? C.RD2 : C.RD, 'l'); return; }
    bar(ctx, cx - 48, y, 134, 3, N.hp / N.maxHp, N.hitFx > 0 ? C.WHITE : N.hackFx > 0 ? C.GR : C.BTC, C.BR1, 0);
    bar(ctx, cx - 48, y + 5, 134, 1, N.shield / N.maxShield, N.shieldFx > 0 ? C.WHITE : C.CY, C.CY0, 0);
  });
  return y0;
}
function drawSlotZones(ctx, t) { // world space, on the floor
  for (const N of G.nodes || []) {
    const Z = ZONES[N.zone]; if (!Z.label) continue;
    const x0 = N.x - 31, y0 = N.y - 25, w = 62, h = 34, pulse = Math.floor(t * 3) % 2;
    ctx.fillStyle = PAL[pulse || N.zone === 'shelter' ? Z.edge : C.RD1];
    for (let i = 0; i < w; i += 4) { ctx.fillRect(x0 + i, y0, 2, 1); ctx.fillRect(x0 + i, y0 + h - 1, 2, 1); }
    for (let j = 0; j < h; j += 4) { ctx.fillRect(x0, y0 + j, 1, 2); ctx.fillRect(x0 + w - 1, y0 + j, 1, 2); }
    if (N.zone === 'danger') { // cracked ground + bolt glyph
      ctx.fillStyle = PAL[C.RD1]; for (const [a, b, c] of [[6, 20, 7], [44, 6, 9], [50, 24, 6]]) for (let k = 0; k < c; k++) ctx.fillRect(x0 + a + k, y0 + b + ((k * 7) % 3) - 1, 1, 1);
      ctx.fillStyle = PAL[pulse ? C.RD2 : C.OR2]; for (const [dx, dy] of [[3, 0], [2, 1], [1, 2], [2, 2], [3, 2], [2, 3], [1, 4]]) ctx.fillRect(x0 + 4 + dx, y0 + 4 + dy, 1, 1);
    } else { // little roof / shield glyph
      ctx.fillStyle = PAL[C.CY2]; for (const [dx, dy] of [[2, 0], [1, 1], [3, 1], [0, 2], [4, 2], [1, 3], [3, 3], [1, 4], [3, 4], [2, 4]]) ctx.fillRect(x0 + 4 + dx, y0 + 4 + dy, 1, 1);
    }
    text(ctx, Z.label, N.x, y0 + h + 2, Z.col, 'c');
  }
}
function drawBuildPrompt(ctx, t, camX, camY) {
  const n = G.buildHint; if (!n || G.terminal || G.cards) return;
  const c = nodeCost(n), ok = G.sats >= c, x = n.x - camX, y = n.y - 46 - camY + Math.round(Math.sin(t * 4));
  const label = (Touch.on ? '' : '[E] ') + (n.state === 'empty' ? 'BUILD NODE ' : 'REBUILD ') + c + ' SATS';
  const w = textW(label) + 8;
  panel(ctx, Math.round(x - w / 2), y - 3, w, 12, ok ? C.CY : C.RD1, C.K, 0.8);
  text(ctx, label, x, y, ok ? C.CY2 : C.RD2, 'c');
}
