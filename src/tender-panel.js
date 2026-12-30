import {canHold,types,tenders,weatherLimit,tenderBlock,launchBoat,tenderStep,recall,davitPose,davitLabel} from './tender.js';
import {KNOT} from './units.js';

export function tenderPanel(getSim,tr,ready){
  const panel=document.getElementById('instrumentPanel');
  const pick=document.createElement('section'),hud=document.createElement('dialog');
  pick.id='boatLaunch';hud.id='smallCraft';
  pick.innerHTML='<label><b></b> <select></select></label> <button type="button"></button><div></div>';
  panel.querySelector('#graphicsInfo').after(pick);
  hud.innerHTML='<output></output><button class="return"></button><label><b>+9</b><input type="range" min="-100" max="100" value="0"><b>−3</b></label><footer><button>◀</button><button>0</button><button>▶</button></footer>';
  document.body.append(hud);
  const [back,left,stop,right]=hud.querySelectorAll('button'),lever=hud.querySelector('input'),status=hud.querySelector('output');
  const detail=document.createElement('button');
  detail.className='crewView';hud.append(detail);
  detail.onclick=()=>{const q=getSim().tender;if(q?.phase==='ride')q.closeView=!q.closeView;};
  const launch=pick.querySelector('button'),info=pick.querySelector('div'),option=pick.querySelector('select');
  let owner,language;
  function update(s){
    const block=tenderBlock(s),b=s.own;
    if(owner!==b||language!==tr('ja','en')){
      owner=b;language=tr('ja','en');
      pick.querySelector('b').textContent=tr('搭載艇 · おまけ','Ship’s boat · extra');
      const keys=tenders(b.spec);
      option.replaceChildren(...Array.from(new Set(keys),k=>{
        const [ja,en,l,,v]=types[k],n=keys.filter(x=>x===k).length;
        return new Option(tr(ja,en)+' '+l+' m × '+n+' · '+v+' kt '+tr('推定','est.'),k);
      }));
      option.hidden=!keys.length;
      launch.textContent=tr('降ろす','Lower');
      back.textContent=tr('母船に戻る','Return to ship');
      lever.setAttribute('aria-label',tr('前後進','Ahead / astern'));
      left.textContent=tr('◀ 左舵','◀ Port');stop.textContent=tr('中立','Neutral');right.textContent=tr('右舵 ▶','Stbd ▶');
    }
    const hold=canHold(s);
    launch.disabled=!!block&&!hold;
    launch.textContent=hold?tr('停船を保持','Hold position'):tr('降ろす','Lower');
    info.textContent=block?tr(...block):tr('母船を固定 · 上限9 kt · 復路は航跡を戻ります','Parent vessel held · up to 9 kt · retraces your track');
  }
  launch.onclick=()=>{
    const s=getSim();
    if(canHold(s)){s.own.windSway=s.own.yawRate=0;update(s);return;}
    if(!launchBoat(s,option.value)){info.textContent=tr(...(tenderBlock(s)??['舷側に余地がありません','No clear water alongside']));return;}
    s.tender.waiting=true;ready();panel.close();lever.value=0;hud.showModal();
  };
  function home(){const s=getSim();if(s.tender?.failed)delete s.tender;else recall(s);}
  hud.oncancel=e=>{e.preventDefault();home();};back.onclick=home;
  hud.addEventListener('keydown',e=>e.stopPropagation());
  lever.oninput=()=>{const q=getSim().tender;if(q?.phase==='ride')q.throttle=+lever.value/100;};
  stop.onclick=()=>{const q=getSim().tender;lever.value=0;if(q)q.throttle=q.helm=0;};
  for(const [btn,k] of [[left,-1],[right,1]]){
    btn.onpointerdown=e=>{if(e.isTrusted)btn.setPointerCapture(e.pointerId);const q=getSim().tender;if(q?.phase==='ride')q.helm=k;};
    btn.onpointerup=btn.onlostpointercapture=btn.onpointercancel=()=>{const q=getSim().tender;if(q)q.helm=0;};
  }
  return (s,dt)=>{
    if(panel.open)update(s);
    const q=s.tender;
    if(!q){if(hud.open)hud.close();return false;}
    if(!document.hidden&&!q.waiting)tenderStep(s,Math.min(dt,.2));
    const alarm=weatherLimit(s)||q.dist>1200;
    back.classList.toggle('urgent',alarm);
    for(const btn of [back,left,right,stop,lever])btn.disabled=q.phase!=='ride';
    if(!s.tender)hud.close();
    const stage=davitLabel(q),tag=q.failed?tr('艇を読み込めません','Boat unavailable'):q.waiting?tr('準備中','Preparing'):stage?tr(...stage):'';
    if(q.failed)back.disabled=false;
    hud.classList.toggle('handling',q.phase!=='ride');
    detail.hidden=q.phase!=='ride';
    detail.textContent=q.closeView?tr('後方視点','Chase view'):tr('操艇者を見る','View crew');
    const data=q.phase==='ride'?(q.speed/KNOT).toFixed(1)+' kt　'+Math.round(q.dist)+' m':tr(...types[q.key].slice(0,2))+' '+q.spec.length+' m';
    status.textContent=tr('搭載艇 · 推定','Ship’s boat · est.')+'　'+data+'　'+(tag||(alarm?tr('母船へ戻ってください','Return to ship'):q.warning?tr(...q.warning):tr('上で前進・下で後進','Up ahead · down astern')));
    return true;
  };
}

