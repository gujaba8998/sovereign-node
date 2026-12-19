'use strict';
// ============================================================================
// MOR EK — dentist helper (nickname only). Fires a dental drill beam at the
// toughest hostile in range and "extracts" its armour: that hostile takes
// +35% damage for 8s. Built for late waves and bosses.
// Lines echo his public talk/series titles (Behind FIAT Curtain, Decoding Reality); add more to EK_LINES + 02_th.js.
// ============================================================================
const EK_LINES = ['OPEN WIDE!', 'FIAT IS ALL AROUND US', 'NATURE IS THE ENEMY OF FIAT', 'SEE THROUGH THE MATRIX'];
let ekLineI = 0;
CREW.ek = { name: 'MOR EK', col: C.CY2, lines: EK_LINES, bye: ['SEE YOU AT YOUR NEXT CHECK-UP!', 'FLOSS DAILY, STACK DAILY!'] };
CREW_ORDER.push('ek');
const EXPOSE_T = 8, EXPOSE_MULT = 1.35;

function paintEk(f, walk) {
  const p = new Pnt(22, 32), cx = 10, foot = 31, ph = f / 4 * Math.PI * 2;
  const bob = walk ? Math.round(Math.abs(Math.sin(ph))) : (f % 2);
  legs(p, cx, foot, f, walk, [C.MID, C.SL1, C.SL2]);
  const ty = foot - 17 + bob;
  // blue pinstripe short-sleeve shirt
  p.boxH(cx - 5, ty, 10, 10, [C.BLU0, C.BLU, C.BLU, C.CY1], 0.2);
  for (let x = cx - 4; x <= cx + 4; x += 2) p.rect(x, ty + 1, 1, 9, C.CY1);
  p.rect(cx - 2, ty, 4, 1, C.CY1); p.set(cx, ty + 1, C.SK); p.rect(cx, ty + 3, 1, 6, C.BLU0); // collar, placket
  const sw = walk ? Math.round(Math.sin(ph) * 1.5) : 0;
  p.rect(cx - 7, ty + 1 + sw, 2, 3, C.BLU); p.rect(cx - 7, ty + 4 + sw, 2, 3, C.SK); p.rect(cx - 7, ty + 5 + sw, 2, 1, C.K); // black watch
  p.rect(cx + 5, ty + 1, 2, 3, C.BLU); p.rect(cx + 5, ty + 4, 3, 2, C.SK);
  // dental drill in hand
  p.rect(cx + 7, ty + 1, 2, 5, C.PALE); p.rect(cx + 7, ty + 1, 1, 5, C.WHITE); p.rect(cx + 8, ty - 1, 1, 2, C.SL5);
  p.glow = true; p.set(cx + 8, ty - 2, f % 2 ? C.WHITE : C.CY2); p.glow = false;
  const top = ty - 14;
  p.ell(cx, top + 8, 5.5, 5, SKIN, 0.6);
  p.ell(cx, top + 4, 5.5, 3.5, [C.K, C.MID], 0.3); p.rect(cx - 5, top + 3, 10, 2, C.K); p.rect(cx - 6, top + 4, 1, 4, C.K); p.rect(cx + 5, top + 4, 1, 3, C.K); p.rect(cx - 3, top + 5, 3, 1, C.K); // short side-swept hair
  // thin-rim glasses
  p.rect(cx - 4, top + 7, 3, 2, C.SL4); p.rect(cx + 1, top + 7, 3, 2, C.SL4); p.set(cx, top + 7, C.SL4);
  p.set(cx - 3, top + 8, C.K); p.set(cx + 2, top + 8, C.K);
  p.glow = true; p.set(cx + 3, top + 7, C.WHITE); p.glow = false;
  p.rect(cx - 1, top + 11, 3, 1, C.SK0);
  return p.outline(C.K);
}
function bakeEk() {
  const port = f => { const s = paintEk(f, false), q = new Pnt(30, 30); q.rect(0, 0, 30, 30, C.MID); for (let y = 0; y < 18; y++) for (let x = 0; x < 22; x++) { const c = s.get(x, y + 3); if (c >= 0) { q.set(x + 4, y + 8, c); q.set(x + 4, y + 9, c); } } return q.toCanvas(); };
  ATLAS.crew.ek = { walk: [0, 1, 2, 3].map(f => mkSpr(paintEk(f, true), 10, 31)), idle: [0, 1].map(f => mkSpr(paintEk(f, false), 10, 31)), port: [0, 1].map(port) };
}
HELPERS.push({ id: 'ek', name: 'MOR EK', col: C.CY2, role: ['DRILLS OFF ARMOUR', 'TOUGH FOES +35% DMG'], port: () => ATLAS.crew.ek.port, idle: () => ATLAS.crew.ek.idle });

