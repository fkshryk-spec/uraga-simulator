// Bisan Seto VTS 通航ガイド §§1–3 and 位置通報ライン.
// https://www6.kaiho.mlit.go.jp/bisan/info/tab/kouhou.htm
// Exercise advice only. This never calls a real station or changes the helm.
import {KNOT} from './units.js';
import {approaching} from './jp-route-status.js';
import {timeFmt} from './coordinates.js';
import {seaConditions} from './weather.js';
import {bisanGeometry,inBisanArea,inLane,inside,segmentCut} from './bisan-geometry.js';
export {inBisanArea,inBisanLane} from './bisan-geometry.js';

const routes=new Set(['bisan','akashiKure','okayama','mizushima','tamashima','uno','takamatsu']);
export const bisanRoute=mode=>routes.has(mode);
const toPort=mode=>mode==='mizushima'||mode==='tamashima';
const copy=en=>(ja,eng)=>en?eng:ja;
const signs={
  N:['北航','N traffic'],S:['南航','S traffic'],I:['入航','inbound'],O:['出航','outbound'],F:['自由','free'],
  XI:['入航予定','inbound soon'],XO:['出航予定','outbound soon'],XF:['自由予定','free soon'],
  Xf:['禁止予定','closing'],X:['禁止','closed']
};
export function signalAdvice(code,{length,inbound,inner=false,permission=false},en=false){
  const tr=copy(en),large=length>=70,giant=length>=200;
  let wait=false,rule;
  switch(code){
    case 'N': case 'S':
      wait=large&&!giant&&inbound!==(code==='N');
      rule=(code==='N'?tr('南航','S-bound '):tr('北航','N-bound '))+tr('70m以上の非巨大船は航路外待機','70–<200m wait outside');
      break;
    case 'I':case 'O':
      wait=large&&inbound!==(code==='I')&&!permission;
      rule=code==='I'?tr('70m以上の出航船は停止待機※','Outbound ≥70m stop and wait*'):
        tr('70m以上の入航船は出航船を避け航路外待機※','Inbound ≥70m keep clear and wait outside*');
      break;
    case 'F':
      wait=giant;
      rule=tr('200m以上は入航待機・出航停止','≥200m wait outside or stop before leaving');
      break;
    case 'XI':case 'XO':case 'XF':
      wait=!inner&&large&&!permission;
      rule=tr('航路外の70m以上は待機※・航行中は続航','Outside ≥70m wait* · inside continue');
      break;
    case 'Xf':
      wait=!inner;
      rule=tr('航路外は全船待機・航行中は続航','All outside wait · inside continue');
      break;
    case 'X':
      wait=!permission;
      rule=tr('全船入出航禁止※','No entry or departure*');
      break;
    default:return {wait:false,text:''};
  }
  const display=code==='Xf'?tr('X点滅','X flashing'):code==='X'?tr('X点灯','X steady'):code;
  return {wait,text:display+' '+tr(...signs[code])+' · '+rule};
}

function guidance(spec,{visibility,night},en){
  const tr=copy(en),warn=[];
  // A tanker hull by itself does not identify its cargo or loaded status.
  const dangerous=spec.dangerousCargo;
  const special=spec.specialDangerousCargo||dangerous&&(spec.grossTonnage??spec.gt)>=(spec.liquefiedGas?25000:50000);
  if(visibility<=2000&&(spec.length>=200||special||spec.towLength>=200)||
    visibility<=1000&&(spec.length>=160||dangerous)){
    warn.push((visibility<=1000?tr('視程1,000m以下','Visibility ≤1,000m'):tr('視程2,000m以下','Visibility ≤2,000m'))+
      tr('・航路外待機指示の対象',' · May be told to wait outside'));
  }
  if(night&&spec.length>=200)warn.push(tr('巨大船は昼間通航の指導','Daylight passage advised for ≥200m'));
  return warn;
}
export function bisanLaunch(mode,spec,conditions={},en=false){
  if(!bisanRoute(mode)||!spec)return '';
  const tr=copy(en),items=guidance(spec,conditions,en);
  if(toPort(mode)&&spec.length>=70)items.push(tr('水島・70m以上は管制信号に注意（※港長指示の例外あり）','Mizushima ≥70m · check signals (*harbour master exemptions)'));
  if(spec.length>=50)items.push(tr('50m以上・航路航行と情報聴取義務','≥50m follow lanes and monitor VTS'));
  return items.join(' ／ ');
}

