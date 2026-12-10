from model import Design,Engine
from dataclasses import replace
import json
rows=[]
for depth in [7.25,9.25]:
 for weight in [180,270,360,450,540,720]:
  p=Design(arm_depth_in=depth,plate_lb=weight)
  r=Engine(p).evaluate();r['category']='practical';rows.append(r)
  print('depth',depth,'weight',weight,'range',round(r['range_ft']),'pivot',round(r['peak_pivot_lbf']),'stress',round(r['nominal_arm_bending_psi']),flush=True)
with open('analysis/practical-study.json','w') as f:json.dump(rows,f,indent=2)
