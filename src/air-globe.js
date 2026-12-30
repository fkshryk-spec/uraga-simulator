import css from './air-globe.css';
import land from '../data/air-shores.json' with {type:'json'};
import {airHubs,airCities,airPairs,airTrip,flightAt} from './airways.js';

const rad=Math.PI/180;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const seaGreen='#5df2d4',orange='#ffcc78';
const links=[
  ['Aviation Wire','https://www.aviationwire.jp/archives/246092'],
  ['Travel Watch','https://travel.watch.impress.co.jp/docs/news/1393102.html'],
  ['NOAA · Jet stream','https://www.noaa.gov/jetstream/global/jet-stream'],
  ['OurAirports · Public domain','https://ourairports.com/data/'],
  ['Natural Earth · Public domain','https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/']
];
function unit(lon,lat){
  const a=lon*rad,b=lat*rad,c=Math.cos(b);
  return [Math.cos(a)*c,Math.sin(a)*c,Math.sin(b)];
}

// Longitudes can cross the date line. Rotation acts on unit vectors, never
// on the display longitude. Land is pre-cut into small patches at 15°.
function mesh(){
  const cells=land.map(row=>{
    const cell=[];
    for(let i=0;i<row.length;i+=2)cell.push(unit(row[i]/10,row[i+1]/10));
    return cell;
  });
  const grid=[];
  for(let i=0;i<24;i++)grid.push(Array.from({length:91},(_,j)=>unit(i*15,j*2-90)));
  for(let i=-5;i<=5;i++)grid.push(Array.from({length:181},(_,j)=>unit(j*2,i*15)));
  return {cells,grid};
}

function draw(ctx,globe,tracks,f,lon,lat,cx,cy,r){
  const a=lon*rad,b=lat*rad,co=Math.cos(a),si=Math.sin(a),up=Math.sin(b),across=Math.cos(b);
  function xy([x,y,z]){
    const front=x*co+y*si;
    return [(y*co-x*si)*r,(front*up-z*across)*r,front*across+z*up];
  }
  function line(points){
    let pen=false;
    for(const v of points){
      const [x,y,z]=xy(v);
      if(z>0){
        if(pen)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      }
      pen=z>0;
    }
  }
  const dot=(x,y,r,color)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
  };
  ctx.save();ctx.translate(cx,cy);
  const atmosphere=ctx.createRadialGradient(0,0,r*.94,0,0,r*1.13);
  atmosphere.addColorStop(0,'#75dbff88');atmosphere.addColorStop(.35,'#46aece37');atmosphere.addColorStop(1,'#309add00');
  dot(0,0,r*1.13,atmosphere);
  dot(0,0,r,'#114765');ctx.save();ctx.clip();
  ctx.strokeStyle=ctx.fillStyle='#528182';ctx.lineWidth=.8;
  for(const cell of globe.cells){
    let pen=false;
    ctx.beginPath();
    for(const v of cell){
      const [x,y,z]=xy(v);
      if(z<-.055)continue;
      if(pen)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      pen=true;
    }
    if(pen){ctx.closePath();ctx.fill();ctx.stroke()}
  }
  ctx.beginPath();for(const g of globe.grid)line(g);
  ctx.lineWidth=.7;ctx.strokeStyle='#c5edff35';ctx.stroke();
  const shade=ctx.createRadialGradient(-r*.25,-r*.25,r*.04,0,0,r);
  shade.addColorStop(0,'#8edff717');shade.addColorStop(.76,'#011c332c');shade.addColorStop(.976,'#00122c94');shade.addColorStop(1,'#67d0ed5c');
  dot(0,0,r,shade);
  for(const loc of Object.values(airHubs)){
    const [x,y,z]=xy(unit(...loc));
    if(z>.12)dot(x,y,1.7,'#e6fff9a6');
  }
  for(let i=0;i<2;i++){
    ctx.beginPath();line(tracks[i]);
    ctx.lineWidth=i===+f.returning?3:2;ctx.strokeStyle=i?orange:seaGreen;
    ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(i?[7,4]:[]);ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.strokeStyle='#9cdeec98';ctx.lineWidth=1.3;ctx.stroke();
  const [x,y,z]=xy(unit(f.lon,f.lat));
  const [ax,ay]=xy(unit(f.from.lon,f.from.lat)),[bx,by]=xy(unit(f.to.lon,f.to.lat));
  const hubs=[f.part.start,f.part.end].map(id=>({id,p:xy(unit(...airHubs[id]))}));
  for(const [i,{id,p:[u,v,depth]}] of hubs.entries()){
    if(depth<0)continue;
    const nearby=Math.hypot(u-hubs[1-i].p[0],v-hubs[1-i].p[1])<65;
    const dy=nearby?(i===0?-21:21):(v>0?19:-19);
    const dx=clamp(u,25-cx,ctx.canvas.clientWidth-cx-25);
    dot(u,v,5,'#ffffff');dot(u,v,2.8,'#0a2437');
    ctx.fillStyle='#041c31ed';ctx.fillRect(dx-21,v+dy-10,42,20);
    ctx.fillStyle='#eefcff';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(id,dx,v+dy+.5);
  }
  if(z>0){
    ctx.translate(x,y);ctx.rotate(Math.atan2(by-ay,bx-ax));
    ctx.beginPath();
    for(const [u,v] of [[15,0],[10,2],[4,2],[-3,13],[-6,13],[-3,2],[-10,1.5],[-13,5],[-15,5],[-14,0],[-15,-5],[-13,-5],[-10,-1.5],[-3,-2],[-6,-13],[-3,-13],[4,-2],[10,-2]])ctx.lineTo(u,v);
    ctx.closePath();ctx.strokeStyle='#102533';ctx.lineWidth=2.4;ctx.stroke();ctx.fillStyle='#fff';ctx.fill();
  }
  ctx.restore();
}

