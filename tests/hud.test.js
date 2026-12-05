// HUD: the plain logic in game/screens/hud.js, fed from fight's real world.
import test from "node:test";
import assert from "node:assert/strict";
import { healthCells, potCells, scoreText, hudPlayer, hudView, isLow } from "../game/screens/hud.js";
import { createWorld } from "../game/sim/world.js";
import { damage } from "../game/sim/combat.js";
import tuning from "../game/tuning.js";

test("health bars: full bars, the current bar part full, lost bars as empty boxes", () => {
  assert.deepEqual(healthCells({ bars: 3, points: 16, perBar: 16 }, 3), [1, 1, 1]);
  assert.deepEqual(healthCells({ bars: 2, points: 4, perBar: 16 }, 3), [1, 0.25, 0]);
  assert.deepEqual(healthCells({ bars: 0, points: 0, perBar: 16 }, 4), [0, 0, 0, 0]);
  // Food above the option shows the extra bar.
  assert.deepEqual(healthCells({ bars: 4, points: 8, perBar: 16 }, 3), [1, 1, 1, 0.5]);
});

test("health follows fight's damage: a 6-power hit on a hero with 1 bar and 4 points empties it", () => {
  const h = { bars: 1, points: 4, perBar: 16 };
  damage(h, 6);
  assert.deepEqual(healthCells(h, 3), [0, 0, 0]);
});

test("pots: one slot per pot the hero can hold; the level being chosen lights up", () => {
  assert.deepEqual(potCells(2, 4), ["full", "full", "empty", "empty"]);
  assert.deepEqual(potCells(3, 5, 2), ["lit", "lit", "full", "empty", "empty"]);
  assert.deepEqual(potCells(2, 4, 9), ["lit", "lit", "empty", "empty"]); // can't pass the pots held
  assert.equal(potCells(0, tuning.magic.potCap.amazon).length, 8);
});

test("score and low health", () => {
  assert.equal(scoreText(1234.7), "1234");
  assert.equal(scoreText(-5), "0");
  assert.equal(isLow({ bars: 1, points: 16 }), true);
  assert.equal(isLow({ bars: 2, points: 1 }), false);
});

test("a fresh one-player world: Joe with the default bars, 3 lives, no pots yet", () => {
  const w = createWorld({ heroes: [{ role: "amazon" }] });
  const settings = { mode: "story", players: 1, heroes: [{ id: "joe", role: "amazon" }], bars: 3 };
  const [p] = hudView(w, settings);
  assert.equal(p.name, "Joe");
  assert.equal(p.slot, 1);
  assert.deepEqual(p.health, [1, 1, 1]);
  assert.equal(p.lives, tuning.score.startLives);
  assert.equal(p.pots.length, 8);
  assert.equal(p.score, "0");
  assert.equal(p.low, false);
  assert.equal(p.out, false);
});

test("two players, read from the fields fight will add", () => {
  const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }] });
  const [a, b] = w.actors;
  Object.assign(a, { pots: 3, magicLevel: 2, score: 42, lives: 2 });
  Object.assign(b, { pots: 9, lives: 0, health: { bars: 0, points: 0, perBar: 16 } });
  const v = hudView(w, { mode: "story", players: 2, heroes: [{ id: "mike" }, { id: "cretched" }], bars: 3 });
  assert.deepEqual(v.map((p) => p.name), ["Mike", "Cretched"]);
  assert.deepEqual(v[0].pots, ["lit", "lit", "full", "empty", "empty"]);
  assert.equal(v[0].score, "42");
  assert.equal(v[0].lives, 2);
  assert.equal(v[1].pots.filter((c) => c === "full").length, 4); // never more than the cap
  assert.equal(v[1].out, true);
  assert.equal(v[1].low, false); // out, not low
});

test("versus duel shows the duel's bars", () => {
  const w = createWorld({ heroes: [{ role: "fighter" }, { role: "amazon" }] });
  const v = hudView(w, { mode: "duel", versus: true, heroes: [{ id: "mike" }, { id: "joe" }] });
  assert.equal(v[0].health.length, tuning.mode.duelHeroBars);
});

test("without settings the hero's role still finds the name", () => {
  assert.equal(hudPlayer({ role: "dwarf", health: { bars: 3, points: 16, perBar: 16 } }).name, "Cretched");
});

test("three players get three HUDs, in the settings' order", () => {
  const w = createWorld({ heroes: [{ role: "dwarf" }, { role: "fighter" }, { role: "amazon" }] });
  const v = hudView(w, { mode: "story", players: 3, heroes: [{ id: "cretched" }, { id: "mike" }, { id: "joe" }], bars: 3 });
  assert.deepEqual(v.map((p) => [p.slot, p.name]), [[1, "Cretched"], [2, "Mike"], [3, "Joe"]]);
});

test("duel HUD: no pots (no magic in the duel), versus bars", () => {
  const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }] });
  const v = hudView(w, { mode: "duel", versus: true, players: 2, heroes: [{ id: "mike" }, { id: "cretched" }] });
  assert.deepEqual(v.map((p) => p.pots), [[], []]);
  assert.equal(v[0].health.length, tuning.mode.duelHeroBars);
});
