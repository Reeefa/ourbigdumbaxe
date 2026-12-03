# fight handover
Status: attacks done on branch fight (49e5838); next is jump, dash, dash-jump and back attacks plus the down-stab.
- combat.js: health {bars, points, perBar}, damage() carries; applyHit() picks the reaction by hit type; stepReaction() runs hurt/knocked/thrown/down/getup/held/dead. hittable() = open states only (not lying, flying, held, getting up).
- moves.js: chooseMove() is research's table; stepAttack() hits in tuning.move.active windows, once per target per swing; presses queue from frame 4 (chainFromStep). Grab in three phases; victim follows at holdOffset.
- hero.js: stepHero(world, h, input) now; reaction first, then attack, then movement.
- Inputs are still my own booleans; ui's game/input.js frames will need a small adapter when the page plays the sim (its run/back fields map to my double tap and the back attack).
- Guessed numbers are asked of research; swap them in when it answers.
- Next: item 4. The dash already moves; it needs its hit and bounce, then the air attacks and the back attack. The down-stab = dash-jump thrust hitting lying targets (lying() in combat.js).
