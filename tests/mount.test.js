// Beasts: getting on, the beasts' attacks, knocking riders off, free beasts running off, enemy riders.
// Cases from docs/research/mounts.md (1-11).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { createBeast } from "../game/sim/mount.js";
import { applyHit } from "../game/sim/combat.js";
import { tuning } from "../game/tuning.js";

const MT = tuning.mount;
const hero = (w) => heroesOf(w)[0];
const foes = (w) => w.actors.filter((a) => a.kind === "enemy");
const pts = (a) => (a.health.bars - 1) * a.health.perBar + a.health.points;

function setup({ type = "breathBeast", bx = 140, enemies = [] } = {}) {
  const w = createWorld({ heroes: [{ role: "fighter", x: 100, z: 40 }], enemies });
  const b = createBeast(w, { type, x: bx, z: 40, facing: -1 });
  return { w, b };
}

// Walk the hero into the beast and wait for the climb.
function mount(w, b) {
  for (let i = 0; i < 60 && hero(w).state !== "mount"; i++) stepWorld(w, [{ right: true }]);
  runFrames(w, MT.mountFrames, [{}]);
  assert.equal(hero(w).riding, b.id);
}

test("1: walking into a free beast at the same height: riding after 20 frames", () => {
  const { w, b } = setup();
  for (let i = 0; i < 60 && hero(w).state !== "mount"; i++) stepWorld(w, [{ right: true }]);
  assert.equal(hero(w).state, "mount");
  runFrames(w, MT.mountFrames - 1, [{}]);
  assert.notEqual(hero(w).riding, b.id);
  stepWorld(w, [{}]);
  assert.equal(hero(w).riding, b.id);
  assert.equal(b.state, "ridden");
});

test("2: jumping onto a free beast (height differs): no mount", () => {
  const { w, b } = setup({ bx: 150 });
  stepWorld(w, [{ jump: true, right: true }]);
  for (let i = 0; i < 20; i++) { stepWorld(w, [{ right: true }]); assert.notEqual(hero(w).state, "mount"); }
  assert.equal(b.riderId, null);
});

test("the beast goes where its rider goes", () => {
  const { w, b } = setup();
  mount(w, b);
  runFrames(w, 40, [{ right: true }]);
  assert.equal(b.x, hero(w).x);
  assert.equal(b.facing, 1);
});

test("3: a rider hit by a slash is knocked off, no damage; the beast's count goes up", () => {
  const { w, b } = setup();
  mount(w, b);
  const hp = pts(hero(w)), bp = pts(b);
  const e = createWorld({ enemies: [{ kind: "soldierA" }] }).actors.find((a) => a.kind === "enemy");
  applyHit(w, e, hero(w), { power: 2, type: 1 }, 1);
  assert.equal(hero(w).riding, null);
  assert.equal(hero(w).state, "knocked");
  assert.equal(pts(hero(w)), hp);
  assert.equal(pts(b), bp);
  assert.equal(b.knockoffs, 1);
  stepWorld(w, [{}]);
  assert.equal(b.state, "idle");
});

test("4: knocked free 3 times: runs off at 4 px/frame", () => {
  const { w, b } = setup();
  b.knockoffs = 3;
  stepWorld(w, [{}]);
  assert.equal(b.state, "leave");
  const x0 = b.x;
  stepWorld(w, [{}]);
  assert.equal(Math.abs(b.x - x0), MT.runAwaySpeed);
});

test("5 and 8: a free beast with a hero close by never moves or attacks; after 300 frames it runs off", () => {
  const { w, b } = setup({ bx: 300 });
  hero(w).x = 260;
  const x0 = b.x;
  runFrames(w, MT.idleWait - 2, [{}]);
  assert.equal(b.x, x0);
  assert.equal(b.state, "idle");
  assert.equal(pts(hero(w)), 3 * 16);
  runFrames(w, 3, [{}]);
  assert.equal(b.state, "leave");
});

test("6: breath beast breathes at an enemy 100 px ahead at the same depth: 8, knocked down", () => {
  const { w, b } = setup({ enemies: [{ kind: "soldierA", variant: 3, x: 250, z: 40, active: false }] });
  mount(w, b);
  hero(w).x = 150; hero(w).facing = 1;
  stepWorld(w, [{}]);
  const e = foes(w)[0], p0 = pts(e);
  stepWorld(w, [{ attack: true }]);
  assert.equal(b.state, "attack");
  runFrames(w, MT.breathBeast.frames, [{}]);
  assert.equal(p0 - pts(e), MT.power);
  assert.ok(["knocked", "down"].includes(e.state));
  assert.equal(hero(w).state, "stand");
});

test("7: tail beast turns round and hits only what was behind it", () => {
  const { w, b } = setup({ type: "tailBeast", enemies: [
    { kind: "soldierA", variant: 3, x: 110, z: 40, active: false },
    { kind: "soldierA", variant: 3, x: 190, z: 40, active: false },
  ] });
  mount(w, b);
  const h = hero(w);
  h.x = 150; h.facing = 1;
  stepWorld(w, [{}]);
  const [behind, ahead] = foes(w), p = [pts(behind), pts(ahead)];
  stepWorld(w, [{ attack: true }]);
  assert.equal(b.facing, -1, "turned round");
  runFrames(w, MT.tailBeast.frames, [{}]);
  assert.equal(p[0] - pts(behind), 8);
  assert.equal(pts(ahead), p[1]);
});

