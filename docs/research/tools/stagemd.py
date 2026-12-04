import sys,collections
exec(open('stagefull.py').read().split("for st,(recs,locks,waves) in res.items():")[0])
VAR={0:'B8',1:'B8',5:'B8',2:'B9',3:'B9',4:'BA',6:'BB',7:'BB',8:'BB'}
KN={'soldierA':0,'soldierB':1,'tallSoldier':2,'giant':3,'carrier(kind4)':4,'hulk':5,'knight':7,'overlord':8}
NICE={'soldierA':'soldier A','soldierB':'soldier B','tallSoldier':'tall soldier','giant':'giant','carrier(kind4)':'pot carrier','hulk':'hulk','knight':'knight','overlord':'Overlord','statue':'statue (scenery)','item':'food on the ground','runner':'fleeing villager (scenery)'}
def apply(v,op):
    if 3<=op<=8: v['B8']=op-3
    elif 9<=op<=11: v['B9']=op-9
    elif 12<=op<=14: v['BA']=op-12
    elif 15<=op<=17: v['BB']=op-15
def ent(t,c,v):
    n=name(t); op=c&0x3F; f=c>>6
    tag={0:'',1:' (easy only)',2:' (normal, hard)',3:' (hard only)'}[f]
    s=NICE.get(n,n)
    if n in KN: s+=' v%d'%v[VAR[KN[n]]]
    if op in (21,22): return s+' riding a '+('tail/breath beast' if op==21 else 'sweep beast')+tag
    if op in (0,1,2,41,42) or 28<=op<=36:
        extra={1:', waits for a free slot',2:', waits for a free slot',41:', from the screen edge'}.get(op,'')
        if 28<=op<=36: extra=', walks in on cue'
        return s+extra+tag
    if 37<=op<=40: return 'GATE'
    return None
for st,(recs,locks,waves) in res.items():
    v={'B8':0,'B9':0,'BA':0,'BB':0}; ri=0
    print('\n#### Stage %d'%(st+1))
    print('| # | Camera stops at | Gap from last | Comes in on the way (spawn point = screen right edge position) | Lock waves (each comes when the last is beaten) |')
    print('| --- | --- | --- | --- | --- |')
    prev=0
    for li,lp in enumerate(locks):
        seg=[]
        while ri<len(recs) and recs[ri][0]<=lp+320:
            r=recs[ri]; apply(v,r[5]&0x3F); e=ent(r[2],r[5],v)
            if e and e!='GATE': seg.append('%d: %s'%(r[0],e))
            ri+=1
        gs=[]
        for grp in waves[li]:
            if isinstance(grp,str): gs.append('**stage clear**' if grp=='END' else grp); continue
            es=[]
            for t,c in grp:
                apply(v,c&0x3F); e=ent(t,c,v)
                if e: es.append(e)
            if es==['GATE'] or (es and all(x=='GATE' for x in es)): gs.append('a gate opens'); continue
            es=[x for x in es if x!='GATE']
            if es: gs.append(' + '.join(es))
        print('| %d | %d | %d | %s | %s |'%(li+1,lp,lp-prev,'; '.join(seg) if seg else '—',' → '.join(gs) if gs else 'none: beat what is on screen'))
        prev=lp
