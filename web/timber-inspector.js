import * as THREE from 'three';
import { feetInches } from './frame-geometry.js';

const lengthLabel=value=>`${feetInches(value)} (${Number(value.toFixed(2))} in)`;

// Shared picking for static frame members and the animated throwing arm.
export class TimberInspector {
  constructor(container,canvas,camera,scene) {
    Object.assign(this,{container,canvas,camera,scene});
    this.ray=new THREE.Raycaster();this.point=null;this.hovered=null;
    this.tooltip=document.createElement('div');this.tooltip.className='timber-tooltip';this.tooltip.id='timber-tooltip';this.tooltip.setAttribute('role','tooltip');this.tooltip.hidden=true;container.append(this.tooltip);
    canvas.setAttribute('aria-describedby',this.tooltip.id);
    this.material=new THREE.LineBasicMaterial({color:0xc66c2f,depthTest:false,transparent:true,opacity:.95});
    canvas.addEventListener('pointerdown',event=>{this.down=[event.clientX,event.clientY];this.clear();});
    canvas.addEventListener('pointermove',event=>{
      if(event.buttons || event.pointerType==='touch')return;
      this.point={x:event.clientX,y:event.clientY,touch:false};
    });
    canvas.addEventListener('pointerup',event=>{
      if(!this.down || Math.hypot(event.clientX-this.down[0],event.clientY-this.down[1])>6)return;
      this.point={x:event.clientX,y:event.clientY,touch:event.pointerType==='touch'};
    });
    canvas.addEventListener('pointerleave',()=>{if(!this.point?.touch)this.clear();});
    canvas.addEventListener('pointercancel',()=>this.clear());
    document.addEventListener('pointerdown',event=>{if(event.target!==canvas)this.clear();});
    document.addEventListener('keydown',event=>{if(event.key==='Escape')this.clear();});
    window.addEventListener('scroll',()=>this.clear(),{passive:true});
  }
  hide() {
    this.tooltip.hidden=true;delete this.tooltip.dataset.memberId;this.canvas.style.cursor='';
    this.outline?.removeFromParent();this.outline?.geometry.dispose();this.outline=null;this.hovered=null;
  }
  clear(){this.point=null;this.hide();}
  update() {
    if(!this.point)return;
    const rect=this.canvas.getBoundingClientRect(),{x,y}=this.point;
    if(x<rect.left || x>rect.right || y<rect.top || y>rect.bottom){this.clear();return;}
    this.ray.setFromCamera(new THREE.Vector2((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2),this.camera);
    const pickables=[];
    this.scene.traverseVisible(object=>{if(object.isMesh)pickables.push(object);});
    // Test foreground steel/fruit too, so hidden timber cannot win the hit test.
    const mesh=this.ray.intersectObjects(pickables,false)[0]?.object;
    if(!mesh?.userData.member){if(this.hovered)this.hide();return;}
    if(this.hovered!==mesh) {
      this.hide();this.hovered=mesh;
      this.outline=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),this.material);this.outline.renderOrder=20;mesh.add(this.outline);
      const member=mesh.userData.member;
      const heading=document.createElement('strong');heading.textContent=member.name;
      const stock=document.createElement('span');stock.className='timber-stock';stock.textContent='2 × 6 · 1½ × 5½ in actual';
      const list=document.createElement('dl');
      const add=(name,value)=>{const term=document.createElement('dt'),description=document.createElement('dd');term.textContent=name;description.textContent=value;list.append(term,description);};
      add(member.kind==='brace'?'Centerline':'Length',lengthLabel(member.measuredLength));
      if(member.kind==='brace'){add('Board extent',lengthLabel(member.blankLength));add('Angle to base',`${member.angle.toFixed(1)}°`);}
      if(member.longLength){add('Long side',lengthLabel(member.longLength));add('Short side',lengthLabel(member.shortLength));}
      this.tooltip.replaceChildren(heading,stock,list);this.tooltip.dataset.memberId=member.id;this.tooltip.hidden=false;this.canvas.style.cursor='help';
    }
    const bounds=this.container.getBoundingClientRect();
    this.tooltip.style.maxWidth=`${Math.min(295,bounds.width-16)}px`;
    const w=this.tooltip.offsetWidth,h=this.tooltip.offsetHeight;
    let left=x-bounds.left+14,top=y-bounds.top+14;
    if(left+w>bounds.width-8)left=x-bounds.left-w-14;
    if(top+h>bounds.height-8)top=y-bounds.top-h-14;
    this.tooltip.style.left=`${Math.max(8,Math.min(left,bounds.width-w-8))}px`;
    this.tooltip.style.top=`${Math.max(8,Math.min(top,bounds.height-h-8))}px`;
  }
}
