// The duel: the 15-round ladder and the two-player fight.
// Cases from docs/research/modes.md (1-4, 9-11) and "Duel, in full".
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { createDuel, nextRound } from "../game/sim/duel.js";
import { applyHit, beaten, knockDown } from "../game/sim/combat.js";
import { bot } from "./bot.js";
import { tuning } from "../game/tuning.js";

const MD = tuning.mode;
const foes = (w) => w.actors.filter((a) => a.kind === "enemy" && a.duel && !a.gone);
const beasts = (w) => w.actors.filter((a) => a.kind === "beast");

// Beat every enemy of the round at once (and let the world notice).
function winRound(w) {
  for (const e of foes(w)) { e.riding = null; e.health.bars = 0; e.health.points = 0; e.state = "dead"; e.t = 0; }
  for (let i = 0; i < 200 && w.duel.state === "fight"; i++) stepWorld(w, heroesOf(w).map(() => ({})));
  assert.equal(w.duel.state, "won");
}

test("2: round 1: one soldier A with 2 bars; the hero has 10 bars, 1 life, no pots, no continues", () => {
  const w = createDuel({ heroes: [{ role: "fighter" }] });
  const h = heroesOf(w)[0], [e] = foes(w);
  assert.equal(w.duel.round, 1);
  assert.equal(foes(w).length, 1);
  assert.equal(e.type, "soldierA");
  assert.equal(e.health.bars, 2);
  assert.deepEqual([h.health.bars, h.lives, h.pots, h.continues], [10, 1, 0, 0]);
});

test("the arena never scrolls; enemies come in from the sides", () => {
  const w = createDuel({ heroes: [{ role: "dwarf" }] });
  w.duel.round = 3; winRound(w); // jump on to a round with two
  w.duel.round = 3; w.duel.state = "won"; nextRound(w);
  assert.equal(foes(w).length, 2);
  const [a, b] = foes(w);
  assert.ok((a.x > 320 && b.x < 0) || (a.x < 0 && b.x > 320));
  const cam = { ...w.camera };
  runFrames(w, 300, [{ right: true }]);
  assert.deepEqual(w.camera, cam);
});

test("every round's line-up and bars, as research's table", () => {
  const want = ["soldierA", "soldierB", "tallSoldier", "soldierB,soldierB", "soldierA,soldierA", "knight,knight", "soldierA,soldierA", "hulk",
    "tallSoldier,tallSoldier", "giant,giant", "soldierA,soldierA,soldierB", "tallSoldier,tallSoldier", "giant,giant", "knight,knight,knight", "hulk,hulk"];
  const riders = [0, 1, 0, 0, 2, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0];
  const variants = [0, 1, 0, 1, 2, 0, 3, 0, 1, 0, 4, 2, 2, 2, 2]; // research: mode.duelVariants
  const w = createDuel({ heroes: [{ role: "fighter" }] });
  for (let r = 1; r <= 15; r++) {
    assert.equal(w.duel.round, r);
    assert.equal(foes(w).map((e) => e.type).join(","), want[r - 1], `round ${r}`);
    assert.ok(foes(w).every((e) => e.health.bars === MD.duelEnemyBars[r - 1]), `round ${r} bars`);
    assert.equal(foes(w).filter((e) => e.riding).length, riders[r - 1], `round ${r} riders`);
    assert.ok(foes(w).every((e) => e.variant === variants[r - 1]), `round ${r} colour variant`);
    winRound(w);
    nextRound(w);
  }
  assert.equal(w.duel.state, "done");
});

test("4: round 10: two giants with 5 bars each, whatever their usual health", () => {
  const w = createDuel({ heroes: [{ role: "fighter" }], difficulty: "easy" });
  while (w.duel.round < 10) { winRound(w); nextRound(w); }
  assert.deepEqual(foes(w).map((e) => [e.type, e.health.bars]), [["giant", 5], ["giant", 5]]);
});

test("3 and 9: health carries over; each round starts with 1 life and no pots", () => {
  const w = createDuel({ heroes: [{ role: "amazon" }] });
  const h = heroesOf(w)[0];
  h.health.bars = 7;
  winRound(w);
  h.pots = 3; h.lives = 1;
  nextRound(w);
  assert.equal(h.health.bars, 7);
  w.duel.round = 3; winRound(w);
  h.health.bars = 6;
  nextRound(w);
  assert.equal(w.duel.round, 4);
  assert.deepEqual([h.health.bars, h.lives, h.pots], [6, 1, 0]);
  assert.equal(h.state, "stand");
});

