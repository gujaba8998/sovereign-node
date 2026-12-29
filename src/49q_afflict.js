'use strict';
// V31.2 Visible afflictions: ice, shock and fire on hostiles, plus the Cold Storage crystals.
// stunEnemy() keeps the old stun times, remembers the cause for drawing and lets a solid stun break a slam.
// Everything is baked once into one CPU-backed sheet, so an affliction costs a single drawImage.
const STAGGER = 0.5;
function stunEnemy(e, dur, fx) {
  if (dur >= e.stun) e.stunFx = fx;
  e.stun = Math.max(e.stun, dur);
  // EMP, nova, baton and Tum stop an enforcer's wind-up. Bolt and chain jolts do not, or it could never swing.
  if (dur >= STAGGER && !e.dead && e.type === 'enforcer' && e.state === 'wind') {
    e.state = 'walk'; e.st = dur + 0.6;
    FX.pop(e.x, e.y - 44, 'STAGGERED', C.CY2);
  }
}
const Afflict = {
  W: 80, H: 64, sheet: null,
  rows: { ice: 0, zap: 1, burn: 2 },
  // Half width and height of the body each size wraps: walkers, heavies, bosses.
  sizes: [[8, 20], [14, 32], [27, 48]],
  crystals: [],
  bake() {
    const { W, H } = this, [sheet, g] = mkCanvas(W * 12, H * 3 + 24);
    this.sheet = sheet;
    const dot = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const line = (c, x, y, u, v, s = 1) => { g.fillStyle = c; pxLine(g, x, y, u, v, s); };
    const noise = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    // Faceted shard, lit from the left, leaning by `lean` pixels at the tip.
    const shard = (x, y, h, w, lean) => {
      for (let j = 0; j < h; j++) {
        const k = 1 - j / h, r = Math.max(0, Math.round(w * k)), cx = Math.round(x + lean * j / h);
        dot('#2c58aa', cx - r, y - j, 2 * r + 1);
        dot('#62c8f4', cx - r, y - j, r + 1);
        dot(j > h * 0.6 ? '#ffffff' : '#a6ecff', cx - r, y - j);
      }
    };
    const cell = (kind, size, f, paint) => {
      g.save(); g.translate((size * 4 + f) * W + W / 2, this.rows[kind] * H + H - 8);
      g.beginPath(); g.rect(-W / 2, 8 - H, W, H); g.clip(); paint(); g.restore();
    };
    this.sizes.forEach(([bw, bh], z) => {
      for (let f = 0; f < 4; f++) {
        // Shards grip the feet and leave the face readable. A glint climbs one shard per frame.
        cell('ice', z, f, () => {
          const n = 4 + z * 2;
          for (let i = 0; i < n; i++) {
            const u = i / (n - 1) * 2 - 1, h = Math.round(bh * (0.22 + 0.16 * noise(i + z * 9) + 0.12 * Math.abs(u)));
            shard(u * bw, 3 - Math.abs(u) * 3, h, 1.4 + z * 0.6, u * 4);
            if (i % 4 === f) {
              const x = Math.round(u * (bw + 2)), y = Math.round(3 - Math.abs(u) * 3 - h * 0.7);
              dot('#ffffff', x - 2, y, 5); dot('#ffffff', x, y - 2, 1, 5);
            }
          }
          for (let i = 0; i < 3 + z; i++) dot('#dcfbff', (noise(i + 31) * 2 - 1) * bw, -bh * (0.35 + 0.6 * noise(i + 57)) + f, 1, 1 + i % 2);
        });
        // Short arcs climb the sides of the body and jump to a new place every frame.
        cell('zap', z, f, () => {
          for (let i = 0; i < 2 + z; i++) {
            const q = f * 7 + i * 3 + z * 41, s = (i + f) % 2 ? 1 : -1;
            let x = s * bw * (0.8 + 0.4 * noise(q)), y = -bh * 0.55 * noise(q + 1);
            for (let j = 0; j < 4 + z; j++) {
              const u = x + (j % 2 ? s : -s) * (2 + noise(q + j + 5) * 3), v = y - 2 - noise(q + j + 11) * (2 + z);
              line('#2b7be0', x, y + 1, u, v + 1); line('#8ff6ff', x, y, u, v); x = u; y = v;
            }
            dot('#ffffff', x - 1, y); dot('#ffffff', x, y - 1, 1, 3); dot('#ffffff', x + 1, y);
          }
          line('#47f7ff', -bw + f * 2, 2, -bw + 4 + f * 2, 3); line('#47f7ff', bw - f * 2, 2, bw - 4 - f * 2, 3);
        });
        // Separate licks at the feet, hip and shoulder, each on its own beat.
        cell('burn', z, f, () => {
          const n = 3 + z;
          for (let i = 0; i < n; i++) {
            const u = i / (n - 1) * 2 - 1, y0 = i % 2 ? -bh * 0.42 : 1, h = 6 + z * 3 + Math.round(4 * Math.abs(Math.sin(f * 0.785 + i * 1.9)));
            for (let j = 0; j < h; j++) {
              const k = 1 - j / h, r = Math.round((1.8 + z * 0.7) * Math.min(1, k * 1.5)), x = Math.round((i % 2 && n % 2 ? u * bw + bw * 0.55 : u * bw * 0.9) + Math.sin(j * 0.7 + f * 1.57 + i) * j / h * 3);
              dot('#e32e14', x - r, y0 - j, 2 * r + 1);
              if (r > 0 && k > 0.25) dot('#ff8a14', x - r + 1, y0 - j, 2 * r - 1);
              if (k > 0.55) dot('#ffe546', x, y0 - j);
            }
          }
        });
      }
    });
    // Nova crystals: three heights, each with rise, hold, glint and break frames (24x24, foot at 12,21).
    for (let z = 0; z < 3; z++) for (let f = 0; f < 4; f++) {
      g.save(); g.translate((z * 4 + f) * 24 + 12, H * 3 + 21);
      const h = [7, 11, 16][z];
      if (f < 3) {
        const k = f ? 1 : 0.55;
        if (z) { shard(-3, 1, Math.round(h * 0.55 * k), 1.2, -2); shard(3, 1, Math.round(h * 0.45 * k), 1, 2); }
        shard(0, 0, Math.round(h * k), 1.4 + z * 0.5, z === 1 ? 1 : 0);
        if (f === 2) { dot('#ffffff', -2, -h + 3, 5); dot('#ffffff', 0, -h + 1, 1, 5); }
      } else for (let i = 0; i < 4 + z * 2; i++) {
        const x = (noise(i + z * 17) * 2 - 1) * (4 + z * 2), y = -noise(i + 71) * h;
        dot(i % 2 ? '#a6ecff' : '#ffffff', x, y, 1 + i % 2, 1); dot('#3a8bd8', x, y + 1);
      }
      g.restore();
    }
    // Unit positions for three loose rings, sorted back to front once.
    for (const [q, n, z] of [[0.38, 6, 0], [0.68, 9, 1], [0.97, 18, 2]]) for (let i = 0; i < n; i++) {
      const a = (i + noise(i + n) * (z === 2 ? 0.3 : 0.6)) / n * Math.PI * 2, r = q + (noise(i * 3 + n) - 0.5) * (z === 2 ? 0.02 : 0.12);
      this.crystals.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.62, r, z, i });
    }
    this.crystals.sort((a, b) => a.y - b.y);
  },
  // Which stun, if any, the body should show. A short jolt does not stop a heavy's swing, so never paint a live slam as held.
  held(e) {
    if (!(e.stun > 0) || !e.stunFx || e.dead || (e.type === 'enforcer' && e.state !== 'walk')) return '';
    return e.stunFx;
  },
  // Frozen bodies stop mid-step. Bosses shrug it off and keep moving.
  pose(e, sprite) {
    if (e.boss || this.held(e) !== 'ice') { e.iceSpr = null; return sprite; }
    return (e.iceSpr ||= sprite);
  },
  tint(g, e, s, x, y) {
    if (this.held(e) !== 'ice' || (!Visual.level && G.enemies.length >= 75)) return; // crowds on Low keep only the shards
    g.globalAlpha = Math.min(0.5, e.stun * 2);
    g.drawImage(e.flip ? s.xf : s.xc, Math.round(x) - (e.flip ? s.w - s.ox : s.ox), Math.round(y) - s.oy);
    g.globalAlpha = 1;
  },
  draw(g, e, x, y, t) {
    const fx = this.held(e);
    if (fx) this.stamp(g, fx, e, x, y, t * (fx === 'ice' ? 6 : 16), Math.min(1, e.stun * 5));
    if (e.burn > 0 && !e.dead) this.stamp(g, 'burn', e, x, y, t * 11, Math.min(0.9, e.burn * 4));
  },
  stamp(g, kind, e, x, y, f, alpha) {
    const { W, H } = this, z = e.boss ? 2 : e.r > 9 ? 1 : 0;
    // Offset by the entity's own clock so a crowd does not flicker in step.
    const i = z * 4 + (Math.floor(f + e.x * 0.13) & 3);
    g.globalAlpha = alpha;
    g.drawImage(this.sheet, i * W, this.rows[kind] * H, W, H, Math.round(x) - W / 2, Math.round(y) + 8 - H, W, H);
    g.globalAlpha = 1;
  },
  // The front reaches full radius in the first 0.3 s, as before. Crystals stand behind it, then break.
  nova(g, r) {
    const age = r.t, front = easeOut(Math.min(1, age / 0.3)), end = r.life;
    if (age < 0.36) {
      g.globalAlpha = Math.min(1, (0.36 - age) * 8);
      g.fillStyle = '#81caff'; pxRing(g, r.x, r.y, r.max * front, 0.62);
      g.fillStyle = '#ffffff'; pxRing(g, r.x, r.y, r.max * front * 0.96, 0.62, 3);
    }
    for (const c of this.crystals) {
      if (c.r > front + 0.03 || (!Visual.level && c.i % 2)) continue;
      const left = end - age - (c.i % 3) * 0.04;
      if (left <= 0) continue;
      const f = left < 0.12 ? 3 : front - c.r < 0.08 && age < 0.3 ? 0 : (Math.floor(age * 14) + c.i) % 5 === 0 ? 2 : 1;
      g.globalAlpha = f === 3 ? left / 0.12 : 0.92;
      g.drawImage(this.sheet, (c.z * 4 + f) * 24, this.H * 3, 24, 24, Math.round(r.x + c.x * r.max) - 12, Math.round(r.y + c.y * r.max) - 21, 24, 24);
    }
    g.globalAlpha = 1;
  }
};
