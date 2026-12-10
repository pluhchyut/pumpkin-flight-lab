import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { makeFrame, armMember, troughMembers, TIMBER_DEPTH, TIMBER_THICKNESS } from './frame-geometry.js';
import { TimberInspector } from './timber-inspector.js';
import { FT } from './physics.js';

const v3=(p,z=0)=>new THREE.Vector3(p[0],p[1],z);
const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
function sample(series,t,keys) {
  let low=0,high=series.length-1;
  if(t>=series[high].t)return series[high];
  while(high-low>1){const mid=(low+high)>>1;if(series[mid].t<=t)low=mid;else high=mid;}
  const a=series[low],b=series[high],u=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t||1)));
  return Object.fromEntries(keys.map(key=>[key,mix(a[key],b[key],u)]));
}

export class ThrowingField {
  constructor(container) {
    this.container=container;this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#e5ebda');
    this.renderer=new THREE.WebGLRenderer({antialias:true});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;
    container.append(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-label','3D trebuchet with a pumpkin, moving arm, sling, and hinged counterweight');
    this.labels=new CSS2DRenderer();Object.assign(this.labels.domElement.style,{position:'absolute',inset:0,pointerEvents:'none'});container.append(this.labels.domElement);
    this.camera=new THREE.OrthographicCamera(-5,5,4,-4,.01,1000);
    this.camera.position.set(6,4,10);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.enableDamping=true;
    this.controls.maxPolarAngle=Math.PI/2-.01;this.controls.minZoom=.15;this.controls.maxZoom=5;
    this.mode='follow';this.manual=false;this.time=0;this.span=7;this.aspect=1;this.showPath=true;
    this.controls.addEventListener('start',()=>{this.manual=true;document.querySelectorAll('[data-camera]').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false');});});
    this.scene.add(new THREE.HemisphereLight(0xfffdf5,0x6a8553,2.8));
    this.sun=new THREE.DirectionalLight(0xffefd5,3);this.sun.position.set(-4,9,7);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.normalBias=.02;
    Object.assign(this.sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8});this.scene.add(this.sun,this.sun.target);
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),new THREE.MeshStandardMaterial({color:0xdce6cf,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.014;ground.receiveShadow=true;this.scene.add(ground);
    const grid=new THREE.GridHelper(182.88,240,0xb9cba5,0xcad8b9);grid.material.transparent=true;grid.material.opacity=.4;grid.position.x=70;this.scene.add(grid);
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#caae82';ctx.fillRect(0,0,256,128);
    for(let i=0;i<120;i++){const y=(i*47)%128;ctx.strokeStyle=`rgba(102,65,30,${.025+(i%7)*.01})`;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(65,y+3,170,y-4,256,y+1);ctx.stroke();}
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    this.wood=new THREE.MeshStandardMaterial({color:0xf0d5a5,map:texture,roughness:.9});
    this.metal=new THREE.MeshStandardMaterial({color:0x4b5146,metalness:.6,roughness:.48});
    this.plateMaterial=new THREE.MeshStandardMaterial({color:0x444c40,metalness:.45,roughness:.6});
    this.ropeMaterial=new THREE.MeshStandardMaterial({color:0xf6e4b9,roughness:1});
    this.outlineMaterial=new THREE.LineBasicMaterial({color:0x7c6544,transparent:true,opacity:.16});
    this.orange=new THREE.MeshStandardMaterial({color:0xe58a37,roughness:.76});
    this.dynamic=new THREE.Group();this.scene.add(this.dynamic);
    this.arm=this.link(this.dynamic,this.wood,TIMBER_DEPTH*.0254,TIMBER_THICKNESS*.0254);
    this.hangers=[-1,1].map(()=>this.link(this.dynamic,this.metal,.034,.021));
    this.ropes=[-1,1].map(()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,1,6),this.ropeMaterial);this.dynamic.add(m);return m;});
    this.pumpkin=new THREE.Group();this.dynamic.add(this.pumpkin);
    const body=new THREE.SphereGeometry(1,64,40),pos=body.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),angle=Math.atan2(z,x),factor=.96+.04*Math.cos(10*angle);
      pos.setXYZ(i,x*factor,y*.9,z*factor);
    }
    body.computeVertexNormals();const fruit=new THREE.Mesh(body,this.orange);fruit.castShadow=true;this.pumpkin.add(fruit);
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,.36,7),new THREE.MeshStandardMaterial({color:0x59633a,roughness:1}));stem.position.set(.02,1,0);stem.rotation.z=-.2;this.pumpkin.add(stem);
    this.pumpkinLabel=this.label(this.dynamic,'PUMPKIN',[0,0,0],'pumpkin-label');
    this.pouch=new THREE.Mesh(new THREE.SphereGeometry(1,18,12),new THREE.MeshStandardMaterial({color:0x67744f,roughness:1}));this.dynamic.add(this.pouch);
    this.pathMaterial=new THREE.LineDashedMaterial({color:0xad7844,transparent:true,opacity:.45,dashSize:.14,gapSize:.12});
    this.trailMaterial=new THREE.LineBasicMaterial({color:0xc77638,transparent:true,opacity:.9});
    this.markMaterial=new THREE.LineBasicMaterial({color:0xb3c49d,transparent:true,opacity:.7});
    this.landingMaterial=new THREE.MeshBasicMaterial({color:0xc68245,side:THREE.DoubleSide});
    new ResizeObserver(()=>this.resize()).observe(container);
    this.inspector=new TimberInspector(container,this.renderer.domElement,this.camera,this.scene);
  }
  label(group,text,position,extra='') {
    const div=document.createElement('div');div.className=`map-label ${extra}`;div.textContent=text;
    const object=new CSS2DObject(div);object.position.set(...position);group.add(object);return object;
  }
  link(group,material,depth,width) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(depth,1,width),material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
  }
  stretch(mesh,a,b) {
    mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.scale.y=a.distanceTo(b);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
  }
  remove(group) {
    if(!group)return;group.removeFromParent();group.traverse(o=>{o.geometry?.dispose();o.element?.remove();});
  }
  setResult(result) {
    this.inspector.clear();
    this.result=result;this.time=0;this.dynamic.visible=true;
    for(const group of [this.frame,this.weights,this.fieldMarks,this.path,this.trail,this.axle])this.remove(group);
    this.frame=new THREE.Group();this.scene.add(this.frame);
    const p=result.parameters;
    this.arm.userData.member=armMember(p.longArm,p.shortArm);
    for(const member of makeFrame(p.width).members) {
      let g;
      if(member.kind==='box')g=new THREE.BoxGeometry(...member.size.map(v=>v*.0254));
      else {const s=new THREE.Shape();member.polygon.forEach(([x,y],i)=>i?s.lineTo(x*.0254,y*.0254):s.moveTo(x*.0254,y*.0254));s.closePath();g=new THREE.ExtrudeGeometry(s,{depth:member.thickness*.0254,bevelEnabled:false});}
      const m=new THREE.Mesh(g,this.wood);
      if(member.kind==='box')m.position.set(...member.center.map(v=>v*.0254));else m.position.z=(member.z-member.thickness/2)*.0254;
      m.castShadow=m.receiveShadow=true;m.userData.member=member;m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g),this.outlineMaterial));this.frame.add(m);
    }
    this.axle=new THREE.Mesh(new THREE.CylinderGeometry(.027,.027,(p.width+8)*.0254,16),this.metal);this.axle.rotation.x=Math.PI/2;this.axle.position.y=p.pivot*FT;this.scene.add(this.axle);
    const loading=result.series.filter(s=>s.phase==='trough').map(s=>s.payload[0]);
    const margin=p.diameter*.0254/2+.15;
    const left=Math.min(result.series[0].tip[0],...loading)-margin,right=Math.max(...loading)+margin;
    for(const member of troughMembers((right-left)/.0254,(left+right)/2/.0254)){
      const trough=new THREE.Mesh(new THREE.BoxGeometry(...member.size.map(v=>v*.0254)),this.wood);
      trough.position.set(...member.center.map(v=>v*.0254));trough.receiveShadow=true;trough.userData.member=member;this.frame.add(trough);
    }
    this.weights=new THREE.Group();this.dynamic.add(this.weights);
    const number=p.counterweight/90;
    for(const sign of [-1,1])for(let i=0;i<number;i++){
      const plate=new THREE.Mesh(new THREE.CylinderGeometry(17.5*.0254/2,17.5*.0254/2,.029,40),this.plateMaterial);plate.rotation.x=Math.PI/2;plate.position.z=sign*(.11+i*.035);plate.castShadow=true;this.weights.add(plate);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.051,.051,.033,18),this.metal);hub.rotation.x=Math.PI/2;hub.position.copy(plate.position);this.weights.add(hub);
    }
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.28+number*.07,12),this.metal);shaft.rotation.x=Math.PI/2;this.weights.add(shaft);
    this.pumpkin.scale.setScalar(p.diameter*.0254/2);this.pouch.scale.set(p.diameter*.0254*.58,.07,p.diameter*.0254*.58);
    this.fieldMarks=new THREE.Group();this.scene.add(this.fieldMarks);
    const max=Math.max(50,result.range/FT+25),interval=max>350?50:25;
    for(let feet=0;feet<=max;feet+=interval){
      const x=feet*FT,g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,.003,-2),new THREE.Vector3(x,.003,2)]);
      this.fieldMarks.add(new THREE.Line(g,this.markMaterial));this.label(this.fieldMarks,`${feet} FT`,[x,.01,2.15]);
    }
    const arrow=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(1.6,.025,1.2),1.6,0x788f61,.22,.13);this.fieldMarks.add(arrow);
    this.label(this.fieldMarks,'DOWNRANGE →',[2.4,.025,1.65]);
    this.label(this.fieldMarks,'8 FT FRAME',[0,2.75,-p.width*.0254/2],'machine-label');
    const ring=new THREE.Mesh(new THREE.RingGeometry(.23,.27,48),this.landingMaterial);ring.rotation.x=-Math.PI/2;ring.position.set(result.range,.007,0);this.fieldMarks.add(ring);
    this.label(this.fieldMarks,`${(result.range/FT).toFixed(1)} FT`,[result.range,.05,.6],'landing-label');
    const points=result.trajectory.map(s=>v3(s.p));
    this.path=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),this.pathMaterial);this.path.computeLineDistances();this.scene.add(this.path);
    this.trail=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),this.trailMaterial);this.scene.add(this.trail);
    this.setTime(0);this.setCamera(this.mode);
  }
  clearResult(){this.inspector.clear();this.result=null;this.dynamic.visible=false;if(this.path)this.path.visible=false;if(this.trail)this.trail.visible=false;this.remove(this.fieldMarks);this.fieldMarks=null;}
  setTime(t) {
    if(!this.result)return;
    const r=this.result;this.time=t;
    const frame=sample(r.series,t,['tip','hinge','cw','payload','q']);
    const pumpkin=t<r.release.t?frame.payload:sample(r.trajectory,t,['p']).p;
    this.position=pumpkin;
    this.stretch(this.arm,v3(frame.hinge),v3(frame.tip));
    this.hangers.forEach((m,i)=>this.stretch(m,v3(frame.hinge,i? .075:-.075),v3(frame.cw,i? .075:-.075)));
    this.weights.position.copy(v3(frame.cw));this.pumpkin.position.copy(v3(pumpkin));
    this.pumpkinLabel.position.copy(v3(pumpkin));this.pumpkinLabel.visible=t>=r.release.t;
    this.pouch.position.copy(v3(pumpkin));this.pouch.position.y-=r.parameters.diameter*.0254*.35;
    this.pouch.visible=t<r.release.t;
    this.ropes.forEach((m,i)=>{m.visible=t<r.release.t;if(m.visible)this.stretch(m,v3(frame.tip,i?.02:-.02),v3(pumpkin,i?.085:-.085));});
    this.path.visible=this.showPath;this.trail.visible=this.showPath;
    let end=0;while(end<r.trajectory.length && r.trajectory[end].t<=t)end++;
    this.trail.geometry.setDrawRange(0,end);
    this.current={t,pumpkin:[...pumpkin],armTip:frame.tip,counterweight:frame.cw,released:t>=r.release.t};
  }
  setCamera(mode) {
    this.mode=mode;this.manual=false;this.camera.zoom=1;
    this.camera.up.set(0,1,0);this.applyCamera(true);
  }
  applyCamera(snap=false) {
    if(this.manual || !this.result)return;
    const r=this.result,aspect=this.aspect;
    let center=new THREE.Vector3(0,1.8,0),span=Math.max(6.8,6.7/aspect),offset=new THREE.Vector3(4,2.9,8);
    if(this.mode==='flight') {
      center.set((r.range-3)/2,Math.max(1,r.apex/2),0);span=Math.max(7,r.apex*1.55,(r.range+12)/aspect);offset.set(0,span*.38,span);
    }else if(this.mode==='side'){offset.set(0,0,10);span=Math.max(7,7/aspect);}
    else if(this.mode==='follow') {
      // Keep the entire rising swing visible before tracking the released fruit.
      const point=this.time<=r.release.t?this.position:r.release.payload;
      const tip=this.time<=r.release.t?this.current.armTip:r.release.tip;
      const left=Math.min(-1.3,point[0],tip[0]),right=Math.max(1.3,point[0],tip[0]);
      const top=Math.max(3.6,point[1],tip[1]);
      center.set((left+right)/2,top/2,0);
      span=Math.max(span,top*1.35,(right-left+2.5)/aspect);
      if(this.time>r.release.t){
        const progress=Math.min(1,(this.time-r.release.t)/.6),smooth=progress*progress*(3-2*progress);
        center.lerp(new THREE.Vector3(this.position[0],Math.max(1.2,this.position[1]*.72),0),smooth);
        span=Math.max(7,Math.min(15,this.position[1]*1.7+4))*smooth+span*(1-smooth);
      }
    }
    this.span=span;const goal=center.clone().add(offset);
    if(snap){this.controls.target.copy(center);this.camera.position.copy(goal);}else {this.controls.target.lerp(center,.16);this.camera.position.lerp(goal,.16);}
    this.camera.left=-span*aspect/2;this.camera.right=span*aspect/2;this.camera.top=span/2;this.camera.bottom=-span/2;this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.controls.target);this.controls.update();
  }
  resize(){const {width,height}=this.container.getBoundingClientRect();this.aspect=width/height;this.renderer.setSize(width,height);this.labels.setSize(width,height);this.applyCamera(true);}
  render(){this.applyCamera();this.controls.update();this.renderer.render(this.scene,this.camera);this.inspector.update();this.labels.render(this.scene,this.camera);}
}
