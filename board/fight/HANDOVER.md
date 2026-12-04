# fight handover
Status: bosses done on branch fight (4323de4): overlord summons, spell and sweep; giant charge; next: nextStage(w) after the camp.
- Files: game/sim/boss.js (overlordChoice, startBossMove/stepBossMove, stepOrb, startEnemySpell/stepEnemySpell), enemy.js (boss moves), ai.js (overlord sweep, giant dash), magic.js (byEnemy spells), world.js (orbs); tuning group overlord; tests/boss.test.js. Earlier: thief.js (camp), sim-kinds tests (tall soldier, hulk, knight).
- Research notes not applied yet (small): beast hit frames (breath flame 0-24 with flicker lengths; sweep hits 2-3, 9-10 behind, turns 13, 15-16 and 22-23 other side); stage start auto-walk (mode.stageStart: walk right till 64 px in, then 10 locked frames); ending sequence (mode.ending) when the overlord falls (falls at half gravity).
- Still guesses: TUNING.md (camp, nearEdge, moveTurns, knight leap height, overlord knightVariant and spell scene).
- Not built yet: nextStage(w); stages 2-7 layouts; enemy edge guard (40 frames); duel (arena: research mode.duelArena, floor depth 491-618 at x 704-1024); two-player camera rules; in-stage runner scenery; overlord sits still until its entrance.
