'use strict';
// ============================================================================
// HASHWAR mode (V29, every country since V30): repair scattered mining rigs, link them to
// nodes, keep more than half of the hashrate. Classic mode never touches this.
//
// The rules follow Bitcoin on purpose. Keep them true when you rebalance:
//  - blocks arrive at a fixed pace; hashrate only decides who finds them
//  - a 51% attacker can reorg recent blocks, censor and double-spend
//  - it can NOT take coins already buried, mint extra coins or change the rules
//  - so the run is lost only when every node is dead
// ============================================================================
// district-local coordinates (x -288..864, y 88..1152)
// Every country has 5 nodes and 10 rigs, each rig within HW.RANGE of a node plate; only the plan differs.
const hwNodes = (...a) => [[288, 318, 0], ...a].map(([x, y, cost]) => ({ x, y, cost }));
const HW_MAPS = {
  // Bangkok: two rings around the khlong
  th: {
    nodes: hwNodes([-130, 430, 120], [700, 430, 120], [70, 870, 160], [520, 870, 160]),
    rigs: [[414, 216], [104, 214], [-200, 250], [-214, 600], [778, 250], [778, 610], [-90, 985], [196, 985], [414, 1010], [690, 985]],
    farms: [[-215, 790], [790, 790], [296, 1085], [-225, 120], [800, 130]], shrine: [288, 690],
    pavilions: [[-215, 890], [790, 890], [296, 905], [-215, 420], [800, 420]],
  },
  // Tokyo: a winding garden path, plates staggered down the map
  jp: {
    nodes: hwNodes([-140, 380, 120], [690, 560, 120], [150, 700, 160], [470, 930, 160]),
    rigs: [[414, 216], [104, 214], [-210, 230], [-220, 520], [-20, 560], [780, 420], [790, 700], [40, 830], [600, 1040], [370, 1040]],
    farms: [[-215, 790], [790, 880], [160, 1085], [-225, 120], [800, 130]], shrine: [280, 870],
    pavilions: [[-215, 900], [790, 1010], [230, 1040], [-215, 660], [790, 300]],
  },
  // San Salvador: everything strung out along the beach
  sv: {
    nodes: hwNodes([-150, 400, 120], [710, 400, 120], [20, 760, 160], [560, 760, 160]),
    rigs: [[414, 216], [104, 214], [-215, 240], [-230, 560], [790, 240], [800, 560], [-90, 900], [170, 880], [430, 900], [690, 900]],
    farms: [[-215, 780], [800, 780], [290, 810], [-225, 120], [800, 130]], shrine: [290, 990],
    pavilions: [[-215, 420], [800, 420]],
  },
  // New York: city blocks, plates pulled apart to opposite corners
  us: {
    nodes: hwNodes([-150, 560, 120], [720, 360, 120], [120, 930, 160], [660, 900, 160]),
    rigs: [[414, 216], [104, 214], [-220, 370], [-230, 700], [0, 620], [790, 210], [800, 500], [10, 1040], [250, 1030], [720, 1030]],
    farms: [[-215, 900], [800, 700], [450, 1080], [-225, 120], [800, 130]], shrine: [370, 720],
    pavilions: [[-215, 1010], [790, 620], [440, 940]],
  },
};

// Short, checkable facts. Thai versions live in TH_DICT like every other string.
const HW_FACTS = {
  repair: 'More hashrate does not make more bitcoin. It wins you a bigger share of the same blocks.',
  link: 'Miners propose blocks. Nodes check them and throw away any block that breaks the rules.',
  attack: 'A 51% attacker can undo recent payments and block transactions. They cannot spend your coins without your keys.',
  mint: 'Even with 100% of the hashrate nobody can mint past 21 million. Full nodes would reject the block.',
  reorg: 'Nodes follow the valid chain with the most work. Blocks left behind lose their reward.',
  censor: 'A censored transaction is not stolen. It can still confirm when an honest miner finds a block.',
  farm: 'Mining is safest when it is spread out. In 2014 one pool came close to 51%, so miners moved away from it.',
  halving: 'Every 210,000 blocks, about four years, the new bitcoin in each block is cut in half.',
  shrine: 'Don\'t trust, verify. A full node checks every rule itself, from the first block to the latest.',
  // one local note per country, shown early in the run
  jp: 'Satoshi Nakamoto is a Japanese name, but nobody knows who Satoshi really was, or if it was one person.',
  sv: 'In 2021 El Salvador was the first country to make bitcoin legal tender. Since 2025 shops choose whether to accept it.',
  us: 'In 2021 China banned mining and about half the hashrate vanished. Bitcoin kept running, and the US became the largest miner.',
};
const HW_FACTS_WAVE = [
  'Difficulty adjusts every 2,016 blocks, about two weeks, to keep blocks near 10 minutes apart.',
  'Each new block buries your payment deeper. For large amounts many people wait for 6 confirmations.',
  '1 bitcoin = 100,000,000 sats. You never need to buy a whole one.',
  'A full node runs on an ordinary computer. It verifies your own coins without asking anyone.',
  'Newly mined coins cannot be spent for 100 blocks, in case the chain reorganizes.',
  'The first block, 3 January 2009, carries a newspaper headline about bank bailouts.',
  'On 22 May 2010 someone paid 10,000 BTC for two pizzas. It is still celebrated as Pizza Day.',
  'New bitcoin runs out around the year 2140. After that miners earn only transaction fees.',
  'Coins on an exchange are a promise to pay you. Coins whose keys you hold are yours.',
  'Miners cannot change the rules alone. People choose the rules by choosing which node software to run.',
];

// Level-up skill for this mode only: drones that fly out and fix miners on their own.
// Slower than the operator and stopped by nearby hostiles, so running and fighting still matter.
SKILLS.mech = { name: 'REPAIR DRONES', col: C.GR2, hashwar: true, desc: ['A DRONE FLIES OUT AND', 'FIXES MINERS FOR YOU.', 'HOSTILES STOP IT.'], next: [
  ['REPAIRS AND FLIES', 'FASTER.'], ['FASTER. CAN TAKE BACK', 'CAPTURED MINERS.'], ['+1 DRONE.', 'REPAIRS FASTER.'],
] };
EVOS.mech = { pas: 'spd', name: 'MESH MECHANICS', desc: ['+1 DRONE. THEY KEEP', 'REPAIRING EVEN WHEN', 'HOSTILES ARE NEAR.'] };

