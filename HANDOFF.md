# HANDOFF — Sovereign Node

Context for whoever (human or AI) picks this up next. Rules and how-to are in [`CLAUDE.md`](CLAUDE.md); this file is the
*why*: what was asked, what was decided, and what is still open. Last updated 2026-12-29 (state: v31.2).

## What the game is

Pixel-art cypherpunk action-survival game about Bitcoin, built 2026-12-18/19 from the owner's long "SOVEREIGN NODE" prompt.
You defend a hidden full node and mining rig from waves of hostiles (Inflation Wraiths, Surveillance Drones, Malware
Enforcers, scam coins, hackers, bosses), stack sats, and survive the Halving. Twin-stick on desktop, auto-aim on phones.
Vanilla JS + Canvas, 480x270 virtual screen, everything procedural, one HTML file.

Current loop: pick a country → waves → level-up cards between kills → shop/terminal between waves → Helper Beacons after
waves 2, 5, 9 (choose a friend) → beat wave 21 to free the country (star) → 4 stars = true ending, or continue endless.

## The people (real-person characters)

All appear with their permission, nickname only (see hard rule 1 in CLAUDE.md). Consent was confirmed by the owner in chat.

| In game | Who | Mechanic | Lines live in |
|---|---|---|---|
| Ajarn Tum (อาจารย์ตั๊ม) | Thai Bitcoin educator | Crisis rescuer only: stun burst + HODL Shield (node) or Orange Pill (player) | `TUM_LINES`, `42_ajarn.js` |
| P'Ped | dharma teacher look (white hair, glasses, pink gi) | heal player, repair nodes, +25% damage | `CREW.ped`, `43_crew.js` |
| Jakk GD | black cap, visor, white outfit | web shots slow hostiles to 45% | `CREW.jakk` |
| Piranya | orange round piranha mascot | chomps; scam coins and hackers die in one bite | `CREW.piranya` |
| P'Chit (พี่ชิต) | craft-beer brewer, black polo, pint | pint +20% attack 45 s (max with P'Ped's buff, no stacking), clink glasses = heal + shield | `CHIT_LINES`, `44b_chit.js` |
| Mor Ek (หมอเอก) | dentist, fasting / anti-fiat-food health educator | drills off armour: toughest foe takes +35% damage 8 s | `EK_LINES`, `44c_ek.js` |

Notes that are easy to get wrong:
- P'Chit's catchphrase `เงินเฟ้อแม่งเหี้ย!` is **uncensored on purpose**; the owner chose it. Don't bleep it.
- P'Ped's Thai spelling is unknown, so Thai mode keeps "P'PED".
- Mor Ek's lines echo his public talk titles ("Behind FIAT Curtain", "Decoding Reality"), not verbatim quotes. No Facebook/page names.
- The owner keeps sending new helpers. Ask for: nickname, a reference description/photo, role/ability idea, and **consent confirmation**.

## Version history and design decisions

