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
| Back attack (B+C) | 33 + air / 28 + air / 37 | see below | see below | 6 | yes |

Sounds: slash and jab share one swing sound; finisher, heavy swing and jump attack each have their own.

### Dash attack (confirmed, `000B9C`, `000C84`)
While running, press attack: a short hop (amazon +28 px up, fighter and dwarf +10 px), keeps run speed for
**20 frames**. If it connects, the hero bounces back: up 1.5 px/frame and a quarter of the run speed backward.

### Jump attacks (confirmed, `0009B4`, `000C2C`)
Air hit boxes are measured **up from the hero's current height** (the box setup adds the actor's height, `00477E`),
same as on the ground. So a jump attack only reaches a standing enemy in the low part of the jump: amazon jump attack
[20, 40, 24, 32] against soldier A [0, 32, 12, 24] lands while her feet are under 48 px (|h + 40 − 32| < 56);
the running-jump thrust [8, 16, 8, 20] while under 60 px. That is the original's feel, not a bug.
The dash attack's hitting pose (`20`) is out for the whole 20-frame slide (`000BB4`, `000BCC`) until it connects.
Attack in the air while still rising faster than 5 px/frame is ignored (so not right at take-off).
- From a standing jump: 2-frame wind-up, then the hitting pose (power 6, knockdown).
- From a running jump: same, then **holding attack keeps a downward thrust** (power 12, hit box low at the feet)
  until landing; letting go of attack returns to the normal falling pose after the 4th step.

### Back attack, B+C (confirmed 2026-12-03, `000A38–000AF4`, scripts `072E52`: amazon `072E58`, fighter `072E6E`, dwarf `072E88`)
Frames from the start (frame 0). Boxes [centre in front (negative = behind), centre up from the hero's current height,
half width, half height]; all hits power 6, knockdown. "Sends back" = the hit's flag that knocks the target away
the other way (used on hits behind, `0047AE`, `001708`).

| Hero | Movement | Hits: frames, box | Ends |
| --- | --- | --- | --- |
| Amazon | hops **backward** from frame 0: up 5 px/frame, back 1.5 px/frame | frames 5–12 in front [16, 32, 24, 30]; frames 27–28 behind [−16, 30, 24, 30], sends back | holds the last pose until landing (33 frames of script) |
| Fighter | stands for the spin, then at frame 28 hops: up 5.5, 1.25 px/frame the way he then faces | frames 7–9 and 10–12 [8, 32, 16, 32]; 13–15 [32, 48, 26, 24]; at frame 22 he **turns round**, 22–24 [8, 32, 16, 32] (now the other side); once falling: 3 frames, then the jump-attack pose 10 frames [28, 36, 24, 32] | landing |
| Dwarf | stays put | frames 8–10 behind [−36, 40, 36, 16], sends back; 20–22 in front [36, 40, 36, 16]; 26–28 behind again | frame 37 |

