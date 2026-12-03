"""Dump the original's animation scripts: (pose, frames) pairs, FF ends.
Usage: python3 -I anim.py ROM TABLE [N_ENTRIES]   TABLE hex: a per-hero word-offset table (4 heroes),
each pointing at a word-offset table of N scripts."""
import sys, struct
rom = open(sys.argv[1], 'rb').read()
base = int(sys.argv[2], 16)
n = int(sys.argv[3]) if len(sys.argv) > 3 else 8
w = lambda a: struct.unpack('>h', rom[a:a + 2])[0]
def script(a):
    out, total = [], 0
    while rom[a] != 0xFF and len(out) < 40:
        p, f = rom[a], rom[a + 1]
        tag = ('~' if p & 0x80 else '') + ('!' if p & 0x40 and p != 0xFD else '')
        out.append('%s%02X:%d' % (tag, p & 0x3F if p != 0xFD else 0xFD, f)); total += f; a += 2
    snd = rom[a + 1] if any('!' in o for o in out) else None
    return out, total, snd
for h in range(4):
    t = base + w(base + 2 * h)
    print('hero %d table %06X' % (h, t))
    for i in range(n):
        s = t + w(t + 2 * i)
        out, total, snd = script(s)
        print('  %d @%06X  %3d frames  %s%s' % (i, s, total, ' '.join(out), '  sound %02X' % snd if snd is not None else ''))
