import {addDetail,detail,velocity,alignment,constrain,pushOff,raftPanel} from './ghost-raft.js';
import {connectGhosts,connectLocal} from './ghost-link.js';
import {gl,labelControls} from './ghost-language.js';
import {validAlias} from './ghost-alias.js';
import {meetControls} from './ghost-meet.js';
import {signalControls} from './ghost-signals.js';
import {readTow,towControls} from './ghost-tow.js';
// No free text or user-selected asset names on the wire.
const types=[
 ['cargo','貨物船'],['ferry145','フェリー'],['tanker','タンカー'],['container','コンテナ船'],
 ['icebreaker','砕氷船 138m級'],['cruise230','クルーズ船'],['fishing','漁船'],['pleasure','小型船'],
 ['roro','RORO船'],['lng','LNG船'],['bulk190','ばら積み船'],['pctc','自動車船'],
 ['survey','調査船'],['cable','敷設船'],['tug','曳船'],['oceanYacht','ヨット'],
 ['ferry224','フェリー'],['ferry199','フェリー'],['ferry','フェリー'],['polarCruise','探検客船'],
 ['container400','コンテナ船'],['coastal499','内航船'],['cargoFerry121','貨物フェリー'],
 ['generalCargo','一般貨物船'],['jpCoaster','小型貨物船'],['utility','作業船'],['passenger','客船'],
 ['ferry144','フェリー'],['container364','コンテナ船'],['box499','内航船'],['oil499','内航タンカー'],
 ['cement499','セメント船'],['cape290','ばら積み船'],['jetfoil','高速船'],['kurofune','外輪船 78.3m級'],['bunker95','燃料補給船'],['ferry73','フェリー'],['jetfoil30','ジェットフォイル'],['izu118','貨客船']
];
const englishClasses=['Cargo ship','Ferry','Tanker','Container ship','138 m icebreaker','Cruise ship','Fishing vessel','Small craft','Ro-ro','LNG carrier','Bulk carrier','Car carrier','Research vessel','Cable ship','Tug','Yacht','Ferry','Ferry','Ferry','Expedition ship','Container ship','Coaster','Freight ferry','General cargo','Coaster','Workboat','Passenger ship','Ferry','Container ship','Coaster','Oil tanker','Cement carrier','Bulk carrier','Hydrofoil','78.3 m paddle steamer','Bunker vessel','Ferry','Jetfoil','Passenger freighter'];
const rad=Math.PI/180,wrap=x=>((x%360)+540)%360-180;
const ttl=8500,step=2100,scale=111195;
const keyOK=id=>typeof id==='string'&&/^[a-f0-9]{16}$/.test(id);
const allowed=(lon,lat)=>Math.abs(lon)<=180&&Math.abs(lat)<=85&&lat> -60&&
  !(lon>123&&lon<125&&lat>25&&lat<26.5)&&!(lon>131&&lon<132.5&&lat>36.9&&lat<37.6);
