// Original Blender meshes. The light halos and drifting smoke use colour and
// scale only. Never place actual vessel traffic in this exercise.
import {shipHeight} from './ship-height.js';
// Midships freeboards match the visible models in scripts/fleet_models.py.
// The exact ladder, lookout and signal halyard positions are estimates.
const deckLevels={
  coastal499:2.15,box499:2.35,oil499:1.83,cement499:2.25,container:9.3,container364:13.7,container400:16.5,
  roro:7.6,cable:4.6,tanker:8,izu118:6.45,cargoFerry121:8.2,ferry73:6.3,ropax:7.2,ferry144:9.9,ferry145:10.32,ferry199:13.4,
  ferry224:12.2,pleasure:1.1,escort:5.65,escort133:5.48,escort150:5.6,escort161:5.8,escort197:11.6,escort248:11.6,
  escort190:8.6,lng:15.1,bulk190:5.49,cape290:6.5,pctc:9.5
};
export function rescueView(T,scene,load){
  const root=new T.Group();scene.add(root);root.name='Recovery drill';
  const parts=new Map();
  let request,ready=false,failed=false,tag;
  let dummy,ring,marker,flag,signals,flash,lamp,search,watch,stairs,smoke;
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  function add(name,color,opacity=1){
    const mat=color==null?paint:new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide});
    const obj=new T.Mesh(parts.get(name),mat);obj.name=name;root.add(obj);return obj;
  }
  function init(model){
    model.traverse(o=>{if(o.isMesh){parts.set(o.name,o.geometry);o.material.dispose();}});
    for(const name of ['FloatDummy','FloatRing','Marker','Oscar','Light','Beam','Lookout','Steps']){
      if(!parts.has(name))throw Error('Missing exercise equipment');
    }
    dummy=add('FloatDummy');ring=add('FloatRing');marker=add('Marker');flag=add('Oscar');
    signals=[add('Light',0xff3526),add('Light',0xff3526)];
    flash=add('Light',0xfff3b3);lamp=add('Light',0xffc74d);
    search=add('Beam',0xfff2b8,.42);
    const beam=search.geometry=search.geometry.clone(),p=beam.getAttribute('position'),uv=[];
    for(let i=0;i<p.count;i++)uv.push(.5+.5*p.getX(i),.5+.66*p.getZ(i));
    beam.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d'),falloff=ctx.createRadialGradient(64,64,0,64,64,63);
    falloff.addColorStop(0,'#fff');falloff.addColorStop(.58,'#888');falloff.addColorStop(1,'#000');
    ctx.fillStyle=falloff;ctx.fillRect(0,0,128,128);
    search.material.alphaMap=new T.CanvasTexture(canvas);search.material.side=T.FrontSide;
    for(const o of [ring,dummy,marker])o.material=paint.clone();
    watch=add('Lookout');stairs=add('Steps');
    smoke=Array.from({length:13},()=>add('Light',0xff7c30,.3));ready=true;
  }
  function update(sim,camera,day){
    const b=sim.own,r=sim.rescue;
    root.visible=false;
    if(tag)tag.hidden=true;
    if(!r||r.done||sim.cover)return false;
    if(!request)request=load().then(init).catch(()=>{failed=true;});
    if(!ready){r.modelMissing=failed;return !failed;}
    if(!r.mark)return false;
    const t=r.age,night=day<.34,sign=r.sign,sp=b.spec,L=sp.length,B=sp.beam;
    const dx=Math.cos(b.heading),dz=Math.sin(b.heading);
    const deck=deckLevels[r.cfg.ship]??Math.min(17,B*.41);
    const h=shipHeight(sp).height??B;
    root.visible=true;
    const q=Math.min(1,t/.88);
    const deploy=(obj,p,lag,wobble)=>{
      const f=Math.min(1,Math.max(0,t-lag)/.86),wave=.07*Math.sin(2*t+wobble);
      obj.visible=t>=lag;
      obj.position.set(p.x-(1-f)*sign*3.1*Math.cos(r.heading),.12+wave+(1-f)*(deck+.6)+4*f*(1-f),
        p.z-(1-f)*sign*3.1*Math.sin(r.heading));
      obj.rotation.z=.105*Math.sin(t*1.8+wobble);
      obj.rotation.y=.15*Math.sin(t*.51+wobble);
    };
    deploy(dummy,r.dummy,0,0);deploy(ring,r.ring,.24,.6);deploy(marker,r.marker,.34,1.4);
    const on=Math.sin(4.3*t)>.06;
    const distance=camera.position.distanceTo(ring.position);
    flash.position.copy(ring.position);flash.position.x+=.52;flash.position.y+=.36;
    flash.scale.setScalar(Math.min(1.37,.145+.0015*distance));flash.visible=on&&t>1.1;
    lamp.position.copy(marker.position);lamp.position.y+=.82;
    lamp.scale.setScalar(Math.min(2.2,.16+distance*.003));lamp.visible=night&&on&&t>1.2;
    smoke.forEach((s,i)=>{
      const f=(i/13+t*.13)%1;
      s.visible=!night&&t>1.3+f*6;
      if(!s.visible)return;
      const wind=sim.feed.weather;
      const a=wind.from*Math.PI/180,spread=.24+f*1.13;
      s.position.set(marker.position.x-1.5*wind.wind*f*Math.sin(a)+f*.46*Math.cos(3*t+i),
        .95+5.7*f,marker.position.z+1.5*wind.wind*f*Math.cos(a)+.42*f*Math.sin(i+t));
      s.scale.set(spread,1.4*spread,spread);s.material.opacity=.42*(1-f);
    });
    const side=r.separated?Math.sign(r.metrics.side)||sign:sign;
    const station=(o,off,high,along=0)=>{
      o.position.set(b.x+off*dx+along*dz,high,b.z+off*dz-along*dx);
      o.rotation.y=-b.heading;
    };
    const bridge=sp.bridgeView?.[0]??-.27*L,foot=sp.bridgeView?.[1]??.54*h,flagTop=Math.max(foot+3,h*.83);
    station(flag,0,flagTop,bridge);
    if(flag.userData.hull!==r.cfg.ship){
      flag.userData.hull=r.cfg.ship;
      const mast=parts.get('Oscar').clone(),y=mast.getAttribute('position');
      for(let i=0;i<y.count;i++)if(y.getY(i)<0)y.setY(i,foot-flagTop-.5);
      if(flag.geometry!==parts.get('Oscar'))flag.geometry.dispose();
      flag.geometry=mast;flag.scale.set(1,1,1);
    }
    flag.visible=!night;flag.rotation.y+=Math.PI*.21;
    signals.forEach((o,i)=>{
      station(o,0,flagTop+i*1.85,bridge);
      o.visible=night&&on;o.scale.setScalar(.41);
    });
    station(stairs,side*(.5*B+.13),.12);stairs.rotation.y+=Math.PI/2;stairs.scale.y=deck;
    station(watch,side*(B*.46),deck+.01,.85);
    watch.rotation.y=Math.atan2(watch.position.x-r.dummy.x,watch.position.z-r.dummy.z);
    search.visible=night&&!!r.search&&q>=1;
    search.position.set(r.dummy.x+6*Math.sin(t*.87),.22,r.dummy.z+3.2*Math.cos(t*.87));
    search.scale.set(5.4,1,6.8);
    for(const o of [ring,dummy,marker]){
      const near=search.visible?Math.max(0,1-o.position.distanceTo(search.position)/6.2):0;
      o.material.emissive.setRGB(.35*near,.18*near,.065*near);
    }
    if(!tag){
      tag=document.createElement('output');tag.id='exerciseTarget';
      tag.style.cssText='position:fixed;z-index:5;pointer-events:none;transform:translate(-50%,-100%);padding:3px 7px;border-radius:6px;background:#041b28c9;border-bottom:2px solid #ffb447;color:#fff4cf;font:600 13px/1.4 var(--type)';
      document.body.append(tag);
    }
    const ndc=dummy.position.clone().project(camera);
    tag.hidden=distance<24||ndc.z<0||ndc.z>1||Math.abs(ndc.x)>.92||Math.abs(ndc.y)>.85;
    if(!tag.hidden){
      tag.textContent=(document.documentElement.lang==='en'?'Dummy ':'人形 ')+Math.round(r.metrics.distance)+' m';
      tag.style.left=(50+50*ndc.x)+'vw';tag.style.top='calc('+(50-50*ndc.y)+'dvh - 14px)';
    }
    return false;
  }
  return update;
}
