import stops from '../data/embassy-stops.json' with {type:'json'};
import {getCourse} from './embassy-route.js';
import {embassyRig,stepEmbassy} from './embassy-sail.js';
const end=k=>stops[k].slice(1,3);
export function begin(leg,id=leg.ship){
  const [lat,lon]=end(leg.from);
  const heading=getCourse(lat,lon,...(leg.via[0]||end(leg.to))).bearing;
  return {lat,lon,rig:embassyRig(id,heading),index:0,seconds:0,done:false};
}
export function remaining(a,leg){
  let total=0,prev=[a.lat,a.lon];
  for(const point of [...leg.via.slice(a.index),end(leg.to)]){
    total+=getCourse(...prev,...point).distance;prev=point;
  }
  return total;
}
export function advance(a,leg,dt,input={}){
  const origin=end(leg.from),dest=end(leg.to);
  if(leg.rail&&dt>0){
    [a.lat,a.lon]=dest;
    a.done=true;
  }
  let left=a.done||leg.rail?0:Math.max(0,dt),out;
  do{
    const point=leg.via[a.index]||dest;
    const {bearing,distance}=getCourse(a.lat,a.lon,...point);
    if(distance<(point===dest?80:150)&&!a.done){
      if(point===dest){a.done=true;left=0}
      else{a.index++;continue}
    }
    // These radii are gameplay estimates. A close waypoint or coastal
    // approach should not initiate a broad upwind tack across a headland.
    // The Cape is an offshore pass, not a port or a call.
    const shore=Math.min(leg.to==='cape'?Infinity:getCourse(a.lat,a.lon,...dest).distance,
      leg.from==='cape'?Infinity:getCourse(a.lat,a.lon,...origin).distance);
    const port=shore<1000,confined=shore<20000||distance<2500;
    const target=input.auto===false?input.target??a.rig.heading:bearing;
    // A long great-circle leg changes course continuously. Test the
    // cross-track displacement against that leg, rather than a fixed
    // tangent at the start of a multi-day tack.
    let crossTrack;
    if(!confined&&input.auto!==false&&['mix','sail'].includes(input.mode??a.rig.requested)){
      const start=leg.via[a.index-1]??origin;
      const direct=getCourse(...start,...point),pos=getCourse(...start,a.lat,a.lon);
      const offset=Math.sin(pos.distance/6371008.8)*Math.sin((pos.bearing-direct.bearing)*Math.PI/180);
      crossTrack=6371008.8*Math.asin(Math.max(-1,Math.min(1,offset)));
    }
    const t=Math.min(left,60,Math.max(1,distance/10));
    const previous=input.boundary&&t?{...a.rig}:null;
    out=stepEmbassy(a.rig,t,{...input,target,port,confined,crossTrack,mode:a.rig.id==='kobune'?'steam':input.mode});
    const lat=a.lat+out.north/111195;
    const lon=((a.lon+out.east/(111195*Math.cos(lat*Math.PI/180))+540)%360)-180;
    if(previous&&(Math.abs(lat)>85||input.boundary(a.lat,a.lon,lat,lon))){
      a.rig=previous;
      return {...advance(a,leg,0,input),blocked:true};
    }
    if(t){a.lat=lat;a.lon=lon}
    a.seconds+=t;
    left-=t;
  }while(left>1e-7||!out);
  return out;
}
