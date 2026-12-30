// Simulated watch prompts. Nothing here sends, acknowledges, grants permission
// or steers. Distances, lookahead, course tolerances and debounce are game
// filters, not legal thresholds or a determination of who must give way.
import {groundVector,predictCPA,targetVector} from './cpa.js';
import {formatDistance} from './distance.js';
import {WATCH_RANGE} from './giveway.js';
import {closest,zone} from './zones.js';
import {inBayLane} from './bay-rules.js';
import {bisanGeometry,inLane} from './bisan-geometry.js';
import {inHayatomo} from './hayatomo-reach.js';

const names={
  uraga:['浦賀水道航路','Uraga Channel'],nakanose:['中ノ瀬航路','Nakanose Channel'],
  irago:['伊良湖水道航路','Irago Channel'],akashi:['明石海峡航路','Akashi Kaikyo'],
  kurushima:['来島海峡航路','Kurushima Kaikyo'],hayatomo:['早鞆瀬戸水路','Hayatomo Suido'],
  tss:['分離通航帯','Traffic separation scheme']
};
const dot=(x,z,u)=>x*u[0]+z*u[1],right=(x,z,u)=>z*u[0]-x*u[1];
const unit=v=>v.map(n=>n/Math.hypot(...v));
const cos15=Math.cos(Math.PI/12),abaft=Math.sin(Math.PI/8);
function bisanTrack(b,v){
  if(!v||Math.hypot(...v)<.2)return;
  let match;
  // Match the best-aligned lane at intersections, as in bisan-rules.js.
  for(const lane of bisanGeometry()?.lanes??[]){
    if(!lane.axis.length||!inLane(lane,b))continue;
    const {angle,side}=closest(b,lane.axis,false);
    const along=Math.cos(Math.atan2(v[0],-v[1])-angle);
    if(match&&Math.abs(match.along)>=Math.abs(along))continue;
    const crossing=Math.abs(along)<Math.SQRT1_2;
    match={id:lane.id,label:[lane.name,lane.en],along,crossing,oneWay:!!lane.way,
      wrong:!crossing&&(lane.way?along<0:side*along<0)};
  }
  return match;
}

export function radioRoute(sim){
  const {zone:z,west:w,own:b}=sim;
  if(z?.id==='uraga'||z?.id==='nakanose')
    return {id:z.id,label:names[z.id],oneWay:z.id==='nakanose',wrong:z.wrong,crossing:z.crossing};
  if(w?.channelRule){
    const c=w.channelRule;
    return {id:c.id,label:names[c.id],wrong:c.wrong,crossing:c.crossing};
  }
  if(w?.bisanActive){
    const lane=bisanTrack(b,groundVector(sim)??groundVector(b));
    if(lane)return lane;
  }
  if(w?.inKuru&&w.tide?.inRoute)
    return {id:'kurushima',label:names.kurushima,wrong:w.tide.warning,noPassing:w.tide.noPassing};
  if(w&&inHayatomo(b))return {id:'hayatomo',label:names.hayatomo,noPassing:true};
  if(!w||w.geography?.mode==='bay'){
    const port=inBayLane(b);
    if(port)return {id:port.id,label:[port.name,port.en],noPassing:port.id!=='tokyoPort'};
  }
  if(w?.route?.chart?.tss)return {id:'tss',label:names.tss,wrong:w.wrongLane};
  return {};
}

function trackOfOther(sim,route,t,v){
  if(route.id==='uraga'||route.id==='nakanose'){
    const a=t.zone?.id?t.zone:zone({x:t.x,z:t.z,speed:Math.hypot(...v),heading:Math.atan2(v[0],-v[1])});
    if(a.id===route.id)return {wrong:a.wrong,crossing:a.crossing||Math.abs(a.along)<.259};
  }else if(sim.west?.bisanActive){
    const lane=bisanTrack(t,v);
    if(lane?.id===route.id)return lane;
  }
  return {};
}

// Project the faster ship to the instant it draws abeam of the slower
// ship. Both the stern sector and the passing side refer to that slower ship.
function pass(x,z,own,other,range,beam){
  for(const us of [true,false]){
    const leader=us?other:own,follower=us?own:other;
    const f=unit(leader),k=us?-1:1;
    const aft=-k*dot(x,z,f);
    if(aft<=abaft*range)continue;
    const vx=follower[0]-leader[0],vz=follower[1]-leader[1];
    const gain=dot(vx,vz,f);
    if(gain<=.15||aft/gain>240)continue;
    const across=right(k*x+vx*aft/gain,k*z+vz*aft/gain,f);
    const side=Math.abs(across)<=beam?'unknown':across>0?'starboard':'port';
    return {us,side};
  }
}

