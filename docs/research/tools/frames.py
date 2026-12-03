"""Dump per-pose frame data (body box, attack type, hit box, power, knockdown flag) from the original.
Usage: python3 -I frames.py ROM TABLE POSE [POSE...]  (TABLE hex = the object's +0E pointer, POSE hex)
Boxes are relative to the actor's x and height, facing right; sizes are half-widths/heights (likely)."""
import sys, struct
rom = open(sys.argv[1], 'rb').read()
t = int(sys.argv[2], 16)
sb = lambda a: rom[a] - 256 if rom[a] > 127 else rom[a]
for p in [int(x, 16) for x in sys.argv[3:]]:
    a = t + struct.unpack('>h', rom[t + 2 * p:t + 2 * p + 2])[0]
    b0 = rom[a] & 0x1F
    body = (sb(a + 1), sb(a + 2), rom[a + 3], rom[a + 4])
    typ = rom[a + 5]
    line = 'pose %02X @%06X  b0 %2d  body dx%+d dy%+d w%d h%d  type %d' % ((p, a, b0) + body + (typ,))
    if typ & 7:
        hit = (sb(a + 6), sb(a + 7), sb(a + 8), sb(a + 9))
        line += '  hit dx%+d dy%+d w%d h%d  power %d  flag %d' % (hit + (rom[a + 10], rom[a + 11]))
    print(line)
