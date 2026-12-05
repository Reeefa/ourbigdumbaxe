# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-05 (fourth merge): research (duel variants), ui (duel HUD on phones, no pots) and fight (stage 3) merged; main e0871ac+. Stages 1-3 play end to end: stage 1 > camp > map > stage 2 > camp > map > stage 3 > camp > "More stages coming" (play.js `go`). Options has "Start at stage" for play testing (menus.js OPTIONS `start`; play.js jumps there with `nextStage`). 312 tests, 94 screens clean (new: play-start3).
Owner, 2026-12-05: finish stages 1-3 and every basic feature for play testing before moving on. All NEXT lists say so; stages 4-7 are parked.
Git fix (2026-12-05): session clones only tracked origin/main, so a push didn't update origin/<branch> and the end-of-session check reported pushed commits as unpushed. `tools/board.mjs` now sets the fetch rule to every branch on `start` (and every command).
Owner, 2026-12-04: stage backgrounds are one long Midjourney picture per stage; stage 1's long trial prompt is in docs/ART.md.
Music rule in play.js (stand-in): "boss" when a giant or overlord is on, or the camera is past 85% of the stage; "duel" in the duel.

## Heroes (owner, 2026-12-02)
Mike = fighter (balanced), Joe = amazon role (strong magic), Cretched = dwarf (strong attacks). Looks in `docs/ART.md`. Two players can't pick the same hero (research).

## Story (owner, 2026-12-03)
The heroes and the animatronics (ape, rat, chef dog) come through a portal into Africa. Locals fight the heroes by mistake, blaming them for the robots; they are never killed (knocked down, sit up dazed, get up) and turn friendly when the robots show up. Biological aliens in the roster, good variety, no children as enemies.

## Owner, 2026-12-03
- Up to three players together, eventually.
- Add a down-stab on enemies lying down (not in the original; our own edit).
- Real sound waits until the owner is back on the PC (big library, local sound and music generation); stand-ins are fine for development. Music idea approved: an African band against the robots' pizza-parlour show band.
- Grade names: the six middle ones are stand-ins for the owner.

## Sessions
- fight: duel variants, edge guard and lock stalls, camera rules, research's gaps; bot play-through of stages 1-3.
- research: stage 3 check; stages 1-3 gap list to everyone.
- art: stage 3 seam; no stand-in frames in stages 1-3; stage 1 long picture when the owner has it.
- ui: touch Magic hidden in the duel; stand-in sounds everywhere; full flow at both sizes.

## Spec points
- The original has no down-stab on fallen enemies; the owner wants one added (2026-12-03).
- Magic defaults to hold to choose the level, with a spend-all option.
- 7 stages, plus a duel ladder of 15 rounds.
- The end screen has 8 grades; only the top and bottom names are known, so the middle names will be the owner's to pick.

## Borrowed from other games
| What | From | Date |
| --- | --- | --- |
| Save versions (`game/save.js`), name in one place (`game/data/name.js`, `tools/web/set-name.js`) | Charles Mansion, via the kit template | 2026-12-02 |
| Turn routine, sessions layout, `tools/board.mjs` | Rancher (`Reeefa/rancher`) | 2026-12-02 |
