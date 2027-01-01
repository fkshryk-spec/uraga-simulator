import {tugMethods,tugMethod,checkPortBow,turnWithTugs,civilTugs,tugState,tugOrder,tugSlots,tugLevels,tugBlock,bollardPull} from './tug.js';
import {KNOT} from './dynamics.js';

const notices={
  pair:['船首と船尾の舷側に各1隻を要請してください','Request a tug at the bow and a tug on the quarter'],
  route:['航路内は支援対象外です','Unavailable in this traffic route'],
  type:['大型民間船のみ','Large merchant vessels only'],
  anchor:['揚錨後に要請してください','Weigh anchor before requesting assistance'],
  speed:['対水4 kt以下で要請してください','Reduce to 4 kt STW or less'],
  shore:['タグの配置に必要な水域がありません','Insufficient space alongside'],
  brake:['フックは引く操作のみです','A stern hook can only pull'],
  station:['方式に合う配置を選択してください','Select a suitable station'],
  crowded:['他のタグに近すぎます','Insufficient clearance from another tug'],
  otherSide:['左舷を岸壁に向ける場合に使います','Use for berthing port side to'],
  waiting:['右偏を監視','Watching bow'],checking:['右偏を抑制中','Checking bow'],
  limit:['別の配置を選んでください。最大3隻です','Choose a free station. Limit 3'],
  reverse:['反転前に STOP を指示してください','Order STOP before reversing'],
  residual:['推力が下がるまで操船画面で待機','Resume until thrust drops'],
  departing:['岸壁から離れてからタグを放してください','Move clear of the berth before letting go'],
  loaded:['タグを停止して張力と推力が下がるまで待機','Stop tugs and wait for line tension and thrust to drop'],
  released:['タグ支援を解除しました','Tug released'],
  automatic:['速力超過でタグが自動離脱しました','Tugs detached due to speed'],
  approach:['接近中','Approaching'],rig:['索取り中','Making fast'],ready:['接続完了','Connected'],
  closing:['押し付け準備','Closing in'],payOut:['引き出し準備','Taking up slack'],leaving:['離脱中','Moving clear'],
  stop:['停止指示','STOP'],push:['押します','Pushing'],pull:['引きます','Pulling'],ordered:['指示受付','Acknowledged']
};
const css=`
#voyageTools #tugOpen{color:var(--sea);min-width:max-content}
#moorPanel #tugNear{font:600 12px var(--type);background:#153e4e;color:#b6f9ee;border:1px solid #71c2c9;border-radius:6px;padding:5px 8px;white-space:nowrap;min-height:32px;cursor:pointer}
#moorPanel:has(#tugNear:not([hidden])){flex-wrap:wrap;justify-content:center;row-gap:4px}
#voyageTools #tugOpen[hidden],#tugMonitor[hidden]{display:none}
#tugMonitor{display:block;width:100%;background:#082231;color:#a4f4dc;padding:4px 10px;white-space:pre-line;font:600 11px/1.4 var(--type);text-align:left;border:0}
#tugMonitor[data-level="1"]{color:#ffda8c;background:#372d1d}
#tugMonitor[data-level="2"]{color:#ffd8cf;background:#682b28}
#tugDialog.panel{width:min(94vw,590px);max-height:94dvh;overflow:auto;padding:18px;color:#eefaff;border:1px solid #3a657a;border-radius:13px;background:#0c2636;font:600 14px/1.4 var(--type)}
#tugDialog h2,#tugDialog p{margin:0}
#tugDialog p,#tugDialog small{font-size:12px;line-height:1.5;color:#b4cfda}
#tugDialog small{display:block;margin-bottom:8px}
#tugDialog .tugRow{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:9px 0}
#tugDialog .tugRow button{flex:1;min-width:72px}
#tugDialog button{min-height:38px;padding:6px;color:#e7f4f8;background:#213f53;border:1px solid #41667b;border-radius:6px;font:600 13px var(--type)}
#tugDialog button:disabled{opacity:.4}
#tugDialog button[aria-pressed=true],#tugDialog #tugGo{background:#80f1da;color:#083038;border-color:transparent}
#tugDialog #tugStop{background:#6b3c32}
#tugDialog #tugChart{display:grid;grid-template-columns:1fr 23% 1fr;gap:5px;margin:12px 0}
#tugDialog #tugChart figure{grid-column:2;grid-row:2/5;display:flex;align-items:center;justify-content:center;flex-direction:column;margin:0 15%;border-radius:50% 50% 15% 15%/42% 42% 8% 8%;background:#53788a;color:white;font-size:13px}
#tugDialog #tugChart button:nth-last-child(-n+2){grid-column:1/-1;width:51%;justify-self:center}
#tugDialog #tugLoc-fore{grid-row:1}
#tugDialog #tugChart button:disabled[aria-pressed=false]{opacity:.32}
#tugDialog #tugReply{color:#ffe2a6;min-height:22px}
#tugDialog #tugLevels{display:grid;grid-template-columns:repeat(3,1fr)}
#tugDialog .tugOrders{padding:6px;border:1px solid #4c7181;border-radius:7px;background:#0d3548}
#tugDialog #tugLoc-fore,#tugDialog #tugLoc-aft{min-height:28px}
#tugDialog #tugCall{background:#185d64}
#tugDialog #tugActions button{min-height:41px}
#tugDialog #tugActions button[aria-pressed=true]{background:#80f1da;color:#083038}
#tugDialog #tugGo{position:sticky;bottom:0;width:100%;margin-top:6px;box-shadow:0 6px 0 6px #0c2636}
@media(max-height:910px){#tugDialog.panel{padding:12px}#tugDialog button{min-height:33px;padding:3px;font-size:13px}#tugDialog #tugChart,#tugDialog .tugRow{margin:5px 0}}
@media(max-width:480px){#tugDialog #tugChart{grid-template-columns:1fr 18% 1fr}#tugDialog .tugRow button{min-width:65px}}
`;
export function tugPanel(getSim,tr,refresh){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  const tools=document.getElementById('voyageTools');
  const button=document.createElement('button');button.id='tugOpen';button.hidden=true;
  const near=document.createElement('button');near.id='tugNear';near.type='button';near.hidden=true;
  const monitor=document.createElement('button');monitor.id='tugMonitor';monitor.hidden=true;
  tools.append(button);tools.after(monitor);
  const dialog=document.createElement('dialog');
  dialog.id='tugDialog';dialog.className='panel';dialog.setAttribute('aria-labelledby','tugTitle');
  document.body.append(dialog);
  let current,slot='pb',method='head',power=2,last='',focusId='';
  const text=k=>notices[k]?tr(...notices[k]):'';
  const name=p=>tr(p[3],p[4]);
  const boatName=t=>tr('曳船','Tug ')+t.id;
  const levelName=i=>i===2?tr('半力 50%','Half 50%'):i===3?tr('強力 79%','Strong 79%'):i===4?tr('全力 100%','Full 100%'):tugLevels[i];
  const side=t=>name(tugSlots.find(s=>s[0]===t.slot));
  const mode=t=>t.phase==='ready'?t.reply:t.phase;
  const methodName=k=>tr(...tugMethods[k].slice(0,2));
  const words=(k,action)=>k==='along'?tr(...(action==='push'?['前進','Ahead']:['後進','Astern'])):
    k==='rudder'?action==='brake'?tr('制動','Brake'):tr(...(action==='push'?['船首を左へ','Bow to port']:['船首を右へ','Bow to starboard'])):text(action);
  const live=t=>{
    const k=tugMethod(t),r=mode(t);
    const verb=t.delay>0&&t.phase==='ready'?tr('応答待ち ','Lag ')+t.delay.toFixed(1)+' s':
      ['push','pull','brake'].includes(r)?words(k,r):text(r);
    return boatName(t)+' '+side(t)+' · '+verb+' '+Math.abs(t.force).toFixed(1)+' tf · '+((t.speed||0)/KNOT).toFixed(1)+' kt';
  };
  function issue(command){
    const sim=getSim();tugOrder(sim,slot,command,power,method);
    paint(sim);last='';
  }
  function paint(sim){
    const st=tugState(sim),t=st.boats.find(q=>q.slot===slot);
    const pos=tugSlots.find(s=>s[0]===slot),block=tugBlock(sim);
    const btn=(id,label,active,disabled=false)=>'<button id="'+id+'" type="button"'+
      (active==null?'':' aria-pressed="'+active+'"')+(disabled?' disabled':'')+'>'+label+'</button>';
    if(t)method=tugMethod(t);
    const allowed=tugMethods[method][2];
    const methods=Object.keys(tugMethods).map(k=>btn('tugMethod-'+k,methodName(k),method===k)).join('');
    const chart=tugSlots.map(p=>{
      const boat=st.boats.find(q=>q.slot===p[0]);
      return btn('tugLoc-'+p[0],(boat?boatName(boat)+' · ':'')+name(p),p[0]===slot,!boat&&!allowed.includes(p[0]));
    }).join('');
    const levels=tugLevels.map((l,i)=>btn('tugLevel-'+i,levelName(i),power===i)).join('');
    const details=t?live(t)+' · '+(t.mode==='stop'?'STOP':(t.checkBow?tr('右偏抑制','Check'):words(method,t.mode))+' '+levelName(t.level))+
      ' · '+tr('張力 ','Line ')+t.tension.toFixed(1)+' tf':name(pos)+' · '+tr('空き','Free');
    const bp=action=>bollardPull(method,action,power).toFixed(1)+' tf';
    const grade=tr('ボラードプル（推定）','Bollard pull (est.)')+' · '+
      (method==='hook'?'':words(method,'push')+' '+bp('push')+' / ')+words(method,'pull')+' '+bp('pull');
    dialog.innerHTML='<h2 id="tugTitle">'+tr('曳船を呼ぶ','Harbour tugs')+' · '+st.boats.length+' / 3</h2>'+
      '<p>'+tr('模擬UHF　操船一時停止中','Simulated UHF · Paused')+'　STW '+(sim.own.speed/KNOT).toFixed(1)+' kt</p>'+
      '<div class="tugRow">'+methods+'</div>'+
      (method==='head'?'<p>'+tr('左右各3か所の補強部を選択（位置は推定）','Choose one of six estimated push points')+'</p>':'')+
      '<div id="tugChart"><figure>▲<br>'+tr('船首','Bow')+'</figure>'+chart+'</div>'+
      '<div class="tugOrders">'+details+'<div class="tugRow" id="tugLevels">'+levels+'</div><p>'+grade+'</p>'+
      '<div class="tugRow" id="tugActions">'+(t?
        btn('tugPush',method==='head'||method==='hook'?tr('押す','Push'):words(method,'push'),t.mode==='push',!!block||method==='hook')+
        btn('tugPull',method==='head'||method==='hook'?tr('引く','Pull'):words(method,'pull'),t.mode==='pull',!!block)+
        (method==='rudder'?btn('tugBrake',tr('制動','Brake'),null,!!block):'')+
        btn('tugStop',tr('停止','Stop'))+btn('tugRelease',tr('離す','Release')):
        btn('tugCall',tr('ここに曳船を呼ぶ','Call tug here'),null,!!block||st.boats.length>=3))+'</div>'+
      '<div id="tugReply" role="status">'+(text(st.result)||text(block)||
        (t?boatName(t)+' · '+text(mode(t)):tr('配置を選択して要請してください','Select a station to call a tug')) )+'</div></div>'+
      '<div class="tugRow">'+btn('tugBerth',tr('入船左舷係留 · 右船首で後進時の右偏を抑える','Port side to · Check swing with starboard bow tug'),!!st.boats.find(a=>a.checkBow),!!block)+'</div>'+
      '<div class="tugRow">'+btn('tugTurnL',tr('左に回せ','Turn to port'),null,!!block)+btn('tugTurnR',tr('右に回せ','Turn to starboard'),null,!!block)+'</div>'+
      '<div class="tugRow">'+btn('tugVectors',tr('力の矢印','Forces'),st.vectors)+btn('tugAll',tr('全隻 STOP','Stop all'),null,!st.boats.length)+
        btn('tugDismiss',tr('全隻離脱','Dismiss all'),null,!st.boats.length)+'</div>'+
      '<p>'+tr('方式 → 位置 → 要請 → 出力と指示。反転前は STOP。接近中も予約可。配置・推力・応答時間は推定です。','Choose mode and station, request, then set power and order. STOP before reversing. Positions, thrust and lag are estimated.')+'</p>'+
      '<small>'+tr('曳船は低速で作業します。対水4 kt以下で要請。4 kt超が4秒続くか、曳船が追従できないと自動離脱。','Tugs work at low speed. Call at ≤4 kt STW. Release after 4 s above 4 kt or when unable to keep up.')+'</small>'+
      btn('tugGo',tr('操船画面へ','Back to helm'));
    const bind=(id,fn)=>{const target=dialog.querySelector('#'+id);if(target)target.onclick=fn;};
    for(const k of Object.keys(tugMethods))bind('tugMethod-'+k,()=>{
      method=k;
      const options=tugMethods[k][2];
      const free=id=>!st.boats.some(a=>a.slot===id);
      const open=options.find(free);
      const active=st.boats.find(a=>tugMethod(a)===k);
      if(!open&&!active){st.result='station';paint(sim);return;}
      slot=options.includes(slot)&&free(slot)?slot:(active?.slot??open);
      power=st.boats.find(a=>a.slot===slot)?.level??2;st.result='';paint(sim);
    });
    bind('tugBerth',()=>{
      slot='sb';method='head';checkPortBow(sim,power);paint(sim);last='';
    });
    for(const [id] of tugSlots)bind('tugLoc-'+id,()=>{
      slot=id;power=st.boats.find(a=>a.slot===id)?.level??2;st.result='';paint(sim);
    });
    tugLevels.forEach((_,i)=>bind('tugLevel-'+i,()=>{
      power=i;
      if(t&&t.mode!=='stop')issue(t.checkBow?'check':t.mode);
      else paint(sim);
    }));
    for(const action of ['Call','Push','Pull','Brake','Stop','Release'])bind('tug'+action,()=>issue(action.toLowerCase()));
    for(const [id,dir] of [['tugTurnL',-1],['tugTurnR',1]])bind(id,()=>{turnWithTugs(sim,dir,power);paint(sim);last='';});
    bind('tugVectors',()=>{st.vectors=!st.vectors;paint(sim);});
    for(const [id,cmd] of [['All','stop'],['Dismiss','release']])bind('tug'+id,()=>{
      for(const a of st.boats.slice())tugOrder(sim,a.slot,cmd);
      paint(sim);last='';
    });
    bind('tugGo',()=>dialog.close());
    if(focusId)dialog.querySelector('#'+focusId)?.focus({preventScroll:true});
  }
  dialog.addEventListener('click',e=>{focusId=e.target.id;},true);
  dialog.addEventListener('close',()=>{last='';update();refresh?.();});
  button.onclick=near.onclick=monitor.onclick=()=>{
    const sim=getSim();if(!civilTugs(sim))return;
    if(!sim.tugs?.boats?.length){
      const onSide=sim.mooring?.side??sim.berthFace?.side;
      slot=onSide===-1?'sb':'pb';method='head';power=2;
    }
    focusId='';paint(sim);dialog.showModal();
  };
  function update(){
    const sim=getSim(),visible=civilTugs(sim)&&!sim.ended;
    if(current!==sim){
      if(dialog.open)dialog.close();
      current=sim;slot='pb';method='head';power=2;last='';
    }
    button.hidden=!visible;
    if(!near.parentNode)document.getElementById('moorPanel')?.append(near);
    near.hidden=!visible||!!sim.anchor;
    if(!visible){monitor.hidden=true;return;}
    const state=sim.tugs,n=state?.boats.length??0;
    const title=n?tr('曳船 ','Tugs ')+n:tr('曳船を呼ぶ','Call tug');
    if(button.textContent!==title)button.textContent=title;
    if(near.textContent!==title)near.textContent=title;
    const alert=state?.result==='automatic'||state?.result==='shore'||state?.result==='route'||state?.result==='anchor';
    const leaving=state?.leaving?.length??0;
    monitor.hidden=!n&&!alert&&!leaving;
    if(monitor.hidden){last='';return;}
    const txt=[...(state.boats||[]),...(state.leaving||[])].map(live).concat(
      alert?[text(state.result)]:state.level===2?[tr('減速・離脱まで ','Slow down · release in ')+state.remaining.toFixed(1)+' s']:
      state.level===1?[tr('対水速力に注意','Caution · STW')]:[]).join('\n');
    if(txt!==last){monitor.textContent=last=txt;monitor.dataset.level=alert?'2':String(state.level);}
  }
  return {update,dialog};
}
