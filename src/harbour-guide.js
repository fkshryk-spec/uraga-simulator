import {portName,portText,englishMode,polarPage} from './harbour-en.js';
import {harbours,nearbyPorts,harbourKeys,harbourFacts,harbourSummary,coordinates} from './harbour-directory.js';
import {unproject} from './coordinates.js';
import {bayQuays} from './bay-landmarks-data.js';
import {station,stationConditions,antarcticLaw} from './antarctic-info.js';

const $=name=>document.getElementById(name);
const make=(tag,cls,label)=>{
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(label!=null)el.textContent=portText(label);
  return el;
};
function link(text,url){
  const a=make('a','',text);
  a.href=url;a.rel='noopener noreferrer';a.target='_blank';
  return a;
}
const directory='https://github.com/uraga-sim-dev/uraga-simulator/blob/main/docs/harbour-';
const key='uraga.harbour.labels';
let enabled=true,openCard;
export const openStation=trigger=>openCard?.([station],trigger);
// One label per harbour. Use a visible pier if the representative berth
// is behind the viewer. The specification always names its actual berth.
const pierSites=bayQuays.map(([area,,lon,lat])=>{
  const id=/本牧|大黒|山下|大さん橋/.test(area)?'yokohama':
    /大井|青海|晴海|豊洲/.test(area)?'tokyo':area.startsWith('川崎')?'kawasaki':
    /千葉|船橋/.test(area)?'chiba':area.startsWith('木更津')?'kisarazu':
    area.startsWith('君津')?'kimitsu':area.startsWith('富津')?'futtsu':
    area.startsWith('横須賀')?'yokosuka':null;
  return {p:harbours.find(v=>v.id===id),lon,lat};
}).filter(v=>v.p);
// Secondary label at East Arm Wharf, data/darwin.json ports[3].
pierSites.push({p:harbours.find(v=>v.id==='darwin'),lon:130.8812,lat:-12.49025});
const stationSite={p:station,lon:station.lon,lat:station.lat};
export function installHarbourGuide(current){
  const pane=$('harbourGuide'),toggle=$('portNames'),open=$('portList');
  const dash=$('dash');
  function fit(){
    if(pane.hidden)return;
    const helm=dash.getBoundingClientRect(),card=pane.getBoundingClientRect();
    const bottom=helm.width&&helm.right>card.left?helm.top-9:innerHeight-12;
    pane.style.setProperty('--portRoom',Math.max(240,Math.floor(bottom-card.top))+'px');
  }
  new ResizeObserver(fit).observe(dash);
  window.addEventListener('resize',fit);
  try{enabled=localStorage.getItem(key)!=='off';}catch{}
  const pressed=()=>toggle.setAttribute('aria-pressed',String(enabled));
  pressed();
  toggle.onclick=()=>{
    enabled=!enabled;pressed();
    try{localStorage.setItem(key,enabled?'on':'off')}catch{}
    if(!enabled){close();document.querySelectorAll('.portTag').forEach(b=>b.hidden=true);}
  };
  function close(){
    pane.hidden=true;pane.replaceChildren();
    if(document.activeElement===document.body&&pane.trigger?.isConnected&&!pane.trigger.hidden)pane.trigger.focus({preventScroll:true});
    pane.trigger=null;
  }
  function show(name,meta,trigger,point){
    pane.trigger=trigger||pane.trigger||open;
    pane.replaceChildren();
    const head=make('div','portHead'),caption=make('div'),title=make('h2','',name);
    if(point){
      const titleRow=make('div','portTitle');
      titleRow.append(title,make('span','portStatus',meta));
      const position=make('div','portCoord',(englishMode()?'Reference point · ':'代表点　')+coordinates(point));
      position.title=englishMode()?'Representative position · approximate':point.point;
      caption.append(titleRow,position);
    }else caption.append(make('small','',meta),title);
    const dismiss=make('button','portClose','×');
    dismiss.setAttribute('aria-label',portText('港の情報を閉じる'));dismiss.onclick=close;
    head.append(caption,dismiss);
    const body=make('div','portBody');
    pane.append(head,body);pane.hidden=false;fit();
    pane.setAttribute('aria-label',portText(name));dismiss.focus({preventScroll:true});
    return body;
  }
  function list(filter,trigger){
    const origin=unproject(current().own);
    const items=filter??nearbyPorts(origin,Infinity,current().west?.route?.chart?.harbours).map(v=>v.p);
    if(!filter&&current().syowa)items.unshift(station);
    const body=show(filter?'周辺の港':'港を選ぶ',filter?'近くの港をまとめて表示':englishMode()?items.length+' ports by distance':'現在地から近い順　·　'+items.length+'地点',trigger);
    const search=make('input','portSearch');
    search.placeholder=portText('港名で検索');search.setAttribute('aria-label',search.placeholder);
    const opts=make('div','portOptions');
    body.append(search,opts);
    function refresh(){
      const q=search.value.trim().toLowerCase();
      opts.replaceChildren();
      for(const p of items){
        if(q&&!(p.name+' '+p.en).toLowerCase().includes(q))continue;
        const b=make('button','',portName(p));
        b.append(make('span','',portText(p===station?'気象・条約':harbourFacts(p).status)+'  ›'));b.onclick=()=>showPort(p);
        opts.append(b);
      }
      if(!opts.childElementCount)opts.append(make('p','','該当する港はありません'));
    }
    search.oninput=refresh;refresh();
    search.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation()};
  }
  function showStation(trigger){
    const body=show(station.name,'東オングル島　69°00′25″S　39°35′01″E',trigger);
    const bar=make('div','stationTabs'),weather=make('button','','気象・航海'),law=make('button','','条約・環境');
    bar.append(weather,law);
    pane.insertBefore(bar,body);
    function display(legal){
      weather.setAttribute('aria-pressed',String(!legal));law.setAttribute('aria-pressed',String(legal));
      const dl=make('dl','portFacts stationRows');
      for(const [title,value,source,url] of polarPage(legal?antarcticLaw:stationConditions(current().syowa),legal,current().syowa)){
        const row=make('div'),dt=make('dt'),ref=link(source+' ↗',url);
        dt.append(make('span','',title),ref);
        row.append(dt,make('dd','',value));dl.append(row);
      }
      body.replaceChildren(dl,make('p','portNote',legal?'砕氷船限定はゲーム内の設定です。':'予報時刻とゲーム内の日時は別です。'));
      body.scrollTop=0;
    }
    weather.onclick=()=>display(false);law.onclick=()=>display(true);display(false);
  }
  function showPort(p,trigger){
    if(p===station)return showStation(trigger);
    const {fields,sources,status}=harbourFacts(p);
    const body=show(portName(p),status,trigger,p);
    const dl=make('dl','portFacts');
    const keys=harbourSummary(fields);
    const pair=fields.length&&fields.depth&&
      [fields.length,fields.depth].every(([value,,refs,short])=>(short??value).length<=12&&refs.length<=2);
    for(const key of keys){
      const [full,grade,refs,value=full]=fields[key];
      const dimension=key==='length'||key==='depth';
      const brief=dimension&&value.length<=12;
      const row=make('div',dimension&&pair?'portPair':'');
      const dt=make('dt'),dd=make('dd',brief?'portMeasure':'');
      dt.append(make('span','',pair&&key==='depth'&&fields.berth?'水深':key==='reef'?'サンゴ礁':p.islandRun&&key==='vts'?'港則・管制':harbourKeys[key]),
        make('span',grade==='確認済み'?'verified':'partial',grade));
      const citations=make('span','portRefs');
      for(const i of refs){
        const [title,url]=sources[i-1];
        const ref=link('['+i+']',url);
        ref.title=englishMode()?'Source '+i+' · '+new URL(url,document.baseURI).hostname:title;ref.setAttribute('aria-label',englishMode()?ref.title:'出典 '+i+'　'+title);
        citations.append(ref);
      }
      dt.append(citations);
      dd.textContent=portText(value);
      if(full!==value&&!englishMode())dd.title=full;
      row.append(dt,dd);dl.append(row);
    }
    if(keys.length)body.append(dl);
    else body.append(make('p','portEmpty','この港の仕様は未確認です。'));
    body.append(make('p','portNote','資料時点の情報です。実航海には使えません。'));
    const nav=make('div','portNav'),back=make('button','','港一覧');
    back.onclick=()=>list();
    nav.append(back,p.islandRun?link('港則法の区域 ↗','https://laws.e-gov.go.jp/law/340CO0000000219'):link('詳細・出典を開く ↗',directory+(p.doc??'guide')+'.md#'+p.id.toLowerCase()));
    pane.append(nav);
  }
  openCard=(group,el)=>group.length===1?showPort(group[0],el):list(group,el);
  open.onclick=()=>pane.hidden?list(null,open):close();
  window.addEventListener('keydown',e=>{
    if(!pane.hidden&&e.key==='Escape'&&!document.querySelector('dialog[open]')){
      e.preventDefault();e.stopPropagation();close();
    }
  },true);
  window.addEventListener('uraga-language',close);
  return close;
}

