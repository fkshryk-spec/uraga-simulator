import ships from '../data/ships.json' with {type:'json'};

// The period belongs to the model and is not the simulation clock.
export const carrierKeys=Object.keys(ships).filter(id=>ships[id].carrierPeriod);
const ids=new Set(carrierKeys);
export const isHistoricCarrier=id=>ids.has(id);
