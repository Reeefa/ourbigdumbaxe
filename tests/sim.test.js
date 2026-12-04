// Movement tests, from research's test cases (docs/research/heroes.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { tuning } from "../game/tuning.js";

const one = (role, at = {}) => createWorld({ heroes: [{ role, x: 100, z: 60, ...at }] });
const hero = (w) => heroesOf(w)[0];

// Double tap right, then hold right for `hold` frames counted from the second tap.
function doubleTapRight(w, hold) {
  stepWorld(w, [{ right: true }]);
  runFrames(w, 3, [{}]);
  runFrames(w, hold, [{ right: true }]);
}

test("1. walking right for 60 frames moves 75 px", () => {
  for (const role of ["amazon", "fighter", "dwarf"]) {
    const w = one(role);
    runFrames(w, 60, [{ right: true }]);
    assert.equal(hero(w).x, 175, role);
    assert.equal(hero(w).facing, 1);
  }
});

test("2. up-right for 60 frames: x + 75, depth - 45 (no diagonal slow-down)", () => {
  const w = one("fighter");
  runFrames(w, 60, [{ right: true, up: true }]);
  assert.equal(hero(w).x, 175);
  assert.equal(hero(w).z, 15);
});

test("3. double tap runs: 30 frames gives +120 (fighter), +135 (dwarf)", () => {
  for (const [role, want] of [["fighter", 120], ["dwarf", 135], ["amazon", 120]]) {
    const w = one(role);
    doubleTapRight(w, 30);
    // first tap walked 1.25 px before the run started
    assert.equal(hero(w).x - 101.25, want, role);
    assert.equal(hero(w).state, "run");
  }
});

test("a second tap after the window only walks", () => {
  const w = one("fighter");
  stepWorld(w, [{ right: true }]);
  runFrames(w, tuning.hero.runTapWindow + 1, [{}]);
  stepWorld(w, [{ right: true }]);
  assert.equal(hero(w).state, "walk");
});

test("letting go of the run direction stops the run", () => {
  const w = one("fighter");
  doubleTapRight(w, 10);
  stepWorld(w, [{}]);
  assert.equal(hero(w).state, "stand");
});

function standingJump(role) {
  const w = one(role);
  stepWorld(w, [{ jump: true }]);
  let peak = 0, frames = 1;
  while (hero(w).state === "jump") { peak = Math.max(peak, hero(w).y); stepWorld(w, [{}]); frames++; }
  return { frames, peak, w };
}

test("4. fighter standing jump: lands after about 52 frames, peak about 85 px", () => {
  const { frames, peak, w } = standingJump("fighter");
  assert.ok(Math.abs(frames - 52) <= 2, `frames ${frames}`);
  assert.ok(Math.abs(peak - 85) <= 5, `peak ${peak}`);
  assert.equal(hero(w).x, 100); // no input, straight up
});

test("amazon and dwarf standing jump: about 48 frames, peak about 72 px", () => {
  for (const role of ["amazon", "dwarf"]) {
    const { frames, peak } = standingJump(role);
    assert.ok(Math.abs(frames - 48) <= 2, `${role} frames ${frames}`);
    assert.ok(Math.abs(peak - 72) <= 5, `${role} peak ${peak}`);
  }
});

test("running jump keeps run speed, peak about 144 px (72 frames with the 6 px fall cap)", () => {
  const w = one("amazon");
  doubleTapRight(w, 5);
  const x0 = hero(w).x;
  stepWorld(w, [{ right: true, jump: true }]);
  let peak = 0, frames = 1;
  while (hero(w).state === "jump") { peak = Math.max(peak, hero(w).y); stepWorld(w, [{}]); frames++; }
  // research estimated about 68 frames without the confirmed fall cap; with it the amazon lands at 72
  assert.ok(Math.abs(frames - 72) <= 1, `frames ${frames}`);
  assert.ok(Math.abs(peak - 144) <= 6, `peak ${peak}`);
  assert.equal(hero(w).x - x0, 4 * frames);
});

test("standing jump steers 1.5 px a frame while holding a direction", () => {
  const w = one("fighter");
  stepWorld(w, [{ jump: true }]);
  runFrames(w, 10, [{ jump: true, left: true }]);
  assert.equal(hero(w).x, 100 - 15);
});

test("falling is capped at 6 px a frame", () => {
  const w = one("fighter");
  stepWorld(w, [{ jump: true }]);
  let fastest = 0;
  while (hero(w).state === "jump") { fastest = Math.min(fastest, hero(w).vy); stepWorld(w, [{}]); }
  assert.ok(fastest >= -tuning.hero.maxFall);
});

test("dash: attack while running hops and slides at run speed for 20 frames", () => {
  for (const role of ["amazon", "fighter", "dwarf"]) {
    const w = one(role);
    doubleTapRight(w, 5);
    const x0 = hero(w).x;
    stepWorld(w, [{ right: true, attack: true }]);
    assert.equal(hero(w).state, "dash");
    let peak = 0, frames = 1;
    while (hero(w).state === "dash") { peak = Math.max(peak, hero(w).y); stepWorld(w, [{ right: true }]); frames++; }
    assert.equal(frames, tuning.hero.dashFrames, role);
    assert.equal(hero(w).y, 0);
    assert.ok(Math.abs(peak - tuning.hero.dashHop[role]) < 0.5, `${role} peak ${peak}`);
    assert.ok(Math.abs(hero(w).x - x0 - tuning.hero.run[role] * frames) < 1e-9, role);
  }
});

test("the depth band keeps heroes on the floor strip", () => {
  const w = one("fighter");
  runFrames(w, 200, [{ up: true }]);
  assert.equal(hero(w).z, w.bounds.zMin);
  runFrames(w, 200, [{ down: true }]);
  assert.equal(hero(w).z, w.bounds.zMax);
});

test("the world is plain JSON and replays the same", () => {
  const play = () => {
    const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }], seed: 9 });
    runFrames(w, 120, (i) => [{ right: i % 7 < 4, jump: i % 30 === 0 }, { left: i % 5 < 2, up: true }]);
    return w;
  };
  const a = play();
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.deepEqual(play(), a);
});
