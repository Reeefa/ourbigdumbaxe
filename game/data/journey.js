// The map screen between stages (ui's drawMap in game/screens/scenes.js): where each stage sits on the
// map, and the short note typed after each of stages 1-5. NOTES are a DRAFT for the owner to rewrite: the
// original types a note here too (research, modes.md "Between stages"), ours tell our own story.
// Art draws the map picture to match STOPS (320x224, the canvas); until then a stand-in is drawn in code.

// Stage n's spot on the map: taken from art's map (game/art/map.js), so the stops sit on its picture.
// The label is art's place name (empty until the owner picks the place).
import { STOPS as ART_STOPS } from "../art/map.js";
export const STOPS = Object.fromEntries(ART_STOPS.map((s) => [s.stage, { x: s.x, y: s.y, label: s.place }]));

// After stage n (the key), on the way to stage n + 1.
export const NOTES = {
  1: "The robots ran for the river. We follow them at first light.",
  2: "The ferry is ours. Across the water, their trail leads to the old ruins.",
  3: "The ruins hid their workshop. Hills block the way on, so we go under them.",
  4: "Out of the hot cave at last. Their fortress gate is right ahead.",
  5: "Their boss must be inside. The real fight starts now.",
};
