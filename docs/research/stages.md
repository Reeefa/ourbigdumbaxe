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

## Stage layouts in detail, stages 1–7 (confirmed 2026-12-03; spawn list `075264`, locks `075280`, waves `075272`/`0752B0`, lock logic `00AD12`, spawner `00AF46`; tools `stagemd.py`, `stagedetail.py`)
### How the pieces work (all stages)
- **Scroll spawns**: each list entry has a spawn point; it comes in when the **screen's right edge** (camera + 320)
  reaches that point (`00AF5C`), one entry per frame, in list order. Most walk in from the right edge; "from the
  screen edge" ones enter specially; "walks in on cue" ones wait (360 + 120 × n frames) or walk in scripted.
- **Locks**: the screen stops when the **camera's left edge passes the lock position** (`00D9CA`). Nothing more scrolls
  in. The game waits until **every enemy on screen is beaten** (`00B2F0`), then sends the lock's first wave; each next
  wave comes when the last is beaten. When the list ends, a "go" arrow shows for **55 frames** and the screen moves
  on (`00AD96`, `00AE58`). The last lock ends the stage instead (60 frames after, if no one is mid-death).
- **How many at once**: **4 regular enemy slots** (2–5) plus **2 more slots** (6–7) for bosses, thieves and scenery
  actors (see "Spawning as the screen scrolls"); a whole wave comes together as regular slots allow, except entries
  marked "waits for a free slot", which take one of the two extra slots when one is empty (bosses, the stage 3
  giants and the fleeing villagers use this). (Corrected 2026-12-05: this line said 5 slots.)
- Variants (v0–v5) set speed, timing, ranges and health (`enemies.md`). Kinds that share a variant: soldiers A/B and
  hulk; tall soldier and giant; pot carrier alone; knight (and thief, Overlord).
- "Gate opens" = list commands 37–40 open a door or gate in the scenery (actors at `FF1F20` / `FF1F60`), sometimes
  after a delay of 30 × n frames; the wave comes through it.
- Stage 7 has no locks of this kind: its fight runs from the final-stage sequence (`bosses.md`).
- Spawn points in the tables are the right-edge positions (subtract 320 for where the camera is).

### Stage 1
| # | Camera stops at | Gap from last | Comes in on the way (spawn point = screen right edge position) | Lock waves (each comes when the last is beaten) |
| --- | --- | --- | --- | --- |
| 1 | 336 | 336 | 544: soldier B v0; 624: soldier B v0 (hard only) | soldier A v0 + soldier B v0 |
| 2 | 576 | 240 | 696: fleeing villager (scenery), waits for a free slot; 696: fleeing villager (scenery), waits for a free slot; 728: pot carrier v1; 872: soldier B v0 (hard only); 872: soldier A v0 (hard only) | none: beat what is on screen |
| 3 | 784 | 208 | 920: soldier A v1 (normal, hard); 1008: fleeing villager (scenery), waits for a free slot; 1008: soldier A v1; 1008: soldier B v1 | none: beat what is on screen |
| 4 | 1088 | 304 | 1200: soldier A v1 (normal, hard); 1232: soldier A v1; 1280: pot carrier v1 riding a tail/breath beast | none: beat what is on screen |
| 5 | 1248 | 160 | 1520: fleeing villager (scenery), waits for a free slot; 1520: fleeing villager (scenery), waits for a free slot; 1552: soldier A v1; 1552: soldier B v1 | none: beat what is on screen |
| 6 | 1408 | 160 | 1696: soldier A v1 (normal, hard); 1696: soldier B v1; 1696: soldier A v1 | none: beat what is on screen |
| 7 | 1744 | 336 | 1856: soldier B v1; 1904: soldier A v1 | soldier A v0 (normal, hard) + soldier A v0 + soldier A v0 + giant v0, waits for a free slot → **stage clear** |

### Stage 2
| # | Camera stops at | Gap from last | Comes in on the way (spawn point = screen right edge position) | Lock waves (each comes when the last is beaten) |
| --- | --- | --- | --- | --- |
| 1 | 288 | 288 | 512: soldier B v2 (normal, hard); 576: soldier B v2 (hard only); 576: soldier B v2 (hard only); 608: soldier A v2 | none: beat what is on screen |
| 2 | 400 | 112 | 640: fleeing villager (scenery), waits for a free slot; 640: soldier A v2; 720: pot carrier v0 riding a sweep beast; 720: soldier B v2 (hard only) | none: beat what is on screen |
| 3 | 760 | 360 | 768: statue (scenery); 784: food on the ground; 1024: knight v0; 1024: knight v0 (hard only); 1016: statue (scenery); 1016: food on the ground | none: beat what is on screen |
| 4 | 944 | 184 | 1088: statue (scenery); 1120: knight v0 (normal, hard); 1200: knight v0 | knight v0 (hard only) + knight v0 (hard only) + knight v0 (hard only) |
| 5 | 1152 | 208 | 1344: pot carrier v2; 1440: pot carrier v2 | none: beat what is on screen |
| 6 | 1376 | 224 | 1496: knight v0; 1568: knight v0 (normal, hard); 1632: knight v0 | knight v0 (hard only) + knight v0 (hard only) |
| 7 | 1520 | 144 | 1792: fleeing villager (scenery), waits for a free slot; 1792: fleeing villager (scenery), waits for a free slot; 1808: knight v0; 1808: knight v0 | none: beat what is on screen |
| 8 | 1760 | 240 | 1904: knight v1; 1952: knight v1; 1952: knight v1 (normal, hard) | hulk v0, waits for a free slot + knight v2 (hard only) + knight v2 + knight v2 → **stage clear** |

