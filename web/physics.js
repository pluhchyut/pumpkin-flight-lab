// SI units internally. Three coupled angular coordinates: beam, hanger, sling.
// X in the equations points toward the cocked arm; exported X points downrange.
import { TIMBER_THICKNESS, TIMBER_DEPTH, TROUGH_TOP } from './frame-geometry.js';
export const FT = 0.3048, LB = 0.45359237, G = 9.80665;
export const DEFAULTS = Object.freeze({ pumpkin: 12, counterweight: 360, longArm: 10, shortArm: 2, hanger: 2.5, sling: 8, pivot: 7.25, width: 48, diameter: 10, drag: true, wind: 0, timing: 0 });

export function solve(matrix, values) {
  const a = matrix.map((row, i) => [...row, values[i]]), n = a.length;
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[pivot][i])) pivot = j;
    [a[i], a[pivot]] = [a[pivot], a[i]];
    if (Math.abs(a[i][i]) < 1e-12) throw new Error('Singular geometry. Change the arm or sling lengths.');
    const d = a[i][i];
    for (let k = i; k <= n; k++) a[i][k] /= d;
    for (let j = 0; j < n; j++) if (j !== i) {
      const f = a[j][i];
      for (let k = i; k <= n; k++) a[j][k] -= f * a[i][k];
    }
  }
  return a.map(row => row[n]);
}

export function rk4(state, dt, rhs) {
  const a = rhs(state), b = rhs(state.map((v, i) => v + dt * a[i] / 2));
  const c = rhs(state.map((v, i) => v + dt * b[i] / 2)), d = rhs(state.map((v, i) => v + dt * c[i]));
  return state.map((v, i) => v + dt * (a[i] + 2*b[i] + 2*c[i] + d[i]) / 6);
}

export class Engine {
  constructor(options = {}) {
    this.p = { ...DEFAULTS, ...options };
    const limits = { pumpkin:[4,25], counterweight:[45,900], longArm:[7.5,14], shortArm:[1,3.5], hanger:[1,3.5], sling:[4,14], pivot:[6,7.5], width:[30,72], diameter:[6,16], wind:[-25,25], timing:[-150,150] };
    for (const [key, [min,max]] of Object.entries(limits)) if (!Number.isFinite(this.p[key]) || this.p[key] < min || this.p[key] > max) throw new Error(`Invalid ${key} setting.`);
    const p = this.p;
    [this.a,this.b,this.c,this.l,this.h] = [p.longArm,p.shortArm,p.hanger,p.sling,p.pivot].map(v=>v*FT);
    this.mp=p.pumpkin*LB; this.mc=p.counterweight*LB; this.mh=15*LB;
    this.rp=p.diameter*.0254/2; this.rc=17.5*.0254/2;
    this.floor=TROUGH_TOP*.0254; this.y0=this.floor+this.rp;
    this.mb=TIMBER_THICKNESS*.0254*TIMBER_DEPTH*.0254*(this.a+this.b)*500;
    this.cm=(this.a-this.b)/2;
    this.ib=this.mb*(this.a*this.a-this.a*this.b+this.b*this.b)/3;
    this.mass=this.mc+this.mh;
    this.first=this.mc*this.c+this.mh*this.c/2;
    this.inertia=this.mc*(this.c*this.c+.5*this.rc*this.rc)+this.mh*this.c*this.c/3;
  }
  initial() {
    const ratio=(this.y0-this.h)/this.a;
    if (ratio <= -1 || ratio >= 0) throw new Error('The long arm cannot reach the loading trough. Increase its length.');
    return [Math.asin(ratio),-Math.PI/2,-Math.PI,0,0,0];
  }
  system(s, attached=true) {
    const [t,p,f,w,u,v]=s, {a,b,l,ib,mass,first,inertia,mb,cm}=this, mp=attached?this.mp:0;
    const A=-b*first*Math.cos(t-p), B=mp*a*l*Math.cos(t-f);
    const M=[[ib+mass*b*b+mp*a*a,A,B],[A,inertia,0],[B,0,attached?mp*l*l:1]];
    const bias=[-b*first*Math.sin(t-p)*u*u+mp*a*l*Math.sin(t-f)*v*v,b*first*Math.sin(t-p)*w*w,-mp*a*l*Math.sin(t-f)*w*w];
    const grad=[(mb*cm-mass*b+mp*a)*G*Math.cos(t),first*G*Math.cos(p),mp*l*G*Math.cos(f)];
    return { M, force:bias.map((x,i)=>-x-grad[i]) };
  }
  acc(s, ground=false, attached=true) {
    const { M,force }=this.system(s,attached);
    if (!ground) return { q:solve(M,force),normal:0 };
    const [t,,f,w,,v]=s, j=[this.a*Math.cos(t),0,this.l*Math.cos(f)];
    const by=-this.a*Math.sin(t)*w*w-this.l*Math.sin(f)*v*v;
    const ans=solve([...M.map((row,i)=>[...row,-j[i]]),[...j,0]],[...force,-by]);
    return { q:ans.slice(0,3),normal:ans[3] };
  }
  rhs(s,ground=false,attached=true) { return [...s.slice(3),...this.acc(s,ground,attached).q]; }
  kin(s, acceleration=null) {
    const [t,p,f,w,u,v]=s, {a,b,c,l,h}=this;
    const tip=[a*Math.cos(t),h+a*Math.sin(t)];
    const hinge=[-b*Math.cos(t),h-b*Math.sin(t)];
    const cw=[hinge[0]+c*Math.cos(p),hinge[1]+c*Math.sin(p)];
    const payload=[tip[0]+l*Math.cos(f),tip[1]+l*Math.sin(f)];
    const vp=[-a*w*Math.sin(t)-l*v*Math.sin(f),a*w*Math.cos(t)+l*v*Math.cos(f)];
    const k={tip,hinge,cw,payload,vp};
    if (acceleration) {
      const [al,,ga]=acceleration;
      k.ap=[a*(-al*Math.sin(t)-w*w*Math.cos(t))+l*(-ga*Math.sin(f)-v*v*Math.cos(f)),a*(al*Math.cos(t)-w*w*Math.sin(t))+l*(ga*Math.cos(f)-v*v*Math.sin(f))];
    }
    return k;
  }
  energy(s) {
    const [t,p,f,...velocity]=s, {M}=this.system(s);
    const kinetic=.5*velocity.reduce((sum,x,i)=>sum+x*M[i].reduce((v,m,j)=>v+m*velocity[j],0),0);
    return kinetic+G*((this.mb*this.cm-this.mass*this.b+this.mp*this.a)*Math.sin(t)+this.first*Math.sin(p)+this.mp*this.l*Math.sin(f));
  }
  inspect(s,ground=false) {
    const {q,normal}=this.acc(s,ground), k=this.kin(s,q), f=s[2];
    const tension=-(this.mp*k.ap[0]*Math.cos(f)+(this.mp*(k.ap[1]+G)-normal)*Math.sin(f));
    return { ...k,normal,tension };
  }
  groundStep(s,dt) {
    const next=rk4(s,dt,x=>this.rhs(x,true));
    // Project back onto the frictionless trough to prevent constraint drift.
    const sine=(this.y0-this.h-this.a*Math.sin(next[0]))/this.l;
    if (Math.abs(sine)>=1) throw new Error('Sling geometry becomes singular before lift-off. Try a longer sling.');
    next[2]=-Math.PI-Math.asin(sine);
    next[5]=-this.a*Math.cos(next[0])*next[3]/(this.l*Math.cos(next[2]));
    return next;
  }
}

