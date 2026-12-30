// Seasonal Baltic scene, never a live ice chart or a Polar Code assessment.
// The Baltic assistance system has its own traffic restrictions. See NORDIC.md.
export const balticRoute=s=>s.region==='no'&&(s.id==='no-bothnia'||/^no-baltic(?:-|$)/.test(s.id));
const weight=[.87,1,.87,.43,.12,0,0,0,0,0,.12,.51];
const clamp=x=>Math.max(0,Math.min(1,x));
export function nordicIce(s,p,w,breaker){
  if(!balticRoute(s))return null;
  const north=s.id==='no-bothnia',month=new Date(p.epoch??s.epoch).getUTCMonth();
  const winter=weight[month];
  if(!winter||!north&&(month>=3&&month<=10))return null;
  const lat=clamp((p.lat-57)/8),east=clamp((p.lon-19)/7);
  const bay=north?.63+.37*lat:.16+.25*lat+.16*east;
  const conc=10*bay*winter,thickness=winter*bay*(north?.65:.34);
  const escort=north&&s.ship.id!=='breaker'&&conc>2;
  const speed=Math.min(s.ship.speed/(1+.12*conc),escort?8:Infinity,w.visibility<1000?4:Infinity);
  const spacing=escort?Math.round(175+speed*11):0;
  const own={...s.ship,speed,own:true,offset:0,side:0};
  const ships=escort?[{...breaker,speed,own:false,offset:spacing+.5*(breaker.length+own.length),side:0},own]:[own];
  return {kind:north?'湾内の季節氷':'薄い流氷',nordic:true,conc,thickness,old:0,
    snow:thickness*.17,pressure:conc*.035,driftKt:Math.min(.5,w.windMS*.025),driftDir:(w.windDir+180)%360,
    fast:false,ridge:conc>6,formation:escort?'normal':'solo',ships,index:ships.length-1,speed,spacing,
    blocked:false,escort,escorted:escort,status:escort?'民間砕氷船が先導':'冬季減速',
    reason:escort?'先導船との間隔を保つ模擬船団':'冬季の沿岸氷を想定',
    permit:'実際の支援条件・適格性は未確認',source:'海氷・砕氷支援は季節推定',
    radio:escort?'砕氷船先導（模擬）　船間 '+spacing+' m':'冬季海氷（推定）'};
}
export function nordicRule(route){
  if(route.id==='no-bothnia')return '冬季は民間砕氷船が先導（推定）。実際は氷級や載貨重量などで支援が制限されます。';
  if(balticRoute(route))return '冬の海氷は推定。バルト海はMARPOL附属書IVの特別海域。旅客船の汚水排出には制限があります。';
  if(/ガイランゲル|ネーロイ|ネレイ/.test(route.name+JSON.stringify(route.points)))return '世界遺産フィヨルドの対象旅客船は1万総トン未満で2026年から、以上は2032年からゼロ排出要件。代替措置あり。船別の適合・入港可否は未確認。';
  if(/エーレスンド|グレートベルト/.test(route.name+JSON.stringify(route.points)))return 'エーレスンドはSOUNDREP、グレートベルトはBELTREP。対象船の通報と橋下の通航条件は未判定。';
  return '水先・VTS・通報の適用は区間と船舶で異なります。大型船の入港条件は未確認。';
}
