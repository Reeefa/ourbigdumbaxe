# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-03: the game is on the page. `game/app.js` opens ui's menus; their onStart runs `game/play.js`, which steps fight's world at 60 a second, draws it with art's pictures (stage 1 background, heroes, enemies, locals, beasts with riders, pans, pickups, a simple spell scene) and opens the HUD, pause, continue and game-over screens. Stage 1 only; the end of the stage goes to the score screen for now. 236 tests, 42 screens clean (new: title, play-1p/2p/3p).
Stand-ins in play.js the sessions may replace: the spell scene (dim + one effect on each enemy), the "Go →" marker, the continue screen freezes play for everyone (ui's note: two players should play on).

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
- fight: thieves and pot drops, the stage-clear step to stage 2, the portal opening, the duel.
- ui: own the picture side of play.js with art: spell scenes, "go on" marker, stage clear; continue lets others play on.
- art: stage 2 background, the portal, the spell scenes in full.
- research: stage 2 to 7 pacing and the duel's arena.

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
