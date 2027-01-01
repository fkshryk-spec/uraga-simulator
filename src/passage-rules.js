import {regions} from './world.js';
import {coastalKeys,domesticNote} from './coastal-fleet.js';
import {fitLabel,fitReasons,waterDimensions} from './harbour-dimensions.js';
import ships from '../data/ships.json' with {type:'json'};

import {shipHeight} from './ship-height.js';
import {jpClearances} from './jp-clearances.js';
const civilian=new Set(['container','cadetGinga','cadetSeiun','cadetNippon','cadetKaiwo',
  'container364','container400','lng','cape290','roro','cable','tanker','vlcc','jetfoil30',
  'ferry73','ropax','ferry144','cruise230','ferry199','ferry224','pleasure','liner1912','bulk190']);
export const estimatedAir=id=>shipHeight(id).height;
// Published regular-transit dimensions only. Estimated air drafts must
// not disqualify a vessel. The Panamax voyage uses the original locks.
export const envelopes={
  suez:{length:400,beam:254.25*.3048},
  panama:{length:289.6,beam:32.31,draft:12.04},
  redSea:{length:400,beam:254.25*.3048}
};
export const foreign=id=>!!regions[id]&&!regions[id].domestic;
// The restriction belongs to the whole passage (including return legs),
// not just to the currently selected start point.
export const civilianOnly=id=>id==='ondoKure'||foreign(id)||!!regions[id]?.civilOnly;
export const historicWarship=spec=>[spec?.appearance,spec?.id,spec?.model].some(id=>id==='kurofune'||id==='historic132'||id==='historic263'||(ships[id]?.carrierPeriod||ships[id]?.periodExtra));
// Check the recorded identity as well as the active hull on voyage restoration.
export const navalHull=spec=>historicWarship(spec)||spec?.naval===true||
  [spec?.model,spec?.appearance,spec?.id].some(key=>key==='naval'||key==='escort'||key==='opv90'||ships[key]?.model==='escort');
// Selection rule for this simulator course only. Avoid latitude tests in world sailing.
export const syowaBlocked=(en=false)=>en?'Icebreakers only':'砕氷船以外は入れません';
export const civilianNotice=(mode,en=false)=>mode==='syowa'?(en?'Syowa is an icebreaker-only course in this simulator.':'昭和基地コースは砕氷船専用です（ゲーム内の制限）'):foreign(mode)
  ?(en?'Overseas · civilian vessels and coast guard patrol vessels only.':'海外海域では民間船と巡視船のみ選択できます')
  :mode==='ondoKure'||regions[mode]?.civilOnly?(en?'Civilian and patrol vessels only':'民間船・巡視船のみ選択できます'):'';
