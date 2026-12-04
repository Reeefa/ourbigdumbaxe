// Attack tests: the button's choice, combo string, grab and throw, damage, flinch and knockdown.
// Cases 5-8 are research's (docs/research/heroes.md); enemy cases 1-2 from enemies.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf, enemiesOf } from "../game/sim/world.js";
import { chooseMove } from "../game/sim/moves.js";
import { damage, makeHealth, applyHit, hittable, overlaps } from "../game/sim/combat.js";
import { tuning } from "../game/tuning.js";

const hero = (w) => heroesOf(w)[0];
const foe = (w, i = 0) => w.actors.filter((a) => a.kind === "enemy")[i];

function setup({ role = "fighter", dx = 30, dz = 0, kind = "soldierA", variant = 0, difficulty = "normal", more = [] } = {}) {
  return createWorld({
    heroes: [{ role, x: 100, z: 40 }],
    enemies: [{ active: false, kind, variant, x: 100 + dx, z: 40 + dz }, ...more],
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

test("grab and throw: power 4 on the grab, held, thrown the chosen way at 4 / 3, lands knocked down", () => {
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
  assert.equal(foe(w).vx, -tuning.move.thrown.flight.x);
  assert.ok(foe(w).vy <= tuning.move.thrown.flight.up && foe(w).vy > 0);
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

test("a light hit flinches an enemy 15 frames, then it stands", () => {
  const w = setup();
  applyHit(w, hero(w), foe(w), { power: 2, type: 1 });
  assert.equal(foe(w).state, "hurt");
  runFrames(w, tuning.enemy.flinchFrames - 1, [{}]);
  assert.equal(foe(w).state, "hurt");
  stepWorld(w, [{}]);
  assert.equal(foe(w).state, "stand");
});

test("15: an enemy knocked down flies 3.5 across and 4 up, lies 60, gets up 20; no hits until then", () => {
  const w = setup();
  const x0 = foe(w).x;
  applyHit(w, hero(w), foe(w), { power: 4, type: 4 });
  assert.equal(foe(w).state, "knocked");
  stepWorld(w, [{}]);
  assert.equal(foe(w).x - x0, tuning.enemy.knockdownFlight.x);
  assert.equal(foe(w).y, tuning.enemy.knockdownFlight.up);
  for (let i = 0; i < 100 && foe(w).state === "knocked"; i++) stepWorld(w, [{}]);
  assert.equal(foe(w).state, "down");
  const before = foe(w).health.points;
  mash(w, 30); // swings pass over a lying enemy
  assert.equal(foe(w).health.points, before);
  runFrames(w, tuning.enemy.lieFrames + tuning.enemy.getUpFrames - 31, [{}]);
  assert.equal(foe(w).state, "getup");
  runFrames(w, 1, [{}]);
  assert.equal(foe(w).state, "stand");
});

test("a hero knocked down flies 2 across (3 in stage 7)", () => {
  for (const [stage, x] of [[1, 2], [7, 3]]) {
    const w = createWorld({ heroes: [{ role: "fighter", x: 100, z: 40 }], enemies: [{ active: false, kind: "soldierA", x: 130, z: 40 }], stage });
    applyHit(w, foe(w), hero(w), { power: 4, type: 4 }, -1);
    assert.equal(hero(w).vx, -x);
  }
});

test("16: a hero knocked down lies 30, gets up 20, then can't be hit for 20 more", () => {
  const w = setup();
  const h = hero(w);
  applyHit(w, foe(w), h, { power: 4, type: 4 }, -1);
  for (let i = 0; i < 100 && h.state === "knocked"; i++) stepWorld(w, [{}]);
  assert.equal(h.state, "down");
  runFrames(w, tuning.score.lieFrames + tuning.score.getUpFrames, [{}]);
  assert.equal(h.state, "stand");
  assert.equal(hittable(h), false);
  runFrames(w, tuning.score.guardAfterGetUp, [{}]);
  assert.equal(hittable(h), true);
});

test("a hero hit with no health left lies down 30 frames, then dies", () => {
  const w = setup();
  const h = hero(w);
  applyHit(w, foe(w), h, { power: 999, type: 1 }, -1);
  for (let i = 0; i < 100 && h.state === "knocked"; i++) stepWorld(w, [{}]);
  assert.equal(h.state, "down");
  runFrames(w, tuning.score.lieFrames - 1, [{}]);
  assert.equal(h.state, "down");
  stepWorld(w, [{}]);
  assert.equal(h.state, "dead");
});

test("13: depth gap 7 hits, 8 doesn't; grab at 11 lands, 12 doesn't", () => {
  for (const [dz, hits] of [[7, true], [8, false]]) {
    const w = setup({ dx: 30, dz });
    mash(w, 30);
    assert.equal(foe(w).health.points < 8 || foe(w).health.bars < 2, hits, `dz ${dz}`);
  }
  const box = { x: 0, y: 0, z: 0, hw: 10, hh: 10 }, body = (z) => ({ x: 0, y: 0, z, hw: 10, hh: 10 });
  assert.equal(overlaps(box, body(11), tuning.move.grabHitDepth), true);
  assert.equal(overlaps(box, body(12), tuning.move.grabHitDepth), false);
  assert.equal(overlaps({ ...box, x: 20 }, body(0)), false, "touching edges don't hit");
});

test("14: a slash lands once; the flinching enemy isn't hit again by the same swing", () => {
  const w = setup({ dx: 30 });
  stepWorld(w, [{ attack: true }]);
  runFrames(w, tuning.move.moves.slash.frames.fighter, [{}]);
  assert.equal(foe(w).health.points, 6);
});

test("17: a thrown enemy knocks down another it flies into, for 8; it takes nothing landing", () => {
  const w = setup({ dx: 15, variant: 3, more: [{ active: false, kind: "soldierA", variant: 3, x: 160, z: 40 }] });
  const [a, b] = [foe(w, 0), foe(w, 1)];
  Object.assign(hero(w).combo, { count: 1, lastHitFrame: 0, targetId: a.id });
  stepWorld(w, [{ attack: true }]);
  assert.equal(a.state, "held");
  const afterGrab = a.health.points;
  runFrames(w, 60, [{}]);
  assert.equal(a.health.points, afterGrab, "no landing damage");
  assert.deepEqual([b.health.bars, b.health.points], [2, 8], "8 points = one bar gone");
  assert.ok(["knocked", "down"].includes(b.state), b.state);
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
  const w = setup({ dx: 30, more: [{ active: false, kind: "soldierB", x: 136, z: 44 }] });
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
  const play = () => { const w = setup({ more: [{ active: false, kind: "thrower", x: 140, z: 30 }] }); mash(w, 300, { right: false }); return w; };
  const a = play();
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.deepEqual(play(), a);
});

test("11 and 12: a fighter's slash lands on frame 3, an amazon's jab on frame 0", () => {
  const firstHit = (role, combo) => {
    const w = setup({ role, dx: 30 });
    if (combo) Object.assign(hero(w).combo, combo(w));
    const p0 = foe(w).health.points;
    for (let f = 0; f < 20; f++) {
      stepWorld(w, [{ attack: f === 0 }]);
      if (foe(w).health.points !== p0) return f;
    }
    return -1;
  };
  assert.equal(firstHit("fighter"), 3);
  // A jab comes when the target is out of reach after a hit; put it at 46 px.
  const w = setup({ role: "amazon", dx: 46 });
  Object.assign(hero(w).combo, { count: 1, lastHitFrame: 0, targetId: foe(w).id, alt: false });
  const p0 = foe(w).health.points;
  stepWorld(w, [{ attack: true }]);
  assert.equal(hero(w).move.name, "jab");
  assert.notEqual(foe(w).health.points, p0, "jab hits on its first frame");
});