// Ballistic integration uses downrange-positive X, including wind-relative drag.
export function ballistic(position,velocity,{mass=12*LB,radius=.127,cd=.6,wind=0,dt=.01}={}) {
  const k=.5*1.225*cd*Math.PI*radius*radius/mass;
  const rhs=([,,vx,vy])=>{ const relative=vx-wind, speed=Math.hypot(relative,vy); return [vx,vy,-k*speed*relative,-G-k*speed*vy]; };
  let s=[...position,...velocity],t=0;
  const path=[{t,p:s.slice(0,2),v:s.slice(2)}];
  for (let i=0;i<6000;i++) {
    const next=rk4(s,dt,rhs);
    if (next[1] <= radius) {
      // Locate contact by bisection so the end is a physical ground event.
      let lo=0,hi=dt;
      for(let j=0;j<22;j++){const mid=(lo+hi)/2; if(rk4(s,mid,rhs)[1]>radius)lo=mid;else hi=mid;}
      const end=rk4(s,hi,rhs); end[1]=radius;
      path.push({t:t+hi,p:end.slice(0,2),v:end.slice(2)});
      return {path,time:t+hi,range:end[0],apex:Math.max(...path.map(p=>p.p[1]))};
    }
    s=next;t+=dt;path.push({t,p:s.slice(0,2),v:s.slice(2)});
  }
  throw new Error('Flight did not reach the ground within the simulation window.');
}

function publicFrame(engine,s,t,phase) {
  const k=engine.kin(s), point=p=>[-p[0],p[1]];
  return {t,phase,q:s.slice(0,3),tip:point(k.tip),hinge:point(k.hinge),cw:point(k.cw),payload:point(k.payload),velocity:point(k.vp)};
}

