# CLAUDE.md — read this first

Instructions for any AI agent (Claude, Codex, Cursor, Gemini, …) working on **SOVEREIGN NODE**.
`AGENTS.md` points here. History, design reasons and open work are in [`HANDOFF.md`](HANDOFF.md).

- Play: https://gujaba8998.github.io/sovereign-node/ (GitHub Pages serves the root `index.html`)
- Owner: Gujaba (GitHub `gujaba8998`). The owner writes in Thai; reply in Thai unless asked otherwise.
- Planning notes (roadmap, real-person character table with consent dates, playtest log, promotion plan) live in Notion:
  https://app.notion.com/p/43ca8d5b184f814ebd91f396e4035afa — only reachable if a Notion connector is attached.
  **This repo is the source of truth.** If Notion and the repo disagree on a rule, the repo wins.

## Hard rules (do not break, do not "clean up")

1. **Real-person characters.** Ajarn Tum, P'Ped, Jakk GD, Piranya, P'Chit and Mor Ek are real people (Piranya is a personal mascot). Each agreed to appear.
   - Nicknames only. **Never** add real names, surnames, Facebook/page names, company or channel logos (e.g. no "Bitcoin Addict" logo for Ajarn Tum).
   - Never put words in their mouth that read as real quotes. Current lines are generic or echo their public talk titles.
   - **A new real-person character needs the owner's explicit confirmation of consent before it ships.** Until then keep it on a branch or mark it "pending consent".
   - Every real-person character must be listed by name in `LICENSE` section 2 and in the README license paragraph.
2. **Ajarn Tum is not selectable.** He arrives by himself in a crisis (a node below 30% or the player below 25% HP, once per wave, cooldown). Do not add him to `HELPERS` or Helper Beacon choices. `?helper=tum` is only a demo.
3. **License is all rights reserved © 2026 Gujaba.** Keep `LICENSE`, the title-screen credit `(C) 2026 GUJABA. ALL RIGHTS RESERVED.` and the share-card credit. Do not relicense to MIT/GPL or add an open-source license. The Chakra Petch font stays under its own SIL OFL notice.
4. **No external assets at runtime.** All sprites are painted procedurally at boot, all sound is Web Audio. The build is one self-contained HTML file. No CDN, no image files for sprites, no network calls (the Zap QR is baked at build time).
5. **Scam coins are fictional parodies** ($RUG, $HYPE, $PONZI). Never name a real token, exchange or company as an enemy.
6. **Zap the creator** is a voluntary tip (`asgard@walletofsatoshi.com`) and unlocks nothing. Do not add paid unlocks without a server and the owner's OK (Thai legal check needed).
7. **Thai text.** Every new player-facing UI string needs a Thai entry in `src/02_th.js` (`TH_DICT` exact match, or a `TH_PAT` regex for strings with numbers). Weapon, skill and boss names stay in English on purpose.

## Build and deploy

```bash
node build.js && cp dist/index.html index.html
```

`build.js` concatenates every `src/*.js` **in filename order** into `index.tpl.html` at `/*__JS__*/`. Commit both `src/` and the rebuilt root `index.html`; Pages deploys from `main` root. `dist/` is ignored.

There is no bundler, no npm dependencies, no modules: every file shares one global scope, so load order matters (see the map below). A new file must sort after everything it uses, e.g. `41_arsenal.js` must load after `40_entities.js`.

## Code map (`src/`)

