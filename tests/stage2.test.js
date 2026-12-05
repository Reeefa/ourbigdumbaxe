// Stage 2 (riverbank, market, ferry landing): our own layout on research's pacing (stages.md, stage 2),
// played through by the plain bot; then on from stage 1 by way of the camp.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, heroesOf } from "../game/sim/world.js";
import { beaten } from "../game/sim/combat.js";
import { nextStage } from "../game/sim/stage.js";
import { startCamp } from "../game/sim/thief.js";
import { STAGES } from "../game/data/stages.js";
import { tuning } from "../game/tuning.js";
import { bot } from "./bot.js";

const S = STAGES[2];
const enemies = (w) => w.actors.filter((a) => a.kind === "enemy");

function enemyCount(difficulty) {
  const ok = { easy: [0, 1], normal: [0, 2], hard: [0, 2, 3] }[difficulty];
  return [...S.spawns, ...S.locks.flatMap((l) => (l.waves ?? []).flat())].filter((r) => r.kind && !r.runner && ok.includes(r.flag ?? 0)).length;
}

function play(w, frames = 60 * 60 * 10) {
  const log = { hulk: false, knights: 0, food: 0, max: 0 };
  const seen = new Set();
  for (let i = 0; i < frames && !w.stageDone; i++) {
    stepWorld(w, heroesOf(w).map((h) => bot(w, h, i)));
    log.max = Math.max(log.max, enemies(w).filter((e) => !e.boss && !e.calm && !beaten(e) && !e.gone).length);
    for (const a of w.actors) {
      if (seen.has(a.id)) continue;
      seen.add(a.id);
      if (a.type === "hulk") log.hulk = true;
      if (a.type === "knight") log.knights++;
      if (a.kind === "pickup" && (a.item === "meat" || a.item === "bread")) log.food++;
    }
  }
  return log;
}

test("stage 2's pacing: 16 / 20 / 30 enemies, 8 locks, the hulk at the last one, 2 food lying about", () => {
  assert.deepEqual(["easy", "normal", "hard"].map(enemyCount), [16, 20, 30]);
  assert.equal(S.locks.length, 8);
  const last = S.locks.at(-1);
  assert.ok(last.final && last.waves[0].some((r) => r.kind === "hulk" && r.boss));
  assert.equal(S.spawns.filter((r) => r.item).length, 2);
  assert.equal(S.spawns.filter((r) => r.kind === "thrower").length, 3);
  assert.equal(S.spawns.filter((r) => r.beast === "tailBeast" && r.kind).length, 1);
});

test("stage 2 plays through: every lock cleared, the hulk beaten, the stage ends", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 2 });
  const log = play(w);
  assert.equal(w.stageDone, true, `stage not finished; camera at ${w.camera.x}, lock ${w.lock}`);
  assert.ok(w.locks.every((l) => l.state === "cleared"));
  assert.ok(log.hulk);
  assert.equal(log.knights, 13);
  assert.equal(log.food, 2);
  assert.ok(log.max <= tuning.stage.maxRegularEnemies);
});

test("stage 2 plays through with two heroes on hard, and on easy", () => {
  const hard = createWorld({ heroes: [{ role: "fighter", x: 60, z: 24 }, { role: "amazon", x: 80, z: 50 }], stageId: 2, difficulty: "hard" });
  assert.equal(play(hard).knights >= 20, true);
  assert.equal(hard.stageDone, true);
  const easy = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 2, difficulty: "easy" });
  play(easy);
  assert.equal(easy.stageDone, true);
});

test("stage 1, the camp, then stage 2 with everything the heroes earned", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 1, walkIn: true });
  play(w);
  assert.ok(w.stageDone);
  const h = heroesOf(w)[0], score = h.score;
  assert.ok(startCamp(w));
  for (let i = 0; i < tuning.camp.maxFrames + 5 && !w.camp.done; i++) stepWorld(w, [bot(w, h, i)]);
  assert.ok(w.camp.done);
  assert.ok(nextStage(w));
  assert.equal(w.stageId, 2);
  assert.ok(h.score >= score);
  h.continues = 99; // the plain bot isn't always a match for the hulk; this test is about getting there
  play(w);
  assert.ok(w.stageDone);
});
