import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, ballistic, Engine, FT, G } from './physics.js';

test('arm mass and loading height match the rendered single 2x6 construction',()=>{
  const e=new Engine();
  const expectedMass=(1.5*.0254)*(5.5*.0254)*(12*.3048)*500;
  assert.ok(Math.abs(e.mb-expectedMass)<1e-10);
  assert.ok(Math.abs(e.floor-7*.0254)<1e-10);
});

test('vacuum flight agrees with the independent closed-form solution',()=>{
  const start=[2,4],v=[18,12],radius=.127;
  const t=(v[1]+Math.sqrt(v[1]**2+2*G*(start[1]-radius)))/G;
  const r=ballistic(start,v,{cd:0,radius});
  assert.ok(Math.abs(r.time-t)<1e-7);
  assert.ok(Math.abs(r.range-(start[0]+v[0]*t))<1e-6);
  assert.equal(r.path.at(-1).p[1],radius);
});
test('drag reduces still-air range and wind has the expected sign',()=>{
  const args=[[0,3],[22,15]];
  const vacuum=ballistic(...args,{cd:0});
  const calm=ballistic(...args);
  const head=ballistic(...args,{wind:-6}),tail=ballistic(...args,{wind:6});
  assert.ok(head.range<calm.range && calm.range<tail.range && calm.range<vacuum.range);
});
test('8–16 lb pumpkins release upward and downrange, without reversing an animation',()=>{
  for(const pumpkin of [8,12,16]){
    const r=simulate({pumpkin});
    assert.ok(r.release.velocity[0]>0 && r.release.velocity[1]>0);
    assert.ok(r.range>0 && r.angle>0 && r.angle<90);
    assert.ok(r.liftTime>0 && r.release.t>r.liftTime);
    assert.ok(r.energyError<1e-6);
    assert.deepEqual(r.trajectory[0].p,r.release.payload);
    assert.deepEqual(r.trajectory[0].v,r.release.velocity);
    assert.ok(r.trajectory.every((s,i,a)=>i===0 || s.p[0]>a[i-1].p[0]));
    const e=new Engine(r.parameters);
    for(const s of r.series.filter(s=>s.t<=r.release.t)){
      assert.ok(Math.abs(Math.hypot(s.payload[0]-s.tip[0],s.payload[1]-s.tip[1])-e.l)<1e-9);
      assert.ok(Math.abs(Math.hypot(s.cw[0]-s.hinge[0],s.cw[1]-s.hinge[1])-e.c)<1e-9);
      if(s.phase==='trough')assert.ok(Math.abs(s.payload[1]-e.y0)<1e-9);
    }
  }
});
test('halving the integration step preserves range and release angle',()=>{
  const a=simulate({}, {dt:.0015,compact:true}),b=simulate({}, {dt:.00075,compact:true});
  assert.ok(Math.abs(a.range-b.range)/b.range<.001);
  assert.ok(Math.abs(a.angle-b.angle)<.8);
});
test('timing changes the physical release instead of changing a drawn parabola',()=>{
  const early=simulate({timing:-50}),auto=simulate({timing:0}),late=simulate({timing:50});
  assert.ok(early.release.t<auto.release.t && late.release.t>auto.release.t);
  assert.ok(early.range<auto.range && late.range<auto.range);
});
test('invalid dimensions and downward/backward releases are rejected',()=>{
  assert.throws(()=>simulate({longArm:NaN}),/Invalid/);
  assert.throws(()=>simulate({pivot:8}),/Invalid/);
  assert.throws(()=>simulate({timing:150,counterweight:720}),/timing|backward|downward/);
});
test('counterweight sweeps yield either a finite forward result or an explicit model limit',()=>{
  let valid=0;
  for(const counterweight of [90,180,270,360,450,540,630,720]){
    try{const r=simulate({counterweight},{compact:true});assert.ok(Number.isFinite(r.range) && r.range>0);valid++;}
    catch(error){assert.match(error.message,/sling|release|Counterweight|trough|geometry/);}
  }
  assert.ok(valid>=5);
});
