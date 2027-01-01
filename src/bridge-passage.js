import {nearbySpans} from './bridge-spans.js';
import {shipHeight} from './ship-height.js';
import {nagoyaRestriction} from './nagoya-bridge.js';
import {setCruise} from './dynamics.js';
import {worldClearances} from './world-clearances.js';

const stopGap=24; // gameplay buffer from the projected hull, not a sailing rule
const warningRange=450;
export const ondoCivilian=spec=>!!spec&&!['escort','servicePatrol','patrol','patrolSmall','military','naval'].includes(spec.model)
  &&!spec.jcg&&!spec.navy&&!['kurofune','historic132'].includes(spec.appearance??spec.id??spec.model);

// Include the bow, stern and beam, even while turning or backing down.
function footprint(b,ship,x,z,h){
  const sin=Math.sin(h),cos=Math.cos(h),dx=x-b.x,dz=z-b.z;
  const along=Math.abs(sin*b.u-cos*b.v),across=Math.abs(sin*b.v+cos*b.u);
  const L=ship.spec.length/2,B=ship.spec.beam/2;
  return {x:dx*b.u+dz*b.v,z:dz*b.u-dx*b.v,
    w:along*L+across*B,d:across*L+along*B};
}
function distance(b,p){
  return Math.max(Math.abs(p.z)-p.d-b.edge,Math.abs(p.x)-p.w-b.half);
}
// Segment against an expanded deck rectangle, including across a single
// large step. Touching an existing buffer never traps a backing vessel.
function enters(b,a,p,gap){
  if(distance(b,a)<=gap){
    if(a.z*p.z<0&&Math.abs(a.x)<=b.half+a.w+gap)return true;
    return distance(b,p)<distance(b,a)-1e-9;
  }
  let first=0,last=1;
  for(const [key,r] of [['x',b.half+Math.max(a.w,p.w)+gap],['z',b.edge+Math.max(a.d,p.d)+gap]]){
    const v=p[key]-a[key];
    if(Math.abs(v)<1e-10){if(Math.abs(a[key])>r)return false;continue;}
    const t=(-r-a[key])/v,s=(r-a[key])/v;
    first=Math.max(first,Math.min(t,s));last=Math.min(last,Math.max(t,s));
    if(first>last)return false;
  }
  return true;
}
function limitAt(b,p){
  const bands=b.data?.bands;
  if(bands)return bands.find(([width])=>Math.abs(p.x)+p.w<=width/2)?.[1]??null;
  const air=b.data?.airLimit;
  return air==null?b.data?.height??null:Math.min(air,b.data.height??Infinity);
}
function meshOverlap(b,p,height){
  if(height==null||b.meshStart==null)return false;
  const x=p.x+(b.meshEnd>b.meshStart?-p.w:p.w);
  const f=Math.max(0,Math.min(1,.5+x/(2*b.half)));
  return height>=b.meshStart+(b.meshEnd-b.meshStart)*f;
}
// Class restrictions are local to the strait, not to a route ID. Do not
// prohibit departure from a different bay just because a bridge is nearby.
function restriction(b,p,boat,air,limit){
  if(b.nagoya)return nagoyaRestriction(air,b.nagoya,p.x,p.w);
  if(b.ondo&&!ondoCivilian(boat.spec)&&
    !(boat.spec.model==='servicePatrol'&&boat.spec.patrol))return 'civil';
  if(b.entry!=null){
    // Stop deep models before reaching the strait's design depth band.
    if(boat.spec.draft>5)return 'draft';
    return null;
  }
  if(b.leaf)return 'leaf';
  if(air!=null&&b.data?.airLimit!=null&&air>b.data.airLimit)return 'height';
  if(limit!=null){
    if(air==null)return 'unknownShip';
    if(air>=limit)return 'height';
  }else if(meshOverlap(b,p,air))return 'mesh';
  else if(b.data?.bands)return 'outside';
  return null;
}

