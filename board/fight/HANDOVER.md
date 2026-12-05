# fight handover
Status: duel variants, edge guard and the edge stall done on branch fight (098a469); next the 2-3 player camera rules.
- Files: game/data/stages.js (stages 1-3), game/sim/stage.js, duel.js, ai.js (side with room at the screen edge), combat.js (edge guard), enemy.js keepOnScreen; tests/edges.test.js, stage3.test.js.
- Owner, 2026-12-05: stages 1-3 and every basic feature ready for play testing; no stage 4 yet.
- Left on NEXT: 2/3-player camera (1 px/frame scroll, midpoint and 224 px gap rules), beast hit frames, research's stage 1-3 gaps (extra slots 4+2 with the mid-stage giants, statues, fleeing villagers, boss music at the final lock, stage 1 rider as a pot carrier), the 1-3 player x easy/normal/hard bot matrix.
- Guesses: nearEdge 32 also decides "at the screen edge" for the edge guard; "tail/breath beast" read as our breath beast; arena depth 72.
