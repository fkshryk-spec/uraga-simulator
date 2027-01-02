import {airLights} from './air-lights.js';
import {rotorDanger} from './flight-safety.js';
import {decks,openWater,harbourCeiling,flightLimits,parked,order,stepFlight,preparation,patrolDeck,civilianPrep,americanDeck} from './rotor-flight.js';
import {navalOutfit} from './naval-workwear.js';

// The meshes and crew come from the same Blender package as the static display.
// Isolate the two rotors at their baked hub positions. Never mutate shared meshes.
function models(T,parts){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const deck=new T.Group(),air=new T.Group();
  const mesh=(owner,g,x=0,y=0,z=0)=>{
    const m=new T.Mesh(g,mat);
    m.castShadow=m.receiveShadow=true;
    owner.add(m);m.position.set(x,y,z);return m;
  };
  mesh(deck,parts.get('rotorFold'),0,0,1.91);
  const outfit=navalOutfit(T),crew=[];
  for(const side of [-1,1]){
    const person=mesh(deck,parts.get('deckTechnician'),side*4,0,side*1.2);
    outfit.fit(person,'deckTechnician');
    crew.push(person);
    person.rotation.y=side*1.38;
  }
  const source=parts.get('rotorOpen');
  const pos=source.attributes.position;
  const faces=[[],[],[]],idx=i=>source.index?source.index.getX(i):i;
  for(let i=0;i<(source.index?.count??pos.count);i+=3){
    const ids=[idx(i),idx(i+1),idx(i+2)];
    const centre=key=>ids.reduce((v,j)=>v+pos[key](j),0)/3;
    const x=centre('getX'),y=centre('getY'),z=centre('getZ');
    const group=y>3.8&&z<6.8?1:(x<-.28&&z>6.9&&y>2.25&&x>-.5)?2:0;
    faces[group].push(...ids);
  }
  const [frame,main,tail]=[[0,0,0],[0,4,-1.67],[-.39,3.74,8.41]].map(([x,y,z],i)=>
    mesh(air,source.clone().setIndex(faces[i]).translate(-x,-y,-z),x,y,z+1.67));
  // Adjustable lengths, following the tie points of this aircraft rather than a hull edge.
  const cable=new T.CylinderGeometry(.034,.034,1,6),strap=new T.MeshLambertMaterial({color:0xd99e45});
  const unit=new T.Vector3(0,1,0);
  for(const s of [-1,1]){
    for(const [from,to] of [[[s*1.6,.8,-2.2],[s*3.4,.035,-3.5]],[[0,.85,4.71],[s*2.4,.035,5.65]]]){
      const a=new T.Vector3(...from),b=new T.Vector3(...to),m=new T.Mesh(cable,strap);
      m.scale.y=a.distanceTo(b);m.position.lerpVectors(a,b,.5);
      m.quaternion.setFromUnitVectors(unit,b.sub(a).normalize());deck.add(m);
    }
  }
  // deckair.py model origin is shifted aft by 1.67 m in the airborne group.
  const nav=airLights(T,air,[1.26,1.55,-.53],[0,4,12.1]);
  return {air,deck,main,tail,crew,nav,dispose(){
    nav.dispose();
    air.removeFromParent();deck.removeFromParent();
    for(const part of [frame,main,tail])part.geometry.dispose();
    outfit.dispose();mat.dispose();strap.dispose();cable.dispose();
  }};
}

