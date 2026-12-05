// Stage 3 (ferry, docks, fishing village): our own layout on research's pacing (stages.md, stage 3),
// played through by the plain bot; then on from stage 2 by way of the camp.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, heroesOf } from "../game/sim/world.js";
import { beaten } from "../game/sim/combat.js";
import { nextStage } from "../game/sim/stage.js";
import { startCamp } from "../game/sim/thief.js";
import { STAGES } from "../game/data/stages.js";
import { tuning } from "../game/tuning.js";
import { bot } from "./bot.js";

const S = STAGES[3];
const enemies = (w) => w.actors.filter((a) => a.kind === "enemy");
const OK = { easy: [0, 1], normal: [0, 2], hard: [0, 2, 3] };
const all = () => [...S.spawns, ...S.locks.flatMap((l) => (l.waves ?? []).flat())];
const enemyCount = (d) => all().filter((r) => r.kind && OK[d].includes(r.flag ?? 0)).length;

function play(w, frames = 60 * 60 * 10) {
  const log = { giants: 0, tall: 0, throwers: 0, max: 0 };
  const seen = new Set();
  for (let i = 0; i < frames && !w.stageDone; i++) {
    stepWorld(w, heroesOf(w).map((h) => bot(w, h, i)));
    log.max = Math.max(log.max, enemies(w).filter((e) => !e.boss && !e.extra && !e.calm && !beaten(e) && !e.gone).length);
    for (const a of w.actors) {
      if (seen.has(a.id)) continue;
      seen.add(a.id);
      if (a.type === "giant") log.giants++;
      if (a.type === "tallSoldier") log.tall++;
      if (a.type === "thrower") log.throwers++;
    }
  }
  return log;
}

test("stage 3's pacing: 18 / 21 / 23 enemies, 8 locks, waves only at the last, 3-4 tall soldiers there", () => {
  assert.deepEqual(["easy", "normal", "hard"].map(enemyCount), [18, 21, 23]);
  assert.equal(S.locks.length, 8);
  assert.ok(S.locks.slice(0, -1).every((l) => !l.waves));
  const last = S.locks.at(-1);
  assert.ok(last.final && last.at === S.length);
  assert.deepEqual(last.waves[0].map((r) => r.kind), Array(4).fill("tallSoldier"));
  assert.deepEqual(["easy", "normal"].map((d) => last.waves[0].filter((r) => OK[d].includes(r.flag ?? 0)).length), [3, 4]);
  assert.equal(S.spawns.filter((r) => r.kind === "giant" && !r.boss && r.extra).length, 2);
  assert.equal(S.spawns.filter((r) => r.kind === "thrower").length, 2);
  assert.ok(all().every((r) => !r.group), "no locals on the ferry");
  // Soldiers get tougher on the way: variants 1, then 3, then 5.
  const v = S.spawns.filter((r) => /soldier[AB]/.test(r.kind)).map((r) => r.variant);
  assert.deepEqual([...new Set(v)], [1, 3, 5]);
});

test("stage 3 plays through: every lock cleared, both giants and the tall soldiers beaten, the stage ends", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 3 });
  heroesOf(w)[0].continues = 99; // tougher soldiers than the plain bot is used to; this test is about the layout
  const log = play(w);
  assert.equal(w.stageDone, true, `stage not finished; camera at ${w.camera.x}, lock ${w.lock}`);
  assert.ok(w.locks.every((l) => l.state === "cleared"));
  assert.equal(log.giants, 2);
  assert.equal(log.tall, 4);
  assert.equal(log.throwers, 2);
  assert.ok(log.max <= tuning.stage.maxRegularEnemies);
});

test("stage 3 plays through with two heroes on hard, and on easy", () => {
  const hard = createWorld({ heroes: [{ role: "fighter", x: 60, z: 24 }, { role: "amazon", x: 80, z: 50 }], stageId: 3, difficulty: "hard" });
  for (const h of heroesOf(hard)) h.continues = 99;
  play(hard);
  assert.equal(hard.stageDone, true);
  const easy = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 3, difficulty: "easy" });
  heroesOf(easy)[0].continues = 99;
  assert.equal(play(easy).tall, 3);
  assert.equal(easy.stageDone, true);
});

test("stage 2, the camp, then stage 3", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 60, z: 36 }], stageId: 2, walkIn: true });
  const h = heroesOf(w)[0];
  h.continues = 99;
  w.stageDone = true; // stage 2 itself is stage2.test.js's; this is about the hand-off
  assert.ok(startCamp(w));
  for (let i = 0; i < tuning.camp.maxFrames + 5 && !w.camp.done; i++) stepWorld(w, [bot(w, h, i)]);
  assert.ok(w.camp.done);
  assert.ok(nextStage(w));
  assert.equal(w.stageId, 3);
  assert.equal(w.camera.length, 1821);
  play(w);
  assert.ok(w.stageDone);
});
