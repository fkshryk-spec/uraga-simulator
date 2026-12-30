import {KNOT} from './units.js';

// Local ice front, normal to the straight Syowa approach. Track stations refer
// to the ship's centre at bow contact, exactly as in the automatic passage.
export function iceControlAvailable(s){
  return !!s.leg&&!s.moored&&(!!s.manualRam||
    (s.ramCount<s.ramTotal&&s.iceStart+s.ramCount*s.increment-s.at<=1200));
}
export function manualIce(sim){
  const {syowa:s,west:v}=sim,starts=v.route.chart.starts;
  const i=starts[3]-starts[1],a=v.path[i],b=v.path[i+1];
  const chart=Math.hypot(b.x-a.x,b.z-a.z);
  const edge=s.iceStart+s.ramCount*s.increment;
  // An automatic retreat/run-up can be taken over without moving the ship.
  const gap=Math.max(0,edge-s.at);
  return {origin:s.m[i],x:a.x,z:a.z,fx:(b.x-a.x)/chart,fz:(b.z-a.z)/chart,
    scale:(s.m[i+1]-s.m[i])/chart,edge:Math.max(edge,s.at),
    end:Math.max(edge,s.at)+(s.ramTotal-s.ramCount)*s.increment,
    gap,run:gap,bite:null,result:'',last:0,impact:0};
}

// Estimated game mechanics, not a full-scale ice trial. Approximate immersed
// volume, normal kinetic energy less a breakout threshold, and work per metre
// of ice. Used for both 200–300 m automatic runs and unrestricted manual
// approaches. No minimum telegraph order or timer.
export function iceAdvance(spec,thickness,run,speed){
  const mass=spec.length*spec.beam*spec.draft*.58*1025;
  const ice=thickness/1.82;
  const energy=.5*mass*Math.max(0,speed**2-(3.2*KNOT*ice)**2);
  return Math.min(80,energy/(7.2e6*ice**2)*Math.min(1,run/120));
}
export function inRunway(sim){
  const {syowa:s,own:b}=sim,m=s.manualRam;
  return !!m&&s.ramCount<s.ramTotal&&m.gap<650&&
    Math.abs((b.x-m.x)*m.fz-(b.z-m.z)*m.fx)<25&&
    Math.sin(b.heading)*m.fx-Math.cos(b.heading)*m.fz>.9;
}

// Apply contact after normal helm, motor lag and inertia, before SOG/tracks.
// Correct only travel into the ice. A failed approach can back off immediately.
export function iceContact(sim){
  const {syowa:s,own:b}=sim,m=s.manualRam;
  if(!m||s.ramCount>=s.ramTotal)return;
  const station=m.origin+((b.x-m.x)*m.fx+(b.z-m.z)*m.fz)*m.scale;
  const gap=m.edge-station;
  if(!m.bite&&gap>1e-6){
    m.gap=gap;m.run=Math.max(m.run,gap);
    s.ramState=gap>1200?'':b.speed<-.01?'back':b.speed>.01?'charge':'';
    s.ramProgress=0;
    if(gap>1)m.result='';
    return;
  }
  if(!m.bite){
    const normal=Math.sin(b.heading)*m.fx-Math.cos(b.heading)*m.fz;
    const speed=Math.max(0,b.speed)*Math.max(0,normal);
    const reach=Math.min(m.end-m.edge,iceAdvance(b.spec,s.peak,m.run,speed));
    if(m.run>.1){
      m.impact=speed/KNOT;m.lastRun=m.run;m.last=0;
    }
    if(normal>.9&&reach>=Math.min(1,m.end-m.edge)){
      m.bite={reach,brake:speed*speed/(2*reach),normal};
    }else{
      b.x+=gap*m.fx/m.scale;b.z+=gap*m.fz/m.scale;
      if(b.speed*normal>0)b.speed=0;
      if(m.run>.1||b.throttle>0&&m.result!=='broken')m.result=normal>.9?'short':'angle';
      m.gap=m.run=s.ramProgress=0;s.ramState='';
      return;
    }
  }
  const hit=m.bite;
  // The ice absorbs the remaining energy over the penetration distance.
  // Keep steering and the ability to reverse while the bow is climbing.
  const travelled=Math.max(0,Math.min(hit.reach,-gap));
  const remaining=hit.reach-travelled;
  const limit=Math.sqrt(2*hit.brake*remaining)/hit.normal;
  b.speed=Math.min(b.speed,limit);
  m.gap=0;s.ramState='crush';s.ramProgress=travelled/hit.reach;
  if(remaining>1e-5&&b.speed>0)return;
  if(gap< -hit.reach){
    const over=(-gap-hit.reach)/m.scale;
    b.x-=over*m.fx;b.z-=over*m.fz;
  }
  m.last=travelled;m.edge+=travelled;m.run=0;m.bite=null;
  m.result=travelled>0?'broken':'short';
  if(travelled>0){
    s.ramCount++;
    // The field has a fixed length. A short bite leaves more ice for later
    // runs, even when the player switches back to the automatic pilot.
    s.ramTotal=s.ramCount+Math.ceil(Math.max(0,m.end-m.edge-1e-5)/s.increment);
    s.iceStart=m.edge-s.ramCount*s.increment;
    s.recorded=false;
  }
  s.ramState='';s.ramProgress=0;
}
