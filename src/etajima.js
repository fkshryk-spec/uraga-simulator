import {METRES_PER_YARD} from './units.js';
// Public departure times, JST, normal service. The tracks and the assignment
// of individual hulls to departures are illustrative. See フェリー.md.
import {project} from './coordinates.js';
import {KNOT} from './dynamics.js';

const DAY=86400;
function service(id,ports,points,length,beam,minutes,times,slot=0){
  let last,d=0;
  const line=points.map(pair=>{
    const p=project(...pair);
    if(last)d+=Math.hypot(p.x-last.x,p.z-last.z);
    last=p;return {...p,d};
  });
  const departures=times.split(' ').map((hhmm,i)=>{
    const at=(Math.floor(+hhmm/100)*60+(+hhmm%100))*60;
    return {at,dir:i%2?-1:1,duration:(id==='kure'&&!i?18:minutes)*60};
  });
  return {id,ports,length,beam,slot,line,departures,end:d};
}

export const ujina=[[132.47555,34.28565],[132.4746,34.28655],[132.4733,34.28825],[132.47325,34.292],[132.472,34.297],[132.458,34.3054],[132.4555,34.3112],[132.4551,34.3182],[132.4544,34.34],[132.4547,34.345],[132.4551,34.3501]];
export const koyo=[[132.4947,34.24765],[132.5014,34.246],[132.514,34.2377],[132.521,34.2364],[132.537,34.2367],[132.551,34.2376],[132.5543,34.2391]];
export const etajimaLines=[
  service('ujina1',['切串西沖','宇品'],ujina,49,11,27,
    '640 710 740 810 840 920 1000 1040 1120 1200 1330 1410 1450 1530 1610 1650 1730 1805 1840 1920 2010 2045',1),
  service('ujina2',['切串西沖','宇品'],ujina,49,11,27,
    '710 740 810 840 920 1000 1040 1120 1200 1330 1410 1450 1530 1610 1650 1730 1805 1840 1920 2000 2055 2130',-1),
  service('kure',['小用','呉'],koyo,52,12,20,
    '625 647 715 740 810 835 900 925 950 1015 1040 1130 1155 1220 1245 1422 1447 1512 1535 1600 1625 1650 1745 1810 1835 1900'),
  service('tenno',['天応','切串吹越'],[[132.5083,34.2915],[132.499,34.2928],[132.489,34.2928],[132.4845,34.2912],[132.4836,34.2896]],45,11,12,
    '545 602 620 637 655 712 730 747 805 822 900 917 1000 1017 1100 1117 1200 1217 1300 1317 1415 1432 1530 1547 1630 1647 1705 1722 1755 1812 1830 1847 1910 1927 2025 2042')
];

function sailing(t){
  const {departures,id}=t.etajima;
  const date=new Date((t.localClock-t.sec)*1000),day=date.getUTCDay();
  const skipEarly=id==='tenno'&&(day===0||day===6);
  const skipLate=id==='ujina2'&&(day===0||(date.getUTCMonth()===11&&date.getUTCDate()===31));
  const first=skipEarly?2:0,n=departures.length-(skipLate?2:0);
  let i=first;
  while(i<n&&departures[i].at+departures[i].duration<=t.sec)i++;
  return i<n?departures[i]:{...departures[0],at:DAY+departures[0].at};
}
function point(line,d){
  let i=1;
  while(i+1<line.length&&line[i].d<d)i++;
  const a=line[i-1],b=line[i],s=(d-a.d)/(b.d-a.d);
  return {x:a.x+s*(b.x-a.x),z:a.z+s*(b.z-a.z)};
}

// Use the existing give-way model's effective travel time. Delays are kept
// on the ship's own clock, so a late boat cannot jump to its scheduled fix.
export function stepEtajima(t,dt){
  t.localClock+=dt;
  const previous=t.sec;
  t.sec=t.localClock%DAY;
  if(!t.trip||previous>t.sec||t.sec>=t.trip.at+t.trip.duration)t.trip=sailing(t);
  const {dir,at,duration}=t.trip,{end,line,ports,slot}=t.etajima;
  t.dir=dir;t.wait=Math.max(0,at-t.sec);
  const dest=ports[dir>0?1:0];
  if(t.destination!==dest){
    t.destination=dest;t.name=t.spec.name+' → '+dest+'（模擬）';
  }
  // Linear ramps over 6% of the trip at either end, exactly integrated.
  const u=Math.max(0,Math.min(1,(t.sec-at)/duration)),r=.06;
  const f=u<r?u*u/(2*r):u>1-r?1-r-(1-u)**2/(2*r):u-r/2;
  t.speed=end/duration*Math.min(1,u/r,(1-u)/r)/(1-r);
  t.d=end*(dir>0?f/(1-r):1-f/(1-r));
  const p=point(line,t.d);
  const a=point(line,Math.max(0,t.d-50)),b=point(line,Math.min(end,t.d+50));
  const h=Math.atan2(b.x-a.x,a.z-b.z);
  const offshore=Math.min(1,t.d/230,(end-t.d)/230);
  const shift=slot?32*(dir*offshore+slot*(1-offshore)):0;
  t.x=p.x+shift*Math.cos(h);t.z=p.z+shift*Math.sin(h);
  t.heading=h+(dir<0?Math.PI:0);
  t.dx=t.speed*Math.sin(t.heading);t.dz=-t.speed*Math.cos(t.heading);
}
export function etajimaTraffic(own,epoch,clearance=1000*METRES_PER_YARD){
  return etajimaLines.flatMap((line,i)=>{
    const {id,ports,length,beam}=line;
    const spec={name:ports.join('・')+'フェリー',model:'ferry',variant:i%2,length,beam,maxKnots:13};
    const t={id:'etajima-'+id,active:true,exercise:true,spec,line:line.line,etajima:line,
      localClock:epoch/1000+9*3600,checkIn:0};
    stepEtajima(t,0);
    return Math.hypot(t.x-own.x,t.z-own.z)>clearance+1e-6?[t]:[];
  });
}
