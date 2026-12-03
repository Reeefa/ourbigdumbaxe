// Template game: three in a row (noughts and crosses), the smallest complete use of the kit.
// Replace this file with the real game's rules; keep the same shape.
//
// State is plain JSON: { v, players, current, board, winner, line, turn, rng, log }.
// `v` is the save version (save.js adds it): raise STATE_VERSION there when the shape changes.

import { defineGame, GameError } from "./engine/game.js";
import { rngOf } from "./engine/rng.js";
import { ID, NAME } from "./data/name.js";
import { withSaves } from "./save.js";

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const MARKS = ["X", "O"];

function createGame({ players, seed, settings }) {
  const state = { players, current: 0, board: Array(9).fill(null), winner: null, line: null, turn: 1, rng: seed >>> 0, log: [], settings };
  if (settings.firstPlayer === "random") state.current = rngOf(state).int(players.length);
  state.log.push({ turn: 0, msg: `${players[state.current].name} goes first.` });
  return state;
}

function applyAction(state, playerId, action) {
  const me = state.players[state.current];
  if (state.winner !== null) throw new GameError("The game is over.");
  if (me.id !== playerId) throw new GameError("It isn't your turn.");
  if (action?.type !== "mark") throw new GameError("Unknown move.");
  const cell = action.cell;
  if (!Number.isInteger(cell) || cell < 0 || cell > 8) throw new GameError("That square isn't on the board.");
  if (state.board[cell] !== null) throw new GameError("That square is taken.");
  state.board[cell] = state.current;
  state.log.push({ turn: state.turn, msg: `${me.name} marks square ${cell + 1}.` });
  const line = LINES.find((l) => l.every((i) => state.board[i] === state.current));
  if (line) { state.winner = state.current; state.line = line; state.log.push({ turn: state.turn, msg: `${me.name} wins.` }); }
  else if (state.board.every((c) => c !== null)) { state.winner = "draw"; state.log.push({ turn: state.turn, msg: "A draw." }); }
  else { state.current = 1 - state.current; state.turn++; }
  return state;
}

// Best result for `who` to move on board b: +1 win, 0 draw, -1 loss. Remembered by position, so the
// whole game is searched once (a few ms) and every later move is instant. Computer moves must stay
// around 1 ms: online they run on Cloudflare's free plan.
const known = new Map();
function score(b, who) {
  const key = b.map((c) => (c === null ? "." : c)).join("") + who;
  if (known.has(key)) return known.get(key);
  let v;
  if (LINES.some((l) => l.every((i) => b[i] === 1 - who))) v = -1;   // the player who just moved won
  else if (b.every((c) => c !== null)) v = 0;
  else {
    v = -1;
    for (let i = 0; i < 9 && v < 1; i++) if (b[i] === null) { b[i] = who; v = Math.max(v, -score(b, 1 - who)); b[i] = null; }
  }
  known.set(key, v);
  return v;
}

// Computer: easy plays anywhere, normal wins or blocks, hard never loses (full search).
function chooseAction(state, playerId, { level = "normal" } = {}) {
  const me = state.current, free = state.board.flatMap((c, i) => (c === null ? [i] : []));
  const rand = rngOf({ rng: (state.rng ^ (state.turn * 2654435761)) >>> 0 });
  const winsWith = (who) => free.find((i) => LINES.some((l) => l.includes(i) && l.every((j) => j === i || state.board[j] === who)));
  if (level === "easy") return { type: "mark", cell: rand.pick(free) };
  if (level === "normal") {
    const cell = winsWith(me) ?? winsWith(1 - me) ?? (state.board[4] === null ? 4 : rand.pick(free));
    return { type: "mark", cell };
  }
  const b = state.board.slice();
  let best = -2, picks = [];
  for (const i of free) { b[i] = me; const v = -score(b, 1 - me); b[i] = null; if (v > best) { best = v; picks = [i]; } else if (v === best) picks.push(i); }
  return { type: "mark", cell: rand.pick(picks) };
}

export default defineGame(withSaves({
  id: ID,
  name: NAME,
  minPlayers: 2,
  maxPlayers: 2,
  defaultNames: ["Crosses", "Noughts"],
  aiLevels: ["easy", "normal", "hard"],
  defaultSettings: { firstPlayer: "host" },
  cleanSettings: (cur, req) => ({ ...cur, ...(["host", "random"].includes(req.firstPlayer) ? { firstPlayer: req.firstPlayer } : {}) }),
  createGame,
  applyAction,
  currentPlayerId: (s) => (s.winner === null ? s.players[s.current].id : null),
  isOver: (s) => s.winner !== null,
  viewFor: (s) => { const v = structuredClone(s); v.rng = 0; return v; }, // nothing secret here except the seed
  chooseAction,
  fallbackAction: (s) => ({ type: "mark", cell: s.board.indexOf(null) }),
  aiDelay: () => 700,
  note: (s, msg) => { s.log.push({ turn: s.turn, msg }); return s; },
}));

export { MARKS };
