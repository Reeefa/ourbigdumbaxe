# Sound list

**Owner, 2026-12-03:** real sound waits until we're back on the PC (its big library and local sound and
music generation). Until then `game/sound.js` plays stand-ins made in the browser, one per id below.
The picks below are a first shortlist from the shared `_audio-library` to start from on the PC.

Every sound the game plays, by mood, with the pick from `_audio-library` (on the PC and Drive; checked
against its `INDEX.md`, all 498 lines, 2026-12-04). Copy, never move or rename library files (house rule).
Our copies go in `game/sound/` under the **id** below, trimmed and levelled (about −14 LUFS, peaks under
−1 dBFS, .ogg plus .mp3), one line each in `game/sound/SOURCES.md` saying which library file it came from.
`game/sound.js` plays them by id; a missing file is just silent.

Paths are `_audio-library\<folder>\<file>`. "Trim" means the library file is a long take: cut one clean hit.
Picks lean on recorded sounds (Kenney impacts, Freesound) for a meaty brawler; the `8bit` folder (our own,
from Pono) is the backup where it fits a 16-bit feel. All CC0.

Ids marked **gap** have nothing close in the library: listed at the bottom as a request.

## Menus and screens: short, clean, a little woody
| id | when | pick | backup | notes |
|---|---|---|---|---|
| `move` | highlight moves | `ui\touch_tap__2038.ogg` | `8bit\cursor_tick__pono.ogg` | quiet |
| `pick` | attack or start picks | `fantasy\impact_wood_heavy_000__kenney.ogg` | `8bit\menu_select__pono.ogg` | a hollow knock, like a table hit with an axe handle |
| `back` | jump or Escape goes back | `ui\swoosh_short__fs563879.ogg` | `ui\whoosh_b__1801.ogg` | |
| `ready` | a player locks in a hero | `fantasy\draw_knife2__kenney.ogg` | `fantasy\metal_latch__kenney.ogg` | blade drawn |
| `start` | the game starts | `war\war_horn__fs175946.ogg` | `war\viking_horn__fs704440.ogg` | trim to about 1.5 s |
| `pause` | pause on or off | `8bit\pause__pono.ogg` | `ui\mouse_click__1735.ogg` | |
| `nope` | can't do that (taken hero, no pots) | `ui\buzzer_error__1682.ogg` | `8bit\nothing_happens__pono.ogg` | soften: −6 dB |

## Swinging and hitting: heavy, close, a bit comic
The original has one swing sound for slash and jab, and its own for the finisher, the heavy swing and the
jump attack (research, heroes.md).
| id | when | pick | backup | notes |
|---|---|---|---|---|
| `swing` | slash or jab (any hero) | `fantasy\sword_swing_a__fs840716.ogg` | `fantasy\staff_whoosh__fs422513.ogg` | alternate with `swing2` |
| `swing2` | every other swing | `fantasy\sword_swing_b__fs840717.ogg` | `8bit\sword_slash_2__pono.ogg` | |
| `finisher` | the knock-down hit of a combo | `fantasy\impact_punch_heavy_000__kenney.ogg` | `fantasy\impact_punch_heavy_002__kenney.ogg` | layer under `swing` |
| `heavy` | heavy swing (nobody close) | `fantasy\chop__kenney.ogg` | `fantasy\impact_wood_heavy_001__kenney.ogg` | axe into wood |
| `jumpatk` | jump attack and running-jump thrust | `fantasy\staff_whoosh__fs422513.ogg` | `8bit\dash__pono.ogg` | |
| `hit` | a hit lands on flesh (locals, aliens, heroes) | `fantasy\impact_punch_medium_000__kenney.ogg` | `fantasy\impact_punch_medium_001__kenney.ogg`, `_002` | pick one of three at random |
| `hitmetal` | a hit lands on an animatronic | `fantasy\impact_metal_light_000__kenney.ogg` | `_001`, `_002` | random of three; the robots should clank |
| `hitbig` | a hit lands on a giant, hulk or boss | `fantasy\impact_plate_heavy_001__kenney.ogg` | `fantasy\stone_impact_heavy__fs513694.ogg` | |
| `grab` | a hero grabs an enemy | `fantasy\impact_soft_medium_001__kenney.ogg` | `8bit\hook_grab__pono.ogg` | |
| `throw` | the throw | `ui\whoosh_a__1796.ogg` | `8bit\throw__pono.ogg` | |
| `thud` | anyone lands on the ground after a knock-down (the original plays one on landing) | `fantasy\impact_soft_heavy_000__kenney.ogg` | `fantasy\impact_soft_heavy_002__kenney.ogg` | |
| `clatter` | an animatronic lands | `fantasy\chains_falling__fs789266.ogg` | `horror\heavy_chain__0359.ogg` | trim to 0.6 s |

