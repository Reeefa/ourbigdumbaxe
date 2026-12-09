# Fits an owner's Midjourney stage picture to the stage's terrain (owner 2026-12-08: "fix the mistakes in post").
# The picture is scaled to the stage's length x 224 (the game's size), then:
#   warp   pieces of the picture slid and stretched sideways so its buildings sit over their terrain
#          [(from x0, from x1, to x0, to x1), ...]; a piece can be used twice (a second house), or left out
#   ops    paint-overs at the game's size, in order, all sampled from the picture itself so the style holds:
#     tile    [x0, y0, x1, y1] filled with a patch of the picture tiled (a floor, a wall)
#     ledge   a raised block exactly where the terrain has one: its top (y 147 + z - h) and its front face
#     dip     a lowered floor (h < 0): the back wall, then the lower floor
#     pit / water   a hole at the terrain's spot
#     sign    a sign's words repainted (Midjourney misspells)
#     copy    a patch moved (clone stamp)
#     water   "fill": [r,g,b] paints water where the picture has none (ripples, "shine")
#     src     a patch of the unwarped picture pasted 1:1 (no stretch)
# Then 128 colours, no dithering, cut in 640 px pieces: game/art/stages/<stage>-<n>.png, whole: docs/art/stage<n>.png.
# Run: python3 tools/art/fit-stage.py <stage n> [--check]   (settings: tools/art/fit-stages.json)
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

TOP, H = 147, 224
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf"
n = int(sys.argv[1]); check = "--check" in sys.argv
CFG = json.load(open("tools/art/fit-stages.json"))[str(n)]
info = json.loads(subprocess.check_output(["node", "-e", f"import('{os.path.abspath('game/data/stages.js')}').then(m=>console.log(JSON.stringify({{length:m.STAGES[{n}].length,terrain:m.STAGES[{n}].terrain||{{}}}})))"]))
L, T = info["length"], info["terrain"]

src = Image.open(CFG["picture"]).convert("RGB").resize((L, H), Image.LANCZOS)
pic = Image.new("RGB", (L, H))
for s0, s1, d0, d1 in CFG.get("warp", [[0, L, 0, L]]):
    pic.paste(src.crop((s0, 0, s1, H)).resize((d1 - d0, H), Image.LANCZOS), (d0, 0))
base = pic.copy()                                   # patches are sampled from the warped picture before paint-overs
d = ImageDraw.Draw(pic)

def patch(r): return base.crop(tuple(r))
def tile_box(box, r, shade=1.0):
    x0, y0, x1, y1 = (int(v) for v in box)
    if x1 <= x0 or y1 <= y0: return
    p = patch(r)
    if shade != 1.0: p = p.point(lambda v: int(v * shade))
    out = Image.new("RGB", (x1 - x0, y1 - y0))
    for y in range(0, y1 - y0, p.height):
        for x in range(0, x1 - x0, p.width): out.paste(p, (x, y))
    pic.paste(out, (x0, y0))
def mix(a, b, k): return tuple(int(x + (y - x) * k) for x, y in zip(a, b))
def avg(r):
    p = patch(r).resize((1, 1), Image.BOX); return p.getpixel((0, 0))

