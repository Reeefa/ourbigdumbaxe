import sys,struct
r=open(sys.argv[1],'rb').read()
st=int(sys.argv[2])
w=lambda a: struct.unpack('>H',r[a:a+2])[0]
b=0x07471E; a=b+w(b+2*st)
cols,rows=r[a]+1,r[a+1]+1; lay=struct.unpack('>I',r[a+2:a+6])[0]; width=w(a+6)
M=[[0]*(cols*20) for _ in range(rows*28)]
p=lay
for by in range(rows):
  for bx in range(cols):
    off=w(p); p+=2
    q=lay+off; buf=[]
    while True:
      n=r[q]; q+=1
      if n==0: break
      v=r[q]; q+=1; buf+= [v]*n
    buf=(buf+[0]*560)[:560]
    for yy in range(28):
      for xx in range(20):
        M[by*28+yy][bx*20+xx]=buf[yy*20+xx]
x0=int(sys.argv[3]) if len(sys.argv)>3 else 0; x1=int(sys.argv[4]) if len(sys.argv)>4 else cols*160
print('cols',cols,'rows',rows,'width',width,'layout',hex(lay))
for y,row in enumerate(M):
  print('%3d %4d '%(y,y*8+256), ''.join('%X'%(c&15) if c else '.' for c in row[x0//8:x1//8]))
