import {METRES_PER_NM} from './units.js';
import {predictCPA} from './cpa.js';
import {dist} from './simulation.js';

// Display settings only. These distances do not affect vessel movement or warnings.
export const NEAR_METRES=METRES_PER_NM;
export const CPA_METRES=500;

// Explicit picks survive closing the details dialog, not a new departure.
const picks=new WeakMap();
export const selectedContact=sim=>picks.get(sim);
export function selectContact(sim,id){
  if(id==null)picks.delete(sim);
  else picks.set(sim,String(id));
}

export function trackContacts(sim,ships){
  const selected=selectedContact(sim),list=[];
  for(const ship of ships){
    if(ship.active===false||ship.spec?.coastKey)continue;
    if(selected!==undefined&&String(ship.id)===selected){
      list.unshift(ship); // give a user request the first available AIS slot
    }else if(!ship.reference){
      const cpa=predictCPA(sim,ship,reportFor(sim,ship));
      if(cpa.state==='closing'&&cpa.distance<=CPA_METRES)list.push(ship);
    }
  }
  return list;
}

// A snapshot stays fixed during the voyage. Avoid searching it for every ship
// at every frame when evaluating the CPA exception.
const reportIndex=new WeakMap();
export function reportFor(sim,ship){
  const rows=sim.feed?.snapshot?.features;
  if(!ship.observed||!rows)return;
  if(!reportIndex.has(rows))reportIndex.set(rows,new Map(rows.map(r=>[String(r.id),r.properties])));
  return reportIndex.get(rows).get(String(ship.id));
}

export function labelContacts(sim,ships,mode='near'){
  const list=[];
  if(mode==='off')return list;
  const pick=selectedContact(sim);
  for(const ship of ships){
    const metres=dist(sim.own,ship);
    const pinned=pick!==undefined&&pick===String(ship.id);
    let prediction;
    if(!pinned&&mode!=='all'&&metres>NEAR_METRES){
      if(ship.reference)continue;
      prediction=predictCPA(sim,ship,reportFor(sim,ship));
      if(prediction.state!=='closing'||prediction.distance>CPA_METRES)continue;
    }
    list.push({ship,metres,prediction,pinned});
  }
  return list.sort((a,b)=>Number(b.pinned)-Number(a.pinned)||a.metres-b.metres);
}

// Anchors arrive nearest first. Leave the name attached to its vessel instead
// of displacing other labels into new rows or an overflow panel.
export function reserveLabel(rects,x,y,detail){
  const dh=detail?25:12;
  if(rects.some(r=>Math.abs(x-r.x)<214&&Math.abs(y-r.y)<dh+r.dh+4))return false;
  rects.push({x,y,dh});
  return true;
}