export function simulate(options={}, {dt=.0015,compact=false}={}) {
  const e=new Engine(options), p=e.p;
  let state=e.initial(),t=0,ground=true,lift=null,stop='No useful forward release during the first swing.';
  const initialEnergy=e.energy(state),scale=e.mass*G*e.b;
  const samples=[],candidates=[];
  const toFlight=k=>ballistic([-k.payload[0],k.payload[1]],[-k.vp[0],k.vp[1]],{mass:e.mp,radius:e.rp,cd:p.drag?.6:0,wind:p.wind*.44704});
  for (let step=0;step<Math.ceil(5/dt);step++) {
    const k=e.inspect(state,ground);
    if(!state.every(Number.isFinite)) throw new Error('Simulation diverged. Reset the geometry.');
    if(t>.01 && k.cw[1]-e.rc<e.floor) {stop='Counterweight reaches the base before a usable release. Shorten the hanger or short arm.';break;}
    if(t>.01 && k.tension<-.15) {stop='The sling goes slack before this release. Change the sling length or release earlier.';break;}
    if(!ground && k.payload[1]<e.y0-.002) {stop='The pumpkin returns to the trough before this release.';break;}
    const sample={t,s:[...state],k,phase:ground?'trough':'swing'};
    samples.push(sample);
    if(!ground && k.vp[0]<-.5 && k.vp[1]>0) {
      const [vx,vy]=k.vp,flight=(vy+Math.sqrt(vy*vy+2*G*(k.payload[1]-e.rp)))/G;
      candidates.push({ ...sample,rank:-(k.payload[0]+vx*flight) });
    }
    if(!ground && (state[2]>Math.PI || state[0]>Math.PI)) break;
    if(ground) {
      const next=e.groundStep(state,dt);
      if(e.acc(next,true).normal<=0) {
        let lo=0,hi=dt;
        for(let i=0;i<18;i++){const mid=(lo+hi)/2;if(e.acc(e.groundStep(state,mid),true).normal>0)lo=mid;else hi=mid;}
        state=e.groundStep(state,hi);t+=hi;lift=t;ground=false;
      } else {state=next;t+=dt;}
    } else {state=rk4(state,dt,x=>e.rhs(x));t+=dt;}
  }
  if(!candidates.length) throw new Error(stop);
  // Search the valid forward/upward sweep, then refine within one sample stride.
  const stride=Math.max(1,Math.floor(candidates.length/40));
  let best=null;
  const score=candidate=>{ const flight=toFlight(candidate.k); if(!best || flight.range>best.flight.range)best={...candidate,flight}; };
  for(let i=0;i<candidates.length;i+=stride)score(candidates[i]);
  score(candidates.reduce((a,b)=>a.rank>b.rank?a:b));
  const near=best.t;
  for(const candidate of candidates)if(Math.abs(candidate.t-near)<=dt*(stride+1))score(candidate);
  const idealTime=best.t;
  if(p.timing!==0) {
    const target=idealTime+p.timing/1000;
    if(target<lift || target>samples.at(-1).t)throw new Error('This timing is outside the valid taut-sling swing. Move release timing toward 0 ms.');
    const chosen=samples.reduce((a,b)=>Math.abs(a.t-target)<Math.abs(b.t-target)?a:b);
    if(chosen.k.vp[0]>=0 || chosen.k.vp[1]<=0)throw new Error('This timing would throw backward or downward. Move release timing toward 0 ms.');
    best={...chosen,flight:toFlight(chosen.k)};
  }
  if(best.flight.range<=0)throw new Error('This release lands behind the pivot. Move release timing toward 0 ms or adjust the geometry.');
  const pre=samples.filter(s=>s.t<=best.t);
  const energyError=Math.max(...pre.map(s=>Math.abs(e.energy(s.s)-initialEnergy)/scale));
  const series=compact?[]:pre.filter((s,i)=>i%4===0 || i===pre.length-1).map(s=>publicFrame(e,s.s,s.t,s.phase));
  // Continue the two remaining bodies after release, stopping at first floor contact.
  let postStop=null,postTime=best.t,postState=[...best.s];
  if(!compact) {
    const duration=Math.min(6,best.flight.time);
    for(let i=0;i<duration/dt;i++) {
      const next=rk4(postState,dt,x=>e.rhs(x,false,false)), k=e.kin(next);
      if(k.cw[1]-e.rc<e.floor || k.tip[1]-.07<e.floor) {
        postStop={t:postTime,reason:k.cw[1]-e.rc<e.floor?'Counterweight reaches base level':'Arm reaches base level'}; break;
      }
      postState=next;postTime+=dt;
      if(i%4===0)series.push(publicFrame(e,postState,postTime,'released'));
    }
  }
  const release=publicFrame(e,best.s,best.t,'release');
  const result={parameters:p,release,idealTime,liftTime:lift,range:best.flight.range,apex:best.flight.apex,
    flightTime:best.flight.time,totalTime:best.t+best.flight.time,speed:Math.hypot(...release.velocity),angle:Math.atan2(release.velocity[1],release.velocity[0])*180/Math.PI,
    armMass:e.mb/LB,energyError,postStop,series,trajectory:compact?[]:best.flight.path.map(s=>({...s,t:s.t+best.t})),
    model:'Planar rigid bodies; ideal joints; frictionless trough; massless taut sling; ideal timed release; quadratic flight drag. No frame flex, 3D collisions, or pin-release contact.'};
  if(!Number.isFinite(result.range) || result.energyError>.002)throw new Error('Numerical accuracy check failed. Reset the geometry.');
  return result;
}
