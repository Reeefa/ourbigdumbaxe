// Saved games keep working after an update (a house rule). tests/saves/ holds one game in progress
// from every save version: each must either play on to the end, or be turned away with OLD_SAVE.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import game from "../game/rules.js";
import { STATE_VERSION, OLD_SAVE, upgradeState, versionOf } from "../game/save.js";

const dir = new URL("./saves/", import.meta.url);
const saves = fs.readdirSync(dir).filter((f) => /^v\d+\.json$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));

function finish(state) {
  for (let n = 0; n < 10000 && !game.isOver(state); n++) {
    const id = game.currentPlayerId(state);
    state = game.applyAction(structuredClone(state), id, game.chooseAction(structuredClone(state), id, { level: "easy" }));
  }
  return state;
}

test("there is a saved game from the current version", () => {
  assert.ok(saves.includes(`v${STATE_VERSION}.json`), `run node tools/save-fixture.js to save tests/saves/v${STATE_VERSION}.json`);
});

for (const f of saves) test(`a game saved at ${f.replace(".json", "")} plays on, or gets the plain message`, () => {
  const saved = JSON.parse(fs.readFileSync(new URL(f, dir), "utf8"));
  const before = structuredClone(saved.state);
  if (upgradeState(saved.state)) {
    assert.equal(game.isOver(saved.state), false);
    assert.equal(game.isOver(finish(saved.state)), true);
  } else {
    assert.equal(game.isOver(saved.state), true);
    assert.throws(() => game.applyAction(saved.state, "p1", {}), (e) => e.message === OLD_SAVE);
  }
  assert.deepEqual(saved.state, before, "upgrading must not change the saved copy");
});

test("new games carry the save version; saves from a newer version are turned away", () => {
  const players = [{ id: "a", name: "A", type: "human", seat: 0 }, { id: "b", name: "B", type: "human", seat: 1 }];
  const s = game.createGame({ players, seed: 1, settings: game.defaultSettings });
  assert.equal(versionOf(s), STATE_VERSION);
  const { v, ...unversioned } = s;              // saved before saves had a version number
  assert.equal(versionOf(upgradeState(unversioned)), STATE_VERSION);
  assert.equal(upgradeState({ ...s, v: STATE_VERSION + 1 }), null);
  assert.equal(game.isOver({ ...s, v: STATE_VERSION + 1 }), true);
});
