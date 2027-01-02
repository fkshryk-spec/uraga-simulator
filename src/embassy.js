import stops from '../data/embassy-stops.json';
import japan from '../data/embassy-japan.json';
import abroad from '../data/embassy-abroad.json';
import {makeBoundary} from './embassy-boundary.js';
import {makeScene} from './embassy-scene.js';
import {ringsAt} from './embassy-land.js';
import {voyageClock,watchVoyage} from './voyage-clock.js';
import {begin,advance,remaining} from './embassy-run.js';
import {voyages,getCourse} from './embassy-route.js';
import {embassyRig} from './embassy-sail.js';
import {readVoyageSave} from './embassy-save.js';
import {setupHistoricRadio} from './embassy-radio.js';
import {plot,plotWind} from './embassy-chart.js';

const $=id=>document.getElementById(id),get=id=>$(id).value,num=id=>Number(get(id));
const label=k=>stops[k][0],set=(id,value)=>$(id).textContent=value;
const storeKey='uraga-embassy-v1',cards={...japan,...abroad};
const lng={paddle7732:'77.32',corvette4880:'48.80',frigate8040:'80.4',frigate10023:'100.23',frigate7280:'72.80',paddle783336:'78.3336',paddle697992:'69.7992',benten:'32',wasen:'11.7',kobune:'3.6'};
const names=['外輪フリゲート','蒸気コルベット','フリゲート・垂線間長','スクリューフリゲート','蒸気フリゲート','外輪フリゲート','外輪フリゲート','弁才船','押送船','べか舟'];
const timeline=[
 ['1854　日米和親条約','横浜で調印。下田と箱館を開き、米国船への補給などを定めた。','https://www.mofa.go.jp/mofaj/press/pr/pub/pamph/pdfs/ju150.pdf#page=2'],
 ['1858　日米修好通商条約','江戸湾内で調印。翌年に横浜で貿易が始まった。','https://www.mofa.go.jp/mofaj/files/000194546.pdf#page=8'],
 ['1860　万延元年遣米使節','小栗忠順らが通商条約の批准書交換のため渡米した。','https://www.mofa.go.jp/mofaj/annai/honsho/shiryo/qa/bakumatsu_01.html'],
 ['1860　別船の太平洋横断','浦賀を発った蒸気船は米国海軍の援助を受け、太平洋を横断した。','https://www.city.yokosuka.kanagawa.jp/0535/g_info/l100050896.html'],
 ['1865　横須賀製鉄所','ヴェルニーを迎えて造船施設の建設が始まった。',japan.yokosuka.url]
];
const anchor=(text,url)=>'<a target="_blank" rel="noopener" href="'+url+'">'+text+'</a>';
$('timeline').innerHTML=timeline.map(([t,text,url])=>'<li>'+anchor(t,url)+'<br>'+text+'</li>').join('');
Object.keys(lng).forEach((id,i)=>$('vessel').add(new Option(names[i]+' '+lng[id]+'m'+(id==='frigate7280'?'（1866年以降）':i>6?'（推定）':''),id)));
for(const o of $('rate').options){o.value=o.text;o.text='× '+Number(o.text).toLocaleString('ja-JP')}
for(let i=-65;i<=65;i+=5)$('brace').add(new Option(i+'°',i));
let route='mission',index=0,leg,a,out,site,rings,auto=true,playing=false,loading=false,world=false,seq=0,scene,radio;
let boundary,completed=[],notice,raf=0,drawTime=0,lastPanel=0,lastTick=0,cameraClock=0;
const clock=voyageClock(.25);
const controls=['mode','from','ms','power','reef','brace','upwind','helm','rate'];
const number=(id,lo,hi)=>Math.max(lo,Math.min(hi,num(id)||0));
const degrees=n=>String((Math.round(n)+360)%360).padStart(3,'0')+'°';
const nm=m=>(m/1852).toLocaleString('ja-JP',{maximumFractionDigits:2})+' NM';
const pause=()=>{playing=false;clock.reset();set('play',leg?.rail?'陸路を進む':a?.seconds?'航行を続ける':'出航')};
const tell=text=>{clearTimeout(notice);set('log',text);$('log').hidden=false;notice=setTimeout(()=>$('log').hidden=true,3300)};
const id=()=>route+'-'+index;
const place=label;
function fail(e){
  pause();loading=true;$('loading').hidden=false;
  $('legProgress').hidden=$('legStage').hidden=true;
  set('card','読み込みを完了できませんでした');set('blurb',String(e.message||e).slice(0,155)+'　区間を選び直してください。');
  console.error(e);
}
function input(){
  return {auto,boundary,target:number('helm',0,359),engine:number('power',0,100)/100,mode:get('mode'),from:number('from',0,359),
    ms:number('ms',0,25),reef:get('reef'),brace:get('brace')==='auto'?'auto':num('brace'),upwind:get('upwind')};
}
function locate(){
  const range=k=>getCourse(a.lat,a.lon,...stops[k].slice(1,3)).distance;
  const candidate=range(leg.to)<range(leg.from)?leg.to:leg.from;
  return range(candidate)<5300?candidate:null;
}
function describe(){
  const key=site||leg.to,card=cards[key],modern=get('period')==='modern',works=get('period')==='works';
  const era=!site?'洋上　／　推定航跡':modern?'比較　現代海岸線・概略':works?'比較　1865年以降の推定':japan[key]?'江戸末期　／　推定景観':'1860年頃　／　推定景観';
  set('era',era);set('place',site?place(site):place(leg.to)+'へ');
  set('summary',!site?leg.note:modern?'現代の概略海岸線。市街は比較用の模式表示です。':card.note);
  const approx=['honolulu','newyork','hongkong','batavia','mare','washington','philadelphia'].includes(key);
  $('description').innerHTML='<h3>'+place(key)+'　'+card.year+'</h3><p>'+card.note+'</p>'+anchor(card.source,card.url)+
    '<p>'+(japan[key]?'江戸末期の海岸線を加工。':approx?'現代の岸線に河道または埋立地の推定補正を加えた。':'岸線は現代資料を使用。')+'</p>'+
    '<h3>区間　'+label(leg.from)+' → '+label(leg.to)+'</h3><p>'+leg.note+'</p>'+
    '<small>視点の目安と出発位置は推定。船は自由に変更できます。1866年以降の船は比較用です。</small>';
  set('routeNote',leg.note);
}
async function scenery(){
  site=locate();const k=site,selected=get('period');
  const modern=!!japan[k],works=k==='yokosuka';
  $('period').options[1].disabled=!modern;$('period').options[2].disabled=!works;
  if((!modern&&selected==='modern')||(!works&&selected==='works'))$('period').value='historical';
  $('period').hidden=!modern;$('town').hidden=!k;
  const period=get('period');describe();
  rings=null;boundary=null;
  const pending=scene.setPort(k,period);
  const list=k?await ringsAt(k,period==='modern'):null;
  await pending;
  if(k===site&&get('period')===period){
    rings=list;
    if(k&&period==='historical')boundary=makeBoundary(list);
  }
}
function legList(){
  $('leg').replaceChildren(...voyages[route].map((l,i)=>new Option((completed.includes(route+'-'+i)?'✓ ':'')+
    (i+1)+'　'+label(l.from)+' → '+label(l.to)+(l.rail?'（陸路）':''),i)));
  $('leg').value=index;
}
function updateControls(){
  const row=['kobune','wasen','benten'].includes(a.rig.id);
  $('mode').options[0].text=row?'櫂・櫓':'機走';
  if(a.rig.id==='kobune')$('mode').value='steam';
  $('mode').disabled=a.rig.id==='kobune'||leg.rail;
  $('auto').setAttribute('aria-pressed',String(auto));set('auto',auto?'自動操舵':'手動針路');
  $('helm').disabled=auto||leg.rail;$('auto').disabled=$('trim').disabled=leg.rail;
  $('play').hidden=a.done;$('next').hidden=!a.done;
  set('next',index===voyages[route].length-1?'最初の区間へ':'次の区間へ');
  set('level',get('power'));
}
async function loadLeg(which,n,saved=null,arrival=false){
  const run=++seq;pause();loading=true;$('log').hidden=true;
  route=which;index=n;leg=voyages[route][n];$('route').value=route;
  if(saved){
    a=saved.a;auto=saved.auto;completed=saved.completed;
    for(const k of controls)$(k).value=saved.controls[k];
    $('vectors').checked=saved.vectors;
  }else{
    a=begin(leg);auto=true;$('mode').value='steam';$('power').value=100;
    $('rate').value=remaining(a,leg)>150000?'3600':'60';
    if(arrival){
      [a.lat,a.lon]=stops[leg.to].slice(1,3);a.done=true;a.index=leg.via.length;
    }
  }
  $('period').value=saved?.period||'historical';$('vessel').value=a.rig.id;
  legList();pause();updateControls();$('loading').hidden=false;
  $('legProgress').hidden=$('legStage').hidden=false;$('play').disabled=true;
  const card=timeline[route==='crossing'?3:route==='bay'?(n===5?4:0):n===0?2:n%3];
  set('card',card[0]);set('blurb',card[1]);
  out=advance(a,leg,0,input());
  await Promise.all([scene.setShip(a.rig.id,+lng[a.rig.id]),scenery()]);
  if(run!==seq)return;
  loading=false;world=!site;refresh();scene.draw(a,out,cameraClock,0);
  $('loading').hidden=true;$('play').disabled=false;
}
function load(...args){loadLeg(...args).catch(fail)}
function arrive(){
  pause();
  if(!completed.includes(id()))completed.push(id());
  legList();updateControls();
  tell(leg.to==='cape'?'喜望峰沖を通過しました':label(leg.to)+'　区間を終えました');
}
function refresh(){
  const left=remaining(a,leg);
  set('heading',degrees(out.heading));set('speed',out.sog.toFixed(1)+' kt');
  set('remain',leg.rail?'陸路':nm(a.done?0:left));
  set('wind',degrees(a.rig.from)+'　'+a.rig.ms+' m/s');
  set('canvas',Math.round(out.canvas*100)+'%　'+Math.round(out.yard)+'°');
  set('location',Math.abs(a.lat).toFixed(4)+(a.lat<0?'°S':'°N')+'　'+Math.abs(a.lon).toFixed(4)+(a.lon<0?'°W':'°E'));
  const h=Math.floor(a.seconds/3600);
  set('time',Math.floor(h/24)+'日 '+String(h%24).padStart(2,'0')+':'+String(Math.floor(a.seconds/60)%60).padStart(2,'0'));
  let desc=out.assist?'風上へ機走で補助':out.tack?'間切り '+degrees(out.helm):out.mode==='steam'?(out.oars?'櫂・櫓':'機走'):out.mode==='mix'?'併用':'帆走';
  if(a.rig.inPort&&get('mode')!=='steam')desc+='（港内は畳帆）';
  if(a.rig.id==='corvette4880')desc+='　推進器上昇 '+Math.round(out.lift*100)+'%';
  if(a.rig.id==='frigate7280')desc+='　1866年以降・比較';
  set('status',a.done?(leg.to==='cape'?'喜望峰沖を通過':'区間終点　'+label(leg.to)):leg.rail?leg.note:desc+'　→ '+label(leg.to));
  if(auto)$('helm').value=Math.round(out.helm)%360;
  plotWind($('vector'),$('vectors').checked&&out.vectors);
  const marks=radio.positions();
  plot($('map'),a,leg,rings,site||leg.to,marks,!site);
  if($('maps').open){
    plot($('big'),a,leg,rings,site||leg.to,marks,world);
    set('scale',label(leg.from)+' → '+label(leg.to)+'　'+(leg.rail?'陸路':nm(left))+'　経由点 '+a.index+' / '+leg.via.length);
  }
}
function moveVoyage(t){
  if(loading||!a||!playing||leg.rail||(site&&!boundary)){clock.reset(t);return}
  clock.spend(clock.read(t),dt=>{
    // At high replay rates a single tick can span an entire port.
    const settings=input();
    for(let left=dt*num('rate');left>0;left-=180){
      out=advance(a,leg,Math.min(left,180),settings);
      if(out.blocked){pause();tell('推定海岸線の手前で停止しました。針路を変更してください。')}
      if(a.done)arrive();
      if(locate()!==site){
        const run=seq;
        scenery().catch(e=>{if(run===seq)fail(e)});
        if(site)return false; // wait for the historical shoreline
        settings.boundary=null;
      }
      if(!playing)return false;
    }
  });
}
function draw(t){
  try{
    if(document.hidden||loading||!a)return;
    moveVoyage(t);
    if(t-lastTick>1000){radio.tick();lastTick=t}
    if(t-lastPanel>160){refresh();lastPanel=t}
    if(t-drawTime>32){
      const delta=Math.min(.25,(t-drawTime)/1000);drawTime=t;cameraClock+=delta;
      scene.draw(a,out,cameraClock,playing?delta:0);
    }
  }catch(e){fail(e)}finally{raf=requestAnimationFrame(draw)}
}
$('play').onclick=async()=>{
  if(loading||a.done)return;
  if(playing)return pause();
  if(leg.rail){
    const run=seq;
    $('black').hidden=false;set('travel',leg.note);
    await new Promise(r=>setTimeout(r,1200));
    if(run!==seq){$('black').hidden=true;return}
    out=advance(a,leg,1,input());arrive();
    try{await scenery();refresh();scene.draw(a,out,cameraClock,0)}catch(e){fail(e)}
    $('black').hidden=true;return;
  }
  if(get('period')!=='historical'){$('period').value='historical';await scenery()}
  clock.reset();playing=true;set('play','一時停止');
};
$('next').onclick=()=>load(route,(index+1)%voyages[route].length);
$('route').onchange=()=>load(get('route'),0);
$('leg').onchange=()=>load(route,num('leg'));
$('vessel').onchange=async()=>{
  if(loading)return load(route,index);
  pause();const v=get('vessel');
  const run=++seq;
  $('play').disabled=true;
  try{
    await scene.setShip(v,+lng[v]);
    if(seq!==run)return;
    a.rig=embassyRig(v,out.heading);updateControls();out=advance(a,leg,0,input());refresh();$('play').disabled=false;
  }catch(e){fail(e)}
};
$('period').onchange=()=>{pause();scenery().catch(fail)};
$('auto').onclick=()=>{auto=!auto;$('helm').value=Math.round(out.heading)%360;updateControls()};
$('power').oninput=()=>set('level',get('power'));
for(const k of controls)$(k).onchange=()=>{if(!loading){out=advance(a,leg,0,input());refresh()}};
$('save').onclick=()=>{
  if(loading)return;
  try{
    localStorage.setItem(storeKey,JSON.stringify({route,index,a,auto,period:get('period'),completed,vectors:$('vectors').checked,controls:Object.fromEntries(controls.map(k=>[k,get(k)]))}));
    tell('このブラウザーに現在の位置と操帆設定を保存しました');
  }catch{tell('ブラウザーに保存できませんでした')}
};
$('resume').onclick=()=>{
  try{
    const s=readVoyageSave(localStorage.getItem(storeKey));
    if(!s||!Object.hasOwn(voyages,s.route)||!Number.isInteger(s.index)||!voyages[s.route][s.index]||
      !Object.hasOwn(lng,s.a.rig.id)||![s.a.lat,s.a.lon,s.a.seconds,s.a.rig.heading,s.a.index].every(Number.isFinite)||
      !Array.isArray(s.completed)||!s.controls)throw Error();
    load(s.route,s.index,s);
  }catch{tell('このブラウザーに再開できる記録がありません')}
};
for(const key in stops){
  const b=document.createElement('button');b.textContent=label(key);b.dataset.site=key;
  b.onclick=()=>{
    $('harbours').close();
    for(const [r,list] of Object.entries(voyages)){
      const n=list.findIndex(l=>l.from===key);if(n>=0)return load(r,n);
    }
    load('mission',voyages.mission.length-1,null,true);
  };
  $('links').append(b);
}
for(const [b,d] of Object.entries({info:'notes',story:'notes',trim:'helmBox',chart:'maps',map:'maps',visit:'harbours',sound:'audio'})){
  $(b).onclick=e=>{e.preventDefault();if(!loading){$(d).showModal();refresh()}};
}
$('map').onkeydown=e=>{if(e.key==='Enter')$('map').click()};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
$('changeScale').onclick=()=>{world=!world;refresh()};
$('town').onclick=()=>scene.town();
$('over').onclick=()=>scene.overhead();$('plus').onclick=()=>scene.zoom(.75);
$('minus').onclick=()=>scene.zoom(1.33);$('reset').onclick=()=>scene.reset();
try{
  scene=makeScene($('sea'));
  radio=setupHistoricRadio($('radio'),()=>({lat:a.lat,lon:a.lon,seconds:a.seconds,
    speed:out.sog,heading:out.heading,id:a.rig.id,length:+lng[a.rig.id]}));
  load('mission',0);
  watchVoyage(clock,t=>{try{moveVoyage(t)}catch(e){fail(e)}},()=>{
    cancelAnimationFrame(raf);lastPanel=0;raf=requestAnimationFrame(draw);
  });
  raf=requestAnimationFrame(draw);
}catch(e){fail(e)}