export function airAtlas(root,tr,signal){
  const style=document.createElement('style');style.textContent=css;root.append(style);
  const launch=root.querySelector('#obsAirRoutes'),panel=document.createElement('section');
  panel.id='airAtlas';panel.hidden=true;
  const el=id=>panel.querySelector('#air'+id);
  const name=id=>tr(airCities[id],id);
  const routeName=([a,b],tr)=>tr(airCities[a],a)+' ↔ '+tr(airCities[b],b);
  tr.html(panel,tr=>`
    <canvas id="airCanvas" tabindex="0" aria-label="${tr('ドラッグまたは矢印キーで地球を回す','Drag or press arrow keys to rotate the globe')}"></canvas>
    <div id="airTop"><strong>${tr('世界空路','Air routes')}</strong>
      <button id="airRefs" aria-expanded="false">${tr('出典','Sources')}</button>
      <button id="airBack">${tr('AIS観賞に戻る','Back to AIS')}</button>
    </div>
    <div id="airSidebar" class="glass">
      <label>${tr('往復空路 · 推定','Round trip · estimated')}
        <select id="airRoute">${airPairs.map((p,i)=>'<option value="'+i+'">'+routeName(p,tr)+'</option>').join('')}</select>
      </label>
      <div id="airWind">
        <label>${tr('季節','Season')}<select id="airSeason">
          <option value="0">${tr('1月','Jan')}</option><option value="3">${tr('4月','Apr')}</option>
          <option value="6">${tr('7月','Jul')}</option><option value="9">${tr('10月','Oct')}</option></select></label>
        <label>${tr('偏西風','Westerlies')}<select id="airJets">
          <option value=".4">${tr('弱い','Weak')}</option><option selected value="1">${tr('標準','Normal')}</option>
          <option value="1.45">${tr('強い','Strong')}</option></select></label>
      </div>
      <div id="airLegs"><button id="airOut"></button><button id="airIn"></button></div>
      <div id="airSummary"><strong id="airTitle"></strong><span id="airNote"></span></div>
    </div>
    <div id="airPlaybar" class="glass">
      <button id="airPlay"></button><input type="range" id="airProgress" min="0" max="10000" aria-label="${tr('往復の進み具合','Round-trip progress')}">
      <span id="airDistance"></span><button id="airFollow">${tr('追跡','Track')}</button>
    </div>
    <div id="airFooter">${tr('架空飛行 · 経路と風は推定<br>ドラッグで地球を回転','Simulated flight · estimated route and wind<br>Drag to rotate')}</div>
    <div class="glass" id="airSources" hidden>
      <p>${tr('日欧間の北回りと南回りの公表事例を参考に、ロシア・ウクライナ上空を避ける経路を作成。実便、最新の空域規制、運航時刻を示すものではありません。','Europe–Japan examples include northern and southern detours around Russia and Ukraine. Not actual flights, current restrictions or timetables.')}</p>
      <p>${tr('空港の位置はOurAirports、陸地はNatural Earthを簡略化。中間点、季節の偏西風、巡航速度は推定値です。航法には使用できません。','Airports from OurAirports, simplified Natural Earth land. Waypoints, seasonal winds and cruise speeds are illustrative. Not for navigation.')}</p>
      ${links.map(([title,url])=>'<a href="'+url+'" target="_blank" rel="noreferrer">'+title+'</a>').join('')}
    </div>`);
  root.append(panel);
  const canvas=el('Canvas'),ctx=canvas.getContext('2d');
  let sphere,trip,tracks,hours=0,lon=0,lat=0,drag=null,playing=true,tracking=true,last,dirty=true;
  const widthKm=k=>Math.round(k).toLocaleString('en-US')+' km';
  function follow(value){tracking=value;el('Follow').setAttribute('aria-pressed',String(value));dirty=true}
  function run(value){playing=value;el('Play').textContent=playing?tr('停止','Pause'):tr('再生','Play');dirty=true}
  tr.onChange(()=>{delete el('Note').dataset.trip;run(playing);});
  function caption(leg){return leg.start+' → '+leg.end+'<small>'+widthKm(leg.km)+'</small>'}
  function route(reset){
    const progress=!reset&&trip?hours/trip.hours:0;
    const pair=airPairs[Number(el('Route').value)];
    trip=airTrip(pair,Number(el('Season').value),Number(el('Jets').value));
    tracks=[trip.outward,trip.home].map(leg=>leg.samples.map(p=>unit(p.lon,p.lat)));
    hours=trip.hours*progress;
    el('Out').innerHTML=caption(trip.outward);el('In').innerHTML=caption(trip.home);
    if(reset)follow(true);
    dirty=true;
  }
  const choose=back=>{hours=back?trip.outward.hours:0;follow(true)};
  el('Out').onclick=()=>choose(false);el('In').onclick=()=>choose(true);
  el('Season').onchange=el('Jets').onchange=()=>route(false);
  el('Route').onchange=()=>route(true);
  el('Follow').onclick=()=>follow(!tracking);
  el('Play').onclick=()=>run(!playing);
  el('Progress').oninput=()=>{hours=trip.hours*el('Progress').value/10000;follow(true);run(false)};
  el('Refs').onclick=()=>{el('Sources').hidden=!el('Sources').hidden;el('Refs').setAttribute('aria-expanded',String(!el('Sources').hidden))};
  function show(on){
    if(on&&!sphere){
      sphere=mesh();el('Season').value=String(3*Math.floor(new Date().getUTCMonth()/3));route(true);run(true);
    }
    panel.hidden=!on;
    for(const sib of root.children)if(sib!==panel)sib.inert=on;
    if(!on){drag=null;el('Sources').hidden=true;el('Refs').setAttribute('aria-expanded','false')}
    (on?canvas:launch).focus({preventScroll:true});dirty=true;last=0;
  }
  launch.onclick=()=>show(true);el('Back').onclick=()=>show(false);
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,lon,lat};follow(false);
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    lon=drag.lon+(drag.x-e.clientX)*.28;lat=clamp(drag.lat+(e.clientY-drag.y)*.28,-89,89);dirty=true;
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{
    const motion={ArrowUp:[0,9],ArrowDown:[0,-9],ArrowLeft:[-12,0],ArrowRight:[12,0]}[e.key];
    if(motion){e.preventDefault();lon+=motion[0];lat=clamp(lat+motion[1],-89,89);follow(false)}
    if(e.code==='Space'){e.preventDefault();run(!playing)}
  };
  window.addEventListener('resize',()=>{dirty=true},{signal});
  function tick(now){
    if(panel.hidden)return false;
    if(!dirty&&(!playing||now-last<32))return true;
    if(playing)hours=(hours+Math.min(100,last?now-last:0)*trip.hours/54000)%trip.hours;
    last=now;dirty=false;
    const f=flightAt(trip,hours),dpr=Math.min(2,window.devicePixelRatio||1);
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    const margin=el('Sidebar').getBoundingClientRect();
    const left=w>680?margin.right:0,top=w>680?55:margin.bottom+8;
    const bottom=el('Playbar').getBoundingClientRect().top;
    const radius=Math.max(28,Math.min(w-left,bottom-top)*.446);
    if(tracking){lon=f.lon;lat=f.lat}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    draw(ctx,sphere,tracks,f,lon,lat,(w+left)/2,(bottom+top)/2,radius);
    el('Progress').value=Math.round(hours/trip.hours*10000);
    el('Distance').textContent=widthKm(f.km);
    const returning=String(f.returning);
    if(el('In').getAttribute('aria-pressed')!==returning||el('Note').dataset.trip!==el('Route').value){
      el('Note').dataset.trip=el('Route').value;
      el('Out').setAttribute('aria-pressed',String(!f.returning));el('In').setAttribute('aria-pressed',returning);
      const polar=airPairs[+el('Route').value][2]===airPairs[0][2];
      el('Title').textContent=f.returning?tr('復路','Return'):tr('往路','Outbound');
      el('Note').textContent=polar?(f.returning?tr('南回り · 中央アジアと中国を経て日本へ','South via Central Asia and China'):
        tr('北回り · アラスカと北極圏を経て欧州へ','North via Alaska and the Arctic')):name(f.part.start)+' → '+name(f.part.end);
    }
    return true;
  }
  function escape(){
    if(el('Sources').hidden)show(false);else el('Refs').click();
  }
  return {tick,escape,get visible(){return !panel.hidden}};
}
