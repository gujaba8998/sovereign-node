// ============================================================================
// Country stages — landmarks, flags, local props, weather, wave mix
// All art is original procedural pixel art (no logos, no real token branding).
// ============================================================================
const STAGES = [
  {
    id: 'th', name: 'THAILAND', city: 'BANGKOK', flag: 'th', landmark: 'wat', weather: 'rain', diff: 1, rewardMul: 1,
    bigs: ['cbdc', 'ai', 'quantum'], amb: [1.05, 0.95, 1.0],
    mix: { scam: 1.25, hacker: 0.6, drone: 1, enforcer: 1 }, hackFrom: 4,
    tag: 'TEMPLE DISTRICT. SCAM COINS FLOOD THE SOI.', perk: 'BALANCED START',
    signs: [['TUK TUK', C.MAG, C.PU1], ['SOI 21', C.CY, C.CY1], ['~ BAHT', C.BTC, C.OR1], ['MOO KRATA', C.RD2, C.RD1], ['SIAM', C.OR2, C.OR1]],
  },
  {
    id: 'jp', name: 'JAPAN', city: 'TOKYO', flag: 'jp', landmark: 'pagoda', weather: 'sakura', diff: 1.08, rewardMul: 1,
    bigs: ['ai', 'quantum', 'cbdc'], amb: [1.08, 0.9, 1.08],
    mix: { scam: 0.7, hacker: 1.5, drone: 1.2, enforcer: 0.9 }, hackFrom: 2,
    tag: 'NEON SHRINE. HACKERS SWARM THE NETWORK.', perk: 'HACKERS FROM WAVE 2',
    signs: [['RAMEN', C.OR2, C.OR1], ['AKIBA', C.MAG, C.PU1], ['~ ATM', C.BTC, C.OR1], ['KARAOKE', C.CY, C.CY1], ['ARCADE', C.RD2, C.RD1]],
  },
  {
    id: 'sv', name: 'EL SALVADOR', city: 'SAN SALVADOR', flag: 'sv', landmark: 'salvador', weather: 'embers', diff: 1.16, rewardMul: 1.3,
    bigs: ['cbdc', 'quantum', 'ai'], amb: [1.12, 0.95, 0.88],
    mix: { scam: 1.8, hacker: 0.9, drone: 1, enforcer: 1.1 }, hackFrom: 4,
    tag: 'BITCOIN IS LEGAL TENDER. THE FIAT WORLD STRIKES BACK.', perk: '+30% BLOCK REWARD',
    signs: [['PUPUSAS', C.OR2, C.OR1], ['~ ACCEPTED', C.BTC, C.OR1], ['SURF CITY', C.CY, C.CY1], ['VOLCAN', C.RD2, C.RD1], ['PLAYA', C.MAG, C.PU1]],
  },
  {
    id: 'us', name: 'USA', city: 'NEW YORK', flag: 'us', landmark: 'liberty', weather: 'snow', diff: 1.25, rewardMul: 1,
    bigs: ['quantum', 'ai', 'cbdc'], amb: [0.92, 0.98, 1.15],
    mix: { scam: 1, hacker: 1.2, drone: 1.1, enforcer: 1.45 }, hackFrom: 3,
    tag: 'WALL STREET WINTER. QUANTUM LABS COME FOR YOUR KEYS.', perk: 'HARDEST. HEAVY ENFORCERS',
    signs: [['WALL ST', C.CY, C.CY1], ['PIZZA', C.OR2, C.OR1], ['~ ETF', C.BTC, C.OR1], ['DELI 24H', C.RD2, C.RD1], ['BROADWAY', C.MAG, C.PU1]],
  },
];
const FINAL_WAVE = 21;
const BOSS_LABEL = { cbdc: 'CBDC LEVIATHAN', ai: 'A.G.I. OVERMIND', quantum: 'Q-BREAKER' };
const finalWave = () => HW.on ? HW.FINAL : FINAL_WAVE;
function stageBossAt(st, w) {
  if (HW.on && !G.endless) return HW.bossAt(w);
  if (w === FINAL_WAVE && !G.endless) return st.bigs[2 % st.bigs.length];
  if (w % 10 === 0) return st.bigs[(w / 10 - 1) % st.bigs.length];
  if (w % 5 === 0) return 'printer';
  return null;
}

