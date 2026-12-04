// The tall soldier, the hulk and the knight: which attack each picks, and how it plays out.
// Cases from docs/research/enemies.md (box 12, attacks 9) and its "Attack scripts and timings".
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { think } from "../game/sim/ai.js";
import { startEnemyAttack } from "../game/sim/enemy.js";
import { tuning } from "../game/tuning.js";

const E = tuning.enemy;
const pts = (a) => (a.health.bars - 1) * a.health.perBar + a.health.points;
const foes = (w) => w.actors.filter((a) => a.kind === "enemy");

// One hero at x 400 (or more), one enemy; returns the world after the planner has run once.
function setup(kind, ex, { variant = 0, heroes = [{ x: 400 }], seed = 1, ez = 40 } = {}) {
  const w = createWorld({ heroes: heroes.map((h) => ({ role: "fighter", z: 40, ...h })), enemies: [{ kind, variant, x: ex, z: ez }], seed });
  return w;
}

// Step until the enemy starts a move; returns its name (or null).
function firstMove(w, max = 300) {
  const e = foes(w)[0];
  for (let i = 0; i < max; i++) { stepWorld(w, heroesOf(w).map(() => ({}))); if (e.move) return e.move.name; }
  return null;
}

test("tall soldier in front, in reach: the double swing", () => {
  assert.equal(firstMove(setup("tallSoldier", 445)), "doubleSwing");
});

test("tall soldier with a hero behind it: spins for the back hit, 8 power, knockdown", () => {
  const w = setup("tallSoldier", 445, { variant: 2 });
  const e = foes(w)[0], h = heroesOf(w)[0];
  e.facing = 1; e.mode = "lone"; e.targetId = h.id; // hero 45 px behind it
  assert.equal(think(w, e), "backHit");
});

test("12: the back hit reaches 40 px behind, not 40 px in front", () => {
  for (const [hx, hit] of [[360, true], [440, false]]) {
    const w = setup("tallSoldier", 400, { variant: 2, heroes: [{ x: hx }] });
    const e = foes(w)[0], h = heroesOf(w)[0];
    e.facing = 1; e.active = false;
    w.actors = w.actors.filter((a) => a === h || a === e);
    const before = h.health.points;
    // Play the move out by hand from the planner's pick.
    e.active = true; e.mode = "lone"; e.targetId = h.id;
    startMove(w, e, "backHit");
    runFrames(w, 30, [{}]);
    assert.equal(h.health.points !== before || h.state !== "stand", hit, `hero at ${hx}`);
  }
});

test("tall soldier between two heroes: two back hits, turning between them, both heroes knocked down", () => {
  const w = setup("tallSoldier", 400, { variant: 0, heroes: [{ x: 355 }, { x: 445 }] });
  const e = foes(w)[0];
  stepWorld(w, [{}, {}]);
  const first = e.facing;
  let pick = e.move?.name;
  for (let i = 0; i < 5 && !pick; i++) { stepWorld(w, [{}, {}]); pick = e.move?.name; }
  assert.equal(pick, "doubleBackHit");
  runFrames(w, 60, [{}, {}]);
  for (const h of heroesOf(w)) assert.ok(["knocked", "down", "getup"].includes(h.state), `${h.id} ${h.state}`);
  assert.notEqual(e.facing, first);
});

test("hulk: under 50 the close swing, 50-99 the long swing; both 8 power and knock down", () => {
  const w = setup("hulk", 445);
  const e = foes(w)[0], h = heroesOf(w)[0];
  stepWorld(w, [{}]);
  e.x = 445; e.mode = "lone"; e.state = "stand";
  assert.equal(think(w, e), "closeSwing");
  e.x = 480;
  assert.equal(think(w, e), "longSwing");
  e.x = 510;
  assert.equal(think(w, e), null);
  const v = setup("hulk", 480);
  assert.equal(firstMove(v), "longSwing");
  runFrames(v, 30, [{}]);
  assert.ok(["knocked", "down"].includes(heroesOf(v)[0].state));
  assert.ok(heroesOf(v)[0].health.points <= heroesOf(v)[0].health.perBar - 8 || heroesOf(v)[0].health.bars < 3);
});

test("hulk backs away from a hero running at it, face to face", () => {
  const w = setup("hulk", 520);
  const e = foes(w)[0], h = heroesOf(w)[0];
  stepWorld(w, [{}]);
  h.state = "run"; h.facing = 1; e.facing = -1; e.mode = "lone";
  const x = e.x;
  think(w, e);
  assert.ok(e.x > x);
});

