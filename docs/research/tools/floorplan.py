"""Top-down floor plan of a stage: where a body can stand, by height. Usage: python3 -I floorplan.py ROM map|gaps
Each char = 16 px along x, each line = 8 px of depth. _ plain floor (163), 1/2/3/4/6 = +16/+32/+48/+64/+96, . no floor.
gaps: sideways gaps at constant depth (filler map bands included; read with the plan)."""
import sys,struct,collections
r=open(sys.argv[1],'rb').read()
w=lambda a: struct.unpack('>H',r[a:a+2])[0]
H=[struct.unpack('>h',r[0x746BA+2*i:0x746BC+2*i])[0] for i in range(16)]
LAND={1,2,3,7,0xA,0xB,0xC,0xD,0xF}
def load(st):
  b=0x07471E; a=b+w(b+2*st)
  cols,rows=r[a]+1,r[a+1]+1; lay=struct.unpack('>I',r[a+2:a+6])[0]
  M=[[0]*(cols*20) for _ in range(rows*28)]
  p=lay
  for by in range(rows):
    for bx in range(cols):
      off=w(p); p+=2; q=lay+off; buf=[]
      while True:
        n=r[q]; q+=1
        if n==0: break
        v=r[q]; q+=1; buf+=[v]*n
      buf=(buf+[0]*560)[:560]
      for yy in range(28):
        for xx in range(20): M[by*28+yy][bx*20+xx]=buf[yy*20+xx]
  return M
FLOOR=[1,2,3,0xA,0xB,0xF,7]
def stand(M,x,d):
    hs=[]
    for t in FLOOR:
        row=d-H[t]
        if 0<=row<len(M)*8 and (M[row//8][x//8]&15)==t: hs.append(H[t])
    return max(hs) if hs else None
mode=sys.argv[2]
for st in range(7):
    M=load(st); W=len(M[0])*8
    print('== stage',st+1)
    if mode=='map':
        ds=[d for d in range(300,900,8) if any(stand(M,x,d) for x in range(0,W,16))]
        for d in range(min(ds),max(ds)+8,8):
            print('%4d '%d+''.join({None:'.',163:'_',179:'1',195:'2',211:'3',227:'4',259:'6'}[stand(M,x,d)] for x in range(0,W,16)))
        continue
    gaps={}
    for d in range(200,1000,4):
        prev=None; px=None
        for x in range(0,W,8):
            h=stand(M,x,d)
            if h is not None:
                if prev is not None and px is not None and x-px>8:
                    gaps.setdefault((px,prev,h),[]).append((d,x-px-8))
                prev=h; px=x
    out=[]
    for (px,a,b),v in gaps.items(): out.append((px,a,b,min(w for d,w in v),max(w for d,w in v),min(d for d,w in v),max(d for d,w in v)))
    out.sort()
    # merge similar
    for px,a,b,w0,w1,d0,d1 in out:
        if d1-d0>=8: print('  at x %4d: h%d -> gap %d-%d px -> h%d   depths %d-%d'%(px+8,a,w0,w1,b,d0,d1))
