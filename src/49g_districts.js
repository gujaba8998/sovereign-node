'use strict';
// Decorations are flattened into the district floor before decals and slot plates.
// All randomness is local to this painter. No entries in props, collision or pathfinding.
const District = {
  themes: {
    th: {stone:'#623439',tile:'#113d49',gold:'#ffb944',light:'#ff7929',air:'#ffb449'},
    jp: {stone:'#543456',tile:'#422747',gold:'#ff9cb9',light:'#ff477e',air:'#ff94b7'},
    sv: {stone:'#125e65',tile:'#1c3749',gold:'#5beddf',light:'#19dce3',air:'#ffc469'},
    us: {stone:'#283d62',tile:'#2a4164',gold:'#90d4fa',light:'#3fcaff',air:'#93cfff'}
  },
  bake(g,id) {
    this.lights = []; this.theme = this.themes[id];
    const {stone,tile,gold,light} = this.theme, rng = mulberry32(2501);
    g.save(); g.translate(OX,0);
    const box = (x,y,w,h,c) => {
      g.fillStyle = c; g.fillRect(Math.round(x),Math.round(y),w,h);
    };
    const line = (x,y,u,v,c) => { g.fillStyle = c; pxLine(g,x,y,u,v); };
    const oval = (x,y,a,b,c) => {
      for (let j=-b;j<=b;j++) {
        const r = Math.round(a*Math.sqrt(1-j*j/((b+0.3)**2)));
        box(x-r,y+j,2*r+1,1,c);
      }
    };
    const lamp = (x,y,c=light,r=18) => this.lights.push({x:Math.round(x)+OX,y:Math.round(y),c,r});
    // Sunken plaza, with individual joints, an inlay and a patterned border.
    function plaza(x,y,w,h) {
      g.globalAlpha = 0.36;
      box(x-3,y-3,w+6,h+6,'#030818');
      for (let j=0;j<h;j+=10) for (let i=0;i<w;i+=16) {
        const k = (i/16+j/10)%2;
        g.globalAlpha = 0.22+rng()*0.17;
        box(x+i,y+j,15,9,k ? tile : stone);
        g.globalAlpha = 0.14;
        box(x+i,y+j,15,1,gold);
        box(x+i,y+j,1,9,'#8898c7');
      }
      for (let s=0;s<=1;s++) {
        g.globalAlpha = 0.52;
        box(x-2,y-2+s*(h+3),w+4,1,gold); box(x-2+s*(w+3),y-2,1,h+4,gold);
        for (let j=3;j<h;j+=10) box(x-1+s*(w+1),y+j,1,4,gold);
        for (let i=6;i<w;i+=16) {
          const a = x+i, b = y-2+s*(h+3);
          for (let j=-3;j<=3;j++) box(a+j,b-2+Math.abs(j),1,5-Math.abs(j),gold);
        }
      }
      g.globalAlpha = 1;
    }
    plaza(80,276,128,70); plaza(400,286,112,60);
    if (id!=='us') plaza(224,397,128,60);
    for (const a of [-108,586]) { plaza(a,490,96,80); plaza(a,176,96,60); }
    if (id!=='sv') { plaza(64,628,160,70); plaza(368,618,144,80); }
    // Local emblems set in the paving south of the node.
    const seal = (x,y) => {
      g.globalAlpha = 0.53; g.fillStyle = gold;
      pxRing(g,x,y,29,0.65); pxRing(g,x,y,33,0.65,3);
      if (id==='us') {
        for (let i=0;i<5;i++) {
          const a = i*Math.PI*0.4, b = a+Math.PI*0.8;
          for (let d=0;d<3;d++) line(x+22*Math.sin(a),y+d-14*Math.cos(a),x+22*Math.sin(b),y+d-14*Math.cos(b),gold);
        }
      } else if (id==='sv') {
        for (let j=-1;j<=1;j++) for (let i=-19;i<=19;i++) {
          box(x+i,y+j*6+2.8*Math.sin(i*0.23+j*0.8),1,3,j===0 ? '#ffffc9' : gold);
        }
      } else {
        const n = id==='th' ? 8 : 5;
        for (let j=0;j<n;j++) {
          const a = j*2*Math.PI/n;
          for (let i=0;i<16;i++) {
            const w = Math.round(Math.sin(i*0.21)*(n===5 ? 7 : 4)), r = 6+i;
            for (const v of [-w,w]) box(x+r*Math.sin(a)+v*Math.cos(a),y-0.65*(r*Math.cos(a)-v*Math.sin(a)),2,2,gold);
          }
        }
        oval(x,y,4,3,gold);
      }
      g.globalAlpha = 1;
    };
    seal(id==='us'?323:288,426); seal(-60,538); seal(634,538);
    if (id!=='sv') { seal(144,663); seal(440,658); }
    // An enamel border and matching corner inlays on the four server bays.
    g.globalAlpha = 0.25;
    box(219,255,138,118,tile);
    for (const s of [-1,1]) for (const d of [-1,1]) {
      const x=288+s*65, y=314+d*54;
      for (let j=0;j<2;j++) {
        line(x-s*j*3,y-d*j*3,x-s*30,y-d*j*3,gold);
        line(x-s*j*3,y-d*j*3,x-s*j*3,y-d*35,gold);
      }
      for (let i=-3;i<=3;i++) {
        const a=x-s*8+i;
        box(a,y-d*8-(3-Math.abs(i)),1,7-2*Math.abs(i),gold);
      }
      for (let j=0;j<3;j++) box(287+s*(34-6*j),y-d*3,3,2,gold);
    }
    g.globalAlpha = 1;
    // Short luminous inset rails frame the shared pad without covering entrances.
    for (const x of [216,358]) for (const y of [269,334]) {
      box(x,y,2,24,tile); box(x,y+3,1,16,gold);
      box(x-1,y,4,2,gold); box(x-1,y+23,4,2,gold);
      lamp(x,y+12,light,15);
    }
    const ink = '#10122a';
    function bulb(x,y) {
      if (id==='th' || id==='jp') {
        const jp = id==='jp';
        box(x-2,y-6,5,14,ink);
        oval(x,y,jp?4:3,5,jp?'#aa1836':'#c3571f');
        oval(x,y,2,4,jp?'#fa4044':'#ffab1e');
        box(x-1,y-3,1,6,jp?'#ffc3a4':'#fff9aa');
        box(x-3,y+4,7,1,'#552332'); box(x-2,y-5,5,1,'#501832');
        if (!jp) { box(x,y+6,1,6,gold); box(x-1,y+10,3,3,'#f58623'); }
      } else {
        oval(x,y,2,2,gold); box(x,y-1,1,2,'#ffffff');
      }
      lamp(x,y,id==='jp'?'#ff3838':light,17);
    }
    function festoon(x,y,w,sag) {
      for (let i=0;i<w;i++) {
        const k=i/w, j=y+Math.round(4*k*(1-k)*sag);
        box(x+i,j,1,1,ink);
        if (i%16!==8) continue;
        if (id==='sv') {
          for (let a=-5;a<=5;a++) {
            box(x+i+a,j+1,1,11-2*Math.abs(a),i%32===8?'#258cfc':'#f8f2d8');
          }
          box(x+i-1,j+1,3,3,'#7ee1ec');
          bulb(x+i+7,j+2);
        } else bulb(x+i,j+(id==='us'?2:6));
      }
    }
    // Irregular clumps, with warm flecks of light on their upper edges.
    function leaves(x,y,w,h,bloom) {
      const pal = bloom ? ['#591f48','#98325c','#c75179','#ed81a2','#ffc0c6','#fff0dd']
        : ['#0e2032','#0c4147','#16605b','#22976b','#7abb61','#d1eb83'];
      for (let j=0;j<15;j++) {
        const a = j*2.4, r = 1-j/17;
        const u = x+w*r*Math.cos(a), v = y+h*r*Math.sin(a)-j*0.45;
        const s = 4+Math.floor(rng()*5), k = Math.min(2,Math.floor(j/5));
        oval(u,v,s+1,s-1,pal[k]); oval(u-1,v-2,s,s-2,pal[k+1]);
        for (let n=0;n<22;n++) {
          const px = u+(rng()*2-1)*s, py = v-s+rng()*5;
          box(px,py,1+Math.floor(rng()*3),1,pal[rng()<0.23?5:k+2]);
        }
      }
    }
    function sakura(x,y,side) {
      for (let j=0;j<40;j++) {
        const u = x+side*Math.round(4*Math.sin(j*0.17));
        box(u-4,y-j,8,1,ink); box(u-3,y-j,4,1,'#663145'); box(u-3,y-j,1,1,'#bd6c60');
      }
      for (let i=-1;i<=1;i++) {
        for (let d=0;d<4;d++) line(x+d,y-17,x+i*22+d,y-39,ink);
        leaves(x+i*19,y-(i?34:47),14,10,true);
      }
      for (let j=0;j<65;j++) box(x+rng()*74-37,y-3+rng()*9,2,1,rng()<0.45?'#943b71':'#ef91ad');
    }
    function palm(x,y,s) {
      for (let j=0;j<53;j++) {
        const u = x+s*11*(j/53)**2;
        box(u-3,y-j,7,1,ink); box(u-2,y-j,5,1,j%5?'#834039':'#41283b');
        box(u-2,y-j,2,1,j%5?'#db8852':'#88402e');
      }
      x+=s*11; y-=52;
      for (const dir of [-1,1]) for (let j=0;j<4;j++) {
        const len = [21,32,27,17][j];
        for (let i=0;i<len;i++) {
          const u = i/len, v = y+Math.round(u*(j*8-10)-Math.sin(u*Math.PI)*(10-j));
          const h = Math.round(Math.sin(u*Math.PI)*7);
          box(x+i*dir,v,1,h+(i%5?3:0),j%2?'#116358':'#0b4347');
          box(x+i*dir,v,1,i%4===0?1:h,j%2?'#21a676':'#138165');
          box(x+i*dir,v,1,1,j%2?'#d4da65':'#6cce69');
        }
      }
      for (let j=0;j<3;j++) oval(x+j*4-4,y+4-j%2*3,2,2,'#ef993a');
    }
    function pavilion(x,y) {
      for (const s of [-1,1]) {
        const u=x+s*32;
        box(u-4,y-35,9,35,ink); box(u-3,y-32,7,32,'#aa1e39');
        box(u-2,y-32,2,32,'#fd6740');
        for (let i=0;i<3;i++) box(u-5,y-3-i*3,11,2,i===1?'#8d3322':gold);
        box(u-6,y-31,13,5,'#ff9c1d');
        for (let j=0;j<3;j++) box(u-6+j*5,y-30,3,3,'#713038');
      }
      box(x-37,y-35,74,6,ink); box(x-34,y-33,68,2,gold);
      festoon(x-24,y-31,48,4);
      for (let k=1;k>=0;k--) {
        const r=k?43:34, b=y-41+k*7;
        for (let i=-r;i<=r;i++) {
          const a=Math.abs(i)/r, h=Math.round((1-a)**1.6*23+Math.max(0,a-0.85)**2*285);
          box(x+i,b-h,1,h+1,i%4?'#8e1833':'#db3341');
          box(x+i,b-h-2,1,3,'#ff9e1b'); box(x+i,b-h-2,1,1,'#fff2ab');
          box(x+i,b,1,1,'#e17117');
        }
      }
      for (let i=0;i<=8;i++) box(x-i,y-55+i*2,2*i+1,2,i%2?'#127479':'#f0981c');
      box(x,y-76,1,22,gold); oval(x,y-65,2,3,'#fff3ac');
      lamp(x,y-60,'#ff8b16',27);
    }
    function arcade(x,y) {
      box(x-38,y-37,77,13,'#ffab53');
      for (const s of [-1,1]) {
        const u=x+33*s;
        box(u-6,y-25,13,25,'#ad5045'); box(u-5,y-28,8,28,'#ffd683');
        for (let i=0;i<14;i++) box(x+s*(14+i)-(s<0?1:0),y-24,2,1+Math.round(i*i*0.073),'#ffd683');
        box(u-8,y-8,16,7,'#1386b2'); box(u-8,y-9,16,2,'#7decd5');
        box(u-8,y-2,16,2,'#11243a');
      }
      for (let i=-42;i<43;i+=4) {
        box(x+i,y-43,4,10,'#913246'); box(x+i,y-43,3,9,'#df5d31'); box(x+i,y-43,2,7,'#ff9b47');
      }
      box(x-41,y-44,84,1,'#ffd17d'); box(x-38,y-32,77,2,'#af4a2c');
      oval(x,y-31,8,8,'#134e91'); oval(x,y-31,6,6,'#24b7c0');
      for (let i=-4;i<5;i++) box(x+i,y-29-Math.sin(i*0.6),1,2,'#fff9cf');
      festoon(x-32,y-26,64,4);
    }
    function subway(x,y) {
      box(x-39,y-32,78,32,ink);
      for (let i=0;i<8;i++) {
        box(x-32,y-24+i*3,64,2,i<4?'#203259':'#485b7c');
        box(x-32,y-24+i*3,64,1,i<4?'#344269':'#8297ae');
      }
      for (const s of [-1,1]) {
        const u = x+s*36;
        box(u-3,y-47,7,48,ink); box(u-1,y-42,2,41,'#1b817b');
        box(u-6,y-6,13,6,'#285262'); box(u-5,y-6,11,2,'#acc9df');
        oval(u,y-46,5,6,ink); oval(u,y-47,4,4,'#3ae5c7');
        box(u-2,y-50,4,3,'#d4ffe0'); lamp(u,y-47,'#29ffbc',20);
        line(u,y-25,x+s*28,y-1,'#c7f6ff'); line(u+s,y-25,x+s*29,y-1,'#446797');
      }
      box(x-34,y-40,68,16,'#070d20'); box(x-34,y-40,68,2,'#adcef4');
      box(x-33,y-26,66,1,'#4a86a2');
      // A miniature train pictogram and three route disks.
      box(x-29,y-36,11,8,'#eff4ef'); box(x-28,y-35,9,4,ink);
      box(x-24,y-35,1,4,'#d6f8ff');
      for (const i of [-28,-20]) box(x+i,y-30,1,1,ink);
      for (let i=0;i<3;i++) {
        const u=x-7+i*14;
        oval(u,y-32,5,5,['#ee3b43','#195ac3','#fcb431'][i]);
        for (let j=0;j<=i;j++) box(u-i+j*2,y-34,1,5,'#ffffff');
      }
      lamp(x,y-31,'#48acff',26);
    }
    function towers(x,y) {
      for (let j=-2;j<=2;j++) {
        const w = 14, h = [21,33,47,26,17][j+2], u=x+j*15-7;
        box(u,y-h,w,h,'#151f39'); box(u,y-h,4,h,'#253758');
        box(u+2,y-h-4,w-4,4,'#3b5171');
        box(u,y-h,w,2,'#afcdef'); box(u+3,y-h-4,w-6,1,'#e1f3ff');
        if (!j) { box(u+6,y-h-11,3,8,'#568aa8'); box(u+7,y-h-20,1,15,'#beddf8'); }
        for (let i=6;i<h-2;i+=5) for (let a=2;a<13;a+=4) {
          box(u+a,y-h+i,2,3,rng()<0.55?'#324466':rng()<0.55?'#ffc567':'#71ccff');
        }
      }
    }
    // Frame the original landmark and repeat the materials out by the side gates.
    for (const [x,y] of [[144,336],[-60,228],[634,229],[136,642],[445,626]].concat(HW.on ? HW.map.pavilions : [])) {
      if (id==='sv' && y>600) continue;
      oval(x,y,53,7,'#0b1026');
      if (id==='th') pavilion(x,y);
      if (id==='jp') {
        sakura(x-24,y,-1); sakura(x+31,y-7,1);
        festoon(x-32,y-29,64,6);
      }
      if (id==='sv') { palm(x-35,y-4,-1); palm(x+37,y-6,1); arcade(x,y); }
      if (id==='us') { if(y!==336) towers(x+7,y-33); subway(x,y); }
      if (id!=='us') for (const s of [-1,1]) leaves(x+44*s,y+3,9,4,id==='jp');
    }
    for (const s of [-1,1]) {
      const x = 452+s*(s<0 ? 37 : 53);
      if (id==='jp') sakura(x,354,s);
      if (id==='sv') palm(x,343,s);
      if (id==='us') towers(452+s*36,275);
      if (id==='th') {
        box(x-2,288,4,53,'#642239'); box(x-1,288,1,53,gold);
        oval(x,289,2,5,gold);
      }
      if (id!=='us') leaves(x,343,15,5,id==='jp');
      if (id==='th' || id==='jp') festoon(s<0?x-8:x-40,290,48,8);
      if (id==='sv') festoon(s<0?x-6:x-42,301,48,10);
      if (id==='us') festoon(s<0?x-18:x-30,319,48,4);
      lamp(452+s*20,325,light,34);
    }
    // Docks, garden, beach and snow banks.
    if (id==='th') {
      for (let i=0;i<42;i++) {
        const u=Math.floor(rng()*369)-123;
        if (u>136 && u<201) continue;
        oval(u,518+rng()*19,4,2,'#177363');
        if (i%3===0) oval(u,520+rng()*15,2,1,'#ffa0b2');
      }
      festoon(390,389,160,6); festoon(72,503,80,5);
    } else if (id==='jp') {
      sakura(32,497,-1); sakura(186,510,1);
      leaves(539,445,17,6,true); festoon(400,444,96,4);
    } else if (id==='sv') {
      for (const x of [-72,43,186,338,526,654]) {
        palm(x,574+Math.round(Math.sin(x)*35),Math.sin(x)>0?1:-1);
        leaves(x,578+Math.round(Math.sin(x)*35),17,6,false);
      }
    } else {
      for (const y of [399,457,166,84]) for (let i=0;i<130;i++) {
        const x=rng()*WORLD-OX;
        if (y===399 && x>210 && x<364) continue;
        oval(x,y+rng()*4,3+Math.floor(rng()*11),1,'#7892b6');
        box(x-4,y+rng()*3,6,1,'#e1ecfe');
      }
      towers(190,534); towers(555,553);
    }
    g.restore();
  },
  // Track the sun across the plaza, collapsing shadows at noon and in cloud.
  ground(g,cx,cy,t) {
    const tier = Visual.level, id = World.stage.id;
    const strength = DAYLIFT*(1-Weather.k*0.92);
    if (tier && strength > 0.08) {
      const tilt = Math.cos(DayNight.tod*Math.PI)*0.97;
      g.save(); g.globalAlpha = 0.34*strength;
      for (const pr of this.casters) {
        if (pr.x<cx-112 || pr.x>cx+VW+112 || pr.y<cy-60 || pr.y>cy+VH+8) continue;
        const sp = pr.spr;
        g.setTransform(1,0,-tilt,-0.18-0.21*Math.abs(tilt),pr.x-cx,pr.y-cy);
        g.drawImage(spriteShade(sp),-sp.ox,-sp.oy);
      }
      g.restore();
    }
    if ((id==='sv' && cy+VH>764) || (id==='th' && cy+VH>515 && cy<540) ||
        (id==='jp' && cy+VH>473 && cy<515)) {
      const sea = id==='sv', pond = id==='jp', n = [14,36,70][tier];
      g.fillStyle = '#b6f8ff';
      for (let i=0;i<n;i++) {
        const x = sea ? Math.round(cx+VW*(i/n)) : OX+(pond ? 72+(i*53)%76 : -118+(i*53)%356);
        if (!sea && !pond && x>=OX+150 && x<OX+198) continue;
        const shore = WORLD-44+5*Math.sin((x-OX)*0.05);
        const y = sea ? shore+3*Math.sin(t*2+i*0.09)+i%3 : (pond ? 485+i%16 : 518+i%18);
        g.globalAlpha = 0.48+0.38*Math.sin(i*3+t*3);
        g.fillRect(x,Math.round(y),sea?12:4,1);
      }
      g.globalAlpha = 1;
    }
  },
  luminance(g,cx,cy,t) {
    const night = 1-DAYLIFT, tier = Visual.level;
    if (night<0.04) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    const wet = Weather.k*(Weather.storming() && stormOf().style!=='rain' ? 0 : 1);
    for (const a of this.lights) {
      if (a.x<cx-30 || a.x>cx+VW+30 || a.y<cy-50 || a.y>cy+VH+30) continue;
      const k = tier ? night*(0.63+0.08*Math.sin(t*3+a.x*5)) : night*0.67;
      if (tier || a.r>=23) Visual.glow(g,a.x,a.y,a.c,a.r,k);
      if (a.r<23) {
        g.fillStyle = '#ffeda6'; g.globalAlpha = k;
        g.fillRect(a.x-1,a.y-1,2,3);
        if (tier && wet>0.08) {
          g.fillStyle = a.c; g.globalAlpha = wet*k*0.45;
          for (let j=0;j<4;j++) g.fillRect(a.x-3+Math.round(Math.sin(t*5+j)*2),a.y+34+j*3,7-j,1);
        }
      }
    }
    g.restore();
  },
  sky(g,t) {
    const tier=Visual.level, id=World.stage.id, k=Weather.k;
    const storm=Weather.storming(), dawn=DayNight.tod<0.5;
    const gold=DayNight.golden()*(1-k);
    g.save();
    if (tier && gold>0.03) {
      g.globalCompositeOperation = 'lighter';
      const edge = dawn ? 0 : VW, sun = dawn ? this.theme.air : '#ff5a43';
      Visual.glow(g,edge,15,sun,Math.round(VW*(tier===2?0.72:0.47)),gold*0.47,tier===2?300:210);
      if (tier===2) {
        g.globalAlpha = gold*0.044; g.fillStyle = sun;
        for (let j=0;j<4;j++) {
          const w = 12+j*j*4, x = Math.round(26+j*58+Math.sin(t*0.23+j)*9);
          for (let y=0;y<VH;y+=3) {
            const a=x+Math.round(y*0.51);
            g.fillRect(dawn?a:VW-a-w,y,w,3);
          }
        }
      }
    }
    if (storm) {
      if (tier) {
        const hue = id==='sv' ? '#ff5318' : id==='us' ? '#bfe7ff' : '#7eabff';
        const pulse = 0.16+0.08*Math.sin(t*1.4);
        for (const side of [0,VW]) Visual.glow(g,side,VH/2,hue,110,k*pulse,225);
        if (id==='th' && Weather.flash>0.05) {
          Visual.glow(g,VW/2,0,'#c0dcff',300,Weather.flash*0.43,180);
        }
      }
      // Wind curls, molten cinders and frost crystals. Keep the centre clear of long trails.
      const n = [6,15,26][tier];
      for (let i=0;i<n;i++) {
        const x = Math.round(md(173*i-t*(id==='jp'?203:84)*(1+i%3*0.24),VW+92))-46;
        const y = Math.round(md(i*77+t*(id==='sv'?-46:id==='th'?206:26),VH+32))-16;
        if (x>VW*0.39 && x<VW*0.61 && y>84 && y<196) continue;
        g.globalAlpha = k*(0.36+0.19*Math.sin(i+t*3));
        g.fillStyle = '#d8f8ff';
        if (id==='jp') {
          for (let j=0;j<8;j++) g.fillRect(x+j*5,y+Math.round(4*Math.sin(t*3+i-j*0.35)),5,1);
          g.fillStyle = '#ff9fbd'; g.globalAlpha = k*0.83; g.fillRect(x,y,3,2);
        } else if (id==='us') {
          g.fillRect(x-2,y,5,1); g.fillRect(x,y-2,1,5);
          if (tier) g.fillRect(x+5,y-1,10,1);
        } else if (id==='sv') {
          if (tier) Visual.glow(g,x,y,'#ff5318',9,k*0.55);
          g.fillStyle = '#ffb537'; g.fillRect(x,y,2,3); g.fillRect(x+1,y+3,1,2);
        } else {
          g.fillRect(x,y,1,4); g.fillRect(x+1,y-4,1,4); g.fillRect(x+2,y-8,1,4);
        }
      }
    } else if (id==='th' && k<0.4) {
      g.fillStyle = '#ffda77';
      for (let i=0;i<5+6*tier;i++) {
        const x=Math.round(md(83*i+t*9,VW)), y=Math.round(md(47*i-t*15+7*Math.sin(i+t),VH));
        g.globalAlpha = (1-k)*(0.42+0.35*Math.sin(t*3+i));
        g.fillRect(x,y,2,1);
      }
    }
    g.restore();
  }
};
