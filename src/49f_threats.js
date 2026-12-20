'use strict';
// V24. Cosmetic cues only. Timers, trajectories, damage and collisions live in the simulation.
const Threat = {
  colors: { red:'#ff475d', mint:'#a9ff74', storm:'#76e9ff', violet:'#ff7cff', gold:'#ffba45', white:'#fff6df' },
  rows: { bolt:0, bill:2, orb:4, pred:6, qbit:8 },
  bake() {
    const [sheet,g] = mkCanvas(16*24,10*24);
    this.sheet = sheet;
    // Each hostile round has a dark keyline, a red danger edge and a unique interior.
    for (const [kind,row] of Object.entries(this.rows)) for (let i=0;i<2;i++) {
      const p = new Pnt(24,24);
      const x=12, y=12;
      if (kind === 'bill') {
        p.rect(x-5,y-3,10,7,C.RD);
        p.rect(x-4,y-2,8,5,C.GR2);
        p.rect(x-3,y-1,6,3,C.GR1);
        p.rect(x-1,y-1,2,3,C.GR2); p.set(x-4+i,y-2,C.WHITE);
        p.line(x-9,y-2,x-6,y-2,C.GR); p.line(x-8,y+1,x-6,y+1,C.GR2);
      } else if (kind === 'orb') {
        p.ell(x,y,4.5,4.5,[C.RD0,C.RD1,C.RD,C.RD2],0.3);
        p.ell(x,y,3,3,[C.RD,C.RD2,C.OR3],0.55);
        p.rect(x-1,y-1,2,2,C.WHITE);
        for(const s of [-1,1]) p.line(x-7,y+s*2,x-3,y+s*(2+i),C.RD);
      } else if (kind === 'qbit') {
        for(let j=-5;j<=5;j++) {
          const h=5-Math.abs(j);
          p.line(x+j,y-h,x+j,y+h,C.RD);
          if(h>0) p.line(x+j,y-h+1,x+j,y+h-1,i ? C.MAG : C.PU1);
        }
        p.line(x-3,y,x+3,y,C.PNK); p.line(x,y-3,x,y+3,C.CY2);
        p.set(x,y,C.WHITE); p.set(x-7,y+i,C.MAG);
      } else {
        const ai = kind==='pred';
        for(const s of [-1,1]) {
          p.thick(x-4,y+s*4,x+3,y,C.RD,C.RD2);
          p.line(x-6,y+s*2,x+1,y,ai?C.CY2:C.OR2);
          if(ai) p.line(x-9,y+s*(3+i),x-7,y+s,C.CY);
        }
        p.line(x-9,y,x+2,y,C.RD); p.line(x-4,y,x+2,y,C.WHITE);
      }
      const icon = p.outline(C.K).toCanvas();
      for(let d=0;d<16;d++) {
        g.save(); g.translate(d*24+12,(row+i)*24+12);
        g.rotate(d*Math.PI/8); g.drawImage(icon,-12,-12); g.restore();
      }
    }
    // All attacks sample the same small set of transparent elliptical wavefronts.
    this.bands = {};
    for (const [name,color] of Object.entries(this.colors)) {
      const [c,h] = mkCanvas(132,84);
      h.fillStyle=color;
      for (let y=-40;y<=40;y++) for (let x=-64;x<=64;x++) {
        const d=Math.hypot(x,y/0.62);
        if(d>64.5 || d<57) continue;
        h.globalAlpha=d>62.5 ? 1 : (d-57)*0.08;
        h.fillRect(66+x,42+y,1,1);
      }
      this.bands[name]=c;
    }
  },
  projectile(g,b,x,y) {
    const row = this.rows[b.kind] + (Math.floor(b.life*12)&1);
    g.drawImage(this.sheet,b.heading*24,row*24,24,24,x-12,y-12,24,24);
  },
  band(g,x,y,r,color,alpha=1) {
    if (r<2) return;
    const w=Math.round(r*1.03125), h=Math.round(r*0.65625);
    g.globalAlpha=alpha;
    g.drawImage(this.bands[color],Math.round(x)-w,Math.round(y)-h,2*w,2*h);
    g.globalAlpha=1;
  },
  // Outer ring holds the exact damage radius. The fuse reaches it at impact.
  warning(g,x,y,r,k,color) {
    x=Math.round(x); y=Math.round(y); k=clamp(k,0,1);
    this.band(g,x,y,r,'red',0.83);
    this.band(g,x,y,r*k,color);
    const dx=Math.round(r), dy=Math.round(r*0.62);
    g.fillStyle=this.colors[k>0.8?'white':color];
    g.fillRect(x-dx,y-1,5,2); g.fillRect(x+dx-4,y-1,5,2);
    g.fillRect(x-1,y-dy,2,4); g.fillRect(x-1,y+dy-3,2,4);
  },
  // Local beam coordinates keep a long volley cheap even on a crowded mobile screen.
  line(g,x,y,ex,ey,col,time,fire=0,width=6,locked=false) {
    const dx=ex-x, dy=ey-y, len=Math.round(Math.hypot(dx,dy));
    if (!len) return;
    g.save(); g.translate(Math.round(x),Math.round(y)); g.rotate(Math.atan2(dy,dx));
    if (fire) {
      const r=Math.ceil(fire*width);
      g.fillStyle=col;
      if (Visual.level) { g.globalAlpha=0.21*fire; g.fillRect(0,-r-4,len,r*2+9); }
      g.globalAlpha=fire*0.54; g.fillRect(0,-r,len,r*2+1);
      g.globalAlpha=Math.min(1,fire*2);
      g.fillRect(0,-r,len,1); g.fillRect(0,r,len,1);
      g.fillStyle='#fff5ee'; g.fillRect(0,-1,len,fire>0.55 ? 3:1);
      for(let i=Math.round((1-fire)*54);i<len-6;i+=Visual.level ? 38:76) {
        g.fillRect(i,-r-1,5,2); g.fillRect(i,r,5,2);
      }
    } else {
      g.globalAlpha=locked ? 0.25 : 0.13;
      g.fillStyle=col; g.fillRect(0,-width,len,2*width+1);
      g.globalAlpha=locked ? 1 : 0.68;
      if (locked) {
        g.fillRect(0,-width,len,1); g.fillRect(0,width,len,1);
        g.fillStyle='#ffe0d8'; g.fillRect(0,0,len,1);
      } else {
        for(let i=Math.floor(time*52)%12;i<len;i+=12) g.fillRect(i,0,Math.min(7,len-i),1);
      }
    }
    g.restore();
  },
  beam(g,b,t) {
    const eye=b.y0!==b.gy0, k=b.life/b.max;
    const col=b.col==='rd'?'#ff254a':b.col==='mg'?'#f64fff':'#4eefff';
    // The Leviathan discharges vertically to the ground, then sweeps the collision line.
    if (eye) this.line(g,b.x0,b.y0,b.gx0,b.gy0,col,t,k,4);
    this.line(g,b.gx0,b.gy0,b.x1,b.y1,col,t,k,eye?8:6);
  },
  burst(g,r) {
    const k=r.t/r.life, rad=r.max*easeOut(k);
    const tag=r.style, cash=tag==='press', ice=tag==='storm';
    const color=cash||tag==='hack'?'mint':ice?this.stormColor():tag==='warp'?'violet':
      tag==='grid'?'storm':tag==='rug'?'gold':tag==='fall'?'white':'red';
    const alpha=clamp(2.4*(1-k),0,1);
    this.band(g,r.x,r.y,rad,color,alpha);
    const count=(tag==='fall'?16:6)*(Visual.level?2:1);
    const tall=tag==='slam'||ice||tag==='fall';
    g.globalAlpha=alpha;
    for(let i=0;i<count;i++) {
      const a=i*2*Math.PI/count + (tall ? 0 : k*0.6), dx=Math.cos(a), dy=Math.sin(a)*0.62;
      const x=Math.round(r.x+dx*rad), y=Math.round(r.y+dy*rad);
      const h=Math.round(k*(1-k)*(tall?62:34)*(i%2 ? 1:0.55));
      g.fillStyle=this.colors[color];
      if (cash) {
        g.fillRect(x-3,y-h,7,4); g.fillStyle=PAL[C.GR1]; g.fillRect(x-2,y-h+1,5,2);
      } else if (tall) {
        pxLine(g,x,y,x+dx*4,y-h,2);
        g.fillStyle='#fff1c6'; g.fillRect(x,y-3,1,4);
      } else {
        g.fillRect(x-1,y-h,3,3); g.fillRect(x-3,y-h+3,2,1);
      }
    }
    g.globalAlpha=1;
  },
  stormColor() {
    return World.stage.id==='sv'?'gold':World.stage.id==='us'?'white':'storm';
  },
  // Orbiting charge markers are decorative. Ground warnings are drawn even on Low.
  charge(g,x,y,r,t,color,n) {
    g.fillStyle=this.colors[color];
    for (let i=0;i<n;i++) {
      const a=t+i*Math.PI*2/n;
      const u=Math.round(x+Math.cos(a)*r),v=Math.round(y+Math.sin(a)*r*0.68);
      g.fillRect(u-1,v-1,3,3);
      if (Visual.level) g.fillRect(Math.round(x+Math.cos(a-0.15)*r),Math.round(y+Math.sin(a-0.15)*r*0.68),2,2);
    }
  },
  decoy(g,e,s,z) {
    // Hologram strips drift apart while the telegraph remains visible.
    const x=Math.round(e.x)-s.ox, y=Math.round(e.y-z)-s.oy, mask=e.flip?s.xf:s.xc;
    const stride=Visual.level?5:10;
    g.globalAlpha=0.43;
    for(let i=0;i<s.h;i+=stride) {
      const dx=(i+Math.floor(e.t*16))%7===0?3:0;
      g.drawImage(mask,0,i,s.w,stride-1,x+dx,y+i,s.w,stride-1);
    }
    g.globalAlpha=1;
    drawSprE(g,s,e.x,e.y-z,e.flip);
  },
  boss(g,e,t) {
    const x=e.x,y=e.y,z=e.z||0,s=e.state;
    const color=e.type==='printer'?'mint':e.type==='cbdc'?'red':e.type==='quantum'?'violet':'storm';
    const core=y-z-(e.type==='printer'?26:e.type==='quantum'?8:36);
    if (e.final) this.charge(g,x,core,32,-t*1.8,'gold',6);
    if (e.type==='printer') {
      if (s==='wind') this.warning(g,x,y,64,1-e.st/0.9,'mint');
      if (s==='print') {
        this.band(g,x,y,25+3*Math.sin(t*12),'mint');
        this.charge(g,x,core,24,t*6,'mint',8);
      }
      if (s==='walk' && e.entered && e.sprayT<0.48) {
        const r=Math.round(11*clamp(1-e.sprayT/0.48,0,1));
        g.fillStyle=this.colors.mint; g.fillRect(Math.round(x)-r,Math.round(y)-15,r*2,2);
      }
    } else if (e.type==='cbdc') {
      if ((s==='beam' && !e.fired) || (s==='dash' && !e.dashing)) {
        const a=Math.atan2(e.lockY-y,e.lockX-x), dash=s==='dash', late=e.st<0.4;
        const length=dash?330*0.55:420;
        const tx=x+Math.cos(a)*length,ty=y+Math.sin(a)*length;
        const ex=dash?clamp(tx,30,WORLD-30):tx, ey=dash?clamp(ty,100,WORLD-30):ty;
        this.line(g,x,y,ex,ey,'#ff3653',t,0,dash?22:8,late);
        if (dash) this.warning(g,ex,ey,64,1-e.st/0.9,'red');
        this.charge(g,x,core,11+e.st*12,t*7,'red',8);
        g.fillStyle='#ff6179'; pxLine(g,x,core,x,y,1,3,Math.floor(t*42));
      } else if (e.dashing) {
        const img=enemySprite(e);
        g.globalAlpha=0.24;
        g.drawImage(e.flip?img.xf:img.xc,Math.round(x-e.dvx*0.06)-img.ox,Math.round(y-z-e.dvy*0.06)-img.oy);
        g.globalAlpha=1;
      }
    } else if (e.type==='ai') {
      if (s==='lattice' && e.lines) {
        const c=e.phase===1?'#5cffff':e.phase===2?'#ff77ff':'#ff3653';
        for (const [x0,y0,x1,y1] of e.lines) this.line(g,x0,y0,x1,y1,c,t,0,6,e.st<0.35);
        this.charge(g,x,core,18+12*e.st,t*6,'storm',10);
      }
      if (s==='predict'||s==='tele'||s==='decoy') {
        this.charge(g,x,core,25,t*5,s==='decoy'?'violet':'storm',8);
        if (s==='tele') this.band(g,x,y,40*e.st*2,'storm');
      }
    } else if (e.type==='quantum') {
      if (e.ghost) {
        const img=enemySprite2(e),gx=Math.round(e.ghost.x),gy=Math.round(e.ghost.y);
        g.globalAlpha=0.28+0.12*Math.sin(10*t);
        g.drawImage(e.flip?img.xf:img.xc,gx-img.ox,gy-Math.round(z)-img.oy);
        g.globalAlpha=1;
        this.band(g,gx,gy,26,'violet'); this.charge(g,gx,gy,26,t*5,'storm',8);
        this.charge(g,x,core,16,-t*6,'violet',6);
      }
      if (s==='entangle'||s==='interfere') {
        this.charge(g,x,core,14,t*6,'violet',4);
        this.charge(g,x,core,19,-t*6,'storm',4);
      }
    }
    if (s==='qring'||s==='ring'||s==='spawn'||s==='spiral') {
      const r=s==='spiral'?24:Math.max(6,8+30*(1-e.st/(s==='spawn'?0.9:0.7)));
      this.band(g,x,y,r,color);
      this.charge(g,x,y,r,t*4,color,s==='spiral'?3:8);
    }
  },
  warnings(g,t,inView) {
    for (const h of G.hazards) {
      if (h.t<0 || !inView(h.x,h.y,34)) continue;
      const bolt=h.kind==='bolt', col=bolt?this.stormColor():'mint';
      this.warning(g,h.x,h.y,h.r,h.t/h.max,col);
      const x=Math.round(h.x), y=Math.round(h.y);
      g.fillStyle=this.colors[col];
      if (bolt) {
        pxLine(g,x+2,y-7,x-2,y-1,2); pxLine(g,x-2,y-1,x+2,y-1,2); pxLine(g,x+2,y-1,x-1,y+5,2);
      } else {
        g.fillRect(x-4,y-3,8,1); g.fillRect(x-4,y+2,8,1); g.fillRect(x-1,y-5,2,10);
      }
    }
    let accents=4+Visual.level*6;
    for (const e of G.enemies) {
      if (e.boss) { this.boss(g,e,t); continue; }
      const x=Math.round(e.x),y=Math.round(e.y);
      if (e.type==='drone' && e.state==='lock') {
        const sy=y-e.z+4, a=Math.atan2(e.lockY-sy,e.lockX-x), late=e.st<0.3;
        const spread=e.elite?1:0;
        for (let i=-spread;i<=spread;i++) {
          const theta=a+i*0.18;
          this.line(g,x,sy,x+Math.cos(theta)*280,sy+Math.sin(theta)*280,'#ff4659',t,0,3,late);
        }
        g.fillStyle='#ff8295'; pxRing(g,e.lockX,e.lockY,late?5:8,1,2);
        g.fillStyle='#fff4e0'; g.fillRect(Math.round(e.lockX)-2,Math.round(e.lockY),5,1);
        g.fillRect(Math.round(e.lockX),Math.round(e.lockY)-2,1,5);
      } else if (e.type==='hacker' && e.hackN && e.state==='hack') {
        const n=e.hackN;
        g.fillStyle='#73e787';
        pxLine(g,x,y-12,n.x,n.y-14,1,3,Math.floor(t*30));
        const k=(e.t*1.8)%1;
        g.fillStyle='#dbffa4';
        g.fillRect(Math.round(lerp(n.x,x,k))-2,Math.round(lerp(n.y-14,y-12,k))-1,4,3);
      } else if (e.type==='enforcer' && e.state==='wind') {
        this.warning(g,x,y,e.elite?60:48,1-e.st/1.05,'gold');
      } else if (e.type==='scam' && e.state==='rug') {
        this.warning(g,x,y,34+8*Math.min(2,Math.floor(e.pump)),1-e.st/1.05,'mint');
      } else if (e.type==='liquidator' && e.state==='slam') {
        this.warning(g,x,y,40,1-e.st/0.6,this.stormColor());
      } else if (e.type==='wraith' && e.atk>0.61 && accents && inView(x,y,24)) {
        const f=(0.8-e.atk)*35, side=e.flip?-1:1;
        g.fillStyle=e.elite?'#ff9eff':'#cbff94';
        for(let i=-1;i<=1;i++) pxLine(g,x+side*(4+f),y-16+i*3,x+side*14,y-9+f+i*3);
        accents--;
      }
    }
  }
};
