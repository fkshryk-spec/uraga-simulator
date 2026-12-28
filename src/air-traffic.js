import {project,unproject} from './coordinates.js';
import {KNOT} from './units.js';
import {airportAxes} from './airport-axes.js';
import {airUrl,civilFixes} from './civil-adsb.js';
import {inTokyoBay,tokyoSource,readTokyoFeed,refreshMs,staleMs} from './tokyo-air.js';
import {hanedaConfig,hanedaPlan,hanedaPassage,matchHaneda,followHaneda} from './haneda-traffic.js';

// Tokyo Bay uses the shared feed. Other areas retain departure snapshots.
// This optional scenery never controls navigation or contact avoidance.
const rad=Math.PI/180,tau=Math.PI*2;
const states=new WeakMap();
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const wrap=h=>(h%tau+tau)%tau;
const difference=h=>Math.atan2(Math.sin(h),Math.cos(h));
export const airReferences=[
  ['ADS-B © adsb.lol contributors','https://www.adsb.lol/docs/open-data/api'],
  ['ODbL 1.0','https://opendatacommons.org/licenses/odbl/1-0/'],
  ['OurAirports · public domain','https://ourairports.com/data/'],
  ['国土交通省・羽田 飛行経路','https://www.mlit.go.jp/koku/haneda/action/'],
  ['東京航空局・羽田空港離着陸経路図','https://www.cab.mlit.go.jp/tcab/files/kankyo150505.pdf'],
  ['成田国際空港・飛行コース','https://www.narita-airport.jp/ja/company/csr/story/course/']
];

function localFrame(sim){
  const origin=unproject(sim.own),x=sim.own.x,z=sim.own.z;
  const ref=project(origin.lon,origin.lat);
  const kx=111320*Math.cos(origin.lat*rad);
  const convert=sim.west?.route?.chart?.toLocal;
  const local=(lon,lat)=>{
    if(convert)return convert(lon,lat);
    const point=project(lon,lat);
    if(Math.hypot(point.x-x,point.z-z)<150000&&Math.hypot(ref.x-x,ref.z-z)<1000)return point;
    // Different scenarios can occupy disjoint local planes at the same port.
    return {x:x+(lon-origin.lon)*kx,z:z+(origin.lat-lat)*111000};
  };
  const axes=[];
  for(const [airport,rwy,a,b,c,d,len,elev] of airportAxes){
    if(Math.abs(b-origin.lat)>1||Math.abs(a-origin.lon)*kx>110000)continue;
    const p=local(a,b),q=local(c,d),range=Math.hypot(p.x-x,p.z-z);
    if(range>100000)continue;
    axes.push({airport,rwy,p,q,elev,len,range,heading:wrap(Math.atan2(q.x-p.x,p.z-q.z))});
  }
  return {axes,origin,local,x,z};
}

function direction(axis,reverse){
  const h=wrap(axis.heading+(reverse?Math.PI:0));
  return {...axis,heading:h,ux:Math.sin(h),uz:-Math.cos(h),start:reverse?axis.q:axis.p};
}

// Civil approaches from runway axes, not timetable, ATC clearances or SIDs.
// Northern and southern configurations deliberately simplified. At Narita
// retain the extended runway centre line through the simulated initial climb.
function setFlightPlan(frame,sim){
  const wind=sim.feed?.weather?.from??0;
  const config=hanedaConfig(wind,sim.epoch+sim.time*1000,sim.feed?.weather?.visibility??20000);
  if(frame.config===config&&frame.plannedAxes===frame.axes)return;
  frame.config=config;frame.plannedAxes=frame.axes;
  frame.haneda=hanedaPlan(frame,config,direction);
  const groups=[...frame.haneda].sort((a,b)=>Number(b.outbound)-Number(a.outbound));
  for(const a of frame.axes){
    if(a.airport==='RJTT'||a.range>48000&&a.airport!=='RJAA')continue;
    const outbound=groups.some(g=>g.airport===a.airport);
    const reverse=Math.cos(a.heading-wind*rad)<0,phase=outbound?18:-28;
    const h=direction(a,reverse);
    const bend=a.airport==='RJAA'?0:.012;
    groups.push({...h,outbound,bend,phase,slot:145+groups.length*12});
  }
  frame.plan=groups;
  for(const f of frame.fixes)f.haneda=matchHaneda(frame.haneda,f);
}

