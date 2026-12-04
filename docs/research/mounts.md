# Mounts: the beasts, their attacks, knocking riders off

From the original's ROM. Research notes only. Speeds in px/frame at 60 frames a second; power in points (see `heroes.md`).

## The beasts (actor types)
| Our name (working) | Actor type | Body | Attack | Confidence |
| --- | --- | --- | --- | --- |
| Beast 1: tail beast | `0D–0F`, stage loads the "tail" variant | shared body A (frame table `0597A2`) | turns and whips behind | confirmed (code), naming likely |
| Beast 2: breath beast | `0D–0F`, stage loads the "breath" variant (RAM `FF1FB9` ≠ 0) | shared body A | breath straight ahead | confirmed (code), naming likely |
| Beast 3: sweep beast | `18` | body B (frame table `05B24A`) | sweeps behind, turns, sweeps again | confirmed |

The two body-A beasts are the same actor; which attack it uses depends on the beast graphics the stage loaded
(`0067CC`). Ours can simply be three beast kinds.

All three: **3 bars + 6 points** of health (30 points, 8-point bars), set at spawn (`0021A0`, `00251A`). confirmed.

## Attacks (confirmed, scripts `00681A`, `006824`, `006846`; frame data `0597A2`, `05B24A`)
All beast hits have **power 8** (one enemy bar, half a hero bar) and knock down (type 4).

| Beast | Frames | Hit | Reach |
| --- | --- | --- | --- |
| Tail beast | 19 (3 + 3 + 5 hit + 8 recover); the beast and rider turn round first | behind | 8 to 56 px behind (box centre 32, half width 24) |
| Breath beast | 33; the flame grows over 3 poses and flickers between the two longest | ahead, low | up to 76, 92, then **108 px** ahead (half height 10) |
| Sweep beast | 26 (two halves of 13, turning between) | behind, then the other side | box centre 52 behind, half width 24, near the ground (height 4) |

A body-A beast also has a close bite pose (power 8, 40 px ahead) and body B one (36 px ahead); not used in the
attack scripts above. Free beasts never attack (2026-12-03), so the bite is unused or only for ridden moves not found.

## Getting on (confirmed, `00143C–001554`, `0010A4`)
- A beast with no rider checks both heroes, then any enemy walking toward it.
- Mounts if the actor is standing (not jumping, not hit, not knocked down, not in another move), is at **exactly the
  same height**, and its body box touches the beast's body box. No button needed: walk into it.
- Climbing on takes **20 frames**, then the hero is riding.
- While riding: the hero's moves come from a riding table (`00084A`): attack makes the beast attack, magic still works.
- The beast moves at the rider's walking and running speeds (copies the rider's speed each frame). A ridden beast's
  jump launches at 3.5 px/frame (`0068A0`).

## Knocking riders off (confirmed, `00186A–00189A`)
- **Any hit** on a rider or the beast while ridden knocks the rider off: rider lands knocked down (reaction 3),
  the link breaks, the beast is free. The hit does **no damage** to rider or beast.
- Each knock-off adds 1 to the beast's count.
- Anyone (hero or enemy) can then get on it.

## A beast with no rider (confirmed, `0066D8`, `006926`)
- Waits **300 frames** (5 s); the wait starts again each time a rider comes off (`006926`, likely the only reset).
- When the wait runs out, or once it has been knocked off **3 times**, it runs away sideways at **4 px/frame** and leaves.
- Public cheat codes confirm both: "beasts never run away" patches the countdown; "wait doesn't reset" makes them leave sooner.

## Test cases
1. Hero walks into a free beast on the ground at the same height: after 20 frames the hero is riding.
2. Hero jumps onto a free beast (height differs): no mount.
3. Rider hit by a slash (power 2): rider knocked off, rider health unchanged, beast count 1.
4. Beast knocked free 3 times and nobody on it: it runs off at 4 px/frame.
5. Free beast untouched for 300 frames: runs off.
6. Breath beast attacks an enemy 100 px ahead at the same depth: hit for 8, knocked down.
7. Tail beast attacks: turns round, hits only what is behind its old facing.

## Beast bodies (confirmed 2026-12-03, frame tables `0597A2`, `05B24A`)
[centre in front, centre up, half width, half height], walking: tail and breath beasts [0, 24, 24, 16];
sweep beast [0, 24, 24, 24]. Riding does not change the beast's box; the rider keeps its own body box.

## Free beasts and enemy riders (confirmed 2026-12-03; beast code `0066D8–006980`, claiming `00965C–00974A`, enemy decide `0050F4`)

### A beast with no rider
- It **stands still** and **never attacks on its own** (`0066D8`: idle pose, speed 0, only the 300-frame countdown runs).
- When the countdown ends or after 3 knock-offs it runs off at 4 px/frame **the way it faces** and leaves (`006704`).
- When a rider comes off, the countdown restarts at 300 and it stands again (`006926`).

