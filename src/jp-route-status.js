import {project} from './coordinates.js';
import {closest,inside} from './zones.js';
import {setoFairways} from './seto-fairways.js';
import {predictCPA} from './cpa.js';
import {jpRouteAudit} from './jp-route-audit.js';

// Exercise awareness only. A 10-minute lookahead, the display's 500 m CPA
// threshold and the crossing angle are cues, not statutory limits.
export function approaching(sim,other){
  if(!other||other.active===false||other.routeHeld||other.reference)return false;
  const p=predictCPA(sim,other);
  return p.state==='closing'&&p.seconds<=600&&p.distance<=500;
}
const irago=new WeakMap();
function laneFor(sim){
  if(sim.mode==='irago'){
    const t=sim.west.route.chart.tss;
    if(!irago.has(t)){
      const point=([x,y])=>project(x,y);
      irago.set(t,{id:'irago',rings:[[...t.north[0],...t.south[0].slice().reverse()].map(point)],
        center:t.separation[0].map(point)});
    }
    return irago.get(t);
  }
  return setoFairways()?.routes.find(r=>r.id==='akashi');
}
function track(boat,axis){
  const {angle,side}=closest(boat,axis,false);
  const course=Number.isFinite(boat.dx)&&Number.isFinite(boat.dz)&&Math.hypot(boat.dx,boat.dz)>0?
    Math.atan2(boat.dx,-boat.dz):boat.heading+(boat.speed<0?Math.PI:0);
  const along=Math.cos(course-angle);
  // Match the ±15° transverse heading tolerance of the Uraga exercise.
  const crossing=Math.abs(along)<Math.sin(Math.PI/12)&&Math.abs(boat.speed)>.1;
  return {along,crossing,wrong:!crossing&&side*along<0};
}
// Include approaching ships just beyond the entry line. Require a close
// approach AND a track along this lane, not just a large ship in the area.
export function iragoEncounter(sim){
  const lane=laneFor(sim),axis=lane.center;
  if(!track(sim.own,axis).crossing)return null;
  let near=null;
  for(const t of sim.traffic??[]){
    if(!approaching(sim,t)||track(t,axis).crossing)continue;
    const a=axis[0],b=axis[1],dx=b.x-a.x,dz=b.z-a.z;
    if(Math.abs((t.x-a.x)*dz-(t.z-a.z)*dx)>Math.hypot(dx,dz)*750)continue;
    if(t.spec?.length>=200)return 'giant';
    near='through';
  }
  return near;
}
export function channelInfo(sim){
  const lane=laneFor(sim),b=sim.own;
  if(!lane||!inside(b,lane.rings[0]))return null;
  const {along,crossing,wrong}=track(b,lane.center);
  const limit=crossing?null:jpRouteAudit[lane.id].speed?.max??null;
  const giant=lane.id==='irago'&&crossing?iragoEncounter(sim)==='giant':
    lane.id==='irago'&&!crossing&&b.spec?.length<200&&sim.traffic?.some(t=>{
    if(!(t.spec?.length>=200)||!inside(t,lane.rings[0])||!approaching(sim,t))return false;
    const fit=track(t,lane.center);
    return !fit.crossing&&!fit.wrong&&fit.along*along<0;
  });
  return {id:lane.id,crossing,wrong,giant:!!giant,limit};
}
export function channelMessage(state,tr){
  const {crossing,wrong,giant,id}=state;
  const message=crossing?tr('直角に近く速やかに横断・航路船を避航','Cross promptly at right angles · give way'):
    id==='irago'?tr('伊良湖水道・できる限り右側','Irago · keep right where possible'):
      tr('明石海峡・中央から右側','Akashi · keep right of centre');
  return (wrong?tr('逆側に注意　','Check lane · '):'')+message+
    (giant&&crossing?tr('・巨大船接近',' · Giant ship approaching'):giant?tr('・行き会う巨大船を避航',' · Give way to meeting giant'):'');
}
