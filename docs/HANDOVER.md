# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-08 (twelfth merge): art's stage layouts for Midjourney at the new heights, three ways each (full, halves, sections), on the owner's page; fight's stage 7 playthrough (the bot beats the overlord and knights) and easy ending after stage 5. 407 tests, 124 screens clean.
All 7 stages play start to finish in plain blocks: ready for the owner's play test.
Waiting on the owner: play test; Midjourney pictures and which way (full, halves, sections) works best; LEVELS.md drafts and the map/ending story lines.
For the play test: in stage 7 the knights pin heroes against the screen edge and hit them as they get up.
Blocked: `Games\GAMES.md` and `Games\_library\INBOX.md` on Drive can't be edited from here (Drive refuses changes to files the connector didn't make); the master Games project adds Axe and the INBOX-PENDING lines.

## Story (owner, 2026-12-06; replaces the Africa story)
Today's Paradise Valley, Detroit, then Eatonville, Florida, then Harlem, New York: each stage ends at the robots' pizza restaurant, the final fight restores order and the next portal opens. Still 7 stages; 4-7 are Prince George's County MD, Randallstown MD, Olympia Fields IL, Barrett TX (overlord); the funfair is dropped; the pizza-restaurant duel arena stays. Kept: portal, locals fight by mistake, biological aliens, no children as enemies. Locals lie still 10 s then fade out when beaten or knocked into a pit or water; they no longer turn friendly. Briefs: `docs/LEVELS.md`.

## Owner, 2026-12-03
- Up to three players together, eventually.
- Add a down-stab on enemies lying down (not in the original; our own edit).
- Real sound waits until the owner is back on the PC (big library, local sound and music generation); stand-ins are fine for development. Music idea approved: an African band against the robots' pizza-parlour show band.
- Grade names: the six middle ones are stand-ins for the owner.

## Sessions
Fight: knights' pinning at the screen edge, for the owner to judge in the play test. Research: done until the play test. Art: waits for the owner's Midjourney pictures. UI: waiting.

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
