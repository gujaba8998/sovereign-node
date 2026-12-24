'use strict';
// Rendering-only support lifecycle. No gameplay timers, random numbers, or
// particle slots are consumed. A cast may coexist with an emergency rescue.
const CrewFX = {
  active:[], pool:[], poses:{}, limit:14,
  bake() {
    CrewArt.bake();
    // Extend the original walk silhouettes for reach, recoil and recovery.
    const painters={ped:paintPed,jakk:paintJakk,piranya:paintPiranya,chit:paintChit,ek:paintEk,tum:paintTum};
    for(const [id,paint] of Object.entries(painters)){
      this.poses[id]=[0,1,2].map(f=>{
        const fish=id==='piranya', p=new Pnt(36,38), base=paint(0,false,fish && f!==2);
        const y0=37-(fish?25:31), reach=[1,4,2][f];
        for(let y=0;y<base.h;y++) for(let x=0;x<base.w;x++){
          if((id==='jakk'||id==='ek'||id==='chit') && x>=15 && y>=14 && y<=22)continue;
          const lean=fish?(y<17?reach:1):y<15&&id==='tum'?f===1?2:1:0;
          p.set(8+x+lean,y0+y,base.get(x,y),base.e[y*base.w+x]);
        }
        if(id==='ped'){
          for(const d of [-1,1]){
            // Open arms, gold bangles and twin trails of prayer beads.
            for(let j=0;j<6;j++) {
              const x=18+d*(5+j),y=22-Math.round(j*reach/4);
              p.rect(x,y,2,4,j<4?C.PNK:C.SK2);p.set(x,y+3,C.PNK0);
              if(j===4)p.rect(x,y,2,4,C.OR2);
              p.set(18+d*(6+j),28+Math.round(Math.sin(j*.7)*2),C.OR3,true);
            }
          }
          p.rect(16,22,4,2,C.PNK0);p.set(18,22,C.OR3,true);
        } else if(fish){
          // Swept dorsal and tail fins.
          for(let j=0;j<8;j++){
            p.rect(7+j,9+Math.floor(j*.5),1,3,C.OR1);
            p.set(7+j,9+Math.floor(j*.5),C.OR3,true);
            p.rect(6+j,27+Math.round(Math.sin(j*.83)),1,4,C.BTC);
            p.set(6+j,28,C.OR3,true);
          }
        } else if(id==='tum'){
          for(let j=0;j<6;j++)p.set(13+j,13,C.RD2,true);
          p.set(16,13,C.WHITE,true);p.set(21,23,C.OR3,true);
        } else {
          const x=24+reach,y=21-(f===1?1:0);
          p.rect(22,y,reach+3,4,id==='jakk'?C.PALE:id==='ek'?C.BLU:C.MID);
          p.rect(x,y,3,3,id==='jakk'?C.WHITE:C.SK2);
          if(id==='jakk'){
            p.rect(13,14,10,1,C.MAG); p.set(20,14,C.WHITE,true);
            p.rect(x-2,y-1,3,5,C.PU1);p.rect(x-1,y,2,3,C.MAG);p.set(x,y,C.WHITE,true);
            p.rect(x+2,y-1,3,1,C.WHITE);p.rect(x+2,y+3,3,1,C.WHITE);
          } else if(id==='chit'){
            p.rect(x,y-6,5,7,C.BTC);p.rect(x+1,y-5,1,6,C.OR3);
            p.rect(x,y-7,5,2,C.WHITE);p.rect(x+1,y-8,2,1,C.WHITE);
            p.set(x+4,y-1,C.OR3,true);p.set(21,14,C.WHITE,true);
          } else {
            p.rect(x,y-3,2,5,C.PALE);p.rect(x,y-4,5,3,C.SL5);
            p.rect(x,y-4,5,1,C.WHITE);p.rect(x+4,y-3,3,1,C.CY);
            p.set(x+6,y-3,C.WHITE,true);p.set(21,14,C.CY2,true);
          }
        }
        return mkSpr(p.outline(C.K),18,37);
      });
    }
    for(const id of Object.keys(this.poses)) {
      const a=id==='tum'?ATLAS.tum:ATLAS.crew[id];
      for(const s of [...a.idle,...a.walk,...this.poses[id]]) this.rim(s,id);
    }
    for(let i=0;i<this.limit;i++) this.pool.push({});
  },
  // Reuse the existing emissive pass and mirrored frames for a fine rim at night.
  rim(s,id) {
    for(const [key,base] of [['e','c'],['ef','f']]){
      const img=s[base], {w,h}=s, a=img.getContext('2d').getImageData(0,0,w,h).data;
      s[key] ||= mkCanvas(w,h)[0];
      const g=s[key].getContext('2d');g.save();
      g.globalCompositeOperation='destination-over'; g.fillStyle=CrewArt.accents[id];
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const j=(y*w+x)*4+3;
        if(a[j] && (!y || !a[j-w*4] || ((!x||!a[j-4]) && y%4!==3)))g.fillRect(x,y,1,1);
      }
      g.globalAlpha=.53;g.drawImage(img,0,0);g.restore();
    }
  },
  reset() {
    while(this.active.length)this.pool.push(this.active.pop());
    G.ekBeams=[];
  },
  emit(id,x,y,duration,scale=1) {
    if(!this.pool.length)return;
    const a=this.pool.pop();
    a.id=id;a.x=x;a.y=y;a.age=0;a.duration=duration;a.scale=scale;
    this.active.push(a);
  },
  tick(dt) {
    for(let i=this.active.length-1;i>=0;i--) {
      const a=this.active[i];
      if((a.age+=dt)>=a.duration) {
        const tail=this.active.pop(); if(i<this.active.length) this.active[i]=tail;
        this.pool.push(a);
      }
    }
    if(G.crew?.cast>0)G.crew.cast-=dt;
    if(G.tum?.cast>0)G.tum.cast-=dt;
  },
  cast(k) { k.cast=.32; },
  sprite(k,id,t) {
    if(k.cast>0) return this.poses[id][k.cast>.255?0:k.cast>.13?1:2];
    const a=id==='tum'?ATLAS.tum:ATLAS.crew[id];
    return k.moving?a.walk[Math.floor(t*(id==='piranya'?12:8))%4]:a.idle[Math.floor(t*2)%2];
  },
  targetY(e) {
    return e.y-(e.z||e.hz||0)-(e.boss?(e.type==='printer'?19:33):e.type==='enforcer'?17:9);
  },
  // Keep the bite area and simultaneous rescue names clear of hit numbers.
  label(g,k,id) {
    const tum=id==='tum', below=id==='piranya' || (id==='chit' && G.pShield && G.pShield.t>59) || (tum && G.crew && Math.abs(G.crew.x-k.x)<55 && Math.abs(G.crew.y-k.y)<19);
    const y=Math.round(k.y)+(below?8:-41), x=Math.round(k.x);
    const name=tum?'AJARN TUM':CREW[id].name;
    const w=Math.round(textW(name)*.5)+4;
    g.fillStyle='#050a19cf';g.fillRect(x-w,y-2,w*2,11);
    g.fillStyle=CrewArt.accents[id];g.fillRect(x-w,y-2,1,11);g.fillRect(x+w,y-2,1,11);
    text(g,name,x,y,tum?C.OR3:CREW[id].col,'c');
  },
  // Ground seals stay below scenery, operators, enemies and attack telegraphs.
  ground(g,t,visible) {
    const k=G.crew;
    if(k && visible(k.x,k.y)) {
      if(k.id==='piranya' && k.moving && k.state!=='leave'){
        g.save();g.translate(Math.round(k.x),Math.round(k.y-8)); if(k.flip)g.scale(-1,1);
        CrewArt.draw(g,'jet',t*25%10,-9,0,.88);g.restore();
      }
      if(k.state==='help'){
        g.fillStyle=CrewArt.accents[k.id]; g.globalAlpha=.7;
        pxRing(g,k.x,k.y,11,.34,3);g.globalAlpha=1;
      }
    }
    for(const a of this.active) if((a.id==='ped'||a.id==='tum') && visible(a.x,a.y,100)){
      const u=a.age/a.duration;
      if(a.id==='ped') CrewArt.draw(g,'ped',u*10,a.x,a.y,.95*(1-u**3),1.48);
      else {
        CrewArt.draw(g,'tum',u*10,a.x,a.y,Math.min(1,(1-u)*3),a.scale);
        const r=Math.round(90*(1-(1-u)**4));
        g.globalAlpha=.9*(1-u);
        g.fillStyle='#ffd663';pxRing(g,a.x,a.y,r,.62,5);
        g.fillStyle='#ff742e';pxRing(g,a.x,a.y,r*.89,.62,3);g.globalAlpha=1;
      }
    }
  },
  // This runs once per visible affected hostile from the existing draw queue.
  status(g,e,t) {
    if(e.dead)return;
    const x=Math.round(e.x),y=Math.round(this.targetY(e));
    if(e.web>0) {
      // A compact marker replaces dense overlapping webs at the lowest tier.
      if(Visual.level===0 && !e.boss && G.enemies.length>=75){
        g.fillStyle='#d3adff';pxLine(g,x-4,y-4,x+4,y+4);pxLine(g,x-4,y+4,x+4,y-4);
        g.fillStyle='#ffffff';g.fillRect(x-1,y-1,3,3);
      } else CrewArt.draw(g,'net',(t*9)%10,x,y,Math.min(.78,e.web*2),e.boss?1.54:e.r>9?1.1:.78);
    }
    if(e.exposed>0) {
      const top=y-(e.boss?27:e.type==='enforcer'?22:17);
      CrewArt.draw(g,'expose',t*10%10,x,top,Math.min(1,e.exposed*3),.85);
      g.fillStyle='#062639';g.fillRect(x-8,top+7,16,2);
      g.fillStyle='#6cffe1';g.fillRect(x-8,top+7,Math.ceil(16*e.exposed/EXPOSE_T),1);
    }
  },
  // Helix or twin ray. A bounded number of screen-space segments at Low.
  beam(g,x,y,ex,ey,t,k,drill) {
    const dx=ex-x,dy=ey-y,d=Math.max(1,Math.hypot(dx,dy)),tier=Visual.level;
    const edge=drill?'#08fff1':'#ff682a', deep=drill?'#0087d8':'#e61b4c';
    g.globalAlpha=k*.68;g.fillStyle=deep;pxLine(g,x-1,y-1,ex-1,ey-1,3);
    g.globalAlpha=k; g.fillStyle='#fffbe7';pxLine(g,x,y,ex,ey);
    const steps=Math.ceil(d/(tier?3:6));
    for(let side=-1;side<=1;side+=2){
      let lx=x,ly=y;
      for(let i=1;i<=steps;i++) {
        const q=i/steps,w=side*(drill?Math.sin(q*d*.31-t*42)*4:2.8)*Math.sin(q*3.14);
        const u=x+dx*q-w*dy/d,v=y+dy*q+w*dx/d;
        g.fillStyle=side>0?edge:deep;
        pxLine(g,lx,ly,u,v);lx=u;ly=v;
      }
    }
    g.globalAlpha=1;
    CrewArt.draw(g,'nova',t*45%5,ex,ey,k,.73);
  },
  tracer(g,b,web,t) {
    const x=Math.round(b.x),y=Math.round(b.y), span=Math.min(web?1-b.life:.9-b.life,.115);
    const dx=b.vx*span,dy=b.vy*span;
    g.fillStyle=web?'#9847f2':'#ff772a';pxLine(g,x-dx,y-dy,x,y,2);
    g.fillStyle=web?'#f4d6ff':'#ffef8c';pxLine(g,x-dx,y-dy,x,y);
    for(let i=1;i<=4;i++){
      const w=Math.sin(t*20+i*2)*3;
      g.fillRect(Math.round(x-dx*i*.24+w),Math.round(y-dy*i*.24-w),2,2);
    }
    CrewArt.draw(g,web?'net':'cap',web?t*18%10:b.spin%10,x,y,1,web?.47:.78);
  },
  ward(g,p,t) {
    const f=t*12%10;
    if(G.dharmaT>0) CrewArt.draw(g,'heal',f,p.x,p.y-9,.74,.83);
    else if(G.beerT>0) CrewArt.draw(g,'fizz',f,p.x,p.y-8,.79,.85);
    if(G.pShield?.hp>0) {
      const v=G.pShield.hp/G.pShield.max, n=Math.ceil(10*v);
      CrewArt.draw(g,'guard',f,p.x,p.y-11,.32+.48*v);
      for(let i=0;i<10;i++){
        g.fillStyle=i<n?'#ffdc6c':'#683b22';
        g.fillRect(Math.round(p.x)-14+i*3,Math.round(p.y)+7,2,2);
      }
    }
  },
  draw(g,t,visible) {
    const k=G.crew, tier=Visual.level, p=G.player;
    if(G.hodlT>0) for(const n of G.nodes) if(n.state==='alive' && visible(n.x,n.y))
      CrewArt.draw(g,'lock',t*11%10,n.x,n.y-19,Math.min(.94,G.hodlT*2));
    if(p.dead<=0)this.ward(g,p,t);
    if(G.pint) CrewArt.draw(g,'fizz',t*12%10,G.pint.x,G.pint.y-10,.96,.82);
    if(G.gift) CrewArt.draw(g,'nova',t*9%10,G.gift.x,G.gift.y-12,.66);
    if(k && k.state==='help' && k.cd>0 && k.cd<.26 && k.id!=='piranya'){
      const r=1-k.cd/.26,x=k.x+(k.flip?-7:7),y=k.y-16;
      g.fillStyle=CrewArt.accents[k.id];pxRing(g,x,y,2+5*(1-r),1,2);
      g.fillStyle='#ffffff';g.fillRect(Math.round(x),Math.round(y),2,2);
    }
    for(const w of G.webs)this.tracer(g,w,true,t);
    for(const c of G.caps)this.tracer(g,c,false,t);
    for(const b of G.ekBeams) this.beam(g,b.x0,b.y0,b.e.x,this.targetY(b.e),t,Math.min(1,b.t*9),true);
    for(const b of G.lasers) this.beam(g,b.x0,b.y0,b.x1,b.y1,t,Math.min(1,b.life*13),false);
    for(const a of this.active){
      if(a.id==='tum'||!visible(a.x,a.y,78))continue;
      const u=a.age/a.duration, alpha=Math.min(1,(1-u)*3), f=u*10;
      if(a.id==='ped') {
        // Petals fan upward from the healer. Keep the centre clear for the face.
        for(let i=-1;i<=1;i+=2) CrewArt.draw(g,'heal',f,a.x+i*(12+u*21),a.y-10-u*28,alpha,.82);
        continue;
      }
      const y=a.y-(a.id==='chit'?u*17:a.id==='heal'?u*10:0);
      CrewArt.draw(g,a.id,f,a.x,y,alpha,a.scale);
      if(tier && (a.id==='piranya'||a.id==='ek'||a.id==='jakk'||a.id==='chit')) {
        g.save();g.globalCompositeOperation='lighter';
        Visual.glow(g,a.x,y,CrewArt.accents[a.id],tier===2?50:38,.33*alpha,29);
        g.restore();
      }
    }
  },
  // Keep simultaneous radio messages away from the reticle, boss and node HUD.
  dialogue(g,t,tk,id,y) {
    y+=62; // below the minimap, which both modes draw since V31
    const x=5, w=Math.min(178,Math.round(VW*.31)), col=CrewArt.accents[id];
    const name=id==='tum'?'AJARN TUM':CREW[id].name;
    const rows=Deck.wrap(tk.msg,9,w-43), h=rows.length>1?42:34;
    g.globalAlpha=Math.min(1,tk.t*4);
    HUD.frame(g,x,y,w,h,col);
    const cy=y+Math.floor(h/2), a=id==='tum'?ATLAS.tum:ATLAS.crew[id];
    CrewArt.draw(g,id,3+t*4%5,x+19,cy,g.globalAlpha*.72,.36);
    const s=a.idle[Math.floor(t*2)%2];
    g.globalAlpha=Math.min(1,tk.t*4);
    g.drawImage(s.c,1,0,18,17,x+6,cy-12,26,25);
    Deck.type(g,name,x+37,y+9,10,col,'left',w-44);
    Deck.type(g,rows[0],x+37,y+22,9,Deck.ink,'left',w-42);
    if(rows.length>1) Deck.type(g,rows.slice(1).join(' '),x+37,y+33,9,Deck.ink,'left',w-42);
    Deck.rect(g,x+2,y+h-2,Math.round((w-2)*tk.t/4),1,col);
    g.globalAlpha=1;
  },
  card(g,id,x,y,t) {
    const a=ATLAS.crew[id], f=t*7%10;
    g.save(); g.beginPath();g.rect(Math.floor(x)-49,y-21,98,38);g.clip();
    CrewArt.draw(g,id,2+Math.floor(f*.6),x,y-2,.78,.8);
    const s=f>6?this.poses[id][1]:a.idle[Math.floor(t*2)%2];
    drawSpr(g,s,x,y+14);drawSprE(g,s,x,y+14);
    g.restore();
  }
};
