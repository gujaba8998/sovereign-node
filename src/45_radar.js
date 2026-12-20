'use strict';
// ============================================================================
// Edge radar: arrows on the screen border point at off-screen hostiles,
// grouped by direction. Bigger arrow = more hostiles that way. Bosses orange.
// ============================================================================
// Five sizes and 24 orientations. Reuse these triangles instead of scan-converting
// both layers of each arrow on every frame of a late-wave swarm.
const RADAR_BINS = 24;
function bakeRadar() {
  const [sheet, g] = mkCanvas(RADAR_BINS*32,5*32);
  for (let k=0;k<RADAR_BINS;k++) for (let sz=5;sz<=9;sz++) {
    const a=k/RADAR_BINS*Math.PI*2, dx=Math.cos(a), dy=Math.sin(a);
    const x=k*32+16, y=(sz-5)*32+16;
    g.fillStyle=PAL[C.K];
    tri(g,x+dx*(sz+1),y+dy*(sz+1),x-dx*sz-dy*(sz+1),y-dy*sz+dx*(sz+1),x-dx*sz+dy*(sz+1),y-dy*sz-dx*(sz+1));
    g.fillStyle=PAL[sz===9?C.BTC:C.RD2];
    tri(g,x+dx*sz,y+dy*sz,x-dx*(sz-1)-dy*sz,y-dy*(sz-1)+dx*sz,x-dx*(sz-1)+dy*sz,y-dy*(sz-1)-dx*sz);
  }
  ATLAS.radar=sheet;
}
function drawRadar(ctx, t, camX, camY) {
  if (G.state !== 'play' || !G.enemies.length) return;
  const cx = VW / 2, cy = VH / 2, N = RADAR_BINS, bins = new Array(N).fill(0), boss = new Array(N).fill(false), near = new Array(N).fill(1e9);
  for (const e of G.enemies) {
    if (e.dead) continue;
    const sx = e.x - camX, sy = e.y - camY;
    if (sx > -4 && sx < VW + 4 && sy > -4 && sy < VH + 4) continue;
    const a = Math.atan2(sy - cy, sx - cx), k = ((Math.round(a / (Math.PI * 2) * N) % N) + N) % N;
    bins[k]++; if (e.boss) boss[k] = true; near[k] = Math.min(near[k], Math.hypot(sx - cx, sy - cy));
  }
  const L = 10, R = VW - 10, T = 48, B = VH - 40, pulse = 0.65 + 0.35 * Math.sin(t * 6);
  for (let k = 0; k < N; k++) {
    if (!bins[k]) continue;
    const a = k / N * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
    const s = Math.min(dx > 0 ? (R - cx) / dx : dx < 0 ? (L - cx) / dx : 1e9, dy > 0 ? (B - cy) / dy : dy < 0 ? (T - cy) / dy : 1e9);
    const x = Math.round(cx + dx * s), y = Math.round(cy + dy * s);
    const sz = boss[k] ? 9 : Math.min(8, 4 + Math.floor(Math.log2(bins[k] + 1)));
    const closeA = near[k] < VW * 0.9 ? 1 : 0.6;
    ctx.globalAlpha = closeA * (boss[k] ? pulse : 0.55 + 0.45 * pulse);
    ctx.drawImage(ATLAS.radar,k*32,(sz-5)*32,32,32,x-16,y-16,32,32);
    if (bins[k] >= 5 && !boss[k]) text(ctx, String(bins[k]), Math.round(x - dx * (sz + 7)), Math.round(y - dy * (sz + 7)) - 3, C.RD2, 'c');
  }
  ctx.globalAlpha = 1;
}
// pixel-crisp filled triangle (scanline, integer pixels — no anti-aliasing)
function tri(ctx, x1, y1, x2, y2, x3, y3) {
  const ys = [y1, y2, y3], y0 = Math.floor(Math.min(...ys)), yM = Math.ceil(Math.max(...ys)), E = [[x1, y1, x2, y2], [x2, y2, x3, y3], [x3, y3, x1, y1]];
  for (let y = y0; y <= yM; y++) {
    const yc = y + 0.5; let lo = 1e9, hi = -1e9;
    for (const [ax, ay, bx, by] of E) { if ((yc >= ay && yc < by) || (yc >= by && yc < ay)) { const x = ax + (yc - ay) / (by - ay) * (bx - ax); lo = Math.min(lo, x); hi = Math.max(hi, x); } }
    if (hi >= lo) ctx.fillRect(Math.round(lo), y, Math.max(1, Math.round(hi) - Math.round(lo)), 1);
  }
}
