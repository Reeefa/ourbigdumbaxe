# Stages: order, screen locks, waves, thieves and pickups

From the original's ROM. Research notes only: we keep the **structure and numbers**, never the original's levels
(rule 2: our own layouts). Positions are in pixels along the stage; the screen is 320 px wide.
RAM `FF07E6` is the stage number (0-based; 8 is the duel arena). Tools: `tools/stages.py`.

## Order and length (confirmed, spawn lists `075264`, lock lists `075280`)
| Stage | Length (last spawn, px) | Screen locks | Regular enemies (+ extra on harder settings) | Final fight |
| --- | --- | --- | --- | --- |
| 1 | ~1900 | 7 | 17 (+6) soldiers, 1 thrower | giant + 3 soldiers |
| 2 | ~1950 | 8 | 20 (+8): knights, soldiers, throwers | hulk + 3 knights |
| 3 | ~1400 | 8 | 17 (+4) soldiers, throwers | 4 tall soldiers (+1) |
| 4 | ~1950 | 8 | 12 (+1) mostly tall soldiers | two giants |
| 5 | ~1700 | 8 | 20 (+8) | three hulks (normal/hard) or one hulk + soldiers (easy) |
| 6 | ~2000 | 8 | 24 (+21) | tall soldiers + hulk (normal/hard), a special hulk-body actor `75` |
| 7 | 480 | 1 | none | the Overlord |

Score per hit is multiplied by the stage: ×1, ×1, ×2, ×2, ×3, ×3, ×3 (`001EF8`). confirmed.

## How a stage runs
### Spawning as the screen scrolls (confirmed, `00AF46`, record format in `tools/stages.py`)
- Each record has a trigger position: it spawns when the camera's left edge + 320 reaches it, i.e. as that spot
  scrolls into view. The record gives the actor, its x, depth and height.
- **At most 4 regular enemies at once** (enemy slots 2–5); a record waits until a slot is free (`00B238`).
- Two more slots (6–7) hold thieves and stage bosses; up to 6 slots hold pickups and thrown things.
- Records can be limited to a difficulty: easy only, normal-and-hard, or hard only (top two bits of the command, `00AF80`).
- Other commands in the list: load an enemy colour variant (which sets health, see `enemies.md`), spawn an enemy
  already riding a beast, start the boss music, scripted entrances (walk in to a set x, or wait), knights' entrances.

### Screen locks (confirmed, `00D9A6`, `00AD12–00AE6E`, stages 1–6)
- Each stage has a list of lock positions (stage 1: 336, 576, 784, 1088, 1248, 1408, 1744).
- When the camera passes one, scrolling **stops** until every regular enemy on screen is beaten.
- A lock can add **waves**: groups that come one after another, each when the last is cleared (table `075272` → groups `0752B0`).
- When the lock is cleared a "go on" marker appears (actor `6A`); scrolling resumes (a 55-frame wait in that step: resume timing **likely**).
- The last lock of each stage holds the boss wave; when it is cleared, 60 frames later the stage ends.
- Stage 7 has one lock at 160 with the Overlord.

Waves inside locks (beyond what the scroll list spawns):
| Stage | Locks with extra waves |
| --- | --- |
| 1 | lock 1: an ambush group; lock 7: boss wave |
| 2 | locks 4 and 6: 3 and 2 knights (hard only); lock 8: boss wave |
| 3 | lock 8: boss wave |
| 4 | locks 5 and 7: 2 extra enemies (hard only); boss comes from the scroll list at the end |
| 5 | lock 8: a thief, then the boss wave |
| 6 | locks 2 and 3: thief drops then 2 waves; lock 8: boss wave |
| 7 | lock 1: the Overlord |

## Thieves and item carriers (confirmed unless marked)
Items are **pots**, **meat** and **bread** (item ids 0, 1, 2 at `+12` of the dropped actor; public Action Replay notes agree).

### During stages
- The **small enemy of kind 4** (actor type `0A`, the "thrower") carries **2 pots** (`0020CC`, item id 0). Each time it
  is **knocked down** it drops one (`005B04`, `005DA2`, drop code `005FF4`), until it has none.
- Actor types `52–58` run across the screen (1.25, 1.375 or 1.5 px/frame; two of them sit asleep for 600 frames
  first). They never test hits, so they cannot be struck: they are scenery runners (likely the thieves seen fleeing).

