// Our own stage layouts (rule 2). Positions are px along the stage. A spawn appears when the screen's right
// edge reaches `at`, just off the screen on `side`, at depth `z` (0 = far edge of the street).
// `flag`: 0 always, 1 easy only, 2 normal and hard, 3 hard only. `group: "local"`: a local who fights the
// heroes by mistake and is never killed (owner's story). Locks stop the screen at `at` (its right edge) until
// everyone on it is beaten; `waves` come one after another. The last lock is the stage's final fight.
// `beast`: a beast (with `kind`: an enemy already riding it; without: a free one at `x`, standing still).
// Stage 1 art: game/art/stages/stage1-1..3.png (1760 px; the street starts 147 px down the picture).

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
      // By the minibus the robots catch up: the locals see who the real trouble is.
      { at: 720, kind: "soldierA", side: "right", z: 30, robot: true },
      { at: 740, kind: "soldierB", side: "right", z: 58 },
      { at: 820, kind: "soldierB", side: "left", z: 20 },
      // Fuel stop.
      { at: 960, kind: "thrower", side: "right", z: 44 },
      { at: 1000, kind: "soldierA", side: "right", z: 64 },
      { at: 1060, kind: "soldierA", variant: 1, side: "left", z: 30, flag: 3 },
      { at: 1150, kind: "soldierA", beast: "breathBeast", side: "right", z: 40 },
      { at: 1200, kind: "soldierB", side: "right", z: 20 },
      { at: 1240, kind: "soldierA", side: "right", z: 50 },
      { at: 1300, kind: "soldierB", variant: 1, side: "left", z: 40, flag: 2 },
      // Edge of town.
      { at: 1420, beast: "tailBeast", x: 1380, z: 56 },
      { at: 1440, kind: "soldierA", variant: 1, side: "right", z: 30 },
      { at: 1480, kind: "soldierB", side: "right", z: 60 },
      { at: 1540, kind: "thrower", side: "left", z: 36, flag: 2 },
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
};
