// ============================================================================
// Meta-progression (Cold Vault, saved in localStorage) + touch controls
// ============================================================================
const META_KEY = 'sovereign-node-meta-v1';
const META_UPG = [
  { id: 'might', name: 'MIGHT', desc: '+6% DAMAGE' }, { id: 'vital', name: 'VITALITY', desc: '+12 MAX HP' },
  { id: 'guard', name: 'MULTISIG GUARD', desc: '-4% DAMAGE TAKEN' }, { id: 'greed', name: 'GREED', desc: '+10% SATS PICKED UP' },
  { id: 'growth', name: 'GROWTH', desc: '+10% XP' }, { id: 'hash', name: 'HASHPOWER', desc: '+10% HASHRATE' },
  { id: 'capital', name: 'SEED CAPITAL', desc: '+40 STARTING SATS' }, { id: 'firewall', name: 'NODE ARMOR', desc: '+50 NODE INTEGRITY' },
  { id: 'reboot', name: 'FAST REBOOT', desc: '-0.6S RESPAWN TIME' }, { id: 'luck', name: 'NONCE LUCK', desc: '+3% CRIT CHANCE' },
];
const META_MAX = 5;
const metaCost = l => [60, 150, 300, 520, 800][l] || 0;
const Meta = {
  d: { vault: 0, lv: {}, best: 0, runs: 0 },
  load() { try { const s = localStorage.getItem(META_KEY); if (s) this.d = Object.assign(this.d, JSON.parse(s)); } catch (e) { } this.d.lv = this.d.lv || {}; },
  save() { try { localStorage.setItem(META_KEY, JSON.stringify(this.d)); } catch (e) { } },
  l(id) { return this.d.lv[id] || 0; },
  apply(p) { // called at run start
    p.metaDmg = 1 + 0.06 * this.l('might'); p.dmgMult = p.metaDmg;
    p.maxhp += 12 * this.l('vital'); p.hp = p.maxhp;
    p.armorX += 0.04 * this.l('guard'); p.crit += 0.03 * this.l('luck');
    G.sats += 40 * this.l('capital');
  },
  bank() { // end of run → vault sats
    const s = G.stats, waves = Math.max(0, G.phase === 'inter' ? G.wave : G.wave - 1);
    const v = Math.floor(s.earned * 0.12 + waves * 12 + s.kills * 0.15 + (s.bosses || 0) * 80);
    this.d.vault += v; this.d.runs++; this.d.best = Math.max(this.d.best, waves); this.d.sbest = this.d.sbest || {}; const sid = HW.on ? HW.bestKey(World.stage.id) : World.stage.id; this.d.sbest[sid] = Math.max(this.d.sbest[sid] || 0, waves); this.save(); return v;
  },
};
Meta.load();

