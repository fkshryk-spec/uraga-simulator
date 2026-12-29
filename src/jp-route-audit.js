// 海上交通安全法 2・4–7・11–22条、施行規則 3–10・13–14条、別表第一・第二。
// 対象は同法の航路部分だけ。港内航路、港則法、個々の管制指示と区別する。
const law='https://laws.e-gov.go.jp/law/347AC0000000115';
const regulation='https://laws.e-gov.go.jp/law/348M50000800009';
const speed=section=>({url:regulation,max:12,note:'施行規則4条　'+section+'・対水12 kt（横断時を除く）'});
const noCap='施行規則4条の速力上限表に記載なし';
function route(name,speed,traffic,signals,condition='',length=160){
  const extra=length===70?'。水島の70 m以上160 m未満は原則入航3時間前まで':'';
  return {name,speed,pilot:null,boarding:null,
    vts:{url:law,note:traffic},
    size:{url:law,note:'法2・22条　長さ200 m以上は巨大船。'+condition+'船型上限・喫水・UKCは未確認'},
    signal:{url:regulation,note:'規則6条・別表第二 '+signals+'。汽笛を備えた100総トン以上の該当船は昼の旗・夜の汽笛。作動AISによる行先情報は別規定'},
    report:{url:regulation,note:'規則10・14条　長さ'+length+' m以上は原則入航前日正午までに事前通報'+extra+'。危険物・えい航等は別条件'},
    reportLength:length,extra:speed?.max===12?'':noCap};
}
const tokyo='法12条　浦賀から中ノ瀬へ入る巨大船との衝突のおそれがあるときは非巨大船が避航。';
const uko='法17条　衝突のおそれがあるときは宇高側が備讃東の巨大船を避航。備讃東→宇高東、宇高西→備讃東の巨大船には非巨大船が避航。';
const mizu='法19条　衝突のおそれがあるときは備讃北の非巨大船が水島の巨大船を避航。北・南航路と水島を転航する巨大船には非巨大船が避航。';
const whole='全区間';
export const jpRouteAudit={
  uraga:route('浦賀水道航路',speed(whole),'法11条　中央から右を通航','1–10',tokyo),
  nakanose:route('中ノ瀬航路',speed(whole),'法11条　北航一方通航','1–4・6–9',tokyo),
  irago:route('伊良湖水道航路',speed(whole),'法4・13・14条　長さ50 m以上は対象区間で航路に沿う。できる限り中央から右を通航。130 m以上200 m未満は管制信号に従う。現示は未再現','11–13',
    '行き会いで衝突のおそれがあるときは非巨大船が巨大船を避航。',130),
  akashi:route('明石海峡航路',null,'法15条　中央から右を通航','14–17'),
  bisanEast:route('備讃瀬戸東航路',speed('男木島灯台353°線から西口まで'),'法16条　中央から右を通航。宇高両航路に隣接する指定区間は横断禁止','18–27・31',uko),
  ukoEast:route('宇高東航路',null,'法16条　北航一方通航','20・21',uko),
  ukoWest:route('宇高西航路',null,'法16条　南航一方通航','22–24',uko),
  bisanNorth:route('備讃瀬戸北航路',speed('東口から本島ジョウケンボ鼻・牛島北東端の線まで'),'法18・19条　西航一方通航','28・29・31–33',mizu),
  bisanSouth:route('備讃瀬戸南航路',speed('牛島ザトーメ鼻160°線から東口まで'),'法18・19条　東航一方通航','30・34・35',mizu),
  mizushima:route('水島航路',speed(whole),'法18・19条　できる限り中央から右を通航。衝突のおそれがあるときは非巨大船（漁ろう船等を除く）が備讃北の西航船を避航','29・31–39',
    '行き会いで衝突のおそれがあるときは非巨大船が巨大船を避航。'+mizu,70),
  kurushima:route('来島海峡航路',{url:regulation,note:'規則9条　逆潮時の下限は潮流速＋4 kt（対水）'},
    '法6条の2・20条　順潮は中水道、逆潮は西水道。通過中の転流・小島と波止浜間の出入には特例あり。今治046°線から津島208°線まで原則追越し禁止','40–43')
};
// Length-only report reminders are educational; they do not model a clearance.
// Check the actual route rather than using the selected port as a proxy.
export function jpReporting(id,length,en=false){
  const row=jpRouteAudit[id];
  if(!row||!Number.isFinite(length)||length<row.reportLength)return '';
  const giant=length>=200,short=id==='mizushima'&&length<160;
  const label=giant?(en?'Giant ≥200 m':'巨大船（200 m以上）'):(en?'LOA ≥':'全長')+row.reportLength+(en?' m':' m以上');
  return label+(en?' · Advance notice normally due ':'・原則')+
    (short?(en?'3 h before entry':'入航3時間前までに通報'):(en?'noon on previous day':'前日正午までに通報'));
}