const HW = {
  want: (() => { try { return new URLSearchParams(location.search).get('mode') === 'hashwar'; } catch (e) { return false; } })(),
  on: false, TILES: 72, FINAL: 12, RANGE: 230,
  btn: { x: VW - 125, y: 6, w: 116, h: 26 },
  BLOCK_T: 7, // seconds per network block, whoever mines it
  rigs: [], drones: [], chain: [], seen: {}, facts: [],

  // ---- map
  get map() { return HW_MAPS[World.stage.id]; },
  bestKey(id) { return id === 'th' ? 'hw' : 'hw_' + id; }, // Thailand keeps the key it shipped with
  wins() { const d = Meta.d; if (!d.hwWins) d.hwWins = d.hwWin ? { th: true } : {}; return d.hwWins; },
  gates() {
    const L = OX, S = WORLD;
    return [
      { sx: -16, sy: 296, ex: 22, ey: 296 }, { sx: S + 16, sy: 230, ex: S - 22, ey: 230 },
      { sx: 176 + L, sy: S + 18, ex: 176 + L, ey: S - 24 }, { sx: 432 + L, sy: S + 18, ex: 432 + L, ey: S - 24 },
      { sx: 288 + L, sy: 30, ex: 288 + L, ey: 92 }, // index 4 must stay the top gate (bosses)
      { sx: -16, sy: 760, ex: 22, ey: 760 }, { sx: S + 16, sy: 760, ex: S - 22, ey: 760 },
    ];
  },
  decor(W, P, A) {
    const M = this.map;
    this.rigProps = M.rigs.map(([x, y]) => W.addProp('rig', x, y, ATLAS.hw.rig.broken[0], [22, 7], { shoot: false, friendly: true, animRate: 6 }));
    W.shrine = W.addProp('shrine', M.shrine[0], M.shrine[1], ATLAS.hw.shrine, [78, 9], { shoot: false, friendly: true });
    return W.stage.id === 'th' ? this.decorTh(W, P, A) : this.decorAway(W, P, A);
  },
  // Tokyo, San Salvador and New York share one scatter list; spots that crowd a rig, plate, farm, statue or gate lane are skipped.
  decorAway(W, P, A) {
    const M = this.map, id = W.stage.id, keep = [...M.rigs, ...M.farms, ...[0, 50, 100].map(h => [M.shrine[0], M.shrine[1] - h]), /* nothing in front of or above the statue */ ...M.nodes.map(n => [n.x, n.y])], used = [];
    const clear = (x, y, r) => keep.every(([a, b]) => Math.abs(a - x) > r + 34 || Math.abs(b - y) > r * 0.6 + 34) && used.every(([a, b]) => dist(a, b, x, y) > r + 26);
    const put = (list, n, r, f) => { for (const s of list) { if (n <= 0) return; if (clear(s[0], s[1], r)) { used.push(s); f(s, --n); } } };
    const tree = (x, y) => id === 'jp' ? W.addProp('tree', x, y, A.sakura, [8, 5]) : id === 'sv' ? W.addProp('tree', x, y, A.palm[0], [6, 4], { anim: A.palm, animRate: 1.2 }) : W.addProp('hydrant', x, y, A.hydrant, [6, 4], { shoot: false });
    const local = { jp: (x, y) => W.addProp('lantern', x, y, A.lantern, [8, 4], { shoot: false }), sv: (x, y) => W.addProp('surf', x, y, A.surf[md(x, 3)], [6, 3], { shoot: false }), us: (x, y) => W.addProp('car', x, y, A.taxi, [46, 13], { flip: x > 300 }) }[id];
    put([[-218, 690], [812, 640], [292, 780], [-208, 990], [602, 690], [-18, 1100], [792, 990], [452, 790]], 4, 46, ([x, y]) => W.addRoof(x - 42, y - 20, 84, 40, 30, id === 'sv' ? 'thatch' : id === 'us' ? 'bus' : 'market'));
    put([[-240, 340], [660, 250], [840, 700], [-250, 1040], [600, 960], [-110, 700], [380, 640], [730, 780], [90, 640], [500, 1090], [-120, 1080], [260, 620]], 9, 18, ([x, y]) => tree(x, y));
    put([[-160, 690], [560, 640], [380, 840], [90, 1090], [840, 350], [-110, 250], [660, 700], [-260, 460], [300, 1090], [840, 980]], 7, 26, ([x, y]) => local(x, y));
    put([[-60, 640], [500, 850], [820, 880], [-160, 830], [640, 1100]], 3, 18, ([x, y]) => W.addProp('cart', x, y, A.cart[id === 'us' ? 1 : 0], [24, 8]));
    put([[-110, 330], [680, 460], [120, 800], [470, 700], [230, 940], [560, 560], [-40, 960]], 5, 14, ([x, y]) => W.addProp('barrier', x, y, P.barrierS, [18, 8], { shoot: false }));
    put([[-230, 480], [830, 500], [330, 600], [610, 820], [-10, 700], [320, 1000]], 4, 14, ([x, y]) => W.addProp('crate', x, y, P.crate, [16, 9]));
    const lamps = []; put([[-90, 260], [650, 220], [-90, 560], [660, 600], [-90, 730], [200, 740], [430, 730], [660, 730], [-160, 900], [330, 960], [740, 960], [60, 1080], [540, 1080], [380, 600]], 13, 8, ([x, y], n) => lamps.push([x, y, n % 2]));
    return lamps;
  },
  decorTh(W, P, A) {
    // canal collision: the classic district only covers the middle of this longer canal
    W.addProp('water', -180, 540, null, [216, 24], { shoot: false }); W.addProp('water', -78, 540, null, [16, 24], { shoot: false });
    for (const [x, y] of [[-240, 340], [660, 300], [840, 700], [-250, 1040], [600, 1090]]) W.addProp('car', x, y, A.tuktuk, [34, 10], { flip: x > 300 });
    for (const [x, y] of [[-160, 690], [730, 700], [380, 840], [10, 1060]]) W.addProp('cart', x, y, A.cart[0], [24, 8]);
    for (const [x, y] of [[-230, 480], [830, 500], [180, 800], [610, 960], [-10, 660], [560, 680], [320, 1000]]) W.addProp('crate', x, y, P.crate, [16, 9]);
    for (const [x, y] of [[-110, 330], [680, 540], [120, 930], [470, 930], [230, 860]]) W.addProp('barrier', x, y, P.barrierS, [18, 8], { shoot: false });
    W.addRoof(-260, 660, 84, 40, 30, 'market'); W.addRoof(770, 660, 84, 40, 30, 'market'); W.addRoof(250, 800, 84, 36, 30, 'market');
    return [[-90, 260, 1], [650, 220, 0], [-90, 560, 0], [660, 600, 1], [-90, 730, 1], [150, 730, 0], [430, 730, 0], [660, 730, 1], [-160, 900, 0], [300, 960, 1], [740, 900, 0], [60, 1080, 1], [540, 1080, 0]];
  },

  // ---- run state
  reset() {
    this.rigs = []; this.drones = []; this.offered = false; this.chain = []; this.seen = {}; this.facts = []; this.card = null; this.waveFact = 0; this.farm = null;
    this.atk = false; this.atkT = 0; this.warn = 0; this.reorgT = 0; this.ruleT = 0; this.enemyK = 0.4; this.own = 0; this.foe = 0; this.shrineCd = 0; this.time = 0; this.attacks = 0; this.toastT = 0;
    if (!this.on) return;
    this.rigs = this.rigProps.map((pr, i) => ({ i, pr, x: pr.x, y: pr.y, state: 'broken', hp: 80, prog: 0, hit: 9, link: null, fx: 0 }));
    this.rigs.forEach(r => this.setRig(r, 'broken')); this.buildFlow(); this.enemyK = this.shareRaw();
  },
  intro() {
    G.sats += 40;
    G.banner('HASHWAR', 'KEEP MORE THAN HALF OF THE HASHRATE', C.BTC, 3.6);
    G.interT = 14;
    G.toast('STAND NEXT TO A BROKEN MINER TO REPAIR IT', C.OR3, 6);
    G.toast('A MINER NEAR A NODE RUNS AT FULL POWER AND TOUGHENS THE NODE', C.CY, 6);
    G.toast('YOU LOSE ONLY WHEN EVERY NODE IS DEAD', C.CY2, 6);
    G.toasts.forEach(b => { b.tutorial = true; });
  },
  pace() { return this.on ? (G.phase === 'inter' ? 1.35 : 1.12) : 1; }, // longer walks than classic
  bossAt(w) { return w === this.FINAL ? World.stage.bigs[0] : w === 5 || w === 10 ? 'printer' : null; },

  // ---- hashrate
  linkOf(r) { let b = null, bd = this.RANGE; for (const n of G.nodes) if (n.state === 'alive') { const d = dist(n.x, n.y, r.x, r.y); if (d < bd) { bd = d; b = n; } } return b; },
  ours() {
    if (!G.nodes) return 0;
    let h = G.nodes[0].state === 'alive' ? 15 : 0; // the racks beside the main node
    for (const r of this.rigs) if (r.state === 'ours') h += r.link ? 10 : 5;
    return h * (1 + 0.25 * (G.upg.asic || 0) + 0.05 * G.hashParts + 0.1 * Meta.l('hash')) * Math.max(0.3, 1 - 0.15 * hackersOn()) * Math.max(0.6, 1 - 0.04 * (G.latchedN || 0));
  },
  // running miners pay for their node's defence: 12% less damage each, up to 48%
  guard(n) { return this.on ? 1 - 0.12 * Math.min(4, this.rigs.filter(r => r.state === 'ours' && r.link === n).length) : 1; },
  theirs() {
    let h = 8 + 5 * Math.max(1, G.wave);
    for (const r of this.rigs) if (r.state === 'foe') h += 10;
    if (this.farm && !this.farm.dead) h += this.farm.hash;
    return h;
  },
  shareRaw() { const a = this.ours(), b = this.theirs(); return b / (a + b); },
  setRig(r, st) {
    r.state = st; r.prog = 0; r.hp = 80; r.link = this.linkOf(r);
    const A = ATLAS.hw.rig[st]; r.pr.spr = A[0]; r.pr.anim = st === 'broken' ? null : A;
  },
  update(dt) {
    this.time += dt; this.shrineCd -= dt; this.toastT -= dt;
    const p = G.player; this.droneTick(dt);
    for (const r of this.rigs) {
      r.link = this.linkOf(r); r.hit += dt; r.fx = Math.max(0, r.fx - dt);
      const near = p.dead <= 0 && Math.hypot(p.x - r.x, (p.y - r.y) * 1.3) < 32;
      if (r.state === 'ours') r.hp = Math.min(80, r.hp + (near ? 16 : r.hit > 4 && r.link ? 5 : 0) * dt);
      else if (near) {
        r.prog += dt / (r.state === 'foe' ? 3.5 : 2.4);
        if (Math.random() < dt * 14) FX.sparks(r.x + rnd(-8, 8), r.y, rnd(6, 18), 2, [C.CY2, C.OR3, C.WHITE], 60);
        if (Math.floor(r.prog * 8) !== Math.floor((r.prog - dt / 3) * 8)) Audio.clink();
        if (r.prog >= 1) this.repaired(r);
      } else if (!r.held) r.prog = Math.max(0, r.prog - dt * 0.5);
      if (r.state === 'broken' && Math.random() < dt * 0.8) FX.smoke(r.x + rnd(-6, 6), r.y - 4, 14, 1, C.SL3);
    }
    if (this.shrineCd <= 0 && (!this.seen.shrine || aliveNodes().some(n => n.hp < n.maxHp || n.shield < n.maxShield)) && p.dead <= 0 && World.shrine && Math.hypot(p.x - World.shrine.x, p.y - World.shrine.y) < 52) this.verify();
    // one block every BLOCK_T seconds; hashrate only decides whose it is
    const foe = this.shareRaw(); this.enemyK += clamp(foe - this.enemyK, -dt * 0.12, dt * 0.12);
    this.own += (1 - foe) * dt / this.BLOCK_T; this.foe += foe * dt / this.BLOCK_T; G.blockProg = this.own;
    if (this.own >= 1) { this.own -= 1; this.mine(); }
    if (this.foe >= 1) { this.foe -= 1; G.height++; this.push({ own: false }); }
    this.attack(dt); this.tickFacts(dt);
  },
  push(b) { b.t = this.time; this.chain.push(b); if (this.chain.length > 12) this.chain.shift(); },
  mine() {
    const rew = Math.max(1, Math.round(G.blockReward() * (1 + 0.1 * Meta.l('greed')))), p = G.player;
    G.height++; G.stats.blocks++; G.sats += rew; G.stats.earned += rew; G.satsFx = 0.3;
    this.push({ own: true, v: rew });
    for (const n of aliveNodes()) { n.pulse = 1; if (n.main) FX.ring(n.x, n.y, 40, C.BTC, 0.45); }
    if (p.dead <= 0) FX.pop(p.x, p.y - 34, '+' + rew + ' SATS', C.OR3);
    Audio.coin(4);
  },
  repaired(r, byDrone) {
    const was = r.state, a = this.shareRaw(); this.setRig(r, 'ours'); this.buildFlow();
    const gain = Math.round((a - this.shareRaw()) * 100);
    FX.ring(r.x, r.y, 34, C.CY, 0.5); FX.sparks(r.x, r.y, 12, 22, [C.CY, C.CY2, C.BTC], 110); FX.flash(r.x, r.y - 12, 80, 'cy', 0.4, 1);
    FX.pop(r.x, r.y - 40, '+' + gain + '% HASH SHARE', C.CY2); Audio.buy(); if (!byDrone) gainXP(3);
    if (!r.link) G.toast('MINER HAS NO NODE NEARBY - HALF POWER', C.OR3, 4);
    else G.toast(was === 'foe' ? 'MINER TAKEN BACK' : 'MINER ONLINE', C.CY2, 3);
    this.fact('repair'); if (this.rigs.filter(q => q.state === 'ours').length === 3) this.fact('link');
  },
  lose(r) {
    this.setRig(r, 'foe'); this.buildFlow();
    FX.explode(r.x, r.y - 6, 0.8); G.toast('MINER CAPTURED - TAKE IT BACK', C.RD2, 4); Audio.siren();
  },

  // ---- repair drones (level-up skill)
  mustOffer(k) { return k === 'mech' && this.on && !this.offered; }, // always on the first level-up of a run
  threat(r) { return G.enemies.some(e => !e.dead && e.entered && e.type !== 'farm' && dist2(e.x, e.y, r.x, r.y) < 70 * 70); },
  droneJob(d, lv) {
    const p = G.player; let best = null, bs = 1e9;
    for (const r of this.rigs) {
      if (this.drones.some(o => o !== d && o.rig === r)) continue;
      if (r.state === 'ours' ? r.hp > 55 : r.state === 'foe' && lv < 3) continue;
      let s = dist(d.x, d.y, r.x, r.y);
      if (r.state === 'ours') s -= 300; else if (!r.link) s += 250;
      if (dist(p.x, p.y, r.x, r.y) < 70) s += 400; // the operator already has this one
      if (s < bs) { bs = s; best = r; }
    }
    return best;
  },
  droneTick(dt) {
    const p = G.player, lv = p.skills.mech || 0, evo = p.evo.mech, D = this.drones, want = lv ? (lv >= 4 ? 2 : 1) + (evo ? 1 : 0) : 0;
    for (const r of this.rigs) r.held = false;
    while (D.length < want) D.push({ x: p.x, y: p.y, rig: null, think: 0, say: 0, work: false });
    D.forEach((d, i) => {
      d.think -= dt; d.say -= dt; d.work = false;
      const r0 = d.rig; if (r0 && (r0.state === 'ours' ? r0.hp >= 80 : r0.state === 'foe' && lv < 3)) d.rig = null;
      if (!d.rig && d.think <= 0) { d.think = 0.5; d.rig = this.droneJob(d, lv); }
      const r = d.rig, a = this.time * 1.4 + i * 2.1, tx = r ? r.x + (i - 1) * 6 : p.x + Math.cos(a) * 24, ty = r ? r.y + 6 : p.y + Math.sin(a) * 14;
      const l = dist(d.x, d.y, tx, ty), v = Math.min(l, (r ? 65 + lv * 12 : 170) * dt);
      if (l > 0.5) { d.x += (tx - d.x) / l * v; d.y += (ty - d.y) / l * v; }
      if (!r || l > 6) return;
      r.held = true;
      if (!evo && this.threat(r)) { if (d.say <= 0) { d.say = 5; FX.pop(r.x, r.y - 44, 'DRONE NEEDS COVER', C.OR3); } return; }
      d.work = true; if (Math.random() < dt * 8) FX.sparks(r.x + rnd(-8, 8), r.y, rnd(6, 18), 1, [C.GR2, C.OR3, C.WHITE], 50);
      if (r.state === 'ours') { r.hp = Math.min(80, r.hp + 10 * dt); return; }
      r.prog += dt / ([10, 8, 7, 6, 5][lv - 1] * (r.state === 'foe' ? 1.5 : 1));
      if (r.prog >= 1) { this.repaired(r, true); d.rig = null; }
    });
  },
  drawDrones(addDraw, shadows, inView, t) {
    this.drones.forEach((d, i) => {
      if (!inView(d.x, d.y)) return;
      const s = ATLAS.hw.mech[Math.floor(t * 24 + i) % 4], z = 24 + Math.round(Math.sin(t * 4 + i * 2) * 2), r = d.rig;
      shadows.push([d.x, d.y, 6]);
      addDraw(d.y + 30, g => drawSpr(g, s, d.x, d.y - z), g => {
        drawSprE(g, s, d.x, d.y - z);
        if (d.work && r && Math.floor(t * 14) % 3) { g.fillStyle = PAL[C.GR2]; pxLine(g, Math.round(d.x), Math.round(d.y - z + 3), Math.round(r.x + Math.sin(t * 9) * 7), Math.round(r.y - 8)); }
      }, false);
    });
  },

  // ---- 51% attack
  attack(dt) {
    if (!this.atk) {
      if (this.enemyK > 0.5 && G.wave > 1) { if (this.warn <= 0) Audio.siren(); this.warn += dt; if (this.warn > 6) this.begin(); }
      else this.warn = Math.max(0, this.warn - dt * 2);
      return;
    }
    this.atkT += dt;
    if (this.enemyK < 0.48) { this.end(); return; }
    // every 30 s it orphans the last 20 s, so some income survives and a comeback stays possible
    this.reorgT -= dt; if (this.reorgT <= 0) { this.reorgT = 30; this.reorg(); }
    this.ruleT -= dt;
    if (this.ruleT <= 0) { // the attacker also tries to mint extra coins, and every node says no
      this.ruleT = 11; this.fact('mint');
      for (const n of aliveNodes()) { FX.ring(n.x, n.y - 8, 46, C.CY2, 0.6); FX.pop(n.x, n.y - 48, 'FAKE COINS REJECTED', C.CY2); }
    }
  },
  begin() {
    this.atk = true; this.atkT = 0; this.warn = 0; this.reorgT = 1.5; this.ruleT = 6; this.attacks++;
    G.banner('51% ATTACK', 'REORG, CENSORSHIP, DOUBLE SPENDS. TAKE BACK HASHRATE.', C.RD2, 4);
    Audio.siren(); FX.shake(0.6); this.fact('attack');
  },
  end() { this.atk = false; G.banner('HONEST MAJORITY RESTORED', 'THE SHOP IS OPEN AGAIN', C.CY2, 3); Audio.block(); },
  reorg() {
    let n = 0, lost = 0;
    for (const b of this.chain) if (b.own && this.time - b.t < 20) { b.own = false; b.orphan = true; n++; lost += b.v; }
    if (!n) return;
    lost = Math.min(lost, G.sats); G.sats -= lost; G.stats.earned = Math.max(0, G.stats.earned - lost); G.stats.blocks -= n;
    G.toast('REORG: ' + n + ' BLOCKS ORPHANED  -' + lost + ' SATS', C.RD2, 5); G.halvingFx = Math.max(G.halvingFx, 0.5); Audio.deny();
    this.fact('reorg');
  },
  censored() {
    if (!this.on || !this.atk) return false;
    Audio.deny(); G.toast('SHOP CENSORED - TAKE BACK THE HASHRATE FIRST', C.RD2, 3); this.fact('censor'); return true;
  },
  // Returns true when the kill is fully handled here (the farm has its own death).
  onKill(e) {
    if (e.type === 'farm') { this.farmDown(e); return true; }
    if (this.atk && !e.boss && !e.ds && ['wraith', 'drone', 'scam', 'enforcer'].includes(e.type) && Math.random() < Math.min(0.7, 0.35 + this.atkT / 150)) {
      const { type, x, y, elite } = e;
      G.timers.push({ t: 0.6, fn: () => {
        const c = spawnEnemy(type, { sx: x, sy: y, ex: x, ey: y }, elite); c.entered = true; c.ds = true; c.sats = 0;
        FX.pop(x, y - 30, 'DOUBLE SPEND', C.RD2); FX.ring(x, y, 18, C.RD2, 0.3);
      } });
    }
    return false;
  },

  // ---- hostiles
  enlist(e) { if (e.type === 'wraith' && G.wave >= 2 && Math.random() < 0.25) e.raid = true; },
  waveStart(w) {
    if (w === 2 && HW_FACTS[World.stage.id]) this.fact(World.stage.id);
    if (w >= 4 && w % 2 === 0) { // abandoned rigs get picked up by the state
      const free = this.rigs.filter(r => r.state === 'broken' && dist(r.x, r.y, G.player.x, G.player.y) > 200);
      if (free.length) { this.setRig(pick(free), 'foe'); G.toast('THE STATE SEIZED AN ABANDONED MINER', C.RD2, 4); }
    }
    if (w % 3 === 0 && w < this.FINAL || (w > this.FINAL && w % 3 === 0)) this.spawnFarm(w);
  },
  spawnFarm(w) {
    if (this.farm && !this.farm.dead) return;
    const [x, y] = pick(this.map.farms), hp = 420 + w * 95;
    const e = { type: 'farm', x: x + OX, y, hx: x + OX, hy: y, entry: { x: x + OX, y }, entered: true, kvx: 0, kvy: 0, kbRes: 1, flash: 0, stun: 0, t: 0, dead: false, elite: false, flip: false, atk: 0, hp, maxhp: hp, r: 20, spd: 0, sats: 0, hb: [27, 44, 3], hash: 25, guardT: 5 };
    G.enemies.push(e); this.farm = e;
    G.toast('STATE MINING FARM ONLINE - FOLLOW THE RED ARROW', C.RD2, 6); this.fact('farm');
  },
  farmTick(e, dt) {
    e.x = e.hx; e.y = e.hy; e.kvx = e.kvy = 0; e.hash = Math.min(45, e.hash + dt * 0.4);
    if (Math.random() < dt * 5) FX.smoke(e.x + rnd(-18, 18), e.y - 4, 46, 1, C.SL2);
    e.guardT -= dt;
    if (e.guardT <= 0) { // guards only while the operator is close, so the farm is not an XP tap
      e.guardT = 7; const p = G.player;
      if (p.dead <= 0 && dist(p.x, p.y, e.x, e.y) < 240 && G.enemies.length < 60) for (const s of [-1, 1]) { const g = { sx: e.x + s * 26, sy: e.y + 8, ex: e.x + s * 34, ey: e.y + 14 }; const d = spawnEnemy(s < 0 ? 'drone' : 'wraith', g, false); d.raid = false; d.sats = 0; }
    }
  },
  farmDown(e) {
    this.farm = null;
    for (let i = 0; i < 4; i++) G.timers.push({ t: i * 0.15, fn: () => FX.explode(e.x + rnd(-20, 20), e.y - rnd(4, 26), 1.3) });
    World.stamp('crater', e.x, e.y); FX.shake(0.7); G.hitstop = 0.08;
    for (let i = 0; i < 10; i++) dropPickup('coin', e.x, e.y, 8 + G.wave);
    dropPickup('part', e.x - 6, e.y); dropPickup('part', e.x + 6, e.y); dropPickup('med', e.x, e.y + 6);
    for (let i = 0; i < 6; i++) dropPickup('xp', e.x + rnd(-10, 10), e.y, 5);
    G.banner('STATE FARM DOWN', 'ITS HASHRATE IS GONE', C.OR2, 3);
  },
  // Raiders follow their own flow field toward the nearest rig we run.
  buildFlow() {
    const N = MAP, blocked = World.blocked, f = new Int32Array(N * N).fill(1e9), q = [];
    for (const r of this.rigs) if (r.state === 'ours') for (let ty = Math.floor(r.y / TS) - 2; ty <= Math.floor(r.y / TS) + 2; ty++) for (let tx = Math.floor(r.x / TS) - 2; tx <= Math.floor(r.x / TS) + 2; tx++) {
      if (tx < 0 || ty < 0 || tx >= N || ty >= N || blocked[ty * N + tx] || f[ty * N + tx] === 0) continue;
      if (dist(tx * TS + 8, ty * TS + 8, r.x, r.y) < 26) { f[ty * N + tx] = 0; q.push(ty * N + tx); }
    }
    this.flow = q.length ? f : null;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], tx = c % N, ty = (c / N) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = tx + dx, ny = ty + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const j = ny * N + nx; if (blocked[j] || f[j] <= f[c] + 1) continue; f[j] = f[c] + 1; q.push(j);
      }
    }
  },
  raid(e, spd, dt) {
    if (!this.flow) return false;
    let r = null, bd = 1e9; for (const q of this.rigs) if (q.state === 'ours') { const d = dist2(q.x, q.y, e.x, e.y); if (d < bd) { bd = d; r = q; } }
    if (!r) return false;
    if (bd < 20 * 20) {
      r.hp -= (e.elite ? 5 : 3.4) * dt; r.hit = 0; r.fx = 0.2;
      if (Math.random() < dt * 5) FX.sparks(r.x + rnd(-8, 8), r.y, rnd(6, 18), 2, [C.RD2, C.OR2], 60);
      if (this.toastT <= 0) { this.toastT = 9; G.toast('A MINER IS UNDER ATTACK', C.RD2, 3); }
      if (r.hp <= 0) { this.lose(r); e.dead = true; } // the raider stays to run it, so one pack cannot roll up the whole map
      return true;
    }
    const N = MAP, F = this.flow, tx = clamp(Math.floor(e.x / TS), 0, N - 1), ty = clamp(Math.floor(e.y / TS), 0, N - 1), here = F[ty * N + tx];
    if (here === 0 || here >= 1e9) { enemyMove(e, r.x, r.y, spd, dt); return true; }
    let best = here, bx = 0, by = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = tx + dx, ny = ty + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      if (dx && dy && (World.blocked[ty * N + nx] || World.blocked[ny * N + tx])) continue;
      if (F[ny * N + nx] < best) { best = F[ny * N + nx]; bx = dx; by = dy; }
    }
    enemyMove(e, (tx + bx) * TS + 8, (ty + by) * TS + 8, spd, dt); return true;
  },

  // ---- statue: walk up to it and every node re-verifies its chain
  verify() {
    this.shrineCd = 45; const S = World.shrine;
    for (const n of aliveNodes()) { n.shield = n.maxShield; n.hp = Math.min(n.maxHp, n.hp + n.maxHp * 0.15); n.shieldFx = 0.4; FX.ring(n.x, n.y, 50, C.CY2, 0.7); }
    for (const r of this.rigs) if (r.state === 'ours') r.hp = 80;
    FX.ring(S.x, S.y - 2, 70, C.OR3, 0.8); FX.flash(S.x, S.y - 40, 130, 'or', 0.6, 1);
    G.toast('VERIFIED - ALL NODES SHIELDED AND REPAIRED', C.OR3, 4); Audio.block(); this.fact('shrine');
  },

  // ---- bitcoin notes
  fact(id) {
    if (id) { if (this.seen[id]) return; this.seen[id] = true; this.facts.push(HW_FACTS[id]); }
    else this.facts.push(HW_FACTS_WAVE[this.waveFact++ % HW_FACTS_WAVE.length]);
    if (this.facts.length > 3) this.facts.shift();
  },
  tickFacts(dt) {
    if (this.card) { this.card.t -= dt; if (this.card.t <= 0) this.card = null; }
    if (!this.card && this.facts.length && !G.banners.length && G.wave) this.card = { s: this.facts.shift(), t: 10 };
  },

  // ---- drawing
  ground(g, t, cx, cy) {
    for (const r of this.rigs) { // data trickles along the line from each rig to its node
      if (r.state !== 'ours' || !r.link) continue;
      const n = r.link, d = dist(r.x, r.y, n.x, n.y), k = Math.floor(d / 8), sh = (t * 1.5) % 1;
      for (let i = 1; i < k; i++) {
        const u = (i + sh) / k, x = Math.round(lerp(r.x, n.x, u)), y = Math.round(lerp(r.y, n.y, u));
        if (x < cx || y < cy || x > cx + VW || y > cy + VH) continue;
        g.fillStyle = PAL[i % 4 ? C.OR1 : C.OR3]; g.fillRect(x, y, 2, 1);
      }
    }
    for (const r of this.rigs) if (r.state !== 'ours') { g.fillStyle = PAL[r.state === 'foe' ? C.RD2 : Math.floor(t * 2) % 2 ? C.CY2 : C.CY]; pxRing(g, r.x, r.y - 1, 30, 0.72, 3); }
  },
  lights(L, t) {
    for (const r of this.rigs) L(r.x, r.y - 10, r.state === 'broken' ? 26 : 46, r.state === 'foe' ? 'rd' : r.state === 'ours' ? 'or' : 'cy', 0.55 + 0.15 * Math.sin(t * 4 + r.i));
    const S = World.shrine; L(S.x, S.y - 50, 110, 'wh', 0.55); L(S.x, S.y - 10, 60, 'or', this.shrineCd <= 0 ? 0.7 + 0.2 * Math.sin(t * 2) : 0.3);
  },
  hud(g, t, cx, cy) {
    const D = Deck, m = VW / 2, x = m - 84, k = this.enemyK, hot = this.atk || this.warn > 0;
    // hash bar: ours orange from the left, theirs red from the right, white tick at half
    HUD.frame(g, x, 40, 168, 20, hot && Math.floor(t * 5) % 2 ? D.warn : D.orange);
    const w = 154, ow = Math.round(w * (1 - k));
    D.rect(g, x + 7, 43, ow, 5, PAL[C.BTC]); D.rect(g, x + 7 + ow, 43, w - ow, 5, PAL[C.RD]); D.rect(g, x + 7, 43, w, 1, 'rgba(255,255,255,.3)');
    D.rect(g, x + 6 + w / 2, 41, 2, 9, D.ink);
    D.type(g, 'YOU ' + Math.round((1 - k) * 100) + '%', x + 7, 54, 8.5, D.orange, 'left', 48);
    D.type(g, 'STATE ' + Math.round(k * 100) + '%', x + 161, 54, 8.5, D.warn, 'right', 52);
    const last = this.chain.slice(-7); // latest blocks: orange ours, red theirs, hollow orphaned
    last.forEach((b, i) => { const bx = m - last.length * 3.5 + i * 7; D.rect(g, bx, 52, 5, 5, b.own ? PAL[C.BTC] : b.orphan ? PAL[C.SL4] : PAL[C.RD]); if (b.orphan) D.rect(g, bx + 1, 53, 3, 3, D.base); });
    if (this.warn > 0 && !this.atk && !G.banners.length) text(g, '51% ATTACK IN ' + Math.max(1, Math.ceil(6 - this.warn)), m, 82, Math.floor(t * 5) % 2 ? C.RD2 : C.OR3, 'c', 2);
    if (this.atk && !G.banners.length && !(G.boss && !G.boss.dead)) text(g, '51% ATTACK - SHOP CENSORED', m, 66, Math.floor(t * 4) % 2 ? C.RD2 : C.WHITE, 'c');
    for (const r of this.rigs) { // progress and damage bars
      const sx = Math.round(r.x - cx), sy = Math.round(r.y - cy); if (sx < -20 || sy < 0 || sx > VW + 20 || sy > VH + 40) continue;
      if (r.prog > 0) { bar(g, sx - 15, sy - 40, 30, 4, r.prog, r.state === 'foe' ? C.OR3 : C.CY2, C.MID); text(g, r.state === 'foe' ? 'TAKING BACK' : 'REPAIRING', sx, sy - 50, C.CY2, 'c'); }
      else if (r.state === 'ours' && r.hp < 79) bar(g, sx - 12, sy - 38, 24, 3, r.hp / 80, r.fx > 0 ? C.WHITE : C.BTC, C.BR1);
      else if (r.state === 'ours' && !r.link) text(g, 'NO NODE: HALF POWER', sx, sy - 40, C.OR3, 'c');
    }
    const F = this.farm;
    if (F && !F.dead) { const sx = Math.round(F.x - cx), sy = Math.round(F.y - cy); if (sx > -30 && sx < VW + 30 && sy > 0 && sy < VH + 50) { bar(g, sx - 26, sy - 56, 52, 4, F.hp / F.maxhp, C.RD2, C.RD0); text(g, 'STATE MINING FARM', sx, sy - 67, C.RD2, 'c'); } else this.arrow(g, F, cx, cy, C.RD2, 9); }
    // cyan arrow: nearest miner that needs a repair
    if (!F || G.phase === 'inter') { let b = null, bd = 1e9; for (const r of this.rigs) if (r.state !== 'ours') { const d = dist2(r.x, r.y, G.player.x, G.player.y); if (d < bd) { bd = d; b = r; } } if (b) this.arrow(g, b, cx, cy, C.CY, 6); }
    this.minimap(g, t, cx, cy);
    if (this.card && !G.buildHint) this.note(g);
  },
  arrow(g, o, cx, cy, col, s) {
    const sx = o.x - cx, sy = o.y - 14 - cy; if (sx > 0 && sy > 0 && sx < VW && sy < VH) return;
    const a = Math.atan2(sy - VH / 2, sx - VW / 2), dx = Math.cos(a), dy = Math.sin(a), rx = VW / 2 - 84, ry = VH / 2 - 58;
    const q = Math.min(Math.abs(rx / (dx || 1e-6)), Math.abs(ry / (dy || 1e-6))), x = VW / 2 + dx * q, y = Math.max(74, VH / 2 + 4 + dy * q);
    for (const [z, c] of [[s + 2, C.K], [s, col]]) { g.fillStyle = PAL[c]; tri(g, x + dx * z, y + dy * z, x - dx * z - dy * z * 0.8, y - dy * z + dx * z * 0.8, x - dx * z + dy * z * 0.8, y - dy * z - dx * z * 0.8); }
  },
  mapArt() { // the floor shrunk once per build
    if (this._mapFor === World.floor) return this._map;
    const [c, x] = mkCanvas(60, 60); x.imageSmoothingEnabled = true; x.drawImage(dayFloor(), 0, 0, 60, 60); this._map = c; this._mapFor = World.floor; return c;
  },
  minimap(g, t, cx, cy) {
    const X = 7, Y = 77, k = 60 / WORLD, blink = Math.floor(t * 4) % 2;
    HUD.frame(g, 5, 75, 64, 64, Deck.cyan); g.drawImage(this.mapArt(), X, Y);
    const dot = (o, s, c) => { g.fillStyle = PAL[c]; g.fillRect(Math.round(X + o.x * k - s / 2), Math.round(Y + o.y * k - s / 2), s, s); };
    for (const e of G.enemies) if (e.type !== 'farm') dot(e, 1, C.RD2);
    for (const r of this.rigs) dot(r, 3, r.state === 'ours' ? (r.hit < 1 && blink ? C.WHITE : C.BTC) : r.state === 'foe' ? C.RD : C.CY1);
    for (const n of G.nodes) { dot(n, 5, C.K); dot(n, 4, n.state === 'alive' ? (n.lastHit < 1 && blink ? C.RD2 : C.CY2) : n.state === 'dead' ? C.RD1 : C.SL4); }
    dot(World.shrine, 3, C.OR3); if (this.farm && !this.farm.dead) dot(this.farm, 5, blink ? C.RD2 : C.RD);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.strokeRect(Math.round(X + cx * k) + 0.5, Math.round(Y + cy * k) + 0.5, Math.round(VW * k), Math.round(VH * k));
    for (const d of this.drones) dot(d, 2, C.GR2);
    if (G.player.dead <= 0) dot(G.player, 3, C.WHITE);
  },
  nodePanel(g, t) {
    const D = Deck, cw = 46, w = cw * 5 + 6, x = Math.round(VW / 2 - w / 2), y = VH - 25, low = G.nodes.some(n => n.state === 'alive' && n.hp / n.maxHp < 0.3);
    HUD.frame(g, x, y, w, 21, low ? D.warn : D.orange);
    G.nodes.forEach((n, i) => {
      const nx = x + 6 + i * cw, on = n.state === 'alive', hurt = n.hp / n.maxHp < 0.3;
      D.type(g, n.main ? 'MAIN' : 'NODE' + (i + 1), nx, y + 6, 8.5, on ? D.orange : n.state === 'dead' ? D.warn : D.soft, 'left', 30);
      if (n.zone !== 'normal') text(g, n.zone === 'shelter' ? '+' : '!', nx + 35, y + 2, ZONES[n.zone].col);
      if (!on) { D.type(g, nodeCost(n) + ' SATS', nx, y + 15, 8, n.state === 'dead' ? D.warn : D.soft, 'left', 40); return; }
      bar(g, nx, y + 12, 38, 3, n.hp / n.maxHp, n.hitFx > 0 ? C.WHITE : hurt ? C.RD2 : C.BTC, C.BR1); bar(g, nx, y + 17, 38, 1, n.shield / n.maxShield, C.CY, C.CY0);
    });
    return y;
  },
  note(g) {
    const D = Deck, w = 236, rows = D.wrap(this.card.s, 9.5, w - 18), h = 16 + rows.length * 11, x = Math.round(VW / 2 - w / 2), y = VH - 43 - h;
    g.globalAlpha = Math.min(1, this.card.t * 2, (10 - this.card.t) * 4);
    HUD.frame(g, x, y, w, h, D.orange); D.type(g, 'BITCOIN NOTE', x + 9, y + 8, 8.5, D.orange, 'left', 120);
    rows.forEach((s, i) => D.type(g, s, x + 9, y + 19 + i * 11, 9.5, D.ink, 'left', w - 14)); g.globalAlpha = 1;
  },
};

