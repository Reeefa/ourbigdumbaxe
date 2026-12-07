# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-06 (eighth merge): fight's stages 1-3 re-laid for Detroit, Eatonville, Harlem with terrain (plain blocks, no stage art; sections and joins in fight's note, copied into docs/LEVELS.md), new story notes (journey.js, ending.js, drafts for the owner); ui's Terrain test option, ending on terrain, 4-7 music moods; art's per-spell symbols and the new US map (4-7 still stand-in spots heading west). 386 tests, 100 screens clean.
Next: fight lays out 4-7 and adds place names as stage titles; art moves the map's 4-7 spots to the real places and makes the Midjourney plans for stages 1-3; ui renames the old screens scenes (docks, ferry, tree) to the new places.
Owner's correction stands: beaten locals lie still 10 s, then fade out.

## Story (owner, 2026-12-06; replaces the Africa story)
Today's Paradise Valley, Detroit, then Eatonville, Florida, then Harlem, New York: each stage ends at the robots' pizza restaurant, the final fight restores order and the next portal opens. Still 7 stages; 4-7 are Prince George's County MD, Randallstown MD, Olympia Fields IL, Barrett TX (overlord); the funfair is dropped; the pizza-restaurant duel arena stays. Kept: portal, locals fight by mistake, biological aliens, no children as enemies. Locals lie still 10 s then fade out when beaten or knocked into a pit or water; they no longer turn friendly. Briefs: `docs/LEVELS.md`.

## Owner, 2026-12-03
- Up to three players together, eventually.
- Add a down-stab on enemies lying down (not in the original; our own edit).
- Real sound waits until the owner is back on the PC (big library, local sound and music generation); stand-ins are fine for development. Music idea approved: an African band against the robots' pizza-parlour show band.
- Grade names: the six middle ones are stand-ins for the owner.

## Sessions
Fight: terrain engine, then locals flash away, then stages 1-3 to LEVELS.md. Research: terrain numbers. Art: new stage plans for Midjourney once layouts exist. UI: sound and music moods for the new places.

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