// Displacement along a straight leg and then a circular arc, tangent at the
// join. Turn rate is in rad/s for visual banking. Speed is horizontal m/s.
function path(axis,distance,speed,curve,rate){
  const h=axis.heading;
  let dx=axis.ux*distance,dz=axis.uz*distance,heading=h;
  if(curve>0&&rate){
    const a=Math.min(curve,38);
    const tail=Math.max(0,curve-38);
    heading=wrap(h+a*rate);
    dx+=speed*((Math.cos(h)-Math.cos(heading))/rate+tail*Math.sin(heading)-curve*axis.ux);
    dz+=speed*((Math.sin(h)-Math.sin(heading))/rate-tail*Math.cos(heading)-curve*axis.uz);
  }
  return {x:axis.start.x+dx,z:axis.start.z+dz,heading,speed,
    turn:curve>0&&curve<38?rate*Math.min(1,curve/3,(38-curve)/3):0};
}
function passage(axis,seconds,index){
  if(axis.airport==='RJTT')return hanedaPassage(axis,seconds,index);
  const small=axis.len<1900;
  const type=small?'turbo':index%5===2?'wide':'narrow';
  const code=type==='turbo'?'AT76':type==='wide'?'B789':'A320';
  const speed=small?58:type==='wide'?78:72,base=axis.elev+(small?2:type==='wide'?4.6:3.04);
  if(!axis.outbound){
    if(seconds>23||seconds< -345)return null;
    // Touchdown approx. 290 m beyond threshold, then progressive rollout.
    const q=Math.max(seconds,0),d=290+seconds*speed-.5*2.2*q*q;
    const y=base+Math.max(0,-seconds*speed*.052);
    return {...path(axis,d,speed-2.2*q,0,0),y,agl:y-axis.elev,climb:seconds<0?-speed*.052:0,type,code};
  }
  if(seconds< -31||seconds>325)return null;
  const d0=speed*31/2;
  const d=seconds<0?d0*(1+seconds/31)**2:d0+speed*seconds;
  const h=path(axis,d,seconds<0?speed*(1+seconds/31):speed,seconds-21,axis.bend);
  const y=base+Math.max(0,seconds)*speed*.1;
  return {...h,y,agl:y-axis.elev,climb:seconds>0?speed*.1:0,type,code};
}
function synthetic(state,time,center=state){
  const result=[];
  for(const axis of state.plan){
    const clock=axis.phase+time;
    const slot=Math.floor(clock/axis.slot);
    for(const offset of [0,1,-1,2,-2,3,-3,4,-4,5]){
      const i=slot+offset;
      const p=passage(axis,clock-i*axis.slot,Math.abs(i));
      if(p)result.push(p);
    }
  }
  const nearby=state.plan.some(a=>a.range<20000);
  const flybys=nearby?[]:[['narrow','B738',.5,155,1800,620],['wide','B789',-2,207,3800,-2200],
    ['prop','C172',2.1,51,650,1700],['business','C56X',-1.35,160,2700,4800],
    ['heli','EC35',.97,54,320,-4500],['quad','A388',2.7,228,6800,7200]];
  for(let i=0;i<flybys.length;i++){
    const [type,code,h,speed,y,offset]=flybys[i],d=((time*speed+18500+i*7300)%40000)-20000;
    result.push({type,code,y,speed,heading:wrap(h),climb:0,turn:0,
      x:center.x+Math.sin(h)*d+Math.cos(h)*offset,z:center.z-Math.cos(h)*d+Math.sin(h)*offset});
  }
  return result;
}

