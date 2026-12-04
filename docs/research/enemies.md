# Enemies: kinds, health, damage, patterns

From the original's ROM. Research notes only. Health in bars of 8 points; power in points; speeds in px/frame.
The original has **9 enemy kinds** (`+15`, set up at `001E4C`). Each kind comes in colour variants the stage loads,
and the variant decides its health. Names below are working names by size and behaviour (ours to rename).

## Kinds (confirmed: tables `001F8E` art, `001F22` health, frame data per kind)
| Kind | Working name | Body (half w × half h) | Health by variant (bars) | Score value |
| --- | --- | --- | --- | --- |
| 0 | Soldier A | 12 × 24 | 2, 2, 3, 3, 3, 4 | 1 |
| 1 | Soldier B | 10 × 24 | 2, 2, 3, 3, 3, 4 | 1 |
| 2 | Tall soldier | 12 × 28 | 4, 5, 5 | 1 |
| 3 | Giant (grabber) | 12 × 48 | 5, 7, 7 | 4 |
| 4 | Thrower | 10 × 24 | 2, 1, 1 | 1 |
| 5 | Hulk | 16 × 40 | 7, 8, 10, 10, 10, 10 | 4 |
| 6 | Thief (same body as 4; see stages.md) | 10 × 24 | 100 (always refilled: cannot be beaten) | 1 |
| 7 | Knight | 12 × 28 | 2, 3, 5 | 2 |
| 8 | Overlord (final boss kind) | 18 × 48 | 16, 16, 16 | 16 |

- Each bar starts full (8 points). On the easier setting enemies get **one bar fewer** (never below 1) (`001EAC`). confirmed.
- Score value × a stage multiplier (×1, ×1, ×2, ×2, ×3, ×3, ×3 for stages 1–7, `001EF8`) is the score per hit (see `rules.md`). confirmed.
- Variants: kinds 0, 1, 5 share one variant slot (6 variants); kinds 2, 3 another (3); 4, 6 another (3); 7, 8 another (3) (`00B04E`).

## Attacks (confirmed, frame data; reach = centre + half width in front)
| Kind | Attacks: power, reach | Knockdown |
| --- | --- | --- |
| Soldier A | two swings 2 (56 px); close hit 4 (16 px) | close hit only |
| Soldier B | two swings 2 (54 px); close hit 4 (32 px) | close hit only |
| Tall soldier | two swings 2 (60 px); low hit 4 (40 px); a hit **behind** 8 (12–52 px behind) | low and behind |
| Giant | stomp 8 (around itself, 24); big swing 8 (80 px, very tall box); **grab** 8 (44 px) | all |
| Thrower | low swipe 2 (48 px); a thrown weapon (separate actor `20`) | swipe |
| Hulk | huge swing 8 (**96 px**, tall); swing 8 (58 px) | all |
| Thief (kind 6) | low swipe 2 (48 px), not used: thieves never attack | yes |
| Knight | low swing 4 (52); long swing 2 (64); low hit 2 (36); low hit 4 (24); diving hit **12** (28); hit 4 (40) | most |
| Overlord | sweep 8 (**106 px**, very tall); magic (both heroes 8) | yes |

## How they move and pick attacks (confirmed, `0050DE–0056AA`, line-up `006190`)
- Walking, spacing, lining up, who attacks and backing off: see "Movement rules in full" below (2026-12-03; replaces the rough numbers that were here).
- **Soldiers (kinds 0, 1)**: lined up and close → melee; lined up but farther → **charge** (see "Soldiers' charge, corrected").
- **Tall soldier (2)**: attacks inside 56 px; picks the second swing inside 58 px when two heroes are near.
- **Giant (3)**: attacks inside 72 px; inside 34 px and the hero is not riding → **grab** and throw.
- **Thrower (4)**: lined up and 80–159 px away → **throws** its weapon; 44–53 px → swing; under 44 → other melee;
  54–79 → keeps closing.
- **Hulk (5)**: lined up and under 100 px: under 50 → swing, 50–99 → long swing.
- **Knight (7)**: under 150 px: 118–149 → 50% chance of a leaping attack (lands 56 px past); under 55 → alternates
  attacks, picking from a random table.
