// ============================================================================
// PixelAtlas — procedural pixel-art painter + baked sprite atlas
// Every sprite is painted per-pixel from palette ramps (dithered shading,
// auto-outline, separate emissive mask) — no primitives are drawn at runtime.
// ============================================================================
class Pnt {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Int16Array(w * h).fill(-1); this.e = new Uint8Array(w * h); this.glow = false; }
  set(x, y, c, g = this.glow) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || c < 0) return;
    const i = y * this.w + x; this.d[i] = c; this.e[i] = g ? 1 : 0;
  }
  get(x, y) { x = Math.floor(x); y = Math.floor(y); return (x < 0 || y < 0 || x >= this.w || y >= this.h) ? -1 : this.d[y * this.w + x]; }
  clear(x, y) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.d[y * this.w + x] = -1; this.e[y * this.w + x] = 0; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  // dithered ramp lookup
  static rampAt(ramp, t, x, y) {
    const v = clamp(t, 0, 1) * (ramp.length - 1); let b = Math.floor(v);
    if (v - b > bayer(x, y)) b++;
    return ramp[Math.min(b, ramp.length - 1)];
  }
  // spherical-shaded ellipse, light from upper-left-front
  ell(cx, cy, rx, ry, ramp, amb = 0.1, lx = -0.5, ly = -0.6) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny;
        if (d > 1) continue;
        const nz = Math.sqrt(1 - d), l = clamp(lx * nx + ly * ny + 0.62 * nz, 0, 1);
        this.set(x, y, Pnt.rampAt(ramp, amb + (1 - amb) * l, x, y));
      }
  }
  // vertical cylinder-ish box shading (left lit, right dark)
  boxH(x, y, w, h, ramp, top = 0.1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = w <= 1 ? 0.5 : i / (w - 1);
      const t = 0.85 - u * 0.7 + (j < 1 ? top : 0) - j / h * 0.15;
      this.set(x + i, y + j, Pnt.rampAt(ramp, t, x + i, y + j));
    }
  }
  // vertical gradient box (top lit)
  boxV(x, y, w, h, ramp, t0 = 0.9, t1 = 0.2) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const t = h <= 1 ? t0 : lerp(t0, t1, j / (h - 1));
      this.set(x + i, y + j, Pnt.rampAt(ramp, t, x + i, y + j));
    }
  }
  // oblique 3/4 block: top face (depth px) + front face (hf px)
  block(x, y, w, depth, hf, rampTop, rampFront) {
    this.boxV(x, y, w, depth, rampTop, 0.95, 0.65);
    this.boxV(x, y + depth, w, hf, rampFront, 0.7, 0.15);
    for (let i = 0; i < w; i++) this.set(x + i, y + depth, rampTop[rampTop.length - 1]); // rim highlight
  }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy;
    for (; ;) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  }
  thick(x0, y0, x1, y1, c, c2 = c) { this.line(x0, y0, x1, y1, c); this.line(x0 + 1, y0, x1 + 1, y1, c2); }
  outline(c = 0, diag = false) {
    const src = this.d.slice(), w = this.w, h = this.h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (src[y * w + x] >= 0) continue;
      const n = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && src[yy * w + xx] >= 0;
      if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1) || (diag && (n(x - 1, y - 1) || n(x + 1, y - 1) || n(x - 1, y + 1) || n(x + 1, y + 1))))
        { this.d[y * w + x] = c; this.e[y * w + x] = 0; }
    }
    return this;
  }
  // replace colours (for palette-swapped variants)
  swap(map) { for (let i = 0; i < this.d.length; i++) if (map[this.d[i]] !== undefined) this.d[i] = map[this.d[i]]; return this; }
  clone() { const p = new Pnt(this.w, this.h); p.d.set(this.d); p.e.set(this.e); return p; }
  flipH() { const p = new Pnt(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x, j = y * this.w + (this.w - 1 - x); p.d[j] = this.d[i]; p.e[j] = this.e[i]; } return p; }
  flipV() { const p = new Pnt(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x, j = (this.h - 1 - y) * this.w + x; p.d[j] = this.d[i]; p.e[j] = this.e[i]; } return p; }
  toCanvas(emissive = false) {
    const [c, x] = mkCanvas(this.w, this.h); const im = x.createImageData(this.w, this.h); let any = false;
    for (let i = 0; i < this.d.length; i++) {
      const v = this.d[i]; if (v < 0) continue; if (emissive && !this.e[i]) continue;
      const p = PRGB[v]; im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; any = true;
    }
    x.putImageData(im, 0, 0); return emissive && !any ? null : c;
  }
}

// Sprite = canvas + flipped + emissive + white silhouette, anchored at feet
function mkSpr(p, ox, oy) {
  const f = p.flipH();
  return {
    w: p.w, h: p.h, ox, oy,
    c: p.toCanvas(), f: f.toCanvas(), e: p.toCanvas(true), ef: f.toCanvas(true),
    // Most props never flash. Bake silhouettes only on first use.
    get wc() { return spriteMask(this, 'wc', this.c, C.WHITE); },
    get wf() { return spriteMask(this, 'wf', this.f, C.WHITE); },
    get xc() { return spriteMask(this, 'xc', this.c, C.CY); },
    get xf() { return spriteMask(this, 'xf', this.f, C.CY); },
  };
}
function spriteMask(sprite, key, src, col) {
  const [canvas, ctx] = mkCanvas(sprite.w, sprite.h);
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = PAL[col]; ctx.fillRect(0, 0, sprite.w, sprite.h);
  Object.defineProperty(sprite, key, { value: canvas, enumerable: true });
  return canvas;
}
// draw sprite at foot position (integer snapped). mode: 0 normal, 1 white flash
function drawSpr(ctx, s, x, y, flip = false, white = false) {
  const img = white ? (flip ? s.wf : s.wc) : (flip ? s.f : s.c);
  ctx.drawImage(img, Math.round(x) - (flip ? s.w - s.ox : s.ox), Math.round(y) - s.oy);
}
function drawSprE(ctx, s, x, y, flip = false) {
  const img = flip ? s.ef : s.e; if (!img) return;
  ctx.drawImage(img, Math.round(x) - (flip ? s.w - s.ox : s.ox), Math.round(y) - s.oy);
}

