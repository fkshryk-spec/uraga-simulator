import ships from '../data/ships.json' with {type:'json'};

// Same eligibility for the departure map, saved scenarios and legacy selectors.
export const patrolIds=Object.keys(ships).filter(key=>ships[key].patrol);
export const guardHulls=patrolIds.map(key=>ships[key]).filter(s=>s.guardType);
