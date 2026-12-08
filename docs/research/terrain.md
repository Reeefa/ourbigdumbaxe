# Terrain: height, ledges, pits and jumps

Research notes (developer docs only). Source: the project doc `research/terrain-elevation-ledges.md`
(2026-12-06), folded into the plan by the lead. Problem it answers: our stages are flat plains.

## What the original does
- Not a platformer. The floor is a 2.5D strip (x along, z for depth) and bodies have a height y for jumps.
  "Elevation" means some floor regions sit higher than others.
- Four terrain pieces:
  1. **High ground / steps**: raised floor you jump up onto (low steps you just walk up).
  2. **Drop edges**: walking or being knocked off high ground drops you to the floor below, no penalty.
  3. **Pits, abysses, water**: falling in is instant death for anyone: enemies, players, beasts.
  4. **Walls / back edge**: buildings, cliffs, cave walls that block depth movement (can form alcoves).
- It's for combat, not traversal: knock, throw or lure enemies into a gap for an instant kill; the player can
  suffer the same.

## Stage by stage (the 1991 console game, our base)
| Stage | Terrain |
| --- | --- |
| 1 Village | flat, a bridge, then the path climbs right; enemies (and you) get knocked off the high section; boss |
| 2 Ruins | guides say flat; the ROM shows a +32 plateau at each end with lower ground between (see "Measured") |
| 3 Tower | most vertical: steps to fight from above; sub-boss room with two pits in the bottom-left and bottom-right corners (enemies walk in if you hang low); a bridge; a long fall on the left |
| 4 Cave | a gap bottom-left early; pickups up near the top; steps up into the next fight |
| 5 Castle gates | a gap at the bottom of the screen and a bridge; enemies on the bridge drop in if you stay low |
| 6 Castle | a gap bottom-right; down then right, then up steps into a cramped fight; skeletons avoid the gap |
| 7 Final chamber, duel | flat arenas |

Also: beasts die running into an abyss or water; throws go either direction, a deliberate edge-kill tool.
The 1989 game adds: a hole to bait dashing enemies into; a back-wall alcove to avoid being pinned; high ground
where enemies jump up at you and get knocked out of the air; a stone bridge you ram enemies off.

## Patterns we copy
- Kill gaps at the **front (bottom) edge or corners**, rarely the back.
- **Arenas built around pits** (the two-pit sub-boss room).
- **High ground is defensive**: enemies must jump up; airborne enemies are easy to hit.
- **Bridges**: a narrow walkway with drops on the near side.
- **Edge-aware enemies**: most walk and dash into holes; smarter types avoid them (`edgeAware` flag).
- **Running jumps go further**: how players clear gaps.
- **Final arena and duel stay flat.**

## Model for our engine (as fan engines do it)
- **Platform**: a floor-space parallelogram (slanted with depth) with a height. Too high to step = blocks;
  an entity in the air above its top lands on it and walks on it. Two stacked = stairs.
- **Hole**: a floor-space parallelogram. Feet over it on the ground = fall out of frame and die (no death animation).
- **Entity**: x, z, y above ground. Each frame look up the ground height under the feet:
  lower → fall to it; higher → only within a step tolerance, or when airborne above the top.
  Knockback, throws and dashes keep velocity, so they carry bodies over edges and into holes.
