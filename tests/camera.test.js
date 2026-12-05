// The shared screen: scrolling forward at 1 px/frame while the heroes' midpoint is right of the middle and they
// are under 224 px apart (research: modes.md "Screen locks and the camera", cases 5-6; three players: leftmost
// and rightmost hero).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, heroesOf } from "../game/sim/world.js";
import { tuning } from "../game/tuning.js";

const T = tuning.stage;

// A stage 3 world with nobody coming, heroes at these screen x positions, the camera at 100.
function world(xs) {
  const w = createWorld({ heroes: xs.map((_, i) => ({ role: ["fighter", "amazon", "dwarf"][i], z: 20 + i * 20 })), stageId: 3 }); // first lock at 560: room to scroll
  w.spawnQueue = []; w.camera.x = 100; w.bounds.xMin = 108; w.bounds.xMax = 412;
  heroesOf(w).forEach((h, i) => { h.x = 100 + xs[i]; });
  return w;
}
const still = (w) => heroesOf(w).map(() => ({}));

test("one player right of the middle: the screen scrolls 1 px a frame; left of it, it doesn't", () => {
  const w = world([200]);
  stepWorld(w, still(w));
  assert.equal(w.camera.x, 100 + T.scrollSpeed);
  const v = world([150]);
  stepWorld(v, still(v));
  assert.equal(v.camera.x, 100);
});

test("5: heroes at screen x 100 and 250: midpoint 175, gap 150: the screen scrolls 1 px a frame", () => {
  const w = world([100, 250]);
  for (let i = 0; i < 10; i++) stepWorld(w, still(w));
  assert.equal(w.camera.x, 110);
});

test("6: heroes at screen x 20 and 260: gap 240: no scrolling; the right hero stops at the edge", () => {
  const w = world([20, 260]);
  for (let i = 0; i < 200; i++) stepWorld(w, heroesOf(w).map((_, n) => (n === 1 ? { right: true } : {})));
  assert.equal(w.camera.x, 100);
  assert.ok(heroesOf(w)[1].x <= w.camera.x + w.camera.width);
});

test("the screen never scrolls back, and a hero behind holds it", () => {
  const w = world([60, 300]);
  for (let i = 0; i < 60; i++) stepWorld(w, heroesOf(w).map((_, n) => (n === 0 ? { left: true } : {})));
  assert.equal(w.camera.x, 100);
});

test("three players: the leftmost and rightmost decide", () => {
  const a = world([150, 160, 250]); // midpoint 200, spread 100: scrolls
  stepWorld(a, still(a));
  assert.equal(a.camera.x, 101);
  const b = world([10, 300, 300]); // spread 290: holds
  stepWorld(b, still(b));
  assert.equal(b.camera.x, 100);
});

test("the screen stops at the next lock", () => {
  const w = world([250]);
  const lock = w.locks[0].at;
  w.camera.x = lock - w.camera.width - 2;
  heroesOf(w)[0].x = w.camera.x + 250;
  for (let i = 0; i < 10; i++) stepWorld(w, still(w));
  assert.equal(w.camera.x, lock - w.camera.width);
  assert.notEqual(w.locks[0].state, "ahead"); // engaged (and, with nobody on it, cleared)
});