// Project each label from the current chart plane. The inverse basis also
// works for the long-range passage charts, which have a separate origin.
export function harbourMarkers(layer){
  let cache=[],last,scaleX,scaleZ,origin;
  const tags=[];
  function tag(i){
    const btn=make('button','portTag');
    btn.type='button';
    btn.onclick=()=>openCard(btn.ports,btn);
    layer.append(btn);tags[i]=btn;return btn;
  }
  return function draw({own,cover,atPark,syowa,west},vector,vp,w,h,drawn,rects,blocked,base,en,bow){
    let used=0;
    if(enabled&&!cover&&!atPark&&openCard){
      const localPorts=west?.route?.chart?.harbours;
      if(!last||last.localPorts!==localPorts||last.polar!==!!syowa||Math.hypot(own.x-last.x,own.z-last.z)>400){
        last={x:own.x,z:own.z,localPorts,polar:!!syowa};origin=unproject(last);
        scaleX=1/(unproject({x:last.x+1,z:last.z}).lon-origin.lon);
        scaleZ=1/(origin.lat-unproject({x:last.x,z:last.z+1}).lat);
        cache=nearbyPorts(origin,30,localPorts).map(({p})=>({p,lon:p.lon,lat:p.lat}))
          .concat(pierSites.filter(site=>Math.abs(site.lat-origin.lat)<.29&&Math.abs(site.lon-origin.lon)<.36))
          .concat(syowa&&Math.abs(station.lat-origin.lat)<.29?[stationSite]:[])
          .map(({p,lon,lat})=>{
            const dx=(lon-origin.lon)*scaleX,dz=(origin.lat-lat)*scaleZ;
            return {p,metres:Math.hypot(dx,dz),x:last.x+dx,z:last.z+dz};
          }).filter(v=>v.metres<30000).sort((a,b)=>a.metres-b.metres);
      }
      const groups=[],compact=w<850||h<540,placed=new Set();
      for(const {p,x,z,metres} of cache){
        vector.set(x,p===station?26:7,z).applyMatrix4(vp);
        const a=Math.round((1+vector.x)*w/2),b=Math.round((1-vector.y)*h/2);
        if(!(vector.z>0&&vector.z<1&&a>26&&a<w-26&&b>22&&b<h))continue;
        const prior=groups.find(g=>Math.abs(a-g.a)<(metres>8000?180:100)&&Math.abs(b-g.b)<60);
        if(prior){if(!prior.ports.includes(p))prior.ports.push(p);continue;}
        groups.push({ports:[p],a,b,far:metres>12000,alongside:metres<400});
      }
      const reserved=[];
      for(const g of groups){
        const {a,b,far}=g,ports=g.ports.filter(p=>!placed.has(p));
        if(!ports.length)continue;
        if(used>=(compact?2:5))break;
        const x=Math.max(86,Math.min(w-86,a));
        const minY=compact?67:83;
        // On tall phones even 105 px can still be inside the protected
        // area around our hull. Try above it before dropping a nearby port.
        const offsets=[46,75,105,27,-33];
        if(g.alongside&&compact&&!bow)offsets.push(Math.round(.16*h+20));
        const y=offsets.map(offset=>b-offset).find(y=>
          y>minY&&y<Math.min(h-45,base-22)&&!blocked(x,y)
          &&(bow||Math.abs(x-w*.5)>w*.105||y<h*.39)
          &&!drawn.some(d=>Math.abs(x-d.x)<176&&Math.abs(y-d.y)<50)
          &&!rects.some(d=>Math.abs(x-d.x)<185&&Math.abs(y-d.y)<d.dh+24)
          &&!reserved.some(d=>Math.abs(x-d.x)<162&&Math.abs(y-d.y)<37));
        if(y===undefined)continue;
        ports.forEach(p=>placed.add(p));
        const btn=tags[used]??tag(used);
        const first=ports[0],name=en&&first.en?first.en:first.name;
        const caption=name+(ports.length>1?' +'+(ports.length-1):'');
        if(btn.textContent!==caption)btn.textContent=caption;
        if(btn.english!==en||ports.length!==btn.ports?.length||ports.some((p,i)=>p!==btn.ports[i])){
          btn.english=en;
          btn.title=en?'Port information · '+ports.map(p=>p.en||p.name).join(', '):ports.map(p=>p.name).join('・')+'　港の情報を開く';
          btn.dataset.port=first.id;
        }
        btn.ports=ports;btn.classList.toggle('far',far);
        btn.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
        btn.classList.toggle('below',y>b);
        btn.style.setProperty('--pin',Math.min(46,Math.abs(b-y)-15)+'px');
        btn.hidden=false;reserved.push({x,y});used++;
      }
      drawn.push(...reserved);
    }
    for(let n=used;n<tags.length;n++)tags[n].hidden=true;
  };
}
