import {decks,openWater,harbourCeiling,flightLimits,parked,order,stepFlight} from './rotor-flight.js';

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
  for(const side of [-1,1]){
    const person=mesh(deck,parts.get('deckTechnician'),side*4,0,side*1.2);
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
  return {air,deck,main,tail,dispose(){
    air.removeFromParent();deck.removeFromParent();
    for(const part of [frame,main,tail])part.geometry.dispose();
    mat.dispose();strap.dispose();cable.dispose();
  }};
}

const labels={
  park:['格納姿勢・固縛','Folded & secured'],prepare:['展開','Unfolding'],rise:['垂直上昇','Lifting'],
  depart:['左舷へ発艦','Departing to port'],orbit:['周回','Circuit'],cruise:['巡航','Cruise'],search:['低速捜索','Search'],
  final:['左舷進入','Port approach'],aft:['艦尾進入','Stern approach'],hover:['ホバリング','Hover'],land:['着艦','Landing'],
  secure:['固縛中','Securing'],coast:['港内・沿岸・範囲不明','Port, coast or coverage unknown'],
  fog:['視程不足','Poor visibility'],wind:['相対風の制限','Relative wind limit'],motion:['甲板動揺・波高の制限','Deck motion or waves']
};
function panel(){
  const section=document.createElement('section');
  section.id='rotorControls';section.hidden=true;
  section.innerHTML='<strong></strong><p></p><div style="display:flex;flex-wrap:wrap;gap:.4rem"><select id="rotorTask"><option value="orbit"></option><option value="cruise"></option><option value="search"></option></select><button type="button" id="rotorOrder"></button><button type="button" id="rotorWatch"></button></div><p></p>';
  document.getElementById('graphicsInfo')?.after(section);
  return section;
}
export function rotorDisplay(T,scene){
  const ui=panel(),[title,info,actions,hint]=ui.children,[task,act,watch]=actions.children;
  const status=document.createElement('button');
  status.type='button';status.hidden=true;status.id='rotorCamera';
  status.style.cssText='position:fixed;left:50%;top:min(17vh,124px);transform:translateX(-50%);z-index:4;padding:.38rem .7rem;border-radius:.5rem;background:#072335de;border:1px solid #65d1c0;color:#f4ffff;font-size:12px;line-height:1.35;max-width:62vw';
  document.body.append(status);
  status.onclick=()=>{watching=false;status.hidden=true;};
  const q=parked(),up=new T.Vector3(0,1,0),spot=new T.Vector3(),aim=new T.Vector3();
  let craft,last,owner,watching=false,limits;
  act.onclick=()=>{if(order(q,limits,task.value))act.disabled=true;};
  watch.onclick=()=>{
    watching=!watching;
    if(watching)ui.closest('dialog')?.close();
  };
  function progress(en){
    const key=q.phase==='orbit'?q.task:q.phase==='final'&&q.aft?'aft':q.phase;
    return labels[key][en?1:0]+' · '+Math.round(q.knots)+' kt · '+Math.round(q.y/.3048)+' ft';
  }
  function renderPanel(en,canWatch){
    const tr=(ja,eng)=>en?eng:ja,name=k=>tr(...labels[k]);
    title.textContent=tr('艦載ヘリ · 自動飛行（推定）','Deck helicopter · Auto flight (estimated)');
    const limit=limits.block?' · '+name(limits.block):'';
    const returning=q.returning&&['rise','depart','orbit'].includes(q.phase)?tr(' · 帰投待ち',' · Return requested'):'';
    info.textContent=progress(en)+returning+limit;
    for(const item of task.options)item.textContent=name(item.value);
    task.disabled=q.phase!=='park';
    task.setAttribute('aria-label',tr('飛行モード','Flight mode'));
    act.disabled=q.phase==='park'?!!limits.block:q.returning||!['rise','depart','orbit'].includes(q.phase);
    act.textContent=q.phase==='park'?tr('発艦','Launch'):tr('帰投・着艦','Recover');
    watch.disabled=!canWatch&&!watching;
    watch.textContent=watching?tr('通常視点に戻す','Leave camera'):tr('外部視点で追う','Follow in external view');
    hint.textContent=tr('相対風','Relative wind')+' '+Math.round(limits.bearing)+'° / '+limits.speed.toFixed(1)+' m/s · '+tr('横揺れ / 縦揺れ','Roll / pitch')+' '+limits.roll.toFixed(1)+'° / '+limits.pitch.toFixed(1)+'° · '+tr('上限','Limit')+' '+Math.round(limits.ceiling/.3048)+' ft. '+
      (q.suspended?tr('沿岸接近で表示終了。','Flight display ended near shore. '):'')+
      tr('船体基準。港内・沿岸では発着不可。横須賀周辺は高度を制限（架空）。実空域の照合なし。','Ship-relative. No launch or landing near shore. Fictional height cap near Yokosuka. No real airspace checks.');
  }
  function draw({sim,body,fleet,domestic,en,camera,clean,...weather}){
    const own=sim.own,anchor=decks[own.spec.appearance??own.spec.model];
    if(!anchor||!domestic||!body||!fleet?.deckParts){
      status.hidden=ui.hidden=true;
      if(craft){craft.deck.visible=craft.air.visible=false;}
      owner=null;watching=false;return;
    }
    if(!craft){
      const parts=fleet.deckParts();
      if(!parts?.has('rotorFold')||!parts.has('rotorOpen')||!parts.has('deckTechnician'))return;
      craft=models(T,parts);scene.add(craft.air);
    }
    const {deck,air,main,tail}=craft;
    if(owner!==own||sim.time<last){
      owner=own;watching=false;last=sim.time;task.value='orbit';
      Object.assign(q,parked(),{suspended:false});
    }
    const r=body.rotation;
    limits=flightLimits({...weather,heading:own.heading,vx:sim.groundVx??0,vz:sim.groundVz??0,
      pitch:r.x,roll:r.z,range:openWater(sim),sceneryHeight:harbourCeiling(own)});
    stepFlight(q,limits,sim.time-last);last=sim.time;
    if(ui.hidden||ui.closest('dialog')?.open)renderPanel(en,!!camera);
    ui.hidden=false;
    if(deck.parent!==body)body.add(deck);
    deck.position.set(...anchor);
    deck.visible=q.phase==='park';air.visible=!deck.visible;
    if(air.visible){
      const contact=Math.max(0,1-q.y/13);
      spot.set(...anchor);body.localToWorld(spot);
      air.position.set(q.x+anchor[0],q.y+anchor[1],q.z+anchor[2]).applyAxisAngle(up,r.y);
      air.position.x+=body.position.x;air.position.z+=body.position.z;
      spot.y+=q.y;air.position.lerp(spot,contact);
      air.rotation.set(0,r.y+q.yaw,q.bank,'YXZ');
      air.quaternion.slerp(body.quaternion,contact);
      main.rotation.y=sim.time*23;tail.rotation.x=-sim.time*110;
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
  return {draw,dispose(){ui.remove();status.remove();craft?.dispose();}};
}
