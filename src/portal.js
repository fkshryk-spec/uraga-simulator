'use strict';
const get=id=>document.getElementById(id);
const data=JSON.parse(get('catalogue').textContent);
const labels={domestic:'国内',foreign:'海外',both:'国内・海外',civil:'民間船',naval:'艦艇',history:'歴史船'};
const normalized=s=>s.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/\s/g,'');
function element(kind,value,css=''){
  const el=document.createElement(kind);el.textContent=value;el.className=css;return el;
}
if(location.protocol!=='file:'){
  fetch('portal-version.json',{cache:'no-store',credentials:'omit'}).then(r=>{
    if(!r.ok)throw Error();return r.json();
  }).then(v=>{
    if(!v.at||!v.version)throw Error();
    if(v.at===document.body.dataset.edition)return;
    get('edition').textContent='本体の版　'+v.version;
    get('outdated').textContent='このページの記録は '+document.body.dataset.edition.replace('T',' ')+
      ' 時点です。本体との版の違いがあるため、海域と船は出航地図でご確認ください。';
    get('outdated').hidden=false;get('finder').hidden=true;
  }).catch(()=>{
    get('outdated').textContent='本体の版を照合できません。日付と版番号はポータル作成時の記録です。';
    get('outdated').hidden=false;
  });
}
if(data){
  const {areas,ships}=data;
  const vessels=new Map(ships.map(s=>[s.id,s]));
  const destinations=new Map(ships.map(s=>[s.id,[]]));
  const results=get('list'),q=get('query'),scope=get('scope'),kind=get('kind');
  for(const a of areas)for(const id of a.ships)destinations.get(id).push(a);
  const index=new Map([...areas,...ships].map(p=>[p,normalized([p.name,p.use,p.detail,p.limit,labels[p.group]].join(' '))]));
  let shipView=false,link=null,limit=12;
  function inScope(a){
    return (!scope.value||a.scope==='both'||a.scope===scope.value)&&
      (!kind.value||a.main===(kind.value==='main'));
  }
  function related(p){return shipView?destinations.get(p.id).filter(inScope):p.ships.map(id=>vessels.get(id));}
  function render(reset=true){
    if(reset)limit=12;
    const needle=normalized(q.value);
    const rows=(shipView?ships:areas).filter(p=>{
      if(!shipView&&!inScope(p))return false;
      const choices=related(p);
      return choices.length&&(!link||choices.includes(link))&&(!needle||index.get(p).includes(needle)||
        choices.some(c=>index.get(c).includes(needle)));
    });
    get('areas').setAttribute('aria-pressed',String(!shipView));
    get('ships').setAttribute('aria-pressed',String(shipView));
    get('matches').textContent=(link?link.name+'　/　':'')+(rows.length?rows.length+'件中 '+Math.min(limit,rows.length)+'件表示':'該当なし。検索語や地域を変えてください。');
    results.replaceChildren();
    for(const p of rows.slice(0,limit)){
      const card=element('div','','item'),choices=related(p);
      const label=shipView?labels[p.group]:labels[p.scope]+'　/　'+(p.main?'本編':'おまけ');
      card.append(element('span',label,'tag'),element('h3',p.name));
      if(shipView){
        const foreign=destinations.get(p.id).some(a=>a.scope!=='domestic');
        const restriction=p.limit||(!foreign?'国内のみ':'');
        card.append(element('p',p.use+'　/　全長 '+p.length+' m ・ 幅 '+p.beam+' m'),
          element('p',choices.slice(0,3).map(a=>a.name).join('、')+(choices.length>3?' ほか':'')));
        if(restriction)card.append(element('p',restriction+(!foreign&&!/国内|海外/.test(restriction)?' ・ 国内のみ':'')));
      }else{
        if(p.detail)card.append(element('p',p.detail));
        card.append(element('p',choices.slice(0,3).map(s=>s.name).join('、')+(choices.length>3?' ほか':'')));
      }
      const b=element('button',shipView?'使える海域・航路 '+choices.length+' 件 →':'選べる船 '+choices.length+' 件 →');
      b.type='button';b.setAttribute('aria-label',p.name+'　'+b.textContent);
      b.onclick=()=>{setView(!shipView,p);get('catalog').scrollIntoView();get(shipView?'ships':'areas').focus({preventScroll:true});};
      card.append(b);results.append(card);
    }
    get('more').hidden=limit>=rows.length;
  }
  function setView(ship,p=null){
    shipView=ship;link=p;q.value='';
    if(!p)scope.value=kind.value='';
    render();
  }
  get('clear').onclick=()=>setView(shipView);
  get('areas').onclick=()=>setView(false);get('ships').onclick=()=>setView(true);
  get('more').onclick=()=>{limit+=24;render(false);};
  for(const el of [scope,kind,q])el.oninput=()=>render();
  get('finder').hidden=false;render();
}
