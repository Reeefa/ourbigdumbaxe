# fight: NEXT
Numbers: `game/tuning.js`. Spec: `docs/research/*.md`. Story and owner's points: `docs/HANDOVER.md`.
Owner, 2026-12-03: up to three players together, eventually. Keep the sim working for any number of heroes (no two-player-only code); a third hero's spacing and enemy targeting can come later.
- [x] Owner, 2026-12-03: add a down-stab on enemies lying down (not in the original, our own edit). Attack while standing over a downed enemy stabs down; new numbers in a `move.downStab` entry, marked "Owner's addition" in docs/TUNING.md. Tests. Pose request to art if it needs one.
- [x] Enemy patterns and movement from research (two attackers per hero, spacing, waiting crowd), soldiers and thrower first; seeded choices.
- [x] Stage 1 on art's background (`game/art/stages/stage1-*.png`, 1760 px, street from y 147): our own screen locks and waves (rule 2). Locals are never killed: knocked down, dazed, get up. `node --test` plays it through. Note the lead when it's in.
- [x] Magic from research's cast timeline.
- [x] Mounts from research (beasts.md / mounts.md).