// Thailand, wider: the classic khlong district in the middle, a ring road,
// rig pads and green outskirts around it.
LAYOUTS.hw_th = Object.assign({}, LAYOUTS.th, {
  zone(x, y) {
    const lane = (x >= -70 && x < -30) || (x >= 600 && x < 640);
    if (y >= 516 && y < 540 && x < 250) return lane ? 'bridge' : LAYOUTS.th.zone(x, y);
    for (const [rx, ry] of HW_MAPS.th.rigs) if (Math.abs(x - rx) < 27 && Math.abs(y - ry + 4) < 15) return 'rigpad';
    const z = LAYOUTS.th.zone(x, y); if (z) return z;
    if (y >= 168 && (lane || (y >= 740 && y < 780))) return 'lane';
    if (y > 168 && (x < -100 || x > 676 || y > 790 + fbm(x / 30, 3, 5) * 60) && fbm(x / 60, y / 60, 21) > 0.5) return 'grass';
  },
  floor(z, x, y, n, g) {
    if (z === 'bridge' && x < 150) x += 228;
    if (z === 'rigpad') return (md(x, 9) === 0 || md(y, 9) === 0) ? C.K : Pnt.rampAt([C.SL1, C.SL2, C.SL3, C.SL4], 0.4 + n * 0.4, x, y);
    if (z === 'grass') return Pnt.rampAt([C.K, C.GR0, C.GR0, C.GR1], 0.2 + n * 0.6 + (g - 0.5) * 0.45, x, y);
    if (z === 'lane') {
      const v = y < 740 || y >= 780, a = v ? md(x + 70, 670) : y - 740;
      if (a < 2 || a > 37) return C.SL4;
      if ((a === 19 || a === 20) && md(v ? y : x, 28) < 14) return C.OR1;
      return Pnt.rampAt([C.K, C.MID, C.SL1, C.SL2], 0.3 + n * 0.35 + (g - 0.5) * 0.2, x, y);
    }
    return LAYOUTS.th.floor(z, x, y, n, g);
  },
});

