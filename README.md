# SOVEREIGN NODE

Pixel-art cypherpunk action-survival game about Bitcoin. Defend your hidden full node and mining rig from Inflation Wraiths, Surveillance Drones and Malware Enforcers, stack sats, and survive the Halving.

**Play:** https://gujaba8998.github.io/sovereign-node/

## Controls
**Phone/tablet (landscape):** left-side virtual stick moves; aim and fire are automatic at the nearest hostile; buttons for EMP baton, EMP grenade, weapon swap, shop and deploy.

**Desktop:** WASD move · Mouse aim · LMB fire · RMB/Space EMP baton shove · R reload · 1-7 / wheel switch weapon · Q EMP grenade · E/Tab terminal between waves · Enter deploy next wave

## Meta-progression
Every run banks sats into the **Cold Vault** (saved in your browser). Spend them on permanent upgrades from the title screen: might, vitality, guard, greed, growth, hashpower, seed capital, node armor, fast reboot, nonce luck.

## Evolutions
Max a skill and own its paired passive to unlock an evolution card: Satoshi Orbs + Sats Magnet = Genesis Ring, Fee Aura + Hardened Body = Mempool Inferno, Lightning Network + Overclock = Lightning Storm, Cold Storage Nova + Multisig Armor = Absolute Zero.

## Music
Procedural synthwave soundtrack that shifts between calm, combat and boss intensity (M to toggle).

## Countries
Pick a jurisdiction before each run. Each one has its own landmark, flags, street props, weather, enemy mix and wave-10 boss.
- **Thailand / Bangkok** — temple hall with a golden chedi, tuk-tuks, monsoon rain. Scam coins everywhere. Boss: CBDC Leviathan.
- **Japan / Tokyo** — five-storey pagoda, torii gate, vending machines, falling sakura. Hackers from wave 2. Boss: A.G.I. Overmind.
- **El Salvador / San Salvador** — column monument with globe, palm trees, volcanic embers. +30% block reward. Boss: CBDC Leviathan.
- **USA / New York** — copper statue with torch, yellow cabs, snow. Hardest. Boss: Q-Breaker.
Waves 20 and 30 cycle through the other big bosses.

## Node network
The main node sits on the central pad. Two hazard plates can host extra nodes (200 / 300 sats, press **E** or tap **BUILD** on the plate).
Extra nodes add hashrate and split the enemies. A destroyed node leaves a wreck you can rebuild (120 sats, main node 180).
The run ends only when every node is down.

## Hostiles
- **Inflation Wraiths**, **Surveillance Drones**, **Malware Enforcers** (original three).
- **Scam coins** ($RUG / $HYPE / $PONZI parodies) — hop in, pump up in size every few seconds and RUG PULL (explode) when fully pumped. Touching you steals sats; kill the coin to recover them.
- **Hackers** — stand back and cryptojack a node: steal sats, cut hashrate, chip integrity through shields. They blink away (leaving a logic bomb) when you get close and exfiltrate after 16 s.

## Bosses
- Every 5th wave: **The Money Printer** (mini-boss) — sprays fiat bills, prints wraiths, slams the node.
- **CBDC Leviathan** (3 phases) — bullet rings, surveillance beam, drone swarms, ram dashes.
- **A.G.I. Overmind** (3 phases) — telegraphed laser lattices, shots that lead your movement, summons hackers, spawns deepfake copies.
- **Q-Breaker** quantum computer (3 phases) — runs a KEY CRACK meter; at 100% it steals 40% of your wallet and hits every node. Damage pushes the meter back. Qubit rings, entangled shots, superposition teleports.

## Level-up (survivor-style)
Kills drop XP shards. Each level pauses the game and offers 3 cards: auto-skills (Satoshi Orbs, Fee Aura, Lightning Network, Cold Storage Nova — 5 levels, max level evolves), weapon upgrades (+damage/fire rate, bonus at LV3/LV5) and passives (HP, speed, magnet, armor, overclock, crit).

## Arsenal & helpers
Pulse Pistol, Lightning SMG, Cold-Storage Shotgun, Hash Railgun (piercing beam), EMP Baton, EMP Grenades, Sentry Turrets (up to 4), HODL companion drone.

## Tech
Single self-contained HTML5 Canvas game (480x270 virtual framebuffer, nearest-neighbour upscale). All sprites are painted procedurally at boot, all sound is synthesized with Web Audio. No external assets.

Build: `node build.js` concatenates `src/*.js` into `dist/index.html` (copy it to `index.html` at the repo root for GitHub Pages).