function assess(sim,t,route){
  if(!t||t.active===false||t.reference||t.routeHeld||t===sim.own||t.id==null||t.wait>0||t.voyage?.arrived)return;
  const x=t.x-sim.own.x,z=t.z-sim.own.z,d=Math.hypot(x,z);
  if(!(d>0&&d<=WATCH_RANGE))return;
  const alert=sim.contactAlert,flag=alert?.id===t.id&&alert.seconds>0;
  const cpa=predictCPA(sim,t);
  const az=String((Math.round(Math.atan2(x,-z)*180/Math.PI)+360)%360).padStart(3,'0')+'°';
  const event=(reason,ja,en,more={})=>({
    key:'contact/'+t.id,kind:'traffic',target:t.id,reason,route:route.id,
    text:ja+'　真方位 '+az+'、距離 '+formatDistance(d)+'。',
    textEn:en+' Bearing '+az+' true, range '+formatDistance(d)+'.',
    seconds:cpa.seconds??alert?.seconds,distance:cpa.distance,...more
  });
  // No extrapolation from AIS defaults, an engine order or an assumed COG.
  if(cpa.state==='missing'){
    if(flag)return event('unknown',(t.fishingRun?'漁船':'他船')+'が接近中。動静を確認。CPA不明。',
      (t.fishingRun?'Fishing vessel':'Vessel')+' closing. Check motion. CPA unavailable.');
    return;
  }
  if(cpa.state!=='closing'||cpa.seconds>240)return;
  const beam=((sim.own.spec?.beam??16)+(t.spec?.beam??16))/2;
  const lengths=(sim.own.spec?.length??80)+(t.spec?.length??80);
  const close=beam+Math.min(65,Math.max(24,lengths*.10));
  const watch=Math.max(close,Math.min(240,65+lengths*.55));
  if(cpa.distance>watch)return;
  const own=groundVector(sim)??groundVector(sim.own),other=targetVector(sim,t);
  if(!own||!other)return;
  const urgent=cpa.distance<=close;
  const small=()=>event('cpa',(t.fishingRun?'漁船':'他船')+'が接近中。CPA '+formatDistance(cpa.distance)+'。動静を確認。',
    (t.fishingRun?'Fishing vessel':'Vessel')+' closing. CPA '+formatDistance(cpa.distance)+'. Check motion.');
  if(Math.hypot(...other)<.2||Math.hypot(...own)<.2)return urgent?small():undefined;
  const us=unit(own),them=unit(other),alignment=dot(...us,them);
  const target=trackOfOther(sim,route,t,other);
  const cross=route.crossing||target.crossing||t.crossingPlan?.route&&t.crossingPlan.route===route.id;
  if(cross&&Math.abs(alignment)<cos15){
    const who=route.crossing?'自船':'相手船';
    return event('route-crossing',who+'が航路横断。相手船の動静を確認。',
      (route.crossing?'Own vessel':'Other vessel')+' crossing the fairway. Check traffic.');
  }
  if(alignment<=-cos15){
    if(route.oneWay&&(target.wrong||route.wrong))
      return event('wrong-way','一方通航の航路で反航。進行方向を確認。','Opposing courses in a one-way lane. Check direction.');
    if(route.wrong||target.wrong)
      return event('lane','反航船が接近。通航位置を確認。','Opposing vessel closing. Check lane position.');
    // A reciprocal track alone never calls for a radio exchange. A routine
    // meeting on the proper side, including tidal routing, stays silent.
    if(!urgent)return;
    return event('meeting','反航船が接近。CPA '+formatDistance(cpa.distance)+'。通過舷を確認。',
      'Opposing vessel. CPA '+formatDistance(cpa.distance)+'. Check passing side.');
  }
  if(alignment>=Math.SQRT1_2){
    const p=pass(x,z,own,other,d,beam);
    if(!p)return urgent?small():undefined;
    const {us:ours,side}=p,who=ours?'自船が相手船':'相手船が自船';
    const jp=side==='port'?'左舷':'右舷';
    const position=side==='unknown'?who+'を追越し見込み。通過舷不明。':
      who+'の'+jp+'側を追い越す見込み。';
    const otherShip=ours?'Own vessel overtaking':'Other vessel overtaking';
    const en=side==='unknown'?otherShip+'. Passing side unclear.':
      otherShip+' on '+(ours?'their ':'our ')+side+' side.';
    return event('overtaking',position+(route.noPassing?'追越し禁止区間。':'意図を確認。'),
      en+(route.noPassing?' No overtaking zone.':' Check intentions.'),
      {role:ours?'overtaking':'overtaken',side});
  }
  if(urgent||cpa.seconds<=150){
    const starboard=right(x,z,us)>0;
    return event('crossing',(starboard?'右舷':'左舷')+'から横切り船。動静を確認。',
      'Crossing vessel from '+(starboard?'starboard':'port')+'. Check motion.');
  }
}

// A routine passing vessel can be the nearest alert while a second vessel
// crosses. Select just one relevant encounter without altering contactAlert.
export function radioContact(sim,route,only){
  if(sim.mooring||sim.anchor||!sim.own)return;
  let chosen;
  for(const t of sim.traffic??[]){
    if(only!=null&&t.id!==only)continue;
    const m=assess(sim,t,route);
    if(m&&(!chosen||m.seconds<chosen.seconds))chosen=m;
  }
  return chosen;
}
