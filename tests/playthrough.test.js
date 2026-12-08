// The plain bot plays stages 1-7 at every setting with 1, 2 and 3 players, from the walk-in to the stage's end
// (owner, 2026-12-05: stages 1-3 ready for play testing), then the whole run 1 > camp > 2 > camp > 3.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, heroesOf } from "../game/sim/world.js";
import { beaten } from "../game/sim/combat.js";
import { nextStage } from "../game/sim/stage.js";
import { startCamp } from "../game/sim/thief.js";
import { tuning } from "../game/tuning.js";
import { bot } from "./bot.js";

const ROLES = ["fighter", "amazon", "dwarf"];
const T = tuning.stage;

// Plays until the stage ends; checks every frame that heroes stay on the screen and the slots hold.
// `tough`: heroes' health topped up and enemies down to one hit (stages 4-7's giants, hulks and the overlord
// outclass the plain bot; this checks the layouts flow: locks, terrain, waves, the end).
function play(w, frames = 60 * 60 * 15, tough = false) {
  let held = 0, lastLock = null;
  for (let i = 0; i < frames && !w.stageDone; i++) {
    if (tough) {
      for (const h of heroesOf(w)) if (h.health.bars > 0) h.health.bars = Math.max(h.health.bars, 2);
      for (const e of w.actors) if (e.kind === "enemy" && e.health?.bars > 0) { e.health.bars = 1; e.health.points = Math.min(e.health.points, 1); }
      // A boss the bot can't get near (a hulk charging from afar, the overlord): after a minute in one lock,
      // whoever's left goes. The waves, the end and the terrain still have to work.
      held = w.lock === lastLock && w.lock !== null ? held + 1 : 0; lastLock = w.lock;
      if (held > 60 * 60) for (const e of w.actors) if (e.kind === "enemy" && !e.calm) e.gone = true;
    }
    stepWorld(w, heroesOf(w).map((h) => bot(w, h, i)));
    const C = w.camera;
    for (const h of heroesOf(w)) assert.ok(h.x >= C.x && h.x <= C.x + C.width, `hero off the screen at ${h.x} (camera ${C.x}) ${h.state} riding ${h.riding}`);
    const live = w.actors.filter((a) => a.kind === "enemy" && !a.gone && !a.calm && !beaten(a));
    assert.ok(live.filter((a) => !a.boss && !a.extra).length <= T.maxRegularEnemies);
    assert.ok(live.filter((a) => a.boss || a.extra).length <= T.bossSlots);
  }
  return w;
}
const start = (id, difficulty, n) => {
  const w = createWorld({ heroes: ROLES.slice(0, n).map((role, i) => ({ role, x: 40 + i * 20, z: 20 + i * 20 })), stageId: id, difficulty, walkIn: true });
  for (const h of heroesOf(w)) h.continues = 99; // the plain bot isn't a match for everything; this is about the stages
  return w;
};

for (const id of [1, 2, 3, 4, 5, 6, 7]) {
  test(`stage ${id} plays through at every setting with 1, 2 and 3 players`, () => {
    for (const d of ["easy", "normal", "hard"]) for (const n of [1, 2, 3]) {
      const w = play(start(id, d, n), undefined, id >= 4);
      assert.ok(w.stageDone, `stage ${id}, ${d}, ${n} players: stalled with the camera at ${w.camera.x}, lock ${w.lock}`);
      assert.ok(w.locks.every((l) => l.state === "cleared"));
    }
  });
}

test("stage 7: the bot beats the overlord and its knights itself, and the ending follows", () => {
  for (const d of ["easy", "normal", "hard"]) for (const n of [1, 2, 3]) {
    const w = start(7, d, n);
    let beatenAt = null, landedAt = null, slow = false;
    for (let i = 0; i < 60 * 60 * 5 && !w.stageDone; i++) {
      // Tough heroes, one-hit enemies (as above), but no one is taken away: the overlord has to be beaten.
      for (const h of heroesOf(w)) if (h.health.bars > 0) h.health.bars = Math.max(h.health.bars, 2);
      for (const e of w.actors) if (e.kind === "enemy" && e.health?.bars > 0) { e.health.bars = 1; e.health.points = Math.min(e.health.points, 1); }
      const o = w.actors.find((a) => a.type === "overlord" && !a.gone), vy = o?.vy;
      stepWorld(w, heroesOf(w).map((h) => bot(w, h, i)));
      if (o && beaten(o) && beatenAt === null) beatenAt = i;
      if (o && beaten(o) && o.state === "knocked" && vy !== undefined && o.vy < vy && o.vy > -tuning.hero.maxFall)
        slow ||= Math.abs(vy - o.vy - tuning.hero.gravity * tuning.overlord.fallGravity) < 1e-9;
      if (beatenAt !== null && landedAt === null && o && o.state !== "knocked") landedAt = i;
    }
    const tag = `${d}, ${n} players`;
    assert.ok(beatenAt !== null, `${tag}: the overlord was never beaten`);
    assert.ok(w.stageDone, `${tag}: no ending`);
    assert.ok(slow, `${tag}: its last fall wasn't slow`);
    assert.ok(landedAt !== null, `${tag}: it never landed`);
    assert.equal(w.portal, null, `${tag}: no portal after the last stage`);
    assert.ok(w.actors.every((a) => a.kind !== "enemy" || a.gone || a.calm || beaten(a)), `${tag}: knights left standing`);
  }
});

test("the whole run with two players: stage 1, camp, stage 2, camp, stage 3", () => {
  const w = start(1, "normal", 2);
  for (const id of [1, 2, 3]) {
    assert.equal(w.stageId, id);
    play(w);
    assert.ok(w.stageDone, `stage ${id} stalled`);
    if (id === 3) break;
    assert.ok(startCamp(w));
    for (let i = 0; i < tuning.camp.maxFrames + 5 && !w.camp.done; i++) stepWorld(w, heroesOf(w).map((h) => bot(w, h, i)));
    assert.ok(w.camp.done);
    assert.ok(nextStage(w));
  }
});

test("easy: the run plays 1 to 5 and stops there with no portal (the short ending follows)", () => {
  const w = start(1, "easy", 2);
  for (const id of [1, 2, 3, 4, 5]) {
    assert.equal(w.stageId, id);
    play(w, undefined, id >= 4);
    assert.ok(w.stageDone, `stage ${id} stalled`);
    if (id === 5) break;
    assert.ok(startCamp(w), `camp after stage ${id}`);
    for (let i = 0; i < tuning.camp.maxFrames + 5 && !w.camp.done; i++) stepWorld(w, heroesOf(w).map((h) => bot(w, h, i)));
    assert.ok(nextStage(w));
  }
  assert.equal(w.portal, null, "no portal after stage 5 on easy");
  assert.equal(nextStage(w), false, "no stage 6 on easy");
  assert.equal(w.stageId, 5);
});

test("normal and hard: stage 5 ends through the next portal", () => {
  for (const d of ["normal", "hard"]) {
    const w = play(start(5, d, 1), undefined, true);
    assert.ok(w.stageDone, d);
    assert.equal(w.portal?.kind, "leave", `${d}: through the portal`);
    assert.ok(heroesOf(w).every((h) => h.inPortal), d);
  }
});