## Weather & country districts
- Weather is rolled each wave: clear, drizzle, heavy rain or thunderstorm. Rain sound follows the weather.
- Thunderstorms bring **THE LIQUIDATOR**, a storm brute that calls telegraphed lightning ("margin call") and slams.
- Each country has its own district: Bangkok khlong canal + night market, Tokyo zen gravel + koi pond + stone lanterns, San Salvador Bitcoin Beach, New York cross avenue with steam vents.
- Day/night cycle (6-minute day, HUD clock). Rain can fall in daytime too.
- Each country has its own storm: Bangkok monsoon (lightning), Tokyo typhoon (wind pushes you west), San Salvador volcanic ash storm (lava bombs), New York blizzard (you move slower). Storms strike the nodes and bring a matching Liquidator variant.
- Bigger map: 832x832 px (52x52 tiles) with outer districts per country and 7 enemy gates.
- FINAL SURGE: from wave 3, when ~80% of a wave has spawned, a big extra swarm pours through every gate.
- New weapons (keys 5-7): Block Bomber grenade launcher, Fee Burner flamethrower (sets enemies burning), Hash Cannon spin-up minigun (slows you while firing).
- **Ajarn Tum** (appears with his permission, nickname only): a friendly Thai Bitcoin educator NPC who drops in on wave 2 and every even wave from 4, fires laser eyes at enemies, shares Bitcoin wisdom and leaves a gift: Laser Eyes, HODL Shield, Orange Pill or Cold Wallet.

## v12 — Thai language
- Title screen toggle `ภาษา: ไทย / LANG: EN` (or press L). Saved in localStorage; defaults to Thai when the browser language is Thai.
- Thai text can't fit a 5x7 bitmap font, so `src/01_i18n.js` queues Thai strings and draws them at native display resolution over the scaled pixel frame. Strings live in `src/02_th.js` (exact table + regex patterns). Weapon/skill/boss names stay English.
- Font: Chakra Petch SemiBold (Cadson Demak), SIL Open Font License 1.1, embedded as base64 woff2.

## v13 — Crew helpers
- `src/43_crew.js`: three more friendly helpers (nicknames only, with their consent), one per odd wave from wave 3, rotating; Ajarn Tum keeps the even waves so only one friend is on screen.
  - **P'Ped** — dharma support: every 2.6s heals you, repairs live nodes 2.5%, and blesses +25% damage.
  - **Jakk GD** — web shooter: webbed hostiles move at 45% speed (bosses 75%).
  - **Piranya** — orange piranha mascot: dashes and chomps; scam coins and hackers die in one bite.
- Helper dialogue moves to the bottom of the screen while a boss bar is up.

## License
© 2026 Gujaba. All rights reserved. See [LICENSE](LICENSE): play and share the link freely; no copying, re-hosting or derivative versions without permission. The real-person characters (Ajarn Tum, P'Ped, Jakk GD, Piranya, P'Chit, Mor Ek) may not be used outside this game.

## v15 — Helper select, morning start, shelter/danger plates
- After picking a country you pick up to 3 helpers (`src/44_helpers.js`, `HELPERS` roster: add an entry to add a helper). They take turns, one per wave from wave 2. Choice is saved.
- Runs start at 06:30 and darken toward night (10-minute day). The night-painted floor gets a gamma-lifted, warmer copy cross-faded in by day.
- 4 buildable plates (2 new ones on the outer streets). Each run deals them zones: SHELTER (storm-proof), DANGER (storms hit it 3x as often and 2.2x harder), normal.

## v16 — Zap the creator
- Title screen (top-left) and game-over screen have a voluntary **Zap the creator** Lightning tip button: QR + `lightning:` link + copy address (`src/49_zap.js`). Static LNURL-pay, no backend. It unlocks nothing in the game.

## v17 — P'Chit, share card, cameo links
- **P'Chit** (`src/44b_chit.js`): craft-beer brewer helper. Flicks bottle caps, leaves a CRAFT PINT (+20% attack 45s; doesn't stack with P'Ped's +25%, best one applies), and once per visit you can clink glasses (stand next to him): heal 40% + amber shield for 60s. Catchphrase is in `CHIT_CATCH` (bleeped for now).
- **Share score** button on game over: 1200x632 pixel card (wave, country, helper team, © Gujaba, URL). Uses the system share sheet on phones, otherwise downloads the PNG and copies the link.
- **Cameo links**: `?helper=tum|ped|jakk|piranya|chit` shows "FEATURING …" on the title, puts that helper first in the team and makes them arrive ~3s into wave 1.

