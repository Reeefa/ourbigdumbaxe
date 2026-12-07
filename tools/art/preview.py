# Preview pictures for the owner: docs/art/heroes-walk.gif, heroes-stand.png, heroes-moves.gif (4x).
# Run after tools/art/heroes.mjs:  python3 tools/art/preview.py
import json, re, subprocess
from PIL import Image
d = json.loads(subprocess.check_output(["node", "-e",
    "import('./game/art/heroes.js').then(m=>console.log(JSON.stringify({H:m.HEROES,W:m.SIZE.w,HH:m.SIZE.h,F:m.FOOT})))"]))
H, W, HH, F, Z = d["H"], d["W"], d["HH"], d["F"], 3
chars = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ"
BG, GROUND = (233, 228, 216), (176, 168, 144)
def unpack(row):
    out = []
    for n, ch in re.findall(r"(\d*)([.A-Z])", row): out += [chars.index(ch)] * (int(n) if n else 1)
    return out
def frame(h, f):
    im = Image.new("RGB", (W, HH), BG); px = im.load(); pal = H[h]["palette"]; fr = H[h]["frames"][f]
    for j, r in enumerate(fr["rows"]):
        for i, n in enumerate(unpack(r)):
            if n: px[fr["x"] + i, fr["y"] + j] = tuple(int(pal[n - 1][k:k + 2], 16) for k in (1, 3, 5))
    return im
def row(f):
    im = Image.new("RGB", (W * len(H), HH), BG)
    for i, h in enumerate(H): im.paste(frame(h, f(i)), (i * W, 0))
    for x in range(W * len(H)): im.putpixel((x, F["y"] + 1), GROUND)
    return im.resize((im.width * Z, HH * Z), Image.NEAREST)
WALK8 = ["walk0", "walk0m", "walk1", "walk1m", "walk2", "walk2m", "walk3", "walk3m"]
walk = [row(lambda i, t=t: WALK8[t % 8]) for t in range(16)]
walk[0].save("docs/art/heroes-walk.gif", save_all=True, append_images=walk[1:], duration=100, loop=0)
row(lambda i: "stand0").save("docs/art/heroes-stand.png")
# a reel of the moves, all three heroes together
reel = ["stand0", "standM", "slashA", "slash0", "slash1s", "slash1", "slash2", "jab0", "jab1s", "jab1", "combo0", "combo1s", "combo1", "finA", "fin0", "fin1s", "fin1", "fin2", "heavyA", "heavy0", "heavy1s", "heavy1",
        "jump0", "jump1", "jatk0", "jatk1", "jump2", "land0", "dash0", "thrust0", "back0", "back1", "cast0", "cast0", "cast1",
        "hurt0", "fly0", "lie0", "lie0", "getup0", "getup1", "grab0", "hold0", "throw0", "mount0", "ride0", "win0", "win0"]
moves = [row(lambda i, f=f: f) for f in reel]
moves[0].save("docs/art/heroes-moves.gif", save_all=True, append_images=moves[1:], duration=260, loop=0)
print("wrote docs/art/heroes-walk.gif, heroes-stand.png and heroes-moves.gif")

# enemies: docs/art/enemies-walk.gif and enemies-moves.gif (run after tools/art/enemies.mjs)
E = json.loads(subprocess.check_output(["node", "-e", "import('./game/art/enemies.js').then(m=>console.log(JSON.stringify(m.ENEMIES)))"]))
H = {k: v for k, v in E.items() if v.get("group") != "local" and v["kind"] in ("soldierA", "soldierB", "thrower")}
walk = [row(lambda i, t=t: WALK8[t % 8]) for t in range(16)]
walk[0].save("docs/art/enemies-walk.gif", save_all=True, append_images=walk[1:], duration=100, loop=0)
reel = ["stand0", "standM", "stand1", "swingA0", "swingA1s", "swingA1", "swingB0", "swingB1s", "swingB1", "close0", "close1s", "close1", "dash0", "dash0",
        "hurt0", "hurt0", "fly0", "lie0", "lie0", "getup0", "getupM", "getup1", "getupN", "thrown0", "lie0", "held0", "mount0", "ride0"]
moves = [row(lambda i, f=f: f) for f in reel]
moves[0].save("docs/art/enemies-moves.gif", save_all=True, append_images=moves[1:], duration=260, loop=0)
print("wrote docs/art/enemies-walk.gif and enemies-moves.gif")

