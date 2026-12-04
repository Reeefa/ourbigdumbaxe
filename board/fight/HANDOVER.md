# fight handover
Status: nextStage(w) and the stage-start walk-in done on branch fight (81ec636); stage 2 layout waits for art's background; next: duel mode.
- Files: stage.js (nextStage, startWalkIn, walkInInputs), world.js (walkIn in stepWorld, createWorld walkIn option), tuning stage.walkInUntil/walkInLocked/startSpots, enemy.js stepKnightJump (leap and hop), ai.js knight pick; tests/next-stage.test.js. Earlier: boss.js, thief.js.
- Research not applied yet (small): beast hit frames; ending (mode.ending) and easy ending after stage 5 (mode.easyEnding) are the page's/ui's; map screen between stages (mode.mapScreen) is a page scene before nextStage.
- Still guesses: TUNING.md (camp, nearEdge, moveTurns, knight turn before its leap, overlord knightVariant and spell scene, startSpots).
- Not built yet: stages 2-7 layouts; enemy edge guard (40 frames); duel; two-player camera rules; in-stage runner scenery; overlord sits still until its entrance.