const labels={
  park:['待機中','Standby'],rise:['垂直上昇','Lifting'],
  hangar:['格納庫から 60分','Hangar · 60 min'],deck:['甲板から 30分','On deck · 30 min'],
  tow:['格納庫から搬出','Rolling out'],unfold:['ローター展開','Unfolding rotors'],check:['点検','Checks'],
  align:['風に向ける針路を確認','Confirm heading into wind'],ready:['発艦条件待ち','Waiting for launch conditions'],
  stow:['格納','Stowing'],
  clean:['30分前・甲板清掃','30 min · Clean deck'],loose:['飛散物の固定','Secure loose items'],
  fire:['10分前・消防配置','10 min · Fire watch'],weather:['5分前・風向確認','5 min · Wind check'],
  radio:['VHF連絡（模擬）','Simulated VHF call'],done:['準備終了','Checks finished'],
  depart:['左舷へ発艦','Departing to port'],orbit:['周回','Circuit'],cruise:['巡航','Cruise'],search:['低速捜索','Search'],
  final:['左舷進入','Port approach'],aft:['艦尾進入','Stern approach'],hover:['ホバリング','Hover'],land:['着艦','Landing'],
  secure:['固縛中','Securing'],coast:['港内・沿岸・範囲不明','Port, coast or coverage unknown'],
  fog:['視程不足','Poor visibility'],wind:['相対風の制限','Relative wind limit'],motion:['甲板動揺・波高の制限','Deck motion or waves']
};
function panel(){
  const section=document.createElement('section');
  section.id='rotorControls';section.hidden=true;
  section.innerHTML='<strong></strong><p></p><div style="display:flex;flex-wrap:wrap;gap:.4rem"><select id="rotorTask"><option value="orbit"></option><option value="cruise"></option><option value="search"></option></select><select id="rotorSource"><option value="hangar"></option><option value="deck"></option></select><button type="button" id="rotorOrder"></button><button type="button" id="rotorWatch"></button></div><p></p>';
  document.getElementById('graphicsInfo')?.after(section);
  return section;
}
export function rotorDisplay(T,scene){
  const ui=panel(),[title,info,actions,hint]=ui.children,[task,source,act,watch]=actions.children;
  // Type names only. Common geometry and game behaviour are approximations.
  // https://www.navair.navy.mil/node/5016
  const type=document.createElement('select');
  type.id='rotorType';
  for(const value of ['MH-60R','MH-60S'])type.append(new Option(value,value));
  actions.prepend(type);
  function otherAircraft(){
    const scout=document.getElementById('scoutControls');
    return !!(scout&&!scout.hidden&&scout.dataset.phase&&scout.dataset.phase!=='park');
  }
  const status=document.createElement('button');
  status.type='button';status.hidden=true;status.id='rotorCamera';
  status.style.cssText='position:fixed;left:50%;top:min(17vh,124px);transform:translateX(-50%);z-index:4;padding:.38rem .7rem;border-radius:.5rem;background:#072335de;border:1px solid #65d1c0;color:#f4ffff;font-size:12px;line-height:1.35;max-width:62vw';
  document.body.append(status);
  status.onclick=()=>{watching=false;status.hidden=true;};
  const q=parked(),up=new T.Vector3(0,1,0),spot=new T.Vector3(),aim=new T.Vector3();
  let craft,last,owner,watching=false,limits,civil=false,american=false,patrol=false;
  let lang=false,canView=false;
  const refresh=()=>{if(limits&&!ui.hidden)renderPanel(lang,canView);};
  const dialog=ui.closest('dialog');
  dialog?.addEventListener('toggle',refresh);
  dialog?.addEventListener('flightorder',refresh);
  act.onclick=()=>{
    if(!limits||ui.hidden||otherAircraft())return;
    if(order(q,limits,task.value,civil?'civil':source.value,american?type.value:'')){
      ui.dataset.phase=q.phase;
      if(dialog)dialog.dispatchEvent(new Event('flightorder'));else refresh();
    }
  };
  watch.onclick=()=>{
    watching=!watching;
    if(watching)ui.closest('dialog')?.close();
  };
  function progress(en){
    const prep=preparation(q);
    if(prep){
      const n=Math.ceil(prep.remaining),pad=v=>String(v).padStart(2,'0');
      return labels[prep.stage][en?1:0]+' · '+pad(Math.floor(n/60))+':'+pad(n%60)+
        (prep.stage==='ready'&&limits.block?' · '+labels[limits.block][en?1:0]:'');
    }
    const key=q.phase==='orbit'?q.task:q.phase==='final'&&q.aft?'aft':q.phase;
    return (q.variant?q.variant+' · ':'')+labels[key][en?1:0]+' · '+Math.round(q.knots)+' kt · '+Math.round(q.y/.3048)+' ft';
  }
  function renderPanel(en,canWatch){
    const tr=(ja,eng)=>en?eng:ja,name=k=>tr(...labels[k]);
    title.textContent=civil?tr('ヘリ受入準備 · 模擬30分','Helicopter readiness · 30 simulated minutes'):
      patrol?tr('巡視船ヘリ · 自動飛行（推定）','Patrol helicopter · Auto flight (estimated)'):
      tr('艦載ヘリ · 自動飛行（推定）','Deck helicopter · Auto flight (estimated)');
    const limit=limits.block?' · '+name(limits.block):'';
    const returning=q.returning&&['rise','depart','orbit'].includes(q.phase)?tr(' · 帰投待ち',' · Return requested'):'';
    const gate=ok=>ok?tr('可','yes'):tr('不可','no');
    info.textContent=(civil?progress(en):progress(en)+returning+' · '+tr('発艦条件','Launch conditions ')+gate(limits.canLaunch)+
      ' / '+tr('着艦','Land ')+gate(limits.canLand))+limit+
      (otherAircraft()?tr(' · 他機が使用中',' · Deck occupied'):'');
    for(const item of task.options)item.textContent=name(item.value);
    for(const item of source.options)item.textContent=name(item.value);
    type.hidden=!american;
    type.setAttribute('aria-label',tr('機種（共通模型）','Variant (shared model)'));
    type.disabled=source.disabled=task.disabled=q.phase!=='park';
    source.hidden=task.hidden=watch.hidden=civil;
    source.setAttribute('aria-label',tr('準備開始位置','Preparation start position'));
    task.setAttribute('aria-label',tr('飛行モード','Flight mode'));
    act.disabled=otherAircraft()||(q.phase==='park'?!!limits.block:q.phase!=='prepare'&&(q.returning||!['rise','depart','orbit'].includes(q.phase)));
    act.textContent=civil&&q.phase==='park'?tr('準備開始','Start checks'):q.civil&&preparation(q)?.stage==='done'?tr('終了','Finish'):
      q.phase==='park'?tr('準備して自動発艦','Prepare & launch'):q.phase==='prepare'?tr('準備取消','Cancel prep'):tr('帰投・着艦','Recover');
    watch.disabled=otherAircraft()||!canWatch&&!watching;
    watch.textContent=watching?tr('通常視点に戻す','Leave camera'):tr('外部視点で追う','Follow in external view');
    const angle=d=>String(Math.round(d+360)%360).padStart(3,'0')+'°';
    const wind=limits.known?(limits.windKt<.01?'—':angle(limits.bearing))+' '+
      limits.windKt.toFixed(1)+' kt · '+tr('風速上限 ','Wind cap ')+limits.limitKt.toFixed(1)+' kt':tr('不明','unknown');
    const suggestion=limits.suggested==null?'':tr('真風を右前方から受ける針路の目安 ','True wind slightly to starboard · suggested heading ')+angle(limits.suggested)+' · ';
    hint.textContent=(civil?tr('甲板適合性は未確認。準備のみで発着なし。','Deck suitability unverified. Checks only, no flight. '):
      american?tr('両機種とも共通模型・性能は推定。','Shared model and estimated behaviour. '):'')+
      (limits.overseas?tr('陸から12海里と周回余裕を海岸線と収録範囲から判定。実際の空域は未確認。','Chart-based 12 NM land buffer plus circuit margin. Airspace unchecked. '):
      limits.range>=2400?tr('注意　国内沖合・空域未照合。','Caution · Japanese waters, airspace unchecked. '):'')+
      tr('相対風（船首000°）','Relative wind (bow 000°)')+' '+wind+' · '+suggestion+
      tr('横揺れ / 縦揺れ','Roll / pitch')+' '+limits.roll.toFixed(1)+'° / '+limits.pitch.toFixed(1)+'° · '+tr('高度上限','Height cap')+' '+Math.round(limits.ceiling/.3048)+' ft. '+
      (q.suspended?tr('沿岸接近で表示終了。','Flight display ended near shore. '):'')+
      tr('ゲーム用の推定。港内・沿岸は飛行不可。実際の運航には使えません。','Game estimates only. No flight in port or near shore. Not for real operations.');
  }
  function draw({sim,body,fleet,domestic,active=domestic,en,camera,clean,...weather}){
    const own=sim.own,key=own.spec.appearance??own.spec.model,anchor=decks[key];
    patrol=patrolDeck(key);american=americanDeck(key);
    civil=!anchor&&civilianPrep(own.spec);
    if(!active||!body||(!civil&&(!anchor||!fleet?.deckParts||!domestic&&!patrol))){
      status.hidden=ui.hidden=true;
      if(craft){craft.deck.visible=craft.air.visible=false;}
      owner=null;watching=false;ui.dataset.phase='park';return;
    }
    if(!civil&&!craft){
      const parts=fleet.deckParts();
      if(!parts?.has('rotorFold')||!parts.has('rotorOpen')||!parts.has('deckTechnician')){
        ui.hidden=status.hidden=true;ui.dataset.phase='park';return;
      }
      craft=models(T,parts);scene.add(craft.air);
    }
    if(owner!==own||sim.time<last){
      owner=own;watching=false;last=sim.time;task.value='orbit';source.value='hangar';type.value='MH-60R';
      Object.assign(q,parked(),{suspended:false});
    }
    const r=body.rotation;
    limits=flightLimits({...weather,platform:own.spec.appearance??own.spec.model,heading:own.heading,
      vx:sim.groundVx??Math.sin(own.heading)*own.speed,vz:sim.groundVz??-Math.cos(own.heading)*own.speed,
      pitch:r.x,roll:r.z,range:openWater(sim,!domestic),overseas:!domestic,sceneryHeight:harbourCeiling(own)});
    lang=en;canView=!!camera;
    limits.danger=state=>rotorDanger(sim,state,limits,anchor);
    const previous=q.phase;
    stepFlight(q,limits,sim.time-last);last=sim.time;
    if(sim.ended==='air'){
      owner=null;watching=false;status.hidden=ui.hidden=true;ui.dataset.phase='park';
      if(craft)craft.deck.visible=craft.air.visible=false;
      return;
    }
    if(previous!=='park'&&q.phase==='park')source.value='hangar';
    if(ui.dataset.phase!==q.phase)ui.dataset.phase=q.phase;
    if(ui.hidden||previous!==q.phase||ui.closest('dialog')?.open)renderPanel(en,!!camera);
    if(otherAircraft())act.disabled=true;
    ui.hidden=false;
    if(civil){
      status.hidden=true;
      if(craft)craft.deck.visible=craft.air.visible=false;
      return;
    }
    const {deck,air,main,tail,crew}=craft;
    for(const person of crew)person.visible=!patrol&&!american;
    if(deck.parent!==body)body.add(deck);
    deck.position.set(...anchor);
    const prep=preparation(q);
    deck.visible=q.phase==='park'?source.value==='deck':q.phase==='stow'||prep?.stage==='tow'||prep?.stage==='unfold';
    if(prep?.stage==='tow')deck.position.z-=2*(prep.remaining-1800)/1800;
    if(q.phase==='stow')deck.position.z-=2*(q.t/4);
    air.visible=q.phase!=='park'&&!deck.visible;
    if(air.visible){
      const contact=Math.max(0,1-q.y/13);
      spot.set(...anchor);body.localToWorld(spot);
      air.position.set(q.x+anchor[0],q.y+anchor[1],q.z+anchor[2]).applyAxisAngle(up,r.y);
      air.position.x+=body.position.x;air.position.z+=body.position.z;
      spot.y+=q.y;air.position.lerp(spot,contact);
      air.rotation.set(0,r.y+q.yaw,q.bank,'YXZ');
      air.quaternion.slerp(body.quaternion,contact);
      const run=!prep||prep.remaining<30;
      craft.nav.update(null,run?weather.day:1,weather.visibility);
      main.rotation.y=run?sim.time*23:0;tail.rotation.x=run?-sim.time*110:0;
    }
    status.hidden=!(camera&&watching&&!clean);
    if(camera&&watching){
      const label=progress(en)+(en?' · Exit':' · 戻る');
      if(!clean&&status.textContent!==label)status.textContent=label;
      if(air.visible)aim.copy(air.position);else deck.getWorldPosition(aim);
      aim.y+=1.7;
      camera.position.set(25,15,25).applyAxisAngle(up,r.y+q.yaw)
        .multiplyScalar(Math.max(1,1.35/camera.aspect)).add(aim);
      camera.fov=40;camera.lookAt(aim);
    }
  }
  return {draw,active:()=>!!owner&&q.phase!=='park',dispose(){dialog?.removeEventListener('toggle',refresh);dialog?.removeEventListener('flightorder',refresh);ui.remove();status.remove();craft?.dispose();}};
}
