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

## Two players together, in full (confirmed 2026-12-03 unless marked; written to extend to three)
### Enemies between heroes (planner `0092C0`, see `enemies.md` "Who attacks")
- Every frame each hero gets up to **two attackers**, one each side, taken nearest-first from one shared list
  (sideways gap + depth gap); an enemy is listed for one hero only. Everyone else waits near "its" hero.
- A hero who is down with respawn invincibility gets none; its attackers stand still or move to the other hero.
- An enemy that keeps switching targets (3 switches in about 30 frames) sticks to one for 60 frames (likely).
- **Three players:** the same rule extends as it is written: walk the nearest-first list, give each hero up to two
  (one per side), skip heroes with invincibility, everyone else waits. (Our extension; the original has two.)

### Screen locks and the camera (camera `00D6A6–00D942`, locks `00AD12`)
- **One shared screen.** Locks are shared: a lock engages when the camera reaches its spot, its waves come, and the
  screen unlocks when they are beaten; the stage's end waits until no player is mid-death or continuing (`00AE2E`).
- Heroes can't leave the screen: their x is held between the camera's left edge and left edge + 320 (`004BE0–004C46`;
  a ridden beast between 48 and 272).
- **Scrolling** goes forward only, at **1 px/frame**, and only when not locked:
  one player: while the hero is right of the screen's middle (160 px);
  two players: while the **midpoint** of the two is right of the middle **and** they are under **224 px** apart
  sideways. (Odd detail: 0.75 px/frame when player 1 walks and player 2 stands; likely a quirk, not worth copying.)
  So the trailing player holds the camera back, and the leader is stopped by the screen's right edge.
- In stretches with up and down scrolling (table `07528E`), the screen also follows in height at 1 px/frame
  between that stretch's limits; with two players it follows their midpoint and stops when they are 160 px or more
  apart (likely: read once, not run).
- **Three players:** use the midpoint of the leftmost and rightmost hero, and the spread between those two.
- The duel arena never scrolls.

### Pickups, food, spells, lives
- Pickups go to whichever hero touches one first (both are tested each frame; riders too). Pots and food are not
  shared or split. Food: +1 bar and the current bar refilled, for the hero who touched it.
- Each player has own lives, health, pots, points, continues; no friendly fire.
- A spell freezes everyone, including the other player(s), and hits only enemies.
- Camp thieves run first to the sleeping hero on the left if that player holds pots, then to the one on the right
  (`006F42–006F84`); see `stages.md`.

### Test cases (two players)
5. Heroes at screen x 100 and 250: midpoint 175, gap 150: the screen scrolls 1 px/frame.
6. Heroes at screen x 20 and 260: gap 240: no scrolling; the right hero stops at the edge.
7. Six soldiers, two heroes: two attack each hero, two wait.
8. Player 2 picks up the meat first: only player 2 gains the bar.

## Duel, in full (confirmed 2026-12-03, `00A0A2–00A3F8`, `0097B4`)
- Arena: stage 8, **one fixed screen** (camera left edge at x 704, top at 480; screen covers x 704–1024). The camera
  never moves in the duel (`00D6A6`).
- **Floor**: a flat floor at height 163; heroes start at depth 547: one player at x 800, player 2 at x 944
  (table `07529C`, `00A424`). Depth limits come from the arena's floor map (not decoded; likely a flat band like the
  stages). A second set (x 688 and 1040, likely the two-player duel walking in from the sides) is unconfirmed.
- Enemies of a round come in as the round's wave group (`0x15 + round`), from the screen sides.
- **Arena floor (confirmed 2026-12-03, collision map `07471E` → RAM `FF9700`, lookup `004BA8`; tool `tools/colmap.py`)**:
  the duel uses **stage 6's floor map** (same entry). Cells are 8 px; a cell is looked up at sideways x and
  (depth − height). Across the whole arena screen (x 704–1024) the floor (cell type 1) runs from depth − height
  **328 to 455**: standing on the floor (height 163) that is **depth 491 to 618** (128 px deep). Above it is an edge
  (type 8, blocks moving further back); below it, in the middle of the screen, there is no floor. The start depth 547
  is in the middle of the band. (A short bit of floor carries on lower at the far left, x 704–744.) The floor maps are not packed: each stage
  has a grid of 160 × 224 px blocks, each a run-length list of (count, cell) bytes; `tools/colmap.py` unpacks and draws
  any stage's map (`python3 colmap.py <rom> <stage index 0–8> [x from] [x to]`).
- **A round is won when every enemy of the round is beaten** (no enemy actors left, `00B2C8`); there is no timer.
- **One player**: 15 rounds (line-ups above). Each round: the hero is reset (`00A0A2`): it keeps only its health,
  hero and player; **lives 1, pots 0, no continues**. A **180-frame** intro before the fight (start skips it).
  Round won when every enemy is beaten; health carries to the next round. Losing the life ends the duel (results
  screen, 300 frames). After round 15 the hero's remaining bars are added to the duel score (`00A3E2`), then results.
