// Stage clear to the next stage: what the heroes keep, the walk-in at every stage start.
// Cases from docs/research/modes.md ("Before stage 1": stage start; 12).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { nextStage } from "../game/sim/stage.js";
import { startCamp } from "../game/sim/thief.js";
import { STAGES } from "../game/data/stages.js";
import { tuning } from "../game/tuning.js";

const ST = tuning.stage;

// A stand-in stage 2 (the real one waits for its background): stage 1's layout.
function withStage2(fn) {
  const had = STAGES[2];
  STAGES[2] = had ?? { ...STAGES[1] };
  try { fn(); } finally { if (!had) delete STAGES[2]; }
}

function clearedStage1() {
  const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }], stageId: 1, seed: 4 });
  const [a, b] = heroesOf(w);
  a.score = 1234; a.lives = 1; a.pots = 5; a.health.bars = 2; a.health.points = 7;
  b.score = 99; b.pots = 2;
  w.actors.push({ id: "x1", kind: "pickup", item: "pot", x: 100, y: 0, z: 40, gone: false });
  w.stageDone = true;
  return w;
}

test("no next stage yet: nextStage says so and leaves the world alone", () => {
  if (STAGES[2]) return; // once stage 2 is in, the tests below cover it
  const w = clearedStage1();
  assert.equal(nextStage(w), false);
  assert.equal(w.stageId, 1);
});

test("after the camp: stage 2 with the heroes' points, lives, health and pots; nothing else comes along", () => {
  withStage2(() => {
    const w = clearedStage1();
    assert.ok(startCamp(w));
    w.camp.done = true;
    assert.equal(nextStage(w), true);
    assert.equal(w.stageId, 2);
    assert.equal(w.stage, 2);
    assert.equal(w.camp, null);
    assert.equal(w.stageDone, false);
    assert.equal(w.camera.x, 0);
    const [a, b] = heroesOf(w);
    assert.deepEqual([a.score, a.lives, a.pots, a.health.bars, a.health.points], [1234, 1, 5, 2, 7]);
    assert.deepEqual([b.score, b.pots], [99, 2]);
    assert.deepEqual([a.state, b.state], ["stand", "stand"]);
    assert.equal(w.actors.length, 2);
  });
});

test("12: stage start: heroes walk in by themselves; play starts 10 frames after one is 64 px into the screen", () => {
  withStage2(() => {
    const w = clearedStage1();
    nextStage(w);
    const [a] = heroesOf(w);
    let n = 0;
    while (!w.walkIn) { stepWorld(w, [{ left: true }, {}]); n++; assert.ok(n < 200, "out of the portal"); }
    while (Math.max(...heroesOf(w).map((h) => h.x)) < ST.walkInUntil) { stepWorld(w, [{ left: true, attack: true }, {}]); n++; assert.ok(n < 200); }
    assert.ok(w.walkIn, "still locked");
    const x = a.x;
    runFrames(w, ST.walkInLocked + 1, [{ left: true }, {}]);
    assert.ok(a.x <= x + 4, "no walking while locked");
    assert.equal(w.walkIn, null);
    stepWorld(w, [{ left: true }, {}]);
    stepWorld(w, [{ left: true }, {}]);
    assert.ok(a.x < x, "the player has the controls back");
  });
});

test("a stage with no camp after it goes straight on", () => {
  withStage2(() => {
    const w = clearedStage1();
    w.stageId = 1;
    assert.equal(nextStage(w), true);
    assert.equal(w.stageId, 2);
  });
});

test("createWorld can start a stage with the walk-in", () => {
  const w = createWorld({ heroes: [{ role: "amazon" }], stageId: 1, walkIn: true });
  assert.ok(w.walkIn);
  const h = heroesOf(w)[0], x = h.x;
  stepWorld(w, [{ left: true }]);
  assert.ok(h.x > x);
});
