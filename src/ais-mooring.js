// ITU-R M.1371: 5 = moored. A stationary SOG alone does not establish berthing.
export function reportedStatus(p){
  const raw=p.nav_status??p.navStatus;
  return Number.isInteger(raw)&&raw>=0&&raw<=15?raw:
    typeof raw==='string'&&/^(?:[0-9]|1[0-5])$/.test(raw.trim())?Number(raw):null;
}
const classes={
  msc:['掃海艇','Minesweeper',60,10.1],ase:['試験艦','Trials vessel',151,17.3],
  mst:['掃海母艦','Mine warfare support vessel',141,22],
  escort:['護衛艦','Escort',151,17.4],unknown:['軍事活動船（艦種不明）','Military operations · class unknown']
};
// AIS 35 describes an activity, not a particular hull, flag or service.
// Only explicit class descriptors can refine a display model. Never identify
// a ship using a berth, a heading, a name, a hull number or its dimensions.
export function supportClass(p){
  const desc=[p.naval_class,p.subtype,p.ship_type_name,p.type_name,p.vessel_type_name].join(' ').normalize('NFKC');
  if(/潜水艦|\bsubmarine\b/i.test(desc))return 'unknown';
  if(/掃海母艦|\bminesweeper tender\b|\bmine warfare support (vessel|ship)\b/i.test(desc))return 'mst';
  if(/掃海艇|\bcoastal minesweeper\b/i.test(desc))return 'msc';
  if(/試験艦|\bnaval trials (vessel|ship)\b/i.test(desc))return 'ase';
  if(/護衛艦|\b(destroyer|frigate|naval escort)\b/i.test(desc))return 'escort';
  const service=[p.type,p.ship_type,p.shipType,p.aisType,p.ais_type,p.vessel_type].some(x=>Number(x)===35)||
    p.isMilitary||p.naval||p.military||p.is_military||p.warship||p.isWarship;
  if(!service&&!p.naval_class)return null;
  return desc.trim().match(/^(msc|ase|mst)$/i)?.[1].toLowerCase()??'unknown';
}
export function applySupportModel(p,spec){
  const label=supportIdentity(p);
  if(!label)return;
  Object.assign(spec,label);
  const key=label.supportKey;
  if(key==='unknown')return;
  const [,,l,b]=classes[key];
  spec.model='escort';spec.appearance=key;
  spec.length=Number.isFinite(p.length)&&p.length>0?p.length:l;
  spec.beam=Number.isFinite(p.beam)&&p.beam>0?p.beam:b;
}
// A service prefix can suppress an identity, but never determines the model
// or class. Keep explicit commercial reports and similarly named cargo ships.
function servicePrefix(p){
  const name=typeof p.name==='string'?p.name.normalize('NFKC').trim().toUpperCase():'';
  if(!name||/(?:MARU|丸)(?:\s*\d+)?@*$/.test(name))return false;
  if([p.type,p.ship_type,p.shipType,p.aisType].some(n=>n>=60&&n<90))return false;
  return /^(?:U\.?S\.?S\.?|USNS|HMS|HMAS|HMCS|HNLMS|JDS|JMSDF|JS|RFA)\s+[\p{L}\d]|^(?:DDG?|DDH|FFM|CVN|MST|ASE|ASR|AGS|AOR|YDT)[- ]?\d{1,4}\b/u.test(name);
}
// A fallback model length isn't a reported AIS measurement.
export function supportIdentity(p){
  if(!p||p.kind==='base'||p.kind==='aton')return;
  const key=supportClass(p)??(servicePrefix(p)?'unknown':null);
  if(!key)return;
  const [ja,en]=classes[key];
  const l=Number.isFinite(p.length)&&p.length>0?p.length:null;
  return {naval:true,supportKey:key,
    name:l?ja+' '+l+'m級':ja,
    nameEn:l?l+' m '+en:en};
}
// Preserve the reported position and true heading. Only a missing HDG can
// use the closest eligible quay axis. Its sense remains a visual estimate.
export function estimateMooredHeading(t,edges){
  if(!t.moored||!t.headingMissing)return;
  let best=Infinity;
  for(const {x,z,u,v,nx,nz} of edges){
    const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
    if(len<Math.max(30,t.spec.length*.45))continue;
    const a=(t.x-x)*dx+(t.z-z)*dz;
    if(a<0||a>len*len||nx!=null&&((t.x-x)*nx+(t.z-z)*nz)<0)continue;
    const d=Math.abs((t.x-x)*dz-(t.z-z)*dx)/len;
    if(d>t.spec.beam*.5+18||d>=best)continue;
    best=d;
    const axis=Math.atan2(dx,-dz);
    t.heading=t.baseHeading=axis+(Math.cos(axis-t.reportedAxis)<0?Math.PI:0);
    t.headingFromQuay=true;
  }
}
