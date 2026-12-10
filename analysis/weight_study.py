from model import Design, Engine
from study import score
from scipy.optimize import differential_evolution
import json
import time

rows=[];start=time.time()
# Compact-frame arm <=14 feet and modular-frame arm <=16 feet.
# Nominal 12 lb projectile; finite, declared geometry bounds.
for category,h,amin,amax,bmin,bmax,maxlen in [('compact',7.,8.,11.,1.8,3.8,14.),('modular',9.,9.8,13.5,2.2,4.6,16.)]:
    for weight in [180.,270.,360.,450.,540.,720.]:
        def objective(x):
            a,b,cf,lf=x
            if a+b>maxlen:return 100+(a+b-maxlen)*100
            c=(h-b-17.5/24-.85)*cf
            if c<.9:return 100
            p=Design(long_ft=a,short_ft=b,hanger_ft=c,sling_ft=a*lf,pivot_ft=h,plate_lb=weight)
            try:r=score(p)
            except (ValueError,ArithmeticError):r=-1
            return -r
        opt=differential_evolution(objective,[(amin,amax),(bmin,bmax),(.35,.96),(.65,1.3)],popsize=4,maxiter=9,seed=83,polish=False,tol=.01)
        a,b,cf,lf=opt.x
        # Round construction dimensions to nearest inch, sling to nearest inch.
        p=Design(long_ft=round(a*12)/12,short_ft=round(b*12)/12,hanger_ft=round((h-b-17.5/24-.85)*cf*12)/12,sling_ft=round(a*lf*12)/12,pivot_ft=h,plate_lb=weight)
        result=Engine(p).evaluate()
        result.update(category=category,search_range_ft=-opt.fun,search_evaluations=opt.nfev,search_converged=bool(opt.success))
        rows.append(result)
        with open('analysis/weight-study.json','w') as f:json.dump(rows,f,indent=2)
        print(category,weight,'range',round(result['range_ft'],1),'pivot',round(result['peak_pivot_lbf']),'psi',round(result['nominal_arm_bending_psi']),'elapsed',round(time.time()-start),flush=True)
