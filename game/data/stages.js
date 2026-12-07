// Our own stage layouts (rule 2). Positions are px along the stage. A spawn appears when the screen's right
// edge reaches `at`, just off the screen on `side`, at depth `z` (0 = far edge of the street).
// `flag`: 0 always, 1 easy only, 2 normal and hard, 3 hard only. `group: "local"`: a local who fights the
// heroes by mistake and is never killed (owner's story). Locks stop the screen at `at` (its right edge) until
// everyone on it is beaten; `waves` come one after another. The last lock is the stage's final fight.
// `beast`: a beast (with `kind`: an enemy already riding it; without: a free one at `x`, standing still).
// `item`: food or a pot lying on the ground at `x`, put there when `at` scrolls into view.
// `runner`: a fleeing villager (a local running across the screen from `side`; can't be hit, never fights).
// `boss` / `extra`: takes one of the two extra slots (tuning stage.bossSlots) instead of a regular one; `boss`
// also brings the end fight's health bar and music, `extra` doesn't.
// Stage 1 art: game/art/stages/stage1-1..3.png (1760 px; the street starts 147 px down the picture).

// `terrain` (game/sim/terrain.js): floor-space pieces, x from-to and depth z from-to (0 = far edge), `skew` px
// sideways per px of depth. platforms have height `h` (0 = a bridge over a hole); holes are "pit" or "water";
// walls block. Drawn as plain blocks until a stage has art for them.
//
// Stage 0, "Terrain test" (play testing only, from Options "Start at stage"): a step, high ground, a bridge
// over water and a two-pit arena, in plain blocks. After it comes stage 1. Kept out of Object.keys(STAGES)
// (not a real stage: no map stop, not in the stage list); STAGES[0] still finds it.
export const TEST_STAGE = 0;

const TEST = {
  title: "Terrain test",
  test: true,
  length: 1760,
  street: { top: 147, depth: 72 },
  terrain: {
    platforms: [
      { x: [360, 520], z: [0, 72], h: 8 },              // a low step: walk straight up and down
      { x: [640, 840], z: [0, 40], h: 32 },             // high ground at the back: jump up, fight from it
      { x: [940, 1160], z: [26, 50], h: 0 },            // the bridge over the water
    ],
    holes: [
      { x: [960, 1140], z: [0, 72], kind: "water" },    // the river under the bridge
      { x: [1320, 1380], z: [52, 72], kind: "pit" },    // the two-pit arena: front corners
      { x: [1640, 1700], z: [52, 72], kind: "pit" },
    ],
    walls: [
      { x: [560, 600], z: [0, 18] },                    // a back-wall block making an alcove
    ],
  },
  spawns: [
    { at: 420, kind: "soldierA", side: "right", z: 30 },         // meets you on the step
    { at: 700, kind: "soldierA", side: "right", z: 60 },         // chases you up the high ground
    { at: 700, kind: "soldierB", side: "right", z: 20 },
    { at: 900, kind: "knight", side: "right", z: 38 },           // edge-aware: won't walk into the water
    { at: 1000, kind: "soldierA", side: "right", z: 38 },        // on the bridge: knock it in
  ],
  locks: [
    { at: 860 },
    // The two-pit arena: soldiers walk straight in if you hang low.
    { at: 1760, final: true, waves: [[
      { kind: "soldierA", side: "right", z: 64 },
      { kind: "soldierB", side: "left", z: 60 },
      { kind: "soldierA", variant: 1, side: "right", z: 24 },
    ]] },
  ],
};

