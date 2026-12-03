"""Dump the original's stage spawn lists (table 075264, indexed by stage FF07E6).
Record = 2 longs: [triggerX:12 spawnX:12 type:8] [depth:12 height:12 cmd:8].
cmd top 2 bits: 0 any difficulty, 1 only the lowest, 2 the higher ones. cmd low 6 bits: 0 spawn,
3-17 load colour variant, others special. Usage: python3 -I stages.py ROM [STAGE]"""
import sys, struct
rom = open(sys.argv[1], 'rb').read()
B = 0x75264
w = lambda a: struct.unpack('>h', rom[a:a + 2])[0]
stages = [int(sys.argv[2])] if len(sys.argv) > 2 else range(7)
for s in stages:
    a = B + w(B + 2 * s)
    end = B + w(B + 2 * (s + 1)) if s < 6 else a + 0x200
    print('stage %d @%06X' % (s + 1, a))
    i = 0
    while a < end and i < 80:
        d0, d1 = struct.unpack('>II', rom[a:a + 8])
        if d0 == 0xFFFFFFFF: print('  end'); break
        trig, sx, typ = d0 >> 20, (d0 >> 8) & 0xFFF, d0 & 0xFF
        dep, hei, cmd = d1 >> 20, (d1 >> 8) & 0xFFF, d1 & 0xFF
        print('  %2d trig %4d  type %02X%s  x %4d depth %4d h %3d  cmd %02X (diff %d, op %d)' % (
            i, trig, typ & 0x7F, '*' if typ & 0x80 else ' ', sx, dep, hei, cmd, cmd >> 6, cmd & 0x3F))
        a += 8; i += 1