### Stage 3
| # | Camera stops at | Gap from last | Comes in on the way (spawn point = screen right edge position) | Lock waves (each comes when the last is beaten) |
| --- | --- | --- | --- | --- |
| 1 | 224 | 224 | 512: soldier A v1 (normal, hard); 512: soldier A v1; 512: soldier A v1; 544: soldier B v1 (normal, hard) | none: beat what is on screen |
| 2 | 352 | 128 | 584: soldier A v3; 640: soldier B v3; 640: soldier B v3 (hard only) | none: beat what is on screen |
| 3 | 560 | 208 | 800: pot carrier v1; 864: pot carrier v1 | none: beat what is on screen |
| 4 | 672 | 112 | 991: giant v0, waits for a free slot; 991: giant v0, waits for a free slot | none: beat what is on screen |
| 5 | 736 | 64 | 1055: soldier A v5; 1055: soldier A v5 | none: beat what is on screen |
| 6 | 864 | 128 | 1088: soldier A v5; 1104: statue (scenery); 1120: soldier B v5; 1120: soldier B v5 (hard only); 1176: statue (scenery) | none: beat what is on screen |
| 7 | 1136 | 272 | 1248: soldier A v5; 1360: soldier B v5; 1408: soldier B v5 | none: beat what is on screen |
| 8 | 1264 | 128 | — | tall soldier v2 + tall soldier v2 + tall soldier v2 + tall soldier v2 (normal, hard) → **stage clear** |

### Stage 4
| # | Camera stops at | Gap from last | Comes in on the way (spawn point = screen right edge position) | Lock waves (each comes when the last is beaten) |
| --- | --- | --- | --- | --- |
| 1 | 224 | 224 | 0: statue (scenery); 0: knight v1, from the screen edge; 0: food on the ground; 0: statue (scenery) | none: beat what is on screen |
| 2 | 416 | 192 | 560: knight v1, from the screen edge; 608: knight v1, from the screen edge; 608: food on the ground | none: beat what is on screen |
| 3 | 656 | 240 | 744: knight v1, from the screen edge; 760: knight v1, from the screen edge; 792: knight v1, from the screen edge; 800: food on the ground; 800: food on the ground; 896: knight v1, from the screen edge | none: beat what is on screen |
| 4 | 928 | 272 | 1120: tall soldier v2; 1120: soldier B v5 (hard only); 1232: soldier A v5; 1232: soldier A v5 | none: beat what is on screen |
| 5 | 1152 | 224 | 1376: tall soldier v2; 1408: tall soldier v2 | tall soldier v2 (hard only) + tall soldier v2 (hard only) |
| 6 | 1392 | 240 | 1648: pot carrier v0 riding a tail/breath beast; 1648: tall soldier v1 | none: beat what is on screen |
| 7 | 1568 | 176 | 1728: tall soldier v1; 1856: tall soldier v1; 1856: tall soldier v1 | soldier B v5 (hard only) + soldier A v5 (hard only) |
| 8 | 1728 | 160 | 1952: tall soldier v1; 1952: tall soldier v1; 1952: giant v1, walks in on cue; 1952: giant v1, walks in on cue | **stage clear** |

### Stage 5
| # | Camera stops at | Gap from last | Comes in on the way (spawn point = screen right edge position) | Lock waves (each comes when the last is beaten) |
| --- | --- | --- | --- | --- |
| 1 | 224 | 224 | 528: tall soldier v2; 528: tall soldier v2 (hard only); 528: tall soldier v2 | none: beat what is on screen |
| 2 | 336 | 112 | 592: soldier B v3 (normal, hard); 656: soldier B v3 (normal, hard); 656: soldier A v3 riding a tail/breath beast | none: beat what is on screen |
| 3 | 448 | 112 | 736: pot carrier v2 riding a sweep beast; 736: soldier A v3 riding a sweep beast; 736: soldier B v3; 736: soldier B v3 | none: beat what is on screen |
| 4 | 608 | 160 | 864: soldier A v3; 928: soldier B v3 | none: beat what is on screen |
| 5 | 832 | 224 | 944: pot carrier v0; 1088: pot carrier v0 riding a sweep beast; 1120: pot carrier v0 | none: beat what is on screen |
| 6 | 1056 | 224 | 1216: soldier A v2; 1256: soldier B v2 (normal, hard); 1344: giant v1, waits for a free slot; 1344: giant v1, waits for a free slot | none: beat what is on screen |
| 7 | 1184 | 128 | 1408: soldier A v2; 1472: soldier A v2 (normal, hard); 1472: soldier A v2 | none: beat what is on screen |
| 8 | 1408 | 224 | 1648: soldier A v4 (normal, hard); 1648: soldier B v4 (normal, hard); 1648: soldier B v4 (normal, hard); 1696: soldier B v4 (hard only) | a gate opens → hulk v3, waits for a free slot (normal, hard) + hulk v3, waits for a free slot (normal, hard) + hulk v2, waits for a free slot (easy only) + soldier A v2 (easy only) + soldier B v2 (easy only) + soldier B v2 (easy only) → **stage clear** |

