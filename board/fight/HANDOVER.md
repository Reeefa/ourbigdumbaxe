# fight handover
Status: jump, dash, dash-jump and back attacks plus the down-stab done on branch fight (2548b7e); next is health bars, lives, respawn and continues.
- moves.js bottom: strike() hits a box once per target per list (low=true also hits lying foes); startAirAttack/stepAirAttack (jumpAttack -> dashJumpThrust or fall on a running jump); stepDashHit; startBackAttack/stepBackAttack run tuning.move.back[role].
- hero.js: back attack = pressed.back (input.back, or attack+jump both down with one new); "bounce" state after a dash connects; air move cleared on landing.
- combat.js: OPEN adds bounce and back; applyHit on a lying target only takes damage (dead if beaten).
- Air boxes hang below the hero (tuning.move.airBoxesHang, guess). Five questions asked of research; swap in answers.
- Next: item 5 (health bars, lives, respawn with invincibility, continues). tuning.score has the numbers; heroes need invincible counting down and hittable() already checks it.
