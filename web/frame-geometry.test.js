import test from 'node:test';
import assert from 'node:assert/strict';
import { makeFrame, frameBounds, feetInches, armMember, troughMembers, memberBounds } from './frame-geometry.js';

test('every timber fits an exact 8-foot by 8-foot outside envelope', () => {
  for (const width of [30,36,48,60,72]) {
    const frame = makeFrame(width), bounds = frameBounds(frame);
    assert.deepEqual(bounds.min, [-48,0,-width/2]);
    assert.deepEqual(bounds.max, [48,96,width/2]);
    assert.equal(frame.members.length, 11);
  }
});
test('upright and cross-rail lengths allow for the base rail thickness', () => {
  const frame = makeFrame(48);
  assert.equal(frame.members.find(m=>m.group==='Uprights').measuredLength, 90.5);
  assert.equal(frame.members.find(m=>m.group==='Cross rails').measuredLength, 45);
});
test('all frame, arm, and trough boards use actual 1.5 by 5.5 inch sections',()=>{
  const members=[...makeFrame().members,armMember(10,2),...troughMembers(156,-48)];
  for(const member of members){
    assert.equal(member.stock,'2 × 6 nominal · 1½ × 5½ in actual');
    if(member.kind==='box')assert.deepEqual([...member.size].sort((a,b)=>a-b),[1.5,5.5,member.measuredLength]);
    else assert.equal(member.thickness,1.5);
  }
  assert.equal(armMember(10,2).measuredLength,144);
  for(const board of troughMembers(156,-48)){
    assert.equal(memberBounds(board).min[1],5.5);
    assert.equal(memberBounds(board).max[1],7);
  }
});
test('brace profiles maintain their true 5.5-inch perpendicular board depth', () => {
  for (const m of makeFrame().members.filter(m=>m.kind==='brace')) {
    const dx=m.end[0]-m.start[0], dy=m.end[1]-m.start[1], length=Math.hypot(dx,dy);
    const normal=[-dy/length,dx/length];
    const distances=m.polygon.map(p=>p[0]*normal[0]+p[1]*normal[1]);
    assert.ok(Math.abs(Math.max(...distances)-Math.min(...distances)-5.5)<1e-10);
    assert.ok(m.blankLength>m.measuredLength);
  }
});
test('width validation and displayed feet/inches', () => {
  assert.throws(()=>makeFrame(29),RangeError);
  assert.throws(()=>makeFrame(NaN),RangeError);
  assert.equal(feetInches(96),'8′ 0″');
  assert.equal(feetInches(92.5),'7′ 8½″');
});
