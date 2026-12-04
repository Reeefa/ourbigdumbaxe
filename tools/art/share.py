# Share picture (1200x630) and icons from the heroes and stage 1. Run: python3 tools/art/share.py
# Writes game/og-image.jpg, game/apple-touch-icon.png, game/favicon.ico (and docs/art/share-preview.png).
from PIL import Image, ImageDraw, ImageFont
import importlib, json, re, subprocess
NAME = re.search(r'NAME = "([^"]+)"', open("game/data/name.js").read()).group(1)
FONT = "/usr/share/fonts/truetype/google-fonts/ofl/archivoblack/ArchivoBlack-Regular.ttf"
DARK = (28, 16, 24)

def pixel_text(text, size, z, fill_top, fill_bottom):
    """Text drawn at a small size with hard edges, a dark outline and a two-tone fill, then blown up z times."""
    f = ImageFont.truetype(FONT, size)
    w, h = f.getbbox(text)[2] + 4, f.getbbox(text)[3] + 6
    m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m); d.fontmode = "1"; d.text((2, 1), text, font=f, fill=255)
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); px = im.load(); mp = m.load()
    top = min(y for y in range(h) for x in range(w) if mp[x, y]); bot = max(y for y in range(h) for x in range(w) if mp[x, y])
    for y in range(h):
        for x in range(w):
            if mp[x, y]: px[x, y] = fill_top + (255,) if (y - top) < (bot - top) * 0.55 else fill_bottom + (255,)
    out = im.copy(); op = out.load()
    for y in range(h):          # outline round the letters, and a drop shadow
        for x in range(w):
            if mp[x, y]: continue
            if any(0 <= x + dx < w and 0 <= y + dy < h and mp[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (-1, -1), (-1, -2), (0, -2))):
                op[x, y] = DARK + (255,)
    return out.resize((w * z, h * z), Image.NEAREST)

# background: stage 1 at 3x, the market street with the portal, a little darker at the top for the title
bg = Image.new("RGB", (1920, 672))
x = 0
for i in (1, 2, 3):
    p = Image.open(f"game/art/stages/stage1-{i}.png").convert("RGB"); bg.paste(p.resize((p.width * 3, p.height * 3), Image.NEAREST), (x, 0)); x += p.width * 3
bg = bg.crop((0, 30, 1200, 660)).convert("RGBA")
shade = Image.new("RGBA", bg.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(shade)
for y in range(260): sd.line((0, y, 1200, y), fill=(20, 12, 30, int(150 * (1 - y / 260))))
bg.alpha_composite(shade)
# the three heroes, 2x, standing on the street
for i, (n, hx) in enumerate([("mike", 300), ("joe", 600), ("cretched", 900)]):
    h = Image.open(f"game/art/title/{n}.png").convert("RGBA"); h = h.resize((h.width * 2, h.height * 2), Image.NEAREST)
    bg.alpha_composite(h, (hx - h.width // 2, 630 - h.height - 6))
title = pixel_text(NAME, 22, 5, (250, 214, 90), (232, 140, 40))
bg.alpha_composite(title, ((1200 - title.width) // 2, 18))
bg.convert("RGB").save("game/og-image.jpg", quality=92)
bg.convert("RGB").save("docs/art/share-preview.png")

# icons: Cretched's horned helmet and face, from his title picture
c = Image.open("game/art/title/cretched.png").convert("RGBA")
head = c.crop((44, 64, 100, 120))  # 56x56 round the helmet and face
def icon(size, scale):
    im = Image.new("RGBA", (size, size), (34, 26, 40, 255))
    h = head.resize((head.width * scale, head.height * scale), Image.NEAREST)
    im.alpha_composite(h, ((size - h.width) // 2, (size - h.height) // 2 + size // 20))
    return im
icon(180, 3).convert("RGB").save("game/apple-touch-icon.png")
fav = Image.new("RGBA", (48, 48), (0, 0, 0, 0)); fav.alpha_composite(head.resize((48, 48), Image.NEAREST))
fav.save("game/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
print("wrote game/og-image.jpg, game/apple-touch-icon.png, game/favicon.ico")
