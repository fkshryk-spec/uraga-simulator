// A single anonymous departure observation. No individual lookups, persistent
// AIS cache, identifiers, free-text destinations, historical tracks or player location.
import {merchantReport,reportType,civilianReport} from './merchant-port.js';
import {aisCodes} from './ais-coast.js';
import {withinDeadline} from './deadline.js';

// Noncommercial Open Waters endpoint. Only the volunteer database (ODbL)
// is admitted. See OCEAN.md for rights and attribution.
export const gulfEndpoint='https://ais.openwaters.io/v1/vessels?bbox=24.9,49.9,27.7,57.15&kind=vessel&max_age=30m&max_age_moving=30m';
export const gulfCredit='Contains information from the Open Waters AIS volunteer database (https://openwaters.io/ais/), available under the Open Database License (ODbL) 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).';
export const yanbuEndpoint='https://ais.openwaters.io/v1/vessels?bbox=23.3,37.8,24.4,38.9&kind=vessel&max_age=30m&max_age_moving=30m';
const destinations=[
  [/TANUR|TANNUR|SARTA|SARTN/,'west'],[/JUBAIL|SAJUB|KUWAIT|IRAQ|BASRA|UMMQ|BANDARIMAM|ALAHMADI/,'nw'],
  [/DAMMAM|DAMAM|SADMM|BAHRAIN|SITRA|BHKBS/,'southWest'],
  [/DOHA|QATAR|LAFFAN|QARLF|QAHMD|HAMAD|MESAIEED/,'qatar'],
  [/JEBELALI|JABALALI|DUBAI|SHARJAH|AEJEA|AEDXB|AESHJ|AJMAN/,'dubai'],
  [/RUWAIS|ABUDHABI|AEAUH|DASISLAND/,'uae'],[/KHORFAKKAN|KHORFAKAN|AEKLF/,'khor'],
  [/FUJAI|FUJEIRA|FUJIRA|AEFJR/,'fujairah'],[/SOHAR|OMSOH/,'sohar'],
  [/BANDARABBAS|IRBND|BNDBS|BAABAS|BNDABBAS|QESHM/,'north'],
  [/INDIA|MUMBAI|MUNDRA|SIKKA|SINGAPORE|SGSIN|CHINA|JAPAN|KOREA|PAKISTAN|KARACHI|SALALAH|MUSCAT|COL[O]?MBO|MALAYSIA|SUEZ|EGSUZ|^IN[A-Z]{3}$|^CN[A-Z]{3}$|^JP[A-Z]{3}$|^KR[A-Z]{3}$/,'ocean']
];
export function portGroup(text){
  const hint=String(text??'').slice(0,48).toUpperCase().split('>').at(-1).replace(/[^A-Z]/g,'');
  return destinations.find(([re])=>re.test(hint))?.[1]??'';
}
const angle=v=>Number.isFinite(v)&&v>=0&&v<360;
export function departureCells(data,now=Date.now(),west=false){
  const [w,s,e,n]=west?[37.8,23.3,38.9,24.4]:[49.9,24.9,57.15,27.7];
  if(data?.type!=='FeatureCollection'||!Array.isArray(data.features))return [];
  const cells=[],seen=new Set();
  for(const f of data.features){
    const p=f?.properties,g=f?.geometry;
    if(g?.type!=='Point'||!Array.isArray(g.coordinates)||p?.kind!=='vessel'||
        !/^(station|udp)(:|$)/i.test(p.source??''))continue;
    const [lon,lat]=g.coordinates,stamp=Date.parse(p.position_at??p.seen);
    if(!Number.isFinite(stamp)||stamp>now+60000||now-stamp>1800000||
       ![lon,lat].every(Number.isFinite)||lon<w||lon>e||lat<s||lat>n)continue;
    const code=Number(reportType(p));
    const fishing=code===30&&aisCodes(p).every(t=>t==null||Number(t)===30)&&civilianReport(p);
    if(!fishing&&!merchantReport(p))continue;
    const ident=p.mmsi??p.id;
    if(ident&&seen.has(String(ident)))continue;
    if(ident)seen.add(String(ident));
    const status=Number(p.nav_status??p.navStatus??-1);
    const sog=Number.isFinite(p.sog)&&p.sog>0&&p.sog<102.3?p.sog:0;
    const mode=status===1?'anchor':status===5?'moored':
      [2,3,4,7].includes(status)||sog<.5||!angle(p.cog)&&!angle(p.heading)?'wait':'way';
    const bearing=mode==='way'&&angle(p.cog)?p.cog:angle(p.heading)?p.heading:angle(p.cog)?p.cog:325;
    cells.push({
      lon:Math.round(lon*100)/100,lat:Math.round(lat*100)/100,
      kind:fishing?'fish':code>=80?'liquid':'freight',mode,
      speed:mode==='way'?Math.min(fishing?12:20,Math.max(1,Math.round(sog))):0,
      bearing:Math.round(bearing/10)*10%360,port:west?null:portGroup(p.destination)
    });
    if(cells.length>=240)break;
  }
  return cells;
}

export async function readDeparture(id){
  const west=id==='me-yanbu';
  try{
    return await withinDeadline(4800,async signal=>{
      const response=await fetch(west?yanbuEndpoint:gulfEndpoint,{credentials:'omit',signal,cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
      if(!response.ok)return [];
      return departureCells(await response.json(),Date.now(),west);
    });
  }catch{return [];}
}