- **Players** who fall in lose a life and respawn on safe ground nearby. **Beasts** that fall in are gone.
  **Locals** are never killed (owner's story): they need their own rule (see open questions).
- **Draw order**: by z, offset by height.
- **AI**: `edgeAware` per enemy type; enemies chasing a player on high ground try to jump up.
- **Terrain is data, separate from the art**, so it survives the background redesign.

## Measured from the ROM (2026-12-07)
Confidence: **confirmed** = read from the code or the floor maps; **likely** = strong reading, not run; **guess**.
Tools: `tools/colmap.py` (raw map), `tools/floorplan.py` (top-down plan of where a body can stand, and gaps).

### How the original stores terrain (confirmed, `07471E`, lookup `004BA8`, mover `0049B2–004F66`)
- Each stage has a **floor map of 8 px cells**, looked up at **x** and **depth − height** (that is, where the feet
  are drawn on screen, before scrolling). A cell is a 4-bit type plus a 4-bit layer number.
- Cell type → floor height (table `0746BA`):

| Type | Height | Meaning |
| --- | --- | --- |
| 0 | none | no floor: a body over it falls |
| 1 | 163 | plain floor |
| 2 / 3 / A / B / F | 179 / 195 / 211 / 227 / 259 | raised floor, **+16 / +32 / +48 / +64 / +96** |
| 7 | 163 | front edge row: stands like floor, stops walking toward the front |
| 8 | (203) | back edge / wall: stops walking on the ground, both ways |
| 4 / 5 | (163) | side walls, slanted with the depth: 4 stops walking left, 5 stops walking right |
| C / D, 6, 9 | | rare variants (C/D stop walking toward the front; 6 stops walking back on a raised layer; 9 stops even in the air); hardly used |

- Each frame (`0049DA`): gravity only when not on the ground; then the floor under the feet is read.
  - If the floor there is **at or above the feet** and the body is falling (or standing), the body **snaps onto it**
    (height set, fall stopped, layer stored). There is no step limit in the code.
  - If the floor there is **lower**, or there is none, the body falls (gravity 0.25, fastest fall 6).
  - Walking (on the ground) is stopped by wall cells; in the air only walls of the body's own layer (and type 9) stop it.
- So **step-up is decided by the map, not a number**: every raised area in every stage is ringed with wall cells,
  so **nobody walks up a step; you always jump up** (`stepUp` = **0**). Confirmed for all 7 stages: no floor of one
  height touches floor of another height without a wall between (scan of the maps).
- **Walking off** a raised edge works only where that edge has no wall facing your way (some sides of high ground);
  front and back edges always stop walking. Likely.

### Numbers
| What | Value | Source | Confidence |
| --- | --- | --- | --- |
| Plain floor height | 163 | `0746BA` | confirmed |
| Raised heights in use | +32, +48, +64, +96 (one height per raised area; +16 and +80 never used) | maps | confirmed |
| Step-up without a jump | **0** (walls everywhere) | `004C80`, maps | confirmed |
| Long drop damage | **none**: landing only sets the height and stops the fall | `004F48` | confirmed |
| Body falling into a pit is gone when | its feet are **52 px below the screen's bottom edge** (screen y 276) | `004AC8`, `004B64` | confirmed |
| Frames to fall out | from standing at the screen's bottom area about **25–35 frames**; from high up more (gravity 0.25, cap 6) | derived | likely |
| Hero who fell out | hidden **60 frames**, health 0, death count +1, then **lives − 1**; at 0 lives the hero is out | `00057E–0005EE` | confirmed |
| Where the hero comes back | screen x **152** (moves left 8 px at a time if there's no floor), in the **middle of the floor** at that column, placed standing | `0012A2`, `0012CE` | likely |
| Hero after coming back | health = Life option + 3 bars, **120 frames** invincible | `001032`, `0005F4` | confirmed |
| Enemy who fell out | removed at once (no body, no lying down); its score is credited | `004B76`, `0065B8` | likely |
| Enemy types that avoid holes | **no per-type flag**: walls stop every walker the same; only bodies in the air (knocked, thrown, jumping, dashing) cross into a pit | `004C80–004E16` | likely |

### Jump reach (likely: hero speeds `00133C`, gravity `001D04`; running jump keeps run speed sideways, standing jump steers 1.5)
Sideways distance covered before the body falls back through a given height (the widest gap it can clear and still
land on floor that high; "no" = the jump never gets that high).

| Hero | Standing peak | flat | +32 | +48 | +64 | +96 | Running peak | flat | +32 | +48 | +64 | +96 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Amazon | 75 | 73 | 66 | 60 | 51 | no | 149 | 288 | 264 | 256 | 244 | 224 |
| Fighter | 88 | 81 | 72 | 67 | 61 | no | 132 | 268 | 248 | 236 | 224 | 200 |
| Dwarf | 75 | 73 | 66 | 60 | 51 | no | 132 | 301 | 279 | 265 | 252 | 225 |

So +96 is never reached from a standing jump; the one +96 area (stage 3) is reached from a +48 ledge.

### Each original stage: structure and sizes only (rule 2; from `tools/floorplan.py`)
Depth bands are where a body can stand. "Notch" = a bite out of the floor's front edge with no floor (a kill gap).

| Stage | Length | Plain floor | Raised floor | Pits / gaps | Walls, alcoves |
| --- | --- | --- | --- | --- | --- |
| 1 Village | 2240 | 0–1640, 88 deep (140 deep around 320–540) | **+48** from 1632 to the end, 112 deep: jump up at its left face | open void in front of the high ground's left face (about 1310–1700, 50 deep): knocked off there = gone | back alcoves every 160 px in the first half |
| 2 Ruins | 2240 | middle 744–1336, 112 deep | **+32** at both ends (0–776, 1330–2240), 104–136 deep: step down 32, later jump up 32 | front of both plateaus is a drop | small back notches near the start |
| 3 Tower | 1760 | 0–600, 112 deep | **+48** ledge 576–656 (48 deep) → **+96** 640–1248 (88 deep) → back down to **+48** 1168–1760 (88 deep) | front notch 944–1168 (224 wide, 24 deep) under the +96; most of the +96's front is a fall to death | the stair is the only way up |
| 4 Cave | 2240 | 368–1368, 144 deep | **+32** at the start (0–400, 48 deep); **+32** step 1352–1512, then **+64** 1480–2240 (136 deep) | none inside; raised fronts drop to death | |
| 5 Gates | 1920 | one height all through; a 56-deep strip 736–1264 (the bridge) | none | front notch about 800–944 (144 wide, 16–24 deep) on the bridge; right part's front is a drop | wide back areas 430–736 and 1264–1920 |
| 6 Castle | 2240 | 0–1120, 94 deep, plus a back area 640–1120 (104 more); then lower route 1000–1400 (152 deep) | **+32** step 1384–1440, then **+64** 1424–2240 (160 deep) | front notch 752–1000 (248 wide, 62 deep) | |
| 7 Chamber | 640 | flat, 88 deep | none | none | |
| Duel | (stage 6's map, screen 704–1024) | as stage 6 there | | the 752–1000 notch is on screen | |

Pacing in the original: flat-ish → two 32 steps → a +48/+96 stair (highest) → 32/64 steps → flat bridge with a kill notch
→ big kill notch then a 32/64 climb → flat final room. Raised areas always come at a stage's end or as a plateau, not as
scattered boxes; kill gaps sit on the front edge.

### Test cases (terrain)
1. Body on plain floor (163) walks right into a +32 area's side: a wall stops it; height stays 163.
2. Amazon standing jump (up 6, gravity 0.25) next to a +48 area, steering toward it: while falling with feet below
   211 over a +48 cell she lands: height 211, vertical speed 0.
3. Fighter standing jump next to a +96 area: peak about 88, never lands on it; a running jump (up 8) does (peak 132).
4. Body walks off a raised side with no wall: falls, lands on the plain floor below; health unchanged.
5. Enemy knocked sideways over a front notch: falls (0.25/frame², cap 6); removed when its feet pass screen y 276; no
   body left; its score is credited.
6. Hero knocked into a pit with 3 lives: hidden 60 frames, then 2 lives, standing at screen x 152 in the middle of the
   floor, health = Life option + 3 bars, 120 frames invincible. With 1 life: out of lives.
7. Enemy walking toward a pit on the ground: stopped by the edge wall (never walks in).
8. Body standing on the front edge row (7) pressing toward the front: doesn't move further.

## Unknowns
- Whether the respawn spot scan really runs in every case (read once, not run).
- Which enemy moves (dash, jump attack) carry them over edges on their own (the "enemies walk in if you hang low"
  of the guides); the floor code itself treats every body the same.
- Rare cell types C, D, 6, 9 and the layer number's full use (only a handful of cells).

## Open questions for the owner
- Locals falling into a pit or water: they are never killed. Do they climb out / swim back, or are pits
  placed only where locals don't fight?
