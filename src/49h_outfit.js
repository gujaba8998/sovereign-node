'use strict';
// Wardrobe. Keep the cosmetic record entirely separate from the run and the vault.
const Outfit = {
  key: 'sovereign-node-outfit-v1', draft: null, saved: null,
  rows: ['head','suit','cape','eyes'], labels: ['HEADWEAR','SUIT','CAPE','EYES'],
  styles: ['HOOD','LYNX','RELAY','RONIN','HALO'],
  // Deep fold, midtone, base, highlight, specular.
  colors: [
    [C.BR2,C.OR1,C.BTC,C.OR2,C.OR3], [C.BLU0,C.CY1,C.CY,C.CY2,C.WHITE],
    [C.PU0,C.PU1,C.PNK0,C.PNK,C.OR3], [C.RD0,C.RD1,C.RD,C.RD2,C.OR3],
    [C.CY0,C.GR1,C.GR,C.GR2,C.WHITE]
  ],
  suits: [
    [C.SL1,C.SL2,C.SL3,C.SL4,C.SL5,C.SL6],
    [C.SL2,C.SL4,C.SL6,C.PALE,C.WHITE,C.CY2],
    [C.PU0,C.PU1,C.PNK0,C.PNK,C.OR3,C.WHITE],
    [C.RD0,C.RD1,C.RD,C.RD2,C.OR2,C.WHITE],
    [C.CY0,C.CY1,C.CY,C.CY2,C.PALE,C.WHITE]
  ],
  validate(raw) {
    const clean = {};
    for (const k of this.rows) clean[k] = raw && Number.isInteger(raw[k]) && raw[k] >= 0 && raw[k] < 5 ? raw[k] : 0;
    return clean;
  },
  init() {
    let raw;
    try { raw = JSON.parse(localStorage.getItem(this.key)); } catch (_) {}
    this.saved = this.validate(raw);
    this.dyes = this.colors.map(ramp => Object.fromEntries(this.colors[0].map((col,i) => [col,ramp[i]])));
  },
  paint(p, style, dir, y, helmet) {
    const {head,suit,cape,eyes} = style;
    if (!head && !suit && !cape && !eyes) return;
    const dye = this.dyes[cape], lens = this.colors[eyes], shell = this.suits[suit];
    // Dye regions independently, preserving emissive masks, boots and metal helmet.
    for (let i = 0; i < p.d.length; i++) {
      const c = p.d[i], row = Math.floor(i/p.w);
      if (row === y+4 || row === y+5) {
        if (p.e[i] && dye[c] !== undefined) { p.d[i] = dye[c]; continue; }
      }
      if (eyes && row >= y && row <= y+1 && p.e[i]) {
        p.d[i] = c === C.CY2 || c === C.OR2 ? lens[4] : lens[2];
      } else if (suit && row <= 17 && (!helmet || row >= y+4) && c >= C.SL1 && c <= C.SL6) {
        p.d[i] = shell[c-C.SL1];
      }
    }
    const trim = lens[3], mid = shell[2], hi = shell[4];
    if (head === 1) {
      for (const s of [-1,1]) {
        for (let i=0; i<5; i++) p.line(11+s*6,y-5+i,11+s*(6-i),y-5+i,i===4 ? mid : hi);
        p.line(11+s*5,y-3,11+s*4,y-2,trim,true);
      }
    } else if (head === 2) {
      for (const s of [-1,1]) {
        if (dir === 2 && s === 1) continue;
        const x = dir === 2 ? 9 : 11+s*5;
        p.rect(x-1,y-2,3,5,C.K); p.rect(x-1,y-1,3,3,mid);
        p.set(x,y,trim,true); p.line(x,y-2,x+s,y-5,hi); p.set(x+s,y-5,trim,true);
      }
    } else if (head === 3) {
      for (let i=0; i<5; i++) {
        const r = 1+2*i;
        p.rect(11-r,y-6+i,2*r+1,1,i<3 ? C.OR1 : C.BR2);
        for (let x=11-r; x<=11+r; x+=3) p.set(x,y-6+i,C.BTC);
      }
      p.line(2,y-2,20,y-2,trim,true); p.line(4,y-1,18,y-1,C.BR1);
    } else if (head === 4) {
      for (const s of [-1,1]) {
        p.line(11+s*3,y-2,11+s*8,y-4,hi);
        p.line(11+s*4,y-1,11+s*7,y-2,mid);
        p.line(11+s*4,y-3,11+s*8,y-5,trim,true);
        p.set(11+s*9,y-2,lens[2],true);
      }
      p.set(11,y-3,trim,true);
    }
  },
  open() {
    this.draft = {...this.saved}; this.row = this.turn = 0;
    this.refresh();
  },
  refresh() {
    const dir = [3,2,4,1,4,2,3,0][this.turn];
    this.frames = Array.from({length:6}, (_,i) => mkSpr(paintPlayer(dir,i,true,0,0,this.draft),11,25));
    if (this.lastCape !== this.draft.cape) {
      this.sheet = bakeMantle(this.draft); this.lastCape = this.draft.cape;
    }
  },
  finish(apply) {
    if (apply) {
      this.saved = {...this.draft};
      try { localStorage.setItem(this.key, JSON.stringify(this.saved)); this.temporary = false; }
      catch (_) { this.temporary = true; }
      bakePlayer();
    }
    this.draft = this.frames = null;
    Audio.ui();
  },
  center: VW/2,
  controls: {
    rotate:{x:VW/2-206,y:187,w:142,h:23}, reset:{x:VW/2-211,y:220,w:110,h:26},
    cancel:{x:VW/2-75,y:220,w:104,h:26}, apply:{x:VW/2+40,y:220,w:171,h:26}
  },
  cell(row,col) { return {x:this.center-42+col*51, y:59+row*41, w:47,h:27}; },
  update(I) {
    const k = I.pressed, hit = r => I.clicked && inRect(I.vx,I.vy,r), b = this.controls;
    if (k.Escape || hit(b.cancel)) return this.finish(false);
    if (k.Enter || hit(b.apply)) return this.finish(true);
    if (hit(b.reset)) this.draft = this.validate();
    else if (hit(b.rotate) || k.KeyR) this.turn = (this.turn+1)%8;
    else if (k.ArrowDown || k.ArrowUp) this.row = md(this.row+(k.ArrowDown ? 1 : -1),4);
    else if (k.ArrowLeft || k.ArrowRight) {
      const key = this.rows[this.row];
      this.draft[key] = md(this.draft[key]+(k.ArrowRight ? 1 : -1),5);
    } else if (I.clicked) {
      for (let r=0;r<4;r++) for (let c=0;c<5;c++) if (hit(this.cell(r,c))) {
        this.row = r; this.draft[this.rows[r]] = c;
        this.refresh(); Audio.ui(); return;
      }
      return;
    } else return;
    this.refresh(); Audio.ui();
  },
  draw(g,t) {
    const m = this.center, x = m-135, b = this.controls;
    g.drawImage(Deck.skyline(),0,0); Deck.dim(g);
    Deck.plate(g,{x:m-224,y:12,w:448,h:242},Deck.base,Deck.edge);
    Deck.type(g,'OPERATOR',m-210,28,13,Deck.orange);
    Deck.type(g,this.temporary?'SESSION ONLY':'COSMETIC ONLY',m+210,28,10,Deck.soft,'right');
    Deck.plate(g,{x:x-76,y:45,w:152,h:138},Deck.inset,Deck.edge);
    g.save(); g.globalCompositeOperation = 'lighter';
    Visual.glow(g,x,121,'#176ca1',75,0.66);
    g.restore();
    g.fillStyle = PAL[C.CY1]; pxRing(g,x,164,55,0.2,2);
    g.fillStyle = PAL[C.CY]; pxRing(g,x,164,47,0.16);
    const tick = Math.floor(t*8)%6, flip = this.turn>=4 && this.turn<=6;
    g.save(); g.translate(x,164); g.scale(4,4);
    drawMantle(g,0,0,tick,t*13,true,flip,this.sheet);
    drawSpr(g,this.frames[tick],0,0,flip);
    g.restore();
    for (let r=0;r<4;r++) {
      Deck.type(g,this.labels[r],m-42,51+r*41,9.5,this.row===r?Deck.orange:Deck.soft);
      for (let i=0;i<5;i++) {
        const rect = this.cell(r,i), on = this.draft[this.rows[r]]===i;
        const {x,y,w,h} = rect;
        Deck.plate(g,rect,on?Deck.raised:Deck.inset,on?Deck.orange:Deck.edge);
        if (!r) Deck.type(g,this.styles[i],x+23,y+14,9,on?Deck.orange:Deck.ink,'center',w-11);
        else {
          const ramp = (r===1 ? this.suits : this.colors)[i];
          for (let j=0; j<3; j++) {
            g.fillStyle = PAL[ramp[(r===3 ? 2 : 1)+j]];
            g.fillRect(x+7+j*11,y+6,11,15);
          }
        }
        if (on) {
          g.fillStyle = PAL[C.OR2]; g.fillRect(x+2,y+2,3,h-4);
          g.fillRect(x+w-5,y+2,3,h-4);
        }
      }
    }
    Deck.action(g,b.rotate,'TURN','active');
    Deck.action(g,b.reset,'DEFAULT');
    Deck.action(g,b.cancel,'CANCEL');
    Deck.action(g,b.apply,'APPLY','main');
    if (!Touch.on) text(g,'ARROWS TO EDIT   R TO TURN   ENTER TO APPLY   ESC TO CANCEL',m,258,C.PALE,'c');
  }
};