// Rotate a painter by angle about pivot (nearest-neighbour, 2x2 supersample) — stays on pixel grid
function rotPnt(src, px, py, a, size) {
  const p = new Pnt(size, size), c = size / 2, ca = Math.cos(-a), sa = Math.sin(-a);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const counts = {}; let best = -1, bc = 0, em = 0;
    for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) {
      const dx = x + 0.25 + sx * 0.5 - c, dy = y + 0.25 + sy * 0.5 - c;
      const ux = Math.floor(px + dx * ca - dy * sa), uy = Math.floor(py + dx * sa + dy * ca);
      const v = src.get(ux, uy); if (v < 0) continue;
      counts[v] = (counts[v] || 0) + 1; if (counts[v] > bc) { bc = counts[v]; best = v; em = src.e[uy * src.w + ux]; }
    }
    if (best >= 0 && bc >= 2) p.set(x, y, best, em);
  }
  return p;
}

// Ramps
const R = {
  slate: [C.MID, C.SL1, C.SL2, C.SL3], slateL: [C.SL2, C.SL3, C.SL4, C.SL5], metal: [C.SL3, C.SL4, C.SL5, C.SL6, C.PALE],
  dark: [C.K, C.MID, C.SL1, C.SL2], concrete: [C.SL4, C.SL5, C.SL6, C.SL6, C.PALE], btc: [C.OR1, C.BTC, C.OR2, C.OR3],
  rust: [C.BR1, C.BR2, C.OR1], cyan: [C.CY0, C.CY1, C.CY, C.CY2], red: [C.RD0, C.RD1, C.RD, C.RD2],
  fiat: [C.GR0, C.GR1, C.GR, C.GR2], glitch: [C.PU0, C.PU1, C.MAG], wood: [C.BR1, C.BR2, C.OR1, C.BTC],
};

const ATLAS = {};

// ----------------------------------------------------------------------------
// PLAYER — layered modular character (legs + torso/jacket + head/helmet)
// dirs: 0 down(front) 1 up(back) 2 side(right; flipped for left)
// ----------------------------------------------------------------------------
function paintPlayer(dir, frame, running, helmet, armor, style = Outfit.saved) {
  const W = 22, H = 28, cx = 11, foot = 25, p = new Pnt(W, H);
  const bob = running ? (frame % 3 === 1 ? -1 : 0) : (frame >= 2 ? 1 : 0);
  const hip = foot - 8, tTop = hip - 8 + bob, hy = tTop - 4;
  const pants = [C.K, C.MID, C.SL1, C.SL2], boot = [C.K, C.MID, C.SL3];
  const jacket = armor ? [C.SL3, C.SL4, C.SL5, C.SL6, C.PALE] : [C.SL1, C.SL2, C.SL3, C.SL4, C.SL5];
  const ph = frame / 6 * Math.PI * 2;
  // 0 south, 1 north, 2 east, 3 southeast, 4 northeast. Mirror 2-4 for west.
  const diagonal = dir >= 3, facingAway = dir === 1 || dir === 4;
  // ---- LEGS
  if (diagonal) {
    const stride = running ? Math.sin(ph) : 0;
    for (const side of [1, -1]) {
      const s = side * stride, lift = running ? Math.round(Math.max(0, Math.cos(ph) * side) * 2) : 0;
      const ankle = cx + side * 2 + Math.round(s * 2);
      const heel = foot - 1 - lift - (side === (facingAway ? -1 : 1) ? 1 : 0);
      const knee = cx + side * 2 + Math.round(s);
      p.thick(cx + side * 2, hip, knee, hip + 3, C.SL2, C.MID);
      p.thick(knee, hip + 3, ankle, heel - 1, C.SL3, C.SL1);
      p.rect(ankle - 1, heel - 1, 4, 2, C.MID);
      p.set(ankle + 2, heel - 1, C.SL4);
    }
  } else if (dir === 2) {
    const leg = (phase, back) => {
      const s = running ? Math.sin(phase) : 0, cph = running ? Math.cos(phase) : -1;
      const fx = cx + Math.round(s * 3.5), lift = Math.round(Math.max(0, cph) * 2.5);
      const kx = Math.round((cx + fx) / 2 + 1), ky = hip + 4 - Math.round(lift / 2);
      const c1 = back ? C.MID : C.SL2, c2 = back ? C.MID : C.SL1;
      p.thick(cx - 1, hip, kx - 1, ky, c1, c2); p.thick(kx - 1, ky, fx - 1, foot - 2 - lift, c1, c2);
      p.rect(fx - 1, foot - 2 - lift, 4, 2, back ? C.K : C.MID); p.set(fx, foot - 2 - lift, back ? C.MID : C.SL2);
    };
    leg(ph + Math.PI, true); leg(ph, false);
  } else {
    for (let s = -1; s <= 1; s += 2) {
      const lift = running ? Math.round(Math.max(0, Math.sin(ph) * s) * 2) : 0;
      const lx = s < 0 ? cx - 3 : cx + 1;
      p.boxH(lx, hip, 3, foot - hip - 2 - lift, pants);
      p.rect(lx, foot - 2 - lift, 3, 2, boot[1]); p.set(lx, foot - 2 - lift, boot[2]);
    }
  }
  // ---- BACKPACK + antenna (node relay)
  const pack = () => {
    const bx = dir === 2 ? cx - 6 : cx - 3, bw = dir === 2 ? 3 : 6;
    p.boxH(bx, tTop + 1, bw, 6, R.slate);
    p.line(bx + 1, tTop + 1, bx + 1, tTop - 5, C.SL3);
    p.glow = true; p.set(bx + 1, tTop - 6, C.BTC); p.glow = false;
  };
  if (dir !== 0) pack();
  // ---- TORSO
  const tw = dir === 2 ? 7 : diagonal ? 8 : 10, tx = cx - Math.floor(tw / 2);
  p.boxH(tx, tTop, tw, hip - tTop + 1, jacket);
  p.clear(tx, tTop); p.clear(tx + tw - 1, tTop);
  for (let i = 0; i < tw; i++) p.set(tx + i, hip, C.K); // belt
  if (dir === 0) {
    p.set(cx, hip, C.BTC); p.set(cx - 1, hip, C.OR1);
    if (armor) { p.rect(cx - 3, tTop + 2, 6, 3, C.SL6); p.line(cx - 3, tTop + 5, cx + 2, tTop + 5, C.SL3); p.glow = true; p.set(cx - 2, tTop + 3, C.CY); p.set(cx + 1, tTop + 3, C.CY); p.glow = false; }
    else { p.line(cx, tTop + 1, cx, hip - 1, C.K); p.set(cx - 1, tTop + 3, C.SL3); }
  }
  if (dir === 1 && armor) { p.rect(cx - 3, tTop + 2, 6, 4, C.SL5); }
  // arms (off-hand side)
  if (dir !== 2) {
    p.boxH(tx - 2, tTop + 1, 2, 6, jacket); p.set(tx - 2, tTop + 7, C.MID); p.set(tx - 1, tTop + 7, C.SL1);
    p.boxH(tx + tw, tTop + 1, 2, 5, jacket);
  } else {
    p.boxH(cx - 2, tTop + 2, 3, 5, jacket);
  }
  if (diagonal) {
    // Asymmetric shoulder, forward glove and radio pack in three-quarter views.
    p.boxH(cx - 6, tTop, 4, 7, armor ? R.metal : R.slate);
    p.line(cx - 6, tTop, cx - 6, tTop - 4, C.SL4);
    p.set(cx - 6, tTop - 5, C.BTC, true);
    p.boxH(cx + 2, tTop + 2, 4, facingAway ? 3 : 5, jacket);
    p.rect(cx + 4, tTop + (facingAway ? 1 : 5), 2, 2, C.SL5);
    if (facingAway) {
      p.boxH(cx - 4, tTop + 2, 6, 5, R.slate);
      p.glow = true; p.line(cx - 3, tTop + 4, cx, tTop + 4, C.CY); p.glow = false;
    } else {
      p.line(cx + 1, tTop + 1, cx + 1, hip - 1, C.MID);
      p.set(cx + 1, hip, C.BTC);
    }
  }
  // ---- HEAD
  if (helmet) {
    p.ell(cx + 0.5, hy, 4.6, 4.4, R.metal, 0.1);
    if (dir === 0) { p.glow = true; for (let i = -3; i <= 3; i++) { p.set(cx + i, hy, i < -1 ? C.CY2 : C.CY); p.set(cx + i, hy + 1, C.CY1); } p.glow = false; }
    if (dir === 2) { p.glow = true; for (let i = 1; i <= 4; i++) { p.set(cx + i, hy, i > 2 ? C.CY2 : C.CY); p.set(cx + i, hy + 1, C.CY1); } p.glow = false; p.set(cx - 2, hy - 1, C.SL3); }
    if (dir === 1) { p.glow = true; p.set(cx - 1, hy + 1, C.CY); p.set(cx + 1, hy + 1, C.CY); p.glow = false; p.line(cx, hy - 4, cx, hy + 2, C.SL4); }
    p.line(cx + 3, hy - 5, cx + 3, hy - 7, C.SL5); p.glow = true; p.set(cx + 3, hy - 8, C.RD2); p.glow = false; // antenna
  } else {
    p.ell(cx + 0.5, hy, 4.6, 4.6, [C.MID, C.SL1, C.SL2, C.SL3, C.SL4, C.SL5], 0.12);
    if (dir === 0) { p.rect(cx - 2, hy - 1, 5, 4, C.K); p.rect(cx - 2, hy + 2, 5, 1, C.MID); p.glow = true; p.set(cx - 1, hy, C.OR2); p.set(cx + 1, hy, C.BTC); p.glow = false; }
    if (dir === 2) { p.rect(cx + 2, hy - 1, 3, 4, C.K); p.glow = true; p.set(cx + 3, hy, C.OR2); p.glow = false; p.set(cx - 3, hy + 3, C.SL2); }
    if (dir === 1) { p.line(cx, hy - 3, cx, hy + 3, C.MID); }
  }
  if (diagonal) {
    if (facingAway) {
      p.line(cx - 1, hy - 3, cx - 1, hy + 2, C.SL4);
      p.set(cx + 4, hy, helmet ? C.CY : C.OR2, true);
      p.line(cx + 2, hy + 3, cx + 4, hy + 1, C.SL5);
    } else {
      p.rect(cx, hy - 1, 5, 4, C.K);
      p.set(cx + 1, hy, C.OR2, true); p.set(cx + 4, hy, C.BTC, true);
      if (helmet) { p.rect(cx, hy, 5, 2, C.CY1); p.glow = true; p.line(cx, hy, cx + 4, hy, C.CY2); p.glow = false; }
    }
  }
  // The loose fabric moves independently of the operator's leg cycle.
  p.glow = true;
  const collar = hy + 4;
  p.line(cx - 3, collar, cx + 2, collar, C.BTC);
  p.line(cx - 2, collar, cx, collar, C.OR3);
  p.line(cx - 3, collar + 1, cx - 1, collar + 1, C.OR1);
  p.glow = false;
  Outfit.paint(p, style, dir, hy, helmet);
  return p.outline(C.K);
}

