// Canvas moments (game/screens/scenes.js) and sound in play (game/sfx.js): the plain logic.
import test from "node:test";
import assert from "node:assert/strict";
import { goShown, titleCardAt, titleCardText, tallyAt, tallyDone } from "../game/screens/scenes.js";
import { soundEvents, snapshot } from "../game/sfx.js";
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
  assert.deepEqual(titleCardText(1), { top: "Stage 1", sub: "" });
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

test("locals: grunt when knocked, dazed when they leave", () => {
  const [w, , e] = scene("soldierA", "local");
  let prev = snapshot(w); e.state = "knocked";
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["local"]);
  prev = snapshot(w); e.state = "leave";
  assert.deepEqual(ids(soundEvents(prev, snapshot(w))), ["dazed"]);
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
