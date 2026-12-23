'use strict';
// One plan drives the walkable footprint, floor, country cards, radar and spawn lanes.
// All coordinates in the plans are district-local. Only the returned cells and gates are absolute.
const Terrain = {
  WATER: 1, GARDEN: 2, ROCK: 3, BLOCK: 4, ACROSS: 5, PIER: 6, PATH: 7, SAND: 8, STREET: 9,
  plans: {},
  plan(id, hw) {
    const key = id + Number(hw);
    if (this.plans[key]) return this.plans[key];
    const n = hw ? HW.TILES : 52, size = n * TS, ox = size / 2 - 288, cells = new Uint8Array(n*n);
    const nodes = hw ? HW_MAPS[id].nodes : NODE_SLOTS[id];
    const home = nodes[0], gates = [], blocks = [], shore = new Int16Array(n);
    const gate = (sx,sy,ex,ey,kind='edge') => gates.push({sx,sy,ex,ey,kind});
    const west = y => gate(-16,y,24,y), east = y => gate(size+16,y,size-24,y);
    const south = x => gate(x+ox,size+18,x+ox,size-24);
    const north = x => gate(x+ox,30,x+ox,94);
    const subway = (x,y) => gate(x+ox,y-13,x+ox,y+25,'metro');
    // Intersections stay open even where the street grid meets the wider Hashwar districts.
    const avenues = hw ? [-240,-32,168,288,448,624,816] : [-72,96,288,480,648];
    const streets = hw ? [120,224,336,432,584,720,904,1040] : [120,224,336,432,592,736];
    let boss;
    if (id === 'th') {
      west(328); east(328); south(288); south(544); north(288);
      west(hw?936:664); east(hw?936:664); boss = 4;
    } else if (id === 'jp') {
      west(176); east(520); south(112); south(472); north(288);
      west(hw?832:624); east(160); boss = 1;
    } else if (id === 'sv') {
      west(400); east(304); west(160); east(168); north(336);
      gate(ox+288,size-6,ox+288,size-52,'dock'); east(hw?760:576); boss = 5;
    } else {
      west(432); east(224); south(avenues[1]); south(avenues[avenues.length-2]); north(288);
      subway(144,hw?626:636); subway(634,229); boss = 5;
    }
    const box = (x,y,w,h) => blocks.push({x:x+ox,y,w,h});
    if (id === 'us') {
      for (let j=1;j<streets.length;j++) for (let i=1;i<avenues.length;i++) {
        const left=avenues[i-1], right=avenues[i], top=streets[j-1], bottom=streets[j];
        if (left < 380 && right > 196 && top < 410 && bottom > 242) continue;
        if (left < 488 && right > 404 && top < 352 && bottom > 285) continue;
        if (j===1 && i%2===0) continue;
        const x = Math.ceil((left+34)/16)*16, y = Math.ceil((top+29)/16)*16;
        const w = Math.floor((right-32-x)/16)*16, h = Math.floor((bottom-28-y)/16)*16;
        if (w<32 || h<32) continue;
        // Leave an open service alley between some of the longer buildings.
        if (w>=112 && (i+j)%2===0) {
          box(x,y,32,h); box(x+80,y,w-80,h);
        } else box(x,y,w,h);
      }
    }
    for (let i=0;i<n;i++) {
      const x=i*TS+8-ox, u=(x-288)/(size/2);
      shore[i]=Math.round((size*(0.69+0.265*u*u)+12*Math.sin(u*7))/TS)*TS;
      for (let j=4;j<n;j++) {
        const y=j*TS+8, dx=x-288, dy=y-home.y, ax=Math.abs(dx), ay=Math.abs(dy);
        let z=0;
        if (id==='th') {
          // A continuous khlong around a bevelled island. Exactly three crossings.
          const d = Math.max(ax-224,ay-112,(ax+ay-304)*0.75);
          if (d>0 && d<=64) z = ay<38 ? this.ACROSS : ax<40 && dy>0 ? this.PIER : this.WATER;
          else if (ay<38 || (ax<40 && dy>0) || Math.abs(d-95)<21) z=this.PATH;
          if (hw && !z && (Math.abs(ax-426)<30 || Math.abs(y-924)<26 || Math.abs(y-590)<22)) z=this.PATH;
          if (hw && y>448 && y<800 && ax>304 && ax<352) z=this.WATER;
        } else if (id==='jp') {
          // The stairways rotate between successive terraces. The innermost ring has axial exits.
          const r=Math.hypot(dx,dy*1.38);
          const inner=Math.abs(r-225), outer=Math.abs(r-350), far=Math.abs(r-490);
          const axial=Math.min(ax,ay), diag=Math.abs(ax-ay*1.38);
          if (inner<23 && axial>42 || outer<24 && diag>66 || hw && far<26 && axial>54 && diag>100) z=this.GARDEN;
          else if (inner<61 || outer<61 || hw && far<60 || axial<31 || diag<40) z=this.PATH;
          if (hw && y>687 && !z && Math.abs(Math.hypot(dx,(y-874)*1.6)-298)<30) z=this.PATH;
          if (Math.hypot(x-110,(y-494)*2.1)<44) z=this.WATER;
        } else if (id==='sv') {
          const sea=shore[i], ridge=170+0.45*ax+19*Math.sin(dx/49);
          if (y>=sea) z=ax<48 || (hw && Math.abs(y-990)<56 && ax<86) ? this.PIER : this.WATER;
          else if (y>sea-174 || y>446+ax*.25) z=this.SAND;
          else if (ax>104 && Math.abs(y-ridge)<42 && Math.abs(ax-228)>45 && ax<size/2-52) z=this.ROCK;
          else if (y<ridge+90 && ax>104) z=this.PATH;
        } else {
          if (avenues.some(a=>Math.abs(x-a)<31) || streets.some(a=>Math.abs(y-a)<29)) z=this.STREET;
        }
        cells[j*n+i]=z;
      }
    }
    for (const b of blocks) for (let y=b.y;y<b.y+b.h;y+=TS) for (let x=b.x;x<b.x+b.w;x+=TS) cells[y/TS*n+x/TS]=this.BLOCK;
    // Reserve forecourts before merging solid runs. Thin decorations never determine a route.
    const reserve=(x,y,w,h) => {
      for(let j=Math.max(4,Math.floor((y-h)/TS));j<n && j*TS<y+h;j++)
        for(let i=Math.max(0,Math.floor((x-w)/TS));i<n && i*TS<x+w;i++) {
          const k=j*n+i;
          if (cells[k] && cells[k]<=4) cells[k]=id==='us'?this.STREET:this.PATH;
        }
    };
    for (const g of gates) reserve(g.ex,g.ey,32,g.kind==='metro'?78:32);
    for (const p of nodes) {
      reserve(p.x+ox,p.y,36,30);
      reserve(p.x+ox,p.y+42,17,18); // operator reboot landing
    }
    reserve(452+ox,340,34,22);
    if (hw) {
      const m=HW_MAPS[id];
      for (const [x,y] of m.rigs) reserve(x+ox,y,25,21);
      for (const [x,y] of m.farms) reserve(x+ox,y,42,24);
      reserve(m.shrine[0]+ox,m.shrine[1],49,20);
    }
    const solid=(x,y)=>{ if(x<0 || x>=size || y<0 || y>=size) return false; const v=cells[(y>>4)*n+(x>>4)]; return v>0 && v<=4; };
    const rects=[];
    for (let j=4;j<n;j++) {
      let i=0;
      while(i<n) {
        const a=i, z=cells[j*n+i++];
        if (!z || z>4) continue;
        while(i<n && cells[j*n+i]===z) i++;
        const x=a*TS,w=(i-a)*TS, y=j*TS;
        const above=rects.find(b=>b.z===z && b.bx===x && b.bw===w && b.by+b.bh===y);
        if (above) above.bh+=TS;
        else rects.push({type:'terrain',z,bx:x,by:y,bw:w,bh:TS,shoot:z===this.BLOCK});
      }
    }
    const offsets=(lines,origin)=>Uint16Array.from({length:size},(_,i)=>Math.min(...lines.map(a=>Math.abs(i-origin-a))));
    const dx=id==='us'?offsets(avenues,ox):null, dy=id==='us'?offsets(streets,0):null;
    return this.plans[key]={id,hw,dx,dy,n,size,ox,home,nodes,gates,boss,solid,cells,rects,shore,avenues,streets};
  },

  // Preserve a landing at each gate, the walkable bridge planks and all objective footprints.
  clear(w,x,y,rx,ry) {
    const p=w.terrain;
    if (p.rects.some(b=>x+rx>b.bx && x-rx<b.bx+b.bw && y+ry>b.by && y-ry<b.by+b.bh)) return false;
    if (p.id==='th' && Math.abs(y-318)<ry+40 && Math.abs(x-OX-288)>180 && Math.abs(x-OX-288)<318) return false;
    if (p.gates.some(g=>Math.abs(x-g.ex)<rx+22 && Math.abs(y-g.ey)<ry+21)) return false;
    if (p.nodes.some(o=>Math.abs(o.x+OX-x)<rx+30 && y+ry>o.y-22 && y-ry<o.y+54)) return false;
    if (p.hw && HW.map.farms.some(([a,b])=>Math.abs(a+OX-x)<rx+40 && Math.abs(b-y)<ry+21)) return false;
    if (p.hw && HW.map.rigs.some(([a,b])=>Math.abs(a+OX-x)<rx+19 && Math.abs(b-y)<ry+15)) return false;
    return true;
  },
  install(w) {
    const t=w.terrain;
    w.gates=t.gates; w.bossGate=t.gates[t.boss];
    w.boxes.push(...t.rects);
  },
};