## v18
- Ajarn Tum is no longer picked on the helper screen. He arrives on his own when a node drops below 30% or the player below 25% HP (once per wave, 80 s cooldown): stun burst around the one in danger, then HODL Shield (node) or Orange Pill (player). `?helper=tum` still demos him in wave 1.
- P'Chit's full catchphrase; his lines live in `CHIT_LINES` (44b_chit.js) and cycle while he helps.

## v19
- Smoother movement around the main node (smaller foot boxes for node/racks/terminal, double collision pass).
- Edge radar: arrows on the screen border point at off-screen hostiles (bigger = more, orange = boss).
- Helpers are picked mid-run: a Helper Beacon drops after clearing waves 2, 5 and 9; grab it and choose 1 of 3 (max 3). Pre-run select removed; `?helper=` links still work.
- Lightning Magnet: rare drop that pulls every coin/XP/part on the map to you.
- Victory: survive wave 21 (final boss = full-power form) to free the country and earn its star; free all 4 for the true ending; or keep going in endless mode.
- Balance: late-wave counts and epoch HP scaling soften after wave 12; Liquidator starts at wave 6.

## v20
- Performance: enemy separation and prop collision use spatial hashing (were O(n^2) / every box), max 150 hostiles alive at once (the rest wait at the gates), slow frames drop time instead of piling up updates, light budget, XP shards merge when the floor is crowded. Late-wave frame time about 2.3x faster in a throttled test.
- Difficulty: waves 15-21 get more and tougher hostiles, final boss 2.8x HP. Helpers visit every other wave for 16 s, P'Ped repairs less, P'Chit's clink heals 25%, Ajarn Tum's rescue cooldown is 150 s.

## v21 — Mor Ek
- **Mor Ek** (`src/44c_ek.js`): dentist helper in the Helper Beacon pool. Every 1.6 s drills the toughest foe in range (bosses first): "ARMOUR OFF!" = +35% damage taken for 8 s. Cameo link `?helper=ek`. Lines in `EK_LINES`.

## v22 — Visual Remaster
- Eight facing directions for the operator, animated scarf, bright silhouette, rotating HODL drone blades and directional shadows.
- Reworked node core and circuit traces, glowing streetlights, rain reflections, puddle rings, mist, lightning, EMP swings and orbit trails. Enemy shots remain visible over the player.
- On the title screen or in the shop, tap **FX** or press **B** to cycle **Auto → High → Medium → Low**. This preference is saved locally under `sovereign-node-quality`. Existing Cold Vault saves keep their keys.
- Auto starts at Medium on touch and High on desktop. Frame times and swarm size adjust cosmetic effects. Low keeps danger markers, incoming shots and the player outline while cutting decorative particles, reflections and lights.
- For QA, run `node build.js` then `node qa/visual.js` and `node qa/render-bench.js` with the same Playwright setup as the smoke test. The benchmark reports simulation and drawing times in headless Chrome. Physical phone performance must be checked separately.

## v23 — Combat Effects
- Each gun has its own muzzle flash, flight path artwork, hit animation and ammo gauge color. Pulse Pistol leaves twin cyan trails. Lightning SMG fires violet forks that chain between enemies. Cold-Storage SG scatters ice shards. Hash Railgun draws mint coils along its piercing beam.
- Block Bomber shells trail smoke and burst into square fragments. Fee Burner has a blue pilot flame and rolling orange fire. Hash Cannon cycles three barrels and fires gold tracers.
- EMP sends out a segmented wave. Cold Storage Nova raises ice spikes, Genesis Ring glints and Mempool Inferno throws sparks. Incoming shots stay above the player. Damage, fire rates and save keys are unchanged.
- A single 768 × 256 sprite sheet holds 124 frames. Up to 24 recent impacts are stored, with 5, 12 or 19 visible at once on Low, Medium or High.
- Run `node qa/combat.js` after building to exercise touch auto-aim and save a comparison to `dist/arsenal.png`. Use `node qa/render-bench.js dist/index.html auto flamer` to benchmark a specific weapon.

## v24 — Nemesis Rising
- Enemy silhouettes now show torn wraith shrouds, tracking drone lenses, striped Enforcer rams, distinct scam coin emblems and the Hacker's lit console. The Liquidator has separate monsoon, typhoon, volcanic and blizzard armour.
- Money Printer feeds a moving tray of notes. CBDC Leviathan opens more armour blades as its health falls. A.G.I. Overmind deploys scan-line holograms and a laser lattice. Q-Breaker's gold coils surround a travelling helix and it fires diamond-shaped rounds.
- The orange mantle has a longer split hem. Its wave travels from collar to tip and speeds up when the operator moves.
- Ground markers show the reach of slams and the Leviathan's laser follows its damage path. Elite drones warn of all three shot directions. Enemy fire stays in front of the player at every quality setting.
- New sheets for enemy shots, radar arrows and fabric use CPU-backed canvases. Damage, attack timing, hitboxes, movement and save keys are unchanged.
- Run `node qa/threats.js` after building. For a touch stress test, run `node qa/render-bench.js dist/index.html auto minigun quantum`. The boss argument can be `printer`, `cbdc`, `ai` or `quantum`. This injects a boss into waves 1 and 18 for measurement only.

