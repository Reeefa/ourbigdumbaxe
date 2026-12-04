# fight handover
Status: enemy kinds done on branch fight (d58c2ed): tall soldier, hulk, knight; next: bosses (giant, overlord, orb -> knight).
- Files: game/sim/ai.js (pickAttack per kind, spinPick, braces, lineUpAtEdge), enemy.js (knight leap via stepDash with mv.speed, moveTurns), tuning enemy.moveBoxes/moveTurns/tallSpin/knight/braces/nearEdge; tests/sim-kinds.test.js. Camp/thieves: game/sim/thief.js.
- Research 8879b7b answered my questions, not applied yet (small): beast hit frames (breath flame 0-24 with flicker lengths; sweep hits 2-3, 9-10 behind, turns 13, 15-16 and 22-23 other side) and magic effects (amazon 5 effect drop ~30-50; rest keep effectsWait 60). Overlord: bosses.md (orb every 180 if a slot is free, 35 raise; cast 8 to both when lined up 100+ px inside the screen 25 frames).
- Still guesses: see TUNING.md (camp entryGap, wake on button, nearEdge, moveTurns, knight leap height).
- Not built yet: bosses; nextStage(w); enemy edge guard (40 frames); duel (arena in research mode.duelArena); two-player camera rules; in-stage runner scenery.
- Art says thieves are now hero-size (96x80); body box kept at research's [0,24,10,24] (rule 1) unless the owner wants bigger.