## Moving
| id | when | pick | backup | notes |
|---|---|---|---|---|
| `jump` | take-off | `fantasy\staff_whoosh__fs422513.ogg` | `8bit\ledge_hop__pono.ogg` | −6 dB, it's frequent |
| `land` | landing from a jump | `nature\footstep_grass_001__kenney.ogg` | `nature\footstep_grass_003__kenney.ogg` | |
| `dash` | run starts (double tap) | `8bit\dash__pono.ogg` | `ui\swoosh_short__fs563879.ogg` | |

## Voices
Dropped 2026-12-06 (owner): `dazed` and `friendly`; locals flash away now and never turn friendly.
| id | when | pick | backup | notes |
|---|---|---|---|---|
| `ouch` | a hero is hit hard or knocked down | `fantasy\male_pain_grunt_a__fs464486.ogg` | `fantasy\male_pain_grunt_b__fs547209.ogg` | all three heroes are men |
| `herodown` | a hero loses a life | `fantasy\male_death_groan__fs345456.ogg` | | keep it light, not grim |
| `local` | a local is knocked down | `fantasy\male_pain_grunt_b__fs547209.ogg` | `fantasy\female_pain_grunt_b__fs796094.ogg` | pitch up or down a little per local |
| `alien` | an alien attacks or is hit | `fantasy\snarl_a__fs471145.ogg` | `fantasy\snarl_b__fs471208.ogg`, `fantasy\growl_short__fs389638.ogg` | random |
| `alienbite` | an alien's bite attack | `fantasy\monster_bite__fs467701.ogg` | `fantasy\bite_bone_crunch__fs445987.ogg` | |
| `robot` | an animatronic starts an attack | **gap** | `fantasy\electric_crackle__fs853286.ogg` + `fantasy\metal_click__kenney.ogg` | see requests |
| `localgone` | a beaten local flashes away (owner: the flash-away sound is a dying cry, as in the old brawlers) | `fantasy\male_death_groan__fs345456.ogg` | `fantasy\female_pain_grunt_a__fs464675.ogg` slowed and pitched down | a big, comic arcade death cry, not grim; pitch up or down a little per local; men's and women's voices by the local's picture (request 4) |
| `robotdown` | an animatronic is beaten | `fantasy\electric_zap__fs136542.ogg` | `8bit\poof__pono.ogg` | sparks and a fizzle |

