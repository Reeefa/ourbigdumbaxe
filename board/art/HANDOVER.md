# art handover
Status: the gate between levels drawn from the light column (branch art 6dfa172); next: one long layout + prompt per stage for stages 1-3.
- Gate: tools/art/gate.mjs -> game/art/gate.js; preview tools/art/gate-preview.py (stand-in street). Fight has the note to wire it.
- Waiting on the owner's 16 Midjourney pictures (stages 1-3, one per section); cut each with tools/art/cut-stage.py to its section width.
- Layouts: tools/art/levels-layout.py reads game/data/stages.js terrain; prompts in docs/art/requests/levels/PROMPTS.md.
- Map: tools/art/map.mjs PLACES.
- Dazed pictures still in enemies.js; fight no longer uses them, so they can go.
