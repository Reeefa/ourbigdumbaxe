# fight handover
Status: NEXT 1-5 done (branch fight cb1789d): terrain, falls, locals lie still then fade (owner's correction), enemy AI on terrain, terrain test stage; next: re-lay stages 1-3.
- Files: game/sim/terrain.js, combat.js (endOf: locals to "flash"), enemy.js, ai.js, stage.js, data/stages.js (TEST_STAGE 0, non-enumerable), tests/sim-terrain.test.js, tests/stage.test.js, tests/bot.js (terrain sense).
- Waiting on lead: play.js draw at gy + y, plain terrain blocks, "flash"/"jump"/"pit" frames, start-at-0; ui: menu entry "Terrain test".
- Guesses: tuning terrain (stepUp 8, pitFrames 40, edgeAware, enemyJump); fade 60 frames.
- Next: item 6, re-lay stages 1-3 from docs/LEVELS.md with terrain as data.
