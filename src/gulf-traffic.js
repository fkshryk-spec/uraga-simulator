// Anonymous simulated traffic, not a ship tracking display. Routing, positions
// and timings below are illustrative. Never fuse this stream with navigation AIS.
import {chart,offset,move,rad,kt} from './north-voyage.js';
import {isLand,nearestShore,shoreCrosses} from './north-land.js';
import {routes} from './north-routes.js';
import westLanes from './aden-lanes.json' with {type:'json'};
import sectors from './hormuz-lanes.json' with {type:'json'};
const observed=new WeakMap();
const group=(model,length,beam)=>({id:model,model,length,beam});
const oil=group('tanker',245,44),product=group('tanker',175,31.6),gas=group('lng',289,48),
  box=group('cargo',240,35),freight=group('generalCargo',112,19),bulk=group('bulk190',188,30),
  dhow=group('dhow',19,5.3),skiff=group('skiff',9,2.6);
const roster=[oil,freight,box,gas,bulk,product,box,oil,freight,product,bulk,gas,box,product,oil,freight];
const wrap=v=>(v%360+540)%360-180;
const path=(p)=>chart({points:p});
const lanes=()=>['me','me-in'].map(id=>chart(routes.find(t=>t.id===id)));
const inside=(lon,lat)=>{
  const points=sectors.separation[0];
  if(lon<55.5||lon>57||lat<25.4||lat>26.9)return false;
  let hit=false;
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[a,b]=points[i];
    if((lat<y)!==(lat<b)&&lon<x+(lat-y)*(a-x)/(b-y))hit=!hit;
  }
  return hit;
};
const delta=(a,b)=>({lon:b.lon-a.lon,lat:b.lat-a.lat});
function pointAlong(t,d,side=0){
  d=Math.min(t.length,Math.max(0,d));
  const centre=t.position(d),r=Math.min(500,d,t.length-d);
  const h=r>1?offset(t.position(d-r),t.position(d+r)).heading:centre.heading;
  if(side===0)return {...centre,heading:h};
  return {...move(centre,Math.cos(h*rad)*side,Math.sin(h*rad)*side),heading:h};
}
function stationOn(t,p){
  let pick=0,best=Infinity;
  for(let i=1;i<t.points.length;i++){
    const a=t.points[i-1],b=t.points[i],q=delta(a,b),r=delta(a,p);
    const f=Math.min(1,Math.max(0,(q.lon*r.lon*.81+q.lat*r.lat)/(q.lon*q.lon*.81+q.lat*q.lat||1)));
    const score=(q.lon*f-r.lon)**2*.81+(q.lat*f-r.lat)**2;
    if(score<best){pick=a.at+f*(b.at-a.at);best=score;}
  }
  return pick;
}
let tracks;
function network(){return tracks??=lanes();}
export const gulfTrip=s=>s?.region==='me'&&(s.id==='me'||s.id==='me-in'||s.id==='me-japan'||s.id==='me-yanbu')&&!s.dock;
export const gulfCount=s=>observed.get(s)?.length||0;
// Broad offshore destinations. They do not represent berths, pilots or waypoints.
const approaches={
  west:[50.44,26.82],nw:[50.63,27.62],southWest:[50.58,26.50],qatar:[51.78,25.94],
  dubai:[55.07,25.37],uae:[53.49,25.05],khor:[56.52,25.37],fujairah:[56.48,25.23],
  sohar:[56.85,24.79],north:[56.31,26.9],ocean:[57.37,25.08]
};
const water=(p,r=140)=>!inside(p.lon,p.lat)&&!isLand(p.lon,p.lat)&&!nearestShore(p.lon,p.lat,r);
function permitted(a,b,margin){
  if(!water(b,margin)||shoreCrosses(a,b,margin))return false;
  const n=Math.ceil(offset(a,b).d/900);
  for(let i=1;i<n;i++)if(inside(a.lon+(b.lon-a.lon)*i/n,a.lat+(b.lat-a.lat)*i/n))return false;
  return true;
}
// Round submitted coordinates to cells before placement, moving points that
// landed on a quay to adjacent open water. Never relocate them to the player.
function clearCell(cell,i,spec,used){
  for(let j=0;j<56;j++){
    const ang=i*1.63+j*2.4,r=j===0?0:155*Math.sqrt(j);
    const p=move(cell,r*Math.sin(ang),r*Math.cos(ang));
    if(!water(p,spec.length*.55+25))continue;
    if(used.some(v=>offset(p,v.origin).d<(v.spec.length+spec.length)/2+110))continue;
    if(offset(p,network()[0].points[0]).d<750)continue;
    return p;
  }
}
function boundPassage(cell,p,spec){
  const list=[[p.lon,p.lat]],limit=spec.length*.52+25;
  const aim=approaches[cell.port];
  if(cell.mode!=='way'||!cell.speed)return;
  function add(point){
    const [lon,lat]=list.at(-1),a={lon,lat};
    if(offset(a,point).d<180)return true;
    if(!permitted(a,point,limit))return false;
    list.push([point.lon,point.lat]);return true;
  }
  if(aim){
    const [lon,lat]=aim;
    // Through traffic must enter the correct directional stream. A blocked
    // leg terminates outside the obstruction rather than crossing dry land.
    const gulf=a=>a.lon<56.36&&a.lat<26.75;
    const otherSide=gulf(p)!==gulf({lon,lat});
    if(otherSide||p.lon>55.83&&p.lat>26.1){
      const t=network()[gulf({lon,lat})?1:0];
      const from=stationOn(t,p),end=stationOn(t,{lon,lat});
      const first=pointAlong(t,Math.min(t.length,from+3500),-380);
      if(end>from&&add(first)){
        for(const a of t.points)if(a.at>from+3500&&a.at<end&&!add(pointAlong(t,a.at,-380)))break;
        if(list.length>1)add(pointAlong(t,end,-380));
      }
    }
    if(!otherSide||list.length>1)add({lon,lat});
  }
  if(list.length===1){
    // Unknown destination. Brief dead reckoning, then wait. No destination
    // names are guessed from VHF, MMSI, speed or a nearby tanker.
    const a=cell.bearing*rad;
    for(let j=0;j<15;j++){
      const d=Math.min(cell.kind==='fish'?3000:11000,cell.speed*kt*1200)*(j+1)/15;
      if(!add(move(p,Math.sin(a)*d,-Math.cos(a)*d)))break;
    }
  }
  return list.length>1?path(list):null;
}
export function placeGulf(s,cells){
  if(!gulfTrip(s))return 0;
  const passages=[];
  for(const cell of cells){
    const i=passages.length;
    const spec=cell.kind==='liquid'?(i%2?product:oil):cell.kind==='fish'?(i%2?skiff:dhow):[bulk,box,freight][i%3];
    const origin=clearCell(cell,i,spec,passages);
    if(s.id==='me-yanbu'&&origin){
      const t=yanbuAxis(),a=stationOn(t,origin);
      if(offset(origin,t.position(a)).d<1850)continue;
    }
    if(origin)passages.push({spec,origin,mode:cell.mode,bearing:cell.bearing,speed:cell.speed,
      track:boundPassage(cell,origin,spec)});
  }
  // Give each simulated ship room to finish its leg. Fixed craft reserve
  // their own cell; a moving craft can slow and wait short of an occupied
  // approach. This preflight runs once, never in the steering update.
  const fixed=passages.filter(v=>!v.track);
  for(const v of passages.filter(v=>v.track)){
    const marks=[...fixed,...passages.filter(q=>q!==v&&q.track&&!fixed.includes(q))];
    let stop=v.track.length;
    for(const q of marks){
      const p=q.track?.position(q.track.length)??q.origin;
      const margin=(v.spec.length+q.spec.length)/2+115;
      for(const point of q.track?[p,q.origin]:[p]){
        const a=stationOn(v.track,point);
        if(a>0&&a<stop+margin&&offset(point,v.track.position(a)).d<margin)stop=Math.min(stop,a-margin);
      }
    }
    if(stop<=200)v.track=null;
    else if(stop<v.track.length)v.track=path([...v.track.points.filter(p=>p.at<stop),v.track.position(stop)].map(p=>[p.lon,p.lat]));
    fixed.push(v);
  }
  observed.set(s,passages);
  return passages.length;
}
function journey(v,sec,k){
  const {spec,origin,mode,bearing,speed,track}=v;
  if(track){
    // Ease to zero over the final 10% (up to ~1 km).
    const coast=Math.min(1100,track.length*.1),left=sec*speed*kt-(track.length-coast);
    const g=Math.max(0,Math.min(1,left/(2*coast)));
    const d=left<0?sec*speed*kt:track.length-coast*(1-g)**2;
    const p=pointAlong(track,d);
    return [p,{...spec,speed:speed*(1-g),navStatus:g===1?1:0}];
  }
  const swing=mode==='moored'?0:mode==='anchor'?11:31;
  const a=sec/440+k*2.17;
  const p=move(origin,swing*Math.sin(a),swing*(Math.cos(a)-.6)*.6);
  return [{...p,heading:bearing+Math.sin(a*.73)*swing*.38},
    {...spec,speed:0,navStatus:mode==='moored'?5:mode==='anchor'?1:0}];
}
// Anchored groups lie off the through route. These slots supplement reception
// gaps and always stay synthetic. No current positions are embedded here.
const roadstead=[
  [50.196,26.669,313,product],[50.206,26.674,327,oil],[50.226,26.686,309,gas],
  [50.212,26.628,335,oil],[50.219,26.623,314,bulk],[50.234,26.639,318,freight],
  [50.258,26.638,300,product],[50.287,26.664,343,box],
  [56.475,25.205,9,oil],[56.482,25.218,20,bulk],[56.497,25.210,12,product],
  [56.466,25.256,13,gas],[56.457,25.25,342,product],[56.478,25.269,341,freight],
  [56.503,25.267,6,oil],[56.5,25.28,13,product],[56.49,25.298,18,bulk],
  [56.472,25.31,4,product],[56.495,25.333,10,box],[56.485,25.375,357,gas]
].map(([lon,lat,bearing,spec])=>({origin:{lon,lat},bearing,mode:'anchor',spec}));
// Main flows follow the direction of each lane. The separation in time
// varies by slot. A slot retains the same hull as it passes the camera.
// Stagger arrivals at the two intersecting simulated tracks in the open
// gulf. Synthetic metre phases, not an offset to the player's position.
const stagger=[2450,950,-1750,0,0,0,-150,100,1650,550,-1000,0,0,0,-500,0];
function shipping(s,range,submit){
  const gap=8600,speed=12,step=speed*kt*s.elapsed;
  for(const [i,t] of network().entries()){
    const base=step+1310+i*1751;
    const centre=stationOn(t,s);
    const a=Math.ceil((centre-range-4150-base)/gap),b=Math.floor((centre+range+4150-base)/gap);
    for(let j=a;j<=b;j++){
      const k=((j+7*i)%16+16)%16;
      const along=base+j*gap+Math.cos(37*k+3*i)*1230+(i?stagger[k]:0);
      if(along<12500||along>t.length-9400)continue;
      const p=pointAlong(t,along,Math.sin(11*k+i)*170-125);
      submit('lane-'+i+'-'+k,p,{...roster[k],speed,navStatus:0});
    }
  }
}

