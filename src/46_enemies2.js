// ============================================================================
// New hostiles: scam coins, hackers, A.G.I. Overmind (+ deepfakes), Q-Breaker
// Scam coins are generic parodies ($RUG, $HYPE, $PONZI) — no real tokens.
// ============================================================================
const SCAM_TICKERS = ['$RUG', '$HYPE', '$PONZI'];
Object.assign(BOSS_INFO, {
  ai: { name: 'A.G.I. OVERMIND', sub: 'BOSS - IT PREDICTS YOUR MOVES. BREAK THE PATTERN.', col: C.CY2, bar: C.CY, dead: 'THE MODEL IS OFFLINE. +400 SATS, +2 EMP' },
  quantum: { name: 'Q-BREAKER', sub: 'BOSS - SHOR ALGORITHM ONLINE. SHOOT IT TO STOP THE KEY CRACK.', col: C.MAG, bar: C.MAG, dead: 'DECOHERENCE. YOUR KEYS ARE SAFE. +400 SATS, +2 EMP' },
});
const hackersOn = () => G.enemies.filter(e => e.type === 'hacker' && e.hackN).length;
BOSS_INFO.printer.col = C.GR2; BOSS_INFO.printer.bar = C.GR; BOSS_INFO.printer.dead = 'THE PRESSES ARE SILENT. +150 SATS, +2 EMP';
BOSS_INFO.cbdc.col = C.RD2; BOSS_INFO.cbdc.bar = C.RD; BOSS_INFO.cbdc.dead = 'THE EYE IS BLIND. +400 SATS, +2 EMP';

