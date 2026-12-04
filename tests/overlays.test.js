// Pause, continue and game over: the plain logic in game/screens/overlays.js, and sound.js's list.
import test from "node:test";
import assert from "node:assert/strict";
import { gradeFor, strengthText, continueLeft, scoreLine, scoreLines, PAUSE_OPTIONS } from "../game/screens/overlays.js";
import { OPTIONS } from "../game/screens/menus.js";
import { STANDINS, FILES } from "../game/sound.js";
import { strength } from "../game/sim/run.js";
import { createWorld } from "../game/sim/world.js";
import tuning from "../game/tuning.js";
import { readFileSync } from "node:fs";

test("grades: 8 from the top, by research's thresholds", () => {
  assert.equal(tuning.ui.gradeNames.length, 8);
  assert.equal(gradeFor(1000).index, 0);
  assert.equal(gradeFor(1000).name, "SA");
  assert.equal(gradeFor(999).index, 1);
  assert.equal(gradeFor(400).index, 6);
  assert.equal(gradeFor(399).name, "F");
  assert.equal(gradeFor(0).index, 7);
});

test("research's case: 60 points, 2 deaths, Life 3 shows 50.0, 6th grade from the top", () => {
  const x10 = strength({ points: 60, deaths: 2, life: 3 });
  assert.equal(strengthText(x10), "50.0");
  assert.equal(gradeFor(x10).index, 5);
});

test("continue countdown counts down whole seconds and stops at 0", () => {
  const s = tuning.ui.continueSeconds;
  assert.equal(continueLeft(0), s);
  assert.equal(continueLeft(1), s);
  assert.equal(continueLeft(60), s - 1);
  assert.equal(continueLeft(s * 60), 0);
  assert.equal(continueLeft(s * 60 + 500), 0);
});

test("score lines from fight's heroes", () => {
  const w = createWorld({ heroes: [{ role: "amazon" }, { role: "dwarf" }] });
  Object.assign(w.actors[0], { score: 60, deaths: 2, life: 3 });
  const [a, b] = scoreLines(w.actors, { heroes: [{ id: "joe" }, { id: "cretched" }] });
  assert.deepEqual([a.name, a.points, a.deaths, a.strength, a.grade.index], ["Joe", 60, 2, "50.0", 5]);
  assert.equal(b.name, "Cretched");
  assert.equal(scoreLine({ role: "fighter", score: 0, deaths: 0, life: 5 }).name, "Mike");
});

test("pause only offers options that can't change the run's rules", () => {
  for (const k of PAUSE_OPTIONS) assert.ok(OPTIONS.some((o) => o.key === k));
  assert.ok(!PAUSE_OPTIONS.includes("difficulty") && !PAUSE_OPTIONS.includes("bars"));
});

test("every sound id in the sound list has a stand-in", () => {
  const list = readFileSync(new URL("../docs/SOUND-LIST.md", import.meta.url), "utf8");
  const ids = [...list.matchAll(/^\| `([a-z0-9]+)` \|/gm)].map((m) => m[1]);
  assert.ok(ids.length > 40);
  for (const id of ids) if (id !== "robotsong" && id !== "portal") assert.ok(STANDINS[id], `no stand-in for ${id}`);
  assert.equal(FILES.size, 0); // no real files until the owner's library is copied in
});

test("duel ladder: 15 rungs with research's enemy bars; done, next and the rest", async () => {
  const { ladderView, duelResultText } = await import("../game/screens/overlays.js");
  const v = ladderView(4, 6);
  assert.equal(v.rungs.length, 15);
  assert.deepEqual(v.rungs.map((r) => r.bars), [2, 2, 4, 2, 3, 2, 4, 7, 5, 5, 3, 5, 7, 5, 8]);
  assert.deepEqual(v.rungs.slice(0, 5).map((r) => [r.done, r.next]), [[true, false], [true, false], [true, false], [false, true], [false, false]]);
  assert.equal(v.heroBars, 6);
  assert.deepEqual(duelResultText({ versus: true, winner: "Joe" }), { top: "Joe wins", sub: "" });
  assert.deepEqual(duelResultText({ won: true, bars: 4 }), { top: "Duel won", sub: "All 15 rounds, 4 bars left" });
  assert.deepEqual(duelResultText({ round: 9 }), { top: "Duel over", sub: "You reached round 9 of 15" });
});