## The portal (owner's story: the heroes and the robots come through it)
Every stage: out of one at the start, into the next after the final fight (fight's portal moment).
| id | when | pick | backup | notes |
|---|---|---|---|---|
| `portalopen` | a portal opens (every stage start, and after the final fight) | `fantasy\teleport_whoosh__fs375972.ogg` | `8bit\warp_dark__pono.ogg` | layered low under `ui\whoosh_a__1796.ogg`; a rising whoosh, a hum as it settles |
| `portalhum` | while it's open (a low hum, every half second) | `fantasy\icy_magic_cast__fs691005.ogg` tail, looped low | `8bit\warp_dark__pono.ogg` tail | real one should be a seamless loop |
| `portalclose` | it closes behind them | `fantasy\teleport_whoosh__fs375972.ogg` reversed | `8bit\warp_back__pono.ogg` | a short suck and a soft thump |
| `portalstep` | each hero steps out of it, or into it | `fantasy\teleport_pop__fs361686.ogg` | `8bit\warp_back__pono.ogg` | short and bright; once per hero |

## Falling: pits, drops and water (owner, 2026-12-06)
Anyone who goes into a pit or off a long drop is gone (heroes lose a life). Locals flash away there too;
the fall sound plays instead of `localgone`, so nobody gets two.
| id | when | pick | backup | notes |
|---|---|---|---|---|
| `fallpit` | anyone falls into a pit or off a kill drop (the trenches, the overpass, the viaduct platform) | **gap** (request 5) | `8bit\pit_fall__pono.ogg` | a cry fading away as they drop out of sight, with a far-off thump at the end; robots get a falling servo whine instead |
| `splash` | anyone falls in the water (Eatonville's lake) | `nature\water_splash__fs398039.ogg` | `8bit\water_splash__pono.ogg` | trim to 0.8 s; a short cry just before it for people |

## The seven places: background touches (stand-in picks, optional)
Not needed for play; for when the real sound goes in on the PC, quiet under the music between fights.
| place | what you might hear | picks |
|---|---|---|
| Paradise Valley, Detroit | the people-mover going over, traffic on the avenues, a jazz club's door | `city\street__2722.ogg`, `city\car_engine__0291.ogg`, `city\bar_atmosphere__0480.ogg` (all trimmed, low) |
| Eatonville, Florida | cicadas and birds in the oaks, a church bell, frogs at the lake, the interstate's hum | `nature\night_insects__0425.ogg`, `nature\forest_day_birds__fs788118.ogg`, `horror\church_bell_single__0830.ogg` (trim one strike), `nature\bullfrog_croak__fs558488.ogg` |
| Harlem, New York | the elevated train overhead, sirens far off, a busy sidewalk | `trains\train_horn_a__0277.ogg`, `city\siren_passage__2029.ogg`, `crowd\outdoor_market__2728.ogg` (all trimmed, low) |
| Prince George's County, Maryland | water lapping at the harbour, the wheel's gears, a train pulling into the open-air platform, gulls | `harbour\pier_water_lap__fs438839.ogg`, `trains\train_horn_b__2847.ogg`, `crowd\outdoor_market__2728.ogg` (all trimmed, low) |
| Randallstown, Baltimore | buses and traffic on the commercial road, a ball game far off in the park, birds and water at the reservoir | `city\street__2722.ogg`, `crowd\applause_40__3523.ogg` (far, very low), `nature\forest_day_birds__fs788118.ogg` |
| Olympia Fields, Chicago | the commuter train's horn on the embankment, sprinklers on big lawns, birds in the forest preserve, a creek | `trains\train_horn_a__0277.ogg`, `nature\forest_birds_breeze__fs699134.ogg` |
| Barrett, Houston | a hot, still evening by the bayou: cicadas and crickets, frogs, a far-off freight train | `nature\night_insects__0425.ogg`, `nature\bullfrog_croak__fs558488.ogg`, `fantasy\crickets_night_forest__fs453862.ogg` |
The run's `go` bell can follow the place later (a people-mover chime, a church bell, a subway chime).

## Magic: builds, then a big hit on every enemy
Each hero's spells are their own (art draws the scenes); three sizes cover all the levels.
| id | when | pick | backup | notes |
|---|---|---|---|---|
| `charge` | holding magic: each new level chosen | `fantasy\rising_activate__fs582681.ogg` | `fantasy\spell_buff_high__fs420676.ogg` | pitch up one step per level |
| `cast` | the spell starts | `fantasy\magic_spell_cast__fs442774.ogg` | `fantasy\spell_buff_deep__fs420677.ogg` | |
| `spellsmall` | levels 1–2 land | `fantasy\magical_hit__fs430769.ogg` | `8bit\fire_spell__pono.ogg` | |
| `spellmid` | levels 3–5 land | `fantasy\fireball_explosion__fs431174.ogg` | `8bit\ground_quake_spell__pono.ogg` | |
| `spellbig` | levels 6–8 land (only Joe gets there) | `war\explosion_far__1023.ogg` | `8bit\bomb_explosion__pono.ogg` | layer `fantasy\choir_short__fs444491.ogg` on top |
| `enemyspell` | the enemy caster's spell hits both heroes | `fantasy\necromancy_spell__fs740776.ogg` | `fantasy\energy_drain__fs742835.ogg` | trim to 2 s |

## Pickups and thieves
| id | when | pick | backup | notes |
|---|---|---|---|---|
| `thief` | a thief runs on | `fantasy\rummage_wooden__fs271379.ogg` | `tabletop\snatch_quick__fs444432.ogg` | trim to 1 s |
| `thiefhit` | a thief is kicked and drops something | `tabletop\money_bag__fs485776.ogg` | `8bit\pot_break__pono.ogg` | |
| `pot` | a hero picks up a magic pot | `fantasy\item_pickup_chime__fs735168.ogg` | `8bit\coin_pickup__pono.ogg` | |
| `food` | a hero picks up food | `fantasy\heal_spell__fs562292.ogg` | `8bit\heart_refill__pono.ogg` | |

## Beasts
| id | when | pick | backup | notes |
|---|---|---|---|---|
| `mount` | a hero or enemy climbs on | `fantasy\impact_soft_heavy_002__kenney.ogg` | | |
| `beastcry` | a beast is hit or loses its rider | `fantasy\snarl_b__fs471208.ogg` | `west\horse_neigh_b__0284.ogg` | until the beasts are drawn |
| `whip` | tail whip, and the sweep | `fantasy\rope_snatch__fs802697.ogg` | `fantasy\wire_twang_snap__fs138098.ogg` | trim |
| `breath` | breath attack | `fantasy\fire_whoosh__fs260555.ogg` | `fantasy\fireball_whoosh__fs346917.ogg` | trim to 1 s |
| `stomp` | beast steps while ridden | `percussion\bass_tom__2338.ogg` | `fantasy\stone_impact_heavy__fs513694.ogg` | −8 dB |

## The run: locks, stage ends, lives
| id | when | pick | backup | notes |
|---|---|---|---|---|
| `go` | lock cleared: the "go on" arrow | `fantasy\bell_warm__fs378799.ogg` | `harbour\ship_bell_two__fs353232.ogg` | trim to 1 s |
| `bossin` | the boss wave arrives (with the boss music) | `war\war_horn_distant__fs512490.ogg` | `fantasy\tuba_stab__fs578392.ogg` | trim to 2 s |
| `clear` | stage cleared | `fantasy\fanfare_short__fs580310.ogg` | `ui\tada_fanfare__fs397355.ogg` | when there's no jingle from the music request |
| `life` | respawn after a life is lost | `fantasy\harp_glissando_up__fs610703.ogg` | `fantasy\choir_short__fs444491.ogg` | trim to 1.5 s |
| `tick` | continue countdown, each number | `clocks\clock__0007.ogg` | `percussion\bass_tom__2338.ogg` | one tick |
| `tally` | score adding up | `tabletop\coin_collect__fs393911.ogg` | `tabletop\handle_coins2__kenney.ogg` | repeat while counting |

## Requests (gaps)
Nothing in the library for these. For whoever makes sound (synthesis like the `8bit` set is fine, or CC0):
1. `robot`: an animatronic's attack wind-up: servo whine plus a jerky mechanical clunk, a bit silly (pizza-parlour show robot, not war machine). 0.5 s, three variants.
2. `robotsong`: a few warbly, out-of-tune notes from a broken animatronic voice box when one is knocked down (no words). 1 s, three variants.
3. `portal`: the portal opening in the opening scene and at stage ends if the story uses it. 2 s.
4. `localgone`: dying cries for the locals flashing away, the classic arcade brawler kind (a loud, comic
   "aaargh"), men's and women's voices, three or four each. 0.6-1 s.
5. `fallpit`: a cry fading away as someone drops out of sight, with a faint far-off thump. 1 s. Plus a
   robot version (a servo whine falling away).
