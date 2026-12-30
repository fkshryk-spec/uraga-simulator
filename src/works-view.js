import {worksSites} from './harbour-works.js';

// Only the opt-in harbour exercise owns a silt curtain, markers and guard
// boats. The perimeter is scenery and must not become an extra AIS contact.
export function drawWorks(scene,makeBoat){
  let areas;
  return (sim,fleet)=>{
    const visible=sim.trafficScene==='works'&&sim.mode==='chiba'&&!!sim.west?.route.chibaQuay&&!sim.cover;
    if(!areas&&!visible)return false;
    if(!areas)areas=worksSites.map(p=>{
      const body=makeBoat('worksCurtain',140,132);
      body.position.set(p.x,0,p.z);
      scene.add(body);
      return body;
    });
    let loading=false;
    for(const a of areas){
      a.visible=visible&&Math.hypot(sim.own.x-a.position.x,sim.own.z-a.position.z)<3200;
      if(a.visible&&fleet?.apply(a))loading=true;
    }
    return loading;
  };
}

// Lightweight representation while streaming and in CPU rendering mode.
export function simpleCurtain({tube}){
  const yellow=0xf6b733;
  for(const s of [-1,1]){
    tube(yellow,[s*62,.17,-66],[s*62,.17,66],.37,5);
    tube(yellow,[s*62,.17,-66],[0,.17,-66],.37,5);
    tube(yellow,[s*62,.17,66],[s*14,.17,66],.37,5);
    for(const z of [-70,70]){
      const x=66*s;
      tube(yellow,[x,-.3,z],[x,.4,z],1.2,8);
      tube(yellow,[x,.4,z],[x,3.31,z],.48,6);
      for(const q of [-1,1])tube(yellow,[x+q*.79,4.89,z],[x-q*.79,3.39,z],.159,5);
    }
  }
}
