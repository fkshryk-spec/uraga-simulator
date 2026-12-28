import {anchorages as anch} from '#area-data';
import {unproject,positionText} from './coordinates.js';
import {anchoringPlan,canCheckAnchor,dropAnchor,weighAnchor,MAX_DEPTH,SHOT,ANCHOR_CLEARANCE} from './anchor.js';
import {bisanAnchorages} from './bisan-ports.js';
import {inBisanArea} from './bisan-geometry.js';
import {formatDistance} from './distance.js';

const deg=n=>String((Math.round(n)%360+360)%360).padStart(3,'0')+'°';
const m=n=>Number.isFinite(n)?n.toFixed(1)+' m':'—';
const kN=n=>Number.isFinite(n)?(n/1e3).toFixed(n<10000?1:0)+' kN':'—';
const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4" r="2.4"/><path d="M12 6.5V22M7 10H17M2.5 14Q3 21 12 22Q21 21 21.5 14M2.5 14L6 16M21.5 14L18 16"/></svg>';

// The supplied points include polygon averages. Display bearings to reference
// positions only, and never use proximity to a point to grant permission.
function closest(point){
  const {lon,lat}=unproject(point),r=Math.PI/180,a=lat*r;
  let best;
  const local=inBisanArea(point)?bisanAnchorages.map(a=>({...a,nameEn:a.en,
    description:'推定の演習錨地・半径'+a.radius+'m。振れ回り圏を確認してください。',
    descriptionEn:'Estimated practice anchorage · radius '+a.radius+' m. Check swing clearance.'})):anch;
  for(const ref of local){
    const b=ref.lat*r,d=(ref.lon-lon)*r;
    const y=Math.sin(d)*Math.cos(b),x=Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d);
    const dist=6371000*Math.atan2(Math.hypot(x,y),Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(d));
    if(!best||dist<best.dist)best={ref,dist,brg:Math.atan2(y,x)/r};
  }
  return best;
}

const reasons={
  locked:['自由操船で利用できます','Available in free sailing'],
  lane:['航路内、または振れ回り圏が航路と重なります','In a traffic lane or swing circle overlaps a lane'],
  farm:['養殖施設に近すぎます','Too close to a marine farm'],
  unknown:['水深を確認できません','Depth unavailable'],
  deep:['水深が'+MAX_DEPTH+' m以上です','Depth is at least '+MAX_DEPTH+' m'],
  shallow:['船底余裕がありません','No under-keel clearance'],
  tug:['タグを離してから投錨してください','Dismiss tugs before anchoring'],
  stop:['機関停止、対地1 kt以下、対水1.5 kt以下で投錨できます','Stop engines and reduce SOG to 1 kt or less and STW to 1.5 kt or less'],
  short:['錨鎖が海底に届きません。節数を増やしてください','Too little chain to reach the bottom. Increase the number of shots.'],
  get traffic(){
    const limit=formatDistance(ANCHOR_CLEARANCE);
    return [`振れ回り圏と他船の間に${limit}を超える余裕が必要です`,`Allow more than ${limit} between the swing circle and other vessels`];
  },
  shore:['振れ回り圏が陸地または海域の境界と重なります','The swing circle crosses land or the edge of the model']
};
const phases={
  lower:['投錨中','Lowering'],pay:['着底・繰出中','Paying out'],ride:['錨泊・振れ回り','Riding at anchor'],
  up:['揚錨中','Heaving in'],aweigh:['離底・巻上中','Aweigh'],drag:['走錨','Dragging']
};

// Keep the Japanese source text available when a new entry has no translation.
const keihinNotes={
  Y1:'Small and medium vessels, excluding tankers carrying dangerous goods. Watch for congestion.',
  Y2:'Small and medium vessels, excluding tankers carrying dangerous goods. Check northbound Nakanose routing obligations.',
  YL1:'Large vessels. VLCCs and similar ships have priority. Used with YL3. Radius 575 m.',
  YL4:'Large vessels except VLCCs and similar ships.',
  YL5:'Large vessels except VLCCs and similar ships.',
  KL:'Large vessels except VLCCs and similar ships.',
  N1:'General cargo vessels without dangerous goods.',
  N4:'Offshore cargo handling. Radius 450 m.'
};
function englishReference(ref){
  if(ref.descriptionEn)return ref.descriptionEn;
  const code=ref.name.split(' ').at(-1),radius=ref.description.match(/半径(\d+)m/)?.[1];
  const note=radius?' Centre of published circle.':' Approximate area centre. Not a drop point.';
  if(ref.name.startsWith('京浜港 ')&&keihinNotes[code])
    return keihinNotes[code]+' Harbour master assignment generally required from 500 GT.'+note;
  if(ref.name.startsWith('徳山下松港 ')){
    if(radius)return 'Assignment required. Check vessel type, DWT, draught and length restrictions. Radius '+radius+' m.'+note;
    if(['晴海西','那智南'].includes(code))return 'Below 5,000 DWT with no dangerous goods. No assignment required.'+note;
  }
  return ref.description;
}

