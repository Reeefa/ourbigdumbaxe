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
attack scripts above (likely used by enemy riders or when idle: to confirm in `enemies.md`).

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