// A travelling fold with a fixed knot, increasing amplitude and a split hem.
// One transparent sheet for both speeds and both facings, shared by all outfits.
function bakeMantle(style) {
  const [sheet, g] = mkCanvas(12 * 20, 4 * 18);
  for (let speed = 0; speed < 2; speed++) for (let f = 0; f < 12; f++) {
    const p = new Pnt(20,18), length = speed ? 15 : 13, phase = f * Math.PI/6;
    let lastY = 6;
    for (let i = 2; i <= length; i++) {
      const u = i/length, x = 17-i, fold = Math.sin(phase-7*u);
      const wave = (speed ? 3.3 : 2.2) * u*u * fold + 0.6*u*Math.sin(2*phase-9*u);
      // Adjacent columns must meet, even at maximum swing of the two narrow tips.
      const y = clamp(6 + Math.round((speed ? 0.5 : 3)*u + wave), lastY-1, lastY+1);
      lastY = y;
      const h = 1 + Math.round(3.2*u + Math.sin(phase-5*u)*u);
      p.line(x,y,x,y+h,C.OR1);
      p.line(x,y,x,y+Math.floor(h*0.56),fold < -0.55 ? C.OR1 : C.BTC);
      p.set(x,y,fold > 0.35 ? C.OR2 : C.BTC);
      if (i > 4) p.set(x,y+h,C.BR2);
      if (i > length - 4) {
        p.clear(x,y+2);
        p.set(x,y+3,C.BTC);
      }
      if (i === length) p.clear(x,y+1);
    }
    p.outline(C.K);
    // Leave the knot open to the amber collar, across the cyan player outline.
    for(let y=0;y<p.h;y++) for(let x=14;x<p.w;x++) if(p.get(x,y)===C.K) p.clear(x,y);
    p.set(15,6,C.OR2); p.set(14,6,C.BTC);
    if (style.cape) p.swap(Outfit.dyes[style.cape]);
    g.drawImage(p.toCanvas(),20*f,speed*18);
    g.drawImage(p.flipH().toCanvas(),20*f,(speed+2)*18);
  }
  return sheet;
}
function drawMantle(g, x, y, anim, clock, moving, flip, sheet = ATLAS.mantle) {
  const frame = Math.floor(anim);
  const bob = moving ? (frame%3 === 1 ? -1 : 0) : frame%4 >= 2 ? 1 : 0;
  const row = (moving ? 1 : 0) + (flip ? 2 : 0);
  g.drawImage(sheet, Math.floor(clock)%12*20, row*18, 20,18,
    Math.round(x) - (flip ? 2 : 17), Math.round(y)-22+bob, 20,18);
}