// ---------------------------------------------------------------------------
// SPRITES
// ---------------------------------------------------------------------------
function paintScam(v, size, f) {
  const r = [6, 8, 10][size], W = r * 2 + 10, H = r * 2 + 12, cx = W / 2, cy = H - r - 4, p = new Pnt(W, H);
  const ramp = [[C.PNK0, C.PNK0, C.PNK, C.WHITE], [C.PU0, C.PU1, C.MAG, C.PNK], [C.GR0, C.GR1, C.GR, C.GR2]][v];
  const rx = r * (f ? 1.12 : 1), ry = r * (f ? 0.86 : 1), oy = f ? 1 : 0;
  // emblem behind the coin
  if (v === 0) for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i <= 3 - j; i++) p.set(cx + s * (r * 0.45) + (s > 0 ? i : -i), cy + oy - ry - j + 1, j < 2 && i === 1 ? C.PNK : ramp[1]);
  if (v === 2) { for (const s of [-1, 1]) { p.line(cx + s * (rx - 1), cy + oy + 2, cx + s * (rx + 2), cy + oy + ry + 1, C.SL4); p.set(cx + s * (rx + 2), cy + oy + ry + 1, C.SL5); } p.glow = true; p.set(cx, cy + oy + ry + 2, C.OR2); p.set(cx - 1, cy + oy + ry + 2, C.BTC); p.set(cx, cy + oy + ry + 3, C.OR3); p.glow = false; }
  p.ell(cx, cy + oy + 1.5, rx, ry, [C.K, C.MID, ramp[0]], 0.1);
  p.ell(cx, cy + oy, rx - 0.5, ry - 0.5, ramp, 0.25);
  for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; p.set(cx + Math.cos(t) * (rx - 2), cy + oy + Math.sin(t) * (ry - 2), ramp[0]); }
  if (v === 1) { p.glow = true; p.ell(cx + r * 0.7, cy + oy - ry, 2.6, 2.6, [C.OR1, C.OR2, C.OR3], 0.4); p.glow = false; p.ell(cx + r * 0.7 + 1.4, cy + oy - ry - 1, 2, 2, [C.K], 0); p.set(cx + r * 0.7 + 1, cy + oy - ry - 1, -1); }
  // angry eyes + grin
  const ey = Math.round(cy + oy - 1 - size * 0.5);
  for (const s of [-1, 1]) {
    const ex = Math.round(cx + s * (1.5 + size * 0.8)) - (s < 0 ? 1 : 0);
    p.rect(ex, ey, 2, 2, C.WHITE); p.set(ex + (s < 0 ? 1 : 0), ey + 1, C.K);
    p.line(ex - (s < 0 ? 1 : -2) + (s < 0 ? 0 : -1), ey - 2 + (s < 0 ? 0 : 1), ex + (s < 0 ? 2 : 1), ey - 1 + (s < 0 ? 0 : -1), C.K);
  }
  const my = ey + 3 + size;
  for (let x = -2 - size; x <= 2 + size; x++) { p.set(cx + x, my + (Math.abs(x) > 1 + size ? -1 : 0), C.K); if (Math.abs(x) <= size && x % 2 === 0) p.set(cx + x, my - 1, C.WHITE); }
  // The three parodies retain distinct silhouettes even at the smallest size.
  for (const s of [-1,1]) {
    const x = Math.round(cx+s*rx), top = Math.round(cy+oy-ry);
    if (v === 0) {
      const ear = cx+s*(r-1);
      p.line(ear,top-3,ear,top+3,C.PNK);
      p.line(ear,top-3,ear-4*s,top+1,C.PNK);
      p.line(ear-s,top,ear-s,top+1,C.WHITE);
      p.line(x-s,ey+2,x+2*s,ey+1,C.PNK);
    } else if (v === 1) {
      p.line(x,ey,x+3*s,ey-3+oy,C.MAG);
      p.line(x+3*s,ey-3+oy,x+2*s,ey+1,C.PNK);
      p.line(x,ey,x+s,ey+3,C.MAG);
    } else {
      p.line(cx,top-4,cx+s*4,top+1,C.OR2);
      p.line(cx,top-2,cx+s*2,top+1,C.BTC);
      p.set(x+2*s,cy+r,C.OR2,true);
    }
    p.set(x-s,cy+oy,ramp[3],true);
    p.set(cx+s*2,ey,C.WHITE,true);
  }
  return p.outline(C.K);
}
function paintHacker(f, pose) {
  const W = 18, H = 27, cx = 9, foot = 25, p = new Pnt(W, H), hood = [C.K, C.MID, C.PU0, C.SL1];
  const ph = f / 4 * Math.PI * 2, walk = pose === 0;
  for (const [lx, s] of [[cx - 3, 1], [cx + 1, -1]]) {
    const lift = walk ? Math.round(Math.max(0, Math.sin(ph) * s) * 2) : 0;
    p.boxH(lx, foot - 7, 3, 6 - lift, [C.K, C.MID, C.SL1]); p.rect(lx - (s > 0 ? 1 : 0), foot - 1 - lift, 4, 1, C.SL2);
  }
  p.boxH(cx - 5, 10, 10, 9, hood);
  p.line(cx - 2, 15, cx + 2, 15, C.K);
  p.ell(cx, 6.5, 4.5, 4.5, hood, 0.25);
  p.ell(cx + 0.5, 7.5, 2.6, 2.3, [C.K], 0);
  p.glow = true; p.set(cx - 1, 7, C.GR2); p.set(cx + 1, 7, C.GR2); p.glow = false;
  if (walk) { p.rect(cx + 4, 13, 2, 6, C.SL2); p.set(cx + 4, 13, C.SL4); }
  else {
    p.rect(cx - 5, 15, 11, 2, C.SL3); p.rect(cx - 5, 11, 11, 4, C.SL1); p.rect(cx - 4, 11, 9, 1, C.SL4);
    p.glow = true; for (let i = 0; i < 4; i++) p.set(cx - 4 + ((i * 3 + f * 2) % 9), 12 + (i % 2) * 2, i % 2 ? C.GR : C.GR2); p.glow = false;
  }
  // Sharp plum hood, lime scan visor and an illuminated folding terminal.
  p.line(cx-6,8,cx-2,1,C.PU1); p.line(cx-2,1,cx+4,4,C.MAG);
  p.line(cx-5,8,cx-2,2,C.MAG); p.line(cx+4,4,cx+5,10,C.PU1);
  p.rect(cx-3,6,7,4,C.K);
  p.glow = true; p.line(cx-2,7,cx+2,7,C.GR);
  p.set(cx-2+f,7,C.GR2); p.set(cx+2,8,C.GR2); p.glow = false;
  for (const s of [-1,1]) {
    p.line(cx+s*4,11,cx+s*7,19+s*(f%2),C.PU1);
    p.line(cx+s*6,18,cx+s*4,17,C.MAG);
  }
  if (walk) {
    p.line(cx-3,12,cx+2,16,C.SL5); p.set(cx+4,14,C.GR2,true);
    p.rect(cx-6,12,2,5,C.SL3); p.set(cx-6,13,C.GR,true);
  } else {
    p.line(cx-5,16,cx+5,16,C.GR);
    p.rect(cx-5,17,11,1,C.K);
    p.set(cx+2,14,C.GR2,true); p.set(cx-4+f,13,C.WHITE,true);
  }
  return p.outline(C.K);
}
function paintAI(f, ph) {
  const W = 92, H = 80, cx = 46, cy = 36, p = new Pnt(W, H);
  const col = ph === 1 ? [C.CY0, C.CY1, C.CY, C.CY2] : ph === 2 ? [C.PU0, C.PU1, C.MAG, C.PNK] : [C.RD0, C.RD1, C.RD, C.RD2];
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + f * Math.PI / 20; pts.push([cx + Math.cos(a) * 40, cy + Math.sin(a) * 24, Math.sin(a)]); }
  // hanging data cables
  for (let k = 0; k < 4; k++) { let x = cx - 9 + k * 6; for (let s = 0; s < 14; s++) { x += Math.sin(s * 0.6 + f + k) * 0.6; p.set(x, cy + 13 + s, s % 4 === 3 ? C.SL3 : C.MID); } p.glow = true; p.set(x, cy + 28, col[2]); p.glow = false; }
  // network edges + rear nodes
  for (let i = 0; i < 10; i++) { const [x, y, z] = pts[i], [x2, y2] = pts[(i + 1) % 10]; p.line(x, y, x2, y2, z < 0 ? C.MID : col[0]); if (z < 0) p.line(x, y, cx, cy, C.MID); }
  for (const [x, y, z] of pts) if (z < 0) p.ell(x, y, 2, 2, [C.MID, C.SL1, col[0]], 0.2);
  // Suspended server blades fan out from the mainframe. Ports light in sequence.
  for (const s of [-1,1]) for(let j=0;j<ph+2;j++) {
    const x=cx+s*(18+j*4), y=cy-13+j*3+Math.round(2*Math.sin(f*Math.PI/2+j));
    const tip=x+5*s;
    for(let i=0;i<4;i++) p.line(x+i*s,y+14,tip+i*s,y-5,i===0 ? C.SL6 : C.SL2);
    p.glow=true;
    p.line(x+s,y+13,tip+s,y-4,col[1]);
    p.line(x+s,y+10,tip-s,y+4,col[2]);
    p.set(tip+s,y-4,(j+f)%3 ? col[2] : C.WHITE);
    p.glow=false;
  }
  // obsidian head
  p.boxV(cx - 15, cy - 14, 30, 27, [C.K, C.MID, C.SL1, C.SL2, C.SL3], 0.85, 0.15);
  for (const [x, y] of [[cx - 15, cy - 14], [cx + 14, cy - 14], [cx - 15, cy + 12], [cx + 14, cy + 12]]) p.clear(x, y);
  p.rect(cx - 12, cy - 11, 24, 20, C.K);
  p.glow = true;
  const blink = f === 3;
  for (const s of [-1, 1]) { const ex = cx + (s < 0 ? -9 : 3); p.rect(ex, cy - 6, 6, blink ? 1 : 2, col[2]); if (!blink) p.rect(ex + 2, cy - 6, 2, 2, col[3]); }
  for (let x = -6; x <= 6; x++) p.set(cx + x, cy + 5 - Math.round(x * x / 14), col[2]);
  for (let i = 0; i < 8; i++) p.set(cx - 11 + ((i * 7 + f * 5) % 22), cy - 10 + ((i * 5 + f * 3) % 18), col[0]);
  for (let a = 0; a < 32; a++) { const t = a / 32 * Math.PI * 2; if (Math.sin(t) < 0.2) p.set(cx + Math.cos(t) * 13, cy - 20 + Math.sin(t) * 3, col[2]); }
  p.glow = false;
  // A faceted lower mask and an angular crown replace the square monitor silhouette.
  for (const s of [-1,1]) {
    for(let i=0;i<4;i++) {
      p.line(cx+s*(14-i),cy+5,cx+s*(6-i),cy+15,C.SL4-i);
      p.line(cx+s*(9+i),cy-13,cx+s*17,cy-24,C.SL5-i);
    }
    p.glow=true;
    p.line(cx+s*14,cy+6,cx+s*5,cy+16,col[2]);
    p.line(cx+s*10,cy-14,cx+s*17,cy-24,col[2]);
    p.line(cx+s*3,cy-4,cx+s*10,cy-7,col[2]);
    if(ph>1) p.line(cx+s*4,cy-1,cx+s*9,cy-3,col[1]);
    p.glow=false;
  }
  for(let i=-3;i<=3;i++) {
    const x=cx+i*3, h=3+((f+i+6)%4)+ph;
    p.line(x,cy-17,x,cy-17-h,C.SL4);
    p.set(x,cy-17-h,col[3],true);
  }
  p.glow=true;
  for(let j=0;j<ph;j++) {
    const y=cy-30-j*2;
    p.line(cx-5+j,y,cx+5-j,y,j===0 ? col[2] : col[1]);
  }
  p.set(cx,cy-30,C.WHITE); p.glow=false;
  // front nodes
  for (const [x, y, z] of pts) if (z >= 0) { p.line(x, y, cx + (x - cx) * 0.4, cy + (y - cy) * 0.4, col[1]); p.glow = true; p.ell(x, y, 2.5, 2.5, [col[1], col[2], col[3]], 0.3); p.glow = false; }
  return p.outline(C.K);
}
function paintQuantum(f, ph) {
  const W = 64, H = 100, cx = 32, p = new Pnt(W, H);
  const core = ph === 1 ? [C.CY1, C.CY, C.CY2, C.WHITE] : ph === 2 ? [C.PU1, C.MAG, C.PNK, C.WHITE] : [C.RD1, C.RD, C.RD2, C.WHITE];
  const plates = [[8, 25], [28, 20], [48, 15], [66, 10]];
  p.boxH(cx - 3, 0, 6, 7, R.metal);
  // coax lines between plates
  for (let i = 0; i < plates.length - 1; i++) {
    const [y0, r0] = plates[i], [y1, r1] = plates[i + 1], n = 8 - i;
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? 0.5 : k / (n - 1);
      for (let y = y0 + 3; y < y1 - 2; y++) {
        const t = (y - y0) / (y1 - y0), x = cx + (-1 + 2 * u) * lerp(r0 - 3, r1 - 3, t);
        const c = [C.OR1, C.BTC, C.SL5, C.BR2][k % 4];
        const tw = (y + f * 3 + k * 2) % 11 === 0;
        p.set(x, y, tw ? C.OR3 : c, tw);
      }
      if (k % 3 === 1) { const ym = Math.round((y0 + y1) / 2), xm = cx + (-1 + 2 * u) * lerp(r0 - 3, r1 - 3, 0.5); for (let a = 0; a < 8; a++) p.set(xm + Math.cos(a / 8 * 6.28) * 2, ym + Math.sin(a / 8 * 6.28) * 1.5, C.OR2); }
    }
  }
  // Articulated gold suspension forks and a moving two-strand plasma core.
  for (const s of [-1,1]) {
    p.thick(cx+s*26,9,cx+s*23,32,C.BR2,C.OR2);
    p.thick(cx+s*23,32,cx+s*18,49,C.SL5,C.BTC);
    p.thick(cx+s*18,49,cx+s*12,69,C.OR1,C.OR2);
    for(let i=0;i<ph;i++) {
      const y=17+i*19, x=cx+s*(25-i*5);
      p.ell(x,y,4,5,GOLD,0.15);
      p.ell(x,y,2,3,[C.K],0);
      p.set(x-1,y,core[1],true); p.set(x,y-1,core[2],true);
    }
  }
  p.rect(cx-5,10,10,55,C.K);
  p.glow=true;
  for(let i=0;i<54;i++) {
    const y=11+i, k=Math.round(4*Math.sin(i*0.34+f*Math.PI/2));
    if(i%4===0) p.line(cx-k,y,cx+k,y,core[0]);
    p.set(cx+k,y,core[2]); p.set(cx-k,y,core[1]);
  }
  p.glow=false;
  // converge to the chip housing
  for (let k = 0; k < 4; k++) p.line(cx - 6 + k * 4, 69, cx - 3 + k * 2, 76, k % 2 ? C.BTC : C.SL5);
  for (const [y, r] of plates) { p.ell(cx, y, r, 3.4, GOLD, 0.25); for (let x = -r + 2; x <= r - 2; x++) p.set(cx + x, y + 3, C.BR1); }
  // Travelling lights on the tier edges and flanking containment arcs.
  for (const [y,r] of plates) {
    for(let i=-r+2;i<r-2;i+=3) {
      p.set(cx+i,y+2,(i+f+30)%4 ? C.OR2 : core[3],true);
    }
  }
  for(const s of [-1,1]) {
    for(let j=0;j<3;j++) {
      p.line(cx+s*(10-j),67,cx+s*(15-j),79,C.OR2-j);
      p.line(cx+s*(15-j),79,cx+s*9,90,C.BTC-j);
    }
    p.glow=true; p.line(cx+s*12,80,cx+s*9,86,core[1]);
    p.set(cx+s*9,89,core[3]); p.glow=false;
  }
  p.boxH(cx - 6, 76, 12, 9, [C.SL3, C.SL4, C.SL5, C.PALE]); p.rect(cx - 7, 84, 14, 1, C.SL2);
  p.glow = true;
  p.ell(cx, 90, 4.5, 4.5, core, 0.35);
  for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2 + f * 0.4; if (a % 2) p.set(cx + Math.cos(t) * 7, 90 + Math.sin(t) * 3.5, core[1]); }
  for (let i = 0; i < 4; i++) p.set(cx - 4 + i * 3, 79 + (i + f) % 2, core[(i + f) % 3]);
  p.glow = false;
  return p.outline(C.K);
}
function bakeEnemies2() {
  ATLAS.scam = [0, 1, 2].map(v => [0, 1, 2].map(sz => [0, 1].map(f => mkSpr(paintScam(v, sz, f), Math.floor((([6, 8, 10][sz]) * 2 + 10) / 2), ([6, 8, 10][sz]) * 2 + 10))));
  ATLAS.hacker = { walk: [0, 1, 2, 3].map(f => mkSpr(paintHacker(f, 0), 9, 25)), hack: [0, 1].map(f => mkSpr(paintHacker(f, 1), 9, 25)) };
  ATLAS.ai = [1, 2, 3].map(ph => [0, 1, 2, 3].map(f => mkSpr(paintAI(f, ph), 46, 76)));
  ATLAS.quantum = [1, 2, 3].map(ph => [0, 1, 2, 3].map(f => mkSpr(paintQuantum(f, ph), 32, 96)));
}