- **Overlord (8)**: under 100 px → sweep. Every **180 frames** it may summon a linked part (actor `21`) or cast
  **magic that hits both heroes for 8** (see `magic.md`), more often when it is near the screen centre.
- Enemies can mount free beasts by walking to them (see `mounts.md`).
- Randomness comes from one shared random routine (`00E3C2`); it is switched off when flag `FF077C` is set (likely the attract demo, which also forces normal difficulty).

## Movement rules in full (confirmed 2026-12-03 unless marked; planner `0092C0–009680`, steering `0060F0–006496`, decide `0050F4–0055DC`)

### Who attacks: two per hero (planner, every frame, `0092C0`)
- Every frame the game lists the enemies (slots 2–6, not beasts/thieves, not busy being hit or thrown) with their
  distance to each hero (sideways gap + depth gap), nearest first (`0095CC`, `009576`).
- **One hero**: the nearest enemy and the second nearest are the **attackers**, one on each side of the hero
  (mode 1 = attacks from the right, mode 2 = from the left). They keep their sides while both have one and their
  distances differ by under 48 px; otherwise sides are handed out again by where they stand now (`009378–0093CC`).
  A lone enemy attacks from whichever side it is on (mode 3). **Everyone else waits** (mode 4).
- **Two heroes**: each hero gets up to two attackers from the nearest-first list (an enemy goes to one hero only);
  the rest wait, each near the hero it was listed with (`00940E–009528`).
- A hero who is getting up with invincibility (`+94` > 0, 180 frames after some knockdowns, `0011E4`) is left out:
  enemies on that hero stop and stand (`0050FA`, `0056B4`) or turn to the other hero.
- The planner does not run while a spell plays.

### Spacing numbers per kind and colour variant (tables `07EFA8`, kinds 0–3; code for the rest, `0063A6–00648C`)
"Near" = closest sideways gap it accepts (closer, it backs off). "Attack" = attacks when lined up and the sideways
gap is from near up to this. "Far" = lined up and this far or more for 12 frames: soldiers dash (see above).
"Line-up" = depth gap that counts as lined up (strictly less than).

| Kind | Near | Attack under | Far | Line-up |
| --- | --- | --- | --- | --- |
| Soldier A (variants 0–5) | 36 | 56 | 140, 130, 80, 130, 100, 140 | 4, 4, 5, 5, 7, 7 |
| Soldier B | 36 | 56 | 160 | 4, 4, 5, 5, 7, 7 |
| Tall soldier (variants 0–2 in use) | 36 | 56 | 160, 100, 140 | 4, 5, 7 |
| Giant | 50 | 70 | 140, 140, 140 | 6, 7, 8 |
| Thrower, thief, knight | 36 | 56 | 120 | 6 |
| Hulk | 70 | 120 | 160 | 8 (9 near the screen edge) |
| Overlord | 50 | 140 | 300 | 8 (9 near the screen edge) |
| Any enemy riding a beast | 48 | 80 | 115 | 8 |

Each kind's own attack choice then uses its ranges in "How they move and pick attacks" above.

### Walking speeds per kind and variant (table `07EED0`, px/frame sideways, depth)
| Kind | By variant 0, 1, 2, 3, 4, 5 |
| --- | --- |
| Soldiers A and B, thief | 0.5/0.375, then 0.6875/0.4375 ×3, 0.8125/0.5625, 0.6875/0.4375 |
| Tall soldier, giant | 0.5/0.375, 0.8125/0.5625, 0.6875/0.4375 |
| Thrower | 0.8125/0.5625, 0.5/0.375, 0.6875/0.4375 |
| Hulk | 0.5/0.375, 0.6875/0.4375, 0.6875/0.4375, 0.5/0.375, 0.6875/0.4375, 0.5/0.375 |
| Knight | 0.6875/0.4375, 0.8125/0.5625, 0.9375/0.6875 |
| Overlord | 0.625/0.8125 |
| Riding a beast | 1.0/1.0 |
(Correction: "walk 0.5" in the kinds section is only variant 0.)

