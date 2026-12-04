# Cuts the owner's Midjourney stage pictures to game size: the part above the floor line becomes the top 147 rows,
# the floor the bottom 77 (224 in all), same sideways scale as the top; at most 128 colours, no dithering.
# Usage: python3 tools/art/cut-stage.py <picture> <floor line y in the picture> <out.png>
import sys
from PIL import Image
src, floor, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
TOP, H = 147, 224
im = Image.open(src).convert("RGB")
w, h = im.size
s = TOP / floor
W = round(w * s)
top = im.crop((0, 0, w, floor)).resize((W, TOP), Image.LANCZOS)
low = im.crop((0, floor, w, h)).resize((W, H - TOP), Image.LANCZOS)
pic = Image.new("RGB", (W, H)); pic.paste(top, (0, 0)); pic.paste(low, (0, TOP))
pic.quantize(128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB").save(out)
print(out, W, "x", H)
