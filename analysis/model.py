"""Planar rigid-body feasibility model for a stationary hinged-counterweight trebuchet.
SI internally. Ground-constrained pouch slide, then a taut sling in free motion.
Ideal joints, rigid uniform beam, rigid counterweight assembly with disc inertia.
Not a structural approval or a prediction calibrated to a physical machine.
"""
from dataclasses import dataclass, asdict
import json
import numpy as np
from scipy.integrate import solve_ivp

FT = .3048
LB = .45359237
LBF = 4.4482216152605
G = 9.80665
# The arm starts lowered on +X and swings overhead toward -X.
FORWARD_X = -1.0
MODEL_VERSION = 2

@dataclass
class Design:
    long_ft: float = 10.
    short_ft: float = 2.5
    hanger_ft: float = 2.75
    sling_ft: float = 10.
    pivot_ft: float = 7.
    pumpkin_lb: float = 12.
    pumpkin_diameter_in: float = 10.
    plate_lb: float = 360.
    hanger_lb: float = 15.
    arm_width_in: float = 3.
    arm_depth_in: float = 7.25
    timber_density: float = 500.
    plate_diameter_in: float = 17.5
    trough_ft: float = .25
    arm_damping: float = 0.
    hinge_damping: float = 0.
    cd: float = .6