(Correction: the amazon's hop goes backward, not forward. Her body box is a point in her airborne poses.)

### Grab and throw (confirmed, `000E4A`, `000ECC`)
- Grab happens from the attack button (table above). The hold lasts 12 + 20 + 20 frames.
- During the middle part of the hold, left/right picks the throw direction.
- The thrown enemy flies **3.25 px/frame** sideways and **4 px/frame** up, lands knocked down.
- Landing damage of a throw: **none** (confirmed, `005D7E`): the thrown enemy only takes the grab hit's 4.
  An enemy thrown by a hero actually flies **4 px/frame sideways and 3 up** (`005D6A`, `005C8E`; the 3.25/4 above is
  for a hero thrown by a giant, `000EEE`), lies **30 frames** where it lands (`005D92`), and on the way it **knocks down
  every other enemy it touches, power 8** (`0018AE`, called from the hit test; depth half-size 8 while flying, so
  depth gap under 12).

### Down-stab on fallen enemies
Not found in the hero code. The only low, downward hit is the dash-jump thrust above. **Guess:** the original has no
separate stab on fallen enemies; the dash-jump thrust is the move that fills that role.
**Confirmed 2026-12-03:** a knocked-down enemy can't be hit at all until it is up and acting again (see "One hit per
reaction" below), so there is no down-stab in the original.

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
| Knocked down (type 4) | thrown back 2 px/frame (3 in stage 7), up 4 px/frame; on landing lies **30 frames**, gets up in **20**, then **20 frames** it can't be hit (see below) |
| Thrown (type 5) | see Grab and throw |

## Losing a life and respawn (confirmed, `000FE8`, `0005F0`)
125-frame death blink, then lives − 1; respawn with health = Life option + 3 bars, a full bar of points,
**120 frames** invincible (180 frames after some knockdowns, `0011E4`).

## Hit frames, depth, knockdown and the body box (confirmed, added 2026-12-03 for fight)

### When each move's hit box is out (scripts `072F46`, attack type per pose in the hero frame tables)
Frames counted from the start of the move (frame 0). A script is a list of (pose, frames); the hit box is out only
while a pose with an attack type shows. Likely one frame later in the original, since the stepper (`000726`) shows the
first pose on the next update.

| Move | Amazon | Fighter | Dwarf | Script poses (pose:frames, hitting pose in bold) |
| --- | --- | --- | --- | --- |
| Slash | 3, 3 frames | 3, 3 | **6, 13** | amz/ftr `0F:3 **10:3** 11:3 12:3 12:7`; dwf `0F:3 0F:3 **10:3 10:3 10:7**` |
| Jab | **0, 3** | **0, 3** | 3, 3 | amz `**13:3** 14:5`; ftr `**13:3** 14:3 0F:5`; dwf `11:3 **12:3** 13:3 0F:7` |
| Combo hit | 7, 9 | 7, 9 | 7, 9 | `15:3 16:4 **17:9**` |
| Finisher | 11, 12 | 11, 12 | 11, 12 | `18:5 19:6 **1A:12**` |
| Heavy swing | 4, 11 | 4, 11 | 4, 11 | `1B:4 **1C:11**` |
| Grab | 0, 12 | 0, 12 | 0, 12 | `**1D:12** 1E:20 1F:20` |

The sound marker in a script (`!`) is not the hit: the amazon's slash sound is on pose 10, the fighter's on 11.

### One hit per reaction (confirmed, `0016E6`, `001828`, `001608`, `00177A`)
A hit sets the target's "being hit" flag; the hit test skips a target with that flag set. So a hitting pose lands
**once** per target, and the target can be hit again only when its reaction clears the flag:
- hero flinch (12 frames): from its 3rd step, **10 frames** after the hit (`000D5E`);
- enemy flinch (15 frames): when it ends (`005B76`);
- knocked down: not while flying, lying or getting up (heroes, `000D90`; enemies, `005C48`).

### Depth tolerance (confirmed, overlap test `001A86`)
Every hero, enemy and beast has a **half-depth of 4** (`+3A`, set at `001CA0`, `001E7A`, `00219A`, `002514`).
A hit lands when **|depth A − depth B| < 4 + 4 = 8** (strict). A grab adds 4: under **12** (`001652`, `0017B6`).
The other two axes use the same strict test: |x gap| < half widths added, |height gap| < half heights added.
(One small case: an attacker with a flag in `+01` bit 6 near the screen edge gets +2; not worth copying.)

### Knocked down (confirmed, heroes `000D90–000E14`, enemies `005B26–005C60`)
| | Hero | Enemy |
| --- | --- | --- |
| Flight | back 2 (3 in stage 7), up 4 | back **3.5** (kind 6: 1.0), up 4 |
| Lies on the ground after landing | **30** frames (sound on landing) | **60** frames |
| Getting up | **20** frames (pose 24) | **20** frames in a crouch pose (enemy actor `12`: 10), then it acts |
| Can't be hit | flying, lying, getting up, then **20 more frames** (`+4D`) | flying, lying, getting up; **40 more** if it got up at the screen edge |
| Health 0 on landing | dies after the 30 frames | dies on landing |

The "250 frames" in the scripts is only the pose's hold time; the timers above cut it short.

### Hero body box (confirmed, frame tables `05689A` / `0573FA` / `057F32`, setup `004768`)
[centre in front, centre up from the feet, half width, half height]. Negative = behind. Standing and walking:

| Hero | Body box | Spans (from the feet up) |
| --- | --- | --- |
| Amazon | [−4, 32, 7, 28] | 4 to 60 |
| Fighter | [0, 32, 8, 30] | 2 to 62 |
| Dwarf | [0, 28, 8, 24] | 4 to 52 |

The body changes with the pose (running, attacking, crouched); during attacks the centre moves back up to 10 px and
the half height drops to 20–24. Lying down: wide and flat (half width about 20, half height 8). Full per-pose list: `tools/frames.py`.
Box data is stored facing left in the ROM (negative x = in front); all tables here are already turned to "in front".

### More test cases
11. Fighter slash starting at frame 0 against an enemy in reach: the hit lands on frame 3 (or 4), never on frames 6+.
12. Amazon jab: hit on frame 0 (or 1).
13. Hero and enemy 7 px apart in depth: hits land. 8 px apart: no hit. Grab at 11 px: lands; 12 px: no.
14. Slash hits an enemy on frame 3; the enemy flinches 15 frames; the same slash can't hit it again.
15. Enemy knocked down: flies, lands, lies 60, gets up 20; any hit before then does nothing.
16. Hero knocked down: lies 30, gets up 20, can't be hit for 20 more (70 frames after landing in all).
17. Thrown enemy flies into another enemy at the same depth: that one takes 8 and is knocked down; the thrown one
    takes nothing on landing.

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
