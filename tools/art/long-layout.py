# One long Midjourney layout per stage (owner's rule, docs/ART.md 2026-12-04), made from the per-section layouts
# that tools/art/levels-layout.py draws (3x, 224*3 tall, each its section's width). Joined left to right they are
# the whole stage at length : 224, so the owner can pick one long picture or the per-section pictures.
# Writes docs/art/requests/levels/stage<n>-long-layout-blurred.png and -long-layout-guide.png.
# Run: python3 tools/art/long-layout.py 1 2 3     (after levels-layout.py)
import sys, glob, re
from PIL import Image

D = "docs/art/requests/levels"
for n in sys.argv[1:]:
    for kind in ("blurred", "guide"):
        files = sorted(glob.glob(f"{D}/stage{n}-[0-9]*-layout-{kind}.png"), key=lambda f: int(re.search(r"-(\d+)-layout", f).group(1)))
        ims = [Image.open(f).convert("RGB") for f in files]
        h = max(i.height for i in ims); w = sum(i.width for i in ims)
        out = Image.new("RGB", (w, h)); x = 0
        for i in ims: out.paste(i, (x, 0)); x += i.width
        out.save(f"{D}/stage{n}-long-layout-{kind}.png")
        print(f"stage {n} {kind}: {len(ims)} sections, {w}x{h} ({w / 3:.0f} px of stage)")
