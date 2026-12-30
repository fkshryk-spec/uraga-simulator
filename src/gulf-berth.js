import {clamp,move,offset,kt,rad} from './north-voyage.js';
import {isLand,shoreCrosses} from './north-land.js';
import {gulfTarget} from './gulf-targets.js';
import {gulfPorts} from './gulf-ports.js';
import {apronPlan,apronIssue,postXs} from './atlantic-plans.js';

// Distances in a tangent frame shared with the renderer. The assisted
// exercise starts parallel to the berth. It is independent of ocean autopilot.
export function berthPoint(t,x,d){
  const c=Math.cos(t.theta),s=Math.sin(t.theta);
  return move(t.point,x*c-d*s,-x*s-d*c);
}
export function berthPlan(key,ship,port=gulfPorts.find(p=>p.key===key)){
  if(!port)return null;
  const t=gulfTarget(port);
  if(!t)return null;
  const buoy=t.buoy;
  const linesOnly=port.coastal&&!['crude','lng','loop'].includes(port.kind);
  const error=apronIssue(port,ship);
  if(error)return {error};
  const x=apronPlan(port).arm??0;
  const stop=buoy?38:.16,travel=buoy?52:32;
  const plan={key,t,linesOnly,buoy,x,stop,travel,heading:buoy?0:((90-t.theta/rad)%360+360)%360};
  if(!buoy){
    // Minimum unobstructed strip over a 450 m search. This is NOT a channel
    // survey. Sample the whole conservative rectangular swept area, not CG.
    let width=450;
    const rows=Math.ceil(ship.length/4);
    for(let i=0;i<=rows;i++){
      const along=x+ship.length*(i/rows-.5);
      for(let d=0;d<width;d+=2){
        const p=berthPoint(t,along,d);
        if(isLand(p.lon,p.lat)){width=Math.max(0,d-2);break;}
      }
    }
    plan.water=width;
    plan.spare=width-ship.beam;
    plan.bow=t.width/2-ship.length/2-x;
    plan.stern=t.width/2-ship.length/2+x;
    if(plan.spare<travel+stop)return {error:'模擬海岸線との離隔が足りません。'};
  }
  return plan;
}
export function positionAt(plan,ship,gap){
  return plan.buoy?move(plan.t.point,0,ship.length*.5+gap):
    berthPoint(plan.t,plan.x,ship.beam*.5+gap);
}
export function startBerth(s,plan){
  if(!plan||plan.error)throw Error('No berth');
  s.dock={...plan,phase:'approach',time:0,velocity:0,gap:plan.travel+plan.stop,lines:0,extension:0};
  Object.assign(s,positionAt(plan,s.ship,s.dock.gap),{pilot:false,heading:plan.heading,order:0,speed:0,rate:Math.min(s.rate,20)});
}
export function stepBerth(s,seconds){
  const d=s.dock;
  if(!d||s.paused||seconds<=0)return;
  // Bounded cross-berth acceleration and a braking envelope. Limit the
  // integration interval even when an accelerated frame covers many seconds.
  for(let left=seconds;left>1e-7&&d.phase!=='connected';){
    const dt=Math.min(.2,left);left-=dt;
    s.epoch+=dt*1000;s.elapsed+=dt;d.time+=dt;
    if(d.phase==='transit'){
      transitStep(s,d,dt);
      if(!s.dock)return;
    }else if(d.phase==='disconnecting'){
      d.extension=Math.max(0,1-d.time/(d.buoy?48:38));
      if(!d.extension){d.phase='casting';d.time=0;}
    }else if(d.phase==='casting'){
      d.lines=Math.max(0,1-d.time/(d.buoy?30:54));
      if(!d.lines){d.phase='outbound';d.time=0;}
    }else if(d.phase==='outbound'){
      const remaining=Math.max(0,d.travel+d.stop-d.gap);
      const desired=Math.min(d.buoy?.48:.28,Math.sqrt(.011*remaining),.10*remaining+.012);
      d.velocity+=clamp(desired-d.velocity,-.009*dt,.008*dt);
      d.gap=Math.min(d.travel+d.stop,d.gap+d.velocity*dt);
      shift(s,positionAt(d,s.ship,d.gap));
      s.speed=d.velocity/kt;
      if(d.gap>=d.travel+d.stop){freeSailing(s);return;}
    }else if(d.phase==='approach'){
      const remaining=d.gap-d.stop;
      const desired=Math.min(d.buoy?.48:.28,Math.sqrt(.011*remaining),.10*remaining+.012);
      d.velocity+=clamp(desired-d.velocity,-.009*dt,.008*dt);
      d.gap=Math.max(d.stop,d.gap-d.velocity*dt);
      shift(s,positionAt(d,s.ship,d.gap));
      if(d.gap<=d.stop){d.phase='mooring';d.time=d.velocity=0;}
      s.speed=d.velocity/kt;
    }else if(d.phase==='mooring'){
      d.lines=Math.min(1,d.time/(d.buoy?30:54));
      if(d.lines===1){d.phase=d.linesOnly?'connected':'moored';d.time=0;}
    }else if(d.phase==='moored'){
      if(d.time>=12){d.phase='connecting';d.time=0;}
    }else if(d.phase==='connecting'){
      d.extension=Math.min(1,d.time/(d.buoy?48:38));
      if(d.extension===1)d.phase='connected';
    }
  }
}
export function berthStatus(d){
  const n=d.buoy?1:6;
  return {approach:d.buoy?'ブイに接近中':'平行に接岸中',mooring:'係留中　'+Math.floor(d.lines*n)+' / '+n+' 本',
    transit:d.target+(d.brake?'・行き足を抑えています':d.distance>1?'へ進入中':'・船首方位を調整中'),
    disconnecting:d.buoy?'ホースを外しています':'アームを外しています',
    casting:'解らん中　残り '+Math.ceil(d.lines*n)+' / '+n+' 本',
    outbound:d.buoy?'ブイから後退中':'岸壁から離岸中',
    moored:'係留完了',connecting:d.buoy?'浮遊ホースを接続中':'アームを接続中',
    connected:d.linesOnly?'係留完了・6 本':d.buoy?'係留完了・ホース接続済':'係留完了・アーム接続済'}[d.phase];
}
export function linePoints(d,ship){
  if(d.buoy)return [];
  const xs=postXs(d.t.width),L=ship.length;
  return [[.38,-.18],[-.38,.18],[.43,.54],[-.43,-.54],[.31,.31],[-.31,-.31]].map(([a,b])=>{
    const x=d.x+b*L;
    const bollard=xs.reduce((p,q)=>Math.abs(q-x)<Math.abs(p-x)?q:p);
    return [d.x+a*L,bollard];
  });
}


