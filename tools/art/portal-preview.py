# Preview for the owner: docs/art/portal-open.gif, the opening of stage 1 on its background (3x):
# the portal opens, the three heroes tumble out, then the robots come through and run off into town.
# Run by tools/art/portal.mjs (needs game/art/portal.js, heroes.js, enemies.js).
import json, re, subprocess
from PIL import Image
d = json.loads(subprocess.check_output(["node", "-e", """
Promise.all([import('./game/art/portal.js'), import('./game/art/heroes.js'), import('./game/art/enemies.js')]).then(([p, h, e]) =>
  console.log(JSON.stringify({ P: p, H: h.HEROES, E: { ape: e.ENEMIES.ape, rat: e.ENEMIES.rat, dog: e.ENEMIES.dog }, S: h.SIZE, F: h.FOOT })))"""]))
P, H, E, S, F = d["P"], d["H"], d["E"], d["S"], d["F"]
chars = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ"
Z, W, TOP = 3, 320, 147
bg = Image.open("game/art/stages/stage1-1.png").convert("RGBA").crop((0, 0, W, 224))
rgb = lambda h: tuple(int(h[k:k + 2], 16) for k in (1, 3, 5)) + (255,)

def unpack(row):
    out = []
    for n, ch in re.findall(r"(\d*)([.A-Z])", row): out += [chars.index(ch)] * (int(n) if n else 1)
    return out
cache = {}
def sprite(pal, fr, w, h, flip=False):
    im = Image.new("RGBA", (w, h)); px = im.load()
    for j, r in enumerate(fr["rows"]):
        for i, n in enumerate(unpack(r)):
            if n: px[fr["x"] + i, fr["y"] + j] = rgb(pal[n - 1])
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
def portal_pic(f):
    k = ("p", f)
    if k not in cache: cache[k] = sprite(P["PALETTE"], P["FRAMES"][f], P["SIZE"]["w"], P["SIZE"]["h"])
    return cache[k]
def who_pic(who, f):
    k = (who, f)
    if k not in cache:
        a = H.get(who) or E[who]; cache[k] = sprite(a["palette"], a["frames"][f], S["w"], S["h"])
    return cache[k]

# who, tick they come out, where they land (x, depth), then what they do
CAST = [("mike", 50, 92, 30, "stand"), ("joe", 78, 128, 52, "stand"), ("cretched", 106, 70, 62, "stand"),
        ("ape", 170, 150, 20, "run"), ("rat", 188, 120, 40, "run"), ("dog", 206, 170, 58, "run")]
AIR = 26
def actor(who, t0, tx, z, then, t):
    t -= t0
    if t < 0: return None
    sx, sy, gy = P["AT"]["x"], P["AT"]["y"] + 10, TOP + z
    hero = who in H
    if t < AIR:  # tumble out in an arc
        k = t / AIR
        x = sx + (tx - sx) * k; y = sy + (gy - sy) * k - 34 * 4 * k * (1 - k)
        f = ("jump0" if k < 0.3 else "jump1" if k < 0.7 else "jump2") if hero else "fly0"
        return (who, f, x, y, z)
    t -= AIR
    if then == "stand" or t < 10:
        if hero: f = "land0" if t < 8 else ("stand0" if (t // 30) % 2 == 0 else "stand1")
        else: f = "getup0" if t < 5 else "getup1"
        return (who, f, tx, gy, z)
    # robots run off into town
    t -= 10
    return (who, "walk%d" % ((t // 5) % 4), tx + t * 2.2, gy, z)

frames, T = [], 300
for t in range(0, T, 3):
    im = bg.copy()
    if t < 40: pf = P["ANIM"]["open"]["frames"][min(7, t // 5)]
    else:
        spit = any(0 <= t - t0 < 10 for _, t0, *_ in CAST)
        pf = P["ANIM"]["spit"]["frames"][min(1, (t % 10) // 5)] if spit else P["ANIM"]["swirl"]["frames"][(t // 5) % 8]
    pp = portal_pic(pf)
    im.paste(pp, (P["AT"]["x"] - P["CENTRE"]["x"], P["AT"]["y"] - P["CENTRE"]["y"]), pp)
    acts = [a for a in (actor(*c, t) for c in CAST) if a]
    for who, f, x, y, z in sorted(acts, key=lambda a: a[4]):
        if x > W + 50: continue
        p = who_pic(who, f); im.paste(p, (round(x - F["x"]), round(y - F["y"])), p)
    frames.append(im.convert("RGB").resize((W * Z, 224 * Z), Image.NEAREST))
frames[0].save("docs/art/portal-open.gif", save_all=True, append_images=frames[1:], duration=50, loop=0)
