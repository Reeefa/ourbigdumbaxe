import sys,struct,collections,json
rom=open(sys.argv[1],'rb').read()
w=lambda a: struct.unpack('>H',rom[a:a+2])[0]
def sub(base,i): return base+w(base+2*i)
KIND={0x04:'soldierA',0x05:'soldierA',0x06:'soldierA',0x07:'soldierB',0x08:'tallSoldier',0x09:'giant',0x0A:'carrier(kind4)',0x0B:'hulk',0x10:'knight',0x11:'knight',0x12:'overlord',0x13:'knight',0x14:'knight',0x15:'knight',0x16:'knight',0x17:'knight',
 0x19:'soldierA',0x1A:'soldierB',0x1B:'tallSoldier',0x1C:'giant',0x1D:'carrier(kind4)',0x1E:'hulk',
 0x0D:'beastA',0x0E:'beastA',0x0F:'beastA',0x18:'beastB',0x1F:'item',0x76:'statue',0x77:'statue',0x75:'statue',0x52:'runner',0x53:'runner',0x54:'runner',0x55:'runner',0x56:'runner',0x57:'runner',0x58:'runner'}
DIFF={0:'all',1:'easy',2:'normal+hard',3:'hard'}
def name(t): return KIND.get(t&0x7F,'type%02X'%(t&0x7F))
res={}
for st in range(7):
    base=sub(0x075264,st)
    recs=[];a=base
    while True:
        d0,d1=struct.unpack('>II',rom[a:a+8]); a+=8
        trig=d0>>20; sx=(d0>>8)&0xFFF; typ=d0&0xFF; dep=d1>>20; hei=(d1>>8)&0xFFF; cmd=d1&0xFF
        if trig==4095: break
        recs.append((trig,sx,typ,dep,hei,cmd))
    locks=[];lb=sub(0x075280,st);i=0
    while True:
        p=w(lb+2*i)
        if p>=0xFF00 or p==0 or i>12: break
        locks.append(p);i+=1
    wb=sub(0x075272,st); waves=[]
    for li in range(len(locks)):
        la=sub(wb,li); groups=[]
        for j in range(10):
            g=w(la+2*j)
            if g==0: break
            if g==0xFFFF: groups.append('END'); break
            ga=sub(0x0752B0,g)
            if ga>len(rom)-64: groups.append("bad%X"%g); break
            n=w(ga)+1; ents=[]
            for k in range(n):
                e=ga+2+6*k
                d0=struct.unpack('>I',rom[e:e+4])[0]; c=rom[e+5]
                ents.append((d0&0xFF,c))
            groups.append(ents)
        waves.append(groups)
    res[st]=(recs,locks,waves)
for st,(recs,locks,waves) in res.items():
    print('==== stage',st+1,'records',len(recs),'last trig',max(r[0] for r in recs),'locks',locks)
    cnt=collections.Counter(); ops=collections.Counter()
    for r in recs:
        op=r[5]&0x3F; d=DIFF[r[5]>>6]
        if op in (0,1,2) or 28<=op<=36 or op in (41,42): cnt[(name(r[2]),d,('chase' if r[2]&0x80 else '')+(' op%d'%op if op>2 else ''))]+=1
        elif op in (21,22): cnt[(name(r[2])+' on '+('beastA' if op==21 else 'beastB'),d,'')]+=1
        else: ops[op]+=1
    for k,v in sorted(cnt.items()): print('   ',k,v)
    print('   ops',dict(ops))
    for li,g in enumerate(waves):
        s=[]
        for grp in g:
            if isinstance(grp,str): s.append(grp)
            else: s.append('+'.join('%s%s'%(name(t),'' if (c>>6)==0 else '['+DIFF[c>>6]+']') if ((c&0x3F) in (0,1,2,41,42) or 28<=(c&0x3F)<=36) else ('%s on beast%s'%(name(t),'A' if (c&0x3F)==21 else 'B') if (c&0x3F) in (21,22) else 'op%d'%(c&0x3F)) for t,c in grp))
        print('    lock',li+1,'@',locks[li],':',' | '.join(s) if s else '-')
print('==== TOTALS')
ENEMY={'soldierA','soldierB','tallSoldier','giant','carrier(kind4)','hulk','knight','overlord'}
out={}
for st,(recs,locks,waves) in res.items():
    tot={}
    for dname,dv in (('easy',1),('normal',2),('hard',3)):
        c=collections.Counter()
        def ok(code):
            f=code>>6
            return f==0 or (f==2 and dv>=2) or f==dv
        ents=[(r[2],r[5]) for r in recs]+[(t,cm) for g in waves for grp in g if not isinstance(grp,str) for t,cm in grp]
        for t,cm in ents:
            if not ok(cm): continue
            op=cm&0x3F
            n=name(t)
            if op in (21,22): c['beastRider']+=1; c[n]+=1
            elif op in (0,1,2,41,42) or 28<=op<=36:
                if n in ENEMY: c[n]+=1
                elif n=='item': c['groundItem']+=1
        c['enemies']=sum(v for k,v in c.items() if k in ENEMY)
        tot[dname]=dict(c)
    out[st+1]=tot
    print(st+1, json.dumps(tot))
json.dump(out,open('/tmp/claude-0/s/131607102555/scratchpad/stagetotals.json','w'))