// ---------------------------------------------------------------------------
// FLAGS (w x h, painted into a Pnt at ox,oy). wave = row offset per column.
// ---------------------------------------------------------------------------
function paintFlag(p, ox, oy, id, w = 18, h = 12, wave = 0) {
  for (let x = 0; x < w; x++) {
    const dy = wave ? Math.round(Math.sin(x / w * 5 + wave) * 1) : 0;
    for (let y = 0; y < h; y++) {
      let c; const fy = y / h;
      if (id === 'th') c = fy < 1 / 6 || fy >= 5 / 6 ? C.RD : fy < 2 / 6 || fy >= 4 / 6 ? C.WHITE : C.BLU0;
      else if (id === 'jp') { const dx = x - (w - 1) / 2, dd = y - (h - 1) / 2; c = dx * dx + dd * dd < (h * 0.3) * (h * 0.3) ? C.RD : C.WHITE; }
      else if (id === 'sv') { c = fy < 1 / 3 || fy >= 2 / 3 ? C.BLU : C.WHITE; if (fy >= 1 / 3 && fy < 2 / 3 && Math.abs(x - (w - 1) / 2) < 1.2) c = (y % 2) ? C.GR1 : C.OR2; }
      else { c = (Math.floor(y * 13 / h) % 2) ? C.WHITE : C.RD; if (x < w * 0.45 && y < h * 0.54) c = ((x + y) % 2 === 0 && x > 0 && y > 0) ? C.WHITE : C.BLU0; }
      // fold shading
      if (wave && Math.sin(x / w * 5 + wave) > 0.6 && c !== C.BLU0) c = c === C.WHITE ? C.PALE : c === C.RD ? C.RD1 : c === C.BLU ? C.BLU0 : c;
      p.set(ox + x, oy + y + dy, c);
    }
  }
}
function paintFlagpole(id, f) {
  const p = new Pnt(26, 66);
  p.boxH(2, 4, 2, 60, [C.SL3, C.SL5, C.PALE]);
  p.ell(3, 3, 2, 2, R.btc, 0.3);
  p.boxV(0, 62, 6, 3, R.slate);
  paintFlag(p, 4, 6, id, 20, 13, f * 1.6);
  return p.outline(C.K);
}

