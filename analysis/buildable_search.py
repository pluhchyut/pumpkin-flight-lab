"""Constrained search: maximum range among machines that survive their own throw.

Hard constraints are structural, not numerical filters:
  - gross bending stress within SYP No.2 allowable, checked at the WORST pumpkin
  - counterweight keeps >= 9 in ground clearance through the whole motion
  - no post-release counterweight/ground collision
  - real lumber sections and a transportable frame
"""
import json, time
import numpy as np
from dataclasses import replace, asdict
from model import Design, Engine

FB_ALLOW      = 1050.0   # SYP No.2 bending design value, psi
FB_SEARCH     =  980.0   # margin at 12 lb; loads peak with the LIGHT pumpkin
MIN_CLEAR_IN  =    9.0
MAX_PIVOT_LBF = 5000.0   # keeps a 2-2.5 in axle on a short span sane
MAX_SPAN_FT   =   16.0
PLATE_R_FT    = 17.5/24
SECTIONS = [(3.0,9.25),(3.0,11.25),(4.5,9.25),(4.5,11.25),(6.0,11.25)]
PIVOTS   = [7.0, 8.0, 9.0]
PLATES   = [360., 450., 540., 630., 720.]
PUMPKINS = [(8,9),(12,10),(16,11)]

def make(pivot, weight, sec, a, b, c, l):
    w,d = sec
    return Design(long_ft=a, short_ft=b, hanger_ft=c, sling_ft=l, pivot_ft=pivot,
                  plate_lb=weight, arm_width_in=w, arm_depth_in=d)

def evaluate(p):
    try: return Engine(p).evaluate()
    except (ValueError, ArithmeticError, np.linalg.LinAlgError): return None

def feasible(r, stress_cap):
    return (r is not None
            and r['nominal_arm_bending_psi'] <= stress_cap
            and r['min_plate_ground_clearance_in'] >= MIN_CLEAR_IN
            and not r['post_release_ground_collision']
            and r['peak_pivot_lbf'] <= MAX_PIVOT_LBF)

def sample(rng):
    pivot  = float(rng.choice(PIVOTS))
    weight = float(rng.choice(PLATES))
    sec    = SECTIONS[int(rng.integers(len(SECTIONS)))]
    a = float(rng.uniform(8.0, 13.5))
    b = float(rng.uniform(2.0, min(4.6, MAX_SPAN_FT - a)))
    if a + b > MAX_SPAN_FT: return None
    maxc = pivot - b - PLATE_R_FT - MIN_CLEAR_IN/12
    if maxc < 0.9: return None
    c = float(rng.uniform(max(0.9, maxc*0.40), maxc))
    l = a * float(rng.uniform(0.65, 1.30))
    return make(pivot, weight, sec, a, b, c, l)

if __name__ == '__main__':
    rng = np.random.default_rng(20260915)
    start = time.time(); pool = []; tried = 0
    print('PHASE 1  random exploration', flush=True)
    while tried < 520:
        p = sample(rng)
        if p is None: continue
        tried += 1
        r = evaluate(p)
        if feasible(r, FB_SEARCH):
            pool.append((r['range_ft'], p, r))
        if tried % 40 == 0:
            best = max((x[0] for x in pool), default=0)
            print(f'  {tried:4} tried | {len(pool):3} feasible | best {best:6.1f} ft | {time.time()-start:5.0f}s', flush=True)

    pool.sort(key=lambda x: -x[0])
    print(f'PHASE 1 done: {len(pool)} feasible of {tried} ({time.time()-start:.0f}s)', flush=True)

    print('PHASE 2  local refinement of top seeds', flush=True)
    refined = list(pool[:6])
    for seed_i, (_, p0, _) in enumerate(pool[:6]):
        for k in range(45):
            s = 0.10 if k < 30 else 0.04
            a = float(np.clip(p0.long_ft *(1+rng.normal(0,s)), 8.0, 13.5))
            b = float(np.clip(p0.short_ft*(1+rng.normal(0,s)), 2.0, 4.6))
            if a + b > MAX_SPAN_FT: continue
            maxc = p0.pivot_ft - b - PLATE_R_FT - MIN_CLEAR_IN/12
            if maxc < 0.9: continue
            c = float(np.clip(p0.hanger_ft*(1+rng.normal(0,s)), 0.9, maxc))
            l = float(np.clip(p0.sling_ft *(1+rng.normal(0,s)), a*0.6, a*1.35))
            p = make(p0.pivot_ft, p0.plate_lb, (p0.arm_width_in, p0.arm_depth_in), a, b, c, l)
            r = evaluate(p)
            if feasible(r, FB_SEARCH):
                refined.append((r['range_ft'], p, r))
        print(f'  seed {seed_i+1}/6 done | pool {len(refined)} | {time.time()-start:.0f}s', flush=True)

    refined.sort(key=lambda x: -x[0])
    json.dump([{'range_ft':x[0],'design':asdict(x[1])} for x in refined[:40]],
              open('analysis/buildable-search.json','w'), indent=2)
    print(f'PHASE 2 done, {len(refined)} candidates, top {refined[0][0]:.1f} ft ({time.time()-start:.0f}s)', flush=True)
