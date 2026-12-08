# Preview for the owner: docs/art/gate.gif (3x). End of a stage: outside the pizza restaurant the gate opens, Mike
# walks in (flare), it closes. Start of the next: the gate stands, Mike steps out walking right, it closes.
# Run by tools/art/gate.mjs (needs game/art/gate.js and heroes.js). Stand-in street: stage backgrounds are on hold.
import json, re, subprocess
from PIL import Image, ImageDraw
d = json.loads(subprocess.check_output(["node", "-e", """
Promise.all([import('./game/art/gate.js'), import('./game/art/heroes.js')]).then(([g, h]) =>
  console.log(JSON.stringify({ G: g, M: h.HEROES.mike, S: h.SIZE, FT: h.FOOT, WALK: h.ANIM.walk })))"""]))
G, M, S, FT, WALK = d["G"], d["M"], d["S"], d["FT"], d["WALK"]
chars = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ"
Z, W, H = 3, 320, 224
rgb = lambda h: tuple(int(h[k:k + 2], 16) for k in (1, 3, 5)) + (255,)

def street(restaurant):
    im = Image.new("RGBA", (W, H), (60, 66, 104, 255)); dr = ImageDraw.Draw(im)
    for y in range(0, 120, 4): dr.rectangle((0, y, W, y + 3), fill=(60 + y // 3, 66 + y // 5, 104 - y // 8, 255))  # evening sky
    dr.rectangle((0, 92, W, 150), fill=(70, 58, 64, 255))
    for x in range(0, W, 46): dr.rectangle((x + 6, 104, x + 22, 124), fill=(232, 196, 120, 255))  # lit windows
    if restaurant:  # a stand-in pizza restaurant at the right: striped awning
        dr.rectangle((196, 80, 320, 150), fill=(150, 54, 44, 255))
        for i, x in enumerate(range(196, 320, 10)): dr.rectangle((x, 104, x + 9, 114), fill=(240, 232, 214, 255) if i % 2 else (200, 40, 40, 255))
        dr.rectangle((214, 120, 300, 150), fill=(250, 210, 120, 255))
    dr.rectangle((0, 150, W, 160), fill=(150, 146, 140, 255)); dr.rectangle((0, 160, W, H), fill=(78, 76, 82, 255))
    for x in range(0, W, 40): dr.line((x, 150, x - 4, 160), fill=(120, 116, 112, 255))
    return im
BG = [street(True), street(False)]

def unpack(row):
    out = []
    for n, ch in re.findall(r"(\d*)([.A-Z])", row): out += [chars.index(ch)] * (int(n) if n else 1)
    return out
cache = {}
def sprite(pal, fr, w, h):
    im = Image.new("RGBA", (w, h)); px = im.load()
    for j, r in enumerate(fr["rows"]):
        for i, n in enumerate(unpack(r)):
            if n and 0 <= fr["x"] + i < w and 0 <= fr["y"] + j < h: px[fr["x"] + i, fr["y"] + j] = rgb(pal[n - 1])
    return im
def gate(f):
    if ("g", f) not in cache: cache[("g", f)] = sprite(G["PALETTE"], G["FRAMES"][f], G["SIZE"]["w"], G["SIZE"]["h"])
    return cache[("g", f)]
def mike(f):
    if ("m", f) not in cache: cache[("m", f)] = sprite(M["palette"], M["frames"][f], S["w"], S["h"])
    return cache[("m", f)]
def anim_frame(a, t, loop=False):
    A = G["ANIM"][a]; total = sum(A["times"])
    if loop: t %= total
    for f, n in zip(A["frames"], A["times"]):
        if t < n: return f
        t -= n
    return None
LEN = {k: sum(v["times"]) for k, v in G["ANIM"].items()}
GX, GY = 186, 196  # gate foot on screen
walk = lambda t: WALK["frames"][(t // WALK["each"]) % len(WALK["frames"])]

frames = []
# part 1: end of a stage
t_open, t_walk = 0, LEN["open"] + 30
for t in range(0, 260, 2):
    im = BG[0].copy(); g = None; hero = None
    if t < LEN["open"]: g = anim_frame("open", t)
    mx = 40 + (t - t_walk) * 1.1 if t >= t_walk else 40
    t_in = t_walk + int((GX - 40) / 1.1)
    if t < t_in: hero = ("stand0" if t < t_walk else walk(t - t_walk), mx)
    if LEN["open"] <= t < t_in: g = anim_frame("stand", t - LEN["open"], True)
    elif t_in <= t < t_in + LEN["take"]: g = anim_frame("take", t - t_in)
    elif t_in + LEN["take"] <= t < t_in + LEN["take"] + 24: g = anim_frame("stand", t, True)
    elif t >= t_in + LEN["take"] + 24: g = anim_frame("close", t - t_in - LEN["take"] - 24)
    if g: im.alpha_composite(gate(g), (GX - G["FOOT"]["x"], GY - G["FOOT"]["y"]))
    if hero: im.alpha_composite(mike(hero[0]), (int(hero[1] - FT["x"]), GY - FT["y"]))
    frames.append(im)
# a white flash, then part 2: start of the next stage, the gate at the left
for k in range(4): frames.append(Image.new("RGBA", (W, H), (255, 246, 216, 255)) if k < 2 else Image.new("RGBA", (W, H), (20, 16, 26, 255)))
GX2 = 44
for t in range(0, 150, 2):
    im = BG[1].copy(); hero = None
    out_t = 24
    if t < out_t + 40: g = anim_frame("stand", t, True)
    else: g = anim_frame("close", t - out_t - 40)
    if t >= out_t: hero = (walk(t - out_t), GX2 + (t - out_t) * 1.1)
    if g: im.alpha_composite(gate(g), (GX2 - G["FOOT"]["x"], GY - G["FOOT"]["y"]))
    if hero: im.alpha_composite(mike(hero[0]), (int(hero[1] - FT["x"]), GY - FT["y"]))
    frames.append(im)
frames = [f.convert("RGB").resize((W * Z, H * Z), Image.NEAREST) for f in frames]
frames[0].save("docs/art/gate.gif", save_all=True, append_images=frames[1:], duration=33, loop=0)
frames[len(frames) // 4].save("docs/art/gate-still.png")
