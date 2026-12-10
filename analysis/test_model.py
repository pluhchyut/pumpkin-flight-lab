import unittest
import numpy as np
from dataclasses import replace
from model import Design, Engine, G, FT, FORWARD_X

class ModelChecks(unittest.TestCase):
    def test_ballistic_zero_drag_matches_closed_form(self):
        e=Engine(Design());position=np.array([1.3,3.2]);velocity=np.array([21.,18.])
        t=(velocity[1]+np.sqrt(velocity[1]**2+2*G*(position[1]-e.rp)))/G
        result=e.ballistic(position,velocity,cd=0)
        # Landing is absolute; range is that landing signed by the forward convention.
        self.assertAlmostEqual(result['landing_x_ft'],(position[0]+velocity[0]*t)/FT,places=5)
        self.assertAlmostEqual(result['range_ft'],FORWARD_X*result['landing_x_ft'],places=9)

    def test_energy_and_ground_constraint(self):
        e=Engine(Design());ts,ss,tl,*_=e.integrate()
        E0=e.energy(ss[0]); scale=e.cw_mass*G*e.b
        drift=max(abs(e.energy(s)-E0)/scale for s in ss)
        self.assertLess(drift,1e-6)
        errors=[abs(e.kinematics(s)['payload'][1]-e.y0) for t,s in zip(ts,ss) if t<tl]
        self.assertLess(max(errors),1e-6)
        self.assertGreater(tl,0)

    def test_mass_matrix_and_newton_euler_balance(self):
        e=Engine(Design());rng=np.random.default_rng(3)
        for i in range(30):
            s=np.r_[rng.uniform(-3,3,3),rng.uniform(-4,4,3)]
            M,_=e.system(s)
            self.assertTrue(np.allclose(M,M.T))
            self.assertGreater(np.linalg.eigvalsh(M).min(),0)
            acc,_=e.acc(s);f=e.forces(s)
            def cross(a,b):return a[0]*b[1]-a[1]*b[0]
            torque=cross(-e.b*e.e(s[0]),-f['hinge'])+cross(e.a*e.e(s[0]),-e.mp*(f['kin']['ap']+np.array([0.,G])))+cross(e.cm*e.e(s[0]),np.array([0.,-e.mb*G]))
            self.assertAlmostEqual(torque,e.ib*acc[0],places=7)

    def test_time_step_convergence(self):
        e=Engine(Design());_,_,t1,_,s1=e.integrate(.006);_,_,t2,_,s2=e.integrate(.003)
        self.assertLess(abs(t1-t2),1e-6)
        self.assertLess(np.max(np.abs(s1.sol(.8)-s2.sol(.8))),1e-5)

    def test_release_is_forward_overhead_in_first_sling_sweep(self):
        e=Engine(Design(plate_lb=450,long_ft=8.0833333333,short_ft=3.6666666667,hanger_ft=1,sling_ft=9.75))
        r=e.evaluate(include_series=True)
        pre=[x for x in r['series'] if x['t']<=r['release_time']]
        self.assertTrue(all(-np.pi<=x['q'][2]<np.pi for x in pre))
        self.assertLess(r['release_time'],1.2)
        # Guards the forward convention: the selected throw must be the overhead
        # release, not the early low swing that travels the opposite way.
        self.assertGreater(FORWARD_X*r['release_velocity'][0],0)
        self.assertGreater(r['release_height_ft'],e.h/FT)
        self.assertGreater(r['range_ft'],0)

if __name__=='__main__':unittest.main()
