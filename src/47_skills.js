// ============================================================================
// Level-up system (survivor-style): XP shards -> level -> pick 1 of 3 cards.
// Cards = auto-skills (fire on their own), weapon upgrades, passives.
// ============================================================================
const SKILLS = {
  orbs: { name: 'SATOSHI ORBS', col: C.BTC, desc: ['SATS ORBIT YOU AND', 'SHRED ON CONTACT.', '+1 ORB / MORE DMG'] },
  aura: { name: 'FEE AURA', col: C.OR2, desc: ['BURNING FEE FIELD', 'TICKS DAMAGE AROUND', 'YOU. GROWS WIDER.'] },
  bolt: { name: 'LIGHTNING NETWORK', col: C.CY2, desc: ['ZAPS RANDOM HOSTILES', 'FROM THE SKY.', '+1 TARGET / FASTER'] },
  nova: { name: 'COLD STORAGE NOVA', col: C.CY, desc: ['FROST BLAST STUNS', 'EVERYTHING NEAR YOU', 'EVERY FEW SECONDS.'] },
};
const PASSIVES = {
  hp: { name: 'HARDENED BODY', col: C.RD2, desc: ['+20 MAX HP', 'AND HEAL 20.'], apply: p => { p.maxhp += 20; p.hp = Math.min(p.maxhp, p.hp + 20); } },
  spd: { name: 'LIGHTNING BOOTS', col: C.CY2, desc: ['+8% MOVE SPEED.'], apply: p => { p.spdMult += 0.08; } },
  mag: { name: 'SATS MAGNET', col: C.OR2, desc: ['+18 PICKUP RADIUS', 'FOR SATS AND XP.'], apply: p => { p.magBonus += 18; } },
  arm: { name: 'MULTISIG ARMOR', col: C.SL6, desc: ['TAKE 7% LESS', 'DAMAGE.'], apply: p => { p.armorX += 0.07; } },
  rate: { name: 'OVERCLOCK', col: C.GR2, desc: ['+8% FIRE RATE AND', '+15% RELOAD SPEED.'], apply: p => { p.rateMult *= 0.92; p.reloadMult *= 0.87; } },
  crit: { name: 'NONCE LUCK', col: C.OR3, desc: ['+8% CHANCE TO CRIT', 'FOR DOUBLE DAMAGE.'], apply: p => { p.crit += 0.08; } },
};
const WPN_BONUS = {
  pistol: ['+1 PULSE BOLT', '+1 PULSE BOLT'], smg: ['+1 CHAIN JUMP', '+1 CHAIN JUMP'],
  shotgun: ['+3 PELLETS', '+3 PELLETS'], rail: ['WIDER BEAM', 'DOUBLE BEAM'], launcher: ['+8 BLAST RADIUS', '+8 BLAST RADIUS'], flamer: ['+1 FLAME, LONGER BURN', '+1 FLAME, LONGER BURN'], minigun: ['FASTER SPIN-UP', 'FASTER SPIN-UP'],
};
const MAXL = 5;
const xpNeed = lv => 5 + lv * 4 + Math.floor(lv * lv * 0.45);
const EVOS = {
  orbs: { pas: 'mag', name: 'GENESIS RING', desc: ['6 ORBS, DOUBLE DMG,', 'WIDER ORBIT. PULLS', 'IN SATS AND XP.'] },
  aura: { pas: 'hp', name: 'MEMPOOL INFERNO', desc: ['+50% AURA SIZE.', 'HEALS YOU FOR EACH', 'HOSTILE IT BURNS.'] },
  bolt: { pas: 'rate', name: 'LIGHTNING STORM', desc: ['STRIKES EVERY 0.6S', 'AND EVERY BOLT', 'CHAINS ONWARD.'] },
  nova: { pas: 'arm', name: 'ABSOLUTE ZERO', desc: ['NOVA EVERY 2S.', 'HUGE RADIUS.', 'FREEZES FOR 2S.'] },
};