// Illustrative working grounds. +cross is starboard on the outbound game
// line. Select sectors from the historical fishing-density layer, not the
// commercial layer. No precise fishing site or reported vessel is implied.
const grounds=[
  [598800,-3050,dhow,710,315,1640,1.6],
  [605200,-3570,skiff,180,77,1460,0],
  [646700,3580,skiff,158,63,1260,3.7],
  [709800,-3520,skiff,410,143,1250,3.1],
  [731800,-2360,dhow,228,105,2080,4.7],
  [760600,-4610,skiff,162,88,1500,0],
  [803800,2920,dhow,520,345,1900,4],
  [831000,3040,skiff,433,122,1940,2.6],
  [833000,3680,skiff,84,46,1110,2.9],
  [838800,-3090,skiff,460,212,1210,1.8],
  [840100,2050,skiff,300,160,1400,.4],
  [842600,4140,skiff,148,83,830,1]
];
let groundsCache;
function fishing(s,range,submit){
  if(!groundsCache)groundsCache=grounds.map(([d,across,spec,a,b,period,phase])=>{
    const p=pointAlong(network()[0],d,across);
    const th=p.heading*rad;
    return {p,spec,a,b,phase,th,omega:Math.PI*2/period};
  });
  for(const [k,{p,spec,a,b,phase,th,omega}] of groundsCache.entries()){
    if(Math.abs(s.lon-p.lon)*97000>range+a||Math.abs(s.lat-p.lat)*110000>range+a)continue;
    const v=phase+s.elapsed*omega,c=Math.cos(v),d=Math.sin(v);
    const x=a*c*Math.sin(th)+b*d*Math.cos(th),z=-a*c*Math.cos(th)+b*d*Math.sin(th);
    const heading=(p.heading+Math.atan2(b*c,-a*d)/rad+360)%360;
    const speed=omega*Math.hypot(a*d,b*c)/kt;
    submit('coast-'+k,{...move(p,x,z),heading},{...spec,speed,navStatus:0});
  }
}

