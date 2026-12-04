// Attack tests: the button's choice, combo string, grab and throw, damage, flinch and knockdown.
// Cases 5-8 are research's (docs/research/heroes.md); enemy cases 1-2 from enemies.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf, enemiesOf } from "../game/sim/world.js";
import { chooseMove } from "../game/sim/moves.js";
import { damage, makeHealth, applyHit } from "../game/sim/combat.js";
import { tuning } from "../game/tuning.js";

const hero = (w) => heroesOf(w)[0];
const foe = (w, i = 0) => w.actors.filter((a) => a.kind === "enemy")[i];

function setup({ role = "fighter", dx = 30, dz = 0, kind = "soldierA", variant = 0, difficulty = "normal", more = [] } = {}) {
  return createWorld({
    heroes: [{ role, x: 100, z: 40 }],
    enemies: [{ kind, variant, x: 100 + dx, z: 40 + dz }, ...more],
    difficulty,
  });
}

// Mash attack (press every other frame) for n frames; returns the moves started, in order.
function mash(w, n, extra = {}) {
  const started = [];
  let last = null;
  for (let i = 0; i < n; i++) {
    stepWorld(w, [{ attack: i % 2 === 0, ...extra }]);
    const m = hero(w).move;
    if (m && m !== last && m.t <= 1) started.push(m.name);
    last = m;
  }
  return started;
}

test("5. the usual string on a 2-bar enemy: slash, combo, combo, finisher, ends 1 bar 6 points, knocked down", () => {
  const w = setup();
  const moves = [];
  let prev = null;
  for (let i = 0; i < 200 && foe(w).state !== "knocked"; i++) {
    stepWorld(w, [{ attack: i % 2 === 0 }]);
    const m = hero(w).move;
    if (m && m !== prev) moves.push(m.name);
    prev = m;
  }
  assert.deepEqual(moves, ["slash", "comboHit", "comboHit", "finisher"]);
  assert.deepEqual([foe(w).health.bars, foe(w).health.points], [1, 6]);
  assert.equal(foe(w).state, "knocked");
});

test("enemies 2. on the easier setting a 1-bar soldier falls to the same string and is beaten", () => {
  const w = setup({ difficulty: "easy" });
  assert.equal(foe(w).health.bars, 1);
  for (let i = 0; i < 200 && foe(w).state !== "knocked"; i++) stepWorld(w, [{ attack: i % 2 === 0 }]);
  assert.equal(foe(w).health.bars, 0);
  runFrames(w, 60, [{}]);
  assert.equal(foe(w).state, "dead");
  runFrames(w, tuning.score.deathBlinkFrames + 1, [{}]);
  assert.equal(enemiesOf(w).length, 0, "beaten enemy is gone after the blink");
});

test("6. enemy at distance 30, hit counter 3: the button gives the finisher", () => {
  const w = setup({ dx: 30 });
  Object.assign(hero(w).combo, { count: 3, lastHitFrame: 0, targetId: foe(w).id });
  assert.equal(chooseMove(w, hero(w)), "finisher");
});

test("in range with the counter under 3: combo hit; target bar under 3 points: finisher", () => {
  const w = setup({ dx: 30 });
  Object.assign(hero(w).combo, { count: 1, lastHitFrame: 0, targetId: foe(w).id });
  assert.equal(chooseMove(w, hero(w)), "comboHit");
  foe(w).health.points = 2;
  assert.equal(chooseMove(w, hero(w)), "finisher");
});

test("nothing hit for over 60 frames: back to the slash", () => {
  const w = setup({ dx: 30 });
  Object.assign(hero(w).combo, { count: 2, lastHitFrame: 0, targetId: foe(w).id });
  w.frame = tuning.move.comboWindow + 1;
  assert.equal(chooseMove(w, hero(w)), "slash");
});

test("nobody in range: jab and slash alternate; target bar under 3 points: heavy swing", () => {
  const w = setup({ dx: 80 });
  Object.assign(hero(w).combo, { count: 1, lastHitFrame: 0, targetId: foe(w).id });
  assert.deepEqual([chooseMove(w, hero(w)), chooseMove(w, hero(w)), chooseMove(w, hero(w))], ["jab", "slash", "jab"]);
  foe(w).health.points = 2;
  assert.equal(chooseMove(w, hero(w)), "heavySwing");
});

test("7. enemy at distance 15, same depth, standing, after a hit: grab", () => {
  const w = setup({ dx: 15 });
  Object.assign(hero(w).combo, { count: 1, lastHitFrame: 0, targetId: foe(w).id });
  assert.equal(chooseMove(w, hero(w)), "grab");
  foe(w).z += tuning.move.grabDepth + 1;
  assert.equal(chooseMove(w, hero(w)), "slash", "close but off depth: slash");
});

