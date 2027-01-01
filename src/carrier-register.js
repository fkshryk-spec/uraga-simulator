import ships from '../data/ships.json' with {type:'json'};

// The period belongs to the model and is not the simulation clock.
export const carrierKeys=Object.keys(ships).filter(id=>ships[id].carrierPeriod);
const ids=new Set(carrierKeys);
export const isHistoricCarrier=id=>ids.has(id);

// Include the mixed historical group without treating its cruisers or destroyers as aircraft carriers.
export const periodKeys=Object.keys(ships).filter(id=>isHistoricCarrier(id)||ships[id].periodExtra);
const periodIds=new Set(periodKeys);
export const isPeriodVessel=id=>periodIds.has(id);
