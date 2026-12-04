// Controls: the plain logic in game/input.js (no browser needed).
import test from "node:test";
import assert from "node:assert/strict";
import { createReader, emptyRaw, mergeRaw, assignDevices, keysToRaw, padToRaw, touchDir, KEYS, LAYOUTS } from "../game/input.js";
import tuning from "../game/tuning.js";

const raw = (...on) => Object.assign(emptyRaw(), Object.fromEntries(on.map((k) => [k, true])));
const run = (reader, frames) => frames.map((f) => reader.step(f));
const hold = (n, ...on) => Array.from({ length: n }, () => raw(...on));

test("eight ways, and opposite ways cancel", () => {
  const r = createReader();
  assert.deepEqual([r.step(raw("up", "right")).x, r.step(raw("up", "right")).y], [1, -1]);
  const f = r.step(raw("left", "right", "down"));
  assert.deepEqual([f.x, f.y], [0, 1]);
});

test("pressed and released fire once", () => {
  const out = run(createReader(), [raw("attack"), raw("attack"), raw()]);
  assert.deepEqual(out.map((f) => f.pressed.attack), [true, false, false]);
  assert.deepEqual(out.map((f) => f.released.attack), [false, false, true]);
});

test("run: second tap within the window starts a run, held to keep it (research test 3)", () => {
  const w = tuning.hero.runTapWindow;
  const r = createReader();
  const out = run(r, [raw("right"), ...hold(w - 2), raw("right"), ...hold(30, "right")]);
  assert.ok(out.slice(0, w - 1).every((f) => f.run === 0), "not running before the second tap");
  assert.equal(out[w - 1].run, 1, "the second tap starts the run");
  const holding = out.slice(-30);
  assert.ok(holding.every((f) => f.run === 1), "runs for all 30 held frames");
});

test("run: a second tap too late is just a walk", () => {
  const w = tuning.hero.runTapWindow;
  const out = run(createReader(), [raw("left"), ...hold(w + 1), raw("left"), raw("left")]);
  assert.ok(out.every((f) => f.run === 0));
});

test("run: taps the other way don't count, and letting go or turning stops a run", () => {
  assert.ok(run(createReader(), [raw("left"), raw(), raw("right"), raw("right")]).every((f) => f.run === 0));
  const r = createReader();
  const out = run(r, [raw("right"), raw(), raw("right"), raw("right", "up"), raw("left"), raw()]);
  assert.deepEqual(out.map((f) => f.run), [0, 0, 1, 1, 0, 0]);
  // After a stop, a single tap doesn't restart it.
  assert.equal(r.step(raw("right")).run, 0);
});

test("back attack: attack and jump together, and their own presses are cleared", () => {
  const same = createReader().step(raw("attack", "jump"));
  assert.deepEqual([same.back, same.pressed.attack, same.pressed.jump], [true, false, false]);
  const out = run(createReader(), [raw("attack"), raw("attack", "jump"), raw("attack", "jump")]);
  assert.deepEqual(out.map((f) => f.back), [false, true, false]);
  assert.equal(out[0].pressed.attack, true, "the first button alone still counts on its frame");
});

test("magic hold and let go are reported for the rules to time", () => {
  const out = run(createReader(), [raw("magic"), ...hold(40, "magic"), raw()]);
  assert.equal(out[0].pressed.magic, true);
  assert.ok(out.slice(0, 41).every((f) => f.held.magic));
  assert.equal(out.at(-1).released.magic, true);
});

test("frames are plain JSON", () => {
  const f = createReader().step(raw("right", "jump"));
  assert.deepEqual(JSON.parse(JSON.stringify(f)), f);
});

