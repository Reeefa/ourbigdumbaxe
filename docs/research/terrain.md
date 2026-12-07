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
| 2 Ruins | flat (not every stage needs height) |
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

## Unknowns (research to measure from the ROM)
- Exact heights, step tolerance, gap widths, running-jump distance.
- Whether long drops onto lower ground hurt (guides only describe harmless drops and deadly pits).

## Open questions for the owner
- Locals falling into a pit or water: they are never killed. Do they climb out / swim back, or are pits
  placed only where locals don't fight?
