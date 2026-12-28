import {predictCPA} from './cpa.js';
import {reportFor,selectContact,selectedContact,CPA_METRES,NEAR_METRES} from './traffic-labels.js';
import {shipLabel} from './ship-label.js';
import {formatDistance,distancePreference,distanceUnit,setDistancePreference,useDistanceFor} from './distance.js';
import {performanceCard} from './performance-card.js';
import {KNOT,METRES_PER_NM,METRES_PER_YARD} from './units.js';
import {createBoat,setCruise,stepBoat} from './dynamics.js';
import {commandHelm,orders,settleHelm} from './orders.js';
import {STEP} from './simulation.js';

// Positive yaw increases heading clockwise. This is not the rudder motor rate.
export function turnRate(yawRate){
  if(!Number.isFinite(yawRate))return '—';
  const rate=yawRate*180/Math.PI*60;
  return (Math.abs(rate)<.05?'':rate<0?'P ':'S ')+Math.abs(rate).toFixed(1)+'°/min';
}
// IMO A.526(13) 2.4.1 asks for at least ±30°/min, marked every 1°, 5° and 10°.
// Wider ranges keep the same thirty divisions a side.
export const ROT_RANGES=Object.freeze([30,60,120,300,600,1200,3000,6000]);
const scales=new WeakMap();
// The smallest range holding five minutes of a hard-over turn from full ahead with 5% to spare.
// Still water and a fresh boat, as on the performance card.
export function turnScale(spec){
  if(!spec?.reverseKnots||!spec.maxKnots)return ROT_RANGES[0]; // traffic-only contact
  if(!scales.has(spec)){
    const b=setCruise(createBoat(spec),spec.maxKnots);
    commandHelm(b,Math.max(...orders(spec,spec.maxKnots).angles));
    let peak=0;
    for(let i=0;i<300/STEP;i++){
      stepBoat(b,STEP);
      settleHelm(b);
      peak=Math.max(peak,Math.abs(b.yawRate));
    }
    const need=1.05*peak*180/Math.PI*60;
    scales.set(spec,ROT_RANGES.find(range=>range>=need)??ROT_RANGES.at(-1));
  }
  return scales.get(spec);
}
// Needle position from -1 (port, left end) to 1. No reading rests at zero.
export function turnDeflection(yawRate,full){
  if(!Number.isFinite(yawRate))return {rate:null,position:0,over:false};
  const rate=yawRate*180/Math.PI*60;
  return {rate,position:Math.max(-1,Math.min(1,rate/full)),over:Math.abs(rate)>full};
}
// Every fifth division is drawn as a mark, with a figure at every tenth.
export function turnMarks(full){
  return Array.from({length:13},(_,i)=>{
    const rate=(i-6)*full/6;
    return {rate,label:i%2?'':String(Math.abs(rate))};
  });
}
export function timeToCPA(seconds){
  if(!Number.isFinite(seconds)||seconds<0)return '—';
  const n=Math.round(seconds);
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
}

// Read only. Do not re-order traffic or pin a new contact just by looking at the HUD.
export function bridgeContact(sim,visible){
  const pick=selectedContact(sim),alert=sim.contactAlert?.id;
  let nearest,closing,risk;
  for(const ship of (pick==null&&visible?visible:sim.traffic)){
    if(ship.active===false)continue;
    const selected=pick!==undefined&&String(ship.id)===pick;
    if(!selected&&(pick!==undefined||ship.reference))continue;
    const priority=selected||alert!=null&&ship.id===alert;
    const range=Math.hypot(ship.x-sim.own.x,ship.z-sim.own.z);
    if(!Number.isFinite(range))continue;
    if(!priority&&risk&&range>=risk.range)continue;
    const prediction=predictCPA(sim,ship,reportFor(sim,ship));
    const entry={ship,range,prediction,selected};
    if(priority)return entry;
    if(!nearest||range<nearest.range)nearest=entry;
    if(prediction.seconds!=null){
      if(!closing||range<closing.range)closing=entry;
      if(prediction.distance<=CPA_METRES)risk=entry;
    }
  }
  return risk??closing??nearest;
}

