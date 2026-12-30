import {project} from './coordinates.js';
import {iseTrack} from './ise-ferry.js';

// Distance upstream of the encounter, measured along the existing chart
// lane. Every contact subsequently uses the regular voyage planner.
function upstream(points,cross,distance){
  let start,nearest=Infinity;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
    const f=Math.min(1,Math.max(0,((cross.x-a.x)*dx+(cross.z-a.z)*dz)/(dx*dx+dz*dz)));
    const d=Math.hypot(a.x+dx*f-cross.x,a.z+dz*f-cross.z);
    if(d<nearest){nearest=d;start={i,s:Math.hypot(dx,dz)*f};}
  }
  for(let i=start.i;i>0;i--){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);
    const len=i===start.i?start.s:L;
    if(distance<=len){
      const t=(len-distance)/L;
      return {pos:{x:a.x+dx*t,z:a.z+dz*t},course:(Math.atan2(dx,-dz)*180/Math.PI+360)%360};
    }
    distance-=len;
  }
}

// Deliberately stagger the two lanes. No AIS records or updates to real traffic.
export function iseTraffic(sim){
  const {chart,iseFerry}=sim.west.route,fleet=[],cross=project(136.994,34.5665);
  const reverse=iseFerry%2===0;
  for(const [i,line] of [chart.route,chart.opposite].entries()){
    const points=line.map(p=>project(...p));
    const distances=(i===0)===reverse?[1120,5750,10400,15100,19800]:[2650,8050,12600,17350,22300];
    for(const [j,d] of distances.entries()){
      const at=upstream(points,cross,d);
      if(!at)continue;
      const spec=sim.ships[j%2?'pctc':'container'];
      const {pos,course}=at;
      if(sim.coast.outside(pos)||sim.coast.ground({...pos,spec,heading:course*Math.PI/180}))continue;
      const id='sim-ise-'+i+'-'+j;
      fleet.push({id,name:'SIM '+(i?'SE':'NW')+' '+(j+1),spec,...at,exercisePort:'irago-exit-'+i,knots:11.5});
    }
  }
  return fleet;
}

export const ferryLane='ise-ferry-east';
export function ferryTraffic(sim,fleet){
  if(!sim.ships.ferry73)return;
  const points=iseTrack(183).map(p=>project(...p)),at=upstream(points,project(136.994,34.5665),3600);
  if(!at||fleet.some(f=>Math.hypot(f.pos.x-at.pos.x,f.pos.z-at.pos.z)<1100))return;
  fleet.push({...at,id:'sim-'+ferryLane,name:'SIM Ferry',spec:sim.ships.ferry73,exercisePort:ferryLane,knots:10});
}
