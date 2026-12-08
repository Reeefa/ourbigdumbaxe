// Terrain: steps, high ground, drop edges, pits, water, bridges and walls (game/sim/terrain.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { knockDown, bodyBox, hittable } from "../game/sim/combat.js";
import { groundAt, feet } from "../game/sim/terrain.js";
import { createBeast } from "../game/sim/mount.js";
import { tuning } from "../game/tuning.js";

const hero = (w) => heroesOf(w)[0];
const foe = (w) => w.actors.find((a) => a.kind === "enemy");
const box = (x1, x2, z1 = 0, z2 = 80, more = {}) => ({ x: [x1, x2], z: [z1, z2], ...more });

function world(terrain, { x = 100, z = 40, enemies = [] } = {}) {
  const w = createWorld({ heroes: [{ role: "fighter", x, z }], enemies });
  w.terrain = terrain;
  return w;
}

// Double tap right, then hold: running.
function run(w) {
  stepWorld(w, [{ right: true }]); stepWorld(w, [{}]); stepWorld(w, [{ right: true }]);
  assert.equal(hero(w).state, "run");
}

test("ground lookup: platforms, holes under bridges, walls, slanted pieces", () => {
  const t = {
    platforms: [box(100, 200, 0, 80, { h: 24 }), box(300, 340, 0, 80, { h: 0 })],
    holes: [box(280, 360, 0, 80, { kind: "water" })],
    walls: [box(500, 520)],
  };
  assert.equal(groundAt(t, 50, 40).h, 0);
  assert.equal(groundAt(t, 150, 40).h, 24);
  assert.equal(groundAt(t, 290, 40).hole, "water");
  assert.equal(groundAt(t, 320, 40).hole, null, "the bridge covers the water");
  assert.equal(groundAt(t, 510, 40).wall, true);
  const slant = { platforms: [box(100, 150, 0, 80, { h: 16, skew: 1 })] };
  assert.equal(groundAt(slant, 120, 0).h, 16);
  assert.equal(groundAt(slant, 120, 60).h, 0, "60 deep the piece starts at x 160");
  assert.equal(groundAt(slant, 200, 60).h, 16);
});

test("no walk-up steps: every raised area stops a walk and is jumped up (research case 1)", () => {
  assert.equal(tuning.terrain.stepUp, 0);
  for (const h of [32, 48, 64]) {
    const w = world({ platforms: [box(110, 400, 0, 80, { h })] });
    runFrames(w, 40, [{ right: true }]);
    assert.ok(hero(w).x < 110, `+${h}: stopped at the face, x ${hero(w).x}`);
    assert.equal(hero(w).gy, 0);
  }
});

test("a jump lands on high ground and walking off the edge drops back down unhurt", () => {
  const w = world({ platforms: [box(110, 200, 0, 80, { h: 24 })] });
  const hp = JSON.stringify(hero(w).health);
  runFrames(w, 4, [{ right: true }]);
  stepWorld(w, [{ right: true, jump: true }]);
  runFrames(w, 80, (i) => [i < 30 ? { right: true } : {}]);
  assert.equal(hero(w).gy, 24, "on top");
  assert.equal(hero(w).y, 0);
  assert.equal(hero(w).state, "stand");
  // Walk off the far edge: a fall, then standing on the street again.
  let fell = false;
  for (let i = 0; i < 200 && hero(w).x < 230; i++) { stepWorld(w, [{ right: true }]); fell ||= hero(w).y > 0; }
  runFrames(w, 30, [{}]);
  assert.ok(fell);
  assert.equal(hero(w).gy, 0);
  assert.equal(hero(w).y, 0);
  assert.equal(hero(w).state, "stand");
  assert.equal(JSON.stringify(hero(w).health), hp, "drops don't hurt");
});

test("walls block walking and depth moves slide along them", () => {
  const w = world({ walls: [box(110, 130, 0, 80)] });
  runFrames(w, 60, [{ right: true, up: true }]);
  assert.ok(hero(w).x < 110);
  assert.ok(hero(w).z < 40, "still moved in depth");
});

test("walking stops at a pit's edge (research cases 7-8); a jump into it is a life lost (case 6)", () => {
  const w = world({ holes: [box(110, 250, 0, 80)] });
  runFrames(w, 60, [{ right: true }]);
  assert.notEqual(hero(w).state, "pit");
  assert.ok(hero(w).x < 110, `held at the edge, x ${hero(w).x}`);
  const lives = hero(w).lives;
  stepWorld(w, [{ right: true, jump: true }]);
  for (let i = 0; i < 80 && hero(w).state !== "pit"; i++) stepWorld(w, [{ right: true }]);
  assert.equal(hero(w).state, "pit");
  const T = tuning.terrain;
  runFrames(w, T.pitFrames + 1, [{}]);
  assert.ok(hero(w).fellOut, "out of sight");
  assert.equal(hero(w).lives, lives, "the life goes after the wait");
  assert.equal(hero(w).deaths, 1);
  runFrames(w, T.pitHidden, [{}]);
  assert.equal(hero(w).lives, lives - 1);
  assert.ok(!hero(w).fellOut);
  assert.notEqual(hero(w).state, "pit");
  assert.equal(hero(w).invincible, tuning.score.respawnInvincibleFrames - 1);
  // Back at screen x 152, 8 px left at a time past the hole, mid-floor.
  assert.ok(hero(w).x < 110 && hero(w).x <= (w.camera?.x ?? 0) + T.comeBackX, `x ${hero(w).x}`);
  assert.equal(groundAt(w.terrain, hero(w).x, hero(w).z).hole, null);
});