// ---------------------------------------------------------------------------
// LANDMARKS
// ---------------------------------------------------------------------------
const GOLD = [C.BR2, C.OR1, C.BTC, C.OR2, C.OR3];
function paintWat() { // Thai temple hall (ubosot) with a golden chedi behind
  const W = 80, H = 108, cx = 40, foot = 104, p = new Pnt(W, H);
  // golden chedi spire
  for (let y = 2; y < 34; y++) { const hw = 0.5 + (y - 2) * 0.1; for (let x = -hw; x <= hw; x++) p.set(cx + x, y, Pnt.rampAt(GOLD, 0.85 - (x + hw) / (hw * 2 + 0.01) * 0.6, cx + x, y)); if (y % 4 === 0) for (let x = -hw - 1; x <= hw + 1; x++) p.set(cx + x, y, C.OR3); }
  p.ell(cx, 38, 9, 9, GOLD, 0.2); p.rect(cx - 12, 45, 24, 2, C.OR1); p.rect(cx - 13, 47, 26, 2, C.BTC);
  // three stacked front gables (back to front)
  const tiers = [[42, 64, 18], [50, 72, 28], [58, 82, 37]];
  tiers.forEach(([ay, by, hw], k) => {
    for (let y = ay; y <= by; y++) {
      const half = hw * (y - ay) / (by - ay);
      for (let x = -half; x <= half; x++) {
        const edge = half - Math.abs(x);
        let c;
        if (edge < 1.2) c = C.OR2; else if (edge < 2.4) c = C.BTC; else if (edge < 3.6) c = C.GR1;
        else { c = (((y + Math.floor(Math.abs(x) / 3)) % 3) === 0) ? C.RD1 : (y % 2 ? C.RD : C.RD1); if (edge > 5 && Math.abs(x) < 3 && (y - ay) > 6) c = (y % 3) ? C.OR1 : C.BTC; }
        p.set(cx + x, y, c);
      }
    }
    // eave band
    for (let x = -hw; x <= hw; x++) { p.set(cx + x, by + 1, C.RD0); p.set(cx + x, by + 2, (Math.floor(x) % 3) ? C.OR1 : C.BTC); }
    // chofa (apex finial) + hang hong (end hooks)
    p.glow = true;
    p.line(cx, ay - 1, cx, ay - 5, C.OR2); p.set(cx + 1, ay - 6, C.OR3); p.set(cx + 2, ay - 6, C.OR2); p.set(cx + 2, ay - 5, C.OR2);
    for (const s of [-1, 1]) { p.set(cx + s * (hw + 1), by, C.OR2); p.set(cx + s * (hw + 2), by - 1, C.OR2); p.set(cx + s * (hw + 2), by - 2, C.OR3); }
    p.glow = false;
  });
  // hall body: white walls, gilded columns, golden door
  p.boxV(cx - 32, 85, 64, 12, [C.SL6, C.PALE, C.WHITE, C.WHITE], 0.95, 0.35);
  for (let i = 0; i < 6; i++) { const x = cx - 30 + i * 12; p.boxH(x, 85, 3, 12, [C.SL5, C.PALE, C.WHITE]); p.rect(x - 1, 85, 5, 1, C.BTC); }
  p.rect(cx - 5, 86, 10, 11, C.BR1); p.glow = true; p.rect(cx - 4, 87, 8, 10, C.BTC); p.rect(cx - 1, 87, 2, 10, C.OR3); p.glow = false;
  for (const wx of [cx - 20, cx + 14]) { p.rect(wx, 88, 6, 6, C.OR1); p.rect(wx + 1, 89, 4, 4, C.RD0); p.glow = true; p.set(wx + 2, 90, C.OR2); p.glow = false; }
  // stepped white platform
  p.block(cx - 36, 97, 72, 2, 3, [C.PALE, C.WHITE], [C.SL4, C.SL5, C.SL6]);
  p.block(cx - 10, 99, 20, 2, 4, [C.PALE, C.WHITE], [C.SL5, C.SL6]);
  for (let i = 0; i < 3; i++) p.rect(cx - 10, 100 + i * 2, 20, 1, C.SL4);
  return p.outline(C.K);
}
function paintPagoda() { // five-storey pagoda
  const W = 62, H = 116, cx = 31, p = new Pnt(W, H);
  let y = 104;
  p.block(cx - 20, y, 40, 3, 6, R.concrete, [C.SL3, C.SL4, C.SL5]);
  for (let i = 0; i < 5; i++) {
    const bh = 11 - i, bw = 24 - i * 3, rw = 28 - i * 3.2;
    // storey body: vermilion posts, white panels
    p.boxV(cx - bw / 2, y - bh, bw, bh, [C.PALE, C.WHITE], 0.9, 0.5);
    for (let k = 0; k <= 3; k++) { const x = Math.round(cx - bw / 2 + k * (bw - 2) / 3); p.rect(x, y - bh, 2, bh, k % 3 ? C.RD1 : C.RD); }
    p.glow = true; p.rect(cx - 2, y - bh + 3, 4, bh - 4, C.OR2); p.glow = false;
    y -= bh;
    // roof with upturned corners
    for (let j = 0; j < 5; j++) {
      const half = rw - j * 2.4, yy = y - j;
      for (let x = -half; x <= half; x++) p.set(cx + x, yy, j === 0 ? C.RD0 : j === 1 ? C.MID : Pnt.rampAt([C.K, C.MID, C.SL1, C.SL2], 0.3 + j * 0.15 - Math.abs(x) / half * 0.2, cx + x, yy));
    }
    for (const s of [-1, 1]) { p.set(cx + s * (rw + 1), y - 1, C.SL2); p.set(cx + s * (rw + 2), y - 2, C.SL3); p.set(cx + s * (rw + 2), y - 3, C.SL4); }
    // hanging lanterns at the eaves
    p.glow = true; for (const s of [-1, 1]) { p.set(cx + s * (rw - 2), y + 1, C.OR2); p.set(cx + s * (rw - 2), y + 2, C.BTC); } p.glow = false;
    y -= 5;
  }
  // sorin spire with nine rings
  p.boxH(cx - 1, y - 20, 3, 21, GOLD);
  for (let k = 0; k < 9; k++) p.rect(cx - 2, y - 19 + k * 2, 5, 1, C.OR1);
  p.glow = true; p.ell(cx, y - 22, 2, 2, [C.OR2, C.OR3], 0.4); p.glow = false;
  return p.outline(C.K);
}
function paintTorii() {
  const W = 70, H = 62, p = new Pnt(W, H), red = [C.RD0, C.RD1, C.RD, C.RD2];
  for (const x of [13, 52]) { p.boxH(x, 14, 6, 44, red); p.boxV(x - 1, 54, 8, 5, R.dark); }
  p.boxV(5, 22, 60, 3, red, 0.9, 0.3); // nuki tie beam
  p.boxV(6, 11, 58, 3, red, 0.9, 0.3); // shimaki
  for (let x = 0; x < W; x++) { const lift = x < 6 ? 6 - x : x > W - 7 ? x - (W - 7) : 0; const l2 = Math.round(lift * 0.6); p.set(x, 8 - l2, C.SL1); p.set(x, 9 - l2, C.K); p.set(x, 7 - l2, C.SL3); }
  p.rect(31, 12, 8, 10, C.K); p.rect(32, 13, 6, 8, C.MID); p.glow = true; p.set(34, 15, C.OR2); p.set(35, 17, C.OR2); p.set(34, 19, C.OR2); p.glow = false;
  return p.outline(C.K);
}
function paintSalvador() { // column monument with globe and figure
  const W = 46, H = 128, cx = 23, p = new Pnt(W, H);
  p.block(cx - 21, 112, 42, 3, 8, R.concrete, [C.SL3, C.SL4, C.SL5]);
  p.block(cx - 15, 104, 30, 3, 6, R.concrete, [C.SL4, C.SL5, C.SL6]);
  p.boxV(cx - 9, 98, 18, 6, [C.SL5, C.SL6, C.PALE], 0.9, 0.4);
  // fluted column
  for (let y = 34; y < 98; y++) for (let x = -5; x <= 5; x++) p.set(cx + x, y, (x + 5) % 3 === 0 ? C.SL5 : Pnt.rampAt([C.SL5, C.SL6, C.PALE, C.WHITE], 0.85 - (x + 5) / 10 * 0.6, cx + x, y));
  p.rect(cx - 7, 32, 14, 3, C.PALE); p.rect(cx - 7, 96, 14, 2, C.SL6);
  // blue-white sash at the base
  paintFlag(p, cx - 8, 80, 'sv', 16, 9, 0.8);
  // globe
  p.ell(cx, 24, 9, 9, [C.BLU0, C.BLU, C.CY1, C.CY], 0.2);
  for (let a = 0; a < 3; a++) for (let y = -8; y <= 8; y++) { const w = Math.sqrt(Math.max(0, 81 - y * y)); p.set(cx + Math.round(w * (a - 1) * 0.5), 24 + y, C.OR2); }
  for (let x = -8; x <= 8; x++) p.set(cx + x, 24, C.OR1);
  // standing figure
  p.boxV(cx - 2, 7, 5, 9, [C.SL6, C.PALE, C.WHITE], 0.9, 0.4);
  p.rect(cx - 3, 13, 7, 3, C.PALE);
  p.ell(cx + 0.5, 5, 2, 2, [C.PALE, C.WHITE], 0.3);
  p.line(cx - 3, 9, cx - 5, 6, C.PALE); p.line(cx + 3, 9, cx + 5, 6, C.PALE);
  p.glow = true; p.set(cx, 2, C.OR3); p.set(cx - 1, 2, C.OR2); p.set(cx + 1, 2, C.OR2); p.glow = false;
  // flood lights at the plinth
  p.glow = true; for (const s of [-1, 1]) { p.set(cx + s * 18, 112, C.OR3); p.set(cx + s * 18, 111, C.OR2); } p.glow = false;
  return p.outline(C.K);
}
function paintLiberty() { // copper-green statue with torch on a granite pedestal
  const W = 50, H = 132, cx = 25, p = new Pnt(W, H);
  const cu = [C.CY0, C.CY1, C.GR1, C.GR, C.GR2];
  p.block(cx - 21, 114, 42, 4, 14, [C.SL5, C.SL6, C.PALE], [C.SL2, C.SL3, C.SL4]);
  p.block(cx - 15, 82, 30, 3, 29, [C.SL5, C.SL6, C.PALE], [C.SL3, C.SL4, C.SL5]);
  for (let k = 0; k < 3; k++) { p.rect(cx - 11 + k * 8, 92, 5, 14, C.SL2); p.rect(cx - 10 + k * 8, 93, 3, 12, C.SL3); }
  p.block(cx - 17, 76, 34, 3, 4, [C.SL6, C.PALE], [C.SL4, C.SL5]);
  // robe
  for (let y = 34; y < 76; y++) {
    const hw = 4 + (y - 34) * 0.16;
    for (let x = -hw; x <= hw; x++) { const fold = Math.floor(x + 30) % 4 === 0; p.set(cx + x, y, fold ? C.CY1 : Pnt.rampAt(cu, 0.8 - (x + hw) / (hw * 2) * 0.6, cx + x, y)); }
  }
  // shoulders + raised right arm + torch
  p.ell(cx, 34, 6, 3, cu, 0.3);
  p.thick(cx - 4, 33, cx - 9, 12, C.GR, C.GR1); p.line(cx - 7, 33, cx - 11, 13, C.CY1);
  p.rect(cx - 11, 8, 4, 4, C.GR1); p.rect(cx - 12, 7, 6, 1, C.GR);
  p.glow = true; p.ell(cx - 9, 4, 2.5, 3, [C.BTC, C.OR2, C.OR3], 0.3); p.set(cx - 9, 0, C.OR2); p.set(cx - 8, 1, C.WHITE); p.glow = false;
  // tablet in left arm
  p.thick(cx + 4, 36, cx + 7, 44, C.GR1, C.CY1);
  p.boxH(cx + 5, 38, 5, 10, cu); p.line(cx + 5, 38, cx + 9, 38, C.GR2);
  // head + crown rays
  p.ell(cx, 28, 3.5, 4, cu, 0.3);
  p.rect(cx - 4, 24, 8, 2, C.GR);
  for (let k = 0; k < 7; k++) { const a = -Math.PI + 0.35 + k * (Math.PI - 0.7) / 6; p.line(cx + Math.cos(a) * 4, 24 + Math.sin(a) * 2, cx + Math.cos(a) * 8, 23 + Math.sin(a) * 6, C.GR); }
  // pedestal flood lights
  p.glow = true; for (const s of [-1, 1]) { p.set(cx + s * 19, 115, C.CY2); p.set(cx + s * 19, 116, C.CY); } p.glow = false;
  return p.outline(C.K);
}

