"""Small 68000 disassembler for reading the original's ROM (research notes only).
Usage: python3 -I m68k.py ROM START [COUNT_INSTRUCTIONS]   (START hex, e.g. 1000)
Covers the common integer instruction set; unknown words print as dc.w."""
import sys, struct

SZ = {0: 'b', 1: 'w', 2: 'l'}
CC = ['t', 'f', 'hi', 'ls', 'cc', 'cs', 'ne', 'eq', 'vc', 'vs', 'pl', 'mi', 'ge', 'lt', 'gt', 'le']


class D:
    def __init__(self, rom, pc):
        self.rom, self.pc = rom, pc

    def w(self):
        v = struct.unpack('>H', self.rom[self.pc:self.pc + 2])[0]
        self.pc += 2
        return v

    def sw(self):
        v = self.w()
        return v - 0x10000 if v & 0x8000 else v

    def l(self):
        return (self.w() << 16) | self.w()

    def imm(self, s):
        if s == 'b': return '#$%02X' % (self.w() & 0xFF)
        if s == 'w': return '#$%04X' % self.w()
        return '#$%08X' % self.l()

    def ext(self, an):
        e = self.w()
        r = ('a' if e & 0x8000 else 'd') + str((e >> 12) & 7) + ('.l' if e & 0x800 else '.w')
        d8 = e & 0xFF
        d8 = d8 - 0x100 if d8 & 0x80 else d8
        return '%d(%s,%s)' % (d8, an, r)

    def ea(self, mode, reg, s='w'):
        if mode == 0: return 'd%d' % reg
        if mode == 1: return 'a%d' % reg
        if mode == 2: return '(a%d)' % reg
        if mode == 3: return '(a%d)+' % reg
        if mode == 4: return '-(a%d)' % reg
        if mode == 5: return '$%X(a%d)' % (self.sw() & 0xFFFF, reg) if True else ''
        if mode == 6: return self.ext('a%d' % reg)
        if reg == 0: return '($%04X).w' % self.w()
        if reg == 1: return '($%08X).l' % self.l()
        if reg == 2:
            base = self.pc
            d = self.sw()
            return '$%06X(pc)' % ((base + d) & 0xFFFFFF)
        if reg == 3:
            base = self.pc
            return self.ext('pc@%06X' % base)
        if reg == 4: return self.imm(s)
        return '?'


def regs(mask, rev=False):
    names = ['d%d' % i for i in range(8)] + ['a%d' % i for i in range(8)]
    if rev: mask = int('{:016b}'.format(mask)[::-1], 2)
    return '/'.join(n for i, n in enumerate(names) if mask >> i & 1)