| File | What it holds |
|---|---|
| `00_core.js` | Constants (virtual screen 480x270, `VW/VH`, scale), palette `PAL`/`C`, math helpers, `mkCanvas` (keep `willReadFrequently`: thousands of sprite canvases must stay CPU-backed or mobile Chrome crashes), `Pnt` pixel painter |
| `01_i18n.js`, `02_th.js` | Language toggle (L key, localStorage `sovereign-node-lang`). Thai is queued and drawn at native resolution in `present()`; dictionary + regex patterns |
| `10_atlas.js`, `15_atlas_boss.js` | Procedural sprite baking (`ATLAS`). `bakeAtlas()` at the bottom of `10_atlas.js` lists every bake call |
| `20_audio.js`, `20b_patches.js`, `21_music.js` | Web Audio, cached mono patches and four reactive scores (M toggles music) |
| `30_world.js` | Map (52x52 tiles, 832 px; old 576 px district offset by `OX=128`; Hashwar 72x72, `OX=288`, switched by `setWorldSize()` in `G.start()`), props, collision, spatial grid |
| `35_stages.js`, `36_layouts.js` | 4 countries (TH, JP, SV, US): landmarks, flags, enemy mix, bosses; per-country district layouts |
| `36b_terrain.js`, `36c_region_art.js` | V31 gate plans, collision, baked terrain and route diagrams. Plans are cached per mode and country. |
| `37_nodes.js` | Main node + buildable node plates, wrecks, shelter/danger zones |
| `38_weather.js` | Weather per wave, country storms, day/night |
| `40_entities.js` | Player, enemies, bullets, pickups |
| `41_arsenal.js` | Weapons 5-7, FINAL SURGE |
| `42_ajarn.js` | Ajarn Tum crisis rescuer |
| `43_crew.js` | Shared helper engine (`CREW`, `CREW_ORDER`, `bakeCrew`) + P'Ped, Jakk GD, Piranya |
| `44_helpers.js` | `HELPERS` roster, `helperFor(wave)` rotation, (old) select screen |
| `44b_chit.js`, `44c_ek.js` | P'Chit and Mor Ek, one file per newer helper |
| `45_bosses.js`, `46_enemies2.js` | Bosses (Money Printer, CBDC Leviathan, AGI Overmind, Q-Breaker), scam coins, hackers |
| `45_radar.js` | Edge radar arrows |
| `47_skills.js` | XP, level-up cards, auto-skills, passives, evolutions |
| `48_meta_mobile.js` | Cold Vault meta (localStorage `sovereign-node-meta-v1`), touch controls, fullscreen |
| `49_stage_ui.js`, `49_zap.js`, `49b_share.js`, `49c_progress.js` | Stage select, Zap tip, share card + `?helper=` cameo links, Helper Beacon / Lightning Magnet / wave-21 victory / stars / endless |
| `49d_visual.js` | V22 quality selection, adaptive budgets, lighting, player outline, storm effects, cached touch controls |
| `49e_combat.js` | V23 weapon art, baked combat frames, impact pool, rail beam, skill rings and aura |
| `49f_threats.js` | V24 enemy projectile atlas, attack warnings, boss effects and decoy rendering |
| `49g_districts.js` | V25 baked district art, daylight shadows, lamp halos, water and storm details |
| `49h_outfit.js` | Operator wardrobe, preview, atlas dyes and independent cosmetic save |
| `49i_deck.js` | V26 shared controls, type, cached title skyline and help |
| `49j_store.js` | Shop and vault layout, selection, purchase and receipt |
| `49k_hud.js` | Operator, wave, boss, wallet, weather and node instruments |
| `49l_sound_room.js` | V27 previews and separate effects and music levels (J from title) |
| `49m_crew_art.js`, `49n_crew_fx.js` | V28 baked support effects, cast poses, status art, dialogue and beacon cards |
| `49o_hashwar.js` | V29 Hashwar mode: `HW` state, `HW_MAPS` (plates, rigs, farms and statue per country), wider map layouts, rigs, hash share, 51% attack, state farm, Bitcoin notes, minimap and rig art |
| `49p_shrine.js` | Pixel redraw of the owner's own figurine. Keep it respectful: never damageable, never an enemy or a joke |
| `49q_afflict.js` | V31.2 ice, shock and fire on hostiles, Cold Storage crystals. Stun a hostile with `stunEnemy(e, seconds, 'ice' or 'zap')`, not by writing `e.stun`, or the player sees nothing |
| `50_game.js` | `G` game state machine, main loop, render passes, shop inventory, `setupAutotest()` |

## Adding a helper character (most common task)

Copy `src/44c_ek.js` as `src/44d_<id>.js` and change:
1. `CREW.<id> = { name, col, lines, bye }` and `CREW_ORDER.push('<id>')`.
2. A `paint<Id>(f, walk)` sprite function + `bake<Id>()`; add `bake<Id>()` to `bakeAtlas()` at the end of `src/10_atlas.js`.
   Add its accent and frame strip to `CrewArt` and its pose painter to `CrewFX.bake()`. Trigger short effects with `CrewFX.emit()` when the ability resolves.
3. `HELPERS.push({ id, name, col, role: [two short lines], port, idle })`.
4. A `<id>Help(K, dt)` behaviour and a dispatch line in the helper update in `src/43_crew.js` (search `K.id === 'ek'`).
5. Thai strings for the lines and role text in `src/02_th.js`.
6. The name in `LICENSE` section 2, README license line and a README version section.
7. Cameo link works automatically: `?helper=<id>`.
Remember hard rule 1: consent first, nickname only.

## Testing

