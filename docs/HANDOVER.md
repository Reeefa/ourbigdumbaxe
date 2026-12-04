# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-03 late: on the page (`game/play.js`): menus -> stage 1 (portal, title card, go arrow, HUD, sounds from `game/sfx.js`) -> stage-clear tally -> camp with thieves (art's camp picture, ui's hints) -> morning card -> score screen. Continues let the others play on (ui's `continueQueue`). No stage 2 yet: the camp ends the run until fight's `nextStage`. 257 tests; screens clean incl. play-camp.
Stand-ins in play.js: the spell scene (dim + one effect per enemy). Fight's tall soldier, hulk and knight fight (not placed in a stage yet). ui's duel screens wait for fight's duel.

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
- fight: other enemy kinds, bosses, `nextStage`, stage 2, the duel; the portal opening scene.
- ui: two-player duel screens, real input for the camp wake-up hint.
- art: camp picture, spell scenes, stage 2 background.
- research: open items (Overlord close attack, magic effect lifetimes, arena depth).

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
