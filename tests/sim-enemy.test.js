// Enemy minds: who attacks, spacing, the wrong side, the waiting crowd, dashes, the thrower's weapon.
// Cases from docs/research/enemies.md (movement 13-18, attacks 4-5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { tuning } from "../game/tuning.js";

const E = tuning.enemy;
const hero = (w) => heroesOf(w)[0];
const foes = (w) => w.actors.filter((a) => a.kind === "enemy");
const byId = (w, id) => w.actors.find((a) => a.id === id);

const world = (enemies, opts = {}) => createWorld({ heroes: [{ role: "fighter", x: 400, z: 40 }], enemies, ...opts });

test("13: one hero, four soldiers: the two nearest attack, one each side; the others wait about 140 px out", () => {
  const w = world([
    { kind: "soldierA", x: 470, z: 40 }, { kind: "soldierA", x: 320, z: 40 },
    { kind: "soldierA", x: 560, z: 40 }, { kind: "soldierA", x: 240, z: 40 },
  ]);
  stepWorld(w, [{}]);
  const [a, b, c, d] = foes(w);
  assert.deepEqual([a.mode, b.mode, c.mode, d.mode], ["right", "left", "wait", "wait"]);
  runFrames(w, 400, [{}]);
  const h = hero(w);
  for (const e of [c, d]) {
    if (e.gone || e.mode !== "wait") continue;
    const g = Math.abs(e.x - h.x) + Math.abs(e.z - h.z);
    assert.ok(g > 100 && g < 200, `waiting enemy ${g.toFixed(0)} px out`);
  }
});

test("any number of heroes: each gets up to two attackers, an enemy only one hero", () => {
  const w = createWorld({
    heroes: [{ role: "fighter", x: 200, z: 40 }, { role: "dwarf", x: 600, z: 40 }, { role: "amazon", x: 1000, z: 40 }],
    enemies: [150, 250, 300, 550, 650, 950, 1050, 1100].map((x) => ({ kind: "soldierB", x, z: 40 })),
  });
  stepWorld(w, [{}, {}, {}]);
  const per = {};
  for (const e of foes(w)) if (e.mode !== "wait") per[e.targetId] = (per[e.targetId] ?? 0) + 1;
  assert.deepEqual(per, { p1: 2, p2: 2, p3: 2 });
  assert.equal(foes(w).filter((e) => e.mode === "wait").length, 2);
});

test("14: soldier A variant 0 lined up: attacks at 40 px, backs off at 30, walks in at 60", () => {
  for (const [dx, expect] of [[40, "attack"], [30, "away"], [60, "in"]]) {
    const w = world([{ kind: "soldierA", x: 400 + dx, z: 40 }]);
    stepWorld(w, [{}]);
    const e = foes(w)[0];
    if (expect === "attack") { assert.equal(e.state, "attack"); assert.equal(e.move.name, "doubleSwing"); }
    else if (expect === "away") assert.ok(e.x > 400 + dx, `backed off from ${dx}`);
    else assert.ok(e.x < 400 + dx, `walked in from ${dx}`);
  }
});

test("15: on the wrong side, 50 px away and in the hero's lane: steps out in depth while walking past", () => {
  const w = world([{ kind: "soldierA", x: 450, z: 40 }, { kind: "soldierA", x: 480, z: 40 }]);
  stepWorld(w, [{}]);
  const e = foes(w)[0];
  assert.equal(e.mode, "left");
  const z0 = e.z;
  runFrames(w, 10, [{}]);
  assert.ok(e.x < 450, "walking past");
  assert.ok(Math.abs(e.z - z0) > 2, "stepping out of the lane");
});

test("16: on the wrong side, 100 px away and 12 px off in depth: rushes 2 px/frame to 30 px past", () => {
  const w = world([{ kind: "soldierA", x: 500, z: 52 }, { kind: "soldierA", x: 520, z: 40 }]);
  stepWorld(w, [{}]);
  const e = foes(w)[0];
  assert.equal(e.mode, "left");
  assert.equal(e.state, "rush");
  const x0 = e.x;
  stepWorld(w, [{}]);
  assert.equal(x0 - e.x, E.movement.wrongSide.rushSpeed);
  for (let i = 0; i < 100 && e.state === "rush"; i++) stepWorld(w, [{}]);
  assert.equal(e.x, 400 - E.movement.wrongSide.rushPast);
});

test("17: hard and easy move the same", () => {
  const trace = (difficulty) => {
    const w = world([{ kind: "soldierA", x: 520, z: 60 }, { kind: "soldierB", x: 300, z: 20 }], { difficulty });
    const out = [];
    for (let i = 0; i < 120; i++) { stepWorld(w, [{}]); out.push(foes(w).map((e) => [e.x, e.z, e.state])); }
    return out;
  };
  assert.deepEqual(trace("hard"), trace("easy"));
});

test("18: attackers stand still on a hero blinking after a respawn", () => {
  const w = world([{ kind: "soldierA", x: 470, z: 50 }]);
  hero(w).invincible = 60;
  stepWorld(w, [{}]);
  const e = foes(w)[0], x0 = e.x, z0 = e.z;
  runFrames(w, 30, [{}]);
  assert.deepEqual([e.x, e.z, e.state], [x0, z0, "stand"]);
});

