// ============================================================================
// WorldMap — Classic and Hashwar districts, baked floor, facades, props, roofs, flow field
// ============================================================================
const World = {
  floor: null, decal: null, decalX: null, emis: null, props: [], boxes: [], roofs: [], puddles: [], lamps: [], signs: [],
  flow: null, gates: [], node: null, terminal: null,
  PCLAMP: { x0: 12, x1: WORLD - 12, y0: 78, y1: WORLD - 12 },

  stage: null,
  build(stage) {
    this.stage = stage || STAGES[0];
    this.hw = HW.on; this.terrain = Terrain.plan(this.stage.id, this.hw); this.padY = this.terrain.home.y - 318; this._bg = null;
    this.PCLAMP.x1 = WORLD - 12; this.PCLAMP.y1 = WORLD - 12;
    this.layout = LAYOUTS[(HW.on ? 'hw_' : '') + this.stage.id] || null;
    const rng = mulberry32(1337);
    this.puddles = [
      { x: 150, y: 230, rx: 22, ry: 8 }, { x: 410, y: 248, rx: 28, ry: 9 }, { x: 300, y: 128, rx: 34, ry: 7 },
      { x: 90, y: 120, rx: 18, ry: 5 }, { x: 200, y: 420, rx: 26, ry: 9 }, { x: 380, y: 400, rx: 18, ry: 7 },
      { x: 500, y: 330, rx: 20, ry: 7 }, { x: 300, y: 432, rx: 30, ry: 8 }, { x: 70, y: 380, rx: 15, ry: 6 }, { x: 520, y: 500, rx: 22, ry: 8 },
    ];
    if (this.layout && this.layout.puddles) this.puddles = this.layout.puddles;
    this.puddles = this.puddles.map(q => Object.assign({}, q, { x: q.x + OX })).concat(this.stage.id === 'sv' ? [] : [{ x: 50, y: 300, rx: 20, ry: 7 }, { x: 760, y: 380, rx: 26, ry: 8 }, { x: 300, y: 700, rx: 30, ry: 9 }, { x: 560, y: 760, rx: 22, ry: 7 }, { x: 700, y: 640, rx: 18, ry: 6 }]);
    this.puddles = this.puddles.filter(q=>Terrain.clear(this,q.x,q.y,q.rx,q.ry));
    this.bakeFloor(rng);
    if (this.layout && this.layout.after) this.layout.after(this.floor.getContext('2d'));
    District.bake(this.floor.getContext('2d'),this.stage.id);
    RegionArt.bake(this.floor.getContext('2d'),this.terrain);
    paintSlotPlates(this.floor.getContext('2d'));
    this.bakeFacade(rng);
    [this.decal, this.decalX] = mkCanvas(WORLD, WORLD);
    this.placeProps();
    District.casters = this.props.filter(p => p.spr && ['landmark','shrine','tree','lamp','flagpole','torii'].includes(p.type));
    this.buildFlow();
  },

  zoneAt(X, y) { // floor zone by world px (absolute X → district-local x)
    const x = X - OX;
    if (y < 64) return 'facade';
    if (y < 168 && this.stage.id !== 'us') return 'lot';
    if (y < 88) return 'walk';
    if (y < 152) return 'road';
    if (y < 168) return 'walk';
    if (x >= 216 && x < 360 && y >= 252 + this.padY && y < 376 + this.padY) return 'pad';
    const lz = this.layout && this.layout.zone(x, y); if (lz) return lz;
    return 'lot';
  },

  bakeFloor(rng) {
    const [c, ctx] = mkCanvas(WORLD, WORLD), im = ctx.createImageData(WORLD, WORLD), d = im.data;
    const asph = [C.K, C.MID, C.SL1, C.SL2, C.SL3], walk = [C.SL2, C.SL3, C.SL4, C.SL5], pad = [C.MID, C.SL1, C.SL2, C.SL3, C.SL4];
    const put = (x, y, ci) => { const i = (y * WORLD + x) * 4, p = PRGB[ci]; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255; };
    for (let y = 0; y < WORLD; y++) for (let X = 0; X < WORLD; X++) {
      const x = X - OX, z = this.zoneAt(X, y);
      const n = fbm(x / 22, y / 22, 3), g = hash2(x, y, 11);
      let ci = RegionArt.surface(this.terrain,z,x,y,n,g);
      if (ci===undefined && this.layout) ci=this.layout.floor(z,x,y,n,g);
      if (ci !== undefined) { /* country-specific ground */ } else if (z === 'road' || z === 'lot' || z === 'facade') {
        let t = 0.28 + n * 0.28 + (g - 0.5) * 0.18;
        if (z === 'lot') t -= 0.04;
        ci = Pnt.rampAt(asph, t, x, y);
        if (g > 0.985) ci = C.SL4; // aggregate glints
        if (z === 'road' && y >= 119 && y <= 120 && md(x, 32) < 16) ci = (g > 0.25) ? C.OR1 : C.BR2;  // faded centre line
        if (z === 'road' && x >= 252 && x < 324 && y >= 94 && y < 146 && md(x, 12) < 7) ci = Pnt.rampAt([C.SL4, C.SL5, C.SL6], 0.3 + n * 0.6, x, y); // crosswalk
        if (z === 'lot' && y > 400 && y < 404 && md(x, 64) < 2 && x > 40) ci = C.SL4; // parking ticks
        if (z === 'lot' && md(x, 64) === 0 && y > 404 && y < 440) ci = (g > 0.3) ? C.SL4 : C.SL2;
      } else if (z === 'walk') {
        const lx = md(x, 24), ly = (y - 64) % 12;
        let t = 0.45 + n * 0.3 + (g - 0.5) * 0.12; if (lx === 0 || ly === 0) t = 0.05; if (lx === 1 || ly === 1) t += 0.15;
        ci = Pnt.rampAt(walk, t, x, y);
        if (y === 87 || y === 152) ci = C.SL6; if (y === 88 || y === 153) ci = C.K; // curbs
      } else { // node pad — steel plates + grating
        const lx = (x - 216) % 32, ly = (y - 252 - this.padY) % 31;
        let t = 0.4 + n * 0.25 + (g - 0.5) * 0.1;
        if (lx === 0 || ly === 0) t = 0.02; if (lx === 1 || ly === 1) t = 0.8;
        if ((lx === 4 || lx === 27) && (ly === 4 || ly === 26)) t = 1;
        ci = Pnt.rampAt(pad, t, x, y);
        const gx = x - 216, gy = y - 252 - this.padY;
        if (gx < 3 || gx > 140 || gy < 3 || gy > 120) ci = (((gx + gy) >> 2) & 1) ? C.BTC : C.K; // hazard edge
      }
      put(X, y, ci);
    }
    ctx.putImageData(im, 0, 0);
    // Asphalt wear belongs on the city streets.
    const urban=this.stage.id==='us';
    for (let k = 0; k < (urban?70:0); k++) {
      let x = rng() * WORLD, y = 70 + rng() * (WORLD - 70), a = rng() * 6.28;
      const len = 10 + rng() * 40;
      for (let i = 0; i < len; i++) {
        a += (rng() - 0.5) * 0.9; x += Math.cos(a); y += Math.sin(a);
        { const zz = this.zoneAt(x, y); if (zz !== 'lot' && zz !== 'road' && zz !== 'facade' && zz !== 'walk') break; }
        ctx.fillStyle = PAL[C.K]; ctx.fillRect(x | 0, y | 0, 1, 1);
        if (rng() < 0.35) { ctx.fillStyle = PAL[rng() < 0.3 ? C.GR0 : C.SL3]; ctx.fillRect((x | 0) + 1, (y | 0) + 1, 1, 1); }
        if (rng() < 0.05) { const b = a + (rng() > 0.5 ? 1 : -1); for (let j = 0; j < 6; j++) { ctx.fillStyle = PAL[C.K]; ctx.fillRect((x + Math.cos(b) * j) | 0, (y + Math.sin(b) * j) | 0, 1, 1); } }
      }
    }
    // oil stains
    for (let k = 0; k < (urban?16:0); k++) {
      const ox = rng() * WORLD, oy = 180 + rng() * 380, r = 5 + rng() * 9;
      if (this.zoneAt(ox, oy) === 'pad') continue;
      for (let y = -r; y < r; y++) for (let x = -r * 1.6; x < r * 1.6; x++) {
        const dd = (x * x) / (r * r * 2.5) + (y * y) / (r * r);
        if (dd < 1 && bayer(ox + x, oy + y) > dd * 0.9) { ctx.fillStyle = PAL[dd < 0.3 && hash2(x, y, k) > 0.8 ? C.PU0 : C.K]; ctx.fillRect((ox + x) | 0, (oy + y) | 0, 1, 1); }
      }
    }
    // manholes + drains
    if(urban) for (const [mx, my] of [[120, 120], [460, 126], [160, 520], [520, 260]]) {
      for (let y = -6; y <= 6; y++) for (let x = -8; x <= 8; x++) {
        const dd = (x * x) / 64 + (y * y) / 36; if (dd > 1) continue;
        ctx.fillStyle = PAL[dd > 0.75 ? C.K : ((x + y) & 3) === 0 ? C.SL3 : (y < 0 ? C.SL2 : C.MID)]; ctx.fillRect(OX + mx + x, my + y, 1, 1);
      }
    }
    // puddles: dark glossy water with sheen edges
    for (const p of this.puddles) {
      for (let y = -p.ry; y <= p.ry; y++) for (let x = -p.rx; x <= p.rx; x++) {
        const wob = Math.sin((x + p.x) * 0.3) * 0.08 + Math.sin((y + p.y) * 0.7) * 0.06;
        const dd = (x * x) / (p.rx * p.rx) + (y * y) / (p.ry * p.ry) + wob; if (dd > 1) continue;
        let ci = dd > 0.82 ? C.SL3 : Pnt.rampAt([C.MID, C.SL1, C.SL2], 0.25 + (1 - dd) * 0.35 - (y / p.ry) * 0.2, x + p.x, y + p.y);
        if (dd > 0.82 && y < 0) ci = C.SL5;
        ctx.fillStyle = PAL[ci]; ctx.fillRect(p.x + x, p.y + y, 1, 1);
      }
    }
    this.floor = c;
  },

  bakeFacade(rng) {
    const H = 64, p = new Pnt(WORLD, H);
    let x = 0; const segs = [];
    while (x < WORLD) { let w = [80, 96, 112, 64][Math.floor(rng() * 4)]; if (x < 272 + OX && x + w > 272 + OX) w = 272 + OX - x; if (x >= 272 + OX && x < 304 + OX) w = 32; segs.push([x, w]); x += w; }
    const wallRamps = [[C.MID, C.SL1, C.SL2, C.SL3], [C.K, C.MID, C.PU0, C.SL1], [C.BR1, C.MID, C.SL1, C.SL2], [C.MID, C.SL1, C.CY0, C.SL2]];
    segs.forEach(([sx, w], si) => {
      if (sx === 272) { // alley: dark depth, steam pipes
        for (let y = 0; y < H; y++) for (let i = 0; i < w; i++) p.set(sx + i, y, Pnt.rampAt([C.K, C.K, C.MID, C.SL1], y / H * 0.9 + (i === 0 || i === w - 1 ? 0.3 : 0), sx + i, y));
        p.line(sx + 4, 10, sx + 4, 60, C.SL2); p.line(sx + 27, 4, sx + 27, 60, C.SL2);
        p.glow = true; p.set(sx + 16, 8, C.RD); p.glow = false;
        return;
      }
      const ramp = wallRamps[si % wallRamps.length];
      for (let y = 0; y < H; y++) for (let i = 0; i < w; i++) {
        const brick = ((y % 4) === 0) || (((i + (Math.floor(y / 4) % 2) * 4) % 8) === 0);
        let t = 0.45 + fbm((sx + i) / 18, y / 18, si) * 0.35 - (brick ? 0.25 : 0) - (i < 2 ? -0.2 : 0) - (i > w - 3 ? 0.3 : 0);
        p.set(sx + i, y, Pnt.rampAt(ramp, t, sx + i, y));
      }
      // upper windows
      for (let wx = sx + 6; wx < sx + w - 12; wx += 16) {
        for (let wy = 4; wy < 30; wy += 14) {
          const lit = rng(), col = lit > 0.55 ? (lit > 0.85 ? C.CY1 : lit > 0.7 ? C.OR1 : C.BR2) : -1;
          p.rect(wx - 1, wy - 1, 10, 9, C.K);
          for (let yy = 0; yy < 7; yy++) for (let xx = 0; xx < 8; xx++) {
            if (col < 0) p.set(wx + xx, wy + yy, (xx + yy) % 5 === 0 ? C.SL2 : C.MID);
            else { p.glow = true; p.set(wx + xx, wy + yy, yy < 2 && rng() > 0.4 ? (col === C.CY1 ? C.CY : C.BTC) : col); p.glow = false; }
          }
          p.line(wx + 4, wy, wx + 4, wy + 6, C.K);
          p.rect(wx - 1, wy + 8, 10, 1, C.SL4);
        }
      }
      // AC units
      if (rng() > 0.4) { const ax = sx + 8 + Math.floor(rng() * (w - 24)); p.block(ax, 18, 10, 2, 6, R.metal, R.slate); p.line(ax + 1, 23, ax + 8, 23, C.K); }
      // shopfront at street level
      const sw = w - 16, sxx = sx + 8;
      p.rect(sxx - 1, 40, sw + 2, 24, C.K);
      for (let yy = 0; yy < 22; yy++) for (let xx = 0; xx < sw; xx++) p.set(sxx + xx, 41 + yy, Pnt.rampAt([C.K, C.MID, C.SL1], 0.6 - yy / 30 + (hash2(xx, yy, si) - 0.5) * 0.3, sxx + xx, 41 + yy));
      // roller shutter half-down
      for (let yy = 41; yy < 41 + 8 + (si % 3) * 3; yy++) for (let xx = 0; xx < sw; xx++) p.set(sxx + xx, yy, yy % 2 ? C.SL3 : C.SL4);
      // awning stripe
      for (let xx = -2; xx < sw + 2; xx++) { p.set(sxx + xx, 38, C.SL5); p.set(sxx + xx, 39, ((xx >> 2) & 1) ? C.RD1 : C.SL2); }
    });
    // national flags on parapet poles
    for (const fx of [22, 124, 246, 314, 452, 556].map(v => v + OX - 128)) { p.line(fx, 1, fx, 16, C.SL5); p.set(fx, 0, C.OR2); paintFlag(p, fx + 1, 2, this.stage.flag, 11, 7, fx * 0.1); }
    // facade base shadow
    for (let i = 0; i < WORLD; i++) { p.set(i, H - 1, C.K); if (hash2(i, 1, 2) > 0.5) p.set(i, H - 2, C.MID); }
    const [fc, fx] = mkCanvas(WORLD, H); fx.drawImage(p.toCanvas(), 0, 0);
    this.facade = fc;
    // emissive layer: lit windows + neon signs
    const [ec, ex] = mkCanvas(WORLD, H + 8); ex.drawImage(p.toCanvas(true), 0, 0);
    this.signs = [];
    const sign = (s, x, y, col, frame) => {
      const w = textW(s) + 6; ex.fillStyle = PAL[C.K]; ex.fillRect(x - 3, y - 3, w, 13);
      ex.fillStyle = PAL[frame]; ex.fillRect(x - 3, y - 3, w, 1); ex.fillRect(x - 3, y + 9, w, 1); ex.fillRect(x - 3, y - 3, 1, 13); ex.fillRect(x - 4 + w, y - 3, 1, 13);
      text(ex, s, x, y, col, 'l', 1, -1);
      this.signs.push({ x: x + w / 2, y: y + 4, col, flick: Math.random() });
    };
    const SG = this.stage.signs, SX0 = [40, 150, 336, 420, 494];
    SG.forEach(([s, col, fr], i) => sign(s, OX - 128 + SX0[i] - (i === 4 ? Math.max(0, textW(s) - 40) : 0), 27, col, fr));
    this.facadeE = ec;
  },

  addProp(type, x, y, spr, box, opts = {}) {
    if (!opts.abs) x += OX;
    if (this.scattering && !['rig','shrine','landmark','post','fence','boat'].includes(type) &&
        !Terrain.clear(this,x,y,box ? box[0]/2+3 : 6,box ? box[1]+3 : 5)) return null;
    const pr = Object.assign({ type, x, y, spr, box, flip: false, shoot: true }, opts);
    if (box) { pr.bx = x - box[0] / 2; pr.by = y - box[1]; pr.bw = box[0]; pr.bh = box[1]; this.boxes.push(pr); }
    this.props.push(pr); return pr;
  },

  placeProps() {
    const P = ATLAS.props;
    this.props = []; this.boxes = []; this.lamps = []; this.roofs = [];
    // the Bitcoin Node + racks + terminal
    const dy = this.padY;
    this.node = this.addProp('node', 288, 318 + dy, P.node, [38, 10], { friendly: true, nodeIdx: 0 });
    this.nodeProps = [this.node];
    nodeSlots().slice(1).forEach((sl, i) => this.nodeProps.push(this.addProp('node', sl.x, sl.y, P.node, [38, 10], { friendly: true, nodeIdx: i + 1, off: true })));
    const st = this.stage;
    this.addProp('rack', 246, 300 + dy, P.rack[0], [10, 4], { anim: P.rack, friendly: true });
    this.addProp('rack', 330, 300 + dy, P.rack[1], [10, 4], { anim: P.rack, friendly: true });
    this.addProp('rack', 246, 346 + dy, P.rack[1], [10, 4], { anim: P.rack, friendly: true });
    this.terminal = this.addProp('terminal', 330, 348 + dy, P.terminal, [8, 4], { friendly: true });
    // pad barriers / sandbags (gaps at the 4 sides)
    for (const [x, y] of [[238, 268], [338, 268], [238, 386], [338, 386]]) this.addProp('barrier', x, y + dy, P.barrier, [32, 8], { shoot: false });
    for (const [x, y] of [[206, 290], [206, 356], [372, 290], [372, 356]]) this.addProp('sandbags', x, y + dy, P.sandbags, [24, 8], { shoot: false });
    // country-specific district (street props, lower lamps, shelters)
    Terrain.install(this); this.scattering = true;
    const lamp = (x, y, cy) => { const pr = this.addProp('lamp', x, y, cy ? P.lampC : P.lampO, [6, 4]); if (!pr) return; pr.light = { x: pr.x + 14, y: y, col: cy ? 'cy' : 'or', ph: Math.random() * 10, head: { x: pr.x + 9, y: y - 52 } }; this.lamps.push(pr); };
    lamp(48, 162, 0); if (st.id!=='jp') lamp(204, 162, 1); lamp(392, 162, 0); lamp(540, 162, 1); lamp(28, 260, 0);
    for (const [x, y] of [[100, 330], [470, 360]]) this.addProp('barrier', x, y, P.barrierS, [18, 8], { shoot: false });
    const lows = this.layout.props(this, P, ATLAS.stage);
    for (const [x, y, c] of lows) lamp(x, y, c);
    for (const [x, y, c] of (HW.on ? HW.decor(this, P, ATLAS.stage) : placeOuterDecor(this, P, ATLAS.stage))) lamp(x, y, c);
    if (!this.layout.noFence) for (let x=0;x<WORLD;x+=32) {
      if (this.gates.some(g=>g.sy>WORLD && Math.abs(g.sx-x)<32)) continue;
      this.addProp('fence', x, WORLD - 2, P.fenceS, null, { abs:true });
    }
    placeStageProps(this, st);
    this.scattering = false;
  },

  addRoof(x, y, w, h, H, style) {
    x += OX;
    if (!Terrain.clear(this,x+w/2,y+(h-H)/2,w/2,(h+H)/2)) return;
    const P = ATLAS.props, p = new Pnt(w, h + 6);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const sh = 0.75 - Math.floor(j / h * 3) / 3 * 0.35;
      let ci;
      if (style === 'market') { // striped awning: flat bands, crisp seams
        const stripe = ((i >> 3) & 1), m = i % 8, band = j < h * 0.35 ? 2 : j < h * 0.75 ? 1 : 0;
        ci = stripe ? [C.RD0, C.RD0, C.RD1][band] : [C.K, C.MID, C.MID][band];
        if (m === 0) ci = C.K; if (m === 1 && j % 3 === 0) ci = stripe ? C.RD1 : C.SL1;
      } else if (style === 'bus') { // smoked glass canopy with frame
        const fr = i < 2 || i > w - 3 || j < 2 || (i % 20) === 0;
        ci = fr ? (j < 1 ? C.SL6 : C.SL4) : Pnt.rampAt([C.CY0, C.SL2, C.SL3, C.CY1], sh * 0.8 + (((i + j * 2) % 24) < 3 ? 0.45 : 0), i, j);
      } else if (style === 'thatch') { // palm-leaf thatch
        const m = (i + (j >> 2)) % 5; ci = Pnt.rampAt([C.BR1, C.BR2, C.OR1, C.OR2], sh + (m === 0 ? -0.3 : m === 2 ? 0.15 : 0) + (hash2(i, j, 5) - 0.5) * 0.25, i, j);
        if (j % 9 === 8 && hash2(i, j, 3) > 0.3) ci = C.BR1;
      } else { // corrugated garage tin with rust
        const m = i % 4; ci = Pnt.rampAt([C.MID, C.SL1, C.SL2, C.SL3, C.SL4], sh + (m === 0 ? -0.35 : m === 1 ? 0.2 : m === 2 ? 0.05 : -0.1), i, j);
        const rust = fbm(i / 7, j / 7, 9); if (rust > 0.66) ci = m === 1 ? C.BR2 : m === 0 ? C.K : C.BR1;
        if (j % 26 === 25) ci = C.K;
      }
      p.set(i, j, ci);
    }
    p.boxV(0, h, w, 5, [C.K, C.MID, C.SL2, C.SL3], 0.8, 0.1);
    p.glow = true; for (let i = 2; i < w - 2; i++) if (style !== 'garage' || i % 6 < 4) p.set(i, h + 2, style === 'market' ? C.MAG : style === 'bus' ? C.CY : style === 'thatch' ? C.OR3 : C.BTC); p.glow = false;
    if (style === 'bus') { p.rect(Math.floor(w / 2) - 12, 6, 24, 9, C.K); }
    p.outline(C.K);
    const roof = { x, y, w, h, H, spr: mkSpr(p, 0, 0), alpha: 1, style };
    if (style === 'bus') { // ad panel text baked into roof top
      const x2 = roof.spr.c.getContext('2d'); text(x2, 'BUS', Math.floor(w / 2) - 9, 7, C.CY2, 'l', 1, -1);
    }
    this.roofs.push(roof);
    for (const [px, py] of [[x + 3, y + 2], [x + w - 3, y + 2], [x + 3, y + h], [x + w - 3, y + h]]) this.addProp('post', px, py, P.post, [4, 3], { shoot: false, abs: true });
  },

  // ---- collision helpers (foot-level AABBs)
  boxGridFor(x0, y0, x1, y1) {
    if (!this._bg || this._bgN !== this.boxes.length) { // static spatial index of foot boxes, 32px cells
      this._bg = new Map(); this._bgN = this.boxes.length;
      for (const b of this.boxes) for (let gx = Math.floor(b.bx / 32); gx <= Math.floor((b.bx + b.bw) / 32); gx++) for (let gy = Math.floor(b.by / 32); gy <= Math.floor((b.by + b.bh) / 32); gy++) { const k = gx * 4096 + gy; let c = this._bg.get(k); if (!c) this._bg.set(k, c = []); c.push(b); }
    }
    const out = this._bgOut || (this._bgOut = []); out.length = 0; const seen = this._bgSeen || (this._bgSeen = new Set()); seen.clear();
    for (let gx = Math.floor(x0 / 32); gx <= Math.floor(x1 / 32); gx++) for (let gy = Math.floor(y0 / 32); gy <= Math.floor(y1 / 32); gy++) { const c = this._bg.get(gx * 4096 + gy); if (c) for (const b of c) if (!seen.has(b)) { seen.add(b); out.push(b); } }
    return out;
  },
  collideCircle(e, r) {
    for (const b of this.boxGridFor(e.x - r, e.y - r, e.x + r, e.y + r)) {
      if (b.off) continue;
      const cx = clamp(e.x, b.bx, b.bx + b.bw), cy = clamp(e.y, b.by, b.by + b.bh);
      const dx = e.x - cx, dy = e.y - cy, d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        if (d2 > 0.0001) { const d = Math.sqrt(d2), push = r - d; e.x += dx / d * push; e.y += dy / d * push; }
        else { // centre inside box: push out along shortest axis
          const l = e.x - b.bx, rr = b.bx + b.bw - e.x, t = e.y - b.by, bb = b.by + b.bh - e.y, m = Math.min(l, rr, t, bb);
          if (m === l) e.x = b.bx - r; else if (m === rr) e.x = b.bx + b.bw + r; else if (m === t) e.y = b.by - r; else e.y = b.by + b.bh + r;
        }
      }
    }
  },
  pointBlocked(x, y) {
    for (const b of this.boxGridFor(x,y,x,y+2)) if (b.shoot && !b.off && x >= b.bx && x <= b.bx + b.bw && y >= b.by - 2 && y <= b.by + b.bh) return b;
    return null;
  },
  boxDist(b, x, y) { const cx = clamp(x, b.bx, b.bx + b.bw), cy = clamp(y, b.by, b.by + b.bh); return Math.hypot(x - cx, y - cy); },
  // nearest ALIVE node state (G.nodes entry) to a world point
  nearNode(x, y) {
    if (!G.nodes) return null;
    let best = null, bd = 1e9;
    for (const n of G.nodes) { if (n.state !== 'alive') continue; const d = this.boxDist(n.pr, x, y); if (d < bd) { bd = d; best = n; } }
    return best;
  },
  distToNode(x, y) {
    if (!G.nodes) return this.boxDist(this.node, x, y);
    const n = this.nearNode(x, y); return n ? this.boxDist(n.pr, x, y) : 1e9;
  },

  // ---- BFS flow field toward the node
  buildFlow() {
    const N = MAP, blocked = new Uint8Array(N * N), dist = new Int32Array(N * N).fill(1e9);
    // Rasterise each box once. Extra clearance at street furniture keeps heavy walkers
    // out of slits between props and banks. Aligned terrain already occupies whole cells.
    blocked.fill(1,0,4*N);
    for (const b of this.boxes) {
      if (b.type==='node' || b.off) continue;
      const gap=b.type==='terrain'?0:12;
      const x0=Math.max(0,Math.floor((b.bx-gap-8)/TS)+1), x1=Math.min(N,Math.ceil((b.bx+b.bw+gap-8)/TS));
      const y0=Math.max(0,Math.floor((b.by-gap-8)/TS)+1), y1=Math.min(N,Math.ceil((b.by+b.bh+gap-8)/TS));
      if (x1>x0) for(let y=y0;y<y1;y++) blocked.fill(1,y*N+x0,y*N+x1);
    }
    const q = [];
    for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) {
      if (blocked[ty * N + tx]) continue;
      if (this.distToNode(tx * TS + 8, ty * TS + 8) < 14) { dist[ty * N + tx] = 0; q.push(ty * N + tx); }
    }
    for (let qi = 0; qi < q.length; qi++) {
      const i = q[qi], tx = i % N, ty = (i / N) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = tx + dx, ny = ty + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const j = ny * N + nx; if (blocked[j] || dist[j] <= dist[i] + 1) continue;
        dist[j] = dist[i] + 1; q.push(j);
      }
    }
    this.flow = dist; this.blocked = blocked; this.followTile = -1;
  },
  // Use the same downhill steering for ground attacks, raids and visitors.
  flowDir(x,y,field=this.flow,target=null) {
    const N=MAP, tx=clamp(x>>4,0,N-1), ty=clamp(y>>4,0,N-1);
    const here=field[ty*N+tx];
    let best=here, bx=0, by=0;
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
      const nx=tx+dx, ny=ty+dy;
      if(nx<0 || ny<0 || nx>=N || ny>=N) continue;
      if(dx && dy && (this.blocked[ty*N+nx] || this.blocked[ny*N+tx])) continue;
      const v=field[ny*N+nx];
      if(v<best) { best=v; bx=dx; by=dy; }
    }
    let vx=(tx+bx)*TS+8-x, vy=(ty+by)*TS+8-y;
    if(!bx && !by) {
      const o=target || this.nearNode(x,y) || this.node;
      vx=o.x-x; vy=o.y-y-(target?0:7);
    }
    const d=Math.sqrt(vx*vx+vy*vy)||1;
    return [vx/d,vy/d];
  },
  // Do not lure walkers into the opposite bank. No ray test outside short chase range.
  crosses(x,y,u,v) {
    const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))/7);
    for(let i=1;i<=n;i++) if(this.terrain.solid(x+(u-x)*i/n,y+(v-y)*i/n)) return true;
    return false;
  },
  // Only active helpers need a route back to the operator. Reuse a single typed queue
  // and field until the operator changes tile. Flying repair drones ignore terrain.
  guide(o,tx,ty) {
    const p=G.player;
    if (!this.crosses(o.x,o.y,tx,ty)) return [tx,ty];
    const N=MAP, goal=(p.y>>4)*N+(p.x>>4);
    if (this.followTile!==goal) {
      this.followTile=goal;
      if (!this.follow || this.follow.length!==N*N) {
        this.follow=new Int32Array(N*N); this.frontier=new Uint16Array(N*N);
      }
      const f=this.follow, q=this.frontier;
      f.fill(1e9); f[goal]=0; q[0]=goal;
      let count=1;
      for(let i=0;i<count;i++) {
        const a=q[i], x=a%N;
        for(let j=0;j<4;j++) {
          const b=a+(j===0?-N:j===1?N:j===2?-1:1);
          if(b<0 || b>=f.length || j===2 && !x || j===3 && x===N-1 || this.blocked[b] || f[b]!==1e9) continue;
          f[b]=f[a]+1; q[count++]=b;
        }
      }
    }
    const [dx,dy]=this.flowDir(o.x,o.y,this.follow,p);
    return [o.x+dx*20,o.y+dy*20];
  },

  // ---- persistent decals
  stamp(type, x, y, a = 0) {
    const g = this.decalX; x = Math.round(x); y = Math.round(y);
    if (type === 'scorch' || type === 'crater') {
      const r = type === 'crater' ? 16 : 9;
      for (let j = -r; j <= r; j++) for (let i = -r * 1.4; i <= r * 1.4; i++) {
        const dd = (i * i) / (r * r * 1.96) + (j * j) / (r * r * 0.5); if (dd > 1) continue;
        if (bayer(x + i, y + j) * 1.1 < 1 - dd) { g.fillStyle = PAL[dd < 0.2 && type === 'crater' ? C.BR1 : C.K]; g.globalAlpha = 0.55 + (1 - dd) * 0.4; g.fillRect(x + i, y + j, 1, 1); }
      }
      g.globalAlpha = 1;
      if (type === 'crater') for (let k = 0; k < 10; k++) { const aa = k / 10 * 6.28; g.fillStyle = PAL[C.SL3]; g.fillRect(Math.round(x + Math.cos(aa) * r * 1.3), Math.round(y + Math.sin(aa) * r * 0.65), 2, 1); }
    } else if (type === 'ecto') {
      const elite = a;
      for (let k = 0; k < 18; k++) { const r = Math.random() * 7, aa = Math.random() * 6.28; g.fillStyle = PAL[elite ? pick([C.PU0, C.PU1]) : pick([C.GR0, C.GR1])]; g.fillRect(Math.round(x + Math.cos(aa) * r * 1.4), Math.round(y + Math.sin(aa) * r * 0.6), 1 + (Math.random() > 0.6), 1); }
    } else if (type === 'oil') {
      for (let k = 0; k < 10; k++) { g.fillStyle = PAL[pick([C.K, C.PU0])]; g.fillRect(Math.round(x + rnd(-5, 5)), Math.round(y + rnd(-2, 2)), 2, 1); }
    } else if (type === 'spr') { // a resting sprite (casing/debris)
      g.drawImage(a.c, x - a.ox, y - a.oy);
    } else if (type === 'px') {
      g.fillStyle = PAL[a]; g.fillRect(x, y, 1, 1);
    }
  },
};