test("sweep beast sweeps behind, turns, and sweeps the other side", () => {
  const { w, b } = setup({ type: "sweepBeast", enemies: [
    { kind: "soldierA", variant: 3, x: 98, z: 40, active: false },
    { kind: "soldierA", variant: 3, x: 202, z: 40, active: false },
  ] });
  mount(w, b);
  const h = hero(w);
  h.x = 150; h.facing = 1;
  stepWorld(w, [{}]);
  const [left, right] = foes(w), p = [pts(left), pts(right)];
  stepWorld(w, [{ attack: true }]);
  runFrames(w, MT.sweepBeast.frames, [{}]);
  assert.equal(p[0] - pts(left), 8, "behind first");
  assert.equal(p[1] - pts(right), 8, "then the other side");
});

test("9: a free beast on screen: the nearest enemy walks to it at 1.25 and gets on; the other carries on", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 400, z: 40 }], enemies: [
    { kind: "soldierA", x: 300, z: 40 }, { kind: "soldierB", x: 250, z: 40 },
  ] });
  const b = createBeast(w, { type: "breathBeast", x: 200, z: 40 });
  stepWorld(w, [{}]);
  const [near, far] = foes(w);
  // Beast at 200: the soldier B at 250 is nearest.
  assert.equal(far.goingFor, b.id);
  assert.equal(near.goingFor ?? null, null);
  const x0 = far.x;
  stepWorld(w, [{}]);
  assert.ok(Math.abs(Math.abs(far.x - x0) - 1.25) < 1e-9);
  for (let i = 0; i < 80 && far.riding !== b.id; i++) stepWorld(w, [{}]);
  assert.equal(far.riding, b.id);
});

test("10: an enemy on the breath beast lined up 60 px from a hero: the beast breathes for 8", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 200, z: 40 }], enemies: [{ kind: "soldierA", x: 260, z: 40 }] });
  const e = foes(w)[0];
  const b = createBeast(w, { type: "breathBeast", x: 260, z: 40, facing: -1 });
  e.riding = b.id; b.riderId = e.id; b.state = "ridden";
  const h = hero(w), p0 = pts(h);
  let breathed = false;
  for (let i = 0; i < 60 && !breathed; i++) { stepWorld(w, [{}]); breathed = b.state === "attack"; }
  assert.ok(breathed);
  runFrames(w, MT.breathBeast.frames, [{}]);
  assert.equal(p0 - pts(h), MT.power);
});

test("11: an enemy rider hit by a slash: knocked off, no damage; the beast stands free and waits 300 again", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 200, z: 40 }], enemies: [{ kind: "soldierA", x: 230, z: 40, active: false }] });
  const e = foes(w)[0];
  const b = createBeast(w, { type: "tailBeast", x: 230, z: 40 });
  e.riding = b.id; b.riderId = e.id; b.state = "ridden"; b.wait = 10;
  const p0 = pts(e);
  stepWorld(w, [{ attack: true }]);
  runFrames(w, 10, [{}]);
  assert.equal(e.riding, null);
  assert.equal(pts(e), p0);
  assert.equal(b.state, "idle");
  assert.ok(b.wait > MT.idleWait - 15);
});

test("beasts are plain JSON and replay the same", () => {
  const play = () => {
    const w = createWorld({ heroes: [{ role: "fighter", x: 100, z: 40 }], enemies: [{ kind: "soldierA", x: 330, z: 40 }] });
    createBeast(w, { type: "sweepBeast", x: 160, z: 40 });
    runFrames(w, 400, (i) => [{ right: i < 40, attack: i > 60 && i % 7 === 0 }]);
    return w;
  };
  const a = play();
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.deepEqual(play(), a);
});

test("beast hit frames, as research's scripts: tail 6-10; breath out 0-24 with reach by frame; sweep 2-3, 9-10, 15-16, 22-23", () => {
  const H = tuning.mount.attackHits;
  const out = (list) => { const f = new Map(); for (const [s, n, step = 0] of list) for (let i = s; i < s + n; i++) f.set(i, step); return f; };
  assert.deepEqual([...out(H.tailBeast).keys()], [6, 7, 8, 9, 10]);
  const breath = out(H.breathBeast), R = tuning.mount.breathBeast.reach;
  assert.deepEqual([...breath.keys()].sort((a, b) => a - b), Array.from({ length: 25 }, (_, i) => i));
  const reachAt = (f) => R[breath.get(f)];
  assert.deepEqual([0, 2, 3, 6, 7, 8, 9, 18, 19, 22, 24].map(reachAt), [76, 76, 92, 108, 108, 92, 108, 108, 92, 76, 76]);
  assert.deepEqual([...out(H.sweepBeast).keys()], [2, 3, 9, 10, 15, 16, 22, 23]);
});
