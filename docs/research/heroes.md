# Heroes: movement, moves, damage

From the original's ROM (`rom.md` has the identity and the tools). Research notes only.
Units: positions in pixels; speeds in **pixels per frame** at 60 frames a second (the ROM stores 8.8 fixed point,
so 320 = 1.25 px/frame). Height grows upward. Boxes are centre offset from the hero, facing forward, plus
half-width/half-height (half sizes **likely**: they match the 42 px attack range check).

Hero ids: 0, 1, 2 = amazon, fighter, dwarf: **confirmed** (pot caps 8/5/4 in the ROM match the public guide's 8 and 4 magic slots
for the amazon and dwarf; hero types 1/2/3 set ids 0/1/2 at `001C7E–001CEC`).

## Controls in the original
A = magic, B = attack, C = jump. B+C together = back attack. Double-tap left or right = run.

## Movement (confirmed, ROM `073004`, `00133C`, `001D04`)
| | Amazon | Fighter | Dwarf | Source |
| --- | --- | --- | --- | --- |
| Walk sideways | 1.25 | 1.25 | 1.25 | walk table `073004` (all heroes share it) |
| Walk in depth (up/down) | 0.75 | 0.75 | 0.75 | same table; diagonals use both at once (no slow-down) |
| Run | 4.0 | 4.0 | 4.5 | `00133C` row 0 |
| Double-tap window for run | 20 frames | 20 | 20 | `000678` |
| Jump launch (up) | 6.0 | 6.5 | 6.0 | `00133C` row 1 |
| Running-jump launch | 8.5 | 8.0 | 8.0 | `00133C` row 2 |
| Steering in the air | 1.5 | 1.5 | 1.5 | `00133C` row 3, while holding a direction |
| Gravity | 0.25 per frame² | | | `001D04` (likely the same for every jump) |
| Fastest fall | 6.0 | | | `001D04` |