test("10: round 15 won with 4 bars: 4 is added to the duel score", () => {
  const w = createDuel({ heroes: [{ role: "fighter" }] });
  const h = heroesOf(w)[0];
  while (w.duel.round < 15) { winRound(w); nextRound(w); }
  const score = h.score;
  h.health.bars = 4;
  winRound(w);
  assert.equal(nextRound(w), false);
  assert.equal(w.duel.state, "done");
  assert.equal(h.score - score, 4);
});

test("losing the one life ends the duel", () => {
  const w = createDuel({ heroes: [{ role: "fighter" }] });
  const h = heroesOf(w)[0];
  h.health.bars = 1; h.health.points = 1;
  applyHit(w, foes(w)[0], h, { power: 8, type: 4 }, 1);
  for (let i = 0; i < 600 && w.duel.state === "fight"; i++) stepWorld(w, [{}]);
  assert.equal(w.duel.state, "lost");
  assert.equal(h.state, "out");
});

test("the bot clears the first rounds of the ladder by itself", () => {
  const w = createDuel({ heroes: [{ role: "fighter" }] });
  const h = heroesOf(w)[0];
  for (let i = 0; i < 60 * 60 * 3 && w.duel.round <= 3 && w.duel.state !== "lost"; i++) {
    stepWorld(w, [bot(w, h, i)]);
    if (w.duel.state === "won") nextRound(w);
  }
  assert.ok(w.duel.round > 3 || w.duel.state === "won", `round ${w.duel.round}, ${w.duel.state}`);
});

test("1: two players in the story: player 1's slash over player 2 does no damage", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 100, z: 40 }, { role: "dwarf", x: 130, z: 40, facing: -1 }] });
  const b = heroesOf(w)[1], before = b.health.points;
  for (let i = 0; i < 30; i++) stepWorld(w, [{ attack: i % 4 === 0 }, {}]);
  assert.equal(b.health.points, before);
  assert.equal(b.state, "stand");
});

test("two-player duel: 10 bars each, no enemies; slashes land on the other hero", () => {
  const w = createDuel({ versus: true, heroes: [{ role: "fighter" }, { role: "dwarf" }] });
  const [a, b] = heroesOf(w);
  assert.equal(foes(w).length, 0);
  assert.deepEqual([a.health.bars, b.health.bars, a.lives, b.lives, a.pots, b.pots], [10, 10, 1, 1, 0, 0]);
  b.x = a.x + 30; b.z = a.z;
  const before = b.health.points;
  for (let i = 0; i < 30; i++) stepWorld(w, [{ attack: i % 4 === 0 }, {}]);
  assert.ok(b.health.points < before || b.health.bars < 10);
});

test("11: two-player duel: player 2's hero loses its life: player 1 wins; no second round", () => {
  const w = createDuel({ versus: true, heroes: [{ role: "fighter" }, { role: "amazon" }] });
  const [a, b] = heroesOf(w);
  b.health.bars = 1; b.health.points = 1;
  applyHit(w, a, b, { power: 4, type: 4 }, 1);
  for (let i = 0; i < 600 && w.duel.state === "fight"; i++) stepWorld(w, [{}, {}]);
  assert.equal(w.duel.state, "over");
  assert.equal(w.duel.winner, a.id);
  assert.equal(nextRound(w), false);
});

test("a duel replays the same and stays plain JSON", () => {
  const play = () => { const w = createDuel({ heroes: [{ role: "dwarf" }], seed: 5 });
    runFrames(w, 900, (i) => [bot(w, heroesOf(w)[0], i)]); return JSON.stringify(w); };
  const a = play();
  assert.equal(a, play());
  assert.deepEqual(JSON.parse(a), JSON.parse(a));
});

test("a hit on the beast a rider sits on knocks the rider off (the dwarf's low slash reaches it)", () => {
  const w = createDuel({ heroes: [{ role: "dwarf" }] });
  winRound(w); nextRound(w); // round 2: a soldier B on the sweep beast
  const [e] = foes(w), h = heroesOf(w)[0];
  assert.ok(e.riding);
  for (let i = 0; i < 1200 && e.riding; i++) stepWorld(w, [bot(w, h, i)]);
  assert.equal(e.riding, null, "knocked off");
});
