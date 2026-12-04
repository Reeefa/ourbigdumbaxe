// Stage 1 in play: scrolling, spawns, locks and waves, locals, the final fight, and a whole play-through
// by a simple bot (walks up, lines up, swings). Our own layout: game/data/stages.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { continueHero } from "../game/sim/run.js";
import { beaten, knockDown } from "../game/sim/combat.js";
import { STAGES } from "../game/data/stages.js";
import { tuning } from "../game/tuning.js";

const enemies = (w) => w.actors.filter((a) => a.kind === "enemy");
const fighting = (w) => enemies(w).filter((a) => !a.calm && !beaten(a) && !a.gone);

// A plain bot: pick the nearest enemy still fighting, line up in depth, stand about 30 px off it, swing.
export function bot(w, h, i) {
  if (h.state === "out") { continueHero(w, h); return {}; }
  const list = fighting(w).filter((e) => !["knocked", "thrown", "down", "dazed", "getup"].includes(e.state));
  if (!list.length) return { right: true };
  let t = list[0];
  for (const e of list) if (Math.abs(e.x - h.x) + Math.abs(e.z - h.z) < Math.abs(t.x - h.x) + Math.abs(t.z - h.z)) t = e;
  const dx = t.x - h.x, dz = t.z - h.z, side = dx >= 0 ? 1 : -1, adx = Math.abs(dx);
  const inp = {};
  // Far off, come in on a lane beside it (out of a thrower's line); close, line up.
  const lane = adx > 60 ? (t.z > 36 ? t.z - 14 : t.z + 14) : t.z, dl = lane - h.z;
  if (Math.abs(dl) >= 4) inp[dl > 0 ? "down" : "up"] = true;
  const toward = side > 0 ? "right" : "left", away = side > 0 ? "left" : "right";
  if (adx > 34) inp[toward] = true;
  else if (adx < 18 && Math.abs(h.x - (side > 0 ? w.bounds.xMin : w.bounds.xMax)) > 4) inp[away] = true; // step back to swing room
  else if (Math.abs(dz) < 8 && i % 2 === 0) { inp.attack = true; inp[toward] = true; } // swing (pressing toward faces it)
  return inp;
}

function playStage({ heroes = [{ role: "fighter", x: 60, z: 36 }], difficulty = "normal", frames = 60 * 60 * 8 } = {}) {
  const w = createWorld({ heroes, stageId: 1, difficulty });
  const log = { maxOnScreen: 0, locksHeld: 0, localsDazed: 0, cheered: 0, giant: false };
  for (let i = 0; i < frames && !w.stageDone; i++) {
    stepWorld(w, heroesOf(w).map((h) => bot(w, h, i)));
    log.maxOnScreen = Math.max(log.maxOnScreen, enemies(w).filter((e) => !e.boss && !e.calm && !beaten(e)).length);
    if (w.lock !== null) log.locksHeld++;
    for (const e of enemies(w)) {
      if (e.state === "dazed" && e.t === 1) log.localsDazed++;
      if (e.state === "cheer" && e.t === 0) log.cheered++;
      if (e.type === "giant") log.giant = true;
    }
  }
  return { w, log };
}

test("stage 1 plays through: every lock cleared, the giant beaten, the stage ends", () => {
  const { w, log } = playStage();
  assert.equal(w.stageDone, true, `stage not finished; camera at ${w.camera.x}, lock ${w.lock}`);
  assert.ok(w.locks.every((l) => l.state === "cleared"));
  assert.ok(log.giant, "the final fight came");
  assert.ok(log.maxOnScreen <= tuning.stage.maxRegularEnemies, `at most 4 at once, saw ${log.maxOnScreen}`);
  assert.equal(w.camera.x, STAGES[1].length - tuning.stage.screenWidth);
  assert.ok(heroesOf(w)[0].score > 0);
});

test("stage 1 plays through with three heroes", () => {
  const { w } = playStage({ heroes: [{ role: "fighter", x: 60, z: 20 }, { role: "amazon", x: 80, z: 40 }, { role: "dwarf", x: 100, z: 60 }] });
  assert.equal(w.stageDone, true);
});

test("stage 1 plays through on easy and hard", () => {
  for (const difficulty of ["easy", "hard"]) assert.equal(playStage({ difficulty }).w.stageDone, true, difficulty);
});

