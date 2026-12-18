'use strict';
// ============================================================================
// Per-country district layouts: each country gets its own ground plan for the
// lower district (y > 168). The node pad, extra node slots, gates and landmark
// spot are shared so balance stays comparable.
// ============================================================================
const inEll = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

function waterPx(x, y, n, g) {
  let t = 0.35 + n * 0.35 + Math.sin(x * 0.35 + y * 0.9) * 0.08;
  if (((x + y * 3) % 23) === 0 && g > 0.5) t = 0.95;
  return Pnt.rampAt([C.K, C.BLU0, C.CY0, C.BLU, C.CY1], t, x, y);
}

// --- extra props -----------------------------------------------------------
function paintFoodCart(v) {
  const p = new Pnt(30, 30), body = v ? [C.SL3, C.SL5, C.SL6, C.PALE] : [C.RD0, C.RD1, C.RD, C.RD2];
  p.rect(2, 2, 26, 3, v ? C.OR2 : C.BTC); for (let i = 2; i < 28; i += 4) p.rect(i, 2, 2, 3, v ? C.RD1 : C.PALE); // awning
  p.rect(4, 5, 1, 10, C.SL4); p.rect(25, 5, 1, 10, C.SL4);
  p.block(3, 15, 24, 3, 9, body, body);
  p.glow = true; p.rect(6, 19, 18, 1, v ? C.OR2 : C.OR3); p.set(9, 13, C.OR2); p.set(15, 12, C.WHITE); p.set(20, 13, C.OR2); p.glow = false;
  for (const wx of [7, 22]) { p.ell(wx, 27, 2.5, 2.5, [C.K, C.SL2, C.SL4], 0.3); }
  return p.outline(C.K);
}
function paintBoat() {
  const p = new Pnt(40, 14);
  for (let i = 0; i < 40; i++) { const h = Math.round(4 - Math.abs(i - 20) / 7); p.rect(i, 8 - h, 1, h + 3, i % 7 === 0 ? C.BR1 : C.BR2); p.set(i, 8 - h, C.OR1); }
  p.rect(14, 2, 12, 5, C.BTC); p.rect(14, 2, 12, 1, C.OR3); p.glow = true; p.set(20, 4, C.OR3); p.glow = false;
  return p.outline(C.K);
}
function paintLantern() { // stone toro
  const p = new Pnt(14, 26);
  p.boxH(4, 20, 6, 5, [C.SL2, C.SL3, C.SL4]); p.rect(2, 18, 10, 2, C.SL4);
  p.boxH(5, 12, 4, 6, [C.SL3, C.SL4, C.SL5]); p.glow = true; p.rect(6, 13, 2, 3, C.OR2); p.glow = false;
  p.rect(1, 9, 12, 3, C.SL5); p.rect(3, 7, 8, 2, C.SL4); p.rect(6, 4, 2, 3, C.SL4);
  return p.outline(C.K);
}
function paintSurf(v) {
  const p = new Pnt(9, 30), col = [[C.CY1, C.CY, C.CY2], [C.OR1, C.BTC, C.OR3], [C.PU0, C.MAG, C.PNK]][v];
  p.ell(4.5, 15, 3.5, 14, col, 0.25); p.line(4, 3, 4, 27, C.WHITE);
  return p.outline(C.K);
}
function bakeLayouts() {
  const A = ATLAS.stage;
  A.cart = [0, 1].map(v => mkSpr(paintFoodCart(v), 15, 29));
  A.boat = mkSpr(paintBoat(), 20, 11);
  A.lantern = mkSpr(paintLantern(), 7, 25);
  A.surf = [0, 1, 2].map(v => mkSpr(paintSurf(v), 4, 29));
}

