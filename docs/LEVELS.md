# Levels: the redesign (owner, 2026-12-06)

Every level redesigned from start to finish, with height (`docs/research/terrain.md`), in a new setting.
The lead writes these briefs; fight lays them out as data, art draws them after. Our own layouts (rule 2):
the original gives only the pacing (how many locks, where height and pits come, how long).

## Story (owner, 2026-12-06)
- The heroes and all the robots come through a portal to **Paradise Valley, Detroit**, today. They fight
  through to the robots' pizza restaurant; the final fight there restores order to the area, and the next
  portal opens.
- Then **Eatonville, Florida** (same flow), then **Harlem, New York** (stage 3, the third pizza restaurant).
- Still 7 stages. Stages 4-7 (owner, 2026-12-06): **Prince George's County, Maryland**; **Randallstown
  (Baltimore), Maryland**; **Olympia Fields (Chicago), Illinois**; **Barrett (Houston), Texas**. The lead
  took them in the order given, so Barrett is stage 7, the overlord's place. The abandoned funfair is
  dropped. The pizza-restaurant duel arena stays.
- A later version: different paths to take to the end (owner, 2026-12-06). Not in this version.
- Kept: the portal, locals fight the heroes by mistake, biological aliens.
- Dropped: locals turning friendly when the robots show up.
- Locals are never killed: beaten, or knocked into a pit or water (put back on the edge), they **lie still
  for 10 seconds, then fade out** and are gone (owner's correction, 2026-12-06; no sitting up dazed). The
  flash-out effect art made is kept as inspiration for the portals between levels.
- Today, not a past era.

## Rules for every stage
- Each stage ends at a pizza restaurant (the robots' place in that area): its last lock is the final fight.
- Height is for combat: kill gaps at the front (bottom) edge or corners, high ground as a defensive spot,
  bridges with a drop on the near side. Not every stretch needs it; the duel arena stays flat.
- Terrain is data in `game/data/stages.js`, separate from the art.
- **Joins for Midjourney**: every stage is drawn in sections. Plan each join on plain or matching scenery
  either side (open sky, the same brick wall, the same fence, water), never half a shop or a building cut
  by the join, and keep the ground the same height and material across a join where possible.
- Own names on every shop and sign; no real business names or logos.

## Pacing from the original (structure only)
| Stage | Original | Height in the original | Ours |
| --- | --- | --- | --- |
| 1 | ~1900 px, 7 locks | flat, a bridge, then a climb with a knock-off ledge | Paradise Valley, Detroit |
| 2 | ~1950 px, 8 locks | flat | Eatonville, Florida |
| 3 | ~1400 px, 8 locks | most vertical: steps, a two-pit arena, a bridge, a long fall | Harlem, New York |
| 4 | ~1950 px, 8 locks | a gap early, pickups up high, steps up into a fight | Prince George's County, Maryland |
| 5 | ~1700 px, 8 locks | a front-edge gap and a bridge | Randallstown (Baltimore), Maryland |
| 6 | ~2000 px, 8 locks | a corner gap; down, then up steps into a cramped fight | Olympia Fields (Chicago), Illinois |
| 7 | 480 px, 1 lock | flat chamber | Barrett (Houston), Texas: the overlord |

## Stage 1: Paradise Valley, Detroit (draft for the owner)
Downtown today: a small jazz-and-arts block around a little park, brick and stone buildings, wide avenues,
an elevated people-mover track overhead, and a sunken old rail cut turned walking path.
1. **The portal in the park**: a small brick plaza with trees and benches; flat; locals come at the strangers.
   Join on the park's low hedge.
2. **The jazz block**: old brick fronts with our own club and gallery signs, a few steps up to a raised
   sidewalk at the back (walk-up step, our first height). Join on a plain brick wall.
3. **Under the people-mover**: the avenue under the elevated track, concrete pillars; flat open fight,
   a thief runs. Join under the plain track span.
4. **The sunken path**: the route drops down a ramp into the old rail cut (drop edge, harmless); a footbridge
   crosses overhead. At its far end, stairs climb back to the street (high ground to fight from).
   Join on the cut's plain concrete wall.
5. **The overpass**: a short road bridge over the cut with a low railing; the near side is open, a kill drop
   (the original's bridge). Join on open sky.
6. **The robots' pizza restaurant**: a car park in front, flat; final fight (giant and crew), order restored,
   the next portal opens.

## Stage 2: Eatonville, Florida (draft for the owner)
A small historic town today: one main boulevard, low houses, churches and a small museum, oak trees with
moss, the interstate on a raised embankment along one side, and a lake. Mostly flat, like the original's
stage 2, with water as its danger.
1. **The portal on the boulevard**: low shops, oaks; flat. Join on an oak's trunk and open sky.
2. **Church row**: wooden church with front steps (walk-up), picket fences. Join on a plain picket fence.
3. **The lakeshore**: a boardwalk along the lake, water along the front edge (water kills; a local is put back on the edge).
   Join on open water.
4. **The interstate embankment**: a grassy bank up to a service road (high ground); enemies jump up at you.
   Join on the plain concrete sound wall.
5. **The robots' pizza restaurant**: a strip-mall lot; final fight; the next portal opens.

## Stage 3: Harlem, New York (draft for the owner)
Today: a wide main street with a big theatre marquee (our own name), brownstone rows with stoops, subway
entrances, the elevated train viaduct over the avenue. The most vertical stage, like the original's stage 3.
1. **The portal on the main street**: shopfronts, a theatre marquee; flat. Join on a plain shuttered front.
2. **Brownstone row**: tall stoops are steps to high ground; fight from the stoops, knock enemies off.
   Join on a plain brownstone wall.
3. **Roadworks**: two open trenches in the street at the front corners, the two-pit arena (the original's
   sub-boss room): enemies walk in if you hang low. Join on a plain plywood construction fence.
4. **Under the viaduct**: steel columns, a stair up to the elevated platform (high ground), the edge of the
   platform a long drop off the front. Join on the plain steel girder.
5. **The robots' pizza restaurant**: final fight; order restored; the next portal opens.

## Stage 4: Prince George's County, Maryland (draft for the owner)
Suburbs outside Washington today: a riverside harbour town with a big observation wheel, wide shopping
streets, an open-air train platform, townhouse rows. The original's stage 4 pacing: a gap early, pickups up
high, steps up into a fight.
1. **The portal at the harbour**: a brick promenade along the river; a broken railing at the front-left
   corner is the early gap into the water. Join on open water.
2. **The observation wheel plaza**: flat; pickups up on a raised planter wall at the back (jump up for them).
   Join on the plain planter wall.
3. **The shopping street**: shopfronts with own names, a parking-garage ramp climbing at the back to its
   first deck (high ground). Join on the garage's plain concrete side.
4. **The train platform**: steps up to an open-air platform; the platform edge drops to the tracks
   (a pit; trains never come). Join on the plain platform canopy.
5. **The robots' pizza restaurant**: a townhouse-row corner; final fight; the next portal opens.

## Stage 5: Randallstown (Baltimore), Maryland (draft for the owner)
A suburb today: a long commercial road of strip malls, a big park, and a wooded reservoir with a dam nearby.
The original's stage 5 pacing: a gap at the front of the screen and a bridge.
1. **The portal on the commercial road**: strip-mall fronts, a bus shelter; flat. Join on a plain stretch of
   car-park railing.
2. **The park**: ballfields and open lawn, low hills; flat. Join on open sky over the trees.
3. **The reservoir shore**: woods, then water along the front edge. Join on open water.
4. **The dam road**: a narrow road across the dam, a sheer drop off the near side (the original's bridge:
   stay low and enemies on the dam walk off). Join on the dam's plain parapet.
5. **The robots' pizza restaurant**: back on the road at a shopping centre; final fight; the next portal opens.

## Stage 6: Olympia Fields (Chicago), Illinois (draft for the owner)
A leafy village south of Chicago today: a famous golf course, a commuter-train station on a raised
embankment, a creek through forest preserves, big lawns. The original's stage 6 pacing: a corner gap; down,
then right, then up steps into a cramped fight.
1. **The portal at the station**: the raised commuter platform (high ground) with stairs down to the street.
   Join on the plain embankment wall.
2. **Village lawns**: big houses set back behind trees; flat. Join on open lawn and sky.
3. **The creek**: down a bank into the forest preserve; the creek at the bottom-right corner is the gap.
   Join on plain woods.
4. **The golf course**: across a fairway, then up the steps of the clubhouse terrace (a cramped fight on the
   steps, the steps help you). Join on the terrace's plain stone balustrade.
5. **The robots' pizza restaurant**: in the village shops; final fight; the next portal opens.

## Stage 7: Barrett (Houston), Texas (draft for the owner)
A historic community east of Houston today, near the river and bayous. Like the original's final stage: one
short, flat arena (480 px, one lock).
1. **The overlord's pizza restaurant**: the robots' biggest, their headquarters; the walk up to it, then the
   overlord's fight inside or in its car park. Flat. The portal home opens when he falls.

## Open (for the owner)
- The 33 locals were drawn from the owner's sheets for the old setting: reuse, redraw, or new sheets.
- Music: the old idea was an African band against the robots' pizza-parlour band; each new place may want
  its own sound.

## As laid out (fight, 2026-12-06; px along the stage; street top 147, depth 72)
- **Stage 1 Detroit, 1760 px**: 0-330 portal in the park (flat; join: park low hedge) | 330-640 jazz block (raised back sidewalk x 400-640, z 0-20, h 8; join: plain brick wall) | 640-960 under the people-mover (flat; join: plain track span) | 960-1300 sunken rail cut (floor 24 down from x 980, stairs up at the back x 1236-1300, z 0-26; join: plain concrete cut wall) | 1300-1560 overpass (open front edge = pit x 1320-1540, z 58-72; join: open sky) | 1560-1760 pizza restaurant car park (final).
- **Stage 2 Eatonville, 1760 px**: 0-380 boulevard (flat; join: oak trunk and open sky) | 380-760 church row (front steps x 460-560, z 0-22, h 8; join: plain picket fence) | 760-1160 lakeshore boardwalk (water x 780-1140, z 58-72; join: open water) | 1160-1560 interstate embankment (service road x 1200-1540, z 0-26, h 24; join: plain concrete sound wall) | 1560-1760 strip-mall pizza lot (final).
- **Stage 3 Harlem, 1821 px**: 0-420 main street (flat; join: plain shuttered front) | 420-820 brownstone row (3 stoops at x 470, 600, 730, 52 wide: z 18-26 h 8, z 10-18 h 16, z 0-10 h 24; join: plain brownstone wall) | 820-1180 roadworks (trenches x 860-920 and 1100-1160, z 52-72; join: plain plywood fence) | 1180-1620 under the viaduct (stairs x 1210-1258 h 8-32, platform x 1258-1580, z 0-30, h 40; join: plain steel girder) | 1620-1821 pizza restaurant (final).
- **Stage 4 Prince George's County, 2048 px**: 0-560 harbour promenade (water gap x 300-380, z 54-72; join: open water) | 560-960 observation wheel plaza (planter wall x 620-760, z 0-14, h 24, food on top; join: plain planter wall) | 960-1440 shopping street (garage ramp x 1100-1160, deck x 1160-1400, z 0-24, h 24; join: garage's plain concrete side) | 1440-1860 train platform (steps x 1480-1512, platform x 1512-1840, z 0-44, h 24; tracks pit z 44-72; join: plain platform canopy) | 1860-2048 townhouse-corner pizza restaurant (final: two giants).
- **Stage 5 Randallstown, 1728 px**: 0-560 commercial road (flat; join: plain car-park railing) | 560-900 park (flat; join: open sky over trees) | 900-1180 reservoir shore (water x 920-1180, z 56-72; join: open water) | 1180-1520 dam road (sheer drop = pit x 1200-1500, z 40-72; join: dam's plain parapet) | 1520-1728 shopping-centre pizza restaurant (final: two hulks).
- **Stage 6 Olympia Fields, 2080 px**: 0-600 station (platform x 0-360, z 0-30, h 32, stairs down to 396; join: plain embankment wall) | 600-1000 village lawns (flat; join: open lawn and sky) | 1000-1400 creek (floor 16 down from x 1040, creek x 1300-1390, z 50-72; join: plain woods) | 1400-1860 golf course (terrace steps x 1680-1720, terrace x 1720-1860, z 0-36, h 24; join: plain stone balustrade) | 1860-2080 village-shops pizza restaurant (final).
- **Stage 7 Barrett, 480 px**: one flat piece, the overlord's pizza headquarters car park; one lock.
