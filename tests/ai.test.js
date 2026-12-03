// Computer players: whole games at every level, fast moves, and each level stronger than the one
// below. Keep these for every game (step 3 of "How a game is made" in Games\GAMES.md).
// For more players, add tables with more seats to the first test.
import test from "node:test";
import assert from "node:assert/strict";
import game from "../game/rules.js";
import { playGame, match } from "../tools/sim.js";

const levels = game.aiLevels;

test("every level plays whole games with legal moves, quickly", () => {
  let worst = 0, sum = 0, n = 0;
  for (const a of levels) for (const b of levels) for (let seed = 1; seed <= 6; seed++) {
    const r = playGame([a, b], seed);             // applyAction throws on any illegal move
    assert.equal(game.isOver(r.state), true);
    worst = Math.max(worst, r.slowest); sum += r.average; n++;
  }
  // Online, computer moves run on Cloudflare's free plan: aim for about 1 ms a move.
  assert.ok(sum / n < 2, `average move ${(sum / n).toFixed(2)} ms (aim for about 1 ms)`);
  assert.ok(worst < 50, `slowest move ${worst.toFixed(1)} ms`);
});

test("each level beats the one below it", () => {
  for (let i = 1; i < levels.length; i++) {
    const weak = levels[i - 1], strong = levels[i], s = match(weak, strong, 40, 100 * i);
    assert.ok(s[strong] > s[weak], `${strong} ${s[strong]} points, ${weak} ${s[weak]} points over 40 games`);
  }
});

test("the same seed plays the same game", () => {
  assert.deepEqual(playGame(["normal", "hard"], 42).state, playGame(["normal", "hard"], 42).state);
});