| Ver | Commit | What changed and why |
|---|---|---|
| v1 | 80bbf8e | Vertical slice from the prompt. Decisions: low cover (barriers/sandbags) does not block bullets; player shots pass through node/racks/terminal; tx-fee income does not halve, only the block subsidy does. |
| v2 | 8919c0d | Money Printer mini-boss every 5th wave, CBDC Leviathan every 10th; railgun, sentry turrets (max 4), HODL drone, EMP grenade. |
| v3 | cb42396 | Owner asked "like Vampire Survivors": XP shards, pick 1 of 3 cards, auto-skills, weapon levels, passives. |
| v4 | c823cc8 | Touch controls, swarm waves, Cold Vault meta, evolutions, procedural music. |
| v5 | 0781939 | 4 country stages, extra buildable nodes (game over only when all die), scam coins, hackers, AGI + quantum bosses. All stages unlocked because the owner wants to see content. |
| v6 | 5512f58 | Phone screen too small on Android Chrome: widen virtual width to screen aspect, fullscreen on touchend, PWA manifest + icons. |
| v7 | b1fe00a | Rain was too loud; weather rolled per wave; storm-only Liquidator; each country its own district shape (node pad/gates shared for balance). |
| v8 | 11e99c8 | Day/night, per-country storms that strike nodes. |
| v9 | 96ea0e4 | Map 52x52 with outer districts, 7 gates, FINAL SURGE, launcher/flamer/minigun. |
| v10 | 7f3cac1 | Owner's Xiaomi tab crashed at wave 3 (not reproducible headless). Fix: CPU-backed canvases (`willReadFrequently`), capped display DPR on touch, fewer particles. **Owner confirmed it fixed.** Don't undo these. |
| v11 | 1f5280d | Ajarn Tum NPC added. |
| v12 | 597e193 | Thai/EN toggle; Thai drawn at native res with embedded Chakra Petch. |
| v13 | 5da74d7 | P'Ped, Jakk GD, Piranya. |
| v14 | 23996e0 | Owner wants credit "Gujaba": all-rights-reserved LICENSE with real-person clause; title credit. |
| v15 | 1152961 | Helper roster (`HELPERS`), morning start 06:30 (day floor is a gamma-lifted copy because art is night-painted), shelter/danger node plates. |
| v16 | 5467109 | Voluntary Zap tip, static LNURL QR baked at build time. Unlocks nothing. |
| v17 | af6d334 | P'Chit, share card on game over, `?helper=` cameo links. |
| v18 | 23a69b5 | **Owner: Ajarn Tum must not be selectable**; he became the crisis rescuer. P'Chit full catchphrase. |
| v19 | 0718c7b, 002006a | Smaller node foot boxes (player got snagged), edge radar. Owner approved: helpers picked mid-run from Helper Beacons (pre-run select removed), Lightning Magnet, win at wave 21, stars, true ending, endless. Trailer tools in `tools/trailer`. |
| v20 | 9444633 | Owner beat wave 21 first try (too easy, helpers carried) and saw stutter with many enemies + lightning + melee on Windows. Spatial hashing, max 150 alive, max 3 sim steps/frame, light budget, XP merge. Waves 15-21 harder, final boss 2.8x HP, helpers only odd waves for 16 s, nerfed P'Ped/P'Chit, Tum cooldown 150 s. |
| v21 | c6be378 | Mor Ek (armour drill). |
| v22 | 28227e8 | Visual Remaster. Eight facings, rotor drone, dynamic lighting, clearer telegraphs, cached mobile controls, Auto / High / Medium / Low in the title and terminal. |
| v23 | aa136b8 | Combat Effects. Seven distinct weapon effects, improved skill visuals and segmented ammo gauges. One CPU-backed atlas and a bounded impact pool. See `qa/combat.js` for mobile auto-aim coverage. |
| v24 | 2e96ef9 | Nemesis Rising. Updated all hostile sprites and boss phases, added regional storm armour, longer moving orange mantle, cached hostile shots and radar, ground markers and attack effects. Run `qa/threats.js` for controlled attack scenarios. |
| v24.1 | 6c31aff | Depth fix. The operator is drawn after lighting for readability, so props and nodes in front now cut it out and show a cyan x-ray silhouette (v21 behaviour restored). `qa/visual.js` exits fullscreen before the rotation check and asserts occlusion. |
| v25 | 4a7e534 | Living Districts. District-specific plazas, changing light, weather and water. Title screen wardrobe (C) has 625 combinations and uses `sovereign-node-outfit-v1`. Atlas sprites are rebuilt on apply. Run `qa/districts.js` to check persistence and framing. |
| v26 | 72f4fd3 | Command Deck. New title, stage cards, wardrobe, vault, level picks, results, HUD and mobile controls. The shop has three tabs and an explicit Buy action. `qa/menus.js` exercises all 18 products, purchase limits, gestures, keyboard, vault persistence and modal transitions. |
| v27 | 4e19bea | District Beats. Four original adaptive scores, seven distinct weapon sounds, spatial hostile warnings, boss motifs, and Sound Room (J). Music mute preference preserved. Separate volume keys use the sovereign-node-level- prefix. Audio buffers are generated on demand and warmed in idle time. See qa/audio.js, qa/score.js and qa/audio-bench.js. New games also clear any pending boss. |
| v28 | Crew Signatures | Six support effects, cast poses, night outlines, status marks, dialogue and beacon cards. CrewArt uses a shared CPU sheet. CrewFX reuses 14 transient slots. Ajarn Tum remains crisis-only. Check qa/crew.js and run qa/audio-bench.js with CREW=jakk or CREW=ek for simultaneous helpers under load. |
| v29 | Hashwar | Owner asked for miners to repair, nodes spread over a wider map and a 51% attack, as a separate mode on Thailand first. 12 waves, 10 rigs, 5 nodes, state farms on waves 3/6/9, CBDC Leviathan last. Owner's decision: lose only when all nodes die; 51% is a penalty. Repair drones (`SKILLS.mech`) added after the owner asked for a skill that sends a helper to fix miners. Bot runs reach about wave 7-9. **Not yet playtested by a human.** The statue is the owner's own product, model only (no price or name). |
| v30 | Hashwar everywhere | Owner asked for Hashwar in every country after trying v29. Own map plan for JP, SV and US, final boss = the country's wave-10 boss (`bigs[0]`), separate best wave and star per country, one local Bitcoin note each. Bots die about wave 7-9 (US 4-7). No human playtest of the three new maps yet. |
| v31 | World Reimagined | The owner wanted the countries to feel different even without the props. Both modes now have canal crossings, garden terraces, a crescent beach or city blocks with subway entrances. Separate boss gates, node layouts, helper routes, baked terrain, card previews and Classic radar. Run qa/terrain.js and qa/hashwar.js after changing routes. Human phone playtests still needed. |
| v31.1 | First Play | Owner asked for fixes a new phone player meets first, plus fullscreen on rotation. `autoFullscreen()` must run synchronously inside `screen.orientation` change: Chrome allows it there without a tap, only for a physical rotation, so emulation cannot fully prove it. Shop guns use `clearTarget()`; crew targeting (`nearestEnemy`) is unchanged. `nearestEnemy` is still defined twice, so the preference argument used by Piranya and Jakk GD is ignored (open). |
| v31.2 | Hard Freeze | Owner asked whether the pixelfx repo could improve skill effects. It is side view with 2-4 s casts, so nothing was copied; the art here is original and baked once. Stunned hostiles had no visual at all before. `stunEnemy()` records the cause, `Afflict` draws it. The owner then approved stuns stopping an enforcer's slam: `stunEnemy()` cancels the wind-up at 0.5 s or longer, so bolt, chain and aura ticks cannot lock it forever. |

