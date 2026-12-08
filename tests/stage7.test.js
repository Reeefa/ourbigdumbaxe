// Stage 7: the overlord's entrance, its slow last fall, and the ending (fight's sim side).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { hittable, knockDown } from "../game/sim/combat.js";
import { tuning } from "../game/tuning.js";

const overlord = (w) => w.actors.find((a) => a.type === "overlord" && !a.gone);

// Stage 7 with the camera at its stop and the lock on: the overlord comes in from the right.
function atTheFight(heroes = [{ role: "fighter" }]) {
  const w = createWorld({ heroes, stageId: 7, seed: 5 });
  heroesOf(w).forEach((h, i) => { h.x = 60 + i * 30; h.z = 40; });
  for (let i = 0; i < 600 && !overlord(w); i++) stepWorld(w, heroesOf(w).map(() => ({ right: i % 3 === 0 })));
  assert.ok(overlord(w), "the overlord came");
  return w;
}

test("the overlord walks out to its spot, stands still, and can't be hit until it's done", () => {
  const w = atTheFight();
  const o = overlord(w), N = tuning.overlord.entrance;
  assert.equal(o.entering, "walk");
  assert.ok(o.x > w.camera.x + w.camera.width - 8, "from off the right");
  let n = 0;
  while (o.entering === "walk") { assert.equal(hittable(o), false); stepWorld(w, [{}]); assert.ok(++n < 600); }
  assert.equal(o.x, w.camera.x + N.to);
  assert.equal(o.entering, "hold");
  runFrames(w, N.hold - 2, [{}]);
  assert.equal(o.entering, "hold");
  assert.equal(o.state, "stand");
  assert.equal(o.x, w.camera.x + N.to, "still");
  runFrames(w, 3, [{}]);
  assert.equal(o.entering, null);
  assert.equal(hittable(o), true);
});

test("beaten: it falls at half gravity, its knights go with it, and the stage ends once it has landed", () => {
  const w = atTheFight();
  const o = overlord(w);
  while (o.entering) stepWorld(w, [{}]);
  // A knight it summoned, still fighting.
  w.actors.push({ ...structuredClone(o), id: "k1", type: "knight", boss: false, entering: null, health: { bars: 3, points: 8, perBar: 8 } });
  o.health.bars = 0; o.health.points = 0;
  knockDown(w, o, -1);
  const vy0 = o.vy;
  stepWorld(w, [{}]);
  assert.equal(o.vy, vy0 - tuning.hero.gravity * tuning.overlord.fallGravity, "half gravity");
  const k = w.actors.find((a) => a.id === "k1");
  assert.equal(k.health.bars, 0, "the knight goes with it");
  let n = 0;
  while (!w.stageDone) {
    if (o.state === "knocked") assert.equal(w.stageDone, false);
    stepWorld(w, [{}]); assert.ok(++n < 600);
  }
  assert.notEqual(o.state, "knocked", "landed first");
  assert.equal(w.portal, null, "no portal after the last stage");
});
