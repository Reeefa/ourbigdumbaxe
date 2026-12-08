# Layout pictures for the owner's Midjourney: stages 1-3 in the new places (Detroit, Eatonville, Harlem; owner
# 2026-12-06), one picture per section as fight laid them out (docs/LEVELS.md "As laid out"), so every join falls
# on the plain scenery fight listed. The ground is drawn from the stages' real terrain (game/data/stages.js):
# raised sidewalks, stoops, the sunken rail cut, the station platform, pits, trenches and water, so the picture
# shows exactly where the steps and drops are. Signs carry our own names.
# Writes, per stage n and section k:
#   docs/art/requests/levels/stage<n>-<k>-layout-blurred.png  (3x, blurred: upload as Midjourney's image prompt)
#   docs/art/requests/levels/stage<n>-<k>-layout-guide.png    (2x, sharp, with the ground and join marked)
#   docs/art/requests/levels/stage<n>-sheet.png               (every section side by side, for the chat)
# Prompts: docs/art/requests/levels/PROMPTS.md (written by hand alongside this).
# Run: python3 tools/art/levels-layout.py
import json, math, os, subprocess
from PIL import Image, ImageDraw, ImageFilter

TOP, H = 147, 224
OUT = "docs/art/requests/levels"
os.makedirs(OUT, exist_ok=True)
STAGES = json.loads(subprocess.check_output(["node", "-e", "import('./game/data/stages.js').then(m=>console.log(JSON.stringify([1,2,3].map(k=>({length:m.STAGES[k].length,terrain:m.STAGES[k].terrain})))))"]))
SECTIONS = {
    1: [(0, 330, "portal in the park", "park's low hedge"), (330, 640, "jazz block", "plain brick wall"), (640, 960, "under the people-mover", "plain track span"),
        (960, 1300, "sunken rail cut", "plain concrete cut wall"), (1300, 1560, "overpass", "open sky"), (1560, 1760, "pizza restaurant car park (final)", None)],
    2: [(0, 380, "boulevard", "oak trunk and open sky"), (380, 760, "church row", "plain picket fence"), (760, 1160, "lakeshore boardwalk", "open water"),
        (1160, 1560, "interstate embankment", "plain concrete sound wall"), (1560, 1760, "strip-mall pizza lot (final)", None)],
    3: [(0, 420, "main street", "plain shuttered front"), (420, 820, "brownstone row", "plain brownstone wall"), (820, 1180, "roadworks", "plain plywood fence"),
        (1180, 1620, "under the viaduct", "plain steel girder"), (1620, 1821, "pizza restaurant (final)", None)],
}
SKY = {1: ((120, 170, 225), (215, 228, 238)), 2: ((90, 160, 225), (235, 225, 200)), 3: ((60, 60, 120), (240, 150, 110))}

def lerp(a, b, k): return tuple(int(x + (y - x) * k) for x, y in zip(a, b))

def sign(d, x, y, w, h, bg, fg, text=None):
    d.rectangle([x, y, x + w, y + h], fill=bg, outline=(30, 26, 30))
    if text: d.text((x + 3, y + h / 2 - 5), text, fill=fg)

def building(d, x, w, top, col, win=(70, 90, 120), floors=3, door=None):
    d.rectangle([x, top, x + w, TOP], fill=col)
    d.rectangle([x, top, x + w, top + 4], fill=lerp(col, (0, 0, 0), 0.3))
    fh = (TOP - 30 - top) / max(1, floors)
    for f in range(floors):
        for wx in range(x + 8, x + w - 10, 22): d.rectangle([wx, top + 10 + f * fh, wx + 10, top + 10 + f * fh + fh * 0.55], fill=win)
    if door: d.rectangle([door, TOP - 22, door + 12, TOP], fill=(50, 34, 28))

def tree(d, x, base, r, leaf=(70, 120, 60), moss=False):
    d.rectangle([x - 3, base - r * 1.6, x + 3, base], fill=(90, 66, 48))
    d.ellipse([x - r, base - r * 2.6, x + r, base - r * 1.0], fill=leaf)
    if moss:
        for i in range(-r + 4, r - 2, 6): d.line([(x + i, base - r * 1.2), (x + i + 1, base - r * 0.7)], fill=(150, 160, 130), width=2)