class Engine:
    def __init__(self, p):
        self.p = p
        self.a, self.b, self.c, self.l, self.h = np.array([p.long_ft,p.short_ft,p.hanger_ft,p.sling_ft,p.pivot_ft])*FT
        self.mp, self.mc, self.mh = np.array([p.pumpkin_lb,p.plate_lb,p.hanger_lb])*LB
        self.rp = p.pumpkin_diameter_in*.0254/2
        self.rc = p.plate_diameter_in*.0254/2
        self.floor = p.trough_ft*FT
        self.y0 = self.rp+self.floor
        self.mb = p.arm_width_in*.0254*p.arm_depth_in*.0254*(self.a+self.b)*p.timber_density
        self.cm = (self.a-self.b)/2
        self.ib = self.mb*(self.a*self.a-self.a*self.b+self.b*self.b)/3
        # A uniform hanger, and solid disc plate stack fixed to it.
        self.cw_mass = self.mc+self.mh
        self.cw_first = self.mc*self.c+self.mh*self.c/2
        self.cw_inertia = self.mc*(self.c*self.c+.5*self.rc*self.rc)+self.mh*self.c*self.c/3

    @staticmethod
    def e(q):
        return np.array([np.cos(q),np.sin(q)])
    @staticmethod
    def n(q):
        return np.array([-np.sin(q),np.cos(q)])

    def initial(self):
        ratio=(self.y0-self.h)/self.a
        if not -1 < ratio < 0:
            raise ValueError('Long arm must reach the trough from the pivot.')
        return np.array([np.arcsin(ratio),-np.pi/2,-np.pi,0.,0.,0.])

    def system(self, state, attached=True):
        th,ps,ph,w,u,v=state
        a,b,c,l=self.a,self.b,self.c,self.l
        mp=self.mp if attached else 0.
        # Add tiny uncoupled inertia for the inactive sling coordinate after release.
        M=np.array([[self.ib+self.cw_mass*b*b+mp*a*a,
                     -b*self.cw_first*np.cos(th-ps),mp*a*l*np.cos(th-ph)],
                    [-b*self.cw_first*np.cos(th-ps),self.cw_inertia,0.],
                    [mp*a*l*np.cos(th-ph),0.,mp*l*l if attached else 1.]])
        # Velocity-dependent terms obtained from J.T * m * acceleration_bias.
        bias=np.array([-b*self.cw_first*np.sin(th-ps)*u*u +mp*a*l*np.sin(th-ph)*v*v,
                       b*self.cw_first*np.sin(th-ps)*w*w,
                       -mp*a*l*np.sin(th-ph)*w*w])
        grad=np.array([(self.mb*self.cm-self.cw_mass*b+mp*a)*G*np.cos(th),
                       self.cw_first*G*np.cos(ps),mp*l*G*np.cos(ph)])
        damping=np.array([self.p.arm_damping*w+self.p.hinge_damping*(w-u),
                          self.p.hinge_damping*(u-w),0.])
        return M,-bias-grad-damping

    def acc(self, state, ground=False, attached=True):
        M,f=self.system(state,attached)
        N=0.
        if ground:
            th,ps,ph,w,u,v=state
            j=np.array([self.a*np.cos(th),0.,self.l*np.cos(ph)])
            by=-self.a*np.sin(th)*w*w-self.l*np.sin(ph)*v*v
            k=np.zeros((4,4)); k[:3,:3]=M; k[:3,3]=-j; k[3,:3]=j
            ans=np.linalg.solve(k,np.r_[f,-by]); acc=ans[:3]; N=ans[3]
        else:
            acc=np.linalg.solve(M,f)
        return acc,N

    def rhs(self, t, state, ground=False, attached=True):
        acc,_=self.acc(state,ground,attached)
        return np.r_[state[3:],acc]

    def kinematics(self, state, acc=None):
        th,ps,ph,w,u,v=state
        o=np.array([0.,self.h])
        tip=o+self.a*self.e(th)
        hinge=o-self.b*self.e(th)
        cw=hinge+self.c*self.e(ps)
        payload=tip+self.l*self.e(ph)
        vp=self.a*w*self.n(th)+self.l*v*self.n(ph)
        vc=-self.b*w*self.n(th)+self.c*u*self.n(ps)
        result=dict(tip=tip,hinge=hinge,cw=cw,payload=payload,vp=vp,vc=vc)
        if acc is not None:
            al,be,ga=acc
            at=self.a*(al*self.n(th)-w*w*self.e(th))
            ah=-self.b*(al*self.n(th)-w*w*self.e(th))
            ap=at+self.l*(ga*self.n(ph)-v*v*self.e(ph))
            ac=ah+self.c*(be*self.n(ps)-u*u*self.e(ps))
            amh=ah+self.c/2*(be*self.n(ps)-u*u*self.e(ps))
            ab=self.cm*(al*self.n(th)-w*w*self.e(th))
            result.update(ap=ap,ac=ac,amh=amh,ab=ab)
        return result

    def energy(self,state):
        th,ps,ph,w,u,v=state
        M,_=self.system(state)
        K=.5*np.array([w,u,v])@M@np.array([w,u,v])
        U=G*((self.mb*self.cm-self.cw_mass*self.b+self.mp*self.a)*np.sin(th)+self.cw_first*np.sin(ps)+self.mp*self.l*np.sin(ph))
        return K+U

    def forces(self,state,ground=False,attached=True):
        acc,N=self.acc(state,ground,attached)
        k=self.kinematics(state,acc)
        grav=np.array([0.,G])
        fh=self.mc*(k['ac']+grav)+self.mh*(k['amh']+grav)
        fs=self.mp*(k['ap']+grav)-np.array([0.,N]) if attached else np.zeros(2)
        reaction=fh+fs+self.mb*(k['ab']+grav)
        tension=-np.dot(fs,self.e(state[2])) if attached else 0.
        # Exact distributed uniform-beam bending recovery on each side of axle.
        # Internal force to accelerate wood = rho*(accel + gravity).
        # Section at r; integrate inertial/gravity force from r to long tip
        # or short tip to r. Rotation is planar; only transverse force bends.
        th=state[0]; alpha=acc[0]; gperp=G*np.cos(th); rho=self.mb/(self.a+self.b)
        fhp=np.dot(-fh,self.n(th)); fsp=np.dot(-fs,self.n(th))
        # The rigid CW disc/hanger transmits a hinge force, no hinge couple.
        maxmoment=0.
        for r in np.linspace(-self.b,self.a,80):
            if r >= 0:
                d=self.a-r
                inert=rho*(alpha*(self.a**3/3-r*self.a**2/2+r**3/6)+gperp*d*d/2)
                moment=fsp*d-inert
            else:
                # Left portion: (s-r)*f(s), s in [-b,r]; f_effective=-rho*(alpha*s+gperp).
                s=-self.b
                inert=-rho*(alpha*((r**3/3-r*r*r/2)-(s**3/3-r*s*s/2))+gperp*((r*r/2-r*r)-(s*s/2-r*s)))
                moment=fhp*(-self.b-r)+inert
            maxmoment=max(maxmoment,abs(moment))
        return dict(reaction=reaction,hinge=fh,tension=tension,moment=maxmoment,normal=N,kin=k)

    def integrate(self,max_step=.006):
        s0=self.initial()
        def lift(t,s):return self.acc(s,True)[1]
        lift.terminal=True; lift.direction=-1
        sol1=solve_ivp(lambda t,s:self.rhs(t,s,True),(0,5),s0,rtol=2e-8,atol=1e-9,max_step=max_step,events=lift,dense_output=True)
        if not len(sol1.t_events[0]):raise ValueError('No lift-off.')
        tl=float(sol1.t[-1]); sl=sol1.y[:,-1]
        def end(t,s):return s[0]-3.1
        end.terminal=True;end.direction=1
        sol2=solve_ivp(lambda t,s:self.rhs(t,s),(tl,tl+2.5),sl,rtol=2e-8,atol=1e-9,max_step=max_step,events=end,dense_output=True)
        times=np.r_[np.arange(0,tl,.008),np.arange(tl,sol2.t[-1],.004)]
        states=np.array([sol1.sol(t) if t<tl else sol2.sol(t) for t in times])
        return times,states,tl,sol1,sol2

    def ballistic(self,position,velocity,cd=None,dt=.025):
        cd=self.p.cd if cd is None else cd
        k=.5*1.225*cd*np.pi*self.rp**2/self.mp
        def rhs(t,s):
            vel=s[2:]; drag=k*np.linalg.norm(vel)*vel
            return [*vel,-drag[0],-G-drag[1]]
        def ground(t,s):return s[1]-self.rp
        ground.direction=-1;ground.terminal=True
        sol=solve_ivp(rhs,(0,40),np.r_[position,velocity],events=ground,rtol=2e-7,atol=1e-8,max_step=dt)
        if not len(sol.t_events[0]):return None
        return dict(range_ft=float(FORWARD_X*sol.y[0,-1]/FT),landing_x_ft=float(sol.y[0,-1]/FT),flight_s=float(sol.t[-1]),path=sol.y.T.tolist(),times=sol.t.tolist())

    def evaluate(self,include_series=False):
        ts,states,tl,s1,s2=self.integrate()
        # First taut, clear flight only. Stop at any physical infeasibility.
        candidates=[]; valid=[]
        for t,s in zip(ts,states):
            if t >= tl and s[2] >= np.pi:
                break  # One full first sweep from -pi to +pi includes overhead release.
            f=self.forces(s,t<tl)
            k=f['kin']
            if t>0.02 and (f['tension'] < -0.1 or k['cw'][1]-self.rc < self.floor+.05 or (t>tl+.01 and k['payload'][1]<self.y0-.005)):
                break
            valid.append((t,s,f))
            vx,vy=k['vp']
            if t>=tl and FORWARD_X*vx>1 and vy>0:
                # Fast analytical vacuum ranking, refine drag for best candidates.
                h=k['payload'][1]-self.rp
                rv=FORWARD_X*(k['payload'][0]+vx*(vy+np.sqrt(vy*vy+2*G*h))/G)
                candidates.append((rv,t,s,f))
        if not candidates:raise ValueError('No forward upward release in valid motion.')
        # Sample candidates across the useful throw, then locally refine.
        stride=max(1,len(candidates)//35)
        sampled=candidates[::stride]+[max(candidates,key=lambda x:x[0])]
        scored=[]
        for rv,t,s,f in sampled:
            ball=self.ballistic(f['kin']['payload'],f['kin']['vp'])
            scored.append((ball['range_ft'],t,s,f,ball))
        best=max(scored,key=lambda x:x[0])
        near=[x for x in candidates if abs(x[1]-best[1])<.04]
        for rv,t,s,f in near:
            ball=self.ballistic(f['kin']['payload'],f['kin']['vp'])
            scored.append((ball['range_ft'],t,s,f,ball))
        r,tr,sr,fr,ball=max(scored,key=lambda x:x[0])
        before=[v for v in valid if v[0]<=tr]
        # After release, continue arm and CW to capture load peaks and collisions.
        post=solve_ivp(lambda t,s:self.rhs(t,s,attached=False),(tr,tr+3),sr,rtol=2e-8,atol=1e-9,max_step=.006,dense_output=True)
        post_data=[]; post_collision=False
        for t in np.arange(tr,tr+3,.006):
            s=post.sol(t); f=self.forces(s,attached=False)
            if f['kin']['cw'][1]-self.rc < self.floor+.05:
                post_collision=True;break
            post_data.append((t,s,f))
        all_forces=before+post_data
        initial_E=self.energy(states[0])
        escale=self.cw_mass*G*self.b
        edrift=max(abs(self.energy(s)-initial_E) for t,s,f in before)/escale
        peak_reaction=max(np.linalg.norm(f['reaction']) for t,s,f in all_forces)
        peak_hinge=max(np.linalg.norm(f['hinge']) for t,s,f in all_forces)
        peak_tension=max(f['tension'] for t,s,f in before)
        peak_moment=max(f['moment'] for t,s,f in all_forces)
        S=(self.p.arm_width_in*.0254)*(self.p.arm_depth_in*.0254)**2/6
        vel=fr['kin']['vp']
        results=dict(model_version=MODEL_VERSION,forward_x=FORWARD_X,design=asdict(self.p),range_ft=r,landing_x_ft=ball['landing_x_ft'],release_velocity=vel.tolist(),release_position=fr['kin']['payload'].tolist(),release_time=tr,release_angle_deg=float(np.degrees(np.arctan2(vel[1],FORWARD_X*vel[0]))),release_speed_mps=float(np.linalg.norm(vel)),release_height_ft=float(fr['kin']['payload'][1]/FT),release_relative_angle_deg=float(np.degrees((sr[2]-sr[0])%(2*np.pi))),arm_mass_lb=self.mb/LB,lift_time=tl,energy_relative_drift=edrift,peak_pivot_lbf=peak_reaction/LBF,peak_hanger_lbf=peak_hinge/LBF,peak_sling_resultant_lbf=peak_tension/LBF,peak_arm_bending_lbft=peak_moment/LBF/FT,nominal_arm_bending_psi=peak_moment/S/6894.757293,post_release_ground_collision=post_collision,min_plate_ground_clearance_in=min((f['kin']['cw'][1]-self.rc)/.0254 for t,s,f in all_forces),cw_drop_at_release_ft=float((self.kinematics(states[0])['cw'][1]-fr['kin']['cw'][1])/FT),flight_s=ball['flight_s'])
        if include_series:
            results['series']=[dict(t=float(t),q=s[:3].tolist(),payload=f['kin']['payload'].tolist(),cw=f['kin']['cw'].tolist(),pivot_lbf=float(np.linalg.norm(f['reaction'])/LBF),hinge_lbf=float(np.linalg.norm(f['hinge'])/LBF),sling_lbf=float(f['tension']/LBF)) for t,s,f in before+post_data]
            results['trajectory']=ball['path']
            results['flight_times']=ball['times']
        return results

if __name__=='__main__':
    e=Engine(Design())
    print(json.dumps(e.evaluate(),indent=2))
