// Menus: the plain logic in game/screens/menus.js and roster.js.
import test from "node:test";
import assert from "node:assert/strict";
import { OPTIONS, defaultOptions, cleanOptions, stepOption, optionText, buildSettings, MODES, wrap } from "../game/screens/menus.js";
import { HEROES, magicPots } from "../game/screens/roster.js";
import tuning from "../game/tuning.js";

test("options start at the original's defaults (from tuning)", () => {
  assert.deepEqual(defaultOptions(), { difficulty: "normal", bars: 3, magic: "choose", layout: 0, touch: "auto", start: 1, sound: 7, music: 6 });
  assert.equal(OPTIONS.find((o) => o.key === "bars").values.join(), tuning.score.lifeOption.choices.join());
});

test("a broken or old save falls back option by option", () => {
  assert.deepEqual(cleanOptions(null), defaultOptions());
  assert.deepEqual(cleanOptions({ difficulty: "hard", bars: 9, magic: "nope", layout: 4, extra: 1 }),
    { difficulty: "hard", bars: 3, magic: "choose", layout: 4, touch: "auto", start: 1, sound: 7, music: 6 });
});

test("options step both ways and wrap", () => {
  let o = defaultOptions();
  o = stepOption(o, "difficulty", 1); assert.equal(o.difficulty, "hard");
  o = stepOption(o, "difficulty", 1); assert.equal(o.difficulty, "easy");
  o = stepOption(o, "layout", -1); assert.equal(o.layout, 5);
  assert.equal(optionText("magic", "spendAll"), "Spend all");
  assert.equal(optionText("layout", 0), "Magic, attack, jump");
});

test("settings for each mode", () => {
  const options = defaultOptions();
  assert.deepEqual(buildSettings({ mode: "story", picks: ["joe"], options }),
    { mode: "story", players: 1, versus: false, heroes: [{ id: "joe", role: "amazon" }], ...options });
  const two = buildSettings({ mode: "together", picks: ["mike", "cretched"], options });
  assert.deepEqual([two.mode, two.players, two.heroes.map((h) => h.role)], ["story", 2, ["fighter", "dwarf"]]);
  const ladder = buildSettings({ mode: "duel", versus: false, picks: ["mike", "joe"], options });
  assert.deepEqual([ladder.mode, ladder.players, ladder.versus, ladder.heroes.length], ["duel", 1, false, 1]);
  const vs = buildSettings({ mode: "duel", versus: true, picks: ["mike", "mike"], options });
  assert.deepEqual([vs.players, vs.versus], [2, true]);
  assert.deepEqual(JSON.parse(JSON.stringify(vs)), vs, "plain JSON");
});

test("roster: three heroes, one per fight role, pots from tuning", () => {
  assert.deepEqual(HEROES.map((h) => h.role).sort(), ["amazon", "dwarf", "fighter"]);
  assert.deepEqual(HEROES.map(magicPots), HEROES.map((h) => tuning.magic.potCap[h.role]));
  assert.equal(MODES.length, 4); // story, two players, three players (with a pad), duel
});

test("the highlight wraps round", () => {
  assert.equal(wrap(0, -1, 3), 2);
  assert.equal(wrap(2, 1, 3), 0);
});

test("two players can't have the same hero: taken heroes are skipped", async () => {
  const { takenFor, stepHeroCursor } = await import("../game/screens/menus.js");
  const ids = HEROES.map((h) => h.id); // mike, joe, cretched
  const picks = ["joe"], ready = [true, false];
  assert.deepEqual(takenFor(1, ready, picks), ["joe"]);
  assert.deepEqual(takenFor(0, ready, picks), []);
  assert.deepEqual(takenFor(1, [false, false], picks), []); // un-picked: free again
  assert.equal(stepHeroCursor(0, 1, ["joe"], ids), 2);  // Mike → (skip Joe) → Cretched
  assert.equal(stepHeroCursor(2, -1, ["joe"], ids), 0); // Cretched → (skip Joe) → Mike
  assert.equal(stepHeroCursor(1, 1, ["joe"], ids), 2);  // stepping off a taken hero
  assert.equal(stepHeroCursor(0, 1, [], ids), 1);
});

test("three players: offered only with a gamepad; everyone has a different hero", async () => {
  const { modesFor, takenFor, stepHeroCursor } = await import("../game/screens/menus.js");
  assert.ok(!modesFor(0).some((m) => m.id === "three"));
  assert.ok(modesFor(1).some((m) => m.id === "three"));
  const three = buildSettings({ mode: "three", picks: ["cretched", "mike", "joe"], options: defaultOptions() });
  assert.deepEqual([three.mode, three.players, three.heroes.map((h) => h.id)], ["story", 3, ["cretched", "mike", "joe"]]);
  // Players 1 and 2 ready on Mike and Joe: player 3 can only land on Cretched.
  const taken = takenFor(2, [true, true, false], ["mike", "joe"]);
  assert.deepEqual(taken, ["mike", "joe"]);
  const ids = HEROES.map((h) => h.id);
  assert.equal(stepHeroCursor(0, 1, taken, ids), 2);
  assert.equal(stepHeroCursor(2, 1, taken, ids), 2); // nowhere else to go
});

test("volumes go 0-10, stop at the ends, and set sound.js's levels", async () => {
  const { volumes, applyVolumes } = await import("../game/sound.js");
  let o = { ...defaultOptions(), sound: 10, music: 0 };
  assert.equal(stepOption(o, "sound", 1).sound, 10);
  assert.equal(stepOption(o, "music", -1).music, 0);
  assert.equal(stepOption(o, "sound", -1).sound, 9);
  assert.equal(optionText("sound", 0), "Off");
  assert.equal(optionText("music", 6), "60%");
  applyVolumes({ sound: 5, music: 3 });
  assert.deepEqual(volumes(), { sound: 0.5, music: 0.3 });
  assert.equal(cleanOptions({ sound: 11 }).sound, 7); // out of range: default
});

test("play testing: start at any stage that's laid out; a stage that's gone falls back to 1", () => {
  const o = OPTIONS.find((x) => x.key === "start");
  assert.deepEqual(o.values.slice(0, 3), [1, 2, 3]);
  assert.equal(cleanOptions({ start: 3 }).start, 3);
  assert.equal(cleanOptions({ start: 99 }).start, 1);
  // the terrain test: stage 0, last in the list, shown by its title, kept by a save
  assert.equal(o.values.at(-1), 0);
  assert.equal(o.text(0), "Terrain test");
  assert.equal(o.text(2), "2");
  assert.equal(cleanOptions({ start: 0 }).start, 0);
});
