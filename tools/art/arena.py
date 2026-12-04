# The duel arena (owner, 2026-12-04): inside the pizza restaurant, furniture pushed aside.
# The owner liked the back of their Midjourney picture but not its flat checker floor, so the whole floor is
# redrawn here: one checkerboard in perspective from the foot of the back wall to the front edge, under the
# pushed-aside tables and chairs (kept: only the plain floor colour behind them is replaced), shaded darker
# towards the back and the sides, warm pools of light under the four ceiling lamps, worn and scuffed.
# Then cut to 320x224 (the fighting floor from y 147) and at most 128 colours.
# Writes game/art/stages/arena.png and docs/art/arena.png (3x). Run: python3 tools/art/arena.py
import numpy as np
from PIL import Image

SRC = "docs/art/requests/mj/arena-midjourney.png"
im = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float32)
H, W, _ = im.shape
FLOOR0 = 444          # the foot of the back wall in the picture (the floor starts here)
HORIZON = 250         # where the floor's lines would meet (eye height)
CX = W / 2
LAMPS = [175, 460, 745, 1030]
CREAM, DARK = np.array([214, 196, 168.0]), np.array([30, 20, 22.0])

# the floor, supersampled 3x3 per pixel
ys, xs = np.mgrid[FLOOR0:H, 0:W].astype(np.float32)
acc = np.zeros(ys.shape + (3,), np.float32)
S = 3
for sy in range(S):
    for sx in range(S):
        y = ys + (sy + 0.5) / S - 0.5; x = xs + (sx + 0.5) / S - 0.5
        z = 900.0 / (y - HORIZON)                  # distance into the room
        wx = (x - CX) * z / 900.0 * 5.0            # sideways, in tiles
        wz = z * 5.0
        tile = (np.floor(wx) + np.floor(wz)).astype(int) & 1
        col = np.where(tile[..., None] == 1, CREAM, DARK)
        acc += col
floor = acc / (S * S)
# shading: darker into the room and towards the sides; warm light pools under the lamps; grime
yy = (ys - FLOOR0) / (H - FLOOR0)
dark = 0.45 + 0.5 * yy ** 0.7
side = 1 - 0.25 * np.abs(xs - CX) / CX
light = np.zeros_like(ys)
for lx in LAMPS:
    light += np.exp(-(((xs - lx) / 170) ** 2 + ((ys - (FLOOR0 + 120)) / 160) ** 2))
rng = np.random.default_rng(5)
grime = 1 - 0.08 * rng.random(ys.shape) - 0.1 * (np.sin(xs / 37 + ys / 23) > 0.92)
floor = floor * (dark * side * grime)[..., None] + np.array([90, 50, 10.0]) * (light * 0.55)[..., None] * (floor / 255 + 0.25)
floor = np.clip(floor, 0, 255)

# keep the furniture: in the picture's own floor band only plain floor-coloured pixels are replaced
out = im.copy()
band = im[FLOOR0:H]
r, g, b = band[..., 0] + 1, band[..., 1], band[..., 2]
plain = (g / r > 0.78) & (g / r < 0.97) & (b / r > 0.40) & (b / r < 0.78) & (band.sum(axis=2) > 120)
rows = np.arange(FLOOR0, H)[:, None]
replace = plain | (rows >= 586)      # the picture's flat checker area is replaced outright
out[FLOOR0:H][replace] = floor[replace]
# soft contact shadow along the foot of the wall
for k in range(10):
    out[FLOOR0 + k] *= 0.55 + 0.045 * k

full = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
# to game size: 320 wide; the fight floor (picture y 586) lands on y 147
s = 320 / W
small = full.resize((320, round(H * s)), Image.LANCZOS)
top = round(586 * s) - 147
if top >= 0: small = small.crop((0, top, 320, top + 224))
else:  # shift down: repeat the dark ceiling row at the top, drop the bottom rows
    pad = Image.new("RGB", (320, 224)); pad.paste(small.crop((0, 0, 320, 1)).resize((320, -top)), (0, 0)); pad.paste(small, (0, -top)); small = pad
pic = small.quantize(128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
pic.save("game/art/stages/arena.png")
pic.resize((960, 672), Image.NEAREST).save("docs/art/arena.png")
print("wrote game/art/stages/arena.png", pic.size, "crop top", top)