// ---------------------------------------------------------------------------
// LOCAL PROPS
// ---------------------------------------------------------------------------
function paintTukTuk() {
  const W = 40, H = 30, p = new Pnt(W, H), body = [C.BLU0, C.BLU, C.CY1, C.CY];
  // roof canopy
  p.boxV(6, 2, 30, 4, [C.RD0, C.RD1, C.RD, C.RD2], 0.95, 0.4); for (let x = 7; x < 36; x += 3) p.set(x, 5, C.OR2);
  p.line(9, 6, 9, 16, C.SL4); p.line(33, 6, 33, 16, C.SL4);
  // passenger bench + body
  p.boxV(12, 12, 20, 4, [C.RD0, C.RD1], 0.8, 0.3);
  p.block(6, 15, 30, 3, 7, body, [C.BLU0, C.BLU0, C.BLU, C.CY1]);
  for (let x = 8; x < 35; x += 4) p.set(x, 20, C.OR2);
  // driver nose
  p.boxV(34, 14, 5, 10, body, 0.9, 0.3); p.glow = true; p.set(38, 18, C.OR3); p.glow = false;
  // wheels
  for (const wx of [10, 30, 37]) { p.ell(wx, 25, 3, 3, [C.K, C.MID, C.SL2], 0.2); p.set(wx, 25, C.SL5); }
  p.glow = true; p.set(6, 18, C.RD2); p.glow = false;
  return p.outline(C.K);
}
function paintVending(v) {
  const p = new Pnt(16, 30), side = v ? [C.RD0, C.RD1, C.RD] : [C.SL4, C.SL5, C.SL6, C.PALE];
  p.block(1, 1, 14, 3, 25, side, side);
  p.glow = true;
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) p.set(3 + k * 3, 7 + r * 4, [C.CY, C.OR2, C.GR2, C.MAG][(k + r + v) % 4]);
  p.rect(3, 19, 10, 1, C.CY2);
  p.glow = false;
  p.rect(3, 22, 10, 3, C.K);
  return p.outline(C.K);
}
function paintSakura(f) {
  const p = new Pnt(42, 50);
  p.thick(21, 49, 21, 26, C.BR1, C.BR2); p.line(21, 32, 13, 22, C.BR1); p.line(22, 30, 30, 20, C.BR1);
  const rng = mulberry32(77 + f);
  for (const [x, y, r] of [[13, 18, 9], [29, 17, 10], [21, 12, 10], [8, 25, 6], [34, 25, 6], [21, 24, 8]]) p.ell(x, y, r, r * 0.8, [C.PNK0, C.PNK0, C.PNK, C.PNK, C.WHITE], 0.25);
  for (let k = 0; k < 30; k++) p.set(4 + rng() * 34, 4 + rng() * 26, rng() > 0.5 ? C.WHITE : C.PNK0);
  return p.outline(C.K);
}
function paintPalm(f) {
  const p = new Pnt(44, 64), cx = 22;
  for (let y = 62; y > 14; y--) { const x = cx + Math.sin((62 - y) / 18) * 4; p.rect(x - 1, y, 3, 1, (y % 4) ? C.BR2 : C.BR1); p.set(x - 1, y, C.OR1); }
  const tx = cx + Math.sin(48 / 18) * 4, ty = 14;
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI + k * Math.PI / 6 + (f ? 0.06 : 0);
    for (let s = 0; s < 18; s++) { const x = tx + Math.cos(a) * s, y = ty + Math.sin(a) * s * 0.6 + s * s * 0.025; p.set(x, y, s < 6 ? C.GR1 : C.GR); if (s % 2) p.set(x, y + 1, C.GR0); }
  }
  p.ell(tx, ty + 2, 2.5, 2, [C.BR1, C.BR2], 0.2);
  return p.outline(C.K);
}
function paintHydrant() {
  const p = new Pnt(9, 13);
  p.boxH(2, 3, 5, 9, [C.RD0, C.RD1, C.RD, C.RD2]); p.ell(4.5, 3, 2.5, 2, [C.RD1, C.RD, C.RD2], 0.3); p.rect(0, 6, 9, 2, C.RD1); p.rect(1, 11, 7, 2, C.RD0);
  return p.outline(C.K);
}
// palette-swap an existing baked sprite (canvas pixels → palette index → new colour)
function recolorSpr(src, map) {
  const out = {};
  for (const k of ['c', 'f', 'e', 'ef']) {
    const s = src[k]; if (!s) { out[k] = null; continue; }
    const [c, x] = mkCanvas(s.width, s.height); x.drawImage(s, 0, 0); const im = x.getImageData(0, 0, s.width, s.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const ci = PRGB.findIndex(q => q[0] === d[i] && q[1] === d[i + 1] && q[2] === d[i + 2]);
      if (ci >= 0 && map[ci] !== undefined) { const q = PRGB[map[ci]]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; }
    }
    x.putImageData(im, 0, 0); out[k] = c;
  }
  return Object.assign({}, src, out);
}