def floor(d, x0, x1, col, lines=None):
    d.rectangle([x0, TOP, x1, H], fill=col)
    if lines == "brick":
        for y in range(TOP, H, 6):
            for x in range(x0 - (y // 6 % 2) * 6, x1, 12): d.line([(x, y), (x, y + 6)], fill=lerp(col, (0, 0, 0), 0.2))
            d.line([(x0, y), (x1, y)], fill=lerp(col, (0, 0, 0), 0.2))
    if lines == "road":
        for x in range(x0, x1, 40): d.rectangle([x, TOP + 36, x + 20, TOP + 38], fill=(230, 210, 120))
    if lines == "planks":
        for y in range(TOP, H, 7): d.line([(x0, y), (x1, y)], fill=lerp(col, (0, 0, 0), 0.25))
    if lines == "park":
        for x in range(x0, x1, 48): d.rectangle([x, TOP + 50, x + 30, TOP + 52], fill=(255, 255, 255))

def ground(d, T, cols):
    """the stage's own terrain: platforms lifted with a front face, sunken floors, holes"""
    top, face = cols
    for p in sorted(T.get("platforms", []), key=lambda p: p["h"]):
        (x0, x1), (z0, z1), h = p["x"], p["z"], p["h"]
        if h < 0 and z0 == 0 and z1 >= 72:  # a sunken floor the whole depth: its back wall and side drop
            d.rectangle([x0, TOP, x1, TOP - h], fill=(150, 146, 136))
            d.rectangle([x0, TOP - h, x1, H], fill=(140, 128, 104))
            for x in (x0, x1): d.line([(x, TOP), (x, H)], fill=(60, 56, 52), width=2)
            continue
        base = min([q["h"] for q in T.get("platforms", []) if q["h"] < h and q["z"][0] == 0 and q["z"][1] >= 72 and q["x"][0] <= x0 and q["x"][1] >= x1] or [0])
        d.rectangle([x0, TOP + z0 - h, x1, TOP + z1 - h], fill=top)
        if TOP + z1 - h < TOP + z1 - base: d.rectangle([x0, TOP + z1 - h, x1, TOP + z1 - base], fill=face)
        d.line([(x0, TOP + z0 - h), (x1, TOP + z0 - h)], fill=lerp(top, (255, 255, 255), 0.3))
    for o in T.get("holes", []):
        (x0, x1), (z0, z1) = o["x"], o["z"]
        if o["kind"] == "water":
            d.rectangle([x0, TOP + z0, x1, H], fill=(46, 96, 140))
            for y in range(TOP + z0 + 3, H, 5): d.line([(x0 + (y % 10), y), (x1, y)], fill=(80, 130, 170))
        else:
            d.rectangle([x0, TOP + z0, x1, H], fill=(14, 12, 14)); d.rectangle([x0, TOP + z0, x1, TOP + z0 + 3], fill=(70, 64, 60))

def draw(n):
    L = STAGES[n - 1]["length"]; T = STAGES[n - 1]["terrain"]
    img = Image.new("RGB", (L, H)); d = ImageDraw.Draw(img)
    a, b = SKY[n]
    for y in range(TOP): d.line([(0, y), (L, y)], fill=lerp(a, b, y / TOP))
    if n == 1:  # Detroit, clear morning
        for x in range(0, L, 70): d.rectangle([x + 10, 40 + (x * 7) % 40, x + 50, TOP], fill=(150, 160, 175))   # far towers
        floor(d, 0, 330, (170, 96, 80), "brick")                                              # park plaza
        for x in (40, 150, 250): tree(d, x, TOP, 22)
        for x in (90, 200): d.rectangle([x, TOP - 10, x + 30, TOP - 4], fill=(110, 80, 56))  # benches
        d.rectangle([290, TOP - 14, 330, TOP], fill=(60, 110, 60))                           # low hedge (join)
        floor(d, 330, 960, (100, 98, 100), "road")
        building(d, 330, 100, 40, (150, 70, 56), floors=3, door=380); sign(d, 340, 112, 80, 12, (30, 50, 110), (240, 220, 120), "THE BLUE HOUR")
        building(d, 430, 110, 30, (176, 120, 80), floors=3, door=500); sign(d, 440, 112, 80, 12, (240, 230, 210), (40, 40, 40), "GALLERY NINE")
        building(d, 540, 100, 50, (140, 80, 70), floors=2, door=590); sign(d, 548, 112, 84, 12, (180, 40, 40), (250, 240, 220), "GROOVE RECORDS")
        d.rectangle([640, 40, 960, 60], fill=(180, 180, 176)); d.rectangle([640, 56, 960, 60], fill=(120, 120, 116))   # people-mover track
        for x in (700, 860): d.rectangle([x, 60, x + 16, TOP], fill=(170, 168, 160))
        d.rectangle([740, 30, 820, 40], fill=(210, 210, 220)); d.rectangle([744, 32, 816, 37], fill=(80, 110, 150))    # a car on the track
        building(d, 650, 200, 70, (120, 120, 130), floors=2)
        d.rectangle([960, 20, 1300, TOP], fill=(150, 146, 136))                                # the cut's high walls behind
        for x in range(980, 1300, 60): d.rectangle([x, 70, x + 40, 110], fill=(80 + x % 90, 120, 150 - x % 60))     # murals
        d.rectangle([1080, 60, 1200, 72], fill=(110, 100, 90)); d.line([(1080, 60), (1200, 60)], fill=(60, 50, 40), width=2)  # footbridge
        d.rectangle([1300, 0, 1560, TOP], fill=None)
        for x in range(1300, 1560, 50): d.rectangle([x + 10, 70 + (x * 3) % 30, x + 40, TOP - 20], fill=(170, 180, 195))  # skyline far
        floor(d, 1300, 1560, (110, 108, 112), "road"); d.rectangle([1300, TOP - 8, 1560, TOP], fill=(180, 180, 170))     # bridge deck, low rail
        for x in range(1300, 1560, 12): d.line([(x, TOP - 8), (x, TOP)], fill=(120, 120, 116))
        floor(d, 1560, 1760, (90, 90, 96))
        for x in range(1570, 1760, 36): d.line([(x, TOP + 10), (x + 10, TOP + 60)], fill=(230, 230, 230), width=2)       # parking lines
        building(d, 1590, 150, 60, (200, 170, 120), floors=1, door=1660); d.rectangle([1590, 100, 1740, 108], fill=(200, 40, 40))
        sign(d, 1600, 70, 130, 16, (200, 40, 40), (255, 230, 120), "MOTOR CITY SLICE")
    if n == 2:  # Eatonville, warm afternoon
        for x in range(0, L, 90): d.ellipse([x - 20, 90, x + 80, 130], fill=(110, 150, 100))     # far trees
        floor(d, 0, 760, (180, 170, 150), "road")
        for x, c, nm in ((30, (230, 210, 170), "PORCH LIGHT BOOKS"), (150, (190, 210, 200), "SUNSHINE BARBER"), (260, (240, 200, 190), "MAIN ST MARKET")):
            building(d, x, 100, 90, c, floors=1, door=x + 40); sign(d, x + 6, 96, 90, 12, (40, 80, 60), (250, 240, 210), nm)
        tree(d, 375, TOP, 30, moss=True)                                                         # oak at the join
        d.rectangle([420, 50, 520, TOP], fill=(245, 245, 240)); d.polygon([(410, 52), (470, 20), (530, 52)], fill=(150, 60, 50))
        d.rectangle([462, 0, 478, 22], fill=(245, 245, 240)); d.polygon([(458, 4), (470, -10), (482, 4)], fill=(150, 60, 50))  # steeple
        sign(d, 430, 120, 82, 12, (245, 245, 240), (40, 40, 60), "MT. HOPE CHURCH")
        for x in range(560, 760, 8): d.rectangle([x, TOP - 14, x + 4, TOP], fill=(250, 250, 245))  # picket fence
        tree(d, 640, TOP - 14, 24, moss=True)
        d.rectangle([760, 100, 1160, TOP], fill=(80, 140, 170))                                   # the lake behind
        for x in (800, 950, 1100): tree(d, x, 112, 12, leaf=(80, 110, 70))
        floor(d, 760, 1160, (150, 110, 70), "planks"); d.rectangle([760, TOP - 6, 1160, TOP], fill=(120, 90, 60))
        d.rectangle([1160, 40, 1560, 90], fill=(170, 170, 165))                                   # sound wall
        d.rectangle([1300, 20, 1420, 44], fill=(30, 110, 60)); d.text((1308, 26), "EXIT 88  LAKE RD", fill=(250, 250, 250))
        d.polygon([(1160, TOP), (1200, 90), (1560, 90), (1560, TOP)], fill=(110, 150, 80))         # grassy embankment
        floor(d, 1160, 1560, (120, 160, 90))
        floor(d, 1560, 1760, (110, 110, 112))
        building(d, 1560, 200, 80, (220, 200, 170), floors=1, door=1640); d.rectangle([1560, 96, 1760, 104], fill=(40, 120, 60))
        sign(d, 1580, 100, 150, 14, (40, 120, 60), (255, 240, 200), "LAKESIDE PIZZA CO.")
        for x in range(1570, 1760, 36): d.line([(x, TOP + 10), (x + 10, TOP + 60)], fill=(230, 230, 230), width=2)
    if n == 3:  # Harlem, sunset into evening lights
        for x in range(0, L, 60): d.rectangle([x + 6, 30 + (x * 5) % 40, x + 46, TOP], fill=(70, 60, 90))     # far towers
        floor(d, 0, 820, (90, 86, 92), "road")
        building(d, 0, 140, 30, (150, 110, 90), floors=3, door=60); sign(d, 10, 96, 120, 14, (40, 40, 40), (255, 210, 80), "KINGS GROCERY")
        building(d, 140, 160, 20, (110, 50, 50), floors=2); d.rectangle([150, 90, 290, 112], fill=(240, 220, 150)); d.text((170, 96), "THE CROWN THEATRE", fill=(150, 30, 30))
        d.rectangle([310, 116, 360, TOP], fill=(40, 120, 60)); d.text((318, 122), "SUBWAY", fill=(250, 250, 250))
        building(d, 360, 60, 40, (120, 110, 100), floors=3); d.rectangle([360, 110, 420, TOP], fill=(140, 140, 140))   # shuttered front (join)
        for x in range(420, 820, 130): building(d, x, 130, 20, (130, 76, 56), floors=3, door=x + 50 + 30)              # brownstones
        d.rectangle([820, 90, 1180, TOP], fill=(190, 150, 100))                                     # plywood fence
        for x in range(820, 1180, 20): d.line([(x, 90), (x, TOP)], fill=(160, 120, 80))
        sign(d, 900, 100, 140, 12, (250, 250, 250), (40, 40, 40), "LENOX WATER MAIN WORKS")
        floor(d, 820, 1180, (100, 96, 100))
        for x in (940, 1020, 1060): d.rectangle([x, TOP + 4, x + 14, TOP + 16], fill=(240, 120, 30))                  # barriers
        d.rectangle([1180, 30, 1620, 50], fill=(60, 70, 80))                                        # viaduct girder
        for x in range(1180, 1620, 16): d.line([(x, 30), (x + 8, 50)], fill=(90, 100, 110))
        for x in (1190, 1400, 1600): d.rectangle([x, 50, x + 12, TOP], fill=(70, 80, 90))
        d.rectangle([1258, 60, 1580, 70], fill=(80, 90, 100)); sign(d, 1350, 72, 110, 12, (30, 30, 34), (250, 250, 250), "125 ST STATION")
        floor(d, 1180, 1620, (90, 86, 92))
        floor(d, 1620, 1821, (96, 92, 96))
        building(d, 1630, 180, 40, (150, 70, 50), floors=2, door=1710); d.rectangle([1630, 104, 1810, 112], fill=(30, 90, 40))
        sign(d, 1650, 86, 140, 14, (30, 90, 40), (255, 230, 150), "UPTOWN SLICE")
    ground(d, T, {1: ((170, 166, 158), (110, 106, 100)), 2: ((200, 190, 170), (140, 130, 110)), 3: ((150, 90, 70), (100, 60, 46))}[n])
    if n == 3:  # the stoops' rails and the platform's edge rail
        for x in (470, 600, 730): d.line([(x, TOP + 18 - 8), (x, TOP - 24)], fill=(40, 30, 30), width=2)
        d.rectangle([1258, TOP - 40 - 10, 1580, TOP - 40], fill=None, outline=(60, 70, 80))
    return img

for n in (1, 2, 3):
    img = draw(n); secs = SECTIONS[n]; sheet = Image.new("RGB", (img.width * 2 + 10 * len(secs), H * 2 + 40), (20, 18, 24)); sx = 0
    for k, (x0, x1, name, join) in enumerate(secs, 1):
        crop = img.crop((x0, 0, x1, H)); w = x1 - x0
        crop.resize((w * 3, H * 3), Image.LANCZOS).filter(ImageFilter.GaussianBlur(12)).save(f"{OUT}/stage{n}-{k}-layout-blurred.png")
        guide = crop.resize((w * 2, H * 2), Image.NEAREST); g = ImageDraw.Draw(guide)
        g.line([(0, TOP * 2), (w * 2, TOP * 2)], fill=(255, 255, 255)); g.text((6, TOP * 2 + 4), "street (characters walk here)", fill=(255, 255, 255))
        g.text((6, 6), f"stage {n}, section {k}: {name}  (x {x0}-{x1})", fill=(255, 255, 255))
        if join: g.line([(w * 2 - 2, 0), (w * 2 - 2, H * 2)], fill=(255, 220, 80), width=3); g.text((w * 2 - 130, 22), f"join: {join}", fill=(255, 220, 80))
        guide.save(f"{OUT}/stage{n}-{k}-layout-guide.png")
        sheet.paste(guide, (sx, 20)); sx += w * 2 + 10
    ImageDraw.Draw(sheet).text((6, 4), f"Stage {n} layouts, section by section (white line: the street; yellow: the joins)", fill=(255, 255, 255))
    sheet.save(f"{OUT}/stage{n}-sheet.png")
print("wrote", OUT)