// Exercise geometry: classify crossings by course relative to the nearest
// centreline leg. The 45° classifier is not a statutory angle. At junctions
// choose the lane aligned with the vessel, not the first polygon in a list.
function relation(lane,ship){
  const {axis}=lane;
  let dist=Infinity,along=0,side=0,abeam=false;
  for(let i=1;i<axis.length;i++){
    const a=axis[i-1],b=axis[i],dx=b.x-a.x,dz=b.z-a.z,x=ship.x-a.x,z=ship.z-a.z;
    const len=Math.hypot(dx,dz),t=(x*dx+z*dz)/len**2,c=Math.min(1,Math.max(0,t));
    const d=Math.hypot(x-c*dx,z-c*dz);
    if(d>=dist)continue;
    dist=d;
    abeam=t>=0&&t<=1;
    along=(dx*Math.sin(ship.heading)-dz*Math.cos(ship.heading))/len;
    side=(dx*z-dz*x)/len;
  }
  return {lane,dist,along,side,abeam};
}
function location(g,ship,approach=false){
  let best,nearest;
  for(const lane of g.lanes){
    if(inLane(lane,ship)){
      const fit=relation(lane,ship);
      if(!best||Math.abs(fit.along)>Math.abs(best.along))best=fit;
    }else if(approach&&!best){
      const fit=relation(lane,ship);
      // This is an advisory proximity band, not a definition of legal waters.
      if(fit.abeam&&fit.dist<1500&&Math.abs(fit.along)>.82&&(!nearest||fit.dist<nearest.dist))nearest=fit;
    }
  }
  if(!best)return {near:nearest?.lane};
  const {lane,along,side}=best;
  const cross=lane.id!=='mizushimaInner'&&Math.abs(along)<Math.SQRT1_2;
  return {lane,along,side,cross,limit:!cross&&lane.limited?.(ship)?12:null};
}
function firstGate(g,a,b){
  let earliest;
  for(const {label,points} of g.reportLines){
    for(let i=1;i<points.length;i++){
      const t=segmentCut(a,b,points[i-1],points[i]);
      if(t!==null&&(!earliest||t<earliest.t))earliest={label,t};
    }
  }
  return earliest;
}

