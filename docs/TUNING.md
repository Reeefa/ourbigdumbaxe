# Axe tuning

Where every number in `game/tuning.js` came from. Baseline = the original's spec (owner's rule 1),
taken from `docs/research/numbers.json` on 2026-12-02. When the owner tunes a number by feel, change
it in `tuning.js` and change its line here: "Owner, <date>, was <old>".

## hero

Movement: walking, running, jumping, the dash.

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| walkX | `1.25` | px/frame | Research: ROM 073004 | confirmed |
| walkDepth | `0.75` | px/frame | Research: ROM 073004 | confirmed |
| run | `{"amazon":4,"fighter":4,"dwarf":4.5}` | px/frame | Research: ROM 00133C row 0 | confirmed |
| runTapWindow | `20` | frames | Research: ROM 000678 | confirmed |
| jumpLaunch | `{"amazon":6,"fighter":6.5,"dwarf":6}` | px/frame | Research: ROM 00133C row 1 | confirmed |
| runJumpLaunch | `{"amazon":8.5,"fighter":8,"dwarf":8}` | px/frame | Research: ROM 00133C row 2 | confirmed |
| airSteer | `1.5` | px/frame | Research: ROM 00133C row 3 | confirmed |
| gravity | `0.25` | px/frame^2 | Research: ROM 001D04 | confirmed (same for jumps: likely) |
| maxFall | `6` | px/frame | Research: ROM 001D04 | confirmed |
| dashHop | `{"amazon":28,"fighter":10,"dwarf":10}` | px | Research: ROM 00133C row 4 | confirmed |
| dashFrames | `20` | frames | Research: ROM 000BCC | confirmed |
| dashBounce | `{"up":1.5,"backOfRun":0.25}` | px/frame | Research: ROM 000CB2 | confirmed |
| walkAnim | `{"poses":4,"frames":12}` | frames | Research: ROM 072FD0 | confirmed |
| runAnimFrames | `{"amazon":7,"fighter":8,"dwarf":4}` | frames per pose | Research: ROM 072F22 | confirmed |
| body | (see tuning.js) | [centre in front, centre up from the feet, half width, half height], standing | Research: frame tables 05689A/0573FA/057F32 | confirmed |

- `dashBounce`: Back speed = run speed x backOfRun.

## move

Attacks: ranges, the combo string, each move's frames, hit box and power.

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| rangeClose | `22` | px | Research: ROM 001282 | confirmed |
| rangeReach | `42` | px | Research: ROM 001282 | confirmed |
| grabDepth | `8` | px | Research: ROM 0008DE | confirmed |
| comboWindow | `60` | frames | Research: ROM 001258 | confirmed |
| comboHitsBeforeFinisher | `3` | hits | Research: ROM 000916 | confirmed |
| finisherIfTargetPointsBelow | `3` | points | Research: ROM 00090E | confirmed |
| chainFromStep | `4` | animation step (5th) | Research: ROM 00095A | confirmed |
| moves | (see tuning.js) | see heroes.md | Research: ROM scripts 072F46, frame data 05689A/0573FA/057F32 | confirmed |
| throwFlight | `{"x":3.25,"up":4}` | px/frame | Research: ROM 000EEE (a hero thrown by an enemy) | confirmed |
| active | (see tuning.js) | [first frame, frames] of each move's hitting pose, from frame 0 | Research: scripts 072F46 (maybe 1 frame later in the original) | confirmed |
| hitDepth | `8` | px, strict (gap under this) | Research: half-depth 4 each, overlap test 001A86 | confirmed |
| grabHitDepth | `12` | px, strict | Research: 001652, 0017B6 | confirmed |
| grabPhases | `[12,20,20]` | frames | Research: heroes.md grab hold 12 + 20 + 20 | confirmed |
| holdOffset | `16` | px | Fight: where a held enemy sits in front of the hero | guess |
| throwPower | `0` | points | Research: no landing damage for a thrown enemy | confirmed |
| jumpAttackMaxRise | `5` | px/frame | Research: ROM 0009B4, attack ignored while rising faster | confirmed |
| jumpAttackSteps | `{"windUp":2,"hit":4}` | frames | Research: heroes.md jump attacks (2-frame wind-up, hitting pose 4) | likely |
| dashAttackActive | `[0,20]` | [first frame, frames] | Research: the whole slide until it connects (000BB4/000BCC) | confirmed |
| back | (see tuning.js) | per hero: hits {frames [first, last], box, sendsBack}, launch/hop px/frame, frames | Research: heroes.md back attack, 000A38-000AF4, scripts 072E52 | confirmed |
| downStab | (see tuning.js) | range/depth px to a lying enemy, frames, active [first, frames], box, power; once per knockdown; lyingBody = the flat body of a lying actor | Owner's addition (2026-12-03), numbers by fight; lying body from research (half width about 20, half height 8) | owner's addition |
| thrown | (see tuning.js) | an enemy thrown by a hero: flight px/frame, knocks down others it touches (power 8, depth under 12), lies 30 | Research: numbers.json move.thrownBody | confirmed |

