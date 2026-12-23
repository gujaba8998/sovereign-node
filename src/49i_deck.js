'use strict';
// Shared controls use 270-line world coordinates for geometry and native pixels for type.
const Deck = {
  base:'#080f20', inset:'#0c182c', raised:'#162a42', edge:'#365171',
  ink:'#edf7ff', soft:'#b8cde5', cyan:'#60f4ef', orange:'#ffb33c',
  dark:'#261502', good:'#96efae', warn:'#ff9488',
  type(g,value,x,y,size=10,col=this.ink,align='left',limit=VW) {
    const s = tr(String(value));
    TXQ.push({ui:true,s,x,y,size,col,align,limit,a:g.globalAlpha});
  },
  rect(g,x,y,w,h,c) { g.fillStyle=c; g.fillRect(x,y,w,h); },
  plate(g,r,fill,edge) {
    const {x,y,w,h}=r;
    g.fillStyle=edge; g.fillRect(x+2,y,w-4,h); g.fillRect(x,y+2,w,h-4);
    g.fillStyle=fill; g.fillRect(x+2,y+1,w-4,h-2); g.fillRect(x+1,y+2,w-2,h-4);
  },
  dim(g) {
    TXQ.length=0;
    this.rect(g,0,0,VW,VH,'rgba(2,7,18,.81)');
  },
  hit(r) { return inRect(Input.vx,Input.vy,r); },
  action(g,r,label,style='',size=11) {
    const hot=!Touch.on && this.hit(r), primary=style==='main', off=style==='off', active=style==='active';
    const bg=primary ? hot?'#ffcf64':this.orange : off ? this.inset : active?'#123f50':hot?'#20435d':this.raised;
    this.plate(g,r,bg,primary?'#ffda88':off?this.edge:active||hot?this.cyan:this.edge);
    if (primary || active) this.rect(g,r.x+3,r.y+r.h-3,r.w-6,2,primary?'#d96a18':this.cyan);
    if (label) this.type(g,label,r.x+r.w/2,r.y+r.h/2,size,primary?this.dark:active?this.cyan:off?this.soft:this.ink,'center',r.w-10);
  },
  // Cache line breaks in virtual pixels. Thai uses word segmentation when available.
  lines:new Map(),
  wrap(value,size,width) {
    const s=tr(value), key=[s,size,width].join('|');
    if (this.lines.has(key)) return this.lines.get(key);
    let chunks=s.split(/(\s+)/);
    if (TH_RE.test(s)) {
      if (typeof Intl.Segmenter==='function') {
        this.words ||= new Intl.Segmenter('th',{granularity:'word'});
        chunks=Array.from(this.words.segment(s),q=>q.segment);
      } else chunks=Array.from(s);
    }
    _mc.font='600 '+size*4+'px '+TH_FONT;
    const out=[]; let row='';
    for (const part of chunks) {
      if (row && _mc.measureText(row+part).width>width*4) {
        out.push(row.trim()); row='';
      }
      row+=row?part:part.trimStart();
    }
    if (row) out.push(row.trim());
    this.lines.set(key,out);
    return out;
  },
  // Stepped towers in front of a low, two-tone sun. Draw once at boot size.
  skyline() {
    if (this.city) return this.city;
    const [c,g]=mkCanvas(VW,VH), rng=mulberry32(26), x=TITLE_BTN.start.x-12, m=Math.round(x/2);
    const grad=g.createLinearGradient(0,0,0,213);
    grad.addColorStop(0,'#060c1c');grad.addColorStop(0.54,'#132044');
    grad.addColorStop(0.82,'#6e344b');grad.addColorStop(1,'#1c2644');
    g.fillStyle=grad; g.fillRect(0,0,VW,VH);
    for(let i=0;i<250;i++) this.rect(g,Math.floor(rng()*VW),Math.floor(rng()*160),1,1,rng()<0.16?this.soft:this.edge);
    for (let y=-44;y<=44;y++) {
      if (y>0 && y%5===0) continue;
      const r=Math.round(Math.sqrt(44*44-y*y));
      this.rect(g,m-r,163+y,2*r,1,y<0?'#ff983f':'#eb5943');
    }
    for(let a=0;a<3;a++) for(let i=-4;i<VW;) {
      const w=10+Math.floor(rng()*21), h=Math.floor((1-0.46*a*0.4)*(18+rng()*60))+12;
      const b=198+a*8+Math.max(0,50-Math.floor(Math.abs(i+w/2-m)*0.65)), ink=['#30305a','#151d39','#0a1228'][a];
      this.rect(g,i,b-h,w,h,ink); this.rect(g,i+4,b-h-4,w-8,4,ink);
      if (rng()<0.52) {
        this.rect(g,i+6,b-h-15,1,15,ink);
        this.rect(g,i+6,b-h-15,1,1,'#ff896c');
      }
      for(let j=6;j<h-2;j+=5) for(let k=3;k<w-2;k+=5) if(rng()<0.5)
        this.rect(g,i+k,b-h+j,2,2,rng()<0.19?'#f4a057':a===1?'#3190a0':'#435276');
      if (a===2 && rng()<0.5) this.rect(g,i+2,b-h,1,h-8,'#1a7884');
      i+=w+1;
    }
    this.rect(g,0,207,VW,63,this.base);
    g.fillStyle='#163451';
    for(let i=-10;i<=10;i++) pxLine(g,m+i*18,207,m+i*39,265);
    for (const y of [210,216,225,239]) g.fillRect(0,y,VW,1);
    this.city=c;return c;
  },
  title(g,t) {
    const b=TITLE_BTN, x=b.start.x, w=b.start.w, m=Math.round((x-12)/2);
    g.drawImage(this.skyline(),0,0);
    drawZapButton(g,t);
    this.action(g,b.lang,LANG==='th'?'ภาษา: ไทย':'LANG: EN','',10);
    this.action(g,b.fx,Quality.label,'',10);
    this.action(g,b.sound,'AUDIO','active',10);
    this.action(g,b.help,'CONTROLS','',10);
    g.drawImage(LOGO,m-Math.floor(LOGO.width/2),55);
    this.rect(g,m-101,94,202,16,'#091228');
    this.type(g,'A CYPHERPUNK NODE DEFENSE',m,102,10,this.cyan,'center',198);
    this.type(g,'V31 WORLD REIMAGINED',m,44,9,this.orange,'center');
    g.save(); g.globalCompositeOperation='lighter';
    Visual.glow(g,m,194,'#17cfec',89,0.58,30); g.restore();
    for(let i=0;i<4;i++) {
      this.rect(g,m-74+i*4,203+i*4,148-i*8,4,[this.cyan,'#164167','#091628','#203354'][i]);
    }
    g.fillStyle=this.dark;pxRing(g,m,203,52,0.13);
    g.fillStyle=this.cyan;pxRing(g,m,201,54,0.13,3);
    const f=Math.floor(t*4)%4;
    g.save();g.translate(m-12,203);g.scale(3,3);
    const hero=ATLAS.player[0][3].idle[f];
    drawSpr(g,hero,0,0);drawMantle(g,0,0,f,t*11,false,false);
    drawSpr(g,ATLAS.weapons.pistol.frames[0],3,-11);
    g.restore();
    g.save();g.translate(m+47,155+Math.round(Math.sin(t*3)*3));g.scale(2,2);
    drawSpr(g,ATLAS.buddy[Math.floor(t*24)%4],0,0);g.restore();
    g.save();g.globalCompositeOperation='lighter';
    Visual.glow(g,m+46,148,'#11caff',29,0.38);g.restore();
    this.plate(g,{x:x-9,y:43,w:w+18,h:186},this.base,this.edge);
    this.rect(g,x+3,43,35,2,this.orange);
    this.type(g,'BEST WAVE',x+2,61,10,this.soft,'left',w/2-8);
    this.type(g,'VAULT SATS',x+w-2,61,10,this.soft,'right',w/2-6);
    this.type(g,Meta.d.best,x+2,78,16,this.ink,'left',w/2-7);
    this.type(g,fmtNum(Meta.d.vault),x+w-2,78,16,this.orange,'right',w/2-7);
    const keys=['ENTER','C','V'];
    for(const [i,id] of ['start','outfit','vault'].entries()) {
      const r=b[id], selected=this.focus===i && !Touch.on;
      this.action(g,r,'',!i?'main':selected?'active':'');
      const cy=r.y+Math.floor(r.h/2), u=r.x+16;
      if (!i) {
        for(let a=-6;a<=6;a++) this.rect(g,u-4,cy+a,10-Math.floor(Math.abs(a)*1.5),1,this.dark);
      } else if (i===1) {
        g.drawImage(hero.c,4,0,15,11,u-9,cy-7,20,15);
      } else {
        this.plate(g,{x:u-7,y:cy-7,w:15,h:15},this.inset,this.orange);
        g.drawImage(ATLAS.fx.icoCoin,u-4,cy-4);
      }
      this.type(g,['BOOT NODE','CUSTOMIZE','COLD VAULT'][i],x+32,cy,i?12:15,i?this.ink:this.dark,'left',w-(Touch.on?40:80));
      if(!Touch.on) this.type(g,keys[i],x+w-9,cy,9,i?this.soft:this.dark,'right',34);
      if(selected) this.rect(g,r.x-5,r.y+6,3,r.h-12,this.cyan);
    }
    this.rect(g,0,238,VW,32,this.base); this.rect(g,9,238,VW-18,1,this.edge);
    this.type(g,'(C) 2026 GUJABA. ALL RIGHTS RESERVED.',10,253,8.5,this.soft,'left',VW*0.41);
    this.type(g,Touch.on?'TOUCH: LEFT STICK MOVES, AIM + FIRE ARE AUTOMATIC':'DEFEND THE HASHRATE. STACK SATS. SURVIVE THE HALVING.',VW-10,253,9.5,this.cyan,'right',VW*0.54);
    if (DEMO_HELPER) {
      const H=HELPERS.find(h=>h.id===DEMO_HELPER);
      this.type(g,'FEATURING '+(H?H.name:'AJARN TUM'),m,227,10,this.orange,'center');
    }
    if (this.help) this.guide(g);
    if (SoundRoom.open) SoundRoom.draw(g,t);
  },
  focus:0,help:false,
  guide(g) {
    this.dim(g);
    const m=VW/2;
    this.plate(g,{x:m-201,y:16,w:402,h:238},this.base,this.edge);
    this.type(g,'CONTROLS',m,36,15,this.orange,'center');
    const rows=Touch.on ? [
      ['MOVE','DRAG THE LEFT STICK'],['FIRE','AUTO AIM AND FIRE'],['GUN','SWITCH WEAPONS'],['EMP','EMP BATON SHOVE'],
      ['EMP GRENADE','STUN NEARBY ENEMIES'],['SHOP','SHOP BETWEEN WAVES'],['GO','START NEXT WAVE'],['BUILD','STAND ON A NODE PLATE']
    ] : [['WASD','MOVE'],['MOUSE','AIM'],['LMB','FIRE'],['RMB / SPACE','EMP BATON SHOVE'],['R','RELOAD'],
      ['1-7 / WHEEL','WEAPONS'],['Q','EMP GRENADE'],['TAB','SHOP BETWEEN WAVES'],['M','MUSIC ON/OFF']];
    rows.forEach(([key,desc],i)=>{
      const y=59+i*17;
      if(i%2===0)this.rect(g,m-185,y-8,370,16,this.inset);
      this.type(g,key,m-25,y,10,this.cyan,'right',146);
      this.type(g,desc,m-9,y,10,this.ink,'left',189);
    });
    this.action(g,TITLE_BTN.back,'BACK','main');
  }
};
