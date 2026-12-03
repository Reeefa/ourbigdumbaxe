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

- **Hulk and Overlord brace against charges** (`0062D8`): when a hero runs or dash-attacks at them face to face, they
  set a counter flag (what it triggers: likely a block or counter-hit, **to confirm**).

### The Overlord (`0050DE` brain, `00542C` choice, `00267A`, `007B8E`, `0059B6`)
- Sits still until the ending sequence lets it act (`FF3F1C`).
- Under 100 px and lined up: its close attack (frame data has a sweep pose: power 8, 106 px reach, very tall box;
  how its pose is set: **to confirm**, it does not use the shared script table).
- Every **180 frames** (counter `$9C`) it either:
  - **summons**: holds an orb above itself (actor `21`, 24 px in front, 112 px up), then lobs it: 3 px/frame sideways,
    3 px/frame up, gravity 0.25. **Where the orb lands, a knight appears** (actor type `17`). Or
  - **casts**: a spell that hits **both heroes for 8 points**; controls freeze while it plays.
  Which one: it summons after 25 frames standing near the middle of the screen with the heroes over 100 px away,
  otherwise it casts (flag `$97`; **likely**).
- When its last bar goes, it falls slowly (half gravity) and the ending begins (`005B58`, `005C0E`).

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
