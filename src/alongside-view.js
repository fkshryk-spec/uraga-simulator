// The same Blender fittings are used on the two types of alongside berth.
// Transform only the span, orientation and contact points. No simulated force.
import * as T from 'three';
import {fenderLayout,fixedPads} from './hull-gap.js';
import {deckLevel} from './alongside.js';
import {workTime} from './mooring-work.js';

// Pure visual adjustment. Use the paired vessel, never an arbitrary nearby
// ferry, to resolve its top landing surface. Preserve the collision face.
export function displayFace(sim,face){
  const e=face?.edge;
  if(e?.raftId==null||sim.own.spec.appearance!=='bunker95')return face;
  const host=sim.traffic?.find(t=>t.id===e.raftId);
  if(host?.spec.appearance!=='ferry145')return face;
  return {...face,edge:{...e,height:10.32,highReceivingDeck:true}};
}
export function raftFittings(root,decode){
  const kit=new T.Group(),pose=new T.Object3D(),axis=new T.Vector3(0,1,0);
  const direction=new T.Vector3(),paint=new T.MeshLambertMaterial({vertexColors:true});
  const batches=new Map();
  let gangway,pending=false,disposed=false;
  kit.name='目差し係留 · 舷梯・防舷材';root.add(kit);
  function request(){
    if(gangway!==undefined||pending||!decode||typeof RAFT_GLB==='undefined')return;
    pending=true;
    Promise.resolve().then(()=>decode(RAFT_GLB)).then(source=>{
      source.updateMatrixWorld(true);
      source.traverse(obj=>{
        if(!obj.isMesh)return;
        obj.material.dispose();
        if(disposed||obj.name!=='gangway'){obj.geometry.dispose();return;}
        // Keep the deck at y=0. Centring the geometry would sink the treads.
        gangway=obj.geometry.applyMatrix4(obj.matrixWorld);
      });
      if(gangway===undefined)gangway=false;
    }).catch(e=>{gangway=false;console.warn('Mooring gangway',e);}).finally(()=>{pending=false;});
  }
  function emit(key,g,origin,w,h,d){
    if(!g)return;
    let mesh=batches.get(key);
    if(!mesh){
      mesh=new T.InstancedMesh(g,paint,key==='gangway'?1:128);
      mesh.name='Alongside · '+key;mesh.count=0;mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=true;
      kit.add(mesh);batches.set(key,mesh);
    }
    if(mesh.count>=mesh.instanceMatrix.count)return;
    pose.position.copy(origin);pose.scale.set(w,h,d);pose.updateMatrix();
    mesh.setMatrixAt(mesh.count++,pose.matrix);
  }
  function update(sim,parts){
    const face=displayFace(sim,sim.mooring??sim.berthFace),e=face?.edge;
    kit.visible=e?.raftId!=null&&(!!sim.mooring||face.gap<100);
    if(!kit.visible)return;
    request();
    if(!parts)return;
    for(const mesh of batches.values())mesh.count=0;
    const own=sim.own,L=own.spec.length,span=Math.hypot(e.u-e.x,e.v-e.z);
    const ux=(e.u-e.x)/span,uz=(e.v-e.z)/span;
    const at=(fore,y,out)=>new T.Vector3(ux*fore+e.nx*out,y,uz*fore+e.nz*out);
    kit.position.set(e.x,0,e.z);
    const p=fenderLayout(e,L),size=fixedPads[p.form][0][2];
    // The high-deck ferry narrows forward of the last usable station.
    // A floating pad on the prolongation of the flat side hangs in air.
    const onFlatSide=d=>!e.highReceivingDeck||d<=.89*span;
    for(let i=0;i<p.count;i++){
      const d=(i+.5)*p.spacing;
      if(!onFlatSide(d))continue;
      pose.quaternion.identity();
      emit('AirFender',parts.get('AirFender'),at(d,1.295,size/2),size,1.95,size);
      const from=at(d,2.25,size/2),to=at(d,e.height+.07,-.25),length=from.distanceTo(to);
      pose.quaternion.setFromUnitVectors(axis,direction.subVectors(to,from).normalize());
      emit('BerthWarp',parts.get('BerthWarp'),from.lerp(to,.5),.035,length,.035);
    }
    const count=Math.max(2,Math.round(span/17));
    pose.rotation.set(0,Math.atan2(e.nx,e.nz),0);
    for(let i=0;i<count;i++){
      const d=(i+.5)*span/count;
      if(!onFlatSide(d))continue;
      emit('ShorePost',parts.get('ShorePost'),at(d,e.height,-1),1,.88,1);
    }
    if(gangway&&sim.mooring&&sim.mooring.work?.release==null&&workTime(sim)>=32){
      const y=deckLevel(own.spec)+.14;
      const distance=(own.x-e.x)*ux+(own.z-e.z)*uz;
      const h=own.heading,ferry=own.spec.appearance==='ferry';
      const same=ux*Math.sin(h)-uz*Math.cos(h)>0;
      // The enclosed saloon of the 79 m ferry leaves the after deck open.
      // Rise forward into the clear space between the aft spring and hose.
      // Running aft instead cuts the loaded spring across the treads.
      const aft=e.highReceivingDeck?.17*L:ferry?.437*L:e.hostFerry?Math.min(.22*L,.34*span)*(same?1:-1):0;
      const side=face.side*(own.spec.beam/2-(ferry?.85:.6));
      const a=new T.Vector3(own.x-e.x+Math.cos(h)*side-Math.sin(h)*aft,y,
        own.z-e.z+Math.sin(h)*side+Math.cos(h)*aft);
      const origin=distance+(same?-aft:aft),lead=Math.max(1.8,Math.abs(y-e.height)*1.65);
      const shift=e.highReceivingDeck?(same?lead:-lead):(origin>span/2?-lead:lead);
      const target=ferry&&e.hostFerry&&!same?.96*span:e.hostFerry?.045*span:
        Math.max(span*.05,Math.min(span*.95,origin+shift));
      const b=at(target,e.height+(e.highReceivingDeck?0:.14),-.96),length=b.distanceTo(a);
      direction.subVectors(b,a).normalize();
      const across=new T.Vector3(direction.z,0,-direction.x).normalize();
      const up=direction.clone().cross(across);
      pose.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across,up,direction));
      emit('gangway',gangway,a.lerp(b,.5),1,1,length/4);
    }
    for(const m of batches.values())m.instanceMatrix.needsUpdate=true;
  }
  return {update,get pending(){return pending;},dispose(){
    disposed=true;kit.removeFromParent();
    for(const m of batches.values())m.dispose();
    paint.dispose();if(gangway)gangway.dispose();
  }};
}
