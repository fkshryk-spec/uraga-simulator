import ships from '../data/ships.json' with {type:'json'};

// Same eligibility for the departure map, saved scenarios and legacy selectors.
export const patrolIds=Object.keys(ships).filter(key=>ships[key].patrol&&ships[key].model==='servicePatrol');
// Ocean voyages use a different speed field and a regional catalogue. Reuse
// the same appearance IDs so that changing charts never turns a patrol into cargo.
export const seaPatrols=patrolIds.map(id=>{
  const {name,length,beam,draft,maxKnots,appearance,guardType}=ships[id];
  const en=(guardType?guardType+' · ':'')+(name.startsWith('巡視艇')?'Patrol boat':'Patrol vessel');
  return {id,name,en,length,beam,draft,speed:maxKnots,model:'servicePatrol',appearance,patrol:true};
});
export const approachPatrol=spec=>!!spec?.patrol&&spec.length<=80&&spec.draft<5;
export const guardHulls=patrolIds.map(key=>ships[key]).filter(s=>s.guardType);