function bakeStages() {
  const A = ATLAS.stage = {};
  A.flagpole = {}; for (const st of STAGES) A.flagpole[st.flag] = [0, 1, 2].map(f => mkSpr(paintFlagpole(st.flag, f), 3, 65));
  A.flag = {}; for (const st of STAGES) { const p = new Pnt(26, 18); paintFlag(p, 1, 1, st.flag, 24, 16, 0); A.flag[st.flag] = p.outline(C.K).toCanvas(); }
  A.wat = mkSpr(paintWat(), 40, 104);
  A.pagoda = mkSpr(paintPagoda(), 31, 108);
  A.torii = mkSpr(paintTorii(), 35, 59);
  A.salvador = mkSpr(paintSalvador(), 23, 120);
  A.liberty = mkSpr(paintLiberty(), 25, 128);
  A.tuktuk = mkSpr(paintTukTuk(), 20, 28);
  A.vending = [0, 1].map(v => mkSpr(paintVending(v), 8, 29));
  A.sakura = mkSpr(paintSakura(0), 21, 49);
  A.palm = [0, 1].map(f => mkSpr(paintPalm(f), 22, 63));
  A.hydrant = mkSpr(paintHydrant(), 4, 12);
  A.taxi = recolorSpr(ATLAS.props.car, { [C.RD0]: C.OR1, [C.RD1]: C.BTC, [C.RD]: C.OR2, [C.RD2]: C.OR3, [C.BR1]: C.K });
}