- **Two players**: one fight, both heroes 10 bars, 1 life, 0 pots, no enemies; the first hero to lose the life loses;
  the other is shown as the winner (`00A2B6–00A39A`), results 300 frames. No rounds.
- Duel fighters have **no pots**, so no magic (answers the open question).
- Enemies in the duel use their normal patterns (the round's colour variant sets their speed and ranges, `enemies.md`).

### Test cases (duel)
9. One player, round 3 won with 6 bars left: round 4 starts with 6 bars, 1 life, 0 pots.
10. Round 15 won with 4 bars: 4 is added to the duel score.
11. Two-player duel: player 2's hero loses its life: player 1 wins; no second round.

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
- Duel fighters get **no pots** (confirmed 2026-12-03, see "Duel, in full").

## Test cases
1. Two players: player 1's slash overlaps player 2: no damage.
2. Duel round 1 (one player): enemies have 2 bars; the hero has 10 bars.
3. The hero ends round 1 with 7 bars: round 2 starts with 7 bars.
4. Round 10: two giants with 5 bars each, whatever their variant's normal health.

## Opening and ending (confirmed 2026-12-03 unless marked; game flow `009774`, stage-7 sequence `00B34E`, epilogue `00B618`, credits `00F0A2`)
### Before stage 1
- Front end: logo, title, mode and options menus, hero select (`00C648` states). **No story scene is played between
  hero select and stage 1** (the select's last state goes straight to stage loading, `00C97E` → game state 0).
  Story text, if any, belongs to the attract loop (likely, not decoded).
- Stage start (every stage): the stage loads, the heroes are placed at their start spots off to the left, and
  **walk in on their own** (the game holds "right" for them, `0004C0`, `009878`) until one is 64 px into the screen;
  then controls are locked **10 frames** more, then play (`0098AA–009904`). Stage 1 start spots: x 144 and 128.
- Our portal scene can sit where the original does nothing: between hero select and the walk-in.

### Ending (after the Overlord's last bar)
| Step | Frames | What happens |
| --- | --- | --- |
| 1 | — | The Overlord falls slowly (half gravity) |
| 2 | 180 | Controls locked; a death effect where it fell (actor `6C`) |
| 3 | 120 | Three effects appear by each hero (actor `6E`) |
| 4 | 180 | The heroes and the fallen boss rise (3 px/frame up); three more effects (`6F`) |
| 5 | 60 | Two scene actors appear (`70`, `71`); music stops |
| 6 | about 21 | Fade to dark (ending music) |
| 7 | 800 | Ending text pages (`00A81E`) |
| 8 | about 21 | Fade out |
| 9 | — | Epilogue scene: 180 (an actor `72` with music), 60 (three actors `74`), 180 (actor `2E`), fade, 60 |
| 10 | about 7–10 s per page (likely) | Credits: each page fades in, slides in at 0.25 px/frame, holds 60 frames; about 10 pages |
| 11 | 900 or a button | Results / score screen, then back to the title |
In all, about **25 s of scripted scene + text + credits (2–3 minutes with credits, likely)**. Steps 2–5 total
540 frames (9 s) before the screen darkens.

### Easy setting: the short ending (confirmed 2026-12-03, `009CE8`, `009CA6`, `009BE4`, `009C22`, text `074772` #5)
- Finishing **stage 5 on easy** skips the map screen and stage 6–7: controls lock, the screen fades to dark (about
  21 frames), the ending music starts, and a message types out on a dark screen, one letter every 4 frames, over
  **800 frames** (13 s). Then it fades out and the results screen follows (900 frames or a button), then the title.
  No boss, no epilogue, no credits.
- What it says, in substance: congratulations, but true peace will not come until you play and beat the harder
  settings. (Our own wording goes in our game; the original's text is in the ROM at `074772` #5.)
- For comparison, the full ending's message (#6) says the long battle is over, the evil emperor is beaten, the world
  is at peace, and you are a true hero.

### Between stages: the map screen (found 2026-12-03, `009E2A–009EE8`, texts `074772` #0–#4)
After each of stages 1–5 (after the camp for 1–4) a **map screen** shows the journey so far and types a short story
note (one letter every 4 frames, then held 180 frames; start skips it), then the next stage loads. The notes, in
substance: 1 → we set out for the ancient ruins; 2 → the ruins were the enemy's base, destroyed, now on to their
headquarters; 3 → mountains block the castle, so we go through a cave; 4 → through the hot cave, at the castle gate;
5 → the enemy lord must be inside: the real battle starts. (Correction to "no story scene": there is none before
stage 1, but there is one between every stage.)

### Test cases (opening and ending)
12. Stage start: heroes walk in by themselves; the player can act 10 frames after one is 64 px into the screen.
13. Overlord beaten: 9 s of scene before the fade to the ending text; the text holds 800 frames.