// The other three keep their classic district in the middle and get their own paths and outskirts.
function hwAway(id, lane, wild) {
  const B = LAYOUTS[id], M = HW_MAPS[id], S = M.shrine;
  LAYOUTS['hw_' + id] = Object.assign({}, B, {
    zone(x, y) {
      for (const [rx, ry] of M.rigs) if (Math.abs(x - rx) < 27 && Math.abs(y - ry + 4) < 15) return 'rigpad';
      const z = B.zone(x, y); if (z && z !== 'sand') return z;
      const e = ((x - S[0]) / 92) ** 2 + ((y - S[1]) / 40) ** 2; if (e < 1) return e < 0.88 ? 'court' : 'courtrim';
      if (y >= 168 && ((x >= -70 && x < -30) || (x >= 600 && x < 640) || (y >= 740 && y < 780))) return 'lane';
      if (z) return z;
      if (y > 168 && (x < -100 || x > 676 || y > 790 + fbm(x / 30, 3, 5) * 60) && fbm(x / 60, y / 60, 21) > 0.5) return 'wild';
    },
    floor(z, x, y, n, g) {
      if (z === 'rigpad') return (md(x, 9) === 0 || md(y, 9) === 0) ? C.K : Pnt.rampAt([C.SL1, C.SL2, C.SL3, C.SL4], 0.4 + n * 0.4, x, y);
      if (z === 'courtrim') return Pnt.rampAt([C.SL4, C.SL5, C.SL6], 0.3 + n * 0.5, x, y);
      if (z === 'court') return Pnt.rampAt([C.SL2, C.SL3, C.SL4, C.SL5], 0.4 + Math.sin(Math.hypot(x - S[0], (y - S[1]) * 2.2) * 0.8) * 0.2 + (g - 0.5) * 0.3, x, y); // raked rings
      if (z === 'wild') return Pnt.rampAt(wild, 0.2 + n * 0.6 + (g - 0.5) * 0.45, x, y);
      if (z === 'lane') { const v = y < 740 || y >= 780; return lane(v ? md(x + 70, 670) : y - 740, v ? y : x, n, g, x, y); }
      return B.floor(z, x, y, n, g);
    },
  });
}
// lane painters: a = across (0..39), b = along
hwAway('jp', (a, b, n, g, x, y) => a < 2 || a > 37 ? C.SL5 : (md(b, 14) === 0 || md(a + (md(b, 28) < 14 ? 0 : 9), 18) === 0) ? C.K : Pnt.rampAt([C.SL2, C.SL3, C.SL4], 0.3 + n * 0.5 + (g - 0.5) * 0.2, x, y), [C.K, C.GR0, C.GR0, C.GR1]); // flagstones, moss
hwAway('sv', (a, b, n, g, x, y) => a < 2 || a > 37 ? C.BR1 : md(b, 7) === 0 ? C.K : Pnt.rampAt([C.BR1, C.BR2, C.BR2, C.OR1], 0.3 + n * 0.4 + (g - 0.5) * 0.25, x, y), [C.K, C.GR0, C.GR1, C.GR1]); // boardwalk, jungle
hwAway('us', (a, b, n, g, x, y) => a < 2 || a > 37 ? C.SL5 : (a === 19 || a === 20) && md(b, 28) < 14 ? C.OR2 : Pnt.rampAt([C.K, C.MID, C.SL1, C.SL2], 0.3 + n * 0.35 + (g - 0.5) * 0.2, x, y), [C.SL2, C.SL3, C.SL4, C.SL5]); // avenues, snow drifts

