"""Minimum-steel pivot/hanger sizing for a chosen candidate.
Screening only. Working stress 20 ksi on ~77 ksi yield 1045 covers shock crudely;
a competent reviewer sets the real allowable.
"""
import json, math

SIGMA_WORK = 20000.0   # psi screening working stress
FC_PERP    =   565.0   # psi SYP compression perpendicular to grain

# name: (section modulus in^3, lb/ft, outside dia in)
BAR = {'1-1/4" solid':(0.1917,4.17,1.25), '1-1/2" solid':(0.3313,6.01,1.50),
       '1-3/4" solid':(0.5258,8.18,1.75), '2" solid':(0.7854,10.68,2.00),
       '2-1/2" solid':(1.5340,16.69,2.50)}
PIPE = {'1-1/4" sch40':(0.2350,2.27,1.660), '1-1/2" sch40':(0.3262,2.72,1.900),
        '2" sch40':(0.5606,3.65,2.375), '2-1/2" sch40':(1.0636,5.79,2.875),
        '3" sch40':(1.7242,7.58,3.500)}

def need_S(load_lbf, span_in):
    return (load_lbf*span_in/4)/SIGMA_WORK

def pick(table, S_req):
    ok = [(n,v) for n,v in table.items() if v[0] >= S_req]
    return min(ok, key=lambda x: x[1][1]) if ok else None

if __name__ == '__main__':
    c = json.load(open('analysis/buildable-candidate.json'))
    pivot_load  = c['worst']['peak_pivot_lbf']
    hanger_load = c['worst']['peak_hanger_lbf']
    print(f"Worst-case pivot {pivot_load:.0f} lbf | hanger {hanger_load:.0f} lbf\n")

    print("MAIN AXLE -- span is the cheapest variable you control")
    print(f"{'span':>6}{'S needed':>10}   {'lightest solid':>16}{'lb/ft':>7}   {'lightest pipe':>16}{'lb/ft':>7}{'saving':>8}")
    for span in [10,12,16,20,24]:
        S = need_S(pivot_load, span)
        b, p = pick(BAR,S), pick(PIPE,S)
        bs = f"{b[0]:>16}{b[1][1]:7.1f}" if b else f"{'--none--':>16}{0:7.1f}"
        ps = f"{p[0]:>16}{p[1][1]:7.1f}" if p else f"{'--none--':>16}{0:7.1f}"
        sv = f"{100*(1-p[1][1]/b[1][1]):7.0f}%" if b and p else "     --"
        print(f"{span:6}{S:10.3f}   {bs}   {ps}{sv}")

    span = 12
    S = need_S(pivot_load, span)
    p = pick(PIPE, S)
    print(f"\nAt a {span} in bearing span you need S >= {S:.3f} in^3  ->  {p[0]} (OD {p[1][2]}\", {p[1][1]:.1f} lb/ft)")

    print("\nBEARINGS -- the real cost driver, and you do not need rolling elements")
    per = pivot_load/2
    for L in [2.0,3.0,4.0]:
        print(f"  plain journal, {L:.0f} in long on {p[1][2]:.3f}\" OD: "
              f"{per/(p[1][2]*L):6.0f} psi projected  "
              f"(bronze ~2000-4000 ok, UHMW ~1000-2000 ok)")
    print(f"  {per:.0f} lbf per support. Ten launches does not justify pillow blocks;")
    print(f"  a greased bronze or UHMW bushing carries this with room to spare.")

    print("\nWEIGHT SHAFT -- must pass an Olympic plate bore (~1.98 in)")
    for n,(S_,w_,od) in PIPE.items():
        if od <= 1.95:
            for cheek in [8,10,12]:
                need = need_S(hanger_load, cheek)
                if S_ >= need:
                    print(f"  {n} (OD {od}\", {w_:.1f} lb/ft) fits the bore and carries "
                          f"{hanger_load:.0f} lbf over {cheek} in cheeks (S {S_:.3f} >= {need:.3f})")
                    break

    print("\nBEARING PLATES ON TIMBER")
    area = 3*per/FC_PERP
    print(f"  {per:.0f} lbf per support, 3x margin -> {area:.1f} in^2 "
          f"(~{math.sqrt(area):.1f} in square, or {area/4:.1f} x 4 in flat bar)")
    print("  Through-bolt it. Lag screws into timber are not a load path.")
