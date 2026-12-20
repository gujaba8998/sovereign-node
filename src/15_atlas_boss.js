// ============================================================================
// PixelAtlas (part 2) — bosses, helpers, new weapon
// ============================================================================
// MINI-BOSS: THE MONEY PRINTER — walking industrial printer that "prints" wraiths
function paintPrinter(f, pose) {
  const W = 48, H = 52, cx = 24, foot = 49, p = new Pnt(W, H);
  const body = [C.GR0, C.SL2, C.SL3, C.SL4, C.SL5], dark = [C.K, C.MID, C.SL1, C.SL2];
  const ph = f / 4 * Math.PI * 2;
  // 4 mechanical legs
  for (const [lx, s, back] of [[cx - 15, 1, true], [cx + 9, -1, true], [cx - 12, -1, false], [cx + 6, 1, false]]) {
    const lift = pose === 0 ? Math.round(Math.max(0, Math.sin(ph) * s) * 3) : 0;
    const ramp = back ? dark : [C.MID, C.SL1, C.SL2, C.SL3];
    p.boxH(lx, foot - 12, 5, 9 - lift, ramp);
    p.boxV(lx - 1, foot - 3 - lift, 7, 3, back ? [C.K, C.MID] : [C.SL1, C.SL3, C.SL4], 0.9, 0.2);
    p.set(lx + 2, foot - 9 - lift, C.OR1);
  }
  const crouch = pose === 2 ? 3 : 0, top = 6 + crouch;
  // main chassis (oblique block)
  p.block(5, top, 38, 7, 26, [C.SL4, C.SL5, C.SL6, C.PALE], body);
  // Twin hydraulic side pods, knurled brass rollers and green pressure gauges.
  for (const s of [-1,1]) {
    const x = cx+s*18;
    p.boxH(x-3,top+4,6,24,R.metal);
    p.boxV(x-3,top+6,6,5,R.slate);
    p.rect(x-2,top+12,4,11,C.K);
    p.glow = true;
    for(let j=0;j<5;j++) p.rect(x-1,top+13+j*2,2,1, j+f<4 && pose!==2 ? C.GR : C.OR2);
    p.glow = false;
    p.rect(x-3,top+25,6,1,C.BTC);
    const route = cx+s*12;
    p.line(route,top+12,route,top+23,C.K);
    p.line(route,top+12,cx+s*9,top+15,C.OR2);
    for(let j=0;j<4;j++) p.rect(route-1,top+15+j*2,3,1,C.SL6);
  }
  // paper tray on top
  p.boxV(12, top - 4, 24, 5, [C.SL5, C.SL6, C.PALE, C.WHITE], 1, 0.6);
  for (let i = 0; i < 4; i++) { p.rect(14 + i * 5, top - 6 - (i % 2), 4, 3, C.GR); p.set(15 + i * 5, top - 6 - (i % 2), C.GR2); }
  // exhaust stacks
  p.boxH(7, top - 8, 3, 9, R.slate); p.boxH(38, top - 6, 3, 7, R.slate);
  for (let j=0;j<5;j++) {
    const x=13+j*4, y=top-5+((j+f)%3);
    p.rect(x,y,5,5,C.GR0); p.rect(x,y,4,4,C.GR);
    p.set(x+2,y+1,C.GR2); p.line(x,y+3,x+3,y+3,C.GR1);
  }
  p.rect(11,top,26,2,C.SL2); p.rect(12,top,24,1,C.GR2);
  p.ell(cx+0.5,top+17,9.5,8.5,[C.BR1,C.OR1,C.BTC,C.OR3],0.25);
  p.rect(cx-9,top+7,19,3,C.K);
  // front: big dollar seal (glows fiat green)
  p.ell(cx + 0.5, top + 17, 7.5, 7, [C.GR0, C.GR1, C.GR1], 0.2);
  p.glow = true;
  const S = ['01110', '10101', '10100', '01110', '00101', '10101', '01110'];
  S.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') p.set(cx - 2 + i, top + 14 + j - 1, C.GR2); });
  p.set(cx, top + 11, C.GR2); p.set(cx, top + 20, C.GR2);
  // crimson scanner eye
  for (let i = -5; i <= 5; i++) p.set(cx + i, top + 8, Math.abs(i) < 2 ? C.RD2 : C.RD);
  if (pose === 1) for (let i = -6; i <= 6; i++) p.set(cx + i, top + 9, C.RD1);
  // status LEDs
  for (let i = 0; i < 5; i++) p.set(8 + i * 2, top + 10, (i + f) % 3 ? C.GR : C.OR2);
  p.glow = false;
  // output slot spitting bills
  p.rect(10, top + 27, 28, 3, C.K);
  const n = pose === 1 ? 6 : 2 + (f % 2);
  for (let i = 0; i < n; i++) { const bx = 12 + i * 4 + (f % 2), by = top + 28 + (i % 2); p.rect(bx, by, 4, 2, C.GR); p.set(bx + 1, by, C.GR2); }
  if (pose === 1) for (let i=0;i<3;i++) {
    const x=11+i*9, y=top+28+((f+i)%3);
    p.rect(x,y,8,4,C.GR); p.rect(x+1,y+1,6,2,C.GR1);
    p.set(x+4,y+1,C.GR2,true); p.set(x+5,y+1,C.GR2,true);
  }
  // rivets + hazard stripe
  for (let x = 6; x < 42; x += 2) p.set(x, top + 31, ((x >> 1) & 1) ? C.BTC : C.K);
  return p.outline(C.K);
}

