// Magic: choosing the level, spending pots, the spell's timeline, who it hits; pickups.
// Cases from docs/research/magic.md (1-10) and stages.md (pickups 4, 5, 7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { spellTimes, collect, dropPickup } from "../game/sim/magic.js";
import { knockDown } from "../game/sim/combat.js";
import { tuning } from "../game/tuning.js";

const MG = tuning.magic;
const hero = (w, i = 0) => heroesOf(w)[i];
const foes = (w) => w.actors.filter((a) => a.kind === "enemy");
const pts = (a) => (a.health.bars - 1) * a.health.perBar + a.health.points;

function world({ role = "fighter", pots = 5, enemies = 2, spendAll = false, heroes, kind = "soldierA", variant = 5 } = {}) {
  const w = createWorld({
    heroes: heroes ?? [{ role, x: 100, z: 40 }],
    enemies: Array.from({ length: enemies }, (_, i) => ({ kind, variant, x: 300 + i * 60, z: 40, active: false })),
  });
  w.magicSpendAll = spendAll;
  for (const h of heroesOf(w)) h.pots = pots;
  return w;
}

// Hold magic for n frames, then let go.
function holdMagic(w, n) { runFrames(w, n, [{ magic: true }]); stepWorld(w, [{}]); }

test("1: amazon with 8 pots, spend-all: casts level 8, every enemy loses 48, pots 0", () => {
  const w = world({ role: "amazon", pots: 8, spendAll: true, kind: "hulk", variant: 2 });
  const p0 = foes(w).map(pts);
  stepWorld(w, [{ magic: true }]);
  assert.equal(w.spell.level, 8);
  assert.equal(hero(w).pots, 0);
  runFrames(w, w.spell.end + 2, [{}]);
  foes(w).forEach((e, i) => assert.equal(p0[i] - pts(e), 48));
  assert.equal(w.spell, null);
});

test("2: fighter with 3 pots holds 25 frames: level 2, power 6, pots 1", () => {
  const w = world({ pots: 3 });
  const p0 = pts(foes(w)[0]);
  runFrames(w, 19, [{ magic: true }]);
  assert.equal(hero(w).magicLevel, 1);
  runFrames(w, 6, [{ magic: true }]);
  assert.equal(hero(w).magicLevel, 2);
  stepWorld(w, [{}]);
  assert.equal(w.spell.level, 2);
  assert.equal(hero(w).pots, 1);
  runFrames(w, w.spell.end + 2, [{}]);
  assert.equal(p0 - pts(foes(w)[0]), 6);
});

test("3: dwarf with 4 pots holds 60 frames: level caps at 4, power 20", () => {
  const w = world({ role: "dwarf", pots: 4 });
  runFrames(w, 60, [{ magic: true }]);
  assert.equal(hero(w).magicLevel, 4);
  stepWorld(w, [{}]);
  assert.equal(w.spell.level, 4);
  assert.equal(MG.power.dwarf[3], 20);
});

test("no pots: nothing happens", () => {
  const w = world({ pots: 0 });
  holdMagic(w, 30);
  assert.equal(w.spell, null);
  assert.equal(hero(w).magicLevel, null);
});

test("4: an enemy with 1 bar of 8 takes a level-2 dwarf spell (8): beaten, and scores triple", () => {
  const w = world({ role: "dwarf", pots: 2, spendAll: true, enemies: 1 });
  const e = foes(w)[0];
  e.health.bars = 1; e.health.points = 8;
  stepWorld(w, [{ magic: true }]);
  runFrames(w, w.spell.end + 2, [{}]);
  assert.equal(e.health.bars, 0);
  assert.equal(hero(w).score, 1 * 1 * tuning.score.magicFinishMultiplier);
  assert.ok(["knocked", "dead"].includes(e.state));
});