### Camps between stages (`00B712`, table `07EDF4`)
After stages 1–4 the heroes rest at a camp and thieves come for their sacks. Each thief carries set items:
| After stage | Thieves | Items carried |
| --- | --- | --- |
| 1 | 2 | 1 pot; 1 pot |
| 2 | 3 | 1 pot; 2 pots; 1 meat |
| 3 | 3 | 2 pots; 1 meat; 1 bread |
| 4 | 4 | 1 pot; 1 pot; 2 bread; 1 meat |
- Hitting a camp thief makes it drop one item per hit (**likely**: confirmed for the in-stage carrier; the camp
  thief's hit state checks its item count `006F02`). With nothing left it runs off at **2.5 px/frame**.
- The camp ends when all thieves are gone or after **1500 frames** (25 s) (`00B7B4`).
- No camp after stages 5 and 6.

## Pickups (confirmed, actor `28`, collect at `001964`)
- A dropped item pops up (up 7 px/frame) and drifts 0.5 px/frame until it lands.
- Touching it collects it (both heroes check; a riding hero collects too).
- **Pot**: +1 pot up to the hero's cap (8/5/4).
- **Meat or bread**: +1 health bar, up to the cap (Life option + 3), and the current bar refills to full (16 points).
  Meat and bread do the same.

## Test cases
1. Camera at 1424 (left edge): records with trigger ≤ 1744 have spawned; the lock at 1744 has not engaged until the camera passes 1744.
2. Four enemies alive and a fifth record triggers: it waits until one dies.
3. Lock engaged, 2 enemies alive: scrolling stays stopped; both beaten: go marker, scrolling resumes after 55 frames.
4. Hero at full health (cap) picks up meat: bars stay, current bar refills.
5. Fighter with 5 pots picks up a pot: stays 5.
6. Easy difficulty: records marked "normal-and-hard" never spawn.
7. A kind-4 enemy is knocked down twice: two pots drop; a third knockdown drops nothing.
8. Camp after stage 2: three thieves carrying 1 pot, 2 pots and 1 meat.

## Thieves in full (confirmed 2026-12-03 unless marked; thief actor `0C` = enemy kind 6, code `006EB2–0071B4`)
Correction: kind 6 ("small fighter" in `enemies.md`) is the **thief**. It is never placed directly: camp thieves
(actor `22`) hop in and turn into it. It has 100 bars and 1 point, refilled after every hit, so it can't be beaten.

### Camp thieves (after stages 1–4)
1. **Hop in** from the left of the screen: hops at a random 1.25, 1.5, 1.75 or 2 px/frame (2 for the first one),
   up 3 px/frame, resting a random 14, 20, 26 or 30 frames between hops (10 for the first one) (`007196–00722C`).
2. Once the camp's fight starts or it is past the middle, it waits 20 frames and becomes a thief.
3. **Goes for pots**: if player 1 (sleeping on the left) holds pots, it runs left at **2.5 px/frame** to there;
   then if player 2 (on the right) holds pots, runs right to there (`006F42–006F9A`). No pots held: skips this.
   (It only runs past; no pots are taken from the heroes: no code found that takes them.)
4. **Mills about**: picks a random direction (sideways 1.25–1.5, depth 0.75–1 px/frame, chosen to steer it back
   toward the middle of the screen) for a random 30–80 frames, bounces off the screen and the ground's edges, then
   stands for a random 30–80 frames, and again (`006FA6–00717E`).
5. **Hit**: each knockdown drops **one** item of its kind (`005FF4`); with items left it gets up and mills about again.
   With none left it runs off to the left at **2.5 px/frame** and can't be hit any more (`006F08–006F30`).
- Camp items per thief: table above. The camp ends when all thieves are gone or after 1500 frames.

### Item carriers during stages
- Kind 4 (actor `0A`) carries 2 pots; each knockdown drops one (see above). It fights like a normal enemy.
- Thieves in stage locks (stages 5 and 6, "thief drops"): spawned by the lock's list as kind 4 carriers (likely).
- Actors `52–58` (runners, 1.25–1.5 px/frame, two asleep for 600 frames first) can't be hit: scenery only.

### What each drop gives (pickup actor `28`, `001964`)
| Item (id) | Gives |
| --- | --- |
| Pot (0) | +1 pot, up to the hero's cap (8 / 5 / 4) |
| Meat (1) | +1 health bar up to the cap (Life option + 3), current bar refilled to 16 points |
| Bread (2) | same as meat |
A dropped item pops up 7 px/frame, drifts 0.5 px/frame until it lands, and stays until someone touches it.

### Test cases (thieves)
9. Camp after stage 1, player 1 holds 2 pots: the first thief hops in, runs left to player 1, then mills about.
10. A camp thief with 1 pot is knocked down: a pot drops; on the next knockdown nothing drops and it runs off left.
11. A thief takes 50 slashes: it never dies.

## Stages 1–7 for pacing (confirmed 2026-12-03 from the spawn lists `075264`, lock lists `075280`, waves `075272`/`0752B0`; parser `tools/stagefull.py`)
Counts include lock waves. "Easy / normal / hard" = what spawns on that setting. Pot carriers are kind 4 (2 pots each).
"Riders" = enemies that enter already on a beast (the only way beasts appear in stages: list commands 21 = body-A
beast, 22 = sweep beast). Stage length = last spawn trigger; the boss lock is where the final fight happens.

| Stage | Length | Locks (positions) | Enemies easy / normal / hard | Mix (normal) | Riders | Pot carriers | Items lying on the ground | Final fight (boss lock) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1904 | 7: 336, 576, 784, 1088, 1248, 1408, 1744 | 17 / 21 / 24 | soldiers A 12, B 6, giant 1 | 1 (carrier on a body-A beast) | 2 | 0 | 1744: giant + 2–3 soldiers A |
| 2 | 1952 | 8: 288 … 1760 | 16 / 20 / 30 | knights 13, soldiers 3, hulk 1 | 1 (carrier on the sweep beast) | 3 | 2 | 1760: hulk + 2–3 knights |
| 3 | 1408 | 8: 224 … 1264 | 18 / 21 / 23 | soldiers A 8, B 5, tall 4, giants 2 | 0 | 2 | 0 | 1264: 3–4 tall soldiers |
| 4 | 1952 | 8: 224 … 1728 | 21 / 21 / 26 | tall 9, knights 7, giants 2, soldiers 2 | 1 (carrier on a body-A beast) | 1 | 4 | two giants walk in (scripted) near 1728 |
| 5 | 1696 | 8: 224 … 1408 | 21 / 26 / 28 | soldiers A 8, B 8, giants 2, tall 2, hulks 2 | 4 (2 carriers on sweep beasts, soldiers on each beast) | 4 | 0 | 1408: a thief scene, then 2 hulks (easy: 1 hulk + 3 soldiers) |
| 6 | 1984 | 8: 272 … 1760 | (not played on easy) / 31 / 36 | soldiers 9, tall 6, knights 6, carriers 6, giants 3, hulk 1 | 0 | 6 | 0 | 1760: 3 tall soldiers + hulk |
| 7 | 480 | 1: 160 | 1 | the Overlord | 0 | 0 | 0 | 160: the Overlord (summons knights) |

Lock waves beyond the boss locks: stage 1 lock 1 (2 soldiers walk in); stage 2 locks 4 and 6 (3 and 2 knights, hard
only); stage 4 locks 5 and 7 (2 extra, hard only); stage 6 locks 2 and 3 (a scripted scene, then 2 giants each,
normal/hard). Every other lock is just "beat what's on screen".

**Easy ends after stage 5** (likely, `009CE8`: finishing stage 5 on easy goes to an ending instead of stage 6);
stage 6's only easy-only records are 3 knights. Pacing in short: 7–8 locks per stage, about 20–30 enemies, a
beast rider in stages 1, 2, 4 and 5, pot carriers in every stage but 7, food lying about only in stages 2 and 4.
Camps (with thieves) after stages 1–4 (above).

### List commands seen (for reference)
0 spawn; 1/2 spawn when a slot frees; 3–8 colour variant for kinds 0, 1, 5; 9–11 for kinds 2, 3; 12–14 for kind 4;
15–17 for kinds 6–8; 18–20 palette (screen tint); 21/22 enemy on a beast (body A / sweep beast); 23 boss music;
24–27 more variants (beasts, likely); 28–36 scripted entrance (walk in, or wait 360 + 120 × n frames); 37–40 a timed
scene actor (`3F`); 41 enter from the edge; 42 put an item or object on the ground. Type flag bit 7 on a soldier: it
chases one of the fleeing villagers (actors `52–58`, scenery that can't be hit) in stages 1 and 2 (likely).

### Test cases (stages)
12. Stage 2 on hard: 30 enemies in all (normal 20).
13. Stage 5 on easy: the final lock brings 1 hulk and 3 soldiers instead of 2 hulks; after it the game ends (likely).
14. Stage 4: no screen-lock boss wave; the two giants come from the scroll list near the end.
