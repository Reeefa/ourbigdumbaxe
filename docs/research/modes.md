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

## Duel (confirmed, `00A114–00A3F8`)
- Flag `FF07CA` bit 1; the fight takes place in the arena (stage 8).
- **One player**: a ladder of **15 rounds** against the computer. Enemies in round n get this many bars (8 points each):
  2, 2, 4, 2, 3, 2, 4, 7, 5, 5, 3, 5, 7, 5, 8.
- The hero starts with **10 bars** (16 points each) and **health carries over** from round to round.
- After the last round the hero's remaining health is added to the points; the score screen follows.
- **Two players**: both start with 10 bars and fight each other (versus flag `FF07CA` bit 0).
- Which enemies appear in each round: **to confirm**. Pots in the duel: a spell is available (both players can cast).

## Test cases
1. Two players: player 1's slash overlaps player 2: no damage.
2. Duel round 1 (one player): enemies have 2 bars; the hero has 10 bars.
3. The hero ends round 1 with 7 bars: round 2 starts with 7 bars.