test("grab and throw: power 4 on the grab, held, thrown the chosen way at 3.25 / 4, lands knocked down", () => {
  const w = setup({ dx: 15, variant: 2 }); // 3 bars
  Object.assign(hero(w).combo, { count: 1, lastHitFrame: 0, targetId: foe(w).id });
  stepWorld(w, [{ attack: true }]);
  assert.equal(hero(w).move.name, "grab");
  assert.equal(foe(w).state, "held");
  assert.deepEqual([foe(w).health.bars, foe(w).health.points], [3, 4]);
  const [seize, hold, heave] = tuning.move.grabPhases;
  runFrames(w, seize + 2, [{ left: true }]); // pick the throw side during the hold
  runFrames(w, hold + heave, [{}]);
  assert.equal(foe(w).state, "thrown");
  assert.equal(foe(w).vx, -tuning.move.throwFlight.x);
  assert.equal(hero(w).state, "stand");
  assert.equal(hero(w).facing, 1, "the hero keeps facing; the throw goes over the shoulder");
  for (let i = 0; i < 100 && foe(w).state === "thrown"; i++) stepWorld(w, [{}]);
  assert.equal(foe(w).state, "down");
  assert.ok(foe(w).x < hero(w).x, "landed on the left");
});

test("grab lasts 12 + 20 + 20 frames", () => {
  const w = setup({ dx: 15 });
  Object.assign(hero(w).combo, { count: 1, lastHitFrame: 0, targetId: foe(w).id });
  let n = 0;
  stepWorld(w, [{ attack: true }]); n++;
  while (hero(w).state === "attack") { stepWorld(w, [{}]); n++; }
  assert.equal(n, tuning.move.grabPhases.reduce((a, b) => a + b));
});

test("8. hero with 1 bar and 4 points takes a 6-power hit: bars 0, beaten", () => {
  const h = makeHealth(1, 16); h.points = 4;
  damage(h, 6);
  assert.deepEqual([h.bars, h.points], [0, 0]);
});

test("damage carries into the next bar", () => {
  const h = makeHealth(3, 8);
  damage(h, 12); // dash-jump thrust: 1.5 enemy bars
  assert.deepEqual([h.bars, h.points], [2, 4]);
  damage(h, 4);  // exactly empties a bar
  assert.deepEqual([h.bars, h.points], [1, 8]);
});

test("a light hit flinches 12 frames, then the enemy stands", () => {
  const w = setup();
  applyHit(w, hero(w), foe(w), { power: 2, type: 1 });
  assert.equal(foe(w).state, "hurt");
  runFrames(w, tuning.score.flinchFrames - 1, [{}]);
  assert.equal(foe(w).state, "hurt");
  stepWorld(w, [{}]);
  assert.equal(foe(w).state, "stand");
});

test("a knockdown flies 2 across and 4 up, lies down, gets up; it can't be hit while down", () => {
  const w = setup();
  const x0 = foe(w).x;
  applyHit(w, hero(w), foe(w), { power: 4, type: 4 });
  assert.equal(foe(w).state, "knocked");
  stepWorld(w, [{}]);
  assert.equal(foe(w).x - x0, tuning.score.knockdownFlight.x);
  assert.equal(foe(w).y, tuning.score.knockdownFlight.up);
  for (let i = 0; i < 100 && foe(w).state === "knocked"; i++) stepWorld(w, [{}]);
  assert.equal(foe(w).state, "down");
  const before = foe(w).health.points;
  mash(w, 30); // swings pass over a lying enemy
  assert.equal(foe(w).health.points, before);
  runFrames(w, tuning.score.lieFrames + tuning.score.getUpFrames, [{}]);
  assert.equal(foe(w).state, "stand");
});

test("knockdown flies 3 across in stage 7", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 100, z: 40 }], enemies: [{ kind: "soldierA", x: 130, z: 40 }], stage: 7 });
  applyHit(w, hero(w), foe(w), { power: 4, type: 4 });
  assert.equal(foe(w).vx, 3);
});

test("hits need the same depth lane: an enemy 20 px away in depth isn't touched", () => {
  const w = setup({ dz: 20 });
  mash(w, 60);
  assert.equal(foe(w).health.points, 8);
});

test("enemies behind the hero aren't hit by a forward swing", () => {
  const w = setup({ dx: -30 });
  mash(w, 40);
  assert.equal(foe(w).health.points, 8);
});

test("one swing can hit two enemies, once each", () => {
  const w = setup({ dx: 30, more: [{ kind: "soldierB", x: 136, z: 44 }] });
  for (let i = 0; i < 12; i++) stepWorld(w, [{ attack: i === 0 }]);
  assert.equal(foe(w, 0).health.points, 6);
  assert.equal(foe(w, 1).health.points, 6);
  assert.equal(hero(w).combo.count, 1, "the counter goes up once per swing");
});

test("every hero's string lands on a soldier in range", () => {
  for (const role of ["amazon", "fighter", "dwarf"]) {
    const w = setup({ role, dx: 30 });
    for (let i = 0; i < 200 && foe(w).state !== "knocked"; i++) stepWorld(w, [{ attack: i % 2 === 0 }]);
    assert.equal(foe(w).state, "knocked", role);
  }
});

test("attacking stands still, and turns to the held direction first", () => {
  const w = setup({ dx: -30 });
  stepWorld(w, [{ attack: true, left: true }]);
  assert.equal(hero(w).facing, -1);
  runFrames(w, 10, [{ left: true }]);
  assert.equal(hero(w).x, 100);
});

test("a fight is plain JSON and replays the same", () => {
  const play = () => { const w = setup({ more: [{ kind: "thrower", x: 140, z: 30 }] }); mash(w, 300, { right: false }); return w; };
  const a = play();
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.deepEqual(play(), a);
});
