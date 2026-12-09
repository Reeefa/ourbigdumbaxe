# Art: the look

Our own pictures only (rule 2): nothing traced or copied from the original. Developer doc.

![Heroes style sheet](art/heroes-stand.png)

Every pose: `art/heroes-mike.png`, `art/heroes-joe.png`, `art/heroes-cretched.png`.

## The look
- **Pixel art, 16-bit console style**, drawn in code (`tools/art/`). No smoothing, ever: the game draws
  at whole-number scales with `imageSmoothingEnabled = false`.
- **Size**: 1 sprite pixel = 1 pixel of the original's 320×224 screen. Heroes stand about 48–56 px
  tall (the dwarf about 50 with horns); bodies about 24–32 px wide, matching fight's boxes.
- **Frames** are 96×80 with the feet on the ground point (48, 76) in every ground frame, facing right.
  Air frames (jumps, thrown, riding) sit 8 px higher; the game lifts them by height. Lying frames rest
  on the ground line. Nothing goes below the ground line in a ground frame. The game flips for left
  (`game/art/sprites.js`, `drawHero`). Frames are stored cropped and run-length packed.
- **Outline**: 1 px, dark plum `#1c1018`, all the way round.
- **Light** from the upper front: each part is shaded on its back and bottom edge, lit on its front
  and top edge. Far limbs are a step darker than near ones.
- **Inner lines**: where a near limb lies over the body its edge takes the skin shade, so arms and
  legs still read in front of the chest (`paint(..., sep)` in `tools/art/pix.mjs`).
- **Detail**: knee caps, biceps, knuckle light, collarbone, boot straps and soles, blade shine,
  hair texture, cape folds.
- **Colours**: at most 15 per character plus clear, like one 16-colour line. Shared skin ramp
  `#f0b48c` / `#c27e5e` / `#ffd2b0`. Near-identical colours share a slot rather than adding one.
- **Poses are data**: each is a table row in `tools/art/heroes.mjs` (leg and arm angles, weapon
  angle, lean, crouch, a whole-body turn for falls). Raised arms pass behind the head.