// ---- art
function paintRig(st, f) { // open rack with three ASIC boxes and a cooling fan each
  const p = new Pnt(30, 34), dead = st === 'broken', body = st === 'foe' ? [C.RD0, C.RD1, C.SL2, C.SL3] : dead ? [C.MID, C.SL2, C.SL3, C.SL4] : [C.SL2, C.SL3, C.SL4, C.SL5];
  p.block(2, 3, 25, 4, 25, body, [C.K, C.MID, C.SL1, C.SL1]);
  for (let i = 0; i < 3; i++) {
    const y = 9 + i * 7, dx = dead && i === 1 ? 2 : 0;
    p.boxV(4 + dx, y, 21, 6, body, 0.95, 0.35);
    p.ell(9 + dx, y + 3, 2.6, 2.6, [C.K, C.MID, C.SL2], 0.2);
    if (!dead) { const v = (f + i) % 2; p.line(9 - (v ? 1 : 0), y + 3 - (v ? 1 : 0), 9 + (v ? 2 : 1), y + 3 + (v ? 1 : 0), C.SL6); }
    p.glow = !dead; for (let k = 0; k < 4; k++) if (!dead || k === i) p.set(14 + k * 2 + dx, y + 2, dead ? C.RD1 : st === 'foe' ? (hash2(k, i, f) > 0.4 ? C.RD2 : C.RD) : hash2(k, i, f) > 0.4 ? C.OR3 : C.BTC);
    if (!dead) p.rect(14, y + 4, 8, 1, st === 'foe' ? C.RD : C.CY); p.glow = false;
  }
  if (dead) { p.line(19, 4, 26, 13, C.K); p.line(20, 4, 23, 9, C.BR2); p.line(24, 30, 28, 32, C.OR1); p.line(2, 27, 6, 32, C.CY1); }
  p.rect(2, 31, 4, 1, C.K); p.rect(23, 31, 4, 1, C.K);
  return p.outline(C.K);
}
function paintFarm(f) { // windowless concrete block, exhaust stacks, a watching red eye
  const p = new Pnt(62, 60), wall = [C.K, C.MID, C.SL1, C.SL2, C.SL3];
  for (const x of [6, 46]) { p.boxH(x, 6, 9, 16, [C.MID, C.SL1, C.SL2, C.SL3]); p.rect(x - 1, 5, 11, 2, C.SL4); p.rect(x, 9, 9, 2, C.RD1); }
  p.block(2, 18, 57, 7, 33, [C.SL1, C.SL2, C.SL3, C.SL4], wall);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
    const x = 5 + i * 9, y = 41 + r * 8 - (r ? 1 : 0); p.rect(x, y, 7, 6, C.K);
    p.glow = true; p.rect(x + 1, y + 1, 2, 1, hash2(i, r, f) > 0.5 ? C.RD2 : C.RD1); p.rect(x + 4, y + 1, 2, 1, hash2(i, r, f + 3) > 0.5 ? C.OR2 : C.RD1); p.rect(x + 1, y + 4, 5, 1, C.RD1); p.glow = false;
  }
  p.ell(30, 32, 10, 6, [C.K, C.RD0, C.RD1], 0.3); p.glow = true; p.ell(30 + (f ? 1 : -1), 32, 5, 4, [C.RD, C.RD2, C.OR2], 0.4); p.rect(30 + (f ? 1 : -1), 31, 2, 3, C.WHITE); p.glow = false;
  p.line(30, 4, 30, 18, C.SL5); p.glow = true; p.rect(29, 2, 3, 3, f ? C.RD2 : C.RD1); p.glow = false;
  return p.outline(C.K);
}
function paintMech(f) { // yellow work drone: square hull, two rotors, a wrench arm and a green lamp
  const p = new Pnt(23, 18);
  for (const s of [-1, 1]) {
    const x = 11 + s * 8, w = [4, 3, 1, 3][(f + (s > 0 ? 1 : 0)) % 4];
    p.line(11 + s * 4, 7, x, 5, C.SL4); p.rect(x, 3, 1, 3, C.SL5); p.line(x - w, 2, x + w, 2, C.PALE);
  }
  p.boxV(6, 5, 11, 7, [C.OR1, C.BTC, C.OR2, C.OR3], 0.95, 0.3);
  for (let i = 0; i < 4; i++) p.rect(7 + i * 3, 10, 1, 1, C.K);
  p.rect(8, 7, 7, 2, C.K); p.glow = true; p.rect(9 + f % 3, 7, 2, 2, C.GR2); p.glow = false;
  p.rect(11, 12, 1, 3, C.SL5); p.rect(9, 14, 5, 1, C.SL6); p.rect(9, 15, 1, 2, C.SL6); p.rect(13, 15, 1, 2, C.SL6);
  return p.outline(C.K);
}
function bakeHashwar() {
  const rig = st => [0, 1].map(f => mkSpr(paintRig(st, f), 15, 32));
  ATLAS.hw = { rig: { broken: rig('broken'), ours: rig('ours'), foe: rig('foe') }, farm: [0, 1].map(f => mkSpr(paintFarm(f), 31, 58)), shrine: mkSpr(paintShrine(), 43, 128), mech: [0, 1, 2, 3].map(f => mkSpr(paintMech(f), 12, 9)) };
}
