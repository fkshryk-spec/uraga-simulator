import {netBuoyReport} from './ais-net.js';
import {restricted} from './globe-geo.js';
import {withinDeadline} from './deadline.js';
import {shipLabel} from './ship-label.js';
import {vesselDimensions} from './vessel-kind.js';
import {merchantReport,civilianReport} from './merchant-port.js';
import {inCuba,cubaClear} from './watch-cuba.js';

// Shared by the departure snapshot and the viewer. No AIS export or persistent cache.
// https://openwaters.io/api/ais/ · https://openwaters.io/ais/faq/license/
const volunteer='Contains information from the Open Waters AIS volunteer database (https://openwaters.io/ais/), available under the Open Database License (ODbL) 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).';
const norwegian='Contains data under the Norwegian Licence for Open Government Data (NLOD) 2.0 (https://data.norge.no/nlod/en/2.0) distributed by the Norwegian Coastal Administration (https://www.kystverket.no/sjotransport-og-havn/ais/tilgang-pa-ais-data/).';
const sourceCredits=new Map([
  ['aishub','Data: AISHub contributors (https://www.aishub.net/terms).'],
  ['udp',volunteer],['station',volunteer],
  ['kystverket',norwegian],
  ['barentswatch','Data delivered by BarentsWatch (https://www.barentswatch.no/en/articles/api-terms-and-conditions/). '+norwegian],
  ['digitraffic','Source: Fintraffic / digitraffic.fi (https://www.digitraffic.fi/en/terms-of-service/), license CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).']
]);
export const observerSource=source=>sourceCredits.get(String(source).split(':',1)[0].toLowerCase())||'';

// Keep the selected report's anonymous number even if a viewport refresh
// changes the order of the results or drops the tracked vessel from the list.
export function labelViewerReports(ships,selected){
  let next=1;
  for(const s of ships){
    if(!s.observed)continue;
    if(next===selected?.alias)next++;
    s.alias=selected?.alias&&s.id===selected.id?selected.alias:next++;
    s.name='AIS '+String(s.alias).padStart(3,'0');
  }
}

export function snapshotLabel(r,en){
  const utc=new Date(r.at).toISOString().slice(11,19)+' UTC';
  if(en)return (r.truncated?'Partial AIS':'AIS')+' '+utc+' · estimated motion';
  return 'AIS '+utc+(r.truncated?' 一部取得':' 取得')+' · 以後は推定';
}

const wrap=x=>x-360*Math.floor((x+180)/360);
const validAngle=x=>Number.isFinite(x)&&x>=0&&x<360?x:null;
const clean=x=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f]/g,'').replace(/[@ ]+$/,'').trim().slice(0,80):'';
const age=30*60*1000;

import {reportedStatus} from './ais-mooring.js';
export function shipReport(feature,boxes,now,validFor=age){
  const p=feature?.properties,g=feature?.geometry;
  if(feature?.type!=='Feature'||p?.kind!=='vessel'||netBuoyReport(p)||!observerSource(p.source)||
    g?.type!=='Point'||!Array.isArray(g.coordinates))return;
  const [lon,lat]=g.coordinates;
  if(restricted(lon,lat))return;
  const id=feature.id??p.mmsi,seen=Date.parse(p.position_at??p.seen);
  if(!Number.isInteger(id)||id<=0||id>999999999||!Number.isFinite(seen)||
    seen>now+60000||seen<now-validFor||!Number.isFinite(lon)||!Number.isFinite(lat)||
    !boxes.some(([s,w,n,e])=>lat>=s&&lat<=n&&lon>=w&&lon<=e))return;
  // World sailing and the viewer share this entry point. Keep the operator,
  // type aliases and service flags available until after eligibility checks.
  if(!(inCuba(lon,lat)?merchantReport(p,true):civilianReport(p)))return;
  const type=Number.isInteger(p.type)&&p.type>=0&&p.type<=99?p.type:0;
  const length=Number.isFinite(p.length)&&p.length>0&&p.length<=1022?p.length:null;
  const beam=Number.isFinite(p.beam)&&p.beam>0&&p.beam<=126?p.beam:null;
  const reportedSog=Number.isFinite(p.sog)&&p.sog>=0&&p.sog<102.3?p.sog:null;
  const reportedCog=validAngle(p.cog),reportedHeading=validAngle(p.heading);
  const subtype=clean(p.subtype||p.type_name||p.ship_type_name||p.vessel_type_name);
  return {id,seen,lat,lon,type,subtype,source:p.source,observed:true,
    navStatus:reportedStatus(p),
    name:shipLabel(clean(p.name),id)||String(id),destination:clean(p.destination),
    ...vesselDimensions({type,subtype,length,beam}),lengthEstimated:!length,beamEstimated:!beam,
    reportedSog,reportedCog,reportedHeading,
    sog:reportedSog??0,cog:reportedCog??reportedHeading??0,heading:reportedHeading??reportedCog??0};
}

