// Ghosts are draw-only. Never add another player's boat to the AIS list,
// pilot AI, forecast silhouettes or ship traffic that feeds collision tests.
const civilian=new Set(('pleasure oceanYacht container cargo container400 container364 liner1912 ferry icebreaker pctc roro cable cargoFerry121 ferry144 ferry145 ferry199 cruise230 ferry224 coastal499 box499 oil499 cement499 bulk190 cape290 lng tanker kurofune jetfoil passenger polarCruise fishing generalCargo jpCoaster utility tug survey vehicleCarrier shirahama').split(' '));
const domestic=new Set('escort escort133 escort161 escort248 asev usCarrier usCruiser mikasa shimakaze yukikaze hibiki'.split(' '));

// Never accept geometry URLs or material definitions from the network.
export function ghostShape(model,japan){
  if(civilian.has(model)||japan&&domestic.has(model))return model;
}
export function ghostView(T,scene,makeBoat,env,layer,offset){
  const visible=new Map(),paint=new Map(),v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
  let state;
  function remove(rec){
    rec.boat.removeFromParent();rec.button.remove();
  }
  function activate(rec){
    if(!rec||rec.solid||!state||typeof state.solidifyGhost!=='function')return false;
    state.solidifyGhost(rec.id);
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
      const {boat,button,parts}=rec;
      const solid=!!g.solid;
      if(rec.solid!==solid){
        rec.solid=solid;
        for(const {part,m,ghost} of parts)part.material=solid?m:ghost;
        button.dataset.solid=String(solid);
        button.style.borderStyle=solid?'solid':'dashed';
        button.style.color=solid?'#fff':'#bcfbff';
        button.style.cursor=solid?'default':'pointer';
        button.disabled=solid;
      }
      // Same local GLB cache as normal ships, without holding removed ghosts
      // in the fleet's active-ship pool. Use the base mesh at long range.
      const mesh=boat.children[0];
      if(mesh?.isMesh&&boat.userData.fleetKey){
        rec.base??=mesh.geometry;
        const near=distance<Math.min(1300,Math.max(230,g.length*5));
        mesh.geometry=(near&&fleet?.geometryFor?.(boat.userData.fleetKey))||rec.base;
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
      v.set(x,.145*g.length+3,z).project(cam);
      button.hidden=true;
      if(hideLabels||v.z<0||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;
      // The parent session supplies a local ship-class label, never a callsign.
      const text=g.label+'  ×'+(Number.isFinite(g.rate)?g.rate:1);
      const title=solid?(en?'Solid':'実体化済み'):(en?'Make solid':'クリックで実体化');
      if(button.textContent!==text||button.title!==title){
        button.textContent=text;button.title=title;button.setAttribute('aria-label',text+' · '+title);
      }
      const left=Math.round(Math.max(61,Math.min(W-61,(v.x+1)*W/2)));
      let top=Math.round((1-v.y)*H/2)-6;
      for(let n=0;n<3&&tags.some(([u,w])=>Math.abs(left-u)<142&&Math.abs(top-w)<30);n++)top-=31;
      if(top<29||tags.some(([u,w])=>Math.abs(left-u)<142&&Math.abs(top-w)<30))continue;
      tags.push([left,top]);button.style.left=left+'px';button.style.top=top+'px';button.hidden=false;
    }
    for(const [k,rec] of visible)if(!seen.has(k)){remove(rec);visible.delete(k);}
  }
  function pick(x,y,rect){
    let near=Infinity,target;
    for(const rec of visible.values()){
      if(!rec.hit||rec.solid)continue;
      const {ax,ay,dx,dy,radius}=rec;
      const u=x-rect.left-ax,w=y-rect.top-ay;
      const f=Math.max(0,Math.min(1,(u*dx+w*dy)/(dx*dx+dy*dy||1)));
      const d=Math.hypot(u-dx*f,w-dy*f);
      if(d<radius&&d<near){near=d;target=rec;}
    }
    return activate(target);
  }
  function dispose(){
    state=null;
    for(const rec of visible.values())remove(rec);
    visible.clear();
    for(const material of paint.values())material.dispose();
    paint.clear();
  }
  return {draw,pick,dispose};
}