# Layout pictures for the owner's Midjourney, all seven stages in the new places (owner 2026-12-06), drawn from
# the stages' real terrain in game/data/stages.js (raised ground at the original's heights, sunken floors,
# stairs, pits, water), so each picture shows exactly where the steps and drops are. Signs carry our own names.
# Owner (2026-12-07): blur each layout well, so Midjourney does the work instead of copying it; make every stage
# three ways to see which is better: one picture per section, two halves, and the full stage. Joins: the far
# backdrop (sky, skyline, treeline) runs unbroken across the whole stage, the floor fades from one section's into
# the next, and the plain scenery at each join is drawn across it, so both pictures at a join show the same thing.
# Writes to docs/art/requests/levels/, per stage n:
#   stage<n>-<k>-layout-blurred.png / -guide.png        section k (blurred: Midjourney's image prompt; guide: sharp,
#                                                       2x, street and joins marked)
#   stage<n>-half<1|2>-layout-blurred.png / -guide.png  the stage in two, split at the join nearest the middle
#   stage<n>-full-layout-blurred.png / -guide.png       the whole stage
#   PROMPTS.md                                          every prompt, written from the same section list
# Run: python3 tools/art/levels-layout.py [stages.js path]   (default game/data/stages.js)
import json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter

TOP, H = 147, 224
BLUR = 30            # at 3x: about 10 game pixels, shapes and heights stay, details are Midjourney's
OUT = "docs/art/requests/levels"
SRC = sys.argv[1] if len(sys.argv) > 1 else "./game/data/stages.js"
os.makedirs(OUT, exist_ok=True)
STAGES = json.loads(subprocess.check_output(["node", "-e", f"import('{os.path.abspath(SRC)}').then(m=>console.log(JSON.stringify([1,2,3,4,5,6,7].map(k=>({{length:m.STAGES[k].length,terrain:m.STAGES[k].terrain||{{}}}})))))"]))

def lerp(a, b, k): return tuple(int(x + (y - x) * k) for x, y in zip(a, b))
def dark(c, k=0.3): return lerp(c, (0, 0, 0), k)

