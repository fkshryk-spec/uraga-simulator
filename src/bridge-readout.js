import {predictCPA} from './cpa.js';
import {reportFor,selectContact,selectedContact,CPA_METRES,NEAR_METRES} from './traffic-labels.js';
import {shipLabel} from './ship-label.js';
import {formatDistance,distancePreference,distanceUnit,setDistancePreference,useDistanceFor} from './distance.js';
import {performanceCard} from './performance-card.js';
import {KNOT,METRES_PER_NM,METRES_PER_YARD} from './units.js';

// Positive yaw increases heading clockwise. This is not the rudder motor rate.
export function turnRate(yawRate){
  if(!Number.isFinite(yawRate))return '—';
  const rate=yawRate*180/Math.PI*60;
  return (Math.abs(rate)<.05?'':rate<0?'P ':'S ')+Math.abs(rate).toFixed(1)+'°/min';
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

// Keep the setting outside the voyage so changing ships or rebuilding the
// renderer cannot reset it. Storage may be blocked in embedded browsers.
export function setupBridgeInterior(button,notice,refresh,host=globalThis){
  const key='uraga.bridge.interior';
  let enabled=false;
  try{enabled=host.localStorage.getItem(key)==='on';}catch{}
  function sync(){
    button.setAttribute('aria-pressed',String(enabled));
    button.querySelector('b').textContent=enabled?'ON':'OFF';
  }
  sync();
  button.onclick=()=>{
    enabled=!enabled;
    sync();
    try{host.localStorage.setItem(key,enabled?'on':'off');notice.hidden=true;}
    catch{notice.hidden=false;}
    refresh();
  };
  return ()=>enabled;
}

// Both the phone buttons and the departure screens use one device setting.
// Keep it separate from the voyage record, including when storage is blocked.
import {quayControls} from './quay-finish.js';
export function setupGraphics({$,t,tr,view,refresh},host=globalThis){
  const quality=$('graphicsQuality'),qualityKey='uraga.graphics.quality';
  const options=Array.from(quality.options);
  const buttons=options.map(option=>{
    const button=document.createElement('button');
    button.type='button';
    button.value=option.value;
    button.onclick=()=>{
      if(quality.value===option.value)return;
      quality.value=option.value;
      quality.dispatchEvent(new Event('change',{bubbles:true}));
    };
    $('qualityChoices').append(button);
    return button;
  });
  function update(){
    buttons.forEach((button,i)=>{
      button.textContent=options[i].textContent;
      button.setAttribute('aria-pressed',String(button.value===quality.value));
    });
    const hints={
      auto:['端末の負荷に応じて反射や解像度を調整します。','Reflections and resolution adapt to rendering speed.'],
      high:['水面の反射と影を細かく描きます。','Detailed reflections and shadows.'],
      medium:['反射と影を軽くし、解像度を少し下げます。','Lighter reflections and shadows, slightly lower resolution.'],
      light:['水面の反射を省き、文字の鮮明さを保ちます。','Skips reflections and keeps text sharp.']
    };
    t('qualityHint',tr(...hints[quality.value]));
  }
  quality.value='auto';
  try{const saved=host.localStorage.getItem(qualityKey);if(options.some(o=>o.value===saved))quality.value=saved;}catch{}
  view.setQuality(quality.value);
  quality.onchange=()=>{
    try{host.localStorage.setItem(qualityKey,quality.value);$('qualitySession').hidden=true;}
    catch{$('qualitySession').hidden=false;}
    const launch=document.getElementById('launchQuality');if(launch)launch.value=quality.value;
    t('graphicsInfo','');
    view.setQuality(quality.value);
    update();refresh();
  };
  update();
  return update;
}

// Apply defaults only on a fresh departure. A resize or a language switch
// must not undo panels opened deliberately during the voyage.
export function resetSailingPanels(panels,find,phone,automatic){
  automatic.clear();
  for(const [id] of panels){
    const core=id==='views'||id==='dash';
    const panel=find(id);
    panel.classList.toggle('folded',!core||phone);
    panel.scrollTop=0;
    if(core&&phone)automatic.add(id);
  }
}
export function setupBridgeReadout({$,t,tr,getSim,isEnglish,openContact,refresh,view}){
  const dialog=$('instrumentPanel'),units=$('distanceUnits');
  const interior=setupBridgeInterior($('bridgeInterior'),$('interiorSession'),refresh);
  const updateQuality=setupGraphics({$,t,tr,view,refresh});
  if(typeof document!=='undefined'&&document.querySelectorAll)quayControls(document,refresh);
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
  function openSettings(){
    updateQuality();card();dialog.showModal();dialog.scrollTop=0;
  }
  $('instrumentOpen').addEventListener('click',openSettings);
  $('seaTools').append($('qualityOpen'));
  $('qualityOpen').addEventListener('click',openSettings);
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
  return {
    get interior(){return interior();},
    reset(){useDistanceFor(getSim().own.spec);sync();},
    update(){
      const sim=getSim();
      t('bridgeRot',turnRate(sim.own.yawRate+(sim.berthing?.turn??0)));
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
