'use strict';
// Keep the central aiming area clear. Pixel instruments and digits share the
// game buffer. Only labels and changing values are sent to the type pass.
const HUD = {
  frame(g,x,y,w,h,col) {
    // World labels in Thai are drawn after the pixel canvas. Cull any that
    // would cross the instrument, even if the left edge starts outside it.
    for(let i=TXQ.length-1;i>=0;i--) {
      const q=TXQ[i];
      if(!q.ui && q.x<x+w && q.x+q.w>x && q.y<y+h && q.y+9*q.sc>y) TXQ.splice(i,1);
    }
    Deck.rect(g,x,y,w,h,'rgba(5,12,26,.93)');
    Deck.rect(g,x,y,2,h,col);
    Deck.rect(g,x+2,y+h-1,w-2,1,Deck.edge);
  },
  operator(g,t) {
    const p=G.player, D=Deck, id=p.weapon, art=GUN_ART[id];
    const hp=clamp(p.hp/p.maxhp,0,1), low=hp<0.3;
    this.frame(g,5,5,134,53,low?D.warn:art.hot);
    g.drawImage(ATLAS.fx.icoHeart,11,10,9,8);
    bar(g,24,11,60,6,hp,low&&Math.floor(t*5)%2?C.RD:C.RD2,C.RD0,12);
    D.type(g,Math.max(0,Math.ceil(p.hp))+' / '+p.maxhp,133,14,10,low?D.warn:D.ink,'right',45);
    const mag=playerMag(p,id), am=p.ammo[id], reloading=p.reloading>0;
    const name=WEAPONS[id].name+(p.wl[id]>1?' +'+(p.wl[id]-1):'');
    const ink=reloading?D.orange:am/mag<0.25?D.warn:art.hot;
    D.type(g,reloading?'RELOADING':name,11,28,9.5,reloading?D.orange:art.hot,'left',78);
    D.type(g,am+' / '+mag,133,28,9.5,ink,'right',42);
    const cells=reloading?1:Math.min(16,mag), width=122/cells;
    const k=reloading?1-p.reloading/p.reloadMax:am/mag;
    D.rect(g,11,35,122,4,D.edge);
    D.rect(g,11,35,Math.round(122*clamp(k,0,1)),4,ink);
    for(let i=1;i<cells;i++) D.rect(g,10+Math.round(i*width),35,1,4,D.base);
    for(let i=0;i<WEAPON_ORDER.length;i++) {
      const w=WEAPON_ORDER[i], x=11+i*9, on=w===id;
      if(on) D.rect(g,x-1,43,8,11,art.hot);
      text(g,i+1,x+1,45,on?C.MID:p.owned[w]?C.WHITE:C.SL5,'l',1,-1);
    }
    D.type(g,'Q '+(p.emp||0),79,49,9,p.emp?D.cyan:D.soft,'left',20);
    D.type(g,'LV '+p.lvl,133,49,9,D.ink,'right',32);
    let col=0;
    for(const id in SKILLS) {
      const lvl=p.skills[id]; if(!lvl) continue;
      const x=5+col++*34;
      this.frame(g,x,60,32,13,PAL[SKILLS[id].col]);
      text(g,id.slice(0,2)+(p.evo[id]?'*':lvl),x+7,63,p.evo[id]?C.OR3:SKILLS[id].col,'l',1,-1);
    }
  },
  nextHalving(wave) { return 4+3*Math.floor(Math.max(0,wave-1)/3); },
  wave(g,t) {
    const D=Deck, m=VW/2, cx=m-84, playing=G.phase==='wave';
    this.frame(g,cx,5,168,33,D.orange);
    const s=playing?'WAVE '+G.wave:'NEXT '+Math.ceil(Math.max(0,G.interT))+'S';
    D.type(g,s,cx+7,15,11.5,playing?D.ink:D.good,'left',69);
    D.type(g,'BLOCK '+fmtNum(G.height),cx+162,15,10,D.orange,'right',84);
    bar(g,cx+7,27,69,4,G.blockProg,C.BTC,C.BR1);
    const next=this.nextHalving(G.wave);
    D.type(g,'HALVING W'+next,cx+162,29,8.5,playing&&G.wave%3===0?D.warn:D.soft,'right',82);
    const B=G.boss;
    if(!B || B.dead) return;
    const info=BOSS_INFO[B.type], q=B.type==='quantum', w=Math.min(220,VW-294), x=m-w/2;
    if(HW.on) { g.save(); g.translate(0,21); }
    const dy=HW.on?21:0; // the hash bar sits between the wave panel and the boss
    this.frame(g,x,41,w,q?36:23,PAL[info.bar]);
    D.type(g,info.name+(B.phase?'  PHASE '+B.phase:''),x+6,49+dy,9.5,PAL[info.col],'left',w-46);
    D.type(g,Math.max(0,Math.ceil(B.hp/B.maxhp*100))+'%',x+w-6,49+dy,9.5,D.ink,'right',32);
    bar(g,x+6,56,w-12,4,B.hp/B.maxhp,B.flash>0?C.WHITE:info.bar,C.MID,18);
    if(q) {
      const k=B.crack/100;
      D.type(g,'KEY CRACK '+Math.floor(B.crack)+'%',x+6,69+dy,8.5,k>0.7?D.warn:PAL[C.PNK],'left',77);
      bar(g,x+86,67,w-92,4,k,k>0.7?C.RD2:C.MAG,C.PU0);
    }
    if(HW.on) g.restore();
  },
  wallet(g) {
    const x=VW-126, D=Deck, day=DayNight.day()>0.5, storm=Weather.kind==='storm';
    this.frame(g,x,5,121,49,D.orange);
    g.drawImage(ATLAS.fx.icoCoin,x+7,9,11,11);
    D.type(g,fmtNum(G.sats)+' SATS',VW-11,15,12,G.satsFx>0?PAL[C.OR3]:D.orange,'right',93);
    D.type(g,fmtSats(G.blockReward())+'/BLK',x+7,29,9,D.soft,'left',49);
    D.type(g,Math.round(G.hashrate())+' TH/S',VW-11,29,9,D.cyan,'right',53);
    D.rect(g,x+7,36,108,1,D.edge);
    g.fillStyle=day?D.orange:D.soft; pxRing(g,x+10,45,3,1);
    D.rect(g,x+8,43,5,5,day?D.orange:D.soft);
    if(!day) D.rect(g,x+10,42,4,5,D.base);
    D.type(g,DayNight.clock(),x+17,45,9,D.ink,'left',30);
    D.type(g,Weather.name(),VW-11,45,9.5,storm?D.warn:D.soft,'right',64);
  },
  nodes(g,t) {
    if(HW.on) return HW.nodePanel(g,t);
    const list=G.nodes.filter(n=>n.state!=='empty'), D=Deck;
    const single=list.length===1, rh=single?25:12, w=174, x=VW/2-w/2;
    const h=rh*list.length+4, y=VH-h-4;
    const low=list.some(n=>n.state==='alive' && n.hp/n.maxHp<0.3);
    this.frame(g,x,y,w,h,low?D.warn:D.orange);
    list.forEach((n,i)=>{
      const top=y+3+rh*i, offline=n.state==='dead', hurt=n.hp/n.maxHp<0.3;
      const hp=Math.max(0,Math.ceil(n.hp)), shield=Math.max(0,Math.ceil(n.shield));
      if(single) {
        g.drawImage(ATLAS.fx.icoNode,x+6,top+1);
        g.drawImage(ATLAS.fx.icoShield,x+6,top+14);
        D.type(g,'NODE',x+17,top+5,9,D.orange,'left',27);
        D.type(g,'SHIELD',x+17,top+17,8.5,D.cyan,'left',32);
        D.type(g,hp,x+w-5,top+5,9.5,hurt?D.warn:D.ink,'right',30);
        D.type(g,shield,x+w-5,top+17,9,D.cyan,'right',30);
      } else {
        const name=n.main?'MAIN':'NODE'+(n.i+1);
        D.type(g,name,x+6,top+5,9,offline?D.warn:D.orange,'left',32);
        if(n.zone!=='normal')text(g,n.zone==='shelter'?'+':'!',x+40,top+1,ZONES[n.zone].col);
        if(offline) { D.type(g,'OFFLINE - REBUILD '+nodeCost(n),x+51,top+5,9,D.warn,'left',117); return; }
        D.type(g,hp,x+w-5,top+5,9,hurt?D.warn:D.ink,'right',29);
      }
      bar(g,x+52,top+1,86,single?6:4,n.hp/n.maxHp,n.hitFx>0?C.WHITE:n.hackFx>0?C.GR:hurt?C.RD2:C.BTC,C.BR1);
      bar(g,x+52,top+(single?14:7),86,single?5:2,n.shield/n.maxShield,n.shieldFx>0?C.WHITE:C.CY,C.CY0);
    });
    return y;
  }
};