// The long-distance part has no live inputs. An elapsed-time phase gives
// each hull an independent track even if the player stops or changes speed.
// Keep opposing traffic to port. At Lombok the two traffic lanes run on
// opposite sides of the simulated separation strip.
let japanTrack;
function oceanTraffic(s,range,submit){
  const t=japanTrack??=chart(routes.find(r=>r.id==='me-japan'));
  const centre=Number.isFinite(s.at)?s.at:stationOn(t,s);
  const radius=range+Math.min(100000,offset(t.position(centre),s).d)+7800;
  const limit=Math.min(350000,radius);
  for(const [i,sign]of [1,-1].entries()){
    const speed=i?13.4:12.2;
    const step=(i?13900:29000)+sign*speed*kt*s.elapsed;
    const interval=i?31300:39600;
    const first=Math.ceil((centre-limit-step)/interval);
    for(let j=first;step+j*interval<=centre+limit;j++){
      const k=((j+5*i)%16+16)%16;
      const at=step+j*interval+3200*Math.sin(3.19*k);
      if(at<793000||at>t.length-5900)continue;
      const pos=t.position(at);
      const blend=Math.min(1,Math.max(0,(pos.lat+9.48)/.48),Math.max(0,(-7.9-pos.lat)/.37));
      const strait=pos.lon>115&&pos.lon<116.4?blend:0;
      const side=i?-2130-3520*strait+149*Math.cos(k*2.3):-847+260*strait+107*Math.sin(k);
      const a=pointAlong(t,at,side);
      if(i)a.heading=(a.heading+180)%360;
      if(!water(a,340))continue;
      submit('ocean-'+i+'-'+k,a,{...roster[k],speed,navStatus:0});
    }
  }
}

