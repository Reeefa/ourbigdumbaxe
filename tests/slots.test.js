// Enemy slots: 4 regular plus 2 extra for bosses and the mid-stage giants (research: stages.md "How many at
// once", corrected 2026-12-05); stage 1's two pot carriers, one of them riding (research's gap list).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, heroesOf } from "../game/sim/world.js";
import { STAGES } from "../game/data/stages.js";
import { tuning } from "../game/tuning.js";

const T = tuning.stage;
const on = (w, f) => w.actors.filter((a) => a.kind === "enemy" && !a.gone && f(a)).length;

function world() {
  const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 3 });
  w.spawnQueue = [];
  return w;
}

test("an extra spawn comes alongside 4 regulars; a third extra waits for one of the two extra slots", () => {
  const w = world();
  for (let i = 0; i < 4; i++) w.waiting.push({ kind: "soldierA", side: "right", z: 20 + i * 10 });
  for (let i = 0; i < 3; i++) w.waiting.push({ kind: "giant", side: "right", z: 30, extra: true });
  stepWorld(w, [{}]);
  assert.equal(on(w, (a) => !a.extra), T.maxRegularEnemies);
  assert.equal(on(w, (a) => a.extra), T.bossSlots);
  assert.equal(w.waiting.length, 1);
  assert.ok(w.actors.filter((a) => a.extra).every((a) => !a.boss), "no boss bar or music for the mid-stage giants");
});

test("a fifth regular waits for a regular slot even with the extra slots empty", () => {
  const w = world();
  for (let i = 0; i < 5; i++) w.waiting.push({ kind: "soldierB", side: "right", z: 20 + i * 8 });
  stepWorld(w, [{}]);
  assert.equal(on(w, () => true), T.maxRegularEnemies);
  assert.equal(w.waiting.length, 1);
});

test("stage 1: two pot carriers on every setting, one riding the breath beast", () => {
  const ok = { easy: [0, 1], normal: [0, 2], hard: [0, 2, 3] };
  for (const d of ["easy", "normal", "hard"]) {
    const c = STAGES[1].spawns.filter((r) => r.kind === "thrower" && ok[d].includes(r.flag ?? 0));
    assert.equal(c.length, 2, d);
    assert.equal(c.filter((r) => r.beast === "breathBeast").length, 1, d);
  }
});

test("fleeing villagers: run across the screen, can't be hit, don't hold a lock or take a slot", async () => {
  const { hittable } = await import("../game/sim/combat.js");
  assert.equal(STAGES[1].spawns.filter((r) => r.runner).length, 5);
  assert.equal(STAGES[2].spawns.filter((r) => r.runner).length, 3);
  const w = world();
  for (let i = 0; i < 4; i++) w.waiting.push({ kind: "soldierA", side: "right", z: 20 + i * 10 });
  w.waiting.push({ runner: true, kind: "soldierB", side: "right", z: 12 });
  stepWorld(w, [{}]);
  const v = w.actors.find((a) => a.runner);
  assert.ok(v && v.state === "flee" && !hittable(v));
  const x0 = v.x;
  for (let i = 0; i < 60; i++) stepWorld(w, [{}]);
  assert.ok(Math.abs(x0 - v.x - 60 * T.fleeSpeeds[1]) < 1, "runs left at normal's speed");
  for (let i = 0; i < 600 && !v.gone; i++) stepWorld(w, [{}]);
  assert.ok(v.gone, "gone once past the far edge");
});
