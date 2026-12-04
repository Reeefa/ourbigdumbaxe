# fight handover
Status: all NEXT items done on branch fight (0b9c95a): down-stab, enemy minds, stage 1, magic, beasts; waiting for a new NEXT list.
- Files: game/sim/ai.js (planner: two attackers per hero, sides, wait crowd; think() per enemy), enemy.js (scripts by variant via tuning.enemy.hitsByVariant + moveAnims + moveBoxes, charge, rush, thrower's shot, giant grab, locals' cheer/leave, keepOnScreen), stage.js + game/data/stages.js (camera, spawns with slots and flags, locks and waves, robots' arrival, beasts in records), magic.js (button, spell timeline, pickups, thrower's pots), mount.js (beasts, riding, knock-offs, enemy claims).
- World: createWorld({ heroes, stageId, difficulty, life }); while world.spell runs everything else is frozen.
- Tests: tests/stage.test.js has a bot (exported) that plays stage 1 through with 1 and 3 heroes, on easy and hard.
- Still guesses (asked research): magic effectsWait 60, beast attack hit frames, scrollFrom/keepBehindOnScreen/spawnOffscreen, holdOffset, giantHoldOffset, shot height/box/range, pickupBody.
- Not built yet: tall soldier, hulk, knight, overlord minds (pickAttack returns null for them); thieves and camps; enemy edge guard (40 frames); duel; two-player camera rules from research 9ea2ead; kind 6 is a thief per research (tuning key still smallFighter).
