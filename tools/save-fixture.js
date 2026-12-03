// Saves a game in progress from the current version as tests/saves/v<STATE_VERSION>.json, in the
// shape the kit keeps a game on one device. Run it after raising STATE_VERSION (see game/save.js),
// and keep the older files: the tests load every one of them. From Charles Mansion (2026-11-05).
//
//   node tools/save-fixture.js [moves = 3] [seed = 7]
import fs from "node:fs";
import game from "../game/rules.js";
import { STATE_VERSION } from "../game/save.js";

const [MOVES = 3, SEED = 7] = process.argv.slice(2).map(Number);
const players = [
  { id: "p1", name: "Player 1", type: "human", team: null, seat: 0 },
  { id: "p2", name: "Player 2", type: "ai", level: "normal", team: null, seat: 1 },
];
const settings = { ...game.defaultSettings, clock: null };
let state = game.createGame({ players, seed: SEED, settings });
for (let n = 0; n < MOVES && !game.isOver(state); n++) {
  const id = game.currentPlayerId(state);
  state = game.applyAction(structuredClone(state), id, game.chooseAction(structuredClone(state), id, { level: "easy" }));
}
if (game.isOver(state)) throw new Error("The game ended before the save point: try fewer moves or another seed.");
fs.mkdirSync(new URL("../tests/saves/", import.meta.url), { recursive: true });
const out = new URL(`../tests/saves/v${STATE_VERSION}.json`, import.meta.url);
fs.writeFileSync(out, JSON.stringify({ players, settings, state, clock: null, handoff: null, lastHuman: "p1", savedAt: 0 }, null, 1) + "\n");
console.log(`Wrote tests/saves/v${STATE_VERSION}.json`);
