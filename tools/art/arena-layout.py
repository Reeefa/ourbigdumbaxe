# Layout for the owner's Midjourney: the duel arena (owner, 2026-12-04): inside the pizza restaurant, the
# furniture messily pushed aside to make a street-brawl arena. One screen, 320x224, never scrolls; the floor
# from y 147 down stays clear. Writes docs/art/requests/axe-arena-layout-blurred.png (960x672) and -guide.png.
# Run: python3 tools/art/arena-layout.py
from PIL import Image, ImageDraw, ImageFilter
W, H, TOP = 320, 224, 147
img = Image.new("RGB", (W, H)); d = ImageDraw.Draw(img)
d.rectangle([0, 0, W, TOP], fill=(150, 60, 50))                   # red painted back wall
d.rectangle([0, 96, W, TOP], fill=(220, 200, 150))                # wainscot
for x in range(0, W, 10): d.line([(x, 96), (x, TOP)], fill=(190, 170, 120))
d.rectangle([110, 26, 210, 96], fill=(60, 20, 40))                # the animatronics' little show stage
d.rectangle([110, 26, 210, 34], fill=(240, 190, 60))
d.rectangle([114, 34, 158, 96], fill=(170, 30, 40)); d.rectangle([162, 34, 206, 96], fill=(170, 30, 40))  # curtains
d.rectangle([100, 96, 220, 112], fill=(90, 50, 30))
for x, c in ((20, (60, 120, 200)), (50, (230, 90, 60))):          # arcade cabinets, left
    d.rectangle([x, 60, x + 22, 120], fill=(30, 30, 40)); d.rectangle([x + 4, 66, x + 18, 80], fill=c)
d.rectangle([236, 50, 310, 110], fill=(200, 200, 190))            # counter and pizza oven, right
d.rectangle([252, 60, 292, 90], fill=(80, 40, 30)); d.ellipse([260, 70, 284, 86], fill=(250, 150, 50))
for x, y in ((6, 112), (60, 118), (86, 124), (226, 116), (270, 120), (300, 108)):   # tables and chairs piled up
    d.rectangle([x, y, x + 26, y + 6], fill=(240, 240, 230)); d.line([(x + 4, y + 6), (x + 2, TOP + 2)], fill=(60, 60, 60), width=2)
    d.line([(x + 22, y + 6), (x + 24, TOP + 2)], fill=(60, 60, 60), width=2)
d.polygon([(70, 104), (96, 98), (100, 122), (74, 128)], fill=(240, 240, 230))     # a table on its side
for i, x in enumerate(range(30, 300, 70)): d.rectangle([x, 8, x + 20, 22], fill=[(240, 200, 60), (90, 170, 220), (240, 120, 160), (120, 200, 120)][i % 4])  # posters
for j in range(TOP, H, 12):                                         # black and white checker floor
    for i in range(0, W, 12): d.rectangle([i, j, i + 11, j + 11], fill=(235, 230, 220) if (i // 12 + j // 12) % 2 else (40, 36, 40))
guide = img.resize((640, 448), Image.NEAREST); g = ImageDraw.Draw(guide)
g.text((8, 6), "back wall: the animatronics' stage, posters, arcade games, counter and oven", fill=(255, 255, 255))
g.text((8, 250), "furniture pushed aside, piled at the back and sides", fill=(30, 30, 30))
g.rectangle([2, TOP * 2 + 2, 637, 445], outline=(255, 60, 60), width=2)
g.text((8, TOP * 2 + 8), "clear floor: the fight", fill=(255, 60, 60))
guide.save("docs/art/requests/axe-arena-layout-guide.png")
img.resize((960, 672), Image.LANCZOS).filter(ImageFilter.GaussianBlur(10)).save("docs/art/requests/axe-arena-layout-blurred.png")
print("wrote docs/art/requests/axe-arena-layout-blurred.png and -guide.png")
