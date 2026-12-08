# fight handover
Status: NEXT 1-3 done (branch fight eb6458c): terrain to the ROM numbers, art's gate on every stage, stage 7 overlord entrance and ending trigger.
- Terrain: stepUp 0, edges stop walkers, fall-out wait 60 then come back at screen x 152; walkUp stairs flag for riders; heights per stage listed in my note to lead.
- Gate: play.js drawPortal uses game/art/gate.js; tuning.stage.portal open 32 / close 24.
- Stage 7: tuning.overlord.entrance {to 232, hold 90}, fallGravity 0.5; knights end with it; stageDone after it lands.
- Open: the plain bot can't beat the overlord (not a test); easy's short ending untouched.
