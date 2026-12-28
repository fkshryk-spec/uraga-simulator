// 関門水先区水先人会「関門港水先引受け基準並びに入出港船舶の標準喫水及び船型表」
// 2026-08-24 総則1・2・9、II 1–8、注1–3。標準超過の事前承諾はシナリオの対象外。
// http://www.kanmon-pilot.jp/pdf/hyojyunnew.pdf#page=5
// 船型だけで総トン数・積荷・適用除外を補完しない。未設定値は判定対象外。
import {gasPassage,largeGasCarrier} from './lng-rules.js';
export const kanmonRoute=id=>['kanmon','kanmonEast','kureKanmon'].includes(id);
export function pilotStandard({length,draft,gt,night,dangerous,passenger,pcc,height,estimatedHeight,tide}){
  const known=Number.isFinite(gt)&&gt>0;
  const maxLength=night?295:330;
  const large=known&&gt>=30000||pcc&&length>=200;
  const nightLimit=dangerous===true?10000:passenger===true?80000:passenger===false?60000:null;
  const needsEscort=!!(length>=250||dangerous===true&&known&&gt>=10000||night&&large);
  const failsUKC=Number.isFinite(tide)&&Number.isFinite(draft)&&12+tide<draft*1.15-1e-9;
  return {maxLength,nightLimit,needsEscort,tooLong:length>maxLength,tooDeep:draft>11.4,
    tideCheck:draft>10.4&&draft<=11.4,failsUKC,
    consult:height>=56,tooTall:!estimatedHeight&&height>61,
    nightGT:!!(night&&known&&nightLimit&&gt>=nightLimit),
    maxCurrent:night&&known&&passenger&&gt>=60000?3:large||draft>=10?5:null};
}
export function preflight(id,ship,night,en=false,epoch,daylight){
  const tr=(j,e)=>en?e:j, stops=[],notes=[];
  const none={blocked:false,message:''};
  if(!ship)return none;
  if(!kanmonRoute(id)){
    const gas=gasPassage(id,ship,en,epoch,daylight);
    if(gas)return gas;
    // 来島海峡海上交通センター「航路通報手続き」運航計画上の留意事項（全長別 1,2）
    // https://www6.kaiho.mlit.go.jp/kurushima/info/tab/guide/guide_e/1/page1.html
    // https://www6.kaiho.mlit.go.jp/kurushima/info/tab/guide/guide_e/2/page1.html
    if(['kurushima','kurushimaEast','akashiKure'].includes(id)&&ship.length>=200)
      notes.push(tr('来島・巨大船　昼間の憩流・弱順潮時に中水道を通航。計画は約3kt以下、転流10分前までに航路を出るか、転流10分後以降に入航。','Kurushima · Naka Suido in daylight at slack or weak fair tide. Plan for about 3 kt or less, exit at least 10 min before reversal or enter at least 10 min after.'));
    return {blocked:false,message:notes.join(' ')};

  }
  const r=pilotStandard({...ship,night});
  if(largeGasCarrier(ship))notes.push(tr('LNG積載・危険物積載専用船、通峡は原則強制水先','Loaded LNG carrier · compulsory pilotage normally applies for transit'));
  if(r.tooLong)stops.push(tr('全長','Length ')+ship.length+'m > '+r.maxLength+'m');
  if(r.tooDeep)stops.push(tr('喫水','Draft ')+ship.draft+'m > 11.40m');
  if(r.tooTall)stops.push(tr('水面上高61m超','Air draft over 61m'));
  if(r.nightGT)stops.push(tr('夜間の総トン数上限未満が条件','Night GT must be below ')+ ' ('+r.nightLimit+' GT)');
  if(r.failsUKC)stops.push(tr('船底余裕15%未満','UKC below 15%'));
  if(r.consult)notes.push(tr('水面上高','Air draft ')+ship.height+'m'+(ship.estimatedHeight?tr('（推定）',' (est.)'):'')+tr('・56m以上は要協議、制限高61m',' · consult from 56m, limit 61m'));
  if(r.tideCheck)notes.push(tr('潮時・流速は水先人会判断','Tide and current subject to pilot review'));
  if(r.needsEscort)notes.push(tr('前路警戒船1隻が条件','One escort required'));
  if(!stops.length){
    notes.push(tr('通峡時にUKC 15%・潮流を要確認','Check 15% UKC and current at transit'));
    if(!Number.isFinite(ship.gt))notes.push(tr('総トン数・積荷は未判定','GT and cargo not checked'));
  }
  const tag=tr('関門水先標準','Kanmon pilot standard')+tr(night?'（出航時・夜）':'（出航時・昼）',night?' (night at start)':' (day at start)');
  return {blocked:!!stops.length,message:[tag,...stops,...notes].join(' · ')};
}
// 関門海峡海上交通センター「利用の手引き」2026年版 2-1、2-2（港則法施行規則38条）
// https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2026.pdf#page=3
export function hayatoAdvice(id,local,stw,ship,en){
  if(!kanmonRoute(id)||!local||local.name!=='関門海峡・早鞆瀬戸')return null;
  const tr=(j,e)=>en?e:j;
  const v=local.stationKnots;
  const against=v>0&&local.flow!==(id==='kanmonEast'?'E':'W');
  const cap=pilotStandard(ship).maxCurrent;
  const lines=[tr('できる限り右側通航','Keep to starboard')+' · '+tr('早鞆','Hayatomo')+' '+v.toFixed(1)+' kt'+(local.forecast?tr(' 推算',' forecast'):tr(' 模擬',' model'))];
  if(against)lines.push(tr('逆潮　法令 ','Against · rule ')+(v+4).toFixed(1)+tr('／水先 ',' / pilot ')+(v+5).toFixed(1)+tr(' kt以上',' kt min'));
  if(cap&&v>cap)lines.push(tr('水先標準の流速超過','Pilot current limit exceeded')+' '+cap+' kt');
  const warn=!!(against&&stw<v+5||cap&&v>cap);
  if(against&&stw<v+5)lines.push(stw<v+4?tr('速力不足（法令・水先）','Below rule and pilot speeds'):tr('水先標準の速力未満','Below pilot speed'));
  return {warn,text:lines.join('\n')};
}
