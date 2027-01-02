import {commercialTraffic,requiresOpenWater,offshorePoint} from './coastal-water.js';
import {isLand} from './north-land.js';
import {move,offset,rad,kt} from './north-voyage.js';

function fleet(region){
  const kind=region==='is'?'fishing':region==='fk'?'squid':'trawler';
  return [{id:kind,model:'fishing',length:31,beam:7},{id:'cargo',model:'generalCargo',length:110,beam:17},
    {id:'pleasure',model:'pleasure',length:13,beam:4}];
}
const regular=fleet(),iceland=fleet('is'),falklands=fleet('fk');
// Both rate checks and rendering use the same positions. Ships maintaining a
// fixed formation with the player are distinct from approaching traffic.
export function voyageTraffic(s,track,ice,show,time){
  const ambient=s.region==='is'?iceland:s.region==='fk'?falklands:regular;
  if(!commercialTraffic(s,show,p=>!isLand(p.lon,p.lat),time)&&!s.dock&&(!ice||s.region==='nw'&&ice.conc<3)){
    const guarded=requiresOpenWater(s);
    const nearby=guarded?[{x:0,z:0,radius:Math.hypot(s.ship.length,s.ship.beam)/2}]:null;
    for(const [j,b] of ambient.entries()){
      if(ice&&j!==2)continue;
      // Model opposing traffic in route coordinates. Changing the player's
      // throttle cannot move a contact, even on a multi-day passage.
      const period=12800,startAt=track.stages[s.start].at;
      const distance=s.at-startAt+s.elapsed*(j===1?11:6)*kt+j*3610;
      const along=1350-distance+period*Math.floor((distance+5050)/period);
      if(Math.abs(along)>4800||s.at+along<0||s.at+along>track.length)continue;
      const routePos=track.position(s.at+along);
      const a=routePos.heading*rad,dist=225+j*126;
      const p=move(routePos,dist*Math.cos(a),dist*Math.sin(a));
      const {x,z,d}=offset(s,p);
      if(!(d>s.ship.beam+b.beam)||isLand(p.lon,p.lat))continue;
      if(guarded){
        const radius=Math.hypot(b.length,b.beam)/2;
        if(ice||s.at+along<6000||s.at+along>track.length-6000||!offshorePoint(p)||
          nearby.some(a=>Math.hypot(a.x-x,a.z-z)<a.radius+radius+50))continue;
        nearby.push({x,z,radius});
      }
      show('ambient'+j,b,x,z,routePos.heading+180,time);
    }
  }
}
export function closestTraffic(s,track,ice){
  let distance=Infinity;
  voyageTraffic(s,track,ice,(key,spec,x,z)=>{
    distance=Math.min(distance,Math.hypot(x,z));
  },0);
  for(const g of s.ghosts??[]){
    if(g?.solid&&Number.isFinite(g.lat)&&Number.isFinite(g.lon))distance=Math.min(distance,offset(s,g).d);
  }
  return distance;
}