# ---------------------------------------------------------------- stage descriptions (also the prompts)
# each section: (x0, x1, title, what Midjourney should draw, join kind at its right edge, join words)
S = {
 1: dict(place="downtown Detroit", light="on a clear morning", sky=[((120, 170, 225), (215, 228, 238))], floor="grey asphalt street",
   sections=[
    (0, 330, "The portal in the park", "a small brick plaza park with three leafy trees, two wooden benches and an old cast-iron street lamp", "hedge", "a low trimmed hedge"),
    (330, 640, "The jazz block", 'an old brick block on a high raised stone sidewalk, a jazz club with a blue marquee reading "THE BLUE HOUR", an art gallery reading "GALLERY NINE", a record shop reading "GROOVE RECORDS"', "brick", "a plain red brick wall"),
    (640, 960, "Under the people-mover", "a wide avenue under an elevated concrete monorail track on two round pillars, a small blue and white monorail car on the track, a grey office building behind", "track", "the plain track span with no pillar"),
    (960, 1300, "The sunken path", "an old railway cut sunk below the street turned into a walking path, its low concrete back wall covered in colourful murals, a steel footbridge across, weeds and small trees along the street edge above, concrete stairs back up at the right", "cutwall", "the plain concrete end wall of the cut"),
    (1300, 1560, "The overpass", "a short road bridge over the railway cut with a low metal railing at the back and the skyline far behind, a dark drop off the near edge", "sky", "open sky"),
    (1560, 1760, "The robots' pizza restaurant", 'a small neighbourhood pizza restaurant with a big red sign reading "MOTOR CITY SLICE", red awning, glass front, a car park with white lines, a lamp post', None, None)]),
 2: dict(place="a small historic town in central Florida", light="on a warm afternoon", sky=[((90, 160, 225), (235, 225, 200))], floor="pale asphalt road",
   sections=[
    (0, 380, "The boulevard", 'the main boulevard with low painted shopfronts: a bookshop reading "PORCH LIGHT BOOKS", a barber reading "SUNSHINE BARBER", a corner shop reading "MAIN ST MARKET", palm trees behind', "oak", "a big live oak hung with Spanish moss"),
    (380, 760, "Church row", 'a white wooden church with a red roof and a small steeple reading "MT. HOPE CHURCH", its wide front steps a high step up from the street, white picket fences, a live oak with Spanish moss', "picket", "a plain white picket fence"),
    (760, 1160, "The lakeshore", "a wooden boardwalk along a calm lake, cypress trees standing in the water, lily pads, a white heron, a wooden railing at the back, dark lake water along the near edge", "water", "open lake water"),
    (1160, 1560, "The interstate embankment", 'a grassy embankment with a service road along its top, a high step up from the street, a tall plain concrete sound wall behind with a green highway sign reading "EXIT 88 LAKE RD"', "soundwall", "the plain concrete sound wall"),
    (1560, 1760, "The robots' pizza restaurant", 'a small strip mall with a pizza restaurant with a green sign reading "LAKESIDE PIZZA CO.", striped awning, glass front, a palm tree, a parking lot with white lines', None, None)]),
 3: dict(place="Harlem, New York", light="from sunset at the left to night at the right", sky=[((60, 60, 120), (240, 150, 110)), ((20, 22, 60), (70, 60, 110))], floor="grey asphalt street",
   sections=[
    (0, 420, "The main street", 'a wide main street, a grocery reading "KINGS GROCERY", a grand old theatre with a lit marquee reading "THE CROWN THEATRE", a subway entrance with green globe lamps, street lights coming on', "shutter", "a plain shop with its metal shutter down"),
    (420, 820, "Brownstone row", "a row of brownstone houses with three tall stone stoops and iron railings, a high step up from the sidewalk, warm lit windows, small street trees", "brownstone", "a plain brownstone wall"),
    (820, 1180, "Roadworks", 'roadworks behind a tall plywood fence reading "LENOX WATER MAIN WORKS", orange and white barriers, a small yellow digger, work lights, two open dark trenches cut into the near edge of the street', "plywood", "a plain plywood fence"),
    (1180, 1620, "Under the viaduct", 'under an old riveted steel elevated train viaduct, a long raised station platform reading "125 ST STATION" high above the street on steel columns, street lights', "girder", "a plain steel girder"),
    (1620, 1821, "The robots' pizza restaurant", 'a corner pizza restaurant in red brick with a green neon sign reading "UPTOWN SLICE", lit windows and a glass front glowing warm', None, None)]),
 4: dict(place="a riverside harbour town in Prince George's County, Maryland", light="in bright midday sun", sky=[((70, 150, 230), (200, 225, 245))], floor="grey asphalt street",
   sections=[
    (0, 560, "The portal at the harbour", "a red brick promenade along a wide river, an iron railing along the back, boats and the far wooded shore behind, a broken gap in the railing at the near left where the water comes right up", "water", "open river water"),
    (560, 960, "The observation wheel plaza", "a pale paved plaza with a giant white observation wheel behind, a long raised stone planter wall at the back with flowers, a high step up", "planter", "a plain low stone planter wall"),
    (960, 1440, "The shopping street", 'a wide shopping street, shopfronts reading "BAYSIDE SHOES" and "HARBOR SWEETS", a concrete parking garage behind with its first deck a high step up from the street', "garage", "the garage's plain concrete side"),
    (1440, 1860, "The train platform", 'an open-air train station, concrete stairs at the left up to a long platform very high above the street with a canopy and a sign reading "BRANCH AVE", the dark railway tracks sunk below the platform along the near edge', "canopy", "the plain platform canopy"),
    (1860, 2048, "The robots' pizza restaurant", 'a red brick townhouse row with a pizza restaurant on the corner, a red and white sign reading "CAPITAL CRUST", striped awning, glass front', None, None)]),
 5: dict(place="Randallstown, a suburb of Baltimore", light="on a cloudy late afternoon", sky=[((120, 140, 170), (210, 205, 200))], floor="grey asphalt road",
   sections=[
    (0, 560, "The portal on the commercial road", 'a long strip mall, shopfronts reading "LIBERTY CLEANERS", "ROLLING ROAD DELI" and "NAILS & MORE", a bus shelter, a few cars parked', "railing", "a plain stretch of car-park railing"),
    (560, 900, "The park", "a big park with a baseball backstop, open lawn, low hills and tall trees behind", "sky", "open sky over the treetops"),
    (900, 1180, "The reservoir shore", "a wooded shore of a wide reservoir, tall trees behind, the water coming right up along the near edge", "water", "open reservoir water"),
    (1180, 1520, "The dam road", "a narrow road along the top of a big concrete dam, a low concrete parapet at the back with the reservoir beyond it, a sheer dark drop off the near side", "parapet", "the dam's plain concrete parapet"),
    (1520, 1728, "The robots' pizza restaurant", 'a shopping centre with a pizza restaurant with a sign reading "RESERVOIR PIES", striped awning, glass front, a parking lot with white lines', None, None)]),
 6: dict(place="Olympia Fields, a leafy village south of Chicago", light="in golden early evening light", sky=[((110, 150, 210), (250, 200, 140))], floor="grey asphalt road",
   sections=[
    (0, 600, "The portal at the station", 'a commuter-train station on a grassy embankment, a long raised platform at the left a high step up from the street with a shelter and a sign reading "OLYMPIA FIELDS", a stone embankment wall', "embankment", "the plain stone embankment wall"),
    (600, 1000, "Village lawns", "big brick houses set far back behind wide lawns and tall old trees", "sky", "open lawn and sky"),
    (1000, 1400, "The creek", "a woodland forest preserve, the path dropping down a bank into the trees, a small creek at the near right edge, rough stone steps back up at the right", "woods", "plain woods"),
    (1400, 1860, "The golf course", "a green golf fairway with a flag on a far green, a stone clubhouse behind with its terrace up two high steps at the right, a stone balustrade", "balustrade", "a plain stone balustrade"),
    (1860, 2080, "The robots' pizza restaurant", 'a little row of village shops with a pizza restaurant with a sign reading "FAIRWAY SLICE", striped awning, glass front', None, None)]),
 7: dict(place="Barrett, east of Houston, Texas", light="at night under a red glowing sky", sky=[((40, 10, 30), (150, 40, 40))], floor="cracked asphalt car park",
   sections=[
    (0, 480, "The overlord's pizza headquarters", 'the robots\' biggest pizza restaurant, a huge garish building with a giant spinning sign reading "THE BIG CHEESE", neon trim, a cracked car park in front with faded white lines, live oaks and a water tower in the dark behind', None, None)]),
}
FLOORS = {  # (x0, x1, colour, lines) per stage, faded into each other at the joins
 1: [(0, 330, (150, 100, 86), "brick"), (330, 1560, (100, 98, 100), "road"), (1560, 1760, (92, 92, 98), "lot")],
 2: [(0, 760, (180, 170, 150), "road"), (760, 1160, (150, 110, 70), "planks"), (1160, 1560, (150, 150, 130), None), (1560, 1760, (112, 112, 114), "lot")],
 3: [(0, 1821, (90, 86, 92), "road")],
 4: [(0, 560, (160, 80, 64), "brick"), (560, 960, (190, 184, 170), "slabs"), (960, 2048, (100, 98, 102), "road")],
 5: [(0, 560, (104, 102, 104), "road"), (560, 900, (100, 140, 80), None), (900, 1180, (130, 120, 90), None), (1180, 1520, (160, 158, 150), "slabs"), (1520, 1728, (104, 102, 104), "lot")],
 6: [(0, 600, (100, 98, 102), "road"), (600, 1000, (110, 150, 80), None), (1000, 1400, (110, 96, 70), None), (1400, 1860, (100, 160, 80), None), (1860, 2080, (100, 98, 102), "road")],
 7: [(0, 480, (80, 76, 82), "lot")],
}

