# Sheet of the new enemy move poses (stalker, gulper, spore), 3x: docs/art/enemy-moves.png.
# Each row is one move in order, labelled with the frames each picture lasts. Run: python3 tools/art/moves-sheet.py
import json, re, subprocess
from PIL import Image, ImageDraw
d = json.loads(subprocess.check_output(["node", "-e", "import('./game/art/enemies.js').then(m=>console.log(JSON.stringify({E:m.ENEMIES,M:m.MORE_ANIM})))"]))
E, M = d["E"], d["M"]
chars = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ"
def unpack(r):
    o = []
    for n, ch in re.findall(r"(\d*)([.A-Z])", r): o += [chars.index(ch)] * (int(n) if n else 1)
    return o
def pic(id, f):
    e = E[id]; fr = e["frames"][f]; im = Image.new("RGBA", (96, 80))
    for j, r in enumerate(fr["rows"]):
        for i, n in enumerate(unpack(r)):
            if n: im.putpixel((fr["x"] + i, fr["y"] + j), tuple(int(e["palette"][n - 1][k:k + 2], 16) for k in (1, 3, 5)) + (255,))
    return im
ROWS = [("stalker", "backHit"), ("stalker", "doubleBackHit"), ("gulper", "longSwing"), ("gulper", "closeSwing"),
        ("spore", "doubleCut"), ("spore", "tripleCut"), ("spore", "lowThrust"), ("spore", "leapRun"), ("spore", "leap"), ("spore", "hopAttack")]
Z, LW = 3, 150
cols = max(len(M[m]["frames"]) for _, m in ROWS)
sheet = Image.new("RGB", (LW + cols * 96 * Z, len(ROWS) * (80 * Z + 14)), (233, 228, 216))
dr = ImageDraw.Draw(sheet)
for r, (id, m) in enumerate(ROWS):
    a = M[m]; y = r * (80 * Z + 14)
    dr.text((8, y + 110), f"{id}\n{m}", fill=(40, 30, 40))
    hits = set(a.get("hits", [a["hit"]] if "hit" in a else []))
    for i, f in enumerate(a["frames"]):
        x = LW + i * 96 * Z
        if i in hits: dr.rectangle([x, y, x + 96 * Z - 1, y + 80 * Z - 1], fill=(246, 214, 200))
        dr.line([x, y + 77 * Z, x + 96 * Z, y + 77 * Z], fill=(176, 168, 144), width=2)
        p = pic(id, f).resize((96 * Z, 80 * Z), Image.NEAREST)
        sheet.paste(p, (x, y), p)
        t = a.get("times", [a.get("each", "")] * len(a["frames"]))[i]
        dr.text((x + 6, y + 4), f"{f}  {t}", fill=(60, 50, 60))
sheet.save("docs/art/enemy-moves.png")
print("wrote docs/art/enemy-moves.png")
