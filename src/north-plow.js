import {portForm,portRound} from './pier-parts.js';
// Optional close detail on the quay. Units are local metres above the apron.
// The operator uses the Blender mooring crew kit, loaded only in snow.
export function snowPlow(T,parent,width,tools){
  const root=new T.Group(),truck=new T.Group(),box=portForm(T,'Cabinet'),rubber=portRound(T,'Tube',.49,.49,.32);
  const materials=new Map();
  const span=width-9;
  let closed=false,worker,loading=false;
  root.name='除雪作業（模擬）';root.visible=false;root.add(truck);parent.add(root);
  function part(container,geometry,color,x,y,z,w=1,h=1,d=1){
    if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));
    const obj=new T.Mesh(geometry,materials.get(color));
    obj.position.set(x,y,z);obj.scale.set(w,h,d);container.add(obj);
    return obj;
  }
  const block=(color,...params)=>part(truck,box,color,...params);
  const amber=0xe88016,safety=0xfab333,tyre=0x252e38,steel=0x546074;
  block(tyre,0,.74,0,5.2,.42,1.88);
  block(amber,-1.06,1.51,0,3.0,1.1,2.14);
  block(0xe6f0f5,-1.06,2.06,0,2.85,.13,2);
  block(safety,1.38,1.44,0,1.68,1.13,2.05);
  block(0x204559,1.38,2.37,0,1.59,.98,1.92);
  block(0xe6f0f5,1.38,2.93,0,1.77,.18,2.14);
  block(steel,2.32,.93,0,.61,.27,2.21);
  block(0xfca733,1.24,3.13,0,.38,.22,.92);
  block(steel,2.72,.54,0,1.21,.31,.62);
  const wheels=[];
  for(const s of [-1,1]){
    block(tyre,2.09,2.38,s*.94,.085,1.03,.095);
    block(0xf7fcdb,2.26,1.48,s*.74,.09,.27,.37);
    block(0xf2e3af,-1.04,1.58,s*1.08,2.93,.1,.06);
    for(const x of [-1.53,1.46]){
      const wheel=part(truck,rubber,tyre,x,.49,s*.95);wheel.rotation.x=Math.PI/2;
      const cap=part(truck,rubber,steel,x,.49,s*1.12,.52,.26,.52);cap.rotation.x=Math.PI/2;
      wheels.push(wheel);
    }
  }
  for(const [y,x] of [[.22,3.36],[.53,3.28],[.84,3.33]]){
    block(y<.3?steel:amber,x,y,0,.17,.34,3.1).rotation.y=.35;
  }
  const blade=part(root,box,amber,0,0,0,.52,.07,.31);
  const shaft=part(root,box,0x805e3a,0,0,0,.034,1,.034);
  blade.visible=shaft.visible=false;
  const v=(...p)=>new T.Vector3(...p),up=v(0,1,0);
  async function load(){
    if(loading||!tools?.crew||!tools.decode)return;
    loading=true;
    try{
      const factory=await tools.readPack(tools.crew);
      if(closed)return;
      const kit=await factory(T,tools);
      if(closed){kit.dispose();return;}
      const figure=kit.root.getObjectByName('Quay');
      if(!figure){kit.dispose();return;}
      worker=kit;
      for(const child of kit.root.children)child.visible=child===figure;
      root.add(kit.root);
      figure.position.set(-span*.26,.02,4.8);
      figure.rotation.y=Math.PI;
    }catch{/* An unavailable crew kit must not prevent sailing. */}
  }
  function orient(obj,p,q){
    obj.position.copy(p);obj.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize());
  }
  function bend(a,b,r1,r2,pole){
    const axis=b.clone().sub(a),length=Math.max(1e-5,axis.length());
    axis.divideScalar(length);
    const u=(length*length+r1*r1-r2*r2)/(2*length);
    return a.clone().addScaledVector(axis,u).addScaledVector(
      pole.addScaledVector(axis,-pole.dot(axis)).normalize(),Math.sqrt(Math.max(0,r1*r1-u*u)));
  }
  function shovel(t){
    const person=worker.root.getObjectByName('Quay');
    const low=.5+.5*Math.cos(t*1.85),swing=.38*(1-low);
    const hips=v(0,.87-.105*low,-.06);
    const vest=person.getObjectByName('QuayVest');
    person.getObjectByName('TrouserSeat').position.copy(hips);
    vest.position.copy(hips);vest.rotation.set(.17+.46*low,swing,0);
    const torso=(x,y,z)=>v(x,y,z).applyQuaternion(vest.quaternion).add(hips);
    const head=person.getObjectByName('QuayHelmet');
    head.position.copy(torso(0,.528,.016));head.rotation.set(.24+.3*low,swing,0);
    const tip=v(swing,.075+.44*(1-low),.91),end=v(-.12,1.35-.33*low,.27);
    const shift=p=>p.clone().applyQuaternion(person.quaternion).add(person.position);
    const a=shift(tip),b=shift(end);
    blade.visible=shaft.visible=true;
    blade.position.copy(a);blade.rotation.set(-.13,swing,0);
    orient(shaft,a,b);shaft.position.lerp(b,.5);shaft.scale.y=a.distanceTo(b);
    let side=0;
    const limb=name=>person.children.filter(p=>p.name===name)[side];
    for(const s of [-1,1]){
      const foot=v(s*.18,0,s*.09),hip=hips.clone().add(v(s*.096,0,0));
      const ankle=foot.clone().add(v(0,.11,0)),knee=bend(ankle,hip,.38,.429,v(.08*s,0,1));
      limb('Boot').position.copy(foot);
      orient(limb('Shin'),ankle,knee);orient(limb('Thigh'),knee,hip);
      const shoulder=torso(.2*s,.457,0),hand=tip.clone().lerp(end,s<0?.95:.61);
      const elbow=bend(shoulder,hand,.32,.35,v(s*.55,-.42,-.64));
      const wrist=hand.clone().lerp(elbow,.23);
      orient(limb('QuaySleeve'),elbow,shoulder);orient(limb('QuayCuff'),wrist,elbow);orient(limb('Glove'),hand,wrist);
      side++;
    }
  }
  function update(time,snow){
    if(closed)return;
    root.visible=snow>.035&&span>4;
    if(!root.visible)return;
    const phase=time*Math.PI*1.7/span;
    truck.position.set(-.5*span*Math.cos(phase),.028,13);
    for(const wheel of wheels)wheel.rotation.y=-truck.position.x/.49;
    if(worker)shovel(time);else load();
  }
  function dispose(){
    closed=true;root.removeFromParent();worker?.dispose();
    box.dispose();rubber.dispose();materials.forEach(m=>m.dispose());
  }
  return {update,dispose};
}
