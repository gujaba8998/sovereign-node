'use strict';
// V28. One CPU-backed sheet. Ten columns per strip, drawn in virtual pixels.
// Paint all geometry at boot. No gradients, paths or extra canvases in combat.
const CrewArt = {
  strips:{}, accents:{
    ped:'#ff86c7', jakk:'#cf93ff', piranya:'#3af8f3',
    chit:'#ffc449', ek:'#5cffde', tum:'#ff9343'
  },
  bake() {
    if(this.sheet) return;
    const [sheet,g]=mkCanvas(960,824);
    this.sheet=sheet;
    const tau=Math.PI*2, ice='#eaffff', gold='#ffcb4d', white='#fffbe0';
    let row=0;
    const strip=(id,w,h,paint)=>{
      if(row+h>sheet.height || w*10>sheet.width) throw Error('Crew sheet overflow '+id);
      this.strips[id]={w,h,row};
      for(let i=0;i<10;i++){
        g.save(); g.translate(i*w,row); g.beginPath();g.rect(0,0,w,h);g.clip();
        g.translate(w/2,h/2);
        paint(i/10,i);g.restore();
      }
      row+=h;
    };
    const dot=(x,y,c,w=1,h=1)=>{
      g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);
    };
    const line=(x,y,u,v,c,width=1)=>{
      g.fillStyle=c;pxLine(g,x,y,u,v,width);
    };
    const star=(x,y,r,c)=>{
      dot(x-r,y,c,2*r+1,1);dot(x,y-r-1,c,1,2*r+3);dot(x,y,ice);
    };
    const aura=(x,y,r,c)=>{
      const grad=g.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,c+'a2');grad.addColorStop(.44,c+'50');grad.addColorStop(1,c+'00');
      dot(x-r,y-r,grad,r*2,r*2);
    };
    const oval=(x,y,r,k,c,dash=0)=>{g.fillStyle=c;pxRing(g,x,y,r,k,dash);};
    function spray(u,r,c,n=10,aspect=.7) {
      for(let j=0;j<n;j++) {
        const a=j*tau/n+.32, q=r*(.38+.62*u)*(j%2?.74:1);
        const x=q*Math.cos(a),y=q*Math.sin(a)*aspect+5*u*u;
        if(j%3) line(x*.86,y*.86,x,y,c);
        else star(x,y,(j+Math.floor(u*10))%3+1,c);
      }
    }
    // Pink lotus viewed from above: two rings of pointed, gold-veined petals.
    strip('ped',96,80,(u,i)=>{
      const r=13+30*Math.sin(Math.min(1,u*1.72)*1.57);
      aura(0,0,34,'#fe53a6');
      oval(0,0,r,.66,'#ff9c79',3);
      for(let j=0;j<12;j++) {
        const a=tau*j/12+.19*u, dx=Math.cos(a),dy=Math.sin(a);
        const l=r*(j%2?.72:.94);
        for(let s=5;s<=l;s++){
          const w=Math.ceil(Math.sin(Math.PI*(s-5)/(l-5))*4);
          line(dx*s-dy*w,(dy*s+dx*w)*.66,dx*s+dy*w,(dy*s-dx*w)*.66,j%2?'#b8328acc':'#e94991bf');
          dot(dx*s+dy*w,(dy*s-dx*w)*.66,'#ffb2e2');
          if(s>l*.58) dot(dx*s-dy*w,(dy*s+dx*w)*.66,'#fff1c5');
        }
        line(dx*8,dy*5,dx*l*.78,dy*l*.51,'#ffd88f');
        if(!(j%2)) star(dx*r,dy*r*.66,1+(i+j)%2,gold);
      }
      oval(0,0,r*.44,.68,white);oval(0,0,r*.37,.68,gold,2);
    });
    // Jakk's strands run through inset vertices rather than straight polygons.
    const web=(r,spin,rings)=>{
      for(let j=0;j<8;j++) {
        const a=j*tau/8+spin,b=a+tau/8,dx=Math.cos(a),dy=Math.sin(a)*.84;
        line(0,0,dx*r,dy*r,'#d9b4ff');
        for(let m=1;m<=rings;m++){
          const q=r*m/rings,mx=Math.cos((a+b)/2)*q*.8,my=Math.sin((a+b)/2)*q*.67;
          line(dx*q,dy*q,mx,my,'#995dff');line(mx,my,Math.cos(b)*q,Math.sin(b)*q*.84,'#f3d3ff');
        }
        dot(dx*r,dy*r,ice,2,2);
      }
    };
    strip('jakk',96,80,(u,i)=>{
      const r=10+25*(1-(1-u)**4);
      aura(0,0,r,'#8838ff');web(r,.38*u,3);spray(u,45,'#bf8bff',12);
      for(let j=0;j<8;j++){
        const a=j*tau/8+.38*u;
        star(Math.cos(a)*r*(i%4)/4,Math.sin(a)*.84*r*(i%4)/4,1,ice);
      }
    });
    // Breaking surf and two opposing rows of teeth. Impact on frame four.
    strip('piranya',96,80,(u,i)=>{
      const open=[13,11,8,4,0,1,3,6,9,12][i], r=20+Math.min(i,4);
      aura(0,0,32,'#ff7129');spray(u,44,'#45f7fe',14,.65);
      for(const d of [-1,1]){
        for(let x=-r;x<=r;x++){
          const h=Math.sqrt(1-(x/r)**2), y=d*(open+Math.round(h*10));
          dot(x,y,'#fffbd4');dot(x,y+d,'#ff9d29');dot(x,y+d*2,'#ee481b');
          const fang=6-Math.abs((x+25)%8-4)*1.55;
          if(h>.38) line(x,y-d,x,y-d*Math.round(fang*h),x%8===2?'#94ddf9':ice);
        }
        const q=open+13;
        line(-18,d*q,10,d*(q+4),'#2cceff');line(10,d*(q+4),21,d*q,ice);
        star(d*26,d*open,2,'#ffbc36');
      }
      if(i===4||i===5) {line(-26,4,26,-5,white,2);star(0,0,7,gold);}
    });
    // Two mugs, bubbles and the clink flare. The amber shell is a separate strip.
    strip('chit',96,80,(u,i)=>{
      const spread=Math.round(Math.abs(i-3)*2.2);
      aura(0,0,32,'#ff9615'); spray(u,42,gold,12);
      for(const d of [-1,1]){
        for(let y=0;y<18;y++){
          const x=d*(spread+2+Math.floor(y*.26)),yy=y-8;
          line(x,yy,x+d*11,yy,y<4||y>15?white:y<10?gold:'#db5912');
          dot(x+d*2,yy,ice);dot(x+d*10,yy,'#ffef95');
          if(y>4&&y<15)dot(x+d*14,yy,'#ffdf92',2);
          if(y===5||y===14) line(x+11*d,yy,x+d*14,yy,white);
        }
        for(let j=0;j<6;j++){
          const x=d*(8+j*4), y=-6-(i*3+j*11)%25;
          oval(x,y,j%2+1,1,j%2?white:gold);
        }
      }
      star(0,-9,i===3?9:3,white);
    });
    // A mint turbine splits a faceted armour plate down the middle.
    strip('ek',96,80,(u,i)=>{
      const a=u*1.7,r=17+u*16;
      aura(0,0,32,'#08d7c9');spray(u,45,'#7cffe5',11,.72);
      for(let j=0;j<8;j++) {
        for(let l=0;l<11;l++){
          const b=a+j*tau/8+l*.048,q=r-l*.54;
          dot(Math.cos(b)*q,Math.sin(b)*q,l<3?ice:'#22dec8',2,2);
        }
      }
      for(const d of [-1,1]) {
        const dx=d*Math.round(u*u*22);
        for(let y=-13;y<14;y++){
          const w=12-Math.max(0,y-2), edge=dx+d*(2+Math.floor((y+15)%7/2));
          line(edge,y,dx+w*d,y,y>5?'#194682':'#226b98');
          dot(dx+w*d,y,'#68ffe2',2);dot(edge,y,white);
          if(y===-13 || y===-10) line(edge,y,dx+w*d,y,ice);
        }
      }
      if(i<5) star(0,0,6-i,'#a4fff7');
    });
    // Two swept wings and a raised diamond, distinct from red danger circles.
    strip('tum',96,80,(u,i)=>{
      const f=Math.sin(u*2.8);
      aura(0,0,39,'#ff8926');oval(0,0,19+f*8,1,'#ffc049',3);
      for(const d of [-1,1]){
        for(let j=0;j<7;j++) {
          const y=j*3-7,x=d*(13+Math.round((32-3*j)*f));
          const h=Math.round(y-(18-j*2)*f);
          line(7*d,y,x,h,'#d44b22',3);line(7*d,y,x,h,gold,2);
          line(11*d,y,x,h-1,white);
        }
        line(0,-29,d*6,-21,gold); line(d*6,-21,0,-13,white);
        star(d*13,-18,2,gold);
      }
      star(0,-21,2+i%2,white);spray(u,42,'#ffed85',9);
    });
    strip('heal',48,44,(u,i)=>{
      aura(0,0,22,'#f959ab');
      oval(0,12,10+u*10,.34,'#fff09d',2);
      for(let j=0;j<5;j++){
        const a=tau*j/5+u*1.3,x=Math.cos(a)*16,y=10+Math.sin(a)*6-u*22;
        if(j%2) star(x,y,2,'#ff9ec7');
        else {dot(x-2,y,'#74ffb4',5);dot(x,y-2,'#74ffb4',1,5);dot(x,y,ice);}
      }
    });
    strip('net',30,28,(u,i)=>web(11+u,.16+Math.sin(i*.628)*.1,2));
    strip('expose',30,24,(u,i)=>{
      const r=10+Math.round(Math.sin(tau*u));
      for(const s of [-1,1]){
        line(s*r,-4,s*(r-3),-7,'#5fffed');line(s*r,4,s*(r-3),7,'#5fffed');
        line(s*r,-4,s*r,4,'#049ba5');
        for(let y=-5;y<=5;y++){
          const w=5-Math.max(0,y-1);
          line(s,y,s*w,y,y===-5?ice:'#28d9cd');dot(s*w,y,'#0c4767');
        }
      }
      line(2,-6,-2,0,'#05192f',2);line(1,0,-1,5,'#05192f',2);
      dot(2,-5,ice); if(i<3)star(5,-4,1,ice);
    });
    strip('guard',52,48,(u,i)=>{
      for(let j=0;j<8;j++){
        const a=j*tau/8+u*.78,c=i%5===j%5?white:'#ffd960';
        const x=Math.cos(a)*17,y=Math.sin(a)*16;
        for(let k=0;k<6;k++){
          const b=tau*k/6,b2=b+tau/6;
          line(x+5*Math.cos(b),y+5*Math.sin(b),x+5*Math.cos(b2),y+5*Math.sin(b2),k<3?'#ff922b':c);
        }
        dot(x,y,white);
      }
    });
    strip('fizz',46,44,(u,i)=>{
      for(let j=0;j<9;j++){
        const a=j*tau/9, x=17*Math.cos(a), y=14+Math.sin(a)*4-((i*4+j*13)%34);
        if(j%3) oval(x,y,1+j%2,1,j%2?gold:white);
        else star(x,y,1,white);
      }
    });
    strip('nova',40,36,(u,i)=>{
      const r=Math.round(3+u*12);
      aura(0,0,17,'#ff9634');spray(u,17,gold,8);
      star(0,0,Math.max(1,8-i),white);oval(0,0,r,.78,'#ffb34c',2);
    });
    strip('lock',84,64,(u,i)=>{
      const a=Math.sin(tau*u);
      for(const s of [-1,1]){
        line(s*34,-7,s*25,-19,'#35ebff');line(s*34,-7,s*34,8,'#5ba5ff');
        line(s*34,8,s*18,21,'#67ffff');line(s*25,-19,s*10,-23,gold);
        dot(s*34,Math.round(a*8),white,2,2);
        for(let j=0;j<3;j++) dot(s*(28+j*2),12-i*3,gold);
      }
      dot(-7,-28,'#43260e',15,13);dot(-6,-27,gold,13,11);
      dot(-4,-25,'#201730',9,7);dot(-5,-22,gold,11,6);dot(-1,-21,'#43260e',3,3);
      star(6,-26,1,white);
    });
    strip('jet',56,32,(u,i)=>{
      for(let j=0;j<4;j++){
        const x=-25+(i*3+j*7)%22, y=j*5-8;
        line(x,y,10,y+(j<2?3:-3),j===2?ice:'#37e7fc');
        dot(x-2,y,ice);
      }
      for(let j=0;j<5;j++) dot(8+j*2,6-j*2,'#ffc446',2,2);
    });
    strip('cap',16,16,(u,i)=>{
      const sy=.25+.67*Math.abs(Math.cos(tau*u));
      oval(0,0,6,sy,'#60290e');oval(0,0,5,sy,white);oval(0,0,4,sy,gold);
      dot(-2,-1,'#ff7524',5,3);star(2,-2,1,white);
    });
    this.height=row;
  },
  draw(g,key,i,x,y,alpha=1,scale=1) {
    if(alpha<=0) return;
    const a=this.strips[key], w=Math.round(a.w*scale),h=Math.round(a.h*scale);
    g.globalAlpha=Math.min(1,alpha);
    g.drawImage(this.sheet,clamp(Math.floor(i),0,9)*a.w,a.row,a.w,a.h,
      Math.round(x-w/2),Math.round(y-h/2),w,h);
    g.globalAlpha=1;
  }
};