## magic

Pots and spells.

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| potCap | `{"amazon":8,"fighter":5,"dwarf":4}` | pots | Research: ROM 001A68 | confirmed |
| pickupPots | `1` | pots | Research: ROM 001A80 | confirmed |
| power | (see tuning.js) | points by pots spent | Research: ROM 007CC6 | confirmed |
| spendAllByDefault | `false` |  | Research: ROM 00ED0E, 000200 | confirmed |
| chooseFirstStep | `20` | frames | Research: ROM 00ED80 | confirmed |
| chooseNextStep | `10` | frames | Research: ROM 00EDB6 | confirmed |
| enemySpellPower | `8` | points to each hero | Research: ROM 009058 | confirmed |
| stage1StartPots | `1` | pots | Research: ROM 00A46A (stage 1 only) | confirmed |
| castTimeline | `{"freezeAt":0,"start":1,"dim":17,"pause":10,"restore":1,"brighten":15,"end":3}` | frames | Research: spell driver 007C02 | confirmed |
| effectsWait | `60` | frames a spell's effects take to clear where research says "effects" | Fight: research says likely under a second or two | guess (asked research) |
| sceneDamageAt | (see tuning.js) | frames from the scene start to the damage, per hero and level | Research: magic.md scene table; amazon 5 = effects + 230 and fighter 5 = effects + 31 use effectsWait | confirmed (two with effectsWait) |
| sceneAfterDamage | (see tuning.js) | frames from the damage to the scene's end | Research: magic.md; "effects" = effectsWait | likely |
| throwerPots | `2` | pots the thrower carries (as `carry.items`), one dropped per knockdown | Research: stages.md 0020CC, 005B04 | confirmed |
| pickupDrift | `0.5` | px/frame | Research: stages.md pickups | confirmed |
| pickupBody | `[0,8,8,8]` | [centre in front, centre up, half w, half h] | Fight | guess |

- `spendAllByDefault`: Default is hold to choose the level; an option spends all pots.
- `targets`: Spells hit every enemy in play, never the other player.

## mount

The three beasts and riding them.

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| health | `{"bars":3,"points":6}` | bars + points (8 per bar) | Research: ROM 0021A0, 00251A | confirmed |
| power | `8` | points | Research: ROM frame data 0597A2, 05B24A | confirmed |
| tailBeast | `{"frames":19,"hitBox":[-32,32,24,26],"turnsFirst":true}` | frames, box behind = negative centre | Research: ROM 00681A | confirmed |
| breathBeast | `{"frames":33,"reach":[76,92,108],"halfHeight":10}` | frames, px | Research: ROM 006824 | confirmed |
| sweepBeast | `{"frames":26,"hitBox":[-52,4,24,12],"bothSides":true}` | frames, px | Research: ROM 006846 | confirmed |
| mountFrames | `20` | frames | Research: ROM 0010B8 | confirmed |
| mountNeedsSameHeight | `true` |  | Research: ROM 001504 | confirmed |
| riderHitDamage | `0` | points (rider knocked off instead) | Research: ROM 00186A | confirmed |
| idleWait | `300` | frames | Research: ROM 00692C | confirmed |
| leaveAfterKnockoffs | `3` | knock-offs | Research: ROM 0066E2 | confirmed |
| runAwaySpeed | `4` | px/frame | Research: ROM 006708 | confirmed |
| riddenJumpLaunch | `3.5` | px/frame | Research: ROM 0068A0 | confirmed |
| body | (see tuning.js) | beast body boxes | Research: frame tables 0597A2, 05B24A | confirmed |
| enemyClaim | (see tuning.js) | which enemy goes for a free beast, and how fast | Research: 00965C-00974A | confirmed |
| enemyRider | `{"near":48,"attackUnder":80,"far":115,"lineUp":8,"walk":[1,1]}` | px, px/frame | Research: mounts.md enemy riders (also in enemy.spacing.riding) | confirmed |
| attackHits | (see tuning.js) | per beast: [first frame, frames(, breath reach step)] the hit is out; tail 6-10; breath out 0-24, reach 76/92/108 by frame; sweep 2-3, 9-10, then 15-16, 22-23 on the other side | Research: mounts.md "Beast hit frames", scripts 00681A, 006824, 006846 | confirmed |
| sweepTurnAt | `13` | frame the sweep beast turns between its two halves | Research: mounts.md "Beast hit frames" | confirmed |

