# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-04 (third merge): research, fight, art and ui merged; main has the duel. Story: stages 1-2 with camp and map between; stage 3's picture is in (stage3-1..3.png, street top 147), fight lays it out next. Duel (play.js `stepDuelPage`): round card -> fight -> "Round won" -> ladder -> next round; results at the end ("Try again" restarts through app.js `play`). Versus: one fight, then results. 305 tests, 86 screens clean (new: duel-arena, duel-fight).
Open: on phones the versus HUD's two 10-bar rows overlap; the HUD shows pots in the duel (no magic there).
Owner, 2026-12-04: stage backgrounds are one long Midjourney picture per stage from now on (art's docs). Stages 4-6 need their places from the owner.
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
- fight: stage 3 on art's picture and research's layout.
- ui: duel HUD on phones and no pots in the duel.
- art: waiting for the owner's places for stages 4-6.
- research: stage 3's enemies and beasts checked against fight's layout; then stage 4.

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