// Deterministic traffic exercise, not reception of actual signals. The lead
// interval and flash cadence are illustrative. No authority or clearance
// is inferred from AIS. The four observed locations are charted separately.
const innerLane=g=>g.lanes.at(-1);
function demand(g,sim){
  const m=g.byId.mizushima,port=innerLane(g);
  let outer='',request='F',north=false,south=false;
  const check=(b,own)=>{
    if(!(b?.spec?.length>=200)||b.active===false||!inBisanArea(b))return;
    const inner=inLane(port,b),fit=relation(m,b);
    const approach=fit.dist<1300&&Math.abs(fit.along)>.7;
    const axial=inLane(m,b)&&Math.abs(fit.along)>=Math.SQRT1_2;
    if(!inner&&!axial&&!approach)return;
    const inbound=inner?Math.cos(b.heading)>=0:fit.along<0;
    if(!inner){
      if(!outer||!own)outer=inbound?'N':'S';
      if(!own){if(inbound)north=true;else south=true;}
    }
    if(inner||inbound)request=inbound?'I':'O';
  };
  check(sim.own,true);
  for(const b of sim.traffic??[])check(b,false);
  // In this exercise an opposing giant pair prompts a simulated closure.
  // Neither the timing nor the trigger is an instruction by a real VTS.
  if(sim.west?.bisanClosed||north&&south)request='X';
  return {outer,request,north,south};
}
function control(g,sim){
  const v=sim?.west;
  if(!v)return {outer:'',port:'F'};
  const t=sim.time??0;
  // Keep control state out of exported voyage files; reconstruct it on replay.
  let state=signals.get(sim);
  if(!state||t<state.at||t>=state.at+1||v.bisanClosed!==state.close){
    const next=demand(g,sim);
    const change=state&&t>=state.at&&state.request===next.request?state.change:t;
    state={...next,at:t,change,close:v.bisanClosed};
    signals.set(sim,state);
  }
  const change=t-state.change<15&&(state.change>0||state.request!=='F');
  const port=change?(state.request==='X'?'Xf':'X'+state.request):state.request;
  return {...state,port};
}
const signals=new WeakMap();
export function bisanOverlays(sim,en=false){
  const g=bisanGeometry();
  if(!g)return {lines:[],stations:[]};
  const {outer,port}=control(g,sim);
  const beat=Math.floor((sim?.time??0)*2)%4;
  const stations=g.sites.map((site,i)=>{
    const code=i<3?outer:port,display=code==='X'?'X':beat%2?'':code[beat===2&&code.length===2&&code!=='Xf'?1:0]??'';
    return {...site,name:en?site.en:site.name,code,display};
  });
  return {lines:g.lines,stations,inner:g.inner,limited:g.lanes.filter(l=>l.limitRing).map(l=>l.limitRing),
    axes:g.lanes.filter(l=>l.way).map(l=>l.axis)};
}

export function stepBisan(sim,oldX,oldZ){
  const v=sim.west,b=sim.own;
  if(!v)return;
  if(!inBisanArea(b)){
    if(v.bisanActive){delete v.bisanActive;delete v.bisanLane;v.speedLimit=null;sim.zone.limit=false;sim.over=false;}
    return;
  }
  const g=bisanGeometry();
  if(!g)return;
  v.bisanActive=true;
  const current=location(g,b);
  v.bisanLane=current.cross?null:current.lane?.id;
  v.speedLimit=current.limit??null;
  sim.zone.limit=v.speedLimit===12;
  sim.over=sim.zone.limit&&Math.abs(b.speed)>12*KNOT;
  if(!v.bisanReport&&Number.isFinite(oldX)&&Number.isFinite(oldZ)){
    const cut=firstGate(g,{x:oldX,z:oldZ},b);
    if(cut)v.bisanReport={line:cut.label,time:sim.time};
  }
}