// Independent centre lines for the two simulated traffic streams. The
// two traffic separation schemes bend, and the IRTC is asymmetric in
// longitude. A constant offset would cross the centre strip at turns.
let redTrack,streams;
const yanbuAxis=()=>redTrack??=chart(routes.find(r=>r.id==='me-yanbu'));
function westStreams(t){
  if(streams)return streams;
  streams=[-1,1].map(dir=>{
    const base=t.points.map((p,i)=>{
      const margin=p.lon<41.5?2850:p.lon<42.76?8150:p.lon<43.6?4350:p.lon<44.85?5290:p.lon<53.2?12450:4300;
      const a=pointAlong(t,p.at,dir<0?-margin:1760);
      return [a.lon,a.lat];
    });
    for(const {outbound,inbound}of westLanes){
      const n=(outbound.length-1)/2;
      for(let i=0;i<n;i++){
        const inner=outbound[i],outer=outbound[2*n-1-i];
        // Pair each boundary cross-section with its route station, never
        // a mutable waypoint number. Outbound traffic stays to starboard
        // of the planned tanker track. Inbound traffic uses its own lane.
        const mx=(inner[0]+outer[0])/2,my=(inner[1]+outer[1])/2;
        const j=t.points.findIndex(p=>Math.abs(p.lon-mx)<.00001&&Math.abs(p.lat-my)<.00001);
        if(j<0)continue;
        const a=dir<0?inbound[n-1-i]:inner,b=dir<0?inbound[n+i]:outer;
        const w=dir<0?.5:.74;
        base[j]=[a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w];
      }
    }
    return {dir,axis:path(base)};
  });
  return streams;
}
const stationGroups=[
  [38.364,23.793,316,product],[38.341,23.796,324,bulk],[38.383,23.766,331,oil],
  [38.406,23.747,315,freight],[38.352,23.822,322,product],[38.332,23.811,323,oil]
].map(([lon,lat,bearing,spec])=>({origin:{lon,lat},bearing,mode:'anchor',spec}));
function redTraffic(s,range,submit,fixes){
  const t=yanbuAxis(),near=Number.isFinite(s.at)?s.at:stationOn(t,s);
  const reach=Math.min(range+10000+offset(t.position(near),s).d,240000);
  if(s.lon<39&&s.lat>23)for(const [j,v] of stationGroups.entries()){
    if(!water(v.origin,310)||fixes.some(q=>offset(q.origin,v.origin).d<650))continue;
    submit('anchored-'+j,...journey(v,s.elapsed,j));
  }
  for(const {dir,axis} of westStreams(t)){
    const along=stationOn(axis,s);
    const speed=dir<0?12.7:13.3,step=(dir<0?7700:19000)+dir*speed*kt*s.elapsed;
    const span=dir<0?26400:33900;
    for(let j=Math.floor((along-reach-step)/span);step+j*span<=along+reach;j++){
      const k=((j+dir*5)%16+16)%16;
      const at=step+j*span+1450*Math.sin(k*3.63);
      if(at<37000||at>axis.length-8700)continue;
      const a=pointAlong(axis,at,dir<0?-110*Math.cos(k*3):135*Math.sin(k));
      if(!water(a,320))continue;
      if(dir<0)a.heading=(a.heading+180)%360;
      submit('red-'+dir+'-'+k,a,{...roster[k],speed,navStatus:0});
    }
  }
  // Small working craft off the simulated cargo lane, no individual vessel data.
  for(const [j,idx]of [6,11,19,23,25,28,29,31].entries()){
    const centre=t.points[idx];if(Math.abs(near-centre.at)>range+6900)continue;
    for(let k=0;k<3;k++){
      const f=(s.elapsed/850+k*2.3+j),side=2550+1180*k+470*Math.cos(f);
      const a=pointAlong(t,centre.at+1370*Math.sin(f)+k*1070,side);
      if(!water(a,280))continue;
      a.heading=(a.heading+Math.atan2(-470*Math.sin(f),1370*Math.cos(f))/rad+360)%360;
      submit('skiff-'+j+'-'+k,a,{...(k===1?skiff:dhow),speed:Math.hypot(1370*Math.cos(f),470*Math.sin(f))/(850*kt),navStatus:0});
    }
  }
}
export function gulfTraffic(s,show,range=8600){
  if(!gulfTrip(s))return;
  const fixes=observed.get(s)??[];
  function submit(key,p,spec){
    if(Math.abs(p.lat-s.lat)*110000>range||Math.abs(p.lon-s.lon)*97000>range)return;
    const d=offset(s,p);
    if(d.d<=range&&!isLand(p.lon,p.lat))show(key,spec,p,d);
  }
  if(s.id==='me-japan'){
    if(s.at>=780000||range>24000||s.lon>57.95)oceanTraffic(s,range,submit);
    if(s.lon>58&&range<100000)return;
  }
  for(const [k,v] of fixes.entries()){
    if(!v.track&&(Math.abs(s.lon-v.origin.lon)*97000>range+100||Math.abs(s.lat-v.origin.lat)*110000>range+100))continue;
    submit('cell-'+k,...journey(v,s.elapsed,k));
  }
  if(s.id==='me-yanbu')return redTraffic(s,range,submit,fixes);
  for(const [k,v] of roadstead.entries()){
    if(Math.abs(s.lon-v.origin.lon)*97000>range+100||Math.abs(s.lat-v.origin.lat)*110000>range+100)continue;
    if(fixes.length&&fixes.some(q=>Math.abs(q.origin.lon-v.origin.lon)<.01&&offset(q.origin,v.origin).d<650))continue;
    submit('anchor-'+k,...journey(v,s.elapsed,k));
  }
  fishing(s,range,submit);
  shipping(s,range,submit);
}
