# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-03: on main: research's full spec; `game/tuning.js` baseline; fight's sim (`game/sim/`: walking, running, jumping, dash, attacks, combo, grab and throw, enemies that stand and react); ui's controls (`game/input.js`), menus (`game/screens/`) and screens tool; art's heroes (all poses), title pictures and two enemies (ape, rat). 87 tests pass, 14 screens clean.
None of it is on the page yet: the page is still the template's three in a row. The lead wires it into `app.js` once fight has a first stage and ui the HUD.

## Heroes (owner, 2026-12-02)
Mike = fighter (balanced), Joe = amazon role (strong magic), Cretched = dwarf (strong attacks). Looks in `docs/ART.md`.

## Sessions
- fight: jump, dash, dash-jump and back attacks and the down-thrust; then health and lives; then a first stage.
- ui: the HUD, then the sound list.
- art: the rest of the enemy kinds, then the first stage background.
- research: answers fight's four guesses and ui's same-hero question.

## Spec points
- No separate down-stab on fallen enemies; the running-jump downward thrust fills that box (research's guess).
- Magic defaults to hold to choose the level, with a spend-all option.
- 7 stages, plus a duel ladder of 15 rounds.
- The end screen has 8 grades; only the top and bottom names are known, so the middle names will be the owner's to pick.

## Borrowed from other games
| What | From | Date |
| --- | --- | --- |
| Save versions (`game/save.js`), name in one place (`game/data/name.js`, `tools/web/set-name.js`) | Charles Mansion, via the kit template | 2026-12-02 |
| Turn routine, sessions layout, `tools/board.mjs` | Rancher (`Reeefa/rancher`) | 2026-12-02 |
