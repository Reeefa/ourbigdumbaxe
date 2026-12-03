# Rules of the run: lives, health, continues, scoring, difficulty

From the original's ROM, cross-checked with a public guide (video-games-museum.com GA2 FAQ). Research notes only.

## Options (confirmed, options screen `00D474–00D4B0`, power-on defaults `000200`)
| Option | Choices | Default | RAM |
| --- | --- | --- | --- |
| Difficulty | easy, normal, hard | normal | `FF078A` (0, 1, 2) |
| Life | 3, 4 or 5 bars per life | 3 | `FF078D` (0, 1, 2) |
| Magic | choose by holding A, or spend all | **choose** | `FF078C` (1 = choose) |
| Buttons | 6 layouts of magic / attack / jump | layout 1 | `FF078B` |
Plus a sound and music test. The public guide names the Magic choices "Normal" and "Special"; which label is which: **to confirm** (behaviour above is confirmed).

## Lives and health (confirmed)
- Each player starts with **3 lives** (`00036A`), health = Life option bars (3–5), each bar 16 points.
- A hero dies when the last bar empties. 125-frame death blink, lives − 1, respawn on the spot with full health and
  120 frames invincible. With no lives left the player is out (continue offer).
- Food: +1 bar up to the Life setting, and the current bar refills. Nothing raises health past the Life setting.

## Continues (confirmed, `00A66E`, `00C526`; guide agrees)
- **3 continues** (the counter starts at 3: 4 credits in all, as the guide says).
- A continue gives **3 lives** and full health. A continue countdown runs on the continue screen (RAM `FF1FC5`).
- Out of continues: game over, then the score screen.

## Difficulty (confirmed)
| | Easy | Normal | Hard |
| --- | --- | --- | --- |
| Enemy health | one bar less (never below 1) | as listed | as listed |
| Extra spawns | records marked "easy only" | records marked "normal and hard" | "normal and hard" + "hard only" |
| Stage 5 boss | one hulk + 3 soldiers | two hulks | two hulks |
Damage, speeds and timings do not change with difficulty (no other use of the setting in the fight code).

## Scoring (confirmed, `00656E`, `00A9DA`, `00ABCA`)
- Points are given when an **enemy is beaten**: kind value (soldiers, thrower, tall soldier 1; knight 2; giant, hulk 4;
  Overlord 16) × stage multiplier (×1, ×1, ×2, ×2, ×3, ×3, ×3) × 3 if the finishing blow was magic.
  Each player keeps their own points (whoever beat the enemy).
- At the end of each stage the stage points go into the player's total, and the lives lost that stage go into a death count.
- The final score is a **strength** rating: total points × 10 ÷ deaths (at least 1), plus **200** if Life was 3 bars,
  **100** if 4, nothing if 5. It is kept ×10 and shown with one decimal (500 shows as 50.0).
- **Grades** (confirmed, thresholds `00AB60`): 8 grades, from the top: strength ≥ 100.0, ≥ 90.0, ≥ 80.0, ≥ 70.0,
  ≥ 60.0, ≥ 50.0, ≥ 40.0, below 40.0. The guide names the top grade SA and the bottom F; the names in between
  are ours to choose (the original's letters for those rows: **to confirm**).

## Test cases
1. Life option 4: a hero starts with 4 bars of 16 points and 3 lives.
2. Hero with 2 lives dies: 1 life, respawns with 4 bars, invincible 120 frames.
3. Stage 3: a giant beaten by a slash scores 4 × 2 = 8; by magic 24.
4. Total 60 points, 2 deaths, Life 3 bars: strength 60 × 10 ÷ 2 + 200 = 500, shown 50.0, 6th grade from the top.
5. Easy: a hulk of variant 0 has 6 bars.