// ---------------------------------------------------------------------------
// SPAWN / AI
// ---------------------------------------------------------------------------
function spawnExtra(e, type, m, elite) {
  if (type === 'scam') Object.assign(e, { hp: 14 * m, base: 14 * m, r: 5, spd: rnd(44, 54) * (elite ? 1.25 : 1), kbRes: 0.1, pump: 0, v: rndi(0, 2), hopT: rnd(0, 0.6), hop: 0, hz: 0, stolen: 0, stealCd: 0, sats: 2, state: 'hop' });
  if (type === 'hacker') Object.assign(e, { hp: 50 * m * (elite ? 1.3 : 1), r: 5, spd: 36, kbRes: 0.3, state: 'move', st: 0, blinkCd: 1.5, sats: 7 });
  if (type === 'aidecoy') Object.assign(e, { hp: 70 * m, r: 14, spd: 50, kbRes: 1, fly: true, z: 26, phase: 2, st: 1.5, life: 14, sats: 0, hb: [18, 80, 6], orbit: rnd(0, 6.28) });
  if (type === 'ai') Object.assign(e, { hp: 2900 * m, r: 20, spd: 30, kbRes: 1, fly: true, z: 30, state: 'idle', st: 2, phase: 1, sats: 0, boss: true, hb: [24, 98, 6], anchor: 0, lines: null });
  if (type === 'quantum') Object.assign(e, { hp: 2900 * m, r: 18, spd: 30, kbRes: 1, fly: true, z: 34, state: 'idle', st: 2.5, phase: 1, sats: 0, boss: true, hb: [20, 108, 6], crack: 0, orbit: Math.PI / 2 });
  if (type === 'liquidator') spawnLiquidator(e, m);
  if (type === 'drone' || type === 'cbdc') e.fly = true;
}
function wantsPlayer(e, pd, R) { const p = G.player; return p.dead <= 0 && pd < R; }
function scamHopTarget(e, pd) {
  const p = G.player;
  if (!e.entered) return [e.entry.x - e.x, e.entry.y - e.y];
  if (wantsPlayer(e, pd, 80) && !World.crosses(e.x,e.y,p.x,p.y)) return [p.x - e.x, p.y - e.y];
  return World.flowDir(e.x, e.y);
}
function updateEnemy2(e, dt) {
  const p = G.player, alive = p.dead <= 0, stunned = e.stun > 0, pd = dist(e.x, e.y, p.x, p.y);
  if (e.type === 'scam') {
    e.stealCd -= dt;
    const sz = Math.min(2, Math.floor(e.pump));
    if (e.state === 'rug') { e.st -= dt; e.hz = 0; if (e.st <= 0) rugPull(e); return; }
    if (e.entered && !stunned) {
      const before = Math.floor(e.pump);
      e.pump += dt / 5.5 * (World.distToNode(e.x, e.y) < 20 ? 1.5 : 1);
      if (Math.floor(e.pump) > before && e.pump < 3) { e.hp += e.base * 0.8; e.maxhp += e.base * 0.8; e.r = 5 + Math.floor(e.pump) * 1.5; FX.pop(e.x, e.y - 18 - e.r, 'PUMP!', C.GR2); Audio.osc('square', 500, 1100, 0.12, 0.05); }
      if (e.pump >= 3) { e.state = 'rug'; e.st = 1.05; FX.pop(e.x, e.y - 30, 'RUG PULL!', C.RD2); Audio.foe(e); return; }
    }
    if (!stunned) {
      e.hopT -= dt;
      if (e.hop > 0) {
        e.hop -= dt; const k = 1 - e.hop / 0.42; e.hz = Math.sin(k * Math.PI) * (7 + sz * 2);
        e.x += e.hvx * dt; e.y += e.hvy * dt;
        if (e.hop <= 0) { e.hz = 0; e.hopT = rnd(0.12, 0.32); if (Math.random() < 0.3) FX.sparks(e.x, e.y, 1, 3, [C.SL5], 30); }
      } else if (e.hopT <= 0 && World.distToNode(e.x, e.y) > e.r + 3) {
        const [dx, dy] = scamHopTarget(e, pd), d = Math.hypot(dx, dy) || 1, s = e.spd * 1.9;
        e.hvx = dx / d * s; e.hvy = dy / d * s; e.hop = 0.42; if (Math.abs(dx) > 1) e.flip = dx < 0;
      }
    }
    if (alive && pd < e.r + p.r + 3 && e.stealCd <= 0 && !stunned) {
      const take = Math.min(G.sats, 4 + G.wave);
      if (take > 0) { G.sats -= take; e.stolen += take; FX.pop(p.x, p.y - 30, '-' + take + ' SATS SCAMMED', C.RD2); Audio.deny(); }
      hurtPlayer(p, 4, (p.x - e.x) / (pd || 1), (p.y - e.y) / (pd || 1));
      e.stealCd = 1.3; e.pump += 0.35; e.kvx -= (p.x - e.x) * 4; e.kvy -= (p.y - e.y) * 4;
    }
  } else if (e.type === 'hacker') {
    e.blinkCd -= dt;
    if (!e.entered) { enemyMove(e, e.entry.x, e.entry.y, e.spd * 1.5, dt); return; }
    if (alive && pd < 50 && e.blinkCd <= 0 && !stunned) { hackerBlink(e); return; }
    if (e.state === 'move') {
      if (!stunned) {
        if (World.distToNode(e.x, e.y) > 92) { const [fx, fy] = World.flowDir(e.x, e.y); e.x += fx * e.spd * dt; e.y += fy * e.spd * dt; if (Math.abs(fx) > 0.2) e.flip = fx < 0; e.t += 0; }
        else { e.state = 'hack'; e.st = 0; Audio.foe(e); }
      }
    } else {
      const N = World.nearNode(e.x, e.y);
      if (!N || World.distToNode(e.x, e.y) > 120) { e.state = 'move'; e.hackN = null; }
      else if (!stunned) {
        e.st += dt; e.hackN = N; e.flip = N.x < e.x;
        if (e.st > 16) { e.dead = true; FX.sparks(e.x, e.y, 10, 20, [C.GR, C.GR2, C.MAG], 100); FX.pop(e.x, e.y - 30, 'EXFILTRATED', C.RD2); G.toast('A HACKER ESCAPED WITH ' + (e.sats - 7) + ' SATS', C.RD2); Audio.osc('square', 300, 2400, 0.2, 0.05); return; }
        damageNode((e.elite ? 2.5 : 1.5) * dt * (e.st > 0.6 ? 1 : 0), N.x + rnd(-10, 10), N.y - 12, true);
        e.steal = (e.steal || 0) + dt;
        if (e.steal > 1.2 && G.sats > 0) { e.steal = 0; const s = Math.min(G.sats, 2 + Math.floor(G.wave / 3)); G.sats -= s; e.sats += s; FX.pop(N.x, N.y - 34, '-' + s + ' CRYPTOJACKED', C.GR2); }
        Audio.cue('hackTick','detail',210);
        if (Math.random() < dt * 10) FX.part({ x: e.x, y: e.y, z: 12, vx: (N.x - e.x) * 1.4, vy: (N.y - 12 - e.y) * 1.4, vz: 0, life: 0.6, max: 0.6, col: Math.random() > 0.5 ? C.GR2 : C.GR, em: true, drag: 1 });
      } else e.hackN = null;
    }
  } else if (e.type === 'aidecoy') {
    e.life -= dt; e.z = 26 + Math.sin(e.t * 2) * 2;
    if (e.life <= 0) { e.dead = true; FX.sparks(e.x, e.y, 30, 16, [C.MAG, C.PNK, C.CY], 80); return; }
    e.orbit += dt * 0.5; const T = alive ? p : World.node;
    const ox = T.x + Math.cos(e.orbit) * 120, oy = T.y + Math.sin(e.orbit) * 60;
    if (!stunned && dist(e.x, e.y, ox, oy) > 4) enemyMove(e, ox, clamp(oy, 110, WORLD - 30), e.spd, dt);
    e.st -= dt;
    if (e.st <= 0 && alive && !stunned) { Audio.foe(e); for (let i = 0; i < 3; i++) G.timers.push({ t: i * 0.15, fn: () => { if (!e.dead) aiPredictShot(e, 140, 9); } }); e.st = 2.4; }
  }
}
function rugPull(e) {
  const p = G.player, sz = Math.min(2, Math.floor(e.pump)), R = 34 + sz * 8, pd = dist(e.x, e.y, p.x, p.y);
  e.dead = true;
  FX.ring(e.x, e.y, R, C.GR2, 0.35, 'rug'); FX.ring(e.x, e.y, R * 0.6, C.PNK, 0.25);
  FX.sparks(e.x, e.y, 6, 26, [C.GR, C.GR2, C.PNK, C.MAG], 130); FX.flash(e.x, e.y - 6, 70, 'gr', 0.15, 1);
  World.stamp('ecto', e.x, e.y, false); Audio.boom(0.7); FX.shake(0.3);
  if (p.dead <= 0 && Math.hypot(p.x - e.x, (p.y - e.y) / 0.62) < R) hurtPlayer(p, 14 + sz * 6, (p.x - e.x) / (pd || 1), (p.y - e.y) / (pd || 1));
  if (World.distToNode(e.x, e.y) < R * 0.8) damageNode(12 + sz * 6, e.x, e.y - 8);
  FX.pop(e.x, e.y - 24, e.stolen ? e.stolen + ' SATS RUGGED' : 'RUGGED', C.RD2);
}
function hackerBlink(e) {
  const p = G.player;
  G.hazards.push({ x: e.x, y: e.y, t: 0, max: 1.0, r: 26, dmg: 12 });
  FX.sparks(e.x, e.y, 10, 14, [C.GR, C.GR2, C.MAG], 90);
  for (let k = 0; k < 8; k++) {
    const a = rnd(0, 6.28), d = rnd(80, 120), x = clamp(p.x + Math.cos(a) * d, 24, WORLD - 24), y = clamp(p.y + Math.sin(a) * d * 0.7, 96, WORLD - 20);
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    if (World.blocked[ty * MAP + tx]) continue;
    e.x = x; e.y = y; break;
  }
  FX.sparks(e.x, e.y, 10, 14, [C.GR, C.GR2, C.MAG], 90); FX.pop(e.x, e.y - 30, 'GLITCH', C.GR2);
  Audio.osc('square', 300, 2400, 0.12, 0.05); Audio.osc('square', 2400, 200, 0.1, 0.04, Audio.sfx, 0.1);
  e.blinkCd = 3.2; e.state = 'move'; e.hackN = null;
}
function updateHazards(dt) {
  const p = G.player;
  for (const h of G.hazards) {
    h.t += dt;
    if (h.t >= h.max) {
      if (h.kind === 'bolt') {
        h.done = true; FX.arc(h.x + rnd(-8, 8), h.y - 150, h.x, h.y); FX.arc(h.x + rnd(-8, 8), h.y - 150, h.x, h.y); FX.ring(h.x, h.y, h.r, C.CY2, 0.25, 'storm');
        FX.flash(h.x, h.y, 60, 'cy', 0.12, 1.3); FX.sparks(h.x, h.y, 2, 12, [C.CY2, C.WHITE], 110); World.stamp('scorch', h.x, h.y); Audio.zap();
        if (p.dead <= 0 && Math.hypot(p.x - h.x, (p.y - h.y) / 0.62) < h.r) hurtPlayer(p, h.dmg, 0, 0);
        continue;
      }
      h.done = true; FX.ring(h.x, h.y, h.r, C.GR2, 0.3, 'hack'); FX.sparks(h.x, h.y, 2, 14, [C.GR, C.GR2, C.WHITE], 110); FX.flash(h.x, h.y, 50, 'gr', 0.12); Audio.boom(0.35);
      if (p.dead <= 0 && Math.hypot(p.x - h.x, (p.y - h.y) / 0.62) < h.r) hurtPlayer(p, h.dmg, (p.x - h.x) / 10, (p.y - h.y) / 10);
    }
  }
  G.hazards = G.hazards.filter(h => !h.done);
}
function killEnemy2(e, src, nx, ny) {
  if (e.type === 'scam') {
    const sz = Math.min(2, Math.floor(e.pump));
    FX.sparks(e.x, e.y, 6 + e.hz, 14 + sz * 6, [[C.PNK, C.WHITE], [C.MAG, C.PNK], [C.GR, C.GR2]][e.v], 90);
    FX.pop(e.x, e.y - 22 - sz * 3, SCAM_TICKERS[e.v] + ' REKT', [C.PNK, C.MAG, C.GR2][e.v]);
    World.stamp('px', e.x, e.y, C.SL3);
    if (e.stolen) { const n = Math.min(6, e.stolen); for (let i = 0; i < n; i++) dropPickup('coin', e.x, e.y, Math.ceil(e.stolen / n)); FX.pop(e.x, e.y - 36, '+' + e.stolen + ' RECOVERED', C.OR2); }
    if (src === 'shotgun' || src === 'melee') G.hitstop = Math.max(G.hitstop, 0.02);
  } else if (e.type === 'hacker') {
    FX.sparks(e.x, e.y, 12, 16, [C.GR, C.GR2, C.PU1], 90); FX.smoke(e.x, e.y, 6, 4, C.PU0);
    FX.pop(e.x, e.y - 32, 'DISCONNECTED', C.GR2); World.stamp('oil', e.x, e.y);
    G.hitstop = Math.max(G.hitstop, 0.03);
    if (Math.random() < 0.3) dropPickup('part', e.x, e.y);
  } else if (e.type === 'aidecoy') {
    FX.sparks(e.x, e.y, 30, 22, [C.MAG, C.PNK, C.CY2], 110); FX.pop(e.x, e.y - 60, 'DEEPFAKE', C.MAG);
  }
}

