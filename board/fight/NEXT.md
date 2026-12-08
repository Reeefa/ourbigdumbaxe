# fight: NEXT
Lead merged the portal moment and research's terrain numbers (main, tenth merge).
- [x] Rule 1: swap the `terrain` guesses for research's measured numbers (docs/research/terrain.md "Measured"; numbers.json "terrain"): step-up 0 (always jump up), raised heights +32/+48/+64/+96, no drop damage, fall-out timing, hero gone 60 frames then a life lost, comes back mid-floor with 120 frames' safety, enemies gone at once, no per-type edge flag (walls stop walkers; only bodies in the air cross into a pit). Re-check stages 1-7 against them (our 8-24 px steps become jump-ups at the original's heights) and note the lead what changed in each stage.
- [ ] Wire art's gate between levels (game/art/gate.js, frames in docs/ART.md) for the stage-end portal and every stage's arrival; stage 1 keeps its painted portal spot only if it reads better.
- [ ] Stage 7: the overlord's entrance, then the ending.