export const STAGES = {
  1: {
    length: 1760,
    street: { top: 147, depth: 72 },
    art: ["stage1-1.png", "stage1-2.png", "stage1-3.png"],
    spawns: [
      // Market street: locals come at the strangers who arrived with the robots.
      { at: 330, kind: "soldierA", group: "local", side: "right", z: 20 },
      { at: 370, kind: "soldierB", group: "local", side: "right", z: 56 },
      { at: 520, kind: "soldierA", group: "local", side: "left", z: 40 },
      { at: 580, kind: "soldierB", group: "local", side: "right", z: 30, flag: 2 },
      // By the minibus the robots catch up: the locals see who the real trouble is, and some run for it.
      { at: 700, runner: true, kind: "soldierB", side: "right", z: 12 },
      { at: 700, runner: true, kind: "soldierA", side: "right", z: 66 },
      { at: 720, kind: "soldierA", side: "right", z: 30, robot: true },
      { at: 740, kind: "soldierB", side: "right", z: 58 },
      { at: 820, kind: "soldierB", side: "left", z: 20 },
      // Fuel stop.
      { at: 960, kind: "thrower", variant: 1, side: "right", z: 44 },
      { at: 1000, kind: "soldierA", side: "right", z: 64 },
      { at: 1010, runner: true, kind: "soldierA", side: "right", z: 20 },
      { at: 1060, kind: "soldierA", variant: 1, side: "left", z: 30, flag: 3 },
      { at: 1150, kind: "thrower", variant: 1, beast: "breathBeast", side: "right", z: 40 }, // the rider carries pots
      { at: 1200, kind: "soldierB", side: "right", z: 20 },
      { at: 1240, kind: "soldierA", side: "right", z: 50 },
      { at: 1300, kind: "soldierB", variant: 1, side: "left", z: 40, flag: 2 },
      // Edge of town.
      { at: 1520, runner: true, kind: "soldierB", side: "right", z: 16 },
      { at: 1520, runner: true, kind: "soldierA", side: "right", z: 62 },
      { at: 1420, beast: "tailBeast", x: 1380, z: 56 },
      { at: 1440, kind: "soldierA", variant: 1, side: "right", z: 30 },
      { at: 1480, kind: "soldierB", side: "right", z: 60 },
      { at: 1540, kind: "soldierB", side: "left", z: 36, flag: 2 },
    ],
    locks: [
      { at: 420 },
      { at: 660, waves: [[{ kind: "soldierB", group: "local", side: "left", z: 24 }, { kind: "soldierA", group: "local", side: "right", z: 52 }]] },
      { at: 900 },
      { at: 1120 },
      { at: 1360, waves: [[{ kind: "soldierA", side: "right", z: 24 }, { kind: "soldierB", side: "left", z: 56 }]] },
      { at: 1600 },
      // The football pitch: the big one and its crew.
      { at: 1760, final: true, waves: [[
        { kind: "giant", side: "right", z: 40, boss: true },
        { kind: "soldierA", variant: 1, side: "left", z: 20 },
        { kind: "soldierB", variant: 1, side: "left", z: 60 },
        { kind: "soldierA", side: "right", z: 64, flag: 2 },
      ]] },
    ],
  },
  2: {
    // Riverbank, waterfront market, ferry landing. Pacing from research (stages.md, stage 2): 8 locks,
    // 16 / 20 / 30 enemies on easy / normal / hard, mostly knights, a carrier on the sweep beast,
    // 3 pot carriers, 2 pieces of food lying about, hard-only waves at locks 4 and 6, the hulk at the end.
    length: 1760,
    street: { top: 147, depth: 72 },
    art: ["stage2-1.png", "stage2-2.png", "stage2-3.png"],
    spawns: [
      // Riverbank at dawn.
      { at: 330, kind: "knight", side: "right", z: 30 },
      { at: 360, kind: "soldierA", side: "left", z: 54 },
      { at: 470, kind: "thrower", side: "right", z: 40 },
      { at: 500, item: "meat", x: 590, z: 52 },
      { at: 540, kind: "soldierA", side: "left", z: 24 },
      // The waterfront market.
      { at: 640, runner: true, kind: "soldierB", side: "right", z: 14 },
      { at: 640, kind: "knight", side: "right", z: 34 },
      { at: 700, kind: "knight", variant: 1, side: "left", z: 58, flag: 2 },
      { at: 740, kind: "soldierB", side: "right", z: 20, flag: 2 },
      { at: 760, kind: "soldierB", side: "left", z: 50, flag: 3 },
      { at: 880, kind: "thrower", beast: "tailBeast", side: "right", z: 40 },
      { at: 940, kind: "knight", variant: 1, side: "right", z: 24, flag: 2 },
      { at: 960, kind: "knight", side: "left", z: 60 },
      { at: 1060, kind: "knight", variant: 1, side: "right", z: 44, flag: 3 },
      { at: 1100, kind: "thrower", side: "right", z: 30 },
      { at: 1140, kind: "soldierB", side: "right", z: 60, flag: 3 },
      { at: 1150, item: "bread", x: 1180, z: 30 },
      // The ferry landing: knights come off the boat, and people get out of the way.
      { at: 1700, runner: true, kind: "soldierA", side: "right", z: 12 },
      { at: 1700, runner: true, kind: "soldierB", side: "right", z: 66 },
      { at: 1260, kind: "knight", variant: 1, side: "right", z: 40 },
      { at: 1300, kind: "knight", variant: 2, side: "right", z: 20, flag: 2 },
      { at: 1460, kind: "knight", variant: 1, side: "right", z: 60 },
      { at: 1500, kind: "knight", variant: 2, side: "left", z: 30 },
      { at: 1540, kind: "knight", variant: 2, side: "right", z: 50 },
      { at: 1560, kind: "soldierB", side: "right", z: 24, flag: 3 },
      { at: 1580, kind: "knight", variant: 1, side: "left", z: 56 },
    ],
    locks: [
      { at: 400 },
      { at: 560 },
      { at: 820 },
      { at: 1000, waves: [[
        { kind: "knight", variant: 1, side: "right", z: 24, flag: 3 },
        { kind: "knight", variant: 1, side: "left", z: 44, flag: 3 },
        { kind: "knight", variant: 1, side: "right", z: 64, flag: 3 },
      ]] },
      { at: 1200 },
      { at: 1420, waves: [[
        { kind: "knight", variant: 2, side: "right", z: 30, flag: 3 },
        { kind: "knight", variant: 2, side: "left", z: 58, flag: 3 },
      ]] },
      { at: 1600 },
      // The ferry landing: the hulk and its knights.
      { at: 1760, final: true, waves: [[
        { kind: "hulk", side: "right", z: 40, boss: true },
        { kind: "knight", variant: 2, side: "left", z: 20 },
        { kind: "knight", variant: 2, side: "left", z: 60 },
        { kind: "knight", variant: 2, side: "right", z: 64, flag: 3 },
      ]] },
    ],
  },
  3: {
    // Across the river on the ferry, over the docks and into a fishing village. Pacing from research
    // (stages.md, stage 3): 8 locks with no waves until the last, 18 / 21 / 23 enemies on easy / normal / hard,
    // soldiers getting tougher (variants 1, 3, 5), 2 pot carriers, two giants mid-stage that wait for a free
    // slot, and 3-4 tall soldiers together at the end (no hulk, no giant).
    // Art (art, 2026-12-04): 0-613 ferry deck, 614-1186 docks (plank ramp down to sand about 900-1000),
    // 1187-1820 the village on sand; the end fight under the big tree (about 1500-1650).
    length: 1821,
    street: { top: 147, depth: 72 },
    art: ["stage3-1.png", "stage3-2.png", "stage3-3.png"],
    spawns: [
      // On the ferry: they were already aboard, some come up from the stern.
      { at: 380, kind: "soldierA", variant: 1, side: "right", z: 24, flag: 2 },
      { at: 420, kind: "soldierA", variant: 1, side: "right", z: 52 },
      { at: 460, kind: "soldierA", variant: 1, side: "left", z: 36 },
      { at: 500, kind: "soldierB", variant: 1, side: "right", z: 60, flag: 2 },
      // Off the boat onto the docks.
      { at: 620, kind: "soldierA", variant: 3, side: "right", z: 30 },
      { at: 660, kind: "soldierB", variant: 3, side: "right", z: 56 },
      { at: 680, kind: "soldierB", variant: 3, side: "left", z: 44, flag: 3 },
      // Down the plank ramp: pot carriers.
      { at: 800, kind: "thrower", variant: 1, side: "right", z: 40 },
      { at: 860, kind: "thrower", variant: 1, side: "right", z: 24 },
      // On the sand: two giants, in the extra slots alongside whoever is about.
      { at: 990, kind: "giant", side: "right", z: 30, extra: true },
      { at: 1000, kind: "giant", side: "right", z: 58, extra: true },
      { at: 1090, kind: "soldierA", variant: 5, side: "right", z: 28 },
      { at: 1100, kind: "soldierA", variant: 5, side: "left", z: 54 },
      // Into the village.
      { at: 1200, kind: "soldierA", variant: 5, side: "right", z: 40 },
      { at: 1240, kind: "soldierB", variant: 5, side: "right", z: 20 },
      { at: 1250, kind: "soldierB", variant: 5, side: "left", z: 60, flag: 3 },
      { at: 1380, kind: "soldierA", variant: 5, side: "right", z: 32 },
      { at: 1460, kind: "soldierB", variant: 5, side: "right", z: 56 },
      { at: 1520, kind: "soldierB", variant: 5, side: "left", z: 24 },
    ],
    locks: [
      { at: 560 },
      { at: 700 },
      { at: 900 },
      { at: 1040 },
      { at: 1120 },
      { at: 1280 },
      { at: 1560 },
      // Under the big tree: the tall ones, all together.
      { at: 1821, final: true, waves: [[
        { kind: "tallSoldier", variant: 2, side: "right", z: 24, flag: 2 },
        { kind: "tallSoldier", variant: 2, side: "right", z: 56 },
        { kind: "tallSoldier", variant: 2, side: "left", z: 36 },
        { kind: "tallSoldier", variant: 2, side: "left", z: 64 },
      ]] },
    ],
  },
};

Object.defineProperty(STAGES, TEST_STAGE, { value: TEST, enumerable: false });