// ---- title / vault UI
const menuWidth=Math.round(VW*0.36), menuX=VW-menuWidth-18;
const TITLE_BTN = {
  start:{x:menuX,y:96,w:menuWidth,h:41}, outfit:{x:menuX,y:144,w:menuWidth,h:34},
  vault:{x:menuX,y:185,w:menuWidth,h:34},
  lang:{x:VW-213,y:6,w:77,h:26}, fx:{x:VW-131,y:6,w:94,h:26},
  sound:{x:128,y:6,w:59,h:26}, help:{x:VW-288,y:6,w:70,h:26}, back:{x:VW/2-62,y:216,w:124,h:29}
};
const OVER_BTN={start:{x:VW/2-104,y:192,w:100,h:30},vault:{x:VW/2+4,y:192,w:100,h:30}};
function updateTitle() {
  const I = Input;
  if (G.state === 'vault') { Store.update(true); return; }
  if (G.state === 'stages') { updateStages(); return; }
  if (G.state === 'crew') { updateCrewSel(); return; }
  if (Outfit.draft) { Outfit.update(I); return; }
  if (SoundRoom.open) { SoundRoom.update(I); return; }
  if (Deck.help) {
    if (I.pressed.Escape || I.pressed.Enter || I.pressed.KeyH || (I.clicked && Deck.hit(TITLE_BTN.back))) { Deck.help=false; Audio.ui(); }
    return;
  }
  if (G.state === 'title' && updateZap()) return;
  if (I.pressed.KeyJ || (I.clicked && Deck.hit(TITLE_BTN.sound))) { SoundRoom.enter(); return; }
  if (I.pressed.KeyH || (I.clicked && Deck.hit(TITLE_BTN.help))) { Deck.help=true; Audio.init(); Audio.ui(); return; }
  if (I.pressed.ArrowUp || I.pressed.ArrowDown || I.pressed.Tab) {
    Deck.focus=md(Deck.focus+(I.pressed.ArrowUp?-1:1),3); Audio.ui(); return;
  }
  if (I.pressed.Enter || I.pressed.Space) {
    const focus=Touch.on?0:Deck.focus;
    Deck.focus=0;
    if(focus===1) { Outfit.open(); Audio.ui(); return; }
    if(focus===2) { G.state='vault'; Audio.ui(); return; }
  }
  if (I.pressed.KeyC || (I.clicked && inRect(I.vx, I.vy, TITLE_BTN.outfit))) {
    Audio.init(); Audio.ui(); Outfit.open(); return;
  }
  if ((I.clicked && inRect(I.vx, I.vy, TITLE_BTN.fx)) || I.pressed.KeyB) {
    Quality.cycle(); Audio.init(); Audio.ui(); return;
  }
  if ((I.clicked && inRect(I.vx, I.vy, TITLE_BTN.lang)) || I.pressed.KeyL) { setLang(LANG === 'th' ? 'en' : 'th'); Audio.init(); Audio.ui(); return; }
  if (I.clicked) {
    if (inRect(I.vx, I.vy, TITLE_BTN.start)) { G.state = 'stages'; Audio.init(); Audio.ui(); }
    else if (inRect(I.vx, I.vy, TITLE_BTN.vault)) { G.state = 'vault'; Audio.ui(); }
  }
  if (I.pressed.Enter || I.pressed.Space) { G.state = 'stages'; Audio.init(); Audio.ui(); }
  if (I.pressed.KeyV) G.state = 'vault';
}
function button(ctx, r, label, hot, col = C.BTC) {
  const h = inRect(Input.vx, Input.vy, r);
  panel(ctx, r.x, r.y, r.w, r.h, h || hot ? C.OR3 : col, h ? C.OR1 : C.BR1, 1);
  text(ctx, label, r.x + r.w / 2, r.y + Math.round(r.h / 2) - 3, C.WHITE, 'c');
}
// ---------------------------------------------------------------------------
// TOUCH: left virtual joystick, auto-aim + auto-fire, action buttons
// ---------------------------------------------------------------------------
const Touch = { on: IS_TOUCH, fsTried: false, joy: null, btnDown: {}, portrait: false };
function touchButtons() {
  const B = [
    { id: 'melee', x: VW-42, y: VH-49, r:27, label:'EMP', sub:'BATON' },
    { id: 'nade', x: VW-105, y: VH-28, r:20, label:'Q', sub:'' },
    { id: 'swap', x: VW-105, y: VH-81, r:20, label:'GUN', sub:'' },
  ];
  if (G.state === 'play' && G.phase === 'inter' && !G.terminal && !G.cards) {
    B.push({ id: 'term', x: VW-42, y: VH-114, r:22, label: 'SHOP', sub: '' });
    B.push({ id: 'deploy', x: VW-105, y: VH-135, r:20, label: 'GO', sub: '' });
  }
  if (G.state === 'play' && G.buildHint && !G.terminal && !G.cards) B.push({ id: 'build', x: VW-160, y: VH-94, r:19, label: 'BUILD', sub: '' });
  B.push({ id: 'music', x: VW - 17, y: 72, r: 12, label: Music.on ? 'M' : 'X', sub: '' });
  return B;
}
const FS_BTN = { x: 0, y: 0, r: 10 };
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsAvail = () => { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen) && document.fullscreenEnabled !== false; };
const standalone = () => { try { return matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches; } catch (e) { return false; } };
function fsButton() { if (Deck.help || Outfit.draft || G.zap || G.terminal || G.cards || (G.state!=='play' && G.state!=='title') || !Touch.on || fsEl() || standalone() || !fsAvail()) return false; FS_BTN.x = VW - 16; FS_BTN.y = G.state === 'play' ? 106 : 19; return true; }
// Enter once by itself; if the browser refuses, the next tap tries again.
function autoFullscreen() {
  if (!Touch.on || Touch.fsTried || fsEl() || standalone() || !fsAvail()) return;
  Touch.fsTried = true; goFullscreen();
}
function goFullscreen() {
  const d = document.documentElement;
  try {
    const r = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen && d.webkitRequestFullscreen();
    const lock = () => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } };
    if (r && r.then) r.then(lock, () => { Touch.fsTried = false; }); else lock();
  } catch (e) { Touch.fsTried = false; }
}
function drawFsButton(ctx, t) {
  if (!fsButton()) return;
  const { x, y, r } = FS_BTN; ctx.globalAlpha = 0.8; ctx.fillStyle = PAL[C.K]; for (let i = 1; i < r; i += 2) pxRing(ctx, x, y, i, 1);
  ctx.fillStyle = PAL[C.BTC]; pxRing(ctx, x, y, r, 1); ctx.globalAlpha = 1;
  // four corner brackets = "expand"
  ctx.fillStyle = PAL[C.WHITE];
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const cx = x + sx * 4 - (sx > 0 ? 1 : 0), cy = y + sy * 4 - (sy > 0 ? 1 : 0); ctx.fillRect(Math.min(cx, cx - sx * 2), cy, 3, 1); ctx.fillRect(cx, Math.min(cy, cy - sy * 2), 1, 3); }
  if (G.state !== 'play' && G.state !== 'title' && Math.floor(t * 1.5) % 2 === 0) text(ctx, 'FULLSCREEN', x - 14, y - 2, C.OR3, 'r');
}
function touchToVirtual(tc) { const dpr = EDPR(); return [(tc.clientX * dpr - OFFX) / SCALE, (tc.clientY * dpr - OFFY) / SCALE]; }
function setupTouch() {
  const opts = { passive: false };
  const modal = () => G.state !== 'play' || G.terminal || G.cards;
  addEventListener('touchstart', ev => {
    ev.preventDefault(); Audio.init();
    Touch.on = true;
    if (Touch.portrait) return; // the rotate screen hides the menu, so a tap there only enters fullscreen
    for (const tc of ev.changedTouches) {
      const [x, y] = touchToVirtual(tc);
      if (fsButton() && Math.hypot(x - FS_BTN.x, y - FS_BTN.y) < FS_BTN.r + 6) { Touch.fsTap = true; continue; }
      Input.vx = clamp(x, 0, VW - 1); Input.vy = clamp(y, 0, VH - 1);
      // In both stores commit only on a clean release. A drag, cancellation or
      // a second finger must not move a pending selection onto the buy button.
      if (G.terminal || G.state==='vault') {
        if (Touch.pending) Touch.pending.cancel=true;
        else Touch.pending={id:tc.identifier,x,y,cancel:false};
        continue;
      }
      if (modal()) { Input.clicked = true; continue; }
      const b = touchButtons().find(b => Math.hypot(x - b.x, y - b.y) < b.r + 6);
      if (b) {
        Touch.btnDown[tc.identifier] = b.id;
        if (b.id === 'melee') Input.pressed.Space = true;
        if (b.id === 'nade') Input.pressed.KeyQ = true;
        if (b.id === 'swap') Input.wheel = 1;
        if (b.id === 'term') Input.pressed.Tab = true;
        if (b.id === 'deploy') Input.pressed.Enter = true;
        if (b.id === 'build') Input.pressed.KeyE = true;
        if (b.id === 'music') Music.toggle();
        continue;
      }
      if (x < VW * 0.55 && !Touch.joy) Touch.joy = { id: tc.identifier, ox: x, oy: y, x, y };
    }
  }, opts);
  addEventListener('touchmove', ev => {
    ev.preventDefault();
    for (const tc of ev.changedTouches) {
      const [x, y] = touchToVirtual(tc);
      if (Touch.pending && Touch.pending.id===tc.identifier && Math.hypot(x-Touch.pending.x,y-Touch.pending.y)>8) Touch.pending.cancel=true;
      if (Touch.joy && tc.identifier === Touch.joy.id) { Touch.joy.x = x; Touch.joy.y = y; const dx = x - Touch.joy.ox, dy = y - Touch.joy.oy, d = Math.hypot(dx, dy); if (d > 40) { Touch.joy.ox = x - dx / d * 40; Touch.joy.oy = y - dy / d * 40; } }
      else if (modal()) { Input.vx = clamp(x, 0, VW - 1); Input.vy = clamp(y, 0, VH - 1); }
    }
  }, opts);
  const end = ev => {
    if (ev.type==='touchend') { if (Touch.fsTap) Touch.fsTried=false; autoFullscreen(); }
    Touch.fsTap=false;
    for (const tc of ev.changedTouches) {
      const q=Touch.pending;
      if (q && tc.identifier===q.id) {
        const [x,y]=touchToVirtual(tc);
        if (ev.type==='touchend' && !q.cancel && (G.terminal || G.state==='vault') && Math.hypot(x-q.x,y-q.y)<=8) {
          Input.vx=q.x; Input.vy=q.y; Input.clicked=true;
        }
        Touch.pending=null;
      }
      if (Touch.joy && tc.identifier===Touch.joy.id) Touch.joy=null;
      delete Touch.btnDown[tc.identifier];
    }
  };
  addEventListener('touchend', end, opts); addEventListener('touchcancel', end, opts);
  // Turning the phone sideways may enter fullscreen without a tap, but Chrome only allows it
  // synchronously inside this event (not window.orientationchange, not after a timeout).
  try {
    screen.orientation.addEventListener('change', () => {
      if (!/^landscape/.test(screen.orientation.type)) return;
      Touch.fsTried = false; autoFullscreen();
    });
  } catch (e) { }
  // Android drops fullscreen when the player switches apps: the first tap back restores it.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Touch.fsTried = false; });
  addEventListener('mousemove', () => { if (Touch.on && !('ontouchstart' in window)) Touch.on = false; });
}
// movement vector from joystick
function touchMove() { if (!Touch.joy) return [0, 0]; const dx = Touch.joy.x - Touch.joy.ox, dy = Touch.joy.y - Touch.joy.oy, d = Math.hypot(dx, dy); if (d < 4) return [0, 0]; const m = Math.min(1, d / 26); return [dx / d * m, dy / d * m]; }
// auto-aim target for touch play
function touchAim(p) {
  let best = null, bd = 200 * 200;
  // Don't waste auto-fire on the other side of a city block. Water and garden banks
  // still allow crossfire. Only test the ray for candidates closer than the best so far.
  const city=World.stage.id==='us';
  for (const e of G.enemies) {
    if (e.dead || !e.entered) continue;
    const ey=e.y-(e.hb?22:e.type==='drone'?e.z*.6:6), d=dist2(p.x,p.y,e.x,ey);
    if (d<bd && !(city && World.crosses(p.x,p.y,e.x,e.y))) { bd=d; best=e; }
  }
  if (G.boss && G.boss.entered && !G.boss.dead && !best &&
      !(city && World.crosses(p.x,p.y,G.boss.x,G.boss.y))) best=G.boss;
  return best;
}
function drawTouchUI(ctx, t) {
  if (!Touch.on || G.state !== 'play' || G.terminal || G.cards) return;
  // joystick
  const j = Touch.joy, ox = j ? j.ox : 62, oy = j ? j.oy : VH - 62;
  ctx.globalAlpha = j ? 0.68 : 0.32;
  Visual.control(ctx, ox, oy, 30, C.CY);
  const [mx, my] = touchMove();
  Visual.control(ctx, ox + mx * 26, oy + my * 26, 10, C.CY2);
  ctx.globalAlpha = 1;
  const p = G.player;
  for (const b of touchButtons()) {
    const down = Object.values(Touch.btnDown).includes(b.id);
    ctx.globalAlpha = down ? 0.97 : 0.74;
    const col = b.id === 'melee' ? C.CY : b.id === 'nade' ? C.CY2 : b.id === 'deploy' ? C.BTC :
      b.id === 'term' ? C.GR2 : b.id === 'build' ? C.CY2 : C.PALE;
    Visual.control(ctx, b.x, b.y, b.r, down ? C.WHITE : col);
    if (b.id === 'melee' && p.meleeCd > 0) { ctx.fillStyle = PAL[C.SL3]; pxRing(ctx, b.x, b.y, b.r * clamp(p.meleeCd / 0.5, 0, 1), 1); }
    ctx.globalAlpha = 1;
    const name=b.label;
    if (b.id==='nade') {
      Store.icon(ctx,{id:'emp'},b.x-6,b.y,15,15);
      Deck.type(ctx,String(p.emp||0),b.x+7,b.y+1,11,p.emp?Deck.ink:Deck.soft,'center',12);
    } else if(b.id==='swap') {
      Store.icon(ctx,{id:p.weapon},b.x,b.y-5,19,11);
      Deck.type(ctx,name,b.x,b.y+7,9,Deck.ink,'center',31);
    } else {
      const ink=b.id==='term'?Deck.good:b.id==='deploy'?Deck.orange:Deck.ink;
      Deck.type(ctx,name,b.x,b.y-(b.sub?5:0),b.id==='term'?11:10,ink,'center',b.r*2-5);
      if (b.sub) Deck.type(ctx,b.sub,b.x,b.y+7,9.5,Deck.cyan,'center',b.r*2-6);
    }
  }
}
function drawRotate(dx, w, h) { // first screen on a phone held upright, so native-resolution type
  const u = w / 100, m = w / 2, y = h * 0.42;
  dx.fillStyle = '#07070d'; dx.fillRect(0, 0, w, h);
  dx.strokeStyle = PAL[C.BTC]; dx.lineWidth = Math.max(2, u * 0.9); dx.strokeRect(m - 17 * u, y - 26 * u, 34 * u, 18 * u);
  dx.fillStyle = PAL[C.BTC]; dx.fillRect(m - 14.5 * u, y - 19 * u, u, 4 * u);
  dx.textAlign = 'center'; dx.textBaseline = 'middle';
  const line = (s, size, dy, col) => { dx.font = `600 ${Math.round(size * u)}px ${TH_FONT}`; dx.fillStyle = PAL[col]; dx.fillText(tr(s), m, y + dy * u, 92 * u); };
  line('ROTATE YOUR PHONE', 8, 4, C.BTC); line('SOVEREIGN NODE PLAYS IN LANDSCAPE', 4.4, 14, C.PALE);
  if (fsAvail() && !fsEl()) line('OR JUST TAP THE SCREEN', 5, 25, C.CY2);
  dx.textAlign = 'left';
}
