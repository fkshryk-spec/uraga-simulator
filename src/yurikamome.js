// Estimated train positions. Derived from the two terminal station tables
// and official scheduled travel times, not a feed of observed train fixes.
// See docs/ariake-rail.md. Times below are service-day minutes from JST 00:00.
export const stationMinutes=[0,1,4,6,7,13,15,17,19,21,23,25,27,29,30,32];
// Published times are rounded to minutes. Reallocate eight seconds from
// each neighbour to the 0.8 km Hinode – Shibaura leg to avoid a speed spike.
const stationSeconds=stationMinutes.map((m,i)=>m*60+(i===3?-8:i===4?8:0));
const weekdays=[
  [2,8,14,17,17,14,12,13,11,12,12,15,17,17,14,12,12,9,7,3],
  [4,8,13,17,17,14,11,12,12,12,13,12,17,15,15,14,12,9,7,3]
];
const weekends=[
  [2,8,9,12,13,15,15,15,15,16,14,15,15,15,12,12,12,9,7,3],
  [4,8,8,12,15,15,15,15,16,14,15,15,15,15,14,12,12,9,7,3]
];
function service(counts,reverse,weekend){
  const starts=[];
  const peak=reverse?(weekend?[1113,1134,1153,1197]:[585,606,1164,1182,1203,1223]):
    weekend?[]:[597,609,625,1088,1109];
  const local=reverse?[...peak,1298,1352,1367,1407,1433,1445,1458,1472]:
    [...peak,1303,1321,1400,1412,1440,1450,1460];
  // Preserve the first and last departures and interpolate daytime service
  // at the observed hourly frequencies. Terminating trains stop at U12.
  const edges=reverse?{5:[15,33,43,52],23:[2,12,22,27,32,43,53],24:[5,18,32]}:
    {5:[45,55],23:[4,13,20,27,32,40,50],24:[0,10,20]};
  counts.forEach((n,i)=>{
    const h=i+5;
    const minutes=edges[h]??Array.from({length:n},(_,j)=>Math.round((j+.5)*60/n));
    const partial=new Set();
    for(const t of local)if(Math.floor(t/60)===h){
      const index=minutes.reduce((k,m,j)=>Math.abs(m-t%60)<Math.abs(minutes[k]-t%60)?j:k,0);
      partial.add(index);
    }
    minutes.forEach((m,j)=>starts.push({start:(h*60+m)*60,reverse,terminal:partial.has(j)?11:reverse?0:15}));
  });
  return starts;
}
const services=[weekdays,weekends].map((days,weekend)=>days.flatMap((counts,back)=>service(counts,!!back,weekend)));
const dwell=15;
export function yuriPosition(stops,run,elapsed){
  const dir=run.reverse?-1:1,origin=run.reverse?15:0;
  if(elapsed<0)return;
  for(let i=origin;i!==run.terminal;i+=dir){
    const j=i+dir,seconds=Math.abs(stationSeconds[j]-stationSeconds[i]);
    const duration=seconds-dwell,t=elapsed;
    if(t<duration){
      const start=stops[i].s,end=stops[j].s,ramp=12;
      const speed=(end-start)/(duration-ramp);
      if(t<ramp)return start+speed*t*t/(2*ramp);
      if(t>duration-ramp)return end-speed*(duration-t)**2/(2*ramp);
      return start+speed*(t-ramp*.5);
    }
    if(t<seconds)return stops[j].s;
    elapsed-=seconds;
  }
}

export function operatingTrains(epoch,stops,draw){
  const local=(epoch/1000+9*3600),date=Math.floor((local-3*3600)/86400);
  const day=(date+4)%7,seconds=local-date*86400;
  for(const run of services[day===0||day===6?1:0]){
    const elapsed=seconds-run.start;
    if(elapsed<0||elapsed>=1920)continue;
    const position=yuriPosition(stops,run,elapsed);
    if(position!==undefined)draw(position,run.reverse?-1:1);
  }
}

// The loop rises to the existing bridge model's lower deck. Distances are
// measured from the first track node, not the first platform midpoint.
export function yuriHeight(s){
  const fraction=Math.max(0,Math.min(1,(s-3120)/1380,(6360-s)/990));
  return 18+36.5*fraction;
}
