# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-06 (seventh merge): fight's terrain (heights, steps, drops, pits, water, walls, falls, edge-aware enemies, jumping up, terrain test stage 0), ui's new-setting sounds and music moods, art's big spell scenes merged. Lead drew terrain in play.js: bodies at gy + y, sort by z then gy, sinking in pits (clipped, fading), locals' fade, enemy jump pose, plain terrain blocks for stages with no art, start at stage 0. 385 tests, 98 screens clean.
Owner, 2026-12-06: stages 4-7 are Prince George's County MD, Randallstown (Baltimore) MD, Olympia Fields (Chicago) IL, Barrett (Houston) TX (overlord). Briefs for all 7 in `docs/LEVELS.md` (drafts). A later version gets different paths to the end.
Owner's correction: beaten locals lie still 10 s, then fade out (not flash away); art's flash-out is kept as inspiration for the portals between levels.
Stage backgrounds wait for fight's new layouts; joins on plain or matching scenery (docs/ART.md).
Not built (fight): statues, the overlord's entrance (stage 7).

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
