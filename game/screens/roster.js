// The three heroes as the menus show them. Names and looks are the owner's (docs/ART.md on the
// art branch, 2026-12-02); `role` is fight's id in game/sim and tuning. Numbers come from tuning.

import tuning from "../tuning.js";

export const HEROES = [
  { id: "mike", role: "fighter", name: "Mike", plays: "Balanced", colour: "#3d6fc8" },
  { id: "joe", role: "amazon", name: "Joe", plays: "Strong magic", colour: "#c8553d" },
  { id: "cretched", role: "dwarf", name: "Cretched", plays: "Strong attacks", colour: "#4f9a4a" },
];

export const heroById = (id) => HEROES.find((h) => h.id === id) ?? HEROES[0];
export const magicPots = (hero) => tuning.magic.potCap[hero.role];
