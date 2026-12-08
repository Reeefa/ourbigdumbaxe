// The portals (owner's story, 2026-12-06): out of one at every stage start, into the next after the final fight.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf, enemiesOf } from "../game/sim/world.js";
import { nextStage } from "../game/sim/stage.js";
import { createBeast } from "../game/sim/mount.js";
import { STAGES } from "../game/data/stages.js";
import { tuning } from "../game/tuning.js";

const P = tuning.stage.portal;

function atStageEnd(stageId, heroes = [{ role: "fighter" }, { role: "dwarf" }]) {
  const w = createWorld({ heroes, stageId, seed: 3 });
  const L = STAGES[stageId].length;
  w.camera.x = L - w.camera.width;
  w.locks.forEach((l) => { l.state = "cleared"; });
  w.spawnQueue = []; w.waiting = [];
  heroesOf(w).forEach((h, i) => { h.x = L - 260 + i * 30; h.z = 40 + i * 10; });
  w.endIn = 1;
  return w;
}

test("stage start: everyone waits in the portal while it opens, then steps out one by one", () => {
  const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }, { role: "amazon" }], stageId: 1, portal: true });
  const hs = heroesOf(w);
  assert.equal(w.portal.kind, "arrive");
  assert.ok(hs.every((h) => h.inPortal && h.x === P.start[0]));
  runFrames(w, P.openFrames - 1, [{ right: true }]);
  assert.equal(w.portal.state, "open");
  assert.ok(hs.every((h) => h.inPortal), "nobody out while it opens");
  stepWorld(w, []);
  assert.equal(w.portal.state, "swirl");
  assert.deepEqual(hs.map((h) => !!h.inPortal), [false, true, true]);
  runFrames(w, P.stepGap, []);
  assert.deepEqual(hs.map((h) => !!h.inPortal), [false, false, true]);
  runFrames(w, P.stepGap, []);
  assert.ok(hs.every((h) => !h.inPortal));
  assert.ok(hs[0].x > P.start[0] && hs[0].x <= P.start[0] + P.clear + 2, "walks clear, then waits");
  assert.equal(w.camera.x, 0);
  assert.equal(enemiesOf(w).length, 0, "nothing else moves while the portal holds");
  runFrames(w, P.stepGap, []);
  assert.ok(w.walkIn, "then the usual walk-in");
  runFrames(w, P.closeFrames + 1, []);
  assert.equal(w.portal, null, "it closes behind them");
});

test("the next stage starts by stepping out of a portal too", () => {
  const w = atStageEnd(1);
  w.stageDone = true;
  assert.ok(nextStage(w));
  assert.equal(w.portal.kind, "arrive");
  assert.ok(heroesOf(w).every((h) => h.inPortal));
});

test("after the final fight the next portal opens and the game walks the heroes into it", () => {
  for (const id of [1, 2, 3, 4, 5, 6]) {
    const w = atStageEnd(id);
    stepWorld(w, []);
    assert.equal(w.portal?.kind, "leave", `stage ${id}`);
    assert.equal(w.stageDone, false);
    const { x } = w.portal;
    assert.ok(x > w.camera.x + 40 && x < w.camera.x + w.camera.width - 40, `stage ${id}: portal on the screen`);
    let n = 0;
    while (!w.stageDone) { stepWorld(w, [{ left: true, attack: true }, { jump: true }]); n++; assert.ok(n < 900, `stage ${id} stuck`); }
    assert.ok(n < P.timeout, `stage ${id}: they walked in (${n} frames), not the timeout`);
    assert.ok(heroesOf(w).every((h) => h.inPortal && h.state !== "pit"), `stage ${id}`);
  }
});

test("the last stage has no portal after it: the ending follows", () => {
  const w = atStageEnd(7, [{ role: "fighter" }]);
  stepWorld(w, []);
  assert.equal(w.portal, null);
  assert.equal(w.stageDone, true);
});

test("a hero riding a beast gets off at the portal; the beast stays behind", () => {
  const w = atStageEnd(1, [{ role: "fighter" }]);
  const h = heroesOf(w)[0];
  const b = createBeast(w, { type: "tailBeast", x: h.x, z: h.z });
  h.riding = b.id; b.riderId = h.id; b.state = "ridden";
  let n = 0;
  while (!w.stageDone) { stepWorld(w, []); assert.ok(++n < 900); }
  assert.ok(h.inPortal);
  assert.equal(h.riding, null);
  assert.equal(b.riderId, null);
});

test("anyone stuck is taken in when the time runs out", () => {
  const w = atStageEnd(1, [{ role: "fighter" }]);
  stepWorld(w, []);
  const h = heroesOf(w)[0];
  let n = 0;
  while (!w.stageDone) { h.x = w.camera.x + 20; stepWorld(w, []); assert.ok(++n < P.timeout + P.openFrames + P.closeFrames + 5); }
  assert.ok(h.inPortal);
});

test("portals keep the world plain JSON and replay the same", () => {
  const run = () => {
    const w = createWorld({ heroes: [{ role: "fighter" }, { role: "amazon" }], stageId: 1, portal: true, seed: 9 });
    runFrames(w, 200, (i) => [{ right: i % 3 === 0 }, { attack: i % 5 === 0 }]);
    return JSON.stringify(w);
  };
  assert.equal(run(), run());
  const w = atStageEnd(2);
  runFrames(w, 30, []);
  assert.deepEqual(JSON.parse(JSON.stringify(w)), w);
});