function initSkills(p) {
  Object.assign(p, { lvl: 1, xp: 0, skills: {}, pas: {}, evo: {}, wl: { pistol: 1, smg: 1, shotgun: 1, rail: 1, launcher: 1, flamer: 1, minigun: 1 }, spdMult: 1, magBonus: 0, armorX: 0, rateMult: 1, reloadMult: 1, crit: 0, sk: { orbA: 0, orbHit: new Map(), auraT: 0, boltT: 2, novaT: 3 } });
}
function gainXP(n) {
  const p = G.player; p.xp += n * (1 + 0.1 * Meta.l('growth'));
  while (p.xp >= xpNeed(p.lvl)) { p.xp -= xpNeed(p.lvl); p.lvl++; G.pendingLv = (G.pendingLv || 0) + 1; }
  if (G.pendingLv && !G.cards) openLevelUp();
}
function openLevelUp() {
  const p = G.player, pool = [];
  for (const k in SKILLS) if ((p.skills[k] || 0) < MAXL) pool.push({ kind: 'skill', id: k, w: p.skills[k] ? 3 : 2 });
  for (const w of WEAPON_ORDER) if (p.owned[w] && p.wl[w] < MAXL) pool.push({ kind: 'wpn', id: w, w: w === p.weapon ? 3 : 1.5 });
  for (const k in PASSIVES) if ((p.pas[k] || 0) < MAXL) pool.push({ kind: 'pas', id: k, w: 1.2 });
  for (const k in EVOS) if (p.skills[k] >= MAXL && (p.pas[EVOS[k].pas] || 0) > 0 && !p.evo[k]) pool.push({ kind: 'evo', id: k, w: 60 });
  const cards = [];
  while (cards.length < 3 && pool.length) {
    let tot = pool.reduce((a, c) => a + c.w, 0), r = Math.random() * tot, i = 0;
    for (; i < pool.length - 1; i++) { r -= pool[i].w; if (r <= 0) break; }
    cards.push(pool.splice(i, 1)[0]);
  }
  if (!cards.length) cards.push({ kind: 'sats', id: 'sats' });
  G.cards = cards; G.cardT = 0; G.cardHover = -1;
  Audio.osc('triangle', 523, 523, 0.12, 0.1); Audio.osc('triangle', 784, 784, 0.12, 0.1, Audio.sfx, 0.1); Audio.osc('triangle', 1046, 1046, 0.3, 0.1, Audio.sfx, 0.2);
  Audio.setMuffle(true);
}
function cardInfo(c) {
  const p = G.player;
  if (c.kind === 'skill') { const S = SKILLS[c.id], l = p.skills[c.id] || 0; return { name: S.name, col: S.col, tag: l ? 'LV ' + l + ' > ' + (l + 1) : 'NEW SKILL', desc: l === MAXL - 1 ? ['MAX LEVEL. EVOLVES', 'WITH PASSIVE:', PASSIVES[EVOS[c.id].pas].name] : S.desc }; }
  if (c.kind === 'helper') { const H = HELPERS.find(h => h.id === c.id); return { name: H.name, col: H.col, tag: 'NEW HELPER', desc: H.role }; }
  if (c.kind === 'evo') { const E = EVOS[c.id]; return { name: E.name, col: C.OR3, tag: 'EVOLUTION!', desc: E.desc }; }
  if (c.kind === 'wpn') { const l = p.wl[c.id], b = l === 2 ? WPN_BONUS[c.id][0] : l === 4 ? WPN_BONUS[c.id][1] : null; return { name: WEAPONS[c.id].name, col: C.WHITE, tag: 'WEAPON LV ' + l + ' > ' + (l + 1), desc: ['+18% DAMAGE', '+8% FIRE RATE'].concat(b ? [b] : []) }; }
  if (c.kind === 'pas') { const P = PASSIVES[c.id], l = p.pas[c.id] || 0; const ev = Object.keys(EVOS).find(k => EVOS[k].pas === c.id && p.skills[k]); return { name: P.name, col: P.col, tag: 'PASSIVE ' + (l ? 'LV ' + l + ' > ' + (l + 1) : 'NEW'), desc: ev && !p.evo[ev] ? P.desc.concat(['EVOLVES ' + SKILLS[ev].name.split(' ')[0]]) : P.desc }; }
  return { name: '+100 SATS', col: C.OR2, tag: 'ALL MAXED', desc: ['STACK SATS.'] };
}
function pickCard(i) {
  if (!G.cards) return; const c = G.cards[i], p = G.player; if (!c) return;
  if (c.kind === 'helper') { pickHelperCard(c); return; }
  if (c.kind === 'skill') p.skills[c.id] = (p.skills[c.id] || 0) + 1;
  else if (c.kind === 'evo') { p.evo[c.id] = true; G.banner(EVOS[c.id].name, 'SKILL EVOLVED', C.OR3, 2.4); FX.shake(0.4); Audio.block(); }
  else if (c.kind === 'wpn') p.wl[c.id]++;
  else if (c.kind === 'pas') { p.pas[c.id] = (p.pas[c.id] || 0) + 1; PASSIVES[c.id].apply(p); }
  else G.sats += 100;
  Audio.buy(); FX.ring(p.x, p.y, 36, C.OR3, 0.4); FX.sparks(p.x, p.y, 10, 16, [C.OR3, C.CY2, C.WHITE], 100);
  if (c.kind !== 'evo') G.toast(cardInfo(c).name + ' ' + (c.kind === 'skill' ? 'LV ' + p.skills[c.id] : c.kind === 'wpn' ? 'LV ' + p.wl[c.id] : ''), C.OR3, 2);
  G.pendingLv--; G.cards = null; Audio.setMuffle(false);
  if (G.pendingLv > 0) openLevelUp();
}
function cardRects() { const w = 128, h = 112, gap = 12, x0 = Math.round(VW / 2 - (w * 3 + gap * 2) / 2), y = 84; return [0, 1, 2].map(i => ({ x: x0 + i * (w + gap), y, w, h })); }
function updateLevelUp(dt) {
  G.cardT += dt; const I = Input, R = cardRects();
  G.cardHover = -1; R.forEach((r, i) => { if (i < G.cards.length && inRect(I.vx, I.vy, r)) G.cardHover = i; });
  if (G.cardT < 0.35) return; // avoid accidental pick while shooting
  if (I.clicked && G.cardHover >= 0) pickCard(G.cardHover);
  for (let i = 0; i < 3; i++) if (I.pressed['Digit' + (i + 1)] && i < G.cards.length) { pickCard(i); break; }
}