### How an attacker moves (modes 1 and 2, `006132–0061C6`)
- **On its side of the hero**: walks toward the hero in both directions at its speeds; stops moving in depth once
  under 4 px off. If closer than "near" sideways, it **backs off** sideways at its speed (depth at half speed).
- **On the wrong side**: steps out of the hero's lane (depth away from the hero, at its depth speed) until 26 px off
  in depth, while still walking sideways past the hero. If it is at least 10 px off in depth and 88 px or more away,
  it instead **rushes**: runs sideways at **2 px/frame** (no depth) until 30 px past the hero, then decides again
  (state `10`, `00522A`, `0057FE`).
- It attacks only when lined up and in its attack band, the hero is not being held, has no invincibility, and the
  enemy is not backing off (`0051F6–005226`).
- After an attack it decides again at once; there is no extra rest (only the 20-frame pause after being hit).

### Waiting enemies (mode 4, `0061FA–006246`)
Every **60 frames** a waiting enemy picks a direction straight toward its hero (sideways + depth adding up to
**1 px/frame**); if it is closer than **140 px** (sideways gap + depth gap) it walks straight **away** instead.
So the crowd hovers about 140 px out until it is its turn.

### Backing off from danger (`0062BC–006310`, `006176`)
Within 12 px of depth: an enemy backs straight away (at 1.25 × its speed) from a hero doing the running-jump thrust;
the hulk and the overlord also back away from a hero running or dash-attacking at them.

### Two heroes: no flip-flopping (`00605E`, likely)
If an enemy's target changes 3 times within about 30 frames, it keeps its current target for 60 frames.

### Difficulty
Enemy movement and attack choice **do not change with difficulty** (the setting is read only for spawns, the easy
health cut and screens: `001EAC`, `009ABE`, `009CEE`, `00ABB2`, `00AF8A`, `00D474`, `00D5E6`). Spawn list entries
carry a 2-bit flag: 0 always, 1 easy only, 2 normal and hard, 3 hard only (`00AF8A–00AFB4`). Harder stages feel
harder through their colour variants (faster walk, wider attack bands, tighter line-up).

### Test cases (movement)
13. One hero, four soldiers: the two nearest attack (one each side); the other two hover about 140 px out.
14. Soldier A variant 0 lined up 40 px from the hero: attacks. At 30 px: backs off. At 60 px: walks in.
15. Soldier on the wrong side 50 px away, 0 px off in depth: steps out in depth to 26 px while walking past.
16. Soldier on the wrong side 100 px away, 12 px off in depth: runs 2 px/frame to 30 px past the hero.
17. Hard setting: soldier A variant 0 moves and attacks exactly as on easy.
18. A hero with respawn invincibility: its attackers stand still until it ends.

## Getting hit (confirmed 2026-12-03, `005AE6–005C60`)
- Light or combo hit: flinch **15 frames**; can't be hit again until it ends. Then a 20-frame pause before it acts
  (it can be hit during the pause).
- Knocked down (type 4, and magic): flies back **3.5 px/frame** (kind 6: 1.0), up 4; lies **60 frames**; a crouch
  pose for **20 frames** (actor `12`: 10); then acts. It can't be hit from the knockdown until it acts again, plus
  **40 frames** if it got up at the screen edge. With no health left it dies on landing.
- Thrown by a hero: flies 4 sideways, 3 up; knocks down other enemies it touches (power 8); no landing damage; lies
  30 frames (`heroes.md`, Grab and throw). A hero thrown by a giant flies 3.25 and 4.
- Depth tolerance and the box test are the same for everyone: `heroes.md`, Depth tolerance.

## Body and hit boxes (confirmed 2026-12-03, frame tables `058990`, `058E86`, `0592F0`, `059A20`, `059F66`, `05A274`, `05A772`, `05AC88`)
Boxes: [centre in front (negative = behind), centre up from the feet, half width, half height]. The body changes a
little per pose; these are standing and walking. Note the body is **not** always centred at its half height: the
soldiers float 8 px clear of the ground.

