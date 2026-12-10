"""Parametric planning cost from the chosen candidate's real dimensions.
US-dollar planning allowances, NOT quotes. Verify locally before buying.
"""
import json, math

# unit cost ranges (low, high) -- planning allowances, verify locally
U = {
 '2x10x12 SYP': (20., 28.), '2x12x12 SYP': (26., 36.), '2x6x12 SPF': (11., 16.),
 '2x10x16 SYP': (30., 42.), '2x12x16 SYP': (40., 55.),
 '2x8x12 SYP': (14., 20.), 'ply_3/4_sheet': (55., 80.),
 'pipe_per_ft': (4.50, 8.00), 'bushing_ea': (10., 22.), 'flatbar_per_lb': (2.50, 4.50),
 'bolt_kit': (60., 130.), 'winch': (110., 175.), 'line_rigging': (35., 70.),
 'sling_pouch': (30., 60.), 'trigger_lock': (50., 110.), 'pads_misc': (40., 90.),
 'plate_pair_45': (150., 185.),
}
def rng(k, n=1): return (U[k][0]*n, U[k][1]*n)
def add(t, x): return (t[0]+x[0], t[1]+x[1])

if __name__ == '__main__':
    c = json.load(open('analysis/buildable-candidate.json'))
    d = c['design']; w = c['worst']
    plies = round(d['arm_width_in']/1.5)
    depth = d['arm_depth_in']
    span  = d['long_ft'] + d['short_ft']
    pivot = d['pivot_ft']
    plates = int(round(d['plate_lb']/45))
    stock = 16 if span > 11.5 else 12          # arm blank must exceed the span
    board = f"2x{'12' if depth > 10 else '10'}x{stock} SYP"

    items = []
    # arm: one 12 ft board per ply (span <= 12 ft), +1 spare ply for defects
    n_arm = plies + 1
    items.append((f'Arm: {n_arm} x {board} ({plies} plies + 1 spare)', rng(board, n_arm)))
    # frame: 4 legs + 2 base rails + bracing, scaled by pivot height
    n_leg = 4 if pivot <= 8 else 6
    items.append((f'A-frame legs/rails: {n_leg+4} x 2x8x12 SYP', rng('2x8x12 SYP', n_leg+4)))
    items.append(('Bracing/trough: 6 x 2x6x12 SPF', rng('2x6x12 SPF', 6)))
    items.append(('Plywood gussets + trough: 1 sheet', rng('ply_3/4_sheet', 1)))
    # steel: main axle + weight shaft, pipe
    axle_ft, wshaft_ft = 3.0, 2.5
    items.append((f'Main axle pipe ({axle_ft:.1f} ft)', rng('pipe_per_ft', axle_ft)))
    items.append((f'Weight shaft pipe, 1-1/2" sch40 ({wshaft_ft:.1f} ft)', rng('pipe_per_ft', wshaft_ft)))
    items.append(('Plain bushings x4 (2 pivot, 2 hinge)', rng('bushing_ea', 4)))
    lb_plate = 26.
    items.append((f'Bearing plates / hanger cheeks (~{lb_plate:.0f} lb flat bar)', rng('flatbar_per_lb', lb_plate)))
    items.append(('Through-bolts, washers, retainers', rng('bolt_kit', 1)))
    items.append(('Cocking winch', rng('winch', 1)))
    items.append(('Line and rigging', rng('line_rigging', 1)))
    items.append(('Sling cord + pouch + spare', rng('sling_pouch', 1)))
    items.append(('Trigger + independent loading lock', rng('trigger_lock', 1)))
    items.append(('Feet, pads, handling hardware', rng('pads_misc', 1)))

    sub = (0., 0.)
    print(f"{'item':<52}{'low':>9}{'high':>9}")
    print('-'*70)
    for name, r in items:
        print(f"{name:<52}{r[0]:9.0f}{r[1]:9.0f}")
        sub = add(sub, r)
    print('-'*70)
    print(f"{'Subtotal, machine only (no counterweight)':<52}{sub[0]:9.0f}{sub[1]:9.0f}")
    cont = (sub[0]*.15, sub[1]*.15)
    print(f"{'15% contingency':<52}{cont[0]:9.0f}{cont[1]:9.0f}")
    mach = add(sub, cont)
    print(f"{'MACHINE TOTAL':<52}{mach[0]:9.0f}{mach[1]:9.0f}")
    print()
    cw = rng('plate_pair_45', plates/2)
    print(f"{'Counterweight: '+str(plates)+' x 45 lb plates, NEW':<52}{cw[0]:9.0f}{cw[1]:9.0f}")
    print(f"{'BUILT NEW, TOTAL':<52}{mach[0]+cw[0]:9.0f}{mach[1]+cw[1]:9.0f}")
    print(f"{'With borrowed/owned plates or scrap':<52}{mach[0]:9.0f}{mach[1]:9.0f}")
    print("\nExcludes tax, shipping, hired fabrication, and engineering review.")
    print("Unit costs are planning allowances, not quotes. Price locally before buying.")
