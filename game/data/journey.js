// The map screen between stages (ui's drawMap in game/screens/scenes.js): where each stage sits on the
// map, and the short note typed after each of stages 1-5. NOTES are a DRAFT for the owner to rewrite: the
// original types a note here too (research, modes.md "Between stages"), ours tell our own story.
// Art draws the map picture to match STOPS (320x224, the canvas); until then a stand-in is drawn in code.

// Stage n's spot on the map: taken from art's map (game/art/map.js), so the stops sit on its picture.
// The label is art's place name (empty until the owner picks the place).
import { STOPS as ART_STOPS } from "../art/map.js";
export const STOPS = Object.fromEntries(ART_STOPS.map((s) => [s.stage, { x: s.x, y: s.y, label: s.place }]));

// After stage n (the key), on the way to stage n + 1. The owner's places so far: 1 the portal town,
// 2 a riverside market, 3 a fishing village (by ferry), 7 an abandoned funfair; 4-6 not chosen yet.
export const NOTES = {
  1: "The robots ran for the river. We follow them to the market at first light.",
  2: "The market is ours again. We take the ferry across to a fishing village.",
  3: "The village is safe. Their tracks lead on, away from the water.",
  4: "Closer now. At night we hear a far-off tune, wobbly and out of tune.",
  5: "Lights ahead: an old funfair, long shut. Their boss is in there.",
};
