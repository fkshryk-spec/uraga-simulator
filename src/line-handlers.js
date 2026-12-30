import * as T from 'three';
import {portForm,portRound} from './pier-parts.js';

// Both stations use simulation time. The attachment becomes authoritative in
// coastal-berth; these are the illustrated movements around the same posts.
export function handlingPhase(sim,station){
  if(!sim.mooring)return {reach:0,send:0,receive:0,down:0};
  const t=sim.time-(sim.tieSince??-10)-1.5-station*.28;
  const step=(a,b)=>T.MathUtils.smoothstep(t,a,b);
  return {
    reach:step(-.2,.65)-step(2.1,3.15),
    send:step(.48,1.98),receive:step(.95,1.95)-step(3,4.12),down:step(2.2,3.12)
  };
}

export function lineHandlers(root){
  const group=new T.Group();
  group.name='係留作業員・船上と岸上';root.add(group);
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),pose=new T.Object3D(),tint=new T.Color();
  let forms;
  function setup(){
    forms=[portForm(T,'Globe',.5,.5,.5),portRound(T,'Tube',.5,.5,1)].map(geometry=>{
      const mesh=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),160);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.add(mesh);return mesh;
    });
  }
  function part(type,color){
    const mesh=forms[type],i=mesh.count++;
    pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,tint.set(color));
  }
  function ball(point,w,h,d,color,yaw=0){
    pose.position.copy(point);pose.rotation.set(0,yaw,0);pose.scale.set(w,h,d);part(0,color);
  }
  function segment(a,b,radius,color,depth=radius){
    pose.position.addVectors(a,b).multiplyScalar(.5);
    axis.subVectors(b,a);pose.scale.set(radius,axis.length()+.008,depth);
    pose.quaternion.setFromUnitVectors(up,axis.normalize());part(1,color);
  }
  function worker(base,front,land,p,phase){
    const yaw=Math.atan2(front.x,front.z),side=new T.Vector3(front.z,0,-front.x);
    const local=(x,y,z)=>new T.Vector3().copy(base).addScaledVector(front,z).addScaledVector(side,x).addScaledVector(up,y);
    const action=land?p.receive:p.reach,bend=action*(land?.16+.15*p.down:.14);
    const breathe=Math.sin(phase)*.008,navy=0x21405c,work=land?0xe3581b:0x0072a5;
    const vest=land?0xff9618:0xff5c18,silver=0xd7e7cb,boot=0x17212b,cap=land?0xffd034:0xf6f3d9;
    const waist=local(0,.87-bend*.58,-bend*.23),neck=local(0,1.44-bend+breathe,bend*.84);
    const torso=t=>new T.Vector3().lerpVectors(waist,neck,t);
    for(const f of [-1,1]){
      const foot=local(f*.15,.08,f*.09),knee=local(f*.136,.47-bend*.28,f*.07+.06+bend*.45);
      segment(local(f*.107,waist.y-base.y,-bend*.23),knee,.177,navy);
      segment(knee,foot,.145,navy);segment(knee.clone().lerp(foot,.58),knee.clone().lerp(foot,.70),.153,silver);
      ball(foot.addScaledVector(front,.047),.156,.157,.296,boot,yaw);
    }
    ball(waist,.432,.24,.31,navy,yaw);segment(waist,neck,.41,vest);
    for(const t of [.20,.70])segment(torso(t),torso(t+.08),.42,silver);
    const head=neck.clone().addScaledVector(up,.137).addScaledVector(front,.035+bend*.14);
    ball(head,.227,.291,.245,0xc58960,yaw);
    ball(head.clone().addScaledVector(front,.107),.064,.053,.069,0xc7885a);
    for(const f of [-1,1]){
      const eye=head.clone().addScaledVector(front,.112).addScaledVector(side,.041*f).addScaledVector(up,.027);
      ball(eye,.024,.017,.014,0x332a26,yaw);
    }
    ball(head.clone().addScaledVector(up,.114),.294,.19,.298,cap);
    ball(head.clone().addScaledVector(up,.071).addScaledVector(front,.04),.326,.041,.38,cap,yaw);
    const hand=local(0,land?1.06-.44*p.down:.94+.14*p.send,.625);
    for(const f of [-1,1]){
      const shoulder=torso(.85).addScaledVector(side,f*.20);
      const grip=local(f*.235,.87-bend*.32,.154+f*.025).lerp(hand.clone().addScaledVector(side,f*.067),action);
      const elbow=shoulder.clone().lerp(grip,.50).addScaledVector(side,f*(.112-.066*action))
        .addScaledVector(up,-.12*action).addScaledVector(front,.075*(1-action));
      segment(shoulder,elbow,.139,work);ball(shoulder,.143,.161,.16,work);
      segment(elbow,grip,.118,work);ball(elbow,.132,.144,.13,work);
      segment(elbow.clone().lerp(grip,.55),elbow.clone().lerp(grip,.72),.124,silver);
      ball(grip,.106,.132,.15,0xe6d6aa,yaw);
    }
    return hand;
  }
  function update(sim,face,ends,day){
    group.visible=!!face;
    if(!face)return;
    if(!forms)setup();
    for(const mesh of forms)mesh.count=0;
    const b=sim.own,n=new T.Vector3(face.edge.nx,0,face.edge.nz),f=new T.Vector3(Math.sin(b.heading),0,-Math.cos(b.heading));
    const across=new T.Vector3(-Math.cos(b.heading)*face.side,0,-Math.sin(b.heading)*face.side);
    group.position.set(b.x,0,b.z);
    for(const [i,pair] of ends.entries()){
      const p=handlingPhase(sim,i),{ship,shore}=pair;
      // Stand clear of the lead, on the inboard side of the fittings.
      const walk=f.clone().multiplyScalar(i?1:-1);
      const deck=new T.Vector3(ship.x-b.x,ship.y-.36,ship.z-b.z);
      const quay=new T.Vector3(shore.x-b.x,shore.y-.42,shore.z-b.z);
      const deckStep=across.clone().multiplyScalar(.38).addScaledVector(walk,.74);
      const pierStep=n.clone().multiplyScalar(-.29).addScaledVector(walk,.76);
      const from=worker(deck.add(deckStep),deckStep.negate().normalize(),false,p,sim.time*2.2+i);
      const to=worker(quay.add(pierStep),pierStep.negate().normalize(),true,p,sim.time*1.9+i+.5);
      if(sim.mooring&&p.down<1){
        const tip=from.clone().lerp(to,p.send);
        tip.y+=4*p.send*(1-p.send)*.82;
        tip.lerp(new T.Vector3(shore.x-b.x,shore.y,shore.z-b.z),p.down);
        pair.lead={x:tip.x+b.x,y:tip.y,z:tip.z+b.z};
        pair.grip={x:from.x,y:from.y,z:from.z,weight:p.reach*T.MathUtils.smoothstep(p.send,0,.14)};
        pair.travel=p.send;
      }
    }
    for(const mesh of forms){
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
      mesh.material.emissive.setRGB(.04,.032,.016).multiplyScalar(1-day);
      mesh.computeBoundingSphere();
    }
  }
  return {update,dispose(){
    for(const mesh of forms??[]){mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();}
    group.removeFromParent();
  }};
}
