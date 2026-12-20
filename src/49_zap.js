'use strict';
// ============================================================================
// "Zap the creator" — a voluntary Lightning tip. Static LNURL-pay link + QR,
// no backend, and it unlocks NOTHING in the game.
// LNURL decodes to https://walletofsatoshi.com/.well-known/lnurlp/asgard
// ============================================================================
const ZAP = {
  lnurl: 'LNURL1DP68GURN8GHJ7AMPD3KX2AR0VEEKZAR0WD5XJTNRDAKJ7TNHV4KXCTTTDEHHWM30D3H82UNVWQHKZUM8V9EXGVZ6FJM',
  addr: 'asgard@walletofsatoshi.com',
  qrN: 37, qr: '1111111011010110010111000100001111111100000100100010101110101000000100000110111010010110100000011011001010111011011101011000001011011110100101011101101110101111011001010010000100101110110000010101110001100001000011010000011111111010101010101010101010101111111000000001001011010011100100010000000010001011100011001000110000110111110011001000000010000001101000110000011001011011111111101100010111100110011000100010101111111111101110000100001001000011111011110110001001001000100011111011011001010101110110100010100111001110000011110010001100000000001101000001101010000010000111110111011000010111101000100101101000111100010101001001000110001001101001001101100001110110101001111011010110111001001000100010010110111000100111000000001100100000011010100111010000111000111010000100000101001100100110111110101111111011011101011010101001110100110010101110000111000001001010100101000000001101111111110001111000101000100001110010010001001111011001111110001110110110101110011000101110010011010110010111000111010110010100011100011111110010000100011000110101100001100011110001011011111001100000000100010101011000100101000101001111111010010001110011101100101011000100000100000100011100101100110001110010111010101010100011011000001111100111011101000111010100010011110101001110101110100011010011010111001011111101010000010010000000111010000111110101111111111011001101111000100111001100101',
  btnTitle: { x: 9, y: 6, w: 114, h: 26 },
};
const zapBtn = () => G.state === 'over' ? { x: VW - 116, y: VH - 42, w: 108, h: 14 } : ZAP.btnTitle;
let ZAP_QR = null;
function zapQR() { // 37x37 modules, 2px each, 4-module quiet zone
  if (ZAP_QR) return ZAP_QR;
  const n = ZAP.qrN, m = 2, q = 4, [c, x] = mkCanvas((n + q * 2) * m, (n + q * 2) * m);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#07070d';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (ZAP.qr[i * n + j] === '1') x.fillRect((j + q) * m, (i + q) * m, m, m);
  return (ZAP_QR = c);
}
function zapLayout() {
  const w = 282, h = 140, x = Math.round((VW - w) / 2), y = Math.round((VH - h) / 2);
  return { x, y, w, h, open: { x: x + 104, y: y + 72, w: 170, h: 16 }, copy: { x: x + 104, y: y + 92, w: 170, h: 16 }, close: { x: x + 104, y: y + 116, w: 170, h: 16 } };
}
// returns true when the zap button or modal consumed the input
function updateZap() {
  const I = Input;
  if (!G.zap) {
    if (I.clicked && inRect(I.vx, I.vy, zapBtn())) { G.zap = { t: 0, copied: 0 }; Audio.ui(); return true; }
    return false;
  }
  const L = zapLayout();
  if (I.clicked) {
    if (inRect(I.vx, I.vy, L.open)) { try { window.location.href = 'lightning:' + ZAP.lnurl; } catch (e) { } Audio.ui(); }
    else if (inRect(I.vx, I.vy, L.copy)) { try { navigator.clipboard.writeText(ZAP.addr); G.zap.copied = 2; } catch (e) { } Audio.ui(); }
    else if (inRect(I.vx, I.vy, L.close) || !inRect(I.vx, I.vy, L)) { G.zap = null; Audio.ui(); }
  }
  if (I.pressed.Escape) G.zap = null;
  return true;
}
function drawZapButton(ctx, t) {
  const r = zapBtn(), h = inRect(Input.vx, Input.vy, r);
  if(G.state==='title') {
    Deck.plate(ctx,r,Deck.base,h?Deck.orange:Deck.edge);
    Deck.type(ctx,'ZAP THE CREATOR',r.x+17,r.y+13,9.5,Deck.orange,'left',91);
    ctx.fillStyle=Deck.orange;
    for(let j=0;j<6;j++) ctx.fillRect(r.x+10-Math.floor(j/2),r.y+7+j,3,1);
    for(let j=0;j<6;j++) ctx.fillRect(r.x+11-Math.floor(j/2),r.y+12+j,2,1);
    return;
  }
  panel(ctx, r.x, r.y, r.w, r.h, h ? C.OR3 : C.BTC, h ? C.OR1 : C.K, 0.9);
  // tiny lightning bolt
  ctx.fillStyle = PAL[Math.floor(t * 3) % 2 ? C.OR3 : C.BTC];
  for (const [dx, dy] of [[3, 0], [2, 1], [1, 2], [2, 2], [3, 2], [4, 2], [3, 3], [2, 4], [1, 5]]) ctx.fillRect(r.x + 4 + dx, r.y + 4 + dy, 1, 1);
  text(ctx, 'ZAP THE CREATOR', r.x + 13, r.y + 4, C.OR3);
}
function drawZap(ctx, t) {
  if (G.zap) G.zap.copied = Math.max(0, G.zap.copied - 1 / 60);
  const L = zapLayout();
  Deck.dim(ctx);
  panel(ctx, L.x, L.y, L.w, L.h, C.BTC, C.K, 0.97);
  ctx.drawImage(zapQR(), L.x + 6, L.y + 18);
  text(ctx, 'ZAP THE CREATOR', L.x + 104, L.y + 6, C.OR2);
  text(ctx, 'SCAN WITH A LIGHTNING WALLET', L.x + 104, L.y + 20, C.PALE);
  text(ctx, ZAP.addr, L.x + 104, L.y + 32, C.OR3);
  text(ctx, 'A VOLUNTARY TIP.', L.x + 104, L.y + 46, C.SL6);
  text(ctx, 'IT UNLOCKS NOTHING IN GAME.', L.x + 104, L.y + 56, C.SL6);
  button(ctx, L.open, 'OPEN WALLET', false);
  button(ctx, L.copy, G.zap && G.zap.copied > 0 ? 'COPIED!' : 'COPY ADDRESS', false, C.CY1);
  button(ctx, L.close, 'CLOSE', false, C.SL4);
}
