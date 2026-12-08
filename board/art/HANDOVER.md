# art handover
Status: all 7 stages' layouts and prompts done three ways (full, halves, sections) at the new heights (branch art 8353d37), on the owner's page; next: wait for the owner's Midjourney pictures and which way works best.
- tools/art/levels-layout.py draws all stages from game/data/stages.js; section list, prompts, floors and join kinds are at its top. Blur 30 at 3x.
- Owner's page "Axe stage backgrounds" (claude.ai artifact MxfJtXPLvFrJNWYdNiCADu), built from PROMPTS.md.
- When pictures come: cut with tools/art/long-stage.py cut (full/halves) or cut-stage.py (sections), soften joins with blend-joins.py.
- Gate between levels: tools/art/gate.mjs -> game/art/gate.js (wired by fight).
- Dazed pictures still in enemies.js; fight no longer uses them, so they can go.
