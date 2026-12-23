'use strict';
// ============================================================================
// Run progression: Helper Beacons (pick 1 of 3 helpers mid-run), the rare
// Lightning Magnet, and the wave-21 victory (stars per country, endless mode).
// ============================================================================
const BEACON_WAVES = [2, 5, 9];          // a beacon drops when these waves are cleared
const MAGNET_P = 0.0045;                  // per kill (x3 for elites/bosses), ~1 per 4-6 waves
function paintBeacon(f) {
  const p = new Pnt(12, 16);
  p.rect(3, 12, 6, 3, C.SL2); p.rect(4, 11, 4, 1, C.SL4); p.rect(5, 4, 2, 7, C.SL5); p.rect(5, 4, 1, 7, C.SL6);
  p.glow = true; p.rect(4, 1, 4, 3, f ? C.WHITE : C.OR3); p.set(5, 0, C.BTC); p.set(6, 0, C.BTC);
  if (f) { p.set(1, 2, C.OR3); p.set(10, 2, C.OR3); p.set(0, 1, C.BTC); p.set(11, 1, C.BTC); } p.glow = false;
  return p.outline(C.K);
}
function paintMagnet(f) {
  const p = new Pnt(14, 14), c = f ? C.CY2 : C.CY;
  p.rect(2, 2, 3, 8, C.RD); p.rect(9, 2, 3, 8, C.RD); p.rect(2, 9, 10, 3, C.RD1); p.rect(3, 10, 8, 1, C.RD);
  p.rect(2, 0, 3, 2, C.PALE); p.rect(9, 0, 3, 2, C.PALE);
  p.glow = true; p.line(6, 3, 8, 3, c); p.line(8, 3, 6, 6, c); p.line(6, 6, 8, 6, c); p.glow = false;
  return p.outline(C.K);
}
function bakeProgress() { ATLAS.prog = { beacon: [0, 1].map(f => mkSpr(paintBeacon(f), 6, 15)), magnet: [0, 1].map(f => mkSpr(paintMagnet(f), 7, 13)) }; }
function progSprite(k, t) { return ATLAS.prog[k.type][Math.floor(t * 4) % 2]; }

// ---- drops
function dropBeacon() {
  if ((G.helpers || []).length >= HELPER_MAX || !HELPERS.some(h => !G.helpers.includes(h.id))) return;
  const p = G.player; dropPickup('beacon', p.x + rnd(-20, 20), p.y + 22); const k = G.picks[G.picks.length - 1]; k.life = 1e9; k.vx = k.vy = 0;
  G.toast('HELPER BEACON DROPPED - GRAB IT TO CALL A HELPER', C.OR3, 4); Audio.osc('triangle', 880, 1320, 0.25, 0.08);
}
function maybeMagnet(e) {
  if (G.picks.some(k => k.type === 'magnet')) return;
  if (Math.random() < MAGNET_P * (e.elite || e.boss ? 3 : 1)) { dropPickup('magnet', e.x, e.y); G.picks[G.picks.length - 1].life = 25; }
}
function progPick(k) {
  const p = G.player;
  if (k.type === 'magnet') {
    G.magnetT = 2.5; FX.ring(p.x, p.y, 120, C.CY2, 0.6); FX.ring(p.x, p.y, 70, C.CY, 0.45); FX.shake(0.2);
    Audio.osc('sawtooth', 220, 1760, 0.35, 0.07); G.toast('LIGHTNING MAGNET! EVERYTHING COMES TO YOU', C.CY2, 3);
  }
  if (k.type === 'beacon') openHelperCards();
}
const magnetOn = () => (G.magnetT || 0) > 0;
function progUpdate(dt) { if (G.magnetT > 0) G.magnetT -= dt; }

// ---- helper pick (reuses the level-up card modal)
function openHelperCards() {
  const pool = HELPERS.filter(h => !G.helpers.includes(h.id)).sort(() => Math.random() - 0.5).slice(0, 3);
  if (!pool.length) return;
  G.cards = pool.map(h => ({ kind: 'helper', id: h.id })); G.cardMode = 'helper'; G.cardT = 0; G.cardHover = -1;
  Audio.osc('triangle', 660, 660, 0.12, 0.1); Audio.osc('triangle', 990, 990, 0.3, 0.1, Audio.sfx, 0.12); Audio.setMuffle(true);
}
function pickHelperCard(c) {
  const H = HELPERS.find(h => h.id === c.id); G.helpers.push(c.id);
  G.toast(H.name + ' JOINED YOUR CREW', H.col, 3); FX.ring(G.player.x, G.player.y, 36, C.OR3, 0.4); Audio.buy();
  G.cards = null; G.cardMode = null; Audio.setMuffle(false);
  if (G.pendingLv > 0) openLevelUp();
}