Derived (likely): a standing jump lasts about 48 frames and peaks about 72 px (fighter 52 frames, 85 px);
a running jump (falls capped at 6 px/frame) about 72 frames for the amazon, peak about 144 px; about 66 frames,
peak about 128 px, for the fighter and dwarf. (Corrected 2026-12-03 after fight's check: the fall cap was left out.)

Walk animation: 4 poses × 12 frames. Run animation: 4 poses × 7 (amazon), 8 (fighter), 4 (dwarf) frames.

## How the attack button picks a move (confirmed, ROM `000876–00094A`, range check `001282`)
The game looks at the last enemy hit (or nearest target) and its sideways distance:
- **Close**: under 22 px. **In range**: 22 to 41 px. **Out of range**: 42 px or more.
- Hit counter: goes up by 1 each time a swing connects and you press attack again; it resets
  **60 frames** after the last hit (`001258`).
- Points left in the target's current health bar decide light hit or finisher (see Damage).

| Situation | Move |
| --- | --- |
| Nothing hit recently | Slash (opener) |
| Connected, target in range, target bar has 3+ points and hit counter under 3 | Combo hit |
| Connected, target in range, otherwise (4th hit, or target bar nearly empty) | Finisher (knocks down) |
| Connected, target close, same depth (within 8 px), target standing and not riding | **Grab** |
| Connected, target close, otherwise | Slash |
| Connected, nobody in range, target bar under 3 points | Heavy swing (knocks down) |
| Connected, nobody in range, otherwise | Jab and slash alternate |

So the usual string is **slash, combo hit, combo hit, finisher** (4 hits). Pressing attack again counts from the
5th frame of the current swing (`00095A`).

## Moves: timing, reach, power (confirmed, scripts `072F46`, frame data at hero `+0E` tables `05689A` / `0573FA` / `057F32`)
Frames = total length of the move. Active = the pose that can hit. Reach = how far in front the hit box goes
(centre offset + half width). Power = points taken off the target (see Damage). Knockdown = hit type 4.

| Move | Frames (amz / ftr / dwf) | Active pose length | Reach px (amz / ftr / dwf) | Power | Knocks down |
| --- | --- | --- | --- | --- | --- |
| Slash (opener) | 19 / 19 / 19 | 3 / 3 / 13 | 40 / 48 / 52 | 2 | no |
| Jab | 8 / 11 / 16 | 5 / 3 / 3 | 48 / 56 / 58 | 2 | no |
| Combo hit | 16 / 16 / 16 | 9 | 28 / 40 / 46 | 2 | no (type 3) |
| Finisher | 23 / 23 / 23 | 12 | 31 / 56 / 54 | 4 | yes |
| Heavy swing | 15 / 15 / 15 | 11 | 56 / 52 / 60 | 4 / 2 / 4 | yes |
| Grab (start of throw) | 52 / 52 / 52 | 12 | 36 / 46 / 44 | 4 | thrown (type 5) |
| Jump attack | until landing | 4 | 44 / 52 / 52 | **6** | yes |
| Dash attack | 20 frames slide | — | 42 / 28 / 38 | 4 | yes |
| Dash-jump attack (hold attack) | until landing | held | 16 / 18 / 20, low (near the feet) | **12** | yes |
| Back attack (B+C) | 31 + air / 28 + air / 37 | see below | see below | 6 | yes |

Sounds: slash and jab share one swing sound; finisher, heavy swing and jump attack each have their own.

### Dash attack (confirmed, `000B9C`, `000C84`)
While running, press attack: a short hop (amazon +28 px up, fighter and dwarf +10 px), keeps run speed for
**20 frames**. If it connects, the hero bounces back: up 1.5 px/frame and a quarter of the run speed backward.

### Jump attacks (confirmed, `0009B4`, `000C2C`)
Attack in the air while still rising faster than 5 px/frame is ignored (so not right at take-off).
- From a standing jump: 2-frame wind-up, then the hitting pose (power 6, knockdown).
- From a running jump: same, then **holding attack keeps a downward thrust** (power 12, hit box low at the feet)
  until landing; letting go of attack returns to the normal falling pose after the 4th step.

### Back attack, B+C (confirmed, `000A38`, scripts `072E52`)
- Amazon: leaps forward (up 5 px/frame, forward 1.5 px/frame) and hits **in front and behind** (two hits, power 6 each).
- Fighter: a spin with three hitting poses (power 6, close in front), then a short jump with the jump-attack pose.
- Dwarf: hits **behind**, then in front (power 6 each).

### Grab and throw (confirmed, `000E4A`, `000ECC`)
- Grab happens from the attack button (table above). The hold lasts 12 + 20 + 20 frames.
- During the middle part of the hold, left/right picks the throw direction.
- The thrown enemy flies **3.25 px/frame** sideways and **4 px/frame** up, lands knocked down.
- Landing damage of a throw: **not found yet** (guess: power 4 from the grab hit only).

### Down-stab on fallen enemies
Not found in the hero code. The only low, downward hit is the dash-jump thrust above. **Guess:** the original has no
separate stab on fallen enemies; the dash-jump thrust is the move that fills that role. To confirm later.

## Damage and health (confirmed, `009096`)
- Health is shown as bars. Each actor has **bars** (`+4A`) and **points in the current bar** (`+4B`).
- A bar holds **16 points for heroes**, **8 for enemies**.
- A hit takes its power off the points. Reaching 0 or below empties a bar and the rest carries into the next bar.
- So a light hit (2) takes 1/8 of a hero bar and 1/4 of an enemy bar; a dash-jump thrust (12) takes 1.5 enemy bars.

## Getting hit (confirmed, `000CEC`, scripts `072EA2`)
| Reaction | What happens |
| --- | --- |
| Light hit (type 1) | flinch, 12 frames |
| Combo hit (type 3) | flinch, 12 frames |
| Knocked down (type 4) | thrown back 2 px/frame (3 in stage 7), up 4 px/frame, lies down about 250 frames at most |
| Thrown (type 5) | see Grab and throw |

## Losing a life and respawn (confirmed, `000FE8`, `0005F0`)
125-frame death blink, then lives − 1; respawn with health = Life option + 3 bars, a full bar of points,
**120 frames** invincible (180 frames after some knockdowns, `0011E4`).

## Test cases (inputs and expected results)
1. Hold right for 60 frames from x = 100: x = 175 (1.25 × 60).
2. Hold up-right for 60 frames: x + 75, depth − 45.
3. Double-tap right (second tap within 20 frames), hold 30 frames: x + 120 (fighter), + 135 (dwarf).
4. Fighter standing jump, no input: lands after about 52 frames, peak about 85 px.
5. Enemy with 2 bars and 8 points: slash (2), combo (2), combo (2), finisher (4): ends with 1 bar and 6 points, knocked down.
6. Enemy at distance 30, hit counter 3: attack gives the finisher.
7. Enemy at distance 15, same depth, standing, after a hit: attack starts a grab.
8. Hero with 1 bar and 4 points takes a 6-power hit: bars 0, health empty (life lost).
9. Running jump with attack held: power 12 hit near the feet until landing.
10. Dash attack that connects: hero speed becomes −1/4 of run speed, rising 1.5 px/frame.