function bakePlayer() {
  ATLAS.mantle = bakeMantle(Outfit.saved);
  const out = {};
  for (let hm = 0; hm < 2; hm++) for (let ar = 0; ar < 2; ar++) {
    const set = []; // [dir][anim]
    for (let d = 0; d < 5; d++) {
      set[d] = { idle: [], run: [] };
      for (let f = 0; f < 4; f++) set[d].idle.push(mkSpr(paintPlayer(d, f, false, hm, ar), 11, 25));
      for (let f = 0; f < 6; f++) set[d].run.push(mkSpr(paintPlayer(d, f, true, hm, ar), 11, 25));
    }
    out[hm * 2 + ar] = set;
  }
  ATLAS.player = out;
}

// ----------------------------------------------------------------------------
// WEAPONS — painted at angle 0, then baked to 32 rotations about the grip
// ----------------------------------------------------------------------------
function paintWeapon(kind) {
  let p, gx, gy, mz;
  if (kind === 'pistol') {
    p = new Pnt(12, 7); gx = 2; gy = 4; mz = 11;
    p.boxV(1, 1, 10, 3, R.metal, 0.9, 0.3); p.boxV(1, 4, 3, 3, R.slate);
    p.glow = true; p.line(5, 2, 9, 2, C.CY); p.set(10, 2, C.CY2); p.glow = false;
    p.set(3, 5, C.K); p.rect(0, 4, 2, 2, C.SL2);
  } else if (kind === 'smg') {
    p = new Pnt(16, 8); gx = 3; gy = 5; mz = 15;
    p.boxV(1, 2, 13, 3, R.slateL, 0.9, 0.2); p.rect(13, 3, 2, 1, C.SL5);
    p.boxV(6, 5, 2, 3, R.slate); p.boxV(2, 5, 2, 3, R.slate);
    p.glow = true; for (let i = 0; i < 4; i++) p.set(7 + i * 1.5, 2, i % 2 ? C.OR2 : C.CY2); p.set(14, 3, C.CY2); p.glow = false;
    p.rect(0, 3, 2, 2, C.SL1);
  } else if (kind === 'shotgun') {
    p = new Pnt(19, 7); gx = 4; gy = 4; mz = 18;
    p.boxV(1, 1, 17, 2, [C.SL4, C.SL5, C.SL6, C.PALE, C.WHITE], 0.95, 0.4);
    p.boxV(5, 3, 13, 1, R.slate); p.boxV(0, 3, 6, 3, R.wood);
    p.rect(9, 3, 5, 2, C.SL3); p.set(10, 3, C.BTC); p.set(11, 3, C.BTC);
    p.glow = true; p.set(15, 1, C.CY2); p.set(13, 1, C.CY); p.glow = false;
  } else { // baton
    p = new Pnt(16, 5); gx = 2; gy = 2; mz = 15;
    p.boxV(1, 1, 5, 3, R.slate); p.boxV(6, 1, 8, 2, R.metal);
    p.glow = true; p.rect(12, 1, 3, 2, C.CY); p.set(14, 1, C.CY2); p.glow = false;
  }
  // gloved hand at grip
  p.set(gx - 1, gy, C.SL2); p.set(gx, gy, C.SL3); p.set(gx - 1, gy + 1, C.SL1); p.set(gx, gy + 1, C.SL2);
  return { p, gx, gy, mz };
}
const NROT = 32;
function bakeWeapons() {
  ATLAS.weapons = {};
  for (const k of ['pistol', 'smg', 'shotgun', 'baton']) {
    const { p, gx, gy, mz } = paintWeapon(k), size = Math.ceil(Math.max(p.w, p.h) * 2.2) + 4;
    const pv = p.flipV(), frames = [];
    for (let i = 0; i < NROT; i++) {
      const a = i / NROT * Math.PI * 2, left = Math.cos(a) < -0.01;
      const r = rotPnt(left ? pv : p, gx + 0.5, (left ? p.h - 1 - gy : gy) + 0.5, a, size).outline(C.K);
      frames.push(mkSpr(r, size / 2, size / 2));
    }
    ATLAS.weapons[k] = { frames, mz, size };
  }
}
const rotIndex = a => ((Math.round(a / (Math.PI * 2) * NROT) % NROT) + NROT) % NROT;