const degrees=angle=>(angle*180/Math.PI%360+360)%360;
const bearing=angle=>String(Math.round(angle)%360).padStart(3,'0')+'°';
export function contactBearing(own,ship,en=false){
  const x=ship.x-own.x,z=ship.z-own.z;
  if(!Number.isFinite(x+z)||(!x&&!z))return {truth:'—',relative:'—'};
  const az=degrees(Math.atan2(x,-z));
  const rel=(az-degrees(own.heading)+540)%360-180;
  const angle=Math.round(Math.abs(rel));
  const relative=!Number.isFinite(angle)?'—':!angle?(en?'Ahead':'正船首'):
    angle===180?(en?'Astern':'正船尾'):(rel<0?(en?'P ':'左 '):(en?'S ':'右 '))+angle+'°';
  return {truth:bearing(az)+'T',relative};
}
export function contactRange(range){
  if(!Number.isFinite(range))return '—';
  const nm=(range/METRES_PER_NM).toFixed(2)+' NM';
  const unit=distanceUnit();
  return nm+(unit==='yd'?' / '+formatDistance(range,unit):
    unit==='m'||range<=NEAR_METRES?' / '+Math.round(range)+' m':'');
}
export function contactMotion(ship){
  const held=ship.voyage?.arrived||ship.line&&ship.wait>0;
  const speed=held?0:(ship.speed??Math.hypot(ship.dx,ship.dz))*(ship.giveWayFactor??1);
  return {course:Number.isFinite(ship.heading)?bearing(degrees(ship.heading)):'—',
    speed:Number.isFinite(speed)?(speed/KNOT).toFixed(1)+' kt':'—'};
}

