// The map screen between stages (ui's drawMap in game/screens/scenes.js): where each stage sits on the
// map, and the short note typed after each of stages 1-5. NOTES are a DRAFT for the owner to rewrite: the
// original types a note here too (research, modes.md "Between stages"), ours tell our own story.
// Art draws the map picture to match STOPS (320x224, the canvas); until then a stand-in is drawn in code.

// Stage n's spot on the map: x, y on the 320x224 canvas, kept above the note box (y 174 down).
// The route runs through them in order.
export const STOPS = {
  1: { x: 40, y: 150, label: "Market" },
  2: { x: 96, y: 136, label: "River" },
  3: { x: 150, y: 140, label: "Ruins" },
  4: { x: 196, y: 104, label: "Hills" },
  5: { x: 236, y: 80, label: "Hot cave" },
  6: { x: 266, y: 58, label: "Gate" },
  7: { x: 290, y: 40, label: "Fortress" },
};

// After stage n (the key), on the way to stage n + 1.
export const NOTES = {
  1: "The robots ran for the river. We follow them at first light.",
  2: "The ferry is ours. Across the water, their trail leads to the old ruins.",
  3: "The ruins hid their workshop. Hills block the way on, so we go under them.",
  4: "Out of the hot cave at last. Their fortress gate is right ahead.",
  5: "Their boss must be inside. The real fight starts now.",
};
