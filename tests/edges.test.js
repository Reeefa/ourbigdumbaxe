// The screen's edges: the enemy edge guard (research: enemies.md "Getting hit", 40 more frames if it got up at
// the screen edge) and enemies staying on the screen (tuning.enemy.keepOnScreen), so no lock waits on
// someone nobody can reach or can't get at.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, addEnemy, heroesOf } from "../game/sim/world.js";
import { hittable, knockDown } from "../game/sim/combat.js";
import { tuning } from "../game/tuning.js";
import { bot } from "./bot.js";

const E = tuning.enemy;

// A stage world held at a lock, the camera at `cam`, with one enemy already on the screen.
function locked(cam, enemy, heroAt) {
  const w = createWorld({ heroes: [{ role: "fighter", x: heroAt ?? cam + 160, z: 36 }], stageId: 1 });
  w.spawnQueue = []; w.camera.x = cam; w.lock = 0; w.locks[0].state = "on";
  w.bounds.xMin = cam + 8; w.bounds.xMax = cam + 312;
  heroesOf(w)[0].x = heroAt ?? cam + 160;
  const e = addEnemy(w, { kind: "soldierA", z: 36, ...enemy });
  e.entered = true;
  return { w, e };
}
// Frames it stays unhittable once it's up and acting again.
const guardAfterGettingUp = (w, e) => {
  while (["knocked", "down", "getup"].includes(e.state)) stepWorld(w, [{}]);
  let n = 0;
  while (!hittable(e) && n < 200) { stepWorld(w, [{}]); n++; }
  return n;
};

test("an enemy that gets up at the screen edge can't be hit for 40 frames more; in the middle, it can", () => {
  const a = locked(400, { x: 710 }, 560);
  knockDown(a.w, a.e, 1);
  const n = guardAfterGettingUp(a.w, a.e);
  assert.ok(n >= E.edgeGuardFrames - 2 && n <= E.edgeGuardFrames, `guarded ${n} frames`);
  const b = locked(400, { x: 620 }, 680); // flies about 110 px: lands mid-screen
  knockDown(b.w, b.e, -1);
  assert.ok(guardAfterGettingUp(b.w, b.e) <= 1);
});

test("knocked off the screen, an enemy is back on it once it gets up", () => {
  const { w, e } = locked(400, { x: 700 }, 600);
  knockDown(w, e, 1);
  while (["knocked", "down", "getup"].includes(e.state)) stepWorld(w, [{}]);
  stepWorld(w, [{}]);
  assert.ok(e.x <= w.camera.x + w.camera.width - E.keepOnScreen, `at ${e.x}`);
});

test("an enemy never walks itself off the screen, backing off or waiting", () => {
  const { w } = locked(400, { x: 700 }, 700);
  for (const x of [690, 620, 420]) addEnemy(w, { kind: "soldierB", x, z: 20 }).entered = true;
  for (let i = 0; i < 1500; i++) {
    stepWorld(w, [{}]);
    for (const e of w.actors) if (e.kind === "enemy" && ["stand", "walk"].includes(e.state)) {
      assert.ok(e.x >= w.camera.x && e.x <= w.camera.x + w.camera.width, `frame ${i}: ${e.type} at ${e.x}`);
    }
  }
});

test("a hero backed against the screen's edge gets attacked from the side with room", () => {
  const { w, e } = locked(240, { x: 552 }, 552); // the stage 2 case: hero and soldier both at the right edge
  for (let i = 0; i < 120; i++) stepWorld(w, [{}]);
  assert.ok(e.x < heroesOf(w)[0].x - 20, `soldier still at ${e.x}`);
});

test("stages 1-3 play through from the walk-in with the plain bot (the stage 2 lock that used to stall)", () => {
  for (const id of [1, 2, 3]) {
    const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: id, walkIn: true });
    heroesOf(w)[0].continues = 99;
    for (let i = 0; i < 60 * 60 * 12 && !w.stageDone; i++) stepWorld(w, heroesOf(w).map((h) => bot(w, h, i)));
    assert.ok(w.stageDone, `stage ${id} stalled: camera ${w.camera.x}, lock ${w.lock}`);
  }
});
