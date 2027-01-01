import ships from '../data/ships.json' with {type:'json'};

// Metres above the model waterline (Y=0), NOT verified real-world air drafts.
// Maximum transformed vertex Y over native and domestic own-ship meshes,
// including full hydrofoil lift. Round upward to 1 mm after float32 noise.
// test/ship-height.test.mjs rebuilds every mesh and checks this compact table.
// Physics and launch checks can run without loading Three.js or allocating hulls.
const metres={
  // Use the highest configuration even with the sail lowered.
  ...Object.fromEntries(Object.entries(ships).filter(([,s])=>s.cutter).map(([id,s])=>[id,s.airDraft])),
  ...Object.fromEntries(Object.entries(ships).filter(([,s])=>s.guardType||(s.carrierPeriod||s.periodExtra)).map(([id,s])=>[id,s.mastHeight])),
  cadetGinga:28.98,cadetSeiun:29.38,cadetNippon:50,cadetKaiwo:50,
  icebreaker:39,historic263:43.7,transport80:26,transport120:30,opv90:38.1,lha257:62,carrier337:72,
  patrol428:16.2,bunker95:25.8,roro:35.5,cable:31,pctc:48,
  pleasure:3.658,escort:48.36,escort190:55.4,container:44.91,container364:60.482,
  container400:68.222,
  liner1912:52.018,ferry73:21.7,ropax:24.94,izu118:31,cargoFerry121:27.6,ferry144:32,ferry145:35.5,ferry199:40.5,cruise230:50.549,ferry224:41,
  coastal499:18.8,box499:21.4,oil499:18.3,cement499:19.5,
  bulk190:35,cape290:46,lng:56,tanker:38.045,vlcc:70.318,
  historic132:42.63,kurofune:35.936,destroyer129:24.925,destroyer118a:23.413,destroyer118b:22.932,
  jetfoil:12.46,jetfoil30:12.55,usCruiser:43.21,usCarrier:65,escort197:49,escort248:49,escort150:37,escort161:48.6,escort133:32.5
};
const unknown=Object.freeze({height:null,source:'unknown',verified:false});
const byId=new Map(),bySpec=new Map(),byHull=new Map();
const hullKey=s=>[s.appearance??s.model,s.length,s.beam,s.variant].join('/');
for(const [id,height] of Object.entries(metres)){
  const spec=ships[id],record=Object.freeze({height,source:'model',verified:false});
  byId.set(id,record);
  bySpec.set(spec,record);
  byHull.set(hullKey(spec),record);
}

// A cloned departure spec can include a different draft. The mesh height
// stays the same. Never substitute a similar-sized ship or a legacy estimate.
export function shipHeight(spec){
  if(typeof spec==='string')return byId.get(spec)??unknown;
  if(!spec)return unknown;
  return bySpec.get(spec)??byHull.get(hullKey(spec))??unknown;
}
