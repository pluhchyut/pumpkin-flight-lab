"""Search for lower-load candidates. Numerical screening limits, NOT allowable capacities."""
from model import Design,Engine
from dataclasses import replace
from scipy.optimize import differential_evolution
import numpy as np,json,time
rows=[];rng=np.random.default_rng(872);start=time.time()
for weight in [270,360,450,540]:
 candidates=[]
 # Long/hanger choices that keep the hanger extended, with >=9 inch rest clearance.
 for i in range(32):
  a=rng.uniform(8.7,10.7);b=rng.uniform(2.1,3.1)
  maxc=7-b-17.5/24-.8;c=rng.uniform(maxc*.75,maxc)
  l=a*rng.uniform(.75,1.15)
  p=Design(long_ft=round(a*12)/12,short_ft=round(b*12)/12,hanger_ft=round(c*12)/12,sling_ft=round(l*12)/12,plate_lb=weight,arm_depth_in=9.25)
  try:r=Engine(p).evaluate()
  except (ValueError,ArithmeticError):continue
  r['category']='screened';r['screen_pass']=r['peak_pivot_lbf']<=2500 and r['peak_hanger_lbf']<=2500 and r['nominal_arm_bending_psi']<=600 and not r['post_release_ground_collision']
  candidates.append(r)
 good=[r for r in candidates if r['screen_pass']]
 best=max(good,key=lambda x:x['range_ft']) if good else min(candidates,key=lambda x:x['peak_pivot_lbf'])
 rows.append(best)
 with open('analysis/screened-study.json','w') as f:json.dump(rows,f,indent=2)
 print(weight,'range',round(best['range_ft']),'pivot',round(best['peak_pivot_lbf']),'stress',round(best['nominal_arm_bending_psi']),'pass',best['screen_pass'],'elapsed',round(time.time()-start),flush=True)