test("gamepads go to players first; the keyboard is shared out", () => {
  assert.deepEqual(assignDevices(1, 0), [{ pad: null, keys: ["a", "b"], touch: true }]);
  assert.deepEqual(assignDevices(1, 1), [{ pad: 0, keys: [], touch: true }]);
  assert.deepEqual(assignDevices(2, 0).map((s) => s.keys), [["a"], ["b"]]);
  const one = assignDevices(2, 1);
  assert.deepEqual(one.map((s) => [s.pad, s.keys, s.touch]), [[0, [], false], [null, ["a", "b"], true]]);
  assert.deepEqual(assignDevices(2, 3).map((s) => s.pad), [0, 1]);
});

test("devices merge: any one holding a button counts", () => {
  const m = mergeRaw(raw("left"), null, raw("attack"));
  assert.deepEqual([m.left, m.attack, m.jump], [true, true, false]);
});

test("keys: set a is WASD with J K L, set b is arrows; layout 0 is magic, attack, jump", () => {
  const a = keysToRaw(new Set(["KeyW", "KeyK"]), KEYS.a, 0);
  assert.deepEqual([a.up, a.attack, a.magic], [true, true, false]);
  assert.equal(keysToRaw(new Set(["KeyJ"]), KEYS.a, 0).magic, true);
  assert.equal(keysToRaw(new Set(["KeyL"]), KEYS.a, 0).jump, true);
  assert.equal(keysToRaw(new Set(["ArrowLeft", "Period"]), KEYS.b, 0).left, true);
  assert.equal(keysToRaw(new Set(["KeyJ"]), KEYS.a, 3).attack, true, "layouts move the actions");
});

test("six layouts, each using every action once", () => {
  assert.equal(LAYOUTS.length, 6);
  for (const l of LAYOUTS) assert.deepEqual([...l].sort(), ["attack", "jump", "magic"]);
  assert.equal(new Set(LAYOUTS.map(String)).size, 6);
});

test("gamepad: d-pad and stick past the dead zone; X A B are the three slots", () => {
  const btns = (...on) => Array.from({ length: 17 }, (_, i) => ({ pressed: on.includes(i) }));
  const p = padToRaw({ buttons: btns(0, 15), axes: [0, 0] }, 0);
  assert.deepEqual([p.right, p.attack], [true, true]);
  assert.equal(padToRaw({ buttons: btns(2), axes: [0, 0] }, 0).magic, true);
  assert.equal(padToRaw({ buttons: btns(1), axes: [0, 0] }, 0).jump, true);
  const s = padToRaw({ buttons: btns(), axes: [-0.7, 0.3] }, 0, tuning.ui.stickDeadZone);
  assert.deepEqual([s.left, s.down], [true, false]);
  assert.deepEqual(padToRaw(null), emptyRaw());
});

test("touch pad: eight ways and a still centre", () => {
  const way = (dx, dy) => Object.entries(touchDir(dx, dy, 10)).filter(([, v]) => v).map(([k]) => k).sort().join("+");
  assert.equal(way(2, 2), "");
  assert.equal(way(50, 0), "right");
  assert.equal(way(0, 50), "down");
  assert.equal(way(-50, 0), "left");
  assert.equal(way(0, -50), "up");
  assert.equal(way(40, -40), "right+up");
  assert.equal(way(-40, 40), "down+left");
});

test("three players: the keyboard seats two, so a third needs a gamepad", async () => {
  const { maxPlayers, seatsFilled, MAX_PLAYERS } = await import("../game/input.js");
  assert.equal(MAX_PLAYERS, 3);
  assert.equal(maxPlayers(0), 2);
  assert.equal(maxPlayers(1), 3);
  assert.equal(maxPlayers(5), 3);
  assert.equal(seatsFilled(3, 0), false);
  assert.equal(seatsFilled(3, 1), true);
  // One pad: player 1 on it, players 2 and 3 on the two key sets (touch to the first without a pad).
  assert.deepEqual(assignDevices(3, 1), [{ pad: 0, keys: [], touch: false }, { pad: null, keys: ["a"], touch: true }, { pad: null, keys: ["b"], touch: false }]);
  assert.deepEqual(assignDevices(3, 3).map((s) => s.pad), [0, 1, 2]);
});