# ---------------------------------------------------------------- drawing kit
def sign(d, x, y, w, h, bg, fg, text=None):
    d.rectangle([x, y, x + w, y + h], fill=bg, outline=(30, 26, 30))
    if text: d.text((x + 3, y + h / 2 - 5), text, fill=fg)

def building(d, x, w, top, col, win=(70, 90, 120), floors=3, door=None, base=TOP):
    d.rectangle([x, top, x + w, base], fill=col)
    d.rectangle([x, top, x + w, top + 4], fill=dark(col))
    fh = (base - 30 - top) / max(1, floors)
    for f in range(floors):
        for wx in range(x + 8, x + w - 10, 22): d.rectangle([wx, top + 10 + f * fh, wx + 10, top + 10 + f * fh + fh * 0.55], fill=win)
    if door: d.rectangle([door, base - 22, door + 12, base], fill=(50, 34, 28))

def pizza(d, x, w, top, wall, awning, name, signbg, signfg):
    building(d, x, w, top, wall, floors=1, door=x + w // 2 - 6)
    for i, ax in enumerate(range(x, x + w, 10)): d.rectangle([ax, top + 40, min(ax + 9, x + w), top + 50], fill=awning if i % 2 else (240, 232, 214))
    d.rectangle([x + 10, top + 56, x + w - 10, TOP - 4], fill=(250, 214, 130))          # warm glass front
    sign(d, x + 8, top + 10, w - 16, 18, signbg, signfg, name)
    d.polygon([(x + w // 2 - 10, top), (x + w // 2 + 10, top), (x + w // 2, top - 16)], fill=(240, 190, 80))  # a slice on the roof

def tree(d, x, base, r, leaf=(70, 120, 60), moss=False):
    d.rectangle([x - 3, base - r * 1.6, x + 3, base], fill=(90, 66, 48))
    d.ellipse([x - r, base - r * 2.6, x + r, base - r * 1.0], fill=leaf)
    if moss:
        for i in range(-r + 4, r - 2, 6): d.line([(x + i, base - r * 1.2), (x + i + 1, base - r * 0.7)], fill=(150, 160, 130), width=2)

def floor(d, x0, x1, col, lines=None):
    d.rectangle([x0, TOP, x1, H], fill=col)
    ln = dark(col, 0.2)
    if lines == "brick":
        for y in range(TOP, H, 6):
            for x in range(x0 - (y // 6 % 2) * 6, x1, 12): d.line([(x, y), (x, y + 6)], fill=ln)
            d.line([(x0, y), (x1, y)], fill=ln)
    if lines == "road":
        for x in range(x0, x1, 40): d.rectangle([x, TOP + 36, x + 20, TOP + 38], fill=(230, 210, 120))
    if lines == "planks":
        for y in range(TOP, H, 7): d.line([(x0, y), (x1, y)], fill=dark(col, 0.25))
    if lines == "slabs":
        for y in range(TOP, H, 12): d.line([(x0, y), (x1, y)], fill=ln)
        for x in range(x0, x1, 24): d.line([(x, TOP), (x, H)], fill=ln)
    if lines == "lot":
        for x in range(x0 + 10, x1, 36): d.line([(x, TOP + 10), (x + 10, TOP + 60)], fill=(220, 220, 220), width=2)

def blend_floors(img, joins, r=26):
    """fade the floor band from one section's floor into the next's across each join"""
    px = img.load()
    for x in joins:
        a, b = max(0, x - r), min(img.width - 1, x + r)
        for y in range(TOP, H):
            ca, cb = px[a, y], px[b, y]
            for xx in range(a + 1, b): px[xx, y] = lerp(ca, cb, (xx - a) / (b - a))

JOINW = 26  # join scenery is drawn this far either side of the join
def joinpiece(d, x, kind, n):
    a, b = x - JOINW, x + JOINW
    if kind == "hedge": d.rectangle([a, TOP - 16, b, TOP], fill=(60, 110, 60)); d.rectangle([a, TOP - 16, b, TOP - 13], fill=(80, 130, 70))
    if kind == "brick":
        d.rectangle([a, 60, b, TOP], fill=(150, 72, 58))
        for y in range(62, TOP, 6): d.line([(a, y), (b, y)], fill=(130, 60, 48))
    if kind == "track": pass  # the track runs on across it, no pillar near
    if kind == "cutwall": d.rectangle([a + 20, TOP, b - 20, TOP + 32], fill=(150, 146, 136))
    if kind == "oak": tree(d, x, TOP, 30, moss=True)
    if kind == "picket":
        for xx in range(a, b, 8): d.rectangle([xx, TOP - 14, xx + 4, TOP], fill=(250, 250, 245))
        d.rectangle([a, TOP - 10, b, TOP - 8], fill=(250, 250, 245))
    if kind == "soundwall": d.rectangle([a, 40, b, TOP], fill=(170, 170, 165))
    if kind == "shutter": d.rectangle([a, 40, b, TOP], fill=(120, 110, 100)); d.rectangle([a + 4, 110, b - 4, TOP], fill=(140, 140, 140))
    if kind == "brownstone": d.rectangle([a, 24, b, TOP], fill=(130, 76, 56))
    if kind == "plywood":
        d.rectangle([a, 90, b, TOP], fill=(190, 150, 100))
        for xx in range(a, b, 20): d.line([(xx, 90), (xx, TOP)], fill=(160, 120, 80))
    if kind == "girder": d.rectangle([x - 8, 30, x + 8, TOP], fill=(70, 80, 90))
    if kind == "planter": d.rectangle([a, TOP - 10, b, TOP], fill=(170, 160, 140))
    if kind == "garage":
        d.rectangle([a, 50, b, TOP], fill=(160, 158, 150))
        for y in (90, 118): d.line([(a, y), (b, y)], fill=(130, 128, 120), width=2)
    if kind == "canopy": d.rectangle([a, 52, b, 60], fill=(70, 90, 110))
    if kind == "railing":
        d.line([(a, TOP - 12), (b, TOP - 12)], fill=(120, 120, 124), width=2)
        for xx in range(a, b, 10): d.line([(xx, TOP - 12), (xx, TOP)], fill=(120, 120, 124))
    if kind == "parapet": d.rectangle([a, TOP - 12, b, TOP], fill=(176, 174, 166))
    if kind == "embankment": d.rectangle([a, 100, b, TOP], fill=(150, 140, 120))
    if kind == "woods":
        for xx in (x - 14, x + 14): tree(d, xx, TOP, 18, leaf=(50, 90, 50))
    if kind == "balustrade":
        d.rectangle([a, TOP - 14, b, TOP - 11], fill=(200, 194, 180))
        for xx in range(a, b, 6): d.rectangle([xx, TOP - 11, xx + 3, TOP], fill=(200, 194, 180))
    # "sky" and "water": nothing tall is drawn near the join (the scenery leaves the gap), the backdrop shows

def ground(d, T, top, face, n_=0):
    """the stage's own terrain: raised ground with a front face, sunken floors, stairs, holes"""
    P = T.get("platforms", [])
    for p in sorted(P, key=lambda p: p["h"]):
        (x0, x1), (z0, z1), h = p["x"], p["z"], p["h"]
        if p.get("walkUp"):  # stairs climbing to the right, from the ground they stand on up to h
            base = min([q["h"] for q in P if q is not p and q["h"] < h and q["x"][0] <= x0 and q["x"][1] >= x1] or [0])
            steps = max(2, (h - base) // 8)
            for s in range(steps):
                sx0 = x0 + (x1 - x0) * s / steps; hh = base + (h - base) * (s + 1) / steps
                d.rectangle([sx0, TOP + z0 - hh, x1, TOP + z1 - hh], fill=lerp(top, (255, 255, 255), 0.1))
                d.rectangle([sx0, TOP + z1 - hh, x1, TOP + z1 - base], fill=face)
                d.line([(sx0, TOP + z1 - hh), (x1, TOP + z1 - hh)], fill=dark(face, 0.3))
            continue
        if h < 0:  # a sunken floor: its back wall, the side drops
            d.rectangle([x0, TOP + z0, x1, TOP + z0 - h], fill=(150, 146, 136))
            d.rectangle([x0, TOP + z0 - h, x1, H], fill=dark(d._image.getpixel((max(0, x0 - 2), H - 2)), 0.15))
            d.line([(x0, TOP + z0), (x0, H)], fill=(60, 56, 52), width=2)
            continue
        base = min([q["h"] for q in P if q["h"] < h and not q.get("walkUp") and q["x"][0] <= x0 and q["x"][1] >= x1] or [0])
        if h >= 48 and n_ == 3: top, face = (110, 116, 124), (70, 76, 84)   # the elevated station platform: steel and concrete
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

def backdrop(img, n):
    """sky (top to bottom, and left to right if the light changes), then the far layer, unbroken"""
    d = ImageDraw.Draw(img); L = img.width; skies = S[n]["sky"]
    for x in range(L):
        k = x / max(1, L - 1)
        a, b = (skies[0] if len(skies) == 1 else (lerp(skies[0][0], skies[1][0], k), lerp(skies[0][1], skies[1][1], k)))
        for y in range(TOP): img.putpixel((x, y), lerp(a, b, y / TOP))
    far = {1: (150, 160, 175), 2: (110, 150, 100), 3: (70, 60, 90), 4: (110, 140, 110), 5: (90, 120, 90), 6: (90, 130, 80), 7: (30, 20, 30)}[n]
    rnd = lambda i, k: (math.sin(i * 12.9898 + k * 78.233 + n * 3.7) * 43758.5453) % 1
    if n in (1, 3, 4, 7):  # a far line that never breaks: towers in the cities, a low skyline elsewhere
        x, i = 0, 0
        while x < L:
            w = 18 + int(rnd(i, 1) * 26); hgt = (40 if n in (1, 3) else 80) + int(rnd(i, 2) * 50)
            d.rectangle([x, hgt, x + w - 2, TOP], fill=lerp(far, (255, 255, 255), 0.08 * rnd(i, 3))); x += w; i += 1
    else:                  # treeline or hills
        for i, x in enumerate(range(-20, L + 20, 14)): d.ellipse([x - 16, 92 + int(rnd(i, 4) * 16), x + 28, 140], fill=far)
    return d

# ---------------------------------------------------------------- the stages' middle layer
def scenery(d, n, L):
    if n == 1:
        for x in (40, 150, 250): tree(d, x, TOP, 22)
        for x in (90, 200): d.rectangle([x, TOP - 10, x + 30, TOP - 4], fill=(110, 80, 56))
        d.rectangle([118, TOP - 50, 121, TOP], fill=(40, 40, 44)); d.ellipse([113, TOP - 56, 126, TOP - 46], fill=(250, 230, 160))
        building(d, 358, 84, 40, (150, 70, 56), floors=3, door=390, base=TOP - 32 + 20); sign(d, 364, 82, 74, 12, (30, 50, 110), (240, 220, 120), "THE BLUE HOUR")
        building(d, 442, 90, 30, (176, 120, 80), floors=3, door=480, base=TOP - 32 + 20); sign(d, 448, 82, 78, 12, (240, 230, 210), (40, 40, 40), "GALLERY NINE")
        building(d, 532, 80, 50, (140, 80, 70), floors=2, door=566, base=TOP - 32 + 20); sign(d, 534, 82, 76, 12, (180, 40, 40), (250, 240, 220), "GROOVE RECORDS")
        d.rectangle([600, 40, 1000, 60], fill=(180, 180, 176)); d.rectangle([600, 56, 1000, 60], fill=(120, 120, 116))
        for x in (720, 880): d.rectangle([x, 60, x + 16, TOP], fill=(170, 168, 160))
        d.rectangle([760, 30, 840, 40], fill=(210, 210, 220)); d.rectangle([764, 32, 836, 37], fill=(80, 110, 150))
        building(d, 680, 190, 76, (120, 120, 130), floors=2)
        for x in range(990, 1290, 14): d.ellipse([x, TOP - 10, x + 16, TOP + 2], fill=(90, 130, 70))      # weeds on the lip
        d.rectangle([1080, TOP - 10, 1200, TOP - 4], fill=(110, 100, 90))                                  # footbridge
        for x in (1080, 1200): d.rectangle([x - 2, TOP - 4, x + 2, TOP + 32], fill=(90, 84, 78))
        for x in range(1304, 1556, 12): d.line([(x, TOP - 8), (x, TOP)], fill=(120, 120, 116))
        d.line([(1300, TOP - 8), (1560, TOP - 8)], fill=(150, 150, 146), width=2)
        pizza(d, 1600, 140, 60, (200, 170, 120), (200, 40, 40), "MOTOR CITY SLICE", (200, 40, 40), (255, 230, 120))
        d.rectangle([1580, TOP - 60, 1583, TOP], fill=(40, 40, 44))
    if n == 2:
        for x, c, nm in ((20, (230, 210, 170), "PORCH LIGHT BOOKS"), (130, (190, 210, 200), "SUNSHINE BARBER"), (240, (240, 200, 190), "MAIN ST MARKET")):
            building(d, x, 100, 90, c, floors=1, door=x + 40); sign(d, x + 6, 96, 90, 12, (40, 80, 60), (250, 240, 210), nm)
        for x in (110, 228): tree(d, x, 96, 10, leaf=(60, 130, 70))
        d.rectangle([430, 40, 590, TOP - 32 + 22], fill=(245, 245, 240)); d.polygon([(420, 42), (510, 10), (600, 42)], fill=(150, 60, 50))
        d.rectangle([502, 0, 518, 12], fill=(245, 245, 240))
        sign(d, 470, 64, 82, 12, (245, 245, 240), (40, 40, 60), "MT. HOPE CHURCH")
        for x in range(600, 734, 8): d.rectangle([x, TOP - 14, x + 4, TOP], fill=(250, 250, 245))
        tree(d, 660, TOP - 14, 24, moss=True)
        d.rectangle([786, 100, 1186, TOP], fill=(80, 140, 170))                                    # the lake
        for x in (820, 960, 1100): tree(d, x, 112, 12, leaf=(80, 110, 70))
        d.rectangle([786, TOP - 6, 1186, TOP], fill=(120, 90, 60))
        d.rectangle([1186, 40, 1534, TOP], fill=(170, 170, 165))                                    # sound wall
        d.rectangle([1300, 20, 1420, 44], fill=(30, 110, 60)); d.text((1308, 26), "EXIT 88  LAKE RD", fill=(250, 250, 250))
        pizza(d, 1590, 160, 80, (220, 200, 170), (40, 120, 60), "LAKESIDE PIZZA CO.", (40, 120, 60), (255, 240, 200))
        tree(d, 1740, TOP, 14, leaf=(60, 130, 70))
    if n == 3:
        building(d, 0, 140, 30, (150, 110, 90), floors=3, door=60); sign(d, 10, 96, 120, 14, (40, 40, 40), (255, 210, 80), "KINGS GROCERY")
        building(d, 140, 160, 20, (110, 50, 50), floors=2); d.rectangle([150, 90, 290, 112], fill=(240, 220, 150)); d.text((170, 96), "THE CROWN THEATRE", fill=(150, 30, 30))
        d.rectangle([310, 116, 370, TOP], fill=(40, 120, 60)); d.text((318, 122), "SUBWAY", fill=(250, 250, 250))
        for x in range(446, 794, 116): building(d, x, 116, 22, (130, 76, 56), floors=3, door=x + 44)
        d.rectangle([846, 90, 1154, TOP], fill=(190, 150, 100))
        for x in range(846, 1154, 20): d.line([(x, 90), (x, TOP)], fill=(160, 120, 80))
        sign(d, 910, 100, 140, 12, (250, 250, 250), (40, 40, 40), "LENOX WATER MAIN WORKS")
        d.rectangle([1040, 112, 1090, 136], fill=(230, 190, 40))
        for x in (940, 1000, 1060): d.rectangle([x, TOP + 4, x + 14, TOP + 16], fill=(240, 120, 30))
        d.rectangle([1180, 30, 1640, 50], fill=(60, 70, 80))
        for x in range(1180, 1640, 16): d.line([(x, 30), (x + 8, 50)], fill=(90, 100, 110))
        for x in (1220, 1400, 1570): d.rectangle([x, 50, x + 12, TOP - 48], fill=(70, 80, 90))
        sign(d, 1340, TOP - 48 - 30, 110, 12, (30, 30, 34), (250, 250, 250), "125 ST STATION")
        building(d, 1648, 160, 40, (150, 70, 50), floors=1, door=1720)
        d.rectangle([1660, 100, 1796, TOP - 4], fill=(250, 214, 130)); sign(d, 1660, 60, 136, 16, (30, 90, 40), (150, 255, 150), "UPTOWN SLICE")
    if n == 4:
        d.rectangle([0, 100, 536, TOP], fill=(70, 120, 160))                                       # the river
        for y in range(104, TOP, 8): d.line([(0, y), (536, y)], fill=(90, 140, 175))
        d.rectangle([584, 100, 600, TOP], fill=(70, 120, 160))
        for x in (120, 380): d.polygon([(x, 120), (x + 40, 120), (x + 34, 128), (x + 6, 128)], fill=(240, 240, 240))
        d.line([(0, TOP - 10), (300, TOP - 10)], fill=(40, 40, 44), width=2); d.line([(380, TOP - 10), (536, TOP - 10)], fill=(40, 40, 44), width=2)
        cx, cy, r = 790, 70, 64                                                                    # the observation wheel
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(245, 245, 245), width=3)
        for k in range(16):
            a = k * math.pi / 8; d.line([(cx, cy), (cx + r * math.cos(a), cy + r * math.sin(a))], fill=(230, 230, 230))
            d.rectangle([cx + r * math.cos(a) - 4, cy + r * math.sin(a) - 3, cx + r * math.cos(a) + 4, cy + r * math.sin(a) + 4], fill=(200, 220, 240))
        d.polygon([(cx - 30, TOP - 14), (cx, cy), (cx + 30, TOP - 14)], outline=(220, 220, 220))
        for x, c, nm in ((990, (200, 170, 140), "BAYSIDE SHOES"), (1046, (180, 200, 220), None)):
            building(d, x, 54, 80, c, floors=1, door=x + 20)
        sign(d, 994, 88, 100, 12, (40, 40, 90), (250, 240, 210), "BAYSIDE SHOES")
        d.rectangle([1100, 50, 1414, TOP], fill=(160, 158, 150))                                  # garage
        for y in (90, 118): d.line([(1100, y), (1414, y)], fill=(130, 128, 120), width=2)
        sign(d, 1120, 64, 100, 12, (200, 60, 80), (255, 240, 240), "HARBOR SWEETS")
        d.rectangle([1466, 52, 1834, 60], fill=(70, 90, 110))                                     # platform canopy
        for x in (1540, 1660, 1780): d.rectangle([x, 60, x + 4, TOP - 64], fill=(70, 90, 110))
        sign(d, 1620, 66, 80, 12, (20, 60, 120), (255, 255, 255), "BRANCH AVE")
        for x in range(1886, 2048, 54): building(d, x, 52, 50, (160, 70, 56), floors=2)
        pizza(d, 1960, 88, 60, (170, 80, 60), (200, 40, 40), "CAPITAL CRUST", (200, 40, 40), (255, 255, 255))
    if n == 5:
        building(d, 10, 470, 80, (200, 190, 170), floors=1)
        for x, nm in ((30, "LIBERTY CLEANERS"), (180, "ROLLING ROAD DELI"), (330, "NAILS & MORE")): sign(d, x, 88, 120, 12, (40, 60, 110), (250, 250, 250), nm)
        d.rectangle([300, TOP - 34, 340, TOP], outline=(80, 90, 100)); d.rectangle([300, TOP - 34, 340, TOP - 30], fill=(80, 90, 100))
        for x in (60, 420): d.rectangle([x, TOP - 12, x + 30, TOP - 2], fill=(150, 40, 40))
        d.rectangle([620, 90, 680, TOP], outline=(80, 80, 80));
        for y in range(90, TOP, 8): d.line([(620, y), (680, y)], fill=(120, 120, 120))
        for x in (720, 800, 860): tree(d, x, 120, 20, leaf=(60, 110, 60))
        for x in (940, 1000, 1060, 1120): tree(d, x, TOP, 22, leaf=(50, 90, 50))
        d.rectangle([1156, 104, 1520, TOP - 12], fill=(70, 110, 140))                              # reservoir beyond the dam
        pizza(d, 1560, 150, 76, (210, 200, 180), (40, 90, 150), "RESERVOIR PIES", (40, 90, 150), (255, 255, 255))
    if n == 6:
        d.rectangle([0, 100, 576, TOP], fill=(150, 140, 120))                                      # embankment wall
        d.rectangle([60, 70, 200, 76], fill=(90, 60, 50)); d.rectangle([60, 76, 64, TOP - 32], fill=(90, 60, 50)); d.rectangle([196, 76, 200, TOP - 32], fill=(90, 60, 50))
        sign(d, 220, 80, 110, 12, (20, 40, 80), (255, 255, 255), "OLYMPIA FIELDS")
        for x in (440, 520): tree(d, x, 100, 16)
        for x in (680, 840): building(d, x, 110, 70, (160, 90, 70), floors=2, base=120)
        for x in (650, 800, 960): tree(d, x, 124, 24)
        for x in range(1030, 1380, 40): tree(d, x, TOP, 26 + (x % 3) * 4, leaf=(50, 90, 50))
        d.ellipse([1500, 124, 1560, 132], fill=(130, 190, 100)); d.line([(1530, 128), (1530, 108)], fill=(240, 240, 240)); d.polygon([(1530, 108), (1542, 112), (1530, 116)], fill=(220, 40, 40))
        building(d, 1690, 146, 60, (190, 180, 160), floors=1, base=TOP - 64 + 36)
        d.rectangle([1720, TOP - 64 - 4, 1836, TOP - 64], fill=(200, 194, 180))
        for x in range(1886, 2080, 64): building(d, x, 60, 76, (180, 120, 90), floors=1)
        pizza(d, 1950, 110, 70, (190, 140, 100), (40, 120, 60), "FAIRWAY SLICE", (40, 120, 60), (255, 240, 200))
    if n == 7:
        d.rectangle([380, 30, 388, TOP - 40], fill=(50, 40, 50)); d.ellipse([362, 14, 406, 40], fill=(60, 50, 60))   # water tower
        for x in (30, 440): tree(d, x, TOP, 26, leaf=(30, 30, 30))
        pizza(d, 80, 300, 40, (120, 40, 50), (240, 200, 40), "THE BIG CHEESE", (240, 200, 40), (120, 20, 20))
        d.ellipse([200, 0, 260, 40], fill=(250, 210, 60))                                         # giant sign wheel
        d.rectangle([80, 38, 380, 42], fill=(255, 80, 200))

def draw(n):
    L = STAGES[n - 1]["length"]; T = STAGES[n - 1]["terrain"]
    img = Image.new("RGB", (L, H)); d = backdrop(img, n)
    scenery(d, n, L)
    for x0, x1, c, ln in FLOORS[n]: floor(d, x0, x1, c, ln)
    joins = [s[1] for s in S[n]["sections"][:-1]]
    blend_floors(img, joins)
    for s in S[n]["sections"][:-1]: joinpiece(d, s[1], s[4], n)
    top, face = {1: ((170, 166, 158), (110, 106, 100)), 2: ((200, 190, 170), (140, 130, 110)), 3: ((150, 90, 70), (100, 60, 46)),
                 4: ((180, 176, 166), (120, 116, 108)), 5: ((180, 176, 166), (120, 116, 108)), 6: ((180, 170, 150), (120, 110, 96)), 7: ((120, 116, 120), (80, 76, 80))}[n]
    ground(d, T, top, face, n)
    if n == 3:
        for x in (496, 626, 756): d.line([(x, TOP + 26 - 32), (x, TOP - 40)], fill=(40, 30, 30), width=2)
    if n == 4:
        for y in (TOP + 54, TOP + 64): d.line([(1512, y), (1840, y)], fill=(110, 100, 90), width=2)
    return img

# ---------------------------------------------------------------- pictures, guides and prompts
def ratio(w):
    g = math.gcd(w, H); return f"{w // g}:{H // g}"

def save(img, x0, x1, name, label, joins, split=None):
    crop = img.crop((x0, 0, x1, H)); w = x1 - x0
    crop.resize((w * 3, H * 3), Image.LANCZOS).filter(ImageFilter.GaussianBlur(BLUR)).save(f"{OUT}/{name}-layout-blurred.png")
    guide = crop.resize((w * 2, H * 2), Image.NEAREST); g = ImageDraw.Draw(guide)
    g.line([(0, TOP * 2), (w * 2, TOP * 2)], fill=(255, 255, 255)); g.text((6, TOP * 2 + 4), "street (characters walk here)", fill=(255, 255, 255))
    g.text((6, 6), f"{label}  (x {x0}-{x1})", fill=(255, 255, 255))
    for j in joins:
        if x0 < j < x1: g.line([((j - x0) * 2, 0), ((j - x0) * 2, H * 2)], fill=(255, 220, 80), width=2)
        if j == x1: g.line([(w * 2 - 2, 0), (w * 2 - 2, H * 2)], fill=(255, 220, 80), width=3)
    guide.save(f"{OUT}/{name}-layout-guide.png")

PRE = "side-scrolling 16-bit beat 'em up stage background, pixel art, side view"
POST = "no people, no text other than the signs, crisp pixels, limited palette, Sega Mega Drive era"
FLOORWORDS = "filling the bottom third of the image, flat and clear for characters to walk on"
def prompt_section(st, s):
    x0, x1, title, what, jk, jw = s
    j = f", {jw} at the far right edge" if jw else ""
    return f"{PRE}, {what}, {st['place']} {st['light']}, {st['floor']} {FLOORWORDS}{j}, {POST} --ar {ratio(x1 - x0)} --iw 1.5 --style raw"
def prompt_long(st, secs, x0, x1, end_join):
    parts = "; then ".join(s[3] for s in secs)
    j = f", {end_join} at the far right edge" if end_join else ""
    return f"{PRE}, one long continuous panorama, {st['place']} {st['light']}, from left to right: {parts}, {st['floor']} {FLOORWORDS} all the way along{j}, {POST} --ar {ratio(x1 - x0)} --iw 1.5 --style raw"

md = ["# Stage backgrounds: Midjourney prompts (art, written by tools/art/levels-layout.py, 2026-12-07)", "",
      "Every stage three ways, so the owner can see which works best: one picture per section, two halves, and the",
      "full stage. For each, upload its `-layout-blurred.png` as the image prompt and paste the prompt. The layouts are",
      "blurred well (owner, 2026-12-07) so Midjourney draws the detail itself; `-layout-guide.png` is the same layout",
      "sharp, with the street (white) and the joins (yellow). The sky, skyline or treeline runs unbroken along each",
      "stage and the same plain scenery is drawn either side of every join, so neighbouring pictures meet cleanly.",
      "Heights are the original's (fight, 2026-12-07). Ratios are each picture's width : 224. Signs carry our own names.", ""]
for n in range(1, 8):
    st = S[n]; L = STAGES[n - 1]["length"]; img = draw(n); secs = st["sections"]
    joins = [s[1] for s in secs[:-1]]
    md += [f"## Stage {n}: {st['place']} ({L} px)", ""]
    for k, s in enumerate(secs, 1):
        save(img, s[0], s[1], f"stage{n}-{k}", f"stage {n}, section {k}: {s[2]}", joins)
    if len(secs) > 1:
        mid = min(joins, key=lambda j: abs(j - L / 2)); halves = [(0, mid), (mid, L)]
        for h, (a, b) in enumerate(halves, 1):
            save(img, a, b, f"stage{n}-half{h}", f"stage {n}, half {h}", joins)
        save(img, 0, L, f"stage{n}-full", f"stage {n}, the whole stage", joins)
        md += ["### The full stage (one picture)", f"`stage{n}-full-layout-blurred.png`", "> " + prompt_long(st, secs, 0, L, None), ""]
        for h, (a, b) in enumerate(halves, 1):
            hs = [s for s in secs if s[0] >= a and s[1] <= b]
            md += [f"### Half {h} (x {a}-{b})", f"`stage{n}-half{h}-layout-blurred.png`", "> " + prompt_long(st, hs, a, b, hs[-1][5]), ""]
    md += ["### Section by section", ""]
    for k, s in enumerate(secs, 1):
        md += [f"**{n}-{k} {s[2]}** (x {s[0]}-{s[1]})", f"`stage{n}-{k}-layout-blurred.png`", "> " + prompt_section(st, s), ""]
open(f"{OUT}/PROMPTS.md", "w").write("\n".join(md))
print("wrote", OUT)