## v24.1 — Depth fix
- Walking behind a statue, building or node hides the operator again and shows a cyan x-ray silhouette instead of drawing it on top.

## v25 — Living Districts

- Bangkok has gold lanterns, a pavilion and lotus paving. Tokyo has flowering cherry trees and strings of paper lanterns. San Salvador has palms, festival flags and rolling surf. New York has subway stairs, rooftops and snow along the curb.
- Sunlight moves across the plaza from dawn to dusk. Lanterns and wet reflections brighten at night. Watch for monsoon rain, typhoon gusts, volcanic cinders and blizzard ice. The existing ten-minute day, storm hazards and collision map are unchanged.
- Tap **Customize** on the title screen or press **C**. Choose headwear, suit, cape and eye color, then **Turn** to see the outfit from eight angles. Select **Apply** to keep it. **Cancel** discards edits. **Default** restores the original orange cape and hood in the preview.
- On a keyboard, use the arrow keys to edit, **R** to turn, **Enter** to apply and **Esc** to cancel. All 625 combinations are cosmetic. Your selection stays in this browser under `sovereign-node-outfit-v1`. Helmet and armor purchases still work independently.
- Scenery is painted into the existing floor once per district. Low skips projected scenery shadows, reflected lantern streaks and large weather glows. Auto reduces effects as frame times rise or the crowd grows.
- Run `node qa/districts.js` with Playwright after building. Set `SHOTS=1` to save previews under `dist/`. The optional last argument in `node qa/render-bench.js dist/index.html auto minigun quantum 3` selects Thailand (0), Japan (1), El Salvador (2) or the USA (3).

## v26 — Command Deck

- Start a run from the new skyline menu. **Controls** or **H** opens the guide. The country cards show each location's perk, difficulty and best wave. The wardrobe, level choices, victory and results screens have updated controls.
- Health, ammo, reload progress and weapon slots sit together. The wave, boss health and key crack meter appear in the middle. Time and weather sit beside the wallet. The lower panel shows node health and shield, expanding as you build the network.
- Between waves, open **Shop** or press **Tab**. Pick **Arsenal**, **Gear** or **Upgrades**. Select an item to see its effects, price and any shortfall. **Buy** confirms the purchase. The countdown pauses while the shop is open. **Close** returns to the field. **Deploy** starts the next wave.
- In the shop, use **A/D** or **1–3** to change tabs, the arrow keys or wheel to select, **Space** to buy, **Enter** to deploy and **Esc** to close. The Cold Vault also uses a separate buy button. A dragged or cancelled store tap does not spend sats.
- The skyline and item art are cached. Interface labels use the bundled font at display resolution in English and Thai. The existing FX presets, game balance and local save keys stay in place.
- After building, run `node qa/menus.js` with the same Playwright setup as the other tests. Set `SHOTS=1` to capture the menu states. The tests use isolated saves and controlled scenarios on 568 × 320 and 844 × 390 touch viewports and a 960 × 540 desktop viewport.

## v27 - District Beats

- From the title screen, select **Audio** or press **J** to open the Sound Room. Pick a city and switch between Rest, Combat and Boss Fight. Try weapon bursts, enemy alerts and defeats, or boss arrivals and attacks. Use A/D to switch tabs, left/right for tiles, up/down for variations and Space to replay. Esc goes back.
- Set music and effects independently with the minus and plus buttons. Settings are stored on this browser. M or the M/X button during a run toggles music and keeps the last nonzero volume.
- Bangkok uses a wooden mallet melody and syncopated drums, Tokyo pairs plucked strings with deep drums, San Salvador has marimba and conga, and New York has a swung brass riff and backbeat. The four original scores follow the selected district, combat intensity and boss encounters.
- Each of the seven weapons has its own shot. Hostile cues follow screen position in stereo. Boss introductions briefly lower the music. All sounds are generated locally after the first interaction. The game still works without audio support.

## v28 - Crew Signatures

