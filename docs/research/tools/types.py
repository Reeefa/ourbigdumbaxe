"""Scan each actor type's handler (dispatch table 001B88) for its setup values:
frame table (+0E), art id (+46), health bars (+4A) and points (+4B), timers. Follows bra/jmp a few levels.
Usage: python3 -I types.py ROM"""
import sys, struct, re
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from m68k import dis
rom = open(sys.argv[1], 'rb').read()
w = lambda a: struct.unpack('>h', rom[a:a + 2])[0]
def scan(a, depth=0, seen=None):
    seen = seen if seen is not None else set()
    found = {}
    if a in seen or depth > 2: return found
    seen.add(a)
    for line in dis(rom, a, 45):
        t = line[29:]
        m = re.match(r"move\.l #\$([0-9A-F]+),\$E\(a0\)", t)
        if m and 'table' not in found: found['table'] = m.group(1)[-6:]
        for f, k in (('46', 'art'), ('4A', 'bars'), ('4B', 'pts'), ('50', 'power')):
            m = re.match(r"move\.b #\$([0-9A-F]+),\$%s\(a0\)" % f, t)
            if m and k not in found: found[k] = int(m.group(1), 16)
        m = re.match(r"move\.w #\$([0-9A-F]+),\$8A\(a0\)", t)
        if m and 'timer8A' not in found: found['timer8A'] = int(m.group(1), 16)
        m = re.match(r"(bra|jmp) \(?\$0*([0-9A-F]+)", t)
        if m:
            sub = scan(int(m.group(2), 16), depth + 1, seen)
            for k, v in sub.items(): found.setdefault(k, v)
            break
        if t.startswith('rts'): break
    return found
for t in range(0x7A):
    h = (0x1B88 + w(0x1B88 + 2 * t)) & 0xFFFF
    f = scan(h)
    print('%02X %04X %s' % (t, h, ' '.join('%s=%s' % kv for kv in f.items())))
