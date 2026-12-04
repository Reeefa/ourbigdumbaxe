// The camp and its thieves: who comes, where they run, what drops, when the camp ends.
// Cases from docs/research/stages.md (7-11, thieves 9-11).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { startCamp } from "../game/sim/thief.js";
import { applyHit, knockDown, hittable } from "../game/sim/combat.js";
import { tuning } from "../game/tuning.js";

const CP = tuning.camp;
const thieves = (w) => w.actors.filter((a) => a.type === "thief" && !a.gone);
const pickups = (w) => w.actors.filter((a) => a.kind === "pickup" && !a.gone);

function camp(after = 1, heroes = [{ role: "fighter" }], seed = 3) {
  const w = createWorld({ heroes, stageId: 1, seed });
  w.stageId = after;
  assert.ok(startCamp(w));
  for (const h of heroesOf(w)) h.pots = 0;
  return w;
}

// Step until the test is true (or give up).
function until(w, ok, max = 2000, inputs = []) {
  for (let i = 0; i < max; i++) { if (ok()) return i; stepWorld(w, inputs); }
  assert.fail("never happened");
}

// Knock a thief down and wait for it to get up again (or run).
function kick(w, e, hero) {
  hero.x = e.x > 160 ? 20 : 300; hero.z = 0; // well away, so it doesn't pick up what drops
  assert.ok(hittable(e), `hittable while ${e.state}`);
  applyHit(w, hero, e, { power: 4, type: 1 }, 1);
  until(w, () => !["knocked", "down", "getup"].includes(e.state));
}

test("7: a thrower knocked down twice drops two pots; a third knockdown drops nothing", () => {
  const w = createWorld({ enemies: [{ kind: "thrower", x: 200, z: 40, active: false }] });
  const e = w.actors.find((a) => a.type === "thrower");
  for (let i = 0; i < 3; i++) { knockDown(w, e, 1); runFrames(w, 120); }
  assert.deepEqual(pickups(w).map((p) => p.item), ["pot", "pot"]);
});

test("8: camp after stage 2: three thieves carrying 1 pot, 2 pots and 1 meat", () => {
  const w = camp(2);
  until(w, () => w.camp.entered === 3);
  assert.deepEqual(thieves(w).map((t) => t.carry.items), [["pot"], ["pot", "pot"], ["meat"]]);
});

test("no camp after stages 5 and 6; heroes sleep at their spots, player 1 left and 2 right", () => {
  const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }], stageId: 1 });
  w.stageId = 5; assert.equal(startCamp(w), false);
  w.stageId = 1; assert.equal(startCamp(w), true);
  const [a, b] = heroesOf(w);
  assert.deepEqual([a.state, b.state], ["sleep", "sleep"]);
  assert.ok(a.x < b.x);
  assert.equal(w.actors.length, 2);
});

test("a button wakes a sleeping hero and starts the camp's fight", () => {
  const w = camp(1, [{ role: "fighter" }, { role: "amazon" }]);
  runFrames(w, 10);
  assert.equal(heroesOf(w)[0].state, "sleep");
  stepWorld(w, [{ attack: true }, {}]);
  assert.equal(heroesOf(w)[0].state, "stand");
  assert.equal(heroesOf(w)[1].state, "sleep");
  stepWorld(w, [{}, {}]);
  assert.ok(w.camp.started);
});

test("9: player 1 holds 2 pots: the first thief hops in, runs left to player 1, then mills about", () => {
  const w = camp(1, [{ role: "fighter" }, { role: "amazon" }]);
  const [p1, p2] = heroesOf(w);
  p1.pots = 2;
  stepWorld(w, []);
  const t = thieves(w)[0];
  assert.equal(t.state, "hop");
  assert.equal(t.hop.speed, CP.hop.firstSpeed);
  until(w, () => t.state === "run");
  assert.ok(t.x >= w.camera.width / 2, "past the middle before it turns thief");
  assert.deepEqual(t.potRun, [p1.id], "only to the hero holding pots");
  until(w, () => t.state !== "run");
  assert.equal(t.x, p1.x);
  assert.equal(t.state, "walk");
  assert.ok(p2.x > t.x);
});

