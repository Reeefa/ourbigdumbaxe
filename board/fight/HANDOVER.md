# fight handover
Status: thieves and the camp done on branch fight (dfbb407); next: other enemy kinds' patterns.
- Files: game/sim/thief.js (startCamp, stepCamp, stepThief), plus ai.js, mount.js, moves.js (thieves left out of planning, beasts, grabs), combat.js (every hit knocks a thief down, no damage), magic.js (dropCarried uses carry.items; empty thief flees), hero.js (sleep state), world.js (stepCamp instead of stepStage while w.camp).
- Earlier: ai.js planner, enemy.js scripts, stage.js + data/stages.js, magic.js, mount.js (see git log).
- Still guesses: magic effectsWait 60, beast attack hit frames, scrollFrom/keepBehindOnScreen/spawnOffscreen, holdOffset, giantHoldOffset, shot height/box/range, pickupBody; camp entryGap 60, enterX, wake on button.
- Not built yet: tall soldier, hulk, knight, overlord minds; bosses; nextStage(w) after the camp; enemy edge guard (40 frames); duel; two-player camera rules (research 9ea2ead); in-stage runner scenery (actors 52-58, can't be hit).
