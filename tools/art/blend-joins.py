# Softens the joins between a stage's sections (owner, 2026-12-04): near each join both pictures are
# shaded towards each other row by row (sky, hills and floor match up), and the last few columns cross-fade.
# Reads the unblended cuts from docs/art/requests/cut/<stage>-<n>.png, writes game/art/stages/<stage>-<n>.png.
# Usage: python3 tools/art/blend-joins.py stage1 3    (stage name, number of sections)
import sys
import numpy as np
from PIL import Image

name, n = sys.argv[1], int(sys.argv[2])
R, EDGE, FADE, SEAM = 260, 20, 18, 14   # shading reaches R px in from each join; edge colour measured over EDGE px; FADE px cross-fade
ims = [np.asarray(Image.open(f"docs/art/requests/cut/{name}-{i}.png").convert("RGB")).astype(np.float32) for i in range(1, n + 1)]
out = [a.copy() for a in ims]
smooth = lambda v, k=9: np.convolve(np.pad(v, (k // 2, k // 2), mode="edge"), np.ones(k) / k, mode="valid")

for j in range(n - 1):
    A, B = ims[j], ims[j + 1]
    a, b = out[j], out[j + 1]
    H = A.shape[0]
    mA = np.median(A[:, -EDGE:], axis=1)   # (H, 3) colour of each row at A's right edge
    mB = np.median(B[:, :EDGE], axis=1)
    # how plain each row is near the join (sky and floor are plain; stalls and trees are busy)
    sd = np.maximum(A[:, -EDGE:].std(axis=1).mean(axis=1), B[:, :EDGE].std(axis=1).mean(axis=1))
    plain = np.clip(1.3 - sd / 22, 0, 1)
    # only sky (light pixels on both sides) and the floor (from y 147) are shaded across; a tree crown or
    # a hill against sky is left alone
    skyA = (A[:, -EDGE:].mean(axis=2) > 140).mean(axis=1)
    skyB = (B[:, :EDGE].mean(axis=2) > 140).mean(axis=1)
    rows = np.arange(H)
    plain *= np.where(rows >= 147, 1.0, np.clip((np.minimum(skyA, skyB) - 0.6) / 0.3, 0, 1))
    plain = smooth(plain, 5)
    target = (mA + mB) / 2
    dA = np.stack([smooth(target[:, c] - mA[:, c]) for c in range(3)], 1) * plain[:, None]
    dB = np.stack([smooth(target[:, c] - mB[:, c]) for c in range(3)], 1) * plain[:, None]
    ra, rb = min(R, A.shape[1] // 2), min(R, B.shape[1] // 2)
    wa = (np.arange(ra) / (ra - 1)) ** 1.5          # 0 far from the join, 1 at it
    wb = ((rb - 1 - np.arange(rb)) / (rb - 1)) ** 1.5
    a[:, -ra:] += dA[:, None, :] * wa[None, :, None]
    b[:, :rb] += dB[:, None, :] * wb[None, :, None]
    # in plain rows (sky and floor) the last columns cross-fade; in the floor a ragged, dithered seam
    # swaps pixels across the join so the two grounds interlock instead of meeting in a straight line
    ea, eb = a[:, -1].copy(), b[:, 0].copy()
    fade = (plain ** 3)[:, None]
    for k in range(FADE):
        t = 0.5 * (1 - k / FADE) ** 1.3 * fade
        a[:, -1 - k] = a[:, -1 - k] * (1 - t) + eb * t
        b[:, k] = b[:, k] * (1 - t) + ea * t
    rng = np.random.default_rng(j + 7)
    for y in range(147, H):
        reach = SEAM + int(rng.integers(0, 6))
        for k in range(reach):
            p = 0.5 * (1 - k / reach)
            if rng.random() < p: a[y, -1 - k] = b[y, min(B.shape[1] - 1, k + int(rng.integers(0, 3)))]
            if rng.random() < p: b[y, k] = a[y, -1 - min(A.shape[1] - 1, k + int(rng.integers(0, 3)))]

for i, a in enumerate(out, 1):
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    img.quantize(128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB").save(f"game/art/stages/{name}-{i}.png")
whole = np.concatenate([np.clip(a, 0, 255).astype(np.uint8) for a in out], axis=1)
Image.fromarray(whole).save(f"docs/art/{name}.png")
print(f"wrote game/art/stages/{name}-1..{n}.png and docs/art/{name}.png ({whole.shape[1]} px)")