| Kind | Body box | Attack boxes: box, power, type (1 light, 4 knockdown, 5 grab) |
| --- | --- | --- |
| Soldier A | [0, 32, 12, 24] | swings [32, 44, 24, 20] and [32, 40, 24, 20], 2, 1; close hit [0, 24, 16, 20], 4, 4 |
| Soldier B | [0, 32, 10, 24] | swings [30, 44, 24, 28] and [30, 44, 24, 24], 2, 1; close hit [16, 16, 16, 16], 4, 4 |
| Tall soldier | [0, 32, 10, 28] (12 wide while attacking) | swings [32, 40, 28, 24] and [32, 32, 28, 8], 2, 1; low hit [24, 28, 16, 12], 4, 4; back hit [−32, 24, 20, 20], 8, 4 |
| Giant | [0, 48, 12, 48] | stomp [0, 48, 24, 40], 8, 4; big swing [40, 60, 40, 60], 8, 4; grab [24, 24, 20, 20], 8, 5 |
| Thrower, thief | [0, 24, 10, 24] | swipe [28, 28, 20, 4], 2, 4 (low, knocks down) |
| Hulk | [0, 40, 16, 40] | long swing [40, 64, 56, 64], 8, 4; swing [28, 60, 30, 44], 8, 4 |
| Knight | [0, 28, 12, 28] (idle pose [0, 24, 12, 24]) | [28, −4, 24, 16], 4, 1; [40, 0, 24, 16], 2, 1; [20, 32, 16, 10], 2, 4; [16, 12, 8, 24], 4, 4; dive [12, 12, 16, 14], 12, 4; [20, 20, 20, 24], 4, 4 |
| Overlord | [0, 48, 18, 48] | sweep [40, 68, 66, 68], 8, 4 |

Correction: the tall soldier's standing body is 10 wide, not 12 (12 only in its attack poses).
Which move uses which box: "Attack scripts and timings" below (same order of poses). Beasts: `mounts.md`.

## Test cases for boxes
10. Soldier A standing, a hero hit box reaching only up to 7 px above the ground: misses (body starts at 8).
11. Giant stomp: a fighter standing 30 px to its side at the same depth is hit (half widths 24 + 8 = 32 > 30); at 32 px it is not.
12. Tall soldier back hit: a hero 40 px behind it is hit; 40 px in front is not.

## Attack scripts and timings (confirmed, script table `07EE64`, loader `0064DA`, `tools/escripts.py`)
Each kind has one script per animation and colour variant; stronger variants mostly swing faster. Times are frames
from the start of the move: **wind-up** (until the first hit pose), **active** (frames the hit box is out),
**total** (until it can act again). Variants listed in the kind's variant order (`enemies` table above).

| Kind | Move (animation) | When the AI picks it | Hits: start + active (power, reach) | Total frames by variant |
| --- | --- | --- | --- | --- |
| Soldier A | double swing (5) | lined up and in reach | 38 + 8 (2, 56); 62 + 8 (2, 56) | 85, 85, 46, 65, 46, 85 (fastest: hits at 21 and 33) |
| Soldier B | double swing (5) | lined up and in reach | 22 + 8 (2, 54); 46 + 8 (2, 54) | 69, 69, 38, 54, 38, 54 |
| Tall soldier | double swing (5) | lined up, under 56 px | 21 + 5 (2, 60); 44 + 5 (2, 60) | 61, 46, 61 |
| Tall soldier | spin and back hit (15) | a hero under 56 px | 12 + 6 (8, behind, knockdown) | 34, 27, 22 |
| Tall soldier | spin, two back hits (16) | also a hero on its other side within 58 px | 12 + 6 and 30 + 6 (8 each) | 52, 42, 34 |
| Giant | big swing (5) | under 72 px | 13 + 5 (8, 80, knockdown) | 28, 20, 28 |
| Giant | grab (16) | under 34 px, hero not riding | 0 + 24 (8, 44, grab) | 70 |
| Thrower | double swipe (5) | 44–53 px | 19 + 6 (2, 48); 49 + 6 (2, 48) | 67, 85, 85 |
| Thrower | throw (15) | lined up, 80–159 px | 90 frames of throwing poses (the weapon actor `20` is made when the move starts), then a swipe 108 + 12 (2, 48) | 120, 102, 78 |
| Thrower | quick swipe (16) | under 44 px | 22 + 10 (2, 48) | 32, 40, 32 |
| Hulk | long swing (5) | lined up, 50–99 px | 19 + 5 (8, 96, knockdown) | 34 (23 on variant 3) |
| Hulk | close swing (15) | lined up, under 50 px | 16 + 6 (8, 58, knockdown) | 34 (26 on variant 3) |
| Knight | double cut (5) | under 55 px | 9 + 7 (4, 52); 26 + 7 (2, 64) | 50, 43, 34 |
| Knight | low thrust (15/16) | under 55 px, random pick | 7 + 12 (2, 36, knockdown) | 26, 19, 14 |
| Knight | triple cut (17) | under 55 px, random pick | 8, 23, 41 (4, 2, 4), 5 frames each | 56 |

