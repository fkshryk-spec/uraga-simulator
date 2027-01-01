// Remote fishing traffic is a visual overlay only. Keep the optional
// fishery simulation out of this dependency graph and out of collision logic.
const labels={
  set:['定置網','Set net'],gill:['刺網','Gill net'],longline:['はえ縄','Longline'],
  pots:['蛸壺','Pots'],trawl:['底びき','Trawl'],pair:['二そうびき','Pair trawl'],
  purse:['まき網','Purse seine'],raft:['養殖いかだ','Raft'],drift:['流し網','Drift net'],
  komase:['こませ網','Anchored net'],dive:['潜水','Diving']
};
export function gearLabel(gear,en){
  if(!gear||!Object.hasOwn(labels,gear.method))return '';
  return labels[gear.method][en?1:0]+(gear.deployed?' ⚠ '+gear.range+' m':(en?' · stowed':' · 格納'));
}
export function gearMarkers(T,scene){
  const root=new T.Group(),units=[];
  scene.add(root);
  const bulb=new T.SphereGeometry(.48,8,5),pole=new T.CylinderGeometry(.05,.05,2.5,5),
    flag=new T.PlaneGeometry(1,.62);
  const amber=new T.MeshBasicMaterial({color:0xff9500,side:T.DoubleSide}),
    white=new T.MeshBasicMaterial({color:0xfff6da});
  const positions=new T.BufferAttribute(new Float32Array(12),3);
  const net=new T.BufferGeometry().setAttribute('position',positions);
  const line=new T.Line(net,new T.LineDashedMaterial({color:0xffda81,dashSize:2,gapSize:.9}));
  line.frustumCulled=false;root.add(line);
  function add(){
    const group=new T.Group(),stick=new T.Mesh(pole,white),cloth=new T.Mesh(flag,amber);
    stick.position.y=1.25;cloth.position.set(.5,2.16,0);cloth.rotation.y=.35;
    group.add(new T.Mesh(bulb,amber),stick,cloth);units.push(group);root.add(group);
    return group;
  }
  const dist=new T.BufferAttribute(new Float32Array(4),1);
  net.setAttribute('lineDistance',dist);
  return {
    update(x,z,points){
      root.position.set(x,.19,z);
      let d=0;
      for(let i=0;i<points.length;i++){
        const [a,b]=points[i],m=units[i]??add();
        m.visible=true;m.position.set(a,0,b);positions.setXYZ(i,a,0,b);
        if(i)d+=Math.hypot(a-points[i-1][0],b-points[i-1][1]);
        dist.setX(i,d);
      }
      for(let i=points.length;i<units.length;i++)units[i].visible=false;
      net.setDrawRange(0,points.length);
      positions.needsUpdate=dist.needsUpdate=true;
    },
    dispose(){
      root.removeFromParent();
      for(const r of [bulb,pole,flag,amber,white,net,line.material])r.dispose();
    }
  };
}