// ---- victory
const isFinalWave = w => w === finalWave() && !G.endless;
function finalForm(B) {
  B.hp *= HW.on ? 1.3 : 2.8; B.maxhp = B.hp; B.final = true;
  G.banner('FINAL BOSS', 'FULL POWER. FREE ' + World.stage.name + ' FROM FIAT.', C.RD2, 4);
}
function winRun() {
  G.state = 'win'; G.winT = 0; G.cards = null; G.terminal = false; Audio.setMuffle(true);
  Meta.d.stars = Meta.d.stars || {}; if (HW.on) HW.wins()[World.stage.id] = true; else { G.firstStar = !Meta.d.stars[World.stage.id]; Meta.d.stars[World.stage.id] = true; } Meta.save();
  G.allStars = STAGES.every(s => Meta.d.stars[s.id]);
  Audio.block(); FX.shake(0.5); for (const n of G.nodes) if (n.state === 'alive') FX.ring(n.x, n.y, 60, C.OR3, 0.8);
}
const WIN_BTN = { go: { x: VW/2-122, y:202, w:116, h:32 }, end: { x:VW/2+6, y:202, w:116, h:32 } };
function updateWin(dt) {
  G.winT += dt; const I = Input; if (G.winT < 1.2) return;
  if ((I.clicked && inRect(I.vx, I.vy, WIN_BTN.go)) || I.pressed.Enter) {
    G.endless = true; G.state = 'play'; Audio.setMuffle(false); G.toast('ENDLESS MODE - HOW FAR CAN YOU GO?', C.OR3, 4); return;
  }
  if ((I.clicked && inRect(I.vx, I.vy, WIN_BTN.end)) || I.pressed.Escape) { G.state = 'play'; G.won = true; Audio.setMuffle(false); G.gameOver(); }
}
function drawWin(ctx, t) {
  const k = Math.min(1, G.winT * 1.5);
  ctx.globalAlpha = 0.72 * k; ctx.fillStyle = PAL[C.K]; ctx.fillRect(0, 0, VW, VH); txDim(0.72 * k); ctx.globalAlpha = k;
  text(ctx, 'SOVEREIGN!', VW / 2, 40, Math.floor(t * 4) % 2 ? C.OR3 : C.BTC, 'c', 3);
  text(ctx, World.stage.name + ' IS NOW FINANCIALLY FREE', VW / 2, 70, C.WHITE, 'c');
  const won = HW.on ? HW.wins() : Meta.d.stars || {}, st = STAGES.map(s => won[s.id]);
  st.forEach((on, i) => { const x = VW / 2 - 54 + i * 36; drawStar(ctx, x, 88, on, t + i); ctx.drawImage(ATLAS.stage.flag[STAGES[i].flag], x - 12, 104); });
  if (HW.on) {
    text(ctx, 'THE STATE HAD THE MACHINES. YOU KEPT THE RULES.', VW / 2, 136, C.OR3, 'c');
    text(ctx, 'HASHRATE PROTECTS HISTORY. NODES PROTECT THE RULES.', VW / 2, 150, C.PALE, 'c');
    text(ctx, st.filter(Boolean).length + ' / 4 COUNTRIES FREED', VW / 2, 170, C.OR2, 'c');
  } else if (G.allStars) {
    text(ctx, 'ALL 4 COUNTRIES FREED. THE TRUE ENDING:', VW / 2, 132, C.OR3, 'c');
    text(ctx, 'FIAT FELL. THE NODES KEEP RUNNING, BLOCK BY BLOCK.', VW / 2, 146, C.PALE, 'c');
    text(ctx, 'NO KING, NO BANK, NO PRINTER. JUST 21 MILLION.', VW / 2, 158, C.PALE, 'c');
    text(ctx, 'THANK YOU, NODE OPERATOR.', VW / 2, 172, C.GR2, 'c');
  } else {
    text(ctx, (st.filter(Boolean).length) + ' / 4 COUNTRIES FREED', VW / 2, 136, C.OR2, 'c');
    text(ctx, 'FREE ALL 4 TO SEE THE TRUE ENDING', VW / 2, 150, C.SL6, 'c');
  }
  if (G.winT > 1.2) { Deck.action(ctx,WIN_BTN.go,'KEEP GOING','main'); Deck.action(ctx,WIN_BTN.end,'END + BANK','active'); }
  ctx.globalAlpha = 1;
}
function drawStar(ctx, x, y, on, t) {
  const c = on ? (Math.floor(t * 3) % 3 ? C.OR3 : C.WHITE) : C.SL3;
  const rows = [[3, 1], [3, 1], [2, 3], [0, 7], [1, 5], [2, 3], [1, 5], [0, 2, 5, 2]];
  rows.forEach((r, j) => { ctx.fillStyle = PAL[C.K]; for (let i = 0; i < r.length; i += 2) ctx.fillRect(x - 4 + r[i] - 1, y + j - 1, r[i + 1] + 2, 3); });
  rows.forEach((r, j) => { ctx.fillStyle = PAL[c]; for (let i = 0; i < r.length; i += 2) ctx.fillRect(x - 4 + r[i], y + j, r[i + 1], 1); });
}
