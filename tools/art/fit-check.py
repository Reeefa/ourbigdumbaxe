# Checks an owner's Midjourney picture against its stage's terrain (game/data/stages.js): scales the picture to
# the stage's length x 224 (the game's size) and draws the terrain over it: platform tops (cyan) and front faces
# (cyan dashes), pits (red), water (blue), the street's far edge y 147 (white). Shown at 2x.
# Run: python3 tools/art/fit-check.py <stage> <picture> <out.png>
import json, subprocess, sys, os
from PIL import Image, ImageDraw
TOP, H, S = 147, 224, 2
st, src, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]
info = json.loads(subprocess.check_output(["node", "-e", f"import('{os.path.abspath('game/data/stages.js')}').then(m=>console.log(JSON.stringify({{length:m.STAGES[{st}].length,terrain:m.STAGES[{st}].terrain||{{}}}})))"]))
L, T = info["length"], info["terrain"]
im = Image.open(src).convert("RGB").resize((L * S, H * S), Image.LANCZOS)
d = ImageDraw.Draw(im)
def poly(p, lift, col, z0=None, z1=None):
    z0 = p["z"][0] if z0 is None else z0; z1 = p["z"][1] if z1 is None else z1; k = p.get("skew", 0)
    a = lambda z: (p["x"][0] + k * (z - p["z"][0])) * S; b = lambda z: (p["x"][1] + k * (z - p["z"][0])) * S
    pts = [(a(z0), (TOP + z0 - lift) * S), (b(z0), (TOP + z0 - lift) * S), (b(z1), (TOP + z1 - lift) * S), (a(z1), (TOP + z1 - lift) * S)]
    d.polygon(pts, outline=col, width=2)
d.line([(0, TOP * S), (L * S, TOP * S)], fill=(255, 255, 255), width=1)
for p in T.get("platforms", []):
    poly(p, p["h"], (0, 255, 255))
    z1 = p["z"][1]; x0, x1 = p["x"][0] * S, p["x"][1] * S
    d.rectangle([x0, (TOP + z1 - max(p["h"], 0)) * S, x1, (TOP + z1 - min(p["h"], 0)) * S], outline=(0, 200, 255), width=1)
for h in T.get("holes", []):
    poly(h, 0, (255, 40, 40) if h["kind"] == "pit" else (60, 120, 255))
for x in range(0, L, 100):
    d.text((x * S + 2, 2), str(x), fill=(255, 255, 0))
im.save(out); print(out, im.size)
