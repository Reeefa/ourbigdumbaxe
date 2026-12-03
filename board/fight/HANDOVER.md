# fight handover
Status: pose list sent to art; core movement sim on branch fight (d75ecfd), next is attacks.
- game/sim/hero.js: hero state machine (stand, walk, run, jump, dash). Inputs are held buttons per frame; presses found by edge against h.held.
- game/sim/world.js: world = { frame, rng, bounds, actors }. Default floor band depth 0..80 until stages bring their own.
- Depth grows toward the viewer; "up" lowers depth. Height y grows up.
- Dash is the movement only (hop arc to dashHop, run speed, 20 frames); its hit and bounce come with item 4.
- Next: item 3, attacks (range choice, combo, finisher, grab and throw, boxes, damage, flinch, knockdown).
