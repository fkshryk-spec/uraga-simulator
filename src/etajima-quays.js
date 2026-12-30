import {portForm} from './pier-parts.js';
import * as T from 'three';
import {fittingAt} from './equipment-points.js';
import {etajimaPorts} from './etajima-ports.js';

// Fixed quay at chart datum. Floats and fenders follow the water plane.
// Keep each berth close to the mapped shore, away from the ferry tracks.
export function etajimaQuays(root,fixed){
  const geometry=portForm(T,'Plate'),material=new T.MeshLambertMaterial();
  const dummy=new T.Object3D(),groups=new Map();
  function berth(port){
    const quay=[],pontoon=[],h=port.half,sockets=[[],[]];
    const gear=(k,name,along,out,y,...dims)=>{
      const pt=port.point(along,out);
      sockets[k].push([name,pt.x,y,pt.z,port.theta+Math.PI,...dims]);
    };
    const add=(parts,a,b,y,w,d,height,color)=>{
      const p=port.point(a,b);
      dummy.rotation.y=port.theta;
      dummy.position.set(p.x,y,p.z);dummy.scale.set(w,height,d);dummy.updateMatrix();
      parts.push([dummy.matrix.clone(),new T.Color(color)]);
    };
    add(quay,0,-.65,-1,2*h,2.25,6.4,0x838685);
    add(quay,0,-.65,2.36,2*h,2.52,.33,0xbcb7a6);
    for(let i=-h+3;i<h;i+=9){
      gear(0,'PierPad',i,.62,.32,.94,3.8,.76);
      gear(0,'ShorePost',i,-.24,2.525,1,.69,.73);
    }
    const n=Math.min(h-5,23);
    add(pontoon,0,12,.61,2*n,9,1.7,0x485456);
    add(pontoon,0,12,1.54,2*n,9,.23,0xcac5af);
    add(pontoon,0,4.2,1.87,8,9,.7,0x999582);
    for(let i=-n+2;i<n;i+=5.5){
      gear(1,'PierPad',i,16.63,.88,1.2,1.8,.65);
      gear(1,'ShorePost',i,16.14,1.655,1,.53,.48);
    }
    // A covered passenger walkway and the open vehicle lane.
    for(let i=7;i<14;i+=3)for(let a of [-1,1])add(pontoon,-n*.55+a*4,i,3,.29,.29,3.2,0xf0ece3);
    add(pontoon,-n*.55,10.1,4.75,9.6,8,.36,0x357080);
    add(pontoon,-n*.55,10.1,4.96,9.2,7.7,.18,0xc7d7da);
    for(const a of [-n+.8,n-.8]){
      add(quay,a,7.7,1.7,.85,.85,8,0x445359);
      add(quay,a,7.7,5.84,.91,.91,.74,0xf3dc98);
    }
    return [quay,pontoon].map((parts,k)=>{
      const mesh=new T.InstancedMesh(geometry,material,parts.length);
      parts.forEach(([mat,color],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,color);});
      mesh.name=port.name;
      for(const row of sockets[k])fittingAt(mesh,...row);
      (k?root:fixed).add(mesh);
      return mesh;
    });
  }
  return own=>{
    for(const p of etajimaPorts){
      const visible=Math.abs(p.x-own.x)<5500&&Math.abs(p.z-own.z)<5500;
      if(visible&&!groups.has(p))groups.set(p,berth(p));
      for(const mesh of groups.get(p)??[])mesh.visible=visible;
    }
  };
}
