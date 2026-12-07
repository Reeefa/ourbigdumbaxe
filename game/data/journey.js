// The map screen between stages (ui's drawMap in game/screens/scenes.js): where each stage sits on the
// map, and the short note typed after each of stages 1-5. NOTES are a DRAFT for the owner to rewrite: the
// original types a note here too (research, modes.md "Between stages"), ours tell our own story.
// Art draws the map picture to match STOPS (320x224, the canvas); until then a stand-in is drawn in code.

// Stage n's spot on the map: taken from art's map (game/art/map.js), so the stops sit on its picture.
// The label is art's place name (empty until the owner picks the place).
import { STOPS as ART_STOPS } from "../art/map.js";
export const STOPS = Object.fromEntries(ART_STOPS.map((s) => [s.stage, { x: s.x, y: s.y, label: s.place }]));

// After stage n (the key), on the way to stage n + 1. The owner's places (docs/LEVELS.md, 2026-12-06):
// 1 Paradise Valley, Detroit; 2 Eatonville, Florida; 3 Harlem, New York; 4 Prince George's County, Maryland;
// 5 Randallstown, Maryland; 6 Olympia Fields, Illinois; 7 Barrett, Texas (the overlord). Each stage ends at
// the robots' pizza restaurant: the fight there restores order and opens the next portal.
export const NOTES = {
  1: "Order is back in Detroit. A new portal hums by the pizza ovens. Next: Eatonville.",
  2: "Eatonville can breathe again. The next portal pulls us north, to Harlem.",
  3: "Harlem's lights are back on. The portal points south, to Maryland.",
  4: "Prince George's County is quiet. The trail runs on to Randallstown.",
  5: "Randallstown is safe. The next portal drags us west, to the edge of Chicago.",
};
