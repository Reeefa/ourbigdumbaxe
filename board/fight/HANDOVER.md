# fight handover
Status: portal moment done (branch fight 1d928cd): out of one at every stage start, into the next after the final fight; NEXT 1 ticked.
- game/sim/portal.js: arrive (world held while it opens, heroes out one by one, then walk-in), leave (opens after stageEndDelay, game walks heroes in, close, stageDone). Last stage: no portal.
- Numbers: tuning.stage.portal, all ours. Stage data can override with portal: { start: [x, z], end: [x, z] }.
- play.js draws w.portal (small edit, flagged to lead).
- Next: stage 7 overlord's entrance and the ending; terrain numbers when research lands.
