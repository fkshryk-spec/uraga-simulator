import {centre,entrance,routes} from './zones.js';
import {project} from './coordinates.js';
import {westernLanes} from './traffic-west.js';
import {foreignFleet} from './overseas.js';
import ships from '../data/ships.json' with {type:'json'};
import {simulatedCoaster} from './coastal-fleet.js';

// An independent exercise, generated from route geometry and spacings in metres.
// No ship identities, recorded fixes, or timestamps are inputs to this module.
const models=[
  ['cargo',167,26,11.8],['tanker',120,21,11.2],['cargo',93,15,11],
  ['cargo',215,32,11.7],['tanker',182,32,11.4],['cargo',147,25,11.5]
];
// Reuse one of the smaller scheduled cargo slots on each lane. The
// westbound outer approach retains the original coastal grab unloader.
function scheduledHull(n,phase=0){
  const slot=(n+phase)%models.length;
  const [model,length,beam,knots]=models[slot];
  const spec=slot===2&&phase!==5?simulatedCoaster(ships,Math.floor(n/models.length)+Math.min(phase,3)):{model,length,beam};
  return {spec,knots};
}
const ports={
  N:['yokohama','chiba','tokyo','yokosuka','kawasaki'],
  E:['tokyo','negishi','chiba','kawasaki','yokohama'],
  M:['chiba','tokyo','kawasaki','goi'],S:['ocean'],W:['ocean']
};
export function exerciseFleet(){
  const fleet=[];
  function lane(points,code,spacing,start,offset,phase){
    let next=start,n=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      const course=(Math.atan2(dx,-dz)*180/Math.PI+360)%360;
      while(next<len){
        // Keep a clear reach at bends and leave room at route junctions.
        if(next>230 && len-next>320){
          const {spec,knots}=scheduledHull(n,phase);
          const side=offset+((n*47+phase*29)%91)-45;
          const pos={x:a.x+(dx*next-dz*side)/len,z:a.z+(dz*next+dx*side)/len};
          const id=code+String(n+1).padStart(2,'0');
          fleet.push({id:'sim-'+id,name:'SIM '+id,spec,pos,course,knots,
            exercisePort:ports[code][n%ports[code].length]});
          n++;
        }
        next+=spacing;
      }
      next-=len;
    }
  }
  lane(centre,'N',1820,2140,325,0);
  lane([...centre].reverse(),'S',1770,1240,322,2);
  lane(routes.find(r=>r.id==='nakanose').axis,'M',2190,1800,85,1);
  lane(entrance,'E',2370,1350,870,4);
  lane([...entrance].reverse(),'W',2310,1780,850,5);
  return fleet;
}
// Western departures have no Tokyo exercise fleet. Place fictional ships
// along local directed lanes, clear of the scheduled ferries and shoreline.
export function westernFleet(sim,scheduled){
  if(sim.west.route?.chart)return foreignFleet(sim);
  const fleet=[],occupied=[sim.own,...scheduled];
  const lanes=westernLanes(sim.epoch+sim.time*1000,sim.west.flow,sim.time);
  for(const lane of lanes){
    const line=lane.points.map(p=>project(...p));
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      const heading=Math.atan2(dx,-dz),course=(heading*180/Math.PI+360)%360;
      for(let d=Math.min(len/2,1450);d<len-300;d+=3200){
        const x=a.x+dx*d/len,z=a.z+dz*d/len;
        if(Math.hypot(x-sim.own.x,z-sim.own.z)>25000||
           occupied.some(t=>Math.hypot(t.x-x,t.z-z)<1100))continue;
        const {spec,knots}=scheduledHull(fleet.length);
        const pos={x,z};
        if(sim.coast.outside(pos)||sim.coast.ground({x,z,heading,spec}))continue;
        const id='W'+String(fleet.length+1).padStart(3,'0');
        fleet.push({id:'sim-'+id,name:'SIM '+id,spec,pos,course,knots});
        occupied.push(pos);
      }
    }
  }
  // A long transit can outlast every ship in the initial 25 km window.
  // Stage two through sailings on the incoming Iyo leg at departure only.
  // They follow the same calendar, route checks and motion as local traffic.
  const feeder=lanes.find(l=>l.id==='sue-matsue');
  if(feeder){
    const line=feeder.points.map(p=>project(...p)),end=line.at(-1);
    const distance=Math.hypot(end.x-sim.own.x,end.z-sim.own.z);
    if(distance>25000&&distance<50000){
      for(const j of [2,1]){
        const a=line.at(-j-1),b=line.at(-j),f=j===2?.72:.16;
        const x=a.x+f*(b.x-a.x),z=a.z+f*(b.z-a.z),heading=Math.atan2(b.x-a.x,a.z-b.z);
        const pos={x,z},spec={model:'cargo',length:93,beam:15};
        if(Math.hypot(x-sim.own.x,z-sim.own.z)<25000||occupied.some(t=>Math.hypot(t.x-x,t.z-z)<1100)||
           sim.coast.outside(pos)||sim.coast.ground({...pos,spec,heading}))continue;
        const id='W'+String(fleet.length+1).padStart(3,'0');
        fleet.push({id:'sim-'+id,name:'SIM '+id,spec,pos,course:(heading*180/Math.PI+360)%360,knots:11.5,exercisePort:'imabari'});
        occupied.push(pos);
      }
    }
  }
  return fleet;
}
export default {features:[],exerciseFleet};
