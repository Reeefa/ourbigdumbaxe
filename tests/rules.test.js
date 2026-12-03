import test from "node:test";
import assert from "node:assert/strict";
import game from "../game/rules.js";

const players = [{ id: "a", name: "Ana", type: "human", seat: 0 }, { id: "b", name: "Bo", type: "human", seat: 1 }];
const play = (s, ...cells) => cells.reduce((st, cell) => game.applyAction(st, game.currentPlayerId(st), { type: "mark", cell }), s);

test("a row of three wins", () => {
  const s = play(game.createGame({ players, seed: 1, settings: {} }), 0, 3, 1, 4, 2);
  assert.equal(game.isOver(s), true);
  assert.equal(s.winner, 0);
});

test("wrong turn and taken squares are refused", () => {
  const s = game.createGame({ players, seed: 1, settings: {} });
  assert.throws(() => game.applyAction(s, "b", { type: "mark", cell: 0 }), /isn't your turn/);
  const s2 = play(s, 4);
  assert.throws(() => game.applyAction(s2, "b", { type: "mark", cell: 4 }), /taken/);
});

test("hard never loses, from either side, against every easy game", () => {
  for (let seed = 1; seed <= 15; seed++) for (const hardFirst of [true, false]) {
    let s = game.createGame({ players, seed, settings: {} });
    while (!game.isOver(s)) {
      const id = game.currentPlayerId(s), hard = (id === "a") === hardFirst;
      s = game.applyAction(s, id, game.chooseAction(s, id, { level: hard ? "hard" : "easy" }));
    }
    assert.notEqual(s.winner, hardFirst ? 1 : 0, `seed ${seed}`);
  }
});