// BIG BOSS: CBDC LEVIATHAN — hovering surveillance eye with orbiting armour
function paintCBDC(f, phase) {
  const W = 76, H = 70, cx = 38, cy = 30, p = new Pnt(W, H);
  const armor = phase >= 3 ? [C.PU0, C.RD1, C.RD, C.RD2] : [C.SL2, C.SL3, C.SL4, C.SL5, C.SL6];
  const back = [C.K, C.MID, C.SL1, C.SL2];
  // hanging cable tentacles
  for (let k = 0; k < 6; k++) {
    let x = cx - 15 + k * 6, y = cy + 14;
    for (let s = 0; s < 18; s++) {
      x += Math.sin(s * 0.5 + f * 1.6 + k) * 0.8; y += 1;
      p.set(x, y, s % 5 === 4 ? C.SL3 : C.MID);
      if (s === 17) { p.glow = true; p.set(x, y + 1, C.RD); p.glow = false; }
    }
  }
  // rear armour plates (rotating)
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + f * 0.2, x = cx + Math.cos(a) * 27, y = cy + Math.sin(a) * 15;
    if (Math.sin(a) > 0) continue;
    p.ell(x, y, 5, 4, back, 0.2);
  }
  // Segmented wing armour opens to expose more emitters in later phases.
  for (const s of [-1,1]) {
    for (let j=0;j<phase+1;j++) {
      const x=cx+s*(19+j*4), y=cy-8+j*6, tip=y-13+(f%2);
      for(let i=0;i<5;i++) p.line(x-s*i,y+4,x+s*(6-i),tip+i,armor[Math.max(0,armor.length-1-i)]);
      p.line(x,y+4,x+s*6,tip,C.SL6);
      p.glow=true; p.line(x,y+1,x+s*4,tip+4,phase===3?C.OR2:C.RD);
      p.set(x+s*6,tip,C.RD2); p.glow=false;
    }
    for (let j=0;j<3;j++) {
      const x=cx+s*(13+j*5), y=cy+21+j*4;
      p.thick(cx+s*(10+j*3),cy+8,x,y,C.SL4,C.SL1);
      p.thick(x,y,x+s*(2+f%2),y+5,C.SL5,C.SL2);
      p.set(x+s*(2+f%2),y+6,C.RD2,true);
    }
  }
  // core sphere
  p.ell(cx + 0.5, cy, 18, 17, armor, 0.1);
  // seams
  for (let a = 0; a < 6; a++) { const ang = a / 6 * Math.PI * 2 + 0.3; p.line(cx + Math.cos(ang) * 11, cy + Math.sin(ang) * 11, cx + Math.cos(ang) * 17, cy + Math.sin(ang) * 16, C.K); }
  // the eye
  p.ell(cx + 0.5, cy + 1, 10.5, 9, [C.K, C.K, C.MID], 0, 0, 0);
  p.glow = true;
  const iris = phase >= 2 ? [C.RD1, C.RD, C.MAG, C.RD2] : [C.RD0, C.RD1, C.RD, C.RD2];
  p.ell(cx + 0.5, cy + 1, 7.5, 7, iris, 0.2);
  p.ell(cx + 0.5 + (f % 2), cy + 1, 3, 3.5, [C.K, C.K], 0);
  p.set(cx - 3, cy - 3, C.WHITE); p.set(cx - 2, cy - 3, C.RD2);
  for (let i=0;i<48;i++) {
    const a=(i+f*0.5)*Math.PI/24, x=Math.cos(a), y=Math.sin(a);
    if(i%4!==0) p.set(cx+0.5+x*12,cy+1+y*10, i%3 ? C.RD : C.RD2);
    if(i%6===0) p.line(cx+x*12,cy+1+y*11,cx+x*15,cy+1+y*14,C.RD2);
  }
  p.line(cx,cy-4,cx,cy+6,C.RD); p.line(cx,cy-1,cx,cy+3,C.OR3);
  // surveillance lenses on the rim
  for (let i = 0; i < 5; i++) { const a = -Math.PI * 0.9 + i * 0.45; p.set(cx + Math.cos(a) * 15, cy + Math.sin(a) * 14, (i + f) % 2 ? C.RD2 : C.RD); }
  p.glow = false;
  // front armour plates (rotating)
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + f * 0.2, x = cx + Math.cos(a) * 27, y = cy + Math.sin(a) * 15;
    if (Math.sin(a) <= 0) continue;
    p.ell(x, y, 6, 4.5, armor, 0.15); p.glow = true; p.set(x, y, C.RD); p.glow = false;
  }
  for (const s of [-1,1]) {
    for(let j=0;j<3;j++) p.line(cx+s*(7+j),cy-14,cx+s*14,cy-23-phase,armor[armor.length-1-j]);
    p.line(cx+s*8,cy-15,cx+s*14,cy-23-phase,C.RD);
    p.set(cx+s*14,cy-24-phase,C.RD2,true);
  }
  // crown antenna
  p.line(cx, cy - 17, cx, cy - 26, C.SL5); p.line(cx - 6, cy - 15, cx - 9, cy - 22, C.SL4); p.line(cx + 6, cy - 15, cx + 9, cy - 22, C.SL4);
  p.glow = true; p.set(cx, cy - 27, C.RD2); p.set(cx - 9, cy - 23, C.RD); p.set(cx + 9, cy - 23, C.RD); p.glow = false;
  return p.outline(C.K);
}

