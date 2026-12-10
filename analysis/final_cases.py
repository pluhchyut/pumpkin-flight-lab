from model import Design,Engine
from dataclasses import replace
import json,numpy as np
rows=json.load(open('analysis/screened-study.json'))
p=Design(**next(r['design'] for r in rows if r['design']['plate_lb']==450))
results=[]
for w in [270,360,450,540,720]:
 for mass in [8,12,16]:
  pp=replace(p,plate_lb=w,pumpkin_lb=mass,pumpkin_diameter_in={8:9,12:10,16:11}[mass])
  r=Engine(pp).evaluate();results.append(r)
  print(w,mass,round(r['range_ft']),round(r['peak_pivot_lbf']),round(r['nominal_arm_bending_psi']),flush=True)
with open('analysis/final-cases.json','w') as f:json.dump(results,f,indent=2)
# Assumption sensitivity for nominal candidate. Damping values are illustrative, not measured.
sens=[]
for name,kw in [('baseline',{}),('high drag',{'cd':.9}),('lower drag',{'cd':.4}),('heavier arm',{'timber_density':650}),('illustrative joint damping',{'arm_damping':5,'hinge_damping':1}),('heavier hanger',{'hanger_lb':30})]:
 r=Engine(replace(p,**kw)).evaluate();r['case']=name;sens.append(r)
 print(name,round(r['range_ft'],1),flush=True)
with open('analysis/sensitivity.json','w') as f:json.dump(sens,f,indent=2)
with open('analysis/recommended.json','w') as f:json.dump(Engine(p).evaluate(include_series=True),f)
