# Modes: two players together and the duel

From the original's ROM, with the public guide for menu wording. Research notes only.

## Two players together (confirmed)
- Both heroes play the same stage at once; player 2 is the second hero slot (`FF0898`), using pad 2.
- **No friendly fire**: only enemies and beasts test their hits against heroes (`001582` is called from enemy and
  beast code only), and hero hits are tested from the enemy side. Heroes cannot hurt each other.
- Each player has their own lives, health, pots, points and continues.
- A player's spell hits every enemy and never the other player; while a spell plays, both players' controls freeze.
- Pickups go to whichever hero touches them first. Either player can ride any free beast.
- Enemies pick their target among the two heroes (shared targeting code `009320`); details **to confirm**.
- Screen locks and waves are the same as one player (no extra enemies for two players found).

## Picking heroes (confirmed 2026-12-03, `00C44C–00C576`, `00D1B4–00D35A`)
- Each player has their own ring of the three heroes and turns it left/right; a press picks the one in front.
- **Two players can't pick the same hero.** When one picks, that hero is marked taken in both rings (`00D240`), the
  other player's ring turns off it (`00D264`), and a taken hero in front can't be picked (`00D2B4–00D2CC`).
- This one routine is the only place the picks (`FF07AA`, `FF07AB`) are written, so it holds for two-player story and
  the two-player duel alike (duel: likely, same routine; not seen running).
- One player: the pick goes in both slots (`00D352`); only player 1 plays.
- The game starts when both picks are in (`00C554`).

## Duel (confirmed, `00A114–00A3F8`)
- Flag `FF07CA` bit 1; the fight takes place in the arena (stage 8).
- **One player**: a ladder of **15 rounds** against the computer. Enemies in round n get this many bars (8 points each):
  2, 2, 4, 2, 3, 2, 4, 7, 5, 5, 3, 5, 7, 5, 8.
- The hero starts with **10 bars** (16 points each) and **health carries over** from round to round.
- After the last round the hero's remaining health is added to the points; the score screen follows.
- **Two players**: both start with 10 bars and fight each other (versus flag `FF07CA` bit 0).
- Round line-ups (confirmed: round n spawns wave group `0x15 + n`, `00A194`; every enemy's health is then set to the
  round's bars, `00E608`). "Riding" = enters already on a beast (see `mounts.md`).

| Round | Enemies | Bars each |
| --- | --- | --- |
| 1 | 1 soldier A | 2 |
| 2 | 1 soldier B riding the sweep beast | 2 |
| 3 | 1 tall soldier | 4 |
| 4 | 2 soldiers B | 2 |
| 5 | 2 soldiers A, each riding a tail/breath beast | 3 |
| 6 | 2 knights | 2 |
| 7 | 2 soldiers A, one on the sweep beast, one on a tail/breath beast | 4 |
| 8 | 1 hulk | 7 |
| 9 | 2 tall soldiers | 5 |
| 10 | 2 giants | 5 |
| 11 | 2 soldiers A + 1 soldier B | 3 |
| 12 | 2 tall soldiers | 5 |
| 13 | 2 giants | 7 |
| 14 | 3 knights | 5 |
| 15 | 2 hulks | 8 |
- Each round also loads a colour variant, which sets the enemies' attack speed (`enemies.md`).
- Whether duel fighters get pots: **to confirm**.

## Test cases
1. Two players: player 1's slash overlaps player 2: no damage.
2. Duel round 1 (one player): enemies have 2 bars; the hero has 10 bars.
3. The hero ends round 1 with 7 bars: round 2 starts with 7 bars.
4. Round 10: two giants with 5 bars each, whatever their variant's normal health.
