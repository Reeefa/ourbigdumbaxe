// Lives, the death blink, respawn with invincibility, continues, points and strength.
// Cases are research's (docs/research/rules.md test cases 1-4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { applyHit } from "../game/sim/combat.js";
import { continueHero, finished, strength, pointsFor } from "../game/sim/run.js";
import { tuning } from "../game/tuning.js";

const S = tuning.score;
const hero = (w) => heroesOf(w)[0];
const foe = (w) => w.actors.find((a) => a.kind === "enemy");

// Knock the hero out with one big hit from the enemy, then let it land.
function kill(w) {
  const h = hero(w);
  applyHit(w, foe(w), h, { power: 999, type: 4 }, 1);
  for (let i = 0; i < 100 && h.state !== "dead"; i++) stepWorld(w, [{}]);
  assert.equal(h.state, "dead");
}

const world = (opts = {}) => createWorld({ heroes: [{ role: "fighter", x: 100, z: 40 }], enemies: [{ active: false, kind: "soldierA", x: 300, z: 40 }], ...opts });

test("case 1: Life option 4 starts with 4 bars of 16 points and 3 lives", () => {
  const h = hero(world({ life: 4 }));
  assert.deepEqual(h.health, { bars: 4, points: 16, perBar: 16 });
  assert.equal(h.lives, 3);
  assert.equal(h.continues, 3);
  assert.equal(h.score, 0);
});

test("case 2: a hero with 2 lives dies: blinks 125 frames, 1 life, back with full health, 120 frames unhittable", () => {
  const w = world({ life: 4 }), h = hero(w);
  h.lives = 2;
  kill(w);
  runFrames(w, S.deathBlinkFrames - 2, [{ right: true, attack: true }]);
  assert.equal(h.state, "dead", "no control while blinking");
  runFrames(w, 2, [{}]);
  assert.equal(h.lives, 1);
  assert.equal(h.deaths, 1);
  assert.deepEqual(h.health, { bars: 4, points: 16, perBar: 16 });
  assert.equal(h.state, "stand");
  assert.ok(h.invincible > S.respawnInvincibleFrames - 3);
  runFrames(w, S.respawnInvincibleFrames, [{}]);
  assert.equal(h.invincible, 0);
});

test("invincible heroes can't be hit by moves", async () => {
  const { hittable } = await import("../game/sim/combat.js");
  const w = world(), h = hero(w);
  h.invincible = 10;
  assert.equal(hittable(h), false);
  runFrames(w, 10, [{}]);
  assert.equal(hittable(h), true);
});

test("last life gone: out; a continue gives 3 lives and full health; none left: finished", () => {
  const w = world(), h = hero(w);
  h.lives = 1;
  kill(w);
  runFrames(w, S.deathBlinkFrames, [{}]);
  assert.equal(h.state, "out");
  assert.equal(h.lives, 0);
  runFrames(w, 50, [{ right: true }]);
  assert.equal(h.state, "out", "stays out until a continue");
  assert.equal(finished(h), false);
  assert.equal(continueHero(w, h), true);
  assert.equal(h.continues, S.continues - 1);
  assert.equal(h.lives, S.livesOnContinue);
  assert.deepEqual(h.health, { bars: 3, points: 16, perBar: 16 });
  assert.equal(h.state, "stand");
  h.continues = 0; h.lives = 1;
  kill(w);
  runFrames(w, S.deathBlinkFrames, [{}]);
  assert.equal(continueHero(w, h), false);
  assert.equal(finished(h), true);
});

test("case 3: stage 3 giant beaten by a slash scores 8, by magic 24", () => {
  const w = createWorld({ stage: 3, enemies: [{ active: false, kind: "giant", x: 300 }] });
  const g = foe(w);
  assert.equal(pointsFor(w, g), 8);
  assert.equal(pointsFor(w, g, { magic: true }), 24);
  const h = hero(w);
  applyHit(w, h, g, { power: 999, type: 1 });
  assert.equal(h.score, 8);
  applyHit(w, h, g, { power: 2, type: 1 }); // already beaten: no more points
  assert.equal(h.score, 8);
});

test("each player keeps their own points", () => {
  const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }], enemies: [{ active: false, kind: "soldierA", x: 300 }, { active: false, kind: "knight", x: 320 }] });
  const [p1, p2] = heroesOf(w), [a, b] = w.actors.filter((x) => x.kind === "enemy");
  applyHit(w, p1, a, { power: 999, type: 4 });
  applyHit(w, p2, b, { power: 999, type: 4 });
  assert.equal(p1.score, 1);
  assert.equal(p2.score, 2);
});

test("case 4: 60 points, 2 deaths, Life 3: strength 500 (shows 50.0)", () => {
  assert.equal(strength({ points: 60, deaths: 2, life: 3 }), 500);
  assert.equal(strength({ points: 60, deaths: 0, life: 5 }), 600);
  assert.equal(strength({ points: 60, deaths: 2, life: 4 }), 400);
});
