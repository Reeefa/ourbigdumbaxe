# Layout pictures for the owner's Midjourney: stage 3, across the river by ferry (owner, 2026-12-04).
# Stage 3 is 1408 px: three 640x224 pictures covering x 0-640, 480-1120 and 960-1600 (each starts with the
# end of the one before), cut to 1408. Section 1: on the ferry's deck mid-river; section 2: the ferry docks at
# the far bank landing; section 3: the fishing village, end fight (four stalkers) in its square.
# Writes docs/art/requests/axe-stage3-<n>-layout-blurred.png (1920x672) and -guide.png (1280x448).
# Run: python3 tools/art/stage3-layout.py
import math
from PIL import Image, ImageDraw, ImageFilter

H, TOP, WHOLE = 224, 147, 1600
img = Image.new("RGB", (WHOLE, H)); d = ImageDraw.Draw(img)
for y in range(H):  # bright late-morning sky
    k = min(1, y / 120); d.line([(0, y), (WHOLE, y)], fill=tuple(int(a + (b - a) * k) for a, b in zip((96, 150, 220), (200, 224, 236))))
for x in range(WHOLE):  # far hills, then the river
    h = 96 + 8 * math.sin(x / 80) + 3 * math.sin(x / 23)
    d.line([(x, h), (x, 112)], fill=(104, 136, 88))
    d.line([(x, 112), (x, 146)], fill=(86, 130, 150))
# ---- section 1 (0-640) and into 2: the ferry deck is the floor; a railing and the cabin behind ----
d.rectangle([0, TOP, 900, H], fill=(196, 188, 176))          # deck plates
for x in range(0, 900, 32): d.line([(x, TOP), (x, H)], fill=(160, 152, 140))
d.rectangle([0, 128, 900, 146], fill=(230, 230, 222))         # railing
for x in range(0, 900, 16): d.line([(x, 128), (x, 146)], fill=(150, 60, 50), width=2)
d.rectangle([120, 70, 380, 128], fill=(236, 236, 228)); d.rectangle([140, 82, 360, 96], fill=(80, 120, 150))  # cabin
d.rectangle([180, 50, 300, 70], fill=(196, 64, 52))           # wheelhouse
d.rectangle([520, 96, 540, 128], fill=(60, 60, 64))           # funnel / mast
for x in (430, 600, 700): d.ellipse([x, 104, x + 50, 128], fill=(150, 120, 80))   # crates and sacks
# ---- the far bank comes close: landing at ~ 900-1000 ----
d.rectangle([880, 118, 1010, 146], fill=(120, 90, 60))        # landing jetty
d.rectangle([900, TOP, 1010, H], fill=(140, 104, 70))         # ramp boards
for x in range(900, 1010, 14): d.line([(x, TOP), (x, H)], fill=(110, 80, 52), width=2)
# ---- section 3: fishing village on the bank (sand and earth floor) ----
d.rectangle([1010, TOP, WHOLE, H], fill=(206, 170, 120))
d.rectangle([1010, 120, WHOLE, 146], fill=(186, 150, 100))
for x in (1040, 1150, 1300, 1460):                           # huts on stilts, thatched
    d.rectangle([x, 92, x + 70, 124], fill=(170, 130, 86)); d.polygon([(x - 8, 94), (x + 35, 66), (x + 78, 94)], fill=(196, 168, 96))
    for sx in (x + 6, x + 60): d.line([(sx, 124), (sx, 140)], fill=(100, 70, 44), width=3)
for x in range(1230, 1290, 6): d.line([(x, 100), (x + 3, 140)], fill=(120, 110, 90))   # nets drying on poles
d.line([(1226, 100), (1294, 100)], fill=(100, 70, 44), width=3)
d.rectangle([1390, 70, 1400, 140], fill=(100, 76, 60)); d.ellipse([1340, 40, 1450, 96], fill=(70, 116, 60))  # big tree over the square
for x in (1110, 1540): d.polygon([(x, 136), (x + 60, 136), (x + 52, 144), (x + 8, 144)], fill=(110, 70, 40))   # canoes pulled up
starts = [0, 480, 960]
for n, a in enumerate(starts, 1):
    crop = img.crop((a, 0, a + 640, H))
    guide = crop.resize((1280, 448), Image.NEAREST); g = ImageDraw.Draw(guide)
    g.text((10, 8), "sky + far bank (far layer)", fill=(20, 20, 30))
    g.rectangle([2, TOP * 2 + 2, 1277, 445], outline=(255, 255, 255))
    g.text((10, TOP * 2 + 8), ["ferry deck (heroes fight here)", "deck, then the landing ramp (heroes fight here)", "village sand (end fight here)"][n - 1], fill=(30, 30, 30))
    if n > 1: g.line([(320, 0), (320, 448)], fill=(255, 255, 255)); g.text((326, 30), "end of section %d" % (n - 1), fill=(20, 20, 30))
    guide.save("docs/art/requests/axe-stage3-%d-layout-guide.png" % n)
    crop.resize((1920, 672), Image.LANCZOS).filter(ImageFilter.GaussianBlur(14)).save("docs/art/requests/axe-stage3-%d-layout-blurred.png" % n)
print("wrote docs/art/requests/axe-stage3-{1,2,3}-layout-blurred.png and -guide.png")
