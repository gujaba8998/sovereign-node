'use strict';
// Weapon art is drawn once on a CPU-backed atlas. No effect consumes gameplay RNG.
const GUN_ART = {
  pistol:   { edge: '#138bff', hot: '#47f7ff', light: 'cy', icon: 'pulse' },
  smg:      { edge: '#8241ff', hot: '#e8aaff', light: 'vi', icon: 'fork' },
  shotgun:  { edge: '#4b86ff', hot: '#c3eaff', light: 'ice', icon: 'fan' },
  rail:     { edge: '#00b77e', hot: '#7effbf', light: 'mint', icon: 'rail' },
  launcher: { edge: '#f05414', hot: '#ffad44', light: 'am', icon: 'shell' },
  flamer:   { edge: '#e32e14', hot: '#ff7131', light: 'fire', icon: 'flame' },
  minigun:  { edge: '#db800c', hot: '#ffe65b', light: 'or', icon: 'slug' }
};
const Combat = {
  frames: Object.create(null), sheet: null, count: 0,
  flameKeys: Array.from({length: 8}, (_,i) => 'flamer' + i),
  // Four animated phases per stamp. Origin is the muzzle, projectile tip or hit centre.
  bake() {
    const [sheet, g] = mkCanvas(48 * 16, 32 * 8);
    this.sheet = sheet;
    const line = (color, x, y, u, v, size = 1) => {
      g.fillStyle = color; pxLine(g, x, y, u, v, size);
    };
    const dot = (color, x, y, w = 1, h = 1) => {
      g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const stamp = (name, paint) => {
      this.frames[name] = this.count;
      for (let i = 0; i < 4; i++) {
        const n = this.count++;
        if (n >= 128) throw Error('Combat atlas full');
        g.save(); g.translate(n % 16 * 48 + 24, (n >> 4) * 32 + 16);
        g.beginPath(); g.rect(-24, -16, 48, 32); g.clip();
        paint(i, i % 2 ? -1 : 1);
        g.restore();
      }
    };
    const white = '#fffef4';
    for (const [id, art] of Object.entries(GUN_ART)) {
      const { edge, hot, icon } = art;
      // Rail is hitscan. Cache eight flame directions to avoid rotating every overlapping lick.
      const projectile = (i, s) => {
        if (icon === 'pulse') {
          // Split blue wake and turquoise lens.
          for (const d of [-1,1]) {
            line(edge, -17, d*2, -7, d*2); line(hot, -7, d*2, -2, 0);
          }
          dot(edge, -12, 0, 11); dot(hot, -4, -2, 5, 5);
          dot(white, -5, 0, 7); dot(white, -2, -1, 3, 3);
          dot(hot, -10 - i, -3, 2); dot(hot, -10 - i, 3, 2);
        } else if (icon === 'fork') {
          line(edge, -16, s*3, -9, -s*2, 2);
          line(hot, -9, -s*2, -7, s*2, 2);
          line(hot, -7, s*2, 0, -s, 2);
          line(white, -5, s, 1, -s); line(edge, -11, s, -14, -s*3);
        } else if (icon === 'fan') {
          line(edge, -11, 0, 0, 0); dot(hot, -5, -1, 4, 3); dot(white, -4, 0, 6);
          dot('#8edfff', -7, s, 2); dot('#83bbff', -3, -2, 1, 5);
        } else if (icon === 'shell') {
          // Smoke breaks into discrete puffs, with a glowing fuse behind the round.
          for (let j = 0; j < 4; j++) {
            g.globalAlpha = 0.65 - j * 0.13;
            dot('#c0af9d', -9 - j * 4, -2 - ((j + i) % 3), 4+j, 3+j);
          }
          g.globalAlpha = 1; dot('#0c0b16', -7, -4, 9, 9);
          dot(edge, -6, -3, 8, 7); dot('#55313c', -5, -2, 4, 5);
          dot(hot, -2, -3, 2, 7); dot(white, -4, -2, 5);
          line(hot, -7, 0, -11 - i, s); dot(white, -9, 0, 3); dot(hot, -14, -3*s, 2);
        } else if (icon === 'flame') {
          // One lick per real piercing projectile. Blue ignition, yellow core, curling red tip.
          const size = 3 + i * 2;
          for (let j = -8; j <= 10; j++) {
            const h = Math.round(size * (1 - Math.abs(j-1)/10) * (0.85 + Math.sin(j + i)*0.14));
            const y = Math.round(Math.sin(j*0.35 + i)*i*0.72);
            dot(edge, j, y-h, 1, h*2+1);
            if (h > 1) dot('#ff8a14', j, y-h+1, 1, h*2-1);
            if (h > 2 && j < 6) dot('#ffe546', j, y-(h>>1), 1, h);
          }
          line(i < 2 ? white : '#ffb12a', -7, 0, 1, -s, 2);
          line(hot, 5, -s*3, 11+i, -s*5); dot('#ffdf70', 12, s*3);
        } else if (icon === 'slug') {
          dot(edge, -20, 0, 20); dot(hot, -13, 0, 14, 2);
          dot(white, -6, 0, 7); dot(hot, -17, 2*s, 6);
        }
      };
      if (icon === 'flame') {
        this.flameKeys.forEach((key, dir) => stamp(key, (i,s) => {
          g.rotate(dir * Math.PI/4); projectile(i,s);
        }));
      } else if (icon !== 'rail') stamp(id, projectile);
      stamp('flash-' + id, (i, s) => {
        const len = [16, 12, 9, 6][i];
        if (icon === 'pulse') {
          for (const d of [-1,1]) {
            line(edge, 1, 0, 5, d*5); line(hot, 5, d*5, len, 0);
            dot(hot, 4, d*7, 2);
          }
          line(white, 0, 0, len, 0, 2);
        } else if (icon === 'fork') {
          for (const d of [-1,1]) {
            line(hot, 0, 0, 5, d*4, 2); line(edge, 5, d*4, 8, d, 2);
            line(white, 8, d, len, d*5);
          }
        } else if (icon === 'fan') {
          for (let j = -2; j <= 2; j++) {
            line(edge, 0, 0, len+3-Math.abs(j)*2, j*4, 2);
            line(white, 0, 0, len-Math.abs(j)*2, j*3);
            dot(hot, len+5, j*5, 2, 2);
          }
        } else if (icon === 'rail') {
          line(hot, 0, -10+i*2, 0, 10-i*2, 2);
          line(white, -3, 0, 18, 0); dot(white, -2, -2, 6, 5);
        } else if (icon === 'shell') {
          for (const d of [-1,1]) {
            line('#dfb98e', 3, d*3, 8+i*2, d*(5+i), 3);
            line(hot, 0, 0, 9, d*3, 2);
          }
          dot(white, 0, -1, len, 3);
        } else if (icon === 'flame') {
          line('#408fff', 0, -1, 8, -1, 3); line('#a4ffff', 1, 0, 11, 0);
          line(white, 8, -1, len, s, 2);
        } else {
          for (let j = -1; j <= 1; j++) {
            const l = j === i%3-1 ? 19 : 7;
            line(edge, 0, j*2, l, j*3, 2); line(hot, 0, j*2, l-2, j*3);
          }
          dot(white, 0, -1, 7, 3);
        }
      });
      stamp('hit-' + id, (i, s) => {
        const r = 3 + i*3;
        if (id === 'pistol' || id === 'rail') {
          g.fillStyle = hot; pxRing(g, 0, 0, r, 1, id === 'rail' ? 2 : 0);
          line(white, -r-3, 0, r+3, 0); line(hot, 0, -r, 0, r);
        } else if (id === 'shotgun') {
          for (let j = 0; j < 6; j++) {
            const a = j * Math.PI / 3, x = Math.cos(a), y = Math.sin(a);
            line(edge, x*r*0.32, y*r*0.32, x*r, y*r, 2);
            line(hot, x*r*0.32, y*r*0.32, x*r, y*r);
            if (i) for (const d of [-1,1]) line(hot, x*r*0.6, y*r*0.6, x*r*0.8-y*d*2, y*r*0.8+x*d*2);
            dot(white, x*r*0.7, y*r*0.7, 2);
          }
        } else if (id === 'launcher') {
          for (let j = 0; j < 9; j++) {
            const a = j*2.4, d = (r+1)*(j%2 ? 1.15 : 0.62);
            const x = Math.cos(a)*d, y = Math.sin(a)*d - i;
            dot(edge, x-3, y-3, 6, 6); dot(hot, x-2, y-2, 4, 4); dot(white, x-1, y-1, 2, 2);
          }
        } else {
          for (let j = -1; j <= 1; j++) {
            const y = j*r;
            if (id === 'smg') {
              line(edge, 0, 0, r*s/2, y/2, 2); line(hot, r*s/2, y/2, -r*s/2, y);
              line(white, -r*s/2, y, -r*s, y);
            } else if (id === 'flamer') {
              line(j ? hot : '#ffce4a', j*3, -i, j*5+s, -r, 2);
            } else {
              line(hot, r*0.2, y*0.2, r*1.3, y); dot(white, r*1.45, y);
            }
          }
        }
        if (!i) dot(white,-2,-2,5,5);
      });
    }
    stamp('coil', i => {
      const h = 5 + i;
      g.fillStyle = '#46fbb7'; pxRing(g, 0, 0, 3, h/3);
      dot(white, -1, -h, 3); dot('#a2ffe7', -1, h, 3);
    });
    stamp('frost', (i,s) => {
      // Drifting cold gas at the barrel after the flash subsides.
      for (let j = 0; j < 8; j++) {
        const x = 2+j*2+i, y = Math.round(Math.sin(j*2.4)*j-i);
        g.globalAlpha = 0.38 - i*0.09;
        dot('#66b9ff', x-1, y-1, 4, 3);
        g.globalAlpha = 0.95 - i*0.22;
        dot('#dcefff', x, y+s);
      }
    });
    stamp('ice', i => {
      const h = 5 + i*3;
      for (let y = 0; y < h; y++) {
        const w = Math.round(3*(1-y/h));
        dot('#5369c4', -w, -y, 2*w+1); dot('#a7eaff', -w, -y, w+1); dot(white, -w, -y);
      }
    });
    stamp('ember', (i,s) => {
      line('#ff4020',-2,0,s*2,-6-i,3);
      line('#ffae26',-1,0,s*2,-5-i,2); dot('#ffe481',0,-2,2,3);
      dot('#ffac35',s*3,-10-i);
    });
  },
  draw(g, name, i, x, y, angle = 0) {
    const n = this.frames[name] + (i & 3);
    x = Math.round(x); y = Math.round(y);
    if (angle) { g.save(); g.translate(x, y); g.rotate(angle); x = y = 0; }
    g.drawImage(this.sheet, n % 16 * 48, (n >> 4) * 32, 48, 32, x-24, y-16, 48, 32);
    if (angle) g.restore();
  },
  muzzle(g, p) {
    if (p.dead > 0 || p.meleeT > 0 || p.lastShot !== p.weapon) return;
    if (p.muzzle <= 0) {
      if (Visual.level && p.weapon === 'shotgun' && p.muzzle > -0.16) {
        const [x,y] = muzzlePos(p);
        this.draw(g, 'frost', Math.floor(-p.muzzle * 25), x, y, p.aim);
      }
      return;
    }
    const [x,y] = muzzlePos(p);
    const i = p.weapon === 'minigun' ? p.barrel : Math.floor((1 - p.muzzle / 0.05) * 4);
    this.draw(g, 'flash-' + p.weapon, i, x, y, p.aim);
  },
  projectile(g, b, x, y) {
    if (b.kind === 'flame') {
      const key = this.flameKeys[Math.round(b.angle * 4/Math.PI) & 7];
      g.globalAlpha = 0.42 + 0.5 * clamp(b.life / 0.34, 0, 1);
      this.draw(g, key, Math.min(3, Math.floor((b.age || 0) * 12)), x, y);
      g.globalAlpha = 1;
    } else this.draw(g, b.wpn, Math.floor(b.life * 28), x, y, b.angle);
  },
  // Reuse a small circular buffer. Extra hits never displace gameplay objects.
  hits: Array.from({length: 24}, () => ({ life: 0 })), cursor: 0,
  reset() {
    this.cursor = 0;
    for (const h of this.hits) h.life = 0;
  },
  hit(id, x, y, angle = 0) {
    if (!GUN_ART[id]) return;
    // Merge overlapping pellets and repeated burn contacts.
    if (id === 'flamer' || id === 'shotgun') {
      for (const h of this.hits) if (h.life > 0.07 && h.id === id && dist2(x,y,h.x,h.y) < 90) return;
    }
    const h = this.hits[this.cursor++ % this.hits.length];
    h.id = id; h.x = x; h.y = y; h.angle = angle;
    h.life = h.max = id === 'launcher' ? 0.32 : id === 'minigun' ? 0.09 : 0.16;
  },
  update(dt) { for (const h of this.hits) if (h.life > 0) h.life -= dt; },
  impacts(g, cx, cy) {
    let budget = 5 + 7 * Visual.level;
    for (let j = 1; j <= this.hits.length && budget; j++) {
      const h = this.hits[(this.cursor + this.hits.length - j) % this.hits.length];
      if (h.life <= 0 || h.x < cx-20 || h.y < cy-20 || h.x > cx+VW+20 || h.y > cy+VH+20) continue;
      const k = 1 - h.life/h.max;
      g.globalAlpha = Math.min(1, 1.6*(1-k));
      this.draw(g, 'hit-' + h.id, Math.floor(k*4), h.x, h.y, h.angle);
      budget--;
    }
    g.globalAlpha = 1;
  },
  // Render in beam space, clipping the double rails and travelling coils at the real collision point.
  rail(g, b) {
    const dx = b.x1-b.x0, dy = b.y1-b.y0, len = Math.round(Math.hypot(dx,dy));
    if (!len) return;
    const k = b.life/b.max, w = Math.min(5, 1 + Math.floor(b.w * k / 2));
    g.save(); g.translate(Math.round(b.x0),Math.round(b.y0)); g.rotate(Math.atan2(dy,dx));
    g.globalAlpha = k*0.28; g.fillStyle = '#19ffa1'; g.fillRect(0,-w-4,len,2*w+9);
    g.globalAlpha = Math.min(1,k*2);
    g.fillStyle = '#38ffad'; g.fillRect(0,-w-1,len,1); g.fillRect(0,w+1,len,1);
    g.fillStyle = '#edfff9'; g.fillRect(0,0,len,1);
    const phase = Math.min(3, w - 1 + Math.round((1-k)*2));
    for (let i = 4 + Math.floor((1-k)*30); i < len - 3; i += Visual.level ? 30 : 60) {
      this.draw(g, 'coil', phase, i, 0);
    }
    g.restore();
  },
  ring(g, r) {
    const k = r.t / r.life, rad = r.max * easeOut(k);
    const n = (r.style === 'nova' ? 8 : 6) * (Visual.level ? 2 : 1);
    g.globalAlpha = Math.min(1, 3 * (1-k));
    if (r.style === 'nova') {
      g.fillStyle = '#81caff'; pxRing(g,r.x,r.y,rad,0.62);
      for (let i = 0; i < n; i++) {
        const a = i * Math.PI * 2 / n;
        this.draw(g, 'ice', Math.min(3,Math.floor(k*6)), r.x+rad*Math.cos(a), r.y+rad*Math.sin(a)*0.62, Math.cos(a)*0.42);
      }
    } else if (r.style === 'emp') {
      g.fillStyle = '#46fff4'; pxRing(g,r.x,r.y,rad,0.62,5);
      for (let i = 0; i < n; i++) {
        const a = i * Math.PI * 2 / n + k*0.7, dx = Math.cos(a), dy = Math.sin(a)*0.62;
        pxLine(g,r.x+dx*(rad-6),r.y+dy*(rad-6),r.x+dx*rad,r.y+dy*rad,2);
      }
    } else {
      // Expanding shock front, with square fragments arcing outward.
      g.fillStyle = PAL[C.OR2]; pxRing(g,r.x,r.y,rad,0.70);
      for (let i = 0; i < n; i++) {
        const a = i * Math.PI * 2 / n;
        const x = r.x+Math.cos(a)*rad, y = r.y+Math.sin(a)*rad*0.7 - 42*k*(1-k);
        g.fillStyle = PAL[i%2 ? C.BTC : C.OR3]; g.fillRect(Math.round(x),Math.round(y),3,3);
      }
    }
    g.globalAlpha = 1;
  },
  // Only the inner ripple and embers move. Keep a single cached outer boundary.
  aura(g, p, radius, t) {
    const color = p.evo.aura ? C.RD2 : C.OR1;
    if (this.boundary?.radius !== radius || this.boundary.color !== color) {
      const x = Math.ceil(radius)+1, y = Math.ceil(radius*0.62)+1;
      const [canvas, ctx] = mkCanvas(2*x+1, 2*y+1);
      ctx.fillStyle = PAL[color]; pxRing(ctx, x, y, radius, 0.62, 2);
      this.boundary = { canvas, radius, color, x, y };
    }
    const b = this.boundary;
    g.drawImage(b.canvas, Math.round(p.x)-b.x, Math.round(p.y)-b.y);
    g.fillStyle = PAL[C.OR2];
    pxRing(g, p.x, p.y, radius*(0.55+0.4*((t*1.5)%1)), 0.62, 3);
    if (!p.evo.aura) return;
    const n = 6 + Visual.level*4;
    g.globalAlpha = 0.78;
    for (let i = 0; i < n; i++) {
      const a = t*1.8 + i*Math.PI*2/n;
      this.draw(g,'ember',Math.floor(t*14)+i,p.x+radius*Math.cos(a),p.y+radius*Math.sin(a)*0.62,0.42*Math.cos(a));
    }
    g.globalAlpha = 1;
  }
};
