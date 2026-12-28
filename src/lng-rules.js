// 海保 航行安全指導集録 第38版 pp.3,5–6,13,25,28,32。
// These are entry windows and VTS instructions, not universal bans on
// navigation after dark. Keep advice for a later leg separate from a start.
const guide='https://www6.kaiho.mlit.go.jp/isewan/info/tab/shido_japan.pdf#page=';
const tokyo='https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=';
const kurushima='https://www6.kaiho.mlit.go.jp/kurushima/info/tab/guide/guide_e/4/page1.html';
const pilot='https://www.pilot.or.jp/districts/outline.html';
export const lngEvidence={
  uraga:{sources:[guide+5,guide+6,tokyo+16,tokyo+21,pilot],
    note:'液化ガス積載船25,000 GT以上は日出1時間前～日没に入航。進路警戒船と消防設備船（非巨大船は消防設備船のみ）を配備し暗視装備等を備える場合、北航は日没～翌5時（日出6時以前は日出1時間前）、南航は20時～日出1時間前も可。'},
  nakanose:{sources:[tokyo+16,tokyo+21],note:'液化ガス積載船25,000 GT以上は前日正午までに通報。消防設備船の配備指示対象。'},
  irago:{sources:[guide+13,'https://www6.kaiho.mlit.go.jp/isewan/info/tab/Ise_Wan_Martis_User_Manual%28JP%29_2.pdf#page=9'],
    note:'液化ガス積載船25,000 GT以上は日出1時間前～日没に入航。警戒船等の暗視装備を条件に19時（日没が遅ければ日没）～翌3時も可。'},
  akashi:{sources:[guide+25],note:'危険物積載船は船首尾に緊急用えい索を準備（例外あり）。'},
  kurushima:{sources:[guide+32,kurushima],note:'液化ガス積載船25,000 GT以上は第四種消防設備船。65,000 GT以上は進路警戒船と兼務不可。巨大船は昼間の憩流・弱順潮時に中水道を航行。'}
};
for(const id of ['bisanEast','bisanNorth','bisanSouth','ukoEast','ukoWest','mizushima'])
  lngEvidence[id]={sources:[guide+28],note:'巨大船は昼間に通航。危険物積載船は緊急用えい索を準備（例外あり）。'};

export const largeGasCarrier=s=>s?.liquefiedGas===true&&s.dangerousCargo===true&&(s.gt??s.grossTonnage)>=25000;
const uragaNorth=new Set(['lng','lng-inbound','north','inbound','uraga']);
const uragaSouth=new Set(['lng-south','lng-outbound','south','outbound']);
// Use the same local sun as navigation lights. It maps altitude -6°..6°
// through smoothstep. The standard apparent horizon is about -0.83°.
const x=(6-.83)/12, horizon=x*x*(3-2*x);
function windowAt(epoch,daylight,point,south,ise){
  if(!Number.isFinite(epoch)||!daylight)return 'unknown';
  const h=(epoch/3600000+9)%24;
  if(daylight(epoch,point)>=horizon||h<12&&daylight(epoch+3600000,point)>=horizon)return 'day';
  const exception=ise?h>=19||h<3:south?h>=20||h<12:h>=12||h<5;
  return exception?'conditional':'closed';
}
// Only the directly selected passage uses the scenario clock for entry.
// No time-based interruption after departure, and no invented pilot station.
export function gasPassage(id,spec,en,epoch,daylight){
  if(!largeGasCarrier(spec)||!(spec.length>=200))return null;
  const tr=(ja,eng)=>en?eng:ja;
  const gas=tr('LNG積載・巨大船','Loaded LNG · giant');
  const pilotage=tr('指定水域は原則強制水先','Pilot normally compulsory in designated waters');
  const support=tr('進路警戒船・消防設備船の配備指示対象','VTS may require escort and firefighting vessels');
  const advice=message=>({blocked:false,message:[gas,pilotage,message].filter(Boolean).join(' · ')});
  const south=uragaSouth.has(id),ise=id==='irago';
  if(uragaNorth.has(id)||south||ise){
    const point=ise?{lon:137.03,lat:34.52}:south?{lon:139.73,lat:35.32}:{lon:139.78,lat:35.20};
    const slot=windowAt(epoch,daylight,point,south,ise);
    const area=ise?tr('伊良湖','Irago'):south?tr('浦賀南航','Uraga southbound'):tr('浦賀北航','Uraga northbound');
    const when=slot==='closed'?tr('設定時刻では入航時間外（日出1時間前～日没、装備条件付きの例外あり）','Outside entry hours at selected time (sunrise −1 h to sunset, equipment exceptions)'):
      slot==='conditional'?tr('夜間入航には進路警戒船・消防設備船の配備と暗視装備等が条件','Night entry requires escort, firefighting support and night optics'):
      [support,tr('前日正午までに通報','Report by noon the previous day')].join(' · ');
    return {blocked:slot==='closed',message:[area,gas,pilotage,when].join(' · ')};
  }
  if(['kurushima','kurushimaEast','akashiKure'].includes(id)){
    const both=(spec.gt??spec.grossTonnage)>=65000;
    return advice(tr('来島は昼間の憩流・弱順潮（約3 kt以下）に中水道。転流10分前までに退出か10分後以降に入航。','Kurushima · daylight slack or weak fair tide (about 3 kt or less), Naka Suido. Clear 10 min before reversal or enter 10 min after. ')+
      (both?tr('進路警戒船と第四種消防設備船を別々に配備。','Separate escort and class IV firefighting vessel.'):tr('第四種消防設備船を配備。','Class IV firefighting vessel.')));
  }
  if(['bisan','bisanEast','bisanNorth','bisanSouth','ukoEast','ukoWest','mizushima','tamashima','uno','takamatsu','okayama'].includes(id))
    return advice(tr('備讃は昼間通航・緊急用えい索を準備','Bisan · daylight transit, prepare emergency towlines'));
  if(id==='akashi')return advice(tr('明石・緊急用えい索を準備','Akashi · prepare emergency towlines'));
  if(['bayTokyo','bayFunabashi','bayKurihama','bayYokosuka','nakanose'].includes(id))
    return advice(support+tr('。浦賀入航時の時間条件は法規欄を参照',' · See rules for Uraga entry times'));
  if(['yokohama','kawasaki','chiba','bayKisarazu','kiiOsaka'].includes(id))return advice('');
  return null;
}
