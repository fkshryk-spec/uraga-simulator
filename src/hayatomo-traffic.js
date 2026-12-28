import {inHayatomo,inHayatomoFairway,hayatoPosition} from './hayatomo-reach.js';
import {WATCH_RANGE} from './giveway.js';
import {kanmonRoute} from './pilotage.js';

// Use the game's existing contact horizon, not a statutory warning distance.
// Compare velocities over ground in m/s, including tide for the player and
// timetable / collision-avoidance slowdowns for other traffic.
export function checkHayatomo(sim,vx,vz){
  if(!sim.west||!kanmonRoute(sim.mode))return;
  sim.west.overtakeWarning=false;
  const contacts=[];
  function add(boat,x,z,player){
    if(!inHayatomoFairway(boat))return;
    const {along,bearing}=hayatoPosition(boat);
    const angle=bearing*Math.PI/180;
    const forward=x*Math.sin(angle)-z*Math.cos(angle);
    const speed=Math.hypot(x,z);
    // Classify traffic by the dominant component along the local leg.
    // A ferry cutting across the fairway is not a same-direction leader.
    if(!(Math.abs(forward)>Math.abs(x*Math.cos(angle)+z*Math.sin(angle))))return;
    const factor=player?1:boat.giveWayFactor??1;
    contacts.push({boat,player,along,dir:Math.sign(forward),inside:inHayatomo(boat),
      x:x*factor,z:z*factor,speed:speed*factor,advance:Math.abs(forward)*factor});
  }
  add(sim.own,vx,vz,true);
  for(const t of sim.traffic){
    if(t.active&&!t.routeHeld&&!(t.wait>0)&&t.speed>0)add(t,t.dx,t.dz,false);
  }
  // Leaders first in each direction. A new limit is visible to every
  // subsequent follower in the same step, independent of AIS array order.
  contacts.sort((a,b)=>a.dir-b.dir||a.dir*(b.along-a.along));
  for(let i=0;i<contacts.length;i++){
    const a=contacts[i];
    if(!a.inside||!a.speed)continue;
    for(let j=i-1;j>=0;j--){
      const b=contacts[j];
      if(b.dir!==a.dir)break;
      if(b.along===a.along)continue;
      const dx=b.boat.x-a.boat.x,dz=b.boat.z-a.boat.z;
      if(dx*dx+dz*dz>WATCH_RANGE**2||dx*a.x+dz*a.z<=0)continue;
      if(a.player){
        if(a.speed>b.speed+1e-7 && dx*(a.x-b.x)+dz*(a.z-b.z)>0){
          sim.west.overtakeWarning=true;
          break;
        }
      }else{
        // Respect any stricter collision-avoidance limit. Normal acceleration
        // resumes via planTraffic once clear. Never change the player's helm.
        const scale=Math.min(1,b.speed/a.speed,b.advance/a.advance);
        if(scale>=1)continue;
        const t=a.boat;
        t.giveWayFactor=(t.giveWayFactor??1)*scale;
        t.giveWayRule='hayatomo';
        t.giveWayTo=b.player?'自船':b.boat.name||String(b.boat.id);
        t.closestApproach=null;
        a.x*=scale;a.z*=scale;a.advance*=scale;a.speed*=scale;
        if(scale===0)break;
      }
    }
  }
}
