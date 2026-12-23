'use strict';
// ============================================================================
// SOVEREIGN NODE — core constants, palette, math, pixel font
// ============================================================================
const TS = 16, VH = 270;
// the original 576px district is centred horizontally in the bigger map: OX shifts its local coordinates.
// Classic runs use 52 tiles, Hashwar 72. Only G.start() may change the size, right before World.build().
let MAP = 52, WORLD = MAP * TS, OX = 128;
function setWorldSize(tiles) { MAP = tiles; WORLD = MAP * TS; OX = (WORLD - 576) / 2; }
// effective device pixel ratio: phones cap the display buffer at ~1600px wide to save GPU memory
function EDPR() {
  // Fixed in Auto so that a quality change cannot move the touch targets mid-gesture.
  const cap = IS_TOUCH ? ({ auto: 1280, high: 1600, medium: 1280, low: 960 })[Quality.mode] : 0;
  return Math.min(window.devicePixelRatio || 1, cap ? cap / Math.max(innerWidth, innerHeight) : 4);
}
const md = (a, m) => ((a % m) + m) % m;
// phones: coarse pointer. Widen the virtual screen to the phone's aspect (up to the whole map width) so there are no black side bars.
const IS_TOUCH = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
const VW = (() => {
  if (!IS_TOUCH) return 480;
  try { const a = Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height); return Math.max(480, Math.min(640, Math.round(VH * a / 2) * 2)); } catch (e) { return 480; }
})();

// 32-colour cypherpunk palette
const PAL = [
  '#07070d', '#0e1020', '#161a33', '#1f2645', '#2a3459', '#3a4670', '#526089', '#7484a8', // 0-7 night slate
  '#a8b5cf', '#e6ecf5', '#3b1f14', '#6b3a1b', '#b45f17', '#f7931a', '#ffc15e', '#fff1b8', // 8-15 bitcoin warm
  '#0d3b4a', '#11707e', '#1fd1e0', '#9ff8ff', '#3d0a16', '#7c1028', '#d41f3a', '#ff6b6b', // 16-23 cyan / crimson
  '#1c3b22', '#3f7a3c', '#8bc06a', '#d7f0a0', '#2b1638', '#5c2a78', '#c03fd6', '#48525e', // 24-31 fiat green / glitch
  '#1d3f9e', '#3f73e0', '#f2a7c3', '#c25d86', // 32-35 flag blue / sakura (country stages)
  '#6e4128', '#b97a50', '#e2ae84', // 36-38 skin (Ajarn Tum)
];
const PRGB = PAL.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const C = {
  K: 0, MID: 1, SL1: 2, SL2: 3, SL3: 4, SL4: 5, SL5: 6, SL6: 7, PALE: 8, WHITE: 9,
  BR1: 10, BR2: 11, OR1: 12, BTC: 13, OR2: 14, OR3: 15, CY0: 16, CY1: 17, CY: 18, CY2: 19,
  RD0: 20, RD1: 21, RD: 22, RD2: 23, GR0: 24, GR1: 25, GR: 26, GR2: 27, PU0: 28, PU1: 29, MAG: 30, MET: 31, BLU0: 32, BLU: 33, PNK: 34, PNK0: 35, SK0: 36, SK: 37, SK2: 38,
};
const rgba = (i, a = 1) => `rgba(${PRGB[i][0]},${PRGB[i][1]},${PRGB[i][2]},${a})`;

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bayer = (x, y) => BAYER4[((y & 3) << 2) | (x & 3)];

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const dist = (ax, ay, bx, by) => Math.sqrt(dist2(ax, ay, bx, by));
const angWrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const easeOut = t => 1 - (1 - t) * (1 - t);

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, s = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}
const fbm = (x, y, s = 0) => vnoise(x, y, s) * 0.6 + vnoise(x * 2.1, y * 2.1, s + 7) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 13) * 0.1;

function mkCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  // CPU-backed on purpose: thousands of small sprite/buffer canvases must never each become a GPU texture
  // (that exhausted GPU memory on phones and crashed the tab). Only the display canvas is GPU-backed.
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false;
  return [c, x];
}

// Bresenham pixel line (integer grid — no anti-aliasing)
function pxLine(ctx, x0, y0, x1, y1, step = 1, dash = 0, phase = 0) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, i = 0;
  for (; ;) {
    if (!dash || ((i + phase) % (dash * 2)) < dash) ctx.fillRect(x0, y0, step, step);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
    i++;
  }
}
// pixel ellipse ring (oblique ground circles)
function pxRing(ctx, cx, cy, r, sq = 0.62, dash = 0) {
  const n = Math.max(12, Math.ceil(r * 5));
  let lx = 1e9, ly = 1e9;
  for (let i = 0; i < n; i++) {
    if (dash && (i % (dash * 2)) >= dash) continue;
    const a = i / n * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * sq);
    if (x === lx && y === ly) continue; lx = x; ly = y;
    ctx.fillRect(x, y, 1, 1);
  }
}

