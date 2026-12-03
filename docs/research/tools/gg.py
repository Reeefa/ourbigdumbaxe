"""Decode Mega Drive Game Genie codes to (ROM address, new word) and show the ROM's original word.
Usage: python3 -I gg.py ROM CODE [CODE...]"""
import sys, struct
CH = "ABCDEFGHJKLMNPRSTVWXYZ0123456789"
def decode(code):
    c = code.replace('-', '').upper()
    a = d = 0
    for i, ch in enumerate(c):
        n = CH.index(ch)
        if i == 0: d |= n << 3
        elif i == 1: d |= n >> 2; a |= (n & 3) << 14
        elif i == 2: a |= n << 9
        elif i == 3: a |= ((n & 0xF) << 20) | ((n >> 4) << 8)
        elif i == 4: d |= (n & 1) << 12; a |= (n >> 1) << 16
        elif i == 5: d |= ((n & 1) << 15) | ((n >> 1) << 8)
        elif i == 6: d |= (n >> 3) << 13; a |= (n & 7) << 5
        elif i == 7: a |= n
    return a, d
if __name__ == '__main__':
    rom = open(sys.argv[1], 'rb').read()
    for code in sys.argv[2:]:
        a, d = decode(code)
        o = struct.unpack('>H', rom[a:a+2])[0] if a + 2 <= len(rom) else None
        print(f"{code}  addr {a:06X}  new {d:04X}  was {o:04X}" if o is not None else f"{code} addr {a:06X} out of range")