- The five Helper Beacon visitors and Ajarn Tum each have new casting poses and effects. The cards show each visitor in action. Portraits and dialogue sit below the player instruments so the centre stays clear when two friends are on screen.
- Look for P'Ped's pink lotus and rising healing marks on repaired nodes. Jakk GD leaves violet nets over slowed enemies. Piranya trails a blue wake and snaps a pair of luminous jaws shut on impact.
- P'Chit throws spinning caps. The amber shield has a row of ten segments that show its remaining strength. Mor Ek drills with a mint helix. The cracked shield and countdown identify exposed targets.
- Ajarn Tum still arrives automatically in a crisis. Gold wings mark the rescue, twin rays follow his laser and a lock marks each protected node during HODL Shield. Recruitment, cooldowns and combat values are unchanged.
- Quality Auto reduces decorative work during swarms. Enemy warnings, hostile projectiles and the player remain above the helper effects. For a controlled touch check, run `node qa/crew.js` with Playwright. Set `SHOTS=1` for close-ups or `REPLAY=1` for six frame strips.

## v29: Hashwar
A second mode for Thailand (toggle **MODE** on the country screen, or open with `?mode=hashwar`). Classic mode is unchanged.
- **Repair miners.** Ten broken rigs are spread over a map almost twice as large. Stand next to one to repair it, or to take it back from the state.
- **Link them to nodes.** A rig near a live node runs at full power and makes that node tougher. Without a node it runs at half power.
- **Repair drones.** A new level-up skill for this mode, always offered on your first level-up. Drones fly out and fix miners for you, take back captured ones from level 3, and evolve with LIGHTNING BOOTS. They are slower than you, and hostiles near the miner stop them.
- **Hold more than half of the hashrate.** Blocks arrive at a fixed pace and your share decides how many are yours.
- **51% attack.** If the state goes past half it orphans your newest blocks, closes the shop and brings back killed hostiles as double spends. Your nodes still reject its fake coins.
- **State mining farms** on waves 3, 6 and 9. Destroy them to cut the state's hashrate. Survive 12 waves to win. You lose only when every node is dead.
- **Bitcoin notes** appear as things happen, and a "Don't trust, verify" statue shields and repairs your nodes.

## v30: Hashwar in every country
Hashwar now runs in Japan, El Salvador and the USA as well as Thailand. Pick the mode, then any country.
- **Own map for each country.** Miners, node plates, state farms and the statue sit in different places: a garden path in Tokyo, a boardwalk along the beach in San Salvador, city avenues in New York.
- **Own final boss on wave 12.** CBDC Leviathan in Thailand and El Salvador, A.G.I. Overmind in Japan, Q-Breaker in the USA.
- Each country keeps its usual traits, storms, best wave and a separate Hashwar star. A local Bitcoin note appears on wave 2.

## v31 - World Reimagined

Country cards show the routes for the selected mode. The minimap marks the operator in white, live nodes in cyan and enemies in red. A red gate marks the major boss entrance.

- **Bangkok** has a canal island. Ground attackers must cross the west, east or south bridge. Flying enemies can cross the water.
- **Tokyo** has staggered garden terraces. Circle the bamboo banks and take the stairs back to the shrine.
- **San Salvador** opens onto a crescent beach. Watch the mountain passes and the pier in the middle of the bay.
- **New York** has solid buildings, service alleys, crosswalks and two active subway entrances. Buildings stop ordinary bullets.

Classic uses 52×52 tiles and Hashwar uses 72×72. Each Hashwar map keeps its 10 rigs, 5 node sites, state farms, statue and records. The game paints terrain once per district and builds both maps from the same data used for movement.

## v31.1 - First Play

- **Automatic fullscreen.** On Android Chrome, turning the phone sideways fills the screen. If the browser refuses, the next tap does it. Tapping the rotate screen also works with auto-rotate off. Leaving fullscreen on purpose is respected until the next rotation or app switch. Browsers without the Fullscreen API need Add to Home Screen.
- **HODL Drone and Sentry Turret** no longer shoot into New York buildings. They pick a target they can hit, and the drone stays out of walls.
- **Helper messages** appear below the minimap in Classic too.
- **Bangkok ground** is warm earth, so the canal is easy to tell apart.

## v31.2 - Hard Freeze

- **You can see who is stunned.** Cold Storage Nova freezes enemies in place with ice at their feet. EMP, Lightning Network and the baton leave arcs running over them. Fee Burner sets them visibly on fire.
- **Cold Storage Nova** raises ice crystals across its whole area, which stand for a moment and then shatter.
- **A solid stun stops an Enforcer's slam.** EMP, Cold Storage Nova, the baton and Ajarn Tum break the wind-up. Lightning jolts and the Fee Aura do not.
- Damage, stun times and ranges are unchanged.
