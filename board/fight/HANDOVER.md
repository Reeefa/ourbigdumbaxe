# fight handover
Status: terrain in the engine and falling in done (NEXT 1-2, branch fight 62a4071); next: locals flash away.
- Files: game/sim/terrain.js (groundAt, settle, pits), hooks in world.js, combat.js (boxes at gy + y, "pit" reaction), hero.js (dash by change, no jump in mid-air), enemy.js, moves.js, mount.js, stage.js (w.terrain from stage data), thief.js and duel (flat); tests/sim-terrain.test.js.
- Model: y = height above the floor under the feet, gy = that floor's height. Stage data `terrain: { platforms: [{x:[a,b], z:[c,d], skew, h}], holes: [{..., kind}], walls: [...] }`.
- Asked the lead to draw at gy + y in play.js and scenes.js, and to draw terrain blocks.
- Guesses: stepUp 8, pitFrames 40; respawn spot = last safe ground.
- Not done: items 3-6 (locals flash away, AI edgeAware and jumping up, test stage, re-laying stages 1-3).
