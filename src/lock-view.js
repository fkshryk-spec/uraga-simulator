import {controlHouse,lockBanks} from './lock-banks.js';
import * as T from 'three';

import {canalProfile,chamberLevel,lockLevel,pointOfGate,hinge,mitre} from './canal-profile.js';

// The whole flight stays in one shore-fixed reference frame. Each chamber
// has a separate surface, including its neighbours while the ship is in it.
function sheet(geometry,name,material){
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;mesh.rotation.x=-Math.PI/2;
  mesh.userData.canalPool=true;
  return mesh;
}
function poolPaint(sea){
  if(!sea?.material?.isShaderMaterial)return new T.MeshPhongMaterial({color:0x376f78});
  const base=sea.material;
  const mat=new T.ShaderMaterial({uniforms:base.uniforms,defines:{...base.defines,CANAL_POOL:1},
    vertexShader:base.vertexShader,fragmentShader:base.fragmentShader});
  mat.name='Canal surface';
  return mat;
}
export function gateAngle(v,j,i,length){
  const s=v.lock,l=v.locks[j],last=l.steps,sign=Math.sign(l.from-l.to);
  let open=+(i===0&&v.nextLock===j||j<v.nextLock&&i===last);
  if(s?.index===j){
    const p=s.progress;
    // Both gates must be shut throughout filling and emptying. Wait
    // for the stern at entry and clear the bow before leaving the sill.
    const space=l.totalLength/(last*2);
    const fit=Math.max(0,space-length/2-1);
    const exit=space+(s.step===last-1?length/2+24:0);
    const entry=s.step===0?space-l.totalLength/2-s.along:space;
    const close=Math.min(.108,.4*Math.sqrt(fit/(3*entry)));
    const release=Math.min(.071,.2*Math.sqrt(fit/(3*exit)));
    open=i===s.step?(.4-p)/Math.max(.001,close):i===s.step+1?(p-.8)/Math.max(.001,release):0;
  }
  return sign*T.MathUtils.lerp(mitre,Math.PI/2,T.MathUtils.smoothstep(open,0,1));
}
export function lockView(parent,sim,frame,sea){
  const v=sim.west;
  if(!v.locks)return;
  const material=poolPaint(sea),profile=canalProfile(v.locks);
  for(const {shape:ring,y,name} of profile.lakes){
    const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)));
    const water=sheet(new T.ShapeGeometry(shape),name,material);
    water.position.y=y;
    parent.add(water);
  }
  const flights=v.locks.map(l=>{
    const root=new T.Group(),leaves=[],pools=[];
    root.name=l.en+' · fixed masonry';
    parent.add(root);
    root.position.set(l.x,0,l.z);
    root.rotation.y=-l.heading*Math.PI/180;
    const spacing=l.totalLength/l.steps,w=l.width/2;
    const level=n=>lockLevel(l,n);
    const width=hinge(l),end=spacing/2,tip=pointOfGate(l,0);
    for(let i=0;i<l.steps;i++){
      const footprint=[[-width,-end],[0,-end+tip],[width,-end],[width,end],[0,end+tip],[-width,end]];
      const shape=new T.Shape(footprint.map(([x,y])=>new T.Vector2(x,y)));
      const water=sheet(new T.ShapeGeometry(shape),l.en+' water '+(i+1),material);
      water.position.set(0,level(i),(l.steps/2-i-.5)*spacing);
      root.add(water);pools.push(water);
    }
    const top=i=>Math.max(level(i),level(i+1))+3;
    const wall=frame({x:0,z:0,name:l.en},90,beam=>{
      for(let i=0;i<l.steps;i++){
        const y=top(i),a=(l.steps/2-i)*spacing,b=a-spacing,base=-12;
        for(const sign of [-1,1]){
          const x=sign*(w+7);
          beam([x,base,(a+b)/2],[x,y,(a+b)/2],14,spacing,0xaca998);
          for(const lane of [3.1,4.4]){
            const rail=sign*(w+lane);
            beam([rail,y+.49,a],[rail,y+.49,b],.23,.22,0x535555);
          }
          beam([x,y+.18,a],[x,y+.18,b],12,.5,0xb8b39d);
          beam([sign*(w+.6),y+.55,a],[sign*(w+.6),y+.55,b],.85,.5,0xffc247);
          for(let k=0;k<10;k++){
            const z=a-(k+.5)*spacing/10;
            beam([sign*(w+1.9),y,z],[sign*(w+1.9),y+1.6,z],1.8,1.8,0x40464b);
            if(k%2)continue;
            beam([x,y,z],[x,y+7,z],.32,.32,0x4a5961);
            beam([x,y+7,z],[x,y+7.7,z],.88,.88,0xffedbd);
            beam([sign*(w-.05),base,z],[sign*(w-.05),y,z],.16,1.6,0x1e424a);
            for(let n=1;n<=14;n++)
              beam([sign*(w-.2),y-n,z-.7],[sign*(w-.2),y-n,z+(n%5===0?.7:.02)],.19,.2,0xfffeea);
          }
          if(sign===1&&i===(l.to>l.from?l.steps-1:0))controlHouse(beam,w,y,a-.52*spacing);
        }
      }
    });
    root.add(wall,lockBanks(l));
    for(let i=0;i<=l.steps;i++)for(const sign of [-1,1]){
      const y=Math.max(level(Math.max(i-1,0)),level(Math.min(i+1,l.steps)))+2.3;
      const depth=Math.min(level(Math.max(i-1,0)),level(Math.min(i+1,l.steps)))-5;
      const leaf=frame({x:0,z:0,name:'Mitre gate'},90,beam=>{
        const x=-sign*width*.5/Math.cos(mitre);
        beam([x,depth,0],[x,y,0],2*Math.abs(x),1.4,0x82483a);
        beam([0,y,0],[x*2,y,0],.4,1.6,0x57554b);
        beam([0,y+1.3,0],[x*2,y+1.3,0],.15,.15,0xe9bc64);
        for(let k=0;k<8;k++)beam([2*x*k/7,y,0],[2*x*k/7,y+1.34,0],.10,.10,0xe7b256);
        for(let k=1;k<7;k++)beam([x*k/3,depth,0],[x*k/3,y,0],.24,1.58,0x583a30);
      });
      leaf.position.set(width*sign,0,(l.steps/2-i)*spacing);
      root.add(leaf);leaves.push({leaf,i,sign});
    }
    return {root,leaves,pools};
  });
  const buoys=frame({x:0,z:0,name:'Gatún · simulated channel marks'},90,beam=>{
    let next=210;
    for(let i=v.locks[0].exitIndex+1;i<v.locks[1].exitIndex-2;i++){
      const a=v.path[i-1],b=v.path[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      for(;next<len;next+=780)for(const side of [-1,1]){
        const x=a.x+(dx*next-dz*side*85)/len,z=a.z+(dz*next+dx*side*85)/len;
        if(sim.coast.inland(x,z))continue;
        const c=side>0?0xff523c:0x34d59d;
        beam([x,-1,z],[x,1.5,z],4.2,4.2,c);
        beam([x,1.5,z],[x,6,z],1.2,1.2,c);
        beam([x,6,z],[x,7,z],2.6,2.6,c);
        beam([x,7,z],[x,7.9,z],.82,.82,0xffffd1);
      }
      next-=len;
    }
  });
  buoys.position.y=v.locks[0].to;
  parent.add(buoys);
  const update=(v,own)=>{
    for(const [j,{root,leaves,pools}] of flights.entries()){
      root.visible=Math.hypot(root.position.x-own.x,root.position.z-own.z)<5500;
      if(!root.visible)continue;
      for(const [i,water] of pools.entries()){
        water.position.y=chamberLevel(v,j,i);
        // At sea level the ocean already covers this chamber exactly.
        water.visible=water.position.y>0;
      }
      for(const {leaf,i,sign} of leaves)leaf.rotation.y=sign*gateAngle(v,j,i,own.spec.length);
    }
  };
  update.material=material;
  return update;
}