export function tenderView(T,scene){
  let loading,assets,boat,rig,arms,cradles,painter,shelf,access,operator;
  const root=new T.Group(),up=new T.Vector3(0,1,0);
  scene.add(root);root.visible=false;
  function prepare(asset){
    assets=new Map();
    const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    asset.traverse(o=>{
      if(!o.isMesh)return;
      o.material.dispose();o.material=paint;assets.set(o.name,o);
    });
    rig=new T.Group();root.add(rig);
    function part(k){
      const m=assets.get(k).clone();rig.add(m);return m;
    }
    shelf=part('shelf');access=part('access');painter=part('painter');
    operator=part('operator');
    cradles=[-1,1].map(sign=>({sign,stand:part('cradle'),strap:part('strap')}));
    arms=[-1,0,1].map(sign=>({sign,mount:part('davitBase'),jib:part('jib'),ram:part('ram'),falls:part('falls'),hook:part('hook')}));
  }
  return (q,camera)=>{
    root.visible=!!q&&!!assets;
    if(!q)return;
    if(!assets&&!loading&&!q.failed){
      loading=scene.userData.decodeLandmark(TENDER_GLB).then(prepare)
        .catch(()=>{q.failed=true;assets=null;}).finally(()=>loading=null);
    }
    if(!assets)return;
    q.waiting=false;
    const b=q.base,L=q.spec.length,p=davitPose(q);
    const kind=q.key==='sport'?'rib':q.key;
    if(boat?.name!==kind){
      if(boat)root.remove(boat);
      boat=assets.get(kind);root.add(boat);
    }
    const y=q.y+p.detach*.042*Math.sin(q.clock*2);
    const pitch=(q.speed*.004+.006*Math.sin(q.clock*1.48))*p.detach;
    const roll=(.013*Math.sin(q.clock*2.3)-.07*q.turn)*p.detach;
    boat.position.set(q.x,y,q.z);boat.rotation.set(pitch,-q.heading,roll,'YXZ');
    rig.position.set(b.sx,b.y,b.sz);rig.rotation.y=-b.h;rig.scale.x=q.dir;
    shelf.scale.z=(L+3.4)/10.4;access.position.z=L*.5+.49;
    operator.position.z=access.position.z-.12;
    operator.rotation.y=.13+.24*p.detach;
    operator.position.x=.97*(1-Math.cos(operator.rotation.y));
    for(const {sign,stand,strap} of cradles){
      stand.position.z=strap.position.z=sign*.29*L;
      strap.visible=p.single&&p.lash>0;
      strap.scale.y=p.lash;
    }
    for(const {sign,mount,jib,ram,falls,hook} of arms){
      const active=(sign===0)===p.single;
      mount.visible=jib.visible=ram.visible=falls.visible=hook.visible=active;
      if(!active)continue;
      const z=sign*.29*L;
      mount.position.z=z;
      jib.position.set(.77,1,z);jib.rotation.z=-p.angle;
      ram.position.set(.515,.21,z-.23);
      const delta=new T.Vector3(.77+2.59*Math.sin(p.angle),1+2.59*Math.cos(p.angle),z-.23).sub(ram.position);
      ram.scale.y=delta.length();ram.quaternion.setFromUnitVectors(up,delta.normalize());
      hook.position.set(p.tipX,p.hookY-b.y,z);
      falls.position.set(p.tipX,p.hookY+.4-b.y,z);
      falls.scale.y=p.tipY-p.hookY-.4;
    }
    painter.visible=p.painter>0;
    if(painter.visible){
      painter.position.set(1.32,.39,-4.87*shelf.scale.z);
      const span=new T.Vector3(p.tipX,y+.69-b.y,-L*.445).sub(painter.position);
      painter.scale.y=span.length()*p.painter;painter.quaternion.setFromUnitVectors(up,span.normalize());
    }
    // Blend the deck view into the follow camera only after the hooks clear.
    const free=q.phase==='ride'||q.phase==='back',a=q.heading-.51*q.dir,d=Math.max(11,L*1.7);
    const follow=free?1:p.away;
    const aspect=Math.max(.35,camera.aspect);
    const range=Math.max(10.9,(L+5.7)*.65/aspect);
    const lead=range*.34,side=q.dir*(3.55+range);
    const eyeX=b.sx+side*Math.cos(b.h)-lead*Math.sin(b.h);
    const eyeZ=b.sz+side*Math.sin(b.h)+lead*Math.cos(b.h);
    const blend=(a,b)=>a+(b-a)*follow;
    camera.position.set(blend(eyeX,q.x-d*Math.sin(a)),blend(b.y+range*.39+y*.45,y+d*.53+1.6),blend(eyeZ,q.z+d*Math.cos(a)));
    camera.fov=49;camera.near=.11;
    if(q.closeView&&q.phase==='ride'){
      // View the helm from the starboard side. Leave room for the console and both crew.
      const rad=q.heading+1.41,range=Math.max(2.8,2.65/aspect);
      const offset=({launch:.66,work:1.50,shuttle:1.15})[kind]||0;
      const x=q.x+offset*Math.sin(q.heading),z=q.z-offset*Math.cos(q.heading);
      camera.position.set(x+range*Math.sin(rad),y+(offset?1.77:1.54+range*.29),z-range*Math.cos(rad));
      camera.fov=38;
      camera.lookAt(x,y+(offset?1.45:1.23),z);
      return;
    }
    camera.lookAt(blend(b.sx+q.dir*3.55*Math.cos(b.h),q.x),blend(b.y*.67+1.16+y*.57,y+1.1),blend(b.sz+q.dir*3.55*Math.sin(b.h),q.z));
  };
}
