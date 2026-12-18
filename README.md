# SOVEREIGN NODE

Pixel-art cypherpunk action-survival game about Bitcoin. Defend your hidden full node and mining rig from Inflation Wraiths, Surveillance Drones and Malware Enforcers, stack sats, and survive the Halving.

**Play:** https://gujaba8998.github.io/sovereign-node/

## Controls
**Phone/tablet (landscape):** left-side virtual stick moves; aim and fire are automatic at the nearest hostile; buttons for EMP baton, EMP grenade, weapon swap, shop and deploy.

**Desktop:** WASD move · Mouse aim · LMB fire · RMB/Space EMP baton shove · R reload · 1-4 / wheel switch weapon · Q EMP grenade · E/Tab terminal between waves · Enter deploy next wave

## Meta-progression
Every run banks sats into the **Cold Vault** (saved in your browser). Spend them on permanent upgrades from the title screen: might, vitality, guard, greed, growth, hashpower, seed capital, node armor, fast reboot, nonce luck.

## Evolutions
Max a skill and own its paired passive to unlock an evolution card: Satoshi Orbs + Sats Magnet = Genesis Ring, Fee Aura + Hardened Body = Mempool Inferno, Lightning Network + Overclock = Lightning Storm, Cold Storage Nova + Multisig Armor = Absolute Zero.

## Music
Procedural synthwave soundtrack that shifts between calm, combat and boss intensity (M to toggle).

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
