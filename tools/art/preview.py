# Preview pictures for the owner: docs/art/heroes-walk.gif and docs/art/heroes-stand.png (4x).
# Run after tools/art/heroes.mjs:  python3 tools/art/preview.py
import json, subprocess
from PIL import Image
d = json.loads(subprocess.check_output(["node", "-e",
    "import('./game/art/heroes.js').then(m=>console.log(JSON.stringify({H:m.HEROES,W:m.SIZE.w})))"]))
H, W, Z = d["H"], d["W"], 4
chars = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ"
BG, GROUND = (233, 228, 216), (176, 168, 144)
def frame(h, f):
    im = Image.new("RGB", (W, W), BG); px = im.load(); pal = H[h]["palette"]
    for y, r in enumerate(H[h]["frames"][f]):
        for x, c in enumerate(r):
            if c != ".": px[x, y] = tuple(int(pal[chars.index(c) - 1][i:i + 2], 16) for i in (1, 3, 5))
    return im
def row(f):
    im = Image.new("RGB", (W * len(H), W), BG)
    for i, h in enumerate(H): im.paste(frame(h, f(i)), (i * W, 0))
    for x in range(W * len(H)): im.putpixel((x, 63), GROUND)
    return im.resize((im.width * Z, W * Z), Image.NEAREST)
walk = [row(lambda i, t=t: "walk%d" % (t % 4)) for t in range(16)]
walk[0].save("docs/art/heroes-walk.gif", save_all=True, append_images=walk[1:], duration=200, loop=0)
row(lambda i: "stand0").save("docs/art/heroes-stand.png")
print("wrote docs/art/heroes-walk.gif and docs/art/heroes-stand.png")
