// Canvas moments (game/screens/scenes.js) and sound in play (game/sfx.js): the plain logic.
import test from "node:test";
import assert from "node:assert/strict";
import { goShown, titleCardAt, titleCardText, tallyAt, tallyDone } from "../game/screens/scenes.js";
import { soundEvents, snapshot, sceneSounds } from "../game/sfx.js";
import { STANDINS } from "../game/sound.js";
import { createWorld } from "../game/sim/world.js";
import { damage } from "../game/sim/combat.js";
import tuning from "../game/tuning.js";

const S = tuning.ui.scenes;

test("go marker blinks", () => {
  assert.equal(goShown(0), true);
  assert.equal(goShown(S.goBlink), false);
  assert.equal(goShown(S.goBlink * 2), true);
});

test("title card slides in, holds, fades out", () => {
  assert.ok(titleCardAt(0).slide > 0);
  assert.equal(titleCardAt(0).alpha, 0);
  assert.deepEqual(titleCardAt(S.titleIn + 1), { slide: 0, alpha: 1, done: false });
  assert.equal(titleCardAt(S.titleIn + S.titleHold + S.titleOut).done, true);
  assert.deepEqual(titleCardText(1), { top: "Stage 1", sub: "Paradise Valley, Detroit" }); // the place (owner, 2026-12-06)
});

test("stage-clear tally counts every player up together, then holds", () => {
  assert.deepEqual(tallyAt([60, 120], 0).shown, [0, 0]);
  const mid = tallyAt([60, 120], S.tallyDelay + S.tallyFrames / 2);
  assert.deepEqual(mid.shown, [30, 60]);
  assert.equal(mid.counting, true);
  assert.deepEqual(tallyAt([60, 120], S.tallyDelay + S.tallyFrames).shown, [60, 120]);
  assert.equal(tallyDone([60], S.tallyDelay + S.tallyFrames), false);
  assert.equal(tallyDone([60], S.tallyDelay + S.tallyFrames + S.tallyHold), true);
});

// A world with one hero and one enemy of `type`; returns [world, hero, enemy].
function scene(type = "soldierA", group = null) {
  const w = createWorld({ heroes: [{ role: "fighter" }] });
  const e = { id: "e1", kind: "enemy", type, group, state: "stand", health: { bars: 2, points: 16, perBar: 16 }, y: 0 };
  w.actors.push(e);
  return [w, w.actors[0], e];
}
const ids = (ev) => ev.map((e) => e.id);

test("hits: robots clank, aliens snarl, heroes say ouch", () => {
  let [w, h, e] = scene("soldierA");
  let prev = snapshot(w); damage(e.health, 4);
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["hitmetal"]);
  [w, h, e] = scene("tallSoldier");
  prev = snapshot(w); damage(e.health, 4);
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["hit", "alien"]);
  [w, h, e] = scene("giant");
  prev = snapshot(w); damage(e.health, 4);
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["hitbig"]);
  prev = snapshot(w); damage(h.health, 4);
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["ouch"]);
});

test("knockdowns, swings, jumps, pickups, lives", () => {
  const [w, h, e] = scene("soldierB");
  let prev = snapshot(w); e.state = "down";
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["clatter"]);
  prev = snapshot(w); h.move = { name: "slash" }; h.state = "attack";
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["swing"]);
  prev = snapshot(w); h.move = null; h.state = "jump"; h.y = 10;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["jump"]);
  prev = snapshot(w); h.state = "stand"; h.y = 0;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["land"]);
  prev = snapshot(w); h.pots += 1;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["pot"]);
  prev = snapshot(w); h.lives -= 1;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["herodown"]);
  prev = snapshot(w); h.magicLevel = 3;
  const [c] = soundEvents(prev, snapshot(w));
  assert.equal(c.id, "charge"); assert.ok(c.pitch > 1);
});

test("locals: grunt when knocked, a dying cry when they flash away, each voice its own pitch", () => {
  const [w, , e] = scene("soldierA", "local");
  let prev = snapshot(w); e.state = "knocked";
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["local"]);
  prev = snapshot(w); e.state = "flash";
  const [g] = soundEvents(prev, snapshot(w));
  assert.equal(g.id, "localgone"); assert.ok(g.pitch >= 0.85 && g.pitch <= 1.15);
  prev = snapshot(w); e.state = "leave"; // walking off is silent now
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), []);
});

