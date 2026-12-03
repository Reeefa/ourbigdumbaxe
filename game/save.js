// Saved games and online rooms that keep working when the rules change shape.
// From Charles Mansion's save.js (2026-11-05), made to wrap any defineGame description.
//
// Every new game's state carries `v: STATE_VERSION`. An older state is upgraded one step at a
// time by UPGRADES[n] (version n to n + 1) whenever the kit touches it: a saved game on one
// device, or an online room that was open during an upload. If a step is missing, or the save is
// from a newer version, the game can't be picked up and the screen says so instead of failing.
//
// When you change the state's shape:
//   1. add 1 to STATE_VERSION
//   2. add UPGRADES[old] that turns an old state into a new one (leave it out if that isn't simple:
//      those saves then get the OLD_SAVE message)
//   3. run: node tools/save-fixture.js   (saves tests/saves/v<new>.json; keep the old ones)
// The tests then prove every older save either plays on to the end or gets the plain message.

import { GameError } from "./engine/game.js";
import { store } from "./engine/store.js";
import { NAME } from "./data/name.js";

export const STATE_VERSION = 1;
export const OLD_SAVE = `This game was saved by an older version of ${NAME} and can't be picked up. Start a new game instead.`;

const UPGRADES = {
  0: (s) => s, // states from before saves had a version number: same shape as version 1
};

export const versionOf = (s) => (Number.isInteger(s?.v) ? s.v : 0);

// The state at the current version, or null if it can't be upgraded. Never changes `s` itself.
export function upgradeState(s) {
  if (!s || typeof s !== "object") return null;
  let v = versionOf(s);
  if (v === STATE_VERSION) return s;
  if (v > STATE_VERSION) return null;
  s = structuredClone(s);
  while (v < STATE_VERSION) {
    const step = UPGRADES[v];
    if (!step) return null;
    s = step(s);
    if (!s) return null;
    s.v = ++v;
  }
  return s;
}

// Wraps a defineGame description so every rule the kit calls sees an up-to-date state.
// Use it as: export default defineGame(withSaves({ ...the game... }))
export function withSaves(spec) {
  const out = { ...spec, createGame: (o) => Object.assign(spec.createGame(o), { v: STATE_VERSION }) };
  const wrap = (name, tooOld) => {
    const fn = spec[name];
    if (fn) out[name] = (s, ...rest) => { const u = upgradeState(s); return u ? fn(u, ...rest) : tooOld(s, ...rest); };
  };
  wrap("applyAction", () => { throw new GameError(OLD_SAVE, { key: "save.old" }); });
  wrap("currentPlayerId", () => null);
  wrap("isOver", () => true); // a save that can't be upgraded counts as finished, so nothing tries to play it
  wrap("viewFor", (s) => ({ tooOld: true, v: versionOf(s) }));
  wrap("chooseAction", () => null);
  wrap("fallbackAction", () => null);
  wrap("aiDelay", () => 0);
  wrap("turnKey", () => "old");
  wrap("timeout", (s) => s);
  wrap("note", (s) => s);
  wrap("setPlayerType", (s) => s);
  return out;
}

// For the title screen: is there a saved game on this device, and can it be picked up?
// "none", "ok" or "old". An "old" save is removed so the message shows only once.
export function savedGame(game) {
  const box = store(game.id), saved = box.get("local");
  if (!saved?.state) return "none";
  if (!upgradeState(saved.state)) { box.remove("local"); return "old"; }
  return game.isOver(saved.state) ? "none" : "ok";
}
