'use strict';
// Rendering tiers only. Fixed update, enemy counts, telegraphs and pickups are independent.
const Quality = {
  key: 'sovereign-node-quality',
  modes: ['auto', 'high', 'medium', 'low'],
  mode: 'auto', tier: IS_TOUCH ? 1 : 2,
  elapsed: 0, frames: 0, slow: 0, fast: 0, cooldown: 0,
  get level() {
    if (this.mode !== 'auto') return 3 - this.modes.indexOf(this.mode);
    // Leave headroom for a storm or a sudden spawn before measuring the next window.
    const n = G.enemies.length;
    return Math.min(this.tier, n >= 105 && IS_TOUCH ? 0 : n >= 75 ? 1 : 2);
  },
  get particles() { return [144, 300, IS_TOUCH ? 400 : 600][this.level]; },
  get label() { return 'FX: ' + this.mode.toUpperCase(); },
  init() {
    try {
      const saved = localStorage.getItem(this.key);
      if (this.modes.includes(saved)) this.mode = saved;
    } catch (_) {}
  },
  cycle() {
    this.mode = this.modes[(this.modes.indexOf(this.mode) + 1) % this.modes.length];
    this.tier = IS_TOUCH ? 1 : 2; this.cooldown = 0; this.clear();
    try { localStorage.setItem(this.key, this.mode); } catch (_) {}
    if (IS_TOUCH) resize();
  },
  clear() { this.elapsed = this.frames = this.fast = this.slow = 0; },
  sample(dt) {
    if (this.mode !== 'auto' || G.state !== 'play' || G.terminal || G.cards ||
        Touch.portrait || document.hidden || dt <= 0 || dt > 0.25) {
      this.clear(); return;
    }
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.frames++; this.elapsed += dt;
    if (this.elapsed < 0.85) return;
    const ms = this.elapsed * 1000 / this.frames;
    this.frames = this.elapsed = 0;
    this.slow = ms > 19.5 ? this.slow + 1 : 0;
    this.fast = ms < 17.6 && G.enemies.length < 60 ? this.fast + 1 : 0;
    if (this.tier && (ms > 27 || this.slow >= 2)) {
      this.tier--; this.cooldown = 8; this.clear();
    } else if (this.tier < 2 && this.fast >= 6 && !this.cooldown) {
      this.tier++; this.cooldown = 5; this.clear();
    }
  }
};
Quality.init();