function scan(sim,boat,x,z,h,traffic){
  const spans=nearbySpans(sim,boat,Math.abs(boat.x-x)+Math.abs(boat.z-z)>700);
  if(!spans)return null;
  const air=shipHeight(boat.spec).height;
  let best=null;
  for(const b of spans){
    if(traffic&&air==null&&!b.ondo&&!b.leaf)continue;
    const reach=b.half+boat.spec.length+warningRange+50;
    if(Math.min(boat.x,x)>b.x+reach||Math.max(boat.x,x)<b.x-reach||
       Math.min(boat.z,z)>b.z+reach||Math.max(boat.z,z)<b.z-reach)continue;
    const a=footprint(b,boat,x,z,h),p=footprint(b,boat,boat.x,boat.z,boat.heading);
    const gap=distance(b,p),old=distance(b,a),limit=limitAt(b,p);
    const reason=restriction(b,p,boat,air,limit);
    // Gates at the two mouths only act on entry. Allow departure.
    if(b.entry!=null&&(!reason||(b.entry===0?a.z<0:a.z>0)))continue;
    // A turn or a cross-current can take a ship from a high central band
    // into a lower one without reducing its distance to the deck at all.
    const lateral=!!reason&&gap<=stopGap&&old<=stopGap&&
      !restriction(b,a,boat,air,limitAt(b,a));
    if(lateral||reason&&enters(b,a,p,stopGap))return {b,reason,limit,air,gap:old,stop:true,lateral};
    if(traffic||gap>warningRange||gap>old+.001||b.leaf)continue;
    if(Math.abs(p.x)>b.half+p.w+Math.min(130,Math.max(0,gap)*.4))continue;
    // The North Channel approaches Central at an angle. For an advance
    // warning test the projected crossing, not the present lateral offset
    // half a kilometre away. Never waive the actual swept hull stop above.
    let alert=reason;
    if(b.nagoya&&gap>stopGap&&!['unknownShip','height'].includes(reason)){
      const normal=p.z-a.z;
      if(Math.abs(normal)>1e-7&&p.z*normal<0){
        const slope=(p.x-a.x)/normal;
        alert=nagoyaRestriction(air,b.nagoya,p.x-p.z*slope,p.w+b.edge*Math.abs(slope));
      }
    }
    if(best&&!!best.reason>!!alert)continue;
    if(best&&!!best.reason===!!alert&&best.gap<=gap)continue;
    best={b,reason:alert,limit,air,gap,stop:false};
  }
  return best;
}
export function bridgeStep(sim,x,z,h){
  const boat=sim.own,prior=sim.crossing;
  let next=scan(sim,boat,x,z,h,false);
  if(next?.lateral&&prior?.lateral&&prior.b===next.b&&boat.throttle){
    // After stopping, a persistent cross-current must not cancel every
    // attempt to leave. Hold the last safe lateral offset and heading,
    // and recheck the remaining motion against all nearby structures.
    const b=next.b,d=(boat.z-z)*b.u-(boat.x-x)*b.v;
    Object.assign(boat,{x:x-b.v*d,z:z+b.u*d,heading:h,yawRate:0});
    const other=scan(sim,boat,x,z,h,false);
    if(!other?.stop){
      sim.crossing={...next,stop:false};
      return;
    }
    next=other;
  }
  if(next?.stop){
    Object.assign(boat,{x,z,heading:h,routeSpeed:false});
    // A current can still set the hull toward the bridge while the engine
    // takes up astern power. Keep an order that is trying to move away.
    const b=next.b,side=(z-b.z)*b.u-(x-b.x)*b.v;
    const away=side*(-Math.cos(h)*b.u-Math.sin(h)*b.v)*boat.throttle>0;
    if(!away||!prior?.stop)setCruise(boat,0);
    else{boat.steady=null;boat.yawRate=0;}
    if(sim.ocean)sim.ocean.fast=false;
    next.x=x;next.z=z;
  }else if(prior?.stop&&Math.hypot(boat.x-prior.x,boat.z-prior.z)<1&&prior.air===shipHeight(boat.spec).height){
    // Keep the warning stable in a crosswind while the propeller is stopped.
    if(!boat.throttle&&!boat.pivot&&Math.abs(boat.speed)<1e-6){boat.x=x;boat.z=z;boat.windSway=0;}
    return;
  }
  sim.crossing=next;
}
export function bridgeTraffic(sim,t,x,z,h){
  if(!scan(sim,t,x,z,h,true))return;
  Object.assign(t,{x,z,heading:h,speed:0,dx:0,dz:0,normal:0,routeHeld:true});
}

const metres=v=>Number.isInteger(v)?v.toFixed(1):String(v);
function clearanceText(data,limit,tr){
  const unknown=tr('橋下高 未確認','Clearance unknown');
  if(limit==null)return unknown;
  if(data?.airLimit===limit){
    const clearance=data.height==null?unknown:tr('橋下高 ','Clearance ')+metres(data.height)+' m';
    return clearance+tr('・通航上限 ',' · Vessel limit ')+metres(limit)+' m';
  }
  return tr('判定高 ','Limit ')+metres(limit)+' m';
}
export function chartClearance(b,tr){
  if(b.kind==='pontoon'||b.kind==='swing')return tr('開放中','Open');
  const data=worldClearances[b.name];
  return clearanceText(data,data?.airLimit??data?.height,tr);
}
export function crossingText(c,tr){
  const {b,air,limit,reason,stop}=c;
  const name=tr(b.name,b.en);
  const model=air==null?tr('船高 未確認','Vessel height unknown'):
    tr('模型高 ','Model ')+metres(air)+' m';
  const height=clearanceText(b.data,limit,tr);
  const label=stop?tr('自動停止','Stopped'):tr('この先は通れません','Passage blocked ahead');
  const why=b.nagoya&&reason==='outside'?tr('模擬通航幅の外・橋脚注意','Outside model opening · Check piers'):
    b.nagoya==='central'&&reason==='height'?tr('高さ超過・客船は金城80・81の適合を確認','Too high · Check Kinjo 80 / 81 for cruise ships'):
    reason==='civil'?tr('音戸瀬戸は民間船・巡視船のみ','Ondo · civilians and patrol vessels only'):
    reason==='draft'?tr('本航路の整備水深 5 m','Design depth 5 m'):
    reason==='outside'?tr('公表幅の外','Outside published width'):
    reason==='leaf'?tr('開放中の橋の端','Open bridge leaf'):
    reason==='mesh'?tr('模型との接触を防止','Scene obstruction'):
    reason==='unknownShip'?tr('船高 未確認','Ship height unknown'):tr('高さ制限','Height limit');
  return {label,detail:why+'\n'+name+' · '+height+' / '+model,
    status:name+' · '+height+' / '+model};
}
