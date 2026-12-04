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
| 6 | Small fighter (same body as 4) | 10 × 24 | 2, 1, 1 | 1 |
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
| Small fighter | low swipe 2 (48 px) | yes |
| Knight | low swing 4 (52); long swing 2 (64); low hit 2 (36); low hit 4 (24); diving hit **12** (28); hit 4 (40) | most |
| Overlord | sweep 8 (**106 px**, very tall); magic (both heroes 8) | yes |

## How they move and pick attacks (confirmed, `0050DE–0056AA`, line-up `006190`)
- Walk speed 0.5 px/frame toward the hero (sideways and depth separately). They line up first: depth within 4 px
  counts as lined up; they close depth when more than 10 px off and stop drifting inside 26 px.
- **Soldiers, small fighter (kinds 0, 1, 6)**: lined up and close → melee; lined up but farther → **dash attack**:
  rush at **5 px/frame** past the hero to a point 88 px beyond, then turn.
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
| Thrower, small fighter | [0, 24, 10, 24] | swipe [28, 28, 20, 4], 2, 4 (low, knocks down) |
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
- Kind 6 has a single idle script, 100 bars, and is never placed in any stage: an unused placeholder.
- The Overlord (kind 8) does not use this table (one idle script); its moves run from its own code (`bosses.md`).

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
