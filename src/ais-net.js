// Fishing-gear marks can arrive as AIS vessel reports. There is no verified
// global naming rule. Require a complete gear name (plus optional serial),
// and decline to reclassify credible vessel dimensions, speed or ship type.
// https://docs.fcc.gov/public/attachments/DA-18-1211A1.pdf#page=3
// https://www.nikkaibo.or.jp/pdf/602_2024.pdf#page=22
const gear=/^(?:HSDNET(?:BUOY)?|(?:AIS)?(?:FISH(?:ING)?)?NETBUOY|FISH(?:ING)?NET|(?:魚網|漁網)(?:ブイ|浮標)|渔网浮标)(?:[A-Z]?\d{1,12}[A-Z]?)?$/u;
export function netBuoyReport(p){
  if(p?.kind!=='vessel'||typeof p.name!=='string'||p.name.length>80)return false;
  const name=p.name.normalize('NFKC').toUpperCase().replace(/[@\s\0]+$/gu,'').replace(/[\s._#\p{Pd}]+/gu,'');
  if(!gear.test(name)||p.length>5||p.beam>3||p.draught>1||(p.sog>4&&p.sog<102.3))return false;
  return [p.type,p.ship_type,p.shipType,p.aisType,p.ais_type,p.vessel_type].every(code=>
    code==null||/^(?:0{0,2}|30|90|99|unknown|other|unspecified|fishing)$/i.test(String(code).trim()));
}

// Strip the whole feature, including its identifier and any free text, before
// vessel filtering, history lookup, display, selection or collision checks.
export function splitNetReports(source,requestedIds){
  const positions=new Map(),excluded=new Set(),features=[];
  for(const f of source.features){
    if(!netBuoyReport(f?.properties)){features.push(f);continue;}
    if(f.id!=null)excluded.add(String(f.id));
    if(f.geometry?.type!=='Point'||!Array.isArray(f.geometry.coordinates))continue;
    const [lon,lat]=f.geometry.coordinates;
    if(Number.isFinite(lon)&&Math.abs(lon)<=180&&Number.isFinite(lat)&&Math.abs(lat)<=90)
      positions.set(lon+','+lat,{lon,lat});
  }
  return {snapshot:features.length===source.features.length?source:{...source,features},
    netPositions:[...positions.values()],requestedIds:requestedIds?.filter(id=>!excluded.has(String(id)))};
}