test("falling: a pit cry, a robot's whine, a splash; no dying cry on top", () => {
  const [w, , e] = scene("soldierA", "local");
  let prev = snapshot(w); e.fell = "pit"; e.state = "flash";
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["fallpit"]);
  const [w2, , r] = scene("soldierA");
  prev = snapshot(w2); r.fell = "pit";
  assert.deepEqual(ids(soundEvents(prev, snapshot(w2))), ["fallrobot"]);
  const [w3, h] = scene();
  prev = snapshot(w3); h.fell = "water";
  assert.deepEqual(ids(soundEvents(prev, snapshot(w3))), ["splash"]);
});

test("spells: the cast, then the hit when damage lands, sized by level", () => {
  const [w, h] = scene();
  let prev = snapshot(w);
  w.spell = { casterId: h.id, level: 4, t: 1, damageAt: 40 };
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["cast"]);
  w.spell.t = 39; prev = snapshot(w); w.spell.t = 40;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["spellmid"]);
});

test("the run: go marker, boss, stage clear; nothing on the first frame", () => {
  const [w] = scene();
  assert.deepEqual(soundEvents(null, snapshot(w)), []);
  let prev = snapshot(w); w.go = 60;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["go"]);
  prev = snapshot(w); w.stageDone = true;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["clear"]);
});

