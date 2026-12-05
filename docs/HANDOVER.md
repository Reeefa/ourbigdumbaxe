# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-05 (fifth merge): research, art, ui and fight merged; every session's stages 1-3 list is done. Main is the play-test build: stages 1-3 end to end (stage > camp > map > ... > "More stages coming"), Options "Start at stage". 332 tests (stages 1-3 at easy/normal/hard with 1-3 players), 98 screens clean.
Owner, 2026-12-05: finish stages 1-3 and the basics before moving on; stage backgrounds (and statues, which are scenery) are on hold until after play testing, then redesigned. Joins between Midjourney sections go on plain or very similar scenery (docs/ART.md).
Everyone waits for the owner's play test notes; stages 4-7 stay parked.
Git fix (2026-12-05): `tools/board.mjs` sets every clone to track all branches, so a pushed branch no longer shows as unpushed at the end of a session.
Boss music (ui): starts when the stage's final lock engages (stage 1 at 1760, 2 at 1760, 3 at 1821), or when a giant or overlord is on; "duel" in the duel.
Not built (fight): statues (scenery, wait with backgrounds), the overlord's entrance (stage 7), research's "two villagers asleep" (unclear).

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
All four wait for the owner's play test of stages 1-3.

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