test("comes back at screen x 152, in the middle of the floor down that column", () => {
  const w = world({ holes: [box(300, 360, 0, 80)] }, { x: 200 });
  const h = hero(w);
  h.lastHitBy = null;
  stepWorld(w, [{}]);
  Object.assign(h, { x: 320, y: 4, state: "jump", t: 5, vy: -1 });
  for (let i = 0; i < 20 && h.state !== "pit"; i++) stepWorld(w, [{}]);
  assert.equal(h.state, "pit");
  runFrames(w, tuning.terrain.pitFrames + tuning.terrain.pitHidden + 1, [{}]);
  assert.equal(h.x, (w.camera?.x ?? 0) + tuning.terrain.comeBackX);
  const b = w.bounds ?? { zMin: 0, zMax: 72 };
  assert.equal(h.z, Math.round((Math.ceil(b.zMin) + b.zMax) / 2));
});

test("the last life lost in a pit puts the player out", () => {
  const w = world({ holes: [box(110, 150, 0, 80)] });
  hero(w).lives = 1;
  Object.assign(hero(w), { x: 120, y: 2, state: "jump", t: 5, vy: -1 });
  runFrames(w, 20 + tuning.terrain.pitFrames + tuning.terrain.pitHidden, [{}]);
  assert.equal(hero(w).state, "out");
});

test("a bridge (height 0) over the water is safe; the water beside it stops a walk and takes a jump", () => {
  const water = box(110, 200, 0, 80, { kind: "water" });
  const w = world({ holes: [water], platforms: [box(105, 205, 20, 60, { h: 0 })] });
  runFrames(w, 100, [{ right: true }]);
  assert.ok(hero(w).x > 200);
  assert.notEqual(hero(w).state, "pit");
  const w2 = world({ holes: [water], platforms: [box(105, 205, 20, 60, { h: 0 })] }, { z: 70 });
  runFrames(w2, 40, [{ right: true }]);
  assert.ok(hero(w2).x < 110);
  stepWorld(w2, [{ right: true, jump: true }]);
  for (let i = 0; i < 80 && hero(w2).state !== "pit"; i++) stepWorld(w2, [{ right: true }]);
  assert.equal(hero(w2).state, "pit");
  assert.equal(hero(w2).pit, "water");
});

test("a running jump clears a gap", () => {
  const w = world({ holes: [box(130, 170, 0, 80)] }, { x: 60 });
  run(w);
  for (let i = 0; i < 40 && hero(w).x < 115; i++) stepWorld(w, [{ right: true }]);
  stepWorld(w, [{ right: true, jump: true }]);
  runFrames(w, 80, [{}]);
  assert.ok(hero(w).x > 170, `over, x ${hero(w).x}`);
  assert.notEqual(hero(w).state, "pit");
  assert.equal(hero(w).lives, tuning.score.startLives);
});

test("knockback carries an enemy into a pit: gone, and the hero gets its points", () => {
  const w = world({ holes: [box(150, 300, 0, 80)] }, { enemies: [{ active: false, kind: "soldierA", x: 130, z: 40 }] });
  const e = foe(w);
  e.lastHitBy = hero(w).id;
  knockDown(w, e, 1);
  for (let i = 0; i < 200 && !e.gone; i++) stepWorld(w, [{}]);
  assert.equal(e.gone, true);
  assert.equal(hero(w).score, tuning.enemy.kinds.soldierA.score);
  assert.equal(foe(w), undefined);
});

test("a ridden beast stops at a pit's edge like everyone else", () => {
  const w = world({ holes: [box(160, 220, 0, 80)] });
  const b = createBeast(w, { type: "tailBeast", x: 108, z: 40, facing: 1 });
  runFrames(w, 40, (i) => [i < 6 ? { right: true } : {}]);
  assert.equal(hero(w).riding, b.id);
  runFrames(w, 200, [{ right: true }]);
  assert.notEqual(hero(w).state, "pit");
  assert.equal(b.gone, false);
  assert.ok(hero(w).x < 160);
});

test("hits happen at real heights: someone up high is drawn and hit from its floor", () => {
  const w = world({ platforms: [box(0, 400, 0, 80, { h: 40 })] });
  const h = hero(w);
  stepWorld(w, [{}]);
  assert.equal(h.gy, 40);
  assert.equal(bodyBox(h).y, 40 + h.body[1]);
});

