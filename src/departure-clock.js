import {regions} from './world.js';

// The calendar uses the port's local civil date even on a computer set to
// another time zone. Resolve each date separately (including half-hour zones).
const formats=new Map();
export function departureParts(mode,ms){
  const zone=regions[mode]?.tz??'Asia/Tokyo';
  if(!formats.has(zone))formats.set(zone,new Intl.DateTimeFormat('en-GB',{
    timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  }));
  const {year,month,day,hour,minute}=Object.fromEntries(
    formats.get(zone).formatToParts(ms).map(({type,value})=>[type,value]));
  return {date:[year,month,day].join('-'),hour:+hour,minute:+minute};
}
export function departureInstant(mode,date,hour,minute){
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isInteger(hour)||!Number.isInteger(minute)||
     hour<0||hour>23||minute<0||minute>59)return NaN;
  const target=Date.parse(date+'T00:00:00Z')+(hour*60+minute)*60000;
  if(!Number.isFinite(target)||new Date(target).toISOString().slice(0,10)!==date)return NaN;
  let ms=target-(regions[mode]?.utc??9)*3600000;
  for(let i=0;i<3;i++){
    const p=departureParts(mode,ms);
    const offset=target-Date.parse(p.date+'T00:00:00Z')-(p.hour*60+p.minute)*60000;
    if(!offset)return ms;
    ms+=offset;
  }
  return NaN; // No such wall time during a spring-forward gap.
}