// A small fictional fleet, independent of AIS. Prefer known water over
// locations for which a map tile has not arrived, never a known land pixel.
const fleet=[
  [70,300,43,11,15],[80,170,28,8,192],[30,21,6,6,76],[60,93,18,15,335],
  [52,31,11,5,244],[70,122,21,9,35],[0,19,5,5,165],[70,223,34,10,305],
  [30,17,4,4,165],[80,123,22,7,220],[60,56,12,13,76],[52,28,8,4,316]
];
function synthetic(w,s,width,n,at,isWater){
  const water=[],unknown=[];
  const cuba=inCuba(w+width/2,(s+n)/2);
  for(let i=0;i<(cuba?288:144)&&water.length<fleet.length;i++){
    const r=(cuba?.47:.31)*Math.sqrt((i%12+.5)/12),a=i*2.4;
    const lon=wrap(w+width*(.5+r*Math.cos(a))),lat=s+(n-s)*(.5+r*Math.sin(a));
    if(restricted(lon,lat))continue;
    const wet=isWater?.(lon,lat);
    // In Cuba never place an unclassified vessel, or guess at water while
    // the island shoreline is unavailable.
    if(inCuba(lon,lat)){
      const [,length,beam,,course]=fleet[water.length];
      if(wet!==true||!cubaClear(isWater,lon,lat,length,beam,course))continue;
    }
    if(wet!==false)(wet?water:unknown).push({lon,lat});
  }
  return water.concat(unknown).slice(0,fleet.length).map((pt,i)=>{
    const [code,length,beam,sog,cog]=fleet[i];
    const type=code===0&&inCuba(pt.lon,pt.lat)?37:code;
    return {...pt,id:'sim-'+(i+1),name:'SIM '+String(i+1).padStart(2,'0'),
      type,length,beam,sog,cog,heading:cog,destination:'',observed:false,seen:at,source:'sim'};
  });
}

// Anonymous access allows 20 area/list queries per minute per address. Keep
// only request times. A 429 can also result from another tab on that address.
const queries=[];
let retryAt=0;
export async function observerAIS([west,south,east,north],signal,isWater){
  signal?.throwIfAborted();
  const now=Date.now(),w=wrap(west),s=Math.max(-90,south),n=Math.min(90,north);
  const width=east<west?east-west+360:east-west;
  if(![west,south,east,north].every(Number.isFinite)||width<=0||width>360||s>=n||width*(n-s)>100){
    return {ships:[],fallback:false,tooWide:true,at:now,credits:[]};
  }
  // The service uses south,west,north,east. Repeated bbox values are ORed
  // in a single request, including both sides of the antimeridian.
  const boxes=w+width>180?[[s,w,n,180],[s,-180,n,w+width-360]]:[[s,w,n,w+width]];
  const url='https://ais.openwaters.io/v1/vessels?bbox='+boxes.map(b=>b.join(',')).join('&bbox=')+
    '&kind=vessel&max_age=30m&max_age_moving=30m';
  function fallback(reason){
    const at=Date.now();
    return {ships:synthetic(w,s,width,n,at,isWater),at,fallback:true,reason,credits:[],retryAt};
  }
  while(queries.length&&queries[0]<=now-61000)queries.shift();
  if(queries.length>=20)retryAt=Math.max(retryAt,queries[0]+61000);
  if(now<retryAt)return fallback('rate');
  queries.push(now);
  let data;
  try{
    data=await withinDeadline(7000,async deadline=>{
      const response=await fetch(url,{signal:signal?AbortSignal.any([signal,deadline]):deadline,
        credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
      if(response.status===429){
        const delay=Number(response.headers.get('Retry-After'));
        retryAt=Date.now()+1000*(Number.isFinite(delay)&&delay>0?delay:61);
      }
      if(!response.ok)throw Error('AIS HTTP '+response.status);
      return response.json();
    });
  }catch{
    signal?.throwIfAborted();
    return fallback(retryAt>Date.now()?'rate':'network');
  }
  signal?.throwIfAborted();
  if(data?.type!=='FeatureCollection'||!Array.isArray(data.features))return fallback('invalid');
  let unlocated=0;
  const at=Date.now(),unique=new Map();
  for(const f of data.features){
    const p=f?.geometry?.coordinates;
    if(f?.properties?.kind==='vessel'&&(!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0])>180||Math.abs(p[1])>90))unlocated++;
    const ship=shipReport(f,boxes,at);
    if(ship&&ship.seen>(unique.get(ship.id)?.seen??0))unique.set(ship.id,ship);
  }
  if(!unique.size)return {...fallback('empty'),unlocated};
  const ships=[...unique.values()],credits=[...new Set(ships.map(v=>observerSource(v.source)))];
  return {ships,at,fallback:false,unlocated,credits,
    truncated:data.truncated===true||data.meta?.truncated===true||data.has_more===true};
}
