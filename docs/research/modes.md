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
  stages). The second set in that table (x 688 and 1040, entry 9) belongs to the epilogue scene after the final boss, not the duel (the duel always loads entry 8, `00A15A`) (confirmed 2026-12-04).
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

| Round | Enemies (colour variant) | Bars each |
| --- | --- | --- |
| 1 | 1 soldier A (v0) | 2 |
| 2 | 1 soldier B (v1) riding the sweep beast | 2 |
| 3 | 1 tall soldier (v0) | 4 |
| 4 | 2 soldiers B (v1) | 2 |
| 5 | 2 soldiers A (v2), each riding a tail/breath beast | 3 |
| 6 | 2 knights (v0) | 2 |
| 7 | 2 soldiers A (v3), one on the sweep beast, one on a tail/breath beast | 4 |
| 8 | 1 hulk (v0) | 7 |
| 9 | 2 tall soldiers (v1) | 5 |
| 10 | 2 giants (v0) | 5 |
| 11 | 2 soldiers A + 1 soldier B (v4) | 3 |
| 12 | 2 tall soldiers (v2) | 5 |
| 13 | 2 giants (v2) | 7 |
| 14 | 3 knights (v2) | 5 |
| 15 | 2 hulks (v2) | 8 |
(Variants confirmed 2026-12-04 by replaying each round's group; giants and hulks come in as slots free, which for
two of them means both at once. Tool: `tools/duelrounds.py`.)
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

### Between stages: the map screen (confirmed 2026-12-03, game states 12–13 `009E2A–009EE8`, map `00A840`, pan `00A8C0`, notes `00EFD4`, texts `074772` #0–#4)
**When**: after stages 1–4 (after the camp) and after stage 5 (no camp), on normal and hard. Not after stage 6
(straight to stage 7) and not after stage 5 on easy (the short ending instead) (`009CDA–009D1C`).
**What is on it**:
- A painted map made of **two area pictures side by side** (or one for the last), the area just cleared and the
  next (map tiles `04BD1E`, pieces per stage `074AB8`).
- **Each player's panel**: player number, hero name, and points (this stage's points are added to the total here;
  plus a second number worked out from the points (meaning not decoded)) (`00A9B4–00AA4E`).
- **The map pans** slowly from the cleared area to the next (no marker sprite; the whole map scrolls):
| After stage | Pan | Speed | Frames | Distance |
| --- | --- | --- | --- | --- |
| 1 | sideways | 0.25 px/frame | 448 | 112 px |
| 2 | sideways | 0.25 | 448 | 112 |
| 3 | sideways | 0.25 | 288 | 72 |
| 4 | sideways | 0.25 | 608 | 152 |
| 5 | down | 0.25 | 384 | 96 |
- **The note** types one letter (or space or line break) every **4 frames** after a 10-frame pause, then holds
  **180 frames**; the screen ends when the note is done (the pan may still be moving) (`00EFD4–00F09C`).
| After stage | Note (substance only) | Characters | Frames to type | With hold |
| --- | --- | --- | --- | --- |
| 1 | After the fight in the wrecked village, we set out for the old ruins. | 85 | 350 | 530 (8.8 s) |
| 2 | The ruins were the enemy's base; we destroyed it and now head for their headquarters. | 130 | 530 | 710 (11.8 s) |
| 3 | High mountains block the enemy's castle, so we go through a cave with a dragon's name. | 141 | 574 | 754 (12.6 s) |
| 4 | Through the long, burning-hot cave, we stand before the castle gate. | 99 | 406 | 586 (9.8 s) |
| 5 | The enemy lord must be inside; take heart, the real fight starts now. | 100 | 410 | 590 (9.8 s) |
- **Skip**: any button (A, B, C or Start) ends the screen at once (`0097B4`, `00C362`).
- Controls are locked for the heroes; the next stage loads after it, with the usual walk-in.
For our game (rule 2): our own map and our own notes; the timings above are the original's baseline.

### Test cases (map screen)
14. After stage 2: the map pans 112 px over 448 frames; the note types for 530 frames and holds 180; the screen ends
    at 710 frames.
15. Pressing a button at frame 50 ends the map screen at once.
16. After stage 6: no map screen; stage 7 starts.

## Duel endings and the results screen (confirmed 2026-12-04, `00A2B6–00A420`, results `009A52–009B26`, grading `00AB44–00AC22`, messages `07FC82`)
### One player (the 15-round ladder)
- **Lost** (the hero's one life gone): controls lock, a message on a dark screen for **300 frames** (any button skips):
  in substance "unfortunately you were beaten on your way to glory; try again, good luck" (#7–#14).
- **Won all 15**: the hero's remaining **bars** are added to the points, then a message for **300 frames**:
  in substance "congratulations, you fought bravely against every enemy and won outright; now try another mode" (#15).
- Then the **results screen** (below), then the title.
### Two players
- When one hero's life is gone, a message for **300 frames** (any button skips): "player 1 won this duel" or
  "player 2 won this duel" (#5, #6), with "practise your moves by fighting each other again" (#16).
- **No results screen**: straight back to the title (`00A410` → `009B06`).
### Results screen (story and one-player duel)
- Shown for **900 frames** or until any button; then back to the title (`009AF2`, `009B26`).
- Header: the word **class** and the setting played: easy, normal or hard, or "duel" (`00AB96`).
- For each player: hero, points, and a **class** worked out as
  **rating = total points × 10 ÷ lives lost** (at least 1), **+ 200** if the Life option was 3 bars, **+ 100** if 4
  bars, + 0 for more (story only; the duel adds nothing) (`00ABCA–00AC0E`; lives lost are counted at `000594`,
  `000FF6`). The class is one of 8 rows by thresholds **1000, 900, 800, 700, 600, 500, 400** (and below 400); the
  hero's small figure (actor `66`) stands on the row reached (`00AB44`, `00AB60`). The row names are pictures, not
  text (not decoded).
### Test cases (duel endings)
17. One player loses in round 6: 300-frame message, then results 900 frames, then title.
18. Two-player duel, player 2 loses: "player 1 won" message 300 frames, then the title (no results).
19. Story, Life option 3 bars, 4000 points, 1 life lost: rating 40000 + 200: top class.
20. 3000 points, 6 lives lost: rating 5000; with 40 lives lost (750): the 700–799 row.