```bash
node build.js
NODE_PATH=$(npm root -g) node qa/smoke.js 60 0          # 60 s, stage 0 (TH)
NODE_PATH=$(npm root -g) node qa/smoke.js 60 2 ek       # El Salvador with Mor Ek cameo
NODE_PATH=$(npm root -g) node qa/visual.js             # keyboard, touch, rotation, quality, directions and all stages
NODE_PATH=$(npm root -g) node qa/combat.js             # all seven weapons, touch auto-aim, effects and hit budgets
NODE_PATH=$(npm root -g) node qa/threats.js           # enemy attacks, boss phases, radar and mantle
NODE_PATH=$(npm root -g) node qa/districts.js         # wardrobe controls and saves, four districts, daylight and weather
NODE_PATH=$(npm root -g) node qa/menus.js             # HUD, store, vault, purchases, touch cancellation and results
NODE_PATH=$(npm root -g) node qa/audio.js             # Sound Room, persistence, mixer, scene transitions and silent fallback
NODE_PATH=$(npm root -g) node qa/score.js             # rendered PCM for all districts and intensities, WAV=1 exports excerpts
NODE_PATH=$(npm root -g) node qa/audio-bench.js       # touch, storm, boss, wave 18 and active audio clock
NODE_PATH=$(npm root -g) node qa/crew.js              # six visitors, both FX tiers, rescue overlap and pool reset
NODE_PATH=$(npm root -g) CREW=jakk node qa/audio-bench.js # touch frame time with a visitor and emergency support
NODE_PATH=$(npm root -g) node qa/terrain.js           # eight maps, collision, gate routes, outposts, boss arrivals
NODE_PATH=$(npm root -g) node qa/hashwar.js           # mode switch, repair, link, capture, 51% attack, farm, statue, defeat rule
NODE_PATH=$(npm root -g) node qa/afflict.js           # ice, shock and fire on hostiles, Cold Storage crystals, all tiers
NODE_PATH=$(npm root -g) node qa/firstplay.js         # fullscreen on rotation, rotate screen, dialogue, shop guns, khlong contrast
NODE_PATH=$(npm root -g) node qa/render-bench.js       # synthetic touch workload, median and p95 in ms
```
Needs Playwright with a Chromium (`npm i -g playwright && npx playwright install chromium`, or set `CHROME=/path/to/chrome`). `?autotest` exposes `window.__sn` (`G`, `World`, `PERF`, `ATLAS`, `Input`) and `window.__autobot(true)` (aim-bot with god-mode). The script fails on any page error.

The bot is dumb and the headless loop is harsher than real play, so it is a crash/regression check, **not** a balance gauge. Balance comes from human playtests (see HANDOFF.md).

Mobile matters: the owner plays on Android Chrome (Xiaomi) and Windows. Test touch with Playwright `hasTouch` / CDP `Input.dispatchTouchEvent`, and watch memory on mobile.

## Hashwar rules (V29)

- `HW.want` is the menu choice, `HW.on` is the running mode. Classic code paths must stay unchanged when `HW.on` is false.
- Every country has its own plan in `HW_MAPS`, `Terrain.plan` and `LAYOUTS.hw_<id>`: 5 plates, 10 rigs, each rig within `HW.RANGE` of a plate. `qa/hashwar.js` checks reachability and clutter for all four, so run it after moving anything. Nothing may cover the statue.
- Hashwar wins live in `Meta.d.hwWins`, best waves in `sbest.hw` (Thailand) and `sbest.hw_<id>`.
- Keep the Bitcoin facts true: hashrate only changes the share of blocks, a 51% attack can reorg, censor and double-spend, and it can never take keys, mint past 21M or change rules. **The run ends only when every node is dead** (owner's decision).
- `SKILLS.mech` (repair drones) has `hashwar: true`, so classic never offers it. Drones stay slower than the operator and need cover until evolved, so repairing by hand still matters.
- Notes (`HW_FACTS`, `HW_FACTS_WAVE`) are short and checkable, each with an exact-match Thai entry.

## Conventions

- Commit messages: short imperative summary, version tag for shipped releases (`v21: …`). Add a `## vNN` section to README for player-visible changes and a line to HANDOFF.md version history.
- Keep the pixel grid: draw at 480x270 virtual resolution, nearest-neighbour upscale. Only Thai text is drawn at native resolution.
- localStorage keys in use: `sovereign-node-meta-v1`, `sovereign-node-lang`, `sovereign-node-helpers`. Don't rename them (players lose progress).
