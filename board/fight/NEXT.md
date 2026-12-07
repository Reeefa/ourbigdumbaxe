# fight: NEXT
Owner, 2026-12-06: new setting (Paradise Valley Detroit, Eatonville FL, Harlem NY, today) and every level redesigned with height. Read docs/LEVELS.md and docs/research/terrain.md.
- [x] Terrain in the engine. Plain data in the stage, separate from art: platforms (floor-space parallelogram + height), holes (pits, water), walls. Bodies get height above ground: walk up low steps, jump up onto high ground, drop off edges unhurt. Use research's numbers when they land; until then best guesses in a new tuning group `terrain`, marked guess in docs/TUNING.md.
- [ ] Falling in a hole: enemies gone, players lose a life and come back on safe ground nearby, beasts gone. Knockback, throws, dashes carry bodies over edges.
- [ ] Locals (owner): beaten, or knocked into a pit or water, they flash away; no more sitting up dazed, and they no longer turn friendly when the robots show up.
- [ ] AI: `edgeAware` flag per enemy type; chasers jump up at a player on high ground. Running jumps clear gaps.
- [ ] A test stage (Options "Start at stage": "Terrain test"): a step, high ground, a bridge over water, a two-pit arena; sim tests for each rule. Plain blocks are fine.
- [ ] Re-lay stages 1-3 from docs/LEVELS.md (Detroit, Eatonville, Harlem), each ending at the robots' pizza restaurant; terrain as data; keep the original's lock counts and pacing. Story notes in game/data/journey.js and ending.js to the new places (drafts for the owner; no funfair). Note to lead and art with each stage's section lengths and join points.