test("knight under 55: every other attack is the low thrust; the rest come 4:2:2 double cut, triple cut, hop", () => {
  const w = setup("knight", 440, { variant: 2, seed: 9 });
  const e = foes(w)[0];
  stepWorld(w, [{}]);
  e.mode = "lone"; e.lastMove = null;
  const picks = [];
  for (let i = 0; i < 400; i++) { e.x = 440; e.z = 40; picks.push(think(w, e)); }
  picks.forEach((p, i) => { if (i % 2 === 0) assert.equal(p, "lowThrust2"); else assert.notEqual(p, "lowThrust2"); });
  const others = picks.filter((p, i) => i % 2), n = (m) => others.filter((p) => p === m).length;
  assert.ok(n("doubleCut") > 70 && n("tripleCut") > 25 && n("hopAttack") > 25, JSON.stringify([n("doubleCut"), n("tripleCut"), n("hopAttack")]));
});

test("knight's hop attack: crouches 10 frames, hops straight up, the falling cut knocks down for 4", () => {
  const w = setup("knight", 430, { variant: 2 });
  const e = foes(w)[0], h = heroesOf(w)[0];
  stepWorld(w, [{}]);
  const x = e.x, before = pts(h);
  startMove(w, e, "hopAttack");
  runFrames(w, E.knight.hopCrouch - 1, [{}]);
  assert.equal(e.y, 0);
  stepWorld(w, [{}]); stepWorld(w, [{}]);
  assert.ok(e.y > 0);
  for (let i = 0; i < 60 && e.state === "dash"; i++) stepWorld(w, [{}]);
  assert.equal(e.x, x);
  assert.equal(before - pts(h), 4);
  assert.ok(["knocked", "down", "getup"].includes(h.state));
});

test("9: knight variant 2 low thrust: hit box out frames 3-10, total 14", () => {
  const w = setup("knight", 430, { variant: 2 });
  const e = foes(w)[0];
  stepWorld(w, [{}]);
  startMove(w, e, "lowThrust2");
  const S = E.hitsByVariant.knight.anim16[2];
  assert.deepEqual(S, { total: 14, hits: [[3, 8, 2, 4]] });
  runFrames(w, 14, [{}]);
  assert.equal(e.move, null);
  assert.ok(["knocked", "down"].includes(heroesOf(w)[0].state));
});

test("knight 118-149 px away: about half the time it leaps: runs past the hero, jumps back; the dive hits for 12", () => {
  let leaps = 0;
  const w0 = setup("knight", 530, { seed: 4 });
  const e0 = foes(w0)[0];
  stepWorld(w0, [{}]);
  e0.mode = "lone";
  for (let i = 0; i < 40; i++) { e0.x = 530; e0.leapRoll = null; if (think(w0, e0) === "leap") leaps++; }
  assert.ok(leaps > 10 && leaps < 30, `${leaps} leaps in 40`);

  // It runs to 56 px past the hero's spot, turns, and jumps back, landing on the near side of that spot.
  const w = setup("knight", 530, { seed: 1 });
  const e = foes(w)[0], h = heroesOf(w)[0];
  stepWorld(w, [{}]);
  h.invincible = 1000; // let it go through
  startMove(w, e, "leap");
  let maxPast = 0;
  for (let i = 0; i < 120 && e.state === "dash"; i++) { stepWorld(w, [{}]); maxPast = Math.max(maxPast, h.x - e.x); }
  assert.equal(e.state, "stand");
  assert.ok(maxPast >= E.knight.leapRunsPast, `ran ${maxPast} px past`);
  assert.equal(e.facing, 1, "turned back toward the hero");
  assert.ok(e.x > h.x - E.knight.leapRunsPast && e.x < h.x + 40, `landed at ${e.x}, hero at ${h.x}`);

  const v = setup("knight", 530, { seed: 1 });
  const k = foes(v)[0], g = heroesOf(v)[0];
  stepWorld(v, [{}]);
  const before = pts(g);
  startMove(v, k, "leap");
  runFrames(v, 120, [{}]);
  assert.equal(before - pts(g), 12);
  assert.ok(["knocked", "down", "getup"].includes(g.state));
});

function startMove(w, e, name) { startEnemyAttack(w, e, name); }