const seen=new WeakMap();
// 法17・19条。交差部の航路は船首方向で識別。転航予定は推測しない。
function priorityWarning(sim,g,id,tr){
  if(!['ukoEast','ukoWest','bisanNorth','mizushima'].includes(id))return '';
  for(const other of sim.traffic??[]){
    if(!other.active||other.routeHeld||!inBisanArea(other))continue;
    const giant=other.spec?.length>=200;
    if(!giant&&id!=='mizushima')continue;
    const r=location(g,other);
    if(!r.lane||r.cross||r.lane.way&&r.along<=0||!r.lane.way&&r.side*r.along<0)continue;
    if(!approaching(sim,other))continue;
    const regular=sim.own.spec.length<200;
    if((id==='ukoEast'||id==='ukoWest')&&r.lane.id==='bisanEast')
      return tr('備讃東の巨大船を避航','Give way to giant in Bisan East');
    if(regular&&id==='bisanNorth'&&r.lane.id==='mizushima')
      return tr('水島航路の巨大船を避航','Give way to giant in Mizushima');
    if(regular&&id==='mizushima'&&r.lane.id==='bisanNorth'&&
       (giant||!(sim.own.fishingActive||sim.own.authorisedWorks||sim.own.navStatus===7)))
      return tr('備讃北の西航船を避航','Give way to W-bound ship in Bisan North');
  }
  return '';
}
function subtitle(sim,en){
  const event=sim.west.bisanReport;
  if(!event)return '';
  const now=performance.now();
  if(seen.get(sim)?.event!==event)seen.set(sim,{event,shown:now});
  if(now-seen.get(sim).shown>8500)return '';
  const name=sim.own.spec[en?'en':'name']??(en?'Own ship':'自船');
  const jst=timeFmt.format((sim.epoch??0)+event.time*1000);
  return (en?'Simulated position report · ':'位置通報（演習） · ')+name+' · '+event.line+' · '+jst+' JST';
}
export function bisanInfo(sim,en=false,night=false){
  if(!sim?.west||!inBisanArea(sim.own))return null;
  const g=bisanGeometry();
  if(!g)return null;
  const b=sim.own,spec=b.spec,tr=copy(en),{lane,near,along,side,cross,limit}=location(g,b,true);
  const id=lane?.id,inner=id==='mizushimaInner',port=id==='mizushima'||inner;
  const visibility=seaConditions(sim.feed?.weather).visibility;
  const warn=guidance(spec,{visibility,night},en);
  const label=o=>en?o.en:o.name;
  let status='',signal='';
  if(cross){
    if(id==='bisanEast'&&g.prohibited.some(r=>inside(b,r)))warn.unshift(tr('東航路・横断禁止区間','East route · no crossing'));
    else warn.unshift(tr('直角に近く速やかに横断・航路船を避航','Cross promptly at right angles · give way'));
  }else if(lane?.way){
    const direction={N:['北航','N'],S:['南航','S'],W:['西航','W'],E:['東航','E']}[lane.way];
    status=tr(...direction)+tr('一方通航',' one way');
    if(along<0)warn.unshift(tr('逆航・','Wrong way · ')+status);
  }else if(id==='bisanEast'||id==='mizushima'){
    status=id==='mizushima'?tr('できる限り右側','Keep right where possible'):tr('中央線右側','Keep right');
    if(side*Math.sign(along)<0)warn.unshift(status);
  }else if(near&&spec.length>=50){
    warn.push(tr('50m以上は航路に沿って航行・','≥50m follow the lane · ')+label(near));
  }
  const priority=!cross&&priorityWarning(sim,g,id,tr);
  if(priority)warn.unshift(priority);
  if(port||near?.id==='mizushima'||toPort(sim.mode)){
    const c=control(g,sim),inbound=Math.cos(b.heading)>=0;
    const opts={length:spec.length,inbound,inner};
    const gate=signalAdvice(c.outer,opts,en),harbour=signalAdvice(c.port,opts,en);
    if(id==='mizushima'&&!cross&&spec.length<200&&(inbound?c.south:c.north))warn.unshift(tr('行き会う巨大船と衝突のおそれがあれば避航','Give way to meeting giant if risk of collision'));
    if(gate.wait&&!inner&&id!=='mizushima')warn.unshift(tr('水島航路外で待機','Wait outside Mizushima'));
    const portGate=g.byId.mizushima.axis[0];
    if(harbour.wait&&!inner&&Math.hypot(b.x-portGate.x,b.z-portGate.z)<2500)warn.unshift(tr('港内航路手前で待機','Wait before inner channel'));
    signal=tr('模擬管制 ','Sim VTS ')+[gate.text,harbour.text].filter(Boolean).join(' ／ ');
  }
  if(limit)status+=(status?' · ':'')+'12 kt STW';
  if(lane&&sim.anchor)warn.unshift(tr('航路内錨泊禁止','No anchoring in lanes'));
  return {name:lane?label(lane):'',routeId:id,status,signal,warning:warn.join(' ／ '),
    report:subtitle(sim,en),limit:limit??null,noAnchor:!!lane};
}