test("a soldier's double swing hits on its frames: 2 each, the hero flinches", () => {
  const w = world([{ kind: "soldierA", x: 440, z: 40 }]);
  const h = hero(w), T = { hits: E.hitsByVariant.soldierA.anim5[0].hits };
  stepWorld(w, [{}]);
  assert.equal(foes(w)[0].move.name, "doubleSwing");
  const hp0 = h.health.points;
  runFrames(w, T.hits[0][0] - 1, [{}]);
  assert.equal(h.health.points, hp0, "nothing before the first hit");
  stepWorld(w, [{}]);
  assert.equal(hp0 - h.health.points, 2);
  assert.equal(h.state, "hurt");
});

test("5: a soldier lined up and far (a colour that charges from 80) runs at 5 px/frame, leaps from 88 px short, knocks down", () => {
  const w = world([{ kind: "soldierA", variant: 2, x: 520, z: 40 }]);
  const h = hero(w);
  let c = null;
  for (let i = 0; i < 40 && !c; i++) { stepWorld(w, [{}]); if (foes(w)[0].state === "dash") c = foes(w)[0]; }
  assert.ok(c, "charged");
  const x0 = c.x;
  stepWorld(w, [{}]);
  assert.equal(x0 - c.x, E.charge.runSpeed);
  assert.equal(c.y, 0, "no hit box while running");
  for (let i = 0; i < 40 && !c.move?.leaping; i++) stepWorld(w, [{}]);
  assert.ok(c.x - h.x <= E.charge.leapAtShortOfHero + E.charge.runSpeed);
  assert.ok(c.y > 0 || c.vy > 0, "leaping");
  for (let i = 0; i < 60 && c.state === "dash"; i++) stepWorld(w, [{}]);
  assert.ok(["knocked", "down"].includes(h.state), "the leap knocked the hero down");
});

test("7: soldier A variant 2 in reach: hits at frames 21 and 33, acts again at 46", () => {
  const w = world([{ kind: "soldierA", variant: 2, x: 440, z: 40 }]);
  const h = hero(w), hits = [];
  let p = h.health.points, e;
  for (let f = 0; f < 50; f++) {
    stepWorld(w, [{}]);
    e = foes(w)[0];
    if (f === 0) assert.equal(e.move?.name, "doubleSwing");
    if (h.health.points !== p) { hits.push(f); p = h.health.points; }
    h.state = "stand"; h.t = 0; // keep the hero standing so both hits can land
    if (f === 45) assert.equal(e.move, null, "free at 46");
  }
  assert.deepEqual(hits, [21, 33]);
});

test("4: thrower lined up 100 px away throws; the weapon flies 3 px/frame and knocks the hero down", () => {
  const w = world([{ kind: "thrower", x: 500, z: 40 }]);
  stepWorld(w, [{}]);
  const t = foes(w)[0];
  assert.equal(t.move?.name, "throw");
  runFrames(w, E.shot.release[0], [{}]);
  const shot = w.actors.find((a) => a.kind === "shot");
  assert.ok(shot, "weapon thrown");
  const x0 = shot.x;
  stepWorld(w, [{}]);
  assert.equal(x0 - shot.x, E.shot.speed);
  for (let i = 0; i < 60 && hero(w).state !== "knocked"; i++) stepWorld(w, [{}]);
  assert.equal(hero(w).state, "knocked");
  assert.equal(w.actors.some((a) => a.kind === "shot"), false, "weapon gone");
});

test("thrower close: quick swipe under 44 px, double swipe at 44-53", () => {
  for (const [dx, name] of [[40, "quickSwipe"], [50, "doubleSwipe"]]) {
    const w = world([{ kind: "thrower", x: 400 + dx, z: 40 }]);
    stepWorld(w, [{}]);
    assert.equal(foes(w)[0].move?.name, name, `${dx} px`);
  }
});

test("a flinching enemy waits 20 frames before acting again", () => {
  const w = world([{ kind: "soldierA", x: 470, z: 40 }]);
  const e = foes(w)[0];
  e.state = "hurt"; e.t = E.flinchFrames - 1;
  stepWorld(w, [{}]);
  assert.equal(e.state, "stand");
  const x0 = e.x;
  runFrames(w, E.pauseAfterFlinch - 1, [{}]);
  assert.equal(e.x, x0);
  runFrames(w, 2, [{}]);
  assert.notEqual(e.x, x0);
});

test("nobody attacks a hero who is being held", () => {
  const w = world([{ kind: "soldierA", x: 440, z: 40 }, { kind: "giant", x: 380, z: 40, active: false }]);
  const g = foes(w)[1];
  g.move = { name: "grab", t: 0, hits: [[]], victim: hero(w).id };
  Object.assign(hero(w), { state: "held", heldBy: g.id });
  stepWorld(w, [{}]);
  assert.notEqual(foes(w)[0].state, "attack");
});

test("enemy fights replay the same and stay plain JSON", () => {
  const play = () => {
    const w = world([{ kind: "soldierA", x: 520, z: 60 }, { kind: "thrower", x: 250, z: 30 }, { kind: "soldierB", variant: 2, x: 650, z: 20 }]);
    runFrames(w, 600, (i) => [{ attack: i % 9 === 0, right: i % 50 < 20 }]);
    return w;
  };
  const a = play();
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.deepEqual(play(), a);
});