- Data the game reads: `game/art/heroes.js` (palette + cropped rows; `ANIM` lists each move's frames). Never edit it by
  hand; change `tools/art/heroes.mjs` and run it, then `python3 tools/art/preview.py` for the
  pictures in `docs/art/`.

## Second pass (owner, 2026-12-06)
Asked for: more quality and detail on every character, and better animation. What changed:
- **In-betweens** (`tools/art/tween.mjs`, heroes in `heroes.mjs`): walks and runs 8 pictures (were 4), standing breathes
  in 4, getting up 4. Built by blending two poses (`mix`). Beasts' walks and runs too (half steps, `cyc` in `beasts.mjs`).
- **Attacks**: an anticipation picture before big wind-ups (`slashA`, `finA`, `heavyA`) and a **smear** picture at the
  start of every hit (`*1s`): the weapon's path drawn as a trail behind it, solid near the blade, broken up further back.
  `times` keep the old 8-frame beat, so each hit picture starts on the same frame as before (the sim is untouched).
- **Robots** (ape, rat, dog: `robot`) don't blend: they hold a pose and snap, so they move in jerks; their head
  twitches while standing; when hit their jaw drops open and sparks fly. Worn costumes: torn fur showing metal,
  bolts, a split seam with wires, a cracked lens, cables at the neck.
- **Aliens** move smoothly: wet shine on the gulper, whose belly wobbles; the stalker's eyes look about; spores drift
  off the spore knight's cap; the skitter's legs take half steps.
- **Heroes**: two-step shade on the torso, pecs and abs with lit tops, calves, thigh light, bicep light, boot laces,
  a fuller on Joe's blade; Joe's cape is longer and streams back more the faster he moves.
- **Locals**: each gets their own face from their name (nose shape, jaw line, brow, lips, lines); skirts and dresses
  swing with the walk.
- **Giant and overlord**: muscle shading on the giant; the overlord's cigar flickers, its smoke curls differently in
  each picture and the watch chain swings.
Previews: `docs/art/second-pass-enemies.gif`, `heroes-moves.gif`, `heroes-walk.gif`, `enemies-moves.gif`, `beasts-walk.gif`.

## The heroes (owner, 2026-12-02)
Drawn from the owner's headshots of three real people, in barbarian clothes like the original's.

| Hero | Role (fight's id) | Plays | Look |
| --- | --- | --- | --- |
| **Mike** | fighter | Balanced | White trucker cap with a dark patch, black rectangular glasses, short stubble beard. Blue tiny pants, brown boots with pale cuffs, shoulder strap and belt, broadsword. |
| **Joe** | amazon | Strong magic | Short greying crop, pale blue-green eyes, short grey beard, **no glasses**. Red tiny pants, boots, short teal cape, slim sword. |
| **Cretched** | dwarf | Strong attacks | Bald under a horned helmet, thin glasses, short trimmed grey-brown beard close to the jaw (owner, 2026-12-02: like his real beard). Green sash shoulder to hip, brown short pants, dark boots, double-bladed axe. |

## Drawn so far
| Picture | Frames | File |
| --- | --- | --- |
| Heroes: every pose in fight's list (47 each) | see below | `game/art/heroes.js` |
| Title screen: Mike (sword raised), Joe (casting, sword lowered), Cretched (axe ready), facing the viewer, 144×192 each, clear background | one picture each | `game/art/title/mike.png`, `joe.png`, `cretched.png` |

Hero frames by move (`ANIM` in `heroes.js`; the pose that can hit is `hit`):
| Move | Frames |
| --- | --- |
| stand | `stand0-1` (30 each) |
| walk | `walk0-3` (12 each) |
| run | `run0-3` (7 amazon, 8 fighter, 4 dwarf) |
| jump | `jump0` rise, `jump1` peak, `jump2` fall (held); `land0` (6) |
| slash | `slash0` wind-up, `slash1` hit, `slash2` follow-through |
| jab | `jab0`, `jab1` hit |
| combo hit | `combo0`, `combo1` hit (a rising cut, unlike the slash) |
| finisher | `fin0`, `fin1` hit (smash down), `fin2` |
| heavy swing | `heavy0`, `heavy1` hit (sweep) |
| grab, hold, throw | `grab0`, `hold0`, `throw0` |
| jump attack | `jatk0` wind-up, `jatk1` hit (held to landing) |
| dash attack | `dash0` (hop) |
| dash-jump thrust, down-stab | `thrust0` (weapon down) |
| riding attack | `ride1` (heroes and every enemy) |
| down-stab (owner, 2026-12-03) | `stab0` raise point down, `stab1` stab into the ground ahead (hit), then `stand0` |
| back attack | `back0` behind, `back1` in front; amazon front then behind, fighter front, behind, front, `jatk1`; dwarf behind then front |
| magic | `cast0` raise (held), `cast1` release |
| hurt | `hurt0` |
| knocked down | `fly0`, `lie0`; get up `getup0-1` (10 each) |
| thrown | `thrown0`, then `lie0` |
| held by a giant | `held0` |
| beasts | `mount0` climb on, `ride0` seated |
| win | `win0` |

Title pictures are drawn by `tools/art/title.mjs` at about 140 px tall so faces have room for detail.
They keep the look (outline, light from the upper left, shade bands) but aren't held to 15 colours.

Previews: `docs/art/title-heroes.png` (3×, on a dusk sky), `docs/art/heroes-<id>.png` (every pose, 3×), `docs/art/heroes-stand.png`, `docs/art/heroes-walk.gif`, `docs/art/heroes-moves.gif`.

## The enemies (owner, 2026-12-03)
Worn-out pizza-parlour animatronic mascots. Drawn by `tools/art/enemies.mjs` into `game/art/enemies.js`
(same frame size, ground point and packing as the heroes; `drawEnemy` in `game/art/sprites.js`).

![Enemies](art/enemies-stand.png)

| Enemy | Kind (fight) | Look |
| --- | --- | --- |
| **Ape** | soldier A | The owner's design: big brown ape, wide tan face, heavy brow, broad grin, red and yellow striped apron to the knees, long arms. Swings a wooden pizza peel. |
| **Rat** | soldier B | Our own: slim sandy rat, big round ears (the near one torn), long snout, one glowing red eye, steel jaw bolt, teal bowling shirt with a cream front panel, purple trousers, pink tail. Swings a pizza cutter on a pole. |

Frames (`ANIM` in `enemies.js`): stand `stand0-1`, walk `walk0-3`, swing 1 `swingA0-1`, swing 2 `swingB0-1`,
close hit `close0-1`, dash `dash0`, hurt `hurt0`, knocked `fly0` + `lie0`, get up `getup0-1`, thrown `thrown0`,
held `held0`, climb on `mount0`, ride `ride0`. The pose that can hit is `hit`.
Previews: `docs/art/enemies-<id>.png` (every pose), `enemies-walk.gif`, `enemies-moves.gif`.

## The rest of the cast (owner, 2026-12-03)
Drawn on a general body rig (`tools/art/rig.mjs`), specs in `tools/art/cast.mjs`; `tools/art/enemies.mjs`
writes them into `game/art/enemies.js` with the ape and rat. Same frame, ground point, outline and packing.

![Cast](art/enemies-cast.png)

| Enemy | Kind (fight) | Look |
| --- | --- | --- |
| **Dog** | thrower | Our own: animatronic chef dog, tall squashed chef hat, white jacket, checked trousers, red scarf, steel jaw hinge. Swipes and throws pizza pans. |
| **Gulper** | hulk | Our own alien (biological): big purple one-eyed blob, green belly, wide toothy mouth, two antennae. |
| **Stalker** | tall soldier | Our own alien: tall teal biped, eye stalks, backward knees, long clawed arms, orange chest plates. |
| **Skitter** | small fighter | Our own alien: low six-legged bug, orange shell, tusks, cluster of green eyes. Drawn on its own, not the rig. |
| **Spore** | knight | Our own alien: mushroom cap over a shadowed face with glowing eyes, long pale robe, orb staff. |
| **Locals** (33) | soldier A (heavy builds) or B | The people where the portal opens, from the owner's three sheets (adults only). Everyday clothes; most fight with fists, one with a broom, one with a frying pan, three swing a shopping bag or case. Kept as plain, even-handed people: no exaggerated features. |

Third sheet (owner, 2026-12-06), 18 more locals: printed dresses and wrap skirts, kaftans and a robe, a plaid jacket, a check shirt, tees and vests; new hats in `humanHead` (`kufi`, `brim`, `bucket`, `tallwrap`) and cloth prints in `cast.mjs` (`dots`, `check`, `skirtDots`, `hem`). The small child on that sheet is left out (adults only). Preview: `docs/art/enemies-locals3.png`, every move: `enemies-locals3.gif`.

![Third sheet locals](art/enemies-locals3.png)

| **Giant** | giant | The owner's design (2026-12-03): huge heavy wrestler, short white hair, grey goatee, black trunks with hanging straps, dark wraps on the upper arms and forearms. Bigger frame (below). |
| **Boss** | overlord | Walking cane (black, gold knob) for the long sweep, like the original's boss; lobs `PROPS.orb`, a spore pod that becomes a spore knight. |
| **Boss (look)** | overlord | The owner's brief (2026-12-03): the rat crossed with the giant. Huge sandy rat on the giant's frame, torn ear, glowing red eye, steel jaw bolt, pink tail, the giant's trunks and arm wraps, a plum waistcoat with gold buttons and a watch chain over a furry belly, a cigar, a black bowler hat. |

**Big frame**: the giant and the boss are 128×112 with the ground point (64, 108) (`size` and `foot` in their
`enemies.js` entries; `drawEnemy` reads them). Both are about 90 px tall. Extra moves: `grab` (`grab0` reach,
`grab1` holding the hero up) and `throw`; the boss also has `cast` (`cast0` raise, `cast1` release).
Preview: `docs/art/enemies-big.png`.

The story the owner agreed (2026-12-03): the locals fight the heroes by mistake, blaming them for the robots.
They are never killed: knocked down, they sit up dazed and get up; once the robots show up they turn friendly.

Moves only some enemies have (`MORE_ANIM`; an enemy lists its own in `more`):
| Move | Frames | Who |
| --- | --- | --- |
| throw | `throw0` wind-up, `throw1` release (hand empty) | dog |
| dazed | `dazed0-1` (16 each), sitting up holding the head, tool dropped | locals |
| cheer | `cheer0-1` (14 each), arms up, smiling | locals |

The pan in flight is `PROPS.pan`: 4 spinning frames, 16×16, centre 8,8.
Every alien and local also has every shared enemy pose (stand to ride). Previews: `docs/art/enemies-<id>.png`,
`enemies-cast.png`, `enemies-locals.gif` (fists, knocked down, dazed, up, cheer).

## The beasts (our own: worn-out coin-op kiddie rides, drawn as main characters)
Drawn by `tools/art/beasts.mjs` into `game/art/beasts.js`. Frames 128×96, feet on (64, 92), facing right.
Second pass (owner, 2026-12-03: "treat them like main characters"): 2 px shade bands, feather / scale / scute
texture, big expressive eyes that blink, look about and go cross-eyed when hurt, and the ride's wear: chipped
paint showing the metal, rivets, a coin plate, pivot bolts at the joints, a saddle with stitching, a stirrup and
the ride's handlebar.

![Beasts with riders](art/beasts-ridden.png)

| Beast | Kind (fight) | Look | Attack frames |
| --- | --- | --- | --- |
| **Ostrich** | tailBeast | Plum feathered body with scalloped feathers, folded wing with white tips, pink S-neck that bobs as it walks, big lashed eye, flat orange beak, drumstick thighs, two-toed feet, five-strand white tail plume, red saddle | `atk0` plume fanned up, `atk1` plume whipped behind (hit), `atk2` |
| **Dragon** | breathBeast | Green scaly body, yellow plated belly, red spines down neck, back and tail, bat wing with finger bones, horns, brow, cheek frill, little clawed arms, spade tail, blue saddle; puffs smoke when idle | `atk0` breathes in (rears back), `atk1` jaw wide, flame from `mouth` (hit), `atk2` |
| **Croc** | sweepBeast | Long green croc with two rows of back scutes and ridge spikes down the tail, cream belly scales, sprawled legs, eye bump with a slit pupil, interlocking teeth and a sly smile, orange saddle | `atk0` tail coiled up, `atk1` tail swept flat and low behind (hit), `atk2` |

Frames for every beast: `stand0-2` (breathing, blink), `look0` (glances about while waiting), `walk0-3`, `run0-3`
(running off), `atk0-2`, `hurt0` (rider knocked off), `jump0` (air), `mount0` (kneels while a rider climbs on).
Each frame has `saddle`; draw the rider's `ride0` (or `ride1`, the riding attack) so its `RIDER_SEAT` lands there.
The flame is `FLAMES`: 76, 92 and 108 px long, two flickers each. Sheets: `docs/art/beasts-<id>.png`, `beasts-walk.gif`.

## Magic, pickups and thieves
Drawn by `tools/art/items.mjs` into `game/art/magic.js` and `game/art/items.js`.

![Magic](art/magic.png)

| Hero | Levels | Scene |
| --- | --- | --- |
| Joe (amazon) | 1–6 | Fire pillars under every enemy, more and taller with the level |
| | 7 | A fire bird sweeps the screen |
| | 8 | A sun falls and bursts across the screen |
| Mike (fighter) | 1–2 | Sparks on every enemy |
| | 3–4 | A cloud rolls in, a bolt hits every enemy |
| | 5 | Thunderstorm: bolts twice |
| Cretched (dwarf) | 1–4 | Quake: stone spikes under every enemy, falling rocks, dust |

![Items](art/items.png)

Pickups: a clay **pot** with blue magic (2 shimmer frames), **meat**, **bread**. Thieves are **meerkats** carrying
a sack (blue = pots, green = food): `run0-3`, `sleep0-1`, kicked `fly0` + `lie0`. 48×40 frames, feet on (24, 37).

## Share picture and icons
`tools/art/share.py` makes `game/og-image.jpg` (1200×630: the heroes on stage 1 under the title), `game/apple-touch-icon.png`
(180) and `game/favicon.ico` (16, 32, 48) from Cretched's helmet and face.

![Share picture](art/share-preview.png)

## Borrowed
Checked `Games\_library\ART-INDEX.md` (2026-12-02). Nothing fits: the 16×16 pixel enemies are
top-down and too small, Punatic's Big Island cast is painted comic art, Bramble's warriors are animals.

## Stage backgrounds
Made by the owner in Midjourney from our blurred layouts (below), then cut to the game's size here: 640×224 per
section, at most 128 colours, no smoothing. The walkable street starts at y = 147 (everything above is scenery).
| Stage | Section | File | Place |
| --- | --- | --- | --- |
| 1 | 1 of 3 (x 0–639) | `game/art/stages/stage1-1.png` | Market street just past the portal (portal glowing at the left), shopfronts, stalls, a baobab, a minibus |
| 1 | 2 of 3 (x 640–1119, 480 wide) | `game/art/stages/stage1-2.png` | Shopfronts, a fuel stop, a kiosk, acacias, a water tower |
| 1 | 3 of 3 (x 1120–1759) | `game/art/stages/stage1-3.png` | Edge of town at sunset: two houses, a striped wall along a dusty football pitch (end-of-stage fight). Sun set behind the hill by hand. |
| 2 | 1 of 3 (x 0–619) | `game/art/stages/stage2-1.png` | Riverbank at dawn: reeds, a jetty, dugout canoes, a big shade tree and the first market sheds |
| 2 | 2 of 3 (x 620–1212) | `game/art/stages/stage2-2.png` | Waterfront market: awning stalls, an orange umbrella, fish drying racks, a mango tree |
| 2 | 3 of 3 (x 1213–2076) | `game/art/stages/stage2-3.png` | Ferry landing (end fight): a tin warehouse, the moored ferry, posts, a plank dock as the floor |
| 3 | 1 of 3 (x 0–613) | `game/art/stages/stage3-1.png` | On the ferry's deck mid-river: cabin, red wheelhouse, railing, cargo |
| 3 | 2 of 3 (x 614–1186) | `game/art/stages/stage3-2.png` | The ferry docks: its bow, a wooden jetty and ramp down to the sand, a hut on stilts |
| 3 | 3 of 3 (x 1187–1820) | `game/art/stages/stage3-3.png` | Fishing village (end fight): huts on stilts, nets, a big tree, canoes on the sand |

Stage 2 (owner's Midjourney, 2026-12-04; originals in `docs/art/requests/mj/`) cut by `tools/art/cut-stage.py <picture> <floor y> <out>`: the part above the floor line to 147 rows, the floor to 77. 2077 px in all (the original's stage 2 is 1952). Whole: `docs/art/stage2.png`. Joins softened (owner, 2026-12-04) by `tools/art/blend-joins.py stage2 3` (and `stage1 3`): reads the unblended cuts in `docs/art/requests/cut/`, shades sky and floor rows towards each other near each join, cross-fades the plain rows and gives the floor a ragged dithered seam. Busy scenery (trees, stalls) still meets edge to edge.

Whole stage: `docs/art/stage1.png` (1760 px; the original's stage 1 runs to ~1900, so the last lock may need moving or a fourth section).
The joins show a little (light and road colour change); fine for now, the owner may recut.

The owner (2026-12-03): stage 1 starts here for now; it can be recut later.

## ComfyUI and Midjourney requests
The owner makes stage backgrounds in Midjourney from a blurred layout picture and a prompt (as for Rancher).

**Backgrounds on hold (owner, 2026-12-05)**: no more work on stage backgrounds (seams, recuts, new pictures, scenery like the statues) until after play testing; they'll be redesigned then.

**Joins (owner, 2026-12-05)**: design every join between sections on very similar or plain scenery (open sky, water,
the same wall or fence carried across), never half a shop or a building cut by the join, so the pictures blend.
Stage 3's joins break this (x 614: open river, then the ferry's cabin starts mid-deck; x 1187: hill and jetty cut
off), and blending can't hide that: `blend-joins.py stage3 3` changes nothing there. Fixing them needs new
stage3-2 / stage3-3 pictures designed this way.

**One long picture per stage (owner, 2026-12-04)**, not three 20:7 pieces, so there are no joins. The ratio that matches
the game is the stage's length : 224 (stage 1, 1904 px: `--ar 17:2`; stage 2, 1952 px: `--ar 61:7`). Midjourney calls
anything past 2:1 experimental (our 20:7 worked), so if 17:2 comes out stretched or repeating, 48:9 also works: the top
~15-39% (plain sky) is cut off and the floor is the bottom ~21-29%. `python3 tools/art/long-stage.py guide <length> <out> [ratio]`
draws the zones; `python3 tools/art/long-stage.py cut <picture> <floor y> <length> <name>` cuts any ratio into 640 px pieces.
Stages 1-3 can be redone this way if it works.

**Stage 1, one long picture (trial, 2026-12-04)**: layout `axe-stage1-long-layout-blurred.png` (3808x448, today's stage 1
stretched to the original's 1904 px and blurred); zones in `axe-stage1-long-layout-guide.png`.
> side-scrolling 16-bit beat 'em up stage background, one long continuous panorama, pixel art, side view, a small-town street in rural East Africa from left to right: a swirling purple magic portal glowing at the far left edge, a row of brightly painted shopfronts with hand-painted signs, corrugated awnings and fruit market stalls, a white minibus, more shopfronts, a roadside fuel station with a red canopy and yellow pumps, a whitewashed kiosk, acacia trees and a metal water tower, then the edge of town at golden hour with two small tin-roofed houses and a long low wall in blue and cream stripes along a dusty football pitch, green hills and a low sun behind, the light warming from afternoon at the left to golden hour at the right, red dirt road filling the bottom third of the image, flat and clear for characters to walk on, no people, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 17:2 --iw 1.5 --style raw
Cut: `python3 tools/art/long-stage.py cut <picture> <floor y> 1904 stage1` (fight's stage 1 is 1760 now; the extra 144 px give room for the original's last lock).
Result (2026-12-04): the owner's picture came back 8.25:1 (upscaled to 6336x768). One light and no joins, but much less detail than the three pieces: Midjourney spends the same pixels on a far wider scene, so each shop is smeared and the portal lost its swirl (upscaling can't add the detail back). Comparison: `docs/art/stage1-long-vs-three.png` (top long, bottom today's). Not used; today's stage 1 stays. Original kept in `docs/art/requests/mj/stage1-long-midjourney.png`.

**Stage 1, first section (640×224 of the ~1900 px stage)**, 2026-12-03. Layout: `docs/art/requests/axe-stage1-layout-blurred.png`
(upload as the image prompt); zones: `axe-stage1-layout-guide.png`. Bottom 40%: the walkable street, kept plain.
Prompt:
> side-scrolling 16-bit beat 'em up stage background, pixel art, side view, a lively small-town market street in rural East Africa in warm late-afternoon light, a row of brightly painted shopfronts with hand-painted signs and corrugated awnings, fruit and vegetable market stalls in front, a white minibus parked at the right, a big baobab tree and green hills behind, red dirt road filling the bottom 40% of the image, flat and clear for characters to walk on, a swirling purple magic portal glowing at the far left edge, no people, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 20:7 --iw 1.5 --style raw

Done: `game/art/stages/stage1-1.png`.

**Stage 1, section 2 (x 640–1279)**: layout `axe-stage1-2-layout-blurred.png` (its left quarter is the end of section 1, so the join matches).
> side-scrolling 16-bit beat 'em up stage background, pixel art, side view, continuing a small-town market street in rural East Africa in warm late-afternoon light, the white minibus at the far left, two more painted shopfronts with awnings, a small roadside fuel station with a red canopy and two yellow pumps, a whitewashed kiosk, acacia trees and a metal water tower behind, green hills, red dirt road filling the bottom 35% of the image, flat and clear for characters to walk on, no people, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 20:7 --iw 1.5 --style raw

**Stage 1, section 3 (x 1280–1919, the end-of-stage fight)**: layout `axe-stage1-3-layout-blurred.png`.
> side-scrolling 16-bit beat 'em up stage background, pixel art, side view, the edge of a small town in rural East Africa at golden hour, two small houses with tin roofs at the left, a long low wall painted in blue and cream stripes along a dusty football pitch, white goalposts behind the wall, acacia trees, a big low sun over green hills, red dirt ground filling the bottom 35% of the image, flat and clear for characters to walk on, no people, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 20:7 --iw 1.5 --style raw


**Stage 2: riverside and market (owner, 2026-12-04).** Early morning after the night camp. 1952 px in three pictures;
pictures 2 and 3 start with the end of the one before (left 160 px) so the joins match. Layouts made by
`tools/art/stage2-layout.py`; zones in the `-guide.png` files.

Section 1 (x 0-639): `axe-stage2-1-layout-blurred.png`
> side-scrolling 16-bit beat 'em up stage background, pixel art, side view, a riverbank in rural East Africa in soft early-morning light, tall reeds and papyrus at the left, a wooden jetty on posts, three wooden dugout fishing canoes on a calm wide river, green hills on the far bank, a big shade tree at the right and the first wooden sheds of a market, red-brown earth path filling the bottom 35% of the image, flat and clear for characters to walk on, no people, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 20:7 --iw 1.5 --style raw

Section 2 (x 640-1279): `axe-stage2-2-layout-blurred.png`
> side-scrolling 16-bit beat 'em up stage background, pixel art, side view, continuing along the riverbank in rural East Africa in soft early-morning light, the big shade tree at the far left, a waterfront market: wooden stalls with blue, yellow and green awnings piled with fruit, a red and an orange market umbrella, wooden racks of fish drying in the sun, a big mango tree, woven baskets, the wide river and green hills behind, red-brown earth path filling the bottom 35% of the image, flat and clear for characters to walk on, no people, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 20:7 --iw 1.5 --style raw

Section 3 (x 1280-1951, the end fight on the landing): `axe-stage2-3-layout-blurred.png`
> side-scrolling 16-bit beat 'em up stage background, pixel art, side view, a ferry landing on a wide river in rural East Africa in morning light, the last market stall and an orange umbrella at the far left, a tin-roofed warehouse with a dark doorway, a white river ferry with a red cabin moored behind a row of wooden posts, a shade tree at the right, green hills on the far bank, wide wooden plank dock filling the bottom 35% of the image, flat and clear for characters to walk on, no people, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 26:7 --iw 1.5 --style raw


**Stage 3: across the river by ferry (owner, 2026-12-04).** Late morning. 1408 px from three 640x224 pictures covering
x 0-640, 480-1120 and 960-1600 (each starts with the end of the one before). Layouts: `tools/art/stage3-layout.py`.

Section 1 (on the ferry): `axe-stage3-1-layout-blurred.png`
> side-scrolling 16-bit beat 'em up stage background, pixel art, side view, on the deck of a white river ferry crossing a wide river in rural East Africa in bright late-morning light, the ferry's cabin with long windows and a red wheelhouse behind, a white railing with red posts along the deck, crates and sacks of cargo, a dark mast, the wide river and green hills on the far bank, grey painted steel deck filling the bottom 35% of the image, flat and clear for characters to walk on, no people, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 20:7 --iw 1.5 --style raw

Section 2 (the ferry docks): `axe-stage3-2-layout-blurred.png`
> side-scrolling 16-bit beat 'em up stage background, pixel art, side view, the front of a white river ferry docking at a wooden landing on the far bank of a wide river in rural East Africa, bright late-morning light, the white railing and cargo sacks at the left, then a wooden jetty and a plank ramp down to a sandy riverbank, the first thatched hut on stilts at the right, green hills behind, grey steel deck at the left changing to wooden planks then sand along the bottom 35% of the image, flat and clear for characters to walk on, no people, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 20:7 --iw 1.5 --style raw

Section 3 (the fishing village, end fight): `axe-stage3-3-layout-blurred.png`
> side-scrolling 16-bit beat 'em up stage background, pixel art, side view, a fishing village on a sandy riverbank in rural East Africa in bright late-morning light, the end of a wooden landing at the far left, thatched huts on stilts, fishing nets hanging to dry on poles, a big shade tree over the village square, wooden canoes pulled up on the sand, the river and green hills behind, pale sandy ground filling the bottom 35% of the image, flat and clear for characters to walk on, no people, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 20:7 --iw 1.5 --style raw


## The portal (art, 2026-12-03)
`tools/art/portal.mjs` -> `game/art/portal.js`: our own swirl, 80x96, sits over the portal painted on stage1-1.png (centre at stage x 31, y 102). `open` (spark, slit, grows, 40 frames), `swirl` (loops), `spit` (flares when someone comes through), `close`. Previews: `docs/art/portal.png`, `docs/art/portal-open.gif` (opening scene: heroes tumble out, then the ape, rat and chef dog run off into town). play.js draws it on stage 1: opens at the start, then turns.

## Thieves (owner's design, 2026-12-03)
Replaces the meerkats. A man in a dark brown hoodie, hood up over a black beanie, sunglasses, full beard, blue jeans, yellow and white trainers, a crowbar and a sack. Drawn on the general rig in `tools/art/items.mjs` -> `game/art/items.js` (96x80 like the heroes, feet on 48, 76). potThief: black sack (as drawn); foodThief: burlap sack. Frames: run0-3, sleep0-1 (sitting, sack beside him), fly0, lie0. Preview: `docs/art/thief.png`, `docs/art/items.png`.

## Camp (art, 2026-12-03)
`tools/art/camp.mjs` -> `game/art/stages/camp.png` (320x224, night on the savanna: stars, crescent moon, flat-topped hill, acacias, firelit red dirt, a bedroll at each sleep spot from tuning.camp.sleepSpots) and `game/art/camp.js` (4 flame frames on the fire at x 160, depth 22). Heroes have `sleep0-1` (on the back, knees up, weapon along the body; Joe's eyes shut) and play.js draws little z's over them. Previews: `docs/art/camp.png`, `docs/art/camp-in-play.png`.

## Spell scenes (art, 2026-12-03; big pass 2026-12-06)
`game/art/spells.js` draws each scene frame by frame from world.spell (t, sceneStart, damageAt, end): dim in 4 steps, then the scene, a flash and a shake as it lands, held through the brighten. Owner (2026-12-06): make the magic extravagant. Every scene now: a summoning circle with turning runes forms under the caster, the sky turns, the power reaches the enemies (each gets its own circle), climbs to a peak, and the hit is a flash, shock rings, rays and a spray of pieces. Drawn in whole pixels in code (flames, lightning, spikes, molten cracks), plus magic.js sprites. Timings unchanged (fight's).
- Joe 1-6 Fire pillars: fireballs arc from Joe to every enemy and light a fire circle; flames build, then erupt into pillars taller than the screen; level 4+ more pillars along the street; level 6 a wall of fire along the front.
- Joe 7 Fire bird: a column of fire climbs out of Joe's circle and the bird bursts out of it, wheels across the sky trailing a ribbon of flame, then dives along the street leaving a wall of fire; every enemy goes up.
- Joe 8 Falling sun: blood-red dusk, the street glows; a burning sun with turning rays and flares swells as it comes down; white-out, a shock ring and fire everywhere.
- Mike 1-2 Sparks: his sword crackles, arcs leap to every enemy and cage them, then chain enemy to enemy; bolts from the sky on the hit.
- Mike 3-4 Lightning: night, dark clouds and rain, sheet lightning and distant strikes; his sword's beam feeds a turning vortex in the clouds; forked bolts on every enemy, scorched rings.
- Mike 5 Thunderstorm: black sky at once, vortex, lightning everywhere, two great bolts on every enemy.
- Cretched 1-4 Quake: the street trembles, molten cracks tear out to every enemy, stones lift and hang, rocks rain; a wave of stone spikes rips along each crack, huge spikes and lava under every enemy, the stones slam down.
Second pass (owner, 2026-12-06): every spell has its own sigil in its circles (`SIGIL_OF` in spells.js, sheet `docs/art/sigils.png` by tools/art/sigils-preview.mjs): Joe fire pillars a wheel of flame tongues, fire bird a spread-winged bird, falling sun an eclipsed sun with rays; Mike sparks a ring throwing zigzag sparks, lightning a great bolt in a broken ring, thunderstorm a three-armed vortex; Cretched quake a stepped stone block with cracks. No six-point star. Detail added: bigger circles with motes rising off the rim and a light pulse running round the sigil, dithered flame edges with dark tips and sparks, smoke after fire and lightning, shaded rock chunks and dust after the quake, a lens flare and rising sparks on the sun, a fading violet afterimage of each bolt, speed lines and a 2-frame inverted impact frame on the big hits.
Previews: `docs/art/spells.png` (just before and on the hit), `docs/art/spell-<scene>.gif` (tools/art/spells-preview.mjs).

## Enemy move poses (art, 2026-12-04)
From research enemies.md "Poses per move". New poses in `tools/art/rig.mjs` EXTRA, given only to the enemies that use them (cast.mjs `extra`); animations in MORE_ANIM named after fight's move names, with `times` (frames per picture, variant 0), `hits` (pictures with the hit box) and `turns`:
- stalker: backHit, doubleBackHit (turnBack0, backHit0, backHit1).
- gulper: longSwing (windL0-2, longSwing0-1), closeSwing (windC0-1, closeSwing0-1).
- spore: doubleCut, tripleCut (guard0, cutA0-1, cutB0-1), lowThrust, lowThrust2 (crouch0, thrust0), leapRun (run0-2), leap (jump0 rising, dive0 falling), hopAttack (hopCrouch0, jump0, fallCut0).
play.js `pick` follows `times` when an animation has them. Sheet: `docs/art/enemy-moves.png` (tools/art/moves-sheet.py).


## Map between stages (art, 2026-12-04; new setting 2026-12-06)
`tools/art/map.mjs` → `game/art/stages/map.png` and `game/art/map.js`. The United States as an old paper chart (Canada and Mexico pale, Great Lakes, Mississippi, Ohio and Missouri, the Rockies, Sierra, Cascades and Appalachians). Owner: each stage ends in a local pizza restaurant whose final fight opens a portal to the next place, so each chosen stop has a little pizza restaurant (striped awning, a slice on the roof) with its portal beside it, and the route is portal hops: high arcs, not roads. Stops: 1 Paradise Valley, Detroit; 2 Eatonville, Florida; 3 Harlem, New York; 4 Prince George's County, Maryland; 5 Randallstown, Maryland; 6 Olympia Fields, Illinois; 7 Barrett, Texas (the overlord's, a red glow round its portal). Where stops crowd (Harlem and Maryland) the ring sits a little off with a dotted line to a dot on the real place. Previews `docs/art/map.png` (picture) and `docs/art/map-screen.png` (as the map screen draws it).

## The overlord's spell (art, 2026-12-04)
`game/art/spells.js` scene "overlord" (SCENE_OF.overlord[1]): cigar smoke rings drift up, the screen turns funfair purple, a prize wheel rises over the street and spins slower and slower, then neon bolts hit every hero and tickets and coins rain down. play.js passes heroId "overlord" for world.spell.byEnemy. Preview `docs/art/spell-overlord.gif`.

## Duel arena (owner, 2026-12-04)
Inside the pizza restaurant, all the furniture messily pushed aside to make a makeshift street-brawl arena. One screen, 320x224, never scrolls; floor from y 147. Layout `docs/art/requests/axe-arena-layout-blurred.png` (tools/art/arena-layout.py), zones in `-guide.png`.
> side-scrolling 16-bit beat 'em up arena background, pixel art, side view, inside a run-down family pizza restaurant at night turned into a makeshift street-brawl arena, all the tables and chairs messily shoved aside and piled against the walls, a table tipped on its side, a small animatronic show stage with closed red curtains at the back, faded posters on a red painted wall, two old arcade cabinets at the left, the counter and a glowing pizza oven at the right, warm overhead lights, a black and white checkered tile floor filling the bottom 35% of the image, flat and clear for characters to fight on, no people, no animatronics, no text, crisp pixels, limited palette, Sega Mega Drive era --ar 10:7 --iw 1.5 --style raw
Cut with `tools/art/cut-stage.py <picture> <floor y> game/art/stages/arena.png` (then trim to 320 wide).
Done (2026-12-04): the owner liked the back of their picture (`docs/art/requests/mj/arena-midjourney.png`) but not its flat checker floor, so `tools/art/arena.py` redraws the whole floor as one checkerboard in perspective (from the foot of the back wall, under the pushed-aside furniture, darker to the back and sides, warm pools under the lamps, grime), then cuts to `game/art/stages/arena.png` (320x224, fight floor from y 147). Preview `docs/art/arena.png`.

## Beaten locals fade out (owner, 2026-12-06)
Owner: like the original, beaten enemies lie still on the floor, then disappear. Ours: a local lies motionless for
10 seconds, then a simple fade to invisible (no flash, no dazed sitting up). Fight and the renderer do the fade;
no picture needed. The locals' dazed pictures stay in `enemies.js` until nothing uses them, then art drops them.

## Light column (art, 2026-12-06): inspiration for the portals between levels
`tools/art/flashout.mjs` → `game/art/flashout.js`, previews `docs/art/flashout.png` and `flashout.gif`. Made as a
flash-out for locals, not used for that (owner chose a fade). Owner: use it as inspiration for the portals between
levels: a low wide burst, squeezed to a column of light that shoots up, then rising gold, lilac and pink sparks.

## Stages 1-3 in the new places: layouts and prompts (art, 2026-12-06)
Owner: backgrounds are redesigned with the new levels now. One Midjourney picture per section as fight laid them out, so every join falls on fight's plain scenery. `python3 tools/art/levels-layout.py` draws each stage from the real terrain in game/data/stages.js (raised sidewalk, church steps, embankment road, stoops, station platform, the sunken rail cut and its stairs, pits, trenches, water) and writes `docs/art/requests/levels/stage<n>-<k>-layout-blurred.png` (image prompt), `-layout-guide.png` (street, ground and join marked) and `stage<n>-sheet.png`. Prompts with our own sign names: `docs/art/requests/levels/PROMPTS.md`; also on a page for the owner with copy buttons (claude.ai artifact "Axe stage backgrounds"). Each picture's ratio is its section width : 224; cut with `tools/art/cut-stage.py` once they're back.

## The gate between levels (art, 2026-12-07): from the light column
`tools/art/gate.mjs` → `game/art/gate.js`, previews `docs/art/gate.png` (every frame) and `docs/art/gate.gif` (stand-in street). Owner: the light column is the inspiration for the portals between levels; each stage's pizza restaurant opens one after the final fight, and the next stage starts by stepping out of one. Ours: a spark on the ground, the low wide burst, squeezed to a column that shoots up into the sky, which opens out into a standing doorway of light (35 wide, 116 tall; heroes are about 76): gold edges, white heart, lilac and pink chevrons climbing through it, a beam on up into the sky, a pool and dotted rings of light on the ground, sparks rising. Same gold, cream and white as the flash-out, plus lilac, pink and a plum halo.
Animations (ticks at 60 a second, FOOT on the ground point, never flipped, the beam runs off the top of the frame): `open` once (32), `stand` loops (8 frames), `take` once when a hero walks in (a flare; the hero isn't drawn from its first frame), `close` once (narrows to a thread that shoots off up, sparks go out). Start of a stage: `stand`, heroes step out walking right drawn over it, then `close`. The stage-1 swirl (`portal.js`) stays until fight swaps it for this.

Long pictures too (art, 2026-12-07): `python3 tools/art/long-layout.py 1 2 3` joins each stage's section layouts into `docs/art/requests/levels/stage<n>-long-layout-blurred.png` and `-guide.png` (stage length : 224; stage 1 and 2 55:7, stage 3 65:8). Prompts at the bottom of PROMPTS.md. The owner picks long or per section; a long one cuts with `tools/art/long-stage.py cut`.

## Stage layouts, all seven stages, three ways (art, 2026-12-07)
Owner (2026-12-07): blur each layout well so Midjourney does the work instead of copying it; make each stage as the full stage, two halves and section by section to see which is better; the joins on stages 1 and 2 were questionable, 3 best but a bit funky.
`python3 tools/art/levels-layout.py` draws all seven from `game/data/stages.js` (the original's heights) and writes, in `docs/art/requests/levels/`, `stage<n>-<k>-`, `stage<n>-half<1|2>-` and `stage<n>-full-layout-blurred.png` / `-guide.png`, and `PROMPTS.md` (every prompt, built from one section list in the tool). Blur 30 at 3x (about 10 game px). Joins: the sky and a far skyline or treeline run unbroken along the stage, the floor fades between sections over 26 px either side, and the join's plain scenery is drawn across it. Halves split at the join nearest the middle; stage 7 is one picture. The old long-layout tool and sheets are gone. Owner's page: "Axe stage backgrounds".

## All seven stages in the game, from the owner's full pictures (owner, 2026-12-08)
The owner chose one full picture per stage (halves sharper but drift in style and angle), stage 1's half 1 as the style
reference. Originals in `docs/art/requests/mj/` (stage 2 and 4: picture b of two). "Fix the mistakes in post":
`tools/art/fit-stage.py <n>` scales each to the stage's length x 224, slides and stretches pieces sideways so the
buildings sit over their terrain (`warp`; stage 6's houses and stage 4's garage use one piece twice; stage 4's
townhouses and stage 5's and 6's extra shopfronts are left out), then paints the terrain in with patches of the picture
itself: raised sidewalk, garage deck and station platform (`ledge`), the rail cut and the creek (`dip`), pits, water,
tracks, a shop row lifted onto its sidewalk, and signs re-lettered (MJ's misspellings, and the repeated garage shops
renamed). Settings: `tools/art/fit-stages.json`. `tools/art/fit-check.py` draws a stage's terrain over a picture.
Pieces: `game/art/stages/stage<n>-<k>.png`, listed in `game/art/stage-art.js`; whole stages `docs/art/stage<n>.png`.
