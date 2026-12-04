import sys
src=open('stagemd.py').read()
head=src[:src.index("for st,(recs,locks,waves) in res.items():\n    v={")]
exec(head)
v={'B8':0,'B9':0,'BA':0,'BB':0}
for rd in range(0,15):
    g=0x15+rd; ga=sub(0x0752B0,g); n=w(ga)+1; es=[]
    for k in range(n):
        e=ga+2+6*k; d0=struct.unpack('>I',rom[e:e+4])[0]; c=rom[e+5]
        v={'B8':0,'B9':0,'BA':0,'BB':0} if k==0 and False else v
        apply(v,c&0x3F); x=ent(d0&0xFF,c,v)
        es.append(x if x else 'op%d'%(c&0x3F))
    print(rd+1,'; '.join(es))