export function positionMessage(id,ship,pos,heading,rate,alias=''){
  if(!allowed(pos.lon,pos.lat))return;
  const shape=ship.appearance??ship.model;
  const code=types.findIndex(t=>t[0]===shape);
  if(code===-1||shape==='kurofune'&&!uragaArea(pos.lon,pos.lat))return;
  const payload=[id,Date.now(),code,Math.round(ship.length*10),Math.round(ship.beam*10),Math.round(pos.lon*1e5),
    Math.round(pos.lat*1e5),Math.round(wrap(heading)*10),Math.round(rate)];
  const name=validAlias(alias);
  if(name)payload.push(name);
  return payload;
}
const uragaArea=(x,y)=>x>=139&&x<=140.25&&y>=34.5&&y<=35.85;
export function positionReport(a,now){
  if(!Array.isArray(a)||(a.length<9||a.length>11)||!keyOK(a[0])||!a.slice(1,9).every(Number.isSafeInteger))return;
  const [id,time,kind,l,b,x,y,h,rate]=a,ext=a.length===11?detail(a[10],id):null;
  if(a.length===11&&!ext)return;
  const lon=x/1e5+(ext?.dx??0)/1e7,lat=y/1e5+(ext?.dy??0)/1e7;
  if(Math.abs(time-now)>15000||!types[kind]||l<20||l>4500||b<5||b>800||b>l||
     !allowed(lon,lat)||Math.abs(h)>1800||rate<1||rate>2000)return;
  const [model,label]=types[kind];
  if(model==='kurofune'&&!uragaArea(lon,lat))return;
  const alias=a.length>=10?validAlias(a[9]):'';
  if(a.length>=10&&!alias&&!(ext&&a[9]===''))return;
  return {...ext,id,time,lon,lat,model,label,enLabel:englishClasses[kind],alias,heading:h/10,length:l/10,beam:b/10,rate};
}
function relative(own,p){
  const x=wrap(p.lon-own.lon)*scale*Math.cos(rad*(own.lat+p.lat)/2),z=(own.lat-p.lat)*scale;
  return {x,z,d:Math.hypot(x,z)};
}
// Swept separation axes in the centre-of-ship frame. Do not let remote
// messages announce collisions. Each client decides only for its own hull.
export function crosses(a,b,last,now){
  let enter=0,exit=1;
  const axes=h=>[[Math.sin(h),-Math.cos(h)],[Math.cos(h),Math.sin(h)]];
  const u=axes(a.heading),v=axes(b.heading);
  for(const [x,z] of [...u,...v]){
    const reach=(s,w)=>.47*s.length*Math.abs(w[0][0]*x+w[0][1]*z)+.48*s.beam*Math.abs(w[1][0]*x+w[1][1]*z);
    const radius=reach(a,u)+reach(b,v),p=last.x*x+last.z*z,vel=now.x*x+now.z*z-p;
    if(Math.abs(vel)<1e-8){if(Math.abs(p)>radius)return false;continue;}
    const l=(-radius-p)/vel,r=(radius-p)/vel;
    enter=Math.max(enter,Math.min(l,r));exit=Math.min(exit,Math.max(l,r));
    if(enter>exit)return false;
  }
  return true;
}
export function crewAt(rows,own,now,all=false,lifetime=ttl){
  const list=[];
  for(const [id,r] of rows){
    if(now-r.at>lifetime){rows.delete(id);continue;}
    const p=r.next,q=r.prev;
    const f=Math.min(1,Math.max(0,(now-r.at)/Math.max(250,p.time-q.time)));
    const lon=wrap(q.lon+wrap(p.lon-q.lon)*f),lat=q.lat+(p.lat-q.lat)*f;
    const delta=relative(own,{lon,lat});
    if(delta.d>18000||!allowed(lon,lat)){r.last=null;continue;}
    list.push({...p,lon,lat,heading:(q.heading+wrap(p.heading-q.heading)*f)*rad,...delta,solid:r.solid});
  }
  list.sort((a,b)=>Number(b.solid)-Number(a.solid)||a.d-b.d);
  return all?list:list.slice(0,3);
}
export function ghostSession(el,signal,tideAt){
  el.innerHTML=`<div style="display:flex;gap:.45em;align-items:center;flex-wrap:wrap"><strong>ゴースト</strong>
   <select aria-label="他プレーヤーの表示" data-ghost-range><option value="3">近くの3隻</option><option value="all">範囲内の全隻</option></select>
   <button type="button" data-ghost-on aria-pressed="false">接続する</button></div>
   <label style="display:flex;align-items:center;gap:6px"><input style="width:1.1em;min-width:1.1em" type="checkbox" data-ghost-local>同じブラウザー内だけで接続</label>
   <label style="display:flex;align-items:center;gap:6px"><input style="width:1.1em;min-width:1.1em" type="checkbox" data-ghost-share disabled>自船も表示する</label>
   <small data-ghost-status role="status"></small>
   <small style="display:block;line-height:1.55">公開回線では他の参加者と出会います。「自船も表示する」は初期オフです。ブラウザー内だけの接続では船の情報を外部に送りません。どちらも手動で切断するか航海終了まで接続を続けます。自船の表示をオンにするとゲーム内の位置・向き・速度、船型・寸法、倍率、時刻、一時ID、表示名、横付け先の一時IDと係留状況を共有します。実体化した船への通常の接触で航海が終了します。共有がオフでも別タブで航行が続きます。端末が処理を止めた場合は、復帰時に実時間で最大2分の経過を分割して計算します。</small>`;
  el.style.cssText='margin:8px 0;padding:10px;border:1px solid #65d3cb4d;border-radius:12px;text-align:left;line-height:1.6';
  const q=s=>el.querySelector('[data-ghost-'+s+']'),button=q('on'),local=q('local'),share=q('share'),range=q('range'),status=q('status');
  const toast=document.createElement('div');toast.className='ghostNotice';
  toast.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:19%;max-width:83vw;z-index:11100;background:#082433ec;color:#ffdf8e;font:600 13px/1.55 system-ui;padding:8px 15px;pointer-events:none;border-radius:9px';
  toast.hidden=true;document.body.append(toast);
  const peers=new Map(),hud=raftPanel(),blocked=()=>offline&&!local.checked;
  local.disabled=typeof BroadcastChannel==='undefined';
  let reset=null,lastFrame=null,hosted=null,wasTug=false;
  function clearPair(key,message,forget=true){
    if(!key)return;
    const r=peers.get(key);
    if(r){r.last=null;if(forget)r.solid=false;}
    if(owner?.ghostRaft?.id===key)owner.ghostRaft=null;
    if(hosted===key)hosted=null;
    reset={id:key,phase:'clear',until:performance.now()+2600};
    hud.show(null);if(message)notice(message);
  }
  function begin(key){
    const r=peers.get(key);
    if(!owner||!r?.solid||owner.ghostRaft||hosted||owner.asdAssist||tow.active)return;
    if(!share.checked||!positionMessage(id,shipRef,anchor,0,1))
      return notice(gl('横付けには「自船も表示する」が必要です。','Enable Share my ship to come alongside.'));
    if(owner.mooring||owner.moored||owner.dock||owner.anchor)return notice(gl('先に係留や投錨を解除してください。','Cast off or weigh anchor first.'));
    if(!Number.isFinite(r.next.vx))return notice(gl('相手の更新版が必要です。','The other player needs the updated version.'));
    if(owner.pilot){owner.pilot=false;owner.rejoining=false;owner.helm=0;owner.yaw=0;}
    reset=null;owner.ghostRaft={id:key,phase:'approach',progress:0};
  }
  hud.button.onclick=()=>{
    const r=owner?.ghostRaft;
    if(!r)return;
    if(r.phase==='approach')clearPair(r.id,gl('横付けを中止しました。','Approach cancelled.'),false);
    else if(r.phase==='lines'||r.phase==='tied')r.phase='release';
  };
  let locate=null;
  const meeting=meetControls(el,q,()=>locate?.(),signal);
  const signals=signalControls(el,signal,peers);
  const tow=towControls(el,signal,notice);
  labelControls(el,signal);
  window.addEventListener('uraga-language',()=>{button.textContent=enabled?gl('切断する','Disconnect'):gl('接続する','Connect');},{signal});
  let enabled=false,link=null,online=false,id='',owner,shipRef,lastSent=0,lastNotice='',expires=0,offline=!navigator.onLine;
  function notice(t){toast.textContent=t;toast.hidden=!t;expires=performance.now()+4200;}
  function describe(t){if(t!==lastNotice)status.textContent=lastNotice=t;}
  function detach(){
    if(owner)delete owner.silenceGhost;
    if(owner){delete owner.solidifyGhost;delete owner.ghosts;delete owner.ghostRaft;delete owner.ghostSelf;delete owner.beginGhostRaft;}
    owner=null;shipRef=null;hud.show(null);reset=lastFrame=hosted=null;wasTug=false;tow.reset();
  }
  function retire(){
    signals.reset();
    document.querySelector?.('.ghostPrompt')?.remove();
    if(link&&id&&lastSent)link.send([id]);
    link?.close();link=null;online=false;id='';lastSent=0;peers.clear();
    detach();
  }
  function receive(a){
    if(!Array.isArray(a)||a[0]===id||!keyOK(a[0]))return;
    if(a.length===1){tow.clear(a[0]);peers.delete(a[0]);return;}
    if(a[1]===-1){signals.receive(a);return;}
    if(a[1]===-2){if(owner&&online&&share.checked)readTow(peers.get(a[0]),a,id,performance.now());return;}
    const p=positionReport(a,Date.now());if(!p||!owner)return;
    const old=peers.get(p.id),now=performance.now();
    if(!old&&peers.size>=512)return;
    if(old&&p.time<=old.next.time)return;
    const d=relative(anchor,p).d;
    if(d>90000){peers.delete(p.id);return;}
    const continuous=old&&p.model===old.next.model&&p.length===old.next.length&&p.beam===old.next.beam&&p.time-old.next.time<=(local.checked?15000:ttl)&&
      relative(old.next,p).d<=50+.045*(p.time-old.next.time)*Math.max(p.rate,old.next.rate);
    peers.set(p.id,Object.assign(continuous?old:{silenced:old?.silenced,limit:old?.limit},
      {next:p,prev:continuous?old.next:p,at:now,solid:!!(continuous&&old.solid),last:continuous?old.last:null}));
  }
  function connect(){
    if(!enabled||blocked()||link||!owner)return;
    id=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
    link=(local.checked?connectLocal:connectGhosts)(id,receive,v=>{
      if(!v){signals.reset();tow.reset();}
      online=v;if(!v){clearPair(owner?.ghostRaft?.id||hosted);lastFrame=null;peers.clear();if(owner)owner.ghosts=[];notice(gl('共有回線が切れました。単独で操船を続けます。',"Connection lost. Continuing solo."));}
    });
  }
  function update(){
    button.textContent=enabled?gl('切断する','Disconnect'):gl('接続する','Connect');button.setAttribute('aria-pressed',enabled);
    share.disabled=!enabled;local.disabled=enabled||typeof BroadcastChannel==='undefined';
    if(!enabled){retire();share.checked=false;}
    else connect();
  }
  button.onclick=()=>{enabled=!enabled;update();};
  share.onchange=()=>{
    if(!share.checked){signals.visible(false);tow.reset();for(const r of peers.values())delete r.tow;}
    if(!share.checked)clearPair(owner?.ghostRaft?.id||hosted,gl('共有停止 · 横付け解除','Sharing stopped · Raft released'));
    if(!share.checked&&link&&lastSent)link.send([id]);
    lastSent=0;
  };
  let anchor=null;
  const terminate=()=>{enabled=false;update();toast.hidden=true;meeting.end();locate=null;};
  const offlineChanged=()=>{
    offline=!navigator.onLine;
    if(local.checked)return;
    if(offline){retire();notice(gl('オフラインのため、取得済みの情報で操船を続けます。',"Offline. Sailing with cached data."));}
    else notice(gl('接続が戻りました。',"Back online."));
  };
  const stop=()=>{terminate();hud.bar.remove();toast.remove();meeting.dispose();signals.dispose();tow.dispose();};
  window.addEventListener('offline',offlineChanged,{signal});
  window.addEventListener('online',offlineChanged,{signal});
  window.addEventListener('pagehide',terminate,{signal});
  signal?.addEventListener('abort',stop,{once:true});
  function solidifyGhost(key,solid=true){
    const r=peers.get(key);
    if(!solid){tow.clear(key);if(r)delete r.tow;}
    if(!solid&&(owner?.ghostRaft?.id===key||hosted===key||r?.next.raft?.id===id)){
      clearPair(key,gl('ゴーストに戻しました。目差し横付けを解除しました。','Ghost restored. Alongside link released.'));return;
    }
    if(r&&r.solid!==solid){r.solid=solid;r.last=null;notice(solid?gl('実体化しました。接触に注意してください。',"Collision on. Keep clear of this vessel."):gl('ゴーストに戻しました。',"Ghost restored. Collision off."));}
  }
  return {terminate,get sharing(){return enabled&&online&&share.checked&&!!lastSent;},frame(s,ship,position,heading,rate,play,north=false){
    const now=performance.now();
    if(now>=expires&&!toast.hidden)toast.hidden=true;
    if(!s){if(owner||enabled||locate)terminate();return false;}
    if(!locate)meeting.load();
    locate=position;
    if(!enabled||blocked()||!online)meeting.draw(position(),false,now);
    if(blocked()){describe(gl('オフライン · 取得済みの情報で操船中',"Offline · Sailing with loaded data"));return false;}
    if(!enabled){describe(gl('未接続 · 単独で操船中',"Disconnected · Sailing solo"));return false;}
    const tug=s.asdAssist?.tug;
    if(owner===s&&wasTug!==!!tug){
      // Change control stations without disconnecting from the shared area.
      // Drop the former craft's links and sweep history, not its local peers.
      shipRef=ship;s.ghostRaft=null;hosted=reset=lastFrame=null;hud.show(null);tow.reset();
      for(const r of peers.values()){r.last=null;delete r.tow;}
    }
    if(owner!==s||shipRef!==ship){
      if(owner)retire();
      owner=s;shipRef=ship;
      Object.defineProperty(s,'silenceGhost',{configurable:true,value:(key,silent)=>{
        const row=peers.get(key);if(row){row.silenced=!!silent;row.call=0;if(silent){tow.clear(key);delete row.tow;}}
      }});
      Object.defineProperties(s,{ghostRaft:{value:null,writable:true,configurable:true},beginGhostRaft:{value:begin,configurable:true},ghostSelf:{value:{},configurable:true},ghosts:{value:[],writable:true,configurable:true},solidifyGhost:{value:solidifyGhost,configurable:true}});
    }
    wasTug=!!tug;if(tug)heading=tug.heading;
    anchor=position();
    if(!allowed(anchor.lon,anchor.lat)){
      if(link)retire();meeting.draw(null,false,now);describe(gl('この海域では共有を休止します',"Sharing is paused in this area"));return false;
    }
    connect();
    if(!online){describe(local.checked?gl('ブラウザー内で接続中','Connecting local tabs'):gl('公開回線に接続中 · 操船は継続できます',"Connecting to the public server · You can continue sailing"));s.ghosts=[];return false;}
    const msg=positionMessage(id,ship,anchor,heading/rad,rate,meeting.alias);
    signals.visible(share.checked&&!!msg,now);
    meeting.draw(anchor,share.checked&&!!msg,now);
    const list=crewAt(peers,anchor,now,range.value==='all',local.checked?15000:ttl);
    const dt=play&&lastFrame!=null?Math.min(.35,(now-lastFrame)/1000):0;
    lastFrame=now;
    const v=tug?{vx:play?tug.vx:0,vz:play?tug.vz:0}:velocity(s,heading,play,north);
    const focus=s.ghostRaft?.id||hosted;
    const partner=list.find(g=>g.id===focus);
    const remoteLost=gl('相手の共有・実体化が解除されました。単独で航海を続けます。','Ship disconnected or returned to ghost. Continuing solo.');
    if(focus&&(!partner||!partner.solid||!Number.isFinite(partner.vx)||now-peers.get(focus).at>(local.checked?12000:3400)||
        partner.raft?.id===id&&partner.raft.phase==='clear'||hosted&&partner.raft?.id!==id))
      clearPair(focus,partner?.raft?.id===id&&partner.raft.phase==='clear'?gl('目差し横付けを解除し、ゴーストに戻しました。','Alongside link released · Ghost restored.'):remoteLost);
    if(s.ghostRaft&&partner?.raft?.id===id&&id>partner.id)s.ghostRaft=null;
    const r=s.ghostRaft;
    let shift,shown=false,hit=false;
    if(r&&partner){
      const m=alignment(ship,heading,v,partner,rate);
      const releasing=r.phase==='depart';
      const attached=r.phase!=='approach';
      if(play&&attached&&(rate!==1||s.mooring||s.moored||s.dock||s.anchor))shift='lost';
      else if(dt>0)shift=releasing?pushOff(s,north,r,m,dt):constrain(s,north,r,m,partner,dt,anchor,tideAt);
      if(shift==='fast'||play&&releasing&&!m.slow){
        // Excess relative speed restores ordinary collision checks immediately.
        shift=null;clearPair(focus,gl('相対速力超過 · 接触判定あり','Closing too fast · Collision on'),false);
      }else if(shift==='lost'||releasing&&r.depart>=5){
        clearPair(focus,shift==='lost'?gl('同期範囲外 · 横付けを解除しました。','Out of sync · Raft released.'):gl('解らん完了 · ゴーストに戻しました。','Clear · Returned to ghost.'));
      }else{
        hud.show(r,partner,m);shown=true;
        if(shift){
          for(const g of list){g.x-=shift.dx;g.z-=shift.dz;}
          heading=north?s.heading*rad:s.own.heading;
          if(!north)Object.assign(anchor,position());
        }
      }
    }
    for(const g of list){
      const row=peers.get(g.id);
      signals.decorate(g,row,now);
      g.solid=row.solid;
    }
    const assist=tow.frame({s,ship,list,peers,v,heading,rate,now,dt,play,hosted,north,shared:share.checked&&!!msg});
    const origin=tug??s.own;
    for(const g of list){
      const row=peers.get(g.id);
      g.solid=row.solid;
      let protectedPair=s.asdAssist?.id===g.id||assist===g.id||s.ghostRaft?.id===g.id&&s.ghostRaft.phase!=='approach';
      if(!tug&&!assist&&!s.ghostRaft&&g.solid&&g.raft?.id===id&&g.raft.phase!=='clear'&&(!hosted||hosted===g.id)){
        const m=alignment(ship,heading,v,g,rate);
        if(m.parallel&&m.slow&&m.gap>=-.6&&m.gap<=5){
          protectedPair=m.canTie||g.raft.phase!=='approach';
          hosted=g.id;hud.show(g.raft,g,m,true);shown=true;
        }
      }
      if(g.solid&&play&&!protectedPair){
        const previous=row.last&&now-row.last.time<900?row.last:g;
        if(crosses({length:ship.length,beam:ship.beam,heading},g,previous,g))hit=true;
        row.last={x:g.x,z:g.z,time:now};
      }else row.last=null;
      if(north)g.heading/=rad;
      else {g.x+=origin.x;g.z+=origin.z;}
    }
    if(!shown)hud.show(null);
    Object.assign(s.ghostSelf,{id,length:ship.length,beam:ship.beam,heading,x:north?0:origin.x,z:north?0:origin.z});
    s.ghosts=list;
    const near=list.some(g=>g.d<600);
    if(share.checked&&msg&&(tow.pending||signals.pending||now-lastSent>=(near?300:step))){
      const output=shift&&shift!=='lost'?positionMessage(id,ship,anchor,heading/rad,rate,meeting.alias):msg;
      const action=s.ghostRaft?.phase==='depart'?{...s.ghostRaft,phase:'release'}:s.ghostRaft;
      if(output){
        link.send(addDetail(output,anchor,v,action??(now<reset?.until?reset:null)));
        const load=tow.extra(output);if(load)link.send(load);
        const extra=signals.extra(output,tug?null:s.fisheryShare);
        if(extra)link.send(extra);
      }
      lastSent=now;
    }
    const channel=local.checked?gl('ブラウザー内','Local tabs'):gl('公開回線','Public');
    describe(channel+' · '+(share.checked?(msg?gl('自船も表示中',"Sharing ship"):gl('この船は共有対象外',"Sharing unavailable for this vessel")):gl('見るだけ',"Watching only"))+gl(' · 18 km以内 '," · Ships within 18 km  ")+list.length+gl('隻',""));
    if(hit){
      // Ship states are independent. Send one final pose when sharing, never
      // a command to stop a peer. Allow that last frame to reach its viewer.
      if(share.checked&&msg){link?.send(msg);lastSent=0;}
      terminate();return true;
    }
    return false;
  }};
}