// --- layouts -----------------------------------------------------------------
const LAYOUTS = {
  // Bangkok: khlong canal with a wooden bridge, night market on terracotta tiles
  th: {
    zone(x, y) {
      if (y >= 516 && y < 540 && x < 250) return (x >= 158 && x < 196) ? 'bridge' : 'water';
      if (x >= 376 && y >= 430 && y < 566) return 'tile';
    },
    floor(z, x, y, n, g) {
      if (z === 'water') return waterPx(x, y, n, g);
      if (z === 'bridge') { const ly = (x - 158) % 6; return ly === 0 ? C.K : Pnt.rampAt([C.BR1, C.BR2, C.OR1], 0.4 + n * 0.4 + (g - 0.5) * 0.2, x, y); }
      if (z === 'tile') { const lx = (x - 376) % 12, ly = (y - 430) % 12; if (lx === 0 || ly === 0) return C.BR1; return Pnt.rampAt([C.BR1, C.BR2, C.OR1, C.RD1], 0.35 + n * 0.35 + (((lx >> 2) + (ly >> 2)) & 1) * 0.15, x, y); }
    },
    puddles: [{ x: 150, y: 230, rx: 22, ry: 8 }, { x: 410, y: 248, rx: 28, ry: 9 }, { x: 300, y: 128, rx: 34, ry: 7 }, { x: 200, y: 420, rx: 26, ry: 9 }, { x: 70, y: 300, rx: 15, ry: 6 }],
    props(W, P, A) {
      W.addProp('water', 15, 540, null, [286, 24], { shoot: false }); W.addProp('water', 223, 540, null, [54, 24], { shoot: false });
      W.addProp('boat', 70, 532, A.boat, null); W.addProp('boat', 226, 530, A.boat, null, { flip: true });
      W.addRoof(152, 172, 80, 34, 30, 'bus');
      W.addRoof(380, 438, 84, 44, 30, 'market'); W.addRoof(476, 438, 84, 44, 30, 'market'); W.addRoof(470, 504, 90, 40, 30, 'market');
      W.addProp('cart', 404, 472, A.cart[0], [24, 8]); W.addProp('cart', 520, 472, A.cart[0], [24, 8], { flip: true }); W.addProp('cart', 500, 538, A.cart[1], [24, 8]);
      W.addProp('dumpster', 486, 214, P.dumpster, [32, 11]); W.addProp('trash', 512, 220, P.trash, null);
      for (const [x, y] of [[392, 306], [60, 470], [76, 470]]) W.addProp('crate', x, y, P.crate, [16, 9]);
      for (const [x, y] of [[248, 132], [338, 128], [80, 210]]) W.addProp('cone', x, y, P.cone, null);
      return [[92, 420, 1], [250, 505, 0], [300, 556, 1]];
    },
  },
  // Tokyo: raked zen gravel under the pagoda, koi pond, stone lanterns, ramen stall
  jp: {
    zone(x, y) {
      if (inEll(x, y, 110, 494, 56, 24)) return inEll(x, y, 110, 494, 50, 20) ? 'water' : 'rim';
      if (x >= 380 && x < 568 && y >= 372 && y < 440) return 'gravel';
      if (x >= 278 && x < 298 && y >= 168 && y < 252) return 'stone';
    },
    floor(z, x, y, n, g) {
      if (z === 'water') return (inEll(x, y, 90, 488, 6, 3) || inEll(x, y, 130, 500, 5, 3)) ? (g > 0.5 ? C.OR2 : C.BTC) : waterPx(x, y, n, g);
      if (z === 'rim') return Pnt.rampAt([C.SL2, C.SL3, C.SL4, C.SL5], 0.3 + n * 0.5 + (g - 0.5) * 0.3, x, y);
      if (z === 'gravel') { const ring = Math.sin(Math.hypot(x - 452, (y - 406) * 1.8) * 0.9); return Pnt.rampAt([C.SL3, C.SL4, C.SL5, C.SL6], 0.35 + ring * 0.2 + (g - 0.5) * 0.35, x, y); }
      if (z === 'stone') { const ly = (y - 168) % 14; return (ly === 0 || x === 278 || x === 297) ? C.K : Pnt.rampAt([C.SL3, C.SL4, C.SL5], 0.4 + n * 0.4, x, y); }
    },
    puddles: [{ x: 150, y: 230, rx: 22, ry: 8 }, { x: 300, y: 128, rx: 34, ry: 7 }, { x: 200, y: 420, rx: 26, ry: 9 }, { x: 520, y: 500, rx: 22, ry: 8 }],
    props(W, P, A) {
      W.addProp('water', 110, 510, null, [96, 30], { shoot: false });
      for (const [x, y] of [[392, 380], [512, 380], [392, 448], [512, 448], [44, 470], [176, 470]]) W.addProp('lantern', x, y, A.lantern, [8, 4], { shoot: false });
      W.addProp('car', 120, 256, P.car, [46, 13]);
      W.addRoof(152, 172, 80, 34, 30, 'bus');
      W.addRoof(400, 490, 96, 44, 30, 'market'); W.addProp('cart', 448, 524, A.cart[1], [24, 8]);
      for (const [x, y] of [[392, 306], [520, 470]]) W.addProp('crate', x, y, P.crate, [16, 9]);
      W.addProp('trash', 462, 222, P.trash, null);
      return [[92, 420, 1], [470, 476, 0], [300, 540, 1]];
    },
  },
  // San Salvador: Bitcoin Beach — sand, surf line, thatch beach shacks
  sv: {
    zone(x, y) {
      const shore = WORLD - 44 + Math.sin(x * 0.05) * 5;
      if (y >= shore) return 'surf';
      if (y >= 470 - Math.sin(x * 0.03) * 8) return 'sand';
    },
    floor(z, x, y, n, g) {
      const shore = WORLD - 44 + Math.sin(x * 0.05) * 5;
      if (z === 'surf') return y < shore + 3 ? C.PALE : waterPx(x, y, n, g);
      if (z === 'sand') { let t = 0.45 + n * 0.35 + (g - 0.5) * 0.3; if (y > shore - 8) t -= 0.25; return Pnt.rampAt([C.BR1, C.BR2, C.OR1, C.OR2], t, x, y); }
    },
    puddles: [{ x: 150, y: 230, rx: 22, ry: 8 }, { x: 410, y: 248, rx: 28, ry: 9 }, { x: 300, y: 128, rx: 34, ry: 7 }, { x: 200, y: 420, rx: 26, ry: 9 }],
    noFence: true,
    after(ctx) { text(ctx, 'BITCOIN BEACH', 340 + OX, 700, C.BR1, 'c'); text(ctx, 'BITCOIN BEACH', 340 + OX, 699, C.OR3, 'c'); },
    props(W, P, A) {
      W.addProp('car', 120, 256, P.car, [46, 13]);
      W.addRoof(372, 438, 96, 44, 32, 'thatch'); W.addRoof(36, 428, 92, 40, 32, 'thatch');
      W.addProp('cart', 420, 476, A.cart[0], [24, 8]);
      for (const [x, y, v] of [[488, 492, 0], [498, 494, 1], [508, 492, 2], [64, 520, 1]]) W.addProp('surf', x, y, A.surf[v], [6, 3], { shoot: false });
      W.addProp('dumpster', 486, 214, P.dumpster, [32, 11]);
      for (const [x, y] of [[392, 306], [150, 480], [168, 480]]) W.addProp('crate', x, y, P.crate, [16, 9]);
      return [[92, 400, 1], [470, 420, 0], [300, 524, 1]];
    },
  },
  // New York: a second avenue crossing the district, steam vents, subway entrance, hot-dog cart
  us: {
    zone(x, y) {
      if (y >= 400 && y < 456) return (y < 404 || y >= 452) ? 'curb' : 'road2';
    },
    floor(z, x, y, n, g) {
      if (z === 'curb') return y === 400 || y === 455 ? C.K : C.SL5;
      if (z === 'road2') {
        let ci = Pnt.rampAt([C.K, C.MID, C.SL1, C.SL2, C.SL3], 0.28 + n * 0.28 + (g - 0.5) * 0.18, x, y);
        if ((y === 428 || y === 430) && md(x, 32) < 18) ci = C.OR2;
        if (((x >= 150 && x < 202) || (x >= 406 && x < 458)) && md(x, 10) < 6) ci = Pnt.rampAt([C.SL4, C.SL5, C.SL6], 0.3 + n * 0.6, x, y);
        for (const [vx, vy] of US_VENTS) if (inEll(x, y, vx, vy, 6, 3)) ci = ((x + y) & 1) ? C.K : C.SL3;
        return ci;
      }
    },
    puddles: [{ x: 150, y: 230, rx: 22, ry: 8 }, { x: 410, y: 248, rx: 28, ry: 9 }, { x: 300, y: 128, rx: 34, ry: 7 }, { x: 520, y: 500, rx: 22, ry: 8 }, { x: 90, y: 520, rx: 20, ry: 7 }],
    tick(dt) { for (const v of US_VENTS) if (Math.random() < dt * 3) FX.smoke(v[0] + OX + rnd(-3, 3), v[1], 2, 1, Math.random() < 0.5 ? C.SL4 : C.SL3); },
    props(W, P, A) {
      W.addProp('car', 250, 436, A.taxi, [46, 13]); W.addProp('car', 520, 446, A.taxi, [46, 13], { flip: true }); W.addProp('car', 60, 446, P.car, [46, 13]);
      W.addRoof(40, 478, 72, 34, 30, 'bus');
      W.addRoof(384, 482, 112, 40, 30, 'market'); W.addProp('cart', 440, 512, A.cart[1], [24, 8]);
      W.addProp('dumpster', 486, 214, P.dumpster, [32, 11]); W.addProp('trash', 512, 220, P.trash, null); W.addProp('trash', 520, 530, P.trash, null);
      for (const [x, y] of [[392, 306], [150, 500], [168, 500]]) W.addProp('crate', x, y, P.crate, [16, 9]);
      for (const [x, y] of [[248, 132], [264, 140], [338, 128]]) W.addProp('cone', x, y, P.cone, null);
      return [[92, 396, 1], [470, 396, 0], [220, 470, 1], [540, 470, 0]];
    },
  },
};
const US_VENTS = [[96, 424], [340, 440], [520, 416]];

