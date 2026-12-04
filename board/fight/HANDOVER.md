# fight handover
Status: research's confirmed numbers swapped in on branch fight (332888a); next is enemy patterns and movement.
- Bodies are now [centre in front, centre up, half w, half h] (tuning.hero.body, enemy kinds .body); bodyBox turns with facing. overlaps() is strict on all three axes; hitDepth 8, grabHitDepth 12.
- hittable(): flinching hero hittable again after 10 frames, enemy after its 15-frame flinch; guard (20 frames) after a hero gets up. Lying/flying/getting up never hittable: no down-stab.
- Timers by side: tuning.score (heroes: lie 30, get up 20) and tuning.enemy (flinch 15, flight 3.5/4, small fighter 1, lie 60, get up 20). A beaten hero lies 30 then dies; a beaten enemy dies on landing.
- Thrown enemies use tuning.move.thrown (4/3, lie 30, knock down others for 8); throwFlight is for heroes thrown by enemies.
- Back attacks run tuning.move.back[role] straight from research's numbers.json shape.
- Not done: enemy edge guard (40 frames if it got up at the screen edge) and the actor-12 10-frame get-up; need the screen/stage first.
- Next, item 2: research's enemies.md "Movement rules in full" + numbers.json enemy.attackersPerHero/spacing/walkSpeeds/movement; soldiers and thrower first, seeded from world.rng.