test("8: fighter level 4: damage lands at about frame 328, play resumes at about 367", () => {
  const t = spellTimes("fighter", 4);
  assert.equal(t.damageAt, 328);
  assert.equal(t.end, 367);
  const w = world({ pots: 4, spendAll: true });
  const e = foes(w)[0], p0 = pts(e);
  stepWorld(w, [{ magic: true }]); // frame 0 of the spell
  runFrames(w, t.damageAt - 1, [{}]);
  assert.equal(pts(e), p0, "not yet");
  stepWorld(w, [{}]);
  assert.equal(p0 - pts(e), 16);
  assert.equal(e.state, "stand", "frozen until play resumes");
  runFrames(w, t.end - t.damageAt - 1, [{}]);
  assert.equal(w.spell, null);
  assert.equal(e.state, "knocked");
});

test("9: dwarf level 2: damage at about frame 298", () => {
  assert.equal(spellTimes("dwarf", 2).damageAt, 298);
});

test("6 and 10: the other player takes nothing; nobody moves or hits while a spell runs", () => {
  const w = world({ pots: 2, spendAll: true, heroes: [{ role: "fighter", x: 100, z: 40 }, { role: "dwarf", x: 290, z: 40 }] });
  w.actors.find((a) => a.kind === "enemy").active = true;
  const p2 = hero(w, 1), hp = pts(p2), x = p2.x;
  stepWorld(w, [{ magic: true }, {}]);
  runFrames(w, 100, [{}, { right: true, attack: true }]);
  assert.equal(p2.x, x, "frozen");
  assert.equal(pts(p2), hp);
});

test("7: while a spell runs the other player's magic does nothing", () => {
  const w = world({ pots: 2, spendAll: true, heroes: [{ role: "fighter", x: 100, z: 40 }, { role: "dwarf", x: 160, z: 20 }] });
  stepWorld(w, [{ magic: true }, {}]);
  const first = w.spell;
  stepWorld(w, [{}, { magic: true }]);
  assert.equal(w.spell, first);
  assert.equal(hero(w, 1).pots, 2);
});

test("5: fighter at 5 pots picks up a pot: stays 5; a pot adds one below the cap", () => {
  const h = createWorld().actors[0];
  h.pots = 5; collect(h, "pot"); assert.equal(h.pots, 5);
  h.pots = 2; collect(h, "pot"); assert.equal(h.pots, 3);
});

test("4 (pickups): meat at full bars refills the current bar; below, adds a bar", () => {
  const h = createWorld().actors[0];
  h.health.points = 3; collect(h, "meat");
  assert.deepEqual([h.health.bars, h.health.points], [3, 16]);
  h.health.bars = 1; h.health.points = 5; collect(h, "bread");
  assert.deepEqual([h.health.bars, h.health.points], [2, 16]);
});

test("7 (pickups): the thrower drops a pot each knockdown, two in all; walking over one collects it", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 100, z: 40 }], enemies: [{ kind: "thrower", x: 300, z: 40, active: false }] });
  const t = foes(w)[0], h = hero(w);
  h.pots = 0;
  for (let k = 0; k < 3; k++) {
    knockDown(w, t, 1);
    for (let i = 0; i < 200 && t.state !== "stand"; i++) stepWorld(w, [{}]);
  }
  const pots = w.actors.filter((a) => a.kind === "pickup");
  assert.equal(pots.length, 2);
  for (const p of pots) assert.equal(p.y, 0, "landed");
  for (const p of pots) {
    h.x = p.x; h.z = p.z;
    stepWorld(w, [{}]);
  }
  assert.equal(h.pots, 2);
  assert.equal(w.actors.filter((a) => a.kind === "pickup").length, 0);
});

test("stage 1 starts each hero with 1 pot", () => {
  const w = createWorld({ heroes: [{ role: "amazon" }, { role: "dwarf" }], stageId: 1 });
  assert.deepEqual(heroesOf(w).map((h) => h.pots), [1, 1]);
});
