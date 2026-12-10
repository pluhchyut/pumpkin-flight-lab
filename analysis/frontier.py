"""Range-vs-money frontier: pick a candidate with real stress margin, then
sweep counterweight, because plates dominate the budget."""
import json, math
from dataclasses import replace, asdict
from model import Design, Engine

FB_ALLOW, MARGIN = 1050.0, 0.85     # keep <=85% of SYP No.2 allowable
MIN_CLEAR_IN, MAX_PIVOT = 9.0, 5000.0
PUMPKINS = [(8,9),(12,10),(16,11)]
PLATE_PAIR = (150., 185.)

def ftin(x):
    ft=int(x+1e-9); i=round((x-ft)*12)
    if i==12: ft,i=ft+1,0
    return f"{ft} ft {i} in"
def to_inch(p):
    return replace(p, long_ft=round(p.long_ft*12)/12, short_ft=round(p.short_ft*12)/12,
                   hanger_ft=round(p.hanger_ft*12)/12, sling_ft=round(p.sling_ft*12)/12)
def sweep(p):
    out={}
    for m,dia in PUMPKINS:
        try: out[m]=Engine(replace(p,pumpkin_lb=m,pumpkin_diameter_in=dia)).evaluate()
        except Exception: return None
    return out
def worst(res):
    return {k:max(r[k] for r in res.values()) for k in
            ['peak_pivot_lbf','peak_hanger_lbf','peak_sling_resultant_lbf',
             'peak_arm_bending_lbft','nominal_arm_bending_psi']}
def ok(res):
    w=worst(res)
    return (w['nominal_arm_bending_psi']<=FB_ALLOW*MARGIN
            and min(r['min_plate_ground_clearance_in'] for r in res.values())>=MIN_CLEAR_IN
            and not any(r['post_release_ground_collision'] for r in res.values())
            and w['peak_pivot_lbf']<=MAX_PIVOT)

rows=json.load(open('analysis/buildable-search.json'))
best=None; seen=set()
for row in rows:
    p=to_inch(Design(**row['design']))
    k=(p.long_ft,p.short_ft,p.hanger_ft,p.sling_ft,p.pivot_ft,p.plate_lb,p.arm_width_in,p.arm_depth_in)
    if k in seen: continue
    seen.add(k)
    res=sweep(p)
    if res and ok(res) and (best is None or res[12]['range_ft']>best[0]):
        best=(res[12]['range_ft'],p,res)
if best is None:
    print('nothing met the 85% margin'); raise SystemExit
rng,p,res=best
w=worst(res)
print(f"GEOMETRY WITH REAL MARGIN  ({w['nominal_arm_bending_psi']:.0f} psi = "
      f"{100*w['nominal_arm_bending_psi']/FB_ALLOW:.0f}% of allowable)")
print(f"  pivot {ftin(p.pivot_ft)} | long {ftin(p.long_ft)} | short {ftin(p.short_ft)}")
print(f"  hanger {ftin(p.hanger_ft)} | sling {ftin(p.sling_ft)} | span {ftin(p.long_ft+p.short_ft)}")
print(f"  arm {round(p.arm_width_in/1.5)} plies of 2x{'12' if p.arm_depth_in>10 else '10'} "
      f"({p.arm_width_in:.1f} x {p.arm_depth_in} in), {res[12]['arm_mass_lb']:.0f} lb\n")

print("COUNTERWEIGHT FRONTIER on that geometry -- plates are the budget")
print(f"{'plates':>7}{'ea':>4}{'12lb ft':>9}{'8lb':>6}{'16lb':>6}{'pivot':>8}{'psi':>6}{'%all':>6}{'plate $ (new)':>16}")
picks={}
for wt in [270.,360.,450.,540.,630.,720.]:
    r=sweep(replace(p,plate_lb=wt))
    if r is None: continue
    ww=worst(r); n=int(round(wt/45))
    flag='' if ww['nominal_arm_bending_psi']<=FB_ALLOW else '  OVER'
    print(f"{wt:7.0f}{n:4}{r[12]['range_ft']:9.0f}{r[8]['range_ft']:6.0f}{r[16]['range_ft']:6.0f}"
          f"{ww['peak_pivot_lbf']:8.0f}{ww['nominal_arm_bending_psi']:6.0f}"
          f"{100*ww['nominal_arm_bending_psi']/FB_ALLOW:6.0f}"
          f"{PLATE_PAIR[0]*n/2:8.0f}-{PLATE_PAIR[1]*n/2:<7.0f}{flag}")
    picks[wt]=(r,ww)
json.dump({'design':asdict(p),'nominal':res[12],'worst':w},
          open('analysis/buildable-candidate.json','w'), indent=2)