# the whole cast standing, and the locals' own moves: docs/art/enemies-cast.png, enemies-locals.gif
def strip(ids, f, z=3):
    H.clear(); H.update(E)
    im = Image.new("RGB", (W * len(ids), HH), BG)
    for i, h in enumerate(ids):
        fr = f(h) if callable(f) else f
        if fr in E[h]["frames"]:
            im.paste(frame(h, fr), (i * W, 0))
    for x in range(W * len(ids)): im.putpixel((x, F["y"] + 1), GROUND)
    return im.resize((im.width * z, HH * z), Image.NEAREST)
mascots = [k for k, v in E.items() if v.get("group") != "local" and v["kind"] in ("soldierA", "soldierB", "thrower")]
aliens = [k for k, v in E.items() if v["kind"] in ("hulk", "tallSoldier", "smallFighter", "knight")]
locals_ = [k for k, v in E.items() if v.get("group") == "local"]
rows = [strip(mascots + aliens, "stand0")] + [strip(locals_[i:i + 9], "stand0") for i in range(0, len(locals_), 9)]
sheet = Image.new("RGB", (max(r.width for r in rows), sum(r.height for r in rows)), BG)
y = 0
for r in rows: sheet.paste(r, (0, y)); y += r.height
sheet.save("docs/art/enemies-cast.png")
reel = ["stand0", "swingA0", "swingA1s", "swingA1", "hurt0", "fly0", "lie0", "lie0", "dazed0", "dazed1", "dazed0", "dazed1", "getup0", "getup1", "stand0", "cheer0", "cheer1", "cheer0", "cheer1"]
fr = [strip(locals_[:6], f, 2) for f in reel]
fr[0].save("docs/art/enemies-locals.gif", save_all=True, append_images=fr[1:], duration=240, loop=0)
# the owner's third sheet (2026-12-06): the newest locals, every one through the same reel
third = locals_[15:]
fr = [strip(third[:9], f, 2) for f in reel]
fr2 = [strip(third[9:], f, 2) for f in reel]
both_ = []
for a, b in zip(fr, fr2):
    im = Image.new("RGB", (max(a.width, b.width), a.height + b.height), BG); im.paste(a, (0, 0)); im.paste(b, (0, a.height)); both_.append(im)
both_[0].save("docs/art/enemies-locals3.gif", save_all=True, append_images=both_[1:], duration=240, loop=0)
print("wrote docs/art/enemies-cast.png and enemies-locals.gif")

# beasts: docs/art/beasts-walk.gif (all three walking, then attacking), run after tools/art/beasts.mjs
B = json.loads(subprocess.check_output(["node", "-e", "import('./game/art/beasts.js').then(m=>console.log(JSON.stringify({B:m.BEASTS,S:m.SIZE,F:m.FOOT})))"]))
BW, BH, BF = B["S"]["w"], B["S"]["h"], B["F"]
def bframe(b, f):
    im = Image.new("RGB", (BW, BH), BG); px = im.load(); pal = B["B"][b]["palette"]; fr = B["B"][b]["frames"][f]
    for j, r in enumerate(fr["rows"]):
        for i, n in enumerate(unpack(r)):
            if n: px[fr["x"] + i, fr["y"] + j] = tuple(int(pal[n - 1][k:k + 2], 16) for k in (1, 3, 5))
    for x in range(BW): px[x, BF["y"] + 1] = GROUND
    return im
seq = [["walk0", "walk0m", "walk1", "walk1m", "walk2", "walk2m", "walk3", "walk3m"][t % 8] for t in range(16)] + ["atk0", "atk0", "atk1", "atk1", "atk1", "atk2", "stand0", "stand1", "stand2", "look0", "look0", "stand0"]
fr = []
for f in seq:
    im = Image.new("RGB", (BW * 3, BH), BG)
    for i, b in enumerate(B["B"]): im.paste(bframe(b, f), (i * BW, 0))
    fr.append(im.resize((im.width * 3, BH * 3), Image.NEAREST))
fr[0].save("docs/art/beasts-walk.gif", save_all=True, append_images=fr[1:], duration=150, loop=0)
print("wrote docs/art/beasts-walk.gif")