test("no enemy walks into a pit chasing a hero: the edge stops them all (research case 7)", () => {
  const pit = { holes: [box(140, 200, 0, 80)] };
  for (const kind of ["soldierA", "knight", "giant"]) {
    const w = world(pit, { x: 100, enemies: [{ kind, x: 240, z: 40 }] });
    const e = foe(w);
    hero(w).invincible = 9999;
    runFrames(w, 400, [{}]);
    assert.equal(e.gone, false, kind);
    assert.notEqual(e.state, "pit", kind);
    assert.ok(e.x >= 200, `${kind} held back at the edge, x ${e.x}`);
  }
});

test("a chaser jumps up at a hero on high ground, open to hits in the air; from below it can't reach", () => {
  const w = world({ platforms: [box(0, 120, 0, 80, { h: 32 })] }, { x: 100, enemies: [{ kind: "soldierA", x: 200, z: 40 }] });
  const e = foe(w);
  runFrames(w, 2, [{}]);
  assert.equal(hero(w).gy, 32);
  let jumped = false, onTop = false;
  for (let i = 0; i < 600 && !onTop; i++) {
    stepWorld(w, [{}]);
    if (e.state === "jump") { jumped = true; assert.ok(hittable(e)); }
    if (e.gy === 0 && e.y === 0) assert.equal(hero(w).state === "hurt" || hero(w).state === "knocked", false, "not hit from below");
    onTop = e.gy === 32 && e.y === 0;
  }
  assert.ok(jumped, "jumped");
  assert.ok(onTop, `up on the high ground, x ${e.x} gy ${e.gy}`);
});

test("the terrain test stage: every piece is there and a bot plays it through without getting stuck", async () => {
  const { STAGES, TEST_STAGE } = await import("../game/data/stages.js");
  const { bot } = await import("./bot.js");
  const S = STAGES[TEST_STAGE];
  assert.equal(S.title, "Terrain test");
  const T = S.terrain;
  assert.ok(T.platforms.some((p) => p.h === 32), "a step");
  assert.ok(T.platforms.some((p) => p.h === 48), "high ground");
  assert.ok(T.platforms.some((p) => p.h === 0) && T.holes.some((p) => p.kind === "water"), "a bridge over water");
  assert.equal(T.holes.filter((p) => p.kind === "pit").length, 2, "two pits");
  const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 40 }], stageId: TEST_STAGE });
  assert.ok(w.terrain);
  hero(w).continues = 99;
  for (let i = 0; i < 60 * 60 * 10 && !w.stageDone; i++) stepWorld(w, [bot(w, hero(w), i)]);
  assert.equal(w.stageDone, true, `camera at ${w.camera.x}, lock ${w.lock}`);
});

test("stages 1-3 carry their terrain from docs/LEVELS.md, and nothing is put down in a hole", async () => {
  const { STAGES } = await import("../game/data/stages.js");
  const [s1, s2, s3] = [STAGES[1], STAGES[2], STAGES[3]];
  assert.ok(s1.terrain.platforms.some((p) => p.h === 32), "stage 1: the jazz block's step");
  assert.ok(s1.terrain.platforms.some((p) => p.h < 0), "stage 1: the sunken rail cut");
  assert.ok(s1.terrain.holes.some((p) => p.kind === "pit"), "stage 1: the overpass's open edge");
  assert.ok(s2.terrain.holes.some((p) => p.kind === "water"), "stage 2: the lake");
  assert.ok(s2.terrain.platforms.some((p) => p.h > 0), "stage 2: the embankment");
  assert.equal(s3.terrain.holes.filter((p) => p.kind === "pit").length, 2, "stage 3: the roadworks trenches");
  assert.ok(s3.terrain.platforms.some((p) => p.h >= 40), "stage 3: the elevated platform");
  for (const id of [1, 2, 3]) {
    const S = STAGES[id];
    assert.equal(S.art, undefined, `stage ${id}: plain blocks until the new art`);
    for (const r of S.spawns) {
      if (r.x === undefined) continue;
      const g = groundAt(S.terrain, r.x, r.z ?? 40);
      assert.ok(!g.hole && !g.wall, `stage ${id}: ${r.item ?? r.beast} at ${r.x}`);
    }
  }
});

test("raised floors use the original's heights only (+32/+48/+64/+96, sunken -32)", async () => {
  const { STAGES } = await import("../game/data/stages.js");
  for (const [id, S] of Object.entries(STAGES)) {
    for (const p of S.terrain?.platforms ?? []) assert.ok([0, 32, 48, 64, 96, -32].includes(p.h), `stage ${id}: height ${p.h}`);
  }
});

test("drops onto lower ground do no harm, from +64 too (research case 4)", () => {
  const w = world({ platforms: [box(0, 120, 0, 80, { h: 64 })] });
  const hp = JSON.stringify(hero(w).health);
  stepWorld(w, [{}]);
  for (let i = 0; i < 80; i++) stepWorld(w, [{ right: true }]);
  runFrames(w, 40, [{}]);
  assert.equal(hero(w).gy, 0);
  assert.equal(JSON.stringify(hero(w).health), hp);
});
