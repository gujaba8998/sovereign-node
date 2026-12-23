// ============================================================================
// Country select screen + per-stage weather
// ============================================================================
const STAGE_UI = { x0: 9, y:39, w:Math.floor((VW-36)/4), h:177, gap:6, back:{x:9,y:6,w:72,h:26} };
const stageRect = i => ({ x: STAGE_UI.x0 + i * (STAGE_UI.w + STAGE_UI.gap), y: STAGE_UI.y, w: STAGE_UI.w, h: STAGE_UI.h });
function updateStages() {
  const I = Input;
  if (I.pressed.KeyH || (I.clicked && inRect(I.vx, I.vy, HW.btn))) { HW.want = !HW.want; if (HW.want) G.stageSel = 0; Audio.ui(); return; }
  if (G.stageSel === undefined) G.stageSel = Math.max(0, STAGES.indexOf(World.stage));
  if (I.vx !== G._lvx || I.vy !== G._lvy) { G._lvx = I.vx; G._lvy = I.vy; STAGES.forEach((st, i) => { if (inRect(I.vx, I.vy, stageRect(i))) G.stageSel = i; }); }
  if (I.pressed.ArrowLeft || I.pressed.KeyA) { G.stageSel = (G.stageSel + 3) % 4; Audio.ui(); }
  if (I.pressed.ArrowRight || I.pressed.KeyD) { G.stageSel = (G.stageSel + 1) % 4; Audio.ui(); }
  for (let i = 0; i < 4; i++) if (I.pressed['Digit' + (i + 1)]) { deployStage(i); return; }
  if (I.clicked) {
    if (inRect(I.vx, I.vy, STAGE_UI.back)) { G.state = 'title'; Audio.ui(); return; }
    const i = STAGES.findIndex((st, k) => inRect(I.vx, I.vy, stageRect(k)));
    if (i >= 0) { deployStage(i); return; }
  }
  if (I.pressed.Enter || I.pressed.Space) { deployStage(G.stageSel); return; }
  if (I.pressed.Escape) G.state = 'title';
}
// Hashwar only has a Thailand map for now
function deployStage(i) { if (HW.want && STAGES[i].id !== 'th') { Audio.deny(); return; } openCrewSel(i); }
const SKY_CACHE = [];
function stageSky(i, w, h) {
  if (SKY_CACHE[i]) return SKY_CACHE[i];
  const sky = [[C.MID, C.PU0], [C.PU0, C.MID], [C.BR1, C.MID], [C.MID, C.SL1]][i], p = new Pnt(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.set(x, y, bayer(x, y) < y / h ? sky[1] : sky[0]);
  if (i === 1) for (let y = 0; y < 40; y++) for (let x = -y * 1.7 - 3; x <= y * 1.7 + 3; x++) p.set(w * 0.8 + x, h - 44 + y, y < 9 ? ((x + y) % 3 ? C.WHITE : C.PALE) : bayer(x, y) < 0.3 ? C.SL2 : C.SL1); // Mt Fuji
  if (i === 2) for (let y = 0; y < 30; y++) for (let x = -y * 1.6; x <= y * 1.6; x++) p.set(w * 0.25 + x, h - 34 + y, y < 3 ? C.OR1 : C.BR1); // volcano
  return (SKY_CACHE[i] = p.toCanvas());
}
function drawStages(ctx, t) {
  const D=Deck;
  D.dim(ctx);
  D.type(ctx,'CHOOSE YOUR JURISDICTION',VW/2,19,14,D.ink,'center',VW-250);
  D.action(ctx,STAGE_UI.back,'BACK');
  D.action(ctx,HW.btn,HW.want?'MODE: HASHWAR':'MODE: CLASSIC',HW.want?'main':'active',10);
  const sel = G.stageSel === undefined ? 0 : G.stageSel, sb = Meta.d.sbest || {};
  STAGES.forEach((st, i) => {
    const r = stageRect(i), on = i === sel, first = TXQ.length;
    D.plate(ctx,r,on?D.raised:D.inset,on?D.orange:D.edge);
    // landmark window
    const wx = r.x + 4, wy = r.y + 4, ww = r.w - 8, wh = 96;
    ctx.drawImage(stageSky(i, ww, wh), wx, wy);
    for (let k = 0; k < 12; k++) { ctx.fillStyle = PAL[(k + Math.floor(t * 2)) % 5 ? C.SL5 : C.WHITE]; ctx.fillRect(wx + (k * 37 + i * 11) % ww, wy + (k * 23) % 40, 1, 1); }
    const L=ATLAS.stage[st.landmark], scale=Math.min(1,(wh-7)/L.h);
    const lw=Math.round(L.w*scale), lh=Math.round(L.h*scale);
    const lx=wx+Math.round((ww-lw)/2), ly=wy+wh-lh-2;
    ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
    ctx.fillStyle = PAL[C.SL1]; ctx.fillRect(wx, wy + wh - 4, ww, 4);
    ctx.save(); ctx.globalCompositeOperation='lighter';
    Visual.glow(ctx,wx+ww/2,wy+70,District.themes[st.id].light,59,0.53);
    ctx.restore();
    ctx.drawImage(L.c,lx,ly,lw,lh);
    if(L.e)ctx.drawImage(L.e,lx,ly,lw,lh);
    if (st.weather === 'sakura') for (let k = 0; k < 14; k++) { ctx.fillStyle = PAL[k % 3 ? C.PNK : C.WHITE]; ctx.fillRect(wx + ((k * 29 + t * 14) % ww), wy + ((k * 17 + t * 22) % wh), 2, 1); }
    if (st.weather === 'snow') for (let k = 0; k < 24; k++) { ctx.fillStyle = PAL[C.WHITE]; ctx.fillRect(wx + ((k * 31 + Math.sin(t + k) * 3) % ww + ww) % ww, wy + ((k * 13 + t * 18) % wh), 1, 1); }
    if (st.weather === 'embers') for (let k = 0; k < 14; k++) { ctx.fillStyle = PAL[k % 2 ? C.OR2 : C.BTC]; ctx.fillRect(wx + (k * 23) % ww, wy + wh - ((k * 19 + t * 16) % wh), 1, 1); }
    if (st.weather === 'rain') for (let k = 0; k < 20; k++) { ctx.fillStyle = PAL[C.SL5]; const x = wx + (k * 27) % ww, y = wy + ((k * 31 + t * 160) % wh); ctx.fillRect(x, y, 1, 3); }
    ctx.restore();
    ctx.fillStyle = PAL[on ? C.OR2 : C.SL3]; ctx.fillRect(wx, wy + wh, ww, 1);
    const cx=r.x+r.w/2, y=r.y, pad=r.x+7, end=r.x+r.w-7;
    ctx.drawImage(ATLAS.stage.flag[st.flag],pad,y+8);
    if ((Meta.d.stars || {})[st.id]) drawStar(ctx,end-4,y+13,true,t);
    D.type(ctx,st.name,cx,y+112,12,on?D.orange:D.ink,'center',r.w-10);
    D.type(ctx,st.city,cx,y+126,9.5,D.soft,'center',r.w-12);
    D.type(ctx,st.perk,cx,y+142,9.5,D.cyan,'center',r.w-10);
    const col=[D.good,D.orange,'#ff9954',D.warn][i];
    for(let j=0;j<4;j++) D.rect(ctx,pad+j*6,y+166-j*2,4,4+j*2,j<=i?col:D.edge);
    D.type(ctx,'BEST W'+(sb[HW.want?'hw':st.id]||0),end,y+163,9.5,D.soft,'right',r.w-42);
    if(on) D.rect(ctx,r.x+4,y+r.h-3,r.w-8,2,D.orange);
    if (HW.want && st.id !== 'th') {
      for (let k = first; k < TXQ.length; k++) TXQ[k].a = 0.25;
      D.rect(ctx,r.x,r.y,r.w,r.h,'rgba(5,10,22,.72)');
      D.type(ctx,'CLASSIC ONLY',cx,y+80,10,D.soft,'center',r.w-10);
    }
  });
  const st=STAGES[sel];
  D.type(ctx,HW.want?'REPAIR MINERS. LINK THEM TO NODES. STOP THE 51% ATTACK.':st.tag,10,231,10,D.ink,'left',VW-151);
  D.type(ctx,HW.want?'12 WAVES   STATE MINING FARMS ON WAVES 3, 6, 9':'WAVE 10 BOSS '+BOSS_LABEL[st.bigs[0]]+'   WAVE 5 MONEY PRINTER',10,249,9.5,D.soft,'left',VW-151);
  D.type(ctx,Touch.on?'TAP TO DEPLOY':'ENTER / CLICK',VW-11,240,11,D.orange,'right',124);
}
// ---- weather particles (screen space). Returns true when rain should be skipped.
const WX = { kind: null, p: [] };
function drawWeather(ctx, camX, camY, t, kind) {
  const dt = Visual.dt;
  if (WX.kind !== kind) {
    WX.kind = kind; WX.p = [];
    const n = kind === 'snow' ? 220 : kind === 'sakura' ? 70 : 80;
    for (let i = 0; i < n; i++) WX.p.push({ x: Math.random() * (VW + 40), y: Math.random() * VH, z: Math.random(), ph: Math.random() * 6.28 });
  }
  const stride = Visual.level === 2 ? 1 : Visual.level === 1 ? 2 : 3;
  for (let i = 0; i < WX.p.length; i += stride) {
    const q = WX.p[i];
    if (kind === 'snow') {
      q.y += (18 + q.z * 26) * dt; q.x += (Math.sin(t * 1.3 + q.ph) * 10 - 6) * dt;
      if (q.y > VH) { q.y = -3; q.x = Math.random() * (VW + 40); }
      if (q.x < -4) q.x += VW + 40;
      ctx.globalAlpha = 0.45 + q.z * 0.45; ctx.fillStyle = PAL[q.z > 0.6 ? C.WHITE : C.PALE];
      const s = q.z > 0.8 ? 2 : 1; ctx.fillRect(Math.round(q.x), Math.round(q.y), s, s);
    } else if (kind === 'sakura') {
      q.y += (16 + q.z * 16) * dt; q.x += (Math.sin(t * 2 + q.ph) * 16 - 18) * dt;
      if (q.y > VH) { q.y = -3; q.x = Math.random() * (VW + 40); }
      if (q.x < -4) q.x += VW + 40;
      ctx.globalAlpha = 0.8; ctx.fillStyle = PAL[q.z > 0.7 ? C.WHITE : q.z > 0.3 ? C.PNK : C.PNK0];
      const flip = Math.sin(t * 5 + q.ph) > 0; ctx.fillRect(Math.round(q.x), Math.round(q.y), flip ? 2 : 1, flip ? 1 : 2);
    } else { // embers rising from the volcano + drifting ash
      if (q.z > 0.35) {
        q.y -= (10 + q.z * 22) * dt; q.x += Math.sin(t * 1.7 + q.ph) * 8 * dt;
        if (q.y < -3) { q.y = VH + 2; q.x = Math.random() * (VW + 40); }
        ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 6 + q.ph)); ctx.fillStyle = PAL[q.z > 0.8 ? C.OR3 : q.z > 0.6 ? C.OR2 : C.BTC];
      } else {
        q.y += (8 + q.z * 12) * dt; q.x -= 6 * dt;
        if (q.y > VH) { q.y = -3; q.x = Math.random() * (VW + 40); }
        ctx.globalAlpha = 0.4; ctx.fillStyle = PAL[C.SL4];
      }
      if (q.x < -4) q.x += VW + 40;
      ctx.fillRect(Math.round(q.x), Math.round(q.y), 1, 1);
    }
  }
  ctx.globalAlpha = 1;
  return kind !== 'sakura';
}
