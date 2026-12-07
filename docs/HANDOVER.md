# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-06 (sixth merge): art's second pass merged (in-betweens, smears, robot sparks, 18 more locals; 368 tests, 98 screens clean).
Owner, 2026-12-06: redesign every level from start to finish, with height (ledges, pits, steps, bridges), in a new setting. The terrain research is in `docs/research/terrain.md`; the plan is in `docs/FEATURES.md` ("Terrain and the level redesign").
Now: fight builds terrain into the engine on a test stage (data separate from art); research measures the original's terrain numbers. Stage layouts, art and sound for stages wait for the owner's new setting.
Still from 2026-12-05: stage backgrounds on hold until they're redesigned with the new levels; joins on plain or very similar scenery (docs/ART.md).
Not built (fight): statues, the overlord's entrance (stage 7), research's "two villagers asleep".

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
Fight: terrain engine. Research: terrain numbers. Art and ui wait for the new setting.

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
