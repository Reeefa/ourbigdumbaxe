# Art: the look

Our own pictures only (rule 2): nothing traced or copied from the original. Developer doc.

![Heroes style sheet](art/heroes.png)

## The look
- **Pixel art, 16-bit console style**, drawn in code (`tools/art/`). No smoothing, ever: the game draws
  at whole-number scales with `imageSmoothingEnabled = false`.
- **Size**: 1 sprite pixel = 1 pixel of the original's 320×224 screen. Heroes stand about 48–56 px
  tall (the dwarf about 50 with horns); bodies about 24–32 px wide, matching fight's boxes.
- **Frames** are 64×64 with the feet on the ground point (32, 62) in every frame, facing right.
  The game flips for left (`game/art/sprites.js`, `drawHero`).
- **Outline**: 1 px, dark plum `#1c1018`, all the way round.
- **Light** from the upper front: each part is shaded on its back and bottom edge, lit on its front
  and top edge. Far limbs are a step darker than near ones.
- **Inner lines**: where a near limb lies over the body its edge takes the skin shade, so arms and
  legs still read in front of the chest (`paint(..., sep)` in `tools/art/pix.mjs`).
- **Detail**: knee caps, biceps, knuckle light, collarbone, boot straps and soles, blade shine,
  hair texture, cape folds.
- **Colours**: at most 15 per character plus clear, like one 16-colour line. Shared skin ramp
  `#f0b48c` / `#c27e5e` / `#ffd2b0`. Near-identical colours share a slot rather than adding one.
- Data the game reads: `game/art/heroes.js` (palette + rows of palette letters). Never edit it by
  hand; change `tools/art/heroes.mjs` and run it, then `python3 tools/art/preview.py` for the
  pictures in `docs/art/`.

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
| Heroes: stand (2-pose breathe, 30 frames each), walk (4 × 12) | `stand0-1`, `walk0-3` | `game/art/heroes.js` |

| Title screen: Mike (sword raised), Joe (casting, sword lowered), Cretched (axe ready), facing the viewer, 144×192 each, clear background | one picture each | `game/art/title/mike.png`, `joe.png`, `cretched.png` |

Title pictures are drawn by `tools/art/title.mjs` at about 140 px tall so faces have room for detail.
They keep the look (outline, light from the upper left, shade bands) but aren't held to 15 colours.

Previews: `docs/art/title-heroes.png` (3×, on a dusk sky), `docs/art/heroes.png` (5×, with palettes), `docs/art/heroes-stand.png`, `docs/art/heroes-walk.gif`.

## Borrowed
Checked `Games\_library\ART-INDEX.md` (2026-12-02). Nothing fits: the 16×16 pixel enemies are
top-down and too small, Punatic's Big Island cast is painted comic art, Bramble's warriors are animals.

## ComfyUI and Midjourney requests
None yet.