// ----------------------------------------------------------------------------
// ENEMIES
// ----------------------------------------------------------------------------
function paintWraith(f, elite) {
  const W = 22, H = 26, cx = 11, p = new Pnt(W, H), ramp = elite ? [C.PU0, C.PU1, C.MAG, C.RD2] : R.fiat;
  const top = 3;
  // tattered robe
  for (let y = 9; y < 23; y++) {
    const hw = 4 + (y - 9) * 0.38 + Math.sin(y * 0.8 + f * 1.6) * 0.6;
    for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) {
      const u = (x - (cx - hw)) / (2 * hw);
      if (y > 18) { // tatters
        const n = Math.sin(x * 2.3 + f * 1.7) * 0.5 + 0.5;
        if (n < (y - 18) / 5) continue;
      }
      p.set(x, y, Pnt.rampAt(ramp, 0.85 - u * 0.75 - (y - 9) / 40, x, y));
    }
  }
  // hood
  p.ell(cx + 0.5, top + 6, 5.2, 5.6, ramp, 0.15);
  // hollow face + eyes
  p.ell(cx + 0.5, top + 7.2, 3, 3.3, [C.K, C.K, C.MID], 0, 0, 0);
  p.glow = true; p.set(cx - 1, top + 7, elite ? C.MAG : C.RD2); p.set(cx + 2, top + 7, elite ? C.MAG : C.RD2);
  p.set(cx - 1, top + 8, C.RD); p.set(cx + 2, top + 8, C.RD); p.glow = false;
  // reaching claws
  const ar = Math.round(Math.sin(f * Math.PI / 2));
  p.line(cx - 5, 12, cx - 8, 14 + ar, ramp[1]); p.line(cx + 5, 12, cx + 8, 14 - ar, ramp[1]);
  p.set(cx - 9, 15 + ar, ramp[3] ?? C.GR2); p.set(cx + 9, 15 - ar, ramp[3] ?? C.GR2);
  // Spectral banknote shroud with slashed sleeves and a torn illuminated edge.
  const rim = elite ? C.MAG : C.GR, edge = elite ? C.PNK : C.GR2;
  for (const s of [-1,1]) {
    p.line(cx,3,cx+s*5,7,rim);
    p.line(cx+s,5,cx+s*4,8,edge);
    p.line(cx+s*2,13,cx+s*5,18,ramp[0]);
    p.line(cx+s*4,13,cx+s*7,18,rim);
    p.line(cx+s*3,16,cx+s*3,20+ar*s,ramp[0]);
    const y = 14-s*ar;
    p.line(cx+s*6,13,cx+s*9,y-2,rim);
    p.set(cx+s*9,y-3,edge,true);
    p.set(cx+s*8,y-1,edge,true);
    if (elite) {
      p.line(cx+s*4,6,cx+s*7,2,C.MAG);
      p.line(cx+s*4,7,cx+s*7,4,C.PU1);
      p.set(cx+s*7,2,C.PNK,true);
    }
  }
  p.glow = true;
  p.line(cx-2,9,cx-1,10,edge); p.line(cx+2,9,cx+1,10,edge);
  p.set(cx,14,rim); p.set(cx,15,edge);
  p.set(cx-5,20+ar,rim); p.set(cx+4,21-ar,rim);
  p.glow = false;
  return p.outline(C.K);
}
function paintDrone(f, elite) {
  const W = 22, H = 14, cx = 11, cy = 7, p = new Pnt(W, H), armor = elite ? [C.RD0, C.RD1, C.RD, C.RD2] : R.metal;
  // arms
  p.line(cx - 7, cy - 2, cx + 7, cy + 2, C.SL2); p.line(cx - 7, cy + 2, cx + 7, cy - 2, C.SL2);
  // rotors
  for (const [rx, ry] of [[cx - 8, cy - 3], [cx + 8, cy - 3], [cx - 8, cy + 2], [cx + 8, cy + 2]]) {
    p.set(rx, ry + 1, C.SL4);
    if (f % 2 === 0) { p.line(rx - 3, ry, rx + 3, ry, C.PALE); } else { p.line(rx - 2, ry - 1, rx + 2, ry + 1, C.SL6); p.line(rx - 2, ry + 1, rx + 2, ry - 1, C.SL6); }
  }
  // body
  p.ell(cx + 0.5, cy, 5.5, 3.8, armor, 0.12);
  p.rect(cx - 3, cy + 2, 7, 1, C.SL1);
  // lens
  p.glow = true; p.set(cx, cy + 1, C.RD2); p.set(cx + 1, cy + 1, C.RD); p.set(cx, cy + 2, C.RD); p.set(cx - 1, cy + 1, C.RD1);
  p.set(cx - 4, cy - 1, f % 2 ? C.RD : C.RD1); p.glow = false;
  // A bright tracking lens suspended between swept, tipped rotor pods.
  for (const s of [-1,1]) {
    p.line(cx+s*4,cy-2,cx+s*8,cy-1,C.PALE);
    p.line(cx+s*8,cy-1,cx+s*7,cy+1,C.SL4);
    p.set(cx+s*8,cy-3,elite ? C.OR2 : C.RD2,true);
    p.line(cx+s*4,cy+2,cx+s*6,cy+4,C.SL5);
    if (elite) p.thick(cx+s*4,cy-2,cx+s*6,cy-6,C.RD,C.RD2);
  }
  p.rect(cx-3,cy,7,4,C.K);
  p.glow = true;
  p.rect(cx-2,cy+1,5,2,C.RD); p.rect(cx-1+f,cy+1,2,2,C.RD2);
  p.set(cx+f,cy+1,elite ? C.OR2 : C.WHITE); p.glow = false;
  return p.outline(C.K);
}
function paintEnforcer(f, pose, elite) {
  // pose 0 walk, 1 windup, 2 slam
  const W = 30, H = 34, cx = 15, foot = 32, p = new Pnt(W, H);
  const arm = elite ? [C.RD0, C.RD1, C.RD, C.RD2] : [C.MID, C.SL1, C.SL2, C.SL3, C.SL4];
  const plate = elite ? [C.PU0, C.RD1, C.RD, C.RD2] : [C.SL2, C.SL3, C.SL4, C.SL5, C.SL6];
  const crouch = pose === 1 ? 2 : pose === 2 ? 3 : 0;
  const ph = f / 4 * Math.PI * 2;
  // legs
  for (let s = -1; s <= 1; s += 2) {
    const lift = pose === 0 ? Math.round(Math.max(0, Math.sin(ph) * s) * 2) : 0;
    const lx = cx + (s < 0 ? -6 : 2) + (pose === 2 ? s : 0);
    p.boxH(lx, foot - 9 + crouch, 5, 7 - crouch - lift, arm);
    p.boxV(lx - 1, foot - 3 - lift, 6, 3, plate, 0.8, 0.3);
  }
  const tTop = foot - 23 + crouch;
  // torso — bulky armored
  p.boxH(cx - 8, tTop, 16, 14, plate);
  p.rect(cx - 8, tTop + 13, 16, 1, C.K);
  p.boxV(cx - 5, tTop + 3, 10, 6, arm, 0.6, 0.2);
  // malware sigil (glitch)
  p.glow = true;
  p.set(cx - 1, tTop + 4, C.MAG); p.set(cx, tTop + 4, C.MAG); p.set(cx - 2, tTop + 5, C.MAG); p.set(cx + 1, tTop + 5, C.MAG);
  p.set(cx - 1, tTop + 6, C.RD2); p.set(cx, tTop + 6, C.RD2); p.set(cx - 2, tTop + 7, C.MAG); p.set(cx + 1, tTop + 7, C.MAG);
  p.glow = false;
  // shoulder pads
  const sh = pose === 1 ? -3 : 0;
  p.ell(cx - 9, tTop + 2 + sh, 4, 3.5, plate, 0.15); p.ell(cx + 9.5, tTop + 2 + sh, 4, 3.5, plate, 0.15);
  // arms / rams
  const ay = pose === 1 ? tTop - 4 : pose === 2 ? tTop + 10 : tTop + 5 + Math.round(Math.sin(ph));
  p.boxH(cx - 13, ay, 4, 9, arm); p.boxH(cx + 9, ay, 4, 9, arm);
  p.boxV(cx - 14, ay + 7, 6, 4, plate, 0.9, 0.3); p.boxV(cx + 8, ay + 7, 6, 4, plate, 0.9, 0.3);
  // head + visor
  p.ell(cx + 0.5, tTop - 2, 4, 3.6, plate, 0.1);
  p.glow = true; for (let i = -2; i <= 3; i++) p.set(cx + i, tTop - 2, (i + f) % 3 === 0 ? C.RD2 : C.RD); p.glow = false;
  // Twin pile drivers, alternating hazard paint and a recessed visor.
  for (const s of [-1,1]) {
    const x = cx+s*10;
    p.line(cx+s*5,tTop+1+sh,x,tTop-2+sh,C.SL6);
    p.line(x,tTop-2+sh,x+s*3,tTop+sh,elite ? C.RD2 : C.PALE);
    p.boxH(x-3,ay+4,7,7,plate);
    p.rect(x-3,ay+9,7,2,C.K);
    for (let i = -2; i <= 2; i += 2) {
      p.line(x+i,ay+9,x+i-s,ay+10,pose === 1 ? C.RD2 : C.BTC);
    }
    p.line(x,ay+5,x,ay+7,C.K);
    p.set(x,ay+6,pose === 1 ? C.WHITE : C.RD,true);
    p.line(cx+s*2,tTop+10,cx+s*6,tTop+7,C.SL5);
    p.line(cx+s*2,tTop+11,cx+s*6,tTop+8,C.K);
    p.set(cx+s*4,tTop+9,pose===1 ? C.RD2 : C.BTC,true);
    p.set(cx+s*5,tTop+8,pose===1 ? C.RD2 : C.OR1,true);
    if (elite) p.line(x,tTop-2+sh,x+s*2,pose === 1 ? 1 : tTop-6,C.RD2);
  }
  p.rect(cx-4,tTop-3,9,3,C.K);
  p.glow = true; p.rect(cx-3,tTop-2,7,1,C.RD);
  p.rect(cx-2+f,tTop-2,2,1,pose === 1 ? C.WHITE : C.RD2);
  p.glow = false;
  return p.outline(C.K);
}
function bakeEnemies() {
  ATLAS.wraith = [0, 1].map(el => [0, 1, 2, 3].map(f => mkSpr(paintWraith(f, el), 11, 24)));
  ATLAS.drone = [0, 1].map(el => [0, 1].map(f => mkSpr(paintDrone(f, el), 11, 12)));
  ATLAS.enforcer = [0, 1].map(el => ({
    walk: [0, 1, 2, 3].map(f => mkSpr(paintEnforcer(f, 0, el), 15, 32)),
    wind: mkSpr(paintEnforcer(0, 1, el), 15, 32), slam: mkSpr(paintEnforcer(0, 2, el), 15, 32),
  }));
}

