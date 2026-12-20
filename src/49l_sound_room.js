// Sound Room. Preview through the actual game mixer without entering a run.
const SoundRoom = {
  open:false, tab:0, selection:0, variant:1,
  tabs:['SCORES','ARSENAL','FOES','BOSSES'],
  variants:[['REST','COMBAT','BOSS FIGHT'],[],['ALERT','DEFEAT'],['ARRIVAL','ATTACK']],
  tracks:['calm','wave','boss'],
  weapons:[...WEAPON_ORDER,'emp'],
  foes:['wraith','drone','enforcer','scam','hacker','liquidator','aidecoy'],
  names:['WRAITH','DRONE','ENFORCER','SCAM COIN','HACKER','LIQUIDATOR','DECOY'],
  bosses:['printer','cbdc','ai','quantum'],
  attacks:['bills','beam','lattice','warp'],
  enter() {
    Audio.init();
    this.open=true; this.city=World.stage?.id||'th'; this.variant=1;
    this.changeTab(0);
  },
  changeTab(i) {
    this.tab=i; this.variant=i===0?1:0;
    this.selection=i===0?STAGES.findIndex(s=>s.id===this.city):0;
    this.preview();
  },
  stopSample() {
    if(!this.sample) return;
    const t=Audio.t;
    this.sample.gain.gain.setTargetAtTime(0,t,.008);
    for(const s of this.sample.sources) s.stop(t+.04);
    this.sample=null;
  },
  listen(id) {
    if(!Audio.ctx || !Audio.volume) return;
    const gain=Audio.ctx.createGain(), sources=[];
    gain.connect(Audio.sfx); this.sample={gain,sources};
    const shots=id==='minigun'?9:id==='smg'?5:id==='flamer'?4:1;
    let t=Audio.t;
    for(let i=0;i<shots;i++) {
      const src=Audio.ctx.createBufferSource(); src.buffer=Patches.get(id);
      src.playbackRate.value=id==='minigun'?.83+i*.036:1;
      src.connect(gain); src.start(t); sources.push(src);
      t+=id==='minigun'?.109-.008*i:id==='flamer'?.102:.073;
    }
  },
  preview() {
    this.stopSample();
    const i=this.selection;
    if(!this.tab) {
      this.city=STAGES[i].id;
      Music.preview={city:this.city,mode:this.tracks[this.variant]};
      Music.step=0;
      return;
    }
    Music.preview={city:this.city,mode:'calm'};
    if(this.tab===1) this.listen(this.weapons[i]);
    else if(this.tab===2) {
      const id=this.foes[i];
      this.listen(this.variant?id+'Down':id);
    } else this.listen((this.variant?this.attacks:this.bosses)[i]);
  },
  layout() {
    const x=VW/2-221;
    const row=(y,n,h)=>Array.from({length:n},(_,i)=>({x:x+Math.floor(448*i/n),y,w:Math.floor(448/n)-6,h}));
    const tiles=this.tab===0?row(119,2,47).concat(row(171,2,47)):
      this.tab===3?row(119,4,99):row(119,4,47).concat(row(171,4,47)).slice(0,this.tab===2?7:8);
    const levels=row(42,2,36);
    return {
      x,back:{x,y:9,w:69,h:27},levels,
      minus:levels.map(r=>({x:r.x,y:r.y,w:35,h:r.h})),
      plus:levels.map(r=>({x:r.x+r.w-35,y:r.y,w:35,h:r.h})),
      tabs:row(84,4,29),tiles,modes:row(224,this.variants[this.tab].length,32)
    };
  },
  update(I) {
    const L=this.layout(), k=I.pressed, hit=r=>I.clicked && Deck.hit(r);
    if(k.Escape || k.KeyJ || hit(L.back)) {
      this.stopSample(); this.open=false; Music.preview=null; Audio.ui(); return;
    }
    for(let i=0;i<2;i++) {
      const inc=hit(L.plus[i])?1:hit(L.minus[i])?-1:0;
      if(inc) {
        if(!i) Music.setLevel((Music.on?Music.volume:0)+inc);
        else { Audio.setLevel(Audio.volume+inc); Audio.ui(); }
        return;
      }
    }
    const tab=L.tabs.findIndex(hit);
    if(tab>=0 || k.KeyA || k.KeyD || k.Tab) {
      this.changeTab(tab>=0?tab:md(this.tab+(k.KeyA?-1:1),4)); return;
    }
    const v=L.modes.findIndex(hit);
    if(v>=0 || ((k.ArrowUp||k.ArrowDown) && L.modes.length)) {
      this.variant=v>=0?v:md(this.variant+(k.ArrowUp?-1:1),L.modes.length);
      this.preview(); return;
    }
    const i=L.tiles.findIndex(hit);
    if(i>=0 || k.ArrowLeft || k.ArrowRight || k.Space || k.Enter) {
      this.selection=i>=0?i:md(this.selection+(k.ArrowLeft?-1:k.ArrowRight?1:0),L.tiles.length);
      this.preview();
    }
  },
  draw(g,t) {
    const D=Deck,L=this.layout(),x=L.x;
    D.dim(g); D.plate(g,{x:x-9,y:3,w:460,h:260},D.base,D.edge);
    D.action(g,L.back,'BACK');
    D.type(g,'SOUND ROOM',VW/2,22,15,D.orange,'center');
    const muted=!Audio.ctx?'AUDIO UNAVAILABLE':this.tab?(Audio.volume?'':'EFFECTS MUTED'):Music.on?'':'MUSIC MUTED';
    if(muted) D.type(g,muted,x+442,22,9,D.warn,'right',128);
    else {
      for(let j=0;j<9;j++) {
        const h=Math.round(5+12*Math.abs(Math.sin(t*5+j*.57)));
        D.rect(g,x+397+j*5,31-h,3,h,j%3?D.cyan:D.orange);
      }
      if(!this.tab) D.type(g,SCORES[this.city].tempo[this.variant]+' BPM',x+387,22,10,D.cyan,'right');
    }
    L.levels.forEach((r,i)=>{
      const n=i?Audio.volume:Music.on?Music.volume:0, c=i?D.orange:D.cyan;
      D.plate(g,r,D.inset,D.edge);
      D.action(g,L.minus[i],'-','',16); D.action(g,L.plus[i],'+','',16);
      D.type(g,i?'EFFECTS':'MUSIC',r.x+47,53,10,D.ink);
      D.type(g,n*10+'%',r.x+170,53,10,c,'right');
      for(let j=0;j<10;j++) D.rect(g,r.x+46+j*13,65,10,6,j<n?c:D.edge);
    });
    L.tabs.forEach((r,i)=>D.action(g,r,this.tabs[i],i===this.tab?'active':'',10.5));
    L.tiles.forEach((r,i)=>{
      const on=i===this.selection, cx=r.x+r.w/2;
      D.action(g,r,'',on?'active':'');
      if(!this.tab) {
        const st=STAGES[i];
        g.drawImage(ATLAS.stage.flag[st.flag],r.x+9,r.y+10,26,17);
        D.type(g,st.city,r.x+45,r.y+15,12,on?D.cyan:D.ink,'left',r.w-54);
        D.type(g,SCORES[st.id].title,r.x+45,r.y+32,9,on?D.orange:D.soft,'left',r.w-54);
      } else {
        let label,img;
        if(this.tab===1) {
          const id=this.weapons[i];
          label=WEAPONS[id]?.name||'EMP GRENADE';
          img=Store.art({id});
        } else {
          const type=(this.tab===2?this.foes:this.bosses)[i];
          label=this.tab===2?this.names[i]:BOSS_INFO[type].name;
          img=enemySprite({type,t:on?t:0,v:0,pump:1,phase:1}).c;
        }
        const h=r.h-22, scale=Math.min(h/img.height,(r.w-14)/img.width,2.5);
        const w=Math.round(img.width*scale), ih=Math.round(img.height*scale);
        g.drawImage(img,Math.round(cx-w/2),r.y+3+Math.round((h-ih)/2),w,ih);
        D.type(g,label,cx,r.y+r.h-12,9.5,on?D.cyan:D.ink,'center',r.w-9);
      }
    });
    if(this.tab===1) D.type(g,'TAP A TILE TO LISTEN',VW/2,240,11,D.soft,'center');
    L.modes.forEach((r,i)=>D.action(g,r,this.variants[this.tab][i],i===this.variant?'main':'',11));
  }
};
