// Full chart view. Every control delegates to the bridge. No timers advance the simulation here.
import {drawNotices} from './marine-notices.js';
import {islandLevel,nearbyIslands,islandTitle,openIsland} from './island-panel.js';
import {chartIslands,islandQuery} from './island-labels.js';
import {readPack} from './area-loader.js';
import {drawNavigation,palettes,contours,autoContour,ruler,isTokyo,isCuba,syowaIslands} from './chart-portrayal.js';
import {chartDepthAt} from './chart-bathy.js';
import {courseText,offsetText} from './passage.js';
import {inBayGrid} from './bay-depth.js';
import {project,positionText,unproject as chartPosition} from './coordinates.js';
import {chartLight,showAid,markName} from './light-chart.js';
import {selectContact} from './traffic-labels.js';
import {bridgeContact,contactBearing,timeToCPA} from './bridge-readout.js';
import {shipLabel} from './ship-label.js';
import {indicated} from './orders.js';
import {ambientState} from './ambience.js';
import {KNOT,METRES_PER_NM as NM} from './units.js';

const keys=[
  ['depths','水深・等深線','Depth contours',0],['numbers','水深数字','Depth labels',1],
  ['aids','航路標識','Aids to navigation',1],['restrictions','制限区域・錨地','Zones & anchorages',1],
  ['lines','海底ケーブル・管路','Cables & pipelines',2],['bottom','底質','Bottom material',2],
  ['names','地名','Names',1],['traffic','AIS・他船','Traffic',1],['trails','過去の航跡','Past tracks',1],
  ['current','海流・潮流','Current',2],['tide','潮位','Tide',2],['alerts','警報','Alerts',1],['ukc','船底余裕','Under-keel clearance',2]
];
export const layerPreset=i=>Object.fromEntries(keys.map(([k,,,level])=>[k,i>=level]));
export function chartArea(sim){
  if(isTokyo(sim))return 'tokyo';
  if(isCuba(sim)||sim.mode==='miami')return 'cuba';
  const id=(sim.mode??'').toLowerCase();
  return ({maizurueast:'maizuru',singaporestrait:'singapore',ikitsushima:'tsushimarun'})[id]??id;
}
const index=typeof CHART_PACKS==='undefined'?{}:CHART_PACKS;
const fixed=(n,d=1,end='')=>Number.isFinite(n)?n.toFixed(d)+end:'—';
const course=d=>Number.isFinite(d)?courseText(d):'—';
const places={
  syowa:[['昭和基地周辺','Syowa Station',39.58361,-69.00694,5.7],
    ['リュツォ・ホルム湾東部','Eastern Lützow-Holm Bay',39.425,-69.003,10.8],...syowaIslands],
  tokyo:[['浦賀水道','Uraga',139.775,35.233,8.4],['磯子・根岸湾','Isogo',139.667,35.398,4.3],['東京湾','Tokyo Bay',139.799,35.39,31]],
  cuba:[['ハバナ港','Havana',-82.351,23.15,3.9],['マリエル港','Mariel',-82.758,23.015,5.8]]
};
function structure(t){
  const btn=(key,label,tip='')=>'<button type="button" data-do="'+key+'" title="'+tip+'">'+label+'</button>';
  const inp=k=>'<span data-out="'+k+'">—</span>';
  const read=(k,title,unit='')=>'<div><small>'+title+'</small><b>'+inp(k)+'</b> '+unit+'</div>';
  const seg=(prefix,choices)=>'<div class="ncSeg">'+choices.map((a,i)=>btn(prefix+i,a)).join('')+'</div>';
  const icon=d=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
  return '<div class="ncTop">'+
    '<div class="ncTitle">'+icon('M12 2 3 21 12 16 21 21Z M12 2V16')+t('航海図','Chart')+'</div>'+
    seg('mode',[t('基礎表示','Base'),t('標準表示','Standard'),t('全表示','All')])+
    btn('layers',icon('M2 7 12 2 22 7 12 12Z M2 12 12 17 22 12 M2 17 12 22 22 17')+t('レイヤー','Layers'))+
    '<div class="ncSpace"></div>'+seg('theme',[t('昼','Day'),t('夕方','Dusk'),t('夜','Night')])+
    btn('instruments',t('計器','Data'))+btn('pause','Ⅱ')+btn('back',t('操船に戻る','Bridge')+' ↗','G / Esc')+'</div>'+
    '<div class="ncMap"><canvas tabindex="0" aria-label="'+t('航海図・ドラッグで移動、ホイールで拡大縮小','Drag to pan, scroll to zoom')+'"></canvas>'+
    '<div class="ncPaused" role="status" hidden>'+t('一時停止中　▶ で再開','Paused · ▶ to resume')+'</div>'+
    '<div class="ncTools">'+btn('plus','＋',t('拡大','Zoom in'))+btn('minus','−',t('縮小','Zoom out'))+
    btn('follow',icon('M12 1V6 M12 18V23 M1 12H6 M18 12H23 M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12Z')+t('自船','Ship'),t('自船を追従','Follow own ship'))+
    btn('measure',icon('M3 16 16 3 21 8 8 21Z M7 12 10 15 M10 9 12 11 M13 6 16 9')+t('計測','Ruler'),t('2点間の距離と方位','Range and bearing'))+'</div>'+
    '<details class="ncBulletins" hidden></details><div class="ncToast" hidden></div><div class="ncLegend"></div><div class="ncWarn" role="status" hidden></div><div class="ncLeg" hidden></div>'+
    '<div class="ncLayers" hidden><div class="ncRow"><strong>'+t('表示レイヤー','Chart layers')+'</strong>'+btn('layersClose','×')+'</div>'+
    keys.map(([k,j,e])=>'<label><input type="checkbox" data-layer="'+k+'">'+t(j,e)+'<small></small></label>').join('')+
    '<p>'+t('資料なしの項目は表示できません。底質は採泥点のみ。','No display without data. Sediment at sample points only.')+'</p>'+
    btn('mode1',t('標準表示に戻す','Restore standard'))+'</div></div>'+
    '<div class="ncRail">'+
    '<div class="ncBlock ncOwn"><div class="ncRow"><strong>'+t('自船','Own ship')+'</strong>'+inp('clock')+'</div><div class="ncPos">'+inp('pos')+'</div>'+
    '<div class="ncGrid ncLarge">'+read('hdg',t('船首方位 HDG','HDG'))+read('cog',t('対地針路 COG','COG'))+
    read('stw',t('対水速力 STW','STW'),'kt')+read('sog',t('対地速力 SOG','SOG'),'kt')+'</div>'+
    '<div class="ncGrid ncPair">'+read('leg',t('基準針路','Course'))+read('xte',t('偏位量 XTE','XTE'))+
    read('rud',t('舵角','Rudder'))+read('rpm',t('推定軸回転数','Est. shaft speed'),'rpm')+'</div></div>'+
    '<div class="ncBlock"><div class="ncRow"><strong>'+t('水深','Depth')+'</strong>'+inp('source')+'</div>'+
    '<div class="ncGrid ncPair">'+read('depth',t('格子水深・推定','Grid est.'))+read('draft',t('自船喫水','Draught'))+'</div>'+
    '<div class="ncRow"><label for="ncContour">'+t('安全等深線','Safety contour')+'</label><select id="ncContour"><option value="0"></option>'+
    contours.map(v=>'<option value="'+v+'">'+v+' m</option>').join('')+'</select></div>'+
    '<div class="ncExtra"></div></div>'+
    '<div class="ncBlock"><div class="ncRow"><strong>'+t('対地ベクトル','True vectors')+'</strong>'+seg('vector',[3,6,12].map(v=>v+t('分','m')))+'</div>'+
    '<div class="ncTarget"><div class="ncRow">'+inp('target')+btn('deselect',t('解除','Clear'))+'</div>'+
    '<div class="ncGrid ncPair">'+read('brg',t('真方位','Bearing'))+read('range',t('距離','Range'))+read('cpa','CPA')+read('tcpa','TCPA · min:s')+'</div></div></div>'+
    '<div class="ncBlock ncOrders"><div class="ncRow"><strong>'+t('操船','Controls')+'</strong>'+inp('order')+'</div>'+
    '<div class="ncButtons">'+btn('left',t('左舵','Port'))+btn('mid','MID')+btn('right',t('右舵','Stbd'))+
    btn('down',t('機関 −','Engine −'))+btn('stop','STOP')+btn('up',t('機関 ＋','Engine +'))+'</div></div></div>'+
    '<div class="ncFoot"><select id="ncPlace" aria-label="'+t('地点へ移動','Go to')+'"></select>'+
    inp('pointer')+inp('feed')+'<div class="ncSpace"></div><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap · ODbL</a>'+inp('credit')+'<b>'+t('実航海不可','Not for navigation')+'</b></div>';
}
export function navigationChart(api){
  const {getSim,tr:t,isEnglish}=api;
  const openBtn=document.getElementById('navMapOpen');
  let root,canvas,ctx,frame,hits=[],markHits=[],theme=0,mode=1,layers=layerPreset(1),minutes=3;
  let observer,economy=false;
  let islandHits=[];
  const queryIslands=islandQuery(nearbyIslands);
  let session,area,extra,details,loading=false,active=false,revision=0,previousFocus;
  let span=6,center=null,drag=null,pointer,measure=null,mark=null,dirty=true,last=-Infinity;
  const $=s=>root.querySelector(s),button=k=>$('[data-do="'+k+'"]');
  const put=(k,v)=>{const el=$('[data-out="'+k+'"]');if(el.textContent!==String(v))el.textContent=v;};
  const pressed=(k,v)=>button(k).setAttribute('aria-pressed',String(v));
  const focus=()=>canvas.focus({preventScroll:true});
  const toWorld=({x,y})=>({x:frame.cx+(x-frame.w/2)/frame.m,z:frame.cz+(y-frame.h/2)/frame.m});
  const pixel=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
  const panel=b=>{$('.ncLayers').hidden=!b;pressed('layers',b);};
  const instruments=b=>{root.classList.toggle('ncExpanded',b);pressed('instruments',b);};
  function focusNotices(items){
    const vertices=items.flatMap(n=>n.vertices.map(p=>({...p,r:n.radiusM})));
    const extent=(axis,sign)=>Math.max(...vertices.map(p=>sign*p[axis]+p.r));
    const l=-extent('x',-1),r=extent('x',1),t=-extent('z',-1),b=extent('z',1);
    center={x:(l+r)/2,z:(t+b)/2};
    span=Math.min(100,Math.max(.8,1.7*Math.max(b-t,(r-l)*frame.h/frame.w)/NM));
    dirty=true;
  }
  function zoom(factor,anchor){
    const next=Math.max(.18,Math.min(100,span*factor));
    if(anchor&&frame){
      const p=toWorld(anchor),k=next/span;
      center={x:p.x-(p.x-frame.cx)*k,z:p.z-(p.z-frame.cz)*k};
    }
    span=next;dirty=true;
  }
  function tap(p){
    if(measure){
      if(measure.length===2)measure=[];
      measure.push(toWorld(p));dirty=true;return;
    }
    const pick=a=>a.map(o=>[o,Math.hypot(p.x-o.x,p.y-o.y)]).filter(r=>r[1]<17).sort((a,b)=>a[1]-b[1])[0]?.[0];
    const target=pick(hits);
    if(!target&&!pick(markHits)&&islandLevel()&&layers.names){
      const hit=islandHits.find(b=>Math.abs(p.x-b.x)<=b.dx&&Math.abs(p.y-b.y)<=b.dy);
      if(hit){openIsland(hit.row,isEnglish());return;}
    }
    mark=target?null:pick(markHits)?.mark;
    if(!mark)selectContact(session,target?.ship.id);
    else if(mark.type!=='virtual')showAid(mark,isEnglish());
    if(target&&window.innerWidth<=880)instruments(true);
    dirty=true;
  }
  function setLayers(){
    for(const el of root.querySelectorAll('[data-layer]')){
      const k=el.dataset.layer;
      const absent=(k==='lines'||k==='bottom')&&!details?.objects.some(p=>k==='lines'?['cable','pipe'].includes(p.kind):p.kind==='bottom');
      el.checked=layers[k]&&!absent;
      el.disabled=absent;
      el.nextElementSibling.textContent=absent?(loading?'…':t('資料なし','No data')):'';
    }
    for(let i=0;i<3;i++)pressed('mode'+i,mode===i);
    if(!layers.aids)mark=null;
    dirty=true;
  }
  function act(k){
    if(k==='back')return close();
    if(k.startsWith('mode')){
      mode=+k.slice(-1);layers=layerPreset(mode);setLayers();panel(false);
    }else if(k.startsWith('theme'))theme=+k.slice(-1);
    else if(k.startsWith('vector'))minutes=[3,6,12][+k.slice(-1)];
    else if(k==='layers'){panel($('.ncLayers').hidden);instruments(false);}
    else if(k==='layersClose')panel(false);
    else if(k==='instruments'){instruments(!root.classList.contains('ncExpanded'));panel(false);}
    else if(k==='pause')api.toggle();
    else if(k==='follow'){center=null;$('#ncPlace').value='';}
    else if(k==='measure'){measure=measure?null:[];mark=null;panel(false);}
    else if(k==='plus'||k==='minus')zoom(k==='plus'?.66:1/.66);
    else if(k==='deselect')selectContact(session,null);
    else if(k==='mid'||k==='stop')api[k]();
    else if(['left','right','up','down'].includes(k))api.step(k);
    focus();dirty=true;
  }
  function setup(){
    root=document.createElement('div');root.id='navigationChart';
    document.body.appendChild(root);
    root.innerHTML=structure(t);
    canvas=$('canvas');
    canvas.addEventListener('contextlost',event=>{
      if(event.target===canvas)fault(Error('Chart canvas lost'));
    });
    ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)throw Error('Chart canvas unavailable');
    root.addEventListener('click',event=>{
      const action=event.target.closest('button')?.dataset.do;
      if(action)act(action);
    });
    root.addEventListener('change',e=>{
      const el=e.target;
      if(el.dataset.layer){
        const k=el.dataset.layer;
        layers[k]=el.checked;
        if(k==='depths'&&!el.checked)layers.numbers=false;
        if(k==='numbers'&&el.checked)layers.depths=true;
        mode=-1;setLayers();
      }else if(el.id==='ncPlace'){
        if(el.value==='')center=null;
        else{
          const [,,lon,lat,newSpan]=places[area][+el.value];
          center=(session.west?.route?.chart?.toLocal??project)(lon,lat);span=newSpan;
        }
        pointer=null;mark=null;
      }
      focus();dirty=true;
    });
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||!frame)return;
      focus();panel(false);instruments(false);
      try{canvas.setPointerCapture(e.pointerId);}
      catch{drag=null;return;} // iOS may cancel a touch during rotation.
      drag={id:e.pointerId,...pixel(e),cx:frame.cx,cz:frame.cz,m:frame.m};pointer=pixel(e);
    });
    canvas.addEventListener('pointermove',e=>{
      if(!e.isPrimary||!frame)return;
      pointer=pixel(e);
      if(drag){
        const dx=pointer.x-drag.x,dy=pointer.y-drag.y;
        if(drag.moved||Math.hypot(dx,dy)>4){
          drag.moved=true;center={x:drag.cx-dx/drag.m,z:drag.cz-dy/drag.m};
          $('#ncPlace').value='';canvas.style.cursor='grabbing';dirty=true;
        }
      }
      if(measure?.length===1)dirty=true;
      showPointer();
    });
    canvas.addEventListener('pointerleave',()=>{if(!drag){pointer=null;dirty=true;}});
    canvas.addEventListener('pointerup',e=>{
      if(e.pointerId!==drag?.id)return;
      if(!drag.moved)tap(pixel(e));drag=null;canvas.style.cursor='';
    });
    function endDrag(){drag=null;pointer=null;canvas.style.cursor='';dirty=true;}
    canvas.addEventListener('pointercancel',endDrag);
    canvas.addEventListener('lostpointercapture',endDrag);
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();zoom(Math.exp(Math.max(-.52,Math.min(.52,e.deltaY*.0018))),pixel(e));
    },{passive:false});
    observer=new ResizeObserver(entries=>{if(entries[0]?.target===canvas)endDrag();});
    observer.observe(canvas);
  }
  async function load(){
    const r=++revision;
    extra=null;details=null;
    async function read(key){
      const pack=index[key+'/'+area];
      if(!pack)return null;
      try{return await readPack(pack);}catch{return null;}
    }
    loading=true;setLayers();
    const data=await Promise.all([read('depth'),read('details')]);
    if(r!==revision)return;
    [extra,details]=data;loading=false;setLayers();dirty=true;
  }
  function start(){
    session=getSim();area=chartArea(session);center=null;measure=mark=pointer=drag=frame=null;islandHits=[];
    span=isCuba(session)?4.2:5.25;
    // Miami shares a depth pack with Cuba, but not the playable map bounds.
    const list=session.mode==='miami'?[]:places[area]??[];
    const select=$('#ncPlace');
    select.replaceChildren(new Option(t('地点へ移動','Go to'),''),...list.map((p,i)=>new Option(p[isEnglish()?1:0],i)));
    select.hidden=!list.length;
    $('#ncContour').value='0';
    load();
  }
  function fault(error){
    ++revision;
    economy=true;
    close();
    observer?.disconnect();
    root?.remove();
    root=canvas=ctx=session=extra=details=frame=null;
    hits=[];markHits=[];islandHits=[];
    api.onFault(error);
  }
  function open(){
    if(active)return;
    try{showChart();}catch(error){fault(error);}
  }
  function showChart(){
    previousFocus=document.activeElement;
    if(!root||root.lang!==(isEnglish()?'en':'ja')){
      observer?.disconnect();root?.remove();setup();root.lang=isEnglish()?'en':'ja';session=null;
    }
    root.hidden=false;active=true;dirty=true;api.refresh();
    document.body.classList.add('navChartOpen');
    panel(false);instruments(false);
    if(session!==getSim()||area!==chartArea(session))start();
    else {pointer=drag=mark=null;measure=null;}
    focus();draw(performance.now());
  }
  function close(){
    if(!active)return;
    active=false;root.hidden=true;document.body.classList.remove('navChartOpen');
    drag=pointer=frame=null;
    canvas.width=canvas.height=1;
    previousFocus?.focus?.({preventScroll:true});api.refresh();
  }
  function escape(){
    if(root.querySelector('.ncBulletins').open)root.querySelector('.ncBulletins').open=false;
    else if(!$('.ncLayers').hidden)panel(false);
    else if(root.classList.contains('ncExpanded'))instruments(false);
    else if(measure||mark){measure=mark=null;dirty=true;}
    else close();
  }
  openBtn.addEventListener('click',()=>{openBtn.blur();open();});
  function showPointer(){
    const p=pointer?toWorld(pointer):{x:frame.cx,z:frame.cz};
    const dep=layers.depths?chartDepthAt(session,p,extra):null;
    put('pointer',(pointer?t('カーソル','Cursor'):t('図心','Centre'))+'  '+positionText(p)+(dep!=null?'  ≈ '+fixed(dep,1,' m'):''));
  }
  function overlays(){
    const {x,y,colors:c}=frame;
    const info=$('.ncLeg');
    info.hidden=!center;
    if(center)info.textContent=t('閲覧中  ·  計器は自船の値','Browsing · own ship data');
    const notice=document.getElementById('notice'),warn=$('.ncWarn');
    const text=layers.alerts&&!notice.hidden?notice.innerText.trim():'';
    warn.hidden=!text;
    if(warn.textContent!==text)warn.textContent=text;
    let msg='';
    if(mark)msg=(isEnglish()?markName(mark,true):mark.name??mark.en)+(mark.type==='virtual'?'':'   ·   '+chartLight(mark,isEnglish()));
    if(measure){
      const a=measure[0],b=measure[1]??(pointer&&toWorld(pointer));
      msg=a?t('終点を指定','Set end'):t('計測する始点を指定','Set start');
      if(a){
        ctx.save();ctx.lineWidth=2;ctx.strokeStyle=c.danger;ctx.setLineDash([6,3]);
        if(b&&(measure.length===2||Math.hypot(x(b)-x(a),y(b)-y(a))>1)){
          const r=ruler(a,b);
          ctx.beginPath();ctx.moveTo(x(a),y(a));ctx.lineTo(x(b),y(b));ctx.stroke();
          msg=course(r.bearing)+(r.bearing==null?'':'T')+'   /   '+fixed(r.range/NM,3,' NM')+'   ·   '+fixed(r.range,0,' m');
        }
        ctx.setLineDash([]);
        for(const p of [a,b])if(p){
          ctx.beginPath();ctx.arc(x(p),y(p),5,0,2*Math.PI);ctx.stroke();
        }
        ctx.restore();
      }
    }
    const toast=$('.ncToast');
    toast.hidden=!msg;toast.textContent=msg;
  }
  function readouts(guide,draft){
    const {own:b,feed,level,contactAlert,current}=session,en=isEnglish(),c=frame.colors;
    const depth=chartDepthAt(session,b,extra);
    const estimated=extra?.source?.replace('_',' ')??(!session.west?.route?.chart||area==='tokyo'?'GEBCO 2026':'');
    const bayModel=!extra&&inBayGrid(chartPosition(b))&&estimated;
    put('source',loading?t('読込中','Loading'):bayModel?'GtTM 2020 · 2″':estimated?estimated+' · 15″':t('資料なし','No data'));
    put('clock',['clockJST','clockZone'].map(id=>document.getElementById(id)?.textContent).join(' '));
    put('pos',positionText(b));put('hdg',course(b.heading*180/Math.PI));put('cog',course(session.cog));
    put('sog',fixed(session.sog));put('stw',fixed(b.speed/KNOT));put('leg',course(guide?.current));
    put('xte',guide?offsetText(guide.offset,en):'—');
    put('rud',(Math.abs(b.actualRudder)<.05?'':b.actualRudder<0?t('左 ','P '):t('右 ','S '))+fixed(Math.abs(b.actualRudder),1,'°'));
    put('rpm',fixed(ambientState(session).rpm,0));put('draft',fixed(draft,1,' m'));
    put('depth',depth!=null?fixed(depth,1,' m'):t('欠測','No data'));
    put('order',t('舵 ','Helm ')+(b.helm>0?'+':'')+fixed(b.helm,0,'°')+'   /   '+fixed(indicated(b),1,' kt'));
    const msg=[];
    if(layers.current)msg.push(t('流向・流速 ','Current ')+(current?course(Math.atan2(current.vx,-current.vz)*180/Math.PI)+'  '+fixed(Math.hypot(current.vx,current.vz)/KNOT,2,' kt'):'—'));
    if(layers.tide)msg.push(t('推算潮位 ','Est. tide ')+fixed(level?.level,2,' m'));
    if(layers.ukc)msg.push(t('概算余裕（格子−喫水） ','Grid − draft ')+(depth==null?'—':fixed(depth-draft,1,' m')));
    if(layers.alerts){
      if(session.shallowWarning)msg.push(t('⚠ 浅水注意','⚠ Shallow water'));
      if(contactAlert)msg.push(t('⚠ 他船接近','⚠ Traffic alert'));
    }
    const target=layers.traffic?bridgeContact(session,hits.map(h=>h.ship)):null;
    if(target?.ship.gear)msg.push(target.ship.gear.kind==='drift'?
      t('模擬流刺し網 · 南北600m（推定）','Drift net · 600 m N–S (est.)'):
      t('模擬込網 · 幅200m（推定）','Set net · 200 m wide (est.)'));
    $('.ncExtra').textContent=msg.join('\n');
    $('.ncTarget').hidden=!layers.traffic;
    button('deselect').hidden=!target?.selected;
    put('target',target?(target.selected?t('選択  ','Pinned  '):t('自動  ','Auto  '))+
      (shipLabel(target.ship.name,target.ship.id)||t('他船','Target')):t('表示範囲内に他船なし','No targets in view'));
    put('brg',target?contactBearing(b,target.ship,en).truth:'—');
    put('range',target?fixed(target.range/NM,2,' NM'):'—');
    const p=target?.prediction;
    put('cpa',p&&p.distance!=null?fixed(p.distance/NM,2,' NM'):'—');put('tcpa',timeToCPA(p?.seconds));
    put('feed',feed?.real?t('AIS 初期配置','AIS initial positions'):feed?.failed?t('AIS取得失敗・架空交通','AIS failed · simulated'):t('模擬交通','Simulated traffic'));
    const attribution=frame.w<640?'© OSM · ODbL':'© OpenStreetMap contributors · ODbL';
    if($('.ncFoot a').textContent!==attribution)$('.ncFoot a').textContent=attribution;
    put('credit',area==='syowa'&&layers.names?t('島名概略 · SCAR / AADC','Labels approx. · SCAR / AADC'):
      layers.bottom&&details?.bottomSource?t('底質  九都県市 R5','Sediment 2023'):'');
    const paused=api.paused(),rate=(paused?'▶  ':'Ⅱ  ')+api.rate()+'×';
    const pausedNote=$('.ncPaused');
    if(pausedNote.hidden===paused)pausedNote.hidden=!paused;
    if(button('pause').textContent!==rate)button('pause').textContent=rate;
    button('pause').title=paused?t('再開','Resume'):t('一時停止','Pause');
    button('pause').setAttribute('aria-label',button('pause').title);
    const legend=$('.ncLegend'),mid=frame.contour??10,third=[30,50,100,200].find(d=>d>mid);
    legend.hidden=!layers.depths;
    if(legend.dataset.key!==theme+'/'+mid){
      legend.dataset.key=theme+'/'+mid;
      legend.innerHTML=[[c.land,t('陸地','Land')],[c.dry,t('干出','Dry')],[c.shoal,'≤ '+(mid<=5?2.5:5)],[c.shallow,'≤ '+mid],[c.medium,'≤ '+third],[c.deep,'> '+third+' m'],[c.unknown,t('欠測','No data')]]
        .map(([col,str])=>'<span><i style="background:'+col+'"></i>'+str+'</span>').join('');
    }
    showPointer();
  }
  function draw(now){
    if(!active)return;
    try{paint(now);}catch(error){fault(error);}
  }
  function paint(now){
    if(ctx.isContextLost?.())throw Error('Chart context lost');
    if(session!==getSim()||area!==chartArea(session))start();
    if(!dirty&&now-last<(api.paused()?400:32))return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    // Cap backing store size independently of CSS layout, also on Retina tablets.
    const d=Math.min(economy?1:2,devicePixelRatio||1,Math.sqrt(4000000/(w*h)));
    dirty=false;last=now;
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      if(canvas.width>Math.round(w*d))canvas.width=1;
      else if(canvas.height>Math.round(h*d))canvas.height=1;
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    }
    ctx.setTransform(d,0,0,d,0,0);
    const {own:b,west}=session;
    const target=layers.traffic?bridgeContact(session,[]):null;
    const geo=west?.geography??api.coast;
    if(center){
      const [l,t,r,w]=geo.bounds;
      center.x=Math.max(l,Math.min(r,center.x));center.z=Math.max(t,Math.min(w,center.z));
    }
    const m=h/(span*NM),cx=center?.x??b.x,cz=center?.z??b.z;
    const draft=session.draft??b.spec.draft,auto=autoContour(draft);
    const contour=Number($('#ncContour').value)||auto;
    const opt=$('#ncContour').options[0],txt=t('自動 ','Auto ')+(auto?auto+' m':'—');
    if(opt.textContent!==txt)opt.textContent=txt;
    const palette=['day','dusk','night'][theme];
    root.dataset.palette=palette;
    for(let i=0;i<3;i++){
      pressed('theme'+i,theme===i);pressed('vector'+i,minutes===[3,6,12][i]);
    }
    pressed('follow',!center);pressed('measure',!!measure);
    frame={w,h,m,cx,cz,x:p=>(p.x-cx)*m+w/2,y:p=>(p.z-cz)*m+h/2,colors:palettes[palette],en:isEnglish(),layers,
      geo,local:west?.route?.chart?.toLocal??project,occupied:[],contour,
      depths:layers.depths,numbers:layers.numbers,extra,details,minutes,traffic:layers.traffic,trails:layers.trails,
      full:true,mini:false,selected:target?.selected?target.ship:null};
    islandHits=[];
    if(!measure)frame.paintIslands=reserve=>{
      islandHits=chartIslands(ctx,session,frame,reserve,queryIslands,islandLevel(),islandTitle);
    };
    const result=drawNavigation(ctx,session,frame);
    session.fisheryChart?.(ctx,frame);
    hits=result.hits;markHits=result.markHits;
    drawNotices(ctx,session,frame,root.querySelector('.ncBulletins'),isEnglish(),layers.alerts,focusNotices);
    overlays();readouts(result.guide,draft);
  }
  return {get active(){return active;},toggle:()=>active?close():open(),notices:()=>{open();if(!active)return;layers.alerts=true;setLayers();draw(performance.now());if(active)root.querySelector('.ncBulletins').open=true;},close,escape,draw};
}
