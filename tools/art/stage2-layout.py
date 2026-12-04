# Layout pictures for the owner's Midjourney: stage 2, riverside and market (owner, 2026-12-04).
# Three sections: 640x224, 640x224 and 672x224 (stage 2 is 1952 px). Pictures 2 and 3 start 160 px early
# (the end of the one before); picture 3 is 832x224 (26:7).
# Writes docs/art/requests/axe-stage2-<n>-layout-blurred.png (1920x672, upload as the image prompt)
# and axe-stage2-<n>-layout-guide.png (1280x448, zones named). The street (y 147 down) stays plain.
# Each section's left quarter repeats the end of the one before so the joins match.
# Run: python3 tools/art/stage2-layout.py
from PIL import Image, ImageDraw, ImageFilter

W, H, TOP, WHOLE = 640, 224, 147, 1952 + 160
img = Image.new("RGB", (WHOLE, H))
d = ImageDraw.Draw(img)

# early morning sky: pale gold low, soft blue high
for y in range(H):
    k = y / 120
    c = tuple(int(a + (b - a) * min(1, k)) for a, b in zip((118, 164, 214), (246, 214, 160)))
    d.line([(0, y), (WHOLE, y)], fill=c)
# far bank: low green hills
import math
for x in range(WHOLE):
    h = 92 + 8 * math.sin(x / 90) + 4 * math.sin(x / 31)
    d.line([(x, h), (x, 112)], fill=(112, 140, 92))
# the river: a band across the middle, wider in section 3 (the ferry landing)
for x in range(WHOLE):
    top = 110 if x < 1300 else 106
    d.line([(x, top), (x, 140)], fill=(92, 134, 150))
    d.line([(x, top), (x, top + 2)], fill=(170, 200, 206))
# near bank edge just above the street
d.rectangle([0, 138, WHOLE, TOP - 1], fill=(150, 112, 70))
# street: red-brown packed earth, planks in the last section
d.rectangle([0, TOP, WHOLE, H], fill=(178, 100, 62))
d.rectangle([1340, TOP, WHOLE, H], fill=(150, 110, 70))
for x in range(1340, WHOLE, 22):
    d.line([(x, TOP), (x, H)], fill=(120, 86, 54), width=2)

def canoe(x, y, w):
    d.polygon([(x, y), (x + w, y), (x + w - 8, y + 6), (x + 8, y + 6)], fill=(90, 56, 34))
def stall(x, w, roof):
    d.rectangle([x, 112, x + w, 140], fill=(150, 104, 60))
    d.polygon([(x - 6, 112), (x + w + 6, 112), (x + w, 98), (x, 98)], fill=roof)
    for i in range(4):
        d.ellipse([x + 6 + i * (w - 12) // 4, 124, x + 14 + i * (w - 12) // 4, 132], fill=[(230, 140, 40), (200, 60, 40), (240, 200, 60), (120, 170, 60)][i])
def umbrella(x, col):
    d.line([(x, 100), (x, 140)], fill=(60, 40, 30), width=2)
    d.pieslice([x - 26, 84, x + 26, 116], 180, 360, fill=col)
def tree(x, w, h):
    d.rectangle([x - 5, 140 - h, x + 5, 140], fill=(100, 76, 60))
    d.ellipse([x - w // 2, 140 - h - 40, x + w // 2, 140 - h + 14], fill=(70, 110, 60))
def reeds(x, w):
    for i in range(0, w, 4):
        d.line([(x + i, 140), (x + i + 2, 108 - (i * 7) % 18)], fill=(110, 150, 70), width=2)
        d.ellipse([x + i, 104 - (i * 7) % 18, x + i + 5, 110 - (i * 7) % 18], fill=(150, 130, 70))

# ---- section 1 (x 0-639): a path down to the river, reeds, a jetty and fishing canoes ----
reeds(0, 120)
d.rectangle([150, 120, 330, 128], fill=(130, 96, 60))                  # jetty
for x in range(156, 330, 24): d.line([(x, 128), (x, 142)], fill=(90, 66, 40), width=3)
canoe(200, 112, 70); canoe(360, 116, 90); canoe(470, 113, 60)
tree(560, 110, 30)                                                       # a big shade tree
d.rectangle([590, 118, 640, 140], fill=(200, 170, 120))                  # first sheds of the market
# ---- section 2 (x 640-1279): the waterfront market ----
stall(660, 70, (40, 120, 170)); umbrella(770, (220, 70, 50)); stall(810, 80, (230, 180, 50))
for x in range(910, 990, 12): d.line([(x, 104), (x, 140)], fill=(110, 80, 50), width=2)   # fish drying racks
d.line([(906, 106), (994, 106)], fill=(110, 80, 50), width=3)
tree(1040, 130, 40)                                                      # mango tree
stall(1090, 70, (60, 150, 90)); umbrella(1200, (240, 160, 40))
for i in range(5): d.ellipse([1230 + i * 9, 130, 1240 + i * 9, 140], fill=(190, 150, 90))  # baskets
# ---- section 3 (x 1280-1951): the ferry landing (end fight on the planks) ----
d.rectangle([1300, 84, 1420, 140], fill=(170, 160, 150))                 # tin-roofed warehouse
d.polygon([(1292, 86), (1428, 86), (1410, 72), (1310, 72)], fill=(150, 156, 164))
d.rectangle([1340, 110, 1380, 140], fill=(70, 60, 56))
d.rectangle([1500, 96, 1740, 126], fill=(230, 230, 220))                 # the ferry, moored
d.rectangle([1520, 82, 1600, 96], fill=(200, 60, 50))
d.polygon([(1500, 126), (1740, 126), (1720, 136), (1520, 136)], fill=(60, 80, 110))
for x in range(1480, 1900, 40): d.rectangle([x, 128, x + 6, 146], fill=(100, 76, 50))   # landing posts
tree(1880, 100, 36)

sections = [(0, 640), (640, 1280), (1280, 1952)]
for n, (a, b) in enumerate(sections, 1):
    # each picture is 640 wide at 20:7 for Midjourney; the third covers 672 (its picture is cut wider later)
    left = max(0, a - (160 if n > 1 else 0))
    cw = 640 if n < 3 else 832   # the third picture is 832 wide (26:7), not squashed
    crop = img.crop((left, 0, left + cw, H))
    guide = crop.resize((cw * 2, 448), Image.NEAREST); g = ImageDraw.Draw(guide)
    g.text((10, 8), "sky + far bank (far layer)", fill=(20, 20, 30))
    g.text((10, 230), "river, boats, stalls (back layer, behind the fight)", fill=(240, 240, 240))
    g.rectangle([2, TOP * 2 + 2, cw * 2 - 3, 445], outline=(255, 255, 255))
    g.text((10, TOP * 2 + 8), "walkable street (heroes fight here)", fill=(240, 240, 240))
    if n > 1: g.line([(320, 0), (320, 448)], fill=(255, 255, 255)); g.text((326, 30), "end of section %d" % (n - 1), fill=(20, 20, 30))
    guide.save("docs/art/requests/axe-stage2-%d-layout-guide.png" % n)
    crop.resize((cw * 3, 672), Image.LANCZOS).filter(ImageFilter.GaussianBlur(14)).save("docs/art/requests/axe-stage2-%d-layout-blurred.png" % n)
img.crop((0, 0, 1952, H)).resize((1952, H)).save("docs/art/requests/axe-stage2-whole-layout.png")
print("wrote docs/art/requests/axe-stage2-{1,2,3}-layout-blurred.png and -guide.png")
