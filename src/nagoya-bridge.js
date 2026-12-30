import {shipHeight} from './ship-height.js';

const source='https://www.mlit.go.jp/common/001300916.pdf#page=24';
const change='https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/003/778/20230317.pdf';
const datum='国交省資料の桁下高。船高運用値・基準面は未確認';
// Keys refer to the structures, not names of fairways. After Kinjo the
// North Channel crosses under Central. Deck axes live in nagoya-decks.js.
// gate = estimated full width of the model opening, NOT a fairway width.
export const nagoyaBridges={
  west:{name:'名港西大橋',en:'Meiko West',height:39,gate:150,width:15,url:source,datum},
  central:{name:'名港中央大橋',en:'Meiko Central',height:55,airLimit:52.5,
    gate:300,width:33,url:change,datum:'最高高潮面を基準に公表された船高上限。2023年4月から'},
  east:{name:'名港東大橋',en:'Meiko East',height:41,gate:300,width:33,url:source,datum}
};
// An operator's maximum allowed air draft includes equality. Bare girder
// heights (East/West) instead reject direct contact. No tide adjustment
// or 2.5 m buffer is inferred for those bridges.
export function nagoyaRestriction(air,key,offset=0,extent=0){
  const b=nagoyaBridges[key];
  if(!b||!Number.isFinite(air)||air<=0)return 'unknownShip';
  if(b.airLimit!=null?air>b.airLimit:air>=b.height)return 'height';
  if(Math.abs(offset)+extent>b.gate/2)return 'outside';
  return null;
}
export function nagoyaClearance(spec,key='central'){
  const bridge=nagoyaBridges[key];
  if(!bridge)throw new RangeError('Unknown Meiko crossing');
  const air=shipHeight(spec).height,limit=bridge.airLimit??bridge.height;
  const reason=nagoyaRestriction(air,key);
  return {limit,air,margin:air==null?null:Math.round((limit-air)*1000)/1000,
    blocked:!!reason,reason,estimated:true};
}
export function nagoyaAdvice(spec,key='central',tr=(ja,en)=>ja){
  const {air,limit,reason}=nagoyaClearance(spec,key),b=nagoyaBridges[key];
  const vessel=air==null?tr('船高未確認','Unknown air draft'):
    tr('推定船高 ','Model air draft ')+air+' m';
  const max=b.airLimit==null?tr('桁下 ','Girder ')+limit+tr(' m（同高不可）',' m (stay below)'):
    tr('船高上限 ','Vessel limit ')+limit+' m';
  const action=reason?tr('通航不可','Blocked'):tr('高さ条件内','Height check passed');
  const option=key==='central'&&reason==='height'?
    tr('・客船は金城80・81の適合を確認',' · Cruise ships can check Kinjo 80 / 81'):'';
  return tr(b.name,b.en)+' · '+vessel+' / '+max+' · '+action+option;
}