// Bounded sprite caches. Every buffer uses the CPU-backed pixel canvas factory.
const Visual = {
  glows: new Map(), rims: new WeakMap(), arcs: new WeakMap(), controls: new Map(),
  level: 1, last: 0, dt: 0,
  glow(g, x, y, col, r, power, h = r) {
    if (power < 0.02) return;
    let sprite = this.glows.get(col);
    if (!sprite) {
      const [c, ctx] = mkCanvas(80, 80);
      const grad = ctx.createRadialGradient(40, 40, 1, 40, 40, 40);
      grad.addColorStop(0, col + 'ff'); grad.addColorStop(0.24, col + '8a');
      grad.addColorStop(0.63, col + '23'); grad.addColorStop(1, col + '00');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 80, 80);
      sprite = c; this.glows.set(col, c);
    }
    g.globalAlpha = clamp(power, 0, 1);
    g.drawImage(sprite, Math.round(x) - r, Math.round(y) - h, r * 2, h * 2);
  },
  neon(g, t, cx, cy) {
    const wet = Weather.storming() && ['ash', 'snow'].includes(stormOf().style) ? 0 : Weather.k;
    const night = 1 - DAYLIFT, tier = this.level;
    const visible = (x, y) => x > cx - 60 && x < cx + VW + 60 && y > cy - 64 && y < cy + VH + 90;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const lp of World.lamps) {
      const { x, y, col } = lp.light;
      if (!visible(x, y)) continue;
      const color = col === 'cy' ? '#11caff' : '#ff7624';
      const power = (0.23 + night * 0.52) * lampFlicker(lp.light, t);
      this.glow(g, x, y - 47, color, 22, power);
      if (tier) this.glow(g, x, y - 12, color, 49, power * 0.36, 45);
      if (wet > 0.1) {
        this.glow(g, x, y + 10, color, 15, wet * power * 0.43, 29);
        g.fillStyle = color;
        for (let i = 0; i < 14; i += tier === 2 ? 1 : 3) {
          const w = 1 + Math.round(8 * hash2(x, i, 2));
          g.globalAlpha = wet * power * (0.16 + 0.19 * Math.sin(i + t * 4)) ** 2 * 5;
          g.fillRect(Math.round(x - w / 2 + Math.sin(i * 7 + t) * 3), y + 2 * i, w, 1);
        }
      }
    }
    if (tier) for (const s of World.signs) if (visible(s.x, s.y)) {
      const col = s.col === C.MAG ? '#f627ff' : s.col === C.CY ? '#1dd6ff' : s.col === C.RD2 ? '#ff2951' : '#ffa628';
      this.glow(g, s.x, s.y, col, 42, 0.16 + 0.32 * night, 19);
      if (tier === 2) this.glow(g, s.x, s.y + 15, col, 49, 0.04 + wet * 0.18, 36);
    }
    for (const n of G.nodes) if (n.state === 'alive' && visible(n.x, n.y)) {
      if (n.shieldFx > 0) {
        g.fillStyle = PAL[C.CY2]; g.globalAlpha = 0.68 * n.shieldFx / 0.15;
        pxRing(g, n.x, n.y - 19, 31 - n.shieldFx * 26, 1, 3);
      }
      this.glow(g, n.x, n.y + 2, '#ff722a', 46, 0.21 + n.pulse * 0.32, 13);
      this.glow(g, n.x, n.y - 30, '#ff7c20', 44, 0.32 + 0.12 * Math.sin(t * 3) + 0.24 * n.pulse);
      for (let k = 0; k < tier * 3; k++) {
        const phase = (t * 0.57 + k / 6) % 1;
        g.globalAlpha = 0.7 * Math.sin(phase * Math.PI); g.fillStyle = PAL[C.OR2];
        g.fillRect(n.x + Math.round(Math.sin(t * 2 + k * 4) * 21), n.y - Math.round(phase * 51), 1, 2);
      }
    }
    const p = G.player;
    if (p.dead <= 0 && G.state === 'play') {
      this.glow(g, p.x, p.y, '#08caff', 26, 0.31, 9);
      if (p.muzzle > 0 && p.weapon === p.lastShot) {
        const [x,y] = muzzlePos(p);
        this.glow(g, x, y, GUN_ART[p.weapon].edge, 17, 0.62);
      }
      if (G.buddy) this.glow(g, G.buddy.x, G.buddy.y - 18, '#11caff', 14, 0.58);
    }
    let budget = tier * 9, flames = 0;
    for (const b of G.proj) {
      if (!budget) break;
      if (!visible(b.x, b.y) || (b.kind === 'flame' && flames++ % 3)) continue;
      budget--;
      this.glow(g, b.x, b.y - b.z, b.owner === 'e' ? '#ff2457' : (GUN_ART[b.wpn]?.edge || '#0abfff'), 9, 0.48);
    }
    g.restore();
  },
  traces(g, t, cx, cy) {
    if (!this.level) return;
    for (const n of G.nodes) {
      if (n.state !== 'alive' || n.x < cx - 64 || n.x > cx + VW + 64 || n.y < cy - 36 || n.y > cy + VH + 60) continue;
      const x = n.x, y = n.y, charge = n.pulse;
      const col = n.hp < n.maxHp * 0.3 ? C.RD2 : C.OR2;
      for (const side of [-1, 1]) {
        // Signal runs out from either corner of the node's striped plinth.
        g.globalAlpha = 0.50; g.fillStyle = PAL[C.K];
        pxLine(g, x + side * 15, y, x + side * 27, y + 12, 2);
        pxLine(g, x + side * 27, y + 12, x + side * 47, y + 12, 2);
        g.globalAlpha = 0.52 + charge * 0.45; g.fillStyle = PAL[col];
        pxLine(g, x + side * 15, y, x + side * 27, y + 12);
        pxLine(g, x + side * 27, y + 12, x + side * 47, y + 12);
        g.fillRect(x + side * 47 - 1, y + 11, 3, 3);
        g.globalAlpha = 1; g.fillStyle = PAL[C.OR3];
        const d = Math.floor((t * 23 + n.i * 9) % 33);
        g.fillRect(x + side * (15 + d), y + Math.min(12, d), 2, 1);
      }
    }
    g.globalAlpha = 1;
  },
  // The nearest lamp takes over after dusk. Keep contact shadows in all modes.
  castShadow(g, p) {
    if (p.dead > 0 || G.state !== 'play' || !this.level) return;
    let dx = Math.cos(DayNight.tod * Math.PI) * 24, dy = 5 + Math.abs(dx)*0.2, near = 125 * 125;
    if (DAYLIFT < 0.6) for (const lp of World.lamps) {
      const x = p.x - lp.light.x, y = p.y - lp.light.y;
      if (x * x + y * y < near) { near = x * x + y * y; dx = x * 0.16; dy = y * 0.09; }
    }
    const s = playerFrame(p);
    g.save(); g.globalAlpha = 0.36;
    g.translate(Math.round(p.x), Math.round(p.y));
    g.transform(p.flip ? -1 : 1, 0, -dx / 25, -dy / 25, 0, 0);
    g.drawImage(spriteShade(s), -s.ox, -s.oy); g.restore();
  },
  operator(g, p, t, occ) {
    if (p.dead > 0 || G.state !== 'play') return;
    const s = playerFrame(p), mask = p.flip ? s.xf : s.xc;
    const x = Math.round(p.x), y = Math.round(p.y);
    let rim = this.rims.get(mask);
    if (!rim) {
      const [canvas, a] = mkCanvas(s.w + 4, s.h + 4);
      for (const [i, j] of [[1,2], [3,2], [2,3], [2,1]]) a.drawImage(mask, i, j);
      a.globalCompositeOperation = 'source-in';
      const gr = a.createLinearGradient(0, 0, 0, 29);
      gr.addColorStop(0, '#f4ffff'); gr.addColorStop(0.34, '#74f6ff');
      gr.addColorStop(0.75, '#1ac3cf'); gr.addColorStop(1, '#3570a2');
      a.fillStyle = gr; a.fillRect(0, 0, canvas.width, canvas.height);
      a.globalCompositeOperation = 'destination-out'; a.drawImage(mask, 2, 2);
      this.rims.set(mask, canvas); rim = canvas;
    }
    const kick = p.recoil > 1.5 ? -Math.sign(Math.cos(p.aim)) : 0;
    const blink = p.inv > 0 && p.inv < 1.9 && Math.floor(t * 20) % 2 === 0 && p.flash <= 0;
    const sx = x - (p.flip ? s.w - s.ox : s.ox);
    const draw = h => {
      h.globalAlpha = 0.85; h.drawImage(rim, sx + kick - 2, y - s.oy - 2);
      h.globalAlpha = blink ? 0.47 : 1;
      drawPlayer(h, p, false); drawPlayer(h, p, true);
      h.globalAlpha = 1;
    };
    if (occ && occ.length) this.occluded(g, x, y, occ, draw, h => {
      h.globalAlpha = 0.85; h.drawImage(rim, sx + kick - 2, y - s.oy - 2);
      h.globalAlpha = 0.5; h.drawImage(mask, sx + kick, y - s.oy); h.globalAlpha = 1;
    });
    else draw(g);
    if (G.wave === 0 && G.banners.length) return;
    const cy = y - 32 + Math.round(Math.sin(t * 4));
    for (let i = 0; i < 4; i++) {
      g.fillStyle = PAL[C.K]; g.fillRect(x - 5 + i, cy + i - 1, 11 - i * 2, 3);
    }
    for (let i = 0; i < 4; i++) {
      g.fillStyle = PAL[i ? C.CY : C.CY2]; g.fillRect(x - 4 + i, cy + i, 9 - i * 2, 1);
    }
  },
  // The operator is drawn after lighting so it stays readable. Cut away the parts that
  // a prop in front would cover, and show those parts as a faint x-ray silhouette.
  occluded(g, x, y, occ, draw, xray) {
    const W = 80, H = 72, ox = x - 40, oy = y - 58;
    const B = this.occBuf || (this.occBuf = [0, 1, 2].map(() => mkCanvas(W, H)));
    for (const [, h] of B) {
      h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'source-over'; h.globalAlpha = 1;
      h.clearRect(0, 0, W, H); h.setTransform(1, 0, 0, 1, -ox, -oy);
    }
    const [[body, b], [cover, m], [ghost, xr]] = B;
    for (const o of occ) drawSpr(m, o.spr, o.x, o.y, o.flip);
    draw(b); xray(xr);
    b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'destination-out'; b.drawImage(cover, 0, 0);
    xr.setTransform(1, 0, 0, 1, 0, 0); xr.globalCompositeOperation = 'destination-in'; xr.drawImage(cover, 0, 0);
    g.drawImage(body, ox, oy); g.globalAlpha = 0.75; g.drawImage(ghost, ox, oy); g.globalAlpha = 1;
  },
  pops(g, cx, cy) {
    const seen = [], max = 5 + this.level * 3;
    for (let i = G.pops.length - 1; i >= 0; i--) {
      const f = G.pops[i], x = f.x;
      let y = f.y;
      if (x < cx - 40 || x > cx + VW + 40 || y < cy - 8 || y > cy + VH) continue;
      const damage = /^[0-9]+!?$/.test(f.txt);
      if (damage && seen.length >= max) continue;
      const w = textW(f.txt) / 2;
      if (Math.abs(x - G.player.x) < w + 10 && Math.abs(y - G.player.y + 20) < 23) {
        if (damage) continue;
        y = G.player.y - 45;
      }
      const overlaps = s => Math.abs(x - s.x) < w + s.w + 3 && Math.abs(y - s.y) < 11;
      if (!damage) for (let j = 0; j < 2 && seen.some(overlaps); j++) y -= 11;
      if (seen.some(overlaps)) continue;
      seen.push({ x, y, w }); g.globalAlpha = clamp(f.life * 5, 0, 1);
      text(g, f.txt, x, y, f.col, 'c');
    }
    g.globalAlpha = 1;
  },
  // Jagged geometry is fixed for the lifetime of a bolt. Reuse it for the fade.
  bolt(g, a, cx, cy) {
    let entry = this.arcs.get(a);
    if (!entry) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of a.pts) {
        x0 = Math.min(x0, x); y0 = Math.min(y0, y);
        x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      if (x1 < cx - 14 || x0 > cx + VW + 14 || y1 < cy - 18 || y0 > cy + VH + 10) return;
      x0 = Math.floor(x0) - 13; y0 = Math.floor(y0) - 9;
      const [canvas, h] = mkCanvas(Math.ceil(x1 - x0) + 14, Math.ceil(y1 - y0) + 17);
      h.translate(-x0, -y0);
      const pts = a.pts, last = pts.length - 1;
      if (this.level) {
        h.globalAlpha = 0.23; h.fillStyle = a.violet ? '#a338ff' : '#269cff';
        for (let i = 0; i < last; i++) pxLine(h, pts[i][0] - 2, pts[i][1] - 2, pts[i+1][0] - 2, pts[i+1][1] - 2, 5);
      }
      h.globalAlpha = 1; h.fillStyle = a.violet ? '#c276ff' : '#52cfff';
      for (let i = 0; i < last; i++) pxLine(h, ...pts[i], ...pts[i+1], 2);
      h.fillStyle = a.violet ? '#fbdcff' : '#e6ffff';
      for (let i = 0; i < last; i++) {
        pxLine(h, ...pts[i], ...pts[i+1]);
        if (this.level && i % 4 === 2) {
          const [x,y] = pts[i], d = i % 8 === 2 ? 1 : -1;
          pxLine(h, x, y, x + d*6, y+5); pxLine(h, x + d*6, y+5, x + d*5, y+9);
          pxLine(h, x + d*5, y+9, x + d*11, y+15);
        }
      }
      const [x, y] = pts[last].map(Math.round);
      h.fillRect(x-6,y,13,1); h.fillRect(x,y-7,1,15);
      entry = { canvas, x0, y0 }; this.arcs.set(a, entry);
    }
    g.globalAlpha = 0.42 + 0.58 * clamp(a.life / 0.11, 0, 1);
    g.drawImage(entry.canvas, entry.x0, entry.y0); g.globalAlpha = 1;
  },
  swing(g, s) {
    const k = 1 - s.life / 0.14, r = 18 + k * 6;
    g.globalAlpha = Math.min(1, 3 * (1 - k));
    for (let j = this.level ? 0 : 1; j < 3; j++) {
      g.fillStyle = PAL[[C.BLU, C.CY, C.CY2][j]];
      let prev;
      for (let i = -12; i <= 12; i++) {
        const a = s.a + i * 0.075 * (0.6 + k * 0.6), rad = r - (2 - j) * (1 - Math.abs(i) / 12) * 3;
        const pt = [s.x + Math.cos(a) * rad, s.y + Math.sin(a) * rad * 0.8];
        if (prev) pxLine(g, ...prev, ...pt);
        prev = pt;
      }
    }
    g.globalAlpha = 1;
  },
  atmosphere(g, cx, cy, t) {
    if (!this.level || Weather.k < 0.2) return;
    const kind = Weather.storming() ? stormOf().style : 'rain';
    g.save();
    if (this.level === 2) {
      // Low drifting mist, tinted by the current weather.
      const col = kind === 'ash' ? '#ff7624' : '#8cbcff';
      for (let i = 0; i < 6; i++) {
        const x = md(i * 137 + t * 12 - cx * 0.25, VW + 180) - 90;
        this.glow(g, x, 66 + i * 37 + Math.sin(t + i) * 7, col, 106, 0.12 * Weather.k, 21);
      }
    }
    if (kind === 'rain') {
      g.fillStyle = PAL[C.CY2];
      for (const pool of World.puddles) {
        const x = pool.x - cx, y = pool.y - cy;
        if (x < -30 || y < -20 || x > VW + 30 || y > VH + 20) continue;
        for (let i = 0; i < this.level; i++) {
          const k = (t * 1.7 + hash2(pool.x, pool.y, i) + i * 0.5) % 1;
          g.globalAlpha = (1 - k) * Weather.k * 0.62;
          pxRing(g, x + (i ? 1 : -1) * pool.rx * 0.36, y + i * 2, 1 + k * 7, 0.39);
        }
      }
    }
    g.restore();
  },
  // Cache the touch discs, which previously drew hundreds of 1px arcs each frame.
  control(g, x, y, r, col) {
    const key = r * 64 + col;
    let sprite = this.controls.get(key);
    if (!sprite) {
      const [c, a] = mkCanvas(r * 2 + 1, r * 2 + 1);
      a.fillStyle = PAL[C.MID];
      for (let i = -r; i <= r; i++) {
        const w = Math.floor(Math.sqrt(r * r - i * i));
        a.fillRect(r - w, r + i, w * 2 + 1, 1);
      }
      a.fillStyle = PAL[col]; pxRing(a, r, r, r, 1);
      a.globalAlpha = 0.38; pxRing(a, r, r, r - 2, 1, 2);
      this.controls.set(key, c); sprite = c;
    }
    g.drawImage(sprite, Math.round(x) - r, Math.round(y) - r);
  },
  titleArt(g, t) {
    const x = VW / 2, y = 185, tick = Math.floor(t * 4) % 4;
    g.save();
    g.globalAlpha = 0.8; g.fillStyle = PAL[C.K];
    g.fillRect(x - 102, y - 73, 204, 80);
    g.globalAlpha = 1;
    g.fillStyle = PAL[C.CY1]; pxRing(g, x, y - 6, 80, 0.16, 3);
    g.fillStyle = PAL[C.OR1]; pxRing(g, x, y - 6, 44, 0.2);
    for (const side of [-1, 1]) {
      const dx = side * Math.floor((t * 28) % 75);
      g.fillStyle = PAL[C.CY]; g.fillRect(x + dx, y - 6, 3, 1);
    }
    drawSpr(g, ATLAS.props.node, x, y - 8);
    drawSprE(g, ATLAS.props.node, x, y - 8);
    g.save(); g.globalCompositeOperation = 'lighter';
    this.glow(g, x, y - 38, '#ff7624', 42, 0.42 + 0.12 * Math.sin(t * 4));
    this.glow(g, x - 48, y - 22, '#08caff', 35, 0.35);
    g.restore();
    const hero = ATLAS.player[0][3].idle[tick];
    g.save(); g.translate(x - 48, y); g.scale(2, 2);
    drawSpr(g, hero, 0, 0); drawSprE(g, hero, 0, 0);
    drawMantle(g, 0, 0, tick, t*10, false, false);
    drawSpr(g, ATLAS.weapons.pistol.frames[0], 3, -11);
    g.restore();
    const drone = ATLAS.buddy[Math.floor(t * 24) % 4];
    g.save(); g.translate(x + 54, y - 33 + Math.round(Math.sin(t * 3) * 3)); g.scale(2, 2);
    drawSpr(g, drone, 0, 0); drawSprE(g, drone, 0, 0); g.restore();
    g.restore();
  },
  tips(g) {
    if (!G.toasts.length) return;
    const index = clamp(Math.floor((6 - G.interT) / 2), 0, G.toasts.length - 1);
    const b = G.toasts[index], w = Math.min(VW - 16, textW(b.msg) + 18);
    const x = Math.round((VW - w) / 2), y = Touch.on ? 154 : 188;
    g.globalAlpha = 0.87; g.fillStyle = PAL[C.K]; g.fillRect(x, y, w, 15);
    g.fillStyle = PAL[b.col]; g.fillRect(x, y, 2, 15); g.globalAlpha = 1;
    text(g, b.msg, VW / 2, y + 4, b.col, 'c');
  }
};
function playerFrame(p) {
  const set = ATLAS.player[p.helmet * 2 + p.armor][p.dir];
  return p.moving ? set.run[Math.floor(p.animT) % 6] : set.idle[Math.floor(p.animT) % 4];
}
function spriteShade(s) {
  return s.shade || spriteMask(s, 'shade', s.c, C.K);
}