### Enemies going for a free beast (every frame, `00965C`)
- Only beasts in the two beast slots that are free and on screen (between 16 and 304 px from the screen's left edge)
  are claimed.
- For each such beast, the **nearest enemy** (sideways gap + depth gap) that is on screen, walking or deciding (not
  attacking, hit, held, riding or already going for a beast) is sent to it. One enemy per beast.
- That enemy leaves the attacker/waiting plan (`009616`) and walks **straight at the beast at 1.25 px/frame**
  (sideways + depth together, `005258–0052B2`). It gets on like a hero does: standing, same height, bodies touching
  (`001484–001494`: only an enemy in this "going for a beast" state can get on). Climbing on takes 20 frames.
- If the beast is gone (ran off, or someone else got on), the enemy goes back to the normal plan.

### An enemy riding a beast
- It plays by the normal enemy rules (attackers and waiters, `enemies.md`) with riding numbers: near 48, attacks when
  lined up (depth gap under 8) and 48 to 79 px away sideways, far 115; walks at **1 px/frame** sideways and in depth.
  The beast copies the rider's speed and facing every frame (`00676E`).
- Attacking = the beast's own attack (tail, breath or sweep, the same as with a hero on it, power 8, knockdown);
  the rider then waits until the beast's attack ends before deciding again (`005AA0`).
- Lined up 115 px or more away for 12 frames, soldier riders charge like on foot (5 px/frame) (likely: same
  states as on foot, `005592`, not seen running).
- Any hit on the rider or the beast knocks the rider off (no damage), as with heroes; the beast is free again.

### Test cases (beasts)
8. A free beast with a hero 30 px in front of it: nothing happens for 300 frames, then it runs off.
9. Free beast on screen, soldiers 60 and 100 px away: the 60 px one walks to it at 1.25 px/frame and gets on; the
   other keeps attacking or waiting.
10. Enemy on the breath beast, hero lined up 60 px away: the beast breathes (power 8).
11. Enemy rider hit by a slash: knocked off, no damage; the beast stands free and its 300 countdown restarts.

## Beast hit frames (confirmed 2026-12-03, scripts `00681A`, `006824`, `006846`)
Frames from the start of the attack; every listed pose has a hit box (power 8, knockdown).
| Beast | Script (pose:frames) | Hit frames |
| --- | --- | --- |
| Tail | `02:3 04:3 05:5 02:8` (19) | **6–10** (behind, after turning) |
| Breath | `07:3 08:3 09:2 08:1 09:1 … 09:2 08:3 07:3 02:8` (33) | the flame is out **0–24**: reach 76 at 0–2 and 22–24; 92 at 3–5, 8, 10, 12, 14, 16, 19–21; 108 at 6–7, 9, 11, 13, 15, 17–18 |
| Sweep | `07:2 08:2 09:5 08:2 07:2 ~07:2 08:2 09:5 08:2 07:2` (26) | **2–3 and 9–10** behind; turns at 13; **15–16 and 22–23** on the other side |
A target hit once can't be hit again until its reaction ends (knocked down: not until it is up and acting).

## Hitting a rider (confirmed 2026-12-04, hit test `0015EC–001604`, `001648`)
- When either side of a hit test is riding, the game **swaps in the beast**: a rider is hit through **the beast's
  body box**, and a rider attacks with **the beast's attack box** (`0015F0`: actor with "riding" flag → its mount `+76`).
  The rider's own body (up on the beast) is never tested.
- So against a rider, every hero move is tested against the beast's body: walking [0, 24, 24, 16] (from 8 to 40 px up),
  the sweep beast [0, 24, 24, 24] (0 to 48 up), half-depth 4. Any hit that lands knocks the rider off (no damage).
- **The dwarf's moves do reach**: slash [32, 20, 20, 20] (0–40 up) overlaps the beast's body when the beast's middle
  is from 12 px behind to 76 px in front of the dwarf (|gap − 32| < 20 + 24), depth gap under 8. Its jab [34, 20, 24, 12], combo [30, 36, 16, 10],
  finisher [32, 40, 22, 10] and heavy swing [36, 28, 24, 12] all overlap the beast's height band too
  (|box height − 24| < box half height + 16).
- **Grabs never work on a rider** (`001648`: a grab against a riding target is skipped).
- Fight's open point (dwarf can't knock the thrower off the tail beast) means our rider is being tested with its own
  raised body; test the beast's body instead.

### Test cases (riders)
12. Dwarf slashes a soldier riding the tail beast, beast 40 px in front, same depth: the rider falls off.
13. Any hero grabs at a rider: nothing happens.
14. A rider's beast breathes: the hit box is the beast's breath box, not the rider's weapon.