### Stage 6
| # | Camera stops at | Gap from last | Comes in on the way (spawn point = screen right edge position) | Lock waves (each comes when the last is beaten) |
| --- | --- | --- | --- | --- |
| 1 | 272 | 272 | 544: pot carrier v2 (normal, hard); 544: pot carrier v2 (normal, hard); 560: pot carrier v2 (normal, hard) | none: beat what is on screen |
| 2 | 336 | 64 | 640: soldier A v3 (normal, hard); 640: soldier A v3 (hard only); 640: soldier B v3 (normal, hard); 656: tall soldier v0 (normal, hard) | a gate opens → giant v2, waits for a free slot (hard only) + giant v2 (normal, hard) |
| 3 | 704 | 368 | 800: soldier B v5 (normal, hard); 800: soldier B v5 (normal, hard); 896: soldier A v5 (hard only); 928: tall soldier v2 (normal, hard); 928: tall soldier v2 (normal, hard) | a gate opens → giant v2, waits for a free slot (normal, hard) + giant v2, waits for a free slot (normal, hard) |
| 4 | 1056 | 352 | 1120: knight v1, from the screen edge (hard only); 1120: knight v1, from the screen edge (normal, hard); 1184: knight v1, from the screen edge (normal, hard); 1312: knight v1, from the screen edge (normal, hard) | none: beat what is on screen |
| 5 | 1152 | 96 | 1392: pot carrier v0 (normal, hard); 1472: pot carrier v0 (normal, hard); 1472: pot carrier v0 (normal, hard) | none: beat what is on screen |
| 6 | 1312 | 160 | 1536: knight v2; 1536: knight v2; 1536: knight v2 | none: beat what is on screen |
| 7 | 1472 | 160 | 1760: tall soldier v1 (hard only); 1760: soldier A v4 (normal, hard); 1760: soldier B v4 (normal, hard) | none: beat what is on screen |
| 8 | 1760 | 288 | 1856: statue (scenery), waits for a free slot; 1984: soldier A v4 (normal, hard); 1984: soldier B v4 (normal, hard); 1984: soldier B v4 (normal, hard) | tall soldier v1 (normal, hard) + tall soldier v1 (normal, hard) + tall soldier v1 (normal, hard) + hulk v4, waits for a free slot (normal, hard) → **stage clear** |

### Stage 7
| # | Camera stops at | Gap from last | Comes in on the way (spawn point = screen right edge position) | Lock waves (each comes when the last is beaten) |
| --- | --- | --- | --- | --- |
| 1 | 160 | 160 | 480: Overlord v0, waits for a free slot | Overlord v0 → **stage clear** |


### Notes per stage
- **Stage 1**: 7 locks, 160–336 px apart; only the last has waves. Final fight: 2–3 soldiers A (v0) and the giant
  (v0) together (4 at once on normal). One rider (a pot carrier on a tail/breath beast) at 1280.
- **Stage 2**: 8 locks, 112–360 apart; hard adds waves at locks 4 (3 knights) and 6 (2 knights). Food at 784 and
  1016. Final: the hulk (v0) and 2–3 knights (v2) at once.
- **Stage 3**: 8 locks, 64–272 apart; two giants (v0) come in near 991 when slots free. Final: 3–4 tall soldiers (v2)
  at once (no hulk or giant).
- **Stage 4**: 8 locks; knights enter from the screen edge early; food at 0, 608, 800 (×2). The last lock has no
  waves: the two giants (v1) walk in on cue just before it, with 2 tall soldiers.
- **Stage 5**: 8 locks; three riders (body-A beast at 656; sweep beasts at 736 and 1088). Final: a gate opens, then
  2 hulks (v3) on normal/hard, or 1 hulk (v2) + 3 soldiers on easy.
- **Stage 6** (normal and hard only): locks 2 and 3 open a gate and bring giants (v2: 1 or 2, then 2). Final: 3 tall
  soldiers (v1) and the hulk (v4).
- **Stage 7**: the Overlord alone, plus the knights it summons.

### Test cases (layouts)
15. Stage 2, normal, camera passes 944: the screen locks; once the two knights on screen are beaten, the lock ends
    (no waves on normal); on hard, 3 more knights come first.
16. Stage 1 final lock on easy: 2 soldiers A and the giant come together (3 at once).
17. A wave of 5: all 5 come at once; a sixth waits for a free slot.
