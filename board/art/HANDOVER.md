# art handover
Status: map stops 4-7 placed and stage 1-3 layouts with prompts sent to the owner (branch art 4e586a9); next: the portal between levels from the flash-out effect.
- Waiting on the owner's 16 Midjourney pictures (stages 1-3, one per section); cut each with tools/art/cut-stage.py to its section width.
- Layouts: tools/art/levels-layout.py reads game/data/stages.js terrain; prompts in docs/art/requests/levels/PROMPTS.md.
- Map: tools/art/map.mjs PLACES (at = ring moved off a crowded spot).
- Dazed pictures still in enemies.js; fight no longer uses them, so they can go.