function matchApproach(frame,fix){
  if(fix.y>1500||fix.speed>130)return null;
  let best=null,cost=Infinity;
  for(const axis of frame.axes){
    if(axis.airport==='RJTT'&&frame.haneda?.length)continue;
    const a=direction(axis,Math.cos(axis.heading-fix.track)<0);
    const dx=fix.x-a.start.x,dz=fix.z-a.start.z;
    const cross=dx*a.uz-dz*a.ux,along=dx*a.ux+dz*a.uz;
    if(Math.abs(cross)>450||along< -20000||along>14000||fix.y<axis.elev||
       Math.abs(difference(a.heading-fix.track))>rad*12)continue;
    if(fix.climb<0&&along>400||fix.climb>0&&along<0)continue;
    const score=Math.abs(cross)+Math.abs(along)*.01;
    if(score<cost){best={...a,along,cross};cost=score;}
  }
  return best;
}

export function projectedFixes(frame,fixes,range=90000){
  return fixes.flatMap(f=>{
    if(![f.lon,f.lat,f.feet,f.knots,f.track,f.heading,f.fpm].every(Number.isFinite)||
       !['turbo','narrow','wide','quad'].includes(f.type))return [];
    const p=frame.local(f.lon,f.lat);
    if(Math.hypot(p.x-frame.x,p.z-frame.z)>range)return [];
    const fix={...p,y:f.feet*.3048,speed:f.knots*KNOT,heading:f.heading*rad,
      track:f.track*rad,climb:f.fpm*.3048/60,turn:0,type:f.type,code:f.code,age:f.age??0};
    const haneda=matchHaneda(frame.haneda,fix);
    return [{...fix,haneda,axis:haneda?null:matchApproach(frame,fix)}];
  });
}

function extrapolate(f,t){
  if(f.haneda)return followHaneda(f,t);
  // Exactly the snapshot position, altitude, speed, reported true heading
  // (or ground track if absent) at t=0. Subsequent motion is an estimate.
  const {axis:a,speed,track}=f;
  const y=f.y+t*f.climb;
  if(y<=(a?.elev??0)+1)return null;
  if(!a||t===0)return {...f,x:f.x+t*speed*Math.sin(track),z:f.z-t*speed*Math.cos(track),y};
  const duration=clamp(Math.abs(a.cross)/speed*6,8,40);
  const u=Math.min(1,t/duration),blend=u*u*(3-2*u);
  const x=f.x+a.ux*t*speed-a.uz*blend*a.cross;
  const z=f.z+a.uz*t*speed+a.ux*blend*a.cross;
  return {...f,x,z,y,heading:wrap(f.heading+blend*difference(a.heading-f.heading)),
    turn:6*u*(1-u)*difference(a.heading-f.heading)/duration};
}

// A static JSON file on its own branch. No per-player requests to the
// upstream ADS-B API, and no timers survive switching scenes. Poll only
// while playing, with a two-minute minimum interval on a delayed update.
function refreshTokyo(sim,state){
  state.loading=true;
  state.ready=(async()=>{
    const now=state.clock();
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500);
    try{
      const url=tokyoSource+'?slot='+Math.floor(now/refreshMs);
      const request=state.request; // Native fetch requires a Window receiver or a bare call.
      const response=await request(url,{credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer',
        signal:controller.signal,redirect:'error'});
      if(!response.ok)throw Error('Flight data unavailable');
      const feed=readTokyoFeed(await response.json(),state.clock());
      if(!feed)throw Error('Invalid, stale or missing flight data');
      state.fixes=projectedFixes(state,feed.civil,155000);
      state.observedAt=feed.observedAt;
    }catch{
      state.fixes=[];state.observedAt=null;
    }finally{
      clearTimeout(timer);
      const done=state.clock();
      state.next=Math.max(done+120000,(state.observedAt??done)+refreshMs);
      state.loading=false;state.resolved=true;
    }
    flightPositions(sim);
    return sim.airSource;
  })();
  return state.ready;
}

