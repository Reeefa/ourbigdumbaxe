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
| 6 | Normal/hard: 3 tall soldiers + hulk (boss slot); all: a special hulk-body actor `75` | tall 5, hulk 10 | actor `75` shares the hulk's body; its health and moves: **to confirm** |
| 7 | **The Overlord** (final boss) | 16 | casts magic hitting both heroes for 8; may call a linked part (actor `21`) every 180 frames |

## Boss behaviour
Bosses use the same kind behaviour as regular enemies of their kind (`enemies.md`):
- Giant: attacks inside 72 px, grabs and throws inside 34 px (hero not riding). Power 8 on every hit.
- Hulk: lined up under 100 px; swing under 50, long swing (96 px reach) from 50–99. Power 8.
- Overlord: sweep under 100 px (106 px reach, power 8); every 180 frames, more often near the middle of the screen,
  either calls its linked part or casts magic (8 points to each hero; both heroes' controls freeze while it plays).
- Boss slots (6–7) are separate from the 4 regular enemy slots, so a boss wave can have up to 6 enemies.

## Open
- Actor `75` (stage 6) and actor `21` (the Overlord's part): health, attacks.
- Exact boss attack timings (scripts not dumped yet).

## Test cases
1. Stage 4 on normal: two giants of 7 bars each arrive together with the boss music.
2. Stage 5 on easy: one hulk (10 − 1 = 9 bars) and three soldiers (3 − 1 = 2 bars).
3. Overlord fight: 180 frames pass with the Overlord near the middle: it casts; each hero loses 8 points.