// --- outer districts of the bigger map (local coords: x -128..704, y up to WORLD) ---
const OUTER_SPOTS = [[-70, 240], [-90, 430], [-60, 560], [640, 270], [660, 470], [620, 600], [70, 640], [250, 720], [380, 650], [560, 720], [-80, 740], [680, 770], [130, 780], [470, 790]];
const OUTER_LAMPS = [[-100, 300, 1], [650, 340, 0], [150, 620, 0], [430, 700, 1], [620, 690, 1], [-60, 660, 0], [300, 770, 0]];
const OUTER_ROOF = { th: 'market', jp: 'market', sv: 'thatch', us: 'bus' };
function placeOuterDecor(W, P, A) {
  const id = W.stage.id;
  const deco = {
    th: [(x, y) => W.addProp('car', x, y, A.tuktuk, [34, 10]), (x, y) => W.addProp('cart', x, y, A.cart[0], [24, 8]), (x, y) => W.addProp('crate', x, y, P.crate, [16, 9])],
    jp: [(x, y) => W.addProp('tree', x, y, A.sakura, [8, 5]), (x, y) => W.addProp('lantern', x, y, A.lantern, [8, 4], { shoot: false }), (x, y) => W.addProp('vending', x, y, A.vending[x & 1], [14, 6])],
    sv: [(x, y) => W.addProp('tree', x, y, A.palm[0], [6, 4], { anim: A.palm, animRate: 1.2 }), (x, y) => W.addProp('surf', x, y, A.surf[md(x >> 4, 3)], [6, 3], { shoot: false }), (x, y) => W.addProp('cart', x, y, A.cart[0], [24, 8])],
    us: [(x, y) => W.addProp('car', x, y, A.taxi, [46, 13], { flip: x > 300 }), (x, y) => W.addProp('hydrant', x, y, A.hydrant, [6, 4], { shoot: false }), (x, y) => W.addProp('cart', x, y, A.cart[1], [24, 8])],
  }[id] || [];
  OUTER_SPOTS.forEach(([x, y], i) => { if (id === 'th' && y >= 510 && y < 548 && x < 250) return; const f = deco[i % deco.length]; if (f) f(x, y); });
  for (const [x, y] of [[-40, 380], [700 - 40, 520], [330, 610]]) W.addProp('barrier', x, y, P.barrierS, [18, 8], { shoot: false });
  W.addRoof(200, 640, 96, 40, 30, OUTER_ROOF[id] || 'garage');
  W.addRoof(560, 560, 84, 40, 30, id === 'us' ? 'market' : OUTER_ROOF[id] || 'garage');
  return OUTER_LAMPS;
}
