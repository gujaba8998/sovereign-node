# SOVEREIGN NODE

Pixel-art cypherpunk action-survival game about Bitcoin. Defend your hidden full node and mining rig from Inflation Wraiths, Surveillance Drones and Malware Enforcers, stack sats, and survive the Halving.

**Play:** https://gujaba8998.github.io/sovereign-node/

## Controls
WASD move · Mouse aim · LMB fire · RMB/Space EMP baton shove · R reload · 1-4 / wheel switch weapon · Q EMP grenade · E/Tab terminal between waves · Enter deploy next wave

## Bosses
- Every 5th wave: **The Money Printer** (mini-boss) — sprays fiat bills, prints wraiths, slams the node.
- Every 10th wave: **CBDC Leviathan** (big boss, 3 phases) — bullet rings, surveillance beam, drone swarms, ram dashes.

## Level-up (survivor-style)
Kills drop XP shards. Each level pauses the game and offers 3 cards: auto-skills (Satoshi Orbs, Fee Aura, Lightning Network, Cold Storage Nova — 5 levels, max level evolves), weapon upgrades (+damage/fire rate, bonus at LV3/LV5) and passives (HP, speed, magnet, armor, overclock, crit).

## Arsenal & helpers
Pulse Pistol, Lightning SMG, Cold-Storage Shotgun, Hash Railgun (piercing beam), EMP Baton, EMP Grenades, Sentry Turrets (up to 4), HODL companion drone.

## Tech
Single self-contained HTML5 Canvas game (480x270 virtual framebuffer, nearest-neighbour upscale). All sprites are painted procedurally at boot, all sound is synthesized with Web Audio. No external assets.

Build: `node build.js` concatenates `src/*.js` into `dist/index.html` (copy it to `index.html` at the repo root for GitHub Pages).