function paintTurretBase() {
  const p = new Pnt(18, 18);
  p.line(9, 8, 2, 16, C.SL3); p.line(9, 8, 16, 16, C.SL3); p.line(9, 8, 9, 16, C.SL2);
  p.boxV(5, 4, 9, 6, R.metal, 0.95, 0.3);
  p.glow = true; p.set(7, 6, C.CY); p.set(11, 6, C.BTC); p.glow = false;
  p.rect(1, 16, 3, 1, C.K); p.rect(15, 16, 3, 1, C.K);
  return p.outline(C.K);
}
function paintBuddy(f) {
  const p = new Pnt(25, 17);
  for (const side of [-1, 1]) {
    const x = 12 + side * 8;
    p.thick(x, 6, 12 + side * 3, 8, C.SL5, C.SL2);
    p.boxH(x - 1, 4, 3, 4, R.metal);
    const sweep = (f + (side > 0 ? 1 : 0)) % 4;
    const dx = [4, 3, 1, 3][sweep], dy = [0, 1, 2, -1][sweep];
    p.line(x - dx, 3 - dy, x + dx, 3 + dy, C.PALE);
    p.set(x, 3, C.BTC, true); p.set(x, 8, C.CY, true);
    p.line(12 + side * 2, 11, 12 + side * 4, 14, C.SL4);
    p.rect(11 + side * 4, 14, 3, 1, C.SL5);
  }
  p.ell(12, 9, 5, 4, [C.BR2, C.OR1, C.BTC, C.OR2, C.OR3], 0.1);
  p.rect(8, 8, 9, 3, C.MID);
  p.glow = true;
  p.line(10, 9, 14, 9, C.CY); p.set(11 + f % 3, 9, C.WHITE);
  p.set(12, 12, C.OR3);
  return p.outline(C.K);
}
function paintNade() { const p = new Pnt(6, 6); p.ell(3, 3, 2.5, 2.5, R.slateL, 0.2); p.glow = true; p.set(3, 2, C.CY2); p.glow = false; return p.outline(C.K); }

