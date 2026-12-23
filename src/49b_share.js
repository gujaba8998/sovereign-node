'use strict';
// ============================================================================
// Share card (game over) + ?helper=<id> cameo links for helpers to promote.
// ============================================================================
const GAME_URL = 'https://gujaba8998.github.io/sovereign-node/';
const DEMO_HELPER = (() => { try { const id = new URLSearchParams(location.search).get('helper'); return id === 'tum' || HELPERS.some(h => h.id === id) ? id : null; } catch (e) { return null; } })();
const shareBtn = () => ({ x: VW - 106, y: VH - 60, w: 98, h: 14 });
function wavesSurvived() { return Math.max(0, G.phase === 'inter' ? G.wave : G.wave - 1); }
function makeShareCard() {
  const W = 300, H = 158, [c, x] = mkCanvas(W, H), st = World.stage, wv = wavesSurvived();
  // backdrop: night sky + stage landmark
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) { x.fillStyle = PAL[bayer(xx, yy) < yy / H * 0.8 ? C.SL1 : C.MID]; x.fillRect(xx, yy, 1, 1); }
  for (let k = 0; k < 40; k++) { x.fillStyle = PAL[k % 4 ? C.SL5 : C.WHITE]; x.fillRect((k * 53) % W, (k * 29) % 70, 1, 1); }
  const L = ATLAS.stage[st.landmark]; drawSpr(x, L, 244, Math.min(H - 8, L.h + 20)); drawSprE(x, L, 244, Math.min(H - 8, L.h + 20));
  x.fillStyle = PAL[C.K]; x.fillRect(0, H - 10, W, 10);
  x.drawImage(LOGO, 8, 8, Math.min(LOGO.width, 190), Math.round(LOGO.height * Math.min(1, 190 / LOGO.width)));
  const ly = 12 + Math.round(LOGO.height * Math.min(1, 190 / LOGO.width));
  const T = (s, xx, yy, col, al = 'l', sc = 1) => { const keep = LANG; LANG = 'en'; text(x, s, xx, yy, col, al, sc); LANG = keep; };
  T('I SURVIVED', 10, ly + 4, C.PALE);
  T('WAVE ' + wv, 10, ly + 14, C.OR3, 'l', 2);
  T(st.name + ' - ' + (HW.on ? 'HASHWAR' : st.city), 10, ly + 34, C.CY2);
  T('MY HELPERS', 10, ly + 48, C.SL6);
  (G.helpers || []).forEach((id, i) => { const H2 = HELPERS.find(h => h.id === id); if (!H2) return; const s = H2.idle()[0], hx = 22 + i * 40; drawSpr(x, s, hx, ly + 92); drawSprE(x, s, hx, ly + 92); });
  T('CAN YOU BEAT IT?', 10, ly + 98, C.OR2);
  T('(C) GUJABA', 4, H - 8, C.SL5);
  T('GUJABA8998.GITHUB.IO/SOVEREIGN-NODE', W - 4, H - 8, C.OR2, 'r');
  // upscale x4 with hard pixels
  const [o, ox] = mkCanvas(W * 4, H * 4); ox.imageSmoothingEnabled = false; ox.drawImage(c, 0, 0, W * 4, H * 4);
  return o;
}
function doShare() {
  const card = makeShareCard(), wv = wavesSurvived();
  const msg = LANG === 'th' ? `ผมรอดถึงเวฟ ${wv} ใน SOVEREIGN NODE เกมป้องกันโหนด Bitcoin! ใครแน่ลองมา` : `I survived wave ${wv} defending a Bitcoin node in SOVEREIGN NODE! Can you beat it?`;
  const url = card.toDataURL('image/png'), bin = atob(url.split(',')[1]), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const file = new File([u8], `sovereign-node-wave-${wv}.png`, { type: 'image/png' });
  const fallback = () => {
    const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    try { navigator.clipboard.writeText(msg + ' ' + GAME_URL); } catch (e) { }
    G.toast('IMAGE SAVED. LINK COPIED - PASTE IT ANYWHERE', C.CY2, 4);
  };
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], text: msg + ' ' + GAME_URL }).catch(e => { if (e && e.name !== 'AbortError') fallback(); });
    else fallback();
  } catch (e) { fallback(); }
  Audio.ui();
}
function updateShare() { const I = Input; if (I.clicked && inRect(I.vx, I.vy, shareBtn())) { doShare(); return true; } return false; }
function drawShareButton(ctx, t) {
  const r = shareBtn(), h = inRect(Input.vx, Input.vy, r);
  panel(ctx, r.x, r.y, r.w, r.h, h ? C.WHITE : C.CY, h ? C.CY0 : C.K, 0.9);
  text(ctx, 'SHARE SCORE', r.x + r.w / 2, r.y + 4, C.CY2, 'c');
}
