"""Dump enemy animation scripts per kind (table 07EE64, loader 0064DA), with each pose's attack data.
Usage: python3 -I escripts.py ROM KIND [VARIANT] [MAX_ANIM]"""
import sys, struct
rom = open(sys.argv[1], 'rb').read()
kind = int(sys.argv[2]); var = int(sys.argv[3]) if len(sys.argv) > 3 else 0
mx = int(sys.argv[4]) if len(sys.argv) > 4 else 24
FR = [0x058990, 0x058E86, 0x0592F0, 0x059A20, 0x059F66, 0x05A274, 0x059F66, 0x05A772, 0x05AC88]
sb = lambda a: rom[a] - 256 if rom[a] > 127 else rom[a]
def pose(p):
    t = FR[kind]; a = t + struct.unpack('>h', rom[t + 2 * p:t + 2 * p + 2])[0]
    typ = rom[a + 5] & 7
    if not typ: return ''
    reach = -sb(a + 6) + sb(a + 8)
    return '[t%d p%d r%d%s]' % (typ, rom[a + 10], reach, ' knock' if rom[a + 11] else '')
B = 0x7EE64
e = B + 8 * kind
_, off, stride = struct.unpack('>Ihh', rom[e:e + 8])
base = B + off
for n in range(mx):
    a = base + struct.unpack('>h', rom[base + n * stride + var * 2:base + n * stride + var * 2 + 2])[0]
    out, tot = [], 0
    for _ in range(30):
        p, f = rom[a], rom[a + 1]
        if p == 0xFF: break
        q = p & 0x3F
        out.append('%s%02X:%d%s' % ('~' if p & 0x80 else '', q, f, pose(q) if q < 0x30 else '')); tot += f; a += 2
    print('anim %2d  %3d frames  %s' % (n, tot, ' '.join(out)))
