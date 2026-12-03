# The original's ROM: identity and where things live

Research notes only (rule 2: numbers and tables come into the game, nothing of the original's art, text or levels).
The ROM itself is never committed. Source: the owner's Drive file `Golden Axe II (World).zip`
(id `1Zw58A2hKMeCasPwfLzxzlYI03LyQU89q`), read 2026-12-02.

Confidence: **confirmed** = read from the ROM's code or matched by public cheat addresses;
**likely** = strong reading, not yet cross-checked; **guess** = best guess.

## Identity (confirmed)
| Field | Value |
| --- | --- |
| File in zip | `Golden Axe II (World).md`, 524,288 bytes (4 Mbit), plain binary (not interleaved) |
| CRC32 | `725E0A18` |
| MD5 | `2cd3573172961fa52f622f14ccff4e1a` |
| SHA-1 | `31f12a21af018cdf88b3f2170af5389b84fba7e7` |
| Header | `SEGA MEGA DRIVE`, (C)SEGA 1991.OCT, serial `GM 00001122-00`, regions `JUE`, controls `J` |
| Header checksum | `4C69`, matches the computed sum (good dump) |
| Reset vector | SP `FF0766`, PC `072B80` |

## Memory map of the ROM (confirmed by code density)
| Range | What |
| --- | --- |
| `000000–00FFFF` | Game logic, with small data tables between routines (all the gameplay numbers so far are here) |
| `010000–06FFFF` | Graphics and sprite data (not used by us) |
| `070000–075FFF` | System block: reset entry at `072B80`, sound/start-up code |
| `076000–07FFFF` | More data (graphics, sound) |

Sprite pointer tables (e.g. `001D54`, 12 pointers into `04xxxx–05xxxx`) point at art; they matter only for animation frame counts.

## RAM: the object slot (confirmed)
Every actor (both heroes, every enemy, beasts) is a slot of **`0xA4` (164) bytes**. Slot 0 (player 1) starts at `FF07F4`,
slot 1 (player 2) at `FF0898`, then enemies at `FF093C`, `FF09E0`, `FF0A84`, `FF0B28`, `FF0BCC`, `FF0C70`, `FF0D14`, …
Public cheat addresses land exactly on these: P1 health `FF083E` = slot0+`4A`, P2 health `FF08E2` = slot1+`4A`,
enemy health codes `FF0986/0A2A/0ACE/0B72/0C16` = slots 2–6 +`4A`.

| Offset | Size | Meaning | Confidence |
| --- | --- | --- | --- |
| `+00` | b | object type | likely |
| `+01`, `+03`, `+05` | b | flag bytes (bit 7 of `+01` = shown; bit 2 of `+05` = out of lives) | likely |
| `+0A` | w | position (copied when grabbing; set to `0120` when a magic scene starts) | likely |
| `+0E` | l | pointer to per-hero data (set from table `003DC0`) | likely |
| `+12` | b | animation/pose id | likely |
| `+08`, `+0A`, `+0C` | w | x, depth, height (whole pixels; fractions in `+2A–2C`) | confirmed |
| `+16` | w | animation speed/step (from table at `001D44` by `+47`) | guess |
| `+18`, `+1E`, `+24` | w | speed: sideways, depth, up (8.8 fixed point px/frame) | confirmed |
| `+26`, `+28` | w | vertical acceleration (gravity −0.25) and fastest fall | confirmed |
| `+02` low 3 bits | b | attack type of the current pose (0 none, 1 hit, 3 combo hit, 4 knockdown, 5 grab) | confirmed |
| `+4C` | b | reaction to the last hit taken | confirmed |
| `+4E`, `+4F` | b | frames since last hit landed (combo window 60), hit counter | confirmed |
| `+50` | b | power of the current pose | confirmed |
| `+5A`, `+5B`, `+5C` | b, b, l | animation step, frames left in step, script pointer | confirmed |
| `+60` | l | last actor hit | confirmed |
| `+85` | b | hero state (1 attack, 2 jump, 3 back attack, 4 magic, 8 run, 9 jump attack, 10 dash attack, 11 hit, 14 grab, 15 thrown) | confirmed |
| `+4A` | b | health (bar units) | confirmed |
| `+4B` | b | points left in the current health bar (16 per bar for heroes, 8 for enemies) | confirmed |
| `+82` | b | state-entered flags (bit 1 = "first frame of this state") | likely |
| `+83` | b | hero id (0, 1, 2) or 3 for "not a hero" | confirmed |
| `+88` | b | death/respawn phase | confirmed |
| `+89` | b | frame counter inside a phase | confirmed |
| `+8A` | b | step counter (death blink) | confirmed |
| `+8C` | b | lives | confirmed |
| `+8E` | b | magic pots held | confirmed |
| `+94` | w | respawn invincibility timer (frames) | confirmed |
| `+99` | b | pots chosen to spend on this cast | confirmed |
| `+9C` | b | death count | likely |

## RAM: globals
| Address | Meaning | Confidence |
| --- | --- | --- |
| `FF0770` | cheat/level-select flags (1 = 8 credits, 2 = level select) | confirmed (public codes) |
| `FF078D` | "Life" option: health bar length setting; respawn health = this + 3 | confirmed |
| `FF07C2–07C5` | sound request queue (4 slots; routine `00A49A`) | confirmed |
| `FF07E6` | stage number, 0-based (8 = duel arena) | confirmed |
| `FF078A` | difficulty: 0 easy, 1 normal, 2 hard | likely (spawn filters and the easy bar cut use it) |
| `FF07CA` | bit 1 = duel mode | confirmed |
| `FF1FA2` | screen lock state (lock lists `075272`, positions `075280`) | confirmed |
| `FF1FB8–FF1FBD` | enemy and beast colour variants loaded by the stage | confirmed |
| `FF1FDE` | camera x (left edge) | confirmed |
| `FF07E8` | credits | confirmed (public codes) |
| `FF1FC2`, `FF1FCA` | player 1 / player 2 controller state | likely |
| `FF2E4E` | magic-cast block (in progress flag, caster's hero id, pots spent, caster pointer) | confirmed |
| `FF1FC5` | continue-screen timer | confirmed (public codes) |

## Routines and tables found so far
| ROM address | What | Confidence |
| --- | --- | --- |
| `000716` | look up a per-hero entry: word offset table indexed by hero id | confirmed |
| `000AF6–000B46` | casting magic: copies hero id and pots chosen to `FF2E4E`, subtracts them from pots | confirmed |
| `00049C` | copies the pad into `FF0408` for the hero updating (held, pressed) | confirmed |
| `000800`, tables `000820` / `00084A` | hero state jump table (on foot / riding) | confirmed |
| `00068A` | walking: per-hero walk table `072FFE` (by pad direction) | confirmed |
| `000726` | animation script stepper: (pose, frames) pairs, `FF` ends | confirmed |
| `001282` | sideways range check used to pick attacks (22 / 42 px) | confirmed |
| `00133C` | per-hero speeds: run, jump, running jump, air steer, dash hop | confirmed |
| `0015E2–0018AC` | hit test between body and hit boxes, then damage | confirmed |
| `004768` | per-pose frame data: body box, attack type, hit box, power, knockdown flag | confirmed |
| `009096` | damage: bars and points | confirmed |
| `00E236` | pad read: P1 held `FF0772` pressed `FF0773`, P2 `FF0778` / `FF0779` | confirmed |
| `000F5E` | grabbed/thrown setup: per-hero pose table at `000FB0`, a 4×3 table of offsets at `000FB4` (by hero id × the other actor) | likely |
| `000FE4` | death voice per hero id (4 bytes) | confirmed |
| `000FE8–00108A` | losing a life and respawning (numbers below) | confirmed |
| `001020/105E` | lives decrement (`subq #1,+8C`) | confirmed |
| `001A68` | picking up a pot: cap per hero | confirmed |
| `002236` | per-hero offset tables at `00227A` (heroes) and `002322` (type `18`) | likely |
| `003D7C` | per-hero setup table at `003DC0`, 6 bytes each (pointer + byte) | confirmed |
| `0050E0`, `001246`, `0050DE` | enemy "decide to attack" code (public "enemies don't fight back" codes patch here) | confirmed |
| `00166A`, `001692` | hit test and damage (public "hit from anywhere" / "one-hit kills" patch here) | confirmed |
| `001770–001774` | taking a hit (public invincibility codes patch here) | confirmed |
| `0066E8–0066EA`, `006926` | beast riding: mount check, beast idle/run-away timer | confirmed |
| `00186A` | thieves running when hit | confirmed |
| `00A46A` | start of stage 1: both players get 1 pot | confirmed |
| `001B88` | actor type dispatch table (`tools/types.py`) | confirmed |
| `001E4C` | enemy setup: kind, art, health by variant (`001F22`), score value | confirmed |
| `00AF46` | stage spawn list reader (`075264`, `tools/stages.py`) | confirmed |
| `00AD12` | screen locks and lock waves | confirmed |
| `001964` | pickups: pot +1, food +1 bar and refill | confirmed |
| `007C84` | spell power table `007CC6`, scene table `007CA6` | confirmed |
| `008FF2` | spell hits enemies (or both heroes for an enemy spell) | confirmed |
| `00A49A` | play a sound (queue) | confirmed |
| `00A66E` | continue: lives given on continue (3) | confirmed |
| `00C526` | credits at start (3) | confirmed |
| `00C5B6` | level select check on the options screen | confirmed |
| `00EDC8` | magic level up while holding the button (`addq #1`) | confirmed |

## First numbers (also in `numbers.json`)
- Pot cap: hero 0 holds up to **8**, hero 1 up to **5**, hero 2 up to **4** (code `001A68`). confirmed.
  Hero ids to roles: 0 = amazon, 1 = fighter, 2 = dwarf is **likely** (matches public "max magic" codes); confirm when reading hero select.
- Losing a life: death blink of 25 steps × 5 frames = **125 frames**; then lives − 1. confirmed.
- Respawn: health = Life option + 3; **120 frames** (2 s at 60 Hz) of invincibility. confirmed.
- Continue: **3** lives; start: **3** credits. confirmed.

## Tools (in `docs/research/tools/`)
- `m68k.py ROM START [N]`: small 68000 disassembler (common instructions).
- `anim.py ROM TABLE [N]`: dumps animation scripts. `frames.py ROM TABLE POSE…`: dumps per-pose boxes and power.
- `gg.py ROM CODE…`: decodes public Game Genie codes to ROM address and shows the original word, used to find routines fast.
The ROM is kept outside the repo (a scratch folder); run the tools with `python3 -I`.

## Public sources used
- Game Genie and Action Replay code lists: almarsguides.com, Golden Axe II pages (Game Genie, Action Replay).
- TCRF, Golden Axe II (Genesis): level select, Mega Play arcade timer (8 min per level).
