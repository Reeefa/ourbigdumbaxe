# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-03: on main: research's spec and second pass (hit frames, bodies, timers); `game/tuning.js`; fight's sim (move, run, jump, dash, every attack incl. jump, dash, dash-jump, back attack and the down-thrust; enemies stand and react); ui's controls, menus, HUD and screens tool; art's heroes, title pictures and enemies (ape, rat, chef dog, four aliens, 15 locals). 151 tests pass.
Not on the page yet: still the template's three in a row. The lead wires it into `app.js` once fight has a first stage.

## Heroes (owner, 2026-12-02)
Mike = fighter (balanced), Joe = amazon role (strong magic), Cretched = dwarf (strong attacks). Looks in `docs/ART.md`. Two players can't pick the same hero (research).

## Story (owner, 2026-12-03)
The heroes and the animatronics (ape, rat, chef dog) come through a portal into Africa. Locals fight the heroes by mistake, blaming them for the robots; they are never killed (knocked down, sit up dazed, get up) and turn friendly when the robots show up. Biological aliens in the roster, good variety, no children as enemies.

## Sessions
- fight: health, lives, respawn, continues; then enemy patterns and a first stage.
- ui: sound list and music request; then one hero per player in hero select.
- art: giant and overlord, then the first stage background.
- research: magic cast timings, enemy and beast movement rules.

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