// ---------------------------------------------------------------------------
// BOSSES
// ---------------------------------------------------------------------------
function aiPredictShot(e, spd, dmg) {
  const p = G.player, sx = e.x, sy = e.y;
  const d = dist(sx, sy, p.x, p.y), lead = d / spd;
  const tx = p.x + p.vx * lead * rnd(0.8, 1.1), ty = p.y - 4 + p.vy * lead * rnd(0.8, 1.1);
  bossProj(e, sx, sy, Math.atan2(ty - sy, tx - sx), spd, 'pred', dmg);
  Audio.foe(e,'predict',false);
}
function segDist(px, py, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, t = clamp(((px - x0) * dx + (py - y0) * dy) / l, 0, 1); return Math.hypot(px - x0 - dx * t, py - y0 - dy * t); }
function bossPhase(e, a, b, msgs) {
  const ph = e.hp < e.maxhp * b ? 3 : e.hp < e.maxhp * a ? 2 : 1;
  if (ph !== e.phase) { e.phase = ph; G.banner('PHASE ' + ph, msgs[ph - 2], BOSS_INFO[e.type].col, 2.2); Audio.boss(e.type,ph); FX.shake(0.5); FX.explode(e.x, e.y - 40, 1); }
  return ph;
}
function updateBoss2(e, dt) {
  const p = G.player, alive = p.dead <= 0, T = bossTarget(e);
  if (e.type === 'ai') {
    const ph = bossPhase(e, 0.62, 0.3, ['DEEP LEARNING - IT RECRUITS HACKERS', 'SINGULARITY - DEEPFAKES EVERYWHERE']);
    e.z = 30 + Math.sin(e.t * 1.4) * 3;
    if (!e.entered) { enemyMove(e, e.entry.x, e.entry.y, 90, dt); return; }
    const C0 = World.node, AN = [[-130, 40], [130, 40], [-110, 120], [110, 130], [0, -10]];
    const ax = clamp(C0.x + AN[e.anchor][0], 40, WORLD - 40), ay = clamp(C0.y + AN[e.anchor][1], 120, WORLD - 40);
    if (e.state !== 'tele' && dist(e.x, e.y, ax, ay) > 4) enemyMove(e, ax, ay, e.spd * (dist(e.x, e.y, ax, ay) > 90 ? 2.4 : 1), dt);
    e.flip = T.x < e.x;
    e.st -= dt;
    if (e.state === 'idle' && e.st <= 0) {
      const pool = ph === 1 ? ['lattice', 'predict', 'predict', 'tele', 'lattice'] : ph === 2 ? ['lattice', 'predict', 'spawn', 'tele', 'lattice'] : ['lattice', 'predict', 'decoy', 'tele', 'spawn', 'lattice'];
      e.state = pick(pool); e.k = 0; e.n = 0;
      if (e.state === 'lattice') {
        e.st = 1.2; e.lines = [];
        const n = 2 + ph, cx = T.x, cy = T.y - 4;
        if (Math.random() < 0.5) { const a0 = rnd(0, Math.PI); for (let i = 0; i < n; i++) { const a = a0 + i * Math.PI / n; e.lines.push([cx - Math.cos(a) * 320, cy - Math.sin(a) * 320, cx + Math.cos(a) * 320, cy + Math.sin(a) * 320]); } }
        else { const vert = Math.random() < 0.5, off = rnd(-12, 12); for (let i = 0; i < n + 1; i++) { const o = (i - n / 2) * 34 + off; e.lines.push(vert ? [cx + o, cy - 260, cx + o, cy + 260] : [cx - 320, cy + o, cx + 320, cy + o]); } }
        Audio.foe(e,'lattice');
      } else if (e.state === 'predict') e.st = 0.4 + 0.12 * (5 + ph * 2);
      else if (e.state === 'tele') { e.st = 0.5; Audio.osc('square', 200, 2000, 0.3, 0.05); FX.sparks(e.x, e.y - e.z - 30, 10, 24, [C.CY, C.MAG, C.WHITE], 100); }
      else { e.st = 0.8; Audio.foe(e,'lattice',true,1.42); }
    } else if (e.state === 'lattice') {
      if (e.st <= 0) {
        const col = ph === 1 ? 'cy' : ph === 2 ? 'mg' : 'rd';
        let hit = false;
        for (const [x0, y0, x1, y1] of e.lines) {
          G.beams.push({ x0, y0, x1, y1, gx0: x0, gy0: y0, life: 0.35, max: 0.35, col, w: 2 });
          if (alive && !hit && segDist(p.x, p.y - 4, x0, y0, x1, y1) < 6) { hit = true; hurtPlayer(p, 22, 0, 0); }
          for (const N of G.nodes) if (N.state === 'alive' && segDist(N.x, N.y - 8, x0, y0, x1, y1) < 10) damageNode(12, N.x, N.y - 8);
        }
        Audio.boom(0.5); Audio.osc('sawtooth', 900, 120, 0.3, 0.12); FX.shake(0.35);
        e.lines = null; e.state = 'idle'; e.st = rnd(0.9, 1.3) - ph * 0.1;
      }
    } else if (e.state === 'predict') {
      e.k += dt; if (e.k > 0.12 && alive) { e.k = 0; aiPredictShot(e, 150 + ph * 15, 11); }
      if (e.st <= 0) { e.state = 'idle'; e.st = rnd(0.8, 1.2); }
    } else if (e.state === 'tele') {
      if (e.st <= 0) {
        let a = e.anchor; while (a === e.anchor) a = rndi(0, 4); e.anchor = a;
        e.x = clamp(C0.x + AN[a][0], 40, WORLD - 40); e.y = clamp(C0.y + AN[a][1], 120, WORLD - 40);
        FX.sparks(e.x, e.y - e.z - 30, 10, 24, [C.CY, C.MAG, C.WHITE], 100); FX.ring(e.x, e.y, 40, C.CY2, 0.3, 'grid');
        for (let i = 0; i < 10 + ph * 2; i++) bossProj(e, e.x, e.y, i / (10 + ph * 2) * Math.PI * 2, 90, 'pred', 10);
        e.state = 'idle'; e.st = 0.9;
      }
    } else if (e.state === 'spawn') {
      if (e.st <= 0) { for (let i = 0; i < 1 + ph; i++) { const h = spawnEnemy('hacker', { sx: e.x + rnd(-24, 24), sy: e.y + rnd(0, 16), ex: e.x, ey: e.y + 10 }, ph >= 3); h.entered = true; FX.ring(h.x, h.y, 14, C.GR2, 0.3); } e.state = 'idle'; e.st = 1.1; }
    } else if (e.state === 'decoy') {
      if (e.st <= 0) { for (let i = 0; i < 2; i++) { const d = spawnEnemy('aidecoy', { sx: e.x, sy: e.y, ex: e.x, ey: e.y }, false); d.entered = true; d.orbit = i * Math.PI; FX.ring(d.x, d.y, 30, C.MAG, 0.3); } G.toast('DEEPFAKES DEPLOYED - THE REAL ONE HAS THE HP BAR', C.MAG, 3); e.state = 'idle'; e.st = 1.2; }
    }
  } else if (e.type === 'quantum') {
    const ph = bossPhase(e, 0.62, 0.3, ['SUPERPOSITION - IT IS IN TWO PLACES', 'DECOHERENCE CASCADE - KEY CRACK ACCELERATES']);
    e.z = 34 + Math.sin(e.t * 1.2) * 2;
    if (!e.entered) { enemyMove(e, e.entry.x, e.entry.y, 90, dt); return; }
    e.crack += (1.7 + ph * 0.7) * dt;
    if (e.crack >= 100) quantumCrack(e);
    if (e.state !== 'superpose') {
      e.orbit += dt * 0.15;
      const ox = World.node.x + Math.cos(e.orbit) * 120, oy = World.node.y + 60 + Math.sin(e.orbit) * 60;
      if (dist(e.x, e.y, ox, oy) > 4) enemyMove(e, ox, clamp(oy, 120, WORLD - 40), e.spd * (dist(e.x, e.y, ox, oy) > 90 ? 2.4 : 1), dt);
    }
    e.flip = T.x < e.x;
    e.st -= dt;
    if (e.state === 'idle' && e.st <= 0) {
      const pool = ph === 1 ? ['qring', 'entangle', 'qring', 'entangle'] : ph === 2 ? ['qring', 'entangle', 'superpose', 'interfere'] : ['interfere', 'superpose', 'entangle', 'qring', 'superpose'];
      e.state = pick(pool); e.k = 0; e.n = 0;
      e.st = { qring: 0.7, entangle: 1.3, superpose: 0.95, interfere: 2.4 }[e.state];
      if (e.state === 'superpose') { e.ghost = { x: clamp(2 * T.x - e.x, 40, WORLD - 40), y: clamp(2 * T.y - e.y, 200, WORLD - 40) }; Audio.foe(e,'warp'); }
      else Audio.foe(e,'warp',true,1.11);
    } else if (e.state === 'qring') {
      if (e.st <= 0) {
        const fire = (off, spd) => { const n = 20 + ph * 4, a0 = Math.atan2(T.y - e.y, T.x - e.x) + off; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; if (i < 3 || i > n - 3) continue; bossProj(e, e.x, e.y, a, spd, 'qbit', 12); } Audio.foe(e,'qbit',false); };
        fire(Math.PI, 90); if (ph >= 2) G.timers.push({ t: 0.35, fn: () => { if (!e.dead) fire(Math.PI + 0.5, 110); } });
        FX.ring(e.x, e.y, 40, C.MAG, 0.3, 'warp'); FX.flash(e.x, e.y - 40, 90, 'mg', 0.15); Audio.boom(0.5);
        e.state = 'idle'; e.st = rnd(1.0, 1.5) - ph * 0.15;
      }
    } else if (e.state === 'entangle') {
      e.k += dt;
      if (e.k > 0.3) { e.k = 0; const a = Math.atan2(T.y - e.y, T.x - e.x); for (const s of [0, Math.PI]) for (const d of [-0.22, 0, 0.22]) bossProj(e, e.x, e.y, a + s + d, 130, 'qbit', 10); Audio.foe(e,'qbit',false); }
      if (e.st <= 0) { e.state = 'idle'; e.st = 1.0; }
    } else if (e.state === 'superpose') {
      if (e.st <= 0) {
        FX.sparks(e.x, e.y - e.z - 40, 10, 24, [C.MAG, C.CY, C.WHITE], 100);
        e.x = e.ghost.x; e.y = e.ghost.y; e.ghost = null;
        FX.ring(e.x, e.y, 50, C.MAG, 0.35, 'warp'); FX.flash(e.x, e.y - 40, 100, 'mg', 0.2);
        for (let i = 0; i < 14; i++) bossProj(e, e.x, e.y, i / 14 * Math.PI * 2, 85, 'qbit', 11);
        Audio.boom(0.7); e.state = 'idle'; e.st = 1.1;
      }
    } else if (e.state === 'interfere') {
      e.k += dt; if (e.k > 0.1) { e.k = 0; const a = e.t * 2.6; for (const s of [1, -1]) for (let j = 0; j < 2; j++) bossProj(e, e.x, e.y, s * a + j * Math.PI, 100, 'qbit', 9); Audio.foe(e,'qbit',false,1.48); }
      if (e.st <= 0) { e.state = 'idle'; e.st = 1.2; }
    }
  }
}
function quantumCrack(e) {
  e.crack = 0;
  const lost = Math.floor(G.sats * 0.4);
  G.sats -= lost;
  G.banner('PRIVATE KEY CRACKED', '-' + lost + ' SATS STOLEN. NODES HIT. SHOOT THE Q-BREAKER!', C.MAG, 3.4);
  for (const N of G.nodes) if (N.state === 'alive') { N.hp -= 50; N.hitFx = 0.3; FX.sparks(N.x, N.y - 10, 10, 20, [C.MAG, C.PNK, C.WHITE], 100); if (N.hp <= 0) nodeDestroyed(N); }
  FX.shake(0.9); Audio.siren(); Audio.boom(1.5);
  for (let i = 0; i < 10; i++) FX.part({ x: G.player.x, y: G.player.y, z: 20, vx: (e.x - G.player.x) * rnd(0.6, 1.2), vy: (e.y - G.player.y) * rnd(0.6, 1.2), vz: 0, life: 1, max: 1, col: C.BTC, em: true, drag: 1 });
}

