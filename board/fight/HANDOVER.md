# fight handover
Status: duel done on branch fight (04e61c3), rider knock-off fixed; stage 3 waits for art's background.
- Files: game/sim/duel.js (createDuel, stepDuel, nextRound), moves.js (isFoe with world.versus; no grabbing heroes), combat.js touches() (a hit on a ridden beast counts as a hit on its rider), mount.js opponentsOf (versus riders), tuning mode.duel/duelLineups/duelArena; tests/duel.test.js.
- Earlier: stage 2 (data/stages.js), nextStage/walk-in (stage.js), boss.js, thief.js.
- Open/guesses: duel rounds' colour variants (all 0); "tail/breath beast" read as our breath beast; arena depth 72 (original 128).
- Research not applied yet (small): beast hit frames.
- Not built yet: stages 3-7; enemy edge guard (40 frames); two-player camera rules; in-stage runner scenery; overlord sits still until its entrance.
