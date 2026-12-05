// The plain bot plays stages 1-3 at every setting with 1, 2 and 3 players, from the walk-in to the stage's end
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
function play(w, frames = 60 * 60 * 15) {
  for (let i = 0; i < frames && !w.stageDone; i++) {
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

for (const id of [1, 2, 3]) {
  test(`stage ${id} plays through at every setting with 1, 2 and 3 players`, () => {
    for (const d of ["easy", "normal", "hard"]) for (const n of [1, 2, 3]) {
      const w = play(start(id, d, n));
      assert.ok(w.stageDone, `stage ${id}, ${d}, ${n} players: stalled with the camera at ${w.camera.x}, lock ${w.lock}`);
      assert.ok(w.locks.every((l) => l.state === "cleared"));
    }
  });
}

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
