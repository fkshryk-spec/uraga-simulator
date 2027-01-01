import {patrolIds} from './patrol-register.js';
import {atataStarts} from './atata-route.js';
import {shodoRoutes,shodoReturns} from './shodo-routes.js';
export const sandCentre=[134.18860,34.47713];
const sand=['エンジェルロード','Angel Road'];
const titles={tonosho:['土庄港','Tonosho'],ikeda:['池田港','Ikeda'],sakate:['坂手港','Sakate'],fukuda:['福田港','Fukuda']};
const trips=shodoRoutes.flatMap((r,i)=>[
  {...r,part:250+i,opposite:300+i,ship:'ferry73',mode:'bisan'},
  {...shodoReturns[i],part:300+i,opposite:250+i,ship:'ferry73',mode:'bisan'}
]);
const approach=trips.map(r=>({...r,part:r.part+10,
  ja:(r.returning?r.to[0]+'沖':titles[r.port][0]+'入港')+' · '+r.ja,
  en:(r.to??titles[r.port])[1]+' approach · '+r.en,near:true,points:r.points.slice(-3)}));
export const portPart=port=>273+Object.keys(titles).indexOf(port);
const alongside=Object.keys(titles).map(port=>({...trips.find(r=>r.port===port),quay:true,part:portPart(port),
  ja:titles[port][0]+' · 岸壁前から',en:titles[port][1]+' · Berth practice'}));
export const shodoStarts=[...atataStarts,...trips,...approach,...alongside,...['low','high','auto'].map((t,i)=>({
  part:270+i,ja:sand[0]+' · '+['干潮','満潮','潮の変化'][i],en:sand[1]+' · '+['Low tide','High tide','Tidal cycle'][i],
  tide:t,port:'sand',points:[[134.18565,34.47685],sandCentre],ship:'pleasure',mode:'bisan'
}))];
export const shodoStart=(id,part)=>(id==='bisan'||id==='hiroshima')?shodoStarts.find(r=>r.mode===id&&r.part===+part):undefined;
export function shodoFits(s,key){
  return !s||s.ship===key||patrolIds.includes(key)||!s.tide&&((key==='jetfoil30'&&s.port==='tonosho')||key==='pleasure');
}
export function shodoNote(r,en){
  if(r.atata)return r.stop?(en?'Seasonal scene · based on 31 December. Times and movements simulated.':'12月31日を想定。人物・車列の動きは推定。'):(en?'Published service 9.65 km · 35 min · 5 weekday returns. Stand-in ferry, estimated track.':'公表9.65 km・35分・平日5往復。汎用の代用船型・推定経路。');
  if(r.tide)return en?'Tide study · modelled, not a tide table. View from the sea.':'海から眺める潮の変化。潮位は演出用の推定です。';
  const crossing=[250,251,300,301].includes(r.part)
    ?(en?' Cross the Bisan East route as close to a right angle as possible.':' 備讃瀬戸東航路の横断はできるだけ直角に。'):'';
  if(r.returning){
    const site=r.to[+en];
    return (en?'Simulated return · finish off '+site+'\nEstimated track and stand-in vessel. Depth unverified. No berth at destination.':
      '模擬復路 · '+site+'沖まで\n推定経路・代用船型・水深未確認。到着側の専用岸壁なし。')+crossing;
  }
  const port=titles[r.port][+en];
  return (en?'Manual approach · ':'手動入港 · ')+port+'\n'+(en?'Estimated route · depth unverified. Kusakabe and Obe services suspended.':'航跡は推定・水深未確認。草壁・大部の対象航路は休止。')+crossing+(r.port==='tonosho'?(en?' Hydrofoil is a stand-in.':' 高速艇は代用船型。'):'');
}
export function shodoTide(r,epoch,seconds){
  if(r?.tide==='high')return 1.15;
  if(r?.tide==='low')return -1.15;
  return 1.15*Math.cos(2*Math.PI*((epoch/1000+seconds)%44700)/44700);
}
