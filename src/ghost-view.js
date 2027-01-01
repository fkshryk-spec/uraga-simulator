import {raftView} from './ghost-raft-view.js';
import {KNOT} from './units.js';
import {callLabel} from './ghost-signals.js';
import {periodKeys} from './carrier-register.js';
import {gearLabel,gearMarkers} from './ghost-gear.js';
import {towHeight} from './asd-physics.js';
// Ghosts are draw-only. Never add another player's boat to the AIS list,
// pilot AI, forecast silhouettes or ship traffic that feeds collision tests.
const civilian=new Set(('pleasure oceanYacht container cargo container400 container364 liner1912 ferry icebreaker pctc roro cable bunker95 izu118 cargoFerry121 ferry73 ferry144 ferry145 ferry199 cruise230 ferry224 coastal499 box499 oil499 cement499 bulk190 cape290 lng tanker jetfoil jetfoil30 passenger polarCruise fishing generalCargo jpCoaster utility tug survey vehicleCarrier shirahama').split(' '));
const domestic=new Set('kurofune escort escort133 escort150 escort161 escort197 escort248 opv90 transport80 transport120 lha257 carrier337 escort190 usCarrier usCruiser historic132 historic263 destroyer129 destroyer118a destroyer118b'.split(' '));
for(const id of periodKeys)domestic.add(id);

