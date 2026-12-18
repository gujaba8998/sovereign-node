// ============================================================================
// Meta-progression (Cold Vault, saved in localStorage) + touch controls
// ============================================================================
const META_KEY = 'sovereign-node-meta-v1';
const META_UPG = [
  { id: 'might', name: 'MIGHT', desc: '+6% DAMAGE' }, { id: 'vital', name: 'VITALITY', desc: '+12 MAX HP' },
  { id: 'guard', name: 'MULTISIG GUARD', desc: '-4% DAMAGE TAKEN' }, { id: 'greed', name: 'GREED', desc: '+10% SATS PICKED UP' },
  { id: 'growth', name: 'GROWTH', desc: '+10% XP' }, { id: 'hash', name: 'HASHPOWER', desc: '+10% HASHRATE' },
  { id: 'capital', name: 'SEED CAPITAL', desc: '+40 STARTING SATS' }, { id: 'firewall', name: 'NODE ARMOR', desc: '+50 NODE INTEGRITY' },
  { id: 'reboot', name: 'FAST REBOOT', desc: '-0.6S RESPAWN TIME' }, { id: 'luck', name: 'NONCE LUCK', desc: '+3% CRIT CHANCE' },
];
const META_MAX = 5;
const metaCost = l => [60, 150, 300, 520, 800][l] || 0;
const Meta = {
  d: { vault: 0, lv: {}, best: 0, runs: 0 },
  load() { try { const s = localStorage.getItem(META_KEY); if (s) this.d = Object.assign(this.d, JSON.parse(s)); } catch (e) { } this.d.lv = this.d.lv || {}; },
  save() { try { localStorage.setItem(META_KEY, JSON.stringify(this.d)); } catch (e) { } },
  l(id) { return this.d.lv[id] || 0; },
  apply(p) { // called at run start
    p.metaDmg = 1 + 0.06 * this.l('might'); p.dmgMult = p.metaDmg;
    p.maxhp += 12 * this.l('vital'); p.hp = p.maxhp;
    p.armorX += 0.04 * this.l('guard'); p.crit += 0.03 * this.l('luck');
    G.sats += 40 * this.l('capital');
  },
  bank() { // end of run → vault sats
    const s = G.stats, waves = Math.max(0, G.phase === 'inter' ? G.wave : G.wave - 1);
    const v = Math.floor(s.earned * 0.12 + waves * 12 + s.kills * 0.15 + (s.bosses || 0) * 80);
    this.d.vault += v; this.d.runs++; this.d.best = Math.max(this.d.best, waves); this.d.sbest = this.d.sbest || {}; const sid = World.stage.id; this.d.sbest[sid] = Math.max(this.d.sbest[sid] || 0, waves); this.save(); return v;
  },
};
Meta.load();

// ---- title / vault UI
const TITLE_BTN = { start: { x: VW / 2 - 104, y: 200, w: 100, h: 18 }, vault: { x: VW / 2 + 4, y: 200, w: 100, h: 18 } };
function vaultLayout() { const w = 330, rh = 13, h = 44 + META_UPG.length * rh + 30, x = Math.round((VW - w) / 2), y = Math.round((VH - h) / 2); return { x, y, w, h, rh, y0: y + 34, back: { x: x + w / 2 - 40, y: y + h - 22, w: 80, h: 16 } }; }
function updateTitle() {
  const I = Input;
  if (G.state === 'vault') {
    const L = vaultLayout(); G.hover = -1;
    META_UPG.forEach((u, i) => { const y = L.y0 + i * L.rh; if (inRect(I.vx, I.vy, { x: L.x + 6, y: y - 3, w: L.w - 12, h: L.rh })) G.hover = i; });
    if (I.clicked) {
      if (G.hover >= 0) {
        const u = META_UPG[G.hover], l = Meta.l(u.id), c = metaCost(l);
        if (l < META_MAX && Meta.d.vault >= c) { Meta.d.vault -= c; Meta.d.lv[u.id] = l + 1; Meta.save(); Audio.buy(); } else Audio.deny();
      }
      if (inRect(I.vx, I.vy, L.back)) { G.state = 'title'; Audio.ui(); }
    }
    if (I.pressed.Escape) G.state = 'title';
    return;
  }
  if (G.state === 'stages') { updateStages(); return; }
  if (I.clicked) {
    if (inRect(I.vx, I.vy, TITLE_BTN.start)) { G.state = 'stages'; Audio.init(); Audio.ui(); }
    else if (inRect(I.vx, I.vy, TITLE_BTN.vault)) { G.state = 'vault'; Audio.ui(); }
  }
  if (I.pressed.Enter || I.pressed.Space) { G.state = 'stages'; Audio.init(); Audio.ui(); }
  if (I.pressed.KeyV) G.state = 'vault';
}
function button(ctx, r, label, hot, col = C.BTC) {
  const h = inRect(Input.vx, Input.vy, r);
  panel(ctx, r.x, r.y, r.w, r.h, h || hot ? C.OR3 : col, h ? C.OR1 : C.BR1, 1);
  text(ctx, label, r.x + r.w / 2, r.y + Math.round(r.h / 2) - 3, C.WHITE, 'c');
}
function drawVault(ctx, t) {
  ctx.globalAlpha = 0.6; ctx.fillStyle = PAL[C.K]; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1;
  const L = vaultLayout();
  panel(ctx, L.x, L.y, L.w, L.h, C.BTC, C.K, 0.95);
  text(ctx, 'COLD VAULT - PERMANENT UPGRADES', L.x + 8, L.y + 7, C.OR2);
  ctx.drawImage(ATLAS.fx.icoCoin, L.x + 8, L.y + 19); text(ctx, fmtNum(Meta.d.vault) + ' VAULT SATS', L.x + 19, L.y + 20, C.OR3);
  text(ctx, 'BEST WAVE ' + Meta.d.best + '  RUNS ' + Meta.d.runs, L.x + L.w - 8, L.y + 20, C.SL6, 'r');
  META_UPG.forEach((u, i) => {
    const y = L.y0 + i * L.rh, l = Meta.l(u.id), c = metaCost(l), max = l >= META_MAX, ok = !max && Meta.d.vault >= c;
    if (G.hover === i) { ctx.fillStyle = PAL[C.BR1]; ctx.fillRect(L.x + 6, y - 3, L.w - 12, L.rh - 1); }
    text(ctx, u.name, L.x + 10, y, ok ? C.WHITE : C.SL6);
    text(ctx, u.desc, L.x + 104, y, C.SL6);
    for (let j = 0; j < META_MAX; j++) { ctx.fillStyle = PAL[j < l ? C.BTC : C.SL2]; ctx.fillRect(L.x + 230 + j * 5, y + 2, 4, 3); }
    text(ctx, max ? 'MAX' : fmtNum(c), L.x + L.w - 10, y, max ? C.GR : ok ? C.OR2 : C.RD1, 'r');
  });
  button(ctx, L.back, 'BACK', false, C.CY1);
}