export function startFlights(sim,request=globalThis.fetch,clock=Date.now){
  if(states.has(sim))return states.get(sim).ready;
  const frame=localFrame(sim);
  const state={...frame,started:sim.time||0,fixes:[]};
  setFlightPlan(state,sim);
  states.set(sim,state);
  Object.defineProperties(sim,{
    flights:{configurable:true,enumerable:false,writable:true,value:synthetic(state,0)},
    airSource:{configurable:true,enumerable:false,writable:true,value:'pending'}
  });
  if(inTokyoBay(frame.origin)){
    Object.assign(state,{tokyo:true,request,clock,next:0,observedAt:null});
    return refreshTokyo(sim,state);
  }
  state.ready=(async()=>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500);
    const {lat,lon}=frame.origin;
    const local=globalThis.location?.hostname==='127.0.0.1';
    const url=local?'/api/civil-flights?lat='+lat.toFixed(2)+'&lon='+lon.toFixed(2):airUrl(lat,lon);
    try{
      const r=await request(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
      if(!r.ok)throw Error('ADS-B unavailable');
      const data=await r.json();
      const filtered=local&&Array.isArray(data.civil)?data.civil:civilFixes(data);
      state.fixes=projectedFixes(frame,filtered);
    }catch{state.fixes=[];}
    finally{clearTimeout(timer);}
    state.resolved=true;
    sim.flights=flightPositions(sim);
    return sim.airSource;
  })();
  return state.ready;
}

export function flightPositions(sim){
  const state=states.get(sim);
  if(!state)return [];
  setFlightPlan(state,sim);
  const t=Math.max(0,(sim.time||0)-state.started);
  let fixes=[];
  if(state.tokyo){
    const now=state.clock();
    state.lastDraw=now;
    const near=inTokyoBay(unproject(sim.own));
    if(near&&!state.loading&&now>=state.next)refreshTokyo(sim,state);
    const elapsed=Math.max(0,now-state.observedAt);
    // A 1000x ocean crossing or a replay must not turn the last civil
    // report into a fictional long-range flight. Use its real age.
    if(near&&state.observedAt!=null&&elapsed<staleMs){
      for(const f of state.fixes){
        const p=extrapolate(f,elapsed/1000+f.age);
        if(p&&p.y<17000&&Math.hypot(p.x-sim.own.x,p.z-sim.own.z)<90000)fixes.push(p);
      }
    }
  }else if(t<=180&&state.fixes.length)fixes=state.fixes.map(f=>extrapolate(f,t)).filter(Boolean);
  // Long charts share the voyage projection for both air and surface features.
  // Refresh scenery locally, never fetch again when crossing a scenery cell.
  if(!fixes.length&&Math.hypot(sim.own.x-state.x,sim.own.z-state.z)>8000){
    Object.assign(state,localFrame(sim));
    setFlightPlan(state,sim);
  }
  sim.airSource=fixes.length?'adsb':state.resolved?'sample':'pending';
  sim.flights=fixes.length?fixes:synthetic(state,t,sim.west?.route?.chart?.toLocal?sim.own:state);
  return sim.flights;
}

export function airStatus(sim,tr){
  const state=states.get(sim);
  // The scene renderer also calls flightPositions. Keep the optional chart
  // and the status live when the renderer is hidden or in chart mode.
  const now=state?.tokyo?state.clock():0;
  if(state?.tokyo&&state.resolved&&(now-state.lastDraw>=1000||now<state.lastDraw))flightPositions(sim);
  if(sim.airSource==='adsb'){
    if(state?.tokyo){
      const minutes=Math.max(0,Math.floor((now-state.observedAt)/60000));
      return tr('航空機は'+minutes+'分前の実データから推算','Aircraft estimated from data '+minutes+' min ago');
    }
    return tr('航空機 · ADS-B初期位置／以後は推定','Aircraft · ADS-B fixes, extrapolated');
  }
  return sim.airSource==='pending'?tr('航空機 · 照会中','Aircraft · loading'):tr('架空航空機 · 姿勢は推定','Simulated aircraft · estimated attitude');
}

