// Published port facility dimensions. These aren't survey soundings, legal
// lane limits or depth masks. Do not use them for routing or for the physics.
export const tokyoFacilitiesSource='https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/7kousei_9#page=1';
export const tokyoFairways=[
  {name:['第一航路','Channel 1'],side:['西側','West'],width:[600,700],bed:[-15,-16]},
  {name:['第二航路','Channel 2'],side:['北側・第一と第三を結ぶ','North · links 1 and 3'],width:[300],bed:[-12]},
  {name:['第三航路','Channel 3'],side:['東側','East'],width:[300,550],bed:[-12]}
];
export function tokyoFairwayGuide(parent,en){
  const lang=+!!en,t=(ja,eng)=>en?eng:ja;
  const box=document.createElement('section');
  box.className='tokyoChannels';
  function put(target,tag,name){
    const item=document.createElement(tag);
    item.textContent=name;target.append(item);return item;
  }
  put(box,'h2',t('東京港の三つの航路','Tokyo Port channels'));
  const key=put(box,'figure','');
  for(const i of [0,1,2])put(key,'span',tokyoFairways[i].name[lang]);
  put(key,'figcaption',t('中央防波堤','Central breakwater'));
  const table=put(box,'table','');
  put(table,'caption',t('北が上の模式図・縮尺なし　／　単位 m','Schematic · north up · not to scale · metres'));
  const labels=put(table.createTHead(),'tr','');
  for(const name of [t('航路','Channel'),t('中央防波堤から','From breakwater'),t('幅','Width'),t('水深','Depth')])
    put(labels,'th',name).scope='col';
  const rows=table.createTBody();
  for(const r of tokyoFairways){
    const row=put(rows,'tr','');
    put(row,'th',r.name[lang]).scope='row';
    put(row,'td',r.side[lang]);
    put(row,'td',r.width.join('–'));
    put(row,'td',r.bed.map(d=>'−'+Math.abs(d).toFixed(1)).join(t('〜',' to ')));
  }
  put(box,'p',t('港湾施設の公表値です。航路境界や現在の水深を示す図ではありません。実航海には使用できません。','Published facility dimensions. Boundaries and current depths are not shown. Not for navigation.'));
  const source=put(box,'a',t('東京都港湾局「東京港の港湾施設一覧」水域施設 ↗','Source · Tokyo Metropolitan Government, port facilities ↗'));
  source.href=tokyoFacilitiesSource;source.target='_blank';source.rel='noopener noreferrer';
  put(box,'p',t('岸壁給水は芝浦岸壁16か所、芝浦物揚場2か所、辰巳岸壁2か所です。個々の給水栓の位置は未確認です。','Water supply points · Shibaura quay 16, Shibaura landing 2, Tatsumi quay 2. Individual hydrant locations are unverified.'));
  const water=put(box,'a',t('東京都港湾局「東京港の港湾施設一覧」給水施設 ↗','Source · Tokyo Metropolitan Government, water supply ↗'));
  water.href=tokyoFacilitiesSource.replace('#page=1','#page=8');water.target='_blank';water.rel='noopener noreferrer';
  parent.append(box);
}
