// Viewed from the stern. The sign refers to ahead shaft rotation, not
// propeller handedness inferred from an order or from a vessel's tonnage.
// Generic model fits only. Sources, uncertainties and measurements: HARUMI.md.
const right={pitch:'FPP',rotation:'right'};
const rightCpp={pitch:'CPP',rotation:'right'};
const inward={pitch:'CPP',rotation:'inward'};
const outward={pitch:'FPP',rotation:'outward'};
const profiles={
  container:right,container364:right,pctc:right,bulk190:right,cape290:right,lng:right,tanker:right,
  box499:right,oil499:right,cement499:right,coastal499:{pitch:'vector',rotation:'right'},
  cargoFerry121:rightCpp,ferry145:rightCpp,
  ferry:inward,roro:inward,cable:inward,ferry144:inward,
  escort:inward,asev:inward,usCruiser:inward,escort248:inward,escort161:inward,escort133:inward,
  icebreaker:outward,mikasa:outward,shimakaze:outward,yukikaze:outward,hibiki:outward,
  liner1912:{pitch:'triple'},usCarrier:{pitch:'quad'},ferry224:{pitch:'pod'},
  pleasure:{pitch:'outboard'},kurofune:{pitch:'paddle'},jetfoil:{pitch:'jet'}
};
export const screwProfile=p=>profiles[p.appearance??p.model];

// Fraction of signed axial force acting sideways at the stern (+ starboard).
// With negative pitch a CPP keeps turning in the same direction. An FPP
// reverses rotation. Do not apply screw walk to a vectoring drive or paddles.
export function walkFactor(gear,astern){
  if(!gear||!['right','left'].includes(gear.rotation)||gear.pitch==='vector')return 0;
  const hand=gear.rotation==='right'?1:-1;
  return hand*(astern?(gear.pitch==='CPP'?-.15:.175):.024);
}

// Ahead wash reaches the rudder before the hull gathers way. Resolve the
// force normal to the blade into lateral reaction and lost axial force.
export function washFactor(gear){
  switch(gear?.pitch){
    case 'paddle':return 0;
    case 'outboard':case 'pod':return 1;
    case 'triple':case 'quad':return .31;
    case 'vector':return .88;
    default:return .79;
  }
}
