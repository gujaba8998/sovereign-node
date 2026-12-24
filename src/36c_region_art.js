'use strict';
// V31. Paint into the existing CPU floor once. The only animated layer is a bounded
// sample of reflections, independent of the area of the coast or number of bridges.
const RegionArt = {
  surface(p,z,x,y,n,g) {
    if (z==='pad') {
      const dx=x-288, dy=y-p.home.y+4, u=Math.abs(dx), v=Math.abs(dy);
      if (p.id==='th') {
        const band=md(y,7);
        if(u>68 || v>58) return md(x+y,10)<5?C.OR2:C.BR1;
        if(u>64 || v>54) return C.BR1;
        return !band || !md(x+13*Math.floor(y/7),38) ? C.BR1 : band===1 ? C.SK0 : C.BR2;
      }
      if(p.id==='jp') {
        const rad=Math.hypot(dx,dy*1.16);
        if(rad>71) return g>.976?C.PNK0:C.PU0;
        if(rad>68 || Math.abs(rad-48)<1) return C.PNK0;
        if(rad>64 || (rad|0)%13===0) return C.PU0;
        return Pnt.rampAt([C.MID,C.SL2,C.SL3,C.SL4],.2+n*.45,x,y);
      }
      if(p.id==='sv') {
        const bevel=Math.max(u-70,v-60,u+v-107);
        if(bevel>0) return C.GR0;
        if(bevel>-3) return C.CY1;
        if(bevel>-6) return C.MID;
        const a=md(dx+Math.floor(y/10)*8,16);
        return a===0 || !md(y,10)?C.MID:Pnt.rampAt([C.CY0,C.CY0,C.SL2,C.SL3],n*.6+g*.15,x,y);
      }
      return;
    }
    if (z==='rigpad' || z==='court' || z==='courtrim' || y<64) return;
    const X=x+p.ox, k=(y>>4)*p.n+(X>>4), v=p.cells[k];
    const f=n*0.54+(g-.5)*.12;
    if (v>=1 && v<=6) return C.MID; // detailed solid/bridge pass follows the district art
    if (p.id==='th') {
      if (v===Terrain.PATH || z==='tile') {
        const row=md(y,10), a=md(x+8*Math.floor(y/10),16);
        return !a || !row ? C.BR1 : row===1 ? C.SK0 : f>.345 ? C.SK0 : C.BR2;
      }
      // Warm packed earth. Cool tones are kept for the khlong so the walkable side reads at a glance.
      return Pnt.rampAt([C.BR1,C.MET,C.SK0,C.MET],.2+f,x,y);
    }
    if (p.id==='jp') {
      if (z==='gravel' || z==='stone') return;
      if (v===Terrain.PATH) {
        const r=Math.hypot(x-288,(y-p.home.y)*1.38);
        if ((r|0)%19===0) return C.SL5;
        if (!md(y,11) || !md(x+9*Math.floor(y/11),18)) return C.SL2;
        return Pnt.rampAt([C.SL2,C.SL3,C.SL4,C.SL5],.16+f,x,y);
      }
      return g>.994 ? C.PNK0 : Pnt.rampAt([C.MID,C.PU0,C.GR0,C.GR1],.14+f,x,y);
    }
    if (p.id==='sv') {
      if (v===Terrain.SAND) {
        const depth=p.shore[X>>4]-y;
        if (depth<12) return g<.3 ? C.SK0 : C.SK;
        return Pnt.rampAt([C.BR2,C.SK0,C.SK,C.SK2],.24+f,x,y);
      }
      if (v===Terrain.PATH) return Pnt.rampAt([C.CY0,C.GR0,C.GR1],.14+f,x,y);
      return Pnt.rampAt([C.MID,C.CY0,C.GR0,C.SK0],.12+f,x,y);
    }
    if (v===Terrain.STREET) {
      const a=p.dx[X], b=p.dy[y];
      if (a<26 && b>=22 && b<=31 && md(x,9)<5 || b<22 && a>=24 && a<=33 && md(y,9)<5) return C.SL6;
      if (a<2 && b>38 && md(y,26)<15 || b<2 && a>36 && md(x,26)<15) return C.OR2;
      if (a===28 && b>32 || b===26 && a>33) return C.SL5;
      return Pnt.rampAt([C.K,C.MID,C.SL1,C.SL2],.15+f,x,y);
    }
    return !md(x,14)||!md(y,12) ? C.SL2 : Pnt.rampAt([C.SL2,C.SL4,C.SL5],.2+f,x,y);
  },
  bake(g,p) {
    const rand=mulberry32(3100+p.n), mist=[], n=p.n, ink='#091125';
    const box=(x,y,w,h,c)=>{ g.fillStyle=c; g.fillRect(x|0,y|0,w|0,h|0); };
    const lamp=(x,y,c,r)=>District.lights.push({x,y,c,r});
    const mark=(x,y,c)=>{ box(x-2,y-3,5,5,ink); box(x-1,y-3,3,3,c); box(x,y-3,1,2,'#fff8c3'); };
    g.save();
    for(let j=4;j<n;j++) for(let i=0;i<n;i++) {
      const k=j*n+i,z=p.cells[k],x=i*16,y=j*16;
      if (!z || z>6) continue;
      const top=p.cells[k-n]!==z, bottom=p.cells[k+n]!==z, left=i>0 && p.cells[k-1]!==z, right=i<n-1 && p.cells[k+1]!==z;
      if (z===Terrain.WATER) {
        const sea=p.id==='sv';
        box(x,y,16,16,sea?(y-p.shore[i]<42?'#167581':'#10445d'):'#0b374d');
        for (let a=0;a<6;a++) box(x+rand()*10,y+rand()*15,2+rand()*5,1,['#1b8791','#126473','#0f5269'][a%3]);
        if (top && sea) {
          for(let u=0;u<16;u++) {
            const h=3+Math.round(1.5*Math.sin((x+u)*.27)+rand());
            box(x+u,y,1,h+5,'#47b3b4'); box(x+u,y,1,h,'#cff9e5');
            if(rand()<.3) box(x+u,y+h+3,1,2,'#a2e9d8');
          }
        } else if (top) {
          box(x,y,16,6,ink); box(x,y,16,2,'#ce8658'); box(x,y+3,16,1,'#6d3d38');
          if (i%3===0) { mark(x+6,y+2,'#ff9446'); lamp(x+6,y+2,'#ff782f',18); }
        }
        if(bottom && j<n-1) { box(x,y+13,16,3,ink); box(x,y+14,16,1,'#cb805a'); }
        if(left) box(x,y,2,16,sea?'#95deda':'#87513b');
        if(right) box(x+14,y,2,16,sea?'#95deda':'#87513b');
        if (!sea && rand()<.115) {
          box(x+3,y+7,9,3,'#186453'); box(x+4,y+6,7,2,'#519454');
          box(x+6,y+4,3,3,'#fc89a6'); box(x+7,y+5,1,2,'#fff4b6');
        }
        if(!sea || top || rand()<.08) mist.push([x+2,y+(top && sea ? 8:5+rand()*6)]);
      } else if(z===Terrain.ACROSS || z===Terrain.PIER) {
        const horizontal=z===Terrain.ACROSS;
        g.save(); g.translate(x,y);
        if(horizontal) g.transform(0,1,1,0,0,0);
        box(0,0,16,16,'#331d27');
        for(let a=0;a<16;a+=4) {
          box(0,a,16,3,rand()<.5?'#a85c39':'#97482d');
          box(0,a,16,1,'#cf8960'); box(rand()*9,a+1,5,1,'#743830');
        }
        for(const s of [0,1]) if(horizontal?(s?bottom:top):(s?right:left)) {
          const u=s?13:0;
          box(u,0,3,16,ink); box(u+1,0,1,16,'#ffc260');
          mark(u+1,8,'#ff9833');
        }
        g.restore();
      } else if(z===Terrain.GARDEN) {
        box(x,y,16,16,'#153237');
        for(let u=0;u<16;u+=4) {
          const h=6+rand()*8;
          box(x+u,y+15-h,3,h,'#276248'); box(x+u,y+15-h,1,h,'#74a359');
          box(x+u,y+11,3,1,'#152832');
          box(x+u,y+16-h,5,2,'#67a064');
          if (rand()<.42) box(x+u,y+14-h,3,2,'#e885aa');
        }
        if(top) { box(x,y,16,3,'#193532'); box(x,y,16,1,'#8fc363'); }
        if(bottom) {
          box(x,y+9,16,7,'#17172e'); box(x,y+10,16,2,'#af7793');
          box(x+1,y+12,7,3,'#4a3c5a'); box(x+10,y+12,6,3,'#594b63');
          if (i%4===1) { mark(x+5,y+12,'#ff76a5'); lamp(x+5,y+12,'#ff5c98',16); }
        }
      } else if(z===Terrain.ROCK) {
        // Foliage crowns the upper slope, the south face exposes blue basalt.
        box(x,y,16,16,'#164539');
        for(let a=0;a<16;a+=3) {
          const h=2+Math.floor(rand()*5);
          if(bottom) {
            box(x+a,y+h,3,16-h,ink);
            box(x+a,y+h,2,13-h,rand()<.5?'#385268':'#4f626e');
            box(x+a,y+h,3,2,'#79968c');
          }
          for(let q=0;q<4;q++) {
            const v=y+rand()*(bottom?h:13);
            box(x+a,v,2+rand()*4,2,rand()<.5?'#286044':'#367440');
          }
          if(top || bottom) box(x+a,y+h-2,3,1,rand()<.5?'#84b758':'#528c43');
        }
        if(bottom) box(x,y+14,16,2,ink);
      }
    }
    for (const b of p.rects) if (b.z===Terrain.BLOCK) {
      const {bx:x,by:y,bw:w,bh:h}=b;
      box(x,y,w,h,ink); box(x+2,y+2,w-4,h-5,'#2e426a');
      box(x+2,y+1,w-4,2,'#b0e0fc'); box(x+2,y+3,2,h-8,'#5b89af');
      const ledge=y+Math.max(6,h-Math.min(47,Math.floor(h*.6)));
      for(let v=y+4;v<ledge-3;v+=9) {
        box(x+5,v,w-8,1,'#1f325a');
        for(let u=x+8;u<x+w-6;u+=14) box(u,v-1,4,1,'#738cb8');
      }
      box(x+2,ledge,w-4,y+h-ledge-2,'#111c36'); box(x+1,ledge,w-2,2,'#6692b6');
      for(let a=6;a<w-6;a+=7) for(let v=ledge+4;v<y+h-4;v+=6) {
        box(x+a,v,4,3,rand()<.52?'#243765':rand()<.5?'#ffbb66':'#54c5f9');
      }
      for(let a=8;a<w-16 && h>=36;a+=27) {
        box(x+a,y+5,14,10,ink); box(x+a,y+4,13,8,'#607594');
        for(let k=0;k<3;k++) box(x+a+2,y+5+k*2,9,1,'#293e60');
      }
      if (h>=64 && w>=48) {
        const u=x+w-24;
        box(u-2,y+6,18,18,ink); box(u,y+7,14,14,'#6c84a1');
        box(u+2,y+9,10,10,'#273559'); box(u+5,y+12,4,4,'#9ab9da');
        for(let a=1;a<14;a+=3) box(u+a,y+7,1,14,'#445577');
      }
      if(w>40 && h>=32) {
        const sign=['#58e2f4','#fd9b55','#5289ff','#f479b3'][(x/16+y/16)%4];
        box(x+6,ledge-1,w-14,2,sign); lamp(x+10,ledge,sign,21);
        mark(x+w-6,y+6,'#ff5858');
      }
    }
    // Handrails, stepping stones and small splashes break up long straight tile edges.
    const center=p.size/2, home=p.home.y;
    if(p.id==='jp') {
      for(const s of [-1,1]) {
        for(let j=0;j<8;j++) {
          const v=home+s*(142+j*5);
          box(center-31,v,62,2,'#192039'); box(center-30,v,60,1,'#9b91a5');
        }
        for(const u of [-34,34]) {
          const y=home+s*163;
          box(center+u-2,y-24,5,48,'#4d182c'); box(center+u,y-24,2,48,'#d34656');
          for(const d of [-22,22]) { mark(center+u,y+d,'#ff76b4'); lamp(center+u,y+d,'#f53880',16); }
        }
      }
      for(let i=0;i<88;i++) {
        const a=rand()*6.28,r=rand()*315+76;
        const x=center+Math.cos(a)*r, y=home+.73*Math.sin(a)*r;
        box(x,y,2,1,'#ec91ac'); box(x+2,y-1,1,1,'#bd668c');
      }
    } else if(p.id==='th') {
      // Paired lanterns bracket the three landings.
      for(const [u,v] of [[-256,2],[256,2],[0,146]]) {
        for(const a of [-1,1]) for(const b of [-1,1]) {
          const x=center+u+a*29,y=home+v+b*29;
          box(x-3,y-8,7,10,ink); box(x-2,y-6,5,6,'#ed6731');
          mark(x,y-4,'#ffd45c'); lamp(x,y-4,'#ff7020',22);
        }
      }
    } else if(p.id==='sv') {
      for(let i=0;i<p.n;i++) {
        const x=16*i,y=p.shore[i];
        if(Math.abs(x-center)<52) continue;
        for(let u=0;u<16;u++) {
          const v=y-1-Math.floor(2*Math.sin((x+u)/8)+rand()*3);
          box(x+u,v,1,2,'#d1af88');
          if(rand()<.45) box(x+u,v+4,1,1,'#fff9d0');
        }
        for(let a=0;a<10;a++) {
          const u=x+rand()*14,v=y-22-rand()*107;
          box(u,v,2,1,rand()<.45?'#875033':'#f3cf99');
        }
      }
      for(const d of [-1,1]) for(let y=p.shore[n/2]+20;y<p.size-10;y+=54) {
        const x=center+43*d;
        mark(x,y,'#77ffe4'); lamp(x,y,'#28fff6',20);
      }
    }
    // Arrival markings face inwards. The two subway stairwells are actual entrances.
    for(const gate of p.gates) {
      const {sx,sy,ex,ey,kind}=gate;
      if (kind==='metro') {
        box(sx-27,sy-12,54,29,ink);
        for(let a=0;a<6;a++) box(sx-21,sy-4+a*3,42,2,a<3?'#304263':'#6785a7');
        box(sx-27,sy-14,54,3,'#5de5cb');
        for(const u of [-25,25]) { box(sx+u-1,sy-10,3,26,'#368b87'); mark(sx+u,sy-11,'#63ffe3'); }
      }
      g.save(); g.translate(ex,ey); g.rotate(Math.atan2(ey-sy,ex-sx));
      for(const d of [-8,0]) for(let u=-6;u<=6;u++) {
        box(d-Math.abs(u),u,4,1,ink);
        box(d-Math.abs(u)+1,u,2,1,gate===p.gates[p.boss]?'#ff637d':'#fcba5f');
      }
      g.restore();
    }
    g.restore(); this.mist=mist;
  },
  // Rasterise only the tiny route diagrams in the selector. Never build eight full floors.
  chart(p,preview=false) {
    const key=preview?'card':'radar';
    if (p[key]) return p[key];
    const [c,g]=mkCanvas(60,60), k=60/p.size;
    const colors={
      th:['#5b463c','#0d1b37','#d39056'], jp:['#664259','#142333','#a48a9c'],
      sv:['#336659','#103753','#63aba8'], us:['#425274','#0a162e','#7792b5']
    }[p.id];
    for(let y=0;y<60;y++) for(let x=0;x<60;x++) {
      const z=p.cells[Math.floor(y*p.n/60)*p.n+Math.floor(x*p.n/60)];
      g.fillStyle=y<64*k?'#17233a':z===1?'#066480':z>=2 && z<=4?colors[1]:
        z===5 || z===6?'#ffba58':z===8?'#c49469':z>=7?colors[2]:colors[0];
      g.fillRect(x,y,1,1);
    }
    const pin=(x,y,r,col)=>{
      const u=clamp(Math.round(k*x-r/2),0,60-r), v=clamp(Math.round(k*y-r/2),0,60-r);
      g.fillStyle='#08111d'; g.fillRect(u-1,v-1,r+2,r+2);
      g.fillStyle=col; g.fillRect(u,v,r,r);
    };
    for(const gate of p.gates) pin(gate.ex,gate.ey,2,gate===p.gates[p.boss]?'#ff586e':'#ffba62');
    if(preview) {
      if(p.hw) for(const [x,y] of HW_MAPS[p.id].rigs) pin(x+p.ox,y,2,'#f7c653');
      for(const o of p.nodes) pin(o.x+p.ox,o.y,o.cost?2:4,o.cost?'#cef4ff':'#20f9fb');
    }
    p[key]=c; return c;
  },
  shimmer(g,p,cx,cy,t,tier) {
    const m=this.mist;
    if (!m || !m.length) return;
    const count=Math.min(m.length,[36,100,220][tier]);
    g.fillStyle='#b6f8ff';
    for(let i=0;i<count;i++) {
      const pt=m[Math.floor(i*m.length/count)],x=pt[0]-cx,y=pt[1]-cy;
      if (x<0 || y<0 || x>VW || y>VH) continue;
      g.globalAlpha=.45+.32*Math.sin(t*3+i);
      g.fillRect(x,Math.round(y+1.8*Math.sin(t*2+i)),p.id==='sv'?9:5,1);
    }
    g.globalAlpha=1;
  },
};
