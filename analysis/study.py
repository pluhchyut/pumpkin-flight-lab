"""Bounded feasibility sweep, not a global optimization or certified design."""
from dataclasses import replace
import json
import time
import numpy as np
from model import Design, Engine, FT, G, FORWARD_X

def score(p):
    e=Engine(p)
    ts,states,tl,*_=e.integrate(max_step=.018)
    samples=[]
    for t,s in zip(ts,states):
        if t >= tl and s[2] >= np.pi:
            break  # First conventional sling sweep only.
        acc,N=e.acc(s,t<tl)
        k=e.kinematics(s,acc)
        fs=e.mp*(k['ap']+np.array([0.,G]))-np.array([0.,N])
        tension=-np.dot(fs,e.e(s[2]))
        if t>.02 and (tension<-.1 or k['cw'][1]-e.rc < e.floor+.05 or (t>tl+.01 and k['payload'][1]<e.y0-.005)):
            break
        vx,vy=k['vp']
        if t>=tl and FORWARD_X*vx>1 and vy>0:
            h=k['payload'][1]-e.rp
            rv=FORWARD_X*(k['payload'][0]+vx*(vy+np.sqrt(vy*vy+2*G*h))/G)
            samples.append((rv,k))
    if not samples:return -1
    ranked=sorted(samples,key=lambda x:x[0],reverse=True)
    chosen=ranked[:1]+ranked[5:50:8]
    return max(e.ballistic(k['payload'],k['vp'],dt=.05)['range_ft'] for _,k in chosen)

if __name__=='__main__':
    rng=np.random.default_rng(418)
    rows=[]; start=time.time()
    # Two explicit study envelopes. Height excludes bearing/beam thickness.
    # Hanger ensures plate bottom > 9 in above ground at vertical rest.
    for category,h,amin,amax,bmin,bmax in [('compact',7.,8.5,12.,1.7,3.4),('modular',9.,10.5,14.,2.,4.3)]:
        for i in range(65):
            a=rng.uniform(amin,amax);b=rng.uniform(bmin,bmax)
            max_c=h-b-(17.5/24)-.85
            c=rng.uniform(max(.8,max_c*.50),max_c)
            sling=a*rng.uniform(.65,1.15)
            p=Design(long_ft=a,short_ft=b,hanger_ft=c,sling_ft=sling,pivot_ft=h)
            try:r=score(p)
            except (ValueError,np.linalg.LinAlgError):r=-1
            rows.append(dict(category=category,range_ft=r,design=p.__dict__))
            if i%15==0:print(category,i,'best',round(max(x['range_ft'] for x in rows if x['category']==category),1),'elapsed',round(time.time()-start),flush=True)
    with open('analysis/sweep.json','w') as f:json.dump(rows,f,indent=2)
    for category in ['compact','modular']:
        best=sorted([r for r in rows if r['category']==category],key=lambda x:x['range_ft'],reverse=True)[:4]
        print(category,json.dumps(best,indent=2),flush=True)