## enemy

Enemy kinds, health by variant, ranges.

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| kinds | (see tuning.js) | bars by variant (8 points each); body [centre in front, centre up, half width, half height] | Research: ROM 001F22, 001F8E, 001EEE; bodies from frame tables 058990... | confirmed |
| easierSettingBars | `-1` | bars (min 1) | Research: ROM 001EBC | confirmed |
| attackersPerHero | `2` | enemies | Research: planner 0092C0 | confirmed |
| spacing | (see tuning.js) | px per kind: near, attackUnder, far (by variant), lineUp (strict) | Research: tables 07EFA8, 0063A6-00648C | confirmed |
| walkSpeeds | (see tuning.js) | px/frame [sideways, depth] by variant | Research: table 07EED0 | confirmed |
| movement | (see tuning.js) | stopping, wrong side, waiting crowd, backing away | Research: 0060F0-006496 | confirmed |
| hitsByVariant | (see tuning.js) | per kind and animation, per colour variant: total frames, hits [start, frames, power, type] | Research: scripts 07EE64 (2026-12-03) | confirmed |
| moveAnims | (see tuning.js) | which animation each move name plays | Research: enemies.md attack table (anim numbers) | confirmed |
| charge | (see tuning.js) | soldiers' charge: run 5 px/frame (no hit), leap 88 px short of the hero (up 3.75), close-hit pose until landing | Research: 005592-00566C | confirmed |
| attackTimings | (see tuning.js) | variant 0 hits [start, frames], total by variant (hitsByVariant is what the game uses) | Research: script table 07EE64 | confirmed |
| attackBoxes | (see tuning.js) | [centre in front, centre up, half w, half h], power, type | Research: enemy frame tables | confirmed |
| moveBoxes | (see tuning.js) | which attackBoxes each move's hits use, in order | Research: same order of poses; the close hit is the charge's leap | confirmed |
| giantHoldOffset | `24` | px: where a hero held by the giant hangs in front of it | Fight | guess |
| pauseAfterFlinch | `20` | frames | Research: enemies.md getting hit | confirmed |
| farFramesBeforeDash | `12` | frames lined up and far before a dash | Research: enemies.md spacing | confirmed |
| throwerRanges | `{"throw":[80,159],"doubleSwipe":[44,53],"quickSwipeUnder":44}` | px | Research: enemies.md thrower | confirmed |
| shot | (see tuning.js) | the thrower's weapon: 3 px/frame straight, knockdown; release frame by variant | Research: bosses.md actor 20 (power 0 likely); height, box and range by fight | likely |
| lineUpDepth | `4` | px | Research: ROM 00614E | confirmed |
| dashSpeed | `5` | px/frame | Research: ROM 0055B0 | confirmed |
| dashOvershoot | `88` | px | Research: ROM 005592 | confirmed |
| giantAttackRange | `72` | px | Research: ROM 00537C | confirmed |
| giantGrabRange | `34` | px | Research: ROM 005384 | confirmed |
| throwerThrowRange | `[80,159]` | px | Research: ROM 0053BC | confirmed |
| hulkRanges | `{"swing":50,"longSwing":100}` | px | Research: ROM 005414 | confirmed |
| knightLeapRange | `[118,149]` | px | Research: ROM 0054D8 | confirmed |
| moveBoxes (tall soldier, hulk, knight) | which attack box each hit uses | box index | Research: enemies.md boxes and attack table (reach and power matched); knight's triple cut uses its two cut boxes, 4-2-4 | likely |
| moveTurns | `{"tallSoldier":{"doubleBackHit":[1]}}` | hit number | Research: "spin, two back hits" hits both sides; turning before the second hit is ours | guess |
| tallSpin | `{"behindUnder":56,"bothSidesUnder":58}` | px | Research: enemies.md attack table | confirmed |
| knight | see "Knight, corrected" below | | Research | confirmed |
| braces | `["hulk","overlord"]` | kinds that back away from a running or dash-attacking hero | Research: 0062D8 | confirmed |
| nearEdge | `32` | px from the screen edge where lineUpAtEdge applies, and where getting up counts as "at the screen edge" for edgeGuardFrames | Guess: research has "near the screen edge", not how near | guess |
| edgeGuardFrames | `40` | frames more an enemy can't be hit after getting up at the screen edge | Research: enemies.md "Getting hit", ROM 005C30-005C5A | confirmed |
| keepOnScreen | `8` | px inside the screen's edges an enemy stays within while it fights; a hero backed against an edge is attacked from the side with room | Ours: so no lock can stall (stage 2, lock 2: hero and soldier pinned together at the right edge) | ours |
| overlordCastEvery | `180` | frames | Research: ROM 005450 | confirmed |
| scoreStageMultiplier | `[1,1,2,2,3,3,3,3]` | by stage 1-7 | Research: ROM 001EF8 | confirmed |
| flinchFrames | `15` | frames (hittable again when it ends) | Research: 005B76 | confirmed |
| knockdownFlight | `{"x":3.5,"up":4,"smallFighterX":1}` | px/frame | Research: 005B26-005C60 | confirmed |
| lieFrames | `60` | frames | Research: 005B26-005C60 | confirmed |
| getUpFrames | `20` | frames (crouch; can't be hit) | Research: 005B26-005C60 | confirmed |

## stage

Stage pacing: spawns, pickups, thieves. Layouts and lock positions are our own (rule 2).

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| spawnWhenCameraPlus | `320` | px (camera left edge + 320 reaches trigger) | Research: ROM 00AF62 | confirmed |
| maxRegularEnemies | `4` | actors | Research: ROM 00B238 | confirmed |
| bossSlots | `2` | actors | Research: ROM 00B2BE | confirmed |
| stageEndDelay | `60` | frames | Research: ROM 00ADD6 | confirmed |
| thiefSpeeds | `[1.25,1.375,1.5]` | px/frame | Research: ROM 003844, 0038C4, 0038AA | confirmed |
| sleepingThiefWait | `600` | frames | Research: ROM 0038F6 | confirmed |
| foodHeal | `{"bars":1,"refillBar":true}` |  | Research: ROM 001A4E | confirmed |
| pickupPopUp | `7` | px/frame | Research: ROM 002842 | confirmed |
| screenWidth | `320` | px | Research: stages.md (the screen is 320 wide) | confirmed |
| goMarkerFrames | `55` | frames after a lock clears before scrolling resumes | Research: stages.md | likely |
| scrollFrom | `160` | px from the screen's left edge the heroes' midpoint (leftmost and rightmost hero) must pass for the screen to scroll | Research: modes.md "Screen locks and the camera", ROM 00D6A6-00D942 | confirmed |
| scrollGapUnder | `224` | px: with two or more heroes the screen scrolls only while the leftmost and rightmost are under this far apart | Research: modes.md (three players: ours, leftmost and rightmost) | confirmed |
| scrollSpeed | `1` | px/frame the screen scrolls, forward only | Research: modes.md | confirmed |
| riddenBeastScreen | `[48, 272]` | px from the screen's left edge a hero's ridden beast is held between | Research: modes.md (ROM 004BE0-004C46) | confirmed |
| spawnOffscreen | `40` | px outside the screen edge where a wave enemy appears | Fight: our own layouts (rule 2) | guess |

- `lockPositions`: The original's lock positions are reference only: our stages have our own layout (rule 2).

## score

Rules of the run: lives, health, continues, scoring, difficulty.

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| deathBlinkFrames | `125` | frames | Research: ROM 001010 (25 steps x 5 frames) | confirmed |
| respawnHealthBonus | `3` | bar units | Research: ROM 001038 | confirmed |
| respawnInvincibleFrames | `120` | frames | Research: ROM 00106C | confirmed |
| livesOnContinue | `3` | lives | Research: ROM 00A66E | confirmed |
| startCredits | `3` | credits | Research: ROM 00C526 | confirmed |
| healthPointsPerBar | `{"hero":16,"enemy":8}` | points | Research: ROM 009096 | confirmed |
| knockdownFlight | `{"x":2,"up":4}` | px/frame (heroes) | Research: ROM 000D1A | confirmed |
| flinchFrames | `12` | frames (heroes) | Research: ROM 072EC6 | confirmed |
| startLives | `3` | lives | Research: ROM 00036A | confirmed |
| lifeOption | `{"choices":[3,4,5],"default":3}` | bars per life (default 3) | Research: ROM 00D488, 000200 | confirmed |
| difficulty | `{"levels":["easy","normal","hard"],"default":"normal"}` | default normal | Research: ROM 00D474, 000200 | confirmed |
| continues | `3` | continues (4 credits) | Research: ROM 00C526 + public guide | confirmed |
| magicFinishMultiplier | `3` |  | Research: ROM 00656E, 005BFA | confirmed |
| strength | `{"perKill":10,"barBonus":{"3":200,"4":100,"5":0}}` |  | Research: ROM 00ABDE | confirmed |

| lieFrames | `30` | frames (heroes; with no health left the hero dies after it) | Research: 000D90-000E14 | confirmed |
| getUpFrames | `20` | frames (heroes) | Research: 000D90-000E14 | confirmed |
| guardAfterGetUp | `20` | frames a hero can't be hit after getting up | Research: +4D | confirmed |
| hittableAgainAfterFlinch | `10` | frames into a hero's flinch | Research: 000D5E | confirmed |
| knockdownFlightStage7 | `3` | px/frame | Research: heroes.md, sideways knockdown speed in stage 7 | confirmed |

- `respawnHealthBonus`: Respawn health = the life option's bars + this.
- `magicFinishMultiplier`: Score for a beaten enemy = kind value x stage multiplier (enemy.scoreStageMultiplier) x this if magic finished it.
- `strength`: End rating = kills x perKill / max(deaths, 1) + barBonus for the life option.

## mode

Two players and the duel.

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| friendlyFire | `false` |  | Research: ROM 001582 callers | confirmed |
| duelRounds | `15` | rounds | Research: ROM 00A3CC | confirmed |
| duelEnemyBars | `[2,2,4,2,3,2,4,7,5,5,3,5,7,5,8]` | bars (8 points) by round | Research: ROM 00E63C | confirmed |
| duelHeroBars | `10` | bars (16 points), carried over between rounds | Research: ROM 00A128 | confirmed |

## boss

Boss line-ups are our own (rule 2). Strength curve to match: docs/research/bosses.md.

(none yet)

## ui

Owned by ui.

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| stickDeadZone | `0.5` | share of a full stick push | Our own: the original has a digital pad; a stick counts as that way past half | ours |
| continueSeconds | `10` | seconds | Guess: research found the countdown counter (RAM FF1FC5), not its start | guess |
| gradeAt | `[1000,900,800,700,600,500,400]` | strength ×10 | Research: ROM 00AB60 | confirmed |
| gradeNames | `["SA","S","A","B","C","D","E","F"]` | | Top and bottom from research (public guide); the six between are stand-ins for the owner to name | stand-in |
| scenes | `{ goBlink: 16, titleIn: 20, titleHold: 90, titleOut: 30, tallyDelay: 30, tallyFrames: 60, tallyHold: 90, campHintFrames: 240, campEndFrames: 150, duelIntro: 180, roundWon: 120, duelResults: 300 }` | frames | duelIntro and duelResults from research (modes.md "Duel, in full"); the rest our feel (not researched) | ours |

## camp (fight)

The rest between stages 1-4, when thieves come for the sacks. Research: stages.md "Thieves in full".

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| after | pots, meat, bread per thief, by stage finished | items | Research: ROM 07EDF4 | confirmed |
| maxFrames | `1500` | frames (the camp ends then even with thieves left) | Research: ROM 00B7B4 | confirmed |
| hop | speeds `[1.25,1.5,1.75,2]` (first thief 2), up 3, rests `[14,20,26,30]` (first 10) | px/frame, frames | Research: ROM 007196-00722C | confirmed |
| becomeThiefWait | `20` | frames after the fight starts or it passes the middle | Research: stages.md | confirmed |
| runToPots | `2.5` | px/frame, to each sleeping hero who holds pots (left first) | Research: ROM 006F42-006F9A | confirmed |
| wander | sideways 1.25-1.5, depth 0.75-1, 30-80 frames | px/frame, frames | Research: ROM 006FA6-00717E | confirmed |
| standFrames | `[30,80]` | frames standing between wanders | Research: ROM 006FA6-00717E | confirmed |
| leaveSpeed | `2.5` | px/frame, running off left once empty | Research: ROM 006F22 | confirmed |
| entryGap | `60` | frames between one thief hopping in and the next | Guess: research has the hop, not the gap | guess |
| enterX | `-24` | px (just off the left edge) | Guess | guess |
| depth | `72` | px of floor at the camp | Ours: our own camp layout (rule 2) | ours |
| sleepSpots | `[[64,40],[256,40],[160,60]]` | x, depth per player | Ours: player 1 on the left and 2 on the right as in research; 3 between | ours |

Also guesses, in the code: heroes sleep until their player presses any button, and the camp's fight starts when the first one wakes; every hit knocks a thief down (research: likely); thieves can't be grabbed; beating up thieves scores nothing.
| scenes.ending | `{ burst: 180, glow: 120, rise: 180, hush: 60, fade: 21, text: 800, party: 501, creditPage: 420 }` | frames | Research modes.md "Ending" (steps 2-9); creditPage is ours within research's "about 7-10 s, likely" | confirmed / likely |
| scenes.easyEnd | `{ fade: 21, letter: 4, text: 800 }` | frames | Research modes.md "Easy setting": fade about 21, a letter every 4 frames over 800, fade out | confirmed |

## overlord (fight)

The final boss's summons and spell. Research: bosses.md "The Overlord, corrected", magic.md "Enemy magic".

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| summonEvery | `180` | frames; with a slot free it summons, else casts | Research: ROM 005450 | confirmed |
| orbHold | `35` | frames the orb is held up before the lob or the cast | Research: ROM 00598A | confirmed |
| throwPose | `20` | frames of the throw pose after the lob | Research: bosses.md | confirmed |
| orb | x 3, up 3, gravity 0.25, from 112 up, 24 in front | px/frame, px | Research: ROM 007B92, 007BE0 | confirmed |
| knightVariant | `2` | colour variant of the knight the orb becomes | Guess: research has the knight, not its variant | guess |
| castAfterLinedUpFar | `25` | frames lined up 100+ px away inside the screen | Research: ROM 00542C-0054D0 | confirmed |
| castMinDistance | `100` | px | Research: bosses.md | confirmed |
| castOnScreen | `[16,304]` | px from the screen's left edge | Research: bosses.md | confirmed |
| closeUnder | `100` | px: the sweep | Research: bosses.md | confirmed |
| spell | damage 60 frames into the scene, 60 after | frames | Guess: the heroes' timeline (magic.md) with a scene of our own; heroes are knocked down when play resumes (ours) | guess |
| entrance.to | `232` | screen px | Ours: where the overlord walks out to at the start of the last fight (the original's scripted entrances walk in to a set x) | ours |
| entrance.hold | `90` | frames | Ours: it stands still this long before it acts; nobody can hit it until then (original: still until the final-stage sequence lets it act) | ours |
| fallGravity | `0.5` | × gravity | Original: when its last bar goes it falls slowly (half gravity), then the ending | confirmed |

Also: the sweep's script is in enemy.hitsByVariant.overlord (19 frames, hit 8-12, 8 power, knockdown; research 07F814, confirmed). The giant now charges like the soldiers, in its stomp pose (research: "Soldiers' charge, corrected").

## stage start (fight, in the stage group)

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| walkInUntil | `64` | px into the screen: the game holds "right" for the heroes until one is this far in | Research: ROM 0098AA-009904 | confirmed |
| walkInLocked | `10` | frames the controls stay locked after that | Research: same | confirmed |
| startSpots | `[[24,30],[8,50],[16,64]]` | x, depth per player at a stage start | Ours: original spots are its own map's | ours |
| portal.openFrames | `32` | frames the portal takes to open before anyone comes through or the heroes walk to it | Ours: art's gate `open` (32 ticks) | ours |
| portal.closeFrames | `24` | frames it takes to close (the stage ends when it's shut) | Ours: art's gate `close` (24 ticks) | ours |
| portal.stepGap | `14` | frames between heroes stepping out at a stage start | Ours | ours |
| portal.clear | `16` | px each hero walks out of the portal before waiting for the others (then the usual walk-in) | Ours | ours |
| portal.start | `[40,28]` | x, depth of the portal at a stage start (a stage's own `portal.start` wins) | Ours | ours |
| portal.endInset | `64` | px before the stage's end where the next portal opens | Ours: inside the screen, clear of the ridden-beast edge | ours |
| portal.endZ | `28` | depth of the next portal (towards the back, like a doorway) | Ours | ours |
| portal.reach, reachZ | `3`, `2` | px: this close and a hero steps in | Ours | ours |
| portal.timeout | `360` | frames the game walks the heroes; anyone not in by then (stuck on a ledge) is taken in | Ours | ours |

Knight (enemy.knight), corrected by research 65c65a2: under 55 every other attack is the low thrust, the rest drawn from 8 (double cut 4, triple cut 2, hop 2); hop: crouch 10, up 4, falling cut [20,20,20,24] 4 knockdown; leap: runs 56 px past the hero (leapRunsPast), jumps up 7.5 at a quarter of its run speed, diving strike 12 while falling (confirmed, ROM 0054D2-005558, 005848-0058F2). Turning back toward the hero before the jump is ours (likely: the dive only reaches the hero that way).
| scenes.map | `{ letter: 4, hold: 180, delay: 10, walk: 90 }` | frames | letter, hold and delay from research (modes.md "Between stages"); the marker's walk is ours (the original pans the map instead) | confirmed / ours |

## duel (fight, in the mode group)

Research: modes.md "Duel, in full", numbers.json mode.duel, mode.duelLineups, mode.duelArena.

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| duel | lives 1, pots 0, continues 0, bars left added to points after round 15 | | Research: ROM 00A0A2-00A3F8 | confirmed |
| duelLineups | 15 rounds of kinds (and beasts); colour variant by round 0, 1, 0, 1, 2, 0, 3, 0, 1, 0, 4, 2, 2, 2, 2 (same for every enemy in the round) | | Research: ROM 0752B0 groups 0x15-0x23; variants numbers.json mode.duelVariants | confirmed; "tail/breath beast" read as our breath beast, "sweep beast" as our tail beast (likely) |
| duelArena | 320 wide, floor 72 deep, start x 96 and 224 at depth 36, enemies enter 24 px off the sides at depths 30/50/16 | px | Ours: the original's arena is 128 px deep with starts 96 px from each side; we keep the stages' floor depth for the art | ours |


## stage.local (fight)

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| local | `{"lieFrames":600,"fadeFrames":60}` | frames | Owner, 2026-12-06: a beaten local (or one knocked into a pit or water) lies still for 10 seconds, then fades out; the fade's 1 second is art's suggestion | owner's |

## terrain (fight)

High ground, steps, drop edges, pits and water (research: terrain.md "Measured from the ROM", numbers.json
"terrain"). Terrain pieces themselves are data in `game/data/stages.js`, not tuning. Raised floors use the
original's heights only: +32, +48, +64, +96 (sunken floors -32), one height per area.

| Key | Value | Unit | From | Confidence |
| --- | --- | --- | --- | --- |
| stepUp | `0` | px | Original: no walk-up steps; every raised area is ringed with walls, so you always jump up | confirmed |
| pitFrames | `30` | frames | Original: plain gravity (0.25, cap 6) until the feet are 52 px below the screen, about 25-35 frames | likely |
| pitHidden | `60` | frames | Original: a hero who fell out is hidden 60 frames, then loses a life | confirmed |
| comeBackX | `152` | screen px | Original: comes back standing at screen x 152, in the middle of the floor there (8 px left at a time while there's none) | likely |
| enemyJump | `{"up":6,"sideways":2,"wait":40,"reach":72,"landShort":20}` | px/frame, frames, px | Ours: a chaser within `reach` of a hero up on high ground jumps up at it, aiming to land `landShort` px short of it, then waits `wait` frames before another try | guess |

- Drops off an edge use the hero's `gravity` and `maxFall` and do no harm (original: landing only sets the height).
- Nobody walks into a pit or the water: its edge stops every walker, hero, enemy or beast (original: no per-type flag). Only bodies in the air go in: knocked, thrown, jumping, dashing.
- Grounded fighters on different floors can't hit each other; enemies don't swing at a hero out of reach, and don't step down off a level their hero is on (knockback still sends them off).
- Enemies who fall out are gone at once, no body; the hero who sent them in gets the points. Locals are never killed (owner's rule): back on the edge, lying still.
- Locals never sink: knocked into a pit or water, they're put back on its edge and lie still like a beaten local (stage.local).
- A player who falls out: hidden `pitHidden` frames, a life lost, back standing at screen x `comeBackX` mid-floor with full health and `score.respawnInvincibleFrames` (120) safe.