Shared by every kind:
- Walk: 4 poses × 15 frames (knight 6 × 12). Run during a dash: 4 poses × 7 frames for soldiers and tall soldiers, giant 4 × 6, knight 3 × 6.
- Flinch when hit: **15 frames** (3 poses × 5). Knocked down: lies 60 frames, then a crouch pose 20 frames (see Getting hit; the 250 in the script is only a hold time).
- Kinds 6 (thief) and 8 (Overlord) use a second script table without colour variants (`0064DA`, table `07F814` for
  the Overlord, `07F476` for the thief). The thief has walk/run/flinch scripts and the same swipe/throw scripts as
  kind 4 but never attacks. The Overlord's sweep: `bosses.md`. (Corrects "single idle script" written earlier.)

## Hits per colour variant (confirmed 2026-12-03, scripts `07EE64`; [start frame, frames, power, type])
Frames from the start of the move. Type 1 light, 4 knockdown, 5 grab. Variants in the kind's order.

| Kind, move (anim) | Variant 0 | Variant 1 | Variant 2 | Variant 3 | Variant 4 | Variant 5 |
| --- | --- | --- | --- | --- | --- | --- |
| Soldier A, double swing (5) | 85: 38+8, 62+8 | 85: 38+8, 62+8 | 46: 21+4, 33+4 | 65: 30+6, 48+6 | 46: 21+4, 33+4 | 85: 38+8, 62+8 |
| Soldier B, double swing (5) | 69: 22+8, 46+8 | 69: 22+8, 46+8 | 38: 13+4, 25+4 | 54: 18+6, 36+6 | 38: 13+4, 25+4 | 54: 18+6, 36+6 |
| Tall soldier, double swing (5) | 61: 21+5, 44+5 | 46: 14+3, 32+3 | 46: 14+3, 32+3 | | | |
| Tall soldier, back hit (15) | 34: 12+6 | 27: 10+5 | 22: 8+4 | | | |
| Tall soldier, two back hits (16) | 52: 12+6, 30+6 | 42: 10+5, 25+5 | 34: 8+4, 20+4 | | | |
| Giant, big swing (5) | 28: 13+5 | 20: 9+3 | 28: 13+5 | | | |
| Giant, grab (16) | 70: 0+24 | 70: 0+24 | 70: 0+24 | | | |
| Thrower, double swipe (5) | 67: 19+6, 49+6 | 85: 23+8, 62+8 | 85: 23+8, 62+8 | | | |
| Thrower, throw (15) | 120: 108+12 | 102: 92+10 | 78: 70+8 | | | |
| Thrower, quick swipe (16) | 32: 22+10 | 40: 28+12 | 40: 28+12 | | | |
| Hulk, long swing (5) | 34: 19+5 | 34: 19+5 | 34: 19+5 | 23: 13+3 | 23: 13+3 | 23: 13+3 |
| Hulk, close swing (15) | 34: 16+6 | 34: 16+6 | 34: 16+6 | 26: 12+4 | 26: 12+4 | 26: 12+4 |
| Knight, double cut (5) | 50: 9+7, 26+7 | 43: 8+5, 23+5 | 34: 7+3, 19+3 | | | |
| Knight, low thrust (15) | 26: 7+12 | 26: 7+12 | 26: 7+12 | | | |
| Knight, low thrust (16) | 26: 7+12 | 19: 5+9 | 14: 3+8 | | | |
| Knight, triple cut (17) | 56: 8+5, 23+5, 41+5 | 46: 6+4, 18+4, 33+4 | 37: 5+3, 15+3, 27+3 | | | |
(First number = total frames.) Power and type per hit: numbers.json `enemy.hitsByVariant`.
- The thrower's throw really ends with a swipe: its last pose is the same hitting pose as the quick swipe. The
  weapon (actor `20`) is made when the move starts and flies on its own (`005402`); the swipe is extra.

