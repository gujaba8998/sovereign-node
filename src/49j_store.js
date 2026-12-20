'use strict';
// Shop and vault share a two-column picker. Selection never spends a sat.
const Store = {
  groups:[
    ['smg','shotgun','launcher','flamer','minigun','rail'],
    ['turret','buddy','emp','helmet','armor','mags'],
    ['asic','fw','shield','repair','stim','magnet']
  ],
  titles:['ARSENAL','GEAR','UPGRADES'],
  category:0, slot:0, vaultSlot:0, receipt:null,
  layout(vault=false) {
    const w=Math.min(VW-18,564), x=(VW-w)/2, left=x+8, right=x+w-8;
    const grid=Math.floor((w-22)*0.584), info=left+grid+7, detail=right-info;
    const cells=Array.from({length:vault?10:6},(_,i)=>({
      x:left+(i%2)*Math.floor((grid+5)/2),y:(vault?42:74)+Math.floor(i/2)*(vault?35:48),
      w:Math.floor((grid-5)/2),h:vault?31:43
    }));
    const tw=Math.floor((grid-8)/3);
    return {x,y:5,w,h:260,left,right,grid,info,detail,cells,
      tabs:this.titles.map((_,i)=>({x:left+i*(tw+4),y:40,w:tw,h:28})),
      buy:{x:info+6,y:174,w:detail-12,h:34},
      fx:{x:left+92,y:225,w:108,h:32}, close:{x:left,y:225,w:86,h:32},
      deploy:{x:info,y:225,w:detail,h:32}};
  },
  get item() { return SHOP.find(it=>it.id===this.groups[this.category][this.slot]); },
  open() {
    this.slot=0; this.category=0; this.receipt=null;
    G.terminal=true; Audio.ui(); Audio.setMuffle(true);
  },
  status(it,vault) {
    const p=G.player, bank=vault?Meta.d.vault:G.sats;
    const level=vault?Meta.l(it.id):it.lvl?it.lvl():0, max=vault?META_MAX:it.max;
    const price=vault?metaCost(level):it.cost();
    const available=vault?level<max:it.avail(p);
    const blocked=available?null:vault||max||it.id==='emp'?'MAX':
      it.tag?it.tag(p):it.id==='repair'?'NODES AT FULL HP':'FULL HEALTH';
    return {bank,level,max,price,blocked,short:Math.max(0,price-bank)};
  },
  purchase(vault) {
    const it=vault?META_UPG[this.vaultSlot]:this.item;
    const {level,price,blocked,short}=this.status(it,vault);
    if (blocked || short) { Audio.deny(); return; }
    if (vault) {
      Meta.d.vault-=price; Meta.d.lv[it.id]=level+1; Meta.save();
    } else {
      G.sats-=price; it.buy(G.player);
    }
    this.receipt={id:it.id,price,until:performance.now()+1350};
    Audio.buy();
  },
  update(vault) {
    const k=Input.pressed, L=vault?vaultLayout():termLayout();
    const hit=r=>Input.clicked && Deck.hit(r);
    if (k.Escape || hit(L.close) || (!vault && (k.Tab || k.KeyE))) {
      if (vault) G.state='title';
      else { G.terminal=false; Audio.setMuffle(false); }
      this.receipt=null; Audio.ui(); return;
    }
    if (!vault) {
      if (k.KeyB || hit(L.fx)) { Quality.cycle(); Audio.ui(); return; }
      if (k.Enter || k.KeyG || hit(L.deploy)) { Audio.ui(); G.startWave(); return; }
      const step=k.KeyA?-1:k.KeyD?1:0;
      const tab=step?md(this.category+step,3):L.tabs.findIndex((r,i)=>hit(r)||k['Digit'+(i+1)]);
      if (tab>=0) { this.category=tab; this.slot=0; this.receipt=null; Audio.ui(); return; }
    }
    const key=vault?'vaultSlot':'slot', count=L.cells.length;
    const step=k.ArrowLeft?-1:k.ArrowRight?1:k.ArrowUp?-2:k.ArrowDown?2:Input.wheel;
    const sel=step?md(this[key]+step,count):L.cells.findIndex(hit);
    if (sel>=0) { this[key]=sel; this.receipt=null; Audio.ui(); return; }
    if (k.Space || (vault && k.Enter) || hit(L.buy)) this.purchase(vault);
  },
  sprites:new Map(),
  art(it) {
    const id=it.id;
    if (this.sprites.has(id)) return this.sprites.get(id);
    let img;
    if (GUN_ART[id]) img=(['pistol','smg','shotgun'].includes(id)?paintWeapon(id):paintWeapon2(id)).p.toCanvas();
    else if (id==='buddy') img=ATLAS.buddy[0].c;
    else if (id==='turret') img=ATLAS.turret.c;
    else if (id==='helmet') {
      const [c,g]=mkCanvas(12,10); g.drawImage(ATLAS.player[2][0].idle[0].c,5,0,12,10,0,0,12,10); img=c;
    } else {
      const icons={
        emp:['038,04c,1fe,020,0f8,1fc,1dc,1dc,1fc,0f8',C.CY],
        armor:['084,1ce,3ff,36b,1fe,1fe,0fc,0b4,0fc,0fc',C.CY2],
        mags:['000,0cc,0cc,1fe,1fe,1fe,132,1fe,1fe,132',C.OR2],
        asic:['0a8,1fe,3ff,1b6,3b7,1b6,3ff,1fe,0a8,000',C.GR],
        fw:['0fc,102,132,17a,1fe,132,132,102,0fc,000',C.MAG],
        shield:['030,0fc,1fe,1fe,1fe,0fc,0fc,078,030,000',C.CY],
        repair:['084,084,0cc,078,030,078,0ec,1c6,182,000',C.OR2],
        stim:['000,078,078,1fe,1fe,1fe,078,078,000,000',C.RD2],
        magnet:['000,1ce,1ce,000,1ce,1ce,1ce,1fe,0fc,078',C.RD2]
      };
      const [rows,col]=icons[id], p=new Pnt(12,12);
      rows.split(',').forEach((row,y)=>{
        for(let x=0;x<10;x++) if (parseInt(row,16)&(1<<x))
          p.set(x+1,y+1,y<2?C.WHITE:x>5?col:C.SL5);
      });
      img=p.toCanvas();
    }
    this.sprites.set(id,img);
    return img;
  },
  icon(g,it,x,y,w,h) {
    const c=this.art(it), scale=Math.min(w/c.width,h/c.height);
    const iw=Math.round(c.width*scale), ih=Math.round(c.height*scale);
    g.drawImage(c,Math.round(x-iw/2),Math.round(y-ih/2),iw,ih);
  },
  draw(g,vault) {
    const D=Deck,L=vault?vaultLayout():termLayout(),{info:x,detail:w}=L;
    const list=vault?META_UPG:this.groups[this.category].map(id=>SHOP.find(it=>it.id===id));
    const idx=vault?this.vaultSlot:this.slot, item=list[idx], st=this.status(item,vault);
    const accent=vault?D.orange:D.cyan;
    D.dim(g); D.plate(g,L,D.base,D.edge);
    D.rect(g,L.left,5,52,2,accent);
    D.type(g,vault?'COLD VAULT':'SOVEREIGN TERMINAL',L.left+2,22,14,accent,'left',L.grid-86);
    if (!vault) D.type(g,'WAVE PAUSED',L.left+L.grid,23,9,D.soft,'right',84);
    g.drawImage(ATLAS.fx.icoCoin,L.right-99,15,13,13);
    D.type(g,fmtNum(st.bank)+' SATS',L.right,22,13,D.orange,'right',84);
    if (!vault) this.titles.forEach((s,i)=>D.action(g,L.tabs[i],s,this.category===i?'active':'',10.5));
    list.forEach((it,i)=>{
      const r=L.cells[i], on=i===idx, a=this.status(it,vault), hover=!Touch.on && D.hit(r);
      const ink=a.blocked?D.good:a.short?D.soft:D.orange;
      D.plate(g,r,on?'#143446':hover?D.raised:D.inset,on?accent:hover?D.soft:D.edge);
      if(on) D.rect(g,r.x+1,r.y+4,2,r.h-8,accent);
      const tx=r.x+(vault?8:34), ty=r.y+(vault?9:13);
      if (!vault) this.icon(g,it,r.x+18,r.y+21,23,21);
      D.type(g,GUN_ART[it.id]?WEAPONS[it.id].name:it.name,tx,ty,10.5,D.ink,'left',r.x+r.w-tx-4);
      const py=r.y+r.h-(vault?9:12);
      if (a.max) {
        for(let j=0;j<a.max;j++) D.rect(g,tx+j*6,py-2,4,4,j<a.level?accent:'#40546c');
      } else if(!a.blocked) g.drawImage(ATLAS.fx.icoCoin,tx,py-4);
      const val=a.blocked || fmtNum(a.price);
      const offset=a.max?a.max*6+3:a.blocked?0:12;
      D.type(g,val,tx+offset,py,10,ink,'left',r.x+r.w-tx-offset-5);
    });
    D.plate(g,{x,y:40,w,h:173},D.inset,D.edge);
    const mid=x+w/2, receipt=this.receipt;
    if (!vault) {
      g.save();g.globalCompositeOperation='lighter';
      Visual.glow(g,mid,68,GUN_ART[item.id]?.edge||'#1caacd',65,0.34,26);g.restore();
      this.icon(g,item,mid,67,88,36);
    } else {
      D.type(g,'PERMANENT UPGRADE',mid,58,10,D.soft,'center',w-14);
      for(let j=0;j<5;j++) D.rect(g,mid-44+18*j,71,15,6,j<st.level?D.orange:D.edge);
    }
    D.type(g,item.name,mid,96,12,D.ink,'center',w-12);
    const desc=D.wrap(item.desc,10,w-18);
    desc.forEach((s,i)=>D.type(g,s,mid,113+i*12,10,D.soft,'center',w-13));
    if (GUN_ART[item.id] && desc.length<3) {
      const mag=playerMag(G.player,item.id);
      const seconds=fmtSats(WEAPONS[item.id].reload*G.player.reloadMult);
      D.type(g,'MAG '+mag+'   RELOAD '+seconds+'S',mid,143,9.5,D.cyan,'center',w-12);
    }
    const status=st.blocked || (st.short?'NEED '+fmtNum(st.short)+' MORE SATS':
      st.max?'LEVEL '+st.level+' / '+st.max : 'READY TO BUY');
    const purchased=receipt && receipt.id===item.id && performance.now()<receipt.until;
    D.type(g,purchased?'BOUGHT -'+fmtNum(receipt.price)+' SATS':status,mid,162,10,
      purchased||st.blocked?D.good:st.short?D.warn:accent,'center',w-10);
    D.action(g,L.buy,st.blocked || 'BUY  '+fmtNum(st.price)+' SATS',st.blocked||st.short?'off':'main',12);
    D.action(g,L.close,vault?'BACK':'CLOSE');
    if(vault) {
      D.type(g,'BEST WAVE '+Meta.d.best+'  RUNS '+Meta.d.runs,L.left+96,241,10,D.soft,'left',L.grid-96);
      D.type(g,Touch.on?'APPLIES TO EVERY RUN':'ARROWS TO SELECT   SPACE TO BUY',mid,241,9,accent,'center',w-6);
    } else {
      D.action(g,L.fx,Quality.label,'',10);
      D.action(g,L.deploy,'DEPLOY WAVE '+(G.wave+1),'active',12);
    }
    if (!Touch.on && !vault) D.type(g,'A/D TABS   ARROWS SELECT   SPACE BUY   ENTER DEPLOY',VW/2,219,8,D.soft,'center',VW-20);
  }
};
const SHOP_LAYOUT=Store.layout(), VAULT_LAYOUT=Store.layout(true);
function termLayout() { return SHOP_LAYOUT; }
function vaultLayout() { return VAULT_LAYOUT; }
function drawTerminal(g) { Store.draw(g,false); }
function drawVault(g) { Store.draw(g,true); }