// The shortcut from the setup page starts a stationary exercise. Under way,
// pilotage always starts from the current position, even when already close.
const angleDelta=(from,to)=>(to-from+540)%360-180;
const ll=p=>({lat:p.lat,lon:p.lon});
function waterPath(s,plan,to,track){
  const route=track?.points??[],length=s.ship.length,clearance=s.ship.beam*.5+1;
  const close=offset(s,to).d;
  const {t}=plan,c=Math.cos(t.theta),v=Math.sin(t.theta);
  const clear=p=>{
    if(isLand(p.lon,p.lat))return false;
    const q=offset(t.point,p);
    if(t.buoy)return q.d>=3;
    return Math.abs(q.x*c-q.z*v)>t.width/2||-q.x*v-q.z*c>=0;
  };
  function along(a,b){
    if(!clear(b)||shoreCrosses(a,b,clearance))return false;
    const h=offset(a,b);
    if(!h.d)return true;
    // The rendered quay extends in front of the land mask. Check its
    // water-side half-plane separately, allowing passage around either end.
    const u=offset(t.point,a),f=clamp(-(u.x*h.x+u.z*h.z)/(h.d*h.d),0,1);
    if(t.buoy)return Math.hypot(u.x+f*h.x,u.z+f*h.z)>clearance+3;
    const x=u.x*c-u.z*v,delta=h.x*c-h.z*v,r=t.width/2+clearance;
    const d=-u.x*v-u.z*c,dz=-h.x*v-h.z*c;
    if(Math.min(x,x+delta)>r||Math.max(x,x+delta)<-r)return true;
    if(Math.abs(delta)<.001)return Math.min(d,d+dz)>clearance;
    const left=clamp((-r-x)/delta,0,1),right=clamp((r-x)/delta,0,1);
    return Math.min(d+left*dz,d+right*dz)>clearance;
  }
  if(!clear(s)||!clear(to))return null;
  if(along(s,to))return [to];
  // Prefer existing simulated route points where the water corridor is clear.
  if(route.length){
    const nearest=p=>route.reduce((j,u,i)=>offset(u,p).d<offset(route[j],p).d?i:j,0);
    const i=nearest(s),j=nearest(to),a=Math.min(i,j),b=Math.max(i,j);
    const points=route.slice(a,b+1).map(ll);if(i>j)points.reverse();
    const via=[s,...points,to];
    if(via.slice(1).every((p,k)=>offset(via[k],p).d<2*close+1000&&along(via[k],p)))return via.slice(1);
  }
  // Bounded coastal A* search, oriented along the desired track. Every
  // edge is checked, including diagonals. Never jump over a blocked cell.
  const q=offset(s,to),n=clamp(Math.ceil(close/Math.max(14,length*.25)),18,160);
  const pitch=Math.max(7,close/n),last=Math.round(close/pitch);
  if(last<1)return null;
  const xx=q.x/close,zz=q.z/close,open=[],cost=new Map(),ok=new Map();
  function candidate(x,y,g,prev){
    const key=(x+256)*512+y;
    if(g>3*last+38||Math.abs(y)>104||x< -35||x>last+35||cost.get(key)<=g)return;
    const p=move(s,(x*xx-y*zz)*pitch,(x*zz+y*xx)*pitch);
    if(!ok.has(key))ok.set(key,clear(p));
    if(!ok.get(key)||prev&&!along(prev.p,p))return;
    cost.set(key,g);
    const a={p,x,y,g,key,prev,f:g+1.24*Math.hypot(last-x,y)};
    let lo=0,hi=open.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(open[mid].f>a.f)lo=mid+1;else hi=mid;}
    open.splice(lo,0,a);
  }
  candidate(0,0,0,null);
  for(let it=0;open.length&&it<3800;it++){
    const u=open.pop();if(cost.get(u.key)<u.g)continue;
    if(Math.hypot(u.x-last,u.y)<2.1&&along(u.p,to)){
      const path=[to];
      for(let a=u;a;a=a.prev)path.push(a.p);
      path.reverse();
      const result=[];
      for(let i=0;i<path.length-1;){
        let j=path.length-1;
        while(j>i+1&&!along(path[i],path[j]))j--;
        result.push(path[j]);i=j;
      }
      return result;
    }
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)if(j||k)
      candidate(u.x+j,u.y+k,u.g+Math.hypot(j,k),u);
  }
  return null;
}
export function availableBerths(s,ports){
  return ports.filter(p=>p.region===s.region&&(p.gulf||p.coastal)&&p.kind!=='barge');
}
export function assistBerth(s,ports,track){
  if(s.dock)return {error:'接岸アシスト作動中'};
  const nearby=availableBerths(s,ports).map(p=>({p,d:offset(s,p).d})).sort((a,b)=>a.d-b.d);
  if(!nearby.length)return {error:'この海域に接岸練習用の岸壁がありません。'};
  // A harbour marker can be some distance from the actual fender face.
  const reach=30000;
  const choices=nearby.filter(o=>o.d<reach+9500).map(({p})=>{
    const t=gulfTarget(p);return {p,d:t?offset(s,t.point).d:Infinity};
  }).filter(o=>o.d<=reach).sort((a,b)=>a.d-b.d);
  if(!choices.length)return {error:nearby[0].p.name+'方面へ接近してください（30 km以内）。'};
  // Honour the selected destination in a cluster of parallel faces.
  const destination=track?.stages?.[s.end]?.name;
  const source=track?.stages?.[s.start]?.name;
  const selected=name=>choices.find(o=>o.p.berth&&o.p.name===name);
  const target=track?.route?.quay?selected(source):selected(destination)??selected(source);
  // Do not silently substitute the next quay if the selected ship cannot fit.
  let failure;
  for(const {p}of target?[target]:choices){
    const plan=berthPlan(p.key,s.ship,p);
    if(!plan||plan.error){failure??=p.name+'　'+(plan?.error||'岸壁未確認');continue;}
    const gap=plan.travel+plan.stop,to=positionAt(plan,s.ship,gap);
    // Kill residual way on the current heading before turning toward the
    // staging point. Do not instantaneously reverse the direction of travel.
    const initial=Math.abs(s.speed)*kt,run=initial*initial/(2*.07);
    const sign=s.speed<0?-1:1,h=s.heading*rad;
    const point=dist=>move(s,dist*sign*Math.sin(h),-dist*sign*Math.cos(h));
    const end=point(run);
    if(shoreCrosses(s,end,s.ship.beam*.5+1)||isLand(end.lon,end.lat))
      return {error:'停止までの水路不足。減速し、沖側から接近してください。'};
    const path=waterPath({...end,ship:s.ship},plan,to,track);
    if(!path)return {error:p.name+'まで水路を確認できません。沖側から手動で接近してください。'};
    const distance=path.reduce((sum,q,i)=>sum+offset(i?path[i-1]:end,q).d,run);
    const d=s.dock={...plan,phase:'transit',path,target:p.name,distance,
      time:0,velocity:Math.abs(s.speed)*kt,gap,lines:0,extension:0};
    if(run>.01)d.brake={end,sign};
    Object.assign(s,{done:false,pilot:false,alert:'',order:0,helm:0,yaw:0,pivoting:false,rejoining:false,rate:Math.min(s.rate,20)});
    delete s.hold;
    return d;
  }
  return {error:failure};
}
function freeSailing(s){
  delete s.dock;delete s.hold;
  Object.assign(s,{done:false,pilot:false,order:0,speed:0,helm:0,yaw:0,rudder:0,pivoting:false,rejoining:false,alert:''});
}
export function releaseBerth(s){
  const d=s.dock;
  if(!d)return false;
  if(d.phase==='transit'){
    const speed=s.speed;freeSailing(s);s.speed=speed;return true;
  }
  if(d.phase!=='connected')return false;
  d.time=0;d.velocity=0;
  d.phase=d.linesOnly?'casting':'disconnecting';
  return true;
}
function shift(s,p){
  const delta=offset(s,p);
  s.driftX+=delta.x;s.driftZ+=delta.z;
  Object.assign(s,ll(p));
}
function transitStep(s,d,dt){
  if(d.brake){
    const {end,sign}=d.brake;
    const to=offset(s,end),speed=Math.max(0,d.velocity-.07*dt);
    const step=Math.min(to.d,(speed+d.velocity)*dt*.5);
    const p=speed&&to.d>.001?move(s,to.x*step/to.d,to.z*step/to.d):end;
    shift(s,p);d.distance=Math.max(0,d.distance-step);d.velocity=speed;
    s.speed=sign*speed/kt;
    if(!speed)delete d.brake;
    return;
  }
  const target=d.path[0],v=target&&offset(s,target);
  const close=!(v?.d>.01);
  const aim=close?d.heading:v.heading;
  const turn=angleDelta(s.heading,aim),yaw=clamp(100/s.ship.length,.46,1.8)*dt;
  s.heading=(360+s.heading+clamp(turn,-yaw,yaw))%360;
  s.rudder+=clamp(-s.rudder,-3*dt,3*dt);
  const speed=close?0:Math.min(kt*Math.min(9,s.ship.speed),Math.sqrt(.065*v.d),v.d*.15+.02);
  d.velocity+=clamp((Math.abs(turn)>22?0:speed)-d.velocity,-.055*dt,.046*dt);
  // Simulated tug assistance for the final heading change.
  const dx=close?0:Math.min(d.velocity*dt,v.d);
  if(!close&&dx>0){
    const p=dx>=v.d?target:move(s,v.x*dx/v.d,v.z*dx/v.d);
    if(isLand(p.lon,p.lat)){freeSailing(s);s.alert='接岸アシスト中止・陸地に接近';return;}
    shift(s,p);d.distance=Math.max(0,d.distance-dx);
  }
  if(target&&(close||dx>=v.d))d.path.shift();
  s.speed=d.velocity/kt;
  if(!target&&Math.abs(turn)<=yaw&&d.velocity<=.001){
    d.phase='approach';d.time=d.velocity=s.speed=0;
  }
}
