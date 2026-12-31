// Read-only, simulated traffic information for own ship. Never broadcast,
// invent radio instructions or change the simulation's safety decisions.
import {LIMIT} from './simulation.js';
import {limitText} from './passage-rules.js';
import {radioContact,radioRoute} from './radio-encounter.js';
import {stationMenu,tokyoRequest,tokyoSector,tokyoNotice,watchEntry} from './tokyo-martis.js';

const sessions=new WeakMap();
const muted=new WeakSet();
export function setRadioEnabled(sim,enabled){
  if(enabled)muted.delete(sim);
  else {
    muted.add(sim);
    const r=sessions.get(sim);
    if(r){delete r.link;delete r.lastFix;}
  }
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
export function martisMenu(sim){return stationMenu(sim,session(sim));}
function log(r,msg,time){
  r.messages.push({...msg,id:++r.seq,time});
  if(r.messages.length>24)r.messages.shift();
}
export function martisRequest(sim,op){
  if(!sim||muted.has(sim))return false;
  const r=session(sim);
  const contact=op==='info'?radioContact(sim,radioRoute(sim)):null;
  const message=tokyoRequest(sim,r,op,contact);
  if(!message)return false;
  log(r,message,sim.time);
  return true;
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

export function stillRelevant(sim,m){
  if(!m||sim.time<m.time||sim.time-m.time>60)return false;
  if(m.martis&&m.martis!==tokyoSector(sim)?.id)return false;
  switch(m.kind){
    case 'traffic':{
      const now=radioContact(sim,radioRoute(sim),m.target);
      return !!now&&now.reason===m.reason&&now.role===m.role&&now.side===m.side&&now.route===m.route;
    }
    case 'course':{
      const route=radioRoute(sim);
      return route.id===m.route&&route.wrong;
    }
    case 'limit':return false; // Log entry only, never spoken or captioned.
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
  const route=radioRoute(sim),limit=restriction(sim);
  const entered=limit&&r.limit!==limit.key;
  r.limit=limit?.key;
  const sector=tokyoSector(sim),entry=watchEntry(sim,r,sector);
  // A gate crossing is a one-time log cue. It cannot take the slot needed
  // by an approaching contact, and is not a simulated transmission.
  if(entry&&!r.recent.has(entry.key)){
    r.recent.set(entry.key,sim.time+300);
    log(r,entry,sim.time);
  }
  const events=[];
  const traffic=radioContact(sim,route);
  if(traffic)events.push(traffic);
  if(route.wrong&&route.label)events.push({
    key:'course/'+route.id,kind:'course',route:route.id,
    text:route.label[0]+(route.oneWay||route.id==='uraga'?'で逆航のおそれ。進行方向を確認してください。':'の通航位置を確認してください。'),
    textEn:route.label[1]+'. Check your lane and direction of travel.'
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
  log(r,tokyoNotice(sector,msg),sim.time);
}
