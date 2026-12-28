// 港則法施行規則 別表第一・第二・第四. True bearings and distances in metres.
// The four port passages are not extra legs of the scored Uraga exercise.
import {closest,inside,offset,project} from './zones.js';
const mark=(lon,min,sec,n,s)=>[lon+min/60+sec/3600,35+n/60+s/3600];
function passage(id,name,en,origin,first,second,reportLength,oilGT){
  function edge(points){
    let ref=origin;
    return points.map(([bearing,length])=>{
      const p=offset(ref,bearing,length);
      // Only Kawasaki is defined as a chain of successive displacements.
      if(id==='kawasakiPort')ref=p;
      return project(...p);
    });
  }
  const a=edge(first),b=edge(second),ring=[...a,...b.slice().reverse()];
  const gate=(p,q)=>({x:(p.x+q.x)/2,z:(p.z+q.z)/2});
  const inner=gate(a[0],b[0]),outer=gate(a.at(-1),b.at(-1));
  const xs=ring.map(p=>p.x),zs=ring.map(p=>p.z);
  return {id,name,en,ring,inner,outer,gates:[a.length-1,ring.length-1],reportLength,oilGT,
    bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
}
export const bayPassages=[
  passage('yokohamaPort','横浜航路','Yokohama',mark(139,41,38,26,53),
    [[291,3660],[298,2990],[298,1850],[238.5,20],[127,1990]],
    [[284.5,3550],[285.5,3360],[287,2010],[286,1870],[144,2090]],160,1000),
  passage('kawasakiPort','川崎航路','Kawasaki',mark(139,46,34,30,35),
    [[202,70],[115,255],[98,1950]],[[202,420],[102,265],[118,1350]],null,1000),
  passage('tokyoPort','東京西航路','Tokyo West',mark(139,49,31,32,30),
    [[323.5,6820],[327,4200],[53,1510]],[[329,7130],[333.5,4730],[48,2160]],300,5000),
  passage('chibaPort','千葉航路','Chiba',mark(140,2,45,34,5),
    [[65,5680],[49,3800],[36.5,2650],[284,1350]],[[62,5860],[36.5,3590],[292.5,1620]],140,1000)
];
export function inBayLane(p){
  for(const r of bayPassages){
    const [w,n,e,s]=r.bounds;
    if(p.x>=w&&p.x<=e&&p.z>=n&&p.z<=s&&inside(p,r.ring))return r;
  }
  return null;
}
// Traffic report thresholds, not maximum dimensions or permission to enter.
// The game's generic tanker is treated as an oil tanker for these exercises.
// LNG is a liquefied gas and distinct from LPG. Never infer oil cargo
// solely from its shared tanker mesh. 港則法施行規則23条の2・別表第四。
const oilCarrier=spec=>spec.model==='tanker'&&!spec.liquefiedGas;
export function priorReport(r,spec){
  const gt=spec.gt??spec.grossTonnage;
  if(r.id==='kawasakiPort'||oilCarrier(spec))return Number.isFinite(gt)?gt>=r.oilGT:null;
  return spec.length>=r.reportLength;
}
export function kawasakiBlast(spec){
  const gt=spec.gt??spec.grossTonnage;
  return Number.isFinite(gt)?gt>=(oilCarrier(spec)?1000:5000):null;
}
// Ahead/abeam cues are advisory, not legal distance or angle thresholds.
function encounter(sim,r,en){
  const b=sim.own;
  if(!(b.speed>0))return '';
  const dx=Math.sin(b.heading),dz=-Math.cos(b.heading);
  let catching=false,parallel=false;
  for(const s of sim.traffic??[]){
    if(!s.active||s.reference||s.routeHeld||s.speed<=0)continue;
    const x=s.x-b.x,z=s.z-b.z,gap=dx*x+dz*z;
    const abeam=(b.spec.length+(s.spec?.length??0))/2;
    if(gap<-abeam||gap>1200||!inside(s,r.ring))continue;
    const dot=Math.cos(s.heading-b.heading);
    if(dot<-.75&&gap>0)return en?'Meeting · keep right':'行き会い・右側を航行';
    if(dot>.85){
      if(Math.abs(gap)<abeam)parallel=true;
      else if(b.speed>s.speed)catching=true;
    }
  }
  if(parallel)return en?'No sailing abreast':'並走禁止';
  if(!catching)return '';
  return r.id==='tokyoPort'?(en?'Passing conditional · sound whistle':'追越しは条件付き・要汽笛'):
    (en?'No overtaking':'追越し禁止');
}
export function bayInfo(sim,en){
  const b=sim.own;
  if(sim.west&&sim.west.geography?.mode!=='bay')return null;
  if(sim.zone?.id){
    // Main modes already display these zones. West charts have their own HUD.
    if(!sim.west)return null;
    const z=sim.zone;
    return {bay:true,distance:z.distance,limited:z.limit,
      name:z.id==='uraga'?(en?'Uraga':'浦賀水道航路'):(en?'Nakanose':'中ノ瀬航路'),
      status:z.crossing?(en?'Crossing · give way':'横断・要避航'):z.limit?'STW 12 kt':'',
      warning:z.wrong?(en?'Wrong direction':z.id==='uraga'?'逆航注意・右側通航':'逆航注意・北航のみ'):''};
  }
  let r=inBayLane(b),edge,approach=false;
  if(r)edge=closest(b,r.ring,true);
  else {
    for(const lane of bayPassages){
      const [w,n,e,s]=lane.bounds;
      if(b.x<w-400||b.x>e+400||b.z<n-400||b.z>s+400)continue;
      const test=closest(b,lane.ring,true);
      if(test.distance<=400&&(!edge||test.distance<edge.distance)){
        r=lane;edge=test;approach=true;
      }
    }
    if(!r)return null;
  }
  const tokyo=r.id==='tokyoPort';
  const info={bay:true,distance:edge.distance,name:en?r.en:r.name,
    status:approach?(en?'Give way before joining':'合流時は航路船を避航'):
      (en?'Keep right when meeting':'行き会いは右側'),
    warning:approach?'':encounter(sim,r,en),
    signal:tokyo?(en?'Pass only if clear, without requiring action by the vessel ahead':'追越しは他船の動作不要・安全避航時のみ'):
      (en?'No overtaking or sailing abreast':'追越し・並走禁止')};
  const spec=b.spec;
  if(approach){
    const report=priorReport(r,spec);
    info.signal=report===null?(en?'GT unknown · previous-day noon report from ': '総トン数不明・前日正午通報は')+r.oilGT+(en?' GT':' GT以上'):
      report?(en?'Entry/exit · prior report by noon the day before':'入出航は前日正午までに要通報'):'';
  }
  if(r.id==='kawasakiPort'&&kawasakiBlast(spec)!==false){
    const threshold=oilCarrier(spec)?1000:5000;
    const blast=en?threshold+' GT+ · two long blasts for Kawasaki I / Yokohama IV':
      threshold+' GT以上・川崎1区／横浜4区の入出航は指定位置で長音2回';
    info.signal=approach?[info.signal,blast].filter(Boolean).join(' · '):blast;
  }
  return info;
}
