// Independent of the voyage solver. Work in metres relative to the loaded
// berth. This keeps sub-metre gear stable at large chart eastings.
import {onVisitPier} from './visit-pier.js';
import * as T from 'three';
import {nearbyQuays} from './quay-edges.js';
import {visitorEdge} from './visitor-edge.js';
import {finishChibaQuay} from './chiba-apron.js';
import {fenderLayout,portableFenders,renderedFenders} from './hull-gap.js';

export function fixtureMap(source){
  const parts=new Map();
  source.updateMatrixWorld(true);
  source.traverse(obj=>{
    if(!obj.isMesh)return;
    const g=obj.geometry;
    g.applyMatrix4(obj.matrixWorld);
    g.computeBoundingSphere();
    obj.material.dispose();
    parts.set(obj.name,g);
  });
  return parts;
}
export function berthHardware(root,source,layout){
  const parts=fixtureMap(source);
  const paint=new T.MeshLambertMaterial({vertexColors:true});
  const coping=paint.clone();
  finishChibaQuay(coping,root.parent,null,true);
  const measures=[];
  const pier=new T.Group(),float=new T.Group(),scenic=new T.Group();
  pier.name='防舷材・係船柱';float.name='浮遊防舷材';scenic.name='岸壁の装備';
  root.add(pier,float,scenic);
  const pose=new T.Object3D(),local=new T.Matrix4();
  const buckets=new Map();
  function place(name,x,y,z,yaw=0,w=1,h=1,d=1){
    pose.position.set(x,y,z);pose.rotation.set(0,yaw,0);pose.scale.set(w,h,d);
    pose.updateMatrix();
    if(!buckets.has(name))buckets.set(name,[]);
    buckets.get(name).push(pose.matrix.clone());
  }
  function batch(parent,name,count){
    const cap=parent===pier&&name==='EdgeCap';
    const geo=cap?parts.get(name).clone():parts.get(name);
    if(cap)geo.setAttribute('edgeMeasure',new T.InstancedBufferAttribute(new Float32Array(measures),3));
    const obj=new T.InstancedMesh(geo,cap?coping:paint,count);
    obj.name='Berth · '+name;obj.receiveShadow=true;obj.castShadow=true;obj.layers.enable(12);
    parent.add(obj);
    return obj;
  }
  function clear(parent){
    for(const o of parent.children){
      if(o.material===coping)o.geometry.dispose();
      o.dispose();
    }
    parent.clear();
  }
  function commit(parent){
    clear(parent);
    for(const [name,rows] of buckets){
      const mesh=batch(parent,name,rows.length);
      rows.forEach((m,i)=>mesh.setMatrixAt(i,m));
      mesh.computeBoundingSphere();
    }
    buckets.clear();
  }
  let last,ox,oz,spec,rollers,buffer,stamp=0,portable,landing,lod,coast,route,visit;
  // The photographed walkway occupies one precise shoreline segment.
  // Keep the default equipment when the asset failed to load or a line
  // handling exercise actually needs the game's mooring anchors here.
  const atLanding=e=>e&&visitorEdge(e.x,e.z,e.u,e.v);
  const assist=new T.Group();
  assist.name='補助防舷材';
  root.add(assist);
  function hangFenders(sim){
    const f=sim.mooring??sim.berthFace;
    const rows=portableFenders(sim);
    assist.visible=rows.length>0;
    if(!rows.length){
      if(f)renderedFenders.delete(f);
      return rows;
    }
    const {nx,nz}=f.edge;
    if(!portable){
      portable=batch(assist,'AirFender',2);
      portable.frustumCulled=false;
      portable.instanceMatrix.setUsage(T.DynamicDrawUsage);
    }
    assist.position.set(ox,0,oz);
    portable.count=rows.length;
    rows.forEach(({x,z,depth,diameter},i)=>{
      pose.position.set(x-ox+nx*depth/2,1,z-oz+nz*depth/2);
      pose.rotation.set(0,Math.atan2(nx,nz),Math.PI*.5,'YXZ');
      pose.scale.set(diameter,4.32,depth);
      pose.updateMatrix();portable.setMatrixAt(i,pose.matrix);
    });
    portable.instanceMatrix.needsUpdate=true;
    renderedFenders.set(f,Math.min(...rows.map(row=>row.gap)));
    return rows;
  }
  const socketKinds=new Set(['ShorePost','PierPad','PierLadder','EdgeCap','PontoonSection','ApronSection']);
  let sx,sz,lastScenery,owners=new Map();
  function decorations(s){
    const b=s.own,now=performance.now();
    if(!root.parent||lastScenery===s&&now-stamp<550&&Math.hypot(sx-b.x,sz-b.z)<32)return;
    stamp=now;
    // Skip GPU buffer churn while stopped. If a harbour arrives late or
    // the tide changes, compare full owner transforms before rebuilding.
    let changed=lastScenery!==s||Math.hypot(sx-b.x,sz-b.z)>=32;
    const seen=new Map();
    root.parent.traverseVisible(owner=>{
      const refs=owner.userData.portFittings;
      if(!refs?.some(p=>socketKinds.has(p.name)))return;
      owner.updateWorldMatrix(true,false);
      const prev=owners.get(owner);
      if(prev?.count===refs.length&&prev.world.equals(owner.matrixWorld))seen.set(owner,prev);
      else{
        changed=true;
        seen.set(owner,{count:refs.length,world:owner.matrixWorld.clone()});
      }
    });
    if(!changed&&owners.size===seen.size)return;
    owners=seen;sx=b.x;sz=b.z;lastScenery=s;
    scenic.position.set(sx,0,sz);
    for(const [owner,{world}] of owners){
      for(const p of owner.userData.portFittings){
        if(!socketKinds.has(p.name))continue;
        pose.position.set(p.x,p.y,p.z).applyMatrix4(world);
        if((pose.position.x-sx)**2+(pose.position.z-sz)**2>840**2)continue;
        pose.position.set(p.x,p.y,p.z);pose.rotation.set(0,p.yaw,0);pose.scale.set(p.sx,p.sy,p.sz);
        pose.updateMatrix();local.multiplyMatrices(world,pose.matrix);
        local.elements[12]-=sx;local.elements[14]-=sz;
        if(!buckets.has(p.name))buckets.set(p.name,[]);
        buckets.get(p.name).push(local.clone());
      }
    }
    commit(scenic);
  }
  function rebuild(sim){
    const b=sim.own;ox=b.x;oz=b.z;spec=b.spec;last=sim;
    lod=root.userData.smallGearLOD;coast=sim.coast;route=sim.west?.route;visit=sim.visit;
    // A 0.5 m post covers less than a pixel beyond ~400 m at low
    // resolution. Keep coping, pier lines and floating fenders independent.
    const gearRange=lod?430:980;
    pier.position.set(ox,0,oz);float.position.set(ox,0,oz);
    rollers=[];measures.length=0;
    for(const e of nearbyQuays(sim)){
      if(sim.visit&&onVisitPier((e.x+e.u)*.5,(e.z+e.v)*.5))continue;
      if(landing&&atLanding(e))continue;
      const dx=e.u-e.x,dz=e.v-e.z,len=Math.hypot(dx,dz);
      if(len<1)continue;
      const h=e.height,yaw=Math.atan2(e.nx,e.nz),{count:n}=layout(e);
      const point=t=>[e.x-ox+dx*t,e.z-oz+dz*t];
      const m=Math.max(1,Math.ceil(len/12));
      for(let j=0;j<m;j++){
        const [x,z]=point((j+.5)/m);
        if(x*x+z*z<(lod?590:990)**2){
          const scale=len/(m*12);
          place('EdgeCap',x,h,z,yaw,scale);
          // GLB X can point with or against the measured quay segment.
          measures.push(len*(j+.5)/m,Math.sign(dx*e.nz-dz*e.nx)*scale,len/n);
        }
      }
      for(let j=0;j<n;j++){
        const [x,z]=point((j+.5)/n);
        if(x*x+z*z>980**2)continue;
        if(x*x+z*z<=gearRange**2)place('ShorePost',x-e.nx,h,z-e.nz,yaw);
        if(j%2===0){
          const [u,v]=point((j+.93)/n);
          rollers.push({x:u,z:v,nx:e.nx,nz:e.nz,yaw,amount:-1});
        }
      }
      const {form,count}=fenderLayout(e,b.spec.length);
      const [part,level]=form==='cell'?['CellFender',1.91]:form==='V'?['ArchFender',1.86]:['RollFender',1.68];
      for(let j=0;j<count;j++){
        const [x,z]=point((j+.5)/count);
        if(x*x+z*z>980**2)continue;
        if(lod&&x*x+z*z>570**2)continue;
        place(part,x,h-level,z,yaw);
        if(j%4===2&&len/count>8){
          const [u,v]=point((j+.88)/count);
          place('PierLadder',u,h,v,yaw);
        }
      }
    }
    commit(pier);clear(float);
    buffer=rollers.length?batch(float,'AirFender',rollers.length):null;
    if(buffer){
      buffer.frustumCulled=false;
      buffer.instanceMatrix.setUsage(T.DynamicDrawUsage);
    }
  }
  function update(sim,offset,deploy){
    const b=sim.own;
    const useLanding=!!root.userData.landingVisible&&!atLanding((sim.mooring??sim.berthFace)?.edge);
    if(landing!==useLanding||lod!==root.userData.smallGearLOD||last?.own!==b||
      coast!==sim.coast||route!==sim.west?.route||visit!==sim.visit||
      spec!==b.spec||Math.hypot(ox-b.x,oz-b.z)>(lod?75:150)){
      landing=useLanding;
      rebuild(sim);
    }
    pier.position.y=-offset;
    decorations(sim);
    const pads=hangFenders(sim);
    float.visible=!!buffer&&deploy>.001;
    if(!float.visible)return;
    const ct=Math.cos(b.heading),st=Math.sin(b.heading);
    let changed=false;
    rollers.forEach((f,i)=>{
      const dx=f.x+ox-b.x,dz=f.z+oz-b.z;
      const fore=Math.max(0,Math.abs(dx*st-dz*ct)-spec.length*.5);
      const beam=Math.max(0,Math.abs(dx*ct+dz*st)-spec.beam*.5);
      const replaced=pads.some(p=>(p.x-ox-f.x)**2+(p.z-oz-f.z)**2<5**2);
      const amount=replaced?0:deploy*(1-T.MathUtils.smoothstep(Math.hypot(fore,beam),10,195));
      if(Math.abs(amount-f.amount)<.002)return;
      f.amount=amount;changed=true;
      const scale=Math.max(.001,amount),reach=.87*amount;
      pose.position.set(f.x+f.nx*reach,.31*scale,f.z+f.nz*reach);
      pose.rotation.set(0,f.yaw,Math.PI*.5,'YXZ');
      pose.scale.set(1.76,4.32,1.76).multiplyScalar(scale);
      pose.updateMatrix();buffer.setMatrixAt(i,pose.matrix);
    });
    if(changed)buffer.instanceMatrix.needsUpdate=true;
  }
  return {parts,update,dispose(){
    if(last)renderedFenders.delete(last.mooring??last.berthFace);
    for(const obj of [pier,float,scenic,assist]){clear(obj);obj.removeFromParent();}
    owners.clear();
    for(const g of parts.values())g.dispose();
    paint.dispose();coping.dispose();
  }};
}
