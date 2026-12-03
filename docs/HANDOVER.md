# Our Big Dumb Axe: handover

Where things stand, for the next session. Keep it short and current: replace, don't append.

## State
2026-12-02: research's first pass is on main (all topics: `docs/research/`, `numbers.json`). `game/tuning.js` holds the original's numbers as the baseline (rule 1); `docs/TUNING.md` says where each came from. No game code yet; the game is still the template's three in a row.

## Sessions
- fight: starts now: pose list to art, then the core sim (movement, attacks, health, first stage).
- ui: starts now: controls, screens tool, menus, HUD, sound list.
- art: starts now: the look, the three heroes, then fight's poses.
- research: second pass (enemy and boss timings, thief drops, duel line-ups, grades).

## Spec points
- The original has no separate down-stab on fallen enemies; the running-jump downward thrust fills that box (research's guess, to confirm).
- Magic defaults to hold to choose the level, with a spend-all option.
- 7 stages, plus a duel ladder of 15 rounds.

## Borrowed from other games
| What | From | Date |
| --- | --- | --- |
| Save versions (`game/save.js`), name in one place (`game/data/name.js`, `tools/web/set-name.js`) | Charles Mansion, via the kit template | 2026-12-02 |
| Turn routine, sessions layout, `tools/board.mjs` | Rancher (`Reeefa/rancher`) | 2026-12-02 |