for op in CFG.get("ops", []):
    k = op["op"]
    if k == "tile":
        tile_box(op["box"], op["from"], op.get("shade", 1.0))
    elif k == "lift":             # move part of the picture up (a shop row onto a raised sidewalk)
        x0, y0, x1, y1 = op["box"]; dy = op["dy"]; part = pic.crop((x0, y0, x1, y1)); pic.paste(part, (x0, y0 - dy))
    elif k == "steps":            # a stair: n steps from y0 (left, low) up to y1 (right, high) across x0-x1
        x0, x1, yl, yh, nst = op["x"][0], op["x"][1], op["low"], op["high"], op["n"]
        tread, riser = avg(op["from"]), mix(avg(op["from"]), (0, 0, 0), 0.45)
        sw, sh = (x1 - x0) / nst, (yl - yh) / nst
        tex = op.get("tex")                                                     # a stone patch: textured steps
        if op.get("depth"):                                                     # seen from the front: each step a tread
            dep, ttex = op["depth"], op.get("treadTex", tex)                    # band `depth` deep, its side face below
            for i in range(nst):
                sx, ex = int(x0 + i * sw), (int(x0 + (i + 1) * sw) if i < nst - 1 else x1)
                ty = int(round(yh + (nst - 1 - i) * (yl - dep - yh) / nst)); fy = ty + dep  # tread back, front edge
                tile_box((sx, fy, ex, yl + 1), tex, op.get("texShade", 0.8))    # the side face, down to the floor
                tile_box((sx, ty, ex, fy), ttex, op.get("treadShade", 1.0))
                d.line([(sx, ty), (ex - 1, ty)], fill=mix(tread, (0, 0, 0), 0.5))         # the riser's shadow behind
                d.line([(sx, fy), (ex - 1, fy)], fill=mix(tread, (255, 255, 255), 0.35))  # the nosing catches light
                d.line([(sx, fy + 1), (ex - 1, fy + 1)], fill=mix(tread, (0, 0, 0), 0.2))
                if i: tile_box((sx, ty, sx + 2, fy + 1), ttex, 0.7)             # the riser, edge on
            d.line([(x0, yl), (x1 - 1, yl)], fill=mix(riser, (0, 0, 0), 0.4))
            continue
        for i in range(nst):
            sx, sy = int(x0 + i * sw), int(yl - (i + 1) * sh)
            if tex:
                tile_box((sx, sy, x1, yl + 1), tex, op.get("texShade", 1.0) * (1 - 0.18 * (nst - i) / nst))
                tile_box((sx, sy + 2, sx + 2, yl + 1), tex, 0.55)              # the step's riser end, in shadow
            else:
                d.rectangle([sx, sy, x1 - 1, yl], fill=mix(tread, (0, 0, 0), 0.1 * (nst - i) / nst))
            d.line([(sx, sy), (x1 - 1, sy)], fill=mix(tread, (255, 255, 255), 0.3))
            d.line([(sx, sy + 1), (x1 - 1, sy + 1)], fill=mix(tread, (255, 255, 255), 0.12))
            d.line([(sx, sy), (sx, yl)], fill=riser)
        d.line([(x0, yl), (x1 - 1, yl)], fill=mix(riser, (0, 0, 0), 0.4))       # the foot
    elif k == "tracks":           # railway tracks sunk below a platform: ballast, sleepers, two rails
        x0, y0, x1, y1 = op["box"]
        for y in range(y0, y1): d.line([(x0, y), (x1 - 1, y)], fill=mix((40, 36, 34), (70, 64, 58), (y - y0) / max(1, y1 - y0)))
        for x in range(x0 + 3, x1, 9): d.rectangle([x, y0 + 8, x + 4, y1 - 4], fill=(78, 60, 44))
        for ry in (y0 + 10, y1 - 8):
            d.line([(x0, ry), (x1 - 1, ry)], fill=(170, 170, 176)); d.line([(x0, ry + 1), (x1 - 1, ry + 1)], fill=(70, 70, 76))
        d.rectangle([x0, y0, x1 - 1, y0 + 4], fill=(18, 16, 16))
    elif k == "speckle":          # ground with no repeats: every pixel picked at random from a patch of the picture
        import random; rnd = random.Random(op["box"][0]); x0, y0, x1, y1 = op["box"]
        pal = list(patch(op["from"]).get_flattened_data()); sh = op.get("shade", 1.0)
        mean = avg(op["from"]); pal = [mix(c, mean, op.get("calm", 0.6)) for c in pal]
        for y in range(y0, y1):
            dk = 1 - op.get("deepen", 0) * (y - y0) / max(1, y1 - y0)
            for x in range(x0, x1):
                c = rnd.choice(pal); pic.putpixel((x, y), tuple(int(v * sh * dk) for v in c))
    elif k == "rect":             # a plain line or block of colour (a platform's yellow edge)
        d.rectangle(op["box"], fill=tuple(op["fill"]))
    elif k == "src":              # a patch of the unwarped picture pasted 1:1 (rebuild a stretched spot)
        x, y, x1, y1 = op["from"]; pic.paste(src.crop((x, y, x1, y1)), tuple(op["to"]))
    elif k == "copy":
        x, y, x1, y1 = op["from"]; pic.paste(base.crop((x, y, x1, y1)), tuple(op["to"]))
    elif k == "ledge":            # a raised block: top tiled with `top`, front face with `face`
        x0, x1, z0, z1, h = op["x"][0], op["x"][1], op["z"][0], op["z"][1], op["h"]
        ty0, ty1, fy1 = TOP + z0 - h, TOP + z1 - h, TOP + z1
        if op.get("top"): tile_box((x0, ty0, x1, ty1), op["top"], op.get("topShade", 1.0))
        tile_box((x0, ty1, x1, fy1), op["face"], op.get("faceShade", 0.85))
        edge = op.get("edge") or mix(avg(op["face"]), (0, 0, 0), 0.6)
        lit = mix(avg(op["top"] if op.get("top") else op["face"]), (255, 255, 255), 0.35)
        d.line([(x0, ty1), (x1 - 1, ty1)], fill=lit)                           # front edge of the top, lit
        d.line([(x0, ty1 + 1), (x1 - 1, ty1 + 1)], fill=edge)                  # under it, the face's dark lip
        if op.get("sides", True):
            for sx in (x0, x1 - 1): d.line([(sx, ty0 if op.get("top") else ty1), (sx, fy1)], fill=edge)
        d.line([(x0, fy1), (x1 - 1, fy1)], fill=mix(edge, (0, 0, 0), 0.4))      # its foot on the street
        sh = Image.new("RGBA", (x1 - x0, 3), (0, 0, 0, 70)); pic.paste(sh, (x0, fy1 + 1), sh)
    elif k == "dip":              # a lowered floor across depth z0-z1: back wall from y 147 + z0, floor below it
        x0, x1, z0, h = op["x"][0], op["x"][1], op["z"][0], -op["h"]
        wy0, wy1 = TOP + z0, TOP + z0 + h
        wall = op.get("wall") or [x0, wy0, x1, wy1]                             # no wall patch: the picture's own
        if op.get("wall"): tile_box((x0, wy0, x1, wy1), op["wall"], op.get("wallShade", 0.8))
        tile_box((x0, wy1, x1, H), op["floor"], op.get("floorShade", 0.9))
        edge = mix(avg(wall), (0, 0, 0), 0.6)
        if op.get("wall"): d.line([(x0, wy0), (x1 - 1, wy0)], fill=mix(avg(wall), (255, 255, 255), 0.3))
        d.line([(x0, wy1), (x1 - 1, wy1)], fill=edge)
        sh = Image.new("RGBA", (x1 - x0, 4), (0, 0, 0, 90)); pic.paste(sh, (x0, wy1 + 1), sh)
        for sx, side in ((x0, 1), (x1 - 1, -1)):                               # the cut's ends: a wall down
            if op.get("ends", True):
                tile_box((min(sx, sx + side * 6), wy0, max(sx, sx + side * 6) + 1, H), wall, 0.7)
                d.line([(sx + side * 6, wy0), (sx + side * 6, H)], fill=edge)
    elif k in ("pit", "water"):
        x0, x1, z0, z1 = op["x"][0], op["x"][1], op["z"][0], op["z"][1]; lift = op.get("lift", 0)
        y0, y1 = TOP + z0 - lift, min(H, TOP + z1 - lift + op.get("past", 6))
        if k == "pit":
            rim = op.get("rim") and avg(op["rim"])
            for y in range(y0, y1):                                             # far wall dimly lit, then black
                t = (y - y0) / max(1, y1 - y0)
                c = mix(op.get("lit", (46, 40, 44)), (8, 7, 9), min(1, t * 2.2))
                d.line([(x0, y), (x1 - 1, y)], fill=c)
            if op.get("wall"): tile_box((x0, y0, x1, y0 + op.get("wallH", 6)), op["wall"], 0.45)
            if rim: d.line([(x0, y0), (x1 - 1, y0)], fill=mix(rim, (255, 255, 255), 0.25))
            for sx in (x0, x1 - 1): d.line([(sx, y0), (sx, y1)], fill=(20, 18, 20))
        elif op.get("fill"):                                                     # no water in the picture: paint it
            import random; rnd = random.Random(x0 * 13 + y0); deep, lite = op["fill"], op.get("shine", (170, 200, 210))
            for y in range(y0, y1):                                             # darker under the bank, lighter out front
                t = (y - y0) / max(1, y1 - y0); d.line([(x0, y), (x1 - 1, y)], fill=mix(mix(deep, (0, 0, 0), 0.35), deep, min(1, t * 1.6)))
            for _ in range((x1 - x0) * (y1 - y0) // 40):                         # ripples: short light dashes
                rx, ry = rnd.randrange(x0 + 2, x1 - 6), rnd.randrange(y0 + 3, y1); rl = rnd.choice((2, 3, 4, 5))
                d.line([(rx, ry), (rx + rl, ry)], fill=mix(deep, lite, 0.35 + 0.4 * (ry - y0) / max(1, y1 - y0)))
            d.line([(x0, y0), (x1 - 1, y0)], fill=mix(deep, (0, 0, 0), 0.55))
            d.line([(x0, y0 + 1), (x1 - 1, y0 + 1)], fill=mix(deep, lite, 0.5))
        else:
            tile_box((x0, y0, x1, y1), op["from"], op.get("shade", 0.9))
            d.line([(x0, y0), (x1 - 1, y0)], fill=mix(avg(op["from"]), (0, 0, 0), 0.45))
            d.line([(x0, y0 + 1), (x1 - 1, y0 + 1)], fill=mix(avg(op["from"]), (255, 255, 255), 0.4))
        if op.get("ragged"):                                                    # broken edges: the street bites in
            import random; rnd = random.Random(x0 * 7 + y0); road = op["ragged"]; bite = op.get("bite", 3)
            for x in range(x0, x1, 2):
                k = rnd.choice([0, 1, 1] + list(range(2, bite + 1))); pic.paste(base.crop((road[0] + (x - x0) % 30, road[1], road[0] + (x - x0) % 30 + 2, road[1] + k)), (x, y0))
            for y in range(y0, y1, 2):
                for sx, dr in ((x0, 1), (x1 - 3, -1)):
                    k = rnd.choice([0] + list(range(1, bite + 1)))
                    if k: pic.paste(base.crop((road[0], road[1], road[0] + k, road[1] + 2)), (sx if dr > 0 else x1 - k, y))
    elif k == "sign":             # repaint a sign: plain board, then the words in a hard-edged bold face
        x0, y0, x1, y1 = op["box"]
        d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=tuple(op["bg"]))
        if op.get("border"): d.rectangle([x0, y0, x1 - 1, y1 - 1], outline=tuple(op["border"]))
        lines = op["text"].split("\n"); lh = (y1 - y0 - 2) / len(lines)
        for i, line in enumerate(lines):
            size = int(lh * 1.25)
            while size > 5:
                f = ImageFont.truetype(FONT, size); bb = d.textbbox((0, 0), line, font=f)
                if bb[2] - bb[0] <= x1 - x0 - 4 and bb[3] - bb[1] <= lh - 1: break
                size -= 1
            bb = d.textbbox((0, 0), line, font=f); tw, th = bb[2] - bb[0], bb[3] - bb[1]
            tx, ty = x0 + (x1 - x0 - tw) / 2 - bb[0], y0 + 1 + i * lh + (lh - th) / 2 - bb[1]
            img = Image.new("L", pic.size, 0); ImageDraw.Draw(img).text((tx, ty), line, font=f, fill=255)
            img = img.point(lambda v: 255 if v > 110 else 0)
            if op.get("shadow"): pic.paste(tuple(op["shadow"]), (1, 1), img)
            pic.paste(tuple(op["fg"]), (0, 0), img)
    elif k == "fade":             # soften a seam: cross-fade `w` px either side of x
        x, w = op["x"], op.get("w", 4)
        for i in range(-w, w):
            t = (i + w) / (2 * w); a = pic.crop((x - w - 1, 0, x - w, H)); b = pic.crop((x + w, 0, x + w + 1, H))
            pic.paste(Image.blend(a, b, t), (x + i, 0))

out = pic.quantize(128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
if check:
    path = f"/tmp/claude-0/s/231172811789/scratchpad/fit/stage{n}-fitted.png"
    out.save(path); print(path)
else:
    os.makedirs("game/art/stages", exist_ok=True)
    for f in os.listdir("game/art/stages"):
        if f.startswith(f"stage{n}-"): os.remove(f"game/art/stages/{f}")
    names, x = [], 0
    while x < L:
        wd = 640 if L - x > 800 else L - x
        names.append(f"stage{n}-{len(names) + 1}.png"); out.crop((x, 0, x + wd, H)).save(f"game/art/stages/{names[-1]}"); x += wd
    out.save(f"docs/art/stage{n}.png"); print(f"stage {n}: {', '.join(names)} ({L} px)")