// per-stage set dressing, called from World.placeProps
const LANDMARK_POS = { x: 452, y: 340 };
function placeStageProps(W, st) {
  const A = ATLAS.stage, lm = { wat: [A.wat, [58, 12]], pagoda: [A.pagoda, [38, 10]], salvador: [A.salvador, [30, 10]], liberty: [A.liberty, [40, 12]] }[st.landmark];
  W.landmark = W.addProp('landmark', LANDMARK_POS.x, LANDMARK_POS.y, lm[0], lm[1]);
  W.addProp('flagpole', 200, 236, A.flagpole[st.flag][0], [4, 3], { anim: A.flagpole[st.flag], animRate: 4, shoot: false });
  W.addProp('flagpole', 376, 236, A.flagpole[st.flag][1], [4, 3], { anim: A.flagpole[st.flag], animRate: 4, shoot: false });
  if (st.id === 'th') {
    W.addProp('car', 120, 256, A.tuktuk, [34, 10]);
    W.addProp('car', 520, 300, A.tuktuk, [34, 10], { flip: true });
  } else if (st.id === 'jp') {
    W.addProp('torii', 288, 240, A.torii, null);
    W.addProp('post', 256, 240, null, [6, 4], { shoot: false }); W.addProp('post', 318, 240, null, [6, 4], { shoot: false });
    W.addProp('vending', 470, 214, A.vending[0], [14, 6]); W.addProp('vending', 486, 214, A.vending[1], [14, 6]); W.addProp('vending', 502, 214, A.vending[0], [14, 6]);
    W.addProp('tree', 60, 340, A.sakura, [8, 5]); W.addProp('tree', 528, 520, A.sakura, [8, 5]); W.addProp('tree', 200, 560, A.sakura, [8, 5]);
  } else if (st.id === 'sv') {
    W.addProp('tree', 58, 340, A.palm[0], [6, 4], { anim: A.palm, animRate: 1.2 });
    W.addProp('tree', 532, 300, A.palm[1], [6, 4], { anim: A.palm, animRate: 1.2 });
    W.addProp('tree', 210, 556, A.palm[0], [6, 4], { anim: A.palm, animRate: 1.2 });
    W.addProp('tree', 540, 540, A.palm[1], [6, 4], { anim: A.palm, animRate: 1.2 });
  } else if (st.id === 'us') {
    W.addProp('car', 120, 256, A.taxi, [46, 13]);
    W.addProp('car', 520, 300, A.taxi, [46, 13], { flip: true });
    for (const [x, y] of [[66, 172], [420, 172], [240, 560]]) W.addProp('hydrant', x, y, A.hydrant, [6, 4], { shoot: false });
  }
}
