# Preview for the owner: docs/art/flashout.gif (3x). A local is hit, knocked down and flashes away where she lies;
# another is knocked off the edge into a pit and flashes away at the lip as she drops.
# Run by tools/art/flashout.mjs (needs game/art/flashout.js, heroes.js, enemies.js).
import json, re, subprocess
from PIL import Image, ImageDraw
d = json.loads(subprocess.check_output(["node", "-e", """
Promise.all([import('./game/art/flashout.js'), import('./game/art/heroes.js'), import('./game/art/enemies.js')]).then(([f, h, e]) =>
  console.log(JSON.stringify({ F: f, A: e.ENEMIES.bigBeige, B: e.ENEMIES.redDress, S: h.SIZE, FT: h.FOOT })))"""]))
F, A, B, S, FT = d["F"], d["A"], d["B"], d["S"], d["FT"]
chars = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ"
Z, W, H = 3, 320, 224
# a plain stand-in street (stage backgrounds are on hold): brick wall, pavement, road
bg0 = Image.new("RGBA", (W, H), (110, 52, 40, 255)); _d = ImageDraw.Draw(bg0)
for y in range(0, 150, 6):
    for x in range((y // 6 % 2) * 7 - 7, W, 14): _d.rectangle((x, y, x + 12, y + 4), fill=(132, 64, 48, 255))
_d.rectangle((0, 150, W, 160), fill=(150, 146, 140, 255)); _d.rectangle((0, 160, W, H), fill=(78, 76, 82, 255))
for x in range(0, W, 40): _d.line((x, 150, x - 4, 160), fill=(120, 116, 112, 255))
rgb = lambda h: tuple(int(h[k:k + 2], 16) for k in (1, 3, 5)) + (255,)

def unpack(row):
    out = []
    for n, ch in re.findall(r"(\d*)([.A-Z])", row): out += [chars.index(ch)] * (int(n) if n else 1)
    return out
cache = {}
def sprite(pal, fr, w, h, white=False):
    im = Image.new("RGBA", (w, h)); px = im.load()
    for j, r in enumerate(fr["rows"]):
        for i, n in enumerate(unpack(r)):
            if n: px[fr["x"] + i, fr["y"] + j] = (255, 255, 255, 255) if white else rgb(pal[n - 1])
    return im
def who(a, f, white=False, flip=False):
    k = (id(a), f, white, flip)
    if k not in cache:
        im = sprite(a["palette"], a["frames"][f], S["w"], S["h"], white)
        cache[k] = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
    return cache[k]
def fx(f):
    k = ("fx", f)
    if k not in cache: cache[k] = sprite(F["PALETTE"], F["FRAMES"][f], F["SIZE"]["w"], F["SIZE"]["h"])
    return cache[k]

GROUND = 196
PIT = (238, 186, 320, 224)  # a gap at the front edge, right side
out = F["ANIM"]["out"]; OUT_LEN = sum(out["times"])
def out_frame(t):
    for f, n in zip(out["frames"], out["times"]):
        if t < n: return f
        t -= n
    return None

# a local's run: list of (tick -> (frame, x, foot y)) then white, then flash out at (x, y)
def knocked(t, x0, dir_, fall_into_pit=False):
    """returns (frame, x, y, white, hidden, fx_frame, fx_at)"""
    if t < 20: return ("stand0", x0, GROUND, False, False, None, None)
    if t < 32: return ("hurt0", x0, GROUND, False, False, None, None)
    t2 = t - 32
    if not fall_into_pit:
        if t2 < 24:  # flying back in an arc
            x = x0 + dir_ * t2 * 1.6; y = GROUND - (24 * t2 - t2 * t2)  * 0.18
            return ("fly0", x, y, False, False, None, None)
        xl = x0 + dir_ * 24 * 1.6
        t3 = t2 - 24
        if t3 < 14: return ("lie0", xl, GROUND, False, False, None, None)
        t4 = t3 - 14
        if t4 < F["WHITE_TICKS"]: return ("lie0", xl, GROUND, (t4 >> 1) % 2 == 0, False, None, None)
        t5 = t4 - F["WHITE_TICKS"]
        if t5 < OUT_LEN:
            hide = out["frames"].index(out_frame(t5)) >= F["HIDE_AT"]
            return ("lie0", xl, GROUND, True, hide, out_frame(t5), (xl, GROUND))
        return (None,) * 7
    # into the pit: flies right, over the lip, drops
    lip_x = PIT[0] + 6
    if t2 < 26:
        x = x0 + dir_ * t2 * 2.2; y = GROUND - (20 * t2 - t2 * t2) * 0.2
        if x > PIT[0]: y = max(y, GROUND) + (x - PIT[0]) * 0.5 if t2 > 10 else y
        return ("fly0", x, y, False, False, None, None)
    x = x0 + dir_ * 26 * 2.2; t3 = t2 - 26
    y = GROUND + 6 + t3 * 2
    if t3 < F["WHITE_TICKS"]: return ("fly0", x, y, (t3 >> 1) % 2 == 0, False, None, None)
    t5 = t3 - F["WHITE_TICKS"]
    if t5 < OUT_LEN:
        hide = out["frames"].index(out_frame(t5)) >= F["HIDE_AT"]
        return ("fly0", x, y, True, hide, out_frame(t5), (x, PIT[1] + 4))
    return (None,) * 7

frames = []
T = 140
for t in range(0, T, 2):
    im = bg0.copy(); dr = ImageDraw.Draw(im)
    dr.rectangle(PIT, fill=(14, 10, 18, 255)); dr.line((PIT[0], PIT[1], PIT[2], PIT[1]), fill=(90, 80, 90, 255))
    for a, x0, dir_, pit, delay, flip in ((A, 110, -1, False, 0, False), (B, 196, 1, True, 10, True)):
        r = knocked(max(0, t - delay), x0, dir_, pit)
        if r[0] is None: continue
        f, x, y, white, hidden, fxf, at = r
        if not hidden:
            sp = who(a, f, white, flip)
            im.alpha_composite(sp, (int(x - FT["x"]), int(y - FT["y"])))
        if fxf:
            im.alpha_composite(fx(fxf), (int(at[0] - F["FOOT"]["x"]), int(at[1] - F["FOOT"]["y"])))
    # pit front lip drawn over a falling body
    dr = ImageDraw.Draw(im); dr.rectangle((PIT[0], 222, PIT[2], 224), fill=(14, 10, 18, 255))
    frames.append(im.convert("RGB").resize((W * Z, H * Z), Image.NEAREST))
frames[0].save("docs/art/flashout.gif", save_all=True, append_images=frames[1:], duration=33, loop=0)
