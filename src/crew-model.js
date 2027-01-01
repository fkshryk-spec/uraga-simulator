import {handlingPhase} from './line-handlers.js';
import {ropeSpec,workTime,ramp} from './mooring-work.js';
import {navalOutfit,navalWorkwear} from './naval-workwear.js';

// Loaded on approach only, shared geometry across both pairs of line handlers.
export async function crewModel(T,{readPack,decode}){
  return rigCrew(T,await decode(CREW_GLB,readPack));
}

export function rigCrew(T,source){
  const v=(...p)=>new T.Vector3(...p),up=v(0,1,0);
  const root=new T.Group(),parts=new Map(),material=new T.MeshLambertMaterial({vertexColors:true});
  const dynamic=[];
  const deckClothes=[],outfit=navalOutfit(T);
  let uniform=false;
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
    if(parent.name==='Deck')deckClothes.push(obj);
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
    head.scale.set(1.16,1.115,1.15);
    const limbs=[-1,1].map(sign=>{
      const upper=add(obj,role+'Sleeve'),cuff=add(obj,role+'Cuff'),hand=add(obj,'Glove');
      const thigh=add(obj,'Thigh'),shin=add(obj,'Shin'),boot=add(obj,'Boot');
      thigh.scale.x=hand.scale.x=sign;
      const contactShadow=new T.Mesh(shadowGeo,shadowMat);obj.add(contactShadow);
      return {sign,thigh,shin,boot,upper,cuff,hand,contactShadow};
    });
    return function pose(base,front,p,t,grips){
      obj.visible=!!base;
      if(!base)return;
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
      const touches=[];
      for(const {sign:s,thigh,shin,boot,upper,cuff,hand,contactShadow} of limbs){
        const walking=p.step||0;
        const foot=v(s*.17,Math.max(0,s*walking)*.058,s*(.084+walking*.19));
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
        if(grip.distanceTo(shoulder)>.665)grip.sub(shoulder).setLength(.665).add(shoulder);
        const elbow=joint(shoulder,grip,.32,.35,v(s*.55,-.42,-.64));
        const wrist=grip.clone().lerp(elbow,.217);
        orient(upper,elbow,shoulder);orient(cuff,wrist,elbow);orient(hand,grip,wrist);
        // The palm encloses the centre of the same strand used by the rope.
        hand.rotateY(-s*(1-a)*1.04);
        touches.push(grip.clone().applyQuaternion(obj.quaternion).add(base));
      }
      return touches;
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
      obj.visible=!!scale;
      if(!scale)return;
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
  let rigs,receivers,leads,winches,bitts=[];
  function winch(){
    const obj=new T.Group();obj.name='WinchAssembly';root.add(obj);
    add(obj,'WinchFoot');
    const drum=add(obj,'WinchDrum'),panel=add(obj,'WinchControl');
    const tail=strand();
    function update(pos,vec,inboard,t,end,scale,w){
      obj.visible=true;
      obj.position.copy(pos).addScaledVector(vec,2.10).addScaledVector(inboard,.11);
      obj.position.y-=.36;
      obj.rotation.y=Math.atan2(vec.x,vec.z);
      const a=T.MathUtils.clamp(scale,.77,1.3);
      obj.scale.set(a,1,a);
      const toward=new T.Vector3(vec.z,0,-vec.x).dot(inboard)>0?1:-1;
      panel.position.set(toward*.04/a,0,-.64/a);
      let take=0;
      for(const j of (end?[2,3,5]:[0,1,4]))take+=ramp(t-5*j,4.15,5.05);
      drum.rotation.y=5.07*take+2.18*ramp(t,30,32)-(w.paid||0)/(.187*a);
      const side=obj.position.clone().addScaledVector(inboard,-.18*a);
      side.y+=.436;
      const bitt=pos.clone().addScaledVector(inboard,-.077);
      tail(t>(end?11.28:1.28)?scale:0,(u,p)=>{
        p.lerpVectors(side,bitt,u);p.y-=.12*u*(1-u);
      });
      return obj.position.clone().addScaledVector(vec,-.64).addScaledVector(inboard,.04).addScaledVector(up,.964);
    }
    return {update,hide(){obj.visible=false;tail(0);}};
  }
  // Four rollers use the same turned, collared profile as the serving.
  // The local Z axis points inboard. All measurements below are metres.
  const steel=new T.MeshLambertMaterial({color:0x546775});
  function doubleBitt(){
    const obj=new T.InstancedMesh(parts.get('Serving'),steel,4),p=new T.Object3D();
    obj.name='Deck bitts';root.add(obj);
    for(let i=0;i<4;i++){
      p.position.set(0,i%2?.034:-.16,i<2?-.14:.14);
      p.scale.set(i%2?3.2:2.65,i%2?.54:4.25,i%2?3.2:2.65);
      p.updateMatrix();obj.setMatrixAt(i,p.matrix);
    }
    return obj;
  }
  function fairlead(){
    const obj=new T.InstancedMesh(parts.get('Serving'),steel,6);
    obj.name='Fairlead';root.add(obj);
    const part=new T.Object3D();
    let index=0;
    function place(x,y,z,a,b,c,r=0){
      part.position.set(x,y,z);part.scale.set(a,b,c);part.rotation.z=r;
      part.updateMatrix();obj.setMatrixAt(index++,part.matrix);
    }
    for(const s of [-1,1]){
      place(s*.185,0,0,1.55,1.48,2.34);
      place(0,s*.121,.043,1.16,2.73,1.68,Math.PI/2);
      place(s*.185,-.246,.043,1.67,1.84,2.49);
    }
    return obj;
  }
  function update(sim,face,ends,day,plan){
    root.visible=!!face;if(!face)return;
    for(const obj of bitts)if(obj)obj.visible=false;
    const b=sim.own,n=v(face.edge.nx,0,face.edge.nz),f=v(Math.sin(b.heading),0,-Math.cos(b.heading));
    const across=v(-Math.cos(b.heading)*face.side,0,-Math.sin(b.heading)*face.side);
    root.position.set(b.x,0,b.z);
    material.emissive.setRGB(.026,.029,.032).multiplyScalar(1-day*.74);
    const navy=navalWorkwear(b.spec);
    if(navy!==uniform){
      uniform=navy;
      for(const obj of deckClothes){
        if(navy)outfit.fit(obj);
        else{obj.geometry=parts.get(obj.name);obj.material=material;}
      }
    }
    if(navy)outfit.light(material.emissive);
    if(sim.mooring?.work&&plan){
      for(const mesh of hardware)mesh.visible=false;
      if(!rigs){
        rigs=plan.map(({bight})=>({line:strand(),eye:strand(),heave:strand(),pouch:add(root,'MessengerPouch'),back:bight?strand():null}));
        winches=[winch(),winch()];
        leads=plan.map(fairlead);
        receivers=plan.map(()=>person(true));
      }
      while(rigs.length<plan.length){
        rigs.push({line:strand(),eye:strand(),heave:strand(),pouch:add(root,'MessengerPouch'),back:null});
        leads.push(fairlead());receivers.push(person(true));
      }
      for(let i=plan.length;i<rigs.length;i++){
        const h=rigs[i];h.line(0);h.eye(0);h.heave(0);h.pouch.visible=leads[i].visible=false;receivers[i](null);
      }
      work(sim,face,ends,plan,n,f,across);
      return;
    }
    if(rigs){
      for(const obj of leads)obj.visible=false;
      for(const a of receivers)a(null);
      for(const r of rigs){r.pouch.visible=false;r.line(0);r.eye(0);r.heave(0);r.back?.(0);}
      for(const winch of winches)winch.hide();
    }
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
      const scale=ropeSpec(b.spec).mm/44;
      const radius=.238+.022*scale;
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
  function work(sim,face,ends,plan,n,f,across){
    const t=workTime(sim),b=sim.own,w=face.work;
    const spec=ropeSpec(b.spec),scale=spec.mm/44;
    const active=w.manual?.active??w.single?.active??Math.min(5,Math.max(0,Math.floor(t/5)));
    const control=[];
    for(const [end,team] of stations.entries()){
      team.land(null);
      const a=local(ends[end].ship,b);
      const vec=f.clone().multiplyScalar(end?-1:1);
      control[end]=winches[end].update(a,vec,across,t,end,scale,w);
      const base=a.addScaledVector(across,.44).addScaledVector(vec,1.03);
      base.y-=.36;
      // During tide correction work the controls beside the bitts, clear
      // of the loaded rope. The release animation always takes precedence.
      const tending=t>=30&&(w.tending||t<32)&&w.release==null;
      const cycle=(w.motion||1)*(sim.time*4.8+end);
      const reach=tending?.91+.08*Math.sin(cycle):0;
      const front=control[end].clone().sub(base);front.y=0;front.normalize();
      const controls=[-1,1].map(s=>{
        return control[end].clone().add(v(.064*s*front.z,.033+.032*s*Math.cos(cycle),-.064*s*front.x));
      });
      const look=across.clone().negate();
      team.deck(base,tending?front:look,{reach},sim.time+end,controls);
    }
    for(const [i,pair] of plan.entries()){
      const row=w.manual?.rows[i],h=rigs[i],end=pair.end,back=w.release!=null||!!w.single?.clocks||row?.release;
      const a=row?.age??w.single?.clocks?.[i]??(t-(i>=6?i-6:i)*5);
      const ship=local(pair.ship,b),post=local(pair.shore,b);
      const vec=f.clone().multiplyScalar(end?-1:1);
      // The springs turn toward midships, head and stern lines away from
      // it. Both legs of a breast line share the centre roller opening.
      const lead=leads[i],size=T.MathUtils.clamp(scale,.86,1.55);
      lead.visible=true;
      lead.rotation.y=Math.atan2(across.x,across.z);
      lead.scale.set(size,1,size);
      lead.position.copy(ship).addScaledVector(across,-Math.min(.45,b.spec.beam*.028))
        .addScaledVector(vec,(i>=4?0:i===0||i===3?-1:1)*.61*size);
      lead.position.y+=.04;
      if(pair.fairlead){
        lead.position.copy(local(pair.fairlead,b));
        const post=bitts[i]??=doubleBitt();
        post.visible=true;post.position.copy(ship);post.rotation.y=-b.heading;
      }
      if(pair.extra){
        const receiver=bitts[8+i]??=doubleBitt();
        receiver.visible=true;receiver.position.copy(post);
        receiver.rotation.y=Math.atan2(face.edge.u-face.edge.x,face.edge.v-face.edge.z);
      }
      const dir=post.clone().sub(ship);dir.y=0;dir.normalize();
      const wing=v(dir.z,0,-dir.x);
      // Stand behind the quay edge, offset across the lead. Step back
      // before taking up slack. No crew member inside a loop.
      const away=ramp(a,3.69,4.21)+1-ramp(a,-.66,1.1);
      const pierBase=post.clone().addScaledVector(n,-.61-1.45*away)
        .addScaledVector(vec,(i===0||i===3?-.63:.63));
      pierBase.y=face.edge.height-(face.edge.height+.42+.064*pair.layer-pair.shore.y);
      const deckBase=ship.clone().addScaledVector(across,.44).addScaledVector(vec,1.03);
      deckBase.y-=.36;
      const facePoint=(p,q)=>{const d=q.clone().sub(p);d.y=0;return d.normalize()};
      const forward=facePoint(deckBase,ship),ashore=facePoint(pierBase,post);
      const hands=(p,d,dx)=>[-dx,dx].map(x=>p.clone().add(v(d.z*x,0,-d.x*x)));
      const pass=ramp(a,1.22,3.17),lift=ramp(a,2.75,3.27),down=ramp(a,3.29,3.90);
      const wave=Math.sin((a-1)*Math.PI*3),pull=ramp(a,1.1,1.35)-ramp(a,2.5,2.91);
      const stride=(a>-.66&&a<1.1||a>3.69&&a<4.21)?Math.sin(Math.PI*5*a):0;
      const phase={send:pass,down,step:stride,reach:ramp(a,0,.33)-ramp(a,3.10,3.85),
        receive:ramp(a,.88,1.45)-ramp(a,3.67,4.12)};
      const from=deckBase.clone().addScaledVector(forward,.51+.11*ramp(a,.2,.5));
      from.y+=.91+.34*Math.sin(Math.PI*ramp(a,.1,.83))+.072*wave;
      const receive=pierBase.clone().addScaledVector(ashore,.52+.08*wave);
      receive.y+=1-.14*wave;
      const radius=.098+.30*lift+down*(.238+.022*scale-.398);
      const centre=receive.clone().addScaledVector(ashore,.13).lerp(post,lift);
      centre.y=post.y+.655+.05*wave*(1-lift)-down*.655;
      const grasp=centre.clone().addScaledVector(ashore,-radius);
      const grip=receive.clone().lerp(grasp,ramp(a,2.83,3.17));
      if(i===active&&(t<30||back&&a>=0&&a<=5)){
        const lever=ramp(a,3.42,4.13)-ramp(a,4.76,5.05);
        const pre=across.clone().negate();
        const look=pre.clone().lerp(forward,ramp(a,0,.26)-ramp(a,3.01,3.57));
        const turning=facePoint(deckBase,control[end]);
        look.lerp(turning,ramp(a,3.38,4.15)-ramp(a,4.78,5)).normalize();
        const grabs=hands(from,forward,.066).map((g,j)=>{
          const d=j?1:-1;
          g.addScaledVector(forward,d*wave*pull*.112);
          g.y+=d*.061*pull*wave;
          return g.lerp(control[end].clone().add(v(.063*d*turning.z,.012+.032*(1+Math.cos(13*a)),-.063*d*turning.x)),lever);
        });
        stations[end].deck(deckBase,look,{reach:Math.max(phase.reach,lever)},sim.time+end,grabs);
      }
      // On small berths there can be two leads on one bollard.
      const hauling=hands(grip,ashore,.08).map((g,j)=>{
        const d=j?1:-1;
        g.addScaledVector(ashore,d*wave*pull*.147);g.y+=d*.073*pull*wave;
        return g;
      });
      const contacts=receivers[i](a<-.66||a>5.2||row&&a===5?null:pierBase,ashore,phase,sim.time+i,hauling);
      const tip=from.clone().lerp(centre,pass);
      const arc=4*pass*(1-pass);
      tip.y-=Math.min(1.4,post.distanceTo(ship)*.06)*arc;
      tip.y=Math.max(.2,tip.y);
      const flying=ramp(a,.32,1.24);
      const drop=post.clone().addScaledVector(n,-.55).addScaledVector(vec,i===0||i===3?.83:-.83);
      drop.y-=.345+.064*pair.layer;
      const far=from.clone().lerp(drop,flying);
      far.y+=4*flying*(1-flying)*Math.min(3.7,1+from.distanceTo(receive)*.16);
      const carried=ramp(a,1.24,1.70);
      far.lerp(receive,carried);
      // Reach is limited by the animated elbow. Lay the messenger through
      // the realised glove position, not the original, unrestricted IK goal.
      if(contacts)far.lerp(contacts[1],carried*(1-ramp(a,2.68,3.07)));
      h.pouch.visible=!back&&a>.32&&a<1.72;
      h.pouch.position.copy(far);
      h.pouch.rotation.set(.52+a*6,0,.3);
      h.heave(!back&&a>.32&&a<3.17?.24:0,(q,p)=>{
        p.lerpVectors(tip,far,q);
        p.y=Math.max(Math.min(far.y,post.y-.364-.064*pair.layer),p.y-.6*q*(1-q));
      });
      if(a<1.20){h.eye(0);h.line(0);h.back?.(0);continue;}
      const spread=pair.bight?Math.PI/2:.17;
      h.eye(scale,(q,p)=>{
        const theta=spread+q*(Math.PI*2-2*spread);
        p.copy(tip).addScaledVector(dir,-radius*Math.cos(theta)).addScaledVector(wing,radius*Math.sin(theta));
      });
      const tension=ramp(a,4.1,4.9)*(.72+.28*ramp(t,30,32));
      const slack=Math.min(.75,ship.distanceTo(tip)*.035);
      const sag=row&&a>=5?Math.min(1.55,.05+Math.sqrt(3*lead.position.distanceTo(post)*row.slack/8)):
        Math.min(1.4,Math.max(.035,slack*(1-tension)+.044+spec.elastic*1.4-(w.error||0)*3));
      const acrossGap=(ship.x-post.x)*n.x+(ship.z-post.z)*n.z;
      function draw(drawLine,k){
        const first=ship.clone().addScaledVector(vec,(i%3-1)*.14).addScaledVector(wing,k*.05);
        const lip=lead.position.clone().addScaledVector(vec,pair.bight?k*.051*size*(wing.dot(vec)<0?-1:1):0);
        const target=tip.clone().addScaledVector(dir,-radius*Math.cos(spread)).addScaledVector(wing,k*radius*Math.sin(spread));
        drawLine(scale,(q,p)=>{
          if(q<.075){p.lerpVectors(first,lip,q/.075);return}
          const u=(q-.075)/.925;
          p.lerpVectors(lip,target,u);p.y-=4*sag*u*(1-u);
          if(pass>=1)p.y=Math.max(p.y,Math.min(post.y-.22-Math.max(0,(1-u)*acrossGap-1)*.27,lip.y+4*u));
        });
      }
      draw(h.line,1);if(h.back)draw(h.back,-1);
    }
  }
  // Coastal ports use the same PPE and rig in local pier coordinates.
  // One receiver per lead. Offset the waiting positions to avoid stepping
  // through loaded lines or placing both crew inside a shared bollard.
  function attend(points,lines,time){
    if(!receivers){
      for(const child of root.children)child.visible=false;
      receivers=points.map(()=>person(true));
    }
    root.visible=true;
    const grips=[];
    for(const [i,[x,post]] of points.entries()){
      const a=6*lines-i,side=x>post?-1:1;
      const reach=ramp(a,.61,.84)-ramp(a,.968,1);
      const down=ramp(a,.875,.993);
      const step=ramp(a,.32,.81)-ramp(a,.97,1.14);
      const base=v(post+side*(.56+.2*(1-step)),0,1.10+(1-step)*(1.23+i*.23));
      const front=v(post-base.x,0,.75-base.z).normalize();
      const center=v(post+side*.21,1.04-.61*down,.88);
      const hands=[-.088,.088].map(r=>center.clone().add(v(r*front.z,0,-r*front.x)));
      const pair=receivers[i](base,front,{
        receive:reach,down,step:Math.sin(12*step)*Math.sin(Math.PI*step)
      },time+i,hands);
      grips.push(pair[0].lerp(pair[1],.5));
    }
    return grips;
  }
  return {root,update,attend,dispose(){
    root.removeFromParent();
    for(const lead of leads??[])lead.dispose();
    for(const geometry of [...parts.values(),...dynamic])geometry.dispose();
    outfit.dispose();
    steel.dispose();material.dispose();shadowGeo.dispose();shadowMat.dispose();contact.dispose();
  }};
}
