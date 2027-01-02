import {wrap,seasonDate,forecast,accretion} from './north-weather.js';
import {windLNG,wingStep} from './wind-lng.js';
import {hokkaidoSea} from './hokkaido-weather.js';
import {ports} from './north-routes.js';
import {balticRoute,nordicIce} from './nordic-ice.js';
import {iceShips,iceReport,stepIce} from './north-ice.js';
export const rad=Math.PI/180,m=111195,kt=1852/3600;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const polar=region=>region==='ne'||region==='nw';
const model={supply:'utility',lng:'lng',container:'cargo',tanker:'tanker',bulk:'bulk190',breaker:'icebreaker',cargo:'generalCargo',cruise:'passenger',research:'cable'};
const civilian=[
 ['cargo','一般貨物船',98,16,5,13,'generalCargo'],['reefer','冷凍運搬船',105,17,5.1,14,'jpCoaster'],
 ['trawler','トロール船',39,9,3.8,11,'fishing'],['squid','イカ釣り漁船',47,9,3.5,12,'fishing'],
 ['container','コンテナ船',200,32,11,19,'cargo'],['tanker','燃料タンカー',118,19,6,15,'tanker'],
 ['research','調査船',72,14,4,13,'utility'],['cruise','探検クルーズ船',108,18,4.7,15,'passenger'],
 ['tour','大型クルーズ船',279,34,8.6,20,'passenger'],['pleasure','ヨット',15,4,2,7,'pleasure'],
 ['ferry','旅客フェリー',145,24,6.3,19,'ferry145'],['roro','RORO船',170,26,7.1,18,'roro'],
 ['whale','観鯨船',26,7,2.3,11,'utility'],['bulk','ばら積み船',190,30,10,14,'bulk190']
];
import {seaPatrols} from './patrol-register.js';
export function fleet(region){
  const regular=civilFleet(region);
  return polar(region)?regular:regular.concat(seaPatrols);
}
function civilFleet(region){
  if(region==='gulf')return [
    {id:'crude',name:'原油タンカー180m級',length:180,beam:32.2,draft:11,speed:15.3,model:'tanker'},
    {id:'lng',name:'LNG船290m級',length:289.5,beam:49,draft:11.9,speed:19.5,model:'lng'},
    {id:'vlcc',name:'超大型原油船330m級',length:330,beam:60,draft:20,speed:15.8,model:'tanker'}
  ];
  if(region==='me')return [
    {id:'shortsea',name:'沿岸貨物船',length:56,beam:10,draft:3.5,speed:12,model:'jpCoaster'},
    ...civilFleet('gulf').filter(v=>v.id!=='crude'),
    {...civilFleet('gulf').find(v=>v.id==='vlcc'),id:'vlccBlack',name:'超大型原油船330m級・黒色船体'},
    {...windLNG},
    {id:'suezmax',name:'スエズマックス原油船',length:274,beam:48,draft:16,speed:15,model:'tanker'},
    {id:'aframax',name:'アフラマックス原油船',length:245,beam:44,draft:14.7,speed:15,model:'tanker'},
    {id:'lpg',name:'LPG船',length:225,beam:36,draft:11.5,speed:17,model:'lng'},
    {id:'product',name:'プロダクトタンカー',length:180,beam:32,draft:10.5,speed:14,model:'tanker'},
    {id:'container',name:'コンテナ船',length:200,beam:32,draft:11,speed:19,model:'cargo'}
  ];
  if(region==='no')return [...civilFleet('ak').filter(v=>['cargo','cruise','tour','ferry','trawler'].includes(v.id)),{...iceShips.breaker,model:'icebreaker'}];
  if(polar(region))return Object.entries(iceShips).filter(([id])=>region==='nw'?!['lng','bulk','tanker'].includes(id):id!=='supply')
    .map(([id,s])=>({...s,id,model:model[id]}));
  const local=region==='jp'?[['tuna','まぐろ漁船',25,5.4,2.1,10,'fishing'],['shortsea','小型貨物船',56,10,3.5,12,'jpCoaster'],['cruise230','クルーズ船230m級',230,29.8,6.7,20,'cruise230'],...civilian]:civilian;
  return local.filter(([id])=>region==='fk'?!['ferry','roro','whale','bulk'].includes(id):
    region==='cu'?!['squid','whale','reefer','roro'].includes(id):!['reefer','squid'].includes(id))
    .map(([id,name,length,beam,draft,speed,model])=>({id,name,length,beam,draft,speed,model}))
    .concat(['af','cn','sa','ak','uk'].includes(region)?[{...windLNG}]:[]);
}
export const shape=ship=>ship.patrol?ship.appearance:({pleasure:'oceanYacht',cruise:'polarCruise',tour:'polarCruise'})[ship.id]||ship.model||model[ship.id]||'generalCargo';
export function offset(a,b){
  const x=wrap(b.lon-a.lon)*Math.cos((a.lat+b.lat)*.5*rad)*m,z=(a.lat-b.lat)*m;
  return {x,z,d:Math.hypot(x,z),heading:(Math.atan2(x,-z)/rad+360)%360};
}
export function move(p,x,z){
  const lat=p.lat-z/m;
  return {lon:wrap(p.lon+x/(m*Math.cos((lat+p.lat)*.5*rad))),lat};
}
export function chart(route){
  const points=[],stages=[];
  let at=0,segment='';
  for(const [lon,lat,name,draft] of route.points){
    if(name)segment=name;
    const p={at,lon,lat,name,draft,segment};
    if(points.length){
      const a=points.at(-1),d=offset(a,p);
      a.heading=d.heading;
      at+=d.d;p.at=at;
    }
    points.push(p);
    if(name)stages.push(p);
  }
  const end=points.at(-1);end.heading=points.at(-2).heading;
  if(!end.name)stages.push({...end,name:'終点'});
  function position(at){
    let lo=0,hi=points.length-1;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(points[mid].at<=at)lo=mid;else hi=mid;}
    const a=points[lo],b=points[hi],f=(at-a.at)/Math.max(.01,b.at-a.at);
    return {lon:wrap(a.lon+f*wrap(b.lon-a.lon)),lat:a.lat+(b.lat-a.lat)*f,heading:a.heading,
      segment:at>=b.at?b.segment:a.segment,index:lo};
  }
  return {points,stages,length:at,position,route};
}
export const groupFor=route=>route.gulf?'gulf':route.region;
export function panamaHandoff(s,track){
  // Existing playable canal uses the original locks, not the newer wider chambers.
  return s.done&&track.route.gulf&&track.route.exit==='west'&&s.end===track.stages.length-1&&
    s.ship.id==='crude'&&s.ship.length<=289.6&&s.ship.beam<=32.31&&s.ship.draft<=12.04?'tanker':null;
}
export function initial(track){
  const {id,region}=track.route,ships=fleet(groupFor(track.route));
  const ship=track.route.defaultShip??({'ne-khatanga':'research','ne-yenisei':'research','is-ferry':'ferry','cu-coast':'pleasure'})[id]??
    ({ne:'container',nw:'research',is:'cruise',fk:'cargo',cu:'cruise'})[region];
  return {id,region,ship:ships.find(s=>s.id===ship)??ships[0],season:id==='jp-ice'?'drift':region==='fk'||balticRoute(track.route)?'winter':'summer',
    formation:'normal',role:'merchant',mode:'live',manual:5,weather:'live',phenomenon:'降雪',easy:true,
    start:0,end:track.stages.length-1,rate:20,permit:true,lightSnow:false,water:true};
}
export function status(s,p,w,obs=null){
  if(balticRoute(s))return nordicIce(s,p,w,iceShips.breaker);
  if(!polar(s.region))return null;
  return iceReport({...s,...p,...w,route:s.region,ship:s.ship.id,obs});
}
export function limits(s,track){
  const {region,ship}=s;
  let {start,end}=s;
  const id=track.route.id;
  if(ship.patrol&&polar(track.route.region))return {end,error:'北極海航路の対象船外'};
  if(/^jp-(miura|misaki)/.test(id)&&ship.length>40)return {end,error:'三崎・諸磯は小型船と漁船（40 m以下の模擬制限）。大型船は沖合で航行してください。'};
  if(region==='nw'&&ship.id==='container'&&!['nw-deep','nw-nome'].includes(id))return {end,error:'コンテナ船は北側の深い代替路とノーム沖だけの模擬設定です。'};
  if(/^(jp-(hario|lagoon)|af-(nile|niger))$/.test(id)&&ship.length>30)return {end,error:'狭い水路は全長30 m以下の小型船に限定（模擬）。'};
  if(id==='sa-panama'&&(ship.length>289.6||ship.beam>32.31||ship.draft>12.04))return {end,error:'旧閘門側の模擬寸法を超えます。新閘門側を選択してください。'};
  if(track.route.gulf){
    if(!fleet('gulf').some(v=>v.id===ship.id))return {end,error:'原油タンカーかLNG船を選択してください。'};
    const offshore=track.stages.findIndex(p=>p.name==='メキシコ湾');
    if(ship.id==='vlcc'&&track.route.key!=='loop'&&start<offshore)
      return {end,error:'喫水20 m級は港内対象外。海上原油港か、メキシコ湾以遠から出航してください。'};
    if(track.route.exit==='west'&&end===track.stages.length-1&&ship.id!=='crude'&&!ship.patrol)
      return {end,note:'この船型はコロン沖まで。模擬運河の旧閘門の寸法を超えます。'};
  }
  if(region==='fk'&&(ship.length>165||ship.beam>26||ship.draft>5.5)){
    const gate=track.stages.findIndex(p=>p.name.includes('ポート・ウィリアム'));
    const inside=p=>/スタンリー港|ナローズ|Narrows|FIPASS/i.test(p.name);
    if(gate>=0&&gate>start&&gate<end&&track.stages.slice(gate+1,end+1).some(inside))
      return {end:gate,tender:true,note:'大型・深喫水船はポート・ウィリアムで錨泊。上陸はテンダーを使用（模擬）。'};
    if(track.stages.slice(start,end+1).some(inside))return {end,error:'狭水道の模擬制限を超えます。小型船か湾外出発を選択してください。'};
  }
  // Estimated passage depths cannot establish a navigation restriction.
  return {end};
}
export function embark(options,track,now){
  const lim=limits(options,track);
  const at=track.stages[options.start].at,p=track.position(at);
  const s={...options,...p,epoch:seasonDate(options.season,p.lon,now),at,until:track.stages[lim.end].at,
    goal:track.stages[lim.end].name,tender:!!lim.tender,pilot:true,order:Math.min(10,options.ship.speed),
    speed:0,helm:0,rudder:0,yaw:0,icing:0,snow:0,heel:0,windage:1,addedMass:0,elapsed:0,iceState:{},wake:[],driftX:0,driftZ:0,
    done:false,paused:false,alert:''};
  if(s.ship.id==='windlng')wingStep(s,forecast(s),0,ports);
  return s;
}
// Project in the ship's local tangent plane. Only adjacent legs are eligible:
// several ports use exactly the same channel inbound and outbound.
function progress(s,track){
  const cosine=Math.cos(rad*s.lat),start=track.stages[s.start].at;
  let best=Infinity,at=s.at;
  for(const i of [s.index,s.index-1,s.index+1]){
    const a=track.points[i],b=track.points[i+1];
    if(!a||!b||b.at<=start||a.at>=s.until)continue;
    const x=wrap(b.lon-a.lon)*cosine,z=a.lat-b.lat;
    const dx=wrap(s.lon-a.lon)*cosine,dz=a.lat-s.lat;
    const f=clamp((dx*x+dz*z)/(x*x+z*z),0,1);
    const distance=Math.hypot(x*f-dx,z*f-dz)*m;
    const projected=a.at+f*(b.at-a.at);
    // Resolve equal distances on return passages without skipping a turn.
    const score=distance+Math.abs(projected-s.at)*.005;
    if(score<best){best=score;at=projected;}
  }
  s.at=clamp(at,start,s.until);
  const p=track.position(s.at);
  s.segment=p.segment;s.index=p.index;
  return offset(s,p).d;
}
export function rejoin(s,track){
  const distance=progress(s,track);
  s.rejoining=distance>.25;s.pilot=true;s.helm=0;s.yaw=0;s.pivoting=false;
}
export function sampleState(s,feeds={}){
  const w=forecast(s,feeds.weather);
  if(s.region==='jp')hokkaidoSea(s,w,feeds.jma);
  const ice=status(s,s,w,feeds.ice);
  return {w,ice};
}
export function advance(s,track,feeds,seconds,isLand=()=>false){
  let {w,ice}=sampleState(s,feeds),convoy=ice;
  // Preserve a rescue in progress while paused or displaying a saved voyage.
  if(ice&&(s.paused||s.done||seconds<=0)){
    return {w,ice:stepIce({...s.iceState},ice,0,s.speed,s.heading)};
  }
  for(let left=seconds;left>1e-7&&!s.paused&&!s.done;){
    const point=track.points[s.index],nextPoint=track.points[s.index+1],remaining=s.until-s.at;
    const turn=wrap(nextPoint.heading-point.heading);
    const pivot=Math.abs(turn)>40&&nextPoint.at<s.until;
    const toStop=s.rejoining?Math.hypot(remaining,offset(s,track.position(s.at)).d):
      pivot?nextPoint.at-s.at:remaining;
    const dt=Math.min(left,s.pilot&&!s.rejoining&&!s.pivoting&&nextPoint.at-s.at>300?15:1);
    left-=dt;
    if(ice)convoy=stepIce(s.iceState,ice,dt,s.speed,s.heading);
    s.elapsed+=dt;s.epoch+=dt*1000;
    accretion(s,w,dt);
    const blocked=ice?.blocked;
    const close=track.stages.some(p=>Math.abs(p.at-s.at)<1500);
    const ceiling=Math.min(convoy?.speed??s.ship.speed,s.pilot&&close?7:s.ship.speed);
    const resist=clamp(1-.035*w.wave-s.icing*.23-(ice?.snow??0)*(s.water?.04:.13),.42,1);
    const tau=8+s.ship.length*.125;
    const pod=s.ship.id==='cruise230'&&!s.pilot;
    if(pod){
      const delta=wrap(s.helm-s.rudder);
      s.rudder=wrap(s.rudder+clamp(delta,-10*dt,10*dt));
    }
    const wing=s.ship.id==='windlng'?wingStep(s,w,dt,ports):null;
    let goal=Math.min(s.order,ceiling)*resist*(pod?Math.cos(s.rudder*rad):1);
    if(wing&&!blocked)goal=clamp(goal+wing.assist,-5,ceiling);
    if(s.pilot&&goal>0){
      // Ease to a crawl at a hard turn or final stop. A very small residual
      // makes the last metre finite even with fractional animation steps.
      goal=Math.min(goal,Math.max(.12,toStop/(kt*(3.5*tau+10))));
    }
    s.speed+=(goal-s.speed)*(1-Math.exp(-dt/tau));
    if(blocked&&s.speed>0)s.speed=0;
    s.alert=blocked?ice.reason:s.icing>.43?'着氷で復原性低下。減速し変針・避難を検討':s.icing>.2?'着氷が進行中。風上側と横傾斜に注意':'';
    const old={lon:s.lon,lat:s.lat};
    const lastSegment=s.segment;
    if(s.pilot){
      // Bearing varies along long high-latitude legs. Do not look around a
      // switchback before reaching its waypoint, or run through a stop.
      const lead=Math.max(35,s.ship.length*1.4);
      const backing=s.order<0&&s.rejoining;
      const target=track.position(backing?Math.max(s.at-lead,track.stages[s.start].at):
        Math.min(s.at+lead,nextPoint.at,s.until));
      const aim=offset(s,target);
      let bearing=aim.d>.01?aim.heading:point.heading;
      if(!s.rejoining&&!pivot&&nextPoint.at<s.until){
        // Start checking the helm half a turn before gentler bends.
        const run=Math.max(20,Math.abs(turn)*Math.max(s.speed,0)*kt/3.6);
        bearing+=turn*.5*clamp(1-(nextPoint.at-s.at)/run,0,1);
      }
      const error=wrap(bearing+(backing?180:0)-s.heading);
      const change=clamp(error,-dt*1.8,dt*1.8);
      s.heading=(360+s.heading+change)%360;
      s.rudder+=clamp(-s.rudder,-3*dt,3*dt);
      if(Math.abs(error)>40)s.pivoting=true;
      if(s.pivoting){
        s.speed=0; // assisted turn on the spot
        if(Math.abs(error-change)<2)s.pivoting=false;
      }
      if(s.rejoining){
        // Chase a sliding point, never an already passed point. The pilot
        // compensates for drift just like on the charted legs.
        const h=s.heading*rad;
        const distance=clamp(s.speed*kt*dt,-aim.d,aim.d);
        const next=move(s,distance*Math.sin(h),-distance*Math.cos(h));
        if(isLand(next.lon,next.lat)){
          s.alert='海岸線に接近。手動で離れて再開';s.speed=0;s.order=0;
        }else Object.assign(s,next);
        const cross=progress(s,track);
        if(cross<.25&&(Math.abs(error)<3||s.at>=s.until))s.rejoining=false;
      }else{
        const next=clamp(s.at+s.speed*kt*dt,track.stages[s.start].at,Math.min(s.until,nextPoint.at));
        const p=track.position(next);
        if(pivot&&next===nextPoint.at){s.speed=0;s.pivoting=true;}
        if(next===track.stages[s.start].at&&s.speed<0)s.speed=0;
        s.at=next;s.lon=p.lon;s.lat=p.lat;s.index=p.index;s.segment=p.segment;
      }
    }else{
      if(!pod)s.rudder+=clamp(s.helm-s.rudder,-3*dt,3*dt);
      const vector=pod?Math.sin(s.rudder*rad)*s.order:0;
      s.yaw+=((pod?vector*.098:s.rudder/35*s.speed*kt*23/s.ship.length)-s.yaw)*(1-Math.exp(-dt/7));
      s.heading=(360+s.heading+s.yaw*dt)%360;
      const h=s.heading*rad,u=w.windDir*rad,c=w.currentDir*rad;
      const v=s.speed*kt,wind=.018*w.windMS*s.windage;
      const air=wind*(pod?1.38:1);
      const dx=-air*Math.sin(u)+w.currentKt*kt*Math.sin(c),dz=air*Math.cos(u)-w.currentKt*kt*Math.cos(c);
      if(pod&&s.hold){
        const error=offset(s,s.hold),f=1-Math.exp(-dt/4);
        s.hold.x+=f*(clamp(error.x*.093-dx,-1.4,1.4)-s.hold.x);
        s.hold.z+=f*(clamp(error.z*.093-dz,-1.4,1.4)-s.hold.z);
        s.yaw+=f*(clamp(wrap(s.hold.heading-s.heading)*.14,-.6,.6)-s.yaw);
      }
      const slip=wing?.leeway??0;
      const next=move(s,(v*Math.sin(h)+dx-vector*.084*Math.cos(h)+(s.hold?.x||0)+slip*Math.cos(h))*dt,
        (-v*Math.cos(h)+dz-vector*.084*Math.sin(h)+(s.hold?.z||0)+slip*Math.sin(h))*dt);
      if(isLand(next.lon,next.lat)){
        s.alert='海岸線に接近。後進または針路変更';s.speed=0;s.order=0;
      }else Object.assign(s,next);
      progress(s,track);
    }
    if(s.segment!==lastSegment||Math.floor(s.epoch/900000)!==Math.floor((s.epoch-dt*1000)/900000)){
      ({w,ice}=sampleState(s,feeds));convoy=ice;
    }
    const delta=offset(old,s);
    s.driftX+=delta.x;s.driftZ+=delta.z;
    if(s.at>=s.until&&s.pilot&&!s.rejoining){s.speed=0;s.done=true;s.alert=s.tender?'湾外に錨泊・テンダーで上陸（模擬）':'目的地に到着';}
  }
  return {w,ice:convoy};
}