test("every sound sfx.js can play has a stand-in", async () => {
  const { SWINGS } = await import("../game/sfx.js");
  const src = (await import("node:fs")).readFileSync(new URL("../game/sfx.js", import.meta.url), "utf8");
  const used = [...src.matchAll(/add\(\s*(?:[^"()]*\?\s*)?"([a-z0-9]+)"(?:\s*:\s*"([a-z0-9]+)")?/g)].flatMap((m) => [m[1], m[2]]).filter(Boolean);
  for (const id of [...used, ...Object.values(SWINGS)]) assert.ok(STANDINS[id], `no stand-in for ${id}`);
  assert.ok(used.length > 20);
});

test("camp: 'press a button' over each sleeper; the thieves hint only early on", async () => {
  const { campHints, campEndText, campEndDone } = await import("../game/screens/scenes.js");
  const { startCamp } = await import("../game/sim/thief.js");
  const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }], stageId: 1 });
  w.stageDone = true;
  assert.equal(startCamp(w), true);
  let c = campHints(w, 147);
  assert.deepEqual(c.sleeping.map((s) => s.i), [0, 1]);
  assert.equal(c.kick, false); // no thief yet
  w.actors.push({ id: "t1", type: "thief", kind: "enemy", gone: false });
  w.actors[0].state = "stand";
  c = campHints(w, 147);
  assert.deepEqual(c.sleeping.map((s) => s.i), [1]);
  assert.equal(c.kick, true);
  w.camp.t = tuning.ui.scenes.campHintFrames + 1;
  assert.equal(campHints(w, 147).kick, false);
  assert.deepEqual(campEndText(w), { top: "Morning", sub: "On to stage 2" });
  assert.equal(campEndDone(tuning.ui.scenes.campEndFrames), true);
});

test("duel round cards: the intro is the original's 180 frames", async () => {
  const { roundStartText, roundStartDone, roundWonDone } = await import("../game/screens/scenes.js");
  assert.equal(tuning.ui.scenes.duelIntro, 180);
  assert.deepEqual(roundStartText(3), { top: "Round 3", sub: "3 of 15", go: "Fight" });
  assert.equal(roundStartText(15).top, "Last round");
  assert.equal(roundStartDone(179), false);
  assert.equal(roundStartDone(180), true);
  assert.equal(roundWonDone(tuning.ui.scenes.roundWon), true);
});

test("ending: research's lengths in order, skippable only after the world scene", async () => {
  const { endingParts, endingAt, endingSkip, endingLength, easyEndText, easyEndDone } = await import("../game/screens/scenes.js");
  const E = tuning.ui.scenes.ending;
  const parts = endingParts();
  assert.deepEqual(parts.slice(0, 5), [["burst", 180], ["glow", 120], ["rise", 180], ["hush", 60], ["fade", E.fade]]);
  assert.equal(parts.slice(0, 4).reduce((n, [, l]) => n + l, 0), 540); // 9 s before the screen darkens (research test 13)
  const text = parts.filter(([p]) => p.startsWith("text")).reduce((n, [, l]) => n + l, 0);
  assert.ok(Math.abs(text - 800) <= 2); // the text holds about 800 frames
  assert.equal(endingAt(0).part, "burst");
  assert.equal(endingSkip(100), 100); // can't skip the scene
  const t0 = endingAt(600);
  assert.equal(endingSkip(600), t0.start + t0.len);
  assert.equal(endingAt(endingLength()).done, true);
  assert.equal(easyEndText().lines.join(" ").includes("normal or hard"), true);
  const EE = tuning.ui.scenes.easyEnd;
  assert.equal(easyEndDone(EE.fade * 2 + EE.text - 1), false);
  assert.equal(easyEndDone(EE.fade * 2 + EE.text), true);
});

test("stand-in music: every mood's lines are whole bars of real notes", async () => {
  const { MUSIC, steps, noteHz, playMusic, musicPlaying } = await import("../game/sound.js");
  for (const [id, m] of Object.entries(MUSIC)) {
    const b = steps(m.bass), n = steps(m.melody);
    assert.equal(b.length % 8, 0, `${id} bass`);
    assert.equal(n.length, b.length, `${id} melody`);
    assert.equal(m.drums.length, 8, `${id} drums`);
    for (const t of [...b, ...n]) noteHz(t); // throws on a bad note
  }
  assert.ok(Math.abs(noteHz("A4") - 440) < 1e-9);
  assert.equal(noteHz("."), null);
  for (const id of ["title", "stage", "robots", "boss", "camp", "duel", "ending", "continue", "clear", "gameover"]) assert.ok(MUSIC[id]);
  playMusic("stage"); // no sound started yet: does nothing, no error
  assert.equal(musicPlaying(), null);
});

test("map between stages: a letter every 4 frames, held 180, the marker walks from stop to stop", async () => {
  const { mapAt, mapMarker, wrap } = await import("../game/screens/scenes.js");
  const { STOPS, NOTES } = await import("../game/data/journey.js");
  const M = tuning.ui.scenes.map;
  assert.equal(M.letter, 4); assert.equal(M.hold, 180);
  for (const n of [1, 2, 3, 4, 5]) assert.ok(NOTES[n] && STOPS[n] && STOPS[n + 1], `stage ${n}`);
  const note = NOTES[1];
  assert.equal(mapAt(M.delay + 4 * 5, 1).typed, 5);
  assert.equal(mapAt(M.delay + 4 * note.length, 1).shown, note);
  assert.equal(mapAt(M.delay + 4 * note.length + 179, 1).done, false);
  assert.equal(mapAt(M.delay + 4 * note.length + 180, 1).done, true);
  const at = (m) => ({ x: m.x, y: m.y });
  assert.deepEqual(at(mapMarker(1, 2, 0)), { x: STOPS[1].x, y: STOPS[1].y });
  assert.deepEqual(at(mapMarker(1, 2, 1)), { x: STOPS[2].x, y: STOPS[2].y });
  for (const n of Object.values(NOTES)) assert.ok(wrap(n, 52).length <= 2, `"${n}" fits two lines`);
});

test("easy's end types a letter every 4 frames after the fade, within the 800 frames", async () => {
  const { easyEndAt, EASY_END } = await import("../game/screens/scenes.js");
  const E = tuning.ui.scenes.easyEnd;
  assert.deepEqual([E.fade, E.letter, E.text], [21, 4, 800]);
  assert.equal(easyEndAt(E.fade).typed, 0);
  assert.equal(easyEndAt(E.fade + 40).typed, 10);
  assert.ok(EASY_END.length * E.letter <= E.text, "the message fits in 800 frames");
  assert.equal(easyEndAt(E.fade + E.text).typed, EASY_END.length);
});

test("map: the marker follows art's dotted route; notes fit; box never covers the leg's stops", async () => {
  const { mapMarker, legDots, mapBoxTop, wrap } = await import("../game/screens/scenes.js");
  const { STOPS, NOTES } = await import("../game/data/journey.js");
  for (const from of [1, 2, 3, 4, 5]) {
    const dots = legDots(from);
    assert.ok(dots.length >= 2);
    assert.deepEqual([dots[0].x, dots[0].y], [STOPS[from].x, STOPS[from].y]);
    assert.deepEqual([dots.at(-1).x, dots.at(-1).y], [STOPS[from + 1].x, STOPS[from + 1].y]);
    const a = mapMarker(from, from + 1, 0), b = mapMarker(from, from + 1, 1);
    assert.deepEqual([a.x, a.y], [STOPS[from].x, STOPS[from].y]);
    assert.deepEqual([b.x, b.y], [STOPS[from + 1].x, STOPS[from + 1].y]);
    const top = mapBoxTop(from, from + 1);
    for (const s of [STOPS[from], STOPS[from + 1]]) assert.ok(s.y < top - 6 || s.y > top + 48, `stop under the box on leg ${from}`);
    assert.ok(wrap(NOTES[from], 52).length <= 2);
  }
  assert.ok(NOTES[1].includes("Eatonville") && NOTES[2].includes("Harlem")); // the owner's places (docs/LEVELS.md)
  assert.ok(!Object.values(NOTES).some((n) => n.includes("funfair")));
});

test("stand-in sound for the rest: thieves, throws, enemy attacks, ridden steps, tally, map, morning", () => {
  let [w, h, e] = scene("thief");
  let prev = snapshot(w); damage(e.health, 4);
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["thiefhit"]);
  [w, h, e] = scene("soldierB");
  prev = snapshot(w); e.state = "thrown";
  assert.ok(ids(soundEvents(prev, snapshot(w))).includes("throw"));
  prev = snapshot(w); e.move = { name: "doubleSwing" };
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["robot"]);
  [w, h, e] = scene("hulk");
  prev = snapshot(w); e.move = { name: "longSwing" };
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["alienbite"]);
  [w, h, e] = scene("knight");
  prev = snapshot(w); e.move = { name: "doubleCut" };
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["alien"]);
  // A ridden beast thuds every 20 frames while it moves.
  w = createWorld({ heroes: [{ role: "fighter" }] });
  const b = { id: "b1", kind: "beast", type: "whipBeast", state: "ridden", x: 100, y: 0, health: { bars: 1, points: 16, perBar: 16 } };
  w.actors.push(b); w.frame = 19;
  prev = snapshot(w); b.x += 2; w.frame = 20;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["stomp"]);
  // Cards and the map.
  const counting = Math.ceil((S.tallyDelay + 1) / 4) * 4; // ticks every 4th frame while counting
  assert.deepEqual(sceneSounds({ clear: counting }), ["tally"]);
  assert.deepEqual(sceneSounds({ clear: 0 }), []);
  assert.deepEqual(sceneSounds({ camp: 0 }), ["life"]);
  assert.deepEqual(sceneSounds({ camp: 5 }), []);
  const M = S.map, typedAt = M.delay + M.letter; // the first letter appears
  assert.ok(sceneSounds({ map: typedAt, mapFrom: 1 }).includes("tally"));
  assert.ok(sceneSounds({ map: M.walk, mapFrom: 1 }).includes("go"));
});

test("portals: open, a hum while open, a pop per hero, a close; on any stage", () => {
  const [w] = scene();
  w.stageId = 4; w.frame = 10;
  let prev = snapshot(w);
  w.portal = { kind: "arrive", x: 40, z: 40, state: "open", t: 0, spit: -1 }; w.frame = 11;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["portalopen"]);
  prev = snapshot(w); w.portal.state = "swirl"; w.frame = 30;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["portalhum"]);
  prev = snapshot(w); w.portal.spit = 31; w.frame = 31;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["portalstep"]);
  prev = snapshot(w); w.portal.spit = 50; w.frame = 50;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["portalstep"]);
  prev = snapshot(w); w.portal.state = "close"; w.frame = 51;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["portalclose"]);
  prev = snapshot(w); w.portal = { kind: "leave", x: 900, z: 40, state: "open", t: 0, spit: -1 }; w.frame = 52;
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["portalopen"]);
});
