import {shadeCrown} from './tree-crowns.js';
import {portForm} from './pier-parts.js';
import * as T from 'three';
import {kureCity} from '#area-data';
import {installLandmark} from './landmark-model.js';
import {fittingAt} from './equipment-points.js';
import {ondoSpans} from './ondo.js';
import {ondoBridges} from './ondo-bridges.js';

// Local dimensions avoid losing the spacing between fascia, roof, wall and
// windows at western Japan's large world coordinates. Opaque batches only.
function banks(group,ground){
  const {x:X,z:Z}=ondoSpans[0],{walls,homes,trees}=kureCity.ondo;
  const parts=[],crowns=[],gables=[],matrix=new T.Object3D(),color=new T.Color();
  const floor=(x,z)=>ground(X+x,Z+z);
  const box=(x,y,z,w,h,d,c,yaw=0,pitch=0)=>parts.push([x,y,z,w,h,d,c,yaw,pitch]);
  function put(list,geo){
    const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),list.length);
    if(list===crowns)shadeCrown(mesh.material);
    for(let i=0;i<list.length;i++){
      const [x,y,z,w,h,d,tint,yaw=0,pitch=0]=list[i];
      matrix.position.set(x,y,z);
      matrix.rotation.set(pitch,yaw,0,'YXZ');
      matrix.scale.set(w,h,d);matrix.updateMatrix();
      mesh.setMatrixAt(i,matrix.matrix);mesh.setColorAt(i,color.set(tint));
    }
    mesh.computeBoundingSphere();group.add(mesh);return mesh;
  }
  for(const path of walls){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[a,b]=path[i],dx=a-x,dz=b-z,len=Math.hypot(dx,dz);
      // Paths run clockwise around dry ground in the chart plane. Put rubber
      // fenders on the exposed face. The concrete cap covers all wall joints.
      const yaw=-Math.atan2(dz,dx),nx=-dz/len,nz=dx/len;
      const u=(a+x)/2,v=(z+b)/2;
      const crest=Math.max(2.55,Math.min(4.3,floor(u,v)+.28));
      box(u,crest/2-1.9,v,len+.27,crest+3.8,1.35,0x777c78,yaw);
      box(u,crest+.06,v,len+.36,.38,1.98,0xbcb9ac,yaw);
      if(len>12){
        // Bollards, rails and parapets are shared scenic parts.
        box(u-nx*.62,crest+1.18,v-nz*.62,len,.12,.13,0xd9d8c8,yaw);
        box(u-nx*.62,crest+.74,v-nz*.62,len,.09,.11,0xa8a79e,yaw);
        for(let j=1;j<len;j+=4.6)
          box(x+dx*j/len-nx*.62,crest+.7,z+dz*j/len-nz*.62,.13,1,.14,0xa49e8e,yaw);
      }
      box(u,.17,v,len+.24,.89,1.51,0x3b4a48,yaw);
      for(let j=6;j<len-2;j+=14){
        const px=x+dx*j/len,pz=z+dz*j/len;
        fittingAt(group,'PierPad',px+nx*.84,crest*.44,pz+nz*.84,yaw,.72,crest*.75,.6);
        if(j%28===6)fittingAt(group,'ShorePost',px,crest+.25,pz,yaw,.70,.79,.67);
      }
    }
  }
  const cladding=[0xddd3bc,0xb7b6ae,0xf1e7db,0xe6d5bf,0x9f8f7c,0xa79e97,0xebe1d1,0xc6b498];
  const tile=[0x455462,0x535b60,0x805447,0x333e47,0x535f67,0x465261];
  for(const [x,z,w,d,deg] of homes){
    const r=Math.abs(13*x+31*z),yaw=-deg*Math.PI/180,g=floor(x,z);
    const front=x<70?-1:1,dx=Math.sin(yaw),dz=Math.cos(yaw);
    const large=w*d>265,h=large?8+r%6:r%7?5.9:3.4;
    const roof=tile[r%tile.length],eave=g+h;
    box(x,g+(h-5)/2,z,w,h+5,d,cladding[r%cladding.length],yaw);
    if(large){
      box(x,eave+.14,z,w+.58,.4,d+.68,0x8c9695,yaw);
      box(x,eave+1.2,z,w*.22,1.8,d*.4,0xcccabe,yaw);
    }else{
      const rise=.19*d;
      for(const s of [-1,1]){
        const shift=s*(d+.66)/4;
        box(x+shift*dx,eave+rise*.5,z+shift*dz,w+.94,.46,(d+.68)*.535,roof,yaw,.36*s);
      }
      box(x,eave+rise-.04,z,w+.85,.43,.52,roof,yaw);
      gables.push([x,eave-.08,z,w-.05,rise+.1,d-.08,cladding[r%cladding.length],yaw]);
    }
    if(Math.abs(x)<320&&Math.abs(z)<580){
      // Recessed dark glazing with a projecting light lintel.
      for(let j=1.8;j<h-.4;j+=2.85){
        const side=-front*dx>0?1:-1;
        box(x+dx*side*d*.5,g+j,z+dz*side*d*.5,w*.72,1.12,.24,0x344d58,yaw);
        box(x+dx*side*(d*.5+.14),g+j+.72,z+dz*side*(d*.5+.14),w*.78,.19,.58,0x928d80,yaw);
        const end=-front*dz>0?1:-1;
        box(x+dz*end*w*.5,g+j,z-dx*end*w*.5,.25,1.05,d*.57,0x405660,yaw);
      }
    }
  }
  const foliage=[0x47643b,0x365b41,0x5f7546,0x2e5441,0x496749,0x677d4e];
  for(const [x,z] of trees){
    // Keep decorative crowns away from the sightline to the lighthouse.
    const radius=Math.hypot(X+x+656413.333,Z+z-116642.5);
    if(radius<13)continue;
    const seed=Math.abs(7*x+3*z),r=(3+seed%5)*Math.min(1,.44+(radius-13)*.012);
    crowns.push([x,floor(x,z)+r*.38,z,r*1.04,r*1.3,r,foliage[seed%6],seed*.79]);
  }
  const ends=new T.BufferGeometry();
  ends.setAttribute('position',new T.Float32BufferAttribute([
    .5,0,-.5,.5,1,0,.5,0,.5, -.5,0,-.5,-.5,0,.5,-.5,1,0
  ],3));
  ends.computeVertexNormals();
  const mesh=put(gables,ends);
  if(typeof ONDO_GLB!=='undefined')installLandmark(group,ONDO_GLB,[{key:'Gables',mesh}]);
  put(parts,portForm(T,'LowRise'));
  put(crowns,portForm(T,'Canopy'));
}
export function ondoScenery(fixed){
  const group=new T.Group(),origin=ondoSpans[0];
  group.name='音戸瀬戸';fixed.add(group);
  let town;
  return (camera,ground)=>{
    group.visible=Math.hypot(camera.position.x-origin.x,camera.position.z-origin.z)<11500;
    if(!group.visible)return;
    if(!group.children.length)ondoBridges(group,ondoSpans);
    if(kureCity.ondo&&!town){
      town=new T.Group();town.name='音戸・警固屋';
      town.position.set(origin.x,0,origin.z);group.add(town);banks(town,ground);
    }
    if(town)town.visible=!!kureCity.ondo;
  };
}
