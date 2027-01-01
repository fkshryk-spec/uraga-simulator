import {deg,eligible,entrySpeed,nextOrder,norm,startRecovery,finishRecovery} from './rescue.js';
import {soundHorn} from './whistle.js';
import {KNOT} from './units.js';

const css=`
body.drillActive :is(#training,#oceanData,#edgeWarning,#speedLimit,#airPick,#notice){display:none!important}
body.drillActive #chart{visibility:hidden!important;pointer-events:none}
#rescueTrack{position:fixed;left:18px;bottom:16px;z-index:6;pointer-events:none;background:#041d2bcc;border:1px solid #457687;border-radius:12px;width:min(204px,17vw);height:min(204px,17vw)}
@media(max-width:860px),(max-height:500px){#rescueTrack{display:none}}
#rescueApp,#rescueStatus{color:#f5fbfc;background:#092332f5;font:550 15px/1.55 var(--type);font-variant-numeric:tabular-nums;border:1px solid #447383;border-radius:16px}
#rescueApp{width:min(800px,94vw);max-height:92dvh;box-sizing:border-box;padding:clamp(14px,3vw,28px);margin:auto;overflow:auto}
#rescueApp::backdrop{background:#021825bd}
#rescueApp h2{font-size:clamp(20px,4vw,27px);line-height:1.2;margin:0 0 8px}
#rescueApp p{margin:10px 0}
#rescueApp small,#rescueStatus small{color:#bdd6de;font-size:.89em}
#rescueApp :is(button,select),#rescueStatus button{appearance:auto;color:#e9fafc;font:inherit;line-height:1.3;background:#173b4c;border:1px solid #456778;border-radius:8px;padding:9px;min-height:38px;cursor:pointer}
#rescueApp :is(button,select):focus-visible,#rescueStatus button:focus-visible{outline:2px solid #fed275}
#rescueApp select{width:100%;min-width:0;margin:3px 0 0}
#rescueApp #recoverStart,#rescueStatus #drillWhistle{color:#082d3a;background:#80ecce;font-weight:750}
#rescueApp .recoveryLayout,#rescueApp .recoveryMethods{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:13px 0}
#rescueApp .recoveryMethods{grid-template-columns:repeat(3,1fr)}
#rescueApp .recoveryMethods>div{background:#102f40;border-radius:10px;padding:10px}
#rescueApp .recoveryMethods b{display:block}#rescueApp .recoveryMethods svg{display:block;width:100%;height:79px}
#rescueApp .recoveryLayout>label{display:block;min-width:0}
#rescueApp b,#rescueStatus b,#departureAtlas #rescueOpen{color:#94f6df}
#rescueApp .actions,#rescueStatus .actions{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-top:9px}
#rescueStatus{position:fixed;left:22px;top:84px;width:min(465px,43vw);z-index:14;pointer-events:none;display:grid;padding:11px 15px;gap:4px;box-sizing:border-box;background:#061e30e6}
#rescueStatus[hidden],#rescueApp:not([open]),#rescueStatus button[hidden],body.drillActive #hornBox{display:none!important}
#rescueStatus .actions{margin-top:2px}
#rescueStatus button{font-size:13px;pointer-events:auto;padding:6px 9px;min-height:32px}
#rescueStatus button:disabled{opacity:.77}
#rescueApp canvas{width:100%;height:auto;background:#061c28;border-radius:11px}
#rescueStatus strong{font-size:16px;color:#ffe098}
#rescueStatus strong[data-caution=true]{color:#ffac8e}
@media(max-width:840px){#rescueStatus{left:3vw;width:94vw;top:86px;font-size:12px;padding:8px;gap:2px}#rescueStatus strong{font-size:13px}
#rescueStatus button{font-size:12px}#departureAtlas #atlasTools{flex-wrap:wrap;gap:5px}}
@media(max-width:560px){#rescueApp .recoveryMethods{grid-template-columns:1fr}#rescueApp .recoveryMethods>div{display:grid;grid-template-columns:70px 1fr;column-gap:9px}#rescueApp .recoveryMethods svg{grid-row:1/3;height:64px}#rescueApp{font-size:14px}}
@media(max-height:540px){#rescueStatus{top:50px;font-size:11px;gap:1px;padding:4px 8px}#rescueStatus strong{font-size:12px}#rescueStatus small{display:none}}
`;
const $=id=>document.getElementById(id);
const fix=(n,u='')=>Number.isFinite(n)?n.toFixed(1)+u:'—';
function diagram(name,body,path){
  return '<div><svg viewBox="0 0 112 86" aria-hidden="true"><path d="M38 82V4" stroke="#6e8998" stroke-dasharray="3 4"/><circle cx="38" cy="66" r="4" fill="#ffb453"/><path d="'+path+'" fill="none" stroke="#76eed8" stroke-width="3" stroke-linecap="round"/></svg><b>'+name+'</b><small>'+body+'</small></div>';
}
function plot(r,canvas,en){
  const ctx=canvas.getContext('2d'),points=[...r.track,r.mark,r.dummy].filter(Boolean);
  if(!points.length)return;
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z);
  const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z;
  const s=Math.min(1260/Math.max(.01,w),380/Math.max(.01,h));
  const X=p=>700+s*(p.x-x-w/2),Y=p=>231+s*(p.z-z-h/2);
  ctx.strokeStyle='#1f3e50';ctx.lineWidth=1;
  for(let i=0;i<1400;i+=70){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,470);ctx.moveTo(0,i);ctx.lineTo(1400,i);ctx.stroke();}
  ctx.beginPath();ctx.strokeStyle='#73eed7';ctx.lineWidth=5;
  for(const p of r.track)ctx.lineTo(X(p),Y(p));ctx.stroke();
  ctx.font='600 25px sans-serif';
  function mark(p,c,t){
    if(!p)return;
    ctx.beginPath();ctx.fillStyle=c;ctx.arc(X(p),Y(p),9,0,2*Math.PI);ctx.fill();
    if(t)ctx.fillText(t,Math.max(8,Math.min(1160,X(p)+15)),Math.max(30,Y(p)-13));
  }
  mark(r.mark,'#ffba47',en?'Release':'投下点');mark(r.dummy,'#fff','');
  mark(r.events.fast,'#f08455',en?'Fast':'過速');mark(r.events.close,'#ff6971',en?'Too close':'過接近');
  mark(r.events.screw,'#eb988d',en?'Propeller':'プロペラ');mark(r.events.stop,'#aeeb64',en?'Stopped':'停止');mark(r.track.at(-1),'#92ebff','');
  ctx.fillStyle='#b8dce9';ctx.fillText('N ↑',26,42);
}
export function rescueUI({ships,getSim,english,home,start,horn,prepare}){
  const tr=(a,b)=>english()?b:a;
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  const open=document.createElement('button');open.id='rescueOpen';open.type='button';
  document.querySelector('#atlasSpecial .atlasOptions').append(open);
  const dialog=document.createElement('dialog');dialog.id='rescueApp';
  const status=document.createElement('section');status.id='rescueStatus';status.hidden=true;
  const mini=document.createElement('canvas');mini.id='rescueTrack';mini.hidden=true;mini.width=mini.height=408;
  document.body.append(dialog,status,mini);
  const title=()=>tr('溺者救助','Man Overboard Recovery');
  const label=()=>open.textContent=title();
  label();window.addEventListener('uraga-language',label);
  const place=p=>p.model==='escort'?tr('野島埼南方沖','South of Nojima-saki'):tr('相模湾・城ヶ島西方沖','Sagami Bay, west of Jogashima');
  const side=s=>s===1?tr('右舷','starboard'):tr('左舷','port');
  const select=(id,name,options)=>'<label>'+name+'<select id="'+id+'">'+Object.entries(options).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>';
  const name=k=>{
    const opt=[...$('westShip').options].find(o=>o.value===k);
    return tr(ships[k].name,opt?.dataset.en||ships[k].length+' m '+(ships[k].model==='escort'?'escort':ships[k].model));
  };
  open.onclick=()=>{
    const choices=Object.fromEntries(Object.keys(ships).filter(eligible).map(k=>[k,name(k)]));
    dialog.innerHTML='<h2>'+title()+'</h2><b id="exercisePlace"></b><br><small>'+tr('救助人形を使う安全な模擬海域。他船交通なし・実航海不可。','Isolated exercise area · no traffic · training dummy only · not for navigation.')+'</small>'+
     '<div class="recoveryLayout">'+select('exerciseHull',tr('船型','Vessel'),choices)+select('exerciseSide',tr('人形の投下側','Release side'),{1:tr('右舷','Starboard'),'-1':tr('左舷','Port')})+
     select('exerciseLight',tr('時刻','Time'),{day:tr('昼間','Day'),night:tr('夜間','Night')})+select('exerciseTurn',tr('旋回の案内','Turn cues'),{A:tr('アンダーソン','Anderson'),W:tr('ウィリアムソン','Williamson'),S:tr('シャルノー（発見遅れ）','Scharnow (delayed report)')})+'</div>'+
     '<p>'+tr('落水側を声に出し、見張りを付けます。発光ブイ付き救命浮環と海上位置標識は自動投下。すぐに発見した場合は落水側へ舵を切り船尾を離し、機関を中立に。船が離れたら旋回に必要な推力を戻します。','Call out the side and post a lookout. A lighted ring and a position marker release automatically. For immediate discovery, turn towards the release to swing the stern clear. Order stop, then restore steerage once clear.')+'</p>'+
     '<div class="recoveryMethods">'+diagram(tr('アンダーソン','Anderson'),tr('視認中に一旋回。約250°で舵中央が目安。船首から約15°で停止を図る例も。','In sight. Single turn, amidships near 250°. Some ships check way at 15° off the bow.'),'M38 79V47C38 -5 104 2 96 48Q91 71 52 66')+
     diagram(tr('ウィリアムソン','Williamson'),tr('夜間など。約60°で反対舵、反方位20°手前で中央。','Poor visibility. Reverse at 60°, amidships 20° before reciprocal.'),'M38 79V67Q39 50 63 46C116 36 38 -31 38 42V61')+
     diagram(tr('シャルノー','Scharnow'),tr('発見が遅れた例。約240°で反対舵、反方位20°手前で中央。','Delayed report. Reverse near 240°, amidships 20° before reciprocal.'),'M38 79V33C38 2 99 2 89 34Q82 51 55 43Q38 39 38 61')+'</div>'+
     '<small>'+tr('図は模式図。船別の目安を航行中に表示。旋回中は速力が落ち、船首と進行方向がずれます。帆船の8の字とは異なります。船を風上に置き、風下へ寄せます。中央のはしごから2〜5 m、前後相対速力0.5 kt未満・機関中立を5秒。','Sketches only. Ship-specific cues follow. Speed falls in a turn and heading differs from track. A sailing figure eight is separate. Drift in from upwind. Hold 2–5 m off the midships ladder, under 0.5 kt fore-and-aft with no thrust for 5 s.')+'</small>'+
     '<div class="actions"><button id="recoverStart">'+tr('救助を始める','Begin recovery')+'</button><button id="recoverBack">'+tr('戻る','Back')+'</button></div>';
    const hull=$('exerciseHull');hull.value='coastal499';
    hull.onchange=()=>{$('exercisePlace').textContent=place(ships[hull.value])+' · '+entrySpeed(ships[hull.value])+' kt'+(ships[hull.value].model==='escort'?tr('　旋回の約2/3で内側軸を弱める方法もあります。',' · Consider easing the inboard shaft two-thirds through the turn.'):'');};
    hull.onchange();
    $('exerciseLight').onchange=()=>$('exerciseTurn').value=$('exerciseLight').value==='night'?'W':'A';
    $('recoverBack').onclick=()=>dialog.close();
    $('recoverStart').onclick=()=>{
      prepare?.();
      const night=$('exerciseLight').value==='night',epoch=new Date();epoch.setUTCHours(night?12:3,0,0,0);
      const cfg={ship:hull.value,method:$('exerciseTurn').value,side:+$('exerciseSide').value,night,epoch:+epoch};
      dialog.close();$('launchDialog').close();document.body.classList.remove('launching','launchSetup');start(cfg);
    };
    dialog.showModal();
  };
  function result(sim){
    const r=sim.rescue;
    const verdict={contact:tr('接触・3 kt超　0点','Contact over 3 kt · 0'),screw:tr('プロペラ付近で終了','Propeller zone reached'),limit:tr('模擬海域の範囲を超えました','Exercise limit reached'),recovered:tr('救助完了・人形回収','Dummy recovered'),exit:tr('模擬救助終了','Recovery ended')};
    const closest=r.match==='S'?tr('シャルノー','Scharnow'):r.match==='W'?tr('ウィリアムソン','Williamson'):r.match==='A'?tr('アンダーソン','Anderson'):tr('旋回未完了','Incomplete');
    dialog.innerHTML='<h2>'+verdict[r.done]+'</h2><b>'+place(sim.own.spec)+' · '+name(r.cfg.ship)+'</b><p>'+tr('航跡の傾向','Track resembles')+' · '+closest+'　'+fix(sim.time-r.started,' s')+'</p><canvas id="recoveryPlot" width="1400" height="470"></canvas>'+
      '<p>'+tr('縦距','Advance')+' '+fix(r.advance,' m')+'　'+tr('横距','Transfer')+' '+fix(r.transfer,' m')+'　'+tr('旋回径','Tactical diameter')+' '+fix(r.diameter,' m')+'</p>'+
      '<p>'+tr('開始','Initial')+' '+fix(r.entry,' kt')+'　'+tr('旋回中最低','Turn minimum')+' '+fix(r.min,' kt')+'　'+tr('接近','Approach')+' '+fix(r.approach,' kt')+'　'+tr('減速開始から停止','Stopping displacement')+' '+fix(r.stop,' m')+'</p>'+
      '<small>'+tr('橙は過速、赤は過接近、緑は推力を止めた低速位置、白は人形。未到達値は — 。','Orange · too fast, red · too close, green · slow and neutral, white · dummy. Unreached values shown as —.')+
      (r.events.contact?tr('　接触あり',' · Contact recorded'):'')+'</small><div class="actions"><button id="retryRecovery">'+tr('再試行','Try again')+'</button><button id="quitRecovery">'+tr('出航画面','Home')+'</button></div>';
    plot(r,$('recoveryPlot'),english());
    $('retryRecovery').onclick=()=>{dialog.close();start(r.cfg);};
    $('quitRecovery').onclick=()=>{dialog.close();home();};
    dialog.showModal();
  }
  dialog.oncancel=e=>{if($('quitRecovery')&&getSim().rescue?.done){e.preventDefault();$('quitRecovery').click();}};
  status.innerHTML='<b id="rescueHead"></b><strong id="rescueCue"></strong><div id="rescueRead"></div><small id="rescueSea"></small><div class="actions"><button id="drillWhistle"></button><button id="drillScan"></button><button id="drillFold"></button><button id="drillFinish"></button></div>';
  let last,ending,job=0,progress=0,fold=false;
  const stop=()=>{if(job){clearTimeout(job);job=0;horn.cancel();}progress=0;};
  function blast(){
    const sim=getSim(),r=sim.rescue;
    if(!r||job||r.done||status.hidden)return;
    let i=0;
    function next(){
      if(sim!==getSim()||status.hidden||r.done){stop();return;}
      progress=++i;
      if(!$('ambienceOpen').classList.contains('silent')&&+$('ambienceVolume').value>0)soundHorn(sim.own,1,null,+$('ambienceVolume').value/100);
      job=setTimeout(i<6?next:stop,i<6?1450:1020);
    }
    next();
  }
  $('drillWhistle').onclick=blast;
  window.addEventListener('keydown',e=>{
    if(e.code!=='KeyB'||status.hidden||document.querySelector('dialog[open]'))return;
    e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)blast();
  },true);
  $('drillScan').onclick=()=>{const r=getSim().rescue;r.search=!r.search;};
  $('drillFold').onclick=()=>{fold=!fold;};
  $('drillFinish').onclick=()=>finishRecovery(getSim(),'exit');
  function frame(inactive){
    const sim=getSim(),r=sim.rescue;
    status.hidden=!!inactive||!r||!!r.done;
    document.body.classList.toggle('drillActive',!inactive&&!!r);
    if(inactive||!r||r!==last||r.done)stop();
    last=r;
    if(!inactive&&r?.done&&ending!==r){ending=r;result(sim);}
    mini.hidden=status.hidden||!r?.mark;
    if(!mini.hidden&&mini.clientWidth&&(!r.chartDrawn||r.age-r.chartDrawn>=.25)){
      r.chartDrawn=r.age;
      const ctx=mini.getContext('2d'),{mark:p}=r,span=35*2**Math.ceil(Math.log2(Math.max(35,Math.hypot(sim.own.x-p.x,sim.own.z-p.z),Math.hypot(r.dummy.x-p.x,r.dummy.z-p.z))/35));
      const x=q=>204+167*(q.x-p.x)/span,z=q=>204+167*(q.z-p.z)/span;
      ctx.clearRect(0,0,408,408);ctx.lineWidth=1;ctx.strokeStyle='#376070';ctx.beginPath();
      for(let i=0;i<408;i+=51){ctx.moveTo(i,0);ctx.lineTo(i,408);ctx.moveTo(0,i);ctx.lineTo(408,i);}
      ctx.stroke();ctx.strokeStyle='#9feef2';ctx.beginPath();ctx.lineWidth=3;
      for(const a of r.track)ctx.lineTo(x(a),z(a));ctx.stroke();
      for(const [q,c] of [[p,'#ff9d24'],[r.dummy,'#fff']]){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x(q),z(q),7,0,Math.PI*2);ctx.fill();}
      const b=sim.own;ctx.save();ctx.translate(x(b),z(b));ctx.rotate(b.heading);
      ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(8,10);ctx.lineTo(-8,10);ctx.fillStyle='#6ce7cb';ctx.fill();ctx.restore();
      ctx.fillStyle='#cceff0';ctx.font='600 23px sans-serif';ctx.fillText('N ↑',14,31);
      ctx.fillText(span+' m',287,31);ctx.fillText(tr('投下点','Release'),34,389);ctx.fillText(tr('人形','Dummy'),240,389);
      ctx.fillStyle='#ff9d24';ctx.fillRect(12,372,15,15);ctx.fillStyle='#fff';ctx.fillRect(216,372,15,15);
    }
    if(status.hidden)return;
    const b=sim.own,m=r.metrics,t=nextOrder(r),w=sim.feed.weather,c=sim.current;
    const feed=tr('模擬救助・他船なし','Exercise · no traffic');
    if($('aisStatus').textContent!==feed){
      $('aisStatus').textContent=feed;$('aisAge').textContent=tr('実AIS不使用','No AIS');
      $('aisDelay').textContent='';$('currentStatus').textContent=tr('模擬潮流 ','Model current ')+Math.round(c.direction)+'° '+fix(c.speed/KNOT,' kt');
      $('projectionNote').textContent=tr('模擬海域・実航海不可','Exercise only · not for navigation');
    }
    const heading=Math.round(norm(b.heading/deg))%360;
    const stopping=b.spec.length*(b.spec.stopRatio||7)*(Math.max(0,b.speed/KNOT)/b.spec.maxKnots)**2;
    const cmd=r.method==='S'?'Scharnow':r.method==='W'?'Williamson':'Anderson';
    const alarm=r.sign===1?tr('落水、右舷！','Man overboard, starboard side!'):tr('落水、左舷！','Man overboard, port side!');
    let cue=tr('人形投下に備えてください','Stand by for dummy release');
    if(m){
      const helm=t.opposite?tr('反対舵','opposite helm'):tr('舵中央','amidships');
      const aim=t.runIn?'':tr('あと','In ')+Math.ceil(t.left)+'° '+helm+' · '+Math.round(t.heading)%360+'°';
      cue=t.center?tr('舵中央。風上から接近し、船首に来たら中立','Midships. Approach from upwind. Neutral at the bow.'):
       tr('舵いっぱい ','Hard ')+side(t.second?-r.sign:r.sign)+' · '+aim;
      if(t.runIn)cue=tr('発見遅れを再現・直進　報告まで ','Delayed report exercise · straight for ')+Math.ceil(t.runIn)+' m';
      else if(r.age<6&&r.method!=='S')cue=alarm+tr('　浮環・位置を記録。落水側へ舵、中立',' Ring out · position marked · turn to release side, neutral');
      else if(r.method==='S'&&!r.order)cue=alarm+' '+cue;
      else if(m.nearScrew)cue=tr('危険　プロペラ接近。中立にしてやり直す','Propeller risk · neutral, break off and retry');
      else if(r.separated&&m.distance<Math.max(40,b.spec.length*.7)&&m.along<-.11*b.spec.length)cue=tr('船尾へ流れています。後進せず再接近','Abaft midships. Do not back down. Re-approach.');
      else if(r.separated&&m.distance<Math.max(25,b.spec.length*.6))cue=tr('中立。はしご横2〜5 m、前後差0.5 kt未満','Neutral · 2–5 m off ladder · fore/aft <0.5 kt')+' · '+fix(r.hold,' / 5 s');
      else if(r.returning&&m.distance<500&&m.speed>3)cue=tr('速すぎます。減速 ','Too fast · slow to ')+(m.distance<200?'2':'3')+' kt · '+aim;
      else if(r.returning&&m.speed>2&&m.along>0&&m.distance<stopping+b.spec.length*.5)cue=tr('今の速力では停止余裕不足。減速 ','Too fast to stop · slow down ')+aim;
      else if(r.method==='A'&&r.turn>=r.slow&&m.speed>2)cue=tr('減速を開始 · ','Slow down · ')+aim;
      else if(t.second||t.center)cue+=' · '+(m.distance<200?'2':m.distance<500?'3':'6–8')+' kt';
      if(r.returning&&m.distance>500&&m.speed>3&&m.along>0)cue+=tr(' · 減速まで約',' · slow in ~')+Math.round(Math.max(0,m.distance-Math.max(500,stopping+b.spec.length*.5)))+' m';
    }
    $('rescueHead').textContent=place(b.spec)+' · '+cmd+' · '+heading+'° '+tr('交通なし・推定','No traffic · estimated');
    $('rescueCue').textContent=cue;
    $('rescueCue').dataset.caution=!!(m&&(m.nearScrew||m.hit||m.distance<500&&m.speed>3&&r.returning));
    $('rescueRead').textContent=m?tr('人形 ','Dummy ')+fix(m.distance,' m')+' · '+tr('横 ','Off ')+fix(m.gap,' m')+' · '+(m.along>0?tr('前 ','Fwd '):tr('後 ','Aft '))+fix(Math.abs(m.along),' m')+' · '+tr('前後差 ','Rel ')+fix(m.rel,' kt'):tr('救助人形のみ　他船なし','Dummy drill · traffic suspended');
    $('rescueSea').textContent='STW '+fix(b.speed/KNOT)+' · SOG '+fix(sim.groundSpeed/KNOT)+' kt · '+tr('潮流 ','Set ')+Math.round(norm(Math.atan2(c.vx,-c.vz)/deg))+'° '+fix(Math.hypot(c.vx,c.vz)/KNOT,' kt')+' · '+tr('風 ','Wind ')+w.from+'° '+w.wind+' m/s';
    $('drillWhistle').textContent=tr('汽笛（短音6回）','Whistle (six short blasts)')+(progress?' '+progress+'/6':'');$('drillWhistle').disabled=!!job;
    $('drillScan').hidden=!r.cfg.night;$('drillScan').textContent=tr('探照灯','Searchlight')+(r.search?' ON':' OFF');
    $('drillFold').textContent=fold?tr('詳細','Details'):tr('縮小','Compact');
    $('drillFinish').textContent=tr('終了・講評','End & review');
    for(const id of ['rescueRead','rescueSea','rescueHead'])$(id).hidden=fold;
  }
  return {frame,begin(sim,cfg){fold=false;startRecovery(sim,cfg);}};
}
