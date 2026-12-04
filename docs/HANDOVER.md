# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-04 (second merge): research, fight, art and ui merged. On the page: menus -> stage 1 -> tally -> camp -> morning card -> map -> stage 2 (riverbank, market, ferry landing) -> tally -> camp -> morning -> score screen (no stage 3 yet). The map shows after stages 1-5 when the next stage exists, on art's `map.png`; its stops come from `game/art/map.js` (journey.js reads them). Any button skips the map. The overlord's spell uses art's scene. 290 tests, 80 screens clean.
Map loose ends: stop 1 sits under the note box; ui draws straight lines over art's dotted route; map notes 2-5 still say ruins, hills, hot cave, fortress, not the owner's ferry, fishing village and funfair.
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
- fight: the duel, then stage 3 once art has its background.
- ui: map fixes (route, stop 1, notes to match the owner's places).
- art: stage 3 background from the owner's Midjourney pictures; move stop 1 above the note box.
- research: stage 3 (ferry crossing) and the duel ladder in detail for fight.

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
