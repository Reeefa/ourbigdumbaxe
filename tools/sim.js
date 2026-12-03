// Whole games between computer players, for the tests (tests/ai.test.js) and for balance checks.
//
//   import { playGame } from "../tools/sim.js";
//   const { state, points, slowest, average } = playGame(["easy", "hard"], 7);
//
//   node tools/sim.js easy hard 50     plays 50 games, seats swapped each game, and prints the totals
//
// Change points() for your game: what each seat scored (1 a win, 0.5 a draw, 0 a loss is a good
// default; for more players, share the 1 between the winners). Everything else works as it is.

import game from "../game/rules.js";

export function points(state) {
  const n = state.players.length;
  if (state.winner === "draw") return Array(n).fill(1 / n);
  return state.players.map((p, seat) => (seat === state.winner ? 1 : 0));
}

const MAX_MOVES = 10000; // a game that runs longer than this is stuck

export function playGame(levels, seed, { settings = {} } = {}) {
  const players = levels.map((level, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}`, type: "ai", level, team: null, seat: i }));
  let state = game.createGame({ players, seed, settings: { ...game.defaultSettings, ...settings } });
  let moves = 0, slowest = 0, total = 0;
  while (!game.isOver(state)) {
    if (++moves > MAX_MOVES) throw new Error(`seed ${seed}: the game didn't end after ${MAX_MOVES} moves`);
    const id = game.currentPlayerId(state), level = players.find((p) => p.id === id).level;
    const t0 = performance.now();
    const action = game.chooseAction(structuredClone(state), id, { level, timeLeft: null });
    const ms = performance.now() - t0;
    slowest = Math.max(slowest, ms); total += ms;
    state = game.applyAction(structuredClone(state), id, action); // throws if the computer's move is illegal
  }
  return { state, points: points(state), moves, slowest, average: total / moves };
}

// Many games of one level against another, seats swapped every game. -> points for each level.
export function match(a, b, games, firstSeed = 1) {
  const score = { [a]: 0, [b]: 0 };
  if (a === b) throw new Error("match() needs two different levels");
  for (let g = 0; g < games; g++) {
    const swap = g % 2 === 1, { points: p } = playGame(swap ? [b, a] : [a, b], firstSeed + g);
    score[a] += swap ? p[1] : p[0];
    score[b] += swap ? p[0] : p[1];
  }
  return score;
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("tools/sim.js")) {
  const [a = "easy", b = "hard", n = "40"] = process.argv.slice(2);
  const s = match(a, b, Number(n));
  console.log(`${n} games: ${a} ${s[a]} points, ${b} ${s[b]} points`);
}
