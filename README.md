# SOVEREIGN NODE

Pixel-art cypherpunk action-survival game about Bitcoin. Defend your hidden full node and mining rig from Inflation Wraiths, Surveillance Drones and Malware Enforcers, stack sats, and survive the Halving.

**Play:** https://gujaba8998.github.io/sovereign-node/

## Controls
WASD move · Mouse aim · LMB fire · RMB/Space EMP baton shove · R reload · 1-3 / wheel switch weapon · E/Tab terminal between waves · Enter deploy next wave

## Tech
Single self-contained HTML5 Canvas game (480x270 virtual framebuffer, nearest-neighbour upscale). All sprites are painted procedurally at boot, all sound is synthesized with Web Audio. No external assets.

Build: `node build.js` concatenates `src/*.js` into `dist/index.html` (copy it to `index.html` at the repo root for GitHub Pages).
