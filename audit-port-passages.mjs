// Integration check for the free-sailing port packs. The pilot operates rudder
// commands only. No position resets, disabled collisions or generated AIS files.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {startWest} from './src/western.js';
import {portNames,portAreas} from './src/ports.js';
import ships from './data/ships.json' with {type:'json'};
import {commandHelm} from './src/orders.js';
import {fallbackTraffic} from './src/feeds.js';
import {tick} from './src/simulation.js';
import {atGoal} from './src/passage.js';

const rad=Math.PI/180;
function pilot(points){
  const arc=[0];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    arc.push(arc[i-1]+Math.hypot(a.x-b.x,a.z-b.z));
  }
  let index=0;
  return (boat,current)=>{
    let best=Infinity,target;
    for(let j=index;j<Math.min(points.length-1,index+4);j++){
      const a=points[j],b=points[j+1],len=arc[j+1]-arc[j];
      const dx=b.x-a.x,dz=b.z-a.z;
      const u=Math.min(1,Math.max(0,((boat.x-a.x)*dx+(boat.z-a.z)*dz)/(len*len)));
      const d=Math.hypot(a.x+u*dx-boat.x,a.z+u*dz-boat.z);
      if(d<best){best=d;target=arc[j]+u*len+205;index=j;}
    }
    let i=index;
    while(i<points.length-2&&target>arc[i+1])i++;
    const a=points[i],b=points[i+1],v=(target-arc[i])/(arc[i+1]-arc[i]);
    let aim=Math.atan2(a.x+v*(b.x-a.x)-boat.x,boat.z-a.z-v*(b.z-a.z));
    if(current){
      const side=current.vx*Math.cos(aim)+current.vz*Math.sin(aim);
      aim-=Math.asin(Math.min(.82,Math.max(-.82,side/boat.speed)));
    }
    const d=aim-boat.heading;
    const err=(Math.atan2(Math.sin(d),Math.cos(d))-8*boat.yawRate)/rad-.08*boat.actualRudder;
    const helm=Math.abs(err)<.52?0:5*Math.sign(err)*Math.min(6,1+Math.floor(Math.abs(err)/3));
    if(helm!==boat.helm)commandHelm(boat,helm);
  };
}
export function navigate(id,part,observe,ship='container'){
  const sim=startWest(ships,id,ship,'archive',part);
  fallbackTraffic(sim,[]);
  const {path}=sim.west,b=sim.own,finish=path.at(-1),steer=pilot(path);
  assert.equal(b.spec.length,ship==='container'?200:ships[ship].length);
  assert.ok(sim.freeSailing&&sim.traffic.length>0);
  const length=path.slice(1).reduce((metres,p,i)=>metres+Math.hypot(p.x-path[i].x,p.z-path[i].z),0);
  // Size the timeout for extended approaches. The speed command is unchanged.
  const deadline=Math.max(10500,2*length/b.speed);
  observe?.(sim);
  let distance=Infinity;
  while(!sim.ended&&sim.time<deadline&&distance>160){
    steer(b,sim.current);
    for(let i=0;i<20&&!sim.ended;i++)tick(sim,.1);
    distance=Math.hypot(b.x-finish.x,b.z-finish.z);
    observe?.(sim);
  }
  assert.ok(!sim.ended&&!sim.west.arrived&&!atGoal(sim)&&distance<=160,
    [id,part,sim.ended,distance].join(' / '));
  return {seconds:Math.round(sim.time),distance:+distance.toFixed(2)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const ids=process.argv.slice(2);
  for(const id of ids.length?ids:portNames.filter(id=>portAreas[id].commercial)){
    const inbound=navigate(id,0),outbound=navigate(id,2);
    console.log(JSON.stringify({id,inbound,outbound}));
  }
}
