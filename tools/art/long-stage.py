# One long Midjourney picture per stage (owner, 2026-12-04), instead of three 20:7 pictures. The ratio that matches
# the game is the stage length : 224 (stage 1, 1904 px: 17:2). A wider-than-tall ratio like 48:9 also works:
# scaled to the stage length the picture is then taller than 224, so:
#   - the floor (y 147 to 224 in the game, 77 px) is the bottom 77 / (L*9/48) of the picture (at length:224, 34%),
#   - the top of the picture above the game's screen is cut off (plain sky there is fine).
# Two jobs:
#   python3 tools/art/long-stage.py guide <stage length> <out.png> [ratio w:h, default length:224]
#       a template 540 px tall showing the zones, to draw a stage's layout on.
#   python3 tools/art/long-stage.py cut <picture> <floor y in the picture> <stage length> <name>
#       scales the owner's picture to the stage length with its floor line on y 147, cuts the sky above,
#       and writes game/art/stages/<name>-1..n.png in 640 px pieces (the last takes what is left),
#       plus docs/art/<name>.png. At most 128 colours, no dithering. No joins to blend: it's one picture.
import sys
from PIL import Image, ImageDraw

TOP, H = 147, 224
job = sys.argv[1]
if job == "guide":
    L, out = int(sys.argv[2]), sys.argv[3]
    rw, rh = (int(v) for v in (sys.argv[4] if len(sys.argv) > 4 else f"{L}:{H}").split(":"))
    GH = 540; GW = round(GH * rw / rh)
    tall = max(H, L * rh / rw)                 # stage-length picture height
    floor = GH * (1 - (H - TOP) / tall)        # floor line in the template
    cut = GH * (1 - H / tall)                  # above this the picture is not shown
    img = Image.new("RGB", (GW, GH), (140, 180, 220)); d = ImageDraw.Draw(img)
    d.rectangle([0, 0, GW, cut], fill=(200, 220, 240))
    d.rectangle([0, floor, GW, GH], fill=(178, 100, 62))
    d.text((12, 8), f"cut off (not shown in the game): top {cut / GH:.0%}", fill=(40, 40, 60))
    d.text((12, cut + 8), "scenery (back layer)", fill=(20, 20, 30))
    d.text((12, floor + 8), f"walkable floor: bottom {(GH - floor) / GH:.0%}", fill=(255, 255, 255))
    for x in range(0, GW, round(GW * 640 / L)): d.line([(x, 0), (x, GH)], fill=(255, 255, 255))
    img.save(out)
    print(f"{out}: cut top {cut / GH:.1%}, floor from {floor / GH:.1%} down ({(GH - floor) / GH:.1%} of the picture)")
elif job == "cut":
    src, fy, L, name = sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
    im = Image.open(src).convert("RGB"); w, h = im.size
    # sideways: the picture's width becomes L; up and down: the floor (fy..h) becomes 77 rows, the rest keeps the
    # same scale as sideways where it can, so the scenery isn't squashed
    s = L / w
    floor = im.crop((0, fy, w, h)).resize((L, H - TOP), Image.LANCZOS)
    above = im.crop((0, 0, w, fy)).resize((L, max(TOP, round(fy * s))), Image.LANCZOS)
    above = above.crop((0, above.height - TOP, L, above.height))
    pic = Image.new("RGB", (L, H)); pic.paste(above, (0, 0)); pic.paste(floor, (0, TOP))
    pic = pic.quantize(128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    n, x = 0, 0
    while x < L:
        n += 1; wd = 640 if L - x > 800 else L - x
        pic.crop((x, 0, x + wd, H)).save(f"game/art/stages/{name}-{n}.png"); x += wd
    pic.save(f"docs/art/{name}.png")
    print(f"wrote game/art/stages/{name}-1..{n}.png and docs/art/{name}.png ({L} px)")