Systems that were removed on purpose (don't bring back without asking): pre-run helper select screen (replaced by Helper
Beacons; `openCrewSel` now just starts the run), Tum on a fixed even-wave schedule, bleeped P'Chit catchphrase.

## Known gaps / open work

1. **No outside playtest yet.** All difficulty feedback is from the owner, who knows the game. Get 3-5 other players before more balance changes.
2. **v20 stutter fix not confirmed** on the owner's Windows machine.
3. Run v28 on physical Android devices for a full run. Compare Auto and Low during waves 15–21 and check audio balance on small speakers, touch, heat, stability and Thai text. The desktop touch simulation does not measure device thermals.
4. QA bot (`qa/smoke.js`) is dumb; use it for crash checks only. Earlier sessions also used a fast `G.update` loop sim and a CDP CPU-throttled profiler; those scripts were never committed, so rebuild them if needed.
5. Paid unlocks via Lightning would need a server (LNbits/BTCPay) and a Thai legal check.
6. itch.io release not done. LICENSE names GitHub Pages as the only official link; add itch.io there if it ships.

## Assets that are not in this repo

Trailers (16:9 and 9:16 MP4, made with `tools/trailer`) and screenshots live in the owner's Claude project files
(`sovereign-node/trailer/`). Regenerate with `tools/trailer/rec.js` (Playwright canvas capture + ffmpeg) if needed.
