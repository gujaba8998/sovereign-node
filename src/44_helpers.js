'use strict';
// ============================================================================
// Helper roster and legacy selection helpers. To add a new helper: add an entry
// here, art in bakeCrew (or its own bake), and behaviour in CREW / 43_crew.js.
// The chosen helpers take turns: one arrives on odd waves from wave 3.
// ============================================================================
const HELPERS = [
  { id: 'ped', name: "P'PED", col: C.PNK, role: ['HEAL + DMG BUFF', 'REPAIRS NODES'], port: () => ATLAS.crew.ped.port, idle: () => ATLAS.crew.ped.idle },
  { id: 'jakk', name: 'JAKK GD', col: C.MAG, role: ['WEB SHOTS', 'SLOW HOSTILES'], port: () => ATLAS.crew.jakk.port, idle: () => ATLAS.crew.jakk.idle },
  { id: 'piranya', name: 'PIRANYA', col: C.BTC, role: ['CHOMPS HOSTILES', 'EATS SCAMMERS'], port: () => ATLAS.crew.piranya.port, idle: () => ATLAS.crew.piranya.idle },
];
const HELPER_MAX = 3, HELPER_KEY = 'sovereign-node-helpers';
function loadHelpers() {
  let h = null; try { h = JSON.parse(localStorage.getItem(HELPER_KEY)); } catch (e) { }
  if (!Array.isArray(h)) h = ['ped', 'jakk', 'piranya'];
  h = h.filter(id => HELPERS.some(x => x.id === id));
  if (typeof DEMO_HELPER !== 'undefined' && DEMO_HELPER && DEMO_HELPER !== 'tum') h = [DEMO_HELPER].concat(h.filter(id => id !== DEMO_HELPER));
  h = h.slice(0, HELPER_MAX);
  return h.length ? h : ['ped', 'jakk', 'piranya'];
}
function saveHelpers() { try { localStorage.setItem(HELPER_KEY, JSON.stringify(G.helpers)); } catch (e) { } }
function helperFor(w) { if (w === 1 && typeof DEMO_HELPER !== 'undefined' && DEMO_HELPER) return DEMO_HELPER; const h = G.helpers || []; return w >= 3 && w % 2 === 1 && h.length ? h[((w - 3) / 2) % h.length] : null; } // a helper visits every other wave

// --- select screen -----------------------------------------------------------
function crewSelLayout() {
  const n = HELPERS.length, cols = Math.min(n, Math.floor((VW - 16) / 110)), w = 104, h = 96, gap = 6;
  const rows = Math.ceil(n / cols), x0 = Math.round((VW - (cols * w + (cols - 1) * gap)) / 2), y0 = 40;
  return { cards: HELPERS.map((H, i) => ({ x: x0 + (i % cols) * (w + gap), y: y0 + Math.floor(i / cols) * (h + gap), w, h })), back: { x: 8, y: 5, w: 52, h: 14 }, go: { x: Math.round(VW / 2 - 60), y: Math.min(VH - 24, y0 + rows * (h + gap) + 8), w: 120, h: 18 } };
}
function openCrewSel(si) { G.start(si); Audio.ui(); } // helpers are now picked mid-run from Helper Beacons
function toggleHelper(id) {
  const h = G.helpers, k = h.indexOf(id);
  if (k >= 0) h.splice(k, 1); else { if (h.length >= HELPER_MAX) h.shift(); h.push(id); }
  saveHelpers(); Audio.ui();
}
function updateCrewSel() {
  const I = Input, L = crewSelLayout();
  for (let i = 0; i < HELPERS.length && i < 9; i++) if (I.pressed['Digit' + (i + 1)]) toggleHelper(HELPERS[i].id);
  const go = () => { if (!G.helpers.length) { Audio.deny(); return; } saveHelpers(); G.start(G.pendingStage); };
  if (I.clicked) {
    if (inRect(I.vx, I.vy, L.back)) { G.state = 'stages'; Audio.ui(); return; }
    if (inRect(I.vx, I.vy, L.go)) { go(); return; }
    L.cards.forEach((r, i) => { if (inRect(I.vx, I.vy, r)) toggleHelper(HELPERS[i].id); });
  }
  if (I.pressed.Enter || I.pressed.Space) { go(); return; }
  if (I.pressed.Escape) G.state = 'stages';
}
function drawCrewSel(ctx, t) {
  ctx.globalAlpha = 0.7; ctx.fillStyle = PAL[C.K]; ctx.fillRect(0, 0, VW, VH); txDim(0.7); ctx.globalAlpha = 1;
  const L = crewSelLayout();
  text(ctx, 'CHOOSE 3 HELPERS', VW / 2, 8, C.OR2, 'c');
  text(ctx, 'THEY TAKE TURNS ARRIVING, ONE PER WAVE FROM WAVE 2', VW / 2, 18, C.SL6, 'c'); text(ctx, 'AJARN TUM COMES BY HIMSELF WHEN THINGS GET CRITICAL', VW / 2, 28, C.OR2, 'c');
  button(ctx, L.back, 'BACK', false, C.CY1);
  HELPERS.forEach((H, i) => {
    const r = L.cards[i], k = G.helpers.indexOf(H.id), on = k >= 0, hov = inRect(Input.vx, Input.vy, r);
    panel(ctx, r.x, r.y, r.w, r.h, on ? H.col : hov ? C.SL5 : C.SL3, on ? C.BR1 : C.K, 0.95);
    ctx.drawImage(H.port()[Math.floor(t * 2 + i) % 2], r.x + 4, r.y + 4);
    const s = H.idle()[Math.floor(t * 2) % 2]; drawSpr(ctx, s, r.x + r.w - 18, r.y + 38); drawSprE(ctx, s, r.x + r.w - 18, r.y + 38);
    text(ctx, H.name, r.x + 6, r.y + 44, on ? C.WHITE : C.PALE);
    H.role.forEach((ln, j) => text(ctx, ln, r.x + 6, r.y + 58 + j * 11, on ? H.col : C.SL5));
    if (on) { panel(ctx, r.x + r.w - 18, r.y + r.h - 16, 14, 12, H.col, C.K, 1); text(ctx, String(k + 1), r.x + r.w - 11, r.y + r.h - 13, C.WHITE, 'c'); }
    else text(ctx, Touch.on ? '' : '[' + (i + 1) + ']', r.x + r.w - 6, r.y + r.h - 12, C.SL4, 'r');
  });
  button(ctx, L.go, G.helpers.length ? 'DEPLOY' : 'PICK A HELPER', Math.floor(t * 2) % 2 === 0 && G.helpers.length > 0);
}
