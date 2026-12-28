import {predictCPA} from './cpa.js';
import {reportFor,selectedContact} from './traffic-labels.js';
import {shipLabel} from './ship-label.js';
import {formatDistance,distancePreference,distanceUnit,setDistancePreference,useDistanceFor} from './distance.js';
import {performanceCard} from './performance-card.js';
import {METRES_PER_NM,METRES_PER_YARD} from './units.js';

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
export function bridgeContact(sim){
  const pick=selectedContact(sim),alert=sim.contactAlert?.id;
  let nearest,closing;
  for(const ship of sim.traffic){
    if(ship.active===false)continue;
    const selected=pick!==undefined&&String(ship.id)===pick;
    if(!selected&&(pick!==undefined||ship.reference))continue;
    const priority=selected||alert!=null&&ship.id===alert;
    const range=Math.hypot(ship.x-sim.own.x,ship.z-sim.own.z);
    if(!Number.isFinite(range))continue;
    if(!priority&&closing&&range>=closing.range)continue;
    const prediction=predictCPA(sim,ship,reportFor(sim,ship));
    const entry={ship,range,prediction,selected};
    if(priority)return entry;
    if(!nearest||range<nearest.range)nearest=entry;
    if(prediction.seconds!=null)closing=entry;
  }
  return closing??nearest;
}

export function setupBridgeReadout({$,t,tr,getSim,isEnglish,openContact,refresh}){
  const dialog=$('instrumentPanel'),units=$('distanceUnits');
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
  return {
    reset(){useDistanceFor(getSim().own.spec);sync();},
    update(){
      const sim=getSim();
      t('bridgeRot',turnRate(sim.own.yawRate));
      const entry=bridgeContact(sim);
      targetId=entry?.ship.id;
      const name=entry?shipLabel(entry.ship.name,targetId)||String(targetId):'—';
      const result=entry?.prediction;
      t('targetName',name);
      t('targetMode',selectedContact(sim)!=null?tr('選択','Pick'):tr('自動','Auto'));
      const button=$('bridgeTarget'),title=tr('AIS詳細で対象を選択','Pick in AIS details')+' · '+name;
      if(button.disabled!==$('aisDetails').disabled)button.disabled=$('aisDetails').disabled;
      if(button.title!==title)button.title=title;
      t('bridgeRange',formatDistance(entry?.range));
      t('bridgeCPA',formatDistance(result?.distance));
      t('bridgeTCPA',timeToCPA(result?.seconds));
    }
  };
}
