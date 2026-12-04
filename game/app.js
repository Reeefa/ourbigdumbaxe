// The page: the menus (game/screens/menus.js), then the game (game/play.js), then back to the menus.
// Controls (game/input.js) are made once and shared by both.

import { createInput } from "./input.js";
import { openMenus } from "./screens/menus.js";
import { startPlay } from "./play.js";
import { store } from "./engine/store.js";
import { ID } from "./data/name.js";

const prefs = store(ID);
const input = createInput({ players: 1 });
const root = document.querySelector("#app");
let menus = null, run = null;

function toMenus(start = "title") {
  run = null;
  input.setPlayers(1);
  menus = openMenus({ root, input, prefs, start, onStart(settings) {
    menus.close(); menus = null;
    play(settings);
  } });
}
// The game; "Try again" after a duel starts it over with the same settings.
function play(settings) {
  run = startPlay({ root, input, prefs, settings, onQuit: () => toMenus(), onAgain: () => play(settings) });
}

toMenus();
window.__axe = { input, get menus() { return menus; }, get run() { return run; } }; // for browser tests and the screens tool
