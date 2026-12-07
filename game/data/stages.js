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
// Stages 1-3 were re-laid for the new setting (owner, 2026-12-06) and have no art yet: they show plain terrain
// blocks. The old setting's pictures (game/art/stages/stage1-3) are no longer used; art redraws after play testing.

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
    title: "Paradise Valley, Detroit",
    // Paradise Valley, Detroit (docs/LEVELS.md). Pacing from research (stages.md, stage 1): 7 locks, only the
    // last with the boss wave; the locals (owner's story) add a wave at lock 2. Sections (px along the stage,
    // joins for art): 0-330 the portal in the park (flat; join on the park's low hedge), 330-640 the jazz block
    // (raised back sidewalk up a step; join on a plain brick wall), 640-960 under the people-mover (flat; join
    // under the plain track span), 960-1300 the sunken path (drop into the old rail cut, stairs back up at the
    // far end; join on the cut's plain concrete wall), 1300-1560 the overpass (open front edge: a kill drop;
    // join on open sky), 1560-1760 the robots' pizza restaurant car park (final fight).
    length: 1760,
    street: { top: 147, depth: 72 },
    terrain: {
      platforms: [
        { x: [400, 640], z: [0, 20], h: 8 },              // the jazz block's raised sidewalk: walk up
        { x: [980, 1300], z: [0, 72], h: -24 },           // the old rail cut: drop in at 980, harmless
        { x: [1236, 1256], z: [0, 26], h: -16 },          // stairs back up to the street, at the back
        { x: [1256, 1276], z: [0, 26], h: -8 },
        { x: [1276, 1300], z: [0, 26], h: 0 },
      ],
      holes: [
        { x: [1320, 1540], z: [58, 72], kind: "pit" },    // the overpass's open front edge
      ],
    },
    spawns: [
      // The park: locals come at the strangers who came out of the portal with the robots.
      { at: 330, kind: "soldierA", group: "local", side: "right", z: 30 },
      { at: 370, kind: "soldierB", group: "local", side: "right", z: 56 },
      { at: 520, kind: "soldierA", group: "local", side: "left", z: 40 },
      { at: 580, kind: "soldierB", group: "local", side: "right", z: 30, flag: 2 },
      // Under the people-mover the robots catch up, and some people run for it.
      { at: 700, runner: true, kind: "soldierB", side: "right", z: 12 },
      { at: 700, runner: true, kind: "soldierA", side: "right", z: 66 },
      { at: 720, kind: "soldierA", side: "right", z: 30, robot: true },
      { at: 740, kind: "soldierB", side: "right", z: 58 },
      { at: 820, kind: "soldierB", side: "left", z: 20 },
      // Down in the rail cut.
      { at: 960, kind: "thrower", variant: 1, side: "right", z: 44 },
      { at: 1000, kind: "soldierA", side: "right", z: 64 },
      { at: 1010, runner: true, kind: "soldierA", side: "right", z: 20 },
      { at: 1060, kind: "soldierA", variant: 1, side: "left", z: 30, flag: 3 },
      { at: 1150, kind: "thrower", variant: 1, beast: "breathBeast", side: "right", z: 40 }, // the rider carries pots
      { at: 1200, kind: "soldierB", side: "right", z: 20 },
      { at: 1240, kind: "soldierA", side: "right", z: 50 },
      { at: 1300, kind: "soldierB", variant: 1, side: "left", z: 40, flag: 2 },
      // The overpass.
      { at: 1520, runner: true, kind: "soldierB", side: "right", z: 16 },
      { at: 1520, runner: true, kind: "soldierA", side: "right", z: 46 },
      { at: 1420, beast: "tailBeast", x: 1440, z: 36 },
      { at: 1440, kind: "soldierA", variant: 1, side: "right", z: 30 },
      { at: 1480, kind: "soldierB", side: "right", z: 50 },
      { at: 1540, kind: "soldierB", side: "left", z: 36, flag: 2 },
    ],
    locks: [
      { at: 420 },
      { at: 660, waves: [[{ kind: "soldierB", group: "local", side: "left", z: 24 }, { kind: "soldierA", group: "local", side: "right", z: 52 }]] },
      { at: 900 },
      { at: 1200 },                                       // in the rail cut
      { at: 1380, waves: [[{ kind: "soldierA", side: "right", z: 24 }, { kind: "soldierB", side: "left", z: 56 }]] },
      { at: 1560 },                                       // on the overpass, the open edge in front
      // The pizza restaurant's car park: the big one and its crew.
      { at: 1760, final: true, waves: [[
        { kind: "giant", side: "right", z: 40, boss: true },
        { kind: "soldierA", variant: 1, side: "left", z: 20 },
        { kind: "soldierB", variant: 1, side: "left", z: 60 },
        { kind: "soldierA", side: "right", z: 64, flag: 2 },
      ]] },
    ],
  },
  2: {
    title: "Eatonville, Florida",
    // Eatonville, Florida (docs/LEVELS.md). Pacing from research (stages.md, stage 2): 8 locks, 16 / 20 / 30
    // enemies on easy / normal / hard, mostly knights, a carrier on the sweep beast, 3 pot carriers, 2 pieces of
    // food lying about, hard-only waves at locks 4 and 6, the hulk at the end. Mostly flat; water is the danger.
    // Sections (joins for art): 0-380 the portal on the boulevard (flat; join on an oak's trunk and open sky),
    // 380-760 church row (church front steps; join on a plain picket fence), 760-1160 the lakeshore boardwalk
    // (water along the front; join on open water), 1160-1560 the interstate embankment (a bank up to the service
    // road at the back: high ground; join on the plain concrete sound wall), 1560-1760 the robots' pizza
    // restaurant, a strip-mall lot (final fight).
    length: 1760,
    street: { top: 147, depth: 72 },
    terrain: {
      platforms: [
        { x: [460, 560], z: [0, 22], h: 8 },              // the church's front steps
        { x: [1200, 1540], z: [0, 26], h: 24 },           // the service road up the embankment
      ],
      holes: [
        { x: [780, 1140], z: [58, 72], kind: "water" },   // the lake along the boardwalk's front edge
      ],
    },
    spawns: [
      // The boulevard.
      { at: 330, kind: "knight", side: "right", z: 30 },
      { at: 360, kind: "soldierA", side: "left", z: 54 },
      { at: 470, kind: "thrower", side: "right", z: 40 },
      { at: 500, item: "meat", x: 590, z: 52 },
      { at: 540, kind: "soldierA", side: "left", z: 24 },
      // Church row.
      { at: 640, runner: true, kind: "soldierB", side: "right", z: 14 },
      { at: 640, kind: "knight", side: "right", z: 34 },
      { at: 700, kind: "knight", variant: 1, side: "left", z: 52, flag: 2 },
      { at: 740, kind: "soldierB", side: "right", z: 20, flag: 2 },
      { at: 760, kind: "soldierB", side: "left", z: 50, flag: 3 },
      // The lakeshore.
      { at: 880, kind: "thrower", beast: "tailBeast", side: "right", z: 40 },
      { at: 940, kind: "knight", variant: 1, side: "right", z: 24, flag: 2 },
      { at: 960, kind: "knight", side: "left", z: 48 },
      { at: 1060, kind: "knight", variant: 1, side: "right", z: 44, flag: 3 },
      { at: 1100, kind: "thrower", side: "right", z: 30 },
      { at: 1140, kind: "soldierB", side: "right", z: 52, flag: 3 },
      { at: 1150, item: "bread", x: 1180, z: 30 },
      // The embankment, then the strip mall: knights come down off the service road, and people run.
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
        { kind: "knight", variant: 1, side: "right", z: 50, flag: 3 },
      ]] },
      { at: 1200 },
      { at: 1420, waves: [[
        { kind: "knight", variant: 2, side: "right", z: 30, flag: 3 },
        { kind: "knight", variant: 2, side: "left", z: 58, flag: 3 },
      ]] },
      { at: 1600 },
      // The strip-mall lot: the hulk and its knights.
      { at: 1760, final: true, waves: [[
        { kind: "hulk", side: "right", z: 40, boss: true },
        { kind: "knight", variant: 2, side: "left", z: 20 },
        { kind: "knight", variant: 2, side: "left", z: 60 },
        { kind: "knight", variant: 2, side: "right", z: 64, flag: 3 },
      ]] },
    ],
  },
  3: {
    title: "Harlem, New York",
    // Harlem, New York (docs/LEVELS.md): the most vertical stage. Pacing from research (stages.md, stage 3):
    // 8 locks with no waves until the last, 18 / 21 / 23 enemies on easy / normal / hard, soldiers getting
    // tougher (variants 1, 3, 5), 2 pot carriers, two giants mid-stage in the extra slots, and 3-4 tall soldiers
    // together at the end (no hulk, no giant). Sections (joins for art): 0-420 the portal on the main street
    // (flat; join on a plain shuttered front), 420-820 brownstone row (stoops up to high ground; join on a plain
    // brownstone wall), 820-1180 roadworks (two open trenches at the front corners: the two-pit arena; join on
    // a plain plywood construction fence), 1180-1620 under the viaduct (stairs up to the elevated platform,
    // high ground, a long drop off its front edge; join on the plain steel girder), 1620-1821 the robots'
    // pizza restaurant (final fight).
    length: 1821,
    street: { top: 147, depth: 72 },
    terrain: {
      platforms: [
        // Three stoops at the back: step, step, top.
        ...[470, 600, 730].flatMap((x) => [
          { x: [x, x + 52], z: [18, 26], h: 8 },
          { x: [x, x + 52], z: [10, 18], h: 16 },
          { x: [x, x + 52], z: [0, 10], h: 24 },
        ]),
        // Stairs up to the elevated platform, then the platform.
        { x: [1210, 1222], z: [0, 30], h: 8 },
        { x: [1222, 1234], z: [0, 30], h: 16 },
        { x: [1234, 1246], z: [0, 30], h: 24 },
        { x: [1246, 1258], z: [0, 30], h: 32 },
        { x: [1258, 1580], z: [0, 30], h: 40 },
      ],
      holes: [
        { x: [860, 920], z: [52, 72], kind: "pit" },      // the roadworks trenches
        { x: [1100, 1160], z: [52, 72], kind: "pit" },
      ],
    },
    spawns: [
      // The main street.
      { at: 380, kind: "soldierA", variant: 1, side: "right", z: 34, flag: 2 },
      { at: 420, kind: "soldierA", variant: 1, side: "right", z: 52 },
      { at: 460, kind: "soldierA", variant: 1, side: "left", z: 36 },
      { at: 500, kind: "soldierB", variant: 1, side: "right", z: 60, flag: 2 },
      // Brownstone row.
      { at: 620, kind: "soldierA", variant: 3, side: "right", z: 30 },
      { at: 660, kind: "soldierB", variant: 3, side: "right", z: 56 },
      { at: 680, kind: "soldierB", variant: 3, side: "left", z: 44, flag: 3 },
      { at: 800, kind: "thrower", variant: 1, side: "right", z: 40 },
      { at: 860, kind: "thrower", variant: 1, side: "right", z: 34 },
      // The roadworks: two giants, in the extra slots alongside whoever is about.
      { at: 990, kind: "giant", side: "right", z: 30, extra: true },
      { at: 1000, kind: "giant", side: "right", z: 46, extra: true },
      { at: 1090, kind: "soldierA", variant: 5, side: "right", z: 28 },
      { at: 1100, kind: "soldierA", variant: 5, side: "left", z: 44 },
      // Under the viaduct.
      { at: 1200, kind: "soldierA", variant: 5, side: "right", z: 40 },
      { at: 1240, kind: "soldierB", variant: 5, side: "right", z: 20 },
      { at: 1250, kind: "soldierB", variant: 5, side: "left", z: 60, flag: 3 },
      { at: 1380, kind: "soldierA", variant: 5, side: "right", z: 32 },
      { at: 1460, kind: "soldierB", variant: 5, side: "right", z: 56 },
      { at: 1520, kind: "soldierB", variant: 5, side: "left", z: 24 },
    ],
    locks: [
      { at: 560 },
      { at: 760 },                                        // brownstone row: fight from the stoops
      { at: 960 },
      { at: 1180 },                                       // the two-pit arena: hang low and they walk in
      { at: 1300 },
      { at: 1460 },                                       // up on the elevated platform
      { at: 1640 },
      // The pizza restaurant: the tall ones, all together.
      { at: 1821, final: true, waves: [[
        { kind: "tallSoldier", variant: 2, side: "right", z: 24, flag: 2 },
        { kind: "tallSoldier", variant: 2, side: "right", z: 56 },
        { kind: "tallSoldier", variant: 2, side: "left", z: 36 },
        { kind: "tallSoldier", variant: 2, side: "left", z: 64 },
      ]] },
    ],
  },
  4: {
    // Prince George's County, Maryland (docs/LEVELS.md). Pacing from research (stages.md, stage 4): 8 locks,
    // 21 / 21 / 26 enemies on easy / normal / hard, knights from the screen edge early, 4 pieces of food, a pot
    // carrier on a tail beast, tall soldiers, hard-only waves at locks 5 and 7, two giants at the end.
    // Positions: locks at the original's camera stops + 320 (ours count the screen's right edge).
    // Sections (joins for art): 0-560 the portal at the harbour (brick promenade; a broken railing at the
    // front-left is the early gap into the water; join on open water), 560-960 the observation wheel plaza (flat;
    // food up on a raised planter wall at the back; join on the plain planter wall), 960-1440 the shopping street
    // (a garage ramp climbs at the back to its first deck: high ground; join on the garage's plain concrete side),
    // 1440-1860 the train platform (steps up; the platform edge drops to the tracks, a pit; join on the plain
    // platform canopy), 1860-2048 the robots' pizza restaurant on a townhouse-row corner (final fight).
    title: "Prince George's County, Maryland",
    length: 2048,
    street: { top: 147, depth: 72 },
    terrain: {
      platforms: [
        { x: [620, 760], z: [0, 14], h: 24 },             // the planter wall (food on top)
        { x: [1100, 1130], z: [0, 24], h: 8 },            // the garage ramp
        { x: [1130, 1160], z: [0, 24], h: 16 },
        { x: [1160, 1400], z: [0, 24], h: 24 },           // the garage's first deck
        { x: [1480, 1496], z: [0, 44], h: 8 },            // steps up to the train platform
        { x: [1496, 1512], z: [0, 44], h: 16 },
        { x: [1512, 1840], z: [0, 44], h: 24 },           // the platform
      ],
      holes: [
        { x: [300, 380], z: [54, 72], kind: "water" },    // the broken railing at the harbour
        { x: [1512, 1840], z: [44, 72], kind: "pit" },    // the tracks below the platform edge
      ],
    },
    spawns: [
      // The harbour.
      { at: 320, kind: "knight", variant: 1, side: "right", z: 30 },
      { at: 320, item: "meat", x: 200, z: 40 },
      // The wheel plaza.
      { at: 560, kind: "knight", variant: 1, side: "right", z: 24 },
      { at: 608, kind: "knight", variant: 1, side: "left", z: 50 },
      { at: 608, item: "bread", x: 690, z: 6 },          // up on the planter wall
      { at: 744, kind: "knight", variant: 1, side: "right", z: 34 },
      { at: 760, kind: "knight", variant: 1, side: "left", z: 56 },
      { at: 792, kind: "knight", variant: 1, side: "right", z: 20 },
      { at: 800, item: "meat", x: 860, z: 40 },
      { at: 800, item: "bread", x: 880, z: 56 },
      { at: 896, kind: "knight", variant: 1, side: "right", z: 46 },
      // The shopping street.
      { at: 1120, kind: "tallSoldier", variant: 2, side: "right", z: 30 },
      { at: 1120, kind: "soldierB", variant: 5, side: "left", z: 56, flag: 3 },
      { at: 1232, kind: "soldierA", variant: 5, side: "right", z: 20 },
      { at: 1232, kind: "soldierA", variant: 5, side: "right", z: 52 },
      { at: 1376, kind: "tallSoldier", variant: 2, side: "right", z: 40 },
      { at: 1408, kind: "tallSoldier", variant: 2, side: "left", z: 60 },
      // The train platform.
      { at: 1648, kind: "thrower", beast: "tailBeast", side: "right", z: 30 },
      { at: 1648, kind: "tallSoldier", variant: 1, side: "right", z: 16 },
      { at: 1728, kind: "tallSoldier", variant: 1, side: "right", z: 20 },
      { at: 1856, kind: "tallSoldier", variant: 1, side: "right", z: 30 },
      { at: 1856, kind: "tallSoldier", variant: 1, side: "left", z: 36 },
      // The townhouse corner.
      { at: 1952, kind: "tallSoldier", variant: 1, side: "right", z: 24 },
      { at: 1952, kind: "tallSoldier", variant: 1, side: "right", z: 56 },
    ],
    locks: [
      { at: 544 },
      { at: 736 },
      { at: 976 },
      { at: 1248 },
      { at: 1472, waves: [[
        { kind: "tallSoldier", variant: 2, side: "right", z: 30, flag: 3 },
        { kind: "tallSoldier", variant: 2, side: "left", z: 56, flag: 3 },
      ]] },
      { at: 1712 },                                       // on the train platform
      { at: 1888, waves: [[
        { kind: "soldierB", variant: 5, side: "right", z: 24, flag: 3 },
        { kind: "soldierA", variant: 5, side: "left", z: 36, flag: 3 },
      ]] },
      // The pizza restaurant: two giants walk in.
      { at: 2048, final: true, waves: [[
        { kind: "giant", variant: 1, side: "right", z: 30, boss: true },
        { kind: "giant", variant: 1, side: "right", z: 56, extra: true },
      ]] },
    ],
  },
  5: {
    // Randallstown, Maryland (docs/LEVELS.md). Pacing from research (stages.md, stage 5): 8 locks, 21 / 26 / 28
    // enemies, three beast riders (a tail beast; sweep beasts), 4 pot carriers, two giants mid-stage, and at the
    // end two hulks (easy: one hulk and 3 soldiers). Locks at the original's camera stops + 320.
    // Sections (joins for art): 0-560 the portal on the commercial road (strip malls, a bus shelter; flat; join
    // on a plain stretch of car-park railing), 560-900 the park (flat; join on open sky over the trees), 900-1180
    // the reservoir shore (water along the front; join on open water), 1180-1520 the dam road (narrow, a sheer
    // drop off the near side; join on the dam's plain parapet), 1520-1728 the robots' pizza restaurant at a
    // shopping centre (final fight).
    title: "Randallstown, Maryland",
    length: 1728,
    street: { top: 147, depth: 72 },
    terrain: {
      holes: [
        { x: [920, 1180], z: [56, 72], kind: "water" },   // the reservoir along the shore
        { x: [1200, 1500], z: [40, 72], kind: "pit" },    // off the near side of the dam road
      ],
    },
    spawns: [
      // The commercial road.
      { at: 528, kind: "tallSoldier", variant: 2, side: "right", z: 24 },
      { at: 528, kind: "tallSoldier", variant: 2, side: "right", z: 44, flag: 3 },
      { at: 528, kind: "tallSoldier", variant: 2, side: "left", z: 36 },
      // The park.
      { at: 592, kind: "soldierB", variant: 3, side: "right", z: 30, flag: 2 },
      { at: 656, kind: "soldierB", variant: 3, side: "left", z: 50, flag: 2 },
      { at: 656, kind: "soldierA", variant: 3, beast: "tailBeast", side: "right", z: 40 },
      { at: 736, kind: "thrower", variant: 2, beast: "sweepBeast", side: "right", z: 24 },
      { at: 736, kind: "soldierA", variant: 3, beast: "sweepBeast", side: "right", z: 50 },
      { at: 736, kind: "soldierB", variant: 3, side: "left", z: 36 },
      { at: 736, kind: "soldierB", variant: 3, side: "left", z: 60 },
      { at: 864, kind: "soldierA", variant: 3, side: "right", z: 30 },
      { at: 928, kind: "soldierB", variant: 3, side: "right", z: 50 },
      // The reservoir shore.
      { at: 944, kind: "thrower", side: "right", z: 36 },
      { at: 1088, kind: "thrower", beast: "sweepBeast", side: "right", z: 30 },
      { at: 1120, kind: "thrower", side: "left", z: 44 },
      // The dam road.
      { at: 1216, kind: "soldierA", variant: 2, side: "right", z: 24 },
      { at: 1256, kind: "soldierB", variant: 2, side: "right", z: 30, flag: 2 },
      { at: 1344, kind: "giant", variant: 1, side: "right", z: 16, extra: true },
      { at: 1344, kind: "giant", variant: 1, side: "right", z: 32, extra: true },
      { at: 1408, kind: "soldierA", variant: 2, side: "right", z: 20 },
      { at: 1472, kind: "soldierA", variant: 2, side: "right", z: 30, flag: 2 },
      { at: 1472, kind: "soldierA", variant: 2, side: "left", z: 50 },
      // The shopping centre.
      { at: 1648, kind: "soldierA", variant: 4, side: "right", z: 30, flag: 2 },
      { at: 1648, kind: "soldierB", variant: 4, side: "right", z: 50, flag: 2 },
      { at: 1648, kind: "soldierB", variant: 4, side: "left", z: 20, flag: 2 },
      { at: 1696, kind: "soldierB", variant: 4, side: "right", z: 60, flag: 3 },
    ],
    locks: [
      { at: 544 },
      { at: 656 },
      { at: 768 },
      { at: 928 },
      { at: 1152 },                                       // on the reservoir shore
      { at: 1376 },                                       // on the dam road: stay low, they walk off
      { at: 1504 },
      // The shopping centre: two hulks (easy: one, and three soldiers).
      { at: 1728, final: true, waves: [[
        { kind: "hulk", variant: 3, side: "right", z: 30, boss: true, flag: 2 },
        { kind: "hulk", variant: 3, side: "left", z: 56, extra: true, flag: 2 },
        { kind: "hulk", variant: 2, side: "right", z: 40, boss: true, flag: 1 },
        { kind: "soldierA", variant: 2, side: "left", z: 20, flag: 1 },
        { kind: "soldierB", variant: 2, side: "left", z: 60, flag: 1 },
        { kind: "soldierB", variant: 2, side: "right", z: 64, flag: 1 },
      ]] },
    ],
  },
  6: {
    // Olympia Fields, Illinois (docs/LEVELS.md). Pacing from research (stages.md, stage 6; not played on easy):
    // 8 locks, 31 / 36 enemies on normal / hard, 6 pot carriers, giants at locks 2 and 3, knights, and 3 tall
    // soldiers with the hulk at the end. Locks at the original's camera stops + 320.
    // Sections (joins for art): 0-600 the portal at the station (the raised commuter platform, high ground,
    // stairs down to the street; join on the plain embankment wall), 600-1000 village lawns (flat; join on open
    // lawn and sky), 1000-1400 the creek (down a bank into the forest preserve, the creek at the bottom-right
    // corner is the gap; join on plain woods), 1400-1860 the golf course (a fairway, then the clubhouse
    // terrace steps: a cramped fight; join on the terrace's plain stone balustrade), 1860-2080 the robots'
    // pizza restaurant in the village shops (final fight).
    title: "Olympia Fields, Illinois",
    length: 2080,
    street: { top: 147, depth: 72 },
    terrain: {
      platforms: [
        { x: [0, 360], z: [0, 30], h: 32 },               // the station platform
        { x: [360, 372], z: [0, 30], h: 24 },             // its stairs down
        { x: [372, 384], z: [0, 30], h: 16 },
        { x: [384, 396], z: [0, 30], h: 8 },
        { x: [1040, 1400], z: [0, 72], h: -16 },          // down the bank into the preserve
        { x: [1380, 1400], z: [0, 24], h: -8 },           // a step back up at the far end
        { x: [1680, 1700], z: [0, 36], h: 8 },            // the clubhouse terrace steps
        { x: [1700, 1720], z: [0, 36], h: 16 },
        { x: [1720, 1860], z: [0, 36], h: 24 },           // the terrace
      ],
      holes: [
        { x: [1300, 1390], z: [50, 72], kind: "water" },  // the creek, bottom-right corner
      ],
    },
    spawns: [
      // The station.
      { at: 544, kind: "thrower", variant: 2, side: "right", z: 30, flag: 2 },
      { at: 544, kind: "thrower", variant: 2, side: "left", z: 50, flag: 2 },
      { at: 560, kind: "thrower", variant: 2, side: "right", z: 60, flag: 2 },
      { at: 640, kind: "soldierA", variant: 3, side: "right", z: 24, flag: 2 },
      { at: 640, kind: "soldierA", variant: 3, side: "right", z: 44, flag: 3 },
      { at: 640, kind: "soldierB", variant: 3, side: "left", z: 56, flag: 2 },
      { at: 656, kind: "tallSoldier", side: "right", z: 36, flag: 2 },
      // Village lawns.
      { at: 800, kind: "soldierB", variant: 5, side: "right", z: 24, flag: 2 },
      { at: 800, kind: "soldierB", variant: 5, side: "left", z: 56, flag: 2 },
      { at: 896, kind: "soldierA", variant: 5, side: "right", z: 40, flag: 3 },
      { at: 928, kind: "tallSoldier", variant: 2, side: "right", z: 30, flag: 2 },
      { at: 928, kind: "tallSoldier", variant: 2, side: "left", z: 60, flag: 2 },
      // The creek.
      { at: 1120, kind: "knight", variant: 1, side: "right", z: 30, flag: 3 },
      { at: 1120, kind: "knight", variant: 1, side: "right", z: 46, flag: 2 },
      { at: 1184, kind: "knight", variant: 1, side: "left", z: 40, flag: 2 },
      { at: 1312, kind: "knight", variant: 1, side: "right", z: 20, flag: 2 },
      { at: 1392, kind: "thrower", side: "right", z: 30, flag: 2 },
      // The golf course.
      { at: 1472, kind: "thrower", side: "right", z: 44, flag: 2 },
      { at: 1472, kind: "thrower", side: "left", z: 20, flag: 2 },
      { at: 1536, kind: "knight", variant: 2, side: "right", z: 24 },
      { at: 1536, kind: "knight", variant: 2, side: "right", z: 44 },
      { at: 1536, kind: "knight", variant: 2, side: "left", z: 60 },
      { at: 1760, kind: "tallSoldier", variant: 1, side: "right", z: 20, flag: 3 },
      { at: 1760, kind: "soldierA", variant: 4, side: "right", z: 50, flag: 2 },
      { at: 1760, kind: "soldierB", variant: 4, side: "left", z: 40, flag: 2 },
      // The village shops.
      { at: 1984, kind: "soldierA", variant: 4, side: "right", z: 30, flag: 2 },
      { at: 1984, kind: "soldierB", variant: 4, side: "right", z: 50, flag: 2 },
      { at: 1984, kind: "soldierB", variant: 4, side: "left", z: 20, flag: 2 },
    ],
    locks: [
      { at: 592 },
      { at: 656, waves: [[
        { kind: "giant", variant: 2, side: "right", z: 30, extra: true, flag: 3 },
        { kind: "giant", variant: 2, side: "right", z: 56, extra: true, flag: 2 },
      ]] },
      { at: 1024, waves: [[
        { kind: "giant", variant: 2, side: "right", z: 30, extra: true, flag: 2 },
        { kind: "giant", variant: 2, side: "left", z: 56, extra: true, flag: 2 },
      ]] },
      { at: 1376 },                                       // in the preserve, by the creek
      { at: 1472 },
      { at: 1632 },
      { at: 1792 },                                       // the clubhouse terrace steps
      // The village shops: three tall soldiers and the hulk.
      { at: 2080, final: true, waves: [[
        { kind: "tallSoldier", variant: 1, side: "right", z: 24, flag: 2 },
        { kind: "tallSoldier", variant: 1, side: "left", z: 40, flag: 2 },
        { kind: "tallSoldier", variant: 1, side: "right", z: 60, flag: 2 },
        { kind: "hulk", variant: 4, side: "right", z: 40, boss: true, flag: 2 },
      ]] },
    ],
  },
  7: {
    // Barrett, Texas (docs/LEVELS.md): like the original's final stage, one short flat arena (480 px, one lock)
    // and the overlord alone, with the knights it summons (research: stages.md, bosses.md). The walk up to the
    // robots' biggest pizza restaurant, their headquarters; the fight in its car park. No sections: one piece.
    title: "Barrett, Texas",
    length: 480,
    street: { top: 147, depth: 72 },
    spawns: [],
    locks: [
      { at: 480, final: true, waves: [[{ kind: "overlord", side: "right", z: 40, boss: true }]] },
    ],
  },
};

Object.defineProperty(STAGES, TEST_STAGE, { value: TEST, enumerable: false });