export const cubaRoute=mode=>mode==='cubaLoop'||regions[mode]?.pack==='cuba';
export function cubaNotice(mode,en=false){
  if(!cubaRoute(mode))return null;
  return en?{
    ships:'No warships on this Cuba route. Civilian vessels and coast guard patrol vessels only.',
    cargo:'Direct US voyages assume authorized or exempt cargo. Vessels trading in Cuba generally cannot enter a US port to load or unload freight for 180 days after leaving Cuba.'
  }:{
    ships:'このキューバ航路に軍艦は入れません。民間船と巡視船が対象です。',
    cargo:'米国との直航は米国の許可・適用除外等の条件を満たした貨物を想定しています。キューバで取引した船は、出港後原則180日間、荷役目的で米国に入港できません。'
  };
}
export function operatingDraft(mode,id){
  return mode==='panama'&&id==='container'?12:ships[id]?.draft;
}
export function excluded(mode,id,en=false){
  if(mode==='world'&&navalHull(ships[id]))return en?'Civilian vessels only in world sailing':'世界航行では民間船のみ選択できます';
  if(mode==='koyoKure'&&id==='container400')return en?'The 400 m hull overlaps land at the course start (simulation only).':'コース開始地点で400 m級の船体が陸地に重なるため選択不可（模擬上の制限）';
  if(mode==='panama'&&id==='container400')return en?'Too long even for the new locks (370.33 m).':'新閘門でも全長上限370.33 mを超えるため通航不可';
  if(mode==='syowa')return id==='icebreaker'?'':syowaBlocked(en)+(ships[id]?.domesticOnly?
    (en?' · ':'。')+domesticNote(en):(en?'':'（砕氷船専用コース）'));
  // Only the explicitly registered non-naval coast guard models get this
  // exception. The naval OPV, other naval hulls and AIS filters are unchanged.
  const patrol=ships[id]?.patrol&&ships[id].model==='servicePatrol'&&!navalHull(ships[id]);
  if(patrol&&['ne','nw'].includes(mode))return en?'Arctic passages unavailable':'北極海航路の対象船外';
  if(id==='icebreaker')return en?'Syowa course only':'昭和基地コース専用';
  if(id==='pctc')return mode==='irago'?'':en?'Nagoya passage only':'伊良湖水道・名古屋港コース専用';
  // Only these small civilian game models are offered. This is not a real
  // vessel clearance test or a legal restriction on other ship types.
  if(mode==='ondoKure'){
    if(!patrol&&!civilian.has(id)&&!coastalKeys.includes(id))return civilianNotice(mode,en);
    if(patrol&&ships[id].draft>5)return en?'Draft exceeds 5 m':'音戸瀬戸の整備水深5mを超過';
    const air=shipHeight(id).height;
    if(air==null)return en?'Vessel height unknown':'水面上高は未確認';
    if(air>=jpClearances['音戸大橋'].height)return en?'Too tall for Ondo Bridge':'音戸大橋の高さ制限';
    return patrol||id==='pleasure'||coastalKeys.includes(id)?'':en?'Small civilian models only':'音戸瀬戸は小型の民間船のみ';
  }
  if(ships[id]?.transport&&regions[mode]?.civilOnly)return civilianNotice(mode,en);
  if(ships[id]?.domesticOnly)return foreign(mode)||mode==='world'?domesticNote(en):'';
  if(id==='bulk190'&&mode!=='djibouti')return en?'Djibouti only':'ジブチ港限定';
  // This bulker has a single, fully loaded condition. Filter against
  // published approach dimensions before an area chart has been loaded.
  // The departure check still measures local geometry and tidal clearance.
  if(id==='cape290'&&waterDimensions[mode]){
    const space=mode==='cairns'?{...waterDimensions[mode],depth:9}:waterDimensions[mode];
    const reasons=fitReasons(ships[id],space,en);
    if(reasons.length)return fitLabel(en)+' · '+reasons.join(' / ')+(en?' (reference depth, no tide)':'（基準水深・潮位補正なし）');
  }
  if(!civilianOnly(mode))return '';
  if(regions[mode].commercial&&!patrol&&(!civilian.has(id)||id==='pleasure'))
    return en?'Merchant or coast guard patrol vessels only':'商船と巡視船のみ選択できます';
  if(!civilian.has(id)&&!patrol)return civilianNotice(mode,en);
  const model=ships[id],caps={...envelopes[mode]};
  if(mode==='panama'&&['container','passenger'].includes(model.model))caps.length=294.43;
  const values={...model,air:estimatedAir(id),draft:operatingDraft(mode,id)};
  const names=en?{length:'Length',beam:'Beam',draft:'Draft',air:'Air draft'}:
    {length:'全長',beam:'幅',draft:'喫水',air:'水面上高'};
  return Object.entries(caps).filter(([k,max])=>values[k]>max).map(([k,max])=>
    names[k]+' '+values[k]+' > '+Number(max.toFixed(3))+' m').join(' / ');
}
export function limitNote(mode,en=false){
  if(mode==='ondoKure')return en?'Civilian and patrol vessels · Ondo 23.5 m / Second Ondo 39.0 m · design 60 m wide, 5 m deep. Actual depths, currents and headroom unknown.':
    '民間船・巡視船　音戸大橋 23.5 m・第二音戸大橋 39.0 m　整備幅60 m・水深5 m　現況水深・潮流・余裕高は未確認';
  if(!civilianOnly(mode))return '';
  const cap=envelopes[mode];
  const head=civilianNotice(mode,en)+(regions[mode].commercial?(en?' · Merchant or coast guard vessels':'（この港は商船と巡視船のみ）'):'');
  if(!cap)return head;
  return head+(mode==='panama'?
    (en?' · Panamax locks · 200 m vessel at 12 m draft':' · 旧閘門の通常枠・200m船は軽荷喫水12m'):
    (en?' · Suez regular transit':' · スエズ運河の通常枠'));
}
export function hiddenShip(mode,id){
  if(mode==='world'&&navalHull(ships[id]))return true;
  if(ships[id]?.patrol)return mode!=null&&!!excluded(mode,id);
  if(id==='pctc')return mode!=='irago';
  if(mode==='syowa'||id==='icebreaker')return mode!=='syowa'||id!=='icebreaker';
  if(mode==='ondoKure')return !!excluded(mode,id);
  if(ships[id]?.domesticOnly)return !!excluded(mode,id);
  return civilianOnly(mode)&&(!civilian.has(id)||cubaRoute(mode)&&!!excluded(mode,id));
}
export function restrictSelect(select,mode,en){
  const old=select.value;
  for(const o of select.options){
    const reason=excluded(mode,o.value,en);
    if(!o.dataset.route)o.hidden=hiddenShip(mode,o.value);
    o.textContent=o.textContent.replace(/ 〔.*〕$/,'');
    o.dataset.reason=reason?' 〔'+reason+'〕':'';
    o.disabled=!!reason;o.title=reason;
    if(reason)o.textContent+=o.dataset.reason;
  }
  if(!old||excluded(mode,old))select.value=mode==='syowa'?'icebreaker':mode==='chaophraya'||mode==='ondoKure'?'pleasure':'container';
}
export function limitText(mode,limit){
  return mode==='suez'?Math.round(limit*1.852)+' km/h':limit+' kt';
}
export function flowAlong(id,time,lon,lat){
  // Different regional amplitudes, common synthetic semi-diurnal phase.
  const tide=Math.sin(2*Math.PI*time/44700);
  switch(id){
    case 'gibraltar':return -(1.4+1.8*tide);
    case 'malacca':return lon<103.35?.75*tide:1.6*tide-.45;
    case 'dover':return 1.7*tide;
    case 'bosporus':return -1.65-.55*tide;
    case 'dardanelles':return -1.15-.45*tide;
    case 'magellan':return (lon> -69.8&&lon< -69.38?3.4:lon> -70?1.4:.4)*tide;
    case 'chaophraya':return -.8;
    case 'tsugaru':case 'irago':return 0;
    default:return 0;
  }
}
export function inBoundary(p,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [x,y]=ring[i],[u,v]=ring[j];
    if((y>p.lat)!==(v>p.lat)&&p.lon<(u-x)*(p.lat-y)/(v-y)+x)inside=!inside;
  }
  return inside;
}
