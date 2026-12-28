// Tide predictions © Commonwealth of Australia 2025, Bureau of Meteorology.
// Modified for simulation. See the Bureau's disclaimer (1b) and terms of use:
// https://www.bom.gov.au/oceanography/projects/ntc/Tidal_Information_Conditions_of_Use.pdf
// Local 25–29 Dec 2026, plus a bracketing turn on each side. Each row is
// one local date with alternating HHMM and centimetres above LAT.
import {world} from '#area-data';
const cache=new WeakMap();
const dayMs=86400000;

function station(meta,days){
  const start=Date.UTC(2026,11,25)-meta.utc*3600000;
  const turns=[],ranges=[];
  for(const [index,row] of days.entries()){
    const midnight=start+(index-1)*dayMs;
    let low=Infinity,high=-Infinity;
    for(let i=0;i<row.length;i+=2){
      const time=row[i],level=row[i+1]/100;
      const ms=midnight+(Math.floor(time/100)*60+time%100)*60000;
      turns.push({ms,level});
      low=Math.min(low,level);
      high=Math.max(high,level);
    }
    if(index>0&&index<days.length-1)ranges.push({low,high});
  }
  return {...meta,start,turns,ranges};
}

// Darwin tide table, December 2026. BoM gauge 63230.
// https://www.bom.gov.au/ntc/IDO50000/IDO50000_63230.pdf
// https://nt.gov.au/__data/assets/pdf_file/0003/1658001/darwin-december-2026.pdf
// Darwin Harbour tidal planes, 2025 WDL254 monitoring report, Table 3-2.
// https://ntepa.nt.gov.au/__data/assets/pdf_file/0008/1584548/wdl254-monitoring-report-2025.pdf#page=16
// Maritime Safety Queensland, 2026 Blue Book, Cairns (port), December. BoM gauge 59060.
// https://www.bom.gov.au/ntc/IDO50000/IDO50000_59060.pdf
// https://www.msq.qld.gov.au/_/media/tmronline/msqinternet/msqfiles/home/tides/2026-bluebook/bluebook-2026-cairns---cooktown.pdf?extension=pdf&hash=657F5016FC9C615F1DB83D50E6A84136&rev=eafcf308d9ae4156aeee618c92051f02&sc_lang=en&size=490373#page=5
// MSQ Semidiurnal Tidal Planes 2026, Cairns, PSM 96052.
// https://www.msq.qld.gov.au/_/media/tmronline/msqinternet/msqfiles/home/tides/tidal-planes/2026-semidiurnal-tidal-planes.pdf#page=14
// Half-cosine between successive predicted turns. This estimates the shape
// between extrema, not surge, tidal currents or spatial variation in the port.
// level, low, high and next.level are metres above LAT; offset is from MSL.
export function australiaTideAt(ms,{lon,lat}={}){
  if(!Number.isFinite(ms)||!Number.isFinite(lon)||!Number.isFinite(lat))return null;
  for(const id of ['darwin','cairns']){
    const {bounds,waterLevels}=world[id]??{};
    if(!waterLevels)continue;
    const [w,south,e,north]=bounds;
    if(lon<w||lon>e||lat<south||lat>north)continue;
    if(!cache.has(waterLevels))cache.set(waterLevels,station(waterLevels,waterLevels.days));
    const s=cache.get(waterLevels);
    const day=Math.floor((ms-s.start)/dayMs);
    if(day<0||day>=s.ranges.length)return null;
    const i=s.turns.findIndex(t=>t.ms>ms);
    const prev=s.turns[i-1],next=s.turns[i];
    const phase=(ms-prev.ms)/(next.ms-prev.ms);
    const level=prev.level+(next.level-prev.level)*(1-Math.cos(Math.PI*phase))/2;
    const trend=ms===prev.ms?0:Math.sign(next.level-prev.level);
    const dx=(lon-s.lon)*Math.cos((lat+s.lat)*Math.PI/360);
    const distance=Math.hypot(dx,lat-s.lat)*Math.PI*6371.0088/180;
    return {id:s.id,name:s.name,zone:s.zone,utc:s.utc,datum:'LAT',estimated:true,
      level,trend,distance,offset:level-s.msl,...s.ranges[day],next:{...next,high:next.level>prev.level}};
  }
  return null;
}
