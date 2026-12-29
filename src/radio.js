// Read-only, simulated traffic information for own ship. Never broadcast,
// invent radio instructions or change the simulation's safety decisions.
import {LIMIT} from './simulation.js';
import {limitText} from './passage-rules.js';
import {formatDistance} from './distance.js';

const sessions=new WeakMap();
const muted=new WeakSet();
export function setRadioEnabled(sim,enabled){
  if(enabled)muted.delete(sim);
  else muted.add(sim);
}
export function copyRadio(sim){return structuredClone(sessions.get(sim));}
export function restoreRadio(sim,r){if(r)sessions.set(sim,structuredClone(r));else sessions.delete(sim);}
function session(sim){
  let r=sessions.get(sim);
  if(!r||r.last>sim.time){
    r={messages:[],seq:0,last:sim.time,next:0,recent:new Map()};
    sessions.set(sim,r);
  }
  return r;
}
export function radioState(sim){
  return {messages:session(sim).messages};
}

const routes={
  uraga:['浦賀水道航路','Uraga Channel'],
  nakanose:['中ノ瀬航路','Nakanose Channel']
};
function restriction(sim){
  if(!sim.zone?.limit)return;
  const limit=sim.west?sim.west.speedLimit:LIMIT;
  if(!(Number.isFinite(limit)&&limit>0))return;
  const value=limitText(sim.mode,limit),ground=!!sim.west?.limitSOG;
  const [ja,en]=routes[sim.zone.id]??['',''];
  return {
    key:[sim.zone.id,ground,value].join('/'),
    ja:(ja?ja+'　':'')+(ground?'対地':'対水')+value+'制限',
    en:(en?en+' · ':'')+value+(ground?' SOG':' STW')+' limit'
  };
}

function contact(sim){
  // Use only the existing own-ship alert, never unrelated pairs of vessels.
  const alert=sim.contactAlert;
  if(!alert||!(alert.seconds>0))return;
  const t=sim.traffic.find(t=>t.id===alert.id&&t.active!==false&&!t.reference);
  if(!t||t===sim.own)return;
  const x=t.x-sim.own.x,z=t.z-sim.own.z,d=Math.hypot(x,z);
  if(!Number.isFinite(d)||d<=0)return;
  const bearing=String((Math.round(Math.atan2(x,-z)*180/Math.PI)+360)%360).padStart(3,'0')+'°';
  const range=formatDistance(d);
  return {key:'contact/'+t.id,kind:'traffic',target:t.id,
    text:(t.fishingRun?'漁船':'他船')+'が接近中。真方位 '+bearing+'、距離 '+range+'。',
    textEn:(t.fishingRun?'Fishing vessel':'Vessel')+' closing. Bearing '+bearing+' true, range '+range+'.'};
}

export function stillRelevant(sim,m){
  if(!m||sim.time<m.time||sim.time-m.time>60)return false;
  switch(m.kind){
    case 'traffic':return sim.contactAlert?.id===m.target&&sim.contactAlert.seconds>0;
    case 'course':return sim.zone?.id===m.route&&sim.zone.wrong;
    case 'limit':return restriction(sim)?.key===m.area&&!sim.over;
    case 'speed':return restriction(sim)?.key===m.area&&sim.over;
    default:return false;
  }
}

export function radioTick(sim){
  if(sim.ended||sim.cover||sim.atPark||muted.has(sim))return;
  const r=session(sim);
  r.last=sim.time;
  if(sim.time<r.next)return;
  r.next=sim.time+1;
  for(const [key,until] of r.recent)if(until<=sim.time)r.recent.delete(key);
  const zone=sim.zone,route=routes[zone?.id],limit=restriction(sim);
  const entered=limit&&r.limit!==limit.key;
  r.limit=limit?.key;
  const events=[];
  const traffic=contact(sim);
  if(traffic)events.push(traffic);
  if(route&&zone.wrong)events.push({
    key:'course/'+zone.id,kind:'course',route:zone.id,
    text:route[0]+'で逆航のおそれ。進行方向を確認してください。',
    textEn:route[1]+'. Check your direction of travel against the traffic flow.'
  });
  if(limit&&sim.over)events.push({
    key:'speed/'+limit.key,kind:'speed',area:limit.key,
    text:limit.ja+'を超えています。',textEn:'Exceeding the '+limit.en+'.'
  });
  else if(entered)events.push({
    key:'limit/'+limit.key,kind:'limit',area:limit.key,
    text:limit.ja+'の区間です。',textEn:limit.en+' in this section.'
  });
  const msg=events.find(m=>!r.recent.has(m.key));
  if(!msg)return;
  r.recent.set(msg.key,sim.time+300);
  r.messages.push({...msg,id:++r.seq,time:sim.time});
  if(r.messages.length>24)r.messages.shift();
}