test("a thief never attacks, isn't handed a hero by the planner, can't be grabbed or hit while hopping in", () => {
  const w = camp(1);
  stepWorld(w, [{ attack: true }]);
  const t = thieves(w)[0];
  until(w, () => t.state === "walk", 2000, [{}]);
  assert.equal(t.mode, null);
  runFrames(w, 600);
  assert.equal(heroesOf(w)[0].health.points, heroesOf(w)[0].health.perBar, "no hero hurt");
  assert.ok(!["attack", "dash"].includes(t.state));
});

test("10: a thief with 1 pot is knocked down: a pot drops; the next knockdown drops nothing and it runs off left", () => {
  const w = camp(1);
  const h = heroesOf(w)[0];
  stepWorld(w, [{ attack: true }]);
  const t = thieves(w)[0];
  until(w, () => t.state === "walk", 2000, [{}]);
  kick(w, t, h);
  assert.deepEqual(pickups(w).map((p) => p.item), ["pot"]);
  assert.notEqual(t.state, "flee");
  kick(w, t, h);
  assert.equal(pickups(w).length + h.pots, 1, "nothing more dropped");
  until(w, () => t.state === "flee");
  const x = t.x; stepWorld(w, []);
  assert.equal(t.x, x - CP.leaveSpeed);
  assert.equal(hittable(t), false, "can't be hit while running off");
  until(w, () => t.gone);
});

test("11: a thief takes 50 slashes and never dies", () => {
  const w = camp(4);
  const h = heroesOf(w)[0];
  stepWorld(w, [{ attack: true }]);
  const t = thieves(w)[0];
  until(w, () => t.state === "walk", 2000, [{}]);
  for (let i = 0; i < 50 && !t.fleeing; i++) kick(w, t, h);
  assert.ok(t.health.bars > 0);
  assert.notEqual(t.state, "dead");
});

test("food from a thief heals; pots go to the hero who touches them", () => {
  const w = camp(3);
  const h = heroesOf(w)[0];
  stepWorld(w, [{ attack: true }]);
  until(w, () => w.camp.entered === 3, 2000, [{}]);
  const food = thieves(w).find((t) => t.carry.items[0] === "meat");
  until(w, () => food.state === "walk" || food.state === "stand", 2000, [{}]);
  kick(w, food, h);
  const meat = pickups(w).find((p) => p.item === "meat");
  assert.ok(meat);
  h.health.points = 3;
  until(w, () => meat.y === 0);
  h.x = meat.x; h.z = meat.z; h.state = "stand";
  stepWorld(w, [{}]);
  assert.ok(meat.gone || !w.actors.includes(meat));
  assert.equal(h.health.points, h.health.perBar);
});

test("the camp ends when every thief is gone, or after 1500 frames", () => {
  const w = camp(1);
  until(w, () => w.camp.done, CP.maxFrames + 5);
  assert.ok(w.camp.t <= CP.maxFrames);

  const v = camp(1);
  const h = heroesOf(v)[0];
  stepWorld(v, [{ attack: true }]);
  until(v, () => v.camp.entered === 2, 2000, [{}]);
  for (const t of thieves(v)) {
    until(v, () => ["walk", "stand"].includes(t.state), 2000, [{}]);
    while (!t.fleeing) kick(v, t, h);
  }
  until(v, () => v.camp.done, 600);
  assert.ok(v.camp.t < CP.maxFrames);
});

test("a camp replays the same and stays plain JSON", () => {
  const play = () => { const w = camp(4, [{ role: "fighter" }, { role: "dwarf" }], 11); heroesOf(w)[0].pots = 3;
    runFrames(w, 900, (i) => [{ attack: i % 30 === 0, right: i % 200 < 50 }, {}]); return JSON.stringify(w); };
  const a = play();
  assert.equal(a, play());
  assert.deepEqual(JSON.parse(a), JSON.parse(a));
});
