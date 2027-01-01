// The practice beach is a game-only stop on the Niijima outline.
// Neither the slope, the depth nor the site's suitability was surveyed.
import {stopActuators,resetDocking} from './docking-drive.js';
export const beachPart=350;
export function landingExercise(projection){
  const {x,z}=projection.local(139.255024,34.386);
  const point=range=>{
    const {lon,lat}=projection.inverse({x:x-range*.99588,z:z-range*.0907});
    return [lon,lat];
  };
  return {beach:true,quay:true,site:{key:'sand'},points:[point(45),point(41)]};
}
function onBeach(sim){
  if(!sim.west?.route.izu?.beach)return false;
  const a=sim.west.path[0],b=sim.own;
  return Math.hypot(b.x-a.x,b.z-a.z)<1.5&&Math.cos(b.heading-1.6616)>.996;
}
export function landingAllowed(sim){
  const b=sim.own;
  if(!b.spec.transport||sim.ended||b.speed**2>.0004||b.throttle||b.docking?.powered||sim.automatic||sim.anchor||sim.ocean?.pilot)return false;
  if(b.spec.appearance==='transport80')return onBeach(sim);
  return b.spec.appearance==='transport120'&&sim.mooring?.side===1&&sim.mooring.edge.key?.startsWith('izu-')&&
    sim.mooring.work?.brake===true&&sim.mooring.work.release==null;
}
export function cargoOrder(sim,op){
  const b=sim.own;
  if(!b.spec.transport)return false;
  if(op==='open'&&landingAllowed(sim)){b.openRamp=true;return true;}
  if(op==='close'&&!(b.cargoTarget!=null)){b.openRamp=false;return true;}
  if((op==='load'||op==='unload')&&landingAllowed(sim)&&b.ramp===1&&b.openRamp&&b.cargoTarget==null){
    b.cargoTarget=op==='load'?0:1;
    return true;
  }
  return false;
}
function approach(v,to,step){return Math.abs(to-v)<=step?to:v+Math.sign(to-v)*step;}
export function landingStep(sim,dt){
  const b=sim.own;
  if(!b.spec.transport)return false;
  if(!b.openRamp&&!b.ramp)return onBeach(sim)&&!b.throttle&&!b.docking?.powered&&Math.abs(b.speed)<.02;
  stopActuators(b);resetDocking(b);b.speed=b.yawRate=0;
  if(!landingAllowed(sim)){b.openRamp=false;b.cargoTarget=null;}
  b.ramp=approach(b.ramp||0,b.openRamp?1:0,dt/12);
  if(b.ramp===1&&b.cargoTarget!=null){
    b.unloaded=approach(b.unloaded||0,b.cargoTarget,dt/60);
    if(b.cargoTarget===b.unloaded)b.cargoTarget=null;
  }
  return true;
}
export function landingPanel(){
  const panel=document.createElement('div');
  panel.id='landingPanel';panel.className='landingControls';
  panel.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:22;background:#082a37ed;color:#e7faff;border:1px solid #73ccbc77;border-radius:9px;padding:7px 9px;max-width:94vw;font-size:12px;text-align:center';
  const label=document.createElement('span'),door=document.createElement('button'),load=document.createElement('button');
  for(const control of [door,load]){
    control.type='button';
    control.style.cssText='padding:5px;margin:0 0 0 5px;font-size:12px';
  }
  panel.hidden=true;panel.append(label,door,load);document.body.append(panel);
  let current;
  door.onclick=()=>cargoOrder(current,current.own.openRamp?'close':'open');
  load.onclick=()=>cargoOrder(current,current.own.unloaded?'load':'unload');
  return (s,show,en)=>{
    current=s;
    const b=s.own;
    panel.hidden=!show||!b.spec.transport||!(s.west?.route.izu?.beach||b.ramp||s.mooring&&s.mode==='izuRun'&&b.spec.appearance==='transport120');
    if(panel.hidden)return;
    const t=(a,c)=>en?c:a,cargo=b.cargoTarget!=null;
    const text=(s.west.route.izu?.beach?t('模擬着浜','Practice beach'):t('右舷荷役','Starboard'))+' · '+
      (cargo?t('積載 ','Load ')+Math.round(100*(1-b.unloaded))+'%':b.ramp&&b.ramp<1?t('ランプ ','Ramp ')+Math.round(b.ramp*100)+'%':!b.openRamp&&!landingAllowed(s)?s.mooring?.side===1?t('係留作業中','Securing lines'):t('停止・位置確認','Check stop and position'):b.unloaded?t('陸揚げ済','Unloaded'):t('積載中','Loaded'));
    if(label.textContent!==text)label.textContent=text;
    const set=(el,title)=>{if(el.textContent!==title)el.textContent=title;};
    set(door,b.openRamp?t('格納','Stow'):t('ランプ展開','Lower ramp'));door.disabled=cargo||(!b.openRamp&&!landingAllowed(s));
    set(load,(cargo?b.cargoTarget===0:b.unloaded)?t('積む','Load'):t('降ろす','Unload'));load.disabled=!b.openRamp||b.ramp!==1||cargo;
  };
}
