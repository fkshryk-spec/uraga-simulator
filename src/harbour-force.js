// Viewed from the stern. The sign refers to ahead shaft rotation, not
// propeller handedness inferred from an order or from a vessel's tonnage.
// Generic model fits only. Sources, uncertainties and measurements: HARUMI.md.
const right={pitch:'FPP',rotation:'right'};
const rightCpp={pitch:'CPP',rotation:'right'};
const inward={pitch:'CPP',rotation:'inward'};
const outward={pitch:'FPP',rotation:'outward'};
const profiles={
  cadetGinga:rightCpp,cadetSeiun:rightCpp,cadetNippon:outward,cadetKaiwo:inward,
  container:right,container364:right,pctc:right,bulk190:right,cape290:right,lng:right,tanker:right,
  // Combined transverse effect of a pair of bow tunnels on a full ULCS.
  container400:{...right,jetScale:.72,jetLag:2.5,motorLag:9,driveScale:.9},
  box499:right,oil499:right,cement499:right,coastal499:{pitch:'vector',rotation:'right'},
  cargoFerry121:rightCpp,ferry145:rightCpp,
  ferry73:outward,
  ferry:inward,bunker95:inward,patrol428:inward,roro:inward,cable:inward,ferry144:inward,
  escort:inward,escort190:inward,usCruiser:inward,escort197:inward,escort248:inward,escort150:inward,escort161:inward,escort133:inward,transport80:outward,transport120:outward,opv90:inward,lha257:inward,carrier337:{pitch:'quad'},
  icebreaker:outward,historic263:{pitch:'quad'},historic132:outward,destroyer129:outward,destroyer118a:outward,destroyer118b:outward,
  liner1912:{pitch:'triple'},usCarrier:{pitch:'quad'},ferry224:{pitch:'pod'},
  izu118:{pitch:'pod',motorLag:3.7,podLag:1.8,podRate:9,jetScale:1.18,jetLag:1.17},
  pleasure:{pitch:'outboard'},kurofune:{pitch:'paddle'},jetfoil:{pitch:'jet'},
  jetfoil30:{pitch:'jet',motorLag:1.25,jetLag:1.1}
};
// The 199 m hull can be fitted with four different drives. The normal helm
// couples both electric pods. Docking mode resolves each unit separately.
// Simulation estimates: motor time constants in seconds, azimuth in deg/s,
// thrust and tunnel jet factors relative to the common length-scaled fit.
const ferry199={
  twin:{kind:'twin',...inward,rpm:145,motorLag:2.8,jetLag:1.25,driveScale:1,jetScale:1},
  pod:{kind:'pod',pitch:'pod',rpm:125,podRpm:135,motorLag:3.6,podLag:1.8,podRate:9,
    jetLag:1.1,driveScale:1.05,jetScale:1.1},
  electric:{kind:'electric',pitch:'pod',rpm:140,motorLag:1.4,podRate:12,
    jetLag:.95,driveScale:1.1,jetScale:1.2},
  single:{kind:'single',...right,rpm:115,motorLag:5.2,jetLag:1.6,driveScale:.9,jetScale:.85}
};
export const screwProfile=p=>(p.carrierPeriod||p.periodExtra)?(p.shaftCount===4?profiles.usCarrier:outward):
  p.guardType?p.pitch==='jet'?{pitch:'jet',jetLag:1.1,motorLag:1.4}:p.pitch==='CPP'?inward:outward:
  p.appearance==='cruise230'?{...ferry199.electric,jetScale:1.55,podRate:10,dpsCapable:true}:p.appearance==='ferry199'?
  (Object.hasOwn(ferry199,p.propulsion199)?ferry199[p.propulsion199]:ferry199.twin):
  profiles[p.appearance??p.model];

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
