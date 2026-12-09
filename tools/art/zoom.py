# zoom.py <image> x0 y0 x1 y1 <scale> <out>: a close look at part of a picture, with a 10 px grid
import sys
from PIL import Image, ImageDraw
im=Image.open(sys.argv[1]).convert("RGB"); x0,y0,x1,y1,s=map(int,sys.argv[2:7])
c=im.crop((x0,y0,x1,y1)).resize(((x1-x0)*s,(y1-y0)*s),Image.NEAREST); d=ImageDraw.Draw(c)
for x in range(x0-x0%10+10,x1,10): d.line([((x-x0)*s,0),((x-x0)*s,4)],fill=(255,255,0)); (x%50==0) and d.text(((x-x0)*s+2,4),str(x),fill=(255,255,0))
for y in range(y0-y0%10+10,y1,10): d.line([(0,(y-y0)*s),(4,(y-y0)*s)],fill=(255,255,0)); (y%50==0) and d.text((6,(y-y0)*s),str(y),fill=(255,255,0))
c.save(sys.argv[7])
