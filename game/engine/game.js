// The contract between a game's rules and the shared kit.
//
// Each game describes itself once with defineGame({...}) in its rules file. The same
// description drives the local game (pass-and-play and computer players, see local.js)
// and the online room on the server (see server/room.js), so the rules live in one place.
//
// Required:
//   id                      short name used for save keys, e.g. "moku"
//   createGame({ players, seed, settings })  -> state (plain JSON, must hold its own seeded RNG)
//   applyAction(state, playerId, action)     -> new state. Throw a GameError to refuse a move.
//   currentPlayerId(state)                   -> id of the player who must act now (null when over)
//   isOver(state)                            -> true once the game has ended
//
// Optional (defaults shown in DEFAULTS below):
//   name, minPlayers, maxPlayers(settings), defaultNames, aiLevels, defaultSettings,
//   cleanSettings(current, requested) -> settings   which lobby settings the host may change
//   validateStart(players, settings)               throw GameError if this table can't start
//   viewFor(state, playerId)                       what one player may see (hide cards, seeds, decks)
//   chooseAction(state, playerId, { level, rng })  computer move: one action
//   fallbackAction(state, playerId)                used when a computer move is refused
//   aiDelay(state, playerId)                       ms the computer waits before acting
//   turnKey(state)                                 changes whenever a new turn starts (turn timer)
//   note(state, text)                              add a line to the game's log (returns state)
//   setPlayerType(state, playerId, type, level)    used when the computer takes over a seat
//   teams                                          true if the lobby can put seats on teams 0/1
//   timeout(state, playerId) -> state              game clocks: this player ran out of time; the
//                                                  returned state must be over (a loss, or a draw)
//   timeControls                                   the clocks on offer, [{ base: seconds, inc: seconds, label? }]
//                                                  (default: clock.js TIME_CONTROLS; none without timeout)
//
// Game clocks are a setting: settings.clock = { base, inc } or null (see clock.js). The kit
// runs them both on one device (local.js) and online (server/room.js), and passes the
// computer its time left: chooseAction(state, id, { level, timeLeft }) (ms, or null).
//
// Act at any time (kit 1.1.0): for games where everyone moves at once (walking around a shared
// world, a co-op adventure, a real-time race) instead of taking turns.
//   anyTime: true                                 anyone seated may act whenever canAct allows;
//                                                 currentPlayerId may return null all game
//   canAct(state, playerId)                       may this player act now? (default: game not over)
//   tick(state, now) -> state                     the world moves on its own (people walking,
//   tickMs                                        plants growing) every tickMs while someone is there
//   chooseAction(state, id, { level }) -> action  for any-time games may return null: nothing to do
//   aiDelay(state, playerId)                      pause between one computer's actions
//   joinLate: true, addPlayer(state, player)      people may join a game already running; the
//                                                 player is { id, name, type, team, seat }
//   modes: ["coop", "versus"]                     the lobby offers co-op or competitive play
//                                                 (settings.mode; first is the default). In co-op
//                                                 every player gets team 0. Works for turn games too.
// Any-time games have no turn timer or game clocks. Each player may act about 20 times a second.
//
// Players handed to createGame look like { id, name, type: "human"|"ai", level, team, seat }.
// `seat` (0, 1, 2...) is fixed for the whole game: colour players by seat, never by turn order.

import { TIME_CONTROLS } from "./clock.js";

export class GameError extends Error {
  constructor(message, { key, vars } = {}) {
    super(message);
    this.name = "GameError";
    this.isGameError = true; // checked by the room, which can't import this file
    this.key = key;
    this.vars = vars;
  }
}

const DEFAULTS = {
  name: "Game",
  minPlayers: 2,
  maxPlayers: () => 4,
  defaultNames: ["Player 1", "Player 2", "Player 3", "Player 4", "Player 5", "Player 6"],
  aiLevels: ["easy", "normal", "hard"],
  defaultSettings: {},
  cleanSettings: (current) => current,
  validateStart: () => {},
  viewFor: (state) => structuredClone(state),
  chooseAction: null,
  fallbackAction: null,
  aiDelay: () => 600,
  turnKey: (state) => `${state.turn ?? state.turnCount ?? state.round ?? ""}:${state.current ?? ""}`,
  note: (state) => state,
  setPlayerType: (state, playerId, type, level) => {
    const p = state.players?.find((x) => x.id === playerId);
    if (p) { p.type = type; if (type === "ai") p.level = level; else delete p.level; }
    return state;
  },
  teams: false,
  timeout: null,
  timeControls: TIME_CONTROLS,
  anyTime: false,
  canAct: null,
  tick: null,
  tickMs: 1000,
  joinLate: false,
  addPlayer: null,
  modes: [],
};

export function defineGame(spec) {
  const needed = ["id", "createGame", "applyAction", "isOver", ...(spec.anyTime ? [] : ["currentPlayerId"])];
  for (const k of needed) if (!spec[k]) throw new Error(`defineGame: "${k}" is required`);
  if (spec.joinLate && !spec.addPlayer) throw new Error('defineGame: "joinLate" needs addPlayer(state, player)');
  const g = { ...DEFAULTS, currentPlayerId: () => null, ...spec };
  if (!g.canAct) g.canAct = (state) => !g.isOver(state);
  if (g.anyTime) { g.timeout = null; g.tickMs = Math.max(100, g.tickMs || 1000); }
  g.modes = (g.modes ?? []).filter((m) => typeof m === "string");
  if (typeof g.maxPlayers === "number") { const n = g.maxPlayers; g.maxPlayers = () => n; }
  if (!g.chooseAction) g.aiLevels = [];
  if (!g.timeout) g.timeControls = [];
  return Object.freeze(g);
}