## Soldiers' charge, corrected (confirmed 2026-12-03, `005592–00566C`)
Lined up and "far" for 12 frames: runs at **5 px/frame** toward the hero (run poses, **no hit box**). At **88 px short
of the hero** it leaps (up 3.75 px/frame, keeps 5 px/frame forward, gravity 0.25: about 30 frames, 150 px) in its
close-hit pose: soldiers A/B [0, 24, 16, 20] / [16, 16, 16, 16], power 4, knockdown, out until it lands (giant: stomp
pose; knight: its 4-power low hit). The close-hit pose is used only here. (Earlier note "rushes past to 88 px
beyond" was wrong.)

## Poses per move, for art (confirmed 2026-12-03, scripts `07EE64`, frame tables `0592F0` tall soldier, `05A274` hulk, `05A772` knight)
Each move is a list of **pose:frames** (pose numbers are the original's frame ids, only so the steps line up: draw
our own). **Bold** = the pose with the hit box. `~` = the enemy turns round at that pose. Variants: 0 / 1 / 2 (hulk:
0–2 / 3–5). Box = [centre in front (negative = behind), centre up, half width, half height].

### Tall soldier
| Move | Variant 0 | Variant 1 | Variant 2 | Poses to draw |
| --- | --- | --- | --- | --- |
| Back hit (anim 15) | ~1C:12 **1D:6** 1E:16 (34) | ~1C:10 **1D:5** 1E:12 (27) | ~1C:8 **1D:4** 1E:10 (22) | 1C turning, 1D swing behind ([−32, 24, 20, 20], power 8, knockdown), 1E recover |
| Two back hits (16) | ~1C:12 **1D:6** 1E:12 ~**1D:6** 1E:16 (52) | ~1C:10 **1D:5** 1E:10 ~**1D:5** 1E:12 (42) | ~1C:8 **1D:4** 1E:8 ~**1D:4** 1E:10 (34) | same three poses; turns again before the second hit |
| Double swing (5) | 0C:16 0D:5 **0E:5** 0F:5 10:13 **11:5** 12:12 (61) | 0C:11 0D:3 **0E:3** 0F:4 10:11 **11:3** 12:11 (46) | as variant 1 | 7 poses: wind-up, swing 1, follow, wind-up 2, swing 2, recover |

### Hulk
| Move | Variants 0–2 | Variants 3–5 | Poses to draw |
| --- | --- | --- | --- |
| Long swing (anim 5) | 03:6 04:8 05:5 **06:5** 07:10 (34) | 03:3 04:7 05:3 **06:3** 07:7 (23) | 03–05 big wind-up, 06 swing out ([40, 64, 56, 64], 8, knockdown: 96 px reach), 07 recover |
| Close swing (15) | 08:10 09:6 **0A:6** 0B:12 (34) | 08:8 09:4 **0A:4** 0B:10 (26) | 08–09 wind-up, 0A swing ([28, 60, 30, 44], 8, knockdown), 0B recover |
(Hulk scripts 3 and 4 are a slower copy of the long swing, 44 frames: not picked by its brain; likely unused.)

### Knight
| Move | Variant 0 | Variant 1 | Variant 2 | Poses to draw |
| --- | --- | --- | --- | --- |
| Double cut (anim 5) | 09:9 **0A:7** 0B:10 **0C:7** 0D:7 09:10 (50) | 09:8 **0A:5** 0B:10 **0C:5** 0D:5 09:10 (43) | 09:7 **0A:3** 0B:9 **0C:3** 0D:3 09:9 (34) | 09 guard, 0A cut 1 ([28, −4, 24, 16] power 4: a low cut), 0B, 0C cut 2 ([40, 0, 24, 16] power 2), 0D |
| Triple cut (17) | 09:8 **0A:5** 0B:10 **0C:5** 0D:5 09:8 **0A:5** 0B:10 (56) | 09:6 **0A:4** 0B:8 **0C:4** 0D:4 09:7 **0A:4** 0B:9 (46) | 09:5 **0A:3** 0B:7 **0C:3** 0D:3 09:6 **0A:3** 0B:7 (37) | same poses as the double cut |
| Low thrust (15) | 0E:7 **0F:12** 0E:7 (26) | same | same | 0E crouch, 0F thrust ([20, 32, 16, 10] power 2, knockdown) |
| Low thrust, quick (16) | 0E:7 **0F:12** 0E:7 (26) | 0E:5 **0F:9** 0E:5 (19) | 0E:3 **0F:8** 0E:3 (14) | same |
| Leap (states `11`–`13`, `005848`) | runs (06:6 07:6 08:6 loop) to its target spot past the hero, then jumps: pose **19** rising (up 7.5 px/frame, sideways speed ÷ 4), pose **17** falling ([12, 12, 16, 14], **power 12**, knockdown) until it lands | same | same | 06–08 run, 19 jump, 17 diving strike |
| Hop attack (states `14`, `15`, `005558`, `0058BC`) | crouch 1A:10, then hop up 4 px/frame in pose **19**; falling in pose **18** ([20, 20, 20, 24], power 4, knockdown) until it lands | same | same | 1A crouch, 19 jump, 18 falling cut |
Knight's pick under 55 px (`0054F0`): alternates a low thrust with a random pick from 8: double cut ×4, triple cut ×2,
hop attack ×2 (corrects "random table" above). 118–149 px lined up: 50% leap.
Knight walk: 04:12 05:12 04:12 03:12 04:12 05:12 (72) and 01:12 02:12 01:12 00:12 01:12 02:12; run 06/07/08 ×6.

### Shared poses for the same three kinds
| | Tall soldier | Hulk | Knight |
| --- | --- | --- | --- |
| Stand | 00 | 00 | 01 |
| Walk | 04–07 ×15 (×12, ×9 by variant) / 00–03 | 00 01 02 01 ×15 | see above |
| Flinch | 16 17 16 / 18 19 18 (×5) | 0C 0D 0E (×5) | 01 11 01 / 12 13 12 (×5) |
| Thrown / lying / getting up | 1A / 1B / 18 | 0F / 10 / 0C | 15 / 16 / 13 |

## Open
- The thrower's weapon (actor `20`), the Overlord's orb (actor `21`), actor `75`: see `bosses.md`.
- Which variant each stage loads is worked out in `bosses.md` for the boss waves only.

## Test cases
1. Soldier A, variant 0, normal setting: 2 bars × 8 points; a hero's 4-hit string (2+2+2+4 = 10) leaves 0 bars 6 points.
2. Same on the easier setting: 1 bar of 8. Slash (6 left), combo (4), combo (2); now under 3 points, so the next press is the finisher (4): dead.
3. Giant 30 px away, lined up, hero standing: grab.
4. Thrower 100 px away, lined up: throws.
5. Soldier lined up 120 px away: dashes at 5 px/frame, stops 88 px past the hero.
6. Overlord at 16 bars takes an amazon level-8 spell (48): 10 bars left.
7. Soldier A, variant 2, in reach: first hit lands at frame 21, second at 33; it can act again at frame 46.
8. Giant 30 px away, lined up, hero on foot: grab box out from frame 0 for 24 frames.
9. Knight variant 2 low thrust: hit box out frames 3–10, total 14.