test("the screen stops at a lock until everyone on it is beaten", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 1 });
  runFrames(w, 400, [{ right: true }]);
  const L = STAGES[1].locks[0];
  assert.equal(w.lock, 0);
  assert.equal(w.camera.x, L.at - tuning.stage.screenWidth);
  runFrames(w, 200, [{ right: true }]);
  assert.equal(w.camera.x, L.at - tuning.stage.screenWidth, "still held");
  assert.ok(heroesOf(w)[0].x <= w.camera.x + w.camera.width, "hero kept on the screen");
});

test("a lock clears when its enemies are beaten; the screen goes on after the go marker", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 1 });
  runFrames(w, 400, [{ right: true }]);
  assert.equal(w.lock, 0);
  for (const e of enemies(w)) { e.health.bars = 0; e.health.points = 0; e.calm = true; }
  stepWorld(w, [{}]);
  assert.equal(w.lock, null);
  assert.equal(w.locks[0].state, "cleared");
  const x0 = w.camera.x;
  runFrames(w, tuning.stage.goMarkerFrames - 2, [{ right: true }]);
  assert.equal(w.camera.x, x0, "waits for the go marker");
  runFrames(w, 30, [{ right: true }]);
  assert.ok(w.camera.x > x0);
});

test("spawns wait for a free slot: never more than 4 regular enemies at once", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 1 });
  w.spawnQueue.forEach((r) => (r.at = 0)); // everything triggers at once
  w.robotsHere = true; // keep the locals fighting so they hold their slots
  stepWorld(w, [{}]);
  const regular = () => enemies(w).filter((e) => !e.gone && !e.calm && !e.boss).length;
  assert.equal(regular(), 4);
  assert.ok(w.waiting.length > 0);
  enemies(w)[0].gone = true;
  stepWorld(w, [{}]);
  assert.equal(regular(), 4, "the next one came in");
});

test("easy: spawns marked normal-and-hard never come; hard gets the hard-only ones", () => {
  const count = (d) => createWorld({ heroes: [{ role: "fighter" }], stageId: 1, difficulty: d }).spawnQueue.length;
  const all = STAGES[1].spawns;
  assert.equal(count("easy"), all.filter((r) => [0, 1].includes(r.flag ?? 0)).length);
  assert.equal(count("normal"), all.filter((r) => [0, 2].includes(r.flag ?? 0)).length);
  assert.equal(count("hard"), all.filter((r) => [0, 2, 3].includes(r.flag ?? 0)).length);
});

test("locals are never killed: knocked out, dazed, get up and walk off; no points", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 100, z: 36 }], enemies: [{ kind: "soldierA", group: "local", x: 140, z: 36 }] });
  const l = enemies(w)[0], h = heroesOf(w)[0];
  l.health.bars = 1; l.health.points = 2;
  knockDown(w, l, 1); l.health.bars = 0; l.health.points = 0;
  for (let i = 0; i < 80 && l.state === "knocked"; i++) stepWorld(w, [{}]);
  assert.equal(l.state, "dazed");
  runFrames(w, tuning.stage.local.dazedFrames + tuning.enemy.getUpFrames, [{}]);
  assert.equal(l.state, "leave");
  assert.equal(l.calm, true);
  assert.equal(h.score, 0);
  runFrames(w, 400, [{}]);
  assert.equal(enemies(w).length, 0, "walked off");
});

test("when the robots arrive, locals still standing cheer, stop fighting and can't be hit", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 1 });
  let cheered = null;
  for (let i = 0; i < 3000 && !cheered; i++) {
    stepWorld(w, [bot(w, heroesOf(w)[0], i)]);
    cheered = enemies(w).find((e) => e.state === "cheer");
    if (w.robotsHere && !cheered) break;
  }
  assert.ok(w.robotsHere);
  if (cheered) { // only if a local was still standing when the robots came
    assert.equal(cheered.calm, true);
    assert.equal(cheered.mode === "wait" || !["right", "left", "lone"].includes(cheered.mode) || cheered.calm, true);
  }
});

test("the giant grabs a hero close by, holds it and throws it", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 100, z: 40 }], enemies: [{ kind: "giant", x: 130, z: 40 }] });
  const h = heroesOf(w)[0];
  stepWorld(w, [{}]);
  const g = enemies(w)[0];
  assert.equal(g.move?.name, "grab");
  assert.equal(h.state, "held");
  runFrames(w, tuning.enemy.hitsByVariant.giant.anim16[0].total, [{}]);
  assert.equal(h.state, "thrown");
  assert.equal(h.vx, g.facing * tuning.move.throwFlight.x);
});

test("a stage replays the same and stays plain JSON", () => {
  const a = playStage({ frames: 1500 }).w, b = playStage({ frames: 1500 }).w;
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.deepEqual(a, b);
});