function bakeBosses() {
  ATLAS.printer = { walk: [0, 1, 2, 3].map(f => mkSpr(paintPrinter(f, 0), 24, 49)), print: [0,1,2,3].map(f => mkSpr(paintPrinter(f,1),24,49)), slam: mkSpr(paintPrinter(1, 2), 24, 49) };
  ATLAS.cbdc = [1, 2, 3].map(ph => [0, 1, 2, 3].map(f => mkSpr(paintCBDC(f, ph), 38, 66)));
  ATLAS.turret = mkSpr(paintTurretBase(), 9, 17);
  ATLAS.buddy = [0, 1, 2, 3].map(f => mkSpr(paintBuddy(f), 12, 12));
  ATLAS.nade = mkSpr(paintNade(), 3, 5);
  ATLAS.fx.xp = [0, 1].map(f => { const p = new Pnt(7, 9); p.glow = true; ['0001000', '0011100', '0112210', '1122221', '0122210', '0012100', '0001000'].forEach((r, y) => { for (let x = 0; x < 7; x++) if (r[x] !== '0') p.set(x, y + 1, f && r[x] === '2' ? C.WHITE : [0, C.CY1, C.CY, C.CY2][+r[x]]); }); p.glow = false; return mkSpr(p.outline(C.CY0), 3, 8); });
  // railgun weapon (added to the rotation-baked set)
  const p = new Pnt(21, 7), gx = 3, gy = 4;
  p.boxV(1, 2, 19, 2, [C.SL3, C.SL4, C.SL5, C.SL6, C.PALE], 0.95, 0.4);
  p.boxV(0, 4, 8, 2, R.slate); p.rect(9, 4, 7, 1, C.SL2);
  p.glow = true; for (let i = 0; i < 5; i++) p.set(8 + i * 2, 1, i % 2 ? C.CY : C.CY2); p.set(19, 2, C.WHITE); p.set(5, 3, C.BTC); p.glow = false;
  p.set(gx - 1, gy, C.SL2); p.set(gx, gy, C.SL3); p.set(gx - 1, gy + 1, C.SL1); p.set(gx, gy + 1, C.SL2);
  const size = Math.ceil(p.w * 2.2) + 4, pv = p.flipV(), frames = [];
  for (let i = 0; i < NROT; i++) {
    const a = i / NROT * Math.PI * 2, left = Math.cos(a) < -0.01;
    frames.push(mkSpr(rotPnt(left ? pv : p, gx + 0.5, (left ? p.h - 1 - gy : gy) + 0.5, a, size).outline(C.K), size / 2, size / 2));
  }
  ATLAS.weapons.rail = { frames, mz: 20, size };
}