def one(rom, pc):
    d = D(rom, pc)
    op = d.w()
    hi = op >> 12
    m, r = (op >> 3) & 7, op & 7
    rn = (op >> 9) & 7
    try:
        if op == 0x4E75: return d, 'rts'
        if op == 0x4E73: return d, 'rte'
        if op == 0x4E71: return d, 'nop'
        if op == 0x4E77: return d, 'rtr'
        if hi == 0:
            if op & 0x100 and m == 1:
                return d, 'movep ...'
            if op & 0x100:
                k = ['btst', 'bchg', 'bclr', 'bset'][(op >> 6) & 3]
                return d, '%s d%d,%s' % (k, rn, d.ea(m, r, 'b'))
            top = (op >> 9) & 7
            if top == 4:
                k = ['btst', 'bchg', 'bclr', 'bset'][(op >> 6) & 3]
                b = d.w() & 0xFF
                return d, '%s #%d,%s' % (k, b, d.ea(m, r, 'b'))
            k = {0: 'ori', 1: 'andi', 2: 'subi', 3: 'addi', 5: 'eori', 6: 'cmpi'}.get(top)
            s = SZ.get((op >> 6) & 3)
            if k and s:
                i = d.imm(s)
                if m == 7 and r == 4: return d, '%s.%s %s,%s' % (k, s, i, 'ccr' if s == 'b' else 'sr')
                return d, '%s.%s %s,%s' % (k, s, i, d.ea(m, r, s))
        if hi in (1, 2, 3):
            s = {1: 'b', 3: 'w', 2: 'l'}[hi]
            src = d.ea(m, r, s)
            dm = (op >> 6) & 7
            if dm == 1: return d, 'movea.%s %s,a%d' % (s, src, rn)
            return d, 'move.%s %s,%s' % (s, src, d.ea(dm, rn, s))
        if hi == 4:
            if op & 0xFFF8 == 0x4840: return d, 'swap d%d' % r
            if op & 0xFFF8 == 0x4880: return d, 'ext.w d%d' % r
            if op & 0xFFF8 == 0x48C0: return d, 'ext.l d%d' % r
            if op & 0xFFF8 == 0x4E50: return d, 'link a%d,#%d' % (r, d.sw())
            if op & 0xFFF8 == 0x4E58: return d, 'unlk a%d' % r
            if op & 0xFFF0 == 0x4E40: return d, 'trap #%d' % (op & 15)
            if op & 0xFFC0 == 0x4E80: return d, 'jsr %s' % d.ea(m, r)
            if op & 0xFFC0 == 0x4EC0: return d, 'jmp %s' % d.ea(m, r)
            if op & 0xFFC0 == 0x4840: return d, 'pea %s' % d.ea(m, r, 'l')
            if op & 0xF1C0 == 0x41C0: return d, 'lea %s,a%d' % (d.ea(m, r, 'l'), rn)
            if op & 0xFB80 == 0x4880:
                s = 'l' if op & 0x40 else 'w'
                mask = d.w()
                if op & 0x400: return d, 'movem.%s %s,%s' % (s, d.ea(m, r, s), regs(mask))
                return d, 'movem.%s %s,%s' % (s, regs(mask, m == 4), d.ea(m, r, s))
            if op & 0xFFC0 == 0x4AC0: return d, 'tas %s' % d.ea(m, r, 'b')
            if op & 0xFFC0 == 0x46C0: return d, 'move %s,sr' % d.ea(m, r)
            if op & 0xFFC0 == 0x44C0: return d, 'move %s,ccr' % d.ea(m, r)
            if op & 0xFFC0 == 0x40C0: return d, 'move sr,%s' % d.ea(m, r)
            if op & 0xF1C0 == 0x4180: return d, 'chk %s,d%d' % (d.ea(m, r), rn)
            s = SZ.get((op >> 6) & 3)
            if s:
                k = {0x40: 'negx', 0x42: 'clr', 0x44: 'neg', 0x46: 'not', 0x4A: 'tst'}.get(op >> 8)
                if k: return d, '%s.%s %s' % (k, s, d.ea(m, r, s))
        if hi == 5:
            if (op >> 6) & 3 == 3:
                c = CC[(op >> 8) & 15]
                if m == 1:
                    base = d.pc
                    return d, 'db%s d%d,$%06X' % (c, r, base + d.sw())
                return d, 's%s %s' % (c, d.ea(m, r, 'b'))
            s = SZ[(op >> 6) & 3]
            q = rn or 8
            return d, '%s.%s #%d,%s' % ('subq' if op & 0x100 else 'addq', s, q, d.ea(m, r, s))
        if hi == 6:
            c = (op >> 8) & 15
            k = 'bra' if c == 0 else 'bsr' if c == 1 else 'b' + CC[c]
            disp = op & 0xFF
            base = d.pc
            if disp == 0:
                disp = d.sw()
            elif disp & 0x80:
                disp -= 0x100
            return d, '%s $%06X' % (k, base + disp)
        if hi == 7:
            v = op & 0xFF
            return d, 'moveq #%d,d%d' % (v - 256 if v & 0x80 else v, rn)
        if hi in (8, 0xC, 9, 0xB, 0xD):
            om = (op >> 6) & 7
            if hi in (8, 0xC) and om in (3, 7):
                k = {8: 'div', 0xC: 'mul'}[hi] + ('s' if om == 7 else 'u')
                return d, '%s.w %s,d%d' % (k, d.ea(m, r), rn)
            if hi in (9, 0xD, 0xB) and om in (3, 7):
                s = 'l' if om == 7 else 'w'
                k = {9: 'suba', 0xD: 'adda', 0xB: 'cmpa'}[hi]
                return d, '%s.%s %s,a%d' % (k, s, d.ea(m, r, s), rn)
            if hi == 0xC and op & 0x1F8 in (0x140, 0x148, 0x188):
                return d, 'exg ...'
            s = SZ[om & 3]
            k = {8: 'or', 0xC: 'and', 9: 'sub', 0xD: 'add', 0xB: 'cmp' if om < 4 else 'eor'}[hi]
            if hi == 0xB and om >= 4 and m == 1: return d, 'cmpm ...'
            if om < 4: return d, '%s.%s %s,d%d' % (k, s, d.ea(m, r, s), rn)
            if m < 2 and hi in (9, 0xD): return d, '%sx ...' % k
            return d, '%s.%s d%d,%s' % (k, s, rn, d.ea(m, r, s))
        if hi == 0xE:
            if (op >> 6) & 3 == 3:
                k = ['as', 'ls', 'rox', 'ro'][(op >> 9) & 3] + ('l' if op & 0x100 else 'r')
                return d, '%s.w %s' % (k, d.ea(m, r))
            s = SZ[(op >> 6) & 3]
            k = ['as', 'ls', 'rox', 'ro'][(op >> 3) & 3] + ('l' if op & 0x100 else 'r')
            cnt = 'd%d' % rn if op & 0x20 else '#%d' % (rn or 8)
            return d, '%s.%s %s,d%d' % (k, s, cnt, r)
    except (IndexError, struct.error):
        pass
    d.pc = pc + 2
    return d, 'dc.w $%04X' % op


def dis(rom, pc, n):
    out = []
    for _ in range(n):
        d, t = one(rom, pc)
        raw = rom[pc:d.pc].hex()
        out.append('%06X  %-20s %s' % (pc, raw, t))
        pc = d.pc
    return out


if __name__ == '__main__':
    rom = open(sys.argv[1], 'rb').read()
    print('\n'.join(dis(rom, int(sys.argv[2], 16), int(sys.argv[3]) if len(sys.argv) > 3 else 30)))
