# fight handover
Status: NEXT 1-4 done (branch fight 4e3502e): terrain, falling in, locals flash away, enemy AI on terrain; next: the terrain test stage.
- Files: game/sim/terrain.js (groundAt, settle, pits, locals flash), combat.js (boxes at gy + y, no hits across floors, locals to "dead"), enemy.js (edgeGuard, stepJump), ai.js (jumpUp, no swings out of reach, edge swing), stage.js (no robotsArrive), tests/sim-terrain.test.js, tests/stage.test.js.
- Model: y = height above the floor under the feet, gy = that floor. Stage data `terrain: { platforms, holes, walls }`.
- Guesses (tuning terrain): stepUp 8, pitFrames 40, edgeAware knight/overlord/thief, enemyJump.
- Waiting on the lead for play.js drawing at gy + y, and "jump"/"pit" frames.
- Next: item 5 test stage (needs an Options entry: ui's/lead's menu; I'll add the stage data and say where it hooks in), item 6 re-lay stages 1-3.
