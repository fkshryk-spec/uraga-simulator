import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {handlingPhase} from './line-handlers.js';

// Loaded on approach only, shared geometry across both pairs of line handlers.
export async function crewModel(T,{readPack}){
  const bytes=Uint8Array.from(atob(await readPack(CREW_GLB)),ch=>ch.charCodeAt(0));
  const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return rigCrew(T,(await new GLTFLoader().parseAsync(data,'')).scene);
}

export function rigCrew(T,source){
  const v=(...p)=>new T.Vector3(...p),up=v(0,1,0);
  const root=new T.Group(),parts=new Map(),material=new T.MeshLambertMaterial({vertexColors:true});
  const dynamic=[];
  root.name='係留作業員・船上と岸上';
  source.traverse(mesh=>{
    if(!mesh.isMesh)return;
    mesh.geometry.computeVertexNormals();
    parts.set(mesh.name,mesh.geometry);
    mesh.material.dispose();
  });
  function add(parent,name,flex=false){
    const geometry=parts.get(name);
    if(!geometry)throw Error('Crew GLB missing '+name);
    const obj=new T.Mesh(flex?geometry.clone():geometry,material);
    obj.name=name;parent.add(obj);
    if(flex){
      dynamic.push(obj.geometry);
      obj.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
      obj.geometry.attributes.normal.setUsage(T.DynamicDrawUsage);
    }
    return obj;
  }
  // Analytical two-link bend. Pole fixes the side of each knee and elbow,
  // independent of the camera, roll, time multiplier and playback direction.
  function joint(a,b,first,second,pole){
    const axis=b.clone().sub(a),d=Math.max(.0001,axis.length());
    axis.divideScalar(d);
    const u=(d*d+first*first-second*second)/(2*d);
    const height=Math.sqrt(Math.max(0,first*first-u*u));
    return a.clone().addScaledVector(axis,u).addScaledVector(pole.addScaledVector(axis,-pole.dot(axis)).normalize(),height);
  }
  function orient(obj,p,q){
    obj.position.copy(p);
    obj.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize());
  }
  const shadowGeo=new T.PlaneGeometry(.64,.48).rotateX(-Math.PI/2);
  const map=new Uint8Array(32*32*4);
  for(let i=0;i<1024;i++){
    const x=((i%32)-15.5)/16,z=(Math.floor(i/32)-15.5)/16;
    map.set([255,255,255,Math.round(130*Math.max(0,1-x*x-z*z)**2)],i*4);
  }
  const contact=new T.DataTexture(map,32,32);
  contact.magFilter=T.LinearFilter;contact.needsUpdate=true;
  const shadowMat=new T.MeshBasicMaterial({transparent:true,map:contact,color:0x132035,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  function person(land){
    const obj=new T.Group(),role=land?'Quay':'Deck';obj.name=role;root.add(obj);
    const hips=add(obj,'TrouserSeat'),vest=add(obj,role+'Vest'),head=add(obj,role+'Helmet');
    const limbs=[-1,1].map(sign=>{
      const upper=add(obj,role+'Sleeve'),cuff=add(obj,role+'Cuff'),hand=add(obj,'Glove');
      const thigh=add(obj,'Thigh'),shin=add(obj,'Shin'),boot=add(obj,'Boot');
      thigh.scale.x=hand.scale.x=sign;
      const contactShadow=new T.Mesh(shadowGeo,shadowMat);obj.add(contactShadow);
      return {sign,thigh,shin,boot,upper,cuff,hand,contactShadow};
    });
    return function pose(base,front,p,t,grips){
      obj.position.copy(base);
      obj.rotation.y=Math.atan2(front.x,front.z);
      const a=land?p.receive:p.reach,low=land?a*p.down:0;
      const lean=.055+a*(land?.26:.20)+low*.36;
      const shift=Math.sin(t)*.007;
      hips.position.set(shift,.888-.065*a-.095*low,-.05*a-.045*low);
      vest.position.copy(hips.position);vest.rotation.set(lean,.026*Math.sin(t*.5),.011*Math.cos(t));
      const torso=(x,y,z)=>v(x,y,z).applyQuaternion(vest.quaternion).add(vest.position);
      head.position.copy(torso(0,.528,.016));
      head.rotation.set(.115+.2*a+.275*low,.095*Math.sin(t*.82)*(1-a),-.013);
      for(const {sign:s,thigh,shin,boot,upper,cuff,hand,contactShadow} of limbs){
        const foot=v(s*.17,0,s*.084);
        boot.position.copy(foot);boot.rotation.y=s*.14;
        contactShadow.position.copy(foot).add(v(0,.012,.046));
        const hip=hips.position.clone().add(v(s*.099,0,0));
        const ankle=foot.clone().add(v(0,.106,0));
        const knee=joint(ankle,hip,.38,.429,v(.08*s,0,1));
        orient(thigh,knee,hip);orient(shin,ankle,knee);
        const shoulder=torso(.204*s,.457,0);
        const grip=v(s*.236,.799+shift,.16+s*.035);
        const aim=grips[s<0?0:1].clone().sub(base).applyQuaternion(obj.quaternion.clone().invert());
        grip.lerp(aim,a);
        const elbow=joint(shoulder,grip,.32,.35,v(s*.55,-.42,-.64));
        const wrist=grip.clone().lerp(elbow,.217);
        orient(upper,elbow,shoulder);orient(cuff,wrist,elbow);orient(hand,grip,wrist);
        // The palm encloses the centre of the same strand used by the rope.
        hand.rotateY(-s*(1-a)*1.04);
      }
    };
  }

  const template=parts.get('Hawser44').attributes.position,rows=81;
  const rings=Array.from({length:rows},()=>[]);
  for(let i=0;i<template.count;i++)rings[Math.round(template.getY(i)*(rows-1))].push(i);
  function strand(){
    const obj=add(root,'Hawser44',true);
    const points=Array.from({length:rows},()=>v());
    const pos=obj.geometry.attributes.position;
    return function draw(scale,curve){
      for(let j=0;j<rows;j++)curve(j/(rows-1),points[j]);
      // Parallel transport along the line prevents roll flips on steep leads.
      const right=v(),normal=v(),dir=v();
      for(let j=0;j<rows;j++){
        dir.subVectors(points[Math.min(rows-1,j+1)],points[Math.max(0,j-1)]).normalize();
        if(!j)right.crossVectors(dir,Math.abs(dir.y)<.98?up:v(1,0,0)).normalize();
        else right.addScaledVector(dir,-right.dot(dir)).normalize();
        normal.crossVectors(right,dir);
        const p=points[j];
        for(const i of rings[j]){
          const dx=template.getX(i)*scale,dz=template.getZ(i)*scale;
          pos.setXYZ(i,p.x+dx*right.x+dz*normal.x,p.y+dx*right.y+dz*normal.y,p.z+dx*right.z+dz*normal.z);
        }
      }
      pos.needsUpdate=true;obj.geometry.computeVertexNormals();obj.geometry.computeBoundingSphere();
    };
  }
  const stations=[0,1].map(()=>({deck:person(false),land:person(true),line:strand(),eye:strand(),serving:add(root,'Serving')}));
  const hardware=root.children.filter(obj=>obj.isMesh);
  const local=(p,b)=>v(p.x-b.x,p.y,p.z-b.z);
  function update(sim,face,ends,day){
    root.visible=!!face;if(!face)return;
    const b=sim.own,n=v(face.edge.nx,0,face.edge.nz),f=v(Math.sin(b.heading),0,-Math.cos(b.heading));
    const across=v(-Math.cos(b.heading)*face.side,0,-Math.sin(b.heading)*face.side);
    root.position.set(b.x,0,b.z);
    material.emissive.setRGB(.026,.029,.032).multiplyScalar(1-day*.74);
    for(const [k,obj] of hardware.entries())obj.visible=!!sim.mooring&&k<ends.length*3;
    for(const [i,pair] of ends.entries()){
      const p=handlingPhase(sim,i),{deck,land,line,eye,serving}=stations[i];
      // Ready the deckhand before the line becomes visible at the two bitts.
      if(sim.tieSince!=null){
        const elapsed=sim.time-sim.tieSince-1.5;
        if(elapsed<1)p.reach=T.MathUtils.smoothstep(elapsed,-1.1,0);
      }
      const walk=f.clone().multiplyScalar(i?1:-1);
      const ship=local(pair.ship,b),post=local(pair.shore,b);
      const deckStep=across.clone().multiplyScalar(.34).addScaledVector(walk,.71);
      const pierStep=n.clone().multiplyScalar(-.35).addScaledVector(walk,.76);
      const deckBase=ship.clone().add(deckStep).addScaledVector(up,-.36);
      const pierBase=post.clone().add(pierStep).addScaledVector(up,-.42);
      const forward=deckStep.clone().negate().normalize(),ashore=pierStep.clone().negate().normalize();
      const side=d=>v(d.z,0,-d.x);
      const hands=(at,dir,r)=>[-r,r].map(dx=>at.clone().addScaledVector(side(dir),dx));
      const raise=T.MathUtils.smoothstep(p.reach,0,1);
      const from=deckBase.clone().addScaledVector(forward,.16+raise*(.409+.051*p.send)).addScaledVector(up,.8+raise*(.2+.117*p.send));
      const receive=pierBase.clone().addScaledVector(ashore,.594).addScaledVector(up,1.055);
      const scale=b.spec.coastal499?1:52/44;
      const radius=.26*scale;
      // Open the soft eye at the receiver, pass it over the cap, then lower it
      // around the narrower post. The outer edge of the loop follows the gloves.
      const open=T.MathUtils.smoothstep(p.send,.7,1),lift=T.MathUtils.smoothstep(p.down,.02,.43);
      const seat=T.MathUtils.smoothstep(p.down,.43,.98);
      const ringR=.076+.102*open+.216*lift+seat*(radius-.394);
      const centre=receive.clone().addScaledVector(ashore,.162).lerp(post,lift);
      centre.y=post.y+.635-.056*lift-.579*seat;
      const axis=ship.clone().sub(centre);axis.y=0;axis.normalize();
      // Roll the eye outward, grasping the arc facing the quay worker.
      const target=centre.clone().addScaledVector(ashore,-ringR*.935);
      target.y-=.028*lift;
      deck(deckBase,forward,p,sim.time*1.83+i,hands(from,forward,.068));
      land(pierBase,ashore,p,sim.time*1.56+i+.5,hands(target,ashore,Math.max(.064,ringR*.33)));
      if(!sim.mooring)continue;
      const tip=from.clone().addScaledVector(forward,.076).lerp(centre,p.send);
      tip.y+=4*p.send*(1-p.send)*.84;
      const perp=side(axis);
      const spread=.82*(1-open)+.156*open;
      eye(scale,(t,pos)=>{
        const theta=spread+t*(Math.PI*2-2*spread);
        pos.copy(tip).addScaledVector(axis,ringR*Math.cos(theta)).addScaledVector(perp,ringR*Math.sin(theta));
      });
      const end=tip.clone().addScaledVector(axis,ringR*Math.cos(spread));
      orient(serving,end,end.clone().add(axis));serving.scale.set(.91*scale,scale,.91*scale);
      const lead=ship.clone().lerp(end,.10).lerp(from,p.reach*T.MathUtils.smoothstep(p.send,0,.12));
      const sag=Math.min(.2,.015*lead.distanceTo(end));
      const inland=(lead.x-end.x)*face.edge.nx+(lead.z-end.z)*face.edge.nz;
      line(scale,(t,pos)=>{
        if(t<=.10){pos.lerpVectors(ship,lead,t*10);return;}
        const q=(t-.10)/.90;
        pos.lerpVectors(lead,end,q);pos.y-=4*sag*q*(1-q);
        if(p.send>=1)pos.y=Math.max(pos.y,Math.min(post.y-.27-Math.max(0,(1-q)*inland-1)*.2,lead.y+4*q));
      });
    }
  }
  return {root,update,dispose(){
    root.removeFromParent();
    for(const geometry of [...parts.values(),...dynamic])geometry.dispose();
    material.dispose();shadowGeo.dispose();shadowMat.dispose();contact.dispose();
  }};
}
