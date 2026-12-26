import {turnWithTugs,civilTugs,tugState,tugOrder,tugSlots,tugLevels,tugBlock} from './tug.js';
import {KNOT} from './dynamics.js';

const notices={
  pair:['船首と船尾の舷側に各1隻を要請してください','Request a tug at the bow and a tug on the quarter'],
  route:['航路内は支援対象外です','Unavailable in this traffic route'],
  type:['大型民間船のみ','Large merchant vessels only'],
  anchor:['揚錨後に要請してください','Weigh anchor before requesting assistance'],
  speed:['対水4 kt以下で要請してください','Reduce to 4 kt STW or less'],
  shore:['タグの配置に必要な水域がありません','Insufficient space alongside'],
  brake:['船尾後方は引く操作のみです','The aft station can only pull'],
  limit:['別の配置を選んでください。最大3隻です','Choose a free station. Limit 3'],
  reverse:['反転前に STOP を指示してください','Order STOP before reversing'],
  residual:['推力が下がるまで操船画面で待機','Resume until thrust drops'],
  released:['タグ支援を解除しました','Tug released'],
  automatic:['速力超過でタグが自動離脱しました','Tugs detached due to speed'],
  approach:['接近中','Approaching'],rig:['ライン準備中','Rigging'],ready:['接続完了','Connected'],
  stop:['停止指示','STOP'],push:['押します','Pushing'],pull:['引きます','Pulling'],ordered:['指示受付','Acknowledged']
};
const css=`
#deckTools{flex-wrap:wrap}
#deckTools #tugOpen{color:var(--sea);min-width:35px}
#deckTools #tugOpen[hidden],#tugMonitor[hidden]{display:none}
#tugMonitor{display:block;width:100%;background:#082231;color:#a4f4dc;padding:4px 10px;white-space:pre-line;font:600 11px/1.4 var(--type);text-align:left;border:0}
#tugMonitor[data-level="1"]{color:#ffda8c;background:#372d1d}
#tugMonitor[data-level="2"]{color:#ffd8cf;background:#682b28}
#tugDialog.panel{width:min(94vw,590px);padding:18px;color:#eefaff;border:1px solid #3a657a;border-radius:13px;background:#0c2636;font:600 14px/1.4 var(--type)}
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
#tugDialog #tugChart figure{grid-column:2;grid-row:1/4;display:flex;align-items:center;justify-content:center;flex-direction:column;margin:0 15%;border-radius:50% 50% 15% 15%/42% 42% 8% 8%;background:#53788a;color:white;font-size:13px}
#tugDialog #tugChart button:last-child{grid-column:1/-1;width:48%;justify-self:center}
#tugDialog #tugReply{color:#ffe2a6;min-height:22px}
#tugDialog #tugLevels{display:grid;grid-template-columns:repeat(3,1fr)}
#tugDialog #tugGo{width:100%;margin-top:10px}
@media(max-height:660px){#tugDialog.panel{padding:10px}#tugDialog button{min-height:29px;padding:3px;font-size:12px}#tugDialog #tugChart,#tugDialog .tugRow{margin:5px 0}}
`;
export function tugPanel(getSim,tr,refresh){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  const tools=document.getElementById('deckTools');
  const button=document.createElement('button');button.id='tugOpen';button.hidden=true;
  const monitor=document.createElement('button');monitor.id='tugMonitor';monitor.hidden=true;
  tools.append(button);tools.after(monitor);
  const dialog=document.createElement('dialog');
  dialog.id='tugDialog';dialog.className='panel';dialog.setAttribute('aria-labelledby','tugTitle');
  document.body.append(dialog);
  let current,slot='pb',power=2,last='',focusId='';
  const text=k=>notices[k]?tr(...notices[k]):'';
  const name=p=>tr(p[3],p[4]);
  const boatName=t=>tr('タグ','Tug ')+t.id;
  const side=t=>name(tugSlots.find(s=>s[0]===t.slot));
  const mode=t=>t.phase==='ready'?t.reply:t.phase;
  const live=t=>boatName(t)+' '+side(t)+' · '+text(mode(t))+' '+Math.abs(t.force).toFixed(1)+' tf';
  function issue(command){
    const sim=getSim();tugOrder(sim,slot,command,power);
    paint(sim);last='';
  }
  function paint(sim){
    const st=tugState(sim),t=st.boats.find(q=>q.slot===slot);
    const pos=tugSlots.find(s=>s[0]===slot),block=tugBlock(sim);
    const btn=(id,label,active,disabled=false)=>'<button id="'+id+'" type="button"'+
      (active==null?'':' aria-pressed="'+active+'"')+(disabled?' disabled':'')+'>'+label+'</button>';
    const chart=tugSlots.map(p=>{
      const boat=st.boats.find(q=>q.slot===p[0]);
      return btn('tugLoc-'+p[0],(boat?boatName(boat)+' · ':'')+name(p),p[0]===slot);
    }).join('');
    const levels=tugLevels.map((l,i)=>btn('tugLevel-'+i,l,power===i)).join('');
    const details=t?live(t)+' · '+(t.mode==='stop'?'STOP':t.mode.toUpperCase()+' '+tugLevels[t.level])+
      ' · '+tr('張力 ','Line ')+t.tension.toFixed(1)+' tf':name(pos)+' · '+tr('空き','Free');
    dialog.innerHTML='<h2 id="tugTitle">'+tr('タグ支援','Harbour tugs')+' · '+st.boats.length+' / 3</h2>'+
      '<p>'+tr('模擬UHF　操船一時停止中','Simulated UHF · Paused')+'　STW '+(sim.own.speed/KNOT).toFixed(1)+' kt</p>'+
      '<div id="tugChart"><figure>▲<br>'+tr('船首','Bow')+'</figure>'+chart+'</div>'+
      '<div>'+details+'</div><div class="tugRow" id="tugLevels">'+levels+'</div>'+
      '<div class="tugRow">'+(t?
        btn('tugPush',tr('押せ','PUSH'),null,!!block||!t.side)+btn('tugPull',tr('引け','PULL'),null,!!block)+
        btn('tugStop','STOP')+btn('tugRelease',tr('離せ','Release')):
        btn('tugCall',tr('ここに要請','Request here'),null,!!block||st.boats.length>=3))+'</div>'+
      '<div id="tugReply" role="status">'+(text(st.result)||text(block)||
        (t?boatName(t)+' · '+text(t.reply):tr('配置を選択して要請してください','Select a station to call a tug')) )+'</div>'+
      '<div class="tugRow">'+btn('tugTurnL',tr('左に回せ','Turn to port'),null,!!block)+btn('tugTurnR',tr('右に回せ','Turn to starboard'),null,!!block)+'</div>'+
      '<div class="tugRow">'+btn('tugVectors',tr('力の矢印','Forces'),st.vectors)+btn('tugAll',tr('全隻 STOP','Stop all'),null,!st.boats.length)+
        btn('tugDismiss',tr('全隻離脱','Dismiss all'),null,!st.boats.length)+'</div>'+
      '<p>'+tr('段階を選び押せ・引けで指示。動作反転は STOP を挟みます。接近中も指示を予約できます。','Select power, then PUSH or PULL. Order STOP before reversing. Orders may be queued during approach.')+'</p>'+
      '<small>'+tr('演習設定　接続4 kt以下。2.5 kt超で注意、4 kt超が4秒続くか6 kt超で自動離脱。','Exercise limits · connect ≤4 kt, caution above 2.5 kt, release after 4 s above 4 kt or immediately above 6 kt.')+'</small>'+
      btn('tugGo',tr('操船画面へ','Back to helm'));
    const bind=(id,fn)=>{const target=dialog.querySelector('#'+id);if(target)target.onclick=fn;};
    for(const [id] of tugSlots)bind('tugLoc-'+id,()=>{
      slot=id;power=st.boats.find(a=>a.slot===id)?.level??2;st.result='';paint(sim);
    });
    tugLevels.forEach((_,i)=>bind('tugLevel-'+i,()=>{power=i;paint(sim);}));
    for(const action of ['Call','Push','Pull','Stop','Release'])bind('tug'+action,()=>issue(action.toLowerCase()));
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
  button.onclick=monitor.onclick=()=>{
    const sim=getSim();if(!civilTugs(sim))return;
    focusId='';paint(sim);dialog.showModal();
  };
  function update(){
    const sim=getSim(),visible=civilTugs(sim)&&!sim.ended;
    if(current!==sim){
      if(dialog.open)dialog.close();
      current=sim;slot='pb';power=2;last='';
    }
    button.hidden=!visible;
    if(!visible){monitor.hidden=true;return;}
    const state=sim.tugs,n=state?.boats.length??0;
    const title=tr('タグ','Tugs')+(n?' '+n:'');
    if(button.textContent!==title)button.textContent=title;
    const alert=state?.result==='automatic'||state?.result==='shore'||state?.result==='route'||state?.result==='anchor';
    monitor.hidden=!n&&!alert;
    if(monitor.hidden){last='';return;}
    const txt=n?state.boats.map(live).join('\n')+(state.level===2?'\n'+tr('減速・離脱まで ','Slow down · release in ')+state.remaining.toFixed(1)+' s':
      state.level===1?'\n'+tr('対水速力に注意','Caution · STW'):''):text(state.result);
    if(txt!==last){monitor.textContent=last=txt;monitor.dataset.level=alert?'2':String(state.level);}
  }
  return {update,dialog};
}