// --- behaviour --------------------------------------------------------------------
function ekHelp(K, dt) {
  K.talkT = (K.talkT === undefined ? 5 : K.talkT) - dt;
  if (K.talkT <= 0 && K.t < 13) { K.talkT = 6.5; crewSay(EK_LINES[ekLineI++ % EK_LINES.length]); }
  K.cd -= dt; if (K.cd > 0) return;
  // toughest hostile in range that isn't already exposed
  let best = null, bs = 0;
  for (const e of G.enemies) {
    if (e.dead || !e.entered || (e.exposed || 0) > 2) continue;
    const d = dist(e.x, e.y, K.x, K.y); if (d > 210) continue;
    const s = (e.boss ? 1e6 : 0) + (e.maxhp || e.hp) - d * 0.2; if (s > bs) { bs = s; best = e; }
  }
  if (!best) { K.cd = 0.3; return; }
  K.cd = 1.6; K.flip = best.x < K.x;
  best.exposed = EXPOSE_T;
  hurtEnemy(best, 18 * (1 + G.wave * 0.08), 0, 0, 0, 'crew');
  (G.ekBeams || (G.ekBeams = [])).push({ x0: K.x + (K.flip ? -2 : 18) - 10, y0: K.y - 21, e: best, t: 0.18 });
  FX.pop(best.x, best.y - (best.boss ? 50 : 24), 'ARMOUR OFF!', C.CY2); FX.sparks(best.x, best.y - 10, 8, 10, [C.WHITE, C.CY2, C.PALE], 90);
  Audio.osc('sawtooth', 2400, 3200, 0.18, 0.03); Audio.osc('square', 1200, 1600, 0.12, 0.02, Audio.sfx, 0.05);
}
function ekTick(e, dt) { if (e.exposed > 0) e.exposed -= dt; }
const ekDmgMult = e => (e.exposed > 0 ? EXPOSE_MULT : 1);
function updateEkFx(dt) { if (G.ekBeams && G.ekBeams.length) { for (const b of G.ekBeams) b.t -= dt; G.ekBeams = G.ekBeams.filter(b => b.t > 0); } }
function drawEkFx(ctx, t) {
  for (const b of G.ekBeams || []) { ctx.fillStyle = PAL[Math.floor(t * 30) % 2 ? C.WHITE : C.CY2]; pxLine(ctx, Math.round(b.x0), Math.round(b.y0), Math.round(b.e.x), Math.round(b.e.y - 10)); }
  // cracked-armour marker over exposed hostiles
  if (Math.floor(t * 4) % 2) for (const e of G.enemies) if (e.exposed > 0 && !e.dead) { const y = Math.round(e.y - (e.boss ? 46 : e.r * 2 + 14)), x = Math.round(e.x); ctx.fillStyle = PAL[C.K]; ctx.fillRect(x - 2, y - 1, 5, 5); ctx.fillStyle = PAL[C.CY2]; ctx.fillRect(x - 1, y, 3, 3); ctx.fillStyle = PAL[C.K]; ctx.fillRect(x, y, 1, 2); }
}
