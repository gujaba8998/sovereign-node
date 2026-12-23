// V31 traversal test. Exercise the same collision and steering as a walking unit at 60 Hz.
// SHOTS=1 writes the stage cards, full floors and example combat frames into dist.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path'), fs=require('node:fs');
const assert = require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--mute-audio']});
  try {
    const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:915,height:412},deviceScaleFactor:1,locale:'th-TH'});
    const errors=[];
    page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href+'?autotest');
    await page.evaluate(async()=>{ await document.fonts.ready; Touch.fsTried=true; });
    const issues=[], seen=new Set();
    for(const hw of [false,true]) {
      if(process.env.SHOTS) {
        await page.evaluate(h=>{ HW.want=h; G.state='stages'; G.stageSel=0; TXQ.length=0; render();present(); },hw);
        await page.screenshot({path:'dist/v31-select-'+Number(hw)+'.png'});
      }
      for(let i=0;i<4;i++) {
        const result=await page.evaluate(({hw,i,shots})=>{
          HW.want=hw;
          const start=performance.now(); G.start(i);
          const load=Math.round(performance.now()-start);
          const w=World,plan=w.terrain,id=plan.id;
          const fail=[], key=id+'-'+Number(hw);
          function check(ok,s) { if(!ok) fail.push(key+' '+s); }
          check(plan.hw===hw && plan.id===STAGES[i].id && w.gates.length===7,'mode or gates');
          check(w.bossGate===plan.gates[plan.boss],'boss entrance');
          const code=(x,y)=>Math.floor(y/TS)*MAP+Math.floor(x/TS);
          const reachable=(x,y,r)=>{
            for(let v=-r;v<=r;v+=4) for(let u=-r;u<=r;u+=4)
              if(u*u+v*v<=r*r && w.flow[code(x+u,y+v)]<1e9) return true;
            return false;
          };
          check(reachable(w.terminal.x,w.terminal.y,22),'terminal');
          for(const o of G.nodes) {
            check(reachable(o.x,o.y,20),'node '+o.i);
            check(!plan.solid(o.x,o.y+46),'respawn '+o.i);
            check(!plan.solid(o.x,o.y),'plate '+o.i);
          }
          if(hw) {
            check(HW.rigs.length===10,'rig count');
            for(const r of HW.rigs) check(reachable(r.x,r.y,21),'miner');
            check(reachable(w.shrine.x,w.shrine.y,38),'statue');
            for(const [x,y] of HW.map.farms) check(reachable(x+OX,y,28),'state farm');
          }
          for(const b of plan.rects) {
            check(w.blocked[code(b.bx+8,b.by+8)]===1,'terrain missing from flow');
            const p={x:b.bx+1,y:b.by+8};
            w.collideCircle(p,4);
            check(p.x<=b.bx,'collision '+b.z);
          }
          const paths=[];
          for(const [j,gate] of w.gates.entries()) {
            check(w.flow[code(gate.ex,gate.ey)]<1e9,'gate '+j);
            for(const [r,ox,oy] of [[5,0,0],[9,0,0],[10,0,0],[5,-7,-5],[9,7,5],[10,-7,5],[11,0,0],[11,7,-5]]) {
              const e={x:gate.ex+ox,y:gate.ey+oy};
              let steps=0;
              while(steps<2000 && w.distToNode(e.x,e.y)>r+6) {
                const [vx,vy]=w.flowDir(e.x,e.y);
                e.x+=vx; e.y+=vy; w.collideCircle(e,r); steps++;
              }
              if(steps===2000) fail.push(key+' stuck '+j+' r'+r+' at '+Math.round(e.x-OX)+','+Math.round(e.y));
              if(r===5 && !ox) paths.push(steps);
            }
          }
          // Mobile aim must prefer a clear target to a closer enemy across a building.
          if(id==='us') {
            const b=plan.rects.find(b=>b.z===Terrain.BLOCK && b.bh<=64 && b.bw>=32);
            const x=b.bx+16,y=b.by-16;
            const far={x:x+118,y,entered:true}, hidden={x,y:b.by+b.bh+14,entered:true};
            G.enemies=[hidden,far];
            check(touchAim({x,y})===far,'auto-aim through building');
            G.enemies=[];
          }
          // A flying enemy's drop has to land where the player can pick it up.
          const b=plan.rects[0];
          dropPickup('coin',b.bx+b.bw/2,b.by+b.bh/2);
          check(!plan.solid(G.picks[0].x,G.picks[0].y),'inaccessible drop');
          G.picks=[];
          // Confirm path fields survive a change of objective, including the last surviving outpost.
          for (let slot=1;slot<5;slot++) {
            G.nodes.forEach(n=>n.state=n.i===slot?'alive':n.main?'dead':'empty');
            syncNodeProps();
            check(w.gates.every(g=>w.flow[code(g.ex,g.ey)]<1e9),'isolated outpost '+slot);
          }
          G.nodes.forEach(n=>n.state=n.main?'alive':'empty'); syncNodeProps();
          G.wave=hw?11:9; G.startWave(); G.bossT=0; G.updateWorld(1/60,false);
          check(G.boss && G.boss.type===w.stage.bigs[0] && Math.hypot(G.boss.x-w.bossGate.sx,G.boss.y-w.bossGate.sy)<12,'boss spawn');
          if(hw) {
            HW.rigs.forEach(r=>HW.setRig(r,'ours')); HW.buildFlow();
            check(w.gates.every(g=>HW.flow[code(g.ex,g.ey)]<1e9),'isolated rig');
          }
          G.start(i);
          const cells=Array.from(plan.cells), counts=Array.from({length:10},(_,v)=>cells.filter(q=>q===v).length);
          check(counts[[1,2,3,4][i]]>20,'signature terrain');
          if(!i) check(counts[5] && counts[6],'both bridge orientations');
          if(i===3) check(w.gates.filter(g=>g.kind==='metro').length===2,'subway entrances');
          const floor=shots?w.floor.toDataURL():null;
          if(shots) {
            const [x,y]=[[80,340],[100,400],[255,hw?800:560],[138,588]][i];
            G.banners=[]; G.toasts=[]; HW.card=null; G.player.x=OX+x;G.player.y=y;
            G.cam.x=clamp(G.player.x-VW/2,0,WORLD-VW); G.cam.y=clamp(y-125,0,WORLD-VH);
            G.t=4; TXQ.length=0;render();present();
          }
          return {key,load,paths,counts,fail,floor};
        },{hw,i,shots:!!process.env.SHOTS});
        const {key,load,paths,counts,fail,floor}=result;
        console.log(key,load+'ms',paths.join('/'),counts.join('/'),fail.join(' | '));
        issues.push(...fail); seen.add(paths.join(','));
        if(floor) {
          fs.writeFileSync('dist/v31-'+key+'-floor.png',Buffer.from(floor.split(',')[1],'base64'));
          await page.screenshot({path:'dist/v31-'+key+'.png'});
        }
      }
    }
    assert.equal(seen.size,8); assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);
    console.log('OK: all eight terrain plans');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
