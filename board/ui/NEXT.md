# ui: NEXT
The game is on the page: `game/play.js` (lead's) draws the world and opens your HUD and overlays. Put new screens in your own files; note the lead how to call them and the lead wires them in.
- [x] Continue with two or three players: the others play on while one player's countdown runs (play.js freezes everyone for now). Give the lead a step-from-the-game-loop way that doesn't poll the same input twice.
- [ ] `game/screens/scenes.js`: drawn on the game's 320x224 canvas: the "go on" marker, stage clear (points tally), and a stage title card. Functions taking (g, world, t).
- [ ] Sound in play: which stand-in plays on hit, knockdown, pickup, magic, beast, continue; a `playEvents(world, prev)` that reads the world each frame.
