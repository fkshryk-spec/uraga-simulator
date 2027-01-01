// Distinct Blender hulls share only the network request. Both levels keep
// their source frame in metres; makeBoat already applies the vessel scale.
// Keep each kind in one pack so at most one is needed at a level transition.
export const vesselLodSources = {
  lodCore: 'shirahama coastal499 box499 oil499 cement499 cargo jpFeeder',
  lodBox: 'container364 container400 icebox165',
  lodFreight: 'generalCargo general98 coast56 reefer105 jpGrab jpCoaster grabCoaster cape290 bulk190 icebulk190 icecargo109',
  lodTanker: 'tanker jpTanker vlcc330 product180 fuel118 afra245 suez274 icefuel175 bunker95 lng lpg225 icegas299',
  lodPassenger: 'passenger ferry ferry73 ferry144 ferry145 ferry199 ferry224 izu118 cargoFerry121',
  lodCruise: 'cruise230 cruise279 liner1912 polarCruise icecruise129 vehicleCarrier roro roropax170 pctc',
  lodSmall: 'utility fishing tuna25 trawl39 squid47 whale26 tug pleasure oceanYacht',
  lodService: 'survey cable supply67 research72 research83 worksCurtain worksGuard workPontoon spoilBarge pileBarge sheerCrane trailingDredger',
  lodPatrol: 'jcl20 jpc23 jpc30 jpc35 jpl120 jpl89 jpl95 jplh140 jplh150 jpm56 jpm72 jps46 jps50 usfrc usnsc usopc patrol patrol428 patrolSmall',
  lodNaval: 'ase escort escort133 escort150 escort161 escort190 escort248 msc mst opv90 usCruiser lha257',
  lodFlight: 'carrier219a carrier219b carrier248 carrier257a carrier257b carrier260 carrier261 carrier266',
  lodPeriod: 'historic132 historic263 battleship223 cruiser162a cruiser162b cruiser175 cruiser201 cruiser204a cruiser204b cruiser204c',
  lodLight: 'light193a light193b light205a light205b light216 destroyer118a destroyer118b destroyer118c destroyer129 destroyer134'
};
export const vesselLodPacks = Object.keys(vesselLodSources);

const styles = new Map();
for (const pack of vesselLodPacks) {
  for (const name of vesselLodSources[pack].split(' ')) {
    styles.set(name, ['mid-', 'far-'].map(prefix =>
      Object.freeze({key:prefix + name, pack, x:1, y:1, z:1})));
  }
}
for (const [alias,name] of Object.entries({
  container:'cargo', jpVlcc:'vlcc330', cargoFar:'cargo', jpFeederFar:'jpFeeder',
  container364Far:'container364', container400Far:'container400'
})) styles.set(alias,styles.get(name));
for (const name of ['coastal499','box499','oil499','cement499','jpCoaster','jpGrab','jpTanker'])
  styles.set(name+'Mid',styles.get(name));

// A generic AIS class cannot tell us which hull to use. Articulated models
// (hydrofoils, hoists, ramps, paddles, flight decks) keep their own loaders.
export function vesselLodStyle(name,far=false){
  return styles.get(name)?.[far?1:0];
}