// Never accept geometry URLs or material definitions from the network.
export function ghostShape(model,japan){
  if(civilian.has(model)||japan&&domestic.has(model))return model;
}
export function ghostView(T,scene,makeBoat,env,layer,offset,decode){
  let rig,tow;
  const visible=new Map(),paint=new Map(),v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
  let state,selected,prompt,english=false;
  function drawTow(l,x,z){
    if(!tow){
      const rope=new T.InstancedMesh(new T.CylinderGeometry(.15,.15,1,6),new T.MeshBasicMaterial({color:0xffdd87}),12);
      rope.name='ghostTowLine';rope.frustumCulled=false;scene.add(rope);
      tow={rope,axis:new T.Vector3(),up:new T.Vector3(0,1,0),link:new T.Object3D()};
    }
    const {rope,axis,up,link}=tow;
    const height=towHeight(l.length,l.beam),rise=height-3.3,sag=Math.max(0,1-l.tension/90)*Math.min(height,1.9);
    rope.visible=true;
    a.set(x+l.ax,3.3,z+l.az);
    for(let i=1;i<=12;i++){
      const f=i/12;
      b.set(x+l.ax+f*(l.bx-l.ax),3.3+rise*f-4*f*(1-f)*sag,z+l.az+f*(l.bz-l.az));
      axis.subVectors(b,a);link.scale.y=axis.length()+.035;link.position.lerpVectors(a,b,.5);
      link.quaternion.setFromUnitVectors(up,axis.normalize());link.updateMatrix();rope.setMatrixAt(i-1,link.matrix);a.copy(b);
    }
    rope.instanceMatrix.needsUpdate=true;
  }
  function closePrompt(){
    prompt?.remove();prompt=null;selected=null;
  }
  function remove(rec){
    rec.gear?.dispose();
    if(selected===rec)closePrompt();
    rec.boat.removeFromParent();rec.button.remove();
  }
  function activate(rec){
    if(!rec||!state||typeof state.solidifyGhost!=='function')return false;
    closePrompt();selected=rec;
    prompt=document.createElement('section');prompt.className='ghostPrompt';
    prompt.style.cssText='position:fixed;top:13%;left:50%;transform:translateX(-50%);width:min(92vw,430px);box-sizing:border-box;max-height:70dvh;overflow:auto;background:#062438f7;color:#f1ffff;padding:13px 16px;z-index:11200;font:500 14px/1.55 system-ui;letter-spacing:0;text-align:left;box-shadow:0 8px 32px #001a2c65;border:1px solid #6accc9;border-radius:14px;pointer-events:auto';
    prompt.setAttribute('role','dialog');
    const name=document.createElement('strong'),note=document.createElement('div');
    name.textContent=rec.caption;
    prompt.setAttribute('aria-label',rec.caption);
    const restore=rec.solid;
    note.style.cssText='margin:4px 0 10px;color:#d6e9f2';
    note.textContent=restore?(english?'This ship will pass through you again.':'この船との接触判定を解除します。'):
      (english?'Contact will end your voyage. If the other player has also made you solid, both voyages will end.':'接触すると自分の航海が終了します。相手もこちらを実体化している場合は、両方の航海が終了します。');
    function action(text,cls,primary){
      const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;
      b.style.cssText='min-height:39px;max-width:100%;white-space:normal;padding:6px 10px;margin:3px 4px 2px 0;font:650 14px/1.3 system-ui;cursor:pointer;pointer-events:auto;border:0;border-radius:7px;'+(primary?'background:#89ecdc;color:#072737':'background:#21506a;color:white');
      return b;
    }
    const confirm=action(restore?(english?'Return to ghost':'ゴーストに戻す'):(english?'Make solid (collision on)':'実体化する（接触判定あり）'),'ghostConfirm',true);
    const cancel=action(english?'Cancel':'キャンセル','ghostCancel',false);
    confirm.onclick=()=>{
      if(selected===rec&&rec.solid===restore&&state?.ghosts?.some(g=>g.id===rec.id&&!!g.solid===restore))
        state.solidifyGhost(rec.id,!restore);
      closePrompt();
    };
    cancel.onclick=closePrompt;
    prompt.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')closePrompt();});
    prompt.append(name,note,confirm,cancel);
    if(restore&&state.beginGhostRaft&&!state.ghostRaft){
      note.textContent=english?'For gentle contact only. Share your ship, align parallel at 1×, relative speed at most 0.68 kt. Other collisions end your voyage.':'自船を表示し、等倍で平行に並び、相対速力0.68 kt以下で静かに寄せます。通常の接触や高速接触は航海終了です。';
      const start=action(english?'Come alongside':'目差し横付けを始める','ghostRaft',true);
      start.onclick=()=>{if(selected===rec&&rec.solid)state.beginGhostRaft(rec.id);closePrompt();};
      prompt.append(start);
    }
    if(state.silenceGhost){
      const quiet=action(rec.silenced?(english?'Show signals':'この船の信号を表示'):
        (english?'Hide signals from this ship':'この船の信号を非表示'),'ghostSilence',false);
      quiet.onclick=()=>{if(selected===rec)state.silenceGhost(rec.id,!rec.silenced);closePrompt();};
      prompt.append(quiet);
    }
    document.body.append(prompt);cancel.focus({preventScroll:true});
    return true;
  }
  function add(g,model){
    const boat=makeBoat(model,g.length,g.beam);
    boat.userData.length=g.length;
    const parts=[];
    function faded(original){
      if(paint.has(original))return paint.get(original);
      const m=original.clone();
      m.transparent=true;m.opacity=.36;m.depthWrite=false;m.forceSinglePass=true;
      m.emissive?.set(0x178a92);m.emissiveIntensity=.52;
      paint.set(original,m);return m;
    }
    boat.traverse(part=>{
      if(!part.isMesh)return;
      const m=part.material;
      parts.push({part,m,ghost:Array.isArray(m)?m.map(faded):faded(m)});
    });
    const button=document.createElement('button');
    button.type='button';button.className='ghostTag';
    button.style.cssText='position:absolute;transform:translate(-50%,-100%);padding:4px 9px;min-height:27px;border-radius:12px;background:#08263de6;color:#bcfbff;font:600 12px/1.35 system-ui;line-height:1.35;white-space:nowrap;pointer-events:auto;border:1px dashed #82e8ef;box-shadow:0 1px 3px #03233470;touch-action:manipulation';
    const rec={id:g.id,model,boat,parts,button,length:g.length,beam:g.beam};
    button.addEventListener('click',e=>{e.stopPropagation();activate(rec);});
    layer.append(button);scene.add(boat);
    visible.set(g.id,rec);
    return rec;
  }
  function draw(s,cam,canvas,fleet,time,japan,visibility,en=false,hideLabels=false){
    state=s;
    if(tow)tow.rope.visible=false;
    const lang=en||document.documentElement?.lang==='en';
    if(english!==lang||!s?.ghosts?.length)closePrompt();
    english=lang;
    if(!s?.ghosts?.length&&!visible.size)return;
    const W=canvas.clientWidth,H=canvas.clientHeight;
    const seen=new Set(),tags=[];
    cam.updateMatrixWorld();
    for(const g of s?.ghosts??[]){
      if(!g||g.id==null||seen.has(g.id))continue;
      const model=ghostShape(g.model,japan);
      if(!model||!Number.isFinite(g.heading)||!(g.length>=1&&g.length<=500&&g.beam>=.5&&g.beam<=110))continue;
      const {x,z}=offset?offset(s,g):g;
      const h=offset?g.heading*Math.PI/180:g.heading;
      if(!Number.isFinite(x)||!Number.isFinite(z))continue;
      const distance=Math.hypot(cam.position.x-x,cam.position.z-z);
      if(distance>Math.min(cam.far,visibility)+g.length*.55)continue;
      seen.add(g.id);
      let rec=visible.get(g.id);
      if(rec&&(rec.model!==model||rec.length!==g.length||rec.beam!==g.beam)){
        remove(rec);rec=null;
      }
      rec??=add(g,model);
      rec.silenced=g.silenced;
      if(g.fisheryShare?.deployed&&g.fisheryShare.buoys.length&&distance<3400){
        rec.gear??=gearMarkers(T,scene);
        rec.gear.update(x,z,g.fisheryShare.buoys);
      }else if(rec.gear){rec.gear.dispose();rec.gear=null;}
      const {boat,button,parts}=rec;
      const solid=!!g.solid;
      if(solid&&g.towAccepted&&g.towLine&&!offset)drawTow(g.towLine,x,z);
      if(rec.solid!==solid){
        rec.solid=solid;
        for(const {part,m,ghost} of parts)part.material=solid?m:ghost;
        button.dataset.solid=String(solid);
        button.style.borderStyle=solid?'solid':'dashed';
        button.style.color=solid?'#fff':'#bcfbff';
        button.disabled=false;
        button.style.cursor='pointer';
      }
      // Same local GLB cache as normal ships, without holding removed ghosts
      // in the fleet's active-ship pool. Use the base mesh at long range.
      const mesh=boat.children[0];
      if(mesh?.isMesh&&boat.userData.fleetKey){
        rec.base??=mesh.geometry;
        const near=distance<Math.min(1300,Math.max(230,g.length*5));
        const asd=model==='tug'&&g.length===36&&g.beam===10;
        mesh.geometry=(near&&fleet?.geometryFor?.(asd?'harborTug36':boat.userData.fleetKey))||rec.base;
        if(asd){
          rec.baseScale??=mesh.scale.clone();
          if(mesh.geometry===rec.base)mesh.scale.copy(rec.baseScale);
          else mesh.scale.set(1,1,1);
        }
        // A remote vessel reports velocity over ground, not through water.
        // Project it onto the bow only for the display of the moving foils.
        if(model==='jetfoil30')boat.userData.setLift?.(((g.vx??0)*Math.sin(h)-(g.vz??0)*Math.cos(h))/KNOT);
      }
      const motion=env.motion?.(x,z,time,g.length,h);
      boat.position.set(x,.025+(motion?.y??0),z);
      boat.rotation.set(motion?.pitch??0,-h,motion?.roll??0,'YXZ');
      const y=.061*g.length+1.2,dx=.46*g.length*Math.sin(h),dz=-.46*g.length*Math.cos(h);
      a.set(x-dx,y,z-dz).project(cam);b.set(x+dx,y,z+dz).project(cam);
      rec.hit=!(a.z<0||b.z<0||a.z>1||b.z>1);
      if(rec.hit){
        rec.ax=(a.x+1)*W/2;rec.ay=(1-a.y)*H/2;
        rec.dx=(b.x-a.x)*W/2;rec.dy=(a.y-b.y)*H/2;
        rec.radius=Math.max(10,.34*g.beam*H*cam.projectionMatrix.elements[5]/Math.max(1,cam.position.distanceTo(boat.position)));
      }
      rec.caption=(g.alias?g.alias+' · ':'')+(english?g.enLabel||model:g.label)+'  ×'+(Number.isFinite(g.rate)?g.rate:1);
      if(selected===rec&&(rec.caption!==rec.lastCaption||solid!==rec.wasSolid))closePrompt();
      rec.lastCaption=rec.caption;
      rec.wasSolid=solid;
      v.set(x,.145*g.length+3,z).project(cam);
      button.hidden=true;
      if(hideLabels||v.z<0||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;
      // Aliases are checked on both sides and rendered as text only.
      const call=callLabel(g.signalCode,english),gear=gearLabel(g.fisheryShare,english);
      const text=rec.caption+(gear?'\n'+gear:'')+(call?'\n'+(['','◖)) ','⚑ ','✦ '][g.signalCode]??'› ')+call:'');
      const title=solid?(english?'Return to ghost':'ゴーストに戻す'):(english?'Review collision settings':'実体化の確認');
      if(button.textContent!==text||button.title!==title){
        button.style.whiteSpace='pre';
        button.style.background=call?'#145464f5':gear?'#4c391bf0':'#08263de6';
        button.textContent=text;button.title=title;button.setAttribute('aria-label',text+' · '+title);
      }
      const half=Math.min(W/2,Math.max(g.alias?56+g.alias.length*4:61,gear||call?96:0));
      const height=30+17*(Number(!!gear)+Number(!!call));
      const left=Math.round(Math.max(half,Math.min(W-half,(v.x+1)*W/2)));
      let top=Math.round((1-v.y)*H/2)-6;
      const overlaps=([u,w,k,h])=>Math.abs(left-u)<half+k+8&&top>w-h&&top-height<w;
      for(let n=0;n<3&&tags.some(overlaps);n++)top-=height+1;
      if(top<height-1||tags.some(overlaps))continue;
      tags.push([left,top,half,height]);button.style.left=left+'px';button.style.top=top+'px';button.hidden=false;
    }
    for(const [k,rec] of visible)if(!seen.has(k)){remove(rec);visible.delete(k);}
    if(s?.ghostRaft||s?.ghosts?.some(g=>g.raft&&g.raft.phase!=='clear'))rig??=raftView(T,scene,decode);
    rig?.draw(s,visible,time,env);
  }
  function pick(x,y,rect){
    let near=Infinity,target;
    for(const rec of visible.values()){
      if(!rec.hit)continue;
      const {ax,ay,dx,dy,radius}=rec;
      const u=x-rect.left-ax,w=y-rect.top-ay;
      const f=Math.max(0,Math.min(1,(u*dx+w*dy)/(dx*dx+dy*dy||1)));
      const d=Math.hypot(u-dx*f,w-dy*f);
      if(d<radius&&d<near){near=d;target=rec;}
    }
    return activate(target);
  }
  function dispose(){
    closePrompt();state=null;rig?.dispose();
    if(tow){const {rope}=tow;rope.removeFromParent();rope.geometry.dispose();rope.material.dispose();rope.dispose();tow=null;}
    for(const rec of visible.values())remove(rec);
    visible.clear();
    for(const material of paint.values())material.dispose();
    paint.clear();
  }
  return {draw,pick,dispose};
}
