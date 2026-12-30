import {northLand,isLand,nearestShore} from './north-land.js';
import {shape,clamp,rad,offset,polar,move,kt} from './north-voyage.js';
import {floes,weatherGlass} from './north-effects.js';
import {waterfront} from './north-quays.js';
import {ports} from './north-routes.js';

export async function newScene(T,tools,canvas,glass,start){
  const {makeBoat,readPack,environment,wake}=tools;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.55,38500);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  scene.fog=new T.FogExp2(0xaccedf,.00012);
  const env=environment(scene,null,{bounds:[-1,-1,1,1],polygons:[]}),u=env.uniforms;
  const sun=new T.DirectionalLight(0xffeed6,2.2),hemi=new T.HemisphereLight(0xedf6ff,0x7892aa,1.68);
  scene.add(sun,hemi);
  const extent=start.ship.length*.69+12;
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,far:950});
  sun.shadow.normalBias=extent*.003;
  const land=northLand(T,scene),glassFX=weatherGlass(glass);
  const iceDraw=polar(start.region)?floes(T,scene,env.water):null;
  const runtime=(await readPack(tools.runtime))(T,{readPack}),ctx={...tools,...runtime,scene};
  const fleet=await (await readPack(tools.fleet))(T,ctx);
  let pier=null,berthing=false,closed=false,breakerModel;
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const surface=runtime.loadSurface();
  const snow={value:0},icing={value:0},side={value:0};
  function coat(material){
    if(material.userData.frosted)return;
    material.userData.frosted=true;
    const compile=material.onBeforeCompile;
    material.onBeforeCompile=function(shader,...rest){
      compile.call(this,shader,...rest);
      Object.assign(shader.uniforms,surface,{snowCover:snow,windIce:icing,upwind:side});
      shader.vertexShader='varying vec3 objectPos,objectNorm;\n'+shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nobjectPos=position;objectNorm=normal;');
      shader.fragmentShader=`varying vec3 objectPos,objectNorm;
        uniform float snowCover,windIce,upwind,marineReady;
        uniform sampler2D marineAtlas;
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 pos=objectPos;
        vec2 panel=abs(objectNorm.y)>.6?pos.xz:vec2(pos.x+pos.z,-pos.y);
        vec3 grain=texture2D(marineAtlas,fract(panel/12.)*.445+.024).rgb;
        diffuseColor.rgb*=mix(vec3(1.),clamp(grain*.45+.78,.8,1.1),marineReady);
        float frost=smoothstep(.32,.72,objectNorm.y)*snowCover;
        float rim=max(-objectNorm.z,upwind*objectNorm.x);
        frost+=windIce*smoothstep(.25,.8,rim)*(.75+.19*cos(pos.x*3.1+pos.z));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.91,.98),clamp(frost,0.,.95));
      `);
    };
    material.needsUpdate=true;
  }
  coat(mat);
  if(polar(start.region)){
    runtime.decode(BREAKER_MODEL,readPack).then(model=>{
      model.traverse(o=>{if(o.isMesh){o.geometry.computeVertexNormals();o.material.dispose();o.material=mat;o.castShadow=true;o.receiveShadow=true;if(closed)o.geometry.dispose();}});
      breakerModel=model;
    }).catch(e=>console.warn('Icebreaker detail',e));
  }
  function nearPort(s){
    if(berthing||!ports.some(p=>p.region===s.region&&offset(s,p).d<34000))return;
    berthing=true;
    readPack(tools.harbor).then(open=>open(T,ctx)).then(async kit=>{
      let atlantic;
      if(!closed&&s.region==='cu'&&typeof ATLANTIC_GLB!=='undefined'){
        try{atlantic=await runtime.decode(ATLANTIC_GLB,readPack);}
        catch(e){console.warn('Atlantic harbour detail',e);}
      }
      if(closed){
        kit.dispose();atlantic?.traverse(o=>{if(o.isMesh){o.material.dispose();o.geometry.dispose();}});
      }else pier=waterfront(T,scene,{...ctx,fleet,paint:mat,atlantic},kit,coat);
    }).catch(e=>console.warn('Harbour detail',e));
  }
  let bridge=false,yaw=start.region==='fk'?.59:start.region==='is'?-.56:-.85,pitch=.30,zoom=1.53,look=0,tilt=0,drag;
  // Open on the seaward side so each departure shows its own terminal.
  // This sets the initial view only. The first drag takes over immediately.
  if(start.id?.startsWith('gulf-')&&start.at===0){
    const offshore=start.id.startsWith('gulf-loop-');
    const shore=offshore?null:nearestShore(start.lon,start.lat,2500);
    // The floating buoy would otherwise be hidden by the aft deckhouse.
    if(offshore){yaw=1.40;pitch=.66;zoom=1.26;}
    if(shore){
      const side=((offset(start,shore).heading-start.heading+540)%360-180)*rad;
      yaw=clamp(side,-2.21,2.21);
      pitch=.32;
    }
  }
  const controls=new AbortController(),signal=controls.signal;
  canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);},{signal});
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];
    if(bridge){look+=dx*.006;tilt=clamp(tilt+dy*.004,-.6,.7);}
    else{yaw+=dx*.006;pitch=clamp(pitch+dy*.004,.075,1.44);}
  },{signal});
  canvas.addEventListener('lostpointercapture',()=>drag=null,{signal});
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(.001*e.deltaY),.67,13);},{signal,passive:false});
  const vessels=new Map(),wakeBoat=wake(scene,u);
  const cable=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xe1bd86}));
  cable.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(33),3));
  cable.frustumCulled=false;scene.add(cable);
  function towLine(pair){
    const ends=pair.map(({boat,length},i)=>boat.localToWorld(new T.Vector3(0,Math.min(length*.046,8),length*(i?-.47:.45))));
    const attr=cable.geometry.attributes.position;
    for(let j=0;j<attr.count;j++){
      const t=j/(attr.count-1),p=ends[0].clone().lerp(ends[1],t);
      attr.setXYZ(j,p.x,p.y-5*t*(1-t),p.z);
    }
    attr.needsUpdate=true;cable.visible=true;
  }
  const own={x:0,z:0,spec:start.ship};
  function show(key,spec,x,z,angle,time,isOwn=false){
    let rec=vessels.get(key);
    const style=shape(spec);
    if(!rec){
      const boat=makeBoat(style,spec.length,spec.beam);
      const body=boat.children[0];body.material=mat;body.castShadow=isOwn;body.receiveShadow=true;
      boat.userData.length=spec.length;
      rec={boat,body,style};vessels.set(key,rec);scene.add(boat);
    }
    const {boat,body}=rec;
    if(style==='icebreaker'&&breakerModel&&!rec.loaded){
      const copy=breakerModel.clone();copy.scale.copy(body.scale);boat.add(copy);body.visible=false;rec.loaded=true;
    }else if(style!=='icebreaker')fleet.apply(boat,isOwn?null:Math.hypot(x,z));
    const h=angle*rad,mt=env.motion(x,z,time,spec.length,h);
    boat.visible=true;boat.position.set(x,mt.y,z);
    const roll=isOwn?start.heel*rad:0;
    boat.rotation.set(mt.pitch,-h,mt.roll+roll,'YXZ');
    return boat;
  }
  const kind=start.region==='is'?'fishing':start.region==='fk'?'squid':'trawler';
  const ambient=[{id:kind,model:'fishing',length:31,beam:7},{id:'cargo',model:'generalCargo',length:110,beam:17},
    {id:'pleasure',model:'pleasure',length:13,beam:4}];
  const tender={id:'launch',model:'utility',length:12,beam:3.7};
  let lastWidth=0,lastHeight=0,clock=0,lastWall,started=0;
  function draw(s,track,w,ice,now){
    const W=canvas.clientWidth,H=canvas.clientHeight;
    if(!W||!H)return;
    if(lastWidth!==W||lastHeight!==H){
      camera.aspect=W/H;camera.updateProjectionMatrix();renderer.setSize(W,H,false);lastWidth=W;lastHeight=H;
    }
    if(!s.paused)clock+=Math.min(.2,now-(lastWall??now))*Math.min(4,Math.sqrt(s.rate));
    lastWall=now;
    const time=clock;
    const h=s.heading*rad,len=s.ship.length,thick=ice?.conc??0;
    const near=ports.some(p=>p.region===s.region&&offset(p,s).d<2700);
    const calm=(near?.31:1)*(1-.078*thick);
    env.setWind(w.windMS*calm,w.wave*calm,w.waveDir);
    env.updateSky(s.epoch,s);
    const light=u.sunVector.value;
    const day=clamp((light.y+.115)*3.9,.055,1);
    const wet=clamp(w.precip/3,0,1),veil=clamp(1-w.visibility/12500,0,1);
    env.setDaylight(day);u.cloudCover.value=w.cloud*.01;
    u.solarDir.value.copy(light);u.veil.value=veil;u.shower.value=wet;
    u.extraHaze.value=Math.max(0,2.8/w.visibility-.00021);
    u.weatherFog.value.set(.66*day+.055,.70*day+.09,.71*day+.13);
    scene.fog.color.setRGB(.1+.62*day,.15+.68*day,.2+.72*day,T.SRGBColorSpace);
    scene.fog.density=Math.max(.000067,1.72/w.visibility);
    sun.position.set(light.x,Math.max(.10,light.y),light.z).multiplyScalar(380);
    sun.intensity=.12+day*2.48*(1-.68*w.cloud*.01)*(1-.92*veil);
    hemi.intensity=.39+1.52*day;
    snow.value=s.snow;icing.value=s.icing;side.value=Math.sin(w.windDir*rad-h);
    land.update(s.lon,s.lat,s.snow);
    nearPort(s);pier?.draw(s,time);
    for(const {boat} of vessels.values())boat.visible=false;
    const self=show('own',s.ship,0,0,s.heading,time,true);
    cable.visible=false;
    own.heading=h;own.speed=s.speed*kt;
    if(ice){
      iceDraw(s,ice,time);
      const pair=[];
      for(const [k,v] of ice.ships.entries()){
        if(v.own){pair.push({boat:self,length:v.length});continue;}
        const pos=track.position(s.at+v.offset),d=offset(s,pos);
        const onTrack=s.pilot&&!s.rejoining;
        let x=onTrack?d.x:v.offset*Math.sin(h),z=onTrack?d.z:-v.offset*Math.cos(h);
        x+=Math.cos(h)*v.side;z+=Math.sin(h)*v.side;
        const p=move(s,x,z);
        if(isLand(p.lon,p.lat)||Math.hypot(x,z)<Math.min(s.ship.beam+v.beam,60))continue;
        const boat=show(k+':'+v.id,v,x,z,onTrack?pos.heading:s.heading,time);
        pair.push({boat,length:v.length});
      }
      if(ice.formation==='tow'&&pair.length===2)towLine(pair);
    }
    if(!ice||s.region==='nw'&&thick<3){
      for(const [j,b] of ambient.entries()){
        if(ice&&j!==2)continue;
        // Model opposing traffic in route coordinates. Changing the player's
        // throttle cannot move a contact, even on a multi-day passage.
        const period=12800,startAt=track.stages[s.start].at;
        const distance=s.at-startAt+s.elapsed*(j===1?11:6)*kt+j*3610;
        const along=1350-distance+period*Math.floor((distance+5050)/period);
        if(Math.abs(along)>4800||s.at+along<0||s.at+along>track.length)continue;
        const routePos=track.position(s.at+along);
        const a=routePos.heading*rad,dist=225+j*126;
        const p=move(routePos,dist*Math.cos(a),dist*Math.sin(a));
        const {x,z,d}=offset(s,p);
        if(d>s.ship.beam+b.beam&&!isLand(p.lon,p.lat))show('ambient'+j,b,x,z,routePos.heading+180,time);
      }
    }
    if(s.tender&&s.done){
      if(!started)started=clock;
      const d=35+(clock-started)*3;
      if(d<1100)show('tender',tender,-d,d*.15,262,time);
    }
    const range=Math.max(60,len)*zoom*Math.max(1,.86/camera.aspect);
    const clip=bridge?1.18:clamp(range*.022,1.6,12);
    if(clip!==camera.near){camera.near=clip;camera.updateProjectionMatrix();}
    if(bridge){
      const cargo=['cargo','container','lng','bulk','tanker','crude','vlcc'].includes(s.ship.id);
      const fwd=(cargo?-.20:.32)*len;
      const height=Math.max(s.ship.id==='pleasure'?3.5:8,Math.min(68,len*(cargo?.195:.225)));
      camera.position.set(Math.sin(h)*fwd,height,-Math.cos(h)*fwd);
      camera.lookAt(camera.position.x+Math.sin(h+look)*100,height-9-tilt*100,camera.position.z-Math.cos(h+look)*100);
    }else{
      camera.position.set(-Math.sin(h+yaw)*range*Math.cos(pitch),range*Math.sin(pitch)+len*.085,
        Math.cos(h+yaw)*range*Math.cos(pitch));
      camera.lookAt(0,len*.089,0);
    }
    env.update(camera,own,time);wakeBoat(own,time);
    renderer.render(scene,camera);glassFX.draw(s,w,bridge,time);
  }
  return {draw,view:()=>{look=tilt=0;return bridge=!bridge;},wiper:glassFX.wiper,
    dispose(){
      closed=true;controls.abort();land.dispose();pier?.dispose();
      for(const {boat} of vessels.values())boat.removeFromParent();
      breakerModel?.traverse(o=>o.geometry?.dispose());
      fleet.dispose();runtime.dispose();mat.dispose();sun.shadow.dispose();
      scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose();});
      for(const t of Object.values(u))if(t.value?.isTexture)t.value.dispose();
      renderer.dispose();
    }};
}