// ---- weapon level helpers
const wDmg = (p, w) => 1 + 0.18 * (p.wl[w] - 1);
const wRate = (p, w) => Math.pow(0.92, p.wl[w] - 1) * p.rateMult;
const wBonus = (p, w) => (p.wl[w] >= 3 ? 1 : 0) + (p.wl[w] >= 5 ? 1 : 0);

// ---- auto-skills tick
function updateSkills(dt) {
  const p = G.player, S = p.skills, k = p.sk; if (p.dead > 0) return;
  // orbs
  if (S.orbs) {
    const E = p.evo.orbs, n = E ? 6 : S.orbs + 1, r = 24 + S.orbs * 2 + (E ? 10 : 0), dmg = (10 + 4 * S.orbs) * p.dmgMult * (E ? 2 : 1);
    k.orbA += dt * (2.6 + S.orbs * 0.25);
    for (const [e, t] of k.orbHit) { if (t - dt <= 0) k.orbHit.delete(e); else k.orbHit.set(e, t - dt); }
    for (let i = 0; i < n; i++) {
      const a = k.orbA + i / n * Math.PI * 2, ox = p.x + Math.cos(a) * r, oy = p.y - 4 + Math.sin(a) * r * 0.62;
      for (const e of G.enemies) {
        if (e.dead || k.orbHit.has(e)) continue;
        if (enemyHit(e, ox, oy, 4)) { const d = dist(ox, oy, e.x, e.y) || 1; hurtEnemy(e, dmg, (e.x - p.x) / d, (e.y - p.y) / d, 90, 'orb'); k.orbHit.set(e, 0.45); FX.sparks(ox, oy, 6, 3, [C.OR3, C.BTC], 60); Audio.clink(); }
      }
    }
  }
  // fee aura
  if (S.aura) {
    const R2 = (26 + S.aura * 7) * (p.evo.aura ? 1.5 : 1); k.auraT -= dt; let burned = 0;
    if (k.auraT <= 0) {
      k.auraT = 0.5;
      for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - p.x, (e.y - p.y) / 0.62) < R2 + e.r) { hurtEnemy(e, (5 + 3 * S.aura) * p.dmgMult * (p.evo.aura ? 1.5 : 1), 0, 0, 0, 'aura'); burned++; if (!e.boss) e.stun = Math.max(e.stun, p.evo.aura ? 0.25 : 0.08); }
      if (p.evo.aura && burned) p.hp = Math.min(p.maxhp, p.hp + Math.min(3, burned * 0.4));
    }
  }
  // lightning network
  if (S.bolt) {
    k.boltT -= dt;
    if (k.boltT <= 0) {
      k.boltT = p.evo.bolt ? 0.6 : Math.max(0.8, 3.2 - S.bolt * 0.4);
      const cand = G.enemies.filter(e => !e.dead && e.entered && Math.abs(e.x - p.x) < VW / 2 && Math.abs(e.y - p.y) < VH / 2);
      for (let i = 0; i < S.bolt + (p.evo.bolt ? 1 : 0) && cand.length; i++) {
        const e = cand.splice((Math.random() * cand.length) | 0, 1)[0], ty = e.y - (e.z || 0) - 8;
        FX.arc(e.x + rnd(-10, 10), ty - 140, e.x, ty); FX.arc(e.x + rnd(-6, 6), ty - 140, e.x, ty);
        FX.flash(e.x, e.y, 50, 'cy', 0.12, 1.2); FX.sparks(e.x, e.y, 4, 8, [C.CY2, C.WHITE], 90);
        hurtEnemy(e, (22 + 10 * S.bolt) * p.dmgMult, 0, 0, 40, 'bolt'); e.stun = Math.max(e.stun, e.boss ? 0.05 : 0.3); if (p.evo.bolt && !e.dead) chainArc(e, (14 + 6 * S.bolt) * p.dmgMult, 2);
      }
      Audio.zap(); Audio.osc('sawtooth', 1800, 100, 0.2, 0.06);
    }
  }
  // cold storage nova
  if (S.nova) {
    k.novaT -= dt;
    if (k.novaT <= 0) {
      k.novaT = p.evo.nova ? 2 : Math.max(2.2, 5.2 - S.nova * 0.5); const R2 = 46 + S.nova * 9 + (p.evo.nova ? 34 : 0);
      FX.ring(p.x, p.y, R2, C.CY2, 0.35, 'nova'); FX.ring(p.x, p.y, R2 * 0.7, C.WHITE, 0.25); FX.flash(p.x, p.y, R2 * 1.6, 'cy', 0.2);
      FX.sparks(p.x, p.y, 4, 18, [C.CY, C.CY2, C.WHITE], 140);
      Audio.osc('triangle', 2400, 300, 0.3, 0.08); Audio.noise(0.3, 0.2, 'highpass', 4000, 1500);
      for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - p.x, (e.y - p.y) / 0.62) < R2 + e.r) { const d = dist(p.x, p.y, e.x, e.y) || 1; hurtEnemy(e, (18 + 8 * S.nova) * p.dmgMult, (e.x - p.x) / d, (e.y - p.y) / d, 160, 'nova'); e.stun = Math.max(e.stun, e.boss ? 0.2 : p.evo.nova ? 2 : 0.7 + S.nova * 0.1); }
    }
  }
}
// ---- skill visuals (emissive pass, world space)
function drawSkills(ctx, t) {
  const p = G.player, S = p.skills, k = p.sk; if (!S || p.dead > 0) return;
  if (S.aura) {
    const R2 = (26 + S.aura * 7) * (p.evo.aura ? 1.5 : 1);
    Combat.aura(ctx, p, R2, t);
  }
  if (S.orbs) {
    const n = p.evo.orbs ? 6 : S.orbs + 1, r = 24 + S.orbs * 2 + (p.evo.orbs ? 10 : 0);
    for (let i = 0; i < n; i++) {
      const a = k.orbA + i / n * Math.PI * 2, ox = p.x + Math.cos(a) * r, oy = p.y - 4 + Math.sin(a) * r * 0.62;
      if (p.evo.orbs) {
        ctx.fillStyle = PAL[C.OR3];
        const z = Math.floor(t*10+i) % 4;
        if (z < 2) {
          ctx.fillRect(Math.round(ox)-4, Math.round(oy)-3, 9, 1);
          ctx.fillRect(Math.round(ox), Math.round(oy)-7, 1, 9);
        }
      }
      if (Visual.level) {
        // Short amber trail marks the direction of orbit without hiding incoming fire.
        ctx.fillStyle = PAL[p.evo.orbs ? C.OR3 : C.BTC];
        for (let j = 1; j <= Visual.level * 3; j++) {
          const lag = a - j * 0.065;
          ctx.globalAlpha = (7 - j) * 0.12;
          ctx.fillRect(Math.round(p.x + Math.cos(lag) * r), Math.round(p.y - 4 + Math.sin(lag) * r * 0.62), 2, j < 4 ? 2 : 1);
        }
        ctx.globalAlpha = 1;
      }
      const s = ATLAS.fx.coin[Math.floor(t * 12 + i) % 4]; drawSpr(ctx, s, ox, oy); drawSprE(ctx, s, ox, oy);
      ctx.fillStyle = PAL[C.OR1]; ctx.fillRect(Math.round(ox - Math.cos(a - 0.3) * 4), Math.round(oy - 3 - Math.sin(a - 0.3) * 3), 1, 1);
    }
  }
}
function skillLights(L) {
  const p = G.player, S = p.skills, k = p.sk; if (!S || p.dead > 0) return;
  if (S.aura) L(p.x, p.y, (26 + S.aura * 7) * 1.4 * (p.evo.aura ? 1.5 : 1), p.evo.aura ? 'rd' : 'or', 0.35);
  if (S.orbs) { const n = p.evo.orbs ? 6 : S.orbs + 1, r = 24 + S.orbs * 2 + (p.evo.orbs ? 10 : 0); for (let i = 0; i < n; i++) { const a = k.orbA + i / n * Math.PI * 2; L(p.x + Math.cos(a) * r, p.y - 4 + Math.sin(a) * r * 0.62, 16, 'or', 0.6); } }
}
// ---- level-up modal
function drawLevelUp(ctx, t) {
  ctx.globalAlpha = 0.6; ctx.fillStyle = PAL[C.K]; ctx.fillRect(0, 0, VW, VH); txDim(0.6); ctx.globalAlpha = 1;
  const k = Math.min(1, G.cardT * 4);
  const hm = G.cardMode === 'helper';
  text(ctx, hm ? 'HELPER BEACON' : 'LEVEL UP!', VW / 2, 40 - Math.round((1 - k) * 10), Math.floor(t * 6) % 2 ? C.OR3 : C.BTC, 'c', 3);
  text(ctx, hm ? 'CHOOSE WHO JOINS YOUR CREW (' + (G.helpers.length + 1) + '/' + HELPER_MAX + ')' : 'OPERATOR LV ' + G.player.lvl + (G.pendingLv > 1 ? '   +' + (G.pendingLv - 1) + ' MORE' : ''), VW / 2, 68, C.PALE, 'c');
  cardRects().forEach((r, i) => {
    const c = G.cards[i]; if (!c) return;
    const info = cardInfo(c), hov = G.cardHover === i, y = r.y - (hov ? 3 : 0) + Math.round((1 - k) * 20 * (i + 1));
    panel(ctx, r.x, y, r.w, r.h, hov || (c.kind === 'evo' && Math.floor(t * 6) % 2) ? C.OR3 : c.kind === 'skill' || c.kind === 'evo' ? C.BTC : c.kind === 'wpn' ? C.CY : C.SL5, hov ? C.MID : C.K, 0.96);
    if (!Touch.on) text(ctx, '[' + (i + 1) + ']', r.x + 5, y + 5, C.SL5);
    // icon
    const ix = r.x + r.w / 2, iy = y + 30;
    ctx.fillStyle = PAL[C.MID]; ctx.fillRect(ix - 15, iy - 13, 30, 24); ctx.fillStyle = PAL[info.col]; ctx.fillRect(ix - 15, iy - 13, 30, 1); ctx.fillRect(ix - 15, iy + 10, 30, 1);
    if (c.kind === 'helper') { const pc = HELPERS.find(h => h.id === c.id).port()[Math.floor(t * 2) % 2]; ctx.drawImage(pc, Math.round(ix - pc.width / 2), Math.round(iy - pc.height / 2) - 1); }
    else if (c.kind === 'wpn') drawSpr(ctx, ATLAS.weapons[c.id].frames[0], ix - 6, iy);
    else if (c.kind === 'evo') { ctx.fillStyle = PAL[C.OR3]; for (let j = 0; j < 8; j++) { const a = j / 8 * 6.28 + t * 2; ctx.fillRect(Math.round(ix + Math.cos(a) * 11), Math.round(iy + Math.sin(a) * 8), 2, 2); } text(ctx, 'EVO', ix, iy - 3, C.OR3, 'c'); }
    else if (c.id === 'orbs') { for (let j = 0; j < 3; j++) drawSpr(ctx, ATLAS.fx.coin[Math.floor(t * 10 + j) % 4], ix - 9 + j * 9, iy + 4 - (j % 2) * 5); }
    else if (c.id === 'aura') { ctx.fillStyle = PAL[C.OR2]; pxRing(ctx, ix, iy, 11, 0.62, 2); ctx.fillStyle = PAL[C.BTC]; pxRing(ctx, ix, iy, 6 + (t * 6) % 5, 0.62); }
    else if (c.id === 'bolt') { ctx.fillStyle = PAL[C.CY2]; pxLine(ctx, ix + 3, iy - 11, ix - 2, iy - 1); pxLine(ctx, ix - 2, iy - 1, ix + 3, iy - 1); pxLine(ctx, ix + 3, iy - 1, ix - 3, iy + 9); }
    else if (c.id === 'nova') { ctx.fillStyle = PAL[C.CY]; pxRing(ctx, ix, iy, 12, 0.62); ctx.fillStyle = PAL[C.CY2]; pxRing(ctx, ix, iy, 7, 0.62); ctx.fillStyle = PAL[C.WHITE]; ctx.fillRect(ix, iy, 1, 1); }
    else if (c.kind === 'pas') { const ico = { hp: ATLAS.fx.icoHeart, spd: ATLAS.fx.icoShield, mag: ATLAS.fx.icoCoin, arm: ATLAS.fx.icoShield, rate: ATLAS.fx.icoNode, crit: ATLAS.fx.icoCoin }[c.id]; ctx.drawImage(ico, ix - 4, iy - 4); }
    else ctx.drawImage(ATLAS.fx.icoCoin, ix - 4, iy - 4);
    text(ctx, info.name, ix, y + 48, info.col, 'c');
    text(ctx, info.tag, ix, y + 58, c.kind === 'skill' && info.tag === 'NEW SKILL' ? C.GR2 : C.SL6, 'c');
    ctx.fillStyle = PAL[C.SL2]; ctx.fillRect(r.x + 8, y + 68, r.w - 16, 1);
    info.desc.forEach((l, j) => text(ctx, l, ix, y + 73 + j * 10, C.PALE, 'c'));
    // level pips
    if (c.kind === 'helper') return;
    const lv = c.kind === 'evo' ? MAXL : c.kind === 'skill' ? (G.player.skills[c.id] || 0) : c.kind === 'wpn' ? G.player.wl[c.id] : c.kind === 'pas' ? (G.player.pas[c.id] || 0) : 0;
    for (let j = 0; j < MAXL; j++) { ctx.fillStyle = PAL[j < lv ? info.col : j === lv ? (Math.floor(t * 4) % 2 ? C.WHITE : C.SL3) : C.SL2]; ctx.fillRect(ix - 14 + j * 6, y + r.h - 7, 4, 3); }
  });
  text(ctx, Touch.on ? 'TAP A CARD' : 'CLICK A CARD OR PRESS 1-3', VW / 2, 206, C.SL6, 'c');
}
