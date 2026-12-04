import sys,struct,collections,json
exec(open('stagefull.py').read().split("for st,(recs,locks,waves) in res.items():")[0])
VAR={0:'B8',1:'B8',5:'B8',2:'B9',3:'B9',4:'BA',6:'BB',7:'BB',8:'BB'}
KN={'soldierA':0,'soldierB':1,'tallSoldier':2,'giant':3,'carrier(kind4)':4,'hulk':5,'knight':7,'overlord':8}
def apply(v,op):
    if 3<=op<=8: v['B8']=op-3
    elif 9<=op<=11: v['B9']=op-9
    elif 12<=op<=14: v['BA']=op-12
    elif 15<=op<=17: v['BB']=op-15
def ent(t,c,v):
    n=name(t); op=c&0x3F; f=DIFF[c>>6]
    tag='' if f=='all' else '['+f+']'
    if n in KN: n+='/v%d'%v[VAR[KN[n]]]
    if op in (21,22): return '%s on %s%s'%(n,'tail/breath beast' if op==21 else 'sweep beast',tag)
    if op in (0,1,2,41,42) or 28<=op<=36: 
        extra={1:' (when a slot frees)',2:' (when a slot frees)',41:' (from the edge)',42:' (placed)'}.get(op,'')
        if 28<=op<=36: extra=' (scripted entrance)'
        return n+tag+extra
    return None
out={}
for st,(recs,locks,waves) in res.items():
    v={'B8':0,'B9':0,'BA':0,'BB':0}
    events=[]; ri=0
    print('==== stage',st+1)
    lines=[]
    for li,lp in enumerate(locks+[99999]):
        seg=[]
        while ri<len(recs) and recs[ri][0]<=lp+320:
            r=recs[ri]; op=r[5]&0x3F; apply(v,op)
            e=ent(r[2],r[5],v)
            if e: seg.append('%d:%s'%(r[0],e))
            ri+=1
        if seg: print("  before lock (camera to %s): "%(lp if lp<99999 else "end")+'; '.join(seg))
        if li<len(locks):
            gs=[]
            for grp in waves[li]:
                if isinstance(grp,str): gs.append(grp); continue
                es=[]
                for t,c in grp:
                    apply(v,c&0x3F); e=ent(t,c,v)
                    if e: es.append(e)
                gs.append(' + '.join(es) if es else '(set-up only)')
            print('  LOCK %d at %d: '%(li+1,lp)+(' | then | '.join(gs) if gs else 'clear what is on screen'))
