# Bosses

From the original's ROM. Research notes only. A stage boss is the final wave of its stage's last screen lock
(see `stages.md`), started with the boss music cue. Health is in 8-point bars and depends on the colour
variant the stage has loaded by then (worked out by replaying each stage's variant commands; `enemies.md`).
Difficulty: easy = level 0, normal = 1, hard = 2 (RAM `FF078A`); easy also takes one bar off every enemy.

## Boss waves (confirmed: lock lists `075272`/`0752B0`, spawn lists `075264`)
| Stage | Boss wave | Health (bars, normal) | Notes |
| --- | --- | --- | --- |
| 1 | Giant (boss slot) + 2 soldiers A (+1 on normal/hard) | giant 5, soldiers 2 | 2 more soldiers walk in from the scroll list |
| 2 | Hulk (boss slot) + 2 knights (+1 on hard) | hulk 7, knights 5 | 5 more knights from the scroll list near the end |
| 3 | 3 tall soldiers (+1 on normal/hard) | 5 each | strongest tall-soldier variant |
| 4 | **Two giants** with a scripted entrance | 7 each | the stage's last lock is empty; the pair comes from the scroll list with the boss music |
| 5 | Normal/hard: **two hulks** (boss slots). Easy: one hulk + 3 soldiers | hulks 10, soldiers 3 | a thief runs through first |
| 6 | Normal/hard: 3 tall soldiers + hulk (boss slot) | tall 5, hulk 10 | a hulk-body scenery figure (actor `75`) stands in until the hulk appears |
| 7 | **The Overlord** (final boss) | 16 | every 180 frames: casts (8 to each hero) or lobs an orb that becomes a knight |

## Boss behaviour and timings (confirmed unless marked)
Bosses run the same brain and scripts as their kind (`enemies.md`, "Attack scripts and timings"); boss waves load
strong variants, so the faster timings apply.
| Boss | Moves (variant 0 timing; stronger variants faster) |
| --- | --- |
| Giant | big swing: hit at 13 for 5 frames (8, 80 px, knockdown), 28 total (20 on its fast variant); grab under 34 px: grab box out at once for 24 frames, 70 total, then the throw |
| Hulk | long swing 50–99 px: hit at 19 for 5 (8, 96 px), 34 total; close swing under 50: hit at 16 for 6 (8, 58 px), 34 total (26/23 on its fast variant) |
| Knights (with the hulk) | double cut 50/43/34, low thrust 26/19/14, triple cut 56 |
| Overlord | see below |

- **Hulk and Overlord brace against charges** (`0062D8`): they back away from a hero running or dash-attacking at
  them face to face (confirmed 2026-12-03, see "Boss patterns").

### The Overlord, corrected (confirmed 2026-12-03, choice `00542C–0054D0`, held orb `00598A`, cast `0059B6`)
- Sits still until the ending sequence lets it act (`FF3F1C`). Walks like other enemies (speed 0.625 / 0.8125).
- A timer counts up every frame (`$9C`).
- **Summon (every 180 frames)**: when the timer passes 180 and an enemy slot is free: it stops, raises an orb
  (actor `21`, 24 px in front, 112 px up) for **35 frames**, then lobs it (3 sideways, 3 up, gravity 0.25, 20-frame
  throw pose); **where it lands a knight appears**. No free slot: it waits.
- **Cast**: when it is lined up with a hero, **100 px or more** away, and inside the screen (16–304 px from the left
  edge) for **25 frames** in a row: raises the orb 35 frames, then casts magic that hits **both heroes for 8 points**
  (everyone frozen, `magic.md` timeline). Also if the summon finds no free slot.
- **Close**: lined up and under 100 px: its sweep, script `0A:4 0B:4 0C:5 0D:6` (**19 frames**), hit box out at
  **frames 8–12** (pose `0C`: [40, 68, 66, 68], power 8, knockdown); then it decides again (confirmed 2026-12-03:
  kinds 6 and 8 use a script table with no colour variants, `0064DA` → `07F814`).
- Its other scripts: walk 4 poses × 12 (48), flinch 10 (15 on its third), orb hold / cast pose `05` held.
- (Correction: earlier notes had summon and cast the other way round.)
- When its last bar goes, it falls slowly (half gravity) and the ending begins (`005B58`, `005C0E`).

## Boss patterns, all bosses (confirmed 2026-12-03; variants worked out by replaying each stage's commands)
Stage bosses are ordinary kinds with strong colour variants; they pick moves by the kind's rules (`enemies.md`
"How they move and pick attacks") and move by the shared rules (two attackers per hero, spacing per kind).
| Stage, boss | Variant | Moves and when (spacing: near / attack under / line-up) | Timings (start + frames; total) |
| --- | --- | --- | --- |
| 1, giant | 0 | under 34 px and hero on foot: grab; under 72: big swing; else walks in (50 / 70 / 6) | swing 13 + 5, 28; grab 0 + 24, 70, then throws |
| 2, hulk | 0 | lined up: under 50 close swing, 50–99 long swing (70 / 120 / 8); backs off from a running/dashing hero face to face | long 19 + 5, 34; close 16 + 6, 34 |
| 2, knights with it | 2 | under 55 random pick of double cut / low thrust / triple cut; 118–149: 50% leaping attack | 34 / 14 / 37 |
| 3, tall soldiers | 2 | under 56 double swing; spin back hit on a hero behind; two back hits if heroes both sides | 46 (14 + 3, 32 + 3); back 22 (8 + 4); two 34 |
| 4, two giants | 1 or 2 | as stage 1 | swing 9 + 3, 20 (variant 1) or 13 + 5, 28 |
| 5, two hulks | 3 | as stage 2 | long 13 + 3, 23; close 12 + 4, 26 |
| 6, hulk + 3 tall soldiers | hulk 4, tall 1 (corrected 2026-12-03) | as above | as above |
| 7, Overlord | 0 | summon every 180 frames, cast after 25 frames lined up far, close attack under 100 | orb 35 frames; spell as `magic.md` |
- Brace (`0062D8`): the hulk and the Overlord back away at 1.25 × speed from a hero running or dash-attacking at
  them face to face within 12 px of depth (this is the "brace" flag; it makes them retreat, not block).

## Actors 20, 21, 75 (confirmed)
| Actor | What it is | Numbers |
| --- | --- | --- |
| `20` | The thrower's weapon. Made when the throw starts and held in the thrower's hand (moves with each throw pose); released on the throw's 6th step (frame 108, 92 or 70 by variant). | Flies straight at **3 px/frame**, no gravity. Hits a hero it touches through the pickup-touch test: knockdown; damage power **0 found** (knockdown only: **likely**, to confirm). |
| `21` | The Overlord's summoning orb. | Lobbed 3 sideways / 3 up, gravity 0.25; turns into a knight on landing. |
| `75` | A stage-6 scenery stand-in with the hulk's body in one fixed pose, with its own music cue. It vanishes when the real hulk enters a boss slot. | No attacks. Types `76` and `77` are the same idea with knight bodies (standing figures in stages 2–4). |

## Test cases
1. Stage 4 on normal: two giants of 7 bars each arrive together with the boss music.
2. Stage 5 on easy: one hulk (10 − 1 = 9 bars) and three soldiers (3 − 1 = 2 bars).
3. Overlord fight: 180 frames pass with the Overlord near the middle: it casts; each hero loses 8 points.
4. The Overlord lobs an orb from height 112: it lands about 44 frames later (up 3, gravity 0.25) about 130 px away, and a knight appears there.
5. A thrower releases its weapon at frame 108 (variant 0): it travels 3 px/frame until it touches a hero or leaves the screen.