// ---------------------------------------------------------------------------
// RENDER HELPERS
// ---------------------------------------------------------------------------
function enemySprite2(e) {
  if (e.type === 'farm') return ATLAS.hw.farm[Math.floor(e.t * 5) % 2];
  if (e.type === 'liquidator') return liquidatorSprite(e);
  if (e.type === 'scam') return ATLAS.scam[e.v][Math.min(2, Math.floor(e.pump))][e.hop > 0 ? 0 : (Math.floor(e.t * 3) % 2)];
  if (e.type === 'hacker') return e.state === 'hack' && e.hackN ? ATLAS.hacker.hack[Math.floor(e.t * 8) % 2] : ATLAS.hacker.walk[Math.floor(e.t * 6) % 4];
  if (e.type === 'ai' || e.type === 'aidecoy') return ATLAS.ai[(e.phase || 1) - 1][Math.floor(e.t * 5) % 4];
  if (e.type === 'quantum') return ATLAS.quantum[(e.phase || 1) - 1][Math.floor(e.t * 6) % 4];
  return null;
}
function enemyLights2(e, L) {
  if (e.type === 'farm') { L(e.x, e.y - 24, 80, 'rd', 0.8); return true; }
  if (e.type === 'liquidator') { L(e.x, e.y - 24, 50, World.stage.id === 'sv' ? 'or' : World.stage.id === 'us' ? 'wh' : 'cy', e.state === 'slam' ? 1 : 0.55 + Math.random() * 0.2); return true; }
  if (e.type === 'scam') { L(e.x, e.y - 6 - (e.hz || 0), 18 + Math.floor(e.pump) * 4, e.v === 2 ? 'gr' : 'mg', e.state === 'rug' ? 1 : 0.4); return true; }
  if (e.type === 'hacker') { L(e.x, e.y - 10, 22, 'gr', e.state === 'hack' ? 0.8 : 0.4); if (e.hackN) L(e.hackN.x, e.hackN.y - 12, 30, 'gr', 0.6); return true; }
  if (e.type === 'ai' || e.type === 'aidecoy') { const c = e.phase === 1 ? 'cy' : e.phase === 2 ? 'mg' : 'rd'; L(e.x, e.y - e.z - 36, e.boss ? 110 : 60, c, e.boss ? 0.9 : 0.5); L(e.x, e.y, 46, c, 0.3); return true; }
  if (e.type === 'quantum') { L(e.x, e.y - e.z - 10, 70, e.phase === 1 ? 'cy' : e.phase === 2 ? 'mg' : 'rd', 0.9); L(e.x, e.y - e.z - 60, 80, 'or', 0.5); if (e.ghost) L(e.ghost.x, e.ghost.y - 30, 60, 'mg', 0.8); return true; }
  return false;
}