// ----------------------------------------------------------------------------
// PROPS
// ----------------------------------------------------------------------------
function paintNode() {
  const W = 52, H = 64, p = new Pnt(W, H), cx = 26;
  // plinth
  p.block(4, 46, 44, 6, 10, R.concrete, [C.SL2, C.SL3, C.SL4]);
  for (let i = 0; i < 44; i += 4) { p.set(4 + i, 56, C.BTC); p.set(5 + i, 56, C.BTC); p.set(6 + i, 56, C.K); p.set(7 + i, 56, C.K); }
  // main tower
  p.block(10, 6, 32, 6, 40, R.metal, [C.MID, C.SL1, C.SL2, C.SL3, C.SL4]);
  // side intakes
  for (let y = 16; y < 44; y += 3) { p.line(12, y, 17, y, C.K); p.line(35, y, 40, y, C.K); }
  // Backlit inset, dark enamel and warm double-stroke Bitcoin glyph.
  p.rect(18, 16, 16, 24, C.K);
  p.glow = true;
  p.rect(19, 18, 14, 20, C.OR1);
  p.rect(20, 19, 12, 18, C.OR2);
  p.rect(21, 20, 10, 16, C.BR1);
  const glyph = [40,40,252,70,67,70,124,70,67,67,70,252,40,40];
  glyph.forEach((bits, j) => {
    for (let i = 0; i < 8; i++) if (bits & (128 >> i)) p.set(22 + i, 21 + j, C.OR3);
  });
  // status LEDs
  for (let i = 0; i < 6; i++) p.set(13 + i * 5, 10, i % 2 ? C.CY : C.GR);
  p.glow = false;
  // antenna + dish
  p.line(14, 6, 14, 0, C.SL5); p.line(38, 6, 38, 2, C.SL5);
  p.glow = true; p.set(14, 0, C.RD2); p.set(38, 1, C.CY2); p.glow = false;
  // cables
  p.line(8, 56, 2, 60, C.K); p.line(44, 56, 50, 61, C.K); p.line(9, 57, 3, 61, C.SL1);
  return p.outline(C.K);
}
function paintRack(f) {
  const p = new Pnt(18, 36);
  p.block(1, 2, 16, 4, 28, R.metal, [C.K, C.MID, C.SL1, C.SL2]);
  for (let y = 8; y < 31; y += 3) {
    p.line(3, y, 14, y, C.K);
    p.glow = true;
    for (let i = 0; i < 4; i++) { const on = hash2(i, y, f) > 0.35; if (on) p.set(4 + i * 3, y + 1, [C.GR, C.CY, C.BTC, C.GR2][(i + y) % 4]); }
    p.glow = false;
  }
  return p.outline(C.K);
}
function paintTerminal() {
  const p = new Pnt(18, 30);
  p.block(6, 14, 6, 2, 12, R.metal, R.slate);
  p.block(1, 2, 16, 3, 11, R.metal, R.slate);
  p.rect(3, 6, 12, 7, C.K);
  p.glow = true;
  for (let y = 7; y < 12; y++) for (let x = 4; x < 14; x++) p.set(x, y, (y === 7) ? C.CY2 : hash2(x, y, 3) > 0.55 ? C.CY : C.CY0);
  p.set(4, 11, C.BTC); p.set(5, 11, C.BTC);
  p.glow = false;
  p.rect(5, 27, 8, 2, C.SL2);
  return p.outline(C.K);
}
function paintBarrier(w) {
  const p = new Pnt(w, 18);
  p.block(1, 3, w - 2, 4, 9, R.concrete, [C.SL3, C.SL4, C.SL5, C.SL6]);
  p.boxV(0, 14, w, 3, [C.SL2, C.SL3, C.SL4], 0.6, 0.2);
  for (let x = 2; x < w - 2; x++) { const s = Math.floor((x + 0) / 3) % 2; p.set(x, 9, s ? C.BTC : C.K); p.set(x, 10, s ? C.OR1 : C.K); }
  for (let i = 0; i < 3; i++) { const x = 3 + Math.floor(hash2(i, w, 9) * (w - 6)); p.line(x, 7, x + 2, 12, C.SL3); }
  return p.outline(C.K);
}
function paintLamp(col) {
  const p = new Pnt(26, 62), x = 5;
  p.boxH(x - 2, 56, 5, 4, R.slate);
  p.boxH(x - 1, 6, 3, 50, [C.SL1, C.SL2, C.SL3, C.SL4]);
  p.line(x, 6, x + 14, 6, C.SL3); p.line(x + 1, 7, x + 14, 7, C.SL1);
  p.boxV(x + 10, 4, 9, 3, R.metal);
  p.glow = true; const rr = col === 'cy' ? R.cyan : R.btc;
  for (let i = 0; i < 9; i++) p.set(x + 10 + i, 7, rr[2 + (i % 2)]);
  p.set(x + 13, 8, rr[3]); p.set(x + 15, 8, rr[3]);
  p.glow = false;
  // poster on pole
  p.rect(x - 2, 30, 5, 6, C.SL5); p.set(x - 1, 32, C.BTC); p.set(x, 33, C.BTC);
  return p.outline(C.K);
}
function paintCrate() {
  const p = new Pnt(18, 22);
  p.block(1, 2, 16, 5, 12, [C.BR2, C.OR1, C.BTC], [C.BR1, C.BR2, C.OR1]);
  p.line(1, 7, 16, 18, C.BR1); p.line(1, 18, 16, 7, C.BR1);
  p.rect(5, 10, 8, 4, C.BR1); p.set(7, 11, C.OR2); p.set(9, 11, C.OR2); p.set(8, 12, C.OR2);
  return p.outline(C.K);
}
function paintDumpster() {
  const p = new Pnt(34, 26);
  p.block(1, 2, 32, 6, 15, R.fiat, [C.K, C.GR0, C.GR1]);
  p.boxV(0, 2, 34, 2, [C.GR0, C.GR1, C.GR], 0.9, 0.5);
  for (let x = 4; x < 30; x += 6) p.line(x, 10, x, 21, C.K);
  p.rect(12, 12, 10, 4, C.SL5); p.line(13, 13, 20, 13, C.K);
  p.rect(2, 23, 3, 2, C.K); p.rect(29, 23, 3, 2, C.K);
  return p.outline(C.K);
}
function paintCar() {
  const p = new Pnt(50, 30);
  // body
  p.block(2, 8, 46, 8, 10, [C.RD1, C.RD, C.RD2], [C.RD0, C.RD1, C.RD]);
  p.block(12, 1, 24, 5, 3, [C.SL4, C.SL5, C.SL6], [C.K, C.MID]);
  p.rect(13, 6, 22, 2, C.K); p.set(18, 6, C.SL5); p.set(26, 7, C.SL4);
  // rust & burns
  for (let i = 0; i < 40; i++) { const x = 3 + Math.floor(hash2(i, 1, 5) * 44), y = 8 + Math.floor(hash2(i, 2, 5) * 17); if (hash2(i, 3, 5) > 0.4) p.set(x, y, hash2(i, 4, 5) > 0.5 ? C.BR1 : C.K); }
  // wheels
  for (const wx of [8, 38]) { p.ell(wx, 25, 4, 3.4, R.dark, 0.1); p.set(wx, 25, C.SL3); }
  p.glow = true; p.set(46, 18, C.OR2); p.glow = false;
  return p.outline(C.K);
}
function paintCone() {
  const p = new Pnt(9, 12);
  for (let y = 1; y < 9; y++) { const hw = 0.5 + y * 0.42; for (let x = Math.floor(4.5 - hw); x <= Math.ceil(4.5 - 0.01 + hw) - 1; x++) p.set(x, y, (y === 4 || y === 5) ? C.WHITE : Pnt.rampAt(R.btc, 0.9 - (x - 1) / 7, x, y)); }
  p.rect(0, 9, 9, 2, C.OR1);
  return p.outline(C.K);
}
function paintTrash() {
  const p = new Pnt(14, 12);
  p.ell(5, 7, 4.5, 4, R.dark, 0.2); p.ell(9.5, 8, 4, 3.4, [C.K, C.MID, C.SL1, C.SL2], 0.2); p.set(5, 3, C.SL3);
  return p.outline(C.K);
}
function paintPost(h) {
  const p = new Pnt(6, h + 3);
  p.boxH(1, 0, 3, h + 1, [C.SL1, C.SL2, C.SL3, C.SL4]);
  p.rect(0, h, 5, 2, C.SL1);
  return p.outline(C.K);
}
function paintFence(w, h = 20) { // chain-link fence segment
  const p = new Pnt(w, h + 2);
  for (let x = 0; x < w; x++) for (let y = 2; y < h - 1; y++) if (((x + y) % 4 === 0) || ((x - y + 400) % 4 === 0)) p.set(x, y, C.SL3);
  p.line(0, 1, w - 1, 1, C.SL5); p.line(0, h - 1, w - 1, h - 1, C.SL2);
  for (let x = 0; x < w; x += 16) { p.boxH(x, 0, 2, h + 1, R.slateL); }
  p.boxH(w - 2, 0, 2, h + 1, R.slateL);
  return p;
}
function paintSandbags() {
  const p = new Pnt(26, 16);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) p.ell(5 + i * 6 + r * 3, 11 - r * 5, 3.6, 2.8, [C.BR1, C.BR2, C.OR1, C.OR1], 0.15);
  return p.outline(C.K);
}

