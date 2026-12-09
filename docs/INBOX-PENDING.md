# Reusable things

One line each (what, where, one sentence). The lead passes them to `Games\_library\INBOX.md`.
- Real-time controls: `game/input.js` (ui). Gamepad first, keyboard and touch buttons, one or two players, double-tap run, six button layouts; plain JSON per frame.
- Screens tool: `tools/screens.mjs` (ui). Shoots every scene at 1440x900 and 390x844 and fails on page errors or a too-wide page; any kit game, change SCENES.
- Pixel painter: `tools/art/pix.mjs` (art). Shading, outline, rotate and shift, PNG writer, no packages.
- Body rig: `tools/art/rig.mjs` (art). Draws side-view brawler bodies in poses; any side-on game.
- Brawler enemy planner: `game/sim/ai.js` (fight). Two attackers per hero, one each side, the rest hover; spacing per kind; any number of heroes; plain JSON, seeded.
- Axe: vanish in a column of light (game/art/flashout.js, tools/art/flashout.mjs)
- Axe: pixel flame, lightning bolt, summoning circle, shock ring, stone spike helpers (top of game/art/spells.js)
- Stage fitter: `tools/art/fit-stage.py` (art). Fits one long Midjourney picture to a side-on stage's terrain; any belt-scroll game.
