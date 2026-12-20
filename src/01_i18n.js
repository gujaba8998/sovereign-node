'use strict';
// ---- Language (EN pixel font / TH vector overlay)
// Thai glyphs can't live in a 5x7 bitmap font, so Thai text is queued in virtual coords
// and drawn crisp at native display resolution on top of the scaled frame in present().
let LANG = (() => { try { const s = localStorage.getItem('sovereign-node-lang'); if (s) return s; } catch (e) { } return /^th/i.test(navigator.language || '') ? 'th' : 'en'; })();
function setLang(l) { LANG = l; try { localStorage.setItem('sovereign-node-lang', l); } catch (e) { } }
const TH_FONT = '"Chakra Petch", Tahoma, "Leelawadee UI", "Noto Sans Thai", sans-serif';
const TH_RE = /[\u0E00-\u0E7F]/;
const TXQ = [];
let TH_DICT = {}, TH_PAT = [];
const _trCache = new Map();
function tr(s) {
  if (LANG !== 'th') return s;
  let r = _trCache.get(s); if (r !== undefined) return r;
  r = TH_DICT[s];
  if (r === undefined) {
    r = s;
    for (const [re, rep] of TH_PAT) { if (re.test(s)) { r = s.replace(re, typeof rep === 'function' ? rep : rep); break; } }
    // translate known sub-phrases inside composed strings (e.g. "LV 3 > 4  ORBS")
    if (r === s) r = s.replace(/[A-Z][A-Z'!?.\- ]*[A-Z!?.]/g, m => TH_DICT[m] !== undefined && m.length > 6 ? TH_DICT[m] : m);
  }
  if (window.__strs && r === s && /[A-Z]{3}/.test(s)) window.__strs.add(s);
  if (_trCache.size > 3000) _trCache.clear();
  _trCache.set(s, r); return r;
}
const _mc = document.createElement('canvas').getContext('2d');
function thSize(sc) { return 8.5 * sc; }
function thW(s, sc = 1) { _mc.font = `600 ${thSize(sc)}px ${TH_FONT}`; return Math.ceil(_mc.measureText(s).width); }
function textTH(ctx, s, x, y, col, align, sc, sh) {
  const w = thW(s, sc);
  const ox = align === 'c' ? x - w / 2 : align === 'r' ? x - w : x;
  const m = ctx.getTransform ? ctx.getTransform() : { e: 0, f: 0 };
  const item = { s, w, x: ox + m.e, y: y + m.f, col: PAL[col] || col, sh: sh >= 0 ? (PAL[sh] || sh) : null, sc, a: ctx.globalAlpha };
  if (ctx === SX) TXQ.push(item);
  else { // draw straight into an offscreen canvas (rare)
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.font = `600 ${thSize(sc)}px ${TH_FONT}`; ctx.textBaseline = 'middle';
    if (item.sh) { ctx.fillStyle = item.sh; ctx.fillText(s, item.x + 0.6, item.y + 3.5 * sc + 0.6); }
    ctx.fillStyle = item.col; ctx.fillText(s, item.x, item.y + 3.5 * sc); ctx.restore();
  }
  return w;
}
// a modal panel covering this rect hides HUD text queued beneath it
function txOcclude(x, y, w, h) { for (let i = TXQ.length - 1; i >= 0; i--) { const q = TXQ[i]; if (q.y + 4 > y && q.y + 3 < y + h && q.x + 2 > x && q.x < x + w) TXQ.splice(i, 1); } }
function txDim(a) { for (const q of TXQ) q.a *= (1 - a); }
function flushTX(g, offx, offy, scale) {
  if (!TXQ.length) return;
  g.save(); g.textBaseline = 'middle'; g.imageSmoothingEnabled = true;
  let font = '';
  for (const q of TXQ) {
    // Menu and instrument labels share the native-resolution pass in both languages.
    if (q.ui) {
      const f = '600 '+Math.round(q.size*scale)+'px '+TH_FONT;
      if (f!==font) { g.font=f; font=f; }
      g.textAlign=q.align; g.globalAlpha=q.a; g.fillStyle=q.col;
      g.fillText(q.s,offx+q.x*scale,offy+q.y*scale,q.limit*scale);
      g.textAlign='left';
      continue;
    }
    const f = `600 ${Math.round(thSize(q.sc) * scale)}px ${TH_FONT}`; if (f !== font) { g.font = f; font = f; }
    const px = offx + q.x * scale, py = offy + (q.y + 3.5 * q.sc) * scale;
    g.globalAlpha = Math.max(0, Math.min(1, q.a));
    if (q.sh) { g.fillStyle = q.sh; const o = Math.max(1, Math.round(scale * 0.7)); g.fillText(q.s, px + o, py + o); }
    g.fillStyle = q.col; g.fillText(q.s, px, py);
  }
  g.restore(); TXQ.length = 0;
}
