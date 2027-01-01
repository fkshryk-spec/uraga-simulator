import {shipHeight} from './ship-height.js';

// Conservative game clearances in metres, not operating limits. Test each
// integration step, before an unsafe position can be passed to the renderer.
function finish(sim){
  if(!sim.ended)sim.ended='air';
  return true;
}
function nearHull(ship,dx,dz,r){
  const {length,beam}=ship.spec;
  if(Math.abs(dx)+Math.abs(dz)>length+beam+3*r)return false;
  const c=Math.cos(ship.heading),s=Math.sin(ship.heading);
  return Math.abs(dx*c+dz*s)<beam/2+r&&Math.abs(dz*c-dx*s)<length/2+r;
}
function obstacle(sim,x,y,z,r){
  if(y>100)return false;
  const {own}=sim,c=Math.cos(own.heading),s=Math.sin(own.heading);
  const east=own.x+x*c-z*s,south=own.z+x*s+z*c;
  if(y<35&&sim.coast?.ground?.({x:east,z:south,heading:0,spec:{length:r*2,beam:r*2}}))return true;
  for(const ship of sim.traffic??[]){
    if(!ship.active||!ship.spec||!nearHull(ship,east-ship.x,south-ship.z,r))continue;
    const height=shipHeight(ship.spec).height??ship.spec.mastHeight??Math.min(55,ship.spec.length*.25);
    if(y<height+3)return true;
  }
  return false;
}
export function rotorDanger(sim,q,limits,anchor){
  if(!['rise','depart','orbit','final','hover','land'].includes(q.phase))return false;
  if(sim.ended)return true;
  if(limits.block==='coast'||limits.range<limits.minRange)return finish(sim);
  // A blocked departure on deck, a safe hold or a go-around is not an incident.
  if((q.phase==='rise'||q.phase==='land')&&q.y<6&&
     (limits.block==='wind'||limits.block==='motion'))return finish(sim);
  if(q.y<0||obstacle(sim,q.x+anchor[0],q.y+anchor[1],q.z+anchor[2],10))return finish(sim);
  return false;
}
export function scoutDanger(sim,q,c,f,block){
  if(!['flight','return','approach','water','taxi'].includes(q.phase))return false;
  if(sim.ended)return true;
  const r=f.span*.5+4;
  if(q.phase==='flight'||q.phase==='return'){
    if(q.y<=2||q.y+Math.min(0,q.vs)*2<=2||q.warning==='stall'&&q.y<25)return finish(sim);
    const spec=sim.own.spec;
    const departure=q.seconds<3&&q.phase==='flight'&&q.vs>=0&&q.z<-.3*c.length;
    if(!departure&&Math.abs(q.x)<spec.beam/2+r&&Math.abs(q.z)<spec.length/2+r&&
       q.y<(shipHeight(spec).height??spec.mastHeight??c.deck+24)+3)return finish(sim);
  }else if(q.phase==='approach'&&block&&q.y-(f.float?0:c.deck)<6){
    return finish(sim);
  }
  if(obstacle(sim,q.x,q.y,q.z,r))return finish(sim);
  return false;
}
