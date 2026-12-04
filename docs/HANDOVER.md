# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-04: on the page (`game/play.js`): menus -> stage 1 (walk-in, portal, title card, music, art's spell scenes) -> tally -> camp -> morning card -> `nextStage` (false until fight lays out stage 2, so the score screen) . Wired but not reachable yet: stage 7's ending (ui's `drawEnding`, when the last stage is 7 and cleared), easy's stop after stage 5, the overlord's orbs and spell (a storm on the heroes stands in for its scene). 284 tests, 76 screens clean.
Art's stage 2 background is in (`stage2-*.png`, 2077 px); fight lays out STAGES[2].
Music rule in play.js (stand-in): "boss" when a giant or overlord is on, or the camera is past 85% of the stage.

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
- fight: stage 2 layout on art's background, then the duel.
- ui: the map screen between stages; duel wiring help.
- art: the map picture; the overlord's spell scene; stage 3's place with the owner.
- research: the map screen; stages 2-7 pacing tables.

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
