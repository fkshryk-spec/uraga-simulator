import {tide as local} from '#area-data';
import {stationReader} from './tide.js';
import {unproject} from './coordinates.js';
import {straits,sourceFor,streamAt,relativeFlow,progressions} from './passage-flow.js';
import {nearbyStation,estimateWindow} from './nearby-streams.js';
const iso=t=>new Date(t+32400000).toISOString();
const pad=n=>String(n).padStart(2,'0');
const hhmm=n=>pad(Math.floor(n/60))+':'+pad(n%60);
let all;
function graph(canvas,points,events,minute,unit){
  const c=canvas.getContext('2d');
  canvas.width=1120;canvas.height=354;c.scale(2,2);
  const valid=points.filter(Number.isFinite),floor=Math.min(0,...valid),cap=Math.max(...valid,0);
  const max=Math.max(1,Math.ceil(cap)),min=unit==='cm'&&floor===0?Math.floor(Math.min(...valid)*.85):Math.floor(floor);
  const x=i=>45+490*i/1440,y=v=>144-(v-min)*120/(max-min);
  c.font='12px system-ui';c.lineWidth=1;c.fillStyle='#c3d7e2';
  c.textAlign='right';c.fillText(unit,37,13);
  for(const v of new Set(min>0?[min,Math.round((min+max)/2),max]:[min,0,max])){
    c.fillText(v,36,y(v)+4);c.strokeStyle=v===0?'#7296a7':'#24485b';
    c.beginPath();c.moveTo(45,y(v));c.lineTo(535,y(v));c.stroke();
  }
  c.textAlign='center';
  for(let i=0;i<=24;i+=3){
    c.fillText(pad(i),x(i*60),165);c.strokeStyle='#32526877';c.beginPath();
    c.moveTo(x(i*60),19);c.lineTo(x(i*60),144);c.stroke();
  }
  c.beginPath();let prev=null;
  points.forEach((v,i)=>{if(v!=null){if(prev==null)c.moveTo(x(i),y(v));else c.lineTo(x(i),y(v));}prev=v;});
  c.strokeStyle='#75e6db';c.lineWidth=2;c.stroke();
  c.strokeStyle='#ffb268';c.lineWidth=1.4;c.beginPath();c.moveTo(x(minute),7);c.lineTo(x(minute),145);c.stroke();
  for(const {minute:i,v} of [...events,{minute,v:points[minute],here:true}]){
    if(!Number.isFinite(v))continue;
    c.beginPath();c.arc(x(i),y(v),i===minute?5:3.5,0,2*Math.PI);
    c.fillStyle=i===minute?'#ffb268':v===0?'#88aac6':'#dff7fa';c.fill();
    if(v!==0&&Math.abs(i-minute)>25)c.fillText(unit==='cm'?v:Math.abs(v).toFixed(1),x(i),y(v)-8);
  }
}
export function mountTides(box,{sim,tr,arrival}){
  const start=arrival?.ms??(sim.epoch+sim.time*1000);
  const initial=Number.isFinite(start)?start:Date.now();
  const pos=arrival??unproject(sim.own);
  box.innerHTML='<div class="pgTide"><div class="pgSwitch"><button type="button"></button><button type="button"></button></div>'+
    '<div class="pgSelectors"><label><span></span><select></select></label><label><span></span><input type="number" min="0" max="359" step="1"></label></div>'+
    '<div class="pgWhen"><button aria-label="Previous day">−1</button><input type="date" aria-label="Date JST"><button aria-label="Next day">+1</button><input type="time" aria-label="Time JST"><b>JST</b></div>'+
    '<p class="pgNote"></p><strong></strong><canvas></canvas><small></small><div class="pgExtrema"></div><div class="pgFooter"><a target="_blank" rel="noopener noreferrer"></a></div></div>';
  const q=s=>box.querySelector(s),station=q('select'),date=q('[type=date]'),time=q('[type=time]'),bearing=q('[type=number]');
  const [stream,tide,prev,next]=box.querySelectorAll('button');
  const footer=q('.pgFooter'),example=document.createElement('button');
  example.type='button';example.textContent=tr('収録例 12/25 08:00','Example · Dec 25, 08:00');
  example.onclick=()=>{date.value='2026-12-25';time.value='08:00';draw();};
  const refs=document.createElement('div');
  refs.style.cssText='font-size:13px;line-height:1.75;flex-basis:100%;overflow-wrap:anywhere';
  refs.append(tr('ゲーム推定の元データ　','Derived from '));
  for(const [label,href] of [
    ['SMOC','https://data.marine.copernicus.eu/product/GLOBAL_ANALYSISFORECAST_PHY_001_024/description'],
    ['Open-Meteo','https://open-meteo.com/en/docs/marine-weather-api'],
    ['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']
  ]){
    const a=document.createElement('a');a.textContent=label;a.href=href;
    a.target='_blank';a.rel='noopener noreferrer';refs.append(a,'　');
  }
  refs.append('Generated using E.U. Copernicus Marine Service Information.');
  footer.append(example,refs);
  stream.textContent=tr('潮流','Current');tide.textContent=tr('潮汐','Tide height');
  date.value=iso(initial).slice(0,10);time.value=iso(initial).slice(11,16);
  bearing.value=(Math.round(sim.own.heading*180/Math.PI)%360+360)%360;
  bearing.previousElementSibling.textContent=tr('通過針路 °','Course °');
  let height=!!arrival,stations=all||local.stations,manual=false;
  const dist=s=>111*Math.hypot((pos.lon-s.lon)*Math.cos(s.lat*Math.PI/180),pos.lat-s.lat);
  const nearest=()=>stations.reduce((a,b)=>dist(a)<dist(b)?a:b);
  const nearby=pos.lon>=139.5&&pos.lon<140.2&&pos.lat>=34.9&&pos.lat<35.8?'浦賀水道':straits[0];
  let port=nearest()?.id,name=({'kanmon':'関門海峡','akashi':'明石海峡','kurushima':'来島海峡','irago':'伊良湖水道','bisan':'備讃瀬戸'})[sim.zone?.id]||nearby;
  function select(){
    station.replaceChildren();
    height?stations.forEach(s=>station.add(new Option(s.name,s.id))):straits.forEach(s=>{
      const label=s==='来島海峡'?'来島海峡・中水道':s;
      station.add(new Option(label+(nearbyStation(s)?tr('（推定）',' · est.'):''),s));
    });
    station.value=height?port:name;
    bearing.parentElement.hidden=height;
    station.previousElementSibling.textContent=height?tr('潮位表の地点','Tide station'):tr('海峡・水道','Strait');
    stream.setAttribute('aria-pressed',String(!height));tide.setAttribute('aria-pressed',String(height));draw();
  }
  const flowDir=(v,p)=>v===0?'':v>0?p:p==='N'?'S':'E';
  function draw(){
    const from=Date.parse(date.value+'T00:00:00+09:00'),when=Date.parse(date.value+'T'+time.value+':00+09:00'),minute=(when-from)/60000;
    const canvas=q('canvas'),rows=q('.pgExtrema'),headline=q('strong'),note=q('.pgNote'),info=q('small'),link=q('.pgFooter a');
    canvas.hidden=true;rows.replaceChildren();note.textContent='';info.textContent='';
    link.href=height?'https://www.data.jma.go.jp/kaiyou/db/tide/suisan/':sourceFor(name);
    link.textContent=height?tr('出典　気象庁 潮位表','JMA tide tables'):tr('海上保安庁　参考資料','Japan Coast Guard · Reference');
    const cell=!height&&nearbyStation(name);
    refs.hidden=!cell;example.hidden=true;
    if(cell){
      if(name==='浦賀水道')link.textContent=tr('海保　横須賀港沖（旧第三海堡）の潮流情報','JCG · Current off Yokosuka');
      if(name==='伊良湖水道')link.textContent=tr('海保　伊良湖水道の潮流情報','JCG · Irago current');
      info.textContent=tr('ゲーム推定　','Game estimate · ')+estimateWindow;
    }
    if(!Number.isInteger(minute)||(!height&&(!bearing.value||!bearing.validity.valid))){headline.textContent=tr('日付・時刻・針路を確認してください','Check date, time and course');return;}
    let points,events,p='N';
    if(height){
      const s=stations.find(x=>x.id===port);
      if(!s){headline.textContent=tr('地点未収録','No station');return;}
      const read=stationReader(s),cm=read(when);
      note.textContent=(arrival?tr('標準航路の到着点','Arrival'):tr('自船','Own ship'))+tr('から約 ',' · ')+Math.round(dist(s))+' km　'+s.name+tr('の潮位表基準面から',' · chart datum');
      if(cm==null){headline.textContent=tr('収録期間外　2026/12/1〜2027/1/31','Outside coverage · Dec 2026 – Jan 2027');return;}
      headline.textContent=hhmm(minute)+'　'+Math.round(cm)+' cm';
      points=Array.from({length:1441},(_,i)=>read(from+i*60000));
      const origin=(from-Date.parse(local.start))/60000;
      events=s.extrema.map(([m,v],i)=>({minute:m-origin,v,high:v>(s.extrema[i-1]?.[1]??s.cm[0])})).filter(e=>e.minute>=0&&e.minute<1440);
      info.textContent=tr('気象庁の天文潮位。曲線は毎時値と満干潮の補間。実測水位や水深とは異なります。','Astronomical prediction, interpolated between hourly levels and extrema. Not observed depth.');
    }else{
      const r=streamAt(name,when);
      if(!r){
        headline.textContent=name+tr('　この日時の値は未収録',' · No data for this time');
        example.hidden=!cell;return;
      }
      p='NS'.includes(r.flow)?'N':'W';
      const desc={fair:tr('順流','Favourable'),foul:tr('逆流','Adverse'),slack:tr('転流付近','Near slack'),cross:tr('横流れ','Cross-current')}[relativeFlow(r,+bearing.value)];
      note.textContent=tr('通過時刻 ','Passage ')+hhmm(minute)+' JST　'+tr('針路 ','Course ')+bearing.value+'°';
      headline.textContent=({N:'↑',S:'↓',E:'→',W:'←'})[r.flow]+' '+r.flow+'　'+desc+'　'+Math.abs(r.v).toFixed(1)+' kt';
      ({points,events}=progressions(t=>streamAt(name,t)?.v,from));
      info.textContent=tr('上 ','Up ')+p+tr('流　下 ','　Down ')+flowDir(-1,p)+tr('流　','　')+(r.forecast?
        tr('海保推算から補間。転流・最大は分単位の目安。','JCG predictions, interpolated. Events approximate.'):
        tr('別日の周期を延長したゲーム推定。この日の公式推算ではありません。','Game estimate from a repeated cycle. Not this day’s forecast.'));
      if(cell){
        const angle=v=>String(Math.round(v)%360).padStart(3,'0')+'°';
        headline.textContent=tr('推定 ','Est. ')+angle(r.bearing)+'　'+desc+'　'+Math.abs(r.v).toFixed(1)+' kt';
        const grid=cell.lat.toFixed(3)+'°N '+cell.lon.toFixed(3)+'°E';
        info.textContent=tr('上 ','Up ')+angle(cell.axis)+tr('　下 ','　Down ')+angle(cell.axis+180)+' · '+grid+' · '+estimateWindow+'　'+
          tr('約8 km格子の表層流から6分潮の主軸成分を推定。海保推算・実測とは異なります。転流・最大は目安です。実航海には使用できません。',
            'Game estimate of the axial component from six harmonics on an ~8 km surface grid. Times approximate. Neither observations nor JCG predictions. Not for navigation.');
        if(name==='伊良湖水道')info.textContent+=tr(' この格子では水道中央の流向・強さを再現できません。',' This cell poorly resolves the channel direction and strength.');
      }
    }
    canvas.hidden=false;graph(canvas,points,events,minute,height?'cm':'kt');
    canvas.setAttribute('aria-label',headline.textContent);
    for(const e of events){
      const b=document.createElement('button');b.type='button';
      const direction=cell?Math.round((cell.axis+(e.v<0?180:0))%360)+'°':flowDir(e.v,p);
      const what=height?e.high?tr('満潮','High'):tr('干潮','Low'):e.v?tr('最大 ','Peak ')+direction:tr('転流','Slack');
      b.textContent=hhmm(e.minute)+'　'+what+(height?'　'+e.v+' cm':e.v?'　'+Math.abs(e.v).toFixed(1)+' kt':'');
      b.onclick=()=>{time.value=hhmm(e.minute);draw();};rows.append(b);
    }
  }
  station.onchange=()=>{if(height){port=station.value;manual=true;}else name=station.value;draw();};
  stream.onclick=()=>{height=false;select();};tide.onclick=()=>{height=true;select();};
  prev.onclick=()=>{date.stepDown();draw();};next.onclick=()=>{date.stepUp();draw();};
  time.onchange=date.onchange=bearing.onchange=draw;
  select();
  if(!all)fetch('./guide-tides.json').then(r=>r.ok?r.json():Promise.reject()).then(json=>{
    if(!Array.isArray(json.stations))return;
    all=json.stations;
    if(!station.isConnected)return;
    stations=all;if(!manual)port=nearest()?.id;if(height)select();
  }).catch(()=>{ /* Offline: retain the area's own stations. */ });
}