export function setupBridgeReadout({$,t,tr,getSim,isEnglish,openContact,refresh,view}){
  const dialog=$('instrumentPanel'),units=$('distanceUnits');
  const quality=$('graphicsQuality'),qualityKey='uraga.graphics.quality';
  try{const saved=localStorage.getItem(qualityKey);if(['auto','high','light'].includes(saved))quality.value=saved;}catch{}
  view.setQuality(quality.value);
  quality.onchange=()=>{
    try{localStorage.setItem(qualityKey,quality.value);}catch{$('sessionUnits').hidden=false;}
    view.setQuality(quality.value);refresh();
  };
  let targetId;
  const help=document.querySelectorAll('[data-distances]');
  function sync(){
    units.value=distancePreference();
    const unit=distanceUnit();
    t('unitBadge',unit==='nm'?'NM':unit);
    for(const el of help){
      const phrase=el.dataset[isEnglish()?'en':'ja'];
      el.textContent=phrase.replaceAll('{near}',formatDistance(METRES_PER_NM))
        .replaceAll('{guard}',formatDistance(1000*METRES_PER_YARD)).replaceAll('{halfKm}',formatDistance(500));
    }
  }
  function card(){
    $('shipPerformance').innerHTML=performanceCard(getSim().own.spec,isEnglish(),formatDistance);
  }
  $('instrumentOpen').addEventListener('click',()=>{
    card();dialog.showModal();dialog.scrollTop=0;
  });
  $('instrumentClose').addEventListener('click',()=>dialog.close());
  units.addEventListener('change',()=>{
    $('sessionUnits').hidden=setDistancePreference(units.value);
    sync();card();refresh();
  });
  $('bridgeTarget').addEventListener('click',()=>openContact(targetId));
  function toggleTarget(){
    const sim=getSim();
    selectContact(sim,selectedContact(sim)==null?targetId:null);
    refresh();
  }
  $('contactHold').onclick=toggleTarget;
  const gauge=$('rotGauge');
  // The scale takes a simulated turn. Skip it in windows where the stylesheet never shows the gauge.
  const roomy=matchMedia('(min-width:681px) and (min-height:651px)');
  let full,shown;
  // The HUD runs every frame. Write only what has changed.
  const attr=(name,value)=>{if(gauge.getAttribute(name)!==String(value))gauge.setAttribute(name,value);};
  function rotScale(){
    full=turnScale(getSim().own.spec);
    attr('aria-valuemin',-full);attr('aria-valuemax',full);
    attr('aria-label',tr('回頭角速度計','Rate-of-turn indicator'));
    attr('title',tr('回頭角速度 · 左回頭は左、右回頭は右 · 目盛 ±','Rate of turn · port left, starboard right · scale ±')+full+'°/min');
    $('rotTicks').replaceChildren(...turnMarks(full).map(({rate,label})=>{
      const tick=document.createElement('span');
      tick.style.left=(50+50*rate/full)+'%';tick.textContent=label;
      if(label)tick.className=rate?'figure':'zero';
      return tick;
    }));
  }
  function rotNeedle(yawRate){
    if(!roomy.matches)return;
    if(!full)rotScale();
    const {rate,position,over}=turnDeflection(yawRate,full);
    // Steps of 0.05% of the scale are finer than a pixel.
    const at=Math.round(1000+1000*position);
    if(at!==shown){
      shown=at;
      $('rotNeedle').style.left=at/20+'%';
      // One bar in both colours, clipped from the centre to the needle.
      $('rotFill').style.clipPath='inset(0 '+(2000-Math.max(at,1000))/20+'% 0 '+Math.min(at,1000)/20+'%)';
    }
    gauge.classList.toggle('turning',Math.abs(rate)>=.05);
    gauge.classList.toggle('over',over);
    attr('aria-valuenow',Math.round(rate*10)/10);
    attr('aria-valuetext',turnRate(yawRate));
  }
  return {
    reset(){useDistanceFor(getSim().own.spec);sync();full=0;rotNeedle(getSim().own.yawRate);},
    update(){
      const sim=getSim();
      t('bridgeRot',turnRate(sim.own.yawRate));
      rotNeedle(sim.own.yawRate);
      const pick=selectedContact(sim);
      let entry=bridgeContact(sim,view.visibleContacts);
      if(pick!=null&&!entry){
        selectContact(sim,null);
        entry=bridgeContact(sim,view.visibleContacts);
      }
      targetId=entry?.ship.id;
      view.highlightContact(targetId);
      const name=entry?shipLabel(entry.ship.name,targetId)||String(targetId):'—';
      const result=entry?.prediction;
      t('targetName',name);
      const fixed=!!entry?.selected,mode=fixed?tr('固定','Pinned'):tr('自動','Auto');
      t('targetMode',mode);
      const button=$('bridgeTarget'),title=tr('AIS詳細で対象を選択','Pick in AIS details')+' · '+name;
      if(button.disabled!==$('aisDetails').disabled)button.disabled=$('aisDetails').disabled;
      if(button.title!==title)button.title=title;
      t('bridgeRange',contactRange(entry?.range));
      t('bridgeCPA',formatDistance(result?.distance));
      t('bridgeTCPA',timeToCPA(result?.seconds));
      const hidden=!entry||(!fixed&&$('trafficLabels').value==='off');
      if($('bridgeReadout').hidden!==hidden)$('bridgeReadout').hidden=hidden;
      button.classList.toggle('pinned',fixed);
      if(!entry)return;
      const {truth,relative}=contactBearing(sim.own,entry.ship,isEnglish());
      const {course,speed}=contactMotion(entry.ship);
      t('contactTrue',truth);t('contactRelative',relative);
      t('contactCourse',course);t('contactSpeed',speed);
      t('contactHold',fixed?tr('固定解除','Unpin'):tr('目標固定','Pin target'));
      if($('contactHold').getAttribute('aria-pressed')!==String(fixed))$('contactHold').setAttribute('aria-pressed',String(fixed));
    }
  };
}
