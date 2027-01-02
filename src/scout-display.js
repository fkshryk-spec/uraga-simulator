import {airLights} from './air-lights.js';
import {scoutDanger} from './flight-safety.js';
import extra from '../data/period-extra.json' with {type:'json'};
import frames from '../data/carrier-frames.json' with {type:'json'};
import {openWater,flightLimits} from './rotor-flight.js';
import {scouts,parkedScout,stepScout,scoutBlock,scoutStatus,scoutWarning} from './scout-flight.js';
import {scoutPanel} from './scout-panel.js';
import {scoutDeck} from './scout-deck.js';
import {makeScout} from './scout-model.js';
import {KNOT} from './units.js';

const D=Math.PI/180,angle=a=>String(Math.round((a%360+360)%360)%360).padStart(3,'0')+'°';
const meter=v=>Math.round(v)+' m';
const put=(el,str)=>{if(el.textContent!==str)el.textContent=str;};
function disposeTree(tree){
  if(!tree)return;
  tree.removeFromParent();
  const resources=new Set();
  tree.traverse(m=>{if(m.isMesh||m.isPoints){resources.add(m.geometry);resources.add(m.material);}});
  for(const resource of resources)resource.dispose();
}
function airframe(T,i,fleet){
  if(i===6){
    const g=fleet?.deckParts()?.get('domeOpen');
    if(!g)return null;
    return new T.Mesh(g.clone(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  }
  const f=scouts[i],air=makeScout(f.float,i);
  if(i===1)air.scale.set(f.span/12.5,1,f.length/11);
  return air;
}

export function scoutDisplay(T,scene){
  const ui=document.createElement('section'),dock=document.createElement('div'),instruments=document.createElement('div');
  ui.id='scoutControls';ui.hidden=dock.hidden=instruments.hidden=true;
  ui.style.cssText='padding:.8rem;border:1px solid #467782;border-radius:10px;margin:.6rem 0';
  ui.innerHTML='<strong></strong><p></p><select id="scoutType"></select><p></p><div style="display:flex;gap:5px;flex-wrap:wrap"><button id="scoutOrder"></button><button id="scoutWatch"></button><button id="scoutCancel"></button></div><p></p>';
  document.getElementById('graphicsInfo').after(ui);
  const [title,note,types,figures,actions,conditions]=ui.children,[order,watch,cancel]=actions.children;
  dock.id='scoutHUD';
  dock.style.cssText='position:fixed;z-index:7;top:min(16vh,115px);left:50%;transform:translateX(-50%);width:min(94vw,510px);background:#052638ef;color:#ebfcfc;border:1px solid #73c6c1;border-radius:10px;padding:8px;font-size:12px;line-height:1.6;max-height:46vh;overflow:auto';
  dock.innerHTML='<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap"><b style="flex:1"></b><button id="scoutAct"></button><button id="scoutSeat"></button><button id="scoutExit"></button></div><div></div><label><input type="checkbox" id="scoutManual"> <span></span></label><div><label><span></span><input type="range" min="0" step="1"></label><label><span></span><input type="range" min="-16" max="16" step="1" value="0"></label><label><span></span><input type="range" min="-60" max="60" step="1" value="0"></label></div>';
  const [row,values,mode,manuals]=dock.children,[status,act,seat,exit]=row.children;
  const manual=mode.firstChild,[throttle,climb,bank]=manuals.querySelectorAll('input');
  manuals.style.cssText='grid-template-columns:repeat(3,1fr);gap:8px';
  for(const item of [throttle,climb,bank]){
    item.parentNode.style.minWidth='0';item.style.cssText='display:block;width:100%;margin:3px 0;min-width:0;';
  }
  for(const button of dock.querySelectorAll('button')){
    button.type='button';
    button.style.cssText='border:1px solid #5e909e;color:#e8ffff;background:#21495e;border-radius:6px;padding:.28rem .45rem;min-height:30px';
  }
  act.style.background='#14695d';
  dock.addEventListener('keydown',e=>e.stopPropagation());
  instruments.style.cssText='position:fixed;z-index:4;left:50%;transform:translateX(-50%);bottom:min(22vh,195px);width:min(89vw,490px);pointer-events:none';
  document.body.append(dock,instruments);
  const gauges=scoutPanel(instruments);
  let nav;
  let owner,last=0,en=false,us=false,stern=false,q,ctx,craft,deck,cable,watching=false,cockpit=false;
  const tr=(ja,eng)=>en?eng:ja;
  function choose(index){
    q=parkedScout(index);
    manual.checked=false;climb.value=bank.value=0;
    throttle.max=scouts[index].max;throttle.value=scouts[index].cruise;
    disposeTree(craft);craft=null;
  }
  function ensureCraft(fleet){
    const f=scouts[q.index];
    if(!craft){
      craft=airframe(T,q.index,fleet);
      if(craft){
        if(!f.float){
          const hook=new T.Mesh(new T.CylinderGeometry(.053,.063,2.7,6),new T.MeshPhongMaterial({color:0xe9c33d}));
          hook.position.set(0,.57,f.length*.38-1.19);hook.rotation.x=-1.14;
          craft.userData.hook=hook;craft.add(hook);
        }
        // Use the unscaled mesh extents: the root already scales the second variant.
        const v=(craft.getObjectByName('airframe')??craft).geometry.attributes.position;
        let tip=0,tail=0;
        for(let i=1;i<v.count;i++){
          if(v.getX(i)>v.getX(tip))tip=i;
          if(v.getZ(i)>v.getZ(tail))tail=i;
        }
        nav=airLights(T,craft,[v.getX(tip)+.04,v.getY(tip),v.getZ(tip)],[0,v.getY(tail),v.getZ(tail)+.04]);
        scene.add(craft);
      }
    }
  }
  const refresh=()=>{if(ctx&&q&&!ui.hidden)controls();};
  const panel=ui.closest('dialog');
  panel?.addEventListener('toggle',refresh);
  panel?.addEventListener('flightorder',refresh);
  function otherAircraft(){
    return !!(us&&rotor&&!rotor.hidden&&rotor.dataset.phase&&rotor.dataset.phase!=='park');
  }
  types.onchange=()=>{
    if(ctx&&q.phase==='park'){choose(+types.value);ensureCraft(ctx.fleet);controls();}
  };
  function controls(){
    ui.dataset.phase=q.phase;
    const f=scouts[q.index],phase=q.phase,taxi=phase==='taxi',float=f.float;
    const cmd=({park:'prepare',ready:'launch',flight:'return',alongside:'hook'})[phase];
    const occupied=otherAircraft(),block=scoutBlock(ctx,float);
    const blocked=phase==='park'?!ctx.allowed:!!block;
    const word=({prepare:tr('準備','Prepare'),launch:float?tr('射出','Launch'):tr('発艦','Take off'),
      return:tr('帰投','Return'),hook:tr('フック掛け','Hook')})[cmd]??scoutStatus(q,en);
    const cond=occupied?tr('他機が使用中','Deck occupied'):!ctx.allowed?tr('港内・沿岸・海域不明・動揺等で発着不可','Port, coast, coverage or motion limit'):
      block?scoutWarning({warning:block},en):tr('発着可','Within game limits');
    const relative=tr('相対風 ','Deck wind ')+angle(ctx.bearing)+' / '+ctx.windKt.toFixed(1)+' kt';
    const progress=scoutStatus(q,en)+(phase==='prepare'?' · '+Math.ceil(q.remaining)+' s':'');
    const warning=q.warning?' · '+scoutWarning(q,en):'';
    put(title,tr('偵察飛行 · 訓練用推定','Observation flight · Game estimates'));
    put(note,stern?tr('艦上の射出機から発進。着水後は舷側でフックを掛けて揚収します。装備・位置は推定。','Ship catapult. Alight on water, then hook alongside. Estimated arrangement.'):us?tr('非武装の早期警戒機。','Unarmed early warning plane.'):
      tr('非武装。水上機の射出と揚収は体験用の仮設装備で、各空母の史実とは異なります。','Unarmed. Floatplane equipment is a fictional addition.'));
    types.disabled=phase!=='park';types.setAttribute('aria-label',tr('機種','Aircraft'));
    for(const opt of types.options){const plane=scouts[opt.value];put(opt,(en?plane.en:plane.name)+' · '+(plane.float?tr('水上','Float'):tr('艦上','Deck')));}
    put(figures,tr('最大 / 巡航 / 失速目安 ','Max / cruise / stall ')+[f.max,f.cruise,Math.round(f.stall)].join(' / ')+' kt · '+tr('上昇 ','Climb ')+f.climb.toFixed(1)+' m/s');
    for(const button of [order,act]){
      put(button,word);button.disabled=!cmd||blocked||!craft;button.dataset.cmd=cmd??'';
    }
    put(watch,tr('機体を追う','Follow'));watch.disabled=occupied||!ctx.camera||!craft;
    cancel.hidden=!['ready','prepare'].includes(phase);put(cancel,tr('格納','Stow'));
    const wind=tr('風上 ','Upwind ')+angle(ctx.from);
    put(conditions,progress+' · '+relative+' · '+wind+' · '+cond+' · '+
      (!us&&!float?tr('艦速の目安は約30 kt、船型の上限内。','Aim for about 30 kt within ship limits. '):'')+
      tr('沖合限定。船首から左右30°、上限40kt、','Offshore. ±30° from bow, max 40 kt, ')+
      (float?tr('波高1.5mまで。','waves ≤1.5 m.'):tr('下限25kt。','min 25 kt.'))+
      tr('ゲーム上の目安。','Game only.')+warning);
    if(!watching)return;
    put(status,progress+warning);
    act.style.opacity=act.disabled?'.58':'1';
    put(seat,cockpit?tr('外部','Outside'):tr('操縦席','Cockpit'));put(exit,tr('船へ','Ship'));
    const hook=phase==='approach'||phase==='brake';
    const target=Math.hypot(q.x+ctx.width*.5+8.8,q.z-ctx.length*.28);
    const wireZ=us?.235*ctx.length:.136*ctx.length+6*3.39;
    const hookDistance=q.z+f.length*.38-wireZ;
    const extra=taxi?tr(' · フックまで ',' · Hook ')+meter(target):
      hook&&!float?(hookDistance<=0?tr(' · フック捕捉',' · Hook engaged'):
        tr(' · フック降下・甲板上 ',' · Hook down · Height ')+meter(Math.max(0,q.y-ctx.deck))+tr('・索まで ',' · Wires ')+meter(hookDistance)):'';
    put(values,meter(q.y)+' · '+q.kt.toFixed(1)+' kt · '+angle((ctx.heading+q.yaw)/D)+' · '+q.vs.toFixed(1)+' m/s · '+
      tr('バンク ','Bank ')+Math.round(q.bank/D)+'° · R '+(q.radius?meter(q.radius):'—')+' · '+relative+' · '+cond+extra);
    mode.hidden=phase!=='flight'&&!taxi;
    put(mode.lastChild,taxi?tr('手動で舷側へ寄せる','Manual taxi'):tr('手動操縦','Manual flight'));
    manuals.style.display=manual.checked&&!mode.hidden?'grid':'none';
    climb.disabled=taxi;
    put(throttle.previousSibling,(taxi?tr('水上 ','Taxi '):tr('速力 ','Speed '))+(taxi?(8*throttle.value/f.max).toFixed(1):throttle.value)+' kt');
    put(climb.previousSibling,tr('昇降 ','V/S ')+climb.value+' m/s');
    put(bank.previousSibling,(taxi?tr('舵 ','Turn '):tr('バンク ','Bank '))+bank.value+'°');
  }
  function request(cmd){
    if(!ctx||!q||otherAircraft())return;
    stepScout(q,0,ctx,cmd);
    ui.dataset.phase=q.phase;
    if(panel)panel.dispatchEvent(new Event('flightorder'));else controls();
  }
  order.onclick=act.onclick=e=>request(e.currentTarget.dataset.cmd);
  cancel.onclick=()=>request('reset');
  const folded=[];
  function restorePanels(){
    for(const panel of folded)if(panel.classList.contains('folded'))panel.querySelector('.fold')?.click();
    folded.length=0;
  }
  watch.onclick=()=>{
    watching=true;cockpit=false;ui.closest('dialog')?.close();
    if(innerWidth>960)for(const id of ['training','oceanData']){
      const panel=document.getElementById(id);
      if(panel&&!panel.classList.contains('folded')){panel.querySelector('.fold')?.click();folded.push(panel);}
    }
  };
  exit.onclick=()=>{restorePanels();watching=cockpit=false;dock.hidden=instruments.hidden=true;};
  seat.onclick=()=>{cockpit=!cockpit;};
  const normal=new T.Vector3(0,1,0),point=new T.Vector3(),follow=new T.Vector3();
  const rotor=document.getElementById('rotorControls');
  function reset(){
    restorePanels();disposeTree(craft);disposeTree(deck);disposeTree(cable);
    owner=deck=craft=cable=ctx=null;watching=cockpit=false;
    ui.hidden=dock.hidden=instruments.hidden=true;ui.dataset.phase='park';
  }
  function draw({sim,body,fleet,domestic,en:english,camera,clean,...weather}){
    const b=sim.own,key=b.spec.appearance,american=key==='usCarrier'||key==='carrier337',lha=key==='lha257';
    // The battleship's aft recovery axis is 99.44 m abaft centre in its existing GLB.
    const station=extra[key]?.[11];
    const battleship=key==='historic263'||!!station;
    const olderCarrier=key==='carrier261'||key==='carrier248';
    const frame=american?[0,0,0,0,304,68,20.015]:lha?[0,0,0,0,254,35.9664,20]:
      station?[0,0,0,0,station[2]/.28,extra[key][5],station[1]]:
      battleship?[0,0,0,0,99.44/.28,38.9,8.9]:olderCarrier?extra[key]:b.spec.carrierPeriod&&frames[key];
    if(!frame||!body||!domestic){if(owner)reset();return;}
    en=english;
    const [,,,,length,width,y]=frame;
    if(owner!==b||sim.time<last){
      reset();owner=b;last=sim.time;us=american;stern=battleship;
      if(lha){
        deck=new T.Group();body.add(deck);deck.position.y=y;
        return;
      }
      if(!american){
        if(!stern){
          deck=scoutDeck(T,length,width);deck.position.y=y;
          if(key==='carrier261')deck.scale.x=-1;
          body.add(deck);
        }
        cable=new T.Mesh(new T.CylinderGeometry(.055,.055,1,6),new T.MeshLambertMaterial({color:0x38352e}));
        body.add(cable);cable.visible=false;
      }
      types.replaceChildren();
      for(const [i,f] of scouts.entries())if((i===6)===us&&(!stern||f.float)&&(!olderCarrier||!f.float))types.add(new Option(f.name,String(i)));
      choose(us?6:stern?2:0);
    }
    if(lha){
      if(!deck.children.length){
        const parts=fleet?.deckParts();
        if(parts?.get('jetFold'))for(const [type,x,z] of [['jetFold',-10,-58],['jetFold',-10,-80],['rotorFold',10,54],['rotorFold',10,75]]){
          if(!parts.has(type))continue;
          const display=new T.Mesh(parts.get(type).clone(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
          display.position.set(x,0,z);deck.add(display);
        }
      }
      return;
    }
    const range=openWater(sim);
    const wx=flightLimits({...weather,heading:b.heading,vx:sim.groundVx??Math.sin(b.heading)*b.speed,
      vz:sim.groundVz??-Math.cos(b.heading)*b.speed,roll:body.rotation.z,pitch:body.rotation.x,range});
    const busy=otherAircraft();
    const f=scouts[q.index],dt=Math.max(0,sim.time-last);last=sim.time;
    ctx={camera,fleet,danger:(...args)=>scoutDanger(sim,...args),from:weather.from,heading:b.heading,deck:y,length,width,railX:station?.[0],shipKt:b.speed/KNOT,
      windKt:wx.windKt,bearing:wx.bearing,wave:weather.wave,
      get allowed(){return !otherAircraft()&&range>=2400&&wx.known&&!['fog','motion','coast'].includes(wx.block);},
      throttle:+throttle.value,bank:+bank.value,climb:+climb.value,manual:manual.checked};
    const prev=q.phase;
    stepScout(q,dt,ctx);
    if(sim.ended==='air'){reset();return;}
    ui.dataset.phase=q.phase;
    if(prev!==q.phase){
      manual.checked=false;
      throttle.value=q.phase==='taxi'?f.max*.25:f.cruise;climb.value=bank.value=0;
    }
    ui.hidden=false;
    const loading=!craft;
    ensureCraft(fleet);
    if(deck){
      const stowed=q.phase==='park';
      deck.userData.stow(!stowed);
      deck.userData.crane.visible=f.float&&['water','taxi','alongside','hoist'].includes(q.phase);
    }
    if(cable){
      cable.visible=q.phase==='hoist';
      if(cable.visible){
        const top=station?extra[key][6]+10:stern?23.4:y+10,low=q.y+2.7;
        const baseX=stern&&!station?0:-width/2-8.8,tip=new T.Vector3(baseX-q.x,top-low,0);
        cable.position.set((baseX+q.x)*.5,(top+low)*.5,q.z);
        cable.scale.y=tip.length();cable.quaternion.setFromUnitVectors(normal,tip.normalize());
      }
    }
    if(!camera||busy){if(watching)restorePanels();watching=cockpit=false;}
    dock.hidden=!watching||clean;
    if(!dock.hidden){
      const alert=document.getElementById('bridgeAlert');
      const top=alert&&!alert.hidden?Math.ceil(alert.getBoundingClientRect().bottom)+5+'px':'min(16vh,115px)';
      if(dock.style.top!==top)dock.style.top=top;
    }
    instruments.hidden=dock.hidden||!cockpit;
    if(loading||prev!==q.phase||watching||ui.closest('dialog')?.open)controls();
    if(!craft)return;
    const airborne=['flight','return','approach'].includes(q.phase),parked=q.phase==='park';
    const fixed=['park','prepare','ready','launch','brake'].includes(q.phase);
    craft.visible=!parked&&!(watching&&cockpit);
    if(us){const stationary=body.getObjectByName('domeOpen');if(stationary)stationary.visible=parked;}
    if(fixed){
      const launchOffset=stern&&(parked||q.phase==='prepare')?length*.28*(1-Math.min(1,q.seconds/60)):0;
      point.set(q.x,q.y,q.z+launchOffset);body.localToWorld(point);
    }else{
      point.set(q.x,0,q.z).applyAxisAngle(normal,body.rotation.y).add(body.position);point.y=q.y;
      if(['taxi','water','alongside'].includes(q.phase))point.y+=Math.sin(sim.time*1.8)*Math.min(.23,ctx.wave*.10);
    }
    const yaw=body.rotation.y-q.yaw;
    const pitch=Math.atan2(q.vs,Math.max(10,q.kt*KNOT));
    craft.position.copy(point);
    craft.rotation.set(pitch,yaw,-q.bank,'YXZ');
    if(fixed)craft.quaternion.copy(body.quaternion).multiply(new T.Quaternion().setFromAxisAngle(normal,-q.yaw));
    const {propeller,gear}=craft.userData;
    if(propeller)propeller.rotation.z=sim.time*(q.phase==='prepare'?9:73);
    if(craft.userData.counter)craft.userData.counter.rotation.z=-propeller.rotation.z;
    if(gear)gear.visible=!airborne||q.phase==='approach';
    if(craft.userData.hook)craft.userData.hook.visible=q.phase==='approach'||q.phase==='brake';
    nav.update(null,craft.visible&&q.phase!=='prepare'?weather.day:1,weather.visibility);
    gauges.draw(q,f,en,b.heading,dt,!instruments.hidden);
    if(!watching)return;
    if(cockpit){
      camera.position.copy(point);camera.position.y+=f.float?2.7:2.25;
      camera.rotation.set(pitch-.09,yaw,-q.bank,'YXZ');camera.fov=60;
    }else{
      const factor=(us?1.65:1.17)*Math.max(1,1.2/camera.aspect);
      follow.set(parked?38:f.float&&!airborne?-24:18,parked?32:10,parked?58:22).multiplyScalar(factor).applyAxisAngle(normal,yaw);
      camera.position.copy(point).add(follow);
      point.y+=1.55;camera.fov=42;camera.lookAt(point);
    }
  }
  return {draw,active:()=>!!ctx&&q.phase!=='park',dispose(){panel?.removeEventListener('toggle',refresh);panel?.removeEventListener('flightorder',refresh);reset();gauges.dispose();ui.remove();dock.remove();instruments.remove();}};
}