// ---------------------------------------------------------------------------
// 5x7 bitmap font (crisp pixel UI text)
// ---------------------------------------------------------------------------
const GLYPHS = {
  'A': '01110 10001 10001 11111 10001 10001 10001', 'B': '11110 10001 10001 11110 10001 10001 11110',
  'C': '01110 10001 10000 10000 10000 10001 01110', 'D': '11110 10001 10001 10001 10001 10001 11110',
  'E': '11111 10000 10000 11110 10000 10000 11111', 'F': '11111 10000 10000 11110 10000 10000 10000',
  'G': '01110 10001 10000 10111 10001 10001 01111', 'H': '10001 10001 10001 11111 10001 10001 10001',
  'I': '01110 00100 00100 00100 00100 00100 01110', 'J': '00111 00010 00010 00010 00010 10010 01100',
  'K': '10001 10010 10100 11000 10100 10010 10001', 'L': '10000 10000 10000 10000 10000 10000 11111',
  'M': '10001 11011 10101 10101 10001 10001 10001', 'N': '10001 10001 11001 10101 10011 10001 10001',
  'O': '01110 10001 10001 10001 10001 10001 01110', 'P': '11110 10001 10001 11110 10000 10000 10000',
  'Q': '01110 10001 10001 10001 10101 10010 01101', 'R': '11110 10001 10001 11110 10100 10010 10001',
  'S': '01111 10000 10000 01110 00001 00001 11110', 'T': '11111 00100 00100 00100 00100 00100 00100',
  'U': '10001 10001 10001 10001 10001 10001 01110', 'V': '10001 10001 10001 10001 10001 01010 00100',
  'W': '10001 10001 10001 10101 10101 10101 01010', 'X': '10001 10001 01010 00100 01010 10001 10001',
  'Y': '10001 10001 01010 00100 00100 00100 00100', 'Z': '11111 00001 00010 00100 01000 10000 11111',
  '0': '01110 10001 10011 10101 11001 10001 01110', '1': '00100 01100 00100 00100 00100 00100 01110',
  '2': '01110 10001 00001 00010 00100 01000 11111', '3': '11111 00010 00100 00010 00001 10001 01110',
  '4': '00010 00110 01010 10010 11111 00010 00010', '5': '11111 10000 11110 00001 00001 10001 01110',
  '6': '00110 01000 10000 11110 10001 10001 01110', '7': '11111 00001 00010 00100 01000 01000 01000',
  '8': '01110 10001 10001 01110 10001 10001 01110', '9': '01110 10001 10001 01111 00001 00010 01100',
  ' ': '00000 00000 00000 00000 00000 00000 00000', '.': '00000 00000 00000 00000 00000 01100 01100',
  ',': '00000 00000 00000 00000 01100 00100 01000', ':': '00000 01100 01100 00000 01100 01100 00000',
  '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00001 00010 00100 00000 00100',
  '-': '00000 00000 00000 11111 00000 00000 00000', '+': '00000 00100 00100 11111 00100 00100 00000',
  '/': '00001 00010 00010 00100 01000 01000 10000', '%': '11001 11010 00010 00100 01000 01011 10011',
  '(': '00010 00100 01000 01000 01000 00100 00010', ')': '01000 00100 00010 00010 00010 00100 01000',
  "'": '00100 00100 01000 00000 00000 00000 00000', '>': '01000 00100 00010 00001 00010 00100 01000',
  '<': '00010 00100 01000 10000 01000 00100 00010', '#': '01010 01010 11111 01010 11111 01010 01010',
  '[': '01110 01000 01000 01000 01000 01000 01110', ']': '01110 00010 00010 00010 00010 00010 01110',
  '=': '00000 00000 11111 00000 11111 00000 00000', '_': '00000 00000 00000 00000 00000 00000 11111',
  '*': '00000 10101 01110 11111 01110 10101 00000', 'x': '00000 00000 10001 01010 00100 01010 10001',
  '$': '00100 01111 10100 01110 00101 11110 00100', '|': '00100 00100 00100 00100 00100 00100 00100',
  '@': '01110 10001 10111 10101 10111 10000 01111', // used as bitcoin glyph below
  '~': '01010 11110 01001 01110 01001 11110 01010', // ₿
};
const FONT_KEYS = Object.keys(GLYPHS);
const fontCache = {};
function fontSheet(col) {
  if (fontCache[col]) return fontCache[col];
  const [c, x] = mkCanvas(FONT_KEYS.length * 6, 7);
  x.fillStyle = PAL[col] || col;
  FONT_KEYS.forEach((k, i) => {
    const rows = GLYPHS[k].split(' ');
    rows.forEach((r, y) => { for (let j = 0; j < 5; j++) if (r[j] === '1') x.fillRect(i * 6 + j, y, 1, 1); });
  });
  fontCache[col] = c; return c;
}
const textW = (s, sc = 1) => { { const t = tr(String(s).toUpperCase().replace(/[—–]/g, '-')); if (TH_RE.test(t)) return thW(t, sc); } return String(s).length * 6 * sc - sc; };
// draw pixel text. opts: align 'l'|'c'|'r', sc (integer scale), sh (shadow colour index or -1)
function text(ctx, s, x, y, col = C.WHITE, align = 'l', sc = 1, sh = C.K) {
  s = String(s).toUpperCase().replace(/[—–]/g, '-');
  { const t = tr(s); if (TH_RE.test(t)) return textTH(ctx, t, x, y, col, align, sc, sh); }
  s = s.replace(/₿/g, '~');
  const w = s.length * 6 * sc - sc;
  let ox = Math.round(align === 'c' ? x - w / 2 : align === 'r' ? x - w : x); y = Math.round(y);
  const draw = (sheet, dx, dy) => {
    for (let i = 0; i < s.length; i++) {
      let gi = FONT_KEYS.indexOf(s[i]); if (gi < 0) gi = FONT_KEYS.indexOf('?');
      ctx.drawImage(sheet, gi * 6, 0, 5, 7, ox + i * 6 * sc + dx, y + dy, 5 * sc, 7 * sc);
    }
  };
  if (sh >= 0) draw(fontSheet(sh), sc, sc);
  draw(fontSheet(col), 0, 0);
  return w;
}
