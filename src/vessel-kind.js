// Shared by the helm view and the AIS viewer. These are drawing categories,
// not new AIS fields. Message 5 does not distinguish a boxship from a bulker.
// https://navcen.uscg.gov/sites/default/files/pdf/AIS/USCG_AIS_Encoding_Guide_20-03-28_1.pdf#page=2
const sizes={
  fishing:[20,5],tug:[30,11],tanker:[150,25],cargo:[130,22],
  container:[200,32],ferry:[80,16],generic:[32,8]
};
export const vesselKinds=Object.keys(sizes);
const positive=value=>Number.isFinite(value)&&value>0;
const coastalTypes=new Map([['coastal499','cargo'],['box499','container'],['oil499','tanker'],['cement499','cargo']]);

export function vesselKind(ship){
  const p=ship?.properties??ship??{},spec=p.spec??p;
  // Prefer explicit variants on scheduled, synthetic and classified reports.
  const model=spec.appearance??spec.model;
  if(spec.jcg||spec.coastKey)return 'generic';
  if(coastalTypes.has(model))return coastalTypes.get(model);
  if(model==='container364'||model==='container400'||model==='container')return 'container';
  if(model==='generalCargo'||model==='roro'||model==='pctc')return 'cargo';
  if(model==='bunker95')return 'tanker';
  if(model==='cable')return 'generic';
  if(model==='jetfoil'||model==='jetfoil30'||spec.model==='passenger'||model==='ferry'||model==='shirahama')return 'ferry';
  if(model==='tug'||model==='tanker'||model==='fishing'||model==='generic')return model;
  const type=Number(p.aisType??p.type);
  if(type===30)return 'fishing';
  if(type===52||type===31||type===32)return 'tug';
  if(type>=60&&type<70)return 'ferry';
  if(type>=80&&type<90)return 'tanker';
  if((type>=70&&type<80)||model==='cargo'){
    // Only a visual estimate when a more specific subtype is unavailable.
    const subtype=String(p.subtype??p.type_name??'');
    if(/container|コンテナ/i.test(subtype))return 'container';
    if(/bulk|general cargo|ばら積/i.test(subtype))return 'cargo';
    return spec.length>=200?'container':'cargo';
  }
  return 'generic';
}

export function vesselDimensions(ship){
  const p=ship?.properties??ship??{},spec=p.spec??p;
  const type=Number(p.aisType??p.type);
  const [l,b]=type===36||type===37||spec.model==='pleasure'?[10,3.1]:
    type===35?[55,10]:sizes[vesselKind(p)];
  const length=positive(spec.length)?spec.length:l;
  return {length,beam:positive(spec.beam)?spec.beam:length*b/l};
}

// Use the explicit design when known, otherwise classify once at native
// detail. Preserve the old distance selector for canvas and AIS batches.
export function trafficDesign(ship){
  const {spec}=ship;
  if(spec.appearance&&spec.appearance!=='container')return spec.appearance;
  const kind=vesselKind(ship);
  if(kind==='cargo')return 'generalCargo';
  if(kind==='container')return spec.length>=330?'container364':'cargo';
  return spec.model;
}

// Keep the user's own model untouched. Traffic retains its class at every
// distance, including low-power devices using the same meshes via Canvas.
export function trafficAppearance(ship,distance,compat=false){
  const {spec}=ship;
  if(spec.coastKey)return spec.model;
  if(spec.appearance==='bulk190'||spec.appearance==='vehicleCarrier'){
    if(distance<=(compat?1600:3200))return spec.appearance;
    return spec.appearance==='bulk190'?'traffic-bulk':'traffic-vehicle';
  }
  const kind=vesselKind(ship);
  if(distance>(compat?1600:3200))return 'traffic-'+kind;
  if(spec.workKey)return spec.appearance;
  const model=spec.appearance??spec.model;
  if(coastalTypes.has(model))return model+(distance>(compat?460:1100)?'Mid':'');
  if(model==='roro'||model==='cable')return model;
  if(kind==='cargo')return 'generalCargo';
  if(kind==='container'){
    if(model==='container400')return distance>(compat?500:1700)?'container400Far':'container400';
    const large=spec.length>=330;
    if(distance>(compat?500:1700))return large?'container364Far':'cargoFar';
    return large?'container364':'cargo';
  }
  return spec.appearance??spec.model;
}