// ---------------------------------------------------------------------------
// TOUCH: left virtual joystick, auto-aim + auto-fire, action buttons
// ---------------------------------------------------------------------------
const Touch = { on: false, joy: null, btnDown: {}, portrait: false };
function touchButtons() {
  const B = [
    { id: 'melee', x: VW - 40, y: VH - 46, r: 21, label: 'EMP', sub: 'BATON' },
    { id: 'nade', x: VW - 86, y: VH - 24, r: 14, label: 'Q', sub: '' },
    { id: 'swap', x: VW - 86, y: VH - 68, r: 14, label: 'GUN', sub: '' },
  ];
  if (G.state === 'play' && G.phase === 'inter' && !G.terminal && !G.cards) {
    B.push({ id: 'term', x: VW - 40, y: VH - 104, r: 15, label: 'SHOP', sub: '' });
    B.push({ id: 'deploy', x: VW - 86, y: VH - 112, r: 15, label: 'GO', sub: '' });
  }
  if (G.state === 'play' && G.buildHint && !G.terminal && !G.cards) B.push({ id: 'build', x: VW - 132, y: VH - 46, r: 16, label: 'BUILD', sub: '' });
  B.push({ id: 'music', x: VW - 16, y: 76, r: 9, label: Music.on ? 'M' : 'X', sub: '' });
  return B;
}
function touchToVirtual(tc) { const dpr = window.devicePixelRatio || 1; return [(tc.clientX * dpr - OFFX) / SCALE, (tc.clientY * dpr - OFFY) / SCALE]; }
function setupTouch() {
  const opts = { passive: false };
  const modal = () => G.state !== 'play' || G.terminal || G.cards;
  addEventListener('touchstart', ev => {
    ev.preventDefault(); Audio.init();
    if (!Touch.on) { Touch.on = true; try { const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (r && r.then) r.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { })).catch(() => { }); } catch (e) { } }
    for (const tc of ev.changedTouches) {
      const [x, y] = touchToVirtual(tc);
      Input.vx = clamp(x, 0, VW - 1); Input.vy = clamp(y, 0, VH - 1);
      if (modal()) { Input.clicked = true; continue; }
      const b = touchButtons().find(b => Math.hypot(x - b.x, y - b.y) < b.r + 6);
      if (b) {
        Touch.btnDown[tc.identifier] = b.id;
        if (b.id === 'melee') Input.pressed.Space = true;
        if (b.id === 'nade') Input.pressed.KeyQ = true;
        if (b.id === 'swap') Input.wheel = 1;
        if (b.id === 'term') Input.pressed.Tab = true;
        if (b.id === 'deploy') Input.pressed.Enter = true;
        if (b.id === 'build') Input.pressed.KeyE = true;
        if (b.id === 'music') Music.toggle();
        continue;
      }
      if (x < VW * 0.55 && !Touch.joy) Touch.joy = { id: tc.identifier, ox: x, oy: y, x, y };
    }
  }, opts);
  addEventListener('touchmove', ev => {
    ev.preventDefault();
    for (const tc of ev.changedTouches) {
      const [x, y] = touchToVirtual(tc);
      if (Touch.joy && tc.identifier === Touch.joy.id) { Touch.joy.x = x; Touch.joy.y = y; const dx = x - Touch.joy.ox, dy = y - Touch.joy.oy, d = Math.hypot(dx, dy); if (d > 40) { Touch.joy.ox = x - dx / d * 40; Touch.joy.oy = y - dy / d * 40; } }
      else if (modal()) { Input.vx = clamp(x, 0, VW - 1); Input.vy = clamp(y, 0, VH - 1); }
    }
  }, opts);
  const end = ev => { for (const tc of ev.changedTouches) { if (Touch.joy && tc.identifier === Touch.joy.id) Touch.joy = null; delete Touch.btnDown[tc.identifier]; } };
  addEventListener('touchend', end, opts); addEventListener('touchcancel', end, opts);
  addEventListener('mousemove', () => { if (Touch.on && !('ontouchstart' in window)) Touch.on = false; });
}
// movement vector from joystick
function touchMove() { if (!Touch.joy) return [0, 0]; const dx = Touch.joy.x - Touch.joy.ox, dy = Touch.joy.y - Touch.joy.oy, d = Math.hypot(dx, dy); if (d < 4) return [0, 0]; const m = Math.min(1, d / 26); return [dx / d * m, dy / d * m]; }
// auto-aim target for touch play
function touchAim(p) {
  let best = null, bd = 200 * 200;
  for (const e of G.enemies) { if (e.dead || !e.entered) continue; const ey = e.y - (e.hb ? 22 : e.type === 'drone' ? e.z * 0.6 : 6); const d = dist2(p.x, p.y, e.x, ey); if (d < bd) { bd = d; best = e; } }
  if (G.boss && G.boss.entered && !G.boss.dead && !best) best = G.boss;
  return best;
}
function drawTouchUI(ctx, t) {
  if (!Touch.on || G.state !== 'play' || G.terminal || G.cards) return;
  // joystick
  const j = Touch.joy, ox = j ? j.ox : 62, oy = j ? j.oy : VH - 62;
  ctx.globalAlpha = j ? 0.75 : 0.3; ctx.fillStyle = PAL[C.CY1]; pxRing(ctx, ox, oy, 30, 1); pxRing(ctx, ox, oy, 31, 1, 3);
  const [mx, my] = touchMove(); ctx.fillStyle = PAL[C.CY]; for (let r = 1; r < 11; r += 2) pxRing(ctx, ox + mx * 26, oy + my * 26, r, 1);
  ctx.globalAlpha = 1;
  const p = G.player;
  for (const b of touchButtons()) {
    const down = Object.values(Touch.btnDown).includes(b.id);
    ctx.globalAlpha = down ? 0.95 : 0.6;
    ctx.fillStyle = PAL[C.K]; for (let r = 1; r < b.r; r += 2) pxRing(ctx, b.x, b.y, r, 1);
    ctx.fillStyle = PAL[b.id === 'melee' ? C.CY : b.id === 'nade' ? C.CY2 : b.id === 'deploy' ? C.BTC : b.id === 'term' ? C.GR2 : b.id === 'build' ? C.CY2 : C.PALE]; pxRing(ctx, b.x, b.y, b.r, 1); pxRing(ctx, b.x, b.y, b.r - 1, 1, 2);
    if (b.id === 'melee' && p.meleeCd > 0) { ctx.fillStyle = PAL[C.SL3]; pxRing(ctx, b.x, b.y, b.r * clamp(p.meleeCd / 0.5, 0, 1), 1); }
    ctx.globalAlpha = 1;
    text(ctx, b.id === 'nade' ? 'Q' + (p.emp || 0) : b.label, b.x, b.y - (b.sub ? 7 : 3), C.WHITE, 'c');
    if (b.sub) text(ctx, b.sub, b.x, b.y + 2, C.SL6, 'c');
  }
}
function drawRotate(dx, w, h) {
  dx.fillStyle = '#07070d'; dx.fillRect(0, 0, w, h);
  const s = Math.max(2, Math.floor(Math.min(w / 160, h / 120)));
  const [c, x] = mkCanvas(160, 80);
  text(x, 'ROTATE YOUR PHONE', 80, 20, C.BTC, 'c'); text(x, 'SOVEREIGN NODE PLAYS', 80, 40, C.PALE, 'c'); text(x, 'IN LANDSCAPE', 80, 50, C.PALE, 'c');
  dx.imageSmoothingEnabled = false; dx.drawImage(c, Math.round((w - 160 * s) / 2), Math.round((h - 80 * s) / 2), 160 * s, 80 * s);
}