export function anchorPanel(getSim,tr,refresh){
  const el=id=>document.getElementById(id);
  const panel=document.createElement('div');
  panel.id='anchorTools';panel.hidden=true;
  panel.innerHTML=`<button id="anchorOpen" aria-haspopup="dialog">${icon}<span></span></button>
    <div id="anchorGauges" hidden><div><strong id="anchorPhase" role="status"></strong><button id="anchorWeigh"></button></div>
    <div id="chainBar"><i></i></div><div id="anchorPaid"></div><div id="anchorForce"></div>
    <div id="anchorDrag"></div></div>`;
  el('voyageTools').after(panel);
  const css=document.createElement('style');
  css.textContent=`
    #anchorTools{padding:4px 9px;font:700 12px/1.42 var(--type);font-variant-numeric:tabular-nums}
    #anchorTools button,#anchorDialog button,#anchorDialog select{border:1px solid #80d4e244;border-radius:6px;background:#204657;color:#f1fafc;cursor:pointer}
    #anchorTools button{min-height:25px;padding:2px 8px}
    #anchorTools #anchorOpen{width:100%;color:#89f4df;background:#123e46}
    #anchorTools svg,#anchorDialog svg{height:16px;width:16px}
    #anchorGauges>div:first-child,#anchorDialog .anRow{display:flex;justify-content:space-between;align-items:center;gap:8px}
    #anchorGauges>div:first-child{padding:4px 0 2px}
    #anchorPhase{color:var(--sea);font-size:1.12em}
    #anchorForce,#anchorPaid,#anchorDrag{white-space:pre-line}
    #anchorDrag,#anchorGauges.drag #anchorPhase{color:#ffae7c}
    #chainBar{background:#356072;border-radius:4px;overflow:hidden;margin:3px 0 4px}
    #chainBar i{height:4px;display:block;background:var(--sea);width:0}
    #anchorGauges.drag #chainBar i{background:#ffae7c}
    #anchorDialog{width:min(94vw,582px);max-height:94dvh;overflow:auto;padding:21px 24px;font:700 14px/1.48 var(--type);font-variant-numeric:tabular-nums;color:#f1fcff;background:linear-gradient(140deg,#13394a,#081e30 65%)}
    #anchorDialog h2{font-size:24px;letter-spacing:.05em;display:flex;align-items:center;gap:9px}
    #anchorDialog h2 svg{width:23px;height:23px;color:var(--sea)}
    #anchorDialog button,#anchorDialog select{min-height:34px;padding:4px 11px;font:700 14px var(--type)}
    #anchorDialog button:not(:disabled):hover,#anchorTools button:not(:disabled):hover{background:#306175}
    #anchorDialog select{display:block;width:100%;margin-top:4px;padding-inline:6px}
    #anchorDialog input{width:100%;margin:5px 0;accent-color:#71e5ce;cursor:pointer}
    #anchorDialog small,#anchorDialog .anNote{font-size:12px;color:#bfdee5;line-height:1.5;display:block}
    #anchorDialog .anSection{border-top:1px solid #b8eef72e;margin-top:12px;padding-top:11px}
    #anchorDialog .anGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 18px}
    #anchorDialog .anGrid label{min-width:0}
    #anchorDialog .anStats{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:8px}
    #anchorDialog .anStats b{font-size:20px;line-height:1.2}
    #anchorDialog #anRef,#anchorDialog #anWindValue,#anchorDialog #anDirValue{color:#88eddb}
    #anchorDialog #anOther{overflow-wrap:anywhere}
    #anchorDialog #anReady{padding:9px 11px;background:#75efca16;border-left:3px solid var(--sea);color:var(--sea);margin-top:11px}
    #anchorDialog #anReady.blocked{background:#eeb56713;color:#ffda91;border-color:#ffc56c}
    #anchorDialog #anSubmit{background:var(--sea);color:#042b38;min-height:41px;min-width:138px;font-size:16px;font-weight:800}
    #anchorDialog #anSubmit:not(:disabled):hover{background:#c7fff5}
    #anchorDialog button:disabled{cursor:default}
    #anchorDialog .anActions{margin-top:13px}
    #anchorDialog .anWide{grid-column:1/-1}
    @media(max-width:680px),(max-height:710px){
      #anchorTools{padding:2px 5px;font-size:10px}
      #anchorTools button{min-height:22px;padding:2px 5px}
      #anchorDialog{font-size:13px;padding:14px}
      #anchorDialog h2{font-size:19px}
      #anchorDialog .anStats b{font-size:17px}
      #anchorDialog .anGrid{gap:6px 11px}
      #anchorDialog .anSection{padding-top:7px;margin-top:8px}
      #anchorDialog button,#anchorDialog select{font-size:12px;padding-inline:7px}
      #anchorDialog small,#anchorDialog .anNote{font-size:11px}
      #anchorDialog #anSubmit{min-width:106px;font-size:14px}
    }`;
  document.head.append(css);
  const dialog=document.createElement('dialog');
  dialog.id='anchorDialog';dialog.className='panel';dialog.setAttribute('aria-labelledby','anchorTitle');
  document.body.append(dialog);
  const open=el('anchorOpen'),weigh=el('anchorWeigh'),gauges=el('anchorGauges');
  const put=(id,value)=>{const e=el(id);if(e.textContent!==value)e.textContent=value;};
  let current,editing=null;
  function show(){
    const sim=getSim();
    if(!canCheckAnchor(sim)||sim.ended||dialog.open)return;
    const a=sim.anchor,check=anchoringPlan(sim,a??{}),g=check.g;
    editing=sim;
    const w=sim.feed?.weather,known=Number.isFinite(w?.wind)&&Number.isFinite(w?.from);
    let override=!!a?.override;
    const ref=closest(check.point);
    const option=(id,ja,en)=>'<option value="'+id+'">'+tr(ja,en)+'</option>';
    dialog.innerHTML=`<div class="anRow"><h2 id="anchorTitle">${icon}${a?tr('錨泊の状況','Anchor watch'):tr('錨地を調べる','Check anchorage')}</h2>
      <button id="anClose" autofocus>${tr('閉じる','Close')}</button></div>
      <small>${tr('船首','Bow')}　${positionText(check.point)}</small>
      <div class="anSection anStats">
        <div><small>${tr('概算水深','Est. depth')}</small><b>${m(a?.depth??check.depth)}</b></div>
        <div><small>${tr('振れ回り半径','Swing radius')}</small><b id="anRadius"></b></div>
        <div><small>${tr('最寄り他船','Nearest vessel')}</small><b>${formatDistance(Math.max(0,check.nearest))}</b></div>
      </div>
      <small id="anOther"></small>
      <div id="anReady" role="status"></div>
      <div class="anSection" id="anReference"><small>${tr('収録錨地の最寄り概位・船首からの真方位','Nearest listed reference · true bearing from bow')}</small>
        <div id="anRef"></div><div class="anNote" id="anDescription"></div></div>
      <div class="anGrid anSection">
        <label>${tr('想定底質','Assumed seabed')}<select id="anSoil">${option('sand','砂','Sand')}${option('mud','泥','Mud')}${option('rock','岩','Rock')}</select></label>
        <label>${tr('錨型','Anchor type')}<select id="anType">${option('stock','普通型・ストックレス','Stockless')}${option('ac14','高把駐力・AC-14','AC-14')}</select></label>
        <label>${tr('錨鎖の節数','Chain to pay out')}<select id="anShots">${Array.from({length:g.max},(_,i)=>option(i+1,(i+1)+'節  ·  '+m((i+1)*SHOT),(i+1)+' × '+SHOT+' m')).join('')}</select></label>
        <div><small id="anMass"></small><small id="anStandard"></small><small id="anBed"></small></div>
      </div>
      <div class="anSection anGrid">
        <label>${tr('風速','Wind')}　<b id="anWindValue"></b><input id="anWind" type="range" min="0" max="35" step=".5"></label>
        <label>${tr('風向（吹いてくる方位）','Wind from')}　<b id="anDirValue"></b><input id="anDir" type="range" min="0" max="359" step="1"></label>
        <div class="anRow anWide"><small id="anOrigin"></small><button id="anRestore">${known?tr('開始時の風に戻す','Restore start wind'):tr('初期風に戻す','Restore default')}</button></div>
      </div>
      <div class="anRow anActions"><small>${tr('演習上の判定です。港長の指定・安全を保証しません。実航海には使用不可。','Simulation only. No clearance or safety assurance. Not for navigation.')}</small>
      <button id="anSubmit">${a?tr('風を適用','Apply wind'):tr('投錨する','Drop anchor')}</button></div>`;
    if(ref){
      const {name,description,nameEn}=ref.ref;
      const english=nameEn??name.replace('京浜港 ','Keihin ').replace('徳山下松港 ','Tokuyama-Kudamatsu ');
      put('anRef',tr(name,english)+'　'+deg(ref.brg)+' · '+formatDistance(ref.dist));
      put('anDescription',tr(description,englishReference(ref.ref)));
    }else el('anReference').hidden=true;
    put('anOther',check.other??'');
    const soil=el('anSoil'),type=el('anType'),shots=el('anShots'),wind=el('anWind'),dir=el('anDir'),apply=el('anSubmit');
    soil.value=a?.soil??'sand';type.value=a?.type??'stock';shots.value=String(a?.shots??check.shots);
    for(const s of [soil,type,shots])s.disabled=!!a;
    function assess(){
      const p=a??anchoringPlan(sim,{shots:+shots.value});
      const kg=a?.kg??g.kg*(type.value==='ac14'?.75:1);
      put('anMass',tr('錨 ','Anchor ')+kg.toLocaleString('en-US')+' kg · Ø'+g.mm+' mm');
      put('anRadius',formatDistance(p.radius));
      put('anStandard',p.standard?tr('節数の目安 ','Estimate ')+p.standard+tr('節  ／  最大',' shots · max ')+g.max+tr('節',''):'');
      put('anBed',a?tr('海底の錨鎖 ','On bed ')+m(a.bed):tr('錨鎖長 ','Chain ')+m(p.length));
      const issue=reasons[p.block];
      put('anReady',a?tr(...phases[a.drag?'drag':a.phase])+'　'+tr('鎖張力 ','Tension ')+kN(a.tension)+' · '+tr('把駐力 ','Holding ')+kN(a.holding):
        p.block?tr('投錨不可　','Blocked · ')+(issue?tr(...issue):tr('条件を確認してください','Check conditions')):tr('演習で投錨できます','Exercise conditions met'));
      el('anReady').classList.toggle('blocked',a?!!a.drag:!!p.block);
      apply.disabled=!a&&!!p.block;
    }
    function showWind(){
      put('anWindValue',(override?+wind.value:w?.wind??5).toFixed(1)+' m/s');
      put('anDirValue',deg(override?+dir.value:w?.from??0));
      put('anOrigin',override?tr('演習用の風','Exercise override'):known?tr('開始時の気象データ','Weather at start'):tr('未取得・仮定値','No reading · assumed'));
      el('anRestore').disabled=!override;
    }
    function restore(){
      wind.value=w?.wind??5;dir.value=(w?.from??0)%360;override=false;showWind();
    }
    if(override){wind.value=a.wind;dir.value=a.from;showWind();}else restore();
    wind.oninput=dir.oninput=()=>{override=true;showWind();};
    el('anRestore').onclick=restore;
    shots.onchange=type.onchange=assess;assess();
    el('anClose').onclick=()=>dialog.close();
    apply.onclick=()=>{
      if(sim!==getSim()||sim.ended||sim.anchor!==a){dialog.close();return;}
      const climate=override?{wind:+wind.value,from:+dir.value}:{};
      if(a)Object.assign(a,{wind:w?.wind??5,from:w?.from??0,override},climate);
      else if(!dropAnchor(sim,{type:type.value,soil:soil.value,shots:+shots.value,...climate})){assess();return;}
      dialog.close();update();refresh();
    };
    dialog.showModal();dialog.scrollTop=0;
  }
  open.onclick=show;
  weigh.onclick=()=>{if(weighAnchor(getSim())){update();refresh();}};
  function update(){
    const sim=getSim(),a=sim?.anchor;
    if(dialog.open&&(editing!==sim||sim?.ended||!canCheckAnchor(sim)))dialog.close();
    const hidden=!canCheckAnchor(sim)||!!sim.ended;
    if(panel.hidden!==hidden)panel.hidden=hidden;
    if(hidden)return;
    const language=tr('ja','en');
    if(current?.active!==!!a||current?.language!==language){
      current={active:!!a,language};
      open.querySelector('span').textContent=a?tr('錨泊状況・風の設定','Anchor watch · Wind'):tr('投錨・錨地を調べる','Anchor · Check site');
      weigh.textContent=tr('揚錨','Weigh');
      gauges.hidden=!a;
    }
    if(!a)return;
    const lifting=a.phase==='up'||a.phase==='aweigh';
    weigh.disabled=lifting;
    gauges.classList.toggle('drag',a.drag);
    put('anchorPhase',tr(...phases[a.drag&&!lifting?'drag':a.phase]));
    put('anchorPaid',tr('錨鎖 ','Chain ')+m(a.paid)+' / '+m(a.length));
    put('anchorForce',tr('張力 ','Tension ')+kN(a.tension)+' · '+tr('把駐力 ','Hold ')+kN(a.holding));
    put('anchorDrag',a.drag||a.dragged>.05?tr('錨の移動 ','Anchor offset ')+formatDistance(a.dragged):'');
    const progress=Math.round(100*a.paid/a.length)+'%';
    const fill=el('chainBar').firstChild;
    if(fill.style.width!==progress)fill.style.width=progress;
  }
  return {update,dialog};
}
