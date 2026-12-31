// The tags only select topics. They never determine the rules or control the ship.
export function readingContext({route='cargo',region='tokyo',ship='container',length=200,night=false,
  weather='',naha=false,ise=false,foreign=false}={}){
  const tags=new Set();
  if(!foreign)tags.add('japan');
  if(region==='tokyo'||route==='bayTokyo'){
    tags.add('tokyobay');
    if(region==='tokyo'&&route!=='bayTokyo')tags.add('uraga');
    if(route.endsWith('harumiRun'))tags.add('nakano');
    if(route==='bayTokyo'){tags.add('keihin');tags.add('port');}
  }else if(ise||route==='irago'){tags.add('irago');tags.add('ise');}
  else if(naha)tags.add('naha');
  else if(region==='kanmon'||route.startsWith('kanmon'))tags.add('kanmon');
  if(/ports/i.test(region)||naha)tags.add('port');
  if(/ferry|ropax|jetfoil/i.test(ship))tags.add('ferry');
  if(/tanker|oil|vlcc|bunker|lng/i.test(ship))tags.add('tanker');
  if(ship.startsWith('container'))tags.add('container');
  if(length>=200)tags.add('huge');
  if(length<60)tags.add('small');
  if(night)tags.add('night');
  if(weather)tags.add(weather);
  return tags;
}

export function drawReading(deck,tags,used,previous,random=Math.random){
  // Do not present a different channel's local rules as advice about this one.
  const areas=['uraga','tokyobay','irago','ise','naha','keihin','kanmon'];
  const scored=deck.map((card,index)=>{
    const words=card.tags.split(' ');
    const local=areas.filter(key=>words.includes(key));
    const nearby=local.some(key=>tags.has(key));
    const relevant=words.filter(key=>tags.has(key)&&key!=='japan'&&!areas.includes(key));
    const direct=local.some(key=>key!=='tokyobay'&&tags.has(key));
    const priority=direct?4:nearby?3:relevant.length?2:words.includes('japan')&&tags.has('japan')?1:0;
    const remote=(local.length&&!nearby)||(!tags.has('japan')&&card.id.startsWith('route'));
    return {card,index,rank:remote?-1:priority};
  });
  if(used.size>=deck.length)used.clear();
  const available=scored.filter(x=>x.card.id!==previous&&!used.has(x.card.id));
  const best=Math.max(...available.map(x=>x.rank));
  const pool=available.filter(x=>x.rank===best);
  // Within a region, prefer matching ship types without always showing the
  // same rule to every first-time visitor on the default container ship.
  const matching=pool.filter(({card})=>card.tags.split(' ').some(t=>
    !areas.includes(t)&&t!=='japan'&&tags.has(t)));
  const choices=matching.length?[...pool,...matching]:pool;
  const chosen=choices[Math.floor(random()*choices.length)]??scored.find(x=>x.card.id!==previous);
  used.add(chosen.card.id);
  return chosen;
}
