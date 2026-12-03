import test from "node:test";
import assert from "node:assert/strict";
import { newTestRoom, connect, say, runAlarms } from "../tools/engine/testkit.js";
import { GameRoom } from "../server/worker.js";

test("two people play a whole game online", async () => {
  const { room, token } = await newTestRoom(GameRoom);
  const ana = await connect(room, { token });
  const bo = await connect(room, { name: "Bo" });
  await say(room, ana, { t: "start" });
  for (const cell of [0, 3, 1, 4, 2]) {
    const g = ana.last("state").game, who = g.players[g.current].id === ana.att.seatId ? ana : bo;
    await say(room, who, { t: "act", id: cell, action: { type: "mark", cell } });
    assert.equal(who.last("ack").ok, true);
  }
  assert.equal(bo.last("state").game.winner !== null, true);
});

test("a computer seat plays itself on the server", async () => {
  const { room, token } = await newTestRoom(GameRoom);
  const ana = await connect(room, { token });
  await say(room, ana, { t: "addAI", level: "hard" });
  await say(room, ana, { t: "start" });
  for (let i = 0; i < 9 && ana.last("state").game.winner === null; i++) {
    await runAlarms(room);
    const g = ana.last("state").game;
    if (g.winner !== null) break;
    await say(room, ana, { t: "act", id: i, action: { type: "mark", cell: g.board.indexOf(null) } });
  }
  await runAlarms(room);
  assert.notEqual(ana.last("state").game.winner, null);
});
