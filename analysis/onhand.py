"""Cost with pipe + plates already owned, and what pipe sizes actually work."""
import json, math
SIGMA = 20000.0
c = json.load(open('analysis/buildable-candidate.json'))
P, H = c['worst']['peak_pivot_lbf'], c['worst']['peak_hanger_lbf']

PIPE = {'1-1/4" sch40':(0.2350,1.660), '1-1/2" sch40':(0.3262,1.900),
        '2" sch40':(0.5606,2.375), '2-1/2" sch40':(1.0636,2.875), '3" sch40':(1.7242,3.500)}
BAR  = {'1-1/4" solid':(0.1917,1.25), '1-1/2" solid':(0.3313,1.50),
        '1-3/4" solid':(0.5258,1.75), '2" solid':(0.7854,2.00)}

print(f"Design loads: pivot {P:.0f} lbf | hanger {H:.0f} lbf\n")
print("MAIN AXLE -- max bearing span for stock you may already have")
print(f"{'stock':>16}{'S in^3':>9}{'max span':>10}   verdict")
for tbl in (PIPE, BAR):
    for n,(S,od) in tbl.items():
        span = 4*S*SIGMA/P
        v = 'fine, easy' if span>=18 else ('usable - keep bearings tight' if span>=10 else 'too small')
        print(f"{n:>16}{S:9.3f}{span:9.1f}in   {v}")

print(f"\nWEIGHT SHAFT -- must ALSO pass the plate bore (~1.98 in for Olympic)")
print(f"{'stock':>16}{'OD':>7}{'max cheek spacing':>19}   verdict")
for tbl in (PIPE, BAR):
    for n,(S,od) in tbl.items():
        if od > 1.95: continue
        span = 4*S*SIGMA/H
        print(f"{n:>16}{od:7.3f}{span:16.1f}in   {'ok' if span>=8 else 'cheeks must be very close'}")

U = {'2x10x16 SYP':(30.,42.), '2x8x12 SYP':(14.,20.), '2x6x12 SPF':(11.,16.),
     'ply':(55.,80.), 'bushing':(10.,22.), 'flatbar_lb':(2.50,4.50), 'bolts':(60.,130.),
     'winch':(110.,175.), 'line':(35.,70.), 'sling':(30.,60.), 'trigger':(50.,110.), 'misc':(40.,90.)}
items = [('Arm: 4 x 2x10x16 SYP (3 plies + spare)', '2x10x16 SYP', 4),
         ('A-frame legs/rails: 10 x 2x8x12 SYP', '2x8x12 SYP', 10),
         ('Bracing/trough: 6 x 2x6x12 SPF', '2x6x12 SPF', 6),
         ('Plywood gussets/trough: 1 sheet', 'ply', 1),
         ('Plain bushings x4', 'bushing', 4),
         ('Bearing plates / hanger cheeks (~26 lb flat bar)', 'flatbar_lb', 26),
         ('Through-bolts, washers, retainers', 'bolts', 1),
         ('Cocking winch', 'winch', 1), ('Line and rigging', 'line', 1),
         ('Sling cord + pouch + spare', 'sling', 1),
         ('Trigger + independent loading lock', 'trigger', 1),
         ('Feet, pads, handling hardware', 'misc', 1)]
print(f"\n{'TO BUY (pipe and plates already owned)':<52}{'low':>9}{'high':>9}")
print('-'*70)
lo=hi=0.
for label,k,n in items:
    a,b = U[k][0]*n, U[k][1]*n
    print(f"{label:<52}{a:9.0f}{b:9.0f}"); lo+=a; hi+=b
print('-'*70)
print(f"{'Subtotal':<52}{lo:9.0f}{hi:9.0f}")
print(f"{'15% contingency':<52}{lo*.15:9.0f}{hi*.15:9.0f}")
print(f"{'TOTAL TO BUY':<52}{lo*1.15:9.0f}{hi*1.15:9.0f}")
print(f"\n{'If scrap steel covers plates/cheeks too':<52}{(lo-26*2.5)*1.15:9.0f}{(hi-26*4.5)*1.15:9.0f}")
print("\nPlanning allowances, not quotes. Timber is now the dominant cost.")