function bakeProps() {
  const P = ATLAS.props = {};
  P.node = mkSpr(paintNode(), 26, 58);
  P.rack = [0, 1].map(f => mkSpr(paintRack(f), 9, 33));
  P.terminal = mkSpr(paintTerminal(), 9, 29);
  P.barrier = mkSpr(paintBarrier(34), 17, 16);
  P.barrierS = mkSpr(paintBarrier(20), 10, 16);
  P.lampO = mkSpr(paintLamp('or'), 5, 59); P.lampC = mkSpr(paintLamp('cy'), 5, 59);
  P.crate = mkSpr(paintCrate(), 9, 20);
  P.dumpster = mkSpr(paintDumpster(), 17, 24);
  P.car = mkSpr(paintCar(), 25, 27);
  P.cone = mkSpr(paintCone(), 4, 11);
  P.trash = mkSpr(paintTrash(), 7, 11);
  P.post = mkSpr(paintPost(30).outline(C.K), 3, 32);
  P.sandbags = mkSpr(paintSandbags(), 13, 14);
  P.fenceS = mkSpr(paintFence(32).outline(C.K), 0, 21);
}

// ----------------------------------------------------------------------------
// SMALL FX SPRITES: coins, parts, casings, muzzle flashes, crosshair, icons
// ----------------------------------------------------------------------------
function bakeFx() {
  const F = ATLAS.fx = {};
  // spinning sat coin (4 frames)
  F.coin = [5, 4, 2, 4].map((rx, i) => {
    const p = new Pnt(8, 8); p.glow = true;
    p.ell(4, 4, rx / 1.4 + 0.3, 3.4, [C.OR1, C.BTC, C.OR2, C.OR3], 0.2);
    if (rx > 3) { p.set(4, 3, C.OR3); p.set(4, 4, C.OR1); p.set(3, 4, C.OR1); }
    p.glow = false; return mkSpr(p.outline(C.BR1), 4, 7);
  });
  // hardware part (ASIC chip)
  {
    const p = new Pnt(10, 9); p.block(1, 1, 8, 2, 4, R.metal, [C.CY0, C.CY1, C.SL3]);
    for (let i = 0; i < 4; i++) { p.set(2 + i * 2, 7, C.PALE); }
    p.glow = true; p.set(4, 4, C.CY2); p.set(5, 4, C.CY); p.glow = false;
    F.part = mkSpr(p.outline(C.K), 5, 8);
  }
  // medkit
  { const p = new Pnt(10, 9); p.block(1, 1, 8, 2, 5, [C.PALE, C.WHITE], [C.SL5, C.SL6, C.PALE]); p.glow = true; p.rect(4, 3, 2, 4, C.RD); p.rect(3, 4, 4, 2, C.RD); p.glow = false; F.med = mkSpr(p.outline(C.K), 5, 8); }
  // muzzle flashes (3 sizes, 2 variants)
  F.flash = {};
  for (const [k, ramp] of [['pistol', [C.CY, C.CY2, C.WHITE]], ['smg', [C.OR2, C.OR3, C.WHITE]], ['shotgun', [C.BTC, C.OR2, C.OR3, C.WHITE]], ['enemy', [C.RD, C.RD2, C.WHITE]]]) {
    F.flash[k] = [0, 1].map(v => {
      const s = k === 'shotgun' ? 13 : 9, p = new Pnt(s, s), c = (s - 1) / 2; p.glow = true;
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const dx = x - c, dy = y - c, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
        const spike = 0.55 + 0.45 * Math.abs(Math.cos(a * (v ? 3 : 4)));
        const t = 1 - d / (c * spike + 0.5); if (t > 0) p.set(x, y, Pnt.rampAt(ramp, t * 1.4, x, y));
      }
      return mkSpr(p, Math.floor(c), Math.floor(c));
    });
  }
  // crosshair
  {
    const p = new Pnt(11, 11);
    for (const [x, y] of [[5, 0], [5, 1], [5, 2], [5, 8], [5, 9], [5, 10], [0, 5], [1, 5], [2, 5], [8, 5], [9, 5], [10, 5]]) p.set(x, y, C.WHITE);
    p.set(5, 5, C.BTC); p.outline(C.K); F.cross = mkSpr(p, 5, 5);
  }
  // shadows
  F.shadow = {};
  for (const r of [4, 6, 8, 11, 14, 24]) {
    const w = r * 2 + 1, h = Math.max(3, Math.round(r * 0.9)), p = new Pnt(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const nx = (x + 0.5 - w / 2) / r, ny = (y + 0.5 - h / 2) / (h / 2); const d = nx * nx + ny * ny; if (d < 1 && (d < 0.55 || bayer(x, y) > 0.5)) p.set(x, y, C.K); }
    F.shadow[r] = mkSpr(p, r, Math.floor(h / 2));
  }
  // debris (drone parts)
  F.debris = [0, 1, 2, 3].map(i => { const p = new Pnt(6, 5); p.rect(1, 1, 3 + (i % 2), 2, [C.SL4, C.SL5, C.RD1, C.SL3][i]); p.set(2, 1, C.SL6); if (i === 2) p.set(1, 3, C.RD); return mkSpr(p.outline(C.K), 3, 3); });
  // fiat bill scrap
  F.bill = [0, 1].map(i => { const p = new Pnt(4, 3); p.rect(0, 0, 4 - i, 2, C.GR); p.set(1, 0, C.GR2); p.set(2, 1, C.GR1); return mkSpr(p, 2, 1); });
  // heart / shield / hash icons for HUD
  F.icoHeart = (() => { const p = new Pnt(7, 6); ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((r, y) => { for (let x = 0; x < 7; x++) if (r[x] === '1') p.set(x, y, y < 2 && x < 3 ? C.RD2 : C.RD); }); return p.toCanvas(); })();
  F.icoShield = (() => { const p = new Pnt(7, 7); ['1111111', '1111111', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((r, y) => { for (let x = 0; x < 7; x++) if (r[x] === '1') p.set(x, y, x < 3 ? C.CY2 : C.CY); }); return p.toCanvas(); })();
  F.icoCoin = (() => { const p = new Pnt(8, 8); p.ell(4, 4, 3.6, 3.6, [C.OR1, C.BTC, C.OR2, C.OR3], 0.2); p.set(4, 3, C.OR3); p.set(3, 4, C.OR1); p.outline(C.BR1); return p.toCanvas(); })();
  F.icoNode = (() => { const p = new Pnt(7, 8); p.rect(0, 0, 7, 8, C.SL5); p.rect(1, 1, 5, 6, C.K); p.rect(2, 2, 3, 4, C.BTC); p.set(2, 2, C.OR3); return p.toCanvas(); })();
}

function bakeAtlas() {
  bakePlayer(); bakeWeapons(); bakeEnemies(); bakeProps(); bakeFx(); bakeBosses(); bakeStages(); bakeLayouts(); bakeEnemies2(); bakeWeather(); bakeArsenal(); bakeTum(); bakeCrew(); bakeChit(); bakeEk(); bakeProgress(); bakeNodeWreck(); bakeHashwar();
}
