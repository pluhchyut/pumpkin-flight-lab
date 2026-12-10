"""Round search winners to buildable dimensions and re-verify at the worst pumpkin."""
import json, math
import numpy as np
from dataclasses import replace, asdict
from model import Design, Engine

FB_ALLOW, MIN_CLEAR_IN, MAX_PIVOT_LBF = 1050.0, 9.0, 5000.0
PUMPKINS = [(8,9),(12,10),(16,11)]

def ftin(x):
    ft = int(x + 1e-9); inch = round((x-ft)*12)
    if inch == 12: ft, inch = ft+1, 0
    return f"{ft} ft {inch} in"

def to_inch(p):
    return replace(p, long_ft=round(p.long_ft*12)/12, short_ft=round(p.short_ft*12)/12,
                   hanger_ft=round(p.hanger_ft*12)/12, sling_ft=round(p.sling_ft*12)/12)

def full(p):
    out = {}
    for m, dia in PUMPKINS:
        try: out[m] = Engine(replace(p, pumpkin_lb=m, pumpkin_diameter_in=dia)).evaluate()
        except Exception: return None
    return out

def verdict(res):
    return (max(r['nominal_arm_bending_psi'] for r in res.values()) <= FB_ALLOW
            and min(r['min_plate_ground_clearance_in'] for r in res.values()) >= MIN_CLEAR_IN
            and not any(r['post_release_ground_collision'] for r in res.values())
            and max(r['peak_pivot_lbf'] for r in res.values()) <= MAX_PIVOT_LBF)

if __name__ == '__main__':
    rows = json.load(open('analysis/buildable-search.json'))
    winners = []
    seen = set()
    for row in rows[:25]:
        p = to_inch(Design(**row['design']))
        key = (p.long_ft,p.short_ft,p.hanger_ft,p.sling_ft,p.pivot_ft,p.plate_lb,p.arm_depth_in,p.arm_width_in)
        if key in seen: continue
        seen.add(key)
        res = full(p)
        if res and verdict(res):
            winners.append((res[12]['range_ft'], p, res))
    winners.sort(key=lambda x: -x[0])
    if not winners:
        print('No candidate survived rounding + worst-pumpkin check.'); raise SystemExit

    print(f"{len(winners)} candidates survive rounding and the 8 lb worst case\n")
    print(f"{'rng12':>7}{'pivot':>7}{'plates':>7}{'section':>12}{'maxPSI':>8}{'maxPivot':>10}{'clr':>7}  geometry L/S/H/sling")
    for rng, p, res in winners[:8]:
        print(f"{rng:7.0f}{p.pivot_ft:7.0f}{p.plate_lb:7.0f}"
              f"{p.arm_width_in:6.1f}x{p.arm_depth_in:<5.2f}"
              f"{max(r['nominal_arm_bending_psi'] for r in res.values()):8.0f}"
              f"{max(r['peak_pivot_lbf'] for r in res.values()):10.0f}"
              f"{min(r['min_plate_ground_clearance_in'] for r in res.values()):7.1f}"
              f"  {p.long_ft:.2f}/{p.short_ft:.2f}/{p.hanger_ft:.2f}/{p.sling_ft:.2f}")

    rng, p, res = winners[0]
    n = res[12]
    print("\n" + "="*64)
    print("RECOMMENDED BUILDABLE CANDIDATE")
    print("="*64)
    print(f"  pivot height        {ftin(p.pivot_ft)}")
    print(f"  long arm            {ftin(p.long_ft)}")
    print(f"  short arm           {ftin(p.short_ft)}")
    print(f"  hanger to plates    {ftin(p.hanger_ft)}")
    print(f"  sling               {ftin(p.sling_ft)}")
    print(f"  arm span            {ftin(p.long_ft+p.short_ft)}")
    plies = round(p.arm_width_in/1.5); nom = {9.25:'2x10', 11.25:'2x12'}.get(p.arm_depth_in, f'{p.arm_depth_in}in')
    print(f"  arm section         {plies} plies of {nom}  ({p.arm_width_in:.1f} x {p.arm_depth_in} in, S={p.arm_width_in*p.arm_depth_in**2/6:.1f} in^3)")
    print(f"  arm mass            {n['arm_mass_lb']:.0f} lb")
    print(f"  counterweight       {p.plate_lb:.0f} lb = {p.plate_lb/45:.0f} x 45 lb ({p.plate_lb/90:.0f} per side)")
    print(f"\n  RANGE   8 lb {res[8]['range_ft']:.0f} ft | 12 lb {res[12]['range_ft']:.0f} ft | 16 lb {res[16]['range_ft']:.0f} ft")
    mx = {k: max(r[k] for r in res.values()) for k in
          ['peak_pivot_lbf','peak_hanger_lbf','peak_sling_resultant_lbf','peak_arm_bending_lbft','nominal_arm_bending_psi']}
    print(f"\n  WORST-CASE LOADS across 8-16 lb pumpkins:")
    print(f"    pivot resultant   {mx['peak_pivot_lbf']:.0f} lbf")
    print(f"    hanger resultant  {mx['peak_hanger_lbf']:.0f} lbf")
    print(f"    sling resultant   {mx['peak_sling_resultant_lbf']:.0f} lbf")
    print(f"    arm moment        {mx['peak_arm_bending_lbft']:.0f} lb-ft")
    print(f"    bending stress    {mx['nominal_arm_bending_psi']:.0f} psi  = {100*mx['nominal_arm_bending_psi']/FB_ALLOW:.0f}% of SYP No.2 allowable")
    print(f"    plate clearance   {min(r['min_plate_ground_clearance_in'] for r in res.values()):.1f} in")
    print(f"\n  RELEASE (12 lb):  {n['release_angle_deg']:.1f} deg at {n['release_height_ft']:.1f} ft, {n['release_speed_mps']:.1f} m/s, t={n['release_time']:.3f}s")
    print(f"    finger angle off arm centerline: {360-n['release_relative_angle_deg']:.1f} deg trailing")
    print(f"\n  AXLE (sigma = 32*M/(pi*d^3), M = load*span/4), at {mx['peak_pivot_lbf']:.0f} lbf:")
    for span in [12,18,24]:
        M = mx['peak_pivot_lbf']*span/4
        print("    span %2d in  " % span + " | ".join(f"d={d}\": {32*M/(math.pi*d**3):6.0f} psi" for d in [2.0,2.5,3.0]))
    per = mx['peak_pivot_lbf']/2
    print(f"\n  BEARING ON TIMBER: {per:.0f} lbf/support -> {3*per/565:.1f} in^2 at 3x margin (~{math.sqrt(3*per/565):.1f} in square plate)")
    json.dump({'design':asdict(p),'nominal':n,'worst':mx}, open('analysis/buildable-candidate.json','w'), indent=2)
    print("\n  written to analysis/buildable-candidate.json")
